// 러시의 판. 단계마다 지도·할 일·우리 개미의 변신·대장 싸움이 모두 다르다(무엇이 나오는지는 stages.js 에 적는다).
// 여기에는 판을 만드는 도구(Maker)와 할 일(TASK)의 규칙, 적의 움직임, 길 찾기, 자동 조종이 있다.
// 화면(DOM)은 모른다. rush.js 가 io 로 알려 주는 것만 쓴다(시험: tests/city.test.mjs).
import { STAGES } from './stages.js?v=m2-31';
import { baseOf } from '../../shared/trial.js?v=m2-31';
const TAU = Math.PI * 2, hyp = Math.hypot, cl = (v, a, b) => Math.min(b, Math.max(a, v));

/** hp 는 대장 체력 자의 몇 배 · sp 걸음 · from 처음 나오는 단계 · say 처음 만났을 때 한 줄 */
export const ROLE = {
  grunt: { n: '졸병', hp: .032, sp: 74, from: 1, c: '#8A5A34', say: '하나씩 끌어내서 잡아요' },
  shield: { n: '방패병', hp: .05, sp: 58, from: 3, c: '#4F7FD0', say: '구르기로 부딪치면 방패가 깨져요' },
  bomb: { n: '폭탄병', hp: .02, sp: 108, from: 4, c: '#F28537', say: '다른 적 옆에서 터지게 끌고 가요' },
  dash: { n: '돌진병', hp: .046, sp: 60, from: 5, c: '#8A5BC7', say: '벽에 박게 하면 기절해요' },
  heal: { n: '치료병', hp: .03, sp: 62, from: 7, c: '#3FA06A', say: '다른 적을 고쳐요. 가장 먼저 잡아요' },
  snipe: { n: '저격수', hp: .024, sp: 50, from: 8, c: '#E4482E', say: '빨간 줄이 보이면 벽 뒤로 숨어요' },
  ghost: { n: '유령', hp: .026, sp: 66, from: 10, c: '#7C8CC9', say: '벽을 그냥 지나와요' },
  thief: { n: '도둑', hp: .03, sp: 116, from: 12, c: '#C98A12', say: '달아나기 전에 잡으면 골드가 쏟아져요' },
  turret: { n: '포탑', hp: .055, sp: 0, from: 13, c: '#5A6675', say: '세 갈래로 쏴요. 사이로 들어가요' },
  split: { n: '쪼개미', hp: .034, sp: 70, from: 15, c: '#2E9FB8', say: '쓰러지면 둘로 갈라져요' },
  tank: { n: '덩치', hp: .11, sp: 40, from: 17, c: '#6B4A3A', say: '발을 구르기 전에 물러나요' },
  call: { n: '확성기', hp: .034, sp: 0, from: 20, c: '#C9507E', say: '친구를 부르기 전에 잡아요' },
  mole: { n: '두더지', hp: .04, sp: 150, from: 22, c: '#A4714A', say: '흙이 볼록해지면 자리를 떠요' },
  drum: { n: '북재비', hp: .034, sp: 60, from: 26, c: '#B0452C', say: '북소리가 들리면 적이 빨라져요' },
  mini: { n: '졸병 떼', hp: .0065, sp: 88, from: 99, c: '#8A5A34', say: '' },
  run: { n: '돌격대', hp: .0022, sp: 132, from: 99, c: '#A4372B', say: '' },
  hunt: { n: '사냥꾼', hp: 9e9, sp: 58, from: 99, c: '#A4372B', say: '' }
};
export const RK = Object.keys(ROLE).filter(k => ROLE[k].from < 99);
export const LOOKS = { bag: '돈 가방', cage: '갇힌 친구', key: '열쇠', fuel: '연료통', box: '소포', gem: '수정', wafer: '웨이퍼', heart: '하트', ride: '손님', chest: '보물 상자', cell: '세포', lime: '라임', car1: '객차', choco: '초콜릿', sun: '햇볕' };

