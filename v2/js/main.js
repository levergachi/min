// =====================================================================
// 개미시티 2.0 · 《0원역 막차》 — main.js
// 게임 루프 · 입력(PC/모바일) · 첫 15분 퀘스트 · 보스 전투 · 카메라/저장
// =====================================================================
import { World, LAYOUT, COLLIDERS } from './world.js?v=8';
import { Hud } from './hud.js?v=8';
import * as BAL from './balance.js?v=8';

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

const SAVE_KEY = 'antcity_v2_step1_v1';
const BOSS_HP = 1260;
const TARGETS = {
  danchu: { map: [-4.0, 2.3], stand: [-3.0, 3.4], stopR: 2.5, marker: [-4.0, 3.05, 2.3] },
  gap: { map: [2, -12.4], stand: [2, -10.2], stopR: 2.9, marker: [2, 2.4, -12.4] },
  crate: { map: [6.6, -3.2], stand: [6.6, -1.9], stopR: 2.4, marker: [6.6, 2.2, -3.2] },
  arena: { map: [2, -16.4], stand: [2, -15.4], stopR: 4.3, marker: [2, 2.6, -16.4] },
  trainDoor: { map: [13.6, -4.0], stand: [13.6, -3.15], stopR: 3.2, marker: [13.6, 2.8, -4.2] },
};

// ── save / state ──────────────────────────────────────────────────────
function freshState() {
  return {
    entered: false,
    step: 'talk',
    level: 1, xp: 0, hwalja: 0, evo: 1, gold: 148,
    hp: null,
    gear: BAL.buildDefaultLoadout(),
    bag: [],
    flags: {
      foothold: false, footholdT: 0, crateOpen: false, coopNotice: false,
      enhanced: false, bossDefeated: false, boarded: false, smartSeen: false,
    },
    settings: { shake: true, flash: true, leftHand: false, subs: false, sound: true },
    stats: { bossTime: 0, dodges: 0 },
    player: { x: LAYOUT.start.x, z: LAYOUT.start.z, facing: Math.PI * 0.8 },
  };
}
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !d.step) return null;
    return Object.assign(freshState(), d, { entered: false, settings: Object.assign(freshState().settings, d.settings || {}) });
  } catch (_) { return null; }
}
function saveState() {
  try {
    const s = JSON.parse(JSON.stringify({ ...state, entered: true }));
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch (_) {}
}
function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (_) {} }

let savedGame = (params.get('fresh') || params.get('dev') || params.get('skipintro')) ? null : loadSave();
let state = savedGame ? savedGame : freshState();

// ── runtime ───────────────────────────────────────────────────────────
const rt = {
  t: 0,
  player: {
    x: state.player.x, z: state.player.z, facing: state.player.facing ?? Math.PI * 0.8,
    moving: false, dirX: 0, dirZ: 0, hidden: false,
    dodgeT: 0, dodgeCd: 0, iframes: 0, dodgeX: 0, dodgeZ: 0, afterT: 0,
    attackT: 0, attackCd: 0, skillCd: 0, hurtT: 0, deadT: 0,
  },
  companion: { x: state.player.x + 1.1, z: state.player.z + 0.9 },
  solip: { visible: false, x: LAYOUT.solipStart.x, z: LAYOUT.solipStart.z, facing: 0, walking: false, waveT: 0, phase: 'hidden', t: 0 },
  boss: {
    state: 'dormant', hp: BOSS_HP, hpMax: BOSS_HP, ghostHp: BOSS_HP,
    elapsed: 0, introT: 0, castT: 0, castDur: 0, slamT: 0, hitT: 0, deadT: 0,
    nextCast: 2.0, cycle: 0, telegraphs: [],
  },
  keys: {}, joy: { active: false, x: 0, y: 0 },
  moveTarget: null, autoWalk: null,
  camMode: 'quarter',
  trainDepart: 0, trainReturn: 0,
  victoryBannerT: -1, finaleT: -1, showFinale: false,
  gearModalOpen: false, dialogueOpen: false,
  hud: null, world: null,
  lastShot: 'explore',
  stepToastAt: {},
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
      this.master.gain.value = 0.55;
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
  train() { this.tone(180, 1.2, 'sawtooth', 0.04, 120); this.noise(1.0, 0.05); },
};

// ── boot world & hud ──────────────────────────────────────────────────
const canvas = $('gl');
const world = new World(canvas, app);
rt.world = world;
world.setMobile(isMobile);

const hud = new Hud(app, world, {
  getState: () => state,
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
  onEnter: (cont) => enterGame(cont),
  onFinaleFree: () => finaleFree(),
  onFinaleReset: () => finaleReset(),
  onDrawerAction: (act, data) => drawerAction(act, data),
  onToggleSetting: (key) => toggleSetting(key),
});
rt.hud = hud;
hud.setIntro({ hasSave: !!savedGame, mobile: isMobile });
hud.hideLoading();

// resize
function onResize() {
  world.resize(app.clientWidth, app.clientHeight);
}
if (window.ResizeObserver) new ResizeObserver(onResize).observe(app);
window.addEventListener('resize', onResize);
onResize();

// ── quest / progression helpers ───────────────────────────────────────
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
function gainXp(amount, silent = false) {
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
    if (state.evo > prevEvo) hud.toast(`진화 E${state.evo} — 복구 기록이 힘을 키웠어요`, 'teal');
    world.spawnRingBurst(rt.player.x, rt.player.z, 2.2, 0xffd18b, 0.6);
  } else if (!silent && amount > 0) {
    // small xp note not toasted to keep HUD quiet
  }
  if (leveled && state.entered) hud.refreshDrawer();
}
function addHwalja(n) { state.hwalja += n; refreshEvo(); }

function placePlayer(x, z, facing) {
  rt.player.x = x; rt.player.z = z;
  if (facing !== undefined) rt.player.facing = facing;
  rt.moveTarget = null; rt.autoWalk = null;
  rt.companion.x = x + 1.2; rt.companion.z = z + 0.8;
}

