import { Recorder, type Scene } from './scene.ts';
import { between, shuffle, type GraphView, type Tone } from './views.ts';

// 마을 지도 하나를 여러 알고리즘이 함께 쓴다.
const NAME = ['가', '나', '다', '라', '마', '바', '사'];
const POS = [[70, 285], [205, 95], [205, 465], [315, 285], [430, 95], [430, 465], [540, 285]];
const ROADS: [number, number][] = [[0, 1], [0, 2], [1, 3], [2, 3], [1, 4], [2, 5], [3, 4], [3, 5], [4, 6], [5, 6], [0, 3], [3, 6]];
const town = (i: number) => `${NAME[i]} 마을`;
const nodesOf = (label: (i: number) => string | number = () => ''): GraphView['nodes'] => POS.map(([x, y], i) => ({ x, y, t: NAME[i], s: label(i), k: '' }));
type Road = { a: number; b: number; w: number };
const weights = (rand: () => number): Road[] => { const w = shuffle(Array.from({ length: 14 }, (_, i) => i + 1), rand); return ROADS.map(([a, b], i) => ({ a, b, w: w[i] })); };
const tone = <T extends { k?: Tone }>(list: T[], f: (x: T, i: number) => Tone) => list.forEach((x, i) => { x.k = f(x, i); });

const topo: Scene<GraphView> = {
  id: 'topo', name: '위상 정렬', face: 'calm', stage: 'graph', again: '다른 외출', pace: 1.2, tagline: '양말 먼저! 신발은 나중에요!',
  story: '외출 준비에는 순서가 있어요. 양말을 신기 전에 신발을 신으면 다시 벗어야 해요. 흐엥. 먼저 할 일이 하나도 안 남은 것부터 차례로 하면 절대 안 꼬여요.',
  idea: ['할 일마다 "먼저 끝나야 하는 일"의 개수를 세요.', '0개인 일을 꺼내서 해요.', '그 일을 기다리던 일들의 개수를 하나씩 줄여요.'],
  facts: [['시간', 'O(V + E)'], ['조건', '빙글빙글 도는 순서가 없어야 함'], ['답', '여러 개일 수 있음']],
  when: '과목의 선수 조건, 프로그램 빌드 순서, 엑셀 계산 순서에 써요. 끝까지 했는데 남은 일이 있으면 순서가 돌고 돈다는 뜻이에요.',
  code: ['const ready = tasks.filter(t => need[t] === 0);', 'while (ready.length) {', '  const t = ready.shift();', '  order.push(t);', '  for (const next of after[t])', '    if (--need[next] === 0) ready.push(next);', '}'],
  make(rand = Math.random) {
    const jobs = ['세수', '속옷', '양말', '옷', '신발', '가방', '출발'], links = shuffle([[0, 1], [1, 3], [2, 4], [3, 4], [1, 2], [3, 5], [4, 6], [5, 6], [0, 2], [2, 5]], rand).filter((e, i) => i < 7 || e[1] === 6) as [number, number][], need = jobs.map((_, i) => links.filter(e => e[1] === i).length);
    const r = new Recorder<GraphView>({ nodes: nodesOf(i => `${need[i]}개 남음`).map((n, i) => ({ ...n, t: jobs[i] })), edges: links.map(([a, b]) => ({ a, b, dir: true })), say: '아직 아무것도 안 했어요', given: links }), v = r.view, order: number[] = [];
    let ready = jobs.map((_, i) => i).filter(i => !need[i]);
    const paint = (at = -1, next = -1) => { tone(v.nodes, (_, i) => (i === at ? 'at' : i === next ? 'from' : order.includes(i) ? 'good' : ready.includes(i) ? 'c' : '')); v.nodes.forEach((n, i) => { n.s = order.includes(i) ? `${order.indexOf(i) + 1}번째` : need[i] ? `${need[i]}개 남음` : '준비됨'; }); };
    paint();
    r.add('info', 0, '화살표는 "이걸 먼저 하세요!"예요. 지금 바로 할 수 있는 일은 노란색이에요.');
    while (ready.length) {
      const t = ready[0];
      ready = ready.slice(1);
      order.push(t);
      paint(t);
      v.say = order.map(i => jobs[i]).join(' → ');
      r.add('swap', 3, `"${jobs[t]}" 끝! 이걸 기다리던 일들을 확인해요.`);
      for (const e of v.edges) if (e.a === t) {
        need[e.b]--;
        const free = !need[e.b];
        if (free) ready.push(e.b);
        e.k = 'dim';
        paint(t, e.b);
        r.add('cmp', 5, `"${jobs[e.b]}"가 기다리던 일이 하나 줄어서 ${need[e.b]}개 남았어요.`, { q: `이제 "${jobs[e.b]}"를 할 수 있나요?`, yes: free });
      }
    }
    paint();
    v.ans = order;
    r.add('done', 6, '준비 끝! 한 번도 다시 벗지 않았어요. 다녀오겠습니다!');
    return { steps: r.steps };
  },
};

