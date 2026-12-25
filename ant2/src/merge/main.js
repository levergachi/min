// 개미시티 2D — 합친 판(내 굴 · 러시 · 광장 · 시장). 규칙은 shared/merge.js, 러시 엔진은 ./rush.js.
// 시험판이라 저장 이름이 다르다: 코드 안의 'ac2:v1:*' 는 실제로 'ac2:m1:*' 에 읽고 쓴다. 본편(ac2:v1:*)과 러시 시범판(ant2rush:*) 기록은 처음 한 번 읽기만 한다.
import * as D from '../../shared/den.js?v=n2';
import * as M from '../../shared/merge.js?v=m2-7';
import * as F from '../../shared/fort.js?v=m2-7';
import { createFort } from './fort.js?v=m2-7';
import * as X from '../../shared/rpg.js?v=m2-7';
import * as E from '../../shared/economy.js?v=p2-9';
import { getOrCreate, upgrade, SCHEMA_VERSION } from '../../shared/account.js?v=p2-9';
import * as SV from './safe.js?v=m2-7';
import { WATCHM, closeOf } from './market.js?v=m2-3';
import { createAdmin, tuneOf, banOf, id8 } from './admin.js?v=m2-7';
import * as GD from './guard.js?v=m2-7';
import { fmtMu, USD_F } from '../../shared/portfolio.js?v=p2-9';
import { usSession, usLastClose } from '../../shared/market.js?v=p2-9';
import * as S3 from '../../shared/settle3x.js?v=p2-9';
import { levelTitle } from '../../shared/themes.js?v=p2-9';
import { createSeason } from './season.js?v=m2-7';
import * as SEA from '../../shared/season.js?v=m2-7';
import { createNest } from './nest.js?v=m2-7';
import { createNet, newCode, weekId } from './net.js?v=m2-7';
import { createRush } from './rush.js?v=m2-7';
import { createBoard, BOTS } from './board.js?v=m2-7';
import { createPals } from './pals.js?v=m2-7';
import { botChat, chatReply, praise } from './botlife.js?v=m2-7';
import { createQuotes } from '../quotes.js?v=p2-9';
import { brief } from './facts.js?v=m2-3';
import { createStock } from './stock.js?v=m2-7';
import { createCity } from '../city.js?v=p2-9';
import { createSound } from './sound.js?v=m2-3';
import { createSignals } from './signals.js?v=m2-7';

