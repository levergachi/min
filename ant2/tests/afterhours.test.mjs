// 장외 실전 시드 주문: 종가 체결 · 예약 주문(다음 개장) — 원장 식은 portfolio.js 그대로
import test from 'node:test';
import assert from 'node:assert/strict';
import * as PF from '../shared/portfolio.js';
import * as O from '../shared/orders.js';
import { usSession, usLastClose, zonedEpoch } from '../shared/market.js';

const G = n => BigInt(Math.round(n * 1e6)), P = s => PF.toP4(s);
const ny = (y, mo, d, h, mi) => zonedEpoch(y, mo, d, h, mi, 'America/New_York');
const SUN = ny(2026, 12, 20, 17, 52), MON_OPEN = ny(2026, 12, 21, 9, 30), FRI_CLOSE = ny(2026, 12, 18, 16, 0);

test('달력: 일요일 직전 종가 = 금요일 16:00, 다음 개장 = 월요일 09:30 / 크리스마스이브 조기마감 13:00', () => {
  assert.equal(usLastClose(SUN), FRI_CLOSE);
  assert.equal(usSession(SUN).openAt, MON_OPEN);
  assert.equal(usLastClose(ny(2026, 12, 24, 15, 0)), ny(2026, 12, 24, 13, 0));
  assert.equal(usLastClose(ny(2026, 12, 21, 10, 0)), FRI_CLOSE);          // 장중이면 직전 거래일 마감
});

test('종가 체결 가격: 매수 = max(종가, 장외가), 매도 = min — 장외 상승을 보고 지난 종가에 사는 차익 차단', () => {
  assert.equal(O.closeFillPrice('BUY', P('100'), P('105')), P('105'));
  assert.equal(O.closeFillPrice('BUY', P('100'), P('97')), P('100'));
  assert.equal(O.closeFillPrice('SELL', P('100'), P('105')), P('100'));
  assert.equal(O.closeFillPrice('SELL', P('100'), P('97')), P('97'));
  assert.equal(O.closeFillPrice('BUY', P('100'), null), P('100'));
  assert.equal(O.closeFillPrice('BUY', null, null), null);
});

test('종가 체결: 즉시 체결, 수수료 0.15%, 평단에 수수료 포함, 순자산 = 현금 + 평가', () => {
  const b = PF.newBook(G(100));
  const r = O.fillAtClose(b, { side: 'BUY', sym: 'NVDA', qty: 20n }, P('140'), P('139.5'));
  assert.ok(r.ok); assert.equal(r.p4, P('140')); assert.equal(r.basis, 'close');
  assert.equal(r.n, G(28)); assert.equal(r.fee, G(0.042));
  assert.equal(b.cashMu, String(G(100) - G(28.042)));
  const m = PF.mark(b, { NVDA: P('140') }, PF.USD_F);
  assert.equal(m.rows[0].avgMu, G(140.21)); assert.equal(m.equity, m.cash + m.value);
});

test('예약 매수 → 다음 개장 첫 유효 시세에 체결, 평단·손익 반영', () => {
  const b = PF.newBook(G(100));
  const p = O.placeReserve(b, { id: 'r1', side: 'BUY', sym: 'NVDA', qty: 50n, refP4: P('140'), placedAt: SUN, targetOpen: MON_OPEN });
  assert.ok(p.ok);
  const resv = PF.notional(P('154'), PF.USD_F, 50n) + PF.fee(PF.notional(P('154'), PF.USD_F, 50n));   // 기준가 +10% + 수수료
  assert.equal(b.reservedMu, String(resv)); assert.equal(O.availCash(b), G(100) - resv); assert.equal(b.cashMu, String(G(100)));
  const open = t => usSession(t).open;
  // 장외 시세·개장 전 시세는 대기
  assert.equal(O.judgeReserve(p.order, { p4: P('141'), ts: SUN + 60000, rt: SUN + 60500 }, SUN + 61000, open), 'wait');
  assert.equal(O.judgeReserve(p.order, { p4: P('141'), ts: MON_OPEN - 60000, rt: MON_OPEN - 59000 }, MON_OPEN - 58000, open), 'wait');
  // 개장 후 신선한 거래 → 체결
  const q = { p4: P('142'), ts: MON_OPEN + 5000, rt: MON_OPEN + 5600 };
  assert.equal(O.judgeReserve(p.order, q, MON_OPEN + 6000, open), 'fill');
  const f = O.fillReserve(b, 'r1', q.p4, MON_OPEN + 6000);
  assert.ok(f.ok); assert.equal(b.reservedMu, '0'); assert.equal(b.orders[0].status, 'filled');
  assert.equal(f.n, G(71)); assert.equal(f.fee, G(0.1065));
  assert.equal(b.cashMu, String(G(100) - G(71.1065))); assert.equal(b.pos.NVDA.q, '50');
  const m = PF.mark(b, { NVDA: P('150') }, PF.USD_F);
  assert.equal(m.rows[0].avgMu, G(142.213)); assert.equal(m.unreal, G(75) - G(71.1065));
});

test('예약: 개장 후 앱을 늦게 열어도 지나간 시가로 소급하지 않고, 그때의 신선한 시세만 인정', () => {
  const b = PF.newBook(G(100)); const open = t => usSession(t).open;
  const { order } = O.placeReserve(b, { id: 'r2', side: 'BUY', sym: 'KO', qty: 100n, refP4: P('60'), placedAt: SUN, targetOpen: MON_OPEN });
  const later = MON_OPEN + 3 * 3600000;
  assert.equal(O.judgeReserve(order, { p4: P('60.5'), ts: MON_OPEN + 1000, rt: later }, later, open), 'wait');   // 오래된 시가
  assert.equal(O.judgeReserve(order, { p4: P('60.5'), ts: later - 2000, rt: later - 1500 }, later, open), 'fill');
});

