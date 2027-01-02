// 2막 '하늘 위 월가'(51단계~): 시장 이변과 정복 훈장. 순수 함수와 숫자·글만 둔다. 쓰는 곳은 rush.js.
// 이변은 단계 번호로 정해져 누구에게나 같다. 같은 판이라도 이변이 다르면 푸는 법이 달라지게, 나쁜 점에는 늘 좋은 점을 짝지었다.
const H = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
// n 이름 · i 그림 글자 · t 무엇이 달라지나 · h 푸는 법 · m 배율(hp·spd·dmg·cnt 적 / atk·rate·me·pet 나 / gold·xp·joy 벌이) · sp 특별한 일
export const ODD = {
  rate: { n: '금리 인상', c: '#C9503E', t: '적이 튼튼해져요. 대신 골드가 더 나와요', h: '대장 칸을 깰 때마다 떡상을 아껴 써요.', m: { hp: 1.22, gold: 1.25 } },
  short: { n: '공매도 폭격', c: '#4F7FD0', t: '하늘에서 파란 봉이 떨어져요. 적도 맞으면 아파요', h: '빨간 동그라미 밖으로. 적을 동그라미로 꾀어내면 이득이에요.', m: { joy: 1.15 }, sp: 'bomb' },
  zombie: { n: '좀비 장세', c: '#5E8C4A', t: '쓰러진 적이 한 번 더 일어나요. 경험치도 두 번', h: '한꺼번에 때리는 기술이 좋아요. 떡상이 빨리 차요.', m: { xp: 1.15 }, sp: 'undead' },
  panic: { n: '공포 지수 폭등', c: '#5E4384', t: '적이 빨라지고 우르르 몰려와요. 하나하나는 약해요', h: '구르기를 아끼지 말고, 넓게 때려요.', m: { spd: 1.25, cnt: 1.35, hp: .84 } },
  calm: { n: '거래 가뭄', c: '#B58A3C', t: '떡상이 절반만 차요. 대신 내 공격이 세요', h: '떡상에 기대지 말고 기술 레벨부터 올려요.', m: { joy: .5, atk: 1.22 } },
  glass: { n: '미수 몰빵', c: '#D92F43', t: '나도 적도 훨씬 세게 때려요', h: '안 맞는 게 전부예요. 먼저 피하고 그다음에 때려요.', m: { atk: 1.4, dmg: 1.45 } },
  friend: { n: '친구 장세', c: '#3FA796', t: '동료가 아주 세고 나는 조금 약해요', h: '가장 센 동료를 팀에 넣어요.', m: { pet: 2.1, atk: .78 } },
  haste: { n: '초단타 대회', c: '#E0A21B', t: '나는 정신없이 쏘고, 적은 내내 빨라요', h: '붙지 말고 거리를 두며 쏴요.', m: { rate: 1.4, atk: .86, spd: 1.15 } },
  giant: { n: '공룡주 행진', c: '#8A6334', t: '적이 적게 오지만 덩치가 크고 단단해요', h: '하나를 세게 때리는 기술을 골라요.', m: { cnt: .62, hp: 1.3, gold: 1.15 }, sp: 'big' },
  div: { n: '깜짝 배당', c: '#1F7A50', t: '불장이 한 번 더 와요. 적은 조금 튼튼해요', h: '불장에 골드를 쓸어 담아요.', m: { hp: 1.12 }, sp: 'bull' },
  margin: { n: '마진콜', c: '#A4372B', t: '체력이 조금씩 새요. 적을 쓰러뜨리면 돌아와요', h: '쉬지 말고 싸워요. 가만히 있으면 져요.', m: { atk: 1.12 }, sp: 'leak' },
  halt: { n: '거래 정지', c: '#7A8798', t: '가끔 모두가 멈춰요. 나만 빼고요', h: '멈춘 3초에 몰아쳐요.', m: { hp: 1.16, dmg: 1.1 }, sp: 'halt' }
}, KEYS = Object.keys(ODD), FROM = 51;
/** 이변 수: 51부터 하나, 71부터 둘, 101부터 셋 */
export const oddN = s => s < FROM ? 0 : s < 71 ? 1 : s < 101 ? 2 : 3;
const OD = [];
export function oddsAt(s) { s |= 0; if (s < FROM) return []; for (let q = FROM + OD.length; q <= s; q++) { const n = oddN(q), prev = OD[q - FROM - 1] || [], o = []; for (let i = 0; o.length < n && i < 60; i++) { const k = KEYS[H(q * 97 + i * 13 + 5) % KEYS.length]; if (!o.includes(k) && (i > 30 || !prev.includes(k))) o.push(k); } OD.push(o); } return OD[s - FROM]; }
/** 이변의 배율을 모두 곱한 것 */
export function oddMods(s) { const m = {}; for (const k of oddsAt(s)) for (const q in ODD[k].m) m[q] = (m[q] ?? 1) * ODD[k].m[q]; return m; }
export const has = (s, sp) => oddsAt(s).some(k => ODD[k].sp === sp);

