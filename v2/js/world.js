// =====================================================================
// 개미시티 2.0 · 자유 오픈월드 — world.js
// 밝은 낮의 3D 디오라마: 중앙 광장(분수·시세나무) · 주식 거래소 & 레버 존 ·
// 자유 사냥터 & 보스 아레나 · 레버가치 HQ 24인 사옥 · 시세 공원
// 직교 쿼터뷰 / 자유 시점 / 포토 모드 · 캐릭터 · 몹 · 이펙트
// =====================================================================
import * as THREE from '../vendor/three.module.min.js';

// ── 좌표 배치 (world units = m) ───────────────────────────────────────
export const LAYOUT = {
  bounds: { minX: -15.4, maxX: 20.4, minZ: -29.0, maxZ: 6.2 },
  plaza: { x: 0.5, z: 0.2, r: 5.2 },
  fountain: { x: 0.5, z: 0.4 },
  tree: { x: -2.9, z: -2.3 },
  npc: { x: -2.6, z: 3.0 },
  solip: { x: 2.4, z: 3.4 },
  bench: [{ x: -1.7, z: 4.5 }, { x: 3.1, z: 3.9 }, { x: -4.8, z: -0.6 }],
  park: { x: -10.6, z: -1.6 },
  station: { x: 12.5, z: -10.2, w: 9.4, d: 3.6, h: 4.6 },   // 개미 증권거래소
  exchangeDoor: { x: 12.5, z: -8.0 },
  kioskPlaza: { x: 4.6, z: 0.5 },
  lever: { x: 13.7, z: -4.5 },
  hq: { x: -10.6, z: -14.4, w: 7.0, d: 5.4, h: 8.6 },
  hqDoor: { x: -10.6, z: -11.3 },
  arena: { x: 2, z: -21.5, r: 6.2 },
  bossHome: { x: 2, z: -22.0 },
  stalls: [{ x: 6.6, z: 3.3, ry: -0.2 }, { x: -5.0, z: 4.2, ry: 0.25 }],
  start: { x: 0.5, z: 3.3 },
};
export const COLLIDERS = [
  { type: 'rect', x: 12.5, z: -10.2, hw: 4.75, hd: 1.85, tag: 'exchange' },
  { type: 'rect', x: -10.6, z: -14.4, hw: 3.55, hd: 2.75, tag: 'hq' },
  { type: 'rect', x: 2, z: -27.9, hw: 8.6, hd: 2.1, tag: 'rock' },
  { type: 'circle', x: LAYOUT.fountain.x, z: LAYOUT.fountain.z, r: 1.75, tag: 'fountain' },
  { type: 'circle', x: LAYOUT.tree.x, z: LAYOUT.tree.z, r: 0.85, tag: 'tree' },
  { type: 'circle', x: LAYOUT.stalls[0].x, z: LAYOUT.stalls[0].z, r: 1.05, tag: 'stall' },
  { type: 'circle', x: LAYOUT.stalls[1].x, z: LAYOUT.stalls[1].z, r: 1.05, tag: 'stall' },
  { type: 'circle', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, r: 1.65, tag: 'boss' },
  { type: 'circle', x: LAYOUT.npc.x, z: LAYOUT.npc.z, r: 0.42, tag: 'npc' },
  { type: 'circle', x: LAYOUT.kioskPlaza.x, z: LAYOUT.kioskPlaza.z, r: 0.72, tag: 'kiosk' },
  { type: 'circle', x: LAYOUT.lever.x, z: LAYOUT.lever.z, r: 0.72, tag: 'lever' },
];

// ── 공용 팔레트 (밝은 낮) ─────────────────────────────────────────────
const PAL = {
  grass: 0x7fca54, grass2: 0x8ed45f, grassDark: 0x5fae45, soil: 0xc9ae7e,
  sand: 0xf0e0bd, sandEdge: 0xd6c299, plazaA: 0xf4e8cc, plazaB: 0xe3d2ad,
  wood: 0xa8743f, woodDark: 0x7a4f28, woodLight: 0xc79a62,
  cream: 0xfff3d9, creamDark: 0xe9d5ae, plaster: 0xfff1d6,
  roof: 0xd96a4a, roofDark: 0xb44e36, roofTeal: 0x2fa7a0, roofBlue: 0x3f7fd9,
  stone: 0xd9cdb4, stoneDark: 0xa89c84, brick: 0xc4785a,
  iron: 0x5b6676, ironDark: 0x3c4554, ironLight: 0x8894a6, brass: 0xe8b04a,
  gold: 0xffcf4d, honey: 0xffc46b, cyan: 0x35c6ea, teal: 0x2bb5a0,
  red: 0xff5a4c, redDeep: 0xd9483a, white: 0xffffff,
  navy: 0x3f62a8, navyDark: 0x2b4478, pink: 0xff8fb0, coral: 0xff7a5c,
  leaf: 0x4fae4e, leaf2: 0x69c55c, leaf3: 0x3c9a52, trunk: 0x8a5c34,
};

// ── 작은 유틸 ─────────────────────────────────────────────────────────
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.06, ...opts });
}
function glowMat(color, intensity = 1.4, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.45, metalness: 0.05, ...opts });
}
function basic(color, opts = {}) {
  return new THREE.MeshBasicMaterial({ color, toneMapped: false, ...opts });
}

// 캔버스 텍스처 ------------------------------------------------
function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
const FONT_STACK = `'Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR','Nanum Gothic',sans-serif`;

function glowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.65)');
    g.addColorStop(0.55, 'rgba(255,255,255,0.22)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}
function hatchTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 10;
    for (let i = -h; i < w + h; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, h); ctx.lineTo(i + h, 0); ctx.stroke();
    }
  });
}
function signTexture(lines, opts = {}) {
  const w = opts.pw || 512, h = opts.ph || 256;
  return canvasTexture(w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    if (opts.bg) {
      ctx.fillStyle = opts.bg;
      roundRect(ctx, 6, 6, w - 12, h - 12, opts.radius || 26); ctx.fill();
      if (opts.border) { ctx.lineWidth = opts.borderW || 8; ctx.strokeStyle = opts.border; ctx.stroke(); }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    lines.forEach((ln, i) => {
      ctx.font = `${ln.weight || 900} ${ln.size || 120}px ${FONT_STACK}`;
      if (ln.glow) { ctx.shadowColor = ln.glow; ctx.shadowBlur = ln.glowBlur || 28; } else { ctx.shadowBlur = 0; }
      ctx.fillStyle = ln.color || '#fff';
      ctx.fillText(ln.text, w / 2 + (ln.dx || 0), ln.y ?? (h / 2 + (i - (lines.length - 1) / 2) * (ln.size || 100) * 1.05));
      if (ln.stroke) { ctx.lineWidth = ln.strokeW || 4; ctx.strokeStyle = ln.stroke; ctx.strokeText(ln.text, w / 2 + (ln.dx || 0), ln.y ?? (h / 2 + (i - (lines.length - 1) / 2) * (ln.size || 100) * 1.05)); }
    });
  });
}
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// ── 시세 데이터 (시뮬레이션) ──────────────────────────────────────────
const MARKET_SEED = [
  { sym: 'GOOGL', name: '알파벳', open: 192.40, vol: 0.0022, color: '#7fb6ff' },
  { sym: 'NVDA',  name: '엔비디아', open: 138.25, vol: 0.0032, color: '#8ee06a' },
  { sym: 'TSLA',  name: '테슬라', open: 268.50, vol: 0.0040, color: '#ff8f6b' },
  { sym: 'SOXL',  name: '반도체 3X', open: 42.80, vol: 0.0062, color: '#ffd166' },
  { sym: 'TQQQ',  name: '나스닥 3X', open: 92.30, vol: 0.0048, color: '#c58bff' },
];

// ═════════════════════════════════════════════════════════════════════
export class World {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.mobile = false;
    this.smallScreen = (container.clientWidth || 1280) <= 700;
    this.mode = 'quarter'; // quarter | free | photo
    this.shot = 'explore';
    this.time = 0;
    this.cam = { phi: 45, theta: 40, H: 16, tx: 0, ty: 0, tz: 0 };
    this.free = { phi: 45, theta: 38, H: 15 };
    this.shakeAmt = 0;
    this._drag = null;
    this._moved = false;
    this.onGroundClick = null;
    this.onCameraModeRequest = null;

