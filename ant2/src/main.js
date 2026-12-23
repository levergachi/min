// 개미시티 2D — 3화면 판(내 굴 · 광장 · 신호). 규칙은 shared/den.js, 화면은 이 파일.
// 저장: ac2:v1:* 만 사용. 이전 판 기록(슬롯·용병·도감 등)은 지우지 않고 그대로 둔다(이전 판: old.html).
import * as D from '../shared/den.js?v=n2';
import * as E from '../shared/economy.js?v=p2-9';
import { getOrCreate, upgrade, SCHEMA_VERSION } from '../shared/account.js?v=p2-9';
import { seedDropForWave } from '../shared/invest.js?v=p2-9';
import { fmtMu, USD_F } from '../shared/portfolio.js?v=p2-9';
import { usSession, usLastClose } from '../shared/market.js?v=p2-9';
import * as S3 from '../shared/settle3x.js?v=p2-9';
import { levelTitle, WATCH } from '../shared/themes.js?v=p2-9';
import { createField, FORT } from './field.js?v=n2';
import { createNet, newCode } from './net.js?v=n2';
import { createQuotes } from './quotes.js?v=p2-9';
import { createStock } from './stock.js?v=p2-9';
import { createCity } from './city.js?v=p2-9';
import { createSound } from './sound.js?v=n2';
import { createSignals } from './signals.js?v=n2';

