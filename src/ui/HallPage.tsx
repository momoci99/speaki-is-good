import { faceUrl, type Face } from '../lib/assets.ts';
import { GAMES } from '../lib/games/list.ts';
import { HALLS, SCENES } from '../lib/halls.ts';
import { GRAPHS } from '../lib/maze.ts';
import { useProgress } from '../lib/progress.ts';
import { SEARCHES } from '../lib/search.ts';
import { SORTS } from '../lib/sorts.ts';
import { Building } from './buildings.tsx';
import { Purse } from './games/Shell.tsx';
import { Fingerprint } from './Fingerprint.tsx';
import { Living } from './Living.tsx';
import { Nav } from './Nav.tsx';

const EXTRA: Record<string, { face: Face; tagline: string }> = { hill: { face: 'dread', tagline: '울퉁불퉁한 언덕에서 제일 낮은 곳까지 데굴데굴' }, paint: { face: 'moved', tagline: '신경망이 스피키 얼굴을 외워요. GPU로요!' } };
/** 전시관 입구: 학습 목록 */
export default function HallPage({ id }: { id: string }) {
  const { done, best } = useProgress(), hall = HALLS.find(h => h.id === id);
  const all = [...(SCENES[id] ?? []), ...(id === 'graph' ? GRAPHS : []), ...(id === 'search' ? SEARCHES : [])];
  const info = id === 'sort' ? { name: '정렬관', text: '썰린 스피키를 고치는 곳', face: 'teary' as Face } : id === 'play' ? { name: '오락실', text: '간식을 벌면서 노는 곳', face: 'delight' as Face } : hall!;
  const items = id === 'sort' ? SORTS : id === 'play' ? GAMES : hall!.items.map(i => { const l = all.find(x => x.id === i.id); return { id: i.id, name: i.name, ...(l ? { face: l.face, tagline: l.tagline } : EXTRA[i.id]) }; });
  const got = items.filter(i => done.includes(`${id}/${i.id}`)).length, clear = got === items.length && id !== 'play';
  return <div className="wrap hallpage">
    <Nav><Purse /></Nav>
    <header className="lobby">
      <svg viewBox="-100 -176 200 190" aria-hidden="true"><Building id={id} /></svg>
      <div><h1>{info.name}</h1><p>{info.text}{/[.!?]$/.test(info.text) ? '' : '이에요!'}</p>{id !== 'play' && <><progress max={items.length} value={got} aria-label="배운 만큼" /><p>{clear ? '전부 배웠어요! 스피키가 뽀뽀해 줄게요.' : `${items.length}개 중에 ${got}개 배웠어요.`}</p></>}</div>
      <Living face={clear ? 'laugh' : info.face} size={150} />
    </header>
    <ul className="cards">{items.map((s, k) => { const ok = done.includes(`${id}/${s.id}`); return <li key={s.id}><a href={`#/${id}/${s.id}`}>
      {id === 'sort' ? <Fingerprint sort={SORTS[k]} /> : <div className={`poster p${k % 4}`}><img src={faceUrl(s.face)} alt="" loading="lazy" width={150} height={159} /></div>}
      <div className="txt"><h2>{s.name}</h2><p>{s.tagline}</p>{ok && <strong>정상화 완료!</strong>}{id === 'play' && best[s.id] !== undefined && <strong>기록 있음</strong>}</div></a></li>; })}</ul>
    {id === 'sort' && <p className="after"><a className="btn main" href="#/play/race">배운 걸로 정렬 경주 맞히기</a></p>}
    {id === 'ai' && <p className="after"><a className="btn main" href="#/play/gomoku">스피키랑 오목 두기</a></p>}
  </div>;
}
