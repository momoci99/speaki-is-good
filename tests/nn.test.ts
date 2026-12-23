import test from 'node:test';
import assert from 'node:assert/strict';
import { createCpuTrainer, createTrainer, Mlp, type NetworkConfig, type TargetImage } from '../src/lib/nn/index.ts';

// 왼쪽 위에서 오른쪽 아래로 색이 변하고 가운데에 네모가 있는 작은 그림.
function makeImage(size: number): TargetImage {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const inside = Math.abs(x - size / 2) < size / 4 && Math.abs(y - size / 2) < size / 4;
      data.set(inside ? [240, 90, 130, 255] : [(x / size) * 255, (y / size) * 255, 60, 255], (y * size + x) * 4);
    }
  return { width: size, height: size, data };
}

const small: Partial<NetworkConfig> = { hidden: [16, 16], fourier: 8, fourierScale: 2, batchSize: 64, seed: 7 };

for (const activation of ['relu', 'tanh', 'sin'] as const)
  for (const fourier of [0, 4])
    test(`역전파가 수치 미분과 같다: ${activation}, 푸리에 ${fourier}`, () => {
      const config = { hidden: [6, 5], activation, fourier, fourierScale: 1, seed: 3, sinFrequency: 3 };
      const image = makeImage(4);
      const pixels = Array.from({ length: 16 }, (_, i) => i);
      const mlp = new Mlp(config, Float64Array.from(new Mlp(config).weights));
      const gradient = new Float64Array(mlp.weights.length);
      mlp.lossAndGradient(image, pixels, gradient);
      assert.ok(gradient.some(g => Math.abs(g) > 1e-3), '기울기가 전부 0에 가까우면 비교가 의미 없다');

      const unused = new Float64Array(gradient.length);
      const h = 1e-6;
      for (let i = 0; i < gradient.length; i++) {
        const original = mlp.weights[i];
        mlp.weights[i] = original + h;
        const above = mlp.lossAndGradient(image, pixels, unused);
        mlp.weights[i] = original - h;
        const below = mlp.lossAndGradient(image, pixels, unused);
        mlp.weights[i] = original;
        const numeric = (above - below) / (2 * h);
        assert.ok(Math.abs(numeric - gradient[i]) < 1e-7, `가중치 ${i}: 수치 ${numeric}, 역전파 ${gradient[i]}`);
      }
    });

for (const [optimizer, learningRate] of [['adam', 0.01], ['sgd', 1]] as const)
  test(`학습하면 손실이 준다: ${optimizer}`, async () => {
    const trainer = createCpuTrainer({ ...small, optimizer, learningRate }, makeImage(16));
    const first = await trainer.step(1);
    await trainer.step(400);
    const final = await trainer.step(4);
    assert.ok(final < first / 5, `${first} → ${final}`);
    assert.equal(trainer.steps, 405);
  });

test('시드가 같으면 결과가 같고, 다르면 다르다', async () => {
  const run = async (seed: number) => {
    const trainer = createCpuTrainer({ ...small, seed }, makeImage(16));
    const loss = await trainer.step(20);
    return { loss, weights: await trainer.readWeights(), pixels: await trainer.render(9, 5) };
  };
  const a = await run(7);
  assert.deepEqual(await run(7), a);
  assert.notDeepEqual((await run(8)).weights, a.weights);
});

test('step을 나눠 불러도 결과가 같다', async () => {
  const once = createCpuTrainer(small, makeImage(16));
  const split = createCpuTrainer(small, makeImage(16));
  await once.step(10);
  for (const n of [1, 4, 5]) await split.step(n);
  assert.deepEqual(await split.readWeights(), await once.readWeights());
});

test('WebGPU가 없으면 CPU로 바꾸고 cpuConfig를 쓴다', async () => {
  // Node에는 navigator.gpu가 없다.
  const trainer = await createTrainer(small, makeImage(8), { cpuConfig: { hidden: [4] } });
  assert.equal(trainer.kind, 'cpu');
  assert.deepEqual(trainer.config.hidden, [4]);
  assert.equal((await trainer.render(6, 3)).length, 6 * 3 * 4);
  await assert.rejects(createTrainer(small, makeImage(8), { backend: 'gpu' }));
  trainer.destroy();
  await assert.rejects(trainer.step(1));
});

test('ImageData처럼 속성이 프로토타입에 있는 그림도 받는다', async () => {
  const plain = makeImage(8);
  class FakeImageData {
    get width() { return plain.width; }
    get height() { return plain.height; }
    get data() { return plain.data; }
  }
  const loss = await createCpuTrainer(small, plain).step(3);
  assert.ok(Number.isFinite(loss));
  assert.equal(await createCpuTrainer(small, new FakeImageData()).step(3), loss);
});

test('잘못된 설정과 그림은 거절한다', async () => {
  await assert.rejects(createTrainer({ hidden: [0] }, makeImage(8)), RangeError);
  await assert.rejects(createTrainer(small, { width: 9, height: 8, data: new Uint8Array(4) }), RangeError);
});
