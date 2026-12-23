// WebGPU 구현. mlp.ts와 같은 계산을 GPU에서 한다. 실제 계산식은 shaders.ts에 있다.
// 참고한 명세: https://www.w3.org/TR/webgpu/
import {
  ADAM, checkImage, completeConfig, fourierFrequencies, initialWeights, inputSize, layerShapes, shuffledPixels,
  type NetworkConfig, type TargetImage, type Trainer,
} from './network.ts';
import { shaderSource } from './shaders.ts';

const STAGES = ['encode', 'forward', 'outputDelta', 'backward', 'accumulate', 'descend', 'paint'] as const;
type Stage = (typeof STAGES)[number];

/** WebGPU를 쓸 수 없으면 오류를 던진다. 알아서 CPU로 바꾸려면 index.ts의 createTrainer를 쓴다. */
export async function createGpuTrainer(partial: Partial<NetworkConfig>, image: TargetImage): Promise<Trainer> {
  checkImage(image);
  const config = completeConfig(partial);
  if (typeof navigator === 'undefined' || !navigator.gpu) throw new Error('이 브라우저에는 WebGPU가 없습니다.');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) throw new Error('쓸 수 있는 GPU를 찾지 못했습니다.');
  const device = await adapter.requestDevice();
  try {
    return await buildTrainer(device, config, image);
  } catch (error) {
    device.destroy();
    throw error;
  }
}

