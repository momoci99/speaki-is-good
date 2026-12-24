import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react';
import { faceUrl, FACES, type Face } from '../lib/assets.ts';
import { cry, unlock } from '../lib/audio.ts';
import { GAMES } from '../lib/games/list.ts';
import { HALLS } from '../lib/halls.ts';
import { calmMotion } from '../lib/player.ts';
import { useProgress } from '../lib/progress.ts';
import { SORTS } from '../lib/sorts.ts';
import { PLACES, TOWNS, walkTo, type Spot } from '../lib/village.ts';
import { Building } from './buildings.tsx';

const NAMES: Record<string, string> = { sort: '정렬관', sand: '모래 언덕', play: '오락실', home: '스피키 집', ...Object.fromEntries(HALLS.map(h => [h.id, h.name])) };
const LINK: Record<string, string> = { sand: '#/sand/gpu', home: '#/play/home' };
const TALK = ['스피키 누르지 마세요!', '오늘은 뭐 배울 거예요?', '간식 있어요? 하나만요!', '지도에서 누르면 스피키가 데려다줄게요!', '오락실에서 같이 놀아요!', '머리 잡아당기지 마세요!', '열심히 했는데... 칭찬 안 해줘요?', '흐엥, 다리 아파요.', '스피키는 제일 짧은 길로만 걸어요!'];
const narrow = matchMedia('(max-width: 760px)');
const useNarrow = () => useSyncExternalStore(f => { narrow.addEventListener('change', f); return () => narrow.removeEventListener('change', f); }, () => narrow.matches);
const curve = (a: Spot, b: Spot) => (Math.abs(a.y - b.y) < 40 ? `M${a.x} ${a.y}Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 + 20} ${b.x} ${b.y}` : `M${a.x} ${a.y}L${b.x} ${b.y}`);

