import test from 'node:test'; import assert from 'node:assert/strict'; import * as G from '../shared/gift.js'; import * as M from '../shared/merge.js';
const at = (d, h = 12) => Date.parse(d + 'T' + String(h).padStart(2, '0') + ':00:00+09:00');
test('이벤트: 토·일은 늘, 평일은 한 주에 하루, 기념일은 크게', () => {
  assert.equal(G.eventOf(G.dayNo(at('2026-12-27'))).n, '일요일 선물'); assert.equal(G.eventOf(G.dayNo(at('2026-12-26'))).n, '토요일 선물'); assert.equal(G.eventOf(G.dayNo(at('2027-01-01'))).sugar, 3000);
  const s = G.dayNo(at('2027-01-04')); let two = 0; for (let w = 0; w < 200; w++) { const L = [0, 1, 2, 3, 4].map(i => G.eventOf(s + w * 7 + i)).filter(e => e && e.n === '깜짝 선물'); assert.ok(L.length <= 1); if (L[0]) { assert.ok([1000, 2000].includes(L[0].sugar)); two += L[0].sugar === 2000; } } assert.ok(two > 60 && two < 140, String(two));
  const n = G.nextEvent(G.dayNo(at('2026-12-27'))); assert.equal(n.in, 5); assert.equal(n.n, '새해 복 선물');
});
test('하나씩·모두 받기: 두 번은 못 받고, 날이 바뀌면 새로', () => {
  const g = G.fresh(), t = at('2026-12-27'); assert.deepEqual(G.ready(g, t, [0, 9]).map(q => q.k), ['ev']); g.s = 16 * 60; assert.equal(G.ready(g, t, [9, 9]).length, 4);
  assert.equal(G.claim(g, t, [9, 9], 'p1').sugar, 400); const r = G.claim(g, t, [9, 9]); assert.equal(r.n, 3); assert.equal(r.sugar, 2000 + 200 + 1000); assert.equal(G.claim(g, t, [9, 9]), null);
  const u = at('2026-12-28', 0); G.roll(g, u); assert.deepEqual([g.ev, g.s, g.p, g.m], [0, 0, 0, 0]);
});
test('예전 저장은 지난 레벨 몫을 한 번만 받고, 새 저장은 없다', () => {
  assert.equal(M.fixRush(M.freshRush(0)).gf.back, 0); const o = M.freshRush(0); delete o.gf; o.tl.n = 10; const f = M.fixRush(o); assert.equal(f.gf.back, 10); assert.equal(G.claim(f.gf, at('2026-12-28'), [0, 9], 'back').sugar, 9000); assert.equal(M.fixRush(JSON.parse(JSON.stringify(f))).gf.back, 0); assert.equal(M.unpackRush(M.packRush(f)).gf.back, 0);
  assert.deepEqual(G.fix({ d: 'x', s: -5, p: 99, back: 1e9 }), { d: 0, ev: 0, s: 0, p: 15, m: 0, pop: 0, back: 49 });
});
