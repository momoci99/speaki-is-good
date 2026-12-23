// 수학관, 기하관, 게임 AI관, 신경망관의 추가 학습
import { pickOne, Recorder, type Scene } from './scene.ts';
import { between, shuffle, type BoardView, type GraphView, type GridView, type PlotView, type Shape, type Tone } from './views.ts';
const TONES: Tone[] = ['a', 'b', 'c', 'd', 'good', 'from'];
const near = (x: number, d = 2) => (Math.abs(x) < 0.5 / 10 ** d ? '0' : String(+x.toFixed(d)));

/* ───────── 수학 ───────── */
const euclid: Scene<PlotView> = {
  id: 'euclid', name: '유클리드 호제법', face: 'calm', stage: 'plot', again: '다른 담요', pace: 0.2, tagline: '담요를 똑같은 네모로 자르기',
  story: '네모난 담요를 남김없이 똑같은 정사각형으로 자르고 싶어요. 제일 큰 정사각형은 얼마나 클까요? 큰 정사각형부터 잘라내고, 남은 자투리에서 또 잘라내면 답이 나와요!',
  idea: ['긴 쪽을 짧은 쪽으로 나눈 나머지를 구해요.', '짧은 쪽과 나머지로 똑같이 해요.', '나머지가 0이 되면 그때 나눈 수가 답이에요.'],
  facts: [['시간', 'O(log min(a, b))'], ['구하는 것', '최대공약수'], ['나이', '2,300살쯤']],
  when: '분수를 줄이거나 암호 열쇠를 만들 때 써요. 지금도 쓰이는 알고리즘 중에 제일 나이가 많은 편이에요.',
  code: ['function gcd(a, b) {', '  while (b !== 0) {', '    [a, b] = [b, a % b];', '  }', '  return a;', '}'],
  make(rand = Math.random) {
    const g = between(2, 5, rand), m = between(3, 7, rand), A = g * (m + between(2, 5, rand)), B = g * m, r = new Recorder<PlotView>({ items: [], given: [A, B] }), v = r.view, k = 88 / A, done: Shape[] = [];
    const box = (x: number, y: number, w: number, h: number, t: Tone): Shape => ({ p: 'line', close: true, k: t, pts: [[6 + x * k, 12 + y * k], [6 + (x + w) * k, 12 + y * k], [6 + (x + w) * k, 12 + (y + h) * k], [6 + x * k, 12 + (y + h) * k]] });
    let a = A, b = B, x = 0, y = 0, flat = true, step = 0;
    v.items = [box(0, 0, A, B, '')];
    v.say = `${A} × ${B} 담요`;
    r.add('info', 0, `가로 ${A}, 세로 ${B}짜리 담요예요. 남기지 말고 똑같은 정사각형으로 잘라주세요!`);
    while (b) {
      const q = Math.floor(a / b), rest = a % b;
      r.add('cmp', 1, `한 변이 ${b}인 정사각형을 ${a}만큼의 길이에서 잘라내요. ${q}장 나와요.`, { q: '자투리가 남을까요?', yes: rest > 0 });
      for (let i = 0; i < q; i++) { done.push(box(x, y, b, b, TONES[step % 4])); if (flat) x += b; else y += b; }
      v.items = [box(0, 0, A, B, ''), ...done];
      v.say = `${a} ÷ ${b} = ${q}, 나머지 ${rest}`;
      r.add('swap', 2, rest ? `${rest}만큼 남았어요. 이제 ${b} × ${rest} 자투리로 똑같이 해요.` : '딱 떨어졌어요! 자투리가 없어요.');
      [a, b] = [b, rest];
      flat = !flat;
      step++;
    }
    const tiles: Shape[] = [];
    for (let i = 0; i < A; i += a) for (let j = 0; j < B; j += a) tiles.push(box(i, j, a, a, (i / a + j / a) % 2 ? 'b' : 'a'));
    v.items = tiles;
    v.say = `최대공약수 ${a}`;
    v.ans = a;
    r.add('done', 4, `한 변이 ${a}인 정사각형 ${tiles.length}장이면 딱 맞아요!`);
    return { steps: r.steps };
  },
};

const sieve: Scene<GridView> = {
  id: 'sieve', name: '소수의 체', face: 'annoyed', stage: 'grid', again: '다시 거르기', pace: 1.6, tagline: '배수들은 나가주세요!',
  story: '1과 자기 자신으로만 나눠지는 외로운 수를 소수라고 해요. 하나씩 나눠보기 싫으니까, 2의 배수 나가세요, 3의 배수 나가세요! 하고 체로 걸러요. 끝까지 남은 게 소수예요.',
  idea: ['2부터 안 지워진 가장 작은 수를 봐요. 그 수는 소수예요.', '그 수의 제곱부터 배수를 전부 지워요.', '제곱이 끝 수를 넘으면 그만해도 돼요.'],
  facts: [['시간', 'O(n log log n)'], ['추가 메모리', 'O(n)'], ['이름', '에라토스테네스의 체']],
  when: '어떤 수까지의 소수를 한꺼번에 구할 때 최고예요. 아주 큰 수 하나만 소수인지 볼 때는 다른 방법을 써요.',
  code: ['const prime = Array(n + 1).fill(true);', 'for (let p = 2; p * p <= n; p++) {', '  if (!prime[p]) continue;', '  for (let m = p * p; m <= n; m += p)', '    prime[m] = false;', '}', '// 2부터 끝까지, 남은 수가 전부 소수'],
  make(rand = Math.random) {
    const n = pickOne([49, 63, 80], rand), prime = Array(n + 1).fill(true), r = new Recorder<GridView>({ w: n === 80 ? 9 : n === 63 ? 8 : 7, cells: [], given: n }), v = r.view;
    const show = (p = 0, m = 0) => { v.cells = Array.from({ length: Math.ceil(n / v.w) * v.w }, (_, i) => ({ t: i + 1 <= n ? i + 1 : '', k: (i + 1 === p ? 'at' : i + 1 === m ? 'bad' : i === 0 || i + 1 > n || !prime[i + 1] ? 'dim' : p * p > n ? 'good' : '') as Tone })); };
    show();
    v.say = '아직 아무도 안 걸렀어요';
    r.add('info', 0, `1은 소수가 아니라서 처음부터 빼요. 2부터 ${n}까지 걸러볼게요!`);
    let p = 2;
    for (; p * p <= n; p++) {
      const ok = prime[p];
      show(p);
      r.add('cmp', 2, `${p}, 앞으로 나와주세요.`, { q: `${p}은 소수인가요?`, yes: ok });
      if (!ok) { r.add('info', 2, '벌써 지워졌네요. 배수도 같이 지워졌으니 넘어가요.'); continue; }
      v.say = `${p}의 배수 나가세요!`;
      for (let m = p * p; m <= n; m += p) { const was = prime[m]; prime[m] = false; show(p, m); r.add(was ? 'set' : 'read', 4, was ? `${m}은 ${p} × ${m / p}이에요. 나가세요!` : `${m}은 이미 나갔어요.`); }
    }
    show(p);
    v.cells[p - 1].k = prime[p] ? 'good' : 'dim';
    v.ans = prime.map((x, i) => (x && i > 1 ? i : 0)).filter(Boolean);
    v.say = `소수 ${v.ans.length}개`;
    r.add('done', 6, `${p} × ${p}은 ${n}보다 크니까 그만해도 돼요. 남은 ${v.ans.length}개가 전부 소수예요!`);
    return { steps: r.steps };
  },
};

