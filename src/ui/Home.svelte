<script lang="ts">
  import { onMount } from 'svelte';
  import { SORTS, makeInput, trace } from '../lib/sorts.ts';
  import { loadFace, faceUrl } from '../lib/assets.ts';
  import { drawStrips } from '../lib/strips.ts';
  import { progress } from '../lib/progress.svelte.ts';
  import Fingerprint from './Fingerprint.svelte';

  // 첫 화면: 손잡이를 끌면 병합 정렬이 진행된다.
  const steps = trace(SORTS.find(s => s.id === 'merge')!, makeInput(48, 'random')).steps;
  let cv: HTMLCanvasElement;
  let pos = $state(Math.round(steps.length * 0.62));
  let teary = $state<HTMLImageElement>();
  let laugh = $state<HTMLImageElement>();
  let touched = false;
  let width = $state(0);
  const fixed = $derived(pos >= steps.length - 1);

  onMount(() => {
    void loadFace('teary').then(i => (teary = i));
    void loadFace('laugh').then(i => (laugh = i));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    pos = 0;
    let raf = 0, t0 = performance.now();
    const loop = (now: number) => {
      if (touched) return;
      pos = Math.min(steps.length - 1, Math.floor(Math.max(0, now - t0 - 500) / 6500 * steps.length));
      if (now - t0 > 10500) t0 = now;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  });
  $effect(() => {
    const img = fixed ? laugh : teary;
    if (img && width) drawStrips(cv, img, steps[pos], { marks: false, sweep: fixed ? 2 : undefined });
  });

  const halls = [
    { name: '탐색관', face: 'stunned', text: '이불 100채 중 스피키가 숨은 곳 찾기' },
    { name: '자료구조관', face: 'content', text: '스피키 쌓기, 줄 세우기, 볼따구 가계도' },
    { name: '그래프관', face: 'sob', text: '미로에서 우는 스피키를 최단 경로로 구출' },
    { name: '재귀관', face: 'dread', text: '스피키 속의 스피키 속의 스피키' },
    { name: '최적화관', face: 'plead', text: '배낭에 간식을 가장 알차게 싸는 법' },
    { name: '문자열관', face: 'shout', text: '"스피키스피키" 속에서 대사 찾기' },
  ] as const;
</script>

<header class="hero">
  <div class="wrap grid">
    <div class="copy">
      <h1>스피키{' '}<br>알고리즘<br>대백과</h1>
      <p>스피키가 썰리고 섞였습니다. 알고리즘으로 정상화해 주세요. 한 단계씩 앞뒤로 돌려보며 왜 그렇게 움직이는지 배웁니다.</p>
      <a class="btn main" href="#/sort/bubble">첫 정상화 하러 가기</a>
    </div>
    <div class="stage">
      <canvas bind:this={cv} bind:clientWidth={width}></canvas>
      <label>
        <span>{fixed ? '정상화 완료!' : '끌어서 정상화'}</span>
        <input type="range" min="0" max={steps.length - 1} bind:value={pos} oninput={() => (touched = true)}>
      </label>
    </div>
  </div>
</header>

<main>
  <section class="wrap">
    <div class="head">
      <h2>정렬관</h2>
      <p>정상화한 정렬 {progress.done.length} / {SORTS.length}{progress.asked ? `, 퀴즈 ${progress.asked}문제 중 ${progress.right}개 정답` : ''}</p>
    </div>
    <p class="lead">같은 스피키를 절반쯤 맞췄을 때의 모습입니다. 알고리즘마다 맞춰가는 모양이 다릅니다.</p>
    <ul class="sorts">
      {#each SORTS as s (s.id)}
        <li>
          <a href="#/sort/{s.id}">
            <Fingerprint sort={s} />
            <div class="txt">
              <h3>{s.name}</h3>
              <p>{s.tagline}</p>
              {#if progress.done.includes(s.id)}<strong>정상화 완료</strong>{/if}
            </div>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section class="soon">
    <div class="wrap">
      <h2>공사 중인 전시관</h2>
      <ul>
        {#each halls as h}
          <li><img src={faceUrl(h.face)} alt="" width="92" height="97" loading="lazy"><div><h3>{h.name}</h3><p>{h.text}</p></div></li>
        {/each}
      </ul>
    </div>
  </section>
</main>

<style>
  .hero { padding: clamp(28px, 5vw, 64px) 0 clamp(36px, 5vw, 64px); }
  .grid { display: grid; grid-template-columns: 1fr minmax(0, 560px); gap: clamp(24px, 5vw, 72px); align-items: center; }
  h1 { font-size: clamp(52px, 8.4vw, 112px); line-height: 1.02; letter-spacing: -.02em; }
  .copy p { margin: 22px 0 26px; max-width: 26em; font-size: 18px; }
  .stage { border: var(--line); border-radius: 28px; overflow: hidden; background: var(--paper); }
  .stage canvas { display: block; width: 100%; aspect-ratio: 1 / .98; }
  .stage label { display: flex; gap: 16px; align-items: center; padding: 12px 20px; border-top: var(--line); font-family: var(--display); }
  .stage span { min-width: 6.4em; }
  input[type=range] { flex: 1; min-width: 0; height: 32px; accent-color: var(--cheek-deep); cursor: grab; }
  section { padding: clamp(36px, 5vw, 64px) 0; }
  main > section:first-child { padding-top: 0; }
  h2 { font-size: clamp(32px, 4vw, 46px); }
  .head { display: flex; flex-wrap: wrap; gap: 4px 20px; align-items: baseline; justify-content: space-between; }
  .lead { margin: 6px 0 22px; color: var(--ink-soft); }
  ul { list-style: none; margin: 0; padding: 0; }
  .sorts { display: grid; grid-template-columns: repeat(auto-fill, minmax(205px, 1fr)); gap: 18px; }
  .sorts a { display: flex; flex-direction: column; height: 100%; text-decoration: none; background: var(--paper); border: var(--line); border-radius: var(--r); overflow: hidden; transition: transform .15s; }
  .sorts a:hover { transform: translateY(-5px) rotate(-.6deg); }
  .txt { padding: 12px 16px 16px; border-top: var(--line); flex: 1; }
  .txt h3 { font-size: 22px; }
  .txt p { font-size: 15px; line-height: 1.5; color: var(--ink-soft); }
  .txt strong { display: block; margin-top: 6px; color: var(--cheek-deep); font-size: 14px; }
  .soon { background: var(--mint-deep); }
  .soon ul { margin-top: 22px; display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px 28px; }
  .soon li { display: flex; gap: 14px; align-items: center; }
  .soon h3 { font-size: 21px; }
  .soon p { font-size: 15px; line-height: 1.5; }
  @media (max-width: 860px) {
    .grid { grid-template-columns: 1fr; }
    h1 br:first-of-type { display: none; }
    h1 { font-size: clamp(44px, 13vw, 84px); }
  }
  @media (max-width: 600px) {
    .sorts { grid-template-columns: 1fr 1fr; gap: 12px; }
    .txt { padding: 10px 12px 12px; }
    .txt h3 { font-size: 19px; }
  }
</style>
