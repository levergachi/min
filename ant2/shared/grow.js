// 자라는 재미: 쉬는 상자 · 재탕 · 레벨 카드 · 전직 갈림길 · 연승. 순수 규칙만 둔다(난수는 0~1 을 돌려주는 rnd 로 받는다)
// 저장: rush.bx = 마지막으로 상자를 연 때(ms) · rush.tl = { n: 고른 장수, p: { 능력: 점수 }, o: 지금 보여 준 세 장 } · rush.jp = [첫 갈림길, 둘째 갈림길] · rush.wn = 연승
import { L as LG0, depth, tOf } from './curve.js?v=m2-28';
import { roads, roadOpen, roadStats, ROADS } from './jobs.js?v=m2-28';
const int = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
/** 확률표에서 하나. 화면에 적는 확률과 실제 추첨이 같은 표를 쓴다 */
export const roll = (T, r) => { let a = r * T.reduce((s, q) => s + q[1], 0); for (const q of T) { a -= q[1]; if (a < 0) return q[0]; } return T[0][0]; };
export const odds = (T, f) => T.map(q => f(q[0]) + ' ' + q[1] + '%').join(' · ');

// ── 쉬는 상자: 1·3·6시간마다 커진다. 열면 처음부터 다시 센다. unit = 그 단계의 골드 단위
export const BOX = [
  { h: 1, n: '나무 상자', c: '#B5813F', gold: 90, sugar: 50, en: 2 },
  { h: 3, n: '은 상자', c: '#A9B6C8', gold: 330, sugar: 170, en: 4, stone: 8, gear: 1 },
  { h: 6, n: '황금 상자', c: '#F4C553', gold: 780, sugar: 380, en: 6, stone: 20, gear: 2, cube: 2, ch: 1, rvc: 1 }
];
export const LUCK = [[1, 60], [2, 28], [3, 10], [10, 2]];
export const boxH = (t, now) => t > 0 && now > t ? (now - t) / 36e5 : 0;
/** 지금 열 수 있는 상자(없으면 -1)와 다음 상자까지 남은 분 */
export function boxNow(t, now) { const h = boxH(t, now); let i = -1; BOX.forEach((b, k) => { if (h >= b.h) i = k; }); const nx = BOX[i + 1]; return { i, h, left: nx ? Math.max(1, Math.ceil((nx.h - h) * 60)) : 0, p: Math.min(1, h / BOX[2].h) }; }
export function boxGift(i, unit, stage, rnd) { const b = BOX[i], m = roll(LUCK, rnd()), o = { gold: Math.round(b.gold * unit) * m, sugar: b.sugar * m, en: b.en }; for (const k of ['stone', 'gear', 'cube', 'ch', 'rvc']) if (b[k]) o[k] = b[k]; if (o.stone) o.stone += Math.floor(LG(stage) / 3); return { m, o }; }

// ── 재탕: 이미 깬 단계를 싸우지 않고 한 번에. 한 번마다 따로 대박을 뽑는다
export const SWEEP = { en: 2, xp: 12 }, JACK = [[1, 82], [2, 13], [5, 4.5], [20, .5]], JN = { 1: '보통', 2: '대박', 5: '초대박', 20: '전설 대박' };
export const sweepTop = stage => stage - 1;
/** 한 번의 바탕 보상(대박 배수를 곱하기 전). gold 는 골드 단위의 배수 */
export const sweepBase = stage => ({ gold: 190, sugar: 60, stone: 2 + Math.floor(LG(stage) / 4) });
export function sweep(stage, n, rnd) { const b = sweepBase(stage), R = [], o = { gold: 0, sugar: 0, stone: 0 }; for (let i = 0; i < n; i++) { const m = roll(JACK, rnd()); R.push(m); for (const k in o) o[k] += b[k] * m; } return { R, o, top: Math.max(...R) }; }

