// Phase 2 규칙: 모의투자 원장(14절 검산), 미국장 달력·체결 판정(15절), 시장 날씨(16절), 시드·버프, 테마
import test from 'node:test';
import assert from 'node:assert/strict';
import * as PF from '../shared/portfolio.js';
import { usSession, zonedEpoch, judgeFill, newWeather, weatherTick, weatherRound, EVENT_ROUNDS } from '../shared/market.js';
import { seedDropForWave, newInvestWallet, migrateWallet, investBuff, returnBand, rankBand, powerBp } from '../shared/invest.js';
import { newRound, stepSecond } from '../shared/combat.js';
import { UNIT_THEME, levelTitle, CODEX_PAGES, WATCH } from '../shared/themes.js';
import { newAccount, upgrade } from '../shared/account.js';

const G = n => BigInt(Math.round(n * 1e6));
test('14절 왕복 검산(골드 원장): $30·환율 1,400·2주 → 원가 841.26G, 잔액 1,158.74G, 평단 420.63G', () => {
  const b = PF.newBook(G(2000)), F4 = 14000000n;
  const r = PF.buy(b, 'US_SOXL', PF.toP4('30'), F4, 200n);
  assert.equal(r.n, G(840)); assert.equal(r.fee, G(1.26));
  assert.equal(b.cashMu, String(G(1158.74))); assert.equal(b.pos.US_SOXL.costMu, String(G(841.26)));
  assert.equal(PF.mark(b, {}, F4).rows[0].avgMu, G(420.63));
  const s = PF.sell(b, 'US_SOXL', PF.toP4('33'), F4, 50n);
  assert.equal(s.n, G(231)); assert.equal(s.fee, G(0.3465)); assert.equal(s.basis, G(210.315)); assert.equal(s.realized, G(20.3385));
  assert.equal(b.pos.US_SOXL.costMu, String(G(630.945)));
  const m = PF.mark(b, { US_SOXL: PF.toP4('33') }, F4);
  assert.equal(m.value, G(693)); assert.equal(m.equity, G(2082.3935)); assert.equal(m.realized + m.unreal, G(82.3935));
  const t = PF.sell(b, 'US_SOXL', PF.toP4('33'), F4, 150n);
  assert.equal(t.fee, G(1.0395)); assert.equal(b.pos.US_SOXL, undefined); assert.equal(b.cashMu, String(G(2081.354))); assert.equal(b.realizedMu, String(G(81.354)));
});
test('국내주 70,000원 0.01주: 명목 7G, 수수료 0.0105G (환율 영향 없음)', () => {
  assert.equal(PF.notional(PF.toP4('70000'), 10000n, 1n), G(7)); assert.equal(PF.fee(G(7)), G(0.0105));
});
test('달러 시드 원장: $30 × 2주 = $60.00, 수수료 $0.09, 현금+평가=순자산', () => {
  const b = PF.newBook(G(100));
  const r = PF.buy(b, 'NVDA', PF.toP4('30'), PF.USD_F, 200n);
  assert.equal(r.n, G(60)); assert.equal(r.fee, G(0.09)); assert.equal(b.cashMu, String(G(39.91)));
  const m = PF.mark(b, { NVDA: PF.toP4('31.5') }, PF.USD_F);
  assert.equal(m.equity, m.cash + m.value); assert.equal(m.value, G(63)); assert.equal(m.returnBp, Number((G(63) - G(60.09)) * 10000n / G(60.09)));
});
test('수량·가격 입력 검사: 0·음수·0.001주·지수표기 거절, 최소 주문 1단위·잔액 부족 거절, 실패 시 불변', () => {
  for (const bad of ['0', '-1', '0.001', '1e2', '', 'abc', '10000.01']) assert.equal(PF.parseQty(bad), null, bad);
  assert.equal(PF.parseQty('0.01'), 1n); assert.equal(PF.parseQty('2'), 200n);
  const b = PF.newBook(G(5)), snap = JSON.stringify(b);
  assert.equal(PF.buy(b, 'KO', PF.toP4('60'), PF.USD_F, 1n).why, 'min');     // $0.60 < $1
  assert.equal(PF.buy(b, 'KO', PF.toP4('60'), PF.USD_F, 100n).why, 'cash');
  assert.equal(PF.sell(b, 'KO', PF.toP4('60'), PF.USD_F, 1n).why, 'qty');
  assert.equal(JSON.stringify(b), snap);
  assert.throws(() => PF.toP4('1e3')); assert.equal(PF.toP4('123.4567'), 1234567n);
});
test('시세 없는 종목은 원가로 평가(0으로 쓰지 않음)', () => {
  const b = PF.newBook(G(100)); PF.buy(b, 'KO', PF.toP4('60'), PF.USD_F, 100n);
  const m = PF.mark(b, {}, PF.USD_F); assert.equal(m.value, m.cost); assert.ok(m.rows[0].stale);
});

