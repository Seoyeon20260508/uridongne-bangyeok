// news.js — 뉴스 속보 형식의 소식. 정책을 바꾸거나 사건이 생기면 헤드라인을 만든다.
// 소식은 G.events 에 문자열로 쌓는다: "[12일] 헤드라인". 문장 끝에 '!' 가 있으면 빨간 '속보'로 보인다.
globalThis.FT = globalThis.FT || {};

FT.News = (function () {
  const push = (G, text) => { if (G.events) G.events.push('[' + G.day + '일] ' + text); };

  const DIST = ['거리두기 전면 해제…일상 영업 재개', '정부, 거리두기 1단계 시행…모임 인원 제한',
                '거리두기 2단계로 격상…식당·카페 영업시간 제한', '거리두기 3단계 발령…사실상 봉쇄, 이동 최소화 당부!'];

  // 정책 단계를 바꿨을 때의 헤드라인
  function policy(G, key, lv) {
    const d = FT.POLICIES[key];
    push(G, key === 'dist' ? DIST[lv] : lv === 0 ? '보건당국, ' + d.name + ' 해제' : '보건당국, ' + d.name + ' 시행…' + d.levels[lv]);
  }

  // 하루가 지날 때마다 호출: 처음 겪는 사건이면 속보를 낸다. (예측용 복제본에서는 G.events 가 없어 아무것도 하지 않는다)
  function check(G) {
    if (!G.events) return;
    const n = G.news, s = G.state, inf = FT.infected(s), frac = FT.active(s) / FT.P.N, beds = FT.effects(G.policy).beds;
    const once = (k, text) => { if (!n[k]) { n[k] = 1; push(G, text); } };
    if (inf >= 1) once('first', '지역 첫 확진자 발생…보건당국 역학조사 착수');
    if (frac >= 0.005) once('f1', '확진자 늘어난다…"곳곳에 숨은 감염자 있을 수도"');
    if (frac >= 0.03) once('f2', '확진자 폭증, 유행 정점 우려!');
    if (s.I2 > beds) once('over', '병상 부족…입원 대기 중증 환자 속출!');
    if (s.D >= 1) once('d1', '첫 사망자 발생…지역 사회 충격!');
    const tens = Math.floor(s.D / 10);
    if (tens > (n.dTens || 0)) { n.dTens = tens; push(G, '누적 사망자 ' + tens * 10 + '명 넘어…애도 분위기!'); }
    if ((G.policy.fatigue || 0) >= 0.5) once('tired', '길어지는 방역에 시민 피로 누적…방역 수칙 이행률 하락');
    if (G.econ < 60) once('econ', '경제 지수 60 아래로…자영업 폐업 잇따라!');
    if (G.budget < 20 && G.budget > 0) once('bud', '방역 예산 바닥 임박…"우선순위 정해야"!');
  }

  // 화면용: 소식 한 줄을 { day, text, warn } 로 나눈다
  function parse(e) {
    const m = /^\[(\d+)일\] (.*)$/.exec(e);
    const text = m ? m[2] : e;
    return { day: m ? m[1] : '', text: text.replace(/!$/, ''), warn: /!$/.test(text) };
  }
  function html(events) {
    if (!events.length) return '<div class="news"><span class="tag">뉴스</span><span class="hl">아직 전해진 소식이 없습니다.</span></div>';
    return events.slice(-5).reverse().map(parse).map(n =>
      '<div class="news' + (n.warn ? ' brk' : '') + '"><span class="tag">' + (n.warn ? '속보' : '뉴스') + '</span><span class="hl">' + n.text +
      '</span><small>' + n.day + '일차</small></div>').join('');
  }

  return { push, policy, check, html, parse };
})();
