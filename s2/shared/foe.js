// 상대 지휘관: 단계가 오르면 상대도 기술·요원·영웅·대장을 쓴다. 여기에는 표와 고르는 규칙만 있고, 실제 싸움은 shared/duel.js 의 step 이 한다.
// art 'M:번호'·'B:번호' 는 러시의 악재 몬스터와 보스 그림(kit.MOBS·kit.BOSSES), 'a:종목' 은 종목 캐릭터 그림이다.
/** 상대 기술. from = 처음 쓰는 단계, warn = 쓰기 전에 알려 주는 시간(초) */
export const FCMD = {
  rush: { n: '상대 돌격', from: 7, t: '5초 동안 적이 빠르고 세져요' }, rock: { n: '바위 던지기', from: 12, t: '우리가 가장 뭉친 곳에 떨어져요' }, bolt: { n: '상대 번개', from: 20, t: '우리 부대 다섯을 때리고 밀어내요' }, mend: { n: '치료 북소리', from: 28, t: '적과 상대 성이 회복해요' },
  wall: { n: '성문 닫기', from: 36, t: '6초 동안 상대 성이 거의 안 다쳐요' }, fog: { n: '짙은 안개', from: 46, t: '6초 동안 멀리 쏘는 부대가 가까이만 봐요' }, call: { n: '지원군 부르기', from: 56, t: '적이 한꺼번에 넷 더 나와요' }, thief: { n: '자금 훔치기', from: 68, t: '우리 자금을 가져가요' }, ice: { n: '얼음바람', from: 80, t: '우리 부대가 4초 동안 느려져요' }
}, WARN = 1.4;
/** 요원: 보통 적 사이에 섞여 나온다 */
export const AGENT = {
  bomb: { n: '폭탄 배달부', from: 16, art: 'M:35', hp: .75, sp: 1.55, hit: 2.6, boom: 1, t: '우리 앞에서 터져요. 멀리서 먼저 잡아요' }, drum: { n: '응원 확성기', from: 24, art: 'M:40', hp: 1.2, sp: .85, hit: .5, drum: 1, t: '둘레의 적을 빠르게 해요. 먼저 노려요' },
  spy: { n: '몰래 요원', from: 33, art: 'M:5', hp: .85, sp: 1.35, hit: 1.3, sneak: 1, t: '앞줄을 지나쳐 뒤의 쏘는 부대로 가요' }, guard: { n: '방패 요원', from: 42, art: 'M:43', hp: 2.2, sp: .75, hit: .9, armor: .35, aura: 1, t: '둘레의 적이 덜 다쳐요. 갑옷을 뚫는 부대가 좋아요' },
  hex: { n: '주술 요원', from: 52, art: 'M:36', hp: 1, sp: .8, hit: .9, shoot: 1, hex: 1, t: '맞은 부대가 느려져요' }, medic: { n: '치료 요원', from: 62, art: 'M:17', hp: 1.1, sp: .9, hit: .4, medic: 1, t: '다친 적을 고쳐요. 먼저 노려요' }
}, AG = Object.keys(AGENT);
/** 상대 영웅: 동네마다 한 명. 대장이 없는 단계에서 성이 흔들리면 나온다 */
export const ACE_FROM = 8, ACE = [['골목대장', 'KO', 'slam'], ['시내 반장', '카카오', 'dash'], ['공장장', '현대차', 'slam'], ['항구 선장', '기아', 'dash'], ['여의도 이사', 'JPM', 'steal'], ['테크 천재', 'NVDA', 'bolt'], ['아시아 총수', 'TSM', 'ice'], ['유럽 백작', 'V', 'heal'], ['연준 기사', 'BA', 'slam'], ['월가 부회장', 'MSFT', 'bolt']];
/** 동네의 마지막(열 번째)을 지키는 최종 대장. 힘이 반으로 줄면 깨어나 더 빠르고 세진다 */
export const FINAL = [
  ['밈주식 원숭이 왕', 'B:17', ['call', 'slam'], '바나나 부대를 부르고 땅을 내리쳐요'], ['어닝쇼크 괴수', 'B:0', ['slam', 'roar'], '땅을 내리치고 적을 몰아붙여요'], ['관세 폭탄 컨테이너', 'B:14', ['slam', 'steal'], '자금을 뺏고 크게 내리쳐요'], ['환율 폭등 크라켄', 'B:4', ['ice', 'slam', 'call'], '우리 부대를 얼리고 부하를 불러요'], ['리밸런싱 거인', 'B:9', ['heal', 'slam'], '둘레를 치료하며 천천히 밀고 와요'],
  ['로보 사령관', 'B:11', ['bolt', 'call'], '번개를 떨어뜨리고 부하를 불러요'], ['서킷브레이커 드래곤', 'B:3', ['bolt', 'ice', 'slam'], '번개와 얼음을 번갈아 써요'], ['부채 빙산 거인', 'B:16', ['ice', 'slam', 'heal'], '모두를 얼리고 스스로 낫기도 해요'], ['금리 매파 군주', 'B:1', ['roar', 'bolt', 'steal'], '적을 몰아붙이고 자금을 뺏어요'], ['대공황 사신', 'B:18', ['bolt', 'ice', 'call', 'slam'], '모든 기술을 써요. 마지막 관문이에요']
].map(([n, art, sk, t], i) => ({ k: 'fin' + i, n, art, sk, t, hp: .92 + i * .02, sp: .44, slam: 1.35, fin: 1 }));
/** 중간 대장(다섯 번째)의 기술: 예전 네 대장에게도 기술을 하나씩 */
export const MIDSK = { king: ['call'], short: ['bolt'], rate: ['slam'], margin: ['heal'] };
const h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
/** 단계 → 지휘관이 쓰는 것. q = 1~100(한 바퀴 안의 자리), lap = 몇 바퀴째 */
export function staff(q, lap, w) {
  const cmd = Object.keys(FCMD).filter(k => lap || q >= FCMD[k].from), open = AG.filter(k => lap || q >= AGENT[k].from), fresh = !lap && open.find(k => q - AGENT[k].from < 4), ag = [];
  if (open.length) { ag.push(fresh || open[h32(w * 13 + 5) % open.length]); if (open.length > 2) { const o = open[h32(w * 29 + 11) % open.length]; if (!ag.includes(o)) ag.push(o); } }
  const c = Math.floor((q - 1) / 10), a = ACE[c]; return { cmd, ag, freshCmd: lap ? '' : cmd.find(k => q - FCMD[k].from < 4) || '', ace: (lap || q >= ACE_FROM) && q % 5 ? { k: 'ace', n: a[0], art: 'a:' + a[1], sk: [a[2]], hp: .42, sp: .72, slam: .8, ace: 1 } : null };
}

