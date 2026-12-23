// 대량 조각용 정렬. 기록을 남기지 않고, 조금씩 진행하며 배열을 직접 바꾼다.
// 재귀 제너레이터는 깊어질수록 느려서 병합은 아래에서 위로, 퀵은 직접 만든 스택으로 돈다.
type Run = Generator<void, void, void>;
type A = Uint32Array;
const swap = (a: A, i: number, j: number) => { const t = a[i]; a[i] = a[j]; a[j] = t; };

export interface Bulk { run: (a: A) => Run; slow?: boolean; work: (n: number) => number }

const square = (k: number) => (n: number) => k * n * n;
const nlog = (k: number) => (n: number) => k * n * Math.log2(n);

/** yield 한 번이 비교나 이동 하나쯤. work 는 전체 yield 수의 어림값이다. */
export const BULK: Record<string, Bulk> = {
  bubble: { slow: true, work: square(0.5), *run(a) {
    for (let end = a.length - 1; end > 0; end--) {
      let moved = false;
      for (let j = 0; j < end; j++) { if (a[j] > a[j + 1]) { swap(a, j, j + 1); moved = true; } yield; }
      if (!moved) return;
    }
  } },
  selection: { slow: true, work: square(0.5), *run(a) {
    for (let i = 0; i < a.length - 1; i++) {
      let m = i;
      for (let j = i + 1; j < a.length; j++) { if (a[j] < a[m]) m = j; yield; }
      swap(a, i, m);
    }
  } },
  insertion: { slow: true, work: square(0.25), *run(a) {
    for (let i = 1; i < a.length; i++) for (let j = i; j > 0 && a[j - 1] > a[j]; j--) { swap(a, j - 1, j); yield; }
  } },
  cocktail: { slow: true, work: square(0.35), *run(a) {
    let lo = 0, hi = a.length - 1, moved = true;
    while (moved && lo < hi) {
      moved = false;
      for (let j = lo; j < hi; j++) { if (a[j] > a[j + 1]) { swap(a, j, j + 1); moved = true; } yield; }
      hi--;
      for (let j = hi; j > lo; j--) { if (a[j - 1] > a[j]) { swap(a, j - 1, j); moved = true; } yield; }
      lo++;
    }
  } },
  shell: { work: nlog(2.4), *run(a) {
    // 2의 거듭제곱 간격은 조각이 많을 때 느려서, 실험으로 알려진 치우라 간격을 쓴다.
    const gaps = [1, 4, 10, 23, 57, 132, 301, 701];
    while (gaps.at(-1)! * 2.25 < a.length) gaps.push(Math.floor(gaps.at(-1)! * 2.25));
    for (const g of gaps.reverse())
      for (let i = g; i < a.length; i++) {
        const v = a[i];
        let j = i;
        for (; j >= g && a[j - g] > v; j -= g) { a[j] = a[j - g]; yield; }
        a[j] = v;
        yield;
      }
  } },
  merge: { work: nlog(1), *run(a) {
    const buf = new Uint32Array(a.length);
    for (let w = 1; w < a.length; w *= 2)
      for (let lo = 0; lo + w < a.length; lo += 2 * w) {
        const mid = lo + w, hi = Math.min(a.length, mid + w);
        buf.set(a.subarray(lo, mid), lo);
        let i = lo, j = mid;
        for (let k = lo; k < hi; k++) {
          if (i >= mid) { for (; k < hi; k++) yield; break; } // 오른쪽 나머지는 이미 제자리
          a[k] = j < hi && a[j] < buf[i] ? a[j++] : buf[i++];
          yield;
        }
      }
  } },
  quick: { work: nlog(1.3), *run(a) {
    const stack: [number, number][] = [[0, a.length - 1]];
    while (stack.length) {
      const [lo, hi] = stack.pop()!;
      if (lo >= hi) continue;
      swap(a, (lo + hi) >> 1, hi);
      const pivot = a[hi];
      let p = lo;
      for (let j = lo; j < hi; j++) { if (a[j] < pivot) swap(a, p++, j); yield; }
      swap(a, p, hi);
      stack.push([p + 1, hi], [lo, p - 1]);
    }
  } },
  heap: { work: nlog(1), *run(a) {
    let i = 0, size = a.length, start = a.length >> 1;
    while (size > 1) {
      if (start > 0) i = --start;
      else { swap(a, 0, --size); i = 0; }
      for (let c = 2 * i + 1; c < size; c = 2 * i + 1) {
        if (c + 1 < size && a[c + 1] > a[c]) c++;
        yield;
        if (a[i] >= a[c]) break;
        swap(a, i, c);
        i = c;
      }
    }
  } },
  radix: { work: n => 2 * n * Math.ceil(Math.log2(n) / 2), *run(a) {
    // 조각이 많으니 한 번에 두 비트씩, 상자 네 개에 나눠 담는다.
    const buf = new Uint32Array(a.length);
    for (let shift = 0; 2 ** shift < a.length; shift += 2) {
      const at = [0, 0, 0, 0, 0];
      for (let i = 0; i < a.length; i++) { at[((a[i] >> shift) & 3) + 1]++; yield; }
      for (let d = 1; d < 4; d++) at[d] += at[d - 1];
      buf.set(a);
      // 네 상자를 번갈아 채워, 화면 네 곳에서 동시에 그림이 바뀐다.
      for (let i = 0; i < buf.length; i++) { a[at[(buf[i] >> shift) & 3]++] = buf[i]; yield; }
    }
  } },
};

