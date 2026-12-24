import { useEffect, useMemo, useRef, useState } from 'react';
import { HALLS, LESSONS, mosaic } from '../lib/halls.ts';
import { GAMES } from '../lib/games/list.ts';
import { calmMotion } from '../lib/player.ts';
import { useProgress } from '../lib/progress.ts';
import { makeInput, SORTS, trace } from '../lib/sorts.ts';
import { drawStrips } from '../lib/strips.ts';
import { Canvas } from './Canvas.tsx';
import { Purse } from './games/Shell.tsx';
import { useFaces } from './useFaces.ts';
import { Village } from './Village.tsx';

export default function Home() {
  const { done, right, asked } = useProgress();
  const shelf = [{ id: 'sort', name: '정렬관', bg: '#cfe3d4', items: SORTS as { id: string; name: string }[] }, ...HALLS, { id: 'play', name: '오락실', bg: '#ffdcc8', items: GAMES }];
  return <>
    <Village />
    <main>
      <section className="wrap"><div className="grid heal">
        <div className="copy"><h2>스피키가 썰렸어요!</h2>
          <p>누가 스피키를 썰어서 막 섞어놨어요. 알고리즘으로 고쳐주세요! 한 단계씩 앞으로 뒤로 돌려보면 왜 그렇게 움직이는지 알 수 있어요. 스피키가 옆에서 전부 설명해 줄게요.</p>
          <div className="ans"><a className="btn main" href="#/sort/bubble">첫 정상화 하러 가기</a><a className="btn" href="#/play/fix">직접 손으로 고치기</a></div></div>
        <Hero /></div></section>
      <Mine done={done} />
      <section className="grains"><div className="wrap">
        <img src="./assets/sand.webp" alt="작은 스피키 64마리로 정렬된 중간 모습" width={900} height={900} loading="lazy" />
        <div>
          <h2>16,777,216조각</h2>
          <p>이번엔 픽셀 하나하나로 부서졌어요. 너무하지 않아요? GPU가 몇 초 만에 고쳐줘요. 고치는 동안 꼬마 스피키 수천 마리가 나타났다가 하나로 합쳐져요!</p>
          <a className="btn main" href="#/sand/gpu">모래 스피키 고치기</a>
        </div>
      </div></section>
      <section className="shelf"><div className="wrap">
        <div className="head"><h2>전부 여기 있어요</h2><Purse /></div>
        <p className="lead">학습 {LESSONS.length}개, 놀이 {GAMES.length}개예요.{asked ? ` 퀴즈는 ${asked}문제 중에 ${right}개 맞혔어요!` : ' 천천히 골라보세요, 도망 안 가요!'}</p>
        <ul>{shelf.map(h => <li key={h.id} style={{ background: h.bg }}>
          <h3><a href={`#/${h.id}`}>{h.name}</a></h3>
          <div className="chips">{h.items.map(i => { const ok = done.includes(`${h.id}/${i.id}`); return <a key={i.id} className={ok ? 'ok' : ''} href={`#/${h.id}/${i.id}`}>{i.name}{ok && <span>완료</span>}</a>; })}</div>
        </li>)}</ul>
      </div></section>
    </main>
  </>;
}

/** 배운 만큼 조각이 제자리로 돌아오는 스피키 */
function Mine({ done }: { done: string[] }) {
  const count = LESSONS.filter(l => done.includes(l)).length, all = count === LESSONS.length;
  const { teary, laugh } = useFaces('teary', 'laugh'), img = all ? laugh : teary;
  const next = LESSONS.find(l => !done.includes(l));
  return <section className="mine"><div className="wrap grid">
    <div className="stage"><Canvas label={`${LESSONS.length}조각 중 ${count}조각이 제자리에 있는 스피키`} style={{ aspectRatio: '1 / .98' }} draw={cv => { if (img) drawStrips(cv, img, { a: Uint8Array.from(mosaic(done)) }, { marks: false, sweep: all ? 2 : undefined }); }} /></div>
    <div className="copy">
      <h2>{all ? '완전 정상화!' : '나의 스피키'}</h2>
      <p>{all ? '알고리즘을 전부 배웠어요. 덕분에 스피키가 하나로 돌아왔어요. 고마워요, 흐엥!' : `학습 하나를 끝까지 보면 조각 하나가 제자리로 돌아와요. 지금은 ${LESSONS.length}조각 중에 ${count}조각이에요. 나머지도 찾아주세요!`}</p>
      <a className="btn main" href={all ? '#/sand/gpu' : `#/${next}`}>{all ? '모래 스피키로 축하하기' : count ? '다음 조각 맞추기' : '첫 조각 맞추기'}</a>
    </div>
  </div></section>;
}

/** 손잡이를 끌면 병합 정렬이 진행되는 첫 화면의 스피키 */
function Hero() {
  const steps = useMemo(() => trace(SORTS.find(s => s.id === 'merge')!, makeInput(48, 'random')).steps, []);
  const [pos, setPos] = useState(() => (calmMotion() ? Math.round(steps.length * 0.62) : 0));
  const touched = useRef(false);
  const { teary, laugh } = useFaces('teary', 'laugh');
  const fixed = pos >= steps.length - 1;
  useEffect(() => {
    if (calmMotion()) return;
    let t0 = performance.now();
    let raf = requestAnimationFrame(function loop(now) {
      if (touched.current) return;
      setPos(Math.min(steps.length - 1, Math.floor((Math.max(0, now - t0 - 500) / 6500) * steps.length)));
      if (now - t0 > 10500) t0 = now;
      raf = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(raf);
  }, [steps]);
  const img = fixed ? laugh : teary;
  return (
    <div className="stage">
      <Canvas style={{ aspectRatio: '1 / .98' }} draw={cv => { if (img) drawStrips(cv, img, steps[pos], { marks: false, sweep: fixed ? 2 : undefined }); }} />
      <label>
        <span>{fixed ? '정상화 완료!' : '끌어서 정상화'}</span>
        <input type="range" min={0} max={steps.length - 1} value={pos} onChange={e => { touched.current = true; setPos(+e.target.value); }} />
      </label>
    </div>
  );
}
