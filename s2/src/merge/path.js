// 길잡이 화면: 얇은 퀘스트 줄, 눌러야 할 곳을 가리키는 손가락, 자물쇠, 도움말. 규칙은 shared/path.js.
// host = { $, load, save, modal, close, say, play, icon, ricon, root:()=>러시 그림자 뿌리, view:()=>상태, cost:()=>값, give(보상), go(자리), tab:()=>탭, dv:()=>'fort'|'nest', battling:()=>bool, deck(n), readonly:()=>bool, reduced, isNew, onOpen() }
import * as P from '../../shared/path.js?v=m2-26';
/** 기능 → 잠글 곳. H 는 숨기기만, 나머지는 곧 열릴 때 자물쇠로 보인다. nav 는 늘 자물쇠로 보인다 */
const LOCK = {
  rush: ['nav:#t-rush'], plaza: ['nav:#t-plaza'], signal: ['nav:#t-signal', 'H:#seed'],
  up: ['R:#quick [data-p=up]'], gear: ['R:#quick [data-p=team]'], pull: ['R:#quick [data-p=pull]'], pet: ['#r-hall', '#l-hall'], dun: ['R:#quick [data-p=dun]', 'RH:#goL', 'RH:#goR', 'RH:#powB'], miss: ['R:#quick [data-p=miss]', 'RH:#rMore', 'RH:#rEtc', 'RH:#rNext', 'RH:.bt2.x'],
  job: ['R:#shB [data-v="up|job"]'], rooms: ['H:#den .hdl', 'H:#dbody'], fort: ['H:#fview', 'H:#wave', '#r-atk', '#r-wall', '#l-atk', '#l-wall'], fput: ['H:#app[data-dv=fort] #dbody', 'H:#app[data-dv=fort] .hdl', '#ftab [data-ft=put]'], fcmd: ['H:#fcmd'],
  cal: ['#menu [data-m=cal]', 'H:#newsig'], camp: ['R:#shB [data-v="dun|trip"]', '#r-camp', '#l-camp', ...['mine', 'farm', 'lab', 'smith', 'play', 'queen'].flatMap(k => ['H:#r-' + k, 'H:#l-' + k])], fup: ['#ftab [data-ft=up]', 'H:#auto', 'H:#den #dall'], brick: ['H:#fpan .fbrick'], deco: ['#ftab [data-ft=deco]'],
  pal: ['#menu [data-m=pal]'], book: ['#menu [data-m=book]'], loop: ['RH:#moreB', 'R:#hLoop', 'RH:#hPick', 'RH:#pLoop', 'RH:#pPick'], plus: ['RH:#forge .odds', 'RH:#forge .two', 'RH:#forge .cost', 'RH:#forge .pot', 'RH:#tidyBtn'], invest: ['#sigseg [data-s=invest]'],
  wk_mine: ['H:#r-ore', 'H:#l-ore'], wk_merc: ['H:#r-hire', 'H:#l-hire'], wk_train: ['H:#r-drill', 'H:#l-drill'], wk_dig: ['H:#r-dig', 'H:#l-dig'],
  all: ['H:#menu [data-m=cup]', 'H:#menu [data-m=tv]', 'H:#menu [data-m=gift]', 'H:#viewb', 'R:#shB [data-v="dun|raid"]', 'RH:#shB [data-v="miss|ach"]', 'RH:#overtimeBtn']
};
/** 러시 판 이름 → 기능 */
const SHEET = { up: 'up', 'up:job': 'job', team: 'gear', gear: 'gear', pull: 'pull', pet: 'pet', fuse: 'pet', dun: 'dun', 'dun:trip': 'camp', 'dun:raid': 'all', miss: 'miss', 'miss:ach': 'all' };
const HAND = '<svg viewBox="0 0 40 44" width="40" height="44" aria-hidden="true"><path d="M14 4q4-3 6 2l3 12 9 3q5 2 4 8l-2 8q-1 5-6 5H18q-4 0-6-3L4 27q-1-4 3-5 3 0 5 3l1 1z" fill="#fffaf0" stroke="#3a2116" stroke-width="2.6" stroke-linejoin="round"/><path d="M23 18v7M28 20v6" stroke="#3a2116" stroke-width="2" stroke-linecap="round"/></svg>';
const PAD = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#3a2116" stroke-width="2.6"/><rect x="4.500" y="10.500" width="15" height="11" rx="3" fill="#ffc53e" stroke="#3a2116" stroke-width="2.2"/></svg>';
const RSTYLE = '.phd{display:none!important}.learn #tip{display:none!important}.stgr:has(>.ar.phd){grid-template-columns:minmax(0,1fr)!important}.learn .dot:not(.plk)::after,.learn .rd{display:none!important}.seg:has(>.phd){grid-template-columns:none!important;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}.seg:has(>.phd):not(:has(>:not(.phd)~:not(.phd))){display:none}.plk{position:relative;filter:grayscale(.85);opacity:.72}.plk::after{content:"";position:absolute;right:3px;top:3px;width:18px;height:18px;background:url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M7 11V8a5 5 0 0 1 10 0v3" fill="none" stroke="#3a2116" stroke-width="2.6"/><rect x="4.5" y="10.5" width="15" height="11" rx="3" fill="#ffc53e" stroke="#3a2116" stroke-width="2.2"/></svg>') + '") center/contain no-repeat}';
/** 전투 중 한 줄. 처음 한두 번만 나온다 */
const BATTLE = { start: ['누른 채 끌면 움직여요', 2, 7], idle: ['누른 채 끌어서 노란 화살표 쪽으로 가요', 4, 9], moved: ['잘했어요! 쏘는 건 저절로 돼요', 1, 3.5], dodge: ['붉은 자리가 보이면 비켜나요', 2, 4], gem: ['한 무리를 다 잡으면 기술을 골라요', 1, 4], roll: ['구르는 동안은 맞지 않아요', 1, 3], levelup: ['하나를 고르면 바로 세져요', 2, 6], ult: ['떡상이 찼어요. 오른쪽 아래를 눌러요', 2, 5], boss: ['대장이 와요. 붉은 자리를 피해요', 2, 4], win: ['', 0, 0], lose: ['괜찮아요. 공격 훈련을 하면 더 멀리 가요', 2, 5] };
/** 화면마다 여기서 하는 일: [그림, 이름, 설명, 기능] */
const HELP = {
  nest: ['내 굴', [['earn', '금고', '가만히 있어도 골드가 쌓여요', 'rooms'], ['atk', '망루와 성벽', '성의 공격과 체력이 올라요', 'fort'], ['camp', '새 방', '단계를 깨면 지을 수 있는 방이 늘어요', 'camp'], ['rush', '주황색 단추', '러시로 싸우러 가요', '']]],
  fort: ['성 대전', [['wall', '왼쪽은 내 성', '부대를 보내 오른쪽 상대 가게를 무너뜨려요', 'fort'], ['atk', '아래 카드', '자금이 모이면 켜져요. 눌러서 보내면 15% 더 세요', 'fput'], ['bolt', '돌격·벼락·수리·대장', '급할 때만 눌러도 돼요', 'fcmd'], ['hall', '가운데 깃발', '혼자 서 있으면 차지해요. 자금이 30% 빨리 모여요', 'fput'], ['smith', '알아서 편성·강화', '켜 두면 모의 전투로 가장 잘 이기는 편성을 골라요', 'fput'], ['hall', '킹덤과 도전', '이긴 곳은 내 땅이 되어 세금이 쌓이고, 다른 사람 성에도 도전해요', 'fup']]],
  rush: ['러시', [['rush', '출격', '한 단계를 깨면 다음 단계가 열려요', ''], ['R:bld:forge', '성장', '능력, 장비, 동료, 펫을 한 화면에서 키워요. 한 번에 키우기도 있어요', 'up'], ['R:ant:NVDA', '내 팀', '골고루를 누르면 동료, 장비, 펫을 한 번에 맞춰 줘요', 'gear'], ['R:bld:gacha', '뽑기', '각설탕으로 새 개미를 만나요', 'pull'], ['R:boss:3', '모험', '던전은 강화 재료를, 원정은 쉬는 동안 선물을 줘요', 'dun']]],
  battle: ['싸우는 동안', [['rush', '움직이기', '화면을 누른 채 끌어요. 쏘는 건 저절로 돼요', ''], ['hall', '할 일', '위쪽 글씨가 지금 할 일이에요. 노란 화살표를 따라가요. 해낼 때마다 기술 하나를 받아요', ''], ['wall', '벽', '뒤에 숨으면 총알이 막혀요', ''], ['atk', '대장', '초록 글씨가 뜰 때 때리면 크게 깎여요', ''], ['bolt', '떡상', '다 차면 잠깐 아주 세져요', ''], ['camp', '자동', '왼쪽 위를 누르면 길도 찾고 문제도 풀어요', '']]],
  plaza: ['광장', [['plaza', '채팅', '다른 개미와 이야기해요. 봇에는 봇 표시가 있어요', 'plaza'], ['book', '게시판', '글과 댓글을 남겨요. 내 활동에서 고치고 지워요', 'plaza'], ['pal', '친구', '하루 한 번 응원하면 둘 다 각설탕을 받아요', 'pal']]],
  signal: ['시장', [['signal', '시장', '지수·히트맵·뉴스를 한눈에 봐요. 칸을 누르면 자세히 나와요', 'signal'], ['book', '배우기', '주식에서 쓰는 말을 쉽게 알려 줘요', 'signal'], ['usd', '모의투자', '가짜 달러로 하는 연습이에요. 투자 권유가 아니에요', 'invest']]]
};
const WORDS = [['할 일', '러시에서 대장이 나오기 전에 하는 일이에요. 판마다 달라요'], ['변신', '판에 따라 내 개미가 커지거나 작아지거나 빨라지는 거예요. 그 판에서만 이어져요'], ['돌격대', '대장 한 칸이 깨지면 잠깐 몰려오는 졸병들이에요. 피하면서 쓸어 담아요'], ['부활', '쓰러졌을 때 그 자리에서 다시 일어나는 거예요. 높은 단계일수록 횟수가 줄어요'], ['번개', '출격과 재탕에 써요. 밤 12시가 지나면 30까지 차고, 레벨·퀘스트·미션·쉬는 상자에서도 나와요'], ['재탕', '이미 깬 단계의 보상을 싸우지 않고 바로 받는 거예요. 번개를 2씩 써요'], ['쉬는 상자', '1·3·6시간마다 커지는 상자예요. 게임을 꺼도 시간이 가요'], ['레벨 카드', '레벨이 오를 때마다 한 장씩 골라요. 고른 만큼 계속 세져요'], ['골드', '공격 훈련과 방 키우기에 써요. 싸우거나 쉬면 쌓여요'], ['각설탕', '뽑기에 써요. 미션과 출석에서 받아요'], ['강화석', '장비를 강화할 때 써요. 차트 광산에서 나와요'], ['부품', '성의 탑을 강화할 때 써요. 파도를 막으면 나와요'], ['떡상', '다 차면 잠깐 아주 세지는 힘이에요'], ['전투력', '내가 얼마나 센지 한 숫자로 본 거예요'], ['파도', '성으로 몰려오는 적 한 무리예요'], ['대장', '다섯 번째 파도와 단계 끝에 나오는 큰 적이에요'], ['각성', '10단계부터 직업이 더 세지는 것이에요'], ['달러', '모의투자에서만 쓰는 가짜 돈이에요']];
const RN = { gold: ['coin', '골드'], sugar: ['sugar', '각설탕'], stone: ['R:stone', '강화석'], part: ['smith', '부품'], gear: ['R:gear:7', '장비'], ants: ['R:ant:NVDA', '개미'], en: ['R:en', '번개'] };

