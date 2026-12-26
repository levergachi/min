// 번개(하루 출격 힘)와 부활 값. 순수 규칙만 둔다. 저장은 rush.en = { d, n, r, p } (날짜, 남은 번개, 오늘 채운 횟수, 번개 물약)
// 생각: 하루 30개를 다 쓰면 넉넉히 한 시간. 레벨·퀘스트·미션·쉬는 상자에서 조금씩 더 나오고, 30을 넘겨 60까지 모을 수 있다.
const int = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
/** 이 단계부터 중수: 부활에 값이 든다 */
export const PRO = 15;
/** 고를 수 있는 빠르기. 2배부터는 방장이 풀어 줄 때만 나온다(cfg.fast = 2 또는 3) */
export const SPEEDS = [1, 1.25, 1.5], FAST = [2, 3], ALLSPD = [...SPEEDS, ...FAST]; let top = 1.5;
export const setTop = v => (top = FAST.includes(+v) ? +v : 1.5), speeds = () => ALLSPD.filter(v => v <= top), capSpeed = v => Math.min(top, ALLSPD.includes(+v) ? +v : 1), nextSpeed = v => { const L = speeds(); return L[(L.indexOf(capSpeed(v)) + 1) % L.length]; };
export const MAX = 30, CAP = 60, COST = { stage: 3, dun: 2, raid: 2 }, CARRY = .2, FILL = 15, PRICE = [100, 200, 300], POT = 10, QUEST = 2, MISS = 1, LOSE_BACK = 2, FREE_TO = 5, LVUP = 2;
export const fresh = () => ({ d: '', n: MAX, r: 0, p: 1 });
export const fix = o => ({ d: String(o?.d || '').slice(0, 12), n: int(o?.n ?? MAX, 0, CAP), r: int(o?.r, 0, PRICE.length), p: int(o?.p ?? 1, 0, 999) });
/** 날이 바뀌면 가득. 어제 남긴 것의 20%를 덤으로 얹고, 넘치게 모아 둔 것은 줄이지 않는다 */
export function day(en, d) { if (en.d === d) return false; if (en.d) en.n = Math.min(CAP, Math.max(en.n, MAX + Math.floor(Math.min(en.n, MAX) * CARRY))); en.d = d; en.r = 0; return true; }
export const can = (en, k) => en.n >= COST[k];
/** 첫걸음(FREE_TO 단계 전)은 모자라도 막지 않는다. 길잡이가 번개 때문에 멈추면 안 된다 */
export function spend(en, k, stage = 99) { if (!can(en, k)) { if (stage >= FREE_TO) return false; en.n = 0; return true; } en.n -= COST[k]; return true; }
export const add = (en, n) => { const b = en.n; en.n = Math.max(b, Math.min(CAP, b + n)); return en.n - b; };
/** 돌려받는 번개: 지면 일부, 시작하자마자 나오면 전부 */
export const back = (k, o) => o.quit ? COST[k] : k === 'stage' && !o.win ? LOSE_BACK : 0;
/** 다음에 채울 때 드는 각설탕. 오늘 다 채웠으면 0 */
export const price = en => PRICE[en.r] || 0;
/** 채우고 쓴 각설탕을 돌려준다. 못 채우면 -1 */
export function fill(en, sugar) { const c = price(en); if (!c || sugar < c || en.n >= CAP) return -1; en.r++; add(en, FILL); return c; }
export function drink(en) { if (en.p < 1 || en.n >= CAP) return false; en.p--; add(en, POT); return true; }
// ── 부활. 한 판에 세 번까지. 5단계까지는 처음 한 번이 공짜, 그 뒤로는 부활 부적·큐브·골드 가운데 하나를 쓴다
export const REV_MAX = 3, REV_FREE = 5;   // 무료 부활은 5단계까지만
/** { free } 또는 { charm, cube, gold } 가운데 하나를 고른다. 더 못 하면 null. unit = 그 단계의 골드 단위 */
export const revive = (stage, n, unit) => n >= REV_MAX ? null : stage <= REV_FREE && !n ? { free: 1 } : { charm: 1, cube: n + 1, gold: Math.round(unit * 300 * 2 ** n) };
