// 주식 탭: 달러 시드 모의투자 (실전 시드 = 실제 시세 / 연습 = 예시 시세, 원장 분리)
// 정규장: 접수 후 첫 유효 시세(30초) 체결 · 장외·주말: 종가 체결(즉시) 또는 예약 주문(다음 개장) — shared/orders.js
import * as PF from '../shared/portfolio.js?v=p2-5';
import * as O from '../shared/orders.js?v=p2-5';
import { judgeFill, usSession, usLastClose, ORDER_TTL } from '../shared/market.js?v=p2-5';
import { WATCH } from '../shared/themes.js?v=p2-5';

const usd = mu => '$' + PF.fmtMu(mu);
const p4s = p4 => '$' + (Number(p4) / 10000).toFixed(2);
const qs = q => (Number(q) / 100).toFixed(2) + '주';
const sgn = v => (v > 0 ? '+' : '') + v.toFixed(2);
const kst = ms => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m + '분'; };
const KIND = { market: '정규장 체결', close: '종가 체결', reserve: '예약 주문' };
const STATUS = { pending: '대기 중', filled: '체결', cancelled: '취소', rejected: '거절' };

export function createStock(ctx) {
  const { $, $$, modal, closeSheet, say, play, getAcc, save, quotes, net, onTrade, sim } = ctx;
  const practice = PF.newBook(100n * PF.MU);                 // 연습 지갑: 예시 시세 전용, 저장·순위 없음
  let mode = 'live', filter = 0, pending = null;
  const now = () => sim ? sim.now() : Date.now();
  const sess = t => sim ? sim.session(t) : usSession(t);
  const lastClose = t => sim ? sim.lastClose(t) : usLastClose(t);
  const online = () => !!sim || net.st.status === 'online';
  const isLive = () => mode === 'live' && online();
  const book = () => isLive() ? getAcc().invest.book : practice;
  const src = () => isLive() && !sim ? quotes.live : quotes.fx;
  const marks = () => { const m = {}; for (const [s, q] of Object.entries(src())) if (q?.p4) m[s] = q.p4; return m; };
  const summary = () => PF.mark(book(), marks(), PF.USD_F);
  const after = () => isLive() && !sess(now()).open;                // 장외·주말(실전)
  const pendOf = sym => (book().orders || []).filter(o => o.status === 'pending' && o.sym === sym);
  const ago = ms => { const s = Math.max(0, Math.round((now() - ms) / 1000)); return s < 90 ? s + '초 전' : s < 5400 ? Math.round(s / 60) + '분 전' : kst(ms); };

  function sessionLine() {
    if (!isLive()) return !online() ? '서버 연결 전 · 연습 지갑(예시 시세, 실제 가격 아님)만 열려 있어요' : '연습 지갑 · 예시 시세(실제 가격 아님) · 즉시 체결 연습';
    const s = sess(now());
    if (s.open) return '미국 정규장 열림 · 접수 후 30초 안의 거래로 체결' + (sim ? ' · 시뮬레이션' : '');
    if (s.state === 'UNKNOWN') return '거래소 달력 확인 불가 · 예약 주문만 가능';
    return s.reason + ' · 장외 주문: 종가 체결 또는 다음 개장 예약 · 개장 ' + (s.openAt ? kst(s.openAt) + '(' + dur(s.openAt - now()) + ' 뒤)' : '확인 중') + (sim ? ' · 시뮬레이션' : '');
  }

  function render() {
    const el = $('#stock'); if (!el || el.hidden) return;
    const sm = summary(), live = isLive(), b = book(), on = online(), eff = live ? 'live' : 'practice';
    $('#seg').innerHTML = ['live', 'practice'].map(k => '<button class="' + (eff === k ? 'on' : '') + '" data-m="' + k + '" aria-pressed="' + (eff === k) + '" ' + (k === 'live' && !on ? 'disabled' : '') + '>' + (k === 'live' ? (on ? '실전 시드 · 실시세' : '실전 시드 · 연결 필요') : '연습 · 예시 시세') + '</button>').join('');
    $$('#seg button').forEach(x => x.onclick = () => { if (pending) { say('대기 중인 주문이 끝나면 바꿀 수 있어요'); return; } mode = x.dataset.m; render(); });
    const resv = BigInt(b.reservedMu || 0);
    $('#book').innerHTML = [['현금' + (resv > 0n ? ' · 묶임 ' + usd(resv) : ''), sm.cash], ['평가액', sm.value], ['순자산 ›', sm.equity]].map(a => '<div><small>' + a[0] + '</small><b>' + usd(a[1]) + '</b></div>').join('');
    $('#session').textContent = sessionLine();
    $('#session').className = 'warning ' + (live && sess(now()).open ? 'openmk' : live ? 'aftermk' : '');
    const np = (b.orders || []).filter(o => o.status === 'pending').length;
    $('#histbtn').textContent = np ? '내역 ' + np : '내역';
    const term = $('#search').value.trim().toUpperCase();
    const rows = WATCH.map((w, i) => {
      const q = src()[w.sym], pos = b.pos[w.sym], pend = pendOf(w.sym), lk = O.lockedQ(b, w.sym);
      if (!(w.name.toUpperCase() + w.sym).includes(term) || (filter === 1 && !pos && !pend.length)) return '';
      const price = q ? '$' + q.p.toFixed(2) : '—', chg = q?.chg != null ? '<small class="' + (q.chg >= 0 ? 'up' : 'dn') + '">일간 ' + sgn(q.chg) + '%</small>' : '<small>시세 대기</small>';
      const when = q ? '<small class="when">' + (q.src === '예시' && !sim ? '예시' : ago(q.ts)) + '</small>' : '';
      const hold = pos ? qs(pos.q) + (lk > 0n ? ' · 묶임 ' + qs(lk) : '') : w.theme;
      const tag = pend.map(o => '<small class="pend res">예약 ' + (o.side === 'BUY' ? '매수' : '매도') + ' ' + qs(o.qty) + ' · 다음 개장</small>').join('')
        + (pending && pending.sym === w.sym ? '<small class="pend">' + (pending.side === 'BUY' ? '매수' : '매도') + ' 대기 ' + Math.max(0, Math.ceil((pending.acceptedAt + ORDER_TTL - now()) / 1000)) + '초</small>' : '');
      const canSell = pos && q && (live ? O.availQty(b, w.sym) > 0n : true);
      return '<div class="quote"><button class="qleft" data-d="' + i + '"><b>' + w.sym + ' ›</b><small>' + w.name + ' · ' + hold + '</small>' + tag + '</button><span class="qmid"><b>' + price + '</b>' + chg + when + '</span><button class="trade" data-b="' + i + '" ' + (q ? '' : 'disabled') + '>매수</button><button class="trade sell" data-s="' + i + '" ' + (canSell ? '' : 'disabled') + '>매도</button></div>';
    }).join('');
    $('#quotes').innerHTML = rows || '<p class="warning">' + (filter === 1 ? '보유·예약 종목이 없어요.' : '조건에 맞는 종목이 없어요.') + '</p>';
    $$('[data-d]').forEach(x => x.onclick = () => detail(WATCH[x.dataset.d]));
    $$('[data-b]').forEach(x => x.onclick = () => order(WATCH[x.dataset.b], true));
    $$('[data-s]').forEach(x => x.onclick = () => order(WATCH[x.dataset.s], false));
  }

  const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';
  function position(w) {
    const q = src()[w.sym], b = book(), p = b.pos[w.sym], f = PF.USD_F;
    const q100 = p ? BigInt(p.q) : 0n, cost = p ? BigInt(p.costMu) : 0n;
    const val = p && q ? PF.notional(q.p4, f, q100) : cost, lk = O.lockedQ(b, w.sym);
    return '<div class="box">' + pair('현재가 · 일간', q ? '$' + q.p.toFixed(2) + ' · ' + (q.chg != null ? sgn(q.chg) + '%' : '—') : '시세 대기')
      + pair('시세 시각', q ? (q.src === '예시' && !sim ? '예시 시세' : kst(q.ts) + ' · ' + q.src) : '—')
      + pair('보유 · 평단', p ? qs(q100) + (lk > 0n ? '(묶임 ' + qs(lk) + ')' : '') + ' · ' + usd(cost * 100n / q100) : '— · —')
      + pair('평가액 · 수익률', p ? usd(val) + ' · ' + sgn(Number((val - cost) * 10000n / cost) / 100) + '%' : '—')
      + pair('실현손익', p ? usd(p.realizedMu) : '—') + '</div>';
  }
  const disclaim = w => '<p class="small">게임 모의투자 · 실제 주문·환전·결제 없음 · 투자 권유 아님.' + (w.lev ? ' 일간 3배 목표 ETF는 장기 수익률이 지수의 3배와 다를 수 있어요.' : '') + '</p>';
  function orderRows(list) {
    if (!list.length) return '<p class="small">내역이 없어요.</p>';
    return list.map(o => '<div class="ord ' + o.status + '"><div><b>' + o.sym + ' ' + (o.side === 'BUY' ? '매수' : '매도') + ' ' + qs(o.qty) + '</b><small>' + KIND[o.kind] + ' · ' + STATUS[o.status] + (o.fillP4 ? ' · ' + p4s(o.fillP4) + (o.basis === 'ext' ? '(장외가 적용)' : o.basis === 'close' ? '(종가)' : '') : '') + (o.reason && o.status !== 'filled' ? ' · ' + ({ user: '직접 취소', range: '기준가 ±10% 밖', cash: '시드 부족', qty: '수량 부족' }[o.reason] || o.reason) : '') + '</small><small>' + (o.status === 'pending' ? '접수 ' + kst(o.placedAt) + ' · 기준가 ' + p4s(o.refP4) + ' · 개장 ' + kst(o.targetOpen) : kst(o.endedAt || o.placedAt)) + '</small></div>' + (o.status === 'pending' ? '<button class="outline cx" data-cx="' + o.id + '">취소</button>' : '') + '</div>').join('');
  }
  function bindCancel(after) {
    $$('[data-cx]').forEach(x => x.onclick = () => { const r = O.cancelReserve(book(), x.dataset.cx, now(), 'user'); if (r.ok) { save(); say('예약 주문을 취소했어요 · 묶인 ' + (r.order.side === 'BUY' ? '시드' : '수량') + ' 해제'); render(); after(); } });
  }
  function detail(w) {
    const list = (book().orders || []).filter(o => o.sym === w.sym);
    modal(w.sym + ' · ' + w.name, '<p>테마: ' + w.theme + ' · ' + (isLive() ? '실전 시드 지갑' : '연습 지갑') + '</p>' + position(w) + (isLive() ? '<h3>주문·체결 내역</h3>' + orderRows(list.slice(0, 8)) : '') + disclaim(w) + '<div class="row"><button id="db" class="go">모의 매수</button><button id="ds" class="outline" ' + (book().pos[w.sym] ? '' : 'disabled') + '>모의 매도</button></div>');
    $('#db').onclick = () => order(w, true); $('#ds').onclick = () => order(w, false);
    bindCancel(() => detail(w));
  }
  function history() {
    const b = book(), list = b.orders || [];
    modal('주문 내역 · ' + (isLive() ? '실전 시드' : '연습'), '<div class="box">' + pair('대기 중 예약', list.filter(o => o.status === 'pending').length + '건 / 최대 ' + O.MAX_PENDING) + pair('묶인 시드', usd(b.reservedMu || 0)) + '</div>'
      + '<p class="small">예약 주문은 체결 전까지 언제든 취소할 수 있어요. 취소하면 묶인 시드(매수)나 수량(매도)이 바로 풀려요. 종가 체결·정규장 체결은 즉시 끝나서 취소가 없어요.</p>'
      + orderRows(list));
    bindCancel(history);
  }

  // ── 주문 창
  function order(w, buy) {
    if (ctx.readonly?.()) { say('다른 탭에서 플레이 중이에요 · 이 탭은 보기 전용'); return; }
    if (pending) { say('대기 중인 주문이 있어요 · ' + pending.sym); return; }
    const live = isLive(), ah = after();
    let how = 'close';
    const guide = () => !live ? '<p>연습 지갑 · 예시 시세로 바로 체결</p>'
      : !ah ? '<p>정규장 · 접수 뒤 첫 유효 시세(30초 이내 거래)에 전량 체결, ±1% 범위, 45초 안에 없으면 취소</p>'
      : '<div class="seg how" role="group" aria-label="장외 주문 방식"><button id="hClose" class="' + (how === 'close' ? 'on' : '') + '">종가 체결 · 즉시</button><button id="hRes" class="' + (how === 'reserve' ? 'on' : '') + '">예약 · 다음 개장</button></div><div class="box guide" id="guide"></div>';
    modal(w.sym + ' · 모의 ' + (buy ? '매수' : '매도'), guide() + position(w)
      + '<div class="row"><button id="sub" class="outline" aria-label="0.01주 줄이기">−0.01</button><input id="qty" inputmode="decimal" aria-label="주문 수량(주)" value="' + (buy ? '0.10' : '0.01') + '"><button id="add" class="outline" aria-label="0.01주 늘리기">+0.01</button></div>'
      + '<div id="calc"></div>' + disclaim(w) + '<button class="go" id="confirm"></button>');
    const lc = lastClose(now()), s = sess(now());
    function setGuide() {
      if (!ah) return;
      $('#hClose').className = how === 'close' ? 'on' : ''; $('#hRes').className = how === 'reserve' ? 'on' : '';
      $('#guide').innerHTML = how === 'close'
        ? pair('적용 시세', '직전 정규장 종가' + (lc ? '(' + kst(lc) + ')' : '') + ' · 장외가가 더 불리하면 장외가') + pair('체결 시점', '지금 즉시') + pair('취소', '즉시 체결이라 취소 없음') + pair('수수료', '0.15%(정규장과 같음)') + pair('평단·손익 반영', '체결 즉시')
        : pair('적용 시세', '다음 개장 뒤 앱이 처음 받는 유효 시세(30초 이내 거래)') + pair('체결 시점', '개장 ' + (s.openAt ? kst(s.openAt) : '—') + ' 이후 · 지나간 시가로 소급 안 함') + pair('보호 범위', '접수 기준가 ±10% 밖이면 자동 취소') + pair('취소', '체결 전까지 언제든 · 주문 내역에서') + pair('수수료', '0.15%(정규장과 같음)') + pair('평단·손익 반영', '체결되는 순간');
      preview();
    }
    const read = () => PF.parseQty($('#qty').value);
    function preview() {
      const q = src()[w.sym], qty = read(), b = book();
      let reason = '';
      if (!q?.p4) reason = '시세 대기 중';
      else if (!qty) reason = '0.01주 단위로 입력하세요';
      const ref = q?.p4 || 0n, n = q?.p4 && qty ? PF.notional(ref, PF.USD_F, qty) : 0n, fe = PF.fee(n);
      const band = !live ? 0 : !ah ? 100 : how === 'close' ? 0 : O.RESERVE_BAND_BP;
      const maxN = qty ? PF.notional(ref * BigInt(10000 + band) / 10000n, PF.USD_F, qty) : 0n, maxTotal = maxN + PF.fee(maxN);
      const cash = live ? O.availCash(b) : BigInt(b.cashMu), have = live ? O.availQty(b, w.sym) : BigInt(b.pos[w.sym]?.q || 0);
      if (!reason && n < PF.MU) reason = '최소 주문은 $1이에요';
      if (!reason && buy && cash < (band ? maxTotal : n + fe)) reason = '쓸 수 있는 시드가 부족해요';
      if (!reason && !buy && qty > have) reason = '매도 가능한 수량을 넘었어요';
      if (!reason && live && ah && how === 'reserve' && (b.orders || []).filter(o => o.status === 'pending').length >= O.MAX_PENDING) reason = '예약은 최대 ' + O.MAX_PENDING + '건까지예요';
      if (!reason && live && ah && how === 'reserve' && !s.openAt) reason = '다음 개장 시각 확인 불가';
      $('#calc').innerHTML = '<div class="box">' + pair('쓸 수 있는 현금', usd(cash)) + pair('명목(현재 기준) · 수수료 0.15%', usd(n) + ' · $' + PF.fmtMu(fe, 4)) + pair(buy ? '출금 예상' : '입금 예상', usd(buy ? n + fe : n - fe)) + (band ? pair(how === 'reserve' && ah ? '묶이는 시드(최대)' : '허용 범위', buy ? (ah ? usd(maxTotal) : '표시가 +1% 이내 · 최대 ' + usd(maxTotal)) : (ah ? qs(qty || 0n) + ' 묶임' : '표시가 −1% 이상')) : '') + '</div>';
      $('#confirm').textContent = reason || qs(qty) + ' ' + (!live ? '예시 시세로 연습 ' : !ah ? '다음 유효 시세로 모의 ' : how === 'close' ? '종가 체결로 모의 ' : '다음 개장 예약 ') + (buy ? '매수' : '매도');
      $('#confirm').disabled = !!reason; return reason ? null : { qty, q };
    }
    if (ah) { $('#hClose').onclick = () => { how = 'close'; setGuide(); }; $('#hRes').onclick = () => { how = 'reserve'; setGuide(); }; }
    $('#qty').oninput = preview;
    for (const id of ['sub', 'add']) $('#' + id).onclick = () => { const v = read() || 1n, nv = v + (id === 'add' ? 1n : -1n); $('#qty').value = (Number(nv > 0n ? nv : 1n) / 100).toFixed(2); preview(); };
    $('#confirm').onclick = async () => {
      const p = preview(); if (!p) return;
      $('#confirm').disabled = true;
      if (live && ah && how === 'reserve') {
        const r = O.placeReserve(book(), { id: 'R' + now().toString(36) + Math.random().toString(36).slice(2, 6), side: buy ? 'BUY' : 'SELL', sym: w.sym, qty: p.qty, refP4: p.q.p4, placedAt: now(), targetOpen: s.openAt });
        if (!r.ok) { say('예약 실패 · ' + r.why); $('#confirm').disabled = false; return; }
        save(); closeSheet(); play('ok'); say('예약 접수 · ' + w.sym + ' ' + qs(p.qty) + ' ' + (buy ? '매수' : '매도') + ' · 개장 ' + kst(s.openAt) + ' 이후 체결'); render(); return;
      }
      if (live && ah) { await closeFill(w, buy, p.qty); return; }
      pending = { id: Math.random().toString(36).slice(2), sym: w.sym, side: buy ? 'BUY' : 'SELL', qty: p.qty, seenP4: p.q.p4, lastTs: p.q.ts, acceptedAt: now(), live };
      closeSheet(); say((buy ? '매수' : '매도') + ' 접수 · ' + w.sym + ' ' + qs(p.qty) + (live ? ' · 다음 유효 시세를 기다려요' : ''));
      tick(); render();
    };
    setGuide(); preview();
  }

  // 종가 체결: 직전 종가(Finnhub c, 마감 시각 근처) + 최신 장외가(mkt/q) → 불리한 쪽
  async function closeFill(w, buy, qty) {
    const lc = lastClose(now());
    let closeP4 = null, extP4 = null;
    if (sim) { const f = quotes.fx[w.sym]; closeP4 = f.p4; extP4 = sim.ext?.[w.sym] ?? null; }
    else {
      const f = await quotes.finnhub(w.sym);
      if (f && lc && f.ts >= lc - 15 * 60000 && f.ts <= now()) closeP4 = PF.toP4(f.p.toFixed(4));
      const l = quotes.live[w.sym];
      if (l?.p4 && lc) { if (l.ts > lc + 60000) extP4 = l.p4; else if (!closeP4 && l.ts >= lc - 15 * 60000) closeP4 = l.p4; }
    }
    if (closeP4 == null && extP4 == null) { say('직전 종가를 확인할 수 없어요 · 예약 주문을 이용해 주세요'); $('#confirm').disabled = false; return; }
    const b = getAcc().invest.book, r = O.fillAtClose(b, { side: buy ? 'BUY' : 'SELL', sym: w.sym, qty }, closeP4, extP4);
    if (!r.ok) { say('체결 거절 · ' + ({ cash: '쓸 수 있는 시드 부족', qty: '매도 가능 수량 부족', noprice: '가격 없음' }[r.why] || r.why)); $('#confirm').disabled = false; return; }
    O.logFill(b, { id: 'C' + now().toString(36), kind: 'close', side: buy ? 'BUY' : 'SELL', sym: w.sym, qty: String(qty), status: 'filled', fillP4: String(r.p4), basis: r.basis, feeMu: String(r.fee), placedAt: now(), endedAt: now() });
    save(); onTrade?.(); closeSheet(); play('ok');
    say(w.sym + ' ' + qs(qty) + ' 종가 체결 · ' + p4s(r.p4) + (r.basis === 'ext' ? '(장외가가 불리해 장외가 적용)' : '(직전 종가)')); render();
  }

  // 정규장 대기 주문 처리: 3초마다
  async function tick() {
    if (!pending) return;
    const o = pending; let q = null;
    if (o.live && !sim) {
      const f = await quotes.finnhub(o.sym);
      if (f) q = { p4: PF.toP4(f.p.toFixed(4)), ts: f.ts, rt: Date.now() };
      const l = quotes.live[o.sym]; if (l?.p4 && (!q || l.ts > q.ts)) q = { p4: l.p4, ts: l.ts, rt: l.rt };
    } else { const f = quotes.fx[o.sym]; if (f) q = sim ? { p4: f.p4, ts: now() - 500, rt: now() } : { p4: f.p4, ts: f.ts, rt: f.rt }; }
    if (pending !== o) return;
    const v = judgeFill(o, q, now(), o.live ? t => sess(t).open : () => true);
    if (v === 'wait') return;
    pending = null;
    const b = o.live ? getAcc().invest.book : practice;
    if (v === 'fill') {
      if (o.live && (o.side === 'BUY' ? O.availCash(b) < PF.notional(q.p4, PF.USD_F, o.qty) + PF.fee(PF.notional(q.p4, PF.USD_F, o.qty)) : O.availQty(b, o.sym) < o.qty)) { say('체결 거절 · 묶인 시드·수량 제외 부족'); render(); return; }
      const r = o.side === 'BUY' ? PF.buy(b, o.sym, q.p4, PF.USD_F, o.qty) : PF.sell(b, o.sym, q.p4, PF.USD_F, o.qty);
      if (r.ok) { play('ok'); say(o.sym + ' ' + qs(o.qty) + ' 모의 ' + (o.side === 'BUY' ? '매수' : '매도') + ' 체결 · ' + p4s(q.p4)); if (o.live) { O.logFill(b, { id: 'M' + now().toString(36), kind: 'market', side: o.side, sym: o.sym, qty: String(o.qty), status: 'filled', fillP4: String(q.p4), feeMu: String(r.fee), placedAt: o.acceptedAt, endedAt: now() }); save(); onTrade?.(); } }
      else say('체결 거절 · ' + ({ cash: '시드 부족', qty: '수량 확인', min: '최소 $1' }[r.why] || r.why));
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
        if (now() < o.targetOpen) continue;
        let q = null;
        if (sim) { const f = quotes.fx[o.sym]; if (f) q = { p4: sim.price?.[o.sym] ?? f.p4, ts: now() - 500, rt: now() }; }
        else { const f = await quotes.finnhub(o.sym); if (f) q = { p4: PF.toP4(f.p.toFixed(4)), ts: f.ts, rt: Date.now() }; }
        const v = O.judgeReserve(o, q, now(), t => sess(t).open);
        if (v === 'fill') { const r = O.fillReserve(b, o.id, BigInt(q.p4), now()); changed = true; say(r.ok ? o.sym + ' 예약 ' + (o.side === 'BUY' ? '매수' : '매도') + ' 체결 · ' + p4s(q.p4) + ' · 평단·손익 반영' : o.sym + ' 예약 체결 실패 · ' + r.why); if (r.ok) play('ok'); }
        else if (v === 'range') { O.cancelReserve(b, o.id, now(), 'range'); changed = true; say(o.sym + ' 예약 취소 · 개장가가 기준가 ±10% 밖이에요'); }
      }
    } finally { busyRes = false; }
    if (changed) { save(); onTrade?.(); render(); }
  }
  setInterval(() => { tick(); processReserves(); if (pending) render(); }, sim ? 1000 : 3000);
  setInterval(processReserves, 10000);

  function book_() {
    const s = summary(), b = book();
    modal('내 모의 자산 · ' + (isLive() ? '실전 시드' : '연습'), '<div class="box">' + pair('현금', usd(s.cash)) + (isLive() ? pair('· 예약에 묶인 시드', usd(b.reservedMu || 0)) : '') + pair('주식 평가액', usd(s.value)) + pair('순자산', usd(s.equity)) + pair('부채 · 부채비율', '$0 · ' + (s.equity > 0n ? '0%' : '—')) + '</div>'
      + pair('누적 실현손익', usd(s.realized)) + pair('평가손익', usd(s.unreal)) + pair('누적 매매 수익률', s.returnBp == null ? '—' : sgn(s.returnBp / 100) + '%') + pair('수수료 합계', usd(b.feesMu))
      + (isLive() ? pair('받은 시드(웨이브 승리)', usd(getAcc().invest.issuedMu)) : '') + '<p>현금과 평가액에 손익이 이미 들어가 있어요. 예약에 묶인 시드도 순자산에 포함돼요. 수익률은 (실현+평가손익)÷누적 매수원가예요. 시세가 없는 종목은 원가로 평가해요.</p><div class="row"><button class="outline" id="hist2">주문 내역</button><button class="go" id="owned">보유 종목 보기</button></div>');
    $('#owned').onclick = () => { closeSheet(); filter = 1; $$('.filters button:not(#rankbtn):not(#histbtn)').forEach((x, j) => x.classList.toggle('on', j === 1)); render(); };
    $('#hist2').onclick = history;
  }
  function bind() {
    $('#book').onclick = book_; $('#search').oninput = render; $('#histbtn').onclick = history;
    $$('.filters button:not(#rankbtn):not(#histbtn)').forEach((x, i) => x.onclick = () => { filter = i; $$('.filters button:not(#rankbtn):not(#histbtn)').forEach((y, j) => y.classList.toggle('on', i === j)); render(); });
  }
  return { render, bind, processReserves, get pending() { return pending; }, practice, setMode: m => { mode = m; render(); } };
}
