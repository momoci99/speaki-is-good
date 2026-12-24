// 전시관 목록. 첫 화면과 전체 진도가 함께 쓴다.
import { GAMES_AI, GEOMETRY, MATHS, NN_MORE } from './lessons-new.ts';
import { FLOYD, OPTIMIZE_MORE, RECURSION_MORE, SEARCH_MORE, STRINGS_MORE } from './lessons-more.ts';
import { NETWORKS } from './networks.ts';
import type { Scene } from './scene.ts';
import { STRUCTURES_MORE } from './structures-more.ts';
import type { Face } from './assets.ts';
import { NN_SCENES, NN_TABS } from './lessons-nn.ts';
import { GRAPHS } from './maze.ts';
import { RECURSIONS } from './recursion.ts';
import { SEARCHES } from './search.ts';
import { makeInput, SORTS } from './sorts.ts';
import { STRUCTURES } from './structures.ts';
import { OPTIMIZES, STRINGS } from './tables.ts';

export interface Hall { id: string; bg: string; deep: string; name: string; face: Face; text: string; items: { id: string; name: string }[] }
const pick = (l: { id: string; name: string }[]) => l.map(({ id, name }) => ({ id, name }));
export const HALLS: Hall[] = [
  { id: 'search', bg: '#cfdcf0', deep: '#a9bedd', name: '탐색관', face: 'stunned', text: '이불 속에 숨은 스피키를 빨리빨리 찾아요!', items: pick([...SEARCHES, ...SEARCH_MORE]) },
  { id: 'data', bg: '#f5e0c6', deep: '#dfbf98', name: '자료구조관', face: 'content', text: '스피키를 쌓고, 줄 세우고, 매달아요!', items: pick([...STRUCTURES, ...STRUCTURES_MORE]) },
  { id: 'graph', bg: '#d6e8c6', deep: '#afcb98', name: '그래프관', face: 'sob', text: '미로에서 우는 스피키를 제일 짧은 길로 구해주세요!', items: pick([...GRAPHS, ...NETWORKS, FLOYD]) },
  { id: 'recursion', bg: '#ded2ef', deep: '#bba9d6', name: '재귀관', face: 'dread', text: '문제 속에 문제 속에 문제가 있어요!', items: pick([...RECURSIONS, ...RECURSION_MORE]) },
  { id: 'optimize', bg: '#f8e5b8', deep: '#e2c47c', name: '최적화관', face: 'plead', text: '간식을 제일 알차게 싸는 방법을 알려줄게요!', items: pick([...OPTIMIZES, ...OPTIMIZE_MORE]) },
  { id: 'string', bg: '#f8d6d9', deep: '#e3acb3', name: '문자열관', face: 'shout', text: '"스피키스피키" 속에서 찾는 말을 쏙 골라내요!', items: pick([...STRINGS, ...STRINGS_MORE]) },
  { id: 'nn', bg: '#cde6ea', deep: '#9cc7cf', name: '신경망관', face: 'moved', text: '신경망이 스피키 얼굴을 외우는 곳이에요!', items: [...NN_TABS.map(([id, name]) => ({ id, name })), ...pick(NN_MORE)] },
  { id: 'math', bg: '#e6e4c8', deep: '#c4c194', name: '수학관', face: 'calm', text: '담요도 자르고, 비밀 편지도 써요!', items: pick(MATHS) },
  { id: 'geometry', bg: '#c9e6de', deep: '#98c7ba', name: '기하관', face: 'worry', text: '울타리 치고, 땅 나누고, 친한 둘을 찾아요!', items: pick(GEOMETRY) },
  { id: 'ai', bg: '#e2d3dd', deep: '#bfa6b7', name: '게임 AI관', face: 'evil', text: '심술쟁이 친구를 이기는 방법을 배워요!', items: pick(GAMES_AI) },
];
/** 무대 하나로 그려지는 학습들. 정렬, 미로, 이불 탐색처럼 따로 만든 페이지는 App.tsx 에 있다. */
export const SCENES: Record<string, Scene[]> = {
  search: SEARCH_MORE, data: [...STRUCTURES, ...STRUCTURES_MORE], graph: [...NETWORKS, FLOYD], recursion: [...RECURSIONS, ...RECURSION_MORE], optimize: [...OPTIMIZES, ...OPTIMIZE_MORE],
  string: [...STRINGS, ...STRINGS_MORE], nn: [...NN_SCENES, ...NN_MORE], math: MATHS, geometry: GEOMETRY, ai: GAMES_AI,
};
/** 관마다 다른 바탕색 */
export const COLORS: Record<string, [string, string]> = { sort: ['#cfe3d4', '#a9cbb4'], sand: ['#f0dcc0', '#d9b98c'], play: ['#ffdcc8', '#eeb395'], ...Object.fromEntries(HALLS.map(h => [h.id, [h.bg, h.deep]])) };
export const LESSONS = [...SORTS.map(s => `sort/${s.id}`), ...HALLS.flatMap(h => h.items.map(i => `${h.id}/${i.id}`))];

/** 끝낸 학습의 조각만 제자리에 둔다. 남은 조각은 저희끼리 자리를 바꾼 채로 있는다. */
export function mosaic(done: readonly string[]): number[] {
  const n = LESSONS.length, a = Array.from({ length: n }, (_, i) => i);
  // 늘 같은 난수로 자리를 뽑아, 다음에 와도 같은 조각이 같은 자리에 있다
  let seed = 11;
  const seats = makeInput(n, 'random', () => (seed = (seed * 16807) % 2147483647) / 2147483647);
  const left = seats.filter((_, k) => !done.includes(LESSONS[k]));
  left.forEach((at, k) => { a[at] = left[(k + 1) % left.length]; });
  return a;
}
