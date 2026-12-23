import { useEffect, useMemo, useState } from 'react';
import { blip } from '../lib/audio.ts';
import { bigO, type Lesson } from '../lib/lesson.ts';
import { calmMotion, usePlayer } from '../lib/player.ts';
import { markDone } from '../lib/progress.ts';
import { BULK } from '../lib/sand/cpu.ts';
import { makeInput, SORTS, trace, type Order, type Sort } from '../lib/sorts.ts';
import { drawStrips } from '../lib/strips.ts';
import type { Step } from '../lib/trace.ts';
import { HeapTree } from './HeapTree.tsx';
import { MergeRows } from './MergeRows.tsx';
import { Lab } from './Lab.tsx';
import { useFaces } from './useFaces.ts';
import { useStage } from './useStage.ts';

const LESSONS: Lesson[] = SORTS.map(s => ({
  ...s,
  facts: [
    ['가장 좋을 때', bigO(s.best)], ['평균', bigO(s.avg)], ['가장 나쁠 때', bigO(s.worst)], ['추가 메모리', bigO(s.space)],
    ['같은 값의 순서', s.stable ? '지켜요 (안정)' : '바뀔 수 있어요 (불안정)'],
  ],
}));

const record = (sort: Sort, n: number, order: Order) => {
  const { steps, sorted } = trace(sort, makeInput(n, order));
  return { steps, happy: sorted };
};

export default function SortPage({ sort }: { sort: Sort }) {
  const [n, setN] = useState(12);
  const [order, setOrder] = useState<Order>('random');
  const player = usePlayer<Step>(() => record(sort, n, order));
  const imgs = useFaces('teary', 'laugh', 'drool');
  const calm = useMemo(calmMotion, []);

  useEffect(() => {
    player.onStep = s => { if (s.at.length) blip(s.a[s.at.at(-1)!] / s.a.length); };
    player.onFinish = () => markDone(`sort/${sort.id}`);
  }, [player, sort]);
  const stage = useStage(player, cv => {
    const img = imgs[player.ended ? (player.happy ? 'laugh' : 'drool') : 'teary'];
    if (img) drawStrips(cv, img, player.step, {
      t: calm ? 1 : player.anim, labels: true,
      sweep: player.ended && player.happy ? (player.sweep >= 0 ? player.sweep : 2) : undefined,
    });
  });

  const again = (count: number, how: Order) => {
    setN(count);
    setOrder(how);
    const r = record(sort, count, how);
    player.load(r.steps, r.happy);
  };
  const { step } = player;

  return <Lab
    hall="sort" lesson={LESSONS.find(l => l.id === sort.id)!} lessons={LESSONS} player={player}
    stage={<canvas ref={stage} role="img" aria-label={`조각난 스피키. ${step.note}`} style={{ aspectRatio: '1 / .96' }} />}
    count={`비교 ${step.cmps}번, 이동 ${step.moves}번`}
    buttons={<button className="btn" onClick={() => again(n, order)}>새로 섞기</button>}
    options={<>
      <label>조각 {n}개 <input type="range" min={4} max={24} value={n} onChange={e => again(+e.target.value, order)} /></label>
      <label>처음 순서
        <select value={order} onChange={e => again(n, e.target.value as Order)}>
          <option value="random">마구 섞임</option><option value="nearly">거의 맞음</option><option value="reversed">거꾸로</option>
        </select>
      </label>
      {BULK[sort.id] && <a className="btn wide" href={`#/sand/${sort.id}`}>이 정렬로 모래 스피키 정상화하기</a>}
    </>}
    extra={sort.id === 'heap' ? <HeapTree step={step} /> : (sort.id === 'merge' || sort.id === 'tim') && <MergeRows copy={step.copy} />}
  />;
}
