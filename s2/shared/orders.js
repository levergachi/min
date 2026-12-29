// 장외 실전 시드 주문 (순수). 사용자 결정(2026-12-21): 미국 장외·주말에도 '종가 체결'과 '예약 주문'을 허용.
// 원장 식(수수료 0.15%, 평단·손익)은 portfolio.js 를 그대로 쓴다. 이 모듈은 '언제·어느 가격으로' 만 정한다.
//
//  종가 체결(CLOSE): 즉시 체결. 기준 = 직전 정규장 종가. 장외 가격이 더 불리하면 그 가격(매수 max, 매도 min).
//                    → 장외 뉴스로 오른 걸 보고 지난 종가에 사는 차익을 막는다. 체결 즉시 평단·손익 반영. 취소 없음(즉시 체결).
//  예약(RESERVE):     다음 정규장 개장 뒤 앱이 처음 받는 유효 시세(30초 이내 거래)로 전량 체결.
//                    접수 기준가 ±10% 밖이면 자동 취소. 체결 전엔 언제든 취소. 매수는 시드(기준가+10%+수수료)를, 매도는 수량을 묶는다.
//                    지나간 시가로 소급 체결하지 않는다(시가를 보고 고르는 차익 방지).
import * as PF from './portfolio.js?v=p2-9';

export const RESERVE_BAND_BP = 1000, MAX_PENDING = 5, MAX_HISTORY = 20, RES_MAX_AGE = 30000, RES_MAX_LAG = 20000;
const big = v => typeof v === 'bigint' ? v : BigInt(v);

export const availCash = book => big(book.cashMu) - big(book.reservedMu || 0);
export const lockedQ = (book, sym) => big(book.locked?.[sym] || 0);
export const availQty = (book, sym) => big(book.pos[sym]?.q || 0) - lockedQ(book, sym);

/** 종가 체결 가격: 매수는 종가·장외가 중 높은 값, 매도는 낮은 값(불리한 쪽). 하나만 있으면 그 값 */
export function closeFillPrice(side, closeP4, extP4) {
  const xs = [closeP4, extP4].filter(v => v != null && big(v) > 0n).map(big);
  if (!xs.length) return null;
  return side === 'BUY' ? xs.reduce((a, b) => a > b ? a : b) : xs.reduce((a, b) => a < b ? a : b);
}
/** 종가 체결 실행 */
export function fillAtClose(book, o, closeP4, extP4) {
  const p4 = closeFillPrice(o.side, closeP4, extP4);
  if (p4 == null) return { ok: false, why: 'noprice' };
  if (o.side === 'BUY') {
    const n = PF.notional(p4, PF.USD_F, o.qty), total = n + PF.fee(n);
    if (availCash(book) < total) return { ok: false, why: 'cash' };
    return { ...PF.buy(book, o.sym, p4, PF.USD_F, o.qty), p4, basis: p4 === big(closeP4 ?? -1) ? 'close' : 'ext' };
  }
  if (availQty(book, o.sym) < big(o.qty)) return { ok: false, why: 'qty' };
  return { ...PF.sell(book, o.sym, p4, PF.USD_F, o.qty), p4, basis: p4 === big(closeP4 ?? -1) ? 'close' : 'ext' };
}

/** 예약 주문 접수: 묶을 금액·수량을 확인하고 묶는다 */
export function placeReserve(book, o) {
  const pend = (book.orders || []).filter(x => x.status === 'pending');
  if (pend.length >= MAX_PENDING) return { ok: false, why: 'max' };
  const qty = big(o.qty), ref = big(o.refP4);
  if (qty < PF.Q_MIN || qty > PF.Q_MAX) return { ok: false, why: 'qty' };
  if (PF.notional(ref, PF.USD_F, qty) < PF.MU) return { ok: false, why: 'min' };
  let reserve = 0n;
  if (o.side === 'BUY') {
    const nMax = PF.notional(ref * BigInt(10000 + RESERVE_BAND_BP) / 10000n, PF.USD_F, qty);
    reserve = nMax + PF.fee(nMax);
    if (availCash(book) < reserve) return { ok: false, why: 'cash' };
    book.reservedMu = String(big(book.reservedMu || 0) + reserve);
  } else {
    if (availQty(book, o.sym) < qty) return { ok: false, why: 'qty' };
    book.locked = book.locked || {}; book.locked[o.sym] = String(lockedQ(book, o.sym) + qty);
  }
  const row = { id: o.id, kind: 'reserve', side: o.side, sym: o.sym, qty: String(qty), refP4: String(ref), reserveMu: String(reserve), placedAt: o.placedAt, targetOpen: o.targetOpen, status: 'pending' };
  book.orders = [row, ...(book.orders || [])];
  trim(book);
  return { ok: true, order: row };
}
function release(book, o) {
  if (o.side === 'BUY') book.reservedMu = String(big(book.reservedMu || 0) - big(o.reserveMu));
  else { const left = lockedQ(book, o.sym) - big(o.qty); if (left > 0n) book.locked[o.sym] = String(left); else delete book.locked[o.sym]; }
}
/** 예약 취소(체결 전만) */
export function cancelReserve(book, id, now, why = 'user') {
  const o = (book.orders || []).find(x => x.id === id);
  if (!o || o.status !== 'pending') return { ok: false, why: 'state' };
  release(book, o); o.status = 'cancelled'; o.endedAt = now; o.reason = why;
  return { ok: true, order: o };
}
/** 예약 체결 판정: 개장 이후·접수 이후의 신선한 거래, 정규장 시각, 기준가 ±10% */
export function judgeReserve(o, q, now, isOpen) {
  if (!q || !(q.ts >= o.targetOpen) || q.ts <= o.placedAt) return 'wait';
  if (now - q.ts > RES_MAX_AGE || q.rt - q.ts > RES_MAX_LAG || q.ts > now + 5000 || !isOpen(q.ts)) return 'wait';
  const ref = big(o.refP4), lo = ref * BigInt(10000 - RESERVE_BAND_BP) / 10000n, hi = ref * BigInt(10000 + RESERVE_BAND_BP) / 10000n;
  if (o.side === 'BUY' ? big(q.p4) > hi : big(q.p4) < lo) return 'range';
  return 'fill';
}
/** 예약 체결: 묶음 해제 → 정규 원장 식으로 매수/매도 */
export function fillReserve(book, id, p4, now) {
  const o = (book.orders || []).find(x => x.id === id);
  if (!o || o.status !== 'pending') return { ok: false, why: 'state' };
  release(book, o);
  const r = o.side === 'BUY' ? PF.buy(book, o.sym, p4, PF.USD_F, big(o.qty)) : PF.sell(book, o.sym, p4, PF.USD_F, big(o.qty));
  if (!r.ok) { o.status = 'rejected'; o.reason = r.why; o.endedAt = now; return r; }
  o.status = 'filled'; o.fillP4 = String(p4); o.feeMu = String(r.fee); o.endedAt = now;
  return { ...r, order: o };
}
/** 즉시 체결 기록(정규장·종가)도 같은 내역에 남긴다 */
export function logFill(book, row) { book.orders = [row, ...(book.orders || [])]; trim(book); }
function trim(book) {
  const pend = book.orders.filter(x => x.status === 'pending'), done = book.orders.filter(x => x.status !== 'pending').slice(0, MAX_HISTORY);
  book.orders = [...pend, ...done].sort((a, b) => (b.endedAt || b.placedAt) - (a.endedAt || a.placedAt));
}
