// variants.js — 플레이어의 정책 성향에 따라 단계 전환 컷씬의 첫 대사를 바꾼다 (평가 ok·poor 장면)
// 성향: none(무대응) / lock(강한 제한) / care(검사·접종·방역 수칙) / support(생계 지원) / mix(그 외, 원래 대사 유지)
globalThis.FT = globalThis.FT || {};

FT.Variants = (function () {
  // 단계가 끝나기 직전(advancePhase 전)에 부른다
  function style(G) {
    const m = G.phaseMark, days = Math.max(1, G.day - m.day);
    const u = k => (G.policy.used[k] || 0) - ((m.used && m.used[k]) || 0);
    const all = ['dist', 'test', 'vacc', 'mask', 'remote', 'transit', 'travel', 'income'].reduce((t, k) => t + u(k), 0);
    const spent = !!(G.grantLog && G.grantLog.some(x => x.phase === G.phase));
    if (all === 0 && !spent) return 'none';
    if (u('dist') >= days * 0.6 && (G.policy.dist >= 2 || u('transit') > 0 || u('travel') > 0)) return 'lock';
    if (u('income') >= days * 0.6 || (spent && u('dist') < days * 0.3)) return 'support';
    if (u('test') + u('vacc') + u('mask') >= days * 0.8 && u('dist') < days * 0.6) return 'care';
    return 'mix';
  }

  // [전환 번호][평가][성향] → 첫 대사 (seojin)
  const T = {
    '0_ok': {
      none: '아직 아무 정책도 쓰지 않았는데 확진자가 조금씩 늘고 있어요. 지금부터 시작해도 늦지 않았습니다.',
      lock: '일찍부터 접촉을 강하게 줄였는데도 확진자가 조금씩 늘고 있어요. 제한만으로는 한계가 있나 봅니다.',
      care: '검사와 방역 수칙으로 대응했지만 확진자가 조금씩 늘고 있어요. 접촉을 줄이는 수단도 함께 필요해요.',
      support: '생계 지원에 힘을 썼지만 확진자가 조금씩 늘고 있어요. 방역 정책도 함께 챙겨야 합니다.' },
    '0_poor': {
      none: '아무 대응도 하지 않은 사이 감염이 마을 곳곳에 퍼졌어요! 숨은 감염자가 많을 겁니다.',
      lock: '강한 제한을 걸었는데도 감염이 퍼졌어요! 검사로 숨은 감염자를 찾지 못한 탓일지도 몰라요.',
      care: '검사는 했지만 접촉을 줄이지 못해 감염이 마을 곳곳에 퍼졌어요. 숨은 감염자가 많을 겁니다.',
      support: '지원에 예산을 쓰는 동안 방역이 비어 감염이 마을 곳곳에 퍼졌어요!' },
    '1_ok': {
      none: '이번 단계에도 정책 없이 버텼어요. 병원은 아직 버티지만 곧 한계가 올 거예요.',
      lock: '강한 제한으로 증가세를 늦췄지만 시민들이 지쳐 가요. 오래 유지하기는 어렵습니다.',
      care: '검사와 접종이 효과를 내고 있지만 접촉이 줄지 않아 병상이 빠르게 차고 있어요.',
      support: '지원으로 생계는 버티고 있지만 방역이 부족해 응급실이 점점 차고 있어요.' },
    '1_poor': {
      none: '아무 정책 없이 맞은 중기예요. 감염이 폭발해 병상이 순식간에 찼습니다!',
      lock: '강한 제한에도 감염이 폭발했어요! 어딘가 새어 나가는 곳이 있나 봐요.',
      care: '검사만으로는 폭발하는 감염을 막지 못했어요. 병상이 빠르게 차고 있습니다!',
      support: '지원 정책만으로는 감염을 막지 못했어요. 병상이 순식간에 찼습니다!' },
    '2_ok': {
      none: '정책 없이 정점을 지났어요. 간신히 버텼지만 희생이 컸습니다.',
      lock: '봉쇄에 가까운 제한으로 정점을 넘었어요. 대신 경제와 시민의 피로가 컸습니다.',
      care: '검사와 접종 덕에 정점은 넘겼지만 희생이 적지 않았어요.',
      support: '지원 덕에 생계는 지켰지만 정점에서 희생이 컸어요.' },
    '2_poor': {
      none: '아무 대응 없이 정점을 맞았어요. 의료 체계가 한계를 넘었습니다.',
      lock: '강한 제한을 걸고도 정점을 누르지 못했어요. 병상이 너무 모자랐습니다.',
      care: '검사와 접종만으로는 정점을 감당하지 못했어요. 병상이 한계를 넘었습니다.',
      support: '생계 지원에 집중했지만 정점에서 의료 체계가 무너지고 있어요.' }
  };

  // 첫 대사를 성향에 맞는 대사로 교체한 장면 (해당 없으면 그대로)
  function apply(sc, idx, grade, st) {
    const t = T[idx + '_' + grade], text = t && t[st];
    if (!text) return sc;
    const first = { who: 'seojin', face: grade === 'poor' ? 'shock' : 'worry', text };
    return Object.assign({}, sc, { lines: [first].concat(sc.lines.slice(1)) });
  }

  return { style, apply };
})();
