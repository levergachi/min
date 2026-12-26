// 길잡이 약속: 하나씩 열린다 · 한 번 준 보상은 다시 주지 않는다 · 놀던 사람은 잠기지 않는다 · 막다른 길이 없다
import test from 'node:test'; import assert from 'node:assert/strict';
import * as P from '../shared/path.js';
const S = o => ({ runs: 0, stage: 1, atk: 0, eq: 0, pulls: 0, chars: 0, lead: '', earn: 1, fwin: 0, fbest: 0, fants: 0, flv: 0, part: 0, dun: 0, att: 0, camp: 0, trips: 0, job: '', plus: 0, loop: false, gold: 0, sugar: 0, stone: 0, old: false, works: null, claim: 0, sk: 0, free: false, idle: 0, ...o });
const COST = { atk: 40, earn: 60, camp: 260, fup: 12, plusGold: 90, plusStone: 6 };
const FULL = S({ runs: 9, stage: 12, atk: 5, eq: 3, pulls: 3, chars: 4, lead: 'A', earn: 3, fwin: 5, fbest: 7, fants: 1, flv: 1, dun: 1, att: 1, camp: 1, trips: 1, job: 'value', plus: 1, loop: true, sk: 1, works: { ore: 1, hire: 1, drill: 1, dig: 1 } });
test('기능마다 여는 퀘스트가 하나씩 있다', () => { for (const k of Object.keys(P.FEATS)) assert.equal(P.QUESTS.filter(q => q.open.includes(k)).length, 1, k); for (const q of P.QUESTS) { assert.ok(q.t.length <= 12 && q.why && q.how && q.way.length, q.id); for (const k of q.open) assert.ok(P.FEATS[k], k); assert.ok(P.CHAPS[q.ch]); assert.ok(!Array.isArray(q.say) || q.say.length === q.way.length, q.id + ' 말풍선 수'); } });
test('장은 거꾸로 가지 않는다', () => { for (let i = 1; i < P.LAST; i++) assert.ok(P.QUESTS[i].ch >= P.QUESTS[i - 1].ch, P.QUESTS[i].id); });
test('새 사람은 거의 다 잠겨 있고 하나씩 열린다', () => { const p = P.first(S(), true); assert.equal(Object.keys(P.FEATS).filter(k => P.isOpen(p, k)).length, 1); assert.ok(P.isOpen(p, 'signal'), '시장은 처음부터'); const seen = []; while (P.now(p)) { const q = P.skip(p); for (const k of q.open) assert.ok(P.isOpen(p, k)); assert.ok(q.open.length <= 3, q.id + ' 한 번에 셋까지'); seen.push(q.id); } assert.equal(seen.length, P.LAST); for (const k of Object.keys(P.FEATS)) assert.ok(P.isOpen(p, k)); });
test('놀던 사람은 아무것도 잠기지 않는다', () => { for (const s of [S({ stage: 9, runs: 40 }), S({ old: true }), S({ stage: 3, runs: 1 })]) { const p = P.first(s, false); for (const k of Object.keys(P.FEATS)) assert.ok(P.isOpen(p, k), k); } const p = P.first(S({ stage: 2, runs: 2 }), false); assert.equal(p.on, 1); assert.ok(P.isOpen(p, 'gear')); });
test('앞 퀘스트를 이미 해 뒀으면 지나가고, 하나만 할 땐 하나만 넘어간다', () => { const p = P.first(S(), true); assert.equal(P.advance(p, S()).length, 0); const L = P.advance(p, S({ runs: 1, stage: 2 })); assert.deepEqual(L.map(q => q.id), ['run1']); assert.ok(P.isOpen(p, 'up') && !P.isOpen(p, 'gear')); });
test('보상은 한 번만', () => { const p = P.first(S(), true), L = P.advance(p, S({ runs: 1, stage: 2 })); assert.equal(P.pay(p, L).gold, 60); assert.deepEqual(P.pay(p, L), {}); const r = P.restart(p); assert.deepEqual(P.pay(r, L), {}); });
test('다시 켜도 쓰던 기능은 잠기지 않는다', () => { const p = P.first(S({ stage: 30, runs: 200 }), false), r = P.restart(p); assert.equal(r.on, 1); for (const k of Object.keys(P.FEATS)) assert.ok(P.isOpen(r, k)); });
test('모자란 재료는 채워 주고 한 번뿐', () => { const p = P.first(S(), true); P.advance(p, S({ runs: 1, stage: 2 })); const t = P.topUp(p, S({ gold: 10 }), COST); assert.deepEqual(t, { gold: 30 }); assert.equal(P.topUp(p, S({ gold: 0 }), COST), null); });
test('땅속 일터는 열릴 단계가 되어야 퀘스트로 나온다', () => { for (const k in P.WORK) { const q = P.QUESTS.find(q => q.id === k + '1'), n = P.WORK[k][1]; if (q.off) { assert.ok(!P.avail(q, S({ stage: 50, works: {} }))); continue; } assert.ok(!P.avail(q, S({ stage: 50 }))); assert.ok(!P.avail(q, S({ stage: n - 1, works: {} }))); assert.ok(P.avail(q, S({ stage: n, works: {} }))); } });
test('다 해 둔 사람은 졸업만 남는다', () => { const p = P.first(S(), true); for (const k of P.EVS) if (k !== 'grad') P.ev(p, k); P.advance(p, FULL); assert.equal(P.now(p).id, 'grad'); P.ev(p, 'grad'); P.advance(p, FULL); assert.equal(p.end, 1); });
test('깨진 저장은 고치거나 새로 만든다', () => { for (const x of [null, 1, 'a', [], {}, { v: 9 }]) assert.equal(P.ensure(x), null); const q = P.ensure({ v: 1, on: 1, i: 1e9, ev: { put: 'x', bad: 3, hi: 500 }, keep: ['up', 'zzz', 'up'], top: 'no', skip: 3, bt: [1] }); assert.equal(q.i, P.LAST); assert.deepEqual(q.keep, ['up']); assert.deepEqual(q.ev, { hi: 99 }); assert.equal(q.top, ''); });

