import test from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS, mosaic } from '../src/lib/halls.ts';
test('나의 스피키: 끝낸 만큼 제자리로 돌아온다', () => {
  assert.equal(new Set(LESSONS).size, LESSONS.length);
  const wrong = (a: number[]) => a.filter((v, i) => v !== i).length;
  for (let k = 0; k <= LESSONS.length; k++) {
    const a = mosaic(LESSONS.slice(0, k)), left = LESSONS.length - k;
    assert.deepEqual([...a].sort((x, y) => x - y), a.map((_, i) => i));
    assert.equal(wrong(a), left > 1 ? left : 0);
  }
});
