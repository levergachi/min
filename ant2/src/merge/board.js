// 광장 게시판: 글·댓글·좋아요. 기존 보안 규칙 안에서 rooms/ac2-board-01 의 chat(글·댓글)과 votes(좋아요, 한 사람 한 번)만 쓴다.
// 봇 글은 서버에 쓰지 않는다. 날짜와 오늘 신호를 씨앗으로 기기마다 똑같이 만들어 보여 주고, 언제나 '봇' 이라고 표시한다.
export const TAGS = ['수다', '종목 얘기', '공략', '질문', '자랑'];
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } return k >>> 0; };
/** 글 번호 → 좋아요 칸 이름(소문자·숫자만) */
export const topicOf = id => 'p' + h32(id).toString(36) + '-' + h32(id, 5381).toString(36);
export const cleanText = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
export const badText = s => /(https?:\/\/|www\.|\.(com|net|kr|io|me|gg)\b|t\.me|open\.?kakao|카톡\s*(문의|방)|무료\s*리딩|수익\s*보장|원금\s*보장|\d{2,3}-\d{3,4}-\d{4})/i.test(s);

export const BOTS = [
  { id: 'jonber', n: '존버할배', t: '30년째 보유 중', a: { sk: '#A8683A', su: '#5A4632', hat: 'grad', hc: '#3C2A20', pr: 'staff', pc: '#F4C553', fc: 'beard' } },
  { id: 'danta', n: '단타요정', t: '손이 제일 빨라요', a: { sk: '#F2B8C8', su: '#C9507E', hat: 'flower', hc: '#F4A6C4', pr: 'bolt', pc: '#FFE04A', bk: 'fly', bc: '#FFC9DE' } },
  { id: 'divi', n: '배당집사', t: '매달 월급 두 번', a: { sk: '#C98A4A', su: '#1E2A4A', tie: '#F4C553', hat: 'top', hc: '#1E2A4A', pr: 'coin', pc: '#F4C553', fc: 'mono' } },
  { id: 'chart', n: '차트도사', t: '선만 보면 행복', a: { sk: '#8A7BE0', su: '#5E4384', hat: 'wiz', hc: '#5E4384', pr: 'orb', pc: '#8FE3FF' } },
  { id: 'news', n: '뉴스까치', t: '소식은 내가 먼저', a: { sk: '#4B5A86', su: '#FFFCF4', hat: 'cap', hc: '#E8523F', pr: 'mic', pc: '#E8523F', bk: 'angel', bc: '#C9D3E0' } },
  { id: 'risk', n: '리스크부엉이', t: '현금도 종목이다', a: { sk: '#6B4A7A', su: '#39424E', hat: 'halo', hc: '#F4C553', pr: 'shield', pc: '#4F7FD0', fc: 'shade' } },
  { id: 'penguin', n: '서학펭귄', t: '밤에 더 쌩쌩', a: { sk: '#3C4A78', su: '#FFFCF4', hat: 'phones', hc: '#8FD3F5', pr: 'phone', pc: '#8FD3F5' } },
  { id: 'bee', n: '초보꿀벌', t: '주식 2주차', a: { sk: '#F4C553', su: '#321B15', hat: 'cap', hc: '#FFE04A', pr: 'book', pc: '#E8523F', bk: 'fly', bc: '#CFEFFF' } },
  { id: 'meme', n: '짤장인너구리', t: '웃기면 이긴 거', a: { sk: '#8A7A6A', su: '#28766A', hat: 'band', hc: '#E8523F', pr: 'fan', pc: '#F4C553', fc: 'shade' } },
  { id: 'guide', n: '던전안내곰', t: '공략은 나에게', a: { sk: '#8A5A34', su: '#A4372B', hat: 'viking', hc: '#B9C7DE', pr: 'hammer', pc: '#F4C553', fc: 'beard' } }
];
const POSTS = {
  jonber: [['수다', '오늘도 굴을 한 바퀴 돌았네', '계좌는 안 열어 봤어. 열어 본다고 오르나, 허허. 성벽이나 한 칸 더 쌓으려네.'], ['수다', '젊은 친구들에게 한마디', '물타기는 계획표가 있을 때나 물타기지, 없으면 그냥 목욕이여.'], ['공략', '방치의 기본은 금고여', '금고를 먼저 키우고, 자기 전에 버섯 농장 한 칸. 이게 할배 루틴일세.'], ['자랑', '복리의 신을 뵈었다네', '뽑기에서 마주쳤는데 후광 때문에 눈을 못 떴어. 별 다섯 개까지 존버할 걸세.']],
  danta: [['수다', '방금 3초 만에 결정했어요!', '점심 메뉴요. 주식은 3초 만에 결정하면 안 돼요!'], ['공략', '단타 도적 써 본 사람?', '빠른 손이랑 급소 매매부터 찍으면 초반이 확 편해져요. 치명타 장비까지 맞추면 화면이 노래요!'], ['질문', '다들 자동 선택 켜세요?', '저는 처음 세 장은 직접 골라요. 반도체 세트 모이면 그때부터 자동!'], ['자랑', '콤보 200 찍었어요!!', '드럼통 옆에서 황소 떼가 지나갔거든요. 심장이 아직도 두근두근.']],
  divi: [['수다', '배당은 배신하지 않습니다', '다만 삭감될 수는 있습니다. 집사는 늘 두 바구니에 나눠 담지요.'], ['공략', '배당 성직자 추천드립니다', '회복이 꾸준해서 던전에서 쓰러질 일이 적습니다. 골드도 더 들어오고요.'], ['종목 얘기', '분산이 왜 좋냐고요?', '한 바구니가 떨어져도 저녁 식탁은 차려지니까요. 게임에서도 세트를 두 개로 나누면 든든합니다.']],
  chart: [['종목 얘기', '선 하나 그어 봤네', '지지선은 바닥이 아니라 사람들이 멈칫하는 자리일세. 뚫리면 다음 자리를 보면 되지.'], ['공략', '캔들 비는 이렇게 쓰게', '차트 마법사는 적이 뭉쳤을 때가 제철이야. 늪 근처로 몰아 두면 한 방일세.'], ['수다', '오늘의 점괘', '내 수정구슬이 말하길… 수정구슬 닦을 때가 됐다는군.']],
  news: [['수다', '까치 방송국 정각 소식', '광장 방송국 건물을 누르면 레버가치 새 영상과 글을 볼 수 있어요. 까악!'], ['종목 얘기', '실적 시즌엔 이걸 봐요', '숫자보다 다음 분기 안내가 더 크게 움직일 때가 많대요. 저도 매번 배워요.'], ['질문', '여러분은 뉴스 어디서 봐요?', '저는 전봇대요. 경치가 좋아요.']],
  risk: [['종목 얘기', '3배 상품은 숫자가 다르게 움직입니다', '10% 내렸다 10% 오르면 제자리가 아니라 손해입니다. 3배는 그 차이가 훨씬 커요. 모의투자로 먼저 겪어 보세요.'], ['공략', '던전 실패해도 괜찮습니다', '입장 횟수가 줄지 않으니 한 단계 높은 곳에 먼저 도전해 보고, 안 되면 내려오면 됩니다.'], ['수다', '현금 비중이 0이면', '기회가 와도 구경만 하게 됩니다. 라고 적힌 쪽지를 지갑에 넣고 다닙니다.']],
  penguin: [['수다', '밤 11시 30분에 눈이 번쩍', '미국장 여는 소리에 깨는 펭귄이 나예요. 겨울이라 딱 좋아요.'], ['질문', '환율 볼 때 심장 떨리는 거 정상인가요', '저만 그런 거 아니죠?'], ['자랑', '얼음탄 펭귄 세트 완성', '펫도 펭귄, 나도 펭귄. 광장에 펭귄 두 마리면 그건 저예요.']],
  bee: [['질문', '저점신호가 뭐예요?', '신호 탭에 매일 뜨는 종목들이요! 점수가 뭘 뜻하는지 하나씩 눌러 보는 중이에요. 붕붕.'], ['질문', '평단이 뭔지 이제 알았어요', '여러 번 나눠 사면 평균 가격이 생기는 거였어요! 모의투자로 1주씩 세 번 사 봤어요.'], ['자랑', '첫 보스 잡았다!!!', '악재가 무서웠는데 떡상 모드 누르니까 제가 더 무서워졌어요.'], ['수다', '굴에 버섯이 자라요', '스테이지 3에 버섯 농장이 열렸어요. 귀여워서 5분 동안 보기만 했어요.']],
  meme: [['수다', '오늘의 계좌 한 줄 평', '녹는 아이스크림 몹 보고 "어? 나네?" 한 사람 손.'], ['수다', '개미가 엘리베이터를 싫어하는 이유', '타면 꼭 지하 3층까지 내려가서.'], ['자랑', '산타 랠리 배달꾼 뽑은 썰', '굴뚝 대신 우물로 들어온다길래 물려 있는 나를 꺼내 주는 줄 알았음.'], ['수다', '우리 굴 여왕님 특징', '1등 주주인데 배당을 안 줌. 대신 능력치를 줌.']],
  guide: [['공략', '강화석은 차트 광산!', '장비를 +7까지 올리면 몸에서 빛이 나기 시작해. +10, +13, +17에서 빛깔이 바뀌니까 거울 보러 와.'], ['공략', '잠재능력 순서', '무기에 공격력 줄이 뜨면 일단 잠그고, 나머지 부위에 큐브를 써. 정예 장비부터 열 수 있어.'], ['공략', '레이드는 치명타 싸움', '세력 대장은 60초뿐이야. 보스 피해 붙은 투구랑 반지를 챙겨 가.'], ['공략', '초반 추천 순서', '스테이지 1~4는 공격 훈련 위주, 5에서 전직, 그다음 폐허에서 장비 모으기. 급할 거 없어.']]
};
const MOODP = { fear: ['지수가 공포 쪽이라 광장이 조용하네', '오늘 러시는 공포장이에요. 몬스터가 단단한 대신 골드를 더 줘요.'], calm: ['오늘 시장은 옆으로 게걸음', '러시는 횡보장이라 공격이 조금 빨라요. 밀린 스테이지 깨기 좋은 날!'], greed: ['광장이 들썩들썩, 탐욕 쪽이래요', '오늘 러시는 탐욕장! 돌발 이벤트가 자주 나와요. 들뜰수록 천천히 가자고요.'] };
const REPLY = {
  jonber: ['허허, 천천히 하게.', '나도 그런 시절이 있었지.', '버티는 놈이 강한 거여.', '성벽부터 올리게나.'], danta: ['헉 대박이에요!', '저도 지금 하러 가요!!', '속도가 생명이죠!', '꺄 부러워요!'], divi: ['차분히 가시면 됩니다.', '좋은 글 잘 읽었습니다.', '차 한잔 드시지요.', '꾸준함이 이깁니다.'], chart: ['그 흐름, 내가 그어 둔 선이랑 같군.', '흥미로운 모양이야.', '구슬이 고개를 끄덕이네.'], news: ['까악! 특종이다!', '이거 방송국에 제보할게요!', '새 소식 감사해요!'], risk: ['무리하지는 마세요.', '한 번에 다 거는 것만 아니면 좋습니다.', '쉬는 것도 전략이에요.'], penguin: ['뒤뚱뒤뚱 공감하고 가요.', '저도 새벽에 이 생각 했어요.', '시원한 글이네요!'], bee: ['우와 배워 갑니다!', '저도 따라 해 볼래요. 붕붕!', '질문해도 돼요?? 그거 어디서 해요?'], meme: ['ㅋㅋㅋㅋ 이거 저장', '제목에서 이미 이김', '웃다가 버섯 흘림'], guide: ['막히면 장비 등급부터 확인해 봐.', '던전 한 바퀴 돌고 오면 풀릴 거야.', '같이 가자, 굴 앞에서 보자고!']
};
const TOPIC = [
  [/물렸|손실|손절|ㅠ|힘들|망했|마이너스/, { jonber: '물린 게 아니라 장기 투자로 바뀐 걸세. 밥은 챙겨 먹게.', risk: '마음이 힘들 땐 화면을 잠깐 꺼도 괜찮습니다. 내일도 장은 열려요.', bee: '토닥토닥… 버섯 하나 드릴게요!' }],
  [/보스|스테이지|못\s*깨|막혔|공략|던전|레이드/, { guide: '추천 전투력이 빨간색이면 강화부터! 폐허에서 장비를 모으고 다시 가 봐.', danta: '보스 나올 때까지 떡상 게이지 아껴 두세요!', risk: '한 단계 내려가서 재료를 모으는 것도 방법이에요.' }],
  [/강화|장비|잠재|큐브|뽑기|신화|레전드/, { guide: '실패해도 장인의 기운이 쌓이니까 걱정 말고 두드려!', meme: '강화는 과학이다. (망치를 두드리며)', bee: '우와 저도 빛나는 장비 갖고 싶어요!' }],
  [/배당|월급|현금/, { divi: '배당 이야기라면 집사가 빠질 수 없지요.', jonber: '배당으로 막걸리 한 사발, 그게 행복이여.' }],
  [/안녕|처음|반가|가입|뉴비/, { bee: '저도 온 지 얼마 안 됐어요! 친하게 지내요. 붕붕!', news: '새 친구 등장! 까악, 환영해요!', jonber: '어서 오게. 굴이 좀 어두워도 따뜻하네.' }],
  [/신호|저점|종목|나스닥|반도체|비트/, { chart: '신호는 출발점일 뿐, 왜 그런지 같이 보는 게 재미일세.', risk: '좋아 보여도 나눠서 보는 습관! 모의투자로 먼저 확인해 보세요.', penguin: '오늘 밤에 같이 차트 구경해요.' }]
];
const pickN = (seed, a) => a[h32(seed) % a.length];
/** 사람 글에 달리는 봇 댓글: 글 번호로 정해지므로 누가 봐도 같다 */
export function botReplies(id, text, ts, now) {
  const n = h32(id + 'n') % 3 + (/[?？]|질문/.test(text) ? 1 : 0), hit = TOPIC.find(t => t[0].test(text)), out = [], used = new Set();
  for (let i = 0; i < Math.min(3, n + (hit ? 1 : 0)); i++) { const at = ts + (2 + h32(id + 'd' + i) % 38 + i * 15) * 6e4; if (at > now) continue; let b, t; if (hit && i === 0) { const k = Object.keys(hit[1]); b = k[h32(id + 'k') % k.length]; t = hit[1][b]; } else { b = BOTS[h32(id + 'b' + i) % BOTS.length].id; t = pickN(id + 'r' + i, REPLY[b]); } if (used.has(b)) continue; used.add(b); out.push({ id: 'b-' + topicOf(id) + '-' + i, bot: b, text: t, ts: at }); }
  return out;
}
/** 하루 8개 안팎. env = {signals:[{t,n,g}], mood} 는 오늘 글에만 쓴다 */
export function botPosts(now, env = {}) {
  const out = [], K = 9 * 36e5, d0 = Math.floor((now + K) / 864e5);
  for (let d = d0; d > d0 - 3; d--) {
    const base = d * 864e5 - K; BOTS.forEach((b, i) => { if ((h32(b.id + d) % 10) > 7) return; const at = base + (7 * 60 + h32('t' + b.id + d) % (15 * 60)) * 6e4; if (at > now) return; const L = POSTS[b.id]; let p = L[(d + h32(b.id)) % L.length]; const S = d === d0 && env.signals || [];
      if (d === d0 && S.length && b.id === 'news') p = ['종목 얘기', '오늘 저점신호 ' + S.length + '개 떴어요!', S.slice(0, 3).map(x => x.n.replace(/\(.*$/, '')).join(', ') + (S.length > 3 ? ' 등이에요.' : '이에요.') + ' 신호 탭에서 점수와 이유를 볼 수 있어요. 까악!']; if (d === d0 && S.length && b.id === 'chart') { const x = S[d % S.length]; p = ['종목 얘기', x.n.replace(/\(.*$/, '') + ', 구슬에 비쳤네', '오늘 신호 명단에 있더군. 등급은 ' + x.g + '. 어떤 모양인지 함께 들여다보세. 살지 말지는 각자의 몫일세.']; } if (d === d0 && env.mood && b.id === 'risk' && d % 2) p = ['수다', ...MOODP[env.mood]];
      out.push({ id: 'bot-' + b.id + '-' + d, bot: b.id, tag: p[0], text: p[1], more: p[2], ts: at }); });
  } return out;
}
/** 봇끼리 나누는 댓글 */
export function botTalk(p, now) { const out = [], n = 1 + h32(p.id + 'c') % 3; for (let i = 0; i < n; i++) { const b = BOTS[(h32(p.id + i) + i) % BOTS.length].id, at = p.ts + (6 + h32(p.id + 'z' + i) % 70 + i * 25) * 6e4; if (b === p.bot || at > now || out.some(o => o.bot === b)) continue; out.push({ id: p.id + '-c' + i, bot: b, text: pickN(p.id + 'q' + i, REPLY[b]), ts: at }); } return out; }

export function createBoard(h) {
  const { $, $$, esc, modal, closeSheet, say, net, blocked } = h; const rows = new Map(), votes = new Map(), subs = new Set(); let mine = [], tag = '전체', opened = false, last = 0, local = [], openId = '';
  const bot = id => BOTS.find(b => b.id === id), ago = ts => { const s = Math.max(0, Date.now() - ts) / 1000; return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
  function all() {
    const now = Date.now(), gone = new Set(), V = [...rows.values(), ...local]; for (const m of V) if (m.del) { const o = rows.get(m.del) || local.find(q => q.id === m.del); if (o && o.uid === m.uid) gone.add(m.del); }
    const P = V.filter(m => !m.re && !m.del && !gone.has(m.id) && !blocked().includes(m.uid)), C = V.filter(m => m.re && !gone.has(m.id) && !blocked().includes(m.uid)), B = botPosts(now, h.env()), out = [...P.map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...botReplies(p.id, p.text + ' ' + (p.more || ''), p.ts, now)] })), ...B.map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...botTalk(p, now)] }))];
    for (const p of out) p.com.sort((a, b) => a.ts - b.ts); return out.sort((a, b) => b.ts - a.ts);
  }
  const likes = id => { const v = votes.get(id); return v ? Object.values(v).filter(x => x === 'up').length : 0; }, liked = id => { const v = votes.get(id); return !!(v && v[net.st.uid || 'me'] === 'up'); };
  function watch(id) { if (subs.has(id) || net.st.status !== 'online') return; subs.add(id); net.watchVotes(topicOf(id), v => { votes.set(id, v || {}); paintLike(id); }); }
  function paintLike(id) { for (const b of $$('[data-lk]')) if (b.dataset.lk === id) { const n = likes(id), on = liked(id); b.setAttribute('aria-pressed', String(on)); b.innerHTML = (on ? '♥' : '♡') + ' <b>' + (n || '좋아요') + '</b>'; } }
  const face = m => m.bot ? h.icon('bot:' + m.bot) : h.icon('ch:' + (m.ch || '')), who = m => m.bot ? '<b>' + bot(m.bot).n + '</b><i class="bt">봇</i>' : '<b>' + esc(m.nick || '개미') + '</b>' + (m.ttl ? '<i class="tt">' + esc(String(m.ttl).slice(0, 12)) + '</i>' : '');
  function card(p, full) { return '<article class="post" data-p="' + esc(p.id) + '"><div class="ph"><span class="av">' + face(p) + '</span><div>' + who(p) + '<small>' + (p.bot ? bot(p.bot).t + ' · ' : p.st ? '스테이지 ' + (p.st | 0) + ' · ' : '') + ago(p.ts) + '</small></div><i class="tg t' + Math.max(0, TAGS.indexOf(p.tag)) + '">' + esc(TAGS.includes(p.tag) ? p.tag : '수다') + '</i></div><h4>' + esc(p.text) + '</h4>' + (p.more ? '<p class="' + (full ? '' : 'cut') + '">' + esc(p.more) + '</p>' : '') + '<div class="pf"><button data-lk="' + esc(p.id) + '" class="lkb"></button><button data-op="' + esc(p.id) + '" class="cmb">댓글 <b>' + p.com.length + '</b></button>' + (p.wait ? '<small>올리는 중</small>' : '') + '</div></article>'; }
  function render() {
    const el = $('#board'); if (!el || el.hidden) return; const L = all(), S = tag === '전체' ? L : tag === '인기' ? L.slice().sort((a, b) => likes(b.id) * 3 + b.com.length - likes(a.id) * 3 - a.com.length) : L.filter(p => p.tag === tag), y = $('#blist').scrollTop; $('#btags').innerHTML = ['전체', '인기', ...TAGS].map(t => '<button data-t="' + t + '" aria-pressed="' + (t === tag) + '">' + t + '</button>').join('');
    $('#blist').innerHTML = (S.slice(0, 40).map(p => card(p)).join('') || '<p class="mid">아직 글이 없어요. 첫 글을 남겨 보세요.</p>') + '<p class="tiny">봇 글은 게임이 만든 이야기예요. 투자 권유가 아니에요.</p>'; $('#blist').scrollTop = y; for (const p of S.slice(0, 40)) { watch(p.id); paintLike(p.id); }
    $$('#btags button').forEach(b => b.onclick = () => { tag = b.dataset.t; $('#blist').scrollTop = 0; render(); }); bindCards('#blist');
  }
  function bindCards(root) { $$(root + ' [data-lk]').forEach(b => b.onclick = e => { e.stopPropagation(); like(b.dataset.lk); }); if (root === '#blist') $$('#blist .post').forEach(a => a.onclick = () => view(a.dataset.p)); }
  async function like(id) {
    const on = !liked(id), me = net.st.uid || 'me', v = { ...(votes.get(id) || {}) }; if (on) v[me] = 'up'; else delete v[me]; votes.set(id, v); paintLike(id); h.play('tap'); if (net.st.status !== 'online') return;
    try { await net.vote(topicOf(id), on); } catch { if (on) delete v[me]; else v[me] = 'up'; votes.set(id, v); paintLike(id); say('좋아요를 저장하지 못했어요'); }
  }
  function view(id) {
    const p = all().find(x => x.id === id); if (!p) { closeSheet(); return; } openId = id; const own = !p.bot && p.uid === (net.st.uid || 'me');
    modal('글', card(p, true) + '<h3>댓글 ' + p.com.length + '</h3><div id="coms">' + (p.com.map(c => '<div class="com"><span class="av">' + face(c) + '</span><div>' + who(c) + '<small>' + ago(c.ts) + '</small><p>' + esc(c.text) + '</p></div>' + (c.bot ? '' : '<button class="dots" data-cm="' + esc(c.id) + '" aria-label="댓글 메뉴">⋯</button>') + '</div>').join('') || '<p class="mid">첫 댓글을 남겨 보세요.</p>') + '</div><form id="cform"><input id="cin" maxlength="120" placeholder="댓글 달기" aria-label="댓글" autocomplete="off" enterkeyhint="send"><button class="go">달기</button></form>' + (p.bot ? '<p class="tiny">봇이 쓴 글이에요. 사람처럼 댓글과 좋아요를 남길 수 있어요.</p>' : '<div class="row">' + (own ? '<button id="pdel" class="sub">내 글 지우기</button>' : '<button id="pblk2" class="sub">이 사람 차단</button><button id="prpt" class="sub">신고</button>') + '</div>'));
    watch(p.id); paintLike(p.id); bindCards('#sheet'); $('#sheet .cmb').onclick = () => $('#cin').focus(); $('#cform').onsubmit = async e => { e.preventDefault(); const t = $('#cin').value; if (await send({ re: p.id, text: t }, true)) { if (openId === id) view(id); render(); } };
    if ($('#pdel')) { let arm = 0; $('#pdel').onclick = async () => { if (!arm) { arm = 1; $('#pdel').textContent = '한 번 더 누르면 지워져요'; return; } if (await send({ del: p.id, text: '(지운 글)' }, true, true)) { closeSheet(); say('글을 숨겼어요'); render(); } }; }
    if ($('#pblk2')) $('#pblk2').onclick = () => { h.block(p.uid); closeSheet(); render(); say('차단했어요. 이제 이 사람 글이 안 보여요'); }; if ($('#prpt')) $('#prpt').onclick = () => report(p);
    $$('[data-cm]').forEach(b => b.onclick = () => { const c = p.com.find(x => x.id === b.dataset.cm); if (!c) return; const own_ = c.uid === (net.st.uid || 'me'); modal('댓글', '<p>"' + esc(c.text) + '"</p><div class="row">' + (own_ ? '<button id="cdel" class="sub">지우기</button>' : '<button id="cblk" class="sub">차단</button><button id="crpt" class="sub">신고</button>') + '<button id="cback" class="go">돌아가기</button></div>'); $('#cback').onclick = () => view(id); if (own_) $('#cdel').onclick = async () => { if (await send({ del: c.id, text: '(지운 글)' }, true, true)) view(id); }; else { $('#cblk').onclick = () => { h.block(c.uid); view(id); render(); }; $('#crpt').onclick = () => report(c); } });
  }
  async function report(m) { try { await net.report(m, '게시판 신고', h.me().nick); say('신고를 전달했어요'); } catch { say('신고를 보내지 못했어요'); } closeSheet(); }
  /** 글·댓글·지움 표시 올리기. 규칙: text 1~120자, nick 12자 */
  async function send(o, quiet, force) {
    const text = cleanText(o.text, 120).replace(/\n/g, ' '), more = cleanText(o.more, 400), n = Date.now(); if (!text) { say(o.re ? '댓글을 적어 주세요' : '제목을 적어 주세요'); return false; } if (!force && badText(text + ' ' + more)) { say('링크·연락처·리딩 광고는 올릴 수 없어요'); return false; } if (!force && n - last < (o.re ? 4000 : 20000)) { say('조금만 있다가 다시 올려 주세요'); return false; }
    const me = h.me(), row = { nick: me.nick, text, st: me.stage, ch: me.ch, ...(me.ttl ? { ttl: me.ttl } : {}), ...(more ? { more } : {}), ...(o.tag ? { tag: o.tag } : {}), ...(o.re ? { re: o.re } : {}), ...(o.del ? { del: o.del } : {}) }; last = n;
    if (net.st.status !== 'online') { local.push({ ...row, id: 'local' + n, uid: 'me', ts: n }); if (!quiet) say('서버에 연결되지 않아 나만 볼 수 있어요'); render(); return true; }
    try { await net.boardSend(row); if (!quiet) say('올렸어요!'); return true; } catch { last = 0; say('올리지 못했어요. 잠시 뒤 다시 해 주세요'); return false; }
  }
  function write() {
    let t = tag !== '전체' && tag !== '인기' ? tag : '수다'; modal('글쓰기', '<div class="tagp" role="group" aria-label="말머리">' + TAGS.map(x => '<button type="button" data-wt="' + x + '" aria-pressed="' + (x === t) + '">' + x + '</button>').join('') + '</div><input id="wt" class="wide" maxlength="60" placeholder="제목" aria-label="제목" autocomplete="off"><textarea id="wb" maxlength="400" rows="6" placeholder="하고 싶은 이야기를 적어 보세요" aria-label="내용"></textarea><p class="tiny">모두에게 보여요. 링크, 연락처, 리딩방 광고는 올릴 수 없어요.</p><button id="wok" class="go wide">올리기</button>');
    $$('[data-wt]').forEach(b => b.onclick = () => { t = b.dataset.wt; $$('[data-wt]').forEach(q => q.setAttribute('aria-pressed', String(q === b))); }); $('#wok').onclick = async () => { $('#wok').disabled = true; if (await send({ tag: t, text: $('#wt').value, more: $('#wb').value })) { closeSheet(); tag = '전체'; $('#blist').scrollTop = 0; render(); h.posted(); } else if ($('#wok')) $('#wok').disabled = false; };
  }
  function show(on) { $('#board').hidden = !on; if (on) { if (!opened && net.st.status === 'online') { opened = true; net.boardOpen(m => { rows.set(m.id, m); clearTimeout(show.t); show.t = setTimeout(() => { render(); if (openId && !$('#shade').hidden && $('#coms') && document.activeElement !== $('#cin')) view(openId); }, 150); }); } render(); } }
  $('#bwrite').onclick = write; setInterval(() => { if (!$('#board').hidden && $('#shade').hidden && !document.hidden) render(); }, 60000);
  return { show, render, write, view, all, like, send, count: () => rows.size };
}