/** 자리 번호 → 화면 좌표. Z자 곡선이라 연속한 자리가 네모난 구역에 모인다. */
export function zOrder(side: number) {
  const out = new Uint32Array(side * side);
  const half = (v: number) => { let x = 0; for (let b = 0; b < 12; b++) x |= ((v >> (2 * b)) & 1) << b; return x; };
  for (let i = 0; i < out.length; i++) out[i] = half(i >> 1) * side + half(i);
  return out;
}

export function shuffled(n: number) {
  const a = Uint32Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) swap(a, i, Math.floor(Math.random() * (i + 1)));
  return a;
}

export class CpuSand {
  readonly side: number;
  readonly n: number;
  finished = false;
  private a: A;
  private gen: Run;
  private work: number;
  private debt = 0;
  private place: Uint32Array;
  private colors: Uint32Array;
  private frame: ImageData;
  private out: Uint32Array;
  private g: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement, side: number, big: ImageBitmap, bulk: Bulk) {
    this.side = side;
    canvas.width = canvas.height = side;
    this.n = side * side;
    this.g = canvas.getContext('2d')!;
    this.g.imageSmoothingQuality = 'high';
    this.g.drawImage(big, 0, 0, side, side);
    this.place = zOrder(side);
    const px = new Uint32Array(this.g.getImageData(0, 0, side, side).data.buffer);
    this.colors = this.place.map(p => px[p]);
    this.frame = this.g.createImageData(side, side);
    this.out = new Uint32Array(this.frame.data.buffer);
    this.a = shuffled(this.n);
    this.gen = bulk.run(this.a);
    this.work = bulk.work(this.n);
  }
  /** seconds 초에 끝나는 속도로 dt 초만큼 정렬한다. */
  advance(dt: number, seconds: number) {
    if (this.finished) return;
    this.debt += (this.work / seconds) * dt;
    // 느린 기기에서 화면이 멈추지 않도록 한 프레임에 쓰는 시간을 묶어 둔다.
    const limit = performance.now() + 14;
    while (this.debt >= 1) {
      for (let k = Math.min(20000, Math.floor(this.debt)); k > 0; k--, this.debt--)
        if (this.gen.next().done) { this.finished = true; this.debt = 0; return; }
      if (performance.now() > limit) { this.debt = 0; return; }
    }
  }
  draw() {
    const { a, out, place, colors } = this;
    for (let i = 0; i < a.length; i++) out[place[i]] = colors[a[i]];
    this.g.putImageData(this.frame, 0, 0);
  }
}
