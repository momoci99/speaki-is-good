// CPU 기준 구현. 느리지만 읽기 쉽고, GPU 구현이 맞는지 비교하는 정답지 역할을 한다.
import {
  ADAM, checkImage, completeConfig, fourierFrequencies, initialWeights, inputSize, layerShapes, shuffledPixels,
  type LayerShape, type NetworkConfig, type TargetImage, type Trainer,
} from './network.ts';

type Numbers = Float32Array | Float64Array;

/** 픽셀 하나가 신경망을 지나가며 남긴 값들. */
interface Pass {
  /** values[0]은 입력 특징, values[l + 1]은 l번째 층의 출력. */
  values: Float64Array[];
  /** slopes[l]은 l번째 층 활성화 함수의 기울기. 역전파 때 쓴다. */
  slopes: Float64Array[];
  /** deltas[l]은 l번째 층의 (활성화 전) 값이 변할 때 손실이 변하는 정도. */
  deltas: Float64Array[];
}

export class Mlp {
  readonly config: NetworkConfig;
  readonly layers: LayerShape[];
  readonly weights: Numbers;
  private readonly frequencies: Float32Array;
  private readonly pass: Pass;

  /** weights를 주면 그대로 쓴다. 수치 미분처럼 정밀도가 필요하면 Float64Array를 넣는다. */
  constructor(config: Partial<NetworkConfig> = {}, weights?: Numbers) {
    this.config = completeConfig(config);
    this.layers = layerShapes(this.config);
    this.weights = weights ?? initialWeights(this.config, this.layers);
    this.frequencies = fourierFrequencies(this.config);
    const perLayer = () => this.layers.map(layer => new Float64Array(layer.outputs));
    this.pass = { values: [new Float64Array(inputSize(this.config)), ...perLayer()], slopes: perLayer(), deltas: perLayer() };
  }

  /** 순전파. x, y는 -1~1이고 결과는 0~1의 [r, g, b]다. 돌려준 배열은 다음 호출 때 덮어쓴다. */
  forward(x: number, y: number): Float64Array {
    const { weights, pass: { values, slopes } } = this;
    this.encode(x, y, values[0]);
    this.layers.forEach((layer, l) => {
      const input = values[l], output = values[l + 1];
      for (let o = 0; o < layer.outputs; o++) {
        let z = weights[layer.biasOffset + o];
        const row = layer.weightOffset + o * layer.inputs;
        for (let i = 0; i < layer.inputs; i++) z += weights[row + i] * input[i];
        this.activate(layer, z, o, output, slopes[l]);
      }
    });
    return values[values.length - 1];
  }

  /** 역전파. pixels에 적힌 픽셀들의 평균제곱오차를 돌려주고, 가중치별 기울기를 gradient에 채운다. */
  lossAndGradient(image: TargetImage, pixels: ArrayLike<number>, gradient: Numbers): number {
    const { weights, pass: { values, slopes, deltas } } = this;
    const last = this.layers.length - 1;
    const scale = 1 / (pixels.length * 3);
    let loss = 0;
    gradient.fill(0);

    for (let p = 0; p < pixels.length; p++) {
      const pixel = pixels[p];
      const color = this.forward(...pixelPosition(pixel, image.width, image.height));

      // 1. 출력층: 손실을 직접 미분한다.
      for (let c = 0; c < 3; c++) {
        const error = color[c] - image.data[pixel * 4 + c] / 255;
        loss += error * error * scale;
        deltas[last][c] = 2 * error * scale * slopes[last][c];
      }
      // 2. 뒤에서 앞으로: 다음 층의 책임을 가중치만큼 나눠 받는다.
      for (let l = last - 1; l >= 0; l--) {
        const next = this.layers[l + 1];
        const blame = deltas[l].fill(0);
        for (let o = 0; o < next.outputs; o++) {
          const row = next.weightOffset + o * next.inputs;
          const delta = deltas[l + 1][o];
          for (let i = 0; i < next.inputs; i++) blame[i] += weights[row + i] * delta;
        }
        for (let i = 0; i < next.inputs; i++) blame[i] *= slopes[l][i];
      }
      // 3. 가중치의 기울기 = 들어온 값 × 나간 쪽의 책임.
      this.layers.forEach((layer, l) => {
        for (let o = 0; o < layer.outputs; o++) {
          const delta = deltas[l][o];
          if (delta === 0) continue; // 꺼진 relu는 건너뛴다.
          const row = layer.weightOffset + o * layer.inputs;
          const input = values[l];
          for (let i = 0; i < layer.inputs; i++) gradient[row + i] += delta * input[i];
          gradient[layer.biasOffset + o] += delta;
        }
      });
    }
    return loss;
  }

  private encode(x: number, y: number, features: Float64Array) {
    const count = this.config.fourier;
    if (count === 0) {
      features[0] = x;
      features[1] = y;
      return;
    }
    for (let f = 0; f < count; f++) {
      const angle = Math.PI * (this.frequencies[f * 2] * x + this.frequencies[f * 2 + 1] * y);
      features[f] = Math.sin(angle);
      features[count + f] = Math.cos(angle);
    }
  }

