// 누르고 있으면 이어서: 0.35초 뒤부터 되풀이하고 점점 빨라진다. 손을 떼거나, 더 할 수 없거나, 화면을 벗어나면 바로 멈춘다.
// 단추가 다시 그려져도 끊기지 않게 손 떼기는 창 전체에서 듣는다.
let cur = null, last = 0;
/** n 번 한 뒤 다음까지 쉬는 시간(ms)과 한 번에 할 양 */
export const paceOf = n => ({ ms: Math.max(36, Math.round(190 * .86 ** n)), k: n > 70 ? 12 : n > 45 ? 5 : n > 28 ? 2 : 1 });
export function holdStop() { const c = cur; if (!c) return; cur = null; clearTimeout(c.t); if (c.n) { last = performance.now(); c.done && c.done(c.n); } }
/** step() 은 한 번 하고 되면 true. done(몇 번) 은 끝날 때 한 번 */
export function holdStart(step, done, wait = 350) {
  holdStop(); const c = cur = { n: 0, t: 0, done }; let i = 0;
  const run = () => { if (cur !== c) return; const p = paceOf(i++); for (let j = 0; j < p.k; j++) { if (!step()) { holdStop(); return; } c.n++; if (cur !== c) return; } c.t = setTimeout(run, p.ms); };
  c.t = setTimeout(run, wait);
}
/** 방금 길게 눌러 이어서 했나(뒤따라 오는 click 을 한 번 무시할 때) */
export const heldJust = () => !!(cur && cur.n) || performance.now() - last < 260;
if (typeof addEventListener === 'function') { for (const n of ['pointerup', 'pointercancel']) addEventListener(n, holdStop, true); addEventListener('blur', e => { if (e.target === window) holdStop(); });   // 단추가 다시 그려질 때 나는 blur 는 흘려보낸다
  document.addEventListener('visibilitychange', () => { if (document.hidden) holdStop(); }); }
