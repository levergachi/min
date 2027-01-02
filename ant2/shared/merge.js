// 합친 판(내 굴 + 무쌍 러시) 규칙: 골드 하나, 레벨 하나, 저장 옮기기. 순수 함수만.
// 골드 기준은 러시 한 판이다: 굴 수입은 그 단계에서 러시 몇 판어치인지로 정한다(runGold, REST_RUNS).
import * as D from './den.js?v=n2';
import { fixStars } from './trial.js?v=m2-30';
import { fixTree, medals } from './sky.js?v=m2-30';
import { W, price, capDen, depth } from './curve.js?v=m2-30';
import { NUM_MAX } from './unit.js?v=m2-30';
import * as X from './rpg.js?v=m2-30';
import * as EN from './stam.js?v=m2-30';
import * as GW from './grow.js?v=m2-30';
import * as GF from './gift.js?v=m2-30';
import { fixSty, freshSty } from '../src/merge/style.js?v=m2-30';
import { ORDER } from '../src/merge/roster.js?v=m2-30';

export const KINDS = D.KINDS;
export const GROW = 1.12, BASE = { atk: 40, wall: 40, earn: 60 };
export const REST_RATE = 0.5, REST_CAP_H = 8, REST_MIN_SEC = 300, SUGAR_MIN = 12;
export const CARRY = 20000;                   // 예전 굴 골드를 그대로 가져오는 한도. 넘는 몫은 각설탕으로
export const LOGIN = [300, 200, 250, 300, 400, 500, 1200];
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
/* 러시 한 판에 보통 버는 골드(모의 진행 900여 판의 가운데 값). 굴 수입은 이 값의 몇 판어치인지로 정한다 */
const RUN = [[1, 260], [3, 470], [6, 2100], [10, 7500], [16, 30000], [25, 120000]], AFTER = [[25, 1], [40, 1.36], [61, 1.93], [80, 2.1], [500, 2.2]], unit = s => 1.13 ** (W(s) - 1);
const pick = (T, s) => { let i = T.findIndex(q => q[0] >= s); if (i < 0) return T[T.length - 1][1]; if (!i) return T[0][1]; const a = T[i - 1], b = T[i]; return a[1] * (b[1] / a[1]) ** ((s - a[0]) / (b[0] - a[0])); };
/** 25단계까지는 잰 값, 그 뒤로는 골드 단위(1.13^W)를 따라간다 */
const UPN = s => GW.goldUp(s) / (1 + .2 * Math.min(1, Math.max(0, (s - 10) / 50)));   // 잰 값은 예전 골드 단위라 새 단위로 옮긴다
export const runGold = s => { s = Math.max(1, s); return UPN(s) * (s <= 25 ? pick(RUN, s) : 120000 * unit(s) / unit(25) * pick(AFTER, s)); };
/* 하루를 꽉 채워 쉬면 처음엔 약 12판, 10단계부터는 약 8판 반어치. 금고와 최고 파도가 그 단계의 보통값일 때 기준이다 */
export const REST_RUNS = s => Math.max(8.5, 13 - 0.8 * Math.max(1, s)), usual = s => (1 + 0.06 * s) * (1 + 0.1 * Math.sqrt(5 * s));
export const stageX = t => stage0(depth(Math.min(STAGE_MAX, t))), stage0 = s => runGold(s) * REST_RUNS(s) / 288 / usual(Math.max(1, s));

