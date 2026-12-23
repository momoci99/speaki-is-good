import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react';
import { BULK } from './lib/sand/cpu.ts';
import { NN_SCENES, NN_TABS } from './lib/lessons-nn.ts';
import { GRAPHS } from './lib/maze.ts';
import { RECURSIONS } from './lib/recursion.ts';
import { STRUCTURES } from './lib/structures.ts';
import { OPTIMIZES, STRINGS } from './lib/tables.ts';
import { SEARCHES } from './lib/search.ts';
import { SORTS } from './lib/sorts.ts';
import { Guard } from './ui/Guard.tsx';
import Home from './ui/Home.tsx';
import SortPage from './ui/SortPage.tsx';

const SandPage = lazy(() => import('./ui/SandPage.tsx'));
const GraphPage = lazy(() => import('./ui/GraphPage.tsx'));
const SearchPage = lazy(() => import('./ui/SearchPage.tsx'));
const ScenePage = lazy(() => import('./ui/ScenePage.tsx'));
const HillPage = lazy(() => import('./ui/HillPage.tsx'));
const PaintPage = lazy(() => import('./ui/PaintPage.tsx'));
const SCENES = { data: STRUCTURES, recursion: RECURSIONS, optimize: OPTIMIZES, string: STRINGS };
const NAME = '스피키 알고리즘 대백과';

function route(hash: string): { title: string; page: ReactNode } {
  const [, hall, id] = hash.split('/');
  const sort = SORTS.find(s => s.id === id);
  if (hall === 'sort' && sort) return { title: sort.name, page: <SortPage key={id} sort={sort} /> };
  if (hall === 'sand' && (id === 'gpu' || BULK[id])) return { title: '모래 스피키', page: <SandPage key={id} id={id} /> };
  const graph = GRAPHS.find(g => g.id === id);
  if (hall === 'graph' && graph) return { title: graph.name, page: <GraphPage key={id} id={id} /> };
  const search = SEARCHES.find(s => s.id === id);
  if (hall === 'search' && search) return { title: search.name, page: <SearchPage key={id} id={id} /> };
  if (hall === 'nn') {
    const name = NN_TABS.find(t => t[0] === id)?.[1] ?? '';
    if (id === 'hill') return { title: name, page: <HillPage /> };
    if (id === 'paint') return { title: name, page: <PaintPage /> };
    const s = NN_SCENES.find(n => n.id === id);
    if (s) return { title: name, page: <ScenePage key={hash} hall="nn" scene={s} scenes={NN_SCENES} links={NN_TABS} /> };
  }
  const scenes = SCENES[hall as keyof typeof SCENES], scene = scenes?.find(s => s.id === id);
  if (scene) return { title: scene.name, page: <ScenePage key={hash} hall={hall} scene={scene} scenes={scenes} /> };
  return { title: '', page: <Home /> };
}

export function App() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const change = () => { setHash(location.hash); scrollTo(0, 0); };
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  const { title, page } = route(hash);
  useEffect(() => { document.title = title ? `${title} | ${NAME}` : NAME; }, [title]);
  return <>
    <Guard key={hash}><Suspense fallback={<div className="wrap wait">스피키가 뛰어오는 중</div>}>{page}</Suspense></Guard>
    <footer><div className="wrap">
      <p>비영리 비공식 팬 사이트입니다. 에피드게임즈가 만들거나 보증하지 않았습니다.</p>
      <p>「트릭컬 리바이브」와 캐릭터 스피키의 권리는 에피드게임즈(EPID Games)에 있습니다. 스피키 그림은 2차 창작물입니다.</p>
    </div></footer>
  </>;
}