export function Village() {
  const small = useNarrow(), town = TOWNS[small ? 'tall' : 'wide'], progress = useProgress(), hour = new Date().getHours(), night = hour >= 19 || hour < 6;
  const pet = (FACES as readonly string[]).includes(progress.pet) ? (progress.pet as Face) : 'calm';
  const body = useRef<SVGGElement>(null), svg = useRef<SVGSVGElement>(null), [say, setSay] = useState('어서 오세요! 어디부터 갈까요?'), [ouch, setOuch] = useState(false);
  const walk = useRef<{ node: number; path: number[]; t: number; speed: number; then: (() => void) | null; rest: number }>({ node: 0, path: [], t: 0, speed: 130, then: null, rest: 3 });
  const count = (id: string): [number, number] | null => { const ids = id === 'sort' ? SORTS.map(s => `sort/${s.id}`) : HALLS.find(h => h.id === id)?.items.map(i => `${id}/${i.id}`); return ids ? [ids.filter(i => progress.done.includes(i)).length, ids.length] : null; };
  useEffect(() => {
    const w = walk.current;
    Object.assign(w, { node: town.door.home, path: [], t: 0, then: null, rest: 3 });
    const still = calmMotion();
    let raf = 0, prev = performance.now(), time = 0;
    const put = (x: number, y: number, hop: number, flip: number) => body.current?.setAttribute('transform', `translate(${x} ${y - hop}) scale(${flip} 1)`);
    let flip = 1;
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, now - prev) / 1000);
      prev = now; time += dt;
      if (w.path.length > 1) {
        const a = town.nodes[w.path[0]], b = town.nodes[w.path[1]], len = Math.hypot(b.x - a.x, b.y - a.y) || 1, level = Math.abs(a.y - b.y) < 40;
        w.t = Math.min(1, w.t + (dt * w.speed) / len);
        if (Math.abs(b.x - a.x) > 4) flip = b.x > a.x ? -1 : 1;
        const sag = level ? 40 * w.t * (1 - w.t) : 0;
        put(a.x + (b.x - a.x) * w.t, a.y + (b.y - a.y) * w.t + sag, Math.abs(Math.sin(time * 9)) * 11, flip);
        if (w.t >= 1) { w.path.shift(); w.t = 0; w.node = w.path[0]; if (w.path.length < 2) { w.path = []; w.rest = 2 + Math.random() * 5; w.then?.(); w.then = null; } }
      } else {
        const p = town.nodes[w.node];
        put(p.x, p.y, Math.abs(Math.sin(time * 1.6)) * 2, flip);
        if (!still && (w.rest -= dt) < 0) { const doors = Object.values(town.door); w.speed = 90; w.path = walkTo(town, w.node, doors[Math.floor(Math.random() * doors.length)]); w.t = 0; w.rest = 3; }
      }
      if (!still) raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [town]);
  const visit = (e: MouseEvent, id: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || calmMotion()) return;
    e.preventDefault();
    unlock();
    const w = walk.current, from = w.path[1] ?? w.node, path = walkTo(town, from, town.door[id]), enter = () => {
      const m = svg.current?.getScreenCTM(), at = town.at[id];
      if (m) { document.documentElement.style.setProperty('--px', `${m.a * at.x + m.e}px`); document.documentElement.style.setProperty('--py', `${m.d * (at.y - 40) + m.f}px`); }
      location.hash = LINK[id] ?? `#/${id}`;
    };
    if (w.then) { w.then = null; enter(); return; } // 걷는 동안 한 번 더 누르면 바로 들어간다
    if (path.length < 2 && w.path.length < 2) { enter(); return; }
    const full = w.path.length > 1 ? [w.path[0], ...path] : path, len = full.slice(1).reduce((s, n, i) => s + Math.hypot(town.nodes[n].x - town.nodes[full[i]].x, town.nodes[n].y - town.nodes[full[i]].y), 0);
    if (w.path.length < 2) w.t = 0;
    Object.assign(w, { path: full, speed: Math.max(420, len / 0.95), then: enter });
    setSay(`${NAMES[id]}으로 가요!`.replace(/(언덕|집)으로/, '$1으로').replace('오락실으로', '오락실로'));
  };
  const poke = () => { unlock(); cry(); setOuch(true); setTimeout(() => setOuch(false), 900); setSay(TALK[Math.floor(Math.random() * TALK.length)]); };
  const plants = useMemo(() => { let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, out: { x: number; y: number; k: number; s: number }[] = []; for (let i = 0; i < 400 && out.length < (small ? 34 : 60); i++) { const p = { x: 20 + r() * (town.w - 40), y: (small ? 90 : 250) + r() * (town.h - (small ? 110 : 270)), k: Math.floor(r() * 5), s: 0.7 + r() * 0.5 }; if (Object.values(town.at).every(a => Math.abs(a.x - p.x) > 100 || p.y < a.y - 165 || p.y > a.y + 62) && town.roads.every(([a, b]) => { const A = town.nodes[a], B = town.nodes[b], dx = B.x - A.x, dy = B.y - A.y, t = Math.max(0, Math.min(1, ((p.x - A.x) * dx + (p.y - A.y) * dy) / (dx * dx + dy * dy))); return Math.hypot(A.x + dx * t - p.x, A.y + dy * t - p.y) > 42; }) && out.every(o => Math.hypot(o.x - p.x, o.y - p.y) > 46)) out.push(p); } return out.sort((a, b) => a.y - b.y); }, [town, small]);
  return <section className={`village${night ? ' night' : ''}`} aria-label="스피키 마을">
    <svg ref={svg} viewBox={`0 0 ${town.w} ${town.h}`}>
      <rect className="sky" width={town.w} height={town.h} />
      {night ? <g fill="#fff6d6">{Array.from({ length: 40 }, (_, i) => <circle key={i} cx={(i * 397) % town.w} cy={(i * 53) % (small ? 90 : 230)} r={1.5 + (i % 3)} />)}<path d={`M${town.w - 130} 40a44 44 0 1 0 40 62 36 36 0 1 1-40-62z`} /></g> : <circle cx={town.w - 120} cy="80" r="42" fill="#ffd97a" stroke="#3b2a3c" strokeWidth="4" />}
      <g className="clouds" fill="#fffdf8" stroke="#3b2a3c" strokeWidth="4">{(small ? [[60, 40]] : [[770, 60], [1010, 120], [180, 190]]).map(([x, y], i) => <path key={i} style={{ animationDelay: `${-i * 9}s` }} d={`M${x} ${y + 30}q-26 0-26-20t26-18q6-26 34-24t34 24q30-2 30 20t-26 18z`} />)}</g>
      <path className="hill2" d={small ? 'M0 100Q150 20 330 80T620 60V1490H0z' : 'M0 230Q200 120 430 200T860 180T1400 210V868H0z'} />
      <path className="land" d={small ? 'M0 130Q200 80 400 120T620 110V1490H0z' : 'M0 262Q300 196 640 246T1400 240V868H0z'} />
      <g className="roads"><g className="edge">{town.roads.map(([a, b], i) => <path key={i} d={curve(town.nodes[a], town.nodes[b])} />)}</g><g className="top">{town.roads.map(([a, b], i) => <path key={i} d={curve(town.nodes[a], town.nodes[b])} />)}</g></g>
      {plants.map((p, i) => <g key={i} transform={`translate(${p.x} ${p.y}) scale(${p.s})`} className="plant">{p.k < 2 ? <><path fill="#8a5a44" d="M-6 0v-26H6V0z" /><path className="leaf" d="M0-86q30 0 28 28 12 34-28 34t-28-34q-2-28 28-28z" /></> : p.k === 2 ? <path className="leaf" d="M-26 0q-8-26 14-26 12-18 26 0 22 2 14 26z" /> : <><path d="M0 0v-14" /><circle cy="-19" r="8" fill={['#ff9f9f', '#ffe08a', '#cdb9e4'][i % 3]} /></>}</g>)}
      {PLACES.map(id => { const p = town.at[id], c = count(id); return <a key={id} href={LINK[id] ?? `#/${id}`} className="place" aria-label={`${NAMES[id]}${c ? `, ${c[1]}개 중 ${c[0]}개 배움` : ''}`} onClick={e => visit(e, id)} onPointerEnter={e => { if (e.pointerType === 'mouse' && !walk.current.then) setSay(id === 'sort' ? '썰린 스피키를 고치는 곳이에요!' : id === 'play' ? `놀이가 ${GAMES.length}개나 있어요!` : id === 'sand' ? '모래알 1,677만 개를 정렬해요!' : id === 'home' ? '스피키 집이에요. 간식 가져왔어요?' : `${HALLS.find(h => h.id === id)!.text}!`); }}>
        <g transform={`translate(${p.x} ${p.y})`}><rect x="-88" y="-170" width="176" height="215" fill="transparent" /><ellipse cx="0" cy="2" rx="84" ry="13" className="shade" /><g className="bounce"><Building id={id} /></g>
          <g className="sign" transform="translate(0 36)"><rect x="-62" y="-17" width="124" height={c ? 46 : 32} rx="14" /><text y="6">{NAMES[id]}</text>{c && <text y="22" className="n">{c[0] === c[1] ? '전부 정상화!' : `${c[0]} / ${c[1]}`}</text>}</g></g></a>; })}
      <g ref={body} className="walker" onClick={poke}><ellipse rx="26" ry="6" className="shade" /><image href={faceUrl(ouch ? 'ouch' : pet)} x="-42" y="-82" width="80" height="85" /></g>
    </svg>
    <div className="welcome"><h1>스피키 알고리즘 대백과</h1><p aria-live="polite">{say}</p></div>
  </section>;
}
