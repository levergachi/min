// 개미시티 2D — Phase 2. 판정은 shared/의 순수 함수만 사용한다.
import { resolveSpin, drawSpin, MODES, GRADES, GRADE_NAMES, lineOdds, PITY_AT } from '../shared/slot.js?v=p2-5';
import { newRound, stepSecond, nextWave, outcomeLabel, leakNote, BRANCH, ROUND_SEC, GROUP_SEC } from '../shared/combat.js?v=p2-5';
import * as E from '../shared/economy.js?v=p2-5';
import { getOrCreate, upgrade, SCHEMA_VERSION } from '../shared/account.js?v=p2-5';
import { investBuff, seedDropForWave } from '../shared/invest.js?v=p2-5';
import { newWeather, weatherTick, weatherRound, usSession, usLastClose, WEATHER } from '../shared/market.js?v=p2-5';
import { fmtMu, mark, USD_F } from '../shared/portfolio.js?v=p2-5';
import { unitLabel, BRANCH_THEME, levelTitle, CODEX_PAGES, WATCH, TAPE } from '../shared/themes.js?v=p2-5';
import { createField, ME, FORT } from './field.js?v=p2-5';
import { createNet, newCode, ROOM } from './net.js?v=p2-5';
import { createQuotes } from './quotes.js?v=p2-5';
import { createStock } from './stock.js?v=p2-5';

const KEY = 'ac2:v1:practice', SKEY = 'ac2:v1:settings';     // 구 3D 키(lv_*, lv3d_*)와 겹치지 않는 2D 전용 키
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (v, n = 0) => Number(v).toLocaleString('ko-KR', { maximumFractionDigits: n });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const params = new URLSearchParams(location.search), OFFLINE = params.has('offline') || params.has('fixture');
// 테스트 전용 시뮬레이션(오프라인일 때만): 가상 시계로 장외→개장 흐름을 실전 시드 지갑에서 재현. 실제 서버·시세와 섞이지 않음
const SIM = OFFLINE && params.has('sim') ? (() => { let t0 = Date.now(), b0 = performance.now(); return { ext: {}, price: {}, now: () => t0 + (performance.now() - b0), set(ms) { t0 = ms; b0 = performance.now(); }, session: ms => usSession(ms), lastClose: ms => usLastClose(ms) }; })() : null;
const store = (() => { try { localStorage.setItem('ac2:v1:probe', '1'); localStorage.removeItem('ac2:v1:probe'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();

// ── 탭 잠금(설계서 26절: 같은 계정의 다른 탭은 보기 전용). 계정 로드 전에 판정해 두 탭이 서로 덮어쓰지 않게 한다
const TAB = Math.random().toString(36).slice(2), LOCK = 'ac2:v1:lock';
const lockInfo = () => { try { return JSON.parse(store.getItem(LOCK) || 'null'); } catch { return null; } };
const takeover = (() => { try { const v = sessionStorage.getItem('ac2:takeover'); sessionStorage.removeItem('ac2:takeover'); return !!v; } catch { return false; } })();
let readonly = !takeover && (() => { const l = lockInfo(); return !!(l && l.id !== TAB && Date.now() - l.ts < 6000); })();
const holdLock = () => store.setItem(LOCK, JSON.stringify({ id: TAB, ts: Date.now() }));
if (!readonly) holdLock();
setInterval(() => { if (readonly) return; const l = lockInfo(); if (l && l.id !== TAB && Date.now() - l.ts < 6000) { goReadonly(); return; } holdLock(); }, 2000);
addEventListener('pagehide', () => { if (!readonly && lockInfo()?.id === TAB) store.removeItem(LOCK); });
function goReadonly() { readonly = true; const b = document.querySelector('#ro'); if (b) b.hidden = false; whoLine?.(); }

// ── 계정·설정
let { acc } = readonly && store.getItem(KEY) ? { acc: upgrade(JSON.parse(store.getItem(KEY))) } : getOrCreate(store, KEY, 'local-' + Math.random().toString(36).slice(2, 10));
if (!acc.nick) acc.nick = '개미' + String(Math.floor(1000 + Math.random() * 9000));
let settings = (() => { try { return { muted: true, tab: 'slot', blocked: [], ...JSON.parse(store.getItem(SKEY) || '{}') }; } catch { return { muted: true, tab: 'slot', blocked: [] }; } })();
const saveSettings = () => !readonly && store.setItem(SKEY, JSON.stringify({ muted: settings.muted, tab: settings.tab, blocked: settings.blocked.slice(-200) }));
let dirty = false; const save = () => { if (readonly) return; store.setItem(KEY, JSON.stringify(acc)); dirty = false; };
setInterval(() => dirty && save(), 2000); addEventListener('pagehide', () => { save(); cloudSave(true); }); document.addEventListener('visibilitychange', () => document.hidden && save());

// ── 아이콘·이름
const ART = {
  A: '<path d="M21 3 6 21h9l-2 14 17-20H19z" fill="#ffbf26" stroke="#743b16" stroke-width="2.5"/><path d="M18 9 10 19h6" stroke="#fff598" stroke-width="3" fill="none"/>',
  B: '<path d="M18 3 32 8v10Q31 28 18 34 5 28 4 18V8z" fill="#6ec3ff" stroke="#1f4a7a" stroke-width="2.5"/><path d="M18 7v22q10-6 10-13v-5z" fill="#3d8fe0"/><path d="m18 9 2 6 6 1-5 4 1 5-4-3-5 3 1-6-4-3 6-1z" fill="#fff"/>',
  C: '<g stroke="#6b2a3a" stroke-width="2.3"><path d="M12 6q6-8 12 0v24q-6 8-12 0z" fill="#8a7fa6"/><g fill="#ff6b7b"><rect x="6" y="6" width="24" height="8" rx="4"/><rect x="6" y="14" width="24" height="8" rx="4"/><rect x="6" y="22" width="24" height="8" rx="4"/></g></g><path d="M11 10h4m-4 8h4m-4 8h4" stroke="#fff6c7" stroke-width="3"/>',
  coin: '<circle cx="18" cy="18" r="15" fill="#ffc53e" stroke="#aa5917" stroke-width="2"/><circle cx="18" cy="18" r="11" stroke="#ffe895" fill="none" stroke-width="2"/><path d="m18 9 6 9-6 9-6-9z" fill="#c77b14"/>',
  lever: '<path d="M17 29 22 11" stroke="#472e29" stroke-width="7"/><path d="M17 29 22 11" stroke="#ecf2f5" stroke-width="3"/><path d="M6 30q10-15 20 0v3H6z" fill="#8a5634" stroke="#482c25" stroke-width="2.5"/><circle cx="23" cy="10" r="8" fill="#f85441" stroke="#59261f" stroke-width="2.5"/>',
};
const PATHS = { chat: 'M6 6h23q3 0 3 3v14q0 3-3 3H16l-8 6v-6H6q-3 0-3-3V9q0-3 3-3ZM11 14h13m-13 5h8', slot: 'M6 6h24v24H6zM6 14h24M6 22h24M14 6v24M22 6v24', chart: 'M5 5v25h26M10 22l7-8 5 4 9-12M24 6h7v7', aim: 'M18 3v7m0 16v7M3 18h7m16 0h7M18 6a12 12 0 1 0 .01 0M18 16a2 2 0 1 0 .01 0', off: 'M4 14h6l8-8v24l-8-8H4zM24 13l9 10m0-10-9 10', on: 'M4 14h6l8-8v24l-8-8H4zM23 12q6 6 0 12m5-17q11 11 0 22', move: 'M18 3v30M3 18h30M12 9l6-6 6 6M12 27l6 6 6-6M9 12l-6 6 6 6M27 12l6 6-6 6', send: 'm3 5 30 13L3 31l4-13zM7 18h14', x: 'M9 9l18 18M9 27 27 9', fort: 'M5 31h26V16l-6-4v-6h-4v3l-3-2-3 2V6h-4v6l-6 4zM14 31v-8h8v8' };
const icon = (k, w = 23) => '<svg aria-hidden="true" width="' + w + '" height="' + w + '" viewBox="0 0 36 36" stroke-linejoin="round" stroke-linecap="round">' + (ART[k] || '<path stroke="currentColor" stroke-width="3" fill="none" d="' + PATHS[k] + '"/>') + '</svg>';
$$('[data-ico]').forEach(el => el.innerHTML = icon(el.dataset.ico));
const NAME = { A: '단타개미', B: '존버개미', C: '레버 코일' };
const ROLE = { A: '망루 · 번개 공격(4·8번째 틱)', B: '지상 성벽 · 누수 피해 감소', C: '전광판 장비 · 피해 +2%/레벨' };
const gname = g => GRADE_NAMES[g] + '(' + GRADES[g] + ')';
const itemName = (sym, g) => unitLabel(sym, g);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ── 소리 (기본 꺼짐, 첫 제스처에서 열기)
let ac = null;
function unlock() { if (ac?.state === 'running') return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, ac.sampleRate); b.connect(ac.destination); b.start(); } catch { ac = null; } }
document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('touchend', unlock, { passive: true });
const TONES = { lever: [190, 130], stop: [470], coin: [770, 1050], bolt: [165, 73, 60], crit: [550, 960], jack: [392, 494, 587, 784, 988], ok: [440, 660], leak: [220, 160], seed: [660, 880, 1320] };
let voices = 0;
function play(k, m = 1) {
  if (settings.muted || !ac || ac.state !== 'running' || voices > 8) return;
  TONES[k].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + i * .06, l = k === 'jack' ? .38 : k === 'bolt' ? .21 : .113; o.type = k === 'bolt' ? 'sawtooth' : k === 'lever' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m, s); o.frequency.exponentialRampToValueAtTime(f * m * (k === 'bolt' ? .15 : .97), s + l); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(k === 'bolt' ? .024 : .06, s + .009); g.gain.exponentialRampToValueAtTime(.0001, s + l); o.connect(g); g.connect(ac.destination); voices++; o.onended = () => voices--; o.start(s); o.stop(s + l + .005); });
}
function speaker() { $('#audio').innerHTML = icon(settings.muted ? 'off' : 'on'); $('#audio').setAttribute('aria-label', settings.muted ? '소리 켜기' : '음소거'); }
$('#audio').onclick = () => { unlock(); if (!ac) { say('이 브라우저는 소리를 지원하지 않아요'); return; } settings.muted = !settings.muted; saveSettings(); speaker(); play('ok'); say(settings.muted ? '음소거' : '효과음 켜짐'); };
speaker();
let toastTimer; function say(m, ms = 2400) { const a = $('#toast'); a.textContent = m; a.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => a.hidden = true, ms); }

