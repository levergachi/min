// shared/absence.js — 결근개미 (순수 계산, 보상 0)
// 평가는 실제 확정 종가 + 모의투자와 같은 ×3 일별 정산. 저장값은 모두 $100 환산이다.
import { mark3x, rollForward, state3x } from '../shared/settle3x.js?v=p2-7';
export const CASE_DAYS = 5; // 매매 당일 종가 이후 비교할 거래일
export const CASE_MAX = 5; // 남겨 둘 완료 사례 수
const UNIT = 100_000_000n; // $100 (µ$)
/** 매매 직전·직후 복제본. quotes=quotes.live (현재 평가액 계산용) */
export function cloneBook(book, quotes = {}) {
  const m = mark3x(book, quotes);
  const st = state3x(book);
  const p = {};
  for (const row of m.rows) {
    const x = st.p[row.sym];
    p[row.sym] = { v: x.v, g: x.g, t: x.t, d: x.d, w: String(row.value) };
  }
  return { c: String(m.cash), e: String(m.equity), p };
}
/**
 * 사례 생성. before/after=cloneBook 결과. 직전 자산이 0이면 null.
 * dayIdx 는 100일 창이 밀리면 틀어지므로 저장하지 않고 dayKey 로 찾는다.
 */
export function createCase({ id, dayKey, symbol, side, before, after, sealed = true }) {
  const e0 = BigInt(before.e);
  if (e0 <= 0n) return null;
  const norm = (mu) => Number((BigInt(mu) * UNIT) / e0);
  const pack = (x) => {
    if (!x) return 0;
    const done = x.d && x.d >= dayKey ? x.d : '';
    const row = [norm(x.v)];
    if (x.g || done) row.push(x.g ?? 0);
    if (done) row.push(done);
    return row;
  };
  const bp = {};
  for (const [sym, x] of Object.entries(before.p)) bp[sym] = pack(x);
  const w = norm(before.p[symbol]?.w ?? 0) - norm(after.p[symbol]?.w ?? 0);
  return {
    id,
    k: dayKey,
    s: symbol,
    o: side,
    z: sealed ? 1 : 0,
    b: { c: norm(before.c), p: bp },
    a: { c: norm(after.c), x: pack(after.p[symbol]) }, // 매매 종목 외에는 직전과 같다
    w: side === 'sell' ? Math.max(0, w) : 0, // 판 만큼의 매매 시점 가치
  };
}
/** 하루 최대 1건(그날 첫 매매)만 추가한다 */
export function addCase(list, c) {
  if (!c || list.some((x) => x.k === c.k)) return list;
  return [...list, c];
}
const cents = (mu) => Math.round(Number(mu) / 10_000) / 100;
const round2 = (n) => Math.round(n * 100) / 100;
function verdictOf(side, effect, avoided) {
  if (avoided >= 5 && effect > 0) return '재난을 피해 퇴근함. 표창 검토.';
  if (effect >= 5) return '출근이 회사를 살렸습니다.';
  if (effect >= 0.5) return '출근한 보람이 조금 있습니다.';
  if (effect > -0.5) return '출근하나 안 하나 비슷합니다.';
  if (effect > -5) return side === 'sell' ? '손이 조금 빨랐습니다.' : '커피만 마셨어도 됐습니다.';
  return '다음 주는 연차를 권고합니다.';
}
/**
 * 사례 평가. closesBySym={sym:{d,p}} (charts items 그대로), idx=매매 종목 차트의 확정 종가 위치.
 * status: 'open' | 'done' | 'expired'(완료 전에 기록이 지나감). 금액은 $100 환산 달러.
 */
