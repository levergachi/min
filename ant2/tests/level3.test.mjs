// 3단계(p2-9) 규칙: 도감 영구 보유 효과·칭호 · 아침 종가 개봉식 · 차트 위 평단선 베기 · 배당락 해적단 · 같은 차트전 · 옷장/패스 · 손실 직후 가드
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as OB from '../shared/codex_bonus.js?v=p2-9';
import * as MO from '../shared/morning.js?v=p2-9';
import * as CH from '../shared/avgline.js?v=p2-9';
import * as DI from '../shared/dividend.js?v=p2-9';
import * as CT from '../shared/contest.js?v=p2-9';
import * as W from '../shared/wardrobe.js?v=p2-9';
import { hitFor, newRound } from '../shared/combat.js?v=p2-9';
import { newAccount, upgrade } from '../shared/account.js?v=p2-9';

const charts = JSON.parse(fs.readFileSync(new URL('../../../work/_tmp/charts_live_20261222.json', import.meta.url), 'utf8'));
const roster = JSON.parse(fs.readFileSync(new URL('../data/roster.json', import.meta.url), 'utf8'));

// ── 1) 도감 영구 보유 효과 + 칭호
test('codex_bonus: 종×+0.05% · 200종 +10% 상한 · 0종 +0% · 10/30/50/100/150/200 칭호', () => {
  assert.equal(OB.bonusBp(0), 10000); assert.equal(OB.bonusPct(0), 0);
  assert.equal(OB.bonusBp(1), 10005); assert.equal(OB.bonusPct(1), 0.05);
  assert.equal(OB.bonusBp(17), 10085); assert.equal(OB.bonusPct(17), 0.85);
  assert.equal(OB.bonusBp(200), 11000); assert.equal(OB.bonusPct(200), 10);
  assert.equal(OB.bonusBp(9999), 11000); assert.equal(OB.bonusBp(-5), 10000);    // 상한·하한
  assert.equal(OB.titleOf(0), ''); assert.equal(OB.titleOf(9), '');
  assert.equal(OB.titleOf(10), '도감 신입 수집가');
  assert.equal(OB.titleOf(29), '도감 신입 수집가');
  assert.equal(OB.titleOf(30), '도감 견습 큐레이터');
  assert.equal(OB.titleOf(50), '도감 수집가');
  assert.equal(OB.titleOf(100), '도감 반백 컬렉터');
  assert.equal(OB.titleOf(150), '도감 명예 큐레이터');
  assert.equal(OB.titleOf(200), '도감 완성 · 200종 도감왕');
  assert.equal(OB.nextTier(0).left, 10); assert.equal(OB.nextTier(45).left, 5); assert.equal(OB.nextTier(200), null);
  const b = OB.badge(23);
  assert.equal(b.count, 23); assert.equal(b.bp, 10115); assert.equal(b.pct, 1.15); assert.equal(b.title, '도감 신입 수집가'); assert.equal(b.next.name, '도감 견습 큐레이터');
  assert.ok(OB.badgeLine(23).includes('+1.15%') && OB.badgeLine(23).includes('도감 신입 수집가'));
  assert.ok(OB.badgeLine(200).includes('+10.00%') && OB.badgeLine(200).includes('200종 도감왕'));
});

