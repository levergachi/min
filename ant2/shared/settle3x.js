// shared/settle3x.js — 전 종목 ×3 일별 정산 (순수 함수, DOM·저장 없음)
// 날짜 키는 거래소 현지 날짜 'YYMMDD'(charts.json 과 동일). 환율 변동은 정산에 넣지 않는다.
import { buy, sell, mark, notional, fee, USD_F } from '../shared/portfolio.js?v=p2-6';
export const LEV = 3;
const LEV_N = BigInt(LEV);
const ONE = 100_000_000n; // 배율 고정소수 1.0
const ONE_NUM = 100_000_000;
const ZERO_LOG_MAX = 10;
const DAY_RE = /^\d{6}$/;
// portfolio.js 의 pos 필드 이름 후보. 실제 이름이 다르면 여기만 고친다.
const QTY_KEYS = ['q', 'qty', 'shares'];
const COST_KEYS = ['costMu', 'basisMu', 'cMu', 'cost'];
// 분할·병합으로 의심할 비율과 오차
const SPLITS = [2, 3, 4, 5, 6, 7, 8, 10, 15, 20, 25, 30, 40, 50];
const SPLIT_TOL = 0.04;
const KR_LIMIT = 0.605; // 한국 가격제한폭(레버리지 ETF 60%)을 넘으면 데이터 이상으로 본다
/** 한국 종목 여부 */
export const isKR = (sym) => /\.(KS|KQ)$/.test(String(sym));
/** 가격(숫자) → p4 정수(Number) */
export const priceToP4 = (p) => Math.round(Number(p) * 10_000);
const FMT = {};
/** 시각(ms 또는 초) → 그 종목 거래소의 날짜 키 'YYMMDD' */
export function tradeDayOf(ts, sym = '') {
  let ms = Number(ts);
  if (!Number.isFinite(ms) || ms <= 0) return '';
  if (ms < 1e12) ms *= 1000;
  const timeZone = isKR(sym) ? 'Asia/Seoul' : 'America/New_York';
  FMT[timeZone] ??= new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const o = {};
  for (const part of FMT[timeZone].formatToParts(new Date(ms))) o[part.type] = part.value;
  return o.year.slice(-2) + o.month + o.day;
}
/** 가격 비율이 분할·병합 비율로 보이면 그 비율(0.5, 2 …), 아니면 0 */
export function splitFactor(ratio, sym = '') {
  if (!Number.isFinite(ratio) || ratio <= 0) return 0;
  const up = ratio >= 1;
  const x = up ? ratio : 1 / ratio;
  const n = SPLITS.find((k) => Math.abs(x / k - 1) <= SPLIT_TOL);
  if (n) return up ? n : 1 / n;
  return isKR(sym) && Math.abs(ratio - 1) > KR_LIMIT ? ratio : 0;
}
/** book.x3 상태를 돌려준다(없으면 만든다) */
export function state3x(book) {
  book.x3 ??= { v: 1, p: {}, z: [] };
  book.x3.p ??= {};
  book.x3.z ??= [];
  return book.x3;
}
const scaled = (r) => BigInt(Math.max(0, Math.round((1 + r) * ONE_NUM)));
// v × max(0, 1 + 3×(C/G − 1)) 를 정수로 계산
function lever(v, C, G) {
  const num = LEV_N * C - (LEV_N - 1n) * G;
  return num <= 0n ? 0n : (v * num) / G;
}
// 이미 정산한 날이거나, 산 날보다 앞선 날이면 건너뛴다
const skipDay = (x, day) => Boolean((x.d && day <= x.d) || (x.t && day < x.t));
function limitOf(upto, sym) {
  const v = typeof upto === 'function' ? upto(sym) : upto;
  return v || '999999';
}
function posQty(pos) {
  const k = QTY_KEYS.find((key) => pos?.[key] !== undefined);
  if (!k) throw new Error('settle3x: pos 수량 필드를 찾지 못함 — QTY_KEYS 확인');
  return BigInt(pos[k]);
}
function posCost(pos) {
  const k = COST_KEYS.find((key) => pos?.[key] !== undefined);
  return k ? BigInt(pos[k]) : null;
}
/**
 * ×3 평가액(µ$ BigInt). x=book.x3.p[sym], todayChgPct=오늘 등락률(%), day=그 등락률의 거래일.
 * 그날을 이미 정산했거나 시세가 없으면 정산 평가액을 그대로 돌려준다.
 */
