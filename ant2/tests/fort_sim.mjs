// 둥근 성 모의 진행. 규칙 파일을 고친 뒤 돌려서 진도와 상성을 확인한다(게임에서는 부르지 않는다).
//   node tests/fort_sim.mjs life [일수] [방식,방식]   하루 10분·30분·2시간 하는 사람이 며칠째 몇 파도인지
//   node tests/fort_sim.mjs edge [파도,파도] [방식,..] 같은 형편에서 배치만 바꿨을 때 견디는 힘(추천 배치 = 1)
//   node tests/fort_sim.mjs tune                     파도별 적 체력표(HP_AT)를 다시 재서 적는다. 60파도부터는 1.1%씩 더 가팔라 진도를 늦춘다
// 가정: 망루·성벽 한 단계 값이 러시 0.6판 골드일 때 올린다. 러시는 하루 30분 기준 며칠째 10×일수^0.49 단계(10분 0.75배, 2시간 1.25배).
//       한 파도 약 30초, 굴 화면을 켜 둔 동안만 싸운다. 도감 개미는 하루가 갈수록 등급·별이 오른다.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
import * as F from '../shared/fort.js'; import * as M from '../shared/merge.js'; import * as D from '../shared/den.js';
export const rnd = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const ROLES = Object.keys(F.DUTY);
export const antsAt = (day, seed = 1) => Array.from({ length: Math.min(14, Math.round(8 + 22 * day ** .6)) }, (_, j) => ({ id: 'a' + j, role: ROLES[(j * 3 + seed) % 8], g: Math.max(0, Math.min(6, Math.floor(Math.min(6, 1.2 + 1.25 * Math.log2(1 + day)) - j * .25))), s: Math.min(4, Math.floor(day / 18)) }));
const DAY = [[1, .05], [16, 1], [25, 3], [38, 7], [50, 14], [60, 20], [72, 30], [100, 60], [120, 90], [150, 140]], ip = (T, w) => { const i = T.findIndex(q => q[0] >= w); if (i < 0) return T[T.length - 1][1]; if (!i) return T[0][1]; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
/** 그 파도에 보통 도착하는 형편 */
export function state(w, o = {}) { const f = F.newFort(1); f.w = f.best = w; f.got = w - 1; f.ring = w >= 62 ? 3 : w >= 27 ? 2 : 1; let part = 0; for (let i = 1; i < w; i++) part += F.partOf(i, true); const day = ip(DAY, w), L = Math.round(F.usualLv(w)); return { f, day, own: antsAt(day, o.seed || w), part: Math.max(10, part * 1.25 - (f.ring > 1 ? F.RING[1].part : 0) - (f.ring > 2 ? F.RING[2].part : 0)), atk: D.atkOf(L, 1), wall: D.wallOf(L) }; }
export function spend(f, keys, keep = 0) { for (let z = 0; z < 400; z++) { const k = keys.filter(q => F.openKit(f, q)).sort((a, b) => F.upCost(f, a) - F.upCost(f, b))[0]; if (!k || f.part - F.upCost(f, k) < keep || !F.upgrade(f, k)) break; } }
export function run(st, ease, seed, w) { const r = F.fight(st.f, { atk: st.atk * ease, wall: st.wall, ants: Object.fromEntries(st.own.map(a => [a.id, a])) }, w), R = rnd(seed); let g = 0; while (!r.done && g++ < 2500) F.step(r, R); r.stuck = !r.done; return r; }
const even = f => { const B = F.bricks(f); f.brick = [0, 1, 2, 3].map(i => Math.floor((B + i) / 4)); }, spread = f => F.slots(f).filter(s => s.open && !s.trap).sort((a, b) => b.r - a.r || a.i - b.i || a.s - b.s).slice(0, F.troopCap(f)), ALL = [...Object.keys(F.KIT), ...Object.keys(F.TRAPS)];
const smart = (f, own) => { const s = F.suggest(f, own); f.slot = s.slot; f.brick = s.brick; }, turn = (f, n, only) => { if (!only) { const o = {}; for (const k in f.slot) o[(+k[0] + n) % 4 + k.slice(1)] = f.slot[k]; f.slot = o; } f.brick = [0, 1, 2, 3].map(s => f.brick[(s + 4 - n) % 4]); };
/** 배치 방식: smart 추천 · turned 추천을 옆쪽으로 돌림 · bricks 벽돌만 엉뚱한 쪽 · fixed 석궁·대포를 고르게 · none 처음 그대로 · no-X X 없이 · X X만 */
export function arrange(mode, st) {
  const f = st.f; if (mode === 'none') return; if (mode === 'smart') return spend(f, ALL), smart(f, st.own); if (mode === 'turned' || mode === 'bricks') { spend(f, ALL); smart(f, st.own); return turn(f, mode === 'turned' ? 1 : 2, mode === 'bricks'); } if (mode === 'noants') return spend(f, ALL), smart(f, []);
  if (mode === 'fixed' || F.KIT[mode]) { spend(f, mode === 'fixed' ? ['bow', 'cannon'] : [mode]); f.slot = {}; for (const s of spread(f)) f.slot[s.id] = mode === 'fixed' ? (s.s + s.r + s.i) % 2 ? 'bow' : 'cannon' : mode; return even(f); }
  if (mode.startsWith('no-')) { const base = mode.startsWith('no-!'), k = mode.slice(base ? 4 : 3), T = F.KIT[k] || F.TRAPS[k]; if (!T) st.own = st.own.filter(a => a.role !== k); const v = T && T.from; if (T) T.from = 1e9; try { spend(f, ALL); smart(f, base ? [] : st.own); } finally { if (T) T.from = v; } }
}
/** 비기는 데 드는 공격력 배율의 역수(클수록 여유) */
export function edge(st, w, n = 5) { let lo = -5, hi = 5; for (let i = 0; i < 7; i++) { const m = (lo + hi) / 2; let k = 0; for (let j = 0; j < n; j++) k += run(st, 2 ** -m, j * 77 + w, w).win ? 1 : 0; if (k * 2 > n) lo = m; else hi = m; } return 2 ** ((lo + hi) / 2); }
const stageAt = (d, k) => Math.max(1, 10 * k * Math.max(.02, d) ** .49);
/** 며칠을 산다. fights = 하루 파도 수 */
export function life(fights, k, days, mode, seed = 1) {
  const R = rnd(seed), den = { best: 1, up: { atk: 1, wall: 1, earn: 1 } }, f = F.ensure(den), log = []; let n = 0, T = 0, fl = 0, fn = 0, all = 0;
  for (let d = 1; d <= days; d++) { let win = 0; for (let i = 0; i < fights; i++) {
    const now = d - 1 + (i + 1) / fights, bud = M.runGold(stageAt(now, k)) * .6; for (const u of ['atk', 'wall']) while (M.costOf(den, u) < bud) den.up[u]++;
    const own = antsAt(now * (k < 1 ? .6 : k > 1 ? 1.6 : 1), seed); if (mode !== 'none') { while (F.buildRing(f)); const nr = F.nextRing(f), near = nr && f.best >= nr.w - 6; if (mode === 'smart') { spend(f, ALL, near ? nr.part * .8 : 0); smart(f, own); } else { spend(f, ['bow', 'cannon'], near ? nr.part * .8 : 0); f.slot = {}; for (const s of spread(f)) f.slot[s.id] = (s.s + s.r + s.i) % 2 ? 'bow' : 'cannon'; even(f); } }
    const r = F.fight(f, { atk: D.atkOf(den.up.atk, 1), wall: D.wallOf(den.up.wall), ants: Object.fromEntries(own.map(o => [o.id, o])) }), fresh = !r.drill; let g = 0; while (!r.done && g++ < 2500) F.step(r, R); F.settle(f, r); win += r.win; all += !r.win; T += r.t; n++; if (fresh) { fn++; fl += !r.win; } }
    log.push({ d, best: f.best, win: Math.round(win / fights * 100), ring: f.ring, atk: den.up.atk, part: f.part, lv: { ...f.lv } }); }
  let stall = 0, run_ = 0, at = 0; for (let i = 1; i < log.length; i++) { run_ = log[i].best === log[i - 1].best ? run_ + 1 : 0; if (run_ > stall) { stall = run_; at = log[i].best; } } return { log, sec: T / n, lose: Math.round(fl / fn * 100), at, lost: Math.round(all / n * 100), stall, ring2: log.find(q => q.ring > 1)?.d, ring3: log.find(q => q.ring > 2)?.d };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [cmd, a, b] = process.argv.slice(2);
  if (cmd === 'tune') { const raw = [], old = []; for (let w = 1; w <= 150; w++) { const st = state(w); arrange('smart', st); old.push(F.waveHp(w)); raw.push(F.waveHp(w) * edge(st, w)); }
    const lg = raw.map(Math.log), avg = raw.map((_, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - 12); j < Math.min(150, i + 13); j++) { s += lg[j]; n++; } return Math.exp(s / n); }), out = raw.map((r, i) => { const w = i + 1; return +(r / (1.1 + .45 * Math.exp(-w / 8)) * (F.isBoss(w) ? 1.05 : 1) * 1.011 ** Math.max(0, w - 60)).toPrecision(3); });
    const p = fileURLToPath(new URL('../shared/fort.js', import.meta.url)); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace(/const HP_AT = \[[^\]]*\];/, 'const HP_AT = [' + out.join(', ') + '];')); console.log('10파도마다 평균', avg.filter((_, i) => i % 10 === 9).map(x => x.toPrecision(3)).join(' ')); }
  else if (cmd === 'edge') { const W = (a || '12,18,24,30,37,45,55,65,78,90,108,125,142').split(',').map(Number), base = []; console.log('파도'.padEnd(10), W.join(' ')); for (const m of ['smart', ...(b || 'turned,bricks,noants,fixed,none').split(',')]) { const v = W.map(w => { const st = state(w); arrange(m, st); return edge(st, w); }); if (m === 'smart') base.push(...v); console.log(m.padEnd(10), v.map((x, i) => (m === 'smart' ? x : x / base[i]).toFixed(2)).join(' '), m === 'smart' ? '' : '평균 ' + Math.exp(v.reduce((s, x, i) => s + Math.log(x / base[i]), 0) / W.length).toFixed(2)); } }
  else for (const [n, k, t] of [[12, .75, '10분'], [32, 1, '30분'], [64, 1.25, '2시간']].filter(q => !process.argv[5] || q[2] === process.argv[5])) for (const m of (b || 'smart,fixed,none').split(',')) { const L = life(n, k, +(a || 90), m); console.log(t, m.padEnd(6), '한 판 ' + L.sec.toFixed(0) + '초 · 짐 ' + L.lost + '%(도전 중 ' + L.lose + '%) · 멈춤 최대 ' + L.stall + '일(' + L.at + '파도) · 2겹 ' + L.ring2 + '일 · 3겹 ' + L.ring3 + '일 |', [1, 3, 7, 14, 30, 60, 90].filter(d => L.log[d - 1]).map(d => d + '일 ' + L.log[d - 1].best).join(' · ')); }
}
