// ui.js — 모달, 상단 지표, 곡선, 구획 패널, 건물 정책 창, 도움말
globalThis.FT = globalThis.FT || {};

FT.UI = (function () {
  const $ = id => document.getElementById(id);
  const modal = $('modal'), box = $('modalBox');

  // ---------- 모달 ----------
  function show(node) {
    box.innerHTML = '';
    box.append(node);
    modal.hidden = false;
    box.scrollTop = 0;
    return node;
  }
  function hide() { modal.hidden = true; FT.Cutscene.stop(); box.innerHTML = ''; }
  const isOpen = () => !modal.hidden;
  function make(html) { const d = document.createElement('div'); d.innerHTML = html; return d; }

  // ---------- 상단 지표 ----------
  const COMP = [
    ['S', '감수성', '아직 감염되지 않은 사람', '#43a047', s => s.S],
    ['E1', '잠복 초기', '감염됐지만 전파력이 없는 시기', '#ffd54f', s => s.E1],
    ['E2', '잠복 후기', '증상 전이지만 전파가 가능한 시기', '#ffb300', s => s.E2],
    ['I1', '경증', '가볍게 앓는 감염자', '#f4511e', s => s.I1],
    ['I2', '중증', '입원이 필요한 감염자', '#8e24aa', s => s.I2],
    ['R', '회복', '회복해 면역을 얻은 사람', '#90a4ae', s => s.R],
    ['V', '백신 면역', '백신으로 면역을 얻은 사람', '#29b6f6', s => s.V],
    ['D', '사망', '사망한 사람', '#333', s => s.D]
  ];

  function refresh(G, fc, fc2) {
    const eff = FT.effects(G.policy), s = G.state;
    const net = FT.INCOME * G.econ / 100 - FT.upkeep(G.policy);
    $('hDay').textContent = '📅 ' + G.day + '일';
    const hb = $('hBudget');
    const bc = FT.Budget.calc(G);
    hb.textContent = '💰 예산 ' + G.budget.toFixed(0) + ' · 하루 ' + (net >= 0 ? '+' : '') + net.toFixed(1) + (bc.runway < 999 ? ' · 약 ' + Math.floor(bc.runway) + '일 남음' : '');
    hb.className = 'chip big' + (G.budget < 20 || bc.runway < 15 ? ' bad blink' : '');
    $('hEcon').textContent = '📈 경제 ' + G.econ.toFixed(0);
    $('hEcon').className = 'chip' + (G.econ < 60 ? ' bad' : '');
    $('hTired').textContent = '😮‍💨 피로 ' + Math.round((G.policy.fatigue || 0) * 100) + '%';
    $('hTired').className = 'chip' + ((G.policy.fatigue || 0) >= 0.5 ? ' bad' : '');
    $('hDead').textContent = '🕯️ ' + Math.round(s.D) + '명';
    const rt = FT.rt(s, eff);
    $('hRt').textContent = 'Rt ' + rt.toFixed(2) + (rt > 1 ? ' (확산)' : ' (감소)');
    $('hRt').className = 'chip ' + (rt > 1 ? 'bad' : 'good');
    $('phasebar').innerHTML = FT.PHASES.map((p, i) =>
      '<div class="step ' + (i < G.phase ? 'done' : i === G.phase ? 'now' : '') + '">' + (i + 1) + '. ' + p.name + '</div>').join('');
    $('comp').innerHTML = '<h3>주민 상태 <small>(마을 ' + FT.P.N + '명)</small></h3>' + COMP.map(c =>
      '<div class="crow" title="' + c[2] + '"><b>' + c[0] + '</b><span class="lab">' + c[1] + '</span>' +
      '<span class="bar"><i style="width:' + (c[4](s) / FT.P.N * 100).toFixed(1) + '%;background:' + c[3] + '"></i></span>' +
      '<span class="num">' + Math.round(c[4](s)) + '</span></div>').join('');
    $('budget').innerHTML = FT.Budget.html(G);
    $('log').innerHTML = '<h3>📺 뉴스 속보</h3>' + FT.News.html(G.events);
    $('picked').innerHTML = pickedHtml(G);
    charts(G, fc, fc2);
  }

  function charts(G, fc, fc2) {
    const hist = G.hist, last = hist[hist.length - 1];
    const fcInf = fc ? [last.inf].concat(fc.map(f => f.inf)) : [];
    const fcSev = fc ? [last.i2].concat(fc.map(f => f.i2)) : [];
    const fc2Inf = fc2 ? [last.inf].concat(fc2.map(f => f.inf)) : null;
    const fc2Sev = fc2 ? [last.i2].concat(fc2.map(f => f.i2)) : null;
    const NEW = '#1e6fd9';                                   // 정책을 바꿨을 때 예상(파란 점선)
    const common = { xMax: FT.MAX_DAY, nowX: G.day, vlines: G.phaseStarts.slice(1) };
    FT.Chart.draw($('chartInf'), Object.assign({ series: [
      { data: G.baseHist.map(h => h.inf), color: '#c3ccd6', width: 2 },
      { data: fcInf, x0: G.day, color: '#f4511e', dash: [6, 4], label: '예상', labelAt: Math.min(fcInf.length - 1, 25) }]
      .concat(fc2Inf ? [{ data: fc2Inf, x0: G.day, color: NEW, dash: [2, 3], width: 3 }] : [])
      .concat([{ data: hist.map(h => h.inf), color: '#d6361b', fill: 'rgba(214,54,27,.12)', label: '지금까지', labelAt: Math.max(0, hist.length - 1 - 12) }]) }, common));
    FT.Chart.draw($('chartSev'), Object.assign({ minY: FT.effects(G.policy).beds * 1.3,
      hline: { y: FT.effects(G.policy).beds, label: '병상 ' + FT.effects(G.policy).beds },
      series: [
        { data: fcSev, x0: G.day, color: '#b36bd1', dash: [6, 4], over: FT.effects(G.policy).beds, label: '예상', labelAt: Math.min(fcSev.length - 1, 25) }]
        .concat(fc2Sev ? [{ data: fc2Sev, x0: G.day, color: NEW, dash: [2, 3], width: 3 }] : [])
        .concat([{ data: hist.map(h => h.i2), color: '#8e24aa', fill: 'rgba(142,36,170,.12)', over: FT.effects(G.policy).beds }]) }, common));
    if (fc) {
      const a = FT.Explain.analyze(G, fc2 || fc);
      $('infSum').innerHTML = FT.Explain.infText(G, a) + (fc2 ? ' <small>(정책 변경 기준)</small>' : '');
      $('sevSum').className = 'gsum' + (a.overDay != null ? ' warn' : ' ok');
      $('sevSum').innerHTML = FT.Explain.sevText(G, a);
    }
    $('chartNote').innerHTML = fc2 ? '<span class="dot fc"></span>현상 유지 시 예상 &nbsp; <span class="dot nw"></span><b>정책 변경 시 예상</b>' : '<span class="dot fc"></span>현상 유지 시 예상 (정책을 바꾸면 파란 점선이 나타납니다)';
  }

  // ---------- 마을 맵 아래: 지금 선택한 정책 ----------
  function pickedHtml(G) {
    const P = FT.POLICIES, rows = [];
    Object.keys(P).forEach(k => {
      const lv = G.policy[k], d = P[k], was = G.committed ? G.committed[k] : lv;
      if (lv > 0) rows.push('<span class="tag' + (lv !== was ? ' new' : '') + '">' + d.icon + ' ' + d.name + ' · ' + d.levels[lv] + (d.upkeep[lv] ? ' <small>−' + d.upkeep[lv] + '/일</small>' : '') + '</span>');
      else if (was > 0) rows.push('<span class="tag off">' + d.icon + ' ' + d.name + ' 해제 예정</span>');
    });
    const p = G.policy, buy = [];
    if (p.bedsBought) buy.push('🛏️ 병상 +' + p.bedsBought * FT.BED.add);
    if (p.debtBought) buy.push('🤝 부채 구제 ' + p.debtBought + '회');
    if (G.grantsUsed) buy.push('🎁 재난지원금 ' + G.grantsUsed + '회');
    return '<h3>🗂️ 선택한 정책 <small>하루 유지비 −' + FT.upkeep(p).toFixed(1) + ' · 파란 테두리 = 새로 바꾼 것</small></h3>' +
      '<div class="tags">' + (rows.join('') || '<span class="none">아직 시행 중인 정책이 없습니다. 건물을 눌러 정책을 골라 보세요.</span>') + '</div>' +
      (buy.length ? '<div class="tags buy">' + buy.map(b => '<span class="tag">' + b + '</span>').join('') + '</div>' : '');
  }

  // ---------- 정책 설명 ----------
  const effectText = (key, lv) => FT.effectText(key, lv, true);   // 쉬운 말 효과 설명 (policy.js)

  // ---------- 정책 창 (건물 창·포괄적 정책 창 공용) ----------
  // keys: 이 창에서 조정하는 정책 키 목록 / extra: 설명 아래에 넣을 HTML(선택)
  function openPolicies(title, intro, keys, G, onChange, extra, bindExtra) {
    const node = make('');
    function render() {
      let h = '<h2>' + title + '</h2>' + FT.Budget.line(G) + '<p>' + intro + '</p>' + (extra || '');
      keys.forEach(key => { h += policyHtml(key, G); });
      h += '<p class="msg" id="pmsg"></p><div class="row right"><button id="pClose">닫기</button></div>';
      node.innerHTML = h;
      node.querySelector('#pClose').onclick = hide;
      if (FT.Workers) FT.Workers.paint(node);
      if (bindExtra) bindExtra(node);
      node.querySelectorAll('[data-k]').forEach(btn => btn.onclick = () => {
        const key = btn.dataset.k, lv = +btn.dataset.l;
        const err = FT.canSet(G, key, lv);
        if (err) { node.querySelector('#pmsg').textContent = err; return; }
        G.policy[key] = lv;
        FT.News.policy(G, key, lv);
        onChange(); render();
      });
      const act = (sel, fn) => { const x = node.querySelector(sel); if (x) x.onclick = () => {
        const err = fn(G); if (err) { node.querySelector('#pmsg').textContent = err; return; } onChange(); render(); }; };
      act('#bBed', g => { const e = FT.buyBed(g); if (!e) FT.News.push(g, '병원, 중증 병상 ' + FT.BED.add + '개 추가 확충'); return e; });
      const gb = node.querySelector('#bGrant');
      if (gb) gb.onclick = async () => {
        if (G.budget < FT.GRANT.cost) { node.querySelector('#pmsg').textContent = '예산이 부족합니다.'; return; }
        if (!(await FT.Guard.confirmGrant(G))) return;      // 연속 지급이면 확인
        FT.giveGrant(G); FT.News.push(G, '정부, 전 국민 재난지원금 지급…소비 회복 기대');
        FT.Fx.coinBurst(FT.Map.BUILDINGS);                  // 건물마다 돈이 솟는 효과
        hide(); onChange();                                 // 효과가 보이도록 창을 닫는다
      };
      act('#bDebt', g => { const e = FT.buyDebt(g); if (!e) FT.News.push(g, '자영업·가계 부채 구제 시행…대출 상환 유예'); return e; });
    }
    render(); show(node);
  }

  const workersHtml = (b, G) => (FT.Workers ? FT.Workers.panelHtml(b, G) : '');

  function openBuilding(b, G, onChange) {
    if (b.group === 'dist') {                 // 포괄적 정책(거리두기)의 영향을 받는 시설
      const lv = G.policy.dist;
      openPolicies(b.icon + ' ' + b.name, b.tip, [], G, onChange, workersHtml(b, G) +
        '<div class="pol"><h4>🧍 현재 거리두기: ' + FT.POLICIES.dist.levels[lv] + '</h4><small>이 시설은 포괄적 정책의 거리두기 단계를 따릅니다. ' +
        '개별 시설을 따로 조정하지 않고 「포괄적 정책」에서 한 번에 정합니다.</small>' +
        '<button id="bGlobal">🏘️ 포괄적 정책 열기</button></div>',
        n => { n.querySelector('#bGlobal').onclick = () => openGlobal(G, onChange); });
      return;
    }
    openPolicies(b.icon + ' ' + b.name, b.tip, b.pol, G, onChange, (b.info ? b.info(G) : '') + workersHtml(b, G));
  }

  // 여러 시설이 함께 따르는 정책: 거리두기
  function openGlobal(G, onChange) {
    openPolicies('🏘️ 포괄적 정책', '학교·식당가·상가·체육·여가 시설이 모두 같은 거리두기 단계를 따릅니다. 한 번에 정하세요. ' +
      '지하철역·구청·병원·보건소·회사의 특수 정책은 해당 건물을 눌러 시행합니다.', ['dist'], G, onChange);
  }

  function policyHtml(key, G) {
    if (key === 'bed') {
      const beds = FT.effects(G.policy).beds;
      return '<div class="pol"><h4>🛏️ 병상 확충 (현재 ' + beds + '병상)</h4><small>중증자(I2)가 병상을 넘으면 사망률이 크게 오릅니다. 1회성 비용, 최대 ' +
        FT.BED.max + '회.</small><button id="bBed"' + (G.policy.bedsBought >= FT.BED.max ? ' disabled' : '') +
        '>+' + FT.BED.add + '병상 (비용 ' + FT.BED.cost + ')</button></div>';
    }
    if (key === 'grant') {
      return '<div class="pol"><h4>🎁 전 국민 재난지원금</h4><small>모든 국민에게 지급해 경제 지수를 일시적으로 +' + FT.GRANT.boost +
        ' 끌어올립니다. 1회성 비용 ' + FT.GRANT.cost + '. (지금까지 ' + G.grantsUsed + '회)</small><button id="bGrant">지원금 지급 (비용 ' + FT.GRANT.cost + ')</button></div>';
    }
    if (key === 'debt') {
      return '<div class="pol"><h4>🤝 부채 구제</h4><small>자영업자·가계의 대출 상환을 유예해 방역으로 인한 경제 하락을 ' + (FT.DEBT.relief * 100) +
        '%씩 영구히 줄입니다. 1회성 비용, 최대 ' + FT.DEBT.max + '회. (지금까지 ' + G.policy.debtBought + '회)</small><button id="bDebt"' +
        (G.policy.debtBought >= FT.DEBT.max ? ' disabled' : '') + '>부채 구제 시행 (비용 ' + FT.DEBT.cost + ')</button></div>';
    }
    const d = FT.POLICIES[key], open = FT.isUnlocked(key, G.day);
    let h = '<div class="pol"><h4>' + d.icon + ' ' + d.name + '</h4><small>' +
      (open ? effectText(key, G.policy[key]) : '🔒 ' + d.unlock + '일 이후에 사용할 수 있습니다') + '</small><div class="row">';
    for (let lv = 0; lv <= d.max; lv++) {
      h += '<button class="lv' + (G.policy[key] === lv ? ' on' : '') + '" data-k="' + key + '" data-l="' + lv + '"' +
        (!open && lv > 0 ? ' disabled' : '') + ' title="' + effectText(key, lv) + ' / ' + FT.Budget.after(G, key, lv) + '">' + d.levels[lv] +
        (d.upkeep[lv] ? ' (−' + d.upkeep[lv] + '/일)' : '') + '</button>';
    }
    return h + '</div></div>';
  }

  // ---------- 도움말 ----------
  function openHelp() {
    const n = make('<h2>❓ 용어 도움말</h2>' + COMP.map(c =>
      '<p><b style="color:' + c[3] + '">' + c[0] + '</b> ' + c[1] + ' — ' + c[2] + '</p>').join('') +
      '<p><b>흐름</b>: S → E1 → E2 → I1(경증) 또는 I2(중증) → R 또는 D. 백신은 S → V.</p>' +
      '<p><b>전파 확률 β</b>: 접촉 한 번당 감염될 확률 / <b>접촉 수 c</b>: 하루 평균 만나는 사람 수</p>' +
      '<p><b>Rt</b>: 감염자 1명이 평균 몇 명을 감염시키는가. 1보다 작으면 감소합니다.</p>' +
      '<p><b>병상 용량</b>: 중증자를 받을 수 있는 병상 수. 넘으면 사망률이 오릅니다.</p>' +
      '<p><b>Flatten the curve</b>: 곡선의 정점을 낮춰 병상선을 넘지 않게 하는 것.</p>' +
      '<div class="row right"><button id="hClose">닫기</button></div>');
    n.querySelector('#hClose').onclick = hide;
    show(n);
  }

  return { $, show, hide, isOpen, make, refresh, openBuilding, openGlobal, openHelp };
})();
