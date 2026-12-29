// 러시의 도시 작전. 넓은 거리에서 거점 셋을 하나씩 차지하고, 본사 앞 광장에서 대장과 싸운다.
// 적은 몇 명뿐이고 저마다 하는 일(ROLE)이 다르다. 한 무리를 없앨 때마다 레벨이 오른다. 난장판은 대장 칸이 깨질 때와 경보 발판을 밟았을 때만 잠깐.
// 화면(DOM)은 모른다. rush.js 가 io 로 알려 주는 것만 쓴다(시험: tests/city.test.mjs).
const TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a, b) => Math.min(b, Math.max(a, v));
export const W = 700, H = 1230, COLS = [-440, 0, 440], ROWS = [760, 310, -140], GATE = -345, PLAZA = { x: 0, y: -745, w: 430, h: 380 }, START = [0, 1130];

/** hp 는 대장 체력 자의 몇 배 · sp 걸음 · from 처음 나오는 단계 · say 처음 만났을 때 한 줄 */
export const ROLE = {
  grunt: { n: '졸병', hp: .032, sp: 74, from: 1, c: '#8A5A34', say: '하나씩 끌어내서 잡아요' },
  shield: { n: '방패병', hp: .05, sp: 58, from: 2, c: '#4F7FD0', say: '구르기로 부딪치면 방패가 깨져요' },
  snipe: { n: '저격수', hp: .024, sp: 50, from: 3, c: '#E4482E', say: '빨간 줄이 보이면 건물 뒤로 숨어요' },
  bomb: { n: '폭탄병', hp: .02, sp: 108, from: 4, c: '#F28537', say: '다른 적 옆에서 터지게 끌고 가요' },
  dash: { n: '돌진병', hp: .046, sp: 60, from: 5, c: '#8A5BC7', say: '건물에 박게 하면 기절해요' },
  heal: { n: '치료병', hp: .03, sp: 62, from: 7, c: '#3FA06A', say: '다른 적을 고쳐요. 가장 먼저 잡아요' },
  call: { n: '확성기', hp: .034, sp: 0, from: 9, c: '#C9507E', say: '친구를 부르기 전에 잡아요' },
  mini: { n: '졸병 떼', hp: .0065, sp: 88, from: 99, c: '#8A5A34', say: '' },
  run: { n: '돌격대', hp: .0022, sp: 132, from: 1, c: '#A4372B', say: '' }
};
export const RK = Object.keys(ROLE).filter(k => k !== 'run' && k !== 'mini');
/** 거점 셋. 차지하면 받는 것 */
export const POST = {
  arms: { n: '무기고', t: '공격 +30%', d: '이번 판 동안 공격이 30% 세져요', c: '#E4482E' },
  care: { n: '병원', t: '회복 + 부활 한 번', d: '체력을 채우고, 쓰러져도 한 번 다시 일어나요', c: '#3FA06A' },
  intel: { n: '정보국', t: '대장 첫 칸 절반', d: '대장 체력 첫 칸을 절반 깎아 둬요', c: '#4F7FD0' }
};
const NAMES = {
  kr: '여의도 증권,명동 은행,강남 타워,국제 금융 센터,한강 편의점,을지로 지점,성수 카페,판교 연구소,남대문 상회,마포 저축은행'.split(','),
  us: '월가 증권,브로드웨이 은행,맨해튼 타워,황소 거래소,5번가 상점,허드슨 창고,브루클린 카페,배터리파크 펀드,할렘 신용금고,타임스 전광판'.split(','),
  tech: '실리콘 증권,서버 빌딩,로봇 은행,칩 연구소,클라우드 타워,차고 카페,데이터 거래소,반도체 상사,코드 편의점,위성 신탁'.split(',')
};
const KIND = ['broker', 'bank', 'tower', 'exch', 'shop', 'plant', 'shop', 'tower', 'shop', 'bank'];
/** 대장 칸 수. 단계표에 대장이 바뀌는 단계는 그 수만큼 */
export const barsOf = (s, ph, md) => ph ? ph.length : s < 3 || md === 'smash' || md === 'defend' ? 2 : (s < 31 ? 3 : 4) + (md === 'duel' ? 1 : 0);
export const BAGS = 5, SWARM = 4, SIEGE = 3;

