// 개미시티 2D — Phase 1 로컬 연습판. 판정은 shared/의 순수 함수만 사용한다.
import { resolveSpin, drawSpin, MODES, GRADES, GRADE_NAMES, lineOdds, PITY_AT } from '../shared/slot.js';
import { newRound, stepSecond, nextWave, outcomeLabel, leakNote, BRANCH, ROUND_SEC, GROUP_SEC } from '../shared/combat.js';
import * as E from '../shared/economy.js';
import { getOrCreate } from '../shared/account.js';
import { investBuff, seedDropForWave } from '../shared/invest.js';
import { createField, ME, FORT } from './field.js';

const KEY = 'ac2:v1:practice', SKEY = 'ac2:v1:settings';     // 구 3D 키(lv_*, lv3d_*)와 겹치지 않는 2D 전용 키
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (v, n = 0) => Number(v).toLocaleString('ko-KR', { maximumFractionDigits: n });
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const store = (() => { try { localStorage.setItem('ac2:v1:probe', '1'); localStorage.removeItem('ac2:v1:probe'); return localStorage; } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; } })();

// ── 계정·설정
let { acc } = getOrCreate(store, KEY, 'local-' + Math.random().toString(36).slice(2, 10));
let settings = (() => { try { return { muted: true, tab: 'slot', ...JSON.parse(store.getItem(SKEY) || '{}') }; } catch { return { muted: true, tab: 'slot' }; } })();
const saveSettings = () => store.setItem(SKEY, JSON.stringify({ muted: settings.muted, tab: settings.tab }));
let dirty = false; const save = () => { store.setItem(KEY, JSON.stringify(acc)); dirty = false; };
setInterval(() => dirty && save(), 2000); addEventListener('pagehide', save); document.addEventListener('visibilitychange', () => document.hidden && save());

// ── 아이콘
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

// ── 소리 (기본 꺼짐, 첫 제스처에서 열기)
let ac = null;
function unlock() { if (ac?.state === 'running') return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume().catch(() => {}); const b = ac.createBufferSource(); b.buffer = ac.createBuffer(1, 1, ac.sampleRate); b.connect(ac.destination); b.start(); } catch { ac = null; } }
document.addEventListener('pointerdown', unlock, { passive: true }); document.addEventListener('touchend', unlock, { passive: true });
const TONES = { lever: [190, 130], stop: [470], coin: [770, 1050], bolt: [165, 73, 60], crit: [550, 960], jack: [392, 494, 587, 784, 988], ok: [440, 660], leak: [220, 160] };
let voices = 0;
function play(k, m = 1) {
  if (settings.muted || !ac || ac.state !== 'running' || voices > 8) return;
  TONES[k].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + i * .06, l = k === 'jack' ? .38 : k === 'bolt' ? .21 : .113; o.type = k === 'bolt' ? 'sawtooth' : k === 'lever' ? 'triangle' : 'sine'; o.frequency.setValueAtTime(f * m, s); o.frequency.exponentialRampToValueAtTime(f * m * (k === 'bolt' ? .15 : .97), s + l); g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(k === 'bolt' ? .024 : .06, s + .009); g.gain.exponentialRampToValueAtTime(.0001, s + l); o.connect(g); g.connect(ac.destination); voices++; o.onended = () => voices--; o.start(s); o.stop(s + l + .005); });
}
function speaker() { $('#audio').innerHTML = icon(settings.muted ? 'off' : 'on'); $('#audio').setAttribute('aria-label', settings.muted ? '소리 켜기' : '음소거'); }
$('#audio').onclick = () => { unlock(); if (!ac) { say('이 브라우저는 소리를 지원하지 않아요'); return; } settings.muted = !settings.muted; saveSettings(); speaker(); play('ok'); say(settings.muted ? '음소거' : '효과음 켜짐'); };
speaker();

