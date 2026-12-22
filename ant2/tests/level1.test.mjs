// 1단계(확정 1~4 · 확정 7) 규칙: ×3 일별 정산 · 평단 아파트/본전항 · 결근개미 · 분실물센터 · 용병 로스터
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as PF from '../shared/portfolio.js';
import * as S3 from '../shared/settle3x.js';
import * as AP from '../shared/apartment.js';
import * as AB from '../shared/absence.js';
import * as LF from '../shared/lostfound.js';
import * as MG from '../shared/merge3.js';
import { newAccount, upgrade } from '../shared/account.js';
import { investBuff } from '../shared/invest.js';

const D = new Date('2026-12-18T21:00:00Z').getTime();
const Q = (book, sym, q) => book.pos[sym]?.q ?? '0';

// ── 확정 2: ×3 일별 정산 ──
test('settle3x: 매수 → 다음 거래일 종가 변동 ×3(매수가→종가 기준), 같은 날 재정산 없음', () => {
  const b = PF.newBook(200n * PF.MU);
  const r = S3.buy3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 1.0 });
  assert.equal(r.ok, true);
  const x = b.x3.p.NVDA;
  assert.equal(x.v, String(100n * PF.MU)); assert.equal(x.q, 100); assert.equal(x.a, 1000000);
  // 261221 종가 +2% (전일 종가 대비). 매수가는 그날 +1% 지점 → 오른 폭 1% × 3 = +3%
  const s = S3.settleBook(b, '261221', { NVDA: 0.02 });
  assert.equal(s.events.length, 1); assert.equal(s.events[0].closed, false);
  assert.equal(b.x3.p.NVDA.v, '102970297'); assert.equal(b.x3.p.NVDA.d, '261221');
  assert.equal(S3.settleBook(b, '261221', { NVDA: 0.02 }).events.length, 0);   // 멱등
  // 다음 날부터는 전일 종가 대비 통째로 ×3: -1% → -3%
  S3.settleBook(b, '261222', { NVDA: -0.01 });
  assert.ok(BigInt(b.x3.p.NVDA.v) < BigInt('102970297'));
  assert.equal(BigInt(b.x3.p.NVDA.v), BigInt('102970297') * 97n / 100n);
});

test('settle3x: 3배 ETF 자체 등락률 ×3 → 실질 9배, −100%면 그 포지션만 $0 종료(현금 보존)', () => {
  const b = PF.newBook(300n * PF.MU);
  S3.buy3x(b, 'SOXL', PF.toP4('30'), PF.USD_F, 200n, { day: '261218', chg: 1.0 });
  S3.buy3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 1.0 });
  // SOXL +5% (자체 등락률) → 매수 시점(+1%) 대비 +4% × 3 = +12%
  S3.settleBook(b, '261221', { SOXL: 0.05, NVDA: 0.01 });
  assert.equal(b.x3.p.SOXL.v, String(60n * PF.MU * 113n / 101n));   // (3×1.05 − 2×1.01)÷1.01 = +11.88%
  const cash0 = BigInt(b.cashMu);
  const s = S3.settleBook(b, '261222', { SOXL: -0.40, NVDA: 0.01 });     // 1+3×(-0.40) = -0.2 → 0
  const ev = s.events.find(e => e.sym === 'SOXL');
  assert.equal(ev.closed, true); assert.equal(b.x3.p.SOXL, undefined); assert.equal(b.pos.SOXL, undefined);
  assert.ok(b.x3.p.NVDA, '다른 포지션 유지'); assert.equal(BigInt(b.cashMu), cash0, '현금 보존');
  assert.equal(b.x3.z.length, 1); assert.equal(b.x3.z[0].s, 'SOXL');
  assert.ok(BigInt(b.realizedMu) < 0n);
});

