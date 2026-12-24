import { calmMotion } from '../lib/player.ts';

const COLORS = ['#ff9f9f', '#ffe08a', '#a9d8b0', '#b9cdea', '#cdb9e4', '#f0c987'];
/** 간식과 하트를 팡 터뜨린다. el 을 주면 그 요소의 가운데서 나온다. */
export function burst(el?: Element | null, count = 70) {
  if (calmMotion()) return;
  const cv = document.createElement('canvas'), dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight, box = el?.getBoundingClientRect();
  cv.className = 'burst'; cv.width = W * dpr; cv.height = H * dpr;
  document.body.append(cv);
  const g = cv.getContext('2d')!, x0 = box ? box.x + box.width / 2 : W / 2, y0 = box ? Math.min(H * 0.8, box.y + box.height / 2) : H / 2;
  const bits = Array.from({ length: count }, () => { const a = Math.random() * Math.PI * 2, v = 250 + Math.random() * 650; return { x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 380, r: 6 + Math.random() * 8, t: Math.random() * 6, s: (Math.random() - 0.5) * 12, c: COLORS[Math.floor(Math.random() * 6)], k: Math.floor(Math.random() * 3) }; });
  let prev = performance.now(), life = 0;
  requestAnimationFrame(function loop(now) {
    const dt = Math.min(0.05, Math.max(0, now - prev) / 1000);
    prev = now; life += dt;
    if (life > 1.9) { cv.remove(); return; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalAlpha = Math.min(1, (1.9 - life) * 2);
    g.strokeStyle = '#3b2a3c'; g.lineWidth = 2;
    for (const b of bits) {
      b.vy += 1300 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.t += b.s * dt;
      g.save(); g.translate(b.x, b.y); g.rotate(b.t); g.fillStyle = b.c; g.beginPath();
      if (b.k === 0) g.arc(0, 0, b.r, 0, 7); // 사탕
      else if (b.k === 1) { g.moveTo(0, b.r); g.bezierCurveTo(-b.r * 1.9, -b.r * 0.4, -b.r * 0.7, -b.r * 1.5, 0, -b.r * 0.4); g.bezierCurveTo(b.r * 0.7, -b.r * 1.5, b.r * 1.9, -b.r * 0.4, 0, b.r); } // 하트
      else g.roundRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2, 4); // 젤리
      g.fill(); g.stroke(); g.restore();
    }
    requestAnimationFrame(loop);
  });
}
