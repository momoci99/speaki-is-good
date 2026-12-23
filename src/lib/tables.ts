import { pickOne, Recorder, sample, type Scene } from './scene.ts';

export interface TableView {
  cols: string[]; rows: string[]; cells: (number | null)[][];
  at: [number, number] | null;       // 지금 채우는 칸
  from: [number, number][];          // 참고하는 칸
  path: [number, number][];          // 답을 되짚은 칸
  picks: string[]; label: string;
}
export const blank = (rows: string[], cols: string[], label: string): TableView => ({ rows, cols, cells: rows.map(() => cols.map(() => null)), at: null, from: [], path: [], picks: [], label });

const SNACKS = ['호박죽', '사탕', '쿠키', '젤리', '푸딩', '초콜릿'];
const knapsack: Scene<TableView> = {
  id: 'knapsack', name: '배낭 싸기', face: 'plead', stage: 'table', again: '다른 간식', pace: 2.6, tagline: '소풍 가방에 행복을 꽉꽉',
  story: '간식마다 무게와 행복이 다르고, 가방은 무게 제한이 있습니다. 모든 조합을 해보면 끝이 없으니, 작은 가방의 답부터 표에 적어두고 큰 가방에서 다시 씁니다.',
  idea: ['가로는 가방 크기, 세로는 고려한 간식 수로 표를 만든다.', '각 칸에서 "안 넣기"와 "넣기" 중 행복이 큰 쪽을 적는다.', '마지막 칸이 답이고, 거꾸로 따라가면 고른 간식이 나온다.'],
  facts: [['시간', 'O(간식 수 × 가방 크기)'], ['모두 해보면', 'O(2ⁿ)'], ['조건', '무게가 정수']],
  when: '예산 안에서 가장 좋은 조합을 고르는 문제의 기본형입니다. 같은 계산을 표에 적어 다시 쓰는 것이 동적 계획법(DP)입니다.',
  code: ['for (let i = 1; i <= n; i++)', '  for (let w = 0; w <= cap; w++) {', '    best[i][w] = best[i - 1][w];               // 안 넣기', '    if (weight[i] <= w)', '      best[i][w] = Math.max(best[i][w],', '        best[i - 1][w - weight[i]] + value[i]); // 넣기', '  }', '// 표를 거꾸로 따라가면 고른 간식'],
  make(rand = Math.random) {
    const cap = 8, n = 4, names = sample(n, SNACKS.length, rand).map(i => SNACKS[i - 1]);
    const w = names.map(() => 1 + Math.floor(rand() * 5)), val = w.map(x => x * 2 + Math.floor(rand() * 5));
    const r = new Recorder(blank(['없음', ...names.map((s, i) => `${s} (무게 ${w[i]}, 행복 ${val[i]})`)], Array.from({ length: cap + 1 }, (_, i) => String(i)), '가방 크기')), v = r.view, c = v.cells;
    c[0].fill(0);
    r.add('info', 0, `크기 ${cap}짜리 가방입니다. 간식이 없으면 행복은 모두 0이에요.`);
    for (let i = 1; i <= n; i++) for (let k = 0; k <= cap; k++) {
      const skip = c[i - 1][k]!, fits = w[i - 1] <= k, take = fits ? c[i - 1][k - w[i - 1]]! + val[i - 1] : -1, name = names[i - 1];
      v.at = [i, k];
      v.from = fits ? [[i - 1, k], [i - 1, k - w[i - 1]]] : [[i - 1, k]];
      if (fits) r.add('cmp', 4, `크기 ${k}. 안 넣으면 ${skip}, 넣으면 ${take - val[i - 1]} + ${val[i - 1]} = ${take}입니다.`, { q: `${name}, 넣는 게 더 행복할까요?`, yes: take > skip });
      c[i][k] = Math.max(skip, take);
      r.add('set', fits ? 4 : 2, fits ? `둘 중 큰 ${c[i][k]}을 적습니다.` : `크기 ${k}에는 ${name}의 무게 ${w[i - 1]}이 안 들어가요. 윗칸의 ${skip}을 그대로 적습니다.`);
    }
    v.at = null;
    v.from = [];
    for (let i = n, k = cap; i > 0; i--) {
      v.path.push([i, k]);
      const took = c[i][k] !== c[i - 1][k];
      if (took) { v.picks.unshift(names[i - 1]); k -= w[i - 1]; }
      r.add('info', 7, took ? `윗칸과 값이 달라요. ${names[i - 1]}, 넣었다는 뜻입니다.` : `윗칸과 값이 같아요. ${names[i - 1]}, 안 넣었습니다.`);
    }
    r.add('done', 7, `가장 큰 행복은 ${c[n][cap]}! 가방에는 ${v.picks.join(', ')}.`);
    return { steps: r.steps };
  },
};

