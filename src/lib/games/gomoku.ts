// 오목 AI. 알파베타 가지치기로 몇 수 앞을 본다.
export const N = 13;
export type Stone = 0 | 1 | 2; // 빈칸, 사람, 스피키
const LINES: number[][] = [], THROUGH: number[][] = Array.from({ length: N * N }, () => []);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
  const ex = x + dx * 4, ey = y + dy * 4;
  if (ex >= N || ey >= N || ey < 0) continue;
  const line = [0, 1, 2, 3, 4].map(k => (y + dy * k) * N + x + dx * k);
  line.forEach(c => THROUGH[c].push(LINES.length));
  LINES.push(line);
}
const WORTH = [0, 1, 14, 160, 2200, 1e6], WIN = 5e5;
export interface Thought { move: number; ideas: { at: number; score: number }[]; nodes: number; cuts: number }

export function winner(b: ArrayLike<number>): { who: Stone; line: number[] } | null {
  for (const l of LINES) { const s = b[l[0]]; if (s && l.every(c => b[c] === s)) return { who: s as Stone, line: l }; }
  return null;
}

/** me 차례에서 둘 곳을 고른다. depth 수 앞까지, 자리마다 wide 개의 후보만 본다. */
export function think(board: ArrayLike<number>, me: 1 | 2, depth: number, wide = 10, rand: () => number = Math.random): Thought {
  const b = Uint8Array.from(board), cnt = [new Uint8Array(LINES.length), new Uint8Array(LINES.length), new Uint8Array(LINES.length)];
  LINES.forEach((l, i) => { for (const c of l) if (b[c]) cnt[b[c]][i]++; });
  let score = 0, nodes = 0, cuts = 0; // score 는 me 쪽에서 본 점수
  const you = 3 - me;
  const value = (l: number) => { const m = cnt[me][l], y = cnt[you][l]; return m && y ? 0 : m ? WORTH[m] : -WORTH[y]; };
  // 상대 돌이 하나도 없는 줄을 돌 개수별로 센다. 다음 차례가 누구인지에 따라 이 수의 무게가 달라진다.
  const open = [[], Array(6).fill(0), Array(6).fill(0)] as number[][];
  const count = (l: number, d: number) => { const m = cnt[me][l], y = cnt[you][l]; if (m && !y) open[me][m] += d; else if (y && !m) open[you][y] += d; };
  LINES.forEach((_, l) => { score += value(l); count(l, 1); });
  // 멈춘 순간 둘 차례인 쪽이 유리하다: 넷이 있으면 이기고, 막을 넷이 둘이면 진다
  const settle = (who: number) => { const s = who === me ? 1 : -1, foe = 3 - who; return open[who][4] ? s * 4e5 : open[foe][4] > 1 ? -s * 3e5 : score + s * (open[foe][4] ? 0 : Math.min(3, open[who][3]) * 700); };
  const put = (c: number, who: number, d: 1 | -1) => { for (const l of THROUGH[c]) { score -= value(l); count(l, -1); cnt[who][l] += d; count(l, 1); score += value(l); } b[c] = d > 0 ? who : 0; };
  // 그 자리에 두면 내 줄과 상대 줄에 얼마나 중요한지
  const urgent = (c: number, who: number) => { let s = 0; for (const l of THROUGH[c]) { const m = cnt[who][l], y = cnt[3 - who][l]; if (!y) s += WORTH[m + 1] - WORTH[m]; if (!m) s += (WORTH[y + 1] - WORTH[y]) * 0.8; } return s; };
  const options = (who: number) => {
    const out: [number, number][] = [];
    for (let c = 0; c < N * N; c++) {
      if (b[c]) continue;
      const x = c % N, y = (c / N) | 0;
      let near = false;
      for (let j = Math.max(0, y - 2); j <= Math.min(N - 1, y + 2) && !near; j++) for (let i = Math.max(0, x - 2); i <= Math.min(N - 1, x + 2); i++) if (b[j * N + i]) { near = true; break; }
      if (near) out.push([c, urgent(c, who)]);
    }
    return out.sort((p, q) => q[1] - p[1]).slice(0, wide).map(p => p[0]);
  };
  const search = (left: number, who: number, alpha: number, beta: number): number => {
    nodes++;
    if (Math.abs(score) > WIN || !left) return Math.abs(score) > WIN ? score * (1 + left * 0.01) : settle(who); // 빨리 이기고 늦게 진다
    const mine = who === me, list = options(who);
    if (!list.length) return 0;
    let best = mine ? -Infinity : Infinity;
    for (const c of list) {
      put(c, who, 1);
      const v = search(left - 1, 3 - who, alpha, beta);
      put(c, who, -1);
      if (mine) { best = Math.max(best, v); alpha = Math.max(alpha, v); } else { best = Math.min(best, v); beta = Math.min(beta, v); }
      if (alpha >= beta) { cuts++; break; }
    }
    return best;
  };
  const list = options(me), ideas: Thought['ideas'] = [];
  if (!list.length) return { move: b[(N * N) >> 1] ? b.indexOf(0) : (N * N) >> 1, ideas, nodes, cuts };
  for (const at of list) {
    put(at, me, 1);
    // 후보끼리 비교해 보여주려고 맨 위에서는 자르지 않는다
    ideas.push({ at, score: search(depth - 1, you, -Infinity, Infinity) });
    put(at, me, -1);
  }
  ideas.sort((p, q) => q.score - p.score);
  const top = ideas.filter(i => i.score >= ideas[0].score - (depth === 1 ? 60 : 0));
  return { move: top[Math.floor(rand() * top.length)].at, ideas, nodes, cuts };
}
