import { Recorder, sample, type Scene } from './scene.ts';
import { between, cells, place, shuffle, type BoardView, type GraphView, type Tone } from './views.ts';

const list: Scene<BoardView> = {
  id: 'list', name: '연결 리스트', face: 'content', stage: 'board', again: '새 줄 만들기', pace: 1.4, tagline: '앞 친구 옷자락을 꼭 잡고 있어요',
  story: '스피키들이 앞 친구의 옷자락만 잡고 한 줄로 서 있어요. 자리 번호는 없어요. 대신 중간에 끼어들 때 모두가 비켜줄 필요 없이, 잡은 손 두 개만 바꾸면 돼요!',
  idea: ['맨 앞 스피키부터 손을 따라가요.', '넣을 때는 새 스피키가 뒷사람을 먼저 잡고, 앞사람이 새 스피키를 잡아요.', '뺄 때는 앞사람이 한 명 건너 다음을 잡으면 끝이에요.'],
  facts: [['찾아가기', 'O(n)'], ['바로 뒤에 넣고 빼기', 'O(1)'], ['가운데 번호로 접근', 'O(n)']],
  when: '넣고 빼는 자리를 이미 알고 있을 때 좋아요. 순서대로 훑기만 한다면 배열이 보통 더 빨라요. 컴퓨터는 붙어 있는 걸 좋아하거든요.',
  code: ['let node = head;', 'while (node.next && node.next.key < key)', '  node = node.next;', 'fresh.next = node.next;       // 새 스피키가 먼저 잡고', 'node.next = fresh;            // 앞사람이 바꿔 잡기', '', '// 빼기: 한 명 건너 잡기', 'node.next = node.next.next;'],
  make(rand = Math.random) {
    const nums = sample(9, 60, rand), line = nums.slice(0, 5).sort((a, b) => a - b), add = nums.slice(5, 7), r = new Recorder<BoardView>({ rows: [{ cells: [] }], face: 'content', given: nums }), v = r.view;
    const show = (tone: (i: number) => Tone = () => '', extra?: number) => {
      v.rows = [{ name: '맨 앞부터 손잡은 순서', cells: ['앞', ...line].flatMap((t, i) => [{ t, k: tone(i - 1) }, { t: i < line.length ? '→' : '끝', k: 'dim' as Tone }]) }];
      if (extra !== undefined) v.rows.push({ name: '새로 온 스피키', cells: [{ t: extra, k: 'a' }] });
    };
    const walk = (key: number, extra?: number) => {
      let at = -1;
      for (;;) {
        const next = line[at + 1], go = next !== undefined && next < key;
        show(i => (i === at ? 'at' : i === at + 1 ? 'from' : ''), extra);
        r.add('cmp', 1, `${at < 0 ? '맨 앞이에요.' : `${line[at]}번 스피키예요.`} 다음은 ${next === undefined ? '아무도 없어요' : `${next}번이에요`}.`, { q: '손을 따라 한 칸 더 갈까요?', yes: go });
        if (!go) return at;
        at++;
      }
    };
    show();
    r.add('info', 0, '번호가 작은 순서로 손잡은 줄이에요. 스피키는 맨 앞밖에 몰라요!');
    for (const key of add) {
      const at = walk(key, key);
      show(i => (i === at + 1 ? 'from' : i === at ? 'at' : ''), key);
      r.add('read', 3, `여기예요! 새 ${key}번이 ${line[at + 1] === undefined ? '줄의 끝' : `${line[at + 1]}번`}을 먼저 잡아요. 앞사람 손부터 놓으면 뒷줄을 전부 잃어버려요!`);
      line.splice(at + 1, 0, key);
      show(i => (i === at + 1 ? 'good' : ''));
      r.add('swap', 4, `앞사람이 ${key}번을 잡으면 끝! 아무도 자리를 옮기지 않았어요.`);
    }
    const gone = line[between(1, line.length - 2, rand)], at = walk(gone);
    show(i => (i === at + 1 ? 'bad' : i === at ? 'at' : ''));
    r.add('read', 7, `${gone}번 스피키는 집에 갈 시간이에요. 앞사람이 그다음을 잡으면 돼요.`);
    line.splice(at + 1, 1);
    show(i => (i === at ? 'good' : ''));
    v.ans = [...line];
    v.given = { all: nums.slice(0, 7), gone };
    v.face = 'laugh';
    r.add('done', 7, `${gone}번이 빠졌어요. 손 하나만 바꿔 잡았는데 줄이 멀쩡해요!`);
    return { steps: r.steps };
  },
};

