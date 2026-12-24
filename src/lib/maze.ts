import { polish, polishAsk } from './josa.ts';
import type { Lesson } from './lesson.ts';
import type { BaseStep } from './player.ts';

export const SIZE = 17; // 홀수여야 미로가 만들어진다
export type Cell = 0 | 1 | 2; // 바닥, 벽, 진흙
export const MUD = 5;
export interface Maze { cells: Cell[]; start: number; goal: number }

export interface MazeStep extends BaseStep {
  cur: number;            // 지금 서 있는 칸
  at: number;             // 방금 살펴본 칸
  mark: Uint8Array;       // 0 처음, 1 줄 선 칸, 2 다녀온 칸
  dist: Float64Array;     // 출발점부터의 거리. 모르면 Infinity
  path: number[];         // 구출 길에서 지금까지 걸은 칸
  seen: number;
}
export interface Result { steps: MazeStep[]; found: boolean; length: number; cost: number; seen: number }

export function neighbors(m: Maze, c: number) {
  const x = c % SIZE, y = (c / SIZE) | 0, out: number[] = [];
  if (x + 1 < SIZE) out.push(c + 1);
  if (y + 1 < SIZE) out.push(c + SIZE);
  if (x > 0) out.push(c - 1);
  if (y > 0) out.push(c - SIZE);
  return out.filter(k => m.cells[k] !== 1);
}
const costOf = (m: Maze, c: number) => (m.cells[c] === 2 ? MUD : 1);
const guess = (m: Maze, c: number) => Math.abs((c % SIZE) - (m.goal % SIZE)) + Math.abs(((c / SIZE) | 0) - ((m.goal / SIZE) | 0));

export function makeMaze(kind: 'maze' | 'field', rand: () => number = Math.random): Maze {
  const cells = Array<Cell>(SIZE * SIZE).fill(kind === 'maze' ? 1 : 0);
  const pick = (n: number) => Math.floor(rand() * n);
  const start = SIZE + 1, goal = SIZE * (SIZE - 2) + SIZE - 2;
  if (kind === 'maze') {
    const stack = [start];
    cells[start] = 0;
    while (stack.length) {
      const c = stack.at(-1)!, x = c % SIZE, y = (c / SIZE) | 0;
      const ways = [[2, 0], [-2, 0], [0, 2], [0, -2]].filter(([dx, dy]) =>
        x + dx > 0 && x + dx < SIZE - 1 && y + dy > 0 && y + dy < SIZE - 1 && cells[c + dx + dy * SIZE] === 1);
      if (!ways.length) { stack.pop(); continue; }
      const [dx, dy] = ways[pick(ways.length)];
      cells[c + dx / 2 + (dy / 2) * SIZE] = 0;
      cells[c + dx + dy * SIZE] = 0;
      stack.push(c + dx + dy * SIZE);
    }
    // 벽을 조금 헐어 길이 여러 갈래가 되게 한다. 그래야 최단 경로가 의미 있다.
    for (let k = 0; k < 26; k++) {
      const x = 1 + pick(SIZE - 2), y = 1 + pick(SIZE - 2);
      if ((x + y) % 2) cells[y * SIZE + x] = 0;
    }
  }
  for (let k = 0; k < (kind === 'maze' ? 5 : 7); k++) {
    const x = 2 + pick(SIZE - 5), y = 2 + pick(SIZE - 5);
    for (let d = 0; d < 9; d++) {
      const c = (y + ((d / 3) | 0)) * SIZE + x + (d % 3);
      if (cells[c] === 0 && c !== start && c !== goal && rand() < 0.75) cells[c] = 2;
    }
  }
  return { cells, start, goal };
}

type Algo = (m: Maze) => Result;

