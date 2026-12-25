import { whyRank, STEPS, hideAdd } from './guard.js?v=m2-7';
// 방장 관리. 코드가 맞는지는 서버 보안 규칙(hosts/{uid})이 판정한다. 이 파일에는 코드가 들어 있지 않다.
export const TUNE = {                                  // 게임 조절값: 이름, 최소, 최대, 한 칸
  spd: ['전투 속도', .5, 2, .1], hp: ['적 체력', .2, 5, .1], dmg: ['적 공격력', .2, 5, .1], cnt: ['적 수', .4, 2, .1], gold: ['러시 골드', .2, 10, .1], den: ['굴 골드', .2, 10, .1], xp: ['카드 뜨는 빠르기', .5, 3, .1], seed: ['달러 지급', 0, 10, .5]
};
export const tuneOf = c => { const t = {}; for (const k in TUNE) { const v = Number(c?.[k]); t[k] = Number.isFinite(v) ? Math.min(TUNE[k][2], Math.max(TUNE[k][1], v)) : 1; } return t; };
export const id8 = u => String(u || '').slice(0, 8);
/** 이미 더 긴 제재 중이면 약한 조치로 덮지 않는다 */
export const longer = (board, id, until, now = Date.now()) => { const e = board?.ban?.[id]; return !!e && e.u > now && e.u > until; };
export const banOf = (board, uid, now = Date.now()) => { const e = board?.ban?.[id8(uid)]; return e && e.u > now ? e : null; };
const KST = 32400000, day = ts => new Date(ts + KST).toISOString().slice(0, 10), dur = ms => { const m = Math.round(ms / 60000); return m < 1 ? '1분 미만' : m < 60 ? m + '분' : Math.floor(m / 60) + '시간 ' + m % 60 + '분'; };
/** 방문 기록 → 숫자 요약 */
export function visitStats(rows, now = Date.now()) {
  const L = rows.filter(v => typeof v.on === 'number').sort((a, b) => b.on - a.on), days = {}, hours = Array(24).fill(0), first = {}, who = {};
  for (const v of [...L].reverse()) if (first[v.u] == null) first[v.u] = v.on;
  for (const v of L) {
    const d = days[day(v.on)] ||= { u: new Set(), n: 0, ms: 0, c: 0, nw: 0 }, w = who[v.u] ||= { u: v.u, n: v.n, cnt: 0, ms: 0, last: v.on, rm: v.rm || '' }, t = typeof v.off === 'number' && v.off >= v.on ? v.off - v.on : null;
    d.u.add(v.u); d.n++; w.cnt++; if (t != null) { d.ms += t; d.c++; w.ms += t; } if (first[v.u] === v.on) d.nw++; if (now - v.on < 7 * 864e5) hours[new Date(v.on + KST).getUTCHours()]++;
  }
  const t = days[day(now)]; return { list: L, days, hours, who: Object.values(who).sort((a, b) => b.ms - a.ms), now: new Set(L.filter(v => typeof v.off !== 'number' && now - v.on < 864e5).map(v => v.u)).size, today: { u: t ? t.u.size : 0, n: t ? t.n : 0, nw: t ? t.nw : 0, avg: t && t.c ? dur(t.ms / t.c) : '-' } };
}
const when = ts => new Date(ts).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });

