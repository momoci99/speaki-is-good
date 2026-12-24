// 음성은 git에 없다. Vercel이 빌드할 때 지금 공개된 사이트에서 그대로 받아온다.
// 하나라도 못 받으면 실패시켜서, 음성이 빠진 버전 대신 이전 배포가 남게 한다.
// 음성을 새로 넣거나 바꿀 때는 이 컴퓨터에서 npm run deploy로 먼저 올린다.
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { VOICES, voiceUrl } from '../src/lib/assets.ts';

const SITE = 'https://speaki-is-good.vercel.app/';
const DIR = new URL('../public/assets/voice/', import.meta.url);
await mkdir(DIR, { recursive: true });
await Promise.all(VOICES.filter(v => v.id).map(async v => {
  const url = new URL(voiceUrl(v.id), SITE), file = new URL(url.pathname.split('/').pop(), DIR);
  if (existsSync(file)) return;
  const r = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!r.ok || !r.headers.get('content-type')?.startsWith('audio/')) throw new Error(`음성을 못 받았어요: ${url.pathname} (${r.status})`);
  await writeFile(file, Buffer.from(await r.arrayBuffer()));
  console.log('받음', url.pathname);
}));