class Log {
  steps: MazeStep[] = [];
  mark = new Uint8Array(SIZE * SIZE);
  dist = new Float64Array(SIZE * SIZE).fill(Infinity);
  cur = -1;
  seen = 0;
  add(kind: string, at: number, line: number, note: string, ask?: MazeStep['ask'], path: number[] = []) {
    this.steps.push({ kind, at, line, note: polish(note), ask: polishAsk(ask), path, cur: this.cur, seen: this.seen, mark: this.mark.slice(), dist: this.dist.slice() });
  }
  enter(c: number) { this.cur = c; this.mark[c] = 2; this.seen++; }
  finish(m: Maze, from: Int32Array, found: boolean, line: number, praise: string): Result {
    if (!found) {
      this.add('info', -1, line, '갈 수 있는 곳을 전부 봤지만 길이 없어요. 벽을 조금 치워주세요.');
      return { steps: this.steps, found, length: 0, cost: 0, seen: this.seen };
    }
    const path: number[] = [];
    for (let c = m.goal; c !== -1; c = from[c]) path.unshift(c);
    const cost = path.slice(1).reduce((s, c) => s + costOf(m, c), 0);
    path.forEach((c, i) => {
      this.cur = c;
      if (i < path.length - 1) this.add('path', c, line, '왔던 길을 거꾸로 이어 만든 길을 따라 구하러 가요! 울지 마세요!', undefined, path.slice(0, i + 1));
    });
    this.add('done', m.goal, line, `구출 성공! ${path.length - 1}칸, 비용 ${cost}. ${praise}`, undefined, path);
    return { steps: this.steps, found, length: path.length - 1, cost, seen: this.seen };
  }
}

const bfs: Algo = m => {
  const L = new Log(), from = new Int32Array(SIZE * SIZE).fill(-1);
  const queue = [m.start];
  L.dist[m.start] = 0;
  L.mark[m.start] = 1;
  L.add('info', m.start, 0, '출발하는 칸을 줄에 세워요.');
  while (queue.length) {
    const cur = queue.shift()!;
    L.enter(cur);
    L.add('visit', cur, 2, `줄 맨 앞의 칸으로 가요. 출발점에서 ${L.dist[cur]}칸 거리예요.`);
    if (cur === m.goal) return L.finish(m, from, true, 11, '칸 수로는 이보다 짧은 길이 없어요. 진흙은 따지지 않았어요.');
    for (const next of neighbors(m, cur)) {
      const fresh = L.dist[next] === Infinity;
      L.add('look', next, 5, '옆 칸을 살펴봐요. 전에 본 칸인지 확인해요.', { q: '이 칸을 새로 줄에 세울까요?', yes: fresh });
      if (!fresh) continue;
      L.dist[next] = L.dist[cur] + 1;
      from[next] = cur;
      L.mark[next] = 1;
      queue.push(next);
      L.add('push', next, 7, `처음 보는 칸이라 줄 맨 뒤에 세워요. 거리는 ${L.dist[next]}칸.`);
    }
  }
  return L.finish(m, from, false, 1, '');
};

const dfs: Algo = m => {
  const L = new Log(), from = new Int32Array(SIZE * SIZE).fill(-1);
  const stack = [m.start];
  const depth = new Map([[m.start, 0]]);
  L.mark[m.start] = 1;
  L.add('info', m.start, 0, '출발하는 칸을 쌓아둬요.');
  while (stack.length) {
    const cur = stack.pop()!;
    if (L.mark[cur] === 2) continue;
    L.enter(cur);
    L.dist[cur] = depth.get(cur)!;
    L.add('visit', cur, 2, `가장 최근에 쌓은 칸으로 가요. 지금까지 ${L.dist[cur]}칸 깊이 들어왔어요.`);
    if (cur === m.goal) return L.finish(m, from, true, 10, '찾기는 했지만 가장 짧은 길이라는 보장은 없어요.');
    let any = false;
    for (const next of neighbors(m, cur)) {
      const fresh = L.mark[next] !== 2;
      L.add('look', next, 7, '옆 칸을 살펴봐요. 이미 다녀온 칸인지 확인해요.', { q: '이 칸을 쌓아둘까요?', yes: fresh });
      if (!fresh) continue;
      any = true;
      from[next] = cur;
      depth.set(next, L.dist[cur] + 1);
      L.mark[next] = 1;
      stack.push(next);
      L.add('push', next, 7, '아직 안 가본 칸이라 맨 위에 쌓아요. 먼저 꺼내게 돼요.');
    }
    if (!any && stack.length) L.add('info', cur, 1, '막다른 길이에요. 쌓아둔 칸 중 맨 위로 되돌아가요.');
  }
  return L.finish(m, from, false, 1, '');
};

