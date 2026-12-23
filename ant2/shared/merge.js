// 합친 판(내 굴 + 무쌍 러시) 규칙: 골드 하나, 레벨 하나, 저장 옮기기. 순수 함수만.
// 골드 기준은 러시 식이다: 스테이지가 오를 때마다 값어치가 1.13배(러시 GBof 와 같은 배율).
import * as D from './den.js?v=n2';

export const KINDS = D.KINDS;
export const GROW = 1.12, BASE = { atk: 40, wall: 40, earn: 60 };
export const PER_MIN = 30;                    // 스테이지 1, 창고 1단계일 때 1분에 쌓이는 골드(러시 한 판은 약 1,000)
export const REST_RATE = 0.3, REST_CAP_H = 8, REST_MIN_SEC = 300, SUGAR_MIN = 12;
export const CARRY = 20000;                   // 예전 굴 골드를 그대로 가져오는 한도. 넘는 몫은 각설탕으로
export const LOGIN = [200, 100, 150, 200, 250, 300, 700];
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
export const stageX = s => 1.13 ** (Math.max(1, s) - 1);

// ── 굴: 시간으로 쌓인다. 창고 단계와 최고 파도는 배율, 러시 최고 스테이지는 단위
export const perMin = (den, stage) => PER_MIN * stageX(stage) * D.earnOf(den.up.earn) * (1 + 0.1 * Math.sqrt(Math.max(0, den.best - 1)));
/** 예전 단계(den.b0)는 그대로 두고, 값은 합친 뒤 올린 만큼만 비싸진다 */
export const costOf = (den, k) => Math.round(BASE[k] * GROW ** Math.max(0, den.up[k] - (den.b0?.[k] ?? 1)));
export function up(acc, k, fromPot = false) {
  const d = acc.den, c = costOf(d, k); if (acc.gold < c || (fromPot && d.pot < c)) return 0;
  acc.gold -= c; acc.ledger.burned += c; acc.ledger.byReason.den = (acc.ledger.byReason.den || 0) - c;
  d.pot = Math.max(0, d.pot - c); d.up[k]++; return c;
}
/** 자동 키우기는 굴이 번 골드(pot)만 쓴다. 러시에서 번 골드는 건드리지 않는다 */
export const autoPick = den => (den.hold > 0 ? ['atk', 'wall'] : KINDS).map(k => [k, costOf(den, k)]).sort((a, b) => a[1] - b[1])[0][0];
/** 지난번부터 쌓인 골드를 거둔다. 5분 넘게 비웠으면 0(쉬는 보상이 따로 준다) */
export function collect(acc, stage, now) {
  const d = acc.den; if (!d.last || now < d.last) { d.last = now; return 0; }
  const sec = (now - d.last) / 1000; if (sec >= REST_MIN_SEC) return 0;
  const g = perMin(d, stage) * sec / 60 + (d.frac || 0), n = Math.floor(g); d.frac = g - n; d.last = now;
  if (n) { D.gain(acc, n, 'den'); d.pot += n; } return n;
}
export function rest(den, stage, now) {
  const sec = Math.floor((now - (den.last || now)) / 1000); if (sec < REST_MIN_SEC) return null;
  const used = Math.min(sec, REST_CAP_H * 3600); return { sec, used, gold: Math.floor(perMin(den, stage) * used / 60 * REST_RATE), sugar: Math.floor(used / 60 / SUGAR_MIN) };
}
export function takeRest(acc, rush, now) { const r = rest(acc.den, rush.stage, now); if (!r) return null; D.gain(acc, r.gold, 'rest'); acc.den.pot += r.gold; rush.sugar += r.sugar; acc.den.last = now; acc.den.frac = 0; return r; }
/** 파도 결과: 골드는 시간으로만 주므로 여기서는 파도 번호만 움직인다 */
export function settle(acc, r) {
  const d = acc.den;
  if (r.win) { d.wins++; d.wave = r.wave + 1; if (d.hold > 0) d.hold--; d.best = Math.max(d.best, d.wave); }
  else { d.wave = Math.max(1, r.wave - D.BACK); d.hold = r.wave - d.wave; }
  return { boss: r.win && D.isBoss(r.wave) };
}
/** 굴 단계가 러시에 주는 힘: 한 단계 0.5%, 최대 50% */
export const helps = den => { const f = k => Math.min(0.5, den.up[k] * 0.005); return { atk: f('atk'), hp: f('wall'), gold: f('earn') }; };

// ── 하루 보상: 출석 하나, 손님 하나
export const attendGold = (den, stage, n) => Math.floor(perMin(den, stage) * (n === 7 ? 60 : 10 + n * 4));
export function attend(acc, rush, dayKey) { const a = acc.den.att; if (a.d === dayKey) return null; const n = a.n % 7 + 1, gold = attendGold(acc.den, rush.stage, n), sugar = LOGIN[n - 1]; a.d = dayKey; a.n = n; D.gain(acc, gold, 'attend'); rush.sugar += sugar; return { day: n, gold, sugar }; }
export const GUEST_SUGAR = 30, guestGold = (den, stage) => Math.floor(perMin(den, stage) * 15);
export function claimGuest(acc, rush, sym, dayKey) { const g = D.guestDay(acc.den, dayKey); if (g.done.includes(sym) || g.done.length >= D.GUEST_MAX) return 0; g.done.push(sym); const n = D.gain(acc, guestGold(acc.den, rush.stage), 'guest'); rush.sugar += GUEST_SUGAR; return n; }

