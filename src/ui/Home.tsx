import { useEffect, useMemo, useRef, useState } from 'react';
import { faceUrl } from '../lib/assets.ts';
import { calmMotion } from '../lib/player.ts';
import { useProgress } from '../lib/progress.ts';
import { makeInput, SORTS, trace, type Sort } from '../lib/sorts.ts';
import { drawStrips } from '../lib/strips.ts';
import { Canvas } from './Canvas.tsx';
import { useFaces } from './useFaces.ts';

const SOON = [
  { name: '탐색관', face: 'stunned', text: '이불 100채 중 스피키가 숨은 곳 찾기' },
  { name: '자료구조관', face: 'content', text: '스피키 쌓기, 줄 세우기, 볼따구 가계도' },
  { name: '그래프관', face: 'sob', text: '미로에서 우는 스피키를 최단 경로로 구출' },
  { name: '신경망관', face: 'moved', text: '신경망이 스피키의 얼굴을 기억해내는 과정' },
  { name: '재귀관', face: 'dread', text: '스피키 속의 스피키 속의 스피키' },
  { name: '최적화관', face: 'plead', text: '배낭에 간식을 가장 알차게 싸는 법' },
  { name: '문자열관', face: 'shout', text: '"스피키스피키" 속에서 대사 찾기' },
] as const;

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
      <section className="soon"><div className="wrap">
        <h2>공사 중인 전시관</h2>
        <ul>{SOON.map(h => <li key={h.name}><img src={faceUrl(h.face)} alt="" width={92} height={97} loading="lazy" /><div><h3>{h.name}</h3><p>{h.text}</p></div></li>)}</ul>
      </div></section>
    </main>
  </>;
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
