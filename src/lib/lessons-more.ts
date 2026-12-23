// 탐색, 재귀, 최적화, 문자열관의 추가 학습
import { pickOne, Recorder, sample, type Scene } from './scene.ts';
import { blank, type TableView } from './tables.ts';
import { between, cells, place, shuffle, type BoardView, type GraphView, type GridView, type PlotView, type Shape, type Tone } from './views.ts';

/* ───────── 탐색 ───────── */
const bound: Scene<BoardView> = {
  id: 'bound', name: '경계 찾기', face: 'stunned', stage: 'board', again: '새 줄', pace: 1, tagline: '여기부터예요, 여기부터!',
  story: '키 순서로 선 줄에서 "키가 이만큼 이상인 첫 번째 스피키"를 찾아요. 똑같은 키가 여러 마리 있어도 맨 앞을 찾아야 해요. 찾았다고 바로 멈추면 안 돼요!',
  idea: ['답이 있을 수 있는 구간을 잡아요.', '가운데가 조건에 맞으면, 거기도 답일 수 있으니 남겨두고 왼쪽을 봐요.', '안 맞으면 그 오른쪽부터 봐요. 한 칸이 남으면 답!'],
  facts: [['시간', 'O(log n)'], ['다른 이름', 'lower bound'], ['조건', '아니요 다음에 네만 이어져야 함']],
  when: '점수가 몇 점 이상인 첫 사람, 어떤 날짜 이후의 첫 기록처럼 경계를 찾을 때 써요. 두 경계를 빼면 개수도 나와요.',
  code: ['let lo = 0, hi = n;              // n은 "아무도 없음"', 'while (lo < hi) {', '  const mid = (lo + hi) >> 1;', '  if (a[mid] >= target) hi = mid;  // mid도 답일 수 있음', '  else lo = mid + 1;', '}', 'return lo;'],
  make(rand = Math.random) {
    const a = Array.from({ length: 12 }, () => between(1, 9, rand)).sort((x, y) => x - y), target = between(2, 9, rand), r = new Recorder<BoardView>({ rows: [], face: 'stunned', given: { a, target } }), v = r.view;
    let lo = 0, hi = a.length;
    const show = (mid = -1) => { v.rows = [{ name: `${target} 이상인 첫 번째를 찾아요`, cells: [...a.map((t, i) => ({ t, s: i + 1, k: (i === mid ? 'at' : i < lo ? 'dim' : i >= hi ? 'good' : '') as Tone })), { t: '없음', k: (lo === hi && lo === a.length ? 'at' : 'good') as Tone }] }]; };
    show();
    r.add('info', 0, `키가 ${target} 이상인 맨 앞 스피키는 누구일까요? 회색은 아니고, 초록은 조건에 맞는 곳이에요.`);
    while (lo < hi) {
      const mid = (lo + hi) >> 1, ok = a[mid] >= target;
      show(mid);
      r.add('cmp', 3, `가운데 ${mid + 1}번째는 키가 ${a[mid]}이에요.`, { q: `${target} 이상인가요?`, yes: ok });
      if (ok) hi = mid; else lo = mid + 1;
      show();
      r.add('set', ok ? 3 : 4, ok ? '맞아요! 그래도 더 앞에 있을 수 있으니 왼쪽을 더 봐요.' : '너무 작아요. 여기까지는 전부 아니에요.');
    }
    show(lo);
    v.ans = lo;
    v.face = 'laugh';
    r.add('done', 6, lo === a.length ? '그렇게 큰 스피키는 없어요!' : `찾았어요! ${lo + 1}번째 스피키부터 전부 ${target} 이상이에요.`);
    return { steps: r.steps };
  },
};

const guess: Scene<BoardView> = {
  id: 'answer', name: '답을 이분 탐색', face: 'evil', stage: 'board', again: '다른 간식 줄', pace: 1, tagline: '답을 찍고, 되는지만 봐요',
  story: '간식을 순서대로 사흘 안에 다 먹어야 해요. 하루에 먹을 수 있는 양을 정해두면 며칠이 걸리는지 금방 세어볼 수 있어요. 그러면 답을 찍어보고, 되면 줄이고, 안 되면 늘리면 돼요!',
  idea: ['가능한 답의 범위를 잡아요.', '가운데 값으로 정말 되는지 직접 해봐요.', '되면 더 작은 답을, 안 되면 더 큰 답을 봐요.'],
  facts: [['시간', 'O(n log 답의 범위)'], ['조건', '한 번 되면 더 큰 값도 전부 됨'], ['다른 이름', '파라메트릭 서치']],
  when: '"가장 작은 최댓값", "가장 큰 최솟값"을 묻는 문제는 거의 이 방법이에요.',
  code: ['let lo = Math.max(...snacks), hi = sum(snacks);', 'while (lo < hi) {', '  const mid = (lo + hi) >> 1;', '  if (daysNeeded(mid) <= days) hi = mid;', '  else lo = mid + 1;', '}', 'return lo;'],
  make(rand = Math.random) {
    const a = Array.from({ length: 9 }, () => between(1, 9, rand)), days = 3, r = new Recorder<BoardView>({ rows: [], face: 'evil', given: { a, days } }), v = r.view, tones: Tone[] = ['a', 'b', 'c', 'd', 'bad'];
    let lo = Math.max(...a), hi = a.reduce((x, y) => x + y);
    const plan = (cap: number) => { let day = 0, eat = 0; return a.map(x => { if (eat + x > cap) { day++; eat = 0; } eat += x; return day; }); };
    const show = (cap?: number) => { const p = cap === undefined ? [] : plan(cap); v.rows = [{ name: '간식 (순서대로 먹어요)', cells: a.map((t, i) => ({ t, s: p.length ? `${p[i] + 1}일` : undefined, k: p.length ? tones[Math.min(4, p[i])] : '' })) }, { name: '답의 후보', cells: [{ t: `${lo}부터` }, { t: `${hi}까지` }] }]; };
    show();
    r.add('info', 0, `하루 양은 적어도 제일 큰 간식 ${lo}, 많아도 전부 더한 ${hi}이에요. 며칠? 딱 ${days}일이에요!`);
    while (lo < hi) {
      const mid = (lo + hi) >> 1, need = plan(mid).at(-1)! + 1, ok = need <= days;
      show(mid);
      r.add('cmp', 3, `하루에 ${mid}만큼 먹어볼게요. 색이 바뀌면 다음 날이에요.`, { q: `${days}일 안에 다 먹나요?`, yes: ok });
      if (ok) hi = mid; else lo = mid + 1;
      show(mid);
      r.add('set', ok ? 3 : 4, ok ? `${need}일이면 돼요! 더 조금 먹어도 될까요?` : `${need}일이나 걸려요. 더 많이 먹어야 해요, 흐엥.`);
    }
    show(lo);
    v.ans = lo;
    v.face = 'laugh';
    r.add('done', 6, `하루에 ${lo}만큼! 이보다 적게 먹으면 ${days}일 안에 절대 못 끝내요.`);
    return { steps: r.steps };
  },
};

const twoptr: Scene<BoardView> = {
  id: 'pointers', name: '투 포인터', face: 'squeeze', stage: 'board', again: '새 볼따구들', pace: 1, tagline: '양쪽 끝에서 꾸우욱',
  story: '볼따구 크기를 더해서 딱 맞는 짝꿍을 찾아요. 모든 짝을 다 재보면 너무 힘들어요. 작은 순서로 세우고 양쪽 끝에서 좁혀 오면, 한 번만 훑어도 찾아요!',
  idea: ['작은 순서로 줄 세우고 양쪽 끝을 가리켜요.', '합이 작으면 왼쪽을 한 칸 오른쪽으로 옮겨요.', '합이 크면 오른쪽을 한 칸 왼쪽으로 옮겨요.'],
  facts: [['훑는 시간', 'O(n)'], ['정렬까지 하면', 'O(n log n)'], ['모든 짝을 보면', 'O(n²)']],
  when: '정렬된 줄에서 합이나 차이를 맞추는 문제에 써요. 버린 칸이 답일 수 없다는 게 확실할 때만 쓸 수 있어요.',
  code: ['let i = 0, j = n - 1;', 'while (i < j) {', '  const sum = a[i] + a[j];', '  if (sum === target) return [i, j];', '  if (sum < target) i++;   // 더 커져야 함', '  else j--;                // 더 작아져야 함', '}', 'return null;'],
  make(rand = Math.random) {
    const a = sample(11, 40, rand).sort((x, y) => x - y), x = between(0, 9, rand), target = rand() < 0.8 ? a[x] + a[between(x + 1, 10, rand)] : between(20, 60, rand), r = new Recorder<BoardView>({ rows: [], face: 'squeeze', given: { a, target } }), v = r.view;
    let i = 0, j = a.length - 1;
    const show = (k: Tone = 'at') => { v.rows = [{ name: `합이 ${target}인 짝꿍 찾기`, cells: cells(a, x => (x === i || x === j ? k : x < i || x > j ? 'dim' : '')) }]; };
    show();
    r.add('info', 0, `더해서 ${target}이 되는 둘을 찾아요. 제일 작은 스피키와 제일 큰 스피키부터!`);
    while (i < j) {
      const sum = a[i] + a[j];
      show();
      if (sum === target) { show('good'); v.ans = [a[i], a[j]]; v.face = 'laugh'; r.add('done', 3, `${a[i]} + ${a[j]} = ${target}! 짝꿍을 찾았어요.`); return { steps: r.steps }; }
      r.add('cmp', 4, `${a[i]} + ${a[j]} = ${sum}이에요.`, { q: '왼쪽을 옮겨서 더 크게 만들까요?', yes: sum < target });
      if (sum < target) { i++; show(); r.add('swap', 4, `모자라요! ${a[i - 1]}은 제일 큰 짝을 만나도 모자라니까 이제 안 봐도 돼요.`); } else { j--; show(); r.add('swap', 5, `넘쳐요! ${a[j + 1]}은 제일 작은 짝을 만나도 넘치니까 이제 안 봐도 돼요.`); }
    }
    v.ans = null;
    v.face = 'sob';
    r.add('info', 7, '둘이 만나버렸어요. 그런 짝꿍은 없어요, 흐엥.');
    return { steps: r.steps, happy: false };
  },
};

