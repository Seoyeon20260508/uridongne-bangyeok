// cutscene.js — 일상 회복 컷씬 재생기: 시설별 일러스트(illust.js, illust2.js)를 캔버스에 계속 그린다 (이모티콘 없음)
globalThis.FT = globalThis.FT || {};

FT.Cutscene = (function () {
  let raf = 0;

  // opt: { id: 시설 id('school', 'hospital', … , 'dead'), good: 정책을 썼는가, chars: 등장 인물 캐릭터 id 목록 }
  function play(canvas, opt) {
    stop();
    const ctx = canvas.getContext('2d');
    const W = canvas.width = Math.max(480, canvas.clientWidth * 2), H = canvas.height = Math.round(W * 9 / 16);
    let t = 0;
    function frame() {
      t++;
      ctx.save(); ctx.scale(W / 960, H / 540);
      FT.Illust.draw(ctx, opt.id, opt.good, t, opt.chars, opt.state);
      ctx.restore();
      raf = requestAnimationFrame(frame);
    }
    frame();
  }
  function stop() { cancelAnimationFrame(raf); }

  return { play, stop };
})();
