import { Recorder, type Scene } from './scene.ts';

export interface LineView { data: [number, number][]; w: number; b: number; loss: number; history: number[]; miss: boolean }
const neuron: Scene<LineView> = {
  id: 'neuron', name: '뉴런 하나', face: 'dumb', stage: 'line', again: '새 스피키들', pace: 1.4, tagline: '간식을 먹으면 볼따구가 얼마나 커질까요?',
  story: '스피키 여덟 마리가 먹은 간식 수와 볼따구 크기를 쟀어요. 뉴런 하나는 여기에 선 하나를 쓱 그어요. 처음엔 엉터리지만, 틀린 만큼 조금씩 고치면 그럴듯해져요. 신경망이 배우는 건 전부 이걸 반복하는 거예요!',
  idea: ['지금의 선으로 볼따구 크기를 맞혀봐요.', '틀린 정도를 제곱해 평균 내요. 이것이 손실이에요.', '손실이 줄어드는 방향으로 기울기 w와 높이 b를 조금 고쳐요.'],
  facts: [['뉴런이 하는 계산', 'w × 입력 + b'], ['배우는 값', 'w와 b, 두 개'], ['손실', '평균 제곱 오차 (MSE)']],
  when: '이대로면 직선밖에 못 그어요. 뉴런을 여러 개 잇고 사이에 구부러진 함수(활성화 함수)를 끼우면 복잡한 모양도 배워요.',
  code: ['let w = -0.6, b = 0.9;              // 아무렇게나 시작', 'for (let t = 0; t < 20; t++) {', '  let dw = 0, db = 0;', '  for (const [x, y] of data) {', '    const miss = w * x + b - y;      // 얼마나 틀렸나', '    dw += 2 * miss * x / n;  db += 2 * miss / n;', '  }', '  w -= rate * dw;  b -= rate * db;   // 조금 고치기', '}'],
  make(rand = Math.random) {
    const slope = 0.45 + rand() * 0.3, data = Array.from({ length: 8 }, (_, i): [number, number] => {
      const x = (i + 0.4 + rand() * 0.4) / 8;
      return [x, 0.15 + slope * x + (rand() - 0.5) * 0.14];
    });
    const r = new Recorder<LineView>({ data, w: -0.6, b: 0.9, loss: 0, history: [], miss: false }), v = r.view, rate = 0.6;
    const loss = () => data.reduce((s, [x, y]) => s + (v.w * x + v.b - y) ** 2, 0) / data.length;
    v.loss = loss();
    v.history.push(v.loss);
    r.add('info', 0, '아무렇게나 그은 선에서 시작해요. 간식을 먹을수록 볼따구가 작아진다고 믿고 있네요.');
    for (let t = 0; t < 20; t++) {
      let dw = 0, db = 0;
      for (const [x, y] of data) { const m = v.w * x + v.b - y; dw += (2 * m * x) / data.length; db += (2 * m) / data.length; }
      v.miss = true;
      r.add('cmp', 4, `점과 선 사이의 거리가 틀린 정도예요. 손실은 ${v.loss.toFixed(4)}이에요.`, { q: '선의 기울기 w를 더 키워야 할까요?', yes: dw < 0 });
      v.w -= rate * dw;
      v.b -= rate * db;
      v.miss = false;
      v.loss = loss();
      v.history.push(v.loss);
      r.add('set', 7, `기울기를 ${dw < 0 ? '키우고' : '줄이고'} 높이를 ${db < 0 ? '올렸더니' : '내렸더니'} 손실이 ${v.loss.toFixed(4)}로 바뀌었어요.`);
    }
    r.add('done', 8, `이제 간식을 먹을수록 볼따구가 커진다는 걸 알아요. 손실은 처음의 ${((v.loss / v.history[0]) * 100).toFixed(1)}%가 됐어요.`);
    return { steps: r.steps };
  },
};

export interface NetView {
  x: number[]; w: number[][]; h: (number | null)[]; v: number[]; y: number | null; target: number; loss: number | null;
  dy: number | null; dh: (number | null)[]; dw: (number | null)[][]; dv: (number | null)[];
  hot: string[]; round: number; losses: number[];
}
const f2 = (n: number) => (Math.abs(n) < 0.005 ? '0.00' : n.toFixed(2));

/** 작은 신경망(입력 2, 은닉 2, 출력 1)의 손실과 기울기. 화면의 해설과 시험이 같은 식을 쓴다. */
export function tinyNet(x: number[], w: number[][], v: number[], target: number) {
  const h = [0, 1].map(j => Math.tanh(w[0][j] * x[0] + w[1][j] * x[1]));
  const y = v[0] * h[0] + v[1] * h[1], loss = (y - target) ** 2, dy = 2 * (y - target);
  const dv = h.map(k => dy * k), dh = h.map((k, j) => dy * v[j] * (1 - k * k));
  return { h, y, loss, dy, dv, dh, dw: x.map(k => dh.map(d => d * k)) };
}

