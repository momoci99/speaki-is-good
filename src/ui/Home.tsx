import { useEffect, useMemo, useRef, useState } from 'react';
import { faceUrl } from '../lib/assets.ts';
import { HALLS, LESSONS, mosaic } from '../lib/halls.ts';
import { calmMotion } from '../lib/player.ts';
import { useProgress } from '../lib/progress.ts';
import { makeInput, SORTS, trace, type Sort } from '../lib/sorts.ts';
import { drawStrips } from '../lib/strips.ts';
import { Canvas } from './Canvas.tsx';
import { useFaces } from './useFaces.ts';

export default function Home() {
  const progress = useProgress();
  const done = SORTS.filter(s => progress.done.includes(`sort/${s.id}`)).length;
  return <>
    <header className="hero"><div className="wrap grid">
      <div className="copy">
        <h1>스피키 <br />알고리즘<br />대백과</h1>
        <p>스피키가 썰리고 섞였습니다. 알고리즘으로 정상화해 주세요. 한 단계씩 앞뒤로 돌려보며 왜 그렇게 움직이는지 배웁니다.</p>
        <a className="btn main" href="#/sort/bubble">첫 정상화 하러 가기</a>
      </div>
      <Hero />
    </div></header>
    <main>
      <section className="wrap hall">
        <div className="head">
          <h2>정렬관</h2>
          <p>정상화한 정렬 {done} / {SORTS.length}{progress.asked ? `, 퀴즈 ${progress.asked}문제 중 ${progress.right}개 정답` : ''}</p>
        </div>
        <p className="lead">같은 스피키를 절반쯤 맞췄을 때의 모습입니다. 알고리즘마다 맞춰가는 모양이 다릅니다.</p>
        <ul className="cards">{SORTS.map(s => (
          <li key={s.id}><a href={`#/sort/${s.id}`}>
            <Fingerprint sort={s} />
            <div className="txt"><h3>{s.name}</h3><p>{s.tagline}</p>{progress.done.includes(`sort/${s.id}`) && <strong>정상화 완료</strong>}</div>
          </a></li>
        ))}</ul>
      </section>
      <section className="grains"><div className="wrap">
        <img src="./assets/sand.webp" alt="작은 스피키 64마리로 정렬된 중간 모습" width={900} height={900} loading="lazy" />
        <div>
          <h2>16,777,216조각</h2>
          <p>픽셀 하나하나로 부서진 스피키를 GPU가 몇 초 만에 되돌립니다. 도중에 작은 스피키 수천 마리가 나타났다가 하나로 합쳐집니다.</p>
          <a className="btn main" href="#/sand/gpu">모래 스피키 정상화하기</a>
        </div>
      </div></section>
      <section className="more"><div className="wrap">
        <h2>다른 전시관</h2>
        <ul>{HALLS.map(h => <li key={h.id}>
          <img src={faceUrl(h.face)} alt="" width={118} height={125} loading="lazy" />
          <div><h3>{h.name}</h3><p>{h.text}</p>
            <div className="chips">{h.items.map(i => { const ok = progress.done.includes(`${h.id}/${i.id}`); return <a key={i.id} className={ok ? 'ok' : ''} href={`#/${h.id}/${i.id}`}>{i.name}{ok && <span>완료</span>}</a>; })}</div>
          </div></li>)}</ul>
      </div></section>
      <Mine done={progress.done} />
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
      <p>{all ? '모든 알고리즘을 배웠습니다. 당신 덕분에 스피키가 활짝 웃어요. 고맙습니다!' : `학습 하나를 끝까지 볼 때마다 조각 하나가 제자리로 돌아옵니다. 지금은 ${LESSONS.length}조각 중 ${count}조각이에요.`}</p>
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

function Fingerprint({ sort }: { sort: Sort }) {
  const img = useFaces(sort.face)[sort.face];
  const a = useMemo(() => {
    let seed = 7; // 모든 카드가 같은 순서에서 출발하도록 고정된 난수를 쓴다
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const { steps } = trace(sort, makeInput(40, 'random', rand));
    return steps[Math.floor(steps.length * 0.55)].a;
  }, [sort]);
  return <Canvas style={{ aspectRatio: 1 }} draw={cv => { if (img) drawStrips(cv, img, { a }, { marks: false }); }} />;
}
