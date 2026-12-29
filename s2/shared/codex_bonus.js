// shared/codex_bonus.js — 도감 영구 보유 효과 + 칭호 (확정 5 2단계 ③ · 3단계 최종 완결, 순수)
// 첫 획득 1종당 전체 공격력 +0.05% (5bp) · 200종 완성 시 +10.0% 상한 · 10/30/50/100/150/200 칭호.
// 빈 도감(0종)이면 10000bp = +0% → 기존 전투·경제 테스트 값 불변.
export const BONUS_BP_PER = 5;           // 0.05% = 5bp
export const BONUS_CAP_COUNT = 200;      // 200종 완성 시 상한
export const BONUS_MAX_BP = 11000;       // +10.0%
export const TITLE_TIERS = Object.freeze([
  { n: 10, name: '도감 신입 수집가' },
  { n: 30, name: '도감 견습 큐레이터' },
  { n: 50, name: '도감 수집가' },
  { n: 100, name: '도감 반백 컬렉터' },
  { n: 150, name: '도감 명예 큐레이터' },
  { n: 200, name: '도감 완성 · 200종 도감왕' },
]);

/** 보유 종 수를 0~200 정수로 자른다 */
export const clampCount = count => Math.max(0, Math.min(BONUS_CAP_COUNT, Math.floor(Number(count) || 0)));
/** 전투력 배율(bp): 10000 = +0% · 200종 11000 = +10% */
export function bonusBp(count) { return 10000 + clampCount(count) * BONUS_BP_PER; }
/** 표시용 %p (0 ~ 10.0) */
export function bonusPct(count) { return (bonusBp(count) - 10000) / 100; }
/** 가장 높게 달성한 칭호(없으면 '') */
export function titleOf(count) {
  let t = '';
  const c = clampCount(count);
  for (const x of TITLE_TIERS) if (c >= x.n) t = x.name;
  return t;
}
/** 다음 칭호까지 { n, name, left } — 완주면 null */
export function nextTier(count) {
  const c = clampCount(count);
  for (const x of TITLE_TIERS) if (c < x.n) return { n: x.n, name: x.name, left: x.n - c };
  return null;
}
/** 도감 상단 배지 한 묶음 */
export function badge(count) {
  const c = clampCount(count);
  return { count: c, bp: bonusBp(c), pct: bonusPct(c), title: titleOf(c), next: nextTier(c), maxed: c >= BONUS_CAP_COUNT };
}
/** 보너스 한 줄 문구 (도감·프로필 공용) */
export function badgeLine(count) {
  const b = badge(count);
  const next = b.next ? ' · 다음 칭호 ' + b.next.name + '까지 ' + b.next.left + '종' : ' · 최대 달성';
  return '도감 영구 보너스 +' + b.pct.toFixed(2) + '% · ' + b.count + '/' + BONUS_CAP_COUNT + '종 × +0.05% (상한 +10.0%) · 칭호 ' + (b.title || '없음') + next;
}