const kruskal: Scene<GraphView> = {
  id: 'kruskal', name: '크루스칼', face: 'evil', stage: 'graph', again: '새 지도', pace: 1.2, tagline: '제일 싼 다리부터 슥슥',
  story: '일곱 마을을 전부 이으려는데 돈이 조금밖에 없어요. 제일 싼 다리부터 놓아요. 그런데 이미 오갈 수 있는 마을 사이에 또 놓으면 낭비예요. 그런 다리는 놓지 마세요!',
  idea: ['다리를 싼 순서로 줄 세워요.', '양쪽 마을이 아직 안 이어졌으면 다리를 놓아요.', '이미 이어졌으면 빙 도는 길이 생기니까 건너뛰어요.'],
  facts: [['시간', 'O(E log E)'], ['쓰는 자료구조', '유니온 파인드'], ['다리 수', '마을 수 - 1개']],
  when: '전선, 수도관, 도로처럼 모두를 가장 싸게 이을 때 써요. 다리가 적은 지도에서 특히 좋아요.',
  code: ['roads.sort((a, b) => a.cost - b.cost);', 'for (const { a, b, cost } of roads) {', '  if (find(a) === find(b)) continue;  // 이미 이어짐', '  union(a, b);', '  total += cost;', '}'],
  make(rand = Math.random) {
    const roads = weights(rand), boss = NAME.map((_, i) => i), top = (x: number): number => (boss[x] === x ? x : top(boss[x])), r = new Recorder<GraphView>({ nodes: nodesOf(), edges: roads.map(e => ({ ...e, k: '' as Tone })), say: '쓴 돈 0원', given: roads }), v = r.view, tones: Tone[] = ['a', 'b', 'c', 'd', '', 'from', 'dim'];
    let total = 0, built = 0;
    const paint = () => tone(v.nodes, (_, i) => (boss.filter(x => top(x) === top(i)).length > 1 ? tones[[...new Set(boss.map(x => top(x)).filter(t => boss.filter(y => top(y) === t).length > 1))].indexOf(top(i))] : ''));
    r.add('info', 0, '다리마다 값이 적혀 있어요. 싼 것부터 볼게요!');
    for (const e of [...v.edges].sort((x, y) => (x.w as number) - (y.w as number))) {
      const ok = top(e.a) !== top(e.b);
      e.k = 'at';
      r.add('cmp', 2, `${e.w}원짜리 다리예요. ${town(e.a)}과 ${town(e.b)}을 이어요.`, { q: '놓아도 될까요?', yes: ok });
      if (!ok) { e.k = 'dim'; r.add('info', 2, '두 마을은 이미 오갈 수 있어요. 또 놓지 마세요! 돈 아까워요.'); continue; }
      boss[top(e.a)] = top(e.b);
      total += e.w as number;
      built++;
      e.k = 'good';
      paint();
      v.say = `쓴 돈 ${total}원, 다리 ${built}개`;
      r.add('swap', 3, '뚝딱! 색이 같은 마을끼리는 이제 오갈 수 있어요.');
      if (built === NAME.length - 1) break;
    }
    v.ans = total;
    r.add('done', 5, `모두 이어졌어요! ${total}원보다 싸게는 절대 못 이어요.`);
    return { steps: r.steps };
  },
};

