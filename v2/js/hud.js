// =====================================================================
// 개미시티 2.0 · 《0원역 막차》 — hud.js
// HUD 업데이트 · 미니맵 · 스마트 장비 모달 · 4개 드로어(가방/회사/대화/전체) ·
// 대화 자막 · 토스트/배너 · 데미지 숫자 · 이름표 · 인트로/피날레
// =====================================================================
import { LAYOUT } from './world.js?v=5';
import {
  SLOTS, SLOT_BY_ID, TIERS, tierBaseScore, pieceScore, enhanceCost, enhanceTotalCost,
  activeBonuses, totalStats, combatRating, SCENARIO, COMPANY_CHAT, FOOTHOLD_NOTICE, FOOTHOLD_RECEIPT,
  ROLE_INFO, ROLE_BY_ID, RANKS, COMPANY, hqStatus, STAT_KEYS, STAT_NAMES, round,
} from './balance.js?v=5';

const $ = (id) => document.getElementById(id);
const fmt = (n, d = 0) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => Math.max(0, Math.min(100, (a / b) * 100));

const FEATURES = [
  { id: 'map',    icon: '🗺️', name: '지도',     desc: '미니맵 · 순간이동', status: 'avail' },
  { id: 'field',  icon: '⚔️', name: '야외',     desc: '던전 첫 보스 후', lock: '던전 첫 보스 「빈 호가」 격파 후 열려요', goto: '북문 광산' },
  { id: 'boss',   icon: '👹', name: '보스',     desc: 'Lv.5 승급 시험', dynamic: 'boss' },
  { id: 'fishing', icon: '🎣', name: '낚시',    desc: '어비스 해금', lock: '어비스(Lv.30)에서 열려요', goto: '던전 다음 역' },
  { id: 'drum',   icon: '🥁', name: '북',       desc: '찜질방 · 박자 시험', lock: '찜질방 복구 뒤 열려요', goto: '찜질방' },
  { id: 'bow',    icon: '🙇', name: '108배',    desc: '별 해금', lock: '별(Lv.80)에서 열려요', goto: '0원역 → 별' },
  { id: 'climb',  icon: '🧗', name: '등반',     desc: '관제탑 · 사옥', lock: '사옥 350 관제탑 완공 뒤 열려요', goto: '회사 → 사옥' },
  { id: 'dex',    icon: '📚', name: '도감',     desc: '8개 역 · 동료', lock: '첫 엔딩 뒤 전체 공개', goto: '0원역' },
  { id: 'attend', icon: '📅', name: '출석',     desc: '매일 1회', avail: true },
  { id: 'auto',   icon: '🤖', name: '자동사냥', desc: 'Lv.10 해금', lock: 'Lv.10에서 열려요', goto: '던전' },
  { id: 'market', icon: '🔮', name: '시장 예측', desc: '영점 계산기', lock: '계산기 연동은 STEP 3', goto: '계산기 →' },
  { id: 'settings', icon: '⚙️', name: '설정',   desc: '접근성 · 소리', status: 'avail' },
];

export class Hud {
  constructor(app, world, api) {
    this.app = app;
    this.world = world;
    this.api = api; // handlers from main
    this.el = {};
    const ids = [
      'hud', 'labels', 'fxLayer', 'lvBadge', 'lvText', 'evoText', 'roleText', 'hpFill', 'hpText', 'xpFill', 'goldText', 'setChip',
      'objective', 'objTitle', 'objSub', 'bossBar', 'bossName', 'bossTimer', 'bossHpFill', 'bossHpGhost', 'bossSub', 'dangerPill',
      'minimap', 'btnCam', 'camLabel', 'freeHint', 'joyZone', 'joyBase', 'joyKnob', 'keyHints',
      'btnAction', 'actionIco', 'actionLabel', 'actionSub', 'combatCluster', 'btnAttack', 'btnSkill', 'btnDodge', 'skillCd', 'dodgeCd', 'btnDodgeFloat',
      'bottombar', 'dialogue', 'dlgWho', 'dlgRole', 'dlgText', 'dlgStep', 'dlgNext',
      'drawerBackdrop', 'drawer', 'drawerTitle', 'drawerSub', 'drawerBody', 'drawerClose',
      'gearModal', 'gmTarget', 'gmTitle', 'gmSub', 'gmTable', 'gmPreview', 'gmEnhTitle', 'gmCost', 'gmEhp', 'gmGold', 'gmKeep',
      'gmBarFill', 'gmMarkBefore', 'gmMarkAfter', 'gmNote', 'gmBtns', 'gmEnhance', 'gmCancel', 'gmSuccess', 'gmSucTitle', 'gmSucText', 'gmClose',
      'intro', 'btnEnter', 'btnContinue', 'introCtrl', 'finale', 'finGrid', 'finFree', 'finReset',
      'toasts', 'banner', 'bannerIco', 'bannerTitle', 'bannerSub', 'subtitleBar', 'photoBar', 'btnPhotoSave', 'btnPhotoExit', 'loading', 'loadText',
    ];
    for (const id of ids) this.el[id] = $(id);
    this.mmCtx = this.el.minimap.getContext('2d');
    this.talkTab = 'near';
    this.allQuery = '';
    this.dlg = null;
    this.drawerOpen = null;
    this._cache = {};
    this._mmTick = 0;
    this._bannerTimer = 0; this._subTimer = 0;
    this._tagEls = {};
    this._toastN = 0;
    this._bind();
  }

