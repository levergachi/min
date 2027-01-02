// 합친 판 RPG 규칙: 장비 강화·잠재능력·세트, 전직, 던전, 원정, 업적, 굴 방. 순수 함수만(난수는 r 로 받는다).
import { price, capRoom, capPlus, L as LG, depth, tOf } from './curve.js?v=m2-30';
import { skMax, skEff } from './jobs.js?v=m2-30';
export { skMax };
const lim = (v, a, b) => Math.min(b, Math.max(a, v)), int = v => Math.max(0, Math.floor(Number(v) || 0));

// ── 장비 강화: 부서지거나 떨어지지 않는다. 실패하면 '장인의 기운'이 쌓여 언젠가 반드시 성공한다
export const PLUS_MAX = 35, RATE = [100, 100, 100, 95, 90, 80, 70, 60, 50, 42, 35, 28, 22, 18, 15, 12, 10, 8, 6, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1];
export const plusCost = (g, p) => ({ gold: Math.round(120 * (1 + g * .8) * 1.32 ** p), stone: 1 + Math.floor(p / 2) + Math.floor(p / 5) * 2 });
/** 강화 1회. heat(0~100)가 다 차면 확정. 성공했을 때 r2 가 BIG 안이면 대성공(두 단계). 돌려주는 값: false · true · 2(대성공) */
export const BIG = .08, BIG_TO = 14;
export function enhance(it, r, r2 = 1) { const p = it.p | 0; if (p >= PLUS_MAX) return null; const ok = r * 100 < RATE[p] || (it.h | 0) >= 100; if (ok) { const big = r2 < BIG && p < BIG_TO; it.p = p + (big ? 2 : 1); it.h = 0; if (big) return 2; } else it.h = Math.min(100, (it.h | 0) + Math.max(p < 20 ? 5 : 4, Math.ceil(RATE[p] * .7))); return ok; }
export const plusMain = p => 1 + (p | 0) * .07 + Math.max(0, (p | 0) - 10) * .05;
export const plusTier = p => p >= 25 ? 5 : p >= 17 ? 4 : p >= 13 ? 3 : p >= 10 ? 2 : p >= 7 ? 1 : 0;       // 빛나는 단계
// ── 잠재능력: 큐브로 3줄을 새로 뽑는다. 등급은 오르기만 한다
export const PTIER = [{ n: '레어', c: '#3C79C4', up: 12 }, { n: '에픽', c: '#8A5BC7', up: 5 }, { n: '유니크', c: '#D49A12', up: 1.6 }, { n: '레전드리', c: '#3FA35A', up: 0 }];
export const POT = [['atk', '공격력', [4, 7, 11, 16]], ['hp', '체력', [5, 9, 14, 20]], ['rate', '공격속도', [2, 4, 6, 9]], ['crit', '치명타 확률', [1.5, 3, 5, 7]], ['critd', '치명타 피해', [6, 11, 18, 28]], ['boss', '보스 피해', [5, 9, 15, 22]], ['gold', '골드 획득', [5, 9, 14, 20]], ['xp', '경험치', [4, 7, 11, 16]], ['cd', '기술 대기 감소', [1, 2, 3, 5]], ['arm', '받는 피해 감소', [1, 2, 3, 5]], ['pet', '동료·펫 피해', [5, 9, 15, 24]], ['spd', '이동속도', [2, 3, 4, 6]]];
export const POT_MIN = 2;   // 정예 장비부터
/** 줄마다 [능력, 등급]. 둘째·셋째 줄은 20% 확률로 같은 등급, 아니면 한 단계 아래 */
export function cube(it, rnd) { let t = it.o ? it.t | 0 : 0; if (it.o && rnd() * 100 < PTIER[t].up) t++; it.t = t; it.o = [0, 1, 2].map(i => [Math.floor(rnd() * POT.length), i && rnd() > .2 ? Math.max(0, t - 1) : t]); return it.o; }
export const potText = ([k, t]) => POT[k][1] + ' +' + POT[k][2][t] + '%';
// ── 장착 세트: 8칸의 가장 낮은 등급이 기준
export const setBonus = (gs) => { const has = g => gs.filter(x => x >= g).length; let atk = 0, hp = 0, best = null; for (let g = 6; g >= 2; g--) { const n = has(g); if (n >= 4 && !best) best = { g, n }; if (n >= 4) { atk = Math.max(atk, g * .03); } if (n >= 6) hp = Math.max(hp, g * .05); if (n >= 8) atk = Math.max(atk, g * .08); } return { atk, hp, best }; };