const prim: Scene<GraphView> = {
  id: 'prim', name: '프림', face: 'happy', stage: 'graph', again: '새 지도', pace: 1.2, tagline: '우리 마을에서부터 야금야금',
  story: '이번엔 가 마을에서 시작해요. 우리 편 마을에서 바깥으로 나가는 다리 중 제일 싼 걸 하나씩 놓아요. 크루스칼과 방법은 다른데 드는 돈은 똑같아요. 신기하죠?',
  idea: ['시작 마을 하나를 우리 편으로 해요.', '우리 편과 바깥을 잇는 다리 중 가장 싼 걸 골라요.', '새 마을을 우리 편에 넣고 반복해요.'],
  facts: [['시간 (이진 힙)', 'O(E log V)'], ['쓰는 자료구조', '우선순위 큐'], ['다리 수', '마을 수 - 1개']],
  when: '다리가 아주 많은 지도에서 좋아요. 값을 온 거리로 바꾸면 다익스트라와 거의 똑같은 모양이에요.',
  code: ['const mine = new Set([start]);', 'while (mine.size < n) {', '  const road = cheapest(r => mine.has(r.a) !== mine.has(r.b));', '  mine.add(road.a); mine.add(road.b);', '  total += road.cost;', '}'],
  make(rand = Math.random) {
    const roads = weights(rand), r = new Recorder<GraphView>({ nodes: nodesOf(), edges: roads.map(e => ({ ...e, k: '' as Tone })), say: '쓴 돈 0원', given: roads }), v = r.view, mine = new Set([0]);
    let total = 0;
    const edge = (e: GraphView['edges'][number]) => mine.has(e.a) !== mine.has(e.b);
    v.nodes[0].k = 'good';
    r.add('info', 0, '가 마을에서 시작해요. 여기가 스피키네 집이에요!');
    while (mine.size < NAME.length) {
      const out = v.edges.filter(edge), best = out.reduce((x, y) => ((y.w as number) < (x.w as number) ? y : x)), other = out[between(0, out.length - 1, rand)];
      out.forEach(e => { e.k = 'from'; });
      r.add('cmp', 2, `바깥으로 나가는 다리가 노란색으로 ${out.length}개 있어요. ${out.map(e => e.w).sort((a, b) => (a as number) - (b as number)).join(', ')}원이에요.`, { q: `이번에 ${other.w}원짜리 다리를 놓을까요?`, yes: other === best });
      const fresh = mine.has(best.a) ? best.b : best.a;
      mine.add(fresh);
      total += best.w as number;
      v.edges.forEach(e => { if (e.k === 'from') e.k = ''; });
      best.k = 'good';
      v.edges.forEach(e => { if (!e.k && mine.has(e.a) && mine.has(e.b)) e.k = 'dim'; });
      v.nodes[fresh].k = 'good';
      v.say = `쓴 돈 ${total}원, 우리 편 ${mine.size}곳`;
      r.add('swap', 3, `가장 싼 ${best.w}원 다리로 ${town(fresh)}이 우리 편이 됐어요!`);
    }
    v.ans = total;
    r.add('done', 5, `모두 우리 편! ${total}원 들었어요. 크루스칼로 해도 똑같은 값이에요.`);
    return { steps: r.steps };
  },
};

