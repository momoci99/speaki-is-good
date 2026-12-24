import { useEffect, useMemo, useRef, useState } from 'react';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { bestPack, makePack } from '../../lib/games/rules.ts';
import { earn, record, useProgress } from '../../lib/progress.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { Shell } from './Shell.tsx';

export default function Pack() {
  const [round, setRound] = useState(1), [game, setGame] = useState(() => makePack(1)), [bag, setBag] = useState<number[]>([]), [left, setLeft] = useState(game.time), [state, setState] = useState<'ready' | 'on' | 'end'>('ready'), [got, setGot] = useState(0);
  const record0 = useProgress().best.pack, board = useRef<HTMLDivElement>(null), best = useMemo(() => bestPack(game.items, game.cap), [game]);
  const w = bag.reduce((s, i) => s + game.items[i].w, 0), v = bag.reduce((s, i) => s + game.items[i].v, 0), pct = Math.round((v / best.value) * 100), pass = v / best.value >= 0.85;
  const finish = useRef(() => {});
  const close = () => {
    setState('end');
    const p = v === best.value ? 3 + round : pass ? 1 + Math.floor(round / 2) : 0;
    setGot(p); earn(p);
    if (pass) { record('pack', round); cry(); if (v === best.value) burst(board.current); }
  };
  useEffect(() => { finish.current = close; });
  useEffect(() => {
    if (state !== 'on') return;
    const end = performance.now() + game.time * 1000, t = setInterval(() => { const s = (end - performance.now()) / 1000; setLeft(Math.max(0, s)); if (s <= 0) { clearInterval(t); finish.current(); } }, 100);
    return () => clearInterval(t);
  }, [state, game]);
  const open = (r: number) => { unlock(); const g = makePack(r); setRound(r); setGame(g); setBag([]); setLeft(g.time); setGot(0); setState('on'); };
  const toggle = (i: number) => { if (state !== 'on') return; blip(i / game.items.length); if (bag.includes(i)) setBag(bag.filter(x => x !== i)); else if (w + game.items[i].w <= game.cap) setBag([...bag, i]); };
  return <Shell id="pack" side={<>
    <div className="talk"><Living face={state === 'end' ? (v === best.value ? 'moved' : pass ? 'happy' : 'sob') : state === 'on' && left < 6 ? 'shake' : 'plead'} /><div className="bubble" aria-live="polite"><p>
      {state === 'ready' ? '소풍 가요! 가방이 터지지 않게, 행복이 제일 커지도록 간식을 골라주세요. 준비되면 시작!' : state === 'on' ? left < 6 ? '빨리빨리! 버스 가요! 스피키 두고 가지 마세요!' : '눌러서 담고, 다시 누르면 꺼내요. 무거운 게 꼭 좋은 건 아니에요!' : v === best.value ? '완벽해요! 이보다 행복한 가방은 없어요!' : pass ? `행복 ${v}! 제일 좋은 가방은 ${best.value}이었어요. 그래도 합격이에요!` : `행복 ${v}... 제일 좋은 가방은 ${best.value}이었어요. 85%는 채워야 다음으로 가요, 흐엥.`}</p></div></div>
    <p className="huge">{state === 'end' ? pct : Math.ceil(left)}<small>{state === 'end' ? '% 알참' : '초 남음'}</small></p>
    {state === 'end' && got > 0 && <p className="q">간식 {got}개를 받았어요!</p>}
    {state === 'ready' && <button className="btn main big" onClick={() => open(1)}>소풍 준비 시작!</button>}
    {state === 'on' && <button className="btn main big" onClick={close}>다 쌌어요!</button>}
    {state === 'end' && <button className="btn main big" onClick={() => open(pass ? round + 1 : 1)}>{pass ? `${round + 1}번째 소풍 가기` : '처음부터 다시'}</button>}
    {record0 !== undefined && <p className="hint">가장 멀리 간 소풍: {record0}번째</p>}
  </>} tip={<p>무게에 비해 행복한 간식부터 담으면 꽤 괜찮지만, 마지막에 애매한 빈자리가 남아 질 때가 있어요. 제일 좋은 답은 "가방이 이만할 때 최고 행복"을 작은 가방부터 표에 적어가며 구해요. 답 확인도 그 표로 해요!</p>}>
    <div ref={board} className="stage packing">
      <div className="bagbar"><span>{round}번째 소풍</span><b>무게 {w} / {game.cap}</b><b>행복 {v}</b><i><em style={{ width: `${(w / game.cap) * 100}%` }} /></i></div>
      <ul>{game.items.map((s, i) => { const inBag = bag.includes(i), heavy = !inBag && w + s.w > game.cap; return <li key={s.name}><button type="button" disabled={state !== 'on' || heavy} aria-pressed={inBag} className={state === 'end' && best.pick.includes(i) ? 'answer' : ''} onClick={() => toggle(i)}><Treat name={s.name} /><b>{s.name}</b><small>무게 {s.w}</small><strong>행복 {s.v}</strong></button></li>; })}</ul>
      {state === 'end' && <p className="say">초록 테두리가 제일 행복한 가방이에요.</p>}
    </div>
  </Shell>;
}
const LOOK: Record<string, [string, string]> = { 호박죽: ['bowl', '#f0a35e'], 초콜릿: ['bar', '#8a5a44'], 쿠키: ['cookie', '#e3b778'], 사탕: ['candy', '#ff9f9f'], 젤리: ['jelly', '#a9d8b0'], 푸딩: ['jelly', '#ffe08a'], 붕어빵: ['fish', '#d99a5b'], 떡꼬치: ['stick', '#ef7a5f'], 케이크: ['cake', '#ffc4c4'], 마카롱: ['macaron', '#cdb9e4'], 도넛: ['donut', '#ff9f9f'], 식빵: ['bread', '#f3cf98'] };
function Treat({ name }: { name: string }) {
  const [shape, c] = LOOK[name], dot = '#3b2a3c', cream = '#fff6e4';
  return <svg viewBox="0 0 60 44" aria-hidden="true"><g fill={c} stroke={dot} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">{{
    bowl: <><path fill={cream} d="M7 19h46q-2 21-23 21T7 19z" /><ellipse cx="30" cy="19" rx="23" ry="7" /></>,
    bar: <><rect x="12" y="6" width="36" height="32" rx="4" /><path fill="none" d="M24 6v32M36 6v32M12 22h36" /></>,
    cookie: <><circle cx="30" cy="22" r="18" /><g fill={dot}><circle cx="24" cy="16" r="1.5" /><circle cx="37" cy="19" r="1.5" /><circle cx="28" cy="29" r="1.5" /></g></>,
    candy: <><path d="M17 22 4 12v20zM43 22l13-10v20z" /><circle cx="30" cy="22" r="14" /><path d="M21 16q9 8 18 0" fill="none" stroke={cream} strokeWidth="4" /></>,
    jelly: <><path d="M14 38q2-30 16-30t16 30z" /><path fill={cream} d="M20 16q10-14 20 0-10 6-20 0z" /><path d="M8 38h44" /></>,
    fish: <><path d="M6 22q14-20 32-8l14-8q-5 16 0 32l-14-8Q20 42 6 22z" /><circle cx="17" cy="20" r="1.5" fill={dot} /><path fill="none" d="M28 14q5 8 0 16" /></>,
    stick: <><path d="M4 40 56 4" /><circle cx="17" cy="31" r="8" /><circle cx="30" cy="22" r="8" /><circle cx="43" cy="13" r="8" /></>,
    cake: <><path d="M8 20 40 6q12 2 12 14v18H8z" /><path fill="none" stroke={cream} strokeWidth="5" d="M11 28h38" /><path d="M8 20h44" /></>,
    macaron: <><rect x="10" y="7" width="40" height="13" rx="7" /><rect x="10" y="26" width="40" height="13" rx="7" /><rect x="13" y="19" width="34" height="8" rx="3" fill={cream} /></>,
    donut: <><circle cx="30" cy="22" r="18" /><circle cx="30" cy="22" r="6" fill={cream} /><path stroke={cream} strokeWidth="3" d="m19 15 3 3M40 14l-2 4M41 28l-4-2M22 31l3-3" /></>,
    bread: <path d="M12 20Q4 6 20 6h20q16 0 8 14v18H12z" />,
  }[shape]}</g></svg>;
}