export interface CoinView { coins: number[]; amount: number; greedy: number[]; best: (number | null)[]; at: number; from: number[]; answer: number[] }
const coins: Scene<CoinView> = {
  id: 'coins', name: '거스름돈', face: 'evil', stage: 'coins', again: '다른 금액', pace: 2, tagline: '욕심쟁이는 왜 손해를 볼까',
  story: '스피키 가게의 동전은 1, 4, 5원입니다. 동전을 적게 쓰려고 큰 것부터 집으면 될 것 같지만, 욕심을 부리면 손해일 때가 있습니다. 작은 금액의 답부터 쌓으면 틀리지 않습니다.',
  idea: ['그리디: 낼 수 있는 가장 큰 동전부터 집는다.', 'DP: 1원부터 차례로 가장 적은 동전 수를 적는다.', '금액 m의 답은 (m - 동전)의 답에 1개를 더한 것 중 가장 작은 값이다.'],
  facts: [['그리디', '빠르지만 늘 맞지는 않음'], ['DP', '항상 맞음'], ['DP의 시간', 'O(금액 × 동전 종류)']],
  when: '우리가 쓰는 10, 50, 100, 500원 동전은 그리디로도 항상 맞습니다. 그리디를 쓰려면 왜 맞는지 먼저 따져봐야 합니다.',
  code: ['// 그리디: 큰 동전부터', 'while (left > 0) take(biggestCoin(left));', '', '// DP: 작은 금액부터 답을 쌓기', 'best.fill(Infinity); best[0] = 0;', 'for (let m = 1; m <= amount; m++)', '  for (const c of coins)', '    if (c <= m && best[m - c] + 1 < best[m])', '      best[m] = best[m - c] + 1;'],
  make(rand = Math.random) {
    const kinds = [1, 4, 5], amount = pickOne([8, 12, 13], rand);
    const r = new Recorder<CoinView>({ coins: kinds, amount, greedy: [], best: Array(amount + 1).fill(null), at: -1, from: [], answer: [] }), v = r.view;
    r.add('info', 0, `${amount}원을 거슬러 줘야 합니다. 먼저 욕심쟁이 방법으로 해봅시다.`);
    for (let left = amount; left > 0;) { const c = kinds.findLast(k => k <= left)!; v.greedy.push(c); left -= c; r.add('swap', 1, `가장 큰 ${c}원을 집습니다. 남은 돈은 ${left}원.`); }
    r.add('info', 1, `욕심쟁이는 동전 ${v.greedy.length}개를 썼습니다. 이게 최선일까요?`);
    v.best[0] = 0;
    v.at = 0;
    r.add('info', 4, '이번엔 작은 금액부터 답을 적습니다. 0원은 동전 0개.');
    const prev = [0];
    for (let m = 1; m <= amount; m++) {
      v.at = m;
      for (const c of kinds) {
        if (c > m) continue;
        const now = v.best[m], via = v.best[m - c]! + 1, less = now === null || via < now;
        v.from = [m - c];
        r.add('cmp', 7, `${m}원에서 ${c}원을 쓰면, ${m - c}원의 답 ${v.best[m - c]}개에 하나를 더해 ${via}개입니다.${now === null ? '' : ` 지금까지는 ${now}개.`}`, { q: '더 적은 개수일까요?', yes: less });
        if (less) { v.best[m] = via; prev[m] = c; r.add('set', 8, `${m}원은 ${via}개로 적습니다.`); }
      }
    }
    v.from = [];
    for (let m = amount; m > 0; m -= prev[m]) v.answer.push(prev[m]);
    r.add('done', 8, `정답은 ${v.answer.join(' + ')}, 동전 ${v.answer.length}개! 욕심쟁이보다 ${v.greedy.length - v.answer.length}개 적어요.`);
    return { steps: r.steps };
  },
};

