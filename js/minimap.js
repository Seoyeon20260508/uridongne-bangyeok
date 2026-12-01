// minimap.js — 동물의 숲 풍 마을 지도: 순환로와 자유 배치 건물, 아파트 단지, 병원 병상 게이지, 묘역
globalThis.FT = globalThis.FT || {};

FT.Map = (function () {
  const R = FT.Roads, W = R.W, H = R.H, BUILDINGS = FT.BUILDINGS;

  const mix = (hex, amt, to) => {            // hex 색을 to(0 검정 / 255 흰색)쪽으로 섞는다
    const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.round(v + (to - v) * amt));
    return 'rgb(' + c.join(',') + ')';
  };
  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  // ---------- 장식(빈자리에 고정 배치) ----------
  const trees = [], flowers = [], patches = [];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 260 && trees.length < 34; i++) {
    const x = rnd() * W, y = rnd() * H, s = 0.8 + rnd() * 0.4;
    if (R.isFree(x, y + 10, 26) && !trees.some(t => Math.hypot(t.x - x, t.y - y) < 34)) trees.push({ x, y, s });
  }
  for (let i = 0; i < 400 && flowers.length < 50; i++) {
    const x = rnd() * W, y = rnd() * H;
    if (R.isFree(x, y, 8)) flowers.push({ x, y, c: ['#ff8fab', '#ffd166', '#fff', '#c8a2ff'][i % 4] });
  }
  for (let i = 0; i < 18; i++) patches.push({ x: rnd() * W, y: rnd() * H, rx: 50 + (i % 4) * 14, ry: 20 + (i % 3) * 8 });

  function badge(b, G) {
    const p = G.policy;
    if (b.group === 'dist') return p.dist ? '거리두기 ' + p.dist + '단계' : '';
    switch (b.id) {
      case 'health': return [p.test ? '검사' + p.test : '', p.vacc ? '백신' + p.vacc : '', p.mask ? '마스크' : ''].join(' ').trim();
      case 'company': return p.remote ? '재택 중' : '';
      case 'subway': return [p.transit ? '운행 중단' : '', p.travel ? '이동 제한' : ''].join(' ').trim();
      case 'apartment': return '집에 머묾 ' + Math.round(FT.stayRatio(p) * 100) + '%';
      case 'grave': return G.state.D >= 1 ? '사망 ' + Math.round(G.state.D) + '명' : '';
      default: return '';
    }
  }

  // ---------- 그리기: 배경 ----------
  function drawGround(ctx, t) {
    ctx.fillStyle = '#bfe5a0'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#cdeeb0'; patches.forEach(p => { ctx.beginPath(); ctx.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, 7); ctx.fill(); });
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    [['#e2cf96', 6], ['#f0dfae', 0]].forEach(([col, extra]) => {            // 흙길: 테두리 → 안쪽
      ctx.strokeStyle = col;
      R.edges.forEach(e => { ctx.lineWidth = e.w + extra; ctx.beginPath(); ctx.moveTo(R.nodes[e.a].x, R.nodes[e.a].y); ctx.lineTo(R.nodes[e.b].x, R.nodes[e.b].y); ctx.stroke(); });
    });
    ctx.fillStyle = '#f6ecc4'; ctx.beginPath(); ctx.arc(R.hub.x, R.hub.y, 40, 0, 7); ctx.fill();          // 광장과 분수
    ctx.fillStyle = '#8fd3f4'; ctx.beginPath(); ctx.arc(R.hub.x, R.hub.y, 22 + Math.sin(t / 25), 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(R.hub.x, R.hub.y, 12 + Math.sin(t / 15) * 2, 0, 7); ctx.stroke();
    trees.forEach(tr => {
      const sw = Math.sin(t / 50 + tr.x) * 1.5;
      ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.beginPath(); ctx.ellipse(tr.x, tr.y + 24, 18 * tr.s, 6 * tr.s, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#9b6b43'; ctx.fillRect(tr.x - 3 * tr.s, tr.y + 6, 6 * tr.s, 20 * tr.s);
      ctx.fillStyle = '#5fb56a'; ctx.beginPath(); ctx.arc(tr.x + sw, tr.y - 4 * tr.s, 17 * tr.s, 0, 7); ctx.arc(tr.x - 11 * tr.s + sw, tr.y + 5 * tr.s, 11 * tr.s, 0, 7); ctx.arc(tr.x + 11 * tr.s + sw, tr.y + 5 * tr.s, 11 * tr.s, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.beginPath(); ctx.arc(tr.x - 5 * tr.s + sw, tr.y - 9 * tr.s, 6 * tr.s, 0, 7); ctx.fill();
    });
    flowers.forEach(f => { ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(f.x, f.y, 1.6, 0, 7); ctx.fill(); });
  }

  // ---------- 그리기: 건물 ----------
  function drawBuilding(ctx, b, G, hover, t) {
    const lift = hover ? -4 - Math.abs(Math.sin(t / 8)) * 2 : 0, x = b.x, y = b.y + lift, w = b.w, h = b.h;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.beginPath(); ctx.ellipse(x + w / 2, b.y + h + 4, w * 0.6, 9, 0, 0, 7); ctx.fill();
    if (b.id === 'grave') drawGrave(ctx, b, G, hover);
    else if (b.id === 'apartment') drawApartment(ctx, b, y, hover);
    else {
      if (hover) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; }
      ctx.fillStyle = mix(b.color, 0.65, 255); rr(ctx, x + 6, y + 30, w - 12, h - 30, 12); ctx.fill();   // 벽
      ctx.shadowBlur = 0;
      ctx.fillStyle = b.color; rr(ctx, x - 4, y, w + 8, 40, 16); ctx.fill();                              // 지붕
      ctx.fillStyle = mix(b.color, 0.2, 0); rr(ctx, x - 4, y + 30, w + 8, 10, 5); ctx.fill();
      ctx.fillStyle = '#fffaeb'; ctx.beginPath(); ctx.arc(x + w / 2, y + 17, 17, 0, 7); ctx.fill();       // 간판
      ctx.font = '22px sans-serif'; ctx.fillStyle = '#000'; ctx.fillText(b.icon, x + w / 2, y + 18);
      ctx.fillStyle = '#bfe8ff'; [x + 16, x + w - 40].forEach(wx => { rr(ctx, wx, y + 48, 24, 22, 6); ctx.fill(); });
      ctx.fillStyle = '#8a5a3a'; rr(ctx, x + w / 2 - 11, y + h - 32, 22, 32, [11, 11, 0, 0]); ctx.fill();   // 문
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(x + w / 2 + 6, y + h - 15, 2, 0, 7); ctx.fill();
      if (b.id === 'hospital') drawBeds(ctx, b, G, y);
    }
    ctx.font = 'bold 13px sans-serif'; const nw = ctx.measureText(b.name).width + 20, ny = b.y + h + 8;     // 이름표
    ctx.fillStyle = '#fffaeb'; ctx.strokeStyle = hover ? '#e08e3b' : '#d1b27c'; ctx.lineWidth = 2;
    rr(ctx, x + w / 2 - nw / 2, ny, nw, 20, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#6a4b32'; ctx.fillText(b.name, x + w / 2, ny + 10.5);
    const bt = G ? badge(b, G) : '';                                                                       // 정책·상태 배지
    if (bt) {
      ctx.font = 'bold 11px sans-serif'; const bw = ctx.measureText(bt).width + 14;
      ctx.fillStyle = b.id === 'apartment' ? '#7a5cc2' : '#e8613c'; rr(ctx, x + w - bw + 6, y - 10, bw, 18, 9); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(bt, x + w - bw / 2 + 6, y - 0.5);
    }
  }

  // 병원: 지붕 위 병상 게이지 (입원 중증자 / 병상). 병상이 가득 차면 빨갛게 표시된다.
  function drawBeds(ctx, b, G, y) {
    if (!G) return;
    const beds = FT.effects(G.policy).beds, used = G.state.I2, ratio = used / beds, cells = 10;
    const col = ratio >= 1 ? '#e53935' : ratio >= 0.7 ? '#f5a623' : '#43a047', gx = b.x - 6, gy = y - 34, gw = b.w + 12;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = col; ctx.lineWidth = 2.5; rr(ctx, gx, gy, gw, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#333'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('병상 ' + Math.round(used) + ' / ' + beds + (ratio >= 1 ? ' 초과!' : ''), gx + 6, gy + 8);
    for (let i = 0; i < cells; i++) {
      ctx.fillStyle = i < Math.ceil(Math.min(1, ratio) * cells - 1e-9) ? col : '#e3e8ee';
      rr(ctx, gx + 6 + i * ((gw - 12) / cells), gy + 15, (gw - 12) / cells - 2, 7, 2); ctx.fill();
    }
    ctx.textAlign = 'center';
  }

  function drawApartment(ctx, b, y, hover) {
    const x = b.x, w = b.w, h = b.h;
    if (hover) { ctx.shadowColor = '#fff'; ctx.shadowBlur = 18; }
    [[0, 0.1], [w * 0.5, 0.25]].forEach(([dx, d], i) => {                       // 두 동의 아파트
      const bw = w * 0.5 - 4, bx = x + dx + 2, top = y + 8 + i * 10;
      ctx.fillStyle = mix(b.color, d + 0.35, 255); rr(ctx, bx, top, bw, h - 8 - i * 10, 6); ctx.fill();
      ctx.fillStyle = b.color; rr(ctx, bx - 2, top - 5, bw + 4, 10, 4); ctx.fill();
      ctx.fillStyle = '#bfe8ff';
      for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { rr(ctx, bx + 6 + c * (bw / 2 - 2), top + 10 + r * 15, bw / 2 - 10, 9, 2); ctx.fill(); }
    });
    ctx.shadowBlur = 0;
  }

  function drawGrave(ctx, b, G, hover) {
    const x = b.x, y = b.y, w = b.w, h = b.h;
    ctx.fillStyle = '#a6c79a'; rr(ctx, x, y, w, h - 22, 10); ctx.fill();
    ctx.strokeStyle = hover ? '#e08e3b' : '#7d8a7a'; ctx.lineWidth = 3; ctx.stroke();
    const dead = G ? Math.min(48, G.state.D >= 1 ? Math.max(1, Math.round(G.state.D / FT.P.N * 100)) : 0) : 0;
    for (let i = 0; i < dead; i++) {
      const tx = x + 12 + (i % 12) * 10.5, ty = y + 12 + ((i / 12) | 0) * 11;
      ctx.fillStyle = '#e6e9e3'; rr(ctx, tx - 3.5, ty - 5, 7, 9, [3.5, 3.5, 0, 0]); ctx.fill(); ctx.strokeStyle = '#8b948a'; ctx.lineWidth = 1; ctx.stroke();
    }
  }

  let t = 0;
  function draw(ctx, G, opt) {
    opt = opt || {}; t++;
    ctx.clearRect(0, 0, W, H);
    drawGround(ctx, t);
    BUILDINGS.forEach(b => drawBuilding(ctx, b, G, opt.hover === b.id, t));
    if (!G) return;
    FT.People.draw(ctx, G, t);
    FT.Fx.draw(ctx);
    hud(ctx, G);
    ctx.fillStyle = 'rgba(255,255,255,.28)';                                                // 천천히 흐르는 구름 그림자
    [[80, 120], [420, 300], [640, 60]].forEach((c, i) => { ctx.beginPath(); ctx.ellipse((c[0] + t * (0.25 + i * 0.1)) % (W + 160) - 80, c[1], 70, 22, 0, 0, 7); ctx.fill(); });
  }

  // 지도 왼쪽 위에 항상 보이는 예산 표시
  function hud(ctx, G) {
    const c = FT.Budget.calc(G), low = G.budget < 20 || c.runway < 15;
    const txt = '💰 ' + G.budget.toFixed(0) + (c.runway < 999 ? '  (약 ' + Math.floor(c.runway) + '일 남음)' : '  (안정)');
    ctx.font = 'bold 22px sans-serif'; const w = ctx.measureText(txt).width + 24;
    ctx.fillStyle = low ? 'rgba(198,40,40,.92)' : 'rgba(29,53,87,.88)'; rr(ctx, 10, 10, w, 38, 12); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, 22, 29);
  }

  function hit(x, y) {
    return BUILDINGS.find(b => x >= b.x - 4 && x <= b.x + b.w + 4 && y >= b.y - 36 && y <= b.y + b.h + 28) || null;
  }
  const legendHtml = () => FT.People.legend() + '<span>🪦 묘비 1개 ≈ 주민 ' + Math.round(FT.P.N / 100) + '명</span>';

  return { W, H, BUILDINGS, STATUS: FT.People.STATUS, AGES: FT.People.AGES, draw, hit, legendHtml, get: id => BUILDINGS.find(b => b.id === id) };
})();