export function valueOf3x(x, todayChgPct, day) {
  if (!x) return 0n;
  const v = BigInt(x.v);
  if (!Number.isFinite(todayChgPct)) return v;
  if (x.d && (!day || day <= x.d)) return v;
  return lever(v, scaled(todayChgPct / 100), BigInt(x.g ?? ONE_NUM));
}
/** 차트에서 종목별 마지막 확정 종가를 뽑는다 → {sym:{p4, day}} */
export function lastCloses(items, syms, upto) {
  const out = {};
  for (const sym of syms) {
    const it = items?.[sym];
    if (!it?.d) continue;
    const lim = limitOf(upto, sym);
    for (let i = it.d.length - 1; i >= 0; i--) {
      if (it.d[i] <= lim && it.p[i] > 0) {
        out[sym] = { p4: priceToP4(it.p[i]), day: it.d[i] };
        break;
      }
    }
  }
  return out;
}
/** ×3 도입 전 보유분을 옮긴다. closes={sym:{p4,day,f?}}. 여러 번 불러도 안전하다. */
export function migrate3x(book, closes) {
  const s = state3x(book);
  const moved = [];
  const skipped = [];
  for (const [sym, pos] of Object.entries(book.pos ?? {})) {
    if (s.p[sym]) continue;
    const q = posQty(pos);
    if (q <= 0n) continue;
    const c = closes?.[sym];
    if (!c) {
      skipped.push(sym);
      continue;
    }
    const v = BigInt(notional(BigInt(c.p4), BigInt(c.f ?? USD_F), q));
    if (v <= 0n) {
      skipped.push(sym);
      continue;
    }
    const b = posCost(pos) ?? v;
    s.p[sym] = {
      v: String(v),
      b: String(b),
      q: Number(q),
      a: Number((BigInt(c.p4) * b) / v),
      d: c.day,
      c: Number(c.p4),
    };
    moved.push(sym);
  }
  return { moved, skipped };
}
/**
 * 체결 1건을 ×3 장부와 함께 처리한다. run 은 기존 buy/sell/fillReserve/fillAtClose 호출 함수.
 * fill={side:'buy'|'sell', sym, p4, f, q, day, chg(%), prevDay?}. prevDay=직전 확정 거래일.
 */
