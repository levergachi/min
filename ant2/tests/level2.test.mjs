// 2단계(p2-9) 규칙: 확정 4 배수 레버 · 일괄 합성(연쇄) · 목표 예약 소환 · 200종 도감/편성 전투 보정
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as MG from '../shared/merge3.js?v=p2-9';
import * as LV from '../shared/lever.js';
import * as RS from '../shared/reserve.js';
import * as SQ from '../shared/squad.js';
import { hitFor, newRound, stepSecond, squadShieldOf } from '../shared/combat.js';
import { newAccount, upgrade } from '../shared/account.js';

const roster = JSON.parse(fs.readFileSync(new URL('../data/roster.json', import.meta.url), 'utf8'));
const byT = Object.fromEntries(roster.roster.map(u => [u.ticker, u]));
const loaded = MG.loadRoster(roster);
const seqRng = vals => { let i = 0; return () => vals[i++ % vals.length]; };

test('level2: 로스터 200종 확장 데이터(모티브·섹터·역할) 로드 문제 0', () => {
  assert.deepEqual(loaded, []);
  assert.equal(roster.roster.length, 200);
  assert.ok(roster.roster.every(u => u.cname && u.motif && u.sector && u.role && u.grade));
  assert.equal(new Set(roster.roster.map(u => u.grade)).size, 11);
  assert.equal(roster.roster.filter(u => u.is_etf).length, 20);
});

test('lever: 해금 Lv(1/5/12/20/30)·확률 합 100·기대 1.25배·×n = 가방 n개 묶음', () => {
  assert.deepEqual(LV.LEVERS.map(l => [l.n, l.lv]), [[1, 1], [2, 5], [3, 12], [5, 20], [10, 30]]);
  for (const L of LV.LEVERS) {
    assert.equal(Object.values(L.p).reduce((s, x) => s + x, 0), 100, '×' + L.n + ' 합 100');
    assert.ok(Math.abs(LV.meanMul(L) - 1.25) < 1e-12, '×' + L.n + ' 기대 1.25');
    assert.equal(LV.leverCost(L.n), 120 * L.n);
    assert.equal(LV.expectedBags(L.n), L.n * 1.25);
    assert.equal(LV.maxBags(L.n), L.n * 20);
  }
  assert.equal(LV.leverUnlocked(1, 1), true);
  assert.equal(LV.leverUnlocked(2, 4), false); assert.equal(LV.leverUnlocked(2, 5), true);
  assert.equal(LV.leverUnlocked(3, 11), false); assert.equal(LV.leverUnlocked(3, 12), true);
  assert.equal(LV.leverUnlocked(5, 19), false); assert.equal(LV.leverUnlocked(5, 20), true);
  assert.equal(LV.leverUnlocked(10, 29), false); assert.equal(LV.leverUnlocked(10, 30), true);
  // 경계: ×1 은 파산 0%, ×10 은 파산 10%
  assert.equal(LV.rollLever(1, () => 0).outcome, 'normal');
  assert.equal(LV.rollLever(1, () => 0.86).outcome, 'big');
  assert.equal(LV.rollLever(1, () => 0.91).outcome, 'jack');
  assert.equal(LV.rollLever(1, () => 0.92).outcome, 'bomb');
  assert.equal(LV.rollLever(1, () => 0.999).outcome, 'bomb');
  assert.equal(LV.rollLever(10, () => 0.51).outcome, 'big');
  assert.equal(LV.rollLever(10, () => 0.64).outcome, 'big');
  assert.equal(LV.rollLever(10, () => 0.659).outcome, 'jack');
  assert.equal(LV.rollLever(10, () => 0.66).outcome, 'bomb');
  assert.equal(LV.rollLever(10, () => 0.90).outcome, 'bust');
  assert.equal(LV.rollLever(10, () => 0.999).outcome, 'bust');
});

