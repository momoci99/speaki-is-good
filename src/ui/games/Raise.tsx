import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { faceUrl, FACES, type Face } from '../../lib/assets.ts';
import { blip, cry, unlock } from '../../lib/audio.ts';
import { DEX } from '../../lib/games/list.ts';
import { choosePet, feed, LESSON_SNACKS, PER_FACE, useProgress } from '../../lib/progress.ts';
import { burst } from '../burst.ts';
import { Shell } from './Shell.tsx';

const ORDER = DEX.map(d => d[0]);
export default function Raise() {
  const p = useProgress(), room = useRef<HTMLDivElement>(null), body = useRef<HTMLImageElement>(null), rub = useRef(0);
  const [say, setSay] = useState('스피키 방에 어서 오세요! 간식 들고 왔어요?'), [mood, setMood] = useState<Face | null>(null), [bites, setBites] = useState<{ id: number; x: number }[]>([]), id = useRef(0);
  const pet = (FACES as readonly string[]).includes(p.pet) ? (p.pet as Face) : 'calm', all = p.faces.length >= DEX.length, need = PER_FACE - (p.fed % PER_FACE);
  useEffect(() => { if (!mood) return; const t = setTimeout(() => setMood(null), 1500); return () => clearTimeout(t); }, [mood, say]);
  const give = (n: number) => {
    unlock();
    let learned: string | null = null, ate = 0;
    for (; ate < n; ate++) { if (p.snacks - ate < 1) break; const l = feed(ORDER); if (l) learned = l; }
    if (!ate) { setMood('shock'); setSay('간식이 없어요! 배우거나 놀아서 모아 와주세요, 흐엥.'); return; }
    blip(0.5);
    setBites(b => [...b.slice(-12), ...Array.from({ length: Math.min(ate, 8) }, () => ({ id: id.current++, x: 20 + Math.random() * 60 }))]);
    body.current?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07,.9)' }, { transform: 'scale(.96,1.05)' }, { transform: 'scale(1)' }], 380);
    if (learned) { const d = DEX.find(x => x[0] === learned)!; setMood(null); setSay(`새 표정을 배웠어요! 이름은 "${d[1]}". ${d[2]}`); cry(); burst(room.current); }
    else { setMood('drool'); setSay(ate > 1 ? '냠냠냠냠! 한꺼번에 주니까 볼이 빵빵해요!' : ['냠냠! 하나 더 주세요!', '맛있어요! 천천히 주세요!', '이거 스피키가 제일 좋아하는 거예요!'][p.fed % 3]); }
  };
  const stroke = (e: PointerEvent) => { if (!(e.buttons || e.pointerType === 'mouse')) return; rub.current += Math.abs(e.movementX) + Math.abs(e.movementY); if (rub.current > 900) { rub.current = 0; setMood('moved'); setSay('쓰담쓰담 좋아요. 머리는 잡아당기지 마세요!'); blip(0.9); } };
  return <Shell id="home" side={<>
    <div className="bubble" aria-live="polite"><p>{say}</p></div>
    <p className="huge">{p.snacks}<small>개 가진 간식</small></p>
    <div className="two"><button className="btn main big" onClick={() => give(1)}>하나 주기</button><button className="btn big" disabled={p.snacks < 2} onClick={() => give(need)}>{Math.min(need, Math.max(1, p.snacks))}개 주기</button></div>
    {all ? <p className="q">표정 26개를 전부 배웠어요! 스피키 박사님이에요.</p> : <><p>{need}개 더 먹으면 새 표정을 배워요.</p><progress max={PER_FACE} value={p.fed % PER_FACE} aria-label="다음 표정까지" /></>}
    <dl><div><dt>끝낸 학습</dt><dd>하나에 간식 {LESSON_SNACKS}개</dd></div><div><dt>퀴즈 정답</dt><dd>하나에 간식 1개</dd></div><div><dt>오락실</dt><dd>잘할수록 많이</dd></div><div><dt>지금까지 먹은 간식</dt><dd>{p.fed}개</dd></div></dl>
  </>} tip={<><h3 className="dexhead">표정 도감 {p.faces.length} / {DEX.length}</h3><p>배운 표정을 누르면 스피키가 그 표정으로 마을을 돌아다녀요.</p><ul className="dex">{DEX.map(([f, name, line]) => { const have = p.faces.includes(f); return <li key={f}><button type="button" disabled={!have} aria-pressed={pet === f} onClick={() => { choosePet(f); setMood(null); setSay(line); }}><img src={faceUrl(f)} alt="" loading="lazy" width={92} height={97} /><b>{have ? name : '아직 몰라요'}</b></button></li>; })}</ul></>}>
    <div ref={room} className="stage room" onPointerMove={stroke}>
      <svg viewBox="0 0 600 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#f6dfd4" d="M0 0h600v400H0z" /><path fill="none" stroke="#f0cfc2" strokeWidth="16" d="M40 0v400M140 0v400M240 0v400M340 0v400M440 0v400M540 0v400" /><path fill="#c9a889" d="M0 400h600v160H0z" /><path stroke="#b08e70" strokeWidth="3" d="M0 440h600M0 490h600M120 400v40M380 440v50M220 490v70M500 490v70" /><g stroke="#3b2a3c" strokeWidth="4"><path fill="#b9dcef" d="M380 70h150v140H380z" /><path d="M455 70v140M380 140h150" /><path fill="#ff9f9f" d="M366 56h40q6 90-26 164h-14zM544 56h-40q-6 90 26 164h14z" /><path fill="#a9cbb4" d="M50 170h130v14H50z" /><path fill="#f0c987" d="M66 116h22v54H66z" /><path fill="#b9cdea" d="M92 128h20v42H92z" /><path fill="#cdb9e4" d="M116 108h24v62h-24z" /><ellipse cx="300" cy="490" rx="230" ry="46" fill="#cfe3d4" /></g></svg>
      <img ref={body} className="big" src={faceUrl(mood ?? pet)} alt={`지금 표정: ${DEX.find(d => d[0] === pet)![1]}`} draggable={false} />
      {bites.map(b => <i key={b.id} style={{ left: `${b.x}%` }} aria-hidden="true" onAnimationEnd={() => setBites(l => l.filter(x => x.id !== b.id))} />)}
    </div>
  </Shell>;
}
