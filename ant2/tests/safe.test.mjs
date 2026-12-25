// 저장 보호·첫 안내·시험 기록·합계 100% (W01·W03·W05·W09)
import test from 'node:test'; import assert from 'node:assert/strict';
import * as SV from '../src/merge/safe.js';
const box = (init = {}, o = {}) => { const m = new Map(Object.entries(init)); let n = 0; return { m, getItem: k => { if (o.blockGet) throw new Error('SecurityError'); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { n++; if (o.failAt === n) { const e = new Error('full'); e.name = 'QuotaExceededError'; throw e; } m.set(k, o.lieAt === n ? v.slice(0, 3) : v); }, removeItem: k => m.delete(k) }; };
const good = d => !!d && d.schema === 7;

test('읽기: 기록 없음과 읽지 못함을 구분하고 원본 글자를 돌려준다', () => {
  assert.equal(SV.readBox(box(), 'a', good).state, 'none');
  assert.equal(SV.readBox(box({ a: '{"schema":7}' }), 'a', good).state, 'ok');
  for (const raw of ['{"schema":7', '', 'null', '[]', '{"schema":6}']) { const r = SV.readBox(box({ a: raw }), 'a', good); assert.equal(r.state, 'bad', raw); assert.equal(r.raw, raw); }
  assert.equal(SV.readBox(box({}, { blockGet: true }), 'a', good).state, 'bad');
});
test('쓰기: 두 번째 칸에서 막히면 첫 칸도 예전 글자로 돌아간다', () => {
  const s = box({ a: '옛1', b: '옛2' }, { failAt: 2 }); assert.equal(SV.writeAll(s, [['a', '새1'], ['b', '새2']]), 'QuotaExceededError'); assert.equal(s.m.get('a'), '옛1'); assert.equal(s.m.get('b'), '옛2');
  const n = box({ a: '옛1' }, { failAt: 2 }); assert.ok(SV.writeAll(n, [['a', '새1'], ['b', '새2']])); assert.equal(n.m.get('a'), '옛1'); assert.equal(n.m.has('b'), false);
});
test('쓰기: 적힌 글자가 다르면 성공으로 치지 않는다', () => { const s = box({ a: '옛 기록' }, { lieAt: 1 }); assert.ok(SV.writeAll(s, [['a', '새로운 기록']])); assert.equal(s.m.get('a'), '옛 기록'); assert.equal(SV.writeAll(box(), [['a', '1'], ['b', '2']]), ''); });
test('보관: 읽지 못한 원본은 세 벌까지 따로 남는다', () => { const s = box(); for (let i = 0; i < 4; i++) SV.keepCopy(s, 'bad', { raw: i }); assert.deepEqual([0, 1, 2].map(i => JSON.parse(s.m.get('ac2:v1:keep:bad' + i)).raw), [0, 1, 3]); });
test('서버 비교: 앞선 쪽을 가리고, 읽지 못하는 서버 사본은 bad', () => {
  const me = { schema: 7, cloud: { rev: 5 } }, sv = (rev, dev) => JSON.stringify({ schema: 7, cloud: { rev, dev } });
  assert.equal(SV.compareCloud(me, sv(8, 'B'), 'A').k, 'theirs'); assert.equal(SV.compareCloud(me, sv(8, 'A'), 'A').k, 'mine'); assert.equal(SV.compareCloud(me, sv(5, 'B'), 'A').k, 'same'); assert.equal(SV.compareCloud(me, sv(3, 'B'), 'A').k, 'mine');
  for (const b of ['{', 'null', '{"schema":1}', undefined]) assert.equal(SV.compareCloud(me, b, 'A').k, 'bad');
});
test('첫 안내: 뒤로 가지 않고, 끄면 멈추며, 기존 이용자는 처음부터 끝난 상태', () => {
  const g = SV.guideOf(null, true); assert.equal(g.step, 'new'); assert.ok(SV.guideNext(g, 'won')); assert.equal(SV.guideNext(g, 'play'), false); assert.equal(g.step, 'won'); g.off = 1; assert.equal(SV.guideOn(g, 'won'), false);
  assert.equal(SV.guideOf(null, false).step, 'done'); assert.equal(SV.guideOf('깨짐', true).step, 'done');
});
test('시험 기록: 정해진 칸만 남고 이름·코드·보유 종목은 버린다', () => {
  const s = box(); SV.logAdd(s, { v: 'm2-5', kind: 'run', st: 3, win: 1, nick: '가짜이름', code: 'X', chat: '말', pos: ['NVDA'] }); assert.deepEqual(SV.logRead(s), [{ v: 'm2-5', kind: 'run', st: 3, win: 1 }]);
  for (let i = 0; i < 100; i++) SV.logAdd(s, { st: i }); assert.equal(SV.logRead(s).length, 80); assert.equal(SV.logRead(s)[79].st, 99); assert.deepEqual(SV.logRead(box({ 'ac2:v1:log': '{' })), []);
});
test('기여도 합은 언제나 정확히 100', () => { let x = 7; const r = () => (x = x * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 500; i++) { const L = Array.from({ length: 1 + (r() * 12 | 0) }, () => r() * 10 ** (r() * 9 | 0)); assert.equal(SV.share100(L).reduce((a, v) => a + v, 0), 100); } assert.deepEqual(SV.share100([0, 0]), [0, 0]); assert.deepEqual(SV.share100([1, 1, 1]).sort(), [33, 33, 34]); });
