// roads.js — 마을 배치(순환로 둘레의 자유 배치)와 길 그래프, 길을 따라 걷는 경로 계산
globalThis.FT = globalThis.FT || {};

FT.Roads = (function () {
  const W = 820, H = 560, CX = 410, CY = 273, RX = 318, RY = 190, IRX = 185, IRY = 100, BW = 116, BH = 86;
  const B = FT.BUILDINGS;

  // ---------- 건물 배치: 타원 둘레에 열 곳, 묘역은 오른쪽 아래 구석 ----------
  B.forEach(b => {
    if (b.noRoad) { b.x = 668; b.y = 448; b.w = 140; b.h = 70; return; }
    const a = (-90 + 36 * b.ring) * Math.PI / 180;
    b.w = BW; b.h = BH; b.x = CX + RX * Math.cos(a) - BW / 2; b.y = CY + RY * Math.sin(a) - BH / 2;
    b.door = { x: b.x + BW / 2, y: b.y + BH };
  });

  // ---------- 길 그래프 ----------
  const nodes = [];
  const edges = [];      // {a, b, w}: 그리기용 선분(w = 길 너비)
  const add = (x, y) => { nodes.push({ x, y, adj: [] }); return nodes.length - 1; };
  const link = (a, b, w) => {
    const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y);
    nodes[a].adj.push({ to: b, d }); nodes[b].adj.push({ to: a, d }); edges.push({ a, b, w });
  };

  const hub = add(CX, CY);
  const inner = [];                                   // 안쪽 순환로 교차점 10개
  for (let i = 0; i < 10; i++) {
    const a = (-90 + 36 * i) * Math.PI / 180;
    inner.push(add(CX + IRX * Math.cos(a), CY + IRY * Math.sin(a)));
  }
  for (let i = 0; i < 10; i++) link(inner[i], inner[(i + 1) % 10], 34);
  [0, 3, 5, 8].forEach(i => link(hub, inner[i], 26));

  // 건물 문 → 안쪽 순환로: 문 아래로 조금 나와 건물 옆을 돌아 길에 닿는다
  const doorNode = {};
  B.filter(b => !b.noRoad).forEach(b => {
    const n = inner[b.ring], np = nodes[n], d = b.door;
    const pts = [{ x: d.x, y: d.y }];
    if (d.y + 8 >= np.y) {                            // 길이 문보다 위에 있으면 건물 옆을 돌아간다
      const side = np.x > d.x + 4 ? b.x + BW + 18 : b.x - 18;
      pts.push({ x: d.x, y: d.y + 16 }, { x: side, y: d.y + 16 }, { x: side, y: np.y });
    }
    let prev = add(pts[0].x, pts[0].y); doorNode[b.id] = prev;
    for (let k = 1; k < pts.length; k++) { const c = add(pts[k].x, pts[k].y); link(prev, c, 20); prev = c; }
    link(prev, n, 20);
  });

  // ---------- 최단 경로(점 목록) ----------
  const cache = {};
  function route(fromId, toId) {
    const key = fromId + '>' + toId;
    if (cache[key]) return cache[key];
    const s = doorNode[fromId], t = doorNode[toId], dist = nodes.map(() => Infinity), prev = nodes.map(() => -1), todo = new Set(nodes.keys());
    dist[s] = 0;
    while (todo.size) {
      let u = -1; todo.forEach(v => { if (u < 0 || dist[v] < dist[u]) u = v; });
      todo.delete(u); if (u === t) break;
      nodes[u].adj.forEach(e => { if (dist[u] + e.d < dist[e.to]) { dist[e.to] = dist[u] + e.d; prev[e.to] = u; } });
    }
    const path = []; for (let v = t; v >= 0; v = prev[v]) path.unshift({ x: nodes[v].x, y: nodes[v].y });
    return (cache[key] = path);
  }

  // 마을 풍경(나무·꽃)을 놓을 수 있는 빈자리인가?
  function distSeg(px, py, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / l2));
    return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
  }
  function isFree(x, y, pad) {
    if (x < 14 || y < 14 || x > W - 14 || y > H - 14) return false;
    if (B.some(b => x > b.x - pad - 8 && x < b.x + b.w + pad + 8 && y > b.y - pad - 22 && y < b.y + b.h + pad + 38)) return false;
    return !edges.some(e => distSeg(x, y, nodes[e.a], nodes[e.b]) < e.w / 2 + pad);
  }

  return { W, H, CX, CY, nodes, edges, doorNode, route, isFree, hub: nodes[hub], inner: inner.map(i => nodes[i]) };
})();