test('lever: 가방 → 소환 횟수·폭탄 반 가방 60G 환급·잭팟 ×10 200회 반영·파산 0회', () => {
  assert.deepEqual(LV.splitBags(10), { pulls: 10, refundG: 0 });
  assert.deepEqual(LV.splitBags(0.5), { pulls: 0, refundG: 60 });
  assert.deepEqual(LV.splitBags(2.5), { pulls: 2, refundG: 60 });
  assert.deepEqual(LV.splitBags(0), { pulls: 0, refundG: 0 });
  // ×10 잭팟(65~66%) → 200회 소환(100회 청크 2번) · 소환 카운터 200
  { const col = MG.newCollection(); let k = 0; const rng = () => (k++ === 0 ? 0.655 : ((k * 0.137) % 1));
    const r = LV.pullLever(col, 1, 10, rng);
    assert.equal(r.outcome, 'jack'); assert.equal(r.pulls, 200); assert.equal(r.got.length, 200); assert.equal(col.c, 200); assert.equal(r.refundG, 0); }
  // ×3 폭탄(80~96%) → 1.5가방 = 1회 소환 + 60G 환급
  { const col = MG.newCollection(); let j = 0; const rng = () => (j++ === 0 ? 0.80 : ((j * 0.31) % 1));
    const r = LV.pullLever(col, 1, 3, rng);
    assert.equal(r.outcome, 'bomb'); assert.equal(r.pulls, 1); assert.equal(r.refundG, 60); assert.equal(r.got.length, 1); assert.equal(col.c, 1); }
  // ×10 파산(90~100%) → 0회
  { const col = MG.newCollection(); let m = 0; const rng = () => (m++ === 0 ? 0.95 : 0.1);
    const r = LV.pullLever(col, 1, 10, rng);
    assert.equal(r.outcome, 'bust'); assert.equal(r.pulls, 0); assert.equal(r.got.length, 0); assert.equal(col.c, 0); }
  assert.equal(LV.leverTitle(LV.newLeverStat()), '');
  assert.ok(LV.leverTitle({ rolls: 3, jack: 1, bomb: 3, bust: 3 }).includes('잭팟 사냥꾼'));
  assert.ok(LV.leverTitle({ rolls: 3, jack: 0, bomb: 3, bust: 3 }).includes('빈털터리 개미'));
});

test('bulk: 일괄 합성 미리보기(최소) → 연쇄 승급 → 신화 제외 · 보호 유지 · 카운터 제외', () => {
  const col = MG.newCollection();
  col.own.SITM = 7; col.own.GIS = 7; col.own.RXRX = 5; col.own.ALAB = 4; col.own.NVDA = 4;
  col.lock = ['GIS']; col.out = { RXRX: 1 };
  const pv = MG.bulkPreview(col);
  assert.equal(pv.total, 4, JSON.stringify(pv));                       // F 3회(SITM 2·RXRX 1) + E 1회(ALAB)
  assert.equal(pv.rows[0].grade, 'F'); assert.equal(pv.rows[0].next, 'E'); assert.equal(pv.rows[0].times, 3);
  assert.equal(pv.rows[1].grade, 'E'); assert.equal(pv.rows[1].times, 1);
  assert.equal(col.own.SITM, 7);                                        // 미리보기는 상태 불변
  let n = 0; const rng = () => ((n++ * 0.173) % 1);
  const res = MG.bulkMerge(col, rng);
  assert.ok(res.total >= 4, '연쇄는 미리보기 이상');
  assert.equal(res.results.length, res.total);
  assert.equal(Object.values(res.byGrade).reduce((s, x) => s + x, 0), res.total);
  assert.equal(col.own.NVDA, 4);                                        // 신화는 재료로 쓰지 않는다
  assert.equal(col.own.GIS, 7);                                         // 잠금은 전부 보호
  assert.ok((col.own.RXRX || 0) >= 1);                                  // 출전 1기 보호
  for (const g of MG.BULK_GRADES) assert.equal(MG.mergePreview(col, g).times, 0, g + ' 여분이 남으면 안 됨');
  assert.equal(col.c, 0);                                               // 합성은 소환 카운터 제외
  // 출전 보호: 출전 2기가 있으면 2기 보호
  const c2 = MG.newCollection(); MG.giveCopies(c2, 'GIS', 4); MG.setDeployed(c2, ['GIS', 'GIS']);
  assert.equal(MG.keepOf(c2, 'GIS'), 2);
});