const KEY = 'ac2:v1:practice', SKEY = 'ac2:v1:settings', NKEY = 'ac2:v1:den';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const params = new URLSearchParams(location.search), OFFLINE = params.has('offline');
const SIM = OFFLINE && params.has('sim') ? (() => { let t0 = Date.now(), b0 = performance.now(); return { ext: {}, price: {}, now: () => t0 + (performance.now() - b0), set(ms) { t0 = ms; b0 = performance.now(); }, session: ms => usSession(ms), lastClose: ms => usLastClose(ms) }; })() : null;
const store = (() => { try { localStorage.setItem('ac2:v1:probe', '1'); localStorage.removeItem('ac2:v1:probe'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();
const cfg = window.LEVER_CONFIG || {};
const HOME = 'https://levergachi.github.io/';

// ── 탭 잠금: 같은 기기의 두 번째 탭은 보기 전용(서로 덮어쓰기 방지)
const TAB = Math.random().toString(36).slice(2), LOCK = 'ac2:v1:lock';
const lockInfo = () => { try { return JSON.parse(store.getItem(LOCK) || 'null'); } catch { return null; } };
const takeover = (() => { try { const v = sessionStorage.getItem('ac2:takeover'); sessionStorage.removeItem('ac2:takeover'); return !!v; } catch { return false; } })();
const lockedByOther = () => { const l = lockInfo(); return !!(l && l.id !== TAB && Date.now() - l.ts < 6000); };
let readonly = !takeover && lockedByOther();
const holdLock = () => store.setItem(LOCK, JSON.stringify({ id: TAB, ts: Date.now() }));
if (!readonly) holdLock();
setInterval(() => { if (readonly) return; if (lockedByOther()) { readonly = true; $('#ro').hidden = false; return; } holdLock(); }, 2000);

// ── 계정
let { acc } = readonly && store.getItem(KEY) ? { acc: upgrade(JSON.parse(store.getItem(KEY))) } : getOrCreate(store, KEY, 'local-' + Math.random().toString(36).slice(2, 10));
if (!acc.nick) acc.nick = '개미' + String(Math.floor(1000 + Math.random() * 9000));
const firstDen = !acc.den, hadOld = firstDen && acc.stats.rounds > 0;
D.ensureDen(acc);
if (firstDen) D.gain(acc, 60, 'welcome');
const readJson = (k, d) => { try { return { ...d, ...JSON.parse(store.getItem(k) || '{}') }; } catch { return d; } };
const settings = readJson(SKEY, { muted: true, blocked: [] });
const ui = readJson(NKEY, { tab: 'den', seenScan: '', seenN: [], sfx: true, bgm: true, speed: 2 });
const saveUi = () => { if (readonly) return; store.setItem(NKEY, JSON.stringify(ui)); store.setItem(SKEY, JSON.stringify({ ...settings, blocked: settings.blocked.slice(-200) })); };
let dirty = false;
const save = () => { if (readonly) return; acc.den.last = Date.now(); store.setItem(KEY, JSON.stringify(acc)); dirty = false; };
setInterval(() => dirty && save(), 2000);
addEventListener('pagehide', () => { save(); cloudSave(true); if (!readonly && lockInfo()?.id === TAB) store.removeItem(LOCK); });

// ── 그림
const S = (d, w = 26) => '<svg aria-hidden="true" width="' + w + '" height="' + w + '" viewBox="0 0 36 36" stroke-linejoin="round" stroke-linecap="round">' + d + '</svg>';
const ART = {
  atk: '<path d="M21 3 6 21h9l-2 13 17-19H19z" fill="#ffbf26" stroke="#743b16" stroke-width="2.4"/>',
  wall: '<path d="M18 3 32 8v10q-1 10-14 16Q5 28 4 18V8z" fill="#6ec3ff" stroke="#1f4a7a" stroke-width="2.4"/><path d="M18 7v22q10-5 10-12v-6z" fill="#3d8fe0"/>',
  earn: '<path d="M4 15q0-9 9-9h10q9 0 9 9v3H4z" fill="#c98d55" stroke="#5a3518" stroke-width="2.4"/><path d="M4 18h28v13H4z" fill="#e0a86a" stroke="#5a3518" stroke-width="2.4"/><circle cx="18" cy="19" r="5" fill="#ffc53e" stroke="#8a5a10" stroke-width="2"/>',
  coin: '<circle cx="18" cy="18" r="14" fill="#ffc53e" stroke="#aa5917" stroke-width="2.4"/><path d="m18 10 5 8-5 8-5-8z" fill="#c77b14"/>',
  usd: '<rect x="3" y="9" width="30" height="19" rx="4" fill="#5fc98d" stroke="#1d6a43" stroke-width="2.4"/><circle cx="18" cy="18.500" r="5.500" fill="#e8fff1" stroke="#1d6a43" stroke-width="2"/>',
  cal: '<rect x="5" y="7" width="26" height="24" rx="5" fill="#fff" stroke="#8a3b2a" stroke-width="2.4"/><path d="M5 14V12q0-5 5-5h16q5 0 5 5v2z" fill="#f0604d" stroke="#8a3b2a" stroke-width="2.4"/><path d="m12 22 4 4 8-8" fill="none" stroke="#1f8a5b" stroke-width="3.400"/>',
  cup: '<path d="M10 5h16v10q0 8-8 8t-8-8z" fill="#ffc53e" stroke="#8a5a10" stroke-width="2.4"/><path d="M10 8H5q0 8 6 8m15-8h5q0 8-6 8M18 23v5m-7 3h14" fill="none" stroke="#8a5a10" stroke-width="2.8"/>',
  tv: '<rect x="4" y="8" width="28" height="20" rx="6" fill="#e5384b" stroke="#7a1420" stroke-width="2.4"/><path d="m15 13 8 5-8 5z" fill="#fff"/>',
  gift: '<circle cx="12" cy="12" r="6" fill="#ffb27a" stroke="#7a3e16" stroke-width="2.4"/><circle cx="25" cy="14" r="5" fill="#9ad8ff" stroke="#1f4a7a" stroke-width="2.4"/><path d="M3 30q0-10 9-10t9 10zm18 0q0-6-2-8 2-2 6-2 8 0 8 10z" fill="#fff" stroke="#5a4632" stroke-width="2.4"/>',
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
  x: '<path d="M9 9l18 18M9 27 27 9" stroke="currentColor" stroke-width="3.400" fill="none"/>',
};
const icon = (k, w) => S(ART[k], w);

// ── 소리
const snd = createSound(() => ui), play = (k, n) => snd.play(k, n);
let toastT; function say(m, ms = 2400) { const a = $('#toast'); a.textContent = m; a.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => a.hidden = true, ms); }
async function copyText(text, ok) { try { await navigator.clipboard.writeText(text); say(ok || '복사했어요'); } catch { say('복사할 수 없어요'); } }

// ── 시트
let focusBefore = null;
function closeSheet() { if ($('#shade').hidden) return; $('#shade').hidden = true; $('#sheet').innerHTML = ''; focusBefore?.focus?.({ preventScroll: true }); }
function modal(title, html) {
  if ($('#shade').hidden) focusBefore = document.activeElement;
  $('#shade').hidden = false;
  $('#sheet').innerHTML = '<h2 id="heading"><span>' + title + '</span><button id="close" aria-label="닫기">' + icon('x', 24) + '</button></h2>' + html;
  $('#close').onclick = closeSheet; $('#sheet').scrollTop = 0; $('#sheet').tabIndex = -1; $('#sheet').focus({ preventScroll: true });
}
$('#shade').onclick = e => { if (e.target === $('#shade')) closeSheet(); };
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';

// ── 서버·시세·모의투자
const net = createNet(OFFLINE ? null : cfg, { onStatus: () => { whoLine(); stock?.render(); }, onPeers: () => whoLine(), onChat: m => chatIn(m), onQuote: (s, row, rt) => quotes.ingest(s, row, rt), onError: () => {} });
let stock = null, quoteDirty = false, cityP = null;
const quotes = createQuotes({ net, finnhubKey: OFFLINE ? '' : cfg.finnhubKey, onChange: () => { quoteDirty = true; } });
setInterval(() => quotes.fixtureTick(), 3000);
const onSaveInvest = () => { dirty = true; save(); cloudSave(true); refresh(); };
const city = createCity({ $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: onSaveInvest, store, copy: copyText, spendGold: () => false, openChat: sym => { selectTab('plaza'); $('#chatin').value = '$' + sym + ' '; $('#chatin').focus(); } });
const loadCity = () => cityP || (cityP = city.load().then(() => { stock.render(); refresh(); }));     // 종가 자료(약 800KB)는 모의투자를 열 때만 받는다
stock = createStock({ $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: onSaveInvest, quotes, net, sim: SIM, city, readonly: () => readonly, onTrade: () => {} });
stock.bind();

// ── 화면(캔버스)
const me = { x: 146, y: 256, dir: 'r', target: null };
const plazaMe = { x: 195 + Math.random() * 80, y: 225 + Math.random() * 60, dir: 'r', target: null };
const toPct = w => ({ x: Math.max(0, Math.min(100, (w.x - 60) / 2.8)), y: Math.max(0, Math.min(100, w.y - 205)) });
const fromPct = p => ({ x: 60 + p.x * 2.8, y: 205 + p.y });
const field = createField($('#game'), { reduced, onTap: w => {
  if (ui.tab !== 'plaza') { if (guest && Math.abs(w.x - guest.x - 14) < 48 && w.y > 120 && w.y < 206) openGuest(); return; }
  if (Math.abs(w.x - FORT.x - 6) < 56 && w.y > FORT.y - 110 && w.y < FORT.y + 12) { channelSheet(); return; }
  for (const p of peerList()) if (Math.hypot(w.x - p.x, w.y - (p.y - 20)) < 26) { peerSheet(p); return; }
  if (w.x > 70 && w.x < 370 && w.y > 200 && w.y < 330) { plazaMe.target = { x: Math.min(335, w.x), y: Math.min(305, Math.max(206, w.y)) }; plazaMe.dir = w.x < plazaMe.x ? 'l' : 'r'; }
} });
$('#face').innerHTML = field.avatar(0); const faces = [0, 1, 2].map(k => field.avatar(k));
$$('#zoom button').forEach(b => b.onclick = () => { const z = +b.dataset.z; if (z) field.zoomBy(z); else homeView(); });
$('#game').addEventListener('keydown', e => { if (['+', '=', '-'].includes(e.key)) field.zoomBy(e.key === '-' ? .8 : 1.25); else if (e.key.startsWith('Arrow')) { e.preventDefault(); field.pan({ ArrowLeft: -18, ArrowRight: 18 }[e.key] || 0, { ArrowUp: -18, ArrowDown: 18 }[e.key] || 0); } });
function homeView() { field.cam.x = 196; field.cam.y = ui.tab === 'plaza' ? 232 : 214; field.cam.z = 1; }
homeView();
const peerHue = uid => [...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
function peerList() { return [...net.st.peers.values()].filter(p => !settings.blocked.includes(p.uid) && Date.now() - p.ts < 120000).slice(0, 14).map(p => ({ ...fromPct(p), nick: p.nick, k: peerHue(p.uid), dir: p.dir, uid: p.uid, title: p.title })); }
function whoLine() { const on = net.st.status === 'online'; $('#whoat').textContent = on ? '지금 광장에 ' + (peerList().length + 1) + '명' : net.st.status === 'connecting' ? '광장 연결 중…' : '연습 광장 · 봇과 함께'; }

// ── 전투: 규칙은 0.1초씩, 화면은 매 프레임
let fight = D.newFight(acc.den, acc.level), weak = '', sayMine = '', sayTill = 0, ups = 0;
const flow = D.newFlow();
const view = { units: { A: { grade: 0 }, B: { grade: 0 }, coil: {} }, baseHp: 100 };
function newWave() { fight = D.newFight(acc.den, acc.level); snd.boss(fight.boss); }
function happen(evs) {
  const seen = ui.tab === 'den';
  for (const e of evs) {
    if (e.type === 'end') { endWave(); continue; }
    if (e.type === 'leak') weak = 'atk'; if (e.type === 'lose') weak = 'wall';
    if (!seen) continue;
    if (e.type === 'hit') { e.label = D.short(e.dmg); if (e.crit) play('crit'); else if (e.by === 'shot') play('shot'); }
    if (e.type === 'spawn' && e.mob === 'boss') { e.label = D.bossOf(fight.wave).name; play('boss'); }
    if (e.type === 'kill') { if (e.mob === 'boss') play('bosskill'); else play('pop', e.combo); }
    if (e.type === 'skill') play(e.key); if (['leak', 'fever', 'win', 'lose'].includes(e.type)) play(e.type);
    field.act(e, e.id ? { id: e.id } : null);
  }
}
let auto10 = 0;
function tick() {
  if (readonly) return;
  happen(D.step(fight, flow));
  if (++auto10 % 5 === 0 && acc.den.auto) { let n = 0; while (n++ < 4) { const k = D.autoPick(acc); if (!D.up(acc, k)) break; bump(k); dirty = true; } }
}
function useSkill(k) { if (readonly) return; const e = D.cast(fight, flow, k, true); if (e) happen(e); else play('tap'); hud(); }
function endWave() {
  const lost = !fight.win, w = fight.wave, best = acc.den.best, r = D.settle(acc, fight);
  if (r.gold && ui.tab === 'den') { field.coin(D.short(r.gold)); play('coin'); }
  if (fight.win && E.addXp(acc, 2, dayKey())) { say('레벨 ' + acc.level + '! 공격력 +2%'); play('level'); }
  if (r.boss) {
    const sd = seedDropForWave({ result: 'win', level: 1, dropBp: 10000 }, acc.invest, dayKey());
    if (sd.mu > 0n) { if (ui.tab === 'den') { field.seed('+$' + fmtMu(sd.mu)); play('seed'); } }
  }
  const got = D.SKILLS.find(x => x.from > best && x.from <= acc.den.best); if (got) { say('새 스킬 · ' + got.name + '!', 3200); play('level'); buildSkills(); }
  const mob = Object.values(D.MOBS).find(x => x.from === acc.den.wave && acc.den.wave === acc.den.best && x.from > 1); if (mob && fight.win && !got) say('새 몬스터 등장 · ' + mob.name);
  if (lost) say((weak === 'atk' ? '망루' : '성벽') + '를 키우면 뚫을 수 있어요'); else if (!acc.den.hold) weak = '';
  if (acc.den.best % 10 === 0 && fight.win) publishDen();
  newWave(); dirty = true; save(); cloudSave();
}
// 스킬 단추 · 속도 · 소리 · 연속 처치
function buildSkills() {
  $('#skills').innerHTML = D.SKILLS.map(s => { const on = acc.den.best >= s.from; return '<button data-sk="' + s.key + '" ' + (on ? '' : 'disabled') + ' aria-label="' + s.name + (on ? '' : ' · ' + s.from + '번째 파도에 열림') + '">' + icon(s.key, 28) + '<i></i>' + (on ? '' : '<b>' + s.from + '</b>') + '</button>'; }).join('');
  $$('#skills button').forEach(b => { b.onpointerdown = e => { e.preventDefault(); useSkill(b.dataset.sk); }; b.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); useSkill(b.dataset.sk); } }; });
}
function hud() {
  if (ui.tab !== 'den') return;
  for (const b of $$('#skills button')) { const s = D.SKILLS.find(x => x.key === b.dataset.sk), c = Math.max(0, flow.cd[s.key] || 0); b.style.setProperty('--cd', (c / s.cd * 100).toFixed(0) + '%'); b.classList.toggle('ready', !b.disabled && c <= 0); }
  $('#feverb').style.width = (flow.fever > 0 ? flow.fever / D.FEVER_SEC : flow.gauge / D.FEVER_NEED) * 100 + '%'; $('#scene').classList.toggle('fever', flow.fever > 0); snd.fever(flow.fever > 0);
  const c = $('#combo'); c.hidden = flow.combo < 5; if (flow.combo >= 5 && c.dataset.n !== String(flow.combo)) { c.dataset.n = flow.combo; c.innerHTML = '<b>' + flow.combo + '</b>연속'; c.style.setProperty('--s', Math.min(1.35, 1 + flow.combo / 200)); }
}
function ctl() { $('#speed').textContent = '×' + ui.speed; $('#speed').setAttribute('aria-label', '진행 속도 ' + ui.speed + '배 · 누르면 바꾸기'); const on = ui.sfx || ui.bgm; $('#sndb').innerHTML = icon(on ? 'son' : 'soff', 26); $('#sndb').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); }
$('#speed').onclick = () => { ui.speed = ui.speed % 3 + 1; saveUi(); ctl(); play('tap'); say(['천천히', '빠르게', '아주 빠르게'][ui.speed - 1]); };
$('#sndb').onclick = () => { const on = !(ui.sfx || ui.bgm); ui.sfx = ui.bgm = on; saveUi(); snd.sync(); ctl(); play('ok'); };