// ── 서버·시세
const cfg = window.LEVER_CONFIG || {};
const net = createNet(OFFLINE ? null : cfg, {
  onStatus: () => { whoLine(); stock?.render(); },
  onPeers: () => whoLine(),
  onChat: m => chatIn(m),
  onQuote: (s, row, rt) => quotes.ingest(s, row, rt),
  onError: () => {},
});
let quoteDirty = false, stock = null;
const quotes = createQuotes({ net, finnhubKey: OFFLINE ? '' : cfg.finnhubKey, onChange: () => { quoteDirty = true; } });
setInterval(() => quotes.fixtureTick(), 3000);
const LIVE_SYMS = [...new Set(WATCH.map(w => w.sym).concat(['SOX', 'KS000660', 'KS005930']))];

// ── 전장
const me = { x: 120 + Math.random() * 130, y: 228 + Math.random() * 60, dir: 'r', target: null };   // 광장에서 겹치지 않게 흩어 서기
const toPct = w => ({ x: Math.max(0, Math.min(100, (w.x - 60) / 2.8)), y: Math.max(0, Math.min(100, w.y - 205)) });
const fromPct = p => ({ x: 60 + p.x * 2.8, y: 205 + p.y });
const field = createField($('#game'), { reduced, onTap: w => {
  if (Math.abs(w.x - FORT.x) < 55 && w.y > FORT.y - 140 && w.y < FORT.y + 20) { build(); return; }
  if (Math.hypot(w.x - me.x, w.y - (me.y - 25)) < 32) { profile(); return; }
  for (const p of peerList()) if (Math.hypot(w.x - p.x, w.y - (p.y - 20)) < 26) { peerSheet(p); return; }
  if (w.x > 70 && w.x < 340 && w.y > 205 && w.y < 312) { me.target = { x: w.x, y: w.y }; me.dir = w.x < me.x ? 'l' : 'r'; }
} });
$('#face').innerHTML = field.avatar(0);
const faces = [0, 1, 2].map(k => field.avatar(k));
$('#center').onclick = () => { field.recenter(); say('내 위치 · 100%', 1100); };
$('#game').addEventListener('keydown', e => {
  if (['+', '=', '-'].includes(e.key)) field.zoomBy(e.key === '-' ? .86 : 1.16);
  else if (e.key === 'Home') field.recenter();
  else if (e.key.startsWith('Arrow')) { e.preventDefault(); field.pan({ ArrowLeft: -18, ArrowRight: 18 }[e.key] || 0, { ArrowUp: -18, ArrowDown: 18 }[e.key] || 0); }
});
const peerHue = uid => [...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
function peerList() { return [...net.st.peers.values()].filter(p => !settings.blocked.includes(p.uid) && Date.now() - p.ts < 120000).slice(0, 12).map(p => ({ ...fromPct(p), nick: p.nick, k: peerHue(p.uid), dir: p.dir, uid: p.uid, title: p.title })); }
function whoLine() {
  const on = net.st.status === 'online', n = on ? peerList().length : 0;
  if (readonly) { $('#who').textContent = '보기 전용 · 다른 탭에서 플레이 중'; return; }
  $('#who').textContent = on ? '실시간 광장 · 나 + 이웃 ' + n + '명' : net.st.status === 'connecting' ? '광장 연결 중…' : '연습판 · 나 1명 + 봇 2';
}

// ── 시장 날씨·버프
const weather = newWeather();
let weatherFx = null, buff = investBuff(acc.invest), rankState = { list: [], rank: 0, n: 0 };
function liveValid() { return Object.values(quotes.live).some(q => q && Date.now() - q.ts < 600000); }
setInterval(() => { if (net.st.status === 'online') weatherTick(weather, quotes.live, Date.now()); else weatherTick(weather, {}, Date.now()); }, 15000);
function computeBuff() {
  const s = stockSummary();
  buff = investBuff(acc.invest, { returnBp: s.returnBp, trades: acc.invest.book.trades, rank: rankState.rank, n: rankState.n, weather: weatherFx });
  return buff;
}
function stockSummary() { const m = {}; for (const [s, q] of Object.entries(quotes.live)) if (q?.p4) m[s] = q.p4; return mark(acc.invest.book, m, USD_F); }
function buffText(short) {
  const b = buff, parts = [];
  if (b.atkBp > 10000) parts.push('공격 +' + (b.atkBp - 10000) / 100 + '% · ' + (b.source === 'weather' ? weatherFx.label : b.ret.label));
  if (b.leak) parts.push('누수 −' + b.leak + ' · ' + weatherFx.label);
  if (b.dropBp > 10000) parts.push('시드 드롭 +' + (b.dropBp - 10000) / 100 + '% · ' + b.rank.label);
  if (!parts.length) return short ? '버프 없음' : '지금 붙은 버프 없음 · 수익률 0% 이상이면 공격 +3%';
  return parts.join(' | ');
}

// ── 전투 루프: 정수 초 판정, 판 시작 때 편성·버프 동결
let parts, round, clock = 0;
function startRound() {
  weatherFx = weatherRound(weather, Date.now(), liveValid());
  computeBuff();
  parts = [E.combatant(acc, buff.atkBp)];
  round = newRound(acc.wave, parts); round.leakExtra = buff.leak;
  round.dropBp = buff.dropBp;
}
startRound();
function onSecond() {
  if (readonly) return;                                   // 보기 전용 탭은 판을 진행하지 않음(저장 충돌 방지)
  const evs = stepSecond(round, parts, () => Math.random() < .10, round.leakExtra);
  for (const e of evs) {
    if (e.type === 'hit') { const h = e.hits[0]; field.strike(view.enemyX ?? 320, 232, e.dealt, h.crit, e.skill); if (h.crit) play('crit'); else if (e.skill) play('bolt'); }
    if (e.type === 'leak') { say(leakNote(e)); play('leak'); }
    if (e.type === 'end') endRound(e);
  }
  if (round.t % 3 === 0) {
    const r = E.grant(acc, E.PARTICIPATION_G, 'participation', dayKey());
    if (E.addXp(acc, E.XP_PER_BUCKET, dayKey())) say('레벨 ' + acc.level + ' · ' + levelTitle(acc.level) + ' · 다음 판부터 반영');
    if (r.got) { field.coin(r.got); play('coin', .86); }
    dirty = true;
  }
  refresh();
}
let roundsSinceRank = 0;
function endRound(e) {
  acc.stats.rounds++;
  let msg;
  if (e.result === 'win') {
    const r = E.grant(acc, E.WIN_G, 'win', dayKey()); acc.stats.wins++; if (e.baseHp === 100) acc.stats.perfect++;
    const sd = seedDropForWave({ result: 'win', level: acc.level, dropBp: round.dropBp }, acc.invest, dayKey());
    msg = outcomeLabel(e.baseHp) + (e.baseHp < 100 ? ' · HP ' + e.baseHp + '%' : '') + '  +' + r.got + ' G';
    if (sd.mu > 0n) { msg += ' · 시드 +$' + fmtMu(sd.mu); field.seed('+$' + fmtMu(sd.mu)); play('seed'); }
    else if (sd.reason === 'daily-cap') msg += ' · 오늘 시드 한도 도달';
  } else msg = '재도전 · 동료를 뽑거나 강화해 보세요';
  say(msg);
  const n = nextWave(acc.wave, e.result, acc.lossStreak); acc.wave = n.wave; acc.lossStreak = n.lossStreak;
  startRound(); dirty = true; save(); cloudSave();
  if (++roundsSinceRank >= 2) { roundsSinceRank = 0; publishRank(); }
}
const view = { units: acc.units, baseHp: 100, phase: 'fight', groupFrac: 0, enemyHp: 0, enemyMax: 1, boss: false, enemyX: 320 };
let prev = performance.now(), presAt = 0, tapeAt = 0, stockAt = 0;
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;
  if (!document.hidden) {
    if (me.target) {
      const dx = me.target.x - me.x, dy = me.target.y - me.y, d = Math.hypot(dx, dy), step = 90 * dt;
      if (d <= step) { me.x = me.target.x; me.y = me.target.y; me.target = null; } else { me.x += dx / d * step; me.y += dy / d * step; }
    }
    const tt = round.t + clock, fighting = tt < 24 && !round.result;
    Object.assign(view, { units: acc.units, baseHp: round.baseHp, enemyHp: round.enemyHp, enemyMax: round.enemyMax, boss: acc.wave % 5 === 0 && round.group === 2, phase: fighting ? 'fight' : 'repair', groupFrac: fighting ? (tt % GROUP_SEC) / GROUP_SEC : 0, me, moving: !!me.target, target: me.target, nick: acc.nick, peers: peerList(), bots: net.st.status !== 'online' });
    field.draw(dt, view);
    if (now - presAt > 500) { presAt = now; net.presence(); }
    if (now - tapeAt > 4000) { tapeAt = now; tape(); }
    if (quoteDirty && now - stockAt > 1000) { stockAt = now; quoteDirty = false; stock?.render(); }
  }
  requestAnimationFrame(loop);
}
// 판정 시계: 화면 갱신(rAF)과 분리. 실제 경과 시간으로 0.2초마다 진행(한 번에 최대 2초), 숨기면 멈춤(따라잡기 없음)
let logicAt = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(2, (now - logicAt) / 1000); logicAt = now;
  if (document.hidden) return;
  clock += dt;
  while (clock >= 1) { clock -= 1; onSecond(); }
}, 200);
document.addEventListener('visibilitychange', () => { prev = performance.now(); logicAt = performance.now(); });