test('reserve: 한도(최초 10 → 이후 30)·목표 판정·7회째 달성 시 7회만·부족 시 대기·이미 합성 가능 0회', () => {
  const rsv = RS.newReserveState();
  assert.equal(RS.limitFor(rsv), 10);
  const c0 = MG.newCollection(); c0.own.SITM = 4;
  assert.equal(RS.canStart(c0, rsv, 'MERGE').reason, 'already');         // 이미 합성 가능 → 0회 종료
  // 미보유 목표: 빈 도감 → 첫 소환부터 NEW → 1회에 정지
  const col = MG.newCollection();
  assert.equal(RS.startReserve(rsv, col, 'NEW', 10).ok, true);
  assert.equal(rsv.limit, 10);
  const t1 = RS.reserveTick(rsv, col, 1, 5000, seqRng([0.1, 0.2]));
  assert.equal(rsv.state, 'goal'); assert.equal(rsv.used, 1); assert.equal(rsv.spent, 120); assert.equal(rsv.done, true); assert.equal(t1.spent, 120);
  // 이후 예약은 30회 선택 가능
  const c1 = MG.newCollection(); const s2 = RS.startReserve(rsv, c1, 'S', 30);
  assert.equal(s2.ok, true); assert.equal(rsv.limit, 30);
  RS.stopReserve(rsv); assert.equal(rsv.state, 'stopped');
  // S 이상 목표: 7회째에 S → 7회분만 차감
  const c2 = MG.newCollection(); const r2 = RS.newReserveState(); r2.done = true;
  assert.equal(RS.startReserve(r2, c2, 'S', 30).ok, true); assert.equal(r2.limit, 30);
  const vals = []; for (let i = 0; i < 6; i++) vals.push(0.1, 0.1); vals.push(0.97, 0.1); for (let i = 0; i < 30; i++) vals.push(0.1, 0.1);
  const t2 = RS.reserveTick(r2, c2, 1, 120 * 30, seqRng(vals));
  assert.equal(r2.state, 'goal'); assert.equal(r2.used, 7); assert.equal(r2.spent, 840); assert.equal(t2.spent, 840); assert.equal(c2.c, 7);
  assert.equal(r2.pulls, undefined); assert.ok(r2.got.some(p => p.grade === 'S'));
  // 부족 시 자동 충전 없이 대기
  const c3 = MG.newCollection(); const r3 = RS.newReserveState();
  assert.equal(RS.startReserve(r3, c3, 'S', 10).ok, true);
  const t3 = RS.reserveTick(r3, c3, 1, 100, seqRng([0.1, 0.1, 0.1, 0.1]));
  assert.equal(r3.state, 'run'); assert.equal(r3.used, 0); assert.equal(t3.spent, 0); assert.equal(t3.changed, false);
  // 한도 소진: S가 안 나오면 10회에서 'limit' 정지(이미 지급된 만큼만 차감)
  const t4 = RS.reserveTick(r3, c3, 1, 120 * 50, seqRng([0.1, 0.123456]));
  assert.equal(r3.state, 'limit'); assert.equal(r3.used, 10); assert.equal(t4.spent, 1200); assert.equal(r3.done, true);
  // 합성 가능 목표: 같은 F 4기가 모이면 정지(4회)
  const c4 = MG.newCollection(); const r4 = RS.newReserveState();
  assert.equal(RS.startReserve(r4, c4, 'MERGE', 10).ok, true);
  RS.reserveTick(r4, c4, 1, 120 * 10, seqRng([0.1, 0.001]));
  assert.equal(r4.state, 'goal'); assert.equal(r4.used, 4);
});