const KEY = 'ac2:v1:practice', SKEY = 'ac2:v1:settings', NKEY = 'ac2:v1:den', RKEY = 'ac2:v1:rush';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const params = new URLSearchParams(location.search), OFFLINE = params.has('offline'), LOCAL = /^(localhost|127\.)/.test(location.hostname);
const SIM = OFFLINE && params.has('sim') ? (() => { let t0 = Date.now(), b0 = performance.now(); return { ext: {}, price: {}, now: () => t0 + (performance.now() - b0), set(ms) { t0 = ms; b0 = performance.now(); }, session: ms => usSession(ms), lastClose: ms => usLastClose(ms) }; })() : null;
const raw = (() => { try { localStorage.setItem('ac2:v1:probe', '1'); localStorage.removeItem('ac2:v1:probe'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();
const to = k => k.replace(/^ac2:v1:/, 'ac2:m1:'), store = { getItem: k => raw.getItem(to(k)), setItem: (k, v) => raw.setItem(to(k), v), removeItem: k => raw.removeItem(to(k)) };
const cfg = window.LEVER_CONFIG || {};
const HOME = 'https://levergachi.github.io/';

// ── 탭 잠금: 같은 기기의 두 번째 탭은 보기 전용(서로 덮어쓰기 방지)
const TAB = Math.random().toString(36).slice(2), LOCK = 'ac2:v1:lock';
const lockInfo = () => { try { return JSON.parse(store.getItem(LOCK) || 'null'); } catch { return null; } };
const takeover = (() => { try { const v = sessionStorage.getItem('ac2:m1:takeover'); sessionStorage.removeItem('ac2:m1:takeover'); return !!v; } catch { return false; } })();
const lockedByOther = () => { const l = lockInfo(); return !!(l && l.id !== TAB && Date.now() - l.ts < 6000); };
let readonly = !takeover && lockedByOther();
const holdLock = () => { try { store.setItem(LOCK, JSON.stringify({ id: TAB, ts: Date.now() })); } catch { /* 저장 공간 부족: 기록 저장에서 알린다 */ } };
if (!readonly) holdLock();
setInterval(() => { if (readonly) return; if (lockedByOther()) { readonly = true; $('#ro').hidden = false; return; } holdLock(); }, 2000);

// ── 계정
const readRaw = k => { try { return JSON.parse(raw.getItem(k) || 'null'); } catch { return null; } };
const boxA = SV.readBox(store, KEY, a => !!a && a.schema === SCHEMA_VERSION), boxR = SV.readBox(store, RKEY, o => !!o && typeof o === 'object' && !Array.isArray(o));
let moved = null, acc, rushData; const first = boxA.state === 'none' && boxR.state === 'none';
/** 기록이 있는데 읽지 못했다: 원본을 덮지 않도록 저장을 잠그고 물어본다 */
let frozen = !first && (boxA.state !== 'ok' || boxR.state === 'bad');
/** 본편·러시 시범판 기록을 읽어 합친 판의 첫 저장을 만든다(원본은 그대로) */
function bringOld() {
  const a = readRaw('ac2:v1:practice'), ok = a && a.schema === SCHEMA_VERSION, r = readRaw('ant2rush:v2');
  const m = M.migrate(ok ? upgrade(structuredClone(a)) : getOrCreate({ getItem: () => null, setItem() {} }, KEY, 'local-' + Math.random().toString(36).slice(2, 10)).acc, r && r.v === 2 ? r : null, readRaw('ant2rush:v1'), Date.now());
  m.old = !!(ok && (a.stats?.rounds > 0 || a.den?.wins > 0)) || !!r; if (!ok) D.gain(m.acc, 60, 'welcome'); return m;
}
if (first) { moved = bringOld(); acc = moved.acc; rushData = moved.rush; } else { acc = boxA.state === 'ok' ? upgrade(boxA.data) : getOrCreate({ getItem: () => null, setItem() {} }, KEY, 'local-' + Math.random().toString(36).slice(2, 10)).acc; M.ensure(acc); rushData = M.fixRush(boxR.data, Date.now()); if (frozen) readonly = true; }
F.ensure(acc.den); if (!acc.nick) acc.nick = '개미' + String(Math.floor(1000 + Math.random() * 9000));
let saveErr = first && !readonly ? SV.writeAll(store, [[KEY, JSON.stringify(acc)], [RKEY, JSON.stringify(rushData)]]) : '';
if (first && !readonly && !saveErr) for (const k of ['settings', 'den']) { const v = raw.getItem('ac2:v1:' + k); if (v) SV.writeAll(store, [['ac2:v1:' + k, v]]); }
const readJson = (k, d) => { try { return { ...d, ...JSON.parse(store.getItem(k) || '{}') }; } catch { return d; } };
const settings = readJson(SKEY, { muted: true, blocked: [] });
if (first) { const b = readRaw('ant2rush:v2')?.block; if (Array.isArray(b)) settings.blocked = [...new Set([...settings.blocked, ...b.map(String)])]; }
const ui = readJson(NKEY, { tab: 'den', seenScan: '', seenN: [], sfx: true, bgm: true, speed: 1, plz: 'chat', seenVer: '', dstep: 1, dh: .6, ph: .62, pb: .76, clean: false, panned: false, show: { label: 1, wave: 1, talk: 1, arrow: 0, snow: 1, tag: 1 } }); ui.show = { label: 1, wave: 1, talk: 1, arrow: 0, snow: 1, tag: 1, ...ui.show };
const saveUi = () => { if (readonly) return; SV.writeAll(store, [[NKEY, JSON.stringify(ui)], [SKEY, JSON.stringify({ ...settings, blocked: settings.blocked.slice(-200) })]]); };
let dirty = !!saveErr;
/** 두 칸을 함께 적고 다시 읽어 확인한다. 돌려주는 값: ''(성공) · 'hold'(보기 전용) · 오류 이름 */
const save = () => { if (readonly) return 'hold'; const e = SV.writeAll(store, [[KEY, JSON.stringify(acc)], [RKEY, JSON.stringify(rushData)]]); dirty = !!e; if (e && !saveErr) say('저장을 마치지 못했어요. 저장 공간을 확인해 주세요. 예전 기록은 그대로 있어요', 4200); saveErr = e; return e; };
// 첫 안내 상태는 따로 적는다. 지워도 진행 기록에는 영향이 없다
const GKEY = 'ac2:v1:guide', guide = SV.guideOf((() => { try { return store.getItem(GKEY); } catch { return ''; } })(), first && !moved?.old);
const saveGuide = () => { if (!readonly) SV.writeAll(store, [[GKEY, JSON.stringify(guide)]]); }, guideTo = k => { if (SV.guideNext(guide, k)) { saveGuide(); refresh(); } }, guideOn = (...k) => SV.guideOn(guide, ...k);
const DEV = (() => { try { let d = store.getItem('ac2:v1:dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); store.setItem('ac2:v1:dev', d); } return d; } catch { return ''; } })();
setInterval(() => dirty && save(), 2000);
addEventListener('pagehide', () => { rush.save(); save(); saveGuide(); cloudSave(true); if (!readonly && lockInfo()?.id === TAB) store.removeItem(LOCK); });

// ── 그림
const S = (d, w = 26) => '<svg aria-hidden="true" width="' + w + '" height="' + w + '" viewBox="0 0 36 36" stroke-linejoin="round" stroke-linecap="round">' + d + '</svg>';
const ART = {
  atk: '<path d="M21 3 6 21h9l-2 13 17-19H19z" fill="#ffbf26" stroke="#743b16" stroke-width="2.4"/>',
  wall: '<path d="M18 3 32 8v10q-1 10-14 16Q5 28 4 18V8z" fill="#6ec3ff" stroke="#1f4a7a" stroke-width="2.4"/><path d="M18 7v22q10-5 10-12v-6z" fill="#3d8fe0"/>',
  earn: '<path d="M4 15q0-9 9-9h10q9 0 9 9v3H4z" fill="#c98d55" stroke="#5a3518" stroke-width="2.4"/><path d="M4 18h28v13H4z" fill="#e0a86a" stroke="#5a3518" stroke-width="2.4"/><circle cx="18" cy="19" r="5" fill="#ffc53e" stroke="#8a5a10" stroke-width="2"/>',
  coin: '<circle cx="18" cy="18" r="14" fill="#ffc53e" stroke="#aa5917" stroke-width="2.4"/><path d="m18 10 5 8-5 8-5-8z" fill="#c77b14"/>',
  usd: '<rect x="3" y="9" width="30" height="19" rx="4" fill="#5fc98d" stroke="#1d6a43" stroke-width="2.4"/><circle cx="18" cy="18.500" r="5.500" fill="#e8fff1" stroke="#1d6a43" stroke-width="2"/>',
  book: '<path d="M7 6h9q2 0 2 3v22q0-3-3-3H7zM29 6h-9q-2 0-2 3v22q0-3 3-3h8z" fill="#fff" stroke="#8a3b2a" stroke-width="2.4" stroke-linejoin="round"/><path d="M10 12h5M10 17h5M22 12l2 2 3-4M22 20l2 2 3-4" fill="none" stroke="#28766A" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  cal: '<rect x="5" y="7" width="26" height="24" rx="5" fill="#fff" stroke="#8a3b2a" stroke-width="2.4"/><path d="M5 14V12q0-5 5-5h16q5 0 5 5v2z" fill="#f0604d" stroke="#8a3b2a" stroke-width="2.4"/><path d="m12 22 4 4 8-8" fill="none" stroke="#1f8a5b" stroke-width="3.400"/>',
  cup: '<path d="M10 5h16v10q0 8-8 8t-8-8z" fill="#ffc53e" stroke="#8a5a10" stroke-width="2.4"/><path d="M10 8H5q0 8 6 8m15-8h5q0 8-6 8M18 23v5m-7 3h14" fill="none" stroke="#8a5a10" stroke-width="2.8"/>',
  tv: '<rect x="4" y="8" width="28" height="20" rx="6" fill="#e5384b" stroke="#7a1420" stroke-width="2.4"/><path d="m15 13 8 5-8 5z" fill="#fff"/>',
  gift: '<circle cx="12" cy="12" r="6" fill="#ffb27a" stroke="#7a3e16" stroke-width="2.4"/><circle cx="25" cy="14" r="5" fill="#9ad8ff" stroke="#1f4a7a" stroke-width="2.4"/><path d="M3 30q0-10 9-10t9 10zm18 0q0-6-2-8 2-2 6-2 8 0 8 10z" fill="#fff" stroke="#5a4632" stroke-width="2.4"/>',
  eye: '<path d="M3 18Q18 1 33 18 18 35 3 18z" fill="#fff" stroke="#4a3b2c" stroke-width="2.8"/><circle cx="18" cy="18" r="6" fill="#4a3b2c"/>',
  eyeoff: '<path d="M3 18Q18 1 33 18 18 35 3 18z" fill="#efe4d0" stroke="#4a3b2c" stroke-width="2.8"/><path d="M6 31 30 5" stroke="#c4581a" stroke-width="4" stroke-linecap="round"/>',
  menu: '<path d="M6 10h24M6 18h24M6 26h24" stroke="#4a3b2c" stroke-width="4" stroke-linecap="round"/>',
  gear: '<path d="M15 4h6l1 4 4 2 4-1 3 5-3 3v2l3 3-3 5-4-1-4 2-1 4h-6l-1-4-4-2-4 1-3-5 3-3v-2l-3-3 3-5 4 1 4-2z" fill="#c9bfb2" stroke="#4a3b2c" stroke-width="2.4"/><circle cx="18" cy="18" r="5" fill="#fff" stroke="#4a3b2c" stroke-width="2.4"/>',
  den: '<path d="M4 31Q6 9 18 6q12 3 14 25z" fill="#d99a5b" stroke="currentColor" stroke-width="2.6"/><path d="M12 31V24q0-6 6-6t6 6v7z" fill="#4a2f1c"/>',
  plaza: '<path d="M7 5h22q4 0 4 4v13q0 4-4 4H17l-8 6v-6H7q-4 0-4-4V9q0-4 4-4z" fill="#ffdf9a" stroke="currentColor" stroke-width="2.6"/><path d="M11 13h14m-14 6h9" stroke="#7a4a20" stroke-width="3"/>',
  signal: '<rect x="11" y="3" width="14" height="30" rx="7" fill="#4a3b2c" stroke="currentColor" stroke-width="2.6"/><circle cx="18" cy="10" r="3.600" fill="#e5384b"/><circle cx="18" cy="18" r="3.600" fill="#ffc53e"/><circle cx="18" cy="26" r="3.600" fill="#4fdc8a"/>',
  son: '<path d="M5 14h6l8-7v22l-8-7H5z" fill="#ffc53e" stroke="#4a3b2c" stroke-width="2.4"/><path d="M24 12q5 6 0 12m4-16q9 10 0 20" fill="none" stroke="#4a3b2c" stroke-width="2.8"/>',
  soff: '<path d="M5 14h6l8-7v22l-8-7H5z" fill="#cfc3b0" stroke="#4a3b2c" stroke-width="2.4"/><path d="m25 13 8 10m0-10-8 10" stroke="#d92f43" stroke-width="3.2"/>',
  bolt: '<path d="M21 3 6 21h9l-2 13 17-19H19z" fill="#ffd23e" stroke="#743b16" stroke-width="2.4"/>',
  fire: '<path d="M18 3q2 7 7 11 5 5 4 11-2 8-11 8T7 25q-1-7 5-12 1 4 3 5 3-6 3-15z" fill="#ff6a2a" stroke="#7a2410" stroke-width="2.4"/><path d="M18 19q5 4 4 8-1 4-4 4t-4-4q0-4 4-8z" fill="#ffd86a"/>',
  ice: '<path d="M18 3v30M5 10.500l26 15m0-15-26 15M18 9l-4-4m4 4 4-4m-4 22-4 4m4-4 4 4" stroke="#2b86c5" stroke-width="3.4" fill="none"/>',
  swarm: '<g fill="#8a5634" stroke="#3a2413" stroke-width="2"><circle cx="9" cy="14" r="5"/><circle cx="21" cy="10" r="5"/><circle cx="27" cy="22" r="5"/><circle cx="14" cy="26" r="5"/></g><path d="M16 18h12m-4-4 4 4-4 4" stroke="#ffc53e" stroke-width="3.2" fill="none"/>',
  rocket: '<path d="M22 4q9-2 10 0 2 1 0 10-3 9-13 14l-9-9Q15 7 22 4z" fill="#fff" stroke="#4a3b2c" stroke-width="2.4"/><circle cx="23" cy="13" r="3.4" fill="#6ec3ff" stroke="#1f4a7a" stroke-width="2"/><path d="m11 18-7 2 5 5m9 1-2 7-5-5M8 28l-4 4" fill="none" stroke="#e5384b" stroke-width="3.2"/>',
  rush: '<path d="m7 4 14 14-4 4L3 8zM29 4 15 18l4 4L33 8z" fill="#e8edf4" stroke="currentColor" stroke-width="2.4"/><path d="m11 23 7-5 7 5 6 7-4 4-9-8-9 8-4-4z" fill="#f28537" stroke="currentColor" stroke-width="2.4"/>',
  mine: '<path d="M18 4 31 10.500v15L18 32 5 25.500v-15z" fill="#fff" stroke="#4a5a78" stroke-width="2.4"/><path d="M5 10.500 18 17l13-6.500M18 17v15" fill="none" stroke="#4a5a78" stroke-width="2.2"/>',
  farm: '<path d="M14 18h8v13h-8z" fill="#f2e2c4" stroke="#4a3b2c" stroke-width="2.4"/><path d="M4 19Q6 5 18 5t14 14z" fill="#c76bb0" stroke="#4a3b2c" stroke-width="2.4"/><circle cx="13" cy="13" r="2.600" fill="#fff"/><circle cx="22" cy="11" r="2.200" fill="#fff"/>',
  camp: '<path d="M3 31 18 6l15 25z" fill="#e8523f" stroke="#4a3b2c" stroke-width="2.4"/><path d="M12 31 18 18l6 13z" fill="#4a2f1c"/>',
  lab: '<path d="M14 4h8v9l9 18H5l9-18z" fill="#e8f6ff" stroke="#1f4a7a" stroke-width="2.4"/><path d="M11 21h14l5 9H6z" fill="#5fc98d"/>',
  smith: '<path d="M5 6h19v9H5z" fill="#c9d3e0" stroke="#4a3b2c" stroke-width="2.4"/><path d="M12 15h6v17h-6z" fill="#a4714a" stroke="#4a3b2c" stroke-width="2.4"/>',
  play: '<circle cx="18" cy="18" r="14" fill="#ffc53e" stroke="#4a3b2c" stroke-width="2.4"/><path d="M4 18q14-10 28 0M18 4q-9 14 0 28" fill="none" stroke="#c9507e" stroke-width="3.400"/>',
  queen: '<path d="M4 28 3 9l9 8 6-12 6 12 9-8-1 19z" fill="#ffc53e" stroke="#8a5a10" stroke-width="2.4"/><circle cx="18" cy="21" r="3" fill="#e5384b"/>',
  hall: '<path d="M3 13 18 4l15 9z" fill="#f2dfbe" stroke="#4a3b2c" stroke-width="2.4"/><path d="M7 14v14m7-14v14m8-14v14m7-14v14M4 31h28" stroke="#4a3b2c" stroke-width="3.400"/>',
  pal: '<circle cx="12" cy="14" r="7" fill="#ffc53e" stroke="#4a3b2c" stroke-width="2.4"/><circle cx="25" cy="14" r="7" fill="#5fc98d" stroke="#4a3b2c" stroke-width="2.4"/><path d="M18 33 9 25q-3-5 2-7 4-1 7 3 3-4 7-3 5 2 2 7z" fill="#e8523f" stroke="#4a3b2c" stroke-width="2.4"/>',
  x: '<path d="M9 9l18 18M9 27 27 9" stroke="currentColor" stroke-width="3.400" fill="none"/>',
};
const icon = (k, w) => S(ART[k], w), SUGAR = S('<path d="M18 4 31 10.500v15L18 32 5 25.500v-15z" fill="#fff" stroke="#4a5a78" stroke-width="2.4"/><path d="M5 10.500 18 17l13-6.500M18 17v15" fill="none" stroke="#4a5a78" stroke-width="2.2"/><path d="m8 16 5 2.500v5L8 21z" fill="#8fe3ff"/>', 22);

// ── 소리: 광장·러시에서는 러시 쪽 음악 하나만 나온다
const snd = createSound(() => ({ sfx: ui.sfx, bgm: ui.bgm && (ui.tab === 'den' || ui.tab === 'signal') })), play = (k, n) => snd.play(k, n);
let toastT, act = null;
addEventListener('pointerdown', e => { const q = e.composedPath?.()[0], b = q?.closest?.('button,[role=button]'); act = { b: (b || { getBoundingClientRect: () => ({ top: e.clientY - 20, bottom: e.clientY + 20 }) }).getBoundingClientRect(), at: performance.now() }; }, true);
function say(m, ms = 2500) {
  const a = $('#toast'), app = $('#app').getBoundingClientRect(), big = document.documentElement.classList.contains('bigtx'); a.textContent = m; a.hidden = false; a.classList.toggle('stay', big); a.onclick = big ? () => { a.hidden = true; } : null;
  const h = a.offsetHeight, lo = $('#top').getBoundingClientRect().bottom - app.top + 8, hi = ($('#app').classList.contains('fight') ? app.height : $('nav').getBoundingClientRect().top - app.top) - h - 8, on = act && performance.now() - act.at < 2600;
  let y = on ? act.b.bottom - app.top + 8 : hi - 96; if (on && y > hi) y = act.b.top - app.top - h - 8; a.style.top = Math.max(lo, Math.min(hi, y)) + 'px'; clearTimeout(toastT); if (!big) toastT = setTimeout(() => a.hidden = true, ms);
}
async function copyText(text, ok) { try { await navigator.clipboard.writeText(text); say(ok || '복사했어요'); } catch { say('복사할 수 없어요'); } }

// ── 시트
let focusBefore = null, sheetBack = null;
const under = on => { for (const el of $('#app').children) if (el.id !== 'shade' && el.id !== 'toast') el.inert = on; };
function closeSheet() { if ($('#shade').hidden) return; $('#shade').hidden = true; $('#shade').className = ''; $('#sheet').innerHTML = ''; sheetBack = null; under(false); const f = focusBefore; (f?.el?.isConnected ? f.el : f?.id ? document.getElementById(f.id) : null)?.focus?.({ preventScroll: true }); }
/** opt.back: 뒤로 눌렀을 때 돌아갈 앞 화면 · opt.full: 화면 전체를 쓰는 집중 판 */
function modal(title, html, opt) {
  if ($('#shade').hidden) focusBefore = { el: document.activeElement, id: document.activeElement?.id };
  $('#shade').hidden = false; $('#shade').className = opt?.full ? 'full' : ''; sheetBack = opt?.back || null; under(true);
  $('#sheet').innerHTML = '<h2 id="heading"><span>' + title + '</span><button id="close" aria-label="닫기">' + icon('x', 24) + '</button></h2>' + html;
  $('#close').onclick = closeSheet; $('#sheet').scrollTop = 0; $('#sheet').tabIndex = -1; $('#sheet').focus({ preventScroll: true });
}
$('#shade').onclick = e => { if (e.target === $('#shade')) closeSheet(); };
const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';

// ── 서버·시세·모의투자
const net = createNet(OFFLINE ? null : cfg, { onStatus: () => { whoLine(); stock?.render(); }, onPeers: () => whoLine(), onPeer: (id, v) => v ? rush.peerIn(id, v) : rush.peerOut(id), onChat: m => { if (!muted(m.uid)) chatIn(m); }, onQuote: (s, row, rt) => quotes.ingest(s, row, rt), onError: () => {} });
let stock = null, quoteDirty = false, cityP = null;
const quotes = createQuotes({ net, finnhubKey: OFFLINE ? '' : cfg.finnhubKey, onChange: () => { quoteDirty = true; } });
setInterval(() => quotes.fixtureTick(), 3000);
const onSaveInvest = () => { dirty = true; save(); cloudSave(true); refresh(); };
const city = createCity({ $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: onSaveInvest, store, copy: copyText, spendGold: () => false, openChat: sym => { selectTab('plaza'); $('#chatin').value = '$' + sym + ' '; $('#chatin').focus(); } });
/** 실제 종가를 가격표에 채운다. 더 새 시세가 이미 있으면 그대로 둔다 */
function fillCloses() { for (const w of WATCHM) { const c = closeOf(city.st.items[w.sym]), q = quotes.live[w.sym]; if (c && (!q || q.ts < c.ts)) { quotes.ingest(w.sym, c, Date.now()); if (quotes.live[w.sym]) quotes.live[w.sym].src = '종가'; } } }
let closeAt = 0;
/** 장이 닫혀 있을 때 마지막 종가가 자료보다 새로우면 하나씩 물어본다(1.3초에 하나) */
async function freshCloses() { if (OFFLINE || Date.now() - closeAt < 600000 || usSession(Date.now()).open) return; closeAt = Date.now(); const lc = usLastClose(Date.now()); for (const w of WATCHM) { const q = quotes.live[w.sym]; if ($('#stock').hidden) { closeAt = 0; return; } if (!lc || (q && q.ts >= lc - 900000)) continue; const f = await quotes.finnhub(w.sym); if (f) { quotes.ingest(w.sym, f, Date.now()); if (net.st.status === 'online') net.writeQuote(w.sym, { p: f.p, pc: f.pc || 0, ts: f.ts }).catch(() => {}); } await new Promise(r => setTimeout(r, 1300)); } }
const loadCity = () => cityP || (cityP = city.load().then(() => { fillCloses(); stock.render(); refresh(); freshCloses(); }));     // 종가 자료(약 800KB)는 모의투자를 열 때만 받는다
stock = createStock({ cloud: () => cloudSave(true), seedNote: () => { const n = ui.seedNote | 0; if (n) { delete ui.seedNote; saveUi(); } return n; }, icon: s => iconHtml('ant:' + s, 44), $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: onSaveInvest, quotes, net, sim: SIM, city, readonly: () => readonly, offlineOk: () => OFFLINE, onTrade: () => { publishInvest(true); } });
stock.bind();

// ── 화면(캔버스)
let rushReady = false, rsel = 'earn', npcSay = 0; const reducedNow = reduced;
const roomLv = k => D.KINDS.includes(k) ? acc.den.up[k] : acc.den.rx[k] | 0, roomCost = k => D.KINDS.includes(k) ? M.costOf(acc.den, k) : X.roomCost(k, roomLv(k)), roomOpen = k => rushData.stage >= X.ROOMS[k].from, roomFull = k => !D.KINDS.includes(k) && roomLv(k) >= X.ROOM_MAX, canRoom = k => roomOpen(k) && !roomFull(k) && acc.gold >= roomCost(k);
const TALK = { any: ['영차영차', '오늘도 출근!', '여왕님 만세', '간식 시간이다', '굴이 넓어졌네', '나도 언젠가 대표로!'], mine: ['설탕이 반짝!', '달다 달아'], farm: ['버섯이 쑥쑥', '물 줬어요'], camp: ['원정 가고 싶다', '모닥불 최고'], lab: ['실험 성공!', '차트 연구 중'], smith: ['깡! 깡!', '뜨거워요'], play: ['미끄럼틀!', '볼풀 최고'], hall: ['나도 저기 서고 싶다'], queen: ['여왕님 안녕하세요'], earn: ['골드 차곡차곡'] };
const field = createNest($('#game'), {
  reduced, kit: () => rush.kit, prop: (a, b) => rush.kit.prop(a, b), state: () => ({ lv: { ...acc.den.up, ...acc.den.rx }, stage: rushData.stage, snow: [12, 1, 2].includes(+dayKey().slice(5, 7)) }), hero: () => rush.hero(), dressKey: () => rush.dressKey(), art: id => (rush.kit.CH[id] || {}).a || rush.kit.HERO, pets: () => rushData.peq,
  crew: () => { const own = Object.keys(rushData.ch).sort((a, b) => rush.cg(b) - rush.cg(a)).slice(0, 8), base = ['w1', 'w2', 'w3', 'w4']; return own.length >= 6 ? own : [...own, ...base].slice(0, 6); }, best: () => Object.keys(rushData.ch).sort((a, b) => rush.cg(b) - rush.cg(a)).slice(0, 3).map(id => ({ id, a: rush.kit.CH[id].a })),
  say: (id, r) => { const L = [...(TALK[r] || []), ...TALK.any]; return L[Math.floor(Math.random() * L.length)]; }, guest: () => visit,
  tap: id => { if (id === 'guest') visitSheet(); else if (id.startsWith('ant:')) { const c = rush.kit.CH[id.slice(4)]; if (c) say(rush.label(c.id) + (brief(c.id) ? ' (' + brief(c.id) + ')' : '')); play('tap'); } else { pickRoom(id); if (deck.step() === 0) deck.set(1); } },
});
const iconHtml = (k, p) => { const [a, b] = [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)]; if (!rushReady) return ''; if (a === 'ant' && !rush.kit.CH[b]) return ''; const key = k + p; if (!iconHtml.c[key]) { const q = document.createElement('canvas'); q.width = q.height = p * 2; rush.kit.with(q.getContext('2d'), () => { const x = q.getContext('2d'), art = a === 'ant' ? rush.kit.CH[b].a : a === 'bot' ? BOTS.find(o => o.id === b).a : a === 'ch' ? (rush.kit.CH[b] || { a: rush.kit.HERO }).a : rush.hero(), z = p * 2 / (art.bk ? 88 : 68); x.lineCap = x.lineJoin = 'round'; x.translate(p, p); x.scale(z, z); x.translate(-1, 8); rush.kit.ant(art, .6); }); iconHtml.c[key] = q.toDataURL(); } return '<img alt="" width="' + p + '" height="' + p + '" src="' + iconHtml.c[key] + '">'; }; iconHtml.c = {};
let faces = [], faceKey = '';
function myFace() { const k = rush.dressKey(); if (k === faceKey) return; faceKey = k; delete iconHtml.c['me:44']; faces[0] = iconHtml('me:', 44); $('#face').innerHTML = faces[0]; }
$('#game').addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); field.pan({ ArrowUp: -60, ArrowDown: 60 }[e.key] || 0); } });
const peerHue = uid => [...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
function peerList() { return rush.peers(); }
function whoLine() { const on = net.st.status === 'online'; $('#whoat').textContent = on ? (rush.count() + 1) + '명 접속' : net.st.status === 'connecting' ? '광장 연결 중…' : '연습 광장'; }

// ── 전투: 규칙은 0.1초씩, 화면은 매 프레임
// 성은 가운데 있고 적은 사방에서 온다. 규칙은 shared/fort.js, 그림과 배치는 ./fort.js
const ft = () => acc.den.ft || F.ensure(acc.den);
const ownAnts = () => Object.keys(rushData.ch).filter(id => rush.kit.CH[id]).map(id => ({ id, ...rush.duty(id) })).sort((a, b) => F.antPower(b) - F.antPower(a));
const fortCtx = (slot = ft().slot) => ({ atk: D.atkOf(acc.den.up.atk, acc.level), wall: D.wallOf(acc.den.up.wall), ants: rushReady ? Object.fromEntries(Object.values(slot).filter(v => v.startsWith('a:') && rushData.ch[v.slice(2)]).map(v => [v.slice(2), rush.duty(v.slice(2))])) : {} });
/** 이번 주 놀이가 성에 주는 변화와, 친구가 보낸 도움 개미를 새 전투에 얹는다 */
function muster() {
  const c = fortCtx(), m = rushReady ? SEA.mods(rushData, Date.now(), 'fort') : {}, r = F.fight(ft(), { ...c, atk: c.atk * (m.dps || 1), wall: c.wall * (m.brick ? 1 + (m.brick - 1) / 2 : 1) }); if (m.hp) for (const q of r.queue) q.hp *= m.hp;
  const g = rushReady ? pals.guard() : null, d = g && F.DUTY[g.role]; if (d) r.T.push({ id: 'guard', v: 'a:' + g.id, ant: g.id, nick: g.nick, s: -1, r: 0, x: 34, y: 40, cd: .4, off: 0, d, pw: F.antPower(g) }); return r;
}
let fight = muster(), weak = '', ups = 0;
function newWave() { fight = muster(); fort.wave(); snd.boss(fight.boss); }
function happen(evs) {
  const seen = ui.tab === 'den', out = seen && fortOn();
  for (const e of evs) {
    if (e.type === 'end') { endWave(); continue; }
    if (out) fort.act(e); if (!seen) continue;
    if (e.type === 'spawn' && e.boss) play('boss'); if (e.type === 'kill' && e.boss) play('bosskill'); if (!out && (e.type === 'win' || e.type === 'lose')) field.act(e);
  }
}
/** 굴 속 그림의 땅 위 전투: 성으로 다가오는 적을 거리로만 보여 준다 */
const skirmish = () => ({ wave: fight.wave, mobs: fight.mobs.slice(0, 24).map(m => ({ id: m.id, x: Math.hypot(m.x, m.y) / F.FIELD * 1.2, hp: m.hp, max: m.max, boss: m.b, type: m.k })) });
let auto10 = 0, autoN = 0;
function tick() {
  if (readonly || rush.battling()) return;      // 러시 전투 중에는 굴 그림을 쉰다(골드는 시간으로 계속 쌓인다)
  happen(F.step(fight));
  if (++auto10 % 5 === 0 && acc.den.auto) { let n = 0; while (n++ < 4) { const k = M.autoUp(acc, rushData.stage); if (!k) break; if (D.KINDS.includes(k)) bump(k); autoN++; dirty = true; } }
}
const harvest = () => { if (readonly) return 0; const g = M.collect(acc, rushData.stage, Date.now()); if (M.takeSugar(acc.den, rushData)) dirty = true; return g; };
function endWave() {
  const d = acc.den, lost = !fight.win, r = F.settle(ft(), fight), g = harvest(); d.best = Math.max(d.best, d.ft.best); d.hold = d.ft.hold;      // 옛 파도 번호와 승리 수는 그대로 둔다. hold 는 자동 키우기가 망루·성벽을 먼저 키우게 한다
  if (g && ui.tab === 'den') { field.coin(D.short(g)); play('coin'); }
  if (fight.win && E.addXp(acc, 3, dayKey())) { if (!rush.battling()) say('레벨 ' + acc.level + '! ' + levelTitle(acc.level)); play('level'); }
  if (fight.win && rushReady) { rush.did('fort'); SEA.record(rushData, 'wave', fight.wave); }
  if (r.boss) {
    const sd = M.seedFor(acc.invest, 'boss', dayKey(), tune().seed);
    if (sd > 0) { if (ui.tab === 'den') { field.seed('+$' + sd); play('seed'); } }
  }
  if (lost) { const why = fort.lost(r.why, fight); weak = 'wall'; if (ui.tab === 'den' && fortOn() && fst() === 0) say(why.t, 3600); } else { fort.won(r); if (!d.hold) weak = ''; }
  newWave(); dirty = true; save(); cloudSave();
}
const HIDE = { label: 0, wave: 0, talk: 0, arrow: 0, snow: 0 }, SHOWN = [['label', '방 이름표'], ['wave', '파도 표시'], ['talk', '개미 말풍선'], ['arrow', '업그레이드 화살표'], ['snow', '눈 내림'], ['tag', '전투 중 이름표']];
const buildSkills = () => {}, hud = () => {};
function ctl() { const on = ui.sfx || ui.bgm; $('#sndb').innerHTML = icon(on ? 'son' : 'soff', 26) + '<span>소리 ' + (on ? '켜짐' : '꺼짐') + '</span>'; $('#sndb').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); $('#eye').innerHTML = icon(ui.clean ? 'eyeoff' : 'eye', 24); $('#eye').setAttribute('aria-pressed', String(!!ui.clean)); $('#eye').setAttribute('aria-label', ui.clean ? '화면 표시 모두 보기' : '화면 깔끔하게 보기'); $('#app').classList.toggle('clean', !!ui.clean); $('#wave').classList.toggle('off', !ui.show.wave); }
function clean(v) { ui.clean = v; saveUi(); ctl(); visitTick(); play('tap'); say(v ? '깔끔하게 볼게요. 눈 단추를 다시 누르면 돌아와요' : '표시를 다시 켰어요'); }
function menu(on) { if (on) $('#toast').hidden = true; $('#menu').hidden = !on; $('#menub').setAttribute('aria-expanded', String(on)); }

// ── 오늘의 방문: 매일 손님(하루 5번)과 특별 손님(하루 3번). 누가 오는지는 예전과 같은 자료로 정하지만, 시세를 열어 볼 필요는 없다
let guest = null, guestAt = Date.now() + 9000, visit = null;
function guestTick() {
  if (readonly) return; const L = signals.list(), n = L && D.nextGuest(acc.den, L, dayKey());
  if (guest && (!n || n.t !== guest.sig.t)) guest = null;
  if (!guest && n && Date.now() > guestAt) { guest = { sig: n, sym: n.t, grade: n.g, x: 395 }; visitPaint(); }
}
const sigOf = t => (signals.list() || []).find(s => s.t === t);
function onSignals(d) {
  const add = M.newSignals(d.signals, ui.known), all = d.signals.filter(s => M.top(s.g)).map(s => s.t); ui.known = all.slice(0, 200);
  ui.visits = [...new Set([...add, ...(ui.visits || [])])].filter(t => all.includes(t)).slice(0, M.VISIT_MAX); saveUi(); visitTick();
}
/** 아직 선물을 안 받은 특별 손님 */
const specials = () => M.visitLeft(acc.den, dayKey()) > 0 ? (ui.visits || []).filter(q => !acc.den.nv.done.includes(q) && sigOf(q)).slice(0, M.visitLeft(acc.den, dayKey())) : [];
function visitTick() {
  const t = specials()[0]; if (!t) visit = null; else if (!visit || visit.sym !== t) { visit = { sig: sigOf(t), sym: t, x: reduced ? 268 : 395 }; if (!document.hidden && !guideOn('new', 'play')) { play('guest'); if (ui.tab !== 'den' && !rush.battling()) say('내 굴에 손님이 왔어요. 편할 때 만나 보세요'); } }
  visitPaint();
}
function visitPaint() {
  const n = specials().length + (guest ? 1 : 0), hide = !n || ui.tab !== 'den' || ui.clean || guideOn('new', 'play'); $('#newsig').hidden = hide; $('#t-den').classList.toggle('dot', !!n && ui.tab !== 'den' && !guideOn('new', 'play')); if (hide) return;
  const who = visit?.sym || guest.sym, key = who + n; if ($('#newsig').dataset.k === key) return; $('#newsig').dataset.k = key;
  $('#newsig').innerHTML = '<button id="nvgo">' + (iconHtml('ant:' + who, 34) || iconHtml('ch:', 34)) + '<span><b>오늘의 방문</b><small>기다리는 손님 ' + n + '명</small></span><strong>선물 보기</strong></button>'; $('#nvgo').onclick = visitSheet;
}
const drop = t => { ui.visits = (ui.visits || []).filter(q => q !== t); saveUi(); };
function visitSheet() {
  play('ok'); const L = specials(), g = guest, row = (sym, n, what, id) => '<div class="vrow"><span class="qi">' + (iconHtml('ant:' + sym, 44) || iconHtml('ch:', 44)) + '</span><div><b>' + esc(n) + '</b><small>' + what + '</small></div><button class="go" ' + id + '>받기</button></div>', nm = t => rush.kit.CH[t] ? rush.label(t) : t;
  modal('오늘의 방문', L.map(t => { const q = M.visitGift(sigOf(t).g, acc.den, rushData.stage); return row(t, nm(t), '특별 손님 · 골드 ' + D.short(q.gold) + ' · 각설탕 ' + q.sugar + ' · 강화석 ' + q.stone, 'data-sp="' + esc(t) + '"'); }).join('')
    + (g ? row(g.sym, nm(g.sym), '매일 손님 · 골드 ' + D.short(M.guestGold(acc.den, rushData.stage)) + ' · 각설탕 ' + M.GUEST_SUGAR, 'data-dg="1"') : '') + (!L.length && !g ? '<p class="mid">지금 기다리는 손님이 없어요. 조금 뒤에 또 놀러 와요.</p>' : '')
    + '<p class="tiny">매일 손님 ' + D.guestDay(acc.den, dayKey()).done.length + '/' + D.GUEST_MAX + ' · 특별 손님 ' + (M.VISIT_MAX - M.visitLeft(acc.den, dayKey())) + '/' + M.VISIT_MAX + '. 시장 화면을 보지 않아도 선물은 똑같아요.</p>');
  $$('#sheet [data-sp]').forEach(b => b.onclick = () => { const t = b.dataset.sp, q = sigOf(t); if (readonly || !q || b.disabled) return; b.disabled = true; const o = M.claimVisit(acc, rushData, t, q.g, dayKey()); drop(t); visit = null; if (o) { play('seed'); field.coin(D.short(o.gold)); say('골드 +' + D.short(o.gold) + ' · 각설탕 +' + o.sugar + ' · 강화석 +' + o.stone); } save(); visitTick(); refresh(); visitSheet(); });
  $$('#sheet [data-dg]').forEach(b => b.onclick = () => { if (readonly || !guest || b.disabled) return; b.disabled = true; const n = M.claimGuest(acc, rushData, guest.sym, dayKey()); guest = null; guestAt = Date.now() + 40000; if (n) { play('seed'); field.coin(D.short(n)); say('골드 +' + D.short(n) + ' · 각설탕 +' + M.GUEST_SUGAR); } save(); guestTick(); visitPaint(); refresh(); visitSheet(); });
}
setInterval(() => { if (!document.hidden && signals.stale(600000)) signals.load(); }, 60000);
let prev = performance.now(), presAt = 0, stockAt = 0;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;
  if (!document.hidden && ui.tab === 'den') {
    if (visit && visit.x > 268) visit.x = Math.max(268, visit.x - dt * 46); if (!ui.panned && field.cam > 40) { ui.panned = true; saveUi(); } if (fortOn()) fort.draw(dt, fight); else field.draw(dt, { fight: skirmish(), guest: visit, hint: !ui.panned && !ui.clean && !guideOn('new'), show: ui.clean ? HIDE : ui.show, can: guideOn('new') ? [] : Object.keys(X.ROOMS).filter(k => canRoom(k) && (roomLv(k) < 1 || k === rsel || acc.gold > roomCost(k) * 2)) });
  }
  if (!document.hidden) {
    if (now - presAt > 500) { presAt = now; net.presence(); }
    if (quoteDirty && now - stockAt > 1000) { stockAt = now; quoteDirty = false; if (!$('#stock').hidden) stock.render(); refresh(); }
  }
  requestAnimationFrame(loop);
}
let logicAt = performance.now(), acc10 = 0, hudN = 0;
setInterval(() => {
  const n = performance.now(), dt = Math.min(2, (n - logicAt) / 1000); logicAt = n; if (document.hidden) return;
  acc10 += dt; let g = 0; while (acc10 >= D.TICK && g++ < 80) { acc10 -= D.TICK; tick(); }
  hud(); if (++hudN % 5 === 0) refresh(); if (hudN % 60 === 0 && harvest()) dirty = true; if (hudN % 20 === 0) { guestTick(); visitTick(); }
}, 50);
let hidAt = 0;
document.addEventListener('visibilitychange', () => { prev = logicAt = performance.now(); if (document.hidden) { save(); hidAt = Date.now(); } else if (hidAt) { if (Date.now() - hidAt > 60000) cloudSeen = 0; hidAt = 0; restReward(); } });

// ── 내 굴: 그림 속 방을 누르거나 아래 단추로 고른다
const SPOTS = [...Object.keys(X.ROOMS), 'hall'], hp = L => Math.min(50, L * .5).toFixed(1).replace('.0', '') + '%', eff = (k, L) => k === 'atk' ? '+' + hp(L) : k === 'wall' ? '+' + hp(L) : k === 'earn' ? '×' + D.earnOf(L).toFixed(2) : X.roomText(k, L);
$('#rooms').innerHTML = SPOTS.map(k => '<button class="rchip" data-r="' + k + '" id="r-' + k + '">' + icon(k, 26) + '<b></b><small>' + (k === 'hall' ? '전당' : X.ROOMS[k].n) + '</small></button>').join('');
$$('.rchip').forEach(b => b.onclick = () => pickRoom(b.dataset.r));
function pickRoom(k) { if (fortOn()) view('nest'); rsel = k; field.sel = k; field.focus(k); play('tap'); refresh(); const b = $('#r-' + k); if (b) $('#rooms').scrollTo({ left: b.offsetLeft - 90, behavior: reduced ? 'auto' : 'smooth' }); }
const EXTRA = { camp: ['원정 보내기', () => selectTab('rush', 'dun:trip')], smith: ['장비 강화', () => selectTab('rush', 'gear')], play: ['펫 보기', () => selectTab('rush', 'pet:pet')], hall: ['도감 보기', () => selectTab('rush', 'pet:ant')], lab: ['전직·성장', () => selectTab('rush', 'up:job')] };
function roomHtml(k) {
  let h;
  if (k === 'hall') h = '<span class="ri">' + icon('hall', 34) + '</span><div class="rt"><b>명예의 전당</b><small>모은 종목 개미 ' + Object.keys(rushData.ch).length + ' / ' + rush.chars.length + '</small></div><button class="up can" data-x="hall">도감 보기</button>';
  else { const R_ = X.ROOMS[k], l = roomLv(k), open = roomOpen(k), c = roomCost(k), can = canRoom(k); h = '<span class="ri">' + icon(k, 34) + '</span><div class="rt"><b>' + R_.n + ' <em>' + (l ? 'Lv.' + l : '') + '</em></b><small>' + (open ? R_.t + ' ' + (l ? eff(k, l) + ' → ' : '') + '<u>' + (roomFull(k) ? '최고 단계' : eff(k, l + 1)) + '</u>' : '러시 스테이지 ' + R_.from + '에 지을 수 있어요') + '</small>' + (EXTRA[k] && l ? '<button class="lnk" data-x="' + k + '">' + EXTRA[k][0] + ' ›</button>' : '') + '</div><button class="up' + (can ? ' can' : '') + '" data-k="' + k + '"' + (open && !roomFull(k) ? '' : ' disabled') + ' aria-label="' + R_.n + (l ? ' 키우기 ' : ' 짓기 ') + D.short(c) + '골드"><span>' + (l ? '키우기' : '짓기') + '</span><b>' + icon('coin', 15) + D.short(c) + '</b></button>'; }
  return h;
}
function roomPaint(el, k) { const h = roomHtml(k); if (el.dataset.h === h) return; el.dataset.h = h; el.innerHTML = h; for (const b of el.querySelectorAll('[data-x]')) b.onclick = () => EXTRA[b.dataset.x][1](); bindUp(el); }
function roomCard() {
  roomPaint($('#roomcard'), rsel); if ($('#rlist').hidden) return;
  for (const k of SPOTS) { const el = $('#l-' + k); roomPaint(el, k); el.classList.toggle('off', k !== 'hall' && !roomOpen(k)); el.classList.toggle('on', rsel === k); el.classList.toggle('need', weak === k); }
}
function grow(k, quiet) {
  if (readonly) { say('다른 탭에서 하는 중이에요'); return false; }
  const c = roomCost(k), l0 = roomLv(k), base = D.KINDS.includes(k); if (!roomOpen(k)) return false;
  if (!(base ? M.up(acc, k) : M.roomUp(acc, k, rushData.stage))) { if (!quiet) say('골드가 ' + D.short(Math.max(0, c - acc.gold)) + ' 더 필요해요'); return false; }
  if (weak === k) weak = ''; changed(X.ROOMS[k].n + ' ' + roomLv(k) + '단계. ' + X.ROOMS[k].t + ' ' + eff(k, roomLv(k))); if (!l0) { play('jack'); say(X.ROOMS[k].n + ' 완성! ' + X.ROOMS[k].t + ' 효과가 생겼어요'); } else play('up', ups++); field.bump(k); dirty = true; refresh(); return true;
}
function bump(k) { if (ui.tab === 'den') field.bump(k); }
/** 출격 직전에 한 줄로 되짚을 최근 변화 */
function changed(t) { ui.chg = String(t).slice(0, 60); saveUi(); }
// 한 번 누르면 한 번만 키운다. 길게 누르면 5회 합계를 보여 주기만 하고, 손을 떼도 골드는 그대로다
function bindUp(el) {
  const b = el.querySelector('[data-k]'); if (!b) return; let t1, held = false; const k = b.dataset.k, stop = () => clearTimeout(t1);
  b.addEventListener('pointerdown', () => { held = false; stop(); t1 = setTimeout(() => { held = true; growMany(k); }, 420); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
  b.onclick = () => { if (held) { held = false; return; } grow(k); }; b.oncontextmenu = e => e.preventDefault();
}
const costAt = (k, i) => { const l = roomLv(k); if (!D.KINDS.includes(k)) return X.roomCost(k, l + i); return M.costOf({ ...acc.den, up: { ...acc.den.up, [k]: l + i } }, k); };
function growMany(k) {
  if (!roomOpen(k) || roomFull(k) || readonly) return; let sum = 0, n = 0; const mx = D.KINDS.includes(k) ? 5 : Math.min(5, X.ROOM_MAX - roomLv(k)); while (n < mx && sum + costAt(k, n) <= acc.gold) sum += costAt(k, n++); const full = Array.from({ length: mx }, (_, i) => costAt(k, i)).reduce((a, v) => a + v, 0), l = roomLv(k);
  modal(X.ROOMS[k].n + ' ' + mx + '번 키우기', '<div class="box">' + pair('단계', l + ' → ' + (l + mx)) + pair(mx + '번 합계', D.short(full) + ' 골드') + pair('가진 골드', D.short(acc.gold)) + pair('남을 골드', n < mx ? '부족해요' : D.short(acc.gold - full)) + '</div>' + (n < mx && n ? '<p class="mid">지금은 ' + n + '번까지 할 수 있어요. 합계 ' + D.short(sum) + ' 골드예요.</p>' : '') + '<div class="row"><button class="sub" id="gmNo">그만두기</button><button class="go" id="gmOk" ' + (n ? '' : 'disabled') + '>' + (n ? n + '번 키우기' : '골드가 부족해요') + '</button></div>');
  $('#gmNo').onclick = closeSheet; $('#gmOk').onclick = () => { closeSheet(); let m = 0; while (m < n && grow(k, true)) m++; if (m) say(X.ROOMS[k].n + ' ' + roomLv(k) + '단계가 됐어요'); };
}
$('#auto').onclick = () => { if (readonly) return; acc.den.auto = !acc.den.auto; dirty = true; save(); refresh(); autoN = 0; say(acc.den.auto ? '싼 방부터 알아서 키워요. 한 번에 가진 골드의 10%까지만 써요' : '이제 직접 키워요'); };

// ── 성 | 굴 속: 첫 안내가 끝나면 성이 먼저 보인다. 고른 쪽을 기억한다
const fortOn = () => ui.dv !== 'nest' && !guideOn('new', 'play', 'won'), fst = () => $('#app').dataset.deck | 0;
const fort = createFort({
  canvas: $('#fort'), panel: $('#fpan'), tabs: $('#ftab'), cmd: $('#fcmd'), ui, saveUi, reduced, esc, short: D.short, say, play, modal, close: closeSheet, ft, ctx: fortCtx, fight: () => fight, own: () => rushReady ? ownAnts() : [], kit: () => rush.kit, hero: () => rush.hero(), dressKey: () => rush.dressKey(), art: id => (rush.kit.CH[id] || {}).a || rush.kit.HERO, label: id => rush.label(id), icon: iconHtml, readonly: () => readonly,
  save: () => { dirty = true; }, restart: () => { newWave(); fort.clear(); refresh(); }, open: () => fst(), expand: () => { if (fst() === 0) deck.set(1); }, zoom: on => { $('#fzoom').hidden = !on; }, room: k => pickRoom(k),
});
let viewNow = '';
function viewSync() {
  const v = fortOn() ? 'fort' : 'nest', g = guideOn('new', 'play', 'won'); $('#fview').hidden = g; if (v === viewNow) return; viewNow = v; $('#app').dataset.dv = v; const on = v === 'fort';
  $('#fort').hidden = $('#fcmd').hidden = $('#fpan').hidden = $('#ftab').hidden = !on; $('#game').hidden = on; $('#fzoom').hidden = true; $$('#fview button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'fort') === on))); fort.clear(); fort.reset(); field.clear(); deck.view();
}
function view(v) { if ((ui.dv === 'nest' ? 'nest' : 'fort') !== v) { ui.dv = v; saveUi(); } viewSync(); refresh(); }
$$('#fview button').forEach(b => b.onclick = () => { play('tap'); view(b.dataset.v); }); $('#fzoom').onclick = () => { fort.reset(); play('tap'); };

// ── 끌어서 크기 바꾸기. 굴: 접기(0)·한 방(1)·모든 방(2, 높이 자유), 광장: 그림과 글 칸의 비율을 자유롭게
const wideView = () => matchMedia('(orientation:landscape) and (max-height:520px)').matches;
/** 손잡이 줄 어디를 잡아도 끌리고, 살짝 누르면 그 단추가 눌린다 */
function dragBar(hdl, on) {
  let d = null, moved = false; hdl.addEventListener('pointerdown', e => { if (wideView() || e.button > 0) return; d = { y: e.clientY, ly: e.clientY, t: performance.now(), v: 0, id: e.pointerId, h: on.start() }; moved = false; });
  addEventListener('pointermove', e => { if (!d || e.pointerId !== d.id) return; const k = d.y - e.clientY; if (!moved && Math.abs(k) < 6) return; if (!moved) { moved = true; try { hdl.setPointerCapture(e.pointerId); } catch { /* 옛 기기 */ } } const n = performance.now(); d.v = d.v * .5 + (d.ly - e.clientY) / Math.max(8, n - d.t) * .5; d.t = n; d.ly = e.clientY; on.move(d.h + k); });
  const end = e => { if (!d || e.pointerId !== d.id) return; const v = performance.now() - d.t > 120 ? 0 : d.v; d = null; if (moved) { on.end(v * 150); setTimeout(() => { moved = false; }, 60); } }; addEventListener('pointerup', end); addEventListener('pointercancel', end);
  hdl.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); } }, true); return () => !!d;
}
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), spanOf = () => $('nav').getBoundingClientRect().top - $('#scene').getBoundingClientRect().top;
$('#rlist').innerHTML = SPOTS.map(k => '<article class="room" id="l-' + k + '"></article>').join('');
const deck = (() => {
  const body = $('#dbody'), list = $('#rlist'), mid = $('#dmid'), grip = $('#grip'); const key = () => fortOn() ? 'fstep' : 'dstep', load = () => [0, 1, 2].includes(ui[key()]) ? ui[key()] : 1; let base = 148, step = load(), h = 0, prev = step === 2 ? 1 : step;
  const room = () => spanOf() - $('.hdl').offsetHeight - $('#gob').offsetHeight - 6, max = () => Math.max(60, room() - Math.min(100, room() * .2)), one = () => fortOn() ? Math.max(150, Math.min(330, room() * .46)) : mid.hidden ? 140 : mid.scrollHeight;
  function kind(full) { if (fortOn()) { list.hidden = mid.hidden = true; return; } if (mid.hidden && list.hidden) list.hidden = !!full; if (list.hidden === !full) return; list.hidden = !full; mid.hidden = full; if (full) { roomCard(); const el = $('#l-' + rsel); list.scrollTop = Math.max(0, el.offsetTop - 50); } }
  function put(v) { h = lim(v, 0, max()); body.style.height = h + 'px'; }
  function set(s, quiet) {
    if (s !== step && step !== 2) prev = step; step = s; if (ui[key()] !== s) { ui[key()] = s; saveUi(); } $('#app').dataset.deck = s; const w = wideView(); if (!mid.hidden && mid.scrollHeight) base = one(); kind(s === 2); body.classList.toggle('mv', !quiet && !reduced && !w); if (w) body.style.height = ''; else put(s === 0 ? 0 : s === 1 ? one() : Math.max(base + 50, room() * ui.dh));
    grip.setAttribute('aria-expanded', String(s > 0)); grip.setAttribute('aria-label', s ? '방 접기. 끌어서 크기 조절' : '방 보기'); const fo = fortOn(); $('#gript').textContent = fo ? s ? '성 꾸리기' : '성 꾸리기 열기' : s ? '방 접기' : '방 보기'; if (fo) grip.setAttribute('aria-label', s ? '성 꾸리기 접기. 끌어서 크기 조절' : '성 꾸리기 열기'); $('#dall').textContent = fo ? '크게' : s === 2 ? '한 방만' : '전체'; $('#dall').setAttribute('aria-label', fo ? '성을 크게 보기' : s === 2 ? '한 방만 보기' : '모든 방 한꺼번에 보기'); body.inert = s === 0;
    if (!quiet) play('tap');
  }
  const gap = () => Math.max(16, Math.min(50, (max() - base) * .6)), busy = dragBar($('#den .hdl'), { start: () => { if (!mid.hidden) base = one(); return body.getBoundingClientRect().height; }, move: v => { body.inert = false; body.classList.remove('mv'); kind(v > base + gap() * .5); put(v); }, end: v => { const n = h + v; if (n < base * .5) set(0); else if (n < base + gap()) set(1); else { ui.dh = lim(n / Math.max(1, room()), .3, 1); saveUi(); set(2); } } });
  grip.onclick = () => set(step === 2 ? prev : step ? 0 : 1); $('#dall').onclick = () => set(fortOn() ? 0 : step === 2 ? 1 : 2);
  grip.addEventListener('keydown', e => { const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); set(lim(step + d, 0, 2)); } });
  return { set, view: () => { step = load(); set(step, true); }, step: () => step, prev: () => prev, fit: () => { if (!busy() && ui.tab === 'den') set(step, true); } };
})();
const plzDeck = (() => {
  const app = $('#app'); let h = 0, raf = 0; const min = () => 168, max = () => spanOf();
  function put(v) { const m = max(); h = lim(v, Math.min(min(), m), m); if (m - h < 60) h = m; app.style.setProperty('--sh', Math.round(m - h) + 'px'); app.classList.toggle('pfull', h >= m); $('#pall').textContent = h > m * .8 ? '작게' : '크게'; $('#pall').setAttribute('aria-label', h > m * .8 ? '글 칸 작게' : '글 칸 크게'); if (!raf) raf = requestAnimationFrame(() => { raf = 0; layout(); }); }
  const key = () => ui.plz === 'board' ? 'pb' : 'ph', keep = () => { ui[key()] = h / Math.max(1, max()); saveUi(); }, busy = dragBar($('#phdl'), { start: () => $('#deck').getBoundingClientRect().height, move: v => put(v), end: v => { if (Math.abs(v) > 60) put(h + v); keep(); if (ui.plz === 'chat') $('#feed').scrollTop = $('#feed').scrollHeight; } });
  $('#pall').onclick = () => { put(h > max() * .8 ? max() * .5 : max()); keep(); play('tap'); };
  return { full: () => ui.tab === 'plaza' && h > max() * .8, small: () => $('#pall').onclick(), fit: () => { if (!busy() && ui.tab === 'plaza' && !wideView()) put(max() * ui[key()]); }, put: f => { put(max() * f); keep(); }, get h() { return h; } };
})();

