import type { Face } from './assets.ts';

/** 학습 페이지 하나의 글과 코드 */
export interface Lesson {
  id: string;
  name: string;
  face: Face;
  tagline: string;
  story: string;
  idea: string[];
  code: string[];
  facts: [string, string][];
  when: string;
}
export const bigO = (s: string) => (/^[0-9a-zA-Z]/.test(s) ? `O(${s})` : s);
