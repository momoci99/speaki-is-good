import test from 'node:test';
import assert from 'node:assert/strict';
import { GRAPHS, makeMaze, MUD, neighbors, SIZE, type Maze } from '../src/lib/maze.ts';
import { makeRoom, SEARCHES } from '../src/lib/search.ts';

// 비교용 정답: 더 줄어들지 않을 때까지 모든 칸의 거리를 고친다 (벨먼-포드)
function truth(m: Maze, price: (c: number) => number) {
  const d = Array(SIZE * SIZE).fill(Infinity);
  d[m.start] = 0;
  for (let again = true; again;) {
    again = false;
    for (let c = 0; c < d.length; c++) if (m.cells[c] !== 1) for (const k of neighbors(m, c)) if (d[c] + price(k) < d[k]) { d[k] = d[c] + price(k); again = true; }
  }
  return d[m.goal];
}
test('길찾기 결과가 정답과 같다', () => {
  for (let t = 0; t < 60; t++) {
    const m = makeMaze(t % 2 ? 'maze' : 'field');
    if (t % 5 === 0) m.cells.forEach((_, i) => { if (Math.random() < 0.3 && i !== m.start && i !== m.goal) m.cells[i] = 1; });
    const hops = truth(m, () => 1), cost = truth(m, c => (m.cells[c] === 2 ? MUD : 1));
    const [bfs, dfs, dij, star] = GRAPHS.map(g => g.run(m));
    for (const r of [bfs, dfs, dij, star]) {
      assert.equal(r.found, hops < Infinity);
      const path = r.steps.at(-1)!.path;
      if (r.found) {
        assert.equal(path[0], m.start);
        assert.equal(path.at(-1), m.goal);
        for (let i = 1; i < path.length; i++) assert.ok(neighbors(m, path[i - 1]).includes(path[i]));
      }
    }
    if (hops === Infinity) continue;
    assert.equal(bfs.length, hops);
    assert.equal(dij.cost, cost);
    assert.equal(star.cost, cost);
    assert.ok(star.seen <= dij.seen);
  }
});
test('새 미로는 항상 풀 수 있다', () => { for (let t = 0; t < 100; t++) assert.ok(GRAPHS[0].run(makeMaze(t % 2 ? 'maze' : 'field')).found); });
test('해설이 가리키는 코드 줄이 있다', () => {
  const m = makeMaze('maze'), v = makeRoom(30);
  for (const g of GRAPHS) for (const s of g.run(m).steps) assert.ok(g.code[s.line], `${g.id} ${s.line}`);
  for (const g of SEARCHES) for (const t of [v[3], 50]) for (const s of g.run(v, t).steps) assert.ok(g.code[s.line], `${g.id} ${s.line}`);
});
test('탐색이 있으면 찾고 없으면 못 찾는다', () => {
  for (let t = 0; t < 200; t++) {
    const v = makeRoom(30), target = 1 + Math.floor(Math.random() * 99);
    for (const s of SEARCHES) {
      const r = s.run(v, target), last = r.steps.at(-1)!;
      assert.equal(r.found, r.slots.includes(target), s.id);
      if (s.id !== 'hash') assert.equal(r.found, v.includes(target));
      if (r.found) assert.equal(r.slots[last.at], target);
    }
    assert.ok(SEARCHES[1].run(v, target).steps.at(-1)!.open.size <= 5);
  }
});
