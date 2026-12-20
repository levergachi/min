// =====================================================================
// 개미시티 2.0 · 자유 오픈월드 — main.js
// 게임 루프 · 입력(PC/모바일) · 자유 이동(길찾기) · 몹/보스 전투 ·
// 실시간 모의 주식·레버리지 트레이딩 · 소통(빠른 채팅/귓속말/핀) · 저장
// =====================================================================
import { World, LAYOUT, COLLIDERS } from './world.js?v=9';
import { Hud } from './hud.js?v=9';
import * as BAL from './balance.js?v=9';

const $ = (id) => document.getElementById(id);
// ── 오류 수집기 (검증용) ────────────────────────────────────────────
window.__ANT_ERRORS__ = [];
window.addEventListener('error', (e) => window.__ANT_ERRORS__.push(String(e.message || (e.error && e.error.message) || e.error)));
window.addEventListener('unhandledrejection', (e) => window.__ANT_ERRORS__.push('rejection: ' + String(e.reason)));
{ const _ce = console.error.bind(console); console.error = (...a) => { try { window.__ANT_ERRORS__.push(a.map(x => (x && x.stack) || String(x)).join(' ')); } catch (_) {} _ce(...a); }; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const dist2d = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const TAU = Math.PI * 2;

const params = new URLSearchParams(location.search);
const app = $('app');

// ── frame preview mode (?frame=1280x720 / ?frame=390x844) ─────────────
let frameW = null, frameH = null;
if (params.get('frame')) {
  const m = params.get('frame').match(/^(\d+)x(\d+)$/);
  if (m) { frameW = +m[1]; frameH = +m[2]; document.body.classList.add('framed'); app.style.width = frameW + 'px'; app.style.height = frameH + 'px'; }
}
const isMobile = frameW ? frameW <= 700 : (window.innerWidth <= 700);
app.classList.toggle('mobile', isMobile);
app.classList.toggle('desktop', !isMobile);

const SAVE_KEY = 'antcity_v2_free_v1';
const BOSS_HP = 1260;
const STEP = 0.5;

// ── 구역 (존 인디케이터) ──────────────────────────────────────────────
const ZONES = [
  { id: 'arena',    name: '보스 아레나',            sub: '경기순환 타이탄 · 언제든 도전',           x: 2,     z: -21.5, r: 6.7 },
  { id: 'exchange', name: '주식 거래소 · 레버 존',   sub: '실시간 시세 보드 · 1x·2x·3x 레버리지',   x: 12.3,  z: -6.0,  r: 7.6 },
  { id: 'hunting',  name: '자유 사냥터',            sub: '공매도 슬라임 · 변동성 봇 · 하락장 곰',   x: 2,     z: -12.0, r: 5.6 },
  { id: 'hq',       name: '레버가치 HQ 사옥',       sub: '24인 회사 · 조직 · 사옥 6단계',          x: -10.6, z: -13.6, r: 5.4 },
  { id: 'park',     name: '시세 공원',              sub: '산책 · 꽃밭 · 벤치',                     x: -10.6, z: -1.6,  r: 4.6 },
  { id: 'plaza',    name: '중앙 소셜 광장',         sub: '소통 · 분수 · 광장 개미들',               x: 0.5,   z: 0.2,   r: 6.2 },
];
function zoneAt(x, z) {
  for (const zn of ZONES) if (Math.hypot(x - zn.x, z - zn.z) < zn.r) return zn;
  return { id: 'city', name: '개미시티 대로', sub: '어디든 자유롭게 걸어가세요' };
}

// ── 사냥터 몹 정의 ────────────────────────────────────────────────────
const MOB_DEFS = {
  slime: { name: '공매도 슬라임', icon: '🟢', hp: 130, atk: 22, speed: 2.1, aggroR: 4.8, atkR: 1.8, cd: 1.6, xp: 60, gold: [10, 20], telegraph: 0 },
  bot:   { name: '변동성 봇',     icon: '🤖', hp: 170, atk: 26, speed: 2.7, aggroR: 5.4, atkR: 2.1, cd: 1.7, xp: 80, gold: [14, 26], telegraph: 1.6 },
  bear:  { name: '하락장 곰',     icon: '🐻', hp: 250, atk: 34, speed: 2.3, aggroR: 5.2, atkR: 2.3, cd: 1.9, xp: 110, gold: [22, 38], telegraph: 2.0 },
};
const MOB_SPAWNS = [
  ['slime', 4.6, -6.6], ['slime', -2.2, -6.9], ['slime', 5.9, -10.4], ['slime', -4.6, -10.8],
  ['bot', 7.3, -12.6], ['bot', -5.4, -13.6], ['bot', 0.7, -11.2], ['bot', 8.6, -8.4],
  ['bear', 4.3, -14.0], ['bear', -2.4, -14.4], ['bear', -6.4, -8.8],
];

// ── 소통 (빠른 채팅 · 광장 수다) ─────────────────────────────────────
const VIL_NAMES = ['루미', '콩이', '톱니', '먼지', '새싹', '노을', '별이', '모루'];
const CHAT_LINES = [
  '오늘 NVDA 시원하게 간다!', 'SOXL 3배 들어가볼까 🤔', '거래소 보드 진짜 실시간이네', '스마트 장비 추천 받아 봤어?',
  '타이탄 잡고 +120G 먹었다 😎', '슬라임 파밍 중~', '분할매수는 정의다', '광장 분수 물소리 좋다',
  '주식도 사냥도 소통이 반이야', '레버 3x는 심장에 안 좋아 😂', '하락장 곰 은근 단단하네', '오늘도 평화로운 개미시티',
];
const REPLIES = ['ㅋㅋㅋ', '맞아 맞아', '그거 좋지!', '가즈아 🚀', '난 단타 갈게', '정보 고마워!', '손절은 없다 😤', '같이 가자~'];
const QUICK_CHATS = [
  { key: 'wave',  label: '👋', text: '👋' },
  { key: 'heart', label: '❤️', text: '❤️' },
  { key: 'fire',  label: '🔥', text: '🔥' },
  { key: 'joy',   label: '😂', text: '😂' },
  { key: 'up',    label: '👍', text: '👍' },
  { key: 'talk',  label: '💬', phrases: ['가즈아! 🚀', '분할매수 중 📈', '오늘 장 뜨겁다 🔥', '손절은 없다 😤'] },
];
const WHISPER_ME = ['안녕! 👋', '요즘 뭐 사고 있어?', '같이 사냥 가지 않을래?', '시세 어떻게 봐?'];
const WHISPER_THEM = {
  '단추': ['어서 와! 광장은 다 열려 있어 😄', '거래소 보드 한번 봐, 시원하잖아', '타이탄은 아레나에서 언제든 만날 수 있어'],
  '솔잎': ['광장 개미들이랑 수다 떨어 봐!', '귓속말 고마워 😊', '나 지금 분수 앞에서 쉬는 중이야'],
  '보리': ['난 어디든 따라갈게! 🏮', '좋아, 가자~', '레버 3x는 조심해 😂'],
  '루미': ['안녕! 오늘 NVDA 봤어?', 'ㅋㅋ 반가워~', '같이 거래소 가자'],
  '콩이': ['난 지금 슬라임 파밍 중 🟢', '좋아~', '사냥터 북쪽에 곰 있어!'],
  '톱니': ['장비 강화했어? 세트 유지 중요해', '고마워!', '분할매수 ㄱㄱ'],
  '먼지': ['보드 숫자 계속 움직여 ㅋㅋ', '그래!', 'TQQQ 어떤데?'],
  '새싹': ['처음 왔는데 여기 다 열려 있어서 좋다', '반가워 👋', '공원 꽃 예쁘지?'],
  '노을': ['오늘 수익 나는 중 📈', 'ㅇㅇ', '같이 숏 쳐볼까?'],
  '별이': ['타이탄 한 판 어때?', '좋지!', '레버는 2x가 국룰'],
  '모루': ['사옥 구경 와!', 'ㅋㅋ', '회사 채팅도 확인해 봐'],
};
const NEAR_POIS = {
  kiosk: { x: LAYOUT.kioskPlaza.x, z: LAYOUT.kioskPlaza.z + 1.35 },
  exchange: { x: 12.5, z: -6.8 },
  lever: { x: LAYOUT.lever.x, z: LAYOUT.lever.z + 1.35 },
  field: { x: 2.0, z: -11.6 },
  boss: { x: 2.0, z: -15.8 },
  plaza: { x: 0.5, z: 3.1 },
  hq: { x: -10.6, z: -10.3 },
};

// ── save / state ──────────────────────────────────────────────────────
function freshState() {
  return {
    level: 1, xp: 0, hwalja: 0, evo: 1, gold: 148,
    hp: null,
    gear: BAL.buildDefaultLoadout(),
    bag: [],
    positions: [],
    pins: [],
    flags: { bossKills: 0, gotT2: false, smartSeen: false, lastAttend: '' },
    stats: { bossKills: 0, mobKills: 0, trades: 0, bestTrade: 0, dodges: 0 },
    settings: { shake: true, flash: true, leftHand: false, subs: false, sound: true },
    player: { x: LAYOUT.start.x, z: LAYOUT.start.z, facing: Math.PI },
  };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d.level !== 'number') return null;
    const base = freshState();
    return Object.assign(base, d, {
      settings: Object.assign(base.settings, d.settings || {}),
      flags: Object.assign(base.flags, d.flags || {}),
      stats: Object.assign(base.stats, d.stats || {}),
      gear: d.gear || base.gear,
      bag: d.bag || [], positions: d.positions || [], pins: d.pins || [],
      player: Object.assign(base.player, d.player || {}),
    });
  } catch (_) { return null; }
}
function saveState() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (_) {}
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} }

let savedGame = params.get('fresh') ? null : loadSave();
let state = savedGame ? savedGame : freshState();