export function with3x(book, fill, run) {
  const { side, sym, p4, f = USD_F, q, day, chg, prevDay } = fill;
  const s = state3x(book);
  const x = s.p[sym];
  const Q = BigInt(q);
  if (!DAY_RE.test(day ?? '') || !Number.isFinite(chg)) return { ok: false, reason: 'no-quote' };
  if (Q <= 0n) return { ok: false, reason: 'qty' };
  if (!x && book.pos?.[sym] && posQty(book.pos[sym]) > 0n) return { ok: false, reason: 'migrate-first' };
  if (x) {
    const openTag = x.t && x.t < day;
    const lag = prevDay && (x.d ?? '') < prevDay && !(x.t && x.t > prevDay);
    if (openTag || lag) return { ok: false, reason: 'settle-first' };
  }
  const now = valueOf3x(x, chg, day);
  if (side === 'sell' && !x) return { ok: false, reason: 'no-position' };
  if (side === 'sell' && Q > BigInt(x.q)) return { ok: false, reason: 'qty' };
  // 장중 평가액이 $0 이면 종가 정산이 끝날 때까지 매매를 막는다
  if (x && now <= 0n) return { ok: false, reason: 'zero-pending' };
  const cash0 = BigInt(book.cashMu || 0);
  const real0 = BigInt(book.realizedMu || 0);
  const fees0 = BigInt(book.feesMu || 0);
  const r = run();
  if (!r || r.ok === false) return r ?? { ok: false, reason: 'rejected' };
  if (side === 'buy') {
    const n = BigInt(r.n ?? notional(BigInt(p4), BigInt(f), Q));
    if (!x) {
      s.p[sym] = {
        v: String(n),
        b: String(n),
        q: Number(Q),
        a: Number(p4),
        g: Number(scaled(chg / 100)),
        t: day,
      };
      return r;
    }
    const v0 = BigInt(x.v);
    const q0 = BigInt(x.q);
    if (!(x.d && day <= x.d)) {
      // 금액 가중 조화평균: 합친 뒤에도 매수 직전 평가액 + 새 투자금이 그대로 유지된다
      const g0 = BigInt(x.g ?? ONE_NUM);
      const g1 = scaled(chg / 100);
      const den = v0 * g1 + n * g0;
      x.g = Number(((v0 + n) * g0 * g1 + den / 2n) / den);
      x.t = day;
    }
    x.a = Number((BigInt(x.a) * q0 + BigInt(p4) * Q) / (q0 + Q));
    x.v = String(v0 + n);
    x.b = String(BigInt(x.b) + n);
    x.q = Number(q0 + Q);
    return r;
  }
  // 매도: 기존 sell 이 더한 원주가 기준 대금을 ×3 평가액 비례 대금으로 바꾼다
  const net1 = BigInt(book.cashMu) - cash0;
  if (net1 === 0n) throw new Error('settle3x: sell 이 book 을 직접 바꾸지 않음');
  const q0 = BigInt(x.q);
  const all = Q === q0;
  const vSold = all ? BigInt(x.v) : (BigInt(x.v) * Q) / q0;
  const bSold = all ? BigInt(x.b) : (BigInt(x.b) * Q) / q0;
  const gross = all ? now : valueOf3x({ ...x, v: String(vSold) }, chg, day);
  const fee3 = BigInt(fee(gross));
  const net3 = gross - fee3;
  book.cashMu = String(cash0 + net3);
  book.realizedMu = String(BigInt(book.realizedMu || 0) + net3 - net1);
  book.feesMu = String(fees0 + fee3);
  if (all) {
    delete s.p[sym];
  } else {
    x.v = String(BigInt(x.v) - vSold);
    x.b = String(BigInt(x.b) - bSold);
    x.q = Number(q0 - Q);
  }
  return { ...r, n: gross, fee: fee3, net: net3, realized: BigInt(book.realizedMu) - real0 };
}
/** ×3 매수. at={day, chg(%), prevDay?} */
export function buy3x(book, sym, p4, f, q, at) {
  return with3x(book, { side: 'buy', sym, p4, f, q, ...at }, () => buy(book, sym, p4, f, q));
}
/** ×3 매도. 대금은 ×3 평가액 비례, 수수료 0.15% 동일 */
export function sell3x(book, sym, p4, f, q, at) {
  return with3x(book, { side: 'sell', sym, p4, f, q, ...at }, () => sell(book, sym, p4, f, q));
}
// 한 종목·하루 정산. 해당 없음은 null, 보류는 {held}, 정산은 {event}
function settleOne(book, sym, day, r, closeP4, force) {
  const s = state3x(book);
  const x = s.p[sym];
  if (!x || skipDay(x, day)) return null;
  if (!Number.isFinite(r) || r < -1) return { held: { sym, day, reason: 'no-data' } };
  if (!force && splitFactor(1 + r, sym)) return { held: { sym, day, r, reason: 'split?' } };
  const from = BigInt(x.v);
  const to = lever(from, scaled(r), BigInt(x.g ?? ONE_NUM));
  const closed = to <= 0n;
  if (closed) {
    const lost = posCost(book.pos?.[sym]) ?? BigInt(x.b);
    book.realizedMu = String(BigInt(book.realizedMu || 0) - lost);
    s.z.unshift({ s: sym, d: day, b: x.b });
    s.z.length = Math.min(s.z.length, ZERO_LOG_MAX);
    delete s.p[sym];
    if (book.pos) delete book.pos[sym];
  } else {
    x.v = String(to);
    x.d = day;
    delete x.g;
    delete x.t;
    if (closeP4 > 0) x.c = closeP4;
    else delete x.c;
  }
  return { event: { sym, day, r, from, to, closed } };
}
/** 하루치 정산. changes={sym: 소수 변동률}. 같은 날 다시 불러도 바뀌지 않는다. */
export function settleBook(book, dayKey, changes, { force = false } = {}) {
  if (!DAY_RE.test(dayKey ?? '')) throw new Error('settleBook: dayKey 는 YYMMDD');
  const out = { events: [], held: [] };
  for (const sym of Object.keys(state3x(book).p)) {
    const res = settleOne(book, sym, dayKey, changes?.[sym] ?? NaN, 0, force);
    if (res?.event) out.events.push(res.event);
    if (res?.held) out.held.push(res.held);
  }
  return out;
}
/** 확정된 분할 반영. factor=새 가격/옛 가격(2:1 분할=0.5). 평가액은 그대로다. */
export function applySplit3x(book, sym, factor) {
  const x = state3x(book).p[sym];
  if (!x || !(factor > 0)) return false;
  const n = BigInt(Math.round(factor < 1 ? 1 / factor : factor));
  const conv = (q) => {
    const r = factor < 1 ? BigInt(q) * n : BigInt(q) / n;
    return r > 0n ? r : 1n;
  };
  x.q = Number(conv(x.q));
  x.a = Math.round(x.a * factor);
  if (x.c) x.c = Math.round(x.c * factor);
  const pos = book.pos?.[sym];
  const k = pos && QTY_KEYS.find((key) => pos[key] !== undefined);
  if (k) pos[k] = typeof pos[k] === 'number' ? Number(conv(pos[k])) : String(conv(pos[k]));
  return true;
}
/**
 * 차트로 밀린 날까지 순서대로 정산한다(종목별 자기 거래일 기준).
 * upto='YYMMDD' 또는 (sym)=>'YYMMDD' : 이 날짜까지만 확정 종가로 본다.
 */
