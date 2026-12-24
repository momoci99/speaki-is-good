import { Tracer } from './trace.ts';
import type { Face } from './assets.ts';

export interface Sort {
  id: string;
  name: string;
  en: string;
  face: Face;
  tagline: string;
  story: string;
  idea: string[];
  best: string;
  avg: string;
  worst: string;
  space: string;
  stable: boolean;
  when: string;
  code: string[];
  run: (t: Tracer) => void;
  endless?: boolean;
}

// 화면에는 1번부터 보여준다.
const no = (v: number) => `${v + 1}번`;

const selection: Sort = {
  id: 'selection', name: '선택 정렬', en: 'Selection Sort', face: 'proud',
  tagline: '제일 작은 조각을 골라 맨 앞에 딱!',
  story: '스피키는 신중해요. 남은 조각을 끝까지 전부 살펴본 다음에야 딱 하나를 골라요. 벌써 다 맞춰져 있어도 또 끝까지 살펴봐요. 대충 고르지 마세요!',
  idea: ['아직 안 맞춘 조각 중 가장 작은 번호를 찾아요.', '그 조각을 맨 앞자리와 바꿔요.', '한 칸 뒤에서 다시 시작해요.'],
  best: 'n²', avg: 'n²', worst: 'n²', space: '1', stable: false,
  when: '교환이 많아야 n-1번이에요. 비교는 싸고 옮기기는 비쌀 때 어울려요.',
  code: [
    'for (let i = 0; i < n - 1; i++) {',
    '  let min = i;',
    '  for (let j = i + 1; j < n; j++)',
    '    if (a[j] < a[min])',
    '      min = j;',
    '  if (min !== i) swap(a, i, min);',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    for (let i = 0; i < n - 1; i++) {
      t.range = [i, n - 1];
      let m = i;
      t.pivot = m;
      t.info(1, `${i + 1}번째 자리의 주인을 찾아요. 일단 ${no(a[i])} 조각을 최솟값으로 둬요.`);
      for (let j = i + 1; j < n; j++) {
        const less = a[j] < a[m];
        t.cmp(m, j, 3, `지금까지의 최솟값 ${no(a[m])}과 ${no(a[j])}을 비교해요.`, '최솟값이 새로 바뀔까요?', less);
        if (less) {
          m = j;
          t.pivot = m;
          t.info(4, `${no(a[j])}이 더 작아요. 최솟값을 바꿔요.`);
        }
      }
      t.pivot = -1;
      if (m !== i) t.swap(i, m, 5, `최솟값 ${no(a[m])}을 ${i + 1}번째 자리로 옮겨요. 여기는 이제 확정!`);
    }
  },
};

const insertion: Sort = {
  id: 'insertion', name: '삽입 정렬', en: 'Insertion Sort', face: 'squeeze',
  tagline: '비집고 들어갈 틈을 찾아 꾸욱',
  story: '새 조각이 오면 줄 선 조각들 사이로 볼따구를 꾸욱 들이밀어요. 앞에 큰 조각이 있으면 계속 밀고, 작은 조각을 만나면 거기 멈춰요. 새치기 아니에요, 자리 찾는 거예요!',
  idea: ['왼쪽은 이미 순서가 맞는 줄이라고 생각해요.', '다음 조각을 뽑아 왼쪽으로 밀어요.', '자기보다 작은 조각을 만나면 멈춰요.'],
  best: 'n', avg: 'n²', worst: 'n²', space: '1', stable: true,
  when: '거의 정렬된 데이터나 아주 작은 배열에서 빨라요. 실제 정렬 라이브러리도 작은 구간에 자주 써요.',
  code: [
    'for (let i = 1; i < n; i++) {',
    '  let j = i;',
    '  while (j > 0 && a[j - 1] > a[j]) {',
    '    swap(a, j - 1, j);',
    '    j--;',
    '  }',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    for (let i = 1; i < n; i++) {
      t.range = [0, i];
      t.info(1, `${no(a[i])} 조각이 들어갈 자리를 찾아요.`);
      for (let j = i; j > 0; j--) {
        const big = a[j - 1] > a[j];
        t.cmp(j - 1, j, 2, `앞의 ${no(a[j - 1])}이 ${no(a[j])}보다 큰지 봐요.`, '앞으로 한 칸 더 갈까요?', big);
        if (!big) break;
        t.swap(j - 1, j, 3, `${no(a[j - 1])}이 더 크니 자리를 바꾸고 앞으로 나아가요.`);
      }
    }
  },
};

