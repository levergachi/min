// 유저 대결: 다른 사람의 성에 도전하고, 누가 내 성에 도전했는지 보고, 되갚는다. 실시간이 아니라 기록으로 겨룬다.
// 서버에는 이번 주 순위 줄 하나(이름·칭호·승점·최근 대결 기록)만 올린다. 기록 한 칸 = 상대 번호 앞 10자 | 이겼나 | 시각(분, 36진)
export const TIER = [[0, '브론즈', '#B5763A'], [40, '실버', '#8FA0B4'], [100, '골드', '#D49A12'], [180, '플래티넘', '#3FA3A0'], [280, '다이아', '#4F7FD0'], [420, '마스터', '#8A5BC7'], [600, '챌린저', '#E8523F']];
export const tierAt = p => { let i = 0; TIER.forEach((t, k) => { if (p >= t[0]) i = k; }); const n = TIER[i + 1]; return { i, n: TIER[i][1], c: TIER[i][2], from: TIER[i][0], next: n ? n[0] : 0, nn: n ? n[1] : '', p: n ? (p - TIER[i][0]) / (n[0] - TIER[i][0]) : 1 }; };
export const short = u => String(u || '').replace(/[^\w:-]/g, '').slice(0, 10), MAXL = 6;
/** 내 기록에 한 줄 더하기(가장 새것이 앞) */
export function add(log, uid, win, now) { log.unshift([short(uid), win ? 1 : 0, Math.floor(now / 6e4)]); log.length = Math.min(log.length, MAXL); return log; }
export const pack = log => log.slice(0, MAXL).map(q => q[0] + '|' + q[1] + '|' + q[2].toString(36)).join(';').slice(0, 130);
export const open = s => String(s || '').split(';').map(q => q.split('|')).filter(q => q.length === 3 && /^[\w:-]{1,10}$/.test(q[0]) && /^[01]$/.test(q[1]) && /^[0-9a-z]{1,8}$/.test(q[2])).map(q => [q[0], +q[1], parseInt(q[2], 36)]).slice(0, MAXL);
export const fixLog = L => Array.isArray(L) ? L.filter(q => Array.isArray(q) && typeof q[0] === 'string' && Number.isFinite(q[2])).map(q => [q[0].slice(0, 10), q[1] ? 1 : 0, Math.floor(q[2])]).slice(0, MAXL) : [];
/** 나에게 도전한 기록: 순위 줄마다 적힌 최근 대결에서 내 번호를 찾는다. win = 내가 막았나 */
export function against(rows, uid, now, hours = 48) { const me = short(uid), out = []; if (!me) return out; for (const r of rows) if (!r.me) for (const [u, w, m] of open(r.gr)) if (u === me && now / 6e4 - m < hours * 60 && m <= now / 6e4 + 5) out.push({ uid: r.uid, nick: r.nick, win: !w, ts: m * 6e4, bot: 0 }); return out.sort((a, b) => b.ts - a.ts); }
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; };
/** 봇의 도전: 내 단계와 가까운 봇이 하루에 두어 번 찾아온다. 단계 차이로 승부가 정해지고, 언제나 봇이라고 적는다 */
export function botRaids(bots, uid, best, now) {
  const near = bots.filter(b => b.lv >= best * .55 && b.lv <= best * 1.4), out = []; if (!near.length || best < 10) return out; const H = Math.floor(now / 36e5);
  for (let h = H - 35; h <= H; h++) { const s = h32(uid + 'r' + h); if (s % 12) continue; const b = near[h32(uid + 'w' + h) % near.length], ts = h * 36e5 + (s >>> 8) % 36e5; if (ts > now) continue; const p = 1 / (1 + Math.exp(-6 * Math.log(b.lv / best))); out.push({ uid: b.uid, nick: b.nick, win: (h32(uid + 'v' + h) % 1000) / 1000 > p * .8, ts, bot: 1 }); }
  return out.sort((a, b) => b.ts - a.ts);
}
/** 막아 낸 보상: 부품. 하루 다섯 번까지 */
export const DEF_MAX = 5, defPart = part => Math.max(2, Math.round(part * .15));
