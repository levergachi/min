// shared/avgline.js — 차트 위 평단선 베기 (확정 5 3단계 ①, 순수)
// 내 평단 가격을 차트에 금색 점선으로 얹고, 현재가가 평단선을 상향 돌파하면 '평단선 돌파!'(반짝임), 아래면 '평단선 아래'(차분).
// 연습탄: 수량 1주 고정 · 첫 두 발 평단 · 셋째 탄 지정가 방향 · 경로가 방패 약점을 지나는지 자동 추천.
// 연습탄은 실제 모의주문·보유 평단을 바꾸지 않는다(표시 전용 · 시간제한·시장가 3배 공격 없음).
export const CHART_N = 24;               // 차트에 그리는 최근 종가 수
export const SHOT_COUNT = 3;             // 연습탄 3발
export const SHOT_QTY = 1;               // 연습탄 수량 1주 고정
export const WEAK_STEPS = Object.freeze([0.03, 0.06, 0.09]);  // 방패 약점: 평단 ±3% · ±6% · ±9%

/** 현재가 vs 평단선 상태. prev = 직전 종가(상향 돌파 판정용) */
export function statusOf(cur, avg, prev) {
  if (!(avg > 0) || !(cur > 0)) return { state: 'none', label: '평단선 없음 · 모의 매수하면 그어져요', sparkle: false, distPct: null };
  const distPct = (cur / avg - 1) * 100;
  if (cur >= avg) {
    const crossed = Number.isFinite(prev) && prev > 0 && prev < avg;
    if (crossed) return { state: 'breakout', label: '평단선 돌파!', sparkle: true, distPct };
    return { state: 'above', label: '평단선 위 · 원복권', sparkle: false, distPct };
  }
  return { state: 'below', label: '평단선 아래', sparkle: false, distPct };
}

/** 최근 종가 + 평단선 → 차트 좌표(테스트 대상 순수 기하) */
export function buildChart(closes, avgPrice, { w = 300, h = 118, pad = 10, n = CHART_N } = {}) {
  const series = (closes || []).filter(v => Number.isFinite(v) && v > 0).slice(-n);
  if (!series.length) return null;
  const vals = series.slice();
  if (avgPrice > 0) vals.push(avgPrice);
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = (max - min) || (max * 0.01) || 1;
  const lo = min - span * 0.08, hi = max + span * 0.08;
  const x = i => pad + (series.length > 1 ? i * (w - pad * 2) / (series.length - 1) : (w - pad * 2) / 2);
  const y = v => pad + (hi - v) * (h - pad * 2) / (hi - lo);
  const points = series.map((v, i) => [+x(i).toFixed(1), +y(v).toFixed(1)]);
  const avgY = avgPrice > 0 ? +y(avgPrice).toFixed(1) : null;
  const last = series[series.length - 1], prev = series.length > 1 ? series[series.length - 2] : null;
  const avgCross = avgPrice > 0 && prev != null ? (prev >= avgPrice && last < avgPrice ? 'down' : prev < avgPrice && last >= avgPrice ? 'up' : 'none') : 'none';
  return {
    series, points, avgY, avgP: avgPrice > 0 ? +Number(avgPrice).toFixed(2) : null, last: +last.toFixed(2), prev: prev != null ? +prev.toFixed(2) : null,
    w, h, lo: +lo.toFixed(2), hi: +hi.toFixed(2), path: points.map((p, i) => (i ? 'L' : 'M') + p[0] + ' ' + p[1]).join(' '),
    lastPt: points[points.length - 1], avgCross,
  };
}

/** 방향별 방패 약점 가격 3곳 (평단 −3/−6/−9% 또는 +3/+6/+9%, 가까운 순) */
export function weakLevels(avg, dir) {
  if (!(avg > 0) || !dir) return [];
  return WEAK_STEPS.map(s => +(avg * (1 + dir * s)).toFixed(2));
}

/** 연습탄 3발 계획 · 지정가 방향 경로가 방패 약점을 지나는지 자동 추천 */
export function planShots({ avg, cur, limit }) {
  const a = Number(avg), c = Number(cur), l = Number(limit);
  if (!(a > 0)) return { ok: false, reason: 'no-avg', shots: [], weak: [], hits: [], recommend: false, text: '모의 매수로 평단이 생기면 연습탄을 조준할 수 있어요.' };
  if (!(l > 0)) return { ok: false, reason: 'limit', shots: [], weak: [], hits: [], recommend: false, text: '지정가를 0보다 크게 정해 주세요.' };
  const dir = l < a ? -1 : l > a ? 1 : 0;
  const weak = weakLevels(a, dir);
  const hits = dir === 0 ? [] : weak.filter(v => (dir < 0 ? (l <= v && v < a) : (l >= v && v > a)));
  const shots = [
    { n: 1, qty: SHOT_QTY, target: +a.toFixed(2), kind: '평단' },
    { n: 2, qty: SHOT_QTY, target: +a.toFixed(2), kind: '평단' },
    { n: 3, qty: SHOT_QTY, target: +l.toFixed(2), kind: dir < 0 ? '지정가 ↓' : dir > 0 ? '지정가 ↑' : '지정가 = 평단' },
  ];
  const recommend = hits.length > 0;
  const wtext = hits.length ? '방패 약점 ' + hits.length + '곳(' + hits.map(v => '$' + v.toFixed(2)).join(' · ') + ')을 지나요' : (dir === 0 ? '지정가가 평단과 같아 약점 경로가 없어요' : '지정가가 방패 약점(' + weak.map(v => '$' + v.toFixed(2)).join(' · ') + ')에 닿지 않아요');
  const text = recommend
    ? '추천! 셋째 탄 지정가 $' + l.toFixed(2) + ' → 경로가 ' + wtext + '. 수량 ' + SHOT_QTY + '주 고정 연습탄 3발.'
    : '아쉬워요 · ' + wtext + '. 약점 안쪽까지 지정가를 넓혀 보세요. 수량 ' + SHOT_QTY + '주 고정 연습탄.';
  return { ok: true, shots, dir, weak, hits, recommend, text, cur: +c.toFixed(2), avg: +a.toFixed(2), limit: +l.toFixed(2) };
}
/** 평단 대비 지정가 프리셋(±3/6/9%) */
export function presetLimit(avg, pct) { return +(Number(avg) * (1 + Number(pct) / 100)).toFixed(2); }
