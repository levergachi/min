/* 🌋 혼돈의 땅 — 지옥 들판 북쪽 끝 길로 이어진 최강 사냥터 (v82)
   300단계(★★★ 신화)부터 · 몬스터가 내 레벨에 맞춰 혼돈보다 훨씬 세요 · XP·코인 대박 · EX 이상 장비 · 동료 장비 드랍
   ⚔ 혼돈 등급 0~∞ (마룡을 잡으면 다음 등급이 열려요 · 등급마다 체력 ×2.2 · XP·코인 ×1.6 · 3등급마다 장비 등급 +1) · 정예 특성 5종
   🐲 혼돈의 마룡(5분마다) · 🔥 혼돈석 → 😈 암흑 상인 · 🕯 혼돈의 제단(하루 한 번) */
(window.WB_REALMS = window.WB_REALMS || {}).chaos = function (api) {
  const { THREE, group, GEO, mesh, M, sign, addInter, setInter, toast, tapeNote, gauge, LS, G, saveG, dropItem, addCoin, floatW, spark, leave } = api;
  const R = 56, ISL = 14, MOAT = 18.5, hyp = Math.hypot, rnd = Math.random, ENT = { x: 0, z: -49 }, NEST = { x: 0, z: 37 };
  const add = o => { group.add(o); return o; }; const DECO = [];
  const BASIC = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c, fog: false }, o || {}));
  const fmtN = n => n >= 1e28 ? (window.__fCP ? window.__fCP(n) : n.toExponential(1)) : n >= 1e24 ? (n / 1e24).toFixed(1) + '자' : n >= 1e20 ? (n / 1e20).toFixed(1) + '해' : n >= 1e16 ? (n / 1e16).toFixed(1) + '경' : n >= 1e12 ? (n / 1e12).toFixed(1) + '조' : n >= 1e8 ? (n / 1e8).toFixed(1) + '억' : n >= 1e4 ? (n / 1e4).toFixed(1) + '만' : Math.round(n).toLocaleString();
  const active = () => !api.active || api.active();
  const F = (() => { const f = G.cha && typeof G.cha === 'object' ? G.cha : (G.cha = {}); if (!(f.mana >= 0)) f.mana = 0; if (!f.pot || typeof f.pot !== 'object') f.pot = {}; return f; })();
  const lvI = () => { const p = G.pts || 0; let i = 0; try { i = api.lv ? api.lv() : 0; } catch (e) {} return i; };
  if (!(F.df >= 0)) F.df = 0; if (!(F.dfm >= 0)) F.dfm = 0;
  const DM = () => ({ hp: Math.pow(2.2, F.df), dmg: Math.min(4, 1 + F.df * .12), xp: Math.pow(1.6, F.df), cn: Math.pow(1.6, F.df), g: Math.floor(F.df / 3) });
  const AX = [['🔥화염', 'fire', 1.3, 1.35, 1, 1.3], ['🛡철벽', 'tank', 2.2, 1, .85, 1.4], ['⚡신속', 'fast', 1.1, 1.1, 1.7, 1.25], ['💀흡혈', 'leech', 1.5, 1.2, 1, 1.35], ['👑거대', 'giant', 2, 1.5, .8, 1.8]];

  // ── 땅: 풀밭 · 꽃 · 길 · 해자 · 혼돈 다리 · 성
  add(mesh(GEO.cyl, M(0x2a1418, { roughness: 1 }), [R + 2, .6, R + 2], [0, -.31, 0]));
  { const edge = new THREE.Mesh(new THREE.RingGeometry(R - .5, R + .4, 128), BASIC(0xff3a1a, { transparent: true, opacity: .8, side: THREE.DoubleSide })); edge.rotation.x = -Math.PI / 2; edge.position.y = .04; add(edge); }
  { const isl = new THREE.Mesh(new THREE.CircleGeometry(ISL + .4, 64), M(0x3a2a2a, { roughness: .9 })); isl.rotation.x = -Math.PI / 2; isl.position.y = .03; add(isl);
    const w = new THREE.Mesh(new THREE.RingGeometry(ISL + .4, MOAT, 96), M(0xff5a1a, { emissive: 0xaa2a00, roughness: .2, transparent: true, opacity: .9, side: THREE.DoubleSide })); w.rotation.x = -Math.PI / 2; w.position.y = .02; add(w); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(4, R - MOAT), M(0x4a3030, { roughness: 1 })); p.rotation.x = -Math.PI / 2; p.position.set(0, .035, -(MOAT + (R - MOAT) / 2)); add(p); }
  // 🌈 혼돈 다리 (남쪽)
  [0x1a1a1a, 0x3a1a1a, 0xff3a1a, 0xff7a1a, 0xff3a1a, 0x3a1a1a, 0x1a1a1a].forEach((c, i) => add(mesh(GEO.box, BASIC(c), [.62, .12, MOAT - ISL + 2.2], [-1.86 + i * .62, .22, -(ISL + MOAT) / 2])));
  // 🏰 성
  { const W = M(0x3a3040, { roughness: .7 }), roofA = M(0xaa1a2a, { roughness: .5 }), roofB = M(0x5a1a8a, { roughness: .5 });
    add(mesh(GEO.box, W, [12, 6, 8], [0, 3, 5])); add(mesh(GEO.box, W, [6, 9, 5], [0, 4.5, 6]));
    add(mesh(GEO.cone, roofA, [4.2, 4, 4.2], [0, 11, 6]));
    [[-6, 1], [6, 1], [-6, 9], [6, 9]].forEach(([x, z], i) => { add(mesh(GEO.cyl, W, [1.6, 8, 1.6], [x, 4, z])); add(mesh(GEO.cone, i % 2 ? roofB : roofA, [2.1, 3.2, 2.1], [x, 9.6, z])); });
    add(mesh(GEO.box, M(0x4a2a5a, { roughness: .8 }), [3, 3.6, .2], [0, 1.8, .95]));
    add(mesh(GEO.box, BASIC(0xffd23a), [.1, 2.2, .1], [0, 14, 6])); add(mesh(GEO.box, BASIC(0xff4d8a), [1.2, .7, .05], [.6, 14.6, 6]));
    for (let i = 0; i < 6; i++) add(mesh(GEO.box, BASIC(0xfff3a0), [.8, 1, .05], [-4 + i * 1.6, 4.4, .93])); }
  add(sign('🌋 혼돈의 땅 — 가운데 🏯 제단 성은 안전지대 (회복)', 12, 1.1, '#ffe0d0', '#aa1a1a')).position.set(0, 5.6, -ISL + 1);
  // 😈 암흑 상인 오두막 · 🕯 혼돈의 제단
  const WIZ = { x: -7.5, z: -5 }, ORB = { x: 7.5, z: -5 };
  add(mesh(GEO.cyl, M(0x8a5a3a), [1.8, 2.2, 1.8], [WIZ.x, 1.1, WIZ.z])); add(mesh(GEO.cone, M(0x5a3aa8, { emissive: 0x1a0a4a }), [2.6, 3, 2.6], [WIZ.x, 3.7, WIZ.z])); add(mesh(GEO.sph, BASIC(0xffe14a), [.25, .25, .25], [WIZ.x, 5.3, WIZ.z]));
  DECO.push([WIZ.x, WIZ.z, 2]);
  add(mesh(GEO.cyl, M(0x8a8aa8), [.6, 1.2, .6], [ORB.x, .6, ORB.z])); const orb = add(mesh(GEO.sph, M(0xb48aff, { emissive: 0x7a3aff, emissiveIntensity: 1, transparent: true, opacity: .85 }), [.8, .8, .8], [ORB.x, 1.9, ORB.z])); DECO.push([ORB.x, ORB.z, .9]);
  addInter('rz_wiz', { name: '😈 암흑 상인 (E)', X: WIZ.x + 1.6, Z: WIZ.z - 1.6, h: 3, btn: '🧙<br>상점', fn: () => openWiz() });
  addInter('rz_orb', { name: '🕯 혼돈의 제단 (E)', X: ORB.x, Z: ORB.z - 1.4, h: 2.6, btn: '🔮<br>수정구', fn: () => useOrb() });
  // 🍄 거대 버섯 숲 (서쪽) · 꽃 · 떠 있는 섬 · 반짝이
  { const S = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(75075);
    const stem = new THREE.InstancedMesh(GEO.cyl, M(0x2a2030, { roughness: .8 }), 22), cap = new THREE.InstancedMesh(GEO.sph, M(0x6a2aaa, { roughness: .6, emissive: 0x4a0a1a }), 22), o = new THREE.Object3D();
    for (let i = 0; i < 22; i++) { let x, z; do { const a = Math.PI * (.6 + S() * .8), r = 24 + S() * (R - 28); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (hyp(x - ENT.x, z - ENT.z) < 10); const k = 1 + S() * 1.6;
      o.position.set(x, 1.6 * k, z); o.rotation.set(0, 0, 0); o.scale.set(.5 * k, 3.2 * k, .5 * k); o.updateMatrix(); stem.setMatrixAt(i, o.matrix);
      o.position.set(x, 3.3 * k, z); o.scale.set(1.9 * k, 1.1 * k, 1.9 * k); o.updateMatrix(); cap.setMatrixAt(i, o.matrix); DECO.push([x, z, .6 * k + .3]); }
    add(stem); add(cap);
    const fl = new THREE.InstancedMesh(GEO.sph, BASIC(0xffffff), 160), col = new THREE.Color(); for (let i = 0; i < 160; i++) { const a = S() * 6.283, r = MOAT + 1 + S() * (R - MOAT - 2); o.position.set(Math.cos(a) * r, .12, Math.sin(a) * r); o.scale.setScalar(.14 + S() * .1); o.updateMatrix(); fl.setMatrixAt(i, o.matrix); fl.setColorAt(i, col.setHSL(S(), .8, .7)); } add(fl); }
  const FLOATS = []; [[-30, 14, 20], [26, 16, 30], [-18, 18, -30], [34, 13, -18], [6, 20, 44]].forEach(([x, y, z], i) => { const g = new THREE.Group(); g.add(mesh(GEO.cone, M(0x8a6a4a), [3, 3, 3], [0, -1.5, 0], [Math.PI, 0, 0]), mesh(GEO.cyl, M(0x6fcf8a), [3, .5, 3], [0, .2, 0]), mesh(GEO.cone, M(0x3aa85a), [1, 2.4, 1], [0, 1.6, 0])); g.traverse(o => { o.userData.noBake = 1; }); g.position.set(x, y, z); add(g); FLOATS.push([g, y, i]); });
  const SPK = (() => { const n = 260, pos = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = rnd() * R; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = rnd() * 12; pos[i * 3 + 2] = Math.sin(a) * r; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff0a0, size: .22, transparent: true, opacity: .85, fog: false })); add(p); return p; })();
  // 🐲 마룡 둥지 (북쪽)
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; add(mesh(GEO.sph, M(0x6a5a4a, { roughness: 1 }), [1.1, .8, 1.1], [NEST.x + Math.cos(a) * 7, .4, NEST.z + Math.sin(a) * 7])); }
  add(sign('🐲 마룡 둥지', 5, .8, '#ffe8d0', '#d84a1a')).position.set(NEST.x, 4, NEST.z - 8);
  // 움직이지 않는 장식은 한 덩어리로 (그리기 횟수 ↓)
  try { api.bake && api.bake(group); } catch (e) { console.warn('bake', e); }

  // ── 🔥 혼돈 수정 (동쪽 들판 · E로 캐기 · 1분 뒤 다시 자라요)
  const CRY = [];
  { const S = (s => () => (s = (s * 48271) % 2147483647) / 2147483647)(1975); for (let i = 0; i < 12; i++) { let x, z; do { const a = -Math.PI * .45 + S() * Math.PI * .9, r = 24 + S() * (R - 28); x = Math.cos(a) * r; z = Math.sin(a) * r; } while (hyp(x - NEST.x, z - NEST.z) < 10);
    const g = new THREE.Group(), m = M(0xff6a3a, { emissive: 0xaa2200, emissiveIntensity: .9, roughness: .2, transparent: true, opacity: .9 }); [[0, 0, 1.4], [.5, .3, 1], [-.45, -.2, .9]].forEach(([dx, dz, h]) => g.add(mesh(GEO.cone, m, [.45, h * 1.8, .45], [dx, h * .9, dz]))); g.position.set(x, 0, z); add(g);
    const c = { x, z, g, m, t: 0, k: 'rz_c' + i }; CRY.push(c); DECO.push([x, z, .9]);
    addInter(c.k, { name: '🔥 혼돈 수정 캐기 (E)', X: x, Z: z - 1.3, h: 2.4, btn: '🔥<br>캐기', fn: () => mine(c) }); } }
  function mine(c) { if (c.t > 0) { toast(`🔥 아직 자라는 중 (${Math.ceil(c.t)}초)`); return; } const n = 1 + (rnd() < .5 ? 1 : 0) + (rnd() < .15 ? 2 : 0); F.mana += n; saveG(); c.t = 60; c.g.scale.setScalar(.35); c.m.opacity = .35; setInter(c.k, c.x, c.z - 1.3, true);
    spark(c.x, 1.4, c.z, 40, 0x8ae0ff, 4, 3, .9, 2); floatW(c.x, 2.6, c.z, `🔥 +${n}`, 'dc'); api.snd('pop'); }

  // ── 몬스터 (내 레벨에 맞춰요 · 일반 / ★강함 / ★★정예)
  const SP = [['😈 혼돈 임프', 'fairy', 0xff3a3a], ['🍄 독버섯 악령', 'shroom', 0x8a2aff], ['🐸 용암 두꺼비', 'frog', 0xff7a1a], ['🦉 그림자 올빼미', 'owl', 0x4a3a6a], ['🕷 지옥 거미', 'spider', 0xaa1a1a],
    ['👻 원혼', 'ghost', 0xff9a9a], ['🧌 마그마 트롤', 'troll', 0xaa3a1a], ['🐉 흑룡 새끼', 'drake', 0x3a3a4a], ['🔮 혼돈 골렘', 'golem', 0xff2a6a], ['🦄 악몽 유니콘', 'unicorn', 0x2a2a3a]];
  const TIER = [{ t: '', hits: 9, dmg: .09, xp: .014, mana: .5, drop: .05, sc: 1.1 }, { t: '★', hits: 16, dmg: .14, xp: .032, mana: 1.4, drop: .1, sc: 1.35 }, { t: '★★', hits: 28, dmg: .21, xp: .07, mana: 4, drop: .22, sc: 1.7 }];
  const MC = {}, matOf = (c, k) => MC[c + k] || (MC[c + k] = k === 'g' ? M(c, { transparent: true, opacity: .55, emissive: c, emissiveIntensity: .5 }) : k === 'w' ? M(c, { transparent: true, opacity: .5, emissive: c, emissiveIntensity: .7, side: THREE.DoubleSide }) : M(c, { roughness: .55, emissive: c, emissiveIntensity: .15 }));
  const EYE = BASIC(0x1a1020), GOLD = M(0xffd23a, { emissive: 0xaa7a00, emissiveIntensity: .8, metalness: .6, roughness: .3 });
  const part = (g, geo, m, s, p, r) => { const o = new THREE.Mesh(geo, m); o.scale.set(s[0], s[1], s[2]); o.position.set(p[0], p[1], p[2]); if (r) o.rotation.set(r[0], r[1], r[2]); g.add(o); return o; };
  function body(shape, col, boss) {
    const g = new THREE.Group(), m = matOf(col, shape === 'ghost' ? 'g' : ''), anim = [], eyes = (y, z, sp, s) => [-1, 1].forEach(k => part(g, GEO.sph, EYE, [s, s, s], [k * sp, y, z]));
    if (shape === 'fairy') { part(g, GEO.sph, m, [.4, .5, .4], [0, 1.6, 0]); part(g, GEO.sph, M(0xffe0c8), [.3, .3, .3], [0, 2.2, 0]); [-1, 1].forEach(k => anim.push(['flap', part(g, GEO.box, matOf(0xbff0ff, 'w'), [1.1, .04, .8], [k * .6, 1.9, -.2]), k])); eyes(2.25, .27, .1, .05); }
    else if (shape === 'shroom') { part(g, GEO.cyl, M(0xfff3e0), [.35, .9, .35], [0, .45, 0]); part(g, GEO.sph, m, [.95, .55, .95], [0, 1.05, 0]); for (let i = 0; i < 5; i++) part(g, GEO.sph, BASIC(0xffffff), [.13, .08, .13], [Math.cos(i * 1.26) * .55, 1.38, Math.sin(i * 1.26) * .55]); eyes(.65, .32, .14, .07); }
    else if (shape === 'frog') { part(g, GEO.sph, m, [.9, .55, .8], [0, .55, 0]); [-1, 1].forEach(k => part(g, GEO.sph, BASIC(0xffffff), [.22, .22, .22], [k * .35, 1.02, .4])); for (let i = 0; i < 3; i++) part(g, GEO.cone, GOLD, [.12, .3, .12], [-.2 + i * .2, 1.2, 0]); }
    else if (shape === 'owl') { part(g, GEO.sph, m, [.7, .9, .65], [0, 1.1, 0]); [-1, 1].forEach(k => { part(g, GEO.sph, BASIC(0xfff3a0), [.24, .24, .1], [k * .25, 1.45, .55]); part(g, GEO.cone, m, [.12, .35, .12], [k * .35, 2.0, 0]); anim.push(['flap', part(g, GEO.box, m, [.6, .05, .6], [k * .65, 1.1, 0]), k]); }); }
    else if (shape === 'spider') { part(g, GEO.sph, m, [.8, .55, 1], [0, .8, -.3]); part(g, GEO.sph, m, [.45, .4, .45], [0, .75, .6]); for (let i = 0; i < 4; i++) [-1, 1].forEach(k => part(g, GEO.cyl, m, [.06, 1.1, .06], [k * .75, .45, -.6 + i * .35], [0, 0, k * .9])); eyes(.85, .98, .12, .06); }
    else if (shape === 'ghost') { part(g, GEO.sph, m, [.7, .7, .7], [0, 1.9, 0]); part(g, GEO.cone, m, [.75, 1.5, .75], [0, 1.0, 0], [Math.PI, 0, 0]); eyes(2.0, .6, .24, .1); }
    else if (shape === 'troll') { part(g, GEO.box, m, [1.5, 1.6, 1.1], [0, 1.3, 0]); part(g, GEO.sph, m, [.6, .55, .55], [0, 2.4, .1]); part(g, GEO.sph, m, [.2, .25, .2], [0, 2.35, .6]); [-1, 1].forEach(k => part(g, GEO.box, m, [.45, 1.5, .45], [k * 1.0, 1.0, 0])); part(g, GEO.cyl, M(0x6a4a2a), [.2, 2, .2], [1.2, 1.2, .3], [.4, 0, 0]); eyes(2.5, .5, .2, .07); }
    else if (shape === 'drake') { part(g, GEO.sph, m, [.8, .7, 1.1], [0, 1.1, 0]); part(g, GEO.sph, m, [.5, .45, .55], [0, 1.6, .95]); [-1, 1].forEach(k => anim.push(['flap', part(g, GEO.box, matOf(col, 'w'), [1.4, .05, .9], [k * 1, 1.5, -.1]), k])); anim.push(['tail', part(g, GEO.cone, m, [.3, 1.4, .3], [0, 1, -1.3], [-1.3, 0, 0])]); eyes(1.75, 1.35, .18, .07); }
    else if (shape === 'unicorn') { part(g, GEO.box, m, [.8, .8, 1.6], [0, 1.2, 0]); part(g, GEO.box, m, [.55, .6, .7], [0, 1.85, .95]); part(g, GEO.cone, GOLD, [.12, .7, .12], [0, 2.4, 1.1], [.5, 0, 0]); [[-.3, .55], [.3, .55], [-.3, -.55], [.3, -.55]].forEach(([x, z]) => part(g, GEO.box, m, [.18, .8, .18], [x, .4, z])); [0xff4d57, 0xffe14a, 0x4ad86a, 0x41a8ff].forEach((c, i) => part(g, GEO.box, BASIC(c), [.12, .5, .12], [0, 1.9 - i * .05, .5 - i * .25])); eyes(1.95, 1.3, .2, .06); }
    else { part(g, GEO.box, m, [1.4, 1.5, 1.0], [0, 1.25, 0]); part(g, GEO.box, m, [.8, .7, .7], [0, 2.35, 0]); [-1, 1].forEach(k => part(g, GEO.box, m, [.45, 1.3, .45], [k * 1.0, 1.1, 0])); part(g, GEO.cone, matOf(0xbff0ff, 'g'), [.4, 1, .4], [0, 3.1, 0]); eyes(2.4, .37, .2, .08); }
    if (boss) g.traverse(o => { if (o.isMesh && o.material === m) o.material = M(0x8a1a2a, { emissive: 0x3a0a0a, roughness: .5 }); });
    return { g, anim };
  }
  function nameTex(txt, col) { const c = document.createElement('canvas'); c.width = 320; c.height = 56; const x = c.getContext('2d'); x.font = '800 28px "Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 6; x.strokeStyle = 'rgba(0,0,0,.85)'; x.strokeText(txt, 160, 30); x.fillStyle = col; x.fillText(txt, 160, 30); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
  const sprite = (map, w, h, col) => { const s = new THREE.Sprite(new THREE.SpriteMaterial(Object.assign(map ? { map } : { color: col }, { fog: false, depthTest: false, transparent: true }))); s.scale.set(w, h, 1); s.renderOrder = 999; return s; };

  let me = { x: ENT.x, z: ENT.z }; const N = api.touch ? 80 : 110, N0 = 36; let ready = false, topT = 0; const RQ = []; const mobs = []; let kills = 0, xpRun = 0, manaRun = 0, dragonT = 20, dragon = null, unicornK = 0;
  const S0 = LS.get('lv3d_chaos', null) || { k: 0, d: 0 };
  const unit = () => Math.max(1, api.unit());
  function pickSpot() { for (let tr = 0; tr < 30; tr++) { const a = rnd() * 6.283, r = MOAT + 3 + rnd() * (R - MOAT - 6), x = Math.cos(a) * r, z = Math.sin(a) * r; if (hyp(x - ENT.x, z - ENT.z) < 10 || hyp(x - NEST.x, z - NEST.z) < 9) continue; return [x, z]; } return [30, 0]; }
  function spawnMob(opt) {
    opt = opt || {}; const boss = !!opt.boss, ti = boss ? 2 : rnd() < .1 ? 2 : rnd() < .3 ? 1 : 0, T = TIER[ti]; const ax = !boss && ti === 2 && rnd() < .65 ? AX[Math.floor(rnd() * AX.length)] : null; let si = Math.floor(rnd() * 9); if (!boss && rnd() < .06) si = 9;
    const sp = boss ? ['🐲 혼돈의 마룡', 'drake', 0x8a1a2a] : SP[si], [x, z] = opt.at || (ready && rnd() < .6 ? nearSpot() : pickSpot()), sc = boss ? 3.4 : T.sc * (si === 9 ? 1.1 : 1) * (ax && ax[1] === 'giant' ? 1.3 : 1);
    const { g, anim } = body(sp[1], sp[2], boss); g.scale.setScalar(sc); g.position.set(x, 0, z); group.add(g);
    const L = lvI() + 1 + (boss ? 5 : ti * 2), nm = (boss ? '👑 ' : T.t) + (ax ? ax[0] + ' ' : '') + sp[0], col = boss ? '#ffd23a' : si === 9 ? '#fff0a0' : ['#ffffff', '#9ae0ff', '#ff9ad8'][ti];
    const lab = sprite(nameTex(`${F.df ? '⚔' + F.df + ' ' : ''}Lv.${L} ${nm}`, ax ? '#ff9a3a' : col), 4.2, .74), bg = sprite(null, 2.4, .2, 0x200810), fg = sprite(null, 2.3, .14, boss ? 0xffd23a : 0xff4a7a); fg.center.set(0, .5); bg.renderOrder = 998; group.add(lab, bg, fg);
    const hpMax = Math.min(1e300, Math.round(unit() * (boss ? 420 : T.hits * (si === 9 ? 1.3 : 1)) * (.9 + rnd() * .2) * DM().hp * (ax ? ax[2] : 1)));
    const m = { ax, sp, si, ti, T, L, nm, boss, x, z, hx: x, hz: z, sc, g, anim, lab, bg, fg, h: (sp[1] === 'troll' || sp[1] === 'golem' ? 3 : sp[1] === 'ghost' || sp[1] === 'unicorn' ? 2.7 : 2.3) * sc * (boss ? .8 : 1) + .4,
      hp: hpMax, max: hpMax, aggro: 0, atkT: 1 + rnd(), wind: 0, wT: rnd() * 4, wx: x, wz: z, dead: 0, resp: 0, fireT: 6 };
    mobs.push(m); return m;
  }
  function freeMob(m) { group.remove(m.g, m.lab, m.bg, m.fg); m.lab.material.map.dispose(); [m.lab, m.bg, m.fg].forEach(s => s.material.dispose()); }
  for (let i = 0; i < N0; i++) spawnMob(); ready = true;
  const alive = () => mobs.filter(m => !m.dead);
  const nearest = (x, z, maxD) => { let b = null, bd = maxD; mobs.forEach(m => { if (m.dead) return; const d = hyp(m.x - x, m.z - z) - m.sc * .9; if (d < bd) { bd = d; b = m; } }); return b; };
  function hitMob(m, dmg, crit, big) { if (m.dead) return; m.hp -= dmg; m.aggro = 8; floatW(m.x + (rnd() - .5), m.h * .8, m.z, (big ? '💥 ' : crit ? '⚡ ' : '') + fmtN(dmg), big ? 'df' : crit ? 'dc' : 'dn'); spark(m.x, 1.3 * m.sc, m.z, crit || big ? 14 : 6, crit ? 0xffe04a : 0xffb3e8, 4, 5, .5, 1); api.snd('punch', !!crit); if (m.hp <= 0) killMob(m); }
  function killMob(m) {
    m.dead = 1; m.resp = m.boss ? 1e9 : .8 + rnd() * 1.4; m.g.visible = m.lab.visible = m.bg.visible = m.fg.visible = false; kills++; S0.k++;
    const gap = api.stepGap(), uni = m.si === 9, xp = Math.max(1, Math.round(gap * (m.boss ? .5 : uni ? .08 : m.T.xp) * DM().xp * (m.ax ? m.ax[5] : 1))), cn = Math.round(Math.max(30 + lvI() * 2, gap * .004) * (m.boss ? 20 : uni ? 4 : 1 + m.ti) * DM().cn);
    api.addPts(xp); addCoin(cn, '혼돈 사냥'); xpRun += xp;
    const mn = m.boss ? 30 : uni ? 5 : (rnd() < m.T.mana ? Math.max(1, Math.round(m.T.mana)) : 0); if (mn) { F.mana += mn; manaRun += mn; saveG(); }
    spark(m.x, 1.5, m.z, m.boss ? 180 : uni ? 90 : 30, m.boss || uni ? 0xffd23a : 0xff9ad8, 6, 4, 1.2, 2); floatW(m.x, m.h + .6, m.z, `+${fmtN(xp)} XP${mn ? ' · 🔥+' + mn : ''}`, 'dc');
    const luck = (F.pot.luckU || 0) > Date.now() ? 3 : 1, lv = lvI(), ming = lv >= 800 ? 11 : lv >= 600 ? 10 : lv >= 400 ? 9 : 8, bo = Math.min(20, 2 + lv / 15);
    if (m.boss) { dragon = null; dragonT = 300; S0.d++; if (F.df >= F.dfm) { F.dfm = F.df + 1; saveG(); setTimeout(() => tapeNote(`⚔ 혼돈 ${F.dfm}단계가 열렸어요! 오른쪽 ⚔ 등급 버튼에서 올려요 (체력 ×2.2 · XP·코인 ×1.6)`, { ms: 5000, cls: 'tip' }), 4200); } api.quake(.8, .9); tapeNote(`🐲 혼돈의 마룡 처치!! 확정 Ω 이상 장비 · 🗡 동료 장비 · 🔥 +30 · XP +${fmtN(xp)}`, { ms: 3800, cls: 'tip' }); setTimeout(() => dropItem(20, Math.min(15, (rnd() < .25 ? 12 : 10) + DM().g)), 700); if (api.cgDrop) api.cgDrop(Math.min(15, 9 + DM().g)); }
    else if (uni) { unicornK++; tapeNote('🦄 악몽 유니콘을 잡았어요! 🔥 +5 · 장비 확정', { ms: 2600, cls: 'tip' }); setTimeout(() => dropItem(bo, ming + 1), 600); }
    else if (rnd() < m.T.drop * luck) setTimeout(() => dropItem(bo, Math.min(15, ming + DM().g + (m.ti === 2 ? 1 : 0))), 600);
    if (!m.boss && rnd() < m.T.drop * .5 * luck && api.cgDrop) api.cgDrop(Math.min(15, ming - 2 + DM().g));
    if (kills % 25 === 0) toast(`🌋 혼돈의 땅 ${kills}마리! XP +${fmtN(xpRun)} · 🔥 +${manaRun}`); LS.set('lv3d_chaos', S0);
  }
  function fullRespawn(m) { const i = mobs.indexOf(m); freeMob(m); if (i >= 0) mobs.splice(i, 1); if (!m.boss) spawnMob(); }
  function respawn(m) { // 같은 몬스터를 그 자리에서 다시 써요 (가끔만 새로 만들어요 → 훨씬 빨라요)
    if (m.boss || m.L !== lvI() + 1 + m.ti * 2 || rnd() < .25) { fullRespawn(m); return; }
    const sp = ready && rnd() < .6 ? nearSpot() : pickSpot(); m.x = m.hx = m.wx = sp[0]; m.z = m.hz = m.wz = sp[1]; m.hp = m.max = Math.min(1e300, Math.round(unit() * m.T.hits * (m.si === 9 ? 1.3 : 1) * (.9 + rnd() * .2) * DM().hp * (m.ax ? m.ax[2] : 1))); m.aggro = 0; m.wind = 0; m.dead = 0; m.resp = 0; m.atkT = 1 + rnd(); m.g.scale.setScalar(m.sc); m.g.position.set(m.x, 0, m.z);
  }
  addInter('rz_hit', { name: '⚔ 공격', X: 0, Z: -500, h: 2.2, btn: '⚔<br>공격', fn: () => { const tg = nearest(me.x, me.z, 4.4); if (!tg) { toast('⚔ 몬스터에게 가까이 가요!'); return; } api.face(tg.x, tg.z); const a = api.attack(); if (!a) return; hitMob(tg, a.dmg, a.crit); } });
  let autoT = 0, escT = 0; const stuck = { x: null, z: null, n: 0 }, BAN = new WeakMap();
  function tryAuto(dt) {
    if (!active() || !api.auto() || api.manual()) return; autoT -= dt; if (autoT > 0) return; autoT = .2;
    if (escT > 0) { escT -= .2; return; }
    if (hyp(me.x, me.z) < MOAT + 1.5) { const wp = (me.z > -1 && Math.abs(me.x) < 8.5) ? [me.x < 0 ? -9 : 9, -2] : (hyp(me.x, me.z) < ISL + .6 && Math.abs(me.x) > 1.2) ? [0, Math.min(me.z, -6)] : [0, -(MOAT + 3)]; api.walkTo(wp[0], wp[1]); return; } // 🏯 성 안에서 켜면 다리를 건너 들판으로
    const nowT = performance.now(); let tg = null, bd = 30;
    mobs.forEach(m => { if (m.dead || (BAN.get(m) || 0) > nowT) return; const d0 = hyp(m.x - me.x, m.z - me.z) - m.sc * .9; if (d0 < bd) { bd = d0; tg = m; } });
    if (!tg) { bd = 1e9; mobs.forEach(m => { if (m.dead || m.boss || (BAN.get(m) || 0) > nowT) return; const d0 = hyp(m.x - me.x, m.z - me.z); if (d0 < bd) { bd = d0; tg = m; } }); } if (!tg) return;
    const d = hyp(tg.x - me.x, tg.z - me.z) - tg.sc * .9;
    if (stuck.x != null && hyp(me.x - stuck.x, me.z - stuck.z) < .3 && d > 3.2) stuck.n++; else stuck.n = 0; stuck.x = me.x; stuck.z = me.z;
    if (stuck.n >= 5) { stuck.n = 0; BAN.set(tg, nowT + 6000); escT = .8; const a = rnd() * 6.283; api.walkTo(me.x + Math.cos(a) * 6, me.z + Math.sin(a) * 6); return; } // 끼이면 그 몹은 6초 건너뛰고 다른 몹으로
    if (d > 3.2) api.walkTo(tg.x - (tg.x - me.x) / (d + 1) * 2.4, tg.z - (tg.z - me.z) / (d + 1) * 2.4);
    else { api.face(tg.x, tg.z); const a = api.attack(); if (a) hitMob(tg, a.dmg, a.crit); if (api.autoM() >= 1) for (let s = 3; s >= 0; s--) if (api.skillReady(s)) { api.cast(s); break; } api.autoPower(); }
  }

  // 📍 내 주변 빈자리 (몬스터가 항상 가까이 많게)
  function nearSpot(strict) { for (let tr = 0; tr < 24; tr++) { const a = rnd() * 6.283, dd = 11 + rnd() * 13, x = me.x + Math.cos(a) * dd, z = me.z + Math.sin(a) * dd, r = hyp(x, z); if (r < MOAT + 2 || r > R - 2 || hyp(x - ENT.x, z - ENT.z) < 10 || hyp(x - NEST.x, z - NEST.z) < 9) continue; return [x, z]; } return strict ? null : pickSpot(); }
  function topUp(pm, dt) {
    if (!active()) return; topT -= dt; if (topT > 0) return; topT = .4;
    for (let i = 0; i < 8 && RQ.length; i++) { const m = RQ.pop(); if (mobs.includes(m)) fullRespawn(m); }
    const nb = mobs.reduce((s, m) => s + (m.boss ? 0 : 1), 0); for (let i = 0, k = Math.min(3, N - nb); i < k; i++) spawnMob();
    if (hyp(pm.x, pm.z) < MOAT + 1) return;
    let nc = 0; const far = []; mobs.forEach(m => { if (m.dead || m.boss) return; const d = hyp(m.x - pm.x, m.z - pm.z); if (d < 24) nc++; else if (d > 38 && !(m.aggro > 0)) far.push([d, m]); });
    if (nc >= 22 || !far.length) return; far.sort((a, b) => b[0] - a[0]);
    for (let i = 0, k = Math.min(3, far.length, 22 - nc); i < k; i++) { const s = nearSpot(true); if (!s) break; const m = far[i][1]; m.x = m.hx = m.wx = s[0]; m.z = m.hz = m.wz = s[1]; m.hp = m.max; m.aggro = 0; }
  }

  // ── 😈 암흑 상인 · 🧪 물약 · 🔮 수정구
  const POTS = [['pow', '💪 힘의 물약', 12, '3분 동안 공격 ×1.5', 180], ['spd', '⚡ 신속의 물약', 8, '2분 동안 빨리 달려요', 120], ['luck', '🍀 행운의 물약', 10, '3분 동안 혼돈 몹 장비 드랍 ×3', 180]];
  const BOX = [['ex', '🎁 혼돈 정수 상자', 300, '확정 EX 장비 1개', 9], ['inf', '🌟 심연 정수 상자', 1500, '확정 ∞ 장비 1개', 11]];
  function usePot(id) { const P = POTS.find(p => p[0] === id); if (!P || !(F.pot[id] > 0)) { toast('🧪 그 물약이 없어요'); return; } F.pot[id]--; const until = Date.now() + P[4] * 1000;
    if (id === 'pow') api.buff(P[4]); else if (id === 'spd') api.speed(P[4]); else F.pot.luckU = until; saveG(); toast(`🧪 ${P[1]}! ${P[3]}`); spark(me.x, 1.5, me.z, 50, id === 'pow' ? 0xff4d57 : id === 'spd' ? 0xffe14a : 0x4ad86a, 3, 3, 1, 2); }
  function openWiz() { const B = api.modal('😈 암흑 상인 — 🔥 혼돈석 ' + F.mana + '개');
    B.appendChild(api.el('div', 'small', '🔥 혼돈석은 동쪽 수정 들판에서 캐거나 몬스터(★·🦄·🐉)에게서 얻어요. 산 물약은 🧪 물약 버튼으로 써요.'));
    const row = (nm, ds, own, price, fn) => { const r = api.el('div', 'srow'), i = api.el('div', 'si'); i.append(api.el('b', null, nm), api.el('span', null, ds + (own != null ? ` · 보유 ${own}` : ''))); const b = api.el('button', 'gbtn hot', `🔥 ${price}`); b.type = 'button'; b.disabled = F.mana < price; b.onclick = fn; const w = api.el('div', 'sb2'); w.appendChild(b); r.append(i, w); B.appendChild(r); };
    POTS.forEach(([id, nm, p, ds]) => row(nm, ds, F.pot[id] | 0, p, () => { if (F.mana < p) return; F.mana -= p; F.pot[id] = (F.pot[id] | 0) + 1; saveG(); api.snd('pop'); toast(`🧪 ${nm} 구매!`); openWiz(); }));
    BOX.forEach(([id, nm, p, ds, gr]) => row(nm, ds, null, p, () => { if (F.mana < p) return; F.mana -= p; saveG(); api.closeModals(); setTimeout(() => dropItem(20, gr), 300); tapeNote(`${nm}을 열었어요! ✨`, { ms: 2400, cls: 'tip' }); })); }
  function openDf() { const B = api.modal(`⚔ 혼돈 등급 — 지금 ${F.df}단계 · 열린 최고 ${F.dfm}단계`);
    B.appendChild(api.el('div', 'small', '등급이 오를수록 몬스터 체력 ×2.2 · 공격 +12% · XP·코인 ×1.6 · 3등급마다 장비 최소 등급 +1. 🐲 혼돈의 마룡을 잡으면 다음 등급이 열려요 (끝 없음).'));
    const lo = Math.max(0, F.dfm - 9); for (let k = F.dfm; k >= lo; k--) { const r = api.el('div', 'srow'), i = api.el('div', 'si'); i.append(api.el('b', null, `⚔ 혼돈 ${k}단계${k === F.df ? ' ✅ 지금' : ''}`), api.el('span', null, `체력 ×${fmtN(Math.round(Math.pow(2.2, k)))} · XP·코인 ×${fmtN(Math.round(Math.pow(1.6, k) * 10) / 10)} · 장비 +${Math.floor(k / 3)}등급`)); const b = api.el('button', 'gbtn' + (k === F.df ? ' hot' : ''), k === F.df ? '지금' : '이 등급으로'); b.type = 'button'; b.disabled = k === F.df; b.onclick = () => setDf(k); const sb = api.el('div', 'sb2'); sb.appendChild(b); r.append(i, sb); B.appendChild(r); }
    const r2 = api.el('div', 'srow'), i2 = api.el('div', 'si'); i2.append(api.el('b', null, '🐲 혼돈의 마룡 바로 부르기'), api.el('span', null, `🔥 혼돈석 50개 · 지금 ${F.mana}개${dragon ? ' · 이미 나와 있어요!' : ''}`)); const b2 = api.el('button', 'gbtn hot', '🔥 50 부르기'); b2.type = 'button'; b2.disabled = !!dragon || F.mana < 50; b2.onclick = () => { if (dragon || F.mana < 50) return; F.mana -= 50; saveG(); dragonT = 0; api.closeModals(); toast('🐲 마룡을 불렀어요! 북쪽 둥지로!'); }; const sb2 = api.el('div', 'sb2'); sb2.appendChild(b2); r2.append(i2, sb2); B.appendChild(r2); }
  function setDf(k) { F.df = Math.max(0, Math.min(F.dfm, k | 0)); saveG(); RQ.length = 0; mobs.forEach(m => { if (!m.boss) RQ.push(m); }); RQ.sort((a, b) => hyp(b.x - me.x, b.z - me.z) - hyp(a.x - me.x, a.z - me.z)); api.closeModals(); toast(`⚔ 혼돈 ${F.df}단계! 몬스터가 바뀌었어요`); api.snd('pop'); }
  function openPots() { const B = api.modal('🧪 내 물약'); POTS.forEach(([id, nm, , ds]) => { const r = api.el('div', 'srow'), i = api.el('div', 'si'); i.append(api.el('b', null, nm), api.el('span', null, `${ds} · 보유 ${F.pot[id] | 0}`)); const b = api.el('button', 'gbtn hot', '마시기'); b.type = 'button'; b.disabled = !(F.pot[id] > 0); b.onclick = () => { api.closeModals(); usePot(id); }; const w = api.el('div', 'sb2'); w.appendChild(b); r.append(i, w); B.appendChild(r); });
    if (!POTS.some(p => F.pot[p[0]] > 0)) B.appendChild(api.el('div', 'small', '아직 물약이 없어요 — 🏰 성 안 😈 암흑 상인에서 🔥 혼돈석으로 사요')); }
  const SPELLS = ['🌈 「혼돈 끝엔 원복이 있다」', '🍀 「물타기는 마법이 아니다, 계획이다」', '🐉 「용기 있는 개미가 드래곤을 잡는다」', '⭐ 「오늘의 작은 수익이 내일의 큰 성」', '🔮 「차트는 거짓말을 안 한다, 해석이 할 뿐」', '🦄 「유니콘은 기다리는 자에게 온다」', '🌋 「손절도 마법의 일부」'];
  function useOrb() { const d = api.kstDate(); if (F.orb === d) { toast('🔮 오늘의 주문은 이미 받았어요 — 내일 다시 와요'); return; } F.orb = d; const n = 8 + (rnd() * 8 | 0), xp = Math.round(api.stepGap() * .05); F.mana += n; saveG(); api.addPts(xp);
    tapeNote(`🔮 오늘의 주문: ${SPELLS[rnd() * SPELLS.length | 0]} — 🔥 +${n} · XP +${fmtN(xp)}`, { ms: 5000, cls: 'tip' }); spark(ORB.x, 2, ORB.z, 80, 0xb48aff, 4, 4, 1.2, 2); }
  let hudOn = false; function hudEnsure() { if (!active()) { hudOn = false; return; } if (hudOn && document.getElementById('rz_fpot')) return; hudOn = true; api.hudBtn('fpot', '🧪<br>물약', () => openPots()); api.hudBtn('fdf', '⚔<br>등급', () => openDf()); }

  let near = null, cullT = 0;
  return {
    onAuto() { const on = !api.auto(); api.setAuto(on); toast(on ? '🤖 자동사냥 시작! 직접 움직이면 잠깐 멈춰요' : '🤖 자동사냥 멈춤'); },
    sky: 'chaos', camDist: () => (api.touch ? 32 : 26),
    bounds: { x0: -R + 1, x1: R - 1, z0: -R + 1, z1: R - 1 }, spawn: { x: ENT.x, z: ENT.z + 2, ry: 0 },
    walk: (x, z) => { const r = hyp(x, z); if (r > R - 1) return false; if (r > ISL && r < MOAT && !(Math.abs(x) < 2.1 && z < 0)) return false; if (x > -7 && x < 7 && z > .9 && z < 10) return false; return true; },
    compHit(dmg, R, aoe) { if (!me) return null; const b = nearest(me.x, me.z, R); if (!b) return null; hitMob(b, dmg, false, false); if (aoe) mobs.forEach(m => { if (m !== b && !m.dead && hyp(m.x - b.x, m.z - b.z) < 5) hitMob(m, Math.round(dmg * .6), false, false); }); return { x: b.x, z: b.z }; },
    onSkill(s, dmg) { const RR = [6, 7, 11, 18][s] || 8, mul = [1.2, 2.2, 1.4, 2.6][s] || 1.5; let n = 0; mobs.forEach(m => { if (!m.dead && hyp(m.x - me.x, m.z - me.z) < RR + m.sc * .6) { n++; hitMob(m, Math.round(dmg * mul), false, true); } }); spark(me.x, 1, me.z, 40 + RR * 4, [0xff7a1a, 0x41c9ff, 0x2fe07a, 0xffd76a][s], RR * .6, 2, .7, 1); if (!n) toast('✨ 범위 안에 몬스터가 없어요'); },
    tick(dt, t, pm) {
      me = pm; const r = hyp(pm.x, pm.z), safe = r < ISL;
      if (active()) { hudEnsure(); if (safe && t % 1 < dt) api.heal(api.hp().max * .05); }
      FLOATS.forEach(([g, y, i]) => { g.position.y = y + Math.sin(t * .6 + i) * .6; g.rotation.y += dt * .05; }); SPK.rotation.y += dt * .02; orb.material.emissiveIntensity = .7 + Math.sin(t * 3) * .3;
      CRY.forEach(c => { if (c.t > 0) { c.t -= dt; if (c.t <= 0) { c.g.scale.setScalar(1); c.m.opacity = .9; setInter(c.k, c.x, c.z - 1.3, false); } } });
      // 🐲 마룡 (5분마다 둥지에)
      if (!dragon) { dragonT -= dt; if (dragonT <= 0) { dragon = spawnMob({ boss: true, at: [NEST.x, NEST.z] }); if (active()) tapeNote('🐲 혼돈의 마룡이 북쪽 둥지에 나타났어요! (확정 SS↑ · 🔥 +30)', { ms: 3600, cls: 'tip' }); } }
      near = active() ? nearest(pm.x, pm.z, 4.4) : null; if (near) { const dx = pm.x - near.x, dz = pm.z - near.z, L = hyp(dx, dz) || 1, k = Math.min(L, near.sc * .8) / L; setInter('rz_hit', near.x + dx * k, near.z + dz * k, false); } else setInter('rz_hit', 0, -500, true);
      tryAuto(dt); topUp(pm, dt);
      cullT -= dt; const doCull = cullT <= 0; if (doCull) cullT = .25;
      mobs.forEach(m => {
        if (m.dead) { m.resp -= dt; if (m.resp <= 0) respawn(m); return; }
        const dx = pm.x - m.x, dz = pm.z - m.z, d = hyp(dx, dz), vis = d < (api.touch ? 24 : 30);
        if (doCull) { m.g.visible = vis; m.lab.visible = m.bg.visible = m.fg.visible = vis && d < 18; }
        if (!vis && !m.aggro) return;
        const pr = !active() || hyp(pm.x, pm.z) < MOAT; if (!pr && d < (m.boss ? 16 : 10)) m.aggro = Math.max(m.aggro, 4);
        if (m.aggro > 0 && (d > 28 || pr)) m.aggro -= dt * 3; else if (m.aggro > 0 && d > 3) m.aggro -= dt * .3;
        const spd = (m.boss ? 3 : 4) * (m.aggro > 0 ? 1 : .35) * (m.ax ? m.ax[4] : 1), atkR = 1.5 + m.sc * .7;
        if (m.aggro > 0 && !pr) {
          if (m.boss) { m.fireT -= dt; if (m.fireT <= 0 && d < 14) { m.fireT = 7; const fx = pm.x, fz = pm.z; spark(fx, .3, fz, 40, 0xff7a1a, 3, 1, .8, 1); toast('🔥 드래곤 불꽃! 빨리 피해요'); setTimeout(() => { spark(fx, 1, fz, 120, 0xff4a1a, 5, 4, 1.2, 2); if (hyp(me.x - fx, me.z - fz) < 3.2) { const hp = api.hp(); api.hurt(Math.round(hp.max * .3), fx, fz, '🔥'); } }, 1300); } }
          if (m.wind > 0) { m.wind -= dt; m.g.scale.setScalar(m.sc * (1 + .2 * Math.sin((1 - m.wind / .6) * Math.PI))); if (m.wind <= 0) { m.g.scale.setScalar(m.sc); if (d < atkR + .7 && pm.y < 1.4) { const hp = api.hp(); api.hurt(Math.max(1, Math.round(hp.max * Math.min(.85, (m.boss ? .2 : m.T.dmg) * DM().dmg * (m.ax ? m.ax[3] : 1)))), m.x, m.z, m.boss ? '🐲' : m.ax ? m.ax[0].slice(0, 2) : ''); if (m.ax && m.ax[1] === 'leech') m.hp = Math.min(m.max, m.hp + m.max * .06); } } }
          else { if (d > atkR * .8) { m.x += dx / (d || 1) * spd * dt; m.z += dz / (d || 1) * spd * dt; } m.atkT -= dt; if (m.atkT <= 0 && d < atkR) { m.atkT = m.boss ? 1.2 : 1.5; m.wind = .5; } }
          m.g.rotation.y = Math.atan2(dx, dz);
        } else { m.wT -= dt; if (m.wT <= 0) { m.wT = 3 + rnd() * 4; const a = rnd() * 6.283; m.wx = m.hx + Math.cos(a) * 4; m.wz = m.hz + Math.sin(a) * 4; } const wx = m.wx - m.x, wz = m.wz - m.z, wd = hyp(wx, wz); if (wd > .3) { m.x += wx / wd * spd * dt; m.z += wz / wd * spd * dt; m.g.rotation.y = Math.atan2(wx, wz); } if (m.hp < m.max) m.hp = Math.min(m.max, m.hp + m.max * .05 * dt); }
        { const mr = hyp(m.x, m.z); if (mr < MOAT + 1) { m.x *= (MOAT + 1) / (mr || 1); m.z *= (MOAT + 1) / (mr || 1); } if (mr > R - 1.5) { m.x *= (R - 1.5) / mr; m.z *= (R - 1.5) / mr; } }
        const fly = m.sp[1] === 'fairy' || m.sp[1] === 'ghost' || m.sp[1] === 'owl' || m.sp[1] === 'drake'; m.g.position.set(m.x, fly ? .4 + Math.sin(t * 2 + m.hx) * .3 : 0, m.z);
        if (d < 18) { m.anim.forEach(([k, o, a]) => { if (k === 'flap') o.rotation.z = (a || 1) * Math.sin(t * 12 + m.hx) * .5; else if (k === 'tail') o.rotation.y = Math.sin(t * 4) * .3; });
          const y = m.h; m.lab.position.set(m.x, y + .45, m.z); m.bg.position.set(m.x, y, m.z); const f = Math.max(0, m.hp / m.max); m.fg.scale.x = Math.max(.001, 2.3 * f); m.fg.position.set(m.x - 1.15, y + .001, m.z); }
      });
      if (active()) gauge(`🌋 혼돈의 땅${F.df ? ` ⚔${F.df}` : ''} · ${safe ? '🏯 제단 성 (안전·회복)' : r < R * .5 ? '🔥 불꽃 들판' : pm.x < 0 ? '🪨 흑요석 숲' : '🔥 혼돈 수정 들판'} · 🔥 ${F.mana} · 처치 ${kills}${dragon ? ' · 🐲 마룡 출현!' : ` · 🐉 ${Math.ceil(dragonT / 60)}분 뒤`}${(F.pot.luckU || 0) > Date.now() ? ' · 🍀' : ''}${api.auto() ? ' · 🤖' : ''}`, dragon ? Math.round(dragon.hp / dragon.max * 100) : 100, dragon ? '#ff5a2a' : '#ff8ad8');
    },
    dbg: { fill: n => { let c = 0; while (mobs.reduce((q, m) => q + (m.boss ? 0 : 1), 0) < n && c++ < 400) spawnMob(); return mobs.length; }, near: (r) => mobs.filter(m => !m.dead && hyp(m.x - me.x, m.z - me.z) < r).length, st: () => ({ n: alive().length, kills, xpRun, manaRun, mana: F.mana, pot: { ...F.pot }, dragon: dragon ? [dragon.hp, dragon.max] : null, dragonT, me, uni: unicornK, cry: CRY.filter(c => c.t <= 0).length }),
      nearest: () => { const m = nearest(me.x, me.z, 999); return m && { nm: m.nm, L: m.L, hp: m.hp, max: m.max, x: m.x, z: m.z }; }, kill: () => { const m = nearest(me.x, me.z, 999); if (m) hitMob(m, m.hp + 1, true); },
      dragonNow: () => { dragonT = 0; }, df: k => { if (k != null) { F.dfm = Math.max(F.dfm, k); setDf(k); } return { df: F.df, dfm: F.dfm, dm: DM() }; }, openDf: () => openDf(), killDragon: () => { if (dragon) hitMob(dragon, dragon.hp + 1, true); }, mine: i => mine(CRY[i || 0]), orb: () => useOrb(), wiz: () => openWiz(), pots: () => openPots(), use: id => usePot(id), give: n => { F.mana += n; saveG(); } },
    dispose() { mobs.forEach(m => { try { freeMob(m); } catch (e) {} }); SPK.geometry.dispose(); SPK.material.dispose(); }
  };
};
