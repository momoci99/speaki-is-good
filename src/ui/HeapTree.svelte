<script lang="ts">
  import type { Step } from '../lib/trace.ts';
  let { step }: { step: Step } = $props();
  const nodes = $derived(Array.from(step.a, (v, i) => {
    const d = Math.floor(Math.log2(i + 1));
    return { v, i, x: ((i + 1 - 2 ** d + 0.5) / 2 ** d) * 480, y: 24 + d * 44, out: !!step.range && i > step.range[1] };
  }));
  const height = $derived(nodes.at(-1)!.y + 24);
</script>

<svg viewBox="0 0 480 {height}" role="img" aria-label="지금의 피라미드 모양">
  {#each nodes.slice(1).filter(c => !c.out) as c}
    <line x1={nodes[(c.i - 1) >> 1].x} y1={nodes[(c.i - 1) >> 1].y} x2={c.x} y2={c.y} />
  {/each}
  {#each nodes as c}
    <g class={{ hot: step.at.includes(c.i), out: c.out }}>
      <circle cx={c.x} cy={c.y} r="15" /><text x={c.x} y={c.y + 5}>{c.v + 1}</text>
    </g>
  {/each}
</svg>

<style>
  svg { display: block; width: 100%; margin-top: 14px; }
  line { stroke: var(--ink); stroke-width: 2; }
  circle { fill: var(--paper); stroke: var(--ink); stroke-width: 2.5; }
  text { text-anchor: middle; font: 15px var(--display); fill: var(--ink); }
  .hot circle { fill: var(--cheek); }
  .out { opacity: .35; }
</style>