// ── 전직
export const JOB_STAGE = 5, AWAKE = 10;
export const JOBS = {
  value: { n: '가치 전사', n2: '우상향 검성', c: '#A4372B', t: '튼튼하고 묵직해요. 가까운 적을 크게 베요', act: '우상향 참격', sk: [['atk', '묵직한 검', .025, '공격력'], ['hp', '저평가 갑옷', .04, '체력'], ['arm', '안전마진', .008, '피해 감소'], ['boss', '대장 사냥', .03, '보스 피해'], ['act', '우상향 참격', 1, '기술 피해']] },
  chart: { n: '차트 마법사', n2: '캔들 대마도사', c: '#5E4384', t: '하늘에서 캔들을 떨어뜨려 무리를 태워요', act: '캔들 비', sk: [['atk', '패턴 해석', .03, '공격력'], ['cd', '주문 단축', .008, '기술 대기 감소'], ['blast', '연쇄 폭발', .01, '처치 폭발'], ['xp', '차트 공부', .03, '경험치'], ['act', '캔들 비', 1, '기술 피해']] },
  scalp: { n: '단타 도적', n2: '초단타 그림자', c: '#1E2A4A', t: '빠른 손놀림과 치명타로 승부해요', act: '호가 난사', sk: [['rate', '빠른 손', .015, '공격속도'], ['crit', '급소 매매', .008, '치명타 확률'], ['critd', '익절 본능', .04, '치명타 피해'], ['dodge', '손절 회피', .006, '회피'], ['act', '호가 난사', 1, '기술 피해']] },
  divi: { n: '배당 성직자', n2: '배당 대주교', c: '#28766A', t: '오래 버티고 골드도 많이 벌어요', act: '배당의 축복', sk: [['regen', '꾸준한 배당', .003, '체력 재생'], ['gold', '재투자', .04, '골드 획득'], ['hp', '두둑한 현금', .04, '체력'], ['pet', '함께 성장', .03, '동료·펫 피해'], ['act', '배당의 축복', 1, '기술 효과']] },
  lever: { n: '레버리지 광전사', n2: '세 배 파괴신', c: '#E8523F', t: '공격력은 최고, 대신 맞으면 아파요', act: '풀매수', sk: [['atk', '풀레버리지', .045, '공격력'], ['critd', '변동성 사랑', .04, '치명타 피해'], ['ult', '떡상 체질', .04, '떡상 충전'], ['spd', '급발진', .008, '이동속도'], ['act', '풀매수', 1, '기술 피해']] }
};
export const SK_TOP = 150, SK_PER = 3, skPoints = stage => Math.max(0, stage - 1) * SK_PER, skUsed = sk => Object.values(sk || {}).reduce((a, b) => a + int(b), 0);
export function jobStats(job, sk, stage) { const j = JOBS[job], m = {}; if (!j) return m; const w = stage >= AWAKE ? 1.5 : 1; j.sk.forEach((q, i) => { if (q[0] !== 'act') m[q[0]] = (m[q[0]] || 0) + q[2] * skEff(q[0], Math.min(skMax(stage), int(sk[i]))) * w; }); if (job === 'lever') m.arm = -.08; return m; }

