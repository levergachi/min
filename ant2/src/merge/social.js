// 프로필과 알림. 사람과 봇이 같은 화면을 쓴다(봇에는 늘 '봇' 표시). 규칙은 shared/social.js.
// 팔로우는 이 기기에 적고, 서버에는 게시판의 좋아요 자리(fol-번호)에 한 표로만 남긴다. 새 보안 규칙은 쓰지 않는다.
import * as SO from '../../shared/social.js?v=m2-31';
import * as BG from '../../shared/botgame.js?v=m2-31';
import { crew } from './crew.js?v=m2-31';

export function createSocial(h) {
  const { $, $$, esc, modal, closeSheet, say, play, net, settings, board } = h; settings.fol = SO.fixFol(settings.fol); if (!(settings.sborn > 0)) { settings.sborn = Date.now(); h.save(); }
  const fol = () => settings.fol, me = () => net.st.uid || h.uid() || 'me', topic = k => k.startsWith('bot:') ? 'fan-' + k.slice(4) : 'fol-' + k, on = () => net.st.status === 'online', num = n => Number(n || 0).toLocaleString('ko-KR'), nameOf = id => crew(id)?.n || id;
  const mind = id => { const q = BG.mindOf(id); return q ? '<i class="md" style="--c:' + q.a[2] + '">' + q.a[0] + '</i>' : ''; }, botTag = '<i class="bt">봇</i> ';
  let ranks = null, ranksAt = 0, back = null, cur = null, asked = {};
  async function look() { if (ranks && Date.now() - ranksAt < 12e4) return ranks; const o = { st: new Map(), w: new Map() }; if (on()) try { const [a, b] = await Promise.all([h.readRank('rs'), h.readRank('dl')]); for (const r of a) o.st.set(r.uid, r); for (const r of b) o.w.set(r.uid, r); } catch { /* 다음에 */ } ranks = o; ranksAt = Date.now(); return o; }
  const mine = () => board.all().filter(p => !p.bot && (p.uid === me() || p.uid === 'me')), talked = () => { const o = {}; for (const p of mine()) for (const c of p.com) if (c.bot && !(o[c.bot] < c.ts)) o[c.bot] = c.ts; return o; };
  const fans = () => h.botsOn() ? SO.botFans(me(), settings.sborn, fol(), Date.now(), talked()) : [], dares = () => h.botsOn() ? SO.dares(me(), h.castle(), fol(), Date.now()) : [];

  async function follow(k, n) {
    if (h.readonly()) return false; if (!k.startsWith('bot:') && !h.agreed()) { h.agree(() => follow(k, n).then(() => cur && open(cur, back))); return false; } const r = SO.toggle(fol(), k, n, Date.now()); if (r < 0) { say('팔로우는 ' + SO.FOL_MAX + '명까지예요'); return false; } h.save(); play(r ? 'ok' : 'tap'); say(r ? (k.startsWith('bot:') ? n + ' 팔로우!' : n + '님을 팔로우했어요') : '팔로우를 껐어요');
    if (board.liked(topic(k)) !== !!r) await board.like(topic(k)); board.render(); return true;
  }
  /** t = {bot:번호} 또는 {uid,nick,ch,st,ttl}. from 은 돌아갈 곳 */
  function open(t, from = null) { cur = t; back = from; if (t.bot) return botCard(t.bot); if (t.uid === me() || t.uid === 'me') return myCard(); return manCard(t); }
  const head = (face, name, sub, tags) => '<div class="sphd"><span class="av">' + face + '</span><div><b>' + name + '</b><div class="spt">' + tags + '</div><small>' + sub + '</small></div></div>', cnt = L => '<div class="spn">' + L.map(q => '<div><b' + (q[2] ? ' id="' + q[2] + '"' : '') + '>' + num(q[1]) + '</b><small>' + q[0] + '</small></div>').join('') + '</div>', stat = L => '<div class="sps">' + L.map(q => '<div>' + h.pic(q[2], 26) + '<span>' + q[0] + '</span><b' + (q[3] ? ' id="' + q[3] + '"' : '') + '>' + q[1] + '</b></div>').join('') + '</div>';
  const posts = P => '<h3>쓴 글</h3>' + (P.slice(0, 5).map(p => '<button type="button" class="spp" data-sp="' + esc(p.id) + '"><b>' + esc(p.text) + '</b><small>' + SO.when(p.ts, Date.now()) + ' · 댓글 ' + p.com.length + '</small></button>').join('') || '<p class="mid">아직 쓴 글이 없어요.</p>'), acts = L => '<div class="spa">' + L.filter(Boolean).map(q => '<button type="button" id="' + q[0] + '" class="' + (q[3] ? 'go' : 'sub') + '"' + (q[4] ? ' disabled' : '') + '>' + h.pic(q[2], 24) + '<span>' + q[1] + '</span></button>').join('') + '</div>', foot = () => (back ? '<button type="button" class="sub wide" id="spB">뒤로 가기</button>' : '');
  function wire(P) { $$('[data-sp]').forEach(b => b.onclick = () => { play('tap'); board.view(b.dataset.sp); }); $$('#sheet [data-bp]').forEach(b => b.onclick = () => { play('tap'); const c = cur, f = back; open({ bot: b.dataset.bp }, () => open(c, f)); }); if ($('#spB')) $('#spB').onclick = () => { play('tap'); const f = back; back = null; f(); }; }

  function botCard(id) {
    const b = crew(id); if (!b) return; const k = 'bot:' + id, s = BG.SOUL[id], g = BG.botNow(id, Date.now()), m = BG.mindOf(id), all = board.all(), P = all.filter(p => p.bot === id), C = all.reduce((a, p) => a + p.com.filter(c => c.bot === id).length, 0), F = !!fol()[k], fr = h.pals.friendsOf().includes(k), fan = fans().find(q => q.id === id), link = q => '<button type="button" class="lk" data-bp="' + q + '">' + nameOf(q) + '</button>'; board.watch(topic(k));
    modal('프로필', head(h.icon(k, 64), esc(b.n), esc(b.t), botTag + mind(id) + (fan ? '<i class="fm">나를 팔로우해요</i>' : '')) + '<p class="sayq">' + esc(b.say || '') + '</p>'
      + cnt([['글·댓글', P.length + C], ['팔로워', SO.botFollowers(id).length + board.likes(topic(k)), 'spF'], ['팔로잉', SO.botFollowing(id).length + (fan ? 1 : 0)]])
      + acts([['spFol', F ? '팔로잉' : fan ? '맞팔하기' : '팔로우', 'eye', !F], ['spFr', fr ? '친구예요' : '친구 추가', 'pal', 0], g.w > 3 && ['spDu', '친선 대결', 'atk', 0], ['spTk', '말 걸기', 'plaza', 0]]) + '<div id="spTalk" hidden></div>'
      + (g.st ? stat([['러시', g.st + '단계', 'rush'], ['성', g.w + '단계', 'den'], ['레벨', g.lv, 'cup']]) : '')
      + '<div class="minds">' + [m.a, m.b].map((q, i) => '<div style="--c:' + q[2] + '"><b>' + q[0] + '</b><small>' + (i ? '숨은 성향 · ' : '') + q[1] + '</small></div>').join('') + '</div><div class="soul"><div><small>믿는 것</small><b>' + esc(s[3]) + '</b></div><div><small>꿈</small><b>' + esc(s[4]) + '</b></div><div><small>라이벌</small>' + link(s[1]) + '</div><div><small>좋아하는 봇</small>' + link(s[2]) + '</div></div>'
      + posts(P) + '<p class="tiny">사람이 아니라 게임이 움직이는 봇이에요. 이름과 사연은 지어낸 것이고, 기록은 성격대로 하루하루 자라요.</p>' + foot()); wire();
    $('#spFol').onclick = async () => { if (await follow(k, b.n)) botCard(id); }; $('#spFr').onclick = () => { if (fr) { h.pals.view(k); return; } h.pals.befriend(id); botCard(id); }; if ($('#spDu')) $('#spDu').onclick = () => h.duelBot(id); $('#spTk').onclick = () => talk(id);
  }
  /** 봇에게 말 걸기: 물음을 고르면 성향대로 답한다 */
  function talk(id) {
    const el = $('#spTalk'), L = asked[id] = asked[id] || []; el.hidden = false; const paint = () => { el.innerHTML = '<div class="tkL">' + L.slice(-6).map(q => '<p class="' + (q[0] ? 'me' : 'yo') + '">' + esc(q[1]) + '</p>').join('') + '</div><div class="tkQ">' + SO.ASK.map(q => '<button type="button" data-ak="' + q[0] + '">' + q[1] + '</button>').join('') + '</div>'; el.querySelectorAll('[data-ak]').forEach(b => b.onclick = () => { const q = SO.ASK.find(x => x[0] === b.dataset.ak); play('tap'); L.push([1, q[1]]); L.push([0, SO.answer(id, q[0], Date.now(), nameOf, L.length >> 1)]); paint(); el.querySelector('.tkL').lastElementChild?.scrollIntoView?.({ block: 'nearest' }); }); }; if (!L.length) L.push([0, SO.voice(id, 0)]); paint(); el.scrollIntoView({ block: 'nearest' });
  }
  function manCard(t) {
    const u = t.uid, all = board.all(), P = all.filter(p => !p.bot && p.uid === u), C = all.flatMap(p => p.com.filter(c => c.uid === u)), last = [...P, ...C].sort((a, b) => b.ts - a.ts)[0], o = { ...last, ...t }, n = String(o.nick || '개미').slice(0, 12), F = !!fol()[u], pb = h.pals.button(u, n), here = h.here(u); board.watch(topic(u));
    modal('프로필', head(h.icon('ch:' + (o.ch || ''), 64), esc(n), here ? '지금 광장에 있어요' : last ? '마지막 글 ' + SO.when(last.ts, Date.now()) : '우리 광장의 개미', (o.ttl ? '<i class="tt">' + esc(String(o.ttl).slice(0, 12)) + '</i>' : '') + '<i class="fm" id="spMe" hidden>나를 팔로우해요</i>')
      + cnt([['글', P.length], ['댓글', C.length], ['팔로워', board.likes(topic(u)), 'spF']]) + acts([['spFol', F ? '팔로잉' : '팔로우', 'eye', !F], ['spDu', '친선 대결', 'atk', 0, 1], here && ['spHi', '인사하기', 'plaza', 0]]) + '<div id="spPal"></div>'
      + stat([['러시', o.st ? (o.st | 0) + '단계' : '…', 'rush', 'spSt'], ['성', '…', 'den', 'spW']]) + (t.quote ? '<p class="sayq">' + esc(t.quote) + '</p>' : '') + posts(P) + '<div class="row"><button type="button" id="spBk" class="sub">차단</button><button type="button" id="spRp" class="sub">신고</button></div>' + (t.hide ? '<button type="button" id="spHd" class="sub wide">방장: 이 글을 모두에게서 가리기</button>' : '') + foot()); wire(); if (pb) $('#spPal').append(pb);
    $('#spFol').onclick = async () => { if (await follow(u, n)) manCard(t); }; if ($('#spHi')) $('#spHi').onclick = () => { closeSheet(); h.hello(u, n); }; $('#spBk').onclick = () => { h.block(u, n); closeSheet(); board.render(); say('차단했어요. 설정에서 풀 수 있어요'); }; $('#spRp').onclick = () => h.report({ uid: u, nick: n, id: t.id || '', text: t.quote || '이름: ' + n }, t.src || '프로필', board.render); if ($('#spHd')) $('#spHd').onclick = async () => { await t.hide(); closeSheet(); };
    look().then(r => { if (cur !== t || !$('#spW')) return; const a = r.st.get(u), w = r.w.get(u); $('#spSt').textContent = Math.max(a?.pts || 0, o.st | 0) ? Math.max(a?.pts || 0, o.st | 0) + '단계' : '아직'; $('#spW').textContent = w ? w.pts + '단계' : '아직'; if (w && $('#spDu')) { $('#spDu').disabled = false; $('#spDu').onclick = () => h.duelMan(w); } });
  }
  function myCard() {
    const P = mine(), f = fans(), hf = board.likes(topic(me())), m = h.me(); board.watch(topic(me()));
    modal('내 프로필', head(h.icon('ch:' + (m.ch || ''), 64), esc(m.nick), '레벨 ' + m.lv, (m.ttl ? '<i class="tt">' + esc(m.ttl) + '</i>' : '') + '<i class="fm">나</i>') + cnt([['글', P.length], ['팔로워', f.length + hf], ['팔로잉', Object.keys(fol()).length]]) + stat([['러시', m.stage + '단계', 'rush'], ['성', h.castle() + '단계', 'den'], ['레벨', m.lv, 'cup']])
      + '<h3>내가 팔로우한 사람</h3>' + (Object.entries(fol()).sort((a, b) => b[1].ts - a[1].ts).slice(0, 30).map(([k, q]) => '<button type="button" class="spr" data-fo="' + esc(k) + '"><span class="av">' + h.icon(k.startsWith('bot:') ? k : 'ch:', 36) + '</span><b>' + (k.startsWith('bot:') ? botTag : '') + esc(k.startsWith('bot:') ? nameOf(k.slice(4)) : q.n) + '</b><i>›</i></button>').join('') || '<p class="mid">글이나 댓글에서 이름을 눌러 팔로우해 보세요.</p>')
      + (f.length ? '<h3>나를 팔로우한 봇</h3><div class="spf">' + f.slice(0, 24).map(q => '<button type="button" data-fo="bot:' + q.id + '" aria-label="봇 ' + nameOf(q.id) + '">' + h.icon('bot:' + q.id, 44) + '</button>').join('') + '</div>' : '') + posts(P) + foot()); wire();
    $$('#sheet [data-fo]').forEach(b => b.onclick = () => { play('tap'); const k = b.dataset.fo; open(k.startsWith('bot:') ? { bot: k.slice(4) } : { uid: k, nick: fol()[k]?.n }, () => open({ uid: 'me' })); });
  }

  // ── 알림
  const known = u => { for (const p of board.all()) { if (p.uid === u && p.nick) return p.nick; for (const c of p.com) if (c.uid === u && c.nick) return c.nick; } return ranks?.st.get(u)?.nick || ranks?.w.get(u)?.nick || fol()[u]?.n || '개미'; };
  function items() {
    const now = Date.now(), L = [], F = fol(); for (const q of fans()) L.push({ ts: q.ts, bot: q.id, t: q.back ? '맞팔했어요' : '나를 팔로우해요', q: SO.voice(q.id, 2), a: F['bot:' + q.id] ? null : ['맞팔', () => follow('bot:' + q.id, nameOf(q.id)).then(paint)] });
    for (const q of dares()) L.push({ ts: q.ts, bot: q.id, t: '도전장을 보냈어요 · 성 ' + q.w + '단계', q: SO.voice(q.id, 1), a: ['붙어 보기', () => h.duelBot(q.id)] });
    for (const p of mine()) for (const c of p.com) if (c.uid !== me() && c.uid !== 'me') L.push({ ts: c.ts, bot: c.bot, uid: c.uid, nick: c.nick, ch: c.ch, t: '내 글에 댓글을 달았어요', q: c.text, a: ['보기', () => board.view(p.id)] });
    for (const r of h.raids()) L.push({ ts: r.ts, bot: r.bot ? String(r.uid).replace('bot:', '') : '', uid: r.uid, nick: r.nick, t: r.win ? '내 성에 도전했다가 막혔어요' : '내 성을 뚫었어요', a: ['성 대결', () => h.pvp()] });
    for (const u of board.voters(topic(me()))) if (u !== me()) L.push({ ts: seenAt(u), uid: u, nick: known(u), t: '나를 팔로우해요', a: F[u] ? null : ['맞팔', () => follow(u, known(u)).then(paint)] });
    return L.filter(q => q.ts <= Date.now() && (q.bot ? crew(q.bot) : !settings.blocked.includes(q.uid))).sort((a, b) => b.ts - a.ts).slice(0, 60);
  }
  /** 사람이 팔로우한 때는 서버에 없으므로 처음 본 때를 적어 둔다 */
  function seenAt(u) { const o = settings.folAt = settings.folAt && typeof settings.folAt === 'object' ? settings.folAt : {}; if (!o[u]) { o[u] = Date.now(); h.save(); } return o[u]; }
  const fresh = () => items().filter(q => q.ts > (settings.alAt || 0)).length;
  function paint() {
    const el = $('#alarm'); if (!el || el.hidden) return; board.watch(topic(me())); const L = items(), seen = paint.seen || 0, rq = h.pals.reqs();
    el.innerHTML = '<button type="button" class="almy" id="alMe"><span class="av">' + h.icon('ch:' + (h.me().ch || ''), 44) + '</span><span><b>' + esc(h.me().nick) + '</b><small>팔로워 ' + num(fans().length + board.likes(topic(me()))) + ' · 팔로잉 ' + num(Object.keys(fol()).length) + '</small></span><i>내 프로필 ›</i></button>' + (rq ? '<button type="button" class="almy" id="alRq"><span><b>친구 요청 ' + rq + '개</b><small>눌러서 답해 주세요</small></span><i>보기 ›</i></button>' : '')
      + (L.map((q, i) => '<div class="alr' + (q.ts > seen ? ' al1' : '') + '"><button type="button" class="av" data-al="' + i + '" aria-label="프로필 보기">' + h.icon(q.bot ? 'bot:' + q.bot : 'ch:' + (q.ch || ''), 42) + '</button><div><p>' + (q.bot ? botTag : '') + '<b>' + esc(q.bot ? nameOf(q.bot) : q.nick || '개미') + '</b> ' + q.t + '</p>' + (q.q ? '<p class="alq">' + esc(q.q) + '</p>' : '') + '<small>' + SO.when(q.ts, Date.now()) + '</small></div>' + (q.a ? '<button type="button" class="sub" data-ac="' + i + '">' + q.a[0] + '</button>' : '') + '</div>').join('') || '<p class="mid">아직 소식이 없어요. 글을 쓰거나 누군가를 팔로우해 보세요.</p>');
    $('#alMe').onclick = () => { play('tap'); open({ uid: 'me' }); }; if ($('#alRq')) $('#alRq').onclick = () => h.pals.open(); el.querySelectorAll('[data-al]').forEach(b => b.onclick = () => { const q = L[+b.dataset.al]; play('tap'); open(q.bot ? { bot: q.bot } : { uid: q.uid, nick: q.nick, ch: q.ch }); }); el.querySelectorAll('[data-ac]').forEach(b => b.onclick = () => L[+b.dataset.ac].a[1]());
  }
  function show(v) { const el = $('#alarm'); if (el.hidden === !v) return; el.hidden = !v; if (v) { paint.seen = settings.alAt || 0; settings.alAt = Date.now(); h.save(); look().then(paint); paint(); el.scrollTop = 0; h.dot(0); } }
  setInterval(() => { if (document.hidden) return; if ($('#alarm').hidden) h.dot(fresh()); else if ($('#shade').hidden) paint(); }, 45000);
  /** 팔로우 표가 도착하면 바로 고쳐 그린다 */
  const voted = id => { if (!/^f(ol|an)-/.test(id)) return; if (id === topic(me())) { if ($('#alarm').hidden) h.dot(fresh()); else if ($('#shade').hidden) paint(); } if (cur && $('#spF') && !$('#shade').hidden && id === topic(cur.bot ? 'bot:' + cur.bot : cur.uid)) $('#spF').textContent = num((cur.bot ? SO.botFollowers(cur.bot).length : 0) + board.likes(id)); };
  return { voted, open, show, follow, fresh, items, isFol: k => !!fol()[k], keys: () => new Set(Object.keys(fol())), paint };
}