// ── 굴: 시간으로 쌓인다. 창고 단계와 최고 파도는 배율, 러시 최고 스테이지는 단위
let DENX = 1; export const setDenX = v => { DENX = Number(v) > 0 ? Number(v) : 1; };   // 방장 조절값(굴 골드)
export const perMin = (den, stage) => DENX * stageX(stage) * D.earnOf(den.up.earn) * (1 + 0.1 * Math.sqrt(Math.max(0, den.best - 1)));
/** 예전 단계(den.b0)는 그대로 두고, 값은 합친 뒤 올린 만큼만 비싸진다 */
export const costOf = (den, k) => Math.round(BASE[k] * price(GROW, Math.max(0, den.up[k] - (den.b0?.[k] ?? 1))));
/** 망루·성벽·금고 한도: 스테이지를 올릴수록 열린다 */
export const denFull = (den, k, stage) => den.up[k] >= capDen(stage);
export function up(acc, k, fromPot = false, stage = 1e9) {
  const d = acc.den, c = costOf(d, k); if (denFull(d, k, stage) || acc.gold < c || (fromPot && d.pot < c)) return 0;
  acc.gold -= c; acc.ledger.burned += c; acc.ledger.byReason.den = (acc.ledger.byReason.den || 0) - c;
  d.pot = Math.max(0, d.pot - c); d.up[k]++; return c;
}
/** 파도에서 밀리면 망루·성벽 먼저, 아니면 가장 싼 방 */
export const autoPick = den => (den.hold > 0 ? ['atk', 'wall'] : KINDS).map(k => [k, costOf(den, k)]).sort((a, b) => a[1] - b[1])[0][0];
/** 자동 키우기: 방 여덟 개 가운데 가장 싼 것부터. 한 번에 가진 골드의 10%(굴이 번 골드는 전부)까지만 써서 러시 강화할 돈을 남긴다 */
export const AUTO_CUT = 0.1;
export function autoUp(acc, stage) {
  const d = acc.den, L = (d.hold > 0 ? ['atk', 'wall'] : KINDS).filter(k => !denFull(d, k, stage)).map(k => [k, costOf(d, k)]); if (!(d.hold > 0)) for (const k of X.RX) { const l = d.rx[k] || 0; if (stage >= X.ROOMS[k].from && l < X.roomCap(stage)) L.push([k, X.roomCost(k, l)]); }
  if (!L.length) return ''; const [k, c] = L.sort((a, b) => a[1] - b[1])[0]; if (c > Math.max(d.pot || 0, acc.gold * AUTO_CUT)) return ''; return (KINDS.includes(k) ? up(acc, k, false, stage) : roomUp(acc, k, stage)) ? k : '';
}
/** 지난번부터 쌓인 골드를 거둔다. 5분 넘게 비웠으면 0(쉬는 보상이 따로 준다) */
export function collect(acc, stage, now) {
  const d = acc.den; if (!d.last || now < d.last) { d.last = now; return 0; }
  const sec = (now - d.last) / 1000; if (sec >= REST_MIN_SEC) return 0;
  const g = perMin(d, stage) * sec / 60 + (d.frac || 0), n = Math.floor(g); d.frac = g - n; d.last = now; d.sfrac = (d.sfrac || 0) + sec / 3600 * X.sugarPerH(d.rx.mine);
  if (n) { D.gain(acc, n, 'den'); d.pot += n; } return n;
}
const capH = den => X.restCap(den.rx?.farm);
export function rest(den, stage, now) {
  const sec = Math.floor((now - (den.last || now)) / 1000); if (sec < REST_MIN_SEC) return null;
  const used = Math.min(sec, capH(den) * 3600); return { sec, used, cap: capH(den), gold: Math.floor(perMin(den, stage) * used / 60 * REST_RATE), sugar: Math.floor(used / 60 / SUGAR_MIN + used / 3600 * X.sugarPerH(den.rx?.mine)) };
}
export function takeRest(acc, rush, now) { const r = rest(acc.den, rush.stage, now); if (!r) return null; D.gain(acc, r.gold, 'rest'); acc.den.pot += r.gold; rush.sugar += r.sugar; acc.den.last = now; acc.den.frac = 0; return r; }
/** 파도 결과: 골드는 시간으로만 주므로 여기서는 파도 번호만 움직인다 */
export function settle(acc, r) {
  const d = acc.den;
  if (r.win) { d.wins++; d.wave = r.wave + 1; if (d.hold > 0) d.hold--; d.best = Math.max(d.best, d.wave); }
  else { d.wave = Math.max(1, r.wave - D.BACK); d.hold = r.wave - d.wave; }
  return { boss: r.win && D.isBoss(r.wave) };
}
/** 설탕 광산이 캔 각설탕(소수점은 남겨 둔다) */
export function takeSugar(den, rush) { const n = Math.floor(den.sfrac || 0); if (n) { den.sfrac -= n; rush.sugar += n; } return n; }
/** 새 방 짓기·키우기 */
export function roomUp(acc, k, stage) { const d = acc.den, l = d.rx[k] || 0, c = X.roomCost(k, l); if (!X.RX.includes(k) || stage < X.ROOMS[k].from || l >= X.roomCap(stage) || acc.gold < c) return 0; acc.gold -= c; acc.ledger.burned += c; acc.ledger.byReason.den = (acc.ledger.byReason.den || 0) - c; d.pot = Math.max(0, d.pot - c); d.rx[k] = l + 1; return c; }
/** 굴 단계가 러시에 주는 힘: 한 단계 0.5%(최대 50%) + 새 방의 힘 */
export const helps = den => { const f = k => Math.min(1.5, den.up[k] * 0.005), r = X.roomHelps(den.rx); return { atk: f('atk') + r.all, hp: f('wall') + r.all, gold: f('earn') + r.all, crit: r.crit, gear: r.gear, pet: r.pet }; };