// ── 판을 만드는 도구
export function make(s, o = {}) {
  const sp = STAGES[baseOf(s) - 1]; let q = (s * 7919 + 13) >>> 0; const rnd = () => (q = (Math.imul(q, 1664525) + 1013904223) >>> 0) / 4294967296;
  const C = { s: baseOf(s), sp, W: 700, H: 700, bld: [], grp: [], pads: [], gates: [], lights: [], belts: [], obs: [], rows: [], geys: [], rails: [], steps: [], si: 0, start: [0, 0], arena: null, arenas: [], ver: 0, need: 0, done: 0, tm: 0, pr: 0, army: 0, fr: [], rush: 0, look: sp.look || 'stone', pit: sp.pit || 'sea', open: false, boss: false, life: 0, intel: 0, bars: o.bars || sp.bars || 2, br: sp.br || 'quiet', bm: sp.bm || '', zoom: sp.zoom || 1, slip: sp.slip || 0, dark: !!sp.dark, fog: !!sp.fog };
  const c = new Maker(C, rnd); sp.b(c); C.steps.forEach(t => { t.n = TASK[t.k].size(t); C.need += t.n; }); if (!C.arena) C.arena = { x: 0, y: 0, w: C.W - 10, h: C.H - 10 }; if (!C.arenas.length) C.arenas.push(C.arena); C.open = !C.steps.length; return C;
}
export class Maker {
  constructor(C, rnd) { this.C = C; this.rnd = rnd; this.s = C.s; this.fresh = RK.filter(k => ROLE[k].from === C.s); this.spec = RK.filter(k => k !== 'grunt' && ROLE[k].from <= C.s); this.si_ = Math.floor(rnd() * 9); }
  ri(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
  mix(L) { const A = L.slice(); for (let i = A.length - 1; i > 0; i--) { const j = this.ri(0, i);[A[i], A[j]] = [A[j], A[i]]; } return A; }
  size(w, h) { this.C.W = w; this.C.H = h; return this; }
  at0(x, y) { this.C.start = [x, y]; return this; }
  /** 대장이 싸우는 마당. 여러 번 부르면 차례로 옮겨 다닌다 */
  arena(x, y, w, h) { const a = { x, y, w, h }; this.C.arena ||= a; this.C.arenas.push(a); return this; }
  wall(x, y, w, h, o) { this.C.bld.push({ x, y, w, h, k: 'wall', ...o }); return this; }
  pit(x, y, w, h) { this.C.bld.push({ x, y, w, h, k: 'pit' }); return this; }
  /** 지금까지 적은 할 일을 다 하면 열리는 문 */
  door(x, y, w, h) { this.C.bld.push({ x, y, w, h, k: 'gate', d: this.C.steps.length }); return this; }
  crate(x, y, w = 84, h = 74, c = this.ri(0, 5)) { this.C.bld.push({ x, y, w, h, k: 'crate', c, hp: 1 }); return this; }
  build(x, y, w, h, n, k = 'shop', hp = 0) { this.C.bld.push({ x, y, w, h, n, k, c: this.ri(0, 5), ...(hp ? { hp } : {}) }); return this; }
  /** 낮에만(0) 또는 밤에만(1) 있는 벽 */
  half(x, y, w, h, nt) { this.C.bld.push({ x, y, w, h, k: 'wall', nt }); this.C.nightT ||= 7; return this; }
  /** n 명을 뽑는다. 이 단계에서 처음 나오는 적은 첫 무리에 꼭 들어간다 */
  mob(n, only) { const L = []; if (only) { for (let i = 0; i < n; i++) L.push(only[i % only.length]); return L; } while (this.fresh.length && L.length < n - 1) L.push(this.fresh.shift()); while (L.length < n) L.push(L.length % 2 || !this.spec.length ? 'grunt' : this.spec[this.si_++ % this.spec.length]); return L; }
  grp(x, y, L, o = {}) { if (typeof L === 'number') L = this.mob(L); const g = { id: this.C.grp.length, x, y, L, st: 0, cap: 0, ...o }; this.C.grp.push(g); return g.id; }
  swarm(x, y, n, r = 120, o = {}) { return this.grp(x, y, Array.from({ length: n }, () => 'mini'), { r, ...o }); }
  pad(...L) { for (const [x, y] of L) this.C.pads.push({ x, y, on: 1 }); return this; }
  laser(x, y, w, v = 0, t = this.rnd() * 4) { this.C.gates.push({ x, y, w, v, t }); return this; }
  light(r, v, ...path) { this.C.lights.push({ path, r, v, i: 0, x: path[0][0], y: path[0][1] }); return this; }
  belt(x, y, w, h, vx, vy) { this.C.belts.push({ x, y, w, h, vx, vy }); return this; }
  obj(k, ...L) { for (const [x, y] of L) this.C.obs.push([k, x, y]); return this; }
  army(n) { this.C.army = n; return this; }
  hunter(x, y) { this.C.hunter = { x, y }; return this; }
  // 할 일
  step(k, o) { const i = this.C.steps.length; this.C.steps.push({ k, ...o }); for (const g of o.g || []) this.C.grp[g].si = i; return this; }
  kill(g, txt, o) { return this.step('kill', { g, txt, ...o }); }
  take(look, L, txt, o) { return this.step('take', { look, L: L.map(([x, y]) => ({ x, y, on: 1 })), txt, ...o }); }
  hold(sec, L, txt, o) { return this.step('hold', { sec, L: L.map(([x, y]) => ({ x, y, v: 0, on: 1 })), txt, ...o }); }
  live(sec, txt, o) { return this.step('live', { sec, txt, ...o }); }
  count(num, txt, o) { return this.step('count', { num, txt, ...o }); }
  go(x, y, txt, o) { return this.step('go', { x, y, txt, ...o }); }
  cart(look, path, txt, o) { return this.step('cart', { look, path, txt, ...o }); }
  siege(base, waves, from, txt, o) { this.C.base = { x: base[0], y: base[1], w: 150, h: 130, k: 'base', n: base[2] || '우리 지점', c: 1, hp: 1 }; this.C.bld.push(this.C.base); return this.step('siege', { waves, from, txt, ...o }); }
  rows(R, x, y, txt, o) { this.C.rows = R; return this.step('rows', { x, y, txt, ...o }); }
  brk(num, txt, o) { return this.step('brk', { num, txt, ...o }); }
  paint(x, y, cols, rows, txt, o) { const L = [], z = 92; for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) L.push({ x: x + (i - (cols - 1) / 2) * z, y: y + (j - (rows - 1) / 2) * z, on: 0 }); this.C.cells = L; return this.step('paint', { L, txt, ...o }); }
  /** 땅에서 솟는 분수. 위에 있으면 나는 잠깐 무적으로 떠오르고 적은 날아간다 */
  geyser(...L) { L.forEach(([x, y], i) => this.C.geys.push({ x, y, t: i * .7 })); return this; }
  /** 가로지르는 탈것. ax 'y' = 가로줄(y=p), 'x' = 세로줄(x=p). per 초마다 look 이 d 쪽으로 */
  rail(ax, p, per, look, d = 1) { this.C.rails.push({ ax, p, per, look, d, t: per * (.3 + .5 * this.rnd()), go: 0 }); return this; }
  /** 이름 붙은 건물이 선 마을. hp 가 있으면 부서진다 */
  village(names, spots, road) { const K = ['shop', 'broker', 'plant', 'bank', 'tower', 'exch']; spots.forEach(([x, y], i) => this.build(x, y, 196 + this.ri(0, 3) * 14, 170 + this.ri(0, 2) * 12, names[i % names.length], K[(i + this.s) % 6])); return this; }
  /** 2막의 할 일. chain 차례로 지나기 · stopgo 멈췄다 가기 · carry 색 맞춰 나르기 · ball 공 넣기 · whack 튀어나온 것 치기 · beat 박자 밟기 · follow 빛 따라가기 · quiz OX */
  chain(L, txt, o) { return this.step('chain', { L: L.map(([x, y]) => ({ x, y, on: 1 })), i: 0, txt, ...o }); }
  stopgo(x, y, txt, o) { return this.step('stopgo', { x, y, txt, ...o }); }
  carry(L, bins, txt, o) { return this.step('carry', { L: L.map(([x, y, h]) => ({ x, y, h, on: 1 })), bins: bins.map(([x, y, h]) => ({ x, y, h })), txt, ...o }); }
  ball(num, gx, gy, gw, gh, txt, o) { return this.step('ball', { num, gate: { x: gx, y: gy, w: gw, h: gh }, txt, ...o }); }
  whack(num, L, txt, o) { return this.step('whack', { num, L: L.map(([x, y]) => ({ x, y, on: 0, v: 0 })), txt, ...o }); }
  beat(num, txt, o) { return this.step('beat', { num, txt, ...o }); }
  follow(path, sec, txt, o) { return this.step('follow', { path, sec, txt, ...o }); }
  quiz(num, txt, o) { return this.step('quiz', { num, txt, ...o }); }
  doors(num, txt, o) { return this.step('doors', { num, txt, ...o }); }
  // 지도 모양
  /** 한 줄로 긴 길. 끝에 넓은 마당이 있다. (u, v) = 길을 따라간 거리, 옆으로 벗어난 거리 */
  lane(dir, len, half, aw = 400, ah = 370) {
    const U = len + aw * 2, h = Math.max(ah, half), m = this.at = (u, v) => dir === 'E' ? [u - U / 2, v] : dir === 'W' ? [U / 2 - u, v] : dir === 'S' ? [v, u - U / 2] : [v, U / 2 - u], flat = dir === 'E' || dir === 'W', box = (u0, u1, v0, v1, f) => { const a = m((u0 + u1) / 2, (v0 + v1) / 2), l = u1 - u0, w = v1 - v0; f.call(this, a[0], a[1], flat ? l : w, flat ? w : l); };
    this.box = box; this.size(flat ? U / 2 : h, flat ? h : U / 2); if (h > half) for (const [a, b] of [[-h, -half], [half, h]]) box(0, len, a, b, this.C.sp.pits ? this.pit : this.wall);
    const e = m(len + aw, 0); this.arena(e[0], e[1], (flat ? aw : h) - 8, (flat ? h : aw) - 8); this.at0(...m(80, 0)); this.end = m(len + 60, 0); this.half_ = half; return this;
  }
  /** 길을 막는 벽. side 쪽에 틈을 남긴다 */
  baffle(u, side, gap = 135) { const h = this.half_; this.box(u - 18, u + 18, side < 0 ? -h + gap : -h, side < 0 ? h : h - gap, this.wall); return this; }
  /** 군단 문 한 줄. L = 왼쪽(위)부터 적힌 글 */
  gateRow(u, L) { const n = L.length, w = this.half_ * 2 / n; return { L: L.map((t, i) => { const p = this.at(u, -this.half_ + w * (i + .5)); return { x: p[0], y: p[1], w, t }; }), flat: this.C.W > this.C.H, u, st: 0 }; }
  /** 방 여러 칸. order = [[칸, 줄], …] 차례로 문이 열린다. rc = 방의 가운데들 */
  rooms(cols, rows, order, rw = 560, rh = 520) {
    const t = 36, W = cols * rw / 2, H = rows * rh / 2, ctr = ([c, r]) => [-W + rw * (c + .5), -H + rh * (r + .5)]; this.size(W, H); this.rc = order.map(ctr); const link = new Map(); order.forEach((a, i) => { if (!i) return; const b = order[i - 1], k = [a, b].map(q => q.join()).sort().join('|'); link.set(k, i - 1); }); this.links = [];
    for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) for (const [dc, dr] of [[1, 0], [0, 1]]) { const a = [c, r], b = [c + dc, r + dr]; if (b[0] >= cols || b[1] >= rows) continue; const p = ctr(a), k = [a, b].map(q => q.join()).sort().join('|'), x = p[0] + dc * rw / 2, y = p[1] + dr * rh / 2, L = dc ? rh : rw, g = 140; if (!link.has(k)) { this.wall(x, y, dc ? t : L, dc ? L : t); continue; } const q = (L - g) / 2; for (const d of [-1, 1]) this.wall(x + (dc ? 0 : d * (g + q) / 2), y + (dc ? d * (g + q) / 2 : 0), dc ? t : q, dc ? q : t); this.links[link.get(k)] = [x, y, dc ? t - 6 : g, dc ? g : t - 6]; }
    this.at0(...this.rc[0]); const e = this.rc[this.rc.length - 1]; this.arena(e[0], e[1], rw / 2 - 14, rh / 2 - 14); return this;
  }
  /** i 번째 방에서 다음 방으로 가는 문을 단다(그 방의 할 일을 적은 다음에) */
  lock(i) { this.shut(i); this.C.bld.at(-1).d = i; return this; }
  shut(i) { return this.door(...this.links[i]); }
  /** 가운데 마당과 네 갈래 길 */
  cross(hub = 300, half = 140, arm = 470) { const S = hub + arm; this.size(S, S); const f = this.C.sp.pits ? this.pit : this.wall; for (const sx of [-1, 1]) for (const sy of [-1, 1]) { f.call(this, sx * (half + S) / 2, sy * (hub + S) / 2, S - half, S - hub); f.call(this, sx * (hub + S) / 2, sy * (half + hub) / 2, S - hub, hub - half); } this.arm = S - 90; return this; }
  /** 물(또는 용암) 위의 섬들과 다리 */
  isles(cols, rows, size = 330, gap = 170, br = 96) { const st = size + gap, W = (cols * st - gap) / 2, H = (rows * st - gap) / 2; this.size(W, H); const X = c => -W + size / 2 + c * st, Y = r => -H + size / 2 + r * st; this.is = (c, r) => [X(c), Y(r)]; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const q = (size - br) / 4 + br / 2, w = (size - br) / 2; if (c < cols - 1) for (const d of [-1, 1]) this.pit(X(c) + st / 2, Y(r) + d * q, gap, w); if (r < rows - 1) for (const d of [-1, 1]) this.pit(X(c) + d * q, Y(r) + st / 2, w, gap); if (c < cols - 1 && r < rows - 1) this.pit(X(c) + st / 2, Y(r) + st / 2, gap, gap); } return this; }
  /** 미로. 가운데 세 칸은 넓은 방. ends = 막다른 곳(먼 곳부터) */
  maze(n, m, cs = 178, room = 1) {
    const W = n * cs / 2, H = m * cs / 2, t = 28, id = (c, r) => r * n + c, open = new Set(), seen = new Set(), cen = (c, r) => Math.abs(c - (n - 1) / 2) <= room && Math.abs(r - (m - 1) / 2) <= room, X = c => -W + cs * (c + .5), Y = r => -H + cs * (r + .5); this.size(W, H); const st = [[0, m - 1]]; seen.add(id(0, m - 1)); const deg = {};
    while (st.length) { const [c, r] = st[st.length - 1], N = this.mix([[1, 0], [-1, 0], [0, 1], [0, -1]]).filter(([a, b]) => c + a >= 0 && c + a < n && r + b >= 0 && r + b < m && !seen.has(id(c + a, r + b))); if (!N.length) { st.pop(); continue; } const [a, b] = N[0], e = [c + a, r + b]; seen.add(id(...e)); open.add([id(c, r), id(...e)].sort((x, y) => x - y).join()); deg[id(c, r)] = (deg[id(c, r)] || 0) + 1; deg[id(...e)] = (deg[id(...e)] || 0) + 1; st.push(e); }
    for (let c = 0; c < n; c++) for (let r = 0; r < m; r++) for (const [a, b] of [[1, 0], [0, 1]]) { if (c + a >= n || r + b >= m || cen(c, r) && cen(c + a, r + b)) continue; const k = [id(c, r), id(c + a, r + b)].sort((x, y) => x - y).join(); if (open.has(k) || (c * 5 + r * 3) % 7 === 0) continue; this.wall(X(c) + a * cs / 2, Y(r) + b * cs / 2, a ? t : cs + t, a ? cs + t : t); }
    this.ends = []; for (let c = 0; c < n; c++) for (let r = 0; r < m; r++) if (deg[id(c, r)] === 1 && !cen(c, r) && !(c === 0 && r === m - 1)) this.ends.push([X(c), Y(r)]); this.ends.sort((p, q) => hyp(q[0] - X(0), q[1] - Y(m - 1)) - hyp(p[0] - X(0), p[1] - Y(m - 1))); for (const p of [[X(n - 1), Y(0)], [X(0), Y(0)], [X(n - 1), Y(m - 1)]]) if (!this.ends.some(e => hyp(e[0] - p[0], e[1] - p[1]) < 60)) this.ends.push(p); this.at0(X(0), Y(m - 1)); const g = cs * (room + .5) - 20; this.arena(0, 0, Math.max(330, g), Math.max(330, g)); return this;
  }
  /** 건물이 바둑판처럼 선 거리 */
  town(cols, rows, kr, hp = 0, st = 380) { const N = this.mix(kr ? '여의도 증권,명동 은행,강남 타워,국제 금융 센터,한강 편의점,을지로 지점,성수 카페,판교 연구소,남대문 상회,마포 저축은행'.split(',') : '월가 증권,브로드웨이 은행,맨해튼 타워,황소 거래소,5번가 상점,허드슨 창고,브루클린 카페,배터리 펀드,할렘 금고,타임스 전광판'.split(',')), K = ['broker', 'bank', 'tower', 'exch', 'shop', 'plant']; this.size(cols * st / 2 + 60, rows * st / 2 + 60); this.spots = []; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) { const x = (c - (cols - 1) / 2) * st, y = (r - (rows - 1) / 2) * st; this.spots.push([x, y]); this.build(x, y, 178 + this.ri(0, 3) * 12, 160 + this.ri(0, 2) * 12, N[(c * rows + r) % N.length], K[this.ri(0, 5)], hp); } this.C.town = st; return this; }
}

