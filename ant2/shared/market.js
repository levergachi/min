// 시장 규칙 (순수). 마스터 15·16절.
//  - 미국 정규장 달력(America/New_York 09:30~16:00, 휴장·단축 반영). 달력을 모르면 닫는다.
//  - 모의 주문 체결 판정: 접수 후 발생한 첫 유효 시세에서 전량 체결
//  - 시장 날씨: 두 번 연속 다른 유효 시각에 임계값 통과 → 다음 판부터 10판, 30분 대기, 0.30%p 재무장

// ── 달력 (NYSE 공지 기준. 목록에 없는 연도는 닫힘으로 처리)
const NYSE = {
  2026: { closed: ['01-01', '01-19', '02-16', '04-03', '05-25', '06-19', '07-03', '09-07', '11-26', '12-25'], early: ['11-27', '12-24'] },
  2027: { closed: ['01-01', '01-18', '02-15', '03-26', '05-31', '06-18', '07-05', '09-06', '11-25', '12-24'], early: ['11-26'] },
};
const fmtCache = new Map();
function parts(ms, tz) {
  let f = fmtCache.get(tz);
  if (!f) { f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short' }); fmtCache.set(tz, f); }
  const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
  return { y: +o.year, mo: +o.month, d: +o.day, h: +o.hour % 24, mi: +o.minute, s: +o.second, wd: o.weekday };
}
// 현지 시각 → epoch ms (DST 반영, 두 번 보정)
export function zonedEpoch(y, mo, d, h, mi, tz) {
  let t = Date.UTC(y, mo - 1, d, h, mi);
  for (let i = 0; i < 2; i++) { const p = parts(t, tz); const asUTC = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi); t += Date.UTC(y, mo - 1, d, h, mi) - asUTC; }
  return t;
}
const pad = n => String(n).padStart(2, '0');
/** 그 날짜(NY 현지)의 정규장 [open, close] epoch, 휴장이면 null, 달력 없음이면 undefined */
export function nyDay(y, mo, d) {
  const cal = NYSE[y]; if (!cal) return undefined;
  const wd = new Date(Date.UTC(y, mo - 1, d)).getUTCDay();
  const key = pad(mo) + '-' + pad(d);
  if (wd === 0 || wd === 6 || cal.closed.includes(key)) return null;
  return [zonedEpoch(y, mo, d, 9, 30, 'America/New_York'), zonedEpoch(y, mo, d, cal.early.includes(key) ? 13 : 16, 0, 'America/New_York')];
}
/** 미국 정규장 상태 */
export function usSession(ms) {
  const p = parts(ms, 'America/New_York'), day = nyDay(p.y, p.mo, p.d);
  if (day === undefined) return { open: false, state: 'UNKNOWN', reason: '거래소 달력 미확인' };
  if (day && ms >= day[0] && ms < day[1]) return { open: true, state: 'OPEN', closeAt: day[1] };
  // 다음 개장 찾기
  for (let i = 0; i < 12; i++) {
    const q = parts(ms + i * 86400000, 'America/New_York'), dd = nyDay(q.y, q.mo, q.d);
    if (dd === undefined) break;
    if (dd && dd[0] > ms) return { open: false, state: 'CLOSED', reason: day === null ? (['Sat', 'Sun'].includes(p.wd) ? '주말' : '휴장일') : '장 마감', openAt: dd[0] };
  }
  return { open: false, state: 'CLOSED', reason: '장 마감' };
}
/** 직전에 끝난 미국 정규장의 마감 시각(epoch). 달력 밖이면 null */
export function usLastClose(ms) {
  for (let i = 0; i < 12; i++) {
    const q = parts(ms - i * 86400000, 'America/New_York'), dd = nyDay(q.y, q.mo, q.d);
    if (dd === undefined) return null;
    if (dd && dd[1] <= ms) return dd[1];
  }
  return null;
}
/** 한국 정규장(09:00~15:30 KST, 평일). 휴장일은 시세 신선도로 걸러진다 */
export function krSession(ms) {
  const p = parts(ms, 'Asia/Seoul'), m = p.h * 60 + p.mi;
  const wd = ['Sat', 'Sun'].includes(p.wd);
  return { open: !wd && m >= 540 && m < 930 };
}

// ── 시세 정규화: mkt/q 행 {p, pc, ts} → {p4, pc4, ts, rt}
export function quoteOf(row, receivedAt) {
  if (!row || !(row.p > 0) || !(row.ts > 0)) return null;
  return { p: +row.p, pc: row.pc > 0 ? +row.pc : null, ts: +row.ts, rt: receivedAt, chg: row.pc > 0 ? (row.p / row.pc - 1) * 100 : null };
}

// ── 모의 주문 판정 (15절)
export const ORDER_TTL = 45000, MAX_AGE = 30000, MAX_LAG = 20000, SLIP_BP = 100;
/**
 * order: {acceptedAt, side:'BUY'|'SELL', seenP4:bigint, lastTs?}
 * q: {p4:bigint, ts, rt}  now: ms   live: 세션 판정 함수(ts→bool)
 * → 'fill' | 'wait' | 'range' | 'expired' | 'closed'
 */
