import { pickOne, Recorder, sample, type Scene } from './scene.ts';

export interface StackView { text: string; i: number; stack: string[]; state: 'run' | 'ok' | 'bad' }
const PAIR: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const TEXTS = ['스(피[키]흐){엥}', '{볼[따(구)]}', '(스[피)키]', '[흐(엥){마(세)요}]', '((스피키)', '{스}[피](키)', '흐[엥(볼})따]'];

const stack: Scene<StackView> = {
  id: 'stack', name: '스택', face: 'squeeze', stage: 'stack', again: '다른 문장', tagline: '맨 위의 스피키부터 내려오세요',
  story: '스피키 위에 스피키가 올라탑니다. 아래쪽 스피키는 위가 비켜줄 때까지 못 나옵니다. 가장 늦게 온 스피키가 가장 먼저 나갑니다. 이 성질로 괄호의 짝을 검사할 수 있습니다.',
  idea: ['여는 괄호를 만나면 쌓는다.', '닫는 괄호를 만나면 맨 위를 꺼내 짝인지 본다.', '끝났을 때 아무도 안 남으면 올바른 문장이다.'],
  facts: [['넣기 (push)', 'O(1)'], ['꺼내기 (pop)', 'O(1)'], ['나오는 순서', '나중에 온 것 먼저 (LIFO)']],
  when: '되돌리기, 함수 호출, 깊이 우선 탐색에 씁니다. "가장 최근 것"이 필요하면 스택을 떠올리세요.',
  code: ["const pair = { ')': '(', ']': '[', '}': '{' };", 'for (const ch of text) {', "  if ('([{'.includes(ch)) stack.push(ch);", '  else if (ch in pair) {', '    if (stack.pop() !== pair[ch]) return false;', '  }', '}', 'return stack.length === 0;'],
  make(rand = Math.random) {
    const text = pickOne(TEXTS, rand), r = new Recorder<StackView>({ text, i: -1, stack: [], state: 'run' }), v = r.view;
    r.add('info', 0, '괄호의 짝이 맞는지 검사합니다. 왼쪽부터 한 글자씩 읽어요.');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      v.i = i;
      if ('([{'.includes(ch)) {
        v.stack.push(ch);
        r.add('swap', 2, `여는 괄호 ${ch} 를 든 스피키가 올라탑니다. 지금 ${v.stack.length}층.`);
      } else if (ch in PAIR) {
        const top = v.stack.at(-1), ok = top === PAIR[ch];
        r.add('cmp', 4, `닫는 괄호 ${ch} 가 나왔어요. ${top ? `맨 위의 스피키는 ${top} 를 들고 있습니다.` : '그런데 쌓인 스피키가 없습니다.'}`, { q: '짝이 맞을까요?', yes: ok });
        v.stack.pop();
        if (!ok) { v.state = 'bad'; r.add('info', 4, '짝이 아니에요! 잘못된 문장입니다.'); return { steps: r.steps, happy: false }; }
        r.add('set', 4, '짝이 맞아요. 맨 위의 스피키가 폴짝 내려옵니다.');
      } else r.add('read', 1, `"${ch}"는 괄호가 아니니 지나갑니다.`);
    }
    const ok = v.stack.length === 0;
    v.state = ok ? 'ok' : 'bad';
    v.i = text.length;
    r.add('info', 7, ok ? '아무도 남지 않았어요. 올바른 문장입니다!' : `아직 ${v.stack.length}마리가 남았어요. 닫는 괄호가 모자란 문장입니다.`);
    return { steps: r.steps, happy: ok };
  },
};