function refresh() {
  const d = acc.den, on = acc.level < E.MAX_LEVEL;
  $('#nickv').textContent = acc.nick; $('#lvv').textContent = 'Lv.' + acc.level + (innerWidth < 375 ? '' : ' ' + (rushData.ttl || levelTitle(acc.level))); $('#xpb').style.width = (on ? acc.xp / E.xpNeed(acc.level) * 100 : 100) + '%';
  $('#gold').innerHTML = icon('coin', 22) + '<b>' + D.short(acc.gold) + '</b>'; $('#sugar').innerHTML = SUGAR + '<b>' + rushData.sugar.toLocaleString('ko-KR') + '</b>'; { const f = ui.tab === 'plaza' || ui.tab === 'rush'; $('#sugar').hidden = !f; $('#seed').hidden = f; }
  myFace(); $('#seed').innerHTML = icon('usd', 22) + '<b>$' + Math.floor(Number(BigInt(S3.mark3x(acc.invest.book, quotes.live, USD_F).equity) / 10000n) / 100).toLocaleString('en-US') + '</b>';
  if (ui.tab !== 'den') return;
  const boss = fight.boss, w = fight.wave; viewSync(); fort.paint();
  $('#wtx').textContent = '파도 ' + w + (fight.drill ? ' · 연습' : boss ? ' · 대장' : ''); $('#pmv').textContent = '1분에 +' + D.short(M.perMin(d, rushData.stage)); $('#pms').textContent = '쉬어도 ' + Math.floor(X.restCap(d.rx.farm)) + '시간 쌓여요'; $('#gos').textContent = guideOn('new') ? '첫 러시 시작' : rushData.sel + '단계 출격'; $('#firstl').hidden = !guideOn('new'); $('#app').dataset.guide = guideOn('new') ? 'new' : '';
  for (const k of SPOTS) { const b = $('#r-' + k), hall = k === 'hall', l = hall ? 0 : roomLv(k), open = hall || roomOpen(k); b.querySelector('b').textContent = hall ? '' : l || (open ? '' : ''); b.classList.toggle('lv', !!l); b.classList.toggle('on', rsel === k); b.classList.toggle('off', !open); b.classList.toggle('new', !hall && open && !l); b.classList.toggle('can', !hall && canRoom(k)); b.classList.toggle('need', weak === k); b.setAttribute('aria-label', (hall ? '명예의 전당' : X.ROOMS[k].n) + (l ? ' ' + l + '단계' : open ? '' : ' 잠김')); }
  if (!fortOn()) roomCard();
  $('#auto').setAttribute('aria-checked', String(d.auto)); $('#auto').setAttribute('aria-label', '자동 키우기'); $('#auto').textContent = d.auto ? '자동 켜짐' + (autoN ? ' +' + autoN : '') : '자동 꺼짐';
  const left = 5 - (w - 1) % 5 - 1;
  $('#wsub').textContent = fight.drill ? d.ft.hold + '번 남았어요' : weak ? (fortOn() ? '배치를 바꿔 봐요!' : weak === 'atk' ? '망루를 키워요!' : '성벽을 키워요!') : left ? '대장까지 ' + left : '대장이 왔어요';
}