// ── 오늘의 시장 바
let tapeI = 0;
function tape() {
  const live = net.st.status === 'online', src = live ? quotes.live : quotes.fx, out = [];
  if (weatherFx) out.push('<b class="wx">' + esc(weatherFx.label) + ' ' + weatherFx.left + '판</b>');
  const syms = TAPE.filter(s => src[s]);
  for (let k = 0; k < 2 && syms.length; k++) {
    const s = syms[(tapeI + k) % syms.length], q = src[s];
    const age = Date.now() - q.ts, tag = !live ? '예시' : usSession(Date.now()).open ? (age < 180000 ? '' : '지연') : '종가·장외';
    out.push('<span>' + s + ' $' + q.p.toFixed(2) + ' <b class="' + (q.chg >= 0 ? 'up' : 'dn') + '">' + (q.chg >= 0 ? '+' : '') + (q.chg ?? 0).toFixed(2) + '%</b>' + (tag ? ' <i>' + tag + '</i>' : '') + '</span>');
  }
  tapeI += 2;
  if (!out.length) out.push(live ? '시세 수신 대기' : '예시 시세 · 연습');
  $('#tape').innerHTML = out.join('<span class="sep">·</span>');
}

// ── 시트
let focusBefore = null;
function closeSheet() { if ($('#shade').hidden) return; $('#shade').hidden = true; $('#world').inert = $('#deck').inert = false; $('#sheet').innerHTML = ''; focusBefore?.focus({ preventScroll: true }); }
function modal(title, html) {
  if ($('#shade').hidden) focusBefore = document.activeElement;
  $('#shade').hidden = false; $('#world').inert = $('#deck').inert = true;
  $('#sheet').innerHTML = '<h2 id="heading">' + title + '<button class="circle" aria-label="닫기" id="close">' + icon('x') + '</button></h2>' + html;
  $('#close').onclick = closeSheet; $('#sheet').scrollTop = 0; $('#close').focus({ preventScroll: true });
}
$('#shade').onclick = e => { if (e.target === $('#shade')) closeSheet(); };
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Tab' && !$('#shade').hidden) { const f = $$('#sheet button:not(:disabled),#sheet input'); if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
});
const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';