// ── 달력·세션
const ny = (y, mo, d, h, mi) => zonedEpoch(y, mo, d, h, mi, 'America/New_York');
test('미국 정규장: 평일 10:00 열림, 09:29 닫힘, 크리스마스 휴장, 12/24 13시 조기 마감, 주말 닫힘', () => {
  assert.equal(usSession(ny(2026, 12, 21, 10, 0)).open, true);
  assert.equal(usSession(ny(2026, 12, 21, 9, 29)).open, false);
  assert.equal(usSession(ny(2026, 12, 25, 11, 0)).reason, '휴장일');
  assert.equal(usSession(ny(2026, 12, 24, 12, 59)).open, true); assert.equal(usSession(ny(2026, 12, 24, 13, 0)).open, false);
  assert.equal(usSession(ny(2026, 12, 19, 11, 0)).open, false); assert.equal(usSession(ny(2026, 12, 19, 11, 0)).reason, '주말');
  assert.equal(usSession(ny(2026, 12, 19, 11, 0)).openAt, ny(2026, 12, 21, 9, 30));
});
test('서머타임 양쪽: 2027-03-15 09:30 EDT = 13:30Z, 2026-12-21 09:30 EST = 14:30Z', () => {
  assert.equal(new Date(ny(2027, 3, 15, 9, 30)).toISOString(), '2027-03-15T13:30:00.000Z');
  assert.equal(new Date(ny(2026, 12, 21, 9, 30)).toISOString(), '2026-12-21T14:30:00.000Z');
  assert.equal(usSession(Date.UTC(2028, 0, 3, 16)).state, 'UNKNOWN');    // 달력 없는 연도는 닫힘
});

// ── 체결 판정
test('주문 판정: 접수 후 새 거래만, 30초 신선도, 20초 수신 지연, ±1% 범위, 45초 만료, 장 마감', () => {
  const t0 = ny(2026, 12, 21, 10, 0), open = () => true;
  const o = { acceptedAt: t0, side: 'BUY', seenP4: PF.toP4('100') };
  const q = (p, ts, rt = ts + 500) => ({ p4: PF.toP4(p), ts, rt });
  assert.equal(judgeFill(o, q('100', t0 - 1000), t0 + 2000, open), 'wait');             // 접수 전 거래
  assert.equal(judgeFill(o, q('100.5', t0 + 1000), t0 + 2000, open), 'fill');
  assert.equal(judgeFill(o, q('101.01', t0 + 1000), t0 + 2000, open), 'range');          // +1% 초과
  assert.equal(judgeFill({ ...o, side: 'SELL' }, q('98.99', t0 + 1000), t0 + 2000, open), 'range');
  assert.equal(judgeFill(o, q('100', t0 + 1000), t0 + 32000, open), 'wait');             // 31초 지난 값
  assert.equal(judgeFill(o, q('100', t0 + 1000, t0 + 22000), t0 + 23000, open), 'wait'); // 수신 지연 21초
  assert.equal(judgeFill({ ...o, lastTs: t0 + 1000 }, q('100', t0 + 1000), t0 + 2000, open), 'wait'); // 같은 거래 재수신
  assert.equal(judgeFill(o, q('100', t0 + 1000), t0 + 45000, open), 'expired');
  assert.equal(judgeFill(o, q('100', t0 + 1000), t0 + 2000, () => false), 'closed');
});

// ── 시장 날씨 (구현지시서 Phase 6 벡터)
const T = ny(2026, 12, 21, 11, 0);
const Q = (chg, ts) => ({ p: 100 * (1 + chg / 100), pc: 100, chg, ts, rt: ts });
test('QQQ +1.50% → 같은 시각 재수신 → 다음 시각 +1.51%: 세 번째 수신에만 대기열, 다음 판 시작, 10판 지속', () => {
  const w = newWeather();
  weatherTick(w, { QQQ: Q(1.5, T) }, T + 1000); assert.equal(w.queued, null);
  weatherTick(w, { QQQ: Q(1.5, T) }, T + 16000); assert.equal(w.queued, null);
  weatherTick(w, { QQQ: Q(1.51, T + 60000) }, T + 61000); assert.equal(w.queued.key, 'city');
  let fx = weatherRound(w, T + 62000); assert.equal(fx.key, 'city'); assert.equal(fx.atkBp, 10800);
  let n = 1; while (weatherRound(w, T + 62000 + n * 30000)) n++;
  assert.equal(n, EVENT_ROUNDS);
  weatherTick(w, { QQQ: Q(1.6, T + 400000) }, T + 401000); weatherTick(w, { QQQ: Q(1.7, T + 460000) }, T + 461000);
  assert.equal(w.queued, null);                                                 // 30분 대기 + 재무장 전
});
test('SOX·QQQ 동시 급등 → 반도체 충전 하나만(우선순위), 우산 대형 + 방벽 누수 40−12−8=20', () => {
  const w = newWeather();
  for (const k of [0, 1]) weatherTick(w, { SOX: Q(2.2, T + k * 60000), QQQ: Q(1.8, T + k * 60000) }, T + k * 60000 + 500);
  assert.equal(w.queued.key, 'chip');
  const u = newWeather();
  for (const k of [0, 1]) weatherTick(u, { QQQ: Q(-1.6, T + k * 60000) }, T + k * 60000 + 500);
  const fx = weatherRound(u, T + 130000); assert.equal(fx.leak, 8);
  const p = [{ level: 1, A: null, B: { grade: 0, rank: 0, job: 2 }, gearLv: 0 }], r = newRound(125, p); r.baseHp = 100;
  let e; for (let i = 0; i < 8; i++) e = stepSecond(r, p, () => false, fx.leak).find(x => x.type === 'leak') || e;
  assert.equal(e.loss, 20);
});
test('장외·시세 미확인: 매시 정각·30분에 정비 시간(시장 신호 아님)', () => {
  const w = newWeather(), sat = ny(2026, 12, 19, 10, 0);
  weatherTick(w, { QQQ: Q(2, sat) }, sat + 1000); assert.equal(w.queued.key, 'maint'); assert.equal(w.anyValid, false);
});

