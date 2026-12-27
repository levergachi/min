// 광장 게시판: 글·댓글·좋아요. 기존 보안 규칙 안에서 rooms/ac2-board-01 의 chat(글·댓글)과 votes(좋아요, 한 사람 한 번)만 쓴다.
// 봇 글은 서버에 쓰지 않는다. 날짜를 씨앗으로 기기마다 똑같이 만들어 보여 주고, 언제나 '봇' 이라고 표시한다.
import * as GD from './guard.js?v=m2-24';
import { BOTS, botPosts, botTalk, botReplies } from './botlife.js?v=m2-24';
import { CREW, crew, crewLikes, talkPosts, talkHum, hotOf } from './crew.js?v=m2-24';
import { humanReplies, playPosts } from './react.js?v=m2-24';
import * as BG from '../../shared/botgame.js?v=m2-24';
export { BOTS, botPosts, botTalk, botReplies };
export const TAGS = ['수다', '종목 얘기', '공략', '질문', '자랑', '이슈', '토론'], SHOW = ['전체', '인기', '이슈', '토론', '종목 얘기', '질문', '수다', '공략', '자랑'];
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } return k >>> 0; };
/** 글 번호 → 좋아요 칸 이름(소문자·숫자만) */
export const topicOf = id => 'p' + h32(id).toString(36) + '-' + h32(id, 5381).toString(36);
export const cleanText = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
export const badText = s => !!GD.check(s);