const windowed: Scene<BoardView> = {
  id: 'window', name: '슬라이딩 윈도', face: 'plead', stage: 'board', again: '새 간식 줄', pace: 1.2, tagline: '창문을 밀면서 냠냠',
  story: '간식이 한 줄로 놓여 있어요. 이어진 자리에서 골라 배부르게 먹고 싶은데, 자리는 제일 적게 쓰고 싶어요. 창문을 늘렸다 줄였다 하면서 한 번만 지나가면 돼요!',
  idea: ['오른쪽 끝을 늘리며 간식을 담아요.', '배가 부르면 왼쪽을 줄여봐요.', '배부른 창문 중 가장 짧은 걸 기억해요.'],
  facts: [['시간', 'O(n)'], ['모든 구간을 보면', 'O(n²)'], ['조건', '값이 음수가 아니어야 함']],
  when: '이어진 구간의 합, 겹치지 않는 가장 긴 글자, 최근 1분 동안의 요청 수를 셀 때 써요.',
  code: ['let i = 0, sum = 0, best = Infinity;', 'for (let j = 0; j < n; j++) {', '  sum += a[j];                       // 오른쪽 늘리기', '  while (sum >= goal) {', '    best = Math.min(best, j - i + 1);', '    sum -= a[i++];                   // 왼쪽 줄이기', '  }', '}'],
  make(rand = Math.random) {
    const a = Array.from({ length: 11 }, () => between(1, 9, rand)), goal = between(12, 20, rand), r = new Recorder<BoardView>({ rows: [], face: 'plead', given: { a, goal } }), v = r.view;
    let i = 0, sum = 0, best = Infinity, keep = [0, -1];
    const show = (j: number, k: Tone = 'at') => { v.rows = [{ name: `이어서 ${goal}만큼 먹고 싶어요`, cells: cells(a, x => (x >= i && x <= j ? k : '')) }]; v.say = `창문 속 ${sum}, 제일 짧은 창문 ${best === Infinity ? '아직 없음' : `${best}칸`}`; };
    show(-1);
    r.add('info', 0, '창문은 아직 닫혀 있어요. 오른쪽으로 열어볼게요!');
    for (let j = 0; j < a.length; j++) {
      sum += a[j];
      show(j);
      r.add('cmp', 3, `${j + 1}번째 간식 ${a[j]}을 담았어요. 모두 ${sum}이에요.`, { q: `${goal}만큼 배부른가요?`, yes: sum >= goal });
      while (sum >= goal) {
        const better = j - i + 1 < best;
        if (better) { best = j - i + 1; keep = [i, j]; }
        show(j, 'good');
        r.add('set', 4, better ? `배불러요! ${best}칸이 지금까지 제일 짧아요.` : `배부르지만 ${j - i + 1}칸이라 기록은 그대로예요.`);
        sum -= a[i++];
        show(j);
        r.add('swap', 5, `왼쪽 간식을 하나 빼볼게요. 이제 ${sum}이에요.`);
      }
    }
    v.ans = best;
    [i] = keep;
    sum = a.slice(keep[0], keep[1] + 1).reduce((x, y) => x + y, 0);
    show(keep[1], 'good');
    v.face = 'laugh';
    r.add('done', 7, `답은 ${best}칸! 창문을 한 번만 밀고 지나갔는데 다 찾았어요.`);
    return { steps: r.steps };
  },
};
export const SEARCH_MORE: Scene[] = [bound, guess, twoptr, windowed];

/* ───────── 재귀 ───────── */
const perms: Scene<BoardView> = {
  id: 'perms', name: '순열', face: 'shake', stage: 'board', again: '다른 간식들', pace: 1.4, tagline: '뭐부터 먹지? 뭐부터 먹지?',
  story: '간식 세 개를 먹는 순서는 몇 가지일까요? 스피키는 고민이 많아요. 하나 고르고, 남은 걸로 똑같은 고민을 해요. 다 해보면 다시 물리고 다른 걸 골라요.',
  idea: ['아직 안 고른 것 중 하나를 골라요.', '남은 것으로 똑같은 일을 해요.', '돌아오면 고른 걸 물리고 다음 걸 골라요.'],
  facts: [['가짓수', 'n!'], ['간식 10개면', '3,628,800가지'], ['호출 깊이', 'O(n)']],
  when: '모든 순서를 다 봐야 할 때 써요. 금방 어마어마하게 많아지니까 10개가 넘으면 다른 방법을 찾아보세요!',
  code: ['function pick(chosen, left) {', '  if (!left.length) { found.push([...chosen]); return; }', '  for (const x of left) {', '    chosen.push(x);', '    pick(chosen, left.filter(y => y !== x));', '    chosen.pop();                // 물리기', '  }', '}'],
  make(rand = Math.random) {
    const items = shuffle(['죽', '사탕', '쿠키', '젤리', '푸딩'], rand).slice(0, 3), chosen: string[] = [], found: string[][] = [], r = new Recorder<BoardView>({ rows: [], face: 'shake', given: items }), v = r.view;
    const show = (last: Tone = 'at') => { v.rows = [{ name: '고른 순서', cells: items.map((_, i) => ({ t: chosen[i] ?? '?', k: (i === chosen.length - 1 ? last : chosen[i] ? 'from' : 'dim') as Tone })) }, { name: `찾은 순서 ${found.length}가지`, cells: found.map(f => ({ t: f.join(' ') })) }]; };
    show();
    r.add('info', 0, `${items.join(', ')}. 전부 다른 순서로 먹어볼 거예요!`);
    const go = (left: string[]) => {
      r.add('cmp', 1, left.length ? `아직 ${left.join(', ')}이 남았어요.`.replace(/(쿠키|젤리)이 /, '$1가 ') : '남은 간식이 없어요.', { q: '순서 하나가 완성됐나요?', yes: !left.length });
      if (!left.length) { found.push([...chosen]); show('good'); r.add('set', 1, `${found.length}번째 순서 완성! 적어뒀어요.`); return; }
      for (const x of left) {
        chosen.push(x);
        show();
        r.add('swap', 3, `${chosen.length}번째로 ${x}! 나머지는 남은 스피키가 고민해요.`);
        go(left.filter(y => y !== x));
        chosen.pop();
        show('');
        r.add('read', 5, `${x}, 도로 내려놔요. 다른 것도 골라봐야 하니까요.`);
      }
    };
    go(items);
    v.ans = found;
    v.face = 'laugh';
    r.add('done', 7, `모두 ${found.length}가지였어요. 3 × 2 × 1 = 6, 딱 맞죠?`);
    return { steps: r.steps };
  },
};