const backprop: Scene<NetView> = {
  id: 'backprop', name: '역전파', face: 'cold', stage: 'net', again: '새 신경망', pace: 0.8, tagline: '누구 탓인지 거꾸로 물어봐요',
  story: '스피키 다섯 마리가 말 전달 놀이를 해요. 그런데 끝에서 틀린 말이 나왔어요! 맨 끝부터 거꾸로 "네가 얼마나 틀리게 했니?"를 물어보면, 각자 얼마나 고쳐야 할지 한 번에 알 수 있어요. 스피키 탓하지 마세요!',
  idea: ['앞으로: 입력을 넣고 답을 계산해요.', '정답과 비교해 손실을 구해요.', '뒤로: 뒤쪽의 책임을 연결의 세기만큼 앞쪽으로 나눠줘요.', '각 연결을 책임의 반대쪽으로 조금 고쳐요.'],
  facts: [['원리', '합성함수의 미분 (연쇄 법칙)'], ['드는 일', '앞으로 계산의 몇 배 정도'], ['하나씩 흔들어 보면', '연결 수만큼 다시 계산']],
  when: '연결이 수십억 개인 신경망도 이 방법으로 배워요. 여기서는 단순하게 보려고 편향(b)을 뺐어요.',
  code: ['// 앞으로: 답을 내보기', 'h[j] = tanh(w[0][j] * x[0] + w[1][j] * x[1]);', 'y = v[0] * h[0] + v[1] * h[1];', 'loss = (y - target) ** 2;', '// 뒤로: 누구 탓인지 따지기', 'dy = 2 * (y - target);', 'dv[j] = dy * h[j];', 'dh[j] = dy * v[j] * (1 - h[j] ** 2);', 'dw[i][j] = dh[j] * x[i];', '// 고치기: 책임의 반대쪽으로', 'v[j] -= rate * dv[j];  w[i][j] -= rate * dw[i][j];'],
  make(rand = Math.random) {
    const any = () => (rand() < 0.5 ? -1 : 1) * (0.3 + rand() * 0.6), near = () => Math.round(any() * 100) / 100;
    const x = [Math.abs(near()), Math.abs(near())], rate = 0.25;
    const empty = () => ({ h: [null, null], y: null, loss: null, dy: null, dh: [null, null], dv: [null, null], dw: [[null, null], [null, null]], hot: [] as string[] });
    const r = new Recorder<NetView>({ x, w: [[near(), near()], [near(), near()]], v: [near(), near()], target: rand() < 0.5 ? 0.8 : -0.8, round: 1, losses: [], ...empty() }), s = r.view;
    r.add('info', 0, `입력은 ${x.map(f2).join('과 ')}, 바라는 답은 ${s.target}이에요. 연결의 세기는 아무렇게나 정했어요.`);
    for (s.round = 1; s.round <= 3; s.round++) {
      Object.assign(s, empty());
      const g = tinyNet(s.x, s.w, s.v, s.target);
      for (const j of [0, 1]) { s.h[j] = g.h[j]; s.hot = [`w0${j}`, `w1${j}`, `h${j}`]; r.add('swap', 1, `가운데 ${j + 1}번 스피키가 두 입력을 세기대로 섞고 tanh로 눌러 ${f2(g.h[j])}을 내요.`); }
      s.y = g.y; s.hot = ['v0', 'v1', 'y'];
      r.add('swap', 2, `끝 스피키가 둘을 섞어 ${f2(g.y)}라고 답해요.`);
      s.loss = g.loss; s.losses.push(g.loss); s.hot = ['y'];
      r.add('cmp', 3, `바라던 답은 ${s.target}. 손실은 ${g.loss.toFixed(3)}이에요.`, { q: '답을 더 크게 해야 할까요?', yes: g.y < s.target });
      s.dy = g.dy;
      r.add('read', 5, `끝 스피키의 책임은 ${f2(g.dy)}. ${g.dy < 0 ? '음수니까 답이 커져야 손실이 줄어요.' : '양수니까 답이 작아져야 손실이 줄어요.'}`);
      for (const j of [0, 1]) {
        s.dv[j] = g.dv[j]; s.hot = [`v${j}`];
        r.add('read', 6, `이 연결의 책임은 끝의 책임 ${f2(g.dy)}에 지나간 값 ${f2(g.h[j])}을 곱한 ${f2(g.dv[j])}이에요.`);
        s.dh[j] = g.dh[j]; s.hot = [`v${j}`, `h${j}`];
        r.add('cmp', 7, `가운데 ${j + 1}번 스피키는 연결의 세기 ${f2(s.v[j])}만큼 책임을 나눠 받아 ${f2(g.dh[j])}이에요.`);
        for (const i of [0, 1]) s.dw[i][j] = g.dw[i][j];
        s.hot = [`w0${j}`, `w1${j}`];
        r.add('read', 8, `앞쪽 두 연결의 책임도 지나간 입력을 곱해 구해요. ${f2(g.dw[0][j])}와 ${f2(g.dw[1][j])}.`);
      }
      const q = { q: '이 연결의 숫자를 더 크게 고칠까요?', yes: g.dv[0] < 0 };
      s.hot = ['v0'];
      r.add('cmp', 10, `위쪽 끝 연결의 세기는 ${f2(s.v[0])}, 책임은 ${f2(g.dv[0])}이에요.`, q);
      for (const j of [0, 1]) { s.v[j] -= rate * g.dv[j]; for (const i of [0, 1]) s.w[i][j] -= rate * g.dw[i][j]; }
      s.hot = ['v0', 'v1', 'w00', 'w01', 'w10', 'w11'];
      r.add('set', 10, '모든 연결을 책임의 반대쪽으로 조금씩 고쳤어요. 다시 맞혀볼까요?');
    }
    s.round = 3;
    Object.assign(s, empty());
    const g = tinyNet(s.x, s.w, s.v, s.target);
    Object.assign(s, { h: g.h, y: g.y, loss: g.loss, losses: [...s.losses, g.loss] });
    r.add('done', 3, `손실이 ${s.losses[0].toFixed(3)}에서 ${g.loss.toFixed(3)}로 줄었어요. 답은 ${f2(g.y)}, 바라던 답 ${s.target}에 가까워졌어요.`);
    return { steps: r.steps };
  },
};
export const NN_SCENES: Scene[] = [neuron, backprop];
export const NN_TABS = [['neuron', '뉴런 하나'], ['hill', '손실 언덕'], ['backprop', '역전파'], ['paint', '스피키 기억하기']] as const;
