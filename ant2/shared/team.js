// 내 팀: 유형(공격·방어·회복·골드)과 한 번에 맞추기. 화면을 모르는 순수 함수만 둔다(시험: tests/team.test.mjs)
import { bestTeam } from './skills.js?v=m2-30';

/** 유형: 이름, 색, 하는 일 */
export const TYPE = {
  atk: { n: '공격', c: '#D2483A', t: '적을 빨리 쓰러뜨려요' }, def: { n: '방어', c: '#3C79C4', t: '덜 아프게 막아 줘요' }, heal: { n: '회복', c: '#2F8F5B', t: '체력을 채워 줘요' }, gold: { n: '골드', c: '#B77B00', t: '골드를 더 벌어 줘요' }
}, TYPES = Object.keys(TYPE);
/** 한 번에 맞추기. need = 동료에서 꼭 넣을 유형과 수 */
export const PLAN = {
  bal: { n: '골고루', t: '추천', need: { def: 1, heal: 1 }, gear: '', c: '#7A5230' }, atk: { n: '공격형', t: '빨리 잡기', need: {}, gear: 'atk', c: TYPE.atk.c }, def: { n: '방어형', t: '덜 아프기', need: { def: 3 }, gear: 'def', c: TYPE.def.c }, heal: { n: '회복형', t: '든든하게', need: { heal: 3 }, gear: 'heal', c: TYPE.heal.c }
}, PLANS = Object.keys(PLAN);
const GUARD = ['shield', 'umbrella', 'ice', 'disc', 'safe'], GEART = { hp: 'def', arm: 'def', dodge: 'def', spd: 'def', regen: 'heal', gold: 'gold', xp: 'gold', mag: 'gold' }, PETT = { guard: 'def', ice: 'def', heal: 'heal', coin: 'gold' };
/** 종목 친구의 유형: 든 물건(pr)과 싸우는 방법(role)으로 정한다 */
export const antType = (pr, role) => GUARD.includes(pr) ? 'def' : role === 'heal' ? 'heal' : role === 'coin' ? 'gold' : 'atk';
export const gearType = e => GEART[e] || 'atk', petType = k => PETT[k] || 'atk';
/** 방어형 동료 한 명이 줄여 주는 피해(등급 0~6, 별 0~4) */
export const guardOf = (g, star) => .012 + .004 * g + .002 * star;

/** 동료 고르기. L = [{id,ty,v,...}] v 는 세기. 유형 자리를 먼저 채우고 나머지는 가장 센 조합으로 */
export function pickAnts(L, n, plan) {
  const T = []; for (const [ty, k] of Object.entries(PLAN[plan].need)) for (const q of L.filter(q => q.ty === ty && !T.includes(q)).sort((a, b) => b.v - a.v).slice(0, k)) if (T.length < n) T.push(q);
  const w = q => q.v * (plan === 'atk' && q.ty === 'atk' ? 1.15 : 1); return bestTeam(L, n, w, T);
}
/** 펫 고르기: 유형에 맞는 하나를 먼저, 나머지는 센 순서 */
export function pickPets(L, plan, n = 3) {
  const S = L.slice().sort((a, b) => b.v - a.v), ty = plan === 'bal' ? ['heal', 'def'] : plan === 'atk' ? [] : [plan], one = S.find(q => ty.includes(q.ty)); return [...(one ? [one] : []), ...S.filter(q => q !== one)].slice(0, n).sort((a, b) => b.v - a.v);
}
/** 장비 고르기: 칸마다 가장 좋은 것. 유형이 맞으면 조금 더 쳐 준다. L = [{id,s,v,ty}] */
export function pickGear(L, slots, plan) { const g = PLAN[plan].gear, w = q => q.v * (g && q.ty === g ? 1.3 : 1); return Array.from({ length: slots }, (_, s) => L.filter(q => q.s === s).reduce((b, q) => !b || w(q) > w(b) ? q : b, null)?.id || 0); }

/** 세 막대. need = 이 단계가 바라는 공격·체력. 1 이면 딱 맞는다 */
export const LV = [[.45, '많이 부족'], [.75, '부족'], [1, '조금 부족'], [1.6, '넉넉'], [Infinity, '아주 넉넉']], word = r => (LV.find(q => r < q[0]) || LV.at(-1))[1];
export const HW = [[.15, '거의 없음'], [.6, '조금'], [1.5, '든든'], [Infinity, '아주 든든']], hword = r => (HW.find(q => r < q[0]) || HW.at(-1))[1];
export function bars(o, h, r, needO, needH) { const a = o / needO, b = h / needH; return [{ k: 'atk', n: '공격', r: a, w: word(a), p: Math.min(100, a / 1.6 * 100) }, { k: 'def', n: '버티기', r: b, w: word(b), p: Math.min(100, b / 1.6 * 100) }, { k: 'heal', n: '회복', r, w: hword(r), p: Math.min(100, r / 2 * 100) }]; }
/** 무대 위 자리(%): 0 은 대표, 그다음 동료 다섯, 펫 셋 */
export const SPOT = [[50, 32], [26, 24], [74, 24], [11, 52], [89, 52], [29, 62]], PSPOT = [[70, 64], [50, 78], [68, 88]];