// ── runtime ───────────────────────────────────────────────────────────
const rt = {
  t: 0,
  player: {
    x: state.player.x, z: state.player.z, facing: state.player.facing ?? Math.PI,
    moving: false, dirX: 0, dirZ: 0,
    dodgeT: 0, dodgeCd: 0, iframes: 0, dodgeX: 0, dodgeZ: 0, afterT: 0,
    attackT: 0, attackCd: 0, skillCd: 0, hurtT: 0, deadT: 0,
  },
  companion: { x: state.player.x + 1.1, z: state.player.z + 0.9 },
  boss: {
    state: 'idle', hp: BOSS_HP, hpMax: BOSS_HP, ghostHp: BOSS_HP,
    elapsed: 0, introT: 0, castT: 0, castDur: 0, slamT: 0, hitT: 0, deadT: 0,
    nextCast: 2.0, cycle: 0, telegraphs: [], respawnT: 0,
  },
  arenaCooldown: 0, arenaNeedConfirm: false,
  mobs: [], mobTelegraphs: [], mobId: 0,
  keys: {}, joy: { active: false, x: 0, y: 0 },
  moveTarget: null, autoWalk: null, waypoint: null,
  camMode: 'quarter',
  gearModalOpen: false, dialogueOpen: false,
  trade: { open: false, sel: 'SOXL', lev: 2, side: 'long', bet: 30 },
  posId: 1,
  feed: [
    { who: '단추', text: '개미시티에 온 걸 환영해! 광장·거래소·사냥터·아레나·HQ 전부 열려 있어.' },
    { who: '루미', text: '오늘 NVDA 시원하게 간다!' },
    { who: '톱니', text: '거래소 보드에 SOXL 있네. 3x 조심하고 ㅋㅋ' },
  ],
  talkIdx: 0, chatTimer: 3.2, wishCd: 0, restCd: 0,
  combatGrace: 0,
  hud: null, world: null,
};

// ── Sfx (WebAudio 합성 · 외부 파일 없음) ─────────────────────────────
const Sfx = {
  ctx: null, master: null,
  init() {
    if (this.ctx) { try { this.ctx.resume(); } catch (_) {} return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch (_) {}
  },
  ok() { return this.ctx && state.settings.sound; },
  tone(freq, dur = 0.12, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
    if (!this.ok()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(this.master); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (_) {}
  },
  noise(dur = 0.15, vol = 0.08, delay = 0) {
    if (!this.ok()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const g = this.ctx.createGain(); g.gain.value = vol;
      const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900;
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t0);
    } catch (_) {}
  },
  click() { this.tone(660, 0.05, 'triangle', 0.05); },
  attack() { this.noise(0.09, 0.06); this.tone(320, 0.08, 'triangle', 0.05, 180); },
  hit() { this.tone(140, 0.1, 'square', 0.06, 70); this.noise(0.06, 0.05); },
  crit() { this.tone(520, 0.12, 'triangle', 0.07, 260); this.noise(0.08, 0.07); },
  dodge() { this.noise(0.16, 0.06); this.tone(880, 0.1, 'sine', 0.04, 1300); },
  hurt() { this.tone(180, 0.2, 'sawtooth', 0.07, 90); },
  levelup() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.18, 'triangle', 0.08, null, i * 0.08)); },
  coin() { this.tone(1180, 0.07, 'square', 0.04); this.tone(1560, 0.1, 'square', 0.04, null, 0.06); },
  warn() { this.tone(220, 0.16, 'sawtooth', 0.06, 160); this.tone(220, 0.16, 'sawtooth', 0.06, 160, 0.22); },
  slam() { this.tone(90, 0.3, 'sine', 0.12, 40); this.noise(0.3, 0.1); },
  victory() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, 0.24, 'triangle', 0.09, null, i * 0.1)); },
};

// ── boot world & hud ──────────────────────────────────────────────────
const canvas = $('gl');
const world = new World(canvas, app);
rt.world = world;
world.setMobile(isMobile);

const hud = new Hud(app, world, {
  getState: () => state,
  getFeed: () => rt.feed,
  onAction: () => doAction(),
  onAttack: () => manualAttack(),
  onSkill: () => useSkill(),
  onDodge: () => tryDodge(),
  onCamCycle: () => cycleCamera(),
  onPhotoSave: () => savePhoto(),
  onPhotoExit: () => setCamMode('quarter'),
  onGearEnhance: () => enhanceGear(),
  onGearCancel: () => cancelGear(),
  onGearClose: () => closeGearModal(),
  onDrawerAction: (act, data) => drawerAction(act, data),
  onToggleSetting: (key) => toggleSetting(key),
  onTradeSelect: (sym) => { rt.trade.sel = sym; Sfx.click(); },
  onTradeLev: (n) => { rt.trade.lev = clamp(n, 1, 3); Sfx.click(); },
  onTradeSide: (s) => { rt.trade.side = s === 'short' ? 'short' : 'long'; Sfx.click(); },
  onTradeBet: (n) => { rt.trade.bet = n; Sfx.click(); },
  onTradeOpen: () => openPosition(),
  onTradeModalClose: () => closeTradeModal(),
  onPositionClose: (id) => closePosition(id),
});
rt.hud = hud;

// resize
function onResize() { world.resize(app.clientWidth, app.clientHeight); }
if (window.ResizeObserver) new ResizeObserver(onResize).observe(app);
window.addEventListener('resize', onResize);
onResize();

// ── progression helpers ───────────────────────────────────────────────
function playerCombat() {
  const b = BAL.activeBonuses(state.gear);
  const s = BAL.totalStats(state.gear);
  return { ...BAL.combatRating(s, state.level, state.evo, b.s4, b.s8), bonuses: b, stats: s };
}
function syncVitals(fullHeal = false) {
  const c = playerCombat();
  const max = Math.round(c.HP);
  rt.hpMax = max;
  if (fullHeal || state.hp == null) state.hp = max;
  state.hp = clamp(state.hp, 0, max);
}
function refreshEvo() { state.evo = Math.min(1000, state.level, 1 + Math.floor(state.hwalja / 100)); }
function gainXp(amount) {
  const prevLevel = state.level;
  state.xp += amount;
  let leveled = false;
  while (state.xp >= (BAL.XP_NEXT[state.level] || 99999)) {
    state.xp -= BAL.XP_NEXT[state.level] || 99999;
    state.level += 1; state.hwalja += 60; leveled = true;
  }
  const prevEvo = state.evo;
  refreshEvo();
  syncVitals(leveled);
  if (leveled) {
    hud.toast(`Lv.${state.level} 달성!  ·  활자 +60`, 'gold');
    Sfx.levelup(); Sfx.coin();
    if (state.evo > prevEvo) hud.toast(`진화 E${state.evo} — 전투 기록이 힘을 키웠어요`, 'teal');
    world.spawnRingBurst(rt.player.x, rt.player.z, 2.2, 0xffd166, 0.6);
  }
  if (leveled && hud.isDrawerOpen()) hud.refreshDrawer();
}
function addHwalja(n) { state.hwalja += n; refreshEvo(); }

function placePlayer(x, z, facing) {
  rt.player.x = x; rt.player.z = z;
  if (facing !== undefined) rt.player.facing = facing;
  rt.moveTarget = null; rt.autoWalk = null; rt.waypoint = null;
  rt.companion.x = x + 1.2; rt.companion.z = z + 0.8;
}

// ── grid BFS 길찾기 ───────────────────────────────────────────────────
function lineClear(x1, z1, x2, z2) {
  const d = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.ceil(d / 0.12));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (collides(lerp(x1, x2, t), lerp(z1, z2, t))) return false;
  }
  return true;
}
function findPath(sx, sz, tx, tz) {
  if (lineClear(sx, sz, tx, tz)) return [{ x: tx, z: tz }];
  const cell = 0.5, minX = LAYOUT.bounds.minX, minZ = LAYOUT.bounds.minZ;
  const W = Math.floor((LAYOUT.bounds.maxX - minX) / cell) + 1;
  const H = Math.floor((LAYOUT.bounds.maxZ - minZ) / cell) + 1;
  const gi = x => clamp(Math.round((x - minX) / cell), 0, W - 1);
  const gj = z => clamp(Math.round((z - minZ) / cell), 0, H - 1);
  const wx = i => minX + i * cell, wz = j => minZ + j * cell;
  const blocked = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) blocked[j * W + i] = collides(wx(i), wz(j)) ? 1 : 0;
  const nearestFree = (i0, j0) => {
    for (let r = 0; r <= 6; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const i = i0 + di, j = j0 + dj;
      if (i >= 0 && i < W && j >= 0 && j < H && !blocked[j * W + i]) return [i, j];
    }
    return null;
  };
  const s = nearestFree(gi(sx), gj(sz));
  const e = nearestFree(gi(tx), gj(tz));
  if (!s || !e) return [{ x: tx, z: tz }];
  const prev = new Int32Array(W * H).fill(-1);
  const q = new Int32Array(W * H);
  let qh = 0, qt = 0;
  const si = s[1] * W + s[0], ei = e[1] * W + e[0];
  q[qt++] = si; prev[si] = si;
  while (qh < qt) {
    const cur = q[qh++];
    if (cur === ei) break;
    const ci = cur % W, cj = (cur - ci) / W;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || ni >= W || nj < 0 || nj >= H) continue;
      const idx = nj * W + ni;
      if (blocked[idx] || prev[idx] !== -1) continue;
      prev[idx] = cur; q[qt++] = idx;
    }
  }
  if (prev[ei] === -1) return [{ x: tx, z: tz }];
  const pts = [];
  let cur = ei;
  while (cur !== si) { const ci = cur % W, cj = (cur - ci) / W; pts.push({ x: wx(ci), z: wz(cj) }); cur = prev[cur]; }
  pts.reverse();
  pts.push({ x: tx, z: tz });
  const out = [];
  let ax = sx, az = sz, i = 0;
  while (i < pts.length) {
    let j = pts.length - 1;
    for (; j > i; j--) { if (lineClear(ax, az, pts[j].x, pts[j].z)) break; }
    out.push(pts[j]); ax = pts[j].x; az = pts[j].z; i = j + 1;
  }
  return out;
}
function autoWalkTo(x, z, opts = {}) {
  const path = findPath(rt.player.x, rt.player.z, x, z);
  rt.autoWalk = { path: path.length ? path : [{ x, z }], idx: 0, arrive: opts.arrive || null };
  rt.moveTarget = { x, z };
  rt.waypoint = { x, z };
  Sfx.click();
}

// ── collapse / targets ────────────────────────────────────────────────
function collides(x, z, radius = 0.34) {
  const r = radius;
  const b = LAYOUT.bounds;
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return true;
  for (const c of COLLIDERS) {
    if (c.tag === 'boss' && (rt.boss.state === 'dead' || rt.boss.state === 'intro')) continue;
    if (c.type === 'rect') {
      if (x > c.x - c.hw - r && x < c.x + c.hw + r && z > c.z - c.hd - r && z < c.z + c.hd + r) return true;
    } else if (c.type === 'circle') {
      if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    }
  }
  return false;
}

