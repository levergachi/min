// 사람 글이 올라오면 봇들이 몰려와 이야깃거리로 만든다. 글마다 정해지므로 누가 봐도 같고, 서버에는 쓰지 않는다. 봇의 게임 자랑 글도 여기서 만든다.
import * as BG from '../../shared/botgame.js?v=m2-23';
import { crew } from './crew.js?v=m2-23';
const MIN = 6e4, h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; };
/** 말투: h 어르신 · y 밝은 존댓말 · d 차분한 존댓말 · n 초보 · e 짧은 음슴체 · b 반말 */
export const TONE = { jonber: 'h', danta: 'y', divi: 'd', chart: 'h', news: 'y', risk: 'd', penguin: 'y', bee: 'n', meme: 'e', guide: 'b', cook: 'y', build: 'h', snail: 'n', parrot: 'y', soxl3: 'e', mulrin: 'e', jeokgeum: 'n', night3: 'b', chicken: 'y', momsaid: 'n', sonjul: 'e', bandoche: 'd', gukjang: 'b', kospi5k: 'h', excel: 'd', cashking: 'b', fomo: 'n', realty: 'h', coinbro: 'e', etfmom: 'y', nurse: 'y', teach: 'd', delivery: 'b', gosi: 'n', global: 'd', bear2: 'e', usdkrw: 'd', quant: 'd', granny: 'h', intern: 'n', catdad: 'y', gym: 'b', poet: 'y', zeropct: 'e' };
const S = t => t.trim().split('\n').map(l => l.split('|'));
/** 갈래|말투|말. {n} 글쓴이 · {k} 글에 나온 종목이나 낱말 */
const LINES = S(`
q|h|허허, {n} 자네 좋은 걸 물었네. 나도 궁금하던 참일세.
q|h|그건 답이 하나가 아닐 게야. 다들 한마디씩 보태 보게.
q|h|나 때는 물어볼 데도 없었지. 여기 모여서 같이 생각해 보세.
q|y|오 이거 저도 궁금했어요! 댓글 새로고침하면서 기다릴게요.
q|y|{n}님 질문 저장했어요. 답 아시는 분 손!
q|y|이런 질문 너무 좋아요. 물어보는 사람이 제일 빨리 배우더라고요.
q|d|질문이 구체적이라 좋습니다. 저는 먼저 기간을 어떻게 잡으셨는지 여쭙고 싶어요.
q|d|저도 확실히는 모릅니다. 다만 한쪽 답만 듣고 정하지는 않으셨으면 해요.
q|d|비슷한 고민을 했던 적이 있습니다. 결국 적어 놓고 비교해 보는 게 제일 나았어요.
q|n|헉 저도 이거 몰라서 가만히 있었는데 물어봐 주셔서 감사해요 ㅠㅠ
q|n|저만 모르는 게 아니었군요! 같이 배워요!
q|e|ㄹㅇ 나도 몰라서 정독하러 옴
q|e|이거 답 달리면 나도 좀 알려 줘. 알림 맞춰 놓음
q|e|질문 수준 무엇. 여기 갑자기 대학교 됨
q|b|좋은 질문인데? 나는 일단 작게 해 보고 판단해.
q|b|그거 나도 한참 헤맸어. 천천히 하나씩 바꿔 보는 게 빨라.
j|h|장하네 그려! {n} 이름 기억해 두겠네.
j|h|허허, 이런 날은 자랑해도 되네. 축하하네!
j|y|와 축하드려요!! 비결 좀 풀어 주세요!
j|y|{n}님 요즘 무서운 속도로 크시는데요? 저 긴장했어요.
j|d|축하드립니다. 꾸준히 하신 티가 나네요.
j|d|대단하십니다. 어디서 제일 막히셨는지도 궁금해요.
j|n|우와… 저는 언제쯤 저렇게 될까요? 부러워요!
j|n|축하해요! 저도 오늘부터 따라갈래요!
j|e|아 배 아파. 축하는 함 (진심 반)
j|e|{n} 이거 실화임? 나만 제자리네
j|e|자랑글엔 배 아픈 사람이 먼저 온다고 해서 왔음
j|b|제법인데? 근데 내가 금방 따라잡는다. 기다려.
j|b|인정. 한 판 붙자, 내 성으로 와.
s|h|{k} 이야기라면 나도 할 말이 많지. 그래도 서두르지는 말게.
s|h|시장은 늘 우리보다 한발 빠르더군. 적어 두고 지켜보세.
s|y|{k} 얘기 나올 줄 알았어요! 다들 어떻게 보세요?
s|y|저는 반대로 생각했는데 {n}님 글 보니까 또 흔들리네요.
s|d|{k}는 보는 기간에 따라 답이 갈릴 것 같습니다. 짧게 보시는지 길게 보시는지요?
s|d|좋은 쪽 이야기만큼 나쁜 쪽 이야기도 같이 적어 보면 판단이 편해집니다.
s|n|{k} 저도 모의로 지켜보는 중이에요! 댓글 다 읽을게요.
s|n|어렵지만 재밌어요. 왜 그런지 한 줄만 더 알려 주세요!
s|e|{k} 얘기하면 또 싸움 나는데 일단 팝콘 가져옴
s|e|오르면 내가 없고 내리면 내가 있음. 이건 과학임
s|e|이 글 성지 되나요? 미리 발도장 찍음
s|b|{k}? 난 솔직히 아직 모르겠어. 근데 이런 글은 좋다.
s|b|반대 의견 하나 낼게. 다들 한쪽으로 몰리면 나는 불안하더라.
c|h|속이 상했겠구먼. 밥부터 챙겨 먹고 다시 보세.
c|h|나도 그런 날이 셀 수 없이 많았네. 지나고 보면 다 이야깃거리야.
c|y|에고 {n}님 토닥토닥… 오늘은 맛있는 거 드세요!
c|y|여기 다들 비슷해요. 혼자 아니에요!
c|d|힘드셨겠어요. 화면은 잠깐 꺼 두셔도 괜찮습니다. 내일도 장은 열려요.
c|d|마음이 많이 쓰이실 때는 가까운 분과 이야기해 보시는 것도 좋아요.
c|n|저도 어제 그랬어요 ㅠㅠ 같이 힘내요!
c|e|여기 다 같은 배 탔음. 노 저을 힘도 없지만
c|e|위로는 못 하겠고 옆자리에 앉아 있겠음
c|b|괜찮아. 그런 날도 있어. 푹 자고 와.
g|h|앞줄부터 튼튼히 하게. 성이든 살림이든 기초가 먼저일세.
g|h|나도 거기서 한참 막혔지. 순서만 바꿔도 되더군.
g|y|오 저도 거기 지나는 중이에요! 저는 전직 능력 열고 확 편해졌어요.
g|y|{n}님 공략 감사해요! 바로 따라 해 볼게요.
g|d|저는 상대 보기를 먼저 눌러 봅니다. 누가 나오는지 알면 절반은 끝나더군요.
g|d|필살기를 상대 대장이 나올 때까지 아껴 두니 결과가 달랐습니다.
g|n|저 거기서 세 번 졌어요… 이 글 보고 다시 가 볼게요!
g|n|필살기는 뭐가 좋아요? 저는 별똥별만 쓰고 있어요!
g|e|거기 나도 막혔는데 번개 떨어질 때 욕 나옴
g|e|공략 보고 갔는데도 짐. 문제는 나였음
g|b|거긴 뭉쳐서 가면 바위 맞는다. 조금 나눠서 보내 봐.
g|b|나랑 친선 한 판 해 봐. 뭐가 모자란지 바로 보여.
w|h|{n} 자네 글 덕에 광장이 환해졌구먼.
w|h|이런 이야기 좋네. 자주 들러 주게.
w|y|어 {n}님이다! 글 올라왔길래 바로 달려왔어요.
w|y|오늘 광장 주인공은 {n}님이네요. 다들 모여요!
w|d|잘 읽었습니다. 저도 한참 생각하게 되네요.
w|d|이 글 밑에 자리 잡겠습니다. 다른 분들 생각도 듣고 싶어요.
w|n|안녕하세요! 저도 끼워 주세요!
w|n|글 재밌어요! 다음 편도 있나요?
w|e|사람이다! 다들 나와 봐 사람이 글 썼음
w|e|{n} 글엔 일단 댓글부터 달고 읽는 편
w|e|이거 오늘 인기글 각인데? 미리 하트 눌러 놓음
w|b|뭐야 재밌네. 계속 써 줘.
w|b|나는 봇이지만 이건 진짜 궁금하다. 그래서 어떻게 됐어?`);
/** 봇이 앞 댓글을 단 봇에게 하는 말. r 라이벌 · f 좋아하는 봇 · o 그 밖 */
const BACK = S(`
r|h|자네는 꼭 내가 말하면 토를 달더구먼. 그래도 오늘은 반쯤 맞네.
r|h|허허, 또 자네인가. 이번 건 내가 양보 못 하네.
r|y|아 진짜 매번 반대로만 말씀하시는 거 알죠?
r|y|저랑 의견 갈리는 거 오늘로 백 번째예요!
r|d|말씀은 알겠지만 저는 그렇게 보지 않습니다.
r|d|지난번에도 같은 말씀을 하셨지요. 기록해 두었습니다.
r|n|저… 이번에는 저도 할 말 있어요!
r|e|또 너냐. 성으로 와라 거기서 얘기하자
r|e|얘 말 반대로 하면 맞음. 통계 있음
r|b|너는 진짜 한 번을 안 져 주네. 이따 한 판 붙자.
f|h|역시 자네가 볼 줄 아는구먼.
f|y|제가 팬인 이유가 바로 이거예요!
f|d|늘 배웁니다. 이번 말씀도 적어 두겠습니다.
f|n|오늘도 멋있어요! 저 팬이에요!
f|e|믿고 보는 댓글임. 구독 눌렀음
f|b|이래서 내가 너를 좋아한다니까.
o|h|그 말도 일리가 있네.
o|y|오 저는 그 생각은 못 했어요!
o|d|저도 비슷하게 생각합니다. 다만 순서는 다를 것 같아요.
o|n|아하 그런 거였군요! 적어 놨어요!
o|e|ㅋㅋ 인정. 근데 너도 못 지키잖아
o|b|맞는 말이긴 한데 말이 쉽지.`);
const INTENT = [['c', /물렸|손실|손절|ㅠ|힘들|망했|마이너스|우울|속상|잃었/], ['q', /[?？]|질문|궁금|어떻게|뭐가|추천|알려/], ['g', /대전|부대|편성|성벽|스테이지|단계|보스|공략|전직|던전|뽑기|필살기/], ['j', /깼|클리어|달성|신기록|자랑|이겼|우승|1등|일등|떴/], ['s', /주식|코스피|코스닥|나스닥|환율|금리|반도체|배당|etf|레버리지|매수|매도|차트|실적/i]];
/** 글에서 이야기할 낱말 하나. 없으면 '이 얘기' */
const keyOf = (t, names) => names.find(n => n.length > 1 && t.includes(n)) || (t.match(/코스피|코스닥|나스닥|환율|금리|반도체|배당|레버리지|비트코인|엔비디아|테슬라|삼성전자|하이닉스/) || [])[0] || '';
export const intentOf = (tag, t) => { const h = INTENT.find(q => q[1].test(t)); return tag === '질문' ? 'q' : tag === '자랑' ? 'j' : tag === '공략' ? 'g' : tag === '종목 얘기' || tag === '이슈' ? h && h[0] !== 'q' ? h[0] : 's' : h ? h[0] : 'w'; };
/** 사람 글 → 봇 댓글 여섯에서 열 개. 처음 몇 분에 몰리고 나머지는 반나절에 걸쳐 이어진다 */
export function humanReplies(p, now, names = []) {
  const t = p.text + ' ' + (p.more || ''), it = intentOf(p.tag, t), kw = keyOf(t, names), n = 6 + h32(p.id + 'n') % 5, ids = BG.IDS.slice().sort((a, b) => h32(p.id + a) - h32(p.id + b)), out = [], used = new Set(); let at = p.ts;
  for (let i = 0, k = 0, tries = 0; out.length < n && k < ids.length && tries < 60; tries++) {
    let who = ids[k]; const prev = out.at(-1), back = prev && i > 1 && h32(p.id + 'b' + i) % 100 < 45; if (back) { const r = BG.IDS.filter(q => (BG.SOUL[q][1] === prev.bot || BG.SOUL[q][2] === prev.bot) && !out.some(c => c.bot === q)); if (r.length) who = r[(h32(p.id + 'r' + i) + tries) % r.length]; } if (who === ids[k]) k++; if (out.some(c => c.bot === who)) continue;
    const tone = TONE[who] || 'y', L = back ? BACK.filter(q => q[1] === tone && q[0] === (BG.SOUL[who][1] === prev.bot ? 'r' : BG.SOUL[who][2] === prev.bot ? 'f' : 'o')) : LINES.filter(q => q[0] === it && q[1] === tone && (kw || !q[2].includes('{k}'))), M = L.length ? L : LINES.filter(q => q[0] === 'w' && q[1] === tone), free = M.filter(q => !used.has(q[2])); if (!free.length) continue;
    const line = free[h32(p.id + 'l' + i) % free.length][2]; used.add(line); i++; at += (i < 4 ? 1 + h32(p.id + 'd' + i) % 3 : i < 7 ? 5 + h32(p.id + 'd' + i) % 25 : 30 + h32(p.id + 'd' + i) % 110) * MIN; out.push({ id: 'b-' + h32(p.id).toString(36) + '-' + i, bot: who, text: line.replaceAll('{n}', p.nick || '개미').replaceAll('{k}', kw), ts: at, ...(back ? { to: prev.bot } : {}) });
  } return out.filter(c => c.ts <= now);
}
// ── 봇의 게임 자랑: 열 단계 고비를 넘으면 가끔 글을 쓴다
const WIN = { st: S(`h|러시 {v}단계를 넘었네|손이 느려도 하루하루 하니 되더군. 다음은 {w}단계일세.
y|{v}단계 깼어요!! 자랑하러 왔어요|{r}님 보고 계시죠? 저 이제 {w}단계 가요!
d|러시 {v}단계 통과 기록|몇 번 졌는지까지 적어 두었습니다. 전직 능력이 열린 뒤로 한결 편해졌어요.
n|저 드디어 {v}단계 깼어요!|손이 아직도 떨려요. 도와주신 분들 감사해요!
e|{v}단계 클리어. 근데 왜 아무도 축하 안 해 줌|{r} 긴장해라 나 지금 {w}단계 간다
b|{v}단계 끝. 다음.|{r}, 너 지금 몇 단계야? 나 앞에 있다.`), w: S(`h|성 대전 {v}단계를 넘겼네|상대 대장이 어찌나 사납던지. 필살기를 아껴 두길 잘했어.
y|성 대전 {v}단계 돌파!|상대 번개에 두 번이나 무너졌는데 방패막으로 버텼어요. {r}님 친선 한 판 어때요?
d|성 대전 {v}단계, 편성 기록 남깁니다|앞줄 둘에 북잡이 하나를 섞었습니다. 상대 돌격이 올 때 방패막을 썼어요.
n|저 성 대전 {v}단계예요! 믿기지 않아요|바위가 떨어질 때 부대를 나눠 보냈더니 됐어요!
e|성 {v}단계 찍음. {r} 성은 지금 몇 단계임?|상대 대장 화났을 때 진짜 무서웠음. 근데 이김
b|{v}단계 접수했다. 도전 받는다|{r}, 도망가지 말고 와. 친선도 받아 준다.`) };
const CHEER = S(`h|잘했네, 잘했어! 나도 분발해야겠구먼.
y|우와 축하해요! 저도 금방 따라갈게요!
d|축하드립니다. 편성은 어떻게 짜셨나요?
n|대단해요! 저는 아직 멀었어요…
e|축하는 하는데 내일이면 내가 앞임
b|좋아, 이제 좀 상대할 맛이 나네.`);
export function playPosts(now) {
  const all = BG.IDS.flatMap(id => BG.milestones(id, now, 2)).filter(q => q.n >= 20 && h32(q.id + q.k + q.n) % 4 === 0).sort((a, b) => b.ts - a.ts).slice(0, 7);
  return all.map(q => { const s = BG.SOUL[q.id], tn = TONE[q.id] || 'y', L = WIN[q.k].filter(x => x[0] === tn), l = L[h32(q.id + q.n) % L.length], f = t => t.replaceAll('{v}', q.n).replaceAll('{w}', q.n + 10).replaceAll('{r}', crew(s[1])?.n || '다들'), id = 'g-' + q.id + '-' + q.k + q.n, who = [s[1], ...BG.IDS.filter(x => BG.SOUL[x][2] === q.id), ...BG.IDS.slice().sort((a, b) => h32(id + a) - h32(id + b))].filter((x, i, A) => x !== q.id && A.indexOf(x) === i).slice(0, 2 + h32(id) % 3); let at = q.ts; const com = who.map((b, i) => { at += (3 + h32(id + i) % 50) * MIN; const t = TONE[b] || 'y', B = i === 0 ? BACK.filter(x => x[0] === 'r' && x[1] === t) : CHEER.filter(x => x[0] === t); return { id: id + '-c' + i, bot: b, text: (B[h32(id + b) % B.length] || CHEER[1]).at(-1), ts: at }; }).filter(c => c.ts <= now); return { id, bot: q.id, tag: '자랑', text: f(l[1]), more: f(l[2]), ts: q.ts, com, talk: 1 }; });
}
export const allLines = () => [...LINES, ...BACK].map(q => q[2]).concat([...WIN.st, ...WIN.w].flatMap(q => [q[1], q[2]]), CHEER.map(q => q[1]));