// ── enter game / dev hooks ────────────────────────────────────────────
function enterGame(continueSave) {
  Sfx.init();
  if (!continueSave && savedGame) { clearSave(); savedGame = null; state = freshState(); }
  savedGame = null;
  state.entered = true;
  placePlayer(state.player.x, state.player.z, state.player.facing);
  rt.player.facing = state.player.facing;
  if (state.flags.foothold) { rt.solip.visible = true; rt.solip.phase = 'idle'; rt.solip.x = LAYOUT.solipEnd.x; rt.solip.z = LAYOUT.solipEnd.z; rt.solip.facing = -0.3; world.setStationLit(state.flags.bossDefeated ? 3 : 2); }
  if (state.flags.bossDefeated) { rt.boss.state = 'dead'; rt.boss.deadT = 5; }
  syncVitals(!state.hp);
  const dev = params.get('dev');
  if (dev) applyDev(dev);
  world.setShot('explore');
  hud.hideIntro();
  saveState();
  Sfx.click();
  if (!state.flags.smartSeen && state.step === 'crate') { /* modal comes from crate context */ }
}
function applyDev(dev) {
  const setL = (lv, hw) => { state.level = lv; state.hwalja = hw; state.xp = 0; refreshEvo(); syncVitals(true); };
  const fullFlags = () => {
    state.flags.foothold = true; state.flags.footholdT = 1; state.flags.coopNotice = true;
    rt.solip.visible = true; rt.solip.phase = 'idle'; rt.solip.x = LAYOUT.solipEnd.x; rt.solip.z = LAYOUT.solipEnd.z; rt.solip.facing = -0.3;
    world.setStationLit(2);
  };
  if (dev === 'explore') { setL(2, 60); state.xp = 40; state.step = 'inspect'; placePlayer(-2.4, 3.9, -0.9); }
  else if (dev === 'inspect') { setL(3, 200); state.step = 'foothold'; placePlayer(2, -10.0, Math.PI); }
  else if (dev === 'foothold') { setL(4, 340); state.step = 'foothold'; placePlayer(2, -10.0, Math.PI); }
  else if (dev === 'crate' || dev === 'gear' || dev === 'gearmodal') {
    setL(4, 340); state.step = 'crate'; fullFlags(); placePlayer(6.6, -2.0, Math.PI);
    if (dev === 'gearmodal') { rt.stepT = 0; setTimeout(() => openCrate(), 120); }
  }
  else if (dev === 'boss' || dev === 'bossfight') {
    setL(5, 400); state.step = 'boss'; fullFlags();
    state.flags.crateOpen = true; state.flags.enhanced = true; state.gear.chest = { ...state.gear.chest, h: 3 }; state.gold = 116;
    syncVitals(true);
    placePlayer(2, dev === 'bossfight' ? -16.9 : -15.2, Math.PI);
  }
  else if (dev === 'ride' || dev === 'finale') {
    setL(5, 400); state.step = 'ride'; fullFlags();
    state.flags.crateOpen = true; state.flags.enhanced = true; state.gear.chest = { ...state.gear.chest, h: 3 }; state.gold = 196;
    state.flags.bossDefeated = true; rt.boss.state = 'dead'; rt.boss.deadT = 5; rt.boss.hp = 0;
    world.setStationLit(3); syncVitals(true);
    placePlayer(13.6, -3.1, Math.PI);
    if (dev === 'finale') setTimeout(() => boardTrain(), 400);
  }
  state.player.x = rt.player.x; state.player.z = rt.player.z; state.player.facing = rt.player.facing;
}
if (params.get('skipintro') || params.get('dev')) {
  enterGame(true);
}

// ── context actions ───────────────────────────────────────────────────
function goalCtx(targetKey) {
  const q = BAL.QUESTS[state.step] || BAL.QUESTS.done;
  return {
    key: 'goal-' + targetKey, icon: '🎯', label: '목표로 가기', sub: q.tip || q.title,
    mode: 'goal', pulse: true,
    run: () => startAutoWalk(targetKey),
  };
}
function startAutoWalk(targetKey) {
  const T = TARGETS[targetKey];
  if (!T) return;
  const path = findPath(rt.player.x, rt.player.z, T.stand[0], T.stand[1]);
  rt.autoWalk = { path: path.length ? path : [{ x: T.stand[0], z: T.stand[1] }], idx: 0, targetKey };
  rt.moveTarget = { x: T.stand[0], z: T.stand[1] };
  Sfx.click();
}

