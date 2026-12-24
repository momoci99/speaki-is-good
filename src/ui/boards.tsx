import { useId, type ComponentType } from 'react';
import { faceUrl, type Face } from '../lib/assets.ts';
import type { BoardView, GraphView, GridView, PlotView } from '../lib/views.ts';

const Say = ({ text }: { text?: string }) => (text === undefined ? null : <p className="say">{text}</p>);

function Board({ v }: { v: BoardView }) {
  // 줄마다 칸 수가 같으면 표처럼 세로로 맞춘다
  const table = v.rows.length > 1 && v.rows.every(r => r.cells.length === v.rows[0].cells.length);
  const wide = Math.max(...v.rows.map(r => r.cells.length));
  return <div className={`g-board${v.rows.length > 3 ? ' many' : ''}`}>
    {v.face && <img className="host" src={faceUrl(v.face)} alt="" />}
    <div className="rowsof">{v.rows.map((r, i) => <div key={i} className="line">
      {r.name !== undefined && <h4>{r.name}</h4>}
      <ol style={{ ['--wide' as string]: Math.max(7, wide) }}>{r.cells.map((c, j) => <li key={j} className={`k-${c.k || 'no'}${c.f ? ' face' : ''}${c.t === '→' ? ' arrow' : !table && String(c.t).length > 3 && r.cells.length < 10 ? ' word' : ''}`}>
        {c.f && <img src={faceUrl(c.f)} alt="" />}<b>{c.t}</b>{c.s !== undefined && <small>{c.s}</small>}</li>)}</ol>
    </div>)}</div>
    <Say text={v.say} />
  </div>;
}

const FACE_OF: Record<string, Face> = { at: 'stunned', from: 'calm', good: 'laugh', bad: 'sob', dim: 'sigh', a: 'happy', b: 'content', c: 'proud', d: 'cold' };
function Graph({ v }: { v: GraphView }) {
  const id = useId().replace(/[^\w]/g, '');
  return <div className="g-graph"><svg viewBox="0 0 600 560" role="img" aria-label="마을 지도">
    <defs>
      <clipPath id={`c${id}`}><circle r="27" /></clipPath>
      <marker id={`m${id}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" /></marker>
    </defs>
    {v.edges.map((e, i) => {
      const A = v.nodes[e.a], B = v.nodes[e.b], dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
      const ra = A.small ? 17 : 30, rb = (B.small ? 17 : 30) + (e.dir ? 3 : 0);
      // 오가는 길이 둘 다 있으면 살짝 비켜 그린다
      const twin = e.dir && v.edges.some(o => o.a === e.b && o.b === e.a) ? 9 : 0, ox = (-dy / d) * twin, oy = (dx / d) * twin;
      const x1 = A.x + (dx / d) * ra + ox, y1 = A.y + (dy / d) * ra + oy, x2 = B.x - (dx / d) * rb + ox, y2 = B.y - (dy / d) * rb + oy;
      return <g key={i} className={`edge k-${e.k || 'no'}`}><line x1={x1} y1={y1} x2={x2} y2={y2} markerEnd={e.dir ? `url(#m${id})` : undefined} />
        {e.w !== undefined && e.w !== '' && <g transform={`translate(${x1 + (x2 - x1) * 0.5} ${y1 + (y2 - y1) * 0.5})`}><rect x={-9 - String(e.w).length * 4} y="-13" width={18 + String(e.w).length * 8} height="26" rx="13" /><text y="6">{e.w}</text></g>}</g>;
    })}
    {v.nodes.map((n, i) => <g key={i} className={`node k-${n.k || 'no'}`} transform={`translate(${n.x} ${n.y})`}>
      <circle r={n.small ? 17 : 29} />
      {n.small ? <text y="6">{n.t}</text> : <>
        <image href={faceUrl(n.f ?? FACE_OF[n.k || ''] ?? 'calm')} x="-52" y="-41" width="92" height="97" clipPath={`url(#c${id})`} />
        <rect x={-13 - String(n.t).length * 5} y="17" width={26 + String(n.t).length * 10} height="22" rx="11" /><text y="34">{n.t}</text></>}
      {n.s !== undefined && n.s !== '' && <text className="sub" y={n.small ? -22 : -36}>{n.s}</text>}
    </g>)}
  </svg><Say text={v.say} /></div>;
}

function Grid({ v }: { v: GridView }) {
  return <div className="g-grid"><ol className={v.w > 12 ? 'tiny' : ''} style={{ gridTemplateColumns: `repeat(${v.w}, 1fr)`, aspectRatio: `${v.w} / ${Math.ceil(v.cells.length / v.w)}` }}>
    {v.cells.map((c, i) => <li key={i} className={`k-${c.k || 'no'}${v.thick && i % v.w % v.thick === 0 && i % v.w ? ' tl' : ''}${v.thick && Math.floor(i / v.w) % v.thick === 0 && i >= v.w ? ' tt' : ''}`}>
      {c.f ? <img src={faceUrl(c.f)} alt={String(c.t)} /> : <b>{c.t}</b>}{c.s !== undefined && <small>{c.s}</small>}</li>)}
  </ol><Say text={v.say} /></div>;
}

function Plot({ v }: { v: PlotView }) {
  return <div className="g-plot"><svg viewBox="0 0 100 92" role="img" aria-label="도면">
    {v.items.map((o, i) => {
      const k = `k-${o.k || 'no'}`;
      if (o.p === 'line') { const pts = o.pts.map(([x, y]) => `${x},${92 - y * 0.92}`).join(' '); return o.close ? <polygon key={i} className={k} points={pts} /> : <polyline key={i} className={k} points={pts} style={o.wide ? { strokeWidth: o.wide } : undefined} />; }
      const at = `translate(${o.x} ${92 - o.y * 0.92})`;
      if (o.p === 'ring') return <circle key={i} className={`ring ${k}`} transform={at} r={o.r} />;
      return <g key={i} className={`dot ${k}`} transform={at}>{o.f ? <image href={faceUrl(o.f)} x="-4.7" y="-5" width="9.4" height="10" /> : <circle r={o.r ?? 1.5} />}{o.t !== undefined && <text y={o.f ? 8.5 : -2.6}>{o.t}</text>}</g>;
    })}
  </svg><Say text={v.say} /></div>;
}
export const BOARDS: Record<string, ComponentType<{ v: any }>> = { board: Board, graph: Graph, grid: Grid, plot: Plot };
