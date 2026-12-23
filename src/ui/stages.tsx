import type { ComponentType } from 'react';
import { faceUrl, FACES, type Face } from '../lib/assets.ts';
import { BOARDS } from './boards.tsx';
import type { LineView, NetView } from '../lib/lessons-nn.ts';
import type { HanoiView, QueensView } from '../lib/recursion.ts';
import type { HeapView, QueueView, StackView, TreeView } from '../lib/structures.ts';
import type { CoinView, MatchView, TableView } from '../lib/tables.ts';

const Speaki = ({ face, ...rest }: { face: Face; className?: string; style?: React.CSSProperties }) => <img src={faceUrl(face)} alt="" {...rest} />;
const faceOf = (n: number): Face => FACES[(n * 7 + 3) % FACES.length];

function Stack({ v }: { v: StackView }) {
  return <div className="s-stack">
    <p className="tape">{[...v.text].map((c, i) => <span key={i} className={i === v.i ? 'on' : i < v.i ? 'past' : ''}>{c}</span>)}</p>
    <div className="pile">
      {v.stack.map((c, i) => <div key={i} style={{ bottom: `${i * 17}%`, zIndex: i }}><Speaki face={v.state === 'bad' ? 'sob' : i === v.stack.length - 1 ? 'happy' : 'ouch'} /><b>{c}</b></div>)}
      {!v.stack.length && <p className="empty">{v.state === 'ok' ? '모두 내려왔어요' : '아직 아무도 없어요'}</p>}
    </div>
  </div>;
}

function Queue({ v }: { v: QueueView }) {
  return <div className="s-queue">
    {v.slots.map((id, i) => {
      const a = (i / v.slots.length) * Math.PI * 2 - Math.PI / 2;
      return <div key={i} className={`seat${i === v.at ? ' at' : ''}`} style={{ left: `${50 + 35 * Math.cos(a)}%`, top: `${46 + 32 * Math.sin(a)}%` }}>
        {id !== null && <><Speaki face={i === v.head ? 'delight' : faceOf(id)} /><b>{id}번</b></>}
        <small>{i}{i === v.head ? ' 맨 앞' : ''}</small>
      </div>;
    })}
    <div className="mid">{v.out !== null ? <><Speaki face="laugh" /><b>{v.out}번, 간식 받음</b></> : <b>{v.size}마리 대기 중</b>}</div>
  </div>;
}

/** 노드 위치만 받아 스피키 얼굴 가계도를 그린다. */
function Family({ nodes, edges }: { nodes: { x: number; y: number; v: number; hot: boolean; face: Face }[]; edges: [number, number][] }) {
  return <svg className="s-tree" viewBox="0 0 600 570" role="img" aria-label="트리 모양">
    <defs><clipPath id="round"><circle r="27" /></clipPath></defs>
    {edges.map(([a, b]) => <line key={`${a}-${b}`} x1={nodes[a].x} y1={nodes[a].y} x2={nodes[b].x} y2={nodes[b].y} />)}
    {nodes.map((n, i) => <g key={i} className={n.hot ? 'hot' : ''} transform={`translate(${n.x} ${n.y})`}>
      <circle r="29" />
      <image href={faceUrl(n.face)} x="-52" y="-41" width="92" height="97" clipPath="url(#round)" />
      <rect x="-17" y="18" width="34" height="20" rx="10" /><text y="33">{n.v}</text>
    </g>)}
  </svg>;
}

function Tree({ v }: { v: TreeView }) {
  const pos = v.nodes.map(n => ({ x: 0, y: 0, v: n.v, hot: false, face: faceOf(n.v) }));
  let order = 0, deep = 0;
  const walk = (i: number, d: number) => {
    if (i < 0) return;
    walk(v.nodes[i].l, d + 1);
    pos[i].x = order++;
    pos[i].y = d;
    deep = Math.max(deep, d);
    walk(v.nodes[i].r, d + 1);
  };
  if (v.nodes.length) walk(0, 0);
  pos.forEach((p, i) => {
    p.x = 40 + (p.x + 0.5) * (520 / v.nodes.length);
    p.y = 50 + p.y * Math.min(100, 470 / Math.max(1, deep));
    p.hot = i === v.cur;
    if (p.hot) p.face = v.found ? 'laugh' : 'stunned';
  });
  return <Family nodes={pos} edges={v.nodes.flatMap((n, i) => [n.l, n.r].filter(c => c >= 0).map(c => [i, c] as [number, number]))} />;
}

function Heap({ v }: { v: HeapView }) {
  const cry = (x: number): Face => (x > 45 ? 'sob' : x > 30 ? 'teary' : x > 15 ? 'worry' : 'plead');
  const nodes = v.a.map((x, i) => {
    const d = Math.floor(Math.log2(i + 1));
    return { v: x, x: ((i + 1 - 2 ** d + 0.5) / 2 ** d) * 600, y: 55 + d * 118, hot: v.at.includes(i), face: cry(x) };
  });
  return <div className="s-heap"><Family nodes={nodes} edges={nodes.slice(1).map((_, i) => [i >> 1, i + 1])} />
    <p>달래준 순서: {v.out.length ? v.out.join(', ') : '아직 없음'}</p></div>;
}