const bellman: Scene<GraphView> = {
  id: 'bellman', name: '벨만-포드', face: 'dread', stage: 'graph', again: '새 지도', pace: 1.8, tagline: '돈을 돌려주는 길도 있어요',
  story: '어떤 길은 지나가면 오히려 간식을 줘요. 비용이 마이너스인 거예요! 그러면 다익스트라는 헷갈려요. 이미 확정한 길보다 더 싼 길이 나중에 나타나거든요. 벨만-포드는 그냥 모든 길을 여러 번 다시 봐요.',
  idea: ['시작 마을만 0원, 나머지는 모름으로 둬요.', '모든 길을 하나씩 보며 더 싸면 고쳐요.', '이걸 마을 수 - 1바퀴 하면 끝! 더 하면 줄어드는 곳은 끝없이 버는 고리예요.'],
  facts: [['시간', 'O(V × E)'], ['마이너스 비용', '괜찮음'], ['끝없이 버는 고리', '찾아낼 수 있음']],
  when: '비용이 마이너스일 수 있는 문제, 환전으로 돈이 불어나는 고리 찾기에 써요. 마이너스가 없으면 다익스트라가 빨라요.',
  code: ['dist.fill(Infinity); dist[start] = 0;', 'for (let k = 1; k < n; k++) {', '  let changed = false;', '  for (const { a, b, cost } of roads)', '    if (dist[a] + cost < dist[b]) {', '      dist[b] = dist[a] + cost; changed = true;', '    }', '  if (!changed) break;            // 더 줄어들 곳이 없음', '}'],
  make(rand = Math.random) {
    // 뒤로 가는 길이 없는 지도라 끝없이 버는 고리는 생기지 않는다. 마지막 길부터 보게 해서 여러 바퀴가 필요하다.
    const roads = shuffle(ROADS.map(([a, b]) => ({ a, b, w: rand() < 0.3 ? -between(1, 4, rand) : between(2, 9, rand) })), rand).slice(0, 10).sort((x, y) => y.a - x.a), dist: number[] = Array(7).fill(Infinity);
    const r = new Recorder<GraphView>({ nodes: nodesOf(), edges: roads.map(e => ({ ...e, dir: true })), say: '1바퀴째', given: roads }), v = r.view, label = () => v.nodes.forEach((n, i) => { n.s = dist[i] === Infinity ? '모름' : `${dist[i]}원`; });
    dist[0] = 0;
    label();
    r.add('info', 0, '가 마을에서 출발해요. 마이너스가 적힌 길은 지나가면 돈을 줘요!');
    let lap = 1;
    for (; lap < 7; lap++) {
      let changed = false;
      v.say = `${lap}바퀴째`;
      for (const e of v.edges) {
        const via = dist[e.a] + (e.w as number), less = via < dist[e.b];
        tone(v.edges, x => (x === e ? 'at' : '')); tone(v.nodes, (_, i) => (i === e.a ? 'from' : i === e.b ? 'at' : ''));
        r.add('cmp', 4, dist[e.a] === Infinity ? `${town(e.a)}에 가는 법을 아직 몰라요. 이 길은 못 써요.` : `${town(e.a)}까지 ${dist[e.a]}원, 이 길은 ${e.w}원. 합치면 ${via}원이에요.`, { q: `${town(e.b)}에 더 싸게 갈 수 있나요?`, yes: less });
        if (less) { dist[e.b] = via; changed = true; label(); v.nodes[e.b].k = 'good'; r.add('set', 5, `${town(e.b)}까지 ${via}원으로 고쳤어요!`); }
      }
      tone(v.edges, () => ''); tone(v.nodes, () => '');
      if (!changed) { r.add('info', 7, '한 바퀴를 돌았는데 하나도 안 줄었어요. 이제 그만해도 돼요!'); break; }
      r.add('read', 1, `${lap}바퀴를 다 돌았어요. 고친 곳이 있으니 한 바퀴 더 봐요.`);
    }
    v.ans = dist.map(d => (d === Infinity ? null : d));
    tone(v.nodes, (_, i) => (dist[i] === Infinity ? 'dim' : 'good'));
    r.add('done', 8, '모든 마을까지 제일 싼 값을 알아냈어요!');
    return { steps: r.steps };
  },
};

