// 성 대전 규칙(순수 함수). 왼쪽은 내 성, 오른쪽은 상대 가게. 자금이 저절로 모이고, 부대를 보내 상대를 무너뜨리면 다음 단계로 간다.
// 저장은 den.ft.du = { v, w, best, got, win, fail, back, deck, tow, lv }. 예전 성 기록(den.ft 의 파도·배치·부품)은 지우지 않고, 부품과 탑 단계는 함께 쓴다.
import * as D from './den.js?v=n2';
import * as F from './fort.js?v=m2-20';
// 길은 예전의 두 배(1240). 성과 부대는 그대로 두고 길만 늘려서, 화면에서는 모두 작고 넓게 보인다. 걸음은 RUN 배, 멀리 쏘는 거리는 FAR 배.
export const TICK = .1, LANE = 1240, HOME = 92, BASE = LANE - 92, MID = LANE / 2, RUN = 1.7, FAR = 1.35, KIT = F.KIT, MOBS = F.MOBS, BOSS = F.BOSS, DECO = F.DECO, CMD = {
  focus: { n: '돌격', cd: 16, t: '5초 동안 우리 부대가 빨라지고 세게 때려요' }, bolt: { n: '벼락', cd: 18, t: '나와 있는 적 모두에게 큰 피해를 주고 밀어내요' }, fix: { n: '수리', cd: 22, t: '성을 고치고 부대도 회복해요' },
  hero: { n: '대장', cd: 40, t: '내 대장이 직접 나가 둘레를 휩쓸어요' }
};
/** 작전 셋. 편성을 추천할 때 모의 전투로 가장 잘 맞는 것을 고른다 */
export const TACTIC = {
  push: { n: '밀어붙이기', s: '밀기', t: '나오는 대로 계속 나아가요. 상대가 약할 때 빨라요' },
  gather: { n: '모아서 치기', s: '모으기', t: '여섯이 모이면 한꺼번에 달려가 10초 동안 35% 세게 때려요' },
  guard: { n: '지키다 치기', s: '지키기', t: '성 앞에서 탑과 함께 막아 45% 덜 다치고 자금도 빨리 모아요. 수가 차면 나아가요' }
}, TACS = Object.keys(TACTIC), RALLY = { gather: MID - 30, guard: HOME + 260 };
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }, h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };

// ── 상대: 구멍가게에서 월가까지 100곳. 열 곳마다 동네가 바뀌고 마지막은 큰손이 지킨다
export const TOWN = [
  ['골목길', 'shop', '구멍가게,문방구,분식집,세탁소,빵집,꽃집,치킨집,목욕탕,동네 마트,전통 시장'], ['시내', 'town', '편의점,카페 거리,영화관,대형 서점,학원가,종합 병원,백화점,호텔,방송국,시청 앞'],
  ['공장 지대', 'plant', '방앗간,과자 공장,옷 공장,가구 공장,종이 공장,장난감 공장,배터리 공장,제철소,자동차 공장,산업 단지'], ['항구', 'port', '수산 시장,등대,컨테이너 부두,조선소,해운 회사,정유 공장,수출 창고,세관,여객선,무역항'],
  ['여의도', 'bank', '증권사 객장,저축은행,보험 빌딩,카드 회사,신용 평가사,자산 운용사,투자 회사,연기금 본부,중앙은행,여의도 거래소'], ['테크 단지', 'tech', '창업 차고,앱 개발사,게임 회사,검색 회사,서버 창고,로봇 연구소,우주 발사장,인공지능 연구소,반도체 공장,테크 본사'],
  ['아시아', 'asia', '도쿄 상점가,도쿄 거래소,상하이 부두,상하이 거래소,홍콩 야시장,홍콩 금융가,싱가포르 항구,타이베이 칩 단지,뭄바이 시장,아시아 본부'], ['유럽', 'euro', '런던 찻집,런던 금융가,파리 명품 거리,밀라노 옷 가게,취리히 금고,프랑크푸르트 은행가,암스테르담 옛 거래소,북해 유전,유럽 중앙은행,유럽 본부'],
  ['미국', 'usa', '핫도그 가게,극장 거리,텍사스 유전,시카고 선물 시장,영화 촬영소,디트로이트 공장,보스턴 제약사,벤처 언덕,재무부,연방준비은행'], ['월가', 'wall', '월가 골목,황소 동상 앞,개인 투자자 모임,공매도 사무실,헤지펀드,사모펀드,투자 은행 본점,뉴욕 거래소,월가 이사회,월가 큰손']
].map(([n, k, l]) => ({ n, k, l: l.split(',') }));
export const lap = w => Math.floor((w - 1) / 100), at = w => (w - 1) % 100, chapOf = w => Math.floor(at(w) / 10), placeOf = w => TOWN[chapOf(w)].l[at(w) % 10] + (lap(w) ? ' ' + (lap(w) + 1) + '호점' : '');
export const isBoss = w => w % 5 === 0, bossOf = w => BOSS[(w / 5 - 1 + BOSS.length * 99) % BOSS.length];

/** 동네 하나(열 곳)를 모두 차지하면 켜지는 킹덤 효과. 성 대전 안에서만 쓰인다 */
export const PERK = [['시작 자금 +40', { m0: 40 }], ['성 체력 +8%', { hp: .08 }], ['성의 탑 공격 +12%', { tow: .12 }], ['자금이 6% 빨리 모임', { rate: .06 }], ['자금 주머니 +80', { cap: 80 }], ['벼락 피해 +30%', { bolt: .3 }], ['대장 힘 +20%', { hero: .2 }], ['부대 체력 +5%', { wall: .05 }], ['부대 공격 +5%', { atk: .05 }], ['모든 힘 +5%', { atk: .05, wall: .05, hp: .05 }]];
export const perks = d => { const o = { m0: 0, hp: 0, tow: 0, rate: 0, cap: 0, bolt: 0, hero: 0, wall: 0, atk: 0 }; for (let i = 0; i < Math.min(10, Math.floor((d.got || 0) / 10)); i++) for (const k in PERK[i][1]) o[k] += PERK[i][1][k]; return o; };