// ── 오늘의 저점신호 손님
let guest = null, guestAt = Date.now() + 9000;
function guestTick() {
  if (readonly) return; const L = signals.list(), n = L && D.nextGuest(acc.den, L, dayKey());
  if (guest && (!n || n.t !== guest.sig.t)) guest = null;
  if (!guest && n && Date.now() > guestAt) { guest = { sig: n, sym: n.t, grade: n.g, x: 395 }; play('guest'); }
  $('#guestb').hidden = !guest; if (guest) $('#guestb').textContent = '손님 ' + guest.sym;
}
function openGuest() { if (!guest) return; const g = guest; play('guest'); signals.guest(g.sig, D.short(D.guestGold(acc.den)), () => { const n = D.claimGuest(acc, g.sym, dayKey()); guest = null; guestAt = Date.now() + 40000; if (n) { play('seed'); if (ui.tab === 'den') field.coin(D.short(n)); say('+' + D.short(n) + ' 골드 · 오늘 손님 ' + acc.den.g.done.length + '/' + D.GUEST_MAX); } save(); guestTick(); refresh(); }); }
$('#guestb').onclick = openGuest;
let prev = performance.now(), presAt = 0, stockAt = 0;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;
  if (!document.hidden && ui.tab !== 'signal') {
    const plaza = ui.tab === 'plaza', M = plaza ? plazaMe : me;
    if (M.target) { const dx = M.target.x - M.x, dy = M.target.y - M.y, d = Math.hypot(dx, dy), st = 95 * dt; if (d <= st) { M.x = M.target.x; M.y = M.target.y; M.target = null; } else { M.x += dx / d * st; M.y += dy / d * st; } }
    if (guest && guest.x > 268) guest.x -= 70 * dt;
    Object.assign(view, { plaza, battle: !plaza, mobs: fight.mobs, wave: fight.wave, fever: flow.fever > 0, frozen: fight.freeze > 0, bossName: fight.boss ? D.bossOf(fight.wave).name : '', guest: plaza ? null : guest, news: newsTitle, baseHp: fight.fort, me: M, moving: !!M.target, target: M.target, nick: acc.nick, peers: plaza ? peerList() : [], bots: plaza && net.st.status !== 'online', say: now < sayTill ? sayMine : '' });
    field.draw(dt, view);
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
  acc10 += dt * ui.speed; let g = 0; while (acc10 >= D.TICK && g++ < 80) { acc10 -= D.TICK; tick(); }
  hud(); if (++hudN % 5 === 0) refresh(); if (hudN % 20 === 0) guestTick();
}, 50);
let hidAt = 0;
document.addEventListener('visibilitychange', () => { prev = logicAt = performance.now(); if (document.hidden) { save(); hidAt = Date.now(); } else if (hidAt) { hidAt = 0; restReward(); } });

