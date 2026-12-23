import { FACES, loadFace, type Face } from '../assets.ts';
import type { Pictures } from './gpu.ts';

const TINY = 64;

/** 큰 스피키 한 장과, 표정 26종을 옆으로 이어 붙인 작은 스피키 띠를 만든다. */
export async function makePictures(face: Face = 'teary'): Promise<Pictures> {
  const [img, ...all] = await Promise.all([loadFace(face), ...FACES.map(loadFace)]);
  const S = 1024;
  const big = new OffscreenCanvas(S, S), g = big.getContext('2d')!;
  const bg = g.createLinearGradient(0, 0, S, S);
  bg.addColorStop(0, '#ffd9df');
  bg.addColorStop(0.5, '#eadcfa');
  bg.addColorStop(1, '#cfe6f6');
  g.fillStyle = bg;
  g.fillRect(0, 0, S, S);
  const k = (S * 0.95) / img.height;
  g.drawImage(img, (S - img.width * k) / 2, S * 0.025, img.width * k, S * 0.95);

  const small = new OffscreenCanvas(TINY * all.length, TINY), t = small.getContext('2d')!;
  t.imageSmoothingQuality = 'high';
  t.fillStyle = '#fff';
  t.fillRect(0, 0, small.width, TINY);
  all.forEach((f, i) => t.drawImage(f, i * TINY + 2, 1, TINY - 4, TINY - 2));
  return { big: await createImageBitmap(big), small: await createImageBitmap(small), faces: all.length };
}
