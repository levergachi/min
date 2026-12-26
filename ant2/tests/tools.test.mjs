import test from 'node:test'; import assert from 'node:assert/strict';
globalThis.document = { createElement: () => ({}), head: { append() {} } }; const { TOOLS, MY, GO } = await import('../src/merge/mktab.js');
const run = (k, o) => Object.fromEntries(TOOLS.find(t => t[0] === k)[4](o).map(r => [r[0], r[1]]));
test('물타기: 평균 단가와 본전까지', () => { const r = run('avg', { p: 100, n: 10, q: 80, m: 10 }); assert.equal(r['새 평균 단가'], '90'); assert.equal(r['본전까지 올라야 할 폭'], '+12.50%'); assert.equal(TOOLS[0][4]({ p: 1, n: 0, q: 1, m: 0 }), null); });
test('목표: 손익비', () => { const r = run('goal', { p: 50, n: 20, g: 15, l: 7 }); assert.equal(r['목표 가격'], '57.5'); assert.equal(r['손익비'], '2.14배'); });
test('레버리지: 되풀이되면 단순 배수보다 낮다', () => { const r = run('lev', { a: 10, b: -10, x: 3, r: 5 }); assert.equal(r['1배 상품'], '-4.90%'); assert.equal(r['3배 상품'], '-37.60%'); });
test('환율 포함: 주가와 환율 몫', () => { const r = run('fx', { p: 100, q: 110, n: 10, a: 1400, b: 1450 }); assert.equal(r['원화 수익'], '+195,000원'); });
test('바깥 주소는 모두 https', () => { for (const u of [...MY.map(m => m[1]), ...GO.map(g => g[2])]) assert.equal(new URL(u).protocol, 'https:'); });
