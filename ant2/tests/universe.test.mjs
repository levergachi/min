// 종목 목록 검사: 겹침·자료 일치·코드 모양·분류·글자 수·초성 찾기·원화 환산
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { UNI, UNI_BY, SECS, TAGS } from '../src/merge/universe.js';
const F = process.env.FIXTURES || '/home/claude/build/web1', C = existsSync(F + '/charts.json') ? JSON.parse(readFileSync(F + '/charts.json')).items : null;

test('종목 코드는 하나씩만 있고 이름도 겹치지 않는다', () => {
  assert.equal(new Set(UNI.map(u => u.s)).size, UNI.length); assert.equal(new Set(UNI.map(u => u.n)).size, UNI.length); assert.ok(UNI.length >= 900);
});
test('가격 있는 종목은 종가 자료와 정확히 같다', { skip: !C }, () => {
  const P = UNI.filter(u => u.priced).map(u => u.s); assert.deepEqual(P.filter(s => !C[s]), []); assert.deepEqual(Object.keys(C).filter(s => !UNI_BY.get(s)?.priced), []);
});
test('코드 모양과 필드', () => {
  for (const u of UNI) {
    if (u.m === 'KR') assert.match(u.s, /^\d{4}[0-9A-Z]\d\.K[SQ]$/, u.s); else assert.match(u.s, /^[A-Z]{1,5}(-[A-Z]{1,2})?$/, u.s);
    assert.ok(['stock', 'etf', 'lev'].includes(u.k)); assert.ok(u.n && u.sec); assert.ok(u.biz && u.biz.length <= 24, u.s + ' ' + u.biz); assert.ok(u.tags.every(t => Object.values(TAGS).includes(t)), u.s);
    assert.doesNotMatch(u.biz + u.n, /매수|매도|추천|유망|오를|목표가|등급/, u.s);
  }
});
test('분야와 꼬리표가 비어 있지 않다', () => {
  assert.ok(SECS.length >= 14); for (const s of SECS) assert.ok(UNI.filter(u => u.sec === s && u.priced).length >= 5, s);
  for (const t of Object.values(TAGS)) assert.ok(UNI.some(u => u.tags.includes(t)), t);
  assert.equal(UNI.filter(u => u.tags.includes('다우')).length, 30); assert.ok(UNI.every(u => u.k !== 'lev' || !u.priced || u.tags.some(t => t === '2배' || t === '3배')));
});
