// 스피키 마을의 지도. 길찾기는 그래프관에서 배우는 다익스트라 그대로다.
export interface Spot { x: number; y: number }
export interface Town { w: number; h: number; at: Record<string, Spot>; nodes: Spot[]; roads: [number, number][]; door: Record<string, number> }
export const PLACES = ['sort', 'search', 'data', 'graph', 'recursion', 'optimize', 'string', 'nn', 'math', 'geometry', 'ai', 'sand', 'play', 'home'] as const;

function wide(): Town {
  const rows = [['sort', 'search', 'data', 'graph', 'recursion'], ['play', 'optimize', 'home', 'string'], ['nn', 'math', 'geometry', 'ai', 'sand']], at: Town['at'] = {}, nodes: Spot[] = [], door: Town['door'] = {}, roads: Town['roads'] = [];
  rows.forEach((r, y) => r.forEach((id, x) => { at[id] = { x: y === 1 ? 285 + x * 277 : 150 + x * 275, y: 330 + y * 215 + (x % 2 ? 14 : -6) }; door[id] = nodes.push({ x: at[id].x, y: at[id].y + 22 }) - 1; if (x) roads.push([door[r[x - 1]], door[id]]); }));
  for (const [a, b] of [['sort', 'play'], ['data', 'optimize'], ['data', 'home'], ['recursion', 'string'], ['play', 'nn'], ['home', 'geometry'], ['string', 'sand'], ['optimize', 'math']]) roads.push([door[a], door[b]]);
  return { w: 1400, h: 868, at, nodes, roads, door };
}
function tall(): Town {
  const list = ['sort', 'search', 'data', 'graph', 'play', 'recursion', 'optimize', 'home', 'string', 'nn', 'math', 'geometry', 'ai', 'sand'], at: Town['at'] = {}, nodes: Spot[] = [], door: Town['door'] = {}, roads: Town['roads'] = [];
  list.forEach((id, i) => {
    const row = i >> 1, right = i % 2;
    if (!right) { nodes.push({ x: 310 + (row % 2 ? 22 : -22), y: 226 + row * 198 }); if (row) roads.push([(row - 1) * 3, row * 3]); }
    at[id] = { x: right ? 470 : 150, y: 190 + row * 198 + (right ? 16 : 0) };
    door[id] = nodes.push({ x: at[id].x, y: at[id].y + 22 }) - 1;
    roads.push([row * 3, door[id]]);
  });
  return { w: 620, h: 1490, at, nodes, roads, door };
}
export const TOWNS = { wide: wide(), tall: tall() };

/** 가장 짧은 길로 지나갈 자리들 (다익스트라) */
export function walkTo(t: Town, from: number, to: number): number[] {
  const dist = t.nodes.map(() => Infinity), prev = t.nodes.map(() => -1), left = new Set(t.nodes.keys());
  dist[from] = 0;
  while (left.size) {
    const cur = [...left].reduce((a, b) => (dist[b] < dist[a] ? b : a));
    if (cur === to || dist[cur] === Infinity) break;
    left.delete(cur);
    for (const [a, b] of t.roads) {
      if (a !== cur && b !== cur) continue;
      const next = a === cur ? b : a, d = dist[cur] + Math.hypot(t.nodes[a].x - t.nodes[b].x, t.nodes[a].y - t.nodes[b].y);
      if (d < dist[next]) { dist[next] = d; prev[next] = cur; }
    }
  }
  const path = [to];
  while (path[0] !== from) { if (prev[path[0]] < 0) return []; path.unshift(prev[path[0]]); }
  return path;
}
