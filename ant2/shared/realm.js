// 킹덤(내 땅)과 도전(다른 사람의 성). 규칙만 있고 그림은 src/merge/realm_ui.js.
// 저장은 den.ft.du 안의 kt(세금을 마지막으로 거둔 때)·kf(덜 찬 몫)·lg(도전 기록). 새 보안 규칙이나 새 저장 자리는 쓰지 않는다.
import * as U from './duel.js?v=m2-25';
import * as PV from './pvp.js?v=m2-25';
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }, h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
const seedOf = s => { let a = 2166136261; for (const c of String(s)) a = Math.imul(a ^ c.codePointAt(0), 16777619) >>> 0; return h32(a); };

// ── 킹덤
export const TAX_H = 24, PERK = U.PERK;
/** 동네마다 몇 곳을 차지했는지. 100곳을 다 돌면 별이 붙고 다시 1호점부터 채운다 */
export const lands = d => U.TOWN.map((t, i) => { const n = Math.max(0, int(d.got, 0, 1e9) - i * 10), have = Math.min(10, n), star = Math.max(0, Math.floor((n - 10) / 100) + (n >= 10 ? 1 : 0) - 1); return { i, n: t.n, k: t.k, l: t.l, have, done: have >= 10, star }; });
export const owned = d => Math.min(100, int(d.got, 0, 1e9)), doneN = d => Math.min(10, Math.floor(owned(d) / 10));
export const rankName = d => { const n = owned(d); return n >= 100 ? '황제' : n >= 80 ? '대왕' : n >= 60 ? '왕' : n >= 40 ? '공작' : n >= 25 ? '백작' : n >= 10 ? '남작' : n >= 3 ? '촌장' : '새내기'; };
/** 하루치 세금. 골드는 금고 하루 벌이의 (땅 한 곳에 0.18%)만큼, 부품과 큐브는 땅 넓이만큼 */
export const dayTax = (d, perMin) => { const n = owned(d); return { gold: Math.floor(perMin * 1440 * .0018 * n), part: Math.round((n ? 4 : 0) + n * .9), cube: Math.round(doneN(d) * .6 * 10) / 10 }; };
export function tax(d, perMin, now = Date.now()) { const t = int(d.kt, 0, now) || now, h = Math.min(TAX_H, (now - t) / 36e5), D = dayTax(d, perMin), k = h / 24, f = Array.isArray(d.kf) ? d.kf : [0, 0]; return { h, full: h >= TAX_H - .01, gold: Math.floor(D.gold * k), part: Math.floor(D.part * k + (f[0] || 0)), cube: Math.floor(D.cube * k + (f[1] || 0)), rest: [D.part * k + (f[0] || 0), D.cube * k + (f[1] || 0)].map(v => +(v % 1).toFixed(3)) }; }
/** 세금 거두기. 한 시간은 쌓여야 거둘 수 있다 → 받은 것 또는 null */
export function collect(ft, perMin, now = Date.now()) { const d = ft.du, r = tax(d, perMin, now); if (!owned(d) || r.h < 1) return null; d.kt = now; d.kf = r.rest; ft.part += r.part; return r; }
export function tick(d, now = Date.now()) { if (!d.kt || d.kt > now + 6e4) { d.kt = now; return true; } return false; }

