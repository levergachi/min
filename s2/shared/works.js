// 땅속 일터(합친 판 전용): 자원 캐기 · 용병 굴리기 · 훈련장 · 보물 파기. 순수 규칙만 있고 그림과 글은 src/merge/works_ui.js 에 있다.
// 저장은 acc.den.wk 한 칸. 모두 저절로 굴러가고, 며칠 쉬어도 잃는 것이 없다. 하루에 다 해도 하루 벌이의 20%를 넘지 않는다(dailyWorks 와 시험으로 확인).
import { ROOMS } from './rpg.js?v=m2-26';
import { tOf } from './curve.js?v=m2-26';
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }, H = 3600000;

// ── 열리는 차례: 러시 스테이지마다 하나씩. t 는 처음 열릴 때 보여 주는 한 줄 설명
export const WORKS = {
  ore: { n: '자원 갱도', t: '개미를 보내면 고른 자원을 캐 와요', from: 5 }, hire: { n: '용병 여관', t: '하루 한 번, 용병 한 명이 성을 도와요', from: 7 },
  drill: { n: '훈련장', t: '쉬는 개미가 별 조각을 모아요', from: 10 }, dig: { n: '보물 굴', t: '하루 세 칸씩 파면 보물과 이야기가 나와요', from: 11 }
};
export const HINT = {
  atk: '망루를 키우면 성과 러시의 공격이 세져요', wall: '성벽을 키우면 성과 러시에서 더 오래 버텨요', earn: '금고에는 골드가 저절로 쌓여요', hall: '모은 종목 개미를 볼 수 있어요',
  mine: '각설탕이 저절로 나와요. 각설탕은 뽑기에 써요', farm: '쉬는 동안 골드가 더 오래 쌓여요', camp: '남는 개미를 원정 보내 선물을 받아요', lab: '치명타가 더 자주 나와요', smith: '장비 능력이 올라요', play: '동료와 펫이 세져요', queen: '모든 능력이 조금씩 올라요',
  ...Object.fromEntries(Object.entries(WORKS).map(([k, w]) => [k, w.t]))
};
export const fromOf = k => WORKS[k]?.from ?? ROOMS[k]?.from ?? 1, nameOf = k => k === 'hall' ? '명예의 전당' : (WORKS[k] || ROOMS[k] || {}).n || '';
/** 열리는 차례대로 늘어놓은 방 이름. 망루·성벽·금고·전당은 처음부터 있다 */
export const ORDER = [...Object.keys(ROOMS), 'hall', ...Object.keys(WORKS)].sort((a, b) => fromOf(a) - fromOf(b));
/** 방·일터가 열렸는지. gate(k) 가 false 를 돌려주면 단계가 되어도 닫아 둔다(퀘스트가 순서를 정할 때) */
export const unlocked = (k, stage, gate) => stage >= fromOf(k) && !(gate && gate(k) === false);
export const nextLock = (stage, gate) => ORDER.find(k => !unlocked(k, stage, gate)) || '';

// ── 저장
export const fresh = () => ({ o: { k: 'sugar', a: [], t: 0, f: 0, d: '', h: 0 }, m: { d: '', c: [], p: -1 }, t: { a: '', t: 0, s: {} }, g: { n: 0, l: DIG_DAY, d: '' } });
/** 모르는 값과 깨진 값을 안전하게. 여러 번 불러도 같다 */
export function ensure(den) {
  const w = den.wk && typeof den.wk === 'object' && !Array.isArray(den.wk) ? den.wk : den.wk = {}, f = fresh(); for (const k in f) if (!w[k] || typeof w[k] !== 'object' || Array.isArray(w[k])) w[k] = f[k];
  const { o, m, t, g } = w, ids = a => Array.isArray(a) ? [...new Set(a.filter(x => typeof x === 'string' && x))] : [];
  o.k = ORES[o.k] ? o.k : 'sugar'; o.a = ids(o.a).slice(0, 3); o.t = int(o.t, 0, 9e15); o.f = Math.min(1, Math.max(0, Number(o.f) || 0)); o.d = String(o.d || ''); o.h = Math.min(DAY_H, Math.max(0, Number(o.h) || 0));
  m.d = String(m.d || ''); m.c = Array.isArray(m.c) ? m.c.filter(c => Array.isArray(c) && typeof c[0] === 'string' && MERC[c[1]]).slice(0, 3) : []; m.p = int(m.p, -1, m.c.length - 1);
  t.a = typeof t.a === 'string' ? t.a : ''; t.t = int(t.t, 0, 9e15); if (!t.s || typeof t.s !== 'object' || Array.isArray(t.s)) t.s = {}; for (const k in t.s) { t.s[k] = int(t.s[k], 0, 99); if (!t.s[k]) delete t.s[k]; } { const L = Object.keys(t.s); for (const k of L.slice(0, Math.max(0, L.length - 16))) delete t.s[k]; }
  g.n = int(g.n, 0, 99999); g.l = int(g.l, 0, DIG_MAX); g.d = String(g.d || ''); return w;
}

