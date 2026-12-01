// main.js — 게임 흐름: 시작 → (퀴즈 → 플레이 → 전환 이벤트) × 4단계 → 결과
(function () {
  const UI = FT.UI, $ = UI.$;
  const canvas = $('map'), ctx = canvas.getContext('2d');
  let G = FT.newGame(), running = false, speed = 1, busy = true, hover = null, timer = 0;

  function update() {
    const changed = !FT.sameLevels(G.policy, G.committed);        // 시간을 흘린 뒤 정책을 바꿨는가
    UI.refresh(G, FT.forecast(G, G.committed), changed ? FT.forecast(G) : null);
  }

  // ---------- 미니맵 입력 ----------
  function pos(e) {
    const r = canvas.getBoundingClientRect();
    return FT.Map.hit((e.clientX - r.left) * FT.Map.W / r.width, (e.clientY - r.top) * FT.Map.H / r.height);
  }
  canvas.addEventListener('mousemove', e => {
    const b = pos(e); hover = b ? b.id : null;
    $('hint').textContent = b ? b.icon + ' ' + b.name + ' — ' + b.tip : '건물을 클릭하거나 「포괄적 정책」 버튼으로 정책을 조정하세요.';
  });
  canvas.addEventListener('mouseleave', () => { hover = null; });
  canvas.addEventListener('click', e => {
    if (busy || UI.isOpen()) return;
    const b = pos(e);
    if (b) UI.openBuilding(b, G, update);
  });
  (function anim() { FT.Map.draw(ctx, G, { hover }); requestAnimationFrame(anim); })();

  // ---------- 재생 제어 ----------
  function setPlay(on) {
    running = on;
    $('bPlay').textContent = on ? '⏸ 일시정지' : '▶ 진행';
  }
  function loop() {
    if (running && !busy && !UI.isOpen() && !FT.Guard.busy) tick();
    timer = setTimeout(loop, 700 / speed);
  }
  function tick() {
    FT.stepDay(G);
    update();
    if (FT.phaseDone(G)) transition();
  }
  async function toggle() {                                  // 시작할 때만 악화 예상 경고를 확인
    if (busy || UI.isOpen() || FT.Guard.busy) return;
    if (!running && !(await FT.Guard.confirmPlay(G))) return;
    setPlay(!running);
  }
  $('bPlay').onclick = toggle;
  document.querySelectorAll('.spd').forEach(b => b.onclick = () => {
    speed = +b.dataset.s;
    document.querySelectorAll('.spd').forEach(x => x.classList.toggle('on', x === b));
  });
  document.querySelector('.spd[data-s="1"]').classList.add('on');
  $('bGlobal').onclick = () => { if (!busy && !UI.isOpen()) UI.openGlobal(G, update); };
  $('bHelp').onclick = () => { if (!UI.isOpen()) UI.openHelp(); };
  document.addEventListener('keydown', e => { if (e.code === 'Space' && !UI.isOpen() && !busy && !FT.Guard.busy) { e.preventDefault(); toggle(); } });
  window.addEventListener('resize', update);

  // ---------- 단계 흐름 ----------
  async function beginPhase() {
    const score = await FT.Quiz.run(G.phase);
    const amt = FT.grantBudget(G, score);
    G.events.push('[' + G.day + '일] ' + FT.PHASES[G.phase].name + ' 시작 — 퀴즈 ' + score + '점, 예산 +' + amt);
    update();
    busy = false;
    $('hint').textContent = '정책을 정하고 ▶ 진행을 눌러 시간을 흘려 보내세요.';
  }

  async function transition() {
    busy = true; setPlay(false);
    const picked = FT.Workers.pick(G);                       // 이번 단계에서 정책 영향을 가장 크게 받은 사람
    const sum = G.phase < 3 ? FT.Summary.build(G) : null;   // 단계 종료 요약(단계가 넘어가기 전에 계산)
    const br = FT.Briefing.build(G);                         // 이번 단계의 뉴스 브리핑 (advancePhase 가 기록을 지우기 전)
    const st = FT.Variants.style(G);                          // 이번 단계의 정책 성향
    const refl = G.phase < 3 ? FT.Reflect.build(G) : [];     // 이번 단계에 실제로 한 일 (advancePhase 가 기록을 지우기 전)
    const r = FT.advancePhase(G);
    if (G.ended && !r.collapse) { update(); FT.Results.show(G); return; }
    const grade = br.grade;                                  // 나쁜 속보가 많으면 더 나쁜 컷씬 (브리핑이 계산)
    await FT.VN.play(br.lines, { bg: 'news', cast: ['anchor'] });
    const sc = FT.Reflect.inject(FT.Variants.apply(FT.getScene(r.idx, grade), r.idx, grade, st), refl);
    FT.News.push(G, picked.worker.job + ' ' + picked.worker.name + ': "' + picked.reaction.text + '"' + (picked.reaction.mood === 'neg' ? '!' : ''));
    await FT.Results.scene(sc, G, true, picked.lines);
    if (r.collapse) {
      await FT.Results.scene(FT.COLLAPSE_SCENE, G, false);
      FT.applyCollapse(G); update();
      FT.Results.show(G);
      return;
    }
    update();
    if (sum) await FT.Summary.show(sum);
    await beginPhase();
  }

  // ---------- 시작: 타이틀 카드 → 부임 인트로(비주얼노벨) → 첫 퀴즈 ----------
  update();
  $('legend').innerHTML = FT.Map.legendHtml();
  const title = UI.make(
    '<h2>🏘️ 우리 동네 방역 본부</h2>' +
    '<p>새로운 감염병이 마을로 다가오고 있습니다. <b>보건 당국 담당관</b>이 되어 사망자와 경제 피해를 함께 줄이세요!</p>' +
    '<p>🖱️ 건물 클릭 또는 「포괄적 정책」으로 정책을 조정 · 📈 곡선을 병상선 아래로 누르기 · 📝 단계마다 퀴즈로 예산 얻기</p>' +
    '<div class="row right"><button class="alt" id="iHelp">❓ 용어 보기</button><button id="iGo">게임 시작 ▶</button></div>');
  function bindTitle() {
    title.querySelector('#iHelp').onclick = () => {
      UI.openHelp(); document.querySelector('#hClose').onclick = () => { UI.show(title); bindTitle(); };
    };
    title.querySelector('#iGo').onclick = async () => {
      UI.hide();
      await FT.VN.play(FT.INTRO.lines, { bg: FT.INTRO.bg, cast: FT.INTRO.cast });
      beginPhase();
    };
  }
  UI.show(title); bindTitle();
  loop();
})();
