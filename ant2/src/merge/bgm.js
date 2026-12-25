// 배경음악·주변 소리. 파일 없이 규칙으로 만든 직접 만든 가락이다(기존 곡을 옮기지 않는다).
// 쓰는 법: bgm.scene('battle') · bgm.level(0~1) · bgm.volume(0~1) · bgm.amb(0~1) · bgm.place('심해') · bgm.duck(true) · bgm.sting('win')
// 소리 엔진(AudioContext)은 sound.js 가 첫 터치 뒤에 만들어 attach 로 넘겨준다. 화면이 숨으면 예약을 멈춘다.
const cl = (v, a, b) => Math.min(b, Math.max(a, v)), HZ = m => 440 * 2 ** ((m - 69) / 12);
const rngOf = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

// ── 장면. ch: 마디마다 화음(근음에서 반음 수), 앞 여덟 마디가 가, 뒤 여덟 마디가 나. 가-가-나-가 서른두 마디를 돈다
const M7 = r => [r, r + 4, r + 7, r + 11], m7 = r => [r, r + 3, r + 7, r + 10], D7 = r => [r, r + 4, r + 7, r + 10], MA = r => [r, r + 4, r + 7, r + 12], MI = r => [r, r + 3, r + 7, r + 12];
export const SCENES = {
  home:   { n: '굴 속',   key: 60, seed: 11, bpm: () => 82, sc: [0, 2, 4, 7, 9], sw: .12, ch: [M7(0), m7(9), M7(5), MA(7), M7(0), m7(4), M7(5), MA(7), M7(5), m7(4), m7(2), MA(7), M7(5), m7(9), m7(2), D7(7)], oct: 12, amb: 'cave' },
  castle: { n: '성',      key: 62, seed: 23, bpm: l => 98 + l * 20, sc: [0, 2, 4, 5, 7, 9, 10], sw: 0, ch: [MA(0), MA(10), MA(5), MA(0), MA(0), MI(9), MA(5), MA(7), MI(9), MA(5), MA(0), MA(7), MI(9), MA(10), MA(5), MA(7)], oct: 12, amb: 'wind' },
  market: { n: '시장',    key: 60, seed: 37, bpm: () => 88, sc: [0, 2, 4, 5, 7, 9, 11], sw: .24, ch: [m7(2), D7(7), M7(0), m7(9), m7(2), D7(7), m7(4), D7(9), M7(5), m7(4), m7(2), D7(7), M7(5), D7(10), M7(0), D7(7)], oct: 0, amb: 'street' },
  plaza:  { n: '광장',    key: 65, seed: 41, bpm: () => 106, sc: [0, 2, 4, 5, 7, 9, 11], sw: .1, ch: [MA(0), MI(9), MA(5), MA(7), MA(0), MI(4), MA(5), MA(7), MI(2), MA(7), MA(0), MI(9), MI(2), MA(5), MA(7), MA(7)], oct: 0, amb: 'street' },
  ready:  { n: '출격 준비', key: 57, seed: 53, bpm: () => 100, sc: [0, 2, 3, 5, 7, 9, 10], sw: 0, ch: [MI(0), MI(0), MA(5), MA(5), MI(0), MA(3), MA(5), MI(7), MA(3), MA(10), MA(5), MI(0), MA(3), MA(10), MI(7), MI(7)], oct: 12, amb: '' },
  battle: { n: '전투',    key: 57, seed: 67, bpm: l => 112 + l * 36, sc: [0, 2, 3, 5, 7, 8, 10], sw: 0, ch: [MI(0), MI(0), MA(8), MA(10), MI(0), MI(5), MA(8), MA(7), MA(8), MA(10), MI(0), MA(3), MI(5), MA(8), MA(7), MA(7)], oct: 12, amb: '' },
  boss:   { n: '대장',    key: 52, seed: 79, bpm: l => 146 + l * 10, sc: [0, 1, 3, 5, 7, 8, 10], sw: 0, ch: [MI(0), MI(0), MA(1), MI(0), MI(0), MA(8), MA(1), MI(10), MA(8), MA(1), MI(0), MI(0), MI(5), MA(8), MA(1), MA(1)], oct: 12, amb: '' }
};
export const BARS = 32, STEPS = BARS * 16; const FORM = [0, 0, 1, 0];
const RH = [[0, 6, 8, 12], [0, 3, 6, 10, 12], [0, 4, 7, 8, 14], [0, 2, 4, 8, 11], [0, 8, 10, 12], [2, 4, 8, 12, 14]];
/** 가락: 두 마디 묶음을 만들고, 화음에 맞춰 옮기고, 여덟째 마디에서 맺는다. 씨앗이 같으면 늘 같은 가락 */
const tuneCache = new Map();
export function melody(name, sec) {
  const k = name + sec; if (tuneCache.has(k)) return tuneCache.get(k); const s = SCENES[name], r = rngOf(s.seed * 97 + sec * 13 + 5), L = s.sc.length, out = [];
  const mot = [0, 1].map(() => { const t = RH[r() * RH.length | 0]; let p = r() * 3 | 0; return t.map(at => { p += [-1, 1, 1, 2, -2, -1, 0][r() * 7 | 0]; p = cl(p, -3, L); return [at, p]; }); });
  for (let b = 0; b < 8; b++) {
    const ch = s.ch[sec * 8 + b], cad = b === 7, m = cad ? [[0, 1], [4, 0]] : mot[b & 1], sh = b > 3 && !cad ? (b & 2 ? -1 : 1) : 0;
    for (const [at, p] of m) { let d = p + sh, n = s.sc[((d % L) + L) % L] + 12 * Math.floor(d / L); if (at % 8 === 0) { let best = n, bd = 99; for (const c of ch) for (const o of [-12, 0, 12]) { const q = c + o; if (Math.abs(q - n) < bd) { bd = Math.abs(q - n); best = q; } } n = best; } out.push([b * 16 + at, n, cad && at ? 8 : at % 4 === 0 ? 3 : 2]); }
  }
  tuneCache.set(k, out); return out;
}
/** 한 칸(16분음표)에 울릴 것들. [악기, 음 높이, 길이(칸), 세기]. 같은 칸·같은 세기면 늘 같다 */
export function notesAt(name, step, lvl = 0, lite = false) {
  const s = SCENES[name]; if (!s) return []; const st = ((step % STEPS) + STEPS) % STEPS, bar = st >> 4, i = st & 15, sec = FORM[bar >> 3], b8 = bar & 7, ch = s.ch[sec * 8 + b8], K = s.key, E = [], rnd = rngOf(s.seed + step * 31), turn = b8 === 7;
  const N = (a, m, d, v) => E.push([a, m, d, v]), ld = (a, o, v, keep = 1) => { for (const [at, n, d] of melody(name, sec)) if (at === b8 * 16 + i && (at % 8 === 0 || rnd() < keep)) N(a, K + n + o, d, v); };
  const low = m => { while (m > 50) m -= 12; while (m < 33) m += 12; return m; }, B = low(K + ch[0]);
  if (name === 'home') {
    if (i === 0 && !lite) for (const c of ch) N('pd', K + c - (c > 7 ? 12 : 0), 16, .05); if (i === 0) N('bs', B, 7, .2); if (i === 10) N('bs', B + 7 > 50 ? B : B + 7, 4, .12);
    if (i % 2 === 0) N('pl', K + ch[[0, 2, 1, 3, 2, 1, 3, 2][i >> 1]], 3, .085 - (i % 4 ? .025 : 0)); if (bar > 3) ld('bl', s.oct, .07, .7); if (i % 4 === 2) N('sk', 0, 1, .022);
  } else if (name === 'castle') {
    if (i % 8 === 0) N('bs', i ? low(K + ch[2]) : B, 5, .2); if ([0, 3, 6, 8, 11, 14].includes(i)) N('pl', K + ch[[0, 1, 2, 3, 2, 1][[0, 3, 6, 8, 11, 14].indexOf(i)]], 3, .09); if (bar > 3 || lvl > .5) ld(lvl > .5 ? 'ld' : 'fl', lvl > .5 ? 0 : s.oct, lvl > .5 ? .075 : .06, .9);
    if (i === 0 && !lite) for (const c of ch.slice(0, 3)) N('pd', K + c - 12, 16, .035); if (i % 8 === 0) N('tm', i ? 48 : 43, 3, .13 + lvl * .1); if (lvl > .35 && i % 8 === 4) N('sn', 0, 1, .06 + lvl * .06); if (lvl > .5 && i % 2 === 0) N('ht', 0, 1, .03); if (lvl > .5 && turn && i > 11) N('sn', 0, 1, .06);
  } else if (name === 'market') {
    if (i === 0 || i === 10) for (const c of ch) N('ep', K + (c > 9 ? c - 12 : c), i ? 5 : 8, .045); if ([0, 6, 8, 14].includes(i)) N('bs', i === 14 ? low(K + s.ch[sec * 8 + (b8 + 1 & 7)][0] - 1) : i === 6 ? low(K + ch[2]) : B, 3, .19);
    if (i % 8 === 0) N('kk', 0, 1, .17); if (i % 8 === 4) N('rm', 0, 1, .06); if (i % 2 === 0) N('ht', 0, 1, i % 4 ? .02 : .032); if (bar > 3) ld('ep', 12, .07, .8);
  } else if (name === 'plaza') {
    if (i % 8 === 0) N('bs', i ? low(K + ch[2]) : B, 4, .18); if (i % 4 === 2 || i === 15) for (const c of ch.slice(1, 4)) N('pl', K + c - (c > 9 ? 12 : 0), 1.4, .045); if (i % 8 === 0) N('kk', 0, 1, .15); if (i % 8 === 4) N('sk', 0, 1, .06); if (i % 4 === 2) N('sk', 0, 1, .025); ld('ma', 12, .1, bar < 8 ? .8 : 1);
  } else if (name === 'ready') {
    if (i === 0 && !lite) for (const c of ch.slice(0, 3)) N('pd', K + c, 16, .042); if ([0, 6, 10].includes(i)) N('bs', B, 3, .19); if (i % 4 === 0 && i) N('sk', 0, 1, .03); if (i % 8 === 0) N('kk', 0, 1, .13); if (i % 2 === 0) N('pl', K + ch[[0, 1, 2, 1, 3, 2, 1, 2][i >> 1]] + 12, 2, .04); if (bar > 7) ld('fl', 0, .06, .7);
  } else if (name === 'battle') {                          // 고요 → 하이햇 → 북 → 가락 → 난장판
    const up = lvl > .9 ? 2 : 0;
    if (lvl < .3) { if (i % 8 === 0) N('bs', B, 6, .2); if (i % 4 === 0) N('pl', K + ch[[0, 2, 1, 3][i >> 2]] + 12, 3, .075); if (i === 0 && !lite) for (const c of ch.slice(0, 3)) N('pd', K + c, 16, .036); }
    else if (i % 2 === 0) N('bs', (i % 8 === 6 ? B + 12 : B) + up, 1.6, lvl > .6 ? .2 : .17);
    if (lvl >= .15 && i % 4 === 2) N('ht', 0, 1, .035 + lvl * .02); if (lvl >= .3 && i % (lvl > .75 ? 4 : 8) === 0) N('kk', 0, 1, .22 + lvl * .08); if (lvl >= .45 && i % 8 === 4) N('sn', 0, 1, .1 + lvl * .06);
    if (lvl >= .3 && (lvl > .7 || i % 2 === 0)) N('ar', K + ch[(i * (lvl > .7 ? 1 : .5) + b8) % 4 | 0] + 12 + up, 1, .035 + lvl * .015); if (lvl >= .6) ld('ld', up, .085, 1); else if (lvl >= .3 && bar > 3) ld('fl', 0, .05, .8);
    if (lvl >= .8 && i % 2 === 1 && !lite) N('ht', 0, 1, .03); if (lvl >= .8 && turn && i >= 8) N('tm', 55 - i, 1, .16); if (lvl >= .8 && b8 === 0 && i === 0) N('cr', 0, 1, .1); if (lvl >= .9 && i % 8 === 0) for (const c of ch.slice(0, 3)) N('br', K + c - 12 + up, 2, .035);
  } else {                                                   // boss
    if (i % 2 === 0 || i === 15) N('bs', (i % 8 === 3 || i === 15 ? B + 1 : B), 1.5, .21); if ([0, 6, 8].includes(i)) N('kk', 0, 1, .27); if (i % 8 === 4) N('sn', 0, 1, .14); if (i % 2 === 0) N('ht', 0, 1, .038); if ([3, 11, 13].includes(i) && b8 & 1) N('tm', 45 - i / 2, 2, .18);
    if (i === 0 || (i === 6 && b8 & 1)) for (const c of ch.slice(0, 3)) N('br', K + c, i ? 2 : 4, .05); if (bar > 1) ld('ld', 12, .07, 1); if (lvl > .5 && !lite) N('ar', K + ch[(i * 3 + b8) % 4] + 24, 1, .03); if (b8 === 0 && i === 0) N('cr', 0, 1, .1);
  }
  return E;
}
/** 이겼을 때·졌을 때 한 토막: [시각(초), 악기, 음, 길이(초), 세기] */
export const STING = {
  win: [[0, 'ma', 72, .4, .12], [.13, 'ma', 74, .4, .12], [.26, 'ma', 79, .5, .13], [.52, 'br', 67, .9, .05], [.52, 'br', 71, .9, .05], [.52, 'br', 74, .9, .05], [.52, 'bs', 43, .8, .2], [.78, 'bl', 86, .9, .07], [.98, 'bl', 83, .7, .06], [1.18, 'br', 72, 1.6, .05], [1.18, 'br', 76, 1.6, .05], [1.18, 'br', 79, 1.6, .05], [1.18, 'bs', 36, 1.6, .22], [1.18, 'cr', 0, 1, .09], [1.3, 'bl', 88, 1.4, .07], [1.5, 'bl', 91, 1.4, .06]],
  lose: [[0, 'ep', 69, .7, .1], [.4, 'ep', 65, .7, .1], [.8, 'ep', 64, .8, .09], [.8, 'bs', 45, 1.2, .16], [1.35, 'ep', 57, 1.8, .09], [1.35, 'ep', 60, 1.8, .07], [1.35, 'bs', 38, 1.9, .18], [1.75, 'bl', 76, 1.6, .035]]
};

