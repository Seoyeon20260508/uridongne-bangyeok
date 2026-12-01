// explain.js — 예측 곡선 분석: 그래프 아래 한 줄 설명(①)과 진행 전 악화 경고(②)가 함께 쓴다
globalThis.FT = globalThis.FT || {};

FT.Explain = (function () {
  const PH_MAX = [15, 25, 30, 25];                       // 단계별 최대 일수 (phase.js 의 종료 조건과 같다)

  // fc: FT.forecast 결과(내일부터). horizon 일 안의 변화를 요약한다.
  function analyze(G, fc, horizon) {
    const beds = FT.effects(G.policy).beds, s = G.state;
    const nowInf = FT.infected(s), nowI2 = s.I2;
    const win = fc.slice(0, horizon || fc.length);
    let peakInf = nowInf, peakDay = G.day, peakI2 = nowI2, overDay = null, overDays = 0;
    win.forEach((f, i) => {
      if (f.inf > peakInf) { peakInf = f.inf; peakDay = G.day + i + 1; }
      if (f.i2 > peakI2) peakI2 = f.i2;
      if (f.i2 > beds) { overDays++; if (overDay == null) overDay = G.day + i + 1; }
    });
    const endInf = win.length ? win[win.length - 1].inf : nowInf;
    return { beds, nowInf, nowI2, peakInf, peakDay, peakI2, overDay, overDays, endInf, rising: endInf > nowInf * 1.1 + 5 };
  }

  const n = v => Math.round(v);

  // 그래프 아래에 붙일 쉬운 말 설명
  function infText(G, a) {
    const trend = a.peakDay > G.day ? '앞으로 늘어나 약 ' + a.peakDay + '일째 <b>최대 ' + n(a.peakInf) + '명</b>까지 오를 전망입니다.'
      : '지금이 가장 많은 시기이고 앞으로는 줄어드는 흐름입니다.';
    return '지금 감염된 사람 <b>' + n(a.nowInf) + '명</b>. ' + trend;
  }
  function sevText(G, a) {
    if (a.overDay != null) return '⚠️ 중증자가 병상(' + a.beds + ')을 넘을 전망입니다 — 약 ' + a.overDay + '일째부터 ' + a.overDays + '일간 초과. 병상이 모자라면 사망이 크게 늘어요.';
    return '✅ 지금 중증자 ' + n(a.nowI2) + '명 / 병상 ' + a.beds + '개. 예상 최대 ' + n(a.peakI2) + '명으로 병상 안에서 버팁니다.';
  }

  // 다음 단계 끝까지 지금 정책으로 진행했을 때의 경고 (없으면 null)
  function warning(G) {
    const horizon = Math.max(5, PH_MAX[Math.min(G.phase, 3)] - G.phaseDay);
    const a = analyze(G, FT.forecast(G), horizon), msgs = [];
    if (a.overDay != null) msgs.push('중증자가 병상(' + a.beds + '개)을 넘어 약 <b>' + a.overDay + '일째</b>부터 의료 붕괴가 예상됩니다.');
    return msgs.length ? msgs : null;
  }

  return { analyze, infText, sevText, warning };
})();