// ── 던전: 방 세 칸 + 대장. 단계는 깬 만큼 열린다
export const DUNS = {
  mine: { n: '차트 광산', from: 3, th: 2, c: '#8A6334', t: '강화석이 쏟아지는 갱도', rw: '강화석', ic: 'stone', boss: 2 },
  ruin: { n: '상장폐지 폐허', from: 5, th: 0, c: '#4F7FD0', t: '버려진 회사의 장비 창고', rw: '장비', ic: 'gear:7', boss: 15 },
  den: { n: '세력의 소굴', from: 7, th: 1, c: '#5E4384', t: '작전 세력이 숨긴 큐브', rw: '잠재 큐브', ic: 'cube', boss: 18 },
  ship: { n: '코인 해적선', from: 4, th: 3, c: '#3C79C4', t: '금화를 가득 실은 유령선', rw: '골드', ic: 'gold', boss: 4 },
  myth: { n: '신화의 신전', from: 10, th: 4, c: '#C9507E', t: '종목 개미가 잠든 신전', rw: '종목 개미', ic: 'ant:NVDA', boss: 19 }
};
export const DUN_FREE = 2, DUN_ROOMS = 4, dunStage = l => 2 + l * 2, dunLv = (d, k) => int(d?.best?.[k]);
/** 던전이 깊어질수록 보상은 늘지만 점점 완만하게(10단계까지는 예전 그대로) */
const dl = l => l <= 10 ? l : 10 + 7 * Math.log(l / 10);
export function dunReward(k, l0, goldUnit) { const l = dl(l0), q = 1 + (l - 1) * .22; if (k === 'mine') return { stone: Math.round(12 * q), gold: Math.round(goldUnit * 60) }; if (k === 'ship') return { gold: Math.round(goldUnit * 420), sugar: 10 }; if (k === 'den') return { cube: Math.round(3 + l * .6), stone: Math.round(4 + l) }; if (k === 'ruin') return { gear: 2 + Math.floor(l / 4), min: lim(1 + Math.floor(l / 4), 1, 3), stone: Math.round(3 + l) }; return { ch: 1 + Math.floor(l / 5), min: lim(1 + Math.floor(l / 4), 1, 4), sugar: 20 }; }
/** 네 장 가운데 한 장을 고르는 보상 카드 */
export const FLIP = [['stone', 6], ['sugar', 30], ['cube', 2], ['gold', 1], ['stone', 14], ['sugar', 80], ['cube', 5]], flipSet = r => { const a = FLIP.map((x, i) => [r(), i]).sort((x, y) => x[0] - y[0]).slice(0, 4).map(x => x[1]); return a; };

// ── 원정: 싸우지 않는 종목 개미를 보낸다
export const TRIPS = [{ k: 'short', n: '동네 증권사', h: 1, sugar: 20, stone: 3, gold: 4 }, { k: 'mid', n: '여의도 탐방', h: 4, sugar: 50, stone: 8, gold: 11 }, { k: 'long', n: '월가 원정', h: 8, sugar: 90, stone: 15, gold: 18, cube: 1 }];
export const tripSlots = camp => camp ? Math.min(3, 1 + Math.floor(camp / 5)) : 0;
export const tripMul = (gs, camp) => 1 + gs.reduce((a, g) => a + g * .12, 0) + camp * .03;

// ── 굴 방: 스테이지로 열리고 골드로 키운다
export const ROOMS = {
  atk: { n: '망루', t: '러시 공격력', from: 1, b: 40, c: '#E8523F' }, wall: { n: '성벽', t: '러시 체력', from: 1, b: 40, c: '#4F7FD0' }, earn: { n: '금고', t: '쌓이는 골드', from: 1, b: 60, c: '#F4C553' },
  mine: { n: '설탕 광산', t: '각설탕이 저절로', from: 2, b: 150, c: '#8FE3FF' }, farm: { n: '버섯 농장', t: '쉬는 시간 한도', from: 3, b: 180, c: '#8A5BC7' }, camp: { n: '원정 캠프', t: '원정대 보내기', from: 4, b: 260, c: '#28766A' },
  lab: { n: '연구소', t: '치명타 확률', from: 6, b: 400, c: '#3FA796' }, smith: { n: '대장간', t: '장비 능력', from: 8, b: 600, c: '#A4372B' }, play: { n: '놀이방', t: '동료·펫 피해', from: 9, b: 700, c: '#C9507E' }, queen: { n: '여왕의 방', t: '모든 능력', from: 12, b: 1500, c: '#D49A12' }
};
export const RX = ['mine', 'farm', 'camp', 'lab', 'smith', 'play', 'queen'], ROOM_MAX = 100, roomCap = capRoom, plusCap = capPlus;
export const roomCost = (k, l) => Math.round(ROOMS[k].b * price(1.2, l));
export const sugarPerH = l => l ? 4 + l * .9 : 0, restCap = l => Math.min(16, 8 + (l || 0) * .4);
export function roomText(k, l) { const p = v => '+' + (Math.round(v * 10) / 10) + '%'; return k === 'mine' ? '1시간에 ' + (Math.round(sugarPerH(l) * 10) / 10) + '개' : k === 'farm' ? '최대 ' + (Math.round(restCap(l) * 10) / 10) + '시간' : k === 'camp' ? '원정대 ' + tripSlots(l) + '팀 · 보상 ' + p(l * 3) : k === 'lab' ? p(l * .25) : k === 'smith' ? p(l * 1.5) : k === 'play' ? p(l * 1.5) : p(l); }
export function roomHelps(rx = {}) { const l = k => int(rx[k]); return { crit: l('lab') * .0025, gear: l('smith') * .015, pet: l('play') * .015, all: l('queen') * .01 }; }