const sudoku: Scene<GridView> = {
  id: 'sudoku', name: '스도쿠', face: 'annoyed', stage: 'grid', again: '새 문제', pace: 1.8, tagline: '일단 써보고 아니면 지워요',
  story: '가로, 세로, 네모 안에 1부터 4까지 한 번씩만 들어가야 해요. 어려워 보이지만 스피키는 방법을 알아요. 될 것 같은 숫자를 쓰고, 막히면 지우고, 다른 숫자를 써요!',
  idea: ['빈칸 하나를 찾아요.', '넣어도 되는 숫자를 하나 써보고 다음 빈칸으로 가요.', '막히면 돌아와서 지우고 다음 숫자를 써요.'],
  facts: [['방법', '백트래킹'], ['최악', '빈칸 수만큼 거듭제곱'], ['빨라지는 요령', '후보가 적은 칸부터']],
  when: 'N-스피키와 같은 생각이에요. 규칙이 많을수록 틀린 길을 빨리 알아채서 오히려 금방 끝나요.',
  code: ['function solve() {', '  const spot = findEmpty();', '  if (!spot) return true;', '  for (let n = 1; n <= 4; n++) {', '    if (!canPlace(spot, n)) continue;', '    board[spot] = n;', '    if (solve()) return true;', '    board[spot] = 0;             // 지우고 다시', '  }', '  return false;', '}'],
  make(rand = Math.random) {
    const p = shuffle([1, 2, 3, 4], rand), full = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0].map(i => p[i]), hide = new Set(shuffle(full.map((_, i) => i), rand).slice(0, 9)), b = full.map((x, i) => (hide.has(i) ? 0 : x)), r = new Recorder<GridView>({ w: 4, thick: 2, cells: [], given: [...b] }), v = r.view;
    let tries = 0;
    const clash = (i: number, n: number) => b.findIndex((x, j) => x === n && j !== i && (j % 4 === i % 4 || j >> 2 === i >> 2 || (((j % 4) >> 1) === ((i % 4) >> 1) && j >> 3 === i >> 3)));
    const show = (at = -1, k: Tone = 'at', other = -1, n = 0) => { v.cells = b.map((x, i) => ({ t: i === at && n ? n : x || '', k: i === at ? k : i === other ? 'bad' : hide.has(i) ? (x ? 'from' : '') : 'dim' })); v.say = `숫자를 써본 횟수 ${tries}번`; };
    show();
    r.add('info', 0, '회색은 처음부터 있던 숫자예요. 지우지 마세요! 빈칸만 채워요.');
    const solve = (): boolean => {
      const i = b.indexOf(0);
      if (i < 0) return true;
      for (let n = 1; n <= 4; n++) {
        const c = clash(i, n);
        tries++;
        show(i, 'at', -1, n);
        r.add('cmp', 4, `${(i >> 2) + 1}째 줄 ${(i % 4) + 1}째 칸에 ${n}을 써볼까요?`, { q: '써도 괜찮을까요?', yes: c < 0 });
        if (c >= 0) { show(i, 'bad', c, n); r.add('info', 4, `안 돼요! ${n}이 벌써 저기 있어요.`); continue; }
        b[i] = n;
        show(i, 'good');
        r.add('swap', 5, `${n}, 일단 썼어요. 다음 빈칸으로!`);
        if (solve()) return true;
        b[i] = 0;
        show(i, 'bad');
        r.add('set', 7, '뒤에서 막혔대요. 흐엥, 지우고 다음 숫자를 써봐요.');
      }
      return false;
    };
    solve();
    v.cells = b.map((t, i) => ({ t, k: hide.has(i) ? 'good' : 'dim' }));
    v.ans = [...b];
    r.add('done', 2, `다 채웠어요! 스피키 열심히 했는데, 칭찬해 주세요.`);
    return { steps: r.steps };
  },
};

const flood: Scene<GridView> = {
  id: 'flood', name: '영역 칠하기', face: 'drool', stage: 'grid', again: '새 그림', pace: 3, tagline: '물감 한 방울이 쫘아악',
  story: '그림판의 물감통 아시죠? 한 칸을 콕 누르면 같은 색으로 이어진 곳이 전부 칠해져요. 비결은 간단해요. 내 칸을 칠하고, 네 이웃에게 똑같이 하라고 시켜요!',
  idea: ['그림 밖이거나 다른 색이면 아무것도 안 해요.', '내 칸을 새 색으로 칠해요.', '위, 아래, 왼쪽, 오른쪽에 똑같이 시켜요.'],
  facts: [['시간', 'O(칸 수)'], ['호출 깊이', '최악 O(칸 수)'], ['큰 그림에서는', '큐나 스택으로 바꿔 씀']],
  when: '그림판, 지뢰찾기의 빈칸 열기, 바둑의 집 세기에 써요. 그래프로 보면 깊이 우선 탐색이에요.',
  code: ['function fill(x, y) {', '  if (outside(x, y) || a[y][x] !== old) return;', '  a[y][x] = fresh;', '  fill(x + 1, y);  fill(x - 1, y);', '  fill(x, y + 1);  fill(x, y - 1);', '}'],
  make(rand = Math.random) {
    const w = 8, a: number[] = Array.from({ length: w * w }, () => (rand() < 0.36 ? 1 : 0)), start = 27;
    a[start] = 0;
    const r = new Recorder<GridView>({ w, cells: [], given: { a: [...a], start } }), v = r.view;
    let count = 0, deep = 0;
    const show = (at = -1, k: Tone = 'at') => { v.cells = a.map((x, i) => ({ t: '', k: i === at ? k : x === 1 ? 'dim' : x === 2 ? 'b' : '' })); v.say = `칠한 칸 ${count}개, 겹쳐 부른 깊이 ${deep}`; };
    show(start);
    r.add('info', 0, '여기에 물감을 톡! 회색 벽은 못 넘어가요.');
    const fill = (x: number, y: number, d: number) => {
      const out = x < 0 || y < 0 || x >= w || y >= w;
      if (out) return;
      const i = y * w + x, ok = a[i] === 0;
      deep = d;
      show(i);
      if (a[i] !== 2) r.add('cmp', 1, `${y + 1}째 줄 ${x + 1}째 칸이에요.`, { q: '여기도 칠할까요?', yes: ok });
      if (!ok) return;
      a[i] = 2;
      count++;
      show(i, 'good');
      r.add('swap', 2, '칠했어요! 이웃 네 칸에도 시킬게요.');
      fill(x + 1, y, d + 1); fill(x - 1, y, d + 1); fill(x, y + 1, d + 1); fill(x, y - 1, d + 1);
    };
    fill(start % w, start >> 3, 1);
    deep = 0;
    show();
    v.ans = a.map(x => x === 2);
    r.add('done', 5, `${count}칸을 칠했어요. 이어진 곳은 한 칸도 안 빠졌어요!`);
    return { steps: r.steps };
  },
};

const fractal: Scene<PlotView> = {
  id: 'fractal', name: '프랙털', face: 'dread', stage: 'plot', again: '깊이 바꾸기', pace: 1.8, tagline: '삼각형 속 삼각형 속 삼각형',
  story: '삼각형 하나를 작은 삼각형 셋으로 바꿔요. 작은 삼각형도 똑같이 바꿔요. 그것도 또 바꿔요. 스피키, 어지러워요! 규칙은 한 줄인데 그림은 끝없이 복잡해져요.',
  idea: ['깊이가 0이면 그냥 삼각형을 그려요.', '아니면 절반 크기 삼각형 셋으로 나눠요.', '셋에게 깊이를 하나 줄여 똑같이 시켜요.'],
  facts: [['삼각형 수', '3의 (깊이)제곱'], ['남는 넓이', '깊어질수록 0에 가까워짐'], ['차원', '약 1.585']],
  when: '나무, 해안선, 눈송이처럼 확대해도 비슷한 모양을 그릴 때 써요. 이 그림의 이름은 시에르핀스키 삼각형이에요.',
  code: ['function draw(tri, depth) {', '  if (depth === 0) { fill(tri); return; }', '  const [a, b, c] = tri;', '  const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);', '  draw([a, ab, ca], depth - 1);', '  draw([ab, b, bc], depth - 1);', '  draw([ca, bc, c], depth - 1);', '}'],
  make(rand = Math.random) {
    type P = [number, number];
    const depth = between(2, 4, rand), done: Shape[] = [], r = new Recorder<PlotView>({ items: [], given: depth }), v = r.view, mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tones: Tone[] = ['a', 'b', 'c'], outline: Shape = { p: 'line', pts: [[6, 6], [50, 94], [94, 6], [6, 6]] };
    v.items = [outline];
    r.add('info', 0, `깊이 ${depth}짜리 그림이에요. 큰 삼각형에서 시작!`);
    const draw = (t: P[], d: number, k: Tone) => {
      if (d === depth || d > 1) { v.items = [outline, ...done, { p: 'line', pts: [...t, t[0]], k: 'at', wide: 1.4 }]; r.add('cmp', 1, `깊이가 ${d}인 삼각형이에요.`, { q: '더 나누지 말고 그대로 칠할까요?', yes: d === 0 }); }
      if (d === 0) { done.push({ p: 'line', pts: t, close: true, k }); v.items = [outline, ...done]; r.add('swap', 1, `깊이 0! 더 안 나누고 칠했어요. ${done.length}개째예요.`); return; }
      const [a, b, c] = t, ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      draw([a, ab, ca], d - 1, d === depth ? tones[0] : k);
      draw([ab, b, bc], d - 1, d === depth ? tones[1] : k);
      draw([ca, bc, c], d - 1, d === depth ? tones[2] : k);
    };
    draw([[6, 6], [50, 94], [94, 6]], depth, '');
    v.ans = done.length;
    r.add('done', 7, `삼각형 ${done.length}개! 같은 규칙을 반복했을 뿐인데 이렇게 됐어요.`);
    return { steps: r.steps };
  },
};

