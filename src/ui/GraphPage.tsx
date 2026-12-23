import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { blip } from '../lib/audio.ts';
import { HALLS } from '../lib/halls.ts';
import { GRAPHS, makeMaze, SIZE, type Cell, type Maze, type MazeStep } from '../lib/maze.ts';
import { calmMotion, usePlayer } from '../lib/player.ts';
import { markDone } from '../lib/progress.ts';
import { Lab } from './Lab.tsx';
import { useFaces } from './useFaces.ts';
import { useStage } from './useStage.ts';

// 알고리즘을 바꿔도 같은 미로를 쓰도록 페이지 밖에 둔다.
let shared: Maze = makeMaze('maze');
const TOOLS = [['1', '벽'], ['2', '진흙'], ['0', '지우개']] as const;
const LESSONS = HALLS.find(h => h.id === 'graph')!.items;
const MOOD = { visit: 'happy', look: 'dumb', push: 'content', path: 'delight', done: 'laugh', info: 'calm' } as const;

export default function GraphPage({ id }: { id: string }) {
  const algo = GRAPHS.find(g => g.id === id)!;
  const [maze, setMaze] = useState(shared);
  const [tool, setTool] = useState<string>('1');
  const player = usePlayer<MazeStep>(() => { const r = algo.run(maze); return { steps: r.steps, happy: r.found }; });
  const results = useMemo(() => GRAPHS.map(g => ({ g, r: g.run(maze) })), [maze]);
  const { proud, sob, laugh, delight } = useFaces('proud', 'sob', 'laugh', 'delight');
  const calm = useMemo(calmMotion, []);
  const drag = useRef<'paint' | 'start' | 'goal' | null>(null);

  useEffect(() => {
    if (player.speed < 2) player.setSpeed(3);
    player.onStep = s => { if (s.at >= 0) blip(s.kind === 'path' ? s.path.length / 60 : ((s.at / SIZE) | 0) / SIZE); };
    player.onFinish = () => markDone(`graph/${id}`);
  }, [player, id]);

  const change = (m: Maze) => {
    shared = now.current = m;
    setMaze(m);
    const r = algo.run(m);
    player.load(r.steps, r.found);
  };

  const cellAt = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * SIZE), y = Math.floor(((e.clientY - r.top) / r.height) * SIZE);
    return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x;
  };
  const now = useRef(maze); // 한 번 그려지기 전에 이벤트가 여러 번 와도 앞의 획을 잃지 않게 최신 미로를 들고 있는다
  const last = useRef(-1);
  const [pen, setPen] = useState(-1); // 키보드로 옮기는 붓
  const paint = (list: number[], v: Cell) => {
    const m = now.current, hit = new Set(list.filter(c => c !== m.start && c !== m.goal && m.cells[c] !== v));
    if (hit.size) change({ ...m, cells: m.cells.map((o, i) => (hit.has(i) ? v : o)) });
  };
  const draw = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = cellAt(e), m = now.current;
    if (!drag.current) return;
    if (c < 0) { last.current = -1; return; }
    if (drag.current === 'paint') {
      // 빨리 그어도 끊기지 않게 직전 칸에서 이어 칠한다
      const from = last.current < 0 ? c : last.current, x0 = from % SIZE, y0 = (from / SIZE) | 0, dx = (c % SIZE) - x0, dy = ((c / SIZE) | 0) - y0, far = Math.max(Math.abs(dx), Math.abs(dy), 1);
      paint(Array.from({ length: far + 1 }, (_, i) => Math.round(y0 + (dy * i) / far) * SIZE + Math.round(x0 + (dx * i) / far)), +tool as Cell);
      last.current = c;
    } else {
      const other = drag.current === 'start' ? m.goal : m.start;
      if (c === other || m[drag.current] === c || m.cells[c] === 1) return;
      change({ ...m, [drag.current]: c });
    }
  };
  const down = (e: PointerEvent<HTMLCanvasElement>) => {
    const c = cellAt(e), m = now.current;
    e.currentTarget.setPointerCapture(e.pointerId);
    last.current = -1;
    drag.current = c === m.start ? 'start' : c === m.goal ? 'goal' : 'paint';
    draw(e);
  };
  const key = (e: KeyboardEvent) => {
    const at = pen < 0 ? now.current.start : pen, x = at % SIZE, y = (at / SIZE) | 0;
    const to = { ArrowLeft: x > 0 ? at - 1 : at, ArrowRight: x < SIZE - 1 ? at + 1 : at, ArrowUp: y > 0 ? at - SIZE : at, ArrowDown: y < SIZE - 1 ? at + SIZE : at }[e.key];
    if (to !== undefined) setPen(to); else if (e.key === ' ' || e.key === 'Enter') paint([at], +tool as Cell); else return;
    e.preventDefault();
    e.stopPropagation();
  };

  const stage = useStage(player, cv => {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr);
    if (!W) return;
    if (cv.width !== W) cv.width = cv.height = W;
    const g = cv.getContext('2d')!, k = W / SIZE, s = player.step;
    g.imageSmoothingQuality = 'high';
    const xy = (c: number) => [(c % SIZE) * k, ((c / SIZE) | 0) * k];
    const pop = calm ? 1 : Math.min(1, player.anim * 1.4);
    g.fillStyle = '#eef5ea';
    g.fillRect(0, 0, W, W);
    maze.cells.forEach((v, c) => {
      const [x, y] = xy(c);
      if (v === 2) { g.fillStyle = '#c9a889'; g.fillRect(x, y, k + 1, k + 1); }
      const m = s.mark[c];
      if (m) {
        const fresh = c === s.at && (s.kind === 'visit' || s.kind === 'push') ? pop : 1;
        const r = k * (0.46 * fresh + 0.02);
        g.fillStyle = m === 2 ? (v === 2 ? '#dd8a7c' : '#ffb9b9') : (v === 2 ? '#e2b04a' : '#ffe08a');
        g.beginPath();
        g.roundRect(x + k / 2 - r, y + k / 2 - r, 2 * r, 2 * r, k * 0.2);
        g.fill();
        if (s.dist[c] < Infinity && k > 26) {
          g.fillStyle = '#3b2a3c';
          g.font = `${k * 0.36}px Jua, sans-serif`;
          g.textAlign = 'center';
          g.textBaseline = 'middle';
          g.fillText(String(s.dist[c]), x + k / 2, y + k / 2 + k * 0.03);
        }
      }
    });
    g.fillStyle = 'rgba(59,42,60,.07)';
    for (let i = 1; i < SIZE; i++) { g.fillRect(i * k, 0, 1, W); g.fillRect(0, i * k, W, 1); }
    maze.cells.forEach((v, c) => {
      if (v !== 1) return;
      const [x, y] = xy(c);
      g.fillStyle = '#55405a';
      g.fillRect(x, y, k + 0.6, k + 0.6);
      if (maze.cells[c - SIZE] !== 1) { g.fillStyle = '#7d6483'; g.fillRect(x, y, k + 0.6, k * 0.2); }
    });
    if (s.at >= 0 && s.kind === 'look') {
      const [x, y] = xy(s.at);
      g.strokeStyle = '#3f6fae';
      g.lineWidth = 4 * dpr;
      g.strokeRect(x + 2 * dpr, y + 2 * dpr, k - 4 * dpr, k - 4 * dpr);
    }
    if (s.path.length > 1) {
      g.strokeStyle = '#b83f52';
      g.lineWidth = k * 0.2;
      g.lineJoin = g.lineCap = 'round';
      g.beginPath();
      s.path.forEach((c, i) => { const [x, y] = xy(c); g[i ? 'lineTo' : 'moveTo'](x + k / 2, y + k / 2); });
      g.stroke();
    }
    const put = (img: HTMLImageElement | undefined, x: number, y: number, size: number) => {
      if (img) g.drawImage(img, x + k / 2 - (size * img.width) / img.height / 2, y + k * 0.95 - size, (size * img.width) / img.height, size);
    };
    const [gx, gy] = xy(maze.goal);
    put(s.kind === 'done' ? laugh : sob, gx, gy, k * 2);
    if (s.cur >= 0 && !s.path.length) {
      const [x, y] = xy(s.cur);
      g.strokeStyle = '#3b2a3c';
      g.lineWidth = 3 * dpr;
      g.strokeRect(x + dpr, y + dpr, k - 2 * dpr, k - 2 * dpr);
    }
    if (pen >= 0) {
      const [x, y] = xy(pen);
      g.strokeStyle = '#b83f52';
      g.lineWidth = 4 * dpr;
      g.setLineDash([k * 0.25, k * 0.15]);
      g.strokeRect(x + 2 * dpr, y + 2 * dpr, k - 4 * dpr, k - 4 * dpr);
      g.setLineDash([]);
    }
    // 구하러 가는 스피키는 길이 정해지면 걸어간다.
    let [x, y] = xy(maze.start);
    if (s.path.length > 1) {
      const [ax, ay] = xy(s.path.at(-2)!), [bx, by] = xy(s.path.at(-1)!), t = calm ? 1 : player.anim;
      x = ax + (bx - ax) * t;
      y = ay + (by - ay) * t - Math.sin(Math.PI * t) * k * 0.25;
      if (s.kind === 'done') { x = ax; y = ay; }
    }
    put(s.path.length > 1 ? delight : proud, x, y, k * 2);
  });

  return <Lab
    hall="graph" lesson={algo} lessons={LESSONS} player={player} mood={MOOD}
    stage={<canvas ref={stage} className="paintable" role="img" aria-label={`미로. ${player.step.note}`} style={{ aspectRatio: 1 }}
      tabIndex={0} onKeyDown={key} onBlur={() => setPen(-1)}
      onPointerDown={down} onPointerMove={draw} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} />}
    count={`둘러본 칸 ${player.step.seen}개`}
    buttons={<button className="btn" onClick={() => change(makeMaze('maze'))}>새 미로</button>}
    extra={<>
      <div className="tools" role="group" aria-label="미로 그리기">
        {TOOLS.map(([v, name]) => <button key={v} className="btn" aria-pressed={tool === v} onClick={() => setTool(v)}>{name}</button>)}
        <button className="btn" onClick={() => change(makeMaze('field'))}>빈 들판</button>
      </div>
      <p className="hint">미로 위를 끌면 그려집니다. 두 스피키도 끌어서 옮길 수 있어요. 진흙은 한 칸에 비용이 5입니다. 키보드로는 미로를 고른 뒤 화살표로 옮기고 스페이스로 칠합니다.</p>
      <table className="versus">
        <thead><tr><th>같은 미로에서</th><th>칸 수</th><th>비용</th><th>둘러봄</th></tr></thead>
        <tbody>{results.map(({ g, r }) => (
          <tr key={g.id} className={g.id === id ? 'on' : ''}>
            <th><a href={`#/graph/${g.id}`}>{g.name}</a></th>
            {r.found ? <><td>{r.length}</td><td>{r.cost}</td></> : <td colSpan={2}>길 없음</td>}<td>{r.seen}</td>
          </tr>))}</tbody>
      </table>
    </>}
  />;
}