// ── 우리 부대. hp 는 성벽 힘, dps 는 망루 힘에 곱한다
export const UNIT = {
  grunt: { n: '꼬마 병정', from: 1, cost: 40, cd: 2, hp: 46, dps: .55, r: 24, sp: 60, c: '#C56F33', t: '싸고 빨라요. 앞줄을 채워요' },
  shield: { n: '방패 병정', from: 1, cost: 85, cd: 5, hp: 170, dps: .3, r: 22, sp: 46, front: 1, c: '#5A6B86', t: '아주 튼튼해요. 뒤의 부대를 지켜요' },
  archer: { n: '활 병정', from: 3, cost: 90, cd: 4.5, hp: 34, dps: .8, r: 135, sp: 50, air: 1, c: '#3FA06A', t: '뒤에서 쏴요. 하늘도 맞혀요' },
  ram: { n: '망치 병정', from: 6, cost: 130, cd: 9, hp: 95, dps: 1, r: 26, sp: 44, base: 2.4, pierce: 1, c: '#8A5A34', t: '상대 가게를 2.4배로 때려요. 갑옷도 뚫어요' }
};
export const ROLE = {
  cut: { cost: 110, cd: 7, hp: 115, dps: 1.2, r: 30, sp: 54, splash: 26, t: '앞에서 베어요' }, boom: { cost: 150, cd: 10, hp: 55, dps: .95, r: 120, sp: 42, splash: 56, pierce: 1, t: '뭉친 적을 터뜨려요' },
  zap: { cost: 140, cd: 9, hp: 55, dps: .75, r: 130, sp: 48, chain: 3, air: 1, t: '번개가 세 마리로 이어져요' }, coin: { cost: 70, cd: 5, hp: 60, dps: .6, r: 90, sp: 58, air: 1, coin: .5, t: '적을 잡으면 자금을 더 벌어요' },
  heal: { cost: 110, cd: 10, hp: 70, dps: .25, r: 120, sp: 46, mend: .05, air: 1, t: '다친 친구를 고쳐요' }, ice: { cost: 120, cd: 9, hp: 60, dps: .5, r: 120, sp: 46, splash: 44, slow: 2, air: 1, t: '적을 느리게 해요' },
  spear: { cost: 150, cd: 10, hp: 70, dps: .85, r: 170, sp: 46, line: 1, pierce: 1, air: 1, t: '줄지어 선 적을 꿰뚫어요' }, gun: { cost: 140, cd: 8, hp: 55, dps: 1.05, r: 140, sp: 50, air: 1, t: '쉬지 않고 쏴요' }
};
/** 대장: 돈 없이 나가지만 한 번에 한 명, 오래 기다려야 한다. 세기는 성 단계와 함께 자란다 */
export const HERO = { hp: 520, dps: 2.6, r: 46, sp: 60, splash: 60, air: 1, pierce: 1 };
export const antPower = F.antPower, power = l => 1.07 ** l;
/** 성에 세우는 탑이 적을 때리는 거리와 세기(한 줄 싸움에 맞춘 값) */
export const TOWER = { bow: { dps: .9, cd: .5, r: 380, air: 1 }, cannon: { dps: .9, cd: 1.8, r: 360, splash: 54, pierce: 1 }, oil: { dps: 1.5, cd: 1.4, r: 170, splash: 60 }, frost: { dps: .3, cd: 1.1, r: 340, splash: 50, slow: 2, air: 1 }, spring: { dps: 0, cd: 1, r: 0, mend: .008 }, zap: { dps: .7, cd: 1.5, r: 360, chain: 4, air: 1 } };
export const TOWT = { bow: '빠르게 한 마리씩 쏴요. 하늘도 맞혀요', cannon: '뭉친 적을 한꺼번에. 하늘은 못 쏴요', oil: '성 앞까지 온 적에게 가장 아파요', frost: '적을 느리게 해요', spring: '싸우는 동안 성을 고쳐요', zap: '네 마리까지 이어져요' };
export const DECK_AT = [1, 1, 1, 4, 8, 20], TOW_AT = [1, 4, 12, 30], deckMax = b => DECK_AT.filter(q => b >= q).length, towMax = b => TOW_AT.filter(q => b >= q).length;
export const openUnit = (d, k) => k.startsWith('a:') || !!UNIT[k] && d.best >= UNIT[k].from, openTow = (d, k) => !!TOWER[k] && d.best >= KIT[k].from;
/** 강화: 부품을 쓴다. 탑 단계는 예전 것(ft.lv)을 그대로 이어 쓴다 */
export const UPS = { grunt: '꼬마 병정', shield: '방패 병정', archer: '활 병정', ram: '망치 병정', ant: '종목 개미 훈련', base: '성 튼튼하게', gold: '자금 모으기' };
export const lvOf = (f, k) => KIT[k] ? f.lv[k] || 0 : f.du.lv[k] || 0, upCost = (f, k) => Math.round((k === 'ant' ? 20 : k === 'gold' || k === 'base' ? 16 : 11) * 1.28 ** lvOf(f, k));
export function upgrade(f, k) { const c = upCost(f, k); if (!(KIT[k] ? openTow(f.du, k) : UNIT[k] ? openUnit(f.du, k) : UPS[k]) || f.part < c || lvOf(f, k) >= 80) return 0; f.part -= c; if (KIT[k]) f.lv[k] = lvOf(f, k) + 1; else f.du.lv[k] = lvOf(f, k) + 1; return c; }

