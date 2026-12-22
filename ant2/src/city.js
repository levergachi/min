// 개미시티 2D · 1단계 도시 데이터 — 확정 2(×3 정산)·확정 7(평단 아파트·본전항·결근개미·분실물센터)·확정 3(용병 뽑기·합성)
// 계산은 shared/ 순수 모듈(Claude Opus 5.6 구현)에만 맡기고, 이 파일은 데이터 로드·저장·바텀시트 UI만 담당한다.
import * as S3 from '../shared/settle3x.js?v=p2-7';
import * as AP from '../shared/apartment.js?v=p2-7';
import * as AB from '../shared/absence.js?v=p2-7';
import * as LF from '../shared/lostfound.js?v=p2-7';
import * as MG from '../shared/merge3.js?v=p2-7';
import { SPIN_COST } from '../shared/slot.js?v=p2-7';

const DATA = (typeof window !== 'undefined' && window.AC2_DATA) || {};
const URL_CHARTS = DATA.charts || '/charts.json';
const URL_STOCKS = DATA.stocks || '/stocks.json';
const URL_ROSTER = DATA.roster || 'data/roster.json';
const ABS_OPEN_KEY = 'ac2:v1:absopen';
const IMG = n => 'assets/top3/' + n;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const won = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + '$' + Math.abs(n).toFixed(2);
const dayKo = k => (k && k.length === 6 ? k.slice(2, 4) + '/' + k.slice(4, 6) : String(k || ''));

