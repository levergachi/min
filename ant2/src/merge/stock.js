// 합친 판용 모의투자(src/stock.js 에서 옮김). 체결·정산 규칙은 그대로, 화면만 쉽게 바꿨다.
// 주식 탭: 달러 시드 모의투자 (실전 시드 = 실제 시세 · 일별 ×3 정산 / 연습 = 예시 시세, 원장 분리)
// 정규장: 접수 후 첫 유효 시세(30초) 체결 · 장외·주말: 종가 체결(즉시) 또는 예약 주문(다음 개장) — shared/orders.js
// 1단계: 평단 아파트·본전항(확정 7 ①) · 결근개미 기록(확정 7 ②) · ×3 정산(확정 2)을 도시 데이터에 연결한다.
import * as PF from '../../shared/portfolio.js?v=p2-9';
import * as O from '../../shared/orders.js?v=p2-9';
import * as S3 from '../../shared/settle3x.js?v=p2-9';
import * as AB from '../../shared/absence.js?v=p2-9';
import { judgeFill, usSession, usLastClose, ORDER_TTL } from '../../shared/market.js?v=p2-9';
import { brief, detailOf } from './facts.js?v=m2-3';
import { lineOf, stamp, pct as pctMk } from '../../shared/mkt.js?v=m2-12';
import { p4ToWon, BY, nameOf, codeOf, isKR, KRW, FX_TEXT, priceText, wonToP4, krLock, krOpen, krLastClose, MAX_HOLD, TYPES, TYPE_BY, MARKETS, SORTS, findW, x3Text, gameChg, pctText, dayText } from './market.js?v=m2-12';
{ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('../../css/stock.css?v=m2-12', import.meta.url); document.head.append(l); }

const usd = mu => '$' + PF.fmtMu(mu);
const usdShort = mu => usd(mu).replace(/\.00$/, '');
const p4s = p4 => '$' + (Number(p4) / 10000).toFixed(2);
const qs = q => (Number(q) / 100).toFixed(2) + '주';
const sgn = v => (v > 0 ? '+' : '') + v.toFixed(2);
const dayKo = k => (k && k.length === 6 ? k.slice(2, 4) + '/' + k.slice(4, 6) : '');
const kst = ms => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m + '분'; };
const KIND = { market: '정규장 체결', close: '종가 체결', reserve: '예약 주문' };
const STATUS = { pending: '대기 중', filled: '체결', cancelled: '취소', rejected: '거절' };