export function createPath(h) {
  const { $ } = h, esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), app = $('#app');
  let raw = null; try { raw = JSON.parse(h.load() || 'null'); } catch { /* 새로 만든다 */ }
  let p = P.ensure(raw), root = null, cur = null, curIdx = -1, since = 0, card = null, pend = [], got = {}, deckKey = '', lastSay = '', scr = null, closedAt = 0, bt = 0, busyGo = 0, dead = false, preD = new Set(), lost = 0;
  if (!p) { p = P.first(h.view(), h.isNew); save(); }
  function save() { if (!h.readonly()) h.save(JSON.stringify(p)); }
  const on = () => !!p.on, can = k => P.isOpen(p, k), pic = (k, z) => k.startsWith('R:') ? h.ricon(k.slice(2), z) : k === 'sugar' ? h.sugar(z) : h.icon(k, z), q$ = sel => sel.startsWith('R:') ? root && root.querySelector(sel.slice(2)) : document.querySelector(sel);

  // ── 뼈대
  const el = document.createElement('div'); el.id = 'coach'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<i class="cring"></i><span class="chand">' + HAND + '</span><b class="csay"></b>'; document.body.appendChild(el);
  const [ring, hand, bub] = el.children, bar = document.createElement('div'); bar.id = 'pq'; bar.hidden = true; bar.innerHTML = '<button id="pqT" aria-label="지금 할 일 자세히"><i></i><span></span></button><button id="pqG">가기</button><button id="pqF" aria-label="할 일 접기"></button>'; app.appendChild(bar);
  const skp = document.createElement('button'); skp.id = 'pqS'; skp.type = 'button'; skp.hidden = true; skp.textContent = '튜토리얼 건너뛰기'; app.appendChild(skp);
  const line = document.createElement('div'); line.id = 'pbt'; line.setAttribute('role', 'status'); line.hidden = true; line.innerHTML = '<span></span><i>' + HAND + '</i>'; document.body.appendChild(line);

  // ── 자물쇠
  function apply() {
    const L = on(); app.classList.toggle('learn', L); const nx = L ? P.nextOpen(p, 2) : []; if (!root) return; root.querySelector('#app')?.classList.toggle('learn', L);
    const W = new Map(); for (const f in LOCK) { const o = can(f), next = nx.includes(f); for (const s0 of LOCK[f]) { const nav = s0.startsWith('nav:'), v = o ? 0 : !/^R?H:/.test(s0) && (nav || next) ? 1 : 2; for (const e of (/^RH?:/.test(s0) ? root : document).querySelectorAll(s0.replace(/^(nav|RH|H|R):/, ''))) if (v >= (W.get(e)?.v || 0)) W.set(e, { v, f }); } }
    for (const e of was) if (!W.has(e)) mark(e, 0); was = [...W.keys()]; for (const [e, o] of W) mark(e, o.v, o.f);
  }
  let was = []; function mark(e, v, f) { if ((e.pv | 0) === v && e.classList.contains('plk') === (v === 1)) return; e.pv = v; e.classList.toggle('plk', v === 1); e.classList.toggle('phd', v === 2); if (v === 1) { e.dataset.pf = f; e.setAttribute('aria-disabled', 'true'); } else if (e.dataset.pf) { delete e.dataset.pf; e.removeAttribute('aria-disabled'); } }
  const trap = e => { const t = (e.composedPath ? e.composedPath() : [e.target]).find(x => x.classList && x.classList.contains('plk')); if (!t || !on()) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.type === 'click') tell(t.dataset.pf); };
  for (const n of ['click', 'pointerdown', 'touchstart']) document.addEventListener(n, trap, { capture: true, passive: false });
  function tell(f) { const F = P.FEATS[f], i = P.openerOf(f), q = P.QUESTS[i]; h.play('tap'); if (!F || !q) return; const left = P.QUESTS.slice(p.i, i).filter(x => P.avail(x, h.view())).length; h.modal('아직 잠겨 있어요', '<div class="pun lk"><span>' + pic(F.ic, 52) + '<i>' + PAD + '</i></span><div><b>' + F.n + '</b><small>' + F.t + '</small></div></div><p class="mid">「' + (left < 2 ? q.t : q.t.length > 2 ? q.t : '???') + '」' + (left < 1 ? '만 마치면 열려요.' : '까지 마치면 열려요. 앞으로 ' + (left + 1) + '개 남았어요.') + '</p><button class="go wide" id="pgo">지금 할 일 보기</button>'); $('#pgo').onclick = goNow; }
  /** 열려 있으면 true. 아니면 알려 주고 false */
  const pass = f => { if (!f || can(f)) return true; tell(f); return false; };

  // ── 상태 확인 → 퀘스트 넘기기
  function check() {
    if (!on() || h.readonly()) return; const s = h.view(), L = P.advance(p, s); if (!L.length) { const q = P.now(p); if (q && p.top !== q.id && !h.battling()) { const t = P.topUp(p, s, h.cost()); if (t) { h.give(t); h.say('연습에 쓸 ' + Object.keys(t).map(k => RN[k][1]).join('와 ') + ' 선물이 왔어요', 2600); } save(); } return; }
    const rw = P.pay(p, L); h.give(rw); for (const k in rw) got[k] = (got[k] || 0) + rw[k]; pend.push(...L); L.pre.forEach(id => preD.add(id)); save(); apply(); h.onOpen(); since = 0; closedAt = performance.now();
    if (L.some(q => q.open.includes('all'))) h.grad();
  }
  function cheer() {
    if (!pend.length || h.battling() || performance.now() - closedAt < 700) return; if (root && ['pull', 'ask', 'roul', 'gft', 'lvc'].some(i => { const e = root.getElementById(i); return e && !e.hidden; })) return;
    const L = pend, rw = got, wk = !!h.view().works, pre = q => preD.has(q.id), all = L.every(pre); pend = []; got = {}; const F = [...new Set(L.flatMap(q => q.open))].filter(f => wk || !P.FEATS[f].wk), nx = P.now(p), end = p.end; h.play(F.length ? 'jack' : 'ok'); $('#toast').hidden = true;
    h.modal(end ? '졸업을 축하해요!' : all ? '벌써 해 두셨네요!' : L.length > 3 ? '이미 잘하고 있어요' : '잘했어요!', '<p class="pdone">' + (end ? '이제 모든 기능이 열렸어요. 「고수」 칭호도 받았어요.' : L.length > 3 ? '할 줄 아는 ' + L.length + '가지는 지나갔어요.' : L.map(q => '<span>' + PADOK + esc(q.t) + (pre(q) ? ' <small>이미 완료</small>' : '') + '</span>').join('')) + '</p>' + (Object.keys(rw).length ? '<div class="prw">' + Object.entries(rw).map(([k, v]) => '<span>' + pic(RN[k][0], 24) + '<b>' + RN[k][1] + ' +' + v + '</b></span>').join('') + '</div>' : '') + (F.length && !end ? '<h3>새로 열렸어요</h3>' + F.slice(0, 4).map(f => '<div class="pun"><span>' + pic(P.FEATS[f].ic, 48) + '</span><div><b>' + P.FEATS[f].n + '</b><small>' + P.FEATS[f].t + '</small></div></div>').join('') + (F.length > 4 ? '<p class="tiny">그 밖에 ' + (F.length - 4) + '가지</p>' : '') : '') + '<button class="go wide" id="pgo">' + (nx ? '다음: ' + esc(nx.t) : '좋아요') + '</button>');
    L.forEach(q => preD.delete(q.id)); $('#pgo').onclick = goNow;
  }
  /** 다음 할 일로 한 걸음 데려간다. 마지막 단추는 스스로 누르게 남긴다 */
  const homeWay = () => { const q = P.now(p); if (!q || h.battling()) return false; h.reset && h.reset(); const w = (q.can && !q.can(h.view()) ? q.alt : q.way)[0], e = q$(w); if (e && !e.classList.contains('plk')) { if (!active(e)) e.click(); return true; } return false; };
  const goNow = () => { h.close(); since = 0; if (p.mini && P.now(p)?.id === 'grad') { p.mini = 0; save(); } const t = target(); if (!t && P.now(p)) homeWay(); else if (t && !t.last && !h.battling()) t.e.click(); nudge(); };
  const PADOK = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1f7a50"/><path d="m7 12 3.500 4L17 8.500" fill="none" stroke="#fff" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ── 어디를 눌러야 하나
  const shown = e => { if (!e || e.disabled || e.classList.contains('phd') || e.classList.contains('plk')) return null; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 ? r : null; };
  const active = e => e.getAttribute('aria-selected') === 'true' || e.getAttribute('aria-current') === 'true' || (e.closest('#fview') && e.getAttribute('aria-pressed') === 'true');
  /** 화면에서 실제로 눌리는 자리인지(다른 판에 가려지지 않았는지) */
  function hit(e, r) { const x = r.left + r.width / 2, y = Math.min(r.bottom - 6, Math.max(r.top + 6, r.top + r.height / 2)); if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false; const d = e.getRootNode(); if (d !== document) { const o = document.elementFromPoint(x, y); if (o !== d.host) return false; } const o = d.elementFromPoint(x, y); return !!o && (e.contains(o) || o.contains(e) && o.closest('button') === e); }
  function find(sel) { const e = q$(sel); let r = shown(e); if (!r || active(e)) return null; if (!hit(e, r)) { if (scr !== e && e.closest('#sheet,#shB,#fpan,#signal,#dk2,.scroll,#rooms')) { scr = e; e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'auto' }); r = shown(e); if (r && hit(e, r)) return { e, r }; } return null; } return { e, r }; }
  const seen = id => { const e = root && root.getElementById(id); return e && !e.hidden && e.getBoundingClientRect().width > 0; };
  function target() {
    const q = P.now(p); if (!q || !root) return null; if (pend.length && !h.battling() && $('#shade').hidden && !seen('pull') && !seen('ask')) return null; const shade = !$('#shade').hidden;
    if (shade) { const g = $('#pgo') && !$('#pgo').closest('.pnow') ? find('#pgo') : null; if (g) return { ...g, say: '' }; for (let i = q.way.length - 1; i >= 0; i--) if (q.way[i].startsWith('#')) { const e = document.querySelector(q.way[i]); if (e && $('#sheet').contains(e)) { const t = find(q.way[i]); if (t) return { ...t, i, say: say(q, i) }; } } if (performance.now() - (target.sh ||= performance.now()) > 3500) { const c = find('#close'); return c && { ...c, say: '다 봤으면 닫아요' }; } return null; } target.sh = 0;
    if (h.battling()) { if (!seen('result')) return null; const r = q.battle ? find('R:#retryBtn') : null, up = q.id === 'atk' && find('R:#retryBtn'); if (up && /훈련/.test(up.e.textContent)) return { ...up, say: '공격을 키우러 가요' }; if (r && q.id !== 'dun1') return { ...r, say: '이어서 한 번 더 가요' }; const b = find('R:#homeBtn'); return b && { ...b, say: '돌아가서 다음을 해요' }; }
    for (const [o, b, t] of [['ask', 'R:#askOk', '확인을 눌러요'], ['pull', 'R:#pullOk', '확인했으면 눌러요'], ['roul', 'R:#roulBtn', '받아요'], ['gft', 'R:#gfOk', '받아요'], ['lvc', 'R:#lcC button', '마음에 드는 카드를 골라요']]) if (seen(o)) { const f = find(b); return f && { ...f, say: t }; }
    const s = h.view(), alt = q.can && !q.can(s), way = alt ? q.alt : q.way; for (let i = way.length - 1; i >= 0; i--) { const f = find(way[i]); if (f) return { ...f, i, last: i >= (alt || q.fin == null ? way.length - 1 : q.fin), say: alt ? q.altSay : say(q, i) }; }
    if (seen('sheet')) { const x = find('R:#shX'); if (x && !way.some(w => { const e = q$(w); return e && root.getElementById('sheet').contains(e); })) return { ...x, say: '닫고 다음으로 가요' }; } return null;
  }
  const NAV = { '#t-den': '내 굴로 가요', '#t-rush': '러시로 가요', '#t-plaza': '광장으로 가요', '#t-signal': '시장으로 가요', '#menub': '메뉴를 열어요', 'R:#moreB[aria-expanded=false]': '더 보기를 열어요', '#fview [data-v=fort]': '성을 봐요', '#fview [data-v=nest]': '굴 속을 봐요' };
  const nm = w => { const k = NAV[w] ? '' : (w.match(/data-(?:p|m)=(\w+)\]/) || [])[1], n = k && P.FEATS[k]?.n; const own = q$(w)?.textContent.trim() || '', m = /^[가-힣 ]{2,8}$/.test(own) ? own : n; return NAV[w] || (m ? m + ((m.charCodeAt(m.length - 1) - 44032) % 28 ? '을' : '를') + ' 눌러요' : '여기를 눌러요'); };
  const say = (q, i) => { const last = i === q.way.length - 1; return Array.isArray(q.say) ? q.say[i] || (last ? '' : nm(q.way[i])) : last ? q.say : nm(q.way[i]); };
  function place(t) {
    const hide = !t || dead; el.classList.toggle('on', !hide); if (hide) { cur = null; return; } const { r } = t; if (cur !== t.e || lastSay !== t.say) { cur = t.e; lastSay = t.say; since = performance.now(); bub.textContent = t.say; bub.hidden = !t.say; el.classList.remove('nudge'); }
    ring.style.cssText = 'left:' + (r.left - 5) + 'px;top:' + (r.top - 5) + 'px;width:' + (r.width + 10) + 'px;height:' + (r.height + 10) + 'px';
    const below = r.bottom + 120 > innerHeight, hx = Math.min(innerWidth - 40, Math.max(4, r.right - Math.min(44, r.width * .4))), hy = r.bottom - Math.min(20, r.height * .4); hand.style.transform = 'translate(' + Math.round(hx) + 'px,' + Math.round(Math.min(innerHeight - 46, hy)) + 'px)';
    if (t.say) { const w = bub.offsetWidth, bh = bub.offsetHeight, x = Math.min(innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = below && r.top - bh - 16 > 4 ? r.top - bh - 16 : r.bottom + 14 + (hy + 44 > r.bottom + 14 ? 30 : 0); bub.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(Math.min(innerHeight - bh - 6, y)) + 'px)'; bub.dataset.up = y < r.top ? 1 : 0; bub.style.setProperty('--ax', Math.round(Math.min(w - 18, Math.max(18, r.left + r.width / 2 - x))) + 'px'); }
    if (performance.now() - since > 6000) nudge();
  }
  function nudge() { since = performance.now(); el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }

  // ── 퀘스트 줄
  function paint(t) {
    const q = P.now(p), hide = !q || h.battling() || !$('#shade').hidden || app.classList.contains('rsheet') || !$('#menu').hidden || (q.id === 'run1' && h.tab() === 'den'); bar.hidden = hide; skp.hidden = !q || !on() || h.readonly() || h.battling() || !$('#shade').hidden || app.classList.contains('rsheet') || !$('#menu').hidden || (h.tab() !== 'den' && h.tab() !== 'rush') || !!p.mini; app.classList.toggle('pqon', !hide && !p.mini); if (!q) return;
    if (!hide && h.tab() === 'rush') { const d = root?.getElementById('dock'), r = d && d.getBoundingClientRect(); if (r && r.height && r.top < $('#top').getBoundingClientRect().bottom + 54) bar.hidden = true; }   // 작은 화면에서 더 보기를 펼치면 자리를 비켜 준다
    const wk = !!h.view().works, opn = q.open.filter(f => wk || !P.FEATS[f].wk).map(f => P.FEATS[f].n)[0] || '', at = P.place(p, h.view()), wait = !t && (q.wait || ''), key = q.id + wait + p.mini + (t ? 1 : 0); if (bar.dataset.k !== key) { bar.dataset.k = key; bar.classList.toggle('mini', !!p.mini); $('#pqT').firstElementChild.textContent = at.n; $('#pqT').lastElementChild.innerHTML = '<b>' + esc(wait || q.t) + '</b><small>' + (opn ? '마치면 ' + opn + ' 열려요' : P.CHAPS[q.ch][0] + ' ' + at.n + '/' + at.all) + '</small>'; $('#pqG').hidden = !!wait || p.mini; $('#pqG').textContent = q.id === 'grad' ? '졸업' : '가기'; $('#pqF').innerHTML = p.mini ? '' : '<svg viewBox="0 0 20 20" width="18" height="18"><path d="m5 12 5-5 5 5" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg>'; }
    const a = app.getBoundingClientRect(), s = $('#scene').getBoundingClientRect(), tb = $('#top').getBoundingClientRect(), c = $('#ctl').hidden ? null : $('#ctl').getBoundingClientRect(), left = (h.tab() === 'rush' || h.tab() === 'signal' ? a.left : s.left) - a.left + 8, wide = (h.tab() === 'den' || h.tab() === 'plaza' ? s.width : a.width) - 16, w = Math.min(330, c && c.width && c.top < tb.bottom + 60 ? c.left - a.left - left - 8 : wide); bar.style.left = left + 'px'; bar.style.top = Math.round(tb.bottom - a.top + 6) + 'px'; bar.style.width = p.mini ? '' : Math.max(180, w) + 'px'; bar.classList.toggle('nar', !p.mini && w < 236 && q.id !== 'grad'); skp.style.left = left + 'px'; skp.style.top = Math.round(tb.bottom - a.top + (bar.hidden ? 6 : h.tab() === 'den' ? 104 : 58)) + 'px';
  }
  $('#pqT').onclick = () => { if (p.mini) { p.mini = 0; save(); h.play('tap'); tick(); return; } detail(); }; $('#pqF').onclick = () => { p.mini = 1; save(); h.play('tap'); tick(); };
  const grad = () => { P.ev(p, 'grad'); save(); tick(); };
  $('#pqG').onclick = () => { if (P.now(p)?.id === 'grad') { h.play('jack'); grad(); return; } check(); if (pend.length) { cheer(); return; } const t = target(); h.play('tap'); if (!t) { homeWay(); nudge(); return; } if (t.last || performance.now() - busyGo < 300) { nudge(); return; } busyGo = performance.now(); t.e.click(); };
  function detail() {
    const q = P.now(p); if (!q) return help(); h.play('tap'); h.modal('지금 할 일', '<div class="pnow"><b>' + esc(q.t) + '</b><p>' + q.why + '</p><p class="phow">' + HAND.replace(/width="40" height="44"/, 'width="22" height="24"') + '<span>' + q.how + '</span></p></div>' + (q.open.length ? '<p class="mid">마치면 <b>' + q.open.map(f => P.FEATS[f].n).join(', ') + '</b> 열려요.</p>' : '') + '<button class="go wide" id="pgo">하러 가기</button><div class="row"><button class="sub" id="pskip">건너뛰기</button><button class="sub" id="phlp">도움말</button></div>');
    $('#pgo').onclick = goNow; $('#phlp').onclick = () => help(); $('#pskip').onclick = skipSheet;
  }

  // ── 건너뛰기: 이번 단계만 · 모두. 누르기 전에 무엇이 달라지는지 보여 준다
  function skipSheet() {
    const q = P.now(p); if (!q || h.readonly()) return; const at = P.place(p, h.view()), left = P.QUESTS.slice(p.i).filter(x => P.avail(x, h.view())).length, op = q.open.map(f => P.FEATS[f].n).join(', '); h.play('tap');
    h.modal('튜토리얼 건너뛰기', '<div class="psk"><button id="pk1"><b>이번 단계만 건너뛰기</b><span>「' + esc(q.t) + '」을(를) 넘기고 다음으로 가요.' + (op ? ' ' + op + '도 바로 열려요.' : '') + '</span></button><button id="pkA"><b>모든 단계 건너뛰기</b><span>남은 ' + left + '단계를 모두 넘겨요. 모든 기능이 바로 열리고 손가락 안내가 사라져요.</span></button></div><p class="tiny">건너뛴 단계의 연습 선물은 받지 않아요. 이미 받은 것은 그대로예요.<br>메뉴의 도움말 → 내 여정에서 언제든 다시 켤 수 있어요.</p><button class="go wide" id="pkN">계속 배울래요</button>');
    $('#pk1').onclick = () => { h.taught && h.taught(); P.skip(p); save(); apply(); h.onOpen(); h.close(); h.play('ok'); const n = P.now(p); h.say(n ? '넘어갔어요. 다음은 「' + n.t + '」이에요' : '모두 끝났어요. 모든 기능이 열렸어요', 2600); if (p.end) h.grad(); tick(); };
    let arm = 0; $('#pkA').onclick = () => { const b = $('#pkA'); if (!arm) { arm = 1; b.classList.add('arm'); b.querySelector('b').textContent = '정말 모두 건너뛸까요? 한 번 더 누르면 끝나요'; h.play('tap'); return; } h.taught && h.taught(); off(); h.close(); h.play('ok'); h.say('모든 기능을 열었어요. 도움말은 메뉴에 있어요', 3000); };
    $('#pkN').onclick = () => { h.close(); tick(); };
  }
  skp.onclick = skipSheet;

  // ── 도움말
  function help(tab = 'here') {
    const q = P.now(p), T = h.tab(), k = T === 'den' ? h.dv() : T, sec = K => { const [n, L] = HELP[K]; return '<h3>' + n + '</h3>' + L.filter(r => !r[3] || can(r[3])).map(r => '<div class="phr"><span>' + pic(r[0], 32) + '</span><div><b>' + r[1] + '</b><small>' + r[2] + '</small></div></div>').join(''); };
    const here = (q ? '<div class="pnow sm"><small>지금 할 일</small><b>' + esc(q.t) + '</b><p>' + q.how + '</p><button class="go" id="pgo">가기</button></div>' : '') + sec(k) + (k === 'rush' ? sec('battle') : ''), words = WORDS.map(w => '<div class="pword"><b>' + w[0] + '</b><span>' + w[1] + '</span></div>').join('');
    const way = '<div class="pjr">' + P.journey(p, h.view()).map(c => '<section><h3>' + c.n + ' <small>' + c.area + '</small></h3>' + c.q.map(o => '<p class="' + o.st + '"><i>' + (o.st === 'done' ? PADOK : o.st === 'now' ? '●' : PAD) + '</i><span>' + esc(o.t) + '</span>' + (o.st === 'now' ? '<em>지금</em>' : '') + '</p>').join('') + '</section>').join('') + '</div>' + (on() ? '<button class="sub wide" id="poff">길잡이 끄고 모두 열기</button>' : '<button class="sub wide" id="pon">길잡이 다시 켜기</button><p class="tiny">다시 켜도 지금 쓰는 기능은 잠기지 않아요.</p>');
    h.play('tap'); h.modal('도움말', '<div class="rtabs three">' + [['here', '이 화면'], ['word', '쉬운 말'], ['way', '내 여정']].map(([v, n]) => '<button data-ph="' + v + '" class="' + (v === tab ? 'on' : '') + '">' + n + '</button>').join('') + '</div><div class="phelp">' + (tab === 'here' ? here : tab === 'word' ? words : way) + '</div>');
    for (const b of document.querySelectorAll('#sheet [data-ph]')) b.onclick = () => help(b.dataset.ph); if ($('#pgo')) $('#pgo').onclick = goNow;
    let arm = 0; if ($('#poff')) $('#poff').onclick = () => { if (!arm) { arm = 1; $('#poff').textContent = '한 번 더 누르면 모두 열려요'; return; } off(); h.close(); h.say('모두 열었어요. 도움말은 메뉴에 있어요'); }; if ($('#pon')) $('#pon').onclick = again;
    if (tab === 'way') { const n = document.querySelector('#sheet .pjr .now'); n && n.scrollIntoView({ block: 'center' }); }
  }
  /** 다시 켜기: 열린 기능은 그대로 두고 처음(또는 멈춘 곳)부터 다시 알려 준다 */
  function again() { if (h.readonly()) return; if (on()) { h.close(); detail(); return; } p = P.restart(p); save(); apply(); h.onOpen(); h.close(); h.say('길잡이가 다시 알려 줄게요'); tick(); }
  function off() { P.off(p); p.end = 1; pend = []; save(); apply(); h.onOpen(); tick(); }

  // ── 전투 중 한 줄
  let sees = 0, btT = 0; function battle(k) { const b = BATTLE[k]; if (!on() || !b || !b[0]) { if (k === 'win') line.hidden = true; return; } if (k === 'moved' && (line.dataset.k === 'start' || line.dataset.k === 'idle')) line.hidden = true; if ((p.bt[k] || 0) >= b[1]) return; p.bt[k] = (p.bt[k] || 0) + 1; save(); line.dataset.k = k; line.firstElementChild.textContent = b[0]; line.hidden = false; clearTimeout(btT); btT = setTimeout(() => { line.hidden = true; }, b[2] * 1000); }

  // ── 0.2초마다
  function tick() {
    if (dead) return; if (!root) { root = h.root(); if (root) { const st = document.createElement('style'); st.textContent = RSTYLE; root.appendChild(st); const mo = new MutationObserver(apply); for (const e of [root.getElementById('shB'), $('#ftab'), $('#fpan')]) if (e) mo.observe(e, { childList: true }); for (const n of ['click', 'pointerdown', 'touchstart']) root.addEventListener(n, trap, { capture: true, passive: false }); } else return; }
    if (!on()) { skp.hidden = true; if (app.classList.contains('learn') || !bar.hidden || el.classList.contains('on')) { apply(); bar.hidden = true; app.classList.remove('pqon'); el.classList.remove('on'); } if (pend.length) cheer(); return; } if (document.hidden) return;
    check(); apply(); cheer(); if (!on()) return; const q = P.now(p), dk = q ? q.id + h.tab() + h.dv() : ''; if (q && dk !== deckKey && h.tab() === 'den') { deckKey = dk; h.deck(q.deck || 0); if (q.dv && q.dv !== h.dv() && !shown($('#fview [data-v=' + q.dv + ']'))) h.look(q.dv); } if (h.tab() !== 'den') deckKey = ''; if (!h.battling() || (seen('result') && line.dataset.k !== 'lose')) line.hidden = true;
    // 성을 실제로 6초는 본 다음에 넘어간다(뒤에서 이긴 파도로 지나가지 않게)
    if (q?.id === 'fort1' && h.tab() === 'den' && h.dv() === 'fort' && $('#shade').hidden) { if (++sees === 30) { P.ev(p, 'see'); save(); } }
    const t = target(); lost = t || q?.wait || h.battling() || !$('#shade').hidden || !$('#menu').hidden || document.activeElement?.matches('input,textarea') ? 0 : lost + 1; if (lost === 40) { lost = -200; homeWay(); }   // 8초 동안 누를 곳이 안 보이면 첫 자리로 데려간다
    place(t); paint(t);
  }
  addEventListener('resize', () => requestAnimationFrame(tick)); addEventListener('pointerup', () => setTimeout(tick, 60), true); setInterval(tick, 200);
  return { can, pass, sheet: k => { const f = SHEET[k] || SHEET[String(k).split(':')[0]]; return pass(f); }, on, off, again, help, did: k => { if (on() && !h.readonly()) { P.ev(p, k); save(); tick(); } }, battle, tick, apply, now: () => P.now(p), data: () => p, target, detail, grad, stop: () => { dead = true; } };
}
