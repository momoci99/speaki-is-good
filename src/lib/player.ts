import { useEffect, useState, useSyncExternalStore } from 'react';
import { cry, hush, unlock } from './audio.ts';
import { markQuiz } from './progress.ts';

/** 모든 전시관의 알고리즘은 이 단계들의 목록으로 기록된다. */
export interface BaseStep {
  kind: string;
  line: number;
  note: string;
  ask?: { q: string; yes: boolean };
}

/** 기록된 단계를 재생하고, 앞뒤로 옮기고, 중간에 퀴즈를 낸다. */
export class Player<S extends BaseStep> {
  steps: S[];
  happy: boolean;     // 끝까지 가면 성공인지 (보고 정렬처럼 실패로 끝나기도 한다)
  idx = 0;
  playing = false;
  speed = 1.6;        // 초당 2^speed 단계
  quizOn = true;
  verdict: boolean | null = null;
  anim = 1;           // 이번 단계의 움직임 진행도 0~1
  sweep = -1;         // 완료 빛 진행도. 음수면 없음
  paint: (() => void) | null = null;
  onStep: ((s: S) => void) | null = null;
  onFinish: (() => void) | null = null;

  private answered = new Set<number>();
  private quizAt = new Set<number>();
  private acc = 0;
  private sweepLen = 1;
  private version = 0;
  private listeners = new Set<() => void>();

  constructor(steps: S[], happy = true) {
    this.steps = steps;
    this.happy = happy;
    this.pickQuiz();
  }

  subscribe = (f: () => void) => { this.listeners.add(f); return () => { this.listeners.delete(f); }; };
  snapshot = () => this.version;
  private emit() { this.version++; this.listeners.forEach(f => f()); }

  get step() { return this.steps[this.idx]; }
  get last() { return this.steps.length - 1; }
  get ended() { return this.idx >= this.last; }
  get asking() { return this.quizOn && this.quizAt.has(this.idx) && !this.answered.has(this.idx); }

  // 퀴즈는 전체에서 8번쯤, 예/아니오가 되도록 번갈아 나오게 고른다.
  private pickQuiz() {
    this.quizAt.clear();
    const gap = Math.max(4, Math.floor(this.steps.length / 8));
    let next = 3, want = true;
    this.steps.forEach((s, i) => {
      if (!s.ask || i < next || (s.ask.yes !== want && i < next + gap / 2)) return;
      this.quizAt.add(i);
      want = !s.ask.yes;
      next = i + gap;
    });
  }

  load(steps: S[], happy = true) {
    hush();
    this.steps = steps;
    this.happy = happy;
    this.pickQuiz();
    this.rewind();
  }
  rewind() {
    Object.assign(this, { idx: 0, acc: 0, anim: 1, sweep: -1, verdict: null, playing: false });
    this.answered.clear();
    this.emit();
  }

  tick(dt: number) {
    const rate = 2 ** this.speed;
    this.anim = Math.min(1, this.anim + dt / Math.min(0.4, 0.7 / rate));
    if (this.playing && !this.asking) {
      this.acc += dt * rate;
      while (this.acc >= 1 && this.playing) {
        this.acc--;
        this.move(1);
        if (this.asking) this.acc = 0;
      }
    }
    if (this.sweep >= 0) this.sweep += dt / this.sweepLen;
    this.paint?.();
  }

  private move(d: 1 | -1) {
    const to = Math.max(0, Math.min(this.last, this.idx + d));
    if (to === this.idx) this.playing = false;
    else {
      this.verdict = null;
      this.idx = to;
      this.sweep = -1;
      this.anim = d === 1 ? 0 : 1;
      if (d === 1) this.onStep?.(this.step);
      if (to === this.last) {
        this.playing = false;
        if (d === 1 && this.happy) {
          this.onFinish?.();
          this.sweepLen = Math.max(0.7, cry());
          this.sweep = 0;
        }
      }
    }
    this.emit();
  }
  forward = () => { unlock(); this.playing = false; if (this.asking) this.emit(); else this.move(1); };
  back = () => { hush(); this.playing = false; this.move(-1); };
  toggle = () => {
    unlock();
    const again = this.ended;
    if (again) { hush(); this.rewind(); }
    this.playing = again || !this.playing;
    this.emit();
  };
  seek(i: number) {
    hush();
    Object.assign(this, { idx: i, playing: false, verdict: null, sweep: -1, anim: 1, acc: 0 });
    this.emit();
  }
  answer(yes: boolean) {
    unlock();
    this.verdict = yes === this.step.ask!.yes;
    this.answered.add(this.idx);
    markQuiz(this.verdict);
    if (!this.verdict) cry();
    this.acc = this.playing ? -(2 ** this.speed) * 1.4 : 0; // 정답을 읽을 시간을 준다
    this.emit();
  }
  setSpeed(v: number) { this.speed = v; this.emit(); }
  setQuiz(on: boolean) { this.quizOn = on; this.emit(); }
}

export function usePlayer<S extends BaseStep>(first: () => { steps: S[]; happy?: boolean }) {
  const [player] = useState(() => { const f = first(); return new Player<S>(f.steps, f.happy); });
  useSyncExternalStore(player.subscribe, player.snapshot);
  useEffect(() => {
    let prev = performance.now();
    let raf = requestAnimationFrame(function loop(now) {
      player.tick(Math.min(0.1, Math.max(0, now - prev) / 1000));
      prev = now;
      raf = requestAnimationFrame(loop);
    });
    return () => { cancelAnimationFrame(raf); hush(); };
  }, [player]);
  return player;
}

export const calmMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
