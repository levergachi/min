// 효과음 틀기: snd/fx.mp3 한 파일을 첫 소리 때 한 번만 받아, 이름으로 잘라 쓴다. 아직 못 받았으면 false 를 돌려주고 예전 합성음이 대신한다.
import { SFX_MAP } from './sfxmap.js?v=m2-29';
const URL_ = new URL('../../snd/fx.mp3?v=s1', import.meta.url).href; let buf = null, off = 0, busy = false, dead = 0, turn = {}, live = 0;
/** 앞머리의 자리 맞추기 신호를 찾는다(브라우저마다 mp3 앞 여백이 다르다) */
export function findMark(d, sr) { const n = Math.min(d.length, Math.floor(sr * .5)); let m = 0, at = 0; for (let i = 0; i < n; i++) if (d[i] > m) { m = d[i]; at = i; } if (m < .2) return -1; let i = at; while (i > 0 && d[i] > m * .5) i--; return Math.max(0, i - 7) / sr; }
export async function loadSamples(ctx) {
  if (buf || busy || dead > 2) return !!buf; busy = true;
  try { const r = await fetch(URL_); if (!r.ok) throw 0; const a = await r.arrayBuffer(), b = await new Promise((y, n) => { const p = ctx.decodeAudioData(a, y, n); p && p.then && p.then(y, n); }), o = findMark(b.getChannelData(0), b.sampleRate); if (o < 0) throw 0; buf = b; off = o; } catch { dead++; } finally { busy = false; } return !!buf;
}
export const hasSample = n => !!buf && Object.hasOwn(SFX_MAP, n);
/** play(소리 엔진, 나가는 곳, 이름, { v 크기, r 빠르기, j 흔들림, p 좌우 -1~1, t 늦추기(초) }) → 틀었으면 true */
export function playSample(ctx, out, n, { v = 1, r = 1, j = .05, p = 0, t = 0 } = {}) {
  if (!buf) { loadSamples(ctx); return false; } const L = SFX_MAP[n]; if (!L || live > 34) return false;
  const k = turn[n] = ((turn[n] ?? (Math.random() * L.length | 0)) + 1) % L.length, [at, len] = L[k], s = ctx.createBufferSource(), g = ctx.createGain(), w = ctx.currentTime + t, q = r * (1 + (Math.random() * 2 - 1) * j); s.buffer = buf; s.playbackRate.value = q; g.gain.value = v * (1 - Math.random() * .12); s.connect(g); let e = g;
  if (p && ctx.createStereoPanner) { const a = ctx.createStereoPanner(); a.pan.value = Math.max(-.8, Math.min(.8, p)); g.connect(a); e = a; } e.connect(out); live++; s.onended = () => { live--; e.disconnect(); g.disconnect(); }; s.start(w, off + at, len); return true;
}
export const sampleState = () => ({ ready: !!buf, live, off: +off.toFixed(4), names: Object.keys(SFX_MAP).length, dead });
