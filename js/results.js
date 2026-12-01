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

  // ---------- 일상 회복 컷씬: 시설별 일러스트 (이모티콘 없음) ----------
  // keys = 그 시설과 관련된 정책. 하나라도 썼으면 일상이 회복된 모습, 아니면 회복이 늦어진 모습을 보여 준다.
  const PANELS = [
    { id: 'school', keys: ['dist'], chars: ['w_teacher', 'haneul'], good: '교실에 아이들의 웃음소리가 돌아왔어요. 거리두기로 접촉을 줄인 덕분입니다.', bad: '학교는 오랫동안 문을 닫아야 했습니다. 접촉 줄이기가 부족했어요.' },
    { id: 'hospital', keys: ['bed', 'treat'], chars: ['mina'], good: '병상에 여유가 생기자 의료진도 숨을 돌립니다. 병상 확충과 치료제가 큰 힘이 되었어요.', bad: '병원은 한계까지 몰렸습니다. 병상을 늘리거나 치료제를 쓰는 선택지가 있었어요.' },
    { id: 'health', keys: ['test', 'vacc', 'mask'], chars: ['w_hcw'], good: '검사와 접종 줄이 줄어들며 보건소가 한가해졌어요. 조기 발견과 면역이 마을을 지켰습니다.', bad: '보건소는 감염자를 놓쳤습니다. 검사와 백신, 마스크 캠페인이 곡선을 눌렀을 거예요.' },
    { id: 'diner', keys: ['dist'], chars: ['w_diner', 'w_cafe'], good: '식당과 카페에 손님이 돌아와 다시 북적입니다. 일찍 곡선을 누른 덕분에 영업 제한도 짧았어요.', bad: '식당가는 감염 확산 때문에 오래 문을 닫았습니다.' },
    { id: 'shops', keys: ['mask', 'dist'], chars: ['w_mart', 'w_pharm'], good: '마트와 약국에 손님이 안심하고 찾아옵니다. 위생 수칙이 자리 잡았어요.', bad: '상가는 불안 속에 손님이 줄었습니다. 마스크와 위생 안내가 부족했어요.' },
    { id: 'leisure', keys: ['dist'], chars: ['w_trainer'], good: '헬스장이 다시 열리고 공원에도 사람들이 돌아왔어요. 위험한 곳부터 단계적으로 제한한 덕분입니다.', bad: '헬스장은 오랫동안 문을 닫았고, 공원도 한산했습니다.' },
    { id: 'company', keys: ['remote'], chars: ['w_office'], good: '재택근무로 출퇴근 접촉이 줄었고, 일상 복귀도 부드러웠어요.', bad: '사무실 집단 감염이 이어졌습니다. 재택근무를 쓸 수도 있었어요.' },
    { id: 'subway', keys: ['transit', 'travel'], chars: ['w_staff'], good: '승강장의 혼잡이 풀리고 승객들이 간격을 두고 줄을 섭니다. 이동 관리가 효과를 냈어요.', bad: '출퇴근 시간 승강장은 늘 붐볐습니다. 외부 유입과 혼잡을 줄일 정책이 있었어요.' },
    { id: 'city', keys: ['grant', 'income', 'debt'], chars: ['w_clerk'], good: '재난지원금과 소득 지원, 부채 구제가 주민들에게 큰 힘이 되었어요. 경제도 서서히 회복됩니다.', bad: '경제 회복이 더뎠습니다. 지원 정책이 필요했을지도 몰라요.' }
  ];

  function used(G, keys) {
    return keys.some(k => k === 'bed' ? G.policy.bedsBought > 0 : k === 'debt' ? G.policy.debtBought > 0 : k === 'grant' ? G.grantsUsed > 0 : (G.policy.used[k] || 0) > 0);
  }

  function cutscenes(G, back) {
    const list = G.collapsed ? [{ dead: true }] : PANELS;
    let i = 0;
    const n = UI().make('');
    UI().show(n);
    function render() {
      const p = list[i];
      let id, good, text, title, chars = p.chars, quote = '';
      if (p.dead) { const c = FT.COLLAPSE_SCENE; id = 'dead'; good = false; text = c.lines.map(l => l.text).join(' '); title = c.title; }
      else {
        const b = FT.Map.get(p.id); id = p.id; good = used(G, p.keys);
        title = b.name + (good ? ' — 일상 회복' : ' — 회복 지연'); text = good ? p.good : p.bad;
        const w = FT.Workers.forBuilding(p.id)[0];                                    // 그 시설 사람의 마지막 반응
        if (w) { const r = FT.Workers.react(w, G); quote = '<p class="worker ' + r.mood + '"><span class="who">' + w.name + '</span><span class="say">“' + r.text + '”</span></p>'; }
      }
      n.innerHTML = '<h2>' + title + ' (' + (i + 1) + '/' + list.length + ')</h2><canvas class="sceneCanvas"></canvas><p>' + text + '</p>' + quote +
        '<div class="row right"><button class="alt" id="cBack">결과로</button><button class="alt" id="cPrev"' + (i ? '' : ' disabled') +
        '>◀ 이전</button><button id="cNext"' + (i + 1 < list.length ? '' : ' disabled') + '>다음 ▶</button></div>';
      FT.Cutscene.play(n.querySelector('canvas'), { id, good, chars });
      n.querySelector('#cBack').onclick = back;
      n.querySelector('#cPrev').onclick = () => { i--; render(); };
      n.querySelector('#cNext').onclick = () => { i++; render(); };
    }
    render();
  }

  return { scene, show };
})();