test('combat.dexBp: 빈 도감(10000)·미지정은 기존 피해 그대로, 종이 늘면 피해가 오른다', () => {
  const base = { level: 30, A: { grade: 1, rank: 2, job: 1 }, B: { grade: 0, rank: 1, job: 0 }, gearLv: 5 };
  const h0 = hitFor(base, 4, false, true);
  assert.equal(hitFor({ ...base, dexBp: 10000 }, 4, false, true), h0);     // +0% 대조군
  const h50 = hitFor({ ...base, dexBp: OB.bonusBp(50) }, 4, false, true);
  const h200 = hitFor({ ...base, dexBp: OB.bonusBp(200) }, 4, false, true);
  assert.ok(h50 > h0 && h200 > h50, `${h0} < ${h50} < ${h200}`);
  assert.ok(Math.abs(h200 / h0 - 1.10) < 0.01, (h200 / h0).toFixed(4));  // 200종 +10%
  assert.ok(Math.abs(h50 / h0 - 1.025) < 0.01, (h50 / h0).toFixed(4));   // 50종 +2.5%
  // 기존 Lv.5 번개 43 불변
  assert.equal(hitFor({ level: 5, A: { grade: 0, rank: 0, job: 0 }, B: null, gearLv: 1 }, 4, false, true), 43);
  // 전투 틱 합산: dexBp 가 있으면 200종 +10% 틱 피해가 커진다 · newRound 는 그대로 동작
  const sum8 = p => { let s = 0; for (let k = 1; k <= 8; k++) s += hitFor(p, k, true, false); return s; };
  const p0 = { ...base }, p1 = { ...base, dexBp: 11000 };
  assert.ok(Math.abs(sum8(p1) / sum8(p0) - 1.10) < 0.02, sum8(p1) + ' vs ' + sum8(p0));
  assert.equal(newRound(1, [p1]).done, false);
});

// ── 2) 아침 종가 개봉식
test('morning: 밤사이 확정 종가(직전→당일) · ×3 등가 · 알/로켓/껍데기 · 수익 3종목 이상 피버 15초', () => {
  const rows = MO.overnightRows(charts.items, ['NVDA', 'SOXL', 'TSLA', 'KO'], { NVDA: '엔비디아' });
  assert.equal(rows.length, 4);
  const nv = rows[0];
  const it = charts.items.NVDA, n = it.d.length;
  assert.equal(nv.prevP, it.p[n - 2]); assert.equal(nv.curP, it.p[n - 1]); assert.equal(nv.day, it.d[n - 1]);
  assert.ok(Math.abs(nv.chg - ((it.p[n - 1] / it.p[n - 2] - 1) * 100)) < 0.01);
  assert.ok(Math.abs(nv.chg3 - (Math.max(0, 1 + 3 * nv.chg / 100) - 1) * 100) < 0.02);
  assert.equal(nv.name, '엔비디아');
  // 인위 데이터로 경계 판정
  const mk = (p1, p2) => ({ d: ['261221', '261222'], p: [p1, p2] });
  const up = MO.overnightRows({ NVDA: mk(100, 102) }, ['NVDA'])[0];
  assert.equal(up.kind, 'rocket'); assert.equal(up.chg, 2); assert.equal(up.chg3, 6); assert.equal(up.up, true);   // +2% → ×3 +6% ≥ 5% → 로켓
  const egg = MO.overnightRows({ NVDA: mk(100, 100.5) }, ['NVDA'])[0];
  assert.equal(egg.kind, 'egg'); assert.equal(egg.chg3, 1.5);
  const dn = MO.overnightRows({ NVDA: mk(100, 96) }, ['NVDA'])[0];
  assert.equal(dn.kind, 'shell'); assert.equal(dn.chg3, -12);
  // 수익 3종목 이상 → 피버(15초) · 2종목이면 아님
  const f3 = MO.summaryOf([up, up, egg, dn]);
  assert.equal(f3.winners, 3); assert.equal(f3.fever, true); assert.equal(f3.feverSec, 15);
  const f2 = MO.summaryOf([up, egg, dn]);
  assert.equal(f2.winners, 2); assert.equal(f2.fever, false);
  // ×3 하루 −100% 이하는 0으로 잘림(확정 2 정합)
  const crash = MO.overnightRows({ NVDA: mk(100, 60) }, ['NVDA'])[0];
  assert.equal(crash.chg3, -100);
  // 하루 1회 제안: 보유 있고 마지막 개봉일과 다른 거래일일 때만
  const held = ['NVDA', 'SOXL']; const day = MO.latestDay(charts.items, held);
  assert.equal(MO.isOfferable(charts.items, held, ''), true);
  assert.equal(MO.isOfferable(charts.items, held, day), false);
  assert.equal(MO.isOfferable(charts.items, [], ''), false);
  const acc = newAccount('u');
  MO.markOpened(acc, day, 123);
  assert.equal(acc.morningOpen.last, day); assert.equal(acc.morningOpen.count, 1);
  assert.equal(MO.isOfferable(charts.items, held, MO.stateOf(acc).last), false);
  assert.ok(MO.resultLine(up).includes('NVDA') && MO.resultLine(up).includes('+2.00%'));
});

