<script lang="ts">
  import { onMount } from 'svelte';
  import { SORTS, makeInput, trace, type Order, type Sort } from '../lib/sorts.ts';
  import { loadFace, faceUrl, VOICES, type Face } from '../lib/assets.ts';
  import { drawStrips } from '../lib/strips.ts';
  import { blip, cry, hush, loadVoice, setVolume, unlock } from '../lib/audio.ts';
  import { markDone, markQuiz } from '../lib/progress.svelte.ts';
  import HeapTree from './HeapTree.svelte';

  let { sort }: { sort: Sort } = $props();

  let n = $state(12);
  let order = $state<Order>('random');
  let speed = $state(1.6); // 초당 2^speed 단계
  let quizOn = $state(true);
  let voice = $state(VOICES[0].id);
  let volume = $state(50);

  let input = $state.raw<number[]>(makeInput(12, 'random'));
  const run = $derived(trace(sort, input));
  const steps = $derived(run.steps);
  const last = $derived(steps.length - 1);
  let idx = $state(0);
  let playing = $state(false);
  const step = $derived(steps[Math.min(idx, last)]);
  const ended = $derived(idx >= last);

  // 퀴즈는 전체에서 8번쯤, 예/아니오가 번갈아 나오도록 고른다.
  const quizAt = $derived.by(() => {
    const out = new Set<number>();
    const gap = Math.max(4, Math.floor(steps.length / 8));
    let next = 3, want = true;
    steps.forEach((s, i) => {
      if (!s.ask || i < next || (s.ask.yes !== want && i < next + gap / 2)) return;
      out.add(i);
      want = !s.ask.yes;
      next = i + gap;
    });
    return out;
  });
  let answered = $state<Record<number, boolean>>({});
  const asking = $derived(quizOn && quizAt.has(idx) && !(idx in answered));
  let verdict = $state<boolean | null>(null);

  const mood = $derived.by((): Face => {
    if (asking) return 'plead';
    if (verdict !== null) return verdict ? 'delight' : 'sob';
    if (ended) return run.sorted ? 'laugh' : 'drool';
    if (idx === 0) return 'worry';
    return ({ info: 'calm', cmp: 'dumb', read: 'dumb', swap: 'ouch', set: 'happy' } as const)[step.kind];
  });
  const stageFace = $derived<Face>(ended ? (run.sorted ? 'laugh' : 'drool') : 'teary');

  let cv: HTMLCanvasElement;
  let codeBox: HTMLElement;
  let imgs = $state.raw<Partial<Record<Face, HTMLImageElement>>>({});
  let anim = 1, acc = 0, sweep = -1, sweepLen = 1;
  let calm = false;

  onMount(() => {
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    void loadVoice(voice);
    (['teary', 'laugh', 'drool'] as Face[]).forEach(f => loadFace(f).then(i => (imgs = { ...imgs, [f]: i })));
    let raf = 0, prev = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - prev) / 1000);
      prev = now;
      tick(dt);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); hush(); };
  });

  function tick(dt: number) {
    const rate = 2 ** speed;
    anim = Math.min(1, anim + dt / Math.min(0.4, 0.7 / rate));
    if (playing && !asking) {
      acc += dt * rate;
      while (acc >= 1 && playing) {
        acc--;
        move(1);
        if (asking) acc = 0;
      }
    }
    if (sweep >= 0) sweep += dt / sweepLen;
    const img = imgs[stageFace];
    if (img) drawStrips(cv, img, step, {
      t: calm ? 1 : anim, labels: n <= 24, sweep: ended && run.sorted ? (sweep >= 0 ? sweep : 2) : undefined,
    });
  }

  function move(d: number) {
    const to = Math.max(0, Math.min(last, idx + d));
    if (to === idx) { playing = false; return; }
    verdict = null;
    idx = to;
    sweep = -1;
    anim = d === 1 ? 0 : 1;
    const s = steps[to];
    if (d === 1 && s.at.length) blip(s.a[s.at.at(-1)!] / n);
    if (to === last) {
      playing = false;
      if (d === 1 && run.sorted) {
        markDone(sort.id);
        sweepLen = Math.max(0.7, cry());
        sweep = 0;
      }
    }
  }
  function forward() {
    unlock();
    playing = false;
    if (!asking) move(1);
  }
  function back() { playing = false; hush(); move(-1); }
  function toggle() {
    unlock();
    if (ended) { hush(); reset(); playing = true; } else playing = !playing;
  }
  function reset() { idx = 0; acc = 0; anim = 1; sweep = -1; verdict = null; answered = {}; playing = false; }
  function shuffle() { hush(); reset(); input = makeInput(n, order); }
  function seek(e: Event) { playing = false; hush(); verdict = null; sweep = -1; anim = 1; idx = +(e.currentTarget as HTMLInputElement).value; }
  function show() { // 감상 모드: 100조각을 12초쯤에 끝낸다
    unlock();
    n = 100;
    quizOn = false;
    shuffle();
    speed = Math.log2(Math.max(4, steps.length / 12));
    playing = true;
  }
  function answer(yes: boolean) {
    unlock();
    const ok = yes === step.ask!.yes;
    answered[idx] = ok;
    verdict = ok;
    markQuiz(ok);
    if (!ok) cry();
    acc = playing ? -(2 ** speed) * 1.4 : 0; // 정답을 읽을 시간을 준다
  }

  $effect(() => {
    const el = codeBox?.children[step.line] as HTMLElement | undefined;
    if (el && codeBox.scrollHeight > codeBox.clientHeight) codeBox.scrollTop = el.offsetTop - codeBox.clientHeight / 2;
  });

  function onkey(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('input, select, button, a')) return;
    if (e.key === ' ') { e.preventDefault(); toggle(); }
    else if (e.key === 'ArrowRight') forward();
    else if (e.key === 'ArrowLeft') back();
  }

  const at = $derived(SORTS.indexOf(sort));
  const prevSort = $derived(SORTS[(at + SORTS.length - 1) % SORTS.length]);
  const nextSort = $derived(SORTS[(at + 1) % SORTS.length]);
  const O = (s: string) => (/^[0-9a-z]/.test(s) ? `O(${s})` : s);
