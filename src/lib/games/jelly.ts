// 말랑말랑한 스피키들의 물리. 가까운 칸끼리만 부딪힘을 확인한다.
export interface Jelly { x: number; y: number; vx: number; vy: number; r: number; turn: number; spin: number; press: number; soft: number; hurt: number; face: number }
export class World {
  w: number; h: number;
  all: Jelly[] = [];
  gravity = 1500;
  useGrid = true;
  checks = 0;                                     // 이번 화면에서 둘을 재본 횟수
  bumps = 0;
  onHit: ((power: number, j: Jelly) => void) | null = null;
  constructor(w: number, h: number) { this.w = w; this.h = h; }
  add(x: number, y: number, r: number, face = 0) {
    const j: Jelly = { x, y, vx: 0, vy: 0, r, turn: 0, spin: 0, press: 0, soft: 0, hurt: 0, face };
    this.all.push(j);
    return j;
  }
  /** 부딪힐지도 모르는 짝을 모두 찾는다. */
  pairs(): [Jelly, Jelly][] {
    const out: [Jelly, Jelly][] = [], { all } = this, test = (a: Jelly, b: Jelly) => { this.checks++; const dx = b.x - a.x, dy = b.y - a.y, d = a.r + b.r; if (dx * dx + dy * dy < d * d) out.push([a, b]); };
    if (!this.useGrid) { for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) test(all[i], all[k]); return out; }
    const size = Math.max(1, ...all.map(j => j.r * 2)), cols = Math.ceil(this.w / size) + 2, box = new Map<number, Jelly[]>();
    const key = (j: Jelly) => (Math.floor(j.y / size) + 1) * cols + Math.floor(j.x / size) + 1;
    for (const j of all) { const k = key(j); const l = box.get(k); if (l) l.push(j); else box.set(k, [j]); }
    for (const [k, l] of box) {
      for (let i = 0; i < l.length; i++) for (let m = i + 1; m < l.length; m++) test(l[i], l[m]);
      for (const d of [1, cols - 1, cols, cols + 1]) { const near = box.get(k + d); if (near) for (const a of l) for (const b of near) test(a, b); }
    }
    return out;
  }
  step(dt: number, held: Jelly | null = null) {
    this.checks = 0; this.bumps = 0;
    const n = 4, h = Math.min(dt, 1 / 30) / n;
    for (let k = 0; k < n; k++) this.sub(h, held);
  }
  private hit(j: Jelly, power: number) {
    if (power > 90) { j.press = Math.min(0.42, j.press + power / 2600); if (power > 420) { j.hurt = 0.7; this.onHit?.(power, j); } }
  }
  private sub(h: number, held: Jelly | null) {
    const { all, w } = this, top = this.h;
    const was = all.map(j => {
      if (j !== held) { j.vy += this.gravity * h; j.vx *= 1 - h * 0.25; j.vy *= 1 - h * 0.25; j.turn += j.spin * h; j.spin *= 1 - h * 1.2; }
      // 볼따구 용수철: 눌렸다가 말랑하게 돌아온다
      j.soft += (-j.press * 420 - j.soft * 11) * h; j.press += j.soft * h; j.hurt = Math.max(0, j.hurt - h);
      const p = { x: j.x, y: j.y, bx: 0, by: 0 };
      if (j !== held) { j.x += j.vx * h; j.y += j.vy * h; }
      return p;
    });
    const mass = (j: Jelly) => (j === held ? 0 : 1 / (j.r * j.r));
    const first = this.pairs().map(([a, b]) => { const d = Math.hypot(b.x - a.x, b.y - a.y) || 1, nx = (b.x - a.x) / d, ny = (b.y - a.y) / d; return { a, b, nx, ny, speed: (b.vx - a.vx) * nx + (b.vy - a.vy) * ny }; });
    this.bumps += first.length;
    // 겹친 만큼 자리를 밀어낸다
    for (let round = 0; round < 3; round++) {
      for (const { a, b } of first) {
        let dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
        if (d < 1e-6) { dx = 0.01; dy = -1; d = 1; }
        const over = a.r + b.r - d, m = mass(a) + mass(b);
        if (over <= 0 || !m) continue;
        const k = over / m / d;
        a.x -= dx * k * mass(a); a.y -= dy * k * mass(a); b.x += dx * k * mass(b); b.y += dy * k * mass(b);
      }
      all.forEach((j, i) => {
        const p = was[i];
        if (j.x < j.r) { j.x = j.r; if (j.vx < 0) p.bx = -j.vx; } else if (j.x > w - j.r) { j.x = w - j.r; if (j.vx > 0) p.bx = -j.vx; }
        if (j.y < j.r) { j.y = j.r; if (j.vy < 0) p.by = -j.vy; } else if (j.y > top - j.r) { j.y = top - j.r; if (j.vy > 0) p.by = -j.vy; }
      });
    }
    // 실제로 움직인 만큼을 새 빠르기로 삼는다. 쌓여 있어도 떨지 않는다.
    all.forEach((j, i) => {
      if (j === held) return;
      const p = was[i], vx = (j.x - p.x) / h, vy = (j.y - p.y) / h, fast = Math.max(1, Math.hypot(vx, vy) / 2600);
      j.vx = vx / fast; j.vy = vy / fast;
      if (p.bx) { this.hit(j, Math.abs(p.bx)); if (Math.abs(p.bx) > 140) j.vx = p.bx * 0.45; }
      if (p.by) { this.hit(j, Math.abs(p.by)); if (Math.abs(p.by) > 140) j.vy = p.by * 0.45; j.vx *= 1 - h * 1.6; j.spin += ((this.gravity > 0 ? j.vx : -j.vx) / j.r - j.spin) * 0.08; }
    });
    for (const { a, b, nx, ny, speed } of first) {
      const m = mass(a) + mass(b);
      if (!m) continue;
      if (speed < -150) {
        const push = Math.max(0, -speed * 0.35 - ((b.vx - a.vx) * nx + (b.vy - a.vy) * ny)) / m;
        a.vx -= nx * push * mass(a); a.vy -= ny * push * mass(a); b.vx += nx * push * mass(b); b.vy += ny * push * mass(b);
        this.hit(a, -speed); this.hit(b, -speed);
      }
      // 서로 비비면 느려지고 구른다
      const slide = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx, rub = (slide * 0.05) / m;
      a.vx += -ny * rub * mass(a); a.vy += nx * rub * mass(a); b.vx -= -ny * rub * mass(b); b.vy -= nx * rub * mass(b);
      a.spin += (slide * 0.02) / a.r; b.spin += (slide * 0.02) / b.r;
    }
  }
}