// ── 내 굴
$('#rooms').innerHTML = D.KINDS.map(k => '<article class="room" id="r-' + k + '"><span class="ri">' + icon(k, 34) + '</span><div class="rt"><b>' + D.ROOM[k].name + ' <em></em></b><small></small></div><button class="up" data-k="' + k + '"></button></article>').join('');
const eff = (k, L) => k === 'atk' ? '공격 ' + D.short(D.atkOf(L, acc.level)) : k === 'wall' ? '방어 ' + D.wallOf(L).toFixed(1) : '골드 ×' + D.earnOf(L).toFixed(2);
function bump(k) { const el = $('#r-' + k); if (!el || ui.tab !== 'den') return; el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
function grow(k, quiet) {
  if (readonly) { say('다른 탭에서 하는 중이에요'); return false; }
  const c = D.costOf(k, acc.den.up[k]);
  if (!D.up(acc, k)) { if (!quiet) say('골드가 ' + D.short(c - acc.gold) + ' 더 필요해요'); return false; }
  if (weak === k) weak = ''; bump(k); play('up', ups++); dirty = true; refresh(); return true;
}
$$('.up').forEach(b => { let t1, t2; const stop = () => { clearTimeout(t1); clearInterval(t2); };      // 꾹 누르면 연속으로 키우기
  let held = false;
  b.addEventListener('pointerdown', () => { held = false; stop(); t1 = setTimeout(() => { held = true; t2 = setInterval(() => { if (!grow(b.dataset.k, true)) stop(); }, 110); }, 420); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, stop);
  b.onclick = () => { if (held) { held = false; return; } grow(b.dataset.k); }; b.oncontextmenu = e => e.preventDefault(); });
$('#auto').onclick = () => { if (readonly) return; acc.den.auto = !acc.den.auto; dirty = true; save(); refresh(); say(acc.den.auto ? '골드가 모이면 알아서 키울게요' : '이제 직접 키워요'); };

function refresh() {
  const d = acc.den, on = acc.level < E.MAX_LEVEL;
  $('#nickv').textContent = acc.nick; $('#lvv').textContent = 'Lv.' + acc.level + ' ' + levelTitle(acc.level); $('#xpb').style.width = (on ? acc.xp / E.xpNeed(acc.level) * 100 : 100) + '%';
  $('#gold').innerHTML = icon('coin', 22) + '<b>' + D.short(acc.gold) + '</b>';
  $('#seed').innerHTML = icon('usd', 22) + '<b>$' + Math.floor(Number(BigInt(S3.mark3x(acc.invest.book, quotes.live, USD_F).equity) / 10000n) / 100).toLocaleString('en-US') + '</b>';
  if (ui.tab !== 'den') return;
  const boss = D.isBoss(d.wave);
  $('#wtx').textContent = d.wave + '번째 파도' + (boss ? ' · 보스' : ''); $('#wsub').textContent = '최고 ' + d.best;
  for (const k of D.KINDS) {
    const L = d.up[k], el = $('#r-' + k), c = D.costOf(k, L), can = acc.gold >= c;
    el.querySelector('em').textContent = 'Lv.' + L; el.querySelector('small').textContent = eff(k, L) + ' → ' + eff(k, L + 1).replace(/^\S+ /, '');
    const b = el.querySelector('.up'), h = '<span>키우기</span><b>' + icon('coin', 15) + D.short(c) + '</b>'; if (b.dataset.h !== h) { b.dataset.h = h; b.innerHTML = h; }
    b.classList.toggle('can', can); b.setAttribute('aria-label', D.ROOM[k].name + ' 키우기 ' + D.short(c) + '골드'); el.classList.toggle('need', weak === k);
  }
  $('#auto').setAttribute('aria-checked', String(d.auto));
  const left = 5 - (d.wave - 1) % 5 - 1;
  $('#hint').textContent = weak ? (weak === 'atk' ? '몬스터가 새어 나가요. 망루를 키워 보세요' : '요새가 무너졌어요. 성벽을 키워 보세요') : left ? '보스까지 ' + left + '파도 · 잡으면 시드 $1' : '보스예요! 잡으면 시드 $1';
}

// ── 보상
function restReward() {
  const o = D.offline(acc.den, Date.now()); if (!o || !o.gold || readonly) return;
  D.gain(acc, o.gold, 'rest'); acc.den.last = Date.now(); save(); refresh();
  const h = Math.floor(o.sec / 3600), m = Math.floor(o.sec % 3600 / 60);
  modal('쉬는 동안 개미가 일했어요', '<div class="big">' + icon('coin', 40) + '<b>+' + D.short(o.gold) + '</b></div><p class="mid">' + (h ? h + '시간 ' : '') + m + '분 동안 번 골드예요.' + (o.used < o.sec ? ' 한 번에 최대 8시간까지 쌓여요.' : '') + '</p><button class="go wide" id="okb">좋아요</button>');
  $('#okb').onclick = () => { closeSheet(); play('coin'); };
}
function attendSheet() {
  const a = acc.den.att, done = a.d === dayKey(), nextN = done ? a.n : a.n % 7 + 1;
  modal('출석 보상', '<div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<div class="' + (n < nextN || (done && n === nextN) ? 'got' : n === nextN ? 'now' : '') + '"><small>' + n + '일째</small>' + icon('coin', n === 7 ? 30 : 22) + '<b>' + D.short(D.attendGold(acc.den, n)) + '</b></div>').join('') + '</div><p class="mid">하루 빠져도 처음으로 돌아가지 않고 이어져요.</p><button class="go wide" id="attb" ' + (done ? 'disabled' : '') + '>' + (done ? '오늘은 받았어요' : '오늘 보상 받기') + '</button>');
  $('#attb').onclick = () => { if (readonly) return; const r = D.attend(acc, dayKey()); if (!r) return; save(); play('jack'); refresh(); badge(); attendSheet(); say('출석 ' + r.day + '일째 · +' + D.short(r.gold) + ' 골드'); };
}

// ── 순위
let denPub = 0;
function publishDen(force) { if (readonly || net.st.status !== 'online' || (!force && Date.now() - denPub < 60000)) return; denPub = Date.now(); net.putDen({ nick: acc.nick, pts: acc.den.best, title: levelTitle(acc.level) }).catch(() => {}); }
async function rankSheet() {
  modal('이번 주 순위', '<p class="mid">가장 멀리 막은 파도 순서예요. 매주 월요일에 새로 시작해요.</p><div id="rk"><p class="mid">불러오는 중…</p></div>');
  if (net.st.status !== 'online') { $('#rk').innerHTML = '<p class="mid">서버에 연결되면 순위가 보여요.</p>'; return; }
  try { publishDen(true); await new Promise(r => setTimeout(r, 400)); const l = await net.readDen(); if (!$('#rk')) return;
    const mine = l.findIndex(r => r.me), row = (r, i) => '<div class="rank' + (r.me ? ' me' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(r.nick) + ' <small>' + esc(r.title) + '</small></span><b>' + r.pts.toLocaleString('ko-KR') + '파도</b></div>';
    $('#rk').innerHTML = (l.slice(0, 30).map(row).join('') || '<p class="mid">첫 번째 주인공이 되어 보세요.</p>') + (mine >= 30 ? row(l[mine], mine) : '') + '<p class="tiny">각자 기기에서 계산한 기록이라 참고용이에요.</p>';
  } catch { if ($('#rk')) $('#rk').innerHTML = '<p class="mid">순위를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; }
}

// ── 채널·초대·설정
const LINKS = (cfg.links || []).filter(l => /youtube|instagram|blog\.naver|open\.kakao|t\.me/.test(l.url));
const SHORT = l => /youtube/.test(l.url) ? '유튜브' : /instagram/.test(l.url) ? '인스타' : /naver/.test(l.url) ? '블로그' : /kakao/.test(l.url) ? '오카방' : '신호봇';
$('#links').innerHTML = LINKS.map((l, i) => '<a href="' + esc(l.url) + '" target="_blank" rel="noopener" class="lk k' + i + '">' + SHORT(l) + '</a>').join('');
function channelSheet() {
  modal('레버가치 새 소식', '<p class="mid">영상과 분석 글, 신호 알림을 여기서 바로 볼 수 있어요.</p>' + (news.length ? '<h3>방금 올라온 것</h3>' + news.slice(0, 5).map(x => '<a class="chan nw" href="' + esc(x.u) + '" target="_blank" rel="noopener"><b>' + esc(x.t) + '</b><small>' + x.k + (x.ts ? ' · ' + new Date(x.ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '') + '</small></a>').join('') + '<h3>채널</h3>' : '') + LINKS.map(l => '<a class="chan" href="' + esc(l.url) + '" target="_blank" rel="noopener"><b>' + esc(l.name) + '</b><small>' + esc(l.desc) + '</small></a>').join(''));
}
async function invite() {
  const url = HOME + 'min/ant2/', text = '나 개미굴 ' + acc.den.best + '번째 파도까지 막았어. 같이 키우자!';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '개미시티', text, url }); } catch { /* 취소 */ } } else copyText(text + ' ' + url, '초대 문구를 복사했어요');
}
function meSheet() {
  const d = acc.den;
  modal(esc(acc.nick), '<div class="box">' + pair('레벨', acc.level + ' · ' + levelTitle(acc.level)) + pair('다음 레벨까지', acc.level < E.MAX_LEVEL ? (E.xpNeed(acc.level) - acc.xp) + ' 경험치' : '최고 레벨') + pair('최고 파도', d.best) + pair('막아낸 횟수', d.wins.toLocaleString('ko-KR')) + pair('쉬는 동안 시간당', '+' + D.short(D.offline({ ...d, last: 1 }, 3600001).gold) + ' 골드') + '</div><div class="row"><button class="sub" id="toset">이름·저장 설정</button><button class="go" id="torank">순위 보기</button></div>');
  $('#toset').onclick = settingSheet; $('#torank').onclick = rankSheet;
}
function settingSheet() {
  const on = net.st.status === 'online';
  modal('설정', '<h3>이름</h3><div class="row"><input id="nick" maxlength="12" value="' + esc(acc.nick) + '" aria-label="이름 1~12자"><button id="nickok" class="sub">바꾸기</button></div>'
    + '<h3>소리</h3><div class="row"><button id="sfxb" class="sub"></button><button id="bgmb" class="sub"></button></div>'
    + '<h3>다른 기기에서 이어하기</h3>' + (on ? '<p>이 코드를 적어 두면 다른 기기에서 불러올 수 있어요. 남에게 알려 주지 마세요.</p><div class="code" id="mycode">' + esc(acc.cloud.code || '만드는 중…') + '</div><div class="row"><input id="rcode" placeholder="XXXX-XXXX-XXXX" maxlength="14" aria-label="복구 코드"><button id="restore" class="sub">불러오기</button></div><p class="tiny" id="rfb"></p>' : '<p>서버에 연결되면 이어하기 코드가 생겨요. 지금은 이 기기에만 저장돼요.</p>')
    + '<h3>그 밖에</h3><a class="sub wide link" href="../room3d.html">3D 개미시티로 가기</a><button id="reset" class="sub wide">기록 처음부터</button>');
  $('#nickok').onclick = () => { const v = $('#nick').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) { say('1~12자로 정해 주세요'); return; } acc.nick = v; save(); refresh(); say('이름을 바꿨어요'); };
  const lab = () => { $('#sfxb').textContent = '효과음 ' + (ui.sfx ? '켜짐' : '꺼짐'); $('#bgmb').textContent = '음악 ' + (ui.bgm ? '켜짐' : '꺼짐'); for (const [b, k] of [['#sfxb', 'sfx'], ['#bgmb', 'bgm']]) $(b).setAttribute('aria-pressed', String(ui[k])); }; lab();
  $('#sfxb').onclick = () => { ui.sfx = !ui.sfx; saveUi(); lab(); ctl(); play('ok'); }; $('#bgmb').onclick = () => { ui.bgm = !ui.bgm; saveUi(); lab(); ctl(); snd.sync(); };
  if ($('#restore')) { let armed = null; $('#restore').onclick = async () => {
    const code = $('#rcode').value.trim().toUpperCase(), fb = $('#rfb'); if (!/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) { fb.textContent = '코드는 XXXX-XXXX-XXXX 모양이에요.'; return; }
    if (armed?.code === code) { const a = armed.a; a.cloud = { code, rev: a.cloud?.rev || 0, at: Date.now() }; acc = upgrade(a); D.ensureDen(acc); newWave(); save(); closeSheet(); refresh(); say('기록을 불러왔어요'); return; }
    try { const v = await net.loadAccount(code), a = v && JSON.parse(v.inv || 'null'); if (!a || a.schema !== SCHEMA_VERSION) { fb.textContent = '그 코드의 기록이 없어요.'; return; } armed = { code, a }; fb.textContent = 'Lv.' + a.level + ' 기록을 찾았어요. 한 번 더 누르면 이 기기 기록을 덮어써요.'; } catch { fb.textContent = '불러오지 못했어요. 잠시 뒤 다시 해 보세요.'; }
  }; }
  let arm = false; $('#reset').onclick = () => { if (readonly) return; if (!arm) { arm = true; $('#reset').textContent = '한 번 더 누르면 모두 지워져요'; return; } const keep = { nick: acc.nick, code: acc.cloud.code, uid: acc.uid }; store.removeItem(KEY); ({ acc } = getOrCreate(store, KEY, keep.uid)); acc.nick = keep.nick; acc.cloud.code = keep.code; acc.cloud.reset = true; D.ensureDen(acc); D.gain(acc, 60, 'welcome'); newWave(); save(); closeSheet(); refresh(); cloudSave(true); say('처음부터 다시 시작해요'); };
}
$('#menu').innerHTML = [['cal', '출석'], ['cup', '순위'], ['tv', '새 소식'], ['gift', '친구 초대'], ['gear', '설정']].map(([i, n]) => '<button data-m="' + i + '">' + icon(i, 26) + '<span>' + n + '</span></button>').join('');
const MENU = { cal: attendSheet, cup: rankSheet, tv: channelSheet, gift: invite, gear: settingSheet };
$$('#menu button').forEach(b => b.onclick = () => MENU[b.dataset.m]());
$('#me').onclick = meSheet; $('#gold').onclick = meSheet; $('#seed').onclick = () => { selectTab('signal'); sigView('invest'); };
function badge() { $('[data-m=cal]').classList.toggle('dot', acc.den.att.d !== dayKey()); $('#t-signal').classList.toggle('dot', signals.fresh()); }

