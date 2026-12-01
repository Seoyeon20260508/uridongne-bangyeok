// chars.js — 직업군 인물을 비주얼노벨 엔진(vn.js)의 캐릭터로 등록한다
globalThis.FT = globalThis.FT || {};

(function () {
  FT.Workers.LIST.forEach(w => {
    if (FT.VN.CHARS[w.char]) return;               // haneul, mina 처럼 이미 있는 인물은 그대로 쓴다
    FT.VN.CHARS[w.char] = { name: w.name, skin: ['#ffe0c2', '#f5cba7', '#e8b68c'][w.id.length % 3],
      hair: w.hair, style: w.style || 'short', outfit: w.outfit, trim: w.trim, glasses: w.glasses, hat: w.hat, s: w.id === 'elder' ? 0.95 : 1 };
  });
})();
