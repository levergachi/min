// 성장 곡선(m2-21): 1~700단계에서 숫자가 폭발하지 않고, 관문 물결·한도·권장 전투력·전직 차수가 약속대로 움직인다
import test from 'node:test'; import assert from 'node:assert/strict';
import * as C from '../shared/curve.js'; import * as J from '../shared/jobs.js'; import * as X from '../shared/rpg.js'; import * as M from '../shared/merge.js'; import * as GW from '../shared/grow.js';
const S = Array.from({ length: 700 }, (_, i) => i + 1);
test('30까지는 예전 그대로, 그 뒤로는 눌린다. 언제나 늘기만 한다', () => { for (let x = 1; x <= 30; x++) assert.equal(C.W(x), x); for (const x of S) assert.ok(C.W(x + 1) > C.W(x)); assert.ok(C.W(500) < 120); assert.ok(1.13 ** C.W(500) < 1e7); });
test('적 체력: 10단계마다 관문이 가장 세고, 넘으면 다시 쉬워진다. 폭발하지 않는다', () => {
  for (let s = 30; s < 690; s += 10) { const w = Array.from({ length: 9 }, (_, i) => C.foeHp(s - 9 + i)); assert.ok(C.foeHp(s) > Math.max(...w) * 1.4, s); assert.ok(C.foeHp(s + 1) < C.foeHp(s) * .6, s); assert.ok(C.isGate(s)); }
  for (const s of S) { assert.ok(C.foeHp(s + 1, 1) >= C.foeHp(s, 1) && C.foeDmg(s + 1, 1) >= C.foeDmg(s, 1), s); } assert.ok(C.foeHp(500) < 1e9 && C.foeHp(306) < 1e9); assert.ok(!C.isGate(10) && !C.isGate(25));
});
test('권장 전투력은 500단계에서도 100억 안쪽', () => { assert.ok(C.needPower(500) < 1e10); assert.ok(C.needPower(100) > C.needPower(50)); });
test('진 만큼 약해지는 응원: 보통 단계는 최대 30%, 관문은 천천히 최대 32%', () => { assert.equal(C.cheerOf(25, 0), 1); assert.ok(Math.abs(C.cheerOf(25, 2) - .86) < 1e-9); assert.equal(C.cheerOf(25, 50), .7); assert.ok(C.cheerOf(30, 4) >= .9); assert.equal(C.cheerOf(30, 99), .68); });
test('골드 단위와 훈련 값: 한도까지 키우는 값이 그 단계 벌이로 닿을 만하다', () => { for (const s of [40, 100, 200, 300, 500]) { const l = 30 + 2 * s, one = 40 * C.price(1.13, l); assert.ok(l < C.capTrain(s)); assert.ok(one < M.runGold(s) * 60, s + ' ' + one / M.runGold(s)); assert.ok(one > M.runGold(s) * .001, s); } });
test('굴·방 한도는 스테이지로 열린다', () => { const a = { gold: 1e30, den: { up: { atk: C.capDen(10), wall: 1, earn: 1 }, rx: {}, pot: 0 }, ledger: { burned: 0, byReason: {} } }; assert.equal(M.up(a, 'atk', false, 10), 0); assert.ok(M.up(a, 'atk', false, 11) > 0); a.den.rx.mine = X.roomCap(10); assert.equal(M.roomUp(a, 'mine', 10), 0); assert.ok(M.roomUp(a, 'mine', 20) > 0); assert.equal(X.roomCap(500), 100); });
test('전직 11차: 칭호와 갈림길이 모두 있고, 기술 한도와 점수가 끝까지 이어진다', () => {
  assert.equal(J.TIER.length, 11); assert.equal(J.TIER.at(-1).s, 500); for (const j in X.JOBS) { assert.equal(J.TITLE[j].length, 11, j); assert.equal(new Set(J.TITLE[j]).size, 11); assert.equal(J.TITLE[j][0], X.JOBS[j].n); assert.equal(J.TITLE[j][1], X.JOBS[j].n2); for (let i = 0; i < J.ROADS; i++) { const r = J.roads(j, i); assert.equal(r.length, 2); for (const q of r) { assert.ok(q[0] && q[1] && Object.keys(q[2]).every(k => J.KN[k]), j + i); assert.ok(!/undefined|NaN/.test(q[1])); } } }
  for (const s of S.filter(s => s >= 35)) assert.ok(J.skMax(s) * 5 >= Math.min(500, X.skPoints(s)) * .95, s + ' ' + J.skMax(s)); for (const k of ['atk', 'arm', 'act', 'crit']) for (let l = 1; l < 149; l++) assert.ok(J.skEff(k, l + 1) > J.skEff(k, l)); assert.ok(X.jobStats('value', { 2: 150 }, 500).arm < .45);
});
test('갈림길은 차례로 열리고, 단계가 모자라면 힘이 되지 않는다', () => { const jp = Array(10).fill(0); assert.equal(J.roadOpen('value', jp, 59), -1); assert.equal(J.roadOpen('value', jp, 60), 0); jp[2] = 1; assert.equal(J.roadOpen('value', jp, 99), -1); assert.equal(J.roadOpen('value', jp, 100), 1); assert.ok(GW.pathStats('value', jp, 60).atk > .1); assert.deepEqual(GW.pathStats('value', jp, 40), {}); assert.equal(GW.fix({ job: 'value', jp: [1, 2] }).jp.length, 10); });
test('던전 보상은 깊이 들어가도 완만하다', () => { for (const k in X.DUNS) { const a = X.dunReward(k, 10, 1), b = X.dunReward(k, 250, 1); for (const q in a) assert.ok(b[q] <= a[q] * 4 && b[q] >= a[q], k + q); } });