// ── grid BFS 길찾기 (0.5m 격자 + 라인 오브 사이트 스무딩) ─────────────
function lineClear(x1, z1, x2, z2) {
  const d = Math.hypot(x2 - x1, z2 - z1);
  const n = Math.max(1, Math.ceil(d / 0.22));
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
function checkCtxFor(key) {
  const p = rt.player;
  if (key === 'danchu') return dist2d(p.x, p.z, LAYOUT.npc.x, LAYOUT.npc.z) < 2.8;
  if (key === 'gap') return dist2d(p.x, p.z, LAYOUT.gap.x, LAYOUT.gap.z) < 3.0;
  if (key === 'crate') return dist2d(p.x, p.z, LAYOUT.crate.x, LAYOUT.crate.z) < 2.6;
  if (key === 'arena') return dist2d(p.x, p.z, LAYOUT.arena.x, LAYOUT.arena.z) < 4.3;
  if (key === 'trainDoor') return dist2d(p.x, p.z, LAYOUT.trainDoor.x, LAYOUT.trainDoor.z) < 3.2;
  return false;
}
function currentContext() {
  if (!state.entered || rt.dialogueOpen || rt.gearModalOpen || rt.showFinale) return null;
  const p = rt.player, st = state;
  if (rt.boss.state === 'intro' || rt.boss.state === 'fight' || rt.player.deadT > 0) return null;
  if (st.step === 'talk') {
    if (checkCtxFor('danchu')) return { key: 'talk', icon: '💬', label: '단추와 대화하기', sub: '찜질방 매표소 · 역무원', mode: 'context', run: () => startDialogue('danchu_intro') };
    return goalCtx('danchu');
  }
  if (st.step === 'inspect') {
    if (checkCtxFor('gap')) return { key: 'inspect', icon: '🔍', label: '끊어진 선로 조사하기', sub: '0원역 북문 선로', mode: 'context', run: () => inspectTrack() };
    return goalCtx('gap');
  }
  if (st.step === 'foothold') {
    if (checkCtxFor('gap')) return { key: 'foothold', icon: '🪵', label: '발판 놓기', sub: '정비사 · 발판 1개', mode: 'context', run: () => placeFoothold() };
    return goalCtx('gap');
  }
  if (st.step === 'crate') {
    if (checkCtxFor('crate')) return { key: 'crate', icon: '📦', label: '보급 상자 열기', sub: '스튜디오 보급 · T2 조끼', mode: 'context', run: () => openCrate() };
    return goalCtx('crate');
  }
  if (st.step === 'boss') {
    if (checkCtxFor('arena')) return { key: 'boss', icon: '⚔️', label: '수호자와 마주하기', sub: 'Lv.5 승급 시험', mode: 'context', run: () => startBossIntro() };
    return goalCtx('arena');
  }
  if (st.step === 'ride') {
    if (checkCtxFor('trainDoor')) return { key: 'ride', icon: '🚆', label: '0원역 막차 타기', sub: '0원역 · 막차 승차', mode: 'context', run: () => boardTrain() };
    return goalCtx('trainDoor');
  }
  // done / free explore — extra interactions
  if (dist2d(p.x, p.z, LAYOUT.npc.x, LAYOUT.npc.z) < 2.8) return { key: 'talk2', icon: '💬', label: '단추와 대화하기', sub: '역무원 · 0원역', mode: 'context', run: () => startDialogue(state.flags.bossDefeated ? 'danchu_after' : 'danchu_boss') };
  if (rt.solip.visible && dist2d(p.x, p.z, rt.solip.x, rt.solip.z) < 2.4 && !st.flags.boarded) return { key: 'solip', icon: '💬', label: '솔잎과 인사하기', sub: '기록원 · 발판을 쓴 동료', mode: 'context', run: () => startDialogue('solip') };
  return { key: 'free', icon: '🚶', label: '자유 탐험 중', sub: '단추 · 솔잎 · 북문 광장', mode: 'goal', pulse: false, run: () => {} };
}
let _lastCtxKey = '';
function doAction() {
  if (isBlockedByOverlay()) return;
  if (rt.autoWalk) { rt.autoWalk = null; Sfx.click(); return; }
  const c = currentContext();
  if (!c) return;
  if (c.mode === 'context') { Sfx.click(); c.run(); }
  else if (c.key.startsWith('goal-')) { Sfx.click(); c.run(); }
  else if (c.key === 'free') { hud.toast('자유 탐험 중 — 황금 마름모가 있는 곳으로 가 보세요'); }
}

// ── dialogue ──────────────────────────────────────────────────────────
function startDialogue(key) {
  const lines = BAL.DIALOGUES[key];
  if (!lines) return;
  rt.autoWalk = null; rt.moveTarget = null;
  rt.dialogueOpen = true;
  rt.dialogueKey = key;
  rt.player.facing = Math.atan2(LAYOUT.npc.x - rt.player.x, LAYOUT.npc.z - rt.player.z);
  Sfx.click();
  hud.showDialogue(lines, () => onDialogueDone(key));
}
function onDialogueDone(key) {
  rt.dialogueOpen = false;
  if (key === 'danchu_intro' && state.step === 'talk') {
    state.step = 'inspect';
    gainXp(120);
    hud.toast('표 2장을 받았어요 — 개인 승차권 · 비어 있는 동행 표 1장', 'gold');
    hud.banner({ icon: '🎫', title: '표 두 장을 받았습니다', sub: '끊어진 북문 선로에 발판을 놓아 주세요', kind: '', duration: 2.6 });
    world.spawnRingBurst(rt.player.x, rt.player.z, 1.8, 0xffd18b, 0.6);
    saveState();
  }
  if (key === 'solip') saveState();
}

function inspectTrack() {
  if (state.step !== 'inspect') return;
  state.step = 'foothold';
  addHwalja(80);
  gainXp(110);
  hud.toast('끊어진 선로를 조사했어요 — 정비사 발판 1개가 필요해요 (+80 활자)', 'teal');
  hud.banner({ icon: '🔍', title: '북문 선로 끊김 확인', sub: '발판을 놓으면 다음 개미가 건널 수 있어요', kind: 'teal', duration: 2.4 });
  world.spawnRingBurst(LAYOUT.gap.x, LAYOUT.gap.z, 2.6, 0x6ff2ff, 0.6);
  Sfx.coin();
  saveState();
}

function placeFoothold() {
  if (state.step !== 'foothold' || state.flags.foothold) return;
  state.step = 'crate';
  state.flags.foothold = true;
  state.flags.footholdT = 0;
  addHwalja(80);
  gainXp(170);
  hud.toast('발판을 놓았어요! (+80 활자)', 'teal');
  Sfx.coin(); Sfx.levelup();
  world.spawnRingBurst(LAYOUT.gap.x, LAYOUT.gap.z, 3.0, 0x75ddba, 0.7);
  world.setStationLit(2); // 이용 전까지 불이 반만 켜진 역
  // 솔잎 등장 대기
  rt.solip.visible = true; rt.solip.phase = 'wait'; rt.solip.t = 1.5; rt.solip.walking = false;
  rt.solip.x = LAYOUT.solipStart.x; rt.solip.z = LAYOUT.solipStart.z; rt.solip.facing = Math.PI;
  hud.toast('0원역 간판에 불이 반만 들어왔어요', '');
  saveState();
}

function openCrate() {
  if (state.flags.crateOpen) return;
  state.flags.crateOpen = true;
  rt.moveTarget = null; rt.autoWalk = null;
  state.bag.push(BAL.makeChestT2());
  Sfx.coin();
  world.spawnRingBurst(LAYOUT.crate.x, LAYOUT.crate.z, 1.6, 0x75ddba, 0.5);
  const scn = BAL.evaluateSmartGuide(state.gear, state.gold);
  rt.gearModalOpen = true;
  state.flags.smartSeen = true;
  hud.showGearModal(scn);
  saveState();
}
function enhanceGear() {
  const scn = BAL.evaluateSmartGuide(state.gear, state.gold);
  if (!scn.canAfford) { hud.toast('골드가 부족해요'); return; }
  state.gold -= scn.cost;
  state.gear.chest = { ...state.gear.chest, h: scn.preview.toH };
  state.flags.enhanced = true;
  Sfx.coin(); Sfx.levelup();
  world.spawnRingBurst(rt.player.x, rt.player.z, 2.4, 0xffd18b, 0.6);
  const after = BAL.evaluateSmartGuide(state.gear, state.gold);
  hud.gearModalSuccess({ ...after, ehpBefore: scn.ehpBefore, ehpAfter: after.current.ehp, goldBefore: scn.goldBefore, goldAfter: state.gold, preview: scn.preview, cost: scn.cost, targetEhp: scn.targetEhp, meets: true });
  gainXp(320); // → Lv.5 · E5
  hud.refreshDrawer();
  saveState();
}
function cancelGear() {
  hud.hideGearModal();
  rt.gearModalOpen = false;
  hud.toast('새 조끼는 가방에 보관했어요 — 필요하면 가방에서 다시 비교할 수 있어요');
  finishCrateStep();
}
function closeGearModal() {
  hud.hideGearModal();
  rt.gearModalOpen = false;
  finishCrateStep();
}
function finishCrateStep() {
  if (state.step === 'crate') {
    state.step = 'boss';
    hud.banner({ icon: '👹', title: 'Lv.5 승급 시험 열림', sub: '북문 광장 · 멈춘 광차의 수호자를 깨우세요', kind: 'red', duration: 2.6 });
    Sfx.warn();
  }
  saveState();
}

// ── boss ──────────────────────────────────────────────────────────────
function startBossIntro() {
  if (rt.boss.state !== 'dormant') return;
  rt.autoWalk = null; rt.moveTarget = null;
  rt.boss.state = 'intro'; rt.boss.introT = 0;
  rt.boss.hp = rt.boss.hpMax = rt.boss.ghostHp = BOSS_HP;
  rt.boss.elapsed = 0; rt.boss.castT = 0; rt.boss.deadT = 0; rt.boss.cycle = 0; rt.boss.nextCast = 1.9;
  if (rt.camMode !== 'quarter') setCamMode('quarter', true);
  rt.stepT = 0;
  hud.banner({ icon: '👹', title: 'Lv.5 승급 시험 — 멈춘 광차의 수호자', sub: '붉은 빗금이 생기면 Space / 회피로 피하세요', kind: 'red', duration: 2.6 });
  Sfx.warn();
  world.shake(0.25);
  saveState();
}
function spawnBossCast() {
  const B = rt.boss, p = rt.player, A = LAYOUT.arena, bh = LAYOUT.bossHome;
  B.cycle += 1;
  const castIdx = B.cycle;
  const info = { kind: 'adds', dmg: 86 };
  if (castIdx % 3 === 0) {
    // 광차 내려찍기: 보스 중심 큰 원 + 4방향 작은 원
    const delay = 1.9;
    addTelegraph(bh.x, bh.z, 3.5, delay, 92, 'slam');
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + 0.4;
      const x = bh.x + Math.cos(a) * 4.35, z = bh.z + Math.sin(a) * 4.35;
      addTelegraph(x, z, 1.45, delay + 0.3, 58, 'adds');
    }
    B.castT = delay + 0.5; B.castDur = delay;
    B.nextCast = delay + 2.5;
  } else {
    // 이중 링: 현재 위치 + 보스 반대 방향(도주 경로)
    const delay = 1.6;
    const px = p.x, pz = p.z;
    let vx = p.x - bh.x, vz = p.z - bh.z; const d = Math.hypot(vx, vz) || 1; vx /= d; vz /= d;
    let ox = px + vx * 2.6, oz = pz + vz * 2.6;
    const od = dist2d(ox, oz, A.x, A.z); if (od > A.r - 1.2) { const k = (A.r - 1.2) / od; ox = A.x + (ox - A.x) * k; oz = A.z + (oz - A.z) * k; }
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
function hurtPlayer(dmg) {
  const p = rt.player;
  if (p.deadT > 0) return;
  if (p.iframes > 0) return;
  state.hp = Math.max(0, state.hp - dmg);
  p.hurtT = 0.28;
  hud.damage(p.x, 2.1, p.z, '-' + dmg, 'hurt');
  if (state.settings.shake) world.shake(0.22);
  Sfx.hurt();
  if (state.hp <= 0) {
    p.deadT = 1.3;
    hud.toast('쓰러졌어요! 잠시 후 다시 일어서요', '');
    clearTelegraphs();
    rt.boss.nextCast = 2.4; rt.boss.castT = 0;
  }
}
function bossDefeated() {
  const B = rt.boss;
  if (B.state !== 'fight') return;
  B.state = 'dead'; B.deadT = 0; B.castT = 0; B.slamT = 0;
  clearTelegraphs();
  state.flags.bossDefeated = true;
  state.stats.bossTime = Math.round(B.elapsed);
  state.step = 'ride';
  state.gold += 80;
  hud.toast('+80 골드 · 승급 시험 통과', 'gold');
  Sfx.victory();
  world.setStationLit(3);
  world.spawnRingBurst(LAYOUT.bossHome.x, LAYOUT.bossHome.z, 5.5, 0xffd18b, 0.9);
  world.spawnFlash(LAYOUT.bossHome.x, 1.8, LAYOUT.bossHome.z, 0xffd18b, 9, 0.7);
  rt.victoryBannerT = 0.9;
  rt.autoWalk = null;
  gainXp(260);
  syncVitals(true);
  saveState();
}
function updateBoss(dt) {
  const B = rt.boss, p = rt.player;
  if (B.state === 'intro') {
    B.introT += dt;
    if (B.introT >= 1.3) { B.state = 'fight'; B.nextCast = 1.2; }
    return;
  }
  if (B.state !== 'fight') { if (B.deadT >= 0 && B.state === 'dead') B.deadT += dt; return; }
  B.elapsed += dt;
  B.hitT = Math.max(0, B.hitT - dt);
  B.slamT = Math.max(0, B.slamT - dt);
  B.castT = Math.max(0, B.castT - dt);
  // ghost hp
  if (B.ghostHp > B.hp) B.ghostHp = Math.max(B.hp, B.ghostHp - (B.hpMax * 0.35) * dt);
  // player respawn
  if (p.deadT > 0) {
    p.deadT -= dt;
    if (p.deadT <= 0) {
      placePlayer(2, -14.8, Math.PI);
      state.hp = Math.round(rt.hpMax * 0.72);
      p.iframes = 1.2;
      world.spawnRingBurst(p.x, p.z, 2, 0x6ff2ff, 0.5);
    }
    return;
  }
  // boss casts
  B.nextCast -= dt;
  if (B.nextCast <= 0 && B.castT <= 0) spawnBossCast();
  // 회복 구간: 위험 장판이 없고 최근 피격이 없으면 초당 최대 HP의 4% 회복
  const anyLive = B.telegraphs.some(tg => !tg.exploded);
  if (!anyLive && p.hurtT <= 0 && p.deadT <= 0 && state.hp < rt.hpMax) state.hp = Math.min(rt.hpMax, state.hp + rt.hpMax * 0.04 * dt);
  // resolve telegraph detonations
  for (let i = B.telegraphs.length - 1; i >= 0; i--) {
    const tg = B.telegraphs[i];
    if (tg.exploded && !tg.handled) {
      tg.handled = true;
      if (tg.kind === 'slam') { B.slamT = 0.35; Sfx.slam(); if (state.settings.shake) world.shake(0.4); }
      else Sfx.hit();
      const inside = dist2d(p.x, p.z, tg.x, tg.z) <= tg.r + 0.1;
      if (inside) {
        if (p.iframes > 0) {
          hud.damage(p.x, 2.2, p.z, '회피!', 'dodge'); state.stats.dodges++;
        } else hurtPlayer(tg.dmg);
      }
      tg.removeAt = rt.t + 0.5;
    }
    if (tg.removeAt && rt.t >= tg.removeAt) {
      world.removeTelegraph(tg); B.telegraphs.splice(i, 1);
    }
  }
  // auto attack
  p.attackT = Math.max(0, p.attackT - dt);
  p.attackCd = Math.max(0, p.attackCd - dt);
  const d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z);
  if (d <= 3.7 && p.attackCd <= 0 && p.deadT <= 0) {
    playerAttack();
  }
  if (B.hp <= 0) bossDefeated();
}
function playerAttack(mult = 1, force = false) {
  const p = rt.player, B = rt.boss;
  if (B.state !== 'fight') return;
  const c = playerCombat();
  p.attackT = 0.28;
  p.attackCd = 0.85;
  const roll = 0.9 + Math.random() * 0.2;
  const crit = Math.random() < 0.22;
  let dmg = c.dps * 0.85 * roll * mult * (crit ? 1.55 : 1);
  dmg = Math.max(1, Math.round(dmg));
  B.hp = Math.max(0, B.hp - dmg);
  B.hitT = 0.22;
  const ang = Math.atan2(LAYOUT.bossHome.x - p.x, LAYOUT.bossHome.z - p.z);
  world.spawnSlash(lerp(p.x, LAYOUT.bossHome.x, 0.35), lerp(p.z, LAYOUT.bossHome.z, 0.35), -ang, mult > 1 ? 1.5 : 1, crit ? 0xfff1cc : 0xffd18b);
  hud.damage(LAYOUT.bossHome.x + (Math.random() - 0.5) * 1.4, 2.3 + Math.random() * 0.7, LAYOUT.bossHome.z + 0.9, dmg, crit ? 'big' : 'deal');
  if (crit) Sfx.crit(); else Sfx.attack();
  if (state.settings.shake && crit) world.shake(0.08);
  if (B.hp <= 0) bossDefeated();
  if (B.state === 'dead') rt.victoryBannerT = 0.9;
}
function manualAttack() {
  if (rt.boss.state !== 'fight' || rt.player.deadT > 0) return;
  const p = rt.player, d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z);
  if (d <= 3.8) { if (p.attackCd <= 0.35) { playerAttack(1, true); } }
  else {
    // move toward boss
    const ang = Math.atan2(p.x - LAYOUT.bossHome.x, p.z - LAYOUT.bossHome.z);
    rt.moveTarget = { x: LAYOUT.bossHome.x + Math.sin(ang) * 2.7, z: LAYOUT.bossHome.z + Math.cos(ang) * 2.7 };
    rt.autoWalk = null;
  }
}
function useSkill() {
  const p = rt.player;
  if (rt.boss.state !== 'fight' || p.deadT > 0) return;
  if (p.skillCd > 0) { hud.toast(`놋쇠 강타 준비 중… ${p.skillCd.toFixed(1)}초`); return; }
  const d = dist2d(p.x, p.z, LAYOUT.bossHome.x, LAYOUT.bossHome.z);
  if (d > 4.3) { hud.toast('수호자 가까이에서 사용하세요'); return; }
  p.skillCd = 8;
  Sfx.slam();
  if (state.settings.shake) world.shake(0.3);
  playerAttack(2.6, true);
}
function tryDodge() {
  const p = rt.player;
  if (!state.entered || rt.dialogueOpen || rt.gearModalOpen || rt.showFinale) return;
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

// ── boat / finale ─────────────────────────────────────────────────────
function boardTrain() {
  if (state.step !== 'ride') return;
  state.step = 'done';
  state.flags.boarded = true;
  rt.player.hidden = true;
  rt.autoWalk = null; rt.moveTarget = null;
  Sfx.train();
  world.spawnRingBurst(LAYOUT.trainDoor.x, LAYOUT.trainDoor.z, 2.6, 0x6ff2ff, 0.7);
  rt.finaleT = 0; rt.showFinale = false;
  saveState();
}
function showFinaleNow() {
  rt.showFinale = true;
  const c = playerCombat();
  const items = [
    { label: '레벨 · 진화', value: `Lv.${state.level} · E${state.evo}` },
    { label: '승급 시험', value: state.stats.bossTime ? `${state.stats.bossTime}초 클리어` : '통과' },
    { label: '내구도 (EHP)', value: `${Math.round(c.ehp)}` },
    { label: '장비', value: `역무원 T1 +${state.gear.chest.h}` },
    { label: '골드', value: `${state.gold} G` },
    { label: '남긴 발판', value: '솔잎 님이 사용 ✓' },
  ];
  hud.showFinale(items);
  Sfx.victory();
}
function finaleFree() {
  hud.hideFinale();
  rt.showFinale = false;
  rt.finaleT = -1;
  rt.player.hidden = false;
  placePlayer(13.6, -2.6, Math.PI);
  rt.trainReturn = 1;
  state.player.x = rt.player.x; state.player.z = rt.player.z;
  saveState();
}
function finaleReset() {
  clearSave();
  const u = new URL(location.href);
  u.searchParams.delete('dev'); u.searchParams.delete('fresh'); u.searchParams.delete('skipintro');
  location.href = u.toString();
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
    a.href = url; a.download = `antcity_0won_${Date.now()}.png`;
    document.body.appendChild(a); a.click(); a.remove();
    hud.toast('사진을 저장했어요 📸', 'gold');
  } catch (e) { hud.toast('사진 저장에 실패했어요'); }
}

