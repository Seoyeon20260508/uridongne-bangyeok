// guard.js — "정말 진행하시겠습니까?" 확인창 (정책 창 위에도 뜰 수 있는 별도 겹창)
globalThis.FT = globalThis.FT || {};

FT.Guard = (function () {
  let busy = false;
  // 확인창을 띄우고 Promise<boolean> 을 돌려준다. yes = 계속 진행
  function ask(title, bodyHtml, yesText, noText) {
    return new Promise(res => {
      busy = true;
      const ov = document.createElement('div'); ov.id = 'guard';
      ov.innerHTML = '<div class="gbox"><h2>⚠️ ' + title + '</h2>' + bodyHtml +
        '<div class="row right"><button class="alt" id="gNo">' + noText + '</button><button id="gYes">' + yesText + '</button></div></div>';
      document.body.append(ov);
      const done = v => { ov.remove(); busy = false; res(v); };
      ov.querySelector('#gYes').onclick = () => done(true);
      ov.querySelector('#gNo').onclick = () => done(false);
      ov.querySelector('#gNo').focus();                      // 실수로 엔터·스페이스를 눌러도 '취소'가 눌린다
    });
  }

  // ▶ 진행을 누를 때: 같은 단계에서 같은 정책으로 이미 동의했다면 다시 묻지 않는다
  async function confirmPlay(G) {
    const msgs = FT.Explain.warning(G);
    if (!msgs) return true;
    const key = G.phase + ':' + JSON.stringify(FT.levels(G.policy)) + ':' + G.policy.bedsBought;
    if (G.warnedKey === key) return true;
    const ok = await FT.Guard.ask('정말 진행하시겠습니까?',
      '<p>지금 정책으로 시간을 흘려보내면 상황이 나빠질 것으로 예상됩니다.</p><ul>' + msgs.map(m => '<li>' + m + '</li>').join('') + '</ul>' +
      '<p><small>그래프의 점선(예상 곡선)을 확인하고 정책을 바꿔 보세요.</small></p>', '그대로 진행', '정책 다시 보기');
    if (ok) G.warnedKey = key;
    return ok;
  }

  // 재난지원금: 연속 지급이면 경고. 지급해도 되면 true
  async function confirmGrant(G) {
    const g = G.grantLog || [];
    let why = null;
    if (g.some(x => x.day === G.day)) why = '방금 지급했는데 시간이 흐르지 않은 상태에서 또 지급하려 합니다. 경제 지수가 이미 올라 있어 효과가 낭비될 수 있어요.';
    else if (G.phase > 0 && g.some(x => x.phase === G.phase - 1) && !g.some(x => x.phase === G.phase))
      why = '직전 단계에서도 지급했는데 이번 단계에도 지급하려 합니다. 2회 연속 지급은 예산 부담이 크고, 경제 효과는 일시적입니다.';
    if (!why) return true;
    return FT.Guard.ask('재난지원금을 또 지급할까요?', '<p>' + why + '</p><p><small>비용 ' + FT.GRANT.cost + ' · 현재 예산 ' + G.budget.toFixed(0) + '</small></p>', '그래도 지급', '취소');
  }

  return { ask, confirmPlay, confirmGrant, get busy() { return busy; } };
})();
