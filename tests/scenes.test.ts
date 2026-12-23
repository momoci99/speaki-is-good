import test from 'node:test';
import assert from 'node:assert/strict';
import { RECURSIONS } from '../src/lib/recursion.ts';
import { STRUCTURES } from '../src/lib/structures.ts';
import { OPTIMIZES, STRINGS } from '../src/lib/tables.ts';

const all = [...STRUCTURES, ...RECURSIONS, ...OPTIMIZES, ...STRINGS];
const by = (id: string) => all.find(s => s.id === id)!;
const many = (id: string, f: (last: any, take: any) => void) => { for (let t = 0; t < 80; t++) { const k = by(id).make(); f(k.steps.at(-1)!.view, k); } };

test('모든 단계의 코드 줄이 있고 해설이 비지 않는다', () => {
  for (const s of all) for (let t = 0; t < 20; t++) for (const st of s.make().steps) {
    assert.ok(s.code[st.line], `${s.id} ${st.line}`);
    assert.ok(st.note && !/undefined|NaN|null/.test(st.note), `${s.id}: ${st.note}`);
  }
});
test('스택: 괄호 판정', () => many('stack', (v, k) => {
  let t = v.text.replace(/[^()[\]{}]/g, ''), p;
  do { p = t; t = t.replace(/\(\)|\[\]|\{\}/g, ''); } while (t !== p);
  assert.equal(k.happy, t === '', v.text);
}));
test('큐: 온 순서대로 나간다', () => many('queue', (v, k) => {
  const out = k.steps.filter((s: any) => s.kind === 'set').map((s: any) => s.view.out);
  assert.deepEqual(out, [...out].sort((a, b) => a - b));
  assert.equal(v.size, 0);
}));
test('이진 탐색 트리: 순서와 탐색', () => many('bst', v => {
  const out: number[] = [];
  const walk = (i: number) => { if (i >= 0) { walk(v.nodes[i].l); out.push(v.nodes[i].v); walk(v.nodes[i].r); } };
  walk(0);
  assert.deepEqual(out, [...out].sort((a, b) => a - b));
  assert.equal(out.length, 10);
  assert.ok(v.found);
}));
test('우선순위 큐: 큰 순서대로', () => many('pq', v => {
  assert.deepEqual(v.out, [...v.out, ...v.a].sort((a: number, b: number) => b - a).slice(0, 4));
}));
test('하노이: 규칙을 지키며 최소 횟수', () => many('hanoi', (v, k) => {
  for (const s of k.steps) for (const p of s.view.pegs) assert.deepEqual(p, [...p].sort((a: number, b: number) => b - a));
  assert.equal(v.moves, 2 ** v.pegs[2].length - 1);
  assert.equal(v.pegs[0].length + v.pegs[1].length, 0);
}));
test('N-스피키: 아무도 안 운다', () => many('queens', v => {
  assert.equal(v.q.length, v.n);
  v.q.forEach((c: number, y: number) => v.q.slice(0, y).forEach((d: number, z: number) => assert.ok(c !== d && Math.abs(c - d) !== y - z)));
}));
test('배낭: 모든 조합과 비교', () => many('knapsack', v => {
  const items = v.rows.slice(1).map((r: string) => r.match(/\d+/g)!.map(Number)), names = v.rows.slice(1).map((r: string) => r.split(' ')[0]);
  let best = 0;
  for (let m = 0; m < 2 ** items.length; m++) {
    const got = items.filter((_: any, i: number) => m >> i & 1);
    if (got.reduce((s: number, x: number[]) => s + x[0], 0) <= 8) best = Math.max(best, got.reduce((s: number, x: number[]) => s + x[1], 0));
  }
  assert.equal(v.cells.at(-1).at(-1), best);
  assert.equal(v.picks.reduce((s: number, p: string) => s + items[names.indexOf(p)][1], 0), best);
}));
test('거스름돈: DP가 최소이고 그리디보다 적다', () => many('coins', v => {
  let best = Infinity;
  for (let a = 0; a * 5 <= v.amount; a++) for (let b = 0; a * 5 + b * 4 <= v.amount; b++) best = Math.min(best, a + b + v.amount - a * 5 - b * 4);
  assert.equal(v.answer.length, best);
  assert.ok(v.greedy.length > best);
}));
test('문자열 검색은 indexOf와 같다', () => { for (const id of ['naive', 'kmp']) many(id, (v, k) => { assert.ok(k.happy !== false); assert.equal(v.shift, v.text.indexOf(v.pat)); }); });
test('편집 거리: 재귀 정답과 비교', () => many('edit', v => {
  const [a, b] = v.label.split(' → ');
  const d = (i: number, j: number): number => (!i || !j ? i + j : Math.min(d(i - 1, j) + 1, d(i, j - 1) + 1, d(i - 1, j - 1) + +(a[i - 1] !== b[j - 1])));
  assert.equal(v.cells.at(-1).at(-1), d(a.length, b.length));
}));