// ── drawers ───────────────────────────────────────────────────────────
function drawerAction(act, data) {
  Sfx.click();
  if (act === 'pin') {
    const map = { here: '📍 여기 위험!', done: '✅ 다 고쳤어요', again: '🔁 한 번 더' };
    hud.toast(map[data.pin] || '핀을 남겼어요', 'teal');
    hud.subtitle(`보리: ${map[data.pin] || ''}  (5초 유지)`, 3);
    return;
  }
  if (act === 'reopen-gear') {
    hud.closeDrawer();
    const scn = BAL.evaluateSmartGuide(state.gear, state.gold);
    if (state.flags.enhanced) {
      hud.toast('이미 강화를 마쳤어요 — 생존 803 · 기준 800 통과 · 4세트 유지', 'teal');
      rt.gearModalOpen = true; hud.showGearModal({ ...scn, canAfford: false, meets: true });
      return;
    }
    rt.gearModalOpen = true;
    hud.showGearModal(scn);
    return;
  }
  if (act === 'reset') { clearSave(); const u = new URL(location.href); u.searchParams.delete('dev'); u.searchParams.delete('fresh'); u.searchParams.delete('skipintro'); location.href = u.toString(); return; }
  if (act === 'feature') {
    hud.closeDrawer();
    const id = data.id;
    if (id === 'map') { hud.toast('오른쪽 위 미니맵을 확인하세요 🗺️'); return; }
    if (id === 'boss') {
      if (state.step === 'boss') { startAutoWalk('arena'); hud.toast('북문 광장으로 이동합니다 — 수호자가 기다려요', 'teal'); }
      else if (state.flags.bossDefeated) hud.toast('이미 승급 시험을 통과했어요 ✅', 'teal');
      else hud.toast('먼저 단추의 심부름 — 발판과 보급 상자 — 을 마쳐요');
      return;
    }
    if (id === 'attend') { hud.toast('출석 완료 · 오늘의 불빛 1개를 켰어요 📅', 'gold'); return; }
    if (id === 'settings') { hud.toast('⚙️ 설정은 ‘전체’ 아래 설정에서 바꿀 수 있어요'); return; }
    const f = id === 'field' ? '야외 사냥터: 던전 첫 보스 「빈 호가」 격파 후' :
      id === 'fishing' ? '낚시: 어비스(Lv.30)에서 열려요 — 다음 역' :
      id === 'drum' ? '북: 찜질방 복구 뒤 박자 시험' :
      id === 'bow' ? '108배: 별(Lv.80)에서 열려요' :
      id === 'climb' ? '등반: 사옥 관제탑(350) 완공 뒤' :
      id === 'dex' ? '도감: 첫 엔딩 뒤 전체 공개' :
      id === 'auto' ? '자동사냥: Lv.10에서 열려요' :
      '시장 예측: 영점 계산기 연동은 다음 단계';
    hud.toast(`🔒 ${f}`);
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
    if (hud.isGearModalOpen() || rt.showFinale || !state.entered) return;
    if (e.code === 'KeyE' && !isBlockedByOverlay()) { e.preventDefault(); doAction(); }
    if (e.code === 'Enter' && !state.entered) { e.preventDefault(); enterGame(!!savedGame); }
    return;
  }
  if (e.code === 'KeyQ') { if (!isBlockedByOverlay()) useSkill(); return; }
  if (e.code === 'KeyV') { if (!isBlockedByOverlay()) cycleCamera(); return; }
  if (e.code === 'Escape') {
    if (hud.isGearModalOpen()) { cancelGear(); return; }
    if (hud.isDrawerOpen()) { hud.closeDrawer(); return; }
    if (rt.camMode !== 'quarter') { setCamMode('quarter'); return; }
    if (hud.isDialogueOpen()) { hud.hideDialogue(); rt.dialogueOpen = false; return; }
    return;
  }
  if (e.code === 'KeyB') { if (rt.showFinale || !state.entered) return; hud.toggleDrawer('bag'); return; }
  if (e.code === 'KeyG') { if (rt.showFinale || !state.entered) return; hud.toggleDrawer('company'); return; }
  if (e.code === 'KeyC') { if (rt.showFinale || !state.entered) return; hud.toggleDrawer('talk'); return; }
  if (e.code === 'Tab') { if (rt.showFinale || !state.entered) return; e.preventDefault(); hud.toggleDrawer('all'); return; }
}, { passive: false });
window.addEventListener('keyup', (e) => { if (keyMap[e.code]) rt.keys[keyMap[e.code]] = false; });
window.addEventListener('blur', () => { rt.keys = {}; });

