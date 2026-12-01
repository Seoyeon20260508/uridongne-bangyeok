// workers.js — 시설마다 일하는 직업군과 정책에 대한 반응(긍정·부정)
// 반응은 지금의 정책·감염·경제 상태에서 계산한다. 하루마다 '영향 크기'를 모아, 단계가 끝날 때 가장 영향을 많이 받은 사람의 반응을 컷씬에 보여 준다.
globalThis.FT = globalThis.FT || {};

FT.Workers = (function () {
  const R = (score, mood, text) => ({ score, mood, text });   // mood: pos(긍정) / neg(부정) / neu(보통)
  const ctxOf = G => {
    const p = G.policy, s = G.state, N = FT.P.N, beds = FT.effects(p).beds;
    return { p, s, frac: FT.active(s) / N, bedRatio: s.I2 / beds, econ: G.econ, help: (p.income ? 1 : 0) + (p.debtBought ? 0.5 : 0) + (G.boost > 5 ? 0.5 : 0) };
  };

  // 한 사람의 반응을 계산하는 함수들 (c = ctxOf(G))
  const LIST = [
    { id: 'teacher', b: 'school', name: '정 선생님', job: '교사', hair: '#4a3a30', outfit: '#8fb8d8', trim: '#fff', glasses: true, style: 'bob',
      f: c => c.p.dist >= 2 ? R(0.4 + c.p.dist * 0.3, 'neg', '원격수업 준비로 밤을 새우고 있어요. 아이들 얼굴을 못 보니 마음이 무겁습니다.')
        : c.p.dist === 1 ? R(0.3, 'neu', '등교 인원을 나눠 수업하느라 바쁘지만, 그래도 아이들을 만날 수 있어 다행이에요.')
        : c.frac > 0.01 ? R(0.5, 'neg', '교실에서 확진자가 나올까 봐 매일 조마조마합니다.') : R(0.1, 'pos', '교실이 아이들 웃음소리로 가득해요. 이게 일상이죠.') },
    { id: 'student', b: 'school', name: '하늘', job: '학생', char: 'haneul',
      f: c => c.p.dist >= 2 ? R(0.3 + c.p.dist * 0.2, 'neg', '친구들을 못 만나니 너무 답답해요. 집에서 화면만 보니까 수업도 집중이 안 돼요.')
        : c.p.dist === 1 ? R(0.2, 'neu', '반이 나눠서 등교해요. 친구들 절반만 볼 수 있어서 아쉬워요.') : R(0.1, 'pos', '학교에 가서 친구들이랑 점심 먹는 게 제일 좋아요!') },
    { id: 'cafe', b: 'diner', name: '카페 사장 도윤', job: '카페 사장', hair: '#6b4a2f', outfit: '#d9a77c', trim: '#fff', style: 'short',
      f: c => c.p.dist >= 2 ? (c.help >= 1 ? R(0.7, 'neu', '매장 손님은 끊겼지만 소득 지원 덕에 월세는 버티고 있어요. 이게 없었으면 문을 닫았을 거예요.')
          : R(0.8 + c.p.dist * 0.2, 'neg', '매장 이용이 막혀서 매출이 반토막이에요. 이대로면 월세를 낼 수가 없습니다.'))
        : c.p.dist === 1 ? R(0.35, 'neu', '인원 제한 때문에 자리가 반만 차요. 그래도 버틸 만합니다.') : R(0.1, 'pos', '오늘도 줄 서서 커피를 사 가시네요. 장사가 잘돼요!') },
    { id: 'diner', b: 'diner', name: '식당 사장 순희', job: '식당 사장', hair: '#7a7a7a', outfit: '#e76f51', trim: '#fff', style: 'bun',
      f: c => c.p.dist >= 2 ? (c.help >= 1 ? R(0.7, 'neu', '영업시간이 줄었지만 지원이 있어서 직원 월급은 줄 수 있어요. 고마운 일이죠.')
          : R(0.85 + c.p.dist * 0.2, 'neg', '저녁 장사를 못 하니 재료비만 나가요. 직원들을 내보내야 할 것 같아요.'))
        : c.p.dist === 1 ? R(0.35, 'neu', '인원 제한은 지킬 만해요. 단골손님이 있으니까요.') : R(0.1, 'pos', '저녁마다 빈 테이블이 없어요. 요즘 살맛 납니다!') },
    { id: 'mart', b: 'shops', name: '마트 사장 태호', job: '마트 사장', hair: '#3a2a22', outfit: '#6fb77f', trim: '#fff', style: 'short',
      f: c => c.p.transit || c.p.travel ? R(0.5, 'neg', '대중교통이 끊기고 이동이 막히니 손님이 크게 줄었어요.')
        : c.econ < 70 ? R(0.4, 'neg', '사람들이 지갑을 닫아서 매출이 눈에 띄게 줄었어요.') : R(0.1, 'pos', '생필품 수요가 꾸준해서 가게는 그럭저럭 돌아가요.') },
    { id: 'pharm', b: 'shops', name: '약사 은서', job: '약사', hair: '#2f2f3a', outfit: '#ffffff', trim: '#4fb3a5', glasses: true, style: 'bob',
      f: c => c.p.mask ? R(0.4, 'pos', '마스크 캠페인 덕에 위생용품을 찾는 분이 늘었어요. 시민들이 방역에 협조적이에요.')
        : c.frac > 0.01 ? R(0.5, 'neg', '마스크를 찾는 분은 많은데 안내할 공식 캠페인이 없어 혼란스러워요.') : R(0.1, 'neu', '아직은 평소와 비슷해요. 감기약 손님이 조금 늘었어요.') },
    { id: 'trainer', b: 'leisure', name: '헬스장 관장 민기', job: '헬스장 관장', hair: '#222', outfit: '#3a3a4a', trim: '#e5bd4f', style: 'short',
      f: c => c.p.dist >= 2 ? (c.help >= 1 ? R(0.7, 'neu', '문은 닫았지만 지원으로 기구 대여료는 해결됐어요. 다시 열 날만 기다립니다.')
          : R(0.9 + c.p.dist * 0.2, 'neg', '몇 주째 문을 못 열어서 기구 대출금이 쌓이고 있어요.'))
        : c.p.dist === 1 ? R(0.3, 'neu', '인원을 제한해서 운영 중이에요. 회원들이 줄었지만 버팁니다.') : R(0.1, 'pos', '회원들이 다시 몰려와요. 공원에서 달리는 분들도 많고요!') },
    { id: 'staff', b: 'subway', name: '역무원 지수', job: '역무원', hair: '#2a2a3a', outfit: '#3b5b8c', trim: '#ffd166', hat: '#3b5b8c', style: 'bun',
      f: c => c.p.transit ? R(1.0, 'neg', '운행 중단으로 근무 일정이 계속 바뀌어요. 승객들 항의도 우리가 다 받아야 합니다.')
        : c.p.travel ? R(0.7, 'neg', '이동 제한 안내와 검문까지 맡아서 업무가 두 배가 됐어요.')
        : c.p.dist === 0 && c.frac > 0.01 ? R(0.5, 'neg', '출퇴근 시간에 승강장이 빽빽해요. 감염될까 봐 무섭습니다.') : R(0.1, 'pos', '승객들이 마스크를 잘 쓰고 줄도 잘 서 줘요. 한결 편합니다.') },
    { id: 'office', b: 'company', name: '회사원 지훈', job: '회사원', hair: '#1f1f1f', outfit: '#5c6f8f', trim: '#fff', style: 'short',
      f: c => c.econ < 65 ? R(0.8, 'neg', '회사 매출이 줄어서 구조조정 소문이 돌아요. 월급이 걱정입니다.')
        : c.p.remote ? R(0.3, 'pos', '재택근무 덕분에 출퇴근 걱정은 덜었어요. 집에서도 일은 잘 돌아가요.')
        : c.frac > 0.01 ? R(0.5, 'neg', '사무실에서 다닥다닥 일하는 게 불안해요. 재택근무를 쓸 수 있으면 좋겠어요.') : R(0.1, 'neu', '평소와 다름없이 출근하고 있어요.') },
    { id: 'nurse', b: 'hospital', name: '간호사 민아', job: '간호사', char: 'mina',
      f: c => c.bedRatio >= 1 ? R(1.4, 'neg', '병상이 모자라 복도에서 환자를 돌보고 있어요. 더는 버티기 어렵습니다.')
        : c.bedRatio >= 0.7 ? R(0.8, 'neg', '병상이 거의 다 찼어요. 아직 버티지만 한계에 가깝습니다.') : R(0.1, 'pos', '병상에 여유가 있어서 환자 한 분 한 분을 제대로 돌볼 수 있어요.') },
    { id: 'hcw', b: 'health', name: '보건소 직원 나래', job: '보건소 직원', hair: '#3a2a22', outfit: '#6fc8b8', trim: '#fff', style: 'bob',
      f: c => c.p.test >= 1 || c.p.vacc >= 1 ? R(0.3 + 0.2 * (c.p.test + c.p.vacc), 'pos', '검사와 접종으로 숨은 감염자를 찾고 면역을 늘리고 있어요. 힘들지만 보람이 있어요.')
        : c.frac > 0.005 ? R(0.6, 'neg', '검사를 못 하니 감염 경로를 찾을 수가 없어요. 이대로면 더 퍼질 텐데…') : R(0.1, 'neu', '아직은 조용하지만 검사 준비를 해 두고 있어요.') },
    { id: 'clerk', b: 'city', name: '구청 공무원 세연', job: '구청 공무원', hair: '#2d2d2d', outfit: '#8e7f6a', trim: '#fff', glasses: true, style: 'bob',
      f: c => c.help >= 1 ? R(0.4, 'pos', '지원금과 소득 지원 신청이 밀려들지만, 주민들이 고맙다고 하셔서 보람이 있어요.')
        : c.econ < 65 ? R(0.7, 'neg', '지원을 요청하는 민원이 쏟아지는데 드릴 수 있는 게 없어 죄송할 따름이에요.') : R(0.1, 'neu', '민원은 평소 수준이에요. 방역 안내 문자를 열심히 보내고 있습니다.') },
    { id: 'elder', b: 'apartment', name: '김 할머니', job: '아파트 주민(노인)', hair: '#ececec', outfit: '#b5838d', trim: '#fff', style: 'bun',
      f: c => c.frac > 0.02 ? R(0.8, 'neg', '무서워서 문밖에 못 나가겠어요. 자식들 얼굴도 못 본 지 오래예요.')
        : c.p.vacc >= 1 ? R(0.3, 'pos', '백신을 맞았더니 한결 안심이 돼요. 이제 경로당에 가 볼까 해요.') : R(0.2, 'neu', '조심하느라 집에서 지내고 있어요. 그래도 아직은 괜찮아요.') }
  ];

  const get = id => LIST.find(w => w.id === id);
  LIST.forEach(w => { w.char = w.char || 'w_' + w.id; });

  // 사람마다 VN 캐릭터 정의가 필요하다 (chars.js 가 VN.CHARS 에 등록)
  const react = (w, G) => w.f(ctxOf(G));
  const forBuilding = id => LIST.filter(w => w.b === id);

  // 표정: 긍정 = 미소, 부정 = 곤란한 표정, 보통 = 무표정에 가까운 기본
  const faceOf = r => r.mood === 'pos' ? 'smile' : r.mood === 'neg' ? 'worry' : 'neutral';

  // panelHtml 로 만든 작은 초상 캔버스를 그린다 (비주얼노벨 캐릭터 그림 재사용, 상반신)
  function paint(root) {
    root.querySelectorAll('canvas.wface').forEach(cv => {
      const w = get(cv.dataset.w), d = FT.VN && FT.VN.CHARS[w.char];
      if (!d) return;
      const ctx = cv.getContext('2d');
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.save(); ctx.scale(0.36, 0.36);
      FT.VN.drawChar(ctx, 100, 360, d, cv.dataset.e, 0, true);
      ctx.restore();
    });
  }

  // 건물 창에 보여 줄 직업군 반응
  function panelHtml(b, G) {
    const ws = forBuilding(b.id);
    if (!ws.length) return '';
    return '<div class="workers"><h4>👥 이곳에서 일하는 사람들</h4>' + ws.map(w => {
      const r = react(w, G);
      return '<div class="worker ' + r.mood + '"><canvas class="wface" width="72" height="84" data-w="' + w.id + '" data-e="' + faceOf(r) + '"></canvas><span class="who">' + w.name + '<br><small>' + w.job + '</small></span><span class="say">“' + r.text + '”</span></div>';
    }).join('') + '</div>';
  }

  // 하루마다 영향 크기를 모은다(실제 게임에서만)
  function accumulate(G) {
    if (!G.events) return;
    G.impact = G.impact || {}; G.impMax = G.impMax || {}; G.impDays = (G.impDays || 0) + 1;
    LIST.forEach(w => { const sc = react(w, G).score; G.impact[w.id] = (G.impact[w.id] || 0) + sc; if (sc > (G.impMax[w.id] || 0)) G.impMax[w.id] = sc; });
  }

  // 단계가 끝날 때: 영향을 가장 많이 받은 사람과 그의 반응(컷씬 대사)
  function pick(G) {
    const imp = G.impact || {};
    // 직업마다 '가장 힘들었던 정도'가 달라 점수를 그대로 비교하면 같은 사람만 뽑힌다 → 자기 최고 점수 대비 비율로 비교하고, 앞서 나온 사람은 제외
    G.pickedIds = G.pickedIds || [];
    const rel = w => (imp[w.id] || 0) / Math.max(0.3, G.impMax && G.impMax[w.id] || 0.3) / Math.max(1, G.impDays || 1);
    const pool = LIST.filter(w => !G.pickedIds.includes(w.id));
    // 영향이 큰 사람일수록 뽑힐 확률이 높지만, 상위 4명 안에서 가중 무작위로 골라 늘 같은 사람이 나오지 않게 한다
    const cands = (pool.length ? pool : LIST).slice().sort((x, y) => rel(y) - rel(x)).slice(0, 4);
    let r0 = Math.random() * cands.reduce((t, w) => t + rel(w) + 0.05, 0), best = cands[0];
    for (const w of cands) { r0 -= rel(w) + 0.05; if (r0 <= 0) { best = w; break; } }
    G.pickedIds.push(best.id); G.impDays = 0; G.impMax = {};
    G.voices = G.voices || {};              // 구성원 이야기(voices.js)용: 단계마다의 반응 기록
    LIST.forEach(w => { const x = react(w, G); (G.voices[w.id] = G.voices[w.id] || []).push({ phase: G.phase, mood: x.mood, score: x.score, impact: imp[w.id] || 0 }); });
    G.impact = {};
    const r = react(best, G), L = (who, face, text) => ({ who, face, text });
    const face = r.mood === 'pos' ? 'happy' : r.mood === 'neg' ? (r.score >= 1 ? 'sad' : 'worry') : 'neutral';
    return { worker: best, reaction: r, lines: [
      L('', '', '이번 단계에서 정책의 영향을 가장 크게 받은 사람은 ' + best.job + ' ' + best.name + '(이)다.'),
      L(best.char, face, '“' + r.text + '”'),
      L('seojin', r.mood === 'neg' ? 'worry' : 'smile', r.mood === 'neg' ? '현장의 목소리를 정책에 반영해야겠어요. 피해를 본 분들을 위한 보완책도 함께 살펴봐요.'
        : r.mood === 'pos' ? '현장에서도 효과를 체감하고 계시네요. 이 흐름을 이어 가요.' : '현장은 아직 버티고 있어요. 상황이 바뀌는지 계속 지켜봐요.') ] };
  }

  return { LIST, get, react, forBuilding, panelHtml, paint, faceOf, accumulate, pick };
})();