// ── mobs ──────────────────────────────────────────────────────────────
function spawnAllMobs() {
  rt.mobs = MOB_SPAWNS.map(([type, x, z]) => {
    const def = MOB_DEFS[type];
    const hpMul = 1 + 0.15 * (state.level - 1);
    const hpMax = Math.round(def.hp * hpMul);
    return {
      id: ++rt.mobId, type, def, hx: x, hz: z, x, z, facing: Math.random() * TAU,
      hp: hpMax, hpMax, atk: Math.round(def.atk * (1 + 0.08 * (state.level - 1))), speed: def.speed,
      dead: false, deadT: 0, respawnT: 0, aggro: false, atkT: 0, hitT: 0, castT: 0, castDur: 0, castR: 0, tg: null,
      wanderT: Math.random() * 2, wx: x, wz: z, moving: false, attackAnim: 0,
    };
  });
}
function respawnMob(m) {
  m.dead = false; m.deadT = 0; m.aggro = false; m.atkT = 0; m.hitT = 0; m.castT = 0; m.tg = null;
  m.x = m.hx; m.z = m.hz; m.hp = m.hpMax;
  const k = 1 + 0.15 * (state.level - 1);
  m.hpMax = Math.round(m.def.hp * k); m.hp = m.hpMax;
  m.atk = Math.round(m.def.atk * (1 + 0.08 * (state.level - 1)));
  world.spawnRingBurst(m.x, m.z, 1.0, 0x8fe07a, 0.4);
}
function killMob(m) {
  m.dead = true; m.deadT = 0; m.respawnT = 4.5; m.aggro = false; m.hp = 0;
  if (m.tg) { world.removeTelegraph(m.tg); m.tg = null; }
  const [g0, g1] = m.def.gold;
  const gold = Math.round((g0 + Math.random() * (g1 - g0)) * (1 + 0.1 * (state.level - 1)));
  state.gold += gold;
  state.stats.mobKills++;
  gainXp(m.def.xp);
  addHwalja(12);
  world.spawnCoinBurst(m.x, m.z, 6);
  world.spawnRingBurst(m.x, m.z, 1.4, 0xffd166, 0.45);
  hud.damage(m.x, 2.0, m.z, `+${gold}G`, 'deal');
  Sfx.coin();
  // 장비 드롭 (T2 조각) — 첫 획득이면 스마트 추천 모달
  if (!state.flags.gotT2 && Math.random() < 0.22) {
    state.flags.gotT2 = true;
    if (!state.bag.some(it => it.slot === 'chest' && it.tier === 2)) state.bag.push(BAL.makeChestT2());
    hud.banner({ icon: '🎁', title: '공격 T2 조각 획득!', sub: '가방의 스마트 장비 추천으로 비교해 보세요', kind: 'teal', duration: 2.4 });
    hud.toast('🎁 공격 T2 조각을 가방에 넣었어요', 'teal');
    setTimeout(() => { if (!rt.gearModalOpen && !rt.trade.open && !rt.dialogueOpen) openGearModal(true); }, 900);
  } else if (Math.random() < 0.1) {
    hud.toast(`🎁 ${m.def.name} 처치 보너스 +${Math.round(gold * 0.4)}G`, 'gold');
    state.gold += Math.round(gold * 0.4);
  }
  rt.combatGrace = rt.t + 1.2;
  if (hud.isDrawerOpen()) hud.refreshDrawer();
  saveState();
}
function hitPlayer(dmg, sx, sz) {
  const p = rt.player;
  if (p.deadT > 0 || p.iframes > 0) return;
  state.hp = Math.max(0, state.hp - dmg);
  p.hurtT = 0.28; rt.combatGrace = rt.t + 2.0;
  hud.damage(p.x, 2.1, p.z, '-' + dmg, 'hurt');
  if (state.settings.shake) world.shake(0.2);
  Sfx.hurt();
  if (state.hp <= 0) {
    p.deadT = 1.4;
    hud.toast('쓰러졌어요! 광장 분수에서 다시 일어나요', '');
    clearTelegraphs();
    for (const e of rt.mobTelegraphs) { world.removeTelegraph(e.tg); if (e.mob.tg === e.tg) e.mob.tg = null; }
    rt.mobTelegraphs = [];
    for (const m of rt.mobs) { m.aggro = false; m.castT = 0; }
    if (rt.boss.state === 'fight' || rt.boss.state === 'intro') resetBoss('idle');
  }
}
function updateMobs(dt) {
  const p = rt.player;
  for (const m of rt.mobs) {
    if (m.dead) {
      m.deadT += dt; m.respawnT -= dt;
      if (m.respawnT <= 0) respawnMob(m);
      continue;
    }
    m.hitT = Math.max(0, m.hitT - dt);
    m.atkT = Math.max(0, m.atkT - dt);
    m.attackAnim = Math.max(0, m.attackAnim - dt);
    const d = Math.hypot(p.x - m.x, p.z - m.z);
    const dh = Math.hypot(p.x - m.hx, p.z - m.hz);
    if (!m.aggro) { if (d < m.def.aggroR && p.deadT <= 0) m.aggro = true; }
    else if (d > 10.5 || dh > 11.5 || p.deadT > 0) {
      m.aggro = false; m.castT = 0;
      if (m.tg) { world.removeTelegraph(m.tg); m.tg = null; }
    }
    let vx = 0, vz = 0;
    if (m.castT > 0) {
      m.castT -= dt;
      if (d > 0.01) m.facing = Math.atan2(p.x - m.x, p.z - m.z);
    } else if (m.aggro) {
      rt.combatGrace = rt.t + 1.0;
      if (d > m.def.atkR) { vx = (p.x - m.x) / (d || 1); vz = (p.z - m.z) / (d || 1); }
      else if (m.atkT <= 0) {
        if (m.def.telegraph && Math.random() < 0.5) {
          m.castDur = 1.05; m.castT = 1.05;
          m.castX = p.x; m.castZ = p.z; m.castR = m.def.telegraph;
          const tg = world.spawnTelegraph(m.castX, m.castZ, m.castR, m.castDur);
          m.tg = tg;
          rt.mobTelegraphs.push({ tg, mob: m, dmg: m.atk, handled: false });
          Sfx.tone(300, 0.09, 'square', 0.03, 240);
        } else {
          m.atkT = m.def.cd; m.attackAnim = 0.25;
          Sfx.attack();
          hitPlayer(m.atk, m.x, m.z);
        }
      }
      if (d > 0.01) m.facing = Math.atan2(p.x - m.x, p.z - m.z);
    } else {
      m.wanderT -= dt;
      if (m.wanderT <= 0) {
        m.wanderT = 2.2 + Math.random() * 3.2;
        const a = Math.random() * TAU, r = Math.random() * 2.4;
        m.wx = clamp(m.hx + Math.cos(a) * r, LAYOUT.bounds.minX + 1, LAYOUT.bounds.maxX - 1);
        m.wz = clamp(m.hz + Math.sin(a) * r, LAYOUT.bounds.minZ + 1, LAYOUT.bounds.maxZ - 1);
      }
      const wd = Math.hypot(m.wx - m.x, m.wz - m.z);
      if (wd > 0.35) { vx = (m.wx - m.x) / wd * 0.5; vz = (m.wz - m.z) / wd * 0.5; m.facing = Math.atan2(m.wx - m.x, m.wz - m.z); }
    }
    if (vx || vz) {
      const nx = m.x + vx * m.speed * dt, nz = m.z + vz * m.speed * dt;
      if (!collides(nx, m.z, 0.4)) m.x = nx;
      if (!collides(m.x, nz, 0.4)) m.z = nz;
      m.moving = true;
    } else m.moving = false;
  }
  // mob telegraph detonation
  for (let i = rt.mobTelegraphs.length - 1; i >= 0; i--) {
    const e = rt.mobTelegraphs[i];
    if (e.tg.exploded && !e.handled) {
      e.handled = true;
      if (e.mob.dead) { world.removeTelegraph(e.tg); if (e.mob.tg === e.tg) e.mob.tg = null; rt.mobTelegraphs.splice(i, 1); continue; }
      Sfx.slam();
      if (state.settings.shake) world.shake(0.14);
      const inside = Math.hypot(p.x - e.tg.x, p.z - e.tg.z) <= e.tg.r + 0.1;
      if (inside) {
        if (p.iframes > 0) { hud.damage(p.x, 2.2, p.z, '회피!', 'dodge'); state.stats.dodges++; }
        else hitPlayer(e.dmg, e.tg.x, e.tg.z);
      }
      e.doneAt = rt.t + 0.5;
    }
    if (e.doneAt && rt.t >= e.doneAt) {
      world.removeTelegraph(e.tg); if (e.mob.tg === e.tg) e.mob.tg = null;
      rt.mobTelegraphs.splice(i, 1);
    }
  }
}