// joystick (mobile)
{
  const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
  let pid = null, cx = 0, cy = 0;
  const R = 44;
  const setKnob = (dx, dy) => { knob.style.transform = `translate(${dx}px, ${dy}px)`; };
  zone.addEventListener('pointerdown', (e) => {
    if (pid !== null) return;
    pid = e.pointerId;
    const r = base.getBoundingClientRect();
    cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    // if touch far from base, recentre base under touch
    if (Math.hypot(e.clientX - cx, e.clientY - cy) > r.width * 0.75) {
      base.style.left = (e.clientX - zone.getBoundingClientRect().left - r.width / 2) + 'px';
      base.style.bottom = (zone.getBoundingClientRect().bottom - e.clientY - r.height / 2) + 'px';
      const r2 = base.getBoundingClientRect(); cx = r2.left + r2.width / 2; cy = r2.top + r2.height / 2;
    }
    rt.joy.active = true;
    try { zone.setPointerCapture(e.pointerId); } catch (_) {}
    onJoyMove(e);
    e.preventDefault();
  });
  const onJoyMove = (e) => {
    if (e.pointerId !== pid) return;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const l = Math.hypot(dx, dy);
    if (l > R) { dx = dx / l * R; dy = dy / l * R; }
    setKnob(dx, dy);
    rt.joy.x = dx / R; rt.joy.y = dy / R;
    if (Math.hypot(rt.joy.x, rt.joy.y) < 0.12) { rt.joy.x = 0; rt.joy.y = 0; }
    rt.autoWalk = null; rt.moveTarget = null;
  };
  zone.addEventListener('pointermove', onJoyMove);
  const end = (e) => {
    if (e.pointerId !== pid) return;
    pid = null; rt.joy.active = false; rt.joy.x = 0; rt.joy.y = 0; setKnob(0, 0);
  };
  zone.addEventListener('pointerup', end);
  zone.addEventListener('pointercancel', end);
  $('joyZone').classList.toggle('hidden', !isMobile);
}

