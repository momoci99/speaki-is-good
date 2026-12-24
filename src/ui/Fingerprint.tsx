import { useMemo } from 'react';
import { makeInput, trace, type Sort } from '../lib/sorts.ts';
import { drawStrips } from '../lib/strips.ts';
import { Canvas } from './Canvas.tsx';
import { useFaces } from './useFaces.ts';

/** 같은 스피키를 절반쯤 맞췄을 때의 모습. 알고리즘마다 무늬가 다르다. */
export function Fingerprint({ sort }: { sort: Sort }) {
  const img = useFaces(sort.face)[sort.face];
  const a = useMemo(() => {
    let seed = 7; // 모든 카드가 같은 순서에서 출발하도록 고정된 난수를 쓴다
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const { steps } = trace(sort, makeInput(40, 'random', rand));
    return steps[Math.floor(steps.length * 0.55)].a;
  }, [sort]);
  return <Canvas style={{ aspectRatio: 1 }} draw={cv => { if (img) drawStrips(cv, img, { a }, { marks: false }); }} />;
}