// ── 보상
function restReward() {
  if (readonly || rush.battling()) return; const o = M.takeRest(acc, rushData, Date.now()); if (!o || !o.gold) { harvest(); return; }
  save(); refresh();
  const h = Math.floor(o.sec / 3600), m = Math.floor(o.sec % 3600 / 60);
  modal('쉬는 동안 개미가 일했어요', '<div class="big">' + icon('coin', 40) + '<b>+' + D.short(o.gold) + '</b></div><p class="mid">' + (h ? h + '시간 ' : '') + m + '분 동안 번 골드예요.' + (o.sugar ? ' 각설탕도 ' + o.sugar + '개 모았어요.' : '') + (o.used < o.sec ? ' 한 번에 최대 ' + Math.floor(o.cap) + '시간까지 쌓여요. 버섯 농장을 키우면 늘어나요.' : '') + '</p><button class="go wide" id="okb">좋아요</button>');
  $('#okb').onclick = () => { closeSheet(); play('coin'); };
}
function attendSheet() {
  const a = acc.den.att, done = a.d === dayKey(), nextN = done ? a.n : a.n % 7 + 1;
  modal('출석 보상', '<div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<div class="' + (n < nextN || (done && n === nextN) ? 'got' : n === nextN ? 'now' : '') + '"><small>' + n + '일째</small>' + SUGAR + '<b>' + M.LOGIN[n - 1] + '</b><small>+' + D.short(M.attendGold(acc.den, rushData.stage, n)) + ' G</small></div>').join('') + '</div><p class="mid">각설탕은 뽑기에, 골드는 강화에 써요. 하루 빠져도 이어져요.</p><button class="go wide" id="attb" ' + (done ? 'disabled' : '') + '>' + (done ? '오늘은 받았어요' : '오늘 보상 받기') + '</button>');
  $('#attb').onclick = () => { if (readonly) return; const r = M.attend(acc, rushData, dayKey()); if (!r) return; const usd = M.seedFor(acc.invest, 'attend', dayKey(), tune().seed); rush.stat('days', 1); save(); play('jack'); refresh(); badge(); attendSheet(); say('출석 ' + r.day + '일째 · 각설탕 +' + r.sugar + ' · 골드 +' + D.short(r.gold) + (usd ? ' · $' + usd : '')); };
}

