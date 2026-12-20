// node --test tests/*.test.mjs  (ant2 폴더에서)
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveSpin, lineMask, MODES, lineOdds, gradeOf } from '../shared/slot.js';
import { groupHp, hitFor, newRound, stepSecond, nextWave, shieldOf } from '../shared/combat.js';
import { newAccount } from '../shared/account.js';
import * as E from '../shared/economy.js';
import { toWorld, toScreen, gesture } from '../shared/camera.js';
import { seedDropForWave, investBuff } from '../shared/invest.js';

// ── 슬롯 (구현지시서 Phase 3 벡터를 Phase 1 로컬 판정에 선적용)
test('AAABBBCCC miss=2 → mask 7, 중앙 B 텐배거 + 일반 A/B/C, miss 0', () => {
  const r = resolveSpin('AAABBBCCC', 0, 2);
  assert.equal(r.mask, 7);
  assert.deepEqual(r.center, { sym: 'B', grade: 3, cause: 'jackpot' });
  assert.deepEqual(r.items.slice(1).map(i => i.sym + i.grade), ['A0', 'B0', 'C0']);
  assert.equal(r.miss, 0);
});
test('ABCABCABC miss=0 roll=0 → 세로만 맞음, mask 0, 중앙 B 일반, miss 1', () => {
  const r = resolveSpin('ABCABCABC', 0, 0);
  assert.equal(r.mask, 0); assert.equal(r.items.length, 1);
  assert.deepEqual(r.center, { sym: 'B', grade: 0, cause: 'natural' }); assert.equal(r.miss, 1);
});
test('ABCACBBCA miss=39 → 중앙 C를 A 텐배거로, 판 그림 유지, miss 0', () => {
  const r = resolveSpin('ABCACBBCA', 0, 39);
  assert.deepEqual(r.center, { sym: 'A', grade: 3, cause: 'pity' });
  assert.equal(r.board.join(''), 'ABCACBBCA'); assert.equal(r.miss, 0);
});
test('같은 판 miss=0 roll=9999 → 자연 텐배거 코일', () => {
  const r = resolveSpin('ABCACBBCA', 9999, 0);
  assert.deepEqual(r.center, { sym: 'C', grade: 3, cause: 'natural' }); assert.equal(r.miss, 0);
});
test('등급 경계 0/6999/7000/9299/9300/9949/9950/9999', () => {
  assert.deepEqual([0, 6999, 7000, 9299, 9300, 9949, 9950, 9999].map(gradeOf), [0, 0, 1, 1, 2, 2, 3, 3]);
});
test('19,683판 전수 열거: 가중치 합 100^9, 기본 3줄 0.001838265625, 이항식 일치', () => {
  for (const [mode, m] of Object.entries(MODES)) {
    const w = m.w.map(BigInt); const tot = [0n, 0n, 0n, 0n]; let all = 0n, n = 0;
    const b = new Array(9);
    for (let code = 0; code < 19683; code++) {
      let c = code, wt = 1n;
      for (let i = 0; i < 9; i++) { const s = c % 3; c = (c - s) / 3; b[i] = 'ABC'[s]; wt *= w[s]; }
      const k = ((lineMask(b) & 1) + ((lineMask(b) >> 1) & 1) + ((lineMask(b) >> 2) & 1));
      tot[k] += wt; all += wt; n++;
    }
    assert.equal(n, 19683); assert.equal(all, 100n ** 9n);
    // 이항식과 유리수 비교: q = (a³+b³+c³)/10^6
    const q = w.reduce((s, x) => s + x ** 3n, 0n), Q = 10n ** 6n, C = [1n, 3n, 3n, 1n];
    for (let k = 0; k < 4; k++) assert.equal(tot[k], C[k] * q ** BigInt(k) * (Q - q) ** BigInt(3 - k), mode + ' k=' + k);   // Q³ = 100⁹
    if (mode === 'base') assert.equal(Number(tot[3]) / 1e18, 0.001838265625);
  }
  assert.ok(Math.abs(lineOdds('base').k[3] - 0.001838265625) < 1e-15);
});

