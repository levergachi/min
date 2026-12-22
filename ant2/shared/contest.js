// shared/contest.js — 주간 '같은 차트전' (확정 6 ① · 3단계 ③, 순수)
// 모든 참여자가 같은 과거 주간 차트 · 같은 가상 시드 $10,000 · 같은 5거래일로 겨룬다.
// 용병·초월·지휘관 스탯·유료 외형·계좌 수익률은 점수에 들어가지 않는다(0%).
// 서버 검증 전이므로 이 기기에서 계산한 기록을 개인 기록으로만 둔다(공개 순위 아님).
export const SEED_USD = 10000;          // 가상 시드 $10,000
export const WEEK_DAYS = 5;             // 같은 차트 5거래일
export const MAX_OFFICIAL = 3;          // 공식 기록은 주간 3회 중 최고
export const KST_MS = 9 * 3600 * 1000;
export const CANDIDATES = Object.freeze(['NVDA', 'SOXL', 'TSLA', 'AAPL', 'KO', 'SCHD', 'SPY', 'QQQ', 'AMD', 'MSFT']);
export const TACTICS = Object.freeze([{ key: 'break', name: '돌파', desc: '상승 추격' }, { key: 'guard', name: '호위', desc: '하락 방어' }]);
export const FAIR_RULES = Object.freeze([
  '모두 같은 과거 주간 차트(같은 종목·같은 5거래일)만 씁니다 — 매주 월요일 00:00(한국 시간)에 고정, 그전에 끝난 과거 차트예요.',
  '초기 자금은 모두 가상 $10,000 · 같은 종목·같은 가격·같은 기간이에요.',
  '보유 용병·초월·지휘관 스탯·유료 외형·계좌 수익률은 점수에 들어가지 않아요(영향 0%).',
  '참가비 0 · 보상은 참가 주간 도장과 공동 1위·상위 10% 외형 테두리뿐(거래·환전·입장권 없음).',
  '공식 기록은 이번 주 3회 중 최고 · 연습은 자유, 동점은 공동 순위예요.',
  '서버 검증 전이라 이 기기에서 계산한 개인 기록으로만 두고, 참가 30명 미만이면 공개 순위 대신 내 기록·참여 인원만 보여요.',
]);

const pad2 = n => String(n).padStart(2, '0');
const fmtYMD = ms => { const d = new Date(ms + KST_MS); return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()); };
const fmtDayKey = ms => { const d = new Date(ms + KST_MS); return String(d.getUTCFullYear()).slice(-2) + pad2(d.getUTCMonth() + 1) + pad2(d.getUTCDate()); };

/** 그 시각이 속한 주의 월요일 00:00 KST (ms) */
export function weekStartKST(ms) {
  const t = ms + KST_MS, d = new Date(t);
  const days = (d.getUTCDay() + 6) % 7;                      // 월=0 … 일=6
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - days * 86400000 - KST_MS;
}
/** ISO 주차 키 (KST): 예) 2026-W52 */
export function weekKeyKST(ms) {
  const st = weekStartKST(ms);
  const thu = new Date(st + 3 * 86400000 + KST_MS);
  const y = thu.getUTCFullYear();
  const doy = Math.floor((Date.UTC(y, thu.getUTCMonth(), thu.getUTCDate()) - Date.UTC(y, 0, 1)) / 86400000) + 1;
  return y + '-W' + pad2(Math.floor((doy - 1) / 7) + 1);
}
/** 'YYYY-Wn' → 그 주 월요일 00:00 KST ms (없으면 NaN) */
export function weekStartOfKey(weekKey) {
  const m = /^(\d{4})-W(\d{2})$/.exec(String(weekKey || ''));
  if (!m) return NaN;
  const y = +m[1], w = +m[2];
  const jan4 = Date.UTC(y, 0, 4) - KST_MS;
  const wd = (new Date(jan4 + KST_MS).getUTCDay() + 6) % 7;
  return jan4 - wd * 86400000 + (w - 1) * 7 * 86400000;
}
export function weekRangeKST(ms) {
  const start = weekStartKST(ms), end = start + 7 * 86400000;
  return { start, end, key: weekKeyKST(ms), startLabel: fmtYMD(start), endLabel: fmtYMD(end - 86400000) };
}