export function judgeFill(order, q, now, isOpen = () => true) {
  if (now >= order.acceptedAt + ORDER_TTL) return 'expired';
  if (!isOpen(now)) return 'closed';
  if (!q || q.ts <= order.acceptedAt || q.ts === order.lastTs) return 'wait';      // 접수 후 새 거래만
  if (now - q.ts > MAX_AGE || q.rt - q.ts > MAX_LAG || q.ts > now + 5000) return 'wait';
  if (!isOpen(q.ts)) return 'wait';
  const lim = order.side === 'BUY' ? order.seenP4 * BigInt(10000 + SLIP_BP) / 10000n : order.seenP4 * BigInt(10000 - SLIP_BP) / 10000n;
  if (order.side === 'BUY' ? q.p4 > lim : q.p4 < lim) return 'range';
  return 'fill';
}

// ── 시장 날씨 (16절). 대용 표기: SOX는 필라델피아 반도체 지수(설계서의 SOXX ETF 대신 기존 시세 데이터)
export const WEATHER = [
  { key: 'chip', label: '반도체 충전', atkBp: 10800, leak: 0, rules: [{ sym: 'SOX', name: 'SOX 지수', op: '>=', thr: 2.0, mkt: 'US' }, { sym: 'KS000660', name: 'SK하이닉스', op: '>=', thr: 3.0, mkt: 'KR' }] },
  { key: 'city', label: '도시 점등', atkBp: 10800, leak: 0, rules: [{ sym: 'QQQ', name: 'QQQ 기준', op: '>=', thr: 1.5, mkt: 'US' }] },
  { key: 'umbrella', label: '우산 대형', atkBp: 10000, leak: 8, rules: [{ sym: 'QQQ', name: 'QQQ 기준', op: '<=', thr: -1.5, mkt: 'US' }, { sym: 'KS005930', name: '삼성전자', op: '<=', thr: -3.0, mkt: 'KR' }] },
];
export const FALLBACK = { key: 'maint', label: '정비 시간', atkBp: 10800, leak: 0 };
export const EVENT_ROUNDS = 10, COOLDOWN_MS = 30 * 60000, REARM_PP = 0.30, SNAP_FRESH = 10 * 60000;

export function newWeather() { return { active: null, queued: null, streak: {}, lastTs: {}, cool: {}, armed: {}, lastSlot: null }; }

/** 유효 스냅숏 판정: 정규장 시각의 값 + 10분 이내 */
export function snapValid(rule, q, now) {
  if (!q || q.chg == null || now - q.ts > SNAP_FRESH || q.ts > now + 60000) return false;
  return rule.mkt === 'US' ? usSession(q.ts).open : krSession(q.ts).open;
}

/**
 * 15초마다 호출. quotes: {sym: quoteOf(...)} → 큐에 넣을 이벤트 결정
 * 반환: 이번 호출에서 일어난 일(로그용)
 */
export function weatherTick(w, quotes, now) {
  const log = [];
  let anyValid = false;
  for (const ev of WEATHER) {
    for (const r of ev.rules) {
      const q = quotes[r.sym], id = ev.key + ':' + r.sym;
      if (!snapValid(r, q, now)) continue;
      anyValid = true;
      if (w.lastTs[id] === q.ts) continue;                         // 같은 시각 재수신은 무시
      w.lastTs[id] = q.ts;
      const hit = r.op === '>=' ? q.chg >= r.thr : q.chg <= r.thr;
      const inside = r.op === '>=' ? q.chg <= r.thr - REARM_PP : q.chg >= r.thr + REARM_PP;
      if (inside) w.armed[ev.key] = true;
      w.streak[id] = hit ? (w.streak[id] || 0) + 1 : 0;
    }
  }
  if (!w.queued && !w.active) {
    for (const ev of WEATHER) {                                    // 우선순위 순서, 한 가지만
      if ((w.cool[ev.key] || 0) > now || w.armed[ev.key] === false) continue;
      const r = ev.rules.find(r => (w.streak[ev.key + ':' + r.sym] || 0) >= 2);
      if (r) { w.queued = { ...pick(ev), cause: r.name + ' ' + (r.op === '>=' ? '+' : '') + r.thr.toFixed(1) + '% ' + (r.op === '>=' ? '이상' : '이하'), src: r.sym }; log.push('queue:' + ev.key); break; }
    }
  }
  // 대체: 시세 미확인 시간에는 매시 정각·30분부터 정비 시간
  if (!anyValid && !w.queued && !w.active) {
    const d = new Date(now), slot = Math.floor(now / 1800000);
    if (w.lastSlot !== slot && d.getUTCMinutes() % 30 < 5) { w.lastSlot = slot; w.queued = { ...pick(FALLBACK), cause: '시장 신호 아님 · 매시 정각·30분', src: null }; log.push('queue:maint'); }
  }
  w.anyValid = anyValid;
  return log;
}
const pick = ev => ({ key: ev.key, label: ev.label, atkBp: ev.atkBp, leak: ev.leak });

/** 판 시작마다 호출: 대기 이벤트 시작, 진행 중이면 남은 판 차감. 반환: 이번 판에 적용할 효과 */
export function weatherRound(w, now, sourceValid = true) {
  if (w.active) {
    w.active.left--;
    if (w.active.left <= 0 || w.active.dropNext) { w.cool[w.active.key] = now + COOLDOWN_MS; if (w.active.key !== 'maint') w.armed[w.active.key] = false; w.active = null; }
    else if (!sourceValid && w.active.src) w.active.dropNext = true;     // 근거가 사라지면 이번 판까지만
  }
  if (!w.active && w.queued) { w.active = { ...w.queued, left: EVENT_ROUNDS }; w.queued = null; }
  return w.active ? { key: w.active.key, label: w.active.label, atkBp: w.active.atkBp, leak: w.active.leak, left: w.active.left, cause: w.active.cause } : null;
}