// ── 자원 캐기: 고른 자원 하나를 시간으로 캔다. 바구니는 8시간이면 차고, 하루에 16시간어치까지
export const ORES = { sugar: { n: '각설탕', per: 1 }, stone: { n: '강화석', per: .12 }, gold: { n: '골드', per: .7 } }, BAG_H = 8, DAY_H = 16;   // per: 힘 1로 한 시간에. 골드는 굴이 버는 몇 분어치인지
const WGT = [1, .6, .4], SLOT_AT = [5, tOf(15), tOf(25)];
export const oreSlots = stage => SLOT_AT.filter(s => stage >= s).length, nextSlot = stage => SLOT_AT.find(s => stage < s) || 0;
/** ants: [{g}] 등급이 높을수록 조금 더 캔다 */
export const orePower = ants => ants.slice(0, 3).map(a => 1 + .08 * (a?.g || 0)).sort((a, b) => b - a).reduce((s, p, i) => s + p * WGT[i], 0);
export function oreNow(wk, ants, now, day) { const o = wk.o, used = o.d === day ? o.h : 0, h = o.a.length && o.t ? Math.min(BAG_H, Math.max(0, now - o.t) / H, DAY_H - used) : 0, v = h * orePower(ants) * ORES[o.k].per + o.f; return { h, v, n: Math.floor(v + 1e-9), full: h >= BAG_H - .01 || (h > 0 && used + h >= DAY_H - .01), rate: orePower(ants) * ORES[o.k].per }; }
/** 바구니를 비운다. 골드는 '분' 단위로 돌려주니 부르는 쪽에서 1분 벌이를 곱한다 */
export function oreTake(wk, ants, now, day) { const o = wk.o, q = oreNow(wk, ants, now, day); if (o.d !== day) { o.d = day; o.h = 0; } o.h = Math.min(DAY_H, o.h + q.h); o.t = o.a.length ? now : 0; if (o.k === 'gold') { o.f = 0; return { k: 'gold', n: q.v }; } o.f = Math.max(0, q.v - q.n); return { k: o.k, n: q.n }; }
export function oreSet(wk, a, k, now) { const o = wk.o; if (k && ORES[k] && k !== o.k) { o.k = k; o.f = 0; } if (a) o.a = [...new Set(a)].slice(0, 3); o.t = o.a.length ? now : 0; }

// ── 용병 굴리기: 하루 한 번 공짜로 셋이 오고 하나를 고른다. 고른 용병은 그날 성에서 함께 싸운다
export const MERC = [{ n: '견습', rate: 70, pw: .8 }, { n: '노련', rate: 25, pw: 1.1 }, { n: '전설', rate: 5, pw: 1.5 }];
export const hireOn = (wk, day) => wk.m.d === day && wk.m.p >= 0 ? wk.m.c[wk.m.p] || null : null, hireRolled = (wk, day) => wk.m.d === day && wk.m.c.length > 0;
export function hireRoll(wk, pool, day, rnd = Math.random) { if (hireRolled(wk, day) || pool.length < 3) return null; const L = pool.slice(), c = []; while (c.length < 3) { const id = L.splice(Math.floor(rnd() * L.length), 1)[0]; let r = rnd() * 100, g = 0; while (g < 2 && r >= MERC[g].rate) r -= MERC[g++].rate; c.push([id, g]); } wk.m = { d: day, c, p: -1 }; return c; }
export function hirePick(wk, i, day) { if (!hireRolled(wk, day) || wk.m.p >= 0 || !wk.m.c[i]) return null; wk.m.p = i; return wk.m.c[i]; }