const bubble: Sort = {
  id: 'bubble', name: '버블 정렬', en: 'Bubble Sort', face: 'laugh',
  tagline: '옆자리와 비교, 또 비교, 뽀글뽀글',
  story: '스피키는 바로 옆만 봐요. 순서가 틀리면 바꾸고, 또 옆을 봐요. 한 바퀴 돌면 제일 큰 조각이 거품처럼 뽀글뽀글 맨 뒤로 떠올라요!',
  idea: ['이웃한 두 조각을 비교해요.', '앞이 더 크면 바꿔요.', '한 바퀴 동안 한 번도 안 바꿨다면 끝.'],
  best: 'n', avg: 'n²', worst: 'n²', space: '1', stable: true,
  when: '실전에서는 거의 쓰지 않아요. 대신 정렬을 처음 배울 때 가장 이해하기 쉬워요.',
  code: [
    'for (let end = n - 1; end > 0; end--) {',
    '  let moved = false;',
    '  for (let j = 0; j < end; j++)',
    '    if (a[j] > a[j + 1]) {',
    '      swap(a, j, j + 1);',
    '      moved = true;',
    '    }',
    '  if (!moved) break;',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    for (let end = n - 1; end > 0; end--) {
      t.range = [0, end];
      t.info(1, `처음부터 ${end + 1}번째 자리까지 한 바퀴 돌아요.`);
      let moved = false;
      for (let j = 0; j < end; j++) {
        const big = a[j] > a[j + 1];
        t.cmp(j, j + 1, 3, `이웃한 ${no(a[j])}과 ${no(a[j + 1])}을 비교해요.`, '둘의 자리를 바꿔야 할까요?', big);
        if (big) {
          t.swap(j, j + 1, 4, `${no(a[j])}이 더 크니 뒤로 보내요.`);
          moved = true;
        }
      }
      if (!moved) {
        t.info(7, '한 번도 안 바꿨어요. 이미 다 맞춰졌다는 뜻이니 일찍 끝내요!');
        return;
      }
    }
  },
};

const cocktail: Sort = {
  id: 'cocktail', name: '칵테일 정렬', en: 'Cocktail Shaker Sort', face: 'shake',
  tagline: '왼쪽 오른쪽 왼쪽 오른쪽 흔들흔들',
  story: '한쪽으로만 도는 건 답답해요! 그래서 스피키가 도리도리를 시작했어요. 갈 때는 큰 조각을, 올 때는 작은 조각을 데려와요. 어지러우니까 너무 세게 흔들지 마세요!',
  idea: ['왼쪽에서 오른쪽으로 가며 큰 조각을 뒤로 보내요.', '돌아오며 작은 조각을 앞으로 보내요.', '양 끝을 한 칸씩 좁혀요.'],
  best: 'n', avg: 'n²', worst: 'n²', space: '1', stable: true,
  when: '뒤쪽에 갇힌 작은 값을 버블 정렬보다 빨리 꺼내줘요. 그래도 큰 데이터에는 느려요.',
  code: [
    'let lo = 0, hi = n - 1, moved = true;',
    'while (moved && lo < hi) {',
    '  moved = false;',
    '  for (let j = lo; j < hi; j++)',
    '    if (a[j] > a[j + 1]) { swap(a, j, j + 1); moved = true; }',
    '  hi--;',
    '  for (let j = hi; j > lo; j--)',
    '    if (a[j - 1] > a[j]) { swap(a, j - 1, j); moved = true; }',
    '  lo++;',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    let lo = 0, hi = n - 1, moved = true;
    while (moved && lo < hi) {
      moved = false;
      t.range = [lo, hi];
      t.info(3, '오른쪽으로 출발! 큰 조각을 끝까지 데려가요.');
      for (let j = lo; j < hi; j++) {
        const big = a[j] > a[j + 1];
        t.cmp(j, j + 1, 4, `${no(a[j])}과 ${no(a[j + 1])}을 비교해요.`, '둘의 자리를 바꿔야 할까요?', big);
        if (big) { t.swap(j, j + 1, 4, `${no(a[j])}을 오른쪽으로 보내요.`); moved = true; }
      }
      hi--;
      t.range = [lo, hi];
      t.info(6, '이번엔 왼쪽으로! 작은 조각을 앞으로 데려와요.');
      for (let j = hi; j > lo; j--) {
        const big = a[j - 1] > a[j];
        t.cmp(j - 1, j, 7, `${no(a[j - 1])}과 ${no(a[j])}을 비교해요.`, '둘의 자리를 바꿔야 할까요?', big);
        if (big) { t.swap(j - 1, j, 7, `${no(a[j])}을 왼쪽으로 보내요.`); moved = true; }
      }
      lo++;
    }
  },
};