const weighted = (star: boolean): Algo => m => {
  const L = new Log(), from = new Int32Array(SIZE * SIZE).fill(-1);
  const h = (c: number) => (star ? guess(m, c) : 0);
  const open: { c: number; d: number; f: number }[] = [{ c: m.start, d: 0, f: h(m.start) }];
  L.dist[m.start] = 0;
  L.mark[m.start] = 1;
  L.add('info', m.start, 0, '출발하는 칸을 비용 0으로 넣어요.');
  while (open.length) {
    // 배우기용이라 매번 훑어서 고른다. 점수가 같으면 더 멀리 온 칸을 먼저 꺼낸다.
    let best = 0;
    open.forEach((o, i) => { if (o.f < open[best].f || (o.f === open[best].f && o.d > open[best].d)) best = i; });
    const { c: cur, d, f } = open.splice(best, 1)[0];
    if (L.mark[cur] === 2) continue;
    L.enter(cur);
    L.add('visit', cur, 2, star
      ? `비용 ${d}에 남은 거리 짐작 ${h(cur)}을 더한 ${f}이 가장 작은 칸으로 가요.`
      : `지금까지 비용이 ${d}으로 가장 적은 칸으로 가요. 이 비용은 이제 확정이에요.`);
    if (cur === m.goal) return L.finish(m, from, true, 13, '진흙까지 따져서 가장 싼 길이에요.');
    for (const next of neighbors(m, cur)) {
      if (L.mark[next] === 2) continue;
      const nd = d + costOf(m, next), old = L.dist[next], less = nd < old;
      L.add('look', next, 8, `이쪽으로 가면 비용이 ${nd}${m.cells[next] === 2 ? '(진흙이라 5)' : ''}이에요. ${old === Infinity ? '아직 아는 길이 없던 칸이에요.' : `전에 알던 비용은 ${old}이에요.`}`,
        L.steps.length % 2 ? { q: '더 싼 길을 찾은 걸까요?', yes: less } : { q: '전에 적어둔 비용을 그대로 둘까요?', yes: !less });
      if (!less) continue;
      L.dist[next] = nd;
      from[next] = cur;
      L.mark[next] = 1;
      open.push({ c: next, d: nd, f: nd + h(next) });
      L.add('push', next, 10, star ? `비용 ${nd}, 짐작 ${h(next)}. 합쳐서 ${nd + h(next)}점으로 넣어요.` : `비용 ${nd}으로 기록하고 넣어요.`);
    }
  }
  return L.finish(m, from, false, 1, '');
};

const priced = (push: string, first: string) => [
  first,
  'while (!pq.empty()) {',
  '  const cur = pq.pop();         // 점수가 가장 작은 칸',
  '  if (done[cur]) continue;',
  '  done[cur] = true;',
  '  if (cur === goal) break;',
  '  for (const next of neighbors(cur)) {',
  '    const d = dist[cur] + cost[next];',
  '    if (d < dist[next]) {',
  '      dist[next] = d; from[next] = cur;',
  `      ${push}`,
  '    }',
  '  }',
  '}  // from을 거꾸로 따라가면 길',
];