test('squad: 역할→슬롯 · 원탭 자동 최적 편성 · 스탯 · 전투/골드 반영 · 출전 저장', () => {
  assert.equal(SQ.slotOfRole('딜러 · 광역 폭딜'), 'atk'); assert.equal(SQ.slotOfRole('돌진 · 전기차 폭주'), 'atk');
  assert.equal(SQ.slotOfRole('탱커 · 시리얼 방패'), 'tank'); assert.equal(SQ.slotOfRole('브루저 · 지수 수호'), 'tank');
  assert.equal(SQ.slotOfRole('서포터 · 정화/수리'), 'gold'); assert.equal(SQ.slotOfRole('버퍼 · 전력 증폭'), 'gold');
  assert.equal(SQ.slotOfRole('힐러 · 종합 회복'), 'sup'); assert.equal(SQ.slotOfRole('디버퍼 · 약점 분석'), 'sup');
  const goldUnit = roster.roster.find(u => SQ.slotOfRole(u.role) === 'gold' && u.grade === 'C');
  const col = MG.newCollection();
  MG.giveCopies(col, 'SITM', 1); MG.giveCopies(col, 'ALAB', 2); MG.giveCopies(col, 'GIS', 4); MG.giveCopies(col, 'RXRX', 1); MG.giveCopies(col, goldUnit.ticker, 1);
  const auto = SQ.autoSquad(col, byT);
  assert.equal(auto.atk, 'ALAB');    // E 2기(초월1) = 전투력 3 > SITM(F) 1
  assert.equal(auto.tank, 'GIS'); assert.equal(auto.gold, goldUnit.ticker); assert.equal(auto.sup, 'RXRX');
  const stats = SQ.statsOf(auto, col, byT);
  assert.equal(stats.count, 4);
  assert.equal(stats.atkBp, 10000 + 300 * 3 + 100 * 1);       // 공격 power 3 → +9%, 지원 power 1 → +1%
  assert.equal(stats.shield, 1 + Math.floor(SQ.unitPower(byT.GIS, 4) / 2));   // 탱커 GIS 4기(초월2) → 전투력 3 → +2 (최대 +8)
  assert.equal(stats.goldBp, 10000 + 100 * SQ.unitPower(byT[goldUnit.ticker], 1));
  assert.ok(stats.power > 100);
  // 전투: 같은 유닛이라도 편성 공격 보정이 있으면 피해가 크다 · 빈 편성은 기존 값 그대로
  const base = { level: 5, A: { grade: 0, rank: 0, job: 0 }, B: null, gearLv: 1 };
  const noSq = hitFor(base, 4, false, true);
  assert.equal(noSq, 43);
  const withSq = hitFor({ ...base, squad: { atkBp: stats.atkBp, shield: stats.shield } }, 4, false, true);
  assert.ok(withSq > noSq && withSq <= Math.ceil(noSq * stats.atkBp / 10000), withSq + ' vs ' + noSq);
  assert.equal(SQ.goldGain(10, 10000), 10);
  assert.equal(SQ.goldGain(10, stats.goldBp), Math.floor(10 * stats.goldBp / 10000));
  assert.equal(squadShieldOf([base]), 0);
  // 누수: 방벽 12 + 용병 방패 5 → 요새 피해 감소(40−12=28 → 40−12−5=23)
  const p0 = { level: 1, A: null, B: { grade: 0, rank: 0, job: 2 }, gearLv: 0 };
  const p1 = { ...p0, squad: { atkBp: 10000, shield: 5 } };
  const r1 = newRound(125, [p0]), r2 = newRound(125, [p1]);
  let l1 = 0, l2 = 0;
  for (let i = 0; i < 8; i++) { const e1 = stepSecond(r1, [p0], () => false).find(x => x.type === 'leak'); if (e1) l1 = e1.loss; const e2 = stepSecond(r2, [p1], () => false).find(x => x.type === 'leak'); if (e2) l2 = e2.loss; }
  assert.equal(l1, 28); assert.equal(l2, 23);
  // 출전 저장(압축 → 복원) · 보호 집합(출전)
  MG.setDeployed(col, SQ.squadList(auto));
  assert.equal(Object.keys(col.out).length, 4);
  const un = MG.unpackCollection(MG.packCollection(col));
  assert.deepEqual(un.out, col.out);
  assert.deepEqual(SQ.squadFromOut(un, byT), auto);
});

test('account: 2단계 선택 필드(lever·rsv) 보강 · 기존 값 보존', () => {
  const a = upgrade({ ...newAccount('u'), lever: undefined, rsv: undefined });
  assert.deepEqual(a.lever, { rolls: 0, normal: 0, big: 0, jack: 0, bomb: 0, bust: 0 });
  assert.equal(a.rsv, null);
  const b = upgrade({ ...newAccount('u'), lever: { rolls: 3 } });
  assert.equal(b.lever.rolls, 3);
});