export function settleFromCharts(book, items, { upto, force = false } = {}) {
  const s = state3x(book);
  const out = { events: [], held: [], splits: [], gaps: [] };
  for (const sym of Object.keys(s.p)) {
    const it = items?.[sym];
    if (!it?.d?.length) {
      out.held.push({ sym, reason: 'no-data' });
      continue;
    }
    const x = s.p[sym];
    const lim = limitOf(upto, sym);
    const at = x.d ? it.d.indexOf(x.d) : -1;
    if (at >= 0 && x.c && it.p[at] > 0) {
      // 이미 정산한 날의 종가가 소급 변경됨 → 분할 확정
      const k = splitFactor(priceToP4(it.p[at]) / x.c);
      if (k && applySplit3x(book, sym, k)) out.splits.push({ sym, factor: k });
    }
    if (x.d ? x.d < it.d[0] : x.t <= it.d[0]) out.gaps.push(sym); // 100거래일 넘게 비움
    let prev = 0;
    for (let i = 0; i < it.d.length; i++) {
      const day = it.d[i];
      const p = it.p[i];
      if (day > lim || !s.p[sym]) break;
      if (!(p > 0)) continue;
      if (prev > 0) {
        const res = settleOne(book, sym, day, p / prev - 1, priceToP4(p), force);
        if (res?.held) {
          out.held.push(res.held);
          break;
        }
        if (res?.event) out.events.push(res.event);
      }
      prev = p;
    }
  }
  return out;
}
/** 장부를 바꾸지 않고 포지션 하나를 upto 날짜까지 굴려 본다 → {v, held} */
export function rollForward(x, item, sym, upto) {
  let v = BigInt(x.v);
  let g = BigInt(x.g || ONE_NUM);
  let prev = 0;
  for (let i = 0; i < item.d.length; i++) {
    const day = item.d[i];
    const p = item.p[i];
    if (day > upto) break;
    if (!(p > 0)) continue;
    if (prev > 0 && !skipDay(x, day)) {
      const ratio = p / prev;
      if (splitFactor(ratio, sym)) return { v, held: true };
      v = lever(v, scaled(ratio - 1), g);
      g = ONE;
      if (v === 0n) break;
    }
    prev = p;
  }
  return { v, held: false };
}
/**
 * ×3 기준 지갑 요약(µ$ BigInt). quotes=quotes.live 형태.
 * returnBp=(보유 평가액−투자금)/투자금. 현금 처리는 기존 mark 결과를 따른다.
 */