const power: Scene<BoardView> = {
  id: 'power', name: '빠른 거듭제곱', face: 'proud', stage: 'board', again: '다른 숫자', pace: 0.6, tagline: '반으로 접고 접고 또 접어요',
  story: '볼따구가 하루에 3배씩 커지면 13일 뒤엔 얼마일까요? 13번 곱하지 마세요! 절반만 구해서 자기끼리 곱하면 훨씬 빨라요.',
  idea: ['지수가 0이면 답은 1이에요.', '지수를 반으로 나눈 답을 먼저 구해요.', '그 답을 두 번 곱하고, 홀수였으면 밑을 한 번 더 곱해요.'],
  facts: [['곱하는 횟수', 'O(log n)'], ['하나씩 곱하면', 'O(n)'], ['지수가 10억이어도', '60번 안쪽']],
  when: '암호에서 아주 큰 거듭제곱을 구할 때 꼭 필요해요. 행렬에 쓰면 피보나치 수도 빨리 구해요.',
  code: ['function power(base, n) {', '  if (n === 0) return 1;', '  const half = power(base, n >> 1);', '  const twice = half * half;', '  return n % 2 ? twice * base : twice;', '}'],
  make(rand = Math.random) {
    const base = between(2, 3, rand), n = between(9, 20, rand), stack: { n: number; val?: number }[] = [], r = new Recorder<BoardView>({ rows: [], face: 'proud', given: [base, n] }), v = r.view;
    let muls = 0;
    const show = (k: Tone = 'at') => { v.rows = stack.map((s, i) => ({ cells: [{ t: `${base}의 ${s.n}제곱`, k: i === stack.length - 1 ? k : 'from' }, { t: s.val ?? '?', k: s.val === undefined ? 'dim' : 'good' }] })); v.say = `곱한 횟수 ${muls}번`; };
    show();
    r.add('info', 0, `${base}을 ${n}번 곱한 값이 궁금해요. 하나씩 곱하면 너무 오래 걸려요, 흐엥.`);
    const go = (m: number): number => {
      const me: { n: number; val?: number } = { n: m };
      stack.push(me);
      show();
      r.add('cmp', m ? 2 : 1, m ? `${m}을 반으로 나누면 ${m >> 1}이에요. 그걸 먼저 구해달라고 해요.` : '0제곱은 무조건 1이에요!', { q: '여기는 홀수제곱인가요?', yes: m % 2 === 1 });
      let val = 1;
      if (m) { const half = go(m >> 1); val = half * half; muls++; if (m % 2) { val *= base; muls++; } show(); r.add('read', m % 2 ? 4 : 3, `절반의 답은 ${half}. ${half} × ${half}${m % 2 ? ` × ${base}` : ''} = ${val}이에요.`); }
      me.val = val;
      show('good');
      r.add('set', m % 2 ? 4 : m ? 3 : 1, `${base}의 ${m}제곱은 ${val}! 위에 알려줘요.`);
      stack.pop();
      return val;
    };
    const ans = go(n);
    v.rows = [{ cells: [{ t: `${base}의 ${n}제곱`, k: 'good' }, { t: ans, k: 'good' }] }];
    v.ans = ans;
    r.add('done', 5, `${n - 1}번 곱할 걸 ${muls}번 만에 끝냈어요!`);
    return { steps: r.steps };
  },
};
export const RECURSION_MORE: Scene[] = [perms, sudoku, flood, fractal, power];

/* ───────── 최적화 ───────── */
const fib: Scene<GraphView> = {
  id: 'fib', name: '피보나치와 메모', face: 'sigh', stage: 'graph', again: '다른 번째', pace: 1.2, tagline: '아까 계산했잖아요, 또 시키지 마세요!',
  story: '앞의 두 수를 더하면 다음 수가 되는 피보나치 수예요. 그냥 시키면 같은 걸 자꾸자꾸 다시 계산해요. 한 번 구한 답을 메모지에 적어두면, 다음엔 보기만 하면 돼요!',
  idea: ['메모지에 답이 있으면 바로 읽어요.', '없으면 앞의 두 수를 구해서 더해요.', '구한 답은 꼭 메모지에 적어둬요.'],
  facts: [['메모 없이', '대략 1.6의 n제곱'], ['메모하면', 'O(n)'], ['이름', '메모이제이션']],
  when: '같은 작은 문제가 자꾸 나오면 메모하세요! 이것이 동적 계획법의 시작이에요.',
  code: ['const memo = [0, 1];', 'function fib(n) {', '  if (memo[n] !== undefined) return memo[n];', '  memo[n] = fib(n - 1) + fib(n - 2);', '  return memo[n];', '}'],
  make(rand = Math.random) {
    const n = between(5, 7, rand), memo: number[] = [0, 1], T: { n: number; l: number; r: number; k: Tone; s: string }[] = [], r = new Recorder<GraphView>({ nodes: [], edges: [], given: n }), v = r.view;
    const calls = (m: number): number => (m < 2 ? 1 : 1 + calls(m - 1) + calls(m - 2));
    const show = () => { if (T.length) { const at = place(0, i => [T[i].l, T[i].r]); v.nodes = T.map((t, i) => ({ ...at.get(i)!, t: t.n, s: t.s, k: t.k, small: true })); v.edges = T.flatMap((t, i) => [t.l, t.r].filter(c => c >= 0).map(c => ({ a: i, b: c }))); } v.say = `메모지: ${memo.join(', ')}`; };
    show();
    r.add('info', 0, `${n}번째 피보나치 수를 구해요. 0번째는 0, 1번째는 1이라고 적어뒀어요.`);
    const go = (m: number, link: (i: number) => void): number => {
      const i = T.push({ n: m, l: -1, r: -1, k: 'at', s: '' }) - 1;
      link(i);
      const known = memo[m] !== undefined;
      show();
      r.add('cmp', 2, `${m}번째 수를 물어봤어요.`, { q: '메모지에 적혀 있나요?', yes: known });
      if (known) { T[i].k = 'good'; T[i].s = `${memo[m]}`; show(); r.add('set', 2, `적혀 있어요! ${memo[m]}이에요. 또 계산 안 해도 돼요.`); return memo[m]; }
      T[i].k = 'from';
      const a = go(m - 1, x => { T[i].l = x; }), b = go(m - 2, x => { T[i].r = x; });
      memo[m] = a + b;
      T[i].k = 'c'; T[i].s = `${memo[m]}`;
      show();
      r.add('swap', 3, `${a} + ${b} = ${memo[m]}. ${m}번째 답을 메모지에 적었어요.`);
      return memo[m];
    };
    v.ans = go(n, () => {});
    show();
    r.add('done', 4, `답은 ${v.ans}! ${T.length}번만 물어봤어요. 메모가 없었으면 ${calls(n)}번이에요.`);
    return { steps: r.steps };
  },
};

const lis: Scene<BoardView> = {
  id: 'lis', name: '가장 긴 증가 부분 수열', face: 'happy', stage: 'board', again: '새 스피키들', pace: 1.8, tagline: '점점 커지는 볼따구만 남겨요',
  story: '볼따구 크기가 제멋대로인 스피키들이 줄을 섰어요. 몇 마리를 빼서, 남은 줄이 점점 커지게 만들고 싶어요. 자리는 바꾸지 마세요! 제일 많이 남기려면 누굴 남길까요?',
  idea: ['스피키마다 "나를 마지막으로 하는 가장 긴 줄"을 적어요.', '앞의 스피키 중 나보다 작은 쪽 뒤에 설 수 있어요.', '그중 가장 긴 줄에 나 하나를 더해요.'],
  facts: [['이 방법', 'O(n²)'], ['이분 탐색을 쓰면', 'O(n log n)'], ['추가 메모리', 'O(n)']],
  when: '카드 정리, 일정한 순서로 자란 기록 찾기, 파일의 달라진 점 비교에 써요.',
  code: ['for (let i = 0; i < n; i++) {', '  len[i] = 1;', '  for (let j = 0; j < i; j++)', '    if (a[j] < a[i] && len[j] + 1 > len[i]) {', '      len[i] = len[j] + 1; from[i] = j;', '    }', '}', '// 가장 긴 곳에서 from을 따라 거꾸로'],
  make(rand = Math.random) {
    const a = sample(8, 30, rand), len: number[] = [], from: number[] = [], r = new Recorder<BoardView>({ rows: [], face: 'happy', given: a }), v = r.view;
    const show = (tone: (i: number) => Tone = () => '') => { v.rows = [{ name: '볼따구 크기', cells: cells(a, tone) }, { name: '나로 끝나는 가장 긴 줄', cells: a.map((_, i) => ({ t: len[i] ?? '', k: tone(i) })) }]; };
    show();
    r.add('info', 0, '왼쪽부터 한 마리씩 "나까지 몇 마리가 설 수 있나요?"를 적을게요.');
    a.forEach((x, i) => {
      len[i] = 1; from[i] = -1;
      show(y => (y === i ? 'at' : ''));
      r.add('read', 1, `크기 ${x} 차례예요. 혼자 서면 1마리.`);
      for (let j = 0; j < i; j++) {
        const ok = a[j] < x && len[j] + 1 > len[i];
        show(y => (y === i ? 'at' : y === j ? 'from' : ''));
        r.add('cmp', 3, a[j] < x ? `${a[j]} 뒤에 서면 ${len[j]} + 1 = ${len[j] + 1}마리예요. 지금은 ${len[i]}마리.` : `${a[j]}은 ${x}보다 커요. 뒤에 설 수 없어요.`, { q: '기록을 고칠까요?', yes: ok });
        if (ok) { len[i] = len[j] + 1; from[i] = j; show(y => (y === i ? 'good' : y === j ? 'from' : '')); r.add('set', 4, `${len[i]}마리로 고쳤어요!`); }
      }
    });
    let at = len.indexOf(Math.max(...len));
    const keep: number[] = [];
    for (; at >= 0; at = from[at]) keep.unshift(at);
    show(i => (keep.includes(i) ? 'good' : 'dim'));
    v.ans = keep.map(i => a[i]);
    v.face = 'laugh';
    r.add('done', 7, `${v.ans.join(', ')}. ${keep.length}마리가 점점 커지게 섰어요!`);
    return { steps: r.steps };
  },
};