function Hanoi({ v }: { v: HanoiView }) {
  return <div className="s-hanoi">
    <ol>{v.calls.map((c, i) => <li key={i} style={{ marginLeft: `${i * 1.1}em` }}>{c}</li>)}</ol>
    <div className="pegs">{v.pegs.map((peg, p) => <div key={p} className="peg">
      {peg.map((d, i) => <div key={d} className={`cushion c${d}${v.hot === d ? ' hot' : ''}`} style={{ width: `${32 + d * 13}%`, zIndex: i }}>
        {d === 1 && <Speaki face={v.hot === 1 ? 'shock' : v.calls.length ? 'dread' : 'content'} />}{d}</div>)}
    </div>)}</div>
  </div>;
}

function Queens({ v }: { v: QueensView }) {
  return <div className="s-queens" style={{ gridTemplateColumns: `repeat(${v.n}, 1fr)` }}>
    {Array.from({ length: v.n * v.n }, (_, i) => {
      const y = Math.floor(i / v.n), x = i % v.n, sat = v.q[y] === x, trying = v.row === y && v.col === x && !sat;
      const face: Face = v.row < 0 ? 'laugh' : v.hits.includes(y) || (trying && v.hits.length) ? 'sob' : trying ? 'plead' : 'calm';
      return <div key={i} className={`${(x + y) % 2 ? 'dark' : ''}${trying ? ' at' : ''}`}>{(sat || trying) && <Speaki face={face} style={{ opacity: trying ? 0.75 : 1 }} />}</div>;
    })}
  </div>;
}

