// buildings.js — 마을 건물: 이름·색·설명·연결된 정책
// ring   = 마을 순환로를 따라 놓이는 순서(0~9, 위쪽부터 시계 방향). 위치는 roads.js 에서 계산한다.
// pol    = 이 건물을 눌러 조정하는 특수 정책 (policy.js 의 키, 'bed'·'grant'·'debt' 는 1회성 구매)
// group  = 'dist' 이면 포괄적 정책(거리두기)의 영향을 받는 시설. 건물을 눌러도 정책은 없고 포괄적 정책 창으로 안내한다.
// info   = 건물 창에 보여 줄 현재 상태(함수)
globalThis.FT = globalThis.FT || {};

FT.BUILDINGS = [
  { id: 'school', name: '학교', icon: '🏫', ring: 0, color: '#f2b84b', pol: [], group: 'dist',
    tip: '학생들이 하루 종일 모여 있어 접촉 수가 많은 곳입니다. 거리두기 단계에 따라 등교 인원과 수업 방식이 달라집니다.' },
  { id: 'health', name: '보건소', icon: '⚕️', ring: 1, color: '#6fc8b8', pol: ['test', 'vacc', 'mask'],
    tip: '검사로 증상 전 전파자(E2)와 경증자(I1)를 찾아 격리하고, 백신으로 감수성자 S를 면역자 V로 옮깁니다. 마스크·위생 캠페인도 보건소가 맡습니다.' },
  { id: 'company', name: '회사', icon: '🏢', ring: 2, color: '#8fa8c4', pol: ['remote'],
    tip: '재택근무는 출퇴근·사무실 접촉을 줄이고, 거리두기로 인한 경제 피해를 일부 완화합니다.' },
  { id: 'hospital', name: '병원', icon: '🏥', ring: 3, color: '#ef8b8b', pol: ['bed', 'treat'],
    tip: '중증자(I2)가 병상 용량을 넘으면 사망률이 크게 오릅니다. 병상을 늘리거나 치료제로 중증 비율과 사망률을 낮춥니다.',
    info: G => '<div class="pol"><h4>🛏️ 현재 입원 ' + Math.round(G.state.I2) + ' / 병상 ' + FT.effects(G.policy).beds + '</h4><small>' +
      (G.state.I2 > FT.effects(G.policy).beds ? '병상이 모자라 입원하지 못한 중증자가 병원 앞에 줄을 서 있습니다!' : '병상에 여유가 있습니다.') + '</small></div>' },
  { id: 'subway', name: '지하철역', icon: '🚇', ring: 4, color: '#6fb8dc', pol: ['transit', 'travel'],
    tip: '출퇴근 혼잡으로 접촉이 많고 다른 지역에서 사람이 들어오는 관문입니다. 운행을 멈추거나 지역 간 이동을 제한할 수 있습니다.' },
  { id: 'city', name: '구청', icon: '🏛️', ring: 5, color: '#c4ab86', pol: ['grant', 'income', 'debt'],
    tip: '방역 때문에 위축된 경제를 되살리는 정책을 시행합니다. 전 국민 재난지원금, 실직·휴업자 소득 지원, 부채 구제가 있습니다.' },
  { id: 'shops', name: '상가', icon: '🛒', ring: 6, color: '#7cc98f', pol: [], group: 'dist',
    tip: '마트와 약국이 모인 상가입니다. 많은 사람이 오가지만 꼭 필요한 곳이라, 거리두기가 강해져도 운영을 이어 갑니다.' },
  { id: 'diner', name: '식당가', icon: '🍜', ring: 7, color: '#f08f5a', pol: [], group: 'dist',
    tip: '식당과 카페가 모인 거리입니다. 마주 앉아 마스크 없이 먹고 마시는 곳이라 전파 위험이 큽니다. 영업시간·인원 제한은 거리두기 단계로 정합니다.' },
  { id: 'leisure', name: '체육·여가', icon: '🏋️', ring: 8, color: '#e5bd4f', pol: [], group: 'dist',
    tip: '헬스장과 공원이 있는 곳입니다. 실내 운동 시설은 전파 위험이 높아 먼저 제한하고, 야외 공원은 비교적 안전해 시민의 숨통이 됩니다.' },
  { id: 'apartment', name: '아파트 단지', icon: '🏘️', ring: 9, color: '#b9a4d8', pol: [],
    tip: '주민들이 사는 곳입니다. 거리두기와 이동 제한이 강해지면 더 많은 주민이 집에 머뭅니다.',
    info: G => '<div class="pol"><h4>🏠 집에 머무는 주민 ' + Math.round(FT.stayRatio(G.policy) * 100) + '%</h4><small>나머지 주민은 길을 오가며 일하고 생활합니다. ' +
      '집에 머무는 사람이 많을수록 접촉이 줄지만 경제 활동도 함께 줄어듭니다.</small></div>' },
  { id: 'grave', name: '묘역', icon: '🪦', ring: -1, noRoad: true, color: '#9aa39a', pol: [],
    tip: '감염병으로 세상을 떠난 주민들이 잠든 곳입니다. 묘비 하나는 주민 약 50명을 뜻합니다.',
    info: G => '<div class="pol"><h4>누적 사망 ' + Math.round(G.state.D) + '명</h4><small>병상 초과와 늦은 대응이 사망을 크게 늘립니다.</small></div>' }
];
FT.getBuilding = id => FT.BUILDINGS.find(b => b.id === id);
