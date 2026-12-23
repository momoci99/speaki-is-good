<script lang="ts">
  import { makeInput, trace, type Sort } from '../lib/sorts.ts';
  import { loadFace } from '../lib/assets.ts';
  import { drawStrips } from '../lib/strips.ts';

  let { sort }: { sort: Sort } = $props();
  let cv: HTMLCanvasElement;
  let img = $state<HTMLImageElement>();
  let width = $state(0);

  // 모든 카드가 같은 순서에서 출발하도록 고정된 난수를 쓴다.
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const a = $derived.by(() => {
    const { steps } = trace(sort, makeInput(40, 'random', rand));
    return steps[Math.floor(steps.length * 0.55)].a;
  });
  $effect(() => { void loadFace(sort.face).then(i => (img = i)); });
  $effect(() => { if (img && width) drawStrips(cv, img, { a }, { marks: false }); });
</script>

<canvas bind:this={cv} bind:clientWidth={width} aria-hidden="true"></canvas>

<style>
  canvas { display: block; width: 100%; aspect-ratio: 1; }
</style>