const lcs: Scene<TableView> = {
  id: 'lcs', name: '최장 공통 부분 수열', face: 'dumb', stage: 'table', again: '다른 낱말', pace: 1.8, tagline: '둘 다 가진 글자만 쏙쏙',
  story: '두 스피키가 같은 이야기를 했는데 조금씩 달라요. 순서를 지키면서 둘 다 말한 글자를 최대한 많이 뽑아볼까요? 떨어져 있어도 괜찮아요!',
  idea: ['두 말의 앞부분끼리 비교하는 표를 만들어요.', '글자가 같으면 대각선 값에 1을 더해요.', '다르면 위와 왼쪽 중 큰 값을 가져와요.'],
  facts: [['시간', 'O(n × m)'], ['추가 메모리', 'O(n × m)'], ['편집 거리와의 차이', '바꾸기를 안 함']],
  when: 'git이 파일의 달라진 줄을 찾을 때 바로 이 문제를 풀어요. 유전자를 비교할 때도 써요.',
  code: ['for (let i = 1; i <= n; i++)', '  for (let j = 1; j <= m; j++)', '    if (a[i - 1] === b[j - 1])', '      d[i][j] = d[i - 1][j - 1] + 1;', '    else', '      d[i][j] = Math.max(d[i - 1][j], d[i][j - 1]);', '// 오른쪽 아래에서 거꾸로 따라가면 글자가 나옴'],
  make(rand = Math.random) {
    const [a, b] = pickOne([['스피키는울보', '스키는귀요미'], ['볼따구말랑', '볼이말랑해'], ['흐엥흐에엥', '흐에엥흐엥'], ['간식주세요', '간장말고주세요']], rand), r = new Recorder<TableView & { given?: any; ans?: any }>({ ...blank(['없음', ...a], ['없음', ...b], `${a} / ${b}`), given: [a, b] }), v = r.view, d = v.cells;
    for (let j = 0; j <= b.length; j++) d[0][j] = 0;
    for (let i = 0; i <= a.length; i++) d[i][0] = 0;
    r.add('info', 0, '한쪽이 텅 비었으면 같은 글자는 0개예요.');
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      v.at = [i, j];
      v.from = same ? [[i - 1, j - 1]] : [[i - 1, j], [i, j - 1]];
      r.add('cmp', 2, `"${a[i - 1]}"와 "${b[j - 1]}"를 봐요.`, { q: '똑같은 글자인가요?', yes: same });
      d[i][j] = same ? d[i - 1][j - 1]! + 1 : Math.max(d[i - 1][j]!, d[i][j - 1]!);
      r.add('set', same ? 3 : 5, same ? `똑같아요! 대각선에 1을 더해서 ${d[i][j]}이에요.` : `달라요. 위와 왼쪽 중 큰 ${d[i][j]}을 가져와요.`);
    }
    v.at = null; v.from = [];
    let word = '';
    for (let i = a.length, j = b.length; i && j;) if (a[i - 1] === b[j - 1]) { v.path.push([i, j]); word = a[i - 1] + word; i--; j--; } else if (d[i - 1][j]! >= d[i][j - 1]!) i--; else j--;
    v.ans = word;
    r.add('done', 6, `둘 다 가진 글자는 "${word}", ${word.length}글자예요!`);
    return { steps: r.steps };
  },
};

const kadane: Scene<BoardView> = {
  id: 'kadane', name: '최대 부분합', face: 'sobjoy', stage: 'board', again: '다른 일주일', pace: 0.8, tagline: '슬픈 날은 여기서 끊어요',
  story: '날마다 기분 점수를 적었어요. 어디부터 어디까지가 제일 행복한 기간이었을까요? 지금까지의 합이 마이너스라면, 짊어지고 가지 말고 오늘부터 새로 시작해요!',
  idea: ['어제까지의 합에 오늘을 더해봐요.', '그냥 오늘부터 새로 시작하는 게 나으면 끊어요.', '가장 컸던 순간을 기억해요.'],
  facts: [['시간', 'O(n)'], ['추가 메모리', 'O(1)'], ['이름', '카데인 알고리즘']],
  when: '주식을 언제 사서 언제 팔지, 신호가 가장 강한 구간이 어딘지 찾을 때 써요.',
  code: ['let run = a[0], best = a[0];', 'for (let i = 1; i < n; i++) {', '  run = Math.max(a[i], run + a[i]);   // 새로 시작 or 이어가기', '  best = Math.max(best, run);', '}', 'return best;'],
  make(rand = Math.random) {
    const a = Array.from({ length: 10 }, () => between(-7, 8, rand) || 1), r = new Recorder<BoardView>({ rows: [], face: 'sobjoy', given: a }), v = r.view;
    let run = a[0], best = a[0], s = 0, keep = [0, 0];
    const show = (i: number) => { v.rows = [{ name: '날마다의 기분', cells: a.map((t, x) => ({ t, s: `${x + 1}일`, k: (x === i ? 'at' : x >= s && x < i ? 'from' : '') as Tone })) }]; v.say = `이어온 합 ${run}, 제일 행복했던 합 ${best}`; };
    show(0);
    r.add('info', 0, '첫날부터 시작해요. 노란색이 지금 이어가는 기간이에요.');
    for (let i = 1; i < a.length; i++) {
      const cut = run < 0;
      show(i);
      r.add('cmp', 2, `${i + 1}일의 기분은 ${a[i]}점. 어제까지 이어온 합은 ${run}점이에요.`, { q: '끊고 오늘부터 새로 시작할까요?', yes: cut });
      if (cut) { run = a[i]; s = i; } else run += a[i];
      const up = run > best;
      if (up) { best = run; keep = [s, i]; }
      show(i);
      r.add('set', up ? 3 : 2, `${cut ? '슬픈 건 두고 새로 시작해요!' : '계속 이어가요.'} 지금 합은 ${run}점이에요.${up ? ' 새 기록이에요!' : ''}`);
    }
    v.rows[0].cells.forEach((c, x) => { c.k = x >= keep[0] && x <= keep[1] ? 'good' : 'dim'; });
    v.ans = { best, sum: a.slice(keep[0], keep[1] + 1).reduce((x, y) => x + y) };
    v.face = 'laugh';
    r.add('done', 5, `${keep[0] + 1}일부터 ${keep[1] + 1}일까지가 제일 행복했어요. 합은 ${best}점!`);
    return { steps: r.steps };
  },
};