// ── 하루 보상: 출석 하나, 손님 하나
export const attendGold = (den, stage, n) => Math.floor(perMin(den, stage) * (n === 7 ? 60 : 10 + n * 4));
export function attend(acc, rush, dayKey) { const a = acc.den.att; if (a.d === dayKey) return null; const n = a.n % 7 + 1, gold = attendGold(acc.den, rush.stage, n), sugar = LOGIN[n - 1]; a.d = dayKey; a.n = n; D.gain(acc, gold, 'attend'); rush.sugar += sugar; return { day: n, gold, sugar }; }
// 새 S·A 등급 저점신호가 뜨면 그 종목 개미가 굴로 찾아온다. 하루 3번, 같은 종목은 하루 한 번.
export const VISIT_MAX = 3, top = g => /^[SA]/.test(g || '');
export const visitGift = (grade, den, stage) => { const s = /^S/.test(grade); return { gold: Math.floor(perMin(den, stage) * (s ? 40 : 25)), sugar: s ? 80 : 50, stone: s ? 10 : 5 }; };
/** 지난번에 알던 목록(known)에 없던 S·A 신호. 처음 온 사람에게는 가장 점수 높은 하나만 보여 준다 */
export function newSignals(list, known) { const L = (list || []).filter(s => s && s.t && top(s.g)).sort((a, b) => /^S/.test(b.g) - /^S/.test(a.g) || (+b.s || 0) - (+a.s || 0)); return (Array.isArray(known) ? L.filter(s => !known.includes(s.t)) : L.slice(0, 1)).slice(0, VISIT_MAX).map(s => s.t); }
const visitDay = (den, d) => { if (!den.nv || den.nv.d !== d || !Array.isArray(den.nv.done)) den.nv = { d, done: [] }; return den.nv; };
export const visitLeft = (den, d) => VISIT_MAX - visitDay(den, d).done.length;
export function claimVisit(acc, rush, sym, grade, d) { const v = visitDay(acc.den, d); if (!top(grade) || v.done.includes(sym) || v.done.length >= VISIT_MAX) return null; v.done.push(sym); const r = visitGift(grade, acc.den, rush.stage); r.gold = D.gain(acc, r.gold, 'guest'); rush.sugar += r.sugar; rush.stone = (rush.stone || 0) + r.stone; return r; }
export const GUEST_SUGAR = 30, guestGold = (den, stage) => Math.floor(perMin(den, stage) * 15);
export function claimGuest(acc, rush, sym, dayKey) { const g = D.guestDay(acc.den, dayKey); if (g.done.includes(sym) || g.done.length >= D.GUEST_MAX) return 0; g.done.push(sym); const n = D.gain(acc, guestGold(acc.den, rush.stage), 'guest'); rush.sugar += GUEST_SUGAR; return n; }