let toastTimer; function say(m, ms = 2300) { const a = $('#toast'); a.textContent = m; a.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => a.hidden = true, ms); }

// ── 전장
const field = createField($('#game'), { reduced, onTap: w => {
  if (Math.abs(w.x - FORT.x) < 55 && w.y > FORT.y - 140 && w.y < FORT.y + 20) build();
  else if (Math.hypot(w.x - ME.x, w.y - (ME.y - 25)) < 32) profile();
} });
$('#face').innerHTML = field.avatar(0);
const faces = [0, 1, 2].map(k => field.avatar(k));
$('#center').onclick = () => { field.recenter(); say('내 위치 · 100%', 1100); };
$('#game').addEventListener('keydown', e => {
  if (['+', '=', '-'].includes(e.key)) field.zoomBy(e.key === '-' ? .86 : 1.16);
  else if (e.key === 'Home') field.recenter();
  else if (e.key.startsWith('Arrow')) { e.preventDefault(); field.pan({ ArrowLeft: -18, ArrowRight: 18 }[e.key] || 0, { ArrowUp: -18, ArrowDown: 18 }[e.key] || 0); }
});

// ── 전투 루프: 정수 초 단위 판정, 프레임은 보간만
const me = () => E.combatant(acc, investBuff(acc.invest).atkBp);
let parts = [me()], round = newRound(acc.wave, parts), clock = 0;   // 판 시작 때 편성·능력치 동결
const startRound = () => { parts = [me()]; round = newRound(acc.wave, parts); };
function onSecond() {
  const evs = stepSecond(round, parts, () => Math.random() < .10);
  for (const e of evs) {
    if (e.type === 'hit') { const h = e.hits[0]; field.strike(view.enemyX ?? 320, 232, e.dealt, h.crit, e.skill); if (h.crit) play('crit'); else if (e.skill) play('bolt'); }
    if (e.type === 'leak') { say(leakNote(e)); play('leak'); }
    if (e.type === 'end') endRound(e);
  }
  if (round.t % 3 === 0) {                                     // 3초마다 참여 수당 10G · 2XP
    const r = E.grant(acc, E.PARTICIPATION_G, 'participation', dayKey());
    if (E.addXp(acc, E.XP_PER_BUCKET, dayKey())) { say('레벨 ' + acc.level + ' 달성 · 다음 판부터 반영'); }
    if (r.got) { field.coin(r.got); play('coin', .86); }
    dirty = true;
  }
  refresh();
}
function endRound(e) {
  acc.stats.rounds++;
  if (e.result === 'win') { const r = E.grant(acc, E.WIN_G, 'win', dayKey()); acc.stats.wins++; if (e.baseHp === 100) acc.stats.perfect++; say(outcomeLabel(e.baseHp) + (e.baseHp < 100 ? ' · HP ' + e.baseHp + '%' : '') + '  +' + r.got + ' G'); }
  else say('재도전 · 동료를 뽑거나 강화해 보세요');
  seedDropForWave({ wave: round.wave, result: e.result, power: acc.level, dropBp: 10000 });   // Phase 2 훅(현재 0)
  const n = nextWave(acc.wave, e.result, acc.lossStreak); acc.wave = n.wave; acc.lossStreak = n.lossStreak;
  startRound(); dirty = true; save();
}
const view = { units: acc.units, baseHp: 100, phase: 'fight', groupFrac: 0, enemyHp: 0, enemyMax: 1, boss: false, enemyX: 320 };
let prev = performance.now();
function loop(now) {
  const dt = Math.min(.1, (now - prev) / 1000); prev = now;           // 숨김 복귀 시 따라잡기 없음
  if (!document.hidden) {
    clock += dt;
    while (clock >= 1) { clock -= 1; onSecond(); }
    const tt = round.t + clock, fighting = tt < 24 && !round.result;
    view.units = acc.units; view.baseHp = round.baseHp; view.enemyHp = round.enemyHp; view.enemyMax = round.enemyMax;
    view.boss = acc.wave % 5 === 0 && round.group === 2; view.phase = fighting ? 'fight' : 'repair';
    view.groupFrac = fighting ? (tt % GROUP_SEC) / GROUP_SEC : 0;
    field.draw(dt, view);
  }
  requestAnimationFrame(loop);
}
document.addEventListener('visibilitychange', () => { prev = performance.now(); });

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
}
$$('nav button').forEach((x, i) => { x.onclick = () => selectTab(x.getAttribute('aria-controls')); x.onkeydown = e => { if (['ArrowLeft', 'ArrowRight'].includes(e.key)) { const y = $$('nav button')[(i + (e.key === 'ArrowLeft' ? 2 : 1)) % 3]; y.focus(); y.click(); } }; });

