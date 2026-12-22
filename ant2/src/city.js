// 개미시티 2D · 1단계 도시 데이터 — 확정 2(×3 정산)·확정 7(평단 아파트·본전항·결근개미·분실물센터)·확정 3(용병 뽑기·합성)
// 계산은 shared/ 순수 모듈(Claude Opus 5.6 구현)에만 맡기고, 이 파일은 데이터 로드·저장·바텀시트 UI만 담당한다.
import * as S3 from '../shared/settle3x.js?v=p2-9';
import * as AP from '../shared/apartment.js?v=p2-9';
import * as AB from '../shared/absence.js?v=p2-9';
import * as LF from '../shared/lostfound.js?v=p2-9';
import * as MG from '../shared/merge3.js?v=p2-9';
import * as LV from '../shared/lever.js?v=p2-9';
import * as RS from '../shared/reserve.js?v=p2-9';
import * as SQ from '../shared/squad.js?v=p2-9';
import * as OB from '../shared/codex_bonus.js?v=p2-9';
import { SPIN_COST } from '../shared/slot.js?v=p2-9';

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
    rtab: 'summon', leverN: 1, dexFilter: 'ALL', lastLever: null, rsvGoal: 'S', rsvLimit: 0, lastTickAt: 0,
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
      try { reserveTick(true); } catch {}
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
        const closedSyms = out.events.filter(e => e.closed).map(e => e.sym);   // 3단계: −100% 청산 직후 옷장·상점 추천 금지 가드
        if (closedSyms.length && ctx.onLiquidated) { try { ctx.onLiquidated(closedSyms); } catch {} }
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

  const GRADE_ASC = ['F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'LEGEND', 'MYTHIC'];
  const fmtN = n => Number(n).toLocaleString('ko-KR');
  const gradeKr = g => GRADE_KR[g] || g;
  const pr = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';
  const cnameOf = t => { const u = st.rosterByTicker(t); return u ? u.cname : t; };
  const ownedCount = () => (st.col ? Object.keys(st.col.own).length : 0);
  const gradeKey = g => { const i = GRADE_ASC.indexOf(g); return i < 0 ? -1 : i; };
  const hiGrade = g => ['S', 'SS', 'SSS', 'LEGEND', 'MYTHIC'].includes(g);
  function byGradeSummary(src) {
    if (!src) return '';
    let counts = src;
    if (Array.isArray(src)) { counts = {}; for (const p of src) counts[p.grade] = (counts[p.grade] || 0) + 1; }
    const keys = Object.keys(counts).filter(k => counts[k] > 0);
    if (!keys.length) return '';
    return keys.sort((a, b) => gradeKey(b) - gradeKey(a)).map(g => gradeKr(g) + ' ' + counts[g]).join(' · ');
  }

  // ── 2단계: 200종 용병 전투 편성 (공격·탱커·골드·지원) ──
  function squadMap() { return st.col ? SQ.squadFromOut(st.col, rosterIndex()) : { atk: '', tank: '', gold: '', sup: '' }; }
  function squadStats() { if (!st.rosterOk || !st.col) return SQ.NEUTRAL; try { return SQ.statsOf(squadMap(), st.col, rosterIndex()); } catch { return SQ.NEUTRAL; } }
  function applySquad(m) { MG.setDeployed(st.col, SQ.squadList(m)); saveCol(); }
  function autoSquad() { const m = SQ.autoSquad(st.col, rosterIndex()); applySquad(m); return squadStats(); }
  function give(ticker, n = 1) { if (!st.rosterOk || !st.col) return false; const ok = MG.giveCopies(st.col, ticker, n); if (ok) saveCol(); return ok; }

  // ── 2단계: 목표 예약 소환 (골드가 120G 모일 때마다 자동 1회 소환) ──
  function rsvOf() { const acc = getAcc(); if (!acc.rsv || typeof acc.rsv !== 'object') acc.rsv = RS.newReserveState(); return acc.rsv; }
  function reserveTick(quiet = false) {
    const acc = getAcc();
    const rsv = acc.rsv; if (!st.col || !rsv || rsv.state !== 'run') return null;
    const lv = MG.effectiveLevel(acc.level, 0);
    const r = RS.reserveTick(rsv, st.col, lv, acc.gold, Math.random);
    if (!r.changed) return r;
    if (r.spent > 0) spendGold(r.spent);
    saveCol(); save();
    st.lastTickAt = Date.now();
    if (!quiet) {
      const done = rsv.state !== 'run';
      if (done) { play(rsv.state === 'goal' ? 'jack' : 'ok'); say('예약 소환 ' + RS.STATE_KR[rsv.state] + ' · ' + rsv.used + '회 소환 · ' + fmtN(rsv.spent) + ' G' + (r.pulls.length ? ' · 마지막 ' + r.pulls[r.pulls.length - 1].ticker : ''), 3600); }
      else if (r.pulls.some(p => hiGrade(p.grade))) play('ok');
    }
    return r;
  }
  function startReserve() {
    const rsv = rsvOf();
    const goal = RS.GOALS.some(g => g.key === (st.rsvGoal || 'S')) ? st.rsvGoal : 'S';
    const lim = st.rsvLimit === RS.LIMIT_FIRST ? RS.LIMIT_FIRST : RS.LIMIT_LATER;
    const r = RS.startReserve(rsv, st.col, goal, lim);
    if (!r.ok) {
      if (r.reason === 'already') {
        Object.assign(rsv, { state: 'goal', goal, limit: rsv.done ? RS.LIMIT_LATER : RS.LIMIT_FIRST, used: 0, spent: 0, byGrade: {}, got: [], done: true });
        save(); say(r.note || '이미 합성 가능한 상태예요 · 0회 종료', 3200); openRoster('summon');
      } else say(r.note || '예약을 시작할 수 없어요');
      return;
    }
    save(); play('ok');
    const gname = (RS.GOALS.find(g => g.key === goal) || RS.GOALS[0]).name;
    say('예약 소환 시작 · 목표 ' + gname + ' · ' + rsv.limit + '회', 2800);
    reserveTick(true);
    openRoster('summon', '#rsvcard');
  }
  function doLever(n) {
    const acc = getAcc();
    const L = LV.leverByN(n); if (!L) return;
    if (acc.level < L.lv) { say(L.name + ' 레버는 Lv.' + L.lv + '부터 열려요'); return; }
    const cost = LV.leverCost(n);
    if (acc.gold < cost) { say('골드가 부족해요 · ' + L.name + '는 ' + fmtN(cost) + 'G 필요'); return; }
    const lv = MG.effectiveLevel(acc.level, 0);
    const r = LV.pullLever(st.col, lv, n, Math.random);
    const spent = cost - r.refundG;
    spendGold(spent);
    const ls = acc.lever && typeof acc.lever === 'object' ? acc.lever : (acc.lever = LV.newLeverStat());
    ls.rolls = (ls.rolls || 0) + 1; ls[r.outcome] = (ls[r.outcome] || 0) + 1;
    st.lastLever = { ...r, spent, goldAfter: acc.gold };
    saveCol(); save();
    play(r.outcome === 'jack' ? 'jack' : r.outcome === 'bust' || r.outcome === 'bomb' ? 'leak' : r.outcome === 'big' ? 'seed' : 'ok');
    say('배수 레버 ' + L.name + ' · ' + LV.OUTCOME_KR[r.outcome] + ' → ' + r.pulls + '회 소환' + (r.refundG ? ' · ' + r.refundG + 'G 환급' : ''), 3200);
    openRoster('summon', '#levOut');
  }

  function openRoster(tab, focusSel) {
    if (!st.rosterOk || !st.col) { modal('용병 뽑기 · 합성', '<p>로스터 데이터를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'); return; }
    const col = st.col, acc = getAcc();
    st.rtab = tab || 'summon';
    const rt = st.rtab;
    const bv = MG.bulkPreview(col);
    const sq = squadMap(), stt = SQ.statsOf(sq, col, rosterIndex());
    const tabs = [['summon', '소환'], ['squad', '편성'], ['merge', '합성' + (bv.total ? ' ' + bv.total : '')], ['dex', '도감 ' + ownedCount() + '/200']];
    const seg = '<div class="seg rtab" role="tablist" aria-label="용병 메뉴">' + tabs.map(([k, label]) => '<button role="tab" aria-selected="' + (rt === k) + '" data-rtab="' + k + '">' + label + '</button>').join('') + '</div>';
    let body;
    if (rt === 'squad') body = squadHtml(col, acc, sq, stt);
    else if (rt === 'merge') body = mergeHtml(col, bv);
    else if (rt === 'dex') body = dexHtml(col);
    else body = summonHtml(col, acc);
    modal('용병 뽑기 · 합성 (200종)', seg + body);
    if (focusSel) { const f = $('#sheet').querySelector(focusSel); if (f) f.scrollIntoView({ block: 'center' }); }
    $$('#sheet [data-rtab]').forEach(b => b.onclick = () => openRoster(b.dataset.rtab));
    if (rt === 'squad') bindSquad(col, acc, sq, stt);
    else if (rt === 'merge') bindMerge(col, bv);
    else if (rt === 'dex') bindDex(col);
    else bindSummon(col, acc);
  }

  // ── 소환 탭: 입문 계약 · 배수 레버(확정 4) · 예약 소환 ──
  function summonHtml(col, acc) {
    const parts = [];
    parts.push('<h3>입문 계약 · 결과 고정</h3>');
    if (col.i === 0) {
      parts.push('<p>F급 3종(<b>SITM · GIS · RXRX</b>)을 각 2기씩 나눠 주고, 한 기씩 합쳐 E급 <b>ALAB</b> 1기로 승급하는 흐름을 바로 체험해요. 일반 소환 횟수와는 분리돼요.</p><button id="introGrant" class="go">입문 계약 받기 (F급 3종 × 2기)</button>');
    } else if (col.i === 1) {
      parts.push('<div class="box">보관 중: ' + MG.INTRO_TICKERS.map(t => esc(t) + ' ×' + MG.copiesOf(col, t)).join(' · ') + '</div><button id="introMerge" class="go">여분 3기 합성 체험 → E급 ALAB 1기</button>');
    } else {
      parts.push('<div class="box">입문 승급 완료 · E급 <b>ALAB</b> 보유 (' + MG.copiesOf(col, MG.INTRO_RESULT) + '기) · 입문 계약은 결과 고정이며 소환 카운터에 들어가지 않아요.</div>');
    }
    // 일반 소환 + 확정 4 배수 레버
    const lv = MG.effectiveLevel(acc.level, 0), cur = MG.curveAt(lv);
    const tickets = MG.ceilingTickets(col);
    const levN = LV.leverByN(st.leverN) ? Number(st.leverN) : 1;
    const L = LV.leverByN(levN);
    const unlocked = LV.leverUnlocked(levN, acc.level);
    const cost = LV.leverCost(levN);
    const canPay = acc.gold >= cost;
    const maxPlays = Math.max(0, Math.floor(acc.gold / cost));
    const ls = (acc.lever && typeof acc.lever === 'object') ? acc.lever : LV.newLeverStat();
    const title = LV.leverTitle(ls);
    parts.push('<h3>일반 소환 · 누적 ' + col.c + ' / ' + MG.CEILING + '회</h3>'
      + '<div class="meter"><i style="width:' + Math.min(100, (col.c % MG.CEILING) / MG.CEILING * 100) + '%"></i></div>'
      + '<p class="small">적용 Lv.' + lv + '(' + cur.band + ') · 신화 ' + cur.MYTHIC + '% · 레전드 ' + cur.LEGEND + '% · S 이상 ' + (cur.MYTHIC + cur.LEGEND + cur.SSS + cur.SS + cur.S).toFixed(2) + '% · 신화 천장까지 ' + (MG.CEILING - (col.c % MG.CEILING)) + '회</p>');
    parts.push('<h3>배수 레버 ×1~×10 <small>확정 4 · 도박 유지</small></h3>'
      + '<div class="levrow" role="group" aria-label="배수 레버 선택">' + LV.LEVERS.map(l => {
        const ok = acc.level >= l.lv;
        return '<button type="button" class="lev-chip' + (levN === l.n ? ' on' : '') + (ok ? '' : ' lock') + '" data-lev="' + l.n + '" aria-pressed="' + (levN === l.n) + '" ' + (ok ? '' : 'disabled ') + '>' + l.name + '<small>' + (ok ? 'Lv.' + l.lv : 'Lv.' + l.lv + ' 잠금') + '</small></button>';
      }).join('') + '</div>'
      + '<div class="box levbox" id="levbox">'
      + '<div class="levline"><b>소모</b> 가방 ' + levN + '개 = ' + fmtN(cost) + ' G <small>(보유 ' + fmtN(acc.gold) + ' G · 최대 ' + maxPlays + '판)</small></div>'
      + '<div class="levprobs">' + LV.OUTCOMES.map(k => '<span class="lp lp-' + k + '">' + LV.OUTCOME_KR[k] + ' <b>' + L.p[k] + '%</b></span>').join('') + '</div>'
      + '<div class="levline"><b>기대 지급</b> ' + LV.expectedBags(levN) + '회분 <small>(투입 ' + levN + ' × 1.25) · 최대 ' + fmtN(LV.maxBags(levN)) + '회 (잭팟 ×20)</small></div>'
      + (title ? '<div class="levline"><b>칭호</b> ' + esc(title) + ' <small>(레버 ' + ls.rolls + '판 · 잭팟 ' + (ls.jack || 0) + ' · 폭탄 ' + (ls.bomb || 0) + ' · 파산 ' + (ls.bust || 0) + ')</small></div>' : '')
      + '</div>'
      + (unlocked
        ? '<button id="leverGo" class="go levgo" ' + (canPay ? '' : 'disabled ') + '>' + (canPay ? '배수 레버 ' + L.name + ' 당기기 · ' + fmtN(cost) + ' G' : '골드 부족 · ' + fmtN(cost - acc.gold) + ' G 더 필요') + '</button>'
        : '<button id="leverGo" class="go levgo" disabled>' + L.name + ' 레버는 Lv.' + L.lv + '부터 열려요 (현재 Lv.' + acc.level + ')</button>')
      + '<p class="small">×n은 가방 n개를 한 묶음으로 소비해요. 결과 배수만큼 일반 소환(확정 3 확률 곡선)을 하고, 폭탄(×0.5)의 반 가방은 60G로 돌려받아요. 파산(×0)이어도 묶음 밖의 G·모의금은 그대로예요.</p>');
    if (st.lastLever) {
      const r = st.lastLever;
      const bs = byGradeSummary(r.got);
      parts.push('<div class="box levres ' + r.outcome + '" id="levOut"><b>' + LV.OUTCOME_KR[r.outcome] + (LV.OUTCOME_MARK[r.outcome] ? ' · ' + LV.OUTCOME_MARK[r.outcome] : '') + '</b> — ' + L.name + ' 레버 → <b>' + r.pulls + '회 소환</b>' + (r.refundG ? ' · ' + r.refundG + ' G 환급' : '') + ' · 소모 ' + fmtN(r.spent) + ' G'
        + (bs ? '<br><small>' + bs + '</small>' : '')
        + (r.got && r.got.length ? '<br><small>NEW ' + r.got.filter(p => p.isNew).length + '종 · ' + r.got.slice(-6).map(p => gradeKr(p.grade) + ' ' + esc(p.ticker) + (p.isNew ? ' NEW' : '')).join(' · ') + '</small>' : '<br><small>지급된 소환이 없어요 (폭탄·파산).</small>')
        + '</div>');
    }
    if (tickets > 0) parts.push('<div class="box gold">천장 도달! <b>신화 1종 직접 선택</b> (' + tickets + '회 남음)</div><div class="pick">' + MG.ceilingChoices(col).map(t => '<button class="outline" data-myth="' + esc(t) + '">' + esc(t) + ' · ' + esc(GRADE_KR.MYTHIC) + '</button>').join('') + '</div>');
    parts.push(reserveHtml(col, acc));
    parts.push('<p class="small">소환 카운터는 실제로 받은 소환 횟수만큼만 올라요(합성 결과·입문 지급 제외). 게임 속 모의 콘텐츠 · 확률·천장은 확정 3 기준.</p>');
    return parts.join('');
  }
  function reserveHtml(col, acc) {
    const rsv = rsvOf();
    const goalKey = rsv.state === 'idle' ? (st.rsvGoal || 'S') : rsv.goal;
    const goal = RS.GOALS.find(g => g.key === goalKey) || RS.GOALS[0];
    const canLater = !!rsv.done;
    const pickedLimit = canLater ? (st.rsvLimit === RS.LIMIT_FIRST ? RS.LIMIT_FIRST : RS.LIMIT_LATER) : RS.LIMIT_FIRST;
    let h = '<h3>목표 예약 소환 <small>재화 모일 때마다 자동 소환</small></h3><div class="box rsvcard" id="rsvcard">';
    if (rsv.state === 'run') {
      h += '<div class="rsvhead"><b>진행 중</b> · 목표 ' + esc(goal.name) + ' · <b>' + rsv.used + ' / ' + rsv.limit + '회</b> · 소모 ' + fmtN(rsv.spent) + ' G</div>'
        + '<div class="rsvbar"><i style="width:' + Math.min(100, rsv.used / rsv.limit * 100) + '%"></i></div>'
        + '<small>골드가 ' + SPIN_COST + 'G 모이면 자동으로 1회 소환 · 부족하면 자동 충전 없이 기다려요 · 목표 달성·횟수 소진 중 먼저 닿는 순간 정지</small>'
        + '<div class="rsvsum">' + (byGradeSummary(rsv.byGrade) || '아직 소환 없음') + '</div>'
        + (rsv.got.length ? '<small>주목 획득: ' + rsv.got.slice(-6).map(p => gradeKr(p.grade) + ' ' + esc(p.ticker) + (p.isNew ? ' NEW' : '')).join(' · ') + '</small>' : '')
        + '<button id="rsvStop" class="outline wide">정지</button>';
    } else if (rsv.state === 'goal' || rsv.state === 'limit' || rsv.state === 'stopped') {
      h += '<div class="rsvhead"><b>' + RS.STATE_KR[rsv.state] + '</b> · 목표 ' + esc(goal.name) + ' · ' + rsv.used + '회 소환 · ' + fmtN(rsv.spent) + ' G</div>'
        + '<div class="rsvsum">' + (byGradeSummary(rsv.byGrade) || '소환 없음 (0회 종료)') + '</div>'
        + (rsv.got.length ? '<small>주목 획득: ' + rsv.got.slice(-8).map(p => gradeKr(p.grade) + ' ' + esc(p.ticker) + (p.isNew ? ' NEW' : '')).join(' · ') + '</small>' : '')
        + '<button id="rsvClear" class="outline wide">확인 · 누적 결과 지우기</button>';
    } else {
      h += '<div class="rsvgoals" role="group" aria-label="예약 목표">' + RS.GOALS.map(g => '<button type="button" class="outline' + (goal.key === g.key ? ' active' : '') + '" data-rsvgoal="' + g.key + '">' + esc(g.name) + '</button>').join('') + '</div>'
        + '<small>' + esc(goal.desc) + '</small>'
        + (canLater
          ? '<div class="rsvlims" role="group" aria-label="예약 횟수"><button type="button" class="outline' + (pickedLimit === RS.LIMIT_FIRST ? ' active' : '') + '" data-rsvlim="10">10회</button><button type="button" class="outline' + (pickedLimit === RS.LIMIT_LATER ? ' active' : '') + '" data-rsvlim="30">30회</button></div>'
          : '<small>최초 예약 한도 10회 · 한 번 끝내면 30회까지 열려요</small>')
        + '<button id="rsvStart" class="go">예약 소환 시작 · ' + pickedLimit + '회</button>';
    }
    h += '<small class="rsvnote">골드 120G가 모일 때마다 자동 1회 소환 · 목표 달성·횟수 소진·정지 중 먼저 닿는 순간 정지 · 이미 합성 가능하면 0회 종료</small></div>';
    return h;
  }
  function bindSummon(col, acc) {
    if ($('#introGrant')) $('#introGrant').onclick = () => { const r = MG.grantIntro(col); saveCol(); play('ok'); say(r.ok ? '입문 계약 지급 · F급 3종 × 2기' : '이미 받았어요'); openRoster('summon'); };
    if ($('#introMerge')) $('#introMerge').onclick = () => { const r = MG.introMerge(col); if (r.ok) { saveCol(); play('jack'); say('입문 승급 · E급 ALAB 1기 획득'); } openRoster('summon'); };
    $$('#sheet [data-lev]').forEach(b => b.onclick = () => {
      const n = Number(b.dataset.lev); const L = LV.leverByN(n); if (!L) return;
      if (acc.level < L.lv) { say(L.name + ' 레버는 Lv.' + L.lv + '부터 열려요'); return; }
      st.leverN = n; openRoster('summon');
    });
    if ($('#leverGo')) $('#leverGo').onclick = () => doLever(st.leverN);
    $$('#sheet [data-rsvgoal]').forEach(b => b.onclick = () => { st.rsvGoal = b.dataset.rsvgoal; openRoster('summon'); });
    $$('#sheet [data-rsvlim]').forEach(b => b.onclick = () => { st.rsvLimit = Number(b.dataset.rsvlim); openRoster('summon'); });
    if ($('#rsvStart')) $('#rsvStart').onclick = () => startReserve();
    if ($('#rsvStop')) $('#rsvStop').onclick = () => { const rsv = rsvOf(); RS.stopReserve(rsv); save(); play('ok'); say('예약 소환을 정지했어요 · ' + rsv.used + '회 · ' + fmtN(rsv.spent) + ' G'); openRoster('summon', '#rsvcard'); };
    if ($('#rsvClear')) $('#rsvClear').onclick = () => { RS.clearReserve(rsvOf()); save(); openRoster('summon', '#rsvcard'); };
    $$('#sheet [data-myth]').forEach(btn => btn.onclick = () => { const r = MG.pickCeiling(col, btn.dataset.myth); if (r.ok) { saveCol(); play('jack'); say('신화 선택 · ' + r.result.ticker); } openRoster('summon'); });
  }

  // ── 편성 탭: 200종 용병 → 전투 슬롯(공격·탱커·골드·지원) ──
  function squadHtml(col, acc, sq, stt) {
    const parts = [];
    parts.push('<h3>용병 전투 편성 <small>슬롯 4 · 다음 판부터 반영</small></h3>');
    parts.push('<div class="box squad-sum" id="squadSum"><div class="squad-power">전투력 <b>' + stt.power + '</b> <small>· 편성 ' + stt.count + '/4</small></div>'
      + '<div class="squad-stats">피해 <b>+' + stt.atkPct.toFixed(0) + '%</b> · 누수 방패 <b>+' + stt.shield + '</b> · 골드 획득 <b>+' + stt.goldPct.toFixed(0) + '%</b></div></div>');
    parts.push('<div class="row"><button id="sqAuto" class="go">자동 최적 편성</button><button id="sqClear" class="outline" ' + (stt.count ? '' : 'disabled ') + '>비우기</button></div>');
    for (const k of SQ.SLOTS) {
      const info = SQ.SLOT_INFO[k], r = stt.rows[k];
      const eff = r ? (k === 'atk' ? '피해 +' + (3 * r.power) + '%' : k === 'tank' ? '누수 방패 +' + Math.min(SQ.SHIELD_CAP, 1 + Math.floor(r.power / 2)) : k === 'gold' ? '골드 획득 +' + r.power + '%' : '보조 공격 +' + r.power + '%') : '';
      parts.push('<button type="button" class="sqslot' + (r ? ' on' : '') + '" data-sqslot="' + k + '">'
        + '<span class="sqname">' + info.name + '<small>' + info.classes.join('·') + '</small></span>'
        + (r ? '<span class="squnit"><b>' + esc(r.u.cname) + '</b><small>' + esc(r.ticker) + ' · ' + gradeKr(r.u.grade) + ' · 전투력 ' + r.power + (r.copies > 1 ? ' · 보유 ' + r.copies + '기' : '') + '</small><em>' + eff + '</em></span>'
             : '<span class="squnit none">빈 슬롯 · ' + info.desc + '</span>')
        + '</button>');
    }
    parts.push('<p class="small">역할군: 딜러·돌진 → 공격 / 탱커·브루저 → 탱커 / 서포터·버퍼 → 골드 / 힐러·디버퍼 → 지원. 출전 용병은 확정 3 보호 집합(출전)에 들어가 합성 재료에서 빠져요. 전투력 = 등급(F 1 … 신화 11) + 초월 단계.</p>');
    return parts.join('');
  }
  function bindSquad(col, acc, sq, stt) {
    if ($('#sqAuto')) $('#sqAuto').onclick = () => { const s2 = autoSquad(); play('ok'); say('자동 최적 편성 · ' + s2.count + '/4 · 전투력 ' + s2.power + ' · 다음 판부터', 3000); openRoster('squad'); };
    if ($('#sqClear')) $('#sqClear').onclick = () => { applySquad({ atk: '', tank: '', gold: '', sup: '' }); play('ok'); say('편성을 비웠어요'); openRoster('squad'); };
    $$('#sheet [data-sqslot]').forEach(b => b.onclick = () => slotPicker(b.dataset.sqslot));
  }
  function slotPicker(slot) {
    const col = st.col; const info = SQ.SLOT_INFO[slot]; const c = SQ.candidatesFor(slot, col, rosterIndex()); const sq = squadMap();
    modal(info.name + ' 슬롯 · 용병 선택', '<p>' + info.desc + ' · 보유 후보 ' + c.length + '종. 고르면 다음 판 시작부터 반영돼요.</p>'
      + (c.length ? c.map(x => '<button class="outline wide sqcand' + (sq[slot] === x.ticker ? ' on' : '') + '" data-pick="' + esc(x.ticker) + '"><b>' + esc(x.u.cname) + '</b> ' + esc(x.ticker) + ' · ' + gradeKr(x.u.grade) + ' · ' + x.copies + '기 · 전투력 ' + x.power + '</button>').join('') : '<p class="small">이 슬롯에 넣을 수 있는 보유 용병이 없어요. 소환으로 모아 보세요.</p>')
      + '<div class="row"><button class="outline" data-pick="">슬롯 비우기</button><button class="go" id="sqBack">편성으로</button></div>');
    $$('#sheet [data-pick]').forEach(b => b.onclick = () => {
      const m = squadMap(); m[slot] = b.dataset.pick || ''; applySquad(m); const s2 = squadStats(); play('ok');
      say(b.dataset.pick ? info.name + ' 슬롯 → ' + b.dataset.pick + ' · 전투력 ' + s2.power : '슬롯을 비웠어요'); openRoster('squad');
    });
    $('#sqBack').onclick = () => openRoster('squad');
  }

  // ── 합성 탭: 일괄 합성(연쇄) + 등급별 합성 ──
  function mergeHtml(col, bv) {
    const parts = [];
    parts.push('<h3>일괄 합성 <small>확정 3 · 여분 3기 → 상위 1기</small></h3>');
    parts.push('<button id="bulkOpen" class="go" ' + (bv.total ? '' : 'disabled ') + '>일괄 합성 미리 보기 · 확정 ' + bv.total + '회</button>'
      + '<p class="small">낮은 등급부터 가능한 만큼 1탭 연쇄 승급 · 확인 1회로 실행 · 신화(MYTHIC)는 재료 제외 · 보호(마지막 1기·출전·잠금·즐겨찾기·초월 예약) 유지 · 결과는 상위 등급 내 무작위 100% 확정(소환 카운터 제외)</p>');
    parts.push('<h3>여분 3기 합성 (같은 등급 · 동일 종목 허용)</h3>');
    const rows = MG.BULK_GRADES.map(g => {
      const pv = MG.mergePreview(col, g);
      return '<div class="mrg-row"><div><b>' + gradeKr(g) + ' → ' + gradeKr(pv.next || g) + '</b><br><small>' + (pv.times ? '여분 ' + pv.spare + '기 · ' + pv.times + '회 가능 · 재료 ' + pv.use.map(u => esc(u)).join(',') + (pv.tierDrop.length ? ' · 초월 하락 주의' : '') : '여분 부족') + '</small></div>'
        + (pv.times ? '<button class="outline" data-merge="' + g + '" data-seq="' + pv.seq + '">합성</button>' : '') + '</div>';
    }).join('');
    parts.push(rows);
    parts.push('<p class="small">보호 집합: 마지막 1기·출전·잠금·즐겨찾기·초월 예약은 재료에서 빠져요. 합성 결과는 상위 등급 내 무작위 100% 확정이며 소환 카운터에 들어가지 않아요.</p>');
    return parts.join('');
  }
  function bindMerge(col, bv) {
    if ($('#bulkOpen')) $('#bulkOpen').onclick = () => showBulkPreview();
    $$('#sheet [data-merge]').forEach(btn => btn.onclick = () => {
      const r = MG.merge(col, btn.dataset.merge, Math.random, { seq: +btn.dataset.seq });
      if (!r.ok) { say('합성할 여분이 없어요'); return; }
      saveCol(); play('ok'); say('합성 승급 · ' + gradeKr(r.result.grade) + ' ' + r.result.ticker + (r.result.isNew ? ' NEW' : '')); openRoster('merge');
    });
  }
  function showBulkPreview() {
    const bv = MG.bulkPreview(st.col);
    modal('일괄 합성 미리 보기', '<div class="box gold"><b>지금 여분으로 확정 ' + bv.total + '회 승급</b></div>'
      + bv.rows.map(r => '<div class="bulk-row"><b>' + gradeKr(r.grade) + ' → ' + gradeKr(r.next) + '</b><span>' + r.times + '회</span></div>').join('')
      + '<p class="small">이 미리보기는 결과를 넣지 않은 최소 횟수예요. 실행하면 결과로 새로 생긴 여분까지 이어서 연쇄 승급해 조금 더 늘 수 있어요. 신화(MYTHIC)는 재료에서 빠지고 보호 집합은 그대로 유지돼요.</p>'
      + '<div class="row"><button id="bulkCancel" class="outline">취소</button><button id="bulkGo" class="go">이대로 일괄 합성 실행</button></div>');
    $('#bulkCancel').onclick = () => openRoster('merge');
    $('#bulkGo').onclick = () => doBulk();
  }
  function doBulk() {
    const res = MG.bulkMerge(st.col, Math.random);
    saveCol();
    play(res.total ? (res.results.some(r => hiGrade(r.result.grade)) ? 'jack' : 'ok') : 'ok');
    say(res.total ? '일괄 합성 · 총 ' + res.total + '회 승급' : '합성할 여분이 없어요', 3000);
    showBulkResult(res);
  }
  function showBulkResult(res) {
    const rows = Object.entries(res.byGrade).sort((a, b) => gradeKey(a[0]) - gradeKey(b[0]));
    const news = res.results.filter(r => r.result.isNew).length;
    const hi = res.results.filter(r => hiGrade(r.result.grade)).length;
    modal('일괄 합성 결과', '<div class="box gold"><b>총 ' + res.total + '회 승급</b> · NEW ' + news + '종' + (hi ? ' · S 이상 ' + hi + '기' : '') + '</div>'
      + rows.map(([g, n]) => { const next = (res.results.find(r => r.grade === g) || {}).result?.grade || g; return '<div class="bulk-row"><b>' + gradeKr(g) + ' → ' + gradeKr(next) + '</b><span>' + n + '회</span></div>'; }).join('')
      + '<h3>획득 용병 ' + res.total + '기</h3><div class="bulk-list">' + res.results.map((r, i) => '<div class="bulk-res g-' + r.result.grade + '" style="--i:' + Math.min(i, 8) + '"><b>' + gradeKr(r.result.grade) + ' ' + esc(cnameOf(r.result.ticker)) + '</b> [' + esc(r.result.ticker) + ']' + (r.result.isNew ? ' <span class="new">NEW</span>' : '') + '<small>재료 ' + r.used.map(esc).join('·') + '</small></div>').join('') + '</div>'
      + '<p class="small">연쇄 승급 · 확정 3(여분 3기 → 상위 1기 100% 확정) · 소환 카운터 제외</p>'
      + '<div class="row"><button id="bulkDone" class="go">합성 화면으로</button></div>');
    $('#bulkDone').onclick = () => openRoster('merge');
  }

  // ── 도감 탭: 11단계(F~신화) 200종 — 등급 필터 · 보유/미보유 · 섹터·역할 + 3단계 영구 보유 효과 배지·칭호 ──
  function dexHtml(col) {
    const own = col.own || {};
    const cb = OB.badge(ownedCount());
    const all = st.roster || [];
    const byGrade = {};
    for (const u of all) (byGrade[u.grade] = byGrade[u.grade] || []).push(u);
    const f = st.dexFilter || 'ALL';
    const chips = '<button type="button" class="dexchip' + (f === 'ALL' ? ' on' : '') + '" data-dexf="ALL">전체 ' + ownedCount() + '/' + all.length + '</button>'
      + GRADE_ASC.slice().reverse().map(g => {
        const list = byGrade[g] || []; const o = list.filter(u => own[u.ticker]).length;
        return '<button type="button" class="dexchip' + (f === g ? ' on' : '') + '" data-dexf="' + g + '">' + gradeKr(g) + ' ' + o + '/' + list.length + '</button>';
      }).join('');
    const list = all.filter(u => f === 'ALL' || u.grade === f).sort((a, b) => gradeKey(b.grade) - gradeKey(a.grade) || a.no - b.no);
    const cards = list.map(u => {
      const n = own[u.ticker] || 0; const tier = MG.transcendTier(n);
      return '<button type="button" class="dexcard' + (n ? '' : ' miss') + '" data-dex="' + esc(u.ticker) + '">'
        + '<div class="dextop"><b>' + esc(u.cname) + '</b><span class="g g-' + u.grade + '">' + gradeKr(u.grade) + '</span></div>'
        + '<small>' + esc(u.ticker) + ' · ' + esc(u.company) + '</small>'
        + '<small>' + esc(u.sector) + '</small>'
        + '<small class="dexrole">' + esc(u.role) + '</small>'
        + '<div class="dexcnt' + (n ? '' : ' no') + '">' + (n ? '보유 ' + n + '기' + (tier ? ' · 초월 ' + tier : '') : '미보유') + '</div>'
        + '</button>';
    }).join('');
    return '<h3>용병 도감 <small>11단계 F~신화 · 200종</small></h3>'
      + '<div class="box gold dexbx" id="dexBonus" data-count="' + cb.count + '" data-bp="' + cb.bp + '" data-title="' + esc(cb.title || '') + '"><b>도감 영구 보너스 +' + cb.pct.toFixed(2) + '%</b> <small>고유 보유 ' + cb.count + '/' + OB.BONUS_CAP_COUNT + '종 × +0.05% · 상한 +10.0% · 전체 공격력(개인 모험)</small><br><small>달성 칭호: <b>' + esc(cb.title || '아직 없음') + '</b>' + (cb.next ? ' · 다음 ' + esc(cb.next.name) + '까지 ' + cb.next.left + '종 (' + cb.next.n + '종)' : ' · 최고 칭호 달성') + '</small></div>'
      + '<div class="dexfilter" role="group" aria-label="등급 필터">' + chips + '</div>'
      + '<p class="small">' + (f === 'ALL' ? '전체' : gradeKr(f)) + ' ' + list.length + '종 · 보유 ' + list.filter(u => own[u.ticker]).length + '종 · 카드를 누르면 섹터·역할·모티브</p>'
      + '<div class="dexgrid">' + cards + '</div>'
      + '<p class="small">각 기업과 무관한 모의 게임 캐릭터 · 투자 권유 아님</p>';
  }
  function bindDex(col) {
    $$('#sheet [data-dexf]').forEach(b => b.onclick = () => { st.dexFilter = b.dataset.dexf; openRoster('dex'); });
    $$('#sheet [data-dex]').forEach(b => b.onclick = () => dexDetail(b.dataset.dex));
  }
  function dexDetail(ticker) {
    const u = st.rosterByTicker(ticker); if (!u) return;
    const col = st.col; const n = MG.copiesOf(col, ticker); const tier = MG.transcendTier(n);
    const sq = squadMap(); const slot = SQ.slotOfUnit(u); const isOut = Object.values(sq).includes(ticker);
    modal(esc(u.cname) + ' · ' + gradeKr(u.grade), '<div class="box dexdet">'
      + pr('티커 · 기업', esc(u.ticker) + ' · ' + esc(u.company))
      + pr('등급', gradeKr(u.grade) + ' (' + u.grade + ')')
      + pr('섹터', esc(u.sector))
      + pr('역할', esc(u.role) + (slot ? ' → ' + SQ.SLOT_INFO[slot].name : ''))
      + pr('시장 · 유형', (u.market === 'KR' ? '한국' : '미국') + ' · ' + (u.is_etf ? 'ETF' : '개별주'))
      + pr('보유', n ? n + '기' + (tier ? ' · 초월 ' + tier : '') : '미보유')
      + pr('출전', isOut ? '출전 중' : '대기')
      + pr('도감 번호', '#' + u.no + ' / 200') + '</div>'
      + (u.motif ? '<p class="dexmotif">' + esc(u.motif) + '</p>' : '')
      + '<p class="small">각 기업과 무관한 모의 게임 캐릭터 · 투자 권유 아님</p>'
      + (n && slot ? '<button id="dexEquip" class="go">' + SQ.SLOT_INFO[slot].name + ' 슬롯에 편성</button>' : '')
      + '<div class="row"><button id="dexBack" class="outline">도감으로</button></div>');
    $('#dexBack').onclick = () => openRoster('dex');
    if ($('#dexEquip')) $('#dexEquip').onclick = () => { const m = squadMap(); m[slot] = ticker; applySquad(m); play('ok'); say(SQ.SLOT_INFO[slot].name + ' 슬롯 → ' + ticker + ' · 다음 판부터 반영'); openRoster('squad'); };
  }

  // ── 종목 상세의 [티커 대화] ──
  function chatTicker(sym) { if (openChat) openChat(sym); }

  return {
    st, load, settle, refresh, updateChips, tradeAt, chgOfDay, prevDayBefore,
    apartmentFor, apartmentHtml, bindApartment, shipSheet, openAbsence, recordTrade, openLost, openRoster,
    chatTicker, names: () => st.names, nameOf: sym => st.names[sym] || sym,
    isLoaded: () => st.loaded, harbor: () => st.harbor, col: () => st.col,
    squadStats, squadMap, autoSquad, reserveTick, reserveState: () => getAcc().rsv || null, give,
    dexOwned: ownedCount, dexBonus: () => OB.badge(ownedCount()),
  };
}