const meeting: Scene<BoardView> = {
  id: 'meeting', name: '놀이방 예약', face: 'content', stage: 'board', again: '다른 예약들', pace: 0.6, tagline: '빨리 끝나는 놀이부터 넣어요',
  story: '놀이방은 하나인데 놀고 싶은 스피키는 많아요. 시간이 겹치면 싸워요! 최대한 많은 놀이를 넣으려면 일찍 "끝나는" 놀이부터 고르면 돼요. 짧은 놀이부터가 아니에요!',
  idea: ['끝나는 시간이 빠른 순서로 세워요.', '앞의 놀이가 끝난 뒤에 시작하면 넣어요.', '겹치면 미안하지만 건너뛰어요.'],
  facts: [['시간', 'O(n log n)'], ['방법', '그리디'], ['왜 맞나요', '일찍 끝날수록 뒤에 자리가 많이 남음']],
  when: '회의실, 상영관, 기계 사용 시간처럼 자리가 하나일 때 써요. 놀이마다 가치가 다르면 동적 계획법으로 풀어야 해요.',
  code: ['plays.sort((a, b) => a.end - b.end);', 'let free = 0;', 'for (const p of plays)', '  if (p.start >= free) {', '    chosen.push(p);', '    free = p.end;', '  }'],
  make(rand = Math.random) {
    const names = shuffle(['낮잠', '숨바꼭질', '간식', '그림', '블록', '노래', '인형극'], rand).slice(0, 6), plays = names.map(name => { const s = between(0, 9, rand); return { name, s, e: Math.min(12, s + between(1, 4, rand)), k: '' as Tone }; }).sort((x, y) => x.e - y.e), r = new Recorder<BoardView>({ rows: [], given: plays.map(p => [p.s, p.e]) }), v = r.view;
    let free = 0, n = 0;
    const show = () => { v.rows = plays.map(p => ({ cells: [{ t: p.name, k: p.k }, ...Array.from({ length: 12 }, (_, h) => ({ t: h >= p.s && h < p.e ? '●' : '', k: (h >= p.s && h < p.e ? p.k || 'b' : h < free ? 'dim' : '') as Tone }))] })); v.say = `놀이방은 ${free}시부터 비어요. 예약 ${n}개`; };
    show();
    r.add('info', 0, '일찍 끝나는 순서로 세웠어요. 칸 하나가 한 시간이에요.');
    for (const p of plays) {
      const ok = p.s >= free;
      p.k = 'at';
      show();
      r.add('cmp', 3, `"${p.name}" 놀이는 ${p.s}시에 시작해서 ${p.e}시에 끝나요.`, { q: '넣을 수 있을까요?', yes: ok });
      p.k = ok ? 'good' : 'bad';
      if (ok) { free = p.e; n++; }
      show();
      r.add('set', ok ? 4 : 3, ok ? '안 겹쳐요! 예약 완료.' : '앞 놀이랑 겹쳐요. 흐엥, 다음에 놀아요.');
    }
    v.ans = n;
    r.add('done', 6, `${n}개나 넣었어요! 어떻게 골라도 이보다 많이는 못 넣어요.`);
    return { steps: r.steps };
  },
};

const huffman: Scene<GraphView> = {
  id: 'huffman', name: '허프만 부호', face: 'delight', stage: 'graph', again: '다른 말', pace: 0.6, tagline: '자주 하는 말은 짧게!',
  story: '스피키는 "흐"를 엄청 많이 말해요. 그러니까 "흐"는 짧은 암호로, 가끔 하는 말은 긴 암호로 바꾸면 편지가 짧아져요! 제일 적게 나온 둘을 묶고, 또 묶으면 암호가 만들어져요.',
  idea: ['글자마다 몇 번 나왔는지 세요.', '가장 적은 둘을 꺼내 하나로 묶어요.', '하나만 남을 때까지 반복하고, 왼쪽은 0, 오른쪽은 1을 붙여요.'],
  facts: [['시간', 'O(k log k)'], ['k는', '글자 종류의 수'], ['성질', '어떤 암호도 다른 암호의 앞부분이 아님']],
  when: 'ZIP, PNG, JPEG 안에서 지금도 쓰여요. 글자마다 부호를 하나씩 줄 때는 이보다 짧게 만들 수 없어요.',
  code: ['const pq = letters.map(c => new Node(c, count[c]));', 'while (pq.length > 1) {', '  const a = pq.popMin(), b = pq.popMin();', '  pq.push(new Node(a, b, a.count + b.count));', '}', '// 왼쪽은 0, 오른쪽은 1을 붙이며 내려가기'],
  make(rand = Math.random) {
    const text = pickOne(['흐흐흐흐흐엥엥엥스피키키', '스피키스피키흐엥흐엥흐', '볼따구볼볼볼따따말랑말랑', '우우우우우우앙앙앙흐흐엥'], rand), count = new Map<string, number>();
    for (const c of text) count.set(c, (count.get(c) ?? 0) + 1);
    const N = [...count].map(([t, n]) => ({ t, n, l: -1, r: -1 })), code: Record<string, string> = {}, r = new Recorder<GraphView>({ nodes: [], edges: [], given: text }), v = r.view;
    let pq = N.map((_, i) => i);
    const sort = () => pq.sort((a, b) => N[a].n - N[b].n || a - b);
    const show = (hot: number[] = [], k: Tone = 'at', bits = false) => {
      const at: { x: number; y: number }[] = [], ids: number[] = [], edges: GraphView['edges'] = [];
      let leaf = 0;
      const depth = (i: number): number => (N[i].l < 0 ? 0 : 1 + Math.max(depth(N[i].l), depth(N[i].r))), top = Math.max(...pq.map(depth), 1), gap = Math.min(110, 420 / top);
      const walk = (i: number): number => { const xs = N[i].l < 0 ? [] : [walk(N[i].l), walk(N[i].r)], x = xs.length ? (xs[0] + xs[1]) / 2 : leaf++; at[i] = { x, y: 500 - depth(i) * gap }; ids.push(i); return x; };
      pq.forEach(walk);
      v.nodes = ids.map(i => ({ x: 30 + ((at[i].x + 0.5) * 540) / leaf, y: at[i].y, t: N[i].t || N[i].n, s: N[i].t ? (bits ? code[N[i].t] : `${N[i].n}번`) : '', k: hot.includes(i) ? k : N[i].t ? 'c' : '', small: true }));
      ids.forEach((i, x) => { if (N[i].l >= 0) edges.push({ a: x, b: ids.indexOf(N[i].l), w: 0 }, { a: x, b: ids.indexOf(N[i].r), w: 1 }); });
      v.edges = edges;
    };
    sort();
    show();
    v.say = text;
    r.add('info', 0, `"${text}"에 나온 글자를 세어봤어요.`);
    while (pq.length > 1) {
      const [a, b] = pq, far = pickOne(pq.slice(1), rand);
      show([a, b]);
      r.add('cmp', 2, `제일 적은 둘을 골라요. ${N[a].n}번짜리와 ${N[b].n}번짜리예요.`, { q: `맨 처음 고른 ${N[a].n}번짜리의 짝은 ${N[far].n}번짜리인가요?`, yes: N[far].n === N[b].n });
      pq = pq.slice(2);
      const x = N.push({ t: '', n: N[a].n + N[b].n, l: a, r: b }) - 1;
      pq.push(x);
      sort();
      show([x], 'good');
      r.add('swap', 3, `둘을 묶어서 ${N[x].n}번짜리로 만들었어요. 다시 줄을 서요.`);
    }
    const name = (i: number, s: string) => { if (N[i].l < 0) code[N[i].t] = s; else { name(N[i].l, `${s}0`); name(N[i].r, `${s}1`); } };
    name(pq[0], '');
    show([], '', true);
    const bits = [...text].reduce((s, c) => s + code[c].length, 0), plain = text.length * Math.ceil(Math.log2(count.size));
    v.say = `${bits}비트 (똑같은 길이로 쓰면 ${plain}비트)`;
    v.ans = { code, bits };
    r.add('done', 5, `완성! 많이 나온 글자일수록 암호가 짧아요. 모두 ${bits}비트예요.`);
    return { steps: r.steps };
  },
};
export const OPTIMIZE_MORE: Scene[] = [fib, kadane, meeting, lis, lcs, huffman];

