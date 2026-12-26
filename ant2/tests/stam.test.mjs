// 번개와 부활: 하루 한 번 가득 · 모자라면 못 들어감 · 초보는 거의 막히지 않음 · 값은 보여 준 대로
import test from 'node:test'; import assert from 'node:assert/strict';
import * as E from '../shared/stam.js'; import * as M from '../shared/merge.js'; import * as X from '../shared/rpg.js'; import * as Y from '../src/merge/style.js';
test('하루가 지나면 30까지 차고 남긴 것의 20%가 덤으로 붙는다', () => {
  const e = E.fresh(); assert.ok(E.day(e, 'a')); assert.equal(e.n, 30); assert.ok(!E.day(e, 'a')); e.n = 20; e.r = 2; E.day(e, 'b'); assert.equal(e.n, 34); assert.equal(e.r, 0); e.n = 0; E.day(e, 'c'); assert.equal(e.n, 30); e.n = 55; E.day(e, 'd'); assert.equal(e.n, 55);
});
test('쓰기·돌려받기·채우기, 첫걸음은 막지 않는다', () => {
  const e = E.fresh(); E.day(e, 'a'); let n = 0; while (E.spend(e, 'stage')) n++; assert.equal(n, 10); assert.equal(e.n, 0); assert.ok(!E.can(e, 'dun')); assert.ok(E.spend(e, 'stage', 4)); assert.equal(e.n, 0); assert.ok(!E.spend(e, 'stage', 5)); assert.equal(E.fill(e, 99), -1); assert.equal(E.fill(e, 100), 100); assert.equal(e.n, 15); assert.equal(E.fill(e, 500), 200); assert.equal(E.fill(e, 500), 300); assert.equal(E.fill(e, 9999), -1); assert.equal(E.price(e), 0);
  assert.ok(E.drink(e)); assert.ok(!E.drink(e)); e.n = E.CAP; e.p = 5; assert.ok(!E.drink(e)); assert.equal(e.p, 5); assert.equal(E.add(e, 9), 0); e.n = 59; assert.equal(E.add(e, 2), 1);
  assert.equal(E.back('stage', { win: 1, first: 1, stage: 3 }), 0); assert.equal(E.back('stage', { win: 0, stage: 40 }), 2); assert.equal(E.back('dun', { quit: 1 }), 2); assert.equal(E.back('dun', { win: 0 }), 0);
});
test('부활: 5단계까지 처음 한 번만 공짜, 그 뒤로는 부적·큐브·골드, 한 판에 세 번까지', () => {
  assert.deepEqual(E.revive(3, 0, 10), { free: 1 }); assert.deepEqual(E.revive(5, 0, 10), { free: 1 }); assert.deepEqual(E.revive(3, 1, 10), { charm: 1, cube: 2, gold: 6000 }); assert.deepEqual(E.revive(6, 0, 10), { charm: 1, cube: 1, gold: 3000 }); assert.deepEqual(E.revive(15, 2, 10), { charm: 1, cube: 3, gold: 12000 }); assert.equal(E.revive(15, 3, 10), null);
});
test('저장: 없던 칸은 가득 차서 시작하고, 깨진 값은 고치고, 서버를 다녀와도 같다', () => {
  assert.deepEqual(M.fixRush({ v: 3, stage: 9 }).en, E.fresh()); assert.deepEqual(M.fixRush({ v: 3, en: { d: 5, n: 1e9, r: -4, p: 'x' } }).en, { d: '5', n: E.CAP, r: 0, p: 0 }); const r = M.freshRush(1); r.en = { d: '2026-12-26', n: 7, r: 1, p: 4 }; assert.deepEqual(M.unpackRush(M.packRush(r)).en, r.en);
});
test('빠르기: ×1·×1.25·×1.5 셋. 새 사람은 ×1.25, 예전 ×2·×3 은 ×1.5 로, 방장이 풀면 2·3배', () => {
  const S = (spd, sv) => M.fixRush({ v: 3, stage: 30, set: { spd, ...(sv ? { sv } : {}) } }).set.spd; assert.equal(M.freshRush(1).set.spd, 1.25); assert.deepEqual([S(1), S(1.5, 2), S(2, 2), S(3, 2)], [1, 1.5, 1.5, 1.5]); assert.deepEqual([S(1.25, 3), S(2, 3), S(7, 3)], [1.25, 2, 1]);
  assert.deepEqual([1, 1.25, 1.5].map(E.nextSpeed), [1.25, 1.5, 1]); assert.equal(E.capSpeed(3), 1.5); E.setTop(2); assert.deepEqual(E.speeds(), [1, 1.25, 1.5, 2]); assert.equal(E.capSpeed(3), 2); E.setTop(3); assert.equal(E.nextSpeed(2), 3); E.setTop(0); assert.equal(E.capSpeed(2), 1.5); E.setTop('9'); assert.deepEqual(E.speeds(), [1, 1.25, 1.5]);
});
test('강화 대성공: 성공했을 때만 8%, 높은 단계에서는 없다', () => { let it = { g: 3, p: 0 }; assert.equal(X.enhance(it, 0, .01), 2); assert.equal(it.p, 2); assert.equal(X.enhance(it, 0, .5), true); assert.equal(it.p, 3); it = { g: 3, p: 12 }; assert.equal(X.enhance(it, .999, .01), false); it = { g: 3, p: 14 }; assert.equal(X.enhance(it, 0, .01), true); assert.equal(it.p, 15); });
test('초보 선물: 실제로 있는 물건이고 한 번만 들어간다', () => { const s = Y.freshSty(); for (const [st, k, i] of Y.GIFTS) { assert.ok(Y.KINDS[k][1][i], st + k + i); assert.ok(Y.giveSty(s, k, i), st + k + i); assert.equal(Y.giveSty(s, k, i), null); } assert.deepEqual(Y.fixSty(s).o.length, Y.GIFTS.length * 2); });