// ── 주변 소리: 이름에 든 낱말로 고른다
export const AMBS = { wind: '바람', wave: '파도', street: '거리', forest: '숲', fire: '불', cave: '동굴', space: '우주', hum: '기계', '': '없음' };
export const ambOf = name => { const s = String(name || ''); for (const [re, k] of [[/우주|달 |달표면|정거장|행성|은하/, 'space'], [/바다|바닷|심해|해변|해안|항구|오아시스|섬/, 'wave'], [/정글|숲|공원|나무|고궁|정원/, 'forest'], [/화산|용암|불/, 'fire'], [/공단|공장|서버|컨베이어|금고|반도체/, 'hum'], [/거리|아파트|지하철|옥상|거래소|나스닥|도시|놀이|은행/, 'street'], [/굴|동굴|광산/, 'cave'], [/사막|눈|빙하|고원|구름|하늘|설원|오로라/, 'wind']]) if (re.test(s)) return k; return s && s in AMBS ? s : 'wind'; };

/** 한 음을 실제 소리로. 모든 소리는 0에서 시작해 0으로 끝나서 딸깍거리지 않는다 */
function voice(X, k, m, t, d, v, out) {
  const ac = X.ac; if ('plarldmaepbrfl'.includes(k)) v *= 1.7;   // 폰 스피커에서도 가락이 들리게 가운데 소리를 키운다
  const env = (g, a, peak, end) => { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, Math.max(.012, (end - a) / 4.6)); }, stop = t + d + .06;
  const osc = (ty, f, g, det = 0, f1 = 0) => { const o = ac.createOscillator(); o.type = ty; o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + Math.min(d, .16)); if (det) o.detune.value = det; o.connect(g); o.start(t); o.stop(stop); return o; };
  const G = () => { const g = ac.createGain(); g.connect(out); return g; }, end = (o, g) => { X.live++; o.onended = () => { X.live--; g.disconnect(); }; }, f = m ? HZ(m) : 0;
  const nz = (ty, fr, q, peak, len) => { const b = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = G(); b.buffer = X.noise; b.loop = true; fl.type = ty; fl.frequency.value = fr; fl.Q.value = q; b.connect(fl); fl.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + .003); g.gain.setTargetAtTime(0, t + .003, len / 4); b.start(t, X.ns = (X.ns + .137) % 1.5); b.stop(t + len + .08); end(b, g); };
  if (k === 'ht') return nz('highpass', 8200, .7, v, .05); if (k === 'sk') return nz('bandpass', 5600, 1.1, v, .09); if (k === 'cr') return nz('highpass', 4200, .5, v, 1.3); if (k === 'rm') { nz('bandpass', 2100, 2.5, v * 1.3, .05); return; }
  if (k === 'sn') { nz('bandpass', 1900, .7, v, .15); const g = G(); env(g, .003, v * .6, .1); d = .1; end(osc('triangle', 210, g, 0, 140), g); return; }
  const g = G();
  if (k === 'kk') { env(g, .003, v * 1.05, .2); return end(osc('sine', 190, g, 0, 44), g); }
  if (k === 'tm') { env(g, .003, v, .24); return end(osc('sine', f * 1.7, g, 0, f), g); }
  if (k === 'pd') { const e = Math.min(.5, d * .3); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + e); g.gain.setValueAtTime(v, t + d - e); g.gain.linearRampToValueAtTime(0, t + d + .04); osc('triangle', f, g, -6); return end(osc('triangle', f, g, 7), g); }
  if (k === 'bs') { env(g, .008, v * .8, d); const h = ac.createGain(); h.gain.value = .62; h.connect(g); osc('sawtooth', f, h); return end(osc('triangle', f, g), g); }
  if (k === 'pl') { env(g, .004, v, d); return end(osc('triangle', f, g), g); }
  if (k === 'ma') { env(g, .004, v, d); const h = ac.createGain(); h.gain.value = .22; h.connect(g); osc('sine', f * 4, h); return end(osc('sine', f, g), g); }
  if (k === 'bl') { env(g, .004, v, d * 1.2); const h = ac.createGain(); h.gain.value = .25; h.connect(g); osc('sine', f * 3.01, h); return end(osc('sine', f, g), g); }
  if (k === 'ep') { env(g, .01, v, d); const h = ac.createGain(); h.gain.value = .3; h.connect(g); osc('sine', f * 2, h); return end(osc('triangle', f, g), g); }
  if (k === 'fl') { env(g, .04, v, d * 1.3); return end(osc('sine', f, g), g); }
  if (k === 'ld') { env(g, .01, v * .62, d); osc('sawtooth', f, g, 6); return end(osc('square', f, g, -5), g); }
  if (k === 'ar') { env(g, .004, v, d); return end(osc('square', f, g), g); }
  env(g, .03, v, d); osc('sawtooth', f, g, -8); end(osc('sawtooth', f, g, 8), g);   // br
}

