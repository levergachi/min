// 판마다 다른 이야기. 규칙과 데이터만 둔다: 화면(DOM)도 전투 코드도 모른다. 그림은 maps.js, 실행은 rush.js 의 '16-4. 이야기' 묶음.
// 한 판 = 틀 하나(이야기) + 맵 + 특별 규칙. 진행 u(0~1)는 rush.js 의 prog(). 미션 동안은 u 가 멈추므로 사건이 미션과 겹치지 않는다.
// 흐름은 늘 조용한 시작 → 불어남 → 뒤집힘 → 마지막 20% 폭발. 단계 번호만으로 정해져서 다시 해도 같은 이야기다.
import * as TR from '../../shared/trial.js?v=m2-28';
import { GIM } from './gim.js?v=m2-28';
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
const lerp = (P, u) => { let i = 1; while (i < P.length - 1 && P[i][0] < u) i++; const [a, x] = P[i - 1], [b, y] = P[i]; return x + (y - x) * cl((u - a) / (b - a || 1), 0, 1); };

/** 적 무리의 성격. c 수 · hp 체력 · sp 빠르기 · sz 크기 · atk 공격 간격(작을수록 자주). c×hp 를 1 가까이 두어 전체 양은 비슷하다 */
export const MIX = {
  norm:  { c: 1,    hp: 1,    sp: 1,    sz: 1,    atk: 1 },
  few:   { c: .58,  hp: 1.6,  sp: .9,   sz: 1.2,  atk: 1 },      // 적지만 단단하다
  swarm: { c: 1.3,  hp: .7,   sp: 1.08, sz: .84,  atk: 1.15 },   // 작고 빠른 떼
  shoot: { c: .78,  hp: 1.05, sp: .9,   sz: 1,    atk: .86 },    // 멀리서 쏜다
  split: { c: .85,  hp: 1,    sp: 1,    sz: 1.05, atk: 1, spl: .16 },   // 쓰러지면 둘로 나뉜다
  wall:  { c: .85,  hp: 1,    sp: .92,  sz: 1.05, atk: 1.05, shd: .24 }  // 방패를 든 적이 섞인다
};
/** 적 수의 오르내림(기본 흐름에 곱한다). 끝 20%의 폭발은 fin() 이 따로 붙인다 */
export const CV = {
  even:  [[0, 1], [1, 1]],
  waves: [[0, 1], [.14, 1.25], [.24, .75], [.42, 1.3], [.52, .75], [.7, 1.25], [1, 1]],
  late:  [[0, .9], [.5, .72], [.7, .9], [1, 1.12]],
  early: [[0, 1.1], [.2, 1.5], [.45, 1.15], [.7, .8], [1, .95]],
  peaks: [[0, 1], [.28, 1.35], [.38, .7], [.58, 1.3], [.68, .8], [1, 1]],
  hush:  [[0, 1], [.35, .65], [.66, .6], [.8, .85], [1, 1.1]]
};
/** 폭풍 전 고요(.7~.8) → 폭발(.8~1) */
const fin = u => u < .68 ? 1 : lerp([[.68, 1], [.76, .72], [.8, 1], [.88, 1.18], [1, 1.3]], u);
export const crowdMul = (st, u) => lerp(CV[st.cv], u) * fin(u) * MIX[mixAt(st, u)].c;
export const mixAt = (st, u) => { let k = st.mix[0][1]; for (const [a, m] of st.mix) if (u >= a) k = m; return k; };
export const BURST = .8;