// ── 할 일. size 몇 고비인가 · begin 시작 · step 끝나면 true · goal 자동 조종이 갈 곳 · hud 화면 글
const near1 = (L, P) => L.reduce((a, b) => hyp(a.x - P.x, a.y - P.y) < hyp(b.x - P.x, b.y - P.y) ? a : b), alive = (C, io, g) => io.mobs().filter(e => e.grp === g.id && !e.dead);
const thirds = (C, t, k, io) => { const n = Math.min(2, Math.floor(k * 3)); while ((t.p3 | 0) < n) { t.p3 = (t.p3 | 0) + 1; C.done++; io.card(io.P); } };
export const TASK = {
  /** 정해진 무리를 모두 쓰러뜨린다 */
  kill: { size: t => t.g.length, step: (C, t) => t.g.every(i => C.grp[i].st > 2), goal(C, t, io) { const L = t.g.map(i => C.grp[i]).filter(g => g.st < 3).map(g => { const A = g.st ? alive(C, io, g) : []; return A.length ? near1(A, io.P) : g; }); if (!L.length) return null; const q = near1(L, io.P); return { x: q.x, y: q.y, keep: q.rl ? 90 : 0 }; }, hud: (C, t) => [t.txt || '적을 모두 물리쳐요', t.g.filter(i => C.grp[i].st > 2).length + '/' + t.g.length] },
  /** 물건을 줍거나 친구를 구한다 */
  take: { size: t => t.L.length, step(C, t, dt, io) { for (const q of t.L) if (q.on && hyp(q.x - io.P.x, q.y - io.P.y) < (C.sp.hero === 'car' ? 84 : 46)) { q.on = 0; C.done++; io.sfx('take'); io.ring(q.x, q.y, 14, 150, '#F4C553'); io.got(t.look, q, t); if (C.done % 2 || t.L.length < 4) io.card(q); } return t.L.every(q => !q.on); }, goal: (C, t, io) => { if (!t.cur || !t.cur.on) t.cur = nearP(C, t.L.filter(q => q.on), io.P); return t.cur ? { x: t.cur.x, y: t.cur.y } : null; }, hud: (C, t) => [t.txt || LOOKS[t.look], t.L.filter(q => !q.on).length + '/' + t.L.length] },
  /** 동그라미 안에서 버텨 다 채운다 */
  hold: { size: t => t.L.length, step(C, t, dt, io) { for (const q of t.L) { q.in = q.on && hyp(q.x - io.P.x, q.y - io.P.y) < 112; if (q.in) { q.v += dt / t.sec; if (q.v >= 1) { q.v = 1; q.on = 0; C.done++; io.sfx('take'); io.ring(q.x, q.y, 20, 280, '#3FA06A'); io.got('hold', q, t); io.card(q); } } } return t.L.every(q => !q.on); }, goal: (C, t, io) => { const L = t.L.filter(q => q.on), q = L.find(q => q.in) || (t.cur && t.cur.on ? t.cur : t.cur = nearP(C, L, io.P)); return q ? { x: q.x, y: q.y, in: q.in } : null; }, hud: (C, t) => [t.txt || '동그라미를 지켜요', t.L.filter(q => !q.on).length + '/' + t.L.length] },
  /** 시간 동안 살아남는다 */
  live: { size: () => 3, begin: (C, t) => { t.left = t.sec; }, step(C, t, dt, io) { t.left -= dt; thirds(C, t, 1 - t.left / t.sec, io); if (t.left > 0) return false; C.done++; io.card(io.P); return true; }, goal: () => null, hud: (C, t) => [t.txt || '버텨요', Math.ceil(Math.max(0, t.left ?? t.sec)) + '초'] },
  /** 정한 수만큼 쓰러뜨린다 */
  count: { size: () => 3, begin: (C, t, io) => { t.k0 = io.kills(); }, step(C, t, dt, io) { t.m = io.kills() - t.k0; thirds(C, t, t.m / t.num, io); if (t.m < t.num) return false; C.done++; io.card(io.P); return true; }, goal(C, t, io) { const L = io.mobs().filter(e => !e.dead && e.rl !== 'hunt'); return L.length ? { ...pos(near1(L, io.P)), keep: 96 } : { x: C.arena.x, y: C.arena.y }; }, hud: (C, t) => [t.txt || '쓸어버려요', Math.min(t.num, t.m | 0) + '/' + t.num] },
  /** 그 자리까지 간다 */
  go: { size: () => 1, step(C, t, dt, io) { if (hyp(t.x - io.P.x, t.y - io.P.y) > (t.r || 110)) return false; C.done++; io.card(io.P); return true; }, goal: (C, t) => ({ x: t.x, y: t.y }), hud: (C, t, io) => [t.txt || '달려요', io ? Math.max(1, Math.round(hyp(t.x - io.P.x, t.y - io.P.y) / 10)) + '걸음' : ''] },
  /** 수레를 밀고 간다. 곁에 있으면 움직이고 적이 붙으면 멈춘다 */
  cart: { size: t => t.path.length - 1, begin: (C, t) => { C.cart = { x: t.path[0][0], y: t.path[0][1], i: 1, look: t.look }; }, step(C, t, dt, io) { const c = C.cart, p = t.path[c.i], d = hyp(p[0] - c.x, p[1] - c.y), foe = io.mobs().some(e => !e.dead && !e.ud && !e.hid && hyp(e.x - c.x, e.y - c.y) < 74), by = hyp(io.P.x - c.x, io.P.y - c.y) < 150; c.st = foe ? 2 : by ? 1 : 0; if (by && !foe) { const v = Math.min(d, (t.v || 74) * dt); c.x += (p[0] - c.x) / (d || 1) * v; c.y += (p[1] - c.y) / (d || 1) * v; } if (d > 6) return false; c.i++; C.done++; io.sfx('take'); io.card(c); return c.i >= t.path.length; }, goal: (C) => ({ x: C.cart.x, y: C.cart.y + 40, in: 1 }), hud: (C, t) => [C.cart && C.cart.st === 2 ? '수레에 붙은 적을 떼어 내요' : t.txt, (C.cart ? C.cart.i - 1 : 0) + '/' + (t.path.length - 1)] },
  /** 지키기: 쉬는 시간 → 물결 → 다 막으면 카드. 지점이 무너지면 진다 */
  siege: { size: t => t.waves, step(C, t, dt, io) {
    const b = C.base, A = io.mobs().filter(e => !e.dead && e.siege); if (b.fl > 0) b.fl -= dt; t.w |= 0;
    if (t.on2 && !A.length) { t.on2 = 0; t.w++; C.done++; t.rest = 3; b.hp = Math.min(1, b.hp + .15); io.sfx('take'); io.say(t.w + '번째 공격을 막았어요!', t.w < t.waves ? '곧 다음 적이 와요' : '', 1300); io.card(b); return t.w >= t.waves; }
    if (!t.on2 && (t.rest = (t.rest ?? 2) - dt) <= 0) { t.on2 = 1; io.sfx('siren'); io.say(t.w + 1 + '번째 공격!', '우리 지점을 지켜요', 1300); wave(C.s, t.w).forEach((k, i) => { const w = t.from[(i + t.w) % t.from.length], e = io.mob(k, { x: w[0] + (i % 3 - 1) * 34, y: w[1] + (i % 2) * 44 }, { id: -2 }); if (e) { e.aw = 1; e.siege = 1; e.hp = e.mh *= .6; io.first(e.rl); } }); } return false;
  }, goal: C => ({ x: C.base.x, y: C.base.y + 110 }), hud: (C, t) => ['지점 ' + Math.ceil(C.base.hp * 100) + '%', Math.min(t.waves, (t.w | 0) + 1) + '/' + t.waves + '번째'] },
  /** 군단 문: 지나가면 그쪽 숫자만큼 개미가 늘거나 준다 */
  rows: { size: () => 2, step(C, t, dt, io) {
    const P = io.P; for (const r of C.rows) { if (r.st) continue; const g = r.L.find(q => Math.abs(P.x - q.x) < (r.flat ? 22 : q.w / 2) && Math.abs(P.y - q.y) < (r.flat ? q.w / 2 : 22)); if (!g) continue; r.st = 1; g.hit = 1; const n0 = C.army; C.army = cl(Math.floor(calc(g.t, C.army)), 1, 99); io.sfx(C.army >= n0 ? 'take' : 'bad'); io.ring(P.x, P.y, 20, 200, C.army >= n0 ? '#4F9BE8' : '#E4482E'); io.say(g.t + (C.army >= n0 ? '!' : '…'), '우리 개미 ' + C.army + '마리', 900); }
    if (!t.half && C.rows.filter(r => r.st).length * 2 >= C.rows.length) { t.half = 1; C.done++; io.card(P); } if (hyp(t.x - P.x, t.y - P.y) > 120) return false; C.done++; io.card(P); return true;
  }, goal(C, t, io) { const P = io.P, r = C.rows.filter(r => !r.st && (r.flat ? Math.abs(r.L[0].x - P.x) : Math.abs(r.L[0].y - P.y)) < 560).sort((a, b) => a.u - b.u)[0]; if (!r) return { x: t.x, y: t.y }; const g = r.L.reduce((a, b) => calc(a.t, C.army) >= calc(b.t, C.army) ? a : b), away = Math.sign(r.flat ? t.x - g.x : t.y - g.y); return Math.abs(r.flat ? g.y - P.y : g.x - P.x) > g.w * .3 && Math.abs(r.flat ? g.x - P.x : g.y - P.y) < 150 ? { x: r.flat ? P.x : g.x, y: r.flat ? g.y : P.y, go: 1 } : { x: g.x + (r.flat ? away * 40 : 0), y: g.y + (r.flat ? 0 : away * 40), go: 1 }; }, hud: C => ['우리 개미', C.army + '마리'] },
  /** 부수기 */
  brk: { size: () => 3, begin: (C, t) => { t.all = C.bld.filter(b => b.hp && b.k !== 'base').length; t.num = Math.min(t.num, t.all); }, step(C, t, dt, io) { t.m = t.all - C.bld.filter(b => b.hp && b.k !== 'base').length; thirds(C, t, t.m / t.num, io); if (t.m < t.num) return false; C.done++; io.card(io.P); return true; }, goal(C, t, io) { const L = C.bld.filter(b => b.hp && b.k !== 'base'); return L.length ? { ...pos(near1(L, io.P)), brk: 1 } : null; }, hud: (C, t) => [t.txt || '부숴요', (t.m | 0) + '/' + t.num] },
  /** 칸 칠하기: 밟으면 칠해지고 적이 밟으면 지워진다 */
  paint: { size: () => 3, step(C, t, dt, io) { const P = io.P; for (const q of t.L) if (!q.on && Math.abs(P.x - q.x) < 50 && Math.abs(P.y - q.y) < 50) { q.on = 1; q.t = 0; io.sfx('tick'); } if ((t.et = (t.et || 0) - dt) <= 0) { t.et = .5; for (const e of io.mobs()) if (!e.dead && e.aw && e.rl !== 'mini') for (const q of t.L) if (q.on && Math.abs(e.x - q.x) < 40 && Math.abs(e.y - q.y) < 40 && io.rnd() < .3) q.on = 0; } const n = t.L.filter(q => q.on).length, m = Math.ceil(t.L.length * .9); t.m = Math.max(t.m | 0, n); t.now = n; thirds(C, t, t.m / m, io); if (n < m) return false; C.done++; io.card(P); return true; }, goal: (C, t, io) => { const L = t.L.filter(q => !q.on); return L.length ? { ...pos(near1(L, io.P)), go: 1 } : null; }, hud: (C, t) => [t.txt || '칸을 칠해요', (t.now | 0) + '/' + Math.ceil(t.L.length * .9)] },
  /** 문 고르기: 셋 가운데 하나. 무엇이 나올지는 들어가 봐야 안다 */
  doors: { size: t => t.num, begin(C, t) { t.w = 0; t.set = null; }, step(C, t, dt, io) {
    if (t.wait > 0) { t.wait -= dt; return false; } if (!t.set) { if (io.mobs().some(e => !e.dead && e.rl !== 'hunt') && (t.max = (t.max ?? 16) - dt) > 0) return false; if (t.w >= t.num) return true; t.max = 16; const K = ['gold', 'fight', 'pal']; for (let i = 2; i > 0; i--) { const j = Math.floor(io.rnd() * (i + 1));[K[i], K[j]] = [K[j], K[i]]; } t.set = K.map((k, i) => ({ k, x: C.arena.x + (i - 1) * 170, y: C.arena.y - 130, hue: i })); io.sfx('turn'); return false; }
    const g = t.set.find(q => hyp(q.x - io.P.x, q.y - io.P.y) < 46); if (!g) return false; t.set = null; t.w++; C.done++; t.wait = 1; io.door(g.k, t.w); io.card(io.P); return false;
  }, goal: (C, t, io) => t.set ? { ...pos(near1(t.set, io.P)), go: 1 } : null, hud: (C, t) => [t.set ? '문 하나를 골라요' : t.txt || '문 너머', Math.min(t.num, (t.w | 0) + (t.set ? 1 : 0)) + '/' + t.num] }
};
/** OX 퀴즈: 늘 맞는 기초 상식만. [글, 맞으면 1] */
export const OX = [['PER은 주가를 주당순이익으로 나눈 값이다', 1], ['배당락일에 사도 이번 배당을 받는다', 0], ['금리가 오르면 채권 가격은 내린다', 1], ['시가총액은 주가 곱하기 주식 수다', 1], ['ROE는 부채가 얼마나 많은지를 뜻한다', 0], ['인버스 상품은 지수가 내리면 오른다', 1], ['2배 레버리지는 오래 들어도 늘 딱 2배다', 0], ['공매도는 빌려서 먼저 파는 것이다', 1], ['유상증자를 하면 주식 수가 줄어든다', 0], ['PBR 1배는 주가와 장부 가치가 같다는 뜻이다', 1], ['분할 매수는 한 번에 다 사는 것이다', 0], ['액면분할을 하면 회사 가치가 두 배가 된다', 0], ['ETF는 거래소에서 사고팔 수 있다', 1], ['코스피의 하루 상한가는 30%다', 1], ['미국 주식에도 30% 상한가가 있다', 0], ['손절은 이익이 난 주식을 파는 것이다', 0], ['자사주를 소각하면 주식 수가 줄어든다', 1], ['한국 차트에서 빨간 봉은 오른 날이다', 1], ['미국 차트는 보통 초록이 오른 날이다', 1], ['환율이 오르면 달러의 원화 가치도 오른다', 1], ['배당 수익률은 주가가 내리면 낮아진다', 0], ['EPS는 주식 한 주가 벌어들인 순이익이다', 1]];
const q3 = (C, t, k, io) => { thirds(C, t, k, io); if (k < 1) return false; C.done++; io.card(io.P); return true; }, stay = P => ({ x: P.x, y: P.y, in: 1, go: 1 });
Object.assign(TASK, {
  /** 번호 순서대로 지나간다 */
  chain: { size: () => 3, step(C, t, dt, io) { const q = t.L[t.i]; if (q && hyp(q.x - io.P.x, q.y - io.P.y) < (t.r || 62)) { q.on = 0; t.i++; io.sfx('take'); io.ring(q.x, q.y, 20, 190, '#F4C553'); } return q3(C, t, t.i / t.L.length, io); }, goal: (C, t) => { const q = t.L[t.i]; return q ? { x: q.x, y: q.y, go: 1 } : null; }, hud: (C, t) => [t.txt || '차례로 지나가요', t.i + '/' + t.L.length] },
  /** 초록이면 가고 빨강이면 멈춘다 */
  stopgo: { size: () => 3, begin: (C, t, io) => { t.c = 2.6; t.m = 0; t.d0 = hyp(t.x - io.P.x, t.y - io.P.y); t.best = t.d0; t.px = io.P.x; t.py = io.P.y; }, step(C, t, dt, io) {
    const P = io.P, mv = hyp(P.x - t.px, P.y - t.py) / Math.max(.001, dt); t.px = P.x; t.py = P.y; if ((t.c -= dt) <= 0) { t.m = (t.m + 1) % 3; t.c = t.m === 0 ? 1.7 + io.rnd() * 1.6 : t.m === 1 ? .75 : 1.7; io.sfx(t.m === 2 ? 'siren' : 'turn'); t.gr = .28; } C.red = t.m === 2; if (t.gr > 0) t.gr -= dt;
    if (t.m === 2 && !(t.gr > 0) && mv > 46) { t.hc = (t.hc || 0) - dt; if (t.hc <= 0) { t.hc = .7; io.harm(13, 'gate'); io.say('움직였어요!', '빨간불에는 손을 떼요', 700); } }
    const d = hyp(t.x - P.x, t.y - P.y); t.best = Math.min(t.best, d); thirds(C, t, 1 - t.best / t.d0, io); if (d > 120) return false; while ((t.p3 | 0) < 2) { t.p3 = (t.p3 | 0) + 1; C.done++; } C.red = false; C.done++; io.card(P); return true;
  }, goal: (C, t, io) => t.m ? stay(io.P) : { x: t.x, y: t.y, go: 1 }, hud: (C, t) => t.m === 2 ? ['멈춰요!', ''] : t.m === 1 ? ['곧 멈춰요', ''] : ['지금 가요!', ''] },
  /** 하나씩 들어 같은 색 통에 넣는다 */
  carry: { size: () => 3, step(C, t, dt, io) {
    const P = io.P; if (C.hand == null) { const q = t.L.find(q => q.on && hyp(q.x - P.x, q.y - P.y) < 50); if (q) { q.on = 0; C.hand = q.h; io.sfx('turn'); } } else { const b = t.bins.find(b => hyp(b.x - P.x, b.y - P.y) < 74); if (b && b.h === C.hand) { C.hand = null; t.ct = (t.ct | 0) + 1; b.fl = .4; io.sfx('take'); io.ring(b.x, b.y, 20, 170, HUE[b.h]); } else if (b && !(t.w > 0)) { t.w = 1.6; io.sfx('bad'); io.say('색이 달라요', '', 600); } } if (t.w > 0) t.w -= dt; for (const b of t.bins) if (b.fl > 0) b.fl -= dt;
    return q3(C, t, (t.ct | 0) / t.L.length, io);
  }, goal(C, t, io) { if (C.hand != null) { const b = t.bins.find(b => b.h === C.hand); return { x: b.x, y: b.y, go: 1 }; } const q = nearP(C, t.L.filter(q => q.on), io.P); return q ? { x: q.x, y: q.y } : null; }, hud: (C, t) => [C.hand == null ? t.txt || '하나 들어요' : ['빨강', '파랑', '초록'][C.hand] + ' 통으로', (t.ct | 0) + '/' + t.L.length] },
  /** 공을 몰아 골대에 넣는다 */
  ball: { size: () => 3, begin: (C, t) => { C.ball = { x: C.arena.x, y: C.arena.y, vx: 0, vy: 0, a: 0 }; }, step(C, t, dt, io) {
    const b = C.ball, P = io.P, kick = (o, r, v) => { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy) || 1; if (d > r) return 0; b.vx = dx / d * v; b.vy = dy / d * v; b.x = o.x + dx / d * (r + 1); b.y = o.y + dy / d * (r + 1); return 1; }; if (b.out > 0) { b.out -= dt; if (b.out <= 0) Object.assign(b, { x: C.arena.x, y: C.arena.y, vx: 0, vy: 0 }); return false; }
    if (kick(P, 52, 470) && !(t.kc > 0)) { t.kc = .25; io.sfx('knock'); } if (t.kc > 0) t.kc -= dt; for (const e of io.mobs()) if (!e.dead && e.rl !== 'run' && hyp(e.x - b.x, e.y - b.y) < 42) { kick(e, 42, 190); break; }
    const f = Math.exp(-.75 * dt); b.vx *= f; b.vy *= f; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.vx * dt * .03; push(C, b, 24) && (b.vx *= -.5, b.vy *= -.5); if (Math.abs(b.x) > C.W - 30) { b.x = Math.sign(b.x) * (C.W - 30); b.vx *= -.8; } if (Math.abs(b.y) > C.H - 30) { b.y = Math.sign(b.y) * (C.H - 30); b.vy *= -.8; }
    const g = t.gate; if (Math.abs(b.x - g.x) < g.w / 2 && Math.abs(b.y - g.y) < g.h / 2) { t.ct = (t.ct | 0) + 1; b.out = 1.3; io.sfx('take'); io.say('골!', t.ct + ' 대 0', 1200); io.ring(g.x, g.y, 30, 420, '#F4C553'); io.cheer(); } return q3(C, t, (t.ct | 0) / t.num, io);
  }, goal(C, t, io) { const b = C.ball, P = io.P, g = t.gate, dx = b.x - g.x, dy = b.y - g.y, d = hyp(dx, dy) || 1, ux = dx / d, uy = dy / d, px = P.x - b.x, py = P.y - b.y, pd = hyp(px, py) || 1, al = (px * ux + py * uy) / pd; if (b.out > 0) return { x: C.arena.x + 150, y: C.arena.y, go: 1 }; if (al > .86) return { x: b.x - ux * 30, y: b.y - uy * 30, go: 1 }; const s = px * -uy + py * ux > 0 ? 1 : -1, bx = b.x + ux * 92, by = b.y + uy * 92; return al < 0 ? { x: cl(b.x - uy * 105 * s + ux * 20, -C.W + 30, C.W - 30), y: cl(b.y + ux * 105 * s + uy * 20, -C.H + 30, C.H - 30), go: 1 } : { x: cl(bx, -C.W + 24, C.W - 24), y: cl(by, -C.H + 24, C.H - 24), go: 1 }; }, hud: (C, t) => [t.txt || '골대에 넣어요', (t.ct | 0) + '/' + t.num] },
  /** 튀어나온 것을 밟는다. 빨간 폭탄은 밟으면 안 된다 */
  whack: { size: () => 3, step(C, t, dt, io) {
    const P = io.P; if ((t.c = (t.c ?? .6) - dt) <= 0) { t.c = Math.max(.55, 1.05 - (t.ct | 0) * .03); const L = t.L.filter(q => !q.on && hyp(q.x - P.x, q.y - P.y) > 60); if (L.length) { const q = L[Math.floor(io.rnd() * L.length)]; q.on = 1; q.v = 2.3; q.bad = (t.kn = (t.kn | 0) + 1) % 4 === 0 ? 1 : 0; } }
    for (const q of t.L) if (q.on) { q.v -= dt; if (q.v <= 0) { q.on = 0; continue; } if (hyp(q.x - P.x, q.y - P.y) < 50) { q.on = 0; if (q.bad) { io.harm(13, 'zone'); io.sfx('bad'); io.puff(q.x, q.y); io.say('폭탄이에요!', '빨간 건 밟지 마요', 700); } else { t.ct = (t.ct | 0) + 1; io.sfx('knock'); io.ring(q.x, q.y, 12, 110, '#F4C553'); io.blast(q.x, q.y, 90); } } } return q3(C, t, (t.ct | 0) / t.num, io);
  }, goal: (C, t, io) => { const L = t.L.filter(q => q.on && !q.bad && q.v > .3); return L.length ? { ...pos(near1(L, io.P)), go: 1 } : { x: C.arena.x, y: C.arena.y, go: 1 }; }, hud: (C, t) => [t.txt || '튀어나오면 밟아요', Math.min(t.num, t.ct | 0) + '/' + t.num] },
  /** 고리가 줄어들어 딱 맞을 때 그 안에 있으면 성공 */
  beat: { size: () => 3, step(C, t, dt, io) {
    const P = io.P, a = C.arena; if (!t.q) { if ((t.w = (t.w ?? 1) - dt) > 0) return false; const r = 170 + io.rnd() * 90, g = io.rnd() * TAU; t.m = Math.max(1.05, 1.6 - (t.ct | 0) * .04); t.q = { x: cl(P.x + Math.cos(g) * r, a.x - a.w + 90, a.x + a.w - 90), y: cl(P.y + Math.sin(g) * r, a.y - a.h + 90, a.y + a.h - 90), v: t.m }; }
    const q = t.q; q.v -= dt; if (q.v > 0) return false; t.q = null; t.w = .3; if (hyp(q.x - P.x, q.y - P.y) < 74) { t.ct = (t.ct | 0) + 1; t.co = (t.co | 0) + 1; io.sfx('knock'); io.ring(q.x, q.y, 24, 300, '#FF7EDB'); io.blast(q.x, q.y, 210); if (t.co % 4 === 0) io.say(t.co + '연속!', '', 600); } else { t.co = 0; io.harm(7, 'zone'); } return q3(C, t, (t.ct | 0) / t.num, io);
  }, goal: (C, t) => t.q ? { x: t.q.x, y: t.q.y, in: 1, go: 1 } : null, hud: (C, t) => [t.txt || '박자에 맞춰 밟아요', (t.ct | 0) + '/' + t.num] },
  /** 움직이는 빛 안에 머문다. walk 면 내가 안에 있을 때만 빛이 나아간다 */
  follow: { size: () => 3, begin: (C, t) => { t.l = { x: t.path[0][0], y: t.path[0][1], i: 1, r: t.r || 128 }; t.len = 0; for (let i = 1; i < t.path.length; i++) t.len += hyp(t.path[i][0] - t.path[i - 1][0], t.path[i][1] - t.path[i - 1][1]); t.go_ = 0; C.sun = t.l; }, step(C, t, dt, io) {
    const l = t.l, P = io.P, in_ = l.in = hyp(l.x - P.x, l.y - P.y) < l.r; if (in_) { t.v_ = (t.v_ || 0) + dt; t.cold = 0; } else if ((t.cold = (t.cold || 0) + dt) > 2.4) { t.cold = 1.2; io.harm(7, 'zone'); } if (!t.walk || in_) { const p = t.path[l.i % t.path.length]; if (p && (!t.walk || l.i < t.path.length)) { const d = hyp(p[0] - l.x, p[1] - l.y) || 1, v = Math.min(d, (t.v || 84) * dt); l.x += (p[0] - l.x) / d * v; l.y += (p[1] - l.y) / d * v; t.go_ += v; if (d < 6) l.i++; } }
    const k = t.walk ? l.i >= t.path.length ? 1 : Math.min(.99, t.go_ / t.len) : (t.v_ || 0) / t.sec; if (q3(C, t, k, io)) { C.sun = null; return true; } return false;
  }, goal: (C, t) => ({ x: t.l.x, y: t.l.y, in: 1 }), hud: (C, t) => [t.txt || '빛 안에 머물러요', Math.min(100, Math.floor((t.walk ? t.go_ / t.len : (t.v_ || 0) / t.sec) * 100)) + '%'] },
  /** 왼쪽 O, 오른쪽 X. 시간이 다 되었을 때 서 있는 쪽이 답이다 */
  quiz: { size: () => 3, begin(C, t, io) { const L = OX.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(io.rnd() * (i + 1));[L[i], L[j]] = [L[j], L[i]]; } t.Q = L; t.i = 0; t.v = 7; }, step(C, t, dt, io) {
    const P = io.P, a = C.arena, q = t.Q[t.i % t.Q.length]; if (t.res > 0) { t.res -= dt; if (t.res <= 0) { t.i++; t.v = 7; t.say = null; } return false; } t.v -= dt; if (t.v > 0) return false; const ok = (P.x < a.x ? 1 : 0) === q[1]; t.res = 1.5; t.ok = ok; if (ok) { t.ct = (t.ct | 0) + 1; io.sfx('take'); io.cheer(); io.blast(a.x + (q[1] ? -a.w / 2 : a.w / 2), a.y, 300); } else { io.sfx('bad'); io.harm(12, 'zone'); rush(C, 4, 8, io); } io.say(ok ? '정답!' : '땡!', '답은 ' + (q[1] ? 'O' : 'X') + '예요', 1400); return q3(C, t, (t.ct | 0) / t.num, io);
  }, goal(C, t, io) { const a = C.arena, q = t.Q && t.Q[t.i % t.Q.length]; if (!q || t.res > 0) return null; if (t.ai !== t.i) { t.ai = t.i; t.as = io.rnd() < .85 ? q[1] : 1 - q[1]; } return { x: a.x + (t.as ? -1 : 1) * a.w * .5, y: a.y + 40, in: 1, go: 1 }; }, hud: (C, t) => [t.res > 0 ? t.ok ? '정답!' : '땡!' : '맞으면 O, 틀리면 X', t.res > 0 ? '' : Math.ceil(Math.max(0, t.v)) + '초'] }
});
export const HUE = ['#E4482E', '#4F7FD0', '#3FA06A'];
/** 걸어서 가까운 것 */
const walk = (C, P, q) => { const d = hyp(q.x - P.x, q.y - P.y); if (C.fly || d < 90 || sees(C, P, q)) return d; const F = field(C, P.x, P.y), i = F.D[free(C.blk, cell(q.x, q.y))]; return i < 0 ? d * 3 : Math.max(d, i * Z * .85); };
const nearP = (C, L, P) => L.length ? L.map(q => [walk(C, P, q), q]).reduce((a, b) => a[0] <= b[0] ? a : b)[1] : null;
const pos = q => ({ x: q.x, y: q.y, e: q.hp !== undefined && q.rl ? q : undefined });
/** 군단 문 글자 → 새 수 */
export const calc = (t, n) => { const v = +t.slice(1); return t[0] === '+' ? n + v : t[0] === '×' ? n * v : t[0] === '÷' ? n / v : n - v; };
/** 지키기의 한 물결 */
export const wave = (s, i) => { const k = RK.filter(q => ROLE[q].from <= s && !['call', 'turret', 'thief', 'mole', 'ghost'].includes(q)), n = 5 + i * 2 + Math.min(4, s >> 3), L = []; for (let j = 0; j < n; j++) L.push(j % 3 === 2 ? k[(j + i + s) % k.length] : 'grunt'); return L; };
/** 이 판에 나오는 적(안내에 쓴다) */
export const cast = C => [...new Set([...C.grp.flatMap(g => g.L), ...C.steps.flatMap(t => t.feed ? t.feed.k.split(',') : []), ...C.steps.flatMap(t => t.k === 'siege' ? [0, 1, 2].flatMap(i => wave(C.s, i)) : [])])];

