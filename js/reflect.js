// reflect.js — 단계 전환 컷씬에 끼우는 "이번 단계에 실제로 한 일" 대사 (같은 평가여도 선택에 따라 대사가 달라진다)
globalThis.FT = globalThis.FT || {};

FT.Reflect = (function () {
  const L = (face, text) => ({ who: 'seojin', face, text });

  // 단계가 끝나기 직전(advancePhase 호출 전)에 부른다. 최대 2줄을 돌려준다.
  function build(G) {
    const m = G.phaseMark, days = Math.max(1, G.day - m.day), used = k => (G.policy.used[k] || 0) - ((m.used && m.used[k]) || 0);
    const over = G.overflowDays - m.over, econAvg = (G.econSum - m.econSum) / days;
    const cand = [];                                     // { w: 우선순위, line }
    if (over > 0) cand.push({ w: 5, line: L('worry', '이번 단계에는 중증 환자가 병상보다 많은 날이 ' + over + '일이나 있었어요. 병상 확충이나 접촉 줄이기가 필요했습니다.') });
    else if (G.phase >= 1) cand.push({ w: 2, line: L('smile', '이번 단계는 병상이 한 번도 모자라지 않았어요. 의료진이 한숨 돌렸습니다.') });
    const dist = used('dist');
    if (dist >= days * 0.6) cand.push({ w: 4, line: L('neutral', '거리두기를 ' + dist + '일 동안 이어 갔어요. 접촉은 줄었지만 가게와 학교의 부담도 커졌습니다.') });
    else if (dist === 0) cand.push({ w: 3, line: L('worry', '이번 단계에는 거리두기를 하루도 쓰지 않았어요. 접촉을 줄일 수단이 비어 있었습니다.') });
    if (used('test') === 0) cand.push({ w: 3, line: L('worry', '검사·격리는 쓰지 않았어요. 숨은 감염자를 찾지 못해 퍼지는 속도를 놓칠 수 있습니다.') });
    else if (used('test') >= days * 0.6) cand.push({ w: 3, line: L('happy', '검사·격리를 ' + used('test') + '일간 꾸준히 이어 간 덕에 숨은 전파자를 많이 찾아냈어요.') });
    if (G.phase >= 1 && used('vacc') > 0) cand.push({ w: 3, line: L('smile', '백신 접종을 ' + used('vacc') + '일간 이어 가면서 면역을 가진 주민이 늘고 있어요.') });
    if (econAvg < 72) cand.push({ w: 4, line: L('worry', '이번 단계 평균 경제 지수는 ' + Math.round(econAvg) + '이에요. 방역 못지않게 생계도 챙겨야 합니다.') });
    else if (econAvg >= 90) cand.push({ w: 2, line: L('smile', '평균 경제 지수 ' + Math.round(econAvg) + '으로 일상이 크게 흔들리지 않았어요.') });
    if (G.budget < 20) cand.push({ w: 4, line: L('worry', '예산이 ' + Math.round(G.budget) + '밖에 남지 않았어요. 다음 단계의 정책을 고르기가 빠듯하겠네요.') });
    // 우선순위가 높은 3개 중 2개를 무작위로 골라, 비슷한 상황에서도 매번 같지 않게 한다
    cand.sort((a, b) => b.w - a.w);
    const top = cand.slice(0, 3);
    for (let i = top.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [top[i], top[j]] = [top[j], top[i]]; }
    return top.slice(0, 2).map(c => c.line);
  }

  // 컷씬 마지막 대사 앞에 끼워 넣은 새 장면 객체
  function inject(sc, extra) {
    if (!extra.length) return sc;
    return Object.assign({}, sc, { lines: sc.lines.slice(0, -1).concat(extra, sc.lines.slice(-1)) });
  }

  return { build, inject };
})();