const floyd: Scene<TableView> = {
  id: 'floyd', name: '플로이드-워셜', face: 'dumb', stage: 'table', again: '새 지도', pace: 1.8, tagline: '들렀다 가면 더 빨라요?',
  story: '모든 마을에서 모든 마을까지의 가장 싼 값을 한꺼번에 알고 싶어요. 욕심쟁이 아니에요! "이 마을에 들렀다 가면 더 싸요?"를 마을마다 물어보면 표가 저절로 완성돼요.',
  idea: ['바로 가는 길의 값만 표에 적어요.', '들를 마을 k를 하나 정해요.', '모든 칸에서 k를 들르는 게 싼지 비교하고, k를 바꿔 반복해요.'],
  facts: [['시간', 'O(V³)'], ['추가 메모리', 'O(V²)'], ['마이너스 길', '괜찮음 (끝없이 버는 고리만 없으면)']],
  when: '마을이 몇백 개 이하이고 모든 쌍의 답이 필요할 때 써요. 코드가 다섯 줄이라 외우기도 쉬워요!',
  code: ['for (let k = 0; k < n; k++)          // 들를 마을', '  for (let i = 0; i < n; i++)', '    for (let j = 0; j < n; j++)', '      if (d[i][k] + d[k][j] < d[i][j])', '        d[i][j] = d[i][k] + d[k][j];'],
  make(rand = Math.random) {
    const T = ['가', '나', '다', '라', '마'], n = 5, r = new Recorder<TableView & { given?: any; ans?: any }>(blank(T, T, '세로 마을에서 가로 마을까지')), v = r.view, d = v.cells;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) d[i][j] = i === j ? 0 : j === (i + 1) % n || rand() < 0.3 ? between(1, 9, rand) : null;
    v.given = structuredClone(d);
    r.add('info', 0, '바로 가는 길의 값이에요. 빈칸은 바로 가는 길이 없어요.');
    for (let k = 0; k < n; k++) {
      v.at = null; v.from = [];
      v.label = `${T[k]} 마을에 들렀다 가면?`;
      r.add('read', 0, `이번에는 ${T[k]} 마을에 들렀다 가볼게요.`);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        if (i === j || i === k || j === k || d[i][k] === null || d[k][j] === null) continue;
        const via = d[i][k]! + d[k][j]!, less = d[i][j] === null || via < d[i][j]!;
        v.at = [i, j]; v.from = [[i, k], [k, j]];
        r.add('cmp', 3, `${T[i]}에서 ${T[j]}까지, 들르면 ${d[i][k]} + ${d[k][j]} = ${via}. 지금은 ${d[i][j] === null ? '길이 없어요' : `${d[i][j]}이에요`}.`, { q: '들르는 게 더 싼가요?', yes: less });
        if (less) { d[i][j] = via; r.add('set', 4, `${via}으로 고쳐 적었어요!`); }
      }
    }
    v.at = null; v.from = []; v.label = '모든 마을 사이의 가장 싼 값';
    v.ans = structuredClone(d);
    r.add('done', 4, '표가 완성됐어요! 어디서 어디로 가든 보기만 하면 돼요.');
    return { steps: r.steps };
  },
};
export const FLOYD = floyd;

/* ───────── 문자열 ───────── */
const CASES = [['스피스피스피키흐엥', '스피키'], ['흐엥흐엥흐에엥', '흐에엥'], ['볼따볼볼따구볼따', '볼따구'], ['엥흐엥흐흐엥엥', '흐흐엥']];
const CODE: Record<string, number> = { 스: 1, 피: 2, 키: 3, 흐: 4, 엥: 5, 에: 6, 볼: 7, 따: 8, 구: 9 };
const rabin: Scene<BoardView> = {
  id: 'rabin', name: '라빈-카프', face: 'evil', stage: 'board', again: '다른 문장', pace: 0.8, tagline: '글자 대신 지문을 봐요',
  story: '긴 말을 한 글자씩 비교하기 귀찮아요. 말마다 숫자 지문을 만들어서 지문만 비교하면 한 번에 끝나요! 옆으로 한 칸 갈 때도, 빠진 글자를 빼고 들어온 글자를 더하면 돼요.',
  idea: ['찾는 말의 지문을 계산해요.', '문장에서 같은 길이만큼 잘라 지문을 비교해요.', '지문이 같으면 진짜인지 글자를 확인해요.'],
  facts: [['평균', 'O(n + m)'], ['가장 나쁠 때', 'O(n × m)'], ['장점', '여러 말을 한꺼번에 찾기 쉬움']],
  when: '베낀 글 찾기처럼 많은 문장 조각을 한꺼번에 비교할 때 써요. 지문이 우연히 같을 수 있으니 확인을 꼭 하세요!',
  code: ['const want = hash(pat); let h = hash(t.slice(0, m));', 'for (let s = 0; s + m <= n; s++) {', '  if (h === want && t.slice(s, s + m) === pat) return s;', '  // 맨 앞 글자를 빼고, 한 자리 올리고, 새 글자를 더하기', '  h = ((h - val(t[s]) * top) * 10 + val(t[s + m])) % 13;', '}'],
  make(rand = Math.random) {
    const [text, pat] = pickOne(CASES, rand), m = pat.length, mod = 13, hash = (s: string) => [...s].reduce((h, c) => (h * 10 + CODE[c]) % mod, 0), want = hash(pat), r = new Recorder<BoardView>({ rows: [], face: 'evil', given: [text, pat] }), v = r.view;
    const show = (s: number, k: Tone) => { v.rows = [{ name: '문장 (아래는 글자의 숫자)', cells: [...text].map((t, i) => ({ t, s: CODE[t], k: i >= s && i < s + m ? k : '' as Tone })) }, { name: '찾는 말', cells: [...[...pat].map(t => ({ t, s: CODE[t] })), { t: `지문 ${want}`, k: 'c' as Tone }] }]; };
    show(-9, '');
    r.add('info', 0, `글자마다 숫자를 붙였어요. "${pat}"의 지문은 13으로 나눈 나머지, ${want}이에요.`);
    for (let s = 0; s + m <= text.length; s++) {
      const h = hash(text.slice(s, s + m)), hit = h === want, real = text.slice(s, s + m) === pat;
      show(s, 'at');
      r.add('cmp', 2, `${s + 1}번째 글자부터 자른 "${text.slice(s, s + m)}"의 지문은 ${h}이에요.`, { q: '지문이 똑같나요?', yes: hit });
      if (hit && real) { show(s, 'good'); v.ans = s; v.face = 'laugh'; r.add('done', 2, '글자까지 확인했어요. 진짜예요! 찾았어요!'); return { steps: r.steps }; }
      show(s, hit ? 'bad' : 'from');
      r.add('swap', hit ? 2 : 4, hit ? '지문은 같은데 글자가 달라요! 닮은 지문에 속을 뻔했어요. 다음으로!' : '달라요. 맨 앞 글자를 빼고 새 글자를 더하면 다음 지문이 바로 나와요.');
    }
    v.ans = -1;
    r.add('info', 5, '그런 말은 없었어요.');
    return { steps: r.steps, happy: false };
  },
};

const zed: Scene<BoardView> = {
  id: 'z', name: 'Z 알고리즘', face: 'sigh', stage: 'board', again: '다른 말', pace: 1.4, tagline: '처음이랑 얼마나 똑같아요?',
  story: '글자 자리마다 "여기서부터 맨 앞이랑 몇 글자나 똑같아요?"를 적어요. 이미 똑같다고 확인한 상자 안이라면, 앞쪽에 적어둔 답을 베껴 쓰면 돼요. 베끼는 거 아니에요, 재활용이에요!',
  idea: ['맨 앞과 똑같은 상자 [l, r)를 기억해요.', '상자 안이면 앞에 적은 값을 가져와요. 상자 끝은 넘지 않게요.', '거기서부터 한 글자씩 더 맞춰봐요.'],
  facts: [['시간', 'O(n)'], ['추가 메모리', 'O(n)'], ['글자 비교', '많아야 2n번쯤']],
  when: '"찾는말#문장"으로 이어 붙여 Z를 구하면, 값이 찾는 말의 길이인 곳이 전부 답이에요. KMP와 하는 일이 비슷해요.',
  code: ['let l = 0, r = 0;', 'for (let i = 1; i < n; i++) {', '  if (i < r) z[i] = Math.min(r - i, z[i - l]);  // 재활용', '  while (i + z[i] < n && s[z[i]] === s[i + z[i]])', '    z[i]++;', '  if (i + z[i] > r) { l = i; r = i + z[i]; }', '}'],
  make(rand = Math.random) {
    const s = pickOne(['스피스피키스피', '흐흐엥흐흐엥흐', '볼따볼따구볼따', '엥엥엥흐엥엥'], rand), n = s.length, z: number[] = Array(n).fill(0), rec = new Recorder<BoardView>({ rows: [], face: 'sigh', given: s }), v = rec.view;
    let l = 0, r = 0;
    const show = (i: number, len = 0, k: Tone = 'from', bad = false) => { v.rows = [{ name: '글자', cells: [...s].map((t, x) => ({ t, k: (bad && (x === i + len || x === len) ? 'bad' : x === i && !len ? 'at' : x >= i && x < i + len ? 'good' : x < len ? k : '') as Tone })) }, { name: '맨 앞과 똑같은 길이', cells: z.map((t, x) => ({ t: x === 0 ? '-' : x <= i ? t : '', k: x === i ? 'at' : x >= l && x < r && x < i ? 'c' : '' as Tone })) }]; v.say = r ? `똑같은 상자: ${l + 1}번째부터 ${r}번째까지` : '똑같은 상자: 아직 없음'; };
    show(-1);
    rec.add('info', 0, '맨 앞 글자는 자기 자신이라 안 적어요. 두 번째부터!');
    for (let i = 1; i < n; i++) {
      show(i);
      rec.add('cmp', 2, `${i + 1}번째 글자 "${s[i]}" 차례예요.`, { q: '똑같은 상자 안에 있어서 재활용할 수 있나요?', yes: i < r });
      if (i < r) { z[i] = Math.min(r - i, z[i - l]); show(i, z[i]); rec.add('set', 2, `상자의 ${i - l + 1}번째 자리와 같은 글자예요. 거기 답을 베껴서 ${z[i]}부터 시작!`); }
      for (;;) {
        const len = z[i], ok = i + len < n && s[len] === s[i + len];
        if (i + len >= n) { show(i, len); rec.add('info', 3, '글자가 끝나서 더 못 봐요.'); break; }
        show(i, len, 'from', !ok);
        rec.add('read', 3, ok ? `"${s[len]}"와 "${s[i + len]}", 똑같아요!` : `"${s[len]}"와 "${s[i + len]}"는 달라요. 여기까지예요.`);
        if (!ok) break;
        z[i]++;
      }
      if (i + z[i] > r) { l = i; r = i + z[i]; if (z[i]) { show(i, z[i]); rec.add('set', 5, `${z[i]}글자가 똑같아요. 이 상자를 기억해둘게요!`); } }
    }
    show(n);
    v.ans = [...z];
    v.face = 'laugh';
    rec.add('done', 6, '다 적었어요! 한 번 확인한 글자는 다시 안 봤어요.');
    return { steps: rec.steps };
  },
};

