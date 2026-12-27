// 이벤트 선물 · 놀이 시간 선물 · 미션 모두 완료 · 지난 레벨 선물 (순수 함수). 화면은 src/merge/gifts.js
// 골드는 '골드 단위'의 배수로 적는다(단위는 단계가 오를수록 커진다). 날짜는 한국 시각 기준.
const KST = 324e5, DAY = 864e5;
export const dayNo = ms => Math.floor((ms + KST) / DAY), dayStr = n => new Date(n * DAY).toISOString().slice(0, 10);
/** 해마다 같은 날의 큰 선물. 음력 명절은 방장이 선물 우편으로 보낸다 */
export const HOLI = { '01-01': ['새해 복 선물', 3000, 1500], '05-05': ['어린이날 선물', 2000, 1000], '10-09': ['한글날 선물', 2000, 1000], '12-25': ['성탄절 선물', 3000, 1500] };
const mix = n => { let a = (n + 0x6D2B79F5) >>> 0; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; };
/** 그날의 이벤트. 토·일은 늘, 평일은 한 주에 하루 깜짝 선물. 없으면 null */
export function eventOf(n) {
  const h = HOLI[dayStr(n).slice(5)], wd = (n + 4) % 7; if (h) return { n: h[0], sugar: h[1], gold: h[2] };   // 0 = 일요일
  if (wd === 6) return { n: '토요일 선물', sugar: 1000, gold: 500 }; if (wd === 0) return { n: '일요일 선물', sugar: 2000, gold: 1000 };
  const wk = Math.floor((n + 3) / 7); return 1 + Math.floor(mix(wk) * 5) === wd ? { n: '깜짝 선물', sugar: mix(wk + 7777) < .5 ? 1000 : 2000, gold: 700 } : null;
}
/** 다음 이벤트: 요일이 정해진 것만 미리 알려 준다(깜짝 선물은 비밀) */
export function nextEvent(n) { for (let i = 1; i < 8; i++) { const e = eventOf(n + i); if (e && e.n !== '깜짝 선물') return { in: i, ...e }; } return null; }
/** 오늘 화면을 켜 둔 시간(분)마다 받는 선물 */
export const PLAY = [[5, 200, 100], [15, 400, 200], [30, 700, 300], [60, 1200, 500]], MISSALL = { sugar: 1000, gold: 500 }, BACK = 900;
const int = (v, a, b) => Math.min(b, Math.max(a, Math.floor(Number.isFinite(+v) ? +v : a)));
export const fresh = () => ({ d: 0, ev: 0, s: 0, p: 0, m: 0, pop: 0, back: 0 });
/** 저장 고치기. 처음 생긴 칸이면 이미 오른 레벨 몫(back)을 한 번만 넣어 준다 */
export function fix(o, lvPicked = 0) { if (!o || typeof o !== 'object') return { ...fresh(), back: int(lvPicked, 0, 49) }; const f = fresh(); for (const k in f) f[k] = int(o[k], 0, k === 'd' || k === 'pop' ? 1e6 : k === 's' ? 86400 : k === 'back' ? 49 : 15); return f; }
export function roll(g, now) { const d = dayNo(now); if (g.d !== d) { g.d = d; g.ev = g.s = g.p = g.m = 0; } return g; }
/** 받을 수 있는 것들. mis = [받은 미션, 전체] */
export function ready(g, now, mis) {
  roll(g, now); const L = [], e = eventOf(g.d); if (e && !g.ev) L.push({ k: 'ev', n: e.n, sugar: e.sugar, gold: e.gold }); if (g.back) L.push({ k: 'back', n: '지난 레벨 선물', sugar: g.back * BACK, gold: 0 });
  PLAY.forEach((q, i) => { if (g.s >= q[0] * 60 && !(g.p >> i & 1)) L.push({ k: 'p' + i, n: q[0] + '분 놀이 선물', sugar: q[1], gold: q[2] }); }); if (!g.m && mis && mis[1] > 0 && mis[0] >= mis[1]) L.push({ k: 'm', n: '미션 모두 완료', ...MISSALL }); return L;
}
/** 하나 또는 모두('all') 받기. 받은 만큼 돌려주고 두 번은 못 받는다 */
export function claim(g, now, mis, k = 'all') { const L = ready(g, now, mis).filter(q => k === 'all' || q.k === k); for (const q of L) { if (q.k === 'ev') g.ev = 1; else if (q.k === 'back') g.back = 0; else if (q.k === 'm') g.m = 1; else g.p |= 1 << +q.k[1]; } return L.length ? { n: L.length, list: L, sugar: L.reduce((a, q) => a + q.sugar, 0), gold: L.reduce((a, q) => a + q.gold, 0) } : null; }