// ── 탭
function selectTab(id) {
  closeSheet(); settings.tab = id; saveSettings();
  $$('nav button').forEach(x => { const k = x.getAttribute('aria-controls'); x.setAttribute('aria-selected', k === id); $('#' + k).hidden = k !== id; });
  if (id === 'chat') $('#feed').scrollTop = $('#feed').scrollHeight;
  if (id === 'stock') { stock.render(); renderBuffs(); }
}
$$('nav button').forEach((x, i) => { x.onclick = () => selectTab(x.getAttribute('aria-controls')); x.onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { const y = $$('nav button')[(i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3]; y.focus(); y.click(); } }; });

// ── 프로필·저장 코드·도감
function profile() {
  const L = acc.ledger.byReason, on = net.st.status === 'online';
  modal(esc(acc.nick) + ' · Lv. ' + acc.level, '<div class="box">' + pair('칭호', levelTitle(acc.level)) + pair('경험치(EPS)', acc.xp + ' / ' + E.xpNeed(acc.level)) + pair('현재 웨이브', acc.wave) + pair('참여·방어 수당', fmt((L.participation || 0) + (L.win || 0)) + ' G') + pair('소환·강화 지출', fmt(-((L.spin || 0) + (L.upgrade || 0) + (L.branch || 0))) + ' G') + pair('골드 지갑', fmt(acc.gold) + ' G') + pair('달러 시드(모의투자)', '$' + fmtMu(acc.invest.book.cashMu) + ' 현금') + pair('방어 기록', acc.stats.wins + '승 / ' + acc.stats.rounds + '판 · 완전 방어 ' + acc.stats.perfect) + '</div>'
    + '<h3>광장 이름</h3><div class="row"><input id="nick" class="txt" maxlength="12" value="' + esc(acc.nick) + '" aria-label="광장 이름 1~12자"><button id="nickok" class="outline">바꾸기</button></div>'
    + '<h3>다른 기기에서 이어하기</h3>' + (on ? (acc.cloud.code ? '<p>이 코드를 적어 두면 다른 기기에서 기록을 불러올 수 있어요. 남에게 알려 주지 마세요.</p><div class="code" id="mycode">' + esc(acc.cloud.code) + '</div><p class="small" id="savedAt">' + (acc.cloud.at ? '마지막 서버 저장 ' + new Date(acc.cloud.at).toLocaleTimeString('ko-KR') : '저장 준비 중') + '</p>' : '<p>첫 서버 저장을 준비 중이에요.</p>')
      + '<div class="row"><input id="rcode" class="txt" placeholder="XXXX-XXXX-XXXX" maxlength="14" aria-label="복구 코드"><button id="restore" class="outline">불러오기</button></div><p class="feedback" id="rfb2"></p>' : '<p>서버에 연결되면 복구 코드가 생겨요. 지금은 이 기기에만 저장돼요.</p>')
    + '<div class="row"><button id="codex" class="outline">도감 보기</button><button id="zo" class="outline">축소 −</button><button id="zi" class="outline">확대 +</button></div>'
    + '<button id="reset" class="outline" style="width:100%">기록 처음부터</button><p class="feedback" id="rfb"></p>');
  $('#nickok').onclick = () => { const v = $('#nick').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) { say('1~12자로 정해 주세요'); return; } acc.nick = v; dirty = true; save(); say('이름을 바꿨어요'); profile(); };
  $('#codex').onclick = codex;
  $('#zo').onclick = () => { field.zoomBy(.8); closeSheet(); }; $('#zi').onclick = () => { field.zoomBy(1.25); closeSheet(); };
  if ($('#restore')) { let armed = null; $('#restore').onclick = async () => {
    const code = $('#rcode').value.trim().toUpperCase(); if (!/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) { $('#rfb2').textContent = '코드 형식은 XXXX-XXXX-XXXX예요.'; return; }
    if (armed?.code === code) { const a = armed.acc; a.cloud = { code, rev: a.cloud?.rev || 0, at: Date.now() }; acc = upgrade(a); save(); startRound(); closeSheet(); refresh(); say('기록을 불러왔어요 · Lv.' + acc.level); return; }
    try { const v = await net.loadAccount(code); const a = v && JSON.parse(v.inv || 'null'); if (!a || a.schema !== SCHEMA_VERSION) { $('#rfb2').textContent = '그 코드의 기록이 없어요.'; return; } armed = { code, acc: a }; $('#rfb2').textContent = 'Lv.' + a.level + ' · ' + a.stats.rounds + '판 기록을 찾았어요. 한 번 더 누르면 이 기기 기록을 덮어써요.'; }
    catch { $('#rfb2').textContent = '불러오기에 실패했어요. 잠시 뒤 다시 해 보세요.'; }
  }; }
  let armedR = false; $('#reset').onclick = () => { if (!armedR) { armedR = true; $('#reset').textContent = '한 번 더 누르면 골드·동료·시드 기록이 모두 지워져요'; return; } const keep = { nick: acc.nick, code: acc.cloud.code }; store.removeItem(KEY); ({ acc } = getOrCreate(store, KEY, acc.uid)); acc.nick = keep.nick; acc.cloud.code = keep.code; acc.cloud.reset = true; save(); startRound(); clock = 0; closeSheet(); refresh(); say('첫 출근부터 다시 시작'); cloudSave(true); };
}
$('#me').onclick = profile; $('#gold').onclick = profile;
function codex() {
  const got = acc.codex || {};
  modal('도감 · 티커 테마', '<p>뽑은 동료와 장비가 미국 주식 티커 테마 이름으로 기록돼요. 이름과 모양만 바뀌고 능력치는 등급 규칙 그대로예요.</p>' + CODEX_PAGES.map(pg => '<h3>' + pg.name + '</h3><div class="codex">' + pg.keys.map(k => { const s = k[0], g = +k[1], c = got[k]?.count || 0; return '<div class="' + (c ? '' : 'no') + '">' + icon(s, 20) + ' <b>' + esc(itemName(s, g)) + '</b><br>' + gname(g) + ' · ' + (c ? c + '회 획득' : '미발견') + '</div>'; }).join('') + '</div>').join('') + '<p class="small">게임 속 이름이며 투자 권유가 아니에요.</p>');
}

