import type { ReactNode } from 'react';
import { GAMES } from '../../lib/games/list.ts';
import { useProgress } from '../../lib/progress.ts';
import { Nav } from '../Nav.tsx';

export const Purse = () => <a className="purse" href="#/play/home">간식 <b>{useProgress().snacks}</b>개</a>;

/** 오락실 게임의 공통 틀 */
export function Shell({ id, children, side, tip }: { id: string; children: ReactNode; side: ReactNode; tip: ReactNode }) {
  const at = GAMES.findIndex(g => g.id === id), game = GAMES[at], next = GAMES[(at + 1) % GAMES.length];
  return <div className="wrap">
    <Nav><div className="navside"><Purse />
      <select aria-label="다른 놀이 고르기" value={id} onChange={e => { location.hash = `#/play/${e.target.value}`; }}>{GAMES.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></div></Nav>
    <header className="title"><h1>{game.name}</h1><p>{game.tagline}</p></header>
    <div className="play"><section aria-label="놀이판">{children}</section><section className="side" aria-label="놀이 안내">{side}</section></div>
    <section className="tip"><h2>여기 숨은 알고리즘</h2>{tip}
      {game.learn.length > 0 && <div className="chips">{game.learn.map(([to, name]) => <a key={to} href={`#/${to}`}>{name} 배우러 가기</a>)}</div>}</section>
    <nav className="around"><a className="btn" href="#/">마을로 돌아가기</a><a className="btn main" href={`#/play/${next.id}`}>다음 놀이: {next.name}</a></nav>
  </div>;
}
export const Stars = ({ n }: { n: number }) => <p className="stars" aria-label={`별 ${n}개`}>{[1, 2, 3].map(i => <span key={i} className={i <= n ? 'on' : ''}>★</span>)}</p>;
