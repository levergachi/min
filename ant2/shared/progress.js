// 운영용 진행 기록: 방장만 읽을 수 있는 방문 기록(visits)의 24자 칸에 지금 어디까지 왔는지를 줄여 적는다.
// 이름과 놀이 진행만 담고, 글·연락처·위치 같은 것은 담지 않는다. 서버 규칙은 그대로다.
import { SEASON_AT } from './era.js?v=m2-27';
const TABS = { d: '성', r: '러시', p: '광장', s: '시장' }, JOBS = { v: '가치 전사', c: '차트 마법사', s: '단타 도적', d: '배당 성직자', l: '레버리지 광전사' };
const b36 = (n, w) => Math.min(36 ** w - 1, Math.max(0, Math.round(Number(n) || 0))).toString(36).padStart(w, '0');
/** o = { tab, job, st, w, lv, pow, min, loss, cf, runs } → 'ac2:' + 20자 */
export const pack = o => 'ac2:' + ({ den: 'd', rush: 'r', plaza: 'p', signal: 's' }[o.tab] || 'd') + ({ value: 'v', chart: 'c', scalp: 's', divi: 'd', lever: 'l' }[o.job] || '0') + b36(o.st, 2) + b36(o.w, 2) + b36(o.lv, 2) + b36(Math.log(Math.max(1, o.pow || 1)) * 100, 3) + b36(o.min, 3) + b36(o.loss, 2) + b36(o.cf, 1) + b36(o.runs, 3);
/** 옛 판의 글('ac2:굴 스테이지 12 Lv11')도 읽는다 */
export function open(rm) {
  const s = String(rm || ''); if (!s.startsWith('ac2:')) return null; const v = s.slice(4), n = (a, w) => parseInt(v.substr(a, w), 36);
  if (/^[drps][vcsdl0][0-9a-z]{18}$/.test(v)) return { tab: TABS[v[0]], job: JOBS[v[1]] || '', st: n(2, 2), w: n(4, 2), lv: n(6, 2), pow: Math.round(Math.exp(n(8, 3) / 100)), min: n(11, 3), loss: n(14, 2), cf: n(16, 1), runs: n(17, 3), full: 1 };
  const a = v.match(/스테이지 (\d+)/), b = v.match(/Lv(\d+)/); return { tab: (v.match(/^(굴|러시|광장|시장)/) || [''])[0].replace('굴', '성'), job: '', st: a ? +a[1] : 0, w: 0, lv: b ? +b[1] : 0, pow: 0, min: 0, loss: 0, cf: 0, runs: 0, full: 0 };
}
const DAY = 864e5;
/** 방문 기록 + 순위 줄 → 이용자마다 한 줄. ranks = [{ uid, nick, st?, w?, ts? }] (방문 기록이 없는 사람도 보이게) */
export function people(rows, ranks = [], now = Date.now()) {
  const P = new Map(), one = u => { let p = P.get(u); if (!p) P.set(u, p = { u, n: '', first: 0, last: 0, cnt: 0, ms: 0, today: 0, days: new Set(), log: [], st: 0, w: 0, lv: 0, pow: 0, min: 0, loss: 0, cf: 0, runs: 0, job: '', tab: '', since: 0, live: false }); return p; };
  for (const v of rows.filter(v => typeof v.on === 'number' && v.u).sort((a, b) => a.on - b.on)) {
    const p = one(v.u), q = v.on < SEASON_AT ? null : open(v.rm), end = typeof v.off === 'number' && v.off >= v.on ? v.off : v.on, t = end - v.on, d = Math.floor((v.on + 324e5) / DAY); p.n = v.n || p.n; p.first ||= v.on; p.last = Math.max(p.last, end); p.cnt++; p.ms += t; p.days.add(d); if (d === Math.floor((now + 324e5) / DAY)) p.today += t; p.live ||= now - end < 15e4 && now - end > -12e4;
    if (q) { if (q.st > p.st || !p.since) p.since = v.on; p.log.push({ on: v.on, t, st0: p.st || q.st, st: q.st, w: q.w, tab: q.tab }); for (const k of ['st', 'w', 'lv', 'min', 'runs']) p[k] = Math.max(p[k], q[k]); for (const k of ['pow', 'job', 'tab']) if (q[k]) p[k] = q[k]; p.loss = q.loss; p.cf = q.cf; }
  }
  for (const r of ranks) { const p = one(r.uid); p.n ||= r.nick; p.st = Math.max(p.st, r.st || 0); p.w = Math.max(p.w, r.w || 0); if (r.ts) p.last = Math.max(p.last, r.ts); p.rank = 1; }
  for (const p of P.values()) { p.nd = p.days.size; p.stuck = stuckOf(p, now); }
  return [...P.values()].sort((a, b) => b.last - a.last);
}
/** 막힌 까닭 한 줄. 막히지 않았으면 '' */
export function stuckOf(p, now) { if (p.loss >= 3) return '러시 ' + p.st + '단계에서 ' + p.loss + '번 짐'; if (p.cf >= 3) return '성 ' + (p.w || '?') + '단계에서 ' + p.cf + '번 짐'; if (p.since && p.cnt > 2 && p.last - p.since > 2 * DAY) return '러시 ' + p.st + '단계에 ' + Math.floor((p.last - p.since) / DAY) + '일째'; if (p.last && now - p.last > 2 * DAY) return Math.floor((now - p.last) / DAY) + '일째 안 옴'; return ''; }
const BAND = [1, 3, 6, 11, 16, 21, 26, 31, 36, 41, 46];
/** 단계 구간마다 몇 명이 멈춰 있나 */
export function bands(L, k = 'st') { const o = BAND.map((a, i) => ({ a, b: (BAND[i + 1] || 1e9) - 1, n: 0, quit: 0, hard: 0 })); for (const p of L) { if (!p[k]) continue; const q = o.find(x => p[k] >= x.a && p[k] <= x.b); if (!q) continue; q.n++; if (/안 옴/.test(p.stuck)) q.quit++; else if (p.stuck) q.hard++; } return o.filter(q => q.n); }
/** 여러 사람이 걸린 단계. [단계, 사람 수, 진 횟수] */
export function walls(L) { const m = new Map(); for (const p of L) { if (p.loss >= 2) { const q = m.get('러시 ' + p.st) || [0, 0]; m.set('러시 ' + p.st, [q[0] + 1, q[1] + p.loss]); } if (p.cf >= 2) { const q = m.get('성 ' + p.w) || [0, 0]; m.set('성 ' + p.w, [q[0] + 1, q[1] + p.cf]); } } return [...m].map(([k, v]) => [k, ...v]).sort((a, b) => b[1] - a[1] || b[2] - a[2]).slice(0, 8); }
