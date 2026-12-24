import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { chase, openField, WALLS } from '../../lib/games/rules.ts';
import { SIZE, type Cell, type Maze as M } from '../../lib/maze.ts';
import { calmMotion } from '../../lib/player.ts';
import { earn, record, useProgress } from '../../lib/progress.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { useFaces } from '../useFaces.ts';
import { Shell, Stars } from './Shell.tsx';

const GOALS = [70, 130, 180];
export default function Maze() {
  const [m, setM] = useState<M>(openField), [at, setAt] = useState(-1), [pen, setPen] = useState(-1), [left, setLeft] = useState(0), [prize, setPrize] = useState(0);
  const cv = useRef<HTMLCanvasElement>(null), now = useRef(m), erase = useRef<Cell | null>(null), wait = useRef(-1), last = useRef(-1), timer = useRef(0);
  const best = useProgress().best.maze, faces = useFaces('evil', 'sob', 'laugh', 'dumb'), used = m.cells.filter(c => c === 1).length;
  const film = useMemo(() => (left ? chase(m) : null), [left, m]), running = at >= 0 && film && at < film.steps.length - 1, over = !!film && at >= film.steps.length - 1, step = film && at >= 0 ? film.steps[Math.min(at, film.steps.length - 1)] : null;
  const stars = over && film.found ? GOALS.filter(g => film.seen >= g).length : 0;
  useEffect(() => {
    const el = cv.current!, draw = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(el.clientWidth * dpr), k = W / SIZE, g = el.getContext('2d')!;
      if (el.width !== W) { el.width = W; el.height = W; }
      g.fillStyle = '#eef5ea'; g.fillRect(0, 0, W, W);
      for (let c = 0; c < SIZE * SIZE; c++) {
        const x = (c % SIZE) * k, y = ((c / SIZE) | 0) * k, mark = step?.mark[c] ?? 0;
        if (m.cells[c] === 1) { g.fillStyle = '#3b2a3c'; g.beginPath(); g.roundRect(x + 1, y + 1, k - 2, k - 2, k * 0.2); g.fill(); g.fillStyle = '#6d5472'; g.beginPath(); g.roundRect(x + 1, y + 1, k - 2, k * 0.72, k * 0.2); g.fill(); }
        else { g.fillStyle = step?.path.includes(c) ? '#ffe08a' : mark === 2 ? '#ffb3b3' : mark === 1 ? '#ffe9c2' : '#f8fbf5'; g.beginPath(); g.roundRect(x + 1, y + 1, k - 2, k - 2, k * 0.15); g.fill(); }
      }
      const who = (c: number, im?: HTMLImageElement) => im && g.drawImage(im, (c % SIZE) * k - k * 0.45, ((c / SIZE) | 0) * k - k * 0.75, k * 1.9, k * 2);
      who(m.goal, over && film?.found ? faces.laugh : faces.sob); who(step && step.cur >= 0 ? step.cur : m.start, step ? faces.dumb : faces.evil);
      if (pen >= 0) { g.strokeStyle = '#b83f52'; g.lineWidth = 4 * dpr; g.strokeRect((pen % SIZE) * k + 2, ((pen / SIZE) | 0) * k + 2, k - 4, k - 4); }
    };
    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(el);
    return () => ro.disconnect();
  }, [m, step, pen, faces, over, film]);
  useEffect(() => () => cancelAnimationFrame(timer.current), []);
  const change = (list: number[], v: Cell) => {
    if (running) return;
    const cells = [...now.current.cells];
    let n = cells.filter(c => c === 1).length, any = false;
    for (const c of list) if (c !== m.start && c !== m.goal && cells[c] !== v && (v === 0 || n < WALLS)) { cells[c] = v; n += v ? 1 : -1; any = true; }
    if (any) { now.current = { ...m, cells }; setM(now.current); setAt(-1); setLeft(0); blip(n / WALLS); }
  };
  const cell = (e: PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = Math.floor(((e.clientX - r.left) / r.width) * SIZE), y = Math.floor(((e.clientY - r.top) / r.height) * SIZE); return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x; };
  const drag = (e: PointerEvent<HTMLCanvasElement>) => { const c = cell(e); if (erase.current === null || c < 0) return; if (wait.current >= 0) { if (c === wait.current) return; erase.current = now.current.cells[c] === 1 ? 0 : 1; if (!erase.current) change([wait.current], 0); last.current = wait.current; wait.current = -1; } // 벽에서 시작해도 빈 곳으로 그으면 이어 그린다
    const f = last.current < 0 ? c : last.current, dx = (c % SIZE) - (f % SIZE), dy = ((c / SIZE) | 0) - ((f / SIZE) | 0), n = Math.max(1, Math.abs(dx), Math.abs(dy)); change(Array.from({ length: n + 1 }, (_, i) => Math.round(((f / SIZE) | 0) + (dy * i) / n) * SIZE + Math.round((f % SIZE) + (dx * i) / n)), erase.current); last.current = c; };
  const down = (e: PointerEvent<HTMLCanvasElement>) => { unlock(); setPen(-1); e.currentTarget.setPointerCapture(e.pointerId); const c = cell(e); if (c < 0) return; erase.current = 1; last.current = -1; wait.current = now.current.cells[c] === 1 ? c : -1; drag(e); };
  const lift = () => { if (wait.current >= 0) change([wait.current], 0); wait.current = -1; erase.current = null; };
  const keys = (e: KeyboardEvent) => { const c = pen < 0 ? m.start : pen, x = c % SIZE, y = (c / SIZE) | 0, to = { ArrowLeft: x ? c - 1 : c, ArrowRight: x < SIZE - 1 ? c + 1 : c, ArrowUp: y ? c - SIZE : c, ArrowDown: y < SIZE - 1 ? c + SIZE : c }[e.key]; if (to !== undefined) setPen(to); else if (e.key === ' ' || e.key === 'Enter') change([c], m.cells[c] === 1 ? 0 : 1); else return; e.preventDefault(); };
  const go = () => {
    unlock(); setPrize(0); setLeft(l => l + 1);
    const r = chase(now.current), end = r.steps.length - 1;
    const finish = () => { setAt(end); if (!r.found) return; const s = GOALS.filter(g => r.seen >= g).length, fresh = record('maze', r.seen); if (fresh) { const p = 1 + s * 2; earn(p); setPrize(p); } cry(); if (s) burst(cv.current); };
    if (calmMotion()) { finish(); return; }
    let t = 0, prev = performance.now(); const speed = Math.max(120, end / 9);
    setAt(0);
    timer.current = requestAnimationFrame(function loop(time) { t += (Math.min(100, Math.max(0, time - prev)) / 1000) * speed; prev = time; if (t >= end) { finish(); return; } setAt(Math.floor(t)); blip((t / end)); timer.current = requestAnimationFrame(loop); });
  };
  return <Shell id="maze" side={<>
    <div className="talk"><Living face={over ? (film.found ? (stars > 1 ? 'dread' : 'laugh') : 'sob') : running ? 'dumb' : 'evil'} /><div className="bubble" aria-live={running ? 'off' : 'polite'}><p>
      {over ? !film.found ? '길을 다 막으면 어떡해요! 우는 스피키를 못 구하잖아요. 한 칸은 열어주세요, 흐엥.' : `스피키가 ${film.seen}칸이나 뒤졌어요!${stars === 3 ? ' 너무 심술궂어요!' : ` ${GOALS[stars]}칸을 넘기면 별이 하나 더!`}` : running ? '어디지... 여기인가... 울음소리가 나는데...' : `벽을 ${WALLS}개까지 쌓을 수 있어요. 구하러 가는 스피키가 헤매게 만들어보세요. 길은 꼭 남겨주세요!`}</p></div></div>
    <p className="huge">{step ? step.seen : WALLS - used}<small>{step ? '칸을 뒤짐' : '개 남은 벽'}</small></p>
    {over && film.found && <Stars n={stars} />}{prize > 0 && <p className="q">새 기록! 간식 {prize}개를 받았어요.</p>}
    <button className="btn main big" disabled={!!running} onClick={go}>스피키 출발!</button>
    <button className="btn" disabled={!!running || !used} onClick={() => { now.current = openField(); setM(now.current); setAt(-1); setLeft(0); }}>벽 전부 치우기</button>
    {best !== undefined && <p className="hint">최고 기록: {best}칸</p>}
  </>} tip={<p>A*는 목표와 가까워 보이는 칸부터 봐요. 그래서 목표 바로 앞을 주머니처럼 막으면, 가까운데 못 가는 칸을 잔뜩 뒤지게 돼요. 짐작이 빗나가게 만드는 게 비법이에요! 마구 흩뿌린 벽은 별로 안 통해요.</p>}>
    <div className="stage"><canvas ref={cv} className="paintable" tabIndex={0} role="application" aria-label="벽을 그리는 판. 화살표로 옮기고 스페이스로 벽을 놓거나 치워요" style={{ aspectRatio: 1 }} onPointerDown={down} onPointerMove={drag} onPointerUp={lift} onPointerCancel={() => { wait.current = -1; erase.current = null; }} onKeyDown={keys} /></div>
  </Shell>;
}
