import { polish, polishAsk } from './josa.ts';
import type { Lesson } from './lesson.ts';
import type { BaseStep } from './player.ts';

export type SceneStep<V> = BaseStep & { view: V };
export interface Take<V> { steps: SceneStep<V>[]; happy?: boolean }
/** 무대 그림(Stage)이 view 하나로 정해지는 학습. ui/stages.tsx 가 stage 이름으로 그린다. */
export interface Scene<V = any> extends Lesson {
  stage: string;
  again: string;       // 새로 만들기 단추의 글
  pace?: number;       // 처음 속도
  make: (rand?: () => number) => Take<V>;
}
/** view 를 복사해 가며 단계를 기록한다. */
export class Recorder<V> {
  steps: SceneStep<V>[] = [];
  view: V;
  constructor(view: V) { this.view = view; }
  add(kind: string, line: number, note: string, ask?: BaseStep['ask']) {
    this.steps.push({ kind, line, note: polish(note), ask: polishAsk(ask), view: structuredClone(this.view) });
  }
}
export const pickOne = <T,>(a: readonly T[], rand: () => number) => a[Math.floor(rand() * a.length)];
export function sample(n: number, max: number, rand: () => number) {
  const all = Array.from({ length: max }, (_, i) => i + 1);
  for (let i = 0; i < n; i++) { const j = i + Math.floor(rand() * (max - i)); [all[i], all[j]] = [all[j], all[i]]; }
  return all.slice(0, n);
}
