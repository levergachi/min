// 광장 게시판: 글·댓글·좋아요. 기존 보안 규칙 안에서 rooms/ac2-board-01 의 chat(글·댓글)과 votes(좋아요, 한 사람 한 번)만 쓴다.
// 봇 글은 서버에 쓰지 않는다. 날짜를 씨앗으로 기기마다 똑같이 만들어 보여 주고, 언제나 '봇' 이라고 표시한다.
import * as GD from './guard.js?v=m2-10';
import { BOTS, botPosts, botTalk, botReplies, botLikes } from './botlife.js?v=m2-10';
export { BOTS, botPosts, botTalk, botReplies };
export const TAGS = ['수다', '종목 얘기', '공략', '질문', '자랑'];
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } return k >>> 0; };
/** 글 번호 → 좋아요 칸 이름(소문자·숫자만) */
export const topicOf = id => 'p' + h32(id).toString(36) + '-' + h32(id, 5381).toString(36);
export const cleanText = (s, n) => String(s || '').replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, n);
export const badText = s => !!GD.check(s);

export function createBoard(h) {
  const { $, $$, esc, modal, closeSheet, say, net, blocked } = h; const rows = new Map(), votes = new Map(), subs = new Set(); let mine = [], tag = '전체', opened = false, last = 0, local = [], openId = '';
  const bot = id => BOTS.find(b => b.id === id), ago = ts => { const s = Math.max(0, Date.now() - ts) / 1000; return s < 60 ? '방금' : s < 3600 ? Math.floor(s / 60) + '분 전' : s < 86400 ? Math.floor(s / 3600) + '시간 전' : Math.floor(s / 86400) + '일 전'; };
  function all() {
    const now = Date.now(), gone = new Set(), V = [...rows.values(), ...local]; for (const m of V) if (m.del) { const o = rows.get(m.del) || local.find(q => q.id === m.del); if (o && o.uid === m.uid) gone.add(m.del); }
    const off = m => gone.has(m.id) || blocked().includes(m.uid) || h.hidden(m.id), P = V.filter(m => !m.re && !m.del && !off(m)), C = V.filter(m => m.re && !off(m)), ev = h.env(), on = ev.bots !== false, used = new Map(), real = [...rows.values()].filter(m => !m.re && !m.del && now - m.ts < 864e5).length, B = on ? botPosts(now, { real }) : [], rep = new Map(); if (on) for (const p of P.slice().sort((x, y) => x.ts - y.ts || (x.id < y.id ? -1 : 1))) rep.set(p.id, botReplies(p.id, p.text + ' ' + (p.more || ''), p.ts, now, used)); const out = [...P.map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...(rep.get(p.id) || [])] })), ...B.map(p => ({ ...p, com: [...C.filter(c => c.re === p.id), ...botTalk(p, now)] }))];
    for (const p of out) p.com.sort((a, b) => a.ts - b.ts); return out.sort((a, b) => b.ts - a.ts);
  }
  const likes = id => { const v = votes.get(id); return v ? Object.values(v).filter(x => x === 'up').length : 0; }, liked = id => { const v = votes.get(id); return !!(v && v[net.st.uid || 'me'] === 'up'); };
  function watch(id) { if (subs.has(id) || net.st.status !== 'online') return; subs.add(id); net.watchVotes(topicOf(id), v => { votes.set(id, v || {}); paintLike(id); }); }
  function paintLike(id) { for (const b of $$('[data-lk]')) if (b.dataset.lk === id) { const n = likes(id), on = liked(id); b.setAttribute('aria-pressed', String(on)); b.innerHTML = (on ? '♥' : '♡') + ' <b>' + (n || '좋아요') + '</b>'; } }
  const face = m => m.bot ? h.icon('bot:' + m.bot) : h.icon('ch:' + (m.ch || '')), who = m => m.bot ? '<i class="bt">봇</i><b>' + bot(m.bot).n + '</b>' : '<b>' + esc(m.nick || '개미') + '</b>' + (m.ttl ? '<i class="tt">' + esc(String(m.ttl).slice(0, 12)) + '</i>' : '');
  function card(p, full) { return '<article class="post" data-p="' + esc(p.id) + '"><div class="ph"><span class="av">' + face(p) + '</span><div>' + who(p) + '<small>' + (p.bot ? bot(p.bot).t + ' · ' : p.st ? '스테이지 ' + (p.st | 0) + ' · ' : '') + ago(p.ts) + '</small></div><i class="tg t' + Math.max(0, TAGS.indexOf(p.tag)) + '">' + esc(TAGS.includes(p.tag) ? p.tag : '수다') + '</i></div><h4>' + esc(p.text) + '</h4>' + (p.more ? '<p class="' + (full ? '' : 'cut') + '">' + esc(p.more) + '</p>' : '') + '<div class="pf"><button data-lk="' + esc(p.id) + '" class="lkb"></button><button data-op="' + esc(p.id) + '" class="cmb">댓글 <b>' + p.com.length + '</b></button>' + (h.env().bots === false ? '' : (n => n ? '<small class="blk">봇 좋아요 ' + n + '</small>' : '')(botLikes(p.id, p.ts, Date.now()))) + (p.wait ? '<small>올리는 중</small>' : '') + '</div></article>'; }
  function render() {
    const el = $('#board'); if (!el || el.hidden) return; const L = all(), S = tag === '전체' ? L : tag === '인기' ? L.slice().sort((a, b) => likes(b.id) * 3 + b.com.length - likes(a.id) * 3 - a.com.length) : L.filter(p => p.tag === tag), y = $('#blist').scrollTop; $('#btags').innerHTML = ['전체', '인기', ...TAGS].map(t => '<button data-t="' + t + '" aria-pressed="' + (t === tag) + '">' + t + '</button>').join('');
    $('#blist').innerHTML = (S.slice(0, 40).map(p => card(p)).join('') || '<p class="mid">아직 글이 없어요. 첫 글을 남겨 보세요.</p>') + '<p class="tiny">' + (net.st.status === 'online' ? '' : '지금은 연습 게시판이에요. 실제 사람은 0명이에요. ') + '이름 앞에 봇이 붙은 글은 게임이 만든 이야기예요. 투자 권유가 아니에요.</p>'; $('#blist').scrollTop = y; for (const p of S.slice(0, 40)) { watch(p.id); paintLike(p.id); }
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
    watch(p.id); paintLike(p.id); bindCards('#sheet'); $('#sheet .cmb').onclick = () => $('#cin').focus(); $('#cform').onsubmit = async e => { e.preventDefault(); const t = $('#cin').value; if (!h.agreed()) { h.agree(() => { view(id); if ($('#cin')) $('#cin').value = t; }); return; } if (await send({ re: p.id, text: t }, true)) { if (openId === id) view(id); render(); } };
    if ($('#pdel')) { let arm = 0; $('#pdel').onclick = async () => { if (!arm) { arm = 1; $('#pdel').textContent = '한 번 더 누르면 지워져요'; return; } if (await send({ del: p.id, text: '(지운 글)' }, true, true)) { closeSheet(); say('글을 숨겼어요'); render(); } }; }
    if ($('#pblk2')) $('#pblk2').onclick = () => { h.block(p.uid, p.nick); closeSheet(); render(); say('차단했어요. 설정에서 풀 수 있어요'); }; if ($('#prpt')) $('#prpt').onclick = () => h.report(p, '게시판', render);
    if (!p.bot && !own && h.palBtn) { const q = h.palBtn(p.uid, p.nick || '개미'); if (q) $('#sheet .row')?.before(q); }
    $$('[data-cm]').forEach(b => b.onclick = () => { const c = p.com.find(x => x.id === b.dataset.cm); if (!c) return; const own_ = c.uid === (net.st.uid || 'me'); modal('댓글', '<p>"' + esc(c.text) + '"</p><div class="row">' + (own_ ? '<button id="cdel" class="sub">지우기</button>' : '<button id="cblk" class="sub">차단</button><button id="crpt" class="sub">신고</button>') + '<button id="cback" class="go">돌아가기</button></div>'); $('#cback').onclick = () => view(id); if (own_) $('#cdel').onclick = async () => { if (await send({ del: c.id, text: '(지운 글)' }, true, true)) view(id); }; else { $('#cblk').onclick = () => { h.block(c.uid, c.nick); view(id); render(); say('차단했어요. 설정에서 풀 수 있어요'); }; $('#crpt').onclick = () => h.report(c, '댓글', render); } });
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
  function show(on) { $('#board').hidden = !on; if (on) { if (!opened && net.st.status === 'online') { opened = true; net.boardOpen(m => { rows.set(m.id, m); clearTimeout(show.t); show.t = setTimeout(() => { render(); if (openId && !$('#shade').hidden && $('#coms') && document.activeElement !== $('#cin')) view(openId); }, 150); }); } render(); } }
  $('#bwrite').onclick = write; setInterval(() => { if (!$('#board').hidden && $('#shade').hidden && !document.hidden) render(); }, 60000);
  return { show, render, write, view, all, like, send, count: () => rows.size };
}