// ── 러시 저장
export const freshRush = now => ({ v: 3, sugar: 1000, up: {}, stage: 1, sel: 1, gear: [], eq: [0, 0, 0, 0, 0, 0], nid: 1, pets: {}, peq: [], pg: 0, pp: 0, free: { d: '', g: 0, p: 0 }, day: { d: '', n: {}, got: {} }, rec: { kills: 0, combo: 0, runs: 0, best: 0 }, set: { pick: 1, loop: 0, spd: 1, calm: 0 } });
/** 저장값 보정: 모르는 값은 버리지 않고, 깨진 값만 안전하게 */
export function fixRush(o, now = 0) {
  const f = freshRush(now); if (!o || typeof o !== 'object') return f;
  for (const k in f) if (o[k] != null && typeof o[k] === typeof f[k] && Array.isArray(o[k]) === Array.isArray(f[k])) f[k] = typeof f[k] === 'object' && !Array.isArray(f[k]) ? { ...f[k], ...o[k] } : o[k];
  f.v = 3; f.stage = int(f.stage, 1, 9999); f.sel = int(f.sel, 1, f.stage); f.sugar = int(f.sugar, 0, 1e9);
  const seen = new Set(); f.gear = f.gear.filter(x => x && x.id > 0 && !seen.has(x.id) && seen.add(x.id) && x.i >= 0 && x.i < 18 && x.g >= 0 && x.g < 7).map(x => ({ id: int(x.id, 1, 1e9), i: int(x.i, 0, 17), g: int(x.g, 0, 6) }));
  f.nid = Math.max(int(f.nid, 1, 1e9), ...f.gear.map(x => x.id + 1)); f.eq = [0, 1, 2, 3, 4, 5].map(i => f.gear.some(x => x.id === f.eq[i]) ? f.eq[i] : 0);
  for (const k in f.up) f.up[k] = int(f.up[k], 0, 9999); for (const k in f.pets) f.pets[k] = int(f.pets[k], 0, 1e6); f.peq = f.peq.filter(x => f.pets[x] > 0).slice(0, 3);
  for (const k of ['kills', 'combo', 'runs', 'best']) f.rec[k] = int(f.rec[k], 0, 1e15); return f;
}
/** 서버용 짧은 모양: 장비 하나 = 두 글자(종류×7+등급, 36진수). 장착은 순번으로 */
export function packRush(r) { const { gear, eq, nid, ...o } = r; return JSON.stringify({ ...o, g: gear.map(x => (x.i * 7 + x.g).toString(36).padStart(2, '0')).join(''), e: eq.map(id => gear.findIndex(x => x.id === id)) }); }
export function unpackRush(s) { const o = JSON.parse(s), gear = (String(o.g || '').match(/../g) || []).map((c, k) => { const n = parseInt(c, 36); return { id: k + 1, i: n / 7 | 0, g: n % 7 }; }); return fixRush({ ...o, gear, nid: gear.length + 1, eq: (o.e || []).map(k => k >= 0 ? k + 1 : 0) }); }

/** 합친 판에 필요한 칸 채우기(여러 번 불러도 같다) */
export function ensure(acc) {
  const d = D.ensureDen(acc); if (!d.b0) d.b0 = { ...d.up }; d.pot = int(d.pot, 0, 1e15); if (d.pot > acc.gold) d.pot = acc.gold; d.frac = Number(d.frac) || 0; return d;
}
/** 본편 계정 + 러시 시범판 저장 → 합친 판. 받은 원본 객체는 바꾸지 않는다 */
export function migrate(accIn, rushIn, rushV1, now) {
  const acc = structuredClone(accIn), had = !!acc.den, old = Math.max(0, Math.floor(acc.gold || 0)); ensure(acc);
  const rush = fixRush(rushIn, now), rg = rushIn && Number.isFinite(+rushIn.gold) ? Math.max(0, Math.floor(+rushIn.gold)) : 0;
  const keep = Math.min(old, CARRY), extra = Math.min(3000, Math.floor((old - keep) / 500)), thanks = had ? Math.min(1000, acc.den.best * 10) : 0;
  acc.gold = keep + rg; rush.sugar += extra + thanks; rush.rec.best = Math.max(rush.rec.best, int(rushV1?.best, 0, 1e15));
  if (rushIn?.set) rush.set = { ...rush.set, ...rushIn.set };
  if (!acc.nick && typeof rushIn?.name === 'string') acc.nick = rushIn.name.trim().slice(0, 12);
  acc.merged = { at: now, gold: old, rushGold: rg, extra, thanks }; acc.den.last = 0; acc.den.pot = 0;
  return { acc, rush, note: { gold: acc.gold, old, extra, thanks, rush: !!rushIn } };
}
