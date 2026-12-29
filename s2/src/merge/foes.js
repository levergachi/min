// 러시의 흐름과 적의 공격. 숫자와 고르는 법만 둔다(그림·판정은 rush.js).
// 생각: 한두 마리와 조용히 시작 → 공격을 하나씩 배우고 → 점점 빨라져 난장판. 모든 공격은 먼저 보여 주고(예고) 나서 나간다.
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
/** 한 단계 길이(초, 보통 빠르기). 중간 미션 시간은 따로 더해진다 */
export const LEN = s => s < 6 ? [70, 80, 92, 104, 114][s - 1] : s < 10 ? 122 : s < 13 ? 130 : 136;
/** 초보 구간의 정도. 1단계 1 → 13단계 0. 처음에는 약한 적이 떼로 나와 시원하게 쓸어 담고, 갈수록 예전의 묵직한 싸움이 된다 */
export const ROOKIE = 13, early = s => cl((ROOKIE - s) / (ROOKIE - 1), 0, 1);
export const eHp = s => mix(1, .55, early(s)), eDmg = s => mix(1, .5, early(s)), crowdK = s => mix(1, .62, early(s));
/** 예전 식이 쓰던 길이. 적이 세지는 정도는 이 시간으로 바꿔 계산해서 판이 길어져도 끝의 세기가 같다 */
export const OLD = s => s === 1 ? 40 : s < 3 ? 50 : s < 6 ? 62 : s < 10 ? 76 : 90;
/** 화면에 두는 적 수. u 는 판의 진행(0~1). 초보 구간은 열 마리 넘게 시작해 금세 불어난다 */
export const crowdAt = (u, top, s) => { const e = early(s), lo = Math.round(mix(3, 8, e)), k = cl((u - mix(.06, .02, e)) / .94, 0, 1); return u < mix(.05, .02, e) ? lo - 1 : lo + (top - lo) * k ** mix(2.1, 1.35, e); };
/** 난장판: 판의 끝으로 갈수록, 그리고 높은 단계일수록 적이 훨씬 많아진다(1배 → 끝에서 1.3~1.8배). 늘어난 만큼 한 마리는 약하고 골드도 나눠 떨어뜨려 벌이와 난이도는 그대로다 */
export const rage = (u, s) => 1 + (.3 + .5 * cl(s / 60, 0, 1)) * cl((u - .5) / .42, 0, 1) ** 1.4, rageHp = (u, s) => rage(u, s) ** 1.1;
export const waveGap = (u, s) => mix(3.8, 1.1, cl(u * 1.1, 0, 1)) * mix(1, .65, early(s)), trickle = (u, s) => mix(u < .3 ? 9 : mix(1.3, .09, ((u - .3) / .7) ** .7), mix(.5, .09, u), early(s) ** .5);
/** 처음의 몇 마리는 한 방에 쓰러지지 않는다(천천히 맞붙는 느낌) */
export const duelHp = (u, s) => 1 + 3.4 * (1 - u) ** 4 * (1 - early(s)), foeSpd = u => mix(.66, 1.32, u), tempo = u => mix(.8, 1.2, u);
/** 한 판에 고르는 기술 수. 초보 구간은 자주 골라 빨리 세지고, 13단계부터는 예전과 같다 */
export const picks = s => s < 6 ? [8, 10, 12, 14, 15][s - 1] : s < 13 ? 17 : s < 18 ? 16 : 17;
export const pickGap = (s, n) => n === 0 ? s < ROOKIE ? 4.5 : 8 : (LEN(s) - 8) / picks(s) * (n < 3 ? .8 : 1.04);
export const zoomAt = (u, big, crowd) => cl(.8 - u * (.12 + .08 * big) - crowd * (.12 + .08 * big), .58 - .15 * big, .8);