// ── 클라우드 저장 (saves/<hash(코드)>)
let lastCloud = 0, cloudBusy = false;
async function cloudSave(force = false) {
  if (readonly || net.st.status !== 'online' || cloudBusy || (!force && Date.now() - lastCloud < 60000)) return;
  if (!acc.cloud.code) acc.cloud.code = newCode();
  const body = JSON.stringify({ ...acc, cloud: { code: '', rev: acc.cloud.rev + 1, at: Date.now() } });
  if (body.length > 6000) return;
  cloudBusy = true;
  try {
    const row = { nick: acc.nick, pts: acc.stats.rounds, inv: body, ts: Date.now(), v: 'ac2v1' }; if (acc.cloud.reset) row.rs = true;
    await net.saveAccount(acc.cloud.code, row);
    acc.cloud.rev++; acc.cloud.at = Date.now(); delete acc.cloud.reset; lastCloud = Date.now(); save();
  } catch { /* 다음 판에 다시 */ } finally { cloudBusy = false; }
}

// ── 순위 (rooms/ac2-rank-<주차>, 공개 동의자만)
function rankCalc(list) {
  const withRet = list.filter(r => r.returnBp != null).sort((a, b) => b.returnBp - a.returnBp || b.equityC - a.equityC);
  const i = withRet.findIndex(r => r.me);
  rankState = { list, byRet: withRet, rank: i >= 0 ? i + 1 : 0, n: withRet.length };
}
function publishRank() {
  if (net.st.status !== 'online' || !acc.invest.rankOptIn) return;
  const s = stockSummary(), row = { nick: acc.nick, pts: Math.max(0, Math.floor(Number(s.equity / 10000n))), title: levelTitle(acc.level) };
  if (acc.invest.book.trades > 0 && s.returnBp != null) row.stv = s.returnBp;
  net.putRank(row).catch(() => {});
}
function rankSheet() {
  const on = net.st.status === 'online', by = rankState.byRet || [], eq = [...(rankState.list || [])].sort((a, b) => b.equityC - a.equityC);
  const line = (r, i, v) => '<div class="rank' + (r.me ? ' me' : '') + '"><b>' + (i + 1) + '</b><span>' + esc(r.nick) + ' <small>' + esc(r.title) + '</small></span><span>' + v + '</span><span></span></div>';
  modal('주간 순위 · 베타', (on ? '' : '<p>서버에 연결되면 순위가 보여요.</p>')
    + '<p>이번 주 공개에 동의한 개미만 보여요. 기록은 각자 기기에서 계산해 올리는 <b>베타 순위</b>라 서버 검증 전이에요. 보유 종목은 공개하지 않아요.</p>'
    + '<div class="row"><button id="optin" class="' + (acc.invest.rankOptIn ? 'outline active' : 'go') + '" ' + (on ? '' : 'disabled') + '>' + (acc.invest.rankOptIn ? '공개 중 · 누르면 내리기' : '이름·수익률·자산 공개하고 참가') + '</button></div>'
    + '<h3>수익률 순 (누적 매매 수익률)</h3>' + (by.length ? by.slice(0, 20).map((r, i) => line(r, i, (r.returnBp >= 0 ? '+' : '') + (r.returnBp / 100).toFixed(2) + '%')).join('') : '<p class="small">아직 매매한 참가자가 없어요.</p>')
    + '<h3>자산 순 (달러 시드 순자산)</h3>' + (eq.length ? eq.slice(0, 20).map((r, i) => line(r, i, '$' + (r.equityC / 100).toFixed(2))).join('') : '<p class="small">참가자가 없어요.</p>')
    + '<p class="small">수익률 상위 10%는 시드 드롭 +8%, 상위 50%는 +5%(참가자 5명 이상일 때). 손실 구간에 벌칙은 없어요.</p>');
  $('#optin').onclick = async () => { acc.invest.rankOptIn = !acc.invest.rankOptIn; save(); if (acc.invest.rankOptIn) publishRank(); else await net.dropRank().catch(() => {}); rankSheet(); };
}
function renderBuffs() { computeBuff(); $('#buffs').textContent = '내 버프 · ' + buffText(false) + ' ›'; }
function buffSheet() {
  computeBuff(); const s = stockSummary();
  modal('버프 · 시장 날씨', '<div class="box">' + pair('적용 중(다음 판부터)', buffText(true)) + pair('시장 날씨', weatherFx ? weatherFx.label + ' · ' + weatherFx.left + '판 남음' : '없음') + pair('근거', weatherFx ? esc(weatherFx.cause) : '—') + pair('내 누적 매매 수익률', s.returnBp == null ? '매매 기록 없음' : ((s.returnBp >= 0 ? '+' : '') + (s.returnBp / 100).toFixed(2) + '%')) + pair('수익률 순위', rankState.rank ? rankState.rank + '위 / ' + rankState.n + '명' : '참가 전') + '</div>'
    + '<h3>시장 날씨 (실제 시세)</h3>' + WEATHER.map(w => '<p><b>' + w.label + '</b> — ' + w.rules.map(r => r.name + ' ' + (r.op === '>=' ? '+' : '') + r.thr.toFixed(1) + '% ' + (r.op === '>=' ? '이상' : '이하')).join(' 또는 ') + ' · ' + (w.leak ? '누수 피해 −' + w.leak : '전원 피해 +8%') + '</p>').join('')
    + '<p class="small">정규장 시세가 두 번 연속 다른 시각에 기준을 넘으면 다음 판부터 10판 동안 한 가지만 걸려요. 끝나면 30분 쉬고, 0.30%p 안쪽으로 돌아와야 다시 걸려요. 장이 닫혀 시세가 없을 땐 매시 정각·30분에 ‘정비 시간’(+8%)이 열리며 시장 신호는 아니에요. 공격 버프는 날씨와 수익률 중 큰 값 하나만 적용돼요. 보유 여부와 무관하게 모두 같은 효과예요.</p>');
}
$('#buffs').onclick = buffSheet;
$('#rankbtn').onclick = rankSheet;