/** 우리 필살기: 적을 잡으면 차오르고, 가득 차면 쓴다. 하나를 골라 들고 간다 */
export const ULT = {
  meteor: { n: '별똥별', from: 4, t: '적이 가장 많은 곳에 별 세 개가 떨어져요' }, call: { n: '지원군', from: 6, t: '편성한 부대 셋이 공짜로 달려 나와요' }, ice: { n: '얼음비', from: 9, t: '모든 적이 5초 동안 느려지고 다쳐요' },
  shield: { n: '방패막', from: 13, t: '7초 동안 우리 부대와 성이 거의 안 다쳐요' }, bull: { n: '황소 떼', from: 18, t: '황소가 길을 달리며 모두 멀리 밀어내요' }, pump: { n: '떡상', from: 24, t: '8초 동안 자금이 쏟아지고 부대가 빨라져요' },
  zig: { n: '지그재그 번개', from: 11, t: '번개가 이리저리 꺾이며 아홉 번, 갈수록 세게 때려요' }, train: { n: '상승 열차', from: 28, t: '열차가 길 끝까지 달려 모두 밀어내고 상대 성을 들이받아요' }
}, UK = Object.keys(ULT), ULT_FULL = 100, openUlt = (best, k) => !!ULT[k] && best >= ULT[k].from, ultOf = d => openUlt(d.best, d.ut) ? d.ut : openUlt(d.best, 'meteor') ? 'meteor' : '';