const WORDS = [['스피키', '스티커'], ['볼따구', '볼때기'], ['흐에엥', '으엥'], ['정상화', '비정상'], ['스피키야', '스키피']];
const edit: Scene<TableView> = {
  id: 'edit', name: '편집 거리', face: 'dumb', stage: 'table', again: '다른 낱말', pace: 2, tagline: '"스티커" 아니고 "스피키"인데요',
  story: '누가 스피키를 "스티커"라고 불렀습니다. 몇 글자를 고쳐야 할까요? 넣기, 지우기, 바꾸기를 각각 1번으로 세어 가장 적은 횟수를 찾습니다.',
  idea: ['두 낱말의 앞부분끼리 비교하는 표를 만든다.', '글자가 같으면 대각선 값을 그대로 가져온다.', '다르면 위, 왼쪽, 대각선 중 가장 작은 값에 1을 더한다.'],
  facts: [['시간', 'O(n × m)'], ['추가 메모리', 'O(n × m)'], ['세는 것', '넣기, 지우기, 바꾸기']],
  when: '맞춤법 추천, 비슷한 이름 찾기, 유전자 비교에 씁니다. 이것도 동적 계획법입니다.',
  code: ['for (let i = 1; i <= n; i++)', '  for (let j = 1; j <= m; j++)', '    if (a[i - 1] === b[j - 1])', '      d[i][j] = d[i - 1][j - 1];       // 공짜', '    else', '      d[i][j] = 1 + Math.min(', '        d[i - 1][j], d[i][j - 1], d[i - 1][j - 1]);', '// 오른쪽 아래 칸이 답'],
  make(rand = Math.random) {
    const [a, b] = pickOne(WORDS, rand), r = new Recorder(blank(['없음', ...a], ['없음', ...b], `${a} → ${b}`)), v = r.view, d = v.cells;
    for (let j = 0; j <= b.length; j++) d[0][j] = j;
    for (let i = 0; i <= a.length; i++) d[i][0] = i;
    r.add('info', 0, `"${a}"를 "${b}"로 고칩니다. 빈 글자에서 시작하면 글자 수만큼 넣거나 지워야 해요.`);
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      v.at = [i, j];
      v.from = same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1], [i - 1, j - 1]];
      r.add('cmp', 2, `세로 글자 "${a[i - 1]}", 가로 글자 "${b[j - 1]}"를 비교합니다.`, { q: '공짜로 넘어갈 수 있을까요?', yes: same });
      d[i][j] = same ? d[i - 1][j - 1] : 1 + Math.min(d[i - 1][j]!, d[i][j - 1]!, d[i - 1][j - 1]!);
      r.add('set', same ? 3 : 5, same ? `같은 글자라 대각선의 ${d[i][j]}을 그대로 가져옵니다.` : `다른 글자예요. 셋 중 가장 작은 값에 1을 더해 ${d[i][j]}.`);
    }
    v.from = [];
    v.path = [[a.length, b.length]];
    r.add('done', 7, `${d[a.length][b.length]}번만 고치면 "${b}"가 됩니다.`);
    return { steps: r.steps };
  },
};
export const OPTIMIZES: Scene[] = [knapsack, coins];

export interface MatchView { text: string; pat: string; shift: number; j: number; ok: boolean | null; fail: (number | null)[] | null; build: [number, number] | null; seen: number; done: boolean }
const CASES = [['스피스피스피키흐엥', '스피스피키'], ['스피스스피스피스피키', '스피스피키'], ['흐흐흐엥흐흐흐흐엥', '흐흐흐흐엥'], ['볼따볼볼따볼따구야', '볼따볼따구']];
const intro = (t: string, p: string) => `"${t}" 안에서 "${p}"라는 말을 찾습니다.`;

const naive: Scene<MatchView> = {
  id: 'naive', name: '단순 검색', face: 'sigh', stage: 'match', again: '다른 문장', pace: 2, tagline: '틀리면 한 칸 밀고 처음부터',
  story: '스피키가 뭐라고 중얼거렸는데 그 안에 찾는 말이 있을까요? 맞춰보다가 틀리면 한 칸 옆에서 처음부터 다시 봅니다. 방금 본 글자도 또 봅니다.',
  idea: ['찾는 말을 문장 맨 앞에 맞춰 댄다.', '한 글자씩 비교한다.', '틀리면 한 칸 밀고 첫 글자부터 다시 비교한다.'],
  facts: [['가장 나쁠 때', 'O(n × m)'], ['추가 메모리', 'O(1)'], ['준비 작업', '없음']],
  when: '짧은 글에서는 이걸로 충분합니다. "흐흐흐흐엥"처럼 비슷한 글자가 반복되면 느려집니다.',
  code: ['for (let s = 0; s + m <= n; s++) {', '  let j = 0;', '  while (j < m && t[s + j] === p[j]) j++;', '  if (j === m) return s;', '}', 'return -1;'],
  make(rand = Math.random) {
    const [text, pat] = pickOne(CASES, rand), r = new Recorder<MatchView>({ text, pat, shift: 0, j: -1, ok: null, fail: null, build: null, seen: 0, done: false }), v = r.view;
    r.add('info', 0, intro(text, pat));
    for (let s = 0; s + pat.length <= text.length; s++) {
      v.shift = s;
      let j = 0;
      for (; j < pat.length; j++) {
        const same = text[s + j] === pat[j];
        Object.assign(v, { j, ok: null });
        v.seen++;
        r.add('cmp', 2, `문장의 "${text[s + j]}", 찾는 말의 "${pat[j]}".`, j ? { q: '이번 글자도 맞을까요?', yes: same } : undefined);
        v.ok = same;
        if (!same) { r.add('swap', 0, '틀렸어요. 한 칸 밀고 처음부터 다시 봅니다.'); break; }
      }
      if (j === pat.length) { v.done = true; r.add('done', 3, `찾았다! ${s + 1}번째 글자부터예요. 글자를 ${v.seen}번 비교했습니다.`); return { steps: r.steps }; }
    }
    r.add('info', 5, '그런 말은 없었어요.');
    return { steps: r.steps, happy: false };
  },
};

