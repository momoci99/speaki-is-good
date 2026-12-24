import { useEffect, useRef, useState } from 'react';
import { faceUrl, type Face } from '../lib/assets.ts';
import { blip, cry, hush, unlock } from '../lib/audio.ts';
import { height, roll, type Fate } from '../lib/hill.ts';
import { NN_TABS } from '../lib/lessons-nn.ts';
import { markDone } from '../lib/progress.ts';
import { HillScene } from './hillScene.ts';
import { SoundOptions } from './Lab.tsx';
import { Nav } from './Nav.tsx';
import { NnNav } from './NnNav.tsx';

const END: Record<Fate, { face: Face; text: string }> = {
  best: { face: 'laugh', text: '제일 깊은 골짜기에 도착! 스피키 잘했죠? 손실이 가장 작은 곳을 찾았어요.' },
  stuck: { face: 'sobjoy', text: '평평해서 멈췄는데, 더 깊은 골짜기가 따로 있대요. 속았어요! 지역 최솟값에 갇힌 거예요.' },
  lost: { face: 'shock', text: '흐엥! 산 너머로 날아갔어요. 학습률이 너무 크면 이렇게 돼요.' },
  tired: { face: 'sigh', text: '120걸음을 걸었는데 아직도 도착을 못 했어요. 보폭을 바꿔볼까요?' },
};
const STARTS: [number, number][] = [[-0.4, 2.5], [2.6, -2.3], [-2.6, 0.3], [0.3, -2.6]];