// canvas ground click (quarter mode) → click-to-move
world.onGroundClick = (x, z) => {
  if (!state.entered || isBlockedByOverlay()) return;
  if (rt.camMode !== 'quarter') return;
  const tx = clamp(x, LAYOUT.bounds.minX + 0.4, LAYOUT.bounds.maxX - 0.4);
  const tz = clamp(z, LAYOUT.bounds.minZ + 0.4, LAYOUT.bounds.maxZ - 0.4);
  const fighting = rt.boss.state === 'fight';
  const path = fighting ? [{ x: tx, z: tz }] : findPath(rt.player.x, rt.player.z, tx, tz);
  rt.autoWalk = { path: path.length ? path : [{ x: tx, z: tz }], idx: 0, targetKey: null };
  rt.moveTarget = { x: tx, z: tz };
};

function isBlockedByOverlay() {
  return !state.entered || hud.isDrawerOpen() || rt.gearModalOpen || rt.showFinale || rt.dialogueOpen || rt.boss.state === 'intro';
}

// ── input vector helper ───────────────────────────────────────────────
function inputVector() {
  let x = 0, z = 0;
  if (rt.keys.left) x -= 1; if (rt.keys.right) x += 1;
  if (rt.keys.up) z -= 1; if (rt.keys.down) z += 1;
  if (rt.joy.x || rt.joy.y) { x += rt.joy.x; z += rt.joy.y; }
  // camera-relative: quarter view camera looks toward (-x,-z), so screen-up ≈ world (-x,-z) direction.
  // Map screen axes: right = (+x, -z)/√2, up = (-x, -z)/√2  (for phi=45°)
  const l = Math.hypot(x, z);
  if (l > 1) { x /= l; z /= l; }
  if (!l) return { x: 0, z: 0 };
  // screen space (x=right, z=down) → world (카메라 φ=45°, 위쪽은 -x,-z)
  const rx = (x + z) * Math.SQRT1_2;
  const rz = (-x + z) * Math.SQRT1_2;
  return { x: rx, z: rz };
}

// ── collision ─────────────────────────────────────────────────────────
function collides(x, z) {
  const r = 0.34;
  const b = LAYOUT.bounds;
  if (x < b.minX || x > b.maxX || z < b.minZ || z > b.maxZ) return true;
  for (const c of COLLIDERS) {
    if (c.tag === 'boss' && rt.boss.state === 'dead') continue;
    if (c.tag === 'boss' && rt.boss.state === 'dormant' && state.flags.bossDefeated) continue;
    if (c.type === 'rect') {
      if (x > c.x - c.hw - r && x < c.x + c.hw + r && z > c.z - c.hd - r && z < c.z + c.hd + r) return true;
    } else if (c.type === 'circle') {
      if (Math.hypot(x - c.x, z - c.z) < c.r + r) return true;
    }
  }
  // broken gap wall until foothold
  if (!state.flags.foothold) {
    const g = LAYOUT.gapBlock;
    if (Math.abs(x - g.x) < g.hw + r && Math.abs(z - g.z) < g.hd + r) return true;
  }
  // crate
  if (!state.flags.crateOpen) {
    if (Math.abs(x - LAYOUT.crate.x) < 0.62 + r && Math.abs(z - LAYOUT.crate.z) < 0.52 + r) return true;
  }
  return false;
}

function updatePlayer(dt) {
  const p = rt.player;
  p.dodgeCd = Math.max(0, p.dodgeCd - dt);
  p.iframes = Math.max(0, p.iframes - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  if (p.deadT > 0) { p.moving = false; return; }
  const blocked = isBlockedByOverlay();
  let vx = 0, vz = 0, speed = 5.2;
  // dodge motion
  if (p.dodgeT > 0) {
    p.dodgeT -= dt;
    vx = p.dodgeX; vz = p.dodgeZ; speed = 12.5;
    p.afterT -= dt;
    if (p.afterT <= 0) { p.afterT = 0.045; world.spawnAfterimage(p.x, p.z, p.facing); }
  } else if (!blocked) {
    const inp = inputVector();
    if (inp.x || inp.z) {
      vx = inp.x; vz = inp.z; rt.autoWalk = null; rt.moveTarget = null;
    } else if (rt.autoWalk) {
      const w = rt.autoWalk;
      if (w.targetKey && checkCtxFor(w.targetKey)) { rt.autoWalk = null; rt.moveTarget = null; }
      else {
        let wp = w.path[w.idx];
        while (wp && Math.hypot(wp.x - p.x, wp.z - p.z) < 0.26) { w.idx++; wp = w.path[w.idx]; }
        if (!wp) { rt.autoWalk = null; rt.moveTarget = null; }
        else { const dx = wp.x - p.x, dz = wp.z - p.z, d = Math.hypot(dx, dz) || 1; vx = dx / d; vz = dz / d; }
      }
    } else if (rt.moveTarget) {
      const dx = rt.moveTarget.x - p.x, dz = rt.moveTarget.z - p.z, d = Math.hypot(dx, dz);
      if (d < 0.2) rt.moveTarget = null;
      else { vx = dx / d; vz = dz / d; }
    }
  }
  // clamp arena during fight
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
    // if stuck against gap before foothold, show hint
    if (!state.flags.foothold && Math.abs(tx - LAYOUT.gap.x) < 2.3 && Math.abs(tz - LAYOUT.gap.z) < 1.9) {
      if (!rt._gapHintAt || rt.t - rt._gapHintAt > 3) { rt._gapHintAt = rt.t; hud.toast('선로가 끊겨 건널 수 없어요 — 먼저 발판을 놓아야 해요'); }
      tx = p.x; tz = p.z;
    }
    p.x = tx; p.z = tz;
  } else {
    p.moving = false;
  }
  // slow out-of-combat regen
  if (!fighting && p.deadT <= 0 && state.hp < rt.hpMax) state.hp = Math.min(rt.hpMax, state.hp + rt.hpMax * 0.05 * dt);
  // companion follow
  const c = rt.companion;
  const bx = p.x - Math.sin(p.facing) * 1.35 + Math.cos(p.facing) * 0.55;
  const bz = p.z - Math.cos(p.facing) * 1.35 - Math.sin(p.facing) * 0.55;
  const k = Math.min(1, dt * 3.4);
  c.x += (bx - c.x) * k; c.z += (bz - c.z) * k;
  if (dist2d(c.x, c.z, p.x, p.z) > 12) { c.x = bx; c.z = bz; }
  // save position occasionally
  state.player.x = p.x; state.player.z = p.z; state.player.facing = p.facing;
}