// ── 3) 차트 위 평단선 베기
test('avgline: 평단선 상향 돌파(반짝임)·위 유지·아래(차분)·없음 상태', () => {
  assert.equal(CH.statusOf(100, 0, 99).state, 'none');
  const bo = CH.statusOf(101, 100, 98);
  assert.equal(bo.state, 'breakout'); assert.equal(bo.label, '평단선 돌파!'); assert.equal(bo.sparkle, true);
  assert.ok(Math.abs(bo.distPct - 1) < 1e-9);
  const above = CH.statusOf(103, 100, 101);
  assert.equal(above.state, 'above'); assert.equal(above.sparkle, false);
  const below = CH.statusOf(97, 100, 99);
  assert.equal(below.state, 'below'); assert.equal(below.label, '평단선 아래'); assert.equal(below.sparkle, false);
  assert.ok(Math.abs(below.distPct + 3) < 1e-9);
  // 경계: 종가 == 평단 은 위(돌파 아님, 직전이 아래면 돌파)
  assert.equal(CH.statusOf(100, 100, 100).state, 'above');
  assert.equal(CH.statusOf(100, 100, 99.9).state, 'breakout');
  const ch = CH.buildChart(charts.items.NVDA.p, 140, { w: 300, h: 118 });
  assert.equal(ch.series.length, CH.CHART_N); assert.ok(ch.avgY > 0 && ch.avgY < 118);
  assert.ok(ch.points.every(([x, y]) => x >= 10 && x <= 290 && y >= 10 && y <= 108));
  assert.equal(ch.lastPt[0], ch.points.at(-1)[0]);
  assert.equal(CH.buildChart([], 100), null);
});

test('avgline: 연습탄 3발(수량 1 고정 · 평단·평단·지정가) · 방패 약점 경로 자동 추천', () => {
  assert.deepEqual(CH.weakLevels(100, -1), [97, 94, 91]);
  assert.deepEqual(CH.weakLevels(100, 1), [103, 106, 109]);
  const p1 = CH.planShots({ avg: 100, cur: 99, limit: 92 });
  assert.equal(p1.ok, true); assert.equal(p1.shots.length, 3);
  assert.deepEqual(p1.shots.map(s => [s.n, s.qty, s.kind, s.target]), [[1, 1, '평단', 100], [2, 1, '평단', 100], [3, 1, '지정가 ↓', 92]]);
  assert.equal(p1.recommend, true); assert.deepEqual(p1.hits, [97, 94]); assert.ok(p1.text.includes('추천'));
  const p2 = CH.planShots({ avg: 100, cur: 99, limit: 98 });        // 약점 위(가까움) → 추천 아님
  assert.equal(p2.recommend, false); assert.equal(p2.hits.length, 0); assert.ok(!p2.text.includes('추천!'));
  const p3 = CH.planShots({ avg: 100, cur: 101, limit: 110 });      // 위쪽 경로
  assert.equal(p3.recommend, true); assert.deepEqual(p3.hits, [103, 106, 109]);
  assert.equal(p3.shots[2].kind, '지정가 ↑');
  const p4 = CH.planShots({ avg: 0, cur: 99, limit: 90 });
  assert.equal(p4.ok, false); assert.equal(p4.shots.length, 0);
  assert.equal(CH.presetLimit(100, -6), 94); assert.equal(CH.presetLimit(100, 3), 103);
  // 연습탄은 계산만 한다(입력 객체 불변)
  const inp = { avg: 100, cur: 99, limit: 90 }; CH.planShots(inp);
  assert.deepEqual(inp, { avg: 100, cur: 99, limit: 90 });
});

