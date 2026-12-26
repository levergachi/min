// 번개(하루 출격 힘)와 부활 값. 순수 규칙만 둔다. 저장은 rush.en = { d, n, r, p } (날짜, 남은 번개, 오늘 채운 횟수, 번개 물약)
// 생각: 하루에 할 만큼만 하고 내일 또 온다. 처음 깨는 단계는 돌려주니 초보는 거의 막히지 않고, 남긴 번개의 일부는 내일로 넘어간다.
const int = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
/** 이 단계부터 중수: ×3 빠르기가 열리고, 부활에 값이 들고, 번개를 돌려받지 않는다 */
export const PRO = 15;
export const MAX = 60, CAP = 150, COST = { stage: 3, dun: 2, raid: 2 }, CARRY = .2, FILL = 30, PRICE = [100, 200, 300], POT = 20, LVUP = 10, LOSE_BACK = 2;
export const fresh = () => ({ d: '', n: MAX, r: 0, p: 1 });
export const fix = o => ({ d: String(o?.d || '').slice(0, 12), n: int(o?.n ?? MAX, 0, CAP), r: int(o?.r, 0, PRICE.length), p: int(o?.p ?? 1, 0, 999) });
/** 날이 바뀌면 가득. 어제 남긴 것의 20%를 덤으로 얹고, 물약으로 넘치게 채워 둔 것은 줄이지 않는다 */
export function day(en, d) { if (en.d === d) return false; if (en.d) en.n = Math.min(CAP, Math.max(en.n, MAX + Math.floor(Math.min(en.n, MAX) * CARRY))); en.d = d; en.r = 0; return true; }
export const can = (en, k) => en.n >= COST[k];
export function spend(en, k) { if (!can(en, k)) return false; en.n -= COST[k]; return true; }
export const add = (en, n) => { const b = en.n; en.n = Math.max(b, Math.min(CAP, b + n)); return en.n - b; };
/** 돌려받는 번개: 초보가 처음 깬 단계는 전부, 지면 일부, 시작하자마자 나오면 전부 */
export const back = (k, o) => o.quit ? COST[k] : k === 'stage' && o.win && o.first && o.stage < PRO ? COST[k] : k === 'stage' && !o.win ? LOSE_BACK : 0;
/** 다음에 채울 때 드는 각설탕. 오늘 다 채웠으면 0 */
export const price = en => PRICE[en.r] || 0;
/** 채우고 쓴 각설탕을 돌려준다. 못 채우면 -1 */
export function fill(en, sugar) { const c = price(en); if (!c || sugar < c || en.n >= CAP) return -1; en.r++; add(en, FILL); return c; }
export function drink(en) { if (en.p < 1 || en.n >= CAP) return false; en.p--; add(en, POT); return true; }
// ── 부활. 한 판에 세 번까지. 초보는 처음 한 번이 공짜다
export const REV_MAX = 3;
/** { free } 또는 { cube, gold }. 더 못 하면 null. unit = 그 단계의 골드 단위 */
export const revive = (stage, n, unit) => n >= REV_MAX ? null : stage < PRO && !n ? { free: 1 } : { cube: stage < PRO ? n : n + 1, gold: Math.round(unit * 60 * 2 ** (stage < PRO ? n - 1 : n)) };