const rsa: Scene<BoardView> = {
  id: 'rsa', name: 'RSA 암호', face: 'blank', stage: 'board', again: '새 열쇠', pace: -0.2, tagline: '자물쇠는 아무나, 열쇠는 스피키만',
  story: '비밀 편지를 받고 싶은데 열쇠를 보내다 들키면 어떡해요? 그래서 자물쇠만 모두에게 나눠줘요! 잠그는 건 아무나 할 수 있지만, 여는 건 열쇠를 가진 스피키만 할 수 있어요.',
  idea: ['소수 두 개를 몰래 골라 곱해요. 곱은 알려줘도 돼요.', '공개 숫자 e로 거듭제곱해서 잠가요.', '비밀 숫자 d로 거듭제곱하면 원래대로 돌아와요.'],
  facts: [['안전한 이유', '큰 수를 소수로 쪼개기가 어려움'], ['진짜 크기', '617자리쯤 (2048비트)'], ['거듭제곱', '빠른 거듭제곱으로']],
  when: '인터넷 인증서와 전자 서명에 써요. 여기 숫자는 너무 작아서 진짜로 쓰면 안 돼요! 진짜는 숫자를 섞는 규칙(패딩)도 꼭 넣어요.',
  code: ['const n = p * q, phi = (p - 1) * (q - 1);', 'const e = coprimeWith(phi);          // 공개', 'const d = inverse(e, phi);           // 비밀: e*d % phi === 1', '', 'const locked = power(m, e) % n;      // 아무나 잠그기', 'const opened = power(locked, d) % n; // 스피키만 열기'],
  make(rand = Math.random) {
    const [p, q] = pickOne([[3, 11], [5, 11], [3, 17], [5, 13], [7, 11]], rand), n = p * q, phi = (p - 1) * (q - 1), gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    let e = 3; while (gcd(e, phi) !== 1) e++;
    let d = 2; while ((e * d) % phi !== 1 || d === e) d++;
    const pow = (b: number, x: number) => { let k = 1; for (let i = 0; i < x; i++) k = (k * b) % n; return k; }, msg = Array.from({ length: 4 }, () => between(2, 27, rand)), r = new Recorder<BoardView>({ rows: [], face: 'blank' }), v = r.view, locked: number[] = [], opened: number[] = [];
    const show = (stage: number, i = -1) => { v.rows = [
      { name: '스피키의 비밀', cells: [{ t: `p ${p}`, k: 'bad' }, { t: `q ${q}`, k: 'bad' }, ...(stage > 1 ? [{ t: `d ${d}`, k: 'bad' as Tone }] : [])] },
      { name: '모두에게 공개', cells: [{ t: `n ${n}`, k: 'good' }, ...(stage > 0 ? [{ t: `e ${e}`, k: 'good' as Tone }] : [])] },
      ...(stage > 2 ? [{ name: '보낼 숫자', cells: msg.map((t, x) => ({ t, k: (x === i && opened.length === 0 ? 'at' : '') as Tone })) }, { name: '잠근 숫자 (누가 봐도 괜찮아요)', cells: msg.map((_, x) => ({ t: locked[x] ?? '', k: (locked[x] === undefined ? 'dim' : 'c') as Tone })) }] : []),
      ...(stage > 3 ? [{ name: '스피키가 연 숫자', cells: msg.map((_, x) => ({ t: opened[x] ?? '', k: (opened[x] === undefined ? 'dim' : 'good') as Tone })) }] : [])]; };
    show(0);
    r.add('info', 0, `소수 ${p}과 ${q}을 몰래 골랐어요. 곱하면 ${n}! n은 알려줘도 되지만 p와 q는 절대 말하지 마세요!`);
    const guess = between(e, e + 2, rand);
    show(1);
    r.add('cmp', 1, `(p - 1) × (q - 1) = ${phi}이에요. 이 수와 1 말고는 같이 나눠지지 않는 수를 공개 숫자 e로 골라요.`, { q: `${guess}은 ${phi}과 1로만 같이 나눠지나요?`, yes: gcd(guess, phi) === 1 });
    show(2);
    r.add('set', 2, `e는 ${e}! 비밀 숫자 d는 ${d}이에요. ${e} × ${d} = ${e * d}이고, ${phi}으로 나누면 1이 남아요.`);
    msg.forEach((m, i) => { locked.push(pow(m, e)); show(3, i); r.add('swap', 4, `${m}을 ${e}번 곱하고 ${n}으로 나눈 나머지는 ${locked[i]}. 찰칵, 잠겼어요!`); });
    locked.forEach((c, i) => { opened.push(pow(c, d)); show(4, i); r.add('swap', 5, `${c}을 비밀 숫자로 ${d}번 곱하고 ${n}으로 나눈 나머지는... ${opened[i]}! 열렸어요.`); });
    v.given = msg; v.ans = [...opened]; v.face = 'laugh';
    r.add('done', 5, '보낸 숫자가 그대로 돌아왔어요! 중간에 훔쳐본 사람은 아무것도 몰라요.');
    return { steps: r.steps };
  },
};

const monte: Scene<PlotView> = {
  id: 'monte', name: '몬테카를로', face: 'drool', stage: 'plot', again: '다시 던지기', pace: 1.6, tagline: '눈 감고 던졌더니 원주율이',
  story: '네모난 판에 콩을 아무렇게나 마구 던져요. 원의 4분의 1 안에 들어간 콩의 비율에 4를 곱하면... 원주율이 나와요! 스피키는 생각을 안 했는데 답이 나왔어요.',
  idea: ['네모 안에 아무 데나 점을 찍어요.', '원점에서 거리가 1 이하인지 세요.', '비율에 4를 곱해요.'],
  facts: [['오차', '점 수의 제곱근에 반비례'], ['정확도 10배', '점이 100배 필요'], ['장점', '어떤 모양이든 됨']],
  when: '식으로 풀기 어려운 확률, 게임 밸런스, 빛 계산에 써요. 원주율만 구할 거면 훨씬 빠른 방법이 많아요.',
  code: ['let inside = 0;', 'for (let i = 1; i <= n; i++) {', '  const x = Math.random(), y = Math.random();', '  if (x * x + y * y <= 1) inside++;', '  guess = 4 * inside / i;', '}'],
  make(rand = Math.random) {
    const arc: Shape = { p: 'line', pts: Array.from({ length: 41 }, (_, i) => [6 + 88 * Math.cos((i / 40) * Math.PI / 2), 6 + 88 * Math.sin((i / 40) * Math.PI / 2)] as [number, number]) }, frame: Shape = { p: 'line', pts: [[6, 6], [94, 6], [94, 94], [6, 94], [6, 6]] }, r = new Recorder<PlotView>({ items: [frame, arc] }), v = r.view, pts: [number, number][] = [];
    let inside = 0;
    v.say = '아직 안 던졌어요';
    r.add('info', 0, '콩을 던질 준비 완료! 맞을 수 있으니 비켜주세요.');
    for (let k = 0; k < 34; k++) {
      const count = k < 10 ? 1 : 20;
      if (k < 10) r.add('read', 2, `${k + 1}번째 콩, 던질게요!`);
      for (let i = 0; i < count; i++) { const x = rand(), y = rand(), ok = x * x + y * y <= 1; if (ok) inside++; pts.push([x, y]); v.items.push({ p: 'dot', x: 6 + 88 * x, y: 6 + 88 * y, k: ok ? 'at' : 'b', r: k < 10 ? 1.6 : 0.95 }); }
      const guess = (4 * inside) / pts.length;
      v.say = `${pts.length}개 중 ${inside}개 → 원주율 짐작 ${guess.toFixed(4)}`;
      r.add('set', 4, k < 10 ? `${pts.length}개 던졌어요. 지금 짐작은 ${guess.toFixed(2)}이에요.${k < 4 ? ' 아직은 엉터리예요.' : ''}` : `콩 20개를 우수수! 짐작은 ${guess.toFixed(3)}이에요.`);
    }
    v.given = pts; v.ans = (4 * inside) / pts.length;
    r.add('done', 4, `${pts.length}개 던져서 ${v.ans.toFixed(3)}! 진짜 원주율 3.1416과 ${Math.abs(v.ans - Math.PI).toFixed(3)}만큼 달라요.`);
    return { steps: r.steps };
  },
};