// ── 순위
let denPub = 0;
function publishDen(force) { if (readonly || net.st.status !== 'online' || (!force && Date.now() - denPub < 60000)) return; denPub = Date.now(); net.putDen({ nick: pubNick(), pts: rushData.stage, title: rushData.ttl || levelTitle(acc.level) }).catch(() => {}); }
let rkKind = 'rush', rkPer = 'w', invAt = 0;
/** 내 투자 수익률을 네 기간 순위에 올린다(이름 공개에 동의한 사람만) */
async function publishInvest(force) {
  const eq = stock.summary().equity, mk = M.rankMarks(acc.invest, eq, Date.now()); if (readonly || acc.adm || net.st.status !== 'online' || !acc.invest.rankOptIn || !(acc.invest.book.trades > 0) || (!force && Date.now() - invAt < 300000)) return mk; invAt = Date.now();
  await Promise.all(M.PERIODS.map(([p]) => net.putBoardRank('iv', mk[p].key, { nick: pubNick(), title: rushData.ttl || levelTitle(acc.level), pts: Math.floor(Number(eq / 10000n) / 100), stv: mk[p].bp }).catch(() => {}))); return mk;
}
const killsToday = () => rush.dayKills();
async function publishRush() { if (readonly || acc.adm || net.st.status !== 'online') return; const K = M.periodKeys(Date.now()), row = pts => ({ nick: pubNick(), title: rushData.ttl || levelTitle(acc.level), pts }); await Promise.all([net.putBoardRank('rs', K.d, row(killsToday())), net.putBoardRank('rs', K.m, row(rushData.stage)), net.putBoardRank('rs', K.a, row(rushData.stage))].map(p => p.catch(() => {}))); }
async function rankSheet(kind) {
  if (kind === 'rush' || kind === 'iv') rkKind = kind;
  const inv = rkKind === 'iv', what = inv ? '모의투자 수익률 순서예요. 받은 달러는 빼고 계산해서 늦게 시작해도 불리하지 않아요.' : rkPer === 'd' ? '오늘 물리친 악재 수예요.' : '러시에서 가장 멀리 간 스테이지예요.';
  modal('순위', '<div class="rtabs two"><button data-k="rush" class="' + (inv ? '' : 'on') + '">러시</button><button data-k="iv" class="' + (inv ? 'on' : '') + '">모의투자</button></div><div class="rtabs">' + M.PERIODS.map(([k, n]) => '<button data-p="' + k + '" class="' + (k === rkPer ? 'on' : '') + '">' + n + '</button>').join('') + '</div><p class="mid">' + what + '</p><div id="rk"><p class="mid">불러오는 중…</p></div>');
  $$('.rtabs [data-k]').forEach(b => b.onclick = () => rankSheet(b.dataset.k)); $$('.rtabs [data-p]').forEach(b => b.onclick = () => { rkPer = b.dataset.p; rankSheet(); });
  const box = $('#rk'), mk = inv ? M.rankMarks(acc.invest, stock.summary().equity, Date.now())[rkPer] : null, bpT = v => '<b class="' + (v > 0 ? 'up-c' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '+' : '') + (v / 100).toFixed(2) + '%</b>';
  if (net.st.status !== 'online') { box.innerHTML = (inv ? '<div class="rank me"><b>-</b><span>내 수익률</span>' + bpT(mk.bp) + '</div>' : '') + '<p class="mid">서버에 연결되면 순위가 보여요.</p>'; return; }
  try {
    if (inv) await publishInvest(true); else { publishDen(true); await publishRush(); } await new Promise(r => setTimeout(r, 300));
    const K = M.periodKeys(Date.now()), l = inv ? (await net.readBoardRank('iv', K[rkPer])).sort((a, b) => b.stv - a.stv) : rkPer === 'w' ? await net.readDen() : (await net.readBoardRank('rs', K[rkPer])).filter(r => r.pts > 0).sort((a, b) => b.pts - a.pts); if ($('#rk') !== box) return;
    const mine = l.findIndex(r => r.me), row = (r, i) => '<div class="rank' + (r.me ? ' me' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(r.nick) + ' <small>' + esc(r.title) + '</small></span>' + (inv ? bpT(r.stv) : '<b>' + r.pts.toLocaleString('ko-KR') + (rkPer === 'd' ? '마리' : '스테이지') + '</b>') + '</div>';
    box.innerHTML = (inv && !acc.invest.rankOptIn ? '<div class="rank me"><b>-</b><span>내 수익률 <small>아직 나만 보여요</small></span>' + bpT(mk.bp) + '</div><button id="optin" class="go wide">이름과 수익률을 순위에 올리기</button>' : '') + (l.slice(0, 50).map(row).join('') || '<p class="mid">첫 번째 주인공이 되어 보세요.</p>') + (mine >= 50 ? row(l[mine], mine) : '') + (inv && acc.invest.rankOptIn ? (acc.invest.book.trades > 0 ? '' : '<p class="mid">한 번이라도 사고팔면 순위에 올라가요.</p>') + '<button id="optout" class="sub wide">순위에서 내리기</button>' : '') + (acc.adm ? '<p class="mid">방장 시험 도구를 쓴 계정이라 순위에 올라가지 않아요.</p>' : '') + '<p class="tiny">각자 기기에서 계산한 기록이라 참고용이에요.</p>';
    if ($('#optin')) $('#optin').onclick = () => { acc.invest.rankOptIn = true; save(); rankSheet(); }; if ($('#optout')) $('#optout').onclick = async () => { acc.invest.rankOptIn = false; save(); await Promise.all(Object.values(K).map(k => net.dropBoardRank('iv', k).catch(() => {}))); say('순위에서 내렸어요'); rankSheet(); };
  } catch { if ($('#rk') === box) box.innerHTML = '<p class="mid">순위를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; }
}
$('#rankbtn').onclick = () => rankSheet('iv');

// ── 방장: 조절값·공지·제재를 모두가 받아 쓰고, 방장 화면은 설정 맨 아래에서 연다
let noteAt = 0, kicked = false, muteAt = 0, hideKey = '';
const tune = () => tuneOf(net.board?.()?.cfg?.ac2m?.tune), hcfg = () => net.board?.()?.cfg?.ac2m || {}, muted = uid => !!banOf(net.board?.(), uid);
function onBoard() {
  M.setDenX(tune().den); const c = hcfg(), n = c.note, b = banOf(net.board(), net.st.uid), bw = net.st.uid && net.board?.()?.ban?.[id8(net.st.uid)], bn = b || (bw?.w && Date.now() - bw.ts < 6048e5 ? bw : null);   // 경고는 글쓰기를 막지 않고, 7일 안에 들어오면 꼭 보인다
  if (n?.t && n.ts > (ui.noteSeen || 0) && n.ts !== noteAt && !rush.battling() && $('#shade').hidden) { noteAt = n.ts; ui.noteSeen = n.ts; saveUi(); modal('방장 공지', '<p class="gsay">' + esc(String(n.t).slice(0, 300)) + '</p><button class="go wide" id="nok">확인</button>'); $('#nok').onclick = closeSheet; }
  if (b?.m === 'kick' && !kicked) { kicked = true; modal('잠시 쉬어 가요', '<p>방장이 ' + Math.ceil((b.u - Date.now()) / 60000) + '분 동안 입장을 막았어요. 기록은 그대로 남아 있어요.</p>'); selectTab('den'); }
  // 제재는 까닭과 끝나는 시각, 이의를 말할 곳을 함께 보여 준다
  if (bn?.m === 'mute' && bn.ts !== muteAt && bn.ts !== ui.muteSeen && !rush.battling() && $('#shade').hidden) { muteAt = ui.muteSeen = bn.ts; saveUi(); modal(bn.w ? '경고를 받았어요' : '잠시 글을 쓸 수 없어요', '<p>' + (bn.y ? '까닭: ' + esc(String(bn.y).slice(0, 20)) + '<br>' : '') + (bn.w ? '다음에는 글쓰기가 멈출 수 있어요.' : new Date(bn.u).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '에 풀려요. 게임과 기록은 그대로예요.') + '</p><button class="sub wide" id="mtT">잘못된 것 같아요</button><button class="go wide" id="mtO">확인</button>'); $('#mtO').onclick = closeSheet; $('#mtT').onclick = tellSheet; }
  { const k = Object.keys(c.hide || {}).join() + (c.bots === false ? 'x' : ''); if (k !== hideKey) { hideKey = k; for (const e of $$('#feed .msg')) if (e.dataset.id && c.hide?.[e.dataset.id]) e.remove(); board.render(); } }
  $('#t-plaza').classList.toggle('off', !!b && b.m === 'kick'); $('#lockn').hidden = !c.lock;
}
setInterval(() => { if (!document.hidden && net.board?.()) onBoard(); }, 5000);   // 전투 중이거나 창이 열려 있어 못 본 공지·경고를 다시 확인한다
/** 다른 사람에게 보이는 이름. 저장된 이름은 그대로 두고, 운영자처럼 보이거나 거친 이름만 바꿔 내보낸다 */
const pubNick = () => GD.checkNick(acc.nick, admin.isHost()) ? '개미' + String([...String(net.st.uid || 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 9000 + 1000) : acc.nick;
function onGrant(v) { const k = String(v.note || '').replace(/^ac2:/, ''), n = Math.floor(+v.pts || 0); if (!/^ac2:/.test(v.note || '') || !(n > 0) || readonly) return; if (k === 'gold') D.gain(acc, n, 'gift'); else if (k === 'usd') M.giftSeed(acc.invest, n); else if (['sugar', 'stone', 'cube'].includes(k)) rushData[k] = (rushData[k] || 0) + n; else return; save(); refresh(); play('jack'); say('방장 선물이 왔어요! ' + admin.GIFT[k][0] + ' +' + n.toLocaleString('ko-KR')); }
const useTest = f => () => { if (readonly) return; if (!acc.adm) { acc.adm = 1; } f(); save(); refresh(); rush.refresh?.(); play('ok'); say('적용했어요'); };
const admin = createAdmin({ $, $$, esc, modal, closeSheet, say, net, play, store: { get: k => { try { return localStorage.getItem(k); } catch { return ''; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { /* 저장 막힘 */ } } },
  test: [['스테이지 +1', useTest(() => { rushData.stage++; rushData.sel = rushData.stage; })], ['스테이지 +10', useTest(() => { rushData.stage += 10; rushData.sel = rushData.stage; })], ['스테이지 1로', useTest(() => { rushData.stage = rushData.sel = 1; })], ['골드 ×10', useTest(() => D.gain(acc, Math.max(1000, acc.gold * 9), 'test'))], ['각설탕 +5,000', useTest(() => { rushData.sugar += 5000; })], ['강화석 +500', useTest(() => { rushData.stone = (rushData.stone || 0) + 500; })], ['큐브 +50', useTest(() => { rushData.cube = (rushData.cube || 0) + 50; })], ['달러 +$10,000', useTest(() => M.giftSeed(acc.invest, 10000))], ['던전 횟수 채우기', useTest(() => { rushData.dun.n = {}; if (rushData.raid) rushData.raid.n = 0; })], ['굴 방 모두 +5', useTest(() => { for (const k of D.KINDS) acc.den.up[k] += 5; for (const k of X.RX) acc.den.rx[k] = Math.min(X.ROOM_MAX, (acc.den.rx[k] || 0) + 5); buildSkills(); })]] });

// ── 채널·초대·설정
const LINKS = (cfg.links || []).filter(l => /youtube|instagram|blog\.naver|open\.kakao|t\.me/.test(l.url));
const SHORT = l => /youtube/.test(l.url) ? '유튜브' : /instagram/.test(l.url) ? '인스타' : /naver/.test(l.url) ? '블로그' : /kakao/.test(l.url) ? '오카방' : '신호봇';

function channelSheet() {
  if (news[0]) { ui.newsAt = news[0].u; saveUi(); }
  modal('레버가치 새 소식', '<p class="mid">영상과 분석 글, 신호 알림을 여기서 바로 볼 수 있어요.</p>' + (news.length ? '<h3>방금 올라온 것</h3>' + news.slice(0, 5).map(x => '<a class="chan nw" href="' + esc(x.u) + '" target="_blank" rel="noopener"><b>' + esc(x.t) + '</b><small>' + x.k + (x.ts ? ' · ' + new Date(x.ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '') + '</small></a>').join('') + '<h3>채널</h3>' : '') + LINKS.map(l => '<a class="chan" href="' + esc(l.url) + '" target="_blank" rel="noopener"><b>' + esc(l.name) + '</b><small>' + esc(l.desc) + '</small></a>').join(''));
}
async function invite() {
  const url = HOME + 'min/ant2/', text = '나 개미시티 러시 스테이지 ' + rushData.stage + '까지 왔어. 같이 하자!';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '개미시티', text, url }); } catch { /* 취소 */ } } else copyText(text + ' ' + url, '초대 문구를 복사했어요');
}
function meSheet() {
  const d = acc.den;
  modal(esc(acc.nick), '<div class="box">' + pair('레벨', acc.level + ' · ' + levelTitle(acc.level)) + pair('다음 레벨까지', acc.level < E.MAX_LEVEL ? (E.xpNeed(acc.level) - acc.xp) + ' 경험치' : '최고 레벨') + pair('직업', rushData.job ? X.JOBS[rushData.job][rushData.stage >= X.AWAKE ? 'n2' : 'n'] : '스테이지 ' + X.JOB_STAGE + '에 전직') + pair('종목 개미 도감', Object.keys(rushData.ch).length + ' / ' + rush.chars.length) + pair('러시 최고 스테이지', rushData.stage) + pair('전투력', D.short(rush.power())) + pair('최다 처치', rushData.rec.kills.toLocaleString('ko-KR')) + pair('굴 최고 파도', d.best) + pair('굴이 1분에 버는 골드', D.short(M.perMin(d, rushData.stage))) + '</div><div class="row"><button class="sub" id="toset">이름·저장 설정</button><button class="go" id="torank">순위 보기</button></div><button class="sub wide" id="topal">친구 ' + pals.data().list.length + '명 보기</button>');
  $('#topal').onclick = () => pals.open(); $('#toset').onclick = settingSheet; $('#torank').onclick = rankSheet;
}
const botText = () => '봇 이야기 ' + (settings.nobot ? '숨김' : '보임');
function settingSheet() {
  const on = net.st.status === 'online';
  modal('설정', '<h3>이름</h3><div class="row"><input id="nick" maxlength="12" value="' + esc(acc.nick) + '" aria-label="이름 1~12자"><button id="nickok" class="sub">바꾸기</button></div>'
    + '<h3>소리</h3><div class="row"><button id="sfxb" class="sub"></button><button id="bgmb" class="sub"></button><button id="calmb" class="sub"></button></div>'
    + '<h3>다른 기기에서 이어하기</h3>' + (on ? '<p>이 코드를 적어 두면 다른 기기에서 불러올 수 있어요. 남에게 알려 주지 마세요.</p><div class="code" id="mycode">' + esc(acc.cloud.code || '만드는 중…') + '</div><div class="row"><input id="rcode" placeholder="XXXX-XXXX-XXXX" maxlength="14" aria-label="복구 코드"><button id="restore" class="sub">불러오기</button></div><p class="tiny" id="rfb"></p>' : '<p>서버에 연결되면 이어하기 코드가 생겨요. 지금은 이 기기에만 저장돼요.</p>')
    + '<h3>광장</h3><div class="row"><button id="blkL" class="sub">차단한 사람 ' + settings.blocked.length + '명</button><button id="ruleB" class="sub">광장 약속</button></div><button id="botB" class="sub wide" aria-pressed="' + !settings.nobot + '">' + botText() + '</button><button id="tellB" class="sub wide">운영자에게 알리기</button><h3>그 밖에</h3><a class="sub wide link" href="../room3d.html">3D 개미시티로 가기</a><button id="bring" class="sub wide">본편 기록 다시 가져오기</button><button id="reset" class="sub wide">시험판 기록 처음부터</button><p class="tiny">시험판 기록은 본편과 따로 저장돼요. 여기서 지워도 본편 기록은 그대로예요.</p><p class="tiny" id="cst"></p><button id="logb" class="sub wide">시험 기록 복사</button><p class="tiny">단계, 승패, 보상 같은 전투 기록만 이 기기에 남아요. 이름과 코드, 채팅은 들어가지 않아요.</p><button id="hostb">방장 관리</button>'); $('#hostb').onclick = () => admin.gate(); $('#blkL').onclick = blockSheet; $('#ruleB').onclick = () => { modal('광장 약속', '<ul class="rules">' + GD.RULES.map(t => '<li>' + t + '</li>').join('') + '</ul>'); }; $('#tellB').onclick = tellSheet; $('#logb').onclick = () => copyText(JSON.stringify(SV.logRead(store)), '시험 기록을 복사했어요'); if (clash) { const b = document.createElement('button'); b.className = 'go wide'; b.textContent = '서버 기록과 비교하기'; b.onclick = clashSheet; $('#cst').after(b); }
  $('#nickok').onclick = () => { const v = $('#nick').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) { say('1~12자로 정해 주세요'); return; } { const c = GD.checkNick(v, admin.isHost()); if (c) { say(c.t); return; } } acc.nick = v; save(); refresh(); say('이름을 바꿨어요'); };
  const lab = () => { $('#sfxb').textContent = '효과음 ' + (ui.sfx ? '켜짐' : '꺼짐'); $('#bgmb').textContent = '음악 ' + (ui.bgm ? '켜짐' : '꺼짐'); for (const [b, k] of [['#sfxb', 'sfx'], ['#bgmb', 'bgm']]) $(b).setAttribute('aria-pressed', String(ui[k])); }; lab();
  $('#sfxb').onclick = () => { ui.sfx = !ui.sfx; saveUi(); lab(); ctl(); play('ok'); }; $('#bgmb').onclick = () => { ui.bgm = !ui.bgm; saveUi(); lab(); ctl(); snd.sync(); }; { const c = () => { const on = !!rush.calm(); $('#calmb').textContent = '흔들림 ' + (on ? '줄임' : '보통'); }; c(); $('#calmb').onclick = () => { rush.calm(rush.calm() ? 0 : 1); c(); }; }
  $('#cst').textContent = cloudErr || (acc.cloud.at ? '마지막 서버 저장 ' + new Date(acc.cloud.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) : '아직 서버에 저장하기 전이에요'); $('#bring').onclick = () => { if (readonly) return; if (!$('#bring').dataset.a) { $('#bring').dataset.a = 1; $('#bring').textContent = '한 번 더 누르면 시험판 기록을 덮어써요'; return; } SV.keepCopy(store, 'local', packNow()); const m = bringOld(); m.acc.cloud = { code: acc.cloud.code, rev: acc.cloud.rev, at: 0, reset: true }; putAll(m.acc, m.rush); say('본편 기록을 다시 가져왔어요'); };
  if ($('#restore')) { let armed = null; $('#restore').onclick = async () => {
    const code = $('#rcode').value.trim().toUpperCase(), fb = $('#rfb'); if (!/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) { fb.textContent = '코드는 XXXX-XXXX-XXXX 모양이에요.'; return; }
    if (armed?.code === code) { if (!(frozen ? thaw() : !SV.keepCopy(store, 'local', packNow()))) return; cloudSeen = Date.now(); clash = null; const a = armed.a; a.cloud = { code, rev: a.cloud?.rev || 0, at: Date.now() }; putAll(a, armed.r); say('기록을 불러왔어요'); return; }
    try { let a = JSON.parse((await net.loadAccount(code))?.inv || 'null'), r = null; if (a) r = M.unpackRush((await net.loadAccount(code, 'rush'))?.inv || '{}'); else { const o = JSON.parse((await net.loadAccount(code, 'old'))?.inv || 'null'); if (o && o.schema === SCHEMA_VERSION) { const m = M.migrate(upgrade(o), null, null, Date.now()); a = m.acc; r = m.rush; } } if (!a || a.schema !== SCHEMA_VERSION) { fb.textContent = '그 코드의 기록이 없어요.'; return; } armed = { code, a: upgrade(a), r }; fb.textContent = 'Lv.' + a.level + ' · 스테이지 ' + r.stage + ' 기록을 찾았어요. 한 번 더 누르면 이 기기 기록을 덮어써요.'; } catch { fb.textContent = '불러오지 못했어요. 잠시 뒤 다시 해 보세요.'; }
  }; }
  $('#botB').onclick = () => { settings.nobot = !settings.nobot; saveUi(); $('#botB').textContent = botText(); $('#botB').setAttribute('aria-pressed', String(!settings.nobot)); if (settings.nobot) for (const e of $$('#feed .msg.bot')) e.remove(); board.render(); };
  let arm = false; $('#reset').onclick = () => { if (readonly) return; if (!arm) { arm = true; $('#reset').textContent = '한 번 더 누르면 모두 지워져요'; return; } SV.keepCopy(store, 'local', packNow()); const keep = { nick: acc.nick, code: acc.cloud.code, uid: acc.uid }; const a = getOrCreate({ getItem: () => null, setItem() {} }, KEY, keep.uid).acc; a.nick = keep.nick; a.cloud.code = keep.code; a.cloud.reset = true; M.ensure(a); D.gain(a, 60, 'welcome'); putAll(a, M.freshRush(Date.now())); cloudSave(true); say('처음부터 다시 시작해요'); };
}
$('#menu').innerHTML = [['cal', '출석'], ['cup', '순위'], ['tv', '새 소식'], ['book', '수첩'], ['pal', '친구'], ['gift', '초대'], ['gear', '설정']].map(([i, n]) => '<button data-m="' + i + '">' + icon(i, 26) + '<span>' + n + '</span></button>').join('') + '<button id="sndb"></button><button id="viewb">' + icon('eye', 26) + '<span>화면 표시</span></button>';
const MENU = { cal: attendSheet, cup: rankSheet, tv: channelSheet, gift: invite, book: () => season.open(), pal: () => pals.open(), gear: settingSheet };
$$('#menu [data-m]').forEach(b => b.onclick = () => { menu(false); MENU[b.dataset.m](); }); $('#viewb').onclick = () => { menu(false); viewSheet(); };
$('#menub').innerHTML = icon('menu', 24); $('#menub').onclick = e => { e.stopPropagation(); menu($('#menu').hidden); play('tap'); }; $('#eye').onclick = () => clean(!ui.clean); $('#chanb').onclick = channelSheet;
document.addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu,#menub')) menu(false); }, true);
$('#sndb').onclick = () => { const on = !(ui.sfx || ui.bgm); ui.sfx = ui.bgm = on; saveUi(); snd.sync(); ctl(); play('ok'); }; ctl();
function viewSheet() {
  modal('화면 표시', '<p>보고 싶은 것만 켜 두세요. 눈 단추를 누르면 한 번에 숨기고, 다시 누르면 돌아와요.</p><div class="row"><button id="vmin" class="sub">깔끔하게</button><button id="vall" class="sub">모두 보기</button></div><div class="vlist">' + SHOWN.map(([k, n]) => '<button data-v="' + k + '" role="switch"><span>' + n + '</span><i></i></button>').join('') + '</div>');
  const lab = () => { $$('.vlist button').forEach(b => b.setAttribute('aria-checked', String(!!ui.show[b.dataset.v]))); }; lab();
  const put = f => { for (const [k] of SHOWN) ui.show[k] = f(k); ui.clean = false; saveUi(); ctl(); lab(); play('tap'); }; $$('.vlist button').forEach(b => b.onclick = () => put(k => k === b.dataset.v ? (ui.show[k] ? 0 : 1) : ui.show[k])); $('#vmin').onclick = () => put(() => 0); $('#vall').onclick = () => put(() => 1);
}
$('#me').onclick = meSheet; $('#gold').onclick = meSheet; $('#seed').onclick = () => { selectTab('signal'); sigView('invest'); };
/** 빨간 점은 무료로 받을 것이 있을 때만. 첫 안내 동안에는 켜지 않는다. 메뉴 단추의 점은 안에 점이 하나라도 있으면 켠다 */
const mdots = {};
function mdot(k, on) { mdots[k] = on; const q = !guideOn('new', 'play'); for (const n in mdots) $('#menu [data-m=' + n + ']')?.classList.toggle('dot', q && mdots[n]); $('#menub').classList.toggle('dot', q && Object.values(mdots).some(Boolean)); return on; }
function badge() { mdot('cal', acc.den.att.d !== dayKey()); }

// ── 저장(서버)
let lastCloud = 0, cloudBusy = false, cloudErr = '';
const CAP = 6000;                                    // 서버 규칙의 한 칸 최대 글자 수
let cloudSeen = 0, clash = null;
/** 서버 사본을 먼저 읽는다. '없음'과 '못 읽음'을 구분하고, 못 읽었으면 덮어쓰지 않는다 */
async function cloudCheck() {
  if (clash) return false; if (Date.now() - cloudSeen < 1800000) return true; let v, r = null;
  try { v = await within(net.loadAccount(acc.cloud.code)); } catch { cloudErr = '서버 기록을 확인하지 못해 서버 저장을 미뤘어요. 이 기기에는 저장돼 있어요'; return false; }
  if (v) { const c = SV.compareCloud(acc, v.inv || '', DEV); if (acc.cloud.reset) SV.keepCopy(store, 'server', { inv: v.inv }); else if (c.k === 'theirs' || c.k === 'bad') { try { r = await within(net.loadAccount(acc.cloud.code, 'rush')); } catch { /* 숫자만 못 보여 준다 */ } clashAt = 0; clash = { ...c, inv: v.inv, rush: r?.inv || '', at: +v.ts || 0 }; cloudErr = '서버에 다른 기기에서 저장한 기록이 있어요. 어느 쪽으로 이어 할지 골라 주세요'; return false; } }
  cloudSeen = Date.now(); return true;
}
let cloudP = null, cloudNext = null, cloudDue = false;
/** 밀렸거나 실패한 서버 저장만 20초마다 다시 한다. 두 기록이 다를 때와 기록이 너무 클 때는 하지 않는다 */
setInterval(() => { if ((cloudDue || cloudErr) && !clash && !cloudBusy && !document.hidden && net.st.status === 'online' && !cloudErr.includes('너무 커요')) { net.wake?.(); cloudSave(true); } }, 20000);
/** 끊긴 직후에는 서버가 답을 주지 않는다. 10초까지만 기다리고 실패로 알린다(늦게 적혀도 같은 기기 기록이라 덮어쓰기 충돌이 아니다) */
const within = (p, ms = 10000) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error('timeout')), ms); })]).finally(() => clearTimeout(t)); };
/** 지금 기록을 서버에 저장했으면 true. 앞선 저장이 끝나지 않았으면 그 뒤에 지금 기록을 한 번 더 적는다(예전 내용으로 '저장했다'고 하지 않는다) */
function cloudSave(force = false) {
  if (cloudBusy) return force ? cloudNext ||= cloudP.then(() => { cloudNext = null; return cloudSave(true); }) : Promise.resolve(false); return cloudP = cloudOnce(force);
}
async function cloudOnce(force) {
  if (force && !readonly && net.st.status !== 'online') cloudDue = true;
  if (readonly || net.st.status !== 'online' || (!force && Date.now() - lastCloud < 60000)) return false;
  cloudBusy = true;
  try {
    if (!acc.cloud.code) { acc.cloud.code = newCode(); cloudSeen = Date.now(); } if (!await cloudCheck()) return false;
    const body = JSON.stringify({ ...acc, cloud: { code: '', rev: acc.cloud.rev + 1, at: Date.now(), dev: DEV } }), rb = M.packRush(rushData), rs = acc.cloud.reset ? { rs: true } : {};
    if (body.length > CAP || rb.length > CAP) { if (!cloudErr) say('기록이 커서 서버 저장을 못 했어요. 이 기기에는 저장돼 있어요', 4200); cloudErr = '서버 저장 실패 · 기록이 너무 커요(이 기기에는 저장됨)'; return false; }
    await within(net.saveAccount(acc.cloud.code, { nick: acc.nick, pts: acc.stats.rounds + acc.den.wins, inv: body, ts: Date.now(), v: 'ac2m1', ...rs }));
    await within(net.saveAccount(acc.cloud.code, { nick: acc.nick, pts: rushData.rec.runs, inv: rb, ts: Date.now(), v: 'ac2m1r', ...rs }, 'rush'));
    acc.cloud.rev++; acc.cloud.at = Date.now(); delete acc.cloud.reset; lastCloud = Date.now(); cloudErr = ''; cloudDue = false; save(); return true;
  } catch { cloudErr = '서버 저장이 잠시 안 됐어요. 곧 다시 해요'; return false; } finally { cloudBusy = false; }
}
const packNow = () => ({ acc: JSON.stringify(acc), rush: JSON.stringify(rushData) });
/** 두 기록이 다를 때: 고르지 않은 쪽도 이 기기에 남긴다. 합치거나 자동으로 고르지 않는다 */
function clashSheet() {
  if (!clash) return; const c = clash, when = t => t ? new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '알 수 없음'; let o = null; try { o = c.rush ? M.unpackRush(c.rush) : null; } catch { /* 숫자 없이 보여 준다 */ }
  modal('어느 기록으로 이어 할까요?', '<p>' + (c.k === 'bad' ? '서버에 있는 기록을 읽지 못했어요. 지우지 않고 그대로 두었어요.' : '다른 기기에서 저장한 기록이 서버에 있어요. 고르지 않은 쪽도 이 기기에 보관해 둘게요.') + '</p><div class="box"><h3>이 기기</h3>' + pair('러시 단계', rushData.stage) + pair('장비', rushData.gear.length + '개') + pair('마지막 저장', when(acc.cloud.at)) + '</div>' + (c.a ? '<div class="box"><h3>서버</h3>' + pair('러시 단계', o ? o.stage : '확인 못 함') + pair('장비', o ? o.gear.length + '개' : '확인 못 함') + pair('마지막 저장', when(c.a.cloud?.at || c.at)) + '</div>' : '')
    + '<div class="row"><button class="sub" id="ckMine">이 기기 기록으로</button>' + (c.a && o ? '<button class="go" id="ckSrv">서버 기록으로</button>' : '') + '</div><button class="sub wide" id="ckLater">나중에 고르기</button><p class="tiny">고를 때까지 서버에는 저장하지 않아요. 이 기기에는 계속 저장돼요.</p>');
  $('#ckLater').onclick = closeSheet; const no = () => say('저장 공간이 부족해서 바꾸지 않았어요');
  $('#ckMine').onclick = () => { if (SV.keepCopy(store, 'server', { inv: c.inv, rush: c.rush })) { no(); return; } acc.cloud.rev = Math.max(acc.cloud.rev, c.a?.cloud?.rev | 0); acc.cloud.reset = true; clash = null; cloudErr = ''; cloudSeen = Date.now(); save(); closeSheet(); cloudSave(true); say('이 기기 기록으로 이어 할게요'); };
  if ($('#ckSrv')) $('#ckSrv').onclick = () => { if (SV.keepCopy(store, 'local', packNow())) { no(); return; } const a = upgrade(JSON.parse(c.inv)); a.cloud = { code: acc.cloud.code, rev: c.a.cloud?.rev | 0, at: Date.now() }; clash = null; cloudErr = ''; cloudSeen = Date.now(); putAll(a, o); say('서버 기록으로 이어 할게요'); };
}
let clashAt = 0; setInterval(() => { if (clash && !clashAt && $('#shade').hidden && !rush.battling() && !document.hidden) { clashAt = 1; clashSheet(); } }, 1000);
/** 기록이 있는데 읽지 못했을 때. 고르기 전에는 아무것도 적지 않는다 */
function frozenSheet() {
  modal('기록을 읽지 못했어요', '<p>이 기기에 기록이 있지만 열지 못했어요. 원본은 그대로 두었고, 지금은 저장하지 않는 연습 상태예요.</p><button class="go wide" id="fzRe">다시 읽어 보기</button><button class="sub wide" id="fzCode">이어하기 코드로 불러오기</button><button class="sub wide" id="fzNew">원본을 보관하고 새로 시작</button>');
  $('#fzRe').onclick = () => location.reload(); $('#fzCode').onclick = settingSheet;
  $('#fzNew').onclick = () => { const b = $('#fzNew'); if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더 누르면 새로 시작해요. 원본은 보관돼요'; return; } if (!thaw()) return; const a = getOrCreate({ getItem: () => null, setItem() {} }, KEY, 'local-' + Math.random().toString(36).slice(2, 10)).acc; a.nick = acc.nick; M.ensure(a); D.gain(a, 60, 'welcome'); putAll(a, M.freshRush(Date.now())); say('원본을 보관하고 새로 시작했어요'); };
}
/** 읽지 못한 원본을 옆 칸에 옮겨 적은 뒤에만 저장 잠금을 푼다 */
function thaw() { if (!frozen) return true; const e = SV.keepCopy(store, 'bad', { acc: boxA.raw, rush: boxR.raw }); if (e) { say('저장 공간이 부족해서 원본을 보관하지 못했어요. 그대로 둘게요'); return false; } frozen = false; readonly = false; holdLock(); $('#ro').hidden = true; return true; }
/** 기록 통째로 바꾸기(불러오기·처음부터). 러시 엔진이 붙잡고 있는 객체는 그대로 두고 내용만 바꾼다 */
function putAll(a, r) { acc = a; M.ensure(acc); F.ensure(acc.den); guide.step = 'done'; saveGuide(); const n = M.fixRush(r); for (const k of Object.keys(rushData)) delete rushData[k]; Object.assign(rushData, n); newWave(); buildSkills(); save(); closeSheet(); if (rush.mode() !== 'off') rush.show(rush.mode()); refresh(); }

// ── 광장·게시판 보호: 이용 약속, 거르기, 신고, 차단, 가리기
const isHidden = id => !!(hcfg().hide || {})[id] || (settings.rep || []).includes(id), agreed = () => settings.rule === GD.RULE_V, sentLog = [];
/** 처음 글을 올리기 전에 한 번 묻는다. 동의하기 전에는 아무것도 보내지 않는다 */
function agree(next) {
  modal('광장 약속', '<ul class="rules">' + GD.RULES.map(t => '<li>' + t + '</li>').join('') + '</ul><p class="tiny">약속을 어기면 글이 가려지거나 잠시 글을 쓸 수 없어요. 잘못 가려졌다면 설정의 운영자에게 알리기로 알려 주세요.</p><button class="go wide" id="agY">약속할게요</button><button class="sub wide" id="agN">구경만 할게요</button>');
  $('#agY').onclick = () => { settings.rule = GD.RULE_V; settings.ruleAt = Date.now(); saveUi(); closeSheet(); next && next(); }; $('#agN').onclick = closeSheet;
}
/** 올릴 수 없으면 까닭을 돌려준다 */
function stopText(text, kind) {
  const b = net.st.uid && banOf(net.board?.(), net.st.uid); if (b) return '지금은 글을 쓸 수 없어요. ' + new Date(b.u).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '에 풀려요' + (b.y ? ' · ' + String(b.y).slice(0, 20) : '');
  if (kind !== 'chat' && hcfg().board === false && !admin.isHost()) return '방장이 게시판 글쓰기를 잠시 쉬게 했어요'; const c = GD.check(text, admin.isHost()); if (c) return c.t;
  return kind !== 'chat' && GD.dup(settings.said, text, Date.now()) ? '같은 글은 하루에 한 번만 올릴 수 있어요' : '';
}
function blockUser(uid, nick) { if (!uid) return; if (!settings.blocked.includes(uid)) settings.blocked.push(uid); (settings.bn ||= {})[uid] = String(nick || '개미').slice(0, 12); saveUi(); for (const e of $$('#feed .msg')) if (e.dataset.uid === uid) e.remove(); pals.blockedNow(uid); }
function unblockUser(uid) { settings.blocked = settings.blocked.filter(u => u !== uid); if (settings.bn) delete settings.bn[uid]; saveUi(); }
/** 신고: 까닭을 고르면 바로 접수하고, 신고한 글은 이 기기에서 먼저 가린다 */
function reportSheet(m, where, after) {
  modal('무엇이 문제인가요?', '<p>"' + esc(String(m.text || '').slice(0, 80)) + '"</p><div class="whys">' + GD.WHYS.map(([k, t]) => '<button class="sub wide" data-why="' + k + '">' + t + '</button>').join('') + '</div><p class="tiny">누가 신고했는지는 상대에게 보이지 않아요. 신고한 글은 이 기기에서 바로 가려져요.</p>');
  $$('[data-why]').forEach(b => b.onclick = async () => { const t = GD.WHYS.find(w => w[0] === b.dataset.why)[1]; $$('[data-why]').forEach(q => { q.disabled = true; }); try { await net.report(m, where + ': ' + t, acc.nick); } catch { say('신고를 보내지 못했어요. 연결을 확인하고 다시 해 주세요'); $$('[data-why]').forEach(q => { q.disabled = false; }); return; }
    if (m.id) { settings.rep = [...(settings.rep || []), m.id].slice(-200); saveUi(); for (const e of $$('#feed .msg')) if (e.dataset.id === m.id) e.remove(); } after && after();
    modal('신고를 받았어요', '<p>운영자가 확인할게요. 이 글은 이제 이 기기에서 보이지 않아요.</p>' + (m.uid ? '<button class="sub wide" id="rpB">' + esc(m.nick || '이 사람') + '님 차단하기</button>' : '') + '<button class="go wide" id="rpO">확인</button>'); $('#rpO').onclick = closeSheet; if ($('#rpB')) $('#rpB').onclick = () => { blockUser(m.uid, m.nick); after && after(); closeSheet(); say('차단했어요. 설정에서 풀 수 있어요'); }; });
}
/** 운영자에게 알리기: 이의 신청도 여기로 받는다. 신고와 같은 자리에 적힌다 */
function tellSheet() {
  modal('운영자에게 알리기', '<p>잘못 가려진 글이나 불편한 점을 알려 주세요. 연락처는 적지 않아도 돼요.</p><textarea id="tellT" maxlength="180" rows="4" aria-label="알릴 내용"></textarea><button class="go wide" id="tellG">보내기</button>');
  $('#tellG').onclick = async () => { const t = $('#tellT').value.trim().slice(0, 180); if (t.length < 5) { say('조금만 더 자세히 적어 주세요'); return; } $('#tellG').disabled = true; try { await net.report({ uid: net.st.uid, nick: acc.nick, id: '', text: t }, '운영자에게: 문의', acc.nick); closeSheet(); say('운영자에게 전달했어요'); } catch { say('보내지 못했어요. 연결을 확인하고 다시 해 주세요'); if ($('#tellG')) $('#tellG').disabled = false; } };
}
function blockSheet() {
  const L = settings.blocked; modal('차단한 사람', (L.length ? L.map(u => '<div class="vrow"><div><b>' + esc(settings.bn?.[u] || '이름 모름') + '</b></div><button class="sub" data-ub="' + esc(u) + '">풀기</button></div>').join('') : '<p class="mid">차단한 사람이 없어요.</p>') + '<p class="tiny">차단하면 그 사람의 글, 댓글, 말풍선, 캐릭터가 이 기기에서 보이지 않아요.</p>');
  $$('[data-ub]').forEach(b => b.onclick = () => { unblockUser(b.dataset.ub); blockSheet(); say('차단을 풀었어요'); });
}

// ── 광장 채팅
const joinedAt = Date.now(), seen = new Set(), pend = new Map(); let lastSend = 0, times = [], unread = 0, composing = false;
const botsOn = () => hcfg().bots !== false && !settings.nobot, botNm = id => BOTS.find(b => b.id === id);
function bubble({ nick, text, mine, bot, uid, id, hue }) {
  const el = document.createElement('div'); el.className = 'msg' + (mine ? ' mine' : bot ? ' bot' : ''); if (uid) el.dataset.uid = uid; if (id) el.dataset.id = id;
  el.innerHTML = '<button class="sender" aria-label="' + esc(nick) + ' 정보">' + (bot ? iconHtml('bot:' + bot, 44) : faces[mine ? 0 : hue]) + '</button><div><b></b><small></small><div class="body"></div></div>';
  el.querySelector('b').textContent = nick; el.querySelector('small').textContent = bot ? '봇' : ''; el.querySelector('.body').textContent = text;
  el.querySelector('button').onclick = () => mine ? meSheet() : bot ? botSheet(bot) : msgSheet({ nick, text, uid, id });
  const f = $('#feed'), stick = f.scrollHeight - f.scrollTop - f.clientHeight < 40; f.appendChild(el); while (f.children.length > 80) f.children[1].remove();
  if (stick || mine) f.scrollTop = f.scrollHeight; else { unread++; $('#newmsg').hidden = false; $('#newmsg').textContent = '새 글 ' + unread; } return el;
}
function chatIn(m) {
  if (seen.has(m.id) || settings.blocked.includes(m.uid) || isHidden(m.id)) return; seen.add(m.id);
  if (m.mine && pend.has(m.text)) { pend.get(m.text).querySelector('small').textContent = ''; pend.delete(m.text); return; }
  bubble({ ...m, hue: m.uid ? peerHue(m.uid) : 1 }); if (!m.mine && m.ts > joinedAt) rush.heard(m.uid, m.text);
}
function botSheet(id) { const b = botNm(id), f = pals.friendsOf().includes('bot:' + id); modal('<i class="bt">봇</i> ' + b.n, '<div class="palv"><span class="av">' + iconHtml('bot:' + id, 44) + '</span><div><b>' + b.t + '</b><small>사람이 아니라 게임이 움직이는 친구예요</small></div></div><button class="go wide" id="bfr">' + (f ? '친구 보기' : '친구 목록 열기') + '</button><p class="tiny">봇이 하는 투자 이야기는 지어낸 모의 연습이에요. 설정에서 봇 이야기를 숨길 수 있어요.</p>'); $('#bfr').onclick = () => f ? pals.view('bot:' + id) : pals.open(); }
function msgSheet(m) {
  modal(esc(m.nick), '<p>"' + esc(m.text) + '"</p><div class="row"><button id="blk" class="sub">차단</button><button id="rpt" class="sub">신고</button></div><p class="tiny">차단하면 이 기기에서 그 사람의 글과 캐릭터가 숨겨져요. 신고는 운영자에게 전달돼요.</p>');
  { const q = pals.button(m.uid, m.nick); if (q) $('#sheet .row').before(q); }
  $('#blk').onclick = () => { blockUser(m.uid, m.nick); closeSheet(); say('차단했어요. 설정에서 풀 수 있어요'); }; $('#rpt').onclick = () => reportSheet(m, '채팅');
}
function peerSheet(p) { modal(esc(p.nick), '<p>' + esc(p.title || '') + '</p><div class="row"><button id="pblk" class="sub">차단</button><button id="prp" class="sub">신고</button><button id="ptalk" class="go">인사하기</button></div>'); { const q = pals.button(p.uid, p.nick); if (q) $('#sheet .row').before(q); } $('#prp').onclick = () => reportSheet({ uid: p.uid, nick: p.nick, id: '', text: '이름: ' + p.nick + (p.title ? ' / 칭호: ' + p.title : '') }, '이웃'); $('#ptalk').onclick = () => { closeSheet(); rush.hello(p.uid); sendChat(p.nick + '님 안녕하세요!'); }; $('#pblk').onclick = () => { blockUser(p.uid, p.nick); closeSheet(); say('차단했어요. 설정에서 풀 수 있어요'); }; }
$('#feed').onscroll = () => { const f = $('#feed'); if (f.scrollHeight - f.scrollTop - f.clientHeight < 40) { unread = 0; $('#newmsg').hidden = true; } };
$('#newmsg').onclick = () => { $('#feed').scrollTop = $('#feed').scrollHeight; };
$('#chatin').addEventListener('compositionstart', () => composing = true); $('#chatin').addEventListener('compositionend', () => composing = false);
$('#compose').onsubmit = e => { e.preventDefault(); if (composing) return; const i = $('#chatin'); if (sendChat(i.value)) i.value = ''; };
function sendChat(v) {
  const text = v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120); if (!text) return false; if (!agreed()) { agree(() => { if (sendChat(v)) $('#chatin').value = ''; }); return false; } { const w = stopText(text, 'chat'); if (w) { say(w); return false; } } if (hcfg().chat === false && !admin.isHost()) { say('방장이 채팅을 잠시 꺼 두었어요'); return false; }
  const n = Date.now(); times = times.filter(t => n - t < 10000); if (n - lastSend < 1200 || times.length >= 5) { say('조금만 천천히 보내 주세요'); return false; }
  lastSend = n; times.push(n); rush.talk(text);
  const el = bubble({ nick: acc.nick, text, mine: true });
  if (botsOn() && (net.st.status !== 'online' || rush.count() < 1)) botAnswer(text);
  if (net.st.status !== 'online') return true;
  el.querySelector('small').textContent = '보내는 중'; pend.set(text, el);
  net.sendChat(pubNick(), text).catch(() => { el.querySelector('small').textContent = '못 보냈어요'; pend.delete(text); }); return true;
}
// ── 봇의 채팅: 이 기기에서만 만들어 보여 준다(서버에 쓰지 않음). 사람이 많으면 스스로 조용해진다
const botUsed = new Map(); let chatAt = Date.now() - 3 * 36e5, mileOld = null;
const mile = () => ({ stage: rushData.stage, wave: acc.den.ft?.best || 0, level: acc.level, ants: Object.keys(rushData.ch).length }), botSay = (bot, text, id) => bubble({ nick: botNm(bot).n, text, bot, id });
function botAnswer(text) { const r = chatReply(text, text + Date.now() % 997, botUsed); if (r) setTimeout(() => { if (botsOn()) botSay(r.bot, r.text); }, reduced ? 900 : 1600 + Math.random() * 2600); }
function botTick(first) {
  const now = Date.now(); if (!botsOn()) { chatAt = now; mileOld = mile(); return; } const L = botChat(chatAt, now, net.st.status === 'online' ? rush.count() : 0); chatAt = now;
  for (const c of first ? L.slice(-3) : L) botSay(c.bot, c.text, c.id); if (first) { unread = 0; $('#newmsg').hidden = true; mileOld = mile(); return; }
  const cur = mile(); if (rush.battling()) return; for (const [i, q] of praise(mileOld, cur, dayKey()).entries()) setTimeout(() => { if (botsOn()) botSay(q.bot, q.text); }, 4000 + i * 9000); mileOld = cur;
}
$('#emos').innerHTML = ['👋', '🚀', '😭', '💃'].map((c, i) => '<button type="button" data-e="' + i + '" aria-label="' + ['인사', '떡상', '눈물', '춤'][i] + '">' + c + '</button>').join('');
$$('#emos button').forEach(b => b.onclick = () => { rush.emote(+b.dataset.e); $('#emos').hidden = true; }); $('#emob').onclick = () => { $('#emos').hidden = !$('#emos').hidden; };