const scc: Scene<GraphView> = {
  id: 'scc', name: '강한 연결 요소', face: 'moved', stage: 'graph', again: '새 지도', pace: 1.4, tagline: '갔다가 돌아올 수 있는 사이',
  story: '일방통행 길만 있는 동네예요. 놀러 갔다가 못 돌아오면 어떡해요, 흐엥! 서로 오갈 수 있는 마을끼리 한 무리로 묶어볼게요. 그런 무리를 강한 연결 요소라고 해요.',
  idea: ['깊이 우선으로 돌며, 다 본 마을을 차례로 쌓아요.', '모든 길의 방향을 거꾸로 뒤집어요.', '나중에 쌓은 마을부터 꺼내, 뒤집은 길로 갈 수 있는 곳을 한 무리로 묶어요.'],
  facts: [['시간', 'O(V + E)'], ['이 방법의 이름', '코사라주'], ['한 번만 도는 방법', '타잔']],
  when: '서로 물고 물리는 의존성을 찾거나, 큰 지도를 무리 단위로 단순하게 만들 때 써요.',
  code: ['for (const v of towns) if (!seen[v]) visit(v);', 'function visit(v) {', '  seen[v] = true;', '  for (const w of out[v]) if (!seen[w]) visit(w);', '  stack.push(v);                 // 다 보고 나서 쌓기', '}', 'while (stack.length) {           // 뒤집은 지도에서', '  const v = stack.pop();', '  if (group[v] === undefined) paint(v, color++);', '}'],
  make(rand = Math.random) {
    const roads = shuffle(ROADS, rand).slice(0, 10).map(([a, b]) => (rand() < 0.5 ? { a, b } : { a: b, b: a })), r = new Recorder<GraphView>({ nodes: nodesOf(), edges: roads.map(e => ({ ...e, dir: true })), say: '쌓은 마을: 없음', given: roads }), v = r.view, seen = new Set<number>(), stack: number[] = [];
    r.add('info', 0, '화살표 방향으로만 갈 수 있어요. 가 마을부터 돌아볼게요.');
    const visit = (x: number) => {
      seen.add(x);
      tone(v.nodes, (n, i) => (i === x ? 'at' : stack.includes(i) ? 'dim' : seen.has(i) ? 'from' : ''));
      r.add('read', 2, `${town(x)}에 도착했어요. 갈 수 있는 곳을 더 봐요.`);
      for (const e of roads) if (e.a === x && !seen.has(e.b)) visit(e.b);
      stack.push(x);
      tone(v.nodes, (n, i) => (i === x ? 'good' : stack.includes(i) ? 'dim' : seen.has(i) ? 'from' : ''));
      v.say = `쌓은 마을: ${stack.map(i => NAME[i]).join(', ')}`;
      r.add('swap', 4, `${town(x)}에서 더 갈 곳이 없어요. 차곡차곡 쌓아요.`);
    };
    NAME.forEach((_, i) => { if (!seen.has(i)) visit(i); });
    v.edges.forEach(e => { [e.a, e.b] = [e.b, e.a]; });
    tone(v.nodes, () => '');
    r.add('swap', 6, '이제 모든 화살표를 휙 뒤집어요! 서로 오갈 수 있는 사이는 뒤집어도 그대로 오갈 수 있거든요.');
    const group: number[] = Array(7).fill(-1), tones: Tone[] = ['a', 'b', 'c', 'd', 'good', 'from', 'dim'];
    let color = 0;
    const paint = (x: number) => {
      group[x] = color;
      v.nodes[x].k = tones[color];
      v.nodes[x].s = `${color + 1}무리`;
      r.add('swap', 8, `${town(x)}을 ${color + 1}무리에 넣어요.`);
      for (const e of roads) if (e.b === x) { if (group[e.a] < 0) paint(e.a); }
    };
    while (stack.length) {
      const x = stack.pop()!;
      v.say = stack.length ? `쌓은 마을: ${stack.map(i => NAME[i]).join(', ')}` : '쌓은 마을: 없음';
      r.add('cmp', 7, `맨 위에서 ${town(x)}을 꺼냈어요.`, { q: '새 무리를 시작할까요?', yes: group[x] < 0 });
      if (group[x] < 0) { paint(x); color++; }
    }
    v.ans = group;
    v.say = `모두 ${color}무리`;
    r.add('done', 9, `${color}무리로 나뉘었어요. 같은 색끼리는 놀러 갔다가 꼭 돌아올 수 있어요!`);
    return { steps: r.steps };
  },
};