// ── 저장(서버)
let lastCloud = 0, cloudBusy = false;
async function cloudSave(force = false) {
  if (readonly || net.st.status !== 'online' || cloudBusy || (!force && Date.now() - lastCloud < 60000)) return;
  if (!acc.cloud.code) acc.cloud.code = newCode();
  const body = JSON.stringify({ ...acc, cloud: { code: '', rev: acc.cloud.rev + 1, at: Date.now() } }); if (body.length > 6000) return;
  cloudBusy = true;
  try { const row = { nick: acc.nick, pts: acc.stats.rounds + acc.den.wins, inv: body, ts: Date.now(), v: 'ac2v1' }; if (acc.cloud.reset) row.rs = true; await net.saveAccount(acc.cloud.code, row); acc.cloud.rev++; acc.cloud.at = Date.now(); delete acc.cloud.reset; lastCloud = Date.now(); save(); } catch { /* 다음에 다시 */ } finally { cloudBusy = false; }
}

// ── 광장 채팅
const seen = new Set(), pend = new Map(); let lastSend = 0, times = [], unread = 0, composing = false;
function bubble({ nick, text, mine, bot, uid, id, hue }) {
  const el = document.createElement('div'); el.className = 'msg' + (mine ? ' mine' : '');
  el.innerHTML = '<button class="sender" aria-label="' + esc(nick) + ' 정보">' + faces[mine ? 0 : hue] + '</button><div><b></b><small></small><div class="body"></div></div>';
  el.querySelector('b').textContent = nick; el.querySelector('small').textContent = bot ? '봇' : ''; el.querySelector('.body').textContent = text;
  el.querySelector('button').onclick = () => mine ? meSheet() : bot ? say('연습용 봇이에요') : msgSheet({ nick, text, uid, id });
  const f = $('#feed'), stick = f.scrollHeight - f.scrollTop - f.clientHeight < 40; f.appendChild(el); while (f.children.length > 80) f.children[1].remove();
  if (stick || mine) f.scrollTop = f.scrollHeight; else { unread++; $('#newmsg').hidden = false; $('#newmsg').textContent = '새 글 ' + unread; } return el;
}
function chatIn(m) {
  if (seen.has(m.id) || settings.blocked.includes(m.uid)) return; seen.add(m.id);
  if (m.mine && pend.has(m.text)) { pend.get(m.text).querySelector('small').textContent = ''; pend.delete(m.text); return; }
  bubble({ ...m, hue: m.uid ? peerHue(m.uid) : 1 });
}
function msgSheet(m) {
  modal(esc(m.nick), '<p>"' + esc(m.text) + '"</p><div class="row"><button id="blk" class="sub">차단</button><button id="rpt" class="sub">신고</button></div><p class="tiny">차단하면 이 기기에서 그 사람의 글과 캐릭터가 숨겨져요. 신고는 운영자에게 전달돼요.</p>');
  $('#blk').onclick = () => { if (m.uid) settings.blocked.push(m.uid); saveUi(); closeSheet(); say('차단했어요'); };
  $('#rpt').onclick = async () => { try { await net.report(m, '광장 신고', acc.nick); say('신고를 전달했어요'); } catch { say('신고를 보내지 못했어요'); } closeSheet(); };
}
function peerSheet(p) { modal(esc(p.nick), '<p>' + esc(p.title || '') + '</p><div class="row"><button id="pblk" class="sub">차단</button><button id="ptalk" class="go">인사하기</button></div>'); $('#ptalk').onclick = () => { closeSheet(); $('#chatin').focus(); }; $('#pblk').onclick = () => { settings.blocked.push(p.uid); saveUi(); closeSheet(); say('차단했어요'); }; }
$('#feed').onscroll = () => { const f = $('#feed'); if (f.scrollHeight - f.scrollTop - f.clientHeight < 40) { unread = 0; $('#newmsg').hidden = true; } };
$('#newmsg').onclick = () => { $('#feed').scrollTop = $('#feed').scrollHeight; };
$('#chatin').addEventListener('compositionstart', () => composing = true); $('#chatin').addEventListener('compositionend', () => composing = false);
$('#compose').onsubmit = async e => {
  e.preventDefault(); if (composing) return; const i = $('#chatin'), text = i.value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120); if (!text) return;
  const n = Date.now(); times = times.filter(t => n - t < 10000); if (n - lastSend < 1200 || times.length >= 5) { say('조금만 천천히 보내 주세요'); return; }
  lastSend = n; times.push(n); i.value = ''; sayMine = text; sayTill = performance.now() + 5000;
  const el = bubble({ nick: acc.nick, text, mine: true });
  if (net.st.status !== 'online') { setTimeout(() => bubble({ nick: '꿀벌주주', text: ['반가워요!', '오늘도 굴 키우는 중이에요', '보스 잡으셨어요?'][n % 3], bot: true, hue: 1 }), 900); return; }
  el.querySelector('small').textContent = '보내는 중'; pend.set(text, el);
  try { await net.sendChat(acc.nick, text); } catch { el.querySelector('small').textContent = '못 보냈어요'; pend.delete(text); }
};

