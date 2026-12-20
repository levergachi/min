// 주식 탭: 달러 시드 모의투자 (실전 시드 = 실제 시세 / 연습 = 예시 시세, 원장 분리)
import * as PF from '../shared/portfolio.js?v=p2-3';
import { judgeFill, usSession, ORDER_TTL } from '../shared/market.js?v=p2-3';
import { WATCH } from '../shared/themes.js?v=p2-3';

const usd = mu => '$' + PF.fmtMu(mu);
const sgn = v => (v > 0 ? '+' : '') + v.toFixed(2);
const kst = ms => new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms));
const ago = ms => { const s = Math.max(0, Math.round((Date.now() - ms) / 1000)); return s < 90 ? s + '초 전' : s < 5400 ? Math.round(s / 60) + '분 전' : kst(ms); };
const dur = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? Math.floor(m / 60) + '시간 ' + (m % 60) + '분' : m + '분'; };

export function createStock(ctx) {
  const { $, $$, modal, closeSheet, say, play, getAcc, save, quotes, net, onTrade } = ctx;
  const practice = PF.newBook(100n * PF.MU);                 // 연습 지갑: 예시 시세 전용, 저장·순위 없음
  let mode = 'live', filter = 0, pending = null, timer = 0;
  const isLive = () => mode === 'live' && net.st.status === 'online';
  const book = () => isLive() ? getAcc().invest.book : practice;
  const src = () => isLive() ? quotes.live : quotes.fx;
  const open = t => isLive() ? usSession(t).open : true;
  const marks = () => { const m = {}; for (const [s, q] of Object.entries(src())) if (q?.p4) m[s] = q.p4; return m; };
  const summary = () => PF.mark(book(), marks(), PF.USD_F);

  function sessionLine() {
    if (!isLive()) return net.st.status !== 'online' ? '서버 연결 전 · 연습 지갑(예시 시세, 실제 가격 아님)만 열려 있어요' : '연습 지갑 · 예시 시세(실제 가격 아님) · 즉시 체결 연습';
    const s = usSession(Date.now());
    if (s.open) return '미국 정규장 열림 · 체결 가능';
    return s.state === 'UNKNOWN' ? '거래소 달력 확인 불가 · 체결 닫힘' : s.reason + ' · 다음 개장 ' + (s.openAt ? kst(s.openAt) + '(' + dur(s.openAt - Date.now()) + ' 뒤)' : '확인 중') + ' · 시세 보기만 가능';
  }

  function render() {
    const el = $('#stock'); if (!el || el.hidden) return;
    const sm = summary(), live = isLive(), b = book();
    const online = net.st.status === 'online', eff = live ? 'live' : 'practice';
    $('#seg').innerHTML = ['live', 'practice'].map(k => '<button class="' + (eff === k ? 'on' : '') + '" data-m="' + k + '" aria-pressed="' + (eff === k) + '" ' + (k === 'live' && !online ? 'disabled' : '') + '>' + (k === 'live' ? (online ? '실전 시드 · 실시세' : '실전 시드 · 연결 필요') : '연습 · 예시 시세') + '</button>').join('');
    $$('#seg button').forEach(x => x.onclick = () => { if (pending) { say('대기 중인 주문이 끝나면 바꿀 수 있어요'); return; } mode = x.dataset.m; render(); });
    $('#book').innerHTML = [['현금', sm.cash], ['평가액', sm.value], ['순자산 ›', sm.equity]].map(a => '<div><small>' + a[0] + '</small><b>' + usd(a[1]) + '</b></div>').join('');
    $('#session').textContent = sessionLine();
    $('#session').className = 'warning ' + (live && usSession(Date.now()).open ? 'openmk' : '');
    const term = $('#search').value.trim().toUpperCase();
    const rows = WATCH.map((w, i) => {
      const q = src()[w.sym], pos = b.pos[w.sym];
      if (!(w.name.toUpperCase() + w.sym).includes(term) || (filter === 1 && !pos)) return '';
      const price = q ? '$' + q.p.toFixed(2) : '—', chg = q?.chg != null ? '<small class="' + (q.chg >= 0 ? 'up' : 'dn') + '">일간 ' + sgn(q.chg) + '%</small>' : '<small>시세 대기</small>';
      const when = q ? '<small class="when">' + (q.src === '예시' ? '예시' : ago(q.ts)) + '</small>' : '';
      const hold = pos ? (Number(pos.q) / 100).toFixed(2) + '주' : w.theme;
      const pend = pending && pending.sym === w.sym ? '<small class="pend">' + (pending.side === 'BUY' ? '매수' : '매도') + ' 대기 ' + Math.max(0, Math.ceil((pending.acceptedAt + ORDER_TTL - Date.now()) / 1000)) + '초</small>' : '';
      return '<div class="quote"><button class="qleft" data-d="' + i + '"><b>' + w.sym + ' ›</b><small>' + w.name + ' · ' + hold + '</small>' + pend + '</button><span class="qmid"><b>' + price + '</b>' + chg + when + '</span><button class="trade" data-b="' + i + '" ' + (q ? '' : 'disabled') + '>매수</button><button class="trade sell" data-s="' + i + '" ' + (pos && q ? '' : 'disabled') + '>매도</button></div>';
    }).join('');
    $('#quotes').innerHTML = rows || '<p class="warning">' + (filter === 1 ? '보유 종목이 없어요.' : '조건에 맞는 종목이 없어요.') + '</p>';
    $$('[data-d]').forEach(x => x.onclick = () => detail(WATCH[x.dataset.d]));
    $$('[data-b]').forEach(x => x.onclick = () => order(WATCH[x.dataset.b], true));
    $$('[data-s]').forEach(x => x.onclick = () => order(WATCH[x.dataset.s], false));
  }

  function position(w) {
    const q = src()[w.sym], p = book().pos[w.sym], f = PF.USD_F;
    const q100 = p ? BigInt(p.q) : 0n, cost = p ? BigInt(p.costMu) : 0n;
    const val = p && q ? PF.notional(q.p4, f, q100) : cost;
    return '<div class="box">' + pair('현재가 · 일간', q ? '$' + q.p.toFixed(2) + ' · ' + (q.chg != null ? sgn(q.chg) + '%' : '—') : '시세 대기')
      + pair('시세 시각', q ? (q.src === '예시' ? '예시 시세' : kst(q.ts) + ' · ' + q.src) : '—')
      + pair('보유 · 평단', p ? (Number(q100) / 100).toFixed(2) + '주 · ' + usd(cost * 100n / q100) : '— · —')
      + pair('평가액 · 수익률', p ? usd(val) + ' · ' + sgn(Number((val - cost) * 10000n / cost) / 100) + '%' : '—')
      + pair('실현손익', p ? usd(p.realizedMu) : '—') + '</div>';
  }
  const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';
  const disclaim = w => '<p class="small">게임 모의투자 · 실제 주문·환전·결제 없음 · 투자 권유 아님.' + (w.lev ? ' 일간 3배 목표 ETF는 장기 수익률이 지수의 3배와 다를 수 있어요.' : '') + '</p>';

  function detail(w) {
    modal(w.sym + ' · ' + w.name, '<p>테마: ' + w.theme + ' · ' + (isLive() ? '실전 시드 지갑' : '연습 지갑') + '</p>' + position(w) + disclaim(w) + '<div class="row"><button id="db" class="go">모의 매수</button><button id="ds" class="outline" ' + (book().pos[w.sym] ? '' : 'disabled') + '>모의 매도</button></div>');
    $('#db').onclick = () => order(w, true); $('#ds').onclick = () => order(w, false);
  }

  function order(w, buy) {
    if (ctx.readonly?.()) { say('다른 탭에서 플레이 중이에요 · 이 탭은 보기 전용'); return; }
    if (pending) { say('대기 중인 주문이 있어요 · ' + pending.sym); return; }
    const live = isLive();
    modal(w.sym + ' · 모의 ' + (buy ? '매수' : '매도'), '<p>' + (live ? '실전 시드 · 접수 뒤 첫 유효 시세(30초 이내 거래)에 전량 체결, 45초 안에 없으면 취소' : '연습 지갑 · 예시 시세로 바로 체결') + '</p>' + position(w)
      + '<div class="row"><button id="sub" class="outline" aria-label="0.01주 줄이기">−0.01</button><input id="qty" inputmode="decimal" aria-label="주문 수량(주)" value="' + (buy ? '0.10' : '0.01') + '"><button id="add" class="outline" aria-label="0.01주 늘리기">+0.01</button></div>'
      + '<div id="calc"></div>' + disclaim(w) + '<button class="go" id="confirm"></button>');
    const read = () => PF.parseQty($('#qty').value);
    function preview() {
      const q = src()[w.sym], qty = read(), b = book();
      let reason = '';
      if (!q?.p4) reason = '시세 대기 중';
      else if (!qty) reason = '0.01주 단위로 입력하세요';
      else if (live && !usSession(Date.now()).open) reason = '장 마감 · 정규장에 주문할 수 있어요';
      const n = q?.p4 && qty ? PF.notional(q.p4, PF.USD_F, qty) : 0n, fe = PF.fee(n);
      const maxN = q?.p4 && qty ? PF.notional(q.p4 * 10100n / 10000n, PF.USD_F, qty) : 0n, maxTotal = maxN + PF.fee(maxN);
      const have = b.pos[w.sym] ? BigInt(b.pos[w.sym].q) : 0n;
      if (!reason && n < PF.MU) reason = '최소 주문은 $1이에요';
      if (!reason && buy && BigInt(b.cashMu) < (live ? maxTotal : n + fe)) reason = '시드가 부족해요';
      if (!reason && !buy && qty > have) reason = '보유 수량을 넘었어요';
      $('#calc').innerHTML = '<div class="box">' + pair('현금', usd(b.cashMu)) + pair('명목 · 수수료 0.15%', usd(n) + ' · ' + '$' + PF.fmtMu(fe, 4)) + pair(buy ? '출금 예정' : '입금 예정', usd(buy ? n + fe : n - fe)) + (live ? pair('허용 범위', buy ? '표시가 +1% 이내 · 최대 ' + usd(maxTotal) : '표시가 −1% 이상') : '') + '</div>';
      $('#confirm').textContent = reason || (Number(qty) / 100).toFixed(2) + '주 ' + (live ? '다음 유효 시세로 모의 ' : '예시 시세로 연습 ') + (buy ? '매수' : '매도');
      $('#confirm').disabled = !!reason; return reason ? null : { qty, q, maxTotal };
    }
    $('#qty').oninput = preview;
    for (const id of ['sub', 'add']) $('#' + id).onclick = () => { const v = read() || 1n; $('#qty').value = (Number(v + (id === 'add' ? 1n : -1n) > 0n ? v + (id === 'add' ? 1n : -1n) : 1n) / 100).toFixed(2); preview(); };
    $('#confirm').onclick = () => {
      const p = preview(); if (!p) return;
      pending = { id: Math.random().toString(36).slice(2), sym: w.sym, side: buy ? 'BUY' : 'SELL', qty: p.qty, seenP4: p.q.p4, lastTs: p.q.ts, acceptedAt: Date.now(), live, reserveMu: buy ? p.maxTotal : 0n };
      closeSheet(); say((buy ? '매수' : '매도') + ' 접수 · ' + w.sym + ' ' + (Number(p.qty) / 100).toFixed(2) + '주' + (live ? ' · 다음 유효 시세를 기다려요' : ''));
      tick(); render();
    };
    preview();
  }

  // 대기 주문 처리: 3초마다(실전) / 예시 시세 갱신마다(연습)
  async function tick() {
    if (!pending) return;
    const o = pending; let q = null;
    if (o.live) {
      const f = await quotes.finnhub(o.sym);
      if (f) q = { p4: PF.toP4(f.p.toFixed(4)), ts: f.ts, rt: Date.now() };
      const l = quotes.live[o.sym]; if (l?.p4 && (!q || l.ts > q.ts)) q = { p4: l.p4, ts: l.ts, rt: l.rt };
    } else { const f = quotes.fx[o.sym]; if (f) q = { p4: f.p4, ts: f.ts, rt: f.rt }; }
    if (pending !== o) return;
    const v = judgeFill(o, q, Date.now(), o.live ? t => usSession(t).open : () => true);
    if (v === 'wait') return;
    pending = null;
    const b = o.live ? getAcc().invest.book : practice;
    if (v === 'fill') {
      const r = o.side === 'BUY' ? PF.buy(b, o.sym, q.p4, PF.USD_F, o.qty) : PF.sell(b, o.sym, q.p4, PF.USD_F, o.qty);
      if (r.ok) { play('ok'); say(o.sym + ' ' + (Number(o.qty) / 100).toFixed(2) + '주 모의 ' + (o.side === 'BUY' ? '매수' : '매도') + ' 체결 · $' + (Number(q.p4) / 10000).toFixed(2)); if (o.live) { save(); onTrade?.(); } }
      else say('체결 거절 · ' + ({ cash: '시드 부족', qty: '수량 확인', min: '최소 $1' }[r.why] || r.why));
    } else say({ range: '가격이 허용 범위(±1%)를 벗어나 취소됐어요', expired: '45초 안에 유효 시세가 없어 취소됐어요', closed: '장이 닫혀 취소됐어요' }[v]);
    render();
  }
  timer = setInterval(() => { tick(); if (pending) render(); }, 3000);

  function book_() {
    const s = summary(), b = book();
    modal('내 모의 자산 · ' + (isLive() ? '실전 시드' : '연습'), '<div class="box">' + pair('현금', usd(s.cash)) + pair('주식 평가액', usd(s.value)) + pair('순자산', usd(s.equity)) + pair('부채 · 부채비율', '$0 · ' + (s.equity > 0n ? '0%' : '—')) + '</div>'
      + pair('누적 실현손익', usd(s.realized)) + pair('평가손익', usd(s.unreal)) + pair('누적 매매 수익률', s.returnBp == null ? '—' : sgn(s.returnBp / 100) + '%') + pair('수수료 합계', usd(b.feesMu))
      + (isLive() ? pair('받은 시드(웨이브 승리)', usd(getAcc().invest.issuedMu)) : '') + '<p>현금과 평가액에 손익이 이미 들어가 있어요. 수익률은 (실현+평가손익)÷누적 매수원가예요. 시세가 없는 종목은 원가로 평가해요.</p><button class="go" id="owned">보유 종목 보기</button>');
    $('#owned').onclick = () => { closeSheet(); filter = 1; $$('.filters button:not(#rankbtn)').forEach((x, j) => x.classList.toggle('on', j === 1)); render(); };
  }
  function bind() {
    $('#book').onclick = book_; $('#search').oninput = render;
    $$('.filters button:not(#rankbtn)').forEach((x, i) => x.onclick = () => { filter = i; $$('.filters button:not(#rankbtn)').forEach((y, j) => y.classList.toggle('on', i === j)); render(); });
  }
  return { render, bind, summary: () => PF.mark(getAcc().invest.book, (() => { const m = {}; for (const [s, q] of Object.entries(quotes.live)) if (q?.p4) m[s] = q.p4; return m; })(), PF.USD_F), get pending() { return pending; }, practice, setMode: m => { mode = m; render(); } };
}
