// vn.js — 비주얼노벨 엔진: 배경 + 캐릭터 스탠딩(코드로 그림) + 하단 대사창 + 글자 한 자씩 출력
// 조작: 클릭 / Enter / Space / → = 다음 대사(타이핑 중에는 한 번에 끝까지), Esc 또는 [건너뛰기] = 장면 종료
globalThis.FT = globalThis.FT || {};

FT.VN = (function () {
  const W = 960, H = 540;

  // ---------- 등장인물 ----------
  const CHARS = {
    seojin: { name: '한서진 국장', skin: '#ffe0c2', hair: '#3b2f2f', style: 'bob', outfit: '#ffffff', trim: '#2a6fdb', glasses: true, s: 1 },
    leader: { name: '이장님', skin: '#f5cba7', hair: '#c9c9c9', style: 'short', outfit: '#8d6e63', trim: '#6d4c41', hat: '#6d4c41', s: 1 },
    haneul: { name: '하늘', skin: '#ffe0c2', hair: '#222', style: 'short', outfit: '#ffca28', trim: '#fff', s: 0.82 },
    anchor: { name: '뉴스 앵커', skin: '#ffe0c2', hair: '#1f1f2e', style: 'bob', outfit: '#2b3a67', trim: '#e53935', s: 1 },
    mina:   { name: '간호사 민아', skin: '#ffe0c2', hair: '#7a4b2a', style: 'bun', outfit: '#f8bbd0', trim: '#fff', cross: true, s: 1 }
  };

  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  function drawFace(ctx, cx, hy, s, expr) {
    const ex = 21 * s, ey = hy + 4 * s;
    ctx.fillStyle = 'rgba(255,120,130,.35)';
    [-1, 1].forEach(d => { ctx.beginPath(); ctx.arc(cx + d * 35 * s, hy + 22 * s, 9 * s, 0, 7); ctx.fill(); });
    ctx.strokeStyle = '#3a2a22'; ctx.fillStyle = '#3a2a22'; ctx.lineWidth = 3.5 * s; ctx.lineCap = 'round';
    [-1, 1].forEach(d => {
      const x = cx + d * ex;
      if (expr === 'happy') { ctx.beginPath(); ctx.arc(x, ey + 3 * s, 8 * s, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
      else if (expr === 'shock') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, ey, 10 * s, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(x, ey, 3.5 * s, 0, 7); ctx.fill(); }
      else { ctx.beginPath(); ctx.ellipse(x, ey, 5 * s, 7.5 * s, 0, 0, 7); ctx.fill(); }
      if (expr === 'worry' || expr === 'sad') {            // 걱정스러운 눈썹
        ctx.beginPath(); ctx.moveTo(x - d * 11 * s, ey - 15 * s + (d > 0 ? 0 : 0)); ctx.lineTo(x + d * 11 * s, ey - 22 * s + 0); ctx.stroke();
      }
    });
    if (expr === 'sad') { ctx.fillStyle = '#7ec8ff'; ctx.beginPath(); ctx.ellipse(cx + ex + 4 * s, ey + 18 * s, 3 * s, 5 * s, 0, 0, 7); ctx.fill(); }
    ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 3.5 * s; const my = hy + 32 * s;
    ctx.beginPath();
    if (expr === 'smile') ctx.arc(cx, my - 6 * s, 11 * s, 0.15 * Math.PI, 0.85 * Math.PI);
    else if (expr === 'happy') { ctx.fillStyle = '#c0392b'; ctx.arc(cx, my - 4 * s, 12 * s, 0, Math.PI); ctx.fill(); }
    else if (expr === 'shock') { ctx.fillStyle = '#7a2a2a'; ctx.ellipse(cx, my + 2 * s, 7 * s, 10 * s, 0, 0, 7); ctx.fill(); }
    else if (expr === 'worry') { ctx.moveTo(cx - 9 * s, my + 2 * s); ctx.quadraticCurveTo(cx, my - 4 * s, cx + 9 * s, my + 2 * s); }
    else if (expr === 'sad') ctx.arc(cx, my + 12 * s, 11 * s, 1.15 * Math.PI, 1.85 * Math.PI);
    else { ctx.moveTo(cx - 8 * s, my); ctx.lineTo(cx + 8 * s, my); }
    if (expr !== 'happy' && expr !== 'shock') ctx.stroke();
  }

  function drawChar(ctx, cx, by, d, expr, t, active) {
    const s = d.s * 1.05, bob = Math.sin(t / 25 + cx) * 3 + (active && expr === 'happy' ? Math.abs(Math.sin(t / 8)) * 7 : 0);
    const y = by - bob, hy = y - 250 * s, hr = 58 * s;
    ctx.save(); ctx.globalAlpha = active ? 1 : 0.7;
    ctx.fillStyle = d.outfit; rr(ctx, cx - 66 * s, y - 190 * s, 132 * s, 230 * s, 46 * s); ctx.fill();
    ctx.fillStyle = d.trim; ctx.beginPath(); ctx.moveTo(cx - 24 * s, y - 192 * s); ctx.lineTo(cx, y - 140 * s); ctx.lineTo(cx + 24 * s, y - 192 * s); ctx.fill();
    if (d.cross) { ctx.fillStyle = '#e53935'; ctx.fillRect(cx - 5 * s, y - 120 * s, 10 * s, 32 * s); ctx.fillRect(cx - 16 * s, y - 109 * s, 32 * s, 10 * s); }
    ctx.fillStyle = d.skin; ctx.fillRect(cx - 14 * s, hy + hr - 10 * s, 28 * s, 30 * s);
    if (d.style === 'bob') { ctx.fillStyle = d.hair; rr(ctx, cx - hr - 8 * s, hy - hr * 0.7, hr * 2 + 16 * s, hr * 2.1, hr * 0.8); ctx.fill(); }
    ctx.fillStyle = d.skin; ctx.beginPath(); ctx.arc(cx, hy, hr, 0, 7); ctx.fill();
    ctx.fillStyle = d.hair; ctx.beginPath(); ctx.arc(cx, hy - 4 * s, hr + 3 * s, Math.PI * 1.02, Math.PI * 1.98); ctx.quadraticCurveTo(cx, hy - hr * 0.35, cx - hr - 3 * s, hy - 4 * s); ctx.fill();
    if (d.style === 'bun') { ctx.beginPath(); ctx.arc(cx, hy - hr - 8 * s, 20 * s, 0, 7); ctx.fill(); }
    if (d.hat) { ctx.fillStyle = d.hat; ctx.beginPath(); ctx.ellipse(cx, hy - hr * 0.7, hr * 1.25, 12 * s, 0, 0, 7); ctx.fill(); rr(ctx, cx - hr * 0.8, hy - hr * 1.35, hr * 1.6, hr * 0.7, 18 * s); ctx.fill(); }
    drawFace(ctx, cx, hy, s, expr);
    if (d.glasses) { ctx.strokeStyle = '#3a4a6a'; ctx.lineWidth = 3 * s; [-1, 1].forEach(k => { ctx.beginPath(); ctx.arc(cx + k * 21 * s, hy + 4 * s, 14 * s, 0, 7); ctx.stroke(); }); ctx.beginPath(); ctx.moveTo(cx - 7 * s, hy + 4 * s); ctx.lineTo(cx + 7 * s, hy + 4 * s); ctx.stroke(); }
    ctx.restore();
  }

  // ---------- 배경 ----------
  const SKY = { happy: ['#8fd3ff', '#e8f7ff'], worry: ['#b8c6d6', '#e6ebf0'], panic: ['#5f6b7a', '#98a3b2'], dead: ['#0e1119', '#262a38'], office: ['#f3e5c8', '#fff6e0'], news: ['#16213e', '#2f4f82'] };
  const drops = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 8 + Math.random() * 8 }));

  function drawBg(ctx, mood, icon, t) {
    const sk = SKY[mood] || SKY.worry, g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sk[0]); g.addColorStop(1, sk[1]); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (mood === 'news') {                                    // 뉴스 스튜디오: 뒤 화면, 로고, 진행 데스크, 하단 속보 띠
      ctx.fillStyle = '#0d1426'; rr(ctx, 520, 70, 380, 220, 12); ctx.fill();
      ctx.strokeStyle = '#4fc3f7'; ctx.lineWidth = 3; ctx.beginPath();
      for (let x = 0; x <= 340; x += 20) { const y = 250 - 70 - Math.sin((x + t * 1.2) / 38) * 28 - x * 0.12; x ? ctx.lineTo(540 + x, y) : ctx.moveTo(540 + x, y); } ctx.stroke();
      ctx.fillStyle = '#e53935'; rr(ctx, 30, 28, 250, 46, 8); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'left'; ctx.fillText('📺 우리 동네 뉴스', 46, 52); ctx.textAlign = 'center';
      ctx.fillStyle = '#0b1220'; ctx.fillRect(0, 380, W, 160); ctx.fillStyle = '#1e2d52'; ctx.fillRect(0, 380, W, 8);
      ctx.fillStyle = '#e53935'; ctx.fillRect(0, 346, W, 24); ctx.fillStyle = '#fff'; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('LIVE   방역 브리핑 · 감염자 수와 병상 상황을 계속 전해 드립니다', 24 - (t * 0.5) % 40, 358); ctx.textAlign = 'center';
      return;
    }
    if (mood === 'office') {                                  // 사무실: 창문과 책상
      ctx.fillStyle = '#9ad0f5'; rr(ctx, 90, 60, 250, 190, 14); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 8; ctx.stroke(); ctx.beginPath(); ctx.moveTo(215, 60); ctx.lineTo(215, 250); ctx.moveTo(90, 155); ctx.lineTo(340, 155); ctx.stroke();
      ctx.fillStyle = '#d7b98a'; ctx.fillRect(0, 410, W, 130); ctx.fillStyle = '#fff'; rr(ctx, 620, 80, 220, 140, 10); ctx.fill();
      ctx.fillStyle = '#2a6fdb'; ctx.font = 'bold 26px sans-serif'; ctx.fillText('우리 동네 방역 본부', 730, 150); ctx.font = '40px sans-serif'; ctx.fillText('🏥', 730, 192);
      return;
    }
    if (mood === 'happy') { ctx.font = '110px sans-serif'; ctx.fillText('☀️', 840, 90 + Math.sin(t / 30) * 5); }
    if (mood === 'dead') { ctx.font = '80px sans-serif'; ctx.fillText('🌑', 840, 90); }
    ctx.font = '70px sans-serif'; ctx.globalAlpha = mood === 'dead' ? 0.3 : 0.85;
    [[150, 90], [520, 60], [700, 130]].forEach((c, i) => ctx.fillText('☁️', (c[0] + t * (0.2 + i * 0.1)) % (W + 100) - 50, c[1]));
    ctx.globalAlpha = 1;
    ctx.fillStyle = mood === 'dead' ? '#171b27' : mood === 'panic' ? '#7f8a96' : '#a9d8a0';   // 먼 언덕
    ctx.beginPath(); ctx.ellipse(200, 430, 380, 110, 0, 0, 7); ctx.ellipse(760, 440, 420, 120, 0, 0, 7); ctx.fill();
    ctx.fillStyle = mood === 'dead' ? '#0b0d14' : mood === 'panic' ? '#69737e' : '#86c27a'; ctx.fillRect(0, 450, W, 90);
    ctx.fillStyle = mood === 'dead' ? '#12151f' : 'rgba(255,255,255,.55)';                   // 마을 집들
    [90, 230, 640, 790].forEach((x, i) => { ctx.fillRect(x, 340 - (i % 2) * 20, 80, 110); ctx.fillStyle = mood === 'dead' ? '#12151f' : (i % 2 ? '#f4a261' : '#e76f51'); ctx.beginPath(); ctx.moveTo(x - 8, 340 - (i % 2) * 20); ctx.lineTo(x + 40, 296 - (i % 2) * 20); ctx.lineTo(x + 88, 340 - (i % 2) * 20); ctx.fill(); ctx.fillStyle = mood === 'dead' ? '#12151f' : 'rgba(255,255,255,.55)'; });
    if (icon) { ctx.globalAlpha = mood === 'dead' ? 0.25 : 0.9; ctx.font = '120px sans-serif'; ctx.fillText(icon, 480, 190); ctx.globalAlpha = 1; }
    if (mood === 'panic' || mood === 'dead') {
      ctx.strokeStyle = 'rgba(200,215,235,.6)'; ctx.lineWidth = 2;
      drops.forEach(d => { d.y += d.v; if (d.y > H) { d.y = -10; d.x = Math.random() * W; } ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 5, d.y + 16); ctx.stroke(); });
    }
    if (mood === 'happy') { ctx.font = '26px sans-serif'; for (let i = 0; i < 6; i++) ctx.fillText('✨', (i * 170 + t * 0.6) % W, 250 + Math.sin(t / 20 + i) * 30); }
  }

  // ---------- 재생 ----------
  // lines: [{who:'seojin'|'leader'|'haneul'|'mina'|'' (해설), face:'smile|happy|neutral|worry|sad|shock', text}]
  // opt: { bg:'happy|worry|panic|dead|office', icon:'🏥', cast:['seojin', ...] }
  function play(lines, opt) {
    opt = opt || {};
    return new Promise(resolve => {
      const root = document.createElement('div'); root.className = 'vn';
      root.innerHTML = '<div class="vnWrap"><canvas width="' + W + '" height="' + H + '"></canvas>' +
        '<button class="vnSkip">건너뛰기 ⏭</button><div class="vnBox"><div class="vnName"></div><div class="vnText"></div>' +
        '<div class="vnNext">▼ 클릭 / Enter</div></div></div>';
      document.body.append(root);
      const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
      const nameEl = root.querySelector('.vnName'), textEl = root.querySelector('.vnText'), nextEl = root.querySelector('.vnNext');
      let i = 0, shown = 0, t = 0, raf = 0, done = false;
      const cast = (opt.cast || []).slice();
      lines.forEach(l => { if (l.who && !cast.includes(l.who)) cast.push(l.who); });

      function setLine() {
        const l = lines[i]; shown = 0;
        nameEl.textContent = l.who ? CHARS[l.who].name : ''; nameEl.style.display = l.who ? 'inline-block' : 'none';
        nextEl.style.visibility = 'hidden';
      }
      function advance() {
        const l = lines[i];
        if (shown < l.text.length) { shown = l.text.length; return; }
        i++; i < lines.length ? setLine() : end();
      }
      function end() {
        if (done) return; done = true;
        cancelAnimationFrame(raf); document.removeEventListener('keydown', onKey); root.remove(); resolve();
      }
      function onKey(e) {
        if (e.key === 'Escape') { e.preventDefault(); end(); }
        else if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); advance(); }
      }
      function frame() {
        t++; const l = lines[i];
        if (shown < l.text.length) shown = Math.min(l.text.length, shown + 1); else nextEl.style.visibility = 'visible';
        textEl.textContent = l.text.slice(0, shown);
        drawBg(ctx, opt.bg || 'happy', opt.icon, t);
        cast.forEach((k, n) => {
          const x = W * (cast.length === 1 ? 0.5 : cast.length === 2 ? 0.3 + n * 0.4 : 0.2 + n * 0.3);
          drawChar(ctx, x, 470, CHARS[k], k === l.who ? (l.face || 'smile') : 'neutral', t, k === l.who);
        });
        raf = requestAnimationFrame(frame);
      }
      root.addEventListener('click', e => { if (!e.target.classList.contains('vnSkip')) advance(); });
      root.querySelector('.vnSkip').onclick = end;
      document.addEventListener('keydown', onKey);
      setLine(); frame();
    });
  }

  return { play, CHARS, drawChar };
})();