// ── 4) 배당락 해적단
test('dividend: 배당주 20종 · 다음 배당락일(3·6·9·12월 셋째 금요일) · 원금 변동 0', () => {
  assert.equal(DI.DIV_TICKERS.length, 20);
  assert.ok(DI.isDividend('SCHD') && DI.isDividend('KO') && DI.isDividend('JEPI') && !DI.isDividend('NVDA'));
  assert.equal(DI.dividendOf('NVDA'), null);
  assert.equal(DI.dividendOf('SCHD').yieldPct, 3.5);
  const exs = DI.exDatesOfYear(2026).map(t => { const d = new Date(t + DI.KST_MS); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCDay()]; });
  assert.deepEqual(exs.map(x => x.slice(1, 3)), [[3, 20], [6, 19], [9, 18], [12, 18]]);   // 셋째 금요일
  assert.ok(exs.every(x => x[3] === 5));
  const now = Date.UTC(2026, 11, 22, 12);     // 2026-12-22 KST
  const nx = DI.nextExDate(now);
  assert.equal(nx.key, '2027-03-19'); assert.equal(nx.label, '03/19'); assert.equal(nx.daysLeft, 87);
  const d22 = DI.dividendList(charts.items);
  assert.ok(d22.length >= 15 && d22.every(d => d.yieldPct > 0));
});

test('dividend raid: 추격/호위 택1 · 보스당 1회 · 상자 10개 = 체력 10%씩 · 이중 차감 방지 · 도주', () => {
  const pirate = {};
  const ex = '2027-03-19';
  assert.equal(DI.startRaid(pirate, 'NVDA', ex, 'chase').reason, 'not-dividend');
  assert.equal(DI.startRaid(pirate, 'SCHD', ex, 'xxx').reason, 'mode');
  const s1 = DI.startRaid(pirate, 'SCHD', ex, 'chase', 1000);
  assert.equal(s1.ok, true); assert.equal(s1.raid.bodyHp, 100); assert.equal(s1.raid.chests.length, 10);
  assert.equal(DI.startRaid(pirate, 'SCHD', ex, 'guard').reason, 'already');         // 보스당 1회
  const raid = s1.raid;
  const r1 = DI.openChest(raid, 0, () => 0.1);                                      // 0.1 < 0.5 → 회수
  assert.equal(r1.ok, true); assert.equal(r1.outcome, 'saved'); assert.equal(r1.bodyHp, 90); assert.equal(r1.opened, 1);
  const r1b = DI.openChest(raid, 0, () => 0.1);                                     // 같은 상자 재시도 → 차감 없음
  assert.equal(r1b.ok, false); assert.equal(r1b.reason, 'opened'); assert.equal(raid.bodyHp, 90);
  const r2 = DI.openChest(raid, 1, () => 0.9);                                      // 탈취
  assert.equal(r2.outcome, 'taken'); assert.equal(raid.bodyHp, 80);
  for (let i = 2; i < 10; i++) DI.openChest(raid, i, () => 0.2);
  assert.equal(raid.bodyHp, 0); assert.equal(raid.fled, true);
  assert.equal(DI.openChest(raid, 0, () => 0.2).reason, 'fled');
  assert.deepEqual(DI.raidSummary(raid), { opened: 10, left: 0, saved: 9, taken: 1, bodyHp: 0, fled: true, mode: 'chase' });
  // 호위는 회수 80% · 다른 배당락일이면 다시 1회 가능
  const s2 = DI.startRaid(pirate, 'SCHD', '2027-06-18', 'guard', 2000);
  assert.equal(s2.ok, true);
  assert.equal(DI.openChest(s2.raid, 0, () => 0.79).outcome, 'saved');              // 0.79 < 0.8
  assert.equal(DI.openChest(s2.raid, 1, () => 0.81).outcome, 'taken');
  assert.equal(DI.openChest(s2.raid, -1, () => 0.1).reason, 'range');
});