export function evaluateCase(c, closesBySym, idx) {
  if (c.done) {
    const effect = round2(c.m - c.n);
    return {
      status: 'done',
      daysLeft: 0,
      days: CASE_DAYS,
      me: c.m,
      absent: c.n,
      effect,
      avoided: c.v,
      verdict: verdictOf(c.o, effect, c.v),
      sealed: false,
      held: false,
    };
  }
  const blank = {
    status: 'open',
    daysLeft: CASE_DAYS,
    days: 0,
    me: null,
    absent: null,
    effect: null,
    avoided: null,
    verdict: null,
    sealed: Boolean(c.z),
    held: false,
  };
  const cal = closesBySym?.[c.s]?.d ?? [];
  if (!cal.length || cal.at(-1) < c.k) return blank;
  if (cal[0] > c.k) return { ...blank, status: 'expired', daysLeft: 0 };
  const i0 = cal.findIndex((d) => d >= c.k);
  const end = i0 + CASE_DAYS;
  const cur = Math.min(idx ?? cal.length - 1, cal.length - 1, end);
  if (cur < i0) return blank;
  const upto = cal[cur];
  let held = false;
  const roll = (sym, row) => {
    if (!row) return 0n;
    const item = closesBySym[sym];
    if (!item) {
      held = true;
      return BigInt(row[0]);
    }
    const r = rollForward({ v: row[0], g: row[1] || undefined, t: c.k, d: row[2] }, item, sym, upto);
    if (r.held) held = true;
    return r.v;
  };
  let others = 0n;
  for (const [sym, row] of Object.entries(c.b.p)) if (sym !== c.s) others += roll(sym, row);
  const kept = roll(c.s, c.b.p[c.s]); // 매매하지 않았을 때의 그 종목
  const mine = roll(c.s, c.a.x); // 매매한 뒤의 그 종목
  const absent = cents(BigInt(c.b.c) + others + kept);
  const me = cents(BigInt(c.a.c) + others + mine);
  const effect = round2(me - absent);
  const avoided = c.o === 'sell' ? Math.max(0, cents(BigInt(c.w) - (kept - mine))) : 0;
  const done = cur >= end && !held;
  return {
    status: done ? 'done' : 'open',
    daysLeft: end - cur,
    days: cur - i0,
    me,
    absent,
    effect,
    avoided,
    verdict: verdictOf(c.o, effect, avoided),
    sealed: Boolean(c.z) && !done,
    held,
  };
}
/** 완료된 사례를 작은 기록으로 줄인다(복제 장부 삭제) */
export function finishCase(c, res) {
  if (c.done || res.status !== 'done') return c;
  return { id: c.id, k: c.k, s: c.s, o: c.o, m: res.me, n: res.absent, v: res.avoided, done: 1 };
}
/** 진행 중은 모두 두고(하루 1건이라 최대 6건), 완료는 효과가 가장 컸던 5건만 남긴다 */
export function prune(list) {
  const open = list.filter((c) => !c.done);
  const done = list
    .filter((c) => c.done)
    .sort((a, b) => Math.abs(b.m - b.n) - Math.abs(a.m - a.n) || (a.k < b.k ? 1 : -1))
    .slice(0, CASE_MAX);
  return [...open, ...done].sort((a, b) => (a.k < b.k ? 1 : a.k > b.k ? -1 : 0));
}
/** 새 종가가 들어왔을 때 한 번에 갱신 → {list, finished} */
export function refreshCases(list, closesBySym) {
  const next = [];
  const finished = [];
  for (const c of list) {
    if (c.done) {
      next.push(c);
      continue;
    }
    const res = evaluateCase(c, closesBySym);
    if (res.status === 'expired') continue;
    const f = finishCase(c, res);
    if (f.done) finished.push(f);
    next.push(f);
  }
  return { list: prune(next), finished };
}
/** 클라우드에는 완료 사례만 보낸다 */
export const forCloud = (list) => prune(list.filter((c) => c.done));
const money = (n) => `$${n.toFixed(2)}`;
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '−' : '±'}$${Math.abs(n).toFixed(2)}`;
/** 공유용 인사평가서(문구 배열). 봉인 중이거나 평가 전이면 안내만 돌려준다 */
export function shareSheet(c, res = evaluateCase(c, {})) {
  if (res.me === null || res.sealed) {
    return ['개미자산운용 인사평가서', `평가 진행 중 · ${res.daysLeft}거래일 남음`];
  }
  const lines = [
    '개미자산운용 인사평가서',
    '대표이사',
    `출근 일수 ${res.days}일`,
    `평가 자산 ${money(res.me)}`,
    '결근개미',
    '출근 일수 0일',
    `평가 자산 ${money(res.absent)}`,
    `대표의 출근 효과 ${signed(res.effect)}`,
  ];
  if (res.avoided > 0) lines.push(`네가 피한 재앙 ${money(res.avoided)}`);
  lines.push(
    `인사팀 의견: ${res.verdict}`,
    `${c.s} ${c.o === 'sell' ? '매도' : '매수'} 직전 계좌를 그대로 둔 경우와 비교`,
    `매매일 종가 이후 ${res.days}거래일 · 일별 ×3 정산 · 모의투자 · 모든 계좌 $100 환산`,
  );
  return lines;
}
