// shared/reserve.js — 2단계 목표 예약 소환: 골드가 모일 때마다 자동 소환 큐 (순수 로직)
// 확정 5 2단계 ①(목표 예약 소환): 최초 10회 한도 → 이후 30회 · 목표 달성/횟수 소진 중 먼저 닿는 순간 정지 ·
// 부족하면 자동 충전 없이 기다림 · '합성 가능'이 이미 충족이면 0회 종료 · 목표는 'S 이상·미보유·합성 가능' 중 하나.
import * as MG from './merge3.js?v=p2-9';
import { SPIN_COST } from './slot.js?v=p2-9';

export const BAG_G = SPIN_COST;                        // 1회 소환 = 120G
export const LIMIT_FIRST = 10, LIMIT_LATER = 30;       // 최초 10회 한도, 이후 30회(50회 보류)
export const GOALS = Object.freeze([
  { key: 'S',     name: 'S 이상',   desc: 'S 등급 이상이 나오면 정지' },
  { key: 'NEW',   name: '미보유',   desc: '처음 보는 용병이 나오면 정지' },
  { key: 'MERGE', name: '합성 가능', desc: '여분 3기가 모여 합성 가능해지면 정지' },
]);
export const GRADES_PLUS = Object.freeze(['S', 'SS', 'SSS', 'LEGEND', 'MYTHIC']);
export const STATE_KR = Object.freeze({ idle: '대기', run: '진행 중', goal: '목표 달성', limit: '횟수 소진', stopped: '사용자 정지' });

export function newReserveState() { return { v: 1, state: 'idle', goal: 'S', limit: LIMIT_FIRST, used: 0, spent: 0, byGrade: {}, got: [], done: false, at: 0 }; }
/** 최초 예약은 10회 한도, 한 번 끝낸 뒤부터 30회 */
export const limitFor = rsv => (rsv && rsv.done ? LIMIT_LATER : LIMIT_FIRST);
/** 지금 여분 3기 합성이 가능한 등급이 하나라도 있는가 */
export function mergePossible(col) { return MG.BULK_GRADES.some(g => MG.mergePreview(col, g).times > 0); }
export const gradeAtLeastS = g => GRADES_PLUS.includes(g);
/** 이번 소환 결과로 목표를 달성했는가 */
export function goalMet(col, goal, pull) {
  if (goal === 'S') return !!pull && GRADES_PLUS.includes(pull.grade);
  if (goal === 'NEW') return !!pull && !!pull.isNew;
  if (goal === 'MERGE') return mergePossible(col);
  return false;
}
export function canStart(col, rsv, goal) {
  if (!GOALS.some(g => g.key === goal)) return { ok: false, reason: '목표 없음' };
  if (goal === 'MERGE' && mergePossible(col)) return { ok: false, reason: 'already', note: '이미 합성 가능한 상태예요 · 0회 종료' };
  return { ok: true };
}
export function startReserve(rsv, col, goal, limit = LIMIT_FIRST) {
  const c = canStart(col, rsv, goal);
  if (!c.ok) return c;
  const lim = !rsv.done ? LIMIT_FIRST : (Number(limit) === LIMIT_FIRST ? LIMIT_FIRST : LIMIT_LATER);
  Object.assign(rsv, { state: 'run', goal, limit: lim, used: 0, spent: 0, byGrade: {}, got: [], at: Date.now() });
  return { ok: true, rsv };
}
export function stopReserve(rsv) { if (rsv && rsv.state === 'run') { rsv.state = 'stopped'; rsv.done = true; return true; } return false; }
/** 결과 카드 닫기 → 대기 상태로(최초/이후 기록 done 은 유지) */
export function clearReserve(rsv) { if (!rsv) return; const d = !!rsv.done; Object.assign(rsv, newReserveState(), { done: d }); }
/**
 * 틱: 지금 있는 골드 안에서, 목표 달성 또는 예약 횟수 소진 중 먼저 닿는 순간까지 1회씩 소환.
 * 골드가 120G 미만이면 그냥 기다린다(자동 충전 없음). 실제 차감은 호출 쪽이 result.spent 로 한다.
 */
export function reserveTick(rsv, col, level, gold, rng = Math.random) {
  if (!rsv || rsv.state !== 'run') return { changed: false, pulls: [], spent: 0 };
  let g = Number(gold) || 0, spent = 0; const pulls = [];
  while (rsv.state === 'run' && rsv.used < rsv.limit && g >= BAG_G) {
    g -= BAG_G; spent += BAG_G; rsv.spent += BAG_G; rsv.used += 1;
    const r = MG.summon(col, level, rng, 1); const p = r.pulls[0]; pulls.push(p);
    rsv.byGrade[p.grade] = (rsv.byGrade[p.grade] || 0) + 1;
    if (gradeAtLeastS(p.grade) || p.isNew) rsv.got.push({ ticker: p.ticker, grade: p.grade, isNew: !!p.isNew });
    if (rsv.got.length > 12) rsv.got = rsv.got.slice(-12);   // 클라우드 저장 크기 보호
    if (goalMet(col, rsv.goal, p)) { rsv.state = 'goal'; break; }
  }
  if (rsv.state === 'run' && rsv.used >= rsv.limit) rsv.state = 'limit';
  if (rsv.state !== 'run') rsv.done = true;
  return { changed: pulls.length > 0 || rsv.state !== 'run', pulls, spent };
}