/** from 처음 배우는 단계 · tele 예고 시간(초) · say 처음 만났을 때 한 줄 */
export const ATK = {
  dot:   { from: 1,  w: 5, tele: .7,  n: '느린 총알', say: '빨간 총알이 와요. 옆으로 비켜요' },
  lob:   { from: 2,  w: 4, tele: .35, n: '바닥 폭발', say: '빨간 동그라미 밖으로 나가요' },
  dash:  { from: 3,  w: 3, tele: .85, n: '돌진',     say: '화살표 길에서 비켜요' },
  fan:   { from: 4,  w: 3, tele: .75, n: '부채 총알', say: '총알 사이 빈틈으로 빠져나가요' },
  laser: { from: 5,  w: 3, tele: 1.1, n: '레이저',   say: '빨간 줄이 굵어지기 전에 벗어나요' },
  ring:  { from: 7,  w: 2, tele: .85, n: '둥근 총알', say: '멀리 떨어지면 틈이 넓어져요' },
  cross: { from: 9,  w: 2, tele: 1.2, n: '십자 레이저', say: '줄과 줄 사이가 안전해요' },
  seek:  { from: 12, w: 2, tele: .8,  n: '따라오는 총알', say: '한 바퀴 크게 돌면 떨쳐 내요' },
  rain:  { from: 15, w: 2, tele: .5,  n: '연속 폭발', say: '한쪽으로 계속 움직여요' },
  wall:  { from: 20, w: 1, tele: 1,   n: '총알 벽',   say: '벽의 빈 곳을 찾아 지나가요' }
};
export const known = s => Object.keys(ATK).filter(k => ATK[k].from <= s), freshAt = s => Object.keys(ATK).find(k => ATK[k].from === s) || '';
/** 다음 공격까지 시간. 대장이 있으면 졸개는 거의 쏘지 않는다 */
export const atkGap = (u, s, boss) => mix(s === 1 ? 4.4 : s === 2 ? 3.8 : 3.2, s < 4 ? 1.7 : mix(1.35, .8, cl(s / 40, 0, 1)), cl(u * 1.05, 0, 1)) * (boss ? 2.6 : 1);
export const atkMax = (u, s) => 1 + Math.floor(u * Math.min(5, 1.5 + s * .18)), bulMax = u => Math.round(mix(14, 64, u)), bulSpd = (u, s) => mix(86, 128, u) + Math.min(26, s * .7);
/** 무엇으로 공격할지. 판 앞쪽에는 쉬운 것만, 새로 배우는 공격은 일찍 한 번 꼭 보여 준다 */
export function choose(s, u, shown, rng = Math.random) {
  const f = freshAt(s); if (f && !shown[f] && u > .07) return f; let L = known(s).filter(k => k !== f || shown[f]); if (u < .22) L = L.slice(0, 3); if (u < .5) L = L.filter(k => k !== 'wall' && k !== 'rain' && k !== 'cross'); if (!L.length) L = ['dot'];
  let r = rng() * L.reduce((a, k) => a + ATK[k].w, 0); for (const k of L) if ((r -= ATK[k].w) <= 0) return k; return L[0];
}

