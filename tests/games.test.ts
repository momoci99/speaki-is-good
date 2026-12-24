import test from 'node:test';
import assert from 'node:assert/strict';
import { N, think, winner } from '../src/lib/games/gomoku.ts';
import { World } from '../src/lib/games/jelly.ts';
import { bestPack, canDrop, chase, hanoiPlan, makePack, makeRace, minSwaps, openField, swapRivals, WALLS } from '../src/lib/games/rules.ts';
import { makeInput } from '../src/lib/sorts.ts';
import { feed, PER_FACE, record, spend, earn } from '../src/lib/progress.ts';

test('최소 교환 횟수: 넓게 찾은 답과 같다', () => {
  for (let t = 0; t < 20; t++) {
    const a = makeInput(5, 'random'), goal = '0,1,2,3,4';
    let layer = [a], d = 0; const seen = new Set([a.join()]);
    while (!layer.some(x => x.join() === goal)) { d++; const next: number[][] = []; for (const x of layer) for (let i = 0; i < 5; i++) for (let j = i + 1; j < 5; j++) { const y = [...x]; [y[i], y[j]] = [y[j], y[i]]; if (!seen.has(y.join())) { seen.add(y.join()); next.push(y); } } layer = next; }
    assert.equal(minSwaps(a), d);
    for (const r of swapRivals(a)) assert.ok(r.moves >= d);
  }
});
test('경주: 순위가 일한 횟수와 맞는다', () => { for (let t = 0; t < 6; t++) { const r = makeRace(); assert.equal(new Set(r.lanes.map(l => l.id)).size, 5); const min = Math.min(...r.lanes.map(l => l.work)); assert.ok(r.lanes.every(l => (l.rank === 1) === (l.work === min) && l.pays >= 2)); } });
test('배낭: 모든 조합을 본 답과 같다', () => { for (let k = 0; k < 12; k++) { const { items, cap } = makePack(k % 5), got = bestPack(items, cap); let best = 0; for (let m = 0; m < 1 << items.length; m++) { let w = 0, v = 0; items.forEach((s, i) => { if (m >> i & 1) { w += s.w; v += s.v; } }); if (w <= cap) best = Math.max(best, v); } assert.equal(got.value, best); assert.equal(got.pick.reduce((s, i) => s + items[i].v, 0), best); assert.ok(got.pick.reduce((s, i) => s + items[i].w, 0) <= cap); } });
test('하노이: 아무 상태에서나 힌트대로 하면 남은 횟수만큼에 끝난다', () => { for (let t = 0; t < 50; t++) { const pos = Array.from({ length: 5 }, () => Math.floor(Math.random() * 3)); let { left, move } = hanoiPlan(pos); for (; move; { left, move } = hanoiPlan(pos)) { assert.ok(canDrop(pos, pos[move.disk], move.to)); assert.equal(pos.indexOf(pos[move.disk]), move.disk); pos[move.disk] = move.to; assert.equal(hanoiPlan(pos).left, left - 1); } assert.equal(left, 0); } });
test('미로: 벽을 놓으면 A*가 더 헤맨다', () => { const m = openField(), free = chase(m); assert.ok(free.found); const cells = [...m.cells]; for (let i = 3; i < 16; i++) { cells[i * 17 + 13] = 1; cells[13 * 17 + i] = 1; } const hard = chase({ ...m, cells }); assert.ok(hard.found && hard.seen > free.seen, `${free.seen} ${hard.seen}`); console.log('astar', free.seen, hard.seen, WALLS); });
const at = (x: number, y: number) => y * N + x;
test('오목: 넷은 막고, 이길 수 있으면 이긴다', () => {
  for (const d of [1, 2, 3, 4]) {
    const b = new Uint8Array(N * N); for (let i = 3; i < 7; i++) b[at(i, 5)] = 1; b[at(2, 5)] = 2; b[at(4, 6)] = 2;
    assert.equal(think(b, 2, d).move, at(7, 5), `막기 ${d}`);
    for (let i = 3; i < 7; i++) b[at(i, 8)] = 2;
    assert.ok([at(2, 8), at(7, 8)].includes(think(b, 2, d).move), `이기기 ${d}`);
  }
  const open = new Uint8Array(N * N); for (let i = 5; i < 8; i++) open[at(i, 5)] = 1; open[at(1, 1)] = 2; open[at(10, 10)] = 2;
  assert.ok([at(4, 5), at(8, 5), at(3, 5), at(9, 5)].includes(think(open, 2, 4).move), '열린 셋 막기');
});
test('오목: 깊이 볼수록 세다', () => {
  const play = (a: number, b: number) => { const B = new Uint8Array(N * N); B[at(4 + Math.floor(Math.random() * 5), 4 + Math.floor(Math.random() * 5))] = 1; for (let t = 1; t < 90; t++) { const who = (t % 2 ? 2 : 1) as 1 | 2; B[think(B, who, who === 1 ? a : b, 8).move] = who; const w = winner(B); if (w) return w.who; } return 0; };
  let strong = 0, weak = 0; for (let k = 0; k < 24; k++) { const w = k % 2 ? play(1, 4) === 2 : play(4, 1) === 1, l = k % 2 ? play(1, 4) === 1 : play(4, 1) === 2; if (w) strong++; if (l) weak++; }
  console.log('depth4 이김', strong, '짐', weak); assert.ok(strong > 15 && weak < 9);
  const B = new Uint8Array(N * N); for (const [x, y, s] of [[6, 6, 1], [7, 7, 2], [6, 7, 1], [6, 5, 2], [5, 6, 1], [7, 6, 2], [8, 8, 1], [4, 5, 2]]) B[at(x, y)] = s;
  const t0 = performance.now(), th = think(B, 2, 4); console.log('depth4', Math.round(performance.now() - t0), 'ms', th.nodes, 'nodes', th.cuts, 'cuts'); assert.ok(performance.now() - t0 < 2500);
});
test('물리: 격자와 전부 재기가 같은 짝을 찾고, 아무도 안 나간다', () => {
  const w = new World(800, 600); for (let i = 0; i < 120; i++) w.add(Math.random() * 800, Math.random() * 600, 18 + Math.random() * 14);
  const same = () => { const ids = () => w.pairs().map(([a, b]) => [w.all.indexOf(a), w.all.indexOf(b)].sort((x, y) => x - y).join()).sort(); w.useGrid = true; w.checks = 0; const g = ids(), few = w.checks; w.useGrid = false; w.checks = 0; const all = ids(); assert.deepEqual(g, all); assert.ok(few < w.checks); w.useGrid = true; };
  same(); for (let f = 0; f < 600; f++) { w.step(1 / 60); if (f % 100 === 0) same(); }
  for (const j of w.all) assert.ok(Number.isFinite(j.x + j.y + j.press) && j.x >= 0 && j.x <= 800 && j.y >= 0 && j.y <= 600);
  const calm = w.all.reduce((s, j) => s + Math.hypot(j.vx, j.vy), 0) / 120; console.log('평균 속도', calm.toFixed(1)); assert.ok(calm < 60);
  let deep = 0; for (const [a, b] of w.pairs()) deep = Math.max(deep, (a.r + b.r - Math.hypot(a.x - b.x, a.y - b.y)) / (a.r + b.r)); console.log('가장 깊이 겹침', deep.toFixed(2)); assert.ok(deep < 0.4);
});
test('간식: 먹이면 표정을 배운다', () => { assert.equal(feed(['calm', 'laugh']), null); earn(20); let got: string | null = null; for (let i = 0; i < PER_FACE; i++) got = feed(['calm', 'laugh']); assert.equal(got, 'laugh'); assert.ok(!spend(99)); assert.ok(record('x', 5, true) && !record('x', 6, true) && record('x', 4, true)); });