// ── 5) 주간 같은 차트전
test('contest: 주차 키(KST 월요일 시작) · 주간 시작 전 과거 5거래일 고정 차트 · 같은 weekKey 같은 차트', () => {
  const tue = Date.UTC(2026, 11, 22, 3);          // 2026-12-22 12:00 KST (화)
  assert.equal(CT.weekKeyKST(tue), '2026-W52');
  const ws = CT.weekStartKST(tue);
  assert.equal(new Date(ws + CT.KST_MS).toISOString().slice(0, 16), '2026-12-21T00:00');
  assert.equal(CT.weekKeyKST(Date.UTC(2026, 11, 20, 14, 59)), '2026-W51');   // 일 23:59 KST
  assert.equal(CT.weekKeyKST(Date.UTC(2026, 11, 20, 15, 0)), '2026-W52');    // 월 00:00 KST
  assert.equal(CT.weekStartOfKey('2026-W52'), ws);
  assert.equal(CT.weekKeyKST(Date.UTC(2025, 11, 29, 3)), '2026-W01');        // ISO 주 경계
  assert.equal(CT.weekKeyKST(Date.UTC(2026, 0, 1, 3)), '2026-W01');
  const r = CT.weekRangeKST(tue);
  assert.equal(r.startLabel, '2026-12-21'); assert.equal(r.endLabel, '2026-12-27');
  const cfg = CT.pickWeekChart(charts.items, '2026-W52', {});
  assert.ok(cfg && CT.CANDIDATES.includes(cfg.sym));
  assert.equal(cfg.days.length, 5); assert.equal(cfg.closes.length, 5);
  assert.ok(cfg.days.every(d => d < '261221'), '주간 시작 전 과거 차트만');   // 12/21 시작 전
  assert.equal(cfg.seed, 10000);
  assert.deepEqual(CT.pickWeekChart(charts.items, '2026-W52', {}), cfg);     // 공정: 같은 주 = 같은 차트
  assert.ok(Math.abs(cfg.benchPct - ((cfg.closes[4] / cfg.closes[0] - 1) * 100)) < 0.01);
});

test('contest: 가상 $10,000 · 매수/매도 · 다음 거래일 · 제출(공식 3회 최고) · 랭킹 보드(내 기록 vs 기준선)', () => {
  const cfg = CT.pickWeekChart(charts.items, '2026-W52', {});
  const run = CT.newRun(cfg);
  assert.equal(run.cash, 10000); assert.equal(run.qty, 0); assert.equal(run.day, 0);
  assert.equal(CT.trade(run, cfg, 'sell', 100).reason, 'qty');
  const b = CT.trade(run, cfg, 'buy', 100);
  assert.equal(b.ok, true); assert.ok(run.qty > 0); assert.ok(run.cash < 1);
  assert.ok(CT.nextDay(run, cfg).ok); assert.equal(run.day, 1);
  const s = CT.trade(run, cfg, 'sell', 50);
  assert.equal(s.ok, true); assert.ok(run.cash > 0);
  assert.equal(CT.nextDay(run, cfg).ok, true); assert.equal(CT.nextDay(run, cfg).ok, true); assert.equal(CT.nextDay(run, cfg).ok, true);
  assert.equal(CT.nextDay(run, cfg).reason, 'last-day');                     // 5거래일 고정
  const ev = CT.evaluate(run, cfg);
  assert.equal(ev.days, 5); assert.equal(ev.trades, 2);
  assert.equal(ev.returnPct, +((ev.equity / 10000 - 1) * 100).toFixed(2));
  // 제출: 공식 3회까지, 4회째는 연습
  const acc = newAccount('u');
  const r1 = CT.submitRun(acc, cfg, CT.newRun(cfg), 'break', 1000);          // 안 사고 버티기 → 0%
  assert.equal(r1.official, true); assert.equal(r1.record.returnPct, 0); assert.equal(r1.left, 2);
  assert.equal(acc.contest.week, cfg.week);
  const r2 = CT.submitRun(acc, cfg, run, 'guard', 2000);
  assert.equal(r2.official, true); assert.equal(r2.left, 1);
  const r3 = CT.submitRun(acc, cfg, run, 'break', 3000); assert.equal(r3.left, 0);
  const r4 = CT.submitRun(acc, cfg, run, 'break', 4000);
  assert.equal(r4.official, false); assert.equal(r4.left, 0); assert.equal(acc.contest.subs.length, 3); assert.equal(acc.contest.practice, 1);
  const best = CT.bestOf(acc.contest.subs);
  assert.equal(best.returnPct, Math.max(0, ev.returnPct));
  // 보드: 내 최고 + 예시 3명 + 기준선 · 동점 공동 순위 · 참가 30명 미만
  const bd = CT.board(acc, cfg, '개미');
  assert.equal(bd.mine.returnPct, best.returnPct); assert.equal(bd.examples.length, 3); assert.equal(bd.participants, 1);
  assert.equal(bd.lessThan30, true); assert.ok(bd.stamp); assert.equal(bd.benchPct, cfg.benchPct);
  assert.ok(bd.rows.every(r => r.example || r.me)); assert.ok(bd.rows.every(r => r.rank >= 1));
  assert.deepEqual(CT.examplesFor(cfg), CT.examplesFor(cfg));
  // 100% 매수 후 버티면 기준선과 같다
  const r5 = CT.newRun(cfg); CT.trade(r5, cfg, 'buy', 100); const ev5 = CT.evaluate(r5, cfg);
  assert.ok(Math.abs(ev5.returnPct - cfg.benchPct) < 0.05, ev5.returnPct + ' vs ' + cfg.benchPct);
  // 다른 주면 기록 초기화(주간)
  const cfg2 = CT.pickWeekChart(charts.items, '2026-W51', {});
  const st2 = CT.stateOf(acc, cfg2.week);
  assert.equal(st2.subs.length, 0); assert.equal(st2.week, '2026-W51');
});

