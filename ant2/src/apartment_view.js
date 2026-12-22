// src/apartment_view.js — 움직이는 평단 아파트 · 유리 엘리베이터 · 옥상 본전항 (확정 7 ①)
// 층·정전·폐건물·본전항 계산은 shared/apartment.js(apartmentFor → apartmentOf)를 그대로 쓰고,
// 이 파일은 "눈으로 보고 즐기는" 단면 타워와 엘리베이터 이동 연출만 맡는다. (보상·전투력·확률·순위 영향 0)
import * as AP from '../shared/apartment.js?v=p2-8';
import { priceToP4, splitFactor } from '../shared/settle3x.js?v=p2-8';

const IMG = n => 'assets/top3/apt/' + n;
export const VIEW_ROWS = 8;          // 한 화면에 보여 주는 층 수
export const ROW_H = 23;             // 층 높이(px)
export const CAR_H = 28;             // 엘리베이터 칸 높이(px)
export const RIDE_MS = 1050;         // 엘리베이터 이동 연출(약 0.9~1.1초)
export const QUICK = Object.freeze([
  { sym: 'NVDA', label: 'NVDA' }, { sym: 'SOXL', label: 'SOXL' }, { sym: 'TSLA', label: 'TSLA' },
  { sym: 'AAPL', label: 'AAPL' }, { sym: '005930.KS', label: '삼성전자' },
]);
const LN_STEP = Math.log(AP.FLOOR_STEP);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** 층 라벨: 42F · 로비 · B2 */
export const shortFloor = f => (f === 0 ? '로비' : f < 0 ? 'B' + (-f) : f + 'F');

// ── 순수 기하 계산(단위 테스트 대상) ──
/** 가격(p4) → 연속 층(소수 포함). 1층 = 1%(FLOOR_STEP), 기준가 = 0층 */
export function contFloor(p4, base = AP.FLOOR_BASE_P4) {
  const x = Number(p4) / Number(base);
  if (!(x > 0) || !Number.isFinite(x)) return null;
  return Math.log(x) / LN_STEP;
}
/** 보여 줄 창(위·아래 층). 현재 층 위 4층 기준 — 직전 종가가 5층 안이면 함께 보이게 위를 올린다 */
export function viewWindow(curFloor, prevFloor, rows = VIEW_ROWS) {
  const half = Math.floor(rows / 2);
  let top = curFloor + half;
  if (Number.isFinite(prevFloor) && prevFloor > top && prevFloor - curFloor <= rows - 3) top = prevFloor;
  return { top, bottom: top - rows + 1 };
}
/** 엘리베이터 칸의 bottom(px). cf=연속 층. 칸이 행 중앙에 오도록 맞추고 샤프트 안으로 자른다 */
export function carBottom(cf, bottom, rows = VIEW_ROWS, rowH = ROW_H, carH = CAR_H) {
  if (!Number.isFinite(cf)) return 0;
  const lo = -(carH - rowH) / 2;
  const hi = rows * rowH - (carH + rowH) / 2;
  const y = (cf - bottom) * rowH + (rowH - carH) / 2;
  return Math.max(lo, Math.min(hi, Math.round(y * 10) / 10));
}
/** 직전 종가·현재 종가 → 연속 층(분할 의심 날은 직전=현재로 둔다) */
export function rideFloors(prevP, curP, base, sym = '') {
  const cur = contFloor(priceToP4(curP), base);
  let prev = cur;
  if (prevP > 0 && curP > 0 && !splitFactor(curP / prevP, sym)) prev = contFloor(priceToP4(prevP), base);
  return { prev: prev ?? cur, cur };
}