const fft: Scene<BoardView> = {
  id: 'fft', name: '고속 푸리에 변환', face: 'shout', stage: 'board', again: '다른 울음소리', pace: 0, tagline: '흐엥 소리를 음표로 나눠요',
  story: '여러 스피키가 한꺼번에 울면 소리가 섞여요. 이 소리에서 "낮은 울음 조금, 높은 울음 많이"를 골라내는 게 푸리에 변환이에요. 짝수 번째와 홀수 번째로 나눠서 하면 훨씬 빨라요!',
  idea: ['짝수 번째끼리, 홀수 번째끼리 나눠 자리를 바꿔요.', '둘씩 묶어 더한 값과 뺀 값을 만들어요. (나비 모양)', '4개, 8개로 묶음을 두 배씩 키우며 반복해요.'],
  facts: [['시간', 'O(n log n)'], ['그냥 하면', 'O(n²)'], ['조건', '보통 개수를 2의 거듭제곱으로']],
  when: '음악 앱의 막대그래프, 사진 압축, 통신, 큰 수 곱셈에 써요. 없었으면 인터넷도 훨씬 느렸을 거예요.',
  code: ['a = bitReverse(a);                   // 짝수, 홀수로 나눈 순서', 'for (let len = 2; len <= n; len *= 2)', '  for (let s = 0; s < n; s += len)', '    for (let k = 0; k < len / 2; k++) {', '      const odd = mul(turn(k / len), a[s + k + len / 2]);', '      const even = a[s + k];', '      a[s + k] = add(even, odd);', '      a[s + k + len / 2] = sub(even, odd);', '    }'],
  make(rand = Math.random) {
    type C = [number, number];
    const n = 8, [f, g] = shuffle([1, 2, 3], rand), A = between(1, 3, rand), B = between(1, 3, rand), x = Array.from({ length: n }, (_, t) => A * Math.cos((2 * Math.PI * f * t) / n) + B * Math.cos((2 * Math.PI * g * t) / n)), r = new Recorder<BoardView>({ rows: [], face: 'shout', given: x }), v = r.view;
    const txt = ([a, b]: C) => (Math.abs(b) < 0.05 ? near(a, 1) : `${near(a, 1)}${b < 0 ? '-' : '+'}${near(Math.abs(b), 1)}i`);
    let a: C[] = x.map(t => [t, 0]);
    const show = (tone: (i: number) => Tone = () => '', label = '계산 중인 값') => { v.rows = [{ name: '들어온 소리 (시간 순서)', cells: x.map(t => ({ t: near(t, 1), k: 'b' as Tone })) }, { name: label, cells: a.map((c, i) => ({ t: txt(c), k: tone(i) })) }]; };
    show();
    r.add('info', 0, '울음소리를 8번 재서 적었어요. 어떤 높이의 울음이 섞였을까요?');
    a = [0, 4, 2, 6, 1, 5, 3, 7].map(i => a[i]);
    show(i => (i < 4 ? 'a' : 'c'));
    r.add('swap', 0, '짝수 번째는 앞쪽, 홀수 번째는 뒤쪽! 나눈 것도 또 나눠서 자리를 바꿨어요.');
    for (let len = 2; len <= n; len *= 2) {
      r.add('cmp', 1, `이제 ${len}개씩 한 묶음이에요.`, { q: '이번이 마지막 단계인가요?', yes: len === n });
      for (let s = 0; s < n; s += len) for (let k = 0; k < len / 2; k++) {
        const i = s + k, j = i + len / 2, w = (-2 * Math.PI * k) / len, [c, d] = a[j], odd: C = [c * Math.cos(w) - d * Math.sin(w), c * Math.sin(w) + d * Math.cos(w)], even = a[i];
        show(y => (y === i || y === j ? 'at' : y >= s && y < s + len ? 'from' : ''));
        r.add('read', 4, k ? `${j + 1}번째 값을 ${near((360 * k) / len)}도 돌려서 써요.` : `${i + 1}번째와 ${j + 1}번째가 짝이에요.`);
        a[i] = [even[0] + odd[0], even[1] + odd[1]];
        a[j] = [even[0] - odd[0], even[1] - odd[1]];
        show(y => (y === i || y === j ? 'good' : ''));
        r.add('swap', 7, `더한 값은 앞에, 뺀 값은 뒤에! ${txt(a[i])}, ${txt(a[j])}이에요.`);
      }
    }
    const mag = a.map(c => Math.hypot(...c));
    v.rows = [{ name: '들어온 소리 (시간 순서)', cells: x.map(t => ({ t: near(t, 1), k: 'b' as Tone })) }, { name: '울음의 높이마다 세기', cells: mag.map((m, i) => ({ t: near(m, 1), s: `${i}번`, k: (m > 0.1 ? 'good' : 'dim') as Tone })) }];
    v.ans = a.map(c => [...c]); v.face = 'laugh';
    r.add('done', 8, `찾았어요! ${Math.min(f, g)}번 높이와 ${Math.max(f, g)}번 높이의 울음이 섞여 있었어요. 뒤쪽 절반은 거울처럼 똑같이 나와요.`);
    return { steps: r.steps };
  },
};
export const MATHS: Scene[] = [euclid, sieve, monte, rsa, fft];

/* ───────── 기하 ───────── */
type P = [number, number];
const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const scatter = (n: number, rand: () => number, gap = 11): P[] => { const out: P[] = []; for (let t = 0; out.length < n; t++) { const p: P = [between(10, 90, rand), between(12, 88, rand)]; if (out.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > gap - t / 60)) out.push(p); } return out; };
const dots = (pts: P[], tone: (i: number) => Tone = () => '', face = true): Shape[] => pts.map(([x, y], i) => ({ p: 'dot', x, y, k: tone(i), ...(face ? { f: ({ at: 'stunned', from: 'dumb', good: 'laugh', bad: 'sob', dim: 'sigh' } as const)[tone(i) as 'at'] ?? 'calm' } : {}) }));

const hull: Scene<PlotView> = {
  id: 'hull', name: '볼록 껍질', face: 'worry', stage: 'plot', again: '새로 모이기', pace: 1, tagline: '울타리로 모두를 감싸요',
  story: '들판에 놀고 있는 스피키들을 울타리로 감싸려고 해요. 고무줄을 크게 벌렸다가 탁 놓은 모양이 제일 짧은 울타리예요. 바깥쪽 스피키만 울타리를 잡으면 돼요!',
  idea: ['왼쪽에 있는 순서로 줄 세워요.', '하나씩 이어가며 안쪽으로 꺾이는지 봐요.', '꺾이면 가운데 스피키를 빼요. 아래쪽을 하고, 위쪽도 똑같이 해요.'],
  facts: [['시간', 'O(n log n)'], ['이 방법의 이름', '모노톤 체인'], ['꺾임 확인', '외적의 부호']],
  when: '충돌 확인, 지도에서 영역 그리기, 가장 먼 두 점 찾기에 써요.',
  code: ['points.sort((a, b) => a.x - b.x || a.y - b.y);', 'const lower = [];', 'for (const p of points) {', '  while (lower.length > 1 && cross(lower.at(-2), lower.at(-1), p) <= 0)', '    lower.pop();              // 안쪽으로 꺾이면 빼기', '  lower.push(p);', '}', '// 위쪽도 거꾸로 돌며 똑같이 한 뒤 이어 붙이기'],
  make(rand = Math.random) {
    const pts = scatter(11, rand).sort((a, b) => a[0] - b[0] || a[1] - b[1]), r = new Recorder<PlotView>({ items: dots(pts), given: pts }), v = r.view, whole: P[] = [];
    r.add('info', 0, '왼쪽 스피키부터 차례로 울타리를 이어볼게요.');
    for (const up of [false, true]) {
      const line: P[] = [], list = up ? [...pts].reverse() : pts;
      const show = (p?: P, bad?: P) => { v.items = [...(whole.length ? [{ p: 'line', pts: [...whole], k: 'good' } as Shape] : []), { p: 'line', pts: p ? [...line, p] : [...line], k: 'at' }, ...dots(pts, i => (pts[i] === p ? 'at' : pts[i] === bad ? 'bad' : line.includes(pts[i]) || whole.includes(pts[i]) ? 'good' : ''))]; };
      r.add('read', up ? 7 : 1, up ? '아래쪽 끝! 이번엔 오른쪽에서 돌아오며 위쪽을 이어요.' : '먼저 아래쪽 울타리예요.');
      for (const p of list) {
        while (line.length > 1) {
          const bad = cross(line.at(-2)!, line.at(-1)!, p) <= 0;
          show(p);
          r.add('cmp', 3, '새 스피키까지 이어봤어요.', { q: '안쪽으로 꺾였나요?', yes: bad });
          if (!bad) break;
          const out = line.pop()!;
          show(p, out);
          r.add('swap', 4, '꺾였어요! 가운데 스피키는 울타리 안에서 놀면 돼요.');
        }
        line.push(p);
        show();
        r.add('set', 5, '울타리를 잡았어요. 놓지 마세요!');
      }
      whole.push(...line.slice(0, -1));
    }
    v.items = [{ p: 'line', pts: whole, close: true, k: 'good' }, ...dots(pts, i => (whole.includes(pts[i]) ? 'good' : ''))];
    v.ans = whole;
    r.add('done', 7, `울타리 완성! ${whole.length}마리가 잡고, 나머지는 안에서 놀아요.`);
    return { steps: r.steps };
  },
};

const crossing: Scene<PlotView> = {
  id: 'crossing', name: '선분 교차', face: 'shock', stage: 'plot', again: '다른 길', pace: 0, tagline: '이대로 가면 쿵 부딪혀요!',
  story: '두 스피키가 각자 곧은 길을 걸어요. 길이 만날까요? 눈으로 보면 쉬운데 컴퓨터는 숫자밖에 몰라요. 그래서 "왼쪽으로 돌아요, 오른쪽으로 돌아요?"만 네 번 물어봐요.',
  idea: ['첫째 길에서 볼 때 둘째 길의 두 끝이 서로 반대쪽인지 봐요.', '둘째 길에서 볼 때 첫째 길의 두 끝도 반대쪽인지 봐요.', '둘 다 맞으면 만나요!'],
  facts: [['시간', 'O(1)'], ['필요한 것', '외적 네 번'], ['조심할 것', '끝이 딱 닿거나 한 줄로 겹칠 때']],
  when: '게임에서 벽을 넘는지, 지도에서 길이 만나는지 볼 때 써요. 0이 나오면 닿은 거라 따로 살펴봐야 해요.',
  code: ['const side = (a, b, p) => Math.sign(cross(a, b, p));', 'const one = side(a, b, c) !== side(a, b, d);', 'const two = side(c, d, a) !== side(c, d, b);', 'return one && two;'],
  make(rand = Math.random) {
    let q = scatter(4, rand, 25);
    while (q.some((p, i) => q.some((o, j) => q.some((s, k) => i < j && j < k && Math.abs(cross(p, o, s)) < 60)))) q = scatter(4, rand, 25);
    const [a, b, c, d] = q, r = new Recorder<PlotView>({ items: [], given: q }), v = r.view;
    const show = (line: [P, P] | null = null, hot: P[] = []) => { v.items = [...(line ? [{ p: 'line', k: 'from', pts: [line[0], line[1]].map((p, i) => [p[0] + (p[0] - line[1 - i][0]) * 3, p[1] + (p[1] - line[1 - i][1]) * 3] as P) } as Shape] : []), { p: 'line', pts: [a, b], k: 'a', wide: 1.6 }, { p: 'line', pts: [c, d], k: 'b', wide: 1.6 }, ...q.map(([x, y], i): Shape => ({ p: 'dot', x, y, t: '가나다라'[i], f: hot.includes(q[i]) ? 'stunned' : 'calm' }))]; };
    show();
    r.add('info', 0, '가에서 나로 가는 길, 다에서 라로 가는 길이 있어요.');
    const ask = (p: P, o: P, s: P, t: P, line: number, n: string) => {
      const x = cross(p, o, s) > 0, y = cross(p, o, t) > 0;
      show([p, o], [s, t]);
      r.add('cmp', line, `${n} 길을 쭉 늘려봤어요. 한쪽 끝은 ${x ? '왼쪽' : '오른쪽'}이에요.`, { q: '다른 쪽 끝은 반대편에 있나요?', yes: x !== y });
      r.add('set', line, x !== y ? '서로 반대편이에요! 만날 수도 있어요.' : '둘 다 같은 편이에요. 그럼 절대 못 만나요.');
      return x !== y;
    };
    const one = ask(a, b, c, d, 1, '첫째'), two = ask(c, d, a, b, 2, '둘째');
    show(null, one && two ? q : []);
    v.ans = one && two;
    r.add('done', 3, v.ans ? '둘 다 반대편! 길이 만나요. 부딪히지 마세요!' : '하나라도 아니면 안 만나요. 안심하고 걸으세요!');
    return { steps: r.steps };
  },
};