test('예약 ±10% 보호: 범위 밖 → range 판정, 취소 시 묶음 해제·잔액 불변', () => {
  const b = PF.newBook(G(100)), snapCash = b.cashMu; const open = t => usSession(t).open;
  const { order } = O.placeReserve(b, { id: 'r3', side: 'BUY', sym: 'TSLA', qty: 10n, refP4: P('250'), placedAt: SUN, targetOpen: MON_OPEN });
  assert.equal(O.judgeReserve(order, { p4: P('275.01'), ts: MON_OPEN + 1000, rt: MON_OPEN + 1500 }, MON_OPEN + 2000, open), 'range');
  assert.ok(O.cancelReserve(b, 'r3', MON_OPEN + 2000, 'range').ok);
  assert.equal(b.reservedMu, '0'); assert.equal(b.cashMu, snapCash); assert.equal(b.orders[0].status, 'cancelled');
  assert.equal(O.cancelReserve(b, 'r3', MON_OPEN + 3000).ok, false);                 // 이미 끝난 주문
});

test('예약 매도는 수량을 묶고, 묶인 수량은 다른 매도·종가 매도에 쓸 수 없음', () => {
  const b = PF.newBook(G(100)); PF.buy(b, 'SPY', P('600'), PF.USD_F, 10n);
  assert.ok(O.placeReserve(b, { id: 's1', side: 'SELL', sym: 'SPY', qty: 6n, refP4: P('600'), placedAt: SUN, targetOpen: MON_OPEN }).ok);
  assert.equal(O.availQty(b, 'SPY'), 4n);
  assert.equal(O.placeReserve(b, { id: 's2', side: 'SELL', sym: 'SPY', qty: 5n, refP4: P('600'), placedAt: SUN, targetOpen: MON_OPEN }).why, 'qty');
  assert.equal(O.fillAtClose(b, { side: 'SELL', sym: 'SPY', qty: 5n }, P('600'), null).why, 'qty');
  const f = O.fillReserve(b, 's1', P('610'), MON_OPEN + 5000);
  assert.ok(f.ok); assert.equal(b.pos.SPY.q, '4'); assert.equal(O.lockedQ(b, 'SPY'), 0n);
});

test('묶인 시드는 새 주문에 못 쓰고(가용 현금), 순자산에는 그대로 포함 · 대기 5건 상한', () => {
  const b = PF.newBook(G(20));
  assert.ok(O.placeReserve(b, { id: 'a', side: 'BUY', sym: 'KO', qty: 20n, refP4: P('60'), placedAt: SUN, targetOpen: MON_OPEN }).ok);
  assert.equal(O.fillAtClose(b, { side: 'BUY', sym: 'KO', qty: 20n }, P('60'), null).why, 'cash');
  assert.equal(PF.mark(b, {}, PF.USD_F).equity, G(20));
  const c = PF.newBook(G(1000));
  for (let i = 0; i < 5; i++) assert.ok(O.placeReserve(c, { id: 'x' + i, side: 'BUY', sym: 'KO', qty: 2n, refP4: P('60'), placedAt: SUN, targetOpen: MON_OPEN }).ok);
  assert.equal(O.placeReserve(c, { id: 'x5', side: 'BUY', sym: 'KO', qty: 2n, refP4: P('60'), placedAt: SUN, targetOpen: MON_OPEN }).why, 'max');
});

test('장 마감 뒤에 사도 다음 날 손익은 다음 날 등락 × 3 만 따라간다(본편·시험판 모두 종가가 찍힌 시각으로 적는다)', async () => {
  const S3 = await import('../shared/settle3x.js'), fs = await import('node:fs');
  const items = { NVDA: { d: ['261218', '261221', '261222'], p: [100, 105, 106.05] } };   // 월 +5%, 화 +1%
  const CLOSE = ny(2026, 12, 21, 16, 0), LATE = ny(2026, 12, 22, 1, 0);                    // 뉴욕 자정이 지난 뒤(한국 낮)에 종가로 산다
  const buyAt = ts => { const b = PF.newBook(G(1000)), r = S3.with3x(b, { side: 'buy', sym: 'NVDA', p4: P('105'), f: PF.USD_F, q: 4n, day: S3.tradeDayOf(ts, 'NVDA'), chg: 5, prevDay: '261218' }, () => O.fillAtClose(b, { side: 'BUY', sym: 'NVDA', qty: 4n }, P('105'), null)); assert.ok(r.ok !== false); const v0 = Number(S3.state3x(b).p.NVDA.v); S3.settleFromCharts(b, items, { upto: '261222' }); return Number(S3.state3x(b).p.NVDA.v) / v0 - 1; };
  assert.ok(Math.abs(buyAt(CLOSE) - .03) < 1e-6);        // 고친 방식: +3%
  assert.ok(buyAt(LATE) < -.05);                          // 예전 방식: 전날 +5%가 섞여 손실로 보였다
  for (const f of ['../src/stock.js', '../src/merge/stock.js']) { const s = fs.readFileSync(new URL(f, import.meta.url), 'utf8'), line = s.split('\n').find(l => l.includes('O.fillAtClose(b')); assert.match(line, /quote: \{ ts: q\.ts \|\| /, f); }
});