// ── 6) 옷장/패스 + 손실 직후 가드
test('wardrobe: 무료 시착(결제 없음) · 예정가 3상품 · 비매품 업적 구별 · 패스 8칸/48시간/16일', () => {
  assert.equal(W.PRODUCTS.length, 3);
  assert.deepEqual(W.PRODUCTS.map(p => [p.name, p.priceKr]), [['여의도 퇴근길', 2900], ['대표 용병 출근복', 4900], ['도시 수집 패스', 5900]]);
  assert.ok(W.PAY_NOTE.includes('결제 미연결'));
  assert.equal(W.ITEMS.filter(i => i.product === 'earned').length, 2);         // 입상 테두리·100단계 황제 표식은 구매 불가
  assert.ok(W.ITEMS.filter(i => i.product === 'earned').every(i => W.priceLabel(i).includes('비매품')));
  const acc = newAccount('u'); upgrade(acc);
  const l0 = W.lookOf(acc);
  assert.deepEqual(l0, W.DEFAULT_LOOK);
  const l1 = W.tryOn(acc, 'hat_yeouido');
  assert.equal(l1.hat, 'hat_yeouido'); assert.equal(acc.look.hat, 'hat_yeouido');
  assert.equal(W.tryOn(acc, 'nope'), null);
  assert.equal(W.tryOn(acc, 'frame_rank').frame, 'frame_rank');              // 업적 비매품도 미리보기(시착)만 가능
  assert.ok(W.priceLabel(W.itemById('hat_yeouido')).includes('2,900원'));
  assert.equal(W.priceLabel(W.itemById('hat_basic')), '무료');
  // 패스: 선택 0칸 → 48시간마다 1칸 → 16일 완성
  const t0 = 1_000_000_000;
  assert.equal(W.passUnlocked(0, t0), 0);
  W.startPassPreview(acc, '여의도 야경', t0);
  assert.equal(W.passUnlocked(t0, t0), 0);
  assert.equal(W.passUnlocked(t0, t0 + W.PASS_STEP_MS), 1);
  assert.equal(W.passUnlocked(t0, t0 + 8 * W.PASS_STEP_MS), 8);
  assert.equal(W.passUnlocked(t0, t0 + W.PASS_SLOTS * W.PASS_STEP_MS), 8);
  assert.equal(W.PASS_SLOTS * W.PASS_STEP_MS, 16 * 86400000);                // 16일 완성
  const pb = W.passBoard(acc, t0 + 5 * W.PASS_STEP_MS);
  assert.equal(pb.unlocked, 5); assert.equal(pb.slots.filter(s => s.free).length, 4); assert.equal(pb.slots.filter(s => !s.free).length, 4);
  assert.equal(pb.slots.slice(0, 5).every(s => s.open), true); assert.equal(pb.slots[5].open, false);
});

