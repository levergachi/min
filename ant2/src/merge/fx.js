// 전투 효과: 빛 번짐·연기·불티·조각·바닥 자국·마법진·검기·광선. 그림 파일 없이 캔버스로 그린다.
// 판정과 숫자에는 손대지 않는다. rush.js 가 자리와 색만 알려 주면 여기서 화려하게 그린다.
const TAU = 6.283185, R = Math.random, rnd = (a, b) => a + (b - a) * R(), INK = '#321B15';
/** 계열의 색 [기본, 밝음, 짙음] 과 흩날리는 조각 */
export const HUE = {
  dragon: ['#FF6A2B', '#FFE08A', '#A81F12', 'flame'], beast: ['#FF9A2E', '#FFF0B8', '#A8480E', 'claw'], wing: ['#4E9BFF', '#E3F3FF', '#1F4FA8', 'feather'], sea: ['#1FB6D8', '#D9FBFF', '#0E6A8E', 'drop'],
  magic: ['#A45CFF', '#F3DEFF', '#5A24A8', 'star'], knight: ['#5C7CFF', '#F2F6FF', '#26367E', 'spark'], holy: ['#FFC52E', '#FFFBE0', '#B87408', 'light'], machine: ['#2FD6C4', '#E2FFFB', '#1C5F6B', 'hex'],
  earth: ['#C98B45', '#FFE9BF', '#6B4218', 'rock'], trick: ['#FF6FA8', '#FFF0C2', '#A8245E', 'coin'], me: ['#FFAE34', '#FFF6D0', '#B85A10', 'spark'], foe: ['#F0452E', '#FFE0CF', '#7E1710', 'flame']
};
export function createFx({ ctx, dens, k: scaleK }) {
  const top = [], low = [], pool = []; let T = 0; const sp = new Map();
  const mk = (key, w, h, f) => { let s = sp.get(key); if (s) return s; const c = document.createElement('canvas'), q = scaleK(); c.width = Math.ceil(w * q); c.height = Math.ceil(h * q); const g = c.getContext('2d'); g.scale(q, q); g.translate(w / 2, h / 2); g.lineJoin = g.lineCap = 'round'; f(g); s = { c, w, h }; sp.set(key, s); return s; };
  const rgba = (h, a) => 'rgba(' + parseInt(h.slice(1, 3), 16) + ',' + parseInt(h.slice(3, 5), 16) + ',' + parseInt(h.slice(5, 7), 16) + ',' + a + ')';
  const glowS = (c, l) => mk('g' + c + l, 96, 96, g => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 48); r.addColorStop(0, rgba('#FFFFFF', .95)); r.addColorStop(.18, rgba(l, .85)); r.addColorStop(.48, rgba(c, .42)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(-48, -48, 96, 96); });
  const hazeS = c => mk('z' + c, 96, 96, g => { const r = g.createRadialGradient(0, 0, 0, 0, 0, 48); r.addColorStop(0, rgba(c, .55)); r.addColorStop(.55, rgba(c, .25)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(-48, -48, 96, 96); });
  const smokeS = c => mk('s' + c, 64, 64, g => { for (const [x, y, r] of [[-10, 4, 17], [10, 6, 16], [0, -8, 19], [14, -8, 11], [-15, -9, 11]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = c; g.fill(); } g.globalCompositeOperation = 'source-atop'; const r = g.createRadialGradient(-8, -14, 2, 0, 0, 32); r.addColorStop(0, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(70,40,30,.28)'); g.fillStyle = r; g.fillRect(-32, -32, 64, 64); });
  const tailS = (c, l) => mk('t' + c + l, 80, 20, g => { const r = g.createLinearGradient(-40, 0, 40, 0); r.addColorStop(0, rgba(c, 0)); r.addColorStop(.7, rgba(c, .55)); r.addColorStop(1, rgba(l, .95)); g.fillStyle = r; g.beginPath(); g.moveTo(-40, 0); g.quadraticCurveTo(10, -10, 36, -7); g.arc(34, 0, 7, -1.57, 1.57); g.quadraticCurveTo(10, 10, -40, 0); g.fill(); });
  // 계열마다 다른 조각
  const BITS = {
    flame: (g, H) => { g.fillStyle = H[2]; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(10, 0, 6, 8); g.quadraticCurveTo(0, 13, -6, 8); g.quadraticCurveTo(-9, 1, -3, -3); g.quadraticCurveTo(0, -6, 0, -12); g.fill(); g.fillStyle = H[0]; g.beginPath(); g.ellipse(0, 4, 5, 6.5, 0, 0, TAU); g.fill(); g.fillStyle = H[1]; g.beginPath(); g.ellipse(0, 6, 2.6, 3.8, 0, 0, TAU); g.fill(); },
    claw: (g, H) => { for (const y of [-5, 0, 5]) { g.beginPath(); g.moveTo(-11, y + 2); g.quadraticCurveTo(0, y - 5, 11, y); g.quadraticCurveTo(0, y - 1, -11, y + 2); g.fillStyle = y ? H[0] : H[1]; g.fill(); g.lineWidth = .9; g.strokeStyle = H[2]; g.stroke(); } },
    feather: (g, H) => { g.fillStyle = H[1]; g.strokeStyle = H[2]; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-12, 2); g.quadraticCurveTo(-2, -9, 11, -3); g.quadraticCurveTo(5, 7, -12, 2); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-12, 2); g.lineTo(8, -2); g.stroke(); g.fillStyle = H[0]; g.beginPath(); g.ellipse(5, -2.4, 4, 2, -.2, 0, TAU); g.fill(); },
    drop: (g, H) => { g.fillStyle = H[0]; g.strokeStyle = '#fff'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(9, 2, 0, 9); g.quadraticCurveTo(-9, 2, 0, -11); g.fill(); g.stroke(); g.fillStyle = H[1]; g.beginPath(); g.ellipse(-2, 2, 2, 3.4, .3, 0, TAU); g.fill(); },
    star: (g, H) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * TAU / 10 - 1.57, r = i & 1 ? 4.4 : 11; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = H[1]; g.fill(); g.lineWidth = 1.6; g.strokeStyle = H[0]; g.stroke(); },
    spark: (g, H) => { g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(1.6, -1.6, 12, 0); g.quadraticCurveTo(1.6, 1.6, 0, 12); g.quadraticCurveTo(-1.6, 1.6, -12, 0); g.quadraticCurveTo(-1.6, -1.6, 0, -12); g.fillStyle = H[1]; g.fill(); g.lineWidth = 1; g.strokeStyle = H[0]; g.stroke(); },
    light: (g, H) => { g.fillStyle = H[0]; g.fillRect(-1.8, -12, 3.6, 24); g.fillRect(-9, -4, 18, 3.6); g.fillStyle = '#fff'; g.fillRect(-.8, -11, 1.6, 22); g.fillRect(-8, -3, 16, 1.6); },
    hex: (g, H) => { g.beginPath(); for (let i = 0; i < 6; i++) g[i ? 'lineTo' : 'moveTo'](Math.cos(i * 1.047) * 10, Math.sin(i * 1.047) * 10); g.closePath(); g.lineWidth = 3; g.strokeStyle = H[0]; g.stroke(); g.fillStyle = rgba(H[1], .8); g.fill(); g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fillStyle = H[2]; g.fill(); },
    rock: (g, H) => { g.beginPath(); g.moveTo(-9, 5); g.lineTo(-7, -6); g.lineTo(2, -10); g.lineTo(10, -2); g.lineTo(6, 8); g.closePath(); g.fillStyle = H[0]; g.fill(); g.lineWidth = 1.8; g.strokeStyle = H[2]; g.stroke(); g.fillStyle = H[1]; g.beginPath(); g.moveTo(-6, -5); g.lineTo(2, -8); g.lineTo(1, -2); g.closePath(); g.fill(); },
    coin: (g, H) => { g.beginPath(); g.arc(0, 0, 9, 0, TAU); g.fillStyle = '#F4C553'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#8A5A10'; g.stroke(); g.beginPath(); g.arc(0, 0, 5.4, 0, TAU); g.fillStyle = '#FFF1B8'; g.fill(); }
  };
  const bitS = k => mk('b' + k, 28, 28, g => BITS[HUE[k][3]](g, HUE[k]));
  /** 마법진: 두 겹 고리와 별 모양 무늬 */
  const runeS = k => mk('r' + k, 200, 200, g => { const H = HUE[k]; g.strokeStyle = H[0]; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.stroke(); g.lineWidth = 1.6; g.strokeStyle = H[2]; g.beginPath(); g.arc(0, 0, 84, 0, TAU); g.stroke(); g.lineWidth = 2.6; g.strokeStyle = H[0]; for (const o of [0, .5236]) { g.beginPath(); for (let i = 0; i < 4; i++) g[i ? 'lineTo' : 'moveTo'](Math.cos(o + i * TAU / 3) * 80, Math.sin(o + i * TAU / 3) * 80); g.stroke(); } g.beginPath(); g.arc(0, 0, 40, 0, TAU); g.stroke(); g.fillStyle = H[1]; for (let i = 0; i < 12; i++) { g.save(); g.rotate(i * TAU / 12); g.translate(88, 0); g.fillRect(-2.4, -5, 4.8, 10); g.restore(); } const r = g.createRadialGradient(0, 0, 10, 0, 0, 92); r.addColorStop(0, rgba(H[1], .55)); r.addColorStop(1, rgba(H[0], .06)); g.globalCompositeOperation = 'destination-over'; g.fillStyle = r; g.beginPath(); g.arc(0, 0, 92, 0, TAU); g.fill(); });
  const crackS = n => mk('c' + n, 160, 160, g => { let s = 11 + n * 37; const q = () => (s = s * 16807 % 2147483647) / 2147483647; g.fillStyle = 'rgba(60,30,20,.2)'; g.beginPath(); g.ellipse(0, 0, 50, 46, 0, 0, TAU); g.fill(); for (let i = 0; i < 9; i++) { let a = i * TAU / 9 + q() * .5, x = Math.cos(a) * 12, y = Math.sin(a) * 12; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += (q() - .5) * .9; x += Math.cos(a) * (9 + q() * 9); y += Math.sin(a) * (9 + q() * 9); g.lineTo(x, y); } g.lineWidth = 4 - n % 2; g.strokeStyle = 'rgba(66,30,18,.62)'; g.stroke(); g.lineWidth = 1.3; g.strokeStyle = 'rgba(255,190,110,.75)'; g.stroke(); } });
  const cap = () => 40 + 200 * Math.min(1.25, dens());
  function put(L, o) { if (L.length > cap()) return null; const p = pool.pop() || {}; p.vx = p.vy = p.g = p.va = 0; p.a = 0; p.d = 0; p.r1 = 0; Object.assign(p, o); p.m = p.l; L.push(p); return p; }
  const num = n => { const v = n * Math.min(1.25, dens()); return Math.floor(v) + (R() < v % 1 ? 1 : 0); };
  const at = (s, x, y, w, h, a) => { const c = ctx(); if (a) { c.save(); c.translate(x, y); c.rotate(a); c.drawImage(s.c, -w / 2, -h / 2, w, h); c.restore(); } else c.drawImage(s.c, x - w / 2, y - h / 2, w, h); };

  // ── 뿌리기
  const bits = (k, x, y, n, v = 170, z = 1) => { n = num(n); for (let i = 0; i < n; i++) { const a = R() * TAU, q = rnd(.35, 1) * v; put(top, { k: 'bit', c: k, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q - 40, g: k === 'wing' || k === 'holy' ? 40 : 330, l: rnd(.4, .8), a: a, va: rnd(-7, 7), r: rnd(.55, 1) * z }); } };
  const streak = (k, x, y, n, v = 330, dir = null, sw = .5) => { n = num(n); for (let i = 0; i < n; i++) { const a = dir == null ? R() * TAU : dir + rnd(-sw, sw), q = rnd(.4, 1) * v; put(top, { k: 'str', c: k, x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q, d: 4, l: rnd(.18, .36), r: rnd(1.4, 3) }); } };
  const smoke = (x, y, n, z = 1, c = '#E9D9C2') => { n = num(n); for (let i = 0; i < n; i++) { const a = R() * TAU; put(low, { k: 'smk', c, x: x + Math.cos(a) * 10 * z, y: y + Math.sin(a) * 6 * z, vx: Math.cos(a) * 46 * z, vy: Math.sin(a) * 22 * z - 16, d: 2.4, l: rnd(.45, .85), a, va: rnd(-1, 1), r: rnd(18, 30) * z }); } };
  const flare = (k, x, y, r, l = .2) => put(top, { k: 'flr', c: k, x, y, r, l, a: R() * 1.5 });
  const crack = (x, y, r) => put(low, { k: 'crk', n: R() * 4 | 0, x, y, r, l: 1.7, a: R() * TAU });
  const rune = (k, x, y, r, l = .7) => put(low, { k: 'run', c: k, x, y, r, l, a: R() * TAU, va: 1.6 });
  const pillar = (k, x, y, w, l = .42) => put(top, { k: 'pil', c: k, x, y, r: w, l });
  const wave = (k, x, y, r0, r1, l = .4) => put(low, { k: 'wav', c: k, x, y, r: r0, r1, l });
  /** 무언가 터졌을 때 */
  function boom(k, x, y, r) { const z = r / 60; flare(k, x, y, r * 1.5, .16 + Math.min(.12, r / 900)); streak(k, x, y, 4 + 3 * z, 300 + r * 1.6); if (r > 30) smoke(x, y, 1 + 1.6 * z, .5 + z * .5, k === 'magic' || k === 'dragon' || k === 'foe' ? '#C9B3B8' : '#EADCC8'); if (r > 40) { bits(k, x, y, 2 + z, 150 + r); wave(k, x, y, r * .4, r * 1.35, .34); } if (r > 66) crack(x, y, r * 1.1); }
  /** 기술을 쓸 때: 발밑 마법진과 계열 조각. 단계가 오를수록 커진다 */
  const castAt = {}; function cast(id, k, lvl, x, y) { if (T < (castAt[id] || 0)) return; castAt[id] = T + .55; rune(k, x, y + 14, 34 + lvl * 13, .5); bits(k, x, y, 1 + lvl, 130 + lvl * 26, .8 + lvl * .08); if (lvl > 2) flare(k, x, y - 4, 60 + lvl * 9, .18); }
  /** 새 기술을 배우거나 진화할 때 */
  function learn(k, lvl, x, y) { rune(k, x, y + 12, 130, 1.1); pillar(k, x, y + 18, 44 + lvl * 10, .7); wave(k, x, y, 20, 240, .55); bits(k, x, y, 14 + lvl * 3, 320, 1.25); streak(k, x, y, 18, 520); }

  function step(dt) {
    T += dt; for (const L of [top, low]) for (let i = L.length - 1; i >= 0; i--) { const p = L[i]; p.l -= dt; if (p.l <= 0) { const q = L.pop(); if (q !== p) L[i] = q; pool.length < 400 && pool.push(p); continue; } if (p.d) { const f = Math.exp(-p.d * dt); p.vx *= f; p.vy *= f; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.va * dt; }
  }
  const clear = () => { top.length = low.length = 0; for (const k in castAt) delete castAt[k]; T = 0; };
  function paint(L, vis) {
    const c = ctx(); for (const p of L) { if (!vis(p, 90)) continue; const u = p.l / p.m, e = 1 - (1 - u) * (1 - u);
      if (p.k === 'bit') { c.globalAlpha = Math.min(1, u * 2.2); const s = 26 * p.r * (.5 + .5 * u); at(bitS(p.c), p.x, p.y, s, s, p.a); }
      else if (p.k === 'str') { const H = HUE[p.c], q = .055; c.globalAlpha = u; c.lineWidth = p.r + 2; c.strokeStyle = H[0]; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * q, p.y - p.vy * q); c.stroke(); c.lineWidth = p.r; c.strokeStyle = '#FFFDF2'; c.stroke(); }
      else if (p.k === 'smk') { c.globalAlpha = .62 * u; const s = p.r * (2.4 - u * 1.2); at(smokeS(p.c), p.x, p.y, s * 2, s * 2, p.a); }
      else if (p.k === 'flr') { const H = HUE[p.c], s = p.r * (1.15 - .35 * u) * 2; c.globalAlpha = e; at(glowS(H[0], H[1]), p.x, p.y, s, s); c.globalAlpha = u; const q = bitS('knight'); at(q, p.x, p.y, s * .95, s * .95, p.a); }
      else if (p.k === 'crk') { c.globalAlpha = Math.min(1, u * 1.8) * .85; at(crackS(p.n), p.x, p.y, p.r * 2, p.r * 1.76, p.a); }
      else if (p.k === 'run') { c.globalAlpha = Math.min(1, u * 2) * .8; const s = p.r * (1.2 - .2 * Math.min(1, (1 - u) * 4)) * 2; c.save(); c.translate(p.x, p.y); c.scale(1, .56); c.rotate(p.a); const q = runeS(p.c); c.drawImage(q.c, -s / 2, -s / 2, s, s); c.restore(); }
      else if (p.k === 'wav') { const H = HUE[p.c], r = p.r + (p.r1 - p.r) * (1 - u * u), w = 26 * u + 4; c.globalAlpha = u * .6; c.lineWidth = w; c.strokeStyle = H[0]; c.beginPath(); c.arc(p.x, p.y, Math.max(1, r - w / 2), 0, TAU); c.stroke(); c.globalAlpha = u * .9; c.lineWidth = 3; c.strokeStyle = '#FFFDF2'; c.beginPath(); c.arc(p.x, p.y, r, 0, TAU); c.stroke(); }
      else if (p.k === 'pil') { const H = HUE[p.c], w = p.r * (u < .8 ? u / .8 : (1 - u) * 5 + .05), h = 420; const gr = c.createLinearGradient(p.x - w, 0, p.x + w, 0); gr.addColorStop(0, rgba(H[0], 0)); gr.addColorStop(.3, rgba(H[0], .55)); gr.addColorStop(.5, 'rgba(255,255,255,.95)'); gr.addColorStop(.7, rgba(H[0], .55)); gr.addColorStop(1, rgba(H[0], 0)); c.globalAlpha = Math.min(1, u * 1.6); c.fillStyle = gr; c.fillRect(p.x - w, p.y - h, w * 2, h); at(glowS(H[0], H[1]), p.x, p.y, w * 3.4, w * 1.7); }
    } c.globalAlpha = 1;
  }

  // ── 바로 그리기
  const glow = (k, x, y, r, a = 1) => { const H = HUE[k], c = ctx(); c.globalAlpha = a; at(glowS(H[0], H[1]), x, y, r * 2, r * 2); c.globalAlpha = 1; };
  const haze = (col, x, y, r, a = 1) => { const c = ctx(); c.globalAlpha = a; at(hazeS(col), x, y, r * 2, r * 2); c.globalAlpha = 1; };
  const tail = (k, x, y, a, len, w, al = .85) => { const H = HUE[k], s = tailS(H[0], H[1]), c = ctx(); c.globalAlpha = al; c.save(); c.translate(x, y); c.rotate(a); c.drawImage(s.c, -len, -w / 2, len + 4, w); c.restore(); c.globalAlpha = 1; };
  /** 검기: 초승달 세 겹 + 끝의 반짝임 */
  function slash(k, x, y, a, w, r, u, al) {
    const H = HUE[k], c = ctx(), full = w > 3, rr = r * (1.06 - .22 * u); c.save(); c.translate(x, y); c.rotate(a + (full ? (1 - u) * 1.6 : (.5 - u) * .5)); c.globalAlpha = Math.min(1, u * 1.9) * al;
    const moon = (q, t) => { c.beginPath(); c.arc(0, 0, rr * q, -w, w); if (full) c.arc(0, 0, rr * (q - t), w, -w, true); else c.quadraticCurveTo(rr * (q - t * 1.9), 0, Math.cos(-w) * rr * q, Math.sin(-w) * rr * q); c.closePath(); };
    const gr = c.createRadialGradient(0, 0, rr * .3, 0, 0, rr); gr.addColorStop(0, rgba(H[0], 0)); gr.addColorStop(.62, rgba(H[0], .6)); gr.addColorStop(.88, H[1]); gr.addColorStop(1, '#FFFFFF'); moon(1, .34); c.fillStyle = gr; c.fill(); c.lineWidth = 2.6; c.strokeStyle = H[2]; c.stroke(); moon(.95, .1); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill();
    if (!full) for (const q of [-w, w]) { const s = bitS('knight'), z = 26 * u + 8; c.drawImage(s.c, Math.cos(q) * rr - z / 2, Math.sin(q) * rr - z / 2, z, z); } c.restore();
  }
  /** 굵은 광선: 바깥 빛 → 색 → 흰 심 + 흐르는 결 + 입구의 빛 */
  function beam(k, x, y, a, len, w, u, t, al) {
    const H = HUE[k], c = ctx(), z = w * Math.min(1, u * 1.8); c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = al; const gr = c.createLinearGradient(0, -z * 1.5, 0, z * 1.5); gr.addColorStop(0, rgba(H[0], 0)); gr.addColorStop(.24, rgba(H[0], .5)); gr.addColorStop(.4, H[1]); gr.addColorStop(.5, '#FFFFFF'); gr.addColorStop(.6, H[1]); gr.addColorStop(.76, rgba(H[0], .5)); gr.addColorStop(1, rgba(H[0], 0)); c.fillStyle = gr; c.fillRect(6, -z * 1.5, len, z * 3);
    c.lineWidth = 2.4; c.strokeStyle = rgba(H[2], .75); c.beginPath(); for (const s of [-1, 1]) { c.moveTo(6, s * z * .78); for (let i = 1; i <= 16; i++) c.lineTo(6 + len * i / 16, s * z * (.78 + .13 * Math.sin(i * 1.9 + t * 46))); } c.stroke(); c.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) { const q = (i / 6 + t * 2.6) % 1; c.fillRect(q * len, (i % 3 - 1) * z * .42, 42, 2.6); } c.restore(); glow(k, x + Math.cos(a) * 12, y + Math.sin(a) * 12, z * 1.8, al);
  }
  /** 가는 광선 */
  function ray(k, x, y, a, len, w, al) { const H = HUE[k], c = ctx(), x1 = x + Math.cos(a) * len, y1 = y + Math.sin(a) * len; c.globalAlpha = al * .5; c.lineWidth = w * 3.4; c.strokeStyle = H[0]; c.beginPath(); c.moveTo(x, y); c.lineTo(x1, y1); c.stroke(); c.globalAlpha = al; c.lineWidth = w * 1.5; c.strokeStyle = H[1]; c.stroke(); c.lineWidth = w * .6; c.strokeStyle = '#fff'; c.stroke(); c.globalAlpha = 1; glow(k, x1, y1, w * 3.4, al); }
  /** 번개: 번지는 빛 + 색 줄기 + 흰 심 + 곁가지 */
  function bolts(L, col) {
    const c = ctx(); for (let q = 0; q < 3; q++) for (const o of L) { const H = HUE[col(o.src)], u = o.l / o.m, p = o.p; c.globalAlpha = q ? Math.min(1, u * 1.6) : u * .42; c.lineWidth = q === 0 ? o.w * 3.6 * u + 5 : q === 1 ? o.w * u + 2.2 : o.w * .42 * u + .7; c.strokeStyle = q === 0 ? H[0] : q === 1 ? H[1] : '#FFFFFF'; c.beginPath(); c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (q === 1) for (let i = 4; i < p.length - 2; i += 6) { c.moveTo(p[i], p[i + 1]); const s = (i * 7 % 5 - 2) * 6; c.lineTo(p[i] + s, p[i + 1] + 11); c.lineTo(p[i] + s * 1.9, p[i + 1] + 17); } c.stroke(); }
    for (const o of L) { const n = o.p.length; glow(col(o.src), o.p[n - 2], o.p[n - 1], 13 + o.w * 2.2, o.l / o.m); } c.globalAlpha = 1;
  }
  /** 떨어지는 불덩이의 꼬리 */
  const fall = (k, x, y, h, dx, z) => { tail(k, x + dx, y - h, Math.atan2(h, -dx) , 78 * z, 34 * z, .95); glow(k, x + dx, y - h, 26 * z, .9); const c = ctx(); c.globalAlpha = Math.max(0, 1 - h / 420) * .5; c.fillStyle = HUE[k][2]; c.beginPath(); c.ellipse(x, y, 26 * z, 11 * z, 0, 0, TAU); c.fill(); c.globalAlpha = 1; };
  /** 보스의 기운: 도는 고리와 뒤쪽 빛살. act 가 오르면 붉게 타오른다 */
  function aura(x, y, r, col, act, t) {
    const c = ctx(), hot = act > 1 ? '#FF3B22' : act > 0 ? '#FF8A2E' : col; haze(hot, x, y + r * .2, r * (2.3 + .12 * Math.sin(t * 3)), .95);
    c.save(); c.translate(x, y); c.rotate(t * .35); c.globalAlpha = .5; c.fillStyle = hot; const n = 10; for (let i = 0; i < n; i++) { c.rotate(TAU / n); const q = r * (1.62 + .14 * Math.sin(t * 4 + i * 1.7)); c.beginPath(); c.moveTo(r * .9, -r * .12); c.lineTo(q, 0); c.lineTo(r * .9, r * .12); c.fill(); } c.restore();
    c.save(); c.translate(x, y + r * .82); c.scale(1, .42); c.rotate(-t * .7); c.globalAlpha = .85; c.lineWidth = 5; c.strokeStyle = hot; c.setLineDash([26, 14]); c.beginPath(); c.arc(0, 0, r * 1.42, 0, TAU); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = '#FFF6E0'; c.setLineDash([6, 18]); c.beginPath(); c.arc(0, 0, r * 1.24, 0, TAU); c.stroke(); c.setLineDash([]); c.restore(); c.globalAlpha = 1;
    if (R() < .3 * dens()) put(top, { k: 'bit', c: act > 0 ? 'foe' : 'magic', x: x + rnd(-r, r), y: y + r * .8, vx: rnd(-14, 14), vy: rnd(-120, -60), g: -40, l: rnd(.6, 1.1), a: 0, va: rnd(-1, 1), r: rnd(.4, .85) });
  }
  /** 적 총알: 흰 테로 또렷하게, 안쪽은 보스마다 다른 모양 */
  const SHAPE = ['orb', 'spike', 'star', 'gem'];
  const shotS = (c, s) => mk('e' + c + s, 40, 40, g => { const f = q => { g.beginPath(); if (s === 'orb') g.arc(0, 0, 9 * q, 0, TAU); else if (s === 'gem') { g.moveTo(0, -11 * q); g.lineTo(9 * q, 0); g.lineTo(0, 11 * q); g.lineTo(-9 * q, 0); g.closePath(); } else { const n = s === 'star' ? 5 : 8; for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n, r = (i & 1 ? (s === 'star' ? 5.4 : 7) : 11) * q; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); } }; const r = g.createRadialGradient(0, 0, 4, 0, 0, 20); r.addColorStop(0, rgba(c, .75)); r.addColorStop(1, rgba(c, 0)); g.fillStyle = r; g.fillRect(-20, -20, 40, 40); f(1.22); g.fillStyle = '#FFFCF4'; g.fill(); f(1); g.fillStyle = c; g.fill(); g.lineWidth = 2; g.strokeStyle = '#5A120C'; g.stroke(); g.beginPath(); g.arc(-2, -2.6, 3.2, 0, TAU); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); });
  const foeShot = (x, y, vx, vy, c, i, t, z = 1) => { const s = shotS(c, SHAPE[i & 3]); at(s, x - vx * .035, y - vy * .035, 26 * z, 26 * z); at(s, x, y, 40 * z, 40 * z, i & 3 ? t * 4 : 0); };
  /** 위험 구역: 차오르는 원 + 빗금 + 깜빡이는 테 */
  function danger(x, y, r, u, dark, t) { const c = ctx(), g = c.createRadialGradient(x, y, r * .15, x, y, r); g.addColorStop(0, dark ? 'rgba(255,96,60,.2)' : 'rgba(240,72,40,.1)'); g.addColorStop(1, dark ? 'rgba(255,72,40,.6)' : 'rgba(228,56,30,.44)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.fillStyle = 'rgba(228,40,24,.36)'; c.beginPath(); c.arc(x, y, r * u, 0, TAU); c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,246,224,' + (.5 + .4 * Math.sin(t * (8 + u * 26))) + ')'; c.setLineDash([12, 8]); c.lineDashOffset = -t * 46; c.beginPath(); c.arc(x, y, r * .86, 0, TAU); c.stroke(); c.setLineDash([]); }
  return { step, clear, ground: v => paint(low, v), over: v => paint(top, v), glow, haze, tail, slash, beam, ray, bolts, fall, aura, foeShot, danger, boom, cast, learn, bits, streak, smoke, flare, crack, rune, pillar, wave, count: () => top.length + low.length };
}