const deque: Scene<BoardView> = {
  id: 'deque', name: '덱', face: 'shake', stage: 'board', again: '다른 낱말', pace: 1.4, tagline: '앞문도 뒷문도 열려 있어요',
  story: '스택은 문이 하나, 큐는 들어가는 문과 나가는 문이 따로예요. 덱은 양쪽 문으로 다 드나들 수 있어요! 앞뒤에서 한 글자씩 꺼내면, 거꾸로 읽어도 같은 말인지 금방 알아요.',
  idea: ['글자를 뒷문으로 차례차례 넣어요.', '앞문과 뒷문에서 하나씩 꺼내 비교해요.', '한 번이라도 다르면 아니에요. 하나 이하로 남으면 성공!'],
  facts: [['앞에 넣고 빼기', 'O(1)'], ['뒤에 넣고 빼기', 'O(1)'], ['회문 검사', 'O(n)']],
  when: '최근 것과 오래된 것을 둘 다 꺼내야 할 때 써요. 슬라이딩 윈도의 최댓값을 구할 때도 나와요.',
  code: ['const d = [...text];', 'while (d.length > 1) {', '  const front = d.shift(), back = d.pop();', '  if (front !== back) return false;', '}', 'return true;'],
  make(rand = Math.random) {
    const words = ['기러기러기', '스피키키피스', '볼따따볼', '스피키', '흐엥흐', '토마토', '엥흐흐엥', '스피키피스', '볼따구따볼'], text = words[between(0, words.length - 1, rand)], r = new Recorder<BoardView>({ rows: [], face: 'shake', given: text }), v = r.view;
    let lo = 0, hi = text.length - 1;
    const show = (k: Tone = '') => { v.rows = [{ name: '앞문 ← 덱 → 뒷문', cells: cells([...text], i => (i < lo || i > hi ? 'dim' : i === lo || i === hi ? k : '')) }]; };
    show();
    r.add('info', 0, `"${text}"를 한 글자씩 덱에 넣었어요. 거꾸로 읽어도 똑같을까요?`);
    while (lo < hi) {
      const same = text[lo] === text[hi];
      show('at');
      r.add('cmp', 3, `앞문에서 "${text[lo]}", 뒷문에서 "${text[hi]}"가 나왔어요.`, { q: '두 글자가 똑같나요?', yes: same });
      if (!same) { show('bad'); v.ans = false; v.face = 'sob'; r.add('info', 3, '흐엥, 달라요! 거꾸로 읽으면 다른 말이 돼요.'); return { steps: r.steps }; }
      show('good');
      r.add('set', 2, '똑같아요! 둘 다 내보내고 안쪽을 봐요.');
      lo++; hi--;
    }
    show('good');
    v.ans = true;
    v.face = 'laugh';
    r.add('done', 5, `다 맞았어요! "${text}"는 거꾸로 읽어도 "${text}"예요.`);
    return { steps: r.steps };
  },
};

const hashmap: Scene<BoardView> = {
  id: 'hashmap', name: '해시맵', face: 'delight', stage: 'board', again: '새 서랍장', pace: 1.4, tagline: '이름만 대면 서랍이 나와요',
  story: '간식을 서랍에 넣을 건데, 아무 데나 넣으면 나중에 못 찾아요. 그래서 이름으로 숫자를 만들고 그 번호 서랍에 넣어요. 같은 서랍에 둘이 들어가면? 줄줄이 매달면 돼요!',
  idea: ['이름을 숫자로 바꾸고 서랍 수로 나눈 나머지를 구해요.', '그 서랍에 매달린 것만 하나씩 확인해요.', '서랍에 비해 물건이 많아지면 서랍장을 두 배로 늘려요.'],
  facts: [['넣기와 찾기, 평균', 'O(1)'], ['모두 한 서랍에 몰리면', 'O(n)'], ['서랍 늘리기', 'O(n), 가끔만']],
  when: '자바스크립트의 Map, 파이썬의 dict가 이런 생각으로 만들어졌어요. 탐색관의 해시 탐색은 옆자리로 가고, 여기는 한 서랍에 매다는 방식이에요.',
  code: ['function put(key, value) {', '  let i = hash(key) % box.length;', '  for (const e of box[i])', '    if (e.key === key) { e.value = value; return; }', '  box[i].push({ key, value });', '  if (++count > box.length) grow();   // 서랍 두 배로', '}'],
  make(rand = Math.random) {
    const names = shuffle(['호박죽', '사탕', '쿠키', '젤리', '푸딩', '초콜릿', '붕어빵', '떡꼬치'], rand).slice(0, 6), order = [...names.slice(0, 5), names[1], names[5]];
    let box: { key: string; value: number }[][] = [[], [], [], []], count = 0;
    const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 997, 7);
    const r = new Recorder<BoardView>({ rows: [], given: order }), v = r.view;
    const show = (i = -1, j = -1, k: Tone = 'at') => { v.rows = box.map((b, x) => ({ cells: [{ t: `${x}번 서랍`, k: x === i ? 'from' : 'dim' }, ...b.map((e, y) => ({ t: e.key, s: `${e.value}개`, k: x === i && y === j ? k : '' as Tone }))] })); };
    show();
    r.add('info', 0, '서랍 4개짜리 간식 서랍장이에요. 아직 텅 비었어요. 흐엥.');
    order.forEach((key, n) => {
      const value = n + 1, h = hash(key), i = h % box.length;
      show(i);
      r.add('read', 1, `"${key}"를 숫자로 바꾸면 ${h}. ${box.length}로 나눈 나머지는 ${i}, ${i}번 서랍이에요!`, box[i].length ? undefined : undefined);
      const j = box[i].findIndex(e => e.key === key);
      r.add('cmp', 2, box[i].length ? `${i}번 서랍에 벌써 ${box[i].length}개가 매달려 있어요. 이름을 확인해요.` : `${i}번 서랍은 비어 있어요.`, { q: `이 서랍에 "${key}"가 이미 있을까요?`, yes: j >= 0 });
      if (j >= 0) { box[i][j].value = value; show(i, j, 'good'); r.add('set', 3, `이미 있어요! 새로 매달지 말고 개수만 ${value}개로 고쳐요.`); return; }
      box[i].push({ key, value });
      count++;
      show(i, box[i].length - 1, 'good');
      r.add('swap', 4, box[i].length > 1 ? '같은 서랍에 또 들어왔어요(충돌). 싸우지 마세요! 뒤에 매달면 돼요.' : '빈 서랍에 쏙 넣었어요.');
      if (count > box.length) {
        const old = box;
        box = Array.from({ length: old.length * 2 }, () => []);
        for (const e of old.flat()) box[hash(e.key) % box.length].push(e);
        show();
        r.add('swap', 5, `간식이 ${count}개인데 서랍은 ${old.length}개라 비좁아요! 서랍을 ${box.length}개로 늘리고 자리를 전부 다시 계산했어요.`);
      }
    });
    v.ans = Object.fromEntries(box.flat().map(e => [e.key, e.value]));
    r.add('done', 6, `간식 ${count}종류를 다 넣었어요. 이름만 대면 바로 꺼낼 수 있어요!`);
    return { steps: r.steps };
  },
};

