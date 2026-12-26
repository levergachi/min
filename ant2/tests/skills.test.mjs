import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../shared/skills.js';
import { SPN } from '../src/merge/species.js';
import { SECTORS } from '../src/merge/roster.js';
const q = (id, sp, sec, g = 2, star = 0, o = {}) => ({ id, sp, sec, g, star, ...o });
test('계열 열 가지, 계열마다 기술 넷. 모든 종족이 어느 한 계열에 든다', () => {
  assert.equal(Object.keys(S.CLANS).length, 10); const all = []; for (const k in S.CLANS) { assert.equal(S.CLANS[k].sk.length, 4); for (const [id, n] of S.CLANS[k].sk) { assert.ok(S.SKILL[id], id); assert.equal(S.fxs(id).length, 3); all.push(n); } }
  assert.equal(new Set(all).size, 40, '기술 이름 40가지'); const L = Object.values(S.CLANS).flatMap(c => c.sp.split(' ')); assert.equal(new Set(L).size, L.length); for (const k in SPN) assert.ok(L.includes(k), k);
  const used = new Set([...S.BASIC, ...Object.values(S.CLANS).flatMap(c => c.sk.map(x => x[0]))]); for (const id in S.SKILL) assert.ok(used.has(id), id + ' 를 쓰는 계열이 없음');
});
test('업종은 모두 특성 하나를 가진다', () => { const known = new Set(Object.keys(SECTORS)); assert.ok(known.size > 25); for (const s of known) assert.ok(S.TRAITS[S.traitOf(s)], s); assert.equal(S.traitOf('반도체'), 'chain'); assert.equal(S.traitOf('레버리지'), 'swing'); assert.ok(S.traitV('chain', 4) > S.traitV('chain', 0)); });
test('팀이 비면 내 개미의 기술만, 안 데려간 캐릭터의 기술은 나오지 않는다', () => {
  const P = S.poolOf([], ''); assert.equal(Object.keys(P).length, 11); assert.ok(Object.values(P).every(x => !x.who)); const T = [q('삼성전자', 'whale', '반도체', 5, 0)], R = S.poolOf(T, ''); const own = Object.values(R).filter(x => x.who); assert.equal(own.length, 2); assert.ok(own.every(x => x.who === '삼성전자' && x.tr === 'chain' && x.clan === 'sea'));
  assert.equal(Object.values(S.poolOf([q('삼성전자', 'whale', '반도체', 5, 2)], '')).filter(x => x.who).length, 4, '★3 이면 넷');
});
test('등급과 별이 높을수록 세다. 같은 기술은 더 센 쪽이 맡는다', () => {
  for (let g = 1; g < 7; g++) assert.ok(S.power(g, 0) > S.power(g - 1, 0)); assert.ok(S.power(3, 4) > S.power(3, 0)); const P = S.poolOf([q('a', 'cat', '금융', 1, 2), q('b', 'tiger', '금융', 6, 2)], ''); for (const [id] of S.CLANS.beast.sk) assert.equal(P[id].who, 'b');
});
test('같은 계열이라도 캐릭터마다 먼저 배우는 기술이 다르다', () => { const F = new Set(['NVDA', 'TSLA', 'AAPL', 'KO', 'JNJ', 'META', 'V', 'WMT'].map(id => S.skillsOf({ id, sp: 'dragon' })[0][0])); assert.ok(F.size >= 3); });
test('전직하면 내 개미의 기술 계열이 바뀐다', () => { for (const j in S.JOB_CLAN) { const P = S.poolOf([], j); for (const [id] of S.CLANS[S.JOB_CLAN[j]].sk) assert.ok(P[id]); } });
test('팀 세트: 같은 계열·업종·짝꿍·무지개, 하나만 더 있으면 켜지는 것도 알려 준다', () => {
  const on = T => S.teamSets(T).filter(x => x.on).map(x => x.id); assert.deepEqual(on([q('a', 'cat', '금융')]), []); assert.deepEqual(on([q('a', 'cat', '금융'), q('b', 'tiger', '반도체')]), ['c-beast']); assert.ok(on([q('a', 'cat', '금융'), q('b', 'owl', '금융')]).includes('s-금융'));
  assert.ok(on([q('NVDA', 'dragon', '반도체'), q('NVDL', 'cat', '레버리지')]).includes('p-NVDANVDL')); assert.ok(on([q('a', 'cat', '1'), q('b', 'owl', '2'), q('c', 'mage', '3'), q('d', 'bot', '4')]).includes('mix')); assert.ok(S.teamSets([q('NVDA', 'dragon', '반도체')]).some(x => !x.on && x.need - x.have === 1));
  const T = [q('a', 'cat', '금융'), q('b', 'tiger', '반도체')], P = S.poolOf(T, ''), Z = S.setSum(S.teamSets(T), P); for (const id in P) assert.equal(Z.mul[id] || 1, P[id].who ? 1.2 : 1);
});
test('추천 팀: 세트가 켜지면 조금 약해도 함께 고른다. 사람 수를 지킨다', () => { const v = { a: 10, b: 9, c: 8.8, d: 1 }, L = [q('a', 'cat', '1'), q('b', 'owl', '2'), q('c', 'tiger', '3'), q('d', 'bot', '4')], T = S.bestTeam(L, 2, x => v[x.id]); assert.deepEqual(T.map(x => x.id), ['a', 'c']); assert.equal(S.bestTeam(L, 9, x => v[x.id]).length, 4); });
test('합성: 별은 절대 내려가지 않고 팀은 쓰지 않는다', () => {
  const at = [1, 3, 6, 10, 16], ch = { a: 20, b: 5, c: 9, d: 1, e: 18 }, gr = id => id === 'e' ? 1 : 0, star = n => { let s = 0; at.forEach((x, i) => { if (n >= x) s = i; }); return s; };
  const L = S.spare(ch, gr, at, ['c'], 0); assert.deepEqual(L.map(x => x.id), ['a', 'b']); assert.deepEqual(S.spare(ch, gr, at, [], 0, true).map(x => x.id), ['a']); const P = S.fusePlan(L, 0); assert.equal(P.tot, 6); assert.equal(P.n, 2); for (const [id, k] of P.use) assert.equal(star(ch[id] - k), star(ch[id]));
  assert.equal(P.use.reduce((s, x) => s + x[1], 0), P.n * P.c); assert.equal(S.fusePlan(L, 6).n, 0); assert.equal(S.fusePlan([], 0).n, 0); assert.equal(S.FUSE.length, 7);
});
