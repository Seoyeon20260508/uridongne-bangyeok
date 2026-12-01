// fx.js — 지도 위 효과: 재난지원금을 지급하면 모든 건물에서 동전이 솟아오른다
globalThis.FT = globalThis.FT || {};

FT.Fx = (function () {
  let coins = [];
  const LIFE = 110;                                       // 프레임 수(약 1.8초)

  function coinBurst(buildings) {
    buildings.forEach((b, bi) => {
      for (let i = 0; i < 6; i++) coins.push({
        x: b.x + b.w * (0.2 + 0.6 * Math.random()), y: b.y + b.h * 0.3,
        vx: (Math.random() - 0.5) * 0.8, vy: -(1.3 + Math.random() * 1.4),
        age: -Math.floor(Math.random() * 25 + bi * 2), bill: Math.random() < 0.35, r: 7 + Math.random() * 3 });
    });
  }

  function draw(ctx) {
    coins = coins.filter(c => c.age < LIFE);
    coins.forEach(c => {
      c.age++; if (c.age < 0) return;
      c.x += c.vx; c.y += c.vy; c.vy *= 0.985;
      const a = Math.min(1, (LIFE - c.age) / 30, c.age / 8);
      ctx.save(); ctx.globalAlpha = Math.max(0, a); ctx.translate(c.x, c.y);
      if (c.bill) {                                        // 지폐
        ctx.rotate(Math.sin(c.age / 8) * 0.3);
        ctx.fillStyle = '#7bc27b'; ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(-14, -8, 28, 16, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#1b5e20'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₩', 0, 1);
      } else {                                             // 동전 (빙글 도는 느낌)
        ctx.scale(Math.abs(Math.cos(c.age / 6)) * 0.7 + 0.3, 1);
        ctx.fillStyle = '#ffd54f'; ctx.strokeStyle = '#c79100'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, c.r, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#c79100'; ctx.font = 'bold ' + Math.round(c.r) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('₩', 0, 1);
      }
      ctx.restore();
    });
  }

  return { coinBurst, draw };
})();