interface Avl { v: number; l: number; r: number; h: number }
const avl: Scene<GraphView> = {
  id: 'avl', name: 'AVL 트리', face: 'proud', stage: 'graph', again: '새 가족', pace: 1.4, tagline: '한쪽으로 기울지 마세요!',
  story: '이진 탐색 트리에 순서대로 넣으면 한 줄로 축 늘어져요. AVL 트리는 양쪽 높이가 2칸 이상 차이 나면 바로 빙글 돌려서 균형을 맞춰요. 스피키는 언제나 반듯해요!',
  idea: ['이진 탐색 트리처럼 빈자리에 매달아요.', '올라오면서 왼쪽과 오른쪽의 높이를 재요.', '2칸 차이가 나면 회전해서 가운데 값을 위로 올려요.'],
  facts: [['찾기, 넣기, 빼기', 'O(log n)'], ['높이', '약 1.44 log₂ n 이하'], ['한 번 넣을 때 고치기', '많아야 한 군데']],
  when: '찾는 일이 아주 많을 때 좋아요. 넣고 빼는 일이 많으면 조금 느슨한 레드-블랙 트리를 더 자주 써요.',
  code: ['function insert(node, key) {', '  if (!node) return new Node(key);', '  if (key < node.key) node.left = insert(node.left, key);', '  else node.right = insert(node.right, key);', '  const tilt = height(node.left) - height(node.right);', '  if (tilt > 1) return fixLeft(node);     // 왼쪽이 무거움', '  if (tilt < -1) return fixRight(node);   // 오른쪽이 무거움', '  return node;', '}'],
  make(rand = Math.random) {
    const seed = sample(8, 60, rand).sort((a, b) => a - b), keys = [...seed.slice(2, 6), ...shuffle([seed[0], seed[1], seed[6], seed[7]], rand)]; // 앞쪽을 순서대로 넣어 기울게 만든다
    const N: Avl[] = [], r = new Recorder<GraphView>({ nodes: [], edges: [], given: keys }), v = r.view;
    let root = -1;
    const H = (i: number) => (i < 0 ? 0 : N[i].h), fit = (i: number) => { N[i].h = 1 + Math.max(H(N[i].l), H(N[i].r)); };
    const show = (tone: (i: number) => Tone = () => '') => {
      const at = place(root, i => [N[i].l, N[i].r]), ids = [...at.keys()], pos = new Map(ids.map((i, k) => [i, k]));
      v.nodes = ids.map(i => ({ ...at.get(i)!, t: N[i].v, s: `높이 ${N[i].h}`, k: tone(i) }));
      v.edges = ids.flatMap(i => [N[i].l, N[i].r].filter(c => c >= 0).map(c => ({ a: pos.get(i)!, b: pos.get(c)! })));
    };
    const spin = (i: number, left: boolean) => { const c = left ? N[i].l : N[i].r; if (left) { N[i].l = N[c].r; N[c].r = i; } else { N[i].r = N[c].l; N[c].l = i; } fit(i); fit(c); return c; };
    const go = (i: number, key: number, link: (x: number) => void): void => {
      if (i < 0) { link(N.push({ v: key, l: -1, r: -1, h: 1 }) - 1); show(x => (N[x].v === key ? 'good' : '')); r.add('swap', 1, `${key}번 스피키를 빈자리에 매달았어요.`); return; }
      const left = key < N[i].v;
      show(x => (x === i ? 'at' : ''));
      r.add('cmp', left ? 2 : 3, `${key}번과 ${N[i].v}번을 비교해요.`, { q: '왼쪽으로 내려갈까요?', yes: left });
      go(left ? N[i].l : N[i].r, key, x => { if (left) N[i].l = x; else N[i].r = x; });
      fit(i);
      const tilt = H(N[i].l) - H(N[i].r), heavy = Math.abs(tilt) > 1;
      show(x => (x === i ? (heavy ? 'bad' : 'from') : ''));
      r.add('cmp', 4, `${N[i].v}번의 왼쪽 높이는 ${H(N[i].l)}, 오른쪽 높이는 ${H(N[i].r)}이에요.`, { q: '너무 기울었나요?', yes: heavy });
      if (!heavy) return;
      const big = tilt > 1, c = big ? N[i].l : N[i].r, inner = big ? H(N[c].r) > H(N[c].l) : H(N[c].l) > H(N[c].r);
      if (inner) { const x = spin(c, !big); if (big) N[i].l = x; else N[i].r = x; show(y => (y === x ? 'from' : y === i ? 'bad' : '')); r.add('swap', big ? 5 : 6, '안쪽이 볼록 튀어나왔어요. 먼저 아이를 살짝 돌려 한 줄로 펴요.'); }
      const top = spin(i, big);
      link(top);
      show(x => (x === top ? 'good' : ''));
      r.add('swap', big ? 5 : 6, `빙글! ${N[top].v}번이 위로 올라왔어요. 이제 안 기울었죠?`);
    };
    r.add('info', 0, '번호를 하나씩 매달 거예요. 기울면 스피키가 바로 고칠게요!');
    for (const k of keys) go(root, k, x => { root = x; });
    show();
    const walk = (i: number): number[] => (i < 0 ? [] : [...walk(N[i].l), N[i].v, ...walk(N[i].r)]);
    v.ans = { order: walk(root), balanced: v.nodes.length === keys.length && N.every(n => Math.abs(H(n.l) - H(n.r)) < 2) };
    r.add('done', 7, `${keys.length}마리가 전부 매달렸는데 높이는 ${H(root)}! 아주 반듯해요.`);
    return { steps: r.steps };
  },
};

