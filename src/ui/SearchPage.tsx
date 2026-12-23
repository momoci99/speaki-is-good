import { useEffect, useState } from 'react';
import { faceUrl } from '../lib/assets.ts';
import { blip } from '../lib/audio.ts';
import { usePlayer } from '../lib/player.ts';
import { markDone } from '../lib/progress.ts';
import { HALLS } from '../lib/halls.ts';
import { EMPTY, makeRoom, SEARCHES, type SearchStep } from '../lib/search.ts';
import { Lab } from './Lab.tsx';

const LESSONS = HALLS.find(h => h.id === 'search')!.items;
const N = 30;
const SLEEPY = ['sigh', 'content', 'calm', 'dumb', 'blank', 'stunned'] as const;
const MOOD = { peek: 'stunned', done: 'laugh', info: 'calm' } as const;

export default function SearchPage({ id }: { id: string }) {
  const search = SEARCHES.find(s => s.id === id)!;
  const [game, setGame] = useState(() => { const v = makeRoom(N); return { v, target: v[Math.floor(N * 0.6)] }; });
  const [slots, setSlots] = useState<number[]>(() => search.run(game.v, game.target).slots);
  const player = usePlayer<SearchStep>(() => { const r = search.run(game.v, game.target); return { steps: r.steps, happy: r.found }; });
  useEffect(() => {
    player.onStep = s => { if (s.at >= 0) blip(s.at / N); };
    player.onFinish = () => markDone(`search/${id}`);
  }, [player, id]);
  const start = (v: number[], target: number) => {
    const r = search.run(v, target);
    setGame({ v, target });
    setSlots(r.slots);
    player.load(r.steps, r.found);
  };
  const [typed, setTyped] = useState<string | null>(null); // 고치는 중인 글자. 아니면 null
  const s = player.step;

  return <Lab
    hall="search" lesson={search} lessons={LESSONS} player={player} mood={MOOD}
    stage={<ol className="beds" aria-label="이불이 깔린 방">
      {slots.map((v, i) => {
        const open = s.open.has(i), out = s.range && (i < s.range[0] || i > s.range[1]);
        const found = open && v === game.target;
        return (
          <li key={i} className={`bed${open ? ' open' : ''}${out ? ' out' : ''}${s.at === i ? ' at' : ''}`}>
            {open && (v === EMPTY ? <span>빈 이불</span> : <><img src={faceUrl(found ? 'laugh' : SLEEPY[v % SLEEPY.length])} alt="" /><b>{v}호</b></>)}
          </li>);
      })}
    </ol>}
    count={`들춘 이불 ${s.open.size}채`}
    buttons={<button className="btn" onClick={() => { const v = makeRoom(N); start(v, v[Math.floor(Math.random() * N)]); }}>새로 숨기</button>}
    options={<label>찾을 번호 <input type="number" min={1} max={99} value={typed ?? game.target} onBlur={() => setTyped(null)} onChange={e => { setTyped(e.target.value); const t = Math.round(+e.target.value); if (t >= 1 && t <= 99) start(game.v, t); }} /></label>}
  />;
}