const closest: Scene<PlotView> = {
  id: 'closest', name: '가장 가까운 두 점', face: 'moved', stage: 'plot', again: '새로 모이기', pace: 0.6, tagline: '제일 친한 둘을 찾아요',
  story: '붙어 있는 스피키 둘을 찾아요. 전부 재보면 너무 많아서, 반으로 나눠 각자 찾아요. 조심하세요! 왼쪽과 오른쪽에 한 마리씩 있는 짝을 빼먹으면 안 돼요.',
  idea: ['왼쪽 절반과 오른쪽 절반에서 각자 가장 가까운 둘을 찾아요.', '더 짧은 거리를 d라고 해요.', '가운데 선에서 d보다 가까운 스피키끼리만 더 재봐요.'],
  facts: [['시간', 'O(n log n)까지 가능'], ['모든 짝을 재면', 'O(n²)'], ['생각의 틀', '나눠서 풀고 합치기']],
  when: '겹친 별 찾기, 비행기끼리 너무 가까운지 보기, 비슷한 자료 찾기에 써요. 여기 코드는 띠 안을 매번 정렬해서 O(n log² n)이에요.',
  code: ['function closest(p) {                  // x 순서로 정렬됨', '  if (p.length <= 3) return allPairs(p);', '  const mid = p.length >> 1, x = p[mid].x;', '  let best = min(closest(p.slice(0, mid)), closest(p.slice(mid)));', '  const strip = p.filter(q => Math.abs(q.x - x) < best.d);', '  strip.sort((a, b) => a.y - b.y);', '  for (const [a, b] of closeInY(strip, best))', '    best = min(best, pair(a, b));', '  return best;', '}'],
  make(rand = Math.random) {
    const pts = scatter(12, rand, 9).sort((a, b) => a[0] - b[0] || a[1] - b[1]), r = new Recorder<PlotView>({ items: dots(pts), given: pts }), v = r.view;
    type Best = { d: number; a: P; b: P };
    const D = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const show = (part: P[], best: Best | null, pair?: [P, P], strip?: [number, number]) => { v.items = [...(strip ? [{ p: 'line', close: true, k: 'from', pts: [[strip[0] - strip[1], 0], [strip[0] + strip[1], 0], [strip[0] + strip[1], 100], [strip[0] - strip[1], 100]] } as Shape] : []), ...(best ? [{ p: 'line', pts: [best.a, best.b], k: 'good', wide: 2 } as Shape] : []), ...(pair ? [{ p: 'line', pts: pair, k: 'at' } as Shape] : []), ...dots(pts, i => (!part.includes(pts[i]) ? 'dim' : best && (best.a === pts[i] || best.b === pts[i]) ? 'good' : ''))]; };
    const go = (p: P[]): Best => {
      let best: Best | null = null;
      const test = (a: P, b: P, line: number) => { const d = D(a, b), less = !best || d < best.d, old = best; show(p, old, [a, b]); r.add('cmp', line, `이 둘의 거리는 ${near(d, 1)}이에요.${old ? ` 기록은 ${near(old.d, 1)}.` : ''}`, old ? { q: '더 가까운가요?', yes: less } : undefined); if (less) best = { d, a, b }; };
      if (p.length <= 3) { show(p, null); r.add('read', 1, `${p.length}마리밖에 없으니 그냥 다 재봐요.`); for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) test(p[i], p[j], 1); return best!; }
      const mid = p.length >> 1, x = p[mid][0], left = new Set(p.slice(0, mid));
      show(p, null, undefined, [x, 0.3]);
      r.add('read', 2, `${p.length}마리를 가운데 선에서 반으로 나눠요.`);
      const L = go(p.slice(0, mid)), R = go(p.slice(mid));
      best = L.d < R.d ? L : R;
      const strip = p.filter(q => Math.abs(q[0] - x) < best!.d).sort((a, b) => a[1] - b[1]);
      show(p, best, undefined, [x, best.d]);
      r.add('set', 4, `양쪽을 합쳐요. 기록은 ${near(best.d, 1)}! 선을 넘나드는 짝은 노란 띠 안에만 있을 수 있어요.`);
      for (let i = 0; i < strip.length; i++) for (let j = i + 1; j < strip.length && strip[j][1] - strip[i][1] < (best as Best).d; j++) if (left.has(strip[i]) !== left.has(strip[j])) test(strip[i], strip[j], 7);
      return best;
    };
    const best = go(pts);
    show(pts, best);
    v.ans = best.d;
    r.add('done', 8, `찾았어요! 거리 ${near(best.d, 1)}, 제일 가까운 둘이에요. 사이좋게 지내세요!`);
    return { steps: r.steps };
  },
};

const voronoi: Scene<GridView> = {
  id: 'voronoi', name: '보로노이', face: 'shout', stage: 'grid', again: '새 동네', pace: 0.6, tagline: '여기부터 여기까지 다 내 땅!',
  story: '스피키들이 땅을 나눠요. 규칙은 간단해요. 나한테 제일 가까운 칸은 내 땅! 새 스피키가 이사 오면 가까운 칸을 가져가요. 울지 마세요, 공평한 거예요.',
  idea: ['칸마다 가장 가까운 스피키를 찾아요.', '새 스피키가 오면, 지금 주인보다 가까운 칸만 바뀌어요.', '모두 이사 오면 지도가 완성돼요.'],
  facts: [['이 방법', 'O(칸 수 × 스피키 수)'], ['빠른 방법', 'O(n log n) (포춘 알고리즘)'], ['경계선', '두 스피키까지 거리가 같은 곳']],
  when: '가까운 병원이나 매장의 구역 나누기, 게임 지도 만들기, 기린 무늬 그리기에 써요.',
  code: ['for (const s of speakis)              // 한 마리씩 이사', '  for (const c of cells) {', '    const d = distance(c, s);', '    if (d < best[c]) {', '      best[c] = d; owner[c] = s;', '    }', '  }'],
  make(rand = Math.random) {
    const w = 16, seeds: number[] = [], owner: number[] = Array(w * w).fill(-1), best: number[] = Array(w * w).fill(Infinity), d2 = (a: number, b: number) => ((a % w) - (b % w)) ** 2 + ((a >> 4) - (b >> 4)) ** 2, r = new Recorder<GridView>({ w, cells: [] }), v = r.view, faces = ['happy', 'content', 'proud', 'cold', 'delight', 'annoyed'] as const;
    while (seeds.length < 6) { const s = between(0, 255, rand); if (seeds.every(x => d2(x, s) > 12)) seeds.push(s); }
    const show = (fresh: number[] = []) => { v.cells = owner.map((o, i) => ({ t: '', k: fresh.includes(i) ? 'at' : o < 0 ? '' : TONES[o], f: seeds.indexOf(i) >= 0 && owner.includes(seeds.indexOf(i)) ? faces[seeds.indexOf(i)] : undefined })); };
    show();
    v.say = '빈 땅';
    r.add('info', 0, '아직 주인이 없는 땅이에요. 스피키 6마리가 이사 올 거예요!');
    seeds.forEach((s, n) => {
      const spot = between(0, 255, rand);
      const take = owner.flatMap((_, i) => (d2(i, s) < best[i] ? [i] : []));
      if (n) r.add('cmp', 3, `${n + 1}번 스피키가 ${(s >> 4) + 1}째 줄 ${(s % w) + 1}째 칸에 이사 와요. ${(spot >> 4) + 1}째 줄 ${(spot % w) + 1}째 칸을 볼까요?`, { q: '그 칸의 주인이 바뀔까요?', yes: take.includes(spot) });
      take.forEach(i => { best[i] = d2(i, s); owner[i] = n; });
      show(take);
      v.say = `${n + 1}번 스피키의 땅 ${take.length}칸`;
      r.add('swap', 4, n ? `더 가까운 ${take.length}칸이 ${n + 1}번 스피키의 땅이 됐어요!` : '첫 스피키라서 전부 자기 땅이에요. 부자예요!');
      show();
      r.add('set', 6, '땅 색을 칠했어요. 넘어오지 마세요!');
    });
    v.given = seeds; v.ans = owner; v.say = seeds.map((_, n) => `${n + 1}번 ${owner.filter(o => o === n).length}칸`).join(', ');
    r.add('done', 6, '땅을 다 나눴어요. 각자 제일 가까운 땅만 가졌어요!');
    return { steps: r.steps };
  },
};
export const GEOMETRY: Scene[] = [hull, crossing, closest, voronoi];

