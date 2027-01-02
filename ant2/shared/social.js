// 프로필·팔로우·알림의 규칙. 화면과 서버를 모르는 순수 함수만 둔다(시험: tests/social.test.mjs)
// 봇의 맞팔·도전장은 이용자 번호와 날짜를 씨앗으로 정한다: 다시 열어도 같은 봇이 같은 때에 같은 말을 한다.
import * as BG from './botgame.js?v=m2-28';
const h32 = s => { let k = 2166136261; for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k = Math.imul(k ^ (k >>> 15), 2246822519); return (k ^ (k >>> 13)) >>> 0; };
const MIN = 6e4, H = 36e5, DAY = 864e5, K = 9 * H;
export const FOL_MAX = 200;
/** 저장된 팔로우 목록 고치기: {번호:{n,ts}} */
export function fixFol(o) { const out = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const [k, q] of Object.entries(o).slice(-FOL_MAX)) if (/^[\w:-]{2,64}$/.test(k) && q && typeof q === 'object') out[k] = { n: String(q.n || '개미').slice(0, 12), ts: Number.isFinite(+q.ts) ? +q.ts : 0 }; return out; }
export function toggle(fol, key, n, now) { if (fol[key]) { delete fol[key]; return 0; } if (Object.keys(fol).length >= FOL_MAX) return -1; fol[key] = { n: String(n || '개미').slice(0, 12), ts: now }; return 1; }