const manacher: Scene<BoardView> = {
  id: 'manacher', name: '마나커', face: 'moved', stage: 'board', again: '다른 말', pace: 1.2, tagline: '거울아 거울아, 몇 글자니?',
  story: '거꾸로 읽어도 똑같은 말 중 제일 긴 걸 찾아요. 글자마다 양쪽으로 벌려보는데, 이미 찾은 큰 거울 속이라면 반대편에 적힌 답을 비춰 볼 수 있어요. 신기하죠?',
  idea: ['글자 사이에 #을 끼워 짝수 길이도 똑같이 다뤄요.', '큰 거울 안이면 반대편의 답에서 시작해요.', '양쪽으로 더 벌려보고, 더 멀리 가면 거울을 바꿔요.'],
  facts: [['시간', 'O(n)'], ['하나씩 벌려보면', 'O(n²)'], ['추가 메모리', 'O(n)']],
  when: '가장 긴 회문을 아주 긴 글에서 찾을 때 써요. 짧은 글이면 그냥 벌려보는 방법도 충분해요.',
  code: ["const t = '#' + [...s].join('#') + '#';", 'let mid = 0, right = 0;', 'for (let i = 0; i < t.length; i++) {', '  if (i < right) p[i] = Math.min(right - i, p[2 * mid - i]);', '  while (t[i - p[i] - 1] && t[i - p[i] - 1] === t[i + p[i] + 1])', '    p[i]++;', '  if (i + p[i] > right) { mid = i; right = i + p[i]; }', '}'],
  make(rand = Math.random) {
    const s = pickOne(['흐엥엥흐키', '스기러기러', '피키키피스', '볼따볼따구'], rand), t = `#${[...s].join('#')}#`, p: number[] = Array(t.length).fill(0), r = new Recorder<BoardView>({ rows: [], face: 'moved', given: s }), v = r.view;
    let mid = 0, right = 0;
    const show = (i: number, tone: Tone = 'good', from = -1) => { v.rows = [{ name: '글자', cells: [...t].map((c, x) => ({ t: c, k: (x === i ? 'at' : Math.abs(x - i) <= p[i] && i >= 0 ? tone : x >= 2 * mid - right && x <= right && right ? 'b' : '') as Tone })) }, { name: '양쪽으로 벌린 길이', cells: p.map((c, x) => ({ t: x <= i ? c : '', k: (x === i ? 'at' : x === from ? 'from' : '') as Tone })) }]; };
    show(-1);
    r.add('info', 0, '글자 사이마다 #을 끼웠어요. 파란 곳은 지금까지 제일 멀리 간 거울이에요.');
    for (let i = 0; i < t.length; i++) {
      const inside = i < right, twin = 2 * mid - i;
      show(i, 'good', inside ? twin : -1);
      r.add('cmp', 3, `${i + 1}번째 "${t[i]}"를 가운데로 놓아요.`, { q: '거울 속이라 반대편 답을 쓸 수 있나요?', yes: inside });
      if (inside) { p[i] = Math.min(right - i, p[twin]); show(i, 'from', twin); r.add('set', 3, `반대편에는 ${p[twin]}이라고 적혀 있어요. 거울 밖은 모르니까 ${p[i]}부터 시작해요.`); }
      const was = p[i];
      while (i - p[i] - 1 >= 0 && i + p[i] + 1 < t.length && t[i - p[i] - 1] === t[i + p[i] + 1]) p[i]++;
      const far = i + p[i] > right;
      if (far) { mid = i; right = i + p[i]; }
      show(i);
      r.add(p[i] > was ? 'swap' : 'read', p[i] > was ? 5 : 4, p[i] > was ? `양쪽이 똑같아서 ${p[i]}까지 벌렸어요!${far ? ' 거울도 여기로 바꿔요.' : ''}` : '더는 안 벌어져요.');
    }
    const best = p.indexOf(Math.max(...p)), word = [...t].slice(best - p[best], best + p[best] + 1).filter(c => c !== '#').join('');
    show(best);
    v.ans = word;
    v.face = 'laugh';
    r.add('done', 7, `제일 긴 거울 말은 "${word}", ${word.length}글자예요!`);
    return { steps: r.steps };
  },
};

const suffix: Scene<BoardView> = {
  id: 'suffix', name: '접미사 배열', face: 'content', stage: 'board', again: '다른 말', pace: 1, tagline: '꼬리를 전부 가나다순으로',
  story: '말의 꼬리를 전부 모아요. "스피키"면 "스피키", "피키", "키"예요. 이걸 가나다순으로 세워두면, 어떤 말이든 이분 탐색으로 금방 찾아요!',
  idea: ['모든 꼬리의 시작 자리를 적어요.', '첫 글자로 등수를 매기고, 1, 2, 4글자씩 늘려가며 다시 매겨요.', '등수가 모두 달라지면 끝!'],
  facts: [['이 방법', 'O(n log² n)'], ['만든 뒤 찾기', 'O(m log n)'], ['더 빠른 방법', 'O(n)도 있음']],
  when: '똑같은 글을 여러 번 검색할 때, 가장 길게 반복된 부분을 찾을 때, 유전자를 뒤질 때 써요.',
  code: ['let rank = [...s].map(c => c.charCodeAt(0));', 'for (let k = 1; ; k *= 2) {', '  const key = i => [rank[i], rank[i + k] ?? -1];', '  sa.sort((i, j) => compare(key(i), key(j)));', '  rank = newRanks(sa, key);          // 같은 열쇠는 같은 등수', '  if (rank[sa.at(-1)] === n - 1) break;', '}'],
  make(rand = Math.random) {
    const s = pickOne(['흐엥흐엥흐', '스피키스피', '볼따볼따구', '키스피키피'], rand), n = s.length, r = new Recorder<BoardView>({ rows: [], given: s }), v = r.view;
    let rank = [...s].map(c => c.charCodeAt(0)), sa = rank.map((_, i) => i);
    const show = (ranks: boolean, len: number) => { v.rows = sa.map((i, x) => ({ cells: [{ t: `${i + 1}번째부터`, k: 'dim' }, ...[...s.slice(i)].map((t, y) => ({ t, k: (y < len ? 'from' : '') as Tone })), ...(ranks ? [{ t: `${rank[i] + 1}등`, k: (sa.some((j, y) => y !== x && rank[j] === rank[i]) ? 'bad' : 'good') as Tone }] : [])] })); };
    show(false, 0);
    r.add('info', 0, `"${s}"의 꼬리는 모두 ${n}개예요. 아직 뒤죽박죽이에요.`);
    for (let k = 0; ; k = k ? k * 2 : 1) {
      const old = [...rank], key = (i: number) => [old[i], k ? old[i + k] ?? -1 : 0], cmp = (i: number, j: number) => key(i)[0] - key(j)[0] || key(i)[1] - key(j)[1];
      sa = [...sa].sort(cmp);
      const next: number[] = [];
      sa.forEach((i, x) => { next[i] = x && !cmp(sa[x - 1], i) ? next[sa[x - 1]] : x; });
      rank = next;
      const len = k ? k * 2 : 1, done = new Set(rank).size === n;
      show(false, len);
      r.add('swap', 3, `앞의 ${len}글자만 보고 가나다순으로 세웠어요.${k ? ` 앞 ${k}글자와 뒤 ${k}글자의 등수를 이미 알아서 금방 해요!` : ''}`);
      show(true, len);
      r.add('cmp', 5, '똑같으면 같은 등수예요. 빨간색은 아직 공동 등수예요.', { q: '전부 다른 등수가 됐나요?', yes: done });
      if (done) break;
    }
    v.ans = [...sa];
    r.add('done', 6, '꼬리를 전부 가나다순으로 세웠어요. 사전처럼 찾으면 돼요!');
    return { steps: r.steps };
  },
};
export const STRINGS_MORE: Scene[] = [rabin, zed, manacher, suffix];