  private activate(layer: LayerShape, z: number, o: number, output: Float64Array, slope: Float64Array) {
    const { activation, sinFrequency } = this.config;
    if (layer.isOutput) {
      const s = 1 / (1 + Math.exp(-z)); // 시그모이드: 색을 0~1로
      output[o] = s;
      slope[o] = s * (1 - s);
    } else if (activation === 'relu') {
      output[o] = z > 0 ? z : z * 0; // z * 0은 NaN을 숨기지 않으려는 것
      slope[o] = z > 0 ? 1 : 0;
    } else if (activation === 'tanh') {
      const t = Math.tanh(z);
      output[o] = t;
      slope[o] = 1 - t * t;
    } else {
      output[o] = Math.sin(sinFrequency * z);
      slope[o] = sinFrequency * Math.cos(sinFrequency * z);
    }
  }
}

/** 픽셀 가운데의 위치. 그림 전체가 -1~1에 들어온다. */
export function pixelPosition(pixel: number, width: number, height: number): [number, number] {
  const column = pixel % width, row = Math.floor(pixel / width);
  return [((column + 0.5) / width) * 2 - 1, ((row + 0.5) / height) * 2 - 1];
}

/** 경사하강법. 가중치를 기울기의 반대쪽으로 조금 옮긴다. */
export class Descent {
  private readonly momentum: Float32Array;
  private readonly variance: Float32Array;
  private readonly kind: NetworkConfig['optimizer'];

  constructor(kind: NetworkConfig['optimizer'], size: number) {
    this.kind = kind;
    this.momentum = new Float32Array(size);
    this.variance = new Float32Array(size);
  }

  /** stepNumber는 1부터 센다. */
  update(weights: Numbers, gradient: Numbers, learningRate: number, stepNumber: number) {
    if (this.kind === 'sgd') {
      for (let i = 0; i < weights.length; i++) weights[i] -= learningRate * gradient[i];
      return;
    }
    const { beta1, beta2, epsilon } = ADAM;
    const fix1 = 1 - beta1 ** stepNumber, fix2 = 1 - beta2 ** stepNumber;
    for (let i = 0; i < weights.length; i++) {
      const g = gradient[i];
      const m = (this.momentum[i] = beta1 * this.momentum[i] + (1 - beta1) * g);
      const v = (this.variance[i] = beta2 * this.variance[i] + (1 - beta2) * g * g);
      weights[i] -= (learningRate * (m / fix1)) / (Math.sqrt(v / fix2) + epsilon);
    }
  }
}

/**
 * CPU로 학습한다. 메서드는 Promise를 주지만 계산하는 동안 화면이 멈추므로
 * step에는 작은 횟수를 넣고 사이사이 화면을 그릴 틈을 줘야 한다.
 */
export function createCpuTrainer(partial: Partial<NetworkConfig>, image: TargetImage): Trainer {
  checkImage(image);
  const mlp = new Mlp(partial);
  const { config, layers } = mlp;
  const weights = mlp.weights as Float32Array;
  // ImageData는 {...image}로 복사하면 width와 height가 빠지므로 하나씩 옮긴다.
  const target: TargetImage = { width: image.width, height: image.height, data: image.data.slice() };
  const pixelCount = image.width * image.height;
  const order = shuffledPixels(config, pixelCount);
  const batch = new Uint32Array(Math.min(config.batchSize, pixelCount));
  const gradient = new Float32Array(weights.length);
  const descent = new Descent(config.optimizer, weights.length);
  let steps = 0;
  let destroyed = false;
  const assertAlive = () => { if (destroyed) throw new Error('이미 정리한 신경망입니다.'); };

  return {
    kind: 'cpu', config, layers,
    get steps() { return steps; },
    async step(count) {
      assertAlive();
      let total = 0;
      for (let n = 0; n < count; n++) {
        const start = (steps * batch.length) % pixelCount;
        for (let i = 0; i < batch.length; i++) batch[i] = order[(start + i) % pixelCount];
        total += mlp.lossAndGradient(target, batch, gradient);
        steps++;
        descent.update(weights, gradient, config.learningRate, steps);
      }
      return total / count;
    },
    async render(width, height) {
      assertAlive();
      const pixels = new Uint8ClampedArray(width * height * 4);
      for (let i = 0; i < width * height; i++) {
        const color = mlp.forward(...pixelPosition(i, width, height));
        for (let c = 0; c < 3; c++) pixels[i * 4 + c] = Math.floor(color[c] * 255 + 0.5);
        pixels[i * 4 + 3] = 255;
      }
      return pixels;
    },
    async readWeights() { assertAlive(); return weights.slice(); },
    setLearningRate(value) { config.learningRate = value; },
    destroy() { destroyed = true; },
  };
}