/* ───────── 게임 AI ───────── */
const gameTree = (prune: boolean) => (rand: () => number = Math.random) => {
  const leaf = Array.from({ length: 8 }, () => between(1, 9, rand)), val: (number | null)[] = Array(15).fill(null), r = new Recorder<GraphView>({ nodes: [], edges: [], given: leaf, say: '아직 몰라요' }), v = r.view, cut = new Set<number>();
  const show = (at = -1, bounds = '') => { v.nodes = Array.from({ length: 15 }, (_, i) => { const d = Math.floor(Math.log2(i + 1)), w = 600 / 2 ** d; return { x: (i + 1 - 2 ** d + 0.5) * w, y: 60 + d * 140, t: i > 6 ? leaf[i - 7] : val[i] ?? '?', s: i > 6 ? '' : d % 2 ? '친구' : '스피키', k: cut.has(i) ? 'dim' : i === at ? 'at' : i > 6 ? 'c' : val[i] !== null ? 'good' : '', small: i > 6, f: d % 2 ? 'evil' as const : 'proud' as const }; }); v.edges = Array.from({ length: 14 }, (_, i) => ({ a: i >> 1, b: i + 1, k: cut.has(i + 1) ? 'dim' : '' as Tone })); if (bounds) v.say = bounds; };
  let looked = 0;
  show();
  r.add('info', 0, '맨 아래 숫자는 게임이 끝났을 때 스피키가 받는 간식이에요. 스피키는 많이, 심술쟁이 친구는 적게 만들고 싶어 해요.');
  const go = (i: number, a: number, b: number): number => {
    if (i > 6) { looked++; show(i); r.add('read', 1, `여기까지 오면 간식 ${leaf[i - 7]}개예요.`); return leaf[i - 7]; }
    const mine = Math.floor(Math.log2(i + 1)) % 2 === 0;
    let best = mine ? -Infinity : Infinity;
    const range = () => (prune ? `스피키 최소 ${a === -Infinity ? '?' : a}개, 친구 최대 ${b === Infinity ? '?' : b}개` : `확인한 결말 ${looked}개`);
    for (const c of [2 * i + 1, 2 * i + 2]) {
      show(i, range());
      r.add('info', mine ? 4 : prune ? 11 : 8, mine ? '스피키 차례예요. 이 길로 가면 어떻게 될까요?' : '친구 차례예요. 친구는 스피키가 싫어할 길을 골라요!');
      const x = go(c, a, b), better = mine ? x > best : x < best;
      show(i, range());
      r.add('cmp', mine ? 4 : prune ? 11 : 8, `이 길의 결말은 ${x}개예요.${Number.isFinite(best) ? ` 지금까지는 ${best}개.` : ''}`, Number.isFinite(best) ? { q: mine ? '스피키가 이 길로 바꿀까요?' : '친구가 이 길로 바꿀까요?', yes: better } : undefined);
      if (better) best = x;
      val[i] = best;
      if (prune) {
        if (mine) a = Math.max(a, best); else b = Math.min(b, best);
        if (a >= b && c === 2 * i + 1) { const drop = (y: number) => { if (y < 15) { cut.add(y); drop(2 * y + 1); drop(2 * y + 2); } }; drop(c + 1); show(i, range()); r.add('swap', mine ? 6 : 13, mine ? '친구는 이미 더 나은 길을 알아서 여기로 안 와요. 나머지는 안 봐도 돼요, 싹둑!' : '스피키는 이미 더 나은 길을 알아요. 여기로 안 올 거니까 나머지는 안 봐도 돼요, 싹둑!'); break; }
      }
    }
    show(i, range());
    r.add('set', mine ? prune ? 8 : 5 : prune ? 15 : 9, `${mine ? '스피키' : '친구'}의 선택은 ${best}개짜리 길이에요.`);
    return best;
  };
  const ans = go(0, -Infinity, Infinity);
  v.ans = { ans, looked };
  v.say = `간식 ${ans}개, 확인한 결말 ${looked}개`;
  r.add('done', prune ? 8 : 5, prune ? `둘 다 최선을 다하면 ${ans}개! 결말 8개 중 ${looked}개만 보고 알아냈어요.` : `둘 다 최선을 다하면 간식 ${ans}개예요. 친구가 심술을 부려도 이만큼은 받아요!`);
  return { steps: r.steps };
};
const minimax: Scene<GraphView> = {
  id: 'minimax', name: '미니맥스', face: 'evil', stage: 'graph', again: '새 게임', pace: 1, tagline: '친구는 분명 심술을 부릴 거예요',
  story: '번갈아 하는 게임에서 이기려면, 내가 이렇게 하면 친구가 저렇게 하겠지, 하고 끝까지 상상해야 해요. 스피키는 제일 좋은 길을, 친구는 스피키에게 제일 나쁜 길을 고른다고 믿어요.',
  idea: ['게임의 끝까지 가능한 길을 나무로 그려요.', '내 차례에서는 가장 큰 값을 골라요.', '상대 차례에서는 가장 작은 값을 골라요.'],
  facts: [['시간', 'O(선택지 수의 깊이 제곱)'], ['결과', '상대도 완벽할 때의 최선'], ['긴 게임에서는', '중간에 끊고 점수를 짐작']],
  when: '틱택토처럼 짧은 게임은 완벽하게 둘 수 있어요. 오락실의 오목도 이 생각으로 움직여요!',
  code: ['function best(node, mine) {', '  if (node.isEnd) return node.score;', '  if (mine) {', '    let top = -Infinity;', '    for (const n of node.next) top = Math.max(top, best(n, false));', '    return top;', '  }', '  let low = Infinity;', '  for (const n of node.next) low = Math.min(low, best(n, true));', '  return low;', '}'],
  make: gameTree(false),
};
const alphabeta: Scene<GraphView> = {
  id: 'alphabeta', name: '알파베타 가지치기', face: 'proud', stage: 'graph', again: '새 게임', pace: 1, tagline: '볼 필요 없는 건 싹둑!',
  story: '미니맥스는 모든 결말을 다 봐요. 그런데 "이 길은 이미 저 길보다 나빠"를 알았다면 끝까지 볼 필요가 없어요. 답은 똑같은데 일은 훨씬 적어요. 스피키는 천재예요!',
  idea: ['알파: 스피키가 이미 확보한 최소 점수.', '베타: 친구가 이미 확보한 최대 점수.', '알파가 베타 이상이면 남은 가지는 볼 필요가 없어요.'],
  facts: [['답', '미니맥스와 항상 똑같음'], ['순서가 좋으면', '두 배 깊이까지 봄'], ['순서가 나쁘면', '미니맥스와 똑같음']],
  when: '체스와 오목 프로그램의 기본이에요. 좋아 보이는 수부터 먼저 보면 더 많이 자를 수 있어요.',
  code: ['function best(node, mine, alpha, beta) {', '  if (node.isEnd) return node.score;', '  if (mine) {', '    for (const n of node.next) {', '      alpha = Math.max(alpha, best(n, false, alpha, beta));', '      // 친구가 이 자리로 안 보내줌', '      if (alpha >= beta) break;', '    }', '    return alpha;', '  }', '  for (const n of node.next) {', '    beta = Math.min(beta, best(n, true, alpha, beta));', '    // 스피키가 이 자리로 안 옴', '    if (alpha >= beta) break;', '  }', '  return beta;', '}'],
  make: gameTree(true),
};