test('loss guard: 손실 매도·당일 큰 손실(−$50)·−100% 청산 → 같은 날 가드 · 다음 날/이익 매도는 해제 · 추천 배너 금지', () => {
  const acc = newAccount('u'); upgrade(acc);
  const D = '2026-12-22', D2 = '2026-12-23';
  assert.equal(W.guardActive(acc, D), false); assert.equal(W.guardOf(acc, D), null);
  W.noteFill(acc, 'BUY', -50_000_000n, D, 100);                              // 매수는 가드 아님
  assert.equal(W.guardActive(acc, D), false);
  W.noteFill(acc, 'SELL', 5_000_000n, D, 200);                               // 이익 매도 → 가드 아님
  assert.equal(W.guardActive(acc, D), false);
  const g1 = W.noteFill(acc, 'SELL', -1_000_000n, D, 300);                   // −$1 손실 매도
  assert.equal(g1.kind, 'loss-sell'); assert.equal(W.guardActive(acc, D), true);
  assert.equal(W.guardOf(acc, D).label, '방금 손실 매도');
  assert.equal(W.guardActive(acc, D2), false);                               // 다음 날 자동 해제
  W.clearGuard(acc);
  W.noteFill(acc, 'SELL', -30_000_000n, D, 400); W.noteFill(acc, 'SELL', -25_000_000n, D, 500);   // 누적 −$55
  assert.equal(acc.lossGuard.kind, 'big-day'); assert.equal(acc.dayPnl.realizedMu, '-51000000');
  assert.ok(W.GUARD_TEXT.includes('직접') && W.GUARD_TEXT.includes('무료 시착'));
  W.clearGuard(acc);
  W.liquidated(acc, D, 600, 'SOXL');
  assert.equal(acc.lossGuard.kind, 'liquidation'); assert.equal(W.guardOf(acc, D).label, '−100% 청산 직후');
  // 새 날 dayPnl 초기화
  W.noteFill(acc, 'SELL', -10_000_000n, D2, 700);
  assert.equal(acc.dayPnl.day, D2); assert.equal(acc.dayPnl.realizedMu, '-10000000');
});

test('account: 3단계 선택 필드(morningOpen·contest·pirate·look·pass·lossGuard·dayPnl) 보강 · 기존 값 보존', () => {
  const a = upgrade({ ...newAccount('u'), morningOpen: undefined, contest: undefined, pirate: undefined, look: undefined, pass: undefined, lossGuard: undefined, dayPnl: undefined });
  assert.deepEqual(a.morningOpen, { last: '', at: 0, count: 0 });
  assert.equal(a.contest, null); assert.deepEqual(a.pirate, {}); assert.equal(a.lossGuard, null);
  assert.equal(a.look.hat, 'hat_basic'); assert.deepEqual(a.pass, {});
  assert.deepEqual(a.dayPnl, { day: '', realizedMu: '0' });
  const b = upgrade({ ...newAccount('u'), look: { hat: 'hat_yeouido' }, lossGuard: { day: '2026-12-22', kind: 'loss-sell' } });
  assert.equal(b.look.hat, 'hat_yeouido'); assert.equal(b.look.frame, 'frame_basic');
  assert.equal(b.lossGuard.kind, 'loss-sell');
  // 로스터 데이터에 배당주가 실제로 존재한다
  const divInRoster = roster.roster.filter(u => u.sector_key === 'dividend' || (u.sector || '').includes('배당'));
  assert.ok(divInRoster.length >= 30);
  assert.ok(divInRoster.some(u => DI.isDividend(u.ticker)));
});
