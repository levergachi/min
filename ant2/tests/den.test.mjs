// 내 굴 규칙(shared/den.js) 단위 테스트: node --test tests/den.test.mjs
import test from 'node:test'; import assert from 'node:assert/strict';
import * as D from '../shared/den.js'; import { newAccount } from '../shared/account.js';
const rng = s => () => (s = s * 16807 % 2147483647) / 2147483647;
const mk = () => { const a = newAccount('t'); D.ensureDen(a); return a; };
const run = (a, r, flow = D.newFlow()) => { const f = D.newFight(a.den, a.level), log = []; let n = 0; while (!f.done && n++ < 3000) log.push(...D.step(f, flow, r)); f.log = log; return f; };

test('첫 강화는 시작 골드로 바로 가능', () => { const a = mk(); D.gain(a, 60, 'welcome'); assert.ok(D.canUp(a, 'atk')); assert.equal(D.up(a, 'atk'), 30); assert.equal(a.gold, 30); assert.equal(a.den.up.atk, 2); });
test('골드가 모자라면 아무것도 바뀌지 않음', () => { const a = mk(); a.gold = 29; const b = JSON.stringify(a); assert.equal(D.up(a, 'atk'), 0); assert.equal(JSON.stringify(a), b); });
test('강화할수록 효과·비용이 항상 커짐(1~3000)', () => { for (let L = 1; L < 3000; L++) { assert.ok(D.atkOf(L + 1) > D.atkOf(L)); assert.ok(D.wallOf(L + 1) > D.wallOf(L)); assert.ok(D.earnOf(L + 1) > D.earnOf(L)); for (const k of D.KINDS) assert.ok(D.costOf(k, L + 1) > D.costOf(k, L)); } });
test('한 파도는 45초 안에 끝나고 몬스터 수가 맞음', () => { for (const w of [1, 5, 50, 5000]) { const a = mk(); a.den.wave = w; const f = run(a, rng(w)); assert.ok(f.done && f.t < 45, w + ':' + f.t); if (f.win) assert.equal(f.log.filter(e => e.type === 'kill' || e.type === 'leak').length, f.total); } });
test('이기면 다음 파도, 지면 네 칸 뒤에서 다시', () => {
  const a = mk(); a.den.wave = 9; a.den.best = 9; const S = (win, wave) => D.settle(a, { win, wave, killed: 3, total: 10 });
  S(false, 9); assert.deepEqual([a.den.wave, a.den.hold, a.den.best], [5, 4, 9]); for (const w of [5, 6, 7, 8]) S(true, w); assert.deepEqual([a.den.wave, a.den.hold, a.den.best], [9, 0, 9]); S(true, 9); assert.deepEqual([a.den.wave, a.den.best], [10, 10]);
  a.den.wave = 2; S(false, 2); assert.equal(a.den.wave, 1);
});
test('골드·방 단계는 져도 줄지 않음', () => { const a = mk(); a.den.wave = 400; a.gold = 77; const f = run(a, rng(3)); assert.equal(f.win, false); D.settle(a, f); assert.ok(a.gold >= 77); assert.deepEqual(a.den.up, { atk: 1, wall: 1, earn: 1 }); });
test('파도 구성: 같은 번호는 같은 구성, 안 풀린 몬스터는 안 나옴, 새 몬스터는 바로 나옴, 보스 4종', () => {
  const kinds = new Set(); for (let w = 1; w <= 400; w++) { const p = D.planWave(w); assert.deepEqual(p, D.planWave(w)); assert.ok(p.mobs.length <= 31 && p.mobs.length >= 10); for (const m of p.mobs) { if (m.type === 'boss') { assert.equal(w % 5, 0); kinds.add(m.boss); } else assert.ok(D.MOBS[m.type].from <= w); assert.ok(m.hp >= 1 && Number.isSafeInteger(m.hp)); } assert.equal(p.mobs.filter(m => m.type === 'boss').length, w % 5 === 0 ? 1 : 0); }
  assert.equal(kinds.size, 4); for (const [k, m] of Object.entries(D.MOBS)) assert.ok(D.planWave(m.from).mobs.some(x => x.type === k), k);
});
test('스킬: 파도에 따라 열리고, 대기시간·직접 누르기 +30%·보이는 몬스터만', () => {
  assert.deepEqual([1, 6, 13, 21, 31].map(b => D.skillsOf(b).length), [1, 2, 3, 4, 5]);
  const go = tap => { const a = mk(); a.den.wave = a.den.best = 40; const f = D.newFight(a.den, 1), fl = D.newFlow(); f.atk = 100; f.mobs = [{ id: 1, type: 'cub', hp: 1e6, max: 1e6, x: .5, spd: 0, hit: 1 }, { id: 2, type: 'cub', hp: 1e6, max: 1e6, x: 1.1, spd: 0, hit: 1 }]; return [D.cast(f, fl, 'rocket', tap, () => .5), f, fl]; };
  const [e0] = go(false), [e1, f, fl] = go(true); const d = e => e.filter(x => x.type === 'hit'); assert.equal(d(e0).length, 1); assert.ok(Math.abs(d(e1)[0].dmg / d(e0)[0].dmg - 1.3) < .02); assert.equal(D.cast(f, fl, 'rocket', true), null); assert.equal(D.cast(f, fl, 'nope', true), null); f.mobs = []; assert.equal(D.cast(f, fl, 'bolt', true), null);
});
test('피버: 50마리마다 6초, 피버 중에는 게이지가 멈춤', () => { const a = mk(); a.den.up.atk = 80; const fl = D.newFlow(), r = rng(5); let kills = 0, first = 0; for (let i = 0; i < 12 && !first; i++) for (const e of run(a, r, fl).log) { if (e.type === 'kill') kills++; if (e.type === 'fever' && !first) first = kills + 1; } assert.ok(first >= 50 && first <= 52, String(first)); });
test('30일(×3 속도로 90일치) 돌려도 숫자가 폭발하지 않고 승률 70% 이상·샘 25% 이하', () => {
  const a = mk(), r = rng(7), fl = D.newFlow(); let win = 0, lose = 0, k = 0, l = 0, f = D.newFight(a.den, 1);
  for (let s = 0; s < 5 * 864000; s++) for (const e of D.step(f, fl, r)) { if (e.type === 'kill') k++; if (e.type === 'leak') l++; if (e.type === 'end') { e.win ? win++ : lose++; D.settle(a, f); let g = 0; while (g++ < 9 && D.up(a, D.autoPick(a))); f = D.newFight(a.den, a.level); } }
  assert.ok(win / (win + lose) > .7, 'win ' + win / (win + lose)); assert.ok(l / (k + l) < .25, 'leak ' + l / (k + l)); a.den.wave = 30000; assert.ok(D.enemyHp(30000) * 31 < Number.MAX_SAFE_INTEGER && D.costOf('atk', 9999) < 1e10); assert.ok(Number.isSafeInteger(a.gold) && a.gold < 1e10);
});
test('손님: 하루 5명까지, 순서 고정, 중복·초과 보상 없음, 신호 없으면 안 옴', () => {
  const sig = Array.from({ length: 12 }, (_, i) => ({ t: 'T' + i, g: i === 7 ? 'S' : 'A' })), a = mk(); assert.equal(D.guestList(sig, 'd1')[0].t, 'T7'); assert.deepEqual(D.guestList(sig, 'd1'), D.guestList(sig.slice(), 'd1')); assert.notDeepEqual(D.guestList(sig, 'd1').map(x => x.t), D.guestList(sig, 'd2').map(x => x.t));
  let n = 0, g; while ((g = D.nextGuest(a.den, sig, 'd1'))) { assert.ok(D.claimGuest(a, g.t, 'd1') > 0); assert.equal(D.claimGuest(a, g.t, 'd1'), 0); n++; } assert.equal(n, 5); assert.equal(D.claimGuest(a, 'T0x', 'd1'), 0); assert.ok(D.nextGuest(a.den, sig, 'd2')); assert.equal(D.nextGuest(a.den, [], 'd3'), null); assert.equal(D.nextGuest(a.den, null, 'd3'), null);
});
test('쉬는 보상: 5분 미만 없음, 8시간 상한, 켜 둔 것보다 적음', () => {
  const d = D.newDen(); d.wave = 40; d.last = 1e12; assert.equal(D.offline(d, 1e12 + 299e3), null);
  const h8 = D.offline(d, 1e12 + 8 * 3600e3), h50 = D.offline(d, 1e12 + 50 * 3600e3); assert.equal(h8.gold, h50.gold); assert.ok(h8.gold > 0); assert.ok(h8.gold < 8 * 3600 / D.WAVE_SEC * D.waveGold(40, 1));
  d.last = 0; assert.equal(D.offline(d, 1e12), null); d.last = 2e12; assert.equal(D.offline(d, 1e12), null);
});
test('출석: 하루 한 번, 7일 반복', () => { const a = mk(); for (let i = 1; i <= 8; i++) { const r = D.attend(a, 'd' + i); assert.equal(r.day, (i - 1) % 7 + 1); assert.equal(D.attend(a, 'd' + i), null); } });
test('예전 기록: 동료만큼 방 단계 보너스, 옛 필드는 그대로', () => {
  const a = newAccount('o'); a.gold = 777; a.wave = 88; a.units = { A: { grade: 3, rank: 2, job: 1 }, B: { grade: 0, rank: 0, job: 0 }, coil: { grade: 1, lv: 4 } }; a.col = { x: 1 }; a.dups.A.free = [3, 0, 0, 0];
  const b = JSON.parse(JSON.stringify(a)); D.ensureDen(a); assert.deepEqual(a.den.up, { atk: 15, wall: 2, earn: 13 }); assert.equal(a.gold, 777); const { den, ...rest } = a; assert.deepEqual(rest, b);
  a.den.up.atk = 40; D.ensureDen(a); assert.equal(a.den.up.atk, 40);
});
test('망가진 저장값은 안전하게 보정', () => { const a = mk(); Object.assign(a.den, { wave: -3, best: NaN, hold: 99, last: 'x', att: null }); a.den.up.atk = 'zz'; D.ensureDen(a); assert.deepEqual([a.den.wave, a.den.best, a.den.hold, a.den.last, a.den.up.atk], [1, 1, 4, 0, 1]); });
test('숫자 표기', () => { assert.deepEqual([9999, 12345, 123456789, 1.5e12].map(D.short), ['9,999', '1.2만', '1.2억', '1.5조']); });
test('스킬은 누르지 않아도 저절로 다 나감', () => { const a = mk(); a.den.wave = a.den.best = 60; a.den.up = { atk: 12, wall: 400, earn: 1 }; const fl = D.newFlow(), r = rng(11), n = {}; for (let i = 0; i < 6; i++) for (const e of run(a, r, fl).log) if (e.type === 'skill') { assert.equal(e.tap, false); n[e.key] = (n[e.key] || 0) + 1; } for (const s of D.SKILLS) assert.ok(n[s.key] >= 2, s.key + ' ' + n[s.key]); });