// ── 프로필
function profile() {
  const L = acc.ledger.byReason;
  modal('개미 대장 · Lv. ' + acc.level, '<div class="box">' + pair('경험치', acc.xp + ' / ' + E.xpNeed(acc.level)) + pair('현재 웨이브', acc.wave) + pair('참여·방어 수당', fmt((L.participation || 0) + (L.win || 0)) + ' G') + pair('소환·강화 지출', fmt(-((L.spin || 0) + (L.upgrade || 0) + (L.branch || 0) + (L.core || 0))) + ' G') + pair('현재 지갑', fmt(acc.gold) + ' G') + pair('방어 기록', acc.stats.wins + '승 / ' + acc.stats.rounds + '판 · 완전 방어 ' + acc.stats.perfect) + '</div>'
    + '<p>3초마다 10G와 2XP, 30초를 버티면 20G를 더 받아요. 곰 무리가 8초 안에 남으면 요새가 깎여요.</p>'
    + '<div class="row"><button id="zo" class="outline">축소 −</button><button id="zi" class="outline">확대 +</button></div>'
    + '<p>Phase 1 연습판 · 이 기기에만 저장되고 공개 순위에 들어가지 않아요. 다른 캐릭터는 연습 봇이에요.</p>'
    + '<button id="reset" class="outline" style="width:100%">연습 기록 처음부터</button><p class="feedback" id="rfb"></p>');
  $('#zo').onclick = () => { field.zoomBy(.8); closeSheet(); }; $('#zi').onclick = () => { field.zoomBy(1.25); closeSheet(); };
  let armed = false; $('#reset').onclick = () => { if (!armed) { armed = true; $('#reset').textContent = '한 번 더 누르면 연습 기록이 지워져요'; return; } store.removeItem(KEY); ({ acc } = getOrCreate(store, KEY, acc.uid)); startRound(); clock = 0; closeSheet(); refresh(); say('첫 출근부터 다시 시작'); };
}
$('#me').onclick = profile; $('#gold').onclick = profile;

