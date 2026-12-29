// 한 세상: 위에는 둥근 성, 아래로 끌면 땅속 굴이 그대로 이어진다. 두 그림(성 fort.js · 굴 nest.js)을 하나로 스크롤하는 일만 한다.
// y = 0 이면 성, y = H(화면 높이)면 굴 맨 위, 그 아래는 굴 안쪽. 사이에서 손을 떼면 가까운 쪽으로 부드럽게 붙는다.
const cl = (v, a, b) => Math.min(b, Math.max(a, v));
export function createHome({ scene, top, bot, nest, reduced, lip, locked, settle }) {
  let y = 0, vel = 0, goal = null, H = 1, d = null, place = 'fort', shown = '', lipPx = 0;
  const measure = () => { const h = scene.clientHeight; if (h && Math.abs(h - H) > .5) { const deep = y >= H - 1; if (H > 1) { y = deep ? y + h - H : y / H * h; if (goal != null) goal = goal >= H - 1 ? goal + h - H : goal; } H = h; bot.style.height = h + lipPx + 'px'; } const l = Math.round(lip * nest.scale()); if (l !== lipPx) { lipPx = l; nest.extra = l; bot.style.height = H + l + 'px'; } };
  const max = () => locked() ? 0 : H + Math.max(0, nest.height() - lipPx - H);
  function apply() {
    const t = Math.min(y, H), n = Math.max(0, y - H), key = Math.round(t * 2) + '|' + (y >= H - .5) + (y < .5) + lipPx + H; nest.cam = n / nest.scale(); if (key === shown) return; shown = key;
    top.hidden = y >= H - .5; bot.hidden = y < .5; top.style.transform = 'translate3d(0,' + -t + 'px,0)'; bot.style.transform = 'translate3d(0,' + (H - t - lipPx) + 'px,0)';
  }
  const rest = () => { const p = y > H / 2 ? 'nest' : 'fort'; if (p !== place) { place = p; settle(p); } };
  function go(v, now) { v = cl(v, 0, max()); vel = 0; if (reduced || now) { y = v; goal = null; apply(); rest(); } else goal = v; }
  return {
    get y() { return y; }, get H() { return H; }, get place() { return place; }, set place(v) { place = v; }, get moving() { return !!d || goal != null || Math.abs(vel) > 4; }, showFort: () => y < H - .5, showNest: () => y > .5,
    /** 한 프레임: 미끄러짐과 붙기 */
    frame(dt) {
      measure(); const m = max(); if (locked() && y) { y = 0; goal = null; }
      if (!d) { if (goal != null) { const q = Math.abs(goal - y); y += (goal - y) * (1 - Math.exp(-dt * 11)); if (q < .6) { y = goal; goal = null; } } else if (Math.abs(vel) > 4) { const was = y; y += vel * dt; vel *= Math.exp(-dt * 3.6); if (was >= H && y < H) { y = H; vel = 0; } if (y > m) { y = m; vel = 0; } } else { vel = 0; if (y > 0 && y < H) goal = y > H / 2 ? H : 0; } }
      y = cl(y, 0, m); apply(); if (!d && goal == null) rest();
    },
    go, view: (p, now) => go(p === 'nest' ? H : 0, now), room: id => { measure(); go(H + Math.max(0, nest.look(id) * nest.scale())); }, by: n => go((goal ?? y) + n), jump(p) { place = p; measure(); y = p === 'nest' && !locked() ? H : 0; goal = null; apply(); },
    /** 바퀴: 성에서는 한 번에 굴로, 굴 안에서는 그대로 따라 움직인다 */
    wheel(n) { const c = goal ?? y; if (c < H - 1) { if (Math.abs(n) > 3) go(n > 0 ? H : 0); return; } if (n < 0 && c <= H + 1) { go(0); return; } goal = null; vel = 0; y = cl(y + n, H, max()); },
    move: {
      start(e) { d = { y: e.clientY, ly: e.clientY, s: y, t: performance.now(), v: 0, still: Math.abs(vel) < 40 && goal == null, m: 0 }; goal = null; vel = 0; },
      to(e) { if (!d) return; const n = performance.now(), k = d.ly - e.clientY; d.m = Math.max(d.m, Math.abs(e.clientY - d.y)); d.v = d.v * .6 + k / Math.max(6, n - d.t) * 1000 * .4; d.t = n; d.ly = e.clientY; const m = max(); y = cl(d.s + d.y - e.clientY, 0, m); apply(); },
      /** 돌려주는 값: 멈춰 있던 화면을 눌렀는지(미끄러지던 화면을 잡은 것이면 누르기로 치지 않는다) */
      end() { if (!d) return false; const q = d; d = null; const v = performance.now() - q.t > 90 ? 0 : cl(q.v, -3200, 3200); if (y < H && q.m > 0) { const down = q.s < H / 2; goal = v > 350 ? H : v < -350 ? 0 : down ? y > H * .22 ? H : 0 : y < H * .78 ? 0 : H; } else vel = v; return q.still; }
    }
  };
}
