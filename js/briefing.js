// briefing.js — 단계 전환 컷씬 앞에 나오는 뉴스 브리핑. 나쁜 속보가 많으면 컷씬 평가도 한 단계 낮춘다.
globalThis.FT = globalThis.FT || {};

FT.Briefing = (function () {
  const A = (face, text) => ({ who: 'anchor', face, text });
  // 정책 시행·해제 소식은 '!' 가 붙어도(예: 3단계 발령) 나쁜 사건이 아니다
  const isBad = e => e.warn && !/발령|시행|해제|격상/.test(e.text);

  // 단계가 끝나기 직전(advancePhase 전)에 부른다. { lines, bad, grade(보여 줄 컷씬 평가) } 반환
  function build(G) {
    const from = G.phaseMark.day, s = G.state;
    // 게임 기록(퀴즈 점수·예산)과 직업별 반응 소식은 뉴스가 아니므로 뺀다
    const ev = (G.events || []).map(FT.News.parse).filter(e => +e.day > from && !/: "/.test(e.text) && !/퀴즈 \d+점/.test(e.text));
    const bad = ev.filter(isBad), other = ev.filter(e => !isBad(e) && !e.warn);
    const dead = bad.filter(e => /누적 사망자/.test(e.text)), rest = bad.filter(e => !/누적 사망자/.test(e.text));
    const worst = rest.slice(-2).concat(dead.slice(-1));                    // 사망자 이정표는 가장 최근 1건만
    const heads = worst.reverse().concat(other.slice(-1));                   // 나쁜 속보 최대 3건 + 일반 소식 1건
    const grade = adjust(FT.grade(G), { bad: bad.length });                  // 컷씬에 쓸 평가 (속보가 나쁘면 한 단계 낮춤)
    const lines = [A('neutral', '뉴스 브리핑입니다. ' + FT.PHASES[G.phase].name + ' 단계가 마무리됐습니다. 현재 감염자 ' + Math.round(FT.infected(s)) + '명, 누적 사망자 ' + Math.round(s.D) + '명입니다.')];
    heads.forEach(e => lines.push(isBad(e) ? A('shock', '속보입니다. ' + e.text + '.') : A('neutral', '다음 소식입니다. ' + e.text + '.')));
    if (!heads.length) lines.push(A(grade === 'poor' ? 'worry' : 'smile', grade === 'poor' ? '뚜렷한 속보는 없지만 감염이 빠르게 번지고 있다는 우려가 나옵니다.' : '이번 단계에는 눈에 띄는 소식이 없었습니다.'));
    lines.push(grade === 'poor' ? A('worry', '전문가들은 현재의 방역 대응이 충분하지 않다고 지적하고 있습니다.')
      : grade === 'ok' ? A('neutral', '시민들은 당국의 다음 대응을 주목하고 있습니다.')
      : A('smile', '당분간 큰 혼란은 없을 것으로 보입니다. 지금까지 뉴스 브리핑이었습니다.'));
    return { lines, bad: bad.length, grade };
  }

  // 나쁜 속보가 있으면 보여 줄 컷씬 평가를 낮춘다 (전멸 판정에 쓰는 G.grades 는 바꾸지 않는다)
  function adjust(grade, br) {
    if (grade === 'good' && br.bad >= 1) return 'ok';
    if (grade === 'ok' && br.bad >= 2) return 'poor';
    return grade;
  }

  return { build, adjust };
})();
