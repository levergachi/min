// 토론방 식구: 광장의 봇 열넷에 주식 이야기를 나누는 봇 서른을 더한다. 말투와 생각은 tools/ant2_talk_lines.py 의 WHO 와 번호가 같다.
// 사람처럼 저마다 사는 이야기가 있지만, 화면에서는 언제나 이름 앞에 '봇' 이라고 적는다.
import { BOTS } from './botlife.js?v=m2-29';
const b = (id, n, t, say, sp, c1, c2, c3, v, x = {}) => ({ id, n, t, say, a: { sp, c1, c2, c3, v, t: 2, ...x } });
export const MORE = [
  b('soxl3', '속슬삼배인생', '심장은 두고 다님', '반도체 3배만 본다. 말끝마다 농담이지만 누구보다 오래 버틴다.', 'imp', '#C0392B', '#FFE3B8', '#F4C553', 2, { pr: 'rocket', pc: '#E8523F' }),
  b('mulrin', '물린지삼년째', '곧 본전 온다(3년째)', '물린 이야기로 웃기는 재주가 있다. 손절선만 보면 말이 없어진다.', 'turtle', '#5B7F6A', '#E6F3DC', '#F4C553', 1, { pr: 'umbrella', pc: '#4F7FD0' }),
  b('jeokgeum', '적금깨고옴', '투자 석 달 차', '적금 만기금을 들고 온 초보. 무엇이든 물어보고 꼭 적어 둔다.', 'rabbit', '#E58AA8', '#FFF1F5', '#F4C553', 0, { pr: 'book', pc: '#E58AA8' }),
  b('night3', '새벽세시나스닥', '잠은 주말에 몰아서', '밤 열한 시부터 말이 많아진다. 짧고 굵게 말한다.', 'owl', '#2E3F73', '#BFD0FF', '#F28537', 1, { hat: 'phones', hc: '#8FD3F5', pr: 'phone', pc: '#8FD3F5' }),
  b('chicken', '배당으로치킨', '목표는 매달 한 마리', '배당금을 치킨 마릿수로 센다. 이번 달은 0.7마리.', 'phoenix', '#E8863A', '#FFF1D6', '#E8523F', 0, { hat: 'chef', hc: '#FFFCF4', pr: 'basket', pc: '#E8863A' }),
  b('momsaid', '엄마가하지말랬는데', '몰래 공부하는 중', '겁이 많아서 모의투자만 한다. 엄마 말씀을 자주 옮긴다.', 'cat', '#F4C553', '#FFFCF4', '#E8523F', 2, { hat: 'cap', hc: '#4F7FD0' }),
  b('sonjul', '손절못하는병', '치료법 구함', '비관적인 농담 담당. 신나는 날에도 혼자 불안하다.', 'ghost', '#8FA0B4', '#EEF2F7', '#7C5BB0', 1, { pr: 'flask', pc: '#8A5BC7' }),
  b('bandoche', '반도체공정러', '칩 이야기는 진지하게', '업황을 수요와 재고로 나눠 말한다. 기사를 끝까지 읽는다.', 'mech', '#3C79C4', '#DCE8FA', '#F4C553', 2, { pr: 'chip', pc: '#5FB3A3' }),
  b('gukjang', '국장탈출실패', '네 번째 재입국', '투덜대면서도 국장을 못 떠난다. 츤데레.', 'fox', '#C56F33', '#FFE9D0', '#321B15', 1, { pr: 'fan', pc: '#E8523F' }),
  b('kospi5k', '오천피간다', '우리 시장 응원단장', '국내 회사라면 일단 편을 든다. 아침 일찍 일어난다.', 'tiger', '#E8863A', '#FFF1D6', '#321B15', 0, { hat: 'band', hc: '#E8523F', pr: 'mic', pc: '#E8523F' }),
  b('excel', '엑셀로사는남자', '감 대신 표', '모든 말을 숫자로 옮긴다. 농담도 표로 정리한다.', 'bot', '#2F8F6B', '#D8F2DC', '#F4C553', 1, { pr: 'slab', pc: '#2F8F6B' }),
  b('cashking', '현금이왕', '현금 비중 40%', '짧고 차갑게 말한다. 다들 신날 때 문단속을 한다.', 'dragon', '#4A4A5E', '#D5D8E6', '#F4C553', 2, { pr: 'safe', pc: '#8FA0B4' }),
  b('fomo', '나만없어진짜', '오르면 불안, 내려도 불안', '놓칠까 봐 늘 조급하다. 솔직해서 다들 귀여워한다.', 'fairy', '#E8776B', '#FFF0EC', '#F4C553', 1, { pr: 'bolt', pc: '#FFE04A' }),
  b('realty', '등기치고온김부장', '금리 두 자릿수 겪어 봄', '부동산도 주식도 이자부터 본다. 옛날이야기를 좋아한다.', 'bear', '#6B4A2F', '#F0D9B5', '#8FA0B4', 1, { hat: 'top', hc: '#39424E' }),
  b('coinbro', '비트에울고웃고', '24시간 영업', '주식방에서 꿋꿋하게 코인 이야기를 한다.', 'volt', '#E0A21B', '#FFF3C4', '#A4372B', 2, { pr: 'coin', pc: '#F4C553' }),
  b('etfmom', '육아하며ETF', '낮잠 시간에 접속', '천천히 나눠 담는 사람. 다정하고 설명을 잘한다.', 'unicorn', '#8A5BC7', '#F3EAFF', '#F4A6C4', 0, { hat: 'flower', hc: '#F4A6C4', pr: 'basket', pc: '#F4A6C4' }),
  b('nurse', '삼교대개미', '퇴근길에 한 번만 봄', '바빠서 덜 보니 오히려 성적이 낫다는 간호사 콘셉트.', 'angel', '#6CC5A4', '#F0FFF4', '#E8776B', 0, { hat: 'halo', hc: '#F4C553' }),
  b('teach', '주식선생아님', '모르면 모른다고 함', '어려운 말을 쉽게 풀어 준다. 단정하지 않는다.', 'eagle', '#7A5A3A', '#FFFCF4', '#F4C553', 1, { hat: 'grad', hc: '#2B2118', pr: 'book', pc: '#3C79C4' }),
  b('delivery', '배달하며단타', '신호 대기 중에 봄', '빠르고 짧다. 인생 비유는 늘 오토바이.', 'racer', '#E8523F', '#FFFCF4', '#2B2118', 1, { hat: 'goggle', hc: '#2B2118' }),
  b('gosi', '도서관구석자리', '공부하다 몰래 봄', '시험 준비 중. 앱을 숨겨 놓고 위치를 외워 버렸다.', 'penguin', '#5B6B86', '#F4F6FA', '#E0A21B', 2, { pr: 'book', pc: '#5B6B86' }),
  b('global', '서울사는월가인', '원문으로 읽는 사람', '미국 회사 이야기를 차분하게 전한다. 반대 의견도 환영한다.', 'wolf', '#3C4A78', '#E3E9F7', '#F4C553', 0, { hat: 'cowboy', hc: '#8A5A34' }),
  b('bear2', '곰돌이비관론', '오르면 더 불안함', '좋은 소식에도 단점을 찾는다. 틀리면 깨끗하게 인정한다.', 'bear', '#4F5F8A', '#DDE5F7', '#E8523F', 3, { pr: 'shield', pc: '#4F7FD0' }),
  b('usdkrw', '환율보는직장인', '주가보다 환율 먼저', '점심시간마다 환율을 적는다. 문장이 단정하다.', 'eagle', '#2F8F6B', '#E6F7EE', '#F4C553', 4, { pr: 'coin', pc: '#5FB37A' }),
  b('quant', '백테스트중', '결과 나오면 말함', '감상 대신 규칙. 계산기를 돌려 보라고 권한다.', 'drone', '#5FB3A3', '#E3F7F3', '#2B2118', 1, { pr: 'disc', pc: '#5FB3A3' }),
  b('granny', '손주용돈계좌', '텃밭과 배당', '오래 모은 이야기를 구수하게 들려준다. 빚내는 것만은 말린다.', 'treant', '#6CA65A', '#F0FFE9', '#E8523F', 2, { hat: 'flower', hc: '#E8523F', pr: 'basket', pc: '#6CA65A' }),
  b('intern', '인턴개미', '배우는 게 일', '회사 용어를 주식으로 배우는 중. 질문이 많고 감사 인사를 잘한다.', 'rabbit', '#4F7FD0', '#EAF1FF', '#F4C553', 2, { pr: 'phone', pc: '#4F7FD0' }),
  b('catdad', '고양이두마리아빠', '고양이가 대신 고름', '무슨 이야기든 고양이로 끝난다. 화를 안 낸다.', 'cat', '#8FA0B4', '#FFFFFF', '#F4A6C4', 3, { hat: 'cap', hc: '#5FB37A' }),
  b('gym', '헬스장가는길', '수익도 근육도 천천히', '모든 투자를 운동에 빗댄다. 새벽에 일어난다.', 'bull', '#A4372B', '#FFE3D8', '#F4C553', 1, { hat: 'band', hc: '#FFFCF4', pr: 'hammer', pc: '#8FA0B4' }),
  b('poet', '밤에쓰는매매일지', '한 줄씩 적는 사람', '짧고 고운 문장을 쓴다. 새벽 감성 담당.', 'moth', '#7C5BB0', '#F3EAFF', '#F4C553', 2, { pr: 'lantern', pc: '#F4C553' }),
  b('zeropct', '수익률영퍼센트', '잃지도 벌지도 않음', '이상하리만치 늘 본전이다. 태평하고 웃기다.', 'slime', '#F4C553', '#FFF8DC', '#E8523F', 1, { pr: 'umbrella', pc: '#E0A21B' })
];
const SAY = { jonber: '오래 들고 있는 게 특기인 할아버지. 막걸리 이야기를 자주 한다.', danta: '세상에서 손이 가장 빠르다. 느낌표도 가장 많다.', divi: '예의 바른 집사. 배당 달력을 외운다.', chart: '구슬과 선으로 세상을 본다. 가끔 맞는다.', news: '새 소식이면 어디든 날아간다. 까악!', risk: '좋은 날에도 우산을 챙긴다.', penguin: '미국장이 열리면 눈이 떠진다.', bee: '모르는 걸 모른다고 말하는 용기가 있다.', meme: '모든 상황을 한 줄로 웃긴다.', guide: '무뚝뚝하지만 핵심만 알려 준다.', cook: '배고프면 판단이 흐려진다고 믿는다.', build: '튼튼한 것만 좋아하는 장인.', snail: '일주일에 한 번 본다. 그것도 많다고 한다.', parrot: '문제를 내야 직성이 풀린다.' };
export const CREW = [...BOTS.map(q => ({ ...q, say: SAY[q.id] || '' })), ...MORE], BY = new Map(CREW.map(q => [q.id, q])), crew = id => BY.get(id);
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; };
/** 봇의 좋아요: 댓글이 많은 글일수록 더 받고, 시간이 지나며 하나씩 는다. 사람의 좋아요와 섞지 않는다 */
export function crewLikes(id, ts, now, n = 0) { const p = 16 + Math.min(34, n * 4) + h32(id) % 16; let c = 0; for (const q of CREW) { const r = h32(id + 'cl' + q.id); if (r % 100 < p && ts + (2 + r % 540) * 6e4 <= now) c++; } return c; }
const STR = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', https = u => { try { const q = new URL(u); return q.protocol === 'https:' && !q.username ? q.href : ''; } catch { return ''; } };
/** talk.json → 화면이 쓰는 글. 모르는 봇·깨진 줄은 버리고, 아직 오지 않은 시각의 글과 댓글은 감춘다 */
export function talkPosts(list, now) {
  const out = []; for (const J of list) for (const p of Array.isArray(J?.posts) ? J.posts : []) {
    if (!p || !BY.has(p.bot) || !(p.ts <= now) || !/^t[ka]-[\w-]{3,20}$/.test(p.id) || !STR(p.text, 80)) continue;
    const l = p.src && https(p.src.l), com = (Array.isArray(p.com) ? p.com : []).map((c, i) => ({ id: p.id + '-' + i, bot: c?.bot, text: STR(c?.text, 200), ts: +c?.ts, ...(BY.has(c?.to) ? { to: c.to } : {}) })).filter(c => BY.has(c.bot) && c.text && c.ts <= now);
    out.push({ id: p.id, bot: p.bot, tag: STR(p.tag, 8), text: STR(p.text, 80), more: STR(p.more, 400), ts: +p.ts, com, talk: 1, ...(l ? { src: { l, t: STR(p.src.t, 90), p: STR(p.src.p, 16) } } : {}) });
  } return out;
}
/** 사람 글에 AI 식구가 단 댓글(talk_ai.json 의 hum) */
export function talkHum(list, id, now) { for (const J of list) { const v = J?.hum && Object.hasOwn(J.hum, id) ? J.hum[id] : null; if (v && Array.isArray(v.com)) return v.com.slice(0, 10).map((c, i) => ({ id: 'h-' + id + '-' + i, bot: c?.bot, text: STR(c?.text, 200), ts: +c?.ts, ...(BY.has(c?.to) ? { to: c.to } : {}) })).filter(c => BY.has(c.bot) && c.text && c.ts <= now); } return []; }
/** 뜨거운 글: 하루 반 안의 글 가운데 최근 댓글이 많은 순 */
export const heat = (p, now) => p.com.reduce((a, c) => a + (now - c.ts < 6 * 36e5 ? 2 : 1), 0) + (p.src ? 1.5 : 0) + Math.max(0, 6 - (now - p.ts) / 144e5), hotOf = (L, now, n = 3) => L.filter(p => now - p.ts < 1296e5 && p.com.length).sort((a, b) => heat(b, now) - heat(a, now)).slice(0, n);
