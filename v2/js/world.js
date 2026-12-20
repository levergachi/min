// =====================================================================
// 개미시티 2.0 · 《0원역 막차》 — world.js
// Three.js 야간 철도 모형 디오라마: 찜질방 · 0원역 · 막차 · 끊긴 선로 ·
// 던전/광산 · 북문 광장(보스) · 직교 쿼터뷰 카메라 · 캐릭터 · 이펙트
// =====================================================================
import * as THREE from '../vendor/three.module.min.js';

// ── 좌표 배치 (world units = m) ───────────────────────────────────────
export const LAYOUT = {
  bounds: { minX: -15.4, maxX: 20.4, minZ: -29.0, maxZ: 6.2 },
  sauna: { x: -9.7, z: -2.5, w: 8.4, d: 5.6, h: 4.0 },
  booth: { x: -5.7, z: 0.8, w: 1.6, h: 2.3, d: 1.4 },
  station: { x: 12.5, z: -10.2, w: 9.4, d: 3.6, h: 4.3 },
  train: { z: -5.5, cars: [8.6, 13.6, 18.6], carW: 4.7 },
  platform: { x: 12.5, z: -7.4, w: 10.6, d: 1.8 },
  plaza: { x: 0.3, z: 0.2, r: 4.8 },
  tree: { x: -0.6, z: -1.8 },
  npc: { x: -4.0, z: 2.3 },
  gap: { x: 2, z: -12.4, w: 3.6 },
  gapBlock: { x: 2, z: -12.4, hw: 2.1, hd: 1.5 },
  crate: { x: 6.6, z: -3.2 },
  arena: { x: 2, z: -19.2, r: 5.6 },
  mine: { x: 2, z: -25.9 },
  bossHome: { x: 2, z: -20.4 },
  trainDoor: { x: 13.6, z: -3.9 },
  solipStart: { x: 1.1, z: -10.4 },
  solipEnd: { x: 2.9, z: -14.3 },
  start: { x: -7.6, z: 3.4 },
};
export const COLLIDERS = [
  { type: 'rect', x: -9.7, z: -2.5, hw: 4.25, hd: 2.85, tag: 'sauna' },
  { type: 'rect', x: -5.7, z: 0.8, hw: 0.85, hd: 0.75, tag: 'booth' },
  { type: 'rect', x: 12.5, z: -10.2, hw: 4.75, hd: 1.85, tag: 'station' },
  { type: 'rect', x: 13.6, z: -5.5, hw: 7.4, hd: 1.35, tag: 'train' },
  { type: 'rect', x: 2, z: -27.6, hw: 8.2, hd: 2.4, tag: 'rock' },
  { type: 'circle', x: LAYOUT.tree.x, z: LAYOUT.tree.z, r: 0.85, tag: 'tree' },
  { type: 'circle', x: 6.4, z: 1.8, r: 1.0, tag: 'stall' },
  { type: 'circle', x: 4.5, z: 3.3, r: 1.0, tag: 'stall' },
  { type: 'circle', x: LAYOUT.bossHome.x, z: LAYOUT.bossHome.z, r: 1.55, tag: 'boss' },
  { type: 'circle', x: LAYOUT.npc.x, z: LAYOUT.npc.z, r: 0.42, tag: 'npc' },
];

// ── 공용 팔레트 ───────────────────────────────────────────────────────
const PAL = {
  ground: 0x1f2c44, groundEdge: 0x151f33, path: 0x3b4560, pathEdge: 0x2a3550,
  grass: 0x1d3c3a, grass2: 0x28524a, plaza: 0x3d4864,
  wood: 0x7a563a, woodDark: 0x4c3320, woodLight: 0xa07a52,
  cream: 0xf1e0bd, creamDark: 0xd6bd92, plaster: 0xe6d4ad,
  roof: 0x324560, roofDark: 0x223049, roofRed: 0x8a4236,
  stone: 0x5d6780, stoneDark: 0x3c465c, brick: 0x54495a,
  iron: 0x39445c, ironDark: 0x252e44, ironLight: 0x52607e, brass: 0xc8963e,
  warm: 0xffd08a, warmDeep: 0xff9a4a, honey: 0xffd18b, cyan: 0x6ff2ff,
  teal: 0x75ddba, red: 0xff5a3c, redDeep: 0xd75038, white: 0xfff3d6,
  navy: 0x27364f, navyDark: 0x1b2740, pink: 0xff8fb0,
};

// ── 작은 유틸 ─────────────────────────────────────────────────────────
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function std(color, opts = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.74, metalness: 0.08, ...opts });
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

// ═════════════════════════════════════════════════════════════════════
export class World {
  constructor(canvas, container) {
    this.canvas = canvas;
    this.container = container;
    this.mobile = false;
    this.mode = 'quarter'; // quarter | free | photo
    this.shot = 'explore';
    this.time = 0;
    this.cam = { phi: 45, theta: 38, H: 13, tx: 0, ty: 0, tz: 0 };
    this.free = { phi: 45, theta: 36, H: 14 };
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
    renderer.toneMappingExposure = 1.24;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer = renderer;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x070d1a);
    this.scene.fog = new THREE.FogExp2(0x08101f, 0.0115);