// ── combat (player) ───────────────────────────────────────────────────
function nearestTarget(range) {
  const p = rt.player;
  let best = null;
  if (rt.boss.state === 'fight') {
    const d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z) - 1.3;
    if (d <= range) best = { kind: 'boss', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, d };
  }
  for (const m of rt.mobs) {
    if (m.dead) continue;
    const d = dist2d(p.x, p.z, m.x, m.z) - 0.4;
    if (d <= range && (!best || d < best.d)) best = { kind: 'mob', mob: m, x: m.x, z: m.z, d };
  }
  return best;
}
function playerAttack(target, mult = 1) {
  const p = rt.player;
  if (!target) return;
  const c = playerCombat();
  p.attackT = 0.28; p.attackCd = 0.85;
  const roll = 0.9 + Math.random() * 0.2, crit = Math.random() < 0.22;
  let dmg = c.dps * 0.85 * roll * mult * (crit ? 1.55 : 1);
  dmg = Math.max(1, Math.round(dmg));
  const ang = Math.atan2(target.x - p.x, target.z - p.z);
  world.spawnSlash(lerp(p.x, target.x, 0.48), lerp(p.z, target.z, 0.48), -ang, mult > 1 ? 1.55 : 1, crit ? 0xfff1cc : 0xffd166);
  rt.combatGrace = rt.t + 2.0;
  if (target.kind === 'boss') {
    const B = rt.boss;
    B.hp = Math.max(0, B.hp - dmg); B.hitT = 0.22;
    hud.damage(target.x + (Math.random() - 0.5) * 1.4, 2.6 + Math.random() * 0.7, target.z + 0.9, dmg, crit ? 'big' : 'deal');
    if (B.hp <= 0) bossDefeated();
  } else {
    const m = target.mob;
    m.hp = Math.max(0, m.hp - dmg); m.hitT = 0.22; m.aggro = true;
    hud.damage(m.x + (Math.random() - 0.5) * 0.5, m.type === 'bear' ? 1.9 : 1.5, m.z + 0.3, dmg, crit ? 'big' : 'deal');
    if (m.hp <= 0) killMob(m);
  }
  if (crit) Sfx.crit(); else Sfx.attack();
  if (state.settings.shake && crit) world.shake(0.08);
}
function manualAttack() {
  const p = rt.player;
  if (p.deadT > 0) return;
  let tg = nearestTarget(3.0);
  if (!tg && rt.boss.state === 'fight') {
    const d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z);
    tg = { kind: 'boss', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, d };
  }
  if (tg && tg.d <= 3.0) { if (p.attackCd <= 0.35) playerAttack(tg, 1); return; }
  // 가장 가까운 몹으로 이동
  let best = null;
  for (const m of rt.mobs) {
    if (m.dead) continue;
    const d = dist2d(p.x, p.z, m.x, m.z);
    if (d < 16 && (!best || d < best.d)) best = { m, d };
  }
  if (best) {
    const dx = best.m.x - p.x, dz = best.m.z - p.z, l = Math.hypot(dx, dz) || 1;
    const tx = best.m.x - dx / l * 1.5, tz = best.m.z - dz / l * 1.5;
    if (!collides(tx, tz)) { rt.moveTarget = { x: tx, z: tz }; rt.autoWalk = null; }
  } else if (rt.boss.state === 'fight') {
    const dx = LAYOUT.bossHome.x - p.x, dz = LAYOUT.bossHome.z - p.z, l = Math.hypot(dx, dz) || 1;
    rt.moveTarget = { x: LAYOUT.bossHome.x - dx / l * 2.9, z: LAYOUT.bossHome.z - dz / l * 2.9 };
  } else {
    hud.toast('주변에 사냥할 몹이 없어요 — 북쪽 자유 사냥터로 가 보세요');
  }
}
function useSkill() {
  const p = rt.player;
  if (p.deadT > 0) return;
  if (p.skillCd > 0) { hud.toast(`놋쇠 강타 준비 중… ${p.skillCd.toFixed(1)}초`); return; }
  // 범위 내 모든 대상
  const targets = [];
  for (const m of rt.mobs) if (!m.dead && dist2d(p.x, p.z, m.x, m.z) <= 4.3) targets.push({ kind: 'mob', mob: m, x: m.x, z: m.z });
  if (rt.boss.state === 'fight' && dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z) <= 5.2) targets.push({ kind: 'boss', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z });
  if (!targets.length) { hud.toast('주변에 강타를 맞을 몹이 없어요'); return; }
  p.skillCd = 8; p.attackT = 0.28;
  Sfx.slam();
  if (state.settings.shake) world.shake(0.3);
  world.spawnRingBurst(p.x, p.z, 4.2, 0xffd166, 0.5);
  world.spawnFlash(p.x, 1.2, p.z, 0xffe6a0, 4.5, 0.3);
  for (const t of targets) {
    const c = playerCombat();
    let dmg = Math.max(1, Math.round(c.dps * 0.85 * (t.kind === 'boss' ? 2.6 : 2.4)));
    if (t.kind === 'boss') {
      const B = rt.boss;
      B.hp = Math.max(0, B.hp - dmg); B.hitT = 0.24;
      hud.damage(t.x, 2.8, t.z + 0.8, dmg, 'big');
      if (B.hp <= 0) bossDefeated();
    } else {
      const m = t.mob;
      m.hp = Math.max(0, m.hp - dmg); m.hitT = 0.24; m.aggro = true;
      hud.damage(m.x, 1.6, m.z + 0.3, dmg, 'big');
      if (m.hp <= 0) killMob(m);
    }
  }
  rt.combatGrace = rt.t + 2.5;
}
function tryDodge() {
  const p = rt.player;
  if (rt.dialogueOpen || rt.gearModalOpen || rt.trade.open) return;
  if (p.deadT > 0 || p.dodgeCd > 0) return;
  let dx = 0, dz = 0;
  const inp = inputVector();
  if (inp.x || inp.z) { dx = inp.x; dz = inp.z; }
  else { dx = Math.sin(p.facing); dz = Math.cos(p.facing); }
  const l = Math.hypot(dx, dz) || 1;
  p.dodgeX = dx / l; p.dodgeZ = dz / l;
  p.dodgeT = 0.22; p.dodgeCd = 0.9; p.iframes = 0.42; p.afterT = 0;
  p.facing = Math.atan2(p.dodgeX, p.dodgeZ);
  rt.autoWalk = null; rt.moveTarget = null;
  Sfx.dodge();
}

// ── boss ──────────────────────────────────────────────────────────────
function startBossFight() {
  const B = rt.boss;
  if (B.state !== 'idle' || rt.player.deadT > 0) return;
  B.state = 'intro'; B.introT = 0;
  B.hp = B.hpMax = B.ghostHp = BOSS_HP;
  B.elapsed = 0; B.castT = 0; B.deadT = 0; B.cycle = 0; B.nextCast = 1.9;
  rt.arenaNeedConfirm = false;
  if (rt.camMode !== 'quarter') setCamMode('quarter', true);
  hud.banner({ icon: '👹', title: '경기순환 타이탄 — 전투 시작!', sub: '붉은 빗금이 생기면 Space / 회피로 피하세요', kind: 'red', duration: 2.4 });
  Sfx.warn(); world.shake(0.25);
  rt.combatGrace = rt.t + 3;
}
function resetBoss(to = 'idle') {
  const B = rt.boss;
  clearTelegraphs();
  B.state = to; B.introT = 0; B.castT = 0; B.slamT = 0; B.deadT = 0; B.elapsed = 0;
  B.hp = B.hpMax; B.ghostHp = B.hpMax; B.respawnT = 0;
}
function spawnBossCast() {
  const B = rt.boss, p = rt.player, A = LAYOUT.arena, bh = LAYOUT.bossHome;
  B.cycle += 1;
  const castIdx = B.cycle;
  if (castIdx % 3 === 0) {
    const delay = 1.9;
    addTelegraph(bh.x, bh.z, 3.5, delay, 92, 'slam');
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + 0.4;
      const x = bh.x + Math.cos(a) * 4.75, z = bh.z + Math.sin(a) * 4.75;
      addTelegraph(x, z, 1.45, delay + 0.3, 58, 'adds');
    }
    B.castT = delay + 0.5; B.castDur = delay;
    B.nextCast = delay + 2.5;
  } else {
    const delay = 1.6;
    const px = p.x, pz = p.z;
    let vx = p.x - bh.x, vz = p.z - bh.z; const d = Math.hypot(vx, vz) || 1; vx /= d; vz /= d;
    let ox = px + vx * 2.6, oz = pz + vz * 2.6;
    const od = dist2d(ox, oz, A.x, A.z); if (od > A.r - 1.3) { const k = (A.r - 1.3) / od; ox = A.x + (ox - A.x) * k; oz = A.z + (oz - A.z) * k; }
    addTelegraph(px, pz, 2.0, delay, 58, 'adds');
    addTelegraph(ox, oz, 2.0, delay + 0.15, 58, 'adds');
    B.castT = delay + 0.3; B.castDur = delay;
    B.nextCast = delay + 2.1;
  }
}
function addTelegraph(x, z, r, delay, dmg, kind) {
  const tg = world.spawnTelegraph(x, z, r, delay);
  tg.dmg = dmg; tg.kind = kind;
  rt.boss.telegraphs.push(tg);
  Sfx.tone(300, 0.09, 'square', 0.03, 240);
}
function clearTelegraphs() {
  for (const tg of rt.boss.telegraphs) world.removeTelegraph(tg);
  rt.boss.telegraphs = [];
}
function bossDefeated() {
  const B = rt.boss;
  if (B.state !== 'fight') return;
  B.state = 'dead'; B.deadT = 0; B.castT = 0; B.slamT = 0; B.respawnT = 8.0;
  clearTelegraphs();
  state.flags.bossKills++; state.stats.bossKills++;
  const goldReward = 120 + 30 * state.level;
  state.gold += goldReward;
  gainXp(320); addHwalja(80);
  world.spawnRingBurst(LAYOUT.bossHome.x, LAYOUT.bossHome.z, 6.2, 0xffd166, 0.9);
  world.spawnFlash(LAYOUT.bossHome.x, 1.8, LAYOUT.bossHome.z, 0xffd166, 9, 0.7);
  world.spawnCoinBurst(LAYOUT.bossHome.x, LAYOUT.bossHome.z, 14);
  hud.banner({ icon: '🏆', title: '경기순환 타이탄 격파!', sub: `+${goldReward}G · +320 XP · 8초 뒤 다시 일어서요`, kind: 'teal', duration: 3.2 });
  Sfx.victory();
  if (!state.flags.gotT2) {
    state.flags.gotT2 = true;
    if (!state.bag.some(it => it.slot === 'chest' && it.tier === 2)) state.bag.push(BAL.makeChestT2());
    hud.toast('🎁 보스 보상: 공격 T2 조각 — 스마트 장비 추천으로 비교해 보세요', 'teal');
    setTimeout(() => { if (!rt.gearModalOpen && !rt.trade.open && !rt.dialogueOpen) openGearModal(true); }, 1100);
  }
  rt.arenaCooldown = 9;
  syncVitals(false);
  saveState();
}
function updateBoss(dt) {
  const B = rt.boss, p = rt.player;
  if (B.state === 'intro') {
    B.introT += dt;
    if (B.introT >= 1.3) { B.state = 'fight'; B.nextCast = 1.2; }
    return;
  }
  if (B.state === 'dead') {
    B.deadT += dt; B.respawnT -= dt;
    if (B.respawnT <= 0) {
      resetBoss('idle');
      rt.arenaCooldown = 0;
      const near = dist2d(p.x, p.z, LAYOUT.arena.x, LAYOUT.arena.z) < LAYOUT.arena.r + 2;
      rt.arenaNeedConfirm = dist2d(p.x, p.z, LAYOUT.arena.x, LAYOUT.arena.z) < LAYOUT.arena.r - 0.5;
      if (near) hud.toast('경기순환 타이탄이 다시 일어섰어요 ⚔️', 'teal');
    }
    return;
  }
  if (B.state !== 'fight') return;
  B.elapsed += dt;
  B.hitT = Math.max(0, B.hitT - dt);
  B.slamT = Math.max(0, B.slamT - dt);
  B.castT = Math.max(0, B.castT - dt);
  if (B.ghostHp > B.hp) B.ghostHp = Math.max(B.hp, B.ghostHp - (B.hpMax * 0.35) * dt);
  if (p.deadT > 0) return;
  B.nextCast -= dt;
  if (B.nextCast <= 0 && B.castT <= 0) spawnBossCast();
  const anyLive = B.telegraphs.some(tg => !tg.exploded);
  if (!anyLive && p.hurtT <= 0 && p.deadT <= 0 && state.hp < rt.hpMax) state.hp = Math.min(rt.hpMax, state.hp + rt.hpMax * 0.04 * dt);
  for (let i = B.telegraphs.length - 1; i >= 0; i--) {
    const tg = B.telegraphs[i];
    if (tg.exploded && !tg.handled) {
      tg.handled = true;
      if (tg.kind === 'slam') { B.slamT = 0.35; Sfx.slam(); if (state.settings.shake) world.shake(0.4); }
      else Sfx.hit();
      const inside = dist2d(p.x, p.z, tg.x, tg.z) <= tg.r + 0.1;
      if (inside) {
        if (p.iframes > 0) { hud.damage(p.x, 2.2, p.z, '회피!', 'dodge'); state.stats.dodges++; }
        else hitPlayer(tg.dmg, tg.x, tg.z);
      }
      tg.removeAt = rt.t + 0.5;
    }
    if (tg.removeAt && rt.t >= tg.removeAt) { world.removeTelegraph(tg); B.telegraphs.splice(i, 1); }
  }
  // 자동 공격 (보스가 사거리 안)
  const d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z);
  if (d <= 3.7 && p.attackCd <= 0 && p.deadT <= 0) playerAttack({ kind: 'boss', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z }, 1);
  if (B.hp <= 0) bossDefeated();
}