// ── 대장. 체력에 따라 세 마당으로 나뉘고, 마당이 바뀔 때마다 새 공격이 하나씩 붙는다
const EXTRA = ['sweep', 'rings', 'wall', 'rain', 'cross'];
export const TELE = { slam: .15, zone: .15, charge: .2, minion: .5, blink: .35, pull: .35, spiral: .6, radial: .65, breath: .7, rings: .75, sweep: .3, wall: .25, rain: .3, cross: .3 };
export const acts = hp => hp > .62 ? 0 : hp > .3 ? 1 : 2;
/** 보스마다 하나씩 있는 필살기. 둘째 마당부터(2단계 이상) 섞여 나오고, 쓰기 전에 이름을 외친다. k 움직임 · n 이름 · say 피하는 법 */
export const SIGN = [
  { k: 'quake', n: '실적 쇼크파', say: '갈라지는 길 옆으로 비켜요' }, { k: 'march', n: '금리 인상 기둥', say: '줄마다 빈 곳이 하나 있어요' }, { k: 'meteor', n: '물가 폭등 유성우', say: '동그라미 밖으로 계속 움직여요' }, { k: 'cage', n: '거래 정지 감옥', say: '좁혀 오는 고리의 틈으로 나가요' },
  { k: 'flower', n: '환율 소용돌이', say: '날개 사이로 같이 돌아요' }, { k: 'gyre', n: '검은 월요일', say: '총알이 모이기 전에 옆으로 빠져요' }, { k: 'volley', n: '대량 매도 주문', say: '세 줄 모두 틈이 있어요' }, { k: 'tri', n: '공매도 삼연격', say: '돌진 화살표 옆으로 세 번 피해요' },
  { k: 'spin', n: '자동 매도 광선', say: '광선보다 앞서 돌아요' }, { k: 'stomp', n: '리밸런싱 지진', say: '고리와 고리 사이가 안전해요' }, { k: 'coins', n: '동전 폭격', say: '그림자가 진 곳을 벗어나요' }, { k: 'strike', n: '번개 매매', say: '한 방향으로 쭉 움직여요' },
  { k: 'clone', n: '시간외 분신술', say: '나타난 곳에서 멀어져요' }, { k: 'claw', n: '반대매매 발톱', say: '세 줄기 사이로 들어가요' },
  { k: 'bomb', n: '관세 폭탄 투하', say: '큰 동그라미 사이로 빠져나가요' }, { k: 'volley', n: '깡통 화살비', say: '줄마다 있는 틈을 찾아요' }, { k: 'quake', n: '부채 눈사태', say: '갈라지는 길 옆으로 비켜요' }, { k: 'tri', n: '밈 돌격', say: '세 번 달려와요. 화살표 옆으로 피해요' }, { k: 'claw', n: '대공황의 낫', say: '세 줄기 사이로 들어가요' }, { k: 'tide', n: '유동성 밀물', say: '밀려오는 물결마다 틈이 하나 있어요' }];
Object.assign(TELE, { quake: .7, march: .5, meteor: .5, cage: .8, flower: .8, gyre: .8, volley: .5, tri: .3, spin: .5, stomp: .6, coins: .5, strike: .4, clone: .4, claw: .5, bomb: .5, tide: .5, zig: .5, weave: .6, boomer: .6, grid: .3, hoop: .6, snake: .5, bounce: .7, split: .6 });
/** 기업 대장만 쓰는 필살기 꼴(위 표에는 넣지 않는다. 옛 대장의 차례가 바뀐다) */
export const SIGN2 = ['zig', 'weave', 'boomer', 'grid', 'hoop', 'snake', 'bounce', 'split'];
export function bossList(at, i, act, s, sg) { const L = act === 0 ? at.slice(0, 2) : at.slice(); if (act >= 1 && s >= 2) L.unshift((sg || SIGN[(i - 1) % SIGN.length]).k); if (act >= 1 && s >= 3) L.push(EXTRA[i % 5]); if (act === 2 && s >= 6) L.push(EXTRA[(i + 2) % 5]); return L; }
/** 도시 작전의 대장: 작은 공격 둘 → 필살기 → (지침). 칸이 깨질 때마다 하나씩 는다. 차례가 정해져 있어 외울 수 있다 */
export function cityList(at, i, act, s, sg) { const a = at[0], b = at[1] || at[0], x = EXTRA[i % 5], y = EXTRA[(i + 2) % 5]; return s < 2 ? act ? [a, b, sg.k] : [a, sg.k] : act === 0 ? [a, b, sg.k] : act === 1 ? [a, x, sg.k] : s < 12 ? [b, x, sg.k] : [a, x, y, sg.k]; }
export const bossGap = (act, mid, late) => (act === 0 ? 1.7 : act === 1 ? 1.35 : 1.05) * (mid ? 1.15 : 1) * (late ? .75 : 1);
export const BOSS_HP = s => s === 1 ? 1.2 : s < 4 ? 1.5 : 1.9;

// ── 보상. 판이 예전보다 두세 배 길어진 만큼 한 판의 보상도 두 배로 본다(1·2단계는 그대로)
export const LOOT = s => s < 3 ? 1 : s === 3 ? 1.5 : 2;
/** 싸우면서 줍는 골드. 길어진 판에서는 적도 더 많이 잡으므로 이 값으로 한 판이 예전의 약 두 배가 된다(모의 진행으로 맞춤) */
export const PICK = s => mix(1.2, .55, early(s));

/** 최종 대장을 쓰러뜨려야 하는 시간(초). 넘기면 진다 */
export const LIMIT = s => s < 4 ? 75 : 60;
