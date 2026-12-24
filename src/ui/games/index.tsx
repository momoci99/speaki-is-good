import type { ComponentType } from 'react';
import Fix from './Fix.tsx';
import Gomoku from './Gomoku.tsx';
import Hanoi from './Hanoi.tsx';
import Jelly from './Jelly.tsx';
import Maze from './Maze.tsx';
import Pack from './Pack.tsx';
import Race from './Race.tsx';
import Raise from './Raise.tsx';
const PAGES: Record<string, ComponentType> = { fix: Fix, race: Race, maze: Maze, gomoku: Gomoku, pack: Pack, hanoi: Hanoi, jelly: Jelly, home: Raise };
export default function Arcade({ id }: { id: string }) { const Page = PAGES[id]; return <Page />; }