// ── trade (실시간 모의 주식 · 레버리지) ────────────────────────────────
const TRADE_BETS = [10, 30, 50, 100];
function marketQuote(sym) { return world.market.find(m => m.sym === sym); }
function positionPnl(pos, price) {
  const dir = pos.side === 'long' ? 1 : -1;
  return pos.margin * pos.lev * dir * ((price - pos.entry) / pos.entry);
}
function openTradeModal() {
  rt.trade.open = true;
  rt.autoWalk = null; rt.moveTarget = null;
  if (rt.trade.bet > state.gold) rt.trade.bet = TRADE_BETS.filter(b => b <= state.gold).pop() || TRADE_BETS[0];
  if (!state.positions.length && state.gold < 10) rt.trade.bet = TRADE_BETS[0];
  Sfx.click();
}
function closeTradeModal() {
  rt.trade.open = false;
  hud.hideTradeModal();
  saveState();
}
function openPosition() {
  const T = rt.trade, m = marketQuote(T.sel);
  if (!m) return;
  if (T.bet > state.gold) { hud.toast('골드가 부족해요'); Sfx.hit(); return; }
  if (state.positions.length >= 6) { hud.toast('포지션은 최대 6개까지 열 수 있어요'); return; }
  state.gold -= T.bet;
  const pos = { id: rt.posId++, sym: T.sel, side: T.side, lev: T.lev, margin: T.bet, entry: m.price, at: Date.now() };
  state.positions.push(pos);
  Sfx.coin();
  world.spawnRingBurst(rt.player.x, rt.player.z, 1.5, 0xffd166, 0.4);
  hud.toast(`${T.sel} ${T.lev}x ${T.side === 'long' ? '롱' : '숏'} 포지션 열기 · 증거금 ${T.bet}G`, 'gold');
  if (T.bet > state.gold) T.bet = TRADE_BETS.filter(b => b <= state.gold).pop() || TRADE_BETS[0];
  saveState();
  if (hud.isDrawerOpen()) hud.refreshDrawer();
}
function closePosition(id) {
  const i = state.positions.findIndex(p => p.id === id);
  if (i < 0) return;
  const pos = state.positions[i], m = marketQuote(pos.sym);
  const pnl = m ? positionPnl(pos, m.price) : 0;
  const total = Math.max(0, Math.round(pos.margin + pnl));
  state.positions.splice(i, 1);
  state.gold += total;
  const profit = total - pos.margin;
  state.stats.trades = (state.stats.trades || 0) + 1;
  if (profit > (state.stats.bestTrade || 0)) state.stats.bestTrade = profit;
  if (profit >= 0) {
    Sfx.coin(); world.spawnCoinBurst(rt.player.x, rt.player.z, 6);
    hud.toast(`💸 ${pos.sym} ${pos.lev}x 청산 · +${profit}G 수익`, 'gold');
  } else {
    Sfx.hit();
    hud.toast(`💸 ${pos.sym} ${pos.lev}x 청산 · ${profit}G 손실`);
  }
  saveState();
  if (hud.isDrawerOpen()) hud.refreshDrawer();
}
function updatePositions() {
  for (let i = state.positions.length - 1; i >= 0; i--) {
    const pos = state.positions[i], m = marketQuote(pos.sym);
    if (!m) continue;
    const pnl = positionPnl(pos, m.price);
    if (pos.margin + pnl <= pos.margin * 0.05) {
      state.positions.splice(i, 1);
      hud.toast(`⚠️ ${pos.sym} ${pos.lev}x ${pos.side === 'long' ? '롱' : '숏'} 강제 청산 — 증거금 소진`, '');
      Sfx.warn();
      saveState();
    }
  }
}
function tradeView() {
  const T = rt.trade;
  if (!T.open) return null;
  const syms = world.market.map(m => ({ sym: m.sym, name: m.name, price: m.price, chg: m.chg, color: m.color, hist: m.hist }));
  const positions = state.positions.map(p => {
    const m = marketQuote(p.sym);
    const price = m ? m.price : p.entry;
    const pnl = positionPnl(p, price);
    return { id: p.id, sym: p.sym, side: p.side, lev: p.lev, margin: p.margin, entry: p.entry, price, pnl, pct: pnl / p.margin };
  });
  return {
    gold: state.gold, syms, sel: T.sel, lev: T.lev, side: T.side, bet: T.bet, bets: TRADE_BETS,
    positions, canOpen: T.bet <= state.gold && T.bet >= 10 && state.positions.length < 6,
  };
}

// ── gear modal ────────────────────────────────────────────────────────
function openGearModal() {
  const scn = BAL.evaluateSmartGuide(state.gear, state.gold);
  rt.gearModalOpen = true;
  if (state.gear.chest.h >= 3) hud.showGearModal({ ...scn, canAfford: false });
  else hud.showGearModal(scn);
  state.flags.smartSeen = true;
  Sfx.click();
}
function enhanceGear() {
  const scn = BAL.evaluateSmartGuide(state.gear, state.gold);
  if (!scn.canAfford) { hud.toast('골드가 부족해요'); return; }
  state.gold -= scn.cost;
  state.gear.chest = { ...state.gear.chest, h: scn.preview.toH };
  Sfx.coin(); Sfx.levelup();
  world.spawnRingBurst(rt.player.x, rt.player.z, 2.4, 0xffd166, 0.6);
  const after = BAL.evaluateSmartGuide(state.gear, state.gold);
  hud.gearModalSuccess({ ...after, ehpBefore: scn.ehpBefore, ehpAfter: after.current.ehp, goldBefore: scn.goldBefore, goldAfter: state.gold, preview: scn.preview, cost: scn.cost, targetEhp: scn.targetEhp, meets: true });
  gainXp(160);
  hud.refreshDrawer();
  saveState();
}
function cancelGear() { hud.hideGearModal(); rt.gearModalOpen = false; }
function closeGearModal() { hud.hideGearModal(); rt.gearModalOpen = false; saveState(); }

