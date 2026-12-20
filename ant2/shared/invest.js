// Phase 2 — 달러 시드 지갑 · 시드 드롭 · 투자 성과 버프 (순수)
// 원칙
//  1) 게임 골드(G)와 모의투자 시드(µ$)는 지갑·원장·상한이 완전히 분리된다. 서로 환전하지 않는다.
//  2) 시드는 웨이브 승리 이벤트로만 발급한다(서버 원장 도입 전까지는 이 기기·계정 저장의 연습 원장).
//  3) 버프는 수익률·순위 '구간'으로만 결정하고, 특정 종목 매수 버튼과 연결하지 않는다. 손실 구간 벌칙 없음.
import { newBook, MU } from './portfolio.js?v=p2-5';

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

/** 수익률 구간 → 공격 버프 (누적 매매 수익률 = (실현+평가손익)/누적 매수원가) */
export function returnBand(returnBp, trades) {
  if (!trades || returnBp == null) return { band: 'none', atkBp: 10000, label: '매매 기록 없음' };
  if (returnBp >= 1000) return { band: 'r10', atkBp: 10800, label: '수익률 +10% 이상' };
  if (returnBp >= 300) return { band: 'r3', atkBp: 10500, label: '수익률 +3% 이상' };
  if (returnBp >= 0) return { band: 'r0', atkBp: 10300, label: '수익률 0% 이상' };
  return { band: 'neg', atkBp: 10000, label: '손실 구간 · 벌칙 없음' };
}
/** 순위 구간 → 시드 드롭 버프. 공개 참가자 5명 이상일 때만 */
export function rankBand(rank, n) {
  if (!rank || n < 5) return { band: 'none', dropBp: 10000, label: n < 5 ? '참가자 5명 미만' : '순위 밖' };
  if (rank <= Math.ceil(n * 0.1)) return { band: 'top10', dropBp: 10800, label: '수익률 상위 10%' };
  if (rank <= Math.ceil(n * 0.5)) return { band: 'top50', dropBp: 10500, label: '수익률 상위 50%' };
  return { band: 'rest', dropBp: 10000, label: '순위 참가 중' };
}

/**
 * 전투에 들어가는 최종 버프. 공격 버프는 시장 날씨와 수익률 중 큰 값 하나(중첩 금지).
 * weather: weatherRound() 결과 또는 null
 */
export function investBuff(wallet, { returnBp = null, trades = 0, rank = 0, n = 0, weather = null } = {}) {
  const rb = returnBand(returnBp, trades), kb = rankBand(rank, n);
  const wAtk = weather ? weather.atkBp : 10000;
  const atkBp = Math.max(wAtk, rb.atkBp);
  const source = atkBp === 10000 ? 'none' : wAtk >= rb.atkBp ? 'weather' : 'return';
  return { atkBp, goldBp: 10000, dropBp: kb.dropBp, leak: weather ? weather.leak : 0, source, ret: rb, rank: kb };
}

// 티커 테마 자리는 shared/themes.js 로 이동
export const THEME_NONE = null;
