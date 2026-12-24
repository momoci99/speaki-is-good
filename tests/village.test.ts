import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES, TOWNS, walkTo } from '../src/lib/village.ts';
import { DEX, GAMES } from '../src/lib/games/list.ts';
import { FACES } from '../src/lib/assets.ts';
for (const [name, t] of Object.entries(TOWNS)) test(`${name}: 모든 건물끼리 가장 짧은 길로 갈 수 있다`, () => {
  const n = t.nodes.length, d = t.nodes.map((_, i) => t.nodes.map((_, j) => (i === j ? 0 : Infinity))), L = (a: number, b: number) => Math.hypot(t.nodes[a].x - t.nodes[b].x, t.nodes[a].y - t.nodes[b].y);
  for (const [a, b] of t.roads) d[a][b] = d[b][a] = L(a, b);
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = Math.min(d[i][j], d[i][k] + d[k][j]);
  for (const p of PLACES) for (const q of PLACES) { const path = walkTo(t, t.door[p], t.door[q]), len = path.slice(1).reduce((s, x, i) => s + L(path[i], x), 0); assert.ok(path.length && Math.abs(len - d[t.door[p]][t.door[q]]) < 1e-6, `${p} ${q}`); }
  for (const p of PLACES) assert.ok(t.at[p].x > 80 && t.at[p].x < t.w - 80 && t.at[p].y < t.h - 40);
});
test('도감에 표정 26종이 한 번씩 있고 놀이는 8개', () => { assert.deepEqual([...DEX.map(d => d[0])].sort(), [...FACES].sort()); assert.equal(GAMES.length, 8); });