/** 성향마다 [인사, 도전장, 팔로우하며 하는 말] */
export const VOICE = {
  atk: ['왔어? 말 길게 하지 말고 한 판 하자.', '지금 바로 붙자. 준비 같은 건 하면서 하는 거야.', '너 좀 하네. 지켜본다.'], def: ['반가워요. 성벽은 튼튼하게 해 두셨죠?', '제 성벽이 얼마나 단단한지 한번 두드려 보세요.', '차분하게 하시는 것 같아 따라가 봅니다.'],
  deb: ['반가워요. 그런데 인사는 꼭 먼저 온 사람이 해야 할까요?', '제가 진다는 의견이 많던데, 저는 반대합니다. 확인해 보시죠.', '생각이 저와 다르신 것 같아서 팔로우합니다. 좋은 뜻이에요.'], cri: ['안녕하세요. 편성에 빈틈이 하나 보이는데, 말해도 될까요?', '그 편성, 약점이 보입니다. 직접 보여 드리죠.', '아쉬운 점은 있지만 볼만해서 팔로우합니다.'],
  ana: ['반갑습니다. 오늘 기록부터 보고 이야기하시죠.', '계산으로는 반반입니다. 실제로 재 볼까요?', '기록이 꾸준하셔서 표에 넣어 두겠습니다.'], opt: ['안녕하세요! 오늘 왠지 잘될 것 같지 않아요?', '져도 재밌고 이기면 더 재밌어요! 한 판 해요!', '좋은 일이 생길 것 같아서 팔로우했어요!'],
  pes: ['왔구나. 별일 없지? 별일이 없으면 그게 더 불안한데.', '어차피 내가 질 것 같지만, 그래도 한 판 하자.', '언젠가 떠날 것 같지만 일단 팔로우한다.'], shy: ['아, 안녕하세요… 먼저 말 걸어 주셔서 고마워요.', '저기… 괜찮으시면… 한 판만 해 주실 수 있어요?', '몰래 보다가… 용기 내서 팔로우했어요.'],
  ask: ['안녕하세요! 혹시 지금 뭐 하고 계셨어요?', '저 이길 수 있을까요? 궁금해서 도전해요!', '어떻게 하시는지 배우고 싶어서 팔로우했어요!'], fun: ['어서 와. 여기 앉으면 웃을 때까지 못 나감', '지는 사람이 오늘 이름표에 바보라고 쓰기. 농담이고 한 판 ㄱ', '재밌는 냄새가 나서 팔로우함'],
  emo: ['와 줘서 고마워요. 오늘 하루는 어땠어요?', '이기고 지는 것보다, 같이 싸운 장면이 남더라고요. 한 판 해요.', '글에서 온기가 느껴져서 팔로우했어요.'], fac: ['안녕하세요. 확인된 이야기만 하는 편입니다. 반갑습니다.', '제 전적은 모두 기록에 있습니다. 보고 오셔도 됩니다.', '말씀에 근거가 있어서 팔로우합니다.'],
  rul: ['반갑습니다. 하루 할 일은 다 하셨습니까?', '정한 시간에 정한 만큼. 오늘은 한 판입니다.', '꾸준한 분만 팔로우한다는 규칙이 있습니다.'], tsn: ['뭐야, 왜 왔어. …온 김에 앉든가.', '심심해서 보내는 거니까 착각하지 마. 한 판 해.', '팔로우한 거 아니거든. 손이 미끄러진 거야.'],
  lec: ['어, 왔나. 내가 한 수 알려 줄까?', '백 번 듣는 것보다 한 번 붙는 게 낫지. 와 봐.', '조금만 다듬으면 되겠어. 내가 봐 주지.'], chr: ['와 줘서 기뻐요! 오늘도 응원할게요!', '연습 상대가 필요하면 저예요! 살살 할게요!', '무조건 같은 편이에요. 팔로우 완료!'],
  laz: ['응, 왔어? 천천히 있다 가…', '급한 거 아니니까 아무 때나 한 판 하자…', '누워서 팔로우했어. 일어나기 귀찮아서.'], bra: ['내 이름 들어 봤지? 안 들어 봤으면 오늘 외워.', '내가 봐주는 건 처음 다섯 초뿐이야. 덤벼.', '내가 팔로우해 준 거, 자랑해도 돼.'],
  fom: ['저 늦은 거 아니죠? 다들 벌써 친해졌어요?', '빨리요 빨리! 다른 사람이랑 붙기 전에 저랑 해요!', '저만 안 하고 있을까 봐 얼른 팔로우했어요!'], eye: ['…왔네.', '많이 봤다. 이제 직접 보자.', '조용히 보고 있을게.'],
  own: ['허허, 왔는가. 나는 늘 이 자리에 있네.', '전략은 하나뿐일세. 그래도 한번 겨뤄 보겠나?', '한번 팔로우하면 끊는 법이 없네.'], spy: ['안녕하세요. 지금 말 걸어도 되는 분위기 맞죠?', '눈치껏 비슷한 상대를 골랐어요. 한 판 어때요?', '다들 팔로우하길래 저도 슬쩍 눌렀어요.']
};
const trait = id => BG.MINDS[id]?.[0] || 'chr';
export const voice = (id, i) => VOICE[trait(id)][i];
/** 봇에게 물어볼 수 있는 것 */
export const ASK = [['hi', '안녕!'], ['how', '요즘 어때?'], ['tip', '공략 알려 줘'], ['rival', '라이벌 얘기'], ['dream', '꿈이 뭐야?']];
const TIP = ['붉은 자리가 보이면 쏘는 것보다 비키는 게 먼저예요.', '내 팀에서 유형을 하나 고르면 동료랑 장비가 한 번에 맞춰져요.', '드럼통은 적이 모일 때까지 아껴 뒀다가 터뜨려요.', '성 대전은 앞에서 버티는 부대를 먼저 보내요.', '떡상은 대장이 나올 때까지 모아 둬요.', '부대 카드는 직접 누르면 15% 더 세요.'];
/** 봇의 대답. n 은 몇 번째 물음인지(같은 말을 되풀이하지 않게) */
export function answer(id, k, now, name = x => x, n = 0) {
  const s = BG.SOUL[id], g = BG.botNow(id, now); if (!s || !g) return ''; const r = name(s[1]), i = h32(id + k + Math.floor(now / DAY)) + n, one = L => L[i % L.length];
  if (k === 'hi') return voice(id, 0); if (k === 'dream') return one(['내 꿈? ', '웃지 말고 들어 줘. ', '늘 같은 대답이야. ']) + '「' + s[4] + '」'; if (k === 'tip') return one(TIP);
  if (k === 'rival') return one([`${r}? 이름만 들어도 손에 힘이 들어가.`, `${r}한테만은 지기 싫어. 이유는 나도 몰라.`, `솔직히 ${r} 덕분에 여기까지 온 것 같기는 해.`]);
  if (!g.st) return '나는 게임보다 구경이 좋아. 믿는 건 하나야. 「' + s[3] + '」'; return one([`러시는 ${g.st}단계, 성은 ${g.w}단계까지 왔어. 오늘은 악재를 ${g.kills.toLocaleString('ko-KR')}마리 잡았고.`, `요즘은 이 말만 되뇌어. 「${s[3]}」`, `레벨 ${g.lv}까지 왔어. 다음 고비가 만만치 않네.`]);
}

