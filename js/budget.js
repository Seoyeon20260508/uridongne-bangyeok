// budget.js — 예산 패널: 보유 예산, 하루 수입·유지비, 정책별 소모 예산, 예산이 버티는 일수
globalThis.FT = globalThis.FT || {};

FT.Budget = (function () {
  const fmt = v => (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1);

  function calc(G) {
    const income = FT.INCOME * G.econ / 100, cost = FT.upkeep(G.policy), net = income - cost;
    return { income, cost, net, runway: net < 0 ? G.budget / -net : Infinity };
  }

  // 정책 하나를 바꾸면 하루 순이익과 버티는 일수가 어떻게 되는지 (버튼 설명용)
  function after(G, key, lv) {
    const pol = Object.assign({}, G.policy); pol[key] = lv;
    const net = FT.INCOME * G.econ / 100 - FT.upkeep(pol);
    return '바꾸면 하루 ' + fmt(net) + (net < 0 ? ', 예산 약 ' + Math.floor(G.budget / -net) + '일 버팀' : ', 예산 안정');
  }

  // 정책 창 맨 위에 붙이는 한 줄 요약
  function line(G) {
    const c = calc(G);
    return '<div class="budgetLine">💰 보유 예산 <b>' + G.budget.toFixed(0) + '</b> · 하루 ' + fmt(c.net) + ' (수입 +' + c.income.toFixed(1) + ' / 유지비 −' + c.cost.toFixed(1) + ')' +
      (c.runway < 999 ? ' · <b class="warnTxt">약 ' + Math.floor(c.runway) + '일 뒤 바닥</b>' : '') + '</div>';
  }

  // 오른쪽 예산 카드
  function html(G) {
    const c = calc(G), rows = [];
    Object.keys(FT.POLICIES).forEach(k => {
      const d = FT.POLICIES[k], lv = G.policy[k];
      if (lv > 0 && d.upkeep[lv] > 0) rows.push('<div class="brow"><span>' + d.icon + ' ' + d.name + ' <small>' + d.levels[lv] + '</small></span><b>−' + d.upkeep[lv].toFixed(1) + '/일</b></div>');
    });
    const pct = Math.max(0, Math.min(100, G.budget / 250 * 100));
    const state = G.budget < 20 ? 'low' : c.runway < 15 ? 'mid' : 'ok';
    return '<h3>💰 예산 <small>정책을 켜면 매일 이만큼 빠져나갑니다</small></h3>' +
      '<div class="bigBudget ' + state + '"><span class="num">' + G.budget.toFixed(0) + '</span><span class="net">하루 ' + fmt(c.net) + '</span></div>' +
      '<div class="bbar"><i class="' + state + '" style="width:' + pct.toFixed(0) + '%"></i></div>' +
      '<div class="brow"><span>세수 수입 <small>경제 지수 ' + G.econ.toFixed(0) + '</small></span><b class="plus">+' + c.income.toFixed(1) + '/일</b></div>' +
      (rows.join('') || '<div class="brow"><span><small>유지비가 드는 정책이 없습니다</small></span><b>0/일</b></div>') +
      '<div class="brow total"><span>하루 유지비 합계</span><b>−' + c.cost.toFixed(1) + '/일</b></div>' +
      '<div class="brow"><span>' + (c.runway === Infinity ? '지금 정책을 유지해도 예산이 줄지 않습니다' : '이대로면 예산이 바닥나기까지') + '</span><b class="' + (c.runway < 15 ? 'warnTxt' : '') + '">' +
      (c.runway === Infinity ? '안정' : '약 ' + Math.floor(c.runway) + '일') + '</b></div>' +
      '<div class="brow"><small>1회성: 병상 +' + FT.BED.add + ' (' + FT.BED.cost + ') · 재난지원금 (' + FT.GRANT.cost + ') · 부채 구제 (' + FT.DEBT.cost + ')</small></div>';
  }

  return { calc, line, html, after };
})();
