// 정렬을 끝까지 돌리며 매 단계의 배열 상태를 기록한다. 덕분에 앞뒤로 자유롭게 오갈 수 있다.
export type Kind = 'info' | 'cmp' | 'swap' | 'set' | 'read';
export interface Step {
  a: Uint8Array;
  kind: Kind;
  at: number[];
  line: number;
  note: string;
  range: [number, number] | null; // 지금 다루는 구간 [lo, hi]
  pivot: number;
  cmps: number;
  moves: number;
  ask?: { q: string; yes: boolean };
}

export class Tracer {
  a: Uint8Array;
  steps: Step[] = [];
  range: [number, number] | null = null;
  pivot = -1;
  private cmps = 0;
  private moves = 0;

  constructor(input: ArrayLike<number>) {
    this.a = Uint8Array.from(input);
  }
  get n() { return this.a.length; }

  private push(kind: Kind, at: number[], line: number, note: string, ask?: Step['ask']) {
    this.steps.push({
      a: this.a.slice(), kind, at, line, note, ask,
      range: this.range, pivot: this.pivot, cmps: this.cmps, moves: this.moves,
    });
  }
  info(line: number, note: string) { this.push('info', [], line, note); }
  cmp(i: number, j: number, line: number, note: string, q?: string, yes = false) {
    this.cmps++;
    this.push('cmp', [i, j], line, note, q ? { q, yes } : undefined);
  }
  read(i: number, line: number, note: string, q?: string, yes = false) {
    this.push('read', [i], line, note, q ? { q, yes } : undefined);
  }
  swap(i: number, j: number, line: number, note: string) {
    [this.a[i], this.a[j]] = [this.a[j], this.a[i]];
    this.moves++;
    this.push('swap', [i, j], line, note);
  }
  set(i: number, v: number, line: number, note: string) {
    this.a[i] = v;
    this.moves++;
    this.push('set', [i], line, note);
  }
}