/** 특별 규칙. say 는 규칙이 시작될 때 한 줄 */
export const RULE = {
  none:   { n: '', say: '' },
  dark:   { n: '어둠', say: '불이 꺼졌어요. 내 손전등 안을 잘 보세요' },
  ice:    { n: '빙판', say: '바닥이 미끄러워요. 조금 일찍 방향을 바꿔요' },
  sand:   { n: '모래바람', say: '모래바람이 불면 옆으로 밀려요' },
  lowg:   { n: '낮은 중력', say: '몸이 둥실 떠요. 맞은 적도 멀리 날아가요' },
  tide:   { n: '밀물과 썰물', say: '물속에서는 느려져요. 모래톱 위에서 싸워요' },
  belt:   { n: '컨베이어', say: '바닥이 움직여요. 화살표 방향을 보세요' },
  train:  { n: '지나가는 열차', say: '빨간 선로가 보이면 위아래로 비켜요' },
  parade: { n: '퍼레이드', say: '퍼레이드 차는 우리 편이에요. 적을 길로 끌어들여요' },
  lift:   { n: '엘리베이터', say: '층이 바뀔 때마다 다른 적이 타요' },
  bell:   { n: '거래소 종', say: '종이 울리면 골드가 쏟아지고 적도 빨라져요' },
  lava:   { n: '분화', say: '땅이 붉어지면 곧 터져요' },
  wind:   { n: '돌풍', say: '바람이 부는 쪽으로 밀려요. 방향이 자꾸 바뀌어요' },
  dream:  { n: '느린 시간', say: '보라색 물결이 오면 적이 잠깐 느려져요' },
  scan:   { n: '보안 광선', say: '줄이 두 개 나오면 그 사이나 바깥으로 비켜요' }
};
/** 중간 자리(1/3·2/3). mid 중간 보스 하나 · pN 꼬마 대장 N마리 · gift 보급 상자 · hunt 추격자 */
/** 마지막 자리. boss 보통 · one 아주 센 하나 · twin 쌍둥이 · rush 셋이 이어서 · sleep 잠든 거인 · evo 알에서 깨어 자라는 보스 · siege 보스 없이 총공세 · horde 꼬마 대장 열 마리 · hunt 추격자의 마지막 */
export const FIN = {
  boss:  { t: '최종보스 등장', hp: [1] },
  one:   { t: '단 하나, 아주 센 보스', hp: [1.28], sz: 1.24 },
  twin:  { t: '쌍둥이 보스', hp: [.62, .5], tw: 1 },
  rush:  { t: '보스 셋이 차례로', hp: [.36, .36, .46], sz: .84 },
  sleep: { t: '거인이 깨어났어요', hp: [1.16], sz: 1.16 },
  evo:   { t: '알이 깨졌어요', hp: [.28, .36, .5], sz: .62, grow: .22 },
  siege: { t: '', hp: [] },
  horde: { t: '꼬마 대장 열 마리', hp: [1.05], n: 10 },
  hunt:  { t: '추격자의 마지막 승부', hp: [1.05], sz: 1.08 }
};
/** 사건. roar 거인의 포효 · ring 포위 · side 한쪽에서 줄지어 · hush 잠깐 고요 · gold 골드 비 · elite 정예 셋 · bulls 황소 떼(우리 편) · quake 연속 폭발 · peek 추격자가 잠깐 · floor 층 이동 · bell 종 */
export const EV = ['roar', 'ring', 'side', 'hush', 'gold', 'elite', 'bulls', 'quake', 'peek', 'floor', 'bell'];

