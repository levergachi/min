// 시장 탭 첫 화면: 지수 띠 → 인기 종목 → 지표 요약(누르면 펼침) → 히트맵 → 뉴스 → 커뮤니티 → 순위 → 오늘의 분위기.
// 읽기만 한다. 자료: 같은 주소의 heat·news·calendar·data.json, Firebase mkt/q·mkt/fg(REST GET), ant2/data/*.json.
// 이 화면이 보일 때만 45초마다 시세를 새로 받는다. 바깥 글은 모두 글자로만 넣는다(textContent).
import * as K from '../../shared/mkt.js?v=m2-23';
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/mktab.css?v=m2-23', import.meta.url); document.head.append(l); }
const OWN = n => new URL('../../data/' + n, import.meta.url).href, MIN = 6e4;

/** 내 채널: [이름, 주소, 바탕, 그림] */
const W = ' stroke="#fff" stroke-width="2.600"';
export const MY = [
  ['오카방', 'https://open.kakao.com/o/gq92qKDi', '#FFD93B', '<path d="M16 6.500c-6.400 0-11 3.700-11 8.500 0 3.100 2 5.700 5 7.200l-1 4.300 5-3.100 2 .1c6.400 0 11-3.700 11-8.500s-4.600-8.500-11-8.500z" fill="#3B2314"/><circle cx="11.300" cy="15" r="1.500" fill="#FFD93B"/><circle cx="16" cy="15" r="1.500" fill="#FFD93B"/><circle cx="20.700" cy="15" r="1.500" fill="#FFD93B"/>'],
  ['유튜브', 'https://www.youtube.com/@lega_value', '#E5322D', '<circle cx="16" cy="16" r="10.500"' + W + '/><path d="M13.300 11.200v9.600l8-4.800z" fill="#fff"/>'],
  ['인스타', 'https://www.instagram.com/lega_value/', 'linear-gradient(135deg,#F7A33B,#E0407B 55%,#7A3FC2)', '<path d="M5.500 11.500h4.800l2-3h7.400l2 3h4.800v13h-21z"' + W + '/><circle cx="16" cy="17.500" r="4"' + W + '/>'],
  ['블로그', 'https://blog.naver.com/leverage_expert', '#22A45D', '<path d="M7 6.500h13l5 5V25.500H7z"' + W + '/><path d="M11 13h7M11 17h10M11 21h6"' + W + '/>'],
  ['저점신호', 'https://levergachi.github.io/', '#2B2118', '<path d="M5 8l6 9 4-3 4 8 8-14" stroke="#FFC53E" stroke-width="3"/><circle cx="19" cy="22" r="2.800" fill="#FF6B4A"/>'],
  ['신호알림', 'https://t.me/lever_stock_bot?start=web', '#2F8FD6', '<path d="M9 21v-6a7 7 0 0 1 14 0v6l2 2H7z"' + W + '/><path d="M13.500 26h5"' + W + '/>'],
  ['카페', 'https://cafe.naver.com/likeusstock', '#6B4A2F', '<path d="M7 12h15v7a6 6 0 0 1-6 6h-3a6 6 0 0 1-6-6zM22 14h2a3 3 0 0 1 0 6h-2M11 5v3M16 5v3"' + W + '/>'],
  ['스레드', 'https://www.threads.com/@lega_value', '#39424E', '<path d="M9 7h14M9 25h14M11 7v18M21 7v18M11 11l10 3M11 15l10 3M11 19l10 3"' + W + '/>']];
/** 유튜브: 채널 번호에서 UC 를 뺀 것. 올린 영상 목록(UU…)을 공식 재생기로 연다 */
export const MINE = 'xgpU_0d-Pz1O2hPhERD_1w', TUBE = [['sJ6RuBiTVWRX156FVbeaGg', '슈카월드'], ['hlv4GSd7OQl3js-jkLOnFA', '삼프로TV'], ['C3yfxS5qC6PCwDzetUuEWg', '소수몽키']];
/** 바깥 사이트 바로가기: [이름, 무엇, 주소] */
export const GO = [
  ['디시 국내주식', '주식 갤러리 추천글', 'https://gall.dcinside.com/board/lists/?id=neostock&exception_mode=recommend'], ['디시 미국주식', '미국 주식 갤러리 추천글', 'https://gall.dcinside.com/mgallery/board/lists/?id=stockus&exception_mode=recommend'],
  ['네이버 증권', '많이 본 뉴스', 'https://finance.naver.com/news/news_list.naver?mode=RANK'], ['네이버 인기 검색', '많이 찾은 종목', 'https://finance.naver.com/sise/lastsearch2.naver'],
  ['뽐뿌 증권포럼', '새 글 모아 보기', 'https://www.ppomppu.co.kr/zboard/zboard.php?id=stock'], ['레딧 월스트리트벳츠', '미국 인기글', 'https://www.reddit.com/r/wallstreetbets/hot/'],
  ['인베스팅닷컴', '지수·원자재·환율', 'https://kr.investing.com/'], ['핀비즈 지도', '미국장 전체 지도', 'https://finviz.com/map.ashx']];
