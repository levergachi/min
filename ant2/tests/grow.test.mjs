// 자라는 재미: 상자·재탕·레벨 카드·갈림길·연승. 적힌 확률과 실제가 같고, 아무것도 잃지 않으며, 저장을 다녀와도 같다
import test from 'node:test'; import assert from 'node:assert/strict';
import * as G from '../shared/grow.js'; import * as M from '../shared/merge.js'; import * as X from '../shared/rpg.js';
const rng = a => () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, H = 36e5;
test('확률표: 더하면 100, 실제로 뽑아도 적힌 만큼 나온다', () => {
  for (const T of [G.LUCK, G.JACK, G.TODD]) { assert.equal(Math.round(T.reduce((s, q) => s + q[1], 0) * 10), 1000); const r = rng(7), c = {}, N = 200000; for (let i = 0; i < N; i++) { const k = G.roll(T, r()); c[k] = (c[k] || 0) + 1; } for (const [k, p] of T) assert.ok(Math.abs(c[k] / N * 100 - p) < .5, k + ' ' + c[k] / N * 100); }
});
test('쉬는 상자: 1·3·6시간에 커지고, 받는 것은 늘 큰 상자가 많다', () => {
  const at = h => G.boxNow(1e12, 1e12 + h * H); assert.equal(at(.9).i, -1); assert.equal(at(.5).left, 30); assert.equal(at(1).i, 0); assert.equal(at(3).i, 1); assert.equal(at(5.9).i, 1); assert.equal(at(6).i, 2); assert.equal(at(99).i, 2); assert.equal(at(99).left, 0); assert.equal(G.boxNow(1e12, 1e12 - 5).i, -1);
  const L = [0, 1, 2].map(i => G.boxGift(i, 10, 9, () => 0)); assert.ok(L.every(q => q.m === 1)); for (const k of ['gold', 'sugar', 'en']) assert.ok(L[0].o[k] < L[1].o[k] && L[1].o[k] < L[2].o[k]);
});
test('재탕: 바탕 보상보다 적게 주는 일이 없다', () => { const r = rng(3); for (let i = 0; i < 300; i++) { const q = G.sweep(12, 7, r), b = G.sweepBase(12); assert.equal(q.R.length, 7); for (const k in b) assert.ok(q.o[k] >= b[k] * 7); assert.equal(q.top, Math.max(...q.R)); } });
test('레벨 카드: 서로 다른 세 장, 오른 레벨만큼만 고르고, 고르면 능력이 된다', () => {
  const t = G.freshTal(), r = rng(5); assert.equal(G.talLeft(t, 1), 0); assert.equal(G.talLeft(t, 5), 4); let n = 0; while (G.talLeft(t, 5)) { t.o = G.talDeal(r); assert.equal(new Set(t.o.map(q => q[0])).size, 3); const q = G.talPick(t, 0, 5); assert.ok(q && q.gift.en > 0); n++; } assert.equal(n, 4); t.o = G.talDeal(r); assert.equal(G.talPick(t, 0, 5), null); const m = G.talStats(t); assert.ok(Object.values(m).every(v => v > 0));
  assert.ok(G.lvGift(5).ch && !G.lvGift(4).ch);
});
test('갈림길: 직업마다 두 번 두 갈래, 단계가 되어야 열리고, 능력은 실제로 있는 칸', () => {
  const ok = ['atk', 'hp', 'rate', 'crit', 'critd', 'boss', 'pet', 'gold', 'xp', 'cd', 'arm', 'regen', 'ult', 'spd', 'blast', 'dodge']; for (const j in X.JOBS) { const P = G.PATHS[j]; assert.equal(P.length, 2); for (const f of P) assert.equal(f.length, 2); for (const q of P[1]) for (const k in q[2]) assert.ok(ok.includes(k)); assert.equal(G.forkOpen(j, [0, 0], 9), -1); assert.equal(G.forkOpen(j, [0, 0], 10), 0); assert.equal(G.forkOpen(j, [1, 0], 19), -1); assert.equal(G.forkOpen(j, [1, 0], 20), 1); assert.equal(G.traits(j, [2, 0], 12).length, 1); assert.equal(G.traits(j, [2, 0], 35).length, 2); }
  assert.equal(G.forkOpen('', [0, 0], 50), -1); for (const k in G.TAL) assert.ok(ok.includes(k));
});
test('연승 골드는 30%까지만', () => { assert.equal(G.winMul(0), 1); assert.equal(G.winMul(-3), 1); assert.ok(Math.abs(G.winMul(99) - 1.3) < 1e-9); });
test('저장: 옛 기록은 빈 칸으로 시작하고, 깨진 값은 고치고, 서버를 다녀와도 같다', () => {
  const o = M.fixRush({ v: 3, stage: 9, sugar: 77 }); assert.equal(o.sugar, 77); assert.deepEqual(o.tl, G.freshTal()); assert.deepEqual(o.jp, Array(10).fill(0)); assert.equal(o.bx, 0);
  const b = M.fixRush({ v: 3, stage: 12, job: 'value', bx: 'x', wn: -4, jp: [9, 'a'], tl: { n: 2.7, p: { atk: 1e9, zzz: 4 }, o: [1, 2] } }); assert.deepEqual([b.bx, b.wn, b.jp, b.tl], [0, 0, [2, ...Array(9).fill(0)], { n: 2, p: { atk: G.TMAX }, o: [] }]);
  const r = M.freshRush(5e12); Object.assign(r, { stage: 22, sel: 22, job: 'lever', jp: [2, 1, 1, 2, 0, 0, 0, 0, 0, 0], wn: 4, tl: { n: 3, p: { hp: 5 }, o: [['atk', 0], ['hp', 2], ['xp', 1]] } }); const q = M.unpackRush(M.packRush(r)); for (const k of ['jp', 'wn', 'tl', 'bx']) assert.deepEqual(q[k], r[k]);
});