// ── 전투
const solo = L => ({ level: L, A: null, B: null, gearLv: 0 });
const run = (wave, parts, crit = () => false) => { const r = newRound(wave, parts); const ev = []; while (!r.done) ev.push(...stepSecond(r, parts, crit)); return { r, ev }; };
test('Lv.1 단독 1파: 64HP, 무리마다 7번째 타격으로 처치, 3무리 방어', () => {
  assert.equal(groupHp(1, [1], false), 64);
  const { r, ev } = run(1, [solo(1)]);
  assert.deepEqual(ev.filter(e => e.type === 'kill').map(e => e.t), [7, 15, 23]);
  assert.equal(r.baseHp, 100); assert.equal(r.result, 'win');
});
test('같은 편성 5파: 보스 80HP가 8번째 타격에 소멸, 누수 0', () => {
  assert.equal(groupHp(5, [1], true), 80);
  const { r, ev } = run(5, [solo(1)]);
  assert.equal(ev.find(e => e.type === 'kill' && e.boss).t, 24); assert.equal(r.leaks.length, 0);
});
test('Lv.1 + Lv.5의 6파 일반 무리 145HP', () => assert.equal(groupHp(6, [1, 5], false), 145));
test('Lv.5 일반 번개 rank0 + 코일1, 4틱 치명 → 43', () => {
  assert.equal(hitFor({ level: 5, A: { grade: 0, rank: 0, job: 0 }, B: null, gearLv: 1 }, 4, false, true), 43);
});
test('요새 40에서 무리가 남아 누수: 방패 없음 0(패배) / 기본 방패 5 / 방벽 12', () => {
  const leak = B => { const p = [{ level: 1, A: null, B, gearLv: 0 }]; const r = newRound(125, p); r.baseHp = 40;
    let e; for (let i = 0; i < 8; i++) e = stepSecond(r, p, () => false).find(x => x.type === 'leak') || e; return e.after; };
  assert.equal(leak(null), 0); assert.equal(leak({ grade: 0, rank: 0, job: 0 }), 5); assert.equal(leak({ grade: 0, rank: 0, job: 2 }), 12);
});
test('누수 → 실제 stepSecond 경로: 강한 무리(웨이브 125, Lv1)에서 요새 피해와 복기', () => {
  const { r } = run(125, [solo(1)]);
  assert.ok(r.leaks.length >= 1); assert.equal(r.leaks[0].loss, 40); assert.equal(r.result, 'lose');
});
test('프레임 무관: 같은 치명 시퀀스면 결과 동일', () => {
  const p = [{ level: 5, A: { grade: 1, rank: 2, job: 1 }, B: { grade: 0, rank: 1, job: 2 }, gearLv: 3 }];
  const crit = (i, t) => (t * 7) % 10 === 3;
  assert.deepEqual(run(37, p, crit).r, run(37, p, crit).r);
});
test('다음 웨이브: 승리 +1, 첫 패배 유지, 두 번째 −2, 하한 1', () => {
  assert.deepEqual(nextWave(5, 'win', 1), { wave: 6, lossStreak: 0 });
  assert.deepEqual(nextWave(5, 'lose', 0), { wave: 5, lossStreak: 1 });
  assert.deepEqual(nextWave(5, 'lose', 1), { wave: 3, lossStreak: 2 });
  assert.deepEqual(nextWave(2, 'lose', 1), { wave: 1, lossStreak: 2 });
});

