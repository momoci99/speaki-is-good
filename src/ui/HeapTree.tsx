import type { Step } from '../lib/trace.ts';

export function HeapTree({ step }: { step: Step }) {
  const nodes = Array.from(step.a, (v, i) => {
    const d = Math.floor(Math.log2(i + 1));
    return { v, i, x: ((i + 1 - 2 ** d + 0.5) / 2 ** d) * 480, y: 24 + d * 44, out: !!step.range && i > step.range[1] };
  });
  return (
    <svg className="tree" viewBox={`0 0 480 ${nodes.at(-1)!.y + 24}`} role="img" aria-label="지금의 피라미드 모양">
      {nodes.slice(1).filter(c => !c.out).map(c => {
        const p = nodes[(c.i - 1) >> 1];
        return <line key={c.i} x1={p.x} y1={p.y} x2={c.x} y2={c.y} />;
      })}
      {nodes.map(c => (
        <g key={c.i} className={`${step.at.includes(c.i) ? 'hot' : ''} ${c.out ? 'out' : ''}`}>
          <circle cx={c.x} cy={c.y} r={15} /><text x={c.x} y={c.y + 5}>{c.v + 1}</text>
        </g>
      ))}
    </svg>
  );
}
