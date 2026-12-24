import { polish, polishAsk } from './josa.ts';
import type { Lesson } from './lesson.ts';
import type { BaseStep } from './player.ts';

export interface SearchStep extends BaseStep {
  at: number;                       // 지금 들춰본 이불
  open: ReadonlySet<number>;
  range: [number, number] | null;   // 아직 가능성이 있는 구간
}
export const EMPTY = -1;
export interface Room { slots: number[]; steps: SearchStep[]; found: boolean }
export interface Search extends Lesson { run: (values: number[], target: number) => Room }

class Peek {
  steps: SearchStep[] = [];
  open = new Set<number>();
  range: [number, number] | null = null;
  add(kind: string, at: number, line: number, note: string, ask?: SearchStep['ask']) {
    if (kind === 'peek' || kind === 'done') this.open = new Set(this.open).add(at);
    this.steps.push({ kind, at, line, note: polish(note), ask: polishAsk(ask), open: this.open, range: this.range });
  }
}
const lost = '모두 확인했지만 그런 번호의 스피키는 없어요.';

const linear: Search['run'] = (slots, target) => {
  const p = new Peek();
  p.add('info', -1, 0, `${target}호 스피키를 찾아요. 맨 앞 이불부터 들춰봐요.`);
  for (let i = 0; i < slots.length; i++) {
    if (slots[i] === target) { p.add('done', i, 2, `찾았다! ${i + 1}번째 이불에 있었어요. ${i + 1}번 들췄어요.`); return { slots, steps: p.steps, found: true }; }
    p.add('peek', i, 1, `${slots[i]}호네요. 찾는 스피키가 아니니 다음 이불로 가요.`);
  }
  p.add('info', -1, 3, lost);
  return { slots, steps: p.steps, found: false };
};

const halving = (smart: boolean): Search['run'] => (values, target) => {
  const slots = [...values].sort((a, b) => a - b), p = new Peek();
  let lo = 0, hi = slots.length - 1, tries = 0;
  p.range = [lo, hi];
  p.add('info', -1, 0, `번호 순서대로 누워 있는 방에서 ${target}호를 찾아요.`);
  while (lo <= hi && (!smart || (target >= slots[lo] && target <= slots[hi]))) {
    const mid = !smart ? (lo + hi) >> 1 : slots[hi] === slots[lo] ? lo : lo + Math.floor(((target - slots[lo]) * (hi - lo)) / (slots[hi] - slots[lo]));
    const v = slots[mid];
    tries++;
    p.range = [lo, hi];
    if (v === target) { p.add('done', mid, 3, `찾았다! ${slots.length}채 중 ${tries}번만 들췄어요.`); return { slots, steps: p.steps, found: true }; }
    p.add('peek', mid, 2, smart
      ? `${slots[lo]}호부터 ${slots[hi]}호 사이라면 ${target}호는 이쯤일 거예요. 들춰보니 ${v}호예요.`
      : `남은 이불의 한가운데를 들춰보니 ${v}호예요. ${target}호를 찾는 중이에요.`,
    { q: '찾는 스피키는 오른쪽에 있을까요?', yes: v < target });
    if (v < target) { lo = mid + 1; p.range = [lo, hi]; p.add('info', mid, 4, `${v}호보다 크니 왼쪽은 볼 필요가 없어요. 남은 이불은 ${Math.max(0, hi - lo + 1)}채.`); }
    else { hi = mid - 1; p.range = [lo, hi]; p.add('info', mid, 5, `${v}호보다 작으니 오른쪽은 볼 필요가 없어요. 남은 이불은 ${Math.max(0, hi - lo + 1)}채.`); }
  }
  p.add('info', -1, 7, '볼 수 있는 이불이 더 없어요. 그런 번호의 스피키는 없어요.');
  return { slots, steps: p.steps, found: false };
};

const hash: Search['run'] = (values, target) => {
  const n = values.length, slots = Array<number>(n).fill(EMPTY);
  // 방의 4분의 3만 채운다. 꽉 차면 해시 표는 느려진다. 찾는 스피키가 방에 있었다면 빠지지 않게 맨 앞에 둔다.
  const crowd = [...values.filter(v => v === target), ...values.filter(v => v !== target)].slice(0, Math.floor(n * 0.75)).sort((a, b) => ((a * 7919) % 97) - ((b * 7919) % 97));
  const home = (v: number) => (v * 7) % n;
  for (const v of crowd) { let i = home(v); while (slots[i] !== EMPTY) i = (i + 1) % n; slots[i] = v; }
  const p = new Peek();
  let i = home(target), tries = 1;
  p.add('info', i, 0, `${target}호의 자리를 계산해요. ${target} × 7을 ${n}으로 나눈 나머지는 ${i}, 그러니 ${i + 1}번째 이불!`);
  while (slots[i] !== EMPTY) {
    const next = (i + 1) % n;
    if (slots[i] === target) { p.add('done', i, 2, `찾았다! 이불이 몇 채든 거의 바로 찾아요. ${tries}번 들췄어요.`); return { slots, steps: p.steps, found: true }; }
    p.add('peek', i, 3, `${slots[i]}호가 먼저 자리를 차지했네요(충돌). 바로 옆 이불을 봐요.`, { q: '바로 옆 이불에는 찾는 스피키가 있을까요?', yes: slots[next] === target });
    i = next;
    tries++;
  }
  p.add('peek', i, 4, '빈 이불이에요. 있었다면 여기까지 오기 전에 만났을 테니, 없는 거예요.');
  return { slots, steps: p.steps, found: false };
};

