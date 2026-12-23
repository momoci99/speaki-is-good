// 신경망의 생김새(설정, 가중치 배치, 초기값)와 CPU/GPU가 함께 쓰는 인터페이스.
// 신경망은 픽셀 위치 (x, y)를 받아 그 자리의 색 (r, g, b)를 맞힌다.
//
//   (x, y) → 푸리에 특징 → 은닉층들 → 시그모이드 → (r, g, b)

export type Activation = 'relu' | 'tanh' | 'sin';
export type Optimizer = 'sgd' | 'adam';

export interface NetworkConfig {
  /** 은닉층마다 뉴런이 몇 개인지. 예: [64, 64] */
  hidden: number[];
  activation: Activation;
  /** 푸리에 특징의 주파수 개수. 0이면 (x, y)를 그대로 넣는다. */
  fourier: number;
  /** 주파수가 퍼진 정도. 그림 한 변에 물결이 몇 번 치는지에 가깝다. 클수록 세밀하지만 잡티가 는다. */
  fourierScale: number;
  /** sin 활성화의 빠르기. sin(sinFrequency × z)로 계산한다. */
  sinFrequency: number;
  optimizer: Optimizer;
  learningRate: number;
  /** 한 걸음에 보는 픽셀 수. 그림보다 크면 그림 전체를 본다. */
  batchSize: number;
  seed: number;
}

/** GPU로 128×128 그림을 외울 때의 추천값. M1에서 약 0.5초면 알아볼 수 있고 5초면 선명하다. */
export const DEFAULT_CONFIG: NetworkConfig = {
  hidden: [64, 64],
  activation: 'sin',
  fourier: 64,
  fourierScale: 4,
  sinFrequency: 1,
  optimizer: 'adam',
  learningRate: 0.01,
  batchSize: 2048,
  seed: 1,
};

/** CPU로 돌릴 때 DEFAULT_CONFIG에 덮어쓸 추천값. 그림도 64×64로 줄이는 것이 좋다. */
export const CPU_CONFIG: Partial<NetworkConfig> = { hidden: [32, 32], fourier: 32, batchSize: 128 };

/** 외울 그림. 투명도는 무시하므로 미리 바탕색과 합쳐 두어야 한다. ImageData를 그대로 넣어도 된다. */
export interface TargetImage {
  width: number;
  height: number;
  data: Uint8Array | Uint8ClampedArray;
}

/** CPU와 GPU 구현이 똑같이 갖는 모양. */
export interface Trainer {
  readonly kind: 'cpu' | 'gpu';
  readonly config: NetworkConfig;
  /** 가중치 배열을 층별로 읽는 지도. */
  readonly layers: LayerShape[];
  /** 지금까지 학습한 걸음 수. */
  readonly steps: number;
  /** count 걸음 학습하고, 그 걸음들의 평균 손실을 돌려준다. 학습이 무너지면 NaN이 나올 수 있다. */
  step(count: number): Promise<number>;
  /** 지금 기억하는 그림을 원하는 크기로 그린다. */
  render(width: number, height: number): Promise<Uint8ClampedArray<ArrayBuffer>>;
  /** 모든 가중치와 편향의 복사본. 배치는 layers를 본다. */
  readWeights(): Promise<Float32Array>;
  /** 학습 도중에 학습률을 바꾼다. */
  setLearningRate(value: number): void;
  destroy(): void;
}

/**
 * 가중치는 배열 하나에 모두 이어 붙인다. 층마다 [가중치 표, 편향] 순서다.
 * 입력 i에서 출력 o로 가는 가중치는 weights[weightOffset + o * inputs + i]이고,
 * 출력 o의 편향은 weights[biasOffset + o]이다.
 */
export interface LayerShape {
  inputs: number;
  outputs: number;
  weightOffset: number;
  biasOffset: number;
  isOutput: boolean;
}

export const ADAM = { beta1: 0.9, beta2: 0.999, epsilon: 1e-8 };

export function completeConfig(partial: Partial<NetworkConfig> = {}): NetworkConfig {
  const config = { ...DEFAULT_CONFIG, ...partial };
  const positiveInteger = (n: number) => Number.isInteger(n) && n > 0;
  if (!config.hidden.every(positiveInteger)) throw new RangeError('hidden은 양의 정수 목록이어야 합니다.');
  if (!Number.isInteger(config.fourier) || config.fourier < 0) throw new RangeError('fourier는 0 이상의 정수여야 합니다.');
  if (!positiveInteger(config.batchSize)) throw new RangeError('batchSize는 양의 정수여야 합니다.');
  return { ...config, hidden: [...config.hidden] };
}

export function checkImage({ width, height, data }: TargetImage) {
  if (width < 1 || height < 1 || data.length !== width * height * 4)
    throw new RangeError('그림은 width × height × 4 크기의 RGBA여야 합니다.');
}

export function inputSize(config: NetworkConfig) {
  return config.fourier === 0 ? 2 : config.fourier * 2;
}

export function layerShapes(config: NetworkConfig): LayerShape[] {
  const sizes = [inputSize(config), ...config.hidden, 3];
  let offset = 0;
  return sizes.slice(1).map((outputs, l) => {
    const inputs = sizes[l];
    const layer = {
      inputs, outputs,
      weightOffset: offset,
      biasOffset: offset + inputs * outputs,
      isOutput: l === sizes.length - 2,
    };
    offset += (inputs + 1) * outputs;
    return layer;
  });
}

export function weightCount(layers: LayerShape[]) {
  const last = layers[layers.length - 1];
  return last.biasOffset + last.outputs;
}

/** 시드가 같으면 늘 같은 수열을 내는 난수 (mulberry32). */
export function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/** 가중치 초기값. 활성화 함수마다 신호가 층을 지나며 커지거나 사라지지 않는 범위가 다르다. */
export function initialWeights(config: NetworkConfig, layers = layerShapes(config)) {
  const random = makeRandom(config.seed);
  const weights = new Float32Array(weightCount(layers));
  layers.forEach((layer, l) => {
    const { inputs, outputs, weightOffset } = layer;
    let limit: number;
    if (layer.isOutput || config.activation === 'tanh') limit = Math.sqrt(6 / (inputs + outputs)); // Xavier
    else if (config.activation === 'relu') limit = Math.sqrt(6 / inputs); // He
    else if (l === 0 && config.fourier === 0) limit = 1 / inputs; // SIREN 첫 층
    else limit = Math.sqrt(6 / inputs) / config.sinFrequency; // SIREN
    for (let i = 0; i < inputs * outputs; i++) weights[weightOffset + i] = (random() * 2 - 1) * limit;
  });
  return weights;
}

/** 푸리에 특징의 주파수 (fx, fy) 목록. 정규분포에서 뽑으며 학습하지 않는다. */
export function fourierFrequencies(config: NetworkConfig) {
  const random = makeRandom(config.seed + 0x9e3779b9);
  // 박스-뮬러 변환: 고른 난수 두 개로 정규분포 난수 하나를 만든다.
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  return Float32Array.from({ length: config.fourier * 2 }, () => normal() * config.fourierScale);
}

/** 픽셀을 보는 순서. 한 번 섞어 두고 batchSize개씩 차례로 쓴다. */
export function shuffledPixels(config: NetworkConfig, count: number) {
  const random = makeRandom(config.seed + 0x51ed270b);
  const order = Uint32Array.from({ length: count }, (_, i) => i);
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}