// ── 시드·버프
test('시드 드롭: 승리 $1 × 전투력(≤×2) × 드롭, 센트 내림, 일일 $100 상한, 패배 0', () => {
  const w = newInvestWallet();
  assert.equal(seedDropForWave({ result: 'win', level: 1, dropBp: 10000 }, w, 'd').mu, 1000000n);
  assert.equal(seedDropForWave({ result: 'win', level: 11, dropBp: 10800 }, w, 'd').mu, 1290000n);   // 1.2×1.08=1.296 → $1.29
  assert.equal(powerBp(80), 20000);
  assert.equal(seedDropForWave({ result: 'lose', level: 50 }, w, 'd').mu, 0n);
  w.day.issuedMu = String(99500000n); const r = seedDropForWave({ result: 'win', level: 1, dropBp: 10000 }, w, 'd');
  assert.equal(r.mu, 500000n); assert.equal(r.reason, 'daily-cap');
  assert.equal(w.book.cashMu, String(1000000n + 1290000n + 500000n));
});
test('골드와 시드 분리: 시드 드롭은 골드를 바꾸지 않음', () => {
  const a = newAccount('u'); seedDropForWave({ result: 'win', level: 1, dropBp: 10000 }, a.invest, 'd'); assert.equal(a.gold, 0); assert.equal(a.invest.book.cashMu, '1000000');
});
test('버프 구간: 수익률 +10/+3/0/손실, 순위 상위 10/50%(5명 이상), 공격은 날씨와 큰 값 하나', () => {
  assert.equal(returnBand(1200, 3).atkBp, 10800); assert.equal(returnBand(300, 1).atkBp, 10500); assert.equal(returnBand(0, 1).atkBp, 10300);
  assert.equal(returnBand(-50, 1).atkBp, 10000); assert.equal(returnBand(5000, 0).atkBp, 10000);
  assert.equal(rankBand(1, 4).dropBp, 10000); assert.equal(rankBand(1, 10).dropBp, 10800); assert.equal(rankBand(5, 10).dropBp, 10500); assert.equal(rankBand(6, 10).dropBp, 10000);
  const b = investBuff(null, { returnBp: 400, trades: 2, weather: { atkBp: 10800, leak: 0 } });
  assert.equal(b.atkBp, 10800); assert.equal(b.source, 'weather');
  assert.equal(investBuff(null, { returnBp: 400, trades: 2 }).source, 'return');
});
test('Phase 1 저장본 마이그레이션: 골드·레벨 보존, 투자 지갑 v1', () => {
  const old = newAccount('u'); old.gold = 777; old.level = 9; old.invest = { v: 0, seedCents: '250', enabled: false };
  const a = upgrade(JSON.parse(JSON.stringify(old)));
  assert.equal(a.gold, 777); assert.equal(a.level, 9); assert.equal(a.invest.v, 1); assert.equal(a.invest.book.cashMu, '2500000');
  assert.equal(migrateWallet(a.invest), a.invest);
});
test('티커 테마: 3종 × 4등급, 도감 12칸 중복 없음, 레벨 칭호, 거래 종목 12개', () => {
  for (const k of 'ABC') assert.equal(UNIT_THEME[k].length, 4);
  const keys = CODEX_PAGES.flatMap(p => p.keys); assert.equal(new Set(keys).size, 12);
  assert.equal(levelTitle(1), '동전주 개미'); assert.equal(levelTitle(12), '성장주 개미'); assert.equal(levelTitle(50), '텐배거 개미');
  assert.equal(WATCH.length, 12); assert.ok(UNIT_THEME.C[3].label.includes('NVDA'));
});