async function buildTrainer(device: GPUDevice, config: NetworkConfig, image: TargetImage): Promise<Trainer> {
  // 만드는 동안 생긴 오류는 콘솔로 흘리지 않고 모아서 던진다.
  device.pushErrorScope('validation');
  device.pushErrorScope('out-of-memory');

  const layers = layerShapes(config);
  const initial = initialWeights(config, layers);
  const pixelCount = image.width * image.height;
  const batch = Math.min(config.batchSize, pixelCount);

  // ── 버퍼 ──
  const { STORAGE, UNIFORM, COPY_SRC, COPY_DST, MAP_READ } = GPUBufferUsage;
  const makeBuffer = (size: number, usage: number) => device.createBuffer({ size, usage });
  const upload = (data: Uint32Array | Float32Array, usage: number) => {
    const buffer = makeBuffer(Math.max(data.byteLength, 16), usage | COPY_DST);
    device.queue.writeBuffer(buffer, 0, data as Uint32Array<ArrayBuffer> | Float32Array<ArrayBuffer>);
    return buffer;
  };
  // values에는 [입력 특징, 1층 출력, 2층 출력, …]이 이어진다. slopes와 deltas도 같은 자리를 쓴다.
  const valueSizes = [inputSize(config), ...layers.map(layer => layer.outputs)];
  const valueOffsets = valueSizes.map((_, l) => batch * valueSizes.slice(0, l).reduce((a, b) => a + b, 0));
  const valueBytes = 4 * batch * valueSizes.reduce((a, b) => a + b, 0);
  // 그림의 RGBA 바이트를 픽셀당 u32 하나로 본다. (WebGPU가 도는 기기는 모두 리틀 엔디언이다.)
  const packedColors = new Uint32Array(Uint8Array.from(image.data).buffer);

  const frame = makeBuffer(32, UNIFORM | COPY_DST);
  const buffers = {
    weights: upload(initial, STORAGE | COPY_SRC),
    gradient: makeBuffer(initial.byteLength, STORAGE),
    moments: makeBuffer(initial.byteLength * 2, STORAGE),
    values: makeBuffer(valueBytes, STORAGE),
    slopes: makeBuffer(valueBytes, STORAGE),
    deltas: makeBuffer(valueBytes, STORAGE),
    shuffledPixels: upload(shuffledPixels(config, pixelCount), STORAGE),
    colors: upload(packedColors, STORAGE),
    frequencies: upload(fourierFrequencies(config), STORAGE),
    errors: makeBuffer(batch * 4, STORAGE | COPY_SRC | COPY_DST),
  };
  const layerUniforms = layers.map((layer, l) => upload(Uint32Array.of(
    layer.inputs, layer.outputs, layer.weightOffset, layer.biasOffset,
    valueOffsets[l], valueOffsets[l + 1], layer.isOutput ? 1 : 0, 0,
  ), UNIFORM));

  // ── 파이프라인 ──
  const module = device.createShaderModule({ code: shaderSource(config) });
  const pipelines = Object.fromEntries(await Promise.all(STAGES.map(async stage => [
    stage, await device.createComputePipelineAsync({ layout: 'auto', compute: { module, entryPoint: stage } }),
  ]))) as Record<Stage, GPUComputePipeline>;

  // layout: 'auto'는 그 함수가 실제로 쓰는 바인딩만 받으므로, 쓰는 버퍼를 단계마다 적어 준다.
  // 번호는 shaders.ts의 @binding과 맞아야 한다.
  const BINDING = { weights: 2, gradient: 3, moments: 4, values: 5, slopes: 6, deltas: 7, shuffledPixels: 8, colors: 9, frequencies: 10, errors: 11 };
  const bind = (stage: Stage, names: (keyof typeof buffers)[], layer?: number, canvas?: GPUBuffer) => {
    const entries: GPUBindGroupEntry[] = [{ binding: 0, resource: { buffer: frame } }];
    for (const name of names) entries.push({ binding: BINDING[name], resource: { buffer: buffers[name] } });
    if (layer !== undefined) entries.push({ binding: 1, resource: { buffer: layerUniforms[layer] } });
    if (canvas) entries.push({ binding: 12, resource: { buffer: canvas } });
    return device.createBindGroup({ layout: pipelines[stage].getBindGroupLayout(0), entries });
  };
  const last = layers.length - 1;
  const groups = {
    encode: bind('encode', config.fourier === 0 ? ['values', 'shuffledPixels'] : ['values', 'shuffledPixels', 'frequencies']),
    forward: layers.map((_, l) => bind('forward', ['weights', 'values', 'slopes'], l)),
    outputDelta: bind('outputDelta', ['values', 'slopes', 'deltas', 'shuffledPixels', 'colors', 'errors'], last),
    backward: layers.map((_, l) => bind('backward', ['weights', 'slopes', 'deltas'], l)),
    accumulate: layers.map((_, l) => bind('accumulate', ['gradient', 'values', 'deltas'], l)),
    descend: bind('descend', config.optimizer === 'adam' ? ['weights', 'gradient', 'moments'] : ['weights', 'gradient']),
  };

  const problem = (await device.popErrorScope()) ?? (await device.popErrorScope());
  if (problem) throw new Error(`GPU 준비에 실패했습니다: ${problem.message}`);

  // ── 실행 ──
  let steps = 0;
  let destroyed = false;
  let lost = '';
  void device.lost.then(info => { lost = info.message || info.reason; });
  const assertAlive = () => {
    if (destroyed) throw new Error('이미 정리한 신경망입니다.');
    if (lost) throw new Error(`GPU 연결이 끊겼습니다: ${lost}`);
  };

  function writeFrame(start: number, count: number, width: number, height: number, training: boolean) {
    const data = new ArrayBuffer(32);
    new Uint32Array(data, 0, 5).set([start, count, width, height, training ? 1 : 0]);
    new Float32Array(data, 20, 3).set([config.learningRate, 1 - ADAM.beta1 ** steps, 1 - ADAM.beta2 ** steps]);
    device.queue.writeBuffer(frame, 0, data);
  }

  function run(pass: GPUComputePassEncoder, stage: Stage, group: GPUBindGroup, x: number, y = 1) {
    pass.setPipeline(pipelines[stage]);
    pass.setBindGroup(0, group);
    pass.dispatchWorkgroups(x, y);
  }

  function runForward(pass: GPUComputePassEncoder, count: number) {
    run(pass, 'encode', groups.encode, Math.ceil(count / 64));
    layers.forEach((layer, l) => run(pass, 'forward', groups.forward[l], Math.ceil(layer.outputs / 8), Math.ceil(count / 8)));
  }

  /** GPU 버퍼의 내용을 자바스크립트로 가져온다. 앞서 제출한 작업이 모두 끝난 뒤의 값이다. */
  async function readBuffer(source: GPUBuffer) {
    const copy = makeBuffer(source.size, MAP_READ | COPY_DST);
    const encoder = device.createCommandEncoder();
    encoder.copyBufferToBuffer(source, 0, copy, 0, source.size);
    device.queue.submit([encoder.finish()]);
    try {
      await copy.mapAsync(GPUMapMode.READ);
      return copy.getMappedRange().slice(0);
    } finally {
      copy.destroy();
    }
  }

  // step과 render가 겹쳐 불려도 하나씩 차례로 실행한다.
  let queue: Promise<unknown> = Promise.resolve();
  function inTurn<T>(job: () => Promise<T>): Promise<T> {
    const result = queue.then(() => { assertAlive(); return job(); });
    queue = result.catch(() => {});
    return result;
  }

  return {
    kind: 'gpu', config, layers,
    get steps() { return steps; },
    step: count => inTurn(async () => {
      const clear = device.createCommandEncoder();
      clear.clearBuffer(buffers.errors);
      device.queue.submit([clear.finish()]);

      for (let n = 0; n < count; n++) {
        const start = (steps * batch) % pixelCount;
        steps++;
        writeFrame(start, batch, image.width, image.height, true);
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginComputePass();
        runForward(pass, batch);
        run(pass, 'outputDelta', groups.outputDelta, Math.ceil(batch / 64));
        for (let l = last; l > 0; l--)
          run(pass, 'backward', groups.backward[l], Math.ceil(layers[l].inputs / 8), Math.ceil(batch / 8));
        layers.forEach((layer, l) =>
          run(pass, 'accumulate', groups.accumulate[l], Math.ceil((layer.inputs + 1) / 8), Math.ceil(layer.outputs / 8)));
        run(pass, 'descend', groups.descend, Math.ceil(initial.length / 64));
        pass.end();
        device.queue.submit([encoder.finish()]);
      }

      const errors = new Float32Array(await readBuffer(buffers.errors));
      return errors.reduce((sum, e) => sum + e, 0) / count;
    }),
    render: (width, height) => inTurn(async () => {
      const total = width * height;
      const canvas = makeBuffer(total * 4, STORAGE | COPY_SRC);
      const group = bind('paint', ['values'], last, canvas);
      for (let start = 0; start < total; start += batch) {
        const count = Math.min(batch, total - start);
        writeFrame(start, count, width, height, false);
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginComputePass();
        runForward(pass, count);
        run(pass, 'paint', group, Math.ceil(count / 64));
        pass.end();
        device.queue.submit([encoder.finish()]);
      }
      try {
        return new Uint8ClampedArray(await readBuffer(canvas));
      } finally {
        canvas.destroy();
      }
    }),
    readWeights: () => inTurn(async () => new Float32Array(await readBuffer(buffers.weights))),
    setLearningRate(value) { config.learningRate = value; },
    destroy() {
      destroyed = true;
      device.destroy(); // 이 장치로 만든 버퍼도 함께 사라진다.
    },
  };
}