const won = v => Math.round(v).toLocaleString('ko-KR'), dec = v => v.toLocaleString('ko-KR', { maximumFractionDigits: 2 }), sg = v => (v > 0 ? '+' : '') + v.toFixed(2) + '%', tn = v => v > 0 ? 'up' : v < 0 ? 'dn' : '';
/** 계산기: [번호, 이름, 설명, 칸 [id, 이름, 처음 값, 단위], 셈, 도움말] */
export const TOOLS = [
  ['avg', '물타기 계산기', '더 사면 평균 단가가 얼마?', [['p', '지금 평균 단가', '100', ''], ['n', '가진 수량', '10', '주'], ['q', '새로 살 가격', '80', ''], ['m', '새로 살 수량', '10', '주']], o => { if (!(o.n >= 0 && o.m >= 0 && o.n + o.m > 0 && o.p >= 0 && o.q > 0)) return null; const c = o.p * o.n + o.q * o.m, a = c / (o.n + o.m), r = (o.q / a - 1) * 100; return [['새 평균 단가', dec(a)], ['모두 산 금액', dec(c)], ['가진 수량', dec(o.n + o.m) + '주'], ['지금 수익률', sg(r), tn(r)], ['본전까지 올라야 할 폭', o.q < a ? sg((a / o.q - 1) * 100) : '이미 본전 위예요']]; }, '수수료와 세금, 환율은 넣지 않은 값이에요.'],
  ['goal', '목표 수익 계산기', '얼마가 되면 팔까?', [['p', '산 가격', '50', ''], ['n', '수량', '20', '주'], ['g', '목표 수익률', '15', '%'], ['l', '손절 기준', '7', '%']], o => { if (!(o.p > 0 && o.n > 0)) return null; const l = Math.abs(o.l); return [['목표 가격', dec(o.p * (1 + o.g / 100))], ['목표까지 벌 돈', '+' + dec(o.p * o.n * o.g / 100), 'up'], ['손절 가격', dec(o.p * (1 - l / 100))], ['손절하면 잃을 돈', '-' + dec(o.p * o.n * l / 100), 'dn'], ['손익비', l ? (o.g / l).toFixed(2) + '배' : '—']]; }, '손익비가 1보다 크면 벌 때가 잃을 때보다 커요. 앞날을 알려 주는 값은 아니에요.'],
  ['lev', '레버리지 셈하기', '2배·3배가 여러 날이면?', [['a', '첫날 등락', '10', '%'], ['b', '둘째 날 등락', '-10', '%'], ['x', '배수', '3', '배'], ['r', '되풀이', '5', '번']], o => { const k = Math.min(60, Math.max(1, Math.floor(o.r))), f = x => { let v = 1; for (let i = 0; i < k; i++) v *= Math.max(0, 1 + x * o.a / 100) * Math.max(0, 1 + x * o.b / 100); return (v - 1) * 100; }, u = f(1), l = f(o.x); return [['1배 상품', sg(u), tn(u)], [dec(o.x) + '배 상품', sg(l), tn(l)], ['단순히 ' + dec(o.x) + '배 한 값', sg(u * o.x), tn(u * o.x)], ['차이', sg(l - u * o.x), tn(l - u * o.x)]]; }, '오르내림이 되풀이되면 배수 상품은 조금씩 깎여요. 운용 보수는 넣지 않았어요.'],
  ['fx', '환율 포함 수익', '원화로는 얼마 벌었지?', [['p', '산 가격', '100', '$'], ['q', '지금 가격', '110', '$'], ['n', '수량', '10', '주'], ['a', '살 때 환율', '1400', '원'], ['b', '지금 환율', '1450', '원']], o => { if (!(o.p > 0 && o.q > 0 && o.n > 0 && o.a > 0 && o.b > 0)) return null; const s = o.p * o.n * o.a, e = o.q * o.n * o.b, r = (e / s - 1) * 100; return [['원화 수익', (e >= s ? '+' : '') + won(e - s) + '원', tn(e - s)], ['원화 수익률', sg(r), tn(r)], ['주가 덕분', sg((o.q / o.p - 1) * 100), tn(o.q - o.p)], ['환율 덕분', sg((o.b / o.a - 1) * 100), tn(o.b - o.a)]]; }, '환전 수수료와 양도소득세는 넣지 않았어요.']];

