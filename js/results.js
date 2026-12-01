// results.js — 단계 전환 이벤트 씬, 결과 화면, 일상 회복 컷씬
globalThis.FT = globalThis.FT || {};

FT.Results = (function () {
  const UI = () => FT.UI;

  // ---------- 단계 전환 이벤트 씬: 비주얼노벨 대사 → 요약 카드 ----------
  async function scene(sc, G, info, extra) {
    const pick = extra || [];
    await FT.VN.play(sc.lines.concat(pick), { bg: sc.bg, icon: sc.icon, cast: sc.cast });
    return new Promise(resolve => {
      const n = UI().make(
        '<h2>' + sc.icon + ' ' + sc.title + '</h2>' +
        '<p><span class="stat">감염자 <b>' + Math.round(FT.infected(G.state)) + '</b></span>' +
        '<span class="stat">누적 사망 <b>' + Math.round(G.state.D) + '</b></span>' +
        (info ? '<span class="stat">방역 효과 <b>' + Math.round(FT.reduction(G) * 100) + '%</b> 감염 감소</span>' : '') + '</p>' +
        '<p class="lesson">💡 ' + sc.lesson + '</p><div class="row right"><button id="sNext">계속 ▶</button></div>');
      UI().show(n);
      const go = () => { document.removeEventListener('keydown', onKey); UI().hide(); resolve(); };
      const onKey = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } };
      document.addEventListener('keydown', onKey);
      n.querySelector('#sNext').onclick = go;
    });
  }

  // ---------- 결과 화면 ----------
  function show(G) {
    const r = FT.result(G);
    const n = UI().make(
      '<h2>📊 결과</h2><div class="row"><div class="rank">' + r.rank + '</div><div>' +
      (G.collapsed ? '<b>마을이 무너졌습니다.</b> 곡선을 누르지 못하면 의료 체계는 버틸 수 없습니다.'
                   : '<b>종합 ' + r.total + '점</b> — 사망 억제 ' + Math.round(r.deathScore) + ' (40%) · 경제 유지 ' + Math.round(r.econScore) + ' (35%) · 의료·형평 ' + Math.round(r.careScore) + ' (25%)') + '</div></div>' +
      '<p><span class="stat">🦠 누적 감염자 <b>' + r.infected + '명</b> (정책 없을 때 ' + r.baseInfected + '명)</span>' +
      '<span class="stat">🕯️ 사망자 <b>' + r.deaths + '명</b> (정책 없을 때 ' + r.baseDeaths + '명)</span>' +
      '<span class="stat">📈 최고 동시 감염자 <b>' + r.peak + '명</b> (' + r.peakDay + '일째)</span>' +
      '<span class="stat">🛏️ 병상 초과 <b>' + r.overflowDays + '일</b></span>' +
      '<span class="stat">💉 백신 면역 <b>' + r.vaccinated + '명</b></span>' +
      '<span class="stat">📈 평균 경제 지수 <b>' + r.econAvg.toFixed(0) + '</b></span>' +
      '<span class="stat">📉 경제 손실 <b>' + r.econLoss.toFixed(1) + '일치</b></span>' +
      '<span class="stat">💰 남은 예산 <b>' + r.budget.toFixed(0) + '</b></span></p>' +
      '<div class="resCharts"><div><b>감염 곡선</b><canvas id="rInf"></canvas></div><div><b>중증자와 병상</b><canvas id="rSev"></canvas></div></div>' +
      '<p style="font-size:12px"><span style="color:#aab4c0">━</span> 기본 곡선(정책 없음) &nbsp; <span style="color:#d6361b">━</span> 개선된 곡선(내 결과)</p>' +
      '<div class="row right">' + (G.collapsed ? '' : '<button class="alt" id="rVoices">🗣️ 구성원의 이야기</button>') + '<button class="alt" id="rScene">🎬 일상 회복 컷씬</button><button id="rAgain">🔁 다시 하기</button></div>');
    UI().show(n);
    const beds = FT.effects(G.policy).beds;
    const common = { xMax: Math.max(60, G.day), series: null };
    const mk = key => [{ data: G.baseHist.map(h => h[key]), color: '#aab4c0' },
                       { data: G.hist.map(h => h[key]), color: key === 'inf' ? '#d6361b' : '#8e24aa', fill: 'rgba(214,54,27,.10)' }];
    FT.Chart.draw(n.querySelector('#rInf'), { xMax: common.xMax, series: mk('inf') });
    FT.Chart.draw(n.querySelector('#rSev'), { xMax: common.xMax, minY: beds * 1.3, series: mk('i2'),
      hline: { y: beds, label: '병상 ' + beds } });
    n.querySelector('#rAgain').onclick = () => location.reload();
    const rv = n.querySelector('#rVoices'); if (rv) rv.onclick = () => FT.Voices.open(G, () => show(G));
    n.querySelector('#rScene').onclick = () => cutscenes(G, () => show(G));
  }

  // ---------- 일상 회복 컷씬: 시설별 일러스트 (상태·대사는 endings.js 가 플레이 기록에서 계산) ----------
  function cutscenes(G, back) {
    const list = G.collapsed ? [{ dead: true }] : FT.Endings.build(G);
    let i = 0;
    const n = UI().make('');
    UI().show(n);
    function render() {
      const p = list[i];
      let id, good, text, title, chars = p.chars, quote = '', state = '';
      if (p.dead) { const c = FT.COLLAPSE_SCENE; id = 'dead'; good = false; text = c.lines.map(l => l.text).join(' '); title = c.title; }
      else {
        id = p.id; good = p.good; state = p.state; title = p.title + '';  text = p.text;
        if (p.quote) quote = '<p class="worker ' + p.quote.mood + '"><span class="who">' + p.quote.name + '</span><span class="say">“' + p.quote.text + '”</span></p>';
      }
      n.innerHTML = '<h2>' + title + ' (' + (i + 1) + '/' + list.length + ')</h2><canvas class="sceneCanvas"></canvas><p>' + text + '</p>' + quote +
        '<div class="row right"><button class="alt" id="cBack">결과로</button><button class="alt" id="cPrev"' + (i ? '' : ' disabled') +
        '>◀ 이전</button><button id="cNext"' + (i + 1 < list.length ? '' : ' disabled') + '>다음 ▶</button></div>';
      FT.Cutscene.play(n.querySelector('canvas'), { id, good, chars, state });
      n.querySelector('#cBack').onclick = back;
      n.querySelector('#cPrev').onclick = () => { i--; render(); };
      n.querySelector('#cNext').onclick = () => { i++; render(); };
    }
    render();
  }

  return { scene, show };
})();
