// illust.js — 일상 회복 컷씬의 시설별 일러스트(1): 학교·병원·보건소·식당가·상가
// 모든 그림은 캔버스로 직접 그리며 이모티콘을 쓰지 않는다. 기준 크기 960×540.
// good = 그 시설과 관련된 정책을 썼는지(true: 일상이 회복된 모습 / false: 회복이 늦어진 모습)
globalThis.FT = globalThis.FT || {};

FT.Illust = (function () {
  const scenes = {};

  // ---------- 그리기 도우미 ----------
  const rr = (ctx, x, y, w, h, r, fill, stroke) => {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 3; ctx.stroke(); }
  };
  const circ = (ctx, x, y, r, fill) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = fill; ctx.fill(); };
  const text = (ctx, s, x, y, size, color, bold) => {
    ctx.font = (bold ? 'bold ' : '') + size + 'px "Noto Sans KR","Malgun Gothic",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color; ctx.fillText(s, x, y);
  };
  const sign = (ctx, s, x, y, w, h, bg, fg, size) => { rr(ctx, x, y, w, h, 10, bg, 'rgba(0,0,0,.25)'); text(ctx, s, x + w / 2, y + h / 2, size || 24, fg, true); };

  // 이름 없는 주민: 몸 + 머리 (+ 마스크). o = { sick, mask, hop }
  function fig(ctx, x, y, col, s, o) {
    o = o || {}; s = s || 1; const hop = o.hop || 0;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.ellipse(x, y + 2, 18 * s, 5 * s, 0, 0, 7); ctx.fill();
    rr(ctx, x - 15 * s, y - 52 * s - hop, 30 * s, 52 * s, 14 * s, o.sick ? '#e53935' : col, 'rgba(0,0,0,.25)');
    circ(ctx, x, y - 66 * s - hop, 15 * s, o.skin || '#f5cba7');
    ctx.fillStyle = o.hair || '#3a2a22'; ctx.beginPath(); ctx.arc(x, y - 69 * s - hop, 15.5 * s, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#3a2a22'; ctx.fillRect(x - 7 * s, y - 66 * s - hop, 3 * s, 4 * s); ctx.fillRect(x + 4 * s, y - 66 * s - hop, 3 * s, 4 * s);
    if (o.mask) rr(ctx, x - 10 * s, y - 62 * s - hop, 20 * s, 9 * s, 4 * s, '#fff', 'rgba(0,0,0,.25)');
    if (o.sick) { ctx.fillStyle = '#fff'; ctx.font = 'bold ' + 16 * s + 'px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', x + 20 * s, y - 80 * s - hop); }
  }
  const COLS = ['#4cc9f0', '#b388eb', '#ffd166', '#06d6a0', '#f78fb3', '#ff9f68'];

  // 이름 있는 인물(vn.js 의 캐릭터)을 작게 그린다
  function who(ctx, id, x, y, expr, t, k) {
    const d = FT.VN && FT.VN.CHARS[id]; if (!d) return;
    ctx.save(); ctx.translate(x, y); ctx.scale(k || 0.42, k || 0.42);
    FT.VN.drawChar(ctx, 0, 0, d, expr, t, true); ctx.restore();
  }

  function windowView(ctx, x, y, w, h, good, t) {      // 창밖: 맑음 / 비
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, good ? '#8fd3ff' : '#8c97a6'); g.addColorStop(1, good ? '#e8f7ff' : '#b9c2cd');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    if (good) circ(ctx, x + w * 0.75, y + h * 0.3, h * 0.14, '#ffe08a');
    else { ctx.strokeStyle = 'rgba(220,230,245,.8)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const rx = x + (i * 37 + t * 2) % w, ry = y + (i * 53 + t * 9) % h; ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 4, ry + 12); ctx.stroke(); } }
    ctx.restore(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  }

  // ---------- 학교: 교실 ----------
  scenes.school = (ctx, good, t, ch) => {
    ctx.fillStyle = '#f6e9cf'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#d2a679'; ctx.fillRect(0, 420, 960, 120);
    windowView(ctx, 60, 60, 240, 190, good, t);
    rr(ctx, 360, 50, 400, 190, 8, '#2f5d4a', '#9a6b3d'); text(ctx, good ? '오늘도 즐거운 수업!' : FT.Illust.afraid ? '결석이 늘고 있어요' : '휴교 안내', 560, 110, 34, '#f4f4e8', true);
    text(ctx, good ? '손 씻기 · 마스크 · 거리두기' : FT.Illust.afraid ? '빈 자리가 늘었어요' : '원격수업으로 전환합니다', 560, 170, 22, '#cfe6d8');
    rr(ctx, 790, 70, 120, 150, 6, '#c9a26d', '#8a6a3d'); if (!good && !FT.Illust.afraid) sign(ctx, '휴교', 805, 100, 90, 44, '#e53935', '#fff', 26);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
      const x = 150 + c * 190, y = 360 + r * 80;
      if (good) fig(ctx, x, y - 6, COLS[(r * 4 + c) % 6], 0.8 + r * 0.1, { mask: true, hop: Math.abs(Math.sin(t / 12 + c)) * (r ? 2 : 0) });
      rr(ctx, x - 44, y, 88, 14, 4, '#c58b50', 'rgba(0,0,0,.2)'); ctx.fillStyle = '#a8703d'; ctx.fillRect(x - 36, y + 14, 6, 38); ctx.fillRect(x + 30, y + 14, 6, 38);
    }
    who(ctx, ch[0] || 'teacher', 860, 450, good ? 'happy' : 'worry', t, 0.4);
    if (good) who(ctx, ch[1] || 'haneul', 70, 470, 'happy', t, 0.36);
  };

  // ---------- 병원: 병동 ----------
  scenes.hospital = (ctx, good, t, ch) => {
    ctx.fillStyle = '#e6f1f7'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#c8d8e0'; ctx.fillRect(0, 430, 960, 110);
    rr(ctx, 380, 40, 200, 50, 8, '#fff', '#d44'); text(ctx, '중환자 병동', 480, 65, 24, '#c33', true);
    const bed = (x, y, patient, sick) => {
      rr(ctx, x - 70, y, 140, 24, 6, '#fff', '#9fb4c2'); ctx.fillStyle = '#9fb4c2'; ctx.fillRect(x - 64, y + 24, 6, 28); ctx.fillRect(x + 58, y + 24, 6, 28);
      rr(ctx, x - 70, y - 24, 22, 30, 6, '#f1f5f8', '#9fb4c2'); rr(ctx, x - 40, y - 8, 106, 14, 7, sick ? '#d6e7f2' : '#cfe3d4');
      if (patient) { circ(ctx, x - 56, y - 12, 12, '#f5cba7'); rr(ctx, x - 56, y - 14, 120, 18, 9, sick ? '#9ab8d0' : '#a8d5ba'); if (sick) { circ(ctx, x - 56, y - 12, 12, '#f0a090'); } }
    };
    for (let i = 0; i < 3; i++) { const x = 170 + i * 310; ctx.fillStyle = 'rgba(160,200,215,.6)'; ctx.fillRect(x - 100, 100, 6, 250); bed(x, 300, !good || i === 0, !good); }
    if (!good) { bed(110, 440, true, true); bed(480, 470, true, true); bed(850, 440, true, true); sign(ctx, '병상 부족', 380, 100, 200, 40, '#e53935', '#fff', 22); }
    else sign(ctx, '병상 여유 있음', 380, 100, 200, 40, '#43a047', '#fff', 22);
    ctx.strokeStyle = '#9fb4c2'; ctx.lineWidth = 4; [[330, 350], [640, 350]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 140); ctx.arc(x + 14, y - 140, 14, Math.PI, 0); ctx.stroke(); });
    who(ctx, ch[0] || 'mina', good ? 480 : 700, 520, good ? 'happy' : 'sad', t, 0.46);
  };

  // ---------- 보건소: 검사 줄 ----------
  scenes.health = (ctx, good, t, ch) => {
    ctx.fillStyle = '#e3f3ef'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#c4dcd6'; ctx.fillRect(0, 440, 960, 100);
    sign(ctx, '보건소 · 선별 검사', 300, 40, 360, 56, '#2f9e8f', '#fff', 28);
    rr(ctx, 640, 150, 260, 190, 10, '#fff', '#2f9e8f'); rr(ctx, 660, 170, 220, 60, 6, '#d9f1ec'); text(ctx, good ? '대기 3분' : '대기 2시간', 770, 200, 26, good ? '#2f8f5b' : '#c33', true);
    ctx.fillStyle = '#2f9e8f'; ctx.fillRect(660, 260, 220, 14); ctx.fillStyle = '#b7e0d8'; ctx.fillRect(660, 290, 220, 14);
    const n = good ? 3 : 9;
    for (let i = 0; i < n; i++) fig(ctx, 80 + i * (good ? 90 : 62), 470, COLS[i % 6], 0.95, { mask: true, sick: !good && i % 4 === 1, hop: good ? 0 : Math.abs(Math.sin(t / 10 + i)) * 2 });
    ctx.strokeStyle = '#f5a623'; ctx.setLineDash([12, 10]); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(40, 478); ctx.lineTo(620, 478); ctx.stroke(); ctx.setLineDash([]);
    who(ctx, ch[0] || 'w_hcw', 770, 440, good ? 'happy' : 'worry', t, 0.44);
  };

  // ---------- 식당가: 식당·카페 ----------
  scenes.diner = (ctx, good, t, ch) => {
    ctx.fillStyle = good ? '#fbe9d0' : '#d9cdbd'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#b98b5e'; ctx.fillRect(0, 410, 960, 130);
    sign(ctx, good ? '영업 중' : '임시 휴업', 380, 40, 200, 56, good ? '#e76f51' : '#555', '#fff', 30);
    windowView(ctx, 70, 90, 220, 150, good, t);
    ctx.fillStyle = good ? '#f4a261' : '#9b8f82'; ctx.beginPath(); ctx.moveTo(40, 80); ctx.lineTo(920, 80); ctx.lineTo(890, 120); ctx.lineTo(70, 120); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const x = 200 + i * 270, y = 380;
      if (good) { fig(ctx, x - 50, y + 30, COLS[(i * 2) % 6], 0.95, { hop: Math.abs(Math.sin(t / 14 + i)) * 2 }); fig(ctx, x + 50, y + 30, COLS[(i * 2 + 1) % 6], 0.95); }
      else { ctx.fillStyle = '#6d4c33'; ctx.fillRect(x - 40, y - 30, 6, 30); ctx.fillRect(x + 34, y - 30, 6, 30); }
      rr(ctx, x - 70, y, 140, 16, 5, '#e0b27f', '#8a6a3d'); ctx.fillStyle = '#8a6a3d'; ctx.fillRect(x - 6, y + 16, 12, 56);
      if (good) { circ(ctx, x - 24, y - 4, 10, '#fff'); circ(ctx, x + 24, y - 4, 10, '#fff'); circ(ctx, x, y - 6, 7, '#e76f51'); }
      else { ctx.strokeStyle = '#6d4c33'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x - 30, y); ctx.lineTo(x - 30, y - 40); ctx.moveTo(x + 30, y); ctx.lineTo(x + 30, y - 40); ctx.stroke(); }
    }
    who(ctx, ch[0] || 'w_diner', 840, 500, good ? 'happy' : 'sad', t, 0.46);
    who(ctx, ch[1] || 'w_cafe', 120, 500, good ? 'happy' : 'worry', t, 0.42);
  };

  // ---------- 상가: 마트·약국 ----------
  scenes.shops = (ctx, good, t, ch) => {
    ctx.fillStyle = good ? '#cfeadf' : '#bcc9c4'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#b8b2a4'; ctx.fillRect(0, 440, 960, 100);
    sign(ctx, '마트', 100, 40, 220, 60, '#4caf6a', '#fff', 32); sign(ctx, '약국', 640, 40, 220, 60, '#5a9bd4', '#fff', 32);
    [[70, '#4caf6a'], [610, '#5a9bd4']].forEach(([x, c]) => { rr(ctx, x, 120, 280, 280, 10, '#fffdf5', c);
      for (let r = 0; r < 3; r++) { ctx.fillStyle = c; ctx.fillRect(x + 20, 170 + r * 70, 240, 8); for (let k = 0; k < 6; k++) rr(ctx, x + 28 + k * 38, 140 + r * 70, 28, 28, 6, ['#f78fb3', '#ffd166', '#a0e0a0', '#9ad0f5'][(k + r) % 4]); } });
    if (!good && !FT.Illust.afraid) { ctx.fillStyle = 'rgba(80,80,90,.85)'; ctx.fillRect(610, 200, 280, 200); sign(ctx, '잠시 쉽니다', 650, 270, 200, 50, '#fff', '#555', 24); }
    for (let i = 0; i < (good ? 4 : 1); i++) fig(ctx, 190 + i * 100, 470, COLS[i], 0.95, { mask: true });
    who(ctx, ch[0] || 'w_mart', 470, 500, good ? 'happy' : 'worry', t, 0.44);
    who(ctx, ch[1] || 'w_pharm', 790, 500, good ? 'happy' : 'sad', t, 0.44);
  };

  return { scenes, rr, circ, text, sign, fig, who, windowView, COLS,
    draw: (ctx, id, good, t, chars, state) => { FT.Illust.afraid = state === 'afraid'; const f = scenes[id]; if (f) f(ctx, good, t, chars || []); } };
})();