// ── 새 글·영상 간판(주소는 레버가치 채널 것만 통과)
let news = [], newsTitle = '';
const mine = u => /^https:\/\/(blog\.naver\.com\/leverage_expert|www\.youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)/.test(u);
function setNews(v) {
  const pick = (a, k) => (Array.isArray(a) ? a : Object.values(a || {})).filter(x => x && typeof x.t === 'string' && mine(String(x.u || ''))).slice(0, 4).map(x => ({ k, t: x.t.slice(0, 80), u: x.u, ts: +x.ts || 0 }));
  news = [...pick(v?.yt, '영상'), ...pick(v?.blog, '글')].sort((a, b) => b.ts - a.ts); newsTitle = news[0]?.t || '';
}

// ── 시장 기록
const signals = createSignals({ onData: onSignals, $, $$, esc, modal, closeSheet, ui, url: params.get('sigurl') || '/data.json' });
function sigView(v) { $$('#sigseg button').forEach(b => b.classList.toggle('on', b.dataset.s === v)); $('#siglist').hidden = v !== 'list'; $('#stock').hidden = v !== 'invest'; if (v === 'invest') { stock.render(); loadCity(); freshCloses(); } $('#signal').scrollTop = 0; }
$$('#sigseg button').forEach(b => b.onclick = () => sigView(b.dataset.s));

