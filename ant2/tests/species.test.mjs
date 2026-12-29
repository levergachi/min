// 캐릭터 명부·종족·꾸미기·저장 크기의 약속
import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs'; import { createHash } from 'node:crypto';
import { ORDER, ROSTER, NAMES, SECTORS, nameOf } from '../src/merge/roster.js';
import { UNI } from '../src/merge/universe.js'; import { dressAll } from '../src/merge/skins.js'; import { LOOKS, PAL } from '../src/merge/looks.js'; import { SPN, makeSpecies } from '../src/merge/species.js';
import * as Y from '../src/merge/style.js'; import * as M from '../shared/merge.js?v=m2-25';
const G = ['일반', '고급', '정예', '영웅', '유니크', '레전드', '신화'], sum = L => createHash('sha256').update(L.join('\n')).digest('hex').slice(0, 16);
import * as GW from '../shared/grow.js';
test('저장 번호: 예전 698명과 이번에 더한 친구의 순서가 그대로다', () => { assert.equal(ORDER.length, 1326); assert.equal(new Set(ORDER).size, ORDER.length); assert.equal(sum(ORDER.slice(0, 698)), '73011624c0e63912'); assert.equal(sum(ORDER), 'b9fff23408848ac1'); });
test('찾을 수 있는 종목마다 캐릭터가 하나씩 있다', () => { const h = new Set(ORDER), miss = UNI.filter(u => !h.has(u.m === 'KR' ? u.n : u.s)).map(u => u.s); assert.deepEqual(miss, ['BRK-B']); });
test('명부의 분야·등급·이름이 모두 있다', () => { for (const c of ROSTER) { assert.ok(SECTORS[c.sec], c.id); assert.ok(G.includes(c.gr), c.id); assert.ok(nameOf(c.id)); } });
const D = new Map(ORDER.map((id, i) => [id, LOOKS[i]])), L = ORDER.map((id, i) => ({ id, sec: ROSTER.find(r => r.id === id)?.sec || '지수ETF', t: i % 7, name: nameOf(id), biz: UNI.find(u => (u.m === 'KR' ? u.n : u.s) === id)?.biz || '', pr: i < 698 ? 'orb' : '' }));
test('종족 45가지 이상, 한 종족이 너무 많지 않고 이름이 겹치지 않는다', () => { const n = {}, ch = new Set(); for (const [id, d] of D) { assert.ok(SPN[d.a.sp], id); n[d.a.sp] = (n[d.a.sp] || 0) + 1; assert.ok(d.a.pr, id); ch.add(d.ch); } assert.ok(Object.keys(n).length >= 45, Object.keys(n).length); assert.ok(Math.max(...Object.values(n)) < 60); assert.equal(ch.size, D.size); assert.equal(D.get('ISRG').a.sp, 'surgeon'); assert.equal(D.get('NVDA').a.sp, 'dragon'); });
test('같은 종족·색·모양이 되풀이되는 일이 드물다', () => { const k = {}; for (const d of D.values()) { const q = [d.a.sp, d.a.c1, d.a.v].join(); k[q] = (k[q] || 0) + 1; } assert.ok(Object.values(k).filter(v => v > 1).length < 20); });
test('모습표는 저장 번호와 줄 수가 같고, 새 모습을 뽑는 도구도 돌아간다', () => { assert.equal(LOOKS.length, ORDER.length); const a = dressAll(L.slice(0, 200)); for (const d of a.values()) assert.ok(SPN[d.a.sp] && d.a.pr && d.ch); });
test('유명한 작품·상표 이름을 쓰지 않는다', () => { for (const d of D.values()) assert.doesNotMatch(d.ch, /원펀|사이어|사이언|손오공|루피|탄지로|나루토|피카츄|마리오|토르|아이언맨|메가트론|옵티머스/); });
test('변신과 꾸미기: 값이 깨져도 고쳐지고, 사지 않은 것은 못 쓴다', () => {
  const y = Y.fixSty({ f: 99, c: 26, e: 'x', b: 3, m: -4, t: 9, o: 'c1b3zz?!b3' }); assert.equal(y.f, Y.FORMS.length - 1); assert.equal(y.c, 0); assert.equal(y.b, 3); assert.equal(y.t, 0); assert.equal(y.o, 'c1b3');
  const z = Y.freshSty(); assert.equal(Y.buySty(z, 'b', 2, 249), -1); assert.equal(z.o, ''); assert.equal(Y.buySty(z, 'b', 2, 250), 250); assert.equal(z.b, 2); assert.equal(Y.buySty(z, 'b', 2, 999), -1); assert.equal(Y.formOf(Y.fixSty({ f: 9 }), 10), 3); assert.equal(Y.KINDS.c[1].length, PAL.length + 1);
  for (const s of [1, 8, 55, 200]) { const c = Y.styCode(z, s); assert.match(c, /^[0-9a-z]{6}$/); assert.equal(Y.readCode(c).b, 2); } assert.equal(Y.readCode('zzzzzz'), null); assert.equal(Y.readCode('<b>'), null);
  for (const q of Y.FORMS) if (q[2]) { assert.ok(SPN[q[2]]); assert.ok(PAL[q[3]]); } });
test('모두 가진 저장도 서버 한 칸(6000자)에 들어가고 그대로 돌아온다', () => {
  const r = M.freshRush(1); ORDER.forEach((id, i) => { r.ch[id] = 1 + i * 7 % 60; }); r.stage = 200; r.gear = Array.from({ length: 150 }, (_, i) => ({ id: i + 1, i: i % 41, g: i % 7, p: i % 18, t: 3, o: [[0, 9], [1, 9], [2, 9]], l: 1 })); r.eq = [1, 2, 3, 4, 5, 6, 7, 8]; r.sty.o = Y.KEYS.flatMap(k => Y.KINDS[k][1].map((_, i) => i > Y.KINDS[k][3] ? k + i.toString(36) : '')).join('');
  const s = M.packRush(M.fixRush(r)), b = M.unpackRush(s); console.log('# 저장', s.length, '자(러시)', M.packRush({ ...M.fixRush(r), gear: [], eq: [0, 0, 0, 0, 0, 0, 0, 0] }).length); assert.ok(s.length <= 4700, s.length); assert.equal(Object.keys(b.ch).length, ORDER.length); assert.ok(b.ch.NVDA > 0); assert.equal(b.sty.o, M.fixRush(r).sty.o); });
test('예전 저장에는 꾸미기 칸이 없어도 된다', () => { const f = M.fixRush({ v: 3, stage: 30, ch: { NVDA: 4, KO: 2 }, lead: 'NVDA' }); assert.equal(f.ch.NVDA, 4); assert.equal(f.lead, 'NVDA'); assert.deepEqual(f.sty, Y.freshSty()); });
test('화면에 적은 확률과 뽑는 규칙이 같다', () => { const s = readFileSync(new URL('../src/merge/rush.js', import.meta.url), 'utf8'); const rt = JSON.parse('[' + s.match(/RATEC = \[([^\]]+)\]/)[1].replace(/(^|[ ,])\./g, '$10.') + ']'); assert.deepEqual(rt, [24, 30, 24, 14, 6, 1.7, .3]); assert.deepEqual([GW.NEWP, GW.OWNP], [.35, .15]); assert.match(s, /30%는 오늘 손님 가운데에서, 나머지의 ' \+ GW\.NEWP \* 100 \+ '%는 아직 못 만난 친구 가운데에서, ' \+ GW\.OWNP \* 100/); assert.match(s, /R\(\) < \.3\) id = pick\(hot\); else id = GW\.pickOne/); });
