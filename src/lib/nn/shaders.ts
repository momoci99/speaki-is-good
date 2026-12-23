// WebGPU에서 도는 계산. mlp.ts의 for문 하나하나가 여기서는 함수(파이프라인) 하나가 된다.
// 한 번에 픽셀 batch개를 동시에 처리하므로 값들은 [픽셀][뉴런] 순서로 놓인다.
//
// 참고한 명세: https://www.w3.org/TR/WGSL/ (15.7.4 정확도, 16.2 예약어, 17.9 pack4x8unorm)
import { ADAM, type NetworkConfig } from './network.ts';

export function shaderSource(config: NetworkConfig) {
  return /* wgsl */ `
const FOURIER = ${config.fourier}u;
const SIN_FREQUENCY = f32(${config.sinFrequency});
const PI = 3.14159265359;
const TAU = 6.28318530718;

// 걸음마다 바뀌는 값.
struct Frame {
  start: u32,         // 이번 묶음이 시작하는 자리
  count: u32,         // 이번 묶음의 픽셀 수
  width: u32,
  height: u32,
  shuffled: u32,      // 1이면 학습(섞은 순서), 0이면 그리기(차례대로)
  learningRate: f32,
  fix1: f32,          // Adam 초반 보정: 1 - beta1^t
  fix2: f32,          // Adam 초반 보정: 1 - beta2^t
}

// 층마다 다른 값.
struct Layer {
  inputs: u32,
  outputs: u32,
  weightOffset: u32,
  biasOffset: u32,
  valuesIn: u32,      // values에서 이 층의 입력이 시작하는 곳
  valuesOut: u32,     // values에서 이 층의 출력이 시작하는 곳
  isOutput: u32,
}

@group(0) @binding(0) var<uniform> frame: Frame;
@group(0) @binding(1) var<uniform> layer: Layer;
@group(0) @binding(2) var<storage, read_write> weights: array<f32>;
@group(0) @binding(3) var<storage, read_write> gradient: array<f32>;
@group(0) @binding(4) var<storage, read_write> moments: array<vec2f>; // Adam의 (평균, 분산)
@group(0) @binding(5) var<storage, read_write> values: array<f32>;
@group(0) @binding(6) var<storage, read_write> slopes: array<f32>;
@group(0) @binding(7) var<storage, read_write> deltas: array<f32>;
@group(0) @binding(8) var<storage, read> shuffledPixels: array<u32>;
@group(0) @binding(9) var<storage, read> colors: array<u32>;          // 정답 그림, 픽셀당 RGBA 4바이트
@group(0) @binding(10) var<storage, read> frequencies: array<vec2f>;
@group(0) @binding(11) var<storage, read_write> errors: array<f32>;   // 픽셀 자리마다 쌓는 손실
@group(0) @binding(12) var<storage, read_write> canvas: array<u32>;

fn pixelOf(slot: u32) -> u32 {
  if (frame.shuffled == 0u) { return frame.start + slot; }
  return shuffledPixels[(frame.start + slot) % (frame.width * frame.height)];
}

// sin과 cos의 정확도는 -π~π에서만 보장되므로 그 안으로 옮긴다.
fn wrapAngle(angle: f32) -> f32 { return angle - TAU * round(angle / TAU); }

// 픽셀 위치 → 입력 특징
@compute @workgroup_size(64)
fn encode(@builtin(global_invocation_id) id: vec3u) {
  let slot = id.x;
  if (slot >= frame.count) { return; }
  let pixel = pixelOf(slot);
  let cell = vec2f(f32(pixel % frame.width), f32(pixel / frame.width));
  let position = (cell + 0.5) / vec2f(f32(frame.width), f32(frame.height)) * 2.0 - 1.0;
${config.fourier === 0 ? `
  values[slot * 2u] = position.x;
  values[slot * 2u + 1u] = position.y;` : `
  for (var f = 0u; f < FOURIER; f++) {
    let angle = wrapAngle(PI * dot(frequencies[f], position));
    values[slot * FOURIER * 2u + f] = sin(angle);
    values[slot * FOURIER * 2u + FOURIER + f] = cos(angle);
  }`}
}

// 결과는 (활성화 값, 기울기)
fn activate(z: f32) -> vec2f {
  if (layer.isOutput == 1u) {
    let s = 1.0 / (1.0 + exp(-clamp(z, -40.0, 40.0)));
    return vec2f(s, s * (1.0 - s));
  }
${{
  relu: `  return select(vec2f(0.0, 0.0), vec2f(z, 1.0), z > 0.0);`,
  tanh: `  let t = tanh(clamp(z, -20.0, 20.0));
  return vec2f(t, 1.0 - t * t);`,
  sin: `  let angle = wrapAngle(SIN_FREQUENCY * z);
  return vec2f(sin(angle), SIN_FREQUENCY * cos(angle));`,
}[config.activation]}
}

// 순전파: 뉴런 하나 = 들어온 값들의 가중합 + 편향, 그리고 활성화
@compute @workgroup_size(8, 8)
fn forward(@builtin(global_invocation_id) id: vec3u) {
  let o = id.x;
  let slot = id.y;
  if (o >= layer.outputs || slot >= frame.count) { return; }
  let input = layer.valuesIn + slot * layer.inputs;
  let row = layer.weightOffset + o * layer.inputs;
  var z = weights[layer.biasOffset + o];
  for (var i = 0u; i < layer.inputs; i++) { z += weights[row + i] * values[input + i]; }
  let result = activate(z);
  let output = layer.valuesOut + slot * layer.outputs + o;
  values[output] = result.x;
  slopes[output] = result.y;
}

// 역전파의 시작: 출력층에서 손실을 직접 미분한다.
@compute @workgroup_size(64)
fn outputDelta(@builtin(global_invocation_id) id: vec3u) {
  let slot = id.x;
  if (slot >= frame.count) { return; }
  let answer = unpack4x8unorm(colors[pixelOf(slot)]);
  let scale = 1.0 / f32(frame.count * 3u);
  for (var c = 0u; c < 3u; c++) {
    let at = layer.valuesOut + slot * 3u + c;
    let error = values[at] - answer[c];
    errors[slot] += error * error * scale;
    deltas[at] = 2.0 * error * scale * slopes[at];
  }
}

// 역전파: layer의 책임(delta)을 바로 앞 층으로 나눠 준다.
@compute @workgroup_size(8, 8)
fn backward(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  let slot = id.y;
  if (i >= layer.inputs || slot >= frame.count) { return; }
  var blame = 0.0;
  for (var o = 0u; o < layer.outputs; o++) {
    blame += weights[layer.weightOffset + o * layer.inputs + i] * deltas[layer.valuesOut + slot * layer.outputs + o];
  }
  let at = layer.valuesIn + slot * layer.inputs + i;
  deltas[at] = blame * slopes[at];
}

// 가중치의 기울기 = 들어온 값 × 나간 쪽의 책임, 을 모든 픽셀에 대해 더한 것
@compute @workgroup_size(8, 8)
fn accumulate(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; // i == inputs이면 편향
  let o = id.y;
  if (i > layer.inputs || o >= layer.outputs) { return; }
  let isBias = i == layer.inputs;
  var sum = 0.0;
  for (var slot = 0u; slot < frame.count; slot++) {
    let delta = deltas[layer.valuesOut + slot * layer.outputs + o];
    if (isBias) { sum += delta; } else { sum += delta * values[layer.valuesIn + slot * layer.inputs + i]; }
  }
  gradient[select(layer.weightOffset + o * layer.inputs + i, layer.biasOffset + o, isBias)] = sum;
}

// 경사하강법: 가중치를 기울기의 반대쪽으로 조금 옮긴다.
@compute @workgroup_size(64)
fn descend(@builtin(global_invocation_id) id: vec3u) {
  let w = id.x;
  if (w >= arrayLength(&weights)) { return; }
  let g = gradient[w];
${config.optimizer === 'sgd' ? `
  weights[w] -= frame.learningRate * g;` : `
  let moment = moments[w] * vec2f(${ADAM.beta1}, ${ADAM.beta2}) + vec2f(${1 - ADAM.beta1} * g, ${1 - ADAM.beta2} * g * g);
  moments[w] = moment;
  weights[w] -= frame.learningRate * (moment.x / frame.fix1) / (sqrt(moment.y / frame.fix2) + ${ADAM.epsilon});`}
}

// 그리기: 출력층의 값을 화면 픽셀로 옮긴다.
@compute @workgroup_size(64)
fn paint(@builtin(global_invocation_id) id: vec3u) {
  let slot = id.x;
  if (slot >= frame.count) { return; }
  let at = layer.valuesOut + slot * 3u;
  canvas[frame.start + slot] = pack4x8unorm(vec4f(values[at], values[at + 1u], values[at + 2u], 1.0));
}
`;
}