const shell: Sort = {
  id: 'shell', name: '셸 정렬', en: 'Shell Sort', face: 'delight',
  tagline: '멀리 있는 친구부터 대충 맞추기',
  story: '한 칸씩 밀고 가기 귀찮아요. 그래서 성큼성큼 뛰어요! 처음엔 크게, 점점 좁게 뛰어요. 마지막에 한 칸 간격이 되면 벌써 거의 다 맞아 있어요.',
  idea: ['간격(gap)을 배열의 절반으로 잡아요.', '간격만큼 떨어진 조각끼리 삽입 정렬해요.', '간격을 반으로 줄이며 1이 될 때까지 반복해요.'],
  best: 'n log n', avg: '간격에 따라 다름', worst: 'n²', space: '1', stable: false,
  when: '추가 메모리 없이 삽입 정렬보다 훨씬 빨라요. 코드가 짧아 임베디드 환경에서도 쓰여요.',
  code: [
    'for (let gap = n >> 1; gap > 0; gap >>= 1)',
    '  for (let i = gap; i < n; i++) {',
    '    let j = i;',
    '    while (j >= gap && a[j - gap] > a[j]) {',
    '      swap(a, j - gap, j);',
    '      j -= gap;',
    '    }',
    '  }',
  ],
  run(t) {
    const { a, n } = t;
    for (let gap = n >> 1; gap > 0; gap >>= 1) {
      t.info(0, `간격을 ${gap}칸으로 잡아요.${gap === 1 ? ' 마지막 마무리예요!' : ''}`);
      for (let i = gap; i < n; i++) {
        for (let j = i; j >= gap; j -= gap) {
          const big = a[j - gap] > a[j];
          t.cmp(j - gap, j, 3, `${gap}칸 떨어진 ${no(a[j - gap])}과 ${no(a[j])}을 비교해요.`, '둘의 자리를 바꿔야 할까요?', big);
          if (!big) break;
          t.swap(j - gap, j, 4, `${no(a[j - gap])}을 ${gap}칸 뒤로 성큼 보내요.`);
        }
      }
    }
  },
};

const merge: Sort = {
  id: 'merge', name: '병합 정렬', en: 'Merge Sort', face: 'moved',
  tagline: '쪼갠 다음, 사이좋게 합치기',
  story: '조각을 다른 곳에 베껴뒀다가 다시 써넣어서, 중간에 스피키가 여러 마리로 보여요. 작은 스피키 둘이 만나면 큰 스피키 하나가 돼요. 싸우지 말고 사이좋게 합치세요!',
  idea: ['반으로 나누고, 한 조각이 될 때까지 또 나눠요.', '정렬된 두 줄의 맨 앞끼리 비교해요.', '작은 쪽부터 차례로 써넣어 합쳐요.'],
  best: 'n log n', avg: 'n log n', worst: 'n log n', space: 'n', stable: true,
  when: '어떤 입력이든 속도가 일정하고 순서도 보존해요. 메모리에 다 못 올리는 큰 데이터 정렬의 기본이에요.',
  code: [
    'function sort(lo, hi) {            // [lo, hi)',
    '  if (hi - lo < 2) return;',
    '  const mid = (lo + hi) >> 1;',
    '  sort(lo, mid); sort(mid, hi);',
    '  const L = a.slice(lo, mid), R = a.slice(mid, hi);',
    '  let i = 0, j = 0;',
    '  for (let k = lo; k < hi; k++)',
    '    if (j >= R.length || (i < L.length && L[i] <= R[j]))',
    '      a[k] = L[i++];',
    '    else a[k] = R[j++];',
    '}',
  ],
  run(t) {
    const { a } = t;
    const go = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      go(lo, mid);
      go(mid, hi);
      t.range = [lo, hi - 1];
      const L = a.slice(lo, mid), R = a.slice(mid, hi);
      t.copy = { L, R, i: 0, j: 0 };
      t.info(4, `${lo + 1}~${mid}번째 줄과 ${mid + 1}~${hi}번째 줄을 복사해 두고 합쳐요.`);
      let i = 0, j = 0;
      for (let k = lo; k < hi; k++) {
        t.copy = { L, R, i, j };
        if (i < L.length && j < R.length)
          t.cmp(k, k, 7, `왼쪽 줄의 ${no(L[i])}과 오른쪽 줄의 ${no(R[j])} 중 작은 쪽을 골라요.`, '왼쪽 줄의 조각이 먼저 나갈까요?', L[i] <= R[j]);
        if (j >= R.length || (i < L.length && L[i] <= R[j])) {
          t.copy = { L, R, i: i + 1, j };
          t.set(k, L[i], 8, `왼쪽 줄의 ${no(L[i])}을 ${k + 1}번째 자리에 써요.`);
          i++;
        } else {
          t.copy = { L, R, i, j: j + 1 };
          t.set(k, R[j], 9, `오른쪽 줄의 ${no(R[j])}을 ${k + 1}번째 자리에 써요.`);
          j++;
        }
      }
    };
    go(0, t.n);
  },
};

