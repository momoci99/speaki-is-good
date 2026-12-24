import type { ReactNode } from 'react';
// 마을 건물 그림. 바닥 가운데가 (0, 0)이고 너비는 150쯤이다.
const Door = ({ x = 0, w = 30, h = 44, c = '#8a5a44' }) => <><path fill={c} d={`M${x - w / 2} 0v${-h + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V0z`} /><circle cx={x + w / 2 - 7} cy={-h / 2 + 4} r="2" fill="#3b2a3c" stroke="none" /></>;
const Win = ({ x, y, s = 20 }: { x: number; y: number; s?: number }) => <><rect className="lit" x={x - s / 2} y={y - s / 2} width={s} height={s} rx="4" /><path d={`M${x} ${y - s / 2}v${s}M${x - s / 2} ${y}h${s}`} strokeWidth="2.5" /></>;
const ART: Record<string, ReactNode> = {
  // 썰려서 어긋난 집
  sort: <>{[0, 1, 2, 3, 4].map(i => { const x = -65 + i * 26, up = [0, -12, 6, -8, 3][i], roof = [36, 14, 0, 14, 36][i], r2 = [14, 2, 14, 36, 58][i]; return <g key={i} transform={`translate(0 ${up})`}><path fill={['#ff9f9f', '#ffc4c4'][i % 2]} d={`M${x} ${up > 0 ? -up : 0}V-70h26V${up > 0 ? -up : 0}z`} /><path fill={['#b83f52', '#cf5c6d'][i % 2]} d={`M${x} -70V${-128 + Math.min(roof, 58)}L${x + 26} ${-128 + Math.min(r2, 58)}V-70z`} /></g>; })}<Door /><Win x={-39} y={-42} /><Win x={39} y={-42} /></>,
  // 이불 언덕
  search: <><path fill="#c9a889" d="M-76 0v-74h14v74zM62 0v-52h14v52z" /><path fill="#7f9fd0" d="M-62 0v-52q20-48 62-46t62 46v52z" /><path fill="none" stroke="#dbe6f7" strokeWidth="7" d="M-60-34q60 24 120 0M-62-8q62 22 124 0" /><ellipse cx="-36" cy="-70" rx="25" ry="15" fill="#fff" /><path fill="#55405a" d="M-14-88q-4-32 26-30 22 4 16 34z" /><Door x={18} w={26} h={36} c="#3f6fae" /></>,
  // 쌓은 상자 탑
  data: <><rect x="-60" y="-52" width="58" height="52" rx="4" fill="#f0a35e" /><rect x="2" y="-52" width="58" height="52" rx="4" fill="#ffe08a" /><rect x="-32" y="-104" width="62" height="52" rx="4" fill="#f0c987" /><rect x="-20" y="-144" width="42" height="40" rx="4" fill="#ff9f9f" /><Door x={-31} w={26} h={36} /><Win x={31} y={-28} /><Win x={0} y={-78} /><path d="M1-144v-18" /><path fill="#b83f52" d="M1-164h26l-8 8 8 8H1z" /></>,
  // 산울타리 미로와 표지판
  graph: <><path fill="#7fae6d" d="M-76 0v-46q0-14 14-14H62q14 0 14 14V0H52v-34h-30V0H-4v-34h-46V0z" /><path fill="none" stroke="#5d8c4f" strokeWidth="6" d="M-64-48H64" /><path stroke="#3b2a3c" strokeWidth="5" d="m-34-92 34-38 38 34M-34-92l72-4" /><circle cx="-34" cy="-92" r="15" fill="#ffe08a" /><circle cx="0" cy="-130" r="15" fill="#ff9f9f" /><circle cx="38" cy="-96" r="15" fill="#b9cdea" /></>,
  // 집 속의 집 속의 집
  recursion: <>{[1, 0.62, 0.37, 0.2].map((s, i) => <g key={i} transform={`scale(${s})`}><path fill={['#a58fc9', '#cdb9e4', '#a58fc9', '#ffe08a'][i]} d="M-66 0v-74H66V0z" /><path fill={['#55405a', '#7d6485', '#55405a', '#b83f52'][i]} d="M-80-72 0-140l80 68z" /></g>)}</>,
  // 커다란 배낭
  optimize: <><path fill="none" strokeWidth="9" d="M-24-116q0-26 24-26t24 26" /><rect x="-58" y="-120" width="116" height="120" rx="32" fill="#eeb83f" /><path fill="#d99a2b" d="M-58-84q0-36 34-36h48q34 0 34 36v12q-58 26-116 0z" /><rect x="-70" y="-52" width="18" height="44" rx="8" fill="#d99a2b" /><rect x="52" y="-52" width="18" height="44" rx="8" fill="#d99a2b" /><rect x="-10" y="-76" width="20" height="24" rx="5" fill="#fff6e4" /><Door w={34} h={42} /></>,
  // 말풍선 집
  string: <><path fill="#f3a7ae" d="M-58 0v-50H58V0z" /><path fill="#fffdf8" d="M-54-148H54q22 0 22 22v44q0 22-22 22H12L-6-42l-2-18h-46q-22 0-22-22v-44q0-22 22-22z" /><text x="0" y="-92" textAnchor="middle" fontSize="36" stroke="none" fill="#3b2a3c" fontFamily="Jua">흐엥!</text><Door x={26} /><Win x={-28} y={-24} /></>,
  // 생각하는 돔
  nn: <><path fill="#6fb3bf" d="M-66 0v-46a66 66 0 0 1 132 0V0z" /><path strokeWidth="3" d="M-36-34 0-64l36 30M-36-34 0-86l36 52M-36-64l36 0 36 0" /><g className="lit"><circle cx="-36" cy="-34" r="8" /><circle cx="-36" cy="-64" r="8" /><circle cx="0" cy="-64" r="8" /><circle cx="0" cy="-88" r="8" /><circle cx="36" cy="-34" r="8" /><circle cx="36" cy="-64" r="8" /></g><path d="M0-112v-22" /><circle cx="0" cy="-140" r="8" fill="#ff9f9f" /><Door w={28} h={34} c="#2f7583" /></>,
  // 시계탑
  math: <><path fill="#c4c194" d="M-32 0v-118h64V0z" /><path fill="#7a7a45" d="M-42-116 0-160l42 44z" /><circle cx="0" cy="-86" r="23" fill="#fffdf8" /><path d="M0-86v-14M0-86l10 6" /><path fill="#dedbb4" d="M-70 0v-52h38V0zM32 0v-52h38V0z" /><text x="-51" y="-18" textAnchor="middle" fontSize="28" stroke="none" fill="#3b2a3c">π</text><text x="51" y="-18" textAnchor="middle" fontSize="28" stroke="none" fill="#3b2a3c">÷</text><Door w={28} h={42} /></>,
  // 도형 텐트
  geometry: <><path fill="#58a593" d="M-74 0-22-104 30 0z" /><path fill="#8fd0bf" d="M-22-104 30 0H-6z" /><circle cx="46" cy="-34" r="34" fill="#ffe08a" /><rect x="22" y="-108" width="38" height="38" rx="3" fill="#ff9f9f" transform="rotate(16 41 -89)" /><path fill="#2d6a5c" d="m-40 0 14-44L-10 0z" /></>,
  // 체스 성
  ai: <><path fill="#8e7488" d="M-66 0v-96h16v12h14v-12h16v12h40v-12h16v12h14v-12h16V0z" /><path fill="#bfa6b7" d="M-26 0v-126h12v-14h10v10h8v-10h10v14h12V0z" /><Win x={0} y={-98} s={22} /><Win x={-46} y={-54} s={18} /><Win x={46} y={-54} s={18} /><Door w={32} h={46} c="#55405a" /><path d="M0-140v-24" /><path fill="#b83f52" d="M0-166h28l-10 9 10 9H0z" /></>,
  // 모래성
  sand: <><path fill="#e8c990" d="M-76 0q6-26 26-30v-44h30v26h40v-50h32v66q18 6 24 32z" /><path fill="#d3a860" d="m-56-72 21-34 21 34zM14-96l22-38 22 38z" /><g fill="#b88b45" stroke="none">{[[-40, -14], [-14, -26], [2, -10], [30, -44], [48, -16], [-34, -50], [38, -76], [14, -30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="2.6" />)}</g><Door x={2} w={24} h={30} c="#a27638" /></>,
  // 오락기
  play: <><path fill="#ef7a5f" d="M-52 0v-140q0-12 12-12h80q12 0 12 12V0z" /><path fill="#ffe08a" d="M-44-144h88v24h-88z" /><text x="0" y="-125" textAnchor="middle" fontSize="19" stroke="none" fill="#3b2a3c" fontFamily="Jua">오락실</text><rect className="lit" x="-38" y="-112" width="76" height="46" rx="6" /><path fill="#3b2a3c" stroke="none" d="M-22-96h12v14h-12zM6-100l18 9-18 9z" /><path fill="#b83f52" d="M-62-58H62l-8 22H-54z" /><path d="M-24-48v-16" /><circle cx="-24" cy="-66" r="7" fill="#b9cdea" /><circle cx="14" cy="-48" r="5" fill="#ffe08a" /><circle cx="32" cy="-48" r="5" fill="#a9d8b0" /><Door w={26} h={30} c="#8d2c3d" /></>,
  // 스피키 집: 두건 모양 지붕
  home: <><path fill="#fff6ee" d="M-56 0v-66H56V0z" /><path fill="#55405a" d="M-74-58q-4-86 74-92 40 2 44 30 26 10 30 62-34-26-74-26t-74 26z" /><path fill="#fffdf8" d="M-8-118h16v16H-8z" /><path stroke="#b83f52" strokeWidth="5" d="M0-115v10M-5-110H5" /><Door w={30} c="#ff9f9f" /><Win x={-36} y={-34} s={18} /><Win x={36} y={-34} s={18} /></>,
};
export const Building = ({ id }: { id: string }) => <g stroke="#3b2a3c" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" fill="none">{ART[id]}</g>;
