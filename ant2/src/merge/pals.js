// 친구: 코드·게시판·광장에서 친구를 맺고, 하루 한 번 응원하고, 도움 개미를 부르고, 한 주 동안 함께 파도를 막는다.
// 규칙은 shared/pals.js. 서버에는 이름·단계·성 파도·대표 개미만 올리고, 친구를 쓰기로 한 사람만 올린다.
import * as P from '../../shared/pals.js?v=m2-28';
import { BOTS, fill } from './botlife.js?v=m2-28';
export const FIRST = ['bee', 'guide', 'divi'], EVERY = 10 * 6e4;

export function createPals(h) {
  const { $, $$, esc, modal, closeSheet, say, play, net } = h; let p = null, req = {}, busy = false, syncAt = 0, putKey = '', putAt = 0, open = '', tried = false;
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'css/pals.css?v=m2-28'; document.head.appendChild(css);
  const on = () => net.st.status === 'online', botOf = id => BOTS.find(b => b.id === id), num = n => Number(n).toLocaleString('ko-KR'), save = () => h.save(p);
  const isNew = !h.load(); p = P.ensure(h.load(), h.blocked()); if (isNew) for (const id of FIRST) P.add(p, { u: 'bot:' + id, n: botOf(id).n, bot: 1 }, Date.now());
  /** 일주일 가운데 얼마나 지났나(한국 시각 월요일 0시부터) */
  const frac = now => { const t = now + 9 * 36e5, d = (new Date(t).getUTCDay() + 6) % 7; return (d + (t % 864e5) / 864e5) / 7; };
  const wk = () => h.week(), tog = () => P.together(p, wk(), h.wins(), frac(Date.now()), h.blocked());
  function fresh() { p = P.ensure(p, h.blocked()); const m = h.me(); for (const q of p.list) if (q.bot) Object.assign(q, P.botSnap(q.u, m.st, m.w, h.today(), h.leads)); }
  const pay = (n, why) => { if (!(n > 0) || h.readonly()) return 0; h.sugar(n, why); return n; };

  /** 저절로 다시 그릴 때는 코드를 적는 중이면 건드리지 않고, 보던 자리도 지킨다 */
  const repaint = () => { const i = $('#palI'); if (open !== 'list' || !$('#palL') || $('#shade').hidden || (i && (i.value || document.activeElement === i))) return; list.y = $('#sheet').scrollTop; list(); };

  // ── 서버와 맞추기
  async function publish(force) {
    if (!on() || h.readonly() || (!p.code && !p.list.some(q => !q.bot))) return; const m = h.me(), row = P.packRow(m.nick, { ...m, wk: wk(), wn: P.week(p, wk(), h.wins()) }), k = JSON.stringify(row); if (!force && (k === putKey || Date.now() - putAt < 12e4)) return;
    putKey = k; putAt = Date.now(); try { await net.palPut(row); } catch { putKey = ''; }
  }
  /** 도착한 응원은 쌓아 두었다가 친구 창에서 한 번에 받는다(놀이 중에 끼어들지 않게) */
  let came = { d: '', from: [] }; const arrive = u => { if (!came.from.includes(u) && !(p.got.d === came.d && p.got.from.includes(u))) came.from.push(u); }, here = () => came.d === h.today() ? came.from.filter(u => p.list.some(q => q.u === u)) : [], worth = L => Math.min(L.length, Math.max(0, P.CHEER_CAP - (p.got.d === h.today() ? p.got.from.length : 0))) * P.CHEER_SUGAR;
  function collect() { if (h.readonly()) return 0; let n = 0; for (const u of here()) n += Math.max(0, P.gotCheer(p, u, came.d)); came.from = []; pay(n, 'cheer'); save(); return n; }
  /** 친구들의 새 모습과 오늘 받은 응원 */
  async function sync(force) {
    fresh(); const day = h.today(); if (came.d !== day) came = { d: day, from: [] };
    for (const q of p.list) if (q.bot && h.botsOn() && P.botCheers(q.u, day)) arrive(q.u);
    if (on() && !busy && (force || Date.now() - syncAt > EVERY)) {
      busy = true; syncAt = Date.now(); const L = p.list.filter(q => !q.bot);
      await Promise.all(L.map(async q => { try { const [r, f] = await Promise.all([net.palGet(q.u), net.frGet(q.u)]); if (r) { const o = P.openRow(r); Object.assign(q, P.snapOf(o), { n: o.n, seen: o.ts }); } q.ok = f ? 1 : 0; if (f && f.c === day) arrive(q.u); } catch { /* 다음에 다시 */ } }));
      for (const u of Object.keys(p.out)) try { if (await net.frGet(u)) { P.add(p, { u, n: p.out[u], ok: 1 }, Date.now(), h.blocked()); say(p.list.at(-1)?.n + '님과 친구가 됐어요'); } } catch { /* 다음에 */ }
      busy = false;
    }
    save(); publish(); dot(); repaint();
  }
  function onReq(v) { req = {}; for (const [u, q] of Object.entries(v || {})) { const f = p.list.find(x => x.u === u); if (h.blocked().includes(u) || f || p.out[u]) { net.reqDrop(u).catch(() => {}); if (p.out[u] && !h.blocked().includes(u)) { P.add(p, { u, n: p.out[u], ok: 1 }, Date.now()); save(); say(q.n + '님과 친구가 됐어요'); } else if (f) f.ok = 1; continue; } req[u] = String(q?.n || '개미').slice(0, 12); } dot(); repaint(); }
  function start() { if (!tried && on()) { tried = true; net.watchReq(onReq); } sync(true); }
  const dot = () => { const n = Object.keys(req).length, t = tog(); h.dot(n || (t.can ? 1 : 0) || here().length, p.list.length); };

  // ── 하는 일
  async function ask(u, n) {
    if (h.readonly()) return; if (u === net.st.uid) { say('내 코드예요. 친구에게 알려 주세요'); return; } const bad = h.blocked().includes(u) ? '차단한 사람이에요. 설정에서 먼저 풀어 주세요' : p.list.some(q => q.u === u) ? '이미 친구예요' : p.out[u] ? '이미 요청을 보냈어요. 기다려 볼까요?' : p.list.length >= P.MAX_PALS ? '친구는 ' + P.MAX_PALS + '명까지예요' : ''; if (bad) { say(bad); return; }
    if (!on()) { say('연습 광장에서는 봇 친구만 사귈 수 있어요'); return; } if (!h.agreed()) { h.agree(async () => { const back = open === 'list'; if (await ask(u, n) && back) list(); }); return; }
    try { await net.frSet(u, { n: String(n || '개미').slice(0, 12) || '개미' }); if (await net.frGet(u)) { P.add(p, { u, n, ok: 1 }, Date.now(), h.blocked()); say(n + '님과 친구가 됐어요'); play('ok'); } else { await net.reqSend(u, h.me().nick); p.out[u] = String(n || '개미').slice(0, 12); say(n + '님에게 친구 요청을 보냈어요'); play('ok'); } p.code = 1; save(); publish(true); return true; } catch { say('요청을 보내지 못했어요. 잠시 뒤 다시 해 주세요'); }
  }
  async function accept(u) { const n = req[u]; if (!n || h.readonly()) return; const e = P.add(p, { u, n, ok: 1 }, Date.now(), h.blocked()); if (e) { say(e); return; } delete req[u]; save(); try { await net.frSet(u, { n }); await net.reqDrop(u); } catch { /* 다음 맞추기에서 */ } say(n + '님과 친구가 됐어요'); play('ok'); publish(true); list(); sync(true); }
  function deny(u) { delete req[u]; net.reqDrop(u).catch(() => {}); dot(); list(); }
  function remove(u) { P.drop(p, u); save(); if (on() && !u.startsWith('bot:')) { net.frSet(u, null).catch(() => {}); net.reqBack(u).catch(() => {}); } dot(); }
  function cheer(u) {
    const q = p.list.find(x => x.u === u), day = h.today(); if (!q || h.readonly()) return; if (!q.bot && !q.ok) { say('아직 요청을 기다리는 중이에요'); return; } const g = P.cheer(p, u, day); if (g < 0) { say('오늘은 이미 응원했어요. 내일 또 만나요'); return; }
    pay(g, 'cheer'); save(); play('coin'); say(q.n + (q.bot ? '에게' : '님에게') + ' 응원을 보냈어요' + (g ? ' · 각설탕 +' + g : '')); if (!q.bot && on()) net.frSet(u, { n: q.n, c: day }).catch(() => {}); if (open === 'list') list(); else view(u);
  }
  const guard = () => P.guard(p, id => { const a = h.art(id); return a ? P.ROLE[a.pr] || 'gun' : ''; }, h.top(), h.blocked());
  function pick(u) { if (h.readonly()) return; p.pick = p.pick === u ? '' : u; save(); play('ok'); const g = guard(); say(g ? '오늘의 도움 개미: ' + h.label(g.id) : '도움 개미를 돌려보냈어요'); h.guardChanged?.(g); }

  // ── 화면
  const face = q => q.bot ? h.icon('bot:' + q.u.slice(4)) : h.icon('ch:' + (q.lead || '')), nm = q => (q.bot ? '<i class="bt">봇</i>' : '') + '<b>' + esc(q.n) + '</b>', DUTY = { cut: '성벽 앞을 베어요', boom: '뭉친 적을 터뜨려요', zap: '번개를 이어요', coin: '부품을 더 벌어요', heal: '성벽을 고쳐요', ice: '적을 얼려요', spear: '줄지은 적을 꿰뚫어요', gun: '쉬지 않고 쏴요' };
  const info = q => q.bot || q.ok ? q.st ? '스테이지 ' + num(q.st) + (q.w ? ' · 성 대전 ' + num(q.w) + '단계' : '') : '아직 소식이 없어요' : '답을 기다리는 중';
  function list() {
    open = 'list'; fresh(); const day = h.today(), t = tog(), g = guard(), gp = p.list.find(q => q.u === p.pick), R = Object.entries(req), C = here(), y = $('#sheet .palS')?.scrollTop || 0, goal = t.next || P.GOALS.at(-1), full = !t.next, bots = BOTS.filter(b => !p.list.some(q => q.u === 'bot:' + b.id));
    const L = p.list.slice().sort((a, b) => P.cheered(p, a.u, day) - P.cheered(p, b.u, day) || a.bot - b.bot || b.st - a.st);
    modal('친구', '<div class="palS" id="palL">'
      + (R.length ? '<h3>받은 친구 요청</h3>' + R.map(([u, n]) => '<div class="palr"><div class="pn"><b>' + esc(n) + '</b></div><button class="sub" data-pn="' + esc(u) + '">다음에</button><button class="go" data-py="' + esc(u) + '">좋아요</button></div>').join('') : '')
      + (C.length ? '<section class="palg"><div><b>응원이 도착했어요</b><small>' + C.slice(0, 3).map(u => { const q = p.list.find(x => x.u === u); return (q.bot ? '봇 ' : '') + esc(q.n); }).join(', ') + (C.length > 3 ? ' 외 ' + (C.length - 3) + '명' : '') + '</small></div><button class="go" id="palT">' + (worth(C) ? '각설탕 ' + worth(C) : '고마워요') + '</button></section>' : '')
      + '<section class="palw"><div class="pwh"><b>이번 주 함께 이기기</b><span>승리 ' + num(t.sum) + ' / ' + num(goal[0]) + '</span></div><div class="pbar" role="progressbar" aria-valuemin="0" aria-valuemax="' + goal[0] + '" aria-valuenow="' + Math.min(goal[0], t.sum) + '"><i style="width:' + Math.min(100, t.sum / goal[0] * 100) + '%"></i></div><p>' + (full ? '이번 주 목표를 모두 채웠어요. 월요일에 새로 시작해요.' : t.sum >= goal[0] && t.own < P.WEEK_MIN ? '나도 성 대전을 ' + P.WEEK_MIN + '번 이기면 받을 수 있어요. 지금 ' + t.own + '개예요.' : '나 ' + num(t.own) + '개 · 친구 ' + num(t.pal) + '개 · 봇 ' + num(t.bot) + '개') + '</p>' + (full ? '' : '<button class="go wide" id="palC" ' + (t.can ? '' : 'disabled') + '>각설탕 ' + goal[1] + '개 ' + (t.can ? '받기' : '목표') + '</button>') + '</section>'
      + '<section class="palg">' + (g ? '<span class="av">' + h.icon('ant:' + g.id) + '</span><div><b>도움 개미: ' + esc(h.label(g.id)) + '</b><small>' + (g.bot ? '봇 ' : '') + esc(g.nick) + (g.bot ? '' : '님') + '의 개미 · ' + DUTY[g.role] + '</small></div><button class="sub" id="palG">바꾸기</button>' : '<div><b>도움 개미</b><small>' + (gp ? '친구의 대표 개미가 아직 없어요' : '친구를 눌러 대표 개미를 부르면 내 성을 도와줘요') + '</small></div>') + '</section>'
      + '<div class="palh"><h3>내 친구 ' + p.list.length + '/' + P.MAX_PALS + '</h3><small>오늘 응원 선물 ' + (P.CHEER_CAP - P.cheerLeft(p, day)) + '/' + P.CHEER_CAP + '</small></div>'
      + (L.map(q => { const did = P.cheered(p, q.u, day); return '<div class="palr"><button class="pv" data-pv="' + esc(q.u) + '" aria-label="' + esc(q.n) + ' 자세히"><span class="av">' + face(q) + '</span><span class="pn">' + nm(q) + '<small>' + info(q) + '</small></span></button><button class="' + (did ? 'sub' : 'go') + '" data-pc="' + esc(q.u) + '" ' + (did || (!q.bot && !q.ok) ? 'disabled' : '') + '>' + (did ? '응원함' : '응원') + '</button></div>'; }).join('') || '<p class="mid">아직 친구가 없어요. 아래에서 불러 볼까요?</p>')
      + Object.entries(p.out).map(([u, n]) => '<div class="palr"><div class="pn"><b>' + esc(n) + '</b><small>답을 기다리는 중</small></div><button class="sub" data-px="' + esc(u) + '">요청 취소</button></div>').join('')
      + '<h3>친구 부르기</h3>' + (on() ? '<form id="palF" class="palf"><input id="palI" maxlength="9" placeholder="친구 코드 8글자" aria-label="친구 코드" autocomplete="off" autocapitalize="characters" enterkeyhint="done"><button class="go">찾기</button></form><button class="sub wide" id="palM">' + (p.code ? '내 코드 ' + P.showCode(P.codeOf(net.st.uid)) + ' 복사하기' : '내 친구 코드 만들기') + '</button><p class="tiny">코드를 만들거나 친구를 맺으면 이름, 스테이지, 성 대전 단계, 대표 개미가 친구에게 보여요. 다른 정보는 올리지 않아요.</p>' + (p.code && !p.list.some(q => !q.bot) ? '<button class="sub wide" id="palO">코드 끄기</button>' : '') : '<p class="mid">지금은 연습 광장이라 봇 친구만 사귈 수 있어요.</p>')
      + (bots.length ? '<details class="palb"' + (p.list.length < 2 ? ' open' : '') + '><summary>봇 친구 사귀기</summary><p class="tiny">봇은 게임이 움직이는 친구예요. 혼자서도 응원과 도움 개미를 써 볼 수 있어요.</p>' + bots.map(b => '<div class="palr"><span class="av">' + h.icon('bot:' + b.id) + '</span><div class="pn"><i class="bt">봇</i><b>' + b.n + '</b><small>' + b.t + '</small></div><button class="sub" data-pb="' + b.id + '">친구 맺기</button></div>').join('') + '</details>' : '') + '</div>');
    $('#sheet').scrollTop = list.y || 0; if (y) $('#sheet .palS').scrollTop = y;
    const by = (a, f) => $$('#sheet [data-' + a + ']').forEach(b => { b.onclick = () => { list.y = $('#sheet').scrollTop; f(b.dataset[a]); }; });
    by('py', accept); by('pn', deny); by('pc', cheer); by('pv', view); by('px', u => { remove(u); list(); }); by('pb', id => { const e = P.add(p, { u: 'bot:' + id, n: botOf(id).n, bot: 1 }, Date.now()); if (e) { say(e); return; } save(); play('ok'); say('봇 ' + fill('{v:과}', () => botOf(id).n) + ' 친구가 됐어요'); list(); });
    if ($('#palT')) $('#palT').onclick = () => { const n = collect(); play('coin'); say('응원 고마워요!' + (n ? ' 각설탕 +' + n : '')); dot(); list(); };
    if ($('#palC')) $('#palC').onclick = () => { if (h.readonly()) return; const n = P.claim(p, tog()); if (!n) return; pay(n, 'together'); save(); play('jack'); say('함께 막은 선물! 각설탕 +' + n); dot(); list(); }; if ($('#palG')) $('#palG').onclick = () => view(p.pick);
    if ($('#palF')) $('#palF').onsubmit = async e => { e.preventDefault(); const c = P.cleanCode($('#palI').value); if (c.length < 8) { say('코드는 영어와 숫자 8글자예요'); return; } try { const r = await net.palFind(c); if (!r) { say('그 코드를 찾지 못했어요. 친구가 코드를 만들었는지 확인해 주세요'); return; } if (await ask(r.uid, P.openRow(r.r).n) && open === 'list') list(); } catch { say('찾지 못했어요. 잠시 뒤 다시 해 주세요'); } };
    if ($('#palM')) $('#palM').onclick = async () => { if (h.readonly()) return; if (!p.code) { p.code = 1; save(); await publish(true); list(); say('코드를 만들었어요. 친구에게 알려 주세요'); } else h.copy(P.showCode(P.codeOf(net.st.uid)), '친구 코드를 복사했어요'); }; if ($('#palO')) $('#palO').onclick = () => { p.code = 0; putKey = ''; save(); net.palOff().catch(() => {}); list(); say('코드를 껐어요. 이제 찾을 수 없어요'); };
  }
  function view(u) {
    const q = p.list.find(x => x.u === u); if (!q) { list(); return; } open = 'view'; const day = h.today(), did = P.cheered(p, u, day), helper = p.pick === u, known = q.lead && h.art(q.lead), ready = q.bot || q.ok;
    modal(q.n, '<div class="palv"><span class="av">' + face(q) + '</span><div>' + nm(q) + '<small>' + (q.bot ? esc(botOf(u.slice(4))?.t || '게임 친구') : q.lv ? '레벨 ' + q.lv : '이웃') + '</small></div></div>' + (ready ? '<div class="box"><div class="pair"><span>러시 최고 스테이지</span><b>' + (q.st || '-') + '</b></div><div class="pair"><span>성 대전 최고 단계</span><b>' + (q.w || '-') + '</b></div><div class="pair"><span>대표 개미</span><b>' + (known ? esc(h.label(q.lead)) : '아직 없어요') + '</b></div></div>' : '<p class="mid">친구가 요청을 받으면 소식이 보여요.</p>')
      + '<button class="go wide" id="pvC" ' + (did || !ready ? 'disabled' : '') + '>' + (did ? '오늘 응원했어요' : '응원 보내기') + '</button><button class="sub wide" id="pvG" ' + (ready && known ? '' : 'disabled') + '>' + (helper ? '도움 개미 돌려보내기' : '이 개미에게 성을 도와 달라고 하기') + '</button><div class="row"><button class="sub" id="pvB">친구 목록</button><button class="sub" id="pvD">친구 끊기</button>' + (q.bot ? '' : '<button class="sub" id="pvK">차단</button>') + '</div>' + (q.bot ? '<p class="tiny">봇이에요. 사람이 아니라 게임이 움직여요.</p>' : ''));
    $('#pvC').onclick = () => cheer(u); $('#pvG').onclick = () => { pick(u); view(u); }; $('#pvB').onclick = list; let arm = 0; $('#pvD').onclick = () => { if (!arm) { arm = 1; $('#pvD').textContent = '한 번 더 누르면 끊어요'; return; } remove(u); list(); say('친구를 끊었어요. 상대에게 알리지 않아요'); }; if ($('#pvK')) $('#pvK').onclick = () => { remove(u); h.block(u, q.n); list(); say('차단했어요. 설정에서 풀 수 있어요'); };
  }
  /** 글·이웃 창에 붙이는 단추. 이미 친구면 친구 보기 */
  function button(uid, nick) { if (!uid || uid === 'me' || uid === net.st.uid || h.blocked().includes(uid)) return null; const f = p.list.some(q => q.u === uid), b = document.createElement('button'); b.type = 'button'; b.className = 'sub wide palq'; b.textContent = f ? '친구 보기' : p.out[uid] ? '친구 요청 보냄' : '친구 요청 보내기'; b.disabled = !f && !!p.out[uid]; b.onclick = () => { if (f) view(uid); else { ask(uid, nick); b.disabled = true; } }; return b; }
  setInterval(() => { if (!document.hidden && !h.battling()) sync(); }, 6e4);   // 러시가 준비된 뒤 start() 에서 처음 맞춘다
  return { open: () => { list.y = 0; list(); sync(); }, start, sync, guard, button, ask, data: () => p, dot, blockedNow: u => { remove(u); }, view, friendsOf: () => p.list.map(q => q.u), reqs: () => Object.keys(req).length, befriend: id => { if (h.readonly()) return false; const n = h.botName(id), e = P.add(p, { u: 'bot:' + id, n, bot: 1 }, Date.now()); say(e || '봇 ' + n + ', 친구가 됐어요'); if (!e) { save(); play('ok'); dot(); } return !e; } };
}
