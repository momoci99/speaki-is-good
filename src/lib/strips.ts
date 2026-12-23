import type { Step } from './trace.ts';

const INK = '#3b2a3c';
export interface Look {
  t?: number;        // 교환 애니메이션 진행도 0~1
  labels?: boolean;
  sweep?: number;    // 완료 빛 0~1
  marks?: boolean;
}

/** 스피키를 세로로 썰어 step 의 순서대로 그린다. */
export function drawStrips(cv: HTMLCanvasElement, img: HTMLImageElement, step: Pick<Step, 'a'> & Partial<Step>, look: Look = {}) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const g = cv.getContext('2d')!;
  const { a, at = [], range = null, pivot = -1, kind = 'info' } = step;
  const n = a.length, t = look.t ?? 1, marks = look.marks ?? true;
  const bar = look.labels ? 30 * dpr : 0;
  const h = H - bar;
  const pad = 0.03; // 그림 둘레 여백
  const k = Math.min(W * (1 - pad) / img.width, h * (1 - pad) / img.height);
  const iw = img.width * k, ih = img.height * k, ix = (W - iw) / 2, iy = (h - ih) / 2;
  const x = (i: number) => Math.round(i * W / n);
  g.clearRect(0, 0, W, H);

  // w 는 놓일 칸의 너비. 원래 조각과 1픽셀 다를 수 있어 칸에 맞춰 그려야 틈이 안 생긴다.
  const strip = (v: number, left: number, w: number, lift: number, hot: string | null) => {
    const own = x(v + 1) - x(v), fit = own ? w / own : 1;
    // 그림이 없는 끝 조각도 구별되도록 번호에 따라 바탕색이 달라진다.
    g.fillStyle = `hsl(${350 - 130 * (v / Math.max(1, n - 1))} 62% 91%)`;
    g.fillRect(left, lift, w, h);
    const sx = (x(v) - ix) / k, sw = own / k;
    const cx = Math.max(0, sx), cw = Math.min(img.width, sx + sw) - cx;
    if (cw > 0) g.drawImage(img, cx, 0, cw, img.height, left + (cx - sx) * k * fit, iy + lift, cw * k * fit, ih);
    if (hot) {
      g.fillStyle = hot;
      g.globalAlpha = 0.28;
      g.fillRect(left, lift, w, h);
      g.globalAlpha = 1;
      g.fillRect(left, lift, w, 5 * dpr);
      g.fillRect(left, lift + h - 5 * dpr, w, 5 * dpr);
    }
    if (look.labels) {
      g.fillStyle = hot ?? '#f8fbf5';
      g.fillRect(left, h + lift, w, bar);
      g.fillStyle = hot ? '#fff' : INK;
      g.font = `${Math.min(17 * dpr, w * 0.6)}px Jua, sans-serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(v + 1), left + w / 2, h + lift + bar / 2 + dpr);
    }
  };

  const hot = (i: number) => {
    if (!marks) return null;
    if (at.includes(i)) return kind === 'swap' || kind === 'set' ? '#b83f52' : '#3f6fae';
    return i === pivot ? '#b8701f' : null;
  };
  const moving = kind === 'swap' && t < 1 && at[0] !== at[1];
  for (let i = 0; i < n; i++) if (!(moving && at.includes(i))) strip(a[i], x(i), x(i + 1) - x(i), 0, hot(i));

  // 아주 약한 구분선. 조각이 좁아질수록 옅어지고, 정상화가 끝나면 사라진다.
  const faint = Math.min(1, Math.max(0, W / n / dpr - 4) / 16);
  if (faint > 0 && look.sweep === undefined)
    for (let i = 1; i < n; i++) {
      g.fillStyle = `rgba(59,42,60,${0.13 * faint})`;
      g.fillRect(x(i), 0, dpr, H);
      g.fillStyle = `rgba(255,255,255,${0.16 * faint})`;
      g.fillRect(x(i) - dpr, 0, dpr, H);
    }
  if (marks && range) {
    g.fillStyle = 'rgba(59,42,60,.34)';
    g.fillRect(0, 0, x(range[0]), H);
    g.fillRect(x(range[1] + 1), 0, W, H);
  }
  if (moving) {
    const e = t * t * (3 - 2 * t);
    const [i, j] = at;
    for (const p of [i, j]) { g.fillStyle = '#a9cbb4'; g.fillRect(x(p), 0, x(p + 1) - x(p), H); }
    const lift = Math.sin(Math.PI * e) * 14 * dpr;
    strip(a[i], x(j) + (x(i) - x(j)) * e, x(i + 1) - x(i), lift, hot(i));
    strip(a[j], x(i) + (x(j) - x(i)) * e, x(j + 1) - x(j), -lift, hot(j));
  }
  if (look.sweep !== undefined && look.sweep < 1.6) {
    g.fillStyle = `rgba(255,255,255,${0.55 * Math.min(1, 1.6 - look.sweep)})`;
    const p = Math.min(1, look.sweep) * W;
    g.fillRect(Math.max(0, p - W * 0.35), 0, Math.min(p, W * 0.35), H);
  }
}
