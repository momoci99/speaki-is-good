import { useEffect, useRef, type CSSProperties } from 'react';

/** 크기가 바뀌거나 내용이 바뀔 때 다시 그리는 캔버스 */
export function Canvas({ draw, label, style }: { draw: (cv: HTMLCanvasElement) => void; label?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(draw);
  useEffect(() => { latest.current = draw; if (ref.current) draw(ref.current); });
  useEffect(() => {
    const cv = ref.current!;
    const ro = new ResizeObserver(() => latest.current(cv));
    ro.observe(cv);
    return () => ro.disconnect();
  }, []);
  return <canvas ref={ref} style={style} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })} />;
}
