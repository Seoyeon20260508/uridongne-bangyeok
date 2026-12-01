// illust2.js — 일상 회복 컷씬의 시설별 일러스트(2): 체육·여가·회사·지하철역·구청·마을 전멸 장면
globalThis.FT = globalThis.FT || {};

(function () {
  const I = FT.Illust, S = I.scenes, rr = I.rr, circ = I.circ, text = I.text, sign = I.sign, fig = I.fig, who = I.who, COLS = I.COLS;

  // ---------- 체육·여가: 왼쪽 헬스장, 오른쪽 공원 ----------
  S.leisure = (ctx, good, t, ch) => {
    ctx.fillStyle = '#e8eef2'; ctx.fillRect(0, 0, 480, 540); I.windowView(ctx, 500, 0, 460, 400, good, t);
    ctx.fillStyle = good ? '#8bc66f' : '#9aa994'; ctx.fillRect(480, 380, 480, 160); ctx.fillStyle = '#c9c4b8'; ctx.fillRect(0, 420, 480, 120);
    sign(ctx, '헬스장', 150, 30, 180, 50, '#e5bd4f', '#4a3a10', 28);
    [[60, 0], [170, 1], [280, 2]].forEach(([x, i]) => {           // 러닝머신
      ctx.fillStyle = '#444'; ctx.fillRect(x, 330, 80, 14); ctx.strokeStyle = '#555'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 70, 330); ctx.lineTo(x + 76, 250); ctx.stroke(); rr(ctx, x + 56, 232, 40, 26, 5, '#333');
      if (good) fig(ctx, x + 38, 330, COLS[i], 0.9, { hop: Math.abs(Math.sin(t / 5 + i)) * 4 });
    });
    if (!good && FT.Illust.afraid) sign(ctx, '이용 회원 없음', 140, 230, 200, 50, '#777', '#fff', 26);
    if (!good && !FT.Illust.afraid) { ctx.strokeStyle = '#999'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 440); ctx.lineTo(480, 120); ctx.moveTo(0, 120); ctx.lineTo(480, 440); ctx.stroke(); sign(ctx, '휴관', 190, 230, 100, 50, '#e53935', '#fff', 30); }
    [[560, 300, 1], [830, 330, 0.9]].forEach(([x, y, s]) => {      // 공원 나무
      ctx.fillStyle = '#8a5a3a'; ctx.fillRect(x - 10 * s, y, 20 * s, 90 * s); circ(ctx, x, y - 10 * s, 60 * s, '#4caf6a'); circ(ctx, x - 40 * s, y + 20 * s, 40 * s, '#5fc57a'); circ(ctx, x + 40 * s, y + 20 * s, 40 * s, '#5fc57a');
    });
    rr(ctx, 640, 440, 160, 14, 4, '#a8703d'); ctx.fillStyle = '#7a5230'; ctx.fillRect(650, 454, 8, 26); ctx.fillRect(782, 454, 8, 26);
    if (good) { fig(ctx, 700, 440, COLS[3], 0.95, { mask: false }); fig(ctx, 750, 440, COLS[4], 0.9); fig(ctx, 900, 480, COLS[1], 0.9, { hop: Math.abs(Math.sin(t / 6)) * 6 }); }
    who(ctx, ch[0] || 'w_trainer', 430, 520, good ? 'happy' : 'sad', t, 0.44);
  };

  // ---------- 회사: 사무실 ----------
  S.company = (ctx, good, t, ch) => {
    ctx.fillStyle = '#e9edf3'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#b9c2cf'; ctx.fillRect(0, 430, 960, 110);
    I.windowView(ctx, 60, 50, 260, 170, good, t);
    rr(ctx, 400, 40, 380, 200, 10, '#1f2a3a', '#667');       // 화상회의 화면
    for (let i = 0; i < 6; i++) { const x = 420 + (i % 3) * 120, y = 60 + ((i / 3) | 0) * 85; rr(ctx, x, y, 110, 75, 6, '#34485f'); if (good || i < 2) { circ(ctx, x + 55, y + 32, 16, '#f5cba7'); rr(ctx, x + 30, y + 48, 50, 24, 8, COLS[i % 6]); } }
    text(ctx, good ? '재택근무 회의 중' : '', 590, 255, 20, '#445', true);
    for (let i = 0; i < 3; i++) {
      const x = 130 + i * 290, y = 380;
      if (good) { if (i === 0) fig(ctx, x, y + 40, COLS[i], 1, { mask: true }); }
      else fig(ctx, x, y + 40, COLS[i], 1, { mask: false, sick: i === 1, hop: Math.abs(Math.sin(t / 12 + i)) * 2 });
      rr(ctx, x - 90, y, 180, 16, 5, '#d9c2a0', '#8a6a3d'); rr(ctx, x - 40, y - 62, 80, 56, 5, '#2b3544', '#889'); ctx.fillStyle = '#8a6a3d'; ctx.fillRect(x - 6, y + 16, 12, 50);
      if (good && i > 0) rr(ctx, x - 20, y - 14, 40, 10, 3, '#fff');       // 비어 있는 책상 위 노트북
    }
    who(ctx, ch[0] || 'w_office', 870, 520, good ? 'happy' : 'worry', t, 0.44);
  };

  // ---------- 지하철역: 승강장 ----------
  S.subway = (ctx, good, t, ch) => {
    ctx.fillStyle = '#d9dee6'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#8f98a6'; ctx.fillRect(0, 300, 960, 110);
    for (let i = 0; i < 6; i++) rr(ctx, 40 + i * 160, 28, 110, 12, 6, good ? '#fff7cf' : '#e8e0b0');
    sign(ctx, '지하철역', 380, 70, 200, 50, '#3b82c4', '#fff', 28);
    rr(ctx, 120 + Math.sin(t / 60) * 6, 190, 720, 130, 18, '#cfd8e3', '#7b8795');          // 전동차
    for (let i = 0; i < 5; i++) rr(ctx, 170 + i * 140, 215, 90, 70, 8, good ? '#a9d6f5' : '#7f94a8');
    ctx.fillStyle = '#f2c230'; ctx.fillRect(0, 410, 960, 12); ctx.fillStyle = '#5b6573'; ctx.fillRect(0, 422, 960, 118);
    const n = good ? 5 : 12;
    for (let i = 0; i < n; i++) fig(ctx, 90 + i * (good ? 150 : 68), 470 + (i % 3) * 14, COLS[i % 6], 0.95, { mask: true, sick: !good && i % 5 === 2, hop: good ? 0 : Math.abs(Math.sin(t / 9 + i)) * 2 });
    if (!good) sign(ctx, '혼잡', 40, 440, 90, 40, '#e53935', '#fff', 24);
    who(ctx, ch[0] || 'w_staff', 860, 400, good ? 'happy' : 'worry', t, 0.42);
  };

  // ---------- 구청: 지원금 접수 ----------
  S.city = (ctx, good, t, ch) => {
    ctx.fillStyle = good ? '#cfe7fb' : '#b9c4d0'; ctx.fillRect(0, 0, 960, 540); ctx.fillStyle = '#c9c3b2'; ctx.fillRect(0, 450, 960, 90);
    rr(ctx, 160, 90, 640, 360, 6, '#efe6d2', '#a89a7a'); ctx.fillStyle = '#d9ccaa'; ctx.beginPath(); ctx.moveTo(130, 100); ctx.lineTo(480, 20); ctx.lineTo(830, 100); ctx.fill();
    for (let i = 0; i < 5; i++) { ctx.fillStyle = '#fbf6e8'; ctx.fillRect(190 + i * 120, 110, 40, 300); }
    sign(ctx, good ? '재난지원금 · 소득 지원 접수' : '지원 접수 대기 중', 260, 130, 440, 54, good ? '#3b82c4' : '#777', '#fff', 26);
    rr(ctx, 430, 300, 100, 150, 8, '#8a5a3a');
    ctx.strokeStyle = '#555'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(110, 450); ctx.lineTo(110, 150); ctx.stroke(); rr(ctx, 110, 150, 70, 40, 2, '#e53935');
    for (let i = 0; i < (good ? 5 : 2); i++) fig(ctx, 250 + i * 70, 500, COLS[i % 6], 0.95, { mask: true, hop: good ? Math.abs(Math.sin(t / 10 + i)) * 3 : 0 });
    if (!good) sign(ctx, '예산 소진', 700, 300, 130, 44, '#e53935', '#fff', 22);
    who(ctx, ch[0] || 'w_clerk', 800, 520, good ? 'happy' : 'sad', t, 0.46);
  };

  // ---------- 마을 전멸 장면 ----------
  S.dead = (ctx, good, t) => {
    const g = ctx.createLinearGradient(0, 0, 0, 540); g.addColorStop(0, '#0e1119'); g.addColorStop(1, '#2a2f40'); ctx.fillStyle = g; ctx.fillRect(0, 0, 960, 540);
    circ(ctx, 820, 90, 40, '#c9d2e0'); circ(ctx, 835, 80, 38, '#0e1119');
    ctx.fillStyle = '#10131c'; ctx.fillRect(0, 430, 960, 110);
    [60, 200, 340, 520, 680, 820].forEach((x, i) => { ctx.fillStyle = '#171b27'; ctx.fillRect(x, 300 - (i % 3) * 30, 110, 140 + (i % 3) * 30); ctx.beginPath(); ctx.moveTo(x - 8, 300 - (i % 3) * 30); ctx.lineTo(x + 55, 250 - (i % 3) * 30); ctx.lineTo(x + 118, 300 - (i % 3) * 30); ctx.fill(); });
    for (let i = 0; i < 7; i++) { const x = 90 + i * 130, f = 0.7 + Math.sin(t / 7 + i) * 0.2; ctx.fillStyle = '#ddd'; ctx.fillRect(x - 5, 470, 10, 36); circ(ctx, x, 462 - f * 4, 6 * f + 4, 'rgba(255,190,90,.95)'); circ(ctx, x, 462, 18 * f + 8, 'rgba(255,190,90,.18)'); }
    ctx.strokeStyle = 'rgba(200,215,235,.55)'; ctx.lineWidth = 2;
    for (let i = 0; i < 90; i++) { const x = (i * 97 + t * 2) % 980, y = (i * 61 + t * 11) % 560; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 16); ctx.stroke(); }
  };
})();
