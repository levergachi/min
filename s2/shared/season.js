// 오래 즐길 거리 규칙(순수 함수): 오늘 목표 · 주간 놀이 · 여행 지도 · 별 달기/문양/방 숙련/연구 · 엉뚱한 날 · 도전 · 일지 · 새 소식 달력.
// 원칙: 놓쳐도 사라지지 않는다. 돈으로 사는 것과 광고가 없다. 뽑기도 없다(모두 정해진 재료와 결과).
// 저장: 러시 자료 S.sea. 날짜는 한국 시각, 주는 월요일에 바뀐다. 같은 날·같은 주는 누구에게나 같은 내용이다.
const int = (v, lo = 0, hi = 1e9) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; }, obj = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
const h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
export const KST = 324e5, DAY = 864e5, dayNo = now => Math.floor((now + KST) / DAY), weekNo = now => Math.floor((dayNo(now) - 4) / 7), monthNo = now => { const d = new Date(now + KST); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
/** 씨앗이 같으면 언제나 같은 순서 */
export const mix = (n, seed) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = h32(seed * 131 + i * 7 + 11) % (i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };

// ── 세는 것. 새 놀이(성·미션·친구)는 연결됐을 때만 목표로 나온다
export const KINDS = { clear: '러시 단계 깨기', kill: '몬스터 처치', boss: '보스 처치', ult: '떡상 모드 쓰기', dun: '던전 깨기', up: '능력 강화', trip: '원정 다녀오기', fort: '성 대전 이기기', quest: '러시 할 일 해내기', hi: '이웃과 인사', goal: '오늘 목표 마치기' };
const wired = new Set(['clear', 'kill', 'boss', 'ult', 'dun', 'up', 'trip', 'goal']), ALT = { fort: ['kill', 22], quest: ['boss', .35], hi: ['clear', 1] };
export const wire = (...k) => k.forEach(q => KINDS[q] && wired.add(q));
const task = (k, n) => wired.has(k) ? [k, n] : [ALT[k][0], Math.max(1, Math.round(n * ALT[k][1]))], FROM = { dun: 4, trip: 5, quest: 4, fort: 2 };

// ── 저장
export function fresh(now) { return { v: 1, d0: dayNo(now), days: 1, last: dayNo(now), tix: 0, day: { d: dayNo(now), lv: 1, n: {}, got: 0, tk: 0, odd: 0 }, wk: { w0: weekNo(now), n: {}, done: {}, late: 0, ln: {} }, map: { on: monthNo(now), m: {} }, rp: 0, tree: {}, sub: {}, star: [0, 0, 0, 0, 0, 0, 0, 0], eng: {}, wear: [], ms: {}, ch: { w: 0, best: 0, got: 0, h: {} }, rec: {}, log: {}, look: { frame: '', trail: '', plate: '' }, seen: 0 }; }
/** 빠진 칸을 채우고 이상한 값을 바로잡는다. 예전 기록에는 S.sea 만 새로 생긴다 */
export function ensure(S, now) {
  if (!S.sea || typeof S.sea !== 'object' || S.sea.v !== 1) S.sea = fresh(now); const s = S.sea, f = fresh(now), today = dayNo(now), W = weekNo(now);
  for (const k in f) if (s[k] === undefined || s[k] === null || typeof s[k] !== typeof f[k] || Array.isArray(s[k]) !== Array.isArray(f[k])) s[k] = f[k];
  s.d0 = int(s.d0, today - 4000, today + 2); s.last = int(s.last, 0, today + 2); s.days = int(s.days, 1, 4000); s.wk.late = int(s.wk.late, 0, THEMES.length); for (const i in s.log) if (!LOG[i]) delete s.log[i]; else s.log[i] = int(s.log[i], 1, 2); for (const k in s.look) if (!LOOKS.some(q => q[1] === k && q[2] === s.look[k])) s.look[k] = ''; s.tix = int(s.tix, 0, TIX); s.rp = int(s.rp); s.seen = int(s.seen, 0, 9999);
  for (const [o, d] of [[s.day, f.day], [s.wk, f.wk], [s.map, f.map], [s.ch, f.ch], [s.look, f.look]]) for (const k in d) if (typeof o[k] !== typeof d[k] || o[k] === null) o[k] = d[k];
  const nums = (o, ok, hi) => { for (const k in o) if (!ok(k)) delete o[k]; else o[k] = int(o[k], 0, hi); }; nums(s.day.n, k => KINDS[k], 1e9); nums(s.wk.n, k => KINDS[k], 1e9); nums(s.wk.ln, k => KINDS[k], 1e9); s.day.lv = int(s.day.lv, 0, 2); s.wk.w0 = int(s.wk.w0, W - 600, W);
  nums(s.wk.done, k => +k >= 0 && +k < THEMES.length, 999); s.star = Array.from({ length: 8 }, (_, i) => int(s.star[i], 0, STAR_MAX)); nums(s.eng, k => ENG[k], ENG_MAX); s.wear = [...new Set(s.wear.filter(k => s.eng[k]))].slice(0, WEAR); nums(s.ms, k => MS[k], MS_MAX); nums(s.rec, () => true, 1e15);
  for (const t in s.tree) if (!TREE[t] || !TREE[t].pick[s.tree[t]?.[0]] || int(s.tree[t][1]) < 1) delete s.tree[t]; else s.tree[t] = [int(s.tree[t][0], 0, 2), int(s.tree[t][1], 1, NODE)]; for (const t in s.sub) if (!TREE[t] || int(s.sub[t]) < 1) delete s.sub[t]; else s.sub[t] = int(s.sub[t], 1, NODE);
  for (const m in s.map.m) { if (!(+m > 0) || +m > monthNo(now) + 1) { delete s.map.m[m]; continue; } const q = s.map.m[m] = obj(s.map.m[m]); q.n = obj(q.n); nums(q.n, k => KINDS[k], 1e9); q.got = Array.isArray(q.got) ? [...new Set(q.got.map(x => int(x, 0, 99)))] : []; } if (!(s.map.on > 0) || s.map.on > monthNo(now) + 1) s.map.on = monthNo(now); return s;
}
/** 날짜가 바뀌면 부른다(하루에 여러 번 불러도 같다). 쉰 날은 쉬어가기표가 된다 */
export const TIX = 7;
export function roll(S, now) {
  const s = ensure(S, now), d = dayNo(now), W = weekNo(now);
  // 다 해 놓고 받지 못한 보상은 날이나 주가 바뀔 때 저절로 들어온다
  if (s.day.d !== d && !s.day.got && dayDone(S, s.day.d * DAY - KST + 1e3)) { s.day.got = 1; const m = s.map.m[s.map.on]; if (m) m.n.goal = (m.n.goal || 0) + 1; s.wk.n.goal = (s.wk.n.goal || 0) + 1; pay(S, { sugar: LEVELS[s.day.lv].sugar, rp: 1 }); }
  if (s.wk.id !== undefined && s.wk.id < W && s.wk.gw !== s.wk.id) { const id = themeAt(s.wk.id); if (goalOf(id, s.wk.n).ok) { s.wk.gw = s.wk.id; s.wk.done[id] = (s.wk.done[id] || 0) + 1; pay(S, { ...WEEK_RW }); } }
  if (d > s.last) { s.tix = Math.min(TIX, s.tix + Math.max(0, d - s.last - 1) + (s.day.d === s.last && !s.day.got ? 1 : 0)); s.days++; s.last = d; }
  if (s.day.d !== d) s.day = { d, lv: s.day.lv, n: {}, got: 0, tk: 0, odd: 0 }; if (s.wk.id !== W) { s.wk.id = W; s.wk.n = {}; } if (s.ch.w !== W) { if (s.ch.w && s.ch.best) s.ch.h[s.ch.w] = s.ch.best; for (const k of Object.keys(s.ch.h).slice(0, -26)) delete s.ch.h[k]; s.ch.w = W; s.ch.best = 0; s.ch.got = 0; }
  const m = monthNo(now); if (!s.map.m[m]) s.map.m[m] = { n: {}, got: [] }; if (s.map.auto !== m) { s.map.auto = m; const c = s.map.m[s.map.on]; if (!c || !Object.keys(c.n).length || c.got.includes(99)) s.map.on = m; } for (const k in s.map.m) if (+k !== s.map.on && s.map.m[k].got.includes(99)) s.map.m[k].n = {};   // 다 모은 지난 지도는 도장만 남겨 저장을 가볍게
  return s;
}
/** 놀 때마다 한 줄: 오늘·이번 주·고른 지난 놀이·펼친 지도에 함께 쌓인다 */
export function count(S, k, n, now) { if (!KINDS[k] || !(n > 0)) return; const s = roll(S, now), a = (o, z) => { o[z] = (o[z] || 0) + n; }; a(s.day.n, k); a(s.wk.n, k); if (s.wk.late) a(s.wk.ln, k); const m = s.map.m[s.map.on]; if (m) a(m.n, k); }
export function pay(S, r) { for (const k of ['sugar', 'stone', 'cube']) if (r[k]) S[k] = (S[k] || 0) + r[k]; if (r.rp) S.sea.rp += r.rp; return r; }

// ── 1. 오늘 목표: 셋 가운데 둘만 하면 끝. 세 단계 모두 연구 점수는 같다
export const LEVELS = [{ n: '가볍게', m: 5, x: .5, sugar: 20 }, { n: '보통', m: 10, x: 1, sugar: 40 }, { n: '넉넉히', m: 15, x: 1.7, sugar: 60 }], NEED = 2;
const GOAL = [['clear', 1], ['kill', 120], ['boss', 2], ['ult', 2], ['dun', 1], ['up', 4], ['fort', 4], ['quest', 5], ['trip', 1], ['hi', 1]];
export function goals(S, now) { const s = S.sea, d = dayNo(now), st = S.stage || 1, L = GOAL.filter(q => st >= (FROM[q[0]] || 1)).map(q => task(...q)), out = []; for (const i of mix(L.length, d)) { const [k, n] = L[i]; if (out.some(q => q.k === k)) continue; const need = Math.max(1, Math.round(n * LEVELS[s.day.lv].x)), v = s.day.n[k] || 0; out.push({ k, need, v: Math.min(v, need), ok: v >= need }); if (out.length === 3) break; } return out; }
export const dayDone = (S, now) => goals(S, now).filter(q => q.ok).length >= NEED;
export function setLevel(S, lv, now) { const s = roll(S, now); if (s.day.got) return false; s.day.lv = int(lv, 0, 2); return true; }
export function claimDay(S, now) { const s = roll(S, now); if (s.day.got || !dayDone(S, now)) return null; s.day.got = 1; count(S, 'goal', 1, now); return pay(S, { sugar: LEVELS[s.day.lv].sugar, rp: 1 }); }
/** 쉬어가기표: 쉰 날의 보상을 오늘 목표를 마친 뒤 하루 두 장까지 챙긴다 */
export function useTix(S, now) { const s = roll(S, now); if (!s.day.got || s.day.tk >= 2 || s.tix < 1) return null; s.tix--; s.day.tk++; return pay(S, { sugar: 20, rp: 1 }); }
/** 오늘 할 일을 다 했으면 마음 편히 멈추게 해 준다 */
export const enough = S => S.sea.day.got ? { t: '오늘은 여기까지!', s: '중요한 건 다 했어요. 더 놀아도 좋고, 내일 와도 좋아요. 하루 쉬면 쉬어가기표가 쌓여요.' } : null;

// ── 2. 주간 놀이. mod 는 배율(1이 보통). rush: hp 몬스터 체력, n 수, spd 빠르기, gold, xp, dmg 내 공격, rate 내 연사, size 크기, joy 떡상 충전 / fort: hp, dps, brick / dun: hp, rw 보상
export const THEMES = [
  { n: '벚꽃 산책', t: '느긋한 몬스터, 넉넉한 경험치', c: '#E88FB0', rush: { spd: .88, xp: 1.15 }, goal: ['clear', 6] }, { n: '소나기 주간', t: '떡상이 빨리 차요', c: '#4F7FD0', rush: { joy: 1.3 }, goal: ['ult', 9] },
  { n: '왕왕 곰 대회', t: '튼튼한 몬스터가 적게 와요. 골드는 조금 더', c: '#B5733F', rush: { hp: 1.35, n: .74, gold: 1.1 }, goal: ['boss', 9] }, { n: '개미 대이동', t: '약한 몬스터가 우르르', c: '#8A6334', rush: { hp: .72, n: 1.35 }, goal: ['kill', 700] },
  { n: '성벽 축제', t: '성 탑이 신나게 쏴요', c: '#C9503E', fort: { dps: 1.15 }, goal: ['fort', 24] }, { n: '광부의 노래', t: '던전 보상이 늘어요', c: '#5B6B86', dun: { rw: 1.15 }, goal: ['dun', 7] },
  { n: '번개 연습', t: '내 공격이 빨라져요', c: '#E0A21B', rush: { rate: 1.12, hp: 1.06 }, goal: ['clear', 6] }, { n: '달밤 소풍', t: '몬스터가 천천히, 골드는 조금 더', c: '#34406E', rush: { spd: .92, gold: 1.1 }, goal: ['trip', 5] },
  { n: '길 찾기 주간', t: '러시에서 할 일을 많이 해내 보세요', c: '#3FA796', rush: { xp: 1.1 }, goal: ['quest', 24] }, { n: '단단한 주간', t: '모두 튼튼해요. 오래 버텨 봐요', c: '#7A8798', rush: { hp: 1.15, dmg: 1.1 }, fort: { brick: 1.2 }, goal: ['boss', 9] },
  { n: '버섯 잔치', t: '던전 몬스터가 순해져요', c: '#8A5BC7', dun: { hp: .88 }, goal: ['dun', 7] }, { n: '이웃 사촌', t: '서로 인사하는 한 주', c: '#5FC98D', rush: { gold: 1.06 }, goal: ['hi', 6] },
  { n: '한 방 승부', t: '나도 적도 세져요', c: '#D92F43', rush: { dmg: 1.25, hp: 1.12, spd: 1.08 }, goal: ['kill', 700] }, { n: '첫눈 오는 날', t: '모두 살금살금', c: '#8FC4E0', rush: { spd: .85, n: 1.12 }, fort: { hp: .94 }, goal: ['clear', 6] },
  { n: '별똥별 주간', t: '떡상 충전과 경험치가 조금씩', c: '#5E4384', rush: { joy: 1.15, xp: 1.08 }, goal: ['ult', 9] }, { n: '집수리 주간', t: '성 적이 조금 약해요', c: '#A97942', fort: { hp: .9 }, goal: ['fort', 24] }
];
const WEEK_RW = { sugar: 80, stone: 20, rp: 2 };
/** 16주에 한 바퀴. 바퀴마다 순서가 다르고, 같은 놀이가 이어서 나오지 않는다 */
export function themeAt(w) { const N = THEMES.length, c = Math.floor(w / N), a = mix(N, c + 5); if (a[0] === mix(N, c + 4)[N - 1]) a.push(a.shift()); return a[((w % N) + N) % N]; }
const goalOf = (i, n) => { const [k, m] = task(...THEMES[i].goal); return { k, need: m, v: Math.min(n[k] || 0, m), ok: (n[k] || 0) >= m }; };
export function week(S, now) { const s = S.sea, w = weekNo(now), id = themeAt(w); return { w, id, ...THEMES[id], goal: goalOf(id, s.wk.n), got: s.wk.gw === w, left: 7 - ((dayNo(now) - 4) % 7 + 7) % 7 }; }
export function claimWeek(S, now) { const s = roll(S, now), q = week(S, now); if (q.got || !q.goal.ok) return null; s.wk.gw = q.w; s.wk.done[q.id] = (s.wk.done[q.id] || 0) + 1; return pay(S, { ...WEEK_RW }); }
/** 놓친 주: 시작한 뒤 지나간 놀이 가운데 아직 못 한 것. 언제든 하나씩 다시, 보상도 같다 */
export function missed(S, now) { const s = S.sea, W = weekNo(now), seen = new Set(); for (let w = Math.max(s.wk.w0, W - 60); w < W; w++) seen.add(themeAt(w)); return [...seen].filter(i => !s.wk.done[i] && i !== themeAt(W)); }
export function startLate(S, i, now) { const s = roll(S, now); if (!missed(S, now).includes(i)) return false; s.wk.late = i + 1; s.wk.ln = {}; return true; }
export const late = S => S.sea.wk.late ? { id: S.sea.wk.late - 1, ...THEMES[S.sea.wk.late - 1], goal: goalOf(S.sea.wk.late - 1, S.sea.wk.ln) } : null;
export function claimLate(S, now) { const s = roll(S, now), q = late(S); if (!q || !q.goal.ok) return null; s.wk.done[q.id] = 1; s.wk.late = 0; s.wk.ln = {}; return pay(S, { ...WEEK_RW }); }

// ── 3. 여행 지도: 달마다 새 지도 한 장, 아홉 곳. 달이 지나도 지도는 남고 언제든 다시 펼친다
export const MAPS = [
  ['눈꽃 역', '#8FC4E0', ['첫 기차', '눈사람 광장', '군밤 가게', '얼음 호수', '종탑', '털실 골목', '온천 마을', '별 보는 언덕', '새해 등대']], ['등불 골목', '#E0A21B', ['만두 가게', '붉은 다리', '연날리기 터', '북소리 마당', '찻집', '비밀 계단', '물레방아', '엽서 우체국', '달맞이 누각']],
  ['새싹 숲', '#5FC98D', ['이슬 풀밭', '나비 정거장', '딸기밭', '도토리 창고', '개울 돌다리', '메아리 바위', '버들 그네', '꿀벌 학교', '큰 나무 문']], ['벚꽃 운하', '#E88FB0', ['꽃잎 선착장', '종이배 가게', '솜사탕 다리', '그림 벽', '악기 골목', '분수 시계', '비누방울 뜰', '노을 카페', '꽃비 전망대']],
  ['장난감 언덕', '#E8523F', ['태엽 성문', '블록 계단', '팽이 광장', '목마 들판', '인형 병원', '구슬 폭포', '기차 터널', '풍선 가게', '거인 놀이방']], ['파도 마을', '#3C79C4', ['조개 시장', '등대 섬', '모래성 대회', '해먹 숲', '보물 동굴', '돌고래 만', '빙수 가게', '낡은 난파선', '산호 정원']],
  ['해바라기 들', '#E0A21B', ['원두막', '수박밭', '반딧불 길', '매미 숲', '소나기 처마', '밀짚 허수아비', '풍차', '시골 역', '은하수 평상']], ['구름 시장', '#7A8FC0', ['열기구 터', '구름 빵집', '무지개 미끄럼', '바람개비 언덕', '번개 공방', '깃털 침대', '하늘 우체통', '종이비행기 길', '해 뜨는 문']],
  ['단풍 산길', '#C9703E', ['낙엽 산책로', '밤송이 고개', '산장 난로', '다람쥐 은행', '돌탑 길', '출렁다리', '약수터', '억새 들판', '노을 봉우리']], ['호박 장터', '#8A5BC7', ['호박 등불', '사탕 가게', '가면 골목', '마녀 솥', '고양이 지붕', '거울 방', '보름달 마당', '박쥐 우편', '유령 무도회']],
  ['안개 도서관', '#5B6B86', ['회전 계단', '속삭이는 책장', '잉크 연못', '지도 방', '부엉이 창구', '거미줄 다락', '모래시계 홀', '비밀 서가', '마지막 쪽']], ['불빛 시청', '#C9503E', ['트리 광장', '선물 공장', '썰매 언덕', '벽난로 가게', '눈송이 공방', '합창 무대', '코코아 노점', '편지 창고', '불꽃 시계탑']]
];
const STOP = [['clear', 9], ['kill', 1200], ['boss', 12], ['dun', 10], ['ult', 14], ['fort', 45], ['trip', 8], ['quest', 36], ['goal', 9]];
export function mapOf(S, m) { const q = S.sea.map.m[m] || { n: {}, got: [] }, M = MAPS[m % 12], o = mix(9, m), seen = {}; const stops = M[2].map((n, i) => { let [k, need] = task(...STOP[o[i]]); if (seen[k]) need = Math.round(need * 1.5); seen[k] = 1; const v = q.n[k] || 0; const got = q.got.includes(i); return { i, n, k, need, v: got ? need : Math.min(v, need), ok: got || v >= need, got }; }); const lines = [0, 1, 2].map(r => { const L = stops.slice(r * 3, r * 3 + 3); return { r, ok: L.every(x => x.got), got: q.got.includes(10 + r) }; }); return { m, n: M[0], c: M[1], y: Math.floor(m / 12), mo: m % 12 + 1, stops, lines, full: stops.every(x => x.got), got: q.got.includes(99), done: stops.filter(x => x.got).length }; }
export const maps = S => Object.keys(S.sea.map.m).map(Number).sort((a, b) => b - a);
export function openMap(S, m, now) { const s = roll(S, now); if (!s.map.m[m]) return false; s.map.on = m; return true; }
/** 도장 찍기: 다 된 곳을 한꺼번에. 한 줄이 끝나면 작은 선물, 다 모으면 지도 액자 */
export function stamp(S, m, now) { const s = roll(S, now), q = s.map.m[m]; if (!q) return null; const r = { sugar: 0, stone: 0, rp: 0, n: 0, full: false }; for (const x of mapOf(S, m).stops) if (x.ok && !x.got) { q.got.push(x.i); r.n++; r.sugar += 5; } for (const l of mapOf(S, m).lines) if (l.ok && !l.got) { q.got.push(10 + l.r); r.sugar += 25; r.stone += 10; } if (mapOf(S, m).full && !q.got.includes(99)) { q.got.push(99); r.sugar += 60; r.rp += 2; r.full = true; } return r.sugar ? pay(S, r) : null; }

// ── 4-1. 별 달기: 부위마다 별 다섯. 같은 부위의 남는 최고 등급 장비가 재료(다른 부위는 두 개가 하나 몫). 장비를 바꿔도 별은 부위에 남는다
export const STAR_MAX = 5, STAR = [{ dup: 1, stone: 100, cube: 5 }, { dup: 1, stone: 200, cube: 10 }, { dup: 1, stone: 400, cube: 20 }, { dup: 2, stone: 700, cube: 35 }, { dup: 2, stone: 1100, cube: 50 }];
/** ctx = { gear:[{id,i,g,l}], eq:[장착 id 8칸], slot: 장비번호→부위, best: 최고 등급(6) } */
export function starPlan(S, k, ctx) {
  const lv = S.sea.star[k] | 0, best = ctx.best ?? 6; if (lv >= STAR_MAX) return { max: true, ok: false, use: [] }; const c = STAR[lv], on = ctx.gear.find(x => x.id === ctx.eq[k]), free = ctx.gear.filter(x => x.g >= best && !x.l && !ctx.eq.includes(x.id)), same = free.filter(x => ctx.slot(x.i) === k), oth = free.filter(x => ctx.slot(x.i) !== k), use = same.slice(0, c.dup); let miss = c.dup - use.length;
  while (miss > 0 && oth.length >= 2) { use.push(oth.shift(), oth.shift()); miss--; } const top = !!on && on.g >= best; return { lv, ...c, top, use: use.map(x => x.id), miss, ok: top && !miss && (S.stone || 0) >= c.stone && (S.cube || 0) >= c.cube };
}
export function addStar(S, k, ctx) { const p = starPlan(S, k, ctx); if (!p.ok) return null; S.stone -= p.stone; S.cube -= p.cube; S.sea.star[k]++; return p.use; }
// ── 4-2. 문양: 열두 개를 새기고 세 개를 골라 단다. 언제든 바꿔 달 수 있다
export const ENG_MAX = 5, WEAR = 3, ENG = {
  bull: { n: '황소 문양', k: 'atk', v: .4, t: '공격력', s: 0 }, wall: { n: '성벽 문양', k: 'hp', v: .4, t: '체력', s: 0 }, wind: { n: '바람 문양', k: 'spd', v: .6, t: '이동속도', s: 0 }, clover: { n: '네잎 문양', k: 'crit', v: .4, t: '치명타 확률', s: 1 }, moon: { n: '달 문양', k: 'boss', v: 1.6, t: '보스 피해', s: 1 }, candle: { n: '캔들 문양', k: 'xp', v: 1.2, t: '경험치', s: 1 },
  honey: { n: '꿀단지 문양', k: 'gold', v: 1.2, t: '골드', s: 2 }, paw: { n: '발자국 문양', k: 'pet', v: 1.4, t: '동료·펫 피해', s: 2 }, leaf: { n: '새잎 문양', k: 'regen', v: .04, t: '체력 재생', s: 2 }, clock: { n: '시계 문양', k: 'cd', v: .5, t: '기술 대기 감소', s: 3 }, feather: { n: '깃털 문양', k: 'dodge', v: .4, t: '회피', s: 3 }, star: { n: '별빛 문양', k: 'ult', v: 1.4, t: '떡상 충전', s: 3 }
}, ESET = [['첫걸음', 14], ['날카로움', 27], ['살림꾼', 45], ['꿈결', 75]];
export const engCost = l => ({ stone: Math.round(60 * (l + 1) ** 1.6), cube: 2 * (l + 1) });
export const engOpen = (S, k) => S.sea.days >= ESET[ENG[k].s][1];
export function engrave(S, k) { const l = S.sea.eng[k] | 0, c = engCost(l); if (!ENG[k] || !engOpen(S, k) || l >= ENG_MAX || (S.stone || 0) < c.stone || (S.cube || 0) < c.cube) return null; S.stone -= c.stone; S.cube -= c.cube; S.sea.eng[k] = l + 1; if (S.sea.wear.length < WEAR && !S.sea.wear.includes(k)) S.sea.wear.push(k); return c; }
export function wear(S, k) { const a = S.sea.wear, i = a.indexOf(k); if (i >= 0) { a.splice(i, 1); return true; } if (!S.sea.eng[k] || a.length >= WEAR) return false; a.push(k); return true; }
// ── 4-3. 방 숙련: 끝까지 키운 방을 강화석으로 다듬는다
export const MS_MAX = 10, MS = { mine: '설탕 광산', farm: '버섯 농장', camp: '원정 캠프', lab: '연구소', smith: '대장간', play: '놀이방', queen: '여왕의 방' }, ROOM_TOP = 60, msCost = l => Math.round(120 * 1.2 ** l);
export function master(S, k, room) { const l = S.sea.ms[k] | 0, c = msCost(l); if (!MS[k] || room < ROOM_TOP || l >= MS_MAX || (S.stone || 0) < c) return 0; S.stone -= c; S.sea.ms[k] = l + 1; return c; }
// ── 4-4. 연구: 층마다 셋 중 하나를 고른다. 되돌리기는 언제나 무료. 60일부터는 살림 연구를 곁들일 수 있다
export const NODE = 3, SUB_DAY = 60, TREE = [
  { n: '첫 번째 책장', from: 4, c: 2, pick: [['매서운 턱', 'atk', 1.1, '공격력'], ['두꺼운 껍질', 'hp', 1.1, '체력'], ['가계부 쓰기', 'gold', 2, '골드']] }, { n: '두 번째 책장', from: 18, c: 4, pick: [['협공 훈련', 'atk', 1.1, '공격력'], ['버티기 훈련', 'hp', 1.1, '체력'], ['빠른 공부', 'xp', 2, '경험치']] },
  { n: '세 번째 책장', from: 39, c: 6, pick: [['급소 지도', 'atk', 1.1, '공격력'], ['든든한 끼니', 'hp', 1.1, '체력'], ['떡상 달력', 'ult', 3, '떡상 충전']] }, { n: '맨 위 책장', from: 81, c: 10, pick: [['여왕의 검술', 'atk', 1.1, '공격력'], ['여왕의 방패', 'hp', 1.1, '체력'], ['여왕의 시계', 'cd', 1, '기술 대기 감소']] }];
export function study(S, t, i) { const T = TREE[t], s = S.sea, c = s.tree[t]; if (!T || !T.pick[i] || s.days < T.from || (c && c[0] !== i) || (c && c[1] >= NODE) || (t > 0 && !s.tree[t - 1]) || s.rp < T.c) return false; s.rp -= T.c; s.tree[t] = [i, (c ? c[1] : 0) + 1]; return true; }
export function studySub(S, t) { const T = TREE[t], s = S.sea, l = s.sub[t] || 0; if (!T || s.days < SUB_DAY || !s.tree[t] || s.tree[t][0] === 2 || s.tree[t][1] < NODE || l >= NODE || s.rp < T.c) return false; s.rp -= T.c; s.sub[t] = l + 1; return true; }
export function resetTree(S) { const s = S.sea; let n = 0; for (const t in s.tree) n += TREE[t].c * s.tree[t][1]; for (const t in s.sub) n += TREE[t].c * s.sub[t]; s.rp += n; s.tree = {}; s.sub = {}; return n; }

/** 모든 성장의 합. 공격력·체력은 35%를 넘지 않는다. 값은 소수(0.1 = 10%), 러시 meta() 의 같은 이름에 더한다. atk·hp 는 마지막에 (1+값)을 곱한다 */
export const CAP = .35;
export function bonus(S) {
  const s = S.sea, b = { atk: 0, hp: 0 }; if (!s) return b; const add = (k, v) => { b[k] = (b[k] || 0) + v; }, sum = o => Object.values(o || {}).reduce((a, x) => a + (x | 0), 0), both = (s.star || []).reduce((a, x) => a + (x | 0), 0) * .0025 + sum(s.eng) * .0008 + sum(s.ms) * .001; add('atk', both); add('hp', both);
  for (const t in s.tree || {}) { const p = TREE[t]?.pick[s.tree[t][0]]; if (p) add(p[1], p[2] * s.tree[t][1] / 100); } for (const t in s.sub || {}) { const p = TREE[t].pick[2]; add(p[1], p[2] * s.sub[t] / 100); } for (const k of s.wear || []) if (ENG[k]) add(ENG[k].k, ENG[k].v * (s.eng[k] | 0) / 100);
  b.atk = Math.min(CAP, b.atk); b.hp = Math.min(CAP, b.hp); return b;
}

// ── 6. 오늘의 엉뚱한 규칙: 하고 싶을 때만 켜는 한 판. 하루 한 번 작은 선물
export const ODD = [   // hp·n·spd·dmg 는 적, atk·me(내 체력)·rate·pet·mag 는 나
  [8, '튼튼 나라', '아주 튼튼한 몬스터가 적게 와요', { hp: 1.7, n: .58 }], [8, '콩알 나라', '약한 몬스터가 잔뜩 몰려와요', { hp: .55, n: 1.6 }], [8, '달 위에서', '모두 둥실둥실 느려요', { spd: .75 }], [8, '성질 급한 날', '모두 1.25배 빨라요', { spd: 1.25 }],
  [22, '떡상 잔치', '떡상이 두 배로 차요', { joy: 2, hp: 1.2 }], [22, '유리 대포', '공격은 두 배, 체력은 절반', { atk: 2, me: .5, hp: 1.25 }], [22, '솜방망이', '적도 나도 살살 때려요', { atk: .7, dmg: .5 }], [22, '속사포', '정신없이 쏘는 대신 조금 약해요', { rate: 1.6, atk: .75 }],
  [51, '친구랑 산책', '동료가 두 배로 세고 나는 살살', { pet: 2, atk: .7 }], [51, '돌부처', '체력은 두 배, 공격은 조금 약해요', { me: 2, atk: .8 }], [51, '자석 인간', '구슬이 멀리서도 날아와요', { mag: 4, hp: 1.1 }], [51, '공부하는 날', '카드를 훨씬 자주 골라요', { xp: 1.8, hp: 1.35 }],
  [99, '떡상 쉬는 날', '떡상이 천천히 차는 대신 공격이 세요', { joy: .4, atk: 1.35 }], [99, '금빛 들판', '골드가 조금 더 나오고 적이 아파요', { gold: 1.15, dmg: 1.25 }], [99, '느긋한 거인', '두 배로 튼튼하지만 느릿느릿', { hp: 1.9, spd: .85, n: .75 }], [99, '모 아니면 도', '나도 적도 아주 세게 때려요', { atk: 1.6, dmg: 1.7 }]];
export function odd(S, now) { const L = ODD.filter(q => S.sea.days >= q[0]); if (!L.length) return null; const q = L[h32(dayNo(now) * 97 + 5) % L.length]; return { n: q[1], t: q[2], mod: q[3], id: ODD.indexOf(q), got: !!S.sea.day.odd }; }
export function oddDone(S, now) { const s = roll(S, now); if (s.day.odd || !odd(S, now)) return null; s.day.odd = 1; return pay(S, { sugar: 10 }); }
/** 주간 놀이 + (켰다면) 엉뚱한 규칙을 곱한 배율 */
export function mods(S, now, area = 'rush', oddOn = false) { const m = { ...(THEMES[themeAt(weekNo(now))][area] || {}) }; if (oddOn && area === 'rush') { const o = odd(S, now); if (o) for (const k in o.mod) m[k] = (m[k] ?? 1) * o.mod[k]; } return m; }
// 주간 도전: 모두 같은 카드 다섯 장·같은 직업·같은 씨앗. 겨루는 상대는 지난주의 나
const DECK = [['꾸준한 정석', 'value', ['VOO', 'QQQ', 'SPY', 'TLT', 'SCHD']], ['번개 공장', 'chart', ['SOXL', 'NVDA', 'MSFT', 'GOOGL', 'QLD']], ['펑펑 폭죽', 'chart', ['TMF', 'RKLB', 'SPY', 'VOO', 'JEPI']], ['느긋한 배당', 'divi', ['SCHD', 'JEPI', 'JEPQ', 'GLD', 'TLT']], ['속도광', 'scalp', ['TSLA', 'QLD', 'QQQ', 'UPRO', 'GLD']], ['세 배의 심장', 'lever', ['UPRO', 'SOXL', 'TMF', 'QQQ', 'VOO']], ['철벽 수비', 'value', ['SGOV', 'TLT', 'SPY', 'GLD', 'VOO']], ['구름과 번개', 'chart', ['MSFT', 'GOOGL', 'NVDA', 'QQQ', 'JEPI']]];
export function challenge(S, now) { const w = weekNo(now), d = DECK[mix(DECK.length, Math.floor(w / 8) + 3)[w % 8]], s = S.sea, h = Object.values(s.ch.h || {}), past = Math.max(0, ...h); return { w, n: d[0], job: d[1], cards: [...d[2]], seed: h32(w * 7919), stage: Math.max(1, Math.round((S.stage || 1) * .8)), best: s.ch.w === w ? s.ch.best : 0, past, got: !!s.ch.got }; }
/** 점수 = 버틴 시간(초)×10 + 처치. 도전을 마치기만 해도 보상은 한 번 받는다 */
export const chScore = r => Math.round((r.t || 0) * 10 + (r.kills || 0) * 10 + (r.win ? 500 : 0));
export function chDone(S, r, now) { const s = roll(S, now), n = chScore(r), c = challenge(S, now), up = n > c.best, record = n > c.past && c.past > 0; if (up) s.ch.best = n; const first = !s.ch.got; if (first) { s.ch.got = 1; pay(S, { sugar: 40, rp: 1 }); } return { n, up, record, first }; }
/** 내 기록장. 어제의 나와만 견준다 */
export const RECS = { dmg: '한 판 최고 피해', kill: '한 판 최다 처치', fast: '가장 빠른 보스 처치(초)', combo: '최고 연속 처치', wave: '예전 성 최고 파도', duel: '성 대전 최고 단계' };
export function record(S, k, v) { if (!RECS[k] || !(v > 0)) return false; const o = S.sea.rec[k] || 0, better = !o || (k === 'fast' ? v < o : v > o); if (better) S.sea.rec[k] = Math.round(v); return better && !!o; }

// ── 모습만 바뀌는 것. 능력치 없음
export const LOOKS = [[2, 'frame', 'leaf', '새싹 테두리'], [10, 'trail', 'dust', '흙먼지 발자국'], [21, 'plate', 'wood', '나무 명패'], [33, 'frame', 'wave', '물결 테두리'], [48, 'trail', 'petal', '꽃잎 발자국'], [57, 'plate', 'stone', '돌 명패'], [63, 'frame', 'candle', '캔들 테두리'], [69, 'trail', 'spark', '반짝이 발자국'], [87, 'plate', 'honey', '꿀빛 명패'], [93, 'frame', 'snow', '눈꽃 테두리'], [105, 'trail', 'note', '음표 발자국'], [111, 'plate', 'night', '밤하늘 명패'], [117, 'frame', 'crown', '왕관 테두리'], [123, 'trail', 'star', '별 발자국'], [129, 'plate', 'ruby', '붉은 명패'], [135, 'frame', 'flame', '불꽃 테두리'], [141, 'trail', 'cloud', '구름 발자국'], [147, 'plate', 'forest', '숲 명패'], [153, 'frame', 'moon', '달무리 테두리'], [159, 'trail', 'bubble', '비눗방울 발자국'], [165, 'plate', 'sky', '하늘 명패'], [168, 'frame', 'rainbow', '무지개 테두리'], [171, 'trail', 'leafy', '낙엽 발자국'], [174, 'plate', 'gold', '황금 명패'], [177, 'frame', 'galaxy', '은하수 테두리'], [180, 'plate', 'queen', '여왕의 명패']];
export function setLook(S, kind, id) { const q = LOOKS.find(x => x[1] === kind && x[2] === id); if (id && (!q || S.sea.days < q[0])) return false; if (!(kind in S.sea.look)) return false; S.sea.look[kind] = id || ''; return true; }

// ── 주식개미 일지: 사흘마다 한 쪽(함께한 날 기준). 답은 이야기만 바꾸고 보상은 같다
export const LOG = [
  ['젖은 지도', '비가 갠 아침, 굴 입구에서 젖은 지도 한 장을 주웠다. 한가운데에 "모두의 시장"이라고 적혀 있었다.', '바로 떠나 보자', '우선 말리자'], ['첫 이웃', '옆 굴의 두더지가 삽을 빌려 달라고 했다. 돌려줄 땐 삽자루에 리본이 묶여 있었다.', '리본을 달아 둔다', '다시 두더지에게 준다'], ['곰의 발자국', '눈 위에 커다란 발자국이 찍혔다. 하락장 곰대장이 근처까지 내려온 모양이다.', '따라가 본다', '굴을 단단히 막는다'],
  ['여왕의 부탁', '여왕님은 창고 열쇠를 건네며 말했다. "많이 모으는 것보다 오래 가는 게 어렵단다."', '열쇠를 목에 건다', '벽에 걸어 둔다'], ['꺼진 등대', '시장 가는 길의 등대가 꺼져 있었다. 등대지기는 기름이 아니라 말동무가 떨어졌다고 했다.', '밤새 이야기한다', '노래를 불러 준다'], ['시장 도착', '드디어 시장에 닿았다. 가게마다 가격표 대신 작은 촛불이 켜져 있었다.', '붉은 촛불을 산다', '푸른 촛불을 산다'],
  ['흔들리는 저울', '저울 가게 주인은 저울이 매일 흔들린다고 투덜댔다. 그래도 저울을 버린 날은 하루도 없었다.', '저울을 고쳐 준다', '옆에서 함께 본다'], ['유령의 가방', '물림 유령이 무거운 가방을 끌고 간다. 안에는 오래된 영수증뿐이었다.', '가방을 들어 준다', '하나씩 버리자고 한다'], ['길어진 겨울', '겨울이 길어지자 몇몇 가게가 문을 닫았다. 빵집만은 새벽마다 불을 켰다.', '빵집 일을 돕는다', '빵을 나눠 준다'],
  ['곰대장의 편지', '뜻밖에도 곰대장에게서 편지가 왔다. "나도 사실은 추운 게 싫다."', '답장을 쓴다', '담요를 보낸다'], ['무너진 다리', '강을 건너던 다리가 무너졌다. 개미들은 서로의 허리를 붙잡아 새 다리가 되었다.', '맨 앞에 선다', '한가운데를 맡는다'], ['잠든 용광로', '대장간 불이 꺼졌다. 장인은 "불도 가끔 쉬어야 오래 탄다"며 코를 골았다.', '함께 낮잠을 잔다', '불씨를 지킨다'],
  ['두 갈래 길', '빠른 길에는 가시가, 느린 길에는 꽃이 있었다. 표지판에는 둘 다 "시장"이라고 적혀 있다.', '가시 길로 간다', '꽃길로 간다'], ['거꾸로 시계', '거꾸로 가는 시계를 파는 상인을 만났다. 지난 선택이 보이지만 바꿀 수는 없다고 했다.', '한 번 들여다본다', '정중히 사양한다'], ['박쥐왕의 연회', '박쥐왕이 연회에 초대했다. 음식은 훌륭했지만 의자가 모두 거꾸로 매달려 있었다.', '매달려 먹는다', '도시락을 꺼낸다'],
  ['사라진 여왕', '어느 날 여왕님이 자리에 없었다. 찾고 보니 텃밭에서 콩을 심고 계셨다.', '콩을 함께 심는다', '모른 척해 드린다'], ['종이 왕국', '모든 것이 영수증으로 된 마을을 지났다. 비가 오면 온 마을이 우산을 쓴다.', '우산을 접어 준다', '배를 접어 띄운다'], ['거인의 자장가', '금리 거인이 잠을 못 이룬다. 발을 구를 때마다 온 시장이 흔들렸다.', '자장가를 부른다', '양을 세어 준다'],
  ['유리 온실', '온실에서는 꽃이 하루 만에 핀다. 정원사는 하루 만에 지는 것도 여기뿐이라고 했다.', '씨앗을 얻는다', '한 송이만 본다'], ['잃어버린 막내', '행렬 끝의 막내가 보이지 않았다. 모두가 걸음을 멈추고 이름을 불렀다.', '왔던 길로 돌아간다', '등불을 높이 든다'], ['군주의 외상 장부', '마진콜 군주의 장부에는 이름만 가득했다. 마지막 장에는 자기 이름이 적혀 있었다.', '장부를 덮어 준다', '이름을 지워 준다'],
  ['봄이 오는 소리', '얼음 밑에서 물소리가 났다. 아무도 먼저 말하지 않았지만 모두 웃고 있었다.', '얼음에 귀를 댄다', '모두를 깨운다'], ['새 간판', '문 닫았던 가게들이 하나둘 간판을 달았다. 빵집 옆에는 두더지네 삽 가게가 생겼다.', '삽을 하나 산다', '간판을 닦아 준다'], ['곰과의 바둑', '곰대장과 바둑을 두었다. 그는 "나는 늘 다시 온다"고 했고 우리는 "우리도 늘 있다"고 했다.', '한 판 더 둔다', '차를 따라 준다'],
  ['별자리 은행', '밤하늘에 별로 된 은행이 있다고 한다. 이자는 하룻밤에 별똥별 하나.', '소원을 맡긴다', '구경만 한다'], ['오래된 사진', '창고에서 첫날의 사진을 찾았다. 굴은 작았고, 우리는 지금보다 더 크게 웃고 있었다.', '벽에 건다', '주머니에 넣는다'], ['끝없는 계단', '전망대 계단은 끝이 없어 보였다. 뒤를 돌아보니 이미 구름 위였다.', '더 올라간다', '여기서 쉰다'],
  ['여왕의 시험', '여왕님이 물었다. "가장 센 개미와 가장 오래 걸은 개미 가운데 누구를 대장으로 삼겠느냐?"', '오래 걸은 개미', '함께 걸은 모두'], ['지도의 뒷면', '젖은 지도의 뒷면에는 작은 글씨가 있었다. "여기까지 온 당신의 발자국이 지도입니다."', '새 길을 그린다', '다음 사람에게 준다'], ['모두의 시장', '시장 한가운데에 우리 굴의 깃발이 섰다. 내일도 가격은 흔들리고, 우리는 또 문을 연다.', '깃발을 흔든다', '문을 활짝 연다']
];
export const logDay = i => 3 + i * 6 - (i > 0 && i < 6 ? i * 3 : 0) + (i >= 6 ? -15 : 0);
export function readLog(S, i, a) { if (!LOG[i] || S.sea.days < logDay(i) || S.sea.log[i]) return null; S.sea.log[i] = a ? 2 : 1; return pay(S, { sugar: 15 }); }

// ── 새 소식 달력: 함께한 날에 따라 무엇이 새로 열리나. 단계로 열리는 것은 STAGE_OPEN
export const STAGE_OPEN = [[2, '설탕 광산'], [3, '던전·버섯 농장'], [4, '코인 해적선·원정'], [5, '전직·동료 한 자리'], [6, '연구소'], [7, '세력의 소굴'], [8, '대장간'], [9, '놀이방'], [10, '신화의 신전·동료 한 자리'], [12, '여왕의 방'], [15, '직업 각성'], [20, '동료 다섯 번째 자리']];
export const OPEN = { goal: 1, odd: 8, week: 2, map: 3, tree: 4, chal: 6, star: 12, eng: 14, ms: 16 };
export const NEWS = [[1, '오늘 목표', '셋 중 둘만 하면 끝이에요', 'day'], [2, '주간 놀이', '주마다 규칙이 조금 달라져요', 'week'], [3, '여행 지도', '달마다 아홉 곳을 여행해요', 'map'], [4, '연구 책장', '셋 중 하나를 골라요', 'grow'], [8, '엉뚱한 규칙 네 가지', '하고 싶은 날에만 켜요', 'day'], [12, '별 달기', '남는 최고 장비로 별을 달아요', 'grow'], [14, '첫걸음 문양', '새기고 골라 달아요', 'grow'], [16, '방 숙련', '다 키운 방을 다듬어요', 'grow'], [18, '두 번째 책장', '새 연구가 열려요', 'grow'], [22, '엉뚱한 규칙 네 가지 더', '떡상 잔치, 유리 대포…', 'day'], [27, '날카로움 문양', '세 가지가 늘어나요', 'grow'], [39, '세 번째 책장', '새 연구가 열려요', 'grow'], [45, '살림꾼 문양', '세 가지가 늘어나요', 'grow'], [51, '엉뚱한 규칙 네 가지 더', '친구랑 산책, 자석 인간…', 'day'], [60, '곁들이는 연구', '살림 연구를 하나 더', 'grow'], [75, '꿈결 문양', '세 가지가 늘어나요', 'grow'], [81, '맨 위 책장', '마지막 연구가 열려요', 'grow'], [99, '엉뚱한 규칙 네 가지 더', '금빛 들판, 모 아니면 도…', 'day'], 
  ...LOOKS.map(q => [q[0], q[3], '모습만 바뀌어요', 'look']), ...LOG.map((q, i) => [logDay(i), '일지 ' + (i + 1) + '쪽 · ' + q[0], '주식개미 이야기', 'log'])].sort((a, b) => a[0] - b[0]);
export const news = (S, from = S.sea.seen) => NEWS.filter(q => q[0] > from && q[0] <= S.sea.days), nextNews = S => NEWS.find(q => q[0] > S.sea.days) || null, sawNews = S => { S.sea.seen = S.sea.days; };

/** 모의 계산용: 하루 평균 수입(하루 플레이 분). 30분이면 목표 매일·주간·지도·도전·일지를 모두 챙긴다고 본다 */
export function dailyIncome(min = 30) { const lv = min >= 25 ? 2 : min >= 9 ? 1 : 0, wk = min >= 9 ? 1 : .6, mp = min >= 25 ? 1 : min >= 9 ? .7 : .35; return { sugar: Math.round(LEVELS[lv].sugar + 5 + (WEEK_RW.sugar * wk + 40) / 7 + (9 * 5 + 75 + 60) * mp / 30 + 15 / 6), stone: +(WEEK_RW.stone * wk / 7 + 30 * mp / 30).toFixed(1), cube: 0, rp: +(1 + (2 * wk + 1) / 7 + 2 * mp / 30).toFixed(2) }; }