/** 정해진 씨앗으로 늘 같은 도시를 만든다. 같은 단계는 다시 와도 같은 지도다(외워서 공략할 수 있게) */
export function make(s, o = {}) {
  let q = (s * 7919 + 13) >>> 0; const rnd = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296, ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)), mix = L => { const A = L.slice(); for (let i = A.length - 1; i > 0; i--) { const j = ri(0, i);[A[i], A[j]] = [A[j], A[i]]; } return A; };
  const md = o.mode || 'plan', C = { md, s, W, H, bld: [], posts: [], grp: [], pads: [], gates: [], obs: [], open: false, boss: false, siren: 0, sq: 0, tm: 0, life: 0, intel: 0, pr: 0, done: 0 };
  const names = mix(NAMES[o.city || 'us']); let ni = 0; const add = (x, y, w, h) => { const n = names[ni++ % names.length], i = NAMES[o.city || 'us'].indexOf(n); C.bld.push({ x, y, w, h, n, k: KIND[i % KIND.length], c: ri(0, 5) }); };
  // 줄마다 거점 하나. 세 줄의 칸이 겹치지 않게 골라 길이 꺾인다
  const c0 = ri(0, 2), c1 = (c0 + ri(1, 2)) % 3, c2 = (c1 + ri(1, 2)) % 3, cells = [c0, c1, c2], kinds = mix(['arms', 'care', 'intel']);
  ROWS.forEach((y, r) => COLS.forEach((x, c) => {
    if (md === 'defend' && r === 1 && c === 1) { C.base = { x, y, w: 150, h: 130, k: 'base', n: '우리 지점', c: 1, hp: 1 }; C.bld.push(C.base); return; } if (md === 'defend' && (c === 1 || r === 1)) return;
    if (md === 'smash' && c === 1) return; if (cells[r] === c && md !== 'defend') { if (md !== 'plan') return; C.posts.push({ x, y, k: kinds[r], st: 0, r }); for (const d of [-1, 1]) if (s > 2 || d > 0) C.bld.push({ x: x + d * 88, y: y + 78, w: 58, h: 44, n: '', k: 'kiosk', c: ri(0, 5) }); return; }
    const t = ri(0, 3); if (t === 0) add(x, y, 250, 210); else if (t === 1) { add(x - 70, y, 112, 200); add(x + 70, y + 12, 112, 176); } else if (t === 2) { add(x, y - 62, 236, 104); add(x + (rnd() < .5 ? -58 : 58), y + 66, 120, 96); } else { add(x - 58, y - 40, 130, 150); add(x + 84, y + 40, 88, 120); }
  }));
  C.bld.push({ x: -375, y: GATE, w: 650, h: 34, k: 'wall', n: '' }, { x: 375, y: GATE, w: 650, h: 34, k: 'wall', n: '' }, { x: 0, y: GATE, w: 104, h: 30, k: 'gate', n: '' });
  C.need = 3; C.hq = { x: 0, y: PLAZA.y - PLAZA.h - 56, w: 430, h: 112, k: 'hq', n: (o.boss || '') + ' 본사', c: 0 };
  if (md !== 'plan') { other(C, s, { mix, ri, rnd }); return C; }
  // 적 무리: 거점 셋 + 거리 순찰 넷. 새로 배우는 적은 첫 무리에 꼭 나온다
  const known = RK.filter(k => ROLE[k].from <= s), fresh = RK.find(k => ROLE[k].from === s) || '', spec = known.filter(k => k !== 'grunt'); let si = ri(0, 9); const nx = () => spec.length ? spec[(si++) % spec.length] : 'grunt';
  C.posts.forEach((p, i) => { const n = 3 + Math.min(3, Math.floor((s + 4) / 12)) + (i === 2 ? 1 : 0), L = []; if (fresh && i === 0) L.push(fresh, fresh); while (L.length < n) L.push(L.length % 2 || !spec.length ? 'grunt' : nx()); if (s < 3) L.length = Math.min(L.length, 3 + (i > 0)); C.grp.push({ id: C.grp.length, k: 'post', p, x: p.x, y: p.y, L, cap: s >= 6 && i === 2 ? 1 : s >= 21 && i === 1 ? 1 : 0, st: 0 }); });
  const cross = mix([[-220, 535], [220, 535], [-220, 85], [220, 85], [0, 535], [0, 85]]).slice(0, s < 3 ? 2 : 4); for (const [x, y] of cross) C.grp.push({ id: C.grp.length, k: 'way', x, y, L: s < 4 ? ['grunt', 'grunt'] : ['grunt', nx(), ...(s > 14 ? ['grunt'] : []), ...(s > 32 ? [nx()] : [])], cap: 0, st: 0 });
  // 함정: 경보 발판, 켜졌다 꺼지는 레이저 문, 가시. 드럼통은 무리 옆에 두어 써먹게 한다
  if (s > 1) for (const [x, y] of mix([[-220, 700], [220, 830], [-220, 240], [220, 380], [-600, 535], [600, 85], [-600, 85], [600, 535], [90, 480], [-110, 950]]).slice(0, s < 6 ? 2 : s < 20 ? 3 : 5)) C.pads.push({ x, y, on: 1 });
  if (s > 2) for (const [x, y, v] of mix([[-220, 330, 0], [220, 740, 0], [220, 290, 0], [-220, 780, 0], [-220, -140, 0], [220, -140, 0]]).slice(0, s < 8 ? 1 : s < 25 ? 2 : 4)) C.gates.push({ x, y, w: 150, v, t: rnd() * 4 });
  for (const p of C.posts) { C.obs.push(['barrel', p.x + 60, p.y - 96]); if (s > 9) C.obs.push(['barrel', p.x - 96, p.y - 20]); } for (const [x, y] of mix([[-600, 760], [600, 310], [-600, 310], [600, 760], [-600, -200], [600, -200], [120, 1010], [-150, 1040]]).slice(0, 5)) C.obs.push(['crate', x, y]); if (s > 11) for (const [x, y] of mix([[0, 535], [-440, 535], [440, 85], [0, 85]]).slice(0, 2)) C.obs.push(['spike', x, y]);
  return C;
}

