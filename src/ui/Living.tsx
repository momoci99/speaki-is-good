import { useEffect, useRef, useState } from 'react';
import { faceUrl, type Face } from '../lib/assets.ts';
import { cry, unlock } from '../lib/audio.ts';

/** 살아 있는 스피키: 마우스 쪽을 보고, 누르면 찌그러지고, 오래 두면 존다. */
export function Living({ face, size = 118, onPoke }: { face: Face; size?: number; onPoke?: () => void }) {
  const ref = useRef<HTMLButtonElement>(null), [ouch, setOuch] = useState(0), [asleep, setAsleep] = useState(false);
  useEffect(() => {
    let timer = 0;
    const wake = () => { setAsleep(false); clearTimeout(timer); timer = window.setTimeout(() => setAsleep(true), 45000); };
    const look = (e: globalThis.PointerEvent) => {
      wake();
      const el = ref.current;
      if (!el || e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.x - r.width / 2) / 500)), y = Math.max(-1, Math.min(1, (e.clientY - r.y - r.height / 2) / 400));
      el.style.setProperty('--x', x.toFixed(3)); el.style.setProperty('--y', y.toFixed(3));
    };
    wake();
    addEventListener('pointermove', look, { passive: true }); addEventListener('keydown', wake);
    return () => { clearTimeout(timer); removeEventListener('pointermove', look); removeEventListener('keydown', wake); };
  }, []);
  useEffect(() => { if (!ouch) return; const t = setTimeout(() => setOuch(0), 900); return () => clearTimeout(t); }, [ouch]);
  const poke = () => { unlock(); cry(); setAsleep(false); setOuch(n => n + 1); onPoke?.(); };
  return <button ref={ref} type="button" className={`living${asleep && !ouch ? ' nap' : ''}`} style={{ width: size }} aria-label="스피키 볼 누르기" onClick={poke}>
    <img key={ouch} className={ouch ? 'boop' : ''} src={faceUrl(ouch ? (ouch > 2 ? 'shout' : 'ouch') : asleep ? 'sigh' : face)} alt="" width={size} height={size * 1.06} />
    {asleep && !ouch && <span aria-hidden="true">쿨쿨</span>}
  </button>;
}