// ── 레벨 카드: 레벨이 오를 때마다 세 장 중 하나를 골라 영원히 세진다
export const TAL = {
  atk: ['매수 근육', '공격력', .02], hp: ['존버 체력', '체력', .03], rate: ['빠른 손', '공격속도', .01], crit: ['급소 보는 눈', '치명타 확률', .006], critd: ['한 방 본능', '치명타 피해', .04],
  boss: ['대장 사냥', '보스 피해', .04], pet: ['함께 가자', '동료·펫 피해', .04], gold: ['복리의 마법', '골드', .05], xp: ['차트 공부', '전투 경험치', .03], cd: ['짧은 숨', '기술 대기 감소', .007],
  arm: ['두꺼운 껍질', '받는 피해 감소', .005], regen: ['낮잠의 힘', '체력 재생', .001], ult: ['떡상 체질', '떡상 충전', .04], spd: ['가벼운 발', '이동속도', .008]
};
export const TG = [['일반', 1, '#5B6B86'], ['희귀', 2, '#3C79C4'], ['전설', 4, '#C98A12']], TODD = [[0, 70], [1, 24], [2, 6]], TMAX = 60, REROLL = 40;
export const freshTal = () => ({ n: 0, p: {}, o: [] });
export const talLeft = (tl, level) => Math.max(0, level - 1 - tl.n);
export function talDeal(rnd) { const K = Object.keys(TAL), o = []; while (o.length < 3) { const k = K[Math.min(K.length - 1, Math.floor(rnd() * K.length))]; if (!o.some(q => q[0] === k)) o.push([k, roll(TODD, rnd())]); } return o; }
/** 레벨마다 함께 받는 것. 다섯·열 레벨마다 크게. gold 는 골드 단위의 배수 */
export const lvGift = lv => lv % 10 ? lv % 5 ? { sugar: 1000, gold: 300, en: 2 } : { sugar: 1500, gold: 600, en: 6, cube: 2, ch: 1 } : { sugar: 3000, gold: 1200, en: 10, cube: 4, ch: 3 };
/** 한 장 고르기. 고른 카드와 함께 받는 선물(몇 레벨 몫인지 lv) */
export function talPick(tl, i, level) { const q = tl.o[i]; if (!q || talLeft(tl, level) < 1) return null; tl.p[q[0]] = int((tl.p[q[0]] | 0) + TG[q[1]][1], 0, TMAX); tl.n++; tl.o = []; return { k: q[0], g: q[1], lv: tl.n + 1, gift: lvGift(tl.n + 1) }; }
export const talStats = tl => { const m = {}; for (const k in tl?.p || {}) if (TAL[k]) m[k] = TAL[k][2] * tl.p[k]; return m; };
export const pct = v => '+' + String(Math.round(v * 1000) / 10) + '%';

// ── 전직 갈림길: 10단계에 고유 기술의 모양이, 20단계에 몸의 성격이 갈라진다. 35단계에는 두 길을 모두 걷는다
export const FORK = [8, 13], MASTER = 18, FORK_COST = 100;
export const PATHS = {
  value: [[['회오리 참격', '앞만 베던 칼이 온 사방을 베요', 'spin'], ['방패 참격', '벨 때마다 막아 주는 방패가 생겨요', 'ward']], [['대장 킬러', '보스 피해 +25%, 공격력 +8%', { boss: .25, atk: .08 }], ['강철 존버', '체력 +25%, 받는 피해 -4%', { hp: .25, arm: .04 }]]],
  chart: [[['캔들 폭풍', '캔들이 세 개 더 떨어져요', 'storm'], ['거대 캔들', '가장 센 적에게 커다란 캔들이 떨어져요', 'giant']], [['불장 마법', '공격력 +12%, 처치 폭발 +6%', { atk: .12, blast: .06 }], ['주문 연사', '기술 대기 -9%, 공격속도 +6%', { cd: .09, rate: .06 }]]],
  scalp: [[['사방 난사', '모든 방향으로 화살을 뿌려요', 'fan'], ['한 방 저격', '굵은 화살 하나가 줄지어 뚫어요', 'snipe']], [['급소 달인', '치명타 확률 +6%, 치명타 피해 +25%', { crit: .06, critd: .25 }], ['그림자 발', '회피 +6%, 공격속도 +8%', { dodge: .06, rate: .08 }]]],
  divi: [[['축복 폭발', '축복이 넓게 터져 적을 밀어내요', 'nova'], ['복리 배당', '구슬이 두 배로 나오고 더 회복해요', 'comp']], [['부자 개미', '골드 +30%, 공격력 +6%', { gold: .3, atk: .06 }], ['든든한 친구', '동료·펫 피해 +30%, 체력 +10%', { pet: .3, hp: .1 }]]],
  lever: [[['양방향 풀매수', '앞뒤로 동시에 쏴요', 'twin'], ['청산 폭발', '맞은 자리에서 크게 터져요', 'burst']], [['세 배의 힘', '공격력 +18%, 대신 더 아파요 (+3%)', { atk: .18, arm: -.03 }], ['손절 원칙', '받는 피해 -6%, 체력 +12%', { arm: .06, hp: .12 }]]]
};
/** 지금 고를 수 있는 갈림길 번호(없으면 -1) */
export const forkOpen = (job, jp, stage) => job ? FORK.findIndex((s, i) => stage >= s && !(jp?.[i] > 0)) : -1;
/** 고유 기술에 붙는 성질. 35단계부터는 두 가지 모두 */
export const traits = (job, jp, stage) => { const P = PATHS[job]; if (!P || !(jp?.[0] > 0)) return []; return stage >= MASTER ? P[0].map(q => q[2]) : [P[0][jp[0] - 1][2]]; };
export function pathStats(job, jp, stage) { const P = PATHS[job], m = roadStats(job, jp, stage); if (!P || !(jp?.[1] > 0)) return m; for (const k in P[1][jp[1] - 1][2]) m[k] = (m[k] || 0) + P[1][jp[1] - 1][2][k]; if (stage >= MASTER) { const q = P[1][2 - jp[1]][2]; for (const k in q) m[k] = (m[k] || 0) + q[k] * .5; } return m; }