// ── 벽
export const solid = (C, b) => b.k === 'gate' ? C.si <= b.d : b.nt == null || b.nt === (C.night ? 1 : 0);
/** 벽이 바뀌었다(부서지거나 열렸다): 길 찾기를 새로 한다 */
export const redo = C => { C.ver++; C.blk = null; C.navs = null; };
/** 둥근 것(o, 반지름 r)을 건물 밖으로 민다. 부딪쳤으면 true */
export function push(C, o, r) { let hit = false; if (C.fly && o === C.fly) return false; for (const b of C.bld) { if (!solid(C, b)) continue; const hw = b.w / 2 + r, hh = b.h / 2 + r, dx = o.x - b.x, dy = o.y - b.y; if (Math.abs(dx) >= hw || Math.abs(dy) >= hh) continue; const px = hw - Math.abs(dx), py = hh - Math.abs(dy); if (px < py) o.x = b.x + (dx < 0 ? -hw : hw); else o.y = b.y + (dy < 0 ? -hh : hh); hit = true; } return hit; }
export const inside = (C, x, y, m = 0) => C.bld.some(b => solid(C, b) && Math.abs(x - b.x) < b.w / 2 + m && Math.abs(y - b.y) < b.h / 2 + m);
/** (x,y)에서 a 방향으로 나간 빛이 벽에 닿는 거리(없으면 len) */
export function reach(C, x, y, a, len) { const ux = Math.cos(a), uy = Math.sin(a); let best = len; for (const b of C.bld) { if (!solid(C, b)) continue; const x0 = b.x - b.w / 2, x1 = b.x + b.w / 2, y0 = b.y - b.h / 2, y1 = b.y + b.h / 2; let t0 = 0, t1 = best; for (const [p, u, lo, hi] of [[x, ux, x0, x1], [y, uy, y0, y1]]) { if (Math.abs(u) < 1e-6) { if (p < lo || p > hi) { t0 = 1; t1 = 0; } continue; } const a_ = (lo - p) / u, b_ = (hi - p) / u; t0 = Math.max(t0, Math.min(a_, b_)); t1 = Math.min(t1, Math.max(a_, b_)); } if (t0 < t1) best = t0; } return best; }
export const sees = (C, a, b) => { const d = hyp(b.x - a.x, b.y - a.y); return reach(C, a.x, a.y, Math.atan2(b.y - a.y, b.x - a.x), d) >= d - 1; };
// ── 길 찾기: 50짜리 칸으로 목표에서 거꾸로 번져 나간 거리표
const Z = 40, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
let NX = 1, NY = 1, W = 700, H = 700; const dim = C => { W = C.W; H = C.H; NX = Math.ceil(W * 2 / Z); NY = Math.ceil(H * 2 / Z); }, cell = (x, y) => cl(Math.floor((y + H) / Z), 0, NY - 1) * NX + cl(Math.floor((x + W) / Z), 0, NX - 1), mid = i => [(i % NX + .5) * Z - W, (Math.floor(i / NX) + .5) * Z - H];
const blocked = C => { dim(C); if (C.blk && C.blkS === C.si + (C.night ? .5 : 0)) return C.blk; C.navs = null; C.blkS = C.si + (C.night ? .5 : 0); return C.blk = Array.from({ length: NX * NY }, (_, i) => { const p = mid(i); return Math.abs(p[0]) > W - 16 || Math.abs(p[1]) > H - 16 || inside(C, p[0], p[1], 17); }); };
/** 막힌 칸이면 가장 가까운 빈 칸 */
const free = (B, i) => { if (!B[i]) return i; const c = i % NX, r = Math.floor(i / NX); let b = i, bd = 1e9; for (let y = -3; y < 4; y++) for (let x = -3; x < 4; x++) { const a = c + x, e = r + y; if (a < 0 || e < 0 || a >= NX || e >= NY || B[e * NX + a]) continue; const d = x * x + y * y; if (d < bd) { bd = d; b = e * NX + a; } } return b; };
export function field(C, x, y) {
  const B = blocked(C), g = free(B, cell(x, y)), key = g, M = C.navs || (C.navs = new Map()); let F = M.get(key); if (F) return F; const D = new Int16Array(NX * NY).fill(-1), Q = [g]; D[g] = 0;
  for (let h = 0; h < Q.length; h++) { const i = Q[h], c = i % NX, r = Math.floor(i / NX); for (let k = 0; k < 4; k++) { const a = c + N8[k][0], b = r + N8[k][1]; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const j = b * NX + a; if (D[j] >= 0 || B[j]) continue; D[j] = D[i] + 1; Q.push(j); } } F = { D }; if (M.size > 30) M.delete(M.keys().next().value); M.set(key, F); return F;
}
/** 몸이 지나갈 만큼 넓게 비어 있는가 */
const clear = (C, a, b, m = 16) => { const d = hyp(b.x - a.x, b.y - a.y), n = Math.max(1, Math.ceil(d / 18)); for (let i = 1; i <= n; i++) if (inside(C, a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, m)) return false; return true; };
/** 지금 자리에서 목표로 가는 방향. 곧장 갈 수 있으면 곧장, 아니면 길을 따라 몇 칸 앞의 보이는 자리로 */
export function way(C, p, x, y) {
  const to = (a, b) => { const d = hyp(a - p.x, b - p.y) || 1; return [(a - p.x) / d, (b - p.y) / d]; }; if (C.fly === p || clear(C, p, { x, y }, 13)) return to(x, y); const B = blocked(C), F = field(C, x, y); let i = free(B, cell(p.x, p.y)), best = mid(i); if (F.D[i] < 0) return to(x, y);
  for (let k = 0; k < 9 && F.D[i] > 0; k++) { const c = i % NX, r = Math.floor(i / NX); let n = -1, v = F.D[i]; for (const [dx, dy] of N8) { const a = c + dx, e = r + dy; if (a < 0 || e < 0 || a >= NX || e >= NY) continue; const j = e * NX + a, w = F.D[j]; if (w < 0 || dx && dy && (B[r * NX + a] || B[e * NX + c])) continue; if (w < v) { v = w; n = j; } } if (n < 0) break; i = n; const m = mid(i); if (!clear(C, p, { x: m[0], y: m[1] }, 12) && k > 0) break; best = m; }
  return to(best[0], best[1]);
}