const quick: Sort = {
  id: 'quick', name: '퀵 정렬', en: 'Quick Sort', face: 'evil',
  tagline: '기준 하나로 편 가르기',
  story: '스피키가 조각 하나를 콕 집어요. "너보다 작으면 왼쪽, 크면 오른쪽!" 갈라진 편 안에서 또 편을 갈라요. 엄청 빠르지만, 기준을 잘못 집으면 스피키가 울어요.',
  idea: ['기준(피벗) 조각을 하나 골라요.', '기준보다 작은 조각을 왼쪽으로 모은다.', '기준의 왼쪽과 오른쪽을 각각 다시 정렬해요.'],
  best: 'n log n', avg: 'n log n', worst: 'n²', space: '평균 O(log n), 최악 O(n)', stable: false,
  when: '평균적으로 매우 빠르고 메모리도 적게 써요. 기준이 계속 최솟값이나 최댓값으로 걸리면 n²이 돼요.',
  code: [
    'function sort(lo, hi) {            // [lo, hi]',
    '  if (lo >= hi) return;',
    '  swap(a, (lo + hi) >> 1, hi);     // 가운데를 기준으로',
    '  let p = lo;',
    '  for (let j = lo; j < hi; j++)',
    '    if (a[j] < a[hi])',
    '      swap(a, p++, j);',
    '  swap(a, p, hi);',
    '  sort(lo, p - 1); sort(p + 1, hi);',
    '}',
  ],
  run(t) {
    const { a } = t;
    const go = (lo: number, hi: number) => {
      if (lo >= hi) return;
      t.range = [lo, hi];
      t.pivot = hi;
      const mid = (lo + hi) >> 1;
      t.swap(mid, hi, 2, `${no(a[mid])}을 기준으로 정하고 맨 뒤에 세워둬요.`);
      let p = lo;
      for (let j = lo; j < hi; j++) {
        const less = a[j] < a[hi];
        t.cmp(j, hi, 5, `${no(a[j])}이 기준 ${no(a[hi])}보다 작은지 봐요.`, '왼쪽 편으로 보낼까요?', less);
        if (!less) continue;
        if (p !== j) t.swap(p, j, 6, `${no(a[j])}은 기준보다 작으니 왼쪽 편으로!`);
        p++;
      }
      t.pivot = p;
      if (p !== hi) t.swap(p, hi, 7, `기준 ${no(a[hi])}을 두 편 사이에 놓아요. 여기는 확정!`);
      else t.info(7, `기준 ${no(a[hi])}이 이미 제자리예요. 확정!`);
      go(lo, p - 1);
      go(p + 1, hi);
    };
    go(0, t.n - 1);
    t.pivot = -1;
  },
};

const heap: Sort = {
  id: 'heap', name: '힙 정렬', en: 'Heap Sort', face: 'shout',
  tagline: '제일 큰 조각이 꼭대기에서 흐엥!',
  story: '조각들로 피라미드를 쌓아요. 부모는 항상 자식보다 커야 해요. 꼭대기의 제일 큰 조각을 뒤로 내려보내고, 무너진 피라미드를 다시 쌓아요. 꼭대기는 높아서 무서워요, 흐엥!',
  idea: ['부모가 자식보다 큰 피라미드(최대 힙)를 만들어요.', '꼭대기를 맨 뒤 조각과 바꿔요.', '줄어든 피라미드를 다시 고쳐요.'],
  best: 'n log n', avg: 'n log n', worst: 'n log n', space: '1', stable: false,
  when: '최악에도 n log n이고 추가 메모리가 거의 없어요. 우선순위 큐가 이 구조를 써요.',
  code: [
    'function sift(i, size) {',
    '  while (2 * i + 1 < size) {',
    '    let c = 2 * i + 1;             // 왼쪽 자식',
    '    if (c + 1 < size && a[c + 1] > a[c]) c++;',
    '    if (a[i] >= a[c]) return;',
    '    swap(a, i, c); i = c;',
    '  }',
    '}',
    'for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);',
    'for (let end = n - 1; end > 0; end--) {',
    '  swap(a, 0, end);',
    '  sift(0, end);',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    const sift = (i: number, size: number) => {
      while (2 * i + 1 < size) {
        let c = 2 * i + 1;
        if (c + 1 < size) {
          t.cmp(c, c + 1, 3, `두 자식 ${no(a[c])}과 ${no(a[c + 1])} 중 큰 쪽을 골라요.`, '오른쪽 자식이 더 클까요?', a[c + 1] > a[c]);
          if (a[c + 1] > a[c]) c++;
        }
        const ok = a[i] >= a[c];
        t.cmp(i, c, 4, `부모 ${no(a[i])}과 큰 자식 ${no(a[c])}을 비교해요.`, '부모와 자식을 바꿔야 할까요?', !ok);
        if (ok) return;
        t.swap(i, c, 5, `자식 ${no(a[c])}이 더 크니 위로 올려요.`);
        i = c;
      }
    };
    t.range = [0, n - 1];
    t.info(8, '먼저 전체를 피라미드로 만들어요.');
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n);
    for (let end = n - 1; end > 0; end--) {
      t.swap(0, end, 10, `꼭대기의 ${no(a[0])}을 ${end + 1}번째 자리로 보내요. 확정!`);
      t.range = [0, end - 1];
      sift(0, end);
    }
  },
};