const trie: Scene<GraphView> = {
  id: 'trie', name: '트라이', face: 'dumb', stage: 'graph', again: '다시 외우기', pace: 1.6, tagline: '"스"만 쳐도 다 알아요',
  story: '"스피키", "스피커", "스티커"는 앞이 똑같아요. 똑같은 걸 세 번 외우기 싫어요! 같은 앞부분은 한 길로 합치고, 달라지는 곳에서만 갈라져요.',
  idea: ['맨 위에서 시작해 글자를 하나씩 따라 내려가요.', '길이 없으면 새로 만들어요.', '낱말이 끝나는 자리에 표시를 해둬요.'],
  facts: [['넣기와 찾기', 'O(낱말 길이)'], ['낱말이 몇 개든', '찾는 시간은 그대로'], ['단점', '메모리를 많이 씀']],
  when: '자동 완성, 사전, 인터넷 주소 찾기에 써요. 앞글자가 같은 걸 모두 찾을 때 최고예요.',
  code: ['let node = root;', 'for (const ch of word) {', '  if (!node.next[ch]) node.next[ch] = new Node();', '  node = node.next[ch];', '}', 'node.end = true;              // 여기서 낱말 끝', '', '// 찾기: 길을 따라가다 끊기면 없음'],
  make(rand = Math.random) {
    const pool = ['스피키', '스피커', '스티커', '스피드', '볼따구', '볼펜', '볼링', '스키'], words = shuffle(pool, rand).slice(0, 5), kids: Map<string, number>[] = [new Map()], ch = ['시작'], end = [false];
    const r = new Recorder<GraphView>({ nodes: [], edges: [], given: words }), v = r.view;
    const show = (tone: (i: number) => Tone = () => '') => {
      const at: { x: number; y: number }[] = [], edges: GraphView['edges'] = [];
      let leaf = 0;
      const walk = (i: number, d: number): number => { const xs = [...kids[i].values()].map(c => { edges.push({ a: i, b: c }); return walk(c, d + 1); }); const x = xs.length ? (xs[0] + xs.at(-1)!) / 2 : leaf++; at[i] = { x, y: 50 + d * 130 }; return x; };
      walk(0, 0);
      v.nodes = at.map((p, i) => ({ x: 45 + ((p.x + 0.5) * 510) / leaf, y: p.y, t: ch[i], s: end[i] ? '끝' : '', k: tone(i), small: i > 0 }));
      v.edges = edges;
    };
    show();
    r.add('info', 0, '낱말을 하나씩 외울 거예요. 시작 자리에서 출발!');
    for (const w of words) {
      let node = 0;
      const path = [0];
      for (const c of w) {
        const has = kids[node].has(c);
        show(i => (i === node ? 'at' : path.includes(i) ? 'from' : ''));
        r.add('cmp', 2, `"${w}"를 외우는 중이에요. 다음 글자는 "${c}".`, { q: `"${c}"로 가는 길이 벌써 있을까요?`, yes: has });
        if (!has) { kids[node].set(c, kids.push(new Map()) - 1); ch.push(c); end.push(false); }
        node = kids[node].get(c)!;
        path.push(node);
        show(i => (i === node ? 'good' : path.includes(i) ? 'from' : ''));
        r.add(has ? 'read' : 'swap', has ? 3 : 2, has ? '길이 있어요! 또 만들 필요 없이 그대로 가요.' : `길이 없어서 "${c}"를 새로 달았어요.`);
      }
      end[node] = true;
      show(i => (i === node ? 'good' : path.includes(i) ? 'from' : ''));
      r.add('set', 5, `"${w}"는 여기서 끝! 표시를 해둬요. 표시가 없으면 "${w}"를 외웠는지 앞부분일 뿐인지 몰라요.`);
    }
    show();
    v.ans = { nodes: kids.length - 1, words: end.filter(Boolean).length };
    r.add('done', 7, `글자는 모두 ${words.join('').length}개인데 ${kids.length - 1}칸으로 다 외웠어요! 스피키는 똑똑해요.`);
    return { steps: r.steps };
  },
};