export default function HillPage() {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<HillScene | null>(null);
  const [rate, setRate] = useState(0.15);
  const [momentum, setMomentum] = useState(0);
  const [start, setStart] = useState(STARTS[0]);
  const [state, setState] = useState<{ step: number; loss: number; end: Fate | null; rolling: boolean }>({ step: 0, loss: height(...STARTS[0]), end: null, rolling: false });
  const [broken, setBroken] = useState(false);
  const run = useRef<{ path: [number, number][]; fate: Fate; at: number; spin: number; over: boolean } | null>(null);
  const home = useRef(start);

  const reset = (p: [number, number]) => {
    hush();
    run.current = null;
    home.current = p;
    setStart(p);
    setState({ step: 0, loss: height(...p), end: null, rolling: false });
    scene.current?.setTrail([p]);
    scene.current?.setFace('worry');
  };

  useEffect(() => {
    let s: HillScene;
    try { s = new HillScene(host.current!); } catch (e) { console.warn('3D 화면을 만들지 못했어요.', e); setBroken(true); return; }
    scene.current = s;
    s.onPick = (x, z) => reset([x, z]);
    s.setTrail([home.current]);
    void s.load(['worry', 'ouch', 'laugh', 'sobjoy', 'shock', 'sigh']).catch(e => console.warn(e));
    let prev = performance.now();
    let raf = requestAnimationFrame(function loop(now) {
      const dt = Math.min(0.05, Math.max(0, now - prev) / 1000), r = run.current;
      prev = now;
      if (r && !r.over) {
        const was = Math.floor(r.at);
        const [ax, az] = r.path[was], next = r.path[was + 1];
        const far = next ? Math.hypot(next[0] - ax, next[1] - az) : 0;
        r.at += dt * (far > 0.5 ? 2.2 : far > 0.08 ? 4.5 : 14); // 크게 뛸 때는 천천히 보여준다
        if (next) r.spin -= s.side(next[0] - ax, next[1] - az) * (far / 0.5) * dt * (far > 0.5 ? 2.2 : 4.5);
        const i = Math.min(r.path.length - 1, Math.floor(r.at));
        if (i > was) {
          s.setTrail(r.path.slice(0, i + 1));
          blip(Math.min(1, height(...r.path[i]) / 3));
          const over = i === r.path.length - 1;
          setState({ step: i, loss: height(...r.path[i]), end: over ? r.fate : null, rolling: !over });
          if (over) { r.over = true; s.setFace(END[r.fate].face); if (r.fate === 'best') markDone('nn/hill'); cry(); }
        }
        const t = r.over ? 0 : r.at - i, [x, z] = r.path[i], [nx, nz] = r.path[Math.min(r.path.length - 1, i + 1)];
        s.place(x + (nx - x) * t, z + (nz - z) * t, Math.sin(Math.PI * t) * Math.min(1.4, Math.hypot(nx - x, nz - z) * 0.6), r.spin);
      } else if (r) {
        r.spin -= Math.atan2(Math.sin(r.spin), Math.cos(r.spin)) * Math.min(1, dt * 7); // 멈추면 바로 선다
        s.place(...r.path.at(-1)!, r.fate === 'lost' ? 0.3 : 0, r.spin);
      } else s.place(...home.current, 0, 0);
      s.render();
      raf = requestAnimationFrame(loop);
    });
    return () => { cancelAnimationFrame(raf); s.destroy(); scene.current = null; hush(); };
  }, []);

  const go = () => {
    unlock();
    hush();
    const r = roll(...start, rate, momentum);
    run.current = { ...r, at: 0, spin: 0, over: false };
    scene.current?.setFace('ouch');
    setState({ step: 0, loss: height(...start), end: null, rolling: true });
  };
  const end = state.end && END[state.end];

  return (
    <div className="wrap">
      <Nav><NnNav id="hill" /></Nav>
      <header className="title"><h1>손실 언덕</h1><p>안개 속에서 제일 낮은 골짜기를 찾아요</p></header>
      <div className="lab hill">
        <section>
          <div className="stage peak" ref={host} role="img" aria-label="울퉁불퉁한 언덕 위의 종이 인형 스피키" />
          {broken && <p>이 브라우저에서는 3D 화면을 열 수 없어요.</p>}
          <p className="hint">언덕을 누르면 출발할 자리를 고르고, 끌면 돌려볼 수 있어요. 초록이 낮은 곳, 보라가 높은 곳이에요.</p>
        </section>
        <section>
          <div className="talk">
            <img src={faceUrl(end?.face ?? (state.rolling ? 'ouch' : 'worry'))} alt="" width={118} height={125} />
            <div className="bubble" aria-live="polite">
              <p>{(state.end === 'tired' && rate > 0.5 ? '보폭이 너무 커서 골짜기를 건너뛰며 왔다 갔다만 했어요. 학습률을 줄여볼까요?' : end?.text) ?? (state.rolling ? '발밑이 기운 쪽으로 데굴데굴!' : '안개 때문에 발밑의 기울기만 느껴져요. 어디가 가장 낮은 곳일까요?')}</p>
              <p className="q">{state.step}걸음, 손실 {state.loss.toFixed(3)}</p>
            </div>
          </div>
          <div className="controls">
            <button className="btn main" onClick={go}>굴리기</button>
            <button className="btn" onClick={() => reset(STARTS[(STARTS.findIndex(s => s[0] === start[0]) + 1) % STARTS.length])}>다른 자리</button>
          </div>
          <div className="opts one">
            <label>학습률 {rate.toFixed(2)} <input type="range" min={0.01} max={3} step={0.01} value={rate} onChange={e => setRate(+e.target.value)} /></label>
            <label>모멘텀 {momentum.toFixed(2)} <input type="range" min={0} max={0.95} step={0.05} value={momentum} onChange={e => setMomentum(+e.target.value)} /></label>
          </div>
          <div className="tools three" role="group" aria-label="학습률 골라보기">
            {[['엉금엉금', 0.02, 0], ['적당히', 0.15, 0], ['와다다', 2.5, 0], ['가속도', 0.05, 0.85]].map(([name, r, m]) =>
              <button key={name} className="btn" aria-pressed={rate === r && momentum === m} onClick={() => { setRate(r as number); setMomentum(m as number); }}>{name}</button>)}
          </div>
          <pre>{['let [x, z] = start, vx = 0, vz = 0;', 'while (true) {', '  const [gx, gz] = slope(x, z);     // 발밑의 기울기', '  vx = momentum * vx - rate * gx;   // 내리막 쪽으로', '  vz = momentum * vz - rate * gz;', '  x += vx;  z += vz;', '}'].map(l => <code key={l}>{l}</code>)}</pre>
          <div className="opts"><SoundOptions /></div>
        </section>
      </div>
      <section className="learn">
        <div>
          <h2>이 언덕은 뭐예요?</h2>
          <p>땅의 가로와 세로는 신경망의 가중치 두 개이고, 높이는 그때의 손실이에요. 가중치를 바꾸는 건 언덕 위에서 걷는 일이고, 배운다는 건 낮은 곳으로 내려가는 일이에요.</p>
          <p>전체 지도는 아무도 몰라요. 지금 서 있는 곳의 기울기만 알 수 있어서, 내리막 쪽으로 한 걸음씩 가요. 이것이 경사하강법이에요.</p>
        </div>
        <div>
          <h2>이것도 해보세요!</h2>
          <ol>
            <li>"엉금엉금"과 "적당히"의 걸음 수를 비교해 보세요.</li>
            <li>"와다다"로 산 너머까지 날아가 보세요.</li>
            <li><button className="link" onClick={() => { reset(STARTS[2]); setRate(0.15); setMomentum(0); }}>왼쪽 자리</button>에서 "적당히"로 굴려 얕은 골짜기에 갇혀 보세요.</li>
            <li>같은 자리에서 "가속도"로 굴리면 달리던 힘으로 골짜기를 빠져나와요.</li>
          </ol>
          <p>진짜 신경망은 가중치가 수백만 개가 넘어 이렇게 그릴 수 없지만, 내려가는 방법은 같아요.</p>
        </div>
      </section>
      <nav className="around"><a className="btn" href={`#/nn/${NN_TABS[0][0]}`}>이전: {NN_TABS[0][1]}</a><a className="btn main" href={`#/nn/${NN_TABS[2][0]}`}>다음: {NN_TABS[2][1]}</a></nav>
    </div>
  );
}