/** 작전이 아닌 판의 적과 물건 */
function other(C, s, { mix, ri, rnd }) {
  const known = RK.filter(k => ROLE[k].from <= s), spec = known.filter(k => k !== 'grunt'), nx = () => spec.length ? spec[ri(0, spec.length - 1)] : 'grunt', grp = (k, x, y, L, o = {}) => C.grp.push({ id: C.grp.length, k, x, y, L, cap: 0, st: 0, ...o });
  if (C.md === 'smash') { const Y = [820, 480, 120, -210]; Y.forEach((y, i) => { grp('swarm', (i % 2 ? 1 : -1) * 90, y, [...Array.from({ length: 13 + Math.min(9, s >> 2) + i * 2 }, () => 'mini'), ...(s > 4 && i > 0 ? [nx()] : [])], { cap: i === 3 && s > 5 ? 1 : 0, r: 130 }); C.obs.push(['barrel', i % 2 ? 190 : -190, y + 30], ['barrel', i % 2 ? 0 : 10, y - 70]); }); C.need = Y.length; }
  if (C.md === 'loot') { const S = mix([[-440, 535], [440, 535], [-440, 85], [440, 85], [0, 760], [0, 310], [0, -140], [-625, 310], [625, 760], [-625, -200], [625, -140]].filter(q => !inside(C, q[0], q[1], 30))).slice(0, BAGS); for (const [x, y] of S) { C.bags = C.bags || []; C.bags.push({ x, y, on: 1 }); } S.slice(0, s < 12 ? 3 : 5).forEach(([x, y], i) => grp('way', x, y - 10, i % 2 ? ['grunt', nx(), ...(s > 20 ? ['grunt'] : [])] : ['grunt', 'grunt', ...(s > 30 ? [nx()] : [])])); for (const [x, y] of mix([[-220, 700], [220, 830], [-220, 240], [220, 380], [-600, 535], [600, 85]]).slice(0, s < 12 ? 2 : 4)) C.pads.push({ x, y, on: 1 }); for (const [x, y] of mix([[-220, 330], [220, 740], [220, 290], [-220, 780], [-220, -140], [220, -140]]).slice(0, s < 12 ? 2 : 4)) C.gates.push({ x, y, w: 150, v: 0, t: rnd() * 4 }); C.need = BAGS; }
  if (C.md === 'defend') { C.need = SIEGE; for (const [x, y] of [[-170, 430], [170, 200], [-170, 200], [170, 430]]) C.obs.push(['barrel', x, y]); C.obs.push(['crate', 0, 470], ['crate', 0, 150]); }
  if (C.md === 'duel') { C.need = 0; C.open = true; }
}
/** 지키기의 한 물결: 세 길에서 우리 지점으로 */
export const wave = (s, i) => { const k = RK.filter(q => ROLE[q].from <= s && q !== 'call'), n = 5 + i * 2 + Math.min(4, s >> 3), L = []; for (let j = 0; j < n; j++) L.push(j % 3 === 2 ? k[(j + i + s) % k.length] : 'grunt'); return L; };