test('settle3x: 매도는 ×3 평가액 비례 대금·수수료 0.15%, 미정산 기간 있으면 매매 거절, 분할 의심은 보류', () => {
  const b = PF.newBook(300n * PF.MU);
  S3.buy3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 0 });
  assert.equal(S3.sell3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261221', chg: 0 }).reason, 'settle-first');
  const s = S3.settleBook(b, '261221', { NVDA: -0.10 });
  const v = BigInt(b.x3.p.NVDA.v);
  const r = S3.sell3x(b, 'NVDA', PF.toP4('90'), PF.USD_F, 100n, { day: '261221', chg: -10 });
  assert.equal(r.ok, true); assert.equal(r.n, v); assert.equal(r.net, v - PF.fee(v));
  assert.equal(b.pos.NVDA, undefined); assert.equal(b.x3.p.NVDA, undefined);
  // 하루 변동이 -50% 에 가까우면 분할로 보고 보류, force 면 정산
  const b2 = PF.newBook(300n * PF.MU);
  S3.buy3x(b2, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 0 });
  const h = S3.settleBook(b2, '261221', { NVDA: -0.50 });
  assert.equal(h.held.length, 1); assert.equal(h.events.length, 0);
  assert.equal(S3.settleBook(b2, '261221', { NVDA: -0.50 }, { force: true }).events[0].closed, true);
});