// ── 저장
export const freshDuel = () => ({ v: 1, w: 1, best: 1, got: 0, win: 0, fail: 0, back: 0, deck: ['grunt', 'shield'], tow: ['bow'], tac: 'push', ap: 1, au: 0, dl: 0, lv: {} });
/** 예전 성에서 처음 넘어올 때: 파도 기록만큼 앞에서 시작하고, 쓰지 않게 된 덫과 바깥 성벽에 들어간 부품은 돌려준다 */
export function ensure(den) {
  const f = F.ensure(den); let d = f.du;
  if (!d || typeof d !== 'object' || d.v !== 1) {
    d = f.du = freshDuel(); if (f.win > 0 || f.best > 1) { d.w = d.best = int(1 + f.best * .4, 1, 30); d.got = d.best - 1; d.win = f.win; const L = Object.keys(f.slot).filter(k => !k.endsWith('t')).map(k => f.slot[k]); d.tow = [...new Set(L.filter(v => TOWER[v] && openTow(d, v)))].slice(0, towMax(d.best)); if (!d.tow.length) d.tow = ['bow']; for (const v of L.filter(v => v.startsWith('a:'))) if (d.deck.length < deckMax(d.best) && !d.deck.includes(v)) d.deck.push(v); let back = 0; for (const k in F.TRAPS) for (let i = 0; i < (f.lv[k] || 0); i++) back += Math.round(10 * 1.3 ** i); for (let r = 1; r < f.ring; r++) back += F.RING[r].part; d.back0 = back; f.part += back; }
  }
  d.w = int(d.w, 1, 99999); d.best = Math.max(d.w, int(d.best, 1, 99999)); d.got = int(d.got, 0, d.best); d.win = int(d.win, 0, 1e9); d.fail = int(d.fail, 0, 99); d.back = int(d.back, 0, 9); d.dl = int(d.dl, 0, 30); if (!TACTIC[d.tac]) d.tac = 'push'; d.ap = d.ap === 0 ? 0 : 1; if (!d.lv || typeof d.lv !== 'object') d.lv = {}; for (const k in d.lv) if (UPS[k]) d.lv[k] = int(d.lv[k], 0, 80); else delete d.lv[k];
  d.deck = [...new Set((Array.isArray(d.deck) ? d.deck : []).filter(k => typeof k === 'string' && openUnit(d, k)))].slice(0, deckMax(d.best)); if (!d.deck.length) d.deck = ['grunt', 'shield']; d.tow = [...new Set((Array.isArray(d.tow) ? d.tow : []).filter(k => openTow(d, k)))].slice(0, towMax(d.best)); return f;
}
/** 부대·탑 놓기. 이미 있으면 빼고, 자리가 없으면 false */
export function toggle(d, kind, k) { const L = d[kind], i = L.indexOf(k); if (i >= 0) { if (kind === 'deck' && L.length < 2) return false; L.splice(i, 1); return true; } if (kind === 'deck' ? !openUnit(d, k) || L.length >= deckMax(d.best) : !openTow(d, k) || L.length >= towMax(d.best)) return false; L.push(k); return true; }
/** 추천 편성: 앞줄 둘을 두고, 남는 자리는 센 개미부터 싸움 방식이 겹치지 않게 */
export function suggest(d, own = []) {
  const n = deckMax(d.best), L = ['grunt', 'shield'], used = {}, A = own.slice().sort((a, b) => antPower(b) - antPower(a)); for (const a of A) { if (L.length >= n) break; if (used[a.role]) continue; used[a.role] = 1; L.push('a:' + a.id); } for (const a of A) { if (L.length >= n) break; if (!L.includes('a:' + a.id)) L.push('a:' + a.id); } for (const k of ['archer', 'ram']) if (L.length < n && openUnit(d, k)) L.push(k);
  return { deck: L.slice(0, n), tow: ['bow', 'cannon', 'zap', 'frost', 'oil', 'spring'].filter(k => openTow(d, k)).slice(0, towMax(d.best)) };
}

// ── 상대 부대: 단계마다 늘 같은 구성. 단계가 오르면 새 적이 섞인다
export function plan(w) { const q = at(w) + 1, open = Object.keys(MOBS).filter(k => MOBS[k].from <= q || lap(w)), c = Math.floor((q - 1) / 5), fresh = open.find(k => q - MOBS[k].from >= 0 && q - MOBS[k].from < 3 && q > 1 && !lap(w)), kinds = [fresh || open[h32(c * 31 + 7 + Math.min(1, lap(w))) % open.length]]; for (let i = 0; kinds.length < Math.min(open.length, 2 + (q > 12 ? 1 : 0) + (q > 40 ? 1 : 0)) && i < 60; i++) { const k = open[h32(q * 53 + i * 7 + 11) % open.length]; if (!kinds.includes(k)) kinds.push(k); } return { w, kinds, fresh: fresh || '', boss: isBoss(w) ? bossOf(w) : null, place: placeOf(w), chap: chapOf(w) }; }
/** 난이도: 단계마다 적 구성이 달라 실제로 버티는 힘이 두 배까지 차이 난다. 그래서 1~200단계를 하나씩 진짜 규칙으로 싸워 보고
 *  '딱 반반으로 이기는 배율'을 재어 두었다(KT). 실제 난이도는 그 값의 일정한 비율(EASE_AT)이라, 어느 단계든 느껴지는 어려움이 고르다. 재는 법: tests/duel_sim.mjs */