export function mark3x(book, quotes = {}, f = USD_F) {
  const s = state3x(book);
  // portfolio.mark 는 {sym: p4} 를 받는다 — quotes({sym:{p4,…}}) 에서 p4 만 추려 넘긴다
  const marks = {};
  for (const [sym, q] of Object.entries(quotes ?? {})) if (q?.p4) marks[sym] = q.p4;
  const raw = mark(book, marks, f);
  const rows = [];
  const needMigrate = [];
  let value = 0n;
  let cost = 0n;
  let today = 0n;
  for (const [sym, x] of Object.entries(s.p)) {
    const qt = quotes[sym];
    const day = qt?.ts ? tradeDayOf(qt.ts, sym) : '';
    const v = valueOf3x(x, qt?.chg, day);
    const b = BigInt(x.b);
    const t = v - BigInt(x.v);
    value += v;
    cost += b;
    today += t;
    rows.push({
      sym,
      q: x.q,
      avgP4: x.a,
      value: v,
      cost: b,
      unreal: v - b,
      today: t,
      returnBp: b > 0n ? Number(((v - b) * 10_000n) / b) : 0,
      settleDay: x.d ?? null,
    });
  }
  for (const [sym, pos] of Object.entries(book.pos ?? {})) {
    if (s.p[sym] || posQty(pos) <= 0n) continue;
    needMigrate.push(sym);
    const p4 = quotes[sym]?.p4;
    const v = p4 ? BigInt(notional(BigInt(p4), BigInt(f), posQty(pos))) : 0n;
    value += v;
    cost += posCost(pos) ?? v;
  }
  rows.sort((a, b) => (a.value < b.value ? 1 : a.value > b.value ? -1 : 0));
  const cash = BigInt(raw.equity) - BigInt(raw.value);
  return {
    cash,
    value,
    cost,
    unreal: value - cost,
    realized: BigInt(raw.realized),
    equity: cash + value,
    today,
    rows,
    needMigrate,
    returnBp: cost > 0n ? Number(((value - cost) * 10_000n) / cost) : 0,
  };
}
/** µ$ → '$1,234.56' */
export function usd(mu) {
  const n = BigInt(mu);
  const abs = n < 0n ? -n : n;
  const cents = (abs + 5_000n) / 10_000n;
  const head = (cents / 100n).toLocaleString('en-US');
  return `${n < 0n && cents > 0n ? '−' : ''}$${head}.${String(cents % 100n).padStart(2, '0')}`;
}
/** 정산 이벤트 → 화면 문구 */
export function eventLines(events) {
  return events.map((e) =>
    e.closed ? `${e.sym} $0 종료 · 다른 종목과 현금은 그대로` : `${e.sym} ×${LEV} 정산 ${usd(e.from)} → ${usd(e.to)}`,
  );
}
