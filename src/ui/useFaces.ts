import { useEffect, useState } from 'react';
import { loadFace, type Face } from '../lib/assets.ts';

/** 표정 그림들을 불러온다. 아직이면 빈 값 */
export function useFaces(...faces: Face[]) {
  const [imgs, set] = useState<Partial<Record<Face, HTMLImageElement>>>({});
  const key = faces.join();
  useEffect(() => {
    let live = true;
    for (const f of key.split(',') as Face[]) void loadFace(f).then(i => live && set(s => ({ ...s, [f]: i }))).catch(e => console.warn(e));
    return () => { live = false; };
  }, [key]);
  return imgs;
}
