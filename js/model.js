// model.js — 감염병 구획 모델 (S, E1, E2, I1, I2, R, D, V) — 하루 단위
globalThis.FT = globalThis.FT || {};

FT.P = {
  N: 5000,        // 마을 인구
  beta: 0.034,    // 전파 확률 (접촉 1회당)
  c0: 12,         // 하루 평균 접촉 수
  dE1: 3,         // E1 → E2 기간(일): 전파력 없는 잠복기
  dE2: 2,         // E2 → I 기간(일): 증상 전 전파 가능 잠복기
  dI1: 7,         // 경증 회복 기간
  dI2: 8,         // 중증 입원 기간
  pSevere: 0.2,   // 중증 비율
  hospContact: 0.3, // 입원 중증자의 전파력(격리돼 있어 낮음)
  cfrBed: 0.14,   // 병상이 있을 때 중증 사망률
  cfrNoBed: 0.7,  // 병상이 없을 때 중증 사망률
  beds0: 100,     // 기본 병상 용량
  seed: 6,        // 처음 감염자 수
  importRate: 0.5 // 이웃 도시에서 하루 평균 들어오는 감염자 수(이동 제한으로 줄일 수 있음)
};

FT.newState = function () {
  const P = FT.P;
  return { S: P.N - P.seed, E1: 2, E2: 2, I1: 2, I2: 0, R: 0, D: 0, V: 0,
           cum: P.seed, newInf: 0, newDead: 0, overflow: false };
};

FT.cloneState = function (s) { return Object.assign({}, s); };

// eff: {contactMult, betaMult, isolation, vaccRate, severeMult, deathMult, beds}
FT.step = function (s, eff) {
  const P = FT.P;
  // 1) 백신: S → V
  const vacc = Math.min(s.S, eff.vaccRate * P.N);
  const S1 = s.S - vacc;
  // 2) 신규 감염 (유효 감염자 = 격리되지 않은 E2·I1 + 입원 중 I2)
  const infectious = (s.E2 + s.I1) * (1 - eff.isolation) + s.I2 * P.hospContact;
  const lambda = Math.min(1, P.beta * eff.betaMult * P.c0 * eff.contactMult * infectious / P.N);
  const newE = S1 * lambda;
  // 3) 구획 이동
  const e1out = s.E1 / P.dE1;
  const e2out = s.E2 / P.dE2;
  const p = Math.min(1, P.pSevere * eff.severeMult);
  const i1out = s.I1 / P.dI1;
  const i2out = s.I2 / P.dI2;
  // 4) 중증 사망: 병상이 부족하면 초과분의 사망률이 높다
  const inBed = Math.min(s.I2, eff.beds);
  const noBed = s.I2 - inBed;
  const cfr = s.I2 > 0
    ? (inBed * P.cfrBed + noBed * P.cfrNoBed) * eff.deathMult / s.I2 : 0;
  const dead = i2out * Math.min(1, cfr);
  return {
    S: S1 - newE,
    E1: s.E1 + newE - e1out,
    E2: s.E2 + e1out - e2out,
    I1: s.I1 + e2out * (1 - p) - i1out,
    I2: s.I2 + e2out * p - i2out,
    R: s.R + i1out + i2out - dead,
    D: s.D + dead,
    V: s.V + vacc,
    cum: s.cum + newE,
    newInf: newE, newDead: dead,
    overflow: s.I2 > eff.beds
  };
};

// 외부 유입: 감염자 n명이 마을에 들어와 E1(잠복 초기)이 된다
FT.addImports = function (s, n) {
  n = Math.min(n, s.S);
  s.S -= n; s.E1 += n; s.cum += n; s.newInf += n;
};

FT.noPolicyEff = function () {
  return { contactMult: 1, importMult: 1, betaMult: 1, isolation: 0, vaccRate: 0,
           severeMult: 1, deathMult: 1, beds: FT.P.beds0 };
};

// 활성 감염자(E1+E2+I1+I2), 감염 곡선용 값
FT.active = function (s) { return s.E1 + s.E2 + s.I1 + s.I2; };
FT.infected = function (s) { return s.I1 + s.I2; };

// 실효재생산수 Rt: 감염자 한 명이 평균 몇 명을 감염시키는가
FT.rt = function (s, eff) {
  const P = FT.P;
  const p = Math.min(1, P.pSevere * eff.severeMult);
  const dur = P.dE2 * (1 - eff.isolation) + (1 - p) * P.dI1 * (1 - eff.isolation)
            + p * P.dI2 * P.hospContact;
  return P.beta * eff.betaMult * P.c0 * eff.contactMult * (s.S / P.N) * dur;
};
