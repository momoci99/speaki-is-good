import { VOICES, voiceUrl } from './assets.ts';

interface Clip { buf: AudioBuffer; from: number; len: number }
let ac: AudioContext | null = null;
let master: GainNode;
let clip: Clip | null = null;
let wanted = VOICES[0].id;
let volume = 0.5;
let last = 0;

interface Voice { src: AudioBufferSourceNode; env: GainNode }
const MAX_VOICES = 4;
const FADE = 0.12;
const voices: Voice[] = []; // 지금 울리는 음성, 오래된 것부터

// 브라우저 정책상 클릭 같은 조작 안에서 처음 불러야 소리가 난다.
export function unlock() {
  if (!ac) {
    ac = new AudioContext();
    master = ac.createGain();
    master.gain.value = volume;
    // 음성이 겹쳐도 소리가 찢어지지 않게 누른다
    master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
    if (wanted) void loadVoice(wanted);
  }
  void ac.resume();
}

export function setVolume(v: number) {
  volume = v;
  if (ac) master.gain.value = v;
}

export const getSound = () => ({ voice: wanted, volume });

export async function loadVoice(id: string) {
  wanted = id;
  if (!ac) return;
  try {
    const buf = await ac.decodeAudioData(await (await fetch(voiceUrl(id))).arrayBuffer());
    if (wanted === id) clip = trim(buf);
  } catch {
    if (wanted === id) clip = null; // 음성이 없으면 삑삑음으로 대신한다
  }
}

function trim(buf: AudioBuffer): Clip {
  const d = buf.getChannelData(0);
  let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < 0.02) a++;
  while (b > a && Math.abs(d[b]) < 0.02) b--;
  return a >= b ? { buf, from: 0, len: buf.duration } : { buf, from: a / buf.sampleRate, len: (b - a) / buf.sampleRate };
}

/** 조각 하나의 소리. where 는 0~1 사이의 위치. 다음 소리와 겹치도록 소리 간격의 2.2배만큼 울리고, 끝은 서서히 줄인다. */
export function blip(where: number) {
  if (!ac || volume === 0 || ac.currentTime - last < 0.045) return;
  const t = ac.currentTime;
  const ring = Math.min(0.75, Math.max(0.12, (t - last) * 2.2));
  const dur = clip ? Math.min(ring, clip.len * 0.6) : ring;
  last = t;
  const env = ac.createGain();
  env.gain.setValueAtTime(0, t);
  env.gain.linearRampToValueAtTime(clip ? 0.6 : 0.15, t + 0.008);
  env.gain.setValueAtTime(clip ? 0.6 : 0.15, t + dur * 0.5);
  env.gain.linearRampToValueAtTime(0, t + dur);
  env.connect(master);
  if (clip) {
    const s = ac.createBufferSource();
    s.buffer = clip.buf;
    s.connect(env);
    s.start(t, clip.from + Math.max(0, clip.len - dur) * where, dur);
  } else {
    const s = ac.createOscillator();
    s.type = 'triangle';
    s.frequency.value = 220 + 900 * where;
    s.connect(env);
    s.start(t);
    s.stop(t + dur);
  }
}

function fade(v: Voice) {
  const t = ac!.currentTime;
  v.env.gain.setValueAtTime(1, t);
  v.env.gain.linearRampToValueAtTime(0, t + FADE);
  v.src.stop(t + FADE);
}

/** 울리는 음성을 모두 부드럽게 멈춘다. 페이지를 떠나거나 되감을 때만 쓴다. */
export function hush() {
  voices.splice(0).forEach(fade);
}

/** 온전한 음성을 한 번 재생하고 길이(초)를 돌려준다. 앞서 울리던 음성은 끊지 않고 겹친다. */
export function cry() {
  if (!ac || !clip) return 0.9;
  if (voices.length >= MAX_VOICES) fade(voices.shift()!);
  const v: Voice = { src: ac.createBufferSource(), env: ac.createGain() };
  v.src.buffer = clip.buf;
  v.src.connect(v.env).connect(master);
  v.src.onended = () => { const i = voices.indexOf(v); if (i >= 0) voices.splice(i, 1); v.env.disconnect(); };
  v.src.start(0, clip.from, clip.len);
  voices.push(v);
  return clip.len;
}