    // renderer
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9fd6ff);
    this.scene.fog = new THREE.Fog(0xcdeaff, 78, 190);

    // orthographic camera
    this.camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 240);
    this.camDist = 36;

    this.glowTex = glowTexture();
    this.hatchTex = hatchTexture();

    this.flickers = [];
    this.telegraphs = [];
    this.fx = [];
    this.bubbles = [];
    this.mobViews = new Map();

    this.root = new THREE.Group();
    this.scene.add(this.root);

    // 시세 (모의) — 3D 보드와 UI가 같은 값을 본다
    this.market = MARKET_SEED.map(m => ({
      ...m, price: m.open * (1 + (Math.random() - 0.5) * 0.02), chg: 0,
      hist: Array.from({ length: 40 }, (_, i) => m.open * (1 + Math.sin(i * 0.3 + Math.random()) * 0.01)),
    }));
    this.market.forEach(m => { m.chg = m.price / m.open - 1; });
    this._mktT = 0;

    this._buildSky();
    this._buildLights();
    this._buildPlinth();
    this._buildGround();
    this._buildExchange();
    this._buildArena();
    this._buildPlazaAndProps();
    this._buildPark();
    this._buildKiosks();
    this._buildCharacters();
    this._buildBoss();
    this._buildParticles();
    this._buildMarkers();

    // 그림자 부담 줄이기: 작은 소품은 그림자 캐스터에서 제외
    this.root.traverse(o => {
      if (o.isMesh && o.castShadow) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < (this.smallScreen ? 1.0 : 0.85)) o.castShadow = false;
      }
    });

    this._bindPointer();
    // WebGL 컨텍스트가 잠시 끊겼다 돌아오면(모바일 백그라운드 등) 캔버스 텍스처를 다시 올린다
    canvas.addEventListener('webglcontextrestored', () => this._restoreTextures());
    this.resize(container.clientWidth || 1280, container.clientHeight || 720);
  }

  _restoreTextures() {
    try {
      this.scene.traverse(o => {
        if (!o.material) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of mats) {
          if (m.map) m.map.needsUpdate = true;
          if (m.emissiveMap) m.emissiveMap.needsUpdate = true;
        }
      });
      if (this.boardTex) this.boardTex.needsUpdate = true;
      if (this.stripTex) this.stripTex.needsUpdate = true;
    } catch (_) {}
  }

  // ── helpers ─────────────────────────────────────────────────────────
  _box(parent, w, h, d, x, y, z, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    parent.add(m);
    return m;
  }
  _cyl(parent, rt, rb, h, x, y, z, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg || 14, 1, !!opts.open), mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    if (opts.rx) m.rotation.x = opts.rx;
    if (opts.rz) m.rotation.z = opts.rz;
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    parent.add(m);
    return m;
  }
  _sphere(parent, r, x, y, z, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, opts.seg || 16, opts.seg2 || 12), mat);
    m.position.set(x, y, z);
    if (opts.sx || opts.sy || opts.sz) m.scale.set(opts.sx || 1, opts.sy || 1, opts.sz || 1);
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.recv !== false;
    parent.add(m);
    return m;
  }
  _plane(parent, w, h, x, y, z, mat, opts = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    if (opts.rx !== undefined) m.rotation.x = opts.rx;
    if (opts.ry !== undefined) m.rotation.y = opts.ry;
    if (opts.rz !== undefined) m.rotation.z = opts.rz;
    parent.add(m);
    return m;
  }
  _prism(parent, w, h, depth, mat, x, y, z, opts = {}) {
    const shape = new THREE.Shape();
    shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, h); shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    geo.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (opts.ry) m.rotation.y = opts.ry;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  _halo(parent, x, y, z, size, color, opacity = 0.6) {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z); s.scale.set(size, size, 1);
    parent.add(s);
    return s;
  }

  // ── SKY (맑은 낮) ───────────────────────────────────────────────────
  _buildSky() {
    const skyTex = canvasTexture(32, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#1f6fd6'); g.addColorStop(0.35, '#4f9ee8');
      g.addColorStop(0.62, '#9fd3f7'); g.addColorStop(0.8, '#dff2ff'); g.addColorStop(1, '#eaf8ff');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(170, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.scene.add(sky);

    // 해
    const sunPos = new THREE.Vector3(-52, 66, -86);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(7.5, 24, 18), basic(0xfff7d6));
    sun.position.copy(sunPos); this.scene.add(sun);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xfff0b8, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, toneMapped: false }));
    halo.scale.set(64, 64, 1); halo.position.copy(sunPos); this.scene.add(halo);
    this.sunHalo = halo;

    // 솜구름
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false, fog: false });
    const cloudMat2 = new THREE.MeshBasicMaterial({ color: 0xe4f1ff, toneMapped: false, fog: false });
    const mkCloud = (x, y, z, s, sp) => {
      const g = new THREE.Group();
      const puffs = [[0, 0, 0, 1], [1.1, 0.15, 0.1, 0.78], [-1.05, 0.1, -0.05, 0.72], [0.45, 0.55, 0.05, 0.7], [-0.4, 0.48, 0.12, 0.62], [1.75, -0.1, 0, 0.5], [-1.7, -0.12, 0, 0.46]];
      puffs.forEach(([px, py, pz, r], i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), i % 3 === 0 ? cloudMat2 : cloudMat);
        m.position.set(px * 2.2, py * 1.8, pz * 2.2); m.scale.y = 0.72; g.add(m);
      });
      g.position.set(x, y, z); g.scale.setScalar(s);
      this.scene.add(g); this.clouds.push({ g, sp, x0: x });
    };
    mkCloud(-46, 30, -62, 3.0, 0.55); mkCloud(-6, 36, -78, 3.6, 0.4); mkCloud(38, 28, -66, 2.8, 0.5);
    mkCloud(70, 32, -40, 3.2, 0.45); mkCloud(-74, 26, -24, 2.6, 0.6); mkCloud(24, 40, -100, 4.0, 0.3);
    mkCloud(56, 24, 20, 2.4, 0.5); mkCloud(-34, 42, 22, 3.0, 0.42);

    // 먼 언덕 + 파스텔 스카이라인
    const hillMat = basic(0x9fd39a); const hillMat2 = basic(0x86c58c);
    [[-60, -96, 42, 16], [6, -104, 50, 20], [64, -94, 40, 14], [-100, -60, 36, 12]].forEach(([x, z, r, h], i) => {
      const hm = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), i % 2 ? hillMat : hillMat2);
      hm.position.set(x, -6, z); hm.scale.set(1, h / r, 0.5); this.scene.add(hm);
    });
    const city = new THREE.Group();
    const cityCols = [0xbfd6f2, 0xd8e6f7, 0xc6e0e6, 0xe8dff2, 0xf2e6cf];
    const winMat = basic(0x9fd3f2);
    for (let i = 0; i < 26; i++) {
      const w = 3 + Math.random() * 4, h = 6 + Math.random() * 15;
      const x = -78 + i * 6.2 + Math.random() * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), basic(cityCols[i % cityCols.length]));
      b.position.set(x, h / 2 - 5, -84 - Math.random() * 12);
      city.add(b);
      for (let k = 0; k < 4; k++) {
        if (Math.random() < 0.6) {
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), winMat);
          wm.position.set(b.position.x + (Math.random() - 0.5) * (w - 1), 2 + Math.random() * (h - 3), b.position.z + 2.05);
          city.add(wm);
        }
      }
    }
    this.scene.add(city);
  }

  // ── LIGHTS (햇살) ───────────────────────────────────────────────────
  _buildLights() {
    const hemi = new THREE.HemisphereLight(0xdff1ff, 0x8fbf72, 1.25);
    this.scene.add(hemi);
    const fill = new THREE.DirectionalLight(0xcfe6ff, 0.45);
    fill.position.set(26, 20, 18);
    this.scene.add(fill);
    const sun = new THREE.DirectionalLight(0xfff2d0, 2.35);
    sun.position.set(-24, 44, 20);
    sun.target.position.set(2, 0, -11);
    sun.castShadow = true;
    const ssm = this.smallScreen ? 1024 : 1536;
    sun.shadow.mapSize.set(ssm, ssm);
    sun.shadow.camera.left = -34; sun.shadow.camera.right = 34;
    sun.shadow.camera.top = 34; sun.shadow.camera.bottom = -34;
    sun.shadow.camera.near = 1; sun.shadow.camera.far = 110;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.035;
    this.scene.add(sun); this.scene.add(sun.target);
    this.sun = sun;

    // 낮에도 은은한 포인트 악센트 (거래소 보드)
    const pBoard = new THREE.PointLight(0x9fe4ff, 5, 14, 1.8);
    pBoard.position.set(12.5, 5.4, -7.2); this.scene.add(pBoard);
    this.lights = { pBoard };
  }

  // ── PLINTH (디오라마 받침대) ─────────────────────────────────────────
  _buildPlinth() {
    const rounded = (w, d, r) => {
      const s = new THREE.Shape();
      const x = -w / 2, y = -d / 2;
      s.moveTo(x + r, y);
      s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
      s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
      s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
      s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
      return s;
    };
    const mk = (w, d, thick, color, yTop, bevel = 0.16) => {
      const geo = new THREE.ExtrudeGeometry(rounded(w, d, 3.2), { depth: thick, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 10 });
      const mesh = new THREE.Mesh(geo, std(color, { roughness: 0.88, metalness: 0.05 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(2.5, yTop - thick, -11);
      mesh.receiveShadow = true; mesh.castShadow = true;
      this.root.add(mesh);
      return mesh;
    };
    mk(40.0, 40.0, 0.5, 0x8bc768, 0.0);
    mk(41.2, 41.2, 0.42, 0xe9dcc0, -0.42);
    mk(42.4, 42.4, 0.55, 0xc9b48f, -0.95);
    // brass nameplate on front skirt
    const plateTex = signTexture([{ text: 'ANT CITY 2.0  ·  자유 오픈월드', size: 64, color: '#2a1d08', weight: 900 }], { pw: 1024, ph: 128, bg: '#f0c15a', border: '#a87a26', radius: 14, borderW: 6 });
    this._plane(this.root, 7.8, 0.92, 2.5, -0.55, 9.62, new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false }));
    const rivMat = std(PAL.brass, { metalness: 0.7, roughness: 0.35 });
    [[-16.6, 8.8], [21.6, 8.8]].forEach(([x, z]) => this._sphere(this.root, 0.16, x, -0.55, z, rivMat));
  }

  // ── GROUND (햇살 가득한 잔디 · 광장 · 길) ────────────────────────────
  _buildGround() {
    const g = this.root;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(39.4, 39.4), std(0x7dc95a, { roughness: 0.95, metalness: 0 }));
    top.rotation.x = -Math.PI / 2; top.position.set(2.5, 0.005, -11); top.receiveShadow = true;
    g.add(top);
    const flat = (color, x, z, w, d, rot = 0, y = 0.012, mat = null) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat || std(color, { roughness: 0.96, metalness: 0 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
    };
    // 잔디 패치
    const patches = [
      [-12.5, -13, 11, 11, 0.3], [14.5, -17, 12, 9, -0.2], [-12, 5.2, 12, 5, 0.1], [15, 4.5, 9, 6, 0.2],
      [-9, -23, 10, 8, 0.4], [13, 1.5, 5, 4.5, 0.1], [-15, -4, 4.5, 9, 0],
    ];
    patches.forEach(([x, z, w, d, r], i) => flat(i % 2 ? 0x87d260 : 0x79c653, x, z, w, d, r, 0.011));

    // 중앙 광장 — 햇살 스톤 타일 (캔버스 텍스처)
    const plazaTex = canvasTexture(512, 512, (ctx, w, h) => {
      const cx = w / 2, cy = h / 2, R = w / 2;
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = '#f6ebd0'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.fill();
      for (let i = 0; i < 24; i++) {
        if (i % 2 === 0) {
          ctx.fillStyle = 'rgba(226,209,170,0.6)';
          ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, i * TAU / 24, (i + 1) * TAU / 24); ctx.closePath(); ctx.fill();
        }
      }
      ctx.strokeStyle = 'rgba(186,164,124,0.85)'; ctx.lineWidth = 5;
      [0.985, 0.74, 0.5, 0.27].forEach(r => { ctx.beginPath(); ctx.arc(cx, cy, R * r, 0, TAU); ctx.stroke(); });
      ctx.lineWidth = 3;
      for (let i = 0; i < 24; i++) {
        const a = i * TAU / 24;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * R * 0.1, cy + Math.sin(a) * R * 0.1); ctx.lineTo(cx + Math.cos(a) * R * 0.97, cy + Math.sin(a) * R * 0.97); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,250,235,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, R * 0.26, 0, TAU); ctx.fill();
    });
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(LAYOUT.plaza.r, 64), std(0xffffff, { map: plazaTex, roughness: 0.9 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(LAYOUT.plaza.x, 0.02, LAYOUT.plaza.z); plaza.receiveShadow = true; g.add(plaza);
    const ringEdge = new THREE.Mesh(new THREE.RingGeometry(LAYOUT.plaza.r - 0.14, LAYOUT.plaza.r + 0.16, 64), std(0xd8c49a, { roughness: 0.9 }));
    ringEdge.rotation.x = -Math.PI / 2; ringEdge.position.set(LAYOUT.plaza.x, 0.022, LAYOUT.plaza.z); ringEdge.receiveShadow = true; g.add(ringEdge);

    // 길 (모래빛 스톤)
    const pathStrip = (x1, z1, x2, z2, w) => {
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      flat(0xd9c69c, (x1 + x2) / 2, (z1 + z2) / 2, w + 0.5, len + 0.3, ang, 0.016);
      flat(0xf1e3c0, (x1 + x2) / 2, (z1 + z2) / 2, w, len, ang, 0.02);
    };
    pathStrip(0.5, 4.4, 0.5, 5.9, 3.0);                       // 광장 남쪽 입구
    pathStrip(-3.9, 0.4, -7.4, -0.4, 2.4);                     // 광장 → 시세 공원
    pathStrip(4.9, -1.0, 8.5, -3.9, 2.8);                      // 광장 → 거래소
    pathStrip(8.5, -3.9, 12.2, -5.4, 2.6);
    pathStrip(12.2, -5.4, 12.5, -7.8, 2.6);
    pathStrip(13.0, -4.6, 13.7, -4.6, 1.8);
    pathStrip(0.9, -4.3, 1.6, -9.0, 2.8);                      // 광장 → 사냥터
    pathStrip(1.6, -9.0, 2.0, -15.2, 2.6);
    pathStrip(2.0, -14.9, 2.0, -15.5, 3.0);                    // → 아레나 입구
    pathStrip(-3.4, -2.6, -6.2, -6.8, 2.5);                    // 광장 → 사옥
    pathStrip(-6.2, -6.8, -10.4, -10.2, 2.5);
    pathStrip(-10.4, -10.2, -10.6, -11.2, 2.4);

    // 잔디 풀 · 들꽃
    const tuftMat = std(0x4f9f42, { roughness: 0.9 });
    const flowerMats = [glowMat(0xffd166, 0.8), glowMat(0xff9ec4, 0.8), glowMat(0xffffff, 0.8), glowMat(0x8fe0ff, 0.8)];
    const spots = [[-15.4, -8], [-11, 4.8], [-3.4, 5.5], [2.8, 5.5], [9.6, 2.2], [17.2, -0.4], [19.2, -13.5], [-14.2, -18], [-2.8, -22.5], [7.4, -23], [-13.4, -10.6], [5.8, -9.6], [15.2, -14.2], [-6.2, -19.4], [10.6, -18.4], [-7.6, -9.4], [13.2, 4.0], [-15.8, -1.6], [7.8, -6.4], [-1.8, -10.6], [9.8, -11.2], [-12.8, -6.6], [16.6, -7.2], [-4.6, -16.4], [4.8, -20.4], [-0.8, -20.6], [12.8, -22.6]];
    spots.forEach(([x, z], i) => {
      const tuft = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.46 + k * 0.08, 5), tuftMat);
        c.position.set((k - 1) * 0.17, 0.2, (k % 2) * 0.12 - 0.05); c.rotation.z = (k - 1) * 0.22;
        c.castShadow = true; tuft.add(c);
      }
      tuft.position.set(x, 0, z); g.add(tuft);
      const f = this._sphere(g, 0.07, x + 0.3, 0.36, z + 0.14, flowerMats[i % 4], { cast: false });
      f.position.x += 0.1;
      if (i % 3 === 0) this._sphere(g, 0.06, x - 0.24, 0.32, z + 0.32, flowerMats[(i + 1) % 4], { cast: false });
    });
    // 작은 돌
    const stoneMat = std(0xcfc4ad, { roughness: 0.9 });
    [[-1.2, 5.4, 0.24], [7.1, 1.1, 0.2], [-2.6, -7.8, 0.24], [7.2, -9.4, 0.22], [16.8, -1.0, 0.26], [-13.4, 2.6, 0.26], [10.4, -22.6, 0.3], [-0.6, -23.2, 0.28], [15.6, -5.8, 0.22], [-8.6, -7.4, 0.2]].forEach(([x, z, r]) => {
      const s = this._sphere(g, r, x, r * 0.55, z, stoneMat);
      s.scale.set(1.25, 0.65, 1); s.rotation.y = x * 2;
    });
  }

  // ── 개미 증권거래소 & 레버 존 ────────────────────────────────────────
  _buildExchange() {
    const S = LAYOUT.station, g = new THREE.Group(); this.root.add(g);
    const wall = std(0xfdf6e4, { roughness: 0.85 });
    const wall2 = std(0x2fa7a0, { roughness: 0.8 });
    const fz = S.z + S.d / 2; // -8.4
    const bodyH = S.h;         // 4.6

    // 계단 + 건물
    this._box(g, S.w + 0.6, 0.18, S.d + 0.7, S.x, 0.09, S.z, std(PAL.stone, { roughness: 0.9 }));
    this._box(g, S.w, bodyH, S.d, S.x, 0.18 + bodyH / 2, S.z, wall);
    this._box(g, S.w + 0.06, 1.0, S.d + 0.06, S.x, 0.68, S.z, std(0xd8f0ef, { roughness: 0.85 }));
    this._box(g, S.w + 0.14, 0.22, S.d + 0.14, S.x, 0.18 + bodyH, S.z, wall2);           // 지붕 띠
    this._box(g, S.w + 0.2, 0.16, S.d + 0.2, S.x, 0.18 + bodyH - 0.95, S.z, std(PAL.brass, { metalness: 0.5, roughness: 0.4 }));

    // 큰 유리창 (하늘 반영) + 흰 창틀
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xbfe6fa, roughness: 0.18, metalness: 0.25, emissive: 0x7fc8ee, emissiveIntensity: 0.3 });
    const frameM = std(0xffffff, { roughness: 0.7 });
    [S.x - 3.4, S.x - 1.9, S.x + 1.9, S.x + 3.4].forEach(x => {
      this._plane(g, 1.15, 2.1, x, 2.75, fz + 0.012, glassMat);
      this._box(g, 1.32, 0.09, 0.1, x, 3.83, fz + 0.03, frameM);
      this._box(g, 1.32, 0.09, 0.1, x, 1.68, fz + 0.03, frameM);
      this._box(g, 0.07, 2.1, 0.08, x, 2.75, fz + 0.04, frameM, { cast: false });
      // 창 앞 화단
      this._box(g, 1.3, 0.24, 0.3, x, 0.24, fz + 0.26, std(0x9a6b3f, { roughness: 0.85 }));
      this._sphere(g, 0.2, x - 0.3, 0.48, fz + 0.26, std(PAL.leaf2, { roughness: 0.85 }));
      this._sphere(g, 0.18, x + 0.28, 0.46, fz + 0.26, std(PAL.leaf, { roughness: 0.85 }));
      this._sphere(g, 0.08, x + 0.05, 0.55, fz + 0.34, glowMat(0xff8fb0, 0.6), { cast: false });
    });
    // 중앙 출입문 + 캐노피
    this._box(g, 2.0, 2.5, 0.12, S.x, 1.45, fz + 0.03, std(0x2b7f9e, { roughness: 0.45, metalness: 0.2 }));
    this._plane(g, 0.7, 1.5, S.x - 0.45, 1.75, fz + 0.1, glassMat);
    this._plane(g, 0.7, 1.5, S.x + 0.45, 1.75, fz + 0.1, glassMat);
    this._box(g, 2.6, 0.14, 1.1, S.x, 3.02, fz + 0.55, std(PAL.roofTeal, { roughness: 0.6 }));
    this._box(g, 0.08, 0.09, 1.0, S.x - 1.1, 2.9, fz + 0.5, frameM, { rx: 0.5 });
    this._box(g, 0.08, 0.09, 1.0, S.x + 1.1, 2.9, fz + 0.5, frameM, { rx: 0.5 });

    // 현수막 간판 "개미 증권거래소"
    const nameTex = signTexture([{ text: '개미 증권거래소', size: 104, color: '#ffffff', weight: 900 }], { pw: 1024, ph: 160, bg: '#1f8f99', border: '#f0c15a', radius: 16, borderW: 8 });
    this._plane(g, 4.6, 0.72, S.x, 4.18, fz + 0.4, new THREE.MeshBasicMaterial({ map: nameTex, toneMapped: false }));
    this._box(g, 4.8, 0.86, 0.1, S.x, 4.18, fz + 0.34, std(0x1f8f99));

    // ── 대형 3D 시세 보드 (천장 위) ──
    this.boardCanvas = document.createElement('canvas'); this.boardCanvas.width = 1024; this.boardCanvas.height = 512;
    this.boardTex = new THREE.CanvasTexture(this.boardCanvas); this.boardTex.colorSpace = THREE.SRGBColorSpace; this.boardTex.anisotropy = 4;
    const boardFrame = new THREE.Group(); g.add(boardFrame);
    const boardY = 6.45, boardZ = fz + 0.35;
    this._box(boardFrame, 6.9, 3.2, 0.24, S.x, boardY, boardZ, std(0x243244, { roughness: 0.6, metalness: 0.3 }));
    this._box(boardFrame, 7.06, 0.2, 0.34, S.x, boardY + 1.66, boardZ + 0.02, std(PAL.brass, { metalness: 0.55, roughness: 0.4 }));
    this._box(boardFrame, 7.06, 0.2, 0.34, S.x, boardY - 1.66, boardZ + 0.02, std(PAL.brass, { metalness: 0.55, roughness: 0.4 }));
    const boardMat = new THREE.MeshBasicMaterial({ map: this.boardTex, toneMapped: false });
    this._plane(boardFrame, 6.56, 2.9, S.x, boardY, boardZ + 0.14, boardMat);
    // 지지 기둥
    [S.x - 2.9, S.x + 2.9].forEach(x => this._box(g, 0.2, 1.9, 0.2, x, 5.1, boardZ - 0.1, std(PAL.ironDark)));
    // 스크롤 시세 자막 띠
    this.stripCanvas = document.createElement('canvas'); this.stripCanvas.width = 1024; this.stripCanvas.height = 96;
    this.stripTex = new THREE.CanvasTexture(this.stripCanvas); this.stripTex.colorSpace = THREE.SRGBColorSpace;
    this._box(g, 6.2, 0.56, 0.14, S.x, 3.5, fz + 0.55, std(0x182436));
    this._plane(g, 6.0, 0.46, S.x, 3.5, fz + 0.63, new THREE.MeshBasicMaterial({ map: this.stripTex, toneMapped: false }));
    // 회전하는 금화 엠블럼
    const coinEmb = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 28), std(PAL.gold, { metalness: 0.75, roughness: 0.25, emissive: 0x6a4a08, emissiveIntensity: 0.35 }));
    coinEmb.rotation.x = Math.PI / 2; coinEmb.position.set(S.x - 4.25, 5.25, fz + 0.2); coinEmb.castShadow = true; g.add(coinEmb);
    const coinRing = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.07, 8, 28), std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    coinRing.position.copy(coinEmb.position); g.add(coinRing);
    this.exchangeCoin = coinEmb; this.exchangeCoinRing = coinRing;
    // 상승 차트 장식 (건물 오른쪽)
    const barCols = [0x4fd17a, 0x4fd17a, 0xff6a5c, 0x4fd17a, 0x4fd17a];
    barCols.forEach((c, i) => {
      const h = 0.5 + [0.5, 0.8, 0.35, 1.0, 1.35][i];
      this._box(g, 0.34, h, 0.16, S.x + 3.75 + i * 0.42, 0.2 + h / 2 + 4.95, fz + 0.05, std(c, { roughness: 0.6, emissive: c, emissiveIntensity: 0.2 }));
    });
    this._box(g, 2.2, 0.1, 0.14, S.x + 4.6, 5.0, fz + 0.05, std(PAL.ironDark));

    this._redrawBoard();
    this._redrawStrip(0);
    this._halo(g, S.x, boardY, boardZ + 0.5, 9, 0x9fe4ff, 0.16);
  }

  _redrawBoard() {
    const c = this.boardCanvas, ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e2236'; roundRect(ctx, 0, 0, w, h, 28); ctx.fill();
    ctx.fillStyle = 'rgba(53,198,234,0.12)'; ctx.fillRect(0, 0, w, 74);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    ctx.fillStyle = '#eaf7ff'; ctx.font = `900 40px ${FONT_STACK}`;
    ctx.fillText('ANT EXCHANGE', 30, 40);
    ctx.fillStyle = '#ff6767'; ctx.beginPath(); ctx.arc(w - 190, 39, 10, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb3ad'; ctx.font = `900 30px ${FONT_STACK}`;
    ctx.fillText('LIVE', w - 170, 41);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#9fe4ff'; ctx.font = `800 26px ${FONT_STACK}`;
    ctx.fillText('레버 1x · 2x · 3x', w - 30, 41);

    const rows = this.market;
    const rowH = 78, y0 = 96;
    rows.forEach((m, i) => {
      const y = y0 + i * rowH + rowH / 2;
      if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(16, y0 + i * rowH + 4, w - 32, rowH - 8); }
      const up = m.chg >= 0;
      const col = up ? '#3fe08a' : '#ff6666';
      ctx.textAlign = 'left';
      ctx.fillStyle = m.color; ctx.beginPath(); ctx.arc(42, y, 9, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = `900 40px ${FONT_STACK}`;
      ctx.fillText(m.sym, 62, y + 1);
      ctx.fillStyle = '#8fa8c4'; ctx.font = `700 22px ${FONT_STACK}`;
      ctx.fillText(m.name, 230, y + 2);
      // sparkline
      const sx0 = 330, sw = 190, sh = 46;
      ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.beginPath();
      const hist = m.hist.slice(-30);
      const mn = Math.min(...hist), mx = Math.max(...hist), rg = (mx - mn) || 1;
      hist.forEach((p, k) => {
        const px = sx0 + (k / (hist.length - 1)) * sw, py = y + sh / 2 - ((p - mn) / rg) * sh;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffffff'; ctx.font = `900 42px ${FONT_STACK}`;
      ctx.fillText(m.price.toFixed(2), 760, y + 1);
      const chgTxt = `${up ? '▲' : '▼'} ${up ? '+' : ''}${(m.chg * 100).toFixed(1)}%`;
      ctx.fillStyle = col; ctx.font = `900 36px ${FONT_STACK}`;
      ctx.fillText(chgTxt, w - 26, y + 1);
    });
    this.boardTex.needsUpdate = true;
  }
  _redrawStrip(offset) {
    const c = this.stripCanvas, ctx = c.getContext('2d'), w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#12253a'; ctx.fillRect(0, 0, w, h);
    ctx.textBaseline = 'middle'; ctx.font = `900 44px ${FONT_STACK}`;
    let x = -offset % 900;
    for (let rep = 0; rep < 2; rep++) {
      this.market.forEach(m => {
        const up = m.chg >= 0; const col = up ? '#3fe08a' : '#ff6666';
        const parts = [['#ffffff', ` ${m.sym} `], ['#cfe6ff', `${m.price.toFixed(2)} `], [col, `${up ? '▲' : '▼'}${up ? '+' : ''}${(m.chg * 100).toFixed(1)}%`], ['#5a7d9c', '   ·   ']];
        parts.forEach(([cc, t]) => { ctx.fillStyle = cc; ctx.fillText(t, x, h / 2 + 2); x += ctx.measureText(t).width; });
      });
    }
    this.stripTex.needsUpdate = true;
  }
  _tickMarket(dt) {
    this._mktT += dt;
    if (this._mktT < 0.25) return;
    this._mktT = 0;
    for (const m of this.market) {
      const drift = ((m.open - m.price) / m.open) * 0.012;
      const shock = (Math.random() + Math.random() + Math.random() - 1.5) * m.vol * 2.2;
      m.price = Math.max(m.open * 0.35, m.price * (1 + drift + shock));
      m.chg = m.price / m.open - 1;
      m.hist.push(m.price); if (m.hist.length > 90) m.hist.shift();
    }
    if (this.boardTex) this._redrawBoard();
    this._stripOff = (this._stripOff || 0) + 7;
    if (this.stripTex) this._redrawStrip(this._stripOff * 3);
  }

  // ── 보스 아레나 (햇살 광장 북쪽) ─────────────────────────────────────
  _buildArena() {
    const g = this.root, A = LAYOUT.arena;
    const dais = this._cyl(g, A.r, A.r + 0.15, 0.18, A.x, 0.09, A.z, std(0xe6c896, { roughness: 0.9 }), { seg: 56 });
    dais.receiveShadow = true;
    const topTex = canvasTexture(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = 'rgba(190,140,70,0.55)'; ctx.lineWidth = 7;
      [210, 152, 84].forEach(r => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(43,181,160,0.55)'; ctx.lineWidth = 5;
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 84, Math.sin(a) * 84); ctx.lineTo(Math.cos(a) * 210, Math.sin(a) * 210); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,207,77,0.22)'; ctx.beginPath(); ctx.arc(0, 0, 84, 0, TAU); ctx.fill();
    });
    this._plane(g, A.r * 2 - 0.4, A.r * 2 - 0.4, A.x, 0.185, A.z, new THREE.MeshBasicMaterial({ map: topTex, transparent: true, depthWrite: false, toneMapped: false }), { rx: -Math.PI / 2 });
    // 경계 링 (전투 중 붉게 점멸)
    const boundMat = glowMat(0xff5a4c, 0.4, { transparent: true, opacity: 0.5 });
    const bound = new THREE.Mesh(new THREE.TorusGeometry(A.r - 0.12, 0.06, 8, 64), boundMat);
    bound.rotation.x = Math.PI / 2; bound.position.set(A.x, 0.2, A.z); g.add(bound);
    this.arenaRingMat = boundMat;

    // 둘레 화로 6개 + 깃발 4개
    this.flames = [];
    const brazierMat = std(0xcdb48a, { roughness: 0.9 });
    const bowlMat = std(0x7a6650, { metalness: 0.4, roughness: 0.5 });
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + Math.PI / 6;
      const x = A.x + Math.cos(a) * (A.r + 0.85), z = A.z + Math.sin(a) * (A.r + 0.85);
      this._cyl(g, 0.2, 0.3, 1.0, x, 0.5, z, brazierMat, { seg: 8 });
      this._cyl(g, 0.42, 0.24, 0.3, x, 1.1, z, bowlMat, { seg: 10 });
      const fm = glowMat(0xff9a3c, 2.0);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.64, 6), fm);
      fl.position.set(x, 1.56, z); g.add(fl); this.flames.push({ mesh: fl, ph: i * 1.3, mat: fm });
      this._halo(g, x, 1.56, z, 2.2, 0xff8a3c, 0.35);
      this.flickers.push({ mat: fm, base: 2.0, amp: 0.3, speed: 6 + i * 0.7, phase: i });
    }
    // 깃발 기둥 (깃발 흔들림)
    this.flags = [];
    const flagCols = [0xff6a5c, 0xffd166, 0x2bb5a0, 0x4f8fe8];
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + Math.PI / 4;
      const x = A.x + Math.cos(a) * (A.r + 1.6), z = A.z + Math.sin(a) * (A.r + 1.6);
      this._cyl(g, 0.07, 0.09, 4.2, x, 2.1, z, std(0xfff3e0, { roughness: 0.7 }), { seg: 8 });
      this._sphere(g, 0.14, x, 4.26, z, std(PAL.gold, { metalness: 0.6, roughness: 0.3 }));
      const fg = new THREE.Group(); fg.position.set(x + 0.06, 3.6, z); g.add(fg);
      const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.8), std(flagCols[i], { roughness: 0.75, side: THREE.DoubleSide }));
      fl2.position.x = 0.78; fl2.castShadow = true; fg.add(fl2);
      this.flags.push({ g: fg, ph: i * 1.2 });
    }

    // 햇살 사암 절벽 (북쪽 + 서쪽)
    const rockA = std(0xe3a875, { roughness: 0.95, flatShading: true });
    const rockB = std(0xd08e5c, { roughness: 0.95, flatShading: true });
    const rockC = std(0xf0bd8c, { roughness: 0.92, flatShading: true });
    const rock = (x, y, z, s, mat, sy = 1) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat);
      m.position.set(x, y, z); m.scale.set(1, sy, 1); m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    const northRocks = [[-6.6, 1.6, -27.0, 2.7, rockA], [-3.8, 2.2, -28.0, 2.9, rockB], [-0.7, 3.3, -28.8, 3.3, rockA], [5.0, 3.5, -28.8, 3.5, rockC], [7.9, 2.5, -27.8, 2.9, rockB], [10.4, 1.7, -26.8, 2.5, rockA], [0.7, 5.6, -29.8, 3.1, rockB], [8.6, 5.2, -30.0, 3.1, rockA], [-4.5, 5.4, -29.8, 3.3, rockC], [4.4, 6.0, -30.2, 2.9, rockA], [-8.5, 1.4, -25.6, 2.1, rockB], [11.6, 1.1, -24.6, 1.8, rockB]];
    northRocks.forEach(([x, y, z, s, m]) => rock(x, y - 0.4, z, s, m, 0.85));
    const westRocks = [[-6.0, 1.1, -16.6, 1.9], [-7.0, 1.7, -19.8, 2.3], [-6.4, 1.3, -23.0, 2.0], [-5.1, 0.7, -24.6, 1.3], [-7.8, 2.2, -21.6, 1.9]];
    westRocks.forEach(([x, y, z, s], i) => rock(x, y - 0.3, z, s, i % 2 ? rockA : rockB, 0.85));
    [[8.6, 0.5, -17.4, 1.0], [9.2, 0.5, -21.6, 1.1], [8.4, 0.45, -24.4, 0.9]].forEach(([x, y, z, s], i) => rock(x, y - 0.2, z, s, i % 2 ? rockB : rockA, 0.7));
    // 관목
    [[-5.2, -17.4], [8.0, -19.4], [-4.8, -21.0], [7.6, -24.6], [10.4, -16.6]].forEach(([x, z], i) => {
      this._sphere(g, 0.5, x, 0.36, z, std(i % 2 ? PAL.leaf : PAL.leaf2, { roughness: 0.9 }), { sy: 0.72 });
      this._sphere(g, 0.36, x + 0.4, 0.3, z + 0.2, std(PAL.leaf3, { roughness: 0.9 }), { sy: 0.72 });
    });

    // 아레나 안내 아치 (북쪽)
    const M = { x: 2, z: -26.8 };
    const woodD = std(PAL.woodDark, { roughness: 0.85 });
    const wood = std(PAL.wood, { roughness: 0.8 });
    this._box(g, 0.44, 3.4, 0.44, M.x - 2.0, 1.7, M.z, woodD);
    this._box(g, 0.44, 3.4, 0.44, M.x + 2.0, 1.7, M.z, woodD);
    this._box(g, 4.9, 0.46, 0.5, M.x, 3.6, M.z, wood);
    this._box(g, 0.2, 1.0, 0.2, M.x - 1.2, 3.25, M.z, woodD, { rz: 0.75 });
    this._box(g, 0.2, 1.0, 0.2, M.x + 1.2, 3.25, M.z, woodD, { rz: -0.75 });
    const arenaTex = signTexture([{ text: '보스 아레나 · 경기순환 타이탄', size: 72, color: '#5a2410', weight: 900 }], { pw: 1024, ph: 144, bg: '#ffe6b0', border: '#c8803a', radius: 16, borderW: 8 });
    this._plane(g, 4.4, 0.62, M.x, 3.62, M.z + 0.28, new THREE.MeshBasicMaterial({ map: arenaTex, toneMapped: false }));
    // 입구 페넌트 줄
    for (let i = 0; i < 9; i++) {
      const px = M.x - 1.8 + i * 0.45;
      this._prism(g, 0.3, 0.36, 0.04, std(flagCols[i % 4], { roughness: 0.75, side: THREE.DoubleSide }), px, 2.82, M.z + 0.26);
    }
  }

  // ── 중앙 광장 · 분수 · 시세나무 · 소품 ────────────────────────────────
  _buildPlazaAndProps() {
    const g = this.root;
    // ── 분수 ──
    const F = LAYOUT.fountain;
    const stoneM = std(0xf0e6d2, { roughness: 0.85 });
    const stoneM2 = std(0xd8ccb4, { roughness: 0.88 });
    this._cyl(g, 1.62, 1.72, 0.16, F.x, 0.08, F.z, stoneM2, { seg: 28 });
    this._cyl(g, 1.5, 1.56, 0.46, F.x, 0.38, F.z, stoneM, { seg: 28 });
    this._cyl(g, 1.3, 1.3, 0.08, F.x, 0.6, F.z, std(0x8a8478, { roughness: 0.8 }), { seg: 28 });
    const fwMat = new THREE.MeshStandardMaterial({ color: 0x6fd8f0, roughness: 0.2, metalness: 0.1, transparent: true, opacity: 0.9, emissive: 0x3fb8d8, emissiveIntensity: 0.25 });
    this.fountainWater = this._cyl(g, 1.28, 1.28, 0.04, F.x, 0.63, F.z, fwMat, { seg: 28, cast: false });
    this._cyl(g, 0.34, 0.44, 1.15, F.x, 1.12, F.z, stoneM, { seg: 16 });
    this._cyl(g, 0.72, 0.5, 0.14, F.x, 1.72, F.z, stoneM2, { seg: 20 });
    this._cyl(g, 0.56, 0.56, 0.08, F.x, 1.8, F.z, std(0x7fd8f0, { roughness: 0.25, transparent: true, opacity: 0.85 }), { seg: 20, cast: false });
    this._cyl(g, 0.14, 0.2, 0.72, F.x, 2.2, F.z, stoneM, { seg: 12 });
    // 꼭대기 황금 코인 (회전)
    const topCoin = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), std(PAL.gold, { metalness: 0.75, roughness: 0.25, emissive: 0x6a4a08, emissiveIntensity: 0.4 }));
    topCoin.rotation.x = Math.PI / 2; topCoin.position.set(F.x, 2.86, F.z); topCoin.castShadow = true; g.add(topCoin);
    this.fountainCoin = topCoin;
    this._halo(g, F.x, 2.86, F.z, 2.2, 0xffe08a, 0.4);
    // 물줄기 기둥 (반투명 실린더) + 물보라
    const jetMat = new THREE.MeshBasicMaterial({ color: 0xd6f6ff, transparent: true, opacity: 0.55, toneMapped: false });
    this.fountainJets = [];
    for (let i = 0; i < 4; i++) {
      const a = i * TAU / 4 + 0.6;
      const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.0, 8, 1, true), jetMat);
      jet.position.set(F.x + Math.cos(a) * 0.52, 2.2, F.z + Math.sin(a) * 0.52); jet.rotation.z = Math.cos(a) * 0.5; jet.rotation.x = -Math.sin(a) * 0.5;
      g.add(jet); this.fountainJets.push(jet);
    }
    this.fountainTop = new THREE.Vector3(F.x, 2.3, F.z);

    // ── 시세나무 (벚꽃빛 + 황금 열매) ──
    const T = LAYOUT.tree;
    const trunk = std(PAL.trunk, { roughness: 0.9 });
    this._cyl(g, 1.05, 1.15, 0.24, T.x, 0.12, T.z, std(0xe8dcc4, { roughness: 0.9 }), { seg: 20 });
    this._cyl(g, 0.3, 0.5, 3.4, T.x, 1.8, T.z, trunk, { seg: 10 });
    [[-0.7, 3.0, 0.2, 0.6], [0.6, 3.1, -0.2, -0.5], [0.15, 3.3, 0.55, 0.2]].forEach(([ox, y, oz, rz]) => this._cyl(g, 0.12, 0.2, 1.7, T.x + ox, y, T.z + oz, trunk, { rz, seg: 8 }));
    const leafMats = [std(0x6fcf5e, { roughness: 0.85, flatShading: true }), std(0xffa9c4, { roughness: 0.85, flatShading: true }), std(0x8fdc6a, { roughness: 0.85, flatShading: true }), std(0xffc2d6, { roughness: 0.85, flatShading: true })];
    const canopySpots = [[0, 5.0, 0, 1.7], [-1.25, 4.5, 0.3, 1.25], [1.2, 4.6, -0.2, 1.3], [0.3, 4.4, 1.15, 1.15], [-0.4, 4.4, -1.15, 1.2], [0.2, 6.0, 0.1, 1.2], [-0.9, 5.5, -0.6, 1.0], [0.9, 5.5, 0.6, 1.0], [1.3, 4.1, 0.8, 0.85], [-1.3, 4.0, -0.7, 0.85]];
    canopySpots.forEach(([ox, y, oz, r], i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMats[i % 4]);
      m.position.set(T.x + ox, y, T.z + oz); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    // 반짝이는 시세 열매 (금화 · 청록 · 분홍)
    const fruitMats = [glowMat(0xffd24d, 1.3), glowMat(0x4fe0c8, 1.1), glowMat(0xff8fb0, 1.1)];
    this.fruits = [];
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, r = 0.7 + (i % 3) * 0.55, y = 4.1 + (i % 5) * 0.42;
      const f = this._sphere(g, 0.12 + (i % 2) * 0.04, T.x + Math.cos(a) * r, y, T.z + Math.sin(a) * r * 0.85, fruitMats[i % 3], { cast: false });
      this.fruits.push({ m: f, ph: i * 0.7, y });
    }
    // 떠 있는 코인
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), std(PAL.gold, { metalness: 0.8, roughness: 0.25, emissive: 0x7a5208, emissiveIntensity: 0.45 }));
    coin.rotation.x = Math.PI / 2; coin.position.set(T.x + 1.5, 4.35, T.z + 1.25); g.add(coin);
    this.coin = coin; this.coinBaseY = 4.35;
    this._halo(g, T.x + 1.5, 4.35, T.z + 1.25, 1.6, 0xffe08a, 0.42);

    // ── 벤치 ──
    const benchAt = (x, z, ry) => {
      const b = new THREE.Group();
      this._box(b, 1.9, 0.1, 0.5, 0, 0.45, 0, std(PAL.wood)); this._box(b, 1.9, 0.45, 0.09, 0, 0.7, -0.22, std(PAL.wood));
      [[-0.8], [0.8]].forEach(([bx]) => this._box(b, 0.1, 0.45, 0.45, bx, 0.22, 0, std(0.6, { roughness: 0.8 }) && std(PAL.woodDark)));
      b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    };
    LAYOUT.bench.forEach((p, i) => benchAt(p.x, p.z, [Math.PI + 0.1, Math.PI - 0.15, Math.PI / 2 + 0.1][i]));

    // ── 시장 노점 2개 (파스텔 어닝) ──
    const stallAt = (x, z, ry, c1, c2) => {
      const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
      const wd = std(PAL.wood, { roughness: 0.8 }), wdD = std(PAL.woodDark, { roughness: 0.85 });
      [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]].forEach(([px, pz]) => this._box(s, 0.1, 1.85, 0.1, px, 0.92, pz, wdD));
      this._box(s, 1.85, 0.5, 1.0, 0, 0.42, 0, wd);
      this._box(s, 1.95, 0.08, 1.1, 0, 0.68, 0, std(PAL.woodLight));
      for (let i = 0; i < 6; i++) this._box(s, 0.34, 0.07, 1.5, -0.85 + i * 0.34, 1.98, 0.05, std(i % 2 ? c1 : c2, { roughness: 0.75 }), { rx: 0.16 });
      this._box(s, 2.1, 0.07, 0.08, 0, 2.06, -0.6, wdD);
      [[-0.5, 0xffd166], [0, 0xff8f6b], [0.5, 0x4fe0c8]].forEach(([ox, c]) => this._sphere(s, 0.13, ox, 0.82, 0.1, glowMat(c, 0.7), { cast: false }));
      this._sphere(s, 0.13, -0.25, 0.82, -0.18, glowMat(0xff9ec4, 0.7), { cast: false });
      this._sphere(s, 0.13, 0.28, 0.82, -0.18, glowMat(0x8fe0ff, 0.7), { cast: false });
      // 작은 어닝 간판
      const tagTex = signTexture([{ text: '개미 마트', size: 80, color: '#5a2a12', weight: 900 }], { pw: 384, ph: 96, bg: '#fff3d0', border: '#d98a3a', radius: 12, borderW: 6 });
      this._plane(s, 1.1, 0.28, 0, 2.26, 0.58, new THREE.MeshBasicMaterial({ map: tagTex, toneMapped: false }));
    };
    stallAt(LAYOUT.stalls[0].x, LAYOUT.stalls[0].z, LAYOUT.stalls[0].ry, 0xff7a6a, 0xfff3d0);
    stallAt(LAYOUT.stalls[1].x, LAYOUT.stalls[1].z, LAYOUT.stalls[1].ry, 0x2bb5a0, 0xffd166);

    // ── 가로등 (밝은 세이지 그린) ──
    const lampPositions = [[-3.4, 3.8], [4.2, 3.8], [6.4, 0.0], [2.6, -8.0], [-2.4, -8.4], [17.6, -2.6], [8.6, -1.2], [-12.8, 1.2], [-6.6, -8.0], [-1.6, -10.2], [6.4, -10.6], [-12.6, -10.4]];
    const postMat = std(0x3f7a6a, { metalness: 0.3, roughness: 0.5 });
    lampPositions.forEach(([x, z], i) => {
      this._cyl(g, 0.06, 0.1, 2.7, x, 1.35, z, postMat, { seg: 8 });
      this._cyl(g, 0.17, 0.22, 0.14, x, 0.07, z, postMat, { seg: 8 });
      this._box(g, 0.5, 0.06, 0.06, x + 0.2, 2.72, z, postMat, { cast: false });
      this._sphere(g, 0.2, x + 0.42, 2.56, z, glowMat(0xfff3c8, 1.1), { cast: false, sy: 1.2 });
      this._cyl(g, 0.14, 0.22, 0.1, x + 0.42, 2.82, z, postMat, { cast: false });
      this.flickers.push({ mat: null, light: null, noop: true });
    });

    // ── 알록달록 페넌트 줄 (광장 위) ──
    const poleM = std(0xfff3e0, { roughness: 0.7 });
    const pA = { x: -5.4, z: 4.6 }, pB = { x: 6.0, z: 4.2 };
    this._cyl(g, 0.07, 0.1, 4.4, pA.x, 2.2, pA.z, poleM, { seg: 8 });
    this._cyl(g, 0.07, 0.1, 4.4, pB.x, 2.2, pB.z, poleM, { seg: 8 });
    [pA, pB].forEach(p => this._sphere(g, 0.16, p.x, 4.5, p.z, std(PAL.gold, { metalness: 0.6, roughness: 0.3 })));
    const linePts = [];
    const N_FLAG = 20;
    for (let i = 0; i <= N_FLAG; i++) {
      const t = i / N_FLAG;
      const x = lerp(pA.x, pB.x, t), z = lerp(pA.z, pB.z, t);
      const y = 4.3 - Math.sin(t * Math.PI) * 1.15;
      linePts.push(new THREE.Vector3(x, y, z));
      if (i > 0 && i < N_FLAG) {
        const col = [0xff6a5c, 0xffd166, 0x2bb5a0, 0x4f8fe8, 0xff9ec4][i % 5];
        const tri = this._prism(g, 0.32, 0.42, 0.04, std(col, { roughness: 0.75, side: THREE.DoubleSide }), x, y - 0.44, z);
        tri.rotation.y = Math.atan2(pB.x - pA.x, pB.z - pA.z) + Math.PI / 2;
      }
    }
    const lineGeo = new THREE.BufferGeometry().setFromPoints(linePts);
    g.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0x9a8a70 })));
    // 시세나무 ↔ 분수 위 페넌트 한 줄 더
    const pC = { x: -2.9, z: -2.6 }, pD = { x: 4.6, z: -1.6 };
    for (let i = 1; i < 14; i++) {
      const t = i / 14;
      const x = lerp(pC.x, pD.x, t), z = lerp(pC.z, pD.z, t);
      const y = 4.05 - Math.sin(t * Math.PI) * 0.7;
      const col = [0x4f8fe8, 0xff9ec4, 0xffd166, 0x2bb5a0][i % 4];
      this._prism(g, 0.26, 0.34, 0.04, std(col, { roughness: 0.75, side: THREE.DoubleSide }), x, y - 0.36, z);
    }

    // ── 방향 표지판 ──
    {
      const sp = new THREE.Group(); sp.position.set(0.9, 0, -5.0); g.add(sp);
      this._cyl(sp, 0.07, 0.09, 2.4, 0, 1.2, 0, std(PAL.woodDark));
      const mkSign = (txt, col, y, dx) => {
        const tex = signTexture([{ text: txt, size: 62, color: col, weight: 900 }], { pw: 512, ph: 96, bg: '#fff8e6', border: '#c8803a', radius: 12, borderW: 5 });
        this._plane(sp, 1.7, 0.32, dx, y, 0.06, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
      };
      mkSign('↑ 자유 사냥터 · 보스 아레나', '#b0482a', 2.22, 0.45);
      mkSign('→ 주식 거래소 · 레버 존', '#1a7f8a', 1.86, 0.55);
      mkSign('← 시세 공원', '#3f8a3a', 1.5, -0.45);
      mkSign('↙ 레버가치 HQ 사옥', '#2a5aa0', 1.14, -0.45);
    }

    // ── 배경 파스텔 하우스 (가장자리) ──
    const house = (x, z, w, h, d, ry, wallC, roofC) => {
      const hs = new THREE.Group(); hs.position.set(x, 0, z); hs.rotation.y = ry; g.add(hs);
      this._box(hs, w, h, d, 0, h / 2, 0, std(wallC, { roughness: 0.88 }));
      const slope = Math.atan2(h * 0.42, d / 2 + 0.3), plen = Math.hypot(h * 0.42, d / 2 + 0.4);
      const rm = std(roofC, { roughness: 0.75 });
      const ra = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.16, plen), rm); ra.position.set(0, h + h * 0.21, d / 4 + 0.05); ra.rotation.x = slope; ra.castShadow = true; hs.add(ra);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.16, plen), rm); rb.position.set(0, h + h * 0.21, -d / 4 - 0.05); rb.rotation.x = -slope; rb.castShadow = true; hs.add(rb);
      this._prism(hs, d, h * 0.42, 0.12, std(wallC, { roughness: 0.88 }), -w / 2, h, 0, { ry: Math.PI / 2 });
      this._prism(hs, d, h * 0.42, 0.12, std(wallC, { roughness: 0.88 }), w / 2, h, 0, { ry: Math.PI / 2 });
      const wm = std(0x9fd8f2, { roughness: 0.3, emissive: 0x6fb8de, emissiveIntensity: 0.2 });
      this._plane(hs, 0.55, 0.62, -w * 0.22, h * 0.56, d / 2 + 0.02, wm);
      this._plane(hs, 0.55, 0.62, w * 0.22, h * 0.56, d / 2 + 0.02, wm);
      this._box(hs, 0.5, 1.1, 0.08, 0, 0.55, d / 2 + 0.03, std(PAL.woodDark));
      // 화단
      this._sphere(hs, 0.28, -w * 0.34, 0.3, d / 2 + 0.35, std(PAL.leaf2, { roughness: 0.9 }));
      this._sphere(hs, 0.24, w * 0.36, 0.28, d / 2 + 0.35, std(PAL.leaf, { roughness: 0.9 }));
    };
    house(-16.2, 3.2, 3.2, 2.5, 2.6, 0.55, 0xffe6c8, 0xe0704a);
    house(-14.9, -11.8, 3.0, 2.6, 2.6, 0.25, 0xd8e8f7, 0x4f7fd9);
    house(19.7, 1.8, 3.0, 2.5, 2.6, -0.6, 0xfff0cc, 0xe0704a);
    house(19.9, -13.6, 3.2, 2.4, 2.4, -1.1, 0xd6f0e8, 0x2fa7a0);
    house(11.8, 5.2, 2.6, 2.2, 2.2, 0.15, 0xffe9cf, 0x4f7fd9);
    house(-16.4, -18.8, 2.8, 2.4, 2.4, 0.6, 0xf2e6ff, 0x8a6ad9);

    // 길가 낮은 울타리
    const fenceRun = (x1, z1, x2, z2, n) => {
      const fm = std(0xfff3e0, { roughness: 0.85 });
      const ang = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(x1, x2, t), z = lerp(z1, z2, t);
        this._box(g, 0.1, 0.66, 0.1, x, 0.33, z, fm);
      }
      const len = Math.hypot(x2 - x1, z2 - z1);
      this._box(g, 0.06, 0.09, len, (x1 + x2) / 2, 0.5, (z1 + z2) / 2, fm, { ry: ang, cast: false });
      this._box(g, 0.06, 0.09, len, (x1 + x2) / 2, 380 / 1000, (z1 + z2) / 2, fm, { ry: ang, cast: false });
    };
    fenceRun(-5.6, -5.6, -5.6, -7.4, 2);
    fenceRun(5.6, -5.2, 5.6, -7.4, 2);
    fenceRun(8.6, -6.6, 10.2, -7.6, 2);
  }

  // ── 시세 공원 (광장 서쪽 잔디 공원) ───────────────────────────────────
  _buildPark() {
    const g = this.root;
    const mkTree = (x, z, s = 1, blossom = false) => {
      const t = new THREE.Group(); t.position.set(x, 0, z);
      this._cyl(t, 0.22 * s, 0.36 * s, 2.4 * s, 0, 1.2 * s, 0, std(PAL.trunk, { roughness: 0.9 }), { seg: 9 });
      const mats = blossom
        ? [std(0xffa9c4, { roughness: 0.85, flatShading: true }), std(0xffc2d6, { roughness: 0.85, flatShading: true }), std(0xff96b8, { roughness: 0.85, flatShading: true })]
        : [std(PAL.leaf, { roughness: 0.85, flatShading: true }), std(PAL.leaf2, { roughness: 0.85, flatShading: true }), std(PAL.leaf3, { roughness: 0.85, flatShading: true })];
      [[0, 3.1, 0, 1.25], [-0.85, 2.75, 0.2, 0.92], [0.82, 2.8, -0.15, 0.96], [0.2, 2.7, 0.82, 0.86], [-0.24, 2.7, -0.8, 0.88], [0.1, 3.7, 0.05, 0.85]].forEach(([ox, y, oz, r], i) => {
        const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r * s, 1), mats[i % 3]);
        m.position.set(ox * s, y * s, oz * s); m.castShadow = true; m.receiveShadow = true; t.add(m);
      });
      g.add(t); return t;
    };
    mkTree(-11.8, -3.6, 1.05, true);
    mkTree(-8.4, -4.8, 0.92, false);
    mkTree(-12.8, 0.2, 0.86, false);
    mkTree(-8.0, 0.6, 0.78, true);
    // 화단 (둥근 꽃밭)
    const bedAt = (x, z, r) => {
      this._cyl(g, r, r + 0.06, 0.2, x, 0.1, z, std(0xe8dcc4, { roughness: 0.9 }), { seg: 20 });
      this._cyl(g, r - 0.16, r - 0.16, 0.06, x, 0.22, z, std(0x6aae4e, { roughness: 0.9 }), { seg: 20, cast: false });
      const cols = [0xffd166, 0xff8fb0, 0xffffff, 0x8fe0ff, 0xffa63a];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4, rr = (i % 3 + 1) * r * 0.26;
        this._sphere(g, 0.09, x + Math.cos(a) * rr, 0.34, z + Math.sin(a) * rr, glowMat(cols[i % 5], 0.6), { cast: false });
      }
    };
    bedAt(-10.4, -1.6, 1.05);
    bedAt(-12.4, -1.9, 0.72);
    // 공원 벤치 2개 + 놀이 울타리
    const benchM = std(PAL.wood, { roughness: 0.8 }), benchD = std(PAL.woodDark, { roughness: 0.85 });
    [[-9.6, -2.2, -0.5], [-12.2, 0.9, 0.7]].forEach(([x, z, ry]) => {
      const b = new THREE.Group();
      this._box(b, 1.9, 0.1, 0.5, 0, 0.45, 0, benchM); this._box(b, 1.9, 0.45, 0.09, 0, 0.7, -0.22, benchM);
      [-0.8, 0.8].forEach(bx => this._box(b, 0.1, 0.45, 0.45, bx, 0.22, 0, benchD));
      b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    });
    // 공원 간판
    const parkTex = signTexture([{ text: '시세 공원', size: 92, color: '#2a5a24', weight: 900 }, { text: 'MARKET PARK', size: 34, color: '#5a8a4a', weight: 800 }], { pw: 512, ph: 192, bg: '#f2ffe4', border: '#7ab860', radius: 18, borderW: 8 });
    this._cyl(g, 0.07, 0.09, 1.9, -7.0, 0.95, 0.2, std(PAL.woodDark), { seg: 8 });
    this._plane(g, 1.5, 0.56, -7.0, 1.9, 0.26, new THREE.MeshBasicMaterial({ map: parkTex, toneMapped: false }));
  }

  // ── 레버 키오스크 2개 (광장 + 거래소 앞) ─────────────────────────────
  _buildKiosks() {
    const g = this.root;
    this.levers = [];
    const screenTex = canvasTexture(256, 192, (ctx, w, h) => {
      ctx.fillStyle = '#14283c'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#35c6ea'; ctx.font = `900 34px ${FONT_STACK}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LEVER ZONE', w / 2, 34);
      const cols = ['#3fe08a', '#ffd166', '#ff7a5c'];
      ['1x', '2x', '3x'].forEach((t, i) => {
        ctx.fillStyle = cols[i]; roundRect(ctx, 20 + i * 76, 70, 64, 58, 12); ctx.fill();
        ctx.fillStyle = '#12202e'; ctx.font = `900 34px ${FONT_STACK}`; ctx.fillText(t, 52 + i * 76, 100);
      });
      ctx.fillStyle = '#cfe6ff'; ctx.font = `800 22px ${FONT_STACK}`; ctx.fillText('실시간 주식 · 롱/숏 레버리지', w / 2, 158);
    });
    const mkKiosk = (x, z, ry, title, accent) => {
      const k = new THREE.Group(); k.position.set(x, 0, z); k.rotation.y = ry; g.add(k);
      const bodyM = std(0xfff3e0, { roughness: 0.8 });
      const accM = std(accent, { roughness: 0.7 });
      this._box(k, 1.1, 0.86, 0.72, 0, 0.43, 0, bodyM);
      this._box(k, 1.18, 0.14, 0.8, 0, 0.92, 0, accM);
      this._box(k, 1.0, 0.72, 0.14, 0, 1.36, -0.2, std(0x243244, { roughness: 0.6 }));
      this._plane(k, 0.88, 0.6, 0, 1.36, -0.12, new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }));
      // 작은 루프 지붕 + 간판
      this._cyl(k, 0.86, 0.86, 0.08, 0, 1.86, -0.15, accM, { seg: 16 });
      const tTex = signTexture([{ text: title, size: 74, color: '#ffffff', weight: 900 }], { pw: 512, ph: 112, bg: accent === 0xff7a5c ? '#e0603f' : '#1f8f99', border: '#ffe6a8', radius: 14, borderW: 6 });
      this._plane(k, 1.5, 0.34, 0, 1.86, 0.72, new THREE.MeshBasicMaterial({ map: tTex, toneMapped: false }));
      // 레버 (손잡이) — 좌우로 흔들림
      const lv = new THREE.Group(); lv.position.set(0.38, 0.98, 0.18); k.add(lv);
      this._cyl(lv, 0.04, 0.05, 0.5, 0, 0.24, 0, std(PAL.ironLight, { metalness: 0.6, roughness: 0.3 }), { seg: 8 });
      this._sphere(lv, 0.12, 0, 0.5, 0, std(0xff5a4c, { roughness: 0.4 }));
      this.levers.push({ g: lv, ph: this.levers.length * 1.7 });
      // 1x 2x 3x 버튼 장식
      [0x3fe08a, 0xffd166, 0xff7a5c].forEach((c, i) => this._box(k, 0.16, 0.1, 0.08, -0.32 + i * 0.22, 0.72, 0.39, std(c, { roughness: 0.5, emissive: c, emissiveIntensity: 0.25 })));
    };
    mkKiosk(LAYOUT.kioskPlaza.x, LAYOUT.kioskPlaza.z, -0.5, '레버 트레이딩 1x·2x·3x', 0x1f8f99);
    mkKiosk(LAYOUT.lever.x, LAYOUT.lever.z, 0.2, '레버 존 · 주식 거래소', 0xff7a5c);
  }

  // ── CHARACTERS ──────────────────────────────────────────────────────
  _makeAnt(opts = {}) {
    const s = opts.scale ?? 1;
    const root = new THREE.Group();
    const skin = std(opts.skin ?? 0xc97a35, { roughness: 0.58 });
    const skinDark = std(opts.skinDark ?? 0x8a4f1e, { roughness: 0.62 });
    const outfit = std(opts.outfit ?? 0x25837f, { roughness: 0.62 });
    const outfitDark = std(opts.outfitDark ?? 0x1a5f5d, { roughness: 0.65 });
    const cream = std(0xffe9c4, { roughness: 0.72 });
    const black = new THREE.MeshStandardMaterial({ color: 0x12141c, roughness: 0.22, metalness: 0.25 });
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });
    const flashMats = [skin, skinDark, outfit, outfitDark, cream];

    const legGeo = new THREE.CapsuleGeometry(0.115, 0.26, 4, 8);
    const mkLeg = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.2, 0.42, 0);
      const m = new THREE.Mesh(legGeo, skinDark); m.position.y = -0.22; m.castShadow = true; p.add(m);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), outfitDark); foot.scale.set(1, 0.6, 1.5); foot.position.set(0, -0.4, 0.08); foot.castShadow = true; p.add(foot);
      root.add(p); return p;
    };
    const legL = mkLeg(-1), legR = mkLeg(1);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), outfit); torso.scale.set(1, 1.12, 0.9); torso.position.y = 0.92; torso.castShadow = true; root.add(torso);
    const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), cream); bellyPatch.scale.set(0.85, 1.0, 0.55); bellyPatch.position.set(0, 0.9, 0.26); root.add(bellyPatch);
    const armGeo = new THREE.CapsuleGeometry(0.095, 0.24, 4, 8);
    const mkArm = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.44, 1.1, 0.02);
      const m = new THREE.Mesh(armGeo, skin); m.position.y = -0.18; m.castShadow = true; p.add(m);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), cream); hand.position.y = -0.36; hand.castShadow = true; p.add(hand);
      p.rotation.z = sx * 0.26; root.add(p); return p;
    };
    const armL = mkArm(-1), armR = mkArm(1);
    const head = new THREE.Group(); head.position.y = 1.62; root.add(head);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), skin); headMesh.scale.set(1, 0.94, 0.96); headMesh.castShadow = true; head.add(headMesh);
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cream); muzzle.scale.set(1, 0.72, 0.5); muzzle.position.set(0, -0.14, 0.4); head.add(muzzle);
    [-1, 1].forEach(sx => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), black); eye.position.set(sx * 0.19, 0.07, 0.4); head.add(eye);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), white); hl.position.set(sx * 0.19 + 0.045, 0.125, 0.51); head.add(hl);
    });
    const mkAnt = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.16, 0.42, 0.02);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.56, 6), skinDark); stalk.position.y = 0.26; p.add(stalk);
      const bulbMat = glowMat(opts.antennaGlow ?? 0x6ff2ff, 1.4);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat); bulb.position.y = 0.58; bulb.castShadow = true; p.add(bulb);
      p.rotation.z = sx * -0.42; p.rotation.x = -0.22; head.add(p);
      return p;
    };
    const antL = mkAnt(-1), antR = mkAnt(1);
    const pack = new THREE.Group(); pack.position.set(0, 1.02, -0.4); root.add(pack);
    const packBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.28), outfitDark); packBox.castShadow = true; pack.add(packBox);
    const packStrap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), std(PAL.brass, { metalness: 0.6, roughness: 0.4 })); packStrap.position.y = 0.12; pack.add(packStrap);
    this._box(pack, 0.09, 0.62, 0.09, 0.1, 0.48, 0.02, std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    this._box(pack, 0.24, 0.14, 0.08, 0.1, 0.8, 0.02, std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    if (opts.hat === 'cap') {
      const capM = std(opts.capColor ?? 0x2b5fb8, { roughness: 0.6 });
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.4, 0.26, 16), capM); cap.position.y = 0.42; head.add(cap);
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.36), capM); brim.position.set(0, 0.34, 0.42); head.add(brim);
      const badge = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), std(PAL.brass, { metalness: 0.8, roughness: 0.25 })); badge.rotation.x = Math.PI / 2; badge.position.set(0, 0.44, 0.4); head.add(badge);
    }
    if (opts.hat === 'hardhat') {
      const hh = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 10, 0, TAU, 0, Math.PI / 2), std(0xffd166, { roughness: 0.5 })); hh.position.y = 0.18; hh.scale.y = 0.72; head.add(hh);
      const hbrim = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.52, 0.05, 20), std(0xf2b93d, { roughness: 0.5 })); hbrim.position.y = 0.19; head.add(hbrim);
    }
    if (opts.goggles) {
      [-1, 1].forEach(sx => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.035, 8, 18), std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
        ring.position.set(sx * 0.17, 0.36, 0.36); ring.rotation.x = -0.4; head.add(ring);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), glowMat(0x6ff2ff, 1.0)); lens.position.set(sx * 0.17, 0.36, 0.39); lens.rotation.x = -0.4; head.add(lens);
      });
    }
    if (opts.scarf) {
      const sc = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.09, 8, 20), std(opts.scarf, { roughness: 0.7 })); sc.rotation.x = Math.PI / 2; sc.position.set(0, 1.28, 0); root.add(sc);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.36, 0.08), std(opts.scarf, { roughness: 0.7 })); tail.position.set(0.3, 1.12, -0.22); tail.rotation.z = 0.3; root.add(tail);
    }
    if (opts.weapon === 'wrench') {
      const w = new THREE.Group(); w.position.set(0, -0.38, 0.06); armR.add(w);
      const wm = std(PAL.brass, { metalness: 0.75, roughness: 0.3 });
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.9, 8), wm); h.position.y = 0.25; h.castShadow = true; w.add(h);
      const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.12), wm); jaw.position.y = 0.74; jaw.castShadow = true; w.add(jaw);
      const jaw2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.22, 0.12), wm); jaw2.position.set(-0.13, 0.88, 0); w.add(jaw2);
      w.rotation.x = 0.5; w.rotation.z = -0.2;
      root.userData.weapon = w;
    }
    if (opts.tickets) {
      const tk = new THREE.Group(); tk.position.set(0.1, -0.44, 0.12); armR.add(tk);
      const tm = new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffd18b, emissiveIntensity: 0.5, roughness: 0.6, side: THREE.DoubleSide });
      [-0.06, 0.06].forEach((ox, i) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.32), tm); p.position.set(ox, 0.1 + i * 0.05, 0.05 + i * 0.02); p.rotation.set(-0.3, 0.2, (i ? 1 : -1) * 0.18); tk.add(p);
      });
    }
    if (opts.lantern) {
      const l = new THREE.Group(); l.position.set(-0.36, 0.1, 0.16); root.add(l);
      this._cyl(l, 0.02, 0.02, 0.5, 0, 0.2, 0, std(PAL.ironDark), { cast: false });
      this._sphere(l, 0.11, 0, -0.08, 0, glowMat(0xffd18b, 1.6), { cast: false });
      this._halo(l, 0, -0.08, 0, 1.0, 0xffd18b, 0.45);
      l.rotation.z = 0.2;
    }
    root.scale.setScalar(s);
    return { root, head, antL, antR, armL, armR, legL, legR, torso, pack, flashMats, weapon: root.userData.weapon || null };
  }

  _buildCharacters() {
    // HERO
    const hero = this._makeAnt({ scale: 0.95, skin: 0xc97a35, skinDark: 0x8a4f1e, outfit: 0x1fa39a, outfitDark: 0x14756f, hat: 'hardhat', goggles: true, weapon: 'wrench', antennaGlow: 0x6ff2ff });
    hero.root.position.set(LAYOUT.start.x, 0, LAYOUT.start.z);
    this.root.add(hero.root);
    this.hero = hero;
    this.heroRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.05, 8, 32), new THREE.MeshBasicMaterial({ color: 0x1fb6d8, transparent: true, opacity: 0.8, toneMapped: false }));
    this.heroRing.rotation.x = Math.PI / 2; this.heroRing.position.y = 0.05; this.root.add(this.heroRing);
    this.afterimages = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24), new THREE.MeshBasicMaterial({ color: 0x35c6ea, transparent: true, opacity: 0, toneMapped: false }));
      m.rotation.x = Math.PI / 2; m.visible = false; this.root.add(m);
      this.afterimages.push({ mesh: m, life: 0 });
    }

    // NPC 단추 (광장 안내원)
    const danchu = this._makeAnt({ scale: 0.98, skin: 0xb56b2c, skinDark: 0x7c4518, outfit: 0x2b5fb8, outfitDark: 0x1f468a, hat: 'cap', capColor: 0x2b5fb8, tickets: true, scarf: 0xffd166, antennaGlow: 0xffd166 });
    danchu.root.position.set(LAYOUT.npc.x, 0, LAYOUT.npc.z);
    danchu.root.rotation.y = -0.5;
    this.root.add(danchu.root);
    this.danchu = danchu;

    // Companion 보리
    const bori = this._makeAnt({ scale: 0.62, skin: 0xd08a45, skinDark: 0x92541f, outfit: 0x2f8f6e, outfitDark: 0x1f6b50, scarf: 0x2bb5a0, lantern: true, antennaGlow: 0x75ddba });
    bori.root.position.set(LAYOUT.start.x + 1.1, 0, LAYOUT.start.z + 0.9);
    this.root.add(bori.root);
    this.bori = bori;

    // 솔잎 (광장 친구 · 기록원)
    const solip = this._makeAnt({ scale: 0.88, skin: 0xd18f4a, skinDark: 0x8f5620, outfit: 0x2f9a8c, outfitDark: 0x1f6e64, scarf: 0x75ddba, antennaGlow: 0x75ddba });
    solip.root.position.set(LAYOUT.solip.x, 0, LAYOUT.solip.z);
    solip.root.rotation.y = 2.2;
    this.root.add(solip.root);
    this.solip = solip;

    // 광장을 돌아다니는 개미들
    this.villagers = [];
    const vSpecs = [
      { cx: 0.5, cz: 0.2, r: 2.9, sp: 0.55, ph: 0.3, o: { skin: 0xbf7a3c, skinDark: 0x80491c, outfit: 0x8a5cc2, outfitDark: 0x64428f, antennaGlow: 0xff9ec4 }, sc: 0.72 },
      { cx: 1.2, cz: -0.4, r: 2.4, sp: 0.72, ph: 2.1, o: { skin: 0xb06b30, skinDark: 0x74421a, outfit: 0xe08a3a, outfitDark: 0xa86424, antennaGlow: 0xffd166, scarf: 0xffd166 }, sc: 0.68 },
      { cx: 9.2, cz: -3.6, r: 2.0, sp: 0.6, ph: 1.2, o: { skin: 0xc98548, skinDark: 0x8a5622, outfit: 0x3f7fd9, outfitDark: 0x2b5aa8, antennaGlow: 0x9fe4ff }, sc: 0.7 },
      { cx: 12.2, cz: -6.2, r: 2.2, sp: 0.5, ph: 4.1, o: { skin: 0xb87738, skinDark: 0x7c4c1c, outfit: 0x2bb5a0, outfitDark: 0x1f8576, antennaGlow: 0x75ddba, hat: 'cap', capColor: 0xe0603f }, sc: 0.7 },
      { cx: -7.6, cz: 1.6, r: 1.8, sp: 0.45, ph: 3.0, o: { skin: 0xc27f40, skinDark: 0x82501e, outfit: 0xe06a8a, outfitDark: 0xa84a64, antennaGlow: 0xffb0c8 }, sc: 0.68 },
      { cx: -8.6, cz: -9.0, r: 2.0, sp: 0.55, ph: 5.2, o: { skin: 0xba7436, skinDark: 0x7e4a1a, outfit: 0x4a6ad0, outfitDark: 0x334f9e, antennaGlow: 0x9fe4ff, scarf: 0x4a6ad0 }, sc: 0.7 },
      { cx: -0.6, cz: -7.6, r: 2.0, sp: 0.65, ph: 0.9, o: { skin: 0xc57f3e, skinDark: 0x84501f, outfit: 0x3f9a4e, outfitDark: 0x2c7238, antennaGlow: 0xb8ff9a }, sc: 0.7 },
      { cx: 4.2, cz: -3.6, r: 2.2, sp: 0.6, ph: 2.8, o: { skin: 0xb87034, skinDark: 0x7c4818, outfit: 0xffa63a, outfitDark: 0xc47a22, antennaGlow: 0xffe08a }, sc: 0.68 },
    ];
    vSpecs.forEach(v => {
      const ant = this._makeAnt({ ...v.o, scale: v.sc });
      this.root.add(ant.root);
      this.villagers.push({ ant, cx: v.cx, cz: v.cz, r: v.r, speed: v.sp, ph: v.ph });
    });
  }

  // ── 보스: 경기순환 타이탄 (항상 아레나에 서 있음) ────────────────────
  _buildBoss() {
    const b = new THREE.Group(); b.position.set(LAYOUT.bossHome.x, 0.2, LAYOUT.bossHome.z);
    b.visible = true; this.root.add(b); this.bossGroup = b;
    const iron = std(0xc98a48, { roughness: 0.5, metalness: 0.45 });     // 구릿빛
    const ironD = std(0x9a6630, { roughness: 0.55, metalness: 0.4 });
    const ironL = std(0xe6b26a, { roughness: 0.45, metalness: 0.45 });
    const brass = std(0xf5c84f, { metalness: 0.75, roughness: 0.3 });
    const flashMats = [iron, ironD, ironL, brass];

    [-1.25, 1.25].forEach(sx => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.24, 10, 22), ironD);
      wheel.position.set(sx, 0.85, 0); wheel.rotation.y = Math.PI / 2; wheel.castShadow = true; b.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), brass); hub.position.set(sx, 0.85, 0); hub.rotation.z = Math.PI / 2; b.add(hub);
      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.14), ironL); spoke.position.set(sx, 0.85, 0); spoke.rotation.x = i * Math.PI / 3; b.add(spoke);
      }
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 1.75), iron); chassis.position.y = 1.95; chassis.castShadow = true; b.add(chassis);
    const trimT = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 1.87), brass); trimT.position.y = 2.6; b.add(trimT);
    const trimB = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 1.87), brass); trimB.position.y = 1.3; b.add(trimB);
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 0.16), ironL); plate.position.set(0, 1.95, 0.9); b.add(plate);
    this.bossCoreMat = glowMat(0xff7a3c, 2.2);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), this.bossCoreMat); core.position.set(0, 1.95, 1.02); b.add(core);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 24), ironD); coreRing.position.set(0, 1.95, 1.0); b.add(coreRing);
    this.bossCoreHalo = this._halo(b, 0, 1.95, 1.15, 2.8, 0xff9a4a, 0.45);
    // 경기순환 다이얼 (뱅글뱅글)
    const dial = new THREE.Group(); dial.position.set(0, 1.95, 1.1); b.add(dial);
    const dialRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.05, 6, 28), brass); dial.add(dialRing);
    const dialHand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.06), brass); dialHand.position.y = 0.24; dial.add(dialHand);
    this.bossDial = dial; this.bossDialHand = dialHand;
    // rivets
    [[-0.7, 2.3], [0.7, 2.3], [-0.7, 1.6], [0.7, 1.6]].forEach(([x, y]) => {
      const r = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), brass); r.position.set(x, y, 0.99); b.add(r);
    });
    const head = new THREE.Group(); head.position.y = 3.05; b.add(head); this.bossHead = head;
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.85), ironD); helm.castShadow = true; head.add(helm);
    const visorMat = glowMat(0x35d6ff, 2.2);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.08), visorMat); visor.position.set(0, 0.02, 0.44); head.add(visor);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.9), brass); crest.position.y = 0.44; head.add(crest);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 10), ironD); stack.position.set(-0.7, 3.0, -0.55); b.add(stack);
    this.bossSteamLocal = new THREE.Vector3(-0.7, 3.4, -0.55);
    const mkArmB = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 1.5, 2.5, 0);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), iron); sh.castShadow = true; p.add(sh);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), brass); sp.position.set(sx * 0.3, 0.25, 0.25); p.add(sp);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 10), ironL); upper.position.set(sx * 0.45, -0.35, 0); upper.rotation.z = -sx * 0.45; upper.castShadow = true; p.add(upper);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.62), iron); fore.position.set(sx * 0.82, -1.05, 0); fore.castShadow = true; p.add(fore);
      const wh = new THREE.Group(); wh.position.set(sx * 0.82, -1.8, 0); p.add(wh);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.2, 10, 20), ironD); ring.rotation.y = Math.PI / 2; ring.castShadow = true; wh.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 10), brass); hub.rotation.z = Math.PI / 2; wh.add(hub);
      for (let i = 0; i < 3; i++) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), ironL); sp2.rotation.x = i * Math.PI / 3; wh.add(sp2); }
      b.add(p); return p;
    };
    this.bossArmL = mkArmB(-1); this.bossArmR = mkArmB(1);
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.2), ironD); back.position.set(0, 1.95, -0.95); b.add(back);
    this.boss = {
      group: b, flashMats, visorMat,
      state: 'idle', introT: 0, deadT: 0, castT: 0, slamT: 0, hitT: 0,
    };
  }

  // ── 몹 모델 ─────────────────────────────────────────────────────────
  _makeMobView(type) {
    const root = new THREE.Group();
    const parts = {};
    if (type === 'slime') {
      const bodyMat = std(0x5fd06a, { roughness: 0.45, transparent: true, opacity: 0.94 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 14), bodyMat); body.scale.set(1, 0.74, 1); body.position.y = 0.42; body.castShadow = true; root.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), std(0xbaf5b8, { roughness: 0.5 })); belly.scale.set(1, 0.5, 1); belly.position.y = 0.2; root.add(belly);
      [-1, 1].forEach(sx => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), basic(0x14202a)); eye.position.set(sx * 0.2, 0.5, 0.42); root.add(eye);
        const hl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), basic(0xffffff)); hl.position.set(sx * 0.2 + 0.04, 0.54, 0.51); root.add(hl);
        const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), basic(0x0e2a16)); brow.position.set(sx * 0.2, 0.65, 0.44); brow.rotation.z = sx * -0.4; root.add(brow);
      });
      // 위기 경고 화살표 (하락 표시)
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), std(0xff6a5c, { roughness: 0.5 })); tail.position.set(0, 0.95, -0.1); tail.rotation.x = Math.PI; root.add(tail);
      parts.body = body; parts.bodyMat = bodyMat;
    } else if (type === 'bot') {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), std(0x5f8fe0, { roughness: 0.4, metalness: 0.35 })); body.position.y = 1.05; body.castShadow = true; root.add(body);
      const eyeMat = glowMat(0xff5a4c, 1.8);
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), eyeMat); eye.position.set(0, 1.08, 0.36); root.add(eye);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 22), std(0xdfe9ff, { roughness: 0.4 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.82; root.add(ring);
      const rotor = new THREE.Group(); rotor.position.y = 1.58; root.add(rotor);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.14), std(0x9fb4d4, { roughness: 0.5 })); rotor.add(blade);
      const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 1.15), std(0x9fb4d4, { roughness: 0.5 })); rotor.add(blade2);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.24, 6), std(0x7a8aa8)); mast.position.y = 1.42; root.add(mast);
      // 다운 화살표 안테나
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 6), std(0xff5a4c, { roughness: 0.5 })); arrow.position.set(0.4, 1.42, 0); arrow.rotation.z = 0.5; root.add(arrow);
      parts.body = body; parts.rotor = rotor; parts.eyeMat = eyeMat;
    } else { // bear
      const fur = std(0x9a6b45, { roughness: 0.85 });
      const furD = std(0x7a4f2e, { roughness: 0.85 });
      const snout = std(0xe8c79a, { roughness: 0.8 });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 12), fur); body.scale.set(1, 1.06, 0.9); body.position.y = 0.72; body.castShadow = true; root.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), fur); head.position.set(0, 1.32, 0.18); head.castShadow = true; root.add(head);
      [-1, 1].forEach(sx => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), furD); ear.position.set(sx * 0.28, 1.6, 0.1); root.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), basic(0x1a1410)); eye.position.set(sx * 0.14, 1.38, 0.5); root.add(eye);
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.15, 0.24, 4, 8), furD); leg.position.set(sx * 0.26, 0.24, 0.06); leg.castShadow = true; root.add(leg);
        parts[sx < 0 ? 'legL' : 'legR'] = leg;
      });
      const sn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), snout); sn.scale.set(1, 0.8, 0.8); sn.position.set(0, 1.26, 0.46); root.add(sn);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), basic(0x2a1c14)); nose.position.set(0, 1.3, 0.6); root.add(nose);
      // 등에 하락 화살표
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.38, 6), std(0xff5a4c, { roughness: 0.5 })); arrow.position.set(0, 1.34, -0.28); arrow.rotation.x = -0.5; root.add(arrow);
      parts.body = body;
    }
    // 체력바 (월드 공간)
    const bar = new THREE.Group();
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.12), basic(0x1a2430, { transparent: true, opacity: 0.8 }));
    const fillMat = basic(0x4fe07a, { transparent: true, opacity: 0.95 });
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.07), fillMat); fill.position.z = 0.01;
    bar.add(bg); bar.add(fill); bar.visible = false; this.root.add(bar);
    return { root, parts, bar, fill, fillMat };
  }
  syncMobs(mobs) {
    const seen = new Set();
    for (const m of mobs) {
      seen.add(m.id);
      let v = this.mobViews.get(m.id);
      if (!v) { v = this._makeMobView(m.type); this.root.add(v.root); this.mobViews.set(m.id, v); v.dieT = 0; v.flash = 0; }
      const R = v.root;
      R.position.x = m.x; R.position.z = m.z;
      let dr = m.facing - R.rotation.y; while (dr > Math.PI) dr -= TAU; while (dr < -Math.PI) dr += TAU;
      R.rotation.y += dr * 0.2;
      const dead = m.dead;
      R.visible = !dead || m.deadT < 0.6;
      if (dead) {
        const k = clamp(m.deadT / 0.6, 0, 1);
        R.scale.setScalar(Math.max(0.01, 1 - k));
        R.position.y = -k * 0.4;
      } else {
        R.scale.setScalar(1);
        R.position.y = 0;
      }
      // hit flash
      if (m.hitT > 0) v.flash = m.hitT;
      v.flash = Math.max(0, v.flash - 0.016);
      const t = this.time;
      if (m.type === 'slime') {
        const sq = 1 + Math.sin(t * 5 + (m.id || 0)) * 0.08;
        v.parts.body.scale.set(1 / sq, 0.74 * sq, 1 / sq);
        R.position.y = Math.abs(Math.sin(t * 5 + (m.id || 0))) * 0.12;
      } else if (m.type === 'bot') {
        v.parts.rotor.rotation.y = t * 16;
        R.position.y = 0.1 + Math.sin(t * 3 + (m.id || 0)) * 0.1;
      } else {
        const sw = (m.moving ? Math.sin(t * 9 + m.id) : 0) * 0.5;
        if (v.parts.legL) { v.parts.legL.rotation.x = sw; v.parts.legR.rotation.x = -sw; }
        R.position.y = m.moving ? Math.abs(Math.sin(t * 9 + m.id)) * 0.05 : 0;
      }
      if (v.parts.bodyMat) {
        const f = clamp(v.flash * 6, 0, 1);
        v.parts.bodyMat.emissive.setHex(0xffffff); v.parts.bodyMat.emissiveIntensity = f * 0.8;
      }
      // hp bar
      const ratio = clamp(m.hp / m.hpMax, 0, 1);
      v.bar.visible = !dead && m.hp < m.hpMax && m.hp > 0;
      if (v.bar.visible) {
        const topY = m.type === 'bear' ? 1.95 : m.type === 'bot' ? 1.95 : 1.35;
        v.bar.position.set(m.x, topY, m.z);
        v.bar.quaternion.copy(this.camera.quaternion);
        v.fill.scale.x = Math.max(0.001, ratio);
        v.fill.position.x = -0.47 * (1 - ratio);
        v.fillMat.color.setHex(ratio > 0.5 ? 0x4fe07a : ratio > 0.25 ? 0xffd166 : 0xff5a4c);
      }
    }
    for (const [id, v] of this.mobViews) {
      if (!seen.has(id)) { this.root.remove(v.root); this.root.remove(v.bar); this.mobViews.delete(id); }
    }
  }

  // ── PARTICLES (꽃잎 · 반짝이 · 김) ──────────────────────────────────
  _buildParticles() {
    this.steam = [];
    for (let i = 0; i < 34; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const s = new THREE.Sprite(mat); s.visible = false; this.root.add(s);
      this.steam.push({ sprite: s, life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.4, s1: 1.4, a: 0.5 });
    }
    this.bossSteamTimer = 0;

    // 꽃잎 (분홍·흰색)
    const PN = 70;
    const pGeo = new THREE.BufferGeometry();
    const pp = new Float32Array(PN * 3), pc = new Float32Array(PN * 3);
    this.petalData = [];
    for (let i = 0; i < PN; i++) {
      const x = -15 + Math.random() * 35, z = -27 + Math.random() * 32;
      this.petalData.push({ x, z, y: 1.5 + Math.random() * 6, ph: Math.random() * TAU, sp: 0.25 + Math.random() * 0.5, r: 0.6 + Math.random() * 1.8 });
      const pink = Math.random() > 0.4;
      pc[i * 3] = 1; pc[i * 3 + 1] = pink ? 0.72 + Math.random() * 0.12 : 0.92; pc[i * 3 + 2] = pink ? 0.82 : 1.0;
      pp[i * 3] = x; pp[i * 3 + 1] = 2; pp[i * 3 + 2] = z;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pp, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pc, 3));
    this.petalGeo = pGeo;
    this.root.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ size: 0.2, vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false, map: this.glowTex })));

    // 반짝이 (금빛·하늘빛)
    const SN2 = 46;
    const sGeo = new THREE.BufferGeometry();
    const sp = new Float32Array(SN2 * 3), sc = new Float32Array(SN2 * 3);
    this.sparkData = [];
    for (let i = 0; i < SN2; i++) {
      const x = -14 + Math.random() * 32, z = -26 + Math.random() * 30;
      this.sparkData.push({ x, z, y: 0.8 + Math.random() * 3.4, ph: Math.random() * TAU, sp: 0.5 + Math.random() * 0.8, r: 0.5 + Math.random() * 1.4 });
      const gold = Math.random() > 0.45;
      sc[i * 3] = 1; sc[i * 3 + 1] = gold ? 0.9 : 0.82; sc[i * 3 + 2] = gold ? 0.55 : 1.0;
      sp[i * 3] = x; sp[i * 3 + 1] = 2; sp[i * 3 + 2] = z;
    }
    sGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    sGeo.setAttribute('color', new THREE.BufferAttribute(sc, 3));
    this.sparkGeo = sGeo;
    this.root.add(new THREE.Points(sGeo, new THREE.PointsMaterial({ size: 0.17, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, map: this.glowTex })));
  }

  // ── MARKERS ─────────────────────────────────────────────────────────
  _buildMarkers() {
    const mk = new THREE.Group();
    const dm = glowMat(0xffc93c, 2.0, { roughness: 0.3 });
    const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), dm); dia.scale.y = 1.5; mk.add(dia);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffd166, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.scale.set(2.2, 2.2, 1); mk.add(halo);
    mk.visible = false; this.root.add(mk);
    this.marker = mk; this.markerDia = dia; this.markerHalo = halo;
    const mr = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 24), new THREE.MeshBasicMaterial({ color: 0x1fb6d8, transparent: true, opacity: 0.9, toneMapped: false }));
    mr.rotation.x = Math.PI / 2; mr.position.y = 0.08; mr.visible = false; this.root.add(mr);
    this.moveRing = mr;
  }

  // ── 말풍선 (3D 스프라이트) ───────────────────────────────────────────
  showBubble(x, y, z, text, opts = {}) {
    let b = this.bubbles.find(o => o.life <= 0);
    if (!b) {
      if (this.bubbles.length >= 8) b = this.bubbles.reduce((a, c) => (a.life < c.life ? a : c), this.bubbles[0]);
      if (!b) {
        const cv = document.createElement('canvas');
        const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
        const s = new THREE.Sprite(mat); this.root.add(s);
        b = { sprite: s, canvas: cv, tex, life: 0, max: 1, x: 0, y: 0, z: 0, vy: 0.3 };
        this.bubbles.push(b);
      }
    }
    const cv = b.canvas, ctx = cv.getContext('2d');
    const cw = 512, ch = 192; cv.width = cw; cv.height = ch;
    ctx.clearRect(0, 0, cw, ch);
    ctx.font = `900 64px ${FONT_STACK}`;
    let size = 64;
    while (ctx.measureText(text).width > cw - 110 && size > 26) { size -= 4; ctx.font = `900 ${size}px ${FONT_STACK}`; }
    const tw = Math.min(cw - 36, Math.max(180, ctx.measureText(text).width + 84));
    const bx = (cw - tw) / 2, by = 14, bh = ch - 52;
    ctx.fillStyle = opts.bg || 'rgba(255,252,240,0.97)';
    ctx.strokeStyle = opts.border || '#e08a3a';
    ctx.lineWidth = 8;
    roundRect(ctx, bx, by, tw, bh, 34); ctx.fill(); ctx.stroke();
    // 꼬리
    ctx.beginPath(); ctx.moveTo(cw / 2 - 22, by + bh - 2); ctx.lineTo(cw / 2, ch - 8); ctx.lineTo(cw / 2 + 22, by + bh - 2); ctx.closePath();
    ctx.fillStyle = opts.bg || 'rgba(255,252,240,0.97)'; ctx.fill();
    ctx.strokeStyle = opts.border || '#e08a3a'; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(cw / 2 - 22, by + bh); ctx.lineTo(cw / 2, ch - 8); ctx.lineTo(cw / 2 + 22, by + bh); ctx.stroke();
    ctx.fillStyle = opts.color || '#3a2614'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `900 ${size}px ${FONT_STACK}`;
    ctx.fillText(text, cw / 2, by + bh / 2 + 2);
    b.tex.needsUpdate = true;
    b.max = b.life = opts.dur ?? 2.6;
    b.x = x; b.y = y; b.z = z; b.vy = opts.vy ?? 0.35;
    const sScale = opts.scale ?? 1;
    b.sprite.scale.set(2.6 * sScale, 2.6 * sScale * (ch / cw), 1);
    b.sprite.position.set(x, y, z);
    b.sprite.material.opacity = 1;
    b.sprite.visible = true;
  }

  // ── POINTER ─────────────────────────────────────────────────────────
  _bindPointer() {
    const el = this.canvas;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      this._drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, mode: (this.mode === 'free' || this.mode === 'photo') ? 'orbit' : 'click' };
      this._moved = false;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
    });
    el.addEventListener('pointermove', (e) => {
      const d = this._drag;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x, dy = e.clientY - d.y;
      d.x = e.clientX; d.y = e.clientY;
      d.moved += Math.abs(dx) + Math.abs(dy);
      if (d.moved > 6) this._moved = true;
      if (d.mode === 'orbit' && d.moved > 6) {
        this.free.phi = clamp(this.free.phi - dx * 0.22, -180, 180);
        this.free.theta = clamp(this.free.theta + dy * 0.16, 14, 68);
      }
    });
    const up = (e) => {
      const d = this._drag;
      if (!d || d.id !== e.pointerId) return;
      this._drag = null;
      if (d.mode === 'click' && !this._moved) {
        const hit = this.raycastGround(e.clientX, e.clientY);
        if (hit && this.onGroundClick) this.onGroundClick(hit.x, hit.z);
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', () => { this._drag = null; });
    el.addEventListener('wheel', (e) => {
      if (this.mode === 'free' || this.mode === 'photo') {
        e.preventDefault();
        this.free.H = clamp(this.free.H * (1 + Math.sign(e.deltaY) * 0.08), 6, 34);
      }
    }, { passive: false });
  }

  setMobile(v) { this.mobile = !!v; }
  shake(a = 0.2) { this.shakeAmt = Math.min(0.7, this.shakeAmt + a); }
  setMode(mode) {
    if (mode === this.mode) return;
    if (mode === 'free' || mode === 'photo') {
      this.free.phi = this.cam.phi; this.free.theta = this.cam.theta; this.free.H = this.cam.H;
    }
    this.mode = mode;
  }
  setShot(shot) { this.shot = shot; }
  setFreeView(phi, theta, H) { this.free.phi = phi; this.free.theta = theta; this.free.H = H; }

  resize(w, h) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    this.aspect = this.w / this.h;
    this.renderer.setSize(this.w, this.h, false);
    this.renderer.domElement.style.width = this.w + 'px';
    this.renderer.domElement.style.height = this.h + 'px';
  }

  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x * 0.5 + 0.5) * this.w, y: (1 - (v.y * 0.5 + 0.5)) * this.h, visible: v.z < 1 && v.z > -1 };
  }
  raycastGround(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -(((clientY - rect.top) / rect.height) * 2 - 1);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(nx, ny), this.camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const pt = new THREE.Vector3();
    if (ray.ray.intersectPlane(plane, pt)) return { x: pt.x, z: pt.z };
    return null;
  }

  // ── telegraphs & FX ─────────────────────────────────────────────────
  spawnTelegraph(x, z, r, delay) {
    const group = new THREE.Group(); group.position.set(x, 0.21, z);
    const hatchMat = new THREE.MeshBasicMaterial({ map: this.hatchTex, color: 0xff4a3a, transparent: true, opacity: 0.62, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), hatchMat); disc.rotation.x = -Math.PI / 2; group.add(disc);
    const clockMat = new THREE.MeshBasicMaterial({ color: 0xe0432f, transparent: true, opacity: 0.4, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const clock = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 40), clockMat); clock.rotation.x = -Math.PI / 2; clock.position.y = 0.01; group.add(clock);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xff6a4a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const edge = new THREE.Mesh(new THREE.RingGeometry(r - 0.12, r + 0.02, 56), edgeMat); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.02; group.add(edge);
    this.root.add(group);
    const tg = { group, disc, clock, edge, hatchMat, clockMat, edgeMat, x, z, r, delay, remaining: delay, exploded: false, handled: false, afterT: 0 };
    this.telegraphs.push(tg);
    return tg;
  }
  removeTelegraph(tg) {
    const i = this.telegraphs.indexOf(tg);
    if (i >= 0) this.telegraphs.splice(i, 1);
    this.root.remove(tg.group);
    tg.group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  }
  spawnSlash(x, z, ry, scale = 1, color = 0xffd166) {
    const geo = new THREE.TorusGeometry(1.35 * scale, 0.09, 6, 28, Math.PI * 1.15);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.75, z);
    this.root.add(m); this.fx.push({ type: 'slash', mesh: m, mat, t: 0, max: 0.28, scale });
  }
  spawnRingBurst(x, z, r, color = 0xffd166, dur = 0.5) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 48), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.24, z);
    this.root.add(m); this.fx.push({ type: 'ring', mesh: m, mat, t: 0, max: dur, r });
  }
  spawnFlash(x, y, z, color = 0xffffff, size = 2.4, dur = 0.25) {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.set(size, size, 1);
    this.root.add(s); this.fx.push({ type: 'sprite', mesh: s, mat, t: 0, max: dur, size });
  }
  spawnCoinBurst(x, z, n = 7) {
    for (let i = 0; i < n; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffd24d, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      const s = new THREE.Sprite(mat); s.position.set(x + (Math.random() - 0.5) * 0.5, 0.6, z + (Math.random() - 0.5) * 0.5);
      s.scale.set(0.5, 0.5, 1);
      this.root.add(s);
      const a = Math.random() * TAU, v = 0.8 + Math.random() * 1.2;
      this.fx.push({ type: 'coin', mesh: s, mat, t: 0, max: 0.7 + Math.random() * 0.3, vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: 2.2 + Math.random() * 1.4 });
    }
  }
  spawnAfterimage(x, z, ry) {
    const slot = this.afterimages.reduce((a, b) => (a.life < b.life ? a : b), this.afterimages[0]);
    slot.life = 0.32; slot.mesh.visible = true; slot.mesh.position.set(x, 0.08, z); slot.mesh.rotation.z = ry;
  }
  spawnSteam(x, y, z, opts = {}) {
    const p = this.steam.find(s => s.life <= 0);
    if (!p) return;
    p.life = p.max = opts.life ?? (1.3 + Math.random() * 0.9);
    p.x = x + (Math.random() - 0.5) * (opts.spread ?? 0.3); p.y = y; p.z = z + (Math.random() - 0.5) * (opts.spread ?? 0.3);
    p.vx = (opts.vx ?? 0.25) + Math.random() * 0.2; p.vy = (opts.vy ?? 0.85) + Math.random() * 0.35; p.vz = (opts.vz ?? 0.1) + (Math.random() - 0.5) * 0.2;
    p.s0 = opts.s0 ?? 0.45; p.s1 = opts.s1 ?? 1.9; p.a = opts.a ?? 0.42;
    p.sprite.material.color.setHex(opts.color ?? 0xf2f8ff);
    p.sprite.visible = true;
  }

  // ── update ──────────────────────────────────────────────────────────
  update(dt, t, snap) {
    this.time = t;
    dt = Math.min(dt, 0.08);
    this._tickMarket(dt);

    // 구름 · 해
    for (const c of this.clouds) {
      c.x0 += c.sp * dt;
      if (c.x0 > 110) c.x0 = -110;
      c.g.position.x = c.x0;
    }
    if (this.sunHalo) this.sunHalo.material.opacity = 0.8 + 0.08 * Math.sin(t * 0.8);

    // 물결 · 분수 · 시세나무 · 풍차 코인 · 깃발 · 레버
    if (this.fountainJets) this.fountainJets.forEach((j, i) => { j.scale.y = 0.85 + 0.2 * Math.sin(t * 6 + i * 1.4); j.material.opacity = 0.45 + 0.15 * Math.sin(t * 5 + i); });
    if (this.fountainCoin) this.fountainCoin.rotation.z = t * 1.1;
    if (this.exchangeCoin) this.exchangeCoin.rotation.z = t * 0.9;
    if (this.coin) { this.coin.rotation.z = t * 1.2; this.coin.position.y = (this.coinBaseY || 4.35) + Math.sin(t * 1.8) * 0.18; }
    if (this.fruits) this.fruits.forEach(f => { f.m.position.y = f.y + Math.sin(t * 2 + f.ph) * 0.05; });
    if (this.flags) this.flags.forEach(f => { f.g.rotation.y = Math.sin(t * 2.6 + f.ph) * 0.38; });
    if (this.levers) this.levers.forEach(l => { l.g.rotation.x = -0.35 + Math.sin(t * 2.4 + l.ph) * 0.28; });
    for (const f of this.flickers) {
      if (!f.mat) continue;
      const v = 1 + f.amp * (Math.sin(t * f.speed + f.phase) * 0.6 + Math.sin(t * f.speed * 2.3 + f.phase * 1.7) * 0.4);
      f.mat.emissiveIntensity = f.base * v;
    }
    this.flames.forEach((f) => {
      f.mesh.scale.y = 0.85 + 0.3 * Math.sin(t * 9 + f.ph);
      f.mesh.scale.x = 0.9 + 0.15 * Math.sin(t * 7 + f.ph * 2);
    });

    // ── player ──
    const P = snap.player;
    const H = this.hero;
    H.root.position.x = P.x; H.root.position.z = P.z;
    let dr = P.facing - H.root.rotation.y;
    while (dr > Math.PI) dr -= TAU; while (dr < -Math.PI) dr += TAU;
    H.root.rotation.y += dr * Math.min(1, dt * 14);
    const moving = P.moving && P.dodgeT <= 0;
    if (!this._heroPhase) this._heroPhase = 0;
    if (moving) this._heroPhase += dt * 11;
    const bob = moving ? Math.abs(Math.sin(this._heroPhase)) * 0.09 : Math.sin(t * 2.2) * 0.025;
    H.root.position.y = bob + (P.dodgeT > 0 ? 0.12 : 0);
    const swing = moving ? Math.sin(this._heroPhase) * 0.7 : 0;
    H.legL.rotation.x = swing; H.legR.rotation.x = -swing;
    H.armL.rotation.x = -swing * 0.8; H.armR.rotation.x = (P.attackT > 0 ? -1.9 * Math.sin(Math.min(1, P.attackT / 0.28) * Math.PI) : swing * 0.8 - 0.1);
    H.armL.rotation.z = -0.26 - (P.attackT > 0 ? 0.3 : 0);
    H.armR.rotation.z = 0.26 + (moving ? 0 : 0.02);
    H.head.rotation.z = moving ? Math.sin(this._heroPhase * 0.5) * 0.05 : Math.sin(t * 1.7) * 0.03;
    H.antL.rotation.x = -0.22 + Math.sin(t * 3 + 1) * 0.09 + (moving ? -0.12 : 0);
    H.antR.rotation.x = -0.22 + Math.sin(t * 3 + 2.1) * 0.09 + (moving ? -0.12 : 0);
    if (P.dodgeT > 0) H.root.rotation.z = Math.sin((P.dodgeT) * 12) * 0.35; else H.root.rotation.z = 0;
    const hurt = P.hurtT > 0 ? P.hurtT : 0;
    for (const m of H.flashMats) { m.emissive.setHex(hurt > 0 ? 0xff3b30 : 0x000000); m.emissiveIntensity = hurt > 0 ? Math.min(1.4, hurt * 5) : 0; }
    this.heroRing.position.set(P.x, 0.07, P.z);
    this.heroRing.material.opacity = P.dodgeT > 0 ? 0.95 : 0.55 + 0.15 * Math.sin(t * 4);
    this.heroRing.material.color.setHex(snap.combat ? 0xff7a4c : 0x1fb6d8);
    for (const a of this.afterimages) {
      if (a.life > 0) { a.life -= dt; a.mesh.material.opacity = Math.max(0, a.life / 0.32) * 0.7; if (a.life <= 0) a.mesh.visible = false; }
    }

    // companion 보리
    if (snap.companion) {
      const C = this.bori, Q = snap.companion;
      const dx = Q.x - C.root.position.x, dz = Q.z - C.root.position.z;
      C.root.position.x = Q.x; C.root.position.z = Q.z;
      const sp = Math.hypot(Q.x - (this._boriPX ?? Q.x), Q.z - (this._boriPZ ?? Q.z)) / Math.max(dt, 0.001);
      this._boriPX = Q.x; this._boriPZ = Q.z;
      if (sp > 0.6) { C.root.rotation.y = Math.atan2(dx, dz); this._boriPhase = (this._boriPhase || 0) + dt * 12; }
      C.root.position.y = Math.abs(Math.sin(this._boriPhase || 0)) * 0.08 + Math.sin(t * 2.6 + 1) * 0.02;
      const sw = sp > 0.6 ? Math.sin(this._boriPhase || 0) * 0.65 : 0;
      C.legL.rotation.x = sw; C.legR.rotation.x = -sw;
      C.armL.rotation.x = -sw * 0.7; C.armR.rotation.x = sw * 0.7;
      C.head.rotation.z = Math.sin(t * 1.8) * 0.05;
      C.antL.rotation.x = -0.22 + Math.sin(t * 3.4) * 0.1; C.antR.rotation.x = -0.22 + Math.sin(t * 3.4 + 2) * 0.1;
    }

    // NPC 단추
    {
      const D = this.danchu;
      D.root.position.y = Math.sin(t * 2.1) * 0.03;
      D.head.rotation.y = Math.sin(t * 0.9) * 0.18;
      D.head.rotation.z = Math.sin(t * 1.6) * 0.04;
      D.antL.rotation.x = -0.22 + Math.sin(t * 2.8) * 0.1; D.antR.rotation.x = -0.22 + Math.sin(t * 2.8 + 1.6) * 0.1;
      D.armR.rotation.x = -0.5 + Math.sin(t * 2.4) * 0.08;
      if (snap.player && Math.hypot(snap.player.x - LAYOUT.npc.x, snap.player.z - LAYOUT.npc.z) < 4.5) {
        const ang = Math.atan2(snap.player.x - LAYOUT.npc.x, snap.player.z - LAYOUT.npc.z);
        let d2 = ang - D.root.rotation.y; while (d2 > Math.PI) d2 -= TAU; while (d2 < -Math.PI) d2 += TAU;
        D.root.rotation.y += d2 * Math.min(1, dt * 4);
      }
    }
    // 솔잎 (광장에서 플레이어 쪽 바라봄)
    if (this.solip) {
      const S = this.solip;
      S.root.position.y = Math.sin(t * 2.0 + 1) * 0.03;
      S.head.rotation.z = Math.sin(t * 1.5) * 0.05;
      S.antL.rotation.x = -0.22 + Math.sin(t * 3.0) * 0.1; S.antR.rotation.x = -0.22 + Math.sin(t * 3.0 + 1.4) * 0.1;
      if (snap.player) {
        const ang = Math.atan2(snap.player.x - S.root.position.x, snap.player.z - S.root.position.z);
        let d2 = ang - S.root.rotation.y; while (d2 > Math.PI) d2 -= TAU; while (d2 < -Math.PI) d2 += TAU;
        S.root.rotation.y += d2 * Math.min(1, dt * 1.5);
      }
    }

    // 광장 개미들 산책
    this.villagers.forEach((v, i) => {
      const a = t * v.speed * 0.35 + v.ph;
      const x = v.cx + Math.cos(a) * v.r, z = v.cz + Math.sin(a * 1.3) * v.r * 0.6;
      const A = v.ant;
      const dx = x - A.root.position.x, dz = z - A.root.position.z;
      if (Math.hypot(dx, dz) > 0.001) A.root.rotation.y = Math.atan2(dx, dz);
      A.root.position.x = x; A.root.position.z = z;
      const ph = (this['_vilPh' + i] = (this['_vilPh' + i] || 0) + dt * 10);
      A.root.position.y = Math.abs(Math.sin(ph)) * 0.07 + Math.sin(t * 2 + i) * 0.02;
      const sw = Math.sin(ph) * 0.6;
      A.legL.rotation.x = sw; A.legR.rotation.x = -sw; A.armL.rotation.x = -sw * 0.6; A.armR.rotation.x = sw * 0.6;
    });

    // mobs
    if (snap.mobs) this.syncMobs(snap.mobs);

    // ── boss ──
    if (snap.boss) this._updateBoss(dt, t, snap.boss);

    // ── telegraphs ──
    for (const tg of this.telegraphs) {
      if (!tg.exploded) {
        tg.remaining -= dt;
        const pr = clamp(tg.remaining / tg.delay, 0, 1);
        tg.clock.scale.setScalar(0.06 + pr * 0.94);
        tg.hatchMat.opacity = 0.55 + 0.3 * Math.abs(Math.sin(t * 9));
        tg.edgeMat.opacity = 0.75 + 0.25 * Math.sin(t * 14);
        if (tg.remaining <= 0) {
          tg.exploded = true; tg.group.visible = false;
          this.spawnRingBurst(tg.x, tg.z, tg.r * 1.1, 0xff6a4a, 0.45);
          this.spawnFlash(tg.x, 0.9, tg.z, 0xff8a5a, tg.r * 2.0, 0.32);
        }
      } else { tg.afterT += dt; }
    }

    // ── markers ──
    const M = snap.marker;
    if (M && M.on) {
      this.marker.visible = true;
      this.marker.position.set(M.x, (M.y ?? 2.4) + Math.sin(t * 2.8) * 0.16, M.z);
      this.markerDia.rotation.y = t * 1.8;
      const sc = 1 + 0.12 * Math.sin(t * 4.2);
      this.markerDia.scale.set(sc, 1.5 * sc, sc);
    } else this.marker.visible = false;
    if (snap.moveTarget) {
      this.moveRing.visible = true; this.moveRing.position.set(snap.moveTarget.x, 0.08, snap.moveTarget.z);
      const s = 1 + 0.18 * Math.sin(t * 7);
      this.moveRing.scale.set(s, s, 1);
    } else this.moveRing.visible = false;

    // ── bubbles ──
    for (const b of this.bubbles) {
      if (b.life > 0) {
        b.life -= dt;
        b.y += b.vy * dt;
        b.sprite.position.set(b.x, b.y, b.z);
        b.sprite.material.opacity = Math.min(1, b.life / 0.45);
        if (b.life <= 0) b.sprite.visible = false;
      }
    }

    // ── steam (분수 물보라 · 보스) ──
    if (snap.combat) {
      this.bossSteamTimer -= dt;
      if (this.bossSteamTimer <= 0) {
        this.bossSteamTimer = 0.34;
        this.spawnSteam(LAYOUT.bossHome.x + this.bossSteamLocal.x, 3.6, LAYOUT.bossHome.z + this.bossSteamLocal.z, { color: 0xffd0a8, a: 0.35, s0: 0.35, s1: 1.5, vy: 1.0 });
      }
    }
    if (this.fountainTop) {
      if (!this._fsT || t - this._fsT > 0.16) {
        this._fsT = t;
        this.spawnSteam(this.fountainTop.x + (Math.random() - 0.5) * 0.9, 2.5, this.fountainTop.z + (Math.random() - 0.5) * 0.9, { color: 0xd6f6ff, a: 0.4, s0: 0.25, s1: 0.9, life: 0.9, vy: 0.4, spread: 0.2 });
      }
    }
    for (const s of this.steam) {
      if (s.life > 0) {
        s.life -= dt;
        const k = 1 - Math.max(0, s.life / s.max);
        s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
        s.sprite.position.set(s.x, s.y, s.z);
        const sc = lerp(s.s0, s.s1, k); s.sprite.scale.set(sc, sc, 1);
        s.sprite.material.opacity = Math.sin(Math.min(1, k * 1.15) * Math.PI) * s.a;
        if (s.life <= 0) s.sprite.visible = false;
      }
    }

    // ── 꽃잎 & 반짝이 ──
    {
      const pp = this.petalGeo.attributes.position.array;
      for (let i = 0; i < this.petalData.length; i++) {
        const p = this.petalData[i];
        pp[i * 3] = p.x + Math.sin(t * p.sp + p.ph) * p.r + ((t * 0.35 + p.ph) % 6) - 3;
        pp[i * 3 + 1] = 0.6 + ((p.y - t * (0.35 + p.sp * 0.4) + 40) % 7.5);
        pp[i * 3 + 2] = p.z + Math.cos(t * p.sp * 0.8 + p.ph) * p.r;
      }
      this.petalGeo.attributes.position.needsUpdate = true;
      const sp = this.sparkGeo.attributes.position.array;
      for (let i = 0; i < this.sparkData.length; i++) {
        const f = this.sparkData[i];
        sp[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * f.r;
        sp[i * 3 + 1] = f.y + Math.sin(t * f.sp * 1.7 + f.ph * 2) * 0.5;
        sp[i * 3 + 2] = f.z + Math.cos(t * f.sp * 0.8 + f.ph) * f.r;
      }
      this.sparkGeo.attributes.position.needsUpdate = true;
    }

    // ── fx ──
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt;
      const k = clamp(f.t / f.max, 0, 1);
      if (f.type === 'slash') { f.mesh.scale.setScalar(0.7 + k * 0.6); f.mesh.rotation.z += dt * 9; f.mat.opacity = (1 - k) * 0.95; }
      else if (f.type === 'ring') { f.mesh.scale.setScalar(0.85 + k * 0.5); f.mat.opacity = (1 - k); }
      else if (f.type === 'coin') {
        f.mesh.position.x += f.vx * dt; f.mesh.position.z += f.vz * dt; f.mesh.position.y += f.vy * dt; f.vy -= 6.5 * dt;
        f.mesh.scale.setScalar(0.55 * (1 - k * 0.5)); f.mat.opacity = 1 - k * k;
      }
      else { f.mesh.scale.setScalar(f.size * (0.7 + k * 0.7)); f.mat.opacity = (1 - k) * 0.95; }
      if (f.t >= f.max) { this.root.remove(f.mesh); if (f.mesh.geometry && f.type !== 'sprite' && f.type !== 'coin') f.mesh.geometry.dispose(); f.mat.dispose(); this.fx.splice(i, 1); }
    }

    // ── camera ──
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.4);
    this._updateCamera(dt, snap);
    this.renderer.render(this.scene, this.camera);
  }

  _updateBoss(dt, t, B) {
    const b = this.boss.group, info = this.boss;
    const cur = B.state;
    const deadDone = cur === 'dead' && B.deadT > 2.6;
    b.visible = !deadDone;
    if (cur === 'dead' && deadDone) { if (this.arenaRingMat) { this.arenaRingMat.emissiveIntensity = 0.4; this.arenaRingMat.opacity = 0.5; } return; }
    const enrage = cur === 'fight';
    let introK = 1;
    if (cur === 'intro') { introK = easeOutCubic(clamp(B.introT / 1.3, 0, 1)); }
    let deadK = 0;
    if (cur === 'dead') deadK = clamp(B.deadT / 1.6, 0, 1);
    const sc = cur === 'intro' ? lerp(0.35, 1, introK) : 1;
    b.scale.setScalar(sc);
    b.position.y = 0.2 + Math.sin(t * 1.5) * (enrage ? 0.05 : 0.09) + (cur === 'intro' ? (1 - introK) * 1.4 : 0) - deadK * 1.3;
    b.rotation.z = deadK * 0.35;
    b.rotation.x = deadK * 0.25;
    info.state = cur;
    this.bossHead.rotation.y = Math.sin(t * 1.3) * 0.16;
    const pulse = 1 + 0.25 * Math.sin(t * (enrage ? 7 : 2.2));
    this.bossCoreMat.emissiveIntensity = (cur === 'dead' ? Math.max(0, 2.2 * (1 - deadK)) : (enrage ? 2.4 : 1.5) * pulse);
    this.bossCoreHalo.material.opacity = cur === 'dead' ? Math.max(0, 0.45 * (1 - deadK)) : (enrage ? 0.5 : 0.32) * pulse;
    info.visorMat.emissiveIntensity = cur === 'dead' ? Math.max(0, 2.2 * (1 - deadK)) : 1.3 + 0.5 * Math.sin(t * 5);
    if (this.bossDial) { this.bossDial.rotation.z = t * (enrage ? 3.2 : 0.8); }
    let armBase = -0.18 + Math.sin(t * 1.6) * 0.08;
    let raise = 0, slam = 0;
    if (B.castT > 0) { const k = 1 - clamp(B.castT / B.castDur, 0, 1); raise = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 1.15; }
    if (B.slamT > 0) { slam = easeOutCubic(clamp(1 - B.slamT / 0.35, 0, 1)) * (1 - clamp(B.slamT / 0.35, 0, 1) * 0.2); }
    const armRot = armBase - raise + slam * 1.3;
    this.bossArmL.rotation.x = armRot;
    this.bossArmR.rotation.x = armRot;
    this.bossArmL.rotation.z = -0.12 - raise * 0.25; this.bossArmR.rotation.z = 0.12 + raise * 0.25;
    const hit = B.hitT > 0 ? B.hitT : 0;
    for (const m of info.flashMats) {
      if (hit > 0) { m.emissive.setHex(0xffe0c0); m.emissiveIntensity = Math.min(1.4, hit * 6); }
      else { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
    }
    const ring = this.arenaRingMat;
    if (enrage) { ring.emissiveIntensity = 0.95 + 0.5 * Math.sin(t * 5); ring.opacity = 0.7; }
    else { ring.emissiveIntensity = 0.4; ring.opacity = 0.5; }
    if (cur === 'dead' && !info.deadFx && deadK > 0.05) {
      info.deadFx = true;
      this.spawnRingBurst(LAYOUT.bossHome.x, LAYOUT.bossHome.z, 5.6, 0xffc93c, 0.9);
      this.spawnFlash(LAYOUT.bossHome.x, 1.8, LAYOUT.bossHome.z, 0xffd166, 8, 0.7);
    }
    if (cur !== 'dead') info.deadFx = false;
  }

  _updateCamera(dt, snap) {
    const mobile = this.mobile;
    const shots = {
      explore: { phi: 45, theta: 40, H: mobile ? 19 : 16, anchorY: 0.55, mode: 'player' },
      boss:    { phi: 45, theta: 48, H: mobile ? 21 : 18, anchorY: 0.58, mode: 'boss' },
      talk:    { phi: 30, theta: 28, H: mobile ? 10 : 9, anchorY: 0.46, mode: 'npc' },
    };
    let goal;
    if (this.mode === 'free' || this.mode === 'photo') {
      goal = { phi: this.free.phi, theta: this.free.theta, H: this.free.H, anchorY: 0.55, mode: 'player' };
    } else {
      goal = shots[this.shot] || shots.explore;
    }
    const k = 1 - Math.exp(-dt / 0.085);
    const cam = this.cam;
    cam.phi += (goal.phi - cam.phi) * k;
    cam.theta += (goal.theta - cam.theta) * k;
    cam.H += (goal.H - cam.H) * k;
    const H = cam.H;
    const W = H * this.aspect;
    const phi = cam.phi * Math.PI / 180, theta = cam.theta * Math.PI / 180;
    const dir = new THREE.Vector3(Math.cos(theta) * Math.sin(phi), Math.sin(theta), Math.cos(theta) * Math.cos(phi));
    const look = dir.clone().negate();
    const right = new THREE.Vector3().crossVectors(look, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, look).normalize();
    const P = snap.player;
    const ndcY = 1 - 2 * goal.anchorY;
    let leadX = 0, leadZ = 0;
    if (snap.player.moving && snap.player.dirX !== undefined) { leadX = snap.player.dirX * 0.7; leadZ = snap.player.dirZ * 0.7; }
    const anchor = new THREE.Vector3(P.x + leadX, 0.2, P.z + leadZ);
    let target;
    if (goal.mode === 'boss' && snap.bossPos) {
      const B = snap.bossPos;
      const tPlayer = anchor.clone().addScaledVector(up, -ndcY * H / 2);
      const tBoss = new THREE.Vector3(B.x, B.y ?? 1.7, B.z).addScaledVector(up, -0.32 * H / 2);
      target = tPlayer.multiplyScalar(0.28).add(tBoss.multiplyScalar(0.72));
    } else if (goal.mode === 'npc' && snap.talkPos) {
      const mid = new THREE.Vector3((P.x + snap.talkPos.x) / 2, 1.15, (P.z + snap.talkPos.z) / 2);
      target = mid.addScaledVector(up, -ndcY * H / 2);
    } else {
      target = anchor.addScaledVector(up, -ndcY * H / 2);
    }
    cam.tx = cam.tx + (target.x - cam.tx) * k;
    cam.ty = cam.ty + (target.y - cam.ty) * k;
    cam.tz = cam.tz + (target.z - cam.tz) * k;
    if (!this._camInit) { cam.tx = target.x; cam.ty = target.y; cam.tz = target.z; this._camInit = true; cam.phi = goal.phi; cam.theta = goal.theta; cam.H = goal.H; }
    this.camera.position.set(cam.tx + this.camDist * dir.x, cam.ty + this.camDist * dir.y, cam.tz + this.camDist * dir.z);
    this.camera.up.set(0, 1, 0);
    this.camera.lookAt(cam.tx, cam.ty, cam.tz);
    if (this.shakeAmt > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeAmt;
      this.camera.position.z += (Math.random() - 0.5) * this.shakeAmt;
    }
    this.camera.left = -W / 2; this.camera.right = W / 2; this.camera.top = H / 2; this.camera.bottom = -H / 2;
    this.camera.updateProjectionMatrix();
  }

  snapshotDataURL() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
}