  _bind() {
    const a = this.api;
    // menus
    this.el.bottombar.querySelectorAll('.menubtn').forEach(btn => {
      btn.addEventListener('click', () => this.toggleDrawer(btn.dataset.menu));
    });
    this.el.drawerClose.addEventListener('click', () => this.closeDrawer());
    this.el.drawerBackdrop.addEventListener('click', () => this.closeDrawer());
    this.el.drawerBody.addEventListener('click', (e) => {
      const t = e.target.closest('[data-act]');
      if (!t) return;
      const act = t.dataset.act;
      if (act === 'talktab') { this.talkTab = t.dataset.tab; this.refreshDrawer(); return; }
      if (act === 'setting') { a.onToggleSetting(t.dataset.key); this.refreshDrawer(); return; }
      if (act === 'searchclear') { this.allQuery = ''; this.refreshDrawer(); return; }
      a.onDrawerAction(act, t.dataset);
    });
    this.el.drawerBody.addEventListener('input', (e) => {
      if (e.target && e.target.id === 'allSearch') { this.allQuery = e.target.value; this._renderFeatGrid(); }
    });
    // dialogue
    this.el.dlgNext.addEventListener('click', () => this.nextDialogue());
    this.el.dialogue.addEventListener('click', (e) => { if (e.target === this.el.dialogue) this.nextDialogue(); });
    // action & combat
    this.el.btnAction.addEventListener('click', () => a.onAction());
    this.el.btnAttack.addEventListener('click', () => a.onAttack());
    this.el.btnSkill.addEventListener('click', () => a.onSkill());
    this.el.btnDodge.addEventListener('click', () => a.onDodge());
    this.el.btnDodgeFloat.addEventListener('click', () => a.onDodge());
    // camera & photo
    this.el.btnCam.addEventListener('click', () => a.onCamCycle());
    this.el.btnPhotoSave.addEventListener('click', () => a.onPhotoSave());
    this.el.btnPhotoExit.addEventListener('click', () => a.onPhotoExit());
    // modal
    this.el.gmEnhance.addEventListener('click', () => a.onGearEnhance());
    this.el.gmCancel.addEventListener('click', () => a.onGearCancel());
    this.el.gmClose.addEventListener('click', () => a.onGearClose());
    // intro / finale
    this.el.btnEnter.addEventListener('click', () => a.onEnter(false));
    this.el.btnContinue.addEventListener('click', () => a.onEnter(true));
    this.el.finFree.addEventListener('click', () => a.onFinaleFree());
    this.el.finReset.addEventListener('click', () => a.onFinaleReset());
  }

  // ── one-time intro setup ──────────────────────────────────────────
  setIntro({ hasSave, mobile }) {
    this.el.introCtrl.innerHTML = mobile
      ? '<span>🕹 <b>왼쪽 스틱</b> 이동</span><span>✋ <b>오른쪽 버튼</b> 행동·회피</span><span>👆 바닥 탭 이동</span>'
      : '<span><kbd>WASD</kbd>/<kbd>방향키</kbd> 이동</span><span><kbd>클릭</kbd> 이동</span><span><kbd>Space</kbd> 회피</span><span><kbd>E</kbd> 상호작용</span><span><kbd>B</kbd> <kbd>G</kbd> <kbd>C</kbd> <kbd>Tab</kbd> 메뉴</span>';
    this.el.btnContinue.classList.toggle('hidden', !hasSave);
    this.el.btnEnter.textContent = hasSave ? '새로 시작하기' : '표를 들고 입장하기';
    this.el.intro.classList.remove('hidden');
  }
  hideIntro() { this.el.intro.classList.add('hidden'); }
  hideLoading() { this.el.loading.classList.add('hidden'); }