// ── 흐름
const FEEDR = (C, io, side) => { const P = io.P; for (let i = 0; i < 10; i++) { const a = side === 'E' ? io.rnd() * 1.4 - .7 : side === 'W' ? Math.PI + io.rnd() * 1.4 - .7 : side === 'N' ? -Math.PI / 2 + io.rnd() * 1.4 - .7 : side === 'S' ? Math.PI / 2 + io.rnd() * 1.4 - .7 : io.rnd() * TAU, r = (330 + io.rnd() * 90) / Math.min(1.1, C.zoom), x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r * 1.2; if (Math.abs(x) > C.W - 24 || Math.abs(y) > C.H - 24 || inside(C, x, y, 20) || !io.inAr(x, y)) continue; return { x, y }; } return null; };
/** 계속 나오는 적. f = { k: 'mini' 또는 'grunt,dash', per 초당, cap 최대, side 어느 쪽에서 } */
function feedStep(C, f, dt, io) { f.c = (f.c || 0) + dt * f.per; if (f.c < 1) return; f.c = Math.min(3, f.c - 1); const n = io.mobs().filter(e => !e.dead && e.grp === -3).length; if (n >= f.cap) return; const K = f.k.split(','), k = K[(f.i = (f.i | 0) + 1) % K.length], p = FEEDR(C, io, f.side); if (!p) return; const e = k === 'run' ? io.run(p) : io.mob(k, p, { id: -3 }); if (e) { e.aw = 1; e.grp = -3; if (k !== 'run' && k !== 'mini') io.first(k); } }
/** io: P, t, rnd, kills(), mobs(), mob(역할, 자리, 무리), run(자리), say, sfx, ring, puff, card(), got(물건), door(종류), harm(d, 까닭), zone, laser, fan, start() 대장 시작, first(역할), next(할 일) */
export function step(C, dt, io) {
  const P = io.P; C.tm += dt; if (C.rush > 0) rushStep(C, dt, io); worldStep(C, dt, io); if (C.boss) return; const t = C.steps[C.si];
  if (!t) { const a = C.arena; if (!C.steps.length ? C.tm > 1.2 : Math.abs(P.x - a.x) < a.w - 40 && Math.abs(P.y - a.y) < a.h - 40) { C.boss = true; C.pr = .3; io.start(); } return; }
  if (!t.on) { t.on = 1; TASK[t.k].begin?.(C, t, io); io.next(t, C.si); }
  if (t.feed) feedStep(C, t.feed, dt, io); if (C.hunter && !C.hunter.e) { C.hunter.e = io.hunter(C.hunter.x, C.hunter.y); }
  const L = io.mobs(); for (const g of C.grp) {
    if (g.si != null && g.si > C.si || g.st > 2) continue;
    if (g.st === 0) { if (hyp(P.x - g.x, P.y - g.y) < 760) { g.st = 1; g.L.forEach((k, i) => { const a = i * 2.4 + g.id, r = g.r ? 26 + Math.sqrt(i / g.L.length) * g.r : 30 + g.L.length * 5, p = { x: g.x + Math.cos(a) * r, y: g.y + Math.sin(a) * r * .8 }; p.x = cl(p.x, -C.W + 26, C.W - 26); p.y = cl(p.y, -C.H + 26, C.H - 26); push(C, p, 18); io.mob(k, p, g); }); if (g.cap) io.cap({ x: g.x, y: g.y - 26 }, g); g.n = L.filter(e => e.grp === g.id && !e.dead).length; } continue; }
    const A = L.filter(e => e.grp === g.id && !e.dead); g.left = A.length;
    if (g.st === 1 && A.some(e => e.hp < e.mh || hyp(e.x - P.x, e.y - P.y) < (g.see || 285) && sees(C, e, P))) { g.st = 2; io.sfx('wake'); for (const e of A) { e.aw = 1; io.first(e.rl); } }
    if (g.st === 2 && (g.ck = (g.ck || 0) + dt) > 2) { g.ck = 0; const F = C.fly ? null : field(C, P.x, P.y); if (F) for (const e of A) if (F.D[free(C.blk, cell(e.x, e.y))] < 0 && F.D[free(C.blk, cell(g.x, g.y))] >= 0) { e.x = g.x; e.y = g.y; io.ring(e.x, e.y, 10, 60, '#FFFCF4'); } }
    if (!A.length) { g.st = 3; if (g.si != null) { C.done++; io.sfx('take'); io.ring(P.x, P.y, 20, 260, '#F4C553'); } io.card(g); }
  }
  C.pr = Math.min(.8, C.done / Math.max(1, C.need) * .8);
  if (TASK[t.k].step(C, t, dt, io)) { t.end = 1; C.si++; redo(C); if (C.si >= C.steps.length) { C.open = true; io.sfx('open'); } io.did(t, C.si); }
}
/** 판의 장치: 발판·빛 문·순찰등·흐르는 바닥·쫓아오는 벽·낮과 밤 */
function worldStep(C, dt, io) {
  const P = io.P; if (C.nightT) { C.nt = (C.nt ?? C.nightT) - dt; C.ntw = C.nt < 1.4; if (C.nt <= 0) { C.nt = C.nightT; C.night = !C.night; redo(C); io.sfx('turn'); io.day(C.night); } }
  if (!C.boss || C.sp.railB) for (const r of C.rails) railStep(C, r, dt, io); if (!C.boss) for (const q of C.geys) { q.t += dt; if (q.t > 4.4) { q.t = 0; q.up = .8; io.sfx('knock'); io.puff(q.x, q.y); if (hyp(q.x - P.x, q.y - P.y) < 84) io.lift(); io.blast(q.x, q.y, 104); } if (q.up > 0) q.up -= dt; }
  if (C.sp.crumble && !C.boss) crumble(C, dt, io); if (C.sp.roul && !C.boss && (C.rl = (C.rl ?? 4) - dt) <= 0) { C.rl = 8.5; const L = ROUL.filter(k => k !== C.rk); C.rk = L[Math.floor(io.rnd() * L.length)]; io.sfx('turn'); io.roul(C.rk); if (C.rk === 'rush') rush(C, 5, 12); }
  for (const b of C.belts) if (Math.abs(P.x - b.x) < b.w / 2 && Math.abs(P.y - b.y) < b.h / 2 && C.fly !== P) { P.x += b.vx * dt; P.y += b.vy * dt; } if (C.boss) return;
  for (const q of C.pads) if (q.on && hyp(q.x - P.x, q.y - P.y) < 30) { q.on = 0; io.sfx('siren'); io.say('경보 발판을 밟았어요!', '돌격대가 몰려와요. 7초만 버텨요', 1500); rush(C, 7, 11 + Math.min(12, C.s >> 1), io); }
  for (const g of C.gates) { g.t = (g.t + dt) % 4.2; g.on = g.t > 2.7; g.warn = g.t > 1.9 && !g.on; const a = g.v ? P.x - g.x : P.y - g.y, b = g.v ? P.y - g.y : P.x - g.x; if (g.on && Math.abs(a) < 13 && Math.abs(b) < g.w / 2) io.harm(16, 'gate'); }
  for (const l of C.lights) { const p = l.path[l.i], d = hyp(p[0] - l.x, p[1] - l.y); if (d < 8) l.i = (l.i + 1) % l.path.length; else { l.x += (p[0] - l.x) / d * l.v * dt; l.y += (p[1] - l.y) / d * l.v * dt; } l.see = hyp(l.x - P.x, l.y - P.y) < l.r; if (l.see && !(C.alarm > C.tm)) { C.alarm = C.tm + 7; io.sfx('siren'); io.say('불빛에 들켰어요!', '돌격대를 따돌려요', 1200); rush(C, 5, 9 + (C.s >> 2), io); } }
  const m = C.steps[C.si]?.doom; if (m) { const s = m.dir, k = m.ax, q = m.p ??= P[k] - s * 420; m.p = Math.max(s * P[k] - 560, s * q + m.v * dt) * s; if (s * (P[k] - m.p) < 14) { m.hit = (m.hit || 0) - dt; if (m.hit <= 0) { m.hit = .8; io.harm(14, 'doom'); } P[k] += s * 90 * dt; } C.doom = m; } else C.doom = null;
}
/** 탈것: 1.3초 동안 길을 번쩍이고 지나간다. f = 앞머리 자리 */
export const RAIL = { w: 46, len: 330, run: 1.25, warn: 1.3 };
function railStep(C, r, dt, io) {
  const P = io.P, k = r.ax === 'y' ? 'x' : 'y', H_ = r.ax === 'y' ? C.W : C.H; r.t -= dt; r.warn = r.t < RAIL.warn && !r.go; if (r.t <= 0 && !r.go) { r.go = RAIL.run; io.sfx('turn'); } if (!(r.go > 0)) return; r.go -= dt; const span = 1000; const c0 = cl(P[k], -H_ + 500, H_ - 500);
  if (r.c == null) r.c = c0; const u = 1 - Math.max(0, r.go) / RAIL.run; r.f = r.c + r.d * (-span + u * (span * 2 + RAIL.len)); const b = r.f - r.d * RAIL.len, lo = Math.min(r.f, b), hi = Math.max(r.f, b); if (Math.abs(P[r.ax] - r.p) < RAIL.w && P[k] > lo && P[k] < hi) io.harm(17, 'gate'); io.smash(r, lo, hi, k); if (r.go <= 0) { r.go = 0; r.t = r.per; r.c = null; }
}
const ROUL = ['titan', 'tiny', 'gun', 'zoom', 'spin', 'gold', 'rush', 'halt', 'mend', 'dj', 'comet'];
/** 밟은 바닥은 1초 뒤에 무너졌다가 다시 언다 */
function crumble(C, dt, io) {
  const z = 118, P = io.P; if (!C.floor) { C.floor = []; const nx = Math.floor((C.W * 2 - 40) / z), ny = Math.floor((C.H * 2 - 40) / z); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) C.floor.push({ x: (i - (nx - 1) / 2) * z, y: (j - (ny - 1) / 2) * z, z, st: 0, t: 0 }); }
  let ch = 0; for (const q of C.floor) { const on = Math.abs(q.x - P.x) < z / 2 && Math.abs(q.y - P.y) < z / 2; if (q.st === 0) { if (on && !(P.roll > 0) && C.tm > 1.5) { q.st = 1; q.t = 1.15; } } else if ((q.t -= dt) <= 0) { if (q.st === 1) { q.st = 2; q.t = 4.6; q.b = { x: q.x, y: q.y, w: z - 6, h: z - 6, k: 'pit', tmp: 1 }; C.bld.push(q.b); ch = 1; io.puff(q.x, q.y); if (on) { io.harm(9, 'zone'); } } else { q.st = 0; C.bld = C.bld.filter(b => b !== q.b); ch = 1; } } }
  if (ch) redo(C);
}
/** 짧고 굵은 돌격: t 초 동안 n 명이 사방에서 달려온다. 한 대만 맞아도 쓰러진다 */
export function rush(C, t, n) { C.rush = t; C.rushT = t; C.rushN = n; C.rushGap = t * .72 / n; C.rushC = 0; }
function rushStep(C, dt, io) {
  C.rush -= dt; C.rushC -= dt; if (C.rushN > 0 && C.rushC <= 0) { C.rushC = C.rushGap; C.rushN--; for (let i = 0; i < 9; i++) { const a = io.rnd() * TAU, r = 250 + io.rnd() * 90, x = io.P.x + Math.cos(a) * r, y = io.P.y + Math.sin(a) * r * 1.15; if (inside(C, x, y, 20) || !io.inAr(x, y)) continue; io.run({ x, y }); break; } }
  if (C.rush <= 0) { C.rush = 0; for (const e of io.mobs()) if (e.rl === 'run' && e.grp !== -3 && !e.dead) { e.dead = true; io.puff(e.x, e.y); } io.calm(); }
}
/** 적 한 명의 움직임. [빠르기, x, y] 를 돌려준다. d 는 나까지의 거리, (ux,uy) 는 나를 향한 방향 */
export function mob(C, e, dt, d, ux, uy, io) {
  const P = io.P, sp = e.sp; if (e.rl === 'run' || e.rl === 'hunt') { if (e.rl === 'hunt' && e.stun > 0) { e.stun -= dt; return [0, 0, 0]; } const w = way(C, e, P.x, P.y); return [e.rl === 'hunt' ? sp + Math.min(40, C.tm * .4) : sp, w[0], w[1]]; }
  if (!e.aw) { e.wt = (e.wt || 0) - dt; if (e.wt <= 0) { e.wt = 1.2 + io.rnd() * 2; e.wa_ = io.rnd() * TAU; } const hx = e.hx - e.x, hy = e.hy - e.y, h = hyp(hx, hy); return h > 34 ? [26, hx / h, hy / h] : [12, Math.cos(e.wa_ || 0), Math.sin(e.wa_ || 0)]; }
  if (e.stun > 0) { e.stun -= dt; return [0, 0, 0]; } if (e.siege && C.base && e.rl !== 'heal' && d > 150) { const b = C.base, dx = b.x - e.x, dy = b.y - e.y, h = hyp(dx, dy); if (Math.abs(dx) < b.w / 2 + 34 && Math.abs(dy) < b.h / 2 + 34) { e.bt = (e.bt || 0) - dt; if (e.bt <= 0) { e.bt = 1; b.hp -= (e.rl === 'bomb' ? .07 : .011) * (1 + C.s * .01); b.fl = .2; io.sfx('knock'); if (e.rl === 'bomb') io.blow(e); if (b.hp <= 0) { b.hp = 0; io.fallen(); } } return [0, 0, 0]; } const w = way(C, e, b.x + (dx > 0 ? -1 : 1) * (Math.abs(dx) > Math.abs(dy) ? b.w / 2 + 24 : 0), b.y + (dy > 0 ? -1 : 1) * (Math.abs(dy) >= Math.abs(dx) ? b.h / 2 + 24 : 0)); return [sp * .82, w[0], w[1]]; } if (e.fz > 0) return [0, 0, 0];
  const fast = e.dr > 0 ? (e.dr -= dt, 1.45) : 1; if (fast > 1 && e.rl === 'grunt') { const w = way(C, e, P.x, P.y); return [sp * fast, w[0], w[1]]; }
  const see = d < 460 && sees(C, e, P), to = () => { if (see) return [ux, uy]; return way(C, e, P.x, P.y); };
  if (e.rl === 'snipe') { e.ab -= dt; if (e.ab <= 0 && see && d < 430) { e.ab = Math.max(2.6, 4 - C.s * .025); const a = Math.atan2(uy, ux); io.laser(e, a, reach(C, e.x, e.y, a, 620), 1.15); e.hold = 1.35; } if (e.hold > 0) { e.hold -= dt; return [0, 0, 0]; } if (d < 210) return [sp * 1.25, -ux, -uy]; if (see && d < 360) return [sp * .4, -uy, ux]; const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'bomb') { if (e.fuse > 0) { e.fuse -= dt; if (e.fuse <= 0) io.blow(e); return [0, 0, 0]; } if (d < 78) { e.fuse = 1; io.zone(e.x, e.y, 92, 1); io.sfx('tick'); return [0, 0, 0]; } const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'dash') { if (e.go > 0) { e.go -= dt; if (e.go <= 0) e.ab = 2.2 + io.rnd(); return [430, Math.cos(e.wa), Math.sin(e.wa)]; } if (e.rd > 0) { e.rd -= dt; if (e.rd <= 0) e.go = .62; return [0, 0, 0]; } e.ab -= dt; if (e.ab <= 0 && see && d < 330) { e.wa = Math.atan2(uy, ux); e.rd = .85; io.sfx('tick'); return [0, 0, 0]; } if (see && d < 170) return [sp, -ux * .3 - uy, -uy * .3 + ux]; const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'heal') { e.ab -= dt; if (e.ab <= 0) { e.ab = 2.6; const L = io.mobs().filter(q => q !== e && !q.dead && q.grp === e.grp && hyp(q.x - e.x, q.y - e.y) < 210 && q.hp < q.mh); for (const q of L) { q.hp = Math.min(q.mh, q.hp + q.mh * (e.siege ? .1 : .3)); io.ring(q.x, q.y, 10, 44, '#5FC98D'); } if (L.length) { io.ring(e.x, e.y, 20, 210, '#8FE8B0'); io.sfx('mend'); } } if (d < 230) return [sp * 1.2, -ux, -uy]; const f = io.mobs().find(q => q !== e && !q.dead && q.grp === e.grp); if (f) { const x = f.x - e.x, y = f.y - e.y, h = hyp(x, y) || 1; return h > 90 ? [sp, x / h, y / h] : [0, 0, 0]; } const w = to(); return [sp * .7, w[0], w[1]]; }
  if (e.rl === 'call') { e.ab -= dt; if (e.ab <= 0 && (e.cn | 0) < 3 && d < 560) { e.ab = 6.5; e.cn = (e.cn | 0) + 1; io.ring(e.x, e.y, 20, 180, '#FFB3C8'); io.sfx('siren'); for (let i = 0; i < 3; i++) io.run({ x: e.x + (i - 1) * 34, y: e.y + 34 }); } return [0, 0, 0]; }
  if (e.rl === 'turret') { e.ab -= dt; if (e.ab <= 0 && see && d < 440) { e.ab = Math.max(1.5, 2.6 - C.s * .02); io.fan(e, Math.atan2(uy, ux), 3); } return [0, 0, 0]; }
  if (e.rl === 'ghost') return [sp * (d < 90 ? .8 : 1.1), ux - uy * .4 * Math.sin(C.tm * 2 + e.id), uy + ux * .4 * Math.sin(C.tm * 2 + e.id)];
  if (e.rl === 'thief') { e.tl = (e.tl ?? 15) - dt; if (e.tl <= 0) { e.dead = true; io.puff(e.x, e.y); io.say('도둑이 달아났어요', '', 800); } if (d < 300) { let bx = -ux, by = -uy, bs = -9; for (let i = 0; i < 8; i++) { const a = i * TAU / 8, x = e.x + Math.cos(a) * 60, y = e.y + Math.sin(a) * 60; if (inside(C, x, y, 16) || Math.abs(x) > C.W - 30 || Math.abs(y) > C.H - 30) continue; const q = hyp(x - P.x, y - P.y) / 60 + Math.cos(a - (e.wa || 0)) * .3; if (q > bs) { bs = q; bx = Math.cos(a); by = Math.sin(a); e.wa_2 = a; } } e.wa = e.wa_2; return [sp, bx, by]; } return [sp * .3, uy, -ux]; }
  if (e.rl === 'tank') { e.ab -= dt; if (e.sl_ > 0) { e.sl_ -= dt; return [0, 0, 0]; } if (e.ab <= 0 && d < 120) { e.ab = 3.2; e.sl_ = .95; io.zone(e.x, e.y, 104, .9); io.sfx('tick'); return [0, 0, 0]; } const w = to(); return [sp, w[0], w[1]]; }
  if (e.rl === 'mole') { e.ab -= dt; if (e.ud) { if (e.ab <= 0 || d < 24) { e.ud = 0; e.ab = 3.4; io.zone(e.x, e.y, 58, .55); } const w = to(); return [sp, w[0], w[1]]; } if (e.ab <= 0) { e.ud = 1; e.ab = 1.7; io.puff(e.x, e.y); return [0, 0, 0]; } if (e.ab < 2 && !e.sh_ && see) { e.sh_ = 1; io.fan(e, Math.atan2(uy, ux), 3); } if (e.ab > 2) e.sh_ = 0; return [0, 0, 0]; }
  if (e.rl === 'drum') { e.ab -= dt; if (e.ab <= 0) { e.ab = 2.4; io.ring(e.x, e.y, 20, 220, '#F28537'); io.sfx('knock'); for (const q of io.mobs()) if (q !== e && !q.dead && hyp(q.x - e.x, q.y - e.y) < 230) q.dr = 2.5; } if (d < 220) return [sp * 1.2, -ux, -uy]; return [0, 0, 0]; }
  if (e.rl === 'shield') { const w = to(); return [d < 60 ? sp * .5 : sp, w[0], w[1]]; }
  const w = to(), n = (e.id % 3 - 1) * .35; return [see && d < 200 ? sp * 1.12 : sp, w[0] - w[1] * n, w[1] + w[0] * n];
}
/** 들어오는 피해의 배율: 방패는 앞에서 거의 막고, 기절한 돌진병은 두 배, 땅속 두더지는 안 맞는다 */
export const soak = e => e.rl === 'shield' && e.gd ? .16 : e.rl === 'dash' && e.stun > 0 ? 2 : e.rl === 'mole' && e.ud ? 0 : e.rl === 'hunt' ? 0 : 1;