const radix: Sort = {
  id: 'radix', name: '기수 정렬', en: 'Radix Sort (LSD)', face: 'calm',
  tagline: '비교는 안 해요. 자릿수만 봐요',
  story: '누가 더 큰지는 스피키랑 상관없어요. 번호를 0과 1로 바꿔서, 맨 끝자리부터 두 상자에 나눠 담기만 해요. 그런데 다 담고 나면 정렬이 끝나 있어요. 신기하죠?',
  idea: ['번호를 이진수로 보고 맨 끝자리부터 살펴요.', '0인 조각들 뒤에 1인 조각들을, 순서를 지켜 담아요.', '다음 자리로 넘어가 반복해요.'],
  best: 'n·k', avg: 'n·k', worst: 'n·k', space: 'n', stable: true,
  when: '정수나 길이가 정해진 문자열처럼 자릿수 k가 작을 때 비교 정렬보다 빠를 수 있어요.',
  code: [
    'for (let bit = 1; bit < n; bit <<= 1) {',
    '  const zero = [], one = [];',
    '  for (const v of a)',
    '    (v & bit ? one : zero).push(v);',
    '  [...zero, ...one].forEach((v, i) => a[i] = v);',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    // 안쪽 값은 0부터 시작하므로, 설명도 0부터 센 이진수로 한다.
    const width = Math.max(1, (n - 1).toString(2).length);
    const bin = (v: number) => v.toString(2).padStart(width, '0');
    for (let bit = 1, d = 1; bit < n; bit <<= 1, d++) {
      t.info(1, `이진수로 끝에서 ${d}번째 자리를 봐요. 0 상자와 1 상자를 준비해요.`);
      const zero: number[] = [], one: number[] = [];
      for (let i = 0; i < n; i++) {
        const on = (a[i] & bit) !== 0;
        t.read(i, 3, `${no(a[i])} 조각은 0부터 세면 ${a[i]}, 이진수로 ${bin(a[i])}이에요.`, `끝에서 ${d}번째 자리가 1이라 1 상자로 갈까요?`, on);
        (on ? one : zero).push(a[i]);
      }
      [...zero, ...one].forEach((v, i) =>
        t.set(i, v, 4, `${i < zero.length ? 0 : 1} 상자에서 ${no(v)}을 꺼내 ${i + 1}번째 자리에 놓아요.`));
    }
  },
};

const bogo: Sort = {
  id: 'bogo', name: '보고 정렬', en: 'Bogo Sort', face: 'drool', endless: true,
  tagline: '될 때까지 섞어요. 언젠간 되겠죠?',
  story: '스피키가 생각하기를 그만뒀어요. 조각을 공중에 휙 던지고, 우연히 맞았는지 봐요. 조각이 16개면 평균 21조 번쯤 던져야 해요. 열심히 던지고 있는데... 흐엥.',
  idea: ['정렬됐는지 확인해요.', '아니면 전부 마구 섞어요.', '반복해요. 기도해요.'],
  best: 'n', avg: 'n·n!', worst: '끝나지 않음', space: '1', stable: false,
  when: '쓰지 마세요. 다만 좋은 알고리즘이 왜 필요한지는 확실히 알려줘요.',
  code: [
    'while (!isSorted(a)) {',
    '  for (let i = n - 1; i > 0; i--)',
    '    swap(a, i, randomInt(0, i));',
    '}',
  ],
  run(t) {
    const { a, n } = t;
    const TRIES = 25;
    for (let k = 1; k <= TRIES; k++) {
      let sorted = true;
      for (let i = 0; i < n - 1 && sorted; i++) {
        sorted = a[i] <= a[i + 1];
        t.cmp(i, i + 1, 0, `${k}번째 확인: ${no(a[i])} 다음이 ${no(a[i + 1])}, 순서가 맞나요?`, '여기까지는 순서가 맞을까요?', sorted);
      }
      if (sorted) return;
      for (let i = n - 1; i > 0; i--) t.swap(i, Math.floor(Math.random() * (i + 1)), 2, '에잇! 마구 섞어요.');
    }
    t.info(0, `${TRIES}번 던졌지만 실패했어요. 스피키는 포기했어요.`);
  },
};