export function createBgm() {
  const X = { ac: null, noise: null, live: 0, ns: 0 }; let out = null, music = null, duckG = null, ambG = null, bus = null, amb = null, timer = 0, next = 0, step = 0, name = '', want = '', lv = 0, lvT = 0, vol = 0, avol = 0, mas = 1, ducked = 0, place = '', ambN = '', lite = false, later = 0, notes = 0;
  const now = () => X.ac.currentTime, glide = (p, v, tc = .15) => { p.cancelScheduledValues(now()); p.setTargetAtTime(v, now(), tc); };
  function attach(ac) {
    detach(); X.ac = ac; X.live = 0; const n = X.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = n.getChannelData(0), r = rngOf(7); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
    const sh = ac.createWaveShaper(), c = new Float32Array(2049); for (let i = 0; i < 2049; i++) { const x = (i - 1024) / 1024 * 1; c[i] = Math.tanh(x * 1.25) * .82; } sh.curve = c; sh.connect(ac.destination);   // 아무리 겹쳐도 0.7을 넘지 않는다
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 5; cp.attack.value = .006; cp.release.value = .22; cp.connect(sh);
    out = ac.createGain(); out.gain.value = mas; out.connect(cp); music = ac.createGain(); music.gain.value = vol; music.connect(out); duckG = ac.createGain(); duckG.gain.value = ducked ? .35 : 1; duckG.connect(music); ambG = ac.createGain(); ambG.gain.value = avol; ambG.connect(out);
    bus = null; amb = null; ambN = ''; next = 0;
  }
  function detach() { clearInterval(timer); timer = 0; X.ac = out = music = duckG = ambG = bus = amb = null; ambN = ''; next = 0; }
  function busOf() {                                           // 장면마다 따로 둔 통로: 바뀔 때 서로 겹치며 넘어간다
    const ac = X.ac, g = ac.createGain(), lp = ac.createBiquadFilter(), dl = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), s = SCENES[name]; g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = name === 'home' ? 2600 : name === 'market' ? 2300 : 4600; lp.Q.value = .4;
    dl.delayTime.value = Math.min(.9, 60 / s.bpm(0) * .75); fb.gain.value = .26; wet.gain.value = lite ? 0 : .2; g.connect(lp); lp.connect(duckG); if (!lite) { lp.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(duckG); } return { g, lp, dl, fb, wet };
  }
  function drop(b, tc) { glide(b.g.gain, 0, tc); const all = [b.g, b.lp, b.dl, b.fb, b.wet]; setTimeout(() => { for (const n of all) try { n.disconnect(); } catch { /* 이미 끊김 */ } }, 4500); }
  function swap() { if (!X.ac || name === want) { if (bus || !name) return; } if (bus) { drop(bus, .28); bus = null; } name = want; step = 0; next = 0; if (name) { bus = busOf(); glide(bus.g.gain, 1, .35); } }
  /** 앞으로 울릴 음을 조금씩 예약한다(0.25초마다 0.6초 앞까지) */
  function pump(ahead = .6, all = false) {
    if (!X.ac || !name || !bus || vol <= 0) return; const t0 = now(), s = SCENES[name]; if (next < t0) next = t0 + .06;
    while (next < t0 + ahead) {
      lv += cl(lvT - lv, -.04, .04); const len = 15 / s.bpm(lv), i = step & 15, sw = i & 2 ? s.sw * len * 2 : 0;
      if (all || X.live < 90) for (const [k, m, d, v] of notesAt(name, step, lv, lite)) { voice(X, k, m, next + sw, Math.max(.05, d * len), v, bus.g); notes++; }
      next += len; step++;
    }
  }
  function ambSync() {
    if (!X.ac) return; const k = avol > 0 ? place : ''; if (k === ambN) return; ambN = k; if (amb) { const a = amb; glide(a.g.gain, 0, .6); setTimeout(() => a.kill(), 3500); amb = null; } if (!k) return;
    const ac = X.ac, g = ac.createGain(), srcs = []; g.gain.value = 0; g.connect(ambG);
    const nz = (ty, f, q, v, rate, dep, rate2 = 0, dep2 = 0) => { const b = ac.createBufferSource(), fl = ac.createBiquadFilter(), a = ac.createGain(); b.buffer = X.noise; b.loop = true; fl.type = ty; fl.frequency.value = f; fl.Q.value = q; a.gain.value = v; b.connect(fl); fl.connect(a); a.connect(g); b.start(); srcs.push(b); if (rate) lfo(rate, dep, a.gain); if (rate2) lfo(rate2, dep2, fl.frequency); };
    const lfo = (r, dep, p) => { const o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = r; a.gain.value = dep; o.connect(a); a.connect(p); o.start(); srcs.push(o); }, dr = (ty, f, v, r = 0, dep = 0) => { const o = ac.createOscillator(), a = ac.createGain(); o.type = ty; o.frequency.value = f; a.gain.value = v; o.connect(a); a.connect(g); o.start(); srcs.push(o); if (r) lfo(r, dep, a.gain); };
    if (k === 'wind') { nz('bandpass', 420, .8, .16, .09, .08, .13, 160); nz('bandpass', 900, 1.6, .05, .17, .035, .07, 300); } else if (k === 'wave') { nz('lowpass', 620, .3, .15, .11, .12, .11, 260); nz('highpass', 2600, .3, .018, .11, .016); } else if (k === 'street') { nz('lowpass', 210, .4, .22, .07, .07); nz('bandpass', 760, .9, .03, .23, .02); } else if (k === 'forest') { nz('bandpass', 1500, .5, .035, .12, .022); dr('sine', 2850, .0045, 3.1, .0045); dr('sine', 3640, .003, 4.7, .003); } else if (k === 'fire') { nz('lowpass', 300, .5, .2, 2.3, .05); nz('bandpass', 2300, 3, .03, 6.1, .028); } else if (k === 'cave') { nz('lowpass', 260, .5, .13, .06, .05); dr('sine', 98, .02, .11, .015); } else if (k === 'space') { dr('sine', 82, .06, .07, .03); dr('sine', 123.6, .03, .05, .02); nz('bandpass', 1100, 2, .014, .06, .012, .04, 500); } else { nz('lowpass', 160, .6, .16, .4, .02); dr('triangle', 60, .035, .5, .008); }
    glide(g.gain, 1, .8); amb = { g, kill() { for (const s of srcs) try { s.stop(); } catch { /* 이미 멈춤 */ } g.disconnect(); } };
  }
  const beat = () => { if (typeof document !== 'undefined' && document.hidden) return; pump(); };
  function sync() { clearInterval(timer); timer = 0; if (!X.ac) return; swap(); ambSync(); if (name && vol > 0) { timer = setInterval(beat, 250); beat(); } }
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) { clearInterval(timer); timer = 0; } });   // 돌아오면 sound.js 가 sync 를 부른다
  return {
    attach, detach, sync,
    scene(n) { n = SCENES[n] ? n : ''; clearTimeout(later); later = 0; if (n === want) return; want = n; sync(); },
    level(v) { lvT = cl(+v || 0, 0, 1); }, lite(v) { lite = !!v; },
    volume(v) { v = cl(+v || 0, 0, 1); const was = vol > 0; vol = v; if (X.ac) glide(music.gain, v); if (was !== v > 0) { next = 0; sync(); } }, amb(v) { avol = cl(+v || 0, 0, 1); if (X.ac) { glide(ambG.gain, avol, .2); ambSync(); } }, master(v) { mas = cl(+v || 0, 0, 1); if (X.ac) glide(out.gain, mas); },
    place(n) { const k = n ? ambOf(n) : ''; if (k !== place) { place = k; ambSync(); } },
    duck(v) { v = v ? 1 : 0; if (v === ducked) return; ducked = v; if (X.ac) glide(duckG.gain, v ? .35 : 1, v ? .08 : .35); },
    /** 승패 한 토막을 울리고 잠시 뒤 다음 장면으로 */
    sting(k, then = 'ready') { want = ''; sync(); if (X.ac && vol > 0) for (const [t, a, m, d, v] of STING[k] || []) voice(X, a, m, now() + .5 + t, d, v, duckG); clearTimeout(later); later = setTimeout(() => { later = 0; want = then; sync(); }, 4200); },
    pump, state: () => ({ on: !!timer, scene: want, name, lvl: +lv.toFixed(2), to: lvT, vol, amb: avol, place, ambOn: ambN, duck: ducked, master: mas, live: X.live, step, notes, lite, ctx: X.ac ? X.ac.state : 'none' })
  };
}
/** 확인용: 한 장면을 파일처럼 그려 낸다 */
export async function renderScene(sc, { level = 0, secs = 12, rate = 22050, amb = 0, place = '', vol = 1, from = 0 } = {}) {
  const ac = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), b = createBgm(); b.volume(vol); b.amb(amb); b.level(level); b.attach(ac); b.place(place); if (STING[sc]) b.sting(sc, ''); else { b.scene(sc); for (let i = 0; i < 40; i++) b.level(level); } if (!STING[sc]) b.pump(secs + 1, true); b.detach(); return ac.startRendering();
}
