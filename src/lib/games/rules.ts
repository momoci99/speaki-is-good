// 오락실의 규칙과 계산. 화면은 src/ui/games 에 있다.
import { GRAPHS, SIZE, type Cell, type Maze } from '../maze.ts';
import { makeInput, SORTS, trace, type Order } from '../sorts.ts';

/* 손으로 정상화 */
/** 두 개씩 바꿔서 제자리로 보내는 데 필요한 최소 횟수: 조각 수 - 고리 수 */
export function minSwaps(a: ArrayLike<number>) {
  const seen = new Set<number>();
  let loops = 0;
  for (let i = 0; i < a.length; i++) {
    if (seen.has(i)) continue;
    loops++;
    for (let j = i; !seen.has(j); j = a[j]) seen.add(j);
  }
  return a.length - loops;
}
export const swapRivals = (a: number[]) => ['selection', 'quick', 'heap', 'shell', 'insertion', 'bubble'].map(id => { const s = SORTS.find(x => x.id === id)!; return { name: s.name, id, moves: trace(s, a).steps.at(-1)!.moves }; }).sort((x, y) => x.moves - y.moves);
export const starsFor = (moves: number, min: number) => (moves <= min ? 3 : moves <= min * 1.4 + 1 ? 2 : 1);

/* 정렬 경주 */
// 계수와 버킷은 한두 번 훑으면 끝나서 늘 이긴다. 재미없으니 뺀다.
const RUNNERS = SORTS.filter(s => !['bogo', 'counting', 'bucket'].includes(s.id)).map(s => s.id);
/** 일한 횟수: 보기, 비교, 옮기기를 똑같이 한 번으로 친다. */
export const work = (steps: { kind: string }[]) => steps.filter(s => s.kind !== 'info').length;
export interface Race { order: Order; input: number[]; lanes: { id: string; name: string; pays: number; work: number; rank: number }[] }
export function makeRace(rand: () => number = Math.random): Race {
  const orders: Order[] = ['random', 'nearly', 'reversed'], order = orders[Math.floor(rand() * 3)], pool = [...RUNNERS], ids: string[] = [], N = 32;
  while (ids.length < 5) ids.push(...pool.splice(Math.floor(rand() * pool.length), 1));
  const run = (id: string, a: number[]) => work(trace(SORTS.find(s => s.id === id)!, a).steps);
  // 배당은 출발 순서를 모르는 셈 치고 연습 경주로 정한다. 그래서 순서를 보고 고르면 유리하다.
  const wins = ids.map(() => 0), practice = 9;
  for (let k = 0; k < practice; k++) { const a = makeInput(N, orders[k % 3], rand), w = ids.map(id => run(id, a)); wins[w.indexOf(Math.min(...w))]++; }
  const input = makeInput(N, order, rand), works = ids.map(id => run(id, input));
  return { order, input, lanes: ids.map((id, i) => ({ id, name: SORTS.find(s => s.id === id)!.name, pays: [6, 5, 4, 3, 3, 2][Math.min(5, wins[i])], work: works[i], rank: 1 + works.filter(w => w < works[i]).length })) };
}

/* 미로 탈출 */
export const WALLS = 40;
export const openField = (): Maze => ({ cells: Array<Cell>(SIZE * SIZE).fill(0), start: SIZE + 1, goal: SIZE * (SIZE - 2) + SIZE - 2 });
export const chase = (m: Maze) => GRAPHS.find(g => g.id === 'astar')!.run(m);

/* 간식 배낭 */
export interface Snack { name: string; w: number; v: number }
const SNACKS = ['호박죽', '초콜릿', '쿠키', '사탕', '젤리', '푸딩', '붕어빵', '떡꼬치', '케이크', '마카롱', '도넛', '식빵'];
export function bestPack(items: Snack[], cap: number) {
  const d = Array(cap + 1).fill(0), take: boolean[][] = [];
  items.forEach((s, i) => { take[i] = Array(cap + 1).fill(false); for (let c = cap; c >= s.w; c--) if (d[c - s.w] + s.v > d[c]) { d[c] = d[c - s.w] + s.v; take[i][c] = true; } });
  const pick: number[] = [];
  for (let i = items.length - 1, c = cap; i >= 0; i--) if (take[i][c]) { pick.unshift(i); c -= items[i].w; }
  return { value: d[cap] as number, pick };
}
export function makePack(round: number, rand: () => number = Math.random) {
  const n = Math.min(12, 5 + round), int = (a: number, b: number) => a + Math.floor(rand() * (b - a + 1));
  const names = [...SNACKS].sort(() => rand() - 0.5), items = names.slice(0, n).map(name => { const w = int(2, 12); return { name, w, v: Math.max(1, Math.round(w * (1 + rand() * 1.6))) }; });
  return { items, cap: Math.round(items.reduce((s, x) => s + x.w, 0) * 0.48), time: Math.max(18, 34 - round * 2) };
}

/* 하노이 */
/** pos[d] 는 d번 방석(0이 제일 작다)이 있는 자리. 목표까지 남은 최소 횟수와 다음 한 수. */
export function hanoiPlan(pos: number[], goal = 2) {
  let left = 0, move: { disk: number; to: number } | null = null, to = goal;
  for (let d = pos.length - 1; d >= 0; d--) if (pos[d] !== to) { left += 2 ** d; move = { disk: d, to }; to = 3 - pos[d] - to; }
  return { left, move };
}
export const canDrop = (pos: number[], from: number, to: number) => { const a = pos.indexOf(from), b = pos.indexOf(to); return a >= 0 && from !== to && (b < 0 || a < b); };