// ── 경제
test('새 계정: Lv.1 · XP 0 · 0G · 무료 1회 · 투자 지갑 분리(0센트, 비활성)', () => {
  const a = newAccount('u'); assert.equal(a.level, 1); assert.equal(a.xp, 0); assert.equal(a.gold, 0); assert.equal(a.freeSpin, true);
  assert.equal(a.invest.seedCents, '0'); assert.equal(a.invest.enabled, false);
});
test('레벨 누적 XP 표: Lv5 220, Lv10 720, Lv50 13,720', () => {
  assert.equal(E.xpTotalAt(5), 220); assert.equal(E.xpTotalAt(10), 720); assert.equal(E.xpTotalAt(50), 13720);
  const a = newAccount('u'); E.addXp(a, 220, 'd'); assert.equal(a.level, 5); assert.equal(a.xp, 0);
});
test('일일 XP 상한 2,400', () => { const a = newAccount('u'); E.addXp(a, 3000, 'd'); assert.equal(a.day.xp, 2400); });
test('발행 상한: 일일 12,000G, 평생 순발행 60,000G', () => {
  const a = newAccount('u'); assert.equal(E.grant(a, 13000, 'x', 'd1').got, 12000);
  a.ledger.issued = 59995; a.ledger.burned = 0; a.day = { key: 'd2', xp: 0, issued: 0 };
  assert.deepEqual(E.grant(a, 20, 'x', 'd2'), { got: 5, cut: 15 });
});
test('획득·중복·흡수·강화·전직', () => {
  const a = newAccount('u'); a.gold = 5000; a.level = 5;
  assert.equal(E.applyItem(a, { sym: 'A', grade: 0 }), 'new');
  assert.equal(E.applyItem(a, { sym: 'A', grade: 1 }), 'upgrade');          // 본체 고급, 일반은 중복함
  assert.equal(E.applyItem(a, { sym: 'A', grade: 3 }), 'upgrade');
  assert.equal(E.applyItem(a, { sym: 'A', grade: 3 }), 'dup');              // 텐배거 중복은 잠금
  assert.deepEqual(a.dups.A.locked, [0, 0, 0, 1]);
  assert.equal(E.absorb(a, 'A'), 1 + 2);                                     // 일반1 + 고급2
  a.pts.A = 30;
  for (let i = 0; i < 5; i++) assert.ok(E.upgrade(a, 'A'));
  assert.equal(a.units.A.rank, 5); assert.equal(a.pts.A, 0); assert.equal(a.gold, 5000 - 900);
  assert.equal(E.upgrade(a, 'A'), false);                                     // 최대 rank
  assert.ok(E.branch(a, 'A', 2)); assert.equal(a.gold, 4100 - 180);
  assert.ok(E.branch(a, 'A', 1)); assert.equal(a.gold, 3920 - 300);
  const before = JSON.stringify(a); a.gold = 0; const snap = JSON.stringify(a);
  assert.equal(E.branch(a, 'A', 2), false); assert.equal(JSON.stringify(a), snap); void before; // 실패 시 불변
});
test('코일 강화 2~10: 54점·2,160G (희귀 이상 한도 10은 텐배거만)', () => {
  const a = newAccount('u'); a.gold = 9999; E.applyItem(a, { sym: 'C', grade: 3 }); a.pts.C = 54;
  let n = 0; while (E.upgrade(a, 'coil')) n++;
  assert.equal(n, 9); assert.equal(a.units.coil.lv, 10); assert.equal(a.pts.C, 0); assert.equal(a.gold, 9999 - 2160);
});

// ── 카메라 테스트 벡터 (구현지시서 Phase 1)
test('핀치 기준점: anchor (260,220) → 새 카메라 (240,200), 재투영 (220,200)', () => {
  const c = { x: 180, y: 160 }, cam0 = { x: 200, y: 200, z: 1 };
  assert.deepEqual(toWorld(cam0, 1, c, { x: 240, y: 180 }), { x: 260, y: 220 });
  const cam1 = gesture(cam0, 1, c, { x: 240, y: 180 }, { x: 220, y: 200 }, 10, 20);
  assert.deepEqual(cam1, { x: 240, y: 200, z: 2 });
  assert.deepEqual(toScreen(cam1, 1, c, { x: 260, y: 220 }), { x: 220, y: 200 });
});

// ── Phase 2 훅은 비활성
test('투자 훅: 시드 드롭 0, 버프 중립', () => {
  assert.equal(seedDropForWave({ wave: 9, result: 'win', power: 1, dropBp: 10000 }).cents, 0);
  assert.deepEqual(investBuff(null), { atkBp: 10000, goldBp: 10000, dropBp: 10000, source: 'none' });
});