// ── 벽
const solid = (C, b) => b.k !== 'gate' || !C.open;
/** 둥근 것(o, 반지름 r)을 건물 밖으로 민다. 부딪쳤으면 true */
export function push(C, o, r) { let hit = false; for (const b of C.bld) { if (!solid(C, b)) continue; const hw = b.w / 2 + r, hh = b.h / 2 + r, dx = o.x - b.x, dy = o.y - b.y; if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) continue; const px = hw - Math.abs(dx), py = hh - Math.abs(dy); if (px < py) o.x = b.x + (dx < 0 ? -hw : hw); else o.y = b.y + (dy < 0 ? -hh : hh); hit = true; } return hit; }
export const inside = (C, x, y, m = 0) => C.bld.some(b => solid(C, b) && Math.abs(x - b.x) < b.w / 2 + m && Math.abs(y - b.y) < b.h / 2 + m);
/** (x,y)에서 a 방향으로 나간 빛이 벽에 닿는 거리(없으면 len) */
export function reach(C, x, y, a, len) { const ux = Math.cos(a), uy = Math.sin(a); let best = len; for (const b of C.bld) { if (!solid(C, b)) continue; const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2; let t0 = 0, t1 = best; for (const [p, u, lo, hi] of [[x, ux, x0, x1], [y, uy, y0, y1]]) { if (Math.abs(u) < 1e-6) { if (p < lo || p > hi) { t0 = 1; t1 = 0; } continue; } const a_ = (lo - p) / u, b_ = (hi - p) / u; t0 = Math.max(t0, Math.min(a_, b_)); t1 = Math.min(t1, Math.max(a_, b_)); } if (t0 < t1) best = t0; } return best; }
export const sees = (C, a, b) => { const d = hyp(b.x - a.x, b.y - a.y); return reach(C, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 1; };
// ── 길 찾기: 50짜리 칸으로 목표에서 거꾸로 번져 나간 거리표
const Z = 40, NX = Math.ceil(W * 2 / Z), NY = Math.ceil(H * 2 / Z), cell = (x, y) => cl(Math.floor((y + H) / Z), 0, NY - 1) * NX + cl(Math.floor((x + W) / Z), 0, NX - 1), mid = i => [(i % NX + .5) * Z - W, (Math.floor(i / NX) + .5) * Z - H], N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const blocked = C => C['blk' + C.open] || (C['blk' + C.open] = Array.from({ length: NX * NY }, (_, i) => { const p = mid(i); return Math.abs(p[0]) > W - 20 || Math.abs(p[1]) > H - 20 || inside(C, p[0], p[1], 19); }));
/** 막힌 칸이면 가장 가까운 빈 칸 */
const free = (B, i) => { if (!B[i]) return i; const c = i % NX, r = Math.floor(i / NX); let b = i, bd = 1e9; for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const a = c + x, e = r + y; if (a < 0 || e < 0 || a >= NX || e >= NY || B[e * NX + a]) continue; const d = x * x + y * y; if (d < bd) { bd = d; b = e * NX + a; } } return b; };
export function field(C, x, y) {
  const B = blocked(C), g = free(B, cell(x, y)), key = g + (C.open ? 'o' : 'c'), M = C.navs || (C.navs = new Map()); let F = M.get(key); if (F) return F; const D = new Int16Array(NX * NY).fill(-1), Q = [g]; D[g] = 0;
  for (let h = 0; h < Q.length; h++) { const i = Q[h], c = i % NX, r = Math.floor(i / NX); for (let k = 0; k < 4; k++) { const a = c + N8[k][0], b = r + N8[k][1]; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const j = b * NX + a; if (D[j] >= 0 || B[j]) continue; D[j] = D[i] + 1; Q.push(j); } } F = { D }; if (M.size > 24) M.delete(M.keys().next().value); M.set(key, F); return F;
}
/** 몸이 지나갈 만큼 넓게 비어 있는가 */
const clear = (C, a, b, m = 16) => { const d = hyp(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 18)); for (let i = 1; i <= n; i++) if (inside(C, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, m)) return false; return true; };
/** 지금 자리에서 목표로 가는 방향. 곧장 갈 수 있으면 곧장, 아니면 길을 따라 몇 칸 앞의 보이는 자리로 */
export function way(C, p, x, y) {
  const to = (a, b) => { const d = hyp(a - p.x, b - p.y) || 1; return [(a - p.x) / d, (b - p.y) / d]; }; if (clear(C, p, { x, y }, 13)) return to(x, y); const B = blocked(C), F = field(C, x, y); let i = free(B, cell(p.x, p.y)), best = mid(i); if (F.D[i] < 0) return to(x, y);
  for (let k = 0; k < 9 && F.D[i] > 0; k++) { const c = i % NX, r = Math.floor(i / NX); let n = -1, v = F.D[i]; for (const [dx, dy] of N8) { const a = c + dx, e = r + dy; if (a < 0 || e < 0 || a >= NX || e >= NY) continue; const j = e * NX + a, w = F.D[j]; if (w < 0 || dx && dy && (B[r * NX + a] || B[e * NX + c])) continue; if (w < v) { v = w; n = j; } } if (n < 0) break; i = n; const m = mid(i); if (!clear(C, p, { x: m[0], y: m[1] }, 12) && k > 0) break; best = m; }
  return to(best[0], best[1]);
}

