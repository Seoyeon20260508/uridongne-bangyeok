// endings.js — 결말 '일상 회복 컷씬' 데이터: 시설별 상태를 실제 플레이 기록에서 계산한다.
// 그림(good/state)·설명·주인 대사가 모두 같은 상태를 쓰도록 한 곳에서 정한다.
//   good    = 번성(일상이 회복된 모습)
//   closed  = 제한을 오래 유지해 문을 닫은 모습 (거리두기 계열 시설만)
//   afraid  = 제한은 적은데 감염이 퍼져 손님이 끊긴 모습 (거리두기 계열 시설만)
//   bad     = 그 밖의 시설이 겪은 피해
// 문장 값이 배열이면 [정책을 쓴 경우, 쓰지 않은 경우] 순서다.
globalThis.FT = globalThis.FT || {};

FT.Endings = (function () {
  const DIST = ['school', 'diner', 'shops', 'leisure'];       // 거리두기 단계를 따르는 시설
  const P = {
    school: { chars: ['w_teacher', 'haneul'],
      text: { good: ['교실에 아이들의 웃음소리가 돌아왔어요. 필요한 만큼만 접촉을 줄인 덕분입니다.', '큰 제한 없이도 감염이 번지지 않아 학교는 평소처럼 수업을 이어 갔어요.'],
        closed: '거리두기가 길게 이어져 학교는 오랫동안 원격수업을 했어요. 감염은 막았지만 아이들의 배움과 친구 관계에는 부담이 컸습니다.',
        afraid: '학교는 문을 열었지만 감염이 퍼지면서 결석하는 학생이 늘어 빈 교실이 생겼어요. 접촉 줄이기가 부족했습니다.' },
      say: { good: '교실이 아이들 웃음소리로 가득해요. 이게 일상이죠.', closed: '원격수업이 너무 길어졌어요. 아이들 얼굴을 못 본 지 오래라 마음이 무겁습니다.',
        afraid: '아픈 아이들이 늘어서 교실이 텅 비어 가요. 수업을 이어 가기가 어렵습니다.' } },
    diner: { chars: ['w_diner', 'w_cafe'],
      text: { good: ['식당과 카페에 손님이 돌아와 다시 북적입니다. 영업 제한이 짧았던 덕분이에요.', '영업 제한 없이도 감염이 번지지 않아 식당가는 평소처럼 북적입니다.'],
        closed: '영업시간 제한이 길어 식당과 카페 매출이 크게 줄었어요. 감염은 막았지만 가게들이 버티기 힘들었습니다.',
        afraid: '문은 열었지만 확진자 소식에 손님이 발길을 끊었어요. 제한 없이 감염이 번진 대가입니다.' },
      say: { good: '오늘도 줄 서서 커피를 사 가시네요. 장사가 잘돼요!', closed: '제한이 길어서 매출이 반토막이에요. 월세 내기도 빠듯합니다.',
        afraid: '가게는 열었는데 손님이 없어요. 다들 확진자 소식에 무서워서 안 나오세요.' } },
    shops: { chars: ['w_mart', 'w_pharm'],
      text: { good: ['마트와 약국에 손님이 안심하고 찾아옵니다. 위생 수칙이 자리 잡았어요.', '감염이 크지 않아 마트와 약국은 평소처럼 돌아갑니다.'],
        closed: '제한이 길어 상가는 오랫동안 손님이 줄었어요. 감염은 막았지만 장사에는 타격이 컸습니다.',
        afraid: '감염이 퍼지면서 손님 발길이 끊겨 상가가 한산해졌어요.' },
      say: { good: '생필품 수요가 꾸준해서 가게가 잘 돌아가요.', closed: '제한이 길어서 손님이 크게 줄었어요.', afraid: '감염이 퍼지니 다들 장 보러도 안 나와요. 가게가 텅 비었습니다.' } },
    leisure: { chars: ['w_trainer'],
      text: { good: ['헬스장과 공원에 사람들이 돌아왔어요. 필요할 때만 제한한 덕분입니다.', '큰 제한 없이도 감염이 번지지 않아 헬스장과 공원이 활기찹니다.'],
        closed: '거리두기가 길어져 헬스장은 오랫동안 문을 닫았고 공원도 한산했어요.',
        afraid: '헬스장은 문을 열었지만 감염이 퍼지면서 회원들이 오지 않아 텅 비었어요. 접촉 줄이기가 부족했습니다.' },
      say: { good: '회원들이 다시 몰려와요! 공원에서 달리는 분들도 많고요.', closed: '몇 주째 문을 못 열어서 기구 대출금이 쌓이고 있어요.',
        afraid: '문은 열었는데 회원이 한 명도 안 와요. 다들 감염이 무서워서 집에 계세요.' } },
    hospital: { chars: ['mina'],
      text: { good: ['병상에 여유가 생기자 의료진도 숨을 돌립니다. 병상 확충과 치료제가 큰 힘이 되었어요.', '중증 환자가 병상 안에서 감당되어 의료진이 버틸 수 있었어요.'],
        bad: '병원은 한계까지 몰렸습니다. 병상이 모자란 날이 {over}일이나 이어졌어요.' },
      say: { good: '병상에 여유가 있어서 환자 한 분 한 분을 제대로 돌볼 수 있어요.', bad: '병상이 모자라 복도에서 환자를 돌봤어요. 더는 버티기 어려웠습니다.' } },
    health: { chars: ['w_hcw'],
      text: { good: ['검사와 접종 줄이 줄어들며 보건소가 한가해졌어요. 조기 발견과 면역이 마을을 지켰습니다.', '감염이 크게 퍼지지 않아 보건소는 비교적 한가했어요.'],
        bad: '보건소는 폭증하는 감염을 따라잡지 못하고 한계에 부딪혔습니다.' },
      say: { good: '이제 한숨 돌렸어요. 힘들었지만 보람이 있었어요.', bad: '감염이 너무 빨리 퍼져 역학조사가 따라가지 못했어요.' } },
    company: { chars: ['w_office'],
      text: { good: ['재택근무로 출퇴근 접촉이 줄었고, 일상 복귀도 부드러웠어요.', '감염이 크지 않아 회사는 평소처럼 출근하고 있어요.'],
        bad: '감염이 이어지면서 회사도 큰 타격을 입었습니다.' },
      say: { good: ['재택근무 덕분에 출퇴근 걱정은 덜었어요.', '평소와 다름없이 출근하고 있어요.'], bad: '감염이 계속 이어져서 회사도 힘들었어요.' } },
    subway: { chars: ['w_staff'],
      text: { good: ['승강장의 혼잡이 풀리고 승객들이 간격을 두고 줄을 섭니다. 이동 관리가 효과를 냈어요.', '감염이 크지 않아 지하철은 평소처럼 오가고 있어요.'],
        bad: '감염이 퍼지면서 출퇴근 승강장이 혼잡하고 불안이 컸습니다.' },
      say: { good: ['승객들이 간격을 지켜 줘서 한결 수월해요.', '승객들이 마스크를 잘 쓰고 줄도 잘 서 줘요.'], bad: '승강장이 빽빽하고 아픈 승객도 많아서 무서웠어요.' } },
    city: { chars: ['w_clerk'],
      text: { good: ['재난지원금과 소득 지원이 주민들에게 큰 힘이 되었어요. 경제도 서서히 회복됩니다.', '경제가 크게 흔들리지 않아 구청에 들어오는 지원 요청도 많지 않았어요.'],
        bad: '경제 충격이 커서 회복이 더딥니다. 지원 정책이 더 필요했어요.' },
      say: { good: ['지원금과 소득 지원 신청이 밀려들지만 고맙다고들 하셔서 보람이 있어요.', '민원은 평소 수준이에요.'], bad: '지원을 요청하는 민원이 쏟아지는데 드릴 수 있는 게 부족해 죄송해요.' } }
  };

  // 플레이 전체 기록에서 뽑은 지표
  function metrics(G) {
    const days = Math.max(1, G.day), u = k => (G.policy.used[k] || 0) / days;
    return { days, strict: (G.strictDays || 0) / days, over: G.overflowDays, econAvg: G.econSum / days,
      severe: FT.reduction(G) < 0.3 || G.overflowDays >= 8,                  // 방역에 실패해 감염이 크게 퍼졌는가
      used: { dist: u('dist') >= 0.1, health: u('test') + u('vacc') + u('mask') >= 0.2, remote: u('remote') >= 0.2, subway: u('transit') + u('travel') >= 0.1,
        bed: G.policy.bedsBought > 0 || u('treat') > 0, help: u('income') > 0 || G.grantsUsed > 0 || G.policy.debtBought > 0 } };
  }

  // 시설 상태 하나를 정한다: 'good' | 'closed' | 'afraid' | 'bad'
  function stateOf(id, m) {
    if (DIST.includes(id)) return m.strict >= 0.35 ? 'closed' : m.severe ? 'afraid' : 'good';
    if (id === 'hospital') return m.over <= 2 ? 'good' : 'bad';
    if (id === 'city') return m.econAvg >= 80 ? 'good' : 'bad';
    return m.severe ? 'bad' : 'good';
  }
  const usedOf = (id, m) => id === 'hospital' ? m.used.bed : id === 'health' ? m.used.health : id === 'company' ? m.used.remote
    : id === 'subway' ? m.used.subway : id === 'city' ? m.used.help : m.used.dist;
  const pick = (v, used) => Array.isArray(v) ? (used ? v[0] : v[1]) : v;

  // 컷씬 패널 목록: { id, state, good, title, text, quote:{name, mood, text}, chars }
  function build(G) {
    const m = metrics(G);
    return Object.keys(P).map(id => {
      const p = P[id], st = stateOf(id, m), used = usedOf(id, m), b = FT.Map.get(id), w = FT.Workers.forBuilding(id)[0], good = st === 'good';
      const text = pick(p.text[st], used).replace('{over}', m.over);
      return { id, state: st, good, chars: p.chars, text,
        title: b.name + (good ? ' — 일상 회복' : st === 'closed' ? ' — 오래 이어진 제한' : st === 'afraid' ? ' — 손님이 끊김' : ' — 회복 지연'),
        quote: w ? { name: w.name, mood: good ? 'pos' : 'neg', text: pick(p.say[st], used) } : null };
    });
  }

  return { build, metrics, stateOf };
})();