// ── 게시판
// ── 친구(규칙 shared/pals.js, 화면 pals.js). 저장은 이 기기에만 한다
const PKEY = 'ac2:v1:pals', topCh = () => { const own = Object.keys(rushData.ch).filter(k => rush.kit.CH[k]).sort((a, b) => rush.cg(b) - rush.cg(a)); return rush.kit.CH[rushData.lead] ? rushData.lead : own[0] || ''; }, starN = n => [3, 6, 10, 16].filter(q => n >= q).length;
const pals = createPals({
  $, $$, esc, modal, closeSheet, say, play, net, agreed, agree, block: blockUser, blocked: () => settings.blocked, readonly: () => readonly, battling: () => rush.battling(), botsOn, copy: copyText,
  load: () => { try { return JSON.parse(store.getItem(PKEY) || 'null'); } catch { return null; } }, save: p => { if (!readonly) SV.writeAll(store, [[PKEY, JSON.stringify(p)]]); }, today: dayKey, week: () => weekId(Date.now()),
  me: () => { const id = topCh(); return { nick: pubNick(), st: rushData.stage, w: acc.den.ft?.best || acc.den.best, lead: id, g: id ? rush.cg(id) : 0, s: id ? starN(rushData.ch[id] || 0) : 0, lv: acc.level, ttl: rushData.ttl || levelTitle(acc.level) }; },
  wins: () => (acc.den.ft ? acc.den.ft.win : acc.den.wins) || 0, top: () => Math.max(0, ...Object.keys(rushData.ch).filter(k => rush.kit.CH[k]).map(k => rush.cg(k))), leads: ['KO', 'JNJ', 'AAPL', 'NVDA', 'MSFT', '삼성전자'], art: id => rush.kit.CH[id]?.a, label: id => rush.label(id),
  sugar: n => { rushData.sugar += n; dirty = true; save(); refresh(); }, icon: k => iconHtml(k, 44), dot: n => mdot('pal', !!n),
});
// ── 개미시티 수첩: 오늘 목표 · 주간 놀이 · 지도 · 오래 키우기(규칙 shared/season.js)
let oddOn = false, oddRun = false;   // 엉뚱한 규칙은 고른 그 한 판에만
const season = createSeason({
  S: () => rushData, now: () => Date.now(), modal: (t, html) => modal(t, html), root: () => $('#sheet'), say, save: () => { dirty = true; save(); refresh(); seaDot(); }, sfx: k => play(k), readonly: () => readonly, changed: t => { changed(t); rush.refresh?.(); },
  gear: () => rushData.gear, eq: () => rushData.eq, slot: i => rush.slotOf(i), slotName: k => rush.slotN(k), room: k => acc.den.rx[k] | 0, drop: ids => { rushData.gear.splice(0, rushData.gear.length, ...rushData.gear.filter(q => !ids.includes(q.id))); }, power: () => rush.power(), looks: seaLook, play: () => { closeSheet(); selectTab('rush'); oddOn = true; rush.start(Math.max(1, rushData.stage - 1)); },
});
function seaDot() { const r = season.ready(); return mdot('book', !!(r.day || r.week || r.map)); }
function seaLook(l = rushData.sea?.look || {}) { for (const [k, el] of [['frame', $('#face')], ['plate', $('#nickv')]]) { if (!el) continue; el.className = el.className.split(' ').filter(c => !c.startsWith('lk-')).join(' ') + (l[k] ? ' lk-' + k + ' lk-' + l[k] : ''); } }
SEA.wire('fort', 'quest', 'hi'); SEA.roll(rushData, Date.now()); seaLook(); setInterval(() => { if (!readonly && !document.hidden) { SEA.roll(rushData, Date.now()); seaDot(); } }, 30000);
const board = createBoard({ $, $$, esc, modal, closeSheet, say, net, play, blocked: () => settings.blocked, block: blockUser, hidden: isHidden, report: reportSheet, stop: stopText, agreed, agree, wrote: (t, o) => { if (!o.del) { settings.said = GD.remember(settings.said, t, Date.now()); saveUi(); } }, icon: k => iconHtml(k, 40), env: () => ({ mood: moodNow(), bots: botsOn() }), palBtn: (u, n) => pals.button(u, n), me: () => ({ nick: pubNick(), stage: rushData.stage, ch: rushData.lead, ttl: rushData.ttl }), posted: () => rush.stat('post', 1) });
function plzView(v) { ui.plz = v; saveUi(); $$('#plseg button').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); $('#app').dataset.plz = v; plzDeck.fit(); for (const s of ['#feed', '#compose']) $(s).hidden = v !== 'chat'; $('#newmsg').hidden = true; $('#emos').hidden = true; board.show(v === 'board' && ui.tab === 'plaza'); if (ui.tab === 'plaza') layout(); if (v === 'chat') $('#feed').scrollTop = $('#feed').scrollHeight; }
$$('#plseg button').forEach(b => b.onclick = () => plzView(b.dataset.v));

