// 전장 렌더러(Canvas2D) + 카메라 입력. 게임 판정은 하지 않는다(표시·보간만).
import { gesture, toWorld, clamp, ZOOM_MIN, ZOOM_MAX } from '../../shared/camera.js?v=p2-9';

const TAU = Math.PI * 2, INK = '#3a2a1c';
export const ME = { x: 168, y: 247 }, FORT = { x: 55, y: 263 };

export function createField(canvas, { onTap, reduced, antArt }) {
  const ctx = canvas.getContext('2d');
  let c = ctx, W = 400, H = 400, dpr = 1, fit = 1, t = 0, shake = 0, impact = 0;
  const cam = { x: 200, y: 215, z: 1 };
  const pool = Array.from({ length: 280 }, () => ({ life: 0 }));
  let at = 0, seed = 7792;
  const pr = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  // ── 도형 도우미
  const paint = (f, s, l = 2) => { if (f) { c.fillStyle = f; c.fill(); } if (s) { c.strokeStyle = s; c.lineWidth = l; c.stroke(); } };
  const box = (x, y, w, h, r, f, s, l) => { c.beginPath(); c.roundRect(x, y, w, h, r); paint(f, s, l); };
  const oval = (x, y, w, h, f, s, l) => { c.beginPath(); c.ellipse(x, y, w, h, 0, 0, TAU); paint(f, s, l); };
  const poly = (a, f, s, l) => { c.beginPath(); c.moveTo(a[0], a[1]); for (let i = 2; i < a.length; i += 2) c.lineTo(a[i], a[i + 1]); if (f) c.closePath(); paint(f, s, l); };
  const txt = (str, x, y, n, col, st, l = 3) => { c.font = '900 ' + n + 'px Pretendard,-apple-system,"Noto Sans CJK KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; if (st) { c.strokeStyle = st; c.lineWidth = l; c.strokeText(str, x, y); } c.fillStyle = col; c.fillText(str, x, y); };
  const local = (x, y, s = 1) => { c.save(); c.translate(x, y); c.scale(s, s); };
  const end = () => c.restore();
  const grad = (y, h, a, b) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const star = (x, y, n, col) => poly([x, y - n, x + n * .25, y - .22 * n, x + n * .75, y, x + n * .25, y + .22 * n, x, y + n, x - n * .25, y + .22 * n, x - .75 * n, y, x - .25 * n, y - .22 * n], col);

  function tree(x, y, s) { local(x, y, s); oval(1, 0, 21, 6, '#4a7a4f50'); box(-4, -32, 9, 32, 4, '#a87144', '#754f40'); oval(0, -35, 20, 23, '#3aa06d', '#2b7656'); oval(-4, -41, 16, 16, '#74c95c'); oval(-9, -47, 9, 7, '#a9de5c'); end(); }

  // 개미굴 요새: 지상 성벽(존버) · 중간 망루(단타) · 꼭대기 전광판(코일)
  function fortress(x, y, units) {
    local(x, y, .92); const trim = '#6b3f22';
    oval(0, 4, 56, 12, '#7a4a2255');
    poly([-55, 6, -48, -48, -22, -74, 22, -74, 48, -48, 55, 6], '#c98d55', trim, 3);         // 흙 둔덕
    poly([-44, 2, -38, -42, -18, -62, 18, -62, 38, -42, 44, 2], '#e0a86a');
    for (let i = 0; i < 9; i++) oval(-36 + i * 9, -8 - (i % 3) * 14, 3, 2, '#b87a44');
    box(-15, -32, 30, 36, 14, '#5a3518', trim, 3); box(-10, -26, 20, 30, 10, '#2c1a0c');   // 굴 입구
    // 지상 성벽
    box(-52, -14, 104, 18, 5, '#b9a58f', trim, 2.5); for (let i = -46; i < 48; i += 13) box(i, -20, 9, 8, 2, '#d7c6b0', trim, 1.6);
    if (units.B) { local(-30, -12, .5); shieldIcon(); end(); }
    // 망루
    box(-30, -96, 60, 24, 6, '#9b6a3e', trim, 2.5); box(-24, -92, 48, 16, 4, '#c08a55');
    if (units.A) { local(0, -84, .45); boltIcon(); end(); }
    // 전광판
    poly([0, -96, 0, -112], null, trim, 4);
    box(-34, -142, 68, 32, 6, '#1f1a2b', trim, 3);
    const glow = units.coil ? 1 : .35; c.globalAlpha = glow;
    const ys = [-118, -123, -121, -128, -126, -133];
    for (let i = 0; i < 6; i++) { const up = i % 3 !== 1; box(-27 + i * 10, Math.min(ys[i], ys[i] + 4) - 2, 6, 9, 1, up ? '#ff5a68' : '#5b8dff'); }
    c.globalAlpha = 1; poly([-29, -120, -18, -125, -8, -123, 3, -130, 13, -128, 27, -136], null, '#ffd84a', 2);
    end();
  }
  function boltIcon() { poly([6, -30, -12, -6, -2, -6, -6, 12, 14, -12, 2, -12, 8, -30], '#ffc83d', '#7a3e10', 3); }
  function shieldIcon() { poly([0, -24, 18, -18, 16, 0, 0, 14, -16, 0, -18, -18], '#6ec3ff', '#1f4a7a', 3); }

  const back = document.createElement('canvas'); back.width = 2400; back.height = 2000;
  function background() {
    c = back.getContext('2d'); c.scale(2, 2); c.translate(400, 300); c.lineJoin = c.lineCap = 'round';
    box(-400, -300, 1200, 520, 0, grad(-30, 205, '#79cdf6', '#fff1d6'));
    for (const [x, y, s] of [[-110, 90, 1.4], [17, 60, 1.1], [98, 92, .66], [308, 60, 1], [408, 96, .9], [605, 35, 1.5]]) { local(x, y, s); for (const [u, v, r] of [[-20, 1, 12], [0, -8, 21], [20, 0, 12], [32, 5, 6]]) oval(u, v, r, r, '#ffffffe0'); box(-30, 2, 67, 9, 6, '#fffffff2'); end(); }
    // 먼 도시와 거대 시세 전광판
    for (let k = 0; k < 2; k++) for (let x = -380; x < 800;) { const w = 20 + pr() * 38, h = 21 + pr() * (k ? 52 : 73), y = 168 - h, co = k ? '#c9a3b8' : '#e2c2cc'; box(x, y, w, h, 4, co); for (let i = x + 5; i < x + w - 6; i += 8) for (let j = y + 6; j < 165; j += 11) box(i, j, 4, 6, 1, pr() > .6 ? '#fff1b0' : '#fbe6ee'); x += w + 4; }
    local(250, 70, 1); box(-70, -40, 140, 70, 8, '#2b2118', '#5a3d2a', 3); box(-62, -32, 124, 54, 4, '#1a1420');
    const cs = [8, 2, 10, 6, 14, 11, 18, 15, 24, 20, 28, 34]; for (let i = 0; i < 12; i++) { const up = i % 4 !== 2; box(-56 + i * 10, 8 - cs[i], 6, 12, 1, up ? '#ff5a68' : '#5b8dff'); }
    poly([-58, 10, -40, 2, -20, -4, 0, -8, 20, -16, 40, -22, 58, -30], null, '#ffd84a', 2.4); box(-8, 30, 16, 40, 2, '#5a3d2a'); end();
    for (let x = -300; x < 720; x += 24) oval(x, 165, 28, 12 + pr() * 16, '#4aa46d');
    box(-400, 166, 1200, 540, 0, grad(160, 270, '#b6e27e', '#8fcf6f'));
    for (let x = -330; x < 740; x += 85) tree(x, 182, .72 + pr() * .28);
    for (let i = 0; i < 900; i++) { const x = -320 + pr() * 1050, y = 178 + pr() * 425; box(x, y, pr() * 7 + 1, 2, 1, pr() > .45 ? '#7cc06a' : '#cfe985'); if (i % 9 === 0) { oval(x, y, 2.9, 2.7, '#fff9cc'); oval(x, y, 1.3, 1.4, '#f7b523'); } }
    // 흙길(전선)
    for (let x = -360; x < 770; x += 48) { box(x, 193, 48, 112, 6, '#e3b77a', '#cf9d62', 1.4); box(x + 1, 197, 46, 101, 5, '#f4d29c'); }
    for (let y = 0; y < 4; y++) for (let x = -350 - (y % 2) * 29; x < 780; x += 59) { box(x, 200 + y * 24, 58, 23, 5, pr() > .5 ? '#f6d8a3' : '#f2d097', '#e4bd82', 1); if (pr() > .55) oval(x + 36, 217 + y * 24, 3, 1.4, '#d8a96a'); }
    for (let x = -330; x < 740; x += 28) { box(x, 299, 28, 10, 3, '#b9906f', '#937a5a', 1.3); box(x + 1, 298, 26, 7, 2, '#fff0c2'); }
    for (let x = -280; x < 770; x += 98) { if (x > 65 && x < 355) continue; tree(x, 342, .81 + pr() * .35); }
    box(-400, 360, 1200, 260, 0, grad(360, 120, '#9fd07a', '#7dbf6a'));
    c = ctx;
  }

  const hat = ['#ffc83d', '#ff7b7b', '#5ad3a9'];
  function ant(x, y, s, k, bob, dir = 1, hatCol) {
    const im = antArt && antArt(k); if (im) { local(x, y, s); c.scale(dir, 1); oval(0, 0, 20, 5, '#5b423652'); c.drawImage(im, -44, -80 + (bob || 0) * .6, 88, 88); end(); return; }   // 합친 판: 러시 주인공과 같은 개미
    local(x, y, s); c.scale(dir, 1); const h = hatCol || hat[k], dark = '#2a1d14'; oval(0, 0, 20, 5, '#5b423652');
    for (const i of [-1, 1]) { poly([i * 6, -12, i * 9, -4 + Math.max(0, bob * i)], null, dark, 5); oval(i * 9, -2 + Math.min(0, bob * i), 6, 3.5, dark); }
    c.translate(0, bob); oval(-13, -16, 10, 9, '#7a4a2a', dark, 2.3); oval(0, -16, 11, 13, h, dark, 2.3);
    for (const i of [-1, 1]) { oval(i * 11, -14, 4.5, 5, '#8a5634', dark, 2); poly([i * 9, -45, i * 16, -60], null, dark, 3); oval(i * 16, -60, 3.6, 3.6, dark); }
    oval(0, -35, 20, 17, '#8a5634', dark, 2.5); oval(2, -32, 17, 12, '#6b3f22');
    for (const i of [-1, 1]) { oval(i * 7 + 3, -34, 4, 6, '#fff'); oval(i * 7 + 4, -33, 2.3, 4, dark); oval(i * 7 + 5, -35, 1.2, 1.4, '#fff'); oval(i * 12 + 2, -27, 3, 1.5, '#ff9a8f'); }
    poly([0, -28, 3, -26, 6, -28], null, '#fff4d7', 1.3);
    c.beginPath(); c.arc(0, -45, 18, Math.PI, TAU); paint(h, dark, 2.4); box(-20, -48, 43, 7, 3, h, dark, 2); oval(-11, -53, 4, 2, '#ffffff88'); end();
  }
  // 곰: 둥글고 심술궂은 하락장 곰(파랑 기운). 보스는 왕관과 빨간 띠
  function bear(x, y, s, boss, flash) {
    local(x, y, s); oval(0, 1, 22, 5, '#5a3a2a40'); c.translate(0, -Math.abs(Math.sin(t * 6 + x * .01)) * 4);
    const d = '#2c2638', fur = flash ? '#fff4c2' : boss ? '#7a6a9e' : '#8fa3c8', belly = flash ? '#fffbe5' : '#e8eefb';
    oval(-10, -3, 7, 5, d); oval(10, -3, 7, 5, d);
    oval(-14, -38, 8, 8, fur, d, 2); oval(14, -38, 8, 8, fur, d, 2); oval(-14, -38, 4, 4, '#c9b6e0');  oval(14, -38, 4, 4, '#c9b6e0');
    oval(0, -20, 21, 20, fur, d, 2.5); oval(0, -14, 12, 9, belly, d, 1.5);
    for (const j of [-1, 1]) { oval(j * 8, -25, 3.2, 3.6, d); oval(j * 8 + .8, -26, 1, 1.1, '#fff'); poly([j * 13, -32, j * 4, -28], null, d, 3); }
    oval(0, -18, 4, 3, d); poly([-5, -12, 0, -14, 5, -12], null, d, 1.8);
    if (boss) { box(-20, -36, 40, 6, 3, '#e5384b', d, 1.6); poly([-12, -44, -14, -58, -5, -50, 0, -61, 5, -50, 14, -58, 12, -44], '#ffc83d', d, 2); }
    end();
  }
  function nameTag(x, y, str, mine) { c.font = '900 10.5px Pretendard,sans-serif'; const w = c.measureText(str).width + 16; box(x - w / 2, y, w, 19, 8, mine ? '#2b2118ed' : '#fffdf7ed', mine ? '#ffd84a' : '#8a6a4a80', 1.4); txt(str, x, y + 9.5, 10.5, mine ? '#ffe38a' : INK); }
  function hpbar(x, y, w, v, co) { box(x - w / 2, y, w, 7, 4, '#3a2a1c'); if (v > 0) box(x - w / 2 + 1.5, y + 1.5, (w - 3) * v, 4, 2, co); }

  // ── 연출 풀
  const WORDS = new Set(['word']);
  function fx(type, x, y, life, label = '', co = '#ffdd5c', dx = 0, dy = 0) { if (WORDS.has(type)) for (const a of pool) if (a.type === 'word' && a.life > 0 && Math.abs(a.x - x) < 90) a.life = 0; const f = pool[at++ % pool.length]; Object.assign(f, { type, x, y, life, total: life, label, co, dx, dy }); }
  function strike(x, y, dmg, crit, bolt) {
    if (bolt) fx('bolt', x, y, .45);
    if (crit) for (const a of pool) if ((a.type === 'dmg' || a.type === 'crit') && a.life > 0) a.life = 0;
    fx(crit ? 'crit' : 'dmg', x + (crit ? -16 : 0), y - (crit ? 38 : 20), .92, (crit ? '★ ' : '') + dmg, crit ? '#ffdf43' : '#fff');
    for (let i = 0; i < (reduced ? 2 : crit ? 14 : 6); i++) { const a = Math.random() * TAU, r = 20 + Math.random() * 30; fx('star', x, y, .32 + Math.random() * .23, '', i % 2 ? '#fffdd1' : '#ffc332', Math.cos(a) * r, Math.sin(a) * r - 20); }
    impact = .14; if (crit && !reduced) shake = .11;
  }
  let meNow = { ...ME };
  function coin(g) { fx('coin', meNow.x - 20, meNow.y - 74, .8, '+' + g + ' G', '#ffe573'); }
  function seedFx(label) { fx('coin', meNow.x + 26, meNow.y - 92, 1.6, label, '#7dffb0'); }
  function burst() { for (let i = 0; i < (reduced ? 10 : 55); i++) fx('star', 198, 215, 1 + Math.random() * .6, '', ['#ffcf33', '#ff6b7b', '#7fd7ff'][i % 3], Math.random() * 350 - 175, Math.random() * 220 - 130); }
  function drawFX(dt) {
    for (const f of pool) {
      if (f.life <= 0) continue; const u = 1 - f.life / f.total; f.life -= dt;
      local(f.x + f.dx * u, f.y + f.dy * u); c.globalAlpha = Math.min(1, (1 - u) * 3);
      if (f.type === 'bolt') { const p = [-32, -153, -15, -123, -28, -107, 5, -72, -14, -59, 6, -28, -3, -24, 0, 0]; c.shadowBlur = 12; c.shadowColor = '#ffd84a'; poly(p, null, '#e58a00', 11); poly(p, null, '#ffe680', 7); poly(p, null, '#fff', 3); oval(0, 0, 9 + u * 38, 5 + u * 8, null, '#fff3b0', 4); }
      else if (BFX[f.type]) BFX[f.type](u, f);
      else if (f.type === 'star') star(0, 20 * u * u, 5 * (1 - u) + 1, f.co);
      else { const z = f.type === 'crit' ? 22 : f.type === 'coin' ? 15 : 16; const k = 1 + .15 * Math.sin(u * TAU); c.scale(k, k); txt(f.label, 0, -u * 33, z, f.co, '#3a2a1c', 3.7); }
      end();
    }
  }

  // ── 전투판(v2): 쏟아지는 몬스터·스킬 연출
  const X0 = 108, X1 = 376, wx = x => X0 + (X1 - X0) * x, laneY = id => 214 + (id * 37 % 80), seenM = new Map(); let flash = 0, flashCo = '#fff', feverT = 0;
  const eyes = (d, ex, ey, r = 3.2, mad = 1) => { for (const j of [-1, 1]) { oval(j * ex, ey, r + 1.4, r + 1.8, '#fff'); oval(j * ex - .8, ey + .5, r * .62, r * .8, d); if (mad) poly([j * (ex + 4), ey - 7, j * (ex - 4), ey - 4], null, d, 2.4); } };
  const MOB = {
    cub(w) { oval(-9, -3, 6, 5, w.d); oval(9, -3, 6, 5, w.d); oval(-13, -35, 7, 7, w.f('#8fa3c8'), w.d, 2); oval(13, -35, 7, 7, w.f('#8fa3c8'), w.d, 2); oval(0, -19, 19, 18, w.f('#8fa3c8'), w.d, 2.4); oval(0, -12, 11, 8, '#e8eefb'); eyes(w.d, 7, -24); oval(0, -17, 3.6, 2.6, w.d); },
    fox(w) { c.rotate(-.1); poly([12, -12, 34, -26, 30, -6], w.f('#ff9d45'), w.d, 2.2); poly([28, -24, 34, -26, 32, -15], '#fff'); oval(4, -11, 15, 9, w.f('#ff9d45'), w.d, 2.2); poly([-17, -28, -18, -42, -7, -33], w.f('#ff9d45'), w.d, 2); poly([1, -31, 7, -42, 9, -26], w.f('#ff9d45'), w.d, 2); oval(-4, -22, 14, 12, w.f('#ff9d45'), w.d, 2.2); poly([-18, -21, -26, -14, -10, -13], '#fff', w.d, 1.6); eyes(w.d, 5, -24, 2.6); for (const j of [-6, 4, 12]) poly([j, -4, j - 5 + Math.sin(t * 26 + j) * 5, 2], null, w.d, 3.4); },
    slime(w) { const q = 1 + Math.sin(t * 9 + w.id) * .12; c.scale(1 / q, q); c.beginPath(); c.moveTo(-20, 0); c.quadraticCurveTo(-21, -32, 0, -33); c.quadraticCurveTo(21, -32, 20, 0); c.closePath(); paint(w.f('#ff6f8d'), w.d, 2.4); oval(-9, -24, 5, 4, '#ffffffaa'); eyes(w.d, 7, -16, 3, 0); poly([-5, -7, 0, -9, 5, -7], null, w.d, 2); },
    bat(w) { c.translate(0, -30 + Math.sin(t * 8 + w.id) * 5); const q = Math.sin(t * 22 + w.id) * 12; for (const j of [-1, 1]) poly([j * 8, -18, j * 34, -32 + q, j * 28, -16 + q * .4, j * 20, -10 + q * .3, j * 9, -8], w.f('#7a55b8'), w.d, 2.2); oval(0, -15, 12, 12, w.f('#9871d6'), w.d, 2.2); poly([-9, -23, -10, -34, -2, -26], w.f('#9871d6'), w.d, 1.8); poly([9, -23, 10, -34, 2, -26], w.f('#9871d6'), w.d, 1.8); eyes(w.d, 5, -17, 2.7); poly([-4, -9, -2, -5, 0, -9, 2, -5, 4, -9], '#fff'); },
    tank(w) { c.scale(1.3, 1.3); MOB.cub({ ...w, f: () => w.f('#6d7f9c') }); box(-20, -46, 40, 13, 5, w.f('#c5ccd6'), w.d, 2.2); box(-15, -16, 30, 13, 4, w.f('#c5ccd6'), w.d, 2); poly([-3, -14, 4, -10, -3, -5], '#e5384b'); },
    mole(w) { oval(0, 0, 24, 8, '#9a6b3e', '#6b4226', 2); c.save(); c.translate(0, Math.sin(t * 11 + w.id) * 4); oval(0, -14, 15, 16, w.f('#8a6450'), w.d, 2.2); box(-13, -34, 26, 10, 5, '#ffd23e', w.d, 2); oval(0, -14, 4.6, 3.6, '#ff8fa3', w.d, 1.6); eyes(w.d, 6, -20, 2.2, 0); for (const j of [-1, 1]) poly([j * 13, -9, j * 23, -15, j * 20, -5], '#ffe3cf', w.d, 1.8); c.restore(); oval(0, 3, 24, 6, '#b88350'); },
    robot(w) { for (const j of [-9, 9]) box(j - 4, -8, 8, 9, 2, '#5b6776', w.d, 1.8); box(-17, -30, 34, 24, 5, w.f('#a9bccd'), w.d, 2.3); box(-13, -49, 26, 18, 6, w.f('#cfdbe6'), w.d, 2.3); poly([0, -49, 0, -57], null, w.d, 2.4); oval(0, -59, 3.6, 3.6, '#e5384b', w.d, 1.5); box(-9, -44, 18, 8, 3, '#1c2836'); box(-7 + Math.sin(t * 5) * 3, -42, 6, 4, 1, '#ff4d5e'); poly([-9, -14, -3, -19, 2, -15, 9, -24], null, '#2a62d8', 2.4); },
    ghost(w) { c.translate(0, -8 + Math.sin(t * 5 + w.id) * 4); c.globalAlpha *= .85; c.beginPath(); c.moveTo(-17, 0); c.lineTo(-17, -22); c.arc(0, -22, 17, Math.PI, TAU); c.lineTo(17, 0); for (let i = 0; i < 4; i++) c.lineTo(17 - (i + .5) * 8.5, i % 2 ? 0 : -6); c.closePath(); paint(w.f('#eef4ff'), w.d, 2.2); eyes(w.d, 6, -22, 3.4, 0); oval(0, -11, 4, 5, w.d); },
    boss(w) {
      if (w.boss === 'short') { c.scale(2, 2); c.translate(0, 16); MOB.bat(w); c.translate(0, -30); crown(); return; }
      if (w.boss === 'rate') { c.scale(1.5, 1.5); for (const j of [-1, 1]) oval(j * 28, -24 + Math.sin(t * 4 + j) * 4, 10, 13, w.f('#8c8f9d'), w.d, 2.4); box(-22, -52, 44, 50, 9, w.f('#a8abb8'), w.d, 2.8); eyes(w.d, 9, -38, 4); txt('%', 0, -15, 24, '#e5384b', '#fff', 4); c.translate(0, -10); crown(); return; }
      if (w.boss === 'margin') { c.scale(1.45, 1.45); poly([-24, 0, -18, -44, 0, -60, 18, -44, 24, 0], w.f('#3b2b52'), w.d, 2.8); oval(0, -40, 13, 12, '#17101f'); for (const j of [-1, 1]) oval(j * 5, -41, 3, 2.4, '#ff4d5e'); poly([-28, 4, -28, -62], null, '#7a5230', 4); poly([-28, -62, -52, -58, -44, -46, -30, -52], w.f('#dfe6ef'), w.d, 2); txt('CALL', 2, -14, 12, '#ffdf5c', '#3b2b52', 3); c.translate(0, -12); crown(); return; }
      c.scale(1.75, 1.75); MOB.cub({ ...w, f: () => w.f('#7a6a9e') }); poly([-14, -5, 14, -5], null, '#e5384b', 5); c.translate(0, 6); crown();
    },
  };
  function crown() { poly([-13, -46, -15, -62, -6, -54, 0, -65, 6, -54, 15, -62, 13, -46], '#ffc83d', '#2c2638', 2); }
  const BFX = {
    orb(u, f) { oval(0, 0, 5, 5, f.co, '#fff', 2); poly([-f.dx * .06, -f.dy * .06, 0, 0], null, f.co, 4); },
    puff(u) { c.globalAlpha = 1 - u; for (let i = 0; i < 5; i++) { const a = i * 1.26; oval(Math.cos(a) * 20 * u, -14 + Math.sin(a) * 15 * u, 8 * (1 - u) + 2, 8 * (1 - u) + 2, '#fff'); } },
    flame(u, f) { const h = 95 * Math.sin(Math.min(1, u * 1.5) * Math.PI); for (const [w, co] of [[17, '#ff5a2a'], [11, '#ffae2e'], [5, '#fff3b0']]) { c.beginPath(); c.moveTo(-w, 4); c.quadraticCurveTo(-w * 1.2 + Math.sin(t * 30 + f.x) * 5, -h * .5, 0, -h); c.quadraticCurveTo(w * 1.2 + Math.sin(t * 27 + f.x) * 5, -h * .5, w, 4); paint(co); } },
    ice(u) { c.globalAlpha = Math.min(1, (1 - u) * 2.5); const k = Math.min(1, u * 9); for (const [x, h, r] of [[-11, 26, -.3], [0, 44, 0], [11, 30, .32]]) { c.save(); c.translate(x, 4); c.rotate(r); poly([-7 * k, 0, 0, -h * k, 7 * k, 0], '#aee9ffd8', '#fff', 2); c.restore(); } },
    runner(u, f) { ant(0, 0, .42, f.label | 0, Math.sin(t * 40 + f.x) * 5); },
    rocket(u) { if (u < .55) { const k = u / .55; c.translate((1 - k) * -170, (1 - k) * -250); c.rotate(.6); oval(0, -14, 11, 27, '#fff', INK, 2.6); poly([-10, -30, 0, -48, 10, -30], '#e5384b', INK, 2.4); oval(0, -18, 5, 5, '#6ec3ff', INK, 2); for (const j of [-1, 1]) poly([j * 9, 2, j * 19, 14, j * 7, 10], '#e5384b', INK, 2); poly([-6, 12, 0, 34 + Math.sin(t * 60) * 8, 6, 12], '#ffb52e'); } else { const k = (u - .55) / .45; c.globalAlpha = 1 - k; oval(0, -6, 175 * k, 88 * k, '#fff3b055', '#ffb52e', 10 * (1 - k) + 1); oval(0, -6, 110 * k, 60 * k, '#ff7a2e77'); } },
    word(u, f) { const k = u < .15 ? u / .15 * 1.25 : 1.25 - Math.min(.25, (u - .15) * 2); c.globalAlpha = Math.min(1, (1 - u) * 4); c.scale(k, k); txt(f.label, 0, 0, f.k || 26, f.co, '#3a2a1c', 6); },
  };
  function shot(from, m, co) { const y = laneY(m.id) - 18 - (m.fly ? 26 : 0), x = wx(m.x); fx('orb', from[0], from[1], .13, '', co, x - from[0], y - from[1]); }
  /** 규칙이 돌려준 사건을 그림으로. 표시 전용 */
  let shotN = 0;
  function act(e, m) {
    const y = m ? laneY(m.id) : 250, x = e.x != null ? wx(e.x) : 200;
    if (e.type === 'hit') {
      const st = seenM.get(e.id); if (st) st.hurt = .1;
      if (e.by === 'shot') { shotN++; const src = [[meNow.x + 14, meNow.y - 26], [204, 194], [210, 280]][shotN % 3]; shot(src, { id: e.id, x: e.x }, ['#ffe066', '#ffb000', '#6ec3ff'][shotN % 3]); }
      if (e.crit || e.by !== 'shot' || shotN % 3 === 0) fx(e.crit ? 'crit' : 'dmg', x + (Math.random() * 16 - 8), laneY(e.id) - 34, e.crit ? .7 : .5, e.label, e.crit ? '#ffdf43' : e.by !== 'shot' ? '#ffc9a3' : '#fff');
    }
    if (e.type === 'kill') { fx('puff', x, laneY(e.id), .3); if (e.mob === 'boss') { flash = .3; flashCo = '#fff7d6'; if (!reduced) shake = .5; for (let i = 0; i < 34; i++) fx('star', x, laneY(e.id) - 30, .9 + Math.random() * .5, '', ['#ffcf33', '#ff6b7b', '#7fd7ff', '#7dffb0'][i % 4], Math.random() * 300 - 150, Math.random() * 190 - 130); fx('word', 235, 170, 1.3, '보스 격파!', '#ffe14d'); } else for (let i = 0; i < 4; i++) fx('star', x, laneY(e.id) - 14, .35, '', '#ffd84a', Math.random() * 60 - 30, Math.random() * -40); }
    if (e.type === 'leak') { fx('word', FORT.x + 30, FORT.y - 40, .7, '-' + e.loss, '#ff5a68'); if (!reduced) shake = Math.max(shake, .16); }
    if (e.type === 'spawn' && e.mob === 'boss') fx('word', 235, 165, 1.5, e.label, '#ff5a68');
    if (e.type === 'fever') { fx('word', 235, 175, 1.2, '피버!', '#ff9a1f'); flash = .22; flashCo = '#ffcf33'; }
    if (e.type === 'win') fx('word', 235, 175, .55, '돌파!', '#7dffb0');
    if (e.type === 'lose') fx('word', 235, 175, 1, '후퇴!', '#ff8a8a');
    if (e.type === 'skill') {
      const xs = e.xs.map((v, i) => [wx(v), laneY(e.ids[i])]);
      if (e.tap) { flash = .1; flashCo = '#fff'; }
      if (e.key === 'bolt') { for (const [a, b] of xs) fx('bolt', a, b, .4); if (!reduced) shake = Math.max(shake, .14); }
      if (e.key === 'fire') for (const [a, b] of xs) fx('flame', a, b, .55);
      if (e.key === 'ice') { for (const [a, b] of xs) fx('ice', a, b, 1.7); flash = .16; flashCo = '#bfeeff'; }
      if (e.key === 'swarm') for (let i = 0; i < 16; i++) fx('runner', 70 - Math.random() * 90, 206 + i * 6.2, .75 + Math.random() * .25, i % 3, '', 420, 0);
      if (e.key === 'rocket') { fx('rocket', xs.reduce((a, q) => a + q[0], 0) / xs.length, 262, .95); setTimeout(() => { flash = .2; flashCo = '#ffe7b0'; if (!reduced) shake = .4; }, 520); }
    }
  }
  function battle(dt, v) {
    feverT += ((v.fever ? 1 : 0) - feverT) * Math.min(1, dt * 6);
    if (feverT > .02) { c.globalAlpha = feverT * .42; box(-400, 190, 1200, 118, 0, '#ff9a1f'); if (!reduced) for (let i = 0; i < 12; i++) { const x = 420 - ((t * 900 + i * 83) % 560); box(x, 198 + i * 9, 70, 3, 2, '#fff6c2'); } c.globalAlpha = 1; }
    fortress(FORT.x, FORT.y, v.units); hpbar(FORT.x, FORT.y + 12, 76, v.baseHp / 100, v.baseHp > 50 ? '#3fd47a' : v.baseHp > 20 ? '#ffb340' : '#ff5a5a'); txt('요새 ' + Math.ceil(v.baseHp) + '%', FORT.x, FORT.y + 28, 11, '#fff', '#3a2a1c', 3);
    if (v.guest) guestDraw(v.guest);
    const M = v.me || ME, atkBob = reduced ? 0 : Math.sin(t * (v.fever ? 30 : 16)) * 2.4; meNow = M;
    const list = [{ y: 214, d: () => ant(192, 214, .58, 0, atkBob, 1, '#ffb000') }, { y: 298, d: () => ant(198, 298, .58, 2, -atkBob, 1, '#6ec3ff') }, { y: M.y, d: () => { oval(M.x, M.y, 25, 8, null, '#fff3a8', 3); ant(M.x, M.y, 1, 0, atkBob, 1); nameTag(M.x, M.y + 6, v.nick || '나', true); } }];
    const alive = new Set();
    for (const m of v.mobs) {
      alive.add(m.id); let st = seenM.get(m.id); if (!st || st.wave !== v.wave) { st = { x: m.x + .03, hurt: 0, wave: v.wave }; seenM.set(m.id, st); }
      st.x += (m.x - st.x) * Math.min(1, dt * 14); st.hurt -= dt; const y = m.type === 'boss' ? 268 : laneY(m.id);
      list.push({ y, d: () => { const big = m.type === 'boss'; local(wx(st.x), y, big ? 1 : .74); oval(0, 1, big ? 42 : 19, big ? 9 : 5, '#5a3a2a44'); c.save(); c.translate(0, m.type === 'mole' ? 0 : -Math.abs(Math.sin(t * 9 + m.id)) * (v.frozen ? 0 : 4)); MOB[m.type]({ d: '#2c2638', id: v.frozen ? 0 : m.id, boss: m.boss, f: co => st.hurt > 0 ? '#fff4c2' : v.frozen ? '#a9e4ff' : co }); c.restore(); end(); const h = big ? 112 : m.type === 'tank' ? 58 : m.type === 'bat' ? 66 : 42; if (big || m.hp < m.max) hpbar(wx(st.x), y - h, big ? 92 : 30, clamp(m.hp / m.max, 0, 1), big ? '#e5384b' : '#ff6e76'); if (big) txt(v.bossName || '', wx(st.x), y - h - 9, 11, '#fff', '#3a2a1c', 3.4); } });
    }
    for (const k of seenM.keys()) if (!alive.has(k)) seenM.delete(k);
    list.sort((a, b) => a.y - b.y).forEach(o => o.d()); drawFX(dt);
    if (flash > 0) { c.globalAlpha = Math.min(.55, flash * 2.4); box(-400, -300, 1200, 1000, 0, flashCo); c.globalAlpha = 1; flash -= dt; }
  }
  /** 오늘의 저점신호 손님: 길 위쪽에 팻말을 들고 서 있다 */
  function guestDraw(g) {
    const x = g.x, y = 197, b = Math.abs(Math.sin(t * 4)) * 3; oval(x, y, 20, 5, '#5b423652'); ant(x, y - b, .66, 1, 0, -1, '#4fdc8a'); poly([x + 20, y - 4, x + 20, y - 34], null, '#7a5230', 3.5);
    box(x - 4, y - 66 - b, 62, 32, 7, '#fffdf7', '#1f7a50', 2.6); txt(g.sym, x + 27, y - 56 - b, g.sym.length > 5 ? 9.5 : 12, INK); txt(g.grade + '등급', x + 27, y - 42 - b, 9.5, '#1f7a50');
    if (Math.sin(t * 5) > -.4) { oval(x + 58, y - 67 - b, 7, 7, '#e5384b', '#fff', 1.8); txt('!', x + 58, y - 66.500 - b, 10, '#fff'); }
  }

  // ── 카메라 입력
  const pts = new Map(); let g0 = null, tap = null;
  const center = () => ({ x: W / 2, y: H / 2 });
  const pos = e => { const b = canvas.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  const pair = () => { const [a, b] = [...pts.values()]; if (!a) return null; return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) } : { ...a, d: 0 }; };
  const limit = () => { cam.x = clamp(cam.x, -15, 420); cam.y = clamp(cam.y, 126, 332); };
  const apply = n => { cam.x = n.x; cam.y = n.y; cam.z = n.z; limit(); };
  canvas.addEventListener('pointerdown', e => { try { canvas.setPointerCapture(e.pointerId); } catch { /* 합성 이벤트 */ } pts.set(e.pointerId, pos(e)); g0 = pair(); tap = pts.size === 1 ? pos(e) : null; });
  canvas.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return; const p = pos(e); if (tap && Math.hypot(tap.x - p.x, tap.y - p.y) > 6) tap = null;
    pts.set(e.pointerId, p); const g1 = pair();
    apply(gesture(cam, fit, center(), g0, g1, g0.d && g1.d ? g0.d : 0, g0.d && g1.d ? g1.d : 0)); g0 = g1;
  });
  const release = e => {
    if (!pts.has(e.pointerId)) return;
    if (tap && e.type === 'pointerup') onTap(toWorld(cam, fit, center(), tap));
    pts.delete(e.pointerId); g0 = pair(); tap = null;          // 2→1 전환 시 남은 손가락으로 기준 재설정
  };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, release);
  canvas.addEventListener('wheel', e => { e.preventDefault(); const p = pos(e); apply(gesture(cam, fit, center(), p, p, 100, 100 * Math.exp(-e.deltaY * .001))); }, { passive: false });
  document.addEventListener('visibilitychange', () => { pts.clear(); g0 = tap = null; });
  function recenter() { cam.x = meNow.x; cam.y = meNow.y - 32; cam.z = 1; }
  function zoomBy(k) { cam.z = clamp(cam.z * k, ZOOM_MIN, ZOOM_MAX); }
  function pan(dx, dy) { cam.x += dx; cam.y += dy; limit(); }
  function resize() { W = canvas.clientWidth; H = canvas.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); fit = Math.max(.46, Math.min(W / 400, H / 352)); limit(); }
  new ResizeObserver(resize).observe(canvas); resize(); background();

  // ── 한 프레임 그리기. v = 표시 상태(판정 결과를 보간만)
  function draw(dt, v) {
    t += dt; c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = '#8fcf6f'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2 + (shake > 0 ? Math.sin(t * 210) * 2 : 0), H / 2); c.scale(fit * cam.z, fit * cam.z); c.translate(-cam.x, -cam.y);
    c.drawImage(back, -400, -300, 1200, 1000);
    if (v.plaza) { stage(FORT.x + 6, FORT.y, v.news); drawPeople(v); drawFX(dt); c.restore(); impact -= dt; shake -= dt; return; }
    if (v.battle) { battle(dt, v); c.restore(); impact -= dt; shake -= dt; return; }
    fortress(FORT.x, FORT.y, v.units);
    hpbar(FORT.x, FORT.y + 12, 76, v.baseHp / 100, v.baseHp > 50 ? '#3fd47a' : v.baseHp > 20 ? '#ffb340' : '#ff5a5a');
    txt('요새 ' + v.baseHp + '%', FORT.x, FORT.y + 28, 11, '#fff', '#3a2a1c', 3);
    const a = 117 + Math.sin(t * .95) * 9, b = 224 + Math.sin(t * 1.3) * 18;
    if (v.bots) { ant(a, 199, .66, 1, Math.sin(t * 6) * 1.85); nameTag(a, 130, '꿀벌주주 · 봇'); }
    // 곰 무리: 판정은 정수 초, 위치는 표시용 보간
    const inGroup = v.phase === 'fight';
    const x0 = 330 - v.groupFrac * 120;
    v.enemyX = x0;
    if (inGroup && v.enemyHp > 0) {
      const flash = impact > 0;
      if (!v.boss) { bear(x0 + 40, 226, .78, false, flash); bear(x0 + 52, 272, .82, false, flash); }
      bear(x0, 258, v.boss ? 1.35 : 1.0, v.boss, flash);
      hpbar(x0, v.boss ? 170 : 200, v.boss ? 58 : 40, clamp(v.enemyHp / v.enemyMax, 0, 1), '#ff6e76');
    } else { txt(v.note || (v.phase === 'repair' ? '요새 수리 중' : '다음 곰 무리 준비'), 320, 210, 11, '#fff', INK); }
    const bob = reduced ? 0 : Math.sin(t * 5) * 1.7, M = v.me || ME; meNow = M;
    for (const p of v.peers || []) { ant(p.x, p.y, .74, p.k, Math.sin(t * 5 + p.x) * 1.4, p.dir === 'l' ? -1 : 1); nameTag(p.x, p.y + 6, p.nick, false); }
    oval(M.x, M.y, 25, 8, null, '#fff3a8', 3); ant(M.x, M.y, 1.02, 0, v.moving ? Math.sin(t * 14) * 3 : bob, M.dir === 'l' ? -1 : 1); nameTag(M.x, M.y + 7, '나 · ' + (v.nick || '개미 대장'), true);
    poly([M.x - 6, M.y - 80 + bob, M.x + 6, M.y - 80 + bob, M.x, M.y - 73 + bob], '#ffd84a', INK, 1.6);
    if (v.target) oval(v.target.x, v.target.y, 10, 4, null, '#ffffffaa', 2);
    if (v.units.A) ant(208, 225, .54, 0, bob, 1, v.units.A.grade === 3 ? '#c18cff' : '#ffb000');
    if (v.units.B) ant(213, 268, .55, 2, -bob, 1, v.units.B.grade === 3 ? '#c18cff' : '#6ec3ff');
    if (v.bots) { ant(b, 306, .68, 2, Math.sin(t * 5) * 1.6); nameTag(b, 308, '민트콩 · 봇'); }
    drawFX(dt); c.restore(); impact -= dt; shake -= dt;
  }

  // 광장(3화면 판): 요새·곰 없이 채널 무대와 사람들만
  function stage(x, y, title) {
    local(x, y); oval(0, 6, 62, 13, '#7a4a2255'); box(-54, -8, 108, 16, 6, '#c98d55', '#6b3f22', 2.5);
    box(-46, -92, 7, 86, 3, '#8a5634', '#4a2f1c', 2); box(39, -92, 7, 86, 3, '#8a5634', '#4a2f1c', 2);
    box(-52, -104, 104, 62, 9, '#fffdf7', '#4a2f1c', 3); box(-17, -90, 34, 24, 7, '#e5384b'); poly([-5, -85, -5, -71, 8, -78], '#fff');
    txt(title ? (title.length > 11 ? title.slice(0, 10) + '…' : title) : '레버가치 새 소식', 0, -54, title ? 9.5 : 11, INK); txt('눌러 보기', 0, 1, 10, '#fff', '#6b3f22', 3); end();
  }
  function drawPeople(v) {
    const M = v.me || ME, bob = reduced ? 0 : Math.sin(t * 5) * 1.7; meNow = M;
    const list = (v.peers || []).map(p => ({ ...p, z: p.y })); if (v.bots) { list.push({ x: 168 + Math.sin(t * .7) * 14, y: 292, nick: '꿀벌주주 · 봇', k: 1, z: 292 }, { x: 308 + Math.sin(t * .9) * 12, y: 226, nick: '민트콩 · 봇', k: 2, z: 226 }); }
    list.push({ me: true, z: M.y }); list.sort((a, b) => a.z - b.z);
    for (const p of list) {
      if (!p.me) { ant(p.x, p.y, .8, p.k, Math.sin(t * 5 + p.x) * 1.4, p.dir === 'l' ? -1 : 1); nameTag(p.x, p.y + 6, p.nick, false); continue; }
      oval(M.x, M.y, 25, 8, null, '#fff3a8', 3); ant(M.x, M.y, 1.02, 0, v.moving ? Math.sin(t * 14) * 3 : bob, M.dir === 'l' ? -1 : 1); nameTag(M.x, M.y + 7, '나 · ' + (v.nick || '개미'), true);
      if (v.say) { c.font = '900 11px Pretendard,sans-serif'; const s = v.say.length > 16 ? v.say.slice(0, 15) + '…' : v.say, w = c.measureText(s).width + 18; box(M.x - w / 2, M.y - 102, w, 23, 10, '#fff', '#4a2f1c', 1.6); txt(s, M.x, M.y - 90, 11, INK); }
    }
    if (v.target) oval(v.target.x, v.target.y, 10, 4, null, '#ffffffaa', 2);
  }

  // 아바타(HUD·채팅)
  function avatar(k) { const a = document.createElement('canvas'); a.width = a.height = 84; c = a.getContext('2d'); c.lineCap = c.lineJoin = 'round'; oval(42, 42, 41, 41, ['#fff2be', '#ffe4eb', '#d4f5e6'][k]); ant(42, 80, 1.16, k, 0); c = ctx; return '<img alt="" width="36" height="36" src="' + a.toDataURL() + '">'; }

  return { clear() { for (const f of pool) f.life = 0; flash = 0; shake = 0; }, act, draw, strike, coin, seed: seedFx, burst, recenter, zoomBy, pan, avatar, cam, get fit() { return fit; }, get size() { return { W, H }; } };
}
