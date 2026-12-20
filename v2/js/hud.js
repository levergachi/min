// =====================================================================
// 개미시티 2.0 · 자유 오픈월드 — hud.js
// HUD 업데이트 · 존 표시 · 미니맵 · 스마트 장비 모달 ·
// 4개 드로어(가방/회사/대화/전체) · 주식·레버리지 트레이딩 모달 ·
// 대화 자막 · 토스트/배너 · 데미지 숫자 · 이름표
// =====================================================================
import { LAYOUT } from './world.js?v=9';
import {
  SLOTS, TIERS, tierBaseScore, pieceScore, enhanceCost, enhanceTotalCost,
  activeBonuses, totalStats, combatRating, SCENARIO, COMPANY_CHAT,
  ROLE_INFO, ROLE_BY_ID, RANKS, COMPANY, hqStatus, round,
} from './balance.js?v=9';

const $ = (id) => document.getElementById(id);
const fmt = (n, d = 0) => Number(n).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => Math.max(0, Math.min(100, (a / b) * 100));
const roundRect = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

const FEATURES = [
  { id: 'exchange', icon: '📈', name: '주식 거래소', desc: '실시간 시세 · 레버리지', status: 'avail' },
  { id: 'field',    icon: '⚔️', name: '자유 사냥터', desc: '공매도 슬라임 · 변동성 봇', status: 'avail' },
  { id: 'boss',     icon: '👹', name: '보스 아레나', desc: '경기순환 타이탄', dynamic: 'boss' },
  { id: 'plaza',    icon: '⛲', name: '중앙 소셜 광장', desc: '분수 · 광장 개미들 · 수다', status: 'avail' },
  { id: 'hq',       icon: '🏢', name: '레버가치 HQ', desc: '24인 사옥 · 회사', status: 'avail' },
  { id: 'gear',     icon: '🦺', name: '스마트 장비', desc: '세트 보호 추천 · 강화', status: 'avail' },
  { id: 'map',      icon: '🗺️', name: '지도', desc: '미니맵 · 구역 안내', status: 'avail' },
  { id: 'attend',   icon: '📅', name: '출석', desc: '하루 1회 +30G', avail: true },
  { id: 'settings', icon: '⚙️', name: '설정', desc: '접근성 · 소리', status: 'avail' },
];

