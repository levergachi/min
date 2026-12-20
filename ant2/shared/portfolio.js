// 모의투자 원장 (순수 함수). 마스터 설계서 14절 단위·반올림을 그대로 쓴다.
//  금액: 마이크로 단위 BigInt(µ). 저장·전송은 10진 문자열.
//  P4 = 현지 가격 × 10,000 · Q = 0.01주 단위 정수(1주=100)
//  명목 N = roundHalfUp(P4 × F × Q / 1,000,000)  (µ 단위)
//    - 골드 원장(설계서 원안): F = F4(원/현지통화 × 10,000). 1G=100원 환산이 식에 포함된다.
//    - 달러 시드 원장(Phase 2): F = USD_F = 1,000,000 → N = P4 × Q (µ$). 환율 단계 없음.
//  수수료 = ceil(N × 15 / 10,000) µ, 매수·매도 모두.
export const MU = 1000000n;
export const USD_F = 1000000n;
export const FEE_BP = 15n;
export const Q_MIN = 1n, Q_MAX = 1000000n;

const big = v => typeof v === 'bigint' ? v : BigInt(v);
export function roundHalfUpDiv(a, b) { return a >= 0n ? (a * 2n + b) / (2n * b) : -((-a * 2n + b) / (2n * b)); }
export function notional(p4, f, q) { return roundHalfUpDiv(big(p4) * big(f) * big(q), 1000000n); }
export function fee(n) { return (big(n) * FEE_BP + 9999n) / 10000n; }

// 가격 문자열/숫자 → P4 (소수 4자리까지 엄격)
export function toP4(p) {
  const s = typeof p === 'number' ? p.toFixed(4) : String(p);
  if (!/^\d+(\.\d{1,4})?$/.test(s)) throw new RangeError('price');
  const [i, d = ''] = s.split('.');
  return BigInt(i) * 10000n + BigInt((d + '0000').slice(0, 4));
}
// 수량 입력 '0.01' 형식 → Q (0.01주 단위). 지수 표기·음수·0·소수 3자리 이상 거절
export function parseQty(s) {
  s = String(s).trim();
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [i, d = ''] = s.split('.');
  const q = BigInt(i) * 100n + BigInt((d + '00').slice(0, 2));
  return q >= Q_MIN && q <= Q_MAX ? q : null;
}

export function newBook(cashMu = 0n) { return { cashMu: String(cashMu), pos: {}, realizedMu: '0', feesMu: '0', boughtMu: '0', trades: 0 }; }
function P(book, sym) { return book.pos[sym] || { q: '0', costMu: '0', realizedMu: '0' }; }

/** 매수: cash -= N+fee, cost += N+fee, qty += Q */
export function buy(book, sym, p4, f, q) {
  q = big(q); const n = notional(p4, f, q), fe = fee(n), total = n + fe;
  const cash = big(book.cashMu);
  if (q < Q_MIN || q > Q_MAX) return { ok: false, why: 'qty' };
  if (n < MU) return { ok: false, why: 'min' };              // 최소 주문 명목 1 단위(1G 또는 $1)
  if (cash < total) return { ok: false, why: 'cash' };
  const p = P(book, sym);
  book.cashMu = String(cash - total);
  book.pos[sym] = { q: String(big(p.q) + q), costMu: String(big(p.costMu) + total), realizedMu: p.realizedMu };
  book.feesMu = String(big(book.feesMu) + fe); book.boughtMu = String(big(book.boughtMu) + total); book.trades++;
  return { ok: true, n, fee: fe, total };
}
/** 매도: basis = 전량이면 cost, 아니면 floor(cost × Q / qty) */
export function sell(book, sym, p4, f, q) {
  q = big(q); const p = P(book, sym), have = big(p.q), cost = big(p.costMu);
  if (q < Q_MIN || q > have) return { ok: false, why: 'qty' };
  const n = notional(p4, f, q), fe = fee(n);
  const basis = q === have ? cost : cost * q / have;
  const real = n - fe - basis;
  book.cashMu = String(big(book.cashMu) + n - fe);
  const left = have - q;
  if (left === 0n) delete book.pos[sym];
  else book.pos[sym] = { q: String(left), costMu: String(cost - basis), realizedMu: String(big(p.realizedMu) + real) };
  book.realizedMu = String(big(book.realizedMu) + real); book.feesMu = String(big(book.feesMu) + fe); book.trades++;
  return { ok: true, n, fee: fe, basis, realized: real };
}
/** 평가: marks = {sym: p4}. 시세가 없는 종목은 원가로 평가(0으로 쓰지 않는다) */
export function mark(book, marks, f) {
  let value = 0n, cost = 0n; const rows = [];
  for (const [sym, p] of Object.entries(book.pos)) {
    const q = big(p.q), c = big(p.costMu), m = marks[sym];
    const v = m != null ? notional(m, f, q) : c;
    value += v; cost += c;
    rows.push({ sym, q, cost: c, value: v, stale: m == null, avgMu: c * 100n / q });
  }
  const cash = big(book.cashMu), unreal = value - cost, realized = big(book.realizedMu);
  const bought = big(book.boughtMu);
  const returnBp = bought > 0n ? Number((realized + unreal) * 10000n / bought) : null;
  return { cash, value, cost, unreal, realized, equity: cash + value, returnBp, rows };
}
export const fmtMu = (mu, d = 2) => (Number(big(mu)) / 1e6).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