// ── 새 글·영상 간판(주소는 레버가치 채널 것만 통과)
let news = [], newsTitle = '';
const mine = u => /^https:\/\/(blog\.naver\.com\/leverage_expert|www\.youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)/.test(u);
function setNews(v) {
  const pick = (a, k) => (Array.isArray(a) ? a : Object.values(a || {})).filter(x => x && typeof x.t === 'string' && mine(String(x.u || ''))).slice(0, 4).map(x => ({ k, t: x.t.slice(0, 80), u: x.u, ts: +x.ts || 0 }));
  news = [...pick(v?.yt, '영상'), ...pick(v?.blog, '글')].sort((a, b) => b.ts - a.ts); newsTitle = news[0]?.t || ''; const b = $('#newsb'); b.hidden = !news.length; if (news.length) { b.href = news[0].u; b.innerHTML = '<i>새 ' + news[0].k + '</i><span>' + esc(news[0].t) + '</span>'; }
}

// ── 신호
const signals = createSignals({ $, $$, esc, modal, closeSheet, say, ui, saveUi, badge: () => badge(), home: HOME, url: params.get('sigurl') || '/data.json', watch: WATCH, invest: sym => { sigView('invest'); stock.detailBySym(sym); }, chat: sym => { selectTab('plaza'); $('#chatin').value = '$' + sym + ' '; $('#chatin').focus(); } });
function sigView(v) { $$('#sigseg button').forEach(b => b.classList.toggle('on', b.dataset.s === v)); $('#siglist').hidden = v !== 'list'; $('#stock').hidden = v !== 'invest'; if (v === 'invest') { stock.render(); loadCity(); } $('#signal').scrollTop = 0; }
$$('#sigseg button').forEach(b => b.onclick = () => sigView(b.dataset.s));