function updateSolip(dt) {
  const S = rt.solip;
  if (!S.visible) return;
  if (S.phase === 'wait') {
    S.walking = false; S.t -= dt;
    if (S.t <= 0) { S.phase = 'walk'; S.t = 0; S.walking = true; S.facing = Math.atan2(LAYOUT.solipEnd.x - S.x, LAYOUT.solipEnd.z - S.z); }
  } else if (S.phase === 'walk') {
    S.t += dt;
    const k = clamp(S.t / 2.5, 0, 1);
    S.x = lerp(LAYOUT.solipStart.x, LAYOUT.solipEnd.x, k);
    S.z = lerp(LAYOUT.solipStart.z, LAYOUT.solipEnd.z, k);
    S.facing = Math.atan2(LAYOUT.solipEnd.x - LAYOUT.solipStart.x, LAYOUT.solipEnd.z - LAYOUT.solipStart.z);
    if (!S.noticed && k >= 0.42) {
      S.noticed = true;
      state.flags.coopNotice = true;
      hud.banner({ icon: '🤝', title: BAL.FOOTHOLD_NOTICE, sub: '두 이름이 함께 찍힌 표 · “덕분에 탔어요!”', kind: 'teal', duration: 3.4 });
      hud.toast('솔잎 님이 발판을 사용했어요 · 방명록에 두 이름이 찍혔어요', 'teal');
      world.spawnRingBurst(LAYOUT.gap.x, LAYOUT.gap.z, 2.2, 0x75ddba, 0.6);
      Sfx.coin();
      hud.refreshDrawer();
      saveState();
    }
    if (k >= 1) { S.phase = 'wave'; S.t = 2.4; S.walking = false; S.facing = 0.25; }
  } else if (S.phase === 'wave') {
    S.walking = false; S.waveT = S.t; S.t -= dt;
    S.facing = lerp(S.facing, Math.atan2(rt.player.x - S.x, rt.player.z - S.z), Math.min(1, dt * 3));
    if (S.t <= 0) { S.phase = 'idle'; S.waveT = 0; }
  } else {
    S.walking = false; S.waveT = 0;
    S.facing = lerp(S.facing, Math.atan2(rt.player.x - S.x, rt.player.z - S.z), Math.min(1, dt * 1.2));
  }
}

// ── per-frame snapshot for world ──────────────────────────────────────
function buildSnapshot() {
  const p = rt.player, B = rt.boss;
  const fighting = B.state === 'intro' || B.state === 'fight';
  let shot = 'explore';
  if (rt.camMode === 'quarter') {
    if (rt.dialogueOpen) shot = 'talk';
    else if (fighting) shot = 'boss';
    else if (rt.showFinale || (state.step === 'done' && rt.trainDepart > 0 && rt.trainDepart < 1)) shot = 'ride';
  }
  if (rt.camMode === 'quarter') world.setShot(shot);
  // marker
  let marker = { on: false };
  if (state.entered && !rt.dialogueOpen && !rt.showFinale && !fighting) {
    const q = BAL.QUESTS[state.step];
    if (q && TARGETS[q.target]) {
      const m = TARGETS[q.target].marker;
      if (!(state.step === 'done')) marker = { on: true, x: m[0], y: m[1], z: m[2] };
      else marker = { on: true, x: TARGETS.trainDoor.marker[0], y: 2.8, z: TARGETS.trainDoor.marker[2] };
    }
  }
  return {
    player: {
      x: p.x, z: p.z, facing: p.facing, moving: p.moving, dirX: p.dirX, dirZ: p.dirZ,
      attackT: p.attackT, dodgeT: p.dodgeT, hurtT: p.hurtT,
    },
    companion: rt.companion,
    solip: rt.solip.visible ? { visible: true, x: rt.solip.x, z: rt.solip.z, facing: rt.solip.facing, walking: rt.solip.walking, waveT: rt.solip.waveT } : { visible: false },
    boss: { state: B.state, introT: B.introT, castT: B.castT, castDur: B.castDur || 1, slamT: B.slamT, hitT: B.hitT, deadT: B.deadT },
    bossPos: fighting ? { x: LAYOUT.bossHome.x, y: 1.6, z: LAYOUT.bossHome.z } : null,
    talkPos: rt.dialogueOpen ? { x: LAYOUT.npc.x, z: LAYOUT.npc.z } : null,
    ridePos: { x: LAYOUT.train.cars[1], z: LAYOUT.train.z },
    marker,
    moveTarget: rt.moveTarget,
    foothold: state.flags.foothold,
    footholdT: state.flags.footholdT,
    crateOpen: state.flags.crateOpen,
    trainDepart: rt.trainDepart,
    step: state.step,
    combat: B.state === 'fight',
  };
}