const mcts: Scene<GraphView> = {
  id: 'mcts', name: '몬테카를로 트리 탐색', face: 'drool', stage: 'graph', again: '새 게임', pace: 1.4, tagline: '일단 막 둬보고 많이 이긴 쪽으로',
  story: '간식을 번갈아 1개에서 3개씩 가져가요. 마지막 간식을 가져가면 이겨요! 끝까지 다 상상하기 힘들면, 그냥 아무렇게나 끝까지 놀아봐요. 많이 이긴 길을 더 자주 가보면 답이 보여요.',
  idea: ['승률이 높거나 덜 가본 길을 따라 내려가요.', '새 자리를 하나 만들고, 끝까지 아무렇게나 둬봐요.', '이겼는지 졌는지를 지나온 길에 모두 적어요.'],
  facts: [['고르는 식', '승률 + c × √(ln 전체 ÷ 방문)'], ['언제든', '멈추고 답할 수 있음'], ['유명한 예', '알파고']],
  when: '바둑처럼 길이 너무 많고 점수를 짐작하기 어려운 게임에 좋아요. 알파고는 "아무렇게나" 대신 신경망의 감을 썼어요.',
  code: ['for (let t = 0; t < 400; t++) {', '  let node = root;', '  while (node.isFull) node = pickByUCB(node.next); // 내려가기', '  node = node.addChild();                      // 새 자리', '  let winner = playRandomly(node);              // 막 둬보기', '  for (; node; node = node.parent) {', '    node.visits++;', '    if (winner === node.mover) node.wins++;', '  }', '}', 'return mostVisited(root.next);'],
  make(rand = Math.random) {
    const start = pickOne([5, 6, 7], rand); // 4의 배수면 무조건 지는 자리라 뺀다
    interface T { left: number; by: 0 | 1; up: number; kids: number[]; wins: number; seen: number; take: number }
    const N: T[] = [{ left: start, by: 1, up: -1, kids: [], wins: 0, seen: 0, take: 0 }], r = new Recorder<GraphView>({ nodes: [], edges: [], given: start }), v = r.view;
    const show = (hot: number[] = [], k: Tone = 'at') => {
      const kids = N[0].kids, ids = [0, ...kids, ...kids.flatMap(c => N[c].kids)], pos = new Map<number, { x: number; y: number }>([[0, { x: 300, y: 65 }]]);
      kids.forEach((c, i) => { const x = ((i + 0.5) * 600) / 3; pos.set(c, { x, y: 245 }); N[c].kids.forEach((g, j) => pos.set(g, { x: x + (j - 1) * 64, y: 440 })); });
      v.nodes = ids.map(i => ({ ...pos.get(i)!, t: i ? `${N[i].take}개` : `${start}개`, s: N[i].seen ? `${N[i].wins}/${N[i].seen}` : '', k: hot.includes(i) ? k : '', small: pos.get(i)!.y > 400, f: N[i].by ? 'evil' as const : 'proud' as const }));
      v.edges = ids.slice(1).map(i => ({ a: ids.indexOf(N[i].up), b: ids.indexOf(i), k: hot.includes(i) ? k : '' as Tone }));
    };
    const once = (tell: boolean) => {
      let i = 0;
      const full = (x: number) => N[x].kids.length === Math.min(3, N[x].left);
      while (N[i].left && full(i)) { const up = Math.log(N[i].seen); i = N[i].kids.reduce((a, b) => { const u = (c: number) => N[c].wins / N[c].seen + 1.2 * Math.sqrt(up / N[c].seen); return u(b) > u(a) ? b : a; }); }
      const path = (x: number): number[] => (x < 0 ? [] : [...path(N[x].up), x]);
      if (tell) { show(path(i)); r.add('read', 2, i ? '승률도 좋고 덜 가본 길을 골라 내려왔어요.' : '아직 안 가본 길이 있으니 시작 자리에서 멈춰요.'); }
      if (N[i].left) { const take = N[i].kids.length + 1; N.push({ left: N[i].left - take, by: N[i].by ? 0 : 1, up: i, kids: [], wins: 0, seen: 0, take }); N[i].kids.push(N.length - 1); i = N.length - 1; }
      let left = N[i].left, by = N[i].by;
      while (left) { left -= between(1, Math.min(3, left), rand); by = by ? 0 : 1; }
      if (tell) { show(path(i), 'from'); r.add('swap', 4, `${N[i].left ? `${N[i].left}개 남은 데서부터 아무렇게나 둬봤어요.` : '간식이 다 떨어졌어요.'} 이번엔 ${by ? '친구가' : '스피키가'} 이겼어요!`); }
      for (let x = i; x >= 0; x = N[x].up) { N[x].seen++; if (N[x].by === by) N[x].wins++; }
      v.say = `놀아본 횟수 ${N[0].seen}번`;
      if (tell) { show(path(i), 'good'); r.add('set', 7, '지나온 자리마다 결과를 적었어요. 숫자는 "그 수를 둔 쪽이 이긴 횟수 / 가본 횟수"예요.'); }
    };
    v.say = '놀아본 횟수 0번';
    show();
    r.add('info', 0, `간식이 ${start}개 있어요. 스피키가 먼저예요. 몇 개를 가져가야 할까요?`);
    for (let k = 0; k < 8; k++) once(true);
    for (let k = 0; k < 14; k++) { for (let j = 0; j < 28; j++) once(false); const top = N[0].kids.reduce((a, b) => (N[b].seen > N[a].seen ? b : a)); show([top], 'good'); r.add('set', 6, `28번 더 후다닥 놀아봤어요. 지금은 ${N[top].take}개 가져가는 길을 제일 많이 가봤어요.`); }
    const top = N[0].kids.reduce((a, b) => (N[b].seen > N[a].seen ? b : a));
    v.ans = N[top].take;
    r.add('done', 10, `${N[top].take}개를 가져갈래요! 그러면 ${start - N[top].take}개가 남아요. 4개를 남기면 친구가 뭘 해도 이길 수 있거든요.`);
    if (N[top].take !== start % 4) r.steps.at(-1)!.note = `${N[top].take}개를 가져갈래요! 막 둬본 결과라 가끔은 틀려요. 더 많이 놀아보면 점점 정확해져요.`;
    return { steps: r.steps };
  },
};
export const GAMES_AI: Scene[] = [minimax, alphabeta, mcts];

/* ───────── 신경망관 추가 ───────── */
const conv: Scene<GridView> = {
  id: 'conv', name: '합성곱', face: 'stunned', stage: 'grid', again: '다른 그림', pace: 1.6, tagline: '작은 돋보기로 쓱 훑어요',
  story: '그림을 한꺼번에 보면 어지러워요. 3칸짜리 작은 돋보기를 대고 한 칸씩 옮겨가며 봐요. 이 돋보기는 "왼쪽은 어둡고 오른쪽은 밝은 곳"을 찾아요. 그러면 볼따구의 테두리가 보여요!',
  idea: ['돋보기(필터)를 그림 위에 겹쳐요.', '겹친 숫자끼리 곱해서 모두 더해요.', '한 칸 옮겨서 똑같이 해요.'],
  facts: [['배우는 값', '돋보기 숫자 9개뿐'], ['장점', '어디에 있든 똑같이 찾아냄'], ['진짜 신경망에서는', '돋보기 숫자를 스스로 배움']],
  when: '사진 속 물건 찾기, 얼굴 인식의 기본이에요. 층을 쌓으면 테두리에서 눈으로, 눈에서 얼굴로 점점 큰 걸 알아봐요.',
  code: ['const filter = [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]];', 'for (let y = 0; y + 3 <= h; y++)', '  for (let x = 0; x + 3 <= w; x++) {', '    let sum = 0;', '    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++)', '      sum += img[y + j][x + i] * filter[j][i];', '    out[y][x] = sum;', '  }'],
  make(rand = Math.random) {
    const pic = pickOne(['0110011011111111111111111111111101111110001111000001100000000000', '0011110001111110110110111111111110111101110000110111111000111100', '0000000000111100011111100111111001111110011111100011110000000000'], rand), img = [...pic].map(Number), out: (number | null)[] = Array(36).fill(null), W = 15, r = new Recorder<GridView>({ w: W, cells: [], given: img }), v = r.view;
    const show = (x = -9, y = -9) => { v.cells = Array.from({ length: W * 8 }, (_, c) => { const cx = c % W, cy = Math.floor(c / W), ox = cx - 9, oy = cy - 1; if (cx < 8) { const on = img[cy * 8 + cx], here = cx >= x && cx < x + 3 && cy >= y && cy < y + 3; return { t: on, k: (here ? (on ? 'at' : 'from') : on ? 'a' : '') as Tone }; } if (ox >= 0 && ox < 6 && oy >= 0 && oy < 6) { const o = out[oy * 6 + ox]; return { t: o ?? '', k: (ox === x && oy === y ? 'at' : o === null ? '' : o > 0 ? 'good' : o < 0 ? 'b' : '') as Tone }; } return { t: '', k: 'dim' as Tone }; }); };
    show();
    v.say = '왼쪽은 그림, 오른쪽은 돋보기로 본 결과';
    r.add('info', 0, '돋보기의 왼쪽 줄은 -1, 가운데는 0, 오른쪽 줄은 1이에요.');
    for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
      const col = (i: number) => [0, 1, 2].reduce((s, j) => s + img[(y + j) * 8 + x + i], 0), L = col(0), R = col(2);
      show(x, y);
      v.say = `오른쪽 줄 ${R} - 왼쪽 줄 ${L} = ${R - L}`;
      if (y < 2) r.add('cmp', 5, `돋보기를 ${y + 1}째 줄 ${x + 1}째 칸에 댔어요.`, { q: '오른쪽 줄이 더 밝은가요?', yes: R > L });
      out[y * 6 + x] = R - L;
      show(x, y);
      r.add('set', 6, R > L ? `${R - L}! 여기서 밝아지기 시작해요. 왼쪽 테두리예요.` : R < L ? `${R - L}! 여기서 어두워져요. 오른쪽 테두리예요.` : '0이에요. 왼쪽이랑 오른쪽이 똑같아서 테두리가 아니에요.');
    }
    show();
    v.ans = out; v.say = '초록은 왼쪽 테두리, 파랑은 오른쪽 테두리';
    r.add('done', 7, '그림을 다 훑었어요. 숫자 9개로 테두리만 쏙 골라냈어요!');
    return { steps: r.steps };
  },
};

