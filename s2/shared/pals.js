// 친구 규칙(순수 함수). 서로 가볍게 돕는 놀이라서 부담 주는 장치(접속 압박, 끊김 벌칙, 경쟁 순위)는 넣지 않는다.
// 저장: { v, code, list:[{u, n, bot, at, ok, st, w, lead, g, s, lv, wk, wn}], out:{uid:이름}, cheer:{d, to:[]}, got:{d, from:[]}, pick, wk:{id, base, claim, bots} }
export const PAL_V = 1, MAX_PALS = 30, CHEER_CAP = 5, CHEER_SUGAR = 4, WEEK_OWN = 300, WEEK_MIN = 20;
/** 함께 막기: 파도 합계 → 각설탕. 한 주를 다 채워도 하루 평균 약 14개 */
export const GOALS = [[100, 20], [250, 30], [500, 50]];
/** 하루에 친구로 얻을 수 있는 각설탕의 최대(응원 보내기 + 받기 + 함께 막기 하루 평균) */
export const dayMax = () => CHEER_CAP * CHEER_SUGAR * 2 + Math.ceil(GOALS.reduce((a, g) => a + g[1], 0) / 7);
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }, str = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').slice(0, n);
export const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; };
const AB = 'abcdefghjkmnpqrstuvwxyz23456789';
/** 친구 코드 8글자: 접속 번호에서 정해진다. 거꾸로 번호나 사람을 알아낼 수는 없다 */
export function codeOf(uid) { if (!uid) return ''; let a = h32('pal1' + uid), b = h32('pal2' + uid), o = ''; for (let i = 0; i < 4; i++) { o += AB[a % 31]; a = Math.floor(a / 31); } for (let i = 0; i < 4; i++) { o += AB[b % 31]; b = Math.floor(b / 31); } return o; }
export const cleanCode = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8), showCode = c => c ? (c.slice(0, 4) + '-' + c.slice(4)).toUpperCase() : '';
/** 공개 방 이름(기존 규칙의 rooms/$room: 소문자·숫자·- 24자) */
export const palRoom = code => 'ac2m-pal-' + code;

export function newPals() { return { v: PAL_V, list: [], out: {}, cheer: { d: '', to: [] }, got: { d: '', from: [] }, pick: '', wk: { id: '', base: 0, claim: 0 } }; }
export function ensure(p, blocked = []) {
  if (!p || typeof p !== 'object' || p.v !== PAL_V) p = newPals(); const seen = new Set(), arr = v => Array.isArray(v) ? v.map(q => str(q, 64)).slice(0, 99) : [];
  p.list = (Array.isArray(p.list) ? p.list : []).filter(q => q && typeof q.u === 'string' && q.u && !blocked.includes(q.u) && !seen.has(q.u) && seen.add(q.u)).slice(0, MAX_PALS).map(q => ({ ...snapOf(q), u: str(q.u, 64), n: str(q.n, 12) || '개미', bot: q.bot ? 1 : 0, at: Number(q.at) || 0, ok: q.ok || q.bot ? 1 : 0 }));
  if (!p.out || typeof p.out !== 'object' || Array.isArray(p.out)) p.out = {}; for (const u of blocked) delete p.out[u];
  p.cheer = { d: str(p.cheer?.d, 10), to: arr(p.cheer?.to) }; p.got = { d: str(p.got?.d, 10), from: arr(p.got?.from) }; p.pick = p.list.some(q => q.u === p.pick) ? p.pick : ''; p.wk = { id: str(p.wk?.id, 8), base: int(p.wk?.base, 0, 1e9), claim: int(p.wk?.claim, 0, GOALS.length) }; return p;
}
/** 공개된 모습(단계·성 파도·대표 개미·이번 주 막은 파도)만 고른다. 이상한 값은 안전한 값으로 */
export const snapOf = q => ({ st: int(q.st, 0, 99999), w: int(q.w, 0, 99999), lead: str(q.lead, 24), g: int(q.g, 0, 6), s: int(q.s, 0, 4), lv: int(q.lv, 0, 99), wk: str(q.wk, 8), wn: int(q.wn, 0, WEEK_OWN) });
/** 서버 한 줄 ↔ 모습. 기존 규칙이 허락하는 칸(nick·pts·title·lk·gr 130자·ts)만 쓴다 */
export const packRow = (me, s) => ({ nick: str(me, 12) || '개미', pts: s.st, title: str(s.ttl, 12), lk: Math.min(99, s.lv), gr: JSON.stringify([1, s.w, s.lead, s.g, s.s, s.wk, s.wn]).slice(0, 130) });
export function openRow(r) { let a = []; try { a = JSON.parse(String(r?.gr || '[]')); } catch { /* 예전 줄 */ } if (!Array.isArray(a) || a[0] !== 1) a = [1]; return { n: str(r?.nick, 12) || '개미', ttl: str(r?.title, 12), ts: Number(r?.ts) || 0, ...snapOf({ st: r?.pts, lv: r?.lk, w: a[1], lead: a[2], g: a[3], s: a[4], wk: a[5], wn: a[6] }) }; }

