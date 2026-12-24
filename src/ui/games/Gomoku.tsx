import { useEffect, useRef, useState } from 'react';
import { faceUrl } from '../../lib/assets.ts';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { N, think, winner, type Thought } from '../../lib/games/gomoku.ts';
import { earn, record, useProgress } from '../../lib/progress.ts';
import { burst } from '../burst.ts';
import { Living } from '../Living.tsx';
import { Shell } from './Shell.tsx';

const LEVELS = [{ name: '순한 맛', depth: 1, wide: 8, prize: 2 }, { name: '보통 맛', depth: 2, wide: 10, prize: 5 }, { name: '매운 맛', depth: 6, wide: 9, prize: 15 }];
export default function Gomoku() {
  const [list, setList] = useState<number[]>([]), [level, setLevel] = useState(1), [thought, setThought] = useState<Thought | null>(null), [peek, setPeek] = useState(true), [cur, setCur] = useState((N * N) >> 1);
  const grid = useRef<HTMLDivElement>(null), wins = useProgress().best[`gomoku-${level}`] ?? 0;
  const board = new Uint8Array(N * N);
  list.forEach((c, i) => { board[c] = i % 2 ? 2 : 1; });
  const end = winner(board), full = list.length === N * N, waiting = list.length % 2 === 1 && !end && !full, last = list.at(-1);
  useEffect(() => {
    if (!waiting) return;
    const L = LEVELS[level], t = setTimeout(() => {
      const b = new Uint8Array(N * N);
      list.forEach((c, i) => { b[c] = i % 2 ? 2 : 1; });
      const th = think(b, 2, L.depth, L.wide);
      setThought(th); blip(th.move / N / N); setList([...list, th.move]); b[th.move] = 2;
      if (winner(b)) cry();
    }, 380);
    return () => clearTimeout(t);
  }, [list, level, waiting]);
  const put = (c: number) => {
    unlock();
    if (board[c] || waiting || end) return;
    const next = [...list, c], b = Uint8Array.from(board);
    b[c] = 1; blip(c / N / N); setCur(c); setList(next);
    if (winner(b)) { earn(LEVELS[level].prize); record(`gomoku-${level}`, wins + 1); burst(grid.current); }
  };
  const reset = (l = level) => { setLevel(l); setList([]); setThought(null); };
  const top = thought?.ideas.slice(0, 5) ?? [], hi = top[0]?.score ?? 0, lo = top.at(-1)?.score ?? 0, sure = Math.abs(hi) > 2e5;
  const keys = (e: React.KeyboardEvent) => { const x = cur % N, y = (cur / N) | 0, to = { ArrowLeft: x ? cur - 1 : cur, ArrowRight: x < N - 1 ? cur + 1 : cur, ArrowUp: y ? cur - N : cur, ArrowDown: y < N - 1 ? cur + N : cur }[e.key]; if (to === undefined) return; e.preventDefault(); setCur(to); (grid.current!.children[to] as HTMLElement).focus(); };
  return <Shell id="gomoku" side={<>
    <div className="talk"><Living face={end ? (end.who === 1 ? 'sob' : 'proud') : waiting ? 'dumb' : hi > 1500 ? 'evil' : hi < -1500 ? 'worry' : 'calm'} /><div className="bubble" aria-live="polite"><p>
      {end ? end.who === 1 ? `졌어요! 열심히 했는데... 흐엥. 간식 ${LEVELS[level].prize}개 가져가세요.` : '다섯 개! 스피키가 이겼어요! 한 판 더 해요!' : full ? '판이 꽉 찼어요. 비겼어요!' : waiting ? '음... 여기 두면 저기로 올 거고... 잠깐만요!' : !list.length ? '밝은 스피키가 당신이에요. 먼저 두세요! 다섯 개를 이으면 이겨요.' : sure ? hi > 0 ? '스피키, 이기는 길이 보여요!' : '어, 어라? 이러면 스피키가 져요. 거기 두지 마세요!' : '스피키는 거기 뒀어요. 당신 차례예요!'}</p></div></div>
    <div className="ans" role="group" aria-label="난이도">{LEVELS.map((l, i) => <button key={l.name} className="btn" aria-pressed={level === i} onClick={() => reset(i)}>{l.name}</button>)}</div>
    {thought && <dl><div><dt>내다본 깊이</dt><dd>{LEVELS[level].depth}수</dd></div><div><dt>상상해 본 판</dt><dd>{thought.nodes.toLocaleString()}개</dd></div><div><dt>볼 필요 없어서 자른 횟수</dt><dd>{thought.cuts.toLocaleString()}번</dd></div></dl>}
    <button className="btn" aria-pressed={peek} onClick={() => setPeek(!peek)}>머릿속 보기 {peek ? '켜짐' : '꺼짐'}</button>
    <div className="two"><button className="btn" disabled={waiting || list.length < 2} onClick={() => { setList(list.slice(0, end?.who === 1 ? -1 : -2)); setThought(null); }}>한 수 물리기</button><button className="btn main" onClick={() => reset()}>새 판</button></div>
    {wins > 0 && <p className="hint">{LEVELS[level].name}에서 {wins}번 이겼어요.</p>}
  </>} tip={<p>스피키는 좋아 보이는 자리만 골라 "내가 여기, 당신이 저기"를 몇 수 앞까지 상상해요. 숫자 1은 스피키가 제일 좋다고 본 자리, 그다음이 2, 3이에요. 이미 더 나은 길을 알면 나머지 상상은 싹둑 잘라요. 금수 규칙은 없고, 여섯 개를 이어도 이겨요.</p>}>
    <div className="stage goban"><div ref={grid} className="stones" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }} onKeyDown={keys}>{Array.from(board, (s, c) => { const rank = peek && !s ? top.findIndex(i => i.at === c) : -1; return <button key={c} type="button" tabIndex={c === cur ? 0 : -1} className={`${s ? `s${s}` : ''}${c === last ? ' last' : ''}${end?.line.includes(c) ? ' win' : ''}`} aria-label={`${((c / N) | 0) + 1}째 줄 ${(c % N) + 1}째 칸 ${s ? (s === 1 ? '당신' : '스피키') : '빈칸'}`} onClick={() => put(c)}>
      {s ? <img src={faceUrl(s === 1 ? (end?.line.includes(c) ? 'laugh' : 'happy') : end?.line.includes(c) ? 'proud' : end?.who === 1 ? 'sob' : 'calm')} alt="" /> : rank >= 0 && <i style={{ opacity: 0.35 + 0.65 * (hi === lo ? 1 : (top[rank].score - lo) / (hi - lo)) }}>{rank + 1}</i>}</button>; })}</div></div>
  </Shell>;
}
