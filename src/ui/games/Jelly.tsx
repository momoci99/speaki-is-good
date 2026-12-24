import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { loadFace, type Face } from '../../lib/assets.ts';
import { blip, unlock } from '../../lib/audio.ts';
import { World, type Jelly as J } from '../../lib/games/jelly.ts';
import { record, useProgress } from '../../lib/progress.ts';
import { Living } from '../Living.tsx';
import { Shell } from './Shell.tsx';

const FACES: Face[] = ['happy', 'calm', 'content', 'proud', 'laugh', 'dumb', 'drool', 'moved', 'ouch', 'shout'], W = 900, H = 860;
export default function Jelly() {
  const cv = useRef<HTMLCanvasElement>(null), hold = useRef<{ j: J; dx: number; dy: number; x: number; y: number; px: number; py: number; t: number } | null>(null), best = useProgress().best.jelly;
  const [world] = useState(() => { const w = new World(W, H); for (let i = 0; i < 14; i++) w.add(80 + Math.random() * 740, 60 + Math.random() * 400, 34 + Math.random() * 34, i % 8); return w; });
  const [info, setInfo] = useState({ n: 14, checks: 0, all: 0, ms: 0 }), [grid, setGrid] = useState(true), [up, setUp] = useState(false), [pops, setPops] = useState(0);
  useEffect(() => {
    let live = true, raf = 0, prev = performance.now(), shown = 0, spent = 0;
    const imgs: HTMLImageElement[] = [];
    world.onHit = (p, j) => blip(Math.min(1, 1.1 - j.r / 90 + p / 9000));
    void Promise.all(FACES.map(loadFace)).then(l => { imgs.push(...l); }).catch(e => console.warn(e));
    const loop = (now: number) => {
      if (!live) return;
      const dt = Math.min(0.033, Math.max(0, now - prev) / 1000), el = cv.current!, h = hold.current;
      prev = now;
      if (h) { const k = Math.min(1, dt * 22), nx = h.j.x + (h.x + h.dx - h.j.x) * k, ny = h.j.y + (h.y + h.dy - h.j.y) * k; if (dt) { h.j.vx = (nx - h.j.x) / dt; h.j.vy = (ny - h.j.y) / dt; } h.j.x = nx; h.j.y = ny; }
      const t0 = performance.now();
      world.step(dt, h?.j ?? null);
      spent += (performance.now() - t0 - spent) * 0.1;
      const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(el.clientWidth * dpr), k = w / W;
      if (el.width !== w) { el.width = w; el.height = Math.round((w * H) / W); }
      const g = el.getContext('2d')!;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.fillStyle = '#eef5ea'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#dcebdc'; for (let y = 0; y < 9; y++) for (let x = y % 2; x < 10; x += 2) g.fillRect(x * 90, y * 96, 90, 96);
      for (const j of world.all) {
        const im = imgs[j.hurt > 0 ? (j.hurt > 0.45 ? 8 : 9) : h?.j === j ? 9 : j.face], s = Math.max(-0.3, Math.min(0.42, j.press));
        g.save(); g.translate(j.x, j.y);
        g.fillStyle = 'rgba(59,42,60,.13)'; g.beginPath(); g.ellipse(0, j.r * 0.9, j.r * 0.9, j.r * 0.16, 0, 0, 7); g.fill();
        g.rotate(j.turn); g.scale(1 + s * 0.8, 1 - s);
        if (im) { const f = (j.r * 2.34) / im.height; g.drawImage(im, (-im.width * f) / 2, (-im.height * f) / 2, im.width * f, im.height * f); }
        g.restore();
      }
      if (now - shown > 250) { shown = now; const n = world.all.length; setInfo({ n, checks: world.checks, all: ((n * (n - 1)) / 2) * 4, ms: spent }); }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { live = false; cancelAnimationFrame(raf); };
  }, [world]);
  const at = (e: PointerEvent) => { const r = cv.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const add = (n: number, x?: number, y?: number) => { unlock(); for (let i = 0; i < n && world.all.length < 600; i++) world.add(x ?? 50 + Math.random() * (W - 100), y ?? (world.gravity > 0 ? 40 + Math.random() * 200 : H - 40 - Math.random() * 200), n > 1 ? 15 + Math.random() * 18 : 26 + Math.random() * 30, Math.floor(Math.random() * 8)); setPops(p => p + 1); record('jelly', world.all.length); };
  const down = (e: PointerEvent<HTMLCanvasElement>) => { unlock(); e.currentTarget.setPointerCapture(e.pointerId); const p = at(e), j = [...world.all].reverse().find(o => Math.hypot(o.x - p.x, o.y - p.y) < o.r); if (j) { j.press = 0.3; hold.current = { j, dx: j.x - p.x, dy: j.y - p.y, ...p, px: p.x, py: p.y, t: 0 }; blip(0.8); } else add(1, p.x, p.y); };
  const moveTo = (e: PointerEvent<HTMLCanvasElement>) => { if (hold.current) Object.assign(hold.current, at(e)); };
  const shake = () => { unlock(); for (const j of world.all) { j.vx += (Math.random() - 0.5) * 1800; j.vy -= Math.sign(world.gravity) * (500 + Math.random() * 1100); } };
  return <Shell id="jelly" side={<>
    <div className="talk"><Living face={info.n > 250 ? 'dread' : pops > 3 ? 'squeeze' : 'happy'} /><div className="bubble"><p>{info.n > 250 ? '너무 많아요! 스피키가 찌부러져요!' : info.n > 80 ? '와글와글! 볼따구가 가득해요!' : '빈 곳을 누르면 스피키가 떨어져요. 잡아서 던져보세요. 너무 세게는 던지지 마세요!'}</p></div></div>
    <p className="huge">{info.n}<small>마리</small></p>
    <div className="two"><button className="btn main" disabled={info.n >= 600} onClick={() => add(20)}>20마리 쏟기</button><button className="btn" onClick={shake}>부르르 흔들기</button>
      <button className="btn" aria-pressed={up} onClick={() => { world.gravity *= -1; setUp(!up); }}>중력 뒤집기</button><button className="btn" onClick={() => { world.all.length = 0; hold.current = null; }}>다 내보내기</button></div>
    <dl><div><dt>전부 재보면</dt><dd>{info.all.toLocaleString()}번</dd></div><div><dt>지금 재는 횟수</dt><dd>{info.checks.toLocaleString()}번</dd></div><div><dt>계산 시간</dt><dd>{info.ms.toFixed(1)}ms</dd></div></dl>
    <button className="btn" aria-pressed={grid} onClick={() => { world.useGrid = !grid; setGrid(!grid); }}>바둑판 나누기 {grid ? '켜짐' : '꺼짐'}</button>
    {best !== undefined && <p className="hint">가장 많이 모은 스피키: {best}마리</p>}
  </>} tip={<p>스피키 600마리가 부딪히는지 다 재보면 한 번에 179,700번이에요. 그런데 멀리 있는 둘은 절대 안 부딪히죠. 그래서 바닥을 바둑판으로 나누고 옆 칸에 있는 스피키끼리만 재요. 화면 한 장마다 네 번씩 나눠 계산해서 더 부드러워요. 바둑판을 꺼보면 숫자가 확 늘어나요!</p>}>
    <div className="stage"><canvas ref={cv} className="grab" role="img" aria-label="스피키들이 통통 튀는 놀이터" style={{ aspectRatio: `${W} / ${H}` }} onPointerDown={down} onPointerMove={moveTo} onPointerUp={() => { hold.current = null; }} onPointerCancel={() => { hold.current = null; }} /></div>
  </Shell>;
}