test('벌써 해 둔 퀘스트는 따로 표시되고, 차례가 와서 한 것과 구별된다', () => {
  const p = P.first(S(), true); assert.equal(P.advance(p, S()).length, 0); const L = P.advance(p, S({ runs: 1, stage: 2, atk: 1, eq: 1 })); assert.deepEqual(L.map(q => q.id), ['run1', 'atk', 'equip']); assert.deepEqual(L.pre, ['atk', 'equip']);
  assert.equal(P.now(p).id, 'st2'); assert.deepEqual(P.advance(p, S({ runs: 2, stage: 3, atk: 1, eq: 1 })).pre, []);
});
test('순서가 바뀌어도 하던 사람은 이어진다: 다시 시키지 않고, 열린 기능은 잠그지 않고, 보상을 두 번 주지 않는다', () => {
  assert.deepEqual([...P.OLD_ORDER].sort(), P.QUESTS.map(q => q.id).sort());
  for (let i = 0; i <= P.OLD_ORDER.length; i++) {
    const p = P.ensure({ v: 1, on: i < 34 ? 1 : 0, end: i < 34 ? 0 : 1, i, paid: i, ev: {}, keep: [] }), done = P.OLD_ORDER.slice(0, i); if (i < 34) assert.ok(!done.includes(P.QUESTS[p.i].id), i + ''); for (const k of done) for (const f of P.QUESTS.find(q => q.id === k).open) assert.ok(P.isOpen(p, f), k + ' ' + f);
    const again = P.ensure(JSON.parse(JSON.stringify(p))); assert.deepEqual(again, p); const L = P.advance(p, FULL); assert.ok(!L.some(q => done.includes(q.id))); const g = P.pay(p, L); assert.ok(!Object.keys(P.pay(p, L)).length || !g);
  }
  assert.ok(P.QUESTS.filter(q => !q.off).length <= 28); const id = P.QUESTS.map(q => q.id); assert.ok(id.indexOf('st2') <= 3 && id.indexOf('st3') <= 6, '싸움이 사이사이에 끼어 있다');
});
