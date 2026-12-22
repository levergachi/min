// Phase 2 — 달러 시드 지갑 · 시드 드롭 (순수) — 확정 1(2026-12-21 밤) 반영
// 원칙
//  1) 게임 골드(G)와 모의투자 시드(µ$)는 지갑·원장·상한이 완전히 분리된다. 서로 환전하지 않는다.
//  2) 시드는 웨이브 승리 이벤트로만 발급한다(서버 원장 도입 전까지는 이 기기·계정 저장의 연습 원장).
//  3) 확정 1로 수익률 구간 공격력 버프·수익률 상위권 시드 추가 지급(순위 드롭 버프)·보유 종목 등락률 연동 버프는 전부 삭제했다.
//     시장 날씨는 공격 모션·지형 연출에만 쓰고 전투력·발급량에 영향을 주지 않는다(연출 전용).
import { newBook, MU } from './portfolio.js?v=p2-9';

export const INVEST_HOOK_VERSION = 1;
export const INVEST_ENABLED = true;
export const SEED_PER_WIN = 1000000n;            // $1.00 = 1,000,000 µ$
export const SEED_DAILY_CAP = 100n * MU;         // 하루 $100
export const POWER_CAP_BP = 20000;               // 전투력 보정 상한 ×2

/** 투자 지갑 (계정 스키마 invest) */
export function newInvestWallet() {
  return { v: INVEST_HOOK_VERSION, enabled: true, issuedMu: '0', day: { key: '', issuedMu: '0' }, book: newBook(0n), rankOptIn: false };
}
/** Phase 1 스키마(v0, seedCents) → v1 */
export function migrateWallet(w) {
  if (w && w.v === INVEST_HOOK_VERSION && w.book) return w;
  const n = newInvestWallet();
  const cents = w && w.seedCents ? BigInt(w.seedCents) : 0n;
  n.book.cashMu = String(cents * 10000n); n.issuedMu = n.book.cashMu;
  return n;
}

export const powerBp = level => Math.min(POWER_CAP_BP, 10000 + 200 * (level - 1));

/**
 * 웨이브 결과 → 달러 시드 드롭(µ$). 승리 1회당 $1 × 전투력 보정(≤×2) × 드롭 배율, 센트 단위 내림, 일일 $100 상한.
 * 확정 1: 순위 드롭 버프 삭제 — dropBp 는 항상 10000(보정 없음)으로 호출한다.
 * @param {{result:string, level:number, dropBp:number}} ctx
 */
export function seedDropForWave(ctx, wallet, dayKey) {
  if (!INVEST_ENABLED || ctx.result !== 'win') return { mu: 0n, cut: 0n, reason: ctx.result !== 'win' ? 'lose' : 'disabled' };
  const raw = SEED_PER_WIN * BigInt(powerBp(ctx.level)) * BigInt(ctx.dropBp || 10000) / 100000000n;
  const amt = raw / 10000n * 10000n;
  if (!wallet) return { mu: amt, cut: 0n, reason: 'preview' };
  if (wallet.day.key !== dayKey) wallet.day = { key: dayKey, issuedMu: '0' };
  const left = SEED_DAILY_CAP - BigInt(wallet.day.issuedMu);
  const got = amt < left ? amt : (left > 0n ? left : 0n);
  wallet.day.issuedMu = String(BigInt(wallet.day.issuedMu) + got);
  wallet.issuedMu = String(BigInt(wallet.issuedMu) + got);
  wallet.book.cashMu = String(BigInt(wallet.book.cashMu) + got);
  return { mu: got, cut: amt - got, reason: got < amt ? 'daily-cap' : 'ok' };
}

/**
 * 전투에 들어가는 버프 — 확정 1로 전투력·발급량에 영향을 주는 버프는 전부 삭제됐다.
 * 시장 날씨(weather)는 연출 문구로만 남는다.
 */
export function investBuff(wallet, { weather = null } = {}) {
  return { atkBp: 10000, goldBp: 10000, dropBp: 10000, leak: 0, source: 'none', wx: weather ? weather.label : null };
}

// 티커 테마 자리는 shared/themes.js 로 이동
export const THEME_NONE = null;