// ── 화면 전환
const TABS = [['den', '내 굴'], ['rush', '러시'], ['plaza', '광장'], ['signal', '시장']], tabWas = [];
TABS.forEach(([k, n]) => { $('#t-' + k).innerHTML = icon(k, 26) + '<span>' + n + '</span>'; $('#t-' + k).onclick = () => selectTab(k); });
$('nav').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; const i = (TABS.findIndex(t => t[0] === ui.tab) + d + TABS.length) % TABS.length; selectTab(TABS[i][0]); $('#t-' + TABS[i][0]).focus(); });
function selectTab(k, sub, back_) {
  closeSheet(); $('#toast').hidden = true; if (!back_ && ui.tab !== k) { tabWas.push(ui.tab); if (tabWas.length > 8) tabWas.shift(); } ui.tab = k; saveUi(); $('#app').dataset.tab = k; $('#app').classList.remove('fight'); $('nav').inert = false;
  for (const [x] of TABS) { $('#' + x).hidden = x !== k; $('#t-' + x).setAttribute('aria-selected', String(x === k)); $('#t-' + x).tabIndex = x === k ? 0 : -1; }
  $('#wave').hidden = k !== 'den'; visitPaint(); $('#ctl').hidden = k !== 'den' && k !== 'plaza'; menu(false); $('#emos').hidden = true; snd.mood(k === 'den' ? 'den' : 'calm'); snd.sync(); hud(); $('#whoat').hidden = k !== 'plaza'; field.clear(); refresh();
  if (rush.battling()) rush.show('off'); layout(); deck.fit(); plzDeck.fit(); rush.show(k === 'plaza' ? 'plaza' : k === 'rush' ? 'prep' : 'off', sub);
  if (k === 'plaza') { plzView(ui.plz); whoLine(); } else board.show(false);
  if (k === 'signal') signals.open();
}
// 러시 그림이 놓일 자리: 광장은 #scene, 러시 준비는 위·아래 막대 사이, 전투는 화면 전체
function layout() {
  const a = $('#app').getBoundingClientRect(), t = $('#top').getBoundingClientRect(), n = $('nav').getBoundingClientRect(), s = $('#scene').getBoundingClientRect(), side = n.left > a.left + 4;
  const headH = t.bottom - a.top, navH = a.bottom - n.top, b = rush.battling() ? { left: 0, top: 0, width: a.width, height: a.height } : ui.tab === 'plaza' ? { left: s.left - a.left, top: s.top - a.top, width: s.width, height: s.height } : { left: 0, top: headH, width: a.width, height: a.height - headH - (side ? 0 : navH) };
  rush.layout({ ...b, headH, navH: side ? 0 : navH });
}
// 글자를 크게 쓰는 기기(150% 이상)면 줄을 풀어 세로로 흐르게 한다
function bigText() { const p = $('#probe'), c = bigText.c ||= document.createElement('canvas').getContext('2d'); { const q = getComputedStyle(p); c.font = q.fontWeight + ' 16px ' + q.fontFamily; } const on = p.getBoundingClientRect().width / Math.max(1, c.measureText(p.textContent).width) > 1.3; if (document.documentElement.classList.contains('bigtx') !== on) { document.documentElement.classList.toggle('bigtx', on); rush.big?.(on); } }
new ResizeObserver(() => { bigText(); layout(); deck.fit(); plzDeck.fit(); }).observe($('#app')); new ResizeObserver(bigText).observe($('#probe'));

// ── 뒤로: 시스템 뒤로·웹 뒤로·Esc·닫기가 모두 같은 순서로 한 단계씩 닫는다
// 자판 → 확인 → 상세 → 판의 직전 높이 → 앞 탭 → 내 굴. 닫을 것이 없으면 false
function back() {
  const host_ = $('#rush'), a = document.activeElement, f = a === host_ ? host_.shadowRoot.activeElement : a; if (f && /^(INPUT|TEXTAREA)$/.test(f.tagName)) { f.blur(); return true; }
  if (!$('#shade').hidden) { const b = sheetBack; if (b) b(); else closeSheet(); return true; }
  if (!$('#menu').hidden) { menu(false); $('#menub').focus({ preventScroll: true }); return true; }
  if (rush.back()) return true;
  if (!$('#emos').hidden) { $('#emos').hidden = true; return true; }
  if (ui.tab === 'den' && fortOn() && fort.esc()) return true; if (ui.tab === 'den' && deck.step() === 2) { deck.set(deck.prev()); return true; } if (plzDeck.full()) { plzDeck.small(); return true; }
  if (ui.tab !== 'den') { let k = tabWas.pop(); while (k === ui.tab) k = tabWas.pop(); selectTab(k || 'den', undefined, true); return true; }
  return false;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); back(); } });
// 웹 뒤로: 손가락이 닿은 뒤에만 빈 기록을 몇 칸 쌓아 두고, 뒤로 올 때마다 한 단계씩 닫는다
const depth = () => history.state?.ac2 | 0; function pad() { try { for (let i = depth() + 1; i <= 3; i++) history.pushState({ ac2: i }, ''); } catch { /* 막힌 환경 */ } }
let leaving = false; for (const n of ['pointerup', 'keydown']) addEventListener(n, () => { if (!leaving && depth() < 3) pad(); }, true);
addEventListener('popstate', () => { if (leaving) return; if (back()) { if (depth() < 1) pad(); return; } leaving = true; const n = depth(); history.go(-n - 1); setTimeout(() => { if (depth() === n && n) history.go(-n); setTimeout(() => { leaving = false; }, 300); }, 400); }); $('#gob').onclick = () => { if (guideOn('new') && !readonly) { selectTab('rush'); rush.start(1); } else selectTab('rush'); };
$('#ro').onclick = () => { if (frozen) { frozenSheet(); return; } try { sessionStorage.setItem('ac2:m1:takeover', '1'); } catch {} location.reload(); };

// ── 오늘의 장세(공포·탐욕 지수)와 신호 종목
let market = null; fetch(params.get('sigurl') || '/data.json').then(r => r.json()).then(j => { market = j.market || null; if (rushReady) rush.refresh(); }).catch(() => {});
function moodNow() { const f = market && Number(market.fg); return !market || !Number.isFinite(f) ? 'calm' : /공포/.test(market.label || '') || f < 45 ? 'fear' : /탐욕/.test(market.label || '') || f >= 57 ? 'greed' : 'calm'; }
let hotN = null, hotSet = new Set(); function isHot(id) { const L = signals.list(); if (L && L !== hotN) { hotN = L; hotSet = new Set(L.flatMap(s => [s.t, String(s.n).replace(/\(.*$/, '').trim()])); } return hotSet.has(id); }

// ── 무쌍 러시(메인 전투 + 광장 그림)
const rush = createRush($('#rush'), {
  dev: OFFLINE, load: () => rushData, save: () => { dirty = true; }, back, guide: guideOn, guideTo, guideOff: () => { guide.off = 1; saveGuide(); }, changed, lastChange: () => ui.chg || '', denGo: () => selectTab('den'),
  /** 결과를 적는다. cb 는 'local' → 'server' 또는 'fail' */
  commit: (first_, cb) => { const e = save(); cb(e ? 'fail' : 'local'); if (e) return false; cloudSave(first_).then(ok => { if (ok) cb('server'); }); if (first_) publishDen(); return true; },
  log: o => { if (!readonly) SV.logAdd(store, { v: 'm2-7', at: Date.now(), mood: moodNow(), ...o }); }, gold: () => acc.gold, setGold: v => { const d = Math.max(0, Math.round(v)) - acc.gold; if (d > 0) D.gain(acc, d, 'rush'); else if (d < 0) { acc.gold += d; acc.ledger.burned -= d; acc.ledger.byReason.rushUp = (acc.ledger.byReason.rushUp || 0) + d; } dirty = true; },
  clean: () => ui.clean, tag: () => !ui.clean && !!ui.show.tag, mood: moodNow, hot: isHot, room: k => roomLv(k), rooms: () => Object.keys(X.ROOMS).reduce((a, k) => a + roomLv(k), 0), perMin: () => M.perMin(acc.den, rushData.stage), raid: pts => { if (!readonly && net.st.status === 'online') net.putRaid({ nick: acc.nick, pts, title: rushData.ttl || levelTitle(acc.level) }).catch(() => {}); }, tune: k => { oddRun = oddOn && k === 'rush'; oddOn = false; const t = tune(), m = k ? SEA.mods(rushData, Date.now(), k, oddRun) : {}; return { ...t, hp: t.hp * (m.hp || 1), dmg: t.dmg * (m.dmg || 1), cnt: t.cnt * (m.n || 1), gold: t.gold * (m.gold || 1), xp: t.xp * (m.xp || 1), spd: t.spd * (m.spd || 1), joy: m.joy, rate: m.rate, rw: m.rw, atk: m.atk, me: m.me, pet: m.pet, mag: m.mag }; }, count: (k, n) => SEA.count(rushData, k, n, Date.now()), sea: () => SEA.bonus(rushData), raidRank: () => net.st.status === 'online' ? net.readRaid() : Promise.reject(new Error('off')),
  helps: () => M.helps(acc.den), nick: () => acc.nick, short: D.short, say, refresh, sfx: () => ui.sfx, bgm: () => ui.bgm, toggleSound: () => $('#sndb').onclick(), blocked: () => settings.blocked, news: () => newsTitle && '새 소식: ' + newsTitle,
  dot: v => $('#t-rush').classList.toggle('dot', v), openNews: channelSheet, openPeer: peerSheet, go: (t, sub) => selectTab(t, sub),
  sheet: on => $('#app').classList.toggle('rsheet', on), battle: () => { closeSheet(); $('#app').classList.add('fight'); $('nav').inert = true; guideTo('play'); layout(); },
  onResult: r => {
    const o = { seed: '' }; if (readonly) return o; if (E.addXp(acc, r.win ? 24 : 8, dayKey())) o.lv = '레벨 ' + acc.level + '이 됐어요';
    if (oddRun) { oddRun = false; const q = SEA.oddDone(rushData, Date.now()); if (q) say('엉뚱한 규칙을 즐겼어요 · 각설탕 +' + q.sugar); }
    if (r.win) { const sd = M.seedFor(acc.invest, 'clear', dayKey(), tune().seed); if (sd > 0) o.seed = String(sd); }
    return o;
  },
});
rush.big?.(document.documentElement.classList.contains('bigtx')); rushReady = true; { const f = ft(); if (!f.win && !f.fail && JSON.stringify(f.slot) === JSON.stringify(F.START)) { const q = F.suggest(f, ownAnts()); f.slot = q.slot; f.brick = q.brick; } } newWave();   // 처음 여는 성은 첫 공격로에 맞춘 배치로 시작한다
 faces = ['me:', 'ant:IWM', 'ant:QLD'].map(k => iconHtml(k, 44)); myFace(); field.sel = rsel;
const movedSheet = m => modal('내 굴과 러시가 하나가 됐어요', '<div class="hello"><div>' + icon('den', 34) + '<p><b>내 굴</b>방을 짓고 키우면 골드와 각설탕이 저절로 쌓여요.</p></div><div>' + icon('rush', 34) + '<p><b>러시</b>단계가 오를수록 빨라지고 던전, 전직, 레이드가 열려요.</p></div><div>' + icon('plaza', 34) + '<p><b>광장</b>채팅하고, 게시판에 글과 댓글을 남겨요.</p></div></div><p class="mid">레벨 ' + acc.level + ', 방 단계, 달러 시드를 그대로 가져왔어요. 골드는 ' + D.short(m.note.gold) + '이에요.' + (m.note.extra ? ' 넘친 골드는 각설탕 ' + m.note.extra + '개로 바꿨어요.' : '') + (m.note.thanks ? ' 굴을 키워 온 보상으로 각설탕 ' + m.note.thanks + '개를 드려요.' : '') + '</p><p class="tiny">지금은 시험판이에요. 본편 기록은 그대로 있어요.</p><button class="go wide" id="okb">시작하기</button>');

// ── 시작
buildSkills(); ctl();
selectTab(['den', 'rush', 'plaza', 'signal'].includes(params.get('tab')) ? params.get('tab') : 'den');
if (readonly) { $('#ro').hidden = false; if (frozen) { $('#ro').textContent = '기록을 읽지 못했어요 · 눌러서 고르기'; frozenSheet(); } }
if (first && !readonly) { acc.den.last = Date.now(); if (moved.old) { movedSheet(moved); $('#okb').onclick = closeSheet; } else { deck.set(1, true); guideTo('new'); saveGuide(); } }
else if (!readonly) restReward();
// 시작 자금은 예전과 똑같이 한 번만 넣고, 안내는 모의투자를 처음 열 때 한다
if (!readonly) { const u = M.welcomeSeed(acc.invest); if (u) { ui.seedNote = u; save(); } ui.seenVer = 'm2'; saveUi(); }
badge(); refresh(); requestAnimationFrame(loop); signals.load();
if (Object.keys(acc.invest.book.pos || {}).length) loadCity();       // 보유 종목이 있으면 하루 한 번 정산이 필요
(async () => {
  whoLine();
  if (await net.connect()) {
    net.joinRoom(() => ({ nick: pubNick(), ...rush.pres(), title: rush.battling() ? '출격 중 St' + rushData.sel : rushData.ttl || levelTitle(acc.level) }));
    net.watchQuotes(WATCHM.map(w => w.sym)); setInterval(() => { if (!$('#stock').hidden) quotes.refreshTick(WATCHM.map(w => w.sym)); }, 5000);
    net.watchBoard(onBoard); net.watchGrant(onGrant); admin.resume(); const vi = () => ({ n: acc.nick, rm: ('ac2:' + ({ den: '굴', rush: '러시', plaza: '광장', signal: '시장' }[ui.tab] || '') + ' 스테이지 ' + rushData.stage + ' Lv' + acc.level).slice(0, 24) }); net.visitStart(vi); setInterval(() => { if (!document.hidden) { net.visitTouch(vi); publishInvest(); } }, 60000);
    $('#chatsys').textContent = '모두에게 보이는 광장이에요. 이름을 누르면 차단하거나 신고할 수 있어요.'; cloudSave(true); publishDen(); const pull = () => net.readNews().then(setNews).catch(() => {}); pull(); setInterval(pull, 900000);
  } else {
    $('#chatsys').textContent = '서버에 연결되지 않아 봇과 이야기하는 연습 광장이에요.';
  }
  whoLine(); stock.render(); refresh(); if (ui.tab === 'plaza') plzView(ui.plz);
  botTick(true); setInterval(() => { if (!document.hidden) botTick(); }, 20000); pals.start();
})();
window.__ac2 = { cloudState: () => ({ conn: net.st.conn, busy: cloudBusy, due: cloudDue, clash: !!clash, readonly, next: !!cloudNext }), pals, botTick, rush, snap: () => JSON.parse(JSON.stringify({ acc, rush: rushData, first, cloudErr, fight, tab: ui.tab, net: net.st.status, weak, guest: guest && guest.sym, guide, clash: clash && clash.k, frozen, saveErr })), back, guideTo: OFFLINE || LOCAL ? guideTo : undefined, safe: SV, store: OFFLINE ? store : undefined, cam: () => ({ y: field.cam, max: field.max() }), fort, F, view, fortOn, ftSet: OFFLINE ? (w, o) => { const f = ft(); f.w = w; f.best = Math.max(f.best, w); Object.assign(f, o); F.ensure(acc.den); newWave(); refresh(); } : undefined, nest: field, deck, plzDeck, ui, board, room: pickRoom, X, sec: n => { for (let i = 0; i < Math.min(n, 5000) * 10; i++) tick(); hud(); refresh(); }, snd: () => snd.state(), give: OFFLINE ? n => { D.gain(acc, n, 'test'); refresh(); } : undefined, set: OFFLINE ? (w, up) => { acc.den.wave = w; acc.den.best = Math.max(w, acc.den.best); if (up) acc.den.up = up; buildSkills(); newWave(); refresh(); } : undefined, callGuest: OFFLINE ? () => { guestAt = 0; guestTick(); } : undefined, visitSheet, cloudNow: LOCAL ? () => { cloudSeen = 0; return cloudSave(true); } : undefined, admin, tune, onBoard, invest: () => acc.invest, loadCity, netTest: LOCAL ? (f, ...a) => net[f](...a) : undefined, buyTest: LOCAL ? (s, q) => stock.buyTest(s, q) : undefined, callVisit: OFFLINE ? t => { ui.known = (ui.known || []).filter(q => q !== t); ui.visits = [t]; visitTick(); if (visit) visit.x = 268; return visit && visit.sym; } : undefined, news: OFFLINE ? setNews : undefined, rest: OFFLINE ? h => { closeSheet(); acc.den.last = Date.now() - h * 3600000; restReward(); } : undefined, sim: SIM, book: () => JSON.parse(JSON.stringify(acc.invest.book)), orders: () => stock.processReserves(), signals: () => signals.state(), cloud: OFFLINE ? undefined : () => cloudSave(true), tab: selectTab, econ: OFFLINE ? { perMin: () => M.perMin(acc.den, rushData.stage), harvest, spend: f => { const cap = acc.gold * f; let u = 0, n = 0; while (n < 99) { const k = M.autoPick(acc.den), c = M.costOf(acc.den, k); if (u + c > cap || !M.up(acc, k)) break; u += c; n++; } return n; }, up: k => M.up(acc, k) } : undefined };
