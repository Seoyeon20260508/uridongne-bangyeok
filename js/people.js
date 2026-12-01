// people.js — 주민 100명: 연령 구성, 건강 상태 표시, 길을 따라 걷기, 그리기
// 감염자(I1·I2)는 몸 전체가 빨갛게 보인다. 집에 머무는 주민은 아파트 단지로 들어가 보이지 않고,
// 중증자(I2)는 병원에 입원해 보이지 않는다(병상이 모자라면 초과분이 병원 앞에 줄을 선다). 사망자는 묘역에 묘비로 표시된다.
globalThis.FT = globalThis.FT || {};

FT.People = (function () {
  const AGES = [
    { k: 'child', name: '어린이(~12세)', pct: 11, color: '#ffd166', size: 0.72 },
    { k: 'teen',  name: '청소년(13~18세)', pct: 7, color: '#06d6a0', size: 0.88 },
    { k: 'young', name: '청년(19~39세)', pct: 26, color: '#4cc9f0', size: 1 },
    { k: 'mid',   name: '중장년(40~64세)', pct: 38, color: '#b388eb', size: 1 },
    { k: 'old',   name: '노년(65세~)', pct: 18, color: '#f78fb3', size: 0.95 }
  ];
  // 상태 표시: 감염자(I1, I2)는 몸이 빨개지고, 나머지는 머리 위 작은 동그라미로 표시한다. S(감염 전)는 표시 없음.
  const STATUS = [['V', '#29b6f6', '백신 면역'], ['R', '#7bc4a4', '회복'], ['S', null, '감염 전'], ['E', '#ffc107', '잠복(증상 없음)'],
                  ['I1', '#e53935', '경증 감염'], ['I2', '#8e1c1c', '중증(입원)'], ['D', '#222', '사망']];
  const BODY = { I1: '#e53935', I2: '#b71c1c' };

  const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
  const places = FT.BUILDINGS.filter(b => !b.noRoad);
  const people = [], ageList = [];
  AGES.forEach(a => { for (let i = 0; i < a.pct; i++) ageList.push(a); });
  for (let i = ageList.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [ageList[i], ageList[j]] = [ageList[j], ageList[i]]; }
  ageList.forEach((a, i) => {
    const at = places[(Math.random() * places.length) | 0];
    people.push({ age: a, k: (i * 37) % 100, skin: ['#ffe0c2', '#f5cba7', '#e8b68c'][i % 3], ph: Math.random() * 6,
      lane: (Math.random() - 0.5) * 16, at: at.id, x: at.door.x, y: at.door.y, path: null, pi: 0, s: 0, wait: Math.random() * 200 });
  });

  function retarget(p) {
    let dest; do { dest = places[(Math.random() * places.length) | 0]; } while (dest.id === p.at);
    p.path = FT.Roads.route(p.at, dest.id); p.pi = 0; p.s = 0; p.dest = dest.id;
  }

  // 길을 따라 한 걸음. 길 가운데에서 조금 벗어난 자기 차선(lane)을 따라 걷는다.
  function walk(p) {
    if (p.wait > 0) { p.wait--; return; }
    if (!p.path) { retarget(p); }
    const A = p.path[p.pi], Bp = p.path[p.pi + 1];
    if (!Bp) { p.at = p.dest; p.path = null; p.wait = 90 + Math.random() * 200; return; }
    const dx = Bp.x - A.x, dy = Bp.y - A.y, len = Math.hypot(dx, dy) || 1, v = p.age.k === 'old' ? 0.5 : 0.8;
    p.s += v;
    if (p.s >= len) { p.pi++; p.s = 0; return; }
    p.x = A.x + dx / len * p.s - dy / len * p.lane; p.y = A.y + dy / len * p.s + dx / len * p.lane;
  }

  // 100명 각자의 상태. 감염자가 한 명이라도 있으면 최소 1명은 보이게 한다.
  function statuses(s) {
    const keys = STATUS.map(x => x[0]), tot = s.S + s.E1 + s.E2 + s.I1 + s.I2 + s.R + s.D + s.V;
    const v = { V: s.V, R: s.R, S: s.S, E: s.E1 + s.E2, I1: s.I1, I2: s.I2, D: s.D }, cnt = {};
    let sum = 0;
    keys.forEach(k => { let c = Math.round(v[k] / tot * 100); if (c === 0 && v[k] >= 0.5) c = 1; cnt[k] = c; sum += c; });
    cnt.S += 100 - sum;
    if (cnt.S < 0) { const big = keys.slice().sort((a, b) => cnt[b] - cnt[a])[0]; cnt[big] += cnt.S; cnt.S = 0; }
    const out = []; STATUS.forEach(st => { for (let i = 0; i < cnt[st[0]]; i++) out.push(st); });
    return out;
  }

  function drawPerson(ctx, p, st, t, x, y, still) {
    const a = p.age, s = a.size, hop = still ? 0 : Math.abs(Math.sin(t / 5 + p.ph)) * 2.5, sick = BODY[st[0]];
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x, y + 1, 7 * s, 2.6, 0, 0, 7); ctx.fill();
    if (sick) { ctx.shadowColor = '#ff1744'; ctx.shadowBlur = 8 + Math.sin(t / 8) * 3; }
    ctx.fillStyle = sick || a.color; rr(ctx, x - 5.5 * s, y - 12 * s - hop, 11 * s, 12 * s, 5 * s); ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = p.skin; ctx.beginPath(); ctx.arc(x, y - 17 * s - hop, 6 * s, 0, 7); ctx.fill();
    if (a.k === 'old') { ctx.fillStyle = '#e8e8e8'; ctx.beginPath(); ctx.arc(x, y - 18.5 * s - hop, 6.2 * s, Math.PI, 0); ctx.fill(); }
    else if (a.k === 'child') { ctx.fillStyle = '#5a3d2b'; ctx.beginPath(); ctx.arc(x, y - 18.5 * s - hop, 6.2 * s, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(x - 6 * s, y - 21 * s - hop, 2.5 * s, 0, 7); ctx.arc(x + 6 * s, y - 21 * s - hop, 2.5 * s, 0, 7); ctx.fill(); }
    else { ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(x, y - 18.5 * s - hop, 6.2 * s, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(x - 2.6 * s, y - 17 * s - hop, 1.4, 1.6); ctx.fillRect(x + 1.4 * s, y - 17 * s - hop, 1.4, 1.6);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (st[0] === 'I1' || st[0] === 'I2') {                 // 감염자: 머리 위에 경고 표시
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#e53935'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 7 * s, y - 27 * s - hop, 5, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e53935'; ctx.font = 'bold 8px sans-serif'; ctx.fillText('!', x + 7 * s, y - 26.5 * s - hop);
    } else if (st[1]) {
      ctx.fillStyle = st[1]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + 7 * s, y - 26 * s - hop, 4.2, 0, 7); ctx.fill(); ctx.stroke();
    }
  }

  // 그리기: 주민을 한 걸음씩 걷게 하고 그린다. 돌려주는 값 = { homeCount, hospital } (화면 표시용)
  function draw(ctx, G, t) {
    const st = statuses(G.state), eff = FT.effects(G.policy), stay = FT.stayRatio(G.policy);
    const hosp = FT.getBuilding('hospital').door, over = G.state.I2 > eff.beds ? Math.max(1, Math.round((G.state.I2 - eff.beds) / FT.P.N * 100)) : 0;
    const order = people.map((p, i) => i).sort((a, b) => people[a].y - people[b].y);
    let queued = 0;
    // 병원 앞 대기 줄 번호는 중증자 순서대로 매긴다
    const queueIdx = {}; people.forEach((p, i) => { if (st[i][0] === 'I2' && Object.keys(queueIdx).length < over) queueIdx[i] = queued++; });
    order.forEach(i => {
      const p = people[i], s = st[i];
      if (s[0] === 'D') return;
      if (s[0] === 'I2') { if (i in queueIdx) drawPerson(ctx, p, s, t, hosp.x - 40 + (queueIdx[i] % 6) * 15, hosp.y + 34 + ((queueIdx[i] / 6) | 0) * 9, true); return; }
      if (p.k < stay * 100) return;                         // 집에 머무는 중
      walk(p);
      drawPerson(ctx, p, s, t, p.x, p.y, p.wait > 0);
    });
    return { stay, over };
  }

  const legend = () => AGES.map(a => '<span><i style="background:' + a.color + '"></i><b>' + a.name + '</b>' + a.pct + '%</span>').join('') +
    '<span><i style="background:#e53935"></i><b>빨간 사람 = 감염자</b></span>' +
    STATUS.filter(s => s[1] && s[0] !== 'D' && s[0] !== 'I1' && s[0] !== 'I2').map(s => '<span><i style="background:' + s[1] + '"></i>머리 위 ' + s[2] + '</span>').join('');

  return { AGES, STATUS, draw, legend, count: () => people.length };
})();
