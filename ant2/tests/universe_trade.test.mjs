// 두 나라 종목 거래·3배 정산·옛 기록·찾기·장 시간
import test from 'node:test'; import assert from 'node:assert/strict';
import * as M from '../src/merge/market.js';
import * as PF from '../shared/portfolio.js';
import * as S3 from '../shared/settle3x.js';
import * as O from '../shared/orders.js';
const day = (y, m, d, h, mi = 0) => Date.UTC(y, m - 1, d, h - 9, mi);              // 한국 시각
const book = () => { const b = PF.newBook ? PF.newBook() : PF.emptyBook(); b.cashMu = String(10000n * 1000000n); return b; };
const buy = (b, sym, q, qty) => { const at = { day: S3.tradeDayOf(q.ts, sym), chg: q.chg, prevDay: '' }; return S3.with3x(b, { side: 'buy', sym, p4: q.p4, f: PF.USD_F, q: qty, ...at }, () => O.fillAtClose(b, { side: 'BUY', sym, qty }, q.p4, null)); };
const quote = (sym, it) => { const c = M.closeOf(it, sym); return { p4: PF.toP4(c.p.toFixed(4)), ts: c.ts, chg: (c.p / c.pc - 1) * 100 }; };
test('원화 환산은 고정 환율 하나로만 하고 되돌려도 1원 안쪽', () => { for (const w of [100, 999, 10485, 178100, 1225000]) assert.ok(Math.abs(M.p4ToWon(M.wonToP4(w)) - w) <= 1, w); assert.equal(M.priceText('005930.KS', M.wonToP4(178100)), '178,100원'); assert.match(M.FX_TEXT, /게임 환율.*고정/); });
test('한국 종목: 종가로 사고, 산 날 등락은 다시 세지 않고, 다음 날부터 3배', () => {
  const it = { d: ['261216', '261217', '261218'], p: [170000, 179000, 178100] }, s = '005930.KS', q = quote(s, it), b = book(), r = buy(b, s, q, 1000n); assert.ok(r.ok !== false);
  const v0 = BigInt(b.x3.p[s].v); S3.settleFromCharts(b, { [s]: it }, { upto: '261218' }); assert.equal(BigInt(b.x3.p[s].v), v0);
  it.d.push('261221'); it.p.push(178100 * 1.02); S3.settleFromCharts(b, { [s]: it }, { upto: '261221' }); assert.ok(Math.abs(Number(BigInt(b.x3.p[s].v)) / Number(v0) - 1.06) < 1e-4);
});
test('미국 종목: 주말에 마지막 종가로 사도 지난 등락이 섞이지 않는다', () => {
  const it = { d: ['261217', '261218'], p: [100, 105] }, s = 'NVDA', q = quote(s, it), b = book(); buy(b, s, q, 500n); const v0 = Number(b.x3.p[s].v); it.d.push('261221'); it.p.push(106.05); S3.settleFromCharts(b, { [s]: it }, { upto: '261221' });
  assert.ok(Math.abs(Number(b.x3.p[s].v) / v0 - 1.03) < 1e-3, Number(b.x3.p[s].v) / v0);
});
test('두 나라 종목을 함께 가져도 지갑 합계가 맞는다', () => { const b = book(), k = quote('000660.KS', { d: ['261217', '261218'], p: [1224000, 1225000] }), n = quote('NVDA', { d: ['261217', '261218'], p: [137.77, 141.22] }); buy(b, '000660.KS', k, 100n); buy(b, 'NVDA', n, 200n); const m = S3.mark3x(b, { '000660.KS': k, NVDA: n }, PF.USD_F); assert.ok(BigInt(m.equity) > 9990n * 1000000n && BigInt(m.equity) <= 10000n * 1000000n, String(m.equity)); });
test('예전 36종은 이름과 순서가 그대로고 모두 거래할 수 있다', () => { assert.equal(M.WATCHM.length, 36); assert.deepEqual(M.ALLM.slice(0, 36), M.WATCHM); assert.ok(M.WATCHM.every(w => w.u?.priced)); });
test('찾기: 이름·코드·첫소리·유형·시장', () => {
  const f = o => M.findW(o).map(w => w.sym); assert.equal(f({ term: 'ㅅㅅㅈㅈ' })[0], '005930.KS'); assert.equal(f({ term: '005930' })[0], '005930.KS'); assert.equal(f({ term: 'nvda' })[0], 'NVDA'); assert.equal(f({ term: '엔비디아' })[0], 'NVDA'); assert.deepEqual(f({ term: '없는종목이름' }), []);
  assert.ok(f({ market: 'KR' }).every(M.isKR)); assert.ok(f({ market: 'US', type: '배당' }).length > 60); for (const t of M.TYPES) assert.ok(f({ type: t.n }).length > 0, t.n);
  const fav = new Set(['KO']); assert.deepEqual(f({ market: 'fav', fav }), ['KO']); assert.equal(f({ sort: 'fav', fav })[0], 'KO'); assert.ok(M.TYPE_BY.get('배당').f(M.BY.get(f({ sort: 'div' })[100])));
  const c = { NVDA: 3, KO: -2 }; assert.equal(f({ sort: 'up', chg: s => c[s] ?? null })[0], 'NVDA'); assert.equal(f({ sort: 'down', chg: s => c[s] ?? null })[0], 'KO');
});
test('가격 없는 종목은 준비 중이고 맨 뒤에 있다', () => { const i = M.ALLM.findIndex(w => !w.u.priced); assert.ok(i >= 500); assert.ok(M.ALLM.slice(i).every(w => !w.u.priced)); });
test('한국장: 장중과 종가가 아직 없을 때는 새 주문을 잠근다', () => {
  const c18 = { ts: M.krCloseTs('261218') }; assert.ok(M.krOpen(day(2026, 12, 21, 10))); assert.match(M.krLock(c18, day(2026, 12, 21, 10)), /열려/); assert.equal(M.krLock(c18, day(2026, 12, 21, 8)), ''); assert.equal(M.krLock(c18, day(2026, 12, 19, 12)), ''); assert.match(M.krLock(c18, day(2026, 12, 21, 16)), /종가/); assert.equal(M.krOpen(day(2026, 12, 25, 10)), false);
});
test('서버 칸이 넘치면 끝난 주문만 오래된 것부터 뺀다', () => { const o = { invest: { book: { cashMu: '1', orders: Array.from({ length: 90 }, (_, i) => ({ id: 'a' + i, status: i % 30 === 7 ? 'pending' : 'filled', sym: '005930.KS', note: 'x'.repeat(60) })) } } }; const s = M.fitBody(o, 6000), r = JSON.parse(s); assert.ok(s.length <= 6000); assert.equal(r.invest.book.orders.filter(q => q.status === 'pending').length, 3); assert.equal(r.invest.book.orders[0].id, 'a0'); assert.equal(o.invest.book.orders.length, 90); });
test('20종목을 가득 채워도 서버 칸에 들어간다', () => { const b = book(); b.cashMu = String(10n ** 12n); for (const w of M.ALLM.filter(w => w.u.priced).slice(0, M.MAX_HOLD)) { const r = buy(b, w.sym, { p4: 1234567n, ts: M.closeTs('261218'), chg: 1.23 }, 777n); assert.ok(r.ok !== false); } assert.ok(JSON.stringify({ x3: b.x3, pos: b.pos }).length < 3600, JSON.stringify({ x3: b.x3, pos: b.pos }).length); });
