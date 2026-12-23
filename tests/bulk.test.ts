import test from 'node:test';
import assert from 'node:assert/strict';
import { BULK, shuffled, zOrder } from '../src/lib/sand/cpu.ts';
import { bitonicPasses } from '../src/lib/sand/gpu.ts';

for (const [id, b] of Object.entries(BULK))
  test(`대량 ${id}`, () => {
    for (const n of b.slow ? [4, 1024] : [4, 1024, 65536]) {
      const a = shuffled(n);
      let work = 0;
      for (const _ of b.run(a)) work++;
      assert.ok(a.every((v, i) => v === i), `n=${n}`);
      // 재생 길이를 정하는 어림값이 크게 어긋나지 않아야 한다
      if (n >= 1024) assert.ok(work / b.work(n) > 0.5 && work / b.work(n) < 2, `n=${n} 비율 ${work / b.work(n)}`);
    }
  });
test('Z자 곡선은 모든 자리를 한 번씩 지난다', () => {
  assert.deepEqual([...zOrder(4)].slice(0, 6), [0, 1, 4, 5, 2, 3]);
  assert.equal(new Set(zOrder(64)).size, 4096);
});
test('바이토닉 단계 목록대로 하면 정렬된다', () => {
  const n = 1024, a = shuffled(n);
  for (const { half, flip } of bitonicPasses(n))
    for (let t = 0; t < n / 2; t++) {
      const low = t & (half - 1), i = (t - low) * 2 + low, j = flip ? i ^ (2 * half - 1) : i + half;
      if (a[i] > a[j]) [a[i], a[j]] = [a[j], a[i]];
    }
  assert.ok(a.every((v, i) => v === i));
});
