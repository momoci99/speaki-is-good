// 전시관 목록. 첫 화면과 전체 진도가 함께 쓴다.
import type { Face } from './assets.ts';
import { NN_TABS } from './lessons-nn.ts';
import { GRAPHS } from './maze.ts';
import { RECURSIONS } from './recursion.ts';
import { SEARCHES } from './search.ts';
import { makeInput, SORTS } from './sorts.ts';
import { STRUCTURES } from './structures.ts';
import { OPTIMIZES, STRINGS } from './tables.ts';

export interface Hall { id: string; name: string; face: Face; text: string; items: { id: string; name: string }[] }
const pick = (l: { id: string; name: string }[]) => l.map(({ id, name }) => ({ id, name }));
export const HALLS: Hall[] = [
  { id: 'search', name: '탐색관', face: 'stunned', text: '이불 속에 숨은 스피키를 가장 빨리 찾는 법', items: pick(SEARCHES) },
  { id: 'data', name: '자료구조관', face: 'content', text: '스피키 쌓기, 줄 세우기, 볼따구 가계도', items: pick(STRUCTURES) },
  { id: 'graph', name: '그래프관', face: 'sob', text: '미로에서 우는 스피키를 최단 경로로 구출하기', items: pick(GRAPHS) },
  { id: 'recursion', name: '재귀관', face: 'dread', text: '큰 문제 속의 작은 문제, 그 속의 더 작은 문제', items: pick(RECURSIONS) },
  { id: 'optimize', name: '최적화관', face: 'plead', text: '배낭에 간식을 가장 알차게 싸는 법', items: pick(OPTIMIZES) },
  { id: 'string', name: '문자열관', face: 'shout', text: '"스피키스피키" 속에서 대사 찾기', items: pick(STRINGS) },
  { id: 'nn', name: '신경망관', face: 'moved', text: '신경망이 스피키의 얼굴을 외우기까지', items: NN_TABS.map(([id, name]) => ({ id, name })) },
];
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
