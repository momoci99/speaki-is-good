import { useSyncExternalStore } from 'react';

const KEY = 'speaki-progress';
interface Saved { done: string[]; right: number; asked: number }

function read(): Saved {
  const empty = { done: [], right: 0, asked: 0 };
  try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return empty; }
}
let state = read();
const listeners = new Set<() => void>();
function update(next: Saved) {
  state = next;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 저장 못 해도 학습은 계속 */ }
  listeners.forEach(f => f());
}
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export const useProgress = () => useSyncExternalStore(subscribe, () => state);
export function markDone(id: string) {
  if (!state.done.includes(id)) update({ ...state, done: [...state.done, id] });
}
export function markQuiz(ok: boolean) {
  update({ ...state, asked: state.asked + 1, right: state.right + (ok ? 1 : 0) });
}