export function createAdmin(ctx) {
  const { $, $$, esc, modal, say, net, store, play, test } = ctx; let on = false, tab = 'now', rows = [], busy = false;
  const board = () => net.board() || {}, cfg = () => board().cfg?.ac2m || {}, KEY = 'ac2:m1:host';
  /** 전에 방장으로 들어온 기기면 서버에 다시 물어본다 */
  async function resume() { if (!store.get(KEY)) return; try { await net.visits(1); on = true; ctx.onHost?.(true); } catch { store.set(KEY, ''); } }
  function gate() {
    if (on) return panel();
    modal('방장 관리', '<p>방장 코드를 넣으면 관리 화면이 열려요. 코드는 이 기기나 화면에 저장하지 않아요.</p><div class="row"><input id="hcode" type="password" autocomplete="off" maxlength="40" aria-label="방장 코드"><button id="hgo" class="go">확인</button></div><p class="tiny" id="hmsg">' + (net.st.status === 'online' ? '' : '서버에 연결되어야 들어갈 수 있어요.') + '</p>');
    const go = async () => { const v = $('#hcode').value.trim(); if (!v || busy) return; busy = true; $('#hmsg').textContent = '확인하는 중…'; try { await net.hostIn(v); on = true; store.set(KEY, '1'); play('jack'); ctx.onHost?.(true); panel(); } catch { if ($('#hmsg')) $('#hmsg').textContent = '코드가 맞지 않거나 연결이 끊겼어요.'; } finally { busy = false; } };
    $('#hgo').onclick = go; $('#hcode').onkeydown = e => { if (e.key === 'Enter') go(); }; setTimeout(() => $('#hcode')?.focus(), 60);
  }
  const TABS = [['now', '현황'], ['who', '접속자'], ['log', '이용 기록'], ['tune', '게임 조절'], ['msg', '공지'], ['rep', '신고'], ['test', '시험 도구']];
  function panel() {
    modal('방장 관리', '<div class="htabs" role="tablist">' + TABS.map(([k, n]) => '<button data-h="' + k + '" class="' + (k === tab ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div id="hbody"></div>');
    $$('.htabs button').forEach(b => b.onclick = () => { tab = b.dataset.h; $$('.htabs button').forEach(q => q.classList.toggle('on', q === b)); draw(); }); draw();
  }
  const fail = e => say('저장하지 못했어요. ' + (/permission/i.test(String(e?.message || e)) ? '방장 권한을 다시 확인해 주세요' : '연결을 확인해 주세요'));
  const put = async (o, msg) => { try { await net.cfgPut({ ...cfg(), ...o, ts: Date.now() }); say(msg || '모두에게 바로 반영했어요'); play('ok'); } catch (e) { fail(e); } };
  const num = (b, l) => '<div><b>' + b + '</b><small>' + l + '</small></div>';
  async function load() { const v = await net.visits(400); rows = Object.values(v || {}).filter(r => String(r.rm || '').startsWith('ac2')); return visitStats(rows); }
  async function draw() {
    const el = $('#hbody'); if (!el) return; const t0 = tab, alive = () => $('#hbody') === el && tab === t0; el.innerHTML = '<p class="mid">불러오는 중…</p>';
    try {
      if (tab === 'now') {
        const s = await load(); if (!alive()) return; const mx = Math.max(1, ...s.hours);
        el.innerHTML = '<div class="hnum">' + num(s.now, '지금 접속') + num(s.today.u, '오늘 방문자') + num(s.today.n, '오늘 입장') + num(s.today.nw, '오늘 처음') + num(s.today.avg, '평균 머문 시간') + '</div><h3>시간대별 입장 <small>최근 7일</small></h3><div class="hbars">' + s.hours.map((c, i) => '<i title="' + i + '시 ' + c + '회"><u style="height:' + c / mx * 100 + '%"></u><em>' + (i % 6 ? '' : i) + '</em></i>').join('') + '</div><h3>날짜별</h3>' + (Object.keys(s.days).sort().reverse().slice(0, 14).map(k => { const d = s.days[k]; return '<div class="hrow"><b>' + k.slice(5) + '</b><span>방문자 ' + d.u.size + '명 · 입장 ' + d.n + '회 · 처음 ' + d.nw + '명' + (d.c ? ' · 평균 ' + dur(d.ms / d.c) : '') + '</span></div>'; }).join('') || '<p class="mid">아직 기록이 없어요.</p>') + '<p class="tiny">최근 400건으로 계산해요. 3D 게임 방문은 빼고 이 시험판만 셉니다.</p>';
      } else if (tab === 'log') {
        const s = await load(); if (!alive()) return;
        el.innerHTML = '<h3>사람별 이용 시간</h3>' + (s.who.slice(0, 40).map(w => '<div class="hrow"><b>' + esc(w.n) + '</b><span>모두 ' + dur(w.ms) + ' · ' + w.cnt + '번 방문 · 마지막 ' + when(w.last) + '<br>' + esc(w.rm.replace(/^ac2:/, '')) + '</span></div>').join('') || '<p class="mid">아직 기록이 없어요.</p>') + '<h3>접속 기록</h3>' + s.list.slice(0, 100).map(v => '<div class="hrow"><b>' + esc(v.n) + '</b><span>' + when(v.on) + ' 입장 · ' + (typeof v.off === 'number' ? when(v.off) + ' 퇴장 (' + dur(v.off - v.on) + ')' : '접속 중') + '</span></div>').join('');
      } else if (tab === 'who') {
        const P = [...net.st.peers.values()], B = Object.entries(board().ban || {}).filter(([, v]) => v && v.u > Date.now());
        el.innerHTML = (P.map(p => '<div class="hrow act"><b>' + esc(p.nick) + '</b><span>' + esc(p.title || '') + '</span><div><button data-g="' + p.uid + '">선물</button><button data-m="mute" data-u="' + p.uid + '">채팅 금지 10분</button><button data-m="kick" data-u="' + p.uid + '">강퇴 30분</button></div></div>').join('') || '<p class="mid">지금 다른 사람이 없어요.</p>') + '<h3>제재 중</h3>' + (B.map(([k, v]) => '<div class="hrow act"><b>' + esc(v.n || k) + '</b><span>' + (v.m === 'kick' ? '강퇴' : '채팅 금지') + ' · ' + Math.ceil((v.u - Date.now()) / 60000) + '분 남음</span><div><button data-un="' + esc(k) + '">풀기</button></div></div>').join('') || '<p class="mid">없어요.</p>');
        const nick = u => net.st.peers.get(u)?.nick || '개미';
        $$('#hbody [data-m]').forEach(b => b.onclick = async () => { if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더 누르기'; return; } const min = b.dataset.m === 'kick' ? 30 : 10; if (longer(net.board(), id8(b.dataset.u), Date.now() + min * 60000)) { say('이미 더 긴 제재 중이에요. 줄이려면 제재 중 목록에서 풀어 주세요'); return; } try { await net.banPut(id8(b.dataset.u), { u: Date.now() + min * 60000, m: b.dataset.m, n: nick(b.dataset.u).slice(0, 12), ts: Date.now() }); say(nick(b.dataset.u) + '님 ' + min + '분 ' + (b.dataset.m === 'kick' ? '강퇴' : '채팅 금지')); setTimeout(draw, 400); } catch (e) { fail(e); } });
        $$('#hbody [data-un]').forEach(b => b.onclick = async () => { try { await net.banPut(b.dataset.un, null); setTimeout(draw, 400); } catch (e) { fail(e); } });
        $$('#hbody [data-g]').forEach(b => b.onclick = () => gift(b.dataset.g, nick(b.dataset.g)));
      } else if (tab === 'tune') {
        const t = tuneOf(cfg().tune); el.innerHTML = '<p class="mid">1이 기본이에요. 저장하면 모든 사람의 다음 판부터 바뀌어요.</p>' + Object.entries(TUNE).map(([k, [n]]) => '<div class="htune"><b>' + n + '</b><button data-k="' + k + '" data-d="-1" aria-label="' + n + ' 내리기">−</button><output id="tn-' + k + '">' + t[k].toFixed(1) + '배</output><button data-k="' + k + '" data-d="1" aria-label="' + n + ' 올리기">+</button></div>').join('') + '<div class="row"><button id="tnr" class="sub">모두 1배로</button><button id="tns" class="go">저장</button></div><h3>운영</h3><div class="row"><button id="tchat" class="sub"></button><button id="tlock" class="sub"></button></div><div class="row"><button id="tbrd" class="sub"></button><button id="tbot" class="sub"></button></div>';
        const lab = () => { for (const k in TUNE) $('#tn-' + k).textContent = t[k].toFixed(1) + '배'; }; $$('.htune button').forEach(b => b.onclick = () => { const [, a, z, s] = TUNE[b.dataset.k]; t[b.dataset.k] = Math.round(Math.min(z, Math.max(a, t[b.dataset.k] + s * b.dataset.d)) * 10) / 10; lab(); play('tap'); });
        $('#tnr').onclick = () => { for (const k in t) t[k] = 1; lab(); }; $('#tns').onclick = () => put({ tune: t });
        const c = cfg(), l2 = () => { $('#tchat').textContent = '채팅 ' + (c.chat === false ? '꺼짐' : '켜짐'); $('#tlock').textContent = '점검 안내 ' + (c.lock ? '켜짐' : '꺼짐'); $('#tbrd').textContent = '게시판 글쓰기 ' + (c.board === false ? '꺼짐' : '켜짐'); $('#tbot').textContent = '봇 글 ' + (c.bots === false ? '꺼짐' : '켜짐'); }; $('#tbrd').onclick = () => { c.board = c.board === false; l2(); put({ board: c.board }); }; $('#tbot').onclick = () => { c.bots = c.bots === false; l2(); put({ bots: c.bots }); }; l2(); $('#tchat').onclick = () => { c.chat = c.chat === false; l2(); put({ chat: c.chat }); }; $('#tlock').onclick = () => { c.lock = !c.lock; l2(); put({ lock: c.lock }); };
      } else if (tab === 'msg') {
        el.innerHTML = '<p>이 시험판에 들어온 사람에게 한 번씩 보여요. 비우고 저장하면 내려가요.</p><textarea id="hnote" maxlength="300" rows="4" aria-label="공지 내용">' + esc(cfg().note?.t || '') + '</textarea><button id="hns" class="go wide">공지 올리기</button>'; $('#hns').onclick = () => put({ note: { t: $('#hnote').value.trim().slice(0, 300), ts: Date.now() } }, '공지를 올렸어요');
      } else if (tab === 'rep') {
        const r = Object.entries(await net.reports() || {}).sort((a, b) => whyRank(a[1].why) - whyRank(b[1].why) || b[1].ts - a[1].ts).slice(0, 60), hid = cfg().hide || {}; if (!alive()) return;
        el.innerHTML = '<p class="mid">위험한 신고부터 보여요. 조치는 경고부터 차례로 올려 주세요.</p>' + (r.map(([id, v]) => '<div class="hrow act rep" data-r="' + esc(id) + '"><b>' + esc(v.un) + '</b><span>' + esc(v.why) + ' · ' + when(v.ts) + '<br>' + esc(v.t || '') + '</span><div>' + (v.mid ? '<button data-hd="' + esc(v.mid) + '">' + (hid[v.mid] ? '다시 보이기' : '글 가리기') + '</button>' : '') + (/문의/.test(v.why) ? '' : STEPS.map(([n, ms]) => '<button data-m="' + esc(v.u) + '" data-n="' + esc(v.un) + '" data-ms="' + ms + '" data-w="' + esc(String(v.why).replace(/^[^:]*: ?/, '').slice(0, 20)) + '">' + n + '</button>').join('')) + '<button data-ok="' + esc(id) + '">처리 완료</button></div></div>').join('') || '<p class="mid">받은 신고가 없어요.</p>');
        $$('#hbody [data-ok]').forEach(b => b.onclick = async () => { if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더 누르면 지워요'; return; } try { await net.reportDone(b.dataset.ok); draw(); } catch (e) { fail(e); } });
        $$('#hbody [data-hd]').forEach(b => b.onclick = async () => { const id = b.dataset.hd, h = { ...(cfg().hide || {}) }; const h2 = h[id] ? (delete h[id], h) : hideAdd(h, id, Date.now()); await put({ hide: h2 }, h2[id] ? '모든 사람 화면에서 가렸어요' : '다시 보이게 했어요'); setTimeout(draw, 400); });
        $$('#hbody [data-m]').forEach(b => b.onclick = async () => { if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더'; return; } const ms = +b.dataset.ms; if (longer(net.board(), id8(b.dataset.m), Date.now() + ms)) { say('이미 더 긴 제재 중이에요. 줄이려면 접속자 화면에서 풀어 주세요'); return; } try { await net.banPut(id8(b.dataset.m), { u: Date.now() + Math.max(ms, 1000), m: 'mute', n: b.dataset.n.slice(0, 12), y: b.dataset.w, w: ms < 36e5 ? 1 : 0, ts: Date.now() }); say(ms < 36e5 ? '경고를 보냈어요' : STEPS.find(q => q[1] === ms)[0] + ' 동안 글을 쓸 수 없게 했어요'); draw(); } catch (e) { fail(e); } });
      } else {
        el.innerHTML = '<p>내 계정에서만 쓰는 시험 도구예요. 한 번이라도 쓰면 이 계정은 순위에 올라가지 않아요.</p><div class="hgrid">' + test.map(([n], i) => '<button data-t="' + i + '" class="sub">' + n + '</button>').join('') + '</div><button id="hout" class="sub wide">방장 권한 내려놓기</button>';
        $$('#hbody [data-t]').forEach(b => b.onclick = () => test[+b.dataset.t][1]()); $('#hout').onclick = async () => { try { await net.hostOut(); } catch { /* 이미 끊김 */ } on = false; store.set(KEY, ''); ctx.onHost?.(false); ctx.closeSheet(); say('방장 권한을 내려놓았어요'); };
      }
    } catch (e) { if (alive()) el.innerHTML = '<p class="mid">불러오지 못했어요. ' + (/permission/i.test(String(e?.message || e)) ? '방장 권한이 없어요.' : '연결을 확인해 주세요.') + '</p>'; }
  }
  const GIFT = { gold: ['골드', 10000], sugar: ['각설탕', 300], stone: ['강화석', 50], cube: ['큐브', 10], usd: ['달러', 1000] };
  function gift(uid, nick) {
    modal(esc(nick) + '님에게 선물', '<div class="hgrid">' + Object.entries(GIFT).map(([k, [n]]) => '<button data-k="' + k + '" class="sub">' + n + '</button>').join('') + '</div><div class="row"><input id="gn" inputmode="numeric" maxlength="9" aria-label="개수"><button id="gs" class="go" disabled>보내기</button></div><p class="tiny">받는 사람이 접속해 있으면 바로, 아니면 다음에 들어올 때 받아요.</p>');
    let k = ''; $$('.hgrid [data-k]').forEach(b => b.onclick = () => { k = b.dataset.k; $('#gn').value = GIFT[k][1]; $$('.hgrid [data-k]').forEach(q => q.classList.toggle('on', q === b)); $('#gs').disabled = false; });
    $('#gs').onclick = async () => { const n = Math.floor(+$('#gn').value); if (!(n > 0)) return; try { await net.grantPut(uid, { pts: n, note: 'ac2:' + k, ts: Date.now() }); say(nick + '님에게 ' + GIFT[k][0] + ' ' + n.toLocaleString('ko-KR') + ' 보냈어요'); panel(); } catch (e) { fail(e); } };
  }
  return { gate, resume, isHost: () => on, GIFT };
}
