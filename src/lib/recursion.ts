import { Recorder, type Scene } from './scene.ts';

export interface HanoiView { pegs: number[][]; hot: number; calls: string[]; moves: number }
const PEG = ['왼쪽', '가운데', '오른쪽'];
const hanoi: Scene<HanoiView> = {
  id: 'hanoi', name: '하노이의 탑', face: 'dread', stage: 'hanoi', again: '방석 수 바꾸기', pace: 1.6, tagline: '방석 치우기를 방석 치우기로 풀기',
  story: '스피키가 탄 방석 탑을 옆 기둥으로 옮겨야 합니다. 한 번에 하나씩, 큰 방석을 작은 방석 위에 올리면 안 됩니다. 막막하지만 "맨 아래 빼고 나머지"를 옮길 수 있다고 믿으면 풀립니다. 그 나머지도 똑같은 문제니까요.',
  idea: ['위의 n-1개를 남는 기둥으로 옮긴다. (같은 문제)', '맨 아래 가장 큰 방석을 목적지로 옮긴다.', 'n-1개를 그 위로 옮긴다. (또 같은 문제)'],
  facts: [['옮기는 횟수', '2ⁿ - 1번'], ['시간', 'O(2ⁿ)'], ['호출 깊이', 'O(n)']],
  when: '방석이 64개면 1초에 하나씩 옮겨도 5,800억 년쯤 걸립니다. 큰 문제를 같은 모양의 작은 문제로 쪼개는 연습으로 배웁니다.',
  code: ['function move(n, from, to, via) {', '  if (n === 0) return;', '  move(n - 1, from, via, to);', '  carry(n, from, to);', '  move(n - 1, via, to, from);', '}'],
  make(rand = Math.random) {
    const n = 3 + Math.floor(rand() * 3), r = new Recorder<HanoiView>({ pegs: [Array.from({ length: n }, (_, i) => n - i), [], []], hot: 0, calls: [], moves: 0 }), v = r.view;
    r.add('info', 0, `방석 ${n}개를 오른쪽으로 옮깁니다. 가장 빨라도 ${2 ** n - 1}번 걸려요.`);
    const go = (k: number, from: number, to: number, via: number) => {
      if (k === 0) return;
      v.calls.push(`${k}개를 ${PEG[from]}에서 ${PEG[to]}으로`.replace('가운데으로', '가운데로'));
      v.hot = 0;
      r.add('cmp', k === 1 ? 1 : 2, k === 1 ? '맨 위의 1번 방석만 옮기면 되는 문제예요.' : `${k}개를 옮기려면 ${k}번 방석이 맨 아래에 깔려 있네요.`, { q: `${k}번 방석을 지금 바로 옮길 수 있을까요?`, yes: k === 1 });
      go(k - 1, from, via, to);
      v.pegs[to].push(v.pegs[from].pop()!);
      v.hot = k;
      v.moves++;
      r.add('swap', 3, `${k}번 방석을 ${PEG[from]}에서 ${PEG[to]}${to === 1 ? '로' : '으로'} 옮깁니다.`);
      go(k - 1, via, to, from);
      v.calls.pop();
    };
    go(n, 0, 2, 1);
    v.hot = 0;
    r.add('info', 5, `${v.moves}번 만에 다 옮겼어요! 스피키는 어지럽습니다.`);
    return { steps: r.steps };
  },
};

export interface QueensView { n: number; q: number[]; row: number; col: number; hits: number[]; tries: number }
const queens: Scene<QueensView> = {
  id: 'queens', name: 'N-스피키', face: 'sobjoy', stage: 'queens', again: '판 크기 바꾸기', pace: 2.4, tagline: '눈이 마주치면 울어요',
  story: '스피키는 가로, 세로, 대각선으로 다른 스피키와 눈이 마주치면 웁니다. 아무도 안 울게 한 줄에 한 마리씩 앉혀야 합니다. 막히면 방금 앉힌 스피키를 옆으로 옮기고 다시 해봅니다.',
  idea: ['이번 줄에서 안 우는 칸을 찾아 앉힌다.', '다음 줄로 넘어가 똑같이 한다.', '앉힐 칸이 없으면 앞줄로 돌아가 옮긴다. (백트래킹)'],
  facts: [['모든 배치', 'nⁿ가지'], ['백트래킹', '가망 없는 배치는 일찍 포기'], ['호출 깊이', 'O(n)']],
  when: '스도쿠, 시간표 짜기, 조합 찾기처럼 "하나씩 정해보고 아니면 물리기"가 필요한 문제에 씁니다.',
  code: ['function place(row) {', '  if (row === n) return true;', '  for (let col = 0; col < n; col++) {', '    if (safe(row, col)) {', '      seat[row] = col;', '      if (place(row + 1)) return true;', '    }', '  }', '  return false;                 // 앞줄로 돌아가기', '}'],
  make(rand = Math.random) {
    const n = 4 + Math.floor(rand() * 3), r = new Recorder<QueensView>({ n, q: [], row: 0, col: -1, hits: [], tries: 0 }), v = r.view;
    r.add('info', 0, `${n}×${n} 방석판에 스피키 ${n}마리를 앉힙니다.`);
    const place = (row: number): boolean => {
      if (row === n) return true;
      for (let col = 0; col < n; col++) {
        Object.assign(v, { row, col, hits: [] });
        v.tries++;
        const hits = v.q.map((c, y) => (c === col || Math.abs(c - col) === row - y ? y : -1)).filter(y => y >= 0);
        r.add('cmp', 3, `${row + 1}번째 줄 ${col + 1}번째 칸에 앉혀볼까요?`, { q: '아무와도 눈이 안 마주칠까요?', yes: !hits.length });
        if (hits.length) { v.hits = hits; r.add('info', 3, `흐엥! ${hits.map(y => `${y + 1}번째 줄`).join(', ')} 스피키와 눈이 마주쳤어요.`); continue; }
        v.q.push(col);
        r.add('swap', 4, '아무도 울지 않아요. 여기 앉히고 다음 줄로 갑니다.');
        if (place(row + 1)) return true;
        v.q.pop();
        Object.assign(v, { row, col, hits: [] });
        r.add('set', 5, `다음 줄에 앉힐 곳이 없었어요. ${row + 1}번째 줄 스피키를 일으켜 옆 칸을 봅니다.`);
      }
      return false;
    };
    place(0);
    Object.assign(v, { row: -1, col: -1, hits: [] });
    r.add('info', 1, `${v.tries}번 앉혀본 끝에 모두가 평화로워졌습니다!`);
    return { steps: r.steps };
  },
};
export const RECURSIONS: Scene[] = [hanoi, queens];