// ── 화면 전환
const TABS = [['den', '내 굴'], ['plaza', '광장'], ['signal', '신호']];
TABS.forEach(([k, n]) => { $('#t-' + k).innerHTML = icon(k, 26) + '<span>' + n + '</span>'; $('#t-' + k).onclick = () => selectTab(k); });
$('nav').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; const i = (TABS.findIndex(t => t[0] === ui.tab) + d + 3) % 3; selectTab(TABS[i][0]); $('#t-' + TABS[i][0]).focus(); });
function selectTab(k) {
  closeSheet(); ui.tab = k; saveUi(); $('#app').dataset.tab = k;
  for (const [x] of TABS) { $('#' + x).hidden = x !== k; $('#t-' + x).setAttribute('aria-selected', String(x === k)); $('#t-' + x).tabIndex = x === k ? 0 : -1; }
  for (const x of ['#wave', '#skills', '#feverw', '#ctl']) $(x).hidden = k !== 'den'; $('#combo').hidden = true; $('#scene').classList.remove('fever'); snd.mood(k === 'den' ? 'den' : 'calm'); hud(); $('#whoat').hidden = k !== 'plaza'; field.clear(); homeView(); refresh();
  if (k === 'plaza') { $('#feed').scrollTop = $('#feed').scrollHeight; whoLine(); }
  if (k === 'signal') signals.open();
}
$('#ro').onclick = () => { try { sessionStorage.setItem('ac2:takeover', '1'); } catch {} location.reload(); };

