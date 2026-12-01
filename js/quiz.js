// quiz.js — 단계 진입 전 미니퀴즈 (단계별 20문제 중 5문제 무작위, 80점 이상이면 추가 예산)
// 키보드: 1~4 = 보기 선택, Enter / Space / → = 다음으로
globalThis.FT = globalThis.FT || {};

FT.Quiz = (function () {
  const COUNT = 5;
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 퀴즈를 풀고 점수(0~100)를 돌려주는 Promise
  function run(phaseIdx) {
    return new Promise(resolve => {
      const qs = shuffle(FT.QUIZ[phaseIdx]).slice(0, COUNT), ph = FT.PHASES[phaseIdx];
      let i = 0, correct = 0, answered = false, finished = false;
      const node = FT.UI.make('');
      FT.UI.show(node);

      function clickIf(sel) { const b = node.querySelector(sel); if (b) b.click(); }

      function onKey(e) {
        if (e.repeat) return;
        const n = e.key >= '1' && e.key <= '4' ? +e.key : 0;
        const next = e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight';
        if (!n && !next) return;
        e.preventDefault();
        if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
        if (finished) { if (next) clickIf('#qGo'); return; }
        if (!answered) { if (n) clickIf('.choice[data-k="' + (n - 1) + '"]'); }
        else if (next) clickIf('#qNext');
      }
      document.addEventListener('keydown', onKey);

      function ask() {
        answered = false;
        const q = qs[i];
        const opts = shuffle(q.c.map((t, k) => ({ t, ok: k === q.a })));
        node.innerHTML = '<h2>📝 ' + ph.name + ' 진입 퀴즈 (' + (i + 1) + '/' + qs.length + ')</h2>' +
          (i === 0 ? '<p class="lesson">' + ph.desc + ' 80점 이상이면 예산이 1.5배, 미만이면 0.7배로 지급됩니다.</p>' : '') +
          '<p><b>' + q.q + '</b></p>' +
          opts.map((o, k) => '<button class="choice" data-k="' + k + '">' + (k + 1) + '. ' + o.t + '</button>').join('') +
          '<div id="qwhy"></div><p style="font-size:12px;color:#6a7a8c">키보드: 1~4 선택 · Enter/Space 다음</p>';
        node.querySelectorAll('.choice').forEach(btn => btn.onclick = () => {
          if (answered) return;
          answered = true;
          const pick = opts[+btn.dataset.k];
          node.querySelectorAll('.choice').forEach((b, k) => {
            b.disabled = true;
            if (opts[k].ok) b.classList.add('right');
            else if (b === btn) b.classList.add('wrong');
          });
          if (pick.ok) correct++;
          const last = i + 1 >= qs.length;
          node.querySelector('#qwhy').innerHTML = '<p>' + (pick.ok ? '⭕ 정답!' : '❌ 아쉬워요.') + ' ' + q.why +
            '</p><div class="row right"><button id="qNext">' + (last ? '결과 보기' : '다음 문제 ▶') + '</button></div>';
          node.querySelector('#qNext').onclick = () => { i++; i < qs.length ? ask() : finish(); };
        });
      }

      function finish() {
        finished = true;
        const score = Math.round(correct / qs.length * 100), amount = FT.grantAmount(phaseIdx, score);
        const good = score >= 80;
        node.innerHTML = '<h2>' + (good ? '🎉 훌륭해요!' : '📚 조금 더 공부해요') + '</h2>' +
          '<p><span class="stat">점수 <b>' + score + '점</b> (' + correct + '/' + qs.length + ')</span>' +
          '<span class="stat">지급 예산 <b>💰 ' + amount + '</b></span></p>' +
          '<p>' + (good ? '80점 이상! 추가 예산(×1.5)을 받았습니다.' : '80점 미만이라 예산이 절감(×0.7)되었습니다.') + '</p>' +
          '<div class="row right"><button id="qGo">' + ph.name + ' 시작 ▶</button></div>';
        node.querySelector('#qGo').onclick = () => {
          document.removeEventListener('keydown', onKey);
          FT.UI.hide(); resolve(score);
        };
      }
      ask();
    });
  }
  return { run };
})();
