// 시장 탭 › 신호: 저점매수 신호봇이 매긴 등급표. 루트 data.json 을 읽기만 한다(등급·점수·설명은 봇이 쓴 그대로).
// 순위 → 누르면 점수 네 칸 · 쉬운 설명 · 원문. 성적표는 좋은 것만 고르지 않고 전체 평균을 그대로 적는다.
import * as K from '../../shared/mkt.js?v=m2-22';
export const SITE = 'https://levergachi.github.io/', BOT = 'https://t.me/lever_stock_bot?start=web';
const BOX = { signals: ['신호', '네 가지 조건이 모두 켜진 종목이에요'], near: ['문턱', '한 가지만 더 채우면 신호가 돼요'], hold: ['보류', '조건은 맞지만 봇이 알림을 미루고 있어요'] };
/** ctx: { $, el, data:()=>data.json, reload(), modal, close, say, play, has(sym), openStock(sym) } */
export function createSigbot(ctx) {
  const { el } = ctx; let box = 'signals', kind = 'all', sort = 's', q = '', n = 20;
  const h = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, B = (c, x, f) => { const b = h('button', c, x); b.type = 'button'; if (f) b.onclick = f; return b; }, A = (c, x, u) => { const a = h('a', c, x); a.href = u; a.target = '_blank'; a.rel = 'noopener noreferrer'; return a; };
  const price = r => r.p == null ? '' : /\.K[SQ]$/.test(r.t) ? Math.round(r.p).toLocaleString('ko-KR') + '원' : '$' + r.p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), code = r => r.t.replace(/\.K[SQ]$/, ''), web = r => SITE + '#s=' + encodeURIComponent(r.t), badge = (g, c = 'gb') => { const b = h('b', c, g); b.style.setProperty('--g', K.GCOL[g]); return b; };
  const seg = (L, v, f, c = 'mkf') => { const t = h('div', c); for (const [k, x] of L) { const b = B(k === v ? 'on' : '', null, () => { ctx.play('tap'); f(k); }); b.append(h('span', '', x)); b.setAttribute('aria-pressed', String(k === v)); t.append(b); } return t; };
  function detail(r) {
    ctx.play('tap'); ctx.modal(r.n, '<div id="sgd"></div>'); const w = ctx.$('#sgd'), top = h('div', 'sgt'), t = h('div'); t.append(h('b', '', BOX[r.box][0] + ' · ' + r.k), h('small', '', code(r) + (price(r) ? ' · ' + price(r) : '') + (r.dd == null ? '' : ' · 고점보다 ' + r.dd + '%'))); const s = h('div', 'sgs'); s.append(h('strong', '', r.s.toFixed(1)), h('small', '', '/ 100점')); top.append(badge(r.g, 'gb big'), t, s); w.append(top);
    if (r.v) w.append(h('p', 'sgv', r.v)); if (r.x) w.append(h('p', 'sgx', r.x));
    const g = h('div', 'sgi'); r.it.forEach((i, k) => { const ok = r.ok[k], c = h('div', ok ? 'ok' : ''), bar = h('i'), u = h('u'), m = h('s'); u.style.width = Math.max(2, Math.min(100, i.v / i.m * 100)) + '%'; m.style.left = Math.min(100, i.p / i.m * 100) + '%'; bar.append(u, m); const hd = h('p'); hd.append(h('em', '', ok ? '통과' : '부족'), h('b', '', i.n), h('span', '', i.v.toFixed(1) + ' / ' + i.m)); c.append(hd, bar); if (i.d) c.append(h('small', '', i.d)); g.append(c); }); w.append(g, h('p', 'mks', '막대의 세로 줄이 통과 기준이에요. 봇이 ' + (ctx.data()?.market_date || '') + ' 종가로 매긴 점수예요.'));
    const a = h('div', 'row'); a.append(A('go', '웹에서 자세히 보기 ↗', web(r))); if (ctx.has(r.t)) a.append(B('sub', '모의투자로 연습', () => { ctx.close(); ctx.openStock(r.t); })); w.append(a, h('p', 'tiny', '참고 정보예요. 매수·매도 권유가 아니에요. 투자 판단과 책임은 본인에게 있어요.'));
  }
  function score(P, last) {
    ctx.play('tap'); ctx.modal('신호봇 성적표', '<div id="sgd"></div>'); const w = ctx.$('#sgd'), g = h('div', 'hnum'), one = (b, l, t) => { const d = h('div'), x = h('b', '', b); if (t) x.dataset.t = t; d.append(x, h('small', '', l)); g.append(d); }, pc = v => (v > 0 ? '+' : '') + v.toFixed(1) + '%';
    one(P.n + '개', '지금까지 신호'); one(pc(P.avg), '평균 수익률', P.avg > 0 ? 'up' : 'dn'); one(P.plus.toFixed(0) + '%', '플러스 비율'); if (P.spy != null) one(pc(P.spy), '같은 때 S&P 500', P.spy > 0 ? 'up' : 'dn'); w.append(h('p', '', P.from.replaceAll('-', '.') + '부터 나온 신호를 하나도 빼지 않고 계산한 값이에요. 신호가 나온 날 종가에 사서 지금까지 들고 있었다고 봐요.'), g);
    if (P.months.length) { w.append(h('b', 'hst', '달마다')); const mx = Math.max(5, ...P.months.map(m => Math.abs(m.avg))); for (const m of P.months) { const r = h('div', 'hsr'), i = h('i'), v = h('b', '', pc(m.avg)); i.style.setProperty('--w', Math.max(3, Math.abs(m.avg) / mx * 100) + '%'); i.dataset.t = v.dataset.t = m.avg > 0 ? 'up' : 'dn'; r.append(h('span', '', +m.m.slice(5) + '월'), i, v, h('small', '', m.n + '개' + (m.plus == null ? '' : ' · 플러스 ' + Math.round(m.plus) + '%'))); w.append(r); } }
    if (last.length) { w.append(h('b', 'hst', '최근 신호 기록')); for (const r of last) { const d = h('div', 'sgr mini'); const v = h('b', 'v', r.r == null ? '—' : pc(r.r)); v.dataset.t = r.r > 0 ? 'up' : r.r < 0 ? 'dn' : ''; const m = h('span', 'n'); m.append(h('b', '', r.n), h('small', '', r.d.slice(5).replace('-', '/') + ' · ' + r.st)); d.append(badge(r.g), m, v); w.append(d); } }
    w.append(A('sub wide fgo', '전체 기록 보기 ↗', SITE), h('p', 'tiny', '지난 성적이 앞날을 보장하지 않아요.'));
  }
  function render() {
    if (el.hidden) return; const D = K.sigBoard(ctx.data()); el.replaceChildren(); if (!D) { el.append(h('p', 'mk0', ctx.failed() ? '신호봇 자료를 불러오지 못했어요.' : '신호봇 자료를 불러오는 중…')); if (ctx.failed()) el.append(B('sub wide', '다시 불러오기', ctx.reload)); return; }
    const hd = h('div', 'sgh'), t = h('div'); t.append(h('b', '', '저점매수 신호봇'), h('small', '', D.day.slice(5).replace('-', '월 ') + '일 종가 · ' + (D.n ? D.n + '종목 검사 · ' : '') + '장이 끝나면 저절로 바뀌어요')); hd.append(t, A('sgb', '알림 받기', BOT)); el.append(hd);
    const c = h('div', 'sgc'); for (const k in BOX) { const b = B(k === box ? 'on' : '', null, () => { ctx.play('tap'); box = k; n = 20; render(); }); b.setAttribute('aria-pressed', String(k === box)); b.append(h('strong', '', D.count[k] + ''), h('span', '', BOX[k][0])); c.append(b); } el.append(c, h('p', 'mks', BOX[box][1]));
    const kinds = [...new Set(D.rows.map(r => r.k))]; if (kind !== 'all' && !kinds.includes(kind)) kind = 'all'; el.append(seg([['all', '전체'], ...kinds.map(k => [k, k])], kind, k => { kind = k; n = 20; render(); }));
    const f = h('div', 'sgf'), i = h('input'); i.type = 'search'; i.placeholder = '종목 찾기'; i.maxLength = 20; i.value = q; i.setAttribute('aria-label', '신호 종목 찾기'); i.oninput = () => { q = i.value; list(); }; f.append(i, B('sub', sort === 's' ? '등급순' : '많이 내린 순', () => { ctx.play('tap'); sort = sort === 's' ? 'dd' : 's'; render(); })); el.append(f); const L = h('div'); el.append(L);
    function list() {
      const s = q.trim().toUpperCase(); let R = D.rows.filter(r => r.box === box && (kind === 'all' || r.k === kind) && (!s || (r.t + ' ' + r.n).toUpperCase().includes(s))); if (sort === 'dd') R = R.slice().sort((a, b) => (a.dd ?? 0) - (b.dd ?? 0)); L.replaceChildren(); if (!R.length) L.append(h('p', 'mk0', s ? '이 칸에는 찾는 종목이 없어요.' : '지금은 해당하는 종목이 없어요.'));
      R.slice(0, n).forEach((r, k) => { const b = B('sgr', null, () => detail(r)), m = h('span', 'n'), v = h('span', 'v'), bar = h('i', 'sgp'), u = h('u'); u.style.width = Math.min(100, r.s) + '%'; u.style.background = K.GCOL[r.g]; bar.append(u); const nm = h('b', '', r.n); if (r.isNew) nm.append(h('em', '', 'NEW')); m.append(nm, h('small', '', code(r) + (price(r) ? ' · ' + price(r) : '') + (r.dd == null ? '' : ' · 고점보다 ' + r.dd + '%')), bar); v.append(h('b', '', r.s.toFixed(1)), h('small', '', '점')); b.append(h('i', 'rk', k + 1 + ''), badge(r.g), m, v); b.setAttribute('aria-label', (k + 1) + '위 ' + r.n + ' ' + r.g + '등급 ' + r.s.toFixed(1) + '점, 자세히'); L.append(b); });
      if (R.length > n) L.append(B('sub wide', '더 보기 · ' + (R.length - n) + '개 남음', () => { n += 20; list(); }));
    }
    list(); if (D.perf) { const p = D.perf, b = B('sgm', null, () => score(p, D.last)); b.append(h('b', '', '봇 성적표'), h('span', '', '신호 ' + p.n + '개 평균 ' + (p.avg > 0 ? '+' : '') + p.avg.toFixed(1) + '% · 플러스 ' + p.plus.toFixed(0) + '%'), h('small', '', '모두 보기 ›')); el.append(b); }
    el.append(A('sub wide fgo', '저점신호 웹페이지에서 더 보기 ↗', SITE), h('p', 'mks end', '등급과 점수는 신호봇이 매긴 참고 정보예요. 매수·매도 권유가 아니에요.'));
  }
  return { render };
}