// ── social (빠른 채팅 · 귓속말 · 핀) ──────────────────────────────────
function pushFeed(who, text, me = false) {
  rt.feed.push({ who, text, me });
  if (rt.feed.length > 60) rt.feed.shift();
  if (hud.isDrawerOpen() && hud.drawerOpen === 'talk') hud.refreshDrawer();
}
function nearestVillagerIndex(maxD = 12) {
  let best = -1, bd = maxD;
  world.villagers.forEach((v, i) => {
    const pos = v.ant.root.position;
    const d = dist2d(rt.player.x, rt.player.z, pos.x, pos.z);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
function sendQuickChat(item) {
  let text = item.text;
  if (item.phrases) { text = item.phrases[rt.talkIdx % item.phrases.length]; rt.talkIdx++; }
  world.showBubble(rt.player.x, 2.85, rt.player.z, text, { dur: 2.5, border: item.phrases ? '#e08a3a' : '#35c6ea' });
  pushFeed('나', text, true);
  Sfx.click();
  // 근처 개미가 대답
  const idx = nearestVillagerIndex(14);
  if (idx >= 0) {
    const v = world.villagers[idx], name = VIL_NAMES[idx % VIL_NAMES.length];
    const reply = REPLIES[Math.floor(Math.random() * REPLIES.length)];
    setTimeout(() => {
      const pos = v.ant.root.position;
      world.showBubble(pos.x, 2.3, pos.z, reply, { dur: 2.4, scale: 0.9, border: '#2bb5a0' });
      pushFeed(name, reply);
    }, 750);
  }
}
function sendWhisper(who) {
  const meLine = WHISPER_ME[Math.floor(Math.random() * WHISPER_ME.length)];
  pushFeed('나 → ' + who, meLine, true);
  world.showBubble(rt.player.x, 2.85, rt.player.z, meLine, { dur: 2.4, border: '#e08a3a' });
  Sfx.click();
  const lines = WHISPER_THEM[who] || REPLIES;
  const reply = lines[Math.floor(Math.random() * lines.length)];
  setTimeout(() => {
    if (who === '단추') world.showBubble(LAYOUT.npc.x, 2.9, LAYOUT.npc.z, reply, { dur: 2.8, border: '#e0a020' });
    else if (who === '솔잎') world.showBubble(LAYOUT.solip.x, 2.5, LAYOUT.solip.z, reply, { dur: 2.8, border: '#2bb5a0' });
    else if (who === '보리') world.showBubble(rt.companion.x, 1.9, rt.companion.z, reply, { dur: 2.8, border: '#2bb5a0', scale: 0.85 });
    else {
      const idx = VIL_NAMES.indexOf(who);
      if (idx >= 0 && world.villagers[idx]) {
        const pos = world.villagers[idx].ant.root.position;
        world.showBubble(pos.x, 2.3, pos.z, reply, { dur: 2.8, scale: 0.9, border: '#2bb5a0' });
      }
    }
    pushFeed(who, reply);
    Sfx.tone(880, 0.06, 'sine', 0.04);
  }, 900);
}

// ── 대화 (NPC · 선택, 강제 아님) ──────────────────────────────────────
const DIALOGUES = {
  danchu: [
    { who: '단추', role: '광장 안내원', text: '어서 와! 개미시티는 처음부터 전부 열려 있어. 어디로 갈지는 네 마음이야.' },
    { who: '단추', role: '광장 안내원', text: '오른쪽 증권거래소엔 실시간 시세 보드가 있고, 1x·2x·3x 레버리지 거래도 바로 돼.' },
    { who: '단추', role: '광장 안내원', text: '북쪽 사냥터엔 슬라임·봇·곰이, 아레나엔 경기순환 타이탄이 기다려. 광장 개미들한테 말도 걸어 봐!' },
  ],
  solip: [
    { who: '솔잎', role: '광장 친구', text: '수다 떨고 싶으면 광장 개미들한테 인사 걸어 봐! 귓속말도 되고, 핀으로 표시도 남길 수 있어.' },
    { who: '솔잎', role: '광장 친구', text: '난 분수 앞이 제일 좋더라. 힘들면 벤치에서 쉬어 가~' },
  ],
};
function startDialogue(key) {
  const lines = DIALOGUES[key];
  if (!lines) return;
  rt.autoWalk = null; rt.moveTarget = null;
  rt.dialogueOpen = true;
  const tx = key === 'danchu' ? LAYOUT.npc.x : LAYOUT.solip.x;
  const tz = key === 'danchu' ? LAYOUT.npc.z : LAYOUT.solip.z;
  rt.player.facing = Math.atan2(tx - rt.player.x, tz - rt.player.z);
  Sfx.click();
  hud.showDialogue(lines, () => { rt.dialogueOpen = false; });
}

// ── context actions ───────────────────────────────────────────────────
function currentContext() {
  if (rt.dialogueOpen || rt.gearModalOpen || rt.trade.open) return null;
  const p = rt.player;
  if (p.deadT > 0) return null;
  const fighting = rt.boss.state === 'intro' || rt.boss.state === 'fight';
  if (fighting) return null;
  if (dist2d(p.x, p.z, LAYOUT.npc.x, LAYOUT.npc.z) < 2.7) return { key: 'talk-danchu', icon: '💬', label: '단추와 대화', sub: '광장 안내원', mode: 'context', run: () => startDialogue('danchu') };
  if (dist2d(p.x, p.z, LAYOUT.kioskPlaza.x, LAYOUT.kioskPlaza.z) < 2.5 ||
      dist2d(p.x, p.z, LAYOUT.lever.x, LAYOUT.lever.z) < 2.5 ||
      dist2d(p.x, p.z, LAYOUT.exchangeDoor.x, LAYOUT.exchangeDoor.z) < 2.9) {
    return { key: 'trade', icon: '📈', label: '주식·레버리지 거래', sub: '실시간 시세 · 1x·2x·3x', mode: 'context', run: () => openTradeModal() };
  }
  if (dist2d(p.x, p.z, LAYOUT.hqDoor.x, LAYOUT.hqDoor.z) < 2.9) {
    return { key: 'hq', icon: '🏢', label: '레버가치 HQ 입장', sub: '24인 회사 · 사옥', mode: 'context', run: () => { hud.openDrawer('company'); Sfx.click(); } };
  }
  if (rt.boss.state === 'idle' && dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z) < 9.2) {
    return { key: 'boss', icon: '⚔️', label: '타이탄에게 도전', sub: '경기순환 타이탄 · 즉시 전투', mode: 'context', run: () => startBossFight() };
  }
  if (dist2d(p.x, p.z, LAYOUT.fountain.x, LAYOUT.fountain.z) < 3.2) {
    return { key: 'wish', icon: '⛲', label: '분수에 소원 빌기', sub: '반짝임 · 경험치 +8', mode: 'context', run: () => { wishAtFountain(); } };
  }
  if (dist2d(p.x, p.z, LAYOUT.solip.x, LAYOUT.solip.z) < 2.2) return { key: 'talk-solip', icon: '💬', label: '솔잎과 대화', sub: '광장 친구', mode: 'context', run: () => startDialogue('solip') };
  for (const b of LAYOUT.bench) {
    if (dist2d(p.x, p.z, b.x, b.z) < 1.7) return { key: 'rest', icon: '🪑', label: '벤치에서 쉬기', sub: '체력 30% 회복', mode: 'context', run: () => { restAtBench(); } };
  }
  return { key: 'free', hidden: true };
}
function wishAtFountain() {
  if (rt.wishCd > rt.t) { hud.toast('분수가 잔잔해요 — 잠시 뒤에 다시 빌어 보세요'); return; }
  rt.wishCd = rt.t + 8;
  const F = LAYOUT.fountain;
  world.spawnCoinBurst(F.x, F.z + 1.5, 6);
  world.spawnRingBurst(F.x, F.z, 2.6, 0x8fe4ff, 0.6);
  world.showBubble(rt.player.x, 2.8, rt.player.z, '🪙 소원!', { dur: 2.0, border: '#35c6ea' });
  Sfx.coin();
  gainXp(8);
  hud.toast('⛲ 동전을 던졌어요 — 반짝이는 기운 (+8 XP)', 'teal');
}
function restAtBench() {
  if (rt.restCd > rt.t) { hud.toast('아직 쉬는 중이에요'); return; }
  rt.restCd = rt.t + 6;
  const heal = Math.round(rt.hpMax * 0.3);
  state.hp = Math.min(rt.hpMax, state.hp + heal);
  hud.damage(rt.player.x, 2.2, rt.player.z, `+${heal}`, 'heal');
  world.spawnRingBurst(rt.player.x, rt.player.z, 1.6, 0x7fe0a0, 0.5);
  Sfx.tone(660, 0.12, 'sine', 0.05, 880);
  hud.toast('🪑 벤치에서 한숨 돌렸어요 — 체력 회복', 'teal');
}
function doAction() {
  if (isBlockedByOverlay()) return;
  if (rt.autoWalk) { rt.autoWalk = null; rt.moveTarget = null; rt.waypoint = null; Sfx.click(); return; }
  const c = currentContext();
  if (!c || c.hidden || !c.run) return;
  Sfx.click(); c.run();
}

// ── camera / photo ────────────────────────────────────────────────────
const CAM_LABEL = { quarter: '쿼터뷰', free: '자유 시점', photo: '포토 모드' };
function setCamMode(mode, silent = false) {
  rt.camMode = mode;
  world.setMode(mode);
  if (!silent) Sfx.click();
}
function cycleCamera() {
  if (rt.boss.state === 'intro' || rt.boss.state === 'fight') { hud.toast('전투 중에는 구도를 고정해요'); return; }
  const order = ['quarter', 'free', 'photo'];
  const next = order[(order.indexOf(rt.camMode) + 1) % order.length];
  setCamMode(next);
  if (next === 'free') hud.toast('자유 시점 — 드래그로 회전 · 휠로 확대 · Esc로 복귀');
  if (next === 'photo') hud.toast('포토 모드 — HUD를 숨기고 사진을 찍어요');
}
function savePhoto() {
  try {
    const url = world.snapshotDataURL();
    const a = document.createElement('a');
    a.href = url; a.download = `antcity_day_${Date.now()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    hud.toast('사진을 저장했어요 📸', 'gold');
  } catch (e) { hud.toast('사진 저장에 실패했어요'); }
}

// ── drawers ───────────────────────────────────────────────────────────
function claimAttend() {
  const today = new Date().toISOString().slice(0, 10);
  if (state.flags.lastAttend === today) { hud.toast('오늘 출석은 이미 완료했어요 📅'); return; }
  state.flags.lastAttend = today;
  state.gold += 30;
  Sfx.coin();
  hud.toast('📅 출석 완료! +30 G', 'gold');
  world.spawnCoinBurst(rt.player.x, rt.player.z, 5);
  saveState();
  if (hud.isDrawerOpen()) hud.refreshDrawer();
}
function drawerAction(act, data) {
  Sfx.click();
  if (act === 'pin') {
    const map = { here: '📍 여기 위험!', done: '✅ 다 고쳤어요', again: '🔁 한 번 더' };
    const text = map[data.pin] || '핀을 남겼어요';
    const time = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
    state.pins.push({ text, time });
    if (state.pins.length > 12) state.pins.shift();
    world.showBubble(rt.player.x, 2.85, rt.player.z, text, { dur: 3.0, border: '#35c6ea' });
    pushFeed('나', text, true);
    hud.toast(text + ' — 핀을 남겼어요', 'teal');
    saveState();
    return;
  }
  if (act === 'whisper') {
    sendWhisper(data.who);
    hud.closeDrawer();
    return;
  }
  if (act === 'reopen-gear') { hud.closeDrawer(); openGearModal(); return; }
  if (act === 'open-trade') { hud.closeDrawer(); openTradeModal(); return; }
  if (act === 'reset') {
    clearSave();
    const u = new URL(location.href); u.searchParams.delete('fresh'); u.searchParams.delete('frame');
    location.href = u.toString(); return;
  }
  if (act === 'feature') {
    hud.closeDrawer();
    const id = data.id;
    if (id === 'exchange') { autoWalkTo(NEAR_POIS.lever.x, NEAR_POIS.lever.z); hud.toast('📈 레버 존으로 이동 — 도착하면 거래 버튼이 떠요', 'teal'); return; }
    if (id === 'field') { autoWalkTo(NEAR_POIS.field.x, NEAR_POIS.field.z); hud.toast('⚔️ 자유 사냥터로 이동 — 가까이 가면 자동 공격해요', 'teal'); return; }
    if (id === 'boss') { autoWalkTo(NEAR_POIS.boss.x, NEAR_POIS.boss.z); hud.toast('👹 보스 아레나로 이동 — 안으로 들어가면 바로 전투!', 'teal'); return; }
    if (id === 'plaza') { autoWalkTo(NEAR_POIS.plaza.x, NEAR_POIS.plaza.z); hud.toast('⛲ 중앙 소셜 광장으로 이동', 'teal'); return; }
    if (id === 'hq') { autoWalkTo(NEAR_POIS.hq.x, NEAR_POIS.hq.z); hud.toast('🏢 레버가치 HQ 사옥으로 이동', 'teal'); return; }
    if (id === 'gear') { openGearModal(); return; }
    if (id === 'map') { hud.toast('오른쪽 위 미니맵에 모든 구역이 표시돼요 🗺️'); return; }
    if (id === 'attend') { claimAttend(); return; }
    if (id === 'settings') { hud.toggleDrawer('all'); hud.toast('⚙️ 설정은 ‘전체’ 아래에 있어요'); return; }
  }
}
function toggleSetting(key) {
  state.settings[key] = !state.settings[key];
  if (key === 'leftHand') app.classList.toggle('lefthand', state.settings.leftHand);
  if (key === 'sound' && state.settings.sound) { Sfx.init(); Sfx.click(); }
  saveState();
}

// ── input ─────────────────────────────────────────────────────────────
const keyMap = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right' };
window.addEventListener('keydown', (e) => {
  const tag = (e.target && e.target.tagName) || '';
  if (tag === 'INPUT' || tag === 'TEXTAREA') return;
  if (keyMap[e.code]) { rt.keys[keyMap[e.code]] = true; e.preventDefault(); return; }
  if (e.code === 'Space') { e.preventDefault(); if (!isBlockedByOverlay()) tryDodge(); return; }
  if (e.code === 'KeyE' || e.code === 'Enter') {
    if (hud.isDialogueOpen()) { e.preventDefault(); hud.nextDialogue(); return; }
    if (rt.gearModalOpen || rt.trade.open) return;
    if (e.code === 'KeyE' && !isBlockedByOverlay()) { e.preventDefault(); doAction(); }
    return;
  }
  if (e.code === 'KeyQ') { if (!isBlockedByOverlay()) useSkill(); return; }
  if (e.code === 'KeyV') { if (!isBlockedByOverlay()) cycleCamera(); return; }
  if (e.code === 'Escape') {
    if (rt.trade.open) { closeTradeModal(); return; }
    if (rt.gearModalOpen) { cancelGear(); return; }
    if (hud.isDrawerOpen()) { hud.closeDrawer(); return; }
    if (rt.camMode !== 'quarter') { setCamMode('quarter'); return; }
    if (hud.isDialogueOpen()) { hud.hideDialogue(); rt.dialogueOpen = false; return; }
    return;
  }
  if (e.code === 'KeyB') { if (rt.trade.open || rt.gearModalOpen) return; hud.toggleDrawer('bag'); return; }
  if (e.code === 'KeyG') { if (rt.trade.open || rt.gearModalOpen) return; hud.toggleDrawer('company'); return; }
  if (e.code === 'KeyC') { if (rt.trade.open || rt.gearModalOpen) return; hud.toggleDrawer('talk'); return; }
  if (e.code === 'Tab') { if (rt.trade.open || rt.gearModalOpen) return; e.preventDefault(); hud.toggleDrawer('all'); return; }
}, { passive: false });
window.addEventListener('keyup', (e) => { if (keyMap[e.code]) rt.keys[keyMap[e.code]] = false; });
window.addEventListener('blur', () => { rt.keys = {}; });

// joystick (mobile)
{
  const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  let pid = null, cx = 0, cy = 0;
  const R = 42;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  const onJoyMove = (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const l = Math.hypot(dx, dy);
    if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    setKnob(dx, dy);
    rt.joy.x = dx / R; rt.joy.y = dy / R;
    if (Math.hypot(rt.joy.x, rt.joy.y) < 0.12) { rt.joy.x = 0; rt.joy.y = 0; }
    rt.autoWalk = null; rt.moveTarget = null; rt.waypoint = null;
  };
  zone.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    const r = base.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    if (Math.hypot(e.clientX - cx, e.clientY - cy) > r.width * 0.72) {
      const zr = zone.getBoundingClientRect();
      base.style.left = clamp(e.clientX - zr.left - r.width / 2, 6, zr.width - r.width - 6) + 'px';
      base.style.bottom = clamp(zr.bottom - e.clientY - r.height / 2, 4, zr.height - r.height - 4) + 'px';
      const r2 = base.getBoundingClientRect(); cx = r2.left + r2.width / 2; cy = r2.top + r2.height / 2;
    }
    rt.joy.active = true;
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    onJoyMove(e);
    e.preventDefault();
  });
  zone.addEventListener('pointermove', onJoyMove);
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null; rt.joy.active = false; rt.joy.x = 0; rt.joy.y = 0; setKnob(0, 0);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  zone.classList.toggle('hidden', !isMobile);
}

// quick chat buttons
{
  const qc = $('quickChat');
  QUICK_CHATS.forEach(it => {
    const b = document.createElement('button');
    b.className = 'qcbtn';
    b.dataset.qc = it.key;
    b.textContent = it.label;
    b.title = it.phrases ? '빠른 채팅' : '리액션';
    b.addEventListener('click', (e) => { e.preventDefault(); sendQuickChat(it); });
    qc.appendChild(b);
  });
}

// canvas ground click → click-to-move
world.onGroundClick = (x, z) => {
  if (isBlockedByOverlay()) return;
  if (rt.camMode !== 'quarter') return;
  const tx = clamp(x, LAYOUT.bounds.minX + 0.4, LAYOUT.bounds.maxX - 0.4);
  const tz = clamp(z, LAYOUT.bounds.minZ + 0.4, LAYOUT.bounds.maxZ - 0.4);
  const path = findPath(rt.player.x, rt.player.z, tx, tz);
  rt.autoWalk = { path: path.length ? path : [{ x: tx, z: tz }], idx: 0, arrive: null };
  rt.moveTarget = { x: tx, z: tz };
  rt.waypoint = null;
};

function isBlockedByOverlay() {
  return hud.isDrawerOpen() || rt.gearModalOpen || rt.dialogueOpen || rt.boss.state === 'intro';
}

function inputVector() {
  let x = 0, z = 0;
  if (rt.keys.left) x -= 1; if (rt.keys.right) x += 1;
  if (rt.keys.up) z -= 1; if (rt.keys.down) z += 1;
  if (rt.joy.x || rt.joy.y) { x += rt.joy.x; z += rt.joy.y; }
  const l = Math.hypot(x, z);
  if (l > 1) { x /= l; z /= l; }
  if (!l) return { x: 0, z: 0 };
  const rx = (x + z) * Math.SQRT1_2;
  const rz = (-x + z) * Math.SQRT1_2;
  return { x: rx, z: rz };
}

function updatePlayer(dt) {
  const p = rt.player;
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.attackT = Math.max(0, p.attackT - dt);
  p.attackCd = Math.max(0, p.attackCd - dt);
  p.skillCd = Math.max(0, p.skillCd - dt);
  if (p.deadT > 0) {
    p.moving = false;
    p.deadT -= dt;
    if (p.deadT <= 0) {
      placePlayer(LAYOUT.start.x, LAYOUT.start.z + 0.3, Math.PI);
      state.hp = Math.round(rt.hpMax * 0.7);
      p.iframes = 1.5;
      world.spawnRingBurst(p.x, p.z, 2.0, 0x8fe4ff, 0.5);
    }
    return;
  }
  const blocked = isBlockedByOverlay() || rt.trade.open;
  let vx = 0, vz = 0, speed = 5.2;
  if (p.dodgeT > 0) {
    p.dodgeT -= dt;
    vx = p.dodgeX; vz = p.dodgeZ; speed = 12.5;
    p.afterT -= dt;
    if (p.afterT <= 0) { p.afterT = 0.045; world.spawnAfterimage(p.x, p.z, p.facing); }
  } else if (!blocked) {
    const inp = inputVector();
    if (inp.x || inp.z) {
      vx = inp.x; vz = inp.z; rt.autoWalk = null; rt.moveTarget = null; rt.waypoint = null;
    } else if (rt.autoWalk) {
      const w = rt.autoWalk;
      let wp = w.path[w.idx];
      while (wp && Math.hypot(wp.x - p.x, wp.z - p.z) < 0.26) { w.idx++; wp = w.path[w.idx]; }
      if (!wp) { const ar = w.arrive; rt.autoWalk = null; rt.moveTarget = null; rt.waypoint = null; if (ar) ar(); }
      else { const dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz) || 1; vx = dx / d; vz = dz / d; }
    } else if (rt.moveTarget) {
      const dx = rt.moveTarget.x - p.x, dz = rt.moveTarget.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) rt.moveTarget = null;
      else { vx = dx / d; vz = dz / d; }
    }
  }
  const fighting = rt.boss.state === 'fight';
  const len = Math.hypot(vx, vz);
  if (len > 0) {
    p.moving = true; p.dirX = vx / len; p.dirZ = vz / len;
    p.facing = Math.atan2(p.dirX, p.dirZ);
    const nx = p.x + vx * speed * dt, nz = p.z + vz * speed * dt;
    let tx = p.x, tz = p.z;
    const stuck = collides(p.x, p.z);
    if (stuck || !collides(nx, p.z)) tx = nx;
    if (stuck || !collides(tx, nz)) tz = nz;
    if (fighting) {
      const A = LAYOUT.arena, d = Math.hypot(tx - A.x, tz - A.z);
      if (d > A.r - 0.45) { const k = (A.r - 0.45) / d; tx = A.x + (tx - A.x) * k; tz = A.z + (tz - A.z) * k; }
    }
    p.x = tx; p.z = tz;
  } else {
    p.moving = false;
  }
  // auto attack: 가장 가까운 대상이 사거리 안이면 자동 공격
  if (!blocked && p.dodgeT <= 0) {
    const tg = nearestTarget(2.35);
    if (tg && p.attackCd <= 0) playerAttack(tg, 1);
  }
  // out-of-combat regen
  const inCombat = rt.t < rt.combatGrace;
  if (!inCombat && p.deadT <= 0 && state.hp < rt.hpMax) state.hp = Math.min(rt.hpMax, state.hp + rt.hpMax * 0.05 * dt);
  // companion follow
  const c = rt.companion;
  const bx = p.x - Math.sin(p.facing) * 1.35 + Math.cos(p.facing) * 0.55;
  const bz = p.z - Math.cos(p.facing) * 1.35 - Math.sin(p.facing) * 0.55;
  const k = Math.min(1, dt * 3.4);
  c.x += (bx - c.x) * k; c.z += (bz - c.z) * k;
  if (dist2d(c.x, c.z, p.x, p.z) > 12) { c.x = bx; c.z = bz; }
  state.player.x = p.x; state.player.z = p.z; state.player.facing = p.facing;
}

// ── per-frame snapshot for world ──────────────────────────────────────
function isInCombat() {
  const B = rt.boss;
  if (B.state === 'intro' || B.state === 'fight') return true;
  return rt.t < rt.combatGrace;
}
function buildSnapshot() {
  const p = rt.player, B = rt.boss;
  const fighting = B.state === 'intro' || B.state === 'fight';
  let shot = 'explore';
  if (rt.camMode === 'quarter') {
    if (rt.dialogueOpen) shot = 'talk';
    else if (fighting) shot = 'boss';
  }
  if (rt.camMode === 'quarter') world.setShot(shot);
  const marker = rt.waypoint ? { on: true, x: rt.waypoint.x, y: 2.5, z: rt.waypoint.z } : { on: false };
  return {
    player: { x: p.x, z: p.z, facing: p.facing, moving: p.moving, dirX: p.dirX, dirZ: p.dirZ, attackT: p.attackT, dodgeT: p.dodgeT, hurtT: p.hurtT },
    companion: rt.companion,
    solip: { x: LAYOUT.solip.x, z: LAYOUT.solip.z, facing: 0, visible: true },
    mobs: rt.mobs,
    boss: { state: B.state, introT: B.introT, castT: B.castT, castDur: B.castDur || 1, slamT: B.slamT, hitT: B.hitT, deadT: B.deadT },
    bossPos: fighting ? { x: LAYOUT.bossHome.x, y: 1.7, z: LAYOUT.bossHome.z } : null,
    talkPos: rt.dialogueOpen ? { x: LAYOUT.npc.x, z: LAYOUT.npc.z } : null,
    marker,
    moveTarget: rt.moveTarget,
    combat: fighting || isInCombat(),
  };
}

// ── UI assembly ───────────────────────────────────────────────────────
const _ui = {
  level: 1, evo: 1, role: '자유 개미', hp: 1, hpMax: 1, xpRatio: 0, gold: 0, setText: '', setOn: true,
  zone: { name: '', sub: '', tick: '', hidden: false },
  boss: { active: false, hpRatio: 1, ghostRatio: 1, elapsed: 0, sub: '', danger: null },
  action: { key: 'none', icon: '', label: '', sub: '', hidden: true },
  combat: false, cd: { dodge: 0, skill: 0 },
  cam: { mode: 'quarter', label: '쿼터뷰' },
  map: {}, tags: {}, dt: 0, dialogueOpen: false, leftHand: false, trade: null,
};
function zoneTickText() {
  const ms = [...world.market].sort((a, b) => Math.abs(b.chg) - Math.abs(a.chg)).slice(0, 2);
  return ms.map(m => `${m.sym} ${m.chg >= 0 ? '▲' : '▼'}${m.chg >= 0 ? '+' : ''}${(m.chg * 100).toFixed(1)}%`).join(' · ');
}
function buildUi(dt) {
  const p = rt.player, B = rt.boss, st = state;
  const c = playerCombat();
  const fighting = B.state === 'intro' || B.state === 'fight';
  const inCombat = fighting || isInCombat();
  _ui.dt = dt;
  _ui.level = st.level; _ui.evo = st.evo; _ui.role = '자유 개미';
  _ui.hp = st.hp ?? c.HP; _ui.hpMax = rt.hpMax || Math.round(c.HP);
  _ui.xpRatio = clamp(st.xp / (BAL.XP_NEXT[st.level] || 99999), 0, 1);
  _ui.gold = st.gold;
  const b = c.bonuses;
  _ui.setText = b.s4 ? `역무원 ${b.station}세트 · HP +5%` : `역무원 ${b.station}세트 (4세트 HP +5%)`;
  _ui.setOn = b.s4;
  // zone
  const zn = zoneAt(p.x, p.z);
  _ui.zone.name = zn.name; _ui.zone.sub = zn.sub;
  _ui.zone.tick = zoneTickText();
  _ui.zone.hidden = rt.dialogueOpen || rt.trade.open || rt.camMode === 'photo';
  // boss bar
  if (fighting || B.state === 'dead') {
    _ui.boss.active = fighting || (B.state === 'dead' && B.deadT < 1.6);
    _ui.boss.hpRatio = B.hp / B.hpMax; _ui.boss.ghostRatio = B.ghostHp / B.hpMax;
    _ui.boss.elapsed = B.elapsed;
    _ui.boss.sub = B.state === 'intro' ? '모습을 드러냅니다…' : B.state === 'dead' ? '경기순환 멈춤!' : '붉은 빗금이 생기면 회피!';
    let danger = null;
    if (B.state === 'fight') {
      let minRem = 99;
      for (const tg of B.telegraphs) if (!tg.exploded) minRem = Math.min(minRem, Math.max(0, tg.remaining));
      if (minRem < 90) danger = `위험 · ${minRem.toFixed(1)}초 · 안전한 곳으로!`;
    }
    _ui.boss.danger = danger;
  } else { _ui.boss.active = false; _ui.boss.danger = null; }
  // action pill
  const ctx = (!fighting && !rt.trade.open) ? currentContext() : null;
  if (ctx && !ctx.hidden) {
    _ui.action.key = ctx.key + '|' + ctx.label;
    _ui.action.icon = ctx.icon; _ui.action.label = ctx.label; _ui.action.sub = ctx.sub || '';
    _ui.action.hidden = false;
  } else {
    _ui.action.key = 'none'; _ui.action.hidden = true;
  }
  _ui.combat = inCombat && !rt.trade.open;
  _ui.cd.dodge = clamp(p.dodgeCd / 0.9, 0, 1);
  _ui.cd.skill = clamp(p.skillCd / 8, 0, 1);
  _ui.cam.mode = rt.camMode; _ui.cam.label = CAM_LABEL[rt.camMode];
  _ui.dialogueOpen = rt.dialogueOpen;
  _ui.leftHand = !!st.settings.leftHand;
  _ui.map = {
    player: { x: p.x, z: p.z, facing: p.facing },
    npc: LAYOUT.npc, companion: rt.companion,
    solip: { x: LAYOUT.solip.x, z: LAYOUT.solip.z },
    kiosks: [LAYOUT.kioskPlaza, LAYOUT.lever],
    mobs: rt.mobs.map(m => ({ x: m.x, z: m.z, type: m.type, dead: m.dead })),
    boss: { x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, active: fighting },
    objective: rt.waypoint ? { x: rt.waypoint.x, z: rt.waypoint.z } : null,
    bossActive: fighting,
  };
  _ui.tags = {
    danchu: { show: !fighting && !rt.dialogueOpen, x: LAYOUT.npc.x, y: 2.85, z: LAYOUT.npc.z, text: '단추', sub: '광장 안내원', cls: 'npc' },
    solip: { show: !fighting && !rt.dialogueOpen, x: LAYOUT.solip.x, y: 2.55, z: LAYOUT.solip.z, text: '솔잎', sub: '광장 친구', cls: 'solip' },
    kiosk: { show: !fighting, x: LAYOUT.kioskPlaza.x, y: 2.75, z: LAYOUT.kioskPlaza.z, text: '레버 데스크', sub: '주식 · 1x·2x·3x', cls: 'kiosk' },
    lever: { show: !fighting, x: LAYOUT.lever.x, y: 2.75, z: LAYOUT.lever.z, text: '레버 존', sub: '실시간 거래', cls: 'kiosk' },
    hq: { show: dist2d(p.x, p.z, LAYOUT.hqDoor.x, LAYOUT.hqDoor.z) < 16, x: LAYOUT.hq.x, y: LAYOUT.hq.h + 1.0, z: LAYOUT.hq.z, text: '레버가치 HQ', sub: '24인 사옥', cls: 'hq' },
    boss: { show: fighting, x: LAYOUT.bossHome.x, y: 4.6, z: LAYOUT.bossHome.z, text: '경기순환 타이탄', sub: '보스 아레나', cls: 'boss' },
  };
  _ui.trade = tradeView();
  return _ui;
}

// ── main loop ─────────────────────────────────────────────────────────
let _lastTs = 0, _saveT = 0, _mktSaveT = 0;
function frame(ts) {
  const now = ts / 1000;
  let dt = _lastTs ? clamp(now - _lastTs, 0, 0.1) : 0.016;
  _lastTs = now;
  rt.t += dt;

  updatePlayer(dt);
  updateMobs(dt);
  updateBoss(dt);
  updatePositions();

  // 보스 자동 조우: 아레나 안으로 걸어 들어가면 바로 전투
  {
    const B = rt.boss, A = LAYOUT.arena;
    const dA = dist2d(rt.player.x, rt.player.z, A.x, A.z);
    if (B.state === 'idle' && rt.arenaCooldown <= 0 && !rt.arenaNeedConfirm && rt.player.deadT <= 0 && !rt.dialogueOpen && !rt.trade.open) {
      if (dA < A.r - 1.7) startBossFight();
    }
    if (rt.arenaNeedConfirm && dA > A.r + 0.8) rt.arenaNeedConfirm = false;
    if (rt.arenaCooldown > 0) rt.arenaCooldown = Math.max(0, rt.arenaCooldown - dt);
  }
  // 광장 개미들 잡담
  rt.chatTimer -= dt;
  if (rt.chatTimer <= 0) {
    rt.chatTimer = 4.2 + Math.random() * 3.4;
    if (!isInCombat() && !rt.dialogueOpen && rt.camMode !== 'photo' && world.villagers.length) {
      const i = Math.floor(Math.random() * world.villagers.length);
      const pos = world.villagers[i].ant.root.position;
      const line = CHAT_LINES[Math.floor(Math.random() * CHAT_LINES.length)];
      world.showBubble(pos.x, 2.25, pos.z, line, { dur: 3.0, scale: 0.9, border: '#2bb5a0' });
      pushFeed(VIL_NAMES[i % VIL_NAMES.length], line);
    }
  }
  // periodic save
  _saveT += dt;
  if (_saveT > 6) { _saveT = 0; saveState(); }

  const snap = buildSnapshot();
  world.update(dt, rt.t, snap);
  const ui = buildUi(dt);
  hud.update(ui);
  requestAnimationFrame(frame);
}

// ── boot ──────────────────────────────────────────────────────────────
syncVitals(!state.hp);
state.hp = clamp(state.hp, 0, rt.hpMax);
spawnAllMobs();
if (!state.positions.length) rt.posId = 1; else rt.posId = Math.max(...state.positions.map(p => p.id)) + 1;
if (state.settings.leftHand) app.classList.toggle('lefthand', true);
hud.hideLoading();
hud.update(buildUi(0.016));
requestAnimationFrame(frame);

// debug hook for verification
window.__ANT_CITY__ = {
  get state() { return state; },
  get rt() { return rt; },
  world, hud,
  openTradeModal, closeTradeModal, openPosition, closePosition, openGearModal,
  startBossFight, resetBoss, sendQuickChat, sendWhisper, pushFeed,
  teleport: (x, z, f) => { placePlayer(x, z, f); },
  autoWalkTo, zoneAt,
};
