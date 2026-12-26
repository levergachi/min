import test from 'node:test'; import assert from 'node:assert/strict'; import { holdStart, holdStop, heldJust, paceOf } from '../src/merge/hold.js';
const nap = ms => new Promise(r => setTimeout(r, ms));
test('누르고 있으면 이어지고 점점 빨라지고, 떼면 멈춘다', async () => { let n = 0, d = 0; holdStart(() => { n++; return true; }, k => { d = k; }, 10); await nap(700); holdStop(); const a = n; assert.ok(a >= 4, a); assert.equal(d, a); assert.ok(heldJust()); await nap(200); assert.equal(n, a); });
test('더 할 수 없으면 저절로 멈추고 한 번만 알린다', async () => { let n = 0, d = []; holdStart(() => ++n <= 3, k => d.push(k), 5); await nap(900); assert.deepEqual(d, [3]); holdStop(); assert.deepEqual(d, [3]); });
test('짧게 누르면 아무 일도 없다', async () => { let n = 0; holdStart(() => { n++; return true; }, () => { n += 100; }, 60); await nap(20); holdStop(); await nap(120); assert.equal(n, 0); });
test('빠르기: 줄어들되 바닥이 있다', () => { for (let i = 1; i < 120; i++) { assert.ok(paceOf(i).ms <= paceOf(i - 1).ms && paceOf(i).ms >= 36); assert.ok(paceOf(i).k >= paceOf(i - 1).k); } });