// ── 자동 조종과 길 안내
/** 다음 목표. 깨어난 적이 있으면 급한 것부터, 없으면 지금 할 일이 가리키는 곳, 다 했으면 대장 마당 */
export function goal(C, io) {
  const P = io.P, t = C.steps[C.si], w = t ? t.on ? TASK[t.k].goal(C, t, io) : null : { x: C.arena.x, y: C.arena.y }; if (w) w.keep ??= 0; if (C.boss) return w; if (w && w.go || t && t.doom || t && t.k === 'go') return w; const rg = t && t.k === 'take' && t.sneak ? 190 : 520;
  if (w && w.in && t.k !== 'siege' && t.k !== 'cart' && !io.mobs().some(e => !e.dead && e.aw && hyp(e.x - w.x, e.y - w.y) < 190)) return w; if (!t || t.k === 'count') return w;
  const W_ = { heal: 200, call: 180, drum: 170, snipe: 140, thief: 120, bomb: -40, shield: -20 }, b = t.k === 'siege' ? C.base : w && w.in ? w : null, ok = e => !e.dead && e.rl !== 'hunt' && e.aw && !(t.k === 'cart' && C.cart && hyp(e.x - C.cart.x, e.y - C.cart.y) > 200) && (e.grp >= 0 || e.siege || e.grp === -3 && e.rl !== 'run' && (t.k === 'cart' || t.k === 'kill')), dst = b ? q => hyp(q.x - b.x, q.y - b.y) + hyp(q.x - P.x, q.y - P.y) * .25 - (W_[q.rl] || 0) * .5 : q => walk(C, P, q) - (W_[q.rl] || 0) - (q === C.ft ? 160 : 0), A = io.mobs().filter(e => ok(e) && (hyp(e.x - P.x, e.y - P.y) < (e.siege ? 1500 : rg)) && (e.siege || b || walk(C, P, e) < rg * (e === C.ft ? 2.2 : 1.35))); if (!A.length) { C.ft = null; return w; }
  { const e = C.ft = A.map(q => [dst(q), q]).reduce((a, c) => a[0] <= c[0] ? a : c)[1]; return { e, x: e.x, y: e.y, keep: e.rl === 'shield' && e.gd ? 0 : e.rl === 'bomb' || e.rl === 'tank' ? 170 : e.rl === 'thief' ? 40 : 110, fight: 1 }; }
}
/** 순찰등·쫓아오는 벽을 피하는 점수(자동 조종이 쓴다) */
export function fear(C, x, y) { let s = 0; for (const l of C.lights) { const d = hyp(l.x - x, l.y - y); if (d < l.r + 46) s += (l.r + 46 - d) * .16; } for (const q of C.pads) if (q.on && hyp(q.x - x, q.y - y) < 42) s += 7; for (const g of C.gates) if ((g.warn || g.on) && Math.abs(g.v ? x - g.x : y - g.y) < 30 && Math.abs(g.v ? y - g.y : x - g.x) < g.w / 2 + 14) s += 6; for (const r of C.rails) if ((r.warn || r.go > 0) && Math.abs((r.ax === 'y' ? y : x) - r.p) < RAIL.w + 26) s += 8; if (C.floor) for (const q of C.floor) if (q.st === 1 && Math.abs(q.x - x) < q.z / 2 && Math.abs(q.y - y) < q.z / 2) s += 3; const S_ = C.steps[C.si]; if (S_ && S_.k === 'whack') for (const q of S_.L) if (q.on && q.bad && hyp(q.x - x, q.y - y) < 66) s += 8; const m = C.doom; if (m) { const q = m.dir * ((m.ax === 'x' ? x : y) - m.p); if (q < 150) s += (150 - q) * .08; } const h = C.hunter && C.hunter.e; if (h && !h.dead) { const d = hyp(h.x - x, h.y - y); if (d < 190) s += (190 - d) * .09; } return s; }
export const hud = (C, io) => { if (C.rush > 0) return [['돌격대 ' + Math.ceil(C.rush) + '초!', false]]; if (C.boss) return []; const t = C.steps[C.si]; if (!t) return C.steps.length ? [['대장이 기다려요', true]] : []; const [a, b] = TASK[t.k].hud(C, t, io), f = C.grp.find(g => g.st === 2 && g.si == null); return [[a + (b ? ' ' + b : ''), false], ...(C.sp.meet && io && io.met ? [['만난 종목 ' + io.met(), true]] : []), ...(t.k === 'kill' ? t.g.map(i => C.grp[i]).filter(g => g.st === 2).slice(0, 1).map(g => ['남은 적 ' + g.left, false]) : f ? [['순찰대 ' + f.left, false]] : [])]; };