    // orthographic camera
    this.camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 220);
    this.camDist = 34;

    this.glowTex = glowTexture();
    this.hatchTex = hatchTexture();

    this.flickers = [];
    this.telegraphs = [];
    this.fx = [];
    this.stationMats = { win: [], neon: [], lamp: [], trainWin: null, doorGlow: null };
    this.stationLit = 0;
    this.stationLitTarget = 0;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this._buildSky();
    this._buildLights();
    this._buildPlinth();
    this._buildGround();
    this._buildSauna();
    this._buildStation();
    this._buildTracksAndGap();
    this._buildArenaAndMine();
    this._buildPlazaAndProps();
    this._buildCrate();
    this._buildCharacters();
    this._buildParticles();
    this._buildMarkers();

    // 그림자 부담 줄이기: 작은 소품은 그림자 캐스터에서 제외
    this.root.traverse(o => {
      if (o.isMesh && o.castShadow) {
        if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
        if (o.geometry.boundingSphere && o.geometry.boundingSphere.radius < 0.85) o.castShadow = false;
      }
    });

    this._bindPointer();
    this.resize(container.clientWidth || 1280, container.clientHeight || 720);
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
  // additive halo sprite
  _halo(parent, x, y, z, size, color, opacity = 0.8) {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat);
    s.position.set(x, y, z); s.scale.set(size, size, 1);
    parent.add(s);
    return s;
  }
  // ground light pool (flat additive plane)
  _pool(parent, x, z, size, color, opacity = 0.4, y = 0.06) {
    const mat = new THREE.MeshBasicMaterial({ map: this.glowTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
    m.rotation.x = -Math.PI / 2; m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // ── SKY ─────────────────────────────────────────────────────────────
  _buildSky() {
    const skyTex = canvasTexture(32, 256, (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#040812'); g.addColorStop(0.45, '#0a1730');
      g.addColorStop(0.72, '#1a2c4f'); g.addColorStop(1, '#060b16');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
    this.scene.add(sky);
    // moon
    const moon = new THREE.Mesh(new THREE.SphereGeometry(5.5, 24, 18), basic(0xfff0cc));
    moon.position.set(-48, 46, -95);
    this.scene.add(moon);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xbfd4ff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.scale.set(46, 46, 1); halo.position.copy(moon.position); this.scene.add(halo);
    // stars
    const starGeo = new THREE.BufferGeometry();
    const N = 420, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * TAU, r = 90 + Math.random() * 40;
      const el = Math.random() * 0.85 + 0.08;
      pos[i * 3] = Math.cos(a) * r * Math.cos(el);
      pos[i * 3 + 1] = Math.sin(el) * r;
      pos[i * 3 + 2] = Math.sin(a) * r * Math.cos(el) - 20;
      const c = Math.random();
      col[i * 3] = 0.75 + c * 0.25; col[i * 3 + 1] = 0.8 + c * 0.2; col[i * 3 + 2] = 1.0;
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 1.4, sizeAttenuation: true, vertexColors: true, transparent: true, opacity: 0.9, fog: false, depthWrite: false, toneMapped: false }));
    this.scene.add(stars);
    // distant city silhouette
    const city = new THREE.Group();
    const cityMat = basic(0x0b1426);
    const winMat = basic(0xffc670);
    for (let i = 0; i < 26; i++) {
      const w = 3 + Math.random() * 4, h = 4 + Math.random() * 15;
      const x = -70 + i * 5.6 + Math.random() * 2;
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 4), cityMat);
      b.position.set(x, h / 2 - 6, -82 - Math.random() * 10);
      city.add(b);
      for (let k = 0; k < 4; k++) {
        if (Math.random() < 0.55) {
          const wm = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.45), winMat);
          wm.position.set(b.position.x + (Math.random() - 0.5) * (w - 1), 1 + Math.random() * (h - 2), b.position.z + 2.05);
          city.add(wm);
        }
      }
    }
    this.scene.add(city);
  }

  // ── LIGHTS ──────────────────────────────────────────────────────────
  _buildLights() {
    const hemi = new THREE.HemisphereLight(0x5677b8, 0x101829, 1.0);
    this.scene.add(hemi);
    const fill = new THREE.DirectionalLight(0x6b84c4, 0.55);
    fill.position.set(14, 16, 24);
    this.scene.add(fill);
    const moon = new THREE.DirectionalLight(0x9db8ff, 1.35);
    moon.position.set(22, 36, 10);
    moon.target.position.set(2, 0, -9);
    moon.castShadow = true;
    moon.shadow.mapSize.set(1024, 1024);
    moon.shadow.camera.left = -30; moon.shadow.camera.right = 30;
    moon.shadow.camera.top = 30; moon.shadow.camera.bottom = -30;
    moon.shadow.camera.near = 1; moon.shadow.camera.far = 90;
    moon.shadow.bias = -0.0006;
    moon.shadow.normalBias = 0.03;
    this.scene.add(moon); this.scene.add(moon.target);
    this.moon = moon;

    const pSauna = new THREE.PointLight(0xffb45e, 26, 20, 1.8);
    pSauna.position.set(-8.6, 3.1, 2.2);
    this.scene.add(pSauna);
    const pStation = new THREE.PointLight(0xffd49a, 14, 20, 1.8);
    pStation.position.set(12.5, 4.6, -7.4);
    this.scene.add(pStation);
    const pArena = new THREE.PointLight(0xff6a3a, 22, 22, 1.8);
    pArena.position.set(2, 3.0, -16.6);
    this.scene.add(pArena);
    const pPlaza = pArena; // 광장은 발광 오브제·풀 라이트로 처리(포인트 라이트 3개)

    this.lights = { pSauna, pStation, pArena, pPlaza };
    this.flickers.push({ light: pSauna, base: 26, amp: 0.12, speed: 5.2, phase: 0.3 });
    this.flickers.push({ light: pArena, base: 22, amp: 0.2, speed: 7.5, phase: 1.1 });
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
      const mesh = new THREE.Mesh(geo, std(color, { roughness: 0.85, metalness: 0.12 }));
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(2.5, yTop - thick, -11);
      mesh.receiveShadow = true; mesh.castShadow = true;
      this.root.add(mesh);
      return mesh;
    };
    mk(40.0, 40.0, 0.5, 0x2b3b57, 0.0);       // top layer (top at y=0)
    mk(41.2, 41.2, 0.42, 0x1b2740, -0.42);
    mk(42.4, 42.4, 0.55, 0x111a2c, -0.95);
    // brass nameplate on front skirt
    const plateTex = signTexture([{ text: 'ANT CITY 2.0  ·  0원역 막차', size: 64, color: '#2a1d08', weight: 900 }], { pw: 1024, ph: 128, bg: '#c8963e', border: '#8a6424', radius: 14, borderW: 6 });
    this._plane(this.root, 7.4, 0.9, 2.5, -0.55, 9.62, new THREE.MeshBasicMaterial({ map: plateTex, toneMapped: false }), { });
    // corner brass rivets
    const rivMat = std(PAL.brass, { metalness: 0.7, roughness: 0.35 });
    [[-16.6, 8.8], [21.6, 8.8]].forEach(([x, z]) => this._sphere(this.root, 0.16, x, -0.55, z, rivMat));
  }

  // ── GROUND ──────────────────────────────────────────────────────────
  _buildGround() {
    const g = this.root;
    // top surface
    const top = new THREE.Mesh(new THREE.PlaneGeometry(39.4, 39.4), std(0x243450, { roughness: 0.95, metalness: 0 }));
    top.rotation.x = -Math.PI / 2; top.position.set(2.5, 0.005, -11); top.receiveShadow = true;
    g.add(top);
    const flat = (color, x, z, w, d, rot = 0, y = 0.012) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), std(color, { roughness: 0.96, metalness: 0 }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = rot; m.position.set(x, y, z); m.receiveShadow = true; g.add(m); return m;
    };
    // grass patches
    const patches = [
      [-13, -13, 12, 12, 0.3], [15, -16, 12, 10, -0.2], [-12, 7, 14, 6, 0.1], [17, 5, 8, 7, 0.2],
      [-9, -23, 9, 8, 0.4], [13, 1, 6, 5, 0.1], [-15, -4, 5, 9, 0], [9, -22, 6, 5, 0],
    ];
    patches.forEach(([x, z, w, d, r], i) => flat(i % 2 ? PAL.grass2 : PAL.grass, x, z, w, d, r, 0.011));
    // paths
    // plaza
    const plaza = new THREE.Mesh(new THREE.CircleGeometry(LAYOUT.plaza.r, 48), std(PAL.plaza, { roughness: 0.9 }));
    plaza.rotation.x = -Math.PI / 2; plaza.position.set(LAYOUT.plaza.x, 0.02, LAYOUT.plaza.z); plaza.receiveShadow = true; g.add(plaza);
    const ringEdge = new THREE.Mesh(new THREE.RingGeometry(LAYOUT.plaza.r - 0.18, LAYOUT.plaza.r + 0.12, 56), std(0x2b3550, { roughness: 0.9 }));
    ringEdge.rotation.x = -Math.PI / 2; ringEdge.position.set(LAYOUT.plaza.x, 0.022, LAYOUT.plaza.z); g.add(ringEdge);
    [3.4, 2.1].forEach(r => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.06, r + 0.06, 48), std(0x2c3854, { roughness: 0.9 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(LAYOUT.plaza.x, 0.026, LAYOUT.plaza.z); g.add(ring);
    });
    // path strips (edge + fill)
    const pathStrip = (x1, z1, x2, z2, w) => {
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      flat(PAL.pathEdge, (x1 + x2) / 2, (z1 + z2) / 2, w + 0.5, len + 0.3, ang, 0.016);
      flat(PAL.path, (x1 + x2) / 2, (z1 + z2) / 2, w, len, ang, 0.02);
    };
    pathStrip(0.3, 3.6, 0.3, 5.0, 3.0);                 // plaza south stub
    pathStrip(-3.4, 0.8, -6.4, 0.9, 2.8);               // plaza → sauna booth
    pathStrip(4.6, 0.0, 8.2, -2.6, 2.8);                // plaza → station walk
    pathStrip(8.2, -2.7, 19.6, -2.7, 2.4);              // walk along train front
    pathStrip(2.0, -4.4, 2.0, -11.1, 2.9);              // plaza → north gap
    pathStrip(2.0, -13.7, 2.0, -14.2, 2.9);             // after gap → arena
    // grass tufts + tiny flowers
    const tuftMat = std(0x2f6a54, { roughness: 0.9 });
    const flowerMats = [glowMat(0xffd18b, 1.2), glowMat(0x75ddba, 1.1), glowMat(0xff9ec4, 1.1)];
    const spots = [[-15.4, -8], [-11, 4.8], [-3.5, 5.4], [2.8, 5.3], [9.2, 2.2], [17.2, -0.4], [19.2, -13.5], [-14.2, -18], [-2.8, -22.5], [7.4, -22.4], [-12.4, -10.6], [5.8, -10.2], [15.2, -14.2], [-5.2, -16.4], [10.6, -18.4], [-7.6, -9.4], [13.2, 3.4], [-15.8, -1.6]];
    spots.forEach(([x, z], i) => {
      const tuft = new THREE.Group();
      for (let k = 0; k < 3; k++) {
        const c = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5 + k * 0.08, 5), tuftMat);
        c.position.set((k - 1) * 0.18, 0.22, (k % 2) * 0.12 - 0.05); c.rotation.z = (k - 1) * 0.22;
        c.castShadow = true; tuft.add(c);
      }
      tuft.position.set(x, 0, z); g.add(tuft);
      if (i % 2 === 0) {
        const f = this._sphere(g, 0.075, x + 0.3, 0.34, z + 0.15, flowerMats[i % 3], { cast: false });
        f.position.x += 0.1;
      }
    });
    // small stones
    const stoneMat = std(PAL.stoneDark, { roughness: 0.9 });
    [[-1.2, 5.2, 0.25], [6.9, 0.9, 0.2], [-2.6, -7.8, 0.24], [7.2, -9.4, 0.22], [16.8, -1.0, 0.28], [-13.4, 2.6, 0.26], [10.4, -22.6, 0.32], [-0.6, -23.2, 0.3]].forEach(([x, z, r]) => {
      const s = this._sphere(g, r, x, r * 0.55, z, stoneMat);
      s.scale.set(1.25, 0.7, 1); s.rotation.y = x * 2;
    });
  }

  // ── 찜질방 (SAUNA) ──────────────────────────────────────────────────
  _buildSauna() {
    const S = LAYOUT.sauna, g = new THREE.Group(); this.root.add(g);
    const wall = std(PAL.plaster, { roughness: 0.86 });
    const wood = std(PAL.wood, { roughness: 0.8 });
    const woodD = std(PAL.woodDark, { roughness: 0.85 });
    const roofM = std(PAL.roofDark, { roughness: 0.7 });

    // stone base + walls
    this._box(g, S.w + 0.4, 0.55, S.d + 0.4, S.x, 0.275, S.z, std(PAL.stoneDark, { roughness: 0.9 }));
    this._box(g, S.w, 3.3, S.d, S.x, 2.2, S.z, wall);
    // timber frame
    const postY = 2.2, postH = 3.4;
    [[-1, -1], [1, -1], [-1, 1], [1, 1], [-0.33, 1], [0.33, 1], [0, 1]].forEach(([ux, uz], i) => {
      if (i === 6) return;
      this._box(g, 0.28, postH, 0.28, S.x + ux * (S.w / 2 - 0.06), postY, S.z + uz * (S.d / 2 - 0.06), woodD);
    });
    this._box(g, S.w + 0.1, 0.26, 0.24, S.x, 3.62, S.z + S.d / 2, woodD);
    this._box(g, S.w + 0.1, 0.2, 0.24, S.x, 1.12, S.z + S.d / 2, woodD);
    // roof (gable, ridge along x)
    const rw = S.w + 1.5, rd = S.d / 2 + 0.95, rh = 1.55;
    const slope = Math.atan2(rh, S.d / 2 + 0.6);
    const panelLen = Math.hypot(rh, S.d / 2 + 0.7);
    const roofGeo = new THREE.BoxGeometry(rw, 0.22, panelLen + 0.2);
    const r1 = new THREE.Mesh(roofGeo, std(PAL.roof, { roughness: 0.65 })); r1.position.set(S.x, 3.85 + rh / 2 - 0.05, S.z + (S.d / 4 + 0.2)); r1.rotation.x = slope; r1.castShadow = true; r1.receiveShadow = true; g.add(r1);
    const r2 = new THREE.Mesh(roofGeo, std(PAL.roof, { roughness: 0.65 })); r2.position.set(S.x, 3.85 + rh / 2 - 0.05, S.z - (S.d / 4 + 0.2)); r2.rotation.x = -slope; r2.castShadow = true; r2.receiveShadow = true; g.add(r2);
    this._box(g, rw + 0.2, 0.26, 0.42, S.x, 3.85 + rh + 0.02, S.z, roofM);
    // gable ends
    this._prism(g, S.d, rh, 0.2, wall, S.x - S.w / 2, 3.8, S.z, { ry: Math.PI / 2 });
    this._prism(g, S.d, rh, 0.2, wall, S.x + S.w / 2, 3.8, S.z, { ry: Math.PI / 2 });
    // roof tiles hint: 3 thin ridge bars
    [-0.25, 0, 0.25].forEach(t => this._box(g, rw + 0.1, 0.05, 0.1, S.x, 3.95 + rh + t * 0.15, S.z + 0.1, roofM, { cast: false }));

    // front: two warm windows + door (front face z = S.z + S.d/2 = 0.3)
    const fz = S.z + S.d / 2 + 0.02;
    const winMat = glowMat(0xffb85c, 1.9, { roughness: 0.4 });
    this.emitWarm = [winMat];
    const makeWindow = (x, w, h, y) => {
      this._plane(g, w, h, x, y, fz + 0.01, winMat);
      // lattice
      this._box(g, w + 0.16, 0.1, 0.1, x, y + h / 2 + 0.05, fz + 0.04, woodD);
      this._box(g, w + 0.16, 0.1, 0.1, x, y - h / 2 - 0.05, fz + 0.04, woodD);
      this._box(g, 0.06, h, 0.08, x, y, fz + 0.05, woodD, { cast: false });
      this._box(g, w, 0.06, 0.08, x, y, fz + 0.05, woodD, { cast: false });
      this._box(g, 0.1, h + 0.1, 0.1, x - w / 2 - 0.03, y, fz + 0.04, woodD);
      this._box(g, 0.1, h + 0.1, 0.1, x + w / 2 + 0.03, y, fz + 0.04, woodD);
    };
    makeWindow(S.x - 2.1, 2.0, 1.35, 2.1);
    makeWindow(S.x + 0.55, 1.75, 1.35, 2.1);
    // door at x = S.x - 0.85
    const dx = S.x - 0.85;
    this._box(g, 1.5, 2.45, 0.12, dx, 1.25, fz + 0.02, woodD);
    // noren curtain strips
    const norenMat = std(0x8a4236, { roughness: 0.8 });
    for (let i = 0; i < 4; i++) this._box(g, 0.3, 0.62, 0.03, dx - 0.52 + i * 0.35, 2.06, fz + 0.1, norenMat, { cast: false });
    this._box(g, 1.6, 0.07, 0.07, dx, 2.4, fz + 0.1, wood, { cast: false });
    // glow spill from door
    this._pool(g, dx, 1.5, 4.2, 0xff9a4a, 0.32, 0.045);
    this._pool(g, S.x - 1.0, 1.4, 7.5, 0xffb05a, 0.22, 0.04);

    // hanging paper lanterns (front eave)
    const lanternMat = glowMat(0xff9a4a, 2.2, { roughness: 0.5 });
    this.lanternMat = lanternMat;
    [-2.6, -0.2, 2.3].forEach((ox, i) => {
      const lx = S.x + ox, ly = 3.35;
      this._cyl(g, 0.015, 0.015, 0.35, lx, 3.85, fz + 0.55, woodD, { cast: false });
      const lan = this._sphere(g, 0.3, lx, ly, fz + 0.55, lanternMat, { sy: 1.18 });
      this._cyl(g, 0.16, 0.16, 0.07, lx, ly + 0.33, fz + 0.55, woodD, { cast: false });
      this._cyl(g, 0.13, 0.13, 0.06, lx, ly - 0.33, fz + 0.55, woodD, { cast: false });
      this._halo(g, lx, ly, fz + 0.6, 2.2, 0xffa050, 0.55);
      this.flickers.push({ mat: lanternMat, base: 2.2, amp: 0.14, speed: 4 + i, phase: i * 1.7 });
    });
    // signboard "찜질방"
    const signTex = signTexture([
      { text: '찜질방', size: 132, color: '#5a2418', weight: 900, y: 100 },
      { text: '24시 온천 · 매표소', size: 40, color: '#7a4a2a', weight: 800, y: 205 },
    ], { pw: 640, ph: 256, bg: '#fff1cc', border: '#6b4326', radius: 22, borderW: 12 });
    const signMat = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.6, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.35 });
    this._box(g, 4.1, 1.36, 0.14, S.x - 0.35, 4.55, fz + 0.42, woodD);
    this._plane(g, 3.85, 1.12, S.x - 0.35, 4.55, fz + 0.5, signMat);
    this.saunaSignMat = signMat;

    // chimney + pipes (boiler)
    this._cyl(g, 0.52, 0.66, 3.4, S.x - 3.4, 5.9, S.z - 1.6, std(PAL.brick, { roughness: 0.9 }));
    this._cyl(g, 0.72, 0.72, 0.24, S.x - 3.4, 7.65, S.z - 1.6, std(PAL.stoneDark));
    this.steamPoint = new THREE.Vector3(S.x - 3.4, 7.8, S.z - 1.6);
    // copper boiler pipe along left wall
    const copper = std(0xc27a3a, { metalness: 0.65, roughness: 0.35 });
    this._cyl(g, 0.14, 0.14, 3.0, S.x - S.w / 2 - 0.18, 1.9, S.z + 0.8, copper, { rx: 0 });
    this._cyl(g, 0.14, 0.14, 1.3, S.x - S.w / 2 - 0.18, 3.5, S.z + 0.1, copper);
    this._sphere(g, 0.32, S.x - S.w / 2 - 0.25, 2.4, S.z + 0.8, std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    // boiler barrel at back-right roof corner
    this._cyl(g, 0.62, 0.62, 1.5, S.x + 2.5, 4.95, S.z - 1.2, std(PAL.iron, { metalness: 0.5, roughness: 0.45 }), { rz: Math.PI / 2 });
    this._sphere(g, 0.2, S.x + 3.3, 5.15, S.z - 1.2, glowMat(0xffb347, 1.6), { cast: false });

    // 매표소 booth (annex on the right-front)
    const B = LAYOUT.booth, bw = new THREE.Group(); g.add(bw);
    this._box(bw, B.w, B.h, B.d, B.x, B.h / 2, B.z, std(0xd9b886, { roughness: 0.85 }));
    this._box(bw, B.w + 0.5, 0.2, B.d + 0.5, B.x, B.h + 0.1, B.z, std(PAL.roofRed, { roughness: 0.7 }));
    this._prism(bw, B.w + 0.5, 0.65, B.d + 0.5, std(PAL.roofRed, { roughness: 0.7 }), B.x, B.h + 0.2, B.z, { ry: Math.PI / 2 });
    // ticket window facing +z
    this._plane(bw, 1.05, 0.85, B.x, 1.5, B.z + B.d / 2 + 0.012, glowMat(0xffcf87, 1.8));
    this._box(bw, 1.35, 0.1, 0.34, B.x, 1.02, B.z + B.d / 2 + 0.14, woodD);
    this._box(bw, 0.07, 0.95, 0.1, B.x, 1.5, B.z + B.d / 2 + 0.03, woodD, { cast: false });
    const bSignTex = signTexture([{ text: '매표소', size: 96, color: '#ffe3b0', weight: 900 }], { pw: 384, ph: 128, bg: '#3a2418', border: '#c8963e', radius: 16, borderW: 6 });
    this._plane(bw, 1.25, 0.42, B.x, 2.62, B.z + B.d / 2 + 0.3, new THREE.MeshBasicMaterial({ map: bSignTex, toneMapped: false }));
    this._halo(bw, B.x, 1.8, B.z + B.d / 2 + 0.3, 2.6, 0xffb060, 0.5);
    this._pool(g, B.x, B.z + 1.4, 3.6, 0xffa64d, 0.35, 0.05);

    // bench + towel basket + fence (front left)
    const bench = new THREE.Group();
    this._box(bench, 2.2, 0.12, 0.55, 0, 0.48, 0, wood); this._box(bench, 2.2, 0.5, 0.1, 0, 0.75, -0.25, wood);
    [[-0.9], [0.9]].forEach(([x]) => this._box(bench, 0.12, 0.48, 0.5, x, 0.24, 0, woodD));
    bench.position.set(S.x - 2.4, 0, 1.55); bench.rotation.y = 0.08; g.add(bench);
    // towels stack
    const towel = std(0xfff1cc, { roughness: 0.9 });
    [[0, 0], [0, 0.14], [0.02, 0.28]].forEach(([dx2, dy]) => this._box(g, 0.5, 0.13, 0.36, S.x - 1.35, 0.55 + dy, 1.5, towel, { ry: dx2 }));
    this._box(g, 0.62, 0.4, 0.5, S.x - 1.35, 0.2, 1.5, std(PAL.woodLight, { roughness: 0.85 }));
    // wooden fence left of bench
    for (let i = 0; i < 5; i++) this._box(g, 0.12, 0.85, 0.12, S.x - 4.05 + i * 0.62, 0.42, 2.25, woodD);
    this._box(g, 2.9, 0.1, 0.08, S.x - 2.8, 0.72, 2.25, wood);
    this._box(g, 2.9, 0.1, 0.08, S.x - 2.8, 0.38, 2.25, wood);
  }

  // ── 0원역 (STATION + TRAIN) ─────────────────────────────────────────
  _buildStation() {
    const S = LAYOUT.station, g = new THREE.Group(); this.root.add(g);
    const wall = std(PAL.cream, { roughness: 0.85 });
    const wall2 = std(0x2f405c, { roughness: 0.8 });
    const fz = S.z + S.d / 2; // -8.4
    // building
    this._box(g, S.w + 0.3, 0.5, S.d + 0.3, S.x, 0.25, S.z, std(PAL.stoneDark));
    this._box(g, S.w, 3.0, S.d, S.x, 2.0, S.z, wall);
    this._box(g, S.w + 0.06, 0.9, S.d + 0.06, S.x, 0.95, S.z, wall2);
    // trim band
    this._box(g, S.w + 0.12, 0.16, S.d + 0.12, S.x, 3.5, S.z, std(PAL.brass, { metalness: 0.55, roughness: 0.4 }));
    // roof
    const rw = S.w + 1.3, rh = 1.5, slope = Math.atan2(rh, S.d / 2 + 0.55), plen = Math.hypot(rh, S.d / 2 + 0.65);
    const rg = new THREE.BoxGeometry(rw, 0.2, plen + 0.15);
    const r1 = new THREE.Mesh(rg, std(PAL.roof, { roughness: 0.62 })); r1.position.set(S.x, 3.5 + rh / 2, S.z + S.d / 4 + 0.15); r1.rotation.x = slope; r1.castShadow = true; g.add(r1);
    const r2 = new THREE.Mesh(rg, std(PAL.roof, { roughness: 0.62 })); r2.position.set(S.x, 3.5 + rh / 2, S.z - S.d / 4 - 0.15); r2.rotation.x = -slope; r2.castShadow = true; g.add(r2);
    this._box(g, rw + 0.2, 0.22, 0.36, S.x, 3.5 + rh + 0.02, S.z, std(PAL.roofDark));
    this._prism(g, S.d, rh, 0.18, wall, S.x - S.w / 2, 3.5, S.z, { ry: Math.PI / 2 });
    this._prism(g, S.d, rh, 0.18, wall, S.x + S.w / 2, 3.5, S.z, { ry: Math.PI / 2 });
    // front facade windows (3 tall windows) — controllable lit
    const winMat = glowMat(0xffc774, 0.25, { roughness: 0.4 });
    this.stationMats.win.push({ mat: winMat, base: 1.9 });
    [S.x - 3.1, S.x - 1.5, S.x + 1.5, S.x + 3.1].forEach(x => {
      this._plane(g, 1.0, 1.5, x, 2.25, fz + 0.012, winMat);
      this._box(g, 1.18, 0.1, 0.1, x, 3.05, fz + 0.03, std(PAL.creamDark));
      this._box(g, 1.18, 0.1, 0.1, x, 1.45, fz + 0.03, std(PAL.creamDark));
      this._box(g, 0.07, 1.5, 0.08, x, 2.25, fz + 0.04, std(PAL.creamDark), { cast: false });
    });
    // central double door
    this._box(g, 1.55, 2.2, 0.1, S.x, 1.35, fz + 0.03, std(0x33435f, { roughness: 0.6 }));
    this._plane(g, 0.55, 1.0, S.x - 0.38, 1.75, fz + 0.09, winMat);
    this._plane(g, 0.55, 1.0, S.x + 0.38, 1.75, fz + 0.09, winMat);
    // clock
    const clockTex = canvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = '#0d1730'; roundRect(ctx, 4, 4, w - 8, h - 8, w / 2); ctx.fill();
      ctx.strokeStyle = '#ffd18b'; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(w / 2, h / 2, w / 2 - 16, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#fff1cc'; ctx.font = `900 62px ${FONT_STACK}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('23:50', w / 2, h / 2 + 4);
    });
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), new THREE.MeshStandardMaterial({ map: clockTex, emissive: 0xffffff, emissiveMap: clockTex, emissiveIntensity: 0.9, roughness: 0.4 }));
    clock.position.set(S.x, 4.05, fz + 0.32); g.add(clock);
    this._cyl(g, 0.66, 0.66, 0.12, S.x, 4.05, fz + 0.26, std(PAL.brass, { metalness: 0.6, roughness: 0.35 }), { rx: Math.PI / 2 });

    // NEON sign "0원역" on roof front + "영점 0호선"
    const neonTex = signTexture([{ text: '0원역', size: 170, color: '#eaffff', glow: '#5ff2ff', glowBlur: 36, weight: 900 }], { pw: 640, ph: 256 });
    const neonMat = new THREE.MeshBasicMaterial({ map: neonTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.35 });
    this.stationMats.neon.push({ mat: neonMat, base: 1.0 });
    this._plane(g, 4.6, 1.84, S.x - 0.6, 5.75, fz + 0.42, neonMat);
    // support frame
    this._box(g, 4.4, 0.1, 0.1, S.x - 0.6, 4.82, fz + 0.36, std(PAL.ironDark));
    this._box(g, 0.1, 1.5, 0.1, S.x - 2.6, 5.4, fz + 0.36, std(PAL.ironDark));
    this._box(g, 0.1, 1.5, 0.1, S.x + 1.4, 5.4, fz + 0.36, std(PAL.ironDark));
    const neonHalo = this._halo(g, S.x - 0.6, 5.75, fz + 0.7, 7.5, 0x4fe8ff, 0.35);
    this.stationMats.neonHalo = neonHalo;
    const subTex = signTexture([{ text: '영점 · 제0호선', size: 84, color: '#fff0c8', glow: '#ffb347', glowBlur: 22, weight: 900 }], { pw: 640, ph: 128 });
    const subMat = new THREE.MeshBasicMaterial({ map: subTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.3 });
    this.stationMats.neon.push({ mat: subMat, base: 1.0 });
    this._plane(g, 3.0, 0.6, S.x, 4.55, fz + 0.42, subMat);

    // platform (behind train, in front of station building): z -8.4 .. -6.6
    const P = LAYOUT.platform;
    this._box(g, P.w, 0.22, P.d, P.x, 0.11, P.z, std(PAL.stone, { roughness: 0.9 }));
    this._box(g, P.w, 0.04, 0.2, P.x, 0.23, P.z + P.d / 2 - 0.14, std(0xffd18b, { roughness: 0.6, emissive: 0xffd18b, emissiveIntensity: 0.35 }), { cast: false });
    // canopy
    this._box(g, P.w - 0.4, 0.14, P.d + 0.7, P.x, 3.15, P.z - 0.1, std(PAL.roofDark));
    [8.2, 10.9, 14.1, 16.8].forEach(x => {
      this._cyl(g, 0.08, 0.09, 2.9, x, 1.7, P.z - 0.55, std(PAL.ironDark, { metalness: 0.4 }), { seg: 10 });
      // sloped brace
      this._box(g, 0.06, 0.06, 0.7, x, 3.0, P.z - 0.25, std(PAL.ironDark), { rx: 0.7 });
    });
    // hanging lamps under canopy (controllable)
    const lampMat = glowMat(0xfff1cc, 0.3);
    this.stationMats.lamp.push({ mat: lampMat, base: 2.2 });
    [-3.1, 0, 3.1].forEach(dx => {
      this._cyl(g, 0.015, 0.015, 0.28, P.x + dx, 2.94, P.z, std(PAL.ironDark), { cast: false });
      this._sphere(g, 0.17, P.x + dx, 2.74, P.z, lampMat, { cast: false });
      this._halo(g, P.x + dx, 2.74, P.z, 1.8, 0xffe2a8, 0.35).userData.lampHalo = true;
    });
    // benches on platform
    [[9.2], [15.8]].forEach(([x]) => {
      this._box(g, 1.5, 0.1, 0.42, x, 0.66, P.z + 0.1, std(PAL.wood));
      this._box(g, 1.5, 0.42, 0.08, x, 0.88, P.z - 0.08, std(PAL.wood));
      this._box(g, 0.1, 0.44, 0.38, x - 0.6, 0.44, P.z + 0.1, std(PAL.woodDark));
      this._box(g, 0.1, 0.44, 0.38, x + 0.6, 0.44, P.z + 0.1, std(PAL.woodDark));
    });
    // station name board on canopy edge
    const boardTex = signTexture([{ text: '0원역  |  0 WON STATION', size: 72, color: '#1e2a44', weight: 900 }], { pw: 1024, ph: 128, bg: '#fff1cc', border: '#3a4a6a', radius: 10, borderW: 6 });
    this._plane(g, 2.9, 0.36, S.x, 3.02, P.z + P.d / 2 + 0.2, new THREE.MeshBasicMaterial({ map: boardTex, toneMapped: false }));
    // ticket gates at platform west end
    [7.9, 8.45].forEach((x, i) => {
      this._box(g, 0.26, 0.7, 0.7, x, 0.57, -7.5, std(PAL.ironLight, { metalness: 0.4 }));
      this._sphere(g, 0.06, x, 0.95, -7.34, glowMat(0x75ddba, 1.2), { cast: false });
    });

    // ── TRAIN ──
    const train = new THREE.Group(); this.root.add(train); this.train = train;
    const T = LAYOUT.train;
    const bodyMat = std(PAL.navy, { roughness: 0.55, metalness: 0.25 });
    const stripeMat = std(0xe8d9b8, { roughness: 0.6 });
    const stripe2 = std(0x2a8f8a, { roughness: 0.6 });
    const darkMat = std(PAL.navyDark, { roughness: 0.7, metalness: 0.2 });
    const winMatT = glowMat(0xffc16a, 0.22, { roughness: 0.35 });
    this.stationMats.trainWin = { mat: winMatT, base: 2.1 };
    const roofMat = std(0x1e2c44, { roughness: 0.6 });
    const wheelMat = std(PAL.ironDark, { roughness: 0.5, metalness: 0.5 });
    T.cars.forEach((cx, ci) => {
      // body
      this._box(train, T.carW - 0.15, 1.85, 2.15, cx, 1.68, T.z, bodyMat);
      this._box(train, T.carW - 0.1, 0.26, 2.19, cx, 1.18, T.z, stripeMat);
      this._box(train, T.carW - 0.1, 0.09, 2.2, cx, 1.34, T.z, stripe2);
      // roof
      this._box(train, T.carW - 0.35, 0.22, 1.85, cx, 2.72, T.z, roofMat);
      this._box(train, 1.1, 0.16, 0.9, cx + (ci % 2 ? 0.8 : -0.8), 2.9, T.z, std(PAL.iron));
      // gangway between cars
      if (ci < T.cars.length - 1) this._box(train, 0.55, 1.5, 1.6, cx + T.carW / 2, 1.6, T.z, darkMat);
      // windows (side facing +z)
      const wOffsets = [-1.62, -0.54, 0.54, 1.62];
      wOffsets.forEach(ox => {
        if (ci === 1 && Math.abs(ox) < 0.7) return; // middle door here
        this._plane(train, 0.78, 0.66, cx + ox, 2.02, T.z + 1.081, winMatT);
        this._box(train, 0.86, 0.06, 0.04, cx + ox, 2.38, T.z + 1.085, stripeMat, { cast: false });
      });
      // wheels + bogies
      [-1.35, 1.35].forEach(ox => {
        this._box(train, 1.2, 0.3, 1.5, cx + ox, 0.42, T.z, darkMat);
        [-0.86, 0.86].forEach(oz => {
          this._cyl(train, 0.34, 0.34, 0.18, cx + ox - 0.35, 0.36, T.z + oz, wheelMat, { rx: Math.PI / 2, seg: 14 });
          this._cyl(train, 0.34, 0.34, 0.18, cx + ox + 0.35, 0.36, T.z + oz, wheelMat, { rx: Math.PI / 2, seg: 14 });
        });
      });
    });
    // middle car door (facing +z)
    const doorX = T.cars[1];
    this._box(train, 1.2, 1.62, 0.06, doorX, 1.55, T.z + 1.075, std(0x2d6f78, { roughness: 0.5, metalness: 0.2 }));
    this._plane(train, 0.42, 0.62, doorX - 0.28, 2.02, T.z + 1.09, winMatT);
    this._plane(train, 0.42, 0.62, doorX + 0.28, 2.02, T.z + 1.09, winMatT);
    const doorGlowMat = basic(0x8ff6ff, { transparent: true, opacity: 0 });
    this._plane(train, 0.1, 1.5, doorX, 1.55, T.z + 1.115, doorGlowMat);
    this.stationMats.doorGlow = doorGlowMat;
    // destination board on middle car
    const destTex = signTexture([{ text: '0원역 막차  ·  23:50', size: 68, color: '#ffe6b0', glow: '#ffb347', glowBlur: 14, weight: 900 }], { pw: 768, ph: 128, bg: '#1b2740' });
    this._plane(train, 1.9, 0.32, doorX, 2.5, T.z + 1.09, new THREE.MeshBasicMaterial({ map: destTex, toneMapped: false }));
    // front (left end) nose + headlight
    const frontX = T.cars[0] - T.carW / 2 + 0.08;
    this._box(train, 0.5, 1.2, 1.9, frontX, 1.55, T.z, darkMat);
    this._prism(train, 1.9, 0.65, 0.5, std(0x2d3a55, { metalness: 0.3 }), frontX - 0.35, 0.2, T.z, { ry: Math.PI / 2 });
    const headMat = glowMat(0xfff1c8, 0.3);
    this.stationMats.headMat = { mat: headMat, base: 3.0 };
    this._sphere(train, 0.2, frontX - 0.28, 1.9, T.z, headMat, { cast: false });
    const headHalo = this._halo(train, frontX - 0.4, 1.9, T.z + 0.2, 3.4, 0xffe6b0, 0.1);
    this.stationMats.headHalo = headHalo;
    // tail lights (right end)
    const tailX = T.cars[2] + T.carW / 2 - 0.05;
    [-0.6, 0.6].forEach(oz => this._sphere(train, 0.09, tailX, 1.4, T.z + oz, glowMat(0xff4a3a, 0.8), { cast: false }));
    // side windows on +x end car (visible to camera)
    [T.z - 0.6, T.z + 0.55].forEach(oz => this._plane(train, 0.7, 0.62, T.cars[2] + T.carW / 2 - 0.05, 2.02, oz, winMatT, { ry: Math.PI / 2 }));
    // roof steam stack on front car
    this._cyl(train, 0.16, 0.2, 0.5, T.cars[0] - 1.2, 2.95, T.z, std(PAL.ironDark));
    this.trainSteamLocal = new THREE.Vector3(T.cars[0] - 1.2, 3.3, T.z);
    // warm pool under train windows
    this._pool(this.root, 13.6, -3.6, 12, 0xffb05a, 0.16, 0.042);
    // track under train
    this._trackSegment(4.9, 21.4, T.z, 0.07, true);
    // soft headlight cone on ground before station
    this._pool(this.root, frontX - 1.6, T.z, 6, 0xffe2a8, 0.18, 0.05);
  }

  _trackSegment(x1, x2, z, y = 0.06, sleepers = true) {
    const g = this.root;
    const len = Math.abs(x2 - x1), cx = (x1 + x2) / 2;
    const railMat = std(0x6c7ea3, { metalness: 0.65, roughness: 0.35, emissive: 0x2a4a7a, emissiveIntensity: 0.25 });
    [-0.62, 0.62].forEach(oz => this._box(g, len, 0.1, 0.12, cx, y + 0.05, z + oz, railMat, { cast: false }));
    if (sleepers) {
      const mat = std(PAL.woodDark, { roughness: 0.9 });
      for (let x = Math.min(x1, x2) + 0.4; x < Math.max(x1, x2); x += 0.95) {
        this._box(g, 0.26, 0.07, 1.85, x, y, z, mat, { cast: false });
      }
      this._box(g, len, 0.04, 2.3, cx, y - 0.05, z, std(0x2a3348, { roughness: 0.95 }), { cast: false });
    }
    return { railMat };
  }
  _trackNS(z1, z2, x, y = 0.06, sleepers = true) {
    const g = this.root;
    const len = Math.abs(z2 - z1), cz = (z1 + z2) / 2;
    const railMat = std(0x6c7ea3, { metalness: 0.65, roughness: 0.35, emissive: 0x2a4a7a, emissiveIntensity: 0.25 });
    [-0.62, 0.62].forEach(ox => this._box(g, 0.12, 0.1, len, x + ox, y + 0.05, cz, railMat, { cast: false }));
    if (sleepers) {
      const mat = std(PAL.woodDark, { roughness: 0.9 });
      for (let z = Math.min(z1, z2) + 0.4; z < Math.max(z1, z2); z += 0.95) {
        this._box(g, 1.85, 0.07, 0.26, x, y, z, mat, { cast: false });
      }
      this._box(g, 2.3, 0.04, len, x, y - 0.05, cz, std(0x2a3348, { roughness: 0.95 }), { cast: false });
    }
    return railMat;
  }

  // ── 끊긴 선로 + 발판 ─────────────────────────────────────────────────
  _buildTracksAndGap() {
    const g = this.root, G = LAYOUT.gap;
    // switch connector from station track to north branch
    {
      const x1 = 4.7, z1 = LAYOUT.train.z, x2 = 2.0, z2 = -7.3;
      const dx = x2 - x1, dz = z2 - z1, len = Math.hypot(dx, dz), ang = Math.atan2(dx, dz);
      const railMat = std(0x6c7ea3, { metalness: 0.65, roughness: 0.35, emissive: 0x2a4a7a, emissiveIntensity: 0.25 });
      [-0.62, 0.62].forEach(ox => this._box(g, 0.12, 0.1, len, (x1 + x2) / 2 + ox * Math.cos(ang), 0.11, (z1 + z2) / 2 - ox * Math.sin(ang), railMat, { ry: ang, cast: false }));
      for (let t = 0.15; t < 1; t += 0.22) this._box(g, 1.85, 0.07, 0.26, lerp(x1, x2, t), 0.06, lerp(z1, z2, t), std(PAL.woodDark), { ry: ang, cast: false });
    }
    this._trackNS(-7.2, -11.2, G.x, 0.06, true);
    this._trackNS(-13.6, -14.2, G.x, 0.06, false);
    // arena-embedded rails (on dais top y=0.17)
    this._trackNS(-13.6, -24.9, G.x, 0.13, false);

    // gap pit
    const pit = this._plane(g, 3.6, 2.5, G.x, 0.012, G.z, new THREE.MeshBasicMaterial({ color: 0x050912, toneMapped: false }), { rx: -Math.PI / 2 });
    this.gapGlow = this._pool(g, G.x, G.z, 4.2, 0x4fd8ff, 0.25, 0.02);
    // broken bent rails at both ends
    const bent = std(0x7d8fb5, { metalness: 0.7, roughness: 0.3, emissive: 0x3a6aa8, emissiveIntensity: 0.4 });
    [[-0.62, -11.15, 0.5], [0.62, -11.2, -0.4], [-0.62, -13.62, -0.45], [0.62, -13.58, 0.5]].forEach(([ox, z, r]) => {
      this._box(g, 0.12, 0.1, 0.85, G.x + ox, 0.16, z, bent, { rx: r });
    });
    // rubble in pit
    const rub = std(PAL.stoneDark, { roughness: 0.95 });
    for (let i = 0; i < 7; i++) {
      const s = this._sphere(g, 0.16 + Math.random() * 0.16, G.x - 1.3 + Math.random() * 2.6, 0.05, G.z - 0.9 + Math.random() * 1.8, rub, { cast: false });
      s.scale.y = 0.6;
    }
    // hazard posts + warning lamps (4 corners)
    const postMat = std(0xd75038, { roughness: 0.6 });
    const postW = std(0xfff1cc, { roughness: 0.6 });
    [[-1.9, -11.1], [1.9, -11.1], [-1.9, -13.7], [1.9, -13.7]].forEach(([ox, z], i) => {
      this._cyl(g, 0.08, 0.1, 0.95, G.x + ox, 0.48, z, i % 2 ? postMat : postW, { seg: 8 });
      this._cyl(g, 0.1, 0.08, 0.22, G.x + ox, 0.81, z, i % 2 ? postW : postMat, { seg: 8 });
      const lampM = glowMat(0xffb347, 1.2);
      this._sphere(g, 0.11, G.x + ox, 1.05, z, lampM, { cast: false });
      this._halo(g, G.x + ox, 1.05, z, 1.2, 0xffb347, 0.45);
      this.flickers.push({ mat: lampM, base: 1.2, amp: 0.6, speed: 3 + i, phase: i * 2 });
    });
    // barrier plank across south entrance
    this._box(g, 3.2, 0.16, 0.1, G.x, 0.55, -11.0, std(0xffd18b, { roughness: 0.6 }), { rz: 0.0 });
    const barTex = signTexture([{ text: '⚠ 선로 끊김', size: 84, color: '#2a1408', weight: 900 }], { pw: 512, ph: 128, bg: '#ffd18b', radius: 10 });
    this._plane(g, 1.9, 0.48, G.x, 0.55, -10.94, new THREE.MeshBasicMaterial({ map: barTex, toneMapped: false }));
    // sparks at broken ends (cyan points)
    const sg = new THREE.BufferGeometry();
    const SN = 26, sp = new Float32Array(SN * 3);
    this.sparkBase = [];
    for (let i = 0; i < SN; i++) {
      const end = i % 2 ? -13.55 : -11.25;
      this.sparkBase.push({ x: G.x + (Math.random() - 0.5) * 1.5, z: end + (Math.random() - 0.5) * 0.3, ph: Math.random() * TAU, sp: 0.5 + Math.random() * 1.2 });
      sp[i * 3] = G.x; sp[i * 3 + 1] = 0.3; sp[i * 3 + 2] = end;
    }
    sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
    this.sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0x7df6ff, size: 0.16, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    this.root.add(this.sparks);

    // foothold ghost (cyan dashed outline)
    const ghost = new THREE.Group(); g.add(ghost); this.ghost = ghost;
    const gm = basic(0x6ff2ff, { transparent: true, opacity: 0.75 });
    const gEdge = [[0, 1.42, 2.7, 0.12], [0, -1.42, 2.7, 0.12], [-1.32, 0, 0.12, 2.9], [1.32, 0, 0.12, 2.9]];
    gEdge.forEach(([ox, oz, w, d]) => this._box(ghost, w, 0.05, d, G.x + ox, 0.15, G.z + oz, gm, { cast: false, recv: false }));
    // arrow chevrons pointing north
    [0.7, 0.0, -0.7].forEach((oz, i) => {
      const a = this._box(ghost, 1.3, 0.05, 0.14, G.x, 0.16, G.z + oz, gm, { cast: false, recv: false, rz: 0 });
      a.rotation.y = 0; a.material = gm;
      a.scale.x = 0.9 - i * 0.15;
    });
    this.ghost = ghost;

    // plank (foothold) — hidden until placed
    const plank = new THREE.Group(); g.add(plank); this.plank = plank;
    const woodP = std(0x9a6f42, { roughness: 0.8 });
    const woodP2 = std(0x7c5632, { roughness: 0.85 });
    [-0.85, 0, 0.85].forEach((ox, i) => {
      this._box(plank, 0.72, 0.15, 3.15, G.x + ox, 0.22, G.z, i % 2 ? woodP : woodP2);
      this._box(plank, 0.05, 0.17, 3.15, G.x + ox - 0.3, 0.22, G.z, std(PAL.brass, { metalness: 0.6, roughness: 0.35 }), { cast: false });
    });
    [-1.1, 1.1].forEach(oz => this._box(plank, 2.75, 0.07, 0.2, G.x, 0.31, G.z + oz, std(PAL.brass, { metalness: 0.6, roughness: 0.35 })));
    // coop glow edges (teal)
    const coopMat = glowMat(0x75ddba, 2.0);
    this.plankCoopMat = coopMat;
    [-1.34, 1.34].forEach(ox => this._box(plank, 0.08, 0.06, 3.2, G.x + ox, 0.31, G.z, coopMat, { cast: false, recv: false }));
    // two coop rings on plank ends
    const ringMat = glowMat(0x75ddba, 1.8);
    [-1.0, 1.0].forEach(oz => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 28), ringMat);
      ring.rotation.x = Math.PI / 2; ring.position.set(G.x, 0.35, G.z + oz); plank.add(ring);
    });
    this.plankHalo = this._halo(plank, G.x, 0.5, G.z, 6, 0x75ddba, 0.3);
    plank.visible = false;
  }

  // ── 북문 광장(보스) + 던전/광산 ──────────────────────────────────────
  _buildArenaAndMine() {
    const g = this.root, A = LAYOUT.arena, M = LAYOUT.mine;
    // dais
    const dais = this._cyl(g, A.r, A.r + 0.15, 0.18, A.x, 0.09, A.z, std(0x3a465e, { roughness: 0.9 }), { seg: 48 });
    dais.receiveShadow = true;
    const topTex = canvasTexture(512, 512, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.translate(w / 2, h / 2);
      ctx.strokeStyle = 'rgba(170,195,240,0.35)'; ctx.lineWidth = 6;
      [210, 150, 80].forEach(r => { ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,209,139,0.4)'; ctx.lineWidth = 4;
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 80, Math.sin(a) * 80); ctx.lineTo(Math.cos(a) * 210, Math.sin(a) * 210); ctx.stroke(); }
    });
    this._plane(g, A.r * 2 - 0.4, A.r * 2 - 0.4, A.x, 0.185, A.z, new THREE.MeshBasicMaterial({ map: topTex, transparent: true, depthWrite: false, toneMapped: false }), { rx: -Math.PI / 2 });
    // boundary ring (red, activated in fight)
    const boundMat = glowMat(0xff5a3c, 0.25, { transparent: true, opacity: 0.4 });
    const bound = new THREE.Mesh(new THREE.TorusGeometry(A.r - 0.12, 0.055, 8, 64), boundMat);
    bound.rotation.x = Math.PI / 2; bound.position.set(A.x, 0.2, A.z); g.add(bound);
    this.arenaRingMat = boundMat;
    // braziers
    this.flames = [];
    const brazierMat = std(PAL.stoneDark, { roughness: 0.9 });
    const bowlMat = std(PAL.iron, { metalness: 0.5, roughness: 0.45 });
    const flameMats = [];
    for (let i = 0; i < 6; i++) {
      const a = i * TAU / 6 + Math.PI / 6;
      const x = A.x + Math.cos(a) * (A.r + 0.85), z = A.z + Math.sin(a) * (A.r + 0.85);
      this._cyl(g, 0.2, 0.3, 1.05, x, 0.52, z, brazierMat, { seg: 8 });
      this._cyl(g, 0.42, 0.24, 0.3, x, 1.15, z, bowlMat, { seg: 10 });
      const fm = glowMat(0xff8a3c, 2.4);
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.7, 6), fm);
      fl.position.set(x, 1.65, z); g.add(fl); this.flames.push({ mesh: fl, ph: i * 1.3, mat: fm });
      this._halo(g, x, 1.6, z, 3.2, 0xff7a3c, 0.5);
      this.flickers.push({ mat: fm, base: 2.4, amp: 0.3, speed: 6 + i * 0.7, phase: i });
    }
    // arena torches embers
    this._pool(g, A.x, A.z, A.r * 2.4, 0xff6a3a, 0.14, 0.19);

    // rock wall (north + west)
    const rockA = std(0x2b3248, { roughness: 0.95, flatShading: true });
    const rockB = std(0x222940, { roughness: 0.95, flatShading: true });
    const rockC = std(0x353d58, { roughness: 0.9, flatShading: true });
    const rock = (x, y, z, s, mat, sy = 1) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat);
      m.position.set(x, y, z); m.scale.set(1, sy, 1); m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      m.castShadow = true; m.receiveShadow = true; g.add(m); return m;
    };
    const northRocks = [[-6.2, 1.8, -26.8, 2.8, rockA], [-3.6, 2.4, -27.8, 3.0, rockB], [-0.6, 3.4, -28.6, 3.4, rockA], [5.0, 3.6, -28.6, 3.6, rockC], [7.8, 2.6, -27.6, 3.0, rockB], [10.2, 1.8, -26.6, 2.6, rockA], [0.6, 5.8, -29.6, 3.2, rockB], [8.6, 5.4, -29.8, 3.2, rockA], [-4.4, 5.6, -29.6, 3.4, rockC], [4.4, 6.2, -30.0, 3.0, rockA], [-8.2, 1.4, -25.4, 2.2, rockB], [11.4, 1.2, -24.4, 1.9, rockB]];
    northRocks.forEach(([x, y, z, s, m]) => rock(x, y - 0.4, z, s, m, 0.85));
    // west canyon rocks
    const westRocks = [[-5.8, 1.2, -16.2, 2.0], [-6.8, 1.8, -19.4, 2.4], [-6.2, 1.4, -22.6, 2.1], [-4.9, 0.8, -24.4, 1.4], [-7.6, 2.3, -21.2, 2.0]];
    westRocks.forEach(([x, y, z, s], i) => rock(x, y - 0.3, z, s, i % 2 ? rockA : rockB, 0.85));
    // east low rocks (don't block camera)
    [[8.4, 0.5, -16.8, 1.1], [9.0, 0.5, -21.4, 1.2], [8.2, 0.45, -24.2, 1.0]].forEach(([x, y, z, s], i) => rock(x, y - 0.2, z, s, i % 2 ? rockB : rockA, 0.7));

    // mine arch
    const woodD = std(PAL.woodDark, { roughness: 0.85 });
    const wood = std(PAL.wood, { roughness: 0.8 });
    this._box(g, 0.44, 3.3, 0.44, M.x - 1.9, 1.65, M.z, woodD);
    this._box(g, 0.44, 3.3, 0.44, M.x + 1.9, 1.65, M.z, woodD);
    this._box(g, 4.7, 0.46, 0.5, M.x, 3.5, M.z, wood);
    this._box(g, 0.2, 1.0, 0.2, M.x - 1.15, 3.15, M.z, woodD, { rz: 0.75 });
    this._box(g, 0.2, 1.0, 0.2, M.x + 1.15, 3.15, M.z, woodD, { rz: -0.75 });
    // dark doorway
    this._plane(g, 3.4, 3.1, M.x, 1.6, M.z + 0.05, new THREE.MeshBasicMaterial({ color: 0x05070d, toneMapped: false }));
    // inner ember glow
    const emberM = glowMat(0xff7a3c, 1.4, { transparent: true, opacity: 0.7 });
    this._plane(g, 1.5, 0.5, M.x, 0.55, M.z + 0.08, emberM);
    // crystals
    [[-1.2, 0.5, M.z + 0.4, 0x6ff2ff], [1.35, 0.4, M.z + 0.45, 0xffb347], [-0.5, 0.35, M.z + 0.55, 0xff8a3c]].forEach(([ox, y, z, c]) => {
      const cr = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat(c, 1.5));
      cr.position.set(M.x + ox, y + 0.2, z); cr.scale.y = 1.7; g.add(cr);
    });
    // mine sign
    const mineTex = signTexture([{ text: '던전 · 광산', size: 110, color: '#ffe6b0', weight: 900 }], { pw: 512, ph: 192, bg: '#2a1a10', border: '#c8963e', radius: 18, borderW: 8 });
    this._plane(g, 2.9, 1.05, M.x, 4.15, M.z + 0.3, new THREE.MeshBasicMaterial({ map: mineTex, toneMapped: false }));
    this._halo(g, M.x, 1.4, M.z + 0.4, 5, 0xff8a4a, 0.3);

    // dormant cart (shown before boss intro)
    const cart = new THREE.Group(); g.add(cart); this.cartProp = cart;
    cart.position.set(LAYOUT.bossHome.x, 0.2, LAYOUT.bossHome.z);
    const cartMat = std(0x4a556e, { metalness: 0.4, roughness: 0.5 });
    const c1 = this._box(cart, 2.0, 0.95, 1.4, 0, 0.9, 0, cartMat, { rz: 0.32 });
    this._box(cart, 2.1, 0.14, 1.5, 0.05, 1.32, 0, std(PAL.brass, { metalness: 0.6, roughness: 0.4 }), { rz: 0.32 });
    this._cyl(cart, 0.42, 0.42, 0.22, -0.7, 0.45, 0.62, std(PAL.ironDark, { metalness: 0.4 }), { rx: Math.PI / 2 });
    this._cyl(cart, 0.42, 0.42, 0.22, 0.7, 0.45, 0.62, std(PAL.ironDark, { metalness: 0.4 }), { rx: Math.PI / 2 });
    this._box(cart, 1.6, 0.1, 0.9, -0.5, 1.25, -0.3, std(0x2a3247, { roughness: 0.9 }), { rz: -0.25, ry: 0.3 });
    // warning seal sign
    const sealTex = signTexture([{ text: '수호자 봉인', size: 78, color: '#ff7a5c', weight: 900 }], { pw: 384, ph: 128, bg: '#1a0e0c', border: '#d75038', radius: 12, borderW: 6 });
    this._plane(cart, 1.3, 0.44, 0, 0.6, 0.95, new THREE.MeshBasicMaterial({ map: sealTex, toneMapped: false }));
    this._halo(cart, 0, 1.2, 0, 4, 0xff5a3c, 0.25);
  }

  // ── 광장 · 시세나무 · 소품 ───────────────────────────────────────────
  _buildPlazaAndProps() {
    const g = this.root;
    // 시세나무
    const T = LAYOUT.tree;
    const trunk = std(0x5c4030, { roughness: 0.9 });
    this._cyl(g, 1.05, 1.15, 0.24, T.x, 0.12, T.z, std(PAL.stoneDark, { roughness: 0.9 }), { seg: 20 });
    this._cyl(g, 0.3, 0.5, 3.4, T.x, 1.8, T.z, trunk, { seg: 10 });
    [[-0.7, 3.0, 0.2, 0.6], [0.6, 3.1, -0.2, -0.5], [0.15, 3.3, 0.55, 0.2]].forEach(([ox, y, oz, rz]) => this._cyl(g, 0.12, 0.2, 1.7, T.x + ox, y, T.z + oz, trunk, { rz, seg: 8 }));
    const leafMats = [std(0x1e5a50, { roughness: 0.85, flatShading: true }), std(0x2a7463, { roughness: 0.85, flatShading: true }), std(0x184a45, { roughness: 0.85, flatShading: true })];
    const canopySpots = [[0, 5.0, 0, 1.7], [-1.25, 4.5, 0.3, 1.25], [1.2, 4.6, -0.2, 1.3], [0.3, 4.4, 1.15, 1.15], [-0.4, 4.4, -1.15, 1.2], [0.2, 6.0, 0.1, 1.2], [-0.9, 5.5, -0.6, 1.0], [0.9, 5.5, 0.6, 1.0], [1.3, 4.1, 0.8, 0.85], [-1.3, 4.0, -0.7, 0.85]];
    canopySpots.forEach(([ox, y, oz, r], i) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leafMats[i % 3]);
      m.position.set(T.x + ox, y, T.z + oz); m.castShadow = true; m.receiveShadow = true; g.add(m);
    });
    // glowing market fruits
    const fruitMats = [glowMat(0xffd18b, 2.2), glowMat(0x75ddba, 1.8), glowMat(0xffb347, 2.0)];
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, r = 0.7 + (i % 3) * 0.55, y = 4.1 + (i % 5) * 0.42;
      this._sphere(g, 0.12 + (i % 2) * 0.04, T.x + Math.cos(a) * r, y, T.z + Math.sin(a) * r * 0.85, fruitMats[i % 3], { cast: false });
    }
    this.treeHalo = this._halo(g, T.x, 4.9, T.z, 8.5, 0xffc470, 0.28);
    // floating coin
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 20), std(PAL.brass, { metalness: 0.85, roughness: 0.25, emissive: 0x8a5a10, emissiveIntensity: 0.5 }));
    coin.rotation.x = Math.PI / 2; coin.position.set(T.x + 1.5, 4.35, T.z + 1.25); g.add(coin);
    this.coin = coin; this.coinBaseY = 4.35;
    this._halo(g, T.x + 1.5, 4.35, T.z + 1.25, 1.6, 0xffd18b, 0.5);
    // tree warm pool
    this._pool(g, T.x, T.z, 9, 0xffc070, 0.2, 0.035);
    // 벤치 around plaza
    const benchAt = (x, z, ry) => {
      const b = new THREE.Group();
      this._box(b, 1.9, 0.1, 0.5, 0, 0.45, 0, std(PAL.wood)); this._box(b, 1.9, 0.45, 0.09, 0, 0.7, -0.22, std(PAL.wood));
      [[-0.8], [0.8]].forEach(([bx]) => this._box(b, 0.1, 0.45, 0.45, bx, 0.22, 0, std(PAL.woodDark)));
      b.position.set(x, 0, z); b.rotation.y = ry; g.add(b);
    };
    benchAt(-1.1, 4.4, Math.PI + 0.1);
    benchAt(1.9, 4.2, Math.PI - 0.15);
    benchAt(-4.4, -1.4, Math.PI / 2 + 0.15);

    // market stalls
    const stallAt = (x, z, ry, c1, c2) => {
      const s = new THREE.Group(); s.position.set(x, 0, z); s.rotation.y = ry; g.add(s);
      const wd = std(PAL.wood, { roughness: 0.8 }), wdD = std(PAL.woodDark, { roughness: 0.85 });
      [[-0.8, -0.5], [0.8, -0.5], [-0.8, 0.5], [0.8, 0.5]].forEach(([px, pz]) => this._box(s, 0.1, 1.85, 0.1, px, 0.92, pz, wdD));
      this._box(s, 1.85, 0.5, 1.0, 0, 0.42, 0, wd);
      this._box(s, 1.95, 0.08, 1.1, 0, 0.68, 0, std(PAL.woodLight));
      // striped awning
      for (let i = 0; i < 6; i++) this._box(s, 0.34, 0.07, 1.5, -0.85 + i * 0.34, 1.98, 0.05, std(i % 2 ? c1 : c2, { roughness: 0.75 }), { rx: 0.16 });
      this._box(s, 2.1, 0.07, 0.08, 0, 2.06, -0.6, wdD);
      // goods
      [[-0.5, 0xffd18b], [0, 0xff8f6b], [0.5, 0x75ddba]].forEach(([ox, c], i) => this._sphere(s, 0.13, ox, 0.82, 0.1, glowMat(c, 1.0), { cast: false }));
      this._halo(s, 0, 1.1, 0.2, 2.4, 0xffb760, 0.4);
      this._box(s, 0.22, 0.32, 0.22, -0.75, 1.6, 0.45, glowMat(0xff9a4a, 1.6), { cast: false });
    };
    stallAt(6.4, 1.8, -0.2, 0xd75038, 0xfff1cc);
    stallAt(4.5, 3.3, -0.3, 0x2a8f8a, 0xffd18b);

    // lamp posts
    const lampPositions = [[-2.9, 3.3], [3.4, 3.6], [6.0, 0.8], [2.7, -8.9], [-1.9, -8.6], [18.6, -2.6], [9.0, -1.2], [-12.6, 1.4], [9.6, -22.8], [-3.4, -22.8]];
    const postMat = std(PAL.ironDark, { metalness: 0.5, roughness: 0.5 });
    lampPositions.forEach(([x, z], i) => {
      this._cyl(g, 0.06, 0.1, 2.7, x, 1.35, z, postMat, { seg: 8 });
      this._cyl(g, 0.17, 0.2, 0.14, x, 0.07, z, postMat, { seg: 8 });
      this._box(g, 0.5, 0.06, 0.06, x + 0.2, 2.72, z, postMat, { cast: false });
      const lm = glowMat(0xffdfa0, 2.0);
      this._sphere(g, 0.2, x + 0.42, 2.56, z, lm, { cast: false, sy: 1.2 });
      this._cyl(g, 0.14, 0.22, 0.1, x + 0.42, 2.82, z, postMat, { cast: false });
      this._halo(g, x + 0.42, 2.56, z, 2.4, 0xffd18b, 0.5);
      this._pool(g, x + 0.4, z, 4.6, 0xffc070, 0.26, 0.043);
      this.flickers.push({ mat: lm, base: 2.0, amp: 0.08, speed: 2.2 + i * 0.37, phase: i * 1.3 });
    });

    // 문자열 전구 (string lights across the plaza)
    const pA = new THREE.Vector3(-5.0, 4.2, 4.6), pB = new THREE.Vector3(5.8, 4.2, 4.1);
    this._cyl(g, 0.07, 0.1, 4.2, pA.x, 2.1, pA.z, postMat, { seg: 8 });
    this._cyl(g, 0.07, 0.1, 4.2, pB.x, 2.1, pB.z, postMat, { seg: 8 });
    // pole cap lanterns
    [[pA.x, pA.z], [pB.x, pB.z]].forEach(([px, pz]) => {
      const capM = glowMat(0xffd18b, 2.2);
      this._sphere(g, 0.16, px, 4.3, pz, capM, { cast: false });
      this._halo(g, px, 4.3, pz, 2.2, 0xffd18b, 0.5);
      this.flickers.push({ mat: capM, base: 2.2, amp: 0.1, speed: 3.3, phase: px });
    });
    for (let i = 1; i < 20; i++) {
      const t = i / 20;
      const x = lerp(pA.x, pB.x, t), z = lerp(pA.z, pB.z, t);
      const y = lerp(pA.y, pB.y, t) - Math.sin(t * Math.PI) * 1.15;
      const cm = glowMat(i % 2 ? 0xffd18b : 0x75ddba, 1.8);
      this._sphere(g, 0.085, x, y - 0.1, z, cm, { cast: false });
      if (i % 4 === 0) this._halo(g, x, y - 0.1, z, 1.1, i % 8 ? 0xffd18b : 0x75ddba, 0.4);
    }
    this._box(g, Math.hypot(pB.x - pA.x, pB.z - pA.z), 0.02, 0.02, (pA.x + pB.x) / 2, 3.75, (pA.z + pB.z) / 2, postMat, { cast: false, ry: -Math.atan2(pB.z - pA.z, pB.x - pA.x) });

    // direction signpost
    {
      const sp = new THREE.Group(); sp.position.set(0.0, 0, -5.3); g.add(sp);
      this._cyl(sp, 0.07, 0.09, 2.3, 0, 1.15, 0, std(PAL.woodDark));
      const t1 = signTexture([{ text: '북문 선로 ↑', size: 64, color: '#ffe9c0', weight: 900 }], { pw: 384, ph: 96, bg: '#26324c', border: '#ffd18b', radius: 10, borderW: 4 });
      const t2 = signTexture([{ text: '0원역 →', size: 64, color: '#dffbff', weight: 900 }], { pw: 384, ph: 96, bg: '#26324c', border: '#6ff2ff', radius: 10, borderW: 4 });
      const t3 = signTexture([{ text: '← 찜질방', size: 64, color: '#ffe9c0', weight: 900 }], { pw: 384, ph: 96, bg: '#26324c', border: '#ff9a4a', radius: 10, borderW: 4 });
      this._plane(sp, 1.35, 0.34, 0.35, 2.15, 0.05, new THREE.MeshBasicMaterial({ map: t1, toneMapped: false }));
      this._plane(sp, 1.35, 0.34, 0.55, 1.78, 0.05, new THREE.MeshBasicMaterial({ map: t2, toneMapped: false }));
      this._plane(sp, 1.35, 0.34, -0.45, 1.42, 0.05, new THREE.MeshBasicMaterial({ map: t3, toneMapped: false }));
    }

    // background houses (edges)
    const house = (x, z, w, h, d, ry, wallC, roofC) => {
      const hs = new THREE.Group(); hs.position.set(x, 0, z); hs.rotation.y = ry; g.add(hs);
      this._box(hs, w, h, d, 0, h / 2, 0, std(wallC, { roughness: 0.88 }));
      const slope = Math.atan2(h * 0.42, d / 2 + 0.3), plen = Math.hypot(h * 0.42, d / 2 + 0.4);
      const rm = std(roofC, { roughness: 0.75 });
      const ra = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.16, plen), rm); ra.position.set(0, h + h * 0.21, d / 4 + 0.05); ra.rotation.x = slope; ra.castShadow = true; hs.add(ra);
      const rb = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.16, plen), rm); rb.position.set(0, h + h * 0.21, -d / 4 - 0.05); rb.rotation.x = -slope; rb.castShadow = true; hs.add(rb);
      this._prism(hs, d, h * 0.42, 0.12, std(wallC, { roughness: 0.88 }), -w / 2, h, 0, { ry: Math.PI / 2 });
      this._prism(hs, d, h * 0.42, 0.12, std(wallC, { roughness: 0.88 }), w / 2, h, 0, { ry: Math.PI / 2 });
      // lit windows front
      const wm = glowMat(0xffc46e, 1.2);
      this._plane(hs, 0.55, 0.62, -w * 0.22, h * 0.56, d / 2 + 0.02, wm);
      this._plane(hs, 0.55, 0.62, w * 0.22, h * 0.56, d / 2 + 0.02, wm);
      this._box(hs, 0.5, 1.1, 0.08, 0, 0.55, d / 2 + 0.03, std(PAL.woodDark));
      this._halo(hs, 0, h * 0.6, d / 2 + 0.4, 3, 0xffb050, 0.3);
    };
    house(-16.2, 3.2, 3.2, 2.3, 2.6, 0.55, 0xcdb890, 0x7a3b32);
    house(-14.8, -11.6, 3.0, 2.5, 2.6, 0.25, 0xb9c4d6, 0x324560);
    house(19.7, 1.8, 3.0, 2.4, 2.6, -0.6, 0xc9b48d, 0x7a3b32);
    house(19.9, -13.2, 3.2, 2.2, 2.4, -1.1, 0x9fb0c8, 0x324560);
    house(11.8, 5.4, 2.6, 2.0, 2.2, 0.15, 0xb8a988, 0x324560);

    // fences along path edges (decorative)
    const fenceRun = (x1, z1, x2, z2, n) => {
      const fm = std(PAL.woodDark, { roughness: 0.9 });
      const ang = Math.atan2(x2 - x1, z2 - z1);
      for (let i = 0; i <= n; i++) {
        const t = i / n, x = lerp(x1, x2, t), z = lerp(z1, z2, t);
        this._box(g, 0.1, 0.72, 0.1, x, 0.36, z, fm);
      }
      const len = Math.hypot(x2 - x1, z2 - z1);
      this._box(g, 0.06, 0.09, len, (x1 + x2) / 2, 0.55, (z1 + z2) / 2, fm, { ry: ang, cast: false });
      this._box(g, 0.06, 0.09, len, (x1 + x2) / 2, 0.3, (z1 + z2) / 2, fm, { ry: ang, cast: false });
    };
    fenceRun(0.55, -5.1, 0.55, -10.9, 6);
    fenceRun(3.45, -5.1, 3.45, -10.9, 6);
  }

  // ── 보급 상자 ────────────────────────────────────────────────────────
  _buildCrate() {
    const C = LAYOUT.crate, g = new THREE.Group(); g.position.set(C.x, 0, C.z); this.root.add(g);
    this.crateGroup = g;
    const wd = std(PAL.wood, { roughness: 0.8 }), wdD = std(PAL.woodDark, { roughness: 0.85 });
    const brass = std(PAL.brass, { metalness: 0.65, roughness: 0.35 });
    this._box(g, 1.1, 0.72, 0.9, 0, 0.42, 0, wd);
    this._box(g, 1.14, 0.1, 0.94, 0, 0.12, 0, wdD);
    [[-0.5, 0.4], [0.5, 0.4], [-0.5, -0.4], [0.5, -0.4]].forEach(([x, z]) => this._box(g, 0.12, 0.78, 0.12, x, 0.42, z, brass));
    // lid (pivots at back)
    const lid = new THREE.Group(); lid.position.set(0, 0.8, -0.45); g.add(lid); this.crateLid = lid;
    this._box(lid, 1.14, 0.14, 0.96, 0, 0.07, 0.45, wdD);
    this._box(lid, 1.16, 0.06, 0.1, 0, 0.12, 0.9, brass, { cast: false });
    // tag
    const tagTex = signTexture([{ text: 'T2 · 스튜디오 보급', size: 54, color: '#12281f', weight: 900 }], { pw: 512, ph: 112, bg: '#75ddba', radius: 16 });
    this._plane(g, 0.86, 0.2, 0, 0.62, 0.462, new THREE.MeshBasicMaterial({ map: tagTex, toneMapped: false }));
    // inner glow (shown when opened)
    this.crateInner = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.7), glowMat(0x75ddba, 2.2));
    this.crateInner.position.set(0, 0.79, 0); this.crateInner.visible = false; g.add(this.crateInner);
    this.crateHalo = this._halo(g, 0, 0.9, 0, 3.2, 0x75ddba, 0.4);
    this.crateRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.045, 8, 32), glowMat(0x75ddba, 1.8));
    this.crateRing.rotation.x = Math.PI / 2; this.crateRing.position.y = 0.05; g.add(this.crateRing);
    this.cratePool = this._pool(g, 0, 0, 4.2, 0x75ddba, 0.28, 0.04);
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

    // legs (pivot at hip)
    const legGeo = new THREE.CapsuleGeometry(0.115, 0.26, 4, 8);
    const mkLeg = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.2, 0.42, 0);
      const m = new THREE.Mesh(legGeo, skinDark); m.position.y = -0.22; m.castShadow = true; p.add(m);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), outfitDark); foot.scale.set(1, 0.6, 1.5); foot.position.set(0, -0.4, 0.08); foot.castShadow = true; p.add(foot);
      root.add(p); return p;
    };
    const legL = mkLeg(-1), legR = mkLeg(1);
    // belly / torso
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 16), outfit); torso.scale.set(1, 1.12, 0.9); torso.position.y = 0.92; torso.castShadow = true; root.add(torso);
    const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), cream); bellyPatch.scale.set(0.85, 1.0, 0.55); bellyPatch.position.set(0, 0.9, 0.26); root.add(bellyPatch);
    // arms (pivot at shoulder)
    const armGeo = new THREE.CapsuleGeometry(0.095, 0.24, 4, 8);
    const mkArm = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.44, 1.1, 0.02);
      const m = new THREE.Mesh(armGeo, skin); m.position.y = -0.18; m.castShadow = true; p.add(m);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), cream); hand.position.y = -0.36; hand.castShadow = true; p.add(hand);
      p.rotation.z = sx * 0.26; root.add(p); return p;
    };
    const armL = mkArm(-1), armR = mkArm(1);
    // head
    const head = new THREE.Group(); head.position.y = 1.62; root.add(head);
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 18), skin); headMesh.scale.set(1, 0.94, 0.96); headMesh.castShadow = true; head.add(headMesh);
    // cheeks / muzzle
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cream); muzzle.scale.set(1, 0.72, 0.5); muzzle.position.set(0, -0.14, 0.4); head.add(muzzle);
    // eyes
    [-1, 1].forEach(sx => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.135, 14, 12), black); eye.position.set(sx * 0.19, 0.07, 0.4); head.add(eye);
      const hl = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), white); hl.position.set(sx * 0.19 + 0.045, 0.125, 0.51); head.add(hl);
    });
    // antennae
    const mkAnt = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 0.16, 0.42, 0.02);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.56, 6), skinDark); stalk.position.y = 0.26; p.add(stalk);
      const bulbMat = glowMat(opts.antennaGlow ?? 0x6ff2ff, 1.8);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), bulbMat); bulb.position.y = 0.58; bulb.castShadow = true; p.add(bulb);
      p.rotation.z = sx * -0.42; p.rotation.x = -0.22; head.add(p);
      return p;
    };
    const antL = mkAnt(-1), antR = mkAnt(1);
    // backpack
    const pack = new THREE.Group(); pack.position.set(0, 1.02, -0.4); root.add(pack);
    const packBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.5, 0.28), outfitDark); packBox.castShadow = true; pack.add(packBox);
    const packStrap = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.3), std(PAL.brass, { metalness: 0.6, roughness: 0.4 })); packStrap.position.y = 0.12; pack.add(packStrap);
    this._box(pack, 0.09, 0.62, 0.09, 0.1, 0.48, 0.02, std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    this._box(pack, 0.24, 0.14, 0.08, 0.1, 0.8, 0.02, std(PAL.brass, { metalness: 0.7, roughness: 0.3 }));
    // optional extras
    if (opts.hat === 'cap') {
      const capM = std(0x223354, { roughness: 0.6 });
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
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 14), glowMat(0x6ff2ff, 1.2)); lens.position.set(sx * 0.17, 0.36, 0.39); lens.rotation.x = -0.4; head.add(lens);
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
      const tm = new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffd18b, emissiveIntensity: 0.8, roughness: 0.6, side: THREE.DoubleSide });
      [-0.06, 0.06].forEach((ox, i) => {
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.32), tm); p.position.set(ox, 0.1 + i * 0.05, 0.05 + i * 0.02); p.rotation.set(-0.3, 0.2, (i ? 1 : -1) * 0.18); tk.add(p);
      });
    }
    if (opts.lantern) {
      const l = new THREE.Group(); l.position.set(-0.36, 0.1, 0.16); root.add(l);
      this._cyl(l, 0.02, 0.02, 0.5, 0, 0.2, 0, std(PAL.ironDark), { cast: false });
      this._sphere(l, 0.11, 0, -0.08, 0, glowMat(0xffd18b, 2.2), { cast: false });
      this._halo(l, 0, -0.08, 0, 1.2, 0xffd18b, 0.6);
      l.rotation.z = 0.2;
    }
    root.scale.setScalar(s);
    return { root, head, antL, antR, armL, armR, legL, legR, torso, pack, flashMats, weapon: root.userData.weapon || null };
  }

  _buildCharacters() {
    // HERO (정비사)
    const hero = this._makeAnt({ scale: 0.95, skin: 0xc97a35, skinDark: 0x8a4f1e, outfit: 0x25837f, outfitDark: 0x1a5f5d, hat: 'hardhat', goggles: true, weapon: 'wrench', antennaGlow: 0x6ff2ff });
    hero.root.position.set(LAYOUT.start.x, 0, LAYOUT.start.z);
    this.root.add(hero.root);
    this.hero = hero;
    this.heroRing = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.045, 8, 32), basic(0x8ff6ff, { transparent: true, opacity: 0.75 }));
    this.heroRing.rotation.x = Math.PI / 2; this.heroRing.position.y = 0.05; this.root.add(this.heroRing);
    // dodge afterimages pool
    this.afterimages = [];
    for (let i = 0; i < 4; i++) {
      const m = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 24), basic(0x6ff2ff, { transparent: true, opacity: 0 }));
      m.rotation.x = Math.PI / 2; m.visible = false; this.root.add(m);
      this.afterimages.push({ mesh: m, life: 0 });
    }

    // NPC 단추 (역무원)
    const danchu = this._makeAnt({ scale: 0.98, skin: 0xb56b2c, skinDark: 0x7c4518, outfit: 0x2c3f66, outfitDark: 0x1f2d4c, hat: 'cap', tickets: true, scarf: 0xffd18b, antennaGlow: 0xffd18b });
    danchu.root.position.set(LAYOUT.npc.x, 0, LAYOUT.npc.z);
    danchu.root.rotation.y = -0.5;
    this.root.add(danchu.root);
    this.danchu = danchu;
    // small ticket glow
    this._halo(this.root, LAYOUT.npc.x + 0.2, 1.2, LAYOUT.npc.z + 0.4, 1.4, 0xffd18b, 0.35);

    // Companion 보리 (작은 등불 든 동료)
    const bori = this._makeAnt({ scale: 0.62, skin: 0xd08a45, skinDark: 0x92541f, outfit: 0x2f6f5e, outfitDark: 0x1f4b40, scarf: 0x75ddba, lantern: true, antennaGlow: 0x75ddba });
    bori.root.position.set(LAYOUT.start.x + 1.1, 0, LAYOUT.start.z + 0.9);
    this.root.add(bori.root);
    this.bori = bori;

    // 솔잎 (발판을 써 준 동료 · 기록원)
    const solip = this._makeAnt({ scale: 0.88, skin: 0xd18f4a, skinDark: 0x8f5620, outfit: 0x2f8a7c, outfitDark: 0x1f6258, scarf: 0x75ddba, antennaGlow: 0x75ddba, goggles: false });
    solip.root.position.set(LAYOUT.solipStart.x, 0, LAYOUT.solipStart.z);
    solip.root.visible = false;
    this.root.add(solip.root);
    this.solip = solip;
    this.solipHalo = this._halo(this.root, 0, 0, 0, 1.8, 0x75ddba, 0.45);
    this.solipHalo.visible = false;

    // ambient villagers
    this.villagers = [];
    const v1 = this._makeAnt({ scale: 0.72, skin: 0xbf7a3c, skinDark: 0x80491c, outfit: 0x6a4a8a, outfitDark: 0x4c3366, antennaGlow: 0xff9ec4 });
    v1.root.position.set(2.4, 0, 1.6); this.root.add(v1.root);
    const v2 = this._makeAnt({ scale: 0.7, skin: 0xb06b30, skinDark: 0x74421a, outfit: 0x8a6a2a, outfitDark: 0x614a1c, antennaGlow: 0xffd18b, scarf: 0xffd18b });
    v2.root.position.set(10.2, 0, -2.2); this.root.add(v2.root);
    this.villagers.push({ ant: v1, cx: 2.2, cz: 1.6, r: 2.0, speed: 0.55, ph: 0.3 });
    this.villagers.push({ ant: v2, cx: 11.8, cz: -2.4, r: 2.4, speed: 0.4, ph: 2.1 });

    this._buildBoss();
  }

  _buildBoss() {
    const b = new THREE.Group(); b.position.set(LAYOUT.bossHome.x, 0.2, LAYOUT.bossHome.z);
    b.visible = false; this.root.add(b); this.bossGroup = b;
    const iron = std(0x4d5c7e, { roughness: 0.5, metalness: 0.45 });
    const ironD = std(0x333f5e, { roughness: 0.55, metalness: 0.4 });
    const ironL = std(0x6d7ea6, { roughness: 0.45, metalness: 0.45 });
    const brass = std(0xd4a548, { metalness: 0.75, roughness: 0.3 });
    const flashMats = [iron, ironD, ironL, brass];

    // hover base wheels
    [-1.25, 1.25].forEach(sx => {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.24, 10, 22), ironD);
      wheel.position.set(sx, 0.85, 0); wheel.rotation.y = Math.PI / 2; wheel.castShadow = true; b.add(wheel);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), brass); hub.position.set(sx, 0.85, 0); hub.rotation.z = Math.PI / 2; b.add(hub);
      for (let i = 0; i < 3; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.14), ironL); spoke.position.set(sx, 0.85, 0); spoke.rotation.x = i * Math.PI / 3; b.add(spoke);
      }
    });
    // chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 1.75), iron); chassis.position.y = 1.95; chassis.castShadow = true; b.add(chassis);
    const trimT = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 1.87), brass); trimT.position.y = 2.6; b.add(trimT);
    const trimB = new THREE.Mesh(new THREE.BoxGeometry(2.62, 0.16, 1.87), brass); trimB.position.y = 1.3; b.add(trimB);
    // front plate + core
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.0, 0.16), ironL); plate.position.set(0, 1.95, 0.9); b.add(plate);
    this.bossCoreMat = glowMat(0xff5a3c, 2.6);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), this.bossCoreMat); core.position.set(0, 1.95, 1.02); b.add(core);
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.08, 8, 24), ironD); coreRing.position.set(0, 1.95, 1.0); b.add(coreRing);
    this.bossCoreHalo = this._halo(b, 0, 1.95, 1.15, 3.2, 0xff5a3c, 0.55);
    // glowing iron seams (so the boss reads against the dark arena)
    const seamMat = glowMat(0xff6a3a, 1.3);
    this._box(b, 2.3, 0.07, 0.06, 0, 2.25, 0.9, seamMat, { cast: false });
    this._box(b, 0.07, 1.0, 0.06, -0.95, 1.95, 0.9, seamMat, { cast: false });
    this._box(b, 0.07, 1.0, 0.06, 0.95, 1.95, 0.9, seamMat, { cast: false });
    const rimGlow = this._halo(b, 0, 2.1, 0, 5.2, 0xff7040, 0.22);
    this.bossRim = rimGlow;
    // rivets
    [[-0.7, 2.3], [0.7, 2.3], [-0.7, 1.6], [0.7, 1.6]].forEach(([x, y]) => {
      const r = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), brass); r.position.set(x, y, 0.99); b.add(r);
    });
    // head
    const head = new THREE.Group(); head.position.y = 3.05; b.add(head); this.bossHead = head;
    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 0.85), ironD); helm.castShadow = true; head.add(helm);
    const visorMat = glowMat(0xff8a3d, 2.4);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.13, 0.08), visorMat); visor.position.set(0, 0.02, 0.44); head.add(visor);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.36, 0.9), brass); crest.position.y = 0.44; head.add(crest);
    // chimney
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.75, 10), ironD); stack.position.set(-0.7, 3.0, -0.55); b.add(stack);
    this.bossSteamLocal = new THREE.Vector3(-0.7, 3.4, -0.55);
    // shoulders + arms (pivot at shoulder)
    const mkArmB = (sx) => {
      const p = new THREE.Group(); p.position.set(sx * 1.5, 2.5, 0);
      const sh = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), iron); sh.castShadow = true; p.add(sh);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), brass); sp.position.set(sx * 0.3, 0.25, 0.25); p.add(sp);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.9, 10), ironL); upper.position.set(sx * 0.45, -0.35, 0); upper.rotation.z = -sx * 0.45; upper.castShadow = true; p.add(upper);
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.95, 0.62), iron); fore.position.set(sx * 0.82, -1.05, 0); fore.castShadow = true; p.add(fore);
      // wheel hammer
      const wh = new THREE.Group(); wh.position.set(sx * 0.82, -1.8, 0); p.add(wh);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.2, 10, 20), ironD); ring.rotation.y = Math.PI / 2; ring.castShadow = true; wh.add(ring);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 10), brass); hub.rotation.z = Math.PI / 2; wh.add(hub);
      for (let i = 0; i < 3; i++) { const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.15, 0.12), ironL); sp2.rotation.x = i * Math.PI / 3; wh.add(sp2); }
      b.add(p); return p;
    };
    this.bossArmL = mkArmB(-1); this.bossArmR = mkArmB(1);
    // shield plate on back / tarp
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.1, 0.2), ironD); back.position.set(0, 1.95, -0.95); b.add(back);
    // chain
    for (let i = 0; i < 4; i++) {
      const lk = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.04, 6, 12), brass);
      lk.position.set(1.15 - i * 0.03, 1.1 - i * 0.22, 0.8 - i * 0.03); lk.rotation.y = i % 2 ? Math.PI / 2 : 0; b.add(lk);
    }
    this.boss = {
      group: b, flashMats, visorMat,
      state: 'dormant', introT: 0, deadT: 0, castT: 0, slamT: 0, hitT: 0,
    };
    // boss telegraph ground ring (arena boundary uses arenaRingMat)
  }

  // ── PARTICLES ───────────────────────────────────────────────────────
  _buildParticles() {
    // steam sprites pool
    this.steam = [];
    for (let i = 0; i < 34; i++) {
      const mat = new THREE.SpriteMaterial({ map: this.glowTex, color: 0xdfe9ff, transparent: true, opacity: 0, depthWrite: false, toneMapped: false });
      const s = new THREE.Sprite(mat); s.visible = false; this.root.add(s);
      this.steam.push({ sprite: s, life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 0.4, s1: 1.4, a: 0.5 });
    }
    this.steamTimer = 0; this.trainSteamTimer = 0; this.bossSteamTimer = 0;
    // embers (arena + mine)
    const emberGeo = new THREE.BufferGeometry();
    const EN = 90, ep = new Float32Array(EN * 3), ec = new Float32Array(EN * 3);
    this.emberData = [];
    for (let i = 0; i < EN; i++) {
      const nearMine = i > 50;
      const x0 = nearMine ? 2 + (Math.random() - 0.5) * 3 : 2 + (Math.random() - 0.5) * 12;
      const z0 = nearMine ? -25 + Math.random() * 1.6 : -19.2 + (Math.random() - 0.5) * 11;
      this.emberData.push({ x0, z0, ph: Math.random() * TAU, sp: 0.35 + Math.random() * 0.7, y0: Math.random() * 2.2, rad: 0.3 + Math.random() * 0.7 });
      ep[i * 3] = x0; ep[i * 3 + 1] = 0.5; ep[i * 3 + 2] = z0;
      const warm = Math.random() > 0.25;
      ec[i * 3] = 1; ec[i * 3 + 1] = warm ? 0.55 + Math.random() * 0.25 : 0.9; ec[i * 3 + 2] = warm ? 0.25 : 0.95;
    }
    emberGeo.setAttribute('position', new THREE.BufferAttribute(ep, 3));
    emberGeo.setAttribute('color', new THREE.BufferAttribute(ec, 3));
    this.emberGeo = emberGeo;
    const embers = new THREE.Points(emberGeo, new THREE.PointsMaterial({ size: 0.17, vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, map: this.glowTex }));
    this.root.add(embers);
    // fireflies / dust motes across diorama
    const ffGeo = new THREE.BufferGeometry();
    const FN = 46, fp = new Float32Array(FN * 3), fc = new Float32Array(FN * 3);
    this.ffData = [];
    for (let i = 0; i < FN; i++) {
      const x = -15 + Math.random() * 34, z = -25 + Math.random() * 30;
      this.ffData.push({ x, z, y: 0.8 + Math.random() * 3.2, ph: Math.random() * TAU, sp: 0.3 + Math.random() * 0.6, r: 0.4 + Math.random() * 1.2 });
      const teal = Math.random() > 0.6;
      fc[i * 3] = teal ? 0.46 : 1; fc[i * 3 + 1] = teal ? 0.87 : 0.82; fc[i * 3 + 2] = teal ? 0.73 : 0.55;
    }
    ffGeo.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    ffGeo.setAttribute('color', new THREE.BufferAttribute(fc, 3));
    this.ffGeo = ffGeo;
    const ff = new THREE.Points(ffGeo, new THREE.PointsMaterial({ size: 0.15, vertexColors: true, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, map: this.glowTex }));
    this.root.add(ff);
  }

  // ── MARKERS ─────────────────────────────────────────────────────────
  _buildMarkers() {
    // objective diamond (golden)
    const mk = new THREE.Group();
    const dm = glowMat(0xffd18b, 2.6, { roughness: 0.3 });
    const dia = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), dm); dia.scale.y = 1.5; mk.add(dia);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xffd18b, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    halo.scale.set(2.4, 2.4, 1); mk.add(halo);
    mk.visible = false; this.root.add(mk);
    this.marker = mk; this.markerDia = dia; this.markerHalo = halo;
    // click-to-move ring
    const mr = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.05, 8, 24), basic(0x8ff6ff, { transparent: true, opacity: 0.85 }));
    mr.rotation.x = Math.PI / 2; mr.position.y = 0.08; mr.visible = false; this.root.add(mr);
    this.moveRing = mr;
    // co-op ring marker at foothold
    const cm = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.06, 8, 30), glowMat(0x75ddba, 2.0));
    cm.rotation.x = Math.PI / 2; cm.position.set(LAYOUT.gap.x, 0.42, LAYOUT.gap.z); cm.visible = false; this.root.add(cm);
    this.coopMarker = cm;
  }

  // ── POINTER (camera drag + ground click) ────────────────────────────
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
      // start orbiting from current camera params
      this.free.phi = this.cam.phi; this.free.theta = this.cam.theta; this.free.H = this.cam.H;
    }
    this.mode = mode;
  }
  setShot(shot) { this.shot = shot; }
  setStationLit(n) { this.stationLitTarget = n; }
  setFreeView(phi, theta, H) { this.free.phi = phi; this.free.theta = theta; this.free.H = H; }

  // ── resize ──────────────────────────────────────────────────────────
  resize(w, h) {
    this.w = Math.max(1, w); this.h = Math.max(1, h);
    this.aspect = this.w / this.h;
    this.renderer.setSize(this.w, this.h, false);
    this.renderer.domElement.style.width = this.w + 'px';
    this.renderer.domElement.style.height = this.h + 'px';
  }

  // ── projection & raycast ────────────────────────────────────────────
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
    const hatchMat = new THREE.MeshBasicMaterial({ map: this.hatchTex, color: 0xff6a4a, transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(r, 48), hatchMat); disc.rotation.x = -Math.PI / 2; group.add(disc);
    const clockMat = new THREE.MeshBasicMaterial({ color: 0xd75038, transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const clock = new THREE.Mesh(new THREE.CircleGeometry(r * 0.92, 40), clockMat); clock.rotation.x = -Math.PI / 2; clock.position.y = 0.01; group.add(clock);
    const edgeMat = new THREE.MeshBasicMaterial({ color: 0xff8a6a, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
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
  }
  spawnSlash(x, z, ry, scale = 1, color = 0xffd18b) {
    const geo = new THREE.TorusGeometry(1.35 * scale, 0.09, 6, 28, Math.PI * 1.15);
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const m = new THREE.Mesh(geo, mat); m.rotation.x = Math.PI / 2; m.rotation.z = ry; m.position.set(x, 0.75, z);
    this.root.add(m); this.fx.push({ type: 'slash', mesh: m, mat, t: 0, max: 0.28, scale });
  }
  spawnRingBurst(x, z, r, color = 0xffd18b, dur = 0.5) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.86, r, 48), mat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.24, z);
    this.root.add(m); this.fx.push({ type: 'ring', mesh: m, mat, t: 0, max: dur, r });
  }
  spawnFlash(x, y, z, color = 0xffffff, size = 2.4, dur = 0.25) {
    const mat = new THREE.SpriteMaterial({ map: this.glowTex, color, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const s = new THREE.Sprite(mat); s.position.set(x, y, z); s.scale.set(size, size, 1);
    this.root.add(s); this.fx.push({ type: 'sprite', mesh: s, mat, t: 0, max: dur, size });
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
    p.sprite.material.color.setHex(opts.color ?? 0xdfe9ff);
    p.sprite.visible = true;
  }

  // ── update ──────────────────────────────────────────────────────────
  update(dt, t, snap) {
    this.time = t;
    dt = Math.min(dt, 0.08);
    // station lighting lerp
    this.stationLit += (this.stationLitTarget - this.stationLit) * Math.min(1, dt * 3.2);
    const lit = this.stationLit;
    const litK = clamp(lit / 3, 0, 1);
    this.stationMats.win.forEach(o => { o.mat.emissiveIntensity = lerp(0.15, o.base, litK); });
    this.stationMats.neon.forEach(o => { o.mat.opacity = lerp(0.28, o.base, clamp(lit / 2.6, 0, 1)); });
    this.stationMats.lamp.forEach(o => { o.mat.emissiveIntensity = lerp(0.18, o.base, litK); });
    if (this.stationMats.trainWin) this.stationMats.trainWin.mat.emissiveIntensity = lerp(0.16, this.stationMats.trainWin.base, litK);
    if (this.stationMats.headMat) this.stationMats.headMat.mat.emissiveIntensity = lerp(0.25, this.stationMats.headMat.base, clamp(lit / 2.4, 0, 1));
    if (this.stationMats.headHalo) this.stationMats.headHalo.material.opacity = lerp(0.05, 0.6, clamp(lit / 2.4, 0, 1));
    if (this.stationMats.doorGlow) this.stationMats.doorGlow.opacity = lit > 2.5 ? (0.55 + 0.35 * Math.sin(t * 3)) : 0;
    if (this.stationMats.neonHalo) this.stationMats.neonHalo.material.opacity = lerp(0.12, 0.5, clamp(lit / 2.5, 0, 1));
    this.lights.pStation.intensity = lerp(3, 16, litK);

    // flickers (lights & emissive mats)
    for (const f of this.flickers) {
      const v = 1 + f.amp * (Math.sin(t * f.speed + f.phase) * 0.6 + Math.sin(t * f.speed * 2.3 + f.phase * 1.7) * 0.4);
      if (f.light) f.light.intensity = f.base * v;
      if (f.mat) f.mat.emissiveIntensity = f.base * v;
    }
    // braziers flame dance
    this.flames.forEach((f, i) => {
      f.mesh.scale.y = 0.85 + 0.3 * Math.sin(t * 9 + f.ph);
      f.mesh.scale.x = 0.9 + 0.15 * Math.sin(t * 7 + f.ph * 2);
    });
    // tree & coin
    if (this.coin) { this.coin.rotation.z = t * 0.8; this.coin.position.y = (this.coinBaseY || 4.35) + Math.sin(t * 1.6) * 0.18; }
    this.treeHalo.material.opacity = 0.24 + 0.06 * Math.sin(t * 1.4);

    // ── player ──
    const P = snap.player;
    const H = this.hero;
    H.root.position.x = P.x; H.root.position.z = P.z;
    // smooth rotation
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
    if (P.dodgeT > 0) { H.root.rotation.z = Math.sin((P.dodgeT) * 12) * 0.35; } else H.root.rotation.z = 0;
    // hurt flash
    const hurt = P.hurtT > 0 ? P.hurtT : 0;
    for (const m of H.flashMats) { m.emissive.setHex(hurt > 0 ? 0xff3b30 : 0x000000); m.emissiveIntensity = hurt > 0 ? Math.min(1.4, hurt * 5) : 0; if (hurt <= 0) m.emissive.setHex(0x000000); }
    if (hurt <= 0) for (const m of H.flashMats) m.emissiveIntensity = 0;
    // hero ground ring
    this.heroRing.position.set(P.x, 0.07, P.z);
    this.heroRing.material.opacity = P.dodgeT > 0 ? 0.95 : 0.55 + 0.15 * Math.sin(t * 4);
    this.heroRing.material.color.setHex(snap.combat ? 0xffb347 : 0x8ff6ff);
    // afterimages
    for (const a of this.afterimages) {
      if (a.life > 0) { a.life -= dt; a.mesh.material.opacity = Math.max(0, a.life / 0.32) * 0.7; if (a.life <= 0) a.mesh.visible = false; }
    }

    // companion 보리 (follow)
    if (snap.companion) {
      const C = this.bori, Q = snap.companion;
      const dx = Q.x - C.root.position.x, dz = Q.z - C.root.position.z;
      C.root.position.x = Q.x; C.root.position.z = Q.z;
      const sp = Math.hypot(Q.x - (this._boriPX ?? Q.x), Q.z - (this._boriPZ ?? Q.z)) / Math.max(dt, 0.001);
      this._boriPX = Q.x; this._boriPZ = Q.z;
      if (sp > 0.6) { C.root.rotation.y = Math.atan2(dx, dz); this._boriPhase = (this._boriPhase || 0) + dt * 12; }
      const b2 = Math.abs(Math.sin(this._boriPhase || 0)) * 0.08;
      C.root.position.y = b2 + Math.sin(t * 2.6 + 1) * 0.02;
      const sw = sp > 0.6 ? Math.sin(this._boriPhase || 0) * 0.65 : 0;
      C.legL.rotation.x = sw; C.legR.rotation.x = -sw;
      C.armL.rotation.x = -sw * 0.7; C.armR.rotation.x = sw * 0.7;
      C.head.rotation.z = Math.sin(t * 1.8) * 0.05;
      C.antL.rotation.x = -0.22 + Math.sin(t * 3.4) * 0.1; C.antR.rotation.x = -0.22 + Math.sin(t * 3.4 + 2) * 0.1;
    }

    // NPC 단추 idle
    {
      const D = this.danchu;
      D.root.position.y = Math.sin(t * 2.1) * 0.03;
      D.head.rotation.y = Math.sin(t * 0.9) * 0.18;
      D.head.rotation.z = Math.sin(t * 1.6) * 0.04;
      D.antL.rotation.x = -0.22 + Math.sin(t * 2.8) * 0.1; D.antR.rotation.x = -0.22 + Math.sin(t * 2.8 + 1.6) * 0.1;
      D.armR.rotation.x = -0.5 + Math.sin(t * 2.4) * 0.08;
      if (snap.player && Math.hypot(snap.player.x - LAYOUT.npc.x, snap.player.z - LAYOUT.npc.z) < 4.2) {
        const ang = Math.atan2(snap.player.x - LAYOUT.npc.x, snap.player.z - LAYOUT.npc.z);
        let d = ang - D.root.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
        D.root.rotation.y += d * Math.min(1, dt * 4);
      }
    }

    // 솔잎 (foothold user)
    if (snap.solip) {
      const S = this.solip, sl = snap.solip;
      S.root.visible = !!sl.visible;
      this.solipHalo.visible = !!sl.visible && sl.waveT > 0;
      if (sl.visible) {
        S.root.position.x = sl.x; S.root.position.z = sl.z;
        const ang = sl.facing ?? 0;
        let d = ang - S.root.rotation.y; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU;
        S.root.rotation.y += d * Math.min(1, dt * 10);
        if (!this._solipPhase) this._solipPhase = 0;
        if (sl.walking) this._solipPhase += dt * 11;
        const sw = sl.walking ? Math.sin(this._solipPhase) * 0.7 : 0;
        S.root.position.y = (sl.walking ? Math.abs(Math.sin(this._solipPhase)) * 0.08 : Math.sin(t * 2.2) * 0.025);
        S.legL.rotation.x = sw; S.legR.rotation.x = -sw;
        S.armL.rotation.x = -sw * 0.6;
        S.armR.rotation.x = sl.waveT > 0 ? -2.3 + Math.sin(t * 12) * 0.45 : sw * 0.6;
        S.armR.rotation.z = 0.26 + (sl.waveT > 0 ? 0.5 : 0);
        S.head.rotation.z = sl.waveT > 0 ? Math.sin(t * 3) * 0.08 : Math.sin(t * 1.8) * 0.04;
        S.antL.rotation.x = -0.22 + Math.sin(t * 3.2) * 0.1; S.antR.rotation.x = -0.22 + Math.sin(t * 3.2 + 1.7) * 0.1;
        this.solipHalo.position.set(sl.x, 1.5, sl.z);
      }
    }

    // villagers wander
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

    // ── boss ──
    const B = snap.boss;
    if (B) this._updateBoss(dt, t, B);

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
          this.spawnRingBurst(tg.x, tg.z, tg.r * 1.15, 0xff6a4a, 0.45);
          this.spawnFlash(tg.x, 0.9, tg.z, 0xff7a4a, tg.r * 2.2, 0.35);
        }
      } else { tg.afterT += dt; }
    }

    // ── markers ──
    const M = snap.marker;
    if (M && M.on) {
      this.marker.visible = true;
      this.marker.position.set(M.x, (M.y ?? 2.2) + Math.sin(t * 2.8) * 0.16, M.z);
      this.markerDia.rotation.y = t * 1.8;
      const sc = 1 + 0.12 * Math.sin(t * 4.2);
      this.markerDia.scale.set(sc, 1.5 * sc, sc);
    } else this.marker.visible = false;
    if (snap.moveTarget) {
      this.moveRing.visible = true; this.moveRing.position.set(snap.moveTarget.x, 0.08, snap.moveTarget.z);
      const s = 1 + 0.18 * Math.sin(t * 7);
      this.moveRing.scale.set(s, s, 1);
    } else this.moveRing.visible = false;

    // ── foothold / ghost / coop ──
    this.ghost.visible = !snap.foothold;
    if (!snap.foothold) {
      this.ghost.children.forEach((c, i) => { c.material.opacity = 0.45 + 0.35 * Math.sin(t * 4 + i); });
      this.gapGlow.material.opacity = 0.22 + 0.1 * Math.sin(t * 3);
    } else {
      this.gapGlow.visible = false;
    }
    this.plank.visible = !!snap.foothold;
    if (snap.foothold) {
      const ft = snap.footholdT || 0;
      const k = easeOutCubic(clamp(ft / 0.55, 0, 1));
      this.plank.scale.set(1, k, 1);
      this.plank.position.y = (1 - k) * 0.4;
      this.plankCoopMat.emissiveIntensity = 1.7 + 0.5 * Math.sin(t * 4);
      this.plankHalo.material.opacity = 0.22 + 0.1 * Math.sin(t * 3);
    }
    this.coopMarker.visible = !!snap.foothold && snap.step !== 'done';
    if (this.coopMarker.visible) {
      const s = 1 + 0.16 * Math.sin(t * 3.4);
      this.coopMarker.scale.set(s, s, 1); this.coopMarker.position.y = 0.42 + 0.05 * Math.sin(t * 3.4);
    }

    // ── crate ──
    const op = snap.crateOpen;
    const lidTarget = op ? -1.9 : 0;
    this.crateLid.rotation.x += (lidTarget - this.crateLid.rotation.x) * Math.min(1, dt * 6);
    this.crateInner.visible = !!op;
    this.crateHalo.material.opacity = op ? 0.18 : 0.35 + 0.18 * Math.sin(t * 3.2);
    this.cratePool.material.opacity = op ? 0.1 : 0.24 + 0.1 * Math.sin(t * 3.2);
    this.crateRing.visible = !op;
    if (!op) { const s = 1 + 0.12 * Math.sin(t * 2.8); this.crateRing.scale.set(s, s, 1); this.crateRing.position.y = 0.05 + Math.max(0, Math.sin(t * 2.8)) * 0.2; }

    // ── train ──
    if (this.train) {
      const dep = snap.trainDepart || 0;
      this.train.position.x = -easeInOut(clamp(dep, 0, 1)) * 9.5;
      this.train.position.y = Math.sin(t * 2.2) * 0.012 + (dep > 0 && dep < 1 ? Math.sin(t * 26) * 0.03 : 0);
      // train steam
      if (lit > 1.4 || dep > 0) {
        this.trainSteamTimer -= dt;
        if (this.trainSteamTimer <= 0) {
          this.trainSteamTimer = dep > 0 && dep < 1 ? 0.07 : 0.34;
          const tp = this.trainSteamLocal;
          this.spawnSteam(tp.x + this.train.position.x, tp.y + 0.1, tp.z, { color: 0xdfe9ff, a: 0.4, s0: 0.4, s1: 1.7, vy: 0.9 });
        }
      }
      // station light glows
      if (this.stationMats.headHalo) this.stationMats.headHalo.position.y = 1.9;
    }
    // sparks at broken gap
    if (this.sparks.visible) {
      const arr = this.sparks.geometry.attributes.position.array;
      for (let i = 0; i < this.sparkBase.length; i++) {
        const b = this.sparkBase[i], k = (Math.sin(t * b.sp * 3 + b.ph) * 0.5 + 0.5);
        arr[i * 3] = b.x + Math.sin(t * 9 + b.ph) * 0.18;
        arr[i * 3 + 1] = 0.22 + k * 1.1;
        arr[i * 3 + 2] = b.z + Math.cos(t * 7 + b.ph) * 0.16;
      }
      this.sparks.geometry.attributes.position.needsUpdate = true;
      this.sparks.material.opacity = snap.foothold ? 0 : 0.85;
    }

    // ── steam from sauna chimney ──
    this.steamTimer -= dt;
    if (this.steamTimer <= 0) {
      this.steamTimer = 0.2;
      this.spawnSteam(this.steamPoint.x, this.steamPoint.y, this.steamPoint.z, { color: 0xe8eeff, a: 0.46, s0: 0.55, s1: 2.2, life: 2.0, vy: 0.75 });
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
    // ── embers & fireflies ──
    {
      const ep = this.emberGeo.attributes.position.array;
      for (let i = 0; i < this.emberData.length; i++) {
        const e = this.emberData[i];
        const k = (t * e.sp + e.ph) % 3.2;
        ep[i * 3] = e.x0 + Math.sin(t * 1.2 + e.ph) * e.rad;
        ep[i * 3 + 1] = 0.3 + k * 1.1;
        ep[i * 3 + 2] = e.z0 + Math.cos(t * 0.9 + e.ph) * e.rad;
      }
      this.emberGeo.attributes.position.needsUpdate = true;
      const fp = this.ffGeo.attributes.position.array;
      for (let i = 0; i < this.ffData.length; i++) {
        const f = this.ffData[i];
        fp[i * 3] = f.x + Math.sin(t * f.sp + f.ph) * f.r;
        fp[i * 3 + 1] = f.y + Math.sin(t * f.sp * 1.7 + f.ph * 2) * 0.5;
        fp[i * 3 + 2] = f.z + Math.cos(t * f.sp * 0.8 + f.ph) * f.r;
      }
      this.ffGeo.attributes.position.needsUpdate = true;
    }
    // ── fx ──
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]; f.t += dt;
      const k = clamp(f.t / f.max, 0, 1);
      if (f.type === 'slash') { f.mesh.scale.setScalar(0.7 + k * 0.6); f.mesh.rotation.z += dt * 9; f.mat.opacity = (1 - k) * 0.95; }
      else if (f.type === 'ring') { f.mesh.scale.setScalar(0.85 + k * 0.5); f.mat.opacity = (1 - k); }
      else { f.mesh.scale.setScalar(f.size * (0.7 + k * 0.7)); f.mat.opacity = (1 - k) * 0.95; }
      if (f.t >= f.max) { this.root.remove(f.mesh); if (f.mesh.geometry && f.type !== 'sprite') f.mesh.geometry.dispose(); f.mat.dispose(); this.fx.splice(i, 1); }
    }

    // ── camera ──
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 2.4);
    this._updateCamera(dt, snap);
    this.renderer.render(this.scene, this.camera);
  }

  _updateBoss(dt, t, B) {
    const b = this.boss.group, info = this.boss;
    const cur = B.state;
    // swap props
    this.cartProp.visible = cur === 'dormant';
    const deadDone = cur === 'dead' && B.deadT > 1.9;
    b.visible = cur !== 'dormant' && !deadDone;
    if (cur === 'dormant') return;
    const enrage = cur === 'fight';
    // intro emerge
    let introK = 1;
    if (cur === 'intro') { introK = easeOutCubic(clamp(B.introT / 1.3, 0, 1)); }
    let deadK = 0;
    if (cur === 'dead') deadK = clamp(B.deadT / 1.6, 0, 1);
    const sc = cur === 'intro' ? lerp(0.35, 1, introK) : 1;
    b.scale.setScalar(sc);
    b.position.y = 0.2 + Math.sin(t * 1.7) * 0.09 + (cur === 'intro' ? (1 - introK) * 1.4 : 0) - deadK * 1.3;
    b.rotation.z = deadK * 0.35;
    b.rotation.x = deadK * 0.25;
    if (cur === 'dead') {
      b.traverse(o => { if (o.material && o.material.transparent === false) { /* keep */ } });
    }
    // head & core pulse
    this.bossHead.rotation.y = Math.sin(t * 1.3) * 0.16;
    const pulse = 1 + 0.25 * Math.sin(t * (enrage ? 7 : 2.4));
    this.bossCoreMat.emissiveIntensity = (cur === 'dead' ? Math.max(0, 2.6 * (1 - deadK)) : 2.2 * pulse);
    this.bossCoreHalo.material.opacity = cur === 'dead' ? Math.max(0, 0.5 * (1 - deadK)) : 0.45 * pulse;
    info.visorMat.emissiveIntensity = cur === 'dead' ? Math.max(0, 2.4 * (1 - deadK)) : 2.0 + 0.6 * Math.sin(t * 5);
    // arms: idle sway; cast windup; slam
    let armBase = -0.18 + Math.sin(t * 1.6) * 0.08;
    let raise = 0, slam = 0;
    if (B.castT > 0) { const k = 1 - clamp(B.castT / B.castDur, 0, 1); raise = Math.sin(Math.min(1, k * 1.25) * Math.PI) * 1.15; }
    if (B.slamT > 0) { slam = easeOutCubic(clamp(1 - B.slamT / 0.35, 0, 1)) * (1 - clamp(B.slamT / 0.35, 0, 1) * 0.2); }
    const armRot = armBase - raise + slam * 1.3;
    this.bossArmL.rotation.x = armRot;
    this.bossArmR.rotation.x = armRot;
    this.bossArmL.rotation.z = -0.12 - raise * 0.25; this.bossArmR.rotation.z = 0.12 + raise * 0.25;
    // boss steam when enraged
    if (enrage) {
      this.bossSteamTimer -= dt;
      if (this.bossSteamTimer <= 0) {
        this.bossSteamTimer = 0.3;
        this.spawnSteam(LAYOUT.bossHome.x + this.bossSteamLocal.x, 3.6, LAYOUT.bossHome.z + this.bossSteamLocal.z, { color: 0xffb090, a: 0.35, s0: 0.35, s1: 1.5, vy: 1.0 });
      }
    }
    // hit flash
    const hit = B.hitT > 0 ? B.hitT : 0;
    for (const m of info.flashMats) {
      if (hit > 0) { m.emissive.setHex(0xffd0b0); m.emissiveIntensity = Math.min(1.6, hit * 7); }
      else { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; }
    }
    // arena boundary ring
    const ring = this.arenaRingMat;
    if (enrage) { ring.emissiveIntensity = 0.95 + 0.5 * Math.sin(t * 5); ring.opacity = 0.55; }
    else { ring.emissiveIntensity = 0.25; ring.opacity = 0.32; }
    if (cur === 'dead' && !info.deadFx && deadK > 0.05) {
      info.deadFx = true;
      this.spawnRingBurst(LAYOUT.bossHome.x, LAYOUT.bossHome.z, 5.4, 0xffc16a, 0.9);
      this.spawnFlash(LAYOUT.bossHome.x, 1.8, LAYOUT.bossHome.z, 0xffd18b, 8, 0.7);
    }
    if (cur !== 'dead') info.deadFx = false;
  }

  _updateCamera(dt, snap) {
    const mobile = this.mobile;
    const shots = {
      explore: { phi: 45, theta: 38, H: mobile ? 19 : 16, anchorY: 0.56, mode: 'player' },
      boss:    { phi: 45, theta: 49, H: mobile ? 22 : 19, anchorY: 0.59, mode: 'boss' },
      talk:    { phi: 30, theta: 26, H: mobile ? 10 : 9, anchorY: 0.46, mode: 'npc' },
      ride:    { phi: 45, theta: 34, H: mobile ? 15 : 13, anchorY: 0.58, mode: 'ride' },
    };
    let goal;
    if (this.mode === 'free' || this.mode === 'photo') {
      goal = { phi: this.free.phi, theta: this.free.theta, H: this.free.H, anchorY: 0.56, mode: 'player' };
    } else {
      goal = shots[this.shot] || shots.explore;
    }
    const k = 1 - Math.exp(-dt / 0.085); // ~350ms smooth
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
    // look-ahead 0.7m in movement direction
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
    } else if (goal.mode === 'ride' && snap.ridePos) {
      const mid = new THREE.Vector3((P.x + snap.ridePos.x) / 2, 1.3, (P.z + snap.ridePos.z) / 2);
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

  // render then return PNG data URL (photo mode save)
  snapshotDataURL() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }
}