export const SEARCHES: Search[] = [
  {
    id: 'linear', name: '선형 탐색', face: 'sigh', run: linear, tagline: '하나하나 다 들춰보기',
    story: '스피키가 어느 이불에 숨었는지 하나도 모르겠어요. 그럼 앞에서부터 하나씩 들춰볼 수밖에요. 느리지만 어떤 방에서도 통해요. 자는 스피키는 깨우지 마세요!',
    idea: ['맨 앞 이불을 들춰요.', '아니면 바로 다음 이불로 가요.', '찾거나 끝까지 갈 때까지 반복해요.'],
    facts: [['가장 좋을 때', 'O(1)'], ['평균', 'O(n)'], ['가장 나쁠 때', 'O(n)'], ['필요한 조건', '없음']],
    when: '정렬되지 않았거나 개수가 적을 때는 가장 간단하고 충분히 빨라요.',
    code: ['for (let i = 0; i < n; i++)', '  if (a[i] === target)', '    return i;', 'return -1;'],
  },
  {
    id: 'binary', name: '이진 탐색', face: 'proud', run: halving(false), tagline: '반은 볼 필요도 없어요',
    story: '스피키들이 번호 순서대로 누워 있어요. 한가운데를 들춰보면 절반은 볼 필요가 없어져요! 이불이 100만 채라도 20번이면 충분해요.',
    idea: ['남은 구간의 한가운데를 들춰요.', '찾는 번호가 더 크면 오른쪽, 작으면 왼쪽만 남겨요.', '한 채가 남을 때까지 반복해요.'],
    facts: [['가장 좋을 때', 'O(1)'], ['평균', 'O(log n)'], ['가장 나쁠 때', 'O(log n)'], ['필요한 조건', '정렬되어 있어야 함']],
    when: '정렬된 데이터를 여러 번 찾을 때 써요. "조건을 만족하는 가장 작은 값"을 찾는 문제에도 자주 나와요.',
    code: ['let lo = 0, hi = n - 1;', 'while (lo <= hi) {', '  const mid = (lo + hi) >> 1;', '  if (a[mid] === target) return mid;', '  if (a[mid] < target) lo = mid + 1;', '  else hi = mid - 1;', '}', 'return -1;'],
  },
  {
    id: 'interpolation', name: '보간 탐색', face: 'evil', run: halving(true), tagline: '사전에서 "ㅎ"은 뒤쪽부터 펴듯이',
    story: '사전에서 "흐엥"을 찾을 때 한가운데부터 펴지 마세요! 당연히 뒤쪽에 있잖아요. 번호의 크기를 보고, 있을 것 같은 자리를 바로 짐작해요.',
    idea: ['양 끝 번호를 보고 찾는 번호의 위치를 비율로 짐작해요.', '그 이불을 들춰요.', '이진 탐색처럼 한쪽을 버리고 다시 짐작해요.'],
    facts: [['번호가 고를 때', 'O(log log n)'], ['가장 나쁠 때', 'O(n)'], ['필요한 조건', '정렬, 숫자처럼 비율을 낼 수 있음']],
    when: '값이 고르게 퍼져 있을 때 이진 탐색보다 적게 봐요. 한쪽에 몰려 있으면 오히려 느려져요.',
    code: ['let lo = 0, hi = n - 1;', 'while (lo <= hi && a[lo] <= target && target <= a[hi]) {', '  const mid = lo + (target - a[lo]) * (hi - lo) / (a[hi] - a[lo]) | 0;', '  if (a[mid] === target) return mid;', '  if (a[mid] < target) lo = mid + 1;', '  else hi = mid - 1;', '}', 'return -1;'],
  },
  {
    id: 'hash', name: '해시 탐색', face: 'delight', run: hash, tagline: '번호만 보면 자리가 나와요',
    story: '스피키들은 아무 데나 눕지 않아요. 자기 번호로 계산한 자리에 누워요. 그래서 찾을 때도 계산만 하면 돼요! 자리가 겹치면 바로 옆에 누워요. 밀지 마세요!',
    idea: ['번호를 계산식(해시 함수)에 넣어 자리를 얻어요.', '그 이불을 들춰요.', '다른 스피키가 있으면 옆 이불을, 비어 있으면 포기해요.'],
    facts: [['평균', 'O(1)'], ['가장 나쁠 때', 'O(n)'], ['추가 메모리', '빈자리가 필요함'], ['필요한 조건', '좋은 해시 함수']],
    when: '프로그래밍 언어의 딕셔너리와 맵이 이 방식이에요. 대신 순서대로 훑거나 범위로 찾기는 어려워요.',
    code: ['let i = (target * 7) % size;     // 해시 함수', 'while (table[i] !== EMPTY) {', '  if (table[i] === target) return i;', '  i = (i + 1) % size;           // 충돌하면 옆자리', '}  return -1;'],
  },
];

export function makeRoom(n: number, rand: () => number = Math.random) {
  const all = Array.from({ length: 99 }, (_, i) => i + 1);
  for (let i = 0; i < n; i++) { const j = i + Math.floor(rand() * (99 - i)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, n);
}
