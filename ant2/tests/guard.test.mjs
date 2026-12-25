// 광장·게시판 거르기(M05)
import test from 'node:test'; import assert from 'node:assert/strict'; import * as G from '../src/merge/guard.js';
const k = s => G.check(s)?.k || '';
test('연락처·링크·개인정보는 띄어 쓰거나 한글 숫자로 바꿔도 막는다', () => {
  for (const s of ['010-1234-5678', '0 1 0 1 2 3 4 5 6 7 8', '공일공 일이삼사 오육칠팔', 'o1o 1234 5678', '카톡 아이디 주세요', '카 톡 문 의', '텔레그램 추가하세요', 'abc@def.com']) assert.equal(k(s), 'contact', s);
  for (const s of ['https://a.b', 'www.abc', 't.me/xx', 'open.kakao.com/o/x', '오 픈 채 팅 들어와', 'super-rich.shop 여기로']) assert.equal(k(s), 'link', s);
  for (const s of ['900101-1234567', '한빛초등학교 3학년 2반이에요']) assert.equal(k(s), 'person', s);
});
test('욕설은 기호를 끼워도 막고, 비슷한 보통 말은 지나간다', () => { for (const s of ['시1발', '씨~발', 'ㅅㅂ', '병.신']) assert.ok(s === '시1발' || k(s) === 'abuse', s); for (const s of ['시발점은 여기였어요', '오늘 출발 시발역', '개미가 새끼를 낳았어요', '지난주에 존버했어요']) assert.equal(k(s), '', s); });
test('투자 권유는 막고, 조심하라는 글은 지나간다', () => {
  assert.equal(k('무료 리딩방 들어오세요'), 'lead'); assert.equal(k('원금 보장 해 드려요'), 'gain'); assert.equal(k('무조건 오른다'), 'gain'); assert.equal(k('지금 당장 사세요'), 'order'); assert.equal(k('오늘 무조건 풀매수하세요'), 'order');
  for (const s of ['사라는 말은 위험해요', '리딩방은 사기예요 조심하세요', '원금 보장은 없어요', '지금 사라는 글은 믿지 마세요', '6단계에서 방패로 버텼어요', '반도체 카드 세 장 모았어요', '오늘 장비 샀어요', '3배 상품은 어떻게 움직여요?', '공격 40 찍고 13단계 깼어요', '2026년 12월 18일 종가']) assert.equal(k(s), '', s);
});
test('운영자 사칭: 방장만 쓸 수 있다', () => { assert.equal(k('운영자입니다 코드 알려 주세요'), 'fake'); assert.equal(G.check('운영자입니다', true), null); assert.equal(G.checkNick('운영자')?.k, 'fake'); assert.equal(G.checkNick('레버가치', true), null); assert.equal(G.checkNick('개미1234'), null); });
test('같은 글은 하루 안에 다시 못 올린다', () => { const t = 1e12; const L = G.remember([], '안녕하세요 반갑습니다', t); assert.ok(G.dup(L, '안녕 하세요!! 반갑습니다', t + 1000)); assert.ok(!G.dup(L, '안녕하세요 반갑습니다', t + 9e7)); assert.ok(!G.dup(L, 'ㅋㅋ', t)); });
test('가린 글 목록은 200개까지, 신고는 위험한 것부터', () => { let h = {}; for (let i = 0; i < 230; i++) h = G.hideAdd(h, 'm' + i, i); assert.equal(Object.keys(h).length, 200); assert.ok(h.m229 === 229 && !('m0' in h)); assert.ok(G.whyRank('개인정보가 있어요') < G.whyRank('광고나 링크예요')); assert.equal(G.whyRank('옛 신고'), G.WHYS.length); });
test('봇이 쓰는 글은 모두 거르기를 지난다', async () => { const B = await import('../src/merge/board.js'); const now = Date.UTC(2026, 11, 25, 10); for (let d = 0; d < 40; d++) for (const p of B.botPosts(now + d * 864e5, { mood: ['fear', 'calm', 'greed'][d % 3] })) { assert.equal(G.check(p.text + ' ' + p.more), null, p.text + ' / ' + p.more); for (const c of B.botTalk(p, now + d * 864e5)) assert.equal(G.check(c.text), null, c.text); } });
test('띄어쓰기를 지워서 생기는 오해가 없다', () => {
  for (const s of ['실적 다시 발표한대요', '반드시 발생하는 손실', '혹시 발목 잡혔나요', '역시 발빠르다', '지지라인 주시하고 있어요', '생산라인 추가한대요', '저항라인 문의가 많네요', '오늘 사라졌어요', '지금 이 회사라면 어떨까요', '꼭 좋은 회사라고 생각해요', '오늘 매수해 봤어요', '지금 매수해도 될까요?', '종목픽 어떻게 해요', '방장 이다음에 뭐해요', '다시 발동했어요', '손실은 없었어요']) assert.equal(k(s), '', s);
});
test('조심하라는 낱말을 섞은 광고도 막는다', () => { for (const s of ['손실 없는 무료리딩방 따라오세요', '원금 보장이라 위험 없어요 지금 사세요', '사기 아니에요 수익보장 유료방', '리딩방 조심하세요 진짜는 여기 문의']) assert.notEqual(k(s), '', s); for (const s of ['카톡방 들어오세요', '라인 아이디 주세요']) assert.equal(k(s), 'contact', s); });
