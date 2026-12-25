import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import * as TL from '../src/merge/story.js'; import * as MP from '../src/merge/maps.js'; import * as FO from '../src/merge/foes.js'; import * as QU from '../src/merge/quest.js';
const N = 240, S = Array.from({ length: N }, (_, i) => TL.story(i + 1));
test('같은 단계는 늘 같은 이야기, 물어보는 순서와 상관없다', async () => { const B = await import('../src/merge/story.js?again=1'); for (const s of [200, 7, 61, 1, 33]) assert.deepEqual({ ...B.story(s) }, { ...TL.story(s) }); assert.equal(TL.story(0).k, 's1'); assert.ok(TL.story(99999).k); });
test('여섯 단계 안에 같은 이야기가 없고 바로 앞과 맵·규칙·마지막이 겹치지 않는다', () => {
  let same = 0, rule = 0; S.forEach((q, i) => { for (let j = Math.max(0, i - TL.GAP + 1); j < i; j++) assert.notEqual(S[j].k, q.k, '단계 ' + (i + 1)); if (!i) return; assert.notEqual(S[i - 1].map, q.map, '맵 ' + (i + 1)); if (S[i - 1].fin === q.fin) same++; if (q.rule !== 'none' && S[i - 1].rule === q.rule) rule++; }); assert.ok(same < N * .12, '마지막 연속 ' + same); assert.equal(rule, 0);
});
test('이야기 24가지 이상, 60단계 안에 맵 18가지 이상, 모든 이야기가 실제로 나온다', () => { assert.ok(TL.ALL.length >= 24); assert.ok(new Set(S.slice(0, 60).map(q => q.map)).size >= 18); const seen = new Set(S.map(q => q.k)); for (const t of TL.ALL) assert.ok(seen.has(t.k), t.k); assert.equal(new Set(TL.ALL.map(t => t.k)).size, TL.ALL.length); assert.equal(new Set(TL.ALL.map(t => t.n)).size, TL.ALL.length); });
test('첫 다섯 단계는 정해져 있고 열 번째마다 장의 마지막', () => { assert.deepEqual(S.slice(0, 5).map(q => q.k), ['s1', 's2', 's3', 's4', 's5']); for (let s = 10; s <= 60; s += 10) { assert.ok(S[s - 1].end); assert.equal(S[s - 1].k, TL.CHAPTERS[s / 10 - 1].end.k); } S.forEach((q, i) => { const t = TL.ALL.find(t => t.k === q.k); if (i > 5) assert.ok(t.from <= i + 1); }); });
test('흐름은 조용히 시작해 끝 20%에 가장 많고, 사건은 미션·보스 자리와 떨어져 있다', () => {
  for (const t of TL.ALL) {
    const s = Math.max(6, t.from), top = 200, A = []; for (let i = 0; i <= 100; i++) { const u = i / 100, v = FO.crowdAt(u, top, s) * (u < .06 ? 1 : TL.crowdMul(t, u)); assert.ok(v > .4 && v < 420, t.k + u); A.push(v); }
    assert.ok(Math.max(...A.slice(0, 13)) < 14, t.k + ' 시작'); assert.ok(Math.max(...A.slice(80)) >= Math.max(...A.slice(0, 78)), t.k + ' 끝'); assert.equal(t.mix[0][0], 0);
    for (const [u, k] of t.ev) { assert.ok(TL.EV.includes(k), k); assert.ok(u > .19 && u < .96); for (const m of [.17, .5, .83]) assert.ok(Math.abs(u - m) >= .04, t.k + ' 미션 ' + u); for (const b of [1 / 3, 2 / 3]) assert.ok(Math.abs(u - b) >= .05, t.k + ' 보스 ' + u); }
    t.ev.forEach((e, i) => i && assert.ok(e[0] > t.ev[i - 1][0])); assert.equal(t.mid.length, 2); for (const m of t.mid) assert.ok(m === 'mid' || m === 'gift' || m === 'hunt' || (TL.packN(m) >= 3 && TL.packN(m) <= 10), m);
    assert.ok(TL.FIN[t.fin] && TL.RULE[t.rule] && TL.CV[t.cv]); for (const m of t.mix) assert.ok(TL.MIX[m[1]]); for (const m of t.maps) assert.ok(MP.KEYS.includes(m), m); assert.equal(t.b.length, 3); for (const x of [...t.b, t.p]) assert.ok(x.length <= 26, x); assert.ok(t.n.length <= 14);
  }
});
test('특별 규칙: 어떤 상황에서도 멈추지 않고 값이 정해진 폭 안에 있다', () => {
  for (const k of Object.keys(TL.RULE)) { const r = TL.ruleNew(k, 0, 0), c = {}; for (let i = 0; i < 9000; i++) { for (const e of TL.ruleStep(r, .033, { x: Math.sin(i / 90) * 500, y: i * .8, u: i / 9000, busy: i % 900 > 700, rng: () => (i * 37 % 100) / 100 })) c[e.t] = (c[e.t] || 0) + 1; assert.ok(Math.abs(r.vx) <= 47 && Math.abs(r.vy) <= 47 && r.slow >= .44 && r.slow <= 1 && r.bog >= .6 && r.sl >= 3); } if (k === 'train' || k === 'parade') assert.ok(c.lane > 20); if (k === 'lava') assert.ok(c.vent > 30); if (k === 'scan') assert.ok(c.scan > 20); if (k === 'dream') assert.ok(c.slow > 15); }
});
test('열차는 예고가 끝난 뒤에만 지나가고 선로 밖은 안전하다', () => { const L = { y: 100, t: .5, m: 1.9, d: 1, go: 0 }; assert.equal(TL.laneHit(L, 0, 100, 0, 300), false); let hit = 0; for (let t = 0; t > -1.25; t -= .02) { Object.assign(L, { t, go: 1 }); if (TL.laneHit(L, 0, 100, 0, 300)) hit++; assert.equal(TL.laneHit(L, 0, 100 + TL.TRAIN.h + 1, 0, 300), false); } assert.ok(hit > 5 && hit < 45); });
/* 읽기 쉬움: 바닥과 예고·총알의 색 차이(CIE Lab) */
const lab = h => { const c = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); return labc(c); }, labc = c => { const l = c.map(v => v > .04045 ? ((v + .055) / 1.055) ** 2.4 : v / 12.92), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, X = f((l[0] * .4124 + l[1] * .3576 + l[2] * .1805) / .95047), Y = f(l[0] * .2126 + l[1] * .7152 + l[2] * .0722), Z = f((l[0] * .0193 + l[1] * .1192 + l[2] * .9505) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; }, dE = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), over = (b, c, a) => rgb(b).map((v, i) => v * (1 - a) + c[i] / 255 * a);
test('맵 18가지 이상, 어떤 바닥에서도 빨간 예고와 총알이 또렷하다', () => {
  assert.ok(MP.MAPS.length >= 18); assert.equal(new Set(MP.KEYS).size, MP.KEYS.length);
  for (const m of MP.MAPS) { const fillC = m.dark ? [240, 84, 56, .36] : [228, 72, 46, .2]; assert.ok(dE(lab(m.b), labc(over(m.b, fillC, fillC[3]))) > 11, m.k + ' 예고 바닥'); assert.ok(dE(lab(m.b), lab('#E4482E')) > 45, m.k + ' 총알'); assert.ok(Math.max(dE(lab(m.b), lab('#FFFCF4')), dE(lab(m.b), lab('#A4372B'))) > 40, m.k + ' 테두리'); assert.equal(m.props.length, 3); assert.equal(typeof m.big, 'function'); assert.equal(typeof m.wall, 'function'); }
});
test('연결: rush.js 가 이야기와 맵을 쓰고 모든 사건을 다룬다', () => { const R = fs.readFileSync(new URL('../src/merge/rush.js', import.meta.url), 'utf8'); for (const k of TL.EV) assert.ok(R.includes("k === '" + k + "'"), k); assert.ok(R.includes("story.js?v=m2-8") && R.includes("maps.js?v=m2-8")); });
