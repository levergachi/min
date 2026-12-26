// 전투 흐름의 약속: 조용히 시작 → 하나씩 배우기 → 끝에 폭발. 모든 공격은 예고가 있다
import test from 'node:test'; import assert from 'node:assert/strict';
import * as F from '../src/merge/foes.js';
const S = [1, 2, 3, 4, 6, 9, 10, 15, 20, 30, 60, 120, 200];
test('한 판 길이: 초보는 짧게 시작해 13단계부터 약 5분', () => { assert.ok(F.LEN(1) <= 100 && F.LEN(5) <= 220); for (const s of S.filter(s => s >= 13)) assert.ok(F.LEN(s) >= 290 && F.LEN(s) <= 360, s); for (let s = 2; s < 200; s++) assert.ok(F.LEN(s) >= F.LEN(s - 1)); });
test('적은 뒤로 갈수록 늘고, 초보 구간은 처음부터 떼로 나온다', () => { for (const s of S) { let p = 0; for (let u = 0; u <= 1; u += .02) { const c = F.crowdAt(u, 60, s); assert.ok(c >= p - 1e-9); p = c; } assert.ok(Math.abs(F.crowdAt(1, 60, s) - 60) < 1e-6); if (s >= F.ROOKIE) { assert.ok(F.crowdAt(.04, 60, s) <= 3); assert.ok(F.crowdAt(.5, 60, s) < 26); } } assert.ok(F.crowdAt(0, 60, 1) >= 12 && F.crowdAt(.5, 60, 1) > 35); });
test('초보 구간: 약하고 덜 아프며 기술을 자주 고르고, 13단계부터는 그대로다', () => { for (const f of [F.eHp, F.eDmg, F.crowdK]) { assert.equal(f(13), 1); assert.equal(f(80), 1); for (let s = 2; s < 20; s++) assert.ok(f(s) >= f(s - 1)); } assert.ok(F.eDmg(1) <= .5); assert.ok(F.pickGap(1, 5) < 13 && F.pickGap(1, 0) < 5); assert.equal(F.duelHp(0, 1), 1); assert.ok(F.duelHp(0, 20) > 4); });
test('빠르기·물결 간격은 점점 빨라진다', () => { for (let u = 0; u < 1; u += .05) { assert.ok(F.foeSpd(u + .05) > F.foeSpd(u)); assert.ok(F.waveGap(u + .05, 20) <= F.waveGap(u, 20) && F.waveGap(u, 1) < F.waveGap(u, 20)); assert.ok(F.tempo(u + .05) > F.tempo(u)); } assert.ok(F.foeSpd(0) < .7); });
test('모든 공격에 예고와 설명이 있다', () => { for (const [k, a] of Object.entries(F.ATK)) { assert.ok(a.tele >= .3, k); assert.ok(a.say.length > 6 && a.n); } assert.ok(F.ATK.laser.tele >= 1 && F.ATK.cross.tele >= 1); });
test('아직 배우지 않은 공격은 나오지 않는다', () => { let r = 7; const rng = () => (r = r * 16807 % 2147483647) / 2147483647; for (const s of S) for (let i = 0; i < 400; i++) { const k = F.choose(s, i / 400, {}, rng); assert.ok(F.ATK[k].from <= s, s + k); } });
test('새 공격은 그 단계에서 꼭 한 번 먼저 보여 준다', () => { for (const [k, a] of Object.entries(F.ATK)) if (a.from > 1) assert.equal(F.choose(a.from, .1, {}), k); });
test('1단계에는 느린 총알 하나뿐', () => assert.deepEqual(F.known(1), ['dot']));
test('화면은 처음부터 넓고 사람이 많아지면 더 넓어진다', () => { assert.ok(F.zoomAt(0, 0, 0) <= .82); assert.ok(F.zoomAt(1, 1, 1) < F.zoomAt(0, 1, 0)); assert.ok(F.zoomAt(1, 1, 1) >= .4); });
test('대장은 세 마당이고 마당마다 공격이 는다', () => { assert.deepEqual([1, .5, .1].map(F.acts), [0, 1, 2]); const at = ['slam', 'radial', 'charge']; const n = [0, 1, 2].map(a => F.bossList(at, 1, a, 12).length); assert.ok(n[0] < n[1] && n[1] < n[2]); for (const k of F.bossList(at, 1, 2, 12)) assert.ok(k in F.TELE, k); });
test('총알 수와 빠르기에는 위 끝이 있다', () => { for (const s of S) { assert.ok(F.bulSpd(1, s) <= 160); assert.ok(F.atkMax(1, s) <= 7); assert.ok(F.atkGap(1, s, false) >= .6); } assert.ok(F.bulMax(1) <= 70); });
test('기술을 고르는 횟수와 간격이 판 길이에 맞는다', () => { for (const s of S) { let t = 0; for (let n = 0; n < F.picks(s); n++) t += F.pickGap(s, n); assert.ok(t <= F.LEN(s) * 1.06 && t > F.LEN(s) * .6, s + ':' + t); } });