// ── 시작
buildSkills(); ctl();
selectTab(['den', 'plaza', 'signal'].includes(params.get('tab')) ? params.get('tab') : 'den');
if (readonly) $('#ro').hidden = false;
if (firstDen && !readonly) {
  save();
  modal(hadOld ? '개미시티가 간단해졌어요' : '개미굴에 온 걸 환영해요', '<div class="hello"><div>' + icon('den', 34) + '<p><b>내 굴</b>켜 두면 개미가 곰을 막고 골드를 모아요. 골드로 방을 키우세요.</p></div><div>' + icon('plaza', 34) + '<p><b>광장</b>다른 개미들과 이야기하고 새 소식을 봐요.</p></div><div>' + icon('signal', 34) + '<p><b>신호</b>오늘의 저점신호를 보고 모의로 사 볼 수 있어요.</p></div></div>' + (hadOld ? '<p class="mid">모아 둔 골드와 달러 시드는 그대로예요. 키운 동료만큼 방 단계를 올려 뒀어요.</p>' : '') + '<button class="go wide" id="okb">시작하기</button>');
  $('#okb').onclick = closeSheet;
} else restReward();
badge(); refresh(); requestAnimationFrame(loop); signals.load();
if (Object.keys(acc.invest.book.pos || {}).length) loadCity();       // 보유 종목이 있으면 하루 한 번 정산이 필요
(async () => {
  whoLine();
  if (await net.connect()) {
    net.joinRoom(() => ({ nick: acc.nick, ...toPct(plazaMe), dir: plazaMe.dir, mv: !!plazaMe.target, title: levelTitle(acc.level) }));
    net.watchQuotes(WATCH.map(w => w.sym)); setInterval(() => { if (!$('#stock').hidden) quotes.refreshTick(WATCH.map(w => w.sym)); }, 5000);
    $('#chatsys').textContent = '모두에게 보이는 광장이에요. 이름을 누르면 차단하거나 신고할 수 있어요.'; cloudSave(true); publishDen(); const pull = () => net.readNews().then(setNews).catch(() => {}); pull(); setInterval(pull, 900000);
  } else {
    $('#chatsys').textContent = '서버에 연결되지 않아 봇과 이야기하는 연습 광장이에요.';
    bubble({ nick: '꿀벌주주', text: '굴 어디까지 키우셨어요?', bot: true, hue: 1 }); bubble({ nick: '민트콩', text: '오늘은 창고부터 키우는 중!', bot: true, hue: 2 }); unread = 0; $('#newmsg').hidden = true;
    if (!OFFLINE) stock.setMode('practice');
  }
  whoLine(); stock.render(); refresh();
})();
window.__ac2 = { snap: () => JSON.parse(JSON.stringify({ acc, fight, flow, tab: ui.tab, net: net.st.status, weak, guest: guest && guest.sym })), cam: () => ({ ...field.cam }), sec: n => { for (let i = 0; i < Math.min(n, 5000) * 10; i++) tick(); hud(); refresh(); }, snd: () => snd.state(), give: OFFLINE ? n => { D.gain(acc, n, 'test'); refresh(); } : undefined, set: OFFLINE ? (w, up) => { acc.den.wave = w; acc.den.best = Math.max(w, acc.den.best); if (up) acc.den.up = up; buildSkills(); newWave(); refresh(); } : undefined, callGuest: OFFLINE ? () => { guestAt = 0; guestTick(); if (guest) guest.x = 268; } : undefined, news: OFFLINE ? setNews : undefined, rest: OFFLINE ? h => { closeSheet(); acc.den.last = Date.now() - h * 3600000; restReward(); } : undefined, sim: SIM, book: () => JSON.parse(JSON.stringify(acc.invest.book)), orders: () => stock.processReserves(), signals: () => signals.state() };
