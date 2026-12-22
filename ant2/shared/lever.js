// shared/lever.js — 확정 4: 배수 레버 ×1~×10 (가방 n개 묶음 소비 · 도박 레버 유지)
// ×n 은 가방 n개(1가방 = 일반 소환 1회분 = 120G)를 한 묶음으로 소비한다.
// 결과 배수(일반 ×1 · 대박 ×3 · 잭팟 ×20 · 폭탄 ×0.5 · 파산 ×0)의 기대 지급량은 투입 가방 n개 × 1.25.
// 파산(×0)이어도 묶음 밖의 G·모의금은 잃지 않는다. 소환 카운터는 실제로 지급된 소환 횟수만큼만 오른다.
import * as MG from './merge3.js?v=p2-8';
import { SPIN_COST } from './slot.js?v=p2-8';

export const BAG_G = SPIN_COST;                 // 가방 1개 = 120 G = 일반 소환 1회분
// Lv별 해금: ×1(Lv.1) / ×2(Lv.5) / ×3(Lv.12) / ×5(Lv.20) / ×10(Lv.30) — 확률표는 GPT안(확정 4 원안 유지)
export const LEVERS = Object.freeze([
  { n: 1,  lv: 1,  name: '×1',  p: { normal: 86, big: 5,  jack: 1, bomb: 8,  bust: 0 } },
  { n: 2,  lv: 5,  name: '×2',  p: { normal: 78, big: 7,  jack: 1, bomb: 12, bust: 2 } },
  { n: 3,  lv: 12, name: '×3',  p: { normal: 70, big: 9,  jack: 1, bomb: 16, bust: 4 } },
  { n: 5,  lv: 20, name: '×5',  p: { normal: 62, big: 11, jack: 1, bomb: 20, bust: 6 } },
  { n: 10, lv: 30, name: '×10', p: { normal: 51, big: 14, jack: 1, bomb: 24, bust: 10 } },
]);
export const OUTCOMES = Object.freeze(['normal', 'big', 'jack', 'bomb', 'bust']);
export const MULT = Object.freeze({ normal: 1, big: 3, jack: 20, bomb: 0.5, bust: 0 });
export const OUTCOME_KR = Object.freeze({ normal: '일반 ×1', big: '대박 ×3', jack: '잭팟 ×20', bomb: '폭탄 ×0.5', bust: '파산 ×0' });
export const OUTCOME_MARK = Object.freeze({ normal: '', big: '대박!', jack: '잭팟!!', bomb: '폭탄!', bust: '파산…' });
export const EXPECT_MULT = 1.25;                // 기대 지급 배수(Σ p×mult = 1.25)
export const MAX_MULT = 20;                     // 잭팟 ×20
export const MAX_PULL_PER_ROLL = 100;           // merge3.summon 1회 상한 — 청크로 나눠 호출
export const MAX_COPIES_SAFE = 1295;            // merge3 저장 상한(36진수 2자리)

export const leverByN = n => LEVERS.find(l => l.n === Number(n)) || null;
export const leverUnlocked = (n, level) => { const L = leverByN(n); return !!L && (Number(level) || 1) >= L.lv; };
export const leverCost = n => BAG_G * Number(n);
export const expectedBags = n => Number(n) * EXPECT_MULT;
export const maxBags = n => Number(n) * MAX_MULT;
/** 표에서 계산한 한 판 기대 배수(검산용) */
export function meanMul(L) { return OUTCOMES.reduce((s, k) => s + L.p[k] * MULT[k], 0) / 100; }
/** 결과 배수 추첨: rng() 한 번 */
export function rollLever(n, rng = Math.random) {
  const L = leverByN(n); if (!L) throw new RangeError('lever: ' + n);
  const x = rng() * 100; let acc = 0;
  for (const k of OUTCOMES) { acc += L.p[k]; if (x < acc) return { lever: L.n, outcome: k, mult: MULT[k], bags: L.n * MULT[k] }; }
  return { lever: L.n, outcome: 'normal', mult: 1, bags: L.n };
}
/** 결과 가방을 소환 횟수와 골드 환급으로 나눈다 — 폭탄(×0.5)의 반 가방은 60G 환급 */
export function splitBags(bags) { const pulls = Math.floor(bags + 1e-9); return { pulls, refundG: Math.round((bags - pulls) * BAG_G) }; }
/**
 * 배수 레버 한 판: 결과 판정 → 지급된 소환 횟수만큼 일반 소환(확정 3 확률 곡선) 실행.
 * 골드 차감은 호출한 쪽에서: 소모 = leverCost(n) − refundG.
 */
export function pullLever(col, level, n, rng = Math.random) {
  const L = leverByN(n); if (!L) throw new RangeError('lever: ' + n);
  const roll = rollLever(n, rng);
  const { pulls, refundG } = splitBags(roll.bags);
  const got = []; let left = pulls;
  while (left > 0) {
    const k = Math.min(MAX_PULL_PER_ROLL, left);
    const r = MG.summon(col, level, rng, k);
    got.push(...r.pulls); left -= k;
  }
  return { ...roll, pulls, refundG, got, counter: col.c };
}
// ── 칭호(폭탄·파산 코믹 보상) ──
export function newLeverStat() { return { rolls: 0, normal: 0, big: 0, jack: 0, bomb: 0, bust: 0 }; }
export function leverTitle(st) {
  if (!st || !st.rolls) return '';
  const t = [];
  if (st.jack >= 1) t.push('잭팟 사냥꾼');
  if (st.bomb >= 3) t.push('폭탄 해체반');
  if (st.bust >= 3) t.push('빈털터리 개미');
  return t.join(' · ');
}
