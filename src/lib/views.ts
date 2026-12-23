// 여러 학습이 같이 쓰는 무대 네 종류의 자료형. 그림은 ui/boards.tsx 가 그린다.
import type { Face } from './assets.ts';

/** 칸과 점의 색. at 지금, from 참고, good 확정, bad 틀림, dim 끝난 것, a~d 무리 */
export type Tone = '' | 'at' | 'from' | 'good' | 'bad' | 'dim' | 'a' | 'b' | 'c' | 'd';
interface Common { say?: string; given?: any; ans?: any } // given과 ans는 시험에서 정답과 견줄 때 쓴다
export interface Cell { t: string | number; s?: string | number; k?: Tone; f?: Face }

/** 이름 붙은 줄 여러 개 */
export interface BoardView extends Common { rows: { name?: string; cells: Cell[] }[]; face?: Face }
/** 점과 선. 좌표는 600×560 */
export interface GraphView extends Common {
  nodes: { x: number; y: number; t: string | number; s?: string | number; k?: Tone; f?: Face; small?: boolean }[];
  edges: { a: number; b: number; w?: string | number; k?: Tone; dir?: boolean }[];
}
/** 가로 w칸짜리 판 */
export interface GridView extends Common { w: number; cells: Cell[]; thick?: number }
/** 좌표평면. 0~100 */
export type Shape =
  | { p: 'dot'; x: number; y: number; k?: Tone; r?: number; t?: string | number; f?: Face }
  | { p: 'line'; pts: [number, number][]; k?: Tone; close?: boolean; wide?: number }
  | { p: 'ring'; x: number; y: number; r: number; k?: Tone };
export interface PlotView extends Common { items: Shape[] }

export const cells = (a: readonly (string | number)[], tone: (i: number) => Tone = () => ''): Cell[] => a.map((t, i) => ({ t, k: tone(i) }));
export const between = (lo: number, hi: number, rand: () => number) => lo + Math.floor(rand() * (hi - lo + 1));
export function shuffle<T>(list: readonly T[], rand: () => number) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** 이진 트리의 노드에 좌표를 준다. 왼쪽부터 훑은 순서가 가로 위치, 깊이가 세로 위치다. */
export function place(root: number, kids: (i: number) => [number, number]) {
  const at = new Map<number, { x: number; y: number }>();
  let order = 0, deep = 0;
  const walk = (i: number, d: number) => {
    if (i < 0) return;
    const [l, r] = kids(i);
    walk(l, d + 1);
    at.set(i, { x: order++, y: d });
    deep = Math.max(deep, d);
    walk(r, d + 1);
  };
  walk(root, 0);
  for (const p of at.values()) { p.x = 35 + ((p.x + 0.5) * 530) / order; p.y = 55 + p.y * Math.min(105, 440 / Math.max(1, deep)); }
  return at;
}