// ── 슬롯
const board = $('#board');
const tiles = Array.from('ABCBCACAB', k => { const el = document.createElement('div'); el.className = 'tile'; el.innerHTML = icon(k); el.setAttribute('aria-label', NAME[k]); board.append(el); return el; });
let busy = false, mode = 'base';
function spin(demo = false) {
  if (busy) return;
  if (readonly && !demo) { say('다른 탭에서 플레이 중이에요 · 이 탭은 보기 전용'); return; }
  const price = E.spinPrice(acc, mode);
  if (!demo && !E.canSpend(acc, price)) { say('소환까지 ' + fmt(price - acc.gold) + ' G 더 필요해요'); return; }
  let res;
  if (demo) res = resolveSpin('AAABBBCCC', 0, 0);
  else {
    const d = drawSpin(Math.random, mode); res = resolveSpin(d.board, d.roll, acc.miss);
    E.spend(acc, price, 'spin'); acc.freeSpin = false; acc.miss = res.miss; acc.stats.spins++; if (res.lines === 3) acc.stats.jackpots++;
    mode = 'base';
    for (const it of res.items) { E.applyItem(acc, it); const key = it.sym + it.grade; acc.codex[key] = { count: (acc.codex[key]?.count || 0) + 1, theme: itemName(it.sym, it.grade) }; }
    save();
  }
  busy = true; refresh(); play('lever'); $('#result').textContent = demo ? '연출 미리보기' : '개미를 부르는 중…';
  $('#spin').classList.add('active'); tiles.forEach(x => x.className = 'tile rolling');
  const timer = setInterval(() => tiles.forEach(x => { if (x.classList.contains('rolling')) x.innerHTML = icon('ABC'[Math.floor(Math.random() * 3)]); }), 80);
  [0, 1, 2].forEach(col => setTimeout(() => {
    play('stop', 1 + .18 * col);
    for (let i = col; i < 9; i += 3) { const x = tiles[i]; x.className = 'tile'; x.innerHTML = icon(res.board[i]); x.setAttribute('aria-label', NAME[res.board[i]]); }
    if (col !== 2) return;
    clearInterval(timer);
    for (let r = 0; r < 3; r++) if (res.mask & (1 << r)) for (let x = r * 3; x < r * 3 + 3; x++) tiles[x].classList.add('win');
    busy = false; $('#spin').classList.remove('active');
    const c = res.center, extra = res.items.length - 1;
    $('#result').textContent = demo ? '잭팟 시연 · 보상 없음' : (res.lines === 3 ? '3줄 잭팟' : res.lines + '줄') + ' · ' + itemName(c.sym, c.grade) + (extra ? ' +' + extra : '');
    if (res.lines === 3 || c.grade === 3) { play('jack'); field.burst(); } else play('ok');
    say(demo ? '텐배거 연출 체험 · 골드 차감 없음' : gname(c.grade) + ' ' + itemName(c.sym, c.grade) + ' 획득 · ' + res.items.length + '개 반영' + (c.cause === 'pity' ? ' (40회 보장)' : '') + ' · 다음 판부터 출전');
    refresh();
  }, reduced ? 50 + col * 10 : 430 + col * 245));
}
let leverAt = null, dragged = false; const lever = $('#spin');
lever.onpointerdown = e => { if (busy) return; leverAt = e.clientY; dragged = false; lever.setPointerCapture(e.pointerId); };
lever.onpointermove = e => { if (leverAt === null) return; const dy = e.clientY - leverAt; if (dy > 6) dragged = true; const s = lever.querySelector('svg'); if (s) s.style.transform = 'scaleY(' + (1 - Math.min(60, Math.max(0, dy)) / 120) + ')'; };
const resetLever = () => { leverAt = null; const s = lever.querySelector('svg'); if (s) s.style.transform = ''; };
lever.onpointerup = e => { const dy = e.clientY - (leverAt ?? e.clientY); resetLever(); if (dy > 24 && !busy) { spin(); dragged = true; } };
lever.onpointercancel = resetLever;
lever.onclick = () => { if (dragged) { dragged = false; return; } if (!busy) spin(); };
function odds() {
  const rows = Object.entries(MODES).map(([k, m]) => { const locked = acc.level < m.minLv; const o = lineOdds(k); return '<div class="row"><button class="outline ' + (mode === k ? 'active' : '') + '" data-mode="' + k + '" ' + (locked || busy ? 'disabled' : '') + '>' + m.name + ' +' + m.cost + 'G · ' + m.w.join('/') + (locked ? ' · Lv.' + m.minLv + '부터' : '') + '<br><small>3줄 ' + (o.k[3] * 100).toFixed(6) + '%</small></button></div>'; }).join('');
  modal('확률표 · 다음 소환', '<p>가로 한 줄이 같은 그림이면 일반 1개 추가. 세 줄 모두 맞으면 중앙이 텐배거(프리즘)가 돼요. 중앙은 항상 1개 받아요. 세로·대각선은 판정하지 않아요.</p><div class="box">' + pair('중앙 등급 동전(일반) / 성장(고급)', '70% / 23%') + pair('우량(희귀) / 텐배거(프리즘)', '6.5% / 0.5%') + pair('텐배거 확정까지', (PITY_AT + 1 - acc.miss) + '회') + pair('한 행 일치 q (기본)', (lineOdds('base').q * 100).toFixed(2) + '%') + '</div><p>3줄·40회 보장 판에서 중앙이 레버 코일이면 ' + itemName('A', 3) + '(텐배거 단타개미)로 바뀌어요. 기본판의 보장 전 텐배거 합산 확률은 0.6829%예요.</p><h3>다음 한 판만 변경 · 단타/존버/코일</h3>' + rows);
  $$('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; refresh(); closeSheet(); say(MODES[mode].name + ' 적용 · 필요 골드 ' + E.spinPrice(acc, mode) + 'G'); });
}
$('#odds').onclick = odds;

// ── 동료·강화 (티커 테마 이름)
function build() {
  let s = '<p>지상 성벽엔 존버개미, 망루엔 단타개미, 전광판엔 레버 코일이 들어가요. 같은 종류가 또 나오면 중복함에 쌓이고, 흡수하면 강화 점수가 돼요. 텐배거 중복은 잠겨 있어요.</p>';
  for (const k of ['A', 'B', 'C']) {
    const slot = k === 'C' ? 'coil' : k, u = acc.units[slot], box = acc.dups[k];
    s += '<h3>' + icon(k, 28) + ' ' + (u ? esc(itemName(k, u.grade)) + ' <small>' + gname(u.grade) + (k === 'C' ? ' Lv.' + u.lv : ' +' + u.rank) + '</small>' : NAME[k] + ' · 미획득') + '</h3>';
    if (!u) { s += '<small>' + ROLE[k] + '</small>'; continue; }
    const free = box.free.reduce((a, b) => a + b, 0), locked = box.locked.reduce((a, b) => a + b, 0), pv = E.absorbPreview(acc, k), c = E.upgradeCost(acc, slot);
    s += '<div class="box">' + pair(NAME[k] + ' · ' + ROLE[k], u.job ? BRANCH_THEME[k][u.job].label : '') + pair('강화 점수', acc.pts[k] + '점') + pair('중복함', '자유 ' + free + ' · 잠금 ' + locked) + '</div>';
    s += '<div class="row"><button class="outline" data-ab="' + k + '" ' + (pv ? '' : 'disabled') + '>흡수 +' + pv + '점</button>';
    s += c.max ? '<button class="outline" disabled>현 등급 강화 완료</button>' : '<button class="go" data-up="' + slot + '" ' + (acc.pts[k] < c.pts || acc.gold < c.gold ? 'disabled' : '') + '>강화 ' + c.pts + '점 + ' + c.gold + 'G</button>';
    s += '</div>';
    if (k !== 'C') s += '<div class="row">' + [1, 2].map(j => { const b = BRANCH[k][j], t = BRANCH_THEME[k][j], bc = E.branchCost(acc, slot, j); return '<button class="outline ' + (u.job === j ? 'active' : '') + '" data-job="' + slot + j + '" ' + (bc.ok && acc.gold >= bc.gold ? '' : 'disabled') + '>' + t.label + ' · ' + (u.job === j ? '선택됨' : bc.ok ? bc.gold + 'G' : bc.why) + '<br><small>' + b.name + ' · ' + b.desc + '</small></button>'; }).join('') + '</div>';
  }
  modal('내 동료 · 강화', s + '<p class="feedback" id="feedback"></p><div class="row"><button id="cdx" class="outline">도감</button><button id="back" class="go">소환판으로</button></div>');
  $('#back').onclick = () => { closeSheet(); selectTab('slot'); }; $('#cdx').onclick = codex;
  $$('[data-ab]').forEach(b => b.onclick = () => { const n = E.absorb(acc, b.dataset.ab); save(); play('ok'); refresh(); build(); say('흡수 +' + n + '점'); });
  $$('[data-up]').forEach(b => b.onclick = () => { if (E.upgrade(acc, b.dataset.up)) { save(); play('ok'); refresh(); build(); } else $('#feedback').textContent = '점수나 골드가 부족해요.'; });
  $$('[data-job]').forEach(b => b.onclick = () => { const [slot, j] = b.dataset.job; if (E.branch(acc, slot, +j)) { save(); play('ok'); refresh(); build(); say('다음 판부터 적용돼요'); } else $('#feedback').textContent = '조건이 맞지 않아요.'; });
}
$('#build').onclick = build;

// ── 채팅: 서버 연결 시 실시간 광장(rooms/ac2-bell-01/chat), 아니면 연습 봇
const chars = ['개미 대장', '꿀벌주주', '민트콩']; let composing = false;
const seen = new Set(); let lastSend = 0, sendTimes = [];
function bubble({ nick, text, mine, bot, uid, id, hue }) {
  const div = document.createElement('div'); div.className = 'msg' + (mine ? ' mine' : '');
  div.innerHTML = '<button class="sender" aria-label="' + esc(nick) + ' 정보">' + faces[mine ? 0 : hue] + '</button><div><b></b><small>' + (mine ? '나' : bot ? '연습 봇' : '광장') + '</small><div class="body"></div></div>';
  div.querySelector('b').textContent = nick; div.querySelector('.body').textContent = text;
  div.querySelector('button').onclick = () => mine ? profile() : bot ? modal('연습 봇 · ' + esc(nick), '<p>대화를 연습하는 봇이에요. 서버에 연결되면 실제 광장 대화가 보여요.</p>') : msgSheet({ nick, text, uid, id });
  const f = $('#feed'), stick = f.scrollHeight - f.scrollTop - f.clientHeight < 32; f.appendChild(div); while (f.children.length > 80) f.firstChild.remove(); if (stick || mine) f.scrollTop = f.scrollHeight; else newBadge();
  return div;
}
let unread = 0; function newBadge() { unread++; $('#newmsg').hidden = false; $('#newmsg').textContent = '새 글 ' + unread; }
function chatIn(m) {
  if (seen.has(m.id) || settings.blocked.includes(m.uid)) return; seen.add(m.id);
  if (m.mine && pendingMine.has(m.text)) { const el = pendingMine.get(m.text); pendingMine.delete(m.text); el.querySelector('small').textContent = '나 · 전송됨'; return; }
  bubble({ ...m, hue: m.uid ? peerHue(m.uid) : 1 });
}
function msgSheet(m) {
  modal(esc(m.nick), '<p>"' + esc(m.text) + '"</p><div class="row"><button id="blk" class="outline">차단</button><button id="rpt" class="outline">신고</button></div><p class="small">차단하면 이 기기에서 그 사람의 글과 캐릭터가 숨겨져요. 신고는 운영자에게 전달돼요.</p>');
  $('#blk').onclick = () => { if (!m.uid) return; settings.blocked.push(m.uid); saveSettings(); closeSheet(); say('차단했어요'); };
  $('#rpt').onclick = async () => { try { await net.report(m, '광장 신고', acc.nick); say('신고를 전달했어요'); } catch { say('신고 전송 실패'); } closeSheet(); };
}
function peerSheet(p) { modal(esc(p.nick), '<p>' + esc(p.title || '') + ' · 실시간 광장 이웃</p><p class="small">채팅 탭에서 인사를 건네 보세요.</p><div class="row"><button id="pblk" class="outline">차단</button><button id="ptalk" class="go">채팅으로</button></div>'); $('#ptalk').onclick = () => { selectTab('chat'); $('#chatin').focus(); }; $('#pblk').onclick = () => { settings.blocked.push(p.uid); saveSettings(); closeSheet(); say('차단했어요'); }; }
const pendingMine = new Map();
$('#chatin').addEventListener('compositionstart', () => composing = true); $('#chatin').addEventListener('compositionend', () => composing = false);
$('#chatin').addEventListener('keydown', e => { if (e.key === 'Enter' && (composing || e.isComposing || e.keyCode === 229)) e.preventDefault(); });
$('#compose').onsubmit = async e => {
  e.preventDefault(); const input = $('#chatin'), s = input.value.trim(); if (!s || composing) return;
  const now = Date.now(); sendTimes = sendTimes.filter(t => now - t < 60000);
  if (now - lastSend < 2000 || sendTimes.length >= 12) { say('잠깐만요 · 2초에 1번, 1분에 12번까지'); return; }
  lastSend = now; sendTimes.push(now); input.value = ''; input.focus();
  if (net.st.status !== 'online') { bubble({ nick: acc.nick, text: s, mine: true }); setTimeout(() => bubble({ nick: chars[2], text: '곰 오면 같이 막아요! 존버개미 있어요?', bot: true, hue: 2 }), 700); return; }
  const el = bubble({ nick: acc.nick, text: s, mine: true }); el.querySelector('small').textContent = '나 · 보내는 중'; pendingMine.set(s, el);
  try { await net.sendChat(acc.nick, s); } catch { pendingMine.delete(s); el.querySelector('small').textContent = '실패 · 눌러서 다시'; el.querySelector('.body').onclick = () => { input.value = s; el.remove(); input.focus(); }; }
};
$('#feed').addEventListener('scroll', () => { const f = $('#feed'); if (f.scrollHeight - f.scrollTop - f.clientHeight < 32) { unread = 0; $('#newmsg').hidden = true; } });
$('#newmsg').onclick = () => { const f = $('#feed'); f.scrollTop = f.scrollHeight; unread = 0; $('#newmsg').hidden = true; };
$('#feed').innerHTML = '<div class="sys" id="chatsys">광장 연결 중…</div>';

// ── 키보드(가시 영역)
function vview() {
  const v = window.visualViewport, m = $('main'), typing = document.activeElement?.tagName === 'INPUT';
  if (v && v.scale > 1.05) return;
  m.style.setProperty('--vh', (v?.height || innerHeight) + 'px'); m.style.setProperty('--t', (v?.offsetTop || 0) + 'px');
  const kb = typing && v && v.height < Math.max(innerHeight, Math.min(screen.height * .8, 900)) * .82;
  m.classList.toggle('typing', !!kb || (innerHeight < 490 && typing)); if (kb) $('#feed').scrollTop = $('#feed').scrollHeight;
}
let vq = 0; const vsched = () => { cancelAnimationFrame(vq); vq = requestAnimationFrame(vview); };
for (const ev of ['resize', 'scroll']) window.visualViewport?.addEventListener(ev, vsched);
addEventListener('resize', vsched); ['focusin', 'focusout'].forEach(e => document.addEventListener(e, vsched)); vview();

// ── 주식 탭
stock = createStock({ sim: SIM, readonly: () => readonly, $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: () => { dirty = true; save(); cloudSave(true); }, quotes, net, onTrade: () => { renderBuffs(); publishRank(); } });
stock.bind();

// ── HUD 갱신
function refresh() {
  $('#gold').innerHTML = icon('coin', 21) + '<b>' + fmt(acc.gold) + ' G</b>';
  $('#level').textContent = 'Lv. ' + acc.level; $('#ltitle').textContent = levelTitle(acc.level);
  $('#stage').textContent = 'WAVE ' + String(acc.wave).padStart(2, '0') + (acc.wave % 5 === 0 ? ' · 보스' : '') + (buff.atkBp > 10000 || buff.leak ? ' · 버프' : '');
  $('#time').textContent = (ROUND_SEC - round.t) + '초';
  for (const id of ['#spin', '#odds', '#build']) $(id).disabled = busy;
  $('#price').textContent = busy ? '소환 중' : acc.freeSpin && mode === 'base' ? '첫 소환 무료' : (mode !== 'base' ? MODES[mode].name + ' · ' : '') + E.spinPrice(acc, mode) + ' G';
  $('#pity').textContent = acc.miss >= PITY_AT ? '이번 판 텐배거 확정' : '텐배거 ' + acc.miss + ' / 40';
  $('#bar').style.width = acc.miss / 40 * 100 + '%';
}

// ── 시작
(async () => {
  whoLine();
  const ok = await net.connect();
  if (ok) {
    net.joinRoom(() => ({ nick: acc.nick, ...toPct(me), dir: me.dir, mv: !!me.target, title: levelTitle(acc.level) }));
    net.watchQuotes(LIVE_SYMS);
    net.watchRank(list => { rankCalc(list); if (!$('#stock').hidden) renderBuffs(); });
    $('#chatsys').textContent = '실시간 광장 · ' + ROOM + ' · 글은 모두에게 보여요. 이름을 누르면 차단·신고할 수 있어요.';
    setInterval(() => quotes.refreshTick(WATCH.map(w => w.sym)), 5000);
    cloudSave(true);
  } else {
    $('#chatsys').textContent = '연습 채팅 · 서버에 연결되지 않아 봇과 대화해요.';
    bubble({ nick: chars[1], text: '오늘 첫 출근한 개미, 손!', bot: true, hue: 1 }); bubble({ nick: chars[2], text: '하락장 곰이 또 몰려온대요.', bot: true, hue: 2 });
    if (!OFFLINE) stock.setMode('practice');
  }
  whoLine(); tape(); stock.render();
})();
window.__ac2 = { snapshot: () => JSON.parse(JSON.stringify({ acc, round: { wave: round.wave, t: round.t, baseHp: round.baseHp }, net: net.st.status, buff, weather: weatherFx })), demoJackpot: () => spin(true), cam: () => ({ ...field.cam, fit: field.fit, ...field.size }), forceRoundEnd: () => { const r = round; let n = 0; while (!r.done && n++ < 40) onSecond(); }, stockPending: () => stock.pending ? { ...stock.pending, qty: String(stock.pending.qty), seenP4: String(stock.pending.seenP4), reserveMu: String(stock.pending.reserveMu) } : null, practice: () => JSON.parse(JSON.stringify(stock.practice)), sim: SIM, processOrders: () => stock.processReserves(), book: () => JSON.parse(JSON.stringify(acc.invest.book)) };
selectTab(['stock', 'chat'].includes(settings.tab) ? settings.tab : 'slot');
if (readonly) $('#ro').hidden = false;
$('#ro').onclick = () => { try { sessionStorage.setItem('ac2:takeover', '1'); } catch {} location.reload(); };
refresh(); requestAnimationFrame(loop);