export function createMkt(ctx) {
  const { $, say, play, reduced } = ctx, el = $('#mkt'), S = {}, at = {}, bad = {}, busy = {};   // S: 받은 자료, at: 받은 시각, bad: 실패
  let on = false, live = false, exp = false, mk = 'us', big = false, pick = null, nf = 'stk', nn = 8, cf = 'kr', rk = 'vol', rm = 'us', lm = 'us', fs = 'buy', hw = '', hx = false, yt = '', list = [], made = false, timer = 0;
  const SRC = { q: [ctx.db && ctx.db + '/mkt/q.json', 45e3], fg: [ctx.db && ctx.db + '/mkt/fg.json', 5 * MIN], heat: ['/heat.json', 10 * MIN], news: ['/news.json', 10 * MIN], cal: ['/calendar.json', 60 * MIN], data: ['/data.json', 10 * MIN], com: [OWN('community.json'), 30 * MIN], rank: [OWN('rank.json'), 30 * MIN], issue: [OWN('issue.json'), 20 * MIN], blog: [OWN('blog.json'), 60 * MIN] };
  const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, B = (c, x, f) => { const b = h('button', c, x); b.type = 'button'; if (f) b.onclick = f; return b; };

  async function get(k) {
    const [u, ttl] = SRC[k]; if (!u || busy[k] || Date.now() - (at[k] || 0) < ttl) return; busy[k] = true; const first = !S[k];
    try {
      const c = new AbortController(), t = setTimeout(() => c.abort(), 12000), r = await fetch(u, { cache: 'no-cache', signal: c.signal, credentials: 'omit' }); clearTimeout(t); if (!r.ok) throw 0;
      const j = await r.json(); if (!j || typeof j !== 'object') throw 0; S[k] = j; bad[k] = false; at[k] = Date.now();
    } catch { bad[k] = true; at[k] = Date.now() - ttl + Math.min(ttl, 45e3); }   // 실패하면 45초 뒤에 다시
    finally { busy[k] = false; }
    if (k === 'news' || k === 'com') list = K.news(S.news, ctx.chk);
    if (live || first) draw(k);
  }
  const PART = { q: ['strip', 'ind'], fg: ['ind', 'mood'], data: ['ind', 'mood', 'bot'], cal: ['ind'], heat: ['heat'], news: ['news', 'com', 'issue'], com: ['com'], issue: ['issue'], blog: ['lega'], rank: ['rank', 'ind'] };
  const draw = k => { if (made) for (const p of PART[k]) R[p](); };
  const seen = () => on && document.visibilityState === 'visible' && ctx.shown();
  function tick() { live = seen(); if (live) for (const k in SRC) get(k); }
  const retry = k => { for (const x of [].concat(k)) { at[x] = 0; } tick(); };
  const wait = (box, k, t) => { box.replaceChildren(h('p', 'mk0', [].concat(k).every(x => bad[x]) ? t + ' 불러오지 못했어요.' : '불러오는 중…')); if ([].concat(k).every(x => bad[x])) box.append(B('sub', '다시 받기', () => { retry(k); say('다시 받아 볼게요'); })); };

  // ── 틀
  function make() {
    made = true; el.replaceChildren();
    const sec = (id, title) => { const s = h('section', 'mkc'); s.id = 'mk-' + id; if (title) { const t = h('h3', 'mkh', title); t.id = 'mkh-' + id; s.setAttribute('aria-labelledby', t.id); s.append(t); } el.append(s); return s; };
    /* 채널 바로가기: 글자 있는 단추 + 직접 그린 그림(상표 그림은 쓰지 않는다) */
    { const s = sec('my'); s.setAttribute('aria-label', '레버가치 채널 바로가기'); const g = h('div', 'mych'); for (const [n, u, c, d] of MY) { const a = h('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; const i = h('i'); i.style.background = c; i.innerHTML = '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; a.append(i, h('span', '', n)); g.append(a); } s.append(g); }
    { const s = sec('jump'), g = h('div', 'mkj'); s.setAttribute('aria-label', '빠른 메뉴'); for (const [n, f] of [['💬 토론방', () => ctx.talk.all()], ['🤖 신호봇', () => ctx.bot()], ['📺 새 소식', 'lega'], ['🔥 이슈', 'issue'], ['🗺️ 지도', 'heat'], ['📰 뉴스', 'news'], ['🌐 바깥 인기글', 'com'], ['▶️ 유튜브', 'yt'], ['📊 순위', 'rank'], ['📅 일정', () => { exp = true; R.ind(); go('ind'); }], ['🧮 계산기', 'tool']]) g.append(B('', n, () => { play('tap'); typeof f === 'string' ? go(f) : f(); })); s.append(g); }
    { const s = sec('strip'); s.setAttribute('aria-label', '지수와 환율과 코인'); const g = h('div', 'stp'); g.id = 'stp'; for (const [k, n, , , sym] of K.STRIP) { const b = B('', null, () => tap(k, sym)); b.dataset.k = k; b.append(h('small', '', n), h('b', '', '…'), h('i', '', ' ')); g.append(b); } const t = h('p', 'mks'); t.id = 'stt'; s.append(g, t); }
    { const s = sec('pop'); s.setAttribute('aria-label', '인기 종목'); const g = h('div', 'mkp'); g.append(h('span', '', '인기 종목')); for (const x of K.POPULAR) { const b = B('', null, () => ctx.openStock(x)); b.dataset.p = x; b.append(h('span', '', x)); b.setAttribute('aria-label', ctx.nameOf(x) + ' 모의투자 열기'); g.append(b); } s.append(g); }
    { const s = sec('ind'); s.setAttribute('aria-label', '지표 요약'); const b = B('mind', null, () => { exp = !exp; play('tap'); R.ind(); }); b.id = 'indb'; const m = h('div', 'indx'); m.id = 'indx'; b.setAttribute('aria-controls', 'indx'); s.append(b, m); }
    { const s = sec('bot'); s.setAttribute('aria-label', '저점매수 신호봇 순위'); const u = h('div'); u.id = 'bot5'; s.append(u); }
    { const s = sec('talk'); s.setAttribute('aria-label', '주식 토론방'); const u = h('div'); u.id = 'tk3'; s.append(u); }
    { const s = sec('lega', '📺 레버가치 새 소식'), u = h('div'); u.id = 'lgn'; s.append(u); }
    { const s = sec('issue', '🔥 지금 이슈'); const u = h('div'); u.id = 'isl'; s.append(u); }
    { const s = sec('heat', '🗺️ 시장 히트맵'), t = h('div', 'mkt2'); for (const [k, n] of [['us', '🇺🇸 미국장'], ['kr', '🇰🇷 국장']]) { const b = B('', null, () => { mk = k; pick = null; R.heat(); }); b.dataset.h = k; b.append(h('span', '', n)); t.append(b); } s.firstChild.after(t); const hd = h('div', 'mkhd'); hd.append(s.firstChild, t); s.append(hd); const w = h('div'); w.id = 'heatw'; s.append(w); }
    { const s = sec('news', '📰 이슈 뉴스 · 공식 발표'), t = h('div', 'mkf'); t.id = 'nwf'; t.setAttribute('role', 'group'); t.setAttribute('aria-label', '뉴스 종류'); for (const [k, n] of K.NFILT) { const b = B('', null, () => { nf = k; nn = 8; R.news(); }); b.dataset.n = k; b.append(h('span', '', n)); t.append(b); } const u = h('div'); u.id = 'nwl'; s.append(t, u); }
    { const s = sec('com', '🔥 커뮤니티 인기글'), t = h('div', 'mkf'); t.id = 'cmf'; for (const [k, n] of [['kr', '뽐뿌 증권포럼'], ['rd', '레딧'], ['st', '스톡트윗'], ['hn', '해커뉴스 인기']]) { const b = B('', null, () => { cf = k; R.com(); }); b.dataset.c = k; b.append(h('span', '', n)); t.append(b); } const u = h('div'); u.id = 'cml'; s.append(t, u, h('p', 'mks', '외부 커뮤니티 글 · 주식개미 의견 아님 · 투자 권유 아님')); }
    { const s = sec('yt', '▶️ 주식 유튜브 새 영상'), t = h('div', 'mkf'), u = h('div'); t.id = 'ytf'; u.id = 'ytl'; for (const [k, n] of TUBE) { const b = B('', null, () => { play('tap'); yt = k; R.yt(true); }); b.dataset.y = k; b.append(h('span', '', n)); t.append(b); } s.append(t, u, h('p', 'mks', '유튜브 공식 재생기로 그 채널의 새 영상부터 보여 줘요 · 주식개미 의견 아님')); }
    { const s = sec('go', '🔗 자주 가는 곳'), g = h('div', 'mgo'); for (const [n, d, u] of GO) { const a = h('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.append(h('b', '', n), h('small', '', d)); g.append(a); } s.append(g, h('p', 'mks', '누르면 그 사이트가 새 창으로 열려요. 글을 가져가지 못하게 정한 곳은 제목을 옮기지 않고 길만 이어요.')); }
    { const s = sec('tool', '🧮 투자 계산기'), g = h('div', 'mtl'); for (const [k, n, d] of TOOLS) { const b = B('', null, () => { play('tap'); tool(k); }); b.append(h('b', '', n), h('small', '', d)); g.append(b); } s.append(g); }
    { const s = sec('rank'), t = h('div', 'mkf'); t.id = 'rkf'; s.setAttribute('aria-label', '거래량·거래대금·인기·외국인 순위'); for (const [k, n] of [['vol', '📊 거래량'], ['val', '💰 거래대금'], ['hot', '⭐ 인기·관심'], ['for', '🌏 외국인']]) { const b = B('', null, () => { rk = k; R.rank(); }); b.dataset.r = k; b.append(h('span', '', n)); t.append(b); } const u = h('div'); u.id = 'rkl'; s.append(t, u); }
    { const s = sec('mood'); const b = B('mmood', null, ctx.learn); b.id = 'moodb'; s.append(b); }
    el.append(h('p', 'mks end', '공부와 재미를 위한 자료예요. 늦거나 빠질 수 있어요. 투자 권유가 아니에요.'));
    for (const k in R) R[k]();
    new ResizeObserver(() => { const w = $('#heatw').clientWidth; if (w && w !== make.w) { make.w = w; R.heat(); } }).observe($('#heatw'));
  }
  const go = id => { const e = $('#mk-' + id), p = $('#signal'); if (e) p.scrollTo({ top: p.scrollTop + e.getBoundingClientRect().top - p.getBoundingClientRect().top - 8, behavior: reduced ? 'auto' : 'smooth' }); };
  /** 계산기: 내 숫자만 셈한다. 어디로도 보내지 않는다 */
  function tool(k) {
    const T = TOOLS.find(t => t[0] === k), F = T[3]; ctx.modal(T[1], '<div class="tcal">' + F.map(([i, n, v, u]) => '<label><span>' + n + '</span><input id="tc-' + i + '" inputmode="decimal" value="' + v + '" maxlength="14"><em>' + u + '</em></label>').join('') + '</div><div class="tcr" id="tcr" role="status"></div><p class="tiny">' + T[5] + '</p>');
    const run = () => { const o = {}; let ok = true; for (const [i] of F) { const v = Number(String($('#tc-' + i).value).replace(/,/g, '')); if (!Number.isFinite(v) || $('#tc-' + i).value.trim() === '') ok = false; o[i] = v; } const r = ok ? T[4](o) : null; $('#tcr').replaceChildren(...(r ? r.map(([n, v, t]) => { const d = h('div'); const b = h('b', '', v); if (t) b.dataset.t = t; d.append(h('span', '', n), b); return d; }) : [h('p', 'mk0', '숫자를 모두 넣어 주세요.')])); };
    for (const [i] of F) $('#tc-' + i).oninput = run; run();
  }
  const frame = (id, n) => { const f = h('iframe', 'ytb'); f.src = 'https://www.youtube-nocookie.com/embed/videoseries?list=UU' + id + '&rel=0&playsinline=1'; f.title = n + ' 새 영상'; f.allow = 'encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.loading = 'lazy'; f.referrerPolicy = 'strict-origin-when-cross-origin'; return f; };
  const tube = (id, n) => { const b = B('ytp', null, () => { play('tap'); b.replaceWith(frame(id, n)); }); b.innerHTML = '<svg viewBox="0 0 48 48" width="52" height="52" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="#E5322D"/><path d="M19 15v18l15-9z" fill="#fff"/></svg>'; b.append(h('b', '', n), h('small', '', '누르면 바로 재생돼요')); return b; };
  function tap(k, sym) { play('tap'); if (!sym) return say(K.FULL[k] + ' · 보기만 하는 지표예요. 모의투자로 사고팔 수는 없어요'); if (ctx.openStock(sym)) say(K.FULL[k] + ' 움직임을 따라가는 ' + ctx.nameOf(sym) + ' 창이에요'); }

  // ── 부분 그리기
  const seg = (box, a, v) => box.querySelectorAll('button').forEach(b => { const y = b.dataset[a] === v; b.classList.toggle('on', y); b.setAttribute('aria-pressed', String(y)); });
  const Q = () => { const o = {}; if (S.q) for (const k of [...K.STRIP.map(x => x[0]), 'TNX']) o[k] = K.quote(S.q[k]); return o; };
  const pair = (L, v, a, f) => { const t = h('div', 'mkf sm'); for (const [k, n] of L) { const b = B(v === k ? 'on' : '', null, () => f(k)); b.dataset[a] = k; b.setAttribute('aria-pressed', String(v === k)); b.append(h('span', '', n)); t.append(b); } return t; }, cn = {};
  const comps = L => { const g = h('div', 'mcmp'); for (const [k, x, why] of L) { const r = h('div', 'mcr'), i = h('i'); i.style.setProperty('--w', x + '%'); i.dataset.t = x >= 55 ? 'up' : x < 45 ? 'dn' : ''; r.append(h('span', '', k), i, h('b', '', Math.round(x) + '')); if (why) r.append(h('small', '', why)); g.append(r); } return g; };
  /** 레버가치 공탐지수: 게임이 스스로 만든 참고 지표. 계산은 tools/ant2_fetch.py 의 greed */
  function lgBox() {
    const s = h('div', 'mblk'), d = h('div', 'mbt'), q = K.lgOf(S.rank, lm); s.id = 'lgb'; d.append(h('b', '', '레버가치 공탐지수'), h('small', '', q ? q.day + ' 종가 기준' : '')); s.append(d, pair([['us', '🇺🇸 미국장'], ['kr', '🇰🇷 국장']], lm, 'l', k => { lm = k; $('#lgb').replaceWith(lgBox()); }));
    if (!q) { s.append(h('p', 'mk0', '자료를 모으는 중이에요. 모이면 저절로 나와요.')); return s; }
    const v = h('div', 'lgv'), g = h('i', 'mg'), u = h('u'); u.style.left = Math.max(3, Math.min(97, q.s)) + '%'; g.append(u); v.append(h('strong', '', Math.round(q.s) + ''), h('b', '', q.name), g); s.append(v); if (q.was.length) s.append(h('p', 'mks', q.was.map(x => x[0] + ' ' + Math.round(x[1])).join(' · '))); s.append(comps(q.comps), h('p', 'mks', '레버리지 상품으로 돈이 몰리는지, 오르는 종목이 넓은지를 다섯 가지로 재서 똑같이 평균 낸 주식개미만의 지표예요. 0은 공포, 100은 탐욕. 사고팔 때를 알려 주는 값이 아니에요.')); return s;
  }
  /** 외국인 매매: 종목별 금액은 열쇠 없이 받을 곳이 없어 공식 화면으로 잇고, 모아 둔 기사 가운데 관련 글만 보여 준다 */
  function foreign(w) {
    w.append(pair([['buy', '많이 산 쪽'], ['sell', '많이 판 쪽']], fs, 'f', k => { fs = k; R.rank(); }), h('p', 'mk0', '국장 외국인 매매 금액은 거래소와 증권사가 허락한 곳에만 줘서 주식개미 안에 표로 싣지 못해요. 아래 단추를 누르면 순위 화면이 새 창으로 열려요.'));
    for (const [n, m] of [['코스피', '01'], ['코스닥', '02']]) { const a = h('a', 'sub wide fgo', '외국인 ' + (fs === 'buy' ? '순매수' : '순매도') + ' 상위 · ' + n + ' (네이버 증권) ↗'); a.href = 'https://finance.naver.com/sise/sise_deal_rank.naver?sosok=' + m + '&investor_gubun=9000&type=' + fs; a.target = '_blank'; a.rel = 'noopener noreferrer'; w.append(a); }
    const L = K.foreignOf(list, fs).slice(0, 4); if (L.length) { w.append(h('b', 'hst', '관련 기사')); for (const i of L) w.append(row(i)); }
  }
  const R = {
    /** 주식 토론방: 지금 뜨거운 글 셋. 누르면 그 글이, 모두 보기를 누르면 광장 게시판이 열린다 */
    talk() {
      const w = $('#tk3'), L = ctx.talk.hot(3); w.replaceChildren(); $('#mk-talk').hidden = !L.length; if (!L.length) return; const hd = B('bhd', null, () => ctx.talk.all()); hd.append(h('b', '', '💬 지금 뜨거운 토론'), h('small', '', '토론방 가기 ›')); w.append(hd);
      for (const p of L) { const b = B('tkr', null, () => { play('tap'); ctx.talk.view(p.id); }), i = h('span', 'av'), t = h('span', 't'), l = p.com[p.com.length - 1]; i.innerHTML = p.face; t.append(h('b', '', p.text), h('small', '', p.who + ' · 댓글 ' + p.com.length + ' · ♥ ' + p.like)); if (l) t.append(h('em', '', l.who + ': ' + l.text)); b.append(i, t); w.append(b); }
      w.append(h('p', 'mks', '봇 식구들이 시세와 기사를 보고 나누는 이야기예요 · 나도 댓글을 달 수 있어요 · 투자 권유 아님'));
    },
    strip() {
      const q = Q(); for (const [k, n, d, pre] of K.STRIP) { const b = el.querySelector('[data-k="' + k + '"]'), v = q[k], [, x, y] = b.children; x.textContent = v ? K.fmt(v.p, d, pre) : S.q || bad.q || !SRC.q[0] ? '—' : '…'; y.textContent = v ? K.pct(v.chg) : ' '; b.dataset.t = v ? K.tone(v.chg) : ''; b.setAttribute('aria-label', K.FULL[k] + ' ' + (v ? x.textContent + ', 전일보다 ' + y.textContent + (v.ts ? ', ' + K.stamp(v.ts) + ' 기준' : '') : '값 없음')); }
      const t = $('#stt'), l = K.stampLine(q); t.textContent = l ? '지연·전일 종가일 수 있음 · ' + l + ' 기준' : bad.q || !SRC.q[0] ? '지금 값을 받지 못했어요. 연결되면 저절로 나와요.' : '값을 받는 중…';
    },
    ind() {
      const q = Q(), f = K.fearGreed(S.fg, S.data?.market), lg = K.lgOf(S.rank, 'us'), E = K.events(S.cal), b = $('#indb'), m = $('#indx'), e = E[0]; b.setAttribute('aria-expanded', String(exp)); b.replaceChildren();
      const cell = (n, v, t) => { const s = h('span', 'c'); s.append(h('small', '', n)); const x = h('b', '', v); if (t) x.dataset.t = t; s.append(x); return s; }, g = h('span', 'indg');
      const sn = s => s.replace('극단적 ', '극 '); g.append(cell('공포·탐욕', f ? Math.round(f.s) + ' ' + sn(f.name) : '—'), cell('레버가치', lg ? Math.round(lg.s) + ' ' + sn(lg.name) : '—'), cell('VIX', q.VIX ? q.VIX.p.toFixed(1) : '—', K.tone(q.VIX?.chg)), cell('미 10년물', q.TNX ? q.TNX.p.toFixed(2) + '%' : '—', K.tone(q.TNX?.chg))); b.append(g);
      const r = h('span', 'indc'); if (e) { r.append(h('em', e.left <= 3 ? 'soon' : '', e.dd), h('span', '', '📅 ' + e.when + ' ' + e.n)); } else r.append(h('span', '', bad.cal ? '📅 일정을 불러오지 못했어요' : S.cal ? '📅 등록된 일정이 아직 없어요' : '📅 일정을 불러오는 중…')); r.append(h('i', 'arr', exp ? '접기 ▴' : '자세히 ▾')); b.append(r);
      m.hidden = !exp; if (!exp) return; m.replaceChildren();
      m.append(lgBox());
      const blk = (t, when) => { const s = h('div', 'mblk'), d = h('div', 'mbt'); d.append(h('b', '', t), h('small', '', when)); s.append(d); m.append(s); return s; };
      { const s = blk('공포·탐욕 지수', !f ? '' : f.when ? '기준 ' + K.stamp(f.when) + ' KST' : f.day.slice(5).replace('-', '/') + ' 종가 기준'); if (f) { const v = Math.max(0, Math.min(100, f.s)), a = Math.PI * (1 - v / 100), x = 60 + 44 * Math.cos(a), y = 58 - 44 * Math.sin(a), w = h('div', 'fgw'), arc = (p, r, c) => { const P = t => { const z = Math.PI * (1 - t / 100); return (60 + 48 * Math.cos(z)).toFixed(1) + ' ' + (58 - 48 * Math.sin(z)).toFixed(1); }; return '<path d="M' + P(p) + 'A48 48 0 0 1 ' + P(r) + '" stroke="' + c + '"/>'; }; w.innerHTML = '<svg viewBox="0 0 120 66" role="img" aria-label="공포 탐욕 지수 ' + Math.round(v) + '"><g fill="none" stroke-width="13">' + arc(0, 24.4, '#2a62d8') + arc(25.4, 44.4, '#7fa3ea') + arc(45.4, 54.6, '#cdbf9f') + arc(55.6, 74.6, '#ee9a86') + arc(75.6, 100, '#d92f43') + '</g><path d="M60 58L' + x.toFixed(1) + ' ' + y.toFixed(1) + '" stroke="#2b2118" stroke-width="3.5" stroke-linecap="round"/><circle cx="60" cy="58" r="5" fill="#2b2118"/></svg>'; const d = h('div', 'fgv'); d.append(h('strong', '', Math.round(f.s) + ''), h('b', '', f.name)); w.append(d); s.append(w); if (f.was.length) s.append(h('p', 'mks', f.was.map(x => x[0] + ' ' + Math.round(x[1])).join(' · '))); if (f.comps.length) { s.append(comps(f.comps), h('p', 'mks', '구성요소는 ' + (f.compDay ? f.compDay.slice(5).replace('-', '/') + ' 종가 기준' : '지난 종가 기준') + ' · 0은 공포, 100은 탐욕')); } } else s.append(h('p', 'mk0', '지금은 값을 받지 못했어요.')); }
      const one = (t, v, txt, note, pre) => { const s = blk(t, v?.ts ? '기준 ' + K.stamp(v.ts) + ' KST' : ''); const p = h('p', 'mbig'); p.append(h('strong', '', v ? txt : '—')); if (v) { const x = h('b', '', '전일보다 ' + pre); x.dataset.t = K.tone(v.chg); p.append(x); } s.append(p, h('p', 'mnt', note)); };
      one('VIX · 변동성 지수', q.VIX, q.VIX?.p.toFixed(2), '20 아래면 평온, 30 위면 공포로 봐요.' + (q.VIX ? ' 지금은 ' + (q.VIX.p < 20 ? '평온한 편' : q.VIX.p <= 30 ? '조금 불안한 편' : '크게 불안한 편') + '이에요.' : ''), K.pct(q.VIX?.chg));
      one('미국 국채 10년물 금리', q.TNX, q.TNX ? q.TNX.p.toFixed(2) + '%' : '', '금리가 오르면 성장주에는 부담이 되기 쉬워요.', q.TNX?.diff == null ? '—' : (q.TNX.diff > 0 ? '+' : q.TNX.diff < 0 ? '−' : '') + Math.abs(q.TNX.diff).toFixed(3) + '%p');
      { const s = blk('주요 경제 일정', '한국 시각'); if (!E.length) s.append(h('p', 'mk0', '등록된 앞으로의 일정이 없어요.')); for (const x of E) { const r = h('div', 'mevr'), d = h('div'); d.append(h('b', '', x.n), h('small', '', x.when + (x.by ? ' · ' + x.by : ''))); r.append(h('em', x.left <= 3 ? 'soon' : '', x.dd), d); if (x.url) { const a = h('a', '', '공식'); a.href = x.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.setAttribute('aria-label', x.n + ' 공식 일정, 새 탭'); r.append(a); } s.append(r); } if (S.cal?.updated) s.append(h('p', 'mks', '사람이 ' + String(S.cal.updated).slice(0, 10) + '에 확인한 일정이라 바뀔 수 있어요.')); }
      m.append(h('p', 'mks', '모든 값은 늦거나 전일 종가일 수 있어요.'));
    },
    heat() {
      const w = $('#heatw'), rows = K.heatRows(S.heat, mk); seg($('#mk-heat .mkt2'), 'h', mk); if (!rows.length) return S.heat ? w.replaceChildren(h('p', 'mk0', '이 시장 자료가 아직 없어요.')) : wait(w, 'heat', '히트맵을');
      const W = w.clientWidth; if (!W) return; const room = $('#signal').clientHeight - 10 - (w.getBoundingClientRect().top - $('#mkt').getBoundingClientRect().top + $('#mkt').offsetTop), H = big ? Math.round(W < 520 ? W * 1.7 : W * .8) : Math.round(Math.max(88, Math.min(W * .56, room - 176))), dpr = Math.min(2.5, devicePixelRatio || 1);
      const cv = h('canvas'); cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px'; const c = cv.getContext('2d'), F = 'Pretendard,"Apple SD Gothic Neo","Noto Sans KR",sans-serif', L = K.heatLayout(rows, W, H, big ? .55 : 1); c.scale(dpr, dpr); c.fillStyle = '#2b2622'; c.fillRect(0, 0, W, H); c.textAlign = 'center'; c.textBaseline = 'middle';
      for (const g of L) {
        if (g.hd) { c.save(); c.beginPath(); c.rect(g.x, g.y, g.w - 2, g.hd); c.clip(); c.textAlign = 'left'; c.font = '800 10px ' + F; c.fillStyle = '#eadfcb'; c.fillText(g.g, g.x + 3, g.y + g.hd / 2 + 1); c.restore(); }
        for (const t of g.tiles) { if (t.w < 1.5 || t.h < 1.5) continue; c.fillStyle = K.heatColor(t.r.chg); c.fillRect(t.x, t.y, t.w, t.h); const n = mk === 'kr' ? t.r.n : t.r.k, bt = big && K.heatText(n, t.w, t.h), f = big ? 0 : K.heatFont(n, t.w, t.h); if (bt) { const fz = bt.f, m2 = Math.max(8, Math.min(fz * .72, 11)), pc_ = K.pct(t.r.chg), sub = t.h > fz * bt.lines.length * 1.1 + m2 + 3 && t.w > m2 * 3.7, x = t.x + t.w / 2, tot = bt.lines.length * fz * 1.08 + (sub ? m2 * 1.15 : 0); let y = t.y + t.h / 2 - tot / 2 + fz * .56; c.fillStyle = '#fff'; c.font = '800 ' + fz + 'px ' + F; for (const s of bt.lines) { c.fillText(s, x, y); y += fz * 1.08; } if (sub) { c.font = '700 ' + m2 + 'px ' + F; c.fillText(pc_, x, y - fz * .56 + m2 * .62); } } else if (f) { const two = t.h > f * 2.2 && f * .64 >= 8, x = t.x + t.w / 2, y = t.y + t.h / 2; c.fillStyle = '#fff'; c.font = '800 ' + f + 'px ' + F; c.fillText(n, x, y - (two ? f * .4 : 0)); if (two) { c.font = '700 ' + f * .64 + 'px ' + F; c.fillText(K.pct(t.r.chg), x, y + f * .6); } } if (pick === t.r.k) { c.strokeStyle = '#ffd34d'; c.lineWidth = 2.5; c.strokeRect(t.x + 1, t.y + 1, t.w - 2, t.h - 2); } }
      }
      const up = rows.filter(r => r.chg > 0).length, dn = rows.filter(r => r.chg < 0).length; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', (mk === 'kr' ? '한국' : '미국') + ' 큰 회사 ' + rows.length + '개 가운데 오른 곳 ' + up + ', 내린 곳 ' + dn + '. 아래 목록 단추로 하나씩 볼 수 있어요');
      cv.onclick = e => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, t = L.flatMap(g => g.tiles).find(t => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h); if (t) { pick = t.r.k; play('tap'); R.heat(); } };
      const P = rows.find(r => r.k === pick), line = h('div', 'htp'); line.setAttribute('role', 'status');
      if (P) { const s = K.symOf(P.k), t = h('span'), v = h('b', '', K.pct(P.chg)); v.dataset.t = K.tone(P.chg); t.append(h('b', '', P.n), ' ', v, h('small', '', mk === 'kr' ? K.fmt(P.p, 0) + '원' : '$' + K.fmt(P.p, 2))); line.append(t); if (ctx.scored(s)) { const a = h('a', 'mlk', '레버가치 점수 보기'); a.href = '/#s=' + encodeURIComponent(s); a.target = '_blank'; a.rel = 'noopener'; line.append(a); } if (ctx.has(s)) line.append(B('mlk', '모의투자', () => ctx.openStock(s))); }  line.hidden = !P;
      const ft = h('div', 'hft'); ft.append(h('small', '', big ? '칸 크기는 시가총액 순서(작은 회사 이름도 보이게 차이를 줄였어요), 빨강 오름 · 파랑 내림. 야후 파이낸스 시세(지연·종가 포함) · 기준 ' + (K.stamp(S.heat.updated) || '확인 못 함') + ' KST' : '칸을 누르면 등락 · 야후 파이낸스 · 기준 ' + (K.stamp(S.heat.updated) || '확인 못 함')), B('sub', big ? '작게' : '크게 보기', () => { big = !big; R.heat(); })); w.replaceChildren(cv, line, ft); if (big) { const X = K.sectors(rows), mx = Math.max(1, ...X.map(q => Math.abs(q.chg))), s = h('div', 'hsec'); s.append(h('b', 'hst', '분야별 평균 등락')); for (const q of X) { const r = h('div', 'hsr'), i = h('i'), v = h('b', '', K.pct(q.chg)); i.style.setProperty('--w', Math.max(3, Math.abs(q.chg) / mx * 100) + '%'); i.dataset.t = v.dataset.t = K.tone(q.chg); r.append(h('span', '', q.g), i, v, h('small', '', '오름 ' + q.up + ' · 내림 ' + q.dn)); s.append(r); } s.append(h('p', 'mks', '이 지도에 있는 회사만, 시가총액이 클수록 무겁게 센 평균이에요.')); w.append(s); }
    },
    bot() {
      const w = $('#bot5'), D = K.sigBoard(S.data); w.replaceChildren(); const hd = h('button', 'bhd'); hd.type = 'button'; hd.onclick = () => ctx.bot(); hd.append(h('b', '', '🤖 저점매수 신호봇 순위'), h('small', '', D ? D.day.slice(5).replace('-', '/') + ' 종가 ›' : '모두 보기 ›')); w.append(hd); if (!D) { w.append(h('p', 'mk0', bad.data ? '신호봇 자료를 불러오지 못했어요.' : '불러오는 중…')); return; }
      const L = D.rows.filter(r => r.box === 'signals').slice(0, 5); if (!L.length) { w.append(h('p', 'mk0', '오늘은 신호가 켜진 종목이 없어요.')); return; } const g = h('div', 'b5'); L.forEach((r, i) => { const b = B('', null, () => ctx.bot()), t = h('b', 'gb', r.g); t.style.setProperty('--g', K.GCOL[r.g]); b.append(h('i', '', i + 1 + ''), t, h('span', '', r.n), h('em', '', r.s.toFixed(1))); b.setAttribute('aria-label', (i + 1) + '위 ' + r.n + ' ' + r.g + '등급 ' + r.s.toFixed(1) + '점'); g.append(b); }); w.append(g, h('p', 'mks', '신호 ' + D.count.signals + ' · 문턱 ' + D.count.near + ' · 보류 ' + D.count.hold + ' · 매수 권유가 아니에요'));
    },
    /** 내 유튜브(공식 재생기, 누를 때만 불러온다) + 내 블로그 새 글 */
    lega() {
      const w = $('#lgn'), P = Array.isArray(S.blog?.items) ? S.blog.items.filter(i => i && typeof i.t === 'string' && /^https:\/\/blog\.naver\.com\/leverage_expert\/\d+$/.test(i.l) && !isNaN(Date.parse(i.d))) : []; if (!w.firstChild) w.append(tube(MINE, '레버가치 유튜브 최신 영상'), h('div', 'blg')); const g = w.lastChild; g.replaceChildren();
      for (const i of P.slice(0, 4)) g.append(row({ t: i.t, l: i.l, d: Date.parse(i.d), pub: '블로그', tk: '', co: '', en: false })); const a = h('a', 'sub wide fgo', P.length ? '블로그 글 모두 보기 ↗' : '레버가치 블로그 새 글 보기 ↗'); a.href = MY[3][1]; a.target = '_blank'; a.rel = 'noopener noreferrer'; g.append(a);
    },
    yt(go_) { seg($('#ytf'), 'y', yt); const w = $('#ytl'); if (!yt) { w.replaceChildren(h('p', 'mk0', '채널을 누르면 새 영상이 나와요.')); return; } if (go_) { const T = TUBE.find(t => t[0] === yt); w.replaceChildren(frame(T[0], T[1])); } },
    issue() {
      const w = $('#isl'); w.replaceChildren(); const H = K.hotWords(list), T = K.trendsOf(S.issue, ctx.chk); if (!H.length && !T.length) { w.append(h('p', 'mk0', S.news || bad.news ? '새 이슈를 모으는 중이에요. 모이면 저절로 나와요.' : '불러오는 중…')); return; }
      if (H.length) { const g = h('div', 'hw'); w.append(h('b', 'hst', '증시 기사에 많이 나온 말')); if (hw && !H.some(q => q.w === hw)) hw = ''; for (const q of H) { const b = B(q.w === hw ? 'on' : '', null, () => { play('tap'); hw = hw === q.w ? '' : q.w; R.issue(); }); b.append(h('span', '', q.w), h('small', '', q.n + '')); b.setAttribute('aria-pressed', String(q.w === hw)); g.append(b); } w.append(g); const q = H.find(x => x.w === hw); if (q) for (const i of q.l.slice(0, 5)) w.append(row(i)); }
      if (T.length) { w.append(h('b', 'hst', '지금 많이 찾는 말')); const o = h('ol', 'tnd'); T.slice(0, hx ? 15 : 6).forEach((t, i) => { const a = h('a'); a.href = t.l; a.target = '_blank'; a.rel = 'noopener noreferrer'; const d = h('span'); d.append(h('b', '', t.w), h('small', '', t.t || '검색 결과 보기')); a.append(h('i', '', i + 1 + ''), d, h('em', '', t.n)); const l = h('li'); l.append(a); o.append(l); }); w.append(o); if (T.length > 6) w.append(B('sub wide', hx ? '접기' : '15위까지 보기', () => { hx = !hx; R.issue(); })); w.append(h('p', 'mks', '구글이 공개한 한국 인기 검색어예요 · ' + (K.stamp(S.issue.updated) || '') + ' KST 수집')); }
    },
    news() {
      const w = $('#nwl'); seg($('#nwf'), 'n', nf); if (!S.news) return wait(w, 'news', '뉴스를'); const L = list.filter(i => nf === 'all' || i.g === nf); w.replaceChildren();
      if (!L.length) w.append(h('p', 'mk0', '이 구분에는 지금 새 글이 없어요.')); for (const i of L.slice(0, nn)) w.append(row(i));
      if (L.length > nn) w.append(B('sub wide', '더 보기 · ' + (L.length - nn) + '건 남음', () => { nn += 8; R.news(); })); w.append(h('p', 'mks', '제목과 원문 링크만 보여 줘요. 마지막 수집 ' + (K.stamp(S.news.updated) || '확인 못 함') + ' KST')); pump();
    },
    com() {
      const w = $('#cml'), A = { kr: K.ppomppuOf(S.com, ctx.chk), rd: K.redditOf(list, S.com, ctx.chk), st: list.filter(i => i.s === 'st'), hn: K.hackerOf(S.com, ctx.chk) }; w.replaceChildren();
      if (!S.news && !S.com) return wait(w, ['news', 'com'], '글을'); for (const k in A) $('#cmf [data-c=' + k + ']').hidden = !A[k].length; const c = A[cf]?.length ? cf : Object.keys(A).find(k => A[k].length) || 'st'; seg($('#cmf'), 'c', c); const L = A[c], n = cn[c] || 5;   // 지금 글이 있는 곳만 단추를 보인다
      if (!L.length) w.append(h('p', 'mk0', '지금 보여 줄 새 글이 없어요. 새로 모이면 저절로 나와요.')); for (const i of L.slice(0, n)) w.append(row(i));
      if (L.length > n) w.append(B('sub wide', '더 보기 · ' + (L.length - n) + '건 남음', () => { cn[c] = n + 5; R.com(); }));
      const why = { kr: '뽐뿌가 공개한 새 글 목록이에요.', hn: '미국 IT 커뮤니티 해커뉴스에서 지난 7일 추천을 많이 받은 증시·기술주 글이에요.', st: '미국 투자 커뮤니티 스톡트윗의 종목별 글이에요.', rd: '' }[c]; w.append(h('p', 'mks', why + ' 디시·클리앙·토스·네이버는 약관이나 설정으로 자동 수집을 막아 두어 싣지 않아요.')); pump();
    },
    rank() {
      const w = $('#rkl'); seg($('#rkf'), 'r', rk); w.replaceChildren(); if (rk === 'for') return foreign(w); if (!S.rank && !bad.rank) return wait(w, 'rank', '순위를'); const q = K.rankOf(S.rank, rk, rm);
      w.append(pair([['us', '🇺🇸 미국'], ['kr', '🇰🇷 국장']], rm, 'm', k => { rm = k; R.rank(); }));
      if (!q.list.length) { w.append(h('p', 'mk0', '준비 중이에요. 자료가 모이면 저절로 나와요.')); return; }
      q.list.forEach((r, i) => { const kr = /\.K[SQ]$/.test(r.s), ok = ctx.has(r.s), b = B('rkr', null, () => ok ? ctx.openStock(r.s) : say('모의투자에 없는 종목이에요')), n = h('span', 'n'), v = h('span', 'v'), c = h('small', '', K.pct(r.chg)), more = rk === 'val' ? K.valText(r.v * r.p, kr) : rk === 'hot' ? (r.x ? '평소의 ' + (r.x >= 10 ? Math.round(r.x) : r.x.toFixed(1)) + '배' : '') : r.v ? K.volText(r.v) : ''; n.append(h('b', '', ok ? ctx.nameOf(r.s) : r.t || r.s), h('small', '', r.s.replace(/\.K[SQ]$/, '') + (more ? ' · ' + more : ''))); c.dataset.t = K.tone(r.chg); v.append(h('b', '', r.p == null ? '—' : kr ? K.fmt(r.p, 0) + '원' : '$' + K.fmt(r.p, 2)), c); b.append(h('i', '', String(i + 1)), n, v); w.append(b); });
      w.append(h('p', 'mks', rk === 'hot' ? rm === 'us' ? '미국 투자 커뮤니티 스톡트윗에서 많이 이야기하는 순서' + (q.at ? ' · 기준 ' + K.stamp(q.at) + ' KST' : '') + ' · 참고용' : '국장은 공개된 인기 순위가 없어서, 끝난 하루의 거래량이 지난 20일 평균보다 크게 늘어난 순서로 보여 줘요 · 거래대금 50억 원 이상 · 참고용' : '주식개미 목록의 ' + (rm === 'kr' ? '한국' : '미국') + ' 종목 가운데 · ' + q.day + (q.open && ctx.openNow(rm) ? ' 장중' : ' 하루') + (rk === 'val' ? ' 거래대금(종가 × 거래량, 대략)' : ' 거래량') + (q.at ? ' · ' + K.stamp(q.at) + ' 수집' : '') + ' · 공개 데이터 기준 참고용'));
    },
    mood() { const f = K.fearGreed(S.fg, S.data?.market), b = $('#moodb'); b.replaceChildren(h('b', '', '오늘의 시장 분위기 ' + (f ? Math.round(f.s) + ' · ' + f.name : '확인 못 함'))); if (f) { const g = h('i', 'mg'), d = h('u'); d.style.left = Math.max(3, Math.min(97, f.s)) + '%'; g.append(d); b.append(g); } b.append(h('small', '', '뜻 배우기 ›')); }
  };

  // ── 글 한 줄과 자동 번역(루트 사이트와 같은 저장 칸 lgnk1). 화면에 보이는 것만 하나씩, 한 번 막히면 멈춘다
  let KO = {}, miss = 0, stop = false, going = false; try { const v = JSON.parse(localStorage.getItem('lgnk1') || '{}'); if (v && typeof v === 'object' && !Array.isArray(v)) KO = v; } catch { /* 저장 칸이 없으면 이번에만 */ }
  const koOf = i => typeof KO[i.l] === 'string' ? KO[i.l].slice(0, 400) : '';
  function row(i) {
    const a = h('a', 'mnw'); a.href = i.l; a.target = '_blank'; a.rel = 'noopener noreferrer'; a.__i = i; const ko = i.en ? koOf(i) : ''; a.append(h('b', '', ko ? K.koTitle(i, ko) : i.t)); const m = h('small'); m.append(h('em', '', i.tk ? i.tk.replace(/\.K[SQ]$/, '') : i.pub.replace(/ [♥].*/, '')), (i.co && i.s === 'dart' ? i.co + ' · ' : '') + (i.tk && i.pub && !/봇 종목/.test(i.pub) ? i.pub.slice(0, 26) + ' · ' : '') + K.stamp(i.d) + (i.n ? ' · 추천 ' + i.n : '')); a.append(m); return a;
  }
  const inView = e => { const r = e.getBoundingClientRect(), p = $('#signal').getBoundingClientRect(); return r.height && r.bottom > p.top - 40 && r.top < p.bottom + 120; };
  async function pump() {
    if (going || stop) return; going = true;
    try {
      for (let n = 0; n < 40 && seen() && !stop; n++) {
        const a = [...el.querySelectorAll('.mnw')].find(e => e.__i.en && !koOf(e.__i) && !e.__no && inView(e)); if (!a) break; const i = a.__i;
        try {
          const r = await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=ko&dt=t&q=' + encodeURIComponent(K.forKo(i.t))); if (!r.ok) throw 0; miss = 0; const j = await r.json(), ko = (Array.isArray(j?.[0]) ? j[0] : []).map(x => x?.[0] || '').join('').trim();
          if (!ko || ko === i.t || ko.length > 400) { a.__no = true; continue; } KO[i.l] = ko; try { const ks = Object.keys(KO); if (ks.length > 150) ks.slice(0, ks.length - 150).forEach(k => delete KO[k]); localStorage.setItem('lgnk1', JSON.stringify(KO)); } catch { /* 이번에만 기억 */ }
          el.querySelectorAll('.mnw').forEach(e => { if (e.__i.l === i.l) e.replaceWith(row(i)); });
        } catch { stop = true; if (++miss < 4) setTimeout(() => { stop = false; pump(); }, miss * 20000); }
        await new Promise(q => setTimeout(q, 200));
      }
    } finally { going = false; }
  }
  { let t = 0; $('#signal').addEventListener('scroll', () => { if (!on) return; clearTimeout(t); t = setTimeout(pump, 250); }, { passive: true }); }
  document.addEventListener('visibilitychange', tick);
  return {
    talk() { if (made) R.talk(); },
    open() { on = true; if (!made) make(); else R.heat(); ctx.talk.ready(); R.talk(); tick(); clearInterval(timer); timer = setInterval(tick, 5000); },
    close() { on = live = false; clearInterval(timer); },
    /** 종목 창의 관련 뉴스. 받아 둔 것이 있으면 그것을 쓴다 */
    async newsFor(sym) { if (!S.news && !bad.news) await get('news'); return K.newsFor(list, sym, ctx.nameOf(sym)).map(i => ({ ...i, ko: i.en ? koOf(i) : '' })); },
    state: () => ({ on, live, bad: { ...bad }, got: Object.keys(S), n: list.length, stop })
  };
}
