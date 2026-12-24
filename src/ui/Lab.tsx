import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { VOICES, type Face } from '../lib/assets.ts';
import { getSound, loadVoice, setVolume, unlock } from '../lib/audio.ts';
import type { Lesson } from '../lib/lesson.ts';
import type { BaseStep, Player } from '../lib/player.ts';
import { burst } from './burst.ts';
import { Living } from './Living.tsx';
import { Nav } from './Nav.tsx';

const MOOD: Record<string, Face> = { info: 'calm', cmp: 'dumb', read: 'dumb', swap: 'ouch', set: 'happy' };

interface Props<S extends BaseStep> {
  hall: string;
  lesson: Lesson;
  lessons: { id: string; name: string }[];
  player: Player<S>;
  stage: ReactNode;
  count?: string;
  buttons?: ReactNode;
  options?: ReactNode;
  extra?: ReactNode;
  mood?: Record<string, Face>;
}

/** 무대, 해설, 코드, 퀴즈가 있는 학습 페이지의 공통 틀 */
export function Lab<S extends BaseStep>({ hall, lesson, lessons, player: p, stage, count, buttons, options, extra, mood }: Props<S>) {
  const { step } = p;
  const code = useRef<HTMLPreElement>(null);

  useEffect(() => {
    const box = code.current!, el = box.children[step.line] as HTMLElement | undefined;
    if (el && box.scrollHeight > box.clientHeight) box.scrollTop = el.offsetTop - box.clientHeight / 2;
  }, [step.line]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (e.altKey || e.metaKey || e.ctrlKey || el.closest('input, select')) return;
      if (e.key === ' ' && el.closest('button, a')) return; // 스페이스는 그 단추의 것이다
      if (e.key === ' ') { e.preventDefault(); p.toggle(); }
      else if (e.key === 'ArrowRight') p.forward();
      else if (e.key === 'ArrowLeft') p.back();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [p]);

  // "다음"이 잠기거나 답 단추가 사라지면 초점이 갈 곳을 잃는다. 이어서 누를 단추로 옮겨준다.
  const nextBtn = useRef<HTMLButtonElement>(null), playBtn = useRef<HTMLButtonElement>(null), yesBtn = useRef<HTMLButtonElement>(null);
  const wasAsking = useRef(false);
  useLayoutEffect(() => {
    const was = wasAsking.current, at = document.activeElement, lost = !at || at === document.body || at === nextBtn.current;
    wasAsking.current = p.asking;
    if (p.asking && !was && !p.playing && lost) yesBtn.current?.focus({ preventScroll: true });
    if (!p.asking && was && p.verdict !== null && lost) (p.playing || p.ended ? playBtn : nextBtn).current?.focus({ preventScroll: true });
  }, [p.asking, p.playing, p.verdict, p.ended]);

  const face: Face = p.asking ? 'plead'
    : p.verdict !== null ? (p.verdict ? 'delight' : 'sob')
    : p.ended ? (p.happy ? 'laugh' : 'drool')
    : p.idx === 0 ? 'worry'
    : { ...MOOD, ...mood }[step.kind] ?? 'calm';

  // 끝까지 보면 간식이 터진다. 끌어서 맨 뒤로 간 것은 세지 않는다.
  const stageBox = useRef<HTMLDivElement>(null), partying = p.ended && p.happy && p.sweep >= 0;
  useEffect(() => { if (partying) burst(stageBox.current); }, [partying]);

  const at = lessons.findIndex(l => l.id === lesson.id);
  const near = (d: number) => lessons[(at + d + lessons.length) % lessons.length];

  return (
    <div className="wrap">
      <Nav>
        <select aria-label="다른 알고리즘 고르기" value={lesson.id} onChange={e => { location.hash = `#/${hall}/${e.target.value}`; }}>
          {lessons.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
      </Nav>
      <header className="title"><h1>{lesson.name}</h1><p>{lesson.tagline}</p></header>

      <div className="lab">
        <section aria-label="무대">
          <div ref={stageBox} className={`stage${p.ended && p.happy ? ' joy' : ''}`}>{stage}</div>
          <input className="seek" type="range" aria-label="진행 위치" min={0} max={p.last} value={p.idx} onChange={e => p.seek(+e.target.value)} />
          <div className="controls">
            <button className="btn" onClick={p.back} disabled={p.idx === 0}>이전</button>
            <button ref={playBtn} className="btn main" onClick={p.toggle}>{p.playing ? '멈춤' : p.ended ? '다시 보기' : '재생'}</button>
            <button ref={nextBtn} className="btn" onClick={p.forward} disabled={p.ended || p.asking}>다음</button>
            {buttons}
          </div>
          <p className="count">{p.idx} / {p.last}단계{count ? `, ${count}` : ''}</p>
        </section>

        <section aria-label="해설">
          <div className="talk">
            <Living face={face} />
            <div className="bubble" aria-live={p.playing && !p.asking && p.verdict === null ? 'off' : 'polite'}>
              <p>{step.note}</p>
              {p.asking ? <>
                <p className="q">{step.ask!.q}</p>
                <div className="ans">
                  <button ref={yesBtn} className="btn main" onClick={() => p.answer(true)}>네</button>
                  <button className="btn main" onClick={() => p.answer(false)}>아니요</button>
                </div>
              </> : p.verdict !== null &&
                <p className="q">{p.verdict ? '맞혔어요! 간식 하나 드릴게요!' : `흐엥, 틀렸어요. 답은 "${step.ask?.yes ? '네' : '아니요'}"예요.`}</p>}
            </div>
          </div>
          <pre ref={code}>{lesson.code.map((line, i) => <code key={i} className={i === step.line ? 'on' : ''}>{line || ' '}</code>)}</pre>
          {extra}
          <div className="opts">
            <label>속도 <input type="range" min={-1} max={7} step={0.1} value={p.speed} onChange={e => p.setSpeed(+e.target.value)} /></label>
            {options}
            <SoundOptions />
            <button className="btn" aria-pressed={p.quizOn} onClick={() => p.setQuiz(!p.quizOn)}>퀴즈 {p.quizOn ? '켜짐' : '꺼짐'}</button>
          </div>
        </section>
      </div>

      <section className="learn">
        <div>
          <h2>어떻게 하는 거예요?</h2>
          <p>{lesson.story}</p>
          <ol>{lesson.idea.map(i => <li key={i}>{i}</li>)}</ol>
        </div>
        <div>
          <h2>얼마나 걸려요?</h2>
          <dl>{lesson.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <p>{lesson.when}</p>
        </div>
      </section>
      {lessons.length > 1 && <nav className="around">
        <a className="btn" href={`#/${hall}/${near(-1).id}`}>이전: {near(-1).name}</a>
        <a className="btn main" href={`#/${hall}/${near(1).id}`}>다음: {near(1).name}</a>
      </nav>}
    </div>
  );
}

export function SoundOptions() {
  const [{ voice, volume }, set] = useState(getSound);
  useEffect(() => { void loadVoice(getSound().voice); }, []);
  return <>
    <label>목소리
      <select value={voice} onChange={e => { unlock(); void loadVoice(e.target.value); set(s => ({ ...s, voice: e.target.value })); }}>
        {VOICES.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
      </select>
    </label>
    <label>음량 <input type="range" min={0} max={1} step={0.01} value={volume} onChange={e => { setVolume(+e.target.value); set(s => ({ ...s, volume: +e.target.value })); }} /></label>
  </>;
}