const dsu: Scene<GraphView> = {
  id: 'dsu', name: '유니온 파인드', face: 'moved', stage: 'graph', again: '새 친구들', pace: 1.4, tagline: '우리 같은 편 맞죠?',
  story: '스피키들이 하나둘 친구가 돼요. 친구의 친구도 같은 편이에요. 그런데 둘이 같은 편인지 어떻게 금방 알까요? 무리마다 대장을 정하고, 대장이 같은지만 보면 돼요!',
  idea: ['처음엔 모두 자기가 대장이에요.', '합칠 때는 한쪽 대장이 다른 쪽 대장 밑으로 들어가요.', '대장을 찾으러 간 김에 모두를 대장 바로 밑에 붙여요.'],
  facts: [['합치기와 찾기', '거의 O(1)'], ['정확히는', 'O(α(n)), 현실에선 4 이하'], ['못 하는 것', '한번 합친 걸 다시 나누기']],
  when: '크루스칼, 미로 만들기, 그림에서 이어진 덩어리 찾기에 써요.',
  code: ['function find(x) {', '  if (boss[x] !== x) boss[x] = find(boss[x]);  // 간 김에 바로 붙이기', '  return boss[x];', '}', 'function union(a, b) {', '  a = find(a); b = find(b);', '  if (a === b) return false;   // 이미 같은 편', '  if (size[a] < size[b]) [a, b] = [b, a];', '  boss[b] = a; size[a] += size[b];', '  return true;', '}'],
  make(rand = Math.random) {
    const n = 8, boss = Array.from({ length: n }, (_, i) => i), size = Array(n).fill(1), pairs: [number, number][] = [];
    while (pairs.length < 9) { const a = between(0, n - 1, rand), b = between(0, n - 1, rand); if (a !== b && !pairs.some(p => p.includes(a) && p.includes(b))) pairs.push([a, b]); }
    const r = new Recorder<GraphView>({ nodes: [], edges: [], given: pairs }), v = r.view;
    const show = (tone: (i: number) => Tone = () => '') => {
      const at: { x: number; y: number }[] = [];
      let leaf = 0;
      const walk = (i: number, d: number): number => { const xs = boss.flatMap((b, c) => (b === i && c !== i ? [walk(c, d + 1)] : [])); const x = xs.length ? (xs[0] + xs.at(-1)!) / 2 : leaf++; at[i] = { x, y: 70 + d * 130 }; return x; };
      boss.forEach((b, i) => { if (b === i) walk(i, 0); });
      v.nodes = at.map((p, i) => ({ x: ((p.x + 0.5) * 600) / leaf, y: p.y, t: i + 1, s: boss[i] === i ? '대장' : '', k: tone(i) }));
      v.edges = boss.flatMap((b, i) => (b === i ? [] : [{ a: i, b, dir: true }]));
    };
    const top = (x: number): number => (boss[x] === x ? x : top(boss[x]));
    const find = (x: number) => {
      const road = [x];
      while (boss[road.at(-1)!] !== road.at(-1)) road.push(boss[road.at(-1)!]);
      const t = road.at(-1)!;
      if (road.length > 2) { road.forEach(i => { boss[i] = t; }); show(i => (i === t ? 'from' : road.includes(i) ? 'good' : '')); r.add('set', 1, `${x + 1}번의 대장은 ${t + 1}번! 찾아간 김에 만난 스피키를 전부 대장 바로 밑에 붙였어요. 다음엔 금방 찾아요.`); }
      return t;
    };
    show();
    r.add('info', 0, '스피키 8마리가 아직 서먹서먹해요. 모두 자기가 대장이에요.');
    for (const [a, b] of pairs) {
      show(i => (i === a || i === b ? 'at' : ''));
      const same = top(a) === top(b);
      r.add('cmp', 5, `${a + 1}번과 ${b + 1}번이 악수를 해요.`, { q: '둘은 이미 같은 편일까요?', yes: same });
      let x = find(a), y = find(b);
      if (same) { show(i => (i === x ? 'from' : '')); r.add('info', 6, `둘 다 대장이 ${x + 1}번이에요. 이미 같은 편이라 할 일이 없어요.`); continue; }
      if (size[x] < size[y]) [x, y] = [y, x];
      boss[y] = x;
      size[x] += size[y];
      show(i => (i === x ? 'good' : i === y ? 'from' : ''));
      r.add('swap', 8, `작은 편의 대장 ${y + 1}번이 ${x + 1}번 밑으로 들어가요. 이제 ${size[x]}마리가 한편!`);
    }
    show();
    v.ans = boss.map((_, i) => top(i));
    r.add('done', 9, `남은 무리는 ${new Set(v.ans).size}개예요. 다들 사이좋게 지내세요!`);
    return { steps: r.steps };
  },
};