// ── 흐름
/** io: P, t, rnd, mobs(), mob(역할, 자리, 무리), cap(자리), run(자리), say(큰 글, 작은 글, 시간), sfx, ring, puff, card(), buff(k), harm(d, 까닭), zone(x,y,r,t), laser(e,a,len,t), start() 대장 시작, first(역할) */
export function step(C, dt, io) {
  const P = io.P; C.tm += dt; if (C.rush > 0) rushStep(C, dt, io); if (C.boss) return;
  if (C.md === 'duel') { if (C.tm > 1.2) { C.boss = true; C.pr = .3; io.start(); } return; }
  if (C.md === 'defend') siege(C, dt, io);
  const L = io.mobs(); for (const g of C.grp) {
    if (g.st === 0) { if (g.k !== 'siege' && hyp(P.x - g.x, P.y - g.y) < 720) { g.st = 1; g.L.forEach((k, i) => { const a = i * 2.4 + g.id, r = g.r ? 26 + Math.sqrt(i / g.L.length) * g.r : g.k === 'post' ? 66 : 34; io.mob(k, { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r * .8 }, g); }); if (g.cap) io.cap({ x: g.x, y: g.y - 26 }, g); g.n = L.filter(e => e.grp === g.id && !e.dead).length; } continue; }
    if (g.st > 2) continue; const A = L.filter(e => e.grp === g.id && !e.dead); g.left = A.length;
    if (g.st === 1 && A.some(e => e.hp < e.mh || hyp(e.x - P.x, e.y - P.y) < 285 && sees(C, e, P))) { g.st = 2; io.sfx('wake'); for (const e of A) { e.aw = 1; io.first(e.rl); } }
    if (!A.length) { g.st = 3; if (g.p) took(C, g, io); else { if (g.k === 'swarm') { C.done++; io.ring(P.x, P.y, 20, 340, '#F4C553'); io.sfx('take'); io.say(C.done + '번째 무리 소탕!', '', 900); io.buff('hp'); io.card(g); } io.card(g); } }
  }
  for (const q of C.bags || []) if (q.on && hyp(q.x - P.x, q.y - P.y) < 36) { q.on = 0; C.done++; io.sfx('take'); io.ring(q.x, q.y, 14, 150, '#F4C553'); io.say('돈 가방 ' + C.done + '/' + BAGS, '', 900); io.bag(q); io.card(q); }
  C.pr = C.md !== 'plan' ? Math.min(.74, C.done / Math.max(1, C.need) * .74) : Math.min(.74, C.grp.filter(g => g.st > 2).length / C.grp.length * .74);
  // 함정
  for (const q of C.pads) if (q.on && hyp(q.x - P.x, q.y - P.y) < 30) { q.on = 0; io.sfx('siren'); io.say('경보 발판을 밟았어요!', '돌격대가 몰려와요. 8초만 버텨요', 1500); rush(C, 8, 12 + Math.min(12, C.s >> 1), io); }
  for (const g of C.gates) { g.t = (g.t + dt) % 4.2; g.on = g.t > 2.7; g.warn = g.t > 1.9 && !g.on; if (g.on && Math.abs(P.y - g.y) < 13 && Math.abs(P.x - g.x) < g.w / 2) io.harm(16, 'gate'); }
  if (!C.open && C.done >= (C.need ?? 3)) { C.open = true; io.sfx('open'); io.say('본사 문이 열렸어요!', '북쪽 광장에서 대장이 기다려요', 2000); }
  if (C.open && P.y < GATE - 70) { C.boss = true; C.pr = .8; io.start(); }
}
/** 지키기: 쉬는 시간 → 물결 → 다 막으면 카드. 지점이 무너지면 진다 */
function siege(C, dt, io) {
  const b = C.base, A = io.mobs().filter(e => !e.dead && e.siege); if (C.open) return; if (b.fl > 0) b.fl -= dt;
  if (C.wv && !A.length) { C.wv = 0; C.done++; C.rest = 3.5; b.hp = Math.min(1, b.hp + .15); io.sfx('take'); io.say(C.done + '번째 공격을 막았어요!', C.done < SIEGE ? '곧 다음 적이 와요' : '', 1300); io.card(b); return; }
  if (!C.wv && C.done < SIEGE) { C.rest = (C.rest ?? 3) - dt; if (C.rest <= 0) { C.wv = 1; io.sfx('siren'); io.say(C.done + 1 + '번째 공격!', '우리 지점을 지켜요', 1300); wave(C.s, C.done).forEach((k, i) => { const w = [[-640, 310], [640, 310], [0, 900], [0, -230]][(i + C.done) % (C.s < 15 ? 3 : 4)], e = io.mob(k, { x: w[0] + (i % 3 - 1) * 34, y: w[1] + (i % 2) * 44 }, { id: -2 }); if (e) { e.aw = 1; e.siege = 1; e.hp = e.mh *= .6; io.first(e.rl); } }); if (C.done === 2 && C.s > 6) { const e = io.cap({ x: 0, y: 880 }, { id: -2 }); if (e) { e.aw = 1; e.siege = 1; } } } }
}
function took(C, g, io) { const p = g.p, q = POST[p.k]; p.st = 2; C.done++; io.sfx('take'); io.ring(p.x, p.y, 20, 260, q.c); io.buff(p.k); io.say(q.n + ' 점령!', q.d, 1900); io.card(g); }
/** 짧고 굵은 돌격: t 초 동안 n 명이 사방에서 달려온다. 한 대만 맞아도 쓰러진다 */
export function rush(C, t, n, io) { C.rush = t; C.rushT = t; C.rushN = n; C.rushGap = t * .72 / n; C.rushC = 0; }
function rushStep(C, dt, io) {
  C.rush -= dt; C.rushC -= dt; if (C.rushN > 0 && C.rushC <= 0) { C.rushC = C.rushGap; C.rushN--; for (let i = 0; i < 9; i++) { const a = io.rnd() * TAU, r = 250 + io.rnd() * 90, x = io.P.x + Math.cos(a) * r, y = io.P.y + Math.sin(a) * r * 1.15; if (inside(C, x, y, 20) || !io.inAr(x, y)) continue; io.run({ x, y }); break; } }
  if (C.rush <= 0) { C.rush = 0; for (const e of io.mobs()) if (e.rl === 'run' && !e.dead) { e.dead = true; io.puff(e.x, e.y); } io.calm(); }
}
/** 적 한 명의 움직임. [빠르기, x, y] 를 돌려준다. d 는 나까지의 거리, (ux,uy) 는 나를 향한 방향 */
export function mob(C, e, dt, d, ux, uy, io) {
  const P = io.P, sp = e.sp; if (e.rl === 'run') { const w = way(C, e, P.x, P.y); return [sp, w[0], w[1]]; }
  if (!e.aw) { e.wt = (e.wt || 0) - dt; if (e.wt <= 0) { e.wt = 1.2 + io.rnd() * 2; e.wa_ = io.rnd() * TAU; } const hx = e.hx - e.x, hy = e.hy - e.y, h = hyp(hx, hy); return h > 34 ? [26, hx / h, hy / h] : [12, Math.cos(e.wa_ || 0), Math.sin(e.wa_ || 0)]; }
  if (e.stun > 0) { e.stun -= dt; return [0, 0, 0]; } if (e.siege && C.base && e.rl !== 'heal' && d > 150) { const b = C.base, dx = b.x - e.x, dy = b.y - e.y, h = hyp(dx, dy); if (Math.abs(dx) < b.w / 2 + 34 && Math.abs(dy) < b.h / 2 + 34) { e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 1; b.hp -= (e.rl === 'bomb' ? .07 : .011) * (1 + C.s * .01); b.fl = .2; io.sfx('knock'); if (e.rl === 'bomb') io.blow(e); if (b.hp <= 0) { b.hp = 0; io.fallen(); } } return [0, 0, 0]; } const w = way(C, e, b.x + (dx > 0 ? -1 : 1) * (Math.abs(dx) > Math.abs(dy) ? b.w / 2 + 24 : 0), b.y + (dy > 0 ? -1 : 1) * (Math.abs(dy) >= Math.abs(dx) ? b.h / 2 + 24 : 0)); return [sp * .82, w[0], w[1]]; } if (e.fz > 0) return [0, 0, 0];
  const see = d < 460 && sees(C, e, P), to = () => { if (see) return [ux, uy]; return way(C, e, P.x, P.y); };
  if (e.rl === 'snipe') { e.ab -= dt; if (e.ab <= 0 && see && d < 430) { e.ab = Math.max(2.6, 4 - C.s * .025); const a = Math.atan2(uy, ux); io.laser(e, a, reach(C, e.x, e.y, a, 620), 1.15); e.hold = 1.35; } if (e.hold > 0) { e.hold -= dt; return [0, 0, 0]; } if (d < 210) return [sp * 1.25, -ux, -uy]; if (see && d < 360) return [sp * .4, -uy, ux]; const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'bomb') { if (e.fuse > 0) { e.fuse -= dt; if (e.fuse <= 0) io.blow(e); return [0, 0, 0]; } if (d < 78) { e.fuse = 1; io.zone(e.x, e.y, 92, 1); io.sfx('tick'); return [0, 0, 0]; } const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'dash') { if (e.go > 0) { e.go -= dt; if (e.go <= 0) e.ab = 2.2 + io.rnd(); return [430, Math.cos(e.wa), Math.sin(e.wa)]; } if (e.rd > 0) { e.rd -= dt; if (e.rd <= 0) e.go = .62; return [0, 0, 0]; } e.ab -= dt; if (e.ab <= 0 && see && d < 330) { e.wa = Math.atan2(uy, ux); e.rd = .85; io.sfx('tick'); return [0, 0, 0]; } if (see && d < 170) return [sp, -ux * .3 - uy, -uy * .3 + ux]; const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'heal') { e.ab -= dt; if (e.ab <= 0) { e.ab = 2.6; const L = io.mobs().filter(q => q !== e && !q.dead && q.grp === e.grp && hyp(q.x - e.x, q.y - e.y) < 210 && q.hp < q.mh); for (const q of L) { q.hp = Math.min(q.mh, q.hp + q.mh * (e.siege ? .1 : .3)); io.ring(q.x, q.y, 10, 44, '#5FC98D'); } if (L.length) { io.ring(e.x, e.y, 20, 210, '#8FE8B0'); io.sfx('mend'); } } if (d < 230) return [sp * 1.2, -ux, -uy]; const f = io.mobs().find(q => q !== e && !q.dead && q.grp === e.grp); if (f) { const x = f.x - e.x, y = f.y - e.y, h = hyp(x, y) || 1; return h > 90 ? [sp, x / h, y / h] : [0, 0, 0]; } const w = to(); return [sp * .7, w[0], w[1]]; }
  if (e.rl === 'call') { e.ab -= dt; if (e.ab <= 0 && (e.cn | 0) < 3 && d < 560) { e.ab = 6.5; e.cn = (e.cn | 0) + 1; io.ring(e.x, e.y, 20, 180, '#FFB3C8'); io.sfx('siren'); for (let i = 0; i < 3; i++) io.run({ x: e.x + (i - 1) * 34, y: e.y + 34 }); } return [0, 0, 0]; }
  if (e.rl === 'shield') { const w = to(); return [d < 60 ? sp * .5 : sp, w[0], w[1]]; }
  const w = to(), n = (e.id % 3 - 1) * .35; return [see && d < 200 ? sp * 1.12 : sp, w[0] - w[1] * n, w[1] + w[0] * n];
}
/** 들어오는 피해의 배율: 방패는 앞에서 거의 막고, 기절한 돌진병은 두 배 */
export const soak = e => e.rl === 'shield' && e.gd ? .16 : e.rl === 'dash' && e.stun > 0 ? 2 : 1;