const matching: Scene<GraphView> = {
  id: 'matching', name: '이분 매칭', face: 'plead', stage: 'graph', again: '다른 취향', pace: 1.3, tagline: '간식 하나씩, 싸우지 마세요!',
  story: '스피키마다 먹고 싶은 간식이 달라요. 한 마리에 하나씩, 최대한 많은 스피키가 먹게 해주세요. 내 간식을 누가 가져갔으면 "다른 거 먹으면 안 돼요?" 하고 부탁해 봐요.',
  idea: ['스피키가 좋아하는 간식을 하나씩 봐요.', '아무도 안 가져갔으면 받아요.', '주인이 있으면 그 스피키가 다른 걸로 바꿀 수 있는지 물어봐요.'],
  facts: [['시간', 'O(V × E)'], ['더 빠른 방법', '호프크로프트-카프'], ['결과', '항상 최대']],
  when: '사람과 일, 학생과 자리처럼 두 무리를 짝지을 때 써요. 최대 유량 문제로 바꿔서 풀 수도 있어요.',
  code: ['function give(s) {', '  for (const snack of likes[s]) {', '    if (asked[snack]) continue;', '    asked[snack] = true;', '    if (!owner[snack] || give(owner[snack])) {', '      owner[snack] = s;', '      return true;', '    }', '  }', '  return false;', '}'],
  make(rand = Math.random) {
    const n = 5, snacks = ['죽', '사탕', '쿠키', '젤리', '푸딩'], likes = Array.from({ length: n }, (_, i) => shuffle([0, 1, 2, 3, 4], rand).slice(0, i < 2 ? 1 + between(0, 1, rand) : 2)), owner: number[] = Array(n).fill(-1);
    const r = new Recorder<GraphView>({ nodes: [...likes.map((_, i) => ({ x: 130, y: 60 + i * 108, t: `${i + 1}번`, k: '' as Tone })), ...snacks.map((t, i) => ({ x: 470, y: 60 + i * 108, t, k: '' as Tone, f: 'blank' as const }))], edges: likes.flatMap((l, i) => l.map(s => ({ a: i, b: s + n }))), say: '간식 받은 스피키 0마리', given: likes }), v = r.view;
    const paint = (s = -1, k = -1) => { tone(v.edges, e => (e.a === s && e.b === k + n ? 'at' : owner[e.b - n] === e.a ? 'good' : '')); tone(v.nodes, (_, i) => (i === s || i === k + n ? 'at' : i < n ? (owner.includes(i) ? 'good' : '') : owner[i - n] >= 0 ? 'good' : '')); };
    r.add('info', 0, '선은 좋아하는 간식이에요. 1번 스피키부터 줄을 서요.');
    const give = (s: number, asked: Set<number>): boolean => {
      for (const k of likes[s]) {
        if (asked.has(k)) continue;
        asked.add(k);
        paint(s, k);
        r.add('cmp', 4, `${s + 1}번이 ${snacks[k]} 앞에 섰어요.`, { q: '주인이 없는 간식인가요?', yes: owner[k] < 0 });
        if (owner[k] >= 0) r.add('read', 4, `${owner[k] + 1}번이 벌써 가졌어요. "혹시 다른 거 먹으면 안 돼요?"`);
        if (owner[k] < 0 || give(owner[k], asked)) { owner[k] = s; paint(); v.say = `간식 받은 스피키 ${owner.filter(o => o >= 0).length}마리`; r.add('swap', 5, `${snacks[k]}은 이제 ${s + 1}번 거예요!`.replace(/(사탕|푸딩|죽)은/, '$1은').replace(/(쿠키|젤리)은/, '$1는')); return true; }
      }
      paint(s);
      r.add('info', 9, `${s + 1}번은 바꿀 수 있는 간식이 없대요. 흐엥.`);
      return false;
    };
    for (let s = 0; s < n; s++) give(s, new Set());
    paint();
    v.ans = owner.filter(o => o >= 0).length;
    r.add('done', 10, `${v.ans}마리가 간식을 받았어요. 어떻게 바꿔도 이보다 많이는 못 먹어요!`);
    return { steps: r.steps };
  },
};

