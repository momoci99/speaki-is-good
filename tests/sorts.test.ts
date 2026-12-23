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