</script>

<svelte:window onkeydown={onkey} />

<div class="wrap">
  <nav>
    <a href="#/">스피키 알고리즘 대백과</a>
    <select aria-label="다른 정렬 고르기" value={sort.id} onchange={e => (location.hash = `#/sort/${e.currentTarget.value}`)}>
      {#each SORTS as s}<option value={s.id}>{s.name}</option>{/each}
    </select>
  </nav>

  <header>
    <h1>{sort.name}</h1>
    <p>{sort.tagline}</p>
  </header>

  <div class="lab">
    <section class="left" aria-label="정상화 무대">
      <div class={['stage', { joy: ended && run.sorted }]}>
        <canvas bind:this={cv} aria-label="조각난 스피키. {step.note}"></canvas>
      </div>
      <input class="seek" type="range" aria-label="진행 위치" min="0" max={last} value={idx} oninput={seek}>
      <div class="controls">
        <button class="btn" onclick={back} disabled={idx === 0}>이전</button>
        <button class="btn main" onclick={toggle}>{playing ? '멈춤' : ended ? '다시 보기' : '재생'}</button>
        <button class="btn" onclick={forward} disabled={ended || asking}>다음</button>
        <button class="btn" onclick={shuffle}>새로 섞기</button>
      </div>
      <p class="count">{idx} / {last}단계, 비교 {step.cmps}번, 이동 {step.moves}번</p>
    </section>

    <section class="right" aria-label="해설">
      <div class="talk">
        <img src={faceUrl(mood)} alt="" width="118" height="125">
        <div class="bubble">
          <p>{step.note}</p>
          {#if asking}
            <p class="q">{step.ask!.q}</p>
            <div class="ans">
              <button class="btn main" onclick={() => answer(true)}>네</button>
              <button class="btn main" onclick={() => answer(false)}>아니요</button>
            </div>
          {:else if verdict !== null}
            <p class="q">{verdict ? '정답이에요!' : `흐엥, 틀렸어요. 답은 "${step.ask?.yes ? '네' : '아니요'}"예요.`}</p>
          {/if}
        </div>
      </div>
      <pre bind:this={codeBox}>{#each sort.code as line, i}<code class={{ on: i === step.line }}>{line}</code>{/each}</pre>
      {#if sort.id === 'heap' && n <= 24}<HeapTree {step} />{/if}
      <div class="opts">
        <label>속도 <input type="range" min="-1" max="11" step="0.1" bind:value={speed}></label>
        <label>조각 {n}개 <input type="range" min="4" max="100" bind:value={n} oninput={shuffle}></label>
        <label>처음 순서
          <select bind:value={order} onchange={shuffle}>
            <option value="random">마구 섞임</option>
            <option value="nearly">거의 맞음</option>
            <option value="reversed">거꾸로</option>
          </select>
        </label>
        <label>목소리
          <select bind:value={voice} onchange={() => { unlock(); void loadVoice(voice); }}>
            {#each VOICES as v}<option value={v.id}>{v.name}</option>{/each}
          </select>
        </label>
        <label>음량 <input type="range" min="0" max="100" bind:value={volume} oninput={() => setVolume(volume / 100)}></label>
        <div class="two">
          <button class="btn" aria-pressed={quizOn} onclick={() => (quizOn = !quizOn)}>퀴즈 {quizOn ? '켜짐' : '꺼짐'}</button>
          <button class="btn" onclick={show}>100조각 감상</button>
        </div>
      </div>
    </section>
  </div>

  <section class="learn">
    <div>
      <h2>어떻게 하나요</h2>
      <p>{sort.story}</p>
      <ol>{#each sort.idea as i}<li>{i}</li>{/each}</ol>
    </div>
    <div>
      <h2>얼마나 걸리나요</h2>
      <dl>
        <div><dt>가장 좋을 때</dt><dd>{O(sort.best)}</dd></div>
        <div><dt>평균</dt><dd>{O(sort.avg)}</dd></div>
        <div><dt>가장 나쁠 때</dt><dd>{O(sort.worst)}</dd></div>
        <div><dt>추가 메모리</dt><dd>{O(sort.space)}</dd></div>
        <div><dt>같은 값의 순서</dt><dd>{sort.stable ? '지켜요 (안정)' : '바뀔 수 있어요 (불안정)'}</dd></div>
      </dl>
      <p>{sort.when}</p>
    </div>
  </section>

  <nav class="around">
    <a class="btn" href="#/sort/{prevSort.id}">이전: {prevSort.name}</a>
    <a class="btn main" href="#/sort/{nextSort.id}">다음: {nextSort.name}</a>
  </nav>
</div>

<style>
  nav { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 16px 0; }
  nav > a:not(.btn) { font-family: var(--display); font-size: 18px; text-decoration: none; padding: 8px 0; }
  select { min-height: 40px; padding: 4px 10px; border: 2px solid var(--ink); border-radius: 10px; background: var(--paper); }
  header { display: flex; flex-wrap: wrap; gap: 2px 20px; align-items: baseline; margin: 4px 0 18px; }
  h1 { font-size: clamp(38px, 5vw, 58px); }
  header p { font-size: 18px; }
  .lab { display: grid; grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); gap: 28px; align-items: start; }
  .stage { border: var(--line); border-radius: 24px; overflow: hidden; background: var(--mint-deep); }
  .stage canvas { display: block; width: 100%; aspect-ratio: 1 / .96; }
  .joy { animation: boing .7s cubic-bezier(.3, 1.6, .5, 1); }
  @keyframes boing { 0% { transform: scale(1); } 30% { transform: scale(1.04, .93); } 60% { transform: scale(.98, 1.03); } }
  input[type=range] { width: 100%; height: 30px; margin: 0; accent-color: var(--cheek-deep); cursor: pointer; }
  .seek { margin-top: 8px; }
  .controls { display: grid; grid-template-columns: 1fr 1.4fr 1fr 1.3fr; gap: 8px; margin-top: 6px; }
  .controls .btn { padding-inline: 6px; white-space: nowrap; }
  .count { margin-top: 8px; font-size: 15px; text-align: center; font-variant-numeric: tabular-nums; }
  .talk { display: flex; gap: 14px; align-items: flex-end; }
  .talk img { flex: none; }
  .bubble { flex: 1; min-height: 148px; padding: 14px 18px; background: var(--paper); border: var(--line); border-radius: 20px 20px 20px 4px; }
  .q { font-family: var(--display); font-size: 19px; margin-top: 4px; }
  .ans { display: flex; gap: 8px; margin-top: 8px; }
  pre { position: relative; margin: 16px 0 0; padding: 12px 0; max-height: 330px; overflow: auto; background: var(--ink); color: #f1e8ee; border-radius: var(--r); font: 14px/1.7 var(--mono); }
  code { display: block; min-width: max-content; padding: 0 18px; font: inherit; }
  code.on { background: var(--cheek); color: #2a1a2b; }
  .opts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 22px; margin-top: 16px; font-size: 15px; }
  .opts label { display: flex; align-items: center; gap: 10px; white-space: nowrap; }
  .opts label input, .opts label select { flex: 1; min-width: 0; }
  .two { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .learn { display: grid; grid-template-columns: 1fr 1fr; gap: 28px 56px; margin: 52px 0 28px; padding-top: 36px; border-top: var(--line); }
  .learn h2 { font-size: 30px; margin-bottom: 10px; }
  ol { padding-left: 1.4em; margin: 14px 0 0; }
  dl { margin: 0 0 14px; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 7px 0; border-bottom: 1.5px solid var(--mint-deep); }
  dt { color: var(--ink-soft); }
  dd { margin: 0; font-weight: 600; text-align: right; }
  .around { padding: 8px 0 44px; }
  @media (max-width: 860px) {
    .lab, .learn { grid-template-columns: minmax(0, 1fr); }
    .talk img { width: 84px; height: auto; }
  }
  @media (max-width: 480px) {
    .opts { grid-template-columns: 1fr; }
    .controls .btn { font-size: 15px; }
    .around .btn { font-size: 15px; padding-inline: 12px; }
  }
</style>