const counting: Sort = {
  id: 'counting', name: '계수 정렬', en: 'Counting Sort', face: 'dumb',
  tagline: '하나, 둘, 셋... 세기만 했는데요?',
  story: '스피키는 아무도 비교하지 않아요. 번호마다 몇 개 있는지 세기만 해요. 다 세고 나면 작은 번호부터 센 만큼 꺼내면 끝이에요. 비교하지 마세요, 기분 나빠요!',
  idea: ['번호마다 몇 개인지 세요.', '가장 작은 번호부터 차례로 봐요.', '센 개수만큼 앞에서부터 써넣어요.'],
  best: 'n + k', avg: 'n + k', worst: 'n + k', space: 'n + k', stable: true,
  when: '점수나 나이처럼 값의 종류 k가 적을 때 제일 빨라요. 번호가 10억까지 있으면 칸이 10억 개 필요해서 못 써요. 여기 코드는 번호만 다시 쓰는 간단한 모양이에요.',
  code: ['const count = Array(k).fill(0);', 'for (const v of a) count[v]++;', 'let at = 0;', 'for (let v = 0; v < k; v++)', '  while (count[v]-- > 0) a[at++] = v;'],
  run(t) {
    const { a, n } = t, count = Array(n).fill(0);
    t.info(0, `번호표 ${n}칸을 준비했어요. 전부 0개부터 시작!`);
    for (let i = 0; i < n; i++) { count[a[i]]++; t.read(i, 1, `${no(a[i])} 조각을 봤어요. ${no(a[i])} 칸에 하나 적어요.`); }
    t.info(2, '다 셌어요! 이제 작은 번호부터 꺼낼게요.');
    let at = 0;
    for (let v = 0; v < n; v++) while (count[v]-- > 0) { t.set(at, v, 4, `${no(v)} 칸에 하나 있어요. ${at + 1}번째 자리에 써요.`); at++; }
  },
};

const bucket: Sort = {
  id: 'bucket', name: '버킷 정렬', en: 'Bucket Sort', face: 'content',
  tagline: '비슷한 친구끼리 바구니에 쏙',
  story: '번호가 비슷한 조각끼리 바구니에 나눠 담아요. 바구니 안에는 몇 개 없으니까 금방 정리돼요. 정리한 바구니를 순서대로 쏟으면 끝! 바구니 엎지르지 마세요!',
  idea: ['번호의 범위를 똑같이 나눠 바구니를 만들어요.', '조각을 맞는 바구니에 담아요.', '바구니마다 정렬해서 차례로 쏟아요.'],
  best: 'n', avg: 'n', worst: 'n²', space: 'n', stable: true,
  when: '값이 골고루 퍼져 있을 때 빨라요. 전부 한 바구니에 몰리면 나눈 보람이 없어요. 흐엥.',
  code: ['const box = Array.from({ length: k }, () => []);', 'for (const v of a) box[Math.floor(v * k / n)].push(v);', 'let i = 0;', 'for (const b of box) {', '  b.sort((x, y) => x - y);        // 바구니 안만 정리', '  for (const v of b) a[i++] = v;', '}'],
  run(t) {
    const { a, n } = t, k = Math.ceil(Math.sqrt(n)), box: number[][] = Array.from({ length: k }, () => []);
    t.info(0, `바구니 ${k}개를 준비했어요.`);
    for (let i = 0; i < n; i++) { const b = Math.floor((a[i] * k) / n); box[b].push(a[i]); t.read(i, 1, `${no(a[i])} 조각은 ${b + 1}번 바구니예요.`, `${Math.ceil(k / 2)}번 바구니보다 뒤쪽 바구니로 갈까요?`, b + 1 > Math.ceil(k / 2)); }
    let i = 0;
    box.forEach((b, x) => {
      if (!b.length) return;
      t.info(4, `${x + 1}번 바구니에는 ${b.map(no).join(', ')}이 있어요. 바구니 안만 정리해요.`);
      b.sort((p, q) => p - q);
      for (const v of b) { t.set(i, v, 5, `${x + 1}번 바구니에서 ${no(v)}을 꺼내 ${i + 1}번째 자리에 놔요.`); i++; }
    });
  },
};

