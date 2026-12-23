import test from 'node:test';
import assert from 'node:assert/strict';
import { SORTS, makeInput, trace } from '../src/lib/sorts.ts';

for (const s of SORTS) {
  test(s.id, () => {
    for (const n of [2, 3, 8, 16, 33, 100])
      for (const order of ['random', 'nearly', 'reversed'] as const) {
        const input = makeInput(n, order);
        assert.deepEqual([...input].sort((x, y) => x - y), input.map((_, i) => i));
        const { steps, sorted } = trace(s, input);
        if (!s.endless) assert.ok(sorted, `${n} ${order}`);
        for (const st of steps) {
          assert.ok(st.line >= -1 && st.line < s.code.length);
          assert.ok(st.at.every(i => i >= 0 && i < n));
        }
        // 퀴즈 정답은 실제로 다음에 일어나는 일과 맞아야 한다.
        if (['bubble', 'insertion', 'cocktail', 'shell'].includes(s.id))
          steps.forEach((st, i) => st.ask && assert.equal(st.ask.yes, steps[i + 1]?.kind === 'swap'));
      }
  });
}

test('병합 정렬: 비교하는 두 조각은 복사해 둔 줄의 맨 앞이고, 써넣은 조각은 줄에서 빠진다', () => {
  const { steps } = trace(SORTS.find(s => s.id === 'merge')!, makeInput(12, 'random'));
  for (const st of steps) {
    const c = st.copy;
    if (st.kind === 'cmp') assert.ok(st.note.includes(`왼쪽 줄의 ${c!.L[c!.i] + 1}번`) && st.note.includes(`오른쪽 줄의 ${c!.R[c!.j] + 1}번`), st.note);
    if (st.kind === 'set') assert.equal(st.at[0], st.range![0] + c!.i + c!.j - 1);
  }
});
