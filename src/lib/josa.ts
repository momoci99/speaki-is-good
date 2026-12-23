// 값 뒤에 붙는 조사를 받침에 맞게 고친다. 해설을 기록하는 곳에서 한 번에 적용하니, 문장을 쓸 때는 어느 쪽을 써도 된다.
const PAIRS: [string, string][] = [['을', '를'], ['이', '가'], ['은', '는'], ['과', '와'], ['으로', '로'], ['이에요', '예요'], ['이니', '니']]; // [받침 있음, 없음]
const DIGIT_TAIL = [21, 8, 0, 16, 0, 0, 1, 8, 8, 0]; // 영 일 이 삼 사 오 육 칠 팔 구의 받침 번호 (0은 없음, 8은 ㄹ)

const tail = (c: string) => (/\d/.test(c) ? DIGIT_TAIL[+c] : (c.charCodeAt(0) - 0xac00) % 28);
export function josa(word: string, particle: string) {
  const pair = PAIRS.find(p => p.includes(particle));
  if (!pair) return word + particle;
  const t = tail(word.at(-1)!);
  return word + pair[t && !(t === 8 && particle.endsWith('로')) ? 0 : 1];
}

const TAILS = '(으로|로|이에요|예요|이니|을|를|이|가|은|는|과|와)(?![가-힣])';
const NUMBER = new RegExp(`(\\d)(\\([^)]*\\))?${TAILS}`, 'g'), QUOTED = new RegExp(`([가-힣\\d])"${TAILS}`, 'g');
/** 숫자 뒤, 그리고 따옴표로 묶인 말 뒤의 조사를 바로잡는다. */
export const polish = (s: string) => s
  .replace(NUMBER, (_, d: string, aside: string | undefined, p: string) => d + (aside ?? '') + josa(d, p).slice(1))
  .replace(QUOTED, (_, c: string, p: string) => `${c}"${josa(c, p).slice(1)}`);
export const polishAsk = <A extends { q: string } | undefined>(ask: A): A => (ask ? { ...ask, q: polish(ask.q) } : ask);
