// shared/squad.js — 200종 용병 전투 편성 (공격·탱커·골드·지원) · 원탭 자동 최적 편성 · 전투 보정 (순수)
// 보유 용병(col.own) 중 슬롯마다 1기씩 출전한다. 출전 목록은 col.out 에 기록되어 확정 3 보호 집합('출전')에 들어간다.
// 역할군 매핑: 딜러·돌진 → 공격 / 탱커·브루저 → 탱커 / 서포터·버퍼 → 골드 / 힐러·디버퍼 → 지원.
import { copiesOf, transcendTier } from './merge3.js?v=p2-8';

export const GRADE_POWER = Object.freeze({ F: 1, E: 2, D: 3, C: 4, B: 5, A: 6, S: 7, SS: 8, SSS: 9, LEGEND: 10, MYTHIC: 11 });
export const SLOTS = Object.freeze(['atk', 'tank', 'gold', 'sup']);
export const SLOT_INFO = Object.freeze({
  atk:  { key: 'atk',  name: '공격', classes: ['딜러', '돌진'], desc: '피해 +3% × 전투력' },
  tank: { key: 'tank', name: '탱커', classes: ['탱커', '브루저'], desc: '누수 방패 +1 (최대 +8)' },
  gold: { key: 'gold', name: '골드', classes: ['서포터', '버퍼'], desc: '골드 획득 +1% × 전투력' },
  sup:  { key: 'sup',  name: '지원', classes: ['힐러', '디버퍼'], desc: '보조 공격 +1% × 전투력' },
});
export const SHIELD_CAP = 8;                      // 방벽 12 + 용병 방패 최대 8 → 최대 20 (일반 누수 40의 절반)
export const NEUTRAL = Object.freeze({ count: 0, atkBp: 10000, goldBp: 10000, shield: 0, power: 100, rows: {}, atkPct: 0, goldPct: 0 });

export function roleClass(u) { return String((u && u.role) || '').split('·')[0].trim(); }
export function slotOfRole(role) {
  const c = String(role || '').split('·')[0].trim();
  for (const k of SLOTS) if (SLOT_INFO[k].classes.includes(c)) return k;
  return null;
}
export const slotOfUnit = u => (u ? slotOfRole(u.role) : null);
/** 용병 1기의 전투력: 등급 F=1 … 신화=11 + 초월 단계(중복 2·4·6기 → 1·2·3) */
export function unitPower(u, copies = 1) { return (GRADE_POWER[u && u.grade] || 0) + transcendTier(copies); }
/** 슬롯 하나에 넣을 수 있는 보유 용병 후보(전투력 내림차순) */
export function candidatesFor(slot, col, byTicker) {
  const out = [];
  for (const [ticker, n] of Object.entries(col.own || {})) {
    if (!n) continue; const u = byTicker[ticker]; if (!u || slotOfUnit(u) !== slot) continue;
    out.push({ ticker, u, copies: n, power: unitPower(u, n) });
  }
  out.sort((a, b) => b.power - a.power || (GRADE_POWER[b.u.grade] - GRADE_POWER[a.u.grade]) || (a.u.no - b.u.no));
  return out;
}
/** 원탭 자동 최적 편성: 슬롯마다 보유 후보 중 전투력 최고 1기 */
export function autoSquad(col, byTicker) {
  const sq = {};
  for (const k of SLOTS) { const c = candidatesFor(k, col, byTicker); sq[k] = c.length ? c[0].ticker : ''; }
  return sq;
}
/** 저장된 출전(col.out)에서 슬롯 맵 복원 — 역할이 슬롯과 맞고 보유 중인 것만, 같으면 전투력 높은 쪽 */
export function squadFromOut(col, byTicker) {
  const sq = {}, best = {};
  for (const ticker of Object.keys(col.out || {})) {
    if (!copiesOf(col, ticker)) continue;
    const u = byTicker[ticker]; const k = slotOfUnit(u); if (!k) continue;
    const p = unitPower(u, copiesOf(col, ticker));
    if (!(k in best) || p > best[k]) { best[k] = p; sq[k] = ticker; }
  }
  for (const k of SLOTS) if (!(k in sq)) sq[k] = '';
  return sq;
}
/** 슬롯 맵 → 출전 목록 */
export const squadList = sq => SLOTS.map(k => sq && sq[k]).filter(Boolean);
/** 편성 스탯: 공격·지원 → 피해 배율(atkBp), 탱커 → 누수 방패, 골드 → 골드 획득 배율(goldBp) */
export function statsOf(sq, col, byTicker) {
  let atkBp = 10000, goldBp = 10000, shield = 0, count = 0; const rows = {};
  for (const k of SLOTS) {
    const ticker = sq && sq[k]; const u = ticker ? byTicker[ticker] : null; const copies = ticker ? copiesOf(col, ticker) : 0;
    if (!ticker || !u || !copies || slotOfUnit(u) !== k) { rows[k] = null; continue; }
    const power = unitPower(u, copies); count += 1;
    rows[k] = { slot: k, ticker, u, copies, power };
    if (k === 'atk') atkBp += 300 * power;
    else if (k === 'sup') atkBp += 100 * power;
    else if (k === 'tank') shield = Math.min(SHIELD_CAP, 1 + Math.floor(power / 2));
    else if (k === 'gold') goldBp += 100 * power;
  }
  // 표시용 전투력 지수: 빈 편성 100 기준
  const power = Math.round(100 * atkBp / 10000) + shield * 5 + Math.round(100 * goldBp / 10000) - 100;
  return { count, atkBp, goldBp, shield, power, rows, atkPct: (atkBp - 10000) / 100, goldPct: (goldBp - 10000) / 100 };
}
/** 골드 획득 보정(내림 정수) — 빈 편성(10000)이면 원래 값 그대로 */
export const goldGain = (amount, goldBp) => Math.floor(Number(amount) * (Number(goldBp) || 10000) / 10000);
