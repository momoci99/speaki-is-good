import { useEffect, useRef, useState } from 'react';
import { faceUrl } from '../../lib/assets.ts';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { canDrop, hanoiPlan } from '../../lib/games/rules.ts';
import { earn, record, useProgress } from '../../lib/progress.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { Shell, Stars } from './Shell.tsx';

const NAMES = ['왼쪽', '가운데', '오른쪽'];
export default function Hanoi() {
  const [n, setN] = useState(4), [pos, setPos] = useState<number[]>(() => Array(4).fill(0)), [hold, setHold] = useState(-1), [moves, setMoves] = useState(0), [hints, setHints] = useState(0), [hint, setHint] = useState<{ from: number; to: number } | null>(null), [from, setFrom] = useState(0), [time, setTime] = useState(0), [note, setNote] = useState(''), [prize, setPrize] = useState(0);
  const pegs = useRef<HTMLDivElement>(null), best = useProgress().best[`hanoi-${n}`], min = 2 ** n - 1, done = pos.every(p => p === 2);
  useEffect(() => { if (!from || done) return; const t = setInterval(() => setTime((performance.now() - from) / 1000), 100); return () => clearInterval(t); }, [from, done]);
  const reset = (k = n) => { setN(k); setPos(Array(k).fill(0)); setHold(-1); setMoves(0); setHints(0); setHint(null); setFrom(0); setTime(0); setNote(''); setPrize(0); };
  const tap = (p: number) => {
    unlock();
    if (done) return;
    if (hold < 0) { if (pos.includes(p)) { setHold(p); setNote(''); blip(pos.indexOf(p) / n); } else setNote('거긴 방석이 없어요!'); return; }
    setHold(-1);
    if (hold === p) return;
    if (!canDrop(pos, hold, p)) { setNote('작은 방석 위에 큰 방석을 올리면 스피키가 넘어져요!'); cry(); return; }
    const d = pos.indexOf(hold), next = pos.map((x, i) => (i === d ? p : x)), t0 = from || performance.now();
    if (!from) setFrom(t0);
    setPos(next); setMoves(moves + 1); setHint(null); setNote(''); blip(d / n);
    if (next.every(x => x === 2)) {
      const sec = (performance.now() - t0) / 1000, stars = hints ? 1 : moves + 1 === min ? 3 : 2, p2 = stars * (n - 2);
      setTime(sec); earn(p2); setPrize(p2); if (!hints) record(`hanoi-${n}`, Math.round(sec * 10) / 10, true); cry(); burst(pegs.current);
    }
  };
  const help = () => { const { move } = hanoiPlan(pos); if (move) { setHints(hints + 1); setHold(-1); setHint({ from: pos[move.disk], to: move.to }); setNote(`${NAMES[pos[move.disk]]} 방석을 ${NAMES[move.to]}으로! 앞으로 ${hanoiPlan(pos).left}번이면 끝나요.`.replace('가운데으로', '가운데로')); } };
  return <Shell id="hanoi" side={<>
    <div className="talk"><Living face={done ? 'laugh' : note.includes('넘어') ? 'shout' : hold >= 0 ? 'shake' : 'dread'} /><div className="bubble" aria-live="polite"><p>{done ? `도착! ${time.toFixed(1)}초, ${moves}번 옮겼어요.${moves === min ? ' 딱 제일 적은 횟수예요!' : ` 제일 적게는 ${min}번이에요.`}` : note || (hold >= 0 ? '들었어요! 어디에 내려놓을까요?' : '방석을 전부 오른쪽으로 옮겨주세요. 한 번에 하나씩, 큰 걸 작은 것 위에 놓지 마세요!')}</p></div></div>
    <p className="huge">{time.toFixed(1)}<small>초, {moves}번 옮김</small></p>
    {done && <><Stars n={hints ? 1 : moves === min ? 3 : 2} /><p className="q">간식 {prize}개를 받았어요!</p></>}
    <div className="two"><button className="btn" disabled={done} onClick={help}>도와주세요</button><button className="btn main" onClick={() => reset()}>{done ? '또 하기' : '처음부터'}</button></div>
    <div className="opts one"><label>방석 {n}개 <input type="range" min={3} max={7} value={n} onChange={e => reset(+e.target.value)} /></label></div>
    <p className="hint">숫자 1, 2, 3을 눌러도 돼요. 도움을 받으면 시간 기록은 안 남아요.{best !== undefined && ` 최고 기록: ${best}초`}</p>
  </>} tip={<p>제일 큰 방석을 오른쪽에 놓으려면 나머지가 전부 가운데에 있어야 해요. 그럼 나머지를 가운데로 옮기는 건요? 똑같은 문제인데 방석이 하나 적어요! 그래서 방석이 하나 늘 때마다 횟수가 두 배에 하나 더, 2ⁿ - 1번이 돼요.</p>}>
    <Keys tap={tap} />
    <div ref={pegs} className="stage scene toypegs">{[0, 1, 2].map(p => { const list = pos.map((x, d) => (x === p ? d : -1)).filter(d => d >= 0).reverse(); return <button key={p} type="button" className={`peg${hold === p ? ' held' : ''}${hint?.from === p ? ' hintfrom' : ''}${hint?.to === p ? ' hintto' : ''}`} aria-label={`${NAMES[p]} 기둥, 방석 ${list.length}개`} onClick={() => tap(p)}>{list.map((d, i) => <span key={d} className={`cushion c${(d % 5) + 1}`} style={{ width: `${34 + (d / (n - 1)) * 58}%` }}>{d === 0 && <img src={faceUrl(done ? 'laugh' : hold === p ? 'shake' : 'dread')} alt="" />}{i === list.length - 1 || d ? d + 1 : ''}</span>)}</button>; })}</div>
  </Shell>;
}
function Keys({ tap }: { tap: (p: number) => void }) {
  useEffect(() => { const k = (e: globalThis.KeyboardEvent) => { if (['1', '2', '3'].includes(e.key) && !e.metaKey && !e.ctrlKey) tap(+e.key - 1); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); });
  return null;
}