export function add(p, q, now, blocked = []) { if (!q?.u || blocked.includes(q.u)) return '차단한 사람이에요. 설정에서 먼저 풀어 주세요'; if (p.list.some(x => x.u === q.u)) return '이미 친구예요'; if (p.list.length >= MAX_PALS) return '친구는 ' + MAX_PALS + '명까지예요. 한 명을 정리한 뒤 다시 해 주세요'; p.list.push({ ...snapOf(q), u: q.u, n: str(q.n, 12) || '개미', bot: q.bot ? 1 : 0, at: now, ok: q.bot || q.ok ? 1 : 0 }); delete p.out[q.u]; return ''; }
export function drop(p, u) { p.list = p.list.filter(q => q.u !== u); delete p.out[u]; if (p.pick === u) p.pick = ''; return p; }
/** 응원: 친구 한 명에게 하루 한 번. 각설탕은 하루 다섯 번까지만, 그 뒤로는 마음만 전한다. -1 = 이미 보냄 */
export function cheer(p, u, day) { if (p.cheer.d !== day) p.cheer = { d: day, to: [] }; if (!p.list.some(q => q.u === u) || p.cheer.to.includes(u)) return -1; p.cheer.to.push(u); return p.cheer.to.length <= CHEER_CAP ? CHEER_SUGAR : 0; }
export const cheered = (p, u, day) => p.cheer.d === day && p.cheer.to.includes(u), cheerLeft = (p, day) => Math.max(0, CHEER_CAP - (p.cheer.d === day ? p.cheer.to.length : 0));
/** 받은 응원. 같은 친구는 하루 한 번, 하루 다섯 번까지 각설탕 */
export function gotCheer(p, u, day) { if (p.got.d !== day) p.got = { d: day, from: [] }; if (!p.list.some(q => q.u === u) || p.got.from.includes(u)) return -1; p.got.from.push(u); return p.got.from.length <= CHEER_CAP ? CHEER_SUGAR : 0; }

// ── 봇 친구: 혼자 해도 모든 기능을 써 볼 수 있게. 언제나 '봇' 표시가 붙는다
/** 내 단계 둘레에서 천천히 자란다(앞지르거나 재촉하지 않게) */
export function botSnap(id, stage, wave, day, leads) { const k = h32(id + 'k') % 5 - 3, d = h32(id + day) % 2; return snapOf({ st: Math.max(1, stage + k + d), w: Math.max(1, wave + k * 2 + d), lead: leads[h32(id + 'l') % leads.length], g: Math.min(3, 1 + Math.floor(stage / 15)), s: 0, lv: Math.min(99, 2 + stage) }); }
/** 봇이 이번 주에 막은 파도: 하루 두세 개, 일요일 밤까지 최대 20. 봇은 셋까지만 센다(목표는 사람이 채운다) */
export const BOT_COUNT = 3;
export const botWeek = (id, wk, frac) => Math.floor((14 + h32(id + wk) % 7) * Math.min(1, Math.max(0, frac)));
/** 오늘 봇이 응원을 보내는가(사흘에 두 번쯤) */
export const botCheers = (id, day) => h32(id + 'c' + day) % 3 > 0;

// ── 이번 주 함께 막기
export function week(p, wk, wins) { if (p.wk.id !== wk) p.wk = { id: wk, base: wins, claim: 0 }; if (wins < p.wk.base) p.wk.base = wins; return Math.min(WEEK_OWN, wins - p.wk.base); }
export function together(p, wk, wins, frac, blocked = []) { const own = week(p, wk, wins), L = p.list.filter(q => !blocked.includes(q.u) && (q.bot || q.ok)).map(q => ({ u: q.u, n: q.n, bot: q.bot, wn: q.bot ? botWeek(q.u, wk, frac) : q.wk === wk ? q.wn : 0 })); let b = 0; for (const q of L) if (q.bot && ++b > BOT_COUNT) q.wn = 0; const pal = L.reduce((a, q) => a + (q.bot ? 0 : q.wn), 0), bot = L.reduce((a, q) => a + (q.bot ? q.wn : 0), 0), sum = own + pal + bot; return { own, L, sum, pal, bot, next: GOALS[p.wk.claim] || null, can: !!GOALS[p.wk.claim] && sum >= GOALS[p.wk.claim][0] && own >= WEEK_MIN }; }
export function claim(p, t) { if (!t.can) return 0; const n = GOALS[p.wk.claim][1]; p.wk.claim++; return n; }

// ── 도움 개미: 친구의 대표 개미 한 마리가 오늘 내 성을 거든다. 내 가장 좋은 등급보다 한 칸 위까지만 힘을 낸다
export function guard(p, roleOf, top = 0, blocked = []) { const q = p.list.find(x => x.u === p.pick); if (!q || blocked.includes(q.u) || !(q.bot || q.ok) || !q.lead) return null; const role = roleOf(q.lead); return role ? { id: q.lead, role, g: Math.min(q.g, top + 1), s: Math.min(q.s, top > 2 ? 2 : 1), nick: q.n, bot: !!q.bot } : null; }
/** 개미 그림에서 싸움 방식을 읽는다(rush.js 의 ROLE 과 같은 표) */
export const ROLE = { sword: 'cut', scythe: 'cut', fan: 'cut', hammer: 'boom', drill: 'boom', cannon: 'boom', barrel: 'boom', rocket: 'boom', box: 'boom', ship: 'boom', slab: 'boom', bolt: 'zap', battery: 'zap', chip: 'zap', orb: 'zap', staff: 'zap', cloud: 'zap', coin: 'coin', safe: 'coin', basket: 'coin', flask: 'heal', dna: 'heal', umbrella: 'heal', lantern: 'heal', shield: 'heal', ice: 'ice', disc: 'ice', lance: 'spear', bow: 'spear', trident: 'spear', anchor: 'spear', arrow2: 'spear', car: 'spear' };