const kmp: Scene<MatchView> = {
  id: 'kmp', name: 'KMP', face: 'proud', stage: 'match', again: '다른 문장', pace: 2, tagline: '방금 본 글자는 다시 안 봐요',
  story: '"스피스피"까지 맞고 틀렸다면, 방금 본 끝의 "스피"는 찾는 말의 앞 "스피"이기도 합니다. 그러니 처음으로 돌아가지 않고 그만큼 맞은 셈 치고 이어갑니다.',
  idea: ['찾는 말 안에서 앞부분과 뒷부분이 겹치는 길이를 미리 표로 만든다.', '문장을 앞으로만 읽으며 비교한다.', '틀리면 표를 보고 겹치는 만큼만 남기고 이어간다.'],
  facts: [['시간', 'O(n + m)'], ['추가 메모리', 'O(m)'], ['문장을 되돌아가나', '절대 안 감']],
  when: '긴 글이나 흘러들어오는 데이터에서 찾을 때 좋습니다. 겹치는 길이 표는 반복되는 무늬 찾기에도 씁니다.',
  code: ['const fail = [0];', 'for (let i = 1, k = 0; i < m; i++) {', '  while (k > 0 && p[i] !== p[k]) k = fail[k - 1];', '  if (p[i] === p[k]) k++;', '  fail[i] = k;', '}', 'for (let i = 0, j = 0; i < n; i++) {', '  while (j > 0 && t[i] !== p[j]) j = fail[j - 1];', '  if (t[i] === p[j]) j++;', '  if (j === m) return i - m + 1;', '}'],
  make(rand = Math.random) {
    const [text, pat] = pickOne(CASES, rand), m = pat.length, fail: number[] = [0];
    const r = new Recorder<MatchView>({ text, pat, shift: 0, j: -1, ok: null, fail: [0, ...Array(m - 1).fill(null)], build: null, seen: 0, done: false }), v = r.view;
    r.add('info', 0, `${intro(text, pat)} 먼저 찾는 말이 자기 자신과 얼마나 겹치는지 조사해요.`);
    for (let i = 1, k = 0; i < m; i++) {
      v.build = [i, k];
      r.add('cmp', 3, `${i + 1}번째 글자 "${pat[i]}"와 ${k + 1}번째 글자 "${pat[k]}"를 비교합니다.`, { q: '겹치는 길이가 늘어날까요?', yes: pat[i] === pat[k] });
      while (k > 0 && pat[i] !== pat[k]) { k = fail[k - 1]; v.build = [i, k]; r.add('info', 2, `안 맞으니 겹침을 ${k}글자로 줄여 봅니다.`); }
      if (pat[i] === pat[k]) k++;
      fail[i] = v.fail![i] = k;
      r.add('set', 4, `여기까지는 앞뒤로 ${k}글자가 겹칩니다.`);
    }
    v.build = null;
    for (let i = 0, j = 0; i < text.length; i++) {
      for (;;) {
        const same = text[i] === pat[j];
        Object.assign(v, { shift: i - j, j, ok: null });
        v.seen++;
        r.add('cmp', j ? 7 : 8, `문장의 "${text[i]}", 찾는 말의 "${pat[j]}".`, { q: '두 글자가 같을까요?', yes: same });
        v.ok = same;
        if (same) { j++; break; }
        if (j === 0) { r.add('info', 8, '첫 글자부터 다르네요. 문장의 다음 글자로 갑니다.'); break; }
        const keep = fail[j - 1];
        j = keep;
        Object.assign(v, { shift: i - j, j, ok: null });
        r.add('swap', 7, keep ? `틀렸지만 앞의 ${keep}글자는 이미 맞은 셈이에요. 거기서 이어갑니다!` : '틀렸고 겹치는 부분도 없어요. 찾는 말을 처음부터 댑니다.');
      }
      if (j === m) { v.done = true; r.add('done', 9, `찾았다! ${i - m + 2}번째 글자부터예요. 문장에서는 ${v.seen}번만 비교했습니다.`); return { steps: r.steps }; }
    }
    r.add('info', 10, '그런 말은 없었어요.');
    return { steps: r.steps, happy: false };
  },
};
export const STRINGS: Scene[] = [naive, kmp, edit];
