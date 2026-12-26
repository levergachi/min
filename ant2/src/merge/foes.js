// 러시의 흐름과 적의 공격. 숫자와 고르는 법만 둔다(그림·판정은 rush.js).
// 생각: 한두 마리와 조용히 시작 → 공격을 하나씩 배우고 → 점점 빨라져 난장판. 모든 공격은 먼저 보여 주고(예고) 나서 나간다.
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, u) => a + (b - a) * u;
/** 한 단계 길이(초, 보통 빠르기). 중간 미션 시간은 따로 더해진다 */
export const LEN = s => s < 6 ? [95, 125, 155, 185, 210][s - 1] : s < 10 ? 250 : s < 13 ? 270 : s < 20 ? 300 : 320;
/** 초보 구간의 정도. 1단계 1 → 13단계 0. 처음에는 약한 적이 떼로 나와 시원하게 쓸어 담고, 갈수록 예전의 묵직한 싸움이 된다 */
export const ROOKIE = 13, early = s => cl((ROOKIE - s) / (ROOKIE - 1), 0, 1);
export const eHp = s => mix(1, .55, early(s)), eDmg = s => mix(1, .5, early(s)), crowdK = s => mix(1, .62, early(s));
/** 예전 식이 쓰던 길이. 적이 세지는 정도는 이 시간으로 바꿔 계산해서 판이 길어져도 끝의 세기가 같다 */
export const OLD = s => s === 1 ? 40 : s < 3 ? 50 : s < 6 ? 62 : s < 10 ? 76 : 90;
/** 화면에 두는 적 수. u 는 판의 진행(0~1). 초보 구간은 열 마리 넘게 시작해 금세 불어난다 */
export const crowdAt = (u, top, s) => { const e = early(s), lo = Math.round(mix(3, 14, e)), k = cl((u - mix(.06, .01, e)) / .94, 0, 1); return u < mix(.05, 0, e) ? lo - 1 : lo + (top - lo) * k ** mix(1.95, .8, e); };
export const waveGap = (u, s) => mix(3.4, 1.35, cl(u * 1.15, 0, 1)) * mix(1, .5, early(s)), trickle = (u, s) => mix(u < .3 ? 9 : mix(1.3, .09, ((u - .3) / .7) ** .7), mix(.5, .09, u), early(s) ** .5);
/** 처음의 몇 마리는 한 방에 쓰러지지 않는다(천천히 맞붙는 느낌) */
export const duelHp = (u, s) => 1 + 3.4 * (1 - u) ** 4 * (1 - early(s)), foeSpd = u => mix(.66, 1.32, u), tempo = u => mix(.84, 1.16, u);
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
export function bossList(at, i, act, s) { const L = act === 0 ? at.slice(0, 2) : at.slice(); if (act >= 1 && s >= 3) L.push(EXTRA[i % 5]); if (act === 2 && s >= 6) L.push(EXTRA[(i + 2) % 5]); return L; }
export const bossGap = (act, mid, late) => (act === 0 ? 1.7 : act === 1 ? 1.35 : 1.05) * (mid ? 1.15 : 1) * (late ? .75 : 1);
export const BOSS_HP = s => s === 1 ? 1.2 : s < 4 ? 1.5 : 1.9;

// ── 보상. 판이 예전보다 두세 배 길어진 만큼 한 판의 보상도 두 배로 본다(1·2단계는 그대로)
export const LOOT = s => s < 3 ? 1 : s === 3 ? 1.5 : 2;
/** 싸우면서 줍는 골드. 길어진 판에서는 적도 더 많이 잡으므로 이 값으로 한 판이 예전의 약 두 배가 된다(모의 진행으로 맞춤) */
export const PICK = s => mix(1.2, .55, early(s));