const hashStr = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul ? Math.imul(h, 16777619) >>> 0 : ((h * 16777619) >>> 0); } return h >>> 0; };
const mulberry = seed => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

/**
 * 주차 고정 차트: 주간 시작 전에 끝난 과거 5거래일.
 * 같은 weekKey → 언제 계산해도 같은 종목·같은 날·같은 종가(공정).
 */
export function pickWeekChart(items, weekKey, names = {}) {
  const st = weekStartOfKey(weekKey);
  if (!Number.isFinite(st) || !items) return null;
  const startDay = fmtDayKey(st);
  const pool = CANDIDATES.filter(s => items[s] && Array.isArray(items[s].d) && items[s].d.length >= WEEK_DAYS + 1);
  if (!pool.length) return null;
  const sym = pool[hashStr(weekKey + ':sym') % pool.length];
  const it = items[sym];
  const idx = [];
  for (let i = it.d.length - 1; i >= 0 && idx.length < WEEK_DAYS; i--) if (it.d[i] < startDay) idx.unshift(i);
  if (idx.length < WEEK_DAYS) return null;
  const days = idx.map(i => it.d[i]);
  const closes = idx.map(i => +it.p[i]);
  const benchPct = +((closes[closes.length - 1] / closes[0] - 1) * 100).toFixed(2);
  return { week: weekKey, sym, name: names[sym] || sym, days, dayLabel: days.map(d => d.slice(2, 4) + '/' + d.slice(4, 6)), closes, startDay, benchPct, seed: SEED_USD };
}

const floor4 = n => Math.floor((Number(n) + 1e-9) * 10000) / 10000;
const round2 = n => Math.round((Number(n) + 1e-9) * 100) / 100;

export function newRun(cfg) {
  return { week: cfg.week, sym: cfg.sym, day: 0, cash: SEED_USD, qty: 0, trades: [] };
}
export function priceOf(cfg, day = 0) { return cfg.closes[Math.max(0, Math.min(cfg.closes.length - 1, day))]; }
export function equityAt(run, cfg, day = run.day) { return round2(run.cash + run.qty * priceOf(cfg, day)); }
export function returnAt(run, cfg, day = run.day) { return +((equityAt(run, cfg, day) / SEED_USD - 1) * 100).toFixed(2); }
/** 당일 종가로 매수/매도 (pct = 10/20/50/100%) */
export function trade(run, cfg, side, pct = 100) {
  const pctN = Math.max(1, Math.min(100, Number(pct) || 0));
  const price = priceOf(cfg, run.day);
  if (side === 'buy') {
    const amount = round2(run.cash * pctN / 100);
    if (amount < 1 || run.cash < 1) return { ok: false, reason: 'cash' };
    const qty = floor4(amount / price), cost = round2(qty * price);
    run.cash = round2(run.cash - cost); run.qty = floor4(run.qty + qty);
    run.trades.push({ day: run.day, side: 'buy', price, qty, amount: cost });
    return { ok: true, side: 'buy', price, qty, amount: cost, cash: run.cash, qtyHeld: run.qty };
  }
  const qty = floor4(run.qty * pctN / 100);
  if (!(qty > 0)) return { ok: false, reason: 'qty' };
  const proceeds = round2(qty * price);
  run.qty = floor4(run.qty - qty); run.cash = round2(run.cash + proceeds);
  run.trades.push({ day: run.day, side: 'sell', price, qty, amount: proceeds });
  return { ok: true, side: 'sell', price, qty, amount: proceeds, cash: run.cash, qtyHeld: run.qty };
}
export function nextDay(run, cfg) {
  if (run.day >= cfg.closes.length - 1) return { ok: false, reason: 'last-day' };
  run.day += 1; return { ok: true, day: run.day };
}
export function evaluate(run, cfg) {
  const last = cfg.closes.length - 1;
  const equity = equityAt(run, cfg, last);
  return { equity, returnPct: +((equity / SEED_USD - 1) * 100).toFixed(2), days: run.day + 1, trades: run.trades.length };
}