export function createCity(ctx) {
  const { modal, closeSheet, say, play, getAcc, save, store, openChat, spendGold, copy } = ctx;
  let $, $$;
  const st = {
    loaded: false, error: '', items: {}, names: {}, bases: {}, harbor: null, changes: null,
    rosterOk: false, col: null, openAbs: [], settled: null, finishedNow: [], foundNow: [], lastDay: '',
  };
  $ = ctx.$; $$ = ctx.$$;

  // ── 저장 ──
  const readOpen = () => { try { const v = JSON.parse(store.getItem(ABS_OPEN_KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
  const writeOpen = () => { try { store.setItem(ABS_OPEN_KEY, JSON.stringify(st.openAbs.slice(-8))); } catch {} };

  async function load() {
    try {
      const [ch, sk, ro] = await Promise.all([
        fetch(URL_CHARTS, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch(URL_STOCKS, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
        fetch(URL_ROSTER, { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).catch(() => null),
      ]);
      if (ch && ch.items) {
        st.items = ch.items;
        st.bases = AP.buildFloorBases(st.items);
        st.harbor = AP.buildApartmentFromCharts(st.items);
        st.changes = LF.buildChanges(st.items);
        st.loaded = true;
      }
      if (sk && sk.items) for (const x of sk.items) if (x && x.t) st.names[x.t] = String(x.n || x.t).replace(/\([^)]*\)\s*$/, '').trim();
      if (ro) {
        try { st.rosterOk = MG.loadRoster(ro).length === 0; st.roster = ro.roster || []; st.rosterIndex = null; } catch { st.rosterOk = false; }
      }
      st.col = st.rosterOk ? MG.unpackCollection(getAcc().col) : null;
      st.openAbs = readOpen();
      settle(true);
      refresh(true);
    } catch (e) {
      st.error = String((e && e.message) || e);
    }
    updateChips();
    return st;
  }

  // ── 확정 2: ×3 일별 정산 ──
  function settle(quiet = false) {
    if (!st.loaded) return { events: [], held: [] };
    const acc = getAcc(), book = acc.invest.book;
    const upto = sym => (st.items[sym] && st.items[sym].d ? st.items[sym].d.at(-1) : '');
    const syms = Object.keys(book.pos || {});
    try {
      if (syms.length) S3.migrate3x(book, S3.lastCloses(st.items, syms, upto));
      const out = S3.settleFromCharts(book, st.items, { upto });
      st.settled = out;
      if (out.events.length) {
        save();
        if (!quiet) {
          const lines = S3.eventLines(out.events);
          say(lines.slice(0, 2).join(' · ') + (lines.length > 2 ? ' 외 ' + (lines.length - 2) : ''), 5200);
          play(out.events.some(e => e.closed) ? 'leak' : 'ok');
        }
      }
      return out;
    } catch (e) {
      return { events: [], held: [], error: String(e && e.message || e) };
    }
  }

  // ── 거래 시점의 거래일·등락률 (×3 정산 기준) ──
  function prevDayBefore(sym, day) {
    const d = st.items[sym] && st.items[sym].d; if (!d) return '';
    for (let i = d.length - 1; i >= 0; i--) if (d[i] < day) return d[i];
    return '';
  }
  function chgOfDay(sym, day) {
    const it = st.items[sym]; if (!it || !it.d) return null;
    const i = it.d.indexOf(day);
    if (i > 0 && it.p[i] > 0 && it.p[i - 1] > 0) return (it.p[i] / it.p[i - 1] - 1) * 100;
    const n = it.d.length - 1;
    if (n > 0 && it.p[n] > 0 && it.p[n - 1] > 0) return (it.p[n] / it.p[n - 1] - 1) * 100;
    return null;
  }
  /** 체결 시점 정보 → buy3x/sell3x 에 넘길 {day, chg, prevDay} */
  function tradeAt(sym, quote, sim, simNow) {
    const last = st.items[sym] && st.items[sym].d ? st.items[sym].d.at(-1) || '' : '';
    if (sim) { const day = last || S3.tradeDayOf(simNow || Date.now(), sym); return { day, chg: quote && Number.isFinite(quote.chg) ? quote.chg : chgOfDay(sym, day), prevDay: prevDayBefore(sym, day) }; }
    const qday = quote && quote.ts ? S3.tradeDayOf(quote.ts, sym) : '';
    const nowDay = S3.tradeDayOf(Date.now(), sym);
    const day = qday || nowDay || last;
    let chg = null;
    if (quote && Number.isFinite(quote.chg) && (!quote.ts || S3.tradeDayOf(quote.ts, sym) === day)) chg = quote.chg;
    if (chg == null) chg = chgOfDay(sym, day);
    return { day, chg, prevDay: prevDayBefore(sym, day) };
  }

  // ── 확정 7 ② 결근개미 + ③ 분실물센터 갱신 ──
  function refresh(quiet = false) {
    const acc = getAcc();
    if (st.loaded && st.changes) {
      try {
        const all = [...st.openAbs, ...(acc.absence || [])];
        const r = AB.refreshCases(all, st.items);
        const open = [], done = [];
        for (const c of r.list) (c.done ? done : open).push(c);
        st.openAbs = open; writeOpen();
        acc.absence = AB.forCloud(done);
        st.finishedNow = r.finished || [];
        const lr = LF.refreshReports(acc.lost || [], st.changes);
        st.foundNow = lr.found || [];
        acc.lost = lr.list;
        if (st.finishedNow.length || st.foundNow.length) {
          save();
          if (!quiet) {
            if (st.finishedNow.length) say('인사평가서 도착 · 결근개미 평가가 끝났어요', 3600);
            if (st.foundNow.length) say('분실물 발견! 우편함을 확인해 보세요', 3600);
          }
        }
      } catch {}
    }
    updateChips();
  }
  function updateChips() {
    const a = $('#chip-att'), l = $('#chip-lost'), p = $('#chip-apt');
    if (p) p.innerHTML = '<img src="' + IMG('02_apt_cutaway_floors.webp') + '" alt="" width="20" height="20"><span>아파트</span>';
    if (!a || !l) return;
    const acc = getAcc();
    const nDone = (acc.absence || []).length;
    a.innerHTML = '<img src="' + IMG('09_absent_ant_chill.webp') + '" alt="" width="20" height="20"><span>근태 기록</span>' + (nDone ? '<b>' + nDone + '</b>' : '');
    const found = (acc.lost || []).filter(r => r.f).length;
    l.innerHTML = '<img src="' + IMG('13_mailbox_icon.webp') + '" alt="" width="20" height="20"><span>분실물</span>' + (found ? '<b>' + found + '</b>' : '');
  }

  // ── 확정 7 ① 평단 아파트 + 본전항 ──
  function apartmentFor(sym, avgP4) {
    const it = st.items[sym]; if (!it || !it.p) return null;
    const ap = AP.apartmentOf(it.p, avgP4 ?? null, { sym, base: AP.baseOf(sym, st.bases) });
    if (!ap) return null;
    const mine = (getAcc().harbor || {})[sym];
    const ship = mine ? AP.myShip(it, mine, sym) : null;
    const hs = st.harbor && st.harbor.bySym ? st.harbor.bySym[sym] : null;
    const harbor = hs ? { today: hs.today, longest: hs.longest } : null;
    const lines = AP.shareLines({ sym, ap, harbor, ship });
    return { ap, ship, harbor, lines, day: it.d ? it.d.at(-1) : null };
  }
  function apartmentHtml(sym, avgP4) {
    const info = apartmentFor(sym, avgP4);
    if (!info) return '<p class="small">차트 데이터가 준비되면 평단 아파트가 열려요.</p>';
    const { ap, ship, harbor } = info;
    const it = st.items[sym];
    const returns = it && it.p ? AP.returningOn(it.p, it.p.length - 1, { sym }).length : 0;
    const nm = AP.floorName;
    const mine = ap.floor == null ? '아직 입주 전(모의 매수 = 입주)' : (ap.lit ? '불 켜짐 · 원복' : (ap.blackoutDays == null ? '정전(기록 이전)' : '정전 ' + ap.blackoutDays + '일째'));
    const gap = ap.floor == null ? '—' : (ap.lit ? (ap.curFloor - ap.floor) + '층 위' : ap.gapFloors + '층 아래');
    const shipLine = ship ? (ship.status === 'returned' ? '귀항 완료 · ' + ship.days + '거래일' + (ship.msg ? ' — "' + ship.msg + '"' : '') : ship.status === 'sunk' ? '침몰 · ' + ship.days + '거래일' : '표류 중 · ' + ship.days + '거래일째') : '내 배 없음';
    return '<div class="apt">'
      + '<div class="apt-row"><img class="apt-ico" src="' + IMG('02_apt_cutaway_floors.webp') + '" alt="" width="34" height="34"><div><b>' + esc(nm(ap.curFloor)) + '</b> 엘리베이터 · <small>' + esc(mine) + '</small></div>'
      + '<img class="apt-ico" src="' + IMG('03_apt_elevator_car.webp') + '" alt="" width="26" height="26"></div>'
      + '<div class="apt-grid"><span>내 평단 <b>' + (ap.floor == null ? '—' : esc(nm(ap.floor))) + '</b></span><span>현재 <b>' + esc(nm(ap.curFloor)) + '</b></span><span>거리 <b>' + esc(gap) + '</b></span></div>'
      + (ap.mineAbandoned ? '<p class="small warn">최근 ' + ap.recordDays + '거래일 동안 불이 켜진 적 없는 층(폐건물)입니다.</p>' : '')
      + '<div class="ship-line"><img src="' + IMG('06_boat_bonjeon_main.webp') + '" alt="" width="28" height="28"><span>본전항 · ' + esc(shipLine) + '</span></div>'
      + '<div class="apt-row2"><small>오늘 이 종목 ' + (harbor ? harbor.today : 0) + '척 귀항 · 최장 표류 ' + (harbor ? harbor.longest : 0) + '거래일' + (returns ? ' · 방금 귀항 ' + returns + '척' : '') + '</small></div>'
      + '<div class="row"><button class="outline" id="aptCopy">공유 문구 복사</button><button class="outline" id="boatSel">' + (ship ? '내 배 상태' : '출항 인사 남기기') + '</button></div>'
      + '</div>';
  }
  function bindApartment(sym, avgP4) {
    const info = apartmentFor(sym, avgP4); if (!info) return;
    const c = $('#aptCopy'); if (c) c.onclick = () => copy(info.lines.join('\n'), '공유 문구를 복사했어요');
    const b = $('#boatSel'); if (b) b.onclick = () => shipSheet(sym);
  }
  function shipSheet(sym, done) {
    const acc = getAcc();
    const it = st.items[sym];
    const mine = (acc.harbor || {})[sym];
    const info = apartmentFor(sym, null);
    const day = it && it.d ? it.d.at(-1) : '';
    let html = '<p>모의 $100을 들고 출항한 가상의 배가 <b>일별 ×3 정산</b>으로 처음 $100을 회복하면 귀항하고, $0이 되면 침몰해요. 출항 때 남긴 말은 귀항할 때까지 봉인됩니다. (보상·전투력 영향 없음)</p>';
    if (info && info.harbor) html += '<div class="box">오늘 ' + info.harbor.today + '척 귀항 · 최장 표류 ' + info.harbor.longest + '거래일</div>';
    const cur = AP.myShip(it, mine, sym);
    if (cur) html += '<div class="box">내 배: ' + (cur.status === 'returned' ? '<b>귀항 완료</b> (' + cur.days + '거래일)' + (cur.msg ? '<br>봉인 해제: "' + esc(cur.msg) + '"' : '') : cur.status === 'sunk' ? '<b>침몰</b> (' + cur.days + '거래일)' : '<b>표류 중</b> · ' + cur.days + '거래일째') + '</div>';
    if (!mine || cur) {
      html += '<h3>오늘(' + dayKo(day) + ') 출항할 내 배</h3><p class="small">별칭이 아니라 봉인돼 있다가 귀항 때 공개되는 한마디예요. 생략할 수 있어요.</p>'
        + AP.SEALED_LINES.map((l, i) => '<button class="outline wide" data-ship="' + i + '">"' + esc(l) + '"</button>').join('')
        + '<button class="outline wide" data-ship="-1">말 없이 출항</button>';
    }
    modal(sym + ' · 본전항', html);
    $$('[data-ship]').forEach(btn => btn.onclick = () => {
      const m = +btn.dataset.ship;
      acc.harbor = acc.harbor || {};
      acc.harbor[sym] = m >= 0 ? { d: day, m } : { d: day };
      save(); play('ok');
      say(m >= 0 ? '출항 완료 · 남긴 말은 귀항할 때까지 봉인돼요' : '말 없이 출항');
      if (typeof done === 'function') done(); else closeSheet();
    });
  }

  // ── 확정 7 ② 결근개미 ──
  function recordTrade(before, after, symbol, side) {
    if (!st.loaded) return;
    try {
      const acc = getAcc();
      const dayKey = st.items[symbol] && st.items[symbol].d ? st.items[symbol].d.at(-1) : S3.tradeDayOf(Date.now(), symbol);
      const c = AB.createCase({ id: 'a' + Date.now().toString(36), dayKey, symbol, side, before, after });
      if (!c) return;
      const beforeLen = st.openAbs.length + (acc.absence || []).length;
      st.openAbs = AB.addCase(st.openAbs, c); writeOpen();
      if (st.openAbs.length + 0 > beforeLen) say('결근개미 기록 · 5거래일 뒤 인사평가서', 3000);
      refresh(true);
    } catch {}
  }
  function openAbsence() {
    const acc = getAcc();
    const all = [...st.openAbs, ...(acc.absence || [])].sort((a, b) => (a.k < b.k ? 1 : a.k > b.k ? -1 : 0));
    const parts = ['<p>매매한 날, <b>아무것도 안 한 또 다른 나(결근개미)</b>가 그날의 계좌를 그대로 들고 5거래일을 버팁니다. 매매가 있는 날 하루 1사례 자동 기록 · 보상 없음.</p>'];
    if (!st.loaded) parts.push('<p class="small">차트 데이터를 불러오면 비교가 시작돼요.</p>');
    if (!all.length) parts.push('<div class="ab-empty"><img src="' + IMG('09_absent_ant_chill.webp') + '" alt="" width="72" height="72"><div><b>아직 결근한 개미가 없어요.</b><br><small>모의 매수를 하면 그날 첫 사례로 자동 기록돼요.</small></div></div>');
    const doneMap = {};
    for (const c of all) {
      const res = AB.evaluateCase(c, st.items);
      const label = (st.names[c.s] || c.s) + ' ' + (c.o === 'sell' ? '매도' : '매수') + ' · ' + dayKo(c.k);
      if (c.done || res.status === 'done') {
        doneMap[c.id] = AB.shareSheet(c, res);
        const win = res.effect < 0;
        const img = IMG(win ? '11_absent_ant_boss_chair.webp' : '10_working_ant_office.webp');
        parts.push('<div class="ab-card"><div class="ab-head"><img src="' + img + '" alt="" width="46" height="46"><div><b>' + esc(label) + '</b><br><small>' + esc(win ? '결근개미가 사장 의자에 올라갔습니다.' : '결근개미가 슬그머니 소파로 내려갔습니다.') + '</small></div></div>'
          + '<div class="box">' + AB.shareSheet(c, res).map(esc).join('<br>') + '</div>'
          + '<div class="row"><button class="outline" data-copy-ab="' + esc(c.id) + '">인사평가서 복사</button></div></div>');
      } else {
        parts.push('<div class="ab-card open"><div class="ab-head"><img src="' + IMG('09_absent_ant_chill.webp') + '" alt="" width="46" height="46"><div><b>' + esc(label) + '</b><br><small>비교 중 · D-' + (res.daysLeft ?? AB.CASE_DAYS) + ' · 봉인 중' + (res.me != null ? ' · 현재 출근 효과 ' + won(res.effect) : '') + '</small></div></div></div>');
      }
    }
    parts.push('<p class="small">평가 자산은 모든 계좌를 $100으로 환산 · 매매일 종가 이후 5거래일 · 일별 ×3 정산 기준 · 모의 비교 실험(특정 투자 방식의 우월함을 뜻하지 않음)</p>');
    modal('결근개미 · 근태 기록', parts.join(''));
    $$('[data-copy-ab]').forEach(btn => btn.onclick = () => copy((doneMap[btn.dataset.copyAb] || []).join('\n'), '인사평가서를 복사했어요'));
  }

  // ── 확정 7 ③ 국제 주가 분실물센터 ──
  function replyStore(id, text) { try { const m = JSON.parse(store.getItem('ac2:v1:lostreply') || '{}'); m[id] = text; store.setItem('ac2:v1:lostreply', JSON.stringify(m)); } catch {} }
  const repliesOf = () => { try { return JSON.parse(store.getItem('ac2:v1:lostreply') || '{}'); } catch { return {}; } };

  function openLost() {
    const acc = getAcc(), reports = acc.lost || [], replies = repliesOf();
    const parts = ['<p class="small">' + esc(LF.DISCLAIMER) + '</p>'];
    if (!st.loaded) parts.push('<p class="small">차트 데이터를 불러오면 매칭이 시작돼요.</p>');
    if (!reports.length && st.loaded) parts.push('<div class="ab-empty"><img src="' + IMG('13_mailbox_icon.webp') + '" alt="" width="56" height="56"><div><b>아직 잃어버린 숫자가 없어요.</b><br><small>[분실 신고]로 하락한 숫자 하나를 떨어뜨려 보세요.</small></div></div>');
    let wantReply = null;
    for (const r of reports) {
      const sres = LF.statusOf(r, st.changes);
      const rcpt = LF.receiptLines(r, st.names);
      if (sres.status === 'found') {
        const m = sres.match;
        const fl = LF.foundLines(r, m, st.names);
        parts.push('<div class="lf-card found"><div class="lf-head"><img src="' + IMG('14_stamp_found.webp') + '" alt="" width="40" height="40"><div><b>' + esc(fl[0]) + '</b><br><small>' + esc(fl[1]) + '</small></div></div>'
          + '<div class="box">' + fl.slice(2, 4).map(esc).join('<br>') + '</div>'
          + '<div class="row"><button class="outline" data-copy-lf="' + esc(r.id) + '">발견 편지 복사</button></div>'
          + (replies[r.id] ? '<p class="small">내 답장: "' + esc(replies[r.id]) + '"</p>' : '<div class="chips">' + LF.REPLIES.map((t, i) => '<button class="chip" data-rp="' + esc(r.id) + '" data-t="' + i + '">' + esc(t) + '</button>').join('') + '</div>')
          + '</div>');
        wantReply = wantReply || {};
        wantReply[r.id] = { fl: fl.join('\n'), repl: LF.REPLIES };
      } else {
        parts.push('<div class="lf-card ' + sres.status + '"><div class="lf-head"><img src="' + IMG('15_stamp_lost.webp') + '" alt="" width="34" height="34"><div><b>' + esc(rcpt[0]) + ' · ' + esc(rcpt[1]) + '</b><br><small>' + esc(sres.status === 'longterm' ? '장기 미발견 보관함 · ' + sres.waited + '거래일째' : '아직 발견되지 않았어요 · ' + sres.waited + '거래일 경과') + '</small></div></div>'
          + '<div class="box">' + rcpt.slice(2, 4).map(esc).join('<br>') + '</div></div>');
      }
    }
    parts.push('<div class="row"><button id="lostnew" class="go">분실 신고</button>' + (st.loaded ? '' : '') + '</div>');
    // 단골 미발견 보관함 (첫 주 기본 전시)
    const arch = LF.archiveDefaults();
    parts.push('<h3>단골 미발견 보관함</h3><div class="arch">' + arch.map(a => '<div class="arch-row"><img src="' + IMG('16_lost_item_tag.webp') + '" alt="" width="22" height="22"><span>' + esc(a.label) + '</span><small>' + esc(a.note) + '</small></div>').join('') + '</div>');
    modal('국제 주가 분실물센터', parts.join(''));
    $('#lostnew').onclick = () => openLostNew();
    $$('[data-copy-lf]').forEach(btn => btn.onclick = () => copy(wantReply[btn.dataset.copyLf].fl, '발견 편지를 복사했어요'));
    $$('[data-rp]').forEach(btn => btn.onclick = () => { const t = wantReply[btn.dataset.rp].repl[+btn.dataset.t]; replyStore(btn.dataset.rp, t); say('답장을 보냈어요: "' + t + '"'); openLost(); });
  }
  function lostCandidates() {
    if (!st.changes) return [];
    const seen = new Set((getAcc().lost || []).map(r => r.id));
    const out = [];
    for (const d of st.changes.days.slice(-3)) {
      for (const e of st.changes.byDay[d] || []) {
        if (e.pct >= 0 || Math.abs(e.pct) < 0.10) continue;
        if (e.sym.endsWith('.KS') || e.sym.endsWith('.KQ')) continue; // 한국 일부 ETF·중복 방지: 보기 좋은 미국+한국 대표만
        const id = d + '-' + e.sym;
        if (seen.has(id)) continue;
        out.push({ id, d, sym: e.sym, pct: e.pct });
      }
    }
    return out.sort((a, b) => a.pct - b.pct).slice(0, 10);
  }
  function openLostNew() {
    const cands = lostCandidates();
    const acc = getAcc();
    const parts = ['<p>오늘 떨어뜨린 숫자 하나를 고르면 <b>접수증</b>이 발급돼요. 며칠 뒤 다른 나라·다른 종목에서 같은 숫자가 발견되면 우편함으로 알려드려요.</p>'];
    if (!st.loaded) parts.push('<p class="small">차트 데이터가 아직 없어요.</p>');
    else if (!cands.length) parts.push('<p class="small">최근 3거래일 동안 접수할 만한 하락 숫자가 없어요.</p>');
    else parts.push('<div class="pick">' + cands.map((c, i) => '<button class="outline wide" data-lost="' + i + '"><b>' + esc(st.names[c.sym] || c.sym) + '</b> ' + esc(c.sym) + ' · ' + dayKo(c.d) + ' <span class="dn">' + c.pct.toFixed(2) + '%</span></button>').join('') + '</div>');
    parts.push('<div class="row"><button class="outline" id="lostback">우편함으로</button></div>');
    modal('분실 신고 · 잃어버린 숫자 고르기', parts.join(''));
    $('#lostback').onclick = openLost;
    $$('[data-lost]').forEach(btn => btn.onclick = () => {
      const c = cands[+btn.dataset.lost];
      const r = LF.fileReport({ sym: c.sym, dateKey: c.d, pct: c.pct, nick: acc.nick });
      const add = LF.addReport(acc.lost || [], r);
      if (!add.ok) { say(add.reason === 'full' ? '미발견 신고가 5건 가득 찼어요 · 발견된 것부터 비워 주세요' : add.reason === 'dup' ? '이미 접수한 숫자예요' : '접수할 수 없는 숫자예요'); return; }
      acc.lost = add.list; save(); play('ok');
      const rcpt = LF.receiptLines(r, st.names);
      modal('접수증 발급', '<div class="rcpt"><img src="' + IMG('15_stamp_lost.webp') + '" alt="" width="54" height="54"><div class="box">' + rcpt.slice(0, 4).map(esc).join('<br>') + '</div><p class="small">' + esc(rcpt[4]) + '</p><div class="row"><button class="outline" id="rcptCopy">접수증 복사</button><button class="go" id="rcptOk">우편함으로</button></div></div>');
      $('#rcptCopy').onclick = () => copy(rcpt.join('\n'), '접수증을 복사했어요');
      $('#rcptOk').onclick = openLost;
      updateChips();
    });
  }

  // ── 확정 3 입문 승급 합성 · 여분 3기 · 1,200회 천장 ──
  const GRADE_KR = { MYTHIC: '신화', LEGEND: '레전드', SSS: '궁극', SS: '초월', S: '유니크', A: '영웅', B: '에픽', C: '정예', D: '희귀', E: '고급', F: '일반' };
  function saveCol() { if (st.col && st.rosterOk) { getAcc().col = MG.packCollection(st.col); save(); } }
  function rosterName(t) { const u = st.rosterByTicker(t); return u ? u.cname + ' [' + t + ']' : t; }
  st.rosterIndex = null;
  function rosterIndex() {
    if (st.rosterIndex) return st.rosterIndex;
    const idx = {};
    for (const u of (st.roster || [])) idx[u.ticker] = u;
    st.rosterIndex = idx; return idx;
  }
  st.rosterByTicker = t => rosterIndex()[t] || null;

  function openRoster() {
    if (!st.rosterOk || !st.col) { modal('용병 뽑기 · 합성', '<p>로스터 데이터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'); return; }
    const col = st.col, acc = getAcc();
    const parts = [];
    // 입문 계약
    parts.push('<h3>입문 계약 · 결과 고정</h3>');
    if (col.i === 0) {
      parts.push('<p>F급 3종(<b>SITM · GIS · RXRX</b>)을 각 2기씩 나눠 주고, 한 기씩 합쳐 E급 <b>ALAB</b> 1기로 승급하는 흐름을 바로 체험해요. 일반 소환 횟수와는 분리돼요.</p><button id="introGrant" class="go">입문 계약 받기 (F급 3종 × 2기)</button>');
    } else if (col.i === 1) {
      parts.push('<div class="box">보관 중: ' + MG.INTRO_TICKERS.map(t => esc(t) + ' ×' + MG.copiesOf(col, t)).join(' · ') + '</div><button id="introMerge" class="go">여분 3기 합성 체험 → E급 ALAB 1기</button>');
    } else {
      parts.push('<div class="box">입문 승급 완료 · E급 <b>ALAB</b> 보유 (' + MG.copiesOf(col, MG.INTRO_RESULT) + '기) · 입문 계약은 결과 고정이며 소환 카운터에 들어가지 않아요.</div>');
    }
    // 일반 소환
    const lv = MG.effectiveLevel(acc.level, 0), cur = MG.curveAt(lv);
    const tickets = MG.ceilingTickets(col);
    parts.push('<h3>일반 소환 · 누적 ' + col.c + ' / ' + MG.CEILING + '회</h3>'
      + '<div class="meter"><i style="width:' + Math.min(100, (col.c % MG.CEILING) / MG.CEILING * 100) + '%"></i></div>'
      + '<p class="small">적용 Lv.' + lv + '(' + cur.band + ') · 신화 ' + cur.MYTHIC + '% · 레전드 ' + cur.LEGEND + '% · S 이상 ' + (cur.MYTHIC + cur.LEGEND + cur.SSS + cur.SS + cur.S).toFixed(2) + '% · 신화 천장까지 ' + (MG.CEILING - (col.c % MG.CEILING)) + '회</p>'
      + '<div class="row"><button id="sum1" class="outline">1회 소환 · ' + SPIN_COST + 'G</button><button id="sum10" class="outline">10회 소환 · ' + SPIN_COST * 10 + 'G</button></div>'
      + '<div id="sumOut" class="box small">' + (col.lastPulls ? col.lastPulls.map(p => (GRADE_KR[p.grade] || p.grade) + ' ' + esc(p.ticker) + (p.isNew ? ' NEW' : '')).join(' · ') : '아직 소환 기록이 없어요.') + '</div>');
    if (tickets > 0) parts.push('<div class="box gold">천장 도달! <b>신화 1종 직접 선택</b> (' + tickets + '회 남음)</div><div class="pick">' + MG.ceilingChoices(col).map(t => '<button class="outline" data-myth="' + esc(t) + '">' + esc(t) + ' · ' + esc(GRADE_KR.MYTHIC) + '</button>').join('') + '</div>');
    // 합성
    parts.push('<h3>여분 3기 합성 (같은 등급 · 동일 종목 허용)</h3>');
    const grades = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'LEGEND'];
    const rows = grades.map(g => {
      const pv = MG.mergePreview(col, g);
      const count = Object.values(col.own).length;
      return '<div class="mrg-row"><div><b>' + GRADE_KR[g] + ' → ' + GRADE_KR[pv.next || g] + '</b><br><small>' + (pv.times ? '여분 ' + pv.spare + '기 · ' + pv.times + '회 가능 · 재료 ' + pv.use.map(u => esc(u)).join(',') + (pv.tierDrop.length ? ' · 초월 하락 주의' : '') : '여분 부족') + '</small></div>'
        + (pv.times ? '<button class="outline" data-merge="' + g + '" data-seq="' + pv.seq + '">합성</button>' : '') + '</div>';
    }).join('');
    parts.push(rows);
    // 도감
    const owned = Object.entries(col.own).sort((a, b) => MG.transcendTier(b[1]) - MG.transcendTier(a[1]) || b[1] - a[1]);
    parts.push('<h3>보유 도감 ' + owned.length + ' / 200종</h3><div class="codex">' + (owned.length ? owned.map(([t, n]) => {
      const u = st.rosterByTicker(t);
      return '<div><b>' + esc(u ? u.cname : t) + '</b> [' + esc(t) + ']<br><small>' + GRADE_KR[u ? u.grade : ''] + ' · ' + n + '기' + (MG.transcendTier(n) ? ' · 초월 ' + MG.transcendTier(n) : '') + '</small></div>';
    }).join('') : '<div class="no">아직 보유한 용병이 없어요.</div>') + '</div>');
    parts.push('<p class="small">보호 집합: 마지막 1기·출전·잠금·즐겨찾기·초월 예약은 재료에서 빠져요. 합성 결과는 상위 등급 내 무작위 100% 확정이며 소환 카운터에 들어가지 않아요. 게임 속 모의 콘텐츠 · 확률·천장은 확정 3 기준.</p>');
    modal('용병 뽑기 · 합성 (200종)', parts.join(''));

    const redraw = () => { saveCol(); openRoster(); };
    if ($('#introGrant')) $('#introGrant').onclick = () => { const r = MG.grantIntro(col); saveCol(); play('ok'); say(r.ok ? '입문 계약 지급 · F급 3종 × 2기' : '이미 받았어요'); openRoster(); };
    if ($('#introMerge')) $('#introMerge').onclick = () => { const r = MG.introMerge(col); if (r.ok) { saveCol(); play('jack'); say('입문 승급 · E급 ALAB 1기 획득'); } openRoster(); };
    const doSummon = n => {
      const cost = SPIN_COST * n;
      if (!spendGold(cost)) { say('골드가 부족해요 · ' + cost + 'G 필요'); return; }
      const r = MG.summon(col, lv, Math.random, n);
      col.lastPulls = r.pulls.slice(-12).map(p => ({ ticker: p.ticker, grade: p.grade, isNew: p.isNew }));
      saveCol(); play(r.pulls.some(p => p.grade === 'MYTHIC' || p.grade === 'LEGEND') ? 'jack' : 'ok');
      say(r.pulls.slice(-3).map(p => (GRADE_KR[p.grade] || p.grade) + ' ' + p.ticker).join(' · '));
      openRoster();
    };
    if ($('#sum1')) $('#sum1').onclick = () => doSummon(1);
    if ($('#sum10')) $('#sum10').onclick = () => doSummon(10);
    $$('[data-merge]').forEach(btn => btn.onclick = () => {
      const r = MG.merge(col, btn.dataset.merge, Math.random, { seq: +btn.dataset.seq });
      if (!r.ok) { say('합성할 여분이 없어요'); return; }
      saveCol(); play('ok'); say('합성 승급 · ' + GRADE_KR[r.result.grade] + ' ' + r.result.ticker + (r.result.isNew ? ' NEW' : '')); openRoster();
    });
    $$('[data-myth]').forEach(btn => btn.onclick = () => {
      const r = MG.pickCeiling(col, btn.dataset.myth);
      if (r.ok) { saveCol(); play('jack'); say('신화 선택 · ' + r.result.ticker); }
      openRoster();
    });
  }

  // ── 종목 상세의 [티커 대화] ──
  function chatTicker(sym) { if (openChat) openChat(sym); }

  return {
    st, load, settle, refresh, updateChips, tradeAt, chgOfDay, prevDayBefore,
    apartmentFor, apartmentHtml, bindApartment, shipSheet, openAbsence, recordTrade, openLost, openRoster,
    chatTicker, names: () => st.names, nameOf: sym => st.names[sym] || sym,
    isLoaded: () => st.loaded, harbor: () => st.harbor, col: () => st.col,
  };
}