  // ── per-frame update ──────────────────────────────────────────────
  update(ui) {
    const E = this.el, c = this._cache;
    if (c.lv !== ui.level) { c.lv = ui.level; E.lvText.textContent = `Lv.${ui.level}`; E.lvBadge.textContent = ui.level; }
    if (c.evo !== ui.evo) {
      const prev = c.evo; c.evo = ui.evo; E.evoText.textContent = `E${ui.evo}`;
      if (prev !== undefined && ui.evo > prev) { E.evoText.classList.remove('flash'); void E.evoText.offsetWidth; E.evoText.classList.add('flash'); }
    }
    if (c.role !== ui.role) { c.role = ui.role; E.roleText.textContent = ui.role; }
    if (c.hp !== ui.hp || c.hpMax !== ui.hpMax) {
      c.hp = ui.hp; c.hpMax = ui.hpMax;
      const r = Math.max(0, Math.min(1, ui.hp / Math.max(1, ui.hpMax)));
      E.hpFill.style.width = (r * 100).toFixed(1) + '%';
      E.hpText.textContent = `${Math.round(ui.hp)} / ${Math.round(ui.hpMax)}`;
      E.hpFill.parentElement.classList.toggle('low', r < 0.32);
    }
    if (c.xp !== ui.xpRatio) { c.xp = ui.xpRatio; E.xpFill.style.width = (Math.max(0, Math.min(1, ui.xpRatio)) * 100).toFixed(1) + '%'; }
    if (c.gold !== ui.gold) { c.gold = ui.gold; E.goldText.textContent = `🪙 ${fmt(ui.gold)} G`; }
    if (c.set !== ui.setText) { c.set = ui.setText; E.setChip.textContent = ui.setText; E.setChip.classList.toggle('off', !ui.setOn); }

    // objective / boss
    if (c.obj !== ui.objTitle || c.objSub !== ui.objSub) {
      c.obj = ui.objTitle; c.objSub = ui.objSub;
      E.objTitle.textContent = ui.objTitle; E.objSub.textContent = ui.objSub;
    }
    if (c.objHidden !== ui.objHidden) { c.objHidden = ui.objHidden; E.objective.classList.toggle('hidden', ui.objHidden); }
    if (c.bossOn !== ui.boss.active) { c.bossOn = ui.boss.active; E.bossBar.classList.toggle('hidden', !ui.boss.active); }
    if (ui.boss.active) {
      const hpR = Math.max(0, Math.min(1, ui.boss.hpRatio));
      const ghostR = Math.max(hpR, Math.min(1, ui.boss.ghostRatio));
      E.bossHpFill.style.width = (hpR * 100).toFixed(1) + '%';
      E.bossHpGhost.style.width = (ghostR * 100).toFixed(1) + '%';
      const sec = Math.floor(ui.boss.elapsed);
      const tt = `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
      if (c.bossT !== tt) { c.bossT = tt; E.bossTimer.textContent = tt; }
      if (c.bossSub !== ui.boss.sub) { c.bossSub = ui.boss.sub; E.bossSub.textContent = ui.boss.sub; }
      const dng = ui.boss.danger;
      if (c.danger !== dng) {
        c.danger = dng;
        if (dng) { E.dangerPill.textContent = dng; E.dangerPill.classList.remove('hidden'); }
        else E.dangerPill.classList.add('hidden');
      }
    }

    // action button
    if (c.act !== ui.action.key) {
      c.act = ui.action.key;
      E.actionIco.textContent = ui.action.icon;
      E.actionLabel.textContent = ui.action.label;
      E.actionSub.textContent = ui.action.sub;
      E.btnAction.classList.toggle('pulse', !!ui.action.pulse && ui.action.mode === 'goal');
      E.btnAction.classList.toggle('ready', ui.action.mode === 'context');
    }
    const actHidden = !!ui.action.hidden || ui.combat || (ui.dialogueOpen === true);
    if (c.actHidden !== actHidden) { c.actHidden = actHidden; E.btnAction.classList.toggle('hidden', actHidden); }
    // dialogue chrome
    if (c.dlgOpen !== !!ui.dialogueOpen) { c.dlgOpen = !!ui.dialogueOpen; this.app.classList.toggle('in-dialogue', !!ui.dialogueOpen); }
    // combat
    if (c.combat !== ui.combat) {
      c.combat = ui.combat;
      this.app.classList.toggle('in-combat', ui.combat);
      E.combatCluster.classList.toggle('hidden', !ui.combat);
    }
    if (c.leftHand !== !!ui.leftHand) { c.leftHand = !!ui.leftHand; this.app.classList.toggle('lefthand', !!ui.leftHand); }
    if (ui.combat) {
      const dp = Math.round(ui.cd.dodge * 100), sp = Math.round(ui.cd.skill * 100);
      if (c.dp !== dp) { c.dp = dp; E.dodgeCd.style.setProperty('--p', dp + '%'); E.btnDodge.classList.toggle('cooling', dp > 0); }
      if (c.sp !== sp) { c.sp = sp; E.skillCd.style.setProperty('--p', sp + '%'); E.btnSkill.classList.toggle('cooling', sp > 0); }
    }

    // camera
    if (c.cam !== ui.cam.mode) {
      c.cam = ui.cam.mode;
      E.camLabel.textContent = ui.cam.label;
      E.btnCam.classList.toggle('active', ui.cam.mode !== 'quarter');
      E.freeHint.classList.toggle('hidden', ui.cam.mode === 'quarter');
      this.app.classList.toggle('photo-mode', ui.cam.mode === 'photo');
      E.photoBar.classList.toggle('hidden', ui.cam.mode !== 'photo');
    }

    // toast/banner timers
    if (this._bannerTimer > 0) {
      this._bannerTimer -= ui.dt;
      if (this._bannerTimer <= 0) { E.banner.classList.add('out'); setTimeout(() => { E.banner.classList.add('hidden'); E.banner.classList.remove('out'); }, 350); }
    }
    if (this._subTimer > 0) {
      this._subTimer -= ui.dt;
      if (this._subTimer <= 0) E.subtitleBar.classList.add('hidden');
    }

    // minimap (≈ 20fps)
    this._mmTick += ui.dt;
    if (this._mmTick > 0.05) { this._mmTick = 0; this.drawMinimap(ui.map); }
    // labels
    this._updateLabels(ui.tags);
  }

  // ── 3D name tags ─────────────────────────────────────────────────
  _tag(id, text, sub, cls) {
    let el = this._tagEls[id];
    if (!el) {
      el = document.createElement('div');
      el.className = 'nametag ' + (cls || '');
      el.innerHTML = `<span class="nt-name">${text}</span>${sub ? `<span class="nt-sub">${sub}</span>` : ''}`;
      this.el.labels.appendChild(el);
      this._tagEls[id] = el;
    }
    return el;
  }
  _updateLabels(tags) {
    if (!tags) return;
    for (const [id, t] of Object.entries(tags)) {
      const el = this._tag(id, t.text, t.sub, t.cls);
      if (!t.show) { if (el.style.display !== 'none') el.style.display = 'none'; continue; }
      const p = this.world.project(t.x, t.y, t.z);
      if (!p.visible) { el.style.display = 'none'; continue; }
      el.style.display = '';
      el.style.left = p.x.toFixed(1) + 'px';
      el.style.top = p.y.toFixed(1) + 'px';
      el.style.opacity = t.opacity ?? 1;
    }
  }

  // ── minimap ─────────────────────────────────────────────────────
  drawMinimap(m) {
    const ctx = this.mmCtx, cv = this.el.minimap, W = cv.width, H = cv.height;
    const minX = -19, maxX = 24.5, minZ = -32.5, maxZ = 10.5;
    const sc = Math.min(W / (maxX - minX), H / (maxZ - minZ));
    const ox = (W - (maxX - minX) * sc) / 2, oz = (H - (maxZ - minZ) * sc) / 2;
    const X = x => ox + (x - minX) * sc, Y = z => oz + (z - minZ) * sc;
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0b1830'); bg.addColorStop(1, '#070f1f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // plinth
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    ctx.fillStyle = 'rgba(42,58,90,.62)'; rr(X(-17.5), Y(-31), 40 * sc, 40 * sc, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,241,204,.22)'; ctx.lineWidth = 1.5; ctx.stroke();
    // paths
    ctx.strokeStyle = 'rgba(130,150,196,.5)'; ctx.lineCap = 'round';
    const line = (x1, z1, x2, z2, w) => { ctx.lineWidth = w * sc; ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2)); ctx.stroke(); };
    line(0.3, 0.2, -4.4, 0.9, 2.6); line(0.3, 0.2, 8.2, -2.8, 2.6); line(8.2, -2.7, 19.4, -2.7, 2.2); line(2, -4.4, 2, -11.1, 2.6); line(2, -13.6, 2, -14.4, 2.6);
    // plaza
    ctx.fillStyle = 'rgba(90,106,146,.6)'; ctx.beginPath(); ctx.arc(X(0.3), Y(0.2), LAYOUT.plaza.r * sc, 0, Math.PI * 2); ctx.fill();
    // sauna + booth
    ctx.fillStyle = '#6f5b45'; rr(X(-13.9), Y(-5.3), 8.4 * sc, 5.6 * sc, 3); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,139,.75)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#c98a44'; ctx.fillRect(X(-6.5), Y(0.1), 1.6 * sc, 1.4 * sc);
    // station building + platform + train
    ctx.fillStyle = '#4c6088'; rr(X(7.8), Y(-12), 9.4 * sc, 3.6 * sc, 2); ctx.fill();
    ctx.fillStyle = '#7da0d0'; ctx.fillRect(X(7.2), Y(-8.4), 10.6 * sc, 1.8 * sc);
    ctx.fillStyle = '#8fd0ff';
    LAYOUT.train.cars.forEach(cx => { rr(X(cx - 2.3), Y(LAYOUT.train.z - 1.05), 4.6 * sc, 2.1 * sc, 3); ctx.fill(); });
    // tracks
    ctx.strokeStyle = 'rgba(170,190,235,.7)'; ctx.lineWidth = Math.max(2, 0.35 * sc); ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(4.7), Y(-5.5)); ctx.lineTo(X(2), Y(-7.4)); ctx.lineTo(X(2), Y(-11.2)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(2), Y(-13.6)); ctx.lineTo(X(2), Y(-25.4)); ctx.stroke();
    ctx.setLineDash([]);
    // gap status
    if (m.gapBroken) {
      ctx.strokeStyle = '#ff6a4a'; ctx.lineWidth = Math.max(3, 0.5 * sc);
      ctx.beginPath(); ctx.moveTo(X(1.2), Y(-12.4)); ctx.lineTo(X(2.8), Y(-12.4)); ctx.stroke();
    } else {
      ctx.strokeStyle = '#75ddba'; ctx.lineWidth = Math.max(3.5, 0.6 * sc);
      ctx.beginPath(); ctx.moveTo(X(2), Y(-11.1)); ctx.lineTo(X(2), Y(-13.7)); ctx.stroke();
    }
    // arena
    ctx.beginPath(); ctx.arc(X(LAYOUT.arena.x), Y(LAYOUT.arena.z), LAYOUT.arena.r * sc, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(70,82,112,.45)'; ctx.fill();
    ctx.strokeStyle = m.bossActive ? '#ff5a3c' : 'rgba(255,209,139,.35)'; ctx.lineWidth = m.bossActive ? 3 : 1.5; ctx.stroke();
    // mine arch
    ctx.fillStyle = '#3b3145'; rr(X(-1.8), Y(-27.2), 7.6 * sc, 2.2 * sc, 2); ctx.fill();
    // tree
    ctx.fillStyle = '#2f8a70'; ctx.beginPath(); ctx.arc(X(LAYOUT.tree.x), Y(LAYOUT.tree.z), 1.1 * sc, 0, Math.PI * 2); ctx.fill();
    // labels
    ctx.fillStyle = 'rgba(255,241,204,.72)'; ctx.font = `800 ${Math.round(11 * (W / 320) * 1.5)}px 'Malgun Gothic', sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('찜질방', X(-9.7), Y(-5.8)); ctx.fillText('0원역', X(12.5), Y(-12.8)); ctx.fillText('광산', X(2), Y(-28.4)); ctx.fillText('북문', X(2), Y(-16.6));
    // npc & companion
    if (m.npc) { ctx.fillStyle = '#ffd18b'; ctx.beginPath(); ctx.arc(X(m.npc.x), Y(m.npc.z), 3.6, 0, Math.PI * 2); ctx.fill(); }
    if (m.solip && m.solip.show) { ctx.fillStyle = '#75ddba'; ctx.beginPath(); ctx.arc(X(m.solip.x), Y(m.solip.z), 3.4, 0, Math.PI * 2); ctx.fill(); }
    if (m.companion) { ctx.fillStyle = 'rgba(117,221,186,.85)'; ctx.beginPath(); ctx.arc(X(m.companion.x), Y(m.companion.z), 2.6, 0, Math.PI * 2); ctx.fill(); }
    if (m.crate && m.crate.show) { ctx.fillStyle = '#75ddba'; ctx.fillRect(X(m.crate.x) - 3, Y(m.crate.z) - 3, 6, 6); }
    // boss
    if (m.boss && m.boss.active) {
      const pu = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      ctx.fillStyle = `rgba(255,90,60,${0.55 + pu * 0.45})`; ctx.beginPath(); ctx.arc(X(m.boss.x), Y(m.boss.z), 4.5 + pu * 2.5, 0, Math.PI * 2); ctx.fill();
    }
    // objective marker (golden diamond, pulsing)
    if (m.objective) {
      const o = m.objective, t = performance.now() / 1000;
      const s = (5.2 + 1.6 * Math.sin(t * 4.2)) * (W / 320) * 1.3;
      const cx = X(o.x), cy = Y(o.z);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd18b'; ctx.shadowColor = '#ffd18b'; ctx.shadowBlur = 12;
      ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore();
    }
    // player arrow
    if (m.player) {
      const p = m.player, px = X(p.x), py = Y(p.z), a = p.facing ?? 0;
      const r = 7.5 * (W / 320) * 1.35;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-a);
      // facing angle: 0 → +z (down on map)
      ctx.fillStyle = '#8ff6ff'; ctx.shadowColor = '#6ff2ff'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(0, r); ctx.lineTo(r * 0.72, -r * 0.75); ctx.lineTo(0, -r * 0.3); ctx.lineTo(-r * 0.72, -r * 0.75); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(143,246,255,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(px, py, r * 1.75, 0, Math.PI * 2); ctx.stroke();
    }
  }

  // ── toasts / banner / subtitle / damage ─────────────────────────
  toast(text, kind = '') {
    const el = document.createElement('div');
    el.className = 'toast ' + kind;
    el.textContent = text;
    this.el.toasts.appendChild(el);
    const n = ++this._toastN;
    while (this.el.toasts.children.length > 4) this.el.toasts.removeChild(this.el.toasts.firstChild);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 2500 + (n % 3) * 200);
  }
  banner({ icon = '🚉', title = '', sub = '', kind = '', duration = 2.4 }) {
    const E = this.el;
    E.bannerIco.textContent = icon;
    E.bannerTitle.textContent = title;
    E.bannerSub.textContent = sub;
    E.banner.classList.remove('hidden', 'out', 'teal', 'red');
    if (kind) E.banner.classList.add(kind);
    void E.banner.offsetWidth;
    this._bannerTimer = duration;
  }
  hideBanner() { this._bannerTimer = 0; this.el.banner.classList.add('hidden'); }
  subtitle(text, dur = 2.2) {
    if (!text) { this.el.subtitleBar.classList.add('hidden'); this._subTimer = 0; return; }
    this.el.subtitleBar.textContent = text;
    this.el.subtitleBar.classList.remove('hidden');
    this._subTimer = dur;
  }
  damage(x, y, z, text, cls = 'deal') {
    const p = this.world.project(x, y, z);
    if (!p.visible) return;
    const el = document.createElement('div');
    el.className = 'dmg ' + cls;
    el.textContent = text;
    el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    this.el.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 950);
  }

  // ── dialogue ────────────────────────────────────────────────────
  showDialogue(lines, onDone) {
    this.dlg = { lines, i: 0, onDone };
    this.el.dialogue.classList.remove('hidden');
    this._renderDialogue();
  }
  _renderDialogue() {
    const d = this.dlg; if (!d) return;
    const ln = d.lines[d.i];
    this.el.dlgWho.textContent = ln.who;
    this.el.dlgRole.textContent = ln.role || '';
    this.el.dlgText.textContent = ln.text;
    this.el.dlgStep.textContent = `${d.i + 1} / ${d.lines.length}`;
    this.el.dlgNext.innerHTML = d.i >= d.lines.length - 1 ? '닫기 <kbd>Enter</kbd>' : '계속 <kbd>Enter</kbd>';
  }
  nextDialogue() {
    const d = this.dlg; if (!d) return;
    d.i++;
    if (d.i >= d.lines.length) { this.hideDialogue(); const cb = d.onDone; this.dlg = null; if (cb) cb(); }
    else this._renderDialogue();
  }
  hideDialogue() { this.el.dialogue.classList.add('hidden'); this.dlg = null; }
  isDialogueOpen() { return !!this.dlg; }

  // ── smart gear modal ────────────────────────────────────────────
  showGearModal(scn) {
    const E = this.el;
    E.gmTarget.textContent = scn.targetEhp;
    E.gmTitle.textContent = SCENARIO.title;
    E.gmSub.textContent = SCENARIO.sub;
    const row = (o, cls) => `
      <div class="grow ${cls}">
        <div class="gn"><b>${o.label}</b><span>${o.tag} · ${o.setText}${o.s4 ? ' · HP +5%' : ''}</span></div>
        <span class="gv">${fmt(o.dps, 2)}</span>
        <span class="gv">${fmt(o.ehp)}</span>
        <span class="gv">${fmt(o.sec, 2)}</span>
        <span class="badge">${o.verdict}</span>
      </div>`;
    E.gmTable.innerHTML = `
      <div class="grow head"><span>후보</span><span class="gv">DPS</span><span class="gv">EHP</span><span class="gv">예상 초</span><span style="text-align:center">판정</span></div>
      ${row(scn.current, 'cur')}${row(scn.swap, 'swap')}${row(scn.up, 'up')}`;
    E.gmEnhTitle.textContent = `+${scn.preview.toH} 강화 미리보기`;
    E.gmCost.textContent = `· ${scn.cost}G`;
    E.gmEhp.textContent = `${scn.ehpBefore} → ${scn.ehpAfter}`;
    E.gmGold.textContent = `${scn.goldBefore}G → ${scn.goldAfter}G`;
    E.gmKeep.textContent = scn.preview.breakText;
    const scale = 900;
    E.gmBarFill.style.width = pct(scn.ehpAfter, scale) + '%';
    E.gmMarkBefore.style.left = pct(scn.ehpBefore, scale) + '%';
    E.gmMarkBefore.dataset.v = scn.ehpBefore;
    E.gmMarkAfter.style.left = pct(scn.ehpAfter, scale) + '%';
    E.gmMarkAfter.dataset.v = scn.ehpAfter;
    let tg = E.gmPreview.querySelector('.gp-target');
    if (!tg) { tg = document.createElement('span'); tg.className = 'gp-target'; E.gmPreview.querySelector('.gp-bar').appendChild(tg); }
    tg.textContent = `기준 ${scn.targetEhp}`;
    tg.style.left = pct(scn.targetEhp, scale) + '%';
    E.gmNote.textContent = scn.meets ? '이미 생존 기준을 넘었어요' : '강화하면 생존 기준을 넘어요';
    E.gmEnhance.textContent = `${scn.cost}골드로 강화하기`;
    E.gmEnhance.disabled = !scn.canAfford;
    E.gmBtns.classList.remove('hidden');
    E.gmPreview.classList.remove('hidden');
    E.gmSuccess.classList.add('hidden');
    E.gearModal.classList.remove('hidden');
  }
  gearModalSuccess(scn) {
    const E = this.el;
    E.gmBtns.classList.add('hidden');
    E.gmSuccess.classList.remove('hidden');
    E.gmSucTitle.textContent = `역무원 조끼 +${scn.preview.toH} 강화 완료`;
    E.gmSucText.textContent = `예상 내구도 ${scn.ehpAfter} · 생존 기준 ${scn.targetEhp} 통과 · 4세트 유지 · 보유 ${scn.goldAfter}G`;
    E.gmEnhance.disabled = true;
  }
  hideGearModal() { this.el.gearModal.classList.add('hidden'); }
  isGearModalOpen() { return !this.el.gearModal.classList.contains('hidden'); }

  // ── finale ──────────────────────────────────────────────────────
  showFinale(items) {
    this.el.finGrid.innerHTML = items.map(it => `<div><small>${it.label}</small><b>${it.value}</b></div>`).join('');
    this.el.finale.classList.remove('hidden');
  }
  hideFinale() { this.el.finale.classList.add('hidden'); }

  // ── drawers ─────────────────────────────────────────────────────
  toggleDrawer(tab) { if (this.drawerOpen === tab) this.closeDrawer(); else this.openDrawer(tab); }
  openDrawer(tab) {
    this.drawerOpen = tab;
    const meta = {
      bag: ['가방', '12부위 · 16등급 · 강화는 부위 귀속'],
      company: ['회사', '24인 · 사옥 · 직무 · 발주처'],
      talk: ['대화', '근처 · 파티 · 회사 · 방명록'],
      all: ['전체', '모든 기능의 위치 · 설정'],
    }[tab];
    this.el.drawerTitle.textContent = meta[0];
    this.el.drawerSub.textContent = meta[1];
    this.el.drawer.classList.remove('hidden');
    this.el.drawerBackdrop.classList.remove('hidden');
    this.el.bottombar.querySelectorAll('.menubtn').forEach(b => b.classList.toggle('active', b.dataset.menu === tab));
    this.refreshDrawer();
  }
  closeDrawer() {
    this.drawerOpen = null;
    this.el.drawer.classList.add('hidden');
    this.el.drawerBackdrop.classList.add('hidden');
    this.el.bottombar.querySelectorAll('.menubtn').forEach(b => b.classList.remove('active'));
  }
  isDrawerOpen() { return !!this.drawerOpen; }
  refreshDrawer() {
    if (!this.drawerOpen) return;
    const st = this.api.getState();
    let html = '';
    if (this.drawerOpen === 'bag') html = this._tplBag(st);
    else if (this.drawerOpen === 'company') html = this._tplCompany(st);
    else if (this.drawerOpen === 'talk') html = this._tplTalk(st);
    else if (this.drawerOpen === 'all') html = this._tplAll(st);
    // preserve scroll
    const sc = this.el.drawerBody.scrollTop;
    this.el.drawerBody.innerHTML = html;
    this.el.drawerBody.scrollTop = sc;
  }
  _renderFeatGrid() {
    const g = document.getElementById('featGrid');
    if (g) g.innerHTML = this._featCards(this.api.getState());
  }
  _featCards(st) {
    const q = (this.allQuery || '').trim().toLowerCase();
    return FEATURES.filter(f => !q || f.name.toLowerCase().includes(q) || f.desc.toLowerCase().includes(q) || f.id.includes(q)).map(f => {
      let avail = f.status === 'avail' || f.avail;
      let small = avail ? f.desc : '🔒 ' + f.desc;
      if (f.id === 'boss') {
        avail = st.step === 'boss';
        small = st.flags.bossDefeated ? '격파 완료' : avail ? '도전 가능' : '🔒 Lv.5 승급 시험';
      }
      if (f.id === 'settings') { avail = true; small = f.desc; }
      return `<button class="feat ${avail ? 'avail' : 'locked'}" data-act="feature" data-id="${f.id}"><span class="fi">${f.icon}</span>${f.name}<small>${small}</small></button>`;
    }).join('');
  }

  _tplBag(st) {
    const b = activeBonuses(st.gear);
    const stats = totalStats(st.gear);
    const cr = combatRating(stats, st.level, st.evo, b.s4, b.s8);
    const chest = st.gear.chest;
    const slotsHtml = SLOTS.map(s => {
      const it = st.gear[s.id];
      const set = it.set === 'stationmaster';
      const plus3 = s.id === 'chest' && it.h >= 3;
      return `<div class="slot ${set ? 'set' : ''} ${plus3 ? 'plus3' : ''}">
        <span class="sico">${s.icon}</span>
        <div class="sinfo"><b>${it.name}</b><span>${s.name} · ${it.set === 'stationmaster' ? '역무원' : it.set === 'attacker' ? '공격' : '기본'} · 점수 ${fmt(pieceScore(it.tier, it.h), 2)}</span></div>
        <span class="tier">T${it.tier}<small>+${it.h}</small></span>
      </div>`;
    }).join('');
    const tierRows = TIERS.map(t => {
      const cls = t.t === chest.tier ? 'cur' : (t.t === 2 ? 'next' : '');
      return `<div class="tierrow ${cls}"><b>T${t.t}</b><span class="ts">${fmt(tierBaseScore(t.t), 2)}</span><span class="tw">${t.where}</span></div>`;
    }).join('');
    const hasT2Bag = st.bag.some(i => i.slot === 'chest' && i.tier === 2);
    const cost3 = enhanceTotalCost(chest.h, 3);
    return `
      <div class="sec">
        <h4>전투 요약 <em>Lv.${st.level} · E${st.evo} 기준</em></h4>
        <div class="statgrid">
          <div class="stat gold"><small>전투력</small><b>${fmt(cr.cp)}</b></div>
          <div class="stat"><small>DPS</small><b>${fmt(cr.dps, 2)}</b></div>
          <div class="stat teal"><small>EHP</small><b>${fmt(Math.round(cr.ehp))}</b></div>
          <div class="stat gold"><small>골드</small><b>${fmt(st.gold)}</b></div>
        </div>
      </div>
      <div class="sec">
        <h4>세트 효과 <em>역무원 ${b.station} / 12</em></h4>
        <div class="setrow">
          <span class="sbadge ${b.s4 ? 'on' : ''}">4세트 · HP +5%</span>
          <span class="sbadge ${b.s8 ? 'on' : ''}">8세트 · DPS +5%</span>
          <span class="sbadge ${b.s12 ? 'on' : ''}">12세트 · 안전판 이동</span>
        </div>
        ${hasT2Bag ? `<div class="notif"><b>가방에 새 장비:</b> 스튜디오 공격 T2 조끼 — 지금 입으면 역무원 4세트가 풀려요.<div class="btnrow"><button class="sbtn teal" data-act="reopen-gear">스마트 추천 다시 보기</button></div></div>` : ''}
      </div>
      <div class="sec">
        <h4>장착 12부위 <em>강화는 부위에 귀속</em></h4>
        <div class="slotgrid">${slotsHtml}</div>
        <div class="formula">상의 +${chest.h} → +3 강화 비용 <b style="color:var(--honey)">${cost3}G</b> · 다음 강화 ${enhanceCost(chest.h)}G · 실패·파괴 없음 · ${chest.h >= 3 ? '4세트 유지 · 생존 기준 800 통과' : '강화하면 생존 기준(800)을 넘어요'}</div>
      </div>
      <div class="sec">
        <h4>12부위 × 16등급 데이터 <em>+0 점수 · 첫 획득 경로</em></h4>
        <div class="tiertable">${tierRows}</div>
        <div class="formula">한 부위 점수 q = 10 × (1 + 0.09d + 0.002d²) × H(h), d = T − 1<br>H(h) = 1 + 0.05√min(h, 1,000) + 0.25u/(u+1,000) · 주옵션 60% + 보조옵션 20% × 2</div>
      </div>`;
  }

  _tplCompany(st) {
    const points = COMPANY.weeklyBuild + (st.flags.coopNotice ? 0 : 0);
    const hq = hqStatus(points);
    const floors = hq.stages.map(s => `
      <div class="hq-floor ${s.built ? 'built' : s.isNext ? 'next' : ''}">
        <span class="hf-ico">${s.icon}</span>
        <div class="hf-t"><b>${s.name} ${s.built ? '· 완공' : s.isNext ? '· 다음 층' : '· 잠김'}</b><span>${s.scene} → ${s.unlock}</span></div>
        <span class="hf-at">${s.at}</span>
      </div>`).join('');
    const markers = COMPANY.hqStages.map(s => `<b class="${points >= s.at && s.at > 0 ? 'on' : ''}" style="left:${pct(s.at, 500)}%"></b>`).join('');
    const membersHtml = RANKS.map(r => {
      const list = COMPANY.members.filter(m => m.rank === r.id);
      return `<div class="rankrow"><div class="rankhead"><b style="color:${r.color}">${r.name} ${r.count}</b> ${r.note}</div>
        <div class="chiprow">${list.map(m => {
          const role = ROLE_BY_ID[m.role];
          return `<span class="mchip ${m.me ? 'me' : ''}">${role.icon} ${m.name}${m.me ? ' · 나' : ''}</span>`;
        }).join('')}</div></div>`;
    }).join('');
    const rolesHtml = ROLE_INFO.map(r => `
      <div class="rolecard"><span class="ri">${r.icon}</span><div><b>${r.name}</b><span>혼자: <b>${r.solo}</b> · 4인 파티: <b>${r.party}</b> · 남길 수 있는 도움: <b>${r.help}</b></span></div></div>`).join('');
    const clientsHtml = COMPANY.clients.map(c => {
      const on = c.id === 'orbit' && true;
      const prog = c.id === 'orbit' ? `이번 주 선택 · ${st.flags.coopNotice ? 1 : 0}/${c.goal}${st.flags.coopNotice ? ' · 솔잎 ✓' : ''}` : '대기';
      return `<div class="clientcard ${on ? 'on' : ''}"><span class="ci2">${c.icon}</span><div class="cb"><b>${c.name}</b><span>${c.order} → ${c.exhibit} (${c.who})</span></div><span class="cst">${prog}</span></div>`;
    }).join('');
    return `
      <div class="co-head">
        <div class="co-emblem">${COMPANY.emblem}</div>
        <div><b>${COMPANY.name}</b><span>${COMPANY.motto}</span><span>${COMPANY.founded} · 사원 ${COMPANY.members.length}명</span></div>
      </div>
      <div class="sec">
        <h4>사옥 6단계 건설 <em>누적 공사치 ${points} / 500</em></h4>
        <div class="hqbar"><i style="width:${pct(points, 500)}%"></i>${markers}</div>
        <div class="hq-tower">${floors}</div>
        <div class="formula">${COMPANY.weeklyBuildFormula}<br>${COMPANY.weeklyBuildCase}${st.flags.coopNotice ? '<br><b style="color:var(--teal)">+ 오늘 인계 1건: 솔잎 님이 발판 사용 ✓</b>' : ''}</div>
      </div>
      <div class="sec">
        <h4>24인 조직 <em>대표 1 · 이사 2 · 팀장 4 · 사원 11 · 견습 6</em></h4>
        ${membersHtml}
      </div>
      <div class="sec">
        <h4>네 가지 직무 <em>직급과 무관하게 매 판 선택</em></h4>
        ${rolesHtml}
      </div>
      <div class="sec">
        <h4>다섯 AI 발주처 <em>한 주에 하나를 고른다</em></h4>
        ${clientsHtml}
      </div>
      <div class="sec">
        <h4>6주 시즌 <em>인원수·장비 영향 줄이기</em></h4>
        <div class="formula">${COMPANY.seasonFormula}<br>${COMPANY.seasonRule}</div>
      </div>`;
  }

  _tplTalk(st) {
    const tab = this.talkTab;
    const p = st.player;
    const d = (x, z) => Math.hypot(p.x - x, p.z - z).toFixed(1) + 'm';
    let body = '';
    if (tab === 'near') {
      body = `
        <div class="nearrow"><i class="nd gold"></i><div><b>단추</b> · 역무원 · 찜질방 매표소</div><span>${d(LAYOUT.npc.x, LAYOUT.npc.z)}</span></div>
        ${st.flags.foothold ? `<div class="nearrow"><i class="nd"></i><div><b>솔잎</b> · 기록원 · 북문 선로 발판</div><span>${d(LAYOUT.solipEnd.x, LAYOUT.solipEnd.z)}</span></div>` : ''}
        <div class="nearrow"><i class="nd"></i><div><b>보리</b> · 기록원 · 함께 걷는 중</div><span>동행</span></div>
        <p class="subtle">“여기 위험”, “다 고쳤어요”, “한 번 더” 핀은 5초간 유지돼요.</p>
        <div class="pinrow">
          <button data-act="pin" data-pin="here">📍 여기 위험</button>
          <button data-act="pin" data-pin="done">✅ 다 고쳤어요</button>
          <button data-act="pin" data-pin="again">🔁 한 번 더</button>
        </div>`;
    } else if (tab === 'party') {
      body = `
        <div class="notif"><b>1 / 4 · 북문 발판 의뢰</b><br>0원역 북문 선로에 발판이 필요해요. 정비사 1명 · 남은 자리 3</div>
        <div class="nearrow"><i class="nd gold"></i><div><b>나</b> · 정비사 · Lv.${st.level}</div><span>${st.flags.foothold ? '발판 완료' : '발판 담당'}</span></div>
        <div class="nearrow"><i class="nd"></i><div><b>보리</b> · 기록원 · 등불 동료</div><span>함께 이동</span></div>
        <div class="nearrow"><i class="nd"></i><div><b>솔잎</b> · 기록원 · 발판 사용 예약</div><span>${st.flags.coopNotice ? '건너감 ✓' : '대기'}</span></div>
        <p class="subtle">파티 모집은 임무와 남은 자리만 표시하고, 전투에서 나가면 원래 위치로 돌려보내요.</p>`;
    } else if (tab === 'company') {
      const msgs = COMPANY_CHAT.map(m => `<div class="msg"><b>${m.who}</b>${m.text}</div>`).join('');
      const mine = st.flags.foothold ? `<div class="msg me"><b>나</b>북문 선로에 발판 놓았어요! 누가 한번 써 보세요.</div>` : '<div class="msg me"><b>나</b>지금 북문 선로 보러 가요.</div>';
      const sol = st.flags.coopNotice ? `<div class="msg"><b>솔잎</b>발판 썼어요! 덕분에 탔어요 😊</div>` : '';
      body = msgs + mine + sol;
    } else {
      if (st.flags.coopNotice) {
        body = `
          <div class="notif"><b>알림</b> · ${FOOTHOLD_NOTICE}</div>
          <div class="ticket-receipt"><b>두 이름이 함께 찍힌 표</b><br>정비사 김민석 × 기록원 솔잎<br>0원역 북문 선로 · “덕분에 탔어요!”<br><span class="subtle">서로 다른 계정 한 명만 첫 사용자가 돼요 · 중복 클릭은 같은 영수증</span></div>
          <div class="formula">발판은 설치 후 24시간 동안 유지돼요. 만료되면 단추가 회수하고 “단추가 회수함”으로 표시해요.</div>`;
      } else {
        body = `<p class="subtle">아직 남긴 발판이 없어요. 끊긴 선로에 발판을 놓으면, 다른 개미가 처음 쓸 때 이 방명록에 두 이름이 함께 찍혀요.</p>`;
      }
    }
    const tabs = [['near', '근처'], ['party', '파티'], ['company', '회사'], ['book', '방명록']]
      .map(([id, name]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="talktab" data-tab="${id}">${name}</button>`).join('');
    return `<div class="tabs">${tabs}</div>${body}`;
  }

  _tplAll(st) {
    const tg = (key, label) => `<div class="setrowline"><span>${label}</span><button class="tgl ${st.settings[key] ? 'on' : ''}" data-act="setting" data-key="${key}"><i></i></button></div>`;
    return `
      <input id="allSearch" class="searchbox" type="text" placeholder="🔎 기능 찾기 — 지도, 보스, 낚시, 설정…" value="${(this.allQuery || '').replace(/"/g, '&quot;')}" autocomplete="off">
      <div class="sec">
        <h4>모든 기능 <em>잠긴 기능은 해금 조건과 바로 갈 곳을 표시</em></h4>
        <div class="featgrid" id="featGrid">${this._featCards(st)}</div>
      </div>
      <div class="sec">
        <h4>설정 <em>접근성은 첫 실행부터</em></h4>
        ${tg('shake', '화면 흔들림 켜기')}
        ${tg('flash', '번쩍임 효과 켜기')}
        ${tg('leftHand', '왼손 모드 (행동 버튼 좌우 반전)')}
        ${tg('subs', '자막 항상 표시')}
        ${tg('sound', '효과음')}
      </div>
      <div class="sec">
        <h4>여정</h4>
        <div class="btnrow">
          ${st.flags.crateOpen ? '<button class="sbtn teal" data-act="reopen-gear">🦺 스마트 장비 추천 다시 보기</button>' : ''}
          <button class="sbtn" data-act="reset">↺ 처음부터 다시 시작</button>
        </div>
      </div>`;
  }
}