const flow: Scene<GraphView> = {
  id: 'flow', name: '최대 유량', face: 'sob', stage: 'graph', again: '새 수도관', pace: 1, tagline: '눈물을 한 방울도 남김없이',
  story: '가 마을 스피키가 펑펑 울어요. 눈물을 사 마을 연못까지 보내야 해요. 관마다 굵기가 달라서 흘려보낼 수 있는 양이 정해져 있어요. 얼마나 많이 보낼 수 있을까요?',
  idea: ['자리가 남은 관만 따라 연못까지 가는 길을 찾아요.', '그 길에서 제일 좁은 만큼 흘려보내요.', '흘린 만큼 되돌릴 수 있는 길도 열어둬요. 길이 없으면 끝!'],
  facts: [['시간 (에드몬즈-카프)', 'O(V × E²)'], ['같은 값', '막는 데 드는 최소 비용 (최소 컷)'], ['비결', '되돌리는 길']],
  when: '도로 교통량, 네트워크 용량, 사람과 일 짝짓기처럼 "얼마나 많이 보낼까"를 물을 때 써요.',
  code: ['while (true) {', '  const path = bfs(start, end);   // 자리 남은 관만 따라', '  if (!path) break;', '  const amount = Math.min(...path.map(e => e.left));', '  for (const e of path) {', '    e.left -= amount;', '    e.back.left += amount;        // 나중에 되돌릴 수 있게', '  }', '  total += amount;', '}'],
  make(rand = Math.random) {
    const roads = ROADS.filter(([a, b]) => !(a === 0 && b === 3) && !(a === 3 && b === 6)).map(([a, b]) => ({ a, b, cap: between(2, 9, rand), use: 0 })), r = new Recorder<GraphView>({ nodes: nodesOf(i => (i === 0 ? '우는 곳' : i === 6 ? '연못' : '')), edges: roads.map(e => ({ a: e.a, b: e.b, dir: true, w: `0/${e.cap}` })), say: '보낸 눈물 0', given: roads.map(e => ({ ...e })) }), v = r.view;
    let total = 0;
    const paint = (on: number[] = [], k: Tone = 'at') => v.edges.forEach((e, i) => { e.w = `${roads[i].use}/${roads[i].cap}`; e.k = on.includes(i) ? k : roads[i].use === roads[i].cap ? 'bad' : roads[i].use ? 'b' : ''; });
    v.nodes[0].f = 'sob'; v.nodes[6].f = 'content';
    r.add('info', 0, '관에 적힌 숫자는 "흐르는 양 / 최대로 흐를 수 있는 양"이에요.');
    for (;;) {
      const from = new Map<number, [number, number, number]>([[0, [-1, -1, 0]]]), q = [0];
      while (q.length && !from.has(6)) { const x = q.shift()!; roads.forEach((e, i) => { if (e.a === x && e.use < e.cap && !from.has(e.b)) { from.set(e.b, [x, i, 1]); q.push(e.b); } if (e.b === x && e.use > 0 && !from.has(e.a)) { from.set(e.a, [x, i, -1]); q.push(e.a); } }); }
      const ok = from.has(6), path: [number, number][] = [];
      if (ok) for (let x = 6; x; x = from.get(x)![0]) path.unshift([from.get(x)![1], from.get(x)![2]]);
      paint();
      r.add('cmp', 1, '자리가 남은 관을 따라 연못까지 갈 수 있는지 찾아봐요. 꽉 찬 관은 빨간색이에요.', { q: '아직 더 보낼 길이 있을까요?', yes: ok });
      if (!ok) { tone(v.nodes, (_, i) => (from.has(i) ? 'a' : 'b')); break; }
      const amount = Math.min(...path.map(([i, d]) => (d > 0 ? roads[i].cap - roads[i].use : roads[i].use)));
      paint(path.map(p => p[0]));
      r.add('read', 3, `길을 찾았어요!${path.some(p => p[1] < 0) ? ' 거꾸로 가는 곳은 아까 보낸 걸 되돌리는 거예요.' : ''} 제일 좁은 곳 때문에 ${amount}만큼만 보낼 수 있어요.`);
      path.forEach(([i, d]) => { roads[i].use += d * amount; });
      total += amount;
      paint(path.map(p => p[0]), 'good');
      v.say = `보낸 눈물 ${total}`;
      r.add('swap', 5, `눈물 ${amount}만큼 콸콸! 지금까지 ${total}이에요.`);
    }
    v.ans = { total, use: roads.map(e => e.use) };
    r.add('done', 9, `더는 못 보내요. 최대 ${total}이에요! 분홍 마을과 파란 마을 사이의 관이 전부 꽉 찼거든요.`);
    return { steps: r.steps };
  },
};
export const NETWORKS: Scene[] = [topo, kruskal, prim, bellman, scc, matching, flow];
