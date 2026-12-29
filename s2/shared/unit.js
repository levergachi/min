// 큰 수를 짧게 쓰기. 네 자리마다 이름이 바뀐다(만 10⁴ … 무량대수 10⁶⁸). 그보다 크면 10의 거듭제곱으로 쓴다
export const UNITS = ['', '만', '억', '조', '경', '해', '자', '양', '구', '간', '정', '재', '극', '항하사', '아승기', '나유타', '불가사의', '무량대수'];
export const NUM_MAX = 9.999e71;   // 9,999무량대수. 골드·저장 값은 여기서 멈춘다
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', P = UNITS.map((_, i) => Number('1e' + i * 4));
const cut = (n, i, d) => { const k = 10 ** d; return Math.floor(n / P[i] * k * (1 + 2e-15)) / k; };
const over = n => { let e = Math.floor(Math.log10(n)), m = Math.floor(n / 10 ** e * 10 * (1 + 1e-14)) / 10; if (m >= 10) { m /= 10; e++; } return m + '×10' + [...String(e)].map(c => SUP[c]).join(''); };
const idx = n => { let i = UNITS.length - 1; while (i > 0 && n < P[i]) i--; return i; };
/** short(12345678) → '1,234.5만'. 내림으로 써서 가진 것보다 많아 보이지 않는다 */
export function short(n) { n = Number(n); if (!Number.isFinite(n)) return n > 0 ? '∞' : '0'; if (n < 0) return '-' + short(-n); if (n < 1e4) return Math.floor(n).toLocaleString('ko-KR'); if (n >= 1e72) return over(n); const i = idx(n); return cut(n, i, 1).toLocaleString('ko-KR') + UNITS[i]; }
/** 싸울 때 튀어나오는 피해 숫자: 자리를 더 줄인다. 1.2만 · 34만 · 5.6경 */
export function tiny(n) { n = Number(n); if (!Number.isFinite(n)) return '∞'; if (n < 0) return '-' + tiny(-n); if (Math.round(n) < 1e4) return String(Math.round(n)); if (n >= 1e72) return over(n); let i = idx(n), v = n / P[i]; if (i < 1) { i = 1; v = n / P[1]; } if (Math.round(v) >= 1e4 && i < UNITS.length - 1) { i++; v = n / P[i]; } return (v < 9.95 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v))) + UNITS[i]; }
/** 개수: 1억 미만은 그대로 쉼표로, 그 위는 짧게 */
export const count = n => { n = Math.round(Number(n) || 0); return Math.abs(n) < 1e8 ? n.toLocaleString('ko-KR') : short(n); };
/** 단위표: [이름, 0의 개수] */
export const table = () => UNITS.slice(1).map((u, i) => [u, (i + 1) * 4]);
