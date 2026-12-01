// summary.js — 단계 종료 효과 요약: 그 단계 동안 쓴 정책이 무엇을 바꿨는지 보여 준다
globalThis.FT = globalThis.FT || {};

FT.Summary = (function () {
  // 단계가 끝나는 순간(advancePhase 호출 전)에 계산한다
  function build(G) {
    const m = G.phaseMark, P = FT.POLICIES;
    const days = Math.max(1, G.day - m.day);
    const newInf = Math.round(G.state.cum - m.cum), baseInf = Math.round(G.base.state.cum - m.baseCum);
    const newDead = Math.round(G.state.D - m.D), baseDead = Math.round(G.base.state.D - m.baseD);
    const over = G.overflowDays - m.over;
    const econAvg = (G.econSum - m.econSum) / days;
    const rows = [];
    Object.keys(P).forEach(k => {
      const d = (G.policy.used[k] || 0) - (m.used[k] || 0);
      if (d <= 0) return;
      const lv = Math.max(1, G.policy[k]);
      rows.push({ name: P[k].icon + ' ' + P[k].name, days: d, text: FT.effectText(k, lv, false) });
    });
    if (G.policy.bedsBought) rows.push({ name: '🛏️ 병상 확충', days: 0, text: '중증 병상 ' + FT.effects(G.policy).beds + '개 확보' });
    return { phase: G.phase, days, newInf, baseInf, newDead, baseDead, over, econAvg, rows,
             saved: Math.max(0, baseInf - newInf), tired: G.policy.fatigue || 0, budget: G.budget, tip: tip(G, over, econAvg, rows) };
  }

  // "왜 이런 결과가 나왔는가" 한 문장
  function tip(G, over, econAvg, rows) {
    if (!rows.length) return '이 단계에는 시행한 정책이 없어 감염이 그대로 퍼졌습니다. 초기에는 비용이 낮은 검사·마스크 캠페인부터 시작해 보세요.';
    if (over > 0) return '중증자가 병상을 넘은 날이 ' + over + '일 있었습니다. 곡선을 누르는 정책과 함께 병상 확충·치료제를 준비하면 사망을 크게 줄일 수 있습니다.';
    if ((G.policy.fatigue || 0) >= 0.5) return '강한 제한이 오래 이어져 시민 피로가 쌓였습니다. 피로가 높으면 거리두기 효과가 줄어드니, 감염이 줄면 단계를 낮추세요.';
    if (econAvg < 65) return '경제 지수가 평균 ' + Math.round(econAvg) + '까지 내려갔습니다. 소득 지원·부채 구제·재택근무로 방역 비용의 충격을 나눌 수 있습니다.';
    return '병상 여력과 경제를 지키면서 감염을 눌렀습니다. 방역과 일상의 균형이 잘 맞은 단계입니다.';
  }

  // 요약 패널을 띄우고 「계속」을 누르면 끝나는 Promise
  function show(s) {
    return new Promise(resolve => {
      const name = FT.PHASES[s.phase].name;
      const rows = s.rows.map(r => '<tr><td>' + r.name + '</td><td>' + (r.days ? r.days + '일' : '—') + '</td><td>' + r.text + '</td></tr>').join('');
      const n = FT.UI.make(
        '<h2>📋 ' + name + ' 단계 효과 요약 <small>(' + s.days + '일)</small></h2>' +
        '<p><span class="stat">🦠 신규 감염 <b>' + s.newInf + '명</b> <small>(정책 없으면 ' + s.baseInf + '명)</small></span>' +
        '<span class="stat">🕯️ 신규 사망 <b>' + s.newDead + '명</b> <small>(정책 없으면 ' + s.baseDead + '명)</small></span>' +
        '<span class="stat">🛡️ 예방한 감염 <b>' + s.saved + '명</b></span>' +
        '<span class="stat">📈 평균 경제 <b>' + Math.round(s.econAvg) + '</b></span></p>' +
        (rows ? '<table class="sumtab"><tr><th>정책</th><th>시행</th><th>효과</th></tr>' + rows + '</table>' : '') +
        '<p class="lesson">💡 ' + s.tip + '</p><div class="row right"><button id="sumNext">다음 퀴즈로 ▶</button></div>');
      FT.UI.show(n);
      const go = () => { document.removeEventListener('keydown', onKey); FT.UI.hide(); resolve(); };
      const onKey = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      document.addEventListener('keydown', onKey);
      n.querySelector('#sumNext').onclick = go;
    });
  }

  return { build, show };
})();
