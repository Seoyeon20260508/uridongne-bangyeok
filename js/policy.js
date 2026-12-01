// policy.js — 정책 데이터, 효과 계산, 비용, 경제
globalThis.FT = globalThis.FT || {};

// 정책별 단계 목록(levels)과 단계별 수치. unlock = 사용 가능해지는 날.
FT.POLICIES = {
  dist: { name: '거리두기', icon: '🧍', max: 3, unlock: 0,
    levels: ['해제', '1단계: 모임 제한', '2단계: 영업시간 제한', '3단계: 이동 제한(봉쇄 수준)'],
    contact: [1, 0.86, 0.68, 0.5], econ: [1, 0.92, 0.72, 0.45], upkeep: [0, 1, 2.5, 4] },
  test: { name: '검사·격리', icon: '🧪', max: 2, unlock: 0,
    levels: ['없음', '선별 검사', '대규모 검사·역학 추적'],
    iso: [0, 0.2, 0.4], upkeep: [0, 1, 2.2] },
  vacc: { name: '백신 접종', icon: '💉', max: 2, unlock: 25,
    levels: ['중단', '고위험군 우선 접종', '전 국민 접종'],
    rate: [0, 0.005, 0.011], upkeep: [0, 1.5, 3.2] },
  mask: { name: '마스크·위생 캠페인', icon: '😷', max: 1, unlock: 0,
    levels: ['없음', '캠페인 실시'], beta: [1, 0.88], upkeep: [0, 0.3] },
  remote: { name: '재택근무', icon: '💻', max: 1, unlock: 0,
    levels: ['없음', '재택근무 권고'], contact: [1, 0.94], upkeep: [0, 0.5] },
  treat: { name: '치료제 보급', icon: '💊', max: 1, unlock: 40,
    levels: ['없음', '치료제 투여'], severe: [1, 0.7], death: [1, 0.6], upkeep: [0, 1.2] },
  transit: { name: '대중교통 운행 중단', icon: '🚇', max: 1, unlock: 0,
    levels: ['정상 운행', '운행 중단'], contact: [1, 0.9], econ: [1, 0.9], upkeep: [0, 1.5] },
  travel: { name: '국내 이동 제한', icon: '🧳', max: 1, unlock: 0,
    levels: ['없음', '지역 간 이동 제한'], contact: [1, 0.94], econ: [1, 0.93], imports: [1, 0.3], upkeep: [0, 1.2] },
  income: { name: '실직·휴업자 소득 지원', icon: '🧾', max: 1, unlock: 0,
    levels: ['없음', '소득 지원 지급'], relief: [0, 0.5], upkeep: [0, 2.5] }
};

// 난이도: 모든 유지비를 1.35배로 (정책 효과는 위 표에서 약하게 조정함)
Object.keys(FT.POLICIES).forEach(k => { FT.POLICIES[k].upkeep = FT.POLICIES[k].upkeep.map(v => +(v * 1.35).toFixed(1)); });

FT.BED = { cost: 30, add: 50, max: 6 };
FT.GRANT = { cost: 45, boost: 20 };   // 재난지원금: 전 국민 대상, 1회
FT.DEBT = { cost: 30, relief: 0.15, max: 2 };   // 부채 구제: 정책으로 인한 경제 하락을 15%씩 영구 완화
FT.INCOME = 3.5;         // 경제 지수 100일 때 하루 세수

FT.newPolicy = function () {
  return { dist: 0, test: 0, vacc: 0, mask: 0, remote: 0, treat: 0, transit: 0, travel: 0, income: 0,
           bedsBought: 0, debtBought: 0, fatigue: 0, used: {} };
};

FT.isUnlocked = function (key, day) { return day >= FT.POLICIES[key].unlock; };

// 정책 효과를 쉬운 말로: "접촉 14% 감소 · 경제 8% 하락 · 하루 유지비 1.4"
FT.effectText = function (key, lv, withCost) {
  const d = FT.POLICIES[key];
  if (lv <= 0) return '효과 없음';
  const cut = v => Math.round((1 - v) * 100) + '%';
  const parts = [];
  if (d.contact) parts.push('접촉 ' + cut(d.contact[lv]) + ' 감소');
  if (d.econ) parts.push('경제 ' + cut(d.econ[lv]) + ' 하락');
  if (d.imports) parts.push('외부 유입 ' + cut(d.imports[lv]) + ' 감소');
  if (d.iso) parts.push('증상 전 전파자 ' + Math.round(d.iso[lv] * 100) + '% 격리');
  if (d.rate) parts.push('하루 약 ' + Math.round(d.rate[lv] * FT.P.N) + '명 접종 (주민의 ' + (d.rate[lv] * 100).toFixed(1) + '%)');
  if (d.beta) parts.push('감염 확률 ' + cut(d.beta[lv]) + ' 감소');
  if (d.severe) parts.push('중증 전환 ' + cut(d.severe[lv]) + ' 감소', '중증 사망 ' + cut(d.death[lv]) + ' 감소');
  if (d.relief) parts.push('방역 경제 피해 ' + Math.round(d.relief[lv] * 100) + '% 완화');
  if (key === 'remote') parts.push('거리두기 경제 피해 35% 완화');
  if (withCost && d.upkeep[lv]) parts.push('하루 유지비 ' + d.upkeep[lv]);
  return parts.join(' · ');
};