// ── 슬롯
const board = $('#board');
const tiles = Array.from('ABCBCACAB', k => { const el = document.createElement('div'); el.className = 'tile'; el.innerHTML = icon(k); el.setAttribute('aria-label', NAME[k]); board.append(el); return el; });
let busy = false, mode = 'base';
function spin(demo = false) {
  if (busy) return;
  const price = E.spinPrice(acc, mode);
  if (!demo && !E.canSpend(acc, price)) { say('소환까지 ' + fmt(price - acc.gold) + ' G 더 필요해요'); return; }
  let res, d;
  if (demo) res = resolveSpin('AAABBBCCC', 0, 0);
  else {
    d = drawSpin(Math.random, mode); res = resolveSpin(d.board, d.roll, acc.miss);
    // 원장 먼저 확정 → 연출은 나중(탭 이탈·새로고침과 무관)
    E.spend(acc, price, 'spin'); acc.freeSpin = false; acc.miss = res.miss; acc.stats.spins++; if (res.lines === 3) acc.stats.jackpots++;
    mode = 'base';
    for (const it of res.items) { E.applyItem(acc, it); const key = it.sym + it.grade; acc.codex[key] = { count: (acc.codex[key]?.count || 0) + 1, theme: null }; }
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
    $('#result').textContent = demo ? '잭팟 시연 · 보상 없음' : (res.lines === 3 ? '3줄 잭팟' : res.lines + '줄') + ' · ' + GRADE_NAMES[c.grade] + ' ' + NAME[c.sym] + (extra ? ' +' + extra : '');
    if (res.lines === 3 || c.grade === 3) { play('jack'); field.burst(); } else play('ok');
    say(demo ? '텐배거 연출 체험 · 골드 차감 없음' : gname(c.grade) + ' ' + NAME[c.sym] + ' 획득 · ' + res.items.length + '개 반영' + (c.cause === 'pity' ? ' (40회 보장)' : '') + ' · 다음 판부터 출전');
    refresh();
  }, reduced ? 50 + col * 10 : 430 + col * 245));
}
let leverAt = null; const lever = $('#spin'); let dragged = false;
lever.onpointerdown = e => { if (busy) return; leverAt = e.clientY; dragged = false; lever.setPointerCapture(e.pointerId); };
lever.onpointermove = e => { if (leverAt === null) return; const dy = e.clientY - leverAt; if (dy > 6) dragged = true; const s = lever.querySelector('svg'); if (s) s.style.transform = 'scaleY(' + (1 - Math.min(60, Math.max(0, dy)) / 120) + ')'; };
const resetLever = () => { leverAt = null; const s = lever.querySelector('svg'); if (s) s.style.transform = ''; };
lever.onpointerup = e => { const dy = e.clientY - (leverAt ?? e.clientY); resetLever(); if (dy > 24 && !busy) { spin(); dragged = true; } };
lever.onpointercancel = resetLever;
lever.onclick = () => { if (dragged) { dragged = false; return; } if (!busy) spin(); };   // 누르기 또는 24px 당기기 중 한 번만