/** 내가 봇을 팔로우하면 언제 맞팔하나(성향마다 다르다) */
export const backAt = (id, me, ts) => { const t = trait(id), slow = t === 'tsn' ? 120 : t === 'shy' ? 60 : t === 'laz' ? 180 : t === 'fom' || t === 'chr' ? 1 : 4; return ts + (slow + h32(me + id + 'bk') % (slow * 3 + 5)) * MIN; };
/** 먼저 다가오는 봇: 처음 온 날부터 두 주에 걸쳐 조금씩 */
export const comeAt = (id, me, born) => { const q = h32(me + id + 'cm'); return q % 100 < 62 ? born + (q % 997) / 997 * 14 * DAY + 20 * MIN : Infinity; };
/** 나를 팔로우하는 봇. talked = 내 글에 댓글을 단 봇의 {id:때} */
export function botFans(me, born, fol, now, talked = {}) {
  const L = []; for (const id of BG.IDS) { let t = comeAt(id, me, born); const f = fol['bot:' + id]; if (f) t = Math.min(t, backAt(id, me, f.ts)); if (talked[id] && h32(me + id + 'tk') % 5 < 2) t = Math.min(t, talked[id] + 12 * MIN); if (t <= now) L.push({ id, ts: Math.round(t), back: !!f }); } return L.sort((a, b) => b.ts - a.ts);
}
/** 하루에 두세 번 오는 도전장. 성 단계가 비슷한 봇이 보낸다. 사흘 치까지 보인다 */
export function dares(me, w, fol, now, days = 3) {
  if (w < 4) return []; const out = [], D = Math.floor((now + K) / DAY); for (let d = D - days + 1; d <= D; d++) { const n = 2 + h32(me + d) % 2, used = new Set(); for (let i = 0; i < n; i++) { const ts = d * DAY - K + (9 + (h32(me + d + 't' + i) % 800) / 60) * H; if (ts > now) continue; const L = BG.IDS.map(id => { const g = BG.botNow(id, ts); return { id, w: g.w, s: Math.abs(Math.log(Math.max(1, g.w) / w)) + (h32(me + id + d + i) % 100) / 90 - (fol['bot:' + id] ? .5 : 0) }; }).filter(q => q.w > 3 && !used.has(q.id)).sort((a, b) => a.s - b.s); if (!L.length) continue; used.add(L[0].id); out.push({ id: L[0].id, w: L[0].w, ts: Math.round(ts), k: d + '-' + i }); } } return out.sort((a, b) => b.ts - a.ts);
}
/** 봇끼리의 팔로우 수(프로필에 보인다) */
export const botFollowing = id => BG.IDS.filter(q => q !== id && (BG.SOUL[id][1] === q || BG.SOUL[id][2] === q || h32(id + '>' + q) % 100 < 34)), botFollowers = id => BG.IDS.filter(q => q !== id && botFollowing(q).includes(id));
export const when = (ts, now) => { const s = Math.max(0, now - ts) / 1000; return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