// 현재 정책 → 모델에 넣을 효과값
FT.effects = function (pol) {
  const L = FT.POLICIES;
  // 정책 피로: 강한 제한이 오래 이어지면 시민이 지쳐 접촉 줄이기 효과가 최대 55%까지 줄어든다
  const raw = L.dist.contact[pol.dist] * L.remote.contact[pol.remote] * L.transit.contact[pol.transit] * L.travel.contact[pol.travel];
  return {
    contactMult: 1 - (1 - raw) * (1 - 0.55 * (pol.fatigue || 0)),
    importMult: L.travel.imports[pol.travel],
    betaMult: L.mask.beta[pol.mask],
    isolation: L.test.iso[pol.test],
    vaccRate: L.vacc.rate[pol.vacc],
    severeMult: L.treat.severe[pol.treat],
    deathMult: L.treat.death[pol.treat],
    beds: FT.P.beds0 + FT.BED.add * pol.bedsBought
  };
};

// 집에 머무는 주민 비율(0~1): 접촉 줄이기 정책이 강할수록 많은 주민이 집에 머문다
FT.stayRatio = function (pol) { return 1 - Math.min(1, FT.effects(pol).contactMult * 1.1); };

// 하루 유지비
FT.upkeep = function (pol) {
  const L = FT.POLICIES;
  return L.dist.upkeep[pol.dist] + L.test.upkeep[pol.test] + L.vacc.upkeep[pol.vacc]
       + L.mask.upkeep[pol.mask] + L.remote.upkeep[pol.remote] + L.treat.upkeep[pol.treat]
       + L.transit.upkeep[pol.transit] + L.travel.upkeep[pol.travel] + L.income.upkeep[pol.income];
};

// 정책 단계를 바꿀 수 있는가? 가능하면 null, 불가능하면 이유 문장을 돌려준다.
FT.canSet = function (G, key, level) {
  const def = FT.POLICIES[key];
  if (level < 0 || level > def.max) return '선택할 수 없는 단계입니다.';
  if (!FT.isUnlocked(key, G.day)) return def.name + '은(는) ' + def.unlock + '일 이후에 사용할 수 있습니다.';
  const next = Object.assign({}, G.policy, { [key]: level });
  if (level > G.policy[key]) {            // 남은 전체 기간 동안 유지할 수 있어야 선택 가능
    const left = Math.max(0, FT.MAX_DAY - G.day), net = FT.INCOME * G.econ / 100 - FT.upkeep(next);
    if (net < 0 && G.budget + net * left < 0)
      return '끝까지 유지할 수 없어 선택할 수 없습니다. (하루 ' + net.toFixed(1) + ' × 남은 ' + left + '일 = ' + (net * left).toFixed(0) + ', 보유 예산 ' + G.budget.toFixed(0) + ')';
  }
  return null;
};

// 경제 지수 한 걸음: 목표값으로 서서히 이동
FT.econStep = function (G) {
  const L = FT.POLICIES, pol = G.policy, s = G.state;
  let policyEcon = L.dist.econ[pol.dist] * L.transit.econ[pol.transit] * L.travel.econ[pol.travel];
  // 재택근무(35%), 소득 지원(50%), 부채 구제(회당 15%)가 정책으로 인한 경제 피해를 각각 줄임
  const keep = (1 - (pol.remote ? 0.35 : 0)) * (1 - L.income.relief[pol.income]) * (1 - FT.DEBT.relief * pol.debtBought);
  policyEcon += (1 - policyEcon) * (1 - keep);
  const drag = Math.min(0.5, 2.5 * FT.infected(s) / FT.P.N + 2 * s.D / FT.P.N);
  const target = 100 * policyEcon * (1 - drag) + G.boost;
  G.econ += (Math.min(110, target) - G.econ) * 0.2;
  G.boost *= 0.93;
};

// 정책 피로 한 걸음: 제한이 강할수록 빨리 쌓이고, 풀면 천천히 회복된다
FT.fatigueStep = function (pol) {
  const level = pol.dist + pol.transit + pol.travel + 0.5 * pol.remote;
  const f = pol.fatigue || 0;
  pol.fatigue = Math.max(0, Math.min(1, level >= 1.5 ? f + 0.004 * level : f - (level > 0 ? 0.006 : 0.015)));
};
