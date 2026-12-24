import { flushSync } from 'react-dom';
import { lazy, Suspense, useEffect, useLayoutEffect, useState, type ReactNode } from 'react';
import { BULK } from './lib/sand/cpu.ts';
import { GAMES } from './lib/games/list.ts';
import { COLORS, HALLS, SCENES } from './lib/halls.ts';
import { GRAPHS } from './lib/maze.ts';
import { calmMotion } from './lib/player.ts';
import { SEARCHES } from './lib/search.ts';
import { SORTS } from './lib/sorts.ts';
import { Guard } from './ui/Guard.tsx';
import HallPage from './ui/HallPage.tsx';
import Home from './ui/Home.tsx';
import SortPage from './ui/SortPage.tsx';

const SandPage = lazy(() => import('./ui/SandPage.tsx'));
const GraphPage = lazy(() => import('./ui/GraphPage.tsx'));
const SearchPage = lazy(() => import('./ui/SearchPage.tsx'));
const ScenePage = lazy(() => import('./ui/ScenePage.tsx'));
const HillPage = lazy(() => import('./ui/HillPage.tsx'));
const PaintPage = lazy(() => import('./ui/PaintPage.tsx'));
const Arcade = lazy(() => import('./ui/games/index.tsx'));
const NAME = '스피키 알고리즘 대백과';

function route(hash: string): { title: string; page: ReactNode } {
  const [, hall, id] = hash.split('/');
  if (!id && (hall === 'sort' || hall === 'play' || SCENES[hall])) return { title: hall === 'sort' ? '정렬관' : hall === 'play' ? '오락실' : HALLS.find(h => h.id === hall)!.name, page: <HallPage id={hall} /> };
  const sort = SORTS.find(s => s.id === id);
  if (hall === 'sort' && sort) return { title: sort.name, page: <SortPage key={id} sort={sort} /> };
  if (hall === 'sand' && (id === 'gpu' || BULK[id])) return { title: '모래 스피키', page: <SandPage key={id} id={id} /> };
  const graph = GRAPHS.find(g => g.id === id);
  if (hall === 'graph' && graph) return { title: graph.name, page: <GraphPage key={id} id={id} /> };
  const search = SEARCHES.find(s => s.id === id);
  if (hall === 'search' && search) return { title: search.name, page: <SearchPage key={id} id={id} /> };
  if (hall === 'nn' && id === 'hill') return { title: '손실 언덕', page: <HillPage /> };
  if (hall === 'nn' && id === 'paint') return { title: '스피키 기억하기', page: <PaintPage /> };
  const game = GAMES.find(g => g.id === id);
  if (hall === 'play' && game) return { title: game.name, page: <Arcade key={id} id={id} /> };
  const scene = SCENES[hall]?.find(s => s.id === id);
  if (scene) return { title: scene.name, page: <ScenePage key={hash} hall={hall} scene={scene} lessons={HALLS.find(h => h.id === hall)!.items} /> };
  return { title: '', page: <Home /> };
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => {
      const go = () => { flushSync(() => setHash(location.hash)); scrollTo(0, 0); };
      if (!document.startViewTransition || calmMotion()) { go(); return; }
      const t = document.startViewTransition(go), skip = () => t.skipTransition(); // 급하면 바로 넘긴다
      addEventListener('pointerdown', skip, { once: true }); addEventListener('keydown', skip, { once: true });
      // 빨리 연달아 옮기면 앞의 전환이 취소된다. 화면은 이미 바뀌었으니 괜찮다.
      t.ready.catch(() => {}); t.finished.catch(() => {}).finally(() => { removeEventListener('pointerdown', skip); removeEventListener('keydown', skip); document.documentElement.style.removeProperty('--px'); document.documentElement.style.removeProperty('--py'); });
    };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  const { title, page } = route(hash);
  const hall = hash.split('/')[1] ?? '';
  useLayoutEffect(() => {
    const [bg, deep] = COLORS[hall] ?? COLORS.sort, root = document.documentElement;
    root.style.setProperty('--mint', bg); root.style.setProperty('--mint-deep', deep); root.dataset.hall = title ? hall : 'village';
  }, [hall, title]);
  useEffect(() => { document.title = title ? `${title} | ${NAME}` : NAME; }, [title]);
  return <>
    <Guard key={hash}><Suspense fallback={<div className="wrap wait">스피키가 뛰어오고 있어요!</div>}>{page}</Suspense></Guard>
    <footer><div className="wrap">
      <p>비영리 비공식 팬 사이트입니다. 에피드게임즈가 만들거나 보증하지 않았습니다.</p>
      <p>「트릭컬 리바이브」와 캐릭터 스피키의 권리는 에피드게임즈(EPID Games)에 있습니다. 스피키 그림은 2차 창작물입니다.</p>
    </div></footer>
  </>;
}