// ── 업적: 단계마다 각설탕
export const ACHS = [
  ['kills', '악재 청소부', '몬스터 처치', [50, 500, 3000, 2e4, 1e5, 5e5, 2e6]], ['boss', '대장 사냥꾼', '보스 격파', [3, 20, 80, 300, 1000, 3000, 10000]], ['stage', '정상을 향해', '스테이지', [3, 5, 8, 12, 16, 20, 25, 30, 36, 43, 50]], ['sky', '월가 정복자', '2막 단계', [51, 55, 60, 70, 85, 100, 125, 150, 200, 300, 500]], ['chars', '종목 수집가', '모은 종목 개미', [10, 50, 150, 300, 500]], ['pulls', '뽑기 중독', '뽑기', [20, 100, 500, 2000, 5000, 15000, 50000]],
  ['plus', '망치의 달인', '장비 강화 성공', [5, 30, 100, 300, 1000, 3000, 10000]], ['dun', '던전 탐험가', '던전 클리어', [3, 20, 80, 200, 500, 1500, 4000]], ['trip', '여행 작가', '원정 완료', [3, 20, 80, 200, 500, 1500, 4000]], ['room', '굴 건축가', '굴 방 단계 합계', [10, 40, 100, 200, 400, 550, 700]], ['days', '개근 개미', '출석한 날', [3, 7, 30, 100, 200, 365, 730]]];
export const ACH_SUGAR = [50, 100, 200, 400, 800, 1000, 1200, 1500, 2000, 2500, 5000], achLv = (a, v) => a[3].filter(x => v >= x).length;

// ── 저장 보정
export function fixGearX(x) { const o = {}; if (x.p > 0) o.p = lim(int(x.p), 0, PLUS_MAX); if (x.h > 0) o.h = lim(int(x.h), 0, 100); if (x.l) o.l = 1; if (Array.isArray(x.o) && x.o.length === 3) { o.t = lim(int(x.t), 0, 3); o.o = x.o.map(q => [lim(int(q?.[0]), 0, POT.length - 1), lim(int(q?.[1]), 0, 3)]); } return o; }
const C36 = n => Math.min(35, n).toString(36);
/** 서버용: 강화·잠재는 있는 장비만 순번과 함께 짧게 */
export const packGearX = gear => gear.map((x, i) => (x.p || x.o || x.l) ? i.toString(36) + '.' + C36(x.p | 0) + (x.l ? 1 : 0) + (x.o ? (x.t | 0) + x.o.map(q => C36(q[0]) + q[1]).join('') : '') : '').filter(Boolean).join(',');
export function unpackGearX(s, gear) { for (const q of String(s || '').split(',')) { const m = q.match(/^([0-9a-z]+)\.([0-9a-z])([01])(?:([0-3])((?:[0-9a-z][0-3]){3}))?$/); if (!m) continue; const x = gear[parseInt(m[1], 36)]; if (!x) continue; Object.assign(x, fixGearX({ p: parseInt(m[2], 36), l: +m[3], t: +(m[4] || 0), o: m[5] ? m[5].match(/../g).map(c => [parseInt(c[0], 36), +c[1]]) : null })); } }
export const packCount = (o, order) => order.map(id => C36(o[id] || 0)).join('').replace(/0+$/, '');
export function unpackCount(s, order) { const o = {}; [...String(s || '')].forEach((c, i) => { const n = parseInt(c, 36); if (n > 0 && order[i]) o[order[i]] = n; }); return o; }

// 함께 싸우는 동료 자리: 스테이지를 깰수록 늘어난다
export const DUO_MAX = 5, DUO_AT = [1, 1, 5, tOf(10), tOf(20)], duoMax = s => DUO_AT.filter(q => s >= q).length, duoNext = s => DUO_AT.find(q => s < q) || 0;