// ── 자동 조종과 길 안내
/** 다음 목표. 깨어난 적이 있으면 급한 것부터, 없으면 가까운 거점, 다 했으면 본사 문 */
export function goal(C, io) {
  const P = io.P, A = io.mobs().filter(e => !e.dead && (e.grp >= 0 || e.siege) && e.aw && hyp(e.x - P.x, e.y - P.y) < (e.siege ? 1500 : 520)); if (C.rush > 0 && !A.length) return null;
  if (A.length) { const W_ = { heal: 200, call: 180, snipe: 140, bomb: -40, shield: -20 }, dst = C.base ? q => hyp(q.x - C.base.x, q.y - C.base.y) + hyp(q.x - P.x, q.y - P.y) * .25 : null, e = dst ? A.reduce((a, b) => dst(a) - (W_[a.rl] || 0) * .5 < dst(b) - (W_[b.rl] || 0) * .5 ? a : b) : A.reduce((a, b) => hyp(a.x - P.x, a.y - P.y) - (W_[a.rl] || 0) < hyp(b.x - P.x, b.y - P.y) - (W_[b.rl] || 0) ? a : b); return { e, x: e.x, y: e.y, keep: e.rl === 'shield' && e.gd ? 0 : e.rl === 'bomb' ? 190 : 110, fight: 1 }; }
  if (C.md === 'loot' && !C.open) { const b = C.bags.filter(q => q.on).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (b) return { x: b.x, y: b.y, keep: 0 }; }
  if (C.md === 'defend' && !C.open) return { x: C.base.x, y: C.base.y + 110, keep: 0 };
  const G = C.md === 'loot' ? [] : C.grp.filter(g => g.st < 3), near = G.filter(g => g.k === 'post' || g.k === 'swarm' || hyp(g.x - P.x, g.y - P.y) < 420).sort((a, b) => hyp(a.x - P.x, a.y - P.y) - hyp(b.x - P.x, b.y - P.y))[0]; if (near) return { x: near.x, y: near.y, keep: 0, g: near };
  return { x: 0, y: C.open ? GATE - 130 : GATE + 80, keep: 0 };
}
export const hud = C => { if (C.rush > 0) return [['돌격대 ' + Math.ceil(C.rush) + '초!', false]]; if (C.boss) return []; if (C.open) return [['북쪽 본사 문으로 가요', true]]; const f = C.grp.find(g => g.st === 2); if (C.md === 'defend') return [['우리 지점 ' + Math.ceil(C.base.hp * 100) + '%', C.base.hp > .5], ['공격 ' + Math.min(SIEGE, C.done + 1) + '/' + SIEGE, false]]; if (C.md === 'loot') return [['돈 가방 ' + C.done + '/' + BAGS, false], ...(f ? [['들켰어요! 남은 적 ' + f.left, false]] : [])]; if (C.md === 'smash') return [['무리 ' + Math.min(SWARM, C.done + 1) + '/' + SWARM, false], ...(f ? [['남은 적 ' + f.left, false]] : [])]; return [['거점 ' + C.done + '/3', C.done === 3], ...(f ? [[(f.k === 'post' ? POST[f.p.k].n + ' ' : '순찰대 ') + '남은 적 ' + f.left, false]] : [])]; };
