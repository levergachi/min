import test from 'node:test'; import assert from 'node:assert/strict';
import * as W from '../shared/works.js'; import * as S from '../shared/season.js'; import * as M from '../shared/merge.js'; import * as X from '../shared/rpg.js';
const H = 3600000, T0 = 1.8e12, D1 = '2026-12-25', D2 = '2026-12-26', wk = () => W.ensure({});
test('열리는 차례: 스테이지 2부터 12까지 하나씩', () => { const n = {}; for (const k of W.ORDER) (n[W.fromOf(k)] ||= []).push(k); for (let s = 2; s <= 12; s++) assert.equal(n[s]?.length, 1, 's' + s); assert.equal(W.nextLock(1), 'mine'); assert.equal(W.nextLock(12), ''); for (const k of W.ORDER) assert.ok(W.HINT[k] && W.nameOf(k), k); });
test('gate: 퀘스트가 닫아 두면 단계가 되어도 잠김', () => { assert.ok(W.unlocked('ore', 5)); assert.ok(!W.unlocked('ore', 4)); assert.ok(!W.unlocked('ore', 9, k => k !== 'ore')); assert.ok(W.unlocked('lab', 9, k => k !== 'ore')); });
test('저장 보정: 없거나 깨져도 열리고 두 번 불러도 같다', () => {
  for (const bad of [undefined, null, 3, 'x', [], { o: 1, m: [], t: null, g: 'z' }, { o: { k: 'usd', a: 'x', t: -3, f: 9, h: 1e9 }, m: { c: [[1], ['A', 9], ['B', 1]], p: 7 }, t: { a: 4, s: { A: 'q', B: 2 } }, g: { n: -4, l: 99 } }]) { const d = { wk: bad, up: { atk: 3 }, ft: { w: 4 } }, a = JSON.stringify(W.ensure(d)); assert.equal(JSON.stringify(W.ensure(d)), a); assert.deepEqual([d.up, d.ft], [{ atk: 3 }, { w: 4 }]); }
  const w = W.ensure({ wk: { m: { c: [[1], ['A', 9], ['B', 1]], p: 7 }, g: { l: 99 } } }); assert.deepEqual(w.m.c, [['B', 1]]); assert.equal(w.m.p, 0); assert.equal(w.g.l, W.DIG_MAX);
  const s = {}; for (let i = 0; i < 60; i++) s['id' + i] = 3; assert.ok(JSON.stringify(W.ensure({ wk: { t: { s } } })).length < 700);
});
test('자원 캐기: 8시간에서 멈추고, 자투리는 남고, 하루 16시간까지', () => {
  const w = wk(), A = [{ g: 0 }]; W.oreSet(w, ['A'], 'sugar', T0); assert.equal(W.oreNow(w, A, T0 + 3.5 * H, D1).n, 3); assert.deepEqual(W.oreTake(w, A, T0 + 3.5 * H, D1), { k: 'sugar', n: 3 }); assert.ok(Math.abs(w.o.f - .5) < 1e-9);
  assert.equal(W.oreTake(w, A, T0 + 40 * H, D1).n, 8); assert.equal(w.o.h, 11.5); W.oreTake(w, A, T0 + 80 * H, D1); assert.equal(w.o.h, 16); assert.equal(W.oreNow(w, A, T0 + 99 * H, D1).h, 0); assert.equal(W.oreNow(w, A, T0 + 99 * H, D2).h, 8);
  W.oreSet(w, [], '', T0); assert.equal(W.oreNow(w, [], T0 + 9 * H, D2).h, 0); assert.ok(W.orePower([{ g: 6 }, { g: 0 }]) > W.orePower([{ g: 6 }])); assert.equal(W.oreNow(w, A, T0 - 5 * H, D2).h, 0);
});
test('용병: 하루 한 번, 서로 다른 셋, 적힌 확률대로', () => {
  assert.equal(W.MERC.reduce((a, m) => a + m.rate, 0), 100); const P = ['A', 'B', 'C', 'D', 'E'], n = [0, 0, 0]; let q = 5; const r = () => (q = q * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 4000; i++) { const w = wk(), c = W.hireRoll(w, P, D1, r); assert.equal(new Set(c.map(x => x[0])).size, 3); c.forEach(x => n[x[1]]++); } n.forEach((v, i) => assert.ok(Math.abs(v / 120 - W.MERC[i].rate) < 2, n.join()));
  const w = wk(); W.hireRoll(w, P, D1, r); assert.equal(W.hireRoll(w, P, D1, r), null); assert.equal(W.hireOn(w, D1), null); const c = W.hirePick(w, 1, D1); assert.equal(W.hirePick(w, 2, D1), null); assert.equal(W.hireOn(w, D1), c); assert.equal(W.hireOn(w, D2), null); assert.ok(W.hireRoll(w, P, D2, r));
});
test('훈련장: 8시간에 조각 하나, 다 모으면 한 장', () => { const w = wk(); let t = T0, up = 0; W.drillSet(w, 'A', t); assert.equal(W.drillTake(w, 0, t + 7 * H), null); for (let i = 0; i < 4; i++) { t += 9 * H; if (W.drillTake(w, 0, t).up) up++; } assert.equal(up, 1); assert.deepEqual(w.t.s, {}); assert.ok(W.NEED.every((v, i) => !i || v > W.NEED[i - 1])); });
test('보물 파기: 정해진 표, 하루 셋, 쉬면 여섯까지, 이야기 열두 조각', () => {
  const w = wk(); assert.equal(W.digFill(w, D1, W.dayGap), 3); for (let i = 0; i < 3; i++) assert.equal(W.dig(w).k, W.TABLE[i][0]); assert.equal(W.dig(w), null); assert.equal(W.digFill(w, D1, W.dayGap), 0); assert.equal(W.digFill(w, '2026-12-31', W.dayGap), 6);
  let n = 0; w.g.n = 0; for (let i = 0; i < 130; i++) { w.g.l = 1; if (W.dig(w).story) n++; } assert.equal(n, W.STORY.length);
});
test('하루에 다 해도 하루 벌이의 20% 안쪽', () => {
  const login = M.LOGIN.reduce((a, b) => a + b, 0) / 7; for (const min of [5, 10, 30, 60]) for (const stage of [11, 20, 40, 60]) for (const kind of ['sugar', 'stone', 'gold']) {
    const w = W.dailyWorks(min, { stage, kind, g: 4 }), s = S.dailyIncome(min), sugar = login + s.sugar + 24 * X.sugarPerH(stage / 2), stone = s.stone + 2 * X.dunReward('mine', Math.max(1, stage / 6 | 0), 1).stone + 5, gm = min + 8 * 60 * M.REST_RATE;
for (const [n, v] of [['sugar', w.sugar / sugar], ['stone', w.stone / stone], ['gold', w.gm / gm]]) assert.ok(v <= .2, [min, stage, kind, n, v].join()); }
});
