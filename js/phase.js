// phase.js — 4단계 진행, 방역 효과 평가, 전체 사망 이벤트, 최종 점수
globalThis.FT = globalThis.FT || {};

FT.PHASES = [
  { key: 'initial', name: '초기', grant: 119, desc: '감염자가 아직 적은 시기. 빠른 대응이 가장 저렴합니다.' },
  { key: 'mid',     name: '중기', grant: 79, desc: '감염자가 늘기 시작하는 시기. 곡선의 기울기를 꺾어야 합니다.' },
  { key: 'peak',    name: '최고치', grant: 79, desc: '감염 정점. 병상 용량을 넘지 않게 곡선을 눌러야 합니다.' },
  { key: 'late',    name: '말기', grant: 59, desc: '감소기. 일상과 경제를 회복시킬 시간입니다.' }
];

// 현재 단계를 끝낼 때가 되었는가?
FT.phaseDone = function (G) {
  const frac = FT.active(G.state) / FT.P.N;
  switch (G.phase) {
    case 0: return frac >= 0.005 || G.phaseDay >= 15;
    case 1: return frac >= 0.03 || G.phaseDay >= 25;
    case 2: return (G.phaseDay >= 10 && G.declineStreak >= 5) || G.phaseDay >= 30;
    default: return G.phaseDay >= 25 || (G.phaseDay >= 10 && FT.active(G.state) < 3)
                    || G.day >= FT.MAX_DAY;
  }
};

// 방역 효과 평가: 정책 없는 마을 대비 누적 감염 감소율 + 병상 초과 일수
FT.reduction = function (G) {
  const seed = FT.P.seed;
  const baseNew = G.base.state.cum - seed;
  if (baseNew <= 0) return 0;
  return Math.max(0, Math.min(1, 1 - (G.state.cum - seed) / baseNew));
};

FT.grade = function (G) {
  const r = FT.reduction(G), over = G.phaseOverflow;
  if (r >= 0.5 && over <= 2) return 'good';
  if (r < 0.2 || over >= 8) return 'poor';
  return 'ok';
};

// 단계를 넘긴다. 반환값: { idx(전환 번호 0~3), grade, collapse }
FT.advancePhase = function (G) {
  const idx = G.phase;
  if (idx >= 3) { G.ended = true; return { idx: 3, grade: null, collapse: false }; }
  const grade = FT.grade(G);
  G.grades.push(grade);
  let collapse = false;
  if (idx === 2 && G.grades[1] === 'poor' && G.grades[2] === 'poor') {
    collapse = true; G.collapsed = true; G.ended = true;
  }
  G.phase++; G.phaseStarts.push(G.day); G.phaseDay = 0; G.phaseOverflow = 0; G.phaseMark = FT.mark(G);
  return { idx, grade, collapse };
};

// 퀴즈 점수(0~100)에 따른 예산 지급: 80점 이상 ×1.5, 미만 ×0.7
FT.grantAmount = function (phaseIdx, score) {
  return Math.round(FT.PHASES[phaseIdx].grant * (score >= 80 ? 1.5 : 0.7));
};
FT.grantBudget = function (G, score) {
  const amount = FT.grantAmount(G.phase, score);
  G.budget += amount;
  return amount;
};

// 마을 전멸 엔딩: 남은 모든 주민이 사망
FT.applyCollapse = function (G) {
  const s = G.state;
  s.D += s.S + s.E1 + s.E2 + s.I1 + s.I2 + s.V + s.R;
  s.S = s.E1 = s.E2 = s.I1 = s.I2 = s.V = s.R = 0;
  s.cum = FT.P.N;
  G.hist.push(FT.snap(s, G));
};

// 최종 결과 계산
FT.result = function (G) {
  const days = Math.max(1, G.day);
  const baseD = G.base.state.D;
  const deathScore = G.collapsed ? 0 : Math.max(0, Math.min(100, 100 * (1 - G.state.D / Math.max(1, baseD))));
  const econAvg = G.econSum / days;
  const econScore = Math.max(0, Math.min(100, (econAvg - 65) / 30 * 100));
  // 의료·형평: 병상 초과, 3단계 봉쇄(시민 자유·생계 부담), 정책 피로가 쌓일수록 감점
  const careScore = Math.max(0, Math.min(100, 100 - 5 * G.overflowDays - 1.2 * G.lockDays - 50 * G.fatigueSum / days));
  const total = G.collapsed ? 0 : Math.round(0.4 * deathScore + 0.35 * econScore + 0.25 * careScore);
  const rank = G.collapsed ? 'F' : total >= 88 ? 'S' : total >= 75 ? 'A' : total >= 60 ? 'B' : total >= 40 ? 'C' : 'D';
  return { deaths: Math.round(G.state.D), baseDeaths: Math.round(baseD), deathScore, econScore, careScore, econAvg,
           infected: Math.round(G.state.cum), baseInfected: Math.round(G.base.state.cum),     // 누적 감염자(처음 감염자 포함)
           peak: Math.round(G.peakInf), peakDay: G.peakDay, overflowDays: G.overflowDays,
           recovered: Math.round(G.state.R + G.state.V * 0), vaccinated: Math.round(G.state.V),
           econLoss: G.econLoss, budget: G.budget, total, rank };
};