// ── 도전 기록
export const TRY = 5, freshLg = () => ({ d: '', n: 0, w: '', p: 0, lp: 0, cup: 0, t: null });
export function ensureLg(d, day, week) {
  const g = d.lg && typeof d.lg === 'object' && !Array.isArray(d.lg) ? d.lg : d.lg = freshLg(); g.n = int(g.n, 0, TRY); g.p = int(g.p, 0, 1e6); g.lp = int(g.lp, 0, 1e6); g.cup = int(g.cup, 0, 1e6); g.d = String(g.d || ''); g.w = String(g.w || '');
  g.log = PV.fixLog(g.log); g.wl = Array.isArray(g.wl) ? [int(g.wl[0], 0, 1e6), int(g.wl[1], 0, 1e6)] : [0, 0]; g.dn = int(g.dn, 0, PV.DEF_MAX); g.ds = int(g.ds, 0, 1e15); g.rv = Array.isArray(g.rv) ? g.rv.map(String).slice(0, 12) : [];
  if (week && g.w !== week) { g.lp = g.p; g.p = 0; g.w = week; g.wl = [0, 0]; } if (day && g.d !== day) { g.d = day; g.n = 0; g.t = null; g.dn = 0; g.rv = []; } if (g.t && (!Array.isArray(g.t.f) || g.t.f.length !== 3 || !g.t.f.every(Array.isArray))) g.t = null; if (g.t) { g.t.r = int(g.t.r, 0, 3); g.t.s = ['on', 'out', 'win'].includes(g.t.s) ? g.t.s : 'on'; } return g;
}
// 부대 한 줄: 'a:NVDA|zap;grunt|grunt' (순위 줄에 함께 올린다)
export const deckText = (deck, roleOf) => { let s = ''; for (const k of deck.slice(0, 6)) { const q = k + '|' + (k.startsWith('a:') ? roleOf(k.slice(2)) : k); if ((s + ';' + q).length > 128) break; s += (s ? ';' : '') + q; } return s; };
export const readDeck = (s, known) => String(s || '').split(';').map(q => q.split('|')).filter(q => q.length === 2 && U.RIVAL[q[1]] && (q[0].startsWith('a:') ? known(q[0].slice(2)) : U.UNIT[q[0]])).slice(0, 6);
const POOL = [['삼성전자', 'gun'], ['SK하이닉스', 'zap'], ['NVDA', 'zap'], ['TSLA', 'boom'], ['AAPL', 'spear'], ['KO', 'heal'], ['카카오', 'coin'], ['NAVER', 'gun'], ['현대차', 'cut'], ['MSFT', 'ice'], ['AMZN', 'boom'], ['기아', 'cut']], BOTN = ['왕개미봇', '차트봇', '존버봇', '단타봇', '배당봇', '불개미봇', '새벽봇', '김치봇', '우량주봇', '물타기봇', '익절봇', '손절봇', '장투봇', '풀매수봇'];
/** 순위 줄 → 상대 성. 부대 기록이 없으면 이름에서 정한 부대로 채운다(같은 사람은 늘 같은 부대) */
export function foeOf(row, known = () => true) { const lv = int(row.pts, 1, 3000), s = seedOf(row.uid || row.nick), D = readDeck(row.gr, known), L = D.length ? D : [['grunt', 'grunt'], ['shield', 'shield']]; for (let i = 0; !D.length && L.length < Math.min(6, 2 + Math.ceil(lv / 8)) && i < 30; i++) { const q = POOL[(s + i * 7) % POOL.length], k = 'a:' + q[0]; if (known(q[0]) && !L.some(x => x[0] === k)) L.push([k, q[1]]); } return { nick: String(row.nick || '이웃').slice(0, 12), lv, deck: L, bot: row.bot ? 1 : 0, uid: String(row.uid || '') }; }
export const botOf = (seed, lv, known) => foeOf({ uid: 'bot' + seed, nick: BOTN[h32(seed) % BOTN.length], pts: Math.max(1, Math.round(lv)), bot: 1 }, known);
/** 도전할 상대: 순위에 오른 사람 가운데 내 단계와 가까운 다섯. 모자라면 봇으로 채운다. 센 순서 */
export function rivals(rows, best, seed, known, n = 5) { const L = rows.filter(r => !r.me && r.pts >= 1).sort((a, b) => Math.abs(Math.log(a.pts / best)) + (a.bot ? .3 : 0) - Math.abs(Math.log(b.pts / best)) - (b.bot ? .3 : 0)).slice(0, n).map(r => foeOf(r, known)); for (let i = 0; L.length < n; i++) { const b = botOf(seed + i * 17, best * [.6, .75, .88, 1, 1.12][i % 5], known); if (!L.some(q => q.nick === b.nick)) L.push(b); if (i > 40) break; } return L.sort((a, b) => b.lv - a.lv); }
/** 이겼을 때 승점: 나보다 센 상대일수록 많이(3~20). 져도 1점 */
export const ptsOf = (lv, best, win) => win ? Math.max(3, Math.min(20, Math.round(10 * (lv / Math.max(1, best)) ** 1.5))) : 1;

// ── 오늘의 토너먼트: 8강 → 4강 → 결승. 상대 일곱은 하루 동안 그대로
export const ROUND = ['8강', '4강', '결승'], PRIZE = [{ part: 1 }, { part: 2, cube: 1 }, { part: 4, cube: 4 }];
export function bracket(rows, best, seed, known) {
  const near = rows.filter(r => !r.me && r.pts >= best * .45 && r.pts <= best * 1.1).sort((a, b) => seedOf(a.uid + seed) - seedOf(b.uid + seed)).slice(0, 7).map(r => foeOf(r, known)); const mul = [.55, .62, .68, .75, .8, .86, .94]; for (let i = 0; near.length < 7 && i < 60; i++) { const b = botOf(seed + i * 31, best * mul[near.length], known); if (!near.some(q => q.nick === b.nick)) near.push(b); }
  const L = near.sort((a, b) => a.lv - b.lv); return [L[0], L[2], L[6]].map(q => [q.uid, q.nick, q.lv, q.bot, q.bot ? '' : q.deck.map(d => d.join('|')).join(';').slice(0, 130)]);      // 다른 자리의 승부는 센 쪽이 올라온다. 저장은 세 상대만, 서버에 넣을 수 있는 크기가 정해져 있어 짧게
}
/** 이번 라운드 상대 */
export const roundFoe = (f, r, known) => { const q = f[r]; return foeOf({ uid: q[0], nick: q[1], pts: q[2], bot: q[3], gr: q[4] }, known); };
export const prize = (r, best) => ({ part: Math.round(U.partOf(best, true) * PRIZE[r].part), cube: PRIZE[r].cube || 0 });
/** 도전 결과 정산. kind: 'duel' 순위 도전 | 'cup' 토너먼트 → { win, pts, part, cube, champ } */
export function settle(ft, kind, r, now = Date.now()) {
  const d = ft.du, g = d.lg, win = !!r.win, lv = r.plan.rival.lv, o = { win, pts: ptsOf(lv, d.best, win), part: 0, cube: 0, champ: false }; if (kind === 'fr') { o.pts = 0; return o; } if (kind !== 'cup') { PV.add(g.log ||= [], r.plan.rival.uid || r.plan.rival.nick, win, now); (g.wl ||= [0, 0])[win ? 0 : 1]++; } if (kind === 'cup') { const t = g.t; if (!t || t.s !== 'on') return o; if (win) { const p = prize(t.r, d.best); o.part = p.part; o.cube = p.cube; o.pts += t.r * 5; if (t.r >= 2) { t.s = 'win'; g.cup++; o.champ = true; } else t.r++; } else t.s = 'out'; }
  else if (win) o.part = Math.max(2, Math.round(U.partOf(Math.min(lv, d.best), true) * .5)); g.p += o.pts; ft.part += o.part; return o;
}