const segment: Scene<GraphView> = {
  id: 'segment', name: '세그먼트 트리', face: 'calm', stage: 'graph', again: '새 간식 줄', pace: 1.4, tagline: '여기부터 저기까지 다 더하면?',
  story: '간식 바구니 8개가 있어요. "3번부터 6번까지 몇 개예요?" 하고 자꾸 물어보면 매번 더해야 해서 힘들어요. 그래서 둘씩, 넷씩, 미리 더해둔 표를 층층이 쌓아둬요!',
  idea: ['바구니를 둘씩 묶어 합을 적고, 그걸 또 둘씩 묶어요.', '물어본 구간에 쏙 들어가는 큰 묶음을 골라 더해요.', '바구니 하나가 바뀌면 그 위로 지나는 칸만 고쳐요.'],
  facts: [['만들기', 'O(n)'], ['구간 합 구하기', 'O(log n)'], ['하나 고치기', 'O(log n)']],
  when: '값이 자주 바뀌면서 구간의 합, 최댓값, 최솟값을 계속 물어볼 때 써요. 값이 안 바뀐다면 누적합이면 충분해요.',
  code: ['function sum(node, lo, hi, L, R) {', '  if (R < lo || hi < L) return 0;      // 하나도 안 겹침', '  if (L <= lo && hi <= R) return tree[node];  // 통째로 포함', '  const mid = (lo + hi) >> 1;', '  return sum(2 * node, lo, mid, L, R)', '    + sum(2 * node + 1, mid + 1, hi, L, R);', '}', '// 고치기: 바닥에서 꼭대기까지 올라가며 다시 더하기', 'for (i += n; i; i >>= 1) tree[i] = tree[2*i] + tree[2*i+1];'],
  make(rand = Math.random) {
    const a = Array.from({ length: 8 }, () => between(1, 9, rand)), T = [0, ...Array(7).fill(0), ...a], r = new Recorder<GraphView>({ nodes: [], edges: [] }), v = r.view;
    for (let i = 7; i; i--) T[i] = T[2 * i] + T[2 * i + 1];
    const show = (tone: (i: number) => Tone = () => '') => {
      v.nodes = T.slice(1).map((t, k) => { const i = k + 1, d = Math.floor(Math.log2(i)), w = 600 / 2 ** d; return { x: (i - 2 ** d + 0.5) * w, y: 60 + d * 135, t, s: d === 3 ? `${i - 7}번` : '', k: tone(i), small: true }; });
      v.edges = T.slice(2).map((_, k) => ({ a: ((k + 2) >> 1) - 1, b: k + 1 }));
    };
    show();
    r.add('info', 0, `바구니에 든 간식은 ${a.join(', ')}개예요. 위 칸에는 아래 두 칸의 합을 미리 적어뒀어요.`);
    const ask = () => {
      const L = between(0, 4, rand), R = between(L + 2, 7, rand), seen = new Map<number, Tone>();
      let total = 0;
      v.say = `${L + 1}번부터 ${R + 1}번까지의 합은?`;
      const go = (i: number, lo: number, hi: number) => {
        const none = R < lo || hi < L, all = L <= lo && hi <= R, name = lo === hi ? `${lo + 1}번 바구니` : `${lo + 1}~${hi + 1}번 묶음`;
        show(x => (x === i ? 'at' : seen.get(x) ?? ''));
        r.add('cmp', none ? 1 : 2, `${name}을 봐요.`.replace('바구니을', '바구니를'), { q: '물어본 구간에 통째로 들어가나요?', yes: all });
        if (none) { seen.set(i, 'dim'); show(x => seen.get(x) ?? ''); r.add('info', 1, '하나도 안 겹쳐요. 이 밑은 볼 필요도 없어요!'); return; }
        if (all) { total += T[i]; seen.set(i, 'good'); show(x => seen.get(x) ?? ''); r.add('set', 2, `쏙 들어가요! 미리 더해둔 ${T[i]}개를 그대로 써요. 지금까지 ${total}개.`); return; }
        seen.set(i, 'from');
        show(x => seen.get(x) ?? '');
        r.add('read', 4, '일부만 겹치니까 반으로 나눠서 양쪽에 물어봐요.');
        const mid = (lo + hi) >> 1;
        go(2 * i, lo, mid);
        go(2 * i + 1, mid + 1, hi);
      };
      go(1, 0, 7);
      v.say = `${L + 1}번부터 ${R + 1}번까지의 합은 ${total}개!`;
      r.add('done', 4, `답은 ${total}개예요! 전부 더하지 않고 칸 ${[...seen.values()].filter(k => k === 'good').length}개만 더했어요.`);
      return { L, R, total };
    };
    const first = ask(), before = [...a], p = between(0, 7, rand), add = between(1, 5, rand);
    v.say = `${p + 1}번 바구니에 간식 ${add}개를 더 넣었어요`;
    a[p] += add;
    const up: number[] = [];
    for (let i = p + 8; i; i >>= 1) { T[i] += add; up.push(i); show(x => (x === i ? 'at' : up.includes(x) ? 'good' : '')); r.add('swap', 8, i === 1 ? '꼭대기까지 고쳤어요. 딱 4칸만 고치면 끝이에요!' : `${T[i]}개로 고쳐 적고 위로 올라가요.`); }
    const second = ask();
    v.given = { before, after: [...a] };
    v.ans = [first, second];
    r.steps.at(-1)!.view = structuredClone(v);
    return { steps: r.steps };
  },
};