const comb: Sort = {
  id: 'comb', name: '빗질 정렬', en: 'Comb Sort', face: 'moved',
  tagline: '머리 잡아당기지 말고 빗겨주세요',
  story: '엉킨 머리를 빗을 때 굵은 빗부터 쓰죠? 버블 정렬도 똑같아요. 멀리 떨어진 조각부터 바꾸고, 빗살을 점점 촘촘하게 해요. 맨 끝에 갇힌 작은 조각이 금방 앞으로 와요!',
  idea: ['간격을 배열 길이에서 시작해 1.3으로 나눠가요.', '간격만큼 떨어진 둘을 비교해 바꿔요.', '간격이 1이고 한 번도 안 바꿨으면 끝!'],
  best: 'n log n', avg: 'n²에 가까움', worst: 'n²', space: '1', stable: false,
  when: '버블 정렬에서 한 줄만 바꿨는데 훨씬 빨라져요. 1.3이라는 숫자는 사람들이 실험해 보고 고른 거예요.',
  code: ['let gap = n, moved = true;', 'while (gap > 1 || moved) {', '  gap = Math.max(1, Math.floor(gap / 1.3));', '  moved = false;', '  for (let i = 0; i + gap < n; i++)', '    if (a[i] > a[i + gap]) {', '      swap(a, i, i + gap); moved = true;', '    }', '}'],
  run(t) {
    const { a, n } = t;
    let gap = n, moved = true;
    while (gap > 1 || moved) {
      gap = Math.max(1, Math.floor(gap / 1.3));
      moved = false;
      t.info(2, `빗살 간격을 ${gap}칸으로 해요.${gap === 1 ? ' 제일 촘촘한 빗이에요!' : ''}`);
      for (let i = 0; i + gap < n; i++) {
        const big = a[i] > a[i + gap];
        t.cmp(i, i + gap, 5, `${gap}칸 떨어진 ${no(a[i])}과 ${no(a[i + gap])}을 비교해요.`, '둘의 자리를 바꿔야 할까요?', big);
        if (big) { t.swap(i, i + gap, 6, `${no(a[i])}을 뒤로 쓱 빗어 보내요.`); moved = true; }
      }
    }
  },
};

const tim: Sort = {
  id: 'tim', name: '팀 정렬', en: 'Timsort', face: 'proud',
  tagline: '작은 건 삽입, 큰 건 병합!',
  story: '삽입 정렬은 작은 줄에서 빠르고, 병합 정렬은 큰 줄에서 든든해요. 그럼 둘 다 쓰면 되잖아요? 파이썬이 쓰는 진짜 정렬이에요. 팀 피터스라는 사람이 만들어서 팀 정렬이에요!',
  idea: ['짧은 토막으로 나눠요.', '토막마다 삽입 정렬로 정리해요.', '정리된 토막끼리 병합해요.'],
  best: 'n', avg: 'n log n', worst: 'n log n', space: 'n', stable: true,
  when: '파이썬과 자바의 객체 정렬, 크롬의 Array.sort가 써요. 여기서는 알기 쉽게 줄인 모양이고, 진짜는 이미 정렬된 토막을 찾아서 그대로 써먹어요.',
  code: ['const RUN = 4;                    // 진짜는 32~64쯤', 'for (let lo = 0; lo < n; lo += RUN)', '  insertionSort(a, lo, Math.min(lo + RUN, n));', 'for (let w = RUN; w < n; w *= 2)', '  for (let lo = 0; lo + w < n; lo += 2 * w)', '    merge(a, lo, lo + w, Math.min(lo + 2 * w, n));'],
  run(t) {
    const { a, n } = t, RUN = 4;
    for (let lo = 0; lo < n; lo += RUN) {
      const hi = Math.min(lo + RUN, n);
      t.range = [lo, hi - 1];
      t.info(2, `${lo + 1}번째부터 ${hi}번째까지, 짧은 토막 하나를 정리해요.`);
      for (let i = lo + 1; i < hi; i++) for (let j = i; j > lo; j--) {
        const big = a[j - 1] > a[j];
        t.cmp(j - 1, j, 2, `토막 안의 ${no(a[j - 1])}과 ${no(a[j])}을 비교해요.`, '앞으로 한 칸 더 갈까요?', big);
        if (!big) break;
        t.swap(j - 1, j, 2, `${no(a[j - 1])}이 더 크니 앞으로 비집고 들어가요.`);
      }
    }
    for (let w = RUN; w < n; w *= 2) for (let lo = 0; lo + w < n; lo += 2 * w) {
      const mid = lo + w, hi = Math.min(lo + 2 * w, n), L = a.slice(lo, mid), R = a.slice(mid, hi);
      t.range = [lo, hi - 1];
      t.copy = { L, R, i: 0, j: 0 };
      t.info(5, `정리된 토막 둘을 복사해 두고 합쳐요. ${lo + 1}~${mid}번째와 ${mid + 1}~${hi}번째예요.`);
      for (let k = lo, i = 0, j = 0; k < hi; k++) {
        if (i < L.length && j < R.length) t.cmp(k, k, 5, `왼쪽 토막의 ${no(L[i])}과 오른쪽 토막의 ${no(R[j])} 중 작은 쪽을 골라요.`, '왼쪽 토막이 먼저 나갈까요?', L[i] <= R[j]);
        const left = j >= R.length || (i < L.length && L[i] <= R[j]), v = left ? L[i++] : R[j++];
        t.copy = { L, R, i, j };
        t.set(k, v, 5, `${left ? '왼쪽' : '오른쪽'} 토막의 ${no(v)}을 ${k + 1}번째 자리에 써요.`);
      }
    }
  },
};