const clusters = (rand: () => number, k: number, each: number): P[] => scatter(k, rand, 38).flatMap(([x, y]) => Array.from({ length: each }, (): P => [Math.max(6, Math.min(94, x + (rand() + rand() - 1) * 17)), Math.max(8, Math.min(92, y + (rand() + rand() - 1) * 17))]));
const kmeans: Scene<PlotView> = {
  id: 'kmeans', name: 'k-평균', face: 'content', stage: 'plot', again: '새 들판', pace: 0, tagline: '가까운 대장 옆으로 모이세요!',
  story: '아무도 "너는 무슨 편이야"라고 알려주지 않았는데 무리를 나눠야 해요. 대장 스피키 셋을 아무 데나 세우고, 다들 가까운 대장에게 가요. 대장은 자기 무리의 한가운데로 옮겨요. 이걸 반복해요!',
  idea: ['대장 k마리를 아무 데나 세워요.', '점마다 가장 가까운 대장의 편이 돼요.', '대장은 자기 편의 평균 자리로 가요. 안 움직일 때까지 반복해요.'],
  facts: [['한 바퀴', 'O(n × k)'], ['정답 표시', '필요 없음 (비지도 학습)'], ['조심할 것', '시작 자리에 따라 결과가 달라짐']],
  when: '손님 나누기, 사진의 색 줄이기, 비슷한 글 모으기에 써요. 무리가 둥글지 않으면 잘 못 나눠요.',
  code: ['let centers = pickRandom(points, k);', 'while (true) {', '  for (const p of points)', '    p.team = nearest(centers, p);', '  const next = centers.map((c, i) => average(team(i)) ?? c);', '  if (same(centers, next)) break;', '  centers = next;', '}'],
  make(rand = Math.random) {
    const k = 3, pts = clusters(rand, k, 12), r = new Recorder<PlotView>({ items: [], given: pts }), v = r.view;
    let c = shuffle(pts, rand).slice(0, k), team: number[] = pts.map(() => -1);
    const near2 = (p: P) => c.reduce((b, q, i) => ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < (c[b][0] - p[0]) ** 2 + (c[b][1] - p[1]) ** 2 ? i : b), 0);
    const show = (lines = false) => { v.items = [...(lines ? pts.map((p, i): Shape => ({ p: 'line', pts: [p, c[team[i]]], k: TONES[team[i]], wide: 0.4 })) : []), ...pts.map((p, i): Shape => ({ p: 'dot', x: p[0], y: p[1], k: team[i] < 0 ? '' : TONES[team[i]] })), ...c.map((q, i): Shape => ({ p: 'dot', x: q[0], y: q[1], f: (['happy', 'content', 'proud'] as const)[i], t: `${i + 1}번 대장` }))]; };
    show();
    r.add('info', 0, '점들은 무리가 있는 것 같은데 아무도 안 알려줘요. 대장 셋을 아무 데나 세웠어요!');
    for (let lap = 1; lap < 25; lap++) {
      const was = team;
      team = pts.map(near2);
      const moved = team.filter((t, i) => t !== was[i]).length;
      show(true);
      v.say = `${lap}바퀴째, 편을 바꾼 점 ${moved}개`;
      r.add('swap', 3, `모두 제일 가까운 대장에게 갔어요. ${lap > 1 ? `${moved}개가 편을 바꿨어요.` : ''}`);
      const next = c.map((q, i): P => { const m = pts.filter((_, j) => team[j] === i); return m.length ? [m.reduce((s, p) => s + p[0], 0) / m.length, m.reduce((s, p) => s + p[1], 0) / m.length] : q; }), stay = next.every((q, i) => Math.hypot(q[0] - c[i][0], q[1] - c[i][1]) < 1e-9);
      r.add('cmp', 5, '대장이 자기 무리의 한가운데를 계산했어요.', { q: '대장이 또 움직여야 할까요?', yes: !stay });
      if (stay) break;
      c = next;
      show(true);
      r.add('set', 6, '대장들이 한가운데로 종종종 옮겨갔어요.');
    }
    show();
    v.ans = { c, team };
    r.add('done', 7, '이제 아무도 안 움직여요. 스피키가 알아서 세 무리로 나눴어요!');
    return { steps: r.steps };
  },
};

const knn: Scene<PlotView> = {
  id: 'knn', name: 'k-최근접 이웃', face: 'plead', stage: 'plot', again: '새 손님', pace: 0.8, tagline: '이웃을 보면 알아요',
  story: '새로 온 스피키가 단것파인지 짠것파인지 궁금해요. 물어보기 부끄러우니까 가까운 이웃 다섯 마리를 봐요. 단것파가 더 많으면 단것파겠죠! 공부는 하나도 안 했어요.',
  idea: ['모든 이웃까지의 거리를 재요.', '가까운 순서로 k마리를 골라요.', '많은 쪽으로 정해요.'],
  facts: [['배우는 시간', '0. 그냥 외워둠'], ['물어볼 때', 'O(n)'], ['k가 너무 작으면', '이상한 이웃 하나에 휘둘림']],
  when: '비슷한 상품 추천이나 간단한 분류에 써요. 자료가 많아지면 물어볼 때마다 느려지니까 특별한 자료구조를 같이 써요.',
  code: ['const near = points', '  .map(p => ({ ...p, d: distance(p, guest) }))', '  .sort((a, b) => a.d - b.d)', '  .slice(0, k);', 'return mostCommon(near.map(p => p.taste));'],
  make(rand = Math.random) {
    const k = 5, A = clusters(rand, 2, 10), pts = A.map((p, i) => ({ p, taste: rand() < 0.1 ? 1 - Math.floor(i / 10) : Math.floor(i / 10) })), g: P = [between(20, 80, rand), between(20, 80, rand)], ord = pts.map((x, i) => ({ i, d: Math.hypot(x.p[0] - g[0], x.p[1] - g[1]) })).sort((a, b) => a.d - b.d), r = new Recorder<PlotView>({ items: [], given: { pts, g, k } }), v = r.view, vote = [0, 0];
    const show = (n: number, f: 'plead' | 'laugh' = 'plead') => { v.items = [...(n ? [{ p: 'ring', x: g[0], y: g[1], r: ord[n - 1].d * 0.96 + 1.5, k: 'at' } as Shape] : []), ...ord.slice(0, n).map((o): Shape => ({ p: 'line', pts: [g, pts[o.i].p], k: 'from' })), ...pts.map((x): Shape => ({ p: 'dot', x: x.p[0], y: x.p[1], k: x.taste ? 'b' : 'at', r: 1.9 })), { p: 'dot', x: g[0], y: g[1], f }]; };
    show(0);
    v.say = '분홍은 단것파, 파랑은 짠것파';
    r.add('info', 0, '가운데 스피키가 새 손님이에요. 뭘 좋아할까요?');
    for (let n = 1; n <= k; n++) {
      const x = pts[ord[n - 1].i];
      show(n);
      r.add('cmp', 3, `${n}번째로 가까운 이웃을 찾았어요. 거리는 ${near(ord[n - 1].d, 1)}이에요.`, { q: '이 이웃은 단것파인가요?', yes: x.taste === 0 });
      vote[x.taste]++;
      v.say = `단것파 ${vote[0]}표, 짠것파 ${vote[1]}표`;
      r.add('set', 3, `${x.taste ? '짠것파' : '단것파'}에 한 표!`);
    }
    show(k, 'laugh');
    v.ans = vote[1] > vote[0] ? 1 : 0;
    r.add('done', 4, `${vote[0]} 대 ${vote[1]}! 새 손님은 ${v.ans ? '짠것파' : '단것파'}일 거예요. 간식 준비할게요!`);
    return { steps: r.steps };
  },
};

