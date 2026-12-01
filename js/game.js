// game.js — 게임 상태 G, 하루 진행, 예측 곡선
globalThis.FT = globalThis.FT || {};

FT.MAX_DAY = 120;

FT.newGame = function () {
  const st = FT.newState();
  const G = {
    day: 0, state: st, policy: FT.newPolicy(),
    budget: 0, econ: 100, boost: 0, econSum: 0, econLoss: 0,
    phase: 0, phaseStarts: [0], phaseDay: 0, phaseOverflow: 0, declineStreak: 0, prevInf: FT.infected(st),
    grades: [], collapsed: false, ended: false, grantsUsed: 0, news: {}, overflowDays: 0, peakInf: 0, peakDay: 0, burst: 0, lockDays: 0, strictDays: 0, fatigueSum: 0, econMin: 100,
    base: { state: FT.cloneState(st) }, hist: [], baseHist: [], events: []
  };
  G.hist.push(FT.snap(G.state, G));
  G.baseHist.push(FT.snap(G.base.state));
  G.committed = FT.levels(G.policy);
  G.phaseMark = FT.mark(G);
  return G;
};

// 단계 시작 시점 기록: 단계 종료 요약(summary.js)에서 그 단계 동안의 변화를 계산할 때 쓴다
FT.mark = function (G) {
  return { day: G.day, cum: G.state.cum, D: G.state.D, baseCum: G.base.state.cum, baseD: G.base.state.D,
           over: G.overflowDays, econSum: G.econSum, used: Object.assign({}, G.policy.used) };
};

FT.snap = function (s, G) {
  return { inf: FT.infected(s), i2: s.I2, active: FT.active(s), D: s.D, econ: G ? G.econ : 100 };
};

// 예측용 복제 (기록 배열 없이)
FT.cloneG = function (G) {
  const c = Object.assign({}, G);
  c.state = FT.cloneState(G.state);
  c.policy = Object.assign({}, G.policy, { used: Object.assign({}, G.policy.used) });
  c.base = null; c.hist = null; c.baseHist = null; c.events = null;
  return c;
};

// 켜고 끄는 정책 단계만 뽑은 사본 (구매한 병상·부채 구제는 제외)
FT.levels = function (pol) {
  const o = {}; Object.keys(FT.POLICIES).forEach(k => { o[k] = pol[k]; }); return o;
};
FT.sameLevels = function (a, b) { return Object.keys(FT.POLICIES).every(k => a[k] === b[k]); };

FT.stepDay = function (G) {
  const P = FT.POLICIES;
  const eff = FT.effects(G.policy);
  G.state = FT.step(G.state, eff);
  // 외부 유입: 평소에는 하루 평균 importRate 명, 실제 게임에서는 가끔 한꺼번에 들어오는 사건이 생긴다(예측에는 반영하지 않음)
  G.burst = 0;
  if (G.base && G.day >= 6 && Math.random() < 0.07) {
    G.burst = 3 + Math.floor(Math.random() * 6);
    if (G.events) G.events.push('[' + (G.day + 1) + '일] 이웃 도시에서 감염자 ' + G.burst + '명 유입…이동 제한 논란!');
  }
  FT.addImports(G.state, (FT.P.importRate + G.burst) * eff.importMult);
  FT.fatigueStep(G.policy);
  G.fatigueSum += G.policy.fatigue; if (G.policy.dist >= 3) G.lockDays++;
  if (G.policy.dist >= 2) G.strictDays++;
  G.day++; G.phaseDay++;
  if (G.state.overflow) { G.phaseOverflow++; G.overflowDays++; }
  if (FT.infected(G.state) > G.peakInf) { G.peakInf = FT.infected(G.state); G.peakDay = G.day; }
  // 연속 감소 일수 (최고치 단계 종료 판정용)
  const inf = FT.infected(G.state);
  G.declineStreak = inf < G.prevInf ? G.declineStreak + 1 : 0;
  G.prevInf = inf;
  // 경제와 예산
  FT.econStep(G);
  G.econSum += G.econ; if (G.econ < G.econMin) G.econMin = G.econ;
  G.econLoss += Math.max(0, 100 - G.econ) / 100;
  G.budget += FT.INCOME * G.econ / 100 - FT.upkeep(G.policy);
  for (const k of Object.keys(P)) if (G.policy[k] > 0) G.policy.used[k] = (G.policy.used[k] || 0) + 1;
  if (G.budget < 0) {                       // 예산 소진: 유지비가 드는 정책 모두 중단
    G.budget = 0;
    for (const k of Object.keys(P)) G.policy[k] = 0;
    if (G.events) G.events.push('[' + G.day + '일] 예산이 바닥나 모든 정책이 중단되었습니다!');
  }
  G.committed = FT.levels(G.policy);        // 마지막으로 시간을 흘려 보낸 시점의 정책 = '현상 유지' 기준
  FT.News.check(G);
  if (FT.Workers) FT.Workers.accumulate(G);
  // 정책 없는 가상 마을(비교용)
  if (G.base) {
    G.base.state = FT.step(G.base.state, FT.noPolicyEff());
    FT.addImports(G.base.state, FT.P.importRate + G.burst);
    G.baseHist.push(FT.snap(G.base.state));
    G.hist.push(FT.snap(G.state, G));
  }
};

// 정책을 유지했을 때의 예상 곡선. levels 를 주면 그 정책 단계로 바꿔서 예측한다.
FT.forecast = function (G, levels) {
  const c = FT.cloneG(G);
  if (levels) Object.assign(c.policy, levels);
  const out = [];
  while (c.day < FT.MAX_DAY) { FT.stepDay(c); out.push(FT.snap(c.state, c)); }
  return out;
};

// 건물별 정책 구매 (병상, 지원금)
FT.buyBed = function (G) {
  if (G.policy.bedsBought >= FT.BED.max) return '병상을 더 늘릴 수 없습니다.';
  if (G.budget < FT.BED.cost) return '예산이 부족합니다.';
  G.budget -= FT.BED.cost; G.policy.bedsBought++;
  return null;
};
FT.giveGrant = function (G) {
  if (G.budget < FT.GRANT.cost) return '예산이 부족합니다.';
  G.budget -= FT.GRANT.cost; G.boost += FT.GRANT.boost; G.grantsUsed++;
  (G.grantLog = G.grantLog || []).push({ day: G.day, phase: G.phase });
  return null;
};
FT.buyDebt = function (G) {
  if (G.policy.debtBought >= FT.DEBT.max) return '부채 구제는 더 시행할 수 없습니다.';
  if (G.budget < FT.DEBT.cost) return '예산이 부족합니다.';
  G.budget -= FT.DEBT.cost; G.policy.debtBought++;
  return null;
};
