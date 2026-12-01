// chart.js — 간단한 꺾은선 그래프 (현재 시점 T 표시, 병상선, 예측 점선)
globalThis.FT = globalThis.FT || {};

FT.Chart = (function () {
  function niceMax(v) {
    const p = Math.pow(10, Math.floor(Math.log10(Math.max(v, 1))));
    for (const m of [1, 2, 2.5, 5, 10]) if (v <= m * p) return m * p;
    return 10 * p;
  }

  // opt: { xMax, minY, series:[{data, x0, color, dash, width, fill}], hline:{y,label,color},
  //        vlines:[x...], nowX }
  function draw(canvas, opt) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const L = 40, R = 8, T = 10, B = 20, pw = w - L - R, ph = h - T - B;
    let maxY = opt.minY || 10;
    opt.series.forEach(s => s.data.forEach(v => { if (v > maxY) maxY = v; }));
    if (opt.hline && opt.hline.y > maxY) maxY = opt.hline.y;
    maxY = niceMax(maxY * 1.08);
    const X = d => L + d / opt.xMax * pw, Y = v => T + ph - v / maxY * ph;

    ctx.clearRect(0, 0, w, h);
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#6a7a8c'; ctx.strokeStyle = '#e3e9f0'; ctx.lineWidth = 1;
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const v = maxY * i / 4, y = Y(v);
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
      ctx.fillText(Math.round(v), L - 4, y);
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    for (let d = 0; d <= opt.xMax; d += 20) ctx.fillText(d + '일', X(d), h - B + 4);

    (opt.vlines || []).forEach(d => {
      ctx.setLineDash([2, 3]); ctx.strokeStyle = '#b8c4d0';
      ctx.beginPath(); ctx.moveTo(X(d), T); ctx.lineTo(X(d), T + ph); ctx.stroke();
    });

    if (opt.hline) {
      const y = Y(opt.hline.y); ctx.setLineDash([6, 4]); ctx.strokeStyle = opt.hline.color || '#c0392b'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(w - R, y); ctx.stroke();
      ctx.fillStyle = opt.hline.color || '#c0392b'; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
      ctx.fillText(opt.hline.label, L + 4, y - 2);
    }

    opt.series.forEach(s => {
      ctx.setLineDash(s.dash || []); ctx.strokeStyle = s.color; ctx.lineWidth = s.width || 2.5;
      ctx.beginPath();
      s.data.forEach((v, i) => { const x = X((s.x0 || 0) + i), y = Y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
      ctx.stroke();
      if (s.over != null && s.data.length > 1) {        // 기준선(병상)을 넘은 부분을 빨갛게
        ctx.save(); ctx.setLineDash([]); ctx.beginPath(); ctx.rect(L, T, pw, Math.max(0, Y(s.over) - T)); ctx.clip();
        ctx.beginPath(); s.data.forEach((v, i) => { const x = X((s.x0 || 0) + i), y = Y(v); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
        ctx.lineTo(X((s.x0 || 0) + s.data.length - 1), Y(0)); ctx.lineTo(X(s.x0 || 0), Y(0)); ctx.closePath();
        ctx.fillStyle = 'rgba(220,40,40,.45)'; ctx.fill(); ctx.restore();
      }
      if (s.label && s.data.length > 1) {               // 곡선 끝에 이름표
        const li = s.labelAt != null ? s.labelAt : s.data.length - 1, lx = X((s.x0 || 0) + li), ly = Y(s.data[li]);
        ctx.setLineDash([]); ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = s.color;
        ctx.textAlign = lx > w - 80 ? 'right' : 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(s.label, lx + (lx > w - 80 ? -4 : 4), ly - 3);
      }
      if (s.fill && s.data.length > 1) {
        ctx.setLineDash([]); ctx.lineTo(X((s.x0 || 0) + s.data.length - 1), Y(0)); ctx.lineTo(X(s.x0 || 0), Y(0));
        ctx.closePath(); ctx.fillStyle = s.fill; ctx.fill();
      }
    });
    ctx.setLineDash([]);

    if (opt.nowX != null) {
      ctx.strokeStyle = '#1d3557'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(opt.nowX), T); ctx.lineTo(X(opt.nowX), T + ph); ctx.stroke();
      ctx.fillStyle = '#1d3557'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      ctx.fillText('T', X(opt.nowX) + 3, T);
    }
  }

  return { draw };
})();