export interface QueueView { slots: (number | null)[]; head: number; size: number; at: number; out: number | null }
const queue: Scene<QueueView> = {
  id: 'queue', name: '큐', face: 'happy', stage: 'queue', again: '다시 줄 서기', tagline: '새치기 금지. 온 순서대로',
  story: '간식 배급 줄입니다. 먼저 온 스피키가 먼저 받습니다. 앞이 빠질 때마다 모두 한 칸씩 당기면 힘드니까, 자리를 동그랗게 놓고 "맨 앞"이라는 표시만 옮깁니다.',
  idea: ['맨 앞에서 size칸 떨어진 자리에 새 스피키를 앉힌다.', '꺼낼 때는 맨 앞 스피키를 보내고 표시를 한 칸 옮긴다.', '끝까지 가면 나머지 연산으로 처음 자리로 돌아온다.'],
  facts: [['넣기 (enqueue)', 'O(1)'], ['꺼내기 (dequeue)', 'O(1)'], ['나오는 순서', '먼저 온 것 먼저 (FIFO)']],
  when: '인쇄 대기열, 메시지 처리, 너비 우선 탐색에 씁니다. 여기처럼 동그랗게 쓰는 방식을 원형 큐라고 합니다.',
  code: ['enqueue(v) {', '  if (size === cap) return false;   // 만석', '  buf[(head + size) % cap] = v;', '  size++;', '}', 'dequeue() {', '  if (size === 0) return undefined;', '  const v = buf[head];', '  head = (head + 1) % cap; size--;', '  return v;', '}'],
  make(rand = Math.random) {
    const cap = 6, r = new Recorder<QueueView>({ slots: Array(cap).fill(null), head: 0, size: 0, at: -1, out: null }), v = r.view;
    let id = 1;
    r.add('info', 0, '자리가 6개인 동그란 대기석입니다. 아직 아무도 없어요.');
    const enter = () => {
      const full = v.size === cap;
      v.out = null;
      v.at = -1;
      r.add('cmp', 1, `${id}번 스피키가 왔습니다. 지금 ${v.size}마리가 기다리는 중이에요.`, { q: '앉을 자리가 있을까요?', yes: !full });
      if (full) { r.add('info', 1, `만석이라 ${id}번 스피키는 돌아갑니다. 흐엥.`); id++; return; }
      v.at = (v.head + v.size) % cap;
      v.slots[v.at] = id;
      const sum = v.head + v.size;
      v.size++;
      r.add('swap', 2, `(${v.head} + ${v.size - 1}) % ${cap} = ${sum % cap}. 그 자리에 ${id}번 스피키가 앉습니다.${sum >= cap ? ' 한 바퀴 돌아왔어요!' : ''}`);
      id++;
    };
    const leave = () => {
      if (!v.size) return;
      const first = v.slots[v.head]!, last = v.slots[(v.head + v.size - 1) % cap]!, guess = rand() < 0.5 ? first : last;
      v.at = v.head;
      v.out = null;
      r.add('cmp', 7, '간식이 하나 나왔습니다. 맨 앞 스피키 차례예요.', { q: `${guess}번 스피키가 받을까요?`, yes: guess === first });
      v.slots[v.head] = null;
      v.out = first;
      v.head = (v.head + 1) % cap;
      v.size--;
      r.add('set', 8, `${first}번 스피키가 간식을 받고 나갑니다. 맨 앞 표시는 ${v.head}번 자리로.`);
    };
    for (const op of 'iiiiooiiiiioo') if (op === 'i') enter(); else leave();
    while (v.size) leave();
    v.at = -1;
    r.add('info', 9, '모두 간식을 받았습니다. 온 순서 그대로였어요!');
    return { steps: r.steps };
  },
};

export interface TreeNode { v: number; l: number; r: number }
export interface TreeView { nodes: TreeNode[]; cur: number; path: number[]; key: number; found: boolean }
const bst: Scene<TreeView> = {
  id: 'bst', name: '이진 탐색 트리', face: 'moved', stage: 'tree', again: '새 가족', pace: 2, tagline: '볼따구 크기로 그리는 가계도',
  story: '볼따구가 작으면 왼쪽, 크면 오른쪽. 이 규칙만 지키며 가족을 매달면, 나중에 누구를 찾든 갈림길에서 한쪽만 보면 됩니다.',
  idea: ['맨 위에서 시작한다.', '찾는 값이 더 작으면 왼쪽, 크면 오른쪽으로 내려간다.', '빈자리에 닿으면 거기에 새로 매단다.'],
  facts: [['찾기와 넣기, 평균', 'O(log n)'], ['가장 나쁠 때', 'O(n)'], ['왼쪽부터 훑으면', '작은 순서대로 나옴']],
  when: '이미 정렬된 순서로 넣으면 한 줄로 늘어져 느려집니다. 그래서 실제로는 스스로 균형을 잡는 레드-블랙 트리나 B-트리를 씁니다.',
  code: ['let node = root;', 'while (node) {', '  if (key === node.key) return node;     // 찾았다', '  node = key < node.key ? node.left : node.right;', '}', '// 넣기: 도착한 빈자리에 매단다', 'parent[side] = new Node(key);'],
  make(rand = Math.random) {
    const values = sample(10, 60, rand), r = new Recorder<TreeView>({ nodes: [], cur: -1, path: [], key: values[0], found: false }), v = r.view;
    const walk = (key: number, insert: boolean) => {
      v.key = key;
      v.path = [];
      v.cur = v.nodes.length ? 0 : -1;
      r.add('info', 0, insert ? `볼따구 ${key}호를 매달 자리를 찾습니다.` : `이제 볼따구 ${key}호를 찾아봅시다. 맨 위부터!`);
      let parent = -1;
      while (v.cur >= 0) {
        const n = v.nodes[v.cur];
        v.path.push(v.cur);
        if (n.v === key) { v.found = true; r.add('done', 2, `찾았다! ${v.nodes.length}마리 중 ${v.path.length}마리만 만나봤어요.`); return; }
        r.add('cmp', 3, `여기는 ${n.v}호입니다. ${key}호와 비교해요.`, { q: '오른쪽으로 내려갈까요?', yes: key > n.v });
        parent = v.cur;
        v.cur = key < n.v ? n.l : n.r;
      }
      const at = v.nodes.push({ v: key, l: -1, r: -1 }) - 1;
      if (parent >= 0) v.nodes[parent][key < v.nodes[parent].v ? 'l' : 'r'] = at;
      v.cur = at;
      r.add('swap', 6, parent < 0 ? `첫 번째 가족이라 ${key}호가 맨 위가 됩니다.` : `빈자리예요. ${v.nodes[parent].v}호의 ${key < v.nodes[parent].v ? '왼쪽' : '오른쪽'}에 매답니다.`);
    };
    values.forEach(k => walk(k, true));
    walk(values.at(-1 - Math.floor(rand() * 4))!, false);
    return { steps: r.steps };
  },
};

