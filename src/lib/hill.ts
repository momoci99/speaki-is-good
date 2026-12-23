// 손실 언덕: 평평한 땅의 위치(x, z)가 가중치 두 개, 높이가 손실이다.
export const EDGE = 3;
// 왼쪽에서 그냥 구르면 얕은 골짜기에 갇히고, 모멘텀을 주면 넘어가도록 고른 지형이다. (tests/lessons-nn.test.ts)
const BUMPS = [ // [높이, 가운데 x, 가운데 z, 넓이]
  [-1.7, 1.25, 0.9, 0.75],
  [-0.9, -1.52, -1.07, 0.33],
  [0.31, -0.04, 0.53, 0.27],
  [0.5, 1.2, -1.5, 0.5],
  [-0.45, -1.5, 1.5, 0.35],
] as const;

export function height(x: number, z: number) {
  let y = 0.11 * (x * x + z * z) + 1.5;
  for (const [h, cx, cz, s] of BUMPS) y += h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s);
  return y;
}
export function slope(x: number, z: number): [number, number] {
  let gx = 0.22 * x, gz = 0.22 * z;
  for (const [h, cx, cz, s] of BUMPS) {
    const e = (h * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / s) * -2) / s;
    gx += e * (x - cx);
    gz += e * (z - cz);
  }
  return [gx, gz];
}
/** 가장 낮은 곳 (촘촘히 훑어서 찾는다) */
export const LOWEST = (() => {
  let best = { x: 0, z: 0, y: Infinity };
  for (let x = -EDGE; x <= EDGE; x += 0.02) for (let z = -EDGE; z <= EDGE; z += 0.02) { const y = height(x, z); if (y < best.y) best = { x, z, y }; }
  return best;
})();

export type Fate = 'best' | 'stuck' | 'lost' | 'tired';
export interface Roll { path: [number, number][]; fate: Fate }
/** 경사하강법으로 굴러간 자취. momentum 이 0이면 보통의 경사하강법 */
export function roll(x: number, z: number, rate: number, momentum = 0, most = 120): Roll {
  const path: [number, number][] = [[x, z]];
  let vx = 0, vz = 0;
  for (let t = 0; t < most; t++) {
    const [gx, gz] = slope(x, z);
    vx = momentum * vx - rate * gx;
    vz = momentum * vz - rate * gz;
    x += vx;
    z += vz;
    path.push([x, z]);
    if (Math.abs(x) > EDGE * 1.15 || Math.abs(z) > EDGE * 1.15) return { path, fate: 'lost' };
    if (Math.hypot(...slope(x, z)) < 0.02 && Math.hypot(vx, vz) < 0.01) return { path, fate: height(x, z) < LOWEST.y + 0.05 ? 'best' : 'stuck' };
  }
  return { path, fate: 'tired' };
}