// ── 연승: 이어서 이길수록 골드가 는다. 지면 절반만 남는다
export const WIN_STEP = .06, WIN_MAX = 5;
export const winMul = w => 1 + Math.min(WIN_MAX, Math.max(0, w | 0)) * WIN_STEP;

/** 저장값 보정 */
export function fix(f) {
  f.bx = Number(f.bx) > 0 ? Math.floor(Number(f.bx)) : 0; f.wn = int(f.wn, 0, 9999); const t = f.tl && typeof f.tl === 'object' ? f.tl : freshTal();
  f.tl = { n: int(t.n, 0, 999), p: Object.fromEntries(Object.entries(t.p && typeof t.p === 'object' ? t.p : {}).filter(q => TAL[q[0]] && q[1] > 0).map(q => [q[0], int(q[1], 0, TMAX)])), o: Array.isArray(t.o) && t.o.length === 3 && t.o.every(q => Array.isArray(q) && TAL[q[0]] && TG[q[1]]) ? t.o.map(q => [q[0], q[1]]) : [] };
  f.jp = Array.from({ length: 2 + ROADS }, (_, i) => f.job ? int(f.jp?.[i], 0, 2) : 0); return f;
}

// ── 뽑기 값과 새 친구 우대. 각설탕은 게임 안에서만 얻는다
export const PULL1 = 60, PULL10 = 500, NEWP = .35, OWNP = .15;
/** 등급을 정한 뒤 누구를 고를까. L 은 그 등급 전체, has 는 만났는지. sure 면(10회째까지 새 친구가 없을 때) 남아 있는 새 친구 가운데에서 */
export function pickOne(L, has, rnd, sure) { const one = A => A[Math.min(A.length - 1, Math.floor(rnd() * A.length))], x = rnd(), neu = sure || x < NEWP ? L.filter(i => !has(i)) : [], own = !sure && x >= NEWP && x < NEWP + OWNP ? L.filter(has) : []; return one(neu.length ? neu : own.length ? own : L); }
const LG = t => LG0(depth(t));
/** 높은 단계일수록 전투·재탕·상자·던전 골드를 더 준다(s 는 깊이). 7단계쯤까지 그대로, 20단계쯤(깊이 55)부터 3.6배.
 *  2027-01-02: 30단계에서 한 판 벌어도 훈련 한 번을 못 하던 병목을 푼다(그전에는 가장 많아야 1.2배) */
export const goldUp = s => 1 + 2.6 * Math.min(1, Math.max(0, Math.log(s / 9) / Math.log(55 / 9)));

// ── 계정 레벨: 100까지. 다음 레벨에 드는 경험치는 한 레벨마다 10씩 늘어난다
export const LV_MAX = 100, XP_DAY = 3600, xpNeed = l => 40 + 10 * (l - 1);
export function addXp(acc, n, dayKey) { if (acc.level >= LV_MAX) return 0; const d = acc.day.key === dayKey ? acc.day : acc.day = { key: dayKey, xp: 0, issued: 0 }, got = Math.max(0, Math.min(n, XP_DAY - d.xp)); d.xp += got; acc.xp += got; let up = 0; while (acc.level < LV_MAX && acc.xp >= xpNeed(acc.level)) { acc.xp -= xpNeed(acc.level); acc.level++; up++; } if (acc.level >= LV_MAX) acc.xp = 0; return up; }
const TITLE = [[100, '전설의 개미'], [85, '시장의 지배자'], [70, '월가의 큰손'], [60, '버핏의 이웃']];
export const lvTitle = (l, old) => { const t = TITLE.find(q => l >= q[0]); return t ? t[1] : old(l); };