export const GRAPHS: (Lesson & { run: Algo })[] = [
  {
    id: 'bfs', name: '너비 우선 탐색', face: 'calm', run: bfs,
    tagline: '물결처럼 한 칸씩 넓게',
    story: '어디선가 우는 소리가 들려요! 어디인지는 몰라요. 가까운 칸부터 하나도 빼먹지 말고 보세요. 그러면 처음 찾은 순간이 바로 제일 가까운 길이에요.',
    idea: ['출발 칸을 줄(큐)에 세워요.', '맨 앞 칸을 꺼내고, 처음 보는 옆 칸들을 맨 뒤에 세워요.', '찾을 때까지 반복해요.'],
    facts: [['시간', 'O(V + E)'], ['추가 메모리', 'O(V)'], ['가장 짧은 길', '칸 수 기준으로 보장'], ['쓰는 자료구조', '큐']],
    when: '모든 길의 비용이 같을 때 최단 경로를 찾아요. 친구의 친구 찾기, 퍼즐의 최소 이동 횟수에도 써요.',
    code: ['const queue = [start]; dist[start] = 0;', 'while (queue.length) {', '  const cur = queue.shift();    // 맨 앞에서 꺼내기', '  if (cur === goal) break;', '  for (const next of neighbors(cur)) {', '    if (next in dist) continue;', '    dist[next] = dist[cur] + 1; from[next] = cur;', '    queue.push(next);           // 맨 뒤에 넣기', '  }', '}', '', '// from을 거꾸로 따라가면 길'],
  },
  {
    id: 'dfs', name: '깊이 우선 탐색', face: 'shout', run: dfs,
    tagline: '일단 끝까지 가볼래요!',
    story: '스피키는 한 길을 정하면 막힐 때까지 직진해요! 막히면 되돌아와서 다른 길로 가요. 운이 좋으면 금방이고, 나쁘면 온 동네를 다 돌아요. 다리 아파요, 흐엥.',
    idea: ['출발 칸을 쌓아요(스택).', '맨 위 칸을 꺼내고, 안 가본 옆 칸들을 그 위에 쌓아요.', '막히면 자연스럽게 예전 갈림길로 돌아가요.'],
    facts: [['시간', 'O(V + E)'], ['추가 메모리', 'O(V + E)'], ['가장 짧은 길', '보장 안 됨'], ['쓰는 자료구조', '스택 또는 재귀']],
    when: '길이 있는지만 알면 되거나, 모든 경우를 끝까지 따라가 볼 때 써요. 순환 찾기와 위상 정렬의 바탕이에요.',
    code: ['const stack = [start];', 'while (stack.length) {', '  const cur = stack.pop();      // 맨 위에서 꺼내기', '  if (seen[cur]) continue;', '  seen[cur] = true;', '  if (cur === goal) break;', '  for (const next of neighbors(cur))', '    if (!seen[next]) { from[next] = cur; stack.push(next); }', '}', '', '// from을 거꾸로 따라가면 길'],
  },
  {
    id: 'dijkstra', name: '다익스트라', face: 'content', run: weighted(false),
    tagline: '발이 덜 더러워지는 길로',
    story: '진흙은 그냥 바닥보다 5배나 힘들어요. 칸 수가 적어도 진흙투성이면 손해예요! 지금까지 제일 덜 힘든 칸부터 차근차근 넓혀가요. 새 신발 더럽히지 마세요!',
    idea: ['지금까지 비용이 가장 적은 칸을 꺼내요. 그 비용은 확정돼요.', '그 칸을 거쳐 옆 칸으로 가는 비용을 계산해요.', '전에 알던 것보다 싸면 고쳐 적어요.'],
    facts: [['시간', 'O((V + E) log V)'], ['추가 메모리', 'O(V + E)'], ['가장 싼 길', '보장'], ['조건', '비용이 음수면 안 됨']],
    when: '지도 길찾기와 네트워크 경로처럼 길마다 비용이 다를 때 써요. 시간은 이진 힙을 쓸 때의 값이에요.',
    code: priced('pq.push(next, d);', 'dist.fill(Infinity); dist[start] = 0; pq.push(start, 0);'),
  },
  {
    id: 'astar', name: 'A* 탐색', face: 'proud', run: weighted(true),
    tagline: '울음소리가 나는 쪽부터',
    story: '이번엔 우는 스피키가 어느 쪽에 있는지 알아요! 지금까지 온 비용에 남은 거리의 짐작을 더해서, 가망 있는 칸부터 봐요. 엉뚱한 쪽은 거의 안 가요.',
    idea: ['온 비용과 남은 거리 짐작을 더해 점수를 매겨요.', '점수가 가장 작은 칸부터 꺼내요.', '한 칸 갈 때 짐작이 그 칸의 비용보다 많이 줄지 않으면 가장 싼 길을 찾아요.'],
    facts: [['시간', '짐작이 좋을수록 빨라짐'], ['추가 메모리', 'O(V + E)'], ['가장 싼 길', '짐작이 일관적이면 보장'], ['여기서 쓴 짐작', '가로 + 세로 칸 수']],
    when: '게임 캐릭터의 길찾기에 널리 써요. 짐작을 0으로 두면 다익스트라와 똑같아져요.',
    code: priced('pq.push(next, d + guess(next, goal));', 'dist.fill(Infinity); dist[start] = 0; pq.push(start, guess(start, goal));'),
  },
];