// ── 러시 저장
export const STAGE_MAX = 999;   // 50단계까지가 1막, 그 위는 끝없는 2막(trial.js baseOf)
export const freshRush = now => ({ v: 3, sugar: 1000, up: {}, stage: 1, sel: 1, gear: [], eq: [0, 0, 0, 0, 0, 0, 0, 0], ch: {}, lead: '', duo: [], pc: 0, stone: 20, cube: 3, job: '', sk: {}, dun: { d: '', n: {}, best: {} }, raid: { w: 0, d: '', n: 0, best: 0 }, ex: [], ach: {}, stat: {}, ttl: '', bk: [], nid: 1, pets: {}, peq: [], pg: 0, pp: 0, free: { d: '', g: 0, p: 0, c: 0 }, day: { d: '', n: {}, got: {} }, rec: { kills: 0, combo: 0, runs: 0, best: 0 }, set: { pick: 1, loop: 0, spd: 1.25, sv: 3, calm: 0, wear: 1 }, sty: freshSty(), en: EN.fresh(), bx: now || 0, tl: GW.freshTal(), jp: [0, 0], wn: 0, gf: GF.fresh() });
/** 저장값 보정: 모르는 값은 버리지 않고, 깨진 값만 안전하게 */
export function fixRush(o, now = 0) {
  const f = freshRush(now); if (!o || typeof o !== 'object') return f;
  for (const k in f) if (o[k] != null && typeof o[k] === typeof f[k] && Array.isArray(o[k]) === Array.isArray(f[k])) f[k] = typeof f[k] === 'object' && !Array.isArray(f[k]) ? { ...f[k], ...o[k] } : o[k];
  if (o.v === 3) for (const k in o) if (!(k in f) && k !== '__proto__') f[k] = o[k];   // 더 새 판이 적은 모르는 칸은 그대로 둔다
  f.v = 3; f.stage = int(f.stage, 1, STAGE_MAX); if (f.stage === 50 && f.sr && f.sr[50]) f.stage = 51; if (int(f.s2, 0, STAGE_MAX) > f.stage && f.stage >= 50) f.stage = f.s2; if (f.stage > 50) f.s2 = f.stage; f.sel = int(f.sel, 1, f.stage); f.sugar = int(f.sugar, 0, 1e9);
  const seen = new Set(); f.gear = f.gear.filter(x => x && x.id > 0 && !seen.has(x.id) && seen.add(x.id) && x.i >= 0 && x.i < 41 && x.g >= 0 && x.g < 7).map(x => ({ id: int(x.id, 1, 1e9), i: int(x.i, 0, 40), g: int(x.g, 0, 6), ...X.fixGearX(x) }));
  f.nid = Math.max(int(f.nid, 1, 1e9), ...f.gear.map(x => x.id + 1)); f.eq = [0, 1, 2, 3, 4, 5, 6, 7].map(i => f.gear.some(x => x.id === f.eq[i]) ? f.eq[i] : 0);
  for (const k in f.up) f.up[k] = int(f.up[k], 0, 9999); for (const k in f.pets) f.pets[k] = int(f.pets[k], 0, 1e6); f.peq = f.peq.filter(x => f.pets[x] > 0).slice(0, 3);
  for (const k of ['kills', 'combo', 'runs', 'best']) f.rec[k] = int(f.rec[k], 0, 1e15);
  const ok = new Set(ORDER); for (const k in f.ch) { f.ch[k] = int(f.ch[k], 0, 1e6); if (!ok.has(k) || !f.ch[k]) delete f.ch[k]; } if (!f.ch[f.lead]) f.lead = ''; f.duo = f.duo.filter((x, i, a) => f.ch[x] && a.indexOf(x) === i).slice(0, X.DUO_MAX);
  for (const k of ['stone', 'cube', 'pc']) f[k] = int(f[k], 0, 1e9); if (f.rvc != null) f.rvc = int(f.rvc, 0, 999); if (f.gl) f.gl = Array.isArray(f.gl) && f.gl[0] === f.stage ? [f.stage, int(f.gl[1], 0, 99)] : null; if (!f.gl) delete f.gl; if (f.sr) f.sr = fixStars(f.sr); f.md = fixTree(f.md, medals(f.stage, f.sr && f.sr[50])); if (!Object.keys(f.md).length) delete f.md; if (!X.JOBS[f.job]) { f.job = ''; f.sk = {}; } for (const k in f.sk) f.sk[k] = int(f.sk[k], 0, X.SK_TOP);
  f.ex = f.ex.filter(e => e && Array.isArray(e.ids) && e.t0 > 0 && X.TRIPS[e.k]).slice(0, 3); for (const k in f.stat) f.stat[k] = int(f.stat[k], 0, NUM_MAX); f.ttl = String(f.ttl).slice(0, 12); f.sty = fixSty(f.sty); f.en = EN.fix(f.en); GW.fix(f); f.gf = GF.fix(o.gf, o.v === 3 && !o.gf ? f.tl?.n : 0);
  // 빠르기는 ×1 · ×1.25 · ×1.5 셋. 새로 온 사람은 ×1.25 로 시작한다. 예전 ×2·×3 은 ×1.5 로 한 번 내린다
  if (o.set && o.set.sv !== 3) { f.set.sv = 3; f.set.spd = +f.set.spd >= 1.5 ? 1.5 : 1; } f.set.spd = EN.ALLSPD.includes(+f.set.spd) ? +f.set.spd : 1; return f;
}
/** 서버용 짧은 모양: 장비 하나 = 두 글자(종류×7+등급, 36진수). 장착은 순번으로 */
export function packRush(r) { const { gear, eq, nid, ch, ...o } = r; return JSON.stringify({ ...o, cx: X.packCount(ch, ORDER), gx: X.packGearX(gear), g: gear.map(x => (x.i * 7 + x.g).toString(36).padStart(2, '0')).join(''), e: eq.map(id => gear.findIndex(x => x.id === id)) }); }
export function unpackRush(s) { const o = JSON.parse(s), gear = (String(o.g || '').match(/../g) || []).map((c, k) => { const n = parseInt(c, 36); return { id: k + 1, i: n / 7 | 0, g: n % 7 }; }); X.unpackGearX(o.gx, gear); const { cx, gx, g: g_, e: e_, ...rest } = o; return fixRush({ ...rest, ch: X.unpackCount(o.cx, ORDER), gear, nid: gear.length + 1, eq: (o.e || []).map(k => k >= 0 ? k + 1 : 0) }); }