test('settle3x: 차트 순차 정산 settleFromCharts · 롤포워드 · mark3x 요약 · 기존 보유 마이그레이션', () => {
  const items = { AAA: { d: ['261218', '261221', '261222'], p: [100, 102, 96.9] } };
  const b = PF.newBook(300n * PF.MU);
  S3.buy3x(b, 'AAA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 0 });
  const out = S3.settleFromCharts(b, items, { upto: '261222' });
  assert.equal(out.events.length, 2);
  // 100→102 +2% → ×1.06, 102→96.9 −5% → ×0.85 = 90.1
  assert.equal(b.x3.p.AAA.v, '90100000');
  const m = S3.mark3x(b, { AAA: { p4: PF.toP4('96.9'), chg: -5, ts: Date.UTC(2026, 11, 22, 21) } });
  assert.equal(m.value, BigInt(b.x3.p.AAA.v)); assert.equal(m.cash, BigInt(b.cashMu));
  assert.equal(m.equity, m.cash + m.value); assert.ok(m.returnBp < 0);
  const roll = S3.rollForward({ v: String(100n * PF.MU), t: '261218' }, items.AAA, 'AAA', '261222');
  assert.equal(roll.v, 90100000n);
  // ×3 도입 전 보유(pos만 있는 옛 세이브) → 마지막 확정 종가 평가액으로 시작(소급 ×3 없음)
  const old = PF.newBook(200n * PF.MU); PF.buy(old, 'AAA', PF.toP4('100'), PF.USD_F, 100n);
  const mv = S3.migrate3x(old, S3.lastCloses(items, ['AAA'], '261222'));
  assert.deepEqual(mv.moved, ['AAA']);
  assert.equal(old.x3.p.AAA.v, String(PF.notional(PF.toP4('96.9'), PF.USD_F, 100n))); assert.equal(old.x3.p.AAA.d, '261222');
});

// ── 확정 7 ①: 평단 아파트 + 본전항 ──
test('apartment: 층 = 등락률 1% 단위, 내 평단 층·정전일·NPC·폐건물, 본전항 $100 ×3 정산 귀항/침몰', () => {
  assert.equal(AP.floorOf(AP.FLOOR_BASE_P4), 0);
  assert.equal(AP.floorOf(Math.round(AP.FLOOR_BASE_P4 * 1.01)), 1);
  assert.equal(AP.floorName(0), '로비'); assert.equal(AP.floorName(-2), '지하 2층'); assert.equal(AP.floorName(42), '42층');
  const base = 10000;   // $1
  const closes = [Math.pow(1.01, 10), Math.pow(1.01, 12), Math.pow(1.01, 15), Math.pow(1.01, 11)];   // 10→12→15→11층
  const ap = AP.apartmentOf(closes, Math.round(1.01 ** 13 * base), { sym: 'AAA', base });
  assert.equal(ap.curFloor, 11); assert.equal(ap.floor, 13); assert.equal(ap.lit, false);
  assert.equal(ap.blackoutDays, 1); assert.equal(ap.mineAbandoned, false); assert.equal(ap.gapFloors, 2);
  assert.equal(ap.npc[15], AP.ANTS_PER_DAY); assert.equal(ap.recordDays, 4);
  const ap2 = AP.apartmentOf(closes, Math.round(1.01 ** 16 * base), { sym: 'AAA', base });
  assert.equal(ap2.floor, 16); assert.equal(ap2.mineAbandoned, true); assert.equal(ap2.blackoutDays, null); assert.equal(ap2.abandoned[0], 16); assert.equal(ap2.abandoned.length, AP.ABANDONED_SHOW);
  // 본전항: $100에서 -40% → ×3 → $0 침몰, +10% → ×3 → +30% 귀항
  const sunk = [100, 60];
  const ss = AP.ships(sunk, { sym: 'AAA' });
  assert.equal(ss[0].status, 'sunk'); assert.equal(ss[0].days, 1);
  const ret = AP.ships([100, 110], { sym: 'AAA' });
  assert.equal(ret[0].status, 'returned'); assert.equal(ret[0].days, 1);
  assert.equal(AP.returningOn([100, 110], 1, { sym: 'AAA' }).length, 1);
  const mine = AP.myShip({ d: ['261218', '261221'], p: [100, 110] }, { d: '261218', m: 1 }, 'AAA');
  assert.equal(mine.status, 'returned'); assert.equal(mine.msg, AP.SEALED_LINES[1]);
  const agg = AP.buildApartmentFromCharts({ AAA: { d: ['261218', '261221'], p: [100, 110] } });
  assert.equal(agg.total.today, 1); assert.equal(agg.longest.days, 1);
  const lines = AP.shareLines({ sym: 'AAA', ap, harbor: { today: 3, longest: 9 } });
  assert.ok(lines[0].includes('13층 주민회')); assert.ok(lines.some(l => l.includes('정전 1일째')));
});

// ── 확정 7 ②: 결근개미 ──
test('absence: 매매 직전/직후 복제($100 환산) → 5거래일 뒤 출근 효과·피한 재앙·인사평가서', () => {
  const b = PF.newBook(200n * PF.MU);
  S3.buy3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261218', chg: 0 });
  const before = AB.cloneBook(b, { NVDA: { p4: PF.toP4('100') } });
  S3.settleBook(b, '261221', { NVDA: 0 });
  S3.sell3x(b, 'NVDA', PF.toP4('100'), PF.USD_F, 100n, { day: '261221', chg: 0 });
  const after = AB.cloneBook(b, { NVDA: { p4: PF.toP4('100') } });
  const c = AB.createCase({ id: 'c1', dayKey: '261221', symbol: 'NVDA', side: 'sell', before, after });
  assert.equal(c.k, '261221'); assert.equal(c.o, 'sell'); assert.equal(c.z, 1); assert.ok(c.w > 0);
  assert.equal(AB.addCase([c], c).length, 1); assert.equal(AB.addCase([c], { ...c, id: 'c2' }).length, 1);   // 하루 1건
  const cal = ['261218', '261221', '261222', '261223', '261224', '261225', '261228'];
  const closes = { NVDA: { d: cal, p: [100, 100, 90, 80, 70, 60, 50] } };
  const open = AB.evaluateCase(c, closes, 2);
  assert.equal(open.status, 'open'); assert.equal(open.sealed, true); assert.equal(open.daysLeft, 4);
  const done = AB.evaluateCase(c, closes, cal.length - 1);
  assert.equal(done.status, 'done'); assert.equal(done.days, 5);
  assert.ok(done.effect > 0, '팔아서 피한 재앙이 출근 효과(+)로'); assert.ok(done.avoided > 0);
  const fin = AB.finishCase(c, done);
  assert.equal(fin.done, 1); assert.equal(fin.b, undefined);
  const sheet = AB.shareSheet(fin, AB.evaluateCase(fin, closes, 6));
  assert.ok(sheet[0].includes('인사평가서')); assert.ok(sheet.some(l => l.includes('대표의 출근 효과')));
  assert.ok(sheet.some(l => l.includes('네가 피한 재앙'))); assert.ok(sheet.some(l => l.includes('$100 환산')));
  assert.equal(AB.evaluateCase({ ...c, k: '250101' }, closes, 6).status, 'expired');
  assert.equal(AB.forCloud([c, fin]).length, 1);
});

// ── 확정 7 ③: 분실물센터 ──
test('lostfound: 실제 등락률(×3 전) — 둘째 자리 일치 특별 연출, 첫째 자리 기본 매칭, 하락 신고 → 상승 종목에서 발견', () => {
  const charts = {
    '005930.KS': { d: ['261218', '261221'], p: [100, 97.63] },                       // -2.37%
    KO: { d: ['261218', '261221', '261222'], p: [60, 60, 61.422] },                   // +2.37% (다음 날)
    PEP: { d: ['261218', '261221', '261222'], p: [100, 102.4, 100] },                 // +2.40% → 첫째 자리만? 2.4→tenth 24
  };
  const ch = LF.buildChanges(charts);
  assert.equal(LF.hundredth(-2.37), 237); assert.equal(LF.tenth(237), 24);
  assert.equal(LF.fileReport({ sym: 'KO', dateKey: '261222', pct: 2.37 }), null, '상승은 접수 불가');
  assert.equal(LF.fileReport({ sym: 'KO', dateKey: '261222', pct: -0.05 }), null, '0.10% 미만 거절');
  const r = LF.fileReport({ sym: '005930.KS', dateKey: '261221', pct: ch.bySym['005930.KS'][0].pct, nick: '민석' });
  assert.equal(r.h, 237);
  const m = LF.findMatch(r, ch);
  assert.equal(m.sym, 'KO'); assert.equal(m.dateKey, '261222'); assert.equal(m.exact2, true); assert.equal(m.gapDays, 1);
  const add = LF.addReport([], r); assert.equal(add.ok, true);
  assert.equal(LF.addReport(add.list, r).reason, 'dup');
  const found = LF.refreshReports(add.list, ch);
  assert.equal(found.found.length, 1); assert.ok(found.found[0].report.f);
  assert.ok(LF.statusOf(found.list[0], ch).status === 'found');
  const rc = LF.receiptLines(r, { '005930.KS': '삼성전자' });
  assert.ok(rc[0].includes('분실물 2.37%')); assert.ok(rc[1].includes('대한민국 삼성전자')); assert.ok(rc.some(l => l.includes('손실이 회복된 것이 아닙니다')));
  const fl = LF.foundLines(r, m, { '005930.KS': '삼성전자', KO: '코카콜라' });
  assert.ok(fl[0].includes('소수점 둘째 자리')); assert.ok(fl[2].includes('미국 코카콜라'));
  // 첫째 자리만 맞는 경우(2.34% → tenth 23 vs 신고 237 tenth 24? 2.40%와 2.37% 는 tenth 24 로 일치)
  const loose = LF.fileReport({ sym: '005930.KS', dateKey: '261221', pct: -2.37 });
  const m2 = LF.findMatch(loose, LF.buildChanges({ '005930.KS': { d: ['261218', '261221'], p: [100, 97.63] }, PEP: { d: ['261218', '261222'], p: [100, 102.4] } }));
  assert.equal(m2.sym, 'PEP'); assert.equal(m2.exact2, false);
  assert.equal(LF.archiveDefaults().length, 5);
});

// ── 확정 3: 입문 승급 합성 · 여분 3기 · 1,200회 천장 ──
const roster = JSON.parse(fs.readFileSync(new URL('../data/roster.json', import.meta.url), 'utf8'));
test('merge3: 로스터 200종 로드(문제 0) · 입문 계약(F 3종 ×2기 → E ALAB, 카운터 제외)', () => {
  assert.deepEqual(MG.loadRoster(roster), []);
  const col = MG.newCollection();
  assert.equal(MG.grantIntro(col).ok, true);
  assert.equal(col.own.SITM, 2); assert.equal(col.own.GIS, 2); assert.equal(col.own.RXRX, 2); assert.equal(col.c, 0);
  const m = MG.introMerge(col);
  assert.equal(m.ok, true); assert.equal(m.label, '입문 계약 · 결과 고정'); assert.equal(m.result.ticker, 'ALAB'); assert.equal(m.result.grade, 'E');
  assert.equal(col.own.ALAB, 1); assert.equal(col.i, 2); assert.equal(MG.introMerge(col).ok, false); assert.equal(col.c, 0);
});

test('merge3: 일반 소환(적용 Lv=max, 카운터 누적) · 1,200회 천장 신화 선택 · 합성 보호 1기·여분 3기 · seq 중복 방지', () => {
  const col = MG.newCollection(); MG.grantIntro(col); MG.introMerge(col);
  assert.equal(MG.effectiveLevel(3, 12), 12); assert.equal(MG.curveAt(1), roster.level_curve[0]);
  let k = 0; const rng = () => ((k++ * 0.137) % 1);
  const r = MG.summon(col, 1, rng, 5);
  assert.equal(r.pulls.length, 5); assert.equal(col.c, 5); assert.equal(r.toCeiling, 1195); assert.equal(r.ceilingReady, false);
  col.c = 1200;
  assert.equal(MG.ceilingTickets(col), 1);
  const ch = MG.ceilingChoices(col); assert.ok(ch.includes('NVDA'));
  assert.equal(MG.pickCeiling(col, 'ZZZZ').ok, false);
  assert.equal(MG.pickCeiling(col, 'NVDA').ok, true); assert.equal(col.own.NVDA, 1); assert.equal(MG.ceilingTickets(col), 0);
  // 여분 3기 합성: 같은 종목 4기 = 보호 1기 + 재료 3기
  const c2 = MG.newCollection(); c2.own.SITM = 4;
  const pv = MG.mergePreview(c2, 'F');
  assert.equal(pv.ok, true); assert.equal(pv.use.length, 3); assert.deepEqual(pv.use, ['SITM', 'SITM', 'SITM']); assert.equal(pv.times, 1);
  const m = MG.merge(c2, 'F', () => 0.2, { seq: pv.seq });
  assert.equal(m.ok, true); assert.equal(m.result.grade, 'E'); assert.equal(c2.own.SITM, 1);
  assert.equal(MG.merge(c2, 'F', () => 0.2, { seq: pv.seq }).reason, 'stale');
  // 잠금 종목은 보호, 다른 종목 여분으로는 합성 가능
  const c3 = MG.newCollection(); c3.own.SITM = 4; c3.own.GIS = 4; MG.toggleFlag(c3, 'lock', 'SITM');
  const p3 = MG.mergePreview(c3, 'F'); assert.deepEqual(p3.use, ['GIS', 'GIS', 'GIS']); assert.equal(p3.spare, 3);
  assert.equal(MG.mergePreview(c3, 'MYTHIC').ok, false);
  // 초월: 중복 1·3·5기
  assert.deepEqual([1, 2, 4, 6].map(MG.transcendTier), [0, 1, 2, 3]);
  const packed = MG.packCollection(c2); const un = MG.unpackCollection(packed);
  assert.deepEqual(un.own, c2.own); assert.equal(un.m, c2.m);
});

test('확정 1: 계정 업그레이드가 1단계 선택 필드를 보강(harbor·absence·lost·col)하고 investBuff 는 중립', () => {
  const a = upgrade({ ...newAccount('u'), harbor: undefined, absence: undefined, lost: undefined, col: undefined });
  assert.deepEqual(a.harbor, {}); assert.deepEqual(a.absence, []); assert.deepEqual(a.lost, []); assert.equal(a.col, null); assert.equal(a.schema, 1);
  assert.equal(investBuff(null).atkBp, 10000);
});
