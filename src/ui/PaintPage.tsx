import { useEffect, useRef, useState } from 'react';
import { faceUrl, FACES, loadFace, type Face } from '../lib/assets.ts';
import { blip, cry, hush, unlock } from '../lib/audio.ts';
import { NN_TABS } from '../lib/lessons-nn.ts';
import { CPU_CONFIG, createTrainer, type NetworkConfig, type Trainer } from '../lib/nn/index.ts';
import { markDone } from '../lib/progress.ts';
import { Canvas } from './Canvas.tsx';
import { SoundOptions } from './Lab.tsx';
import { Nav } from './Nav.tsx';
import { NnNav } from './NnNav.tsx';

const SIDE = 128;
const RATES = [0.0003, 0.001, 0.003, 0.01, 0.03, 0.1, 0.3, 1];
const toDb = (loss: number) => -10 * Math.log10(Math.max(1e-9, loss));
interface Look { steps: number; loss: number; history: number[]; kind: Trainer['kind'] | null; collapsed: boolean }
const FRESH: Look = { steps: 0, loss: 0, history: [], kind: null, collapsed: false };

async function targetOf(face: Face, side: number) {
  const img = await loadFace(face), cv = document.createElement('canvas');
  cv.width = cv.height = side;
  const g = cv.getContext('2d', { willReadFrequently: true })!, h = side * 0.96, w = (h * img.width) / img.height;
  g.fillStyle = '#ffe4ec';
  g.fillRect(0, 0, side, side);
  g.imageSmoothingQuality = 'high';
  g.drawImage(img, (side - w) / 2, side * 0.02, w, h);
  return g.getImageData(0, 0, side, side);
}