export class Hud {
  constructor(app, world, api) {
    this.app = app;
    this.world = world;
    this.api = api;
    this.el = {};
    const ids = [
      'hud', 'labels', 'fxLayer', 'lvBadge', 'lvText', 'evoText', 'roleText', 'hpFill', 'hpText', 'xpFill', 'goldText', 'setChip',
      'zoneBar', 'zoneName', 'zoneSub', 'zoneTick', 'bossBar', 'bossName', 'bossTimer', 'bossHpFill', 'bossHpGhost', 'bossSub', 'dangerPill',
      'minimap', 'btnCam', 'camLabel', 'freeHint', 'joyZone', 'joyBase', 'joyKnob', 'keyHints', 'quickChat',
      'btnAction', 'actionIco', 'actionLabel', 'actionSub', 'combatCluster', 'btnAttack', 'btnSkill', 'btnDodge', 'skillCd', 'dodgeCd', 'btnDodgeFloat',
      'bottombar', 'dialogue', 'dlgWho', 'dlgRole', 'dlgText', 'dlgStep', 'dlgNext',
      'drawerBackdrop', 'drawer', 'drawerTitle', 'drawerSub', 'drawerBody', 'drawerClose',
      'gearModal', 'gmTarget', 'gmTitle', 'gmSub', 'gmTable', 'gmPreview', 'gmEnhTitle', 'gmCost', 'gmEhp', 'gmGold', 'gmKeep',
      'gmBarFill', 'gmMarkBefore', 'gmMarkAfter', 'gmNote', 'gmBtns', 'gmEnhance', 'gmCancel', 'gmSuccess', 'gmSucTitle', 'gmSucText', 'gmClose',
      'tradeModal', 'trClose', 'trGold', 'trTickers', 'trChart', 'trSym', 'trPrice', 'trChg', 'trLevHint', 'trLevRow', 'trSideRow', 'trBetRow',
      'trSummary', 'trOpen', 'trPosCount', 'trPositions',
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
    this._tradeDirty = '';
    this._tradeChartT = 0;
    this._bannerTimer = 0; this._subTimer = 0;
    this._tagEls = {};
    this._toastN = 0;
    this._bind();
    this._bindTrade();
  }

  _bind() {
    const a = this.api;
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
    this.el.dlgNext.addEventListener('click', () => this.nextDialogue());
    this.el.dialogue.addEventListener('click', (e) => { if (e.target === this.el.dialogue) this.nextDialogue(); });
    this.el.btnAction.addEventListener('click', () => a.onAction());
    this.el.btnAttack.addEventListener('click', () => a.onAttack());
    this.el.btnSkill.addEventListener('click', () => a.onSkill());
    this.el.btnDodge.addEventListener('click', () => a.onDodge());
    this.el.btnDodgeFloat.addEventListener('click', () => a.onDodge());
    this.el.btnCam.addEventListener('click', () => a.onCamCycle());
    this.el.btnPhotoSave.addEventListener('click', () => a.onPhotoSave());
    this.el.btnPhotoExit.addEventListener('click', () => a.onPhotoExit());
    this.el.gmEnhance.addEventListener('click', () => a.onGearEnhance());
    this.el.gmCancel.addEventListener('click', () => a.onGearCancel());
    this.el.gmClose.addEventListener('click', () => a.onGearClose());
  }

  _bindTrade() {
    const a = this.api, E = this.el;
    E.trClose.addEventListener('click', () => a.onTradeModalClose());
    // 배경 클릭 닫기: 누르기와 떼기가 모두 배경 위일 때만 (리렌더 중 실수로 닫히지 않게)
    E.tradeModal.addEventListener('pointerdown', (e) => { E.tradeModal._downOnSelf = e.target === E.tradeModal; });
    E.tradeModal.addEventListener('click', (e) => { if (e.target === E.tradeModal && E.tradeModal._downOnSelf) a.onTradeModalClose(); });
    E.trTickers.addEventListener('click', (e) => {
      const t = e.target.closest('[data-sym]'); if (t) a.onTradeSelect(t.dataset.sym);
    });
    E.trLevRow.addEventListener('click', (e) => {
      const t = e.target.closest('[data-lev]'); if (t) a.onTradeLev(+t.dataset.lev);
    });
    E.trSideRow.addEventListener('click', (e) => {
      const t = e.target.closest('[data-side]'); if (t) a.onTradeSide(t.dataset.side);
    });
    E.trBetRow.addEventListener('click', (e) => {
      const t = e.target.closest('[data-bet]'); if (t) a.onTradeBet(+t.dataset.bet);
    });
    E.trOpen.addEventListener('click', () => a.onTradeOpen());
    E.trPositions.addEventListener('click', (e) => {
      const t = e.target.closest('[data-closepos]'); if (t) a.onPositionClose(+t.dataset.closepos);
    });
  }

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

    // zone bar
    const z = ui.zone;
    if (c.zoneName !== z.name) { c.zoneName = z.name; E.zoneName.textContent = z.name; }
    if (c.zoneSub !== z.sub) { c.zoneSub = z.sub; E.zoneSub.textContent = z.sub; }
    if (c.zoneTick !== z.tick) { c.zoneTick = z.tick; E.zoneTick.textContent = z.tick; }
    const zHidden = ui.zone.hidden;
    if (c.zHidden !== zHidden) { c.zHidden = zHidden; E.zoneBar.classList.toggle('hidden', zHidden); }

    // boss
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

    // context action (compact pill; hidden when none / in combat)
    const actHidden = !!ui.action.hidden || ui.combat || ui.dialogueOpen;
    if (c.act !== ui.action.key) {
      c.act = ui.action.key;
      E.actionIco.textContent = ui.action.icon;
      E.actionLabel.textContent = ui.action.label;
      E.actionSub.textContent = ui.action.sub || '';
    }
    if (c.actHidden !== actHidden) { c.actHidden = actHidden; E.btnAction.classList.toggle('hidden', actHidden); }
    if (c.dlgOpen !== !!ui.dialogueOpen) { c.dlgOpen = !!ui.dialogueOpen; this.app.classList.toggle('in-dialogue', !!ui.dialogueOpen); }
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

    // timers
    if (this._bannerTimer > 0) {
      this._bannerTimer -= ui.dt;
      if (this._bannerTimer <= 0) { E.banner.classList.add('out'); setTimeout(() => { E.banner.classList.add('hidden'); E.banner.classList.remove('out'); }, 350); }
    }
    if (this._subTimer > 0) {
      this._subTimer -= ui.dt;
      if (this._subTimer <= 0) E.subtitleBar.classList.add('hidden');
    }

    this._mmTick += ui.dt;
    if (this._mmTick > 0.05) { this._mmTick = 0; this.drawMinimap(ui.map); }
    this._updateLabels(ui.tags);

    // trade modal
    if (ui.trade) this.renderTrade(ui.trade, ui.dt);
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
    bg.addColorStop(0, '#a8e0b4'); bg.addColorStop(1, '#8fd39a');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
    // plinth edge
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; rr(X(-17.5), Y(-31), 40 * sc, 40 * sc, 10); ctx.stroke();
    // paths
    ctx.strokeStyle = 'rgba(250,240,214,.95)'; ctx.lineCap = 'round';
    const line = (x1, z1, x2, z2, w) => { ctx.lineWidth = w * sc; ctx.beginPath(); ctx.moveTo(X(x1), Y(z1)); ctx.lineTo(X(x2), Y(z2)); ctx.stroke(); };
    line(4.9, -1.0, 8.5, -3.9, 2.6); line(8.5, -3.9, 12.2, -5.4, 2.4); line(12.2, -5.4, 12.5, -7.8, 2.4);
    line(0.9, -4.3, 1.6, -9.0, 2.6); line(1.6, -9.0, 2.0, -15.2, 2.4);
    line(-3.4, -2.6, -6.2, -6.8, 2.4); line(-6.2, -6.8, -10.4, -10.2, 2.4); line(-10.4, -10.2, -10.6, -11.2, 2.2);
    line(-3.9, 0.4, -7.4, -0.4, 2.2);
    // plaza
    ctx.fillStyle = '#f3e6c4'; ctx.beginPath(); ctx.arc(X(LAYOUT.plaza.x), Y(LAYOUT.plaza.z), LAYOUT.plaza.r * sc, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(180,160,120,.85)'; ctx.lineWidth = 1.6; ctx.stroke();
    // fountain
    ctx.fillStyle = '#5fd0ea'; ctx.beginPath(); ctx.arc(X(LAYOUT.fountain.x), Y(LAYOUT.fountain.z), 1.4 * sc, 0, Math.PI * 2); ctx.fill();
    // park
    ctx.fillStyle = '#5fb85a'; ctx.beginPath(); ctx.arc(X(-10.4), Y(-1.8), 3.0 * sc, 0, Math.PI * 2); ctx.fill();
    // exchange building
    ctx.fillStyle = '#2fa7a0'; rr(X(7.8), Y(-12), 9.4 * sc, 3.6 * sc, 3); ctx.fill();
    ctx.fillStyle = '#e8f6ff'; ctx.fillRect(X(9.4), Y(-10.8), 6.2 * sc, 0.9 * sc);
    // HQ
    ctx.fillStyle = '#4a6fc4'; rr(X(LAYOUT.hq.x - 3.5), Y(LAYOUT.hq.z - 2.7), 7.0 * sc, 5.4 * sc, 3); ctx.fill();
    // arena
    ctx.beginPath(); ctx.arc(X(LAYOUT.arena.x), Y(LAYOUT.arena.z), LAYOUT.arena.r * sc, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(240,208,140,.9)'; ctx.fill();
    ctx.strokeStyle = m.bossActive ? '#ff4433' : 'rgba(200,140,70,.9)'; ctx.lineWidth = m.bossActive ? 3 : 1.6; ctx.stroke();
    // tree
    ctx.fillStyle = '#ff9ec0'; ctx.beginPath(); ctx.arc(X(LAYOUT.tree.x), Y(LAYOUT.tree.z), 1.1 * sc, 0, Math.PI * 2); ctx.fill();
    // kiosks
    if (m.kiosks) m.kiosks.forEach(k => { ctx.fillStyle = '#e0603f'; ctx.beginPath(); ctx.arc(X(k.x), Y(k.z), 2.6, 0, Math.PI * 2); ctx.fill(); });
    // labels
    ctx.fillStyle = 'rgba(50,40,20,.85)'; ctx.font = `800 ${Math.round(10 * (W / 320) * 1.5)}px 'Malgun Gothic', sans-serif`; ctx.textAlign = 'center';
    ctx.fillText('증권거래소', X(12.5), Y(-12.9)); ctx.fillText('사냥터', X(2), Y(-10.4)); ctx.fillText('아레나', X(2), Y(-28.4)); ctx.fillText('소셜 광장', X(0.5), Y(6.0)); ctx.fillText('HQ', X(-10.6), Y(-17.9)); ctx.fillText('공원', X(-10.4), Y(-4.4));
    // mobs
    if (m.mobs) m.mobs.forEach(o => {
      if (o.dead) return;
      ctx.fillStyle = o.type === 'bear' ? '#8a5a32' : o.type === 'bot' ? '#4f7fe0' : '#3fa84a';
      ctx.beginPath(); ctx.arc(X(o.x), Y(o.z), 2.6, 0, Math.PI * 2); ctx.fill();
    });
    // npc & companion
    if (m.npc) { ctx.fillStyle = '#e0a020'; ctx.beginPath(); ctx.arc(X(m.npc.x), Y(m.npc.z), 3.4, 0, Math.PI * 2); ctx.fill(); }
    if (m.companion) { ctx.fillStyle = 'rgba(43,181,160,.9)'; ctx.beginPath(); ctx.arc(X(m.companion.x), Y(m.companion.z), 2.6, 0, Math.PI * 2); ctx.fill(); }
    // boss
    if (m.boss) {
      const pu = 0.5 + 0.5 * Math.sin(performance.now() / 160);
      ctx.fillStyle = m.boss.active ? `rgba(255,70,50,${0.6 + pu * 0.4})` : 'rgba(190,90,40,.85)';
      ctx.beginPath(); ctx.arc(X(m.boss.x), Y(m.boss.z), m.boss.active ? 4.5 + pu * 2.5 : 4, 0, Math.PI * 2); ctx.fill();
    }
    // waypoint marker
    if (m.objective) {
      const o = m.objective, t = performance.now() / 1000;
      const s = (4.6 + 1.4 * Math.sin(t * 4.2)) * (W / 320) * 1.25;
      const cx = X(o.x), cy = Y(o.z);
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10;
      ctx.fillRect(-s, -s, s * 2, s * 2); ctx.restore();
    }
    // player arrow
    if (m.player) {
      const p = m.player, px = X(p.x), py = Y(p.z), a = p.facing ?? 0;
      const r = 7 * (W / 320) * 1.35;
      ctx.save(); ctx.translate(px, py); ctx.rotate(-a);
      ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#1f7fa8'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, r); ctx.lineTo(r * 0.72, -r * 0.75); ctx.lineTo(0, -r * 0.3); ctx.lineTo(-r * 0.72, -r * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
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

  // ── trade modal (live stocks + leverage) ───────────────────────
  isTradeOpen() { return !this.el.tradeModal.classList.contains('hidden'); }
  hideTradeModal() { this.el.tradeModal.classList.add('hidden'); this._tradeDirty = ''; }

  renderTrade(v, dt = 0.016) {
    const E = this.el;
    if (!this.isTradeOpen()) E.tradeModal.classList.remove('hidden');
    if (this._trGold !== v.gold) { this._trGold = v.gold; E.trGold.textContent = fmt(v.gold); }
    // tickers (node-stable: 가격 틱마다 버튼이 새로 그려지지 않게 텍스트만 갱신)
    const tickSig = v.syms.map(s => s.sym).join(',');
    if (this._trTickSig !== tickSig) {
      this._trTickSig = tickSig;
      E.trTickers.innerHTML = v.syms.map(s => `<button class="tr-tick" data-sym="${s.sym}"><b><i style="background:${s.color}"></i>${s.sym}</b><span class="tp"></span><span class="tc"></span></button>`).join('');
      this._trTickEls = {};
      E.trTickers.querySelectorAll('.tr-tick').forEach(el => { this._trTickEls[el.dataset.sym] = { el, tp: el.querySelector('.tp'), tc: el.querySelector('.tc') }; });
    }
    for (const s of v.syms) {
      const t = this._trTickEls && this._trTickEls[s.sym]; if (!t) continue;
      const up = s.chg >= 0;
      t.el.classList.toggle('on', s.sym === v.sel);
      const ptxt = s.price.toFixed(2), ctxt = `${up ? '▲' : '▼'} ${up ? '+' : ''}${(s.chg * 100).toFixed(1)}%`;
      if (t.tp.textContent !== ptxt) t.tp.textContent = ptxt;
      if (t.tc.textContent !== ctxt) { t.tc.textContent = ctxt; t.tc.className = 'tc ' + (up ? 'up' : 'down'); }
    }
    const sel = v.syms.find(s => s.sym === v.sel) || v.syms[0];
    if (this._trQuoteKey !== `${sel.sym}${sel.price.toFixed(2)}${sel.chg.toFixed(4)}`) {
      this._trQuoteKey = `${sel.sym}${sel.price.toFixed(2)}${sel.chg.toFixed(4)}`;
      E.trSym.textContent = `${sel.sym} · ${sel.name}`;
      E.trPrice.textContent = sel.price.toFixed(2);
      const up = sel.chg >= 0;
      E.trChg.textContent = `${up ? '▲' : '▼'} ${up ? '+' : ''}${(sel.chg * 100).toFixed(2)}%`;
      E.trChg.className = up ? 'up' : 'down';
    }
    // options
    E.trLevRow.querySelectorAll('[data-lev]').forEach(b => b.classList.toggle('on', +b.dataset.lev === v.lev));
    E.trSideRow.querySelectorAll('[data-side]').forEach(b => b.classList.toggle('on', b.dataset.side === v.side));
    E.trLevHint.textContent = v.lev === 1 ? '1x · 현물처럼' : `${v.lev}x · 변동 ${v.lev}배`;
    if (this._trBetKey !== JSON.stringify(v.bets) + v.bet) {
      this._trBetKey = JSON.stringify(v.bets) + v.bet;
      E.trBetRow.innerHTML = v.bets.map(b => `<button class="tr-bet ${b === v.bet ? 'on' : ''}" data-bet="${b}" ${b > v.gold ? 'disabled' : ''}>${b}G</button>`).join('');
    }
    if (this._trSumKey !== `${v.bet}|${v.lev}|${v.side}|${sel.sym}|${sel.price.toFixed(2)}|${v.gold}`) {
      this._trSumKey = `${v.bet}|${v.lev}|${v.side}|${sel.sym}|${sel.price.toFixed(2)}|${v.gold}`;
      const notional = v.bet * v.lev;
      const qty = notional / sel.price;
      E.trSummary.innerHTML = `
        <div><small>증거금 (내 골드)</small><b>${fmt(v.bet)} G</b></div>
        <div><small>포지션 규모 (${v.lev}x ${v.side === 'long' ? '롱' : '숏'})</small><b>${fmt(notional)} G</b></div>
        <div><small>체결가</small><b>${sel.price.toFixed(2)}</b></div>
        <div><small>수량</small><b>${qty.toFixed(2)}주</b></div>`;
      E.trOpen.disabled = !(v.canOpen);
      E.trOpen.textContent = v.canOpen ? `${v.bet}G로 ${v.lev}x ${v.side === 'long' ? '롱' : '숏'} 열기` : (v.bet > v.gold ? '골드가 부족해요' : '포지션을 정하세요');
    }
    // positions (node-stable — 청산 버튼이 틱마다 교체되지 않도록 값만 갱신)
    const posSig = v.positions.map(p => `${p.id}:${p.sym}:${p.side}:${p.lev}:${p.margin}:${p.entry}`).join('|');
    if (this._trPosSig !== posSig) {
      this._trPosSig = posSig;
      E.trPosCount.textContent = `${v.positions.length}개`;
      if (!v.positions.length) {
        E.trPositions.innerHTML = `<div class="tr-empty">아직 연 포지션이 없어요.<br>종목 · 배율 · 롱/숏을 고르고 포지션을 열어 보세요.</div>`;
      } else {
        E.trPositions.innerHTML = v.positions.map(p => `<div class="tr-pos" data-pos="${p.id}">
            <div class="tp-head">
              <b>${p.sym}</b><span class="tp-tag ${p.side}">${p.side === 'long' ? '롱' : '숏'} ${p.lev}x</span>
              <span class="tp-entry"><span class="tp-en">${p.entry.toFixed(2)}</span> → <span class="tp-pr"></span></span>
            </div>
            <div class="tp-body">
              <div><small>증거금</small><b>${fmt(p.margin)} G</b></div>
              <div><small>평가손익</small><b class="tp-pnl"></b></div>
              <button class="sbtn" data-closepos="${p.id}">청산</button>
            </div>
          </div>`).join('');
      }
      this._trPosEls = {};
      E.trPositions.querySelectorAll('.tr-pos').forEach(el => { this._trPosEls[+el.dataset.pos] = { el, pr: el.querySelector('.tp-pr'), pnl: el.querySelector('.tp-pnl'), btn: el.querySelector('[data-closepos]') }; });
    }
    for (const p of v.positions) {
      const t = this._trPosEls && this._trPosEls[+p.id]; if (!t) continue;
      const up = p.pnl >= 0;
      t.el.className = 'tr-pos ' + (up ? 'up' : 'down');
      const prt = p.price.toFixed(2);
      if (t.pr.textContent !== prt) t.pr.textContent = prt;
      const pnlt = `${up ? '+' : ''}${fmt(p.pnl, 1)} G (${p.pct >= 0 ? '+' : ''}${(p.pct * 100).toFixed(1)}%)`;
      if (t.pnl.textContent !== pnlt) t.pnl.textContent = pnlt;
      const bt = `청산 · ${fmt(Math.max(0, p.margin + p.pnl), 0)}G`;
      if (t.btn.textContent !== bt) t.btn.textContent = bt;
      const cls = 'sbtn ' + (up ? 'teal' : '');
      if (t.btn.className !== cls) t.btn.className = cls;
    }
    // chart (~12fps)
    this._tradeChartT += dt;
    if (this._tradeChartT > 0.08 || this._trChartSym !== sel.sym) {
      this._tradeChartT = 0; this._trChartSym = sel.sym;
      this._drawTradeChart(sel, v);
    }
  }
  _drawTradeChart(sel, v) {
    const cv = this.el.trChart, ctx = cv.getContext('2d'), W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0f2236'); bg.addColorStop(1, '#0a1828');
    ctx.fillStyle = bg; roundRect(ctx, 0, 0, W, H, 14); ctx.fill();
    const hist = sel.hist || [];
    if (hist.length < 2) return;
    const mn = Math.min(...hist), mx = Math.max(...hist), rg = (mx - mn) || 1;
    const pad = 16;
    const X = i => pad + (i / (hist.length - 1)) * (W - pad * 2);
    const Y = p => H - pad - ((p - mn) / rg) * (H - pad * 2);
    const up = sel.chg >= 0, col = up ? '#3fe08a' : '#ff6666';
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke(); }
    // area
    const grad = ctx.createLinearGradient(0, pad, 0, H - pad);
    grad.addColorStop(0, up ? 'rgba(63,224,138,0.35)' : 'rgba(255,102,102,0.35)'); grad.addColorStop(1, 'rgba(63,224,138,0)');
    ctx.beginPath(); ctx.moveTo(X(0), Y(hist[0]));
    hist.forEach((p, i) => ctx.lineTo(X(i), Y(p)));
    ctx.lineTo(X(hist.length - 1), H - pad); ctx.lineTo(X(0), H - pad); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();
    // line
    ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.beginPath();
    hist.forEach((p, i) => { if (i === 0) ctx.moveTo(X(i), Y(p)); else ctx.lineTo(X(i), Y(p)); });
    ctx.stroke();
    // 현재가 점
    const lx = X(hist.length - 1), ly = Y(hist[hist.length - 1]);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(lx, ly, 3, 0, Math.PI * 2); ctx.fill();
    // 이 종목 포지션 진입가 점선
    const pos = (v.positions || []).filter(p => p.sym === sel.sym);
    pos.forEach(p => {
      if (p.entry < mn - rg * 0.2 || p.entry > mx + rg * 0.2) return;
      const yy = Y(p.entry);
      ctx.setLineDash([6, 5]); ctx.strokeStyle = p.side === 'long' ? '#8fe0ff' : '#ffb3a3'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = p.side === 'long' ? '#8fe0ff' : '#ffb3a3'; ctx.font = `800 18px 'Malgun Gothic', sans-serif`; ctx.textAlign = 'left';
      ctx.fillText(`${p.side === 'long' ? '롱' : '숏'} ${p.lev}x 진입 ${p.entry.toFixed(2)}`, 12, yy - 8);
    });
  }

  // ── drawers ─────────────────────────────────────────────────────
  toggleDrawer(tab) { if (this.drawerOpen === tab) this.closeDrawer(); else this.openDrawer(tab); }
  openDrawer(tab) {
    this.drawerOpen = tab;
    const meta = {
      bag: ['가방', '12부위 · 16등급 · 스마트 장비 추천'],
      company: ['회사', '24인 · 사옥 · 직무 · 발주처'],
      talk: ['대화', '근처 개미 · 광장 피드 · 귓속말 · 핀'],
      all: ['전체', '구역 바로가기 · 설정'],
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
      let small = f.desc;
      if (f.id === 'boss') small = (st.stats && st.stats.bossKills) ? `격파 ${st.stats.bossKills}회 · 다시 도전` : '경기순환 타이탄 · 언제든 도전';
      return `<button class="feat avail" data-act="feature" data-id="${f.id}"><span class="fi">${f.icon}</span>${f.name}<small>${small}</small></button>`;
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
    const bagItems = (st.bag || []).map((it, i) => `<div class="slot set"><span class="sico">🦺</span><div class="sinfo"><b>${it.name}</b><span>가방 보관 · T${it.tier} · ${it.set === 'attacker' ? '공격' : '기본'} 세트</span></div><span class="tier">T${it.tier}<small>+${it.h}</small></span></div>`).join('');
    const cost3 = enhanceTotalCost(chest.h, 3);
    const posN = (st.positions || []).length;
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
        ${bagItems ? `<div class="notif"><b>가방에 새 장비:</b> 공격 T2 조각 — 지금 입으면 역무원 4세트가 풀려요. 스마트 추천으로 비교해 보세요.</div><div class="slotgrid" style="margin-bottom:6px">${bagItems}</div>` : ''}
        <div class="btnrow">
          <button class="sbtn teal" data-act="reopen-gear">🦺 스마트 장비 추천 보기</button>
          <button class="sbtn gold" data-act="open-trade">📈 주식·레버리지 (포지션 ${posN})</button>
        </div>
      </div>
      <div class="sec">
        <h4>장착 12부위 <em>강화는 부위에 귀속</em></h4>
        <div class="slotgrid">${slotsHtml}</div>
        <div class="formula">상의 +${chest.h} → +3 강화 비용 <b style="color:var(--honey)">${cost3}G</b> · 다음 강화 ${enhanceCost(chest.h)}G · 실패·파괴 없음 · ${chest.h >= 3 ? '4세트 유지 · 생존 기준 800 통과' : '강화하면 생존 기준(800)을 넘어요'}</div>
      </div>
      <div class="sec">
        <h4>12부위 × 16등급 데이터 <em>+0 점수 · 획득 경로</em></h4>
        <div class="tiertable">${tierRows}</div>
        <div class="formula">한 부위 점수 q = 10 × (1 + 0.09d + 0.002d²) × H(h), d = T − 1<br>H(h) = 1 + 0.05√min(h, 1,000) + 0.25u/(u+1,000) · 주옵션 60% + 보조옵션 20% × 2</div>
      </div>`;
  }

  _tplCompany(st) {
    const points = COMPANY.weeklyBuild;
    const hq = hqStatus(points);
    const floors = hq.stages.map(s => `
      <div class="hq-floor ${s.built ? 'built' : s.isNext ? 'next' : ''}">
        <span class="hf-ico">${s.icon}</span>
        <div class="hf-t"><b>${s.name} ${s.built ? '· 완공' : s.isNext ? '· 다음 층' : '· 예정'}</b><span>${s.scene} → ${s.unlock}</span></div>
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
      const on = c.id === 'orbit';
      const prog = c.id === 'orbit' ? '이번 주 선택 · 진행 중' : '대기';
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
        <div class="formula">${COMPANY.weeklyBuildFormula}<br>${COMPANY.weeklyBuildCase}</div>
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
    const feed = (this.api.getFeed ? this.api.getFeed() : []) || [];
    let body = '';
    if (tab === 'near') {
      const ants = [
        { id: '단추', role: '광장 안내원', x: LAYOUT.npc.x, z: LAYOUT.npc.z },
        { id: '솔잎', role: '기록원 · 광장 친구', x: LAYOUT.solip.x, z: LAYOUT.solip.z },
        { id: '보리', role: '기록원 · 함께 걷는 중', x: null, z: null },
      ];
      const rows = ants.map(a => `<div class="nearrow"><i class="nd gold"></i><div><b>${a.id}</b> · ${a.role}</div><span>${a.x != null ? d(a.x, a.z) : '동행'}</span>
        <button class="sbtn whisperbtn" data-act="whisper" data-who="${a.id}">👋 귓속말</button></div>`).join('');
      body = `${rows}
        <p class="subtle">‘귓속말’을 누르면 그 개미에게 한마디를 건네고, 광장에 말풍선이 떠요. 👋❤️🔥 이모지 버튼으로 리액션도 보낼 수 있어요.</p>
        <div class="pinrow">
          <button data-act="pin" data-pin="here">📍 여기 위험</button>
          <button data-act="pin" data-pin="done">✅ 다 고쳤어요</button>
          <button data-act="pin" data-pin="again">🔁 한 번 더</button>
        </div>`;
    } else if (tab === 'plaza') {
      const msgs = feed.slice(-24).map(m => `<div class="msg ${m.me ? 'me' : ''}"><b>${m.who}</b>${m.text}</div>`).join('');
      body = `${msgs || '<p class="subtle">아직 광장 대화가 없어요. 아래 빠른 채팅이나 귓속말로 첫마디를 걸어 보세요.</p>'}
        <div class="formula">광장 개미 8명이 돌아다니며 수다를 떱니다 · 빠른 채팅 버튼으로도 말을 걸 수 있어요.</div>`;
    } else if (tab === 'company') {
      const msgs = COMPANY_CHAT.map(m => `<div class="msg"><b>${m.who}</b>${m.text}</div>`).join('');
      const mine = feed.filter(m => m.me).slice(-3).map(m => `<div class="msg me"><b>나</b>${m.text}</div>`).join('');
      body = msgs + mine;
    } else {
      const pins = (st.pins || []).slice(-8).reverse().map(pn => `<div class="msg"><b>📍 핀</b>${pn.text}<span class="subtle"> · ${pn.time}</span></div>`).join('');
      body = `${pins || '<p class="subtle">아직 남긴 핀이 없어요. 근처 탭에서 📍 여기 위험 · ✅ 다 고쳤어요 · 🔁 한 번 더 핀을 남기면 광장에 표시돼요.</p>'}`;
    }
    const tabs = [['near', '근처'], ['plaza', '광장'], ['company', '회사'], ['pin', '핀']]
      .map(([id, name]) => `<button class="tab ${tab === id ? 'on' : ''}" data-act="talktab" data-tab="${id}">${name}</button>`).join('');
    return `<div class="tabs">${tabs}</div>${body}`;
  }

  _tplAll(st) {
    const tg = (key, label) => `<div class="setrowline"><span>${label}</span><button class="tgl ${st.settings[key] ? 'on' : ''}" data-act="setting" data-key="${key}"><i></i></button></div>`;
    return `
      <input id="allSearch" class="searchbox" type="text" placeholder="🔎 구역·기능 찾기 — 거래소, 사냥터, 보스, 설정…" value="${(this.allQuery || '').replace(/"/g, '&quot;')}" autocomplete="off">
      <div class="sec">
        <h4>자유 오픈월드 구역 <em>전부 처음부터 열려 있어요</em></h4>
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
          <button class="sbtn teal" data-act="reopen-gear">🦺 스마트 장비 추천 보기</button>
          <button class="sbtn gold" data-act="open-trade">📈 주식·레버리지 열기</button>
          <button class="sbtn" data-act="reset">↺ 처음부터 다시 시작</button>
        </div>
      </div>`;
  }
}