const bloom: Scene<BoardView> = {
  id: 'bloom', name: '블룸 필터', face: 'blank', stage: 'board', again: '새로 도장 찍기', pace: 1.2, tagline: '"없다"는 확실해요. "있다"는... 아마도?',
  story: '손님 이름을 전부 외우기엔 스피키 머리가 작아요. 그래서 이름마다 도장 3개를 정해진 칸에 찍어둬요. 나중에 도장이 하나라도 없으면 절대 온 적 없는 손님이에요!',
  idea: ['이름으로 자리 3개를 계산해 도장을 찍어요.', '확인할 때도 같은 자리 3개를 봐요.', '하나라도 비었으면 확실히 없음. 다 찍혀 있으면 아마 있음!'],
  facts: [['넣기와 확인', 'O(도장 수)'], ['없는데 있다고 착각', '가끔 함'], ['있는데 없다고 착각', '절대 안 함'], ['지우기', '못 함']],
  when: '커다란 창고를 뒤지기 전에 "혹시 없는 거 아니에요?" 하고 먼저 걸러낼 때 써요. 데이터베이스와 웹 캐시에서 많이 써요.',
  code: ['for (const h of hashes)            // 도장 찍기', '  bits[h(name) % m] = 1;', '', 'for (const h of hashes)            // 확인하기', '  if (!bits[h(name) % m]) return false;  // 확실히 없음', 'return true;                      // 아마 있음'],
  make(rand = Math.random) {
    const m = 16, all = shuffle(['네르', '버터', '코미', '마요', '에슈르', '루포', '비비', '쥬비', '스노키', '티그', '에르핀', '키디언'], rand), come = all.slice(0, 3), ask = shuffle([come[0], ...all.slice(3, 7)], rand);
    const spots = (s: string) => [7, 31, 101].map(p => [...s].reduce((h, c) => (h * p + c.charCodeAt(0)) % 9973, p) % m), bits: number[] = Array(m).fill(0), r = new Recorder<BoardView>({ rows: [], face: 'blank', given: { come, ask } }), v = r.view, ans: Record<string, boolean> = {};
    const show = (on: number[] = [], k: Tone = 'at') => { v.rows = [0, 1].map(y => ({ name: y ? undefined : '도장판', cells: bits.slice(y * 8, y * 8 + 8).map((b, x) => ({ t: b ? '●' : '', s: y * 8 + x, k: on.includes(y * 8 + x) ? k : b ? 'c' : '' as Tone })) })); };
    show();
    r.add('info', 0, '도장판 16칸이에요. 손님이 오면 이름으로 자리 3개를 계산해요.');
    for (const name of come) { const s = spots(name); s.forEach(i => { bits[i] = 1; }); show(s, 'good'); r.add('swap', 1, `${name} 손님이 왔어요! ${[...new Set(s)].join(', ')}번 칸에 도장 쾅!`); }
    for (const name of ask) {
      const s = spots(name), yes = s.every(i => bits[i]), real = come.includes(name);
      show(s);
      v.face = 'dumb';
      r.add('cmp', 4, `"${name} 손님, 온 적 있어요?" ${[...new Set(s)].join(', ')}번 칸을 확인해요.`, { q: '도장이 전부 찍혀 있나요?', yes });
      ans[name] = yes;
      v.face = yes && !real ? 'shock' : yes ? 'happy' : 'proud';
      show(s, yes ? (real ? 'good' : 'bad') : 'from');
      r.add('set', yes ? 5 : 4, !yes ? '빈칸이 있어요! 온 적 없는 손님이에요. 이건 확실해요.' : real ? '다 찍혀 있어요. 아마 온 손님! 이번엔 진짜였어요.' : '흐엥! 다 찍혀 있는데 사실은 안 온 손님이에요. 다른 손님들 도장이 겹친 거예요.');
    }
    v.ans = ans;
    show();
    r.add('done', 5, '"없다"고 한 건 한 번도 안 틀렸어요. 스피키 열심히 했는데, "있다"는 가끔 틀려도 봐주세요!');
    return { steps: r.steps };
  },
};

