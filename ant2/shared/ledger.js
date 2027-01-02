// 각설탕 내역: 언제, 무엇 때문에, 몇 개가 늘고 줄었는지. 이 기기에만 남는다(서버로 보내지 않는다).
// 순수 함수만 둔다. 한 줄 = [시각, 바뀐 수, 남은 수, 까닭]
export const MAX = 120, JOIN = 5 * 60e3;
/** 누른 단추 → 까닭. 쓰는 일은 모두 단추를 눌러야만 일어난다 */
const ACT = { pull0: '무료 뽑기', pull0a: '무료 뽑기', pull1: '뽑기', pull10: '뽑기', chain: '연속 뽑기', enfill: '번개 채우기', stbuy: '꾸미기', jobout: '직업 바꾸기', forkre: '갈림길 다시 고르기', lcR: '레벨 카드 다시 섞기', miss: '미션', missall: '미션·업적', ach: '업적', tback: '원정', tbackall: '원정', swpgo: '재탕', dsweep: '던전 재탕', sweepall: '던전 재탕' };
export const whyOf = a => ACT[a] || (/^pull|^chain/.test(a) ? '뽑기' : '');
export const fix = L => (Array.isArray(L) ? L : []).filter(q => Array.isArray(q) && q.length === 4 && q.slice(0, 3).every(Number.isFinite) && typeof q[3] === 'string').slice(0, MAX);
/** 새것이 앞. 5분 안의 같은 까닭·같은 방향은 한 줄로 합친다 */
export function add(L, now, d, left, why) {
  if (!d) return L; const a = L[0]; if (a && a[3] === why && now - a[0] < JOIN && Math.sign(a[1]) === Math.sign(d)) return [[now, a[1] + d, left, why], ...L.slice(1)];
  return [[now, d, left, String(why).slice(0, 20)], ...L].slice(0, MAX);
}
/** 까닭별 합계(많이 바뀐 것부터) */
export function sum(L, from = 0) { const m = {}; let up = 0, dn = 0; for (const [t, d, , w] of L) { if (t < from) continue; m[w] = (m[w] || 0) + d; d > 0 ? up += d : dn -= d; } return { up, dn, by: Object.entries(m).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])) }; }