const qlearn: Scene<GridView> = {
  id: 'qlearn', name: 'Q-러닝', face: 'ouch', stage: 'grid', again: '새 미로', pace: 2, tagline: '넘어지면서 배우는 거예요',
  story: '스피키는 이 방의 지도를 몰라요. 간식을 찾으면 기쁘고, 구덩이에 빠지면 울어요. 자꾸 부딪히고 넘어지면서 "여기서는 이쪽이 좋았어"를 칸마다 적어둬요. 그러다 보면 길을 알게 돼요!',
  idea: ['가끔은 아무 데나, 보통은 제일 좋았던 쪽으로 가요.', '받은 점수와 다음 칸의 기대를 보고 메모를 고쳐요.', '여러 판을 하면 간식의 기쁨이 시작 칸까지 번져와요.'],
  facts: [['배우는 방법', '강화 학습'], ['고치는 식', 'Q += α(보상 + γ·다음 최대 - Q)'], ['지도', '몰라도 됨']],
  when: '게임하는 AI, 로봇 걷기의 첫걸음이에요. 칸이 너무 많으면 표 대신 신경망으로 짐작해요.',
  code: ['for (let game = 0; game < 200; game++) {', '  let s = start;', '  while (!isEnd(s)) {', '    const a = Math.random() < 0.2 ? anyMove() : bestMove(s);', '    const { next, reward } = step(s, a);', '    Q[s][a] += 0.5 * (reward + 0.9 * max(Q[next]) - Q[s][a]);', '    s = next;', '  }', '}'],
  make(rand = Math.random) {
    const w = 4, start = 12, goal = 3, D = [-4, 1, 4, -1], arrows = '↑→↓←', holes = pickOne([[5, 7], [9, 2], [5, 10], [1, 10], [6, 13]], rand), Q = Array.from({ length: 16 }, () => [0, 0, 0, 0]), end = (s: number) => s === goal || holes.includes(s), r = new Recorder<GridView>({ w, cells: [], given: { holes } }), v = r.view;
    const step = (s: number, a: number) => { const out = (a === 0 && s < 4) || (a === 1 && s % 4 === 3) || (a === 2 && s > 11) || (a === 3 && s % 4 === 0), n = out ? s : s + D[a]; return { n, r: n === goal ? 10 : holes.includes(n) ? -10 : -0.3 }; };
    const best = (s: number) => Q[s].indexOf(Math.max(...Q[s]));
    const show = (at = -1, f: 'stunned' | 'sob' | 'laugh' = 'stunned') => { v.cells = Q.map((q, s) => { const m = Math.max(...q), known = q.some(x => x !== 0); return s === at ? { t: '스피키', f, k: 'at' as Tone } : s === goal ? { t: '간식', k: 'good' as Tone } : holes.includes(s) ? { t: '구덩이', k: 'bad' as Tone } : { t: known ? arrows[best(s)] : '?', s: known ? near(m, 1) : undefined, k: (known ? (m > 0 ? 'from' : 'b') : '') as Tone }; }); };
    show(start);
    v.say = '1판째';
    r.add('info', 0, '왼쪽 아래에서 출발해요. 아직 아무것도 몰라요. 물음표투성이예요, 흐엥.');
    const play = (game: number, tell: boolean) => {
      let s = start;
      for (let t = 0; t < 60 && !end(s); t++) {
        const wild = rand() < 0.2, a = wild || Q[s].every(x => !x) ? between(0, 3, rand) : best(s), { n, r: reward } = step(s, a), old = Q[s][a];
        Q[s][a] += 0.5 * (reward + 0.9 * (end(n) ? 0 : Math.max(...Q[n])) - Q[s][a]);
        if (tell && t < 14) { v.say = `${game}판째, 기대 점수 ${near(old, 1)} → ${near(Q[s][a], 1)}`; show(n, n === goal ? 'laugh' : holes.includes(n) ? 'sob' : 'stunned'); r.add(end(n) ? 'swap' : 'read', 5, n === goal ? '간식이다! 10점! 방금 온 길이 좋은 길이라고 적어둬요.' : holes.includes(n) ? '으앙, 구덩이! -10점. 그쪽으로는 다시 가지 마세요!' : n === s ? '쿵, 벽이에요. 제자리예요.' : `${arrows[a]} 한 칸 갔어요. 걸을 때마다 조금씩 배가 고파요. (-0.3점)`); }
        s = n;
      }
    };
    for (let g = 1; g <= 3; g++) play(g, true);
    let game = 3;
    for (let k = 0; k < 8; k++) { for (let j = 0; j < 40; j++) play(++game, false); show(); v.say = `${game}판째`; r.add('set', 5, `40판을 후다닥 더 했어요. 간식의 기쁨이 점점 멀리까지 번져요. 노란 칸이 늘었죠?`); }
    const path = [start];
    while (!end(path.at(-1)!) && path.length < 16) path.push(step(path.at(-1)!, best(path.at(-1)!)).n);
    v.ans = path;
    for (const s of path) { show(s, s === goal ? 'laugh' : 'stunned'); r.add('swap', 6, s === goal ? '도착!' : '이제 화살표만 따라가요. 안 헷갈려요!'); }
    v.say = `${path.length - 1}걸음 만에 도착`;
    r.add('done', 8, `지도를 안 보고도 ${path.length - 1}걸음 만에 간식을 찾았어요. 스피키 열심히 했어요!`);
    return { steps: r.steps };
  },
};

const attention: Scene<BoardView> = {
  id: 'attention', name: '어텐션', face: 'dumb', stage: 'board', again: '다른 문장', pace: -0.2, tagline: '"걔"가 누구예요?',
  story: '"스피키는 간식을 먹었다. 걔는 행복했다." 여기서 "걔"는 누구일까요? 낱말끼리 서로 쳐다보면서 "나랑 얼마나 상관있어요?"를 점수로 매기면 알 수 있어요. 요즘 똑똑한 AI가 전부 이걸 해요!',
  idea: ['낱말마다 질문, 이름표, 내용을 숫자로 만들어요.', '내 질문과 모두의 이름표를 곱해 점수를 내요.', '점수를 비율로 바꿔, 그만큼씩 내용을 섞어요.'],
  facts: [['시간', 'O(낱말 수²)'], ['비율로 바꾸는 함수', '소프트맥스'], ['유명한 이름', '트랜스포머']],
  when: '번역기와 챗봇의 심장이에요. 여기 숫자는 알기 쉽게 손으로 정한 거고, 진짜는 엄청 많은 글을 읽으며 스스로 배워요.',
  code: ['for (const word of words) {', '  const score = words.map(w => dot(word.query, w.key) / Math.sqrt(d));', '  const share = softmax(score);          // 모두 더하면 1', '  word.next = sum(words.map((w, i) => scale(w.value, share[i])));', '}'],
  make(rand = Math.random) {
    // 이름표: [사람인가, 먹는 것인가]
    const [words, key, ask, query] = pickOne<[string[], P[], number, P]>([[['스피키는', '간식을', '먹었다', '걔는', '행복했다'], [[3, 0], [0.2, 3], [0.3, 0.6], [1, 0.1], [0.4, 0.1]], 3, [2.2, 0]], [['버터가', '쿠키를', '구웠다', '그걸', '먹었다'], [[3, 0.1], [0.1, 3], [0.3, 0.5], [0.1, 0.9], [0.4, 0.5]], 3, [0, 2.2]], [['네르가', '사탕을', '숨겼다', '누가', '울었다'], [[3, 0.1], [0.2, 3], [0.4, 0.4], [1, 0], [0.5, 0]], 3, [2, 0.1]]], rand), r = new Recorder<BoardView>({ rows: [], face: 'dumb', given: { key, query } }), v = r.view, score: number[] = [];
    const show = (i = -1, share?: number[]) => { const top = share ? Math.max(...share) : 0; v.rows = [{ name: `"${words[ask]}"가 모두를 쳐다봐요`.replace(/(걔는|그걸)"가/, '$1"이'), cells: words.map((t, x) => ({ t, k: (share ? (share[x] === top ? 'good' : '') : x === i ? 'at' : x === ask ? 'from' : '') as Tone })) }, { name: '이름표 (사람, 먹을 것)', cells: key.map((k, x) => ({ t: k.join(', '), k: (x === i ? 'at' : '') as Tone })) }, { name: '점수', cells: words.map((_, x) => ({ t: score[x] === undefined ? '' : near(score[x]), k: (x === i ? 'at' : '') as Tone })) }, ...(share ? [{ name: '쳐다보는 비율', cells: share.map(s => ({ t: `${Math.round(s * 100)}%`, k: (s === top ? 'good' : s > 0.1 ? 'c' : 'dim') as Tone })) }] : [])]; };
    show();
    v.say = `"${words[ask]}"의 질문: 사람 ${query[0]}, 먹을 것 ${query[1]}`;
    r.add('info', 0, `"${words[ask]}"는 무엇을 가리킬까요? 낱말마다 이름표가 붙어 있어요.`);
    key.forEach((k, i) => {
      const s = (k[0] * query[0] + k[1] * query[1]) / Math.SQRT2, high = i ? s > Math.max(...score) : true;
      show(i);
      r.add('cmp', 1, `"${words[i]}"의 이름표와 질문을 곱해볼게요.`, i ? { q: '지금까지 중에 제일 높은 점수일까요?', yes: high } : undefined);
      score.push(s);
      show(i);
      r.add('set', 1, `(${k[0]} × ${query[0]} + ${k[1]} × ${query[1]}) ÷ √2 = ${near(s)}점이에요.`);
    });
    const e = score.map(Math.exp), all = e.reduce((a, b) => a + b), share = e.map(x => x / all), top = share.indexOf(Math.max(...share));
    show(-1, share);
    r.add('swap', 2, '점수를 비율로 바꿨어요. 모두 더하면 100%예요. 점수가 높을수록 훨씬 많이 가져가요.');
    v.ans = share; v.face = 'laugh';
    r.add('done', 3, `"${words[ask]}"는 "${words[top]}"를 ${Math.round(share[top] * 100)}%만큼 쳐다봐요. 그 뜻을 듬뿍 섞어 가져가면 끝!`);
    return { steps: r.steps };
  },
};
export const NN_MORE: Scene[] = [conv, kmeans, knn, qlearn, attention];
