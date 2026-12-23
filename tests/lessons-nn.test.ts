import test from 'node:test';
import assert from 'node:assert/strict';
import { height, LOWEST, roll, slope } from '../src/lib/hill.ts';
import { NN_SCENES, tinyNet } from '../src/lib/lessons-nn.ts';

const E = 1e-5;
test('언덕의 기울기가 수치 미분과 같다', () => {
  for (let t = 0; t < 200; t++) {
    const x = Math.random() * 6 - 3, z = Math.random() * 6 - 3, [gx, gz] = slope(x, z);
    assert.ok(Math.abs(gx - (height(x + E, z) - height(x - E, z)) / 2 / E) < 1e-6);
    assert.ok(Math.abs(gz - (height(x, z + E) - height(x, z - E)) / 2 / E) < 1e-6);
  }
});
test('화면의 추천 설정이 말한 대로 끝난다', () => {
  const S: [number, number] = [-0.4, 2.5];
  const slow = roll(...S, 0.02), good = roll(...S, 0.15), wild = roll(...S, 2.5), fast = roll(...S, 0.05, 0.85);
  assert.equal(good.fate, 'best');
  assert.ok(slow.path.length > good.path.length * 2);
  assert.equal(wild.fate, 'lost');
  assert.ok(LOWEST.y > 0);
assert.equal(roll(-2.6, 0.3, 0.15).fate, 'stuck');
  assert.equal(roll(-2.6, 0.3, 0.05, 0.85).fate, 'best');
});
test('역전파 해설의 기울기가 수치 미분과 같다', () => {
  for (let t = 0; t < 50; t++) {
    const r = () => Math.random() * 2 - 1, x = [r(), r()], w = [[r(), r()], [r(), r()]], v = [r(), r()], T = 0.8, g = tinyNet(x, w, v, T);
    const num = (a: number[], i: number) => { const o = a[i]; a[i] = o + E; const p = tinyNet(x, w, v, T).loss; a[i] = o - E; const m = tinyNet(x, w, v, T).loss; a[i] = o; return (p - m) / 2 / E; };
    for (const i of [0, 1]) { assert.ok(Math.abs(num(v, i) - g.dv[i]) < 1e-6); for (const j of [0, 1]) assert.ok(Math.abs(num(w[i], j) - g.dw[i][j]) < 1e-6); }
  }
});
test('뉴런과 역전파는 손실을 줄인다', () => {
  for (const s of NN_SCENES) for (let t = 0; t < 200; t++) {
    const { steps } = s.make(), v = steps.at(-1)!.view, h = v.history ?? v.losses;
    assert.ok(h.at(-1) < h[0], `${s.id} ${h}`);
    for (const st of steps) { assert.ok(s.code[st.line]); assert.ok(!/undefined|NaN|null/.test(st.note), st.note); }
  }
});