// ── UI assembly ───────────────────────────────────────────────────────
const _ui = {
  level: 1, evo: 1, role: '야간 정비사', hp: 1, hpMax: 1, xpRatio: 0, gold: 0, setText: '', setOn: true,
  objTitle: '', objSub: '', objHidden: false,
  boss: { active: false, hpRatio: 1, ghostRatio: 1, elapsed: 0, sub: '', danger: null },
  action: { key: '', icon: '', label: '', sub: '', mode: 'goal', pulse: false, hidden: false },
  combat: false, cd: { dodge: 0, skill: 0 },
  cam: { mode: 'quarter', label: '쿼터뷰' },
  map: {}, tags: {}, dt: 0, dialogueOpen: false, leftHand: false,
};
function buildUi(dt) {
  const p = rt.player, B = rt.boss, st = state;
  const c = playerCombat();
  const fighting = B.state === 'intro' || B.state === 'fight';
  _ui.dt = dt;
  _ui.level = st.level; _ui.evo = st.evo; _ui.role = '야간 정비사';
  _ui.hp = st.hp ?? c.HP; _ui.hpMax = rt.hpMax || Math.round(c.HP);
  _ui.xpRatio = clamp(st.xp / (BAL.XP_NEXT[st.level] || 99999), 0, 1);
  _ui.gold = st.gold;
  const b = c.bonuses;
  _ui.setText = b.s4 ? `역무원 ${b.station}세트 · HP +5%` : `역무원 ${b.station}세트 (4세트에서 HP +5%)`;
  _ui.setOn = b.s4;
  // objective
  const q = BAL.QUESTS[st.step] || BAL.QUESTS.done;
  _ui.objTitle = q.title; _ui.objSub = `${q.sub}${st.step === 'done' ? '' : ''}`;
  _ui.objHidden = fighting || rt.dialogueOpen || rt.showFinale || rt.camMode === 'photo' || !st.entered;
  // boss bar
  if (fighting || B.state === 'dead') {
    _ui.boss.active = fighting || (B.state === 'dead' && B.deadT < 1.6);
    _ui.boss.hpRatio = B.hp / B.hpMax; _ui.boss.ghostRatio = B.ghostHp / B.hpMax;
    _ui.boss.elapsed = B.elapsed;
    _ui.boss.sub = B.state === 'intro' ? '봉인이 풀립니다…' : B.state === 'dead' ? '제동 장치가 멈췄다!' : '붉은 빗금이 생기면 회피!';
    let danger = null;
    if (B.state === 'fight') {
      let minRem = 99;
      for (const tg of B.telegraphs) if (!tg.exploded) minRem = Math.min(minRem, Math.max(0, tg.remaining));
      if (minRem < 90) danger = `위험 · ${minRem.toFixed(1)}초 · 안전한 곳으로!`;
    }
    _ui.boss.danger = danger;
  } else {
    _ui.boss.active = false; _ui.boss.danger = null;
  }
  // action button
  const ctx = fighting ? null : currentContext();
  if (ctx) {
    _ui.action.key = ctx.key + '|' + ctx.label;
    _ui.action.icon = ctx.icon; _ui.action.label = ctx.label; _ui.action.sub = ctx.sub;
    _ui.action.mode = ctx.mode; _ui.action.pulse = !!ctx.pulse;
  } else {
    _ui.action.key = 'none'; _ui.action.icon = '⏳'; _ui.action.label = '확인 중'; _ui.action.sub = ''; _ui.action.mode = 'goal'; _ui.action.pulse = false;
  }
  _ui.action.hidden = rt.dialogueOpen || rt.showFinale || !st.entered || fighting;
  _ui.combat = fighting && !rt.showFinale;
  _ui.cd.dodge = clamp(p.dodgeCd / 0.9, 0, 1);
  _ui.cd.skill = clamp(p.skillCd / 8, 0, 1);
  _ui.cam.mode = rt.camMode; _ui.cam.label = CAM_LABEL[rt.camMode];
  _ui.dialogueOpen = rt.dialogueOpen;
  _ui.leftHand = !!st.settings.leftHand;
  // map
  let objMap = null;
  if (!fighting && st.step !== 'done' && !rt.showFinale) {
    const t = BAL.QUESTS[st.step]?.target; if (t && TARGETS[t]) objMap = { x: TARGETS[t].map[0], z: TARGETS[t].map[1] };
  } else if (st.step === 'done') objMap = { x: TARGETS.trainDoor.map[0], z: TARGETS.trainDoor.map[1] };
  _ui.map = {
    player: { x: p.x, z: p.z, facing: p.facing },
    npc: LAYOUT.npc, companion: rt.companion,
    solip: { x: rt.solip.x, z: rt.solip.z, show: rt.solip.visible },
    crate: { x: LAYOUT.crate.x, z: LAYOUT.crate.z, show: !st.flags.crateOpen },
    boss: { x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, active: fighting },
    objective: objMap, gapBroken: !st.flags.foothold, bossActive: fighting,
  };
  // tags
  _ui.tags = {
    danchu: { show: st.entered && !fighting && !rt.dialogueOpen, x: LAYOUT.npc.x, y: 3.0, z: LAYOUT.npc.z, text: '단추', sub: '역무원', cls: 'npc' },
    solip: { show: rt.solip.visible && !rt.dialogueOpen, x: rt.solip.x, y: 2.45, z: rt.solip.z, text: '솔잎', sub: '기록원 · 발판 사용', cls: 'solip' },
    boss: { show: fighting, x: LAYOUT.bossHome.x, y: 4.35, z: LAYOUT.bossHome.z, text: '멈춘 광차의 수호자', sub: 'Lv.5 승급 시험', cls: 'boss' },
    crate: { show: st.entered && st.step === 'crate' && !st.flags.crateOpen, x: LAYOUT.crate.x, y: 1.85, z: LAYOUT.crate.z, text: '스튜디오 보급 상자', sub: 'T2 조끼', cls: 'crate' },
  };
  return _ui;
}

// ── main loop ─────────────────────────────────────────────────────────
let _lastTs = 0, _saveT = 0;
function frame(ts) {
  const now = ts / 1000;
  let dt = _lastTs ? clamp(now - _lastTs, 0, 0.1) : 0.016;
  _lastTs = now;
  rt.t += dt;

  if (state.entered) {
    updatePlayer(dt);
    updateBoss(dt);
    updateSolip(dt);
    if (state.flags.foothold) state.flags.footholdT = Math.min(2, state.flags.footholdT + dt);
    // boss auto trigger when walking into arena with quest step 'boss'
    const B = rt.boss;
    if (state.step === 'boss' && B.state === 'dormant' && !rt.dialogueOpen && !rt.gearModalOpen && rt.player.deadT <= 0) {
      if (dist2d(rt.player.x, rt.player.z, LAYOUT.arena.x, LAYOUT.arena.z) < 4.3) startBossIntro();
    }
    if (rt.victoryBannerT > 0) {
      rt.victoryBannerT -= dt;
      if (rt.victoryBannerT <= 0) { hud.banner({ icon: '🏅', title: '승급 시험 통과!', sub: 'Lv.5 · E5 — 0원역 불이 모두 켜지고 막차가 들어옵니다', kind: 'teal', duration: 3.0 }); rt.victoryBannerT = -1; }
    }
    // train departure & finale flow
    if (rt.trainDepart < 1 && (state.step === 'done' || state.flags.boarded)) rt.trainDepart = Math.min(1, rt.trainDepart + dt / 6.5);
    if (rt.trainReturn > 0) { rt.trainReturn -= dt; if (rt.trainDepart > 0) rt.trainDepart = Math.max(0, rt.trainDepart - dt / 3.5); }
    if (state.step === 'done' && !rt.showFinale && rt.finaleT >= 0) {
      rt.finaleT += dt;
      if (rt.finaleT > 1.9) showFinaleNow();
    }
    // periodic save
    _saveT += dt;
    if (_saveT > 6) { _saveT = 0; if (state.entered) saveState(); }
  }

  const snap = buildSnapshot();
  if (snap.player && rt.player.hidden) { snap.player.x = LAYOUT.trainDoor.x; snap.player.z = LAYOUT.trainDoor.z; }
  world.update(dt, rt.t, snap);
  if (state.entered) {
    const ui = buildUi(dt);
    hud.update(ui);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (!state.entered) { try { hud.update(buildUi(0)); } catch (_) {} }

// debug hook for verification
window.__ANT_CITY__ = {
  get state() { return state; },
  get rt() { return rt; },
  world, hud,
  openCrate, placeFoothold, startBossIntro, boardTrain, findPath,
};