export function createStock(ctx) {
  const { $, $$, modal, closeSheet, say, play, getAcc, save, quotes, net, onTrade, sim, city, apt } = ctx;
  let pending = null, seedMsg = 0;
  const F = { market: 'all', type: '', sort: 'base', n: 40 }, favs = new Set(ctx.fav?.get() || []);   // 찾기 상태. 즐겨찾기는 이 기기에만 둔다
  const NOTICE = '<p class="mno">게임 모의투자 · 투자 권유 아님</p>', SIDE = b => b ? '모의 매수' : '모의 매도';
  const face = s => (ctx.icon ? ctx.icon(s) : ''), pc = v => (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v).toFixed(2) + '%', cc = v => v > 0 ? 'up-c' : v < 0 ? 'dn' : '';
  /** 보유 한 종목의 지금 값과 손익(실전은 ×3 정산 반영 예상) */
  function holding(sym) { const q = src()[sym], b = book(); if (isLive()) { const x = S3.state3x(b).p[sym]; if (!x) return null; const v = q && Number.isFinite(q.chg) ? BigInt(S3.valueOf3x(x, q.chg, S3.tradeDayOf(q.ts || now(), sym))) : BigInt(x.v), c = BigInt(x.b); return { q: x.q, v, c, avg: p4s(x.a), r: c ? Number((v - c) * 10000n / c) / 100 : 0 }; } const p = b.pos[sym]; if (!p) return null; const n = BigInt(p.q), c = BigInt(p.costMu), v = q?.p4 ? PF.notional(q.p4, PF.USD_F, n) : c; return { q: n, v, c, avg: usd(n ? c * 100n / n : 0n), r: c ? Number((v - c) * 10000n / c) / 100 : 0 }; }
  const now = () => (sim ? sim.now() : Date.now());
  const sess = t => (sim ? sim.session(t) : usSession(t));
  const lastClose = t => (sim ? sim.lastClose(t) : usLastClose(t));
  const online = () => !!sim || net.st.status === 'online';
  const isLive = () => true;                                     // 지갑은 하나뿐이다. 가격은 실제 종가와 실제 시세만 쓴다
  const book = () => getAcc().invest.book;
  let simQ = null, simAt = 0;                                       // 시험용: 예시 시세 12종에 실제 종가를 더한다
  const src = () => { if (!sim) return quotes.live; const t = Date.now(); if (!simQ || t - simAt > 300) { simQ = { ...quotes.live, ...quotes.fx }; simAt = t; } return simQ; };
  const px = (sym, p4) => p4 == null ? '—' : isKR(sym) ? priceText(sym, p4) : p4s(p4), pq = (sym, q) => q ? (isKR(sym) ? priceText(sym, q.p4) : '$' + q.p.toFixed(2)) : '—';
  const usdOf = (sym, q) => isKR(sym) && q ? '$' + q.p.toFixed(2) + ' · ' + FX_TEXT : '';
  const marks = () => { const m = {}; for (const [s, q] of Object.entries(src())) if (q?.p4) m[s] = q.p4; return m; };
  const summary = () => (isLive() ? S3.mark3x(book(), src(), PF.USD_F) : PF.mark(book(), marks(), PF.USD_F));
  const after = () => isLive() && !sess(now()).open;                // 장외·주말(실전)
  const pendOf = sym => (book().orders || []).filter(o => o.status === 'pending' && o.sym === sym);
  const ago = ms => { const s = Math.max(0, Math.round((now() - ms) / 1000)); return s < 90 ? s + '초 전' : s < 5400 ? Math.round(s / 60) + '분 전' : kst(ms); };
  const cloneNow = b => AB.cloneBook(b, src());

  /** 새 주문을 잠그는 까닭. 가진 종목과 예약 확인·취소는 잠그지 않는다 */
  function lockWhy(sym) {
    const q = src()[sym]; if (BY.get(sym)?.u?.priced === false) return '시세 준비 중이에요'; if (!online()) return '서버에 연결되면 주문할 수 있어요'; if (!q?.p4) return '가격을 기다리는 중이에요'; if (!(q.ts > 0)) return '가격 시각을 확인하지 못했어요'; if (isKR(sym)) return krLock(q, now());
    const s = sess(now()), lc = lastClose(now()); return (s.open ? now() - q.ts > 20 * 60000 : lc && q.ts < lc - 15 * 60000) ? '가격이 늦어서 새 주문을 잠시 잠갔어요' : '';
  }
  const whenOf = q => !q?.ts ? '시각 확인 못 함' : q.src === '종가' || !sess(now()).open ? dayText(q.ts) + ' 종가' : ago(q.ts);
  const openText = ms => { const d = new Date(ms + 324e5); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + ' ' + String(d.getUTCHours()).padStart(2, '0') + ':' + String(d.getUTCMinutes()).padStart(2, '0'); };
  const heldAll = () => { const b = book(); return new Set([...Object.keys(S3.state3x(b).p || {}), ...Object.keys(b.pos || {})]); };
  function sessionLine() {
    const s = sess(now()), kr = F.market === 'KR';
    if (kr) return (krOpen(now()) ? '<b class="on">한국장 열림</b> · 종가가 들어오면 할 수 있어요' : '<b>한국장 닫힘</b> · 마지막 종가로 연습') + ' · ' + FX_TEXT;
    if (s.open) return '<b class="on">장 열림</b> · 접수 뒤 첫 가격으로 체결돼요'; if (s.state === 'UNKNOWN') return '거래소 달력을 확인하지 못했어요. 예약 주문만 할 수 있어요';
    return '<b>장 닫힘</b>' + (s.openAt ? ' · ' + openText(s.openAt) + '에 열려요' : ' · 마지막 종가로 연습해요');
  }

  function floorLine(w, avgP4) {
    const ap = city && city.isLoaded() ? city.apartmentFor(w.sym, avgP4) : null;
    if (!ap) return '';
    const { ap: a } = ap;
    if (a.floor == null) return '엘리베이터 ' + a.curFloor + '층';
    const gap = a.lit ? (a.curFloor - a.floor) + '층 위' : Math.abs(a.gapFloors) + '층 아래';
    return '내 ' + a.floor + '층→' + a.curFloor + '층 · ' + (a.lit ? '불 켜짐' : (a.blackoutDays == null ? '기록 이전' : '정전 ' + a.blackoutDays + '일'));
  }

  function x3Sheet() {
    modal('3배 설명', NOTICE + '<p class="bfd x3"><b>해당 보유분은 0이 될 수 있어요.</b> 실제로 하루에 약 3분의 1 이상 떨어지면 이 종목의 게임 속 보유액이 0이 될 수 있어요. 다른 종목과 현금은 그대로예요.</p><p>연습을 시작한 가격은 실제 종가예요. 그다음부터는 그 종목의 하루 등락을 3배로 한 번만 반영해요.</p>'
      + '<div class="box"><h3>하루 예시</h3>' + pair('실제 +2%', '게임 +6%') + pair('실제 −2%', '게임 −6%') + '</div><div class="box"><h3>이틀 예시 · 100달러</h3>' + pair('첫날 실제 +2%', '106달러') + pair('이튿날 실제 −2%', '99.64달러') + '</div><p>같은 폭으로 오르내려도 제자리로 돌아오지 않아요. 2배나 3배 상품도 그 상품 가격의 움직임에 3배를 한 번만 적용해요.</p><p class="tiny">계산 방법을 보여 주는 예시이고 앞날을 뜻하지 않아요.</p><button class="go wide" id="x3ok">알겠어요</button>', { full: true });
    $('#x3ok').onclick = closeSheet;
  }
  function render() {
    const el = $('#stock'); if (!el || el.hidden) return;
    const sm = summary(), live = isLive(), b = book(), on = online(), eff = live ? 'live' : 'practice';
    seedMsg = seedMsg || ctx.seedNote?.() || 0; if (!$('#x3b')) { $('#seg').innerHTML = '<button id="x3b" aria-label="하루 등락을 3배로 반영해요. 3배 설명"><b>3배</b><small>설명</small></button>'; $('#x3b').onclick = x3Sheet; }
    const resv = BigInt(b.reservedMu || 0), held = heldAll();
    { const eq = BigInt(sm.equity), cash = BigInt(sm.cash), hs = [...held].map(holding).filter(Boolean), g = hs.reduce((a, q) => a + q.v - q.c, 0n), gc = hs.reduce((a, q) => a + q.c, 0n), r = gc ? Number(g * 10000n / gc) / 100 : 0;
    const c0 = m => '$' + Math.round(Number(m) / 1e6).toLocaleString('en-US'), inv = hs.reduce((a, q) => a + q.v, 0n), free = resv > 0n && live ? O.availCash(b) : cash;
    put($('#book'), '<span><small>내 모의 자산</small><strong>' + c0(eq) + '</strong></span><span><small>투자 중</small><b>' + c0(inv) + '</b>' + (gc ? '<i class="' + cc(r) + '">' + (r > 0 ? '+' : '') + r.toFixed(1) + '%</i>' : '') + '</span><span><small>쓸 수 있는 돈</small><b>' + c0(free) + '</b></span>'); $('#book').setAttribute('aria-label', '내 모의 자산 ' + usdShort(eq) + ', 투자 중 ' + usdShort(inv) + ', 쓸 수 있는 돈 ' + usdShort(free) + '. 자세히 보기'); }
    put($('#session'), (seedMsg ? '<p><b>시작 자금 $' + seedMsg.toLocaleString('en-US') + '를 받았어요</b> · 게임 안 연습용이에요</p>' : '') + (on ? sessionLine() : '<b>연결 안 됨</b> · 새 주문은 잠시 멈췄어요')); $('#session').className = 'note';
    const np = (b.orders || []).filter(o => o.status === 'pending').length;
    $('#histbtn').textContent = np ? '기록 ' + np : '기록'; $('#histbtn').setAttribute('aria-label', '주문 기록' + (np ? ' 대기 ' + np + '건' : ''));
    finder(held); rowsOf(held);
  }
  /** 글자가 달라졌을 때만 바꾼다. 스크롤과 누르는 중인 단추가 끊기지 않는다 */
  const put = (el, h) => { if (el.__h !== h) { el.__h = h; el.innerHTML = h; } };
  let list = [], shown = '';
  const ready = () => !!sim || city?.isLoaded?.() || Object.keys(quotes.live).length > 0;
  function finder(held) {
    $('#stock').classList.toggle('finding', !!($('#search').value || F.type || F.market !== 'all')); $('#stock').classList.toggle('kr', F.market === 'KR');   // 찾는 동안에는 목록을 넓게
    list = findW({ term: $('#search').value, market: F.market, type: F.type, sort: F.sort, held: new Set([...held, ...(book().orders || []).filter(o => o.status === 'pending').map(o => o.sym)]), fav: favs, chg: s => src()[s]?.chg ?? null });
    const chip = (k, v, on, a) => '<button data-' + a + '="' + k + '" aria-pressed="' + on + '"' + (on ? ' class="on"' : '') + '><span>' + v + '</span></button>';
    put($('#fmk'), MARKETS.map(([k, n]) => chip(k, n + (k === 'held' && held.size ? ' ' + held.size : k === 'fav' && favs.size ? ' ' + favs.size : ''), F.market === k, 'mk')).join(''));
    const quick = ['기술주', '반도체', '배당', '가치주', '성장주', '의료·바이오', 'ETF', '레버리지', '금융', '음식·음료', '게임·엔터']; if (F.type && !quick.includes(F.type)) quick.unshift(F.type);
    put($('#fty'), '<button id="typeb" aria-haspopup="dialog"><span>유형 모두 보기</span></button>' + quick.map(t => chip(t, t, F.type === t, 'ty')).join(''));
    const no = list.filter(w => w.u?.priced === false).length, ds = city?.st?.items?.NVDA?.d?.at(-1), st = city?.isLoaded?.() ? (ds ? (+ds.slice(2, 4)) + '월 ' + (+ds.slice(4, 6)) + '일 종가까지' : '') : ctx.loadFail?.() ? '<button id="reload"><u>종가를 못 받았어요. 다시 받기</u></button>' : '종가를 불러오는 중';
    put($('#fcnt'), '<span><b>' + list.length.toLocaleString('en-US') + '개</b> <small>' + st + '</small>' + (no && no < list.length ? '<small> · 준비 중 ' + no + '</small>' : '') + '</span><button id="sortb" aria-haspopup="dialog"><span>' + SORTS.find(x => x[0] === F.sort)[1] + ' 순 ▾</span></button>');
  }
  const icoOf = w => face(w.sym) || '<i class="qf" style="--h:' + ([...(w.u?.sec || w.sym)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % 360) + '">' + w.name.replace(/^(KODEX|TIGER|ACE|SOL|RISE|PLUS) (미국)?/, '').slice(0, 1) + '</i>';
  function rowHtml(w, held) {
    const q = src()[w.sym], H_ = held.has(w.sym) ? holding(w.sym) : null, no = w.u?.priced === false, fv = favs.has(w.sym), pend = pendOf(w.sym);
    const wait = pending && pending.sym === w.sym ? (pending.side === 'BUY' ? '매수' : '매도') + ' 확인 중 ' + Math.max(0, Math.ceil((pending.acceptedAt + ORDER_TTL - now()) / 1000)) + '초' : pend.map(o => (o.cxl ? '취소 확인 중 ' : '예약 ' + (o.side === 'BUY' ? '매수 ' : '매도 ')) + qs(o.qty)).join(' ');
    return '<button class="qleft" data-d="' + w.sym + '"><span class="qi">' + icoOf(w) + '</span><span class="qn"><b>' + w.name + '</b><small>' + (wait ? '<em>' + wait + '</em> · ' : '') + (H_ ? qs(H_.q) + ' · <i class="' + cc(H_.r) + '">' + pc(H_.r) + '</i>' : codeOf(w.sym) + (wait ? '' : ' · ' + (w.u?.biz || w.theme))) + '</small></span><span class="qmid">' + (no ? '<small>시세<br>준비 중</small>' : '<b>' + pq(w.sym, q) + '</b><small class="' + cc(q?.chg) + '">' + (q?.chg != null ? '실제 ' + pctText(q.chg) : ready() ? '가격 대기' : '…') + '</small>') + '</span></button>' + (H_ && !no ? '<button class="qord" data-o="' + w.sym + '" aria-label="' + w.name + ' 모의 주문"><span>주문 ›</span></button>' : '<button class="qfav" data-f="' + w.sym + '" aria-pressed="' + fv + '" aria-label="' + w.name + ' 즐겨찾기">' + (fv ? '★' : '☆') + '</button>');
  }
  /** 40개씩만 그린다. 순서가 같으면 달라진 줄만 바꾼다 */
  function rowsOf(held) {
    const el = $('#quotes'), L = list.slice(0, F.n), key = L.map(w => w.sym).join(' ') + (list.length > F.n);
    if (key !== shown || !el.firstChild) {
      shown = key;
      el.innerHTML = (L.map(w => '<div class="quote">' + rowHtml(w, held) + '</div>').join('') || '<p class="mid">' + (F.market === 'held' ? '아직 연습 중인 종목이 없어요.' : F.market === 'fav' && !favs.size ? '별을 누르면 여기에 모여요.' : '찾는 종목이 없어요. 유형이나 글자를 바꿔 보세요.') + '</p>') + (list.length > F.n ? '<button id="qmore" class="sub wide">' + Math.min(40, list.length - F.n) + '개 더 보기</button>' : '') + '<p class="warning">종목마다 하루 등락의 3배로 정산해요. 실제 주문·환전·결제는 없어요. 분류는 찾기 쉽게 나눈 것이고 추천이 아니에요.</p>';
      [...el.querySelectorAll('.quote')].forEach((r, i) => { r.__h = rowHtml(L[i], held); });
    } else [...el.querySelectorAll('.quote')].forEach((r, i) => put(r, rowHtml(L[i], held)));
  }
  const more = () => { if (list.length > F.n) { F.n += 40; rowsOf(heldAll()); } };
  function setF(o) { Object.assign(F, o, { n: 40 }); render(); const s = $('#signal'), t = $('#stfind').offsetTop; if (s.scrollTop > t) s.scrollTop = t; }
  function typeSheet() {
    const L = findW({ market: F.market === 'KR' || F.market === 'US' ? F.market : 'all' }), row = t => { const n = L.filter(t.f).length; return n || F.type === t.n ? '<button data-t="' + t.n + '" class="' + (F.type === t.n ? 'on' : '') + '"><b>' + t.n + '</b><small>' + n + '</small></button>' : ''; };
    modal('유형으로 찾기', '<p class="tiny">' + (F.market === 'KR' ? '한국 종목' : F.market === 'US' ? '미국 종목' : '전체 종목') + ' 안에서 나눴어요. 찾기 쉽게 나눈 것이고 추천이 아니에요.</p><div class="tgrid"><button data-t="" class="' + (F.type ? '' : 'on') + '"><b>모든 유형</b><small>' + L.length + '</small></button></div>' + [...new Set(TYPES.map(t => t.g))].map(g => '<h3 class="tgh">' + g + '</h3><div class="tgrid">' + TYPES.filter(t => t.g === g).map(row).join('') + '</div>').join(''));
    $$('#sheet [data-t]').forEach(x => x.onclick = () => { closeSheet(); setF({ type: x.dataset.t }); });
  }
  function sortSheet() {
    modal('늘어놓는 순서', '<div class="tgrid">' + SORTS.map(([k, n]) => '<button data-so="' + k + '" class="' + (F.sort === k ? 'on' : '') + '"><b>' + n + ' 순</b></button>').join('') + '</div><p class="tiny">많이 오른 순과 많이 내린 순은 마지막 거래일의 실제 등락이에요. 앞으로를 뜻하지 않아요.</p>');
    $$('#sheet [data-so]').forEach(x => x.onclick = () => { closeSheet(); setF({ sort: x.dataset.so }); });
  }

  const fh = sym => (isKR(sym) ? Promise.resolve(null) : quotes.finnhub(sym.replace('-', '.')));   // 한국 종목은 하루 한 번 종가만 쓴다
  const offAt = sym => isKR(sym) || after();                       // 한국 종목은 늘 마지막 종가로 바로 체결
  const tickOf = sym => isKR(sym) ? nameOf(sym) : sym;
  const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';
  function position(w) {
    const q = src()[w.sym], b = book(), p = b.pos[w.sym], f = PF.USD_F, live = isLive();
    if (live) {
      const x = S3.state3x(b).p[w.sym];
      if (!x) return '<div class="box">' + pair('현재가 · 일간', q ? pq(w.sym, q) + ' · ' + (q.chg != null ? sgn(q.chg) + '%' : '—') : '시세 대기') + pair('보유 · 평단', '— · —') + pair('×3 정산 평가액', '—') + '</div>';
      const v = x.v, bb = x.b, lk = O.lockedQ(b, w.sym);
      const today = q && Number.isFinite(q.chg) ? S3.valueOf3x(x, q.chg, S3.tradeDayOf(q.ts || now(), w.sym)) : BigInt(v);
      return '<div class="box">' + pair('현재가 · 일간', q ? pq(w.sym, q) + ' · ' + (q.chg != null ? sgn(q.chg) + '%' : '—') : '시세 대기')
        + pair('보유 · 평단', qs(x.q) + (lk > 0n ? '(묶임 ' + qs(lk) + ')' : '') + ' · ' + px(w.sym, x.a))
        + pair('×3 정산 평가액', usd(v) + ' · ' + sgn(Number((BigInt(v) - BigInt(bb)) * 10000n / BigInt(bb)) / 100) + '%')
        + pair('오늘 반영 예상', usd(today) + (BigInt(today) !== BigInt(v) ? ' (' + (() => { const d = Number(BigInt(today) - BigInt(v)) / 1e6; return (d > 0 ? '+' : d < 0 ? '−' : '±') + '$' + Math.abs(d).toFixed(2); })() + ')' : ''))
        + pair('정산 기준일', x.d ? dayKo(x.d) : (x.t ? dayKo(x.t) + ' 매수 · 정산 전' : '—'))
        + '</div>';
    }
    const q100 = p ? BigInt(p.q) : 0n, cost = p ? BigInt(p.costMu) : 0n;
    const val = p && q ? PF.notional(q.p4, f, q100) : cost, lk = O.lockedQ(b, w.sym);
    return '<div class="box">' + pair('현재가 · 일간', q ? pq(w.sym, q) + ' · ' + (q.chg != null ? sgn(q.chg) + '%' : '—') : '시세 대기')
      + pair('시세 시각', q ? (q.src === '예시' && !sim ? '예시 시세' : kst(q.ts) + ' · ' + q.src) : '—')
      + pair('보유 · 평단', p ? qs(q100) + (lk > 0n ? '(묶임 ' + qs(lk) + ')' : '') + ' · ' + usd(cost * 100n / q100) : '— · —')
      + pair('평가액 · 수익률', p ? usd(val) + ' · ' + sgn(Number((val - cost) * 10000n / cost) / 100) + '%' : '— · —')
      + pair('실현손익', p ? usd(p.realizedMu) : '—') + '</div>';
  }
  const disclaim = w => '<p class="small">게임 모의투자 · 실제 주문·환전·결제 없음 · 투자 권유 아님.' + (w.lev ? ' 일간 3배 ETF는 장기 수익률이 지수의 3배와 다를 수 있어요.' : '') + '</p>';
  function orderRows(list) {
    if (!list.length) return '<p class="small">내역이 없어요.</p>';
    return list.map(o => '<div class="ord ' + o.status + '"><div><b>' + nameOf(o.sym) + ' ' + (o.side === 'BUY' ? '매수' : '매도') + ' ' + qs(o.qty) + '</b><small>' + KIND[o.kind] + ' · ' + (o.cxl && o.status === 'pending' ? '취소 확인 중' : STATUS[o.status]) + (o.fillP4 ? ' · ' + px(o.sym, o.fillP4) + (o.basis === 'ext' ? '(장외가 적용)' : o.basis === 'close' ? '(종가)' : '') : '') + (o.reason && o.status !== 'filled' ? ' · ' + ({ user: '직접 취소', range: '기준가 ±10% 밖', cash: '달러 부족', qty: '수량 부족' }[o.reason] || o.reason) : '') + '</small><small>' + (o.status === 'pending' ? '접수 ' + kst(o.placedAt) + ' · 기준가 ' + px(o.sym, o.refP4) + ' · 개장 ' + kst(o.targetOpen) : kst(o.endedAt || o.placedAt)) + '</small></div>' + (o.status === 'pending' ? '<button class="outline cx" data-cx="' + o.id + '"' + (o.cxl ? ' disabled' : '') + '>' + (o.cxl ? '취소 확인 중' : '취소') + '</button>' : '') + '</div>').join('');
  }
  let cxBack = null;
  function bindCancel(after) {
    $$('[data-cx]').forEach(x => x.onclick = () => { const o = (book().orders || []).find(q => q.id === x.dataset.cx && q.status === 'pending'); if (!o || o.cxl || ctx.readonly?.()) return; o.cxl = now(); save(); cxBack = after; after(); say('취소를 요청했어요. 확인되면 알려 드릴게요'); processCancels(); });
  }
  /** 취소 요청을 서버에 적은 뒤에만 취소를 확정한다. 연결이 없으면 '취소 확인 중'으로 남는다 */
  let busyCx = false;
  async function processCancels() {
    const L = (book().orders || []).filter(o => o.status === 'pending' && o.cxl); if (!L.length || busyCx || !online() || ctx.readonly?.()) return; busyCx = true;
    try { if (!sim && !await ctx.cloud?.()) return; for (const o of L) { const q = O.cancelReserve(book(), o.id, now(), 'user'); if (q.ok) { delete q.order.cxl; say('예약을 취소했어요. 묶여 있던 ' + (q.order.side === 'BUY' ? '달러' : '수량') + '도 풀렸어요'); } } save(); render(); if ($('#sheet [data-cx]') && cxBack) cxBack(); } finally { busyCx = false; }
  }
  const sheetOpen = () => !$('#shade').hidden;
  let asked = '';
  function fav(sym) { favs.has(sym) ? favs.delete(sym) : favs.add(sym); ctx.fav?.set([...favs]); render(); }
  /** 60일 종가 선 한 장. 가진 종목이면 평단을 점선으로. 자료가 없으면 칸을 만들지 않는다 */
  function chart(w, avgP4) {
    const kr = isKR(w.sym), a = avgP4 ? (kr ? p4ToWon(BigInt(avgP4)) : Number(avgP4) / 1e4) : null, W = Math.min(520, innerWidth) - 60, H = 132, L = lineOf(city?.st.items[w.sym], W, H, a); if (!L) return '';
    const t = v => kr ? Math.round(v).toLocaleString('en-US') + '원' : '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), c = L.chg > 0 ? 'up' : L.chg < 0 ? 'dn' : '', col = c === 'up' ? '#c22b3c' : c === 'dn' ? '#1f57c4' : '#6b5a48', P = L.pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'), e = L.pts.at(-1), dd = d => +d.slice(2, 4) + '/' + +d.slice(4), y = L.avgY, ly = y == null ? 0 : y < 24 ? y + 14 : y - 5;
    return '<div class="lch"><div class="lt"><b>' + t(L.last) + '</b><b data-t="' + c + '">' + pctMk(L.chg) + '</b><small>' + dd(L.d1) + ' 종가 · 최근 ' + L.n + '거래일</small></div><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + w.name + ' 최근 ' + L.n + '거래일 종가. 가장 낮은 값 ' + t(L.lo) + ', 가장 높은 값 ' + t(L.hi) + ', 마지막 ' + t(L.last) + (a ? ', 내 평단 ' + t(a) : '') + '"><path d="M' + P + 'L' + e[0].toFixed(1) + ' ' + (H - 18) + 'L' + L.pts[0][0].toFixed(1) + ' ' + (H - 18) + 'Z" fill="' + col + '" opacity=".1"/><path d="M' + P + '" fill="none" stroke="' + col + '" stroke-width="2" stroke-linejoin="round"/><circle cx="' + e[0].toFixed(1) + '" cy="' + e[1].toFixed(1) + '" r="3.5" fill="' + col + '"/>'
      + (y == null ? '' : '<path d="M0 ' + y.toFixed(1) + 'H' + W + '" stroke="#a34e00" stroke-width="1.5" stroke-dasharray="5 4"/><text class="av" x="6" y="' + ly.toFixed(1) + '">평단 ' + t(a) + (L.far ? (a > L.hi ? ' ↑ 그림 위' : ' ↓ 그림 아래') : '') + '</text>') + '<text x="2" y="' + (H - 4) + '">' + dd(L.d0) + '</text><text x="' + (W - 2) + '" y="' + (H - 4) + '" text-anchor="end">' + dd(L.d1) + '</text></svg></div>';
  }
  /** 관련 뉴스 두 건. 제목에 종목이 나온 것만, 없으면 아무것도 안 보인다 */
  async function related(w) {
    let L = []; try { L = await ctx.news?.(w.sym) || []; } catch { return; } const el = $('#sheet #rnw'); if (!el || !L.length || $('#sheet .tk')?.textContent !== codeOf(w.sym)) return;
    const h = document.createElement('h3'); h.textContent = '관련 뉴스'; el.className = 'rnw'; el.replaceChildren(h); for (const i of L) { const a = document.createElement('a'), b = document.createElement('b'), s = document.createElement('small'); a.className = 'mnw'; a.href = i.l; a.target = '_blank'; a.rel = 'noopener noreferrer'; b.textContent = i.ko || i.t; s.textContent = (/봇 종목/.test(i.pub) ? '' : i.pub + ' · ') + stamp(i.d) + ' · 새 탭'; a.append(b, s); el.append(a); }
  }
  function detail(w) {
    const why = lockWhy(w.sym);
    const list = (book().orders || []).filter(o => o.sym === w.sym);
    const x = isLive() ? S3.state3x(book()).p[w.sym] : null;
    const hasPos = isLive() ? !!x : !!book().pos[w.sym];
    const aptAvg = isLive() ? (x ? x.a : null) : null;
    const q = src()[w.sym], H_ = holding(w.sym), u = w.u, no = u?.priced === false, fv = favs.has(w.sym), kr = isKR(w.sym), D1 = detailOf(w.sym)[0];
    const info = '<p class="bfd">' + (D1 || w.name + ' · ' + (u?.biz || w.theme)) + '</p>' + (u ? '<div class="utag"><small>분류</small>' + [kr ? '한국' : '미국', u.sec, ...u.tags].map(t => TYPE_BY.has(t) ? '<button data-ty="' + t + '">' + t + '</button>' : '<i>' + t + '</i>').join('') + '</div>' : '');
    const risk = w.lev ? '<p class="bfd lvw"><b>' + (u?.tags.includes('인버스') ? '거꾸로 움직이는 상품이에요.' : '이 상품은 원래도 하루 등락이 커요.') + '</b> 하루 단위로만 배수를 맞추기 때문에 오르내림이 되풀이되면 원래 지수가 제자리여도 값이 줄어들 수 있어요.</p>' : '';
    const star = '<button id="dfav" class="sub" aria-pressed="' + fv + '">' + (fv ? '★ 즐겨찾기 빼기' : '☆ 즐겨찾기') + '</button>', tags = () => { $$('#sheet [data-ty]').forEach(x => x.onclick = () => { closeSheet(); $('#search').value = ''; setF({ market: 'all', type: x.dataset.ty }); }); $('#dfav').onclick = () => { fav(w.sym); detail(w); }; };
    if (no) { modal(w.name + ' <small class="tk">' + codeOf(w.sym) + '</small>', NOTICE + '<div class="qhead"><span class="qi big">' + icoOf(w) + '</span><div><strong class="nop">시세 준비 중</strong><small>' + (u.biz || w.theme) + '</small></div></div>' + info + risk + '<p class="mid">아직 실제 종가 자료가 없어 모의 주문은 할 수 없어요. 예상 가격은 보여 드리지 않아요.</p><div class="row">' + star + '<button id="dchat" class="sub">광장에서 이야기하기</button></div>'); tags(); $('#dchat').onclick = () => { closeSheet(); city.chatTicker(w.sym); }; return; }
    modal(w.name + ' <small class="tk">' + codeOf(w.sym) + '</small>', NOTICE + '<div class="qhead">' + '<span class="qi big">' + icoOf(w) + '</span><div><strong>' + pq(w.sym, q) + '</strong>' + (q?.chg != null ? '<em>실제 ' + pctText(q.chg) + '</em><em class="' + cc(q.chg) + '">게임 ' + pc(gameChg(q.chg)) + '</em>' : '<em>가격을 기다리는 중</em>') + '<small>' + (q ? whenOf(q) : '') + (kr && q ? '<br>' + usdOf(w.sym, q) : '') + '</small></div></div>' + chart(w, aptAvg) + '<div id="rnw"></div>' + info + '<p class="bfd x3"><b>해당 보유분은 0이 될 수 있어요.</b> ' + x3Text(w.sym, w.name) + '</p>' + risk
      + (H_ ? '<div class="mine3"><div><small>가진 수량</small><b>' + qs(H_.q) + '</b></div><div><small>지금 가치</small><b>' + usd(H_.v) + '</b></div><div><small>손익</small><b class="' + cc(H_.r) + '">' + pc(H_.r) + '</b></div></div>' : '')
      + (why ? '<p class="mid">' + why + '</p>' : '') + '<div class="row bs"><button id="ds" class="sub" ' + (hasPos && !why ? '' : 'disabled') + '>모의 매도</button><button id="db" class="go" ' + (why ? 'disabled' : '') + '>모의 매수</button></div>'
      + '<details class="more"><summary>평단·정산 자세히</summary>' + position(w) + (!kr && city && city.isLoaded() && apt ? apt.html(w.sym, aptAvg) : '') + '</details>'
      + (isLive() && list.length ? '<details class="more"><summary>이 종목 주문 기록 ' + list.length + '</summary>' + orderRows(list.slice(0, 6)) + '</details>' : '')
      + '<div class="row">' + star + '<button id="dchat" class="sub">광장에서 이야기</button></div><button id="dhist" class="sub wide">전체 주문 기록</button>' + disclaim(w));
    tags(); if (why && !sim && online() && !kr && w.sym !== asked) { asked = w.sym; fh(w.sym).then(f => { if (f) { quotes.ingest(w.sym, f, Date.now()); if ($('#dfav') && $('#sheet .tk')?.textContent === codeOf(w.sym)) detail(w); } }).catch(() => {}); }   // 늘 받아 보지 않는 종목은 열었을 때 시세를 한 번 묻는다
    related(w);
    $('#db').onclick = () => order(w, true, { back: () => detail(w) }); $('#ds').onclick = () => order(w, false, { back: () => detail(w) });
    $('#dchat').onclick = () => { closeSheet(); city.chatTicker(w.sym); };
    $('#dhist').onclick = history;
    bindCancel(() => detail(w));
    if (kr) { /* 평단 아파트는 달러 종목만 */ }
    else if (apt) apt.bind($('#sheet'), w.sym, aptAvg);
    else if (isLive() && city) city.bindApartment(w.sym, x ? x.a : null);
    if (ctx.phase3) ctx.phase3.bindDetail($('#sheet'), w.sym, aptAvg);
  }
  function history() {
    const b = book(), list = b.orders || [];
    modal('모의 주문 기록', NOTICE + '<div class="box">' + pair('대기 중 예약', list.filter(o => o.status === 'pending').length + '건 / 최대 ' + O.MAX_PENDING) + pair('묶인 달러', usd(b.reservedMu || 0)) + pair('게임에서 받은 달러', usd(getAcc().invest.issuedMu || 0)) + '</div>'
      + '<p class="small">예약은 체결되기 전까지 취소를 요청할 수 있어요. 서버에서 확인되면 묶인 달러나 수량이 풀려요. 이미 체결된 주문은 취소할 수 없어요.</p>'
      + orderRows(list));
    bindCancel(history);
  }

  // ── 주문 창 ──
  /** opt: {qty, how, back} 검토에서 돌아올 때 고른 값을 그대로 쓴다 */
  function order(w, buy, opt = {}) {
    if (ctx.readonly?.()) { say('다른 탭에서 플레이 중이에요 · 이 탭은 보기 전용'); return; }
    if (pending) { say('대기 중인 주문이 있어요 · ' + nameOf(pending.sym)); return; }
    const live = isLive(), kr = isKR(w.sym), ah = offAt(w.sym);
    { const L = heldAll(); if (buy && !L.has(w.sym) && L.size >= MAX_HOLD) { say('한 번에 ' + MAX_HOLD + '종목까지 연습할 수 있어요. 먼저 하나를 모의 매도해 주세요'); return; } }
    let how = opt.how || 'close'; const lockNow = lockWhy(w.sym); if (!sim && online() && lockNow && !kr) fh(w.sym).then(f => { if (f) { quotes.ingest(w.sym, f, Date.now()); if ($('#qty') && !$('#review')?.dataset.done) preview(); } }).catch(() => {});
    // 수수료 0.15%와 허용 범위(정규장 ±1% · 예약 ±10%)까지 넣고도 남는 현금 안에서 최대 0.01주 수량
    const curBand = () => (!live ? 0 : !ah ? 100 : how === 'close' ? 0 : O.RESERVE_BAND_BP);
    const cashNow = () => (live ? O.availCash(book()) : BigInt(book().cashMu));
    const haveNow = () => (live ? O.availQty(book(), w.sym) : BigInt(book().pos[w.sym]?.q || 0));
    function maxBuyQty() {
      const q = src()[w.sym]; if (!q?.p4) return 0n;
      const band = curBand();
      const pb = band ? q.p4 * BigInt(10000 + band) / 10000n : q.p4;
      if (!(pb > 0n)) return 0n;
      const cash = cashNow(), total = Q => { const n = pb * Q; return n + PF.fee(n); };
      let lo = 0n, hi = cash / pb + 1n; if (hi > PF.Q_MAX) hi = PF.Q_MAX;
      while (lo < hi) { const mid = (lo + hi + 1n) / 2n; if (total(mid) <= cash) lo = mid; else hi = mid - 1n; }
      return lo;
    }
    function maxSellQty() { const h = haveNow(); return h > PF.Q_MAX ? PF.Q_MAX : h > 0n ? h : 0n; }
    const fmtQ = q => (Number(q) / 100).toFixed(2);
    const defQ = opt.qty ?? 0n;   // 기본 수량은 0. 스스로 정해야 검토로 넘어간다
    // 주문 시트 배치: [방식 선택] → 수량 입력·빠른 수량 → 예상 금액 → 주문 버튼 → 보유 요약 → 안내 상세
    const howSeg = () => (live && ah && !kr ? '<div class="seg how" role="group" aria-label="체결 방식"><button id="hClose" class="' + (how === 'close' ? 'on' : '') + '">바로 체결<small>직전 종가로</small></button><button id="hRes" class="' + (how === 'reserve' ? 'on' : '') + '">다음 개장 예약<small>첫 유효 가격으로</small></button></div>' : '');
    const howNote = () => (!live ? '<p>연습 지갑이라 예시 가격으로 바로 체결돼요.</p>'
      : !ah ? '<p>접수한 뒤 첫 거래 가격(30초 이내)에 체결돼요. 표시 가격에서 1% 넘게 벗어나거나 45초 안에 거래가 없으면 취소돼요. 종가에 하루 등락률의 3배로 정산해요.</p>' : '');
    const guideBox = () => (live && ah ? '<div class="box guide" id="guide"></div>' : '');
    const q0 = src()[w.sym], H_ = holding(w.sym);
    modal(w.name + ' 모의 주문', NOTICE + '<div class="seg bsseg"><button id="toB" class="' + (buy ? 'on' : '') + '">모의 매수</button><button id="toS" class="' + (buy ? '' : 'on') + '" ' + (H_ ? '' : 'disabled') + '>모의 매도</button></div>'
      + '<div class="onow"><span class="qi">' + icoOf(w) + '</span><b>1주 ' + pq(w.sym, q0) + '</b>' + '<small>' + (kr && q0 ? usdOf(w.sym, q0) + '<br>' : '') + whenOf(q0) + (q0?.chg != null ? '<br>실제 ' + pctText(q0.chg) + ' · 게임 ' + pc(gameChg(q0.chg)) : '') + '</small></div>' + howSeg()
      + '<div class="amt"><button id="sub1" class="rnd" aria-label="1주 줄이기">−</button><label><input id="qty" inputmode="decimal" aria-label="주문 수량(주)" value="' + fmtQ(defQ) + '"><span>주</span></label><button id="qp1" class="rnd" aria-label="1주 더하기">+</button></div>'
      + '<div class="qpick" role="group" aria-label="빠른 수량">' + (buy ? [10, 25, 50] : [25, 50, 100]).map(p => '<button type="button" class="pct" data-pct="' + p + '" aria-label="' + (buy ? '쓸 수 있는 돈의 ' : '가진 수량의 ') + p + '%">' + (p === 100 ? '전부' : p + '%') + '</button>').join('') + '</div><p class="qmsg" id="qmsg" aria-live="polite"></p>'
      + '<div id="calc"></div><button class="go wide main" id="confirm"></button><p class="mid">해당 보유분은 0이 될 수 있어요.</p>'
      + '<details class="more"><summary>체결 방식·내 보유 자세히</summary>' + howNote() + '<div class="row fine"><button id="sub" class="sub" aria-label="0.01주 줄이기">−0.01주</button><button id="q1" class="sub">1주로</button><button id="add" class="sub" aria-label="0.01주 늘리기">+0.01주</button></div>' + guideBox() + '<div id="calc2"></div>' + position(w) + '</details><div class="qclaim">' + disclaim(w) + '</div>', { full: true, back: opt.back });
    $('#toB').onclick = () => { if (!buy) order(w, true, { back: opt.back }); }; $('#toS').onclick = () => { if (buy) order(w, false, { back: opt.back }); };
    $('#sub1').onclick = () => { const v = read() || 0n; setQty(v > 100n ? v - 100n : 0n); };
    const lc = lastClose(now()), s = sess(now());
    function setGuide() {
      if (!ah) return;
      if (!kr) { $('#hClose').className = how === 'close' ? 'on' : ''; $('#hRes').className = how === 'reserve' ? 'on' : ''; }
      $('#guide').innerHTML = how === 'close'
        ? pair('적용 시세', kr ? '한국장 마지막 종가 · ' + FX_TEXT : '직전 정규장 종가' + (lc ? '(' + kst(lc) + ')' : '') + ' · 장외가가 더 불리하면 장외가') + pair('체결 시점', '지금 즉시') + pair('취소', '즉시 체결이라 취소 없음') + pair('수수료', '0.15%(정규장과 같음)') + pair('평단·손익 반영', '체결 즉시 · ×3 정산 반영')
        : pair('적용 시세', '다음 개장 뒤 앱이 처음 받는 유효 시세(30초 이내 거래)') + pair('체결 시점', '개장 ' + (s.openAt ? kst(s.openAt) : '—') + ' 이후 · 지나간 시가로 소급 안 함') + pair('보호 범위', '접수 기준가 ±10% 밖이면 자동 취소') + pair('취소', '체결 전까지 언제든 · 주문 내역에서') + pair('수수료', '0.15%(정규장과 같음)') + pair('평단·손익 반영', '체결되는 순간');
      preview();
    }
    const read = () => PF.parseQty($('#qty').value);
    function preview() {
      const q = src()[w.sym], qty = read(), b = book();
      let reason = '';
      reason = lockWhy(w.sym); if (!reason && !qty) reason = '수량을 정해 주세요';
      const ref = q?.p4 || 0n, n = q?.p4 && qty ? PF.notional(ref, PF.USD_F, qty) : 0n, fe = PF.fee(n);
      const band = !live ? 0 : !ah ? 100 : how === 'close' ? 0 : O.RESERVE_BAND_BP;
      const maxN = qty ? PF.notional(ref * BigInt(10000 + band) / 10000n, PF.USD_F, qty) : 0n, maxTotal = maxN + PF.fee(maxN);
      const cash = live ? O.availCash(b) : BigInt(b.cashMu), have = live ? O.availQty(b, w.sym) : BigInt(b.pos[w.sym]?.q || 0);
      if (!reason && n < PF.MU) reason = '최소 주문은 $1이에요';
      if (!reason && buy && cash < (band ? maxTotal : n + fe)) reason = '쓸 수 있는 돈이 부족해요';
      if (!reason && !buy && qty > have) reason = '가진 수량보다 많아요';
      if (!reason && live && ah && how === 'reserve' && (b.orders || []).filter(o => o.status === 'pending').length >= O.MAX_PENDING) reason = '예약은 최대 ' + O.MAX_PENDING + '건까지예요';
      if (!reason && live && ah && how === 'reserve' && !s.openAt) reason = '다음 개장 시각 확인 불가';
      $('#calc').innerHTML = '<div class="sum2"><span>' + (buy ? '예상 금액' : '예상 받을 금액') + '</span><strong>' + usd(buy ? n + fe : n - fe) + '</strong><small>' + (buy ? '쓸 수 있는 돈 ' + usd(cash) : '팔 수 있는 수량 ' + qs(have)) + ' · 수수료 ' + usd(fe) + '</small></div>'; $('#calc2').innerHTML = '<div class="box calc">' + pair('쓸 수 있는 현금', usd(cash)) + pair('명목(현재 기준) · 수수료 0.15%', usd(n) + ' · $' + PF.fmtMu(fe, 4)) + pair(buy ? '출금 예상' : '입금 예상', usd(buy ? n + fe : n - fe)) + (band ? pair(how === 'reserve' && ah ? '묶이는 달러(최대)' : '허용 범위', buy ? (ah ? usd(maxTotal) : '표시가 +1% 이내 · 최대 ' + usd(maxTotal)) : (ah ? qs(qty || 0n) + ' 묶임' : '표시가 −1% 이상')) : '') + (live ? pair('정산', '매수 원금부터 일별 ×3 · −100%면 그 포지션만 $0 종료') : '') + '</div>';
      $('#confirm').textContent = reason || '모의 주문 검토';
      $('#confirm').disabled = !!reason; return reason ? null : { qty, q, cash, have, n, fe };
    }
    if (ah && !kr) { $('#hClose').onclick = () => { how = 'close'; setGuide(); }; $('#hRes').onclick = () => { how = 'reserve'; setGuide(); }; }
    $('#qty').oninput = preview;
    for (const id of ['sub', 'add']) $('#' + id).onclick = () => { const v = read() || 1n, nv = v + (id === 'add' ? 1n : -1n); $('#qty').value = fmtQ(nv > 0n ? nv : 0n); preview(); };
    // ── 빠른 수량: 1주 · +1주 · 10% · 20% · 50% · 100% (입력값·예상 금액은 즉시 갱신) ──
    const setQty = (q, msg) => {
      $('#qty').value = fmtQ(q); preview();
      const m = $('#qmsg'); if (m) m.textContent = msg ? msg + ($('#confirm').disabled ? ' · ' + $('#confirm').textContent : '') : '';
    };
    $$('#sheet .qpick [data-pct]').forEach(b => b.onclick = () => {
      const pct = BigInt(b.dataset.pct);
      if (buy) {
        const maxQ = maxBuyQty();
        if (maxQ <= 0n) { $('#qmsg').textContent = '쓸 수 있는 달러가 부족해요'; return; }
        let q = pct >= 100n ? maxQ : maxQ * pct / 100n;
        if (q < 1n) q = 1n;
        setQty(q);
      } else {
        const have = maxSellQty();
        if (have <= 0n) { $('#qmsg').textContent = '매도할 수량이 없어요'; return; }
        const q = pct >= 100n ? have : have * pct / 100n;
        if (q < 1n) { $('#qmsg').textContent = '보유 수량이 너무 적어요'; return; }
        setQty(q);
      }
    });
    $('#q1').onclick = () => setQty(100n);
    $('#qp1').onclick = () => { const cur = read() ?? 0n, nv = cur + 100n > PF.Q_MAX ? PF.Q_MAX : cur + 100n; setQty(nv); };
    $('#confirm').onclick = () => { const p = preview(); if (p) review(p); };
    // 검토: 읽기 전용 요약을 한 번 더 보여 준다. 여기서 뒤로·닫기를 누르면 주문은 0건이다
    function review(p) {
      const resv = live && ah && how === 'reserve', after_ = buy ? p.cash - p.n - p.fe : p.cash + p.n - p.fe, form = () => order(w, buy, { qty: p.qty, how, back: opt.back });
      modal('모의 주문 검토', NOTICE + '<div class="box">' + pair('종목', w.name + ' ' + codeOf(w.sym)) + pair('주문', SIDE(buy) + ' ' + qs(p.qty)) + pair('기준 가격', pq(w.sym, p.q) + ' · ' + whenOf(p.q)) + (kr ? pair('달러로', usdOf(w.sym, p.q)) : '') + pair('체결', resv ? '다음 개장 뒤 첫 유효 가격' + (s.openAt ? ' · ' + kst(s.openAt) + ' 이후' : '') : live && ah ? '직전 종가로 바로' : '접수 뒤 첫 거래 가격(30초 안)') + pair('수수료 0.15%', usd(p.fe)) + pair(buy ? '예상 금액' : '예상 받을 금액', usd(buy ? p.n + p.fe : p.n - p.fe)) + pair('주문 뒤 쓸 수 있는 달러', usd(after_)) + '</div><p class="bfd x3"><b>해당 보유분은 0이 될 수 있어요.</b> 체결 가격에 따라 실제 금액은 조금 달라질 수 있어요.</p><button class="go wide main" id="review">' + (resv ? '모의 예약 확정' : '모의 주문 확정') + '</button><button class="sub wide" id="edit">수정</button>', { full: true, back: form });
      $('#edit').onclick = form;
      $('#review').onclick = async () => {
        const btn = $('#review'); if (!btn || btn.dataset.done) return; const q = src()[w.sym], why = lockWhy(w.sym); if (why) { say(why); return; }
        const diff = Math.abs(Number(BigInt(q.p4) - BigInt(p.q.p4))) / Number(p.q.p4), cash2 = cashNow(), have2 = haveNow(); if (diff > .003 || cash2 !== p.cash || have2 !== p.have) { const n = PF.notional(q.p4, PF.USD_F, p.qty), fe = PF.fee(n); if (buy ? n + fe > cash2 : p.qty > have2) { form(); say('가격이나 잔액이 바뀌었어요. 수량을 다시 확인해 주세요'); return; } review({ qty: p.qty, q, cash: cash2, have: have2, n, fe }); say('가격이나 잔액이 바뀌어 다시 보여 드려요'); return; }
        btn.dataset.done = 1; btn.disabled = true; $('#edit').disabled = true;
        if (resv) {
          const r = O.placeReserve(book(), { id: 'R' + now().toString(36) + Math.random().toString(36).slice(2, 6), side: buy ? 'BUY' : 'SELL', sym: w.sym, qty: p.qty, refP4: q.p4, placedAt: now(), targetOpen: s.openAt });
          if (!r.ok) { say('예약하지 못했어요 · ' + r.why); form(); return; }
          save(); closeSheet(); play('ok'); say('모의 예약을 접수했어요 · ' + tickOf(w.sym) + ' ' + qs(p.qty)); render(); return;
        }
        if (live && ah) { if (!await closeFill(w, buy, p.qty) && sheetOpen()) form(); return; }
        pending = { id: Math.random().toString(36).slice(2), sym: w.sym, side: buy ? 'BUY' : 'SELL', qty: p.qty, seenP4: q.p4, lastTs: q.ts, acceptedAt: now(), live };
        closeSheet(); say(SIDE(buy) + ' 접수 · ' + tickOf(w.sym) + ' ' + qs(p.qty) + ' · 다음 유효 가격을 기다려요'); tick(); render();
      };
    }
    setGuide(); preview();
  }

  // ── ×3 정산과 결근개미 기록을 함께 처리하는 공통 래퍼 ──
  function run3x(bookRef, fill, run, onDone) {
    const live = isLive();
    if (!live) { const r = run(); if (r && r.ok !== false) onDone?.(r); return r; }
    const at = city.tradeAt(fill.sym, fill.quote || src()[fill.sym] || null, !!sim, sim ? now() : undefined);
    if (!Number.isFinite(at.chg)) { const r0 = { ok: false, reason: 'no-quote' }; return r0; }
    const b0 = cloneNow(bookRef);
    const r = S3.with3x(bookRef, { side: fill.side === 'BUY' ? 'buy' : 'sell', sym: fill.sym, p4: fill.p4, f: PF.USD_F, q: fill.q, ...at }, run);
    if (r && r.ok !== false) { const b1 = cloneNow(bookRef); if (city) city.recordTrade(b0, b1, fill.sym, fill.side); onDone?.(r); }
    return r;
  }

  // 종가 체결: 직전 종가(Finnhub c, 마감 시각 근처) + 최신 장외가(mkt/q) → 불리한 쪽
  async function closeFill(w, buy, qty) {
    const lc = lastClose(now()), kr = isKR(w.sym);
    let closeP4 = null, extP4 = null, at = null, xat = null;       // at·xat: 그 가격의 시각과 등락(정산은 이 날부터 센다)
    if (sim && quotes.fx[w.sym]) { const f = quotes.fx[w.sym]; closeP4 = f.p4; extP4 = sim.ext?.[w.sym] ?? null; at = xat = { ts: now(), chg: f.chg }; }
    else if (sim || kr) { const l = src()[w.sym]; if (l?.p4 && (sim || !krLock(l, now()))) { closeP4 = l.p4; at = l; } }
    else {
      const f = await fh(w.sym);
      if (f && lc && f.ts >= lc - 15 * 60000 && f.ts <= now()) { closeP4 = PF.toP4(f.p.toFixed(4)); at = { ts: f.ts, chg: f.pc > 0 ? (f.p / f.pc - 1) * 100 : null }; }
      const l = quotes.live[w.sym];
      if (l?.p4 && lc) { if (l.ts > lc + 60000) { extP4 = l.p4; xat = l; } else if (!closeP4 && l.ts >= lc - 15 * 60000) { closeP4 = l.p4; at = l; } }
    }
    if (closeP4 == null && extP4 == null && !sim && !kr && (!online() || ctx.offlineOk?.())) { const l = quotes.live[w.sym]; if (l?.p4 && now() - l.ts < 7 * 864e5) { closeP4 = l.p4; at = l; } }
    if (closeP4 == null && extP4 == null) { say('종가를 확인하지 못했어요. 잠시 뒤 다시 해 주세요'); return false; }
    const p4 = O.closeFillPrice(buy ? 'BUY' : 'SELL', closeP4, extP4);
    const b = getAcc().invest.book;
    const q = (at && BigInt(closeP4 ?? 0) === BigInt(p4) ? at : xat || at) || {};
    let out = null;
    const r = run3x(b, { side: buy ? 'BUY' : 'SELL', sym: w.sym, p4: BigInt(p4), q: qty, quote: { ts: q.ts || now(), chg: q.chg ?? src()[w.sym]?.chg } }, () => O.fillAtClose(b, { side: buy ? 'BUY' : 'SELL', sym: w.sym, qty }, closeP4, extP4), rr => { out = rr; });
    if (!r || r.ok === false) { say('체결 거절 · ' + ({ cash: '쓸 수 있는 달러 부족', qty: '매도 가능 수량 부족', noprice: '가격 없음', 'no-quote': '시세 없음', 'settle-first': '정산 후 다시', 'migrate-first': '정산 준비 중' }[r && (r.why || r.reason)] || (r && (r.why || r.reason)) || '알 수 없음')); return false; }
    O.logFill(b, { id: 'C' + now().toString(36), kind: 'close', side: buy ? 'BUY' : 'SELL', sym: w.sym, qty: String(qty), status: 'filled', fillP4: String(out && out.p4 != null ? out.p4 : p4), basis: (out && out.basis) || 'close', feeMu: String((out && out.fee) || r.fee || 0), placedAt: now(), endedAt: now() });
    if (ctx.onFill) { try { ctx.onFill(buy ? 'BUY' : 'SELL', w.sym, out && out.realized != null ? out.realized : (r && r.realized != null ? r.realized : 0n)); } catch {} }   // 3단계: 손실 직후 상점 금지 가드
    save(); onTrade?.(); closeSheet(); play('ok');
    say(tickOf(w.sym) + ' ' + qs(qty) + ' 종가 체결 · ' + px(w.sym, out && out.p4 != null ? out.p4 : p4) + (out && out.basis === 'ext' ? '(장외가가 불리해 장외가 적용)' : '(직전 종가)') + (city && city.isLoaded() ? ' · 종가 ×3 정산' : '')); render(); return true;
  }

  // 정규장 대기 주문 처리: 3초마다
  async function tick() {
    if (!pending) return;
    const o = pending; let q = null;
    if (o.live && !sim) {
      const f = await fh(o.sym);
      if (f) q = { p4: PF.toP4(f.p.toFixed(4)), ts: f.ts, rt: Date.now() };
      const l = quotes.live[o.sym]; if (l?.p4 && (!q || l.ts > q.ts)) q = { p4: l.p4, ts: l.ts, rt: l.rt };
    } else { const f = quotes.fx[o.sym]; if (f) q = sim ? { p4: f.p4, ts: now() - 500, rt: now(), chg: f.chg } : { p4: f.p4, ts: f.ts, rt: f.rt, chg: f.chg }; }
    if (pending !== o) return;
    const v = judgeFill(o, q, now(), o.live ? t => sess(t).open : () => true);
    if (v === 'wait') return;
    pending = null;
    const b = getAcc().invest.book;
    if (v === 'fill') {
      if (o.live && (o.side === 'BUY' ? O.availCash(b) < PF.notional(q.p4, PF.USD_F, o.qty) + PF.fee(PF.notional(q.p4, PF.USD_F, o.qty)) : O.availQty(b, o.sym) < o.qty)) { say('체결 거절 · 묶인 달러·수량 제외 부족'); render(); return; }
      let out = null;
      const r = o.live
        ? run3x(b, { side: o.side, sym: o.sym, p4: BigInt(q.p4), q: o.qty, quote: { ts: q.ts, chg: q.chg ?? (quotes.live[o.sym]?.chg) } }, () => (o.side === 'BUY' ? PF.buy(b, o.sym, q.p4, PF.USD_F, o.qty) : PF.sell(b, o.sym, q.p4, PF.USD_F, o.qty)), rr => { out = rr; })
        : (o.side === 'BUY' ? PF.buy(b, o.sym, q.p4, PF.USD_F, o.qty) : PF.sell(b, o.sym, q.p4, PF.USD_F, o.qty));
      if (r && r.ok) { play('ok'); say(o.sym + ' ' + qs(o.qty) + ' 모의 ' + (o.side === 'BUY' ? '매수' : '매도') + ' 체결 · ' + p4s(out && out.p4 ? out.p4 : q.p4)); if (o.live) { O.logFill(b, { id: 'M' + now().toString(36), kind: 'market', side: o.side, sym: o.sym, qty: String(o.qty), status: 'filled', fillP4: String(q.p4), feeMu: String((out && out.fee) || r.fee), placedAt: o.acceptedAt, endedAt: now() }); save(); onTrade?.(); if (ctx.onFill) { try { ctx.onFill(o.side, o.sym, out && out.realized != null ? out.realized : (r.realized != null ? r.realized : 0n)); } catch {} } } }
      else say('체결 거절 · ' + ({ cash: '달러 부족', qty: '수량 확인', min: '최소 $1', 'settle-first': '정산 후 다시', 'migrate-first': '정산 준비 중', 'no-quote': '시세 없음' }[r && (r.why || r.reason)] || (r && (r.why || r.reason)) || '알 수 없음'));
    } else say({ range: '가격이 허용 범위(±1%)를 벗어나 취소됐어요', expired: '45초 안에 유효 시세가 없어 취소됐어요', closed: '장이 닫혀 취소됐어요' }[v]);
    render();
  }

  // 예약 주문 처리: 정규장이 열려 있을 때 대기 예약마다 신선한 시세로 판정 (10초마다 + 화면 열 때)
  let busyRes = false;
  async function processReserves() {
    if (busyRes || !online()) return; const b = getAcc().invest.book;
    const list = (b.orders || []).filter(o => o.status === 'pending');
    if (!list.length || !sess(now()).open) return;
    busyRes = true; let changed = false;
    try {
      for (const o of list) {
        if (now() < o.targetOpen || o.cxl) continue;
        let q = null;
        if (sim) { const f = quotes.fx[o.sym]; if (f) q = { p4: sim.price?.[o.sym] ?? f.p4, ts: now() - 500, rt: now(), chg: f.chg }; }
        else { const f = await fh(o.sym); if (f) q = { p4: PF.toP4(f.p.toFixed(4)), ts: f.ts, rt: Date.now() }; }
        const v = O.judgeReserve(o, q, now(), t => sess(t).open);
        if (v === 'fill') {
          let out = null;
          const r = run3x(b, { side: o.side, sym: o.sym, p4: BigInt(q.p4), q: BigInt(o.qty), quote: { ts: q.ts, chg: q.chg } }, () => O.fillReserve(b, o.id, BigInt(q.p4), now()), rr => { out = rr; });
          changed = true; if (r && r.ok && ctx.onFill) { try { ctx.onFill(o.side, o.sym, out && out.realized != null ? out.realized : (r.realized != null ? r.realized : 0n)); } catch {} }
          say(r && r.ok ? o.sym + ' 예약 ' + (o.side === 'BUY' ? '매수' : '매도') + ' 체결 · ' + p4s(q.p4) + ' · 평단·손익 반영' : o.sym + ' 예약 체결 실패 · ' + (r && (r.why || r.reason) || 'unknown')); if (r && r.ok) play('ok');
        }
        else if (v === 'range') { O.cancelReserve(b, o.id, now(), 'range'); changed = true; say(o.sym + ' 예약 취소 · 개장가가 기준가 ±10% 밖이에요'); }
      }
    } finally { busyRes = false; }
    if (changed) { save(); onTrade?.(); render(); }
  }
  setInterval(() => { tick(); processReserves(); if (pending) render(); }, sim ? 1000 : 3000);
  setInterval(() => { processReserves(); processCancels(); }, 10000);

  function book_() {
    const s = summary(), b = book(), live = isLive();
    modal('내 모의 자산', NOTICE + '<div class="box">' + pair('현금', usd(s.cash)) + (live ? pair('· 예약에 묶인 달러', usd(b.reservedMu || 0)) : '') + pair('주식 평가액', usd(s.value)) + pair('순자산', usd(s.equity)) + pair('부채 · 부채비율', '$0 · ' + (s.equity > 0n ? '0%' : '—')) + '</div>'
      + pair('누적 실현손익', usd(s.realized)) + pair(live ? '×3 평가손익' : '평가손익', usd(s.unreal)) + pair('누적 매매 수익률', s.returnBp == null ? '—' : sgn(s.returnBp / 100) + '%') + pair('수수료 합계', usd(b.feesMu))
      + (live ? pair('받은 달러', usd(getAcc().invest.issuedMu)) : '') + '<p>현금과 평가액에 손익이 이미 들어가 있어요. 하루 1회 종가 기준 <b>당일 평가액 = 전일 평가액 × max(0, 1 + 3 × 당일 종가변동률)</b>로 정산해요(3배 ETF는 자체 등락률 ×3 → 실질 9배). −100% 이하가 되면 그 포지션만 $0으로 종료되고 다른 종목·현금은 그대로예요. 수익률은 (실현+평가손익)÷누적 매수원가예요.</p><div class="row"><button class="outline" id="hist2">주문 기록</button><button class="go" id="owned">보유 종목 보기</button></div>');
    $('#owned').onclick = () => { closeSheet(); $('#search').value = ''; setF({ market: 'held', type: '' }); };
    $('#hist2').onclick = history;
  }
  function bind() {
    $('#book').onclick = book_; $('#histbtn').onclick = history; let st = 0; $('#search').oninput = () => { clearTimeout(st); st = setTimeout(() => setF({}), 90); };
    $('#stfind').onclick = e => { const x = e.target.closest('button'); if (!x) return; if (x.id === 'typeb') return typeSheet(); if (x.id === 'sortb') return sortSheet(); if (x.id === 'reload') return ctx.reload?.(); if (x.dataset.mk) return setF({ market: x.dataset.mk }); if (x.dataset.ty) setF({ type: F.type === x.dataset.ty ? '' : x.dataset.ty }); };
    $('#quotes').onclick = e => { const x = e.target.closest('button'); if (!x) return; if (x.id === 'qmore') return more(); if (x.dataset.f) return fav(x.dataset.f); if (x.dataset.o) { const w = BY.get(x.dataset.o); return lockWhy(w.sym) ? detail(w) : order(w, true, { back: () => detail(w) }); } if (x.dataset.d) detail(BY.get(x.dataset.d)); };
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver(L => { if (L.some(x => x.isIntersecting)) more(); }, { root: $('#signal'), rootMargin: '400px' }); new MutationObserver(() => { io.disconnect(); const m = $('#qmore'); if (m) io.observe(m); }).observe($('#quotes'), { childList: true }); }
    const fb = $('#foldbtn'), sb = $('#searchbtn');
    if (fb) fb.onclick = () => { const f = $('#fold'); f.hidden = !f.hidden; fb.setAttribute('aria-expanded', String(!f.hidden)); };
    if (sb) sb.onclick = () => { const f = $('#filterrow'); f.hidden = !f.hidden; sb.setAttribute('aria-expanded', String(!f.hidden)); if (!f.hidden) $('#search').focus(); };
  }
  const avgOf = sym => (isLive() ? (S3.state3x(book()).p[sym]?.a ?? null) : null);
  const heldSyms = () => {
    if (!isLive()) return [];
    const b = book(), out = Object.keys(S3.state3x(b).p || {});
    for (const k of Object.keys(b.pos || {})) if (!out.includes(k)) out.push(k);
    return out;
  };
  return { render, bind, setF, heldAll, fav, processReserves, processCancels, get pending() { return pending; }, buyTest: (sym, q) => { const p = quotes.live[sym], r = run3x(book(), { side: 'BUY', sym, p4: p.p4, q: BigInt(q), quote: { ts: p.ts, chg: p.chg } }, () => PF.buy(book(), sym, p.p4, PF.USD_F, BigInt(q))); save(); render(); return !!(r && r.ok); }, summary: () => S3.mark3x(getAcc().invest.book, src(), PF.USD_F),
    avgOf, heldSyms, detailBySym: sym => { const w = BY.get(sym); if (w) detail(w); },
    defaultAptSym: () => heldSyms()[0] || (city && city.st.items.NVDA ? 'NVDA' : city && city.st.items.SOXL ? 'SOXL' : 'NVDA') };
}
