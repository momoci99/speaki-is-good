import { useEffect, useMemo, useRef, useState } from 'react';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { makeRace, type Race as R } from '../../lib/games/rules.ts';
import { calmMotion } from '../../lib/player.ts';
import { earn, record, spend, useProgress } from '../../lib/progress.ts';
import { SORTS, trace } from '../../lib/sorts.ts';
import { drawStrips } from '../../lib/strips.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { useFaces } from '../useFaces.ts';
import { Shell } from './Shell.tsx';

const ORDER = { random: '마구 섞임', nearly: '거의 맞음', reversed: '거꾸로' };
export default function Race() {
  const [race, setRace] = useState<R>(() => makeRace()), [pick, setPick] = useState(-1), [bet, setBet] = useState(1), [state, setState] = useState<'ready' | 'run' | 'end'>('ready'), [won, setWon] = useState(0);
  const { snacks, best } = useProgress(), { teary, laugh, shout } = useFaces('teary', 'laugh', 'shout');
  const lanes = useRef<(HTMLCanvasElement | null)[]>([]), bars = useRef<(HTMLElement | null)[]>([]), list = useRef<HTMLOListElement>(null);
  const films = useMemo(() => race.lanes.map(l => trace(SORTS.find(s => s.id === l.id)!, race.input).steps.filter((s, i) => !i || s.kind !== 'info')), [race]);
  const draw = (at: number) => films.forEach((f, i) => { const cv = lanes.current[i], end = at >= f.length - 1, img = end ? laugh : at ? shout : teary; if (cv && img) drawStrips(cv, img, f[Math.min(f.length - 1, Math.floor(at))], { marks: !end && at > 0, sweep: end ? 2 : undefined }); const b = bars.current[i]; if (b) b.style.width = `${Math.min(100, (at / (f.length - 1)) * 100)}%`; });
  const paint = useRef(draw);
  useEffect(() => { paint.current = draw; });
  useEffect(() => { if (state !== 'run') draw(state === 'end' ? 1e9 : 0); });
  const timer = useRef(0);
  useEffect(() => () => cancelAnimationFrame(timer.current), []);
  const go = () => {
    unlock();
    const stake = Math.min(bet, snacks);
    if (pick < 0 || (stake && !spend(stake))) return;
    setState('run');
    const sorted = race.lanes.map(l => l.work).sort((a, b) => a - b), most = sorted[4];
    let at = 0, prev = performance.now(), beep = 0;
    const finish = () => {
      setState('end');
      const lane = race.lanes[pick], prize = lane.rank === 1 ? Math.max(1, stake) * lane.pays : 0;
      setWon(prize); earn(prize);
      if (prize) { record('race', prize); cry(); burst(list.current); }
    };
    if (calmMotion()) { finish(); return; }
    timer.current = requestAnimationFrame(function loop(now) {
      const dt = Math.min(0.1, Math.max(0, now - prev) / 1000);
      prev = now;
      // 1등이 정해질 때까지 7초, 그 뒤는 빨리 감는다. 모두 같은 빠르기로 일한다.
      at += dt * (at < sorted[0] ? sorted[0] / 7 : Math.max(sorted[0] / 7, (most - sorted[0]) / 5));
      paint.current(at);
      if (++beep % 6 === 0) blip((at / most) % 1);
      if (at > most + 1) finish(); else timer.current = requestAnimationFrame(loop);
    });
  };
  const again = () => { cancelAnimationFrame(timer.current); setRace(makeRace()); setPick(-1); setState('ready'); };
  const champ = race.lanes.filter(l => l.rank === 1).map(l => l.name).join(', ');
  return <Shell id="race" side={<>
    <div className="talk"><Living face={state === 'run' ? 'shout' : state === 'end' ? (won ? 'delight' : 'sob') : 'evil'} /><div className="bubble" aria-live="polite"><p>
      {state === 'ready' ? `이번 출발 순서는 "${ORDER[race.order]}"! 누가 제일 빨리 끝낼까요? 배당이 높다고 막 고르지 마세요!` : state === 'run' ? '달려요, 달려! 스피키 넘어지지 마세요!' : won ? `${champ} 우승! 맞혔어요! 간식 ${won}개예요!` : `${champ} 우승이었어요. 열심히 골랐는데... 흐엥.`}</p></div></div>
    {state === 'ready' && <><p className="q">{pick < 0 ? '응원할 정렬을 골라주세요.' : `${race.lanes[pick].name} 응원! 맞히면 ${race.lanes[pick].pays}배예요.`}</p>
      <div className="ans" role="group" aria-label="걸 간식">{[1, 3, 5, 10].map(b => <button key={b} className="btn" aria-pressed={bet === b} disabled={snacks < b && b > 1} onClick={() => setBet(b)}>{b}개</button>)}</div>
      {!snacks && <p className="hint">간식이 없어도 괜찮아요. 이번엔 스피키가 하나 내줄게요!</p>}
      <button className="btn main big" disabled={pick < 0} onClick={go}>출발!</button></>}
    {state === 'end' && <><table className="versus"><thead><tr><th>등수</th><th>일한 횟수</th></tr></thead><tbody>{[...race.lanes].sort((a, b) => a.work - b.work).map(l => <tr key={l.id} className={l.id === race.lanes[pick].id ? 'on' : ''}><th>{l.rank}등 {l.name}</th><td>{l.work}</td></tr>)}</tbody></table>
      <button className="btn main big" onClick={again}>다음 경주</button></>}
    {best.race !== undefined && <p className="hint">한 번에 가장 많이 딴 간식: {best.race}개</p>}
  </>} tip={<p>보기, 비교, 옮기기를 한 번씩 할 때마다 한 걸음 가요. 거의 맞은 줄에서는 삽입 정렬이 거의 n번 만에 끝나고, 거꾸로 된 줄에서는 n²에 가까워져요. 처음 순서를 보고 고르면 배당보다 똑똑해질 수 있어요. 계수 정렬과 버킷 정렬은 너무 빨라서 출전 금지예요! 진짜 컴퓨터에서는 메모리를 읽는 순서도 빠르기에 영향을 줘요.</p>}>
    <ol ref={list} className="lanes">{race.lanes.map((l, i) => <li key={l.id} className={pick === i ? 'mine' : ''}>
      <button type="button" disabled={state !== 'ready'} aria-pressed={pick === i} onClick={() => setPick(i)}><canvas ref={el => { lanes.current[i] = el; }} aria-hidden="true" /><span><b>{l.name}</b><small>{state === 'end' ? `${l.rank}등` : `맞히면 ${l.pays}배`}</small><i><em ref={el => { bars.current[i] = el; }} /></i></span></button></li>)}</ol>
  </Shell>;
}