/** 합친 판에 필요한 칸 채우기(여러 번 불러도 같다) */
export function ensure(acc) {
  const d = D.ensureDen(acc); if (!d.b0) d.b0 = { ...d.up }; d.pot = int(d.pot, 0, NUM_MAX); if (d.pot > acc.gold) d.pot = acc.gold; d.frac = Number(d.frac) || 0; d.sfrac = Number(d.sfrac) || 0; d.rx = d.rx && typeof d.rx === 'object' ? d.rx : {}; for (const k in d.rx) d.rx[k] = int(d.rx[k], 0, X.ROOM_MAX); return d;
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

// ── 모의투자 달러: 골드와 바꿀 수 없고, 정해진 일에만 받는다(단위 µ$ = 100만분의 1달러)
export const USD = { welcome: 10000, clear: 100, boss: 20, attend: 300, cap: 3000 };
const MUSD = 1000000n;
/** 처음 한 번 넉넉한 시작 자금. 예전에 1달러씩 모은 사람도 한 번 받는다 */
export function welcomeSeed(inv) { if (inv.w1) return 0; inv.w1 = 1; return giveSeed(inv, USD.welcome); }
function giveSeed(inv, usd) { const mu = BigInt(Math.max(0, Math.floor(usd * 100))) * (MUSD / 100n); inv.issuedMu = String(BigInt(inv.issuedMu || 0) + mu); inv.book.cashMu = String(BigInt(inv.book.cashMu) + mu); return Number(mu / (MUSD / 100n)) / 100; }
/** 하루 한도 안에서 달러를 준다. 실제로 준 달러를 돌려준다 */
export function seedFor(inv, k, d, mul = 1) { const day = inv.u && inv.u.d === d ? inv.u : inv.u = { d, n: 0 }, want = USD[k] * mul, got = Math.max(0, Math.min(want, USD.cap * Math.max(1, mul) - day.n)); day.n += got; return got > 0 ? giveSeed(inv, got) : 0; }
export const giftSeed = (inv, usd) => giveSeed(inv, Math.min(1e6, usd));
// 투자 순위: 기간이 시작될 때의 자산에 그 뒤 받은 달러를 더한 것이 기준. 받은 돈이 많아도 유리하지 않다
export const PERIODS = [['d', '오늘'], ['w', '이번 주'], ['m', '이번 달'], ['a', '누적']];
export function periodKeys(ms) { const k = new Date(ms + 32400000), day = Math.floor((ms + 32400000) / 864e5), mon = day - (k.getUTCDay() + 6) % 7, f = q => new Date(q * 864e5).toISOString().slice(2, 10).replace(/-/g, ''); return { d: 'd' + f(day), w: 'w' + f(mon), m: 'm' + f(day).slice(0, 4), a: 'all' }; }
export function rankMarks(inv, equityMu, ms) {
  const K = periodKeys(ms), rk = inv.rk ||= {}, eq = BigInt(equityMu), is = BigInt(inv.issuedMu || 0), out = {};
  for (const p in K) { const q = rk[p]; if (!q || q.k !== K[p]) rk[p] = p === 'a' ? { k: K[p], e: '0', i: '0' } : { k: K[p], e: String(eq), i: String(is) }; const r = rk[p], base = BigInt(r.e) + is - BigInt(r.i); out[p] = { key: K[p], bp: base > 0n ? Number((eq - base) * 10000n / base) : 0 }; }
  return out;
}
