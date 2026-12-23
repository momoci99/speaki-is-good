<script lang="ts">
  import Home from './ui/Home.svelte';
  import SortPage from './ui/SortPage.svelte';
  import { SORTS } from './lib/sorts.ts';

  let hash = $state(location.hash);
  const sort = $derived(SORTS.find(s => hash === `#/sort/${s.id}`));
  $effect(() => { document.title = sort ? `${sort.name} | 스피키 알고리즘 대백과` : '스피키 알고리즘 대백과'; });
  function onhash() {
    const page = location.hash.startsWith('#/') || location.hash === '';
    if (!page) return;
    hash = location.hash;
    scrollTo(0, 0);
  }
</script>

<svelte:window onhashchange={onhash} />

{#if sort}
  {#key sort.id}<SortPage {sort} />{/key}
{:else}
  <Home />
{/if}

<footer>
  <div class="wrap">
    <p>비영리 비공식 팬 사이트입니다. 에피드게임즈가 만들거나 보증하지 않았습니다.</p>
    <p>「트릭컬 리바이브」와 캐릭터 스피키의 권리는 에피드게임즈(EPID Games)에 있습니다. 스피키 그림은 2차 창작물입니다.</p>
  </div>
</footer>

<style>
  footer { background: var(--ink); color: #e6dbe6; padding: 28px 0 34px; font-size: 14px; }
</style>