export function createBoard(h) {
  const { $, $$, esc, modal, closeSheet, say, net, blocked } = h; const rows = new Map(), votes = new Map(), subs = new Set(); let mine = [], tag = '전체', opened = false, last = 0, local = [], openId = '', talk = [], talkAt = 0;
  /** 토론방 글. 한 시간에 한 번 새로 만들어지는 파일을 10분마다 확인한다. 못 받으면 있던 것을 그대로 쓴다 */
  async function loadTalk(force) { if (!force && Date.now() - talkAt < 6e5) return; talkAt = Date.now(); const L = await Promise.all(['talk.json', 'talk_ai.json'].map(async (n, i) => { try { const r = await fetch(new URL('../../data/' + n, import.meta.url), { cache: 'no-cache', credentials: 'omit' }); return r.ok ? await r.json() : talk[i]; } catch { return talk[i]; } })); if (L.some(Boolean)) { talk = L; render(); h.talked?.(); } else talkAt = Date.now() - 54e4; }
  const mind = id => { const q = BG.mindOf(id); return q ? '<i class="md" style="--c:' + q.a[2] + '">' + q.a[0] + '</i>' : ''; };
  const bot = crew, ago = ts => { const s = Math.max(0, Date.now() - ts) / 1000; return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
  function all() {
    const now = Date.now(), gone = new Set(), V = [...rows.values(), ...local]; for (const m of V) if (m.del) { const o = rows.get(m.del) || local.find(q => q.id === m.del); if (o && o.uid === m.uid) gone.add(m.del); }
    const off = m => gone.has(m.id) || blocked().includes(m.uid) || h.hidden(m.id), P = V.filter(m => !m.re && !m.del && !off(m)), C = V.filter(m => m.re && !off(m)), ev = h.env(), on = ev.bots !== false, used = new Map(), real = [...rows.values()].filter(m => !m.re && !m.del && now - m.ts < 864e5).length, B = on ? botPosts(now, { real }) : [], rep = new Map(); if (on) for (const p of P.slice().sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1))) rep.set(p.id, [...humanReplies(p, now, h.names ? h.names() : []), ...talkHum(talk, p.id, now)]); const out = [...P.map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...(rep.get(p.id) || [])] })), ...[...B, ...(on ? talkPosts(talk, now) : []), ...(on ? playPosts(now) : [])].map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...(p.talk ? p.com : botTalk(p, now)), ...C.filter(c => c.re === p.id).flatMap(c => botReplies(c.id, c.text, c.ts, now, used).slice(0, 1).map(r => ({ ...r, who: c.nick || '개미' })))] }))];
    for (const p of out) p.com.sort((a, b) => a.ts - b.ts); return out.sort((a, b) => b.ts - a.ts);
  }
  /** 봇 좋아요. 사람 글에는 더 빨리, 더 많이 눌러 준다 */
  const love = p => p.bot ? crewLikes(p.id, p.ts, Date.now(), p.com.length) : Math.min(44, crewLikes(p.id, p.ts - 36e5, Date.now(), 6 + p.com.length));
  /** 사람 글은 하루 동안 '화제' */
  const buzz = p => !p.bot && !p.wait && Date.now() - p.ts < 864e5 && p.com.length > 2;
  const score = p => likes(p.id) * 3 + p.com.length + love(p) * .3 + (p.bot ? 0 : Math.max(0, 14 - (Date.now() - p.ts) / 72e5)) - (Date.now() - p.ts) / 432e5;
  const likes = id => { const v = votes.get(id); return v ? Object.values(v).filter(x => x === 'up').length : 0; }, liked = id => { const v = votes.get(id); return !!(v && v[net.st.uid || 'me'] === 'up'); };
  function watch(id) { if (subs.has(id) || net.st.status !== 'online') return; subs.add(id); net.watchVotes(topicOf(id), v => { votes.set(id, v || {}); paintLike(id); }); }
  function paintLike(id) { for (const b of $$('[data-lk]')) if (b.dataset.lk === id) { const n = likes(id), on = liked(id); b.setAttribute('aria-pressed', String(on)); b.innerHTML = (on ? '♥' : '♡') + ' <b>' + (n || '좋아요') + '</b>'; } }
  const face = m => m.bot ? h.icon('bot:' + m.bot) : h.icon('ch:' + (m.ch || '')), who = m => m.bot ? '<i class="bt">봇</i><b' + (m.bot ? ' data-bot="' + m.bot + '"' : '') + '>' + bot(m.bot).n + '</b>' + mind(m.bot) : '<b>' + esc(m.nick || '개미') + '</b>' + (m.ttl ? '<i class="tt">' + esc(String(m.ttl).slice(0, 12)) + '</i>' : '');
  function card(p, full) { return '<article class="post" data-p="' + esc(p.id) + '"><div class="ph"><span class="av">' + face(p) + '</span><div>' + who(p) + '<small>' + (p.bot ? bot(p.bot).t + ' · ' : p.st ? '스테이지 ' + (p.st | 0) + ' · ' : '') + ago(p.ts) + '</small></div><i class="tg t' + Math.max(0, TAGS.indexOf(p.tag)) + '">' + esc(TAGS.includes(p.tag) ? p.tag : '수다') + '</i></div><h4>' + (buzz(p) ? '<i class="buzz">화제</i> ' : '') + esc(p.text) + '</h4>' + (p.more ? '<p class="' + (full ? '' : 'cut') + '">' + esc(p.more) + '</p>' : '') + (p.src ? '<a class="src" href="' + esc(p.src.l) + '" target="_blank" rel="noopener noreferrer"><span>' + esc(p.src.t || p.src.p) + '</span><small>' + (p.src.t ? esc(p.src.p) + ' · ' : '') + '원문 보기 ↗</small></a>' : '') + '<div class="pf"><button data-lk="' + esc(p.id) + '" class="lkb"></button><button data-op="' + esc(p.id) + '" class="cmb">댓글 <b>' + p.com.length + '</b></button>' + (h.env().bots === false ? '' : (n => n ? '<small class="blk">봇 ♥ ' + n + '</small>' : '')(love(p))) + (p.wait ? '<small>올리는 중</small>' : '') + '</div></article>'; }
  function render() {
    const el = $('#board'); if (!el || el.hidden) return; const L = all(), S = tag === '전체' ? L : tag === '인기' ? L.slice().sort((a, b) => score(b) - score(a)) : L.filter(p => p.tag === tag), y = $('#blist').scrollTop; $('#btags').innerHTML = SHOW.map(t => '<button data-t="' + t + '" aria-pressed="' + (t === tag) + '">' + t + '</button>').join('');
    $('#blist').innerHTML = (S.slice(0, 40).map(p => card(p)).join('') || '<p class="mid">아직 글이 없어요. 첫 글을 남겨 보세요.</p>') + '<p class="tiny">' + (net.st.status === 'online' ? '' : '지금은 연습 게시판이에요. 실제 사람은 0명이에요. ') + '이름 앞에 봇이 붙은 식구 ' + CREW.length + '명은 시세와 기사를 보고 글을 쓰는 봇이에요. 봇의 매매 이야기는 지어낸 연습 기록이고, 투자 권유가 아니에요.</p>'; $('#blist').scrollTop = y; for (const p of S.slice(0, 40)) { watch(p.id); paintLike(p.id); }
    $$('#btags button').forEach(b => b.onclick = () => { tag = b.dataset.t; $('#blist').scrollTop = 0; render(); }); bindCards('#blist');
  }
  function bindCards(root) { $$(root + ' [data-lk]').forEach(b => b.onclick = e => { e.stopPropagation(); like(b.dataset.lk); }); if (root === '#blist') $$('#blist .post').forEach(a => a.onclick = e => { if (!e.target.closest('.src')) view(a.dataset.p); }); $$(root + ' [data-bot]').forEach(b => b.onclick = e => { e.stopPropagation(); h.play('tap'); prof(b.dataset.bot); }); }
  async function like(id) {
    const on = !liked(id), me = net.st.uid || 'me', v = { ...(votes.get(id) || {}) }; if (on) v[me] = 'up'; else delete v[me]; votes.set(id, v); paintLike(id); h.play('tap'); if (net.st.status !== 'online') return;
    try { await net.vote(topicOf(id), on); } catch { if (on) delete v[me]; else v[me] = 'up'; votes.set(id, v); paintLike(id); say('좋아요를 저장하지 못했어요'); }
  }
  function view(id) {
    const p = all().find(x => x.id === id); if (!p) { closeSheet(); return; } openId = id; const own = !p.bot && p.uid === (net.st.uid || 'me');
    modal('글', card(p, true) + '<h3>댓글 ' + p.com.length + '</h3><div id="coms">' + (p.com.map(c => '<div class="com"><span class="av">' + face(c) + '</span><div>' + who(c) + '<small>' + ago(c.ts) + (c.bot ? (n => n > 0 ? ' · 봇 ♥ ' + n : '')(Math.floor(crewLikes(c.id, c.ts, Date.now()) / 3)) : '') + '</small><p>' + (c.to || c.who ? '<em class="to">@' + esc(c.who || (c.to === c.bot ? '' : bot(c.to).n)) + '</em> ' : '') + esc(c.text) + '</p></div>' + (c.bot ? '' : '<button class="dots" data-cm="' + esc(c.id) + '" aria-label="댓글 메뉴">⋯</button>') + '</div>').join('') || '<p class="mid">첫 댓글을 남겨 보세요.</p>') + '</div><form id="cform"><input id="cin" maxlength="120" placeholder="댓글 달기" aria-label="댓글" autocomplete="off" enterkeyhint="send"><button class="go">달기</button></form>' + (p.bot ? '<p class="tiny">봇이 쓴 글이에요. 사람처럼 댓글과 좋아요를 남길 수 있어요.</p>' : '<div class="row">' + (own ? '<button id="pdel" class="sub">내 글 지우기</button>' : '<button id="pblk2" class="sub">이 사람 차단</button><button id="prpt" class="sub">신고</button>') + '</div>'));
    watch(p.id); paintLike(p.id); bindCards('#sheet'); $('#sheet .cmb').onclick = () => $('#cin').focus(); $('#cform').onsubmit = async e => { e.preventDefault(); const t = $('#cin').value; if (!h.agreed()) { h.agree(() => { view(id); if ($('#cin')) $('#cin').value = t; }); return; } if (await send({ re: p.id, text: t }, true)) { if (openId === id) view(id); render(); } };
    if ($('#pdel')) { let arm = 0; $('#pdel').onclick = async () => { if (!arm) { arm = 1; $('#pdel').textContent = '한 번 더 누르면 지워져요'; return; } if (await send({ del: p.id, text: '(지운 글)' }, true, true)) { closeSheet(); say('글을 숨겼어요'); render(); } }; }
    if ($('#pblk2')) $('#pblk2').onclick = () => { h.block(p.uid, p.nick); closeSheet(); render(); say('차단했어요. 설정에서 풀 수 있어요'); }; if ($('#prpt')) $('#prpt').onclick = () => h.report(p, '게시판', render);
    if (!p.bot && !own && h.palBtn) { const q = h.palBtn(p.uid, p.nick || '개미'); if (q) $('#sheet .row')?.before(q); }
    $$('[data-cm]').forEach(b => b.onclick = () => { const c = p.com.find(x => x.id === b.dataset.cm); if (!c) return; const own_ = c.uid === (net.st.uid || 'me'); modal('댓글', '<p>"' + esc(c.text) + '"</p><div class="row">' + (own_ ? '<button id="cdel" class="sub">지우기</button>' : '<button id="cblk" class="sub">차단</button><button id="crpt" class="sub">신고</button>') + '<button id="cback" class="go">돌아가기</button></div>'); $('#cback').onclick = () => view(id); if (own_) $('#cdel').onclick = async () => { if (await send({ del: c.id, text: '(지운 글)' }, true, true)) view(id); }; else { $('#cblk').onclick = () => { h.block(c.uid, c.nick); view(id); render(); say('차단했어요. 설정에서 풀 수 있어요'); }; $('#crpt').onclick = () => h.report(c, '댓글', render); } });
  }
  /** 봇 소개. 성격과 최근에 쓴 글 */
  function prof(id) {
    const b = bot(id); if (!b) return; const back = openId && !$('#shade').hidden && $('#coms') ? openId : '', L = all(), P = L.filter(p => p.bot === id).slice(0, 3), n = L.reduce((a, p) => a + p.com.filter(c => c.bot === id).length, 0);
    const s = BG.SOUL[id], g = BG.botNow(id, Date.now()), fan = 'fan-' + id, idol = CREW.filter(q => BG.SOUL[q.id][2] === id).length, nm = q => '<button class="lk" data-bp="' + q + '">' + bot(q).n + '</button>'; watch(fan);
    modal('봇 소개', '<div class="prof"><span class="av">' + h.icon('bot:' + id) + '</span><div><b>' + b.n + '</b> <i class="bt">봇</i>' + mind(id) + '<small>' + esc(b.t) + '</small></div></div><p>' + esc(b.say || '') + '</p>'
      + '<div class="minds">' + (q => [q.a, q.b].map((m, i) => '<div style="--c:' + m[2] + '"><b>' + m[0] + '</b><small>' + (i ? '숨은 성향 · ' : '') + m[1] + '</small></div>').join(''))(BG.mindOf(id)) + '</div><div class="soul"><div><small>믿는 것</small><b>' + esc(s[3]) + '</b></div><div><small>꿈</small><b>' + esc(s[4]) + '</b></div><div><small>라이벌</small>' + nm(s[1]) + '</div><div><small>좋아하는 봇</small>' + nm(s[2]) + '</div></div>'
      + '<div class="play"><small>' + BG.PLAY[s[0]] + '</small>' + (g.st ? '<b>러시 ' + g.st + '단계 · 성 ' + g.w + '단계 · Lv.' + g.lv + '</b><small>오늘 물리친 악재 ' + g.kills.toLocaleString('ko-KR') + ' · 이번 주 승점 ' + g.pw + '</small>' : '') + '</div>'
      + '<div class="row"><button class="go lkb" data-fan="1" aria-pressed="' + liked(fan) + '">' + (liked(fan) ? '♥ 팬이에요' : '♡ 팬 되기') + ' ' + (likes(fan) + idol) + '</button>' + (g.w > 3 && h.duel ? '<button class="sub" id="pduel">친선 대결</button>' : '') + '</div>'
      + '<p class="tiny">요즘 글 ' + P.length + (P.length === 3 ? '개 이상' : '개') + ' · 댓글 ' + n + '개</p>' + P.map(p => '<button class="sub wide pl" data-pp="' + esc(p.id) + '">' + esc(p.text) + ' <small>' + ago(p.ts) + ' · 댓글 ' + p.com.length + '</small></button>').join('') + '<p class="tiny">사람이 아니라 게임이 움직이는 봇이에요. 이름과 사연은 지어낸 것이고, 기록은 봇의 성격대로 하루하루 자라요.</p>' + (back ? '<button class="go wide" id="pback">글로 돌아가기</button>' : ''));
    $$('[data-bp]').forEach(q => q.onclick = () => { h.play('tap'); prof(q.dataset.bp); }); $('[data-fan]').onclick = async () => { await like(fan); prof(id); }; if ($('#pduel')) $('#pduel').onclick = () => { closeSheet(); h.duel(id); };
    $$('[data-pp]').forEach(q => q.onclick = () => view(q.dataset.pp)); if (back) $('#pback').onclick = () => view(back);
  }
  /** 글·댓글·지움 표시 올리기. 규칙: text 1~120자, nick 12자 */
  async function send(o, quiet, force) {
    const text = cleanText(o.text, 120).replace(/\n/g, ' '), more = cleanText(o.more, 400), n = Date.now(); if (!text) { say(o.re ? '댓글을 적어 주세요' : '제목을 적어 주세요'); return false; } if (!force) { const w = h.stop(text + ' ' + more, o.re ? 'com' : 'post'); if (w) { say(w); return false; } } if (!force && n - last < (o.re ? 4000 : 20000)) { say('조금만 있다가 다시 올려 주세요'); return false; }
    const me = h.me(), row = { nick: me.nick, text, st: me.stage, ch: me.ch, ...(me.ttl ? { ttl: me.ttl } : {}), ...(more ? { more } : {}), ...(o.tag ? { tag: o.tag } : {}), ...(o.re ? { re: o.re } : {}), ...(o.del ? { del: o.del } : {}) }; last = n;
    if (net.st.status !== 'online') { local.push({ ...row, id: 'local' + n, uid: 'me', ts: n }); if (!quiet) say('연습 게시판이에요. 이 글은 나만 볼 수 있어요'); h.wrote(text + ' ' + more, o); render(); return true; }
    try { await net.boardSend(row); if (!quiet) say('올렸어요!'); h.wrote(text + ' ' + more, o); return true; } catch { last = 0; say('올리지 못했어요. 잠시 뒤 다시 해 주세요'); return false; }
  }
  function write() {
    if (!h.agreed()) { h.agree(write); return; }
    let t = tag !== '전체' && tag !== '인기' ? tag : '수다'; modal('글쓰기', '<div class="tagp" role="group" aria-label="말머리">' + TAGS.map(x => '<button type="button" data-wt="' + x + '" aria-pressed="' + (x === t) + '">' + x + '</button>').join('') + '</div><input id="wt" class="wide" maxlength="60" placeholder="제목" aria-label="제목" autocomplete="off"><textarea id="wb" maxlength="400" rows="6" placeholder="하고 싶은 이야기를 적어 보세요" aria-label="내용"></textarea><p class="tiny">' + (net.st.status === 'online' ? '모두에게 보여요. ' : '지금은 연습 게시판이라 나만 볼 수 있어요. ') + '개인정보, 링크, 투자 권유는 적지 말아 주세요.</p><button id="wok" class="go wide">올리기</button>');
    $$('[data-wt]').forEach(b => b.onclick = () => { t = b.dataset.wt; $$('[data-wt]').forEach(q => q.setAttribute('aria-pressed', String(q === b))); }); $('#wok').onclick = async () => { $('#wok').disabled = true; if (await send({ tag: t, text: $('#wt').value, more: $('#wb').value })) { closeSheet(); tag = '전체'; $('#blist').scrollTop = 0; render(); h.posted(); } else if ($('#wok')) $('#wok').disabled = false; };
  }
  /** 사람들의 글과 댓글을 받아 오기 시작한다(한 번만) */
  function ready() { loadTalk(); if (!opened && net.st.status === 'online') { opened = true; net.boardOpen(m => { rows.set(m.id, m); clearTimeout(show.t); show.t = setTimeout(() => { render(); if (openId && !$('#shade').hidden && $('#coms') && document.activeElement !== $('#cin')) view(openId); }, 150); }); } }
  function show(on) { $('#board').hidden = !on; if (on) { ready(); render(); } }
  $('#bwrite').onclick = write; setInterval(() => { if (document.hidden) return; if (!$('#board').hidden) loadTalk(); if (!$('#board').hidden && $('#shade').hidden) render(); }, 60000);
  return { show, ready, render, write, view, all, like, send, loadTalk, prof, loves: p => likes(p.id) + love(p), fresh: seen => { const me = net.st.uid || 'me'; let n = 0, id = ''; for (const p of all()) if (!p.bot && p.uid === me) { const k = p.com.filter(c => c.uid !== me && c.ts > seen).length; if (k) { n += k; id ||= p.id; } } return { n, id }; }, hot: n => h.env().bots === false ? [] : hotOf(all(), Date.now(), n), pick: t => { tag = SHOW.includes(t) ? t : '전체'; render(); }, count: () => rows.size };
}