function contestOf(acc, week, now = Date.now()) {
  if (!acc.contest || typeof acc.contest !== 'object' || acc.contest.week !== week) {
    acc.contest = { week, subs: [], practice: 0, stamp: false, startedAt: now, at: now };
  }
  if (!Array.isArray(acc.contest.subs)) acc.contest.subs = [];
  return acc.contest;
}
export function stateOf(acc, week, now = Date.now()) { return contestOf(acc, week, now); }
export function bestOf(subs) {
  if (!subs || !subs.length) return null;
  return subs.reduce((a, b) => (b.returnPct > a.returnPct ? b : a));
}
/** 결과 제출: 공식 3회까지 기록(최고점 사용) · 초과는 연습(기록 안 함) */
export function submitRun(acc, cfg, run, tactic = 'break', now = Date.now()) {
  const ev = evaluate(run, cfg);
  const c = contestOf(acc, cfg.week, now);
  const tac = TACTICS.some(t => t.key === tactic) ? tactic : 'break';
  const rec = { id: 'c' + now.toString(36) + Math.floor(Math.random() * 1e4).toString(36), at: now, week: cfg.week, sym: cfg.sym, returnPct: ev.returnPct, equity: ev.equity, days: ev.days, trades: ev.trades, tactic: tac };
  if (c.subs.length < MAX_OFFICIAL) {
    c.subs.push(rec); c.stamp = true; c.at = now;
    return { ok: true, official: true, record: rec, left: MAX_OFFICIAL - c.subs.length, best: bestOf(c.subs), subs: c.subs.length };
  }
  c.practice = (c.practice || 0) + 1; c.at = now;
  return { ok: true, official: false, record: rec, left: 0, best: bestOf(c.subs), subs: c.subs.length };
}
/** 예시 기준선 참가자 3명(연습용 · 실제 사람 아님) — weekKey 로 고정 */
export function examplesFor(cfg) {
  const rng = mulberry(hashStr(cfg.week + ':npc'));
  const names = ['장기보유 개미', '눌림목 개미', '추격매수 개미'];
  const base = cfg.benchPct;
  return names.map((nick, i) => {
    const off = (rng() - 0.35) * 9;
    return { nick, returnPct: +(base + off).toFixed(2), example: true, id: 'ex' + i };
  });
}
/** 랭킹 보드: 내 공식 최고 + 기준선(단순 보유) + 예시 참가자. 동점은 공동 순위 */
export function board(acc, cfg, nick = '나') {
  const c = contestOf(acc, cfg.week);
  const mine = bestOf(c.subs);
  const ex = examplesFor(cfg);
  const rows = [];
  if (mine) rows.push({ me: true, nick, returnPct: mine.returnPct, tactic: mine.tactic, at: mine.at });
  for (const e of ex) rows.push({ ...e, nick: e.nick, returnPct: e.returnPct });
  rows.sort((a, b) => b.returnPct - a.returnPct);
  let rank = 0, prev = null, seen = 0;
  for (const r of rows) { seen++; if (prev === null || r.returnPct !== prev) { rank = seen; prev = r.returnPct; } r.rank = rank; }
  return {
    week: cfg.week, sym: cfg.sym, name: cfg.name, mine, best: mine, subs: c.subs.slice(), left: Math.max(0, MAX_OFFICIAL - c.subs.length),
    practice: c.practice || 0, stamp: !!c.stamp, benchPct: cfg.benchPct, examples: ex, rows,
    participants: mine ? 1 : 0, lessThan30: true,
  };
}