function odds() {
  const rows = Object.entries(MODES).map(([k, m]) => { const locked = acc.level < m.minLv; const o = lineOdds(k); return '<div class="row"><button class="outline ' + (mode === k ? 'active' : '') + '" data-mode="' + k + '" ' + (locked || busy ? 'disabled' : '') + '>' + m.name + ' +' + m.cost + 'G · ' + m.w.join('/') + (locked ? ' · Lv.' + m.minLv + '부터' : '') + '<br><small>3줄 ' + (o.k[3] * 100).toFixed(6) + '%</small></button></div>'; }).join('');
  modal('확률표 · 다음 소환', '<p>가로 한 줄이 같은 그림이면 일반 1개 추가. 세 줄 모두 맞으면 중앙이 텐배거(프리즘)가 돼요. 중앙은 항상 1개 받아요. 세로·대각선은 판정하지 않아요.</p><div class="box">' + pair('중앙 등급 동전(일반) / 성장(고급)', '70% / 23%') + pair('우량(희귀) / 텐배거(프리즘)', '6.5% / 0.5%') + pair('텐배거 확정까지', (PITY_AT + 1 - acc.miss) + '회') + pair('한 행 일치 q (기본)', (lineOdds('base').q * 100).toFixed(2) + '%') + '</div><p>3줄·40회 보장 판에서 중앙이 레버 코일이면 텐배거 단타개미로 바뀌어요. 기본판의 보장 전 텐배거 합산 확률은 0.6829%예요.</p><h3>다음 한 판만 변경 · 단타/존버/코일</h3>' + rows);
  $$('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; refresh(); closeSheet(); say(MODES[mode].name + ' 적용 · 필요 골드 ' + E.spinPrice(acc, mode) + 'G'); });
}
$('#odds').onclick = odds;

// ── 동료·강화
function build() {
  let s = '<p>요새 지상 성벽엔 존버개미, 망루엔 단타개미, 전광판엔 레버 코일이 들어가요. 같은 종류가 또 나오면 중복함에 쌓이고, 흡수하면 강화 점수가 돼요. 텐배거 중복은 잠겨 있어요.</p>';
  for (const k of ['A', 'B', 'C']) {
    const slot = k === 'C' ? 'coil' : k, u = acc.units[slot], box = acc.dups[k];
    s += '<h3>' + icon(k, 28) + ' ' + NAME[k] + ' ' + (u ? gname(u.grade) + (k === 'C' ? ' Lv.' + u.lv : ' +' + u.rank) : '· 미획득') + '</h3>';
    if (!u) { s += '<small>' + ROLE[k] + '</small>'; continue; }
    const free = box.free.reduce((a, b) => a + b, 0), locked = box.locked.reduce((a, b) => a + b, 0), pv = E.absorbPreview(acc, k), c = E.upgradeCost(acc, slot);
    s += '<div class="box">' + pair(ROLE[k], u.job ? BRANCH[k][u.job].name : '') + pair('강화 점수', acc.pts[k] + '점') + pair('중복함', '자유 ' + free + ' · 잠금 ' + locked) + '</div>';
    s += '<div class="row"><button class="outline" data-ab="' + k + '" ' + (pv ? '' : 'disabled') + '>흡수 +' + pv + '점</button>';
    s += c.max ? '<button class="outline" disabled>현 등급 강화 완료</button>' : '<button class="go" data-up="' + slot + '" ' + (acc.pts[k] < c.pts || acc.gold < c.gold ? 'disabled' : '') + '>강화 ' + c.pts + '점 + ' + c.gold + 'G</button>';
    s += '</div>';
    if (k !== 'C') s += '<div class="row">' + [1, 2].map(j => { const b = BRANCH[k][j], bc = E.branchCost(acc, slot, j); return '<button class="outline ' + (u.job === j ? 'active' : '') + '" data-job="' + slot + j + '" ' + (bc.ok && acc.gold >= bc.gold ? '' : 'disabled') + '>' + b.name + ' · ' + (u.job === j ? '선택됨' : bc.ok ? bc.gold + 'G' : bc.why) + '<br><small>' + b.desc + '</small></button>'; }).join('') + '</div>';
  }
  modal('내 동료 · 강화', s + '<p class="feedback" id="feedback"></p><button id="back" class="go">소환판으로</button>');
  $('#back').onclick = () => { closeSheet(); selectTab('slot'); };
  $$('[data-ab]').forEach(b => b.onclick = () => { const n = E.absorb(acc, b.dataset.ab); save(); play('ok'); refresh(); build(); say('흡수 +' + n + '점'); });
  $$('[data-up]').forEach(b => b.onclick = () => { if (E.upgrade(acc, b.dataset.up)) { save(); play('ok'); refresh(); build(); } else $('#feedback').textContent = '점수나 골드가 부족해요.'; });
  $$('[data-job]').forEach(b => b.onclick = () => { const [slot, j] = b.dataset.job; if (E.branch(acc, slot, +j)) { save(); play('ok'); refresh(); build(); say('다음 판부터 적용돼요'); } else $('#feedback').textContent = '조건이 맞지 않아요.'; });
}
$('#build').onclick = build;

// ── 연습 채팅 (원격 통신 없음)
const chars = ['개미 대장', '꿀벌주주', '민트콩']; let channel = 0, composing = false;
function message(k, str, whisper = false) {
  const div = document.createElement('div'); div.className = 'msg' + (k ? '' : ' mine');
  div.innerHTML = '<button class="sender" aria-label="' + chars[k] + ' 정보">' + faces[k] + '</button><div><b>' + chars[k] + '</b><small>' + (k ? '연습 봇' : '나') + (whisper ? ' · 귓속말' : ' · 광장') + '</small><div class="body"></div></div>';
  div.querySelector('.body').textContent = str; div.querySelector('button').onclick = () => k ? friend(k) : profile();
  const f = $('#feed'), stick = f.scrollHeight - f.scrollTop - f.clientHeight < 32; f.appendChild(div); while (f.children.length > 70) f.firstChild.remove(); if (stick || !k) f.scrollTop = f.scrollHeight;
}
function friend(k) { modal('연습 봇 · ' + chars[k], '<p>대화를 연습하는 봇이에요. 실제 이용자에게 메시지가 가지 않아요.</p><button id="whisper" class="go">귓속말 연습</button>'); $('#whisper').onclick = () => choose(k); }
function choose(i) { channel = i; $('#target').textContent = (i ? chars[i] : '전체') + ' ▾'; $('#chatin').placeholder = i ? '봇에게 귓속말' : '광장에 한마디'; selectTab('chat'); $('#chatin').focus(); }
$('#target').onclick = () => { modal('대화 상대', '<p>메시지는 이 화면에서만 보여요.</p>' + ['광장 전체', '꿀벌주주 · 봇', '민트콩 · 봇'].map((v, i) => '<button class="go" data-person="' + i + '">' + v + '</button>').join('')); $$('[data-person]').forEach(x => x.onclick = () => choose(+x.dataset.person)); };
$('#chatin').addEventListener('compositionstart', () => composing = true); $('#chatin').addEventListener('compositionend', () => composing = false);
$('#chatin').addEventListener('keydown', e => { if (e.key === 'Enter' && (composing || e.isComposing || e.keyCode === 229)) e.preventDefault(); });
$('#compose').onsubmit = e => { e.preventDefault(); const input = $('#chatin'), s = input.value.trim(), k = channel; if (!s || composing) return; message(0, s, !!k); input.value = ''; input.focus(); setTimeout(() => message(k || 2, k ? '귓속말 도착! 요새 앞에서 만나요.' : '곰 오면 같이 막아요! 존버개미 있어요?', !!k), 700); };
$('#feed').innerHTML = '<div class="sys">연습 채팅 · 이름을 눌러 귓속말을 보내 보세요.</div>'; message(1, '오늘 첫 출근한 개미, 손!'); message(2, '하락장 곰이 또 몰려온대요.'); message(1, '레버 당겨서 단타개미 뽑아 봐요.');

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

// ── HUD 갱신
function refresh() {
  $('#gold').innerHTML = icon('coin', 21) + '<b>' + fmt(acc.gold) + ' G</b>';
  $('#level').textContent = 'Lv. ' + acc.level;
  $('#stage').textContent = 'WAVE ' + String(acc.wave).padStart(2, '0') + (acc.wave % 5 === 0 ? ' · 보스' : '');
  $('#time').textContent = (ROUND_SEC - round.t) + '초';
  for (const id of ['#spin', '#odds', '#build']) $(id).disabled = busy;
  $('#price').textContent = busy ? '소환 중' : acc.freeSpin && mode === 'base' ? '첫 소환 무료' : (mode !== 'base' ? MODES[mode].name + ' · ' : '') + E.spinPrice(acc, mode) + ' G';
  $('#pity').textContent = acc.miss >= PITY_AT ? '이번 판 텐배거 확정' : '텐배거 ' + acc.miss + ' / 40';
  $('#bar').style.width = acc.miss / 40 * 100 + '%';
  $('#seed').textContent = '$' + (Number(acc.invest.seedCents) / 100).toFixed(2);
}
// 디버그·테스트 훅(읽기 전용 스냅숏)
window.__ac2 = { snapshot: () => JSON.parse(JSON.stringify({ acc, round: { wave: round.wave, t: round.t, baseHp: round.baseHp } })), demoJackpot: () => spin(true), cam: () => ({ ...field.cam, fit: field.fit, ...field.size }) };
selectTab(settings.tab === 'stock' || settings.tab === 'chat' ? settings.tab : 'slot');
refresh(); requestAnimationFrame(loop);