export interface HeapView { a: number[]; at: number[]; out: number[] }
const pq: Scene<HeapView> = {
  id: 'pq', name: '우선순위 큐', face: 'sob', stage: 'heap', again: '새로 울리기', pace: 2, tagline: '제일 크게 우는 스피키부터 달래기',
  story: '줄 선 순서는 상관없습니다. 가장 크게 우는 스피키가 먼저입니다. 모두를 줄 세울 필요 없이 "부모가 자식보다 크게 운다"만 지키면, 꼭대기가 항상 가장 급한 스피키입니다.',
  idea: ['새 스피키를 맨 끝에 앉히고, 부모보다 크게 울면 위로 올린다.', '꼭대기를 꺼내고 맨 끝 스피키를 그 자리에 앉힌다.', '자식보다 작게 울면 아래로 내린다.'],
  facts: [['넣기', 'O(log n)'], ['가장 큰 것 꺼내기', 'O(log n)'], ['가장 큰 것 보기', 'O(1)']],
  when: '응급실 순서, 작업 스케줄러, 다익스트라에 씁니다. 전체 순서가 아니라 1등만 계속 필요할 때 어울립니다.',
  code: ['push(v) {', '  a.push(v); let i = a.length - 1;', '  while (i > 0 && a[i] > a[parent(i)]) {', '    swap(a, i, parent(i)); i = parent(i);', '  }', '}', 'pop() {', '  const top = a[0], tail = a.pop();', '  if (a.length) { a[0] = tail; siftDown(0); }', '  return top;', '}'],
  make(rand = Math.random) {
    const r = new Recorder<HeapView>({ a: [], at: [], out: [] }), v = r.view, { a } = v;
    const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j], a[i]]; v.at = [i, j]; };
    r.add('info', 0, '우는 스피키들이 옵니다. 숫자는 울음의 크기예요.');
    for (const x of sample(8, 60, rand)) {
      a.push(x);
      let i = a.length - 1;
      v.at = [i];
      r.add('swap', 1, `크기 ${x}로 우는 스피키를 맨 끝에 앉힙니다.`);
      while (i > 0) {
        const p = (i - 1) >> 1, up = a[i] > a[p];
        v.at = [i, p];
        r.add('cmp', 2, `부모는 ${a[p]}, 새 스피키는 ${a[i]}입니다.`, { q: '위로 올라갈까요?', yes: up });
        if (!up) break;
        swap(i, p);
        r.add('swap', 3, '더 크게 우니까 부모와 자리를 바꿉니다.');
        i = p;
      }
    }
    for (let k = 0; k < 4; k++) {
      v.at = [0];
      r.add('info', 7, `꼭대기의 ${a[0]}이 가장 급합니다. 먼저 달래줍니다.`);
      v.out.push(a[0]);
      a[0] = a.pop()!;
      r.add('set', 8, `빈 꼭대기에 맨 끝의 ${a[0]}을 앉힙니다.`);
      for (let i = 0; 2 * i + 1 < a.length;) {
        let c = 2 * i + 1;
        if (c + 1 < a.length && a[c + 1] > a[c]) c++;
        const down = a[c] > a[i];
        v.at = [i, c];
        r.add('cmp', 8, `${a[i]}과 더 크게 우는 자식 ${a[c]}을 비교합니다.`, { q: '아래로 내려갈까요?', yes: down });
        if (!down) break;
        swap(i, c);
        r.add('swap', 8, '자식이 더 크게 우니 자리를 바꿉니다.');
        i = c;
      }
    }
    v.at = [];
    r.add('info', 9, `달래준 순서는 ${v.out.join(', ')}. 큰 순서대로 나왔어요!`);
    return { steps: r.steps };
  },
};

export const STRUCTURES: Scene[] = [stack, queue, bst, pq];