export function createApartmentView(ctx) {
  const { $, modal, say, play, copy, city, avgOf, heldSyms } = ctx;
  let rideTimer = null, lastRide = null;

  function defaultSym() {
    const held = heldSyms ? heldSyms() : [];
    for (const s of held) if (city.st.items[s]) return s;
    for (const s of ['NVDA', 'SOXL']) if (city.st.items[s]) return s;
    return Object.keys(city.st.items)[0] || 'NVDA';
  }
  function pickSym(sym) {
    if (sym && city.st.items[sym]) return sym;
    return defaultSym();
  }
  const hashOf = (sym, f) => { let h = 7; for (const c of sym + ':' + f) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

  // ── 화면 상태 계산 ──
  function buildScene(sym, avgP4) {
    const info = city.apartmentFor(sym, avgP4);
    if (!info) return null;
    const { ap, ship, harbor, lines, day } = info;
    const it = city.st.items[sym] || {};
    const p = it.p || [];
    const base = AP.baseOf(sym, city.st.bases);
    const n = p.length;
    const curP = n ? p[n - 1] : 0;
    const prevP = n > 1 ? p[n - 2] : curP;
    const rf = rideFloors(prevP, curP, base, sym);
    const curFloor = ap.curFloor;
    const prevFloor = prevP > 0 ? AP.floorOf(priceToP4(prevP), base) : curFloor;
    const topAbandon = ap.abandoned.at(-1) ?? ap.maxFloor;
    let { top, bottom } = viewWindow(curFloor, prevFloor);
    if (top > topAbandon) { top = topAbandon; bottom = top - VIEW_ROWS + 1; }
    const fromY = carBottom(rf.prev, bottom);
    const toY = carBottom(rf.cur, bottom);
    const rows = [];
    for (let f = top; f >= bottom; f--) {
      const abandoned = f > ap.maxFloor;
      const lit = !abandoned && ap.curFloor >= f;
      const mine = ap.floor === f;
      const h = hashOf(sym, f);
      rows.push({
        f, name: shortFloor(f), abandoned, lit, mine,
        w1: lit && (mine || h % 7 !== 0),
        w2: lit && (mine || (h >>> 3) % 6 !== 0),
        ants: ap.npc[f] || 0,
      });
    }
    const mineF = ap.floor;
    const mineInView = mineF !== null && mineF <= top && mineF >= bottom;
    let delta = null;
    if (mineF !== null && !mineInView) {
      if (mineF > top) delta = { dir: 'up', main: '↑ 내 평단 ' + shortFloor(mineF), sub: (mineF - curFloor) + '층 위' };
      else delta = { dir: 'down', main: '↓ 내 평단 ' + shortFloor(mineF), sub: (curFloor - mineF) + '층 아래' };
    }
    let sum, sumCls, sumIco;
    if (mineF === null) {
      sumCls = 'none'; sumIco = '🏢';
      sum = '입주 전 · 엘리베이터 ' + AP.floorName(curFloor) + ' 도착';
    } else if (ap.lit) {
      sumCls = 'lit'; sumIco = '💡';
      sum = '불 켜짐 · 원복! (엘리베이터 ' + AP.floorName(ap.curFloor) + ' 도착)';
    } else {
      sumCls = 'dark'; sumIco = '⚡';
      const gap = Math.abs(ap.gapFloors ?? (curFloor - mineF));
      sum = (ap.blackoutDays == null ? '정전(기록 이전)' : '정전 ' + ap.blackoutDays + '일째') + ' · 엘리베이터는 ' + gap + '층 아래';
    }
    const returns = p.length ? AP.returningOn(p, p.length - 1, { sym }).length : 0;
    const shipLine = ship
      ? (ship.status === 'returned' ? '귀항 완료 · ' + ship.days + '거래일' + (ship.msg ? ' — "' + ship.msg + '"' : '')
        : ship.status === 'sunk' ? '침몰 · ' + ship.days + '거래일'
          : '표류 중 · ' + ship.days + '거래일째')
      : '내 배 없음';
    return {
      sym, info, ap, ship, harbor, lines, day, rows, top, bottom, curFloor, prevFloor,
      fromY, toY, fromCf: rf.prev, toCf: rf.cur, delta, mineInView, sum, sumCls, sumIco, returns, shipLine,
      comm: sym + ' ' + AP.floorName(curFloor) + ' 주민회',
      minePill: mineF === null ? '입주 전' : '◆ 내 평단 ' + shortFloor(mineF),
      mineF,
      portLine: '본전항 · 오늘 귀항 ' + (harbor ? harbor.today : 0) + '척 · 최장 표류 ' + (harbor ? harbor.longest : 0) + '거래일',
      note: '한 층 = 1% · 종가가 오르면 엘리베이터가 올라가요',
    };
  }

  function pillsHtml(cur, held) {
    const list = QUICK.slice();
    if (!list.some(q => q.sym === cur)) list.push({ sym: cur, label: cur });
    return '<div class="aptv-quick" role="group" aria-label="종목 빠른 전환">' + list.map(q => {
      const on = q.sym === cur;
      return '<button type="button" class="aptv-pill' + (on ? ' on' : '') + '" data-aptsym="' + esc(q.sym) + '" aria-pressed="' + on + '">'
        + (held.has(q.sym) ? '<i class="aptv-held" aria-hidden="true"></i>' : '') + esc(q.label || q.sym) + '</button>';
    }).join('') + '</div>';
  }

  /** 움직이는 평단 아파트 HTML (종목 상세 시트·아파트 시트 공용) */
  function html(sym, avgP4, opts = {}) {
    const sc = buildScene(sym, avgP4);
    if (!sc) return '<p class="small">차트 데이터가 준비되면 평단 아파트가 열려요.</p>';
    const { ap, rows, top } = sc;
    const held = new Set(heldSyms ? heldSyms() : []);
    const labels = rows.map(r => '<div class="aptv-lb' + (r.mine ? ' mine' : '') + '">' + (r.mine ? '<b>◆ ' + esc(r.name) + '</b><em>내 평단</em>' : esc(r.name)) + '</div>').join('');
    const floors = rows.map(r => '<div class="aptv-flr' + (r.mine ? ' mine' : '') + (r.abandoned ? ' gone' : '') + (r.lit ? ' lit' : '') + '" data-f="' + r.f + '">'
      + '<i class="aptv-win' + (r.w1 ? ' on' : '') + '"></i><i class="aptv-win' + (r.w2 ? ' on' : '') + '"></i>'
      + '<i class="aptv-door' + (r.lit ? ' on' : '') + '"></i>'
      + (r.ants ? '<span class="aptv-ants" aria-label="개미 ' + r.ants + '마리">' + r.ants + '</span>' : '')
      + '</div>').join('');
    const rideLabel = sc.prevFloor !== sc.curFloor
      ? '다시 타기 <small>' + esc(shortFloor(sc.prevFloor)) + ' → ' + esc(shortFloor(sc.curFloor)) + '</small>'
      : '다시 타기 <small>' + esc(shortFloor(sc.curFloor)) + ' 도착 연출</small>';
    return '<div class="aptv" data-aptv="' + esc(sym) + '" data-from="' + sc.fromY + '" data-to="' + sc.toY + '" data-cur="' + sc.curFloor + '" data-prev="' + sc.prevFloor + '" data-mine="' + (sc.mineF === null ? '' : sc.mineF) + '" data-top="' + top + '">'
      + (opts.sheet ? pillsHtml(sym, held) : '')
      + '<div class="aptv-stage" role="img" aria-label="' + esc(sym + ' ' + AP.floorName(sc.curFloor) + ' 엘리베이터 · ' + sc.sum) + '">'
      + '<i class="aptv-stars" aria-hidden="true"></i>'
      + '<div class="aptv-top"><span class="aptv-comm">' + esc(sc.comm) + '</span><span class="aptv-minepill' + (sc.mineF === null ? ' off' : '') + '">' + esc(sc.minePill) + '</span></div>'
      + (sc.delta ? '<div class="aptv-delta ' + sc.delta.dir + '"><b>' + esc(sc.delta.main) + '</b><span>' + esc(sc.delta.sub) + '</span></div>' : '')
      + '<div class="aptv-tower">'
      + '<div class="aptv-roof" aria-hidden="true"><img src="' + IMG('rooftop_port.webp') + '" alt="" width="72" height="54"></div>'
      + '<div class="aptv-body">'
      + '<div class="aptv-labels" aria-hidden="true">' + labels + '</div>'
      + '<div class="aptv-facade">' + floors + '</div>'
      + '<div class="aptv-shaft" aria-hidden="true"><div class="aptv-car"><img src="' + IMG('elevator_car.webp') + '" alt="" width="21" height="28"></div><i class="aptv-spark"></i></div>'
      + '</div></div></div>'
      + '<div class="aptv-sum ' + sc.sumCls + '"><span class="aptv-sumi" aria-hidden="true">' + sc.sumIco + '</span><span>' + esc(sc.sum) + '</span></div>'
      + (ap.mineAbandoned ? '<p class="aptv-warn">최근 ' + ap.recordDays + '거래일 동안 불이 켜진 적 없는 층(폐건물)입니다.</p>' : '')
      + '<div class="aptv-port"><img class="aptv-boat" src="' + IMG('boat.webp') + '" alt="" width="38" height="40"><div class="aptv-port-txt">'
      + '<b>' + esc(sc.portLine) + '</b>'
      + '<small>내 배: ' + esc(sc.shipLine) + (sc.returns ? ' · 방금 귀항 ' + sc.returns + '척' : '') + '</small></div></div>'
      + '<div class="aptv-acts"><button type="button" class="aptv-re" data-apt-ride>' + rideLabel + '</button>'
      + '<div class="row"><button type="button" class="outline" data-apt-copy>공유 문구 복사</button><button type="button" class="outline" data-apt-boat>' + (sc.ship ? '내 배 상태' : '출항 인사 남기기') + '</button></div></div>'
      + '<p class="aptv-note">' + esc(sc.note) + '</p>'
      + '</div>';
  }

  // ── 엘리베이터 이동 연출 ──
  function bind(root, sym, avgP4, opts = {}) {
    if (!root) return;
    const sc = buildScene(sym, avgP4);
    if (!sc) return;
    const stage = root.querySelector('.aptv-stage'), car = root.querySelector('.aptv-car'), spark = root.querySelector('.aptv-spark');
    if (!stage || !car) return;
    const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (spark) spark.style.bottom = Math.round(sc.toY + 2) + 'px';
    const rowEls = [...root.querySelectorAll('.aptv-flr')];
    const lo = Math.min(sc.fromCf, sc.toCf), hi = Math.max(sc.fromCf, sc.toCf);
    // 이동 중 지나가는 층(출발·도착 층 사이 정수 층)만 파도처럼 잠깐 점등한다
    const sweepEls = rowEls.filter(el => { const f = +el.dataset.f; return f > lo && f < hi; });
    const ordered = sc.toCf >= sc.fromCf ? sweepEls.slice().reverse() : sweepEls;

    function arrive() {
      stage.classList.add('arrived');
      if (play) play('ok');
      lastRide = { ...(lastRide || {}), sym, arrived: true, at: Date.now() };
    }
    function ride() {
      clearTimeout(rideTimer);
      stage.classList.remove('arrived');
      rowEls.forEach(el => { el.classList.remove('sweep'); el.style.removeProperty('--sd'); });
      car.style.transition = 'none';
      car.style.bottom = sc.fromY + 'px';
      void car.offsetHeight;
      lastRide = { sym, fromY: sc.fromY, toY: sc.toY, arrived: false, at: Date.now() };
      if (reduced || Math.abs(sc.fromY - sc.toY) < 0.5) {
        car.style.bottom = sc.toY + 'px';
        rideTimer = setTimeout(arrive, 80);
        return;
      }
      car.style.transition = '';
      const gap = Math.max(80, Math.round(RIDE_MS / Math.max(1, ordered.length)));
      ordered.forEach((el, i) => { el.style.setProperty('--sd', (i * gap) + 'ms'); el.classList.add('sweep'); });
      requestAnimationFrame(() => requestAnimationFrame(() => { car.style.bottom = sc.toY + 'px'; }));
      rideTimer = setTimeout(arrive, RIDE_MS + 40);
    }

    ride();

    const on = (sel, fn) => { const el = root.querySelector(sel); if (el) el.onclick = fn; };
    on('[data-apt-ride]', () => ride());
    on('[data-apt-copy]', () => copy(sc.lines.join('\n'), '공유 문구를 복사했어요'));
    on('[data-apt-boat]', () => city.shipSheet(sym, opts.sheet ? (() => open(sym)) : null));
    root.querySelectorAll('[data-aptsym]').forEach(b => {
      b.onclick = () => { const t = b.dataset.aptsym; if (t === sym) ride(); else open(t); };
    });
  }

  /** 아파트 시트 열기 — 1탭 진입(주식 탭 [아파트] 칩)과 종목 빠른 전환 필이 부른다 */
  function open(sym) {
    if (!city.isLoaded()) { modal('🏢 평단 아파트', '<p class="small">차트 데이터를 준비 중이에요. 잠시 뒤 다시 열어 주세요.</p>'); return; }
    const s = pickSym(sym);
    const avg = avgOf ? avgOf(s) : null;
    modal('🏢 평단 아파트', html(s, avg, { sheet: true }));
    bind($('#sheet'), s, avg, { sheet: true });
  }

  /** E2E·디버그용 상태 */
  function debug() {
    const root = document.querySelector('#sheet .aptv');
    if (!root) return null;
    const car = root.querySelector('.aptv-car'), stage = root.querySelector('.aptv-stage');
    return {
      sym: root.dataset.aptv, from: +root.dataset.from, to: +root.dataset.to, curFloor: +root.dataset.cur, prevFloor: +root.dataset.prev,
      bottom: car ? parseFloat(car.style.bottom) : null, arrived: !!(stage && stage.classList.contains('arrived')),
      last: lastRide, rows: root.querySelectorAll('.aptv-flr').length,
    };
  }

  function openDefault() { open(null); }

  return { html, bind, open, openDefault, defaultSym, pickSym, debug, VIEW_ROWS };
}