function Table({ v }: { v: TableView }) {
  const has = (list: [number, number][], r: number, c: number) => list.some(([a, b]) => a === r && b === c);
  return <div className="s-table">
    <p>{v.label}</p>
    <table><thead><tr><th />{v.cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
      <tbody>{v.rows.map((name, r) => <tr key={r}><th>{name}</th>{v.cells[r].map((x, c) => (
        <td key={c} className={v.at?.[0] === r && v.at[1] === c ? 'at' : has(v.path, r, c) ? 'path' : has(v.from, r, c) ? 'from' : ''}>{x}</td>))}</tr>)}</tbody></table>
    <p className="picks">{v.picks.length > 0 && `가방 속: ${v.picks.join(', ')}`}</p>
  </div>;
}

const Coins = ({ list }: { list: number[] }) => <span className="coins">{list.map((c, i) => <i key={i} className={`k${c}`}>{c}</i>)}</span>;
function Change({ v }: { v: CoinView }) {
  return <div className="s-coins">
    <h3>{v.amount}원 거스르기</h3>
    <div className="line"><Speaki face="evil" /><p>욕심쟁이</p><Coins list={v.greedy} /></div>
    <div className="line"><Speaki face={v.answer.length ? 'laugh' : 'calm'} /><p>차근차근</p><Coins list={v.answer} /></div>
    <ol>{v.best.map((b, m) => <li key={m} className={m === v.at ? 'at' : v.from.includes(m) ? 'from' : ''}><small>{m}원</small>{b === null ? '?' : `${b}개`}</li>)}</ol>
  </div>;
}

function Match({ v }: { v: MatchView }) {
  const n = v.text.length;
  return <div className="s-match">
    <Speaki face={v.done ? 'laugh' : v.ok === false ? 'ouch' : 'dumb'} />
    <div className="rows" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
      {[...v.text].map((c, i) => <span key={i} className={v.done && i >= v.shift && i < v.shift + v.pat.length ? 'good' : i === v.shift + v.j && !v.build ? 'at' : ''}>{c}</span>)}
      {[...v.pat].map((c, i) => <span key={`p${i}`} style={{ gridRow: 2, gridColumn: v.shift + i + 1 }}
        className={`pat ${v.build ? (v.build[0] === i || v.build[1] === i ? 'at' : '') : v.done || i < v.j ? 'good' : i === v.j ? (v.ok === false ? 'bad' : v.ok ? 'good' : 'at') : ''}`}>{c}</span>)}
    </div>
    {v.fail && <div><p>겹치는 길이 표</p><div className="rows fail" style={{ gridTemplateColumns: `repeat(${n}, 1fr)` }}>
      {[...v.pat].map((c, i) => <span key={i} className={!v.build && v.j - 1 === i ? 'from' : ''}><small>{c}</small>{v.fail![i] ?? '?'}</span>)}</div></div>}
    <p>문장과 비교한 횟수: {v.seen}번</p>
  </div>;
}

function LineFit({ v }: { v: LineView }) {
  const X = (x: number) => 60 + x * 510, Y = (y: number) => 520 - y * 430;
  const top = Math.max(...v.history);
  return <svg className="s-line" viewBox="0 0 600 576" role="img" aria-label="간식 수와 볼따구 크기 그래프">
    <defs><clipPath id="face"><circle r="24" /></clipPath></defs>
    <path d="M60 60V520H580" /><text x="580" y="552" textAnchor="end">먹은 간식 →</text><text x="60" y="44">볼따구 크기 ↑</text>
    {v.miss && v.data.map(([x, y], i) => <line key={i} className="miss" x1={X(x)} x2={X(x)} y1={Y(y)} y2={Y(v.w * x + v.b)} />)}
    <line className="fit" x1={X(0)} y1={Y(v.b)} x2={X(1)} y2={Y(v.w + v.b)} />
    {v.data.map(([x, y], i) => <g key={i} transform={`translate(${X(x)} ${Y(y)})`}><circle r="26" /><image href={faceUrl(faceOf(i + 2))} x="-46" y="-37" width="82" height="87" clipPath="url(#face)" /></g>)}
    <g transform="translate(400 70)"><rect width="180" height="86" rx="12" /><text x="12" y="24">손실 {v.loss.toFixed(4)}</text>
      <polyline points={v.history.map((l, i) => `${12 + i * 7.8},${76 - (l / top) * 42}`).join(' ')} /></g>
    <text x="300" y="552" textAnchor="middle">w = {v.w.toFixed(2)}, b = {v.b.toFixed(2)}</text>
  </svg>;
}

function Net({ v }: { v: NetView }) {
  const P: Record<string, [number, number]> = { x0: [80, 180], x1: [80, 400], h0: [300, 180], h1: [300, 400], y: [510, 290] };
  const n = (x: number | null) => (x === null ? '?' : x.toFixed(2));
  const edges: [string, string, string, number, number | null][] = [
    ...[0, 1].flatMap(i => [0, 1].map(j => [`w${i}${j}`, `x${i}`, `h${j}`, v.w[i][j], v.dw[i][j]] as [string, string, string, number, number | null])),
    ...[0, 1].map(j => [`v${j}`, `h${j}`, 'y', v.v[j], v.dv[j]] as [string, string, string, number, number | null]),
  ];
  const nodes: [string, Face, number | null, number | null][] = [
    ['x0', 'calm', v.x[0], null], ['x1', 'content', v.x[1], null], ['h0', v.dh[0] === null ? 'dumb' : 'annoyed', v.h[0], v.dh[0]], ['h1', v.dh[1] === null ? 'dumb' : 'annoyed', v.h[1], v.dh[1]],
    ['y', v.loss === null ? 'stunned' : v.loss < 0.05 ? 'laugh' : v.dy === null ? 'worry' : 'sob', v.y, v.dy],
  ];
  return <svg className="s-net" viewBox="0 0 600 576" role="img" aria-label="작은 신경망">
    <defs><clipPath id="node"><circle r="42" /></clipPath></defs>
    <text x="24" y="46">바라는 답 {v.target}</text><text x="576" y="46" textAnchor="end">{v.loss === null ? `${v.round}번째 도전` : `손실 ${v.loss.toFixed(3)}`}</text>
    {edges.map(([id, a, b, w]) => <line key={id} className={`${w < 0 ? 'neg' : ''}${v.hot.includes(id) ? ' hot' : ''}`} strokeWidth={3 + Math.abs(w) * 9} x1={P[a][0]} y1={P[a][1]} x2={P[b][0]} y2={P[b][1]} />)}
    {edges.map(([id, a, b, w, d]) => {
      const cross = id === 'w01' || id === 'w10', t = cross ? 0.3 : 0.5, x = P[a][0] + (P[b][0] - P[a][0]) * t, y = P[a][1] + (P[b][1] - P[a][1]) * t;
      return <g key={id} transform={`translate(${x} ${y})`} className={v.hot.includes(id) ? 'hot' : ''}><rect x="-31" y="-14" width="62" height={d === null ? 26 : 45} rx="10" /><text y="5" textAnchor="middle">{n(w)}</text>{d !== null && <text className="blame" y="24" textAnchor="middle">{n(d)}</text>}</g>;
    })}
    {nodes.map(([id, face, val, d]) => <g key={id} transform={`translate(${P[id]})`} className={v.hot.includes(id) ? 'hot node' : 'node'}>
      <circle r="45" /><image href={faceUrl(face)} x="-80" y="-64" width="142" height="150" clipPath="url(#node)" />
      <rect x="-32" y="30" width="64" height="27" rx="12" /><text y="49" textAnchor="middle">{n(val)}</text>
      {d !== null && <text className="blame" y="-54" textAnchor="middle">책임 {n(d)}</text>}</g>)}
    <text x="24" y="546">보라 선은 양수, 주황 선은 음수, 굵을수록 셈</text>
  </svg>;
}

export const STAGES: Record<string, ComponentType<{ v: any }>> = {
  stack: Stack, queue: Queue, tree: Tree, heap: Heap, hanoi: Hanoi, queens: Queens, table: Table, coins: Change, match: Match, line: LineFit, net: Net, ...BOARDS,
};
