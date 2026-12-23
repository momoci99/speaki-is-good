import { useEffect, useRef, useState } from 'react';
import { faceUrl } from '../lib/assets.ts';
import { blip, cry, hush, unlock } from '../lib/audio.ts';
import { markDone } from '../lib/progress.ts';
import { josa } from '../lib/josa.ts';
import { BULK, CpuSand } from '../lib/sand/cpu.ts';
import { GpuSand, type View } from '../lib/sand/gpu.ts';
import { makePictures } from '../lib/sand/pictures.ts';
import { SORTS } from '../lib/sorts.ts';
import { SoundOptions } from './Lab.tsx';
import { Nav } from './Nav.tsx';

const GPU_SIZES = [512, 1024, 2048, 4096];
const count = (side: number) => (side * side).toLocaleString('ko-KR');
const WHOLE: View = { x: 0.5, y: 0.5, span: 1 };
type Status = 'failed' | 'loading' | 'ready' | 'sorting' | 'done';

export default function SandPage({ id }: { id: string }) {
  const [gpu, setGpu] = useState<boolean | null>(null); // 아직 모르면 null
  const [side, setSide] = useState(id === 'gpu' ? (innerWidth < 700 ? 1024 : 4096) : BULK[id].slow ? 64 : 512);
  const [seconds, setSeconds] = useState(id === 'gpu' ? 8 : 12);
  const [status, setStatus] = useState<Status>('loading');
  const [round, setRound] = useState(0);
  const [progress, setProgress] = useState(0);
  const box = useRef<HTMLDivElement>(null);
  const view = useRef<View>({ ...WHOLE });
  const go = useRef(false);
  const dirty = useRef(true);
  const secs = useRef(seconds);
  useEffect(() => { secs.current = seconds; }, [seconds]);

  const onGpu = id === 'gpu';
  const sort = SORTS.find(s => s.id === id);

  useEffect(() => {
    let live = true, raf = 0, sand: GpuSand | null = null;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('role', 'img');
    canvas.setAttribute('aria-label', '모래알처럼 흩어진 스피키가 정렬되는 모습');
    box.current!.replaceChildren(canvas);
    setStatus('loading');
    setProgress(0);
    Object.assign(view.current, WHOLE);

    const fail = (e: unknown) => {
      if (!live) return;
      console.warn('모래를 다루지 못했습니다.', e);
      live = false;
      go.current = false;
      cancelAnimationFrame(raf);
      setStatus('failed');
    };
    void (async () => {
      const pics = await makePictures();
      if (!live) return;
      if (onGpu) {
        try { sand = await GpuSand.create(canvas, side, pics); } catch (e) { console.warn('GPU 정렬을 준비하지 못했습니다.', e); }
        if (!live) { sand?.destroy(); return; }
        if (!sand) {
          // 이 크기가 버거우면 한 단계 낮춰 보고, 그래도 안 되면 안내한다.
          if (navigator.gpu && side > GPU_SIZES[0]) setSide(side / 2); else setGpu(false);
          return;
        }
        setGpu(true);
        void sand.lost.then(fail); // 직접 치울 때는 live가 먼저 꺼져 있어 걸리지 않는다
      }
      const cpu = onGpu ? null : new CpuSand(canvas, side, pics.big, BULK[id]);
      sand?.shuffle();
      cpu?.draw();
      dirty.current = true;
      setStatus('ready');
      let prev = performance.now(), debt = 0, shown = 0, over = false;
      const loop = (now: number) => {
        if (!live) return;
        const dt = Math.min(0.05, Math.max(0, now - prev) / 1000);
        prev = now;
        if (sand) {
          const px = Math.round(canvas.clientWidth * Math.min(2, devicePixelRatio));
          if (px && canvas.width !== px) { canvas.width = canvas.height = px; dirty.current = true; }
        }
        if (go.current && !over) {
          let part = 0;
          if (sand) {
            debt += (dt * sand.passes.length) / secs.current;
            if (debt >= 1) { over = sand.advance(Math.floor(debt)); debt %= 1; }
            part = sand.done / sand.passes.length;
          } else if (cpu) {
            cpu.advance(dt, secs.current);
            shown += dt / secs.current;
            part = Math.min(0.99, shown);
            over = cpu.finished;
          }
          dirty.current = true;
          setProgress(over ? 1 : part);
          blip(over ? 1 : part * 0.7 + Math.random() * 0.3);
          if (over) { go.current = false; setStatus('done'); markDone(`sand/${id}`); cry(); }
        }
        if (dirty.current) { if (sand) sand.draw(view.current); else cpu?.draw(); dirty.current = false; }
        raf = requestAnimationFrame(loop);
      };
      if (live) raf = requestAnimationFrame(loop);
    })().catch(fail);
    return () => { live = false; go.current = false; cancelAnimationFrame(raf); sand?.destroy(); hush(); };
  }, [id, onGpu, side, round]);

  // 확대와 이동 (GPU 모드)
  useEffect(() => {
    const el = box.current!;
    if (!onGpu) return;
    const v = view.current;
    const touches = new Map<number, { x: number; y: number }>();
    const clamp = () => {
      v.span = Math.min(1, Math.max(0.004, v.span));
      const h = v.span / 2;
      v.x = Math.min(1 - h, Math.max(h, v.x));
      v.y = Math.min(1 - h, Math.max(h, v.y));
      dirty.current = true;
    };
    const zoom = (px: number, py: number, k: number) => {
      const r = el.getBoundingClientRect();
      const fx = (px - r.left) / r.width - 0.5, fy = (py - r.top) / r.height - 0.5;
      const next = Math.min(1, Math.max(0.004, v.span * k));
      v.x += fx * (v.span - next);
      v.y += fy * (v.span - next);
      v.span = next;
      clamp();
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(e.deltaY * 0.002)); };
    const down = (e: PointerEvent) => { el.setPointerCapture(e.pointerId); touches.set(e.pointerId, { x: e.clientX, y: e.clientY }); };
    const move = (e: PointerEvent) => {
      const p = touches.get(e.pointerId);
      if (!p) return;
      const other = [...touches].find(([k]) => k !== e.pointerId)?.[1];
      if (other) {
        const before = Math.hypot(p.x - other.x, p.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
        if (after > 5) zoom((e.clientX + other.x) / 2, (e.clientY + other.y) / 2, before / after);
      } else {
        v.x -= ((e.clientX - p.x) / el.clientWidth) * v.span;
        v.y -= ((e.clientY - p.y) / el.clientHeight) * v.span;
        clamp();
      }
      p.x = e.clientX;
      p.y = e.clientY;
    };
    const up = (e: PointerEvent) => touches.delete(e.pointerId);
    const dbl = (e: MouseEvent) => zoom(e.clientX, e.clientY, 0.3);
    const key = (e: KeyboardEvent) => {
      const r = el.getBoundingClientRect(), mx = r.left + r.width / 2, my = r.top + r.height / 2, far = v.span * 0.15;
      if (e.key === '+' || e.key === '=') zoom(mx, my, 0.7);
      else if (e.key === '-') zoom(mx, my, 1 / 0.7);
      else if (e.key.startsWith('Arrow')) {
        v.x += e.key === 'ArrowRight' ? far : e.key === 'ArrowLeft' ? -far : 0;
        v.y += e.key === 'ArrowDown' ? far : e.key === 'ArrowUp' ? -far : 0;
        clamp();
      } else return;
      e.preventDefault();
    };
    el.addEventListener('keydown', key);
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('dblclick', dbl);
    return () => {
      el.removeEventListener('keydown', key);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('dblclick', dbl);
    };
  }, [onGpu]);

  const main = () => {
    unlock();
    if (status === 'done' || status === 'failed') { setRound(r => r + 1); return; }
    go.current = !go.current;
    setStatus(go.current ? 'sorting' : 'ready');
  };
  const look = (v: View) => { Object.assign(view.current, v); dirty.current = true; };
  const sizes = onGpu ? GPU_SIZES : BULK[id].slow ? [32, 64, 128] : [256, 512, 1024];
  const passes = Math.log2(side * side) * (Math.log2(side * side) + 1) / 2;

  return (
    <div className="wrap">
      <Nav>
        <select aria-label="정렬 고르기" value={id} onChange={e => { location.hash = `#/sand/${e.target.value}`; }}>
          <option value="gpu">바이토닉 정렬 (GPU)</option>
          {SORTS.filter(s => BULK[s.id]).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </Nav>
      <header className="title"><h1>모래 스피키</h1><p>{onGpu ? '픽셀 하나하나가 조각입니다' : `${josa(sort!.name, '으로')} 픽셀을 맞춥니다`}</p></header>
      <div className="sand">
        <section>
          <div className={`stage grain${onGpu ? ' grab' : ''}`} ref={box} tabIndex={onGpu ? 0 : undefined} role={onGpu ? 'group' : undefined} aria-label={onGpu ? '모래 스피키. 더하기와 빼기로 확대하고 화살표로 움직입니다' : undefined} />
        </section>
        <section className="side">
          <p className="huge">{count(side)}<small>조각</small></p>
          {onGpu && gpu === false ? (
            <div className="talk"><img src={faceUrl('sob')} alt="" width={118} height={125} />
              <div className="bubble"><p>이 브라우저에서는 WebGPU를 쓸 수 없어요. 대신 CPU로 정상화해 주세요.</p>
                <div className="ans"><a className="btn main" href="#/sand/merge">병합 정렬로 하기</a></div></div></div>
          ) : (
            <button className="btn main big" onClick={main} disabled={status === 'loading'}>
              {{ failed: '다시 만들기', loading: '모래 뿌리는 중', ready: progress ? '계속' : '정상화 시작', sorting: '멈춤', done: '다시 흩뿌리기' }[status]}
            </button>
          )}
          {status === 'failed' && <p role="alert">흐엥, 모래를 쏟았어요. 그림을 못 받았거나 GPU 연결이 끊겼습니다. 조각 수를 줄여보는 것도 좋아요.</p>}
          <progress max={1} value={progress} aria-label="정렬 진행" />
          <div className="opts one">
            <label>조각 수
              <select value={side} onChange={e => setSide(+e.target.value)}>{sizes.map(s => <option key={s} value={s}>{count(s)}개</option>)}</select>
            </label>
            <label>길이 {seconds}초 <input type="range" min={3} max={40} value={seconds} onChange={e => setSeconds(+e.target.value)} /></label>
            <SoundOptions />
          </div>
          {onGpu && <div className="two">
            <button className="btn" onClick={() => look({ x: 0.52, y: 0.4, span: 0.12 })}>눈동자 확대</button>
            <button className="btn" onClick={() => look(WHOLE)}>전체 보기</button>
          </div>}
          {onGpu && <p className="hint">휠이나 두 손가락으로 확대하고, 끌어서 움직여 보세요. 키보드는 +, -, 화살표입니다. 스피키는 더 작은 스피키들로 이루어져 있습니다.</p>}
        </section>
      </div>
      <section className="learn">
        {onGpu ? <>
          <div>
            <h2>어떻게 이렇게 빠른가요</h2>
            <p>바이토닉 정렬은 <b>누구와 누구를 비교할지가 처음부터 정해져 있습니다.</b> 앞의 결과를 기다릴 필요가 없으니, 겹치지 않는 짝 {(side * side / 2).toLocaleString('ko-KR')}쌍을 GPU가 한 단계에 모두 비교합니다.</p>
            <p>그런 단계를 {passes}번만 거치면 {count(side)}조각이 모두 제자리를 찾습니다.</p>
          </div>
          <div>
            <h2>왜 작은 스피키가 보이나요</h2>
            <p>조각의 자리를 Z자 곡선으로 놓았기 때문입니다. 정렬된 묶음은 네모난 구역에 모이고, 그 안의 조각들은 스피키 전체에서 골고루 뽑혀 왔습니다. 그래서 묶음마다 거친 스피키가 한 마리씩 나타납니다.</p>
            <p>두 묶음이 합쳐질 때마다 스피키는 절반으로 줄고, 두 배로 선명해집니다. 가로로 먼저 합쳐질 때는 드러눕습니다.</p>
          </div>
        </> : <>
          <div>
            <h2>{sort!.name}의 모래</h2>
            <p>{sort!.story}</p>
            <p><a href={`#/sort/${id}`}>한 단계씩 배우러 가기</a></p>
          </div>
          <div>
            <h2>왜 이만큼만 되나요</h2>
            {BULK[id].slow
              ? <p>평균 O(n²)이라 조각이 4배가 되면 일은 16배가 됩니다. 1,677만 조각이면 비교가 약 140조 번이라, 1초에 1억 번씩 해도 보름이 넘게 걸립니다.</p>
              : <p>CPU는 조각을 하나씩 차례로 옮깁니다. 조각이 4배가 되면 일도 4배 남짓 늘어, 100만 조각까지는 화면을 보며 할 만합니다. 그 위는 GPU의 몫입니다.</p>}
          </div>
        </>}
      </section>
    </div>
  );
}
