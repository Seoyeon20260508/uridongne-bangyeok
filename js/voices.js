// voices.js — 구성원의 이야기: 플레이어가 구성원을 골라, 이번 판에서 그 사람이 감염병과 방역 정책을 어떻게 겪었는지 듣는다
// 기록(G.voices)은 Workers.pick 이 단계가 끝날 때마다 쌓는다. 대사는 최종 결과·사용한 정책에서 조건으로 고른다.
globalThis.FT = globalThis.FT || {};

FT.Voices = (function () {
  const L = (who, face, text) => ({ who, face, text });

  // 시점별 흐름: 처음~끝의 반응 기록으로 "어떻게 지나왔는가"를 한 줄로 요약
  function flow(id, G) {
    const rec = (G.voices && G.voices[id]) || [];
    if (!rec.length) return { mood: 'neu', label: '기록 없음' };
    const last = rec[rec.length - 1].mood, hard = rec.some(r => r.mood === 'neg');
    if (last === 'pos') return hard ? { mood: 'pos', label: '힘들었지만 회복' } : { mood: 'pos', label: '무난하게 지남' };
    if (last === 'neg') return { mood: 'neg', label: hard && rec.every(r => r.mood === 'neg') ? '내내 힘듦' : '끝까지 힘듦' };
    return { mood: 'neu', label: '그럭저럭 버팀' };
  }

  // 구성원별 이야기 = [겪은 일, 대응의 체감, 지금과 바람]. c = 결과 맥락
  const MEMBERS = [
    { id: 'student', tell: c => [
      c.u.dist >= 40 ? '학교에 못 간 날이 정말 길었어요. 친구들과는 화면으로만 만났죠.'
        : c.u.dist > 0 ? '반이 나뉘어 등교하는 날도 있었지만, 그래도 학교에 갈 수 있었어요.' : '학교는 계속 열려 있었어요. 대신 반 친구가 확진되면 어쩌나 늘 불안했어요.',
      c.r.infected > 150 ? '우리 반에서도 확진자가 나와서 한동안 아무 데도 못 갔어요.' : '다행히 우리 학교는 큰 일 없이 지나갔어요.',
      c.m === 'neg' ? '다음엔 아이들이 마음 편히 학교에 다닐 수 있게 빨리 대응해 주세요.' : '다시 친구들이랑 점심 먹을 수 있어서 좋아요!'] },
    { id: 'cafe', tell: c => [
      c.econMin < 50 ? '한때 손님이 뚝 끊겨서 가게 문을 닫을까 고민했어요.'
        : c.econMin < 70 ? '영업 제한 때문에 매출이 한동안 많이 줄었어요.' : '매출이 줄긴 했지만 크게 흔들리진 않았어요.',
      c.help ? '소득 지원과 지원금 덕분에 월세와 직원 월급을 버텼어요. 정말 고마웠어요.'
        : c.u.dist >= 20 ? '영업을 제한하면서 지원은 없어서 대출로 버텼어요. 막막했어요.' : '큰 제한이 없어서 장사는 이어 갈 수 있었어요.',
      c.m === 'neg' ? '방역도 중요하지만, 가게를 지키도록 돕는 지원이 같이 가야 해요.' : '이제 다시 줄 서서 커피 사 가는 손님이 보여서 힘이 나요.'] },
    { id: 'nurse', tell: c => [
      c.over > 0 ? '병상이 모자란 날이 ' + c.over + '일이나 있었어요. 복도에서 환자를 돌봤죠.' : '병상에 여유가 있어서 환자 한 분 한 분을 제대로 돌볼 수 있었어요.',
      c.beds || c.u.treat ? '병상 확충과 치료제가 큰 힘이 됐어요. 중증으로 번지는 분이 줄었거든요.'
        : c.over > 0 ? '병상을 늘리거나 치료제를 쓸 수 있었다면 더 많은 분을 지켰을 거예요.' : '곡선이 눌려 준 덕분에 의료진이 무너지지 않았어요.',
      c.over > 0 ? '떠나신 ' + c.r.deaths + '명을 잊지 않을게요. 다음엔 병상을 미리 준비해 주세요.' : '번아웃 없이 일할 수 있었던 건 미리 준비한 덕분이에요.'] },
    { id: 'office', tell: c => [
      c.u.remote > 0 ? '재택근무 덕분에 출퇴근 걱정은 덜었어요.' : '매일 다닥다닥 앉아 일하면서 불안했어요. 재택근무가 없었거든요.',
      c.econMin < 60 ? '회사 매출이 크게 줄어 구조조정 소문이 돌았어요. 월급이 걱정이었죠.' : '회사는 큰 타격 없이 넘어가서 일자리는 지킬 수 있었어요.',
      c.m === 'neg' ? '안전과 일자리, 둘 다 지켜 주는 정책을 기대합니다.' : '일상으로 돌아와서 다행이에요. 집에서도 사무실에서도 안심이 돼요.'] },
    { id: 'elder', tell: c => [
      c.r.infected > 200 ? '한동안 무서워서 문밖에 못 나갔어요. 자식들 얼굴도 못 본 지 오래였죠.' : '조심하며 지냈지만, 크게 무섭지는 않았어요.',
      c.u.vacc > 0 ? '백신을 맞고 나니 한결 안심이 됐어요. 경로당에도 다시 나가요.' : '백신 소식이 없어서 끝까지 불안했어요. 맞을 수 있었다면 좋았을 텐데요.',
      c.m === 'neg' ? '나이 든 사람이 먼저 안심할 수 있게 해 주면 좋겠어요.' : '다시 이웃들과 차 한잔할 수 있어서 감사해요.'] },
    { id: 'staff', tell: c => [
      c.u.transit > 0 ? '운행 중단으로 근무 일정이 계속 바뀌었고, 승객들 항의를 우리가 다 받았어요.'
        : c.u.travel > 0 ? '이동 제한 안내와 검문까지 맡아 업무가 두 배가 됐어요.' : '승강장이 붐벼서 감염이 가장 무서웠어요. 그래도 매일 근무했죠.',
      c.r.infected > 150 ? '동료 중에도 확진자가 나와서 인력이 모자랐어요.' : '다행히 동료들 사이에 큰 감염은 없었어요.',
      c.m === 'neg' ? '현장 인력의 안전과 보상도 정책에 넣어 주세요.' : '승객들이 질서를 지켜 줘서 한결 편해졌어요.'] },
    { id: 'clerk', tell: c => [
      c.help ? '지원금과 소득 지원 신청이 밀려들었지만, 주민들이 고마워해 줘서 보람이 있었어요.' : '지원을 요청하는 민원이 쏟아졌는데, 드릴 수 있는 게 없어 죄송했어요.',
      c.budget < 20 ? '예산이 바닥나 정책을 멈춰야 했던 순간이 가장 힘들었어요.' : '예산이 ' + Math.round(c.budget) + ' 남을 만큼 아껴 써서 마지막까지 정책을 이어 갈 수 있었어요.',
      c.m === 'neg' ? '주민 한 분 한 분의 사정을 살피는 정책이 더 필요해요.' : '다 함께 버틴 시간이었어요. 주민들의 협조에 감사드립니다.'] }
  ];

  const ctxOf = (G, m) => {
    const u = k => G.policy.used[k] || 0, r = FT.result(G);
    return { r, m, u: { dist: u('dist'), remote: u('remote'), vacc: u('vacc'), treat: u('treat'), transit: u('transit'), travel: u('travel') },
             help: u('income') > 0 || G.policy.debtBought > 0 || G.grantsUsed > 0, beds: G.policy.bedsBought > 0,
             over: G.overflowDays, econMin: G.econMin, budget: G.budget };
  };

  // 구성원 한 명의 이야기 대사
  function lines(id, G) {
    const w = FT.Workers.get(id), fl = flow(id, G), t = MEMBERS.find(x => x.id === id).tell(ctxOf(G, fl.mood));
    const face = fl.mood === 'pos' ? 'happy' : fl.mood === 'neg' ? 'sad' : 'neutral';
    return { bg: fl.mood === 'pos' ? 'happy' : fl.mood === 'neg' ? 'worry' : 'happy', cast: [w.char, 'seojin'], lines: [
      L('', '', (w.name.includes(w.job) ? w.name : w.job + ' ' + w.name) + '의 이야기 — ' + fl.label),
      L(w.char, face, '“' + t[0] + '”'), L(w.char, face, '“' + t[1] + '”'), L(w.char, fl.mood === 'neg' ? 'worry' : 'smile', '“' + t[2] + '”'),
      L('seojin', fl.mood === 'neg' ? 'worry' : 'smile', fl.mood === 'neg' ? '들려주셔서 고마워요. 이 목소리를 다음 대응에 꼭 반영할게요.' : '함께 버텨 주셔서 고마워요. 일상이 이어지도록 계속 살필게요.')] };
  }

  // 구성원 선택 화면: 카드를 눌러 이야기를 듣고, 다시 돌아와 다른 사람을 고른다
  function open(G, back) {
    const seen = {};
    const n = FT.UI.make('');
    function render() {
      n.innerHTML = '<h2>🗣️ 구성원의 이야기</h2><p>한 분을 골라 이번 방역을 어떻게 겪었는지 들어 보세요. (' + Object.keys(seen).length + '/' + MEMBERS.length + ' 확인)</p><div class="vgrid">' +
        MEMBERS.map(m => {
          const w = FT.Workers.get(m.id), f = flow(m.id, G);
          return '<button class="vcard ' + f.mood + (seen[m.id] ? ' seen' : '') + '" data-id="' + m.id + '"><canvas class="wface" width="72" height="84" data-w="' + m.id + '" data-e="' + FT.Workers.faceOf({ mood: f.mood }) + '"></canvas>' +
            '<b>' + w.name + '</b><small>' + w.job + '</small><span class="flow">' + f.label + (seen[m.id] ? ' ✓' : '') + '</span></button>';
        }).join('') + '</div><div class="row right"><button class="alt" id="vBack">결과로</button></div>';
      FT.Workers.paint(n);
      n.querySelector('#vBack').onclick = back;
      n.querySelectorAll('.vcard').forEach(b => b.onclick = async () => {
        const v = lines(b.dataset.id, G);
        await FT.VN.play(v.lines, { bg: v.bg, cast: v.cast });
        seen[b.dataset.id] = true; render();
      });
    }
    render(); FT.UI.show(n);
  }

  return { MEMBERS, flow, lines, open };
})();