// k 이름표 · n 제목 · p 출격 화면 한 줄 · m 맵 후보 · r 규칙 · mix 무리 변화 · cv 수의 흐름 · mid 중간 자리 둘 · fin 마지막 · ob 장애물 · ev [언제, 사건] · b 시작·중간·끝 한 줄
const T = (k, n, p, from, m, r, mix, cv, mid, f, ob, ev, b) => ({ k, n, p, from, maps: m.split(' '), rule: r, mix, cv, mid: mid.split(' '), fin: f, ob: ob.split(' '), ev, b });
/** 처음 다섯 단계: 한 판에 새로운 것 하나씩 */
export const FIRST = [
  T('s1', '첫 출근길', '천천히 움직이고 피하는 연습', 1, 'street', 'none', [[0, 'norm']], 'even', 'mid mid', 'boss', 'barrel crate', [], ['주식개미 첫날이에요. 가볍게 몸을 풀어요', '적이 조금씩 늘어나요', '저기 대장이 와요!']),
  T('s2', '오아시스의 꼬마 대장', '꼬마 대장 셋이 한꺼번에 나와요', 2, 'oasis', 'none', [[0, 'norm']], 'even', 'mid p3', 'boss', 'barrel crate wall', [], ['물 한 모금 마시고 갈까요?', '꼬마 대장 셋이 길을 막아요', '모래 밑에서 큰 것이 올라와요']),
  T('s3', '눈싸움 하는 날', '바닥이 미끄러워요', 3, 'snow', 'ice', [[0, 'norm'], [.45, 'swarm']], 'waves', 'mid mid', 'boss', 'barrel crate wall', [[.72, 'gold']], ['밤새 눈이 왔어요. 바닥이 반짝여요', '작은 눈뭉치들이 굴러와요', '오로라 아래 마지막 싸움이에요']),
  T('s4', '밀물이 오기 전에', '물이 차면 설 자리가 좁아져요', 4, 'beach', 'tide', [[0, 'norm'], [.58, 'few']], 'late', 'mid gift', 'one', 'barrel crate wall pad', [[.75, 'side']], ['썰물이라 모래톱이 넓어요', '물이 차오르기 전에 자리를 잡아요', '파도를 타고 아주 큰 놈이 와요']),
  T('s5', '우주 정거장의 쌍둥이', '마지막 보스가 둘이에요', 5, 'space', 'lowg', [[0, 'norm'], [.4, 'shoot'], [.75, 'swarm']], 'peaks', 'mid p5', 'twin', 'barrel crate wall turret', [[.25, 'ring'], [.58, 'gold']], ['몸이 가벼워요. 여기는 우주예요', '정거장 뒤쪽에서 쏘기 시작해요', '똑같이 생긴 둘이 함께 왔어요'])
];
/** 단계를 섞어 쓰는 이야기들 */
export const POOL = [
  T('giant', '잠든 거인', '살금살금. 끝에는 결국 눈을 떠요', 6, 'palace jungle gold', 'none', [[0, 'norm'], [.38, 'few'], [.8, 'swarm']], 'hush', 'gift mid', 'sleep', 'wall wall crate barrel spike', [[.25, 'hush'], [.42, 'roar'], [.58, 'roar']], ['저기 누가 자고 있어요. 쉿!', '거인이 뒤척였어요', '눈을 떴다! 모두 달려요']),
  T('twins', '거울 속 두 대장', '둘을 다 쓰러뜨려야 끝나요', 7, 'park candy library', 'none', [[0, 'norm'], [.55, 'split']], 'peaks', 'mid p4', 'twin', 'crate barrel pad wall', [[.27, 'side'], [.72, 'ring']], ['거울 하나가 깨져 있어요', '그림자가 둘로 보여요', '하나는 진짜, 하나도 진짜!']),
  T('ten', '대장이 열 마리', '작은 대장들이 떼로 몰려와요', 9, 'factory street jungle', 'none', [[0, 'norm'], [.45, 'swarm']], 'late', 'gift p6', 'horde', 'barrel barrel crate wall', [[.42, 'ring'], [.58, 'bulls']], ['오늘은 회의가 있대요', '대장들이 하나둘 모여요', '회의 끝! 열 마리가 뛰어나와요']),
  T('solo', '단 하나의 적', '중간 보스 없이 진짜 센 하나만', 8, 'moon palace roof', 'none', [[0, 'few'], [.8, 'norm']], 'hush', 'gift gift', 'one', 'wall crate turret', [[.25, 'hush'], [.58, 'elite']], ['이상할 만큼 조용해요', '멀리서 발소리가 들려요', '오직 하나. 하지만 정말 세요']),
  T('three', '삼 형제의 순서', '보스 셋이 쉬지 않고 이어 나와요', 10, 'subway floor volcano', 'none', [[0, 'norm'], [.5, 'wall']], 'waves', 'mid gift', 'rush', 'barrel crate spike pad', [[.25, 'side'], [.72, 'elite']], ['번호표를 뽑고 기다린대요', '첫째가 몸을 풀고 있어요', '첫째, 둘째, 셋째 모두 와요']),
  T('hunter', '끝까지 쫓아오는 추격자', '이겨도 다시 와요. 마지막에 끝장내요', 7, 'chip library jungle', 'none', [[0, 'norm'], [.6, 'shoot']], 'even', 'hunt hunt', 'hunt', 'wall crate barrel saw', [[.25, 'peek'], [.58, 'peek']], ['누군가 뒤를 밟고 있어요', '또 왔어요! 아까보다 화났어요', '더는 도망치지 않아요']),
  T('siege', '마감 십 분 전', '보스는 없어요. 끝까지 버티면 이겨요', 6, 'floor nasdaq street', 'none', [[0, 'norm'], [.38, 'swarm'], [.6, 'few'], [.8, 'swarm']], 'late', 'mid p5', 'siege', 'barrel barrel crate turret', [[.25, 'gold'], [.72, 'hush'], [.9, 'ring']], ['오늘은 마감까지 버티는 날이에요', '주문이 밀려들기 시작해요', '마감 직전! 전부 쏟아져요']),
  T('egg', '수상한 알', '깨질 때마다 더 크게 자라요', 9, 'volcano jungle glacier', 'none', [[0, 'norm'], [.45, 'split']], 'even', 'mid gift', 'evo', 'crate barrel spike wall', [[.42, 'roar'], [.72, 'roar']], ['따뜻한 알이 하나 놓여 있어요', '알에 금이 갔어요', '태어났다! 그런데 자꾸 커져요']),
  T('blackout', '정전된 밤', '손전등이 닿는 곳만 보여요', 8, 'apt server library', 'dark', [[0, 'norm'], [.4, 'few'], [.75, 'norm']], 'even', 'mid p4', 'boss', 'barrel crate wall', [[.27, 'hush'], [.58, 'ring']], ['누가 두꺼비집을 내렸어요', '어둠 속에서 눈이 반짝여요', '불이 돌아오기 전에 끝내요']),
  T('skate', '빙판 장날', '미끄러지며 떼를 몰아요', 11, 'snow glacier', 'ice', [[0, 'swarm'], [.6, 'few'], [.8, 'swarm']], 'early', 'p5 mid', 'boss', 'barrel barrel crate pad wall', [[.25, 'ring'], [.72, 'gold']], ['장이 섰어요. 그런데 바닥이 얼음이에요', '좌판이 우르르 미끄러져요', '얼음이 갈라지는 소리가 나요']),
  T('storm', '모래폭풍 상인', '바람이 불 때마다 밀려나요', 6, 'gold oasis', 'sand', [[0, 'norm'], [.36, 'shoot'], [.7, 'swarm']], 'waves', 'gift mid', 'boss', 'wall wall crate barrel', [[.42, 'side'], [.75, 'gold']], ['모래 냄새가 나요. 바람이 바뀌었어요', '모래 속에서 상인들이 덤벼요', '폭풍의 눈으로 들어왔어요']),
  T('orbit', '둥실둥실 궤도', '맞은 적이 멀리 날아가요', 12, 'space moon', 'lowg', [[0, 'swarm'], [.5, 'norm']], 'peaks', 'p6 mid', 'one', 'barrel turret crate wall', [[.25, 'gold'], [.58, 'elite']], ['발이 땅에 잘 안 닿아요', '떠다니던 것들이 모여들어요', '궤도 밖에서 큰 그림자가 와요']),
  T('tide', '사라지는 모래톱', '물이 드나드는 길에서 싸워요', 10, 'beach', 'tide', [[0, 'norm'], [.38, 'swarm'], [.65, 'few']], 'waves', 'mid p5', 'rush', 'barrel crate pad', [[.27, 'gold'], [.72, 'side']], ['조개를 줍던 아침이에요', '바다가 조금씩 가까워져요', '파도마다 하나씩 올라와요']),
  T('express', '급행열차', '선로를 비켜 주고 적을 치이게 해요', 7, 'subway', 'train', [[0, 'norm'], [.55, 'wall']], 'peaks', 'mid gift', 'boss', 'barrel crate wall', [[.42, 'side'], [.72, 'ring']], ['다음 열차가 곧 들어온대요', '승객이 아니라 적이 내렸어요', '막차가 전속력으로 와요']),
  T('factory', '멈추지 않는 공장', '바닥이 줄마다 다르게 움직여요', 9, 'factory chip', 'belt', [[0, 'norm'], [.38, 'wall'], [.66, 'swarm']], 'early', 'p4 mid', 'boss', 'barrel barrel crate saw', [[.25, 'side'], [.58, 'gold']], ['아침 조가 출근했어요', '불량품이 섞여 나와요', '기계가 과열됐어요!']),
  T('lift', '꼭대기까지', '층마다 다른 적이 타요', 8, 'apt', 'lift', [[0, 'norm'], [.24, 'swarm'], [.42, 'few'], [.6, 'shoot'], [.8, 'swarm']], 'even', 'mid p5', 'one', 'crate barrel wall', [[.22, 'floor'], [.4, 'floor'], [.58, 'floor'], [.76, 'floor']], ['꼭대기 층에 초대장이 왔어요', '올라갈수록 시끄러워요', '맨 위층 문이 열렸어요']),
  T('bell', '종 치는 거래소', '종이 울리면 골드와 적이 같이 와요', 8, 'floor', 'bell', [[0, 'norm'], [.38, 'swarm'], [.6, 'norm']], 'peaks', 'gift mid', 'boss', 'crate barrel turret', [[.25, 'bell'], [.58, 'hush'], [.75, 'bell']], ['개장까지 잠깐 남았어요', '점심시간은 조용해요', '폐장 종! 마지막 주문이 몰려요']),
  T('vault', '금고에 들어온 손님', '보안 광선을 피하며 싸워요', 11, 'vault', 'scan', [[0, 'few'], [.5, 'norm'], [.8, 'swarm']], 'hush', 'gift p4', 'boss', 'wall crate barrel', [[.25, 'gold'], [.58, 'elite']], ['경보가 울리지 않게 조심해요', '감시 광선이 켜졌어요', '금고 문이 닫히고 있어요']),
  T('lava', '부글부글 화산', '붉어진 땅에서 얼른 비켜요', 10, 'volcano', 'lava', [[0, 'norm'], [.4, 'split'], [.8, 'norm']], 'late', 'mid mid', 'boss', 'wall crate barrel', [[.27, 'quake'], [.72, 'quake']], ['발바닥이 따끈따끈해요', '산이 기침을 하기 시작했어요', '터진다! 마지막까지 움직여요']),
  T('cloud', '바람과 줄다리기', '바람 방향이 자꾸 바뀌어요', 9, 'cloud roof', 'wind', [[0, 'swarm'], [.45, 'shoot'], [.8, 'swarm']], 'waves', 'p5 gift', 'twin', 'pad crate barrel', [[.42, 'bulls'], [.72, 'gold']], ['귀가 멍할 만큼 높아요', '바람이 편을 바꿨어요', '양쪽에서 하나씩 날아와요']),
  T('dream', '느려지는 꿈', '시간이 느려질 때가 기회예요', 12, 'dream cloud', 'dream', [[0, 'norm'], [.35, 'swarm'], [.7, 'split']], 'peaks', 'mid p7', 'evo', 'pad crate barrel', [[.25, 'gold'], [.58, 'ring']], ['눈을 감았는데 앞이 보여요', '꿈이 점점 이상해져요', '깨기 직전이에요. 조금만 더!']),
  T('parade', '퍼레이드가 지나갈 때', '우리 편 꽃차가 적을 밀어내요', 8, 'park', 'parade', [[0, 'norm'], [.3, 'swarm'], [.66, 'few'], [.8, 'swarm']], 'early', 'p6 mid', 'siege', 'pad crate barrel', [[.42, 'gold'], [.72, 'bulls'], [.9, 'side']], ['음악 소리가 가까워져요', '구경꾼이 너무 많아요', '피날레! 전부 길로 쏟아져요']),
  T('rumor', '둘로 나뉘는 소문', '쓰러뜨리면 둘로 나뉘는 적이 있어요', 7, 'server library nasdaq', 'none', [[0, 'norm'], [.24, 'split'], [.8, 'split']], 'even', 'mid p5', 'boss', 'crate barrel crack wall', [[.42, 'ring'], [.72, 'hush']], ['이상한 소문이 돌아요', '소문이 소문을 낳아요', '소문의 주인이 나타났어요']),
  T('shield', '방패 행렬', '방패는 몇 번 때리면 깨져요', 9, 'palace floor vault', 'none', [[0, 'norm'], [.24, 'wall'], [.6, 'few'], [.8, 'wall']], 'peaks', 'gift p6', 'boss', 'barrel barrel crate spike', [[.25, 'side'], [.42, 'side'], [.75, 'ring']], ['북소리가 들려요', '방패가 줄지어 걸어와요', '행렬의 맨 뒤에 대장이 있어요']),
  T('sniper', '숨은 저격수', '적이 적은 대신 자주 쏘아요', 11, 'roof moon apt', 'none', [[0, 'norm'], [.24, 'shoot'], [.8, 'norm']], 'late', 'mid mid', 'boss', 'wall wall crate', [[.42, 'hush'], [.72, 'elite']], ['저 뒤쪽이 수상해요', '여기저기서 반짝! 움직여요', '숨을 곳이 없어졌어요']),
  T('tiny', '작은 것들의 반란', '작고 빠른 떼가 끝없이 와요', 6, 'candy jungle street', 'none', [[0, 'swarm'], [.62, 'norm'], [.8, 'swarm']], 'early', 'p6 gift', 'siege', 'barrel barrel saw crate', [[.25, 'ring'], [.58, 'bulls'], [.9, 'ring']], ['부스러기를 흘린 게 누구죠?', '작은 발자국이 사방에 있어요', '셀 수도 없어요. 버텨요!']),
  T('trap', '좁혀 오는 포위망', '빈틈을 찾아 뚫고 나가요', 10, 'gold snow roof', 'none', [[0, 'norm'], [.5, 'few']], 'even', 'p4 mid', 'boss', 'barrel pad crate wall', [[.25, 'ring'], [.42, 'ring'], [.58, 'ring'], [.75, 'ring']], ['발자국이 우리를 둘러싸고 있어요', '포위됐어요. 한쪽을 뚫어요', '원이 가장 작아졌어요']),
  T('shower', '황금 소나기', '골드 비가 내리는 짭짤한 판', 6, 'vault candy oasis', 'none', [[0, 'norm'], [.45, 'swarm']], 'waves', 'gift mid', 'boss', 'crate crate barrel pad', [[.25, 'gold'], [.42, 'gold'], [.75, 'gold']], ['하늘에서 짤랑짤랑 소리가 나요', '냄새를 맡고 도둑들이 왔어요', '제일 욕심 많은 놈이 왔어요']),
  T('bulls', '황소와 함께', '우리 편 황소 떼가 달려와요', 8, 'street chip oasis', 'none', [[0, 'norm'], [.38, 'swarm'], [.62, 'wall']], 'early', 'mid p7', 'rush', 'barrel crate pad turret', [[.25, 'bulls'], [.42, 'bulls'], [.75, 'bulls']], ['멀리서 땅이 울려요', '황소들이 우리 편이래요', '황소도 놀란 셋이 왔어요']),
  T('deep', '깊은 바다의 등불', '바닷속 어둠과 느린 물살', 12, 'deep', 'dark', [[0, 'few'], [.4, 'swarm'], [.7, 'shoot']], 'hush', 'p5 mid', 'sleep', 'wall crate barrel', [[.25, 'gold'], [.42, 'roar'], [.58, 'roar']], ['빛이 여기까지는 안 와요', '바닥이 숨을 쉬는 것 같아요', '바닥이 아니라 거인이었어요'])
];
/** 열 단계마다 한 장(章). 마지막 단계는 그 장에만 나오는 이야기다 */
export const CHAPTERS = [
  { n: '개미, 시장에 가다', open: '', maps: 'street floor park apt', end: T('open', '개장 종 대작전', '거래소 한복판, 보스 셋과 폐장 종', 10, 'floor', 'bell', [[0, 'norm'], [.24, 'swarm'], [.42, 'few'], [.62, 'wall'], [.8, 'swarm']], 'peaks', 'p5 mid', 'rush', 'barrel crate turret pad', [[.25, 'bell'], [.58, 'elite'], [.75, 'bell']], ['드디어 거래소에 도착했어요', '전광판이 온통 빨갛게 바뀌었어요', '큰손 셋이 차례로 내려와요']) },
  { n: '금고의 비밀', open: '금고 지도 한 장이 손에 들어왔어요', maps: 'vault subway server library', end: T('keeper', '금고를 지키는 거인', '보안 광선 사이에 거인이 잠들어 있어요', 20, 'vault', 'scan', [[0, 'few'], [.36, 'norm'], [.6, 'shoot'], [.8, 'swarm']], 'hush', 'gift p8', 'sleep', 'wall crate barrel turret', [[.25, 'gold'], [.42, 'roar'], [.58, 'roar']], ['지도가 가리킨 곳은 여기예요', '금괴 더미가 움직였어요', '금고지기가 눈을 떴어요!']) },
  { n: '사라진 막차', open: '어젯밤 막차가 돌아오지 않았대요', maps: 'subway factory chip nasdaq', end: T('last', '막차를 타라', '열차가 지나는 승강장에 대장 열 마리', 30, 'subway', 'train', [[0, 'norm'], [.3, 'swarm'], [.6, 'wall'], [.8, 'swarm']], 'waves', 'p6 mid', 'horde', 'barrel barrel crate wall', [[.25, 'side'], [.42, 'ring'], [.75, 'elite']], ['전광판에 막차라고 떠 있어요', '열차 안에 누가 타고 있어요', '문이 열리고 열 마리가 내려요']) },
  { n: '얼어붙은 시장', open: '거래가 꽁꽁 얼어붙었어요', maps: 'snow glacier moon roof', end: T('hatch', '오로라 아래의 알', '미끄러운 빙판에서 알이 세 번 자라요', 40, 'snow', 'ice', [[0, 'norm'], [.36, 'split'], [.62, 'few'], [.8, 'swarm']], 'late', 'mid p8', 'evo', 'wall crate barrel pad', [[.25, 'hush'], [.42, 'roar'], [.72, 'roar']], ['얼음 속에서 무언가 뛰고 있어요', '알의 온도가 올라가요', '얼음이 깨지고 태어났어요']) },
  { n: '달까지 가자', open: '달 뒷면에 새 시장이 열린대요', maps: 'space moon cloud volcano', end: T('moon', '달의 뒷면', '낮은 중력에서 가장 센 하나', 50, 'moon', 'lowg', [[0, 'few'], [.36, 'swarm'], [.6, 'shoot'], [.8, 'swarm']], 'peaks', 'p10 gift', 'one', 'wall turret crate barrel', [[.25, 'elite'], [.58, 'quake'], [.75, 'gold']], ['아무도 와 본 적 없는 곳이에요', '발자국이 우리 것이 아니에요', '달의 주인이 내려다봐요']) },
  { n: '꿈속의 상한가', open: '모두가 같은 꿈을 꾸기 시작했어요', maps: 'dream candy deep jungle', end: T('wake', '꿈꾸는 시장', '느려지는 시간 속 쌍둥이 꿈', 60, 'dream', 'dream', [[0, 'norm'], [.24, 'split'], [.45, 'swarm'], [.65, 'wall'], [.8, 'swarm']], 'waves', 'p7 mid', 'twin', 'pad crate barrel turret', [[.25, 'gold'], [.42, 'ring'], [.75, 'elite']], ['이 꿈의 끝에는 문이 있대요', '문 앞에 줄이 길어요', '문지기는 둘이에요. 이제 깨어나요']) }
];
export const ALL = [...FIRST, ...POOL, ...CHAPTERS.map(c => c.end)];
export const GAP = 6, chapterOf = s => CHAPTERS[Math.floor((s - 1) / 10) % CHAPTERS.length], partOf = s => Math.floor((s - 1) / (10 * CHAPTERS.length)) + 1;
/** 단계 → 이야기. 앞에서부터 차례로 정하므로 언제 물어도 같다. 여섯 단계 안에 같은 틀·다섯 단계 안에 같은 맵(고를 수 있을 때)·연달아 같은 마지막은 피한다 */
const LINE = [null];
function build(to) {
  for (let s = LINE.length; s <= to; s++) {
    let st = null; const ch = chapterOf(s), back = LINE.slice(Math.max(1, s - GAP + 1), s), maps = LINE.slice(Math.max(1, s - 4), s).map(q => q.map), nx = s % 10 > 5 ? ch.end : null;
    if (s <= FIRST.length) st = { ...FIRST[s - 1], map: FIRST[s - 1].maps[0] };
    else if (s % 10 === 0) st = { ...ch.end, map: ch.end.maps[0] };
    else {
      const cm = ch.maps.split(' '), pr = LINE[s - 1]; let best = -1e9;
      for (const [i, t] of POOL.entries()) {
        if (t.from > s || back.some(q => q.k === t.k)) continue; let last = 0; for (let q = s - 1; q > 0 && !last; q--) if (LINE[q].k === t.k) last = q;
        for (const [j, m] of t.maps.entries()) {
          let v = Math.min(26, s - last) * 1.1 + h32(s * 131 + i * 977 + j * 53) % 9 + (cm.includes(m) ? 5 : 0) - (maps.includes(m) ? 40 : 0) - (nx && nx.maps[0] === m ? 30 : 0);
          if (t.fin === pr.fin) v -= 12; if (t.rule !== 'none' && back.slice(-3).some(q => q.rule === t.rule)) v -= 14; if (nx && s % 10 === 9 && t.fin === nx.fin) v -= 12; if (t.rule === 'none' && pr.rule === 'none' && LINE[s - 2].rule === 'none') v -= 9; if (t.from === s) v += 30;
          if (v > best) { best = v; st = { ...t, map: m }; }
        }
      }
    }
    st.s = s; st.ch = ch.n + (partOf(s) > 1 ? ' ' + partOf(s) + '부' : ''); st.end = s % 10 === 0; st.b = s % 10 === 1 && s > 1 && ch.open ? [ch.open, st.b[1], st.b[2]] : st.b; LINE[s] = Object.freeze(st);
  }
}
/** 새 50단계: 문제와 지도는 trial.js 가 정하고, 여기서는 무리의 성격과 흐름만 붙인다 */
const TRL = [], MX = [[[0, 'norm']], [[0, 'norm'], [.5, 'swarm']], [[0, 'few'], [.6, 'norm']], [[0, 'swarm'], [.5, 'norm']], [[0, 'norm'], [.45, 'shoot']], [[0, 'norm'], [.5, 'split']], [[0, 'norm'], [.4, 'wall']]], CVK = ['even', 'waves', 'late', 'early', 'peaks'];
export function trial(s) { if (TRL[s]) return TRL[s]; const q = TR.at(s), h = h32(s * 7919); return TRL[s] = Object.freeze({ k: 'tr' + s, n: q.n, p: q.p, from: s, maps: [q.map], map: q.map, rule: q.rule, mix: s < 3 ? MX[0] : MX[h % MX.length], cv: CVK[(h >>> 4) % 5], mid: ['mid', 'mid'], fin: 'boss', ob: 'barrel crate'.split(' '), ev: [], b: [q.k[0] ? GIM[q.k[0]].h : '화면을 끌어 움직이고, 빨간 표시를 피해요', q.k[1] ? GIM[q.k[1]].h : '', ''], s, ch: TR.chapOf(s), end: s % 10 === 0, tr: q }); }
export const story = s => (s = Math.max(1, Math.floor(s) || 1)) <= TR.LAST ? trial(s) : storyOld(s);
export function storyOld(s) { s = Math.max(1, Math.floor(s) || 1); if (s > 1200) s = 601 + (s - 601) % 600; if (!LINE[s]) build(s); return LINE[s]; }
/** 중간 자리 i(0부터). 단계 2·3은 자리가 하나라 뒤의 것을 쓴다 */
export const slot = (st, i, n) => st.mid[n < 2 ? 1 : i] || 'mid';
export const packN = k => k[0] === 'p' ? +k.slice(1) || 0 : 0;