// ── 정복 훈장: 50단계를 깨면 다섯, 그 위는 단계마다 하나, 열 단계마다 셋 더. 단계에서 바로 셈하므로 따로 적지 않는다
export const medals = (stage, done50) => { const c = Math.max(0, (stage | 0) - FROM); return (stage >= FROM || done50 ? 5 : 0) + c + Math.floor(c / 10) * 3; };
export const TREE = {
  atk: { n: '황소의 뿔', t: '공격력', v: .03, max: 200 }, hp: { n: '여왕의 갑옷', t: '체력', v: .03, max: 200 }, boss: { n: '대장 사냥', t: '대장 피해', v: .03, max: 60 },
  pet: { n: '의리', t: '동료·펫 피해', v: .04, max: 60 }, gold: { n: '복리의 마법', t: '골드', v: .04, max: 60 }, ult: { n: '떡상 본능', t: '떡상 충전', v: .03, max: 20 }
};
/** 받은 훈장 수로 열리는 큰 힘. 찍지 않아도 저절로 켜진다 */
export const BIG = [[8, 'start', '떡상 절반을 채우고 출격'], [18, 'rev', '부활 한 번 더'], [32, 'deal', '대장 앞 거래의 효과 1.5배'], [50, 'bull', '불장이 한 번 더'], [75, 'calm', '이변의 나쁜 점이 절반으로']];
export const bigOn = (n, k) => n >= BIG.find(q => q[1] === k)[0];
const int = (v, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(0, n)) : 0; };
/** 저장된 배분을 바로잡는다. 받은 것보다 많이 찍혀 있으면 모두 돌려준다 */
export function fixTree(o, n) { const r = {}; let u = 0; for (const k in TREE) { const v = int(o && o[k], TREE[k].max); if (v) { r[k] = v; u += v; } } return u > n ? {} : r; }
export const used = o => Object.values(o || {}).reduce((a, b) => a + (b | 0), 0);
export function bonus(o) { const r = {}; for (const k in TREE) r[k] = (o && o[k] | 0) * TREE[k].v; return r; }
/** 알아서 찍기: 공격 둘에 체력 하나, 사이사이 대장·동료·골드 */
export function autoTree(n) { const P = 'atk hp atk boss hp pet atk gold hp atk boss ult'.split(' '), r = {}; for (let i = 0, g = 0; i < n && g < 9999; g++) { const k = P[g % P.length]; if ((r[k] | 0) < TREE[k].max) { r[k] = (r[k] | 0) + 1; i++; } } return r; }
/** 나쁜 점을 절반으로(큰 힘 calm) */
export const soften = m => { const r = {}; for (const k in m) { const bad = ['hp', 'spd', 'dmg'].includes(k) ? m[k] > 1 : ['joy', 'atk', 'me', 'rate'].includes(k) ? m[k] < 1 : false; r[k] = bad ? 1 + (m[k] - 1) / 2 : m[k]; } return r; };
