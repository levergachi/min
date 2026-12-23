// 내 굴 규칙(shared/den.js) 단위 테스트: node --test tests/den.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../shared/den.js'; import { newAccount } from '../shared/account.js';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const mk = () => { const a = newAccount('t'); D.ensureDen(a); return a; };
const run = (a, r) => { const f = D.newFight(a.den, a.level); let n = 0; while (!f.done && n++ < 100) D.step(f, r); return f; };

test('첫 강화는 시작 골드로 바로 가능', () => { const a = mk(); D.gain(a, 60, 'welcome'); assert.ok(D.canUp(a, 'atk')); assert.equal(D.up(a, 'atk'), 30); assert.equal(a.gold, 30); assert.equal(a.den.up.atk, 2); });
test('골드가 모자라면 아무것도 바뀌지 않음', () => { const a = mk(); a.gold = 29; const b = JSON.stringify(a); assert.equal(D.up(a, 'atk'), 0); assert.equal(JSON.stringify(a), b); });
test('강화할수록 효과·비용이 항상 커짐(1~3000)', () => { for (let L = 1; L < 3000; L++) { assert.ok(D.atkOf(L + 1) > D.atkOf(L)); assert.ok(D.wallOf(L + 1) > D.wallOf(L)); assert.ok(D.earnOf(L + 1) > D.earnOf(L)); for (const k of D.KINDS) assert.ok(D.costOf(k, L + 1) > D.costOf(k, L)); } });
test('한 파도는 100초 안에 반드시 끝남', () => { for (const w of [1, 5, 50, 5000]) { const a = mk(); a.den.wave = w; assert.ok(run(a, rng(w)).done); } });
test('이기면 다음 파도, 지면 한 칸 아래에서 3번 이기고 재도전', () => {
  const a = mk(); a.den.wave = 9; a.den.best = 9; const S = (win, wave) => D.settle(a, { win, wave, killed: win ? 3 : 1 });
  S(false, 9); assert.deepEqual([a.den.wave, a.den.hold, a.den.best], [8, 3, 9]);
  S(true, 8); S(true, 8); assert.deepEqual([a.den.wave, a.den.hold], [8, 1]); S(true, 8); assert.deepEqual([a.den.wave, a.den.hold], [9, 0]);
  S(true, 9); assert.deepEqual([a.den.wave, a.den.best], [10, 10]);
});
test('골드·방 단계는 져도 줄지 않음', () => { const a = mk(); a.den.wave = 400; a.gold = 77; const f = run(a, rng(3)); assert.equal(f.win, false); D.settle(a, f); assert.ok(a.gold >= 77); assert.deepEqual(a.den.up, { atk: 1, wall: 1, earn: 1 }); });
test('5파도마다 마지막 무리가 보스', () => { const a = mk(); a.den.wave = 5; a.den.up.atk = 50; const f = D.newFight(a.den, 1); const boss = []; while (!f.done) for (const e of D.step(f, rng(9))) if (e.type === 'spawn') boss.push(e.boss); assert.deepEqual(boss, [false, true]); });
test('30일 켜 둬도 숫자가 폭발하지 않고 승률 70% 이상', () => {
  const a = mk(), r = rng(7); let win = 0, lose = 0, f = D.newFight(a.den, 1);
  for (let s = 0; s < 30 * 86400; s++) for (const e of D.step(f, r)) if (e.type === 'end') { e.win ? win++ : lose++; D.settle(a, f); let g = 0; while (g++ < 9 && D.up(a, D.autoPick(a))); f = D.newFight(a.den, a.level); }
  assert.ok(win / (win + lose) > .7, String(win / (win + lose))); assert.ok(a.gold < 1e10 && a.ledger.issued < 1e13); assert.ok(Number.isSafeInteger(a.gold));
});
test('쉬는 보상: 5분 미만 없음, 8시간 상한, 켜 둔 것보다 적음', () => {
  const d = D.newDen(); d.wave = 40; d.last = 1e12; assert.equal(D.offline(d, 1e12 + 299e3), null);
  const h8 = D.offline(d, 1e12 + 8 * 3600e3), h50 = D.offline(d, 1e12 + 50 * 3600e3); assert.equal(h8.gold, h50.gold); assert.ok(h8.gold > 0); assert.ok(h8.gold < 8 * 3600 / 14 * D.waveGold(40, 1));
  d.last = 0; assert.equal(D.offline(d, 1e12), null); d.last = 2e12; assert.equal(D.offline(d, 1e12), null);
});
test('출석: 하루 한 번, 7일 반복', () => { const a = mk(); for (let i = 1; i <= 8; i++) { const r = D.attend(a, 'd' + i); assert.equal(r.day, (i - 1) % 7 + 1); assert.equal(D.attend(a, 'd' + i), null); } });
test('예전 기록: 동료만큼 방 단계 보너스, 옛 필드는 그대로', () => {
  const a = newAccount('o'); a.gold = 777; a.wave = 88; a.units = { A: { grade: 3, rank: 2, job: 1 }, B: { grade: 0, rank: 0, job: 0 }, coil: { grade: 1, lv: 4 } }; a.col = { x: 1 }; a.dups.A.free = [3, 0, 0, 0];
  const b = JSON.parse(JSON.stringify(a)); D.ensureDen(a); assert.deepEqual(a.den.up, { atk: 15, wall: 2, earn: 13 }); assert.equal(a.gold, 777); const { den, ...rest } = a; assert.deepEqual(rest, b);
  a.den.up.atk = 40; D.ensureDen(a); assert.equal(a.den.up.atk, 40);
});
test('망가진 저장값은 안전하게 보정', () => { const a = mk(); Object.assign(a.den, { wave: -3, best: NaN, hold: 99, last: 'x', att: null }); a.den.up.atk = 'zz'; D.ensureDen(a); assert.deepEqual([a.den.wave, a.den.best, a.den.hold, a.den.last, a.den.up.atk], [1, 1, 3, 0, 1]); });
test('숫자 표기', () => { assert.deepEqual([9999, 12345, 123456789, 1.5e12].map(D.short), ['9,999', '1.2만', '1.2억', '1.5조']); });
