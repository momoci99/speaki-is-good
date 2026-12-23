const KEY = 'speaki-progress';
interface Saved { done: string[]; right: number; asked: number }
function read(): Saved {
  try { return { done: [], right: 0, asked: 0, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; }
  catch { return { done: [], right: 0, asked: 0 }; }
}
export const progress = $state(read());
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(progress)); } catch { /* 저장 못 해도 학습은 계속 */ }
}
export function markDone(id: string) {
  if (!progress.done.includes(id)) { progress.done.push(id); save(); }
}
export function markQuiz(ok: boolean) {
  progress.asked++;
  if (ok) progress.right++;
  save();
}
