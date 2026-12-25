import test from 'node:test'; import assert from 'node:assert/strict';
import { fixOpt, DEF, loud, OPT, dprOf, skipFrame, gfx } from '../src/merge/settings.js';
import { SCENES, STEPS, notesAt, melody, ambOf, AMBS, STING } from '../src/merge/bgm.js';
import { tuneOf, tuneNow, eventOf, EVENTS, TUNE, leftOf } from '../src/merge/admin.js';
test('설정: 틀린 값은 기본값, 넘치는 값은 끝값, 모르는 칸은 버림', () => {
  for (const x of [null, undefined, [], 'x', 3]) assert.deepEqual(fixOpt(x), { ...DEF });
  const q = fixOpt({ vol: NaN, zoom: 999, fxa: -5, gfx: 'ultra', num: '1', fps: 30, flash: true, nDot: 0, hand: 'l', x: 1 }); assert.deepEqual([q.vol, q.zoom, q.fxa, q.gfx, q.num, q.fps, q.flash, q.nDot, q.hand, 'x' in q], [100, 125, 20, 'auto', 2, 30, 1, 0, 'l', false]); assert.deepEqual(fixOpt(q), q);
});
test('설정: 크기·그래픽·절전', () => { assert.equal(loud(0), 0); assert.equal(loud(100), 1); assert.ok(loud(50) < .5); globalThis.devicePixelRatio = 3; assert.equal(dprOf(2), 2); OPT.gfx = 'low'; assert.equal(dprOf(2), 1.25); assert.ok(gfx().part < 1 && !gfx().shade); OPT.gfx = 'auto'; assert.equal(skipFrame(10, 0), false); OPT.fps = 30; assert.equal(skipFrame(10, 0), true); assert.equal(skipFrame(33, 0), false); OPT.fps = 60; });
test('음악: 장면마다 정해진 범위의 음만, 같은 칸은 늘 같은 소리, 서른두 마디가 끊기지 않음', () => {
  const K = new Set(['pd', 'bs', 'pl', 'bl', 'sk', 'fl', 'ld', 'tm', 'sn', 'ht', 'ep', 'kk', 'rm', 'ma', 'ar', 'cr', 'br']);
  for (const k in SCENES) for (const l of [0, .3, .6, 1]) { let gap = 0; for (let i = 0; i < STEPS; i++) { const a = notesAt(k, i, l); assert.deepEqual(a, notesAt(k, i, l)); assert.deepEqual(a, notesAt(k, i + STEPS * 0, l)); gap = a.length ? 0 : gap + 1; assert.ok(gap < 9, k + i); assert.ok(a.length <= 10); for (const [q, m, d, v] of a) { assert.ok(K.has(q)); assert.ok(m === 0 || (m >= 30 && m <= 100), k + m); assert.ok(d > 0 && d <= 16 && v > 0 && v <= .4); } } }
});
test('음악: 전투는 세질수록 소리가 쌓인다', () => { const n = l => { let c = 0; for (let i = 0; i < 256; i++) c += notesAt('battle', i, l).length; return c; }; assert.ok(n(0) < n(.2) && n(.2) < n(.5) && n(.5) < n(.85)); assert.ok(SCENES.battle.bpm(1) > SCENES.battle.bpm(0) + 30); });
test('음악: 가락의 강박은 화음 음, 장면마다 가락이 다름', () => { const seen = new Set(); for (const k in SCENES) for (const s of [0, 1]) { const m = melody(k, s); seen.add(JSON.stringify(m.map(q => q[1]))); for (const [at, n] of m) if (at % 8 === 0) assert.ok(SCENES[k].ch[s * 8 + (at >> 4)].some(c => (c - n) % 12 === 0), k + at); } assert.equal(seen.size, 14); assert.ok(STING.win.length > 8 && STING.lose.length > 4); });
test('주변 소리: 맵 이름으로 고름', () => { assert.deepEqual(['여의도 증권거리', '반도체 공단', '원자재 사막', '한밤의 나스닥', '빙하 채권 고원', '심해 도시', '우주 정거장', '화산', '아파트 단지', ''].map(ambOf), ['street', 'hum', 'wind', 'street', 'wind', 'wave', 'space', 'fire', 'street', 'wind']); for (const k in AMBS) if (k) assert.equal(ambOf(k), k); });
test('방장 이벤트: 시간 안에서만, 한도 안에서만, 이상한 값은 무시', () => {
  const t = 1e12; assert.equal(tuneNow({ ev: { k: 'gold', u: t + 1000 } }, t).gold, 2); assert.equal(tuneNow({ ev: { k: 'gold', u: t - 1 } }, t).gold, 1); assert.equal(tuneNow({ tune: { gold: 9 }, ev: { k: 'gold', u: t + 1000 } }, t).gold, 10); for (const e of [null, {}, { k: 'constructor', u: t + 9 }, { k: 'gold', u: 'x' }, { k: 'gold', u: t + 9e9 }]) { assert.equal(eventOf({ ev: e }, t), null); assert.deepEqual(tuneNow({ ev: e }, t), tuneOf()); }
  for (const k in EVENTS) for (const q in EVENTS[k][1]) assert.ok(q in TUNE); assert.equal(leftOf(90 * 60000), '1시간 30분'); assert.equal(leftOf(1), '1분');
});