const lru: Scene<BoardView> = {
  id: 'lru', name: 'LRU 캐시', face: 'worry', stage: 'board', again: '다른 하루', pace: 1.4, tagline: '오래 안 놀아준 인형부터 정리해요',
  story: '침대에는 인형을 4개만 둘 수 있어요. 새 인형이 오면 하나는 창고로 가야 해요. 누구를 보낼까요? 제일 오래 안 안아준 인형이요. 미안해요, 흐엥.',
  idea: ['안아준 인형은 맨 앞으로 옮겨요.', '침대에 없으면 창고에서 가져와 맨 앞에 둬요.', '자리가 없으면 맨 뒤 인형을 창고로 보내요.'],
  facts: [['찾기와 옮기기', 'O(1)'], ['쓰는 자료구조', '해시맵 + 양방향 연결 리스트'], ['이름의 뜻', '가장 오래전에 쓴 것 (LRU)']],
  when: '브라우저, 데이터베이스, 운영체제가 "최근에 쓴 건 또 쓸 것 같다"고 믿을 때 써요.',
  code: ['function get(key) {', '  if (map.has(key)) {               // 있다! (hit)', '    moveToFront(map.get(key));', '  } else {                          // 없다 (miss)', '    if (map.size === cap) map.delete(removeLast().key);', '    map.set(key, addToFront(load(key)));', '  }', '  return map.get(key).value;', '}'],
  make(rand = Math.random) {
    const toys = ['곰', '토끼', '오리', '고래', '여우', '펭귄'], asks = Array.from({ length: 13 }, (_, i) => (i < 4 ? toys[i] : toys[between(0, 5, rand)])), bed: string[] = [], r = new Recorder<BoardView>({ rows: [], face: 'worry', given: asks }), v = r.view;
    let hit = 0;
    const show = (i = -1, k: Tone = 'good', out = '') => { v.rows = [{ name: '방금 안아줌 ← 침대 → 오래전에 안아줌', cells: Array.from({ length: 4 }, (_, x) => ({ t: bed[x] ?? '빈자리', k: x === i ? k : bed[x] ? '' : 'dim' as Tone })) }]; if (out) v.rows.push({ name: '창고로', cells: [{ t: out, k: 'bad' }] }); };
    show();
    r.add('info', 0, '4자리짜리 침대예요. 안고 싶은 인형을 차례로 불러요.');
    for (const key of asks) {
      const i = bed.indexOf(key);
      show(i, 'at');
      v.face = 'dumb';
      r.add('cmp', 1, `이번엔 ${key} 인형을 안고 싶어요.`, { q: `${key} 인형이 침대에 있나요?`, yes: i >= 0 });
      let out = '';
      if (i >= 0) { hit++; bed.splice(i, 1); } else if (bed.length === 4) out = bed.pop()!;
      bed.unshift(key);
      v.face = i >= 0 ? 'laugh' : out ? 'sob' : 'happy';
      show(0, 'good', out);
      r.add('swap', i >= 0 ? 2 : 5, i >= 0 ? '있어요! 꼭 안고 맨 앞에 눕혀요.' : out ? `없어서 창고에서 데려왔어요. 대신 제일 오래 안 안아준 ${out} 인형은 창고로... 흐엥.` : '없어서 창고에서 데려왔어요. 아직 빈자리가 있어요.');
    }
    v.ans = { bed: [...bed], hit };
    v.face = 'laugh';
    r.add('done', 7, `${asks.length}번 중에 ${hit}번은 창고에 안 가고 바로 안았어요!`);
    return { steps: r.steps };
  },
};
export const STRUCTURES_MORE: Scene[] = [list, deque, hashmap, avl, trie, dsu, segment, bloom, lru];