export default function PaintPage() {
  const [face, setFace] = useState<Face>('teary');
  const [width, setWidth] = useState(64);
  const [depth, setDepth] = useState(2);
  const [act, setAct] = useState<NetworkConfig['activation']>('sin');
  const [fourier, setFourier] = useState(true);
  const [rate, setRate] = useState(3);
  const [pace, setPace] = useState(2);
  const [round, setRound] = useState(0);
  const [running, setRunning] = useState(false);
  const [look, setLook] = useState<Look>(FRESH);
  const [big, setBig] = useState(false);
  const [error, setError] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const goal = useRef<HTMLCanvasElement>(null);
  const trainer = useRef<Trainer | null>(null);
  const live = useRef({ running, pace, big: false });
  const rateRef = useRef(RATES[rate]);
  useEffect(() => { live.current.running = running; live.current.pace = pace; }, [running, pace]);
  useEffect(() => { rateRef.current = RATES[rate]; trainer.current?.setLearningRate(RATES[rate]); }, [rate]);

  useEffect(() => {
    let alive = true, t: Trainer | null = null;
    setLook(FRESH);
    setBig(false);
    setError('');
    live.current.big = false;
    const show = async (side: number) => {
      const px = await t!.render(side, side), cv = canvas.current;
      if (!alive || !cv) return;
      cv.width = cv.height = side;
      cv.getContext('2d')!.putImageData(new ImageData(px, side, side), 0, 0);
    };
    void (async () => {
      try {
        const config = { hidden: Array<number>(depth).fill(width), activation: act, fourier: fourier ? 64 : 0, learningRate: rateRef.current };
        let image = await targetOf(face, SIDE);
        if (!alive) return;
        if (goal.current) { goal.current.width = goal.current.height = SIDE; goal.current.getContext('2d')!.putImageData(image, 0, 0); }
        if (!navigator.gpu) image = await targetOf(face, 64);
        const made = await createTrainer(config, image, { cpuConfig: { ...CPU_CONFIG, hidden: Array<number>(depth).fill(Math.min(32, width)), fourier: fourier ? 32 : 0 } });
        if (!alive) { made.destroy(); return; }
        t = trainer.current = made;
        const cpu = t.kind === 'cpu', side = cpu ? 64 : SIDE, history: number[] = [];
        let best = Infinity, happy = false;
        await show(side);
        setLook({ ...FRESH, kind: t.kind });
        while (alive) {
          await new Promise(requestAnimationFrame);
          if (!alive) break;
          if (!live.current.running) {
            if (live.current.big) { live.current.big = false; await show(cpu ? 256 : 768); }
            continue;
          }
          const loss = await t.step(live.current.pace);
          if (!alive) break;
          await show(side);
          history.push(loss);
          best = Math.min(best, loss);
          const db = toDb(loss);
          if (history.length % 4 === 0) blip(Math.min(1, Math.max(0, (db - 8) / 22)) * 0.85 + Math.random() * 0.15);
          // 무너지면 대개 NaN이 아니라 높은 손실에 눌러앉는다
          const collapsed = history.length > 25 && (!Number.isFinite(loss) || (loss > 0.05 && loss > best * 1.6) || (t.steps > 150 && loss > 0.04 && rateRef.current >= 0.1));
          setLook({ steps: t.steps, loss, history: history.length > 400 ? history.filter((_, i) => i % Math.ceil(history.length / 400) === 0) : [...history], kind: t.kind, collapsed });
          if (!happy && db > 25) { happy = true; markDone('nn/paint'); cry(); }
        }
      } catch (e) {
        if (alive) { console.error(e); setRunning(false); setError('학습이 중간에 멈췄어요. "처음부터"를 눌러 다시 시작해 주세요.'); }
      }
    })();
    return () => { alive = false; t?.destroy(); trainer.current = null; hush(); };
  }, [face, width, depth, act, fourier, round]);

  const db = look.steps ? toDb(look.loss) : 0;
  const [mood, words]: [Face, string] = error ? ['sob', error]
    : look.collapsed ? ['drool', '너무 성급하게 고쳐서 머릿속이 엉망이 됐어요. 학습률을 낮추고 처음부터 해볼까요?']
    : !look.steps ? ['worry', '아직 아무것도 몰라요. 픽셀의 위치를 주면 무슨 색이었는지 맞혀볼게요.']
    : db < 17 ? ['dumb', '분홍색... 그리고 어두운 게 있었던 것 같아요.']
    : db < 21 ? ['stunned', '어? 누구 얼굴 같은데요?']
    : db < 25 ? ['plead', '스피키다! 표정까지 기억나기 시작했어요.']
    : ['laugh', '이제 눈 감고도 그릴 수 있어요. 그림 파일이 아니라 숫자들로 외운 거예요!'];
  const params = (() => { let p = 0, prev = fourier ? 128 : 2; for (let i = 0; i < depth; i++) { p += (prev + 1) * width; prev = width; } return p + (prev + 1) * 3; })();

  return (
    <div className="wrap">
      <Nav><NnNav id="paint" /></Nav>
      <header className="title"><h1>스피키 기억하기</h1><p>신경망이 스피키 얼굴을 외워요. 까먹지 마세요!</p></header>
      <div className="lab">
        <section>
          <div className="stage dream">
            <canvas ref={canvas} role="img" aria-label="신경망이 지금 기억하는 스피키" />
            <figure><canvas ref={goal} role="img" aria-label="외워야 할 원본" /><figcaption>원본</figcaption></figure>
          </div>
          <div className="controls">
            <button className="btn main" disabled={!look.kind} onClick={() => { unlock(); if (error) { setRound(r => r + 1); } setRunning(!running); }}>{running ? '멈춤' : look.steps ? '이어서 학습' : '학습 시작'}</button>
            <button className="btn" onClick={() => { unlock(); setRound(r => r + 1); }}>처음부터</button>
            <button className="btn" disabled={!look.steps || !!error} aria-pressed={big} onClick={() => { setRunning(false); live.current.running = false; live.current.big = true; setBig(true); }}>크게 그리기</button>
          </div>
          <p className="count">{look.steps.toLocaleString('ko-KR')}걸음, 손실 {look.loss.toFixed(4)}{look.kind && `, ${look.kind === 'gpu' ? '내 GPU 사용' : 'CPU로 작게'}`}</p>
          {big && !running && <p className="hint">원본은 {SIDE}×{SIDE}픽셀인데 더 크게 그렸어요. 신경망은 픽셀이 아니라 "위치 → 색"이라는 규칙을 외웠기 때문에, 픽셀 사이의 색도 지어낼 수 있어요.</p>}
        </section>
        <section>
          <div className="talk"><img src={faceUrl(mood)} alt="" width={118} height={125} /><div className="bubble"><p>{words}</p></div></div>
          <Canvas label="손실이 줄어드는 그래프" style={{ width: '100%', height: 120, marginTop: 16 }} draw={cv => drawLoss(cv, look.history)} />
          <div className="opts">
            <label>외울 표정 <select value={face} onChange={e => setFace(e.target.value as Face)}>{FACES.map((f, i) => <option key={f} value={f}>{i + 1}번</option>)}</select></label>
            <label>학습률 {RATES[rate]} <input type="range" min={0} max={RATES.length - 1} value={rate} onChange={e => setRate(+e.target.value)} /></label>
            <label>층마다 뉴런 <select value={width} onChange={e => setWidth(+e.target.value)}>{[4, 16, 32, 64, 128].map(n => <option key={n}>{n}</option>)}</select></label>
            <label>숨은 층 <select value={depth} onChange={e => setDepth(+e.target.value)}>{[1, 2, 3, 4].map(n => <option key={n}>{n}</option>)}</select></label>
            <label>활성화 함수 <select value={act} onChange={e => setAct(e.target.value as typeof act)}><option value="sin">sin</option><option value="relu">ReLU</option><option value="tanh">tanh</option></select></label>
            <label>한 번에 {pace}걸음 <input type="range" min={1} max={8} value={pace} onChange={e => setPace(+e.target.value)} /></label>
            <button className="btn wide" aria-pressed={fourier} onClick={() => setFourier(!fourier)}>물결 안경(푸리에 특징) {fourier ? '씀' : '벗음'}</button>
            <SoundOptions />
          </div>
        </section>
      </div>
      <section className="learn">
        <div>
          <h2>무슨 일이 일어나고 있어요?</h2>
          <p>신경망에 픽셀의 위치 (x, y)를 넣으면 색 (r, g, b)이 나와요. 처음엔 아무 색이나 말하다가, 원본과 비교해 틀린 만큼 역전파로 고쳐요. 앞에서 배운 세 가지가 전부 여기서 돌아가요.</p>
          <p>지금 설정에서 숫자는 {params.toLocaleString('ko-KR')}개{look.kind === 'cpu' && '(CPU에서는 더 적게)'}이에요. 스피키는 이 숫자들 안에 녹아 있어요.</p>
        </div>
        <div>
          <h2>이것도 해보세요!</h2>
          <ol>
            <li>물결 안경을 벗겨 보세요. 위치만 그대로 넣으면 흐릿한 얼룩에서 잘 벗어나지 못해요.</li>
            <li>학습률을 0.1 이상으로 올려 무너지는 모습을 보세요.</li>
            <li>뉴런을 4개로 줄여 보세요. 외울 자리가 모자라요.</li>
            <li>충분히 배운 뒤 "크게 그리기"를 눌러 보세요.</li>
          </ol>
        </div>
      </section>
      <nav className="around"><a className="btn" href="#/nn/backprop">이전: {NN_TABS[2][1]}</a><a className="btn main" href="#/nn/conv">다음: 합성곱</a></nav>
    </div>
  );
}

function drawLoss(cv: HTMLCanvasElement, h: number[]) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = (cv.width = cv.clientWidth * dpr), H = (cv.height = cv.clientHeight * dpr), g = cv.getContext('2d')!;
  g.fillStyle = '#f8fbf5';
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#6a566b';
  g.font = `${13 * dpr}px 'IBM Plex Sans KR', sans-serif`;
  g.textAlign = 'right';
  g.fillText('손실 (아래로 갈수록 잘 기억함)', W - 12 * dpr, 20 * dpr);
  if (h.length < 2) return;
  // 손실은 몇 배씩 줄어드니 로그 눈금으로 그린다
  const y = (l: number) => H * (0.08 + 0.84 * Math.min(1, Math.max(0, (Math.log10(0.3) - Math.log10(Math.max(1e-6, l || 1))) / 2.8)));
  g.strokeStyle = '#b83f52';
  g.lineWidth = 3 * dpr;
  g.lineJoin = 'round';
  g.beginPath();
  h.forEach((l, i) => g[i ? 'lineTo' : 'moveTo']((i / (h.length - 1)) * W, y(l)));
  g.stroke();
}
