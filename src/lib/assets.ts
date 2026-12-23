export const FACES = [
  'teary', 'laugh', 'plead', 'proud', 'content', 'happy', 'annoyed', 'shout', 'sob', 'sobjoy', 'evil', 'cold', 'ouch',
  'worry', 'calm', 'dread', 'shock', 'blank', 'drool', 'delight', 'moved', 'dumb', 'sigh', 'stunned', 'shake', 'squeeze',
] as const;
export type Face = (typeof FACES)[number];
export const faceUrl = (f: Face) => `./assets/speaki/${f}.webp`;

export const VOICES = [
  { id: 'aauh', name: '흐엥' },
  { id: 'sepikip', name: '스피킵' },
  { id: 'maseyo', name: '마세요' },
  { id: 'speaki-yapping-2', name: '재잘재잘' },
  { id: 'spiki-yol-simi-het-nun-de', name: '열심히 했는데' },
];
export const voiceUrl = (id: string) => `./assets/voice/${id}.mp3`;

const cache = new Map<Face, Promise<HTMLImageElement>>();
export function loadFace(f: Face) {
  let p = cache.get(f);
  if (!p) {
    p = new Promise((ok, no) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => { cache.delete(f); no(new Error(`그림을 불러오지 못했습니다: ${f}`)); }; // 다음에 다시 받아본다
      im.src = faceUrl(f);
    });
    cache.set(f, p);
  }
  return p;
}