const pancake: Sort = {
  id: 'pancake', name: '팬케이크 정렬', en: 'Pancake Sort', face: 'shake',
  tagline: '뒤집개로 한 번에 홱!',
  story: '할 수 있는 건 딱 하나, 앞에서부터 몇 장을 통째로 뒤집는 거예요. 제일 큰 걸 맨 앞으로 뒤집고, 전부 뒤집으면 맨 뒤로 가요. 스피키는 뒤집지 마세요!',
  idea: ['아직 안 맞춘 곳에서 가장 큰 조각을 찾아요.', '거기까지 뒤집어 맨 앞으로 데려와요.', '남은 전체를 뒤집어 제자리로 보내요.'],
  best: 'n²', avg: 'n²', worst: 'n²', space: '1', stable: false,
  when: '실제로 쓰는 정렬은 아니에요. "뒤집기만 할 수 있다면 몇 번이면 될까?" 하는 재미있는 퍼즐이에요. 뒤집는 횟수는 많아야 2n번쯤이에요.',
  code: ['for (let size = n; size > 1; size--) {', '  const big = indexOfMax(a, size);', '  if (big === size - 1) continue;', '  flip(big);              // 맨 앞으로 데려오고', '  flip(size - 1);         // 통째로 뒤집어 제자리로', '}'],
  run(t) {
    const { a, n } = t;
    const flip = (hi: number, line: number, note: string) => { for (let i = 0, j = hi; i < j; i++, j--) t.swap(i, j, line, note); };
    for (let size = n; size > 1; size--) {
      t.range = [0, size - 1];
      let big = 0;
      t.pivot = 0;
      for (let i = 1; i < size; i++) {
        const more = a[i] > a[big];
        t.cmp(big, i, 1, `지금까지 제일 큰 ${no(a[big])}과 ${no(a[i])}을 비교해요.`, '제일 큰 조각이 바뀔까요?', more);
        if (more) { big = i; t.pivot = i; }
      }
      t.pivot = -1;
      if (big === size - 1) { t.info(2, `${no(a[big])}은 벌써 제자리예요. 안 뒤집어도 돼요!`); continue; }
      if (big) flip(big, 3, `앞의 ${big + 1}장을 홱! 제일 큰 조각을 맨 앞으로 데려와요.`);
      flip(size - 1, 4, `이번엔 ${size}장을 통째로 홱! 제일 큰 조각이 맨 뒤로 가요.`);
    }
  },
};

export const SORTS: Sort[] = [bubble, selection, insertion, cocktail, shell, merge, quick, heap, radix, counting, bucket, comb, tim, pancake, bogo];

export type Order = 'random' | 'nearly' | 'reversed';
export function makeInput(n: number, order: Order, rand: () => number = Math.random): number[] {
  const a = Array.from({ length: n }, (_, i) => (order === 'reversed' ? n - 1 - i : i));
  if (order === 'random')
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
  if (order === 'nearly')
    for (let k = 0; k < Math.max(1, n / 8); k++) {
      const i = Math.floor(rand() * (n - 1));
      [a[i], a[i + 1]] = [a[i + 1], a[i]];
    }
  return a;
}

export function trace(sort: Sort, input: ArrayLike<number>) {
  const t = new Tracer(input);
  t.info(-1, '스피키가 썰려버렸어요! 번호 순서대로 맞춰주세요, 흐엥.');
  sort.run(t);
  const sorted = t.a.every((v, i) => v === i);
  if (sorted) {
    t.range = null;
    t.pivot = -1;
    t.info(-1, '정상화 완료! 조각이 전부 제자리로 왔어요. 스피키 다시는 썰지 마세요!');
  }
  return { steps: t.steps, sorted };
}
