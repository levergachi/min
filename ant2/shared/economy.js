// 성장·골드 원장 규칙 (순수 함수, 계정 객체를 직접 갱신). 마스터 10·12·13절.
// 골드(G)는 게임 지갑. 모의투자 달러 시드는 invest 지갑으로 완전히 분리(shared/invest.js).
import { ABSORB_PTS, SPIN_COST, MODES } from './slot.js?v=p2-3';

export const MAX_LEVEL = 50, DAILY_XP_CAP = 2400;
export const DAILY_GOLD_BUDGET = 12000, LIFETIME_NET_CAP = 60000;
export const PARTICIPATION_G = 10, PARTICIPATION_SEC = 3, WIN_G = 20, XP_PER_BUCKET = 2;
export const MAX_RANK = 5, COIL_CAP = [3, 5, 8, 10];

export const xpNeed = L => 40 + 10 * (L - 1);
export const xpTotalAt = L => { const n = L - 1; return 40 * n + 5 * n * (n - 1); };

function day(acc, dayKey) {
  if (acc.day.key !== dayKey) acc.day = { key: dayKey, xp: 0, issued: 0 };
  return acc.day;
}

export function addXp(acc, n, dayKey) {
  if (acc.level >= MAX_LEVEL) return 0;
  const d = day(acc, dayKey);
  const got = Math.max(0, Math.min(n, DAILY_XP_CAP - d.xp));
  d.xp += got; acc.xp += got;
  let ups = 0;
  while (acc.level < MAX_LEVEL && acc.xp >= xpNeed(acc.level)) { acc.xp -= xpNeed(acc.level); acc.level++; ups++; }
  if (acc.level >= MAX_LEVEL) acc.xp = 0;
  return ups;
}

// 발행: min(산정액, 남은 일일 예산, max(0, 60000 − F))  F = 누적 발행 − 누적 소모
export function grant(acc, amount, reason, dayKey) {
  const d = day(acc, dayKey);
  const F = acc.ledger.issued - acc.ledger.burned;
  const got = Math.max(0, Math.min(amount, DAILY_GOLD_BUDGET - d.issued, LIFETIME_NET_CAP - F));
  d.issued += got; acc.ledger.issued += got; acc.gold += got;
  acc.ledger.byReason[reason] = (acc.ledger.byReason[reason] || 0) + got;
  return { got, cut: amount - got };
}

export function canSpend(acc, amount) { return Number.isInteger(amount) && amount >= 0 && acc.gold >= amount; }
export function spend(acc, amount, reason) {
  if (!canSpend(acc, amount)) return false;
  acc.gold -= amount; acc.ledger.burned += amount;
  acc.ledger.byReason[reason] = (acc.ledger.byReason[reason] || 0) - amount;
  return true;
}

export function spinPrice(acc, mode = 'base') { return (acc.freeSpin ? 0 : SPIN_COST) + MODES[mode].cost; }

// 획득 처리: 본체 1개 + 중복함. 프리즘 중복은 기본 잠금.
export function applyItem(acc, it) {
  const slot = it.sym === 'C' ? 'coil' : it.sym;
  const cur = acc.units[slot];
  const box = acc.dups[it.sym];
  const stash = g => { if (g === 3) box.locked[g]++; else box.free[g]++; };
  if (!cur) {
    acc.units[slot] = slot === 'coil' ? { grade: it.grade, lv: 1 } : { grade: it.grade, rank: 0, job: 0 };
    return 'new';
  }
  if (it.grade > cur.grade) { stash(cur.grade); cur.grade = it.grade; return 'upgrade'; }
  stash(it.grade); return 'dup';
}

// 흡수: 잠기지 않은 중복을 점수로
export function absorbPreview(acc, sym) {
  const f = acc.dups[sym].free;
  return f.reduce((s, n, g) => s + n * ABSORB_PTS[g], 0);
}
export function absorb(acc, sym) {
  const pts = absorbPreview(acc, sym);
  if (!pts) return 0;
  acc.dups[sym].free = [0, 0, 0, 0];
  acc.pts[sym] += pts;
  return pts;
}

// 합성 강화 비용: 동료 다음 rank r → 2r점 + 60r G / 코일 다음 lv g → g점 + 40g G
export function upgradeCost(acc, slot) {
  const u = acc.units[slot];
  if (!u) return null;
  if (slot === 'coil') {
    const g = u.lv + 1, max = COIL_CAP[u.grade];
    return g > max ? { max: true } : { pts: g, gold: 40 * g, next: g, sym: 'C' };
  }
  const r = u.rank + 1;
  return r > MAX_RANK ? { max: true } : { pts: 2 * r, gold: 60 * r, next: r, sym: slot };
}
export function upgrade(acc, slot) {
  const c = upgradeCost(acc, slot);
  if (!c || c.max || acc.pts[c.sym] < c.pts || !canSpend(acc, c.gold)) return false;
  acc.pts[c.sym] -= c.pts; spend(acc, c.gold, 'upgrade');
  if (slot === 'coil') acc.units.coil.lv = c.next; else acc.units[slot].rank = c.next;
  return true;
}

// 분기 전직: Lv.5+, rank 2+. 첫 선택 180G, 변경 300G
export function branchCost(acc, slot, job) {
  const u = acc.units[slot];
  if (!u || slot === 'coil') return { ok: false, why: '동료 없음' };
  if (acc.level < 5) return { ok: false, why: 'Lv.5부터' };
  if (u.rank < 2) return { ok: false, why: '+2 강화부터' };
  if (u.job === job) return { ok: false, why: '선택됨' };
  return { ok: true, gold: u.job ? 300 : 180 };
}
export function branch(acc, slot, job) {
  const c = branchCost(acc, slot, job);
  if (!c.ok || !spend(acc, c.gold, 'branch')) return false;
  acc.units[slot].job = job; return true;
}

// 전투 입력으로 변환
export function combatant(acc, eventBp = 10000) {
  const pick = u => u ? { grade: u.grade, rank: u.rank, job: u.job } : null;
  return { level: acc.level, A: pick(acc.units.A), B: pick(acc.units.B), gearLv: acc.units.coil ? acc.units.coil.lv : 0, eventBp };
}
