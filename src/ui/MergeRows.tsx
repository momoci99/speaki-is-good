import type { Step } from '../lib/trace.ts';

/** 병합 정렬이 따로 복사해 둔 두 줄. 비교는 무대가 아니라 이 줄의 맨 앞끼리 한다. */
export function MergeRows({ copy }: { copy: Step['copy'] }) {
  const row = (name: string, a: ArrayLike<number>, front: number) => <div><span>{name}</span>
    <ol>{Array.from(a, (v, i) => <li key={i} className={i < front ? 'gone' : i === front ? 'front' : ''}>{v + 1}</li>)}</ol></div>;
  return <div className="copies" role="group" aria-label="복사해 둔 두 줄">
    {copy ? <>{row('왼쪽 줄', copy.L, copy.i)}{row('오른쪽 줄', copy.R, copy.j)}</> : <p>합치기 시작하면 복사해 둔 두 줄이 여기에 나옵니다.</p>}
  </div>;
}