// ── 훈련장: 8시간 쉬면서 별 조각 하나. 조각이 모이면 그 개미가 한 장 늘어난다
export const DRILL_H = 8, NEED = [4, 5, 6, 8, 10, 14, 20], needOf = g => NEED[int(g, 0, 6)];
export const drillLeft = (wk, now) => wk.t.a ? Math.max(0, DRILL_H * H - (now - wk.t.t)) : 0;
export function drillSet(wk, id, now) { if (wk.t.a === id) return false; wk.t.a = id; wk.t.t = id ? now : 0; return true; }
/** 끝난 훈련을 거둔다. up 이 참이면 개미 한 장이 늘어난다(부르는 쪽이 더한다) */
export function drillTake(wk, g, now) { const t = wk.t; if (!t.a || drillLeft(wk, now) > 0) return null; const id = t.a, n = (t.s[id] || 0) + 1, need = needOf(g), up = n >= need; delete t.s[id]; if (!up) t.s[id] = n; t.t = now; return { id, n: up ? 0 : n, need, up }; }

// ── 보물 파기: 하루 세 칸(쉬면 여섯 칸까지 모임). 나오는 것은 정해진 표 그대로라 뽑기가 아니다
export const DIG_DAY = 3, DIG_MAX = 6, TABLE = [['gold', 2], ['sugar', 4], ['gold', 2], ['stone', 1], ['sugar', 4], ['gold', 2], ['stone', 1], ['sugar', 5], ['gold', 3], ['story', 10]];
export const cellAt = n => TABLE[n % TABLE.length], storyAt = n => Math.floor(n / TABLE.length);
export const STORY = [
  '아주 오래전, 개미 세 마리가 숟가락 하나로 이 굴을 파기 시작했어요.', '첫 겨울에는 버섯 한 송이를 스무 마리가 나눠 먹었대요.', '벽에 그림이 있어요. 둥근 성과, 그 위에 꽂힌 작은 깃발이에요.', '녹슨 종이 나왔어요. 적이 오면 울리던 종인데, 지금도 소리가 맑아요.',
  '낡은 장부 한 장. "오늘도 조금 모았다. 내일도 조금 모으자."', '돌에 새긴 네 글자. "급할수록 쉬기."', '유리병 속 편지예요. "이 병을 찾았다면 너는 우리보다 깊이 온 거야."', '작은 왕관 조각이 나왔어요. 첫 여왕님은 왕관보다 삽을 더 아꼈대요.',
  '곰의 발톱 자국이 있어요. 그날 성벽은 무너졌지만, 아무도 다치지 않았대요.', '황소 모양 나무 인형이에요. 아이 개미들이 번갈아 안고 잤나 봐요.', '별이 그려진 천장이에요. 땅속에서도 하늘을 보고 싶었던 거예요.', '맨 아래에는 문이 하나 있어요. "다음 이야기는 네가 쓰면 돼."'
];
export function digFill(wk, day, days) { const g = wk.g; if (g.d === day) return g.l; const n = g.d ? int(days(g.d, day), 0, 99) : 1; g.l = g.d ? Math.min(DIG_MAX, g.l + DIG_DAY * n) : DIG_DAY; g.d = day; return g.l; }
export function dig(wk) { const g = wk.g; if (g.l < 1) return null; const n = g.n, [k, v] = cellAt(n); g.l--; g.n++; return { n, k: k === 'story' ? 'sugar' : k, v, story: k === 'story' ? STORY[storyAt(n)] || '' : '' }; }
export const dayGap = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) || 0;

// ── 모의실험용: 하루에 이만큼 들른 사람이 땅속 일터에서 버는 양. gm 은 '굴이 몇 분 버는 골드'
export function dailyWorks(min = 30, { stage = 30, g = 2, kind = 'sugar' } = {}) {
  const r = { sugar: 0, stone: 0, gm: 0, shard: 0, merc: 0 }, bags = min >= 25 ? 2 : min >= 9 ? 1.5 : 1;
  if (stage >= WORKS.ore.from) { const p = orePower(Array(oreSlots(stage)).fill({ g })) * ORES[kind].per * BAG_H * bags; if (kind === 'gold') r.gm += p; else r[kind] += p; }
  if (stage >= WORKS.dig.from) for (const [k, v] of TABLE) { const q = v * DIG_DAY / TABLE.length; if (k === 'gold') r.gm += q; else r[k === 'story' ? 'sugar' : k] += q; }
  if (stage >= WORKS.drill.from) r.shard = bags; if (stage >= WORKS.hire.from) r.merc = 1; for (const k in r) r[k] = +r[k].toFixed(2); return r;
}