const KT = '6.1,6.2,7.9,8.9,7.8,7.5,8.2,9.9,11.1,10.2,5.8,6.0,6.2,7.8,5.7,8.3,6.4,8.9,5.9,5.1,14.5,8.7,10.5,11.4,9.2,7.9,7.0,8.1,7.3,8.4,9.0,8.7,8.0,8.9,8.1,16.9,17.8,19.9,20,10.4,8.9,8.7,9.7,10.4,7.7,16.4,17.6,15.7,19.6,16.2,24,23,23,24,12.9,12.8,12.9,12.6,12.6,9.7,11.8,10.5,12.1,8.8,10.2,23,17.6,15.7,23,21,28,18.3,30,31,17.6,31,25,31,32,26,21,29,21,24,19.1,26,27,24,35,31,23,38,38,34,24,33,44,34,44,33,40,45,60,55,35,25,19.1,26,26,24,61,59,70,39,50,26,28,31,30,25,32,29,29,29,29,73,68,67,79,74,51,50,72,50,65,56,55,64,63,36,61,84,68,65,71,81,93,57,89,86,81,75,84,79,48,64,83,75,64,69,56,61,69,74,45,93,60,58,91,83,81,52,94,81,44,94,71,89,91,79,43,43,45,41,41,68,75,73,102,96,62,96,81,93,69,76,85,60,105,63'.split(',').map(Number);
export const EASE_AT = [[1, .1], [3, .14], [5, .17], [7, .2], [10, .25], [15, .37], [20, .48], [35, .58], [100, .62]], edgeOf = w => w % 10 === 0 ? 1.34 : w % 5 === 0 ? 1.16 : 1;
const lerpT = (T, w) => { const i = T.findIndex(q => q[0] >= w); if (i < 0) return T[T.length - 1][1]; if (!i) return T[0][1]; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
export const evenOf = w => w <= 200 ? KT[w - 1] : KT[100 + (w - 1) % 100] * (1 + .4 * (Math.floor((w - 1) / 100) - 1) ** .8);
/** 다른 사람의 성은 부대 구성이 고르게 섞여 있어 매끈한 표를 따로 쟀다. 같은 단계끼리 붙으면 내가 조금 유리하다(0.78) */
const RK = [[1, 2.6], [3, 3.7], [6, 5], [10, 5.6], [16, 8.8], [25, 11.2], [40, 15.2], [60, 18.4], [80, 28], [100, 48], [130, 78], [170, 102], [220, 114], [300, 152], [600, 240]];
export const hardRival = lv => { const T = RK, i = T.findIndex(q => q[0] >= lv), v = i < 0 ? 240 : lerpT(T, lv); return v * .78 * Math.min(1, .35 + lv / 25); };
export const hard = w => evenOf(w) * lerpT(EASE_AT, w) * edgeOf(w);
/** 그 단계에 온 사람의 망루·성벽 단계(하루 30분 모의 성장에서 잰 값). [성 대전 단계, 방 단계] */
export const ULV = [[1, 1], [5, 9], [10, 16], [15, 27], [25, 42], [35, 62], [42, 78], [50, 94], [60, 112], [70, 134], [80, 156], [90, 178], [100, 202], [120, 238], [150, 288], [200, 356], [300, 465], [500, 640]];
export const usual = w => { const T = ULV, i = T.findIndex(q => q[0] >= w); if (i < 0) return 640 + (w - 500) * .8; if (!i) return 1; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
export const easeOf = d => Math.min(.5, (d.fail || 0) * .05);

/** 전투 준비. ctx = { atk, wall, ants:{id:{role,g,s}} }, help = 친구·용병·펫(성에서 함께 싸운다) */
// ── 다른 사람의 성: 순위에 오른 성 기록(단계·부대)으로 만든다. 보내는 부대는 그 사람의 부대와 같은 방식으로 싸운다
export const RIVAL = {
  grunt: { hp: .75, sp: 1.25, hit: .8 }, shield: { hp: 2.1, sp: .9, hit: .55, armor: .35 }, archer: { hp: .7, sp: .95, hit: 1, shoot: 1 }, ram: { hp: 1.5, sp: .9, hit: 1.6 },
  cut: { hp: 1.5, sp: 1.1, hit: 1.4 }, boom: { hp: 1, sp: .85, hit: 1.6, shoot: 1 }, zap: { hp: .95, sp: 1, hit: 1.3, shoot: 1 }, coin: { hp: .8, sp: 1.35, hit: .9 }, heal: { hp: 1.3, sp: .9, hit: .7, shoot: 1 }, ice: { hp: 1.1, sp: .95, hit: 1.1, shoot: 1 }, spear: { hp: 1.2, sp: .95, hit: 1.4, shoot: 1 }, gun: { hp: .9, sp: 1.05, hit: 1.35, shoot: 1 }
};
/** foe = { nick, lv, deck: [[그림 열쇠, 방식]…], bot } → 전투에 넣을 상대 */
export const rivalPlan = foe => { const D = foe.deck.filter(q => RIVAL[q[1]]), L = D.length ? D : [['grunt', 'grunt'], ['shield', 'shield']]; return { w: foe.lv, kinds: L.map(q => q[0]), role: Object.fromEntries(L), fresh: '', boss: { k: 'lead', n: foe.nick + ' 대장', hp: .8, sp: .6, slam: 1.1 }, place: foe.nick + '의 성', chap: Math.min(9, Math.floor((foe.lv - 1) / 10) % 10), rival: foe }; };
export function fight(f, ctx, w0, foe) {
  const d = f.du, drill = !w0 && d.back > 0 && d.w > 1, w = w0 || (drill ? Math.max(1, d.w - 1 - 4 * (d.dl || 0)) : d.w), ease = w0 || drill ? 0 : easeOf(d), p = foe ? rivalPlan(foe) : plan(w), k = (foe ? hardRival(w) : hard(w)) * (1 - ease), aU = D.atkOf(usual(w)), wU = D.wallOf(usual(w)), q_ = perks(d), maxH = 260 * ctx.wall * power(lvOf(f, 'base')) * (1 + q_.hp), eB = 18 * aU * k * (1 + Math.min(40, at(w)) * .012);
  return { v: 1, wave: w, drill, cheer: ease, plan: p, boss: !!p.boss, t: 0, id: 0, mine: [], mobs: [], money: 130 + q_.m0, rate: 24 * (1 + .06 * lvOf(f, 'gold')) * (1 + q_.rate), cap: 420 + 20 * lvOf(f, 'gold') + q_.cap, hp: maxH, max: maxH, foe: eB, foeMax: eB, eu: 4.6 * aU * k, eh: 5.4 * wU * Math.sqrt(k), next: 1.2, sent: 0, step: 0, bossOut: 0, atk: ctx.atk * (1 + q_.atk), wall: ctx.wall * (1 + q_.wall), pk: q_,
    deck: d.deck.map(q => card(f, ctx, q)).filter(Boolean), T: d.tow.map((q, i) => ({ id: 't' + i, v: q, d: TOWER[q], pw: power(lvOf(f, q)) * (1 + q_.tow), cd: .3 + i * .2, i })), cd: { focus: 0, bolt: 0, fix: 0, hero: 14 }, rush: 0, tac: TACTIC[d.tac] ? d.tac : 'push', go: d.tac === 'push' || !TACTIC[d.tac], surge: 0, flag: { p: 0, o: 0 }, hero: power(lvOf(f, 'base')) * (1 + q_.hero), rival: foe || null, by: {}, killed: 0, lostN: 0, done: false, win: false, rest: 0, auto: !!f.auto, think: 0, taps: 0 };
}
export function card(f, ctx, q) { if (UNIT[q]) { const u = UNIT[q]; return { k: q, u, pw: power(lvOf(f, q)), cost: u.cost, cd: 0 }; } const a = ctx.ants?.[q.slice(2)]; if (!a) return null; const u = ROLE[a.role] || ROLE.cut; return { k: q, u, role: a.role, pw: antPower(a) * power(lvOf(f, 'ant')), cost: u.cost, cd: 0 }; }
/** 부대 보내기. 직접 누르면 응원을 받아 15% 더 세다 */
export function send(r, i, tap = true) { const c = r.deck[i]; if (!c || r.done || r.rest > 0 || c.cd > 0 || r.money < c.cost || r.mine.length >= 40) return null; r.money -= c.cost; c.cd = c.u.cd; if (tap) r.taps++; const pw = c.pw * (tap ? 1.15 : 1), h = c.u.hp * r.wall * pw, m = { id: ++r.id, me: 1, k: c.k, u: c.u, role: c.role, x: HOME - 18, y: (h32(r.id) % 100) / 100, hp: h, max: h, pw, cd: .2, kb: 1, hurt: 0, cheer: tap ? 1 : 0 }; r.mine.push(m); return [{ type: 'send', id: m.id, k: c.k, x: m.x, y: m.y, tap }]; }
function mobIn(r, k, o = {}) { const q = o.b || MOBS[k] || RIVAL[r.plan.role?.[k]] || MOBS.cub, h = r.eu * q.hp * (o.b ? 9 : 1) * (o.m || 1); const m = { id: ++r.id, k: o.b ? 'boss' : k, b: o.b ? o.b.k : '', x: o.x ?? BASE + 16, y: (h32(r.id * 3) % 100) / 100, hp: h, max: h, sp: q.sp * (o.b ? 34 : 38) * RUN, hit: o.b ? (q.slam || 1) * 3.4 : q.hit, r: q.shoot ? 125 * FAR : o.b ? 44 : 24, air: q.air || 0, armor: (q.armor || 0) * .75, dodge: q.dodge ? .5 : 0, dig: q.dig || 0, under: !!q.dig, slow: 0, cd: .3, sk: 4, kb: o.b ? 2 : 1, hurt: 0, quick: q.quick || 0, mini: o.mini || 0 }; r.mobs.push(m); return m; }
const front = L => L.reduce((a, m) => Math.max(a, m.x), HOME);
export function command(r, k, side = -1, tap = true) {
  if (tap && r.teach === k) r.cd[k] = 0; if (!CMD[k] || r.cd[k] > 0 || r.done || r.rest > 0) return null; const ev = [{ type: 'cmd', k, tap }];
  if (k === 'focus') { if (!r.mine.length && r.teach !== k) return null; r.rush = tap ? 5 : 3; }
  else if (k === 'bolt') { const L = r.mobs.filter(m => !m.under); if (!L.length && r.teach !== k) return null; for (const m of L) { m.x = Math.min(BASE + 10, m.x + (m.b ? 20 : 66)); hurt(r, m, r.atk * (tap ? 5 : 3) * (1 + r.pk.bolt), 'bolt', ev, 1); } }
  else if (k === 'hero') { if (r.mine.some(m => m.hero)) return null; const pw = r.hero * (tap ? 1.15 : 1), h = HERO.hp * r.wall * pw, m = { id: ++r.id, me: 1, k: 'hero', hero: 1, u: HERO, x: HOME - 18, y: .55, hp: h, max: h, pw, cd: .2, kb: 1, hurt: 0, cheer: tap ? 1 : 0 }; r.mine.push(m); ev.push({ type: 'hero', id: m.id, x: m.x, y: m.y, tap }); }
  else { if (r.hp >= r.max && !r.mine.some(m => m.hp < m.max)) return null; r.hp = Math.min(r.max, r.hp + r.max * (tap ? .3 : .18)); for (const m of r.mine) m.hp = Math.min(m.max, m.hp + m.max * .35); }
  r.cd[k] = CMD[k].cd * (tap ? 1 : 1.35); return ev;
}
function hurt(r, m, n, by, ev, pierce) {
  if (m.hp <= 0) return; if (m.armor && !pierce) n *= 1 - m.armor; if (m.slow > 0) n *= 1.15; const h0 = m.hp; m.hp -= n; r.by[by] = (r.by[by] || 0) + Math.min(n, h0); m.hurt = .14; if (by === 'hero' || by === 'bolt' || n > m.max * .22) ev.push({ type: 'dmg', x: m.x, y: m.y, n, b: !!m.b });
  if (m.hp > 0 && m.kb > 0 && m.hp < m.max * m.kb / (m.b ? 3 : 2)) { m.kb--; m.x = Math.min(BASE + 10, m.x + (m.b ? 34 : 28)); }
  if (m.hp <= 0) { r.mobs.splice(r.mobs.indexOf(m), 1); r.killed++; const g = Math.round((m.b ? 90 : 9) * (m.mini ? .5 : 1)); r.money = Math.min(r.cap, r.money + g); ev.push({ type: 'kill', id: m.id, x: m.x, y: m.y, k: m.k, b: m.b, boss: !!m.b, g }); if (m.k === 'slime' && !m.mini) for (const d of [-1, 1]) { const q = mobIn(r, 'slime', { x: m.x + d * 8, m: .3, mini: 1 }); q.y = Math.min(1, Math.max(0, m.y + d * .2)); } }
}
function hitMe(r, m, n, ev) { if (r.tac === 'guard' && !r.go) n *= .55; m.hp -= n; m.hurt = .14; if (m.hp > 0 && m.kb > 0 && m.hp < m.max / 2) { m.kb--; m.x = Math.max(HOME, m.x - 28); } if (m.hp <= 0) { r.mine.splice(r.mine.indexOf(m), 1); r.lostN++; ev.push({ type: 'fall', id: m.id, x: m.x, y: m.y, k: m.k }); } }
function strike(r, src, D, best, n, ev, rng, by) {
  const one = (m, x) => { if (m.dodge && !(m.slow > 0) && rng() < m.dodge) { ev.push({ type: 'miss', x: m.x, y: m.y }); return; } if (D.slow) m.slow = Math.max(m.slow, m.b ? .7 : D.slow); hurt(r, m, x, by, ev, D.pierce); if (m.hp <= 0 && D.coin) r.money = Math.min(r.cap, r.money + 9 * D.coin); }, ok = m => !m.under && (!m.air || D.air || !src.me && false);
  ev.push({ type: 'shot', from: src.id, v: src.v || src.k, role: src.role || '', x: src.x, y: src.y ?? .5, t: src.i ?? -1, to: best.id, tx: best.x, ty: best.y, sp: D.splash || 0, r: D.r });
  if (D.chain) { const L = [best]; for (const m of r.mobs) if (L.length < D.chain && !L.includes(m) && ok(m) && Math.abs(m.x - best.x) < 100) L.push(m); ev[ev.length - 1].pts = L.map(m => [m.x, m.y, m.air]); L.forEach((m, i) => one(m, n * (1 - i * .15))); }
  else if (D.splash) { let c = 0; for (const m of r.mobs.slice()) if (ok(m) && Math.abs(m.x - best.x) < D.splash && c++ < 8) one(m, n * (m === best ? 1 : .6) * (m.quick && !(m.slow > 0) && !D.slow ? .6 : 1)); }
  else if (D.line) { for (const m of r.mobs.slice()) if (ok(m) && m.x >= src.x - 6 && m.x - src.x < (D.r > 60 ? D.r * FAR : D.r) + 20) one(m, n * (m === best ? 1 : .65)); } else one(best, n);
}
export const RAGE = 90, FLAG_R = 90;
/** 가운데 깃발: 한쪽만 서 있으면 2초 만에 그쪽 것이 된다. 우리 깃발이면 자금이 30% 빨리 모이고, 상대 깃발이면 상대가 15% 빨리 몰려온다 */
function flagStep(r, ev, dt) { const g = r.flag, a = r.mine.some(m => Math.abs(m.x - MID) < FLAG_R), b = r.mobs.some(m => !m.under && Math.abs(m.x - MID) < FLAG_R); if (a === b) return; g.p = Math.max(-1, Math.min(1, g.p + (a ? dt : -dt) / 2)); if (g.o === 1 && g.p < 0 || g.o === -1 && g.p > 0) g.o = 0; const o = g.p >= 1 ? 1 : g.p <= -1 ? -1 : g.o; if (o !== g.o) { g.o = o; if (o === 1) r.money = Math.min(r.cap, r.money + 40); ev.push({ type: 'flag', o, x: MID, y: .5 }); } }
/** 작전: 모으거나 지키는 동안에는 정한 자리에서 멈춰 선다. 수가 차면 함께 나아간다 */
function tacStep(r, ev, dt) {
  r.surge = Math.max(0, r.surge - dt); if (r.tac === 'push') { r.go = true; return; } const at_ = RALLY[r.tac], n = r.mine.length, near = r.mine.filter(m => m.x > at_ - 90).length;
  if (!r.go && (r.tac === 'gather' ? near >= 6 : near >= 9 || r.t > 60 || r.money >= r.cap * .95)) { r.go = true; if (r.tac === 'gather') r.surge = 10; ev.push({ type: 'charge', k: r.tac, x: at_, y: .5 }); } else if (r.go && n <= 2 && r.t < RAGE) r.go = false;
}
export function step(r, rng = Math.random) {
  if (r.done) return []; const ev = [], dt = TICK; r.t += dt; for (const k in r.cd) r.cd[k] = Math.max(0, r.cd[k] - dt); for (const c of r.deck) c.cd = Math.max(0, c.cd - dt); r.rush = Math.max(0, r.rush - dt);
  if (r.rest > 0) { r.rest -= dt; if (r.rest <= 0) { r.done = true; ev.push({ type: 'end', win: r.win }); } return ev; }
  flagStep(r, ev, dt); tacStep(r, ev, dt); r.money = Math.min(r.cap, r.money + r.rate * (1 + Math.min(1, r.t / 60)) * (r.flag.o === 1 ? 1.3 : 1) * (r.tac === 'guard' && !r.go ? 1.6 : 1) * dt); const p = r.plan, late = r.t > RAGE ? 1 + (r.t - RAGE) * .04 + (r.t - RAGE) ** 2 * .0015 : 1;
  // 상대가 부대를 내보낸다. 가게가 흔들리면 한꺼번에 쏟아져 나오며 우리를 밀어낸다
  r.next -= dt; if (r.next <= 0 && r.mobs.length < 34) { const k = p.kinds[h32(r.wave * 97 + r.sent) % 100 < 55 ? 0 : 1 % p.kinds.length + h32(r.wave * 53 + r.sent) % Math.max(1, p.kinds.length - 1)] || p.kinds[0], m = mobIn(r, k); r.sent++; r.next = Math.max(.75, 2.5 - Math.min(1, r.wave / 60) - r.t * .008) * (r.sent < 3 ? 1.4 : 1) * (r.flag.o === -1 ? .87 : 1) / late; ev.push({ type: 'spawn', id: m.id, k }); }
  if (p.boss && !r.bossOut && (r.t > 24 || r.foe < r.foeMax * .7)) { r.bossOut = 1; const m = mobIn(r, 'boss', { b: p.boss }); push(r, ev); ev.push({ type: 'spawn', id: m.id, k: 'boss', boss: true }); }
  if (r.foe < r.foeMax * (r.step ? .3 : .65) && r.step < 2) { r.step++; for (let i = 0; i < 3; i++) mobIn(r, p.kinds[i % p.kinds.length], { x: BASE + 10 + i * 5 }); push(r, ev); }
  // 적
  for (const m of r.mobs.slice()) {
    if (m.hp <= 0) continue; m.hurt = Math.max(0, m.hurt - dt); m.slow = Math.max(0, m.slow - dt); const fr = front(r.mine);
    if (m.under && (m.x < Math.max(HOME + 40, fr - 80) || r.t > 200)) { m.under = false; }
    if (m.b === 'king' || m.b === 'margin') { m.sk -= dt; if (m.sk <= 0) { m.sk = m.b === 'king' ? 7 : 5; if (m.b === 'king') for (let i = 0; i < 2; i++) mobIn(r, 'cub', { x: m.x + 10 + i * 8, m: .6 }); else for (const q of r.mobs) if (q !== m && Math.abs(q.x - m.x) < 150) q.hp = Math.min(q.max, q.hp + q.max * .18); ev.push({ type: 'boss', k: m.b, x: m.x, y: m.y }); } }
    let t = null, bd = 1e9; if (!m.under && !(m.air && m.b !== 'short')) for (const u of r.mine) { const q = Math.abs(m.x - u.x); if (q <= m.r + 6 && q < bd) { bd = q; t = u; } } if (m.air && !t && m.b !== 'short') for (const u of r.mine) { const q = Math.abs(m.x - u.x); if (q < 16 && u.u.r > 60 && q < bd) { bd = q; t = u; } }   // 박쥐는 앞줄을 넘어 뒤의 쏘는 부대로 간다
    const home = m.x <= HOME + m.r + 4; if (!t && !home) { m.x -= m.sp * (m.slow > 0 ? .5 : 1) * (m.under ? 1.2 : 1) * dt; continue; }
    m.cd -= dt * (m.slow > 0 ? .65 : 1); if (m.cd > 0) continue; m.cd = 1; const n = r.eh * m.hit * late; ev.push({ type: 'bite', id: m.id, x: m.x, y: m.y, shell: m.r > 100, role: r.plan.role?.[m.k] || '', tx: t ? t.x : HOME - 10, ty: t ? t.y : .5 }); if (t) { hitMe(r, t, n, ev); if (m.b) for (const u of r.mine.slice()) if (u !== t && Math.abs(u.x - t.x) < 30) hitMe(r, u, n * .5, ev); } else { r.hp = Math.max(0, r.hp - n); ev.push({ type: 'keep', x: HOME, y: m.y }); }
  }
  // 우리 부대
  const go = r.rush > 0 ? 1.6 : 1, sg = r.surge > 0 ? 1.35 : 1, stop = r.go ? 1e9 : RALLY[r.tac]; for (const m of r.mine.slice()) {
    if (m.hp <= 0) continue; const D = m.u, R_ = D.r > 60 ? D.r * FAR : D.r + 4; m.hurt = Math.max(0, m.hurt - dt); let t = null, bd = 1e9; for (const q of r.mobs) { if (q.under || (q.air && !D.air)) continue; const d = q.x - m.x; if (d >= -24 && d <= R_ && d < bd) { bd = d; t = q; } }
    if (D.mend) { m.mc = (m.mc || 0) - dt * go; if (m.mc <= 0) { m.mc = 1; let c = 0; for (const u of r.mine) if (Math.abs(u.x - m.x) < R_ && u.hp < u.max) { u.hp = Math.min(u.max, u.hp + u.max * D.mend * Math.sqrt(m.pw)); c++; } if (c) ev.push({ type: 'mend', x: m.x, y: m.y, r: D.r }); } }
    const wall = m.x >= BASE - R_; if (!t && !wall) { if (m.x < stop || m.hero) m.x += D.sp * RUN * go * (sg > 1 ? 1.15 : 1) * dt; continue; } m.cd -= dt * go; if (m.cd > 0) continue; const cd = D.r > 60 ? 1 : .8; m.cd = cd; const n = r.atk * D.dps * cd * m.pw * (go > 1 ? 1.25 : 1) * sg; if (t) strike(r, m, D, t, n, ev, rng, m.k); else { const q = n * (D.base || 1); r.foe -= q; r.by[m.k] = (r.by[m.k] || 0) + q; ev.push({ type: 'siege', id: m.id, k: m.k, role: m.role || '', x: m.x, y: m.y, hero: m.hero }); }
  }
  // 성의 탑
  for (const t of r.T) { t.cd -= dt; if (t.cd > 0) continue; const D = t.d; if (D.mend) { t.cd = D.cd; r.hp = Math.min(r.max, r.hp + r.max * D.mend * Math.sqrt(t.pw)); continue; } let b = null; for (const m of r.mobs) if (!m.under && (!m.air || D.air) && m.x - HOME < D.r && (!b || m.x < b.x)) b = m; if (!b) { t.cd = 0; continue; } t.cd = D.cd; strike(r, { id: t.id, v: t.v, x: HOME - 20, i: t.i, role: t.role }, D, b, r.atk * D.dps * D.cd * t.pw * (r.tac === 'guard' && !r.go ? 1.3 : 1), ev, rng, t.v); }
  // 부관: 켜 두면 알아서 보내고 명령도 조금 쓴다
  r.idle = r.cd.bolt > 0 ? 0 : (r.idle || 0) + dt; if (r.auto) { r.think -= dt; if (r.think <= 0) { r.think = .4; const i = choose(r); if (i >= 0) { const e = send(r, i, false); if (e) ev.push(...e); } let e = null; if (r.hp < r.max * .45) e = command(r, 'fix', -1, false); if (!e && r.mobs.length > 6) e = (r.teach !== 'bolt' && r.idle > 8 && command(r, 'bolt', -1, false)) || (r.mine.length > 4 && command(r, 'focus', -1, false)); if (!e && r.t > 16 && (r.mobs.length > 3 || r.go)) e = command(r, 'hero', -1, false); if (e) ev.push(...e); } }
  if (r.foe <= 0) { r.foe = 0; r.win = true; r.rest = 2; ev.push({ type: 'win' }); for (const m of r.mobs) ev.push({ type: 'kill', id: m.id, x: m.x, y: m.y, k: m.k, b: m.b, g: 0 }); r.mobs = []; } else if (r.hp <= 0) { r.win = false; r.rest = 1.8; ev.push({ type: 'lose' }); } return ev;
}
/** 가게가 흔들릴 때의 충격파: 가까이 있던 우리 부대를 밀어낸다 */
function push(r, ev) { for (const m of r.mine) if (m.x > BASE - 330) m.x = Math.max(HOME, m.x - 90); ev.push({ type: 'quake', x: BASE }); }
/** 다음에 보낼 카드: 앞줄이 모자라면 튼튼한 쪽, 아니면 뒤에서 쏘는 쪽. 지금 못 사면 기다린다 */
export function choose(r) { const tough = r.mine.filter(m => m.u.r < 60).length, back = r.mine.length - tough, L = r.deck.map((c, i) => ({ c, i })).filter(q => q.c.cd <= 0); if (!L.length) return -1; const need = tough < 3 || tough < back * 1.2, F_ = L.filter(q => (q.c.u.r < 60) === need), P = (F_.length ? F_ : L).sort((a, b) => b.c.cost * b.c.pw - a.c.cost * a.c.pw), urgent = r.mobs.some(m => m.x < HOME + 260) && tough < 2; const q = urgent ? P.find(q => q.c.cost <= r.money) || P[0] : P[0]; return q.c.cost <= r.money ? q.i : urgent || tough < 1 ? (L.find(q => q.c.cost <= r.money)?.i ?? -1) : -1; }
export const partOf = (w, first) => first ? Math.round((7 + w * 1.1) * (isBoss(w) ? 2.5 : 1)) : Math.max(1, Math.round((7 + w * 1.1) * .25));   // 다시 이긴 상대도 처음의 4분의 1은 준다
/** 정산. 이기면 다음 상대로, 지면 앞 상대를 두 번 상대해 부품을 모은 뒤 조금 약해진 상대에게 다시 도전한다 */
export function settle(f, r) {
  const d = f.du, w = r.wave, mul = 1; if (r.win && r.drill) { const part = Math.round(partOf(w, false) * mul); f.part += part; d.win++; f.win = (f.win || 0) + 1; d.back = Math.max(0, d.back - 1); if (!d.back) d.dl = 0; return { win: true, part, first: false, boss: false, drill: true }; }
  if (r.win) { const first = w > d.got, part = Math.round(partOf(w, first) * mul); f.part += part; d.win++; f.win = (f.win || 0) + 1; if (first) d.got = w; d.fail = 0; d.back = 0; d.w = w + 1; const b0 = d.best; d.best = Math.max(d.best, d.w); return { win: true, part, first, boss: isBoss(w), chap: chapOf(w) !== chapOf(w + 1), deck: deckMax(d.best) > deckMax(b0), tow: towMax(d.best) > towMax(b0), unit: Object.keys(UNIT).find(k => UNIT[k].from > b0 && UNIT[k].from <= d.best) || Object.keys(TOWER).find(k => KIT[k].from > b0 && KIT[k].from <= d.best) || '' }; }
  const part = Math.max(1, Math.floor(partOf(w, false) * (1 - r.foe / r.foeMax))); f.part += part; if (!r.drill) d.fail = Math.min(99, d.fail + 1); else d.dl = Math.min(30, (d.dl || 0) + 1); d.back = d.w > 1 ? Math.min(6, 1 + d.fail) : 0; return { win: false, part, first: false, boss: false, why: advice(f, r) };
}
export function retry(f) { f.du.back = 0; return f.du.w; }
/** 졌을 때 무엇을 바꾸면 좋은지 한 줄: [글, 갈 곳] */
export function advice(f, r) {
  const d = f.du, has = q => r.deck.some(c => c.u[q]) || r.T.some(t => t.d[q]), k = {}; for (const m of r.mobs) k[m.b || m.k] = (k[m.b || m.k] || 0) + 1;
  if (d.deck.length < deckMax(d.best)) return ['부대 자리가 하나 비어 있어요. 개미를 더 넣어 보세요', 'deck']; if (d.tow.length < towMax(d.best)) return ['성에 탑을 하나 더 세울 수 있어요', 'tow'];
  if ((k.bat || k.short) && r.deck.filter(c => c.u.air).length < 2) return ['하늘로 온 적을 못 막았어요. 멀리서 쏘는 부대를 넣어 보세요', 'deck']; if (k.ghost && !has('slow')) return ['유령은 얼리면 피하지 못해요. 얼음 탑이나 얼음 개미가 좋아요', 'tow']; if ((k.tank || k.rate) && !has('pierce')) return ['갑옷은 폭발·창·망치 부대가 뚫어요', 'deck']; if (!r.deck.some(c => c.u.front || c.role === 'cut')) return ['앞에서 막아 줄 방패 병정을 넣어 보세요', 'deck'];
  if (Object.keys(UPS).concat(Object.keys(TOWER)).some(q => (KIT[q] ? d.tow.includes(q) : !UNIT[q] || d.deck.includes(q)) && upCost(f, q) <= f.part)) return ['모아 둔 부품으로 부대를 강화해 보세요', 'up']; return ['굴의 망루와 성벽을 키우면 부대가 모두 세져요', 'room'];
}

// ── 모의 전투로 고르는 추천: 진짜 규칙으로 여러 번 싸워 보고 가장 잘 이기는 편성과 작전을 찾는다
const seeded = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** 한 판을 끝까지 돌려 본 결과. s 는 이긴 정도(이기면 1~2, 지면 0~1) */
function* tryG(f, ctx, o, seed) { const g = { ...f, du: { ...f.du, back: 0, ...o.du } }, r = fight(g, ctx, o.w || f.du.w, o.foe), R = seeded(seed), m = o.mod; if (!o.foe && (o.w || f.du.w) === f.du.w) { const e = 1 - easeOf(f.du); r.eu *= e; r.foe *= e; r.foeMax *= e; r.eh *= Math.sqrt(e); } if (m) { r.eu *= m; r.foe *= m; r.foeMax *= m; } r.auto = true; let n = 0; while (!r.done && n++ < 2600) { step(r, R); if (n % 60 === 0) yield null; } return { win: r.win, t: r.t, s: r.win ? 1.4 + r.hp / r.max * .3 + Math.max(0, 100 - r.t) / 330 : (1 - r.foe / r.foeMax) * .9 }; }
export function tryOne(f, ctx, o, seed) { const g = tryG(f, ctx, o, seed); let q; do q = g.next(); while (!q.done); return q.value; }
export function odds(f, ctx, o = {}, n = 6) { let c = 0; for (let i = 0; i < n; i++) c += tryOne(f, ctx, o, i * 977 + 11).win; return c / n; }
/** 60걸음마다 쉬어 가며(null) 모의 전투를 돌린다. 한 판이 끝날 때마다 { i, n }, 마지막에 { done, deck, tow, tac, p } 를 준다 */
export function* advise(f, ctx, own = [], o = {}) {
  const d = f.du, base = suggest(d, own), nd = deckMax(d.best), cand = [base.deck], A = own.slice().sort((a, b) => antPower(b) - antPower(a)), byRole = {}; for (const a of A) byRole[a.role] ||= a; const tail = base.deck.length > 2 ? base.deck.length - 1 : 1;
  for (const k in byRole) { const v = 'a:' + byRole[k].id; if (!base.deck.includes(v) && base.deck.length > 2) cand.push([...base.deck.slice(0, tail), v]); } for (const k of ['archer', 'ram']) if (openUnit(d, k) && !base.deck.includes(k) && base.deck.length > 2) cand.push([...base.deck.slice(0, tail), k]); if (d.deck.length >= Math.min(nd, base.deck.length)) cand.push(d.deck.slice());
  const TW = Object.keys(TOWER).filter(k => openTow(d, k)), nt = towMax(d.best), tows = [base.tow]; if (TW.length > nt) for (const k of TW) if (!base.tow.includes(k)) tows.push([...base.tow.slice(0, nt - 1), k]);
  const list = cand.slice(0, 9), total = list.length * 2 + 9 + (tows.length - 1) * 2 + 8; let i = 0;
  let best = null; const pickBest = function* (L, n) { for (const du of L) { let s = 0; for (let k = 0; k < n; k++) { s += (yield* tryG(f, ctx, { ...o, du }, k * 131 + 7)).s; yield { i: ++i, n: total }; } s /= n; if (!best || s > best.s + .012) best = { du, s }; } };
  yield* pickBest(list.map(deck => ({ deck, tow: base.tow, tac: 'gather' })), 2); const b1 = best.du; best = null; yield* pickBest(TACS.map(tac => ({ ...b1, tac })), 3); const b2 = best; if (tows.length > 1) yield* pickBest(tows.slice(1).map(tow => ({ ...b2.du, tow })), 2);
  let w = 0; for (let k = 0; k < 8; k++) { w += (yield* tryG(f, ctx, { ...o, du: best.du }, k * 977 + 501)).win; yield { i: ++i, n: total }; } yield { done: true, ...best.du, p: w / 8, n: i };
}
/** 다음에 올리면 좋은 것: 지금 편성에 든 부대와 탑, 성, 자금 가운데 가장 싼 것. 값이 단계마다 1.28배라 이렇게 하면 고르게 자란다 */
export const nextUp = f => [...new Set([...f.du.deck.map(q => q.startsWith('a:') ? 'ant' : q), ...f.du.tow, 'base', 'gold'])].filter(k => lvOf(f, k) < 80).sort((a, b) => upCost(f, a) - upCost(f, b))[0] || '';
/** 추천 순서로 부품이 닿는 데까지 올린다 → 올린 단계 수 */
export function autoUp(f, max = 60) { let n = 0; while (n < max) { const k = nextUp(f); if (!k || !upgrade(f, k)) break; n++; } return n; }
