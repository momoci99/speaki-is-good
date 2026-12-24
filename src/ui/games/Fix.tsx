import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { minSwaps, starsFor, swapRivals } from '../../lib/games/rules.ts';
import { calmMotion } from '../../lib/player.ts';
import { earn, record, useProgress } from '../../lib/progress.ts';
import { makeInput } from '../../lib/sorts.ts';
import { drawStrips } from '../../lib/strips.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { useFaces } from '../useFaces.ts';
import { Shell, Stars } from './Shell.tsx';

const fresh = (n: number) => { let a = makeInput(n, 'random'); while (minSwaps(a) < n / 2) a = makeInput(n, 'random'); return a; };
export default function Fix() {
  const [n, setN] = useState(10), [first, setFirst] = useState(() => fresh(10)), [a, setA] = useState(first), [labels, setLabels] = useState(true);
  const [pick, setPick] = useState(-1), [cursor, setCursor] = useState(-1), [moves, setMoves] = useState(0), [prize, setPrize] = useState(0), [newBest, setNew] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null), move = useRef({ i: -1, j: -1, t: 1 }), key = `fix-${n}${labels ? '' : '-blind'}`, best = useProgress().best[key];
  const { teary, laugh } = useFaces('teary', 'laugh'), min = useMemo(() => minSwaps(first), [first]), done = a.every((v, i) => v === i), rivals = useMemo(() => (done ? swapRivals(first) : []), [done, first]);
  const start = (size: number, show = labels) => { const s = fresh(size); setN(size); setLabels(show); setFirst(s); setA(s); setPick(-1); setCursor(-1); setMoves(0); setPrize(0); setNew(false); };
  useEffect(() => {
    let raf = 0, prev = performance.now();
    const loop = (now: number) => {
      const m = move.current, el = cv.current, img = done && m.t >= 1 ? laugh : teary;
      m.t = Math.min(1, m.t + (now - prev) / 230); prev = now;
      if (el && img) drawStrips(el, img, m.t < 1 ? { a: Uint8Array.from(a), at: [m.i, m.j], kind: 'swap' } : { a: Uint8Array.from(a), at: pick >= 0 ? [pick] : [], pivot: cursor }, { t: m.t, labels, sweep: done && m.t >= 1 ? 2 : undefined });
      if (m.t < 1) raf = requestAnimationFrame(loop);
    };
    const go = () => { cancelAnimationFrame(raf); prev = performance.now(); raf = requestAnimationFrame(loop); };
    go();
    const ro = new ResizeObserver(go);
    ro.observe(cv.current!);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, [a, pick, cursor, labels, done, teary, laugh]);
  const choose = (i: number) => {
    unlock();
    if (done || i < 0 || i >= n) return;
    if (pick < 0) { setPick(i); blip(a[i] / n); return; }
    setPick(-1);
    if (pick === i) return;
    const b = [...a];
    [b[pick], b[i]] = [b[i], b[pick]];
    move.current = { i: pick, j: i, t: calmMotion() ? 1 : 0 };
    blip(b[i] / n);
    setA(b); setMoves(moves + 1);
    if (b.every((v, k) => v === k)) {
      const m = moves + 1, got = starsFor(m, min) * (n > 12 ? 2 : 1) + (labels ? 0 : 3);
      earn(got); setPrize(got); setNew(record(key, m - min, true)); cry(); setTimeout(() => burst(cv.current), 260);
    }
  };
  const click = (e: MouseEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); setCursor(-1); choose(Math.floor(((e.clientX - r.left) / r.width) * n)); };
  const keys = (e: KeyboardEvent) => { const c = Math.max(0, cursor); if (e.key === 'ArrowLeft') setCursor(Math.max(0, c - 1)); else if (e.key === 'ArrowRight') setCursor(Math.min(n - 1, cursor < 0 ? 0 : c + 1)); else if (e.key === 'Enter' || e.key === ' ') choose(c); else return; e.preventDefault(); };
  return <Shell id="fix" side={<>
    <div className="talk"><Living face={done ? 'laugh' : moves > min * 1.6 ? 'annoyed' : pick >= 0 ? 'worry' : 'teary'} /><div className="bubble" aria-live="polite">
      <p>{done ? moves === min ? `와! ${moves}번, 이보다 적게는 절대 못 고쳐요. 스피키 감동했어요!` : `고쳤어요! ${moves}번 바꿨어요. 제일 적게는 ${min}번이면 됐어요.` : pick >= 0 ? `${labels ? `${a[pick] + 1}번 조각이죠? ` : ''}어디랑 바꿀까요? 살살 해주세요!` : moves ? '좋아요, 계속해요! 바꾼 조각이 바로 제자리로 가면 제일 좋아요.' : '스피키가 썰렸어요. 조각 두 개를 차례로 누르면 자리가 바뀌어요!'}</p></div></div>
    <p className="huge">{moves}<small>번 바꿈</small></p>
    {done && <><Stars n={starsFor(moves, min)} /><p className="q">간식 {prize}개를 받았어요!{newBest ? ' 새 기록이에요!' : ''}</p>
      <table className="versus"><thead><tr><th>누가 고쳤나요</th><th>바꾼 횟수</th></tr></thead><tbody><tr className="on"><th>당신</th><td>{moves}</td></tr>{rivals.map(r => <tr key={r.id}><th>{r.name}</th><td>{r.moves}</td></tr>)}</tbody></table></>}
    <button className="btn main big" onClick={() => start(n)}>{done ? '또 고치기' : '새로 섞기'}</button>
    <div className="opts one"><label>조각 {n}개 <input type="range" min={6} max={20} value={n} onChange={e => start(+e.target.value)} /></label>
      <button className="btn" aria-pressed={!labels} onClick={() => start(n, !labels)}>번호 {labels ? '가리기 (간식 +3)' : '다시 보기'}</button></div>
    {best !== undefined && <p className="hint">최고 기록: {best ? `최소 횟수보다 ${best}번 더` : '최소 횟수로 완벽하게!'}</p>}
  </>} tip={<p>자리를 잘못 찾은 조각들은 서로 꼬리를 문 고리예요. 1번 자리에 3번이, 3번 자리에 1번이 있으면 고리 하나죠. 고리에 k개가 있으면 k-1번이면 풀려요. 그래서 제일 적은 횟수는 "조각 수 - 고리 수"예요. 방금 집은 조각을 바로 제자리에 놓으면 항상 최소 횟수가 돼요!</p>}>
    <div className={`stage${done ? ' joy' : ''}`}><canvas ref={cv} className="tap" tabIndex={0} role="application" aria-label={`조각 ${n}개. 왼쪽 오른쪽 화살표로 옮기고 엔터로 골라요. 지금 순서: ${a.map(v => v + 1).join(' ')}`} style={{ aspectRatio: '1 / .96' }} onClick={click} onKeyDown={keys} /></div>
  </Shell>;
}
