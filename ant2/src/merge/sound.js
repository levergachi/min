// 합친 판용(src/sound.js 에서 옮김): 다른 앱에 다녀와도 소리가 돌아오게 고쳤다.
// 아이폰은 돌아온 뒤 소리 엔진이 '멈춤'이거나, 켜져 있는데 시계가 안 가는 상태가 된다. 그래서 돌아온 뒤 첫 터치에 확인하고 새로 만든다.
export const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/** 떠났다 온 뒤 이 엔진을 버려야 하나 */
export const deadAudio = (ac, t0, ms, ios = IOS) => !!ac && (ios || ac.state !== 'running' || (ms > 400 && ac.currentTime - t0 < .02));
// 소리: 파일 없이 브라우저에서 바로 만드는 효과음과 배경음악(직접 만든 가락). 첫 터치 뒤에 켜진다.
export function createSound(opt) {                       // opt() → {sfx, bgm}
  let ac = null, sfx, bus, music, noise, timer = 0, next = 0, step = 0, mood = 'den', fever = false, boss = false, live = 0, away = false, back = 0, t0 = 0, tryAt = 0; let last = {};
  const drop = () => { const o = ac; ac = null; clearInterval(timer); timer = 0; next = 0; live = 0; last = {}; o.onstatechange = null; o.close().catch(() => {}); };
  function unlock() {
    if (away && !document.hidden) { away = false; live = 0; last = {}; if (deadAudio(ac, t0, performance.now() - back)) drop(); }
    if (ac && ac.state === 'running') { tryAt = 0; return; }
    if (ac && tryAt && performance.now() - tryAt > 700) drop();   // 전화·알람으로 끊겨 다시 켜도 안 되면 새로 만든다
    tryAt = performance.now();
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6; comp.connect(ac.destination);
        bus = ac.createGain(); bus.gain.value = 1.7; bus.connect(comp); sfx = ac.createGain(); sfx.gain.value = .55; sfx.connect(bus); music = ac.createGain(); music.gain.value = 0; music.connect(bus);
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      ac.resume().then(sync).catch(() => {}); const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, ac.sampleRate); b.connect(ac.destination); b.start(); sync();
    } catch { ac = null; }
  }
  for (const n of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) document.addEventListener(n, unlock, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { away = true; clearInterval(timer); timer = 0; ac.suspend().catch(() => {}); } else home(); });
  function home() { if (!ac || document.hidden) return; back = performance.now(); t0 = ac.currentTime; ac.resume().then(() => { live = 0; next = 0; sync(); }).catch(() => {}); }
  addEventListener('pageshow', e => { if (e.persisted) { away = true; home(); } });
  const ok = () => ac && ac.state === 'running';
  function tone(f0, f1, t, len, type = 'sine', vol = .2, out = sfx) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(out); live++; o.onended = () => { live--; g.disconnect(); }; o.start(t); o.stop(t + len + .02);
  }
  function hiss(t, len, f0, f1, vol = .2, q = 1, type = 'bandpass', out = sfx) {
    const b = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); b.buffer = noise; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); b.connect(f); f.connect(g); g.connect(out); live++; b.onended = () => { live--; g.disconnect(); }; b.start(t, Math.random() * .5); b.stop(t + len + .02);
  }
  const seq = (a, t, gap, len, type, vol) => a.forEach((f, i) => tone(f, f, t + i * gap, len, type, vol));
  // 이름: [최소 간격(초), 만드는 법(t, n)]
  const FX = {
    shot: [.13, t => { tone(900 + Math.random() * 300, 300, t, .06, 'triangle', .045); }],
    pop: [.045, (t, n) => { const k = 1 + Math.min(n || 0, 30) * .025; tone(420 * k, 880 * k, t, .08, 'square', .06); hiss(t, .05, 1800, 700, .06); }],
    crit: [.12, t => { tone(1300, 500, t, .12, 'square', .07); hiss(t, .09, 3500, 900, .12); }],
    coin: [.12, t => seq([1180, 1570], t, .05, .13, 'square', .045)],
    leak: [.12, t => { tone(150, 55, t, .22, 'sine', .4); hiss(t, .14, 500, 120, .22); }],
    lose: [.5, t => seq([392, 349, 311, 233], t, .13, .22, 'triangle', .16)],
    win: [.3, t => seq([523, 659, 784, 1047], t, .06, .16, 'square', .055)],
    boss: [1, t => { tone(98, 62, t, .7, 'sawtooth', .22); tone(103, 58, t + .04, .7, 'sawtooth', .18); hiss(t, .6, 300, 90, .25); seq([220, 208, 220, 208], t + .1, .16, .13, 'square', .07); }],
    bosskill: [1, t => { hiss(t, .8, 900, 60, .5, .6, 'lowpass'); tone(120, 34, t, .7, 'sine', .5); seq([523, 659, 784, 1047, 1319], t + .18, .08, .26, 'square', .08); }],
    fever: [1, t => { tone(280, 1500, t, .42, 'sawtooth', .1); hiss(t, .45, 500, 6000, .16); seq([784, 988, 1175, 1568], t + .36, .055, .2, 'square', .08); }],
    bolt: [.2, t => { hiss(t, .3, 6500, 350, .36, .7); tone(1500, 90, t, .2, 'sawtooth', .13); tone(70, 38, t + .03, .32, 'sine', .34); }],
    fire: [.2, t => { hiss(t, .6, 260, 1700, .34, .8); hiss(t + .1, .5, 1200, 240, .24); tone(95, 48, t, .45, 'triangle', .3); }],
    ice: [.2, t => { seq([2093, 2637, 3136, 3951, 3136], t, .04, .26, 'sine', .07); hiss(t, .4, 8000, 4200, .1, 3); }],
    swarm: [.2, t => { for (let i = 0; i < 9; i++) { tone(170 + Math.random() * 90, 95, t + i * .052, .06, 'square', .065); hiss(t + i * .052, .04, 900, 400, .1); } seq([587, 587, 784], t + .04, .11, .12, 'square', .055); }],
    rocket: [.2, t => { hiss(t, .55, 300, 3800, .22, 1.4); tone(240, 1100, t, .5, 'sawtooth', .07); hiss(t + .5, .9, 1100, 45, .7, .5, 'lowpass'); tone(110, 28, t + .5, .85, 'sine', .6); }],
    up: [.07, (t, n) => { const k = 1 + ((n || 0) % 12) * .04; seq([587 * k, 880 * k], t, .055, .12, 'triangle', .13); }],
    level: [.5, t => seq([523, 659, 784, 1047, 784, 1047], t, .075, .2, 'square', .075)],
    guest: [.5, t => seq([988, 784, 988, 1319], t, .1, .22, 'sine', .12)],
    seed: [.4, t => seq([1047, 1319, 1568, 2093], t, .06, .2, 'triangle', .11)],
    tap: [.05, t => tone(620, 760, t, .05, 'sine', .08)], ok: [.05, t => seq([587, 880], t, .055, .12, 'triangle', .13)],
  };
  Object.assign(FX, { jack: FX.level, stop: FX.tap, lever: FX.tap });
  function play(k, n) { if (!ok() || !opt().sfx || !FX[k]) return; const t = ac.currentTime; if (t - (last[k] ?? -9) < FX[k][0] || live > 60) return; last[k] = t; try { FX[k][1](t + .005, n); } catch { /* 소리 실패는 게임에 영향 없음 */ } }

  // ── 배경음악: 8분음표 32칸 반복. 피버면 빨라지고, 보스면 단조로 바뀐다
  const N = m => 440 * 2 ** ((m - 69) / 12);
  const MAJ = [[48, 64, 67, 72], [45, 60, 64, 69], [41, 60, 65, 69], [43, 62, 67, 71]], MIN = [[45, 60, 64, 69], [41, 60, 65, 68], [38, 62, 65, 69], [40, 59, 64, 68]];
  const LEAD = [76, 0, 79, 76, 74, 0, 72, 0, 72, 74, 76, 0, 69, 0, 0, 0, 77, 0, 76, 74, 72, 0, 69, 0, 71, 0, 74, 79, 74, 0, 71, 0];
  function bar() {
    if (!ok()) return; const calm = mood !== 'den', bpm = calm ? 96 : fever ? 176 : boss ? 156 : 140, len = 30 / bpm;
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .35) {
      const i = step % 32, ch = (boss && !calm ? MIN : MAJ)[i >> 3], up = fever && !calm ? 2 : 0;
      if (i % 2 === 0) tone(N(ch[0] - 0 + up), N(ch[0] + up), next, len * 1.6, 'triangle', calm ? .16 : .26, music);
      tone(N(ch[1 + (i * (calm ? 1 : 2) + (i >> 2)) % 3] + 12 + up), N(ch[1 + (i * (calm ? 1 : 2) + (i >> 2)) % 3] + 12 + up), next, len * .9, 'square', calm ? .022 : .038, music);
      if (!calm) {
        const m = LEAD[i]; if (m && !boss) tone(N(m + up), N(m + up), next, len * 1.5, 'square', .05, music);
        if (i % 4 === 0) tone(130, 42, next, .13, 'sine', .42, music); if (i % 4 === 2) hiss(next, .1, 1900, 900, .15, .8, 'bandpass', music); hiss(next, .03, 9000, 7000, .055, 1, 'highpass', music);
      }
      next += len; step++;
    }
  }
  function sync() { if (!ac) return; const on = opt().bgm && !document.hidden; music.gain.cancelScheduledValues(ac.currentTime); music.gain.setTargetAtTime(on ? (mood === 'den' ? .3 : .22) : 0, ac.currentTime, .12); clearInterval(timer); timer = 0; if (on) { timer = setInterval(bar, 100); bar(); } }
  return { play, sync, unlock, mood(m) { if (m !== mood) { mood = m; sync(); } }, fever(v) { fever = v; }, boss(v) { boss = v; }, state: () => ({ ctx: ac ? ac.state : 'none', live, bgm: !!timer, step, names: Object.keys(FX) }) };
}
