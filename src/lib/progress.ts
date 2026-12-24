import { useSyncExternalStore } from 'react';

const KEY = 'speaki-progress';
interface Saved {
  done: string[]; right: number; asked: number;
  snacks: number; fed: number; faces: string[]; pet: string; // 가진 간식, 먹인 간식, 배운 표정, 고른 표정
  best: Record<string, number>;
}

function read(): Saved {
  const empty: Saved = { done: [], right: 0, asked: 0, snacks: 0, fed: 0, faces: ['calm'], pet: 'calm', best: {} };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return empty; }
}
let state = read();
const listeners = new Set<() => void>();
function update(next: Partial<Saved>) {
  state = { ...state, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 못 해도 학습은 계속 */ }
  listeners.forEach(f => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
// 다른 탭에서 모은 간식을 덮어쓰지 않게 따라간다
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === KEY) { state = read(); listeners.forEach(f => f()); } });

export const useProgress = () => useSyncExternalStore(subscribe, () => state);
export const LESSON_SNACKS = 5;
export function markDone(id: string) {
  if (!state.done.includes(id)) update({ done: [...state.done, id], snacks: state.snacks + LESSON_SNACKS });
}
export function markQuiz(ok: boolean) {
  update({ asked: state.asked + 1, right: state.right + (ok ? 1 : 0), snacks: state.snacks + (ok ? 1 : 0) });
}
export const earn = (n: number) => { if (n > 0) update({ snacks: state.snacks + n }); };
export function spend(n: number) {
  if (state.snacks < n) return false;
  update({ snacks: state.snacks - n });
  return true;
}
/** 기록을 남긴다. 새 기록이면 true. low 면 작을수록 좋은 기록이다. */
export function record(id: string, v: number, low = false) {
  const old = state.best[id];
  if (old !== undefined && (low ? v >= old : v <= old)) return false;
  update({ best: { ...state.best, [id]: v } });
  return true;
}
export const PER_FACE = 8;
/** 간식 하나를 먹인다. 새 표정을 배우면 그 이름을 돌려준다. */
export function feed(all: readonly string[]): string | null {
  if (state.snacks < 1) return null;
  const fed = state.fed + 1, left = all.filter(f => !state.faces.includes(f)), learned = fed % PER_FACE === 0 && left.length ? left[0] : null;
  update({ snacks: state.snacks - 1, fed, ...(learned ? { faces: [...state.faces, learned], pet: learned } : {}) });
  return learned;
}
export const choosePet = (pet: string) => update({ pet });
