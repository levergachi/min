/* 📸 개미 사진관 — 중앙 광장 동쪽에 붙은 건물 (v76)
   배경 5곳(🌅 노을 해변 · 🌌 우주 · 🎆 상한가 불꽃놀이 · 🐂 황금 황소 · 🌸 벚꽃) · 발판에 서서 E → 📷 한 장(폴라로이드) / 🎞 인생네컷
   같이 서 있는 개미도 함께 찍혀요(단체 사진) · 📒 앨범(이 기기에 9장) · 💾 저장 · 📤 공유 */
(window.WB_REALMS = window.WB_REALMS || {}).studio = function (api) {
  const { THREE, group, GEO, mesh, M, sign, addInter, toast, LS, kstDate } = api;
  const W = 14, D = 8.6, add = o => { group.add(o); return o; }, KF = '"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
  const BASIC = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  // ── 바닥 · 벽 · 문
  add(mesh(GEO.box, M(0xd9b48a, { roughness: .85 }), [W * 2, .3, D * 2], [0, -.15, 0]));
  for (let x = -W + 2; x < W; x += 2) add(mesh(GEO.box, M(0xc49a6e, { roughness: .9 }), [.05, .02, D * 2], [x, .01, 0]));
  add(mesh(GEO.box, M(0xc0202a, { roughness: .9 }), [W + 2, .03, 2.4], [-W / 2 + 1, .03, 0]));
  const wall = M(0xfff6ea, { roughness: .9 }), trim = M(0x3a2a20, { roughness: .7 });
  add(mesh(GEO.box, wall, [W * 2 + .4, 1.4, .4], [0, .7, -D - .2])); add(mesh(GEO.box, wall, [W * 2 + .4, 1.4, .4], [0, .7, D + .2])); add(mesh(GEO.box, wall, [.4, 1.4, D * 2], [W + .2, .7, 0]));
  add(mesh(GEO.box, wall, [.4, 1.4, D - 3], [-W - .2, .7, -(D + 3) / 2])); add(mesh(GEO.box, wall, [.4, 1.4, D - 3], [-W - .2, .7, (D + 3) / 2]));
  add(mesh(GEO.box, trim, [.5, .5, 6.4], [-W - .2, 4.4, 0])); [-3.1, 3.1].forEach(z => add(mesh(GEO.box, trim, [.5, 4.6, .4], [-W - .2, 2.3, z])));
  add(sign('📸 개미 사진관', 6, 1.1, '#fff3dc', '#3a2a20')).position.set(-W - .5, 5.3, 0); group.children[group.children.length - 1].rotation.y = -Math.PI / 2;
  // ── 배경 그림 (캔버스)
  function paint(kind) { const c = document.createElement('canvas'); c.width = 1024; c.height = 672; const x = c.getContext('2d'), Wd = c.width, H = c.height, R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(kind.length * 977 + 7);
    const grad = (cols) => { const g = x.createLinearGradient(0, 0, 0, H); cols.forEach((cc, i) => g.addColorStop(i / (cols.length - 1), cc)); x.fillStyle = g; x.fillRect(0, 0, Wd, H); };
    const emo = (e, px, py, s) => { x.font = `${s}px ${KF}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(e, px, py); };
    const title = (t, col, y) => { x.font = `900 64px ${KF}`; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = 'rgba(0,0,0,.45)'; x.strokeText(t, Wd / 2, y); x.fillStyle = col; x.fillText(t, Wd / 2, y); };
    if (kind === 'beach') { grad(['#ff7a59', '#ffb36b', '#ffd59a', '#ff9ac0']); x.fillStyle = '#fff2b0'; x.beginPath(); x.arc(Wd / 2, H * .62, 110, 0, 7); x.fill(); x.fillStyle = '#3a6ad8'; x.fillRect(0, H * .66, Wd, H); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 9; i++) x.fillRect(R() * Wd, H * .7 + R() * H * .25, 80 + R() * 120, 4); emo('🌴', 120, H * .5, 220); emo('🌴', Wd - 110, H * .55, 190); title('🌅 원복 해변', '#fff', 90); }
    else if (kind === 'space') { grad(['#050818', '#141a48', '#3a1a5a']); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${.3 + R() * .7})`; x.fillRect(R() * Wd, R() * H, 2 + R() * 2, 2 + R() * 2); } emo('🪐', 180, 220, 170); emo('🌕', Wd - 170, 160, 150); emo('🚀', Wd - 260, H - 190, 160); emo('⭐', 420, 120, 70); title('🌌 TO THE MOON', '#ffe14a', H - 60); }
    else if (kind === 'fire') { grad(['#060a22', '#1a1240', '#2a0a2a']); const cs = ['#ff4d57', '#ffe14a', '#41c9ff', '#ff7ad8', '#4ad86a']; for (let k = 0; k < 7; k++) { const cx = 120 + R() * (Wd - 240), cy = 100 + R() * 300, r = 70 + R() * 90, col = cs[k % 5]; x.strokeStyle = col; x.lineWidth = 4; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .25, cy + Math.sin(a) * r * .25); x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.stroke(); x.fillStyle = col; x.beginPath(); x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 5, 0, 7); x.fill(); } } title('🎉 상한가 축제 🎉', '#ff4d57', H - 70); }
    else if (kind === 'bull') { grad(['#fff2b0', '#ffd23a', '#d89a1a']); x.strokeStyle = '#1aa84a'; x.lineWidth = 16; x.lineJoin = 'round'; x.beginPath(); [[60, 560], [220, 470], [330, 520], [480, 360], [600, 410], [760, 220], [960, 110]].forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.fillStyle = '#1aa84a'; x.beginPath(); x.moveTo(990, 80); x.lineTo(920, 100); x.lineTo(975, 150); x.fill(); emo('🐂', Wd / 2, H * .55, 300); title('📈 황금 황소 · 떡상', '#7a3a00', 80); }
    else { grad(['#ffd6e8', '#ffeaf3', '#fff8fb']); for (let i = 0; i < 40; i++) emo('🌸', R() * Wd, R() * H, 40 + R() * 60); x.fillStyle = '#8a5a3a'; x.fillRect(0, H - 60, Wd, 60); title('🌸 벚꽃 엔딩은 없다', '#d84a8a', 90); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  const BOOTH = [{ k: 'beach', n: '🌅 원복 해변', x: -6, z: -D, ny: 0 }, { k: 'space', n: '🌌 우주', x: 5, z: -D, ny: 0 }, { k: 'fire', n: '🎆 상한가 불꽃놀이', x: -6, z: D, ny: Math.PI }, { k: 'bull', n: '🐂 황금 황소', x: 5, z: D, ny: Math.PI }, { k: 'sakura', n: '🌸 벚꽃', x: W, z: 0, ny: -Math.PI / 2 }];
  BOOTH.forEach((b, i) => { const nx = Math.sin(b.ny), nz = Math.cos(b.ny), bx = b.x + nx * .25, bz = b.z + nz * .25;
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 4.86), BASIC(0xffffff, { map: paint(b.k) })); bd.position.set(bx, 2.55, bz); bd.rotation.y = b.ny; add(bd); const bk = add(mesh(GEO.box, trim, [7.8, 5.2, .2], [b.x + nx * .1, 2.55, b.z + nz * .1])); bk.rotation.y = b.ny;
    b.px = b.x + nx * 3; b.pz = b.z + nz * 3; b.nx = nx; b.nz = nz;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), BASIC(0xffe14a, { transparent: true, opacity: .35 })); pad.rotation.x = -Math.PI / 2; pad.position.set(b.px, .04, b.pz); add(pad);
    const rg = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.75, 48), BASIC(0xffffff)); rg.rotation.x = -Math.PI / 2; rg.position.set(b.px, .05, b.pz); add(rg);
    // 조명 스탠드 2개
    [-1, 1].forEach(k => { const sx = b.px + nz * k * 4.4 + nx * .6, sz = b.pz - nx * k * 4.4 + nz * .6; add(mesh(GEO.cyl, trim, [.08, 2.6, .08], [sx, 1.3, sz])); const sb = add(mesh(GEO.box, BASIC(0xfffbe8), [1, .8, .1], [sx, 2.8, sz])); sb.lookAt(b.px, 2.2, b.pz); });
    addInter('ph' + i, { name: `📸 ${b.n} 배경에서 촬영 (E)`, X: b.px, Z: b.pz, h: 2.2, btn: '📸<br>촬영', fn: () => openShoot(b) }); });
  // 안내 데스크 · 앨범
  add(mesh(GEO.box, M(0x8a5a3a), [3, 1.1, 1.2], [-9, .55, 5])); add(mesh(GEO.box, M(0xfff3dc), [3.2, .1, 1.4], [-9, 1.12, 5]));
  add(mesh(GEO.box, BASIC(0x222222), [.9, .6, .5], [-9.6, 1.45, 5])); add(mesh(GEO.cyl, BASIC(0x444444), [.25, .2, .25], [-9.6, 1.45, 5.3], [Math.PI / 2, 0, 0]));
  add(sign('📒 앨범 · 사진관 안내', 4.6, .8, '#fff', '#c04ab0')).position.set(-9, 2.6, 5.7);
  addInter('rz_alb', { name: '📒 내 앨범 · 안내 (E)', X: -9, Z: 3.6, h: 2.2, btn: '📒<br>앨범', fn: () => openAlbum() });
  addInter('rz_out', { name: '🚪 광장으로 (E)', X: -W + .8, Z: 0, h: 2.4, btn: '🚪<br>나가기', fn: () => api.leave() });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; add(mesh(GEO.sph, BASIC([0xff4d57, 0xffe14a, 0x41c9ff, 0xff7ad8, 0x4ad86a, 0xb46aff][i]), [.45, .55, .45], [-2 + Math.cos(a) * .7, 3.6 + Math.sin(a * 2) * .2, Math.sin(a) * .7])); }
  try { api.bake && api.bake(group); } catch (e) {}

  // ── 촬영
  const FRAMES = [['white', '🤍 화이트', '#ffffff', '#222'], ['black', '🖤 블랙', '#1a1a1a', '#fff'], ['pink', '🩷 핑크', '#ffd0e4', '#a0205a'], ['mint', '🩵 민트', '#c8f5ea', '#126a5a'], ['gold', '💛 골드', '#ffe08a', '#6a4200']];
  let busy = false, opt = LS.get('lv3d_photoOpt', null) || { fr: 'white', cap: '개미시티에서 📸' };
  function openShoot(b) { if (busy) return; const B = api.modal(`📸 ${b.n} 배경 촬영`);
    B.appendChild(api.el('div', 'small', '친구가 같이 발판에 서 있으면 단체 사진이 돼요! 찍으면 내 개미가 발판으로 가서 포즈를 잡아요.'));
    const fr = api.el('div', 'row'); FRAMES.forEach(([k, n]) => { const bt = api.el('button', 'gbtn' + (opt.fr === k ? ' hot' : ''), n); bt.type = 'button'; bt.onclick = () => { opt.fr = k; LS.set('lv3d_photoOpt', opt); openShoot(b); }; fr.appendChild(bt); }); B.appendChild(api.el('h4', null, '🖼 액자 색')); B.appendChild(fr);
    B.appendChild(api.el('h4', null, '✏ 한 줄 글귀'));
    const ci = api.el('input'); ci.maxLength = 24; ci.value = opt.cap || ''; ci.placeholder = '예: 원복 기념 📸'; ci.style.cssText = 'width:100%;padding:10px;border-radius:10px;border:1px solid var(--line);background:#0a0f18;color:#fff;font-size:15px'; ci.onkeydown = e => e.stopPropagation(); ci.oninput = () => { opt.cap = ci.value; LS.set('lv3d_photoOpt', opt); }; B.appendChild(ci);
    const go = api.el('div', 'row'); go.style.marginTop = '10px';
    const one = api.el('button', 'mbtn', '📷 한 장 (폴라로이드)'), four = api.el('button', 'mbtn', '🎞 인생네컷 (4장)'); one.type = four.type = 'button';
    one.onclick = () => { api.closeModals(); shoot(b, 1); }; four.onclick = () => { api.closeModals(); shoot(b, 4); }; go.append(one, four); B.appendChild(go); }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  function overlay(txt, flash) { let o = document.getElementById('phOv'); if (!o) { o = document.createElement('div'); o.id = 'phOv'; o.style.cssText = 'position:fixed;inset:0;z-index:60;pointer-events:none;display:flex;align-items:center;justify-content:center;font:900 120px ' + KF + ';color:#fff;text-shadow:0 4px 18px rgba(0,0,0,.6);transition:background .35s'; document.body.appendChild(o); }
    o.textContent = txt || ''; o.style.background = flash ? 'rgba(255,255,255,.95)' : 'transparent'; if (flash) setTimeout(() => { o.style.background = 'transparent'; }, 120); return o; }
  async function shoot(b, n) { if (busy) return; busy = true; const shots = [];
    try { api.warp(b.px, b.pz); await sleep(120); const cx = b.px + b.nx * 5.4, cz = b.pz + b.nz * 5.4; api.face(cx, cz);
      const POSE = n === 4 ? ['clap', 'dance', 'rocket', 'bow'] : [['clap', 'dance', 'fire', 'rocket'][Math.random() * 4 | 0]];
      for (let s = 0; s < n; s++) { if (s === 0) for (let k = 3; k >= 1; k--) { overlay(k); api.snd('pop'); await sleep(650); } else { overlay(`${s + 1}/${n}`); await sleep(500); }
        overlay(''); api.face(cx, cz); api.pose(POSE[s]); await sleep(n === 4 ? 520 : 600); const jx = (s % 2 ? .5 : -.5) * (n === 4 ? 1 : 0);
        const c = api.snap([cx + b.nz * jx, 1.95, cz - b.nx * jx], [b.px, 1.05, b.pz], n === 4 ? 720 : 720, n === 4 ? 480 : 720, 42); overlay('', true); api.snd('pop'); shots.push(c); await sleep(n === 4 ? 700 : 250); }
      overlay(''); const out = n === 4 ? compose4(shots, b) : compose1(shots[0], b); show(out, b, n);
      const d = kstDate(); if (LS.get('lv3d_photoday', '') !== d) { LS.set('lv3d_photoday', d); const xp = Math.round(api.stepGap() * .02); api.addPts(xp); toast(`📸 오늘의 첫 사진! XP +${xp.toLocaleString()}`); }
    } catch (e) { console.warn('photo', e); toast('📸 촬영 실패 — 다시 시도해 주세요'); overlay(''); } finally { busy = false; } }
  const FR = () => FRAMES.find(f => f[0] === opt.fr) || FRAMES[0];
  function foot(x, w, y, col, b) { x.fillStyle = col; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = `800 34px ${KF}`; x.fillText((opt.cap || '').slice(0, 24), w / 2, y);
    x.font = `600 20px ${KF}`; x.globalAlpha = .75; x.fillText(`${api.me().nick} · ${api.me().tier} · ${b.n} · ${kstDate().replace(/(\d{4})(\d{2})(\d{2})/, '$1.$2.$3')} · 개미시티 사진관`, w / 2, y + 34); x.globalAlpha = 1; }
  function compose1(sh, b) { const f = FR(), c = document.createElement('canvas'); c.width = 800; c.height = 960; const x = c.getContext('2d'); x.fillStyle = f[2]; x.fillRect(0, 0, 800, 960); x.drawImage(sh, 40, 40, 720, 720); x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 2; x.strokeRect(40, 40, 720, 720); foot(x, 800, 838, f[3], b); return c; }
  function compose4(sh, b) { const f = FR(), c = document.createElement('canvas'); c.width = 600; c.height = 1720; const x = c.getContext('2d'); x.fillStyle = f[2]; x.fillRect(0, 0, 600, 1720);
    sh.forEach((s, i) => x.drawImage(s, 30, 30 + i * 380, 540, 360)); x.fillStyle = f[3]; x.textAlign = 'center'; x.font = `900 30px ${KF}`; x.fillText('🎞 개미네컷', 300, 1580); x.font = `800 26px ${KF}`; x.fillText((opt.cap || '').slice(0, 24), 300, 1622); x.font = `600 17px ${KF}`; x.globalAlpha = .75; x.fillText(`${api.me().nick} · ${b.n} · ${kstDate().replace(/(\d{4})(\d{2})(\d{2})/, '$1.$2.$3')}`, 300, 1656); x.fillText('개미시티 사진관 · levergachi.github.io/min', 300, 1684); x.globalAlpha = 1; return c; }
  function albumAdd(c) { try { const t = document.createElement('canvas'), k = 300 / c.width; t.width = 300; t.height = Math.round(c.height * k); t.getContext('2d').drawImage(c, 0, 0, t.width, t.height); const A = LS.get('lv3d_album', []) || []; A.unshift({ t: Date.now(), d: t.toDataURL('image/jpeg', .72) }); while (A.length > 9) A.pop(); LS.set('lv3d_album', A); return true; } catch (e) { toast('📒 앨범이 가득 찼어요 (오래된 사진을 지워 주세요)'); return false; } }
  function dl(url, name) { const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  function show(c, b, n) { const url = c.toDataURL('image/png'), B = api.modal(n === 4 ? '🎞 개미네컷 완성!' : '📷 사진 완성!'); const im = new Image(); im.src = url; im.style.cssText = `display:block;margin:6px auto;max-width:100%;max-height:${n === 4 ? 62 : 56}vh;border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.5)`; B.appendChild(im);
    const row = api.el('div', 'row'); row.style.justifyContent = 'center'; const sv = api.el('button', 'gbtn hot', '💾 저장'), sh = api.el('button', 'gbtn', '📤 공유'), ag = api.el('button', 'gbtn', '🔁 다시 찍기'); [sv, sh, ag].forEach(z => { z.type = 'button'; row.appendChild(z); });
    const name = `개미시티_사진관_${kstDate()}_${Date.now() % 100000}.png`; sv.onclick = () => { dl(url, name); toast('💾 사진을 저장했어요!'); };
    sh.onclick = () => c.toBlob(async bl => { try { const f = new File([bl], name, { type: 'image/png' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: '개미시티 사진관', text: '개미시티에서 찍었어요 📸 levergachi.github.io/min' }); } else { dl(url, name); toast('📤 공유가 안 되는 기기라 저장했어요'); } } catch (e) {} }, 'image/png');
    ag.onclick = () => { api.closeModals(); openShoot(b); }; B.appendChild(row); if (albumAdd(c)) B.appendChild(api.el('div', 'small', '📒 앨범에도 넣었어요 (입구 안내 데스크에서 다시 볼 수 있어요)')); }
  function openAlbum() { const B = api.modal('📒 내 사진관 앨범'), A = LS.get('lv3d_album', []) || [];
    B.appendChild(api.el('div', 'small', '배경 발판에 서서 E를 누르면 촬영해요 · 📷 한 장 또는 🎞 인생네컷 · 친구와 같이 서면 단체 사진 · 앨범은 이 기기에 최근 9장까지 보관돼요'));
    if (!A.length) { B.appendChild(api.el('div', 'small', '아직 찍은 사진이 없어요 📸')); return; }
    const g = api.el('div'); g.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px'; A.forEach((p, i) => { const w = api.el('div'); w.style.cssText = 'position:relative'; const im = new Image(); im.src = p.d; im.style.cssText = 'width:100%;border-radius:6px;cursor:pointer;display:block'; im.onclick = () => dl(p.d, `개미시티_앨범_${i + 1}.jpg`);
      const x = api.el('button', 'gbtn', '🗑'); x.type = 'button'; x.style.cssText = 'position:absolute;right:4px;top:4px;padding:2px 6px;font-size:12px'; x.onclick = () => { const L2 = LS.get('lv3d_album', []) || []; L2.splice(i, 1); LS.set('lv3d_album', L2); openAlbum(); }; w.append(im, x); g.appendChild(w); }); B.appendChild(g);
    B.appendChild(api.el('div', 'small', '사진을 누르면 저장돼요')); }
  return { sky: 'calm', camDist: () => (api.touch ? 20 : 16), camHint: 16, bounds: { x0: -W + .6, x1: W - .6, z0: -D + .6, z1: D - .6 }, spawn: { x: -W + 2, z: 0, ry: Math.PI / 2 },
    walk: (x, z) => { if (z > -3 && z < 3 && x > -W - 1 && x < -W + .7) return true; if (x < -W + .6 || x > W - .6 || z < -D + .6 || z > D - .6) return false; if (x > -10.7 && x < -7.3 && z > 4.2 && z < 5.8) return false; return true; },
    tick() {}, dbg: { shoot: (i, n) => shoot(BOOTH[i || 0], n || 1), booth: () => BOOTH.map(b => [b.k, b.px, b.pz]), album: () => (LS.get('lv3d_album', []) || []).length, open: i => openShoot(BOOTH[i || 0]), alb: () => openAlbum(), busy: () => busy },
    dispose() { const o = document.getElementById('phOv'); if (o) o.remove(); } };
};
