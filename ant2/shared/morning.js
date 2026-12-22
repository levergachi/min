// shared/morning.js — 아침 종가 개봉식 (확정 5 2단계 ④ · 3단계 최종 완결, 순수)
// 밤사이 확정 종가 변화(마지막 두 거래일)를 알/로켓 개봉으로 보여 준다. 하루 1회 · 1탭 즉시 결과 · 수익 3종목 이상이면 15초 개장 피버(연출 전용).
// 전투력·보상·발급량·원장 영향 0 (확정 1: 수익률 기반 버프 없음). 7일치 연속 개봉은 하지 않는다.
export const FEVER_WINNERS = 3;          // 수익(상승) 종목이 이 수 이상이면 개장 피버
export const FEVER_SEC = 15;             // 연출 길이(초)
export const ROCKET_X3_PCT = 5;          // 일별 ×3 정산 등가 수익률이 이 이상이면 로켓
export const X3_LEV = 3;
export const DEMO_SYMS = Object.freeze(['NVDA', 'AAPL', 'MSFT', 'SOXL']);

/** 종목의 마지막 확정 종가·직전 종가 → 밤사이 변화 한 줄 */
export function rowOf(items, sym, names = {}) {
  const it = items && items[sym];
  if (!it || !Array.isArray(it.d) || it.d.length < 2) return null;
  const n = it.d.length, prevP = it.p[n - 2], curP = it.p[n - 1], day = it.d[n - 1];
  if (!(prevP > 0) || !(curP > 0)) return null;
  const chg = (curP / prevP - 1) * 100;
  const chg3 = (Math.max(0, 1 + X3_LEV * chg / 100) - 1) * 100;   // 확정 2 일별 ×3 정산 등가
  const kind = chg3 >= ROCKET_X3_PCT ? 'rocket' : chg3 > 0 ? 'egg' : 'shell';
  return { sym, name: names[sym] || sym, day, prevP, curP, chg: +chg.toFixed(2), chg3: +chg3.toFixed(2), kind, up: chg > 0 };
}
export function overnightRows(items, syms, names = {}) {
  const out = [];
  for (const sym of syms || []) { const r = rowOf(items, sym, names); if (r) out.push(r); }
  return out;
}
/** 심볼들의 가장 늦은 확정 거래일 키 */
export function latestDay(items, syms) {
  let day = '';
  for (const sym of syms || []) {
    const it = items && items[sym];
    const d = it && Array.isArray(it.d) && it.d.length ? it.d[it.d.length - 1] : '';
    if (d > day) day = d;
  }
  return day;
}
/** 종합 요약 · 수익 3종목 이상 → fever */
export function summaryOf(rows, day = '') {
  const list = rows || [];
  const winners = list.filter(r => r.chg > 0).length;
  const losers = list.filter(r => r.chg < 0).length;
  const best = list.length ? list.slice().sort((a, b) => b.chg - a.chg)[0] : null;
  const worst = list.length ? list.slice().sort((a, b) => a.chg - b.chg)[0] : null;
  return {
    day: day || (list[0] ? list[0].day : ''), n: list.length, winners, losers,
    best, worst, fever: winners >= FEVER_WINNERS, feverSec: FEVER_SEC,
  };
}
/** 오늘 열어 볼 새 종가가 있는지(보유 종목이 있고 · 마지막 개봉일과 다른 확정 거래일) */
export function isOfferable(items, held, lastOpened) {
  if (!held || !held.length) return false;
  const d = latestDay(items, held);
  return !!d && d !== (lastOpened || '');
}
export function stateOf(acc) { return acc && acc.morningOpen ? acc.morningOpen : { last: '', at: 0, count: 0 }; }
/** 개봉 기록(하루 1회 · 시연은 기록하지 않음) */
export function markOpened(acc, day, now = Date.now()) {
  const cur = stateOf(acc);
  acc.morningOpen = { last: day, at: now, count: (cur.count || 0) + 1 };
  return acc.morningOpen;
}
/** 개봉 전 알 표시 문구 */
export function closedHint(row) { return row ? '🥚 ' + row.sym + ' 종가 개봉 대기' : ''; }
/** 결과 한 줄 문구 */
export function resultLine(row) {
  const icon = row.kind === 'rocket' ? '🚀' : row.kind === 'egg' ? '🐣' : '🥚';
  return icon + ' ' + row.name + ' (' + row.sym + ') ' + (row.chg >= 0 ? '+' : '') + row.chg.toFixed(2) + '% · ×3 ' + (row.chg3 >= 0 ? '+' : '') + row.chg3.toFixed(2) + '%';
}