// ── 특별 규칙의 움직임. 상태 하나(r)와 dt 만 받고, 밖에서 할 일은 사건으로 돌려준다
export const TIDE = { hi: 185, lo: 400, sec: 26 }, BAND = 170;
/** sl 방향을 바꾸는 빠르기(13 이 보통) · vx,vy 모두를 미는 힘 · bog 내 빠르기 배율 · slow 적과 적 총알의 빠르기 · kb 밀려나는 정도 */
export const ruleNew = (k, x = 0, y = 0) => ({ k, t: 0, f: 0, cx: x, y0: y, w: TIDE.lo, sl: k === 'ice' ? 3.6 : k === 'lowg' ? 6.5 : 13, kb: k === 'lowg' ? 1.8 : 1, vx: 0, vy: 0, bog: 1, slow: 1, a: 0, next: 6, lane: null, dir: 1, n: 0 });
/** io = { x, y 내 자리, u 진행, busy 미션·보스 중이면 true, rng } → [{t:'lane'|'hit'|'vent'|'scan'|'slow', ...}] */
export function ruleStep(r, dt, io) {
  const E = [], hush = io.busy ? 0 : 1; r.t += dt; r.vx = r.vy = 0; r.bog = 1; r.slow = 1; const R = io.rng || Math.random, to = (v, w, s) => v + cl(w - v, -s * dt, s * dt);
  if (r.k === 'sand') { const c = r.t % 17, on = c > 9 && hush ? 1 : 0; if (on && !r.on) { r.dir = R() < .5 ? -1 : 1; E.push({ t: 'gust' }); } r.on = on; r.f = to(r.f, on, .7); r.vx = r.dir * 40 * r.f; }
  else if (r.k === 'wind') { const n = Math.floor(r.t / 9); if (n !== r.n) { r.n = n; r.a1 = R() * TAU; E.push({ t: 'gust' }); } if (r.a1 != null) { const d = Math.atan2(Math.sin(r.a1 - r.a), Math.cos(r.a1 - r.a)); r.a += cl(d, -2 * dt, 2 * dt); } r.f = to(r.f, hush * (r.t % 9 > 1.4 && r.n > 0 ? 1 : 0), .8); r.vx = Math.cos(r.a) * 38 * r.f; r.vy = Math.sin(r.a) * 38 * r.f; }
  else if (r.k === 'tide') { r.w = TIDE.hi + (TIDE.lo - TIDE.hi) * (.5 + .5 * Math.cos(r.t * TAU / TIDE.sec)); if (Math.abs(io.x - r.cx) > r.w) r.bog = .62; r.f = 1 - (r.w - TIDE.hi) / (TIDE.lo - TIDE.hi); }
  else if (r.k === 'belt') { r.f = to(r.f, hush, 1); r.vx = beltAt(r, io.y); }
  else if (r.k === 'train' || r.k === 'parade') { const ally = r.k === 'parade'; if (r.lane) { const L = r.lane; L.t -= dt; if (L.t <= 0 && !L.go) { L.go = 1; E.push({ t: 'lane', go: 1, ally }); } if (L.t < -1.25) { r.lane = null; r.next = (ally ? 9 : 11) - 3 * io.u; } } else if (hush && (r.next -= dt) <= 0) { r.lane = { y: io.y + (ally ? (R() < .5 ? -1 : 1) * 70 : (R() - .5) * 20), t: ally ? 1.4 : 1.9, m: ally ? 1.4 : 1.9, d: R() < .5 ? -1 : 1, go: 0, ally }; E.push({ t: 'lane', go: 0, ally }); } }
  else if (r.k === 'lava' && hush && (r.next -= dt) <= 0) { r.next = 6.2 - 2.6 * io.u; const n = 2 + Math.round(io.u * 2), a = R() * TAU; E.push({ t: 'vent', p: Array.from({ length: n }, (_, i) => [io.x + Math.cos(a + i * TAU / n) * (i ? 95 : 12), io.y + Math.sin(a + i * TAU / n) * (i ? 95 : 12), 50, 1.25 + i * .14]) }); }
  else if (r.k === 'scan' && hush && (r.next -= dt) <= 0) { r.next = 9 - 3 * io.u; r.n++; E.push({ t: 'scan', v: r.n & 1, d: 58 + R() * 30, tele: 1.45 }); }
  else if (r.k === 'dream') { const c = r.t % 14, on = c > 10.5 ? 1 : 0; if (on && !r.on) E.push({ t: 'slow' }); r.on = on; r.f = to(r.f, on, 2.4); r.slow = 1 - .55 * r.f; }
  return E;
}
export const beltAt = (r, y) => (Math.floor(y / BAND) & 1 ? 46 : -46) * r.f;
/** 달리는 열차가 (x,y)를 덮고 있나. 앞머리가 1.25초에 화면 폭 half 의 양쪽을 지나간다 */
export const TRAIN = { h: 40, len: 520 };
export const laneX = (L, x, half) => { const k = cl(-L.t / 1.25, 0, 1), from = x - L.d * (half + 60); return from + L.d * k * (half * 2 + 120 + TRAIN.len); };
export const laneHit = (L, x, y, px, half) => { if (!L || !L.go) return false; const f = laneX(L, px, half), back = f - L.d * TRAIN.len; return Math.abs(y - L.y) < TRAIN.h && (x - Math.min(f, back)) * (x - Math.max(f, back)) < 0; };
/** 자동 이동이 규칙을 살피는 점수(클수록 가고 싶다) */
export function sense(r, x, y) { let v = 0; if (r.k === 'tide') { const d = Math.abs(x - r.cx) - r.w + 34; if (d > 0) v -= Math.min(6, 1.5 + d * .03); } else if (r.k === 'train' && r.lane && r.lane.t > -1.25) { if (Math.abs(y - r.lane.y) < TRAIN.h + 20) v -= 10; } return v; }