test('새 친구 우대: 적은 확률대로 고르고, 다 모으면 고르게', () => {
  const L = Array.from({ length: 100 }, (_, i) => 'c' + i), own = new Set(L.slice(0, 50)), has = i => own.has(i); let a = 7, n = 0; const R = () => { a = (a * 48271) % 2147483647; return a / 2147483647; };
  for (let i = 0; i < 40000; i++) if (!has(G.pickOne(L, has, R))) n++; assert.ok(Math.abs(n / 40000 - (.35 + .5 * .5)) < .015, String(n));
  for (let i = 0; i < 500; i++) assert.ok(!has(G.pickOne(L, has, R, true))); assert.ok(L.includes(G.pickOne(L, () => true, R, true))); assert.ok(L.includes(G.pickOne(L, () => false, R)));
  assert.ok(G.PULL10 < G.PULL1 * 10);
});
test('레벨은 100까지, 하루 한도, 예전 레벨은 그대로', () => {
  const a = { level: 50, xp: 0, day: { key: 'x', xp: 0, issued: 0 } }; assert.equal(G.addXp(a, 530, 'd1'), 1); assert.equal(a.level, 51); let d = 1; while (a.level < 100 && d < 400) G.addXp(a, 9999, 'd' + ++d); assert.equal(a.level, 100); assert.equal(a.xp, 0); assert.equal(G.addXp(a, 10, 'z'), 0);
  assert.equal(G.lvTitle(11, () => '예전'), '예전'); assert.equal(G.lvTitle(70, () => '예전'), '월가의 큰손'); assert.ok(G.lvGift(10).sugar > G.lvGift(5).sugar && G.lvGift(5).sugar > G.lvGift(4).sugar); assert.equal(G.goldUp(1), 1); assert.ok(Math.abs(G.goldUp(500) - 1.2) < 1e-9);
});
