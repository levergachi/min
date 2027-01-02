// 주식개미 2D — 합친 판(내 굴 · 러시 · 광장 · 시장). 규칙은 shared/merge.js, 러시 엔진은 ./rush.js.
// 시험판이라 저장 이름이 다르다: 코드 안의 'ac2:v1:*' 는 실제로 'ac2:m1:*' 에 읽고 쓴다. 본편(ac2:v1:*)과 러시 시범판(ant2rush:*) 기록은 처음 한 번 읽기만 한다.
import * as D from '../../shared/den.js?v=n2';
import * as U from '../../shared/unit.js?v=m2-31';
import * as M from '../../shared/merge.js?v=m2-31';
import * as F from '../../shared/duel.js?v=m2-31';
import * as ERA from '../../shared/era.js?v=m2-31';
import * as TRI from '../../shared/trial.js?v=m2-31';
import { createDuel } from './duel.js?v=m2-31';
import { createRealm } from './realm_ui.js?v=m2-31';
import * as X from '../../shared/rpg.js?v=m2-31';
import { createGifts } from './gifts.js?v=m2-31';
import * as GW from '../../shared/grow.js?v=m2-31';
import * as JB from '../../shared/jobs.js?v=m2-31';
import * as E from '../../shared/economy.js?v=p2-9';
import { getOrCreate, upgrade, SCHEMA_VERSION } from '../../shared/account.js?v=p2-9';
import * as SV from './safe.js?v=m2-31';
import * as LG from '../../shared/ledger.js?v=m2-31';
import { WATCHM, ALLM, BY, nameOf, isKR, krOpen, closeOf, fitBody } from './market.js?v=m2-31';
import { holdStart, heldJust } from './hold.js?v=m2-31';   // 누르고 있으면 이어서 강화
import { createSigbot } from './sigbot.js?v=m2-31';   // 저점매수 신호봇 등급표
import { createMkt, MY } from './mktab.js?v=m2-31';
import { UNI_BY } from './universe.js?v=m2-31';
import { mergeCloses } from '../../shared/mkt.js?v=m2-31';
import * as STAM from '../../shared/stam.js?v=m2-31';
import { MAIL, mailOf, linkOf, slowOf, badOf, createAdmin, tuneNow, eventOf, leftOf, banOf, id8 } from './admin.js?v=m2-31';
import * as GD from './guard.js?v=m2-31';
import { fmtMu, USD_F } from '../../shared/portfolio.js?v=p2-9';
import { usSession, usLastClose } from '../../shared/market.js?v=p2-9';
import * as S3 from '../../shared/settle3x.js?v=p2-9';
import { levelTitle as lvTitle0 } from '../../shared/themes.js?v=p2-9';
import { createSeason } from './season.js?v=m2-31';
import * as SEA from '../../shared/season.js?v=m2-31';
import { createNest, LIP } from './nest.js?v=m2-31';
import { createHome } from './home.js?v=m2-31';
import { createWorks, WICON } from './works_ui.js?v=m2-31';
import * as WK from '../../shared/works.js?v=m2-31';
import { createNet, newCode, weekId } from './net.js?v=m2-31';
import { createHello } from './hello.js?v=m2-31';   // 처음 온 사람: 이름 · 기록이 이어지는 방법
import { createRush } from './rush.js?v=m2-31';
import { createSocial } from './social.js?v=m2-31';
import { createBoard, BOTS } from './board.js?v=m2-31';
import { crew, CREW } from './crew.js?v=m2-31';
import * as BG from '../../shared/botgame.js?v=m2-31';
import * as PG from '../../shared/progress.js?v=m2-31';
import { createNotice, RELEASES } from './notice.js?v=m2-31';   // 공지사항: 업데이트 이력 · 운영자 공지 · 자주 묻는 것
import { createPals } from './pals.js?v=m2-31';
import { botChat, chatReply, praise } from './botlife.js?v=m2-31';
import { createQuotes } from '../quotes.js?v=p2-9';
import { brief } from './facts.js?v=m2-3';
import { createStock } from './stock.js?v=m2-31';
import { createCity } from '../city.js?v=p2-9';
import { createSound, IOS } from './sound.js?v=m2-31';
import { createBgm } from './bgm.js?v=m2-31';
import { createSettings, OPT, fixOpt, loud, skipFrame } from './settings.js?v=m2-31';
import { createSignals } from './signals.js?v=m2-31';
import { createPath } from './path.js?v=m2-31';
import * as IO from './save_io.js?v=m2-31';
import { createSaveUi } from './save_ui.js?v=m2-31';

const levelTitle = l => GW.lvTitle(l, lvTitle0);
const KEY = 'ac2:v1:practice', SKEY = 'ac2:v1:settings', NKEY = 'ac2:v1:den', RKEY = 'ac2:v1:rush';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dayKey = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
const params = new URLSearchParams(location.search), TRY = params.get('try') === 'new', OFFLINE = TRY || params.has('offline'), LOCAL = /^(localhost|127\.)/.test(location.hostname);
const SIM = OFFLINE && params.has('sim') ? (() => { let t0 = Date.now(), b0 = performance.now(); return { ext: {}, price: {}, now: () => t0 + (performance.now() - b0), set(ms) { t0 = ms; b0 = performance.now(); }, session: ms => usSession(ms), lastClose: ms => usLastClose(ms) }; })() : null;
// ?try=new: 새 사용자로 해 보기. 기억 장소를 따로 써서 내 기록을 읽지도 쓰지도 않고, 서버에도 붙지 않는다
const memo = () => { const m = new Map(); return { keys: () => [...m.keys()], getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
const raw = TRY ? memo() : (() => { try { localStorage.setItem('ac2:v1:probe', '1'); localStorage.removeItem('ac2:v1:probe'); return localStorage; } catch { return memo(); } })();
const store = IO.mapStore(raw);   // 'ac2:v1:*' → 'ac2:m1:*'
const cfg = window.LEVER_CONFIG || {};
const HOME = 'https://levergachi.github.io/';

// ── 탭 잠금: 같은 기기의 두 번째 탭은 보기 전용(서로 덮어쓰기 방지)
const TAB = Math.random().toString(36).slice(2), LOCK = 'ac2:v1:lock';
const lockInfo = () => { try { return JSON.parse(store.getItem(LOCK) || 'null'); } catch { return null; } };
const takeover = !TRY && (() => { try { const v = sessionStorage.getItem('ac2:m1:takeover'); sessionStorage.removeItem('ac2:m1:takeover'); return !!v; } catch { return false; } })();
const lockedByOther = () => { const l = lockInfo(); return !!(l && l.id !== TAB && Date.now() - l.ts < 6000); };
let readonly = !takeover && lockedByOther();
const holdLock = () => { try { store.setItem(LOCK, JSON.stringify({ id: TAB, ts: Date.now() })); } catch { /* 저장 공간 부족: 기록 저장에서 알린다 */ } };
if (!readonly) holdLock();
// 보기 전용 창은 주인 창이 닫히면(6초 넘게 소식이 없으면) 새 기록으로 다시 열려 바로 이어 할 수 있다
setInterval(() => { if (readonly && !frozen && !stale && !document.hidden && !lockedByOther()) { stale = true; location.reload(); return; } if (readonly) return; if (lockedByOther()) { readonly = true; $('#ro').hidden = false; return; } holdLock(); }, 2000);

// ── 저장 모양을 지금 버전으로(save_io.js). 실패하면 원본과 복사본이 그대로 남고, 아래의 '기록을 읽지 못했어요' 흐름이 이어받는다
const era = readonly ? { k: '' } : IO.newEra(store), moveErr = readonly ? '' : IO.migrate(store);

// ── 계정
const readRaw = k => { try { return JSON.parse(raw.getItem(k) || 'null'); } catch { return null; } };
const boxA = SV.readBox(store, KEY, a => !!a && a.schema === SCHEMA_VERSION), boxR = SV.readBox(store, RKEY, o => !!o && typeof o === 'object' && !Array.isArray(o));
let acc, rushData; const first = boxA.state === 'none' && boxR.state === 'none';
/** 기록이 있는데 읽지 못했다: 원본을 덮지 않도록 저장을 잠그고 물어본다 */
let frozen = !first && (boxA.state !== 'ok' || boxR.state === 'bad') || moveErr === 'newer';
/** 새 기록. 2026-12-26 초기화 뒤로 본편·러시 시범판의 레벨과 골드는 가져오지 않는다. 이름만 이어 쓴다(본편 기록은 그대로) */
function freshSave({ nick = '', uid = '', code = '', acc: oa = null, rush: or_ = null } = {}) {
  const a = getOrCreate({ getItem: () => null, setItem() {} }, KEY, uid || 'local-' + Math.random().toString(36).slice(2, 10)).acc; a.ep = IO.EPOCH; a.nick = nick; a.cloud.code = code; M.ensure(a); D.gain(a, 60, 'welcome'); const r = M.freshRush(Date.now());
  // 시즌 2: 이름·친구·글·팔로우·꾸미기·모의투자·받은 우편은 그대로. 진행(레벨·골드·단계·장비·동료·성)만 처음부터
  if (oa) { for (const k of ['invest', 'mails', 'look']) if (oa[k] && typeof oa[k] === 'object') a[k] = structuredClone(oa[k]); upgrade(a); }
  if (or_ || oa) { const old = { st: Math.min(9999, or_?.stage | 0), w: Math.min(99999, oa?.den?.ft?.du?.best | 0), lv: oa?.level | 0 }, n = ERA.vetPulls(old); if (or_?.sty) r.sty = M.fixRush({ v: 3, sty: { ...or_.sty, f: -1 } }).sty; if (n && !or_?.vet) { r.vet = { ...old, n }; r.sugar += n * ERA.PULL; r.ttl = ERA.VET; } else if (or_?.vet) r.vet = or_.vet; }
  return { acc: a, rush: r };
}
const oldNick = () => { const n = readRaw('ac2:v1:practice')?.nick || readRaw('ant2rush:v2')?.name; return typeof n === 'string' ? n.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12) : ''; };
if (first) { const f = freshSave(era.keep?.nick || era.keep?.code ? era.keep : { nick: oldNick() }); acc = f.acc; rushData = f.rush; if (acc.cloud.code) acc.cloud.reset = 'era'; } else { acc = boxA.state === 'ok' ? upgrade(boxA.data) : getOrCreate({ getItem: () => null, setItem() {} }, KEY, 'local-' + Math.random().toString(36).slice(2, 10)).acc; M.ensure(acc); rushData = M.fixRush(boxR.data, Date.now()); if (frozen) readonly = true; }
F.ensure(acc.den); WK.ensure(acc.den); if (!acc.nick) acc.nick = '개미' + String(Math.floor(1000 + Math.random() * 9000));
let saveErr = first && !readonly ? SV.writeAll(store, [[KEY, JSON.stringify(acc)], [RKEY, JSON.stringify(rushData)]]) : '';
if (first && !readonly && !saveErr) for (const k of ['settings', 'den']) { const v = raw.getItem('ac2:v1:' + k); if (v && store.getItem('ac2:v1:' + k) == null) SV.writeAll(store, [['ac2:v1:' + k, v]]); }
const readJson = (k, d) => { try { return { ...d, ...JSON.parse(store.getItem(k) || '{}') }; } catch { return d; } };
const settings = readJson(SKEY, { muted: true, blocked: [] }); Object.assign(OPT, fixOpt(settings.o)); settings.o = OPT; if (!Array.isArray(settings.blocked)) settings.blocked = [];
if (first) { const b = readRaw('ant2rush:v2')?.block; if (Array.isArray(b)) settings.blocked = [...new Set([...settings.blocked, ...b.map(String)])]; }
const ui = readJson(NKEY, { tab: 'den', seenScan: '', seenN: [], sfx: true, bgm: true, speed: 1, plz: 'chat', seenVer: '', dstep: 0, dh: .6, ph: .62, pb: .76, clean: false, panned: false, show: { label: 1, wave: 1, talk: 1, arrow: 0, snow: 1, tag: 1 } }); ui.show = { label: 1, wave: 1, talk: 1, arrow: 0, snow: 1, tag: 1, ...ui.show };
if (!ui.h8) { ui.h8 = 1; ui.dstep = ui.fstep = 0; }   // 새 첫 화면: 그림을 크게 두고 판은 접어서 시작한다
const saveUi = () => { if (readonly) return; SV.writeAll(store, [[NKEY, JSON.stringify(ui)], [SKEY, JSON.stringify({ ...settings, blocked: settings.blocked.slice(-200) })]]); };
let dirty = !!saveErr;
/** 두 칸을 함께 적고 다시 읽어 확인한다. 돌려주는 값: ''(성공) · 'hold'(보기 전용) · 오류 이름 */
/* 잠들었다 깨어난 창이 옛 숫자로 덮지 않게: 내가 마지막으로 읽거나 적은 글자와 저장소의 글자가 다르면 다른 창이 그사이 적은 것이다(2027-01-02 재현: 선물이 사라짐) */
const look2 = () => [KEY, RKEY].map(k => { try { return store.getItem(k); } catch { return null; } }); let mineRaw = look2(), stale = false;
const overtaken = () => { const a = look2(); return a.some((v, i) => v != null && mineRaw[i] != null && v !== mineRaw[i]); };
/** 덮지 않고 물러난다. 새 기록으로 다시 연다(보이지 않는 동안에는 기다린다) */
function yieldTab() { if (stale) return; stale = true; readonly = true; const go = () => { if (document.hidden) return; removeEventListener('visibilitychange', go, true); try { sessionStorage.setItem('ac2:m1:stale', '1'); } catch { /* 안내만 빠진다 */ } location.reload(); }; addEventListener('visibilitychange', go, true); setTimeout(go, 60); }
const save = () => { if (readonly) return 'hold'; if (overtaken()) { yieldTab(); return 'hold'; } const A_ = JSON.stringify(acc), R_ = JSON.stringify(rushData), e = SV.writeAll(store, [[KEY, A_], [RKEY, R_]]); if (!e) mineRaw = [A_, R_]; dirty = !!e; if (e && !saveErr) say('저장을 마치지 못했어요. 저장 공간을 확인해 주세요. 예전 기록은 그대로 있어요', 4200); saveErr = e; return e; };
// 첫 안내 상태는 따로 적는다. 지워도 진행 기록에는 영향이 없다
const GKEY = 'ac2:v1:guide', guide = SV.guideOf((() => { try { return store.getItem(GKEY); } catch { return ''; } })(), first);
const saveGuide = () => { if (!readonly) SV.writeAll(store, [[GKEY, JSON.stringify(guide)]]); }, guideTo = k => { if (SV.guideNext(guide, k)) { saveGuide(); refresh(); } }, guideOn = (...k) => SV.guideOn(guide, ...k);
/* 각설탕 내역: 0.5초마다 수가 바뀌었나 보고 까닭과 함께 적는다 */
const LKEY = 'ac2:v1:led'; let led = LG.fix((() => { try { return JSON.parse(store.getItem(LKEY)); } catch { return []; } })()), ledN = rushData.sugar, whyT = ['', 0], ledAt = 0;
const why = t => { whyT = [t, performance.now()]; };
function ledTick() { const n = rushData.sugar, d = n - ledN; if (!d || readonly) return; ledN = n; const fresh = performance.now() - whyT[1] < (d < 0 ? 9e5 : 4000) && whyT[0]; led = LG.add(led, Date.now(), d, n, fresh || (d < 0 ? '사용' : rush?.battling?.() || ui.tab === 'rush' ? '러시 보상' : '보상')); SV.writeAll(store, [[LKEY, JSON.stringify(led)]]); }
setInterval(ledTick, 500); addEventListener('pagehide', ledTick);
addEventListener('click', e => { const b = e.composedPath().find(q => q.dataset && (q.dataset.a || q.id === 'lcR')), t = b && LG.whyOf(b.dataset.a || b.id); if (t) why(t); }, true);
const DEV = (() => { try { let d = store.getItem('ac2:v1:dev'); if (!d) { d = Math.random().toString(36).slice(2, 10); store.setItem('ac2:v1:dev', d); } return d; } catch { return ''; } })();
setInterval(() => dirty && save(), 2000);
for (const k of ['visibilitychange', 'pageshow', 'focus']) addEventListener(k, () => { if (!document.hidden && !readonly && overtaken()) yieldTab(); }, true);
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
  help: '<circle cx="18" cy="18" r="13" fill="#5fb3a3" stroke="#1f5a4e" stroke-width="2.4"/><path d="M13.500 14.500a4.500 4.500 0 1 1 6.500 4c-1.500.8-2 1.500-2 3" fill="none" stroke="#fff" stroke-width="3"/><circle cx="18" cy="26" r="1.800" fill="#fff"/>',
  bell: '<path d="M18 4c-6 0-9 4-9 10v6l-3 5h24l-3-5v-6c0-6-3-10-9-10z" fill="#ffc83d" stroke="#6b4a1a" stroke-width="2.4"/><path d="M14 28a4 4 0 0 0 8 0" fill="#e8523f" stroke="#6b4a1a" stroke-width="2.4"/>',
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
const ricon = (k, w) => { const q = rush.icon(k, w * 2); return '<img alt="" width="' + w + '" height="' + w + '" src="' + q.toDataURL() + '">'; };
const icon = (k, w) => S(ART[k], w), SUGAR = S('<path d="M18 4 31 10.500v15L18 32 5 25.500v-15z" fill="#fff" stroke="#4a5a78" stroke-width="2.4"/><path d="M5 10.500 18 17l13-6.500M18 17v15" fill="none" stroke="#4a5a78" stroke-width="2.2"/><path d="m8 16 5 2.500v5L8 21z" fill="#8fe3ff"/>', 22);

Object.assign(ART, WICON, { den: '<path d="M4 32V13h5v4h4V9h4v4h2V9h4v8h4v-4h5v19z" fill="#e6cfa6" stroke="currentColor" stroke-width="2.6"/><path d="M14 32v-6q0-4 4-4t4 4v6z" fill="#7a4e2c" stroke="currentColor" stroke-width="2"/><path d="M18 9V2l8 3-8 3" fill="#e8523f" stroke="currentColor" stroke-width="2"/>', gem: '<path d="M10 5h16l7 9-15 18L3 14z" fill="#b79be8" stroke="#4a3b7a" stroke-width="2.4"/><path d="M3 14h30M10 5l3 9 5 18 5-18 3-9" fill="none" stroke="#4a3b7a" stroke-width="1.8"/>' });
// ── 소리: 배경음악은 모든 화면에서 bgm 하나만 나온다
const bgm = createBgm(), snd = createSound(() => ({ sfx: ui.sfx, vol: loud(OPT.vol) * loud(OPT.fx), music: bgm })), play = (k, n) => snd.play(k, n);
let toastT, act = null, path = null; const canP = k => !path || path.can(k), did = k => path?.did(k);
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
function fillCloses() { for (const w of ALLM) { const c = closeOf(city.st.items[w.sym], w.sym), q = quotes.live[w.sym]; if (c && w.u && !w.u.priced) w.u.priced = true;   /* 종가 자료에 새로 들어온 종목은 바로 연습할 수 있다 */ if (c && (!q || q.ts < c.ts)) { quotes.ingest(w.sym, c, Date.now()); if (quotes.live[w.sym]) quotes.live[w.sym].src = '종가'; } } }
/** 늘 새로 물어볼 종목: 기본 36종과 지금 가진 미국 종목 */
const hotSyms = () => [...new Set([...WATCHM.map(w => w.sym), ...(stock?.heldAll() || [])])].filter(s => !isKR(s)), inWatch = new Set(WATCHM.map(w => w.sym));
let closeAt = 0, cityBad = false;
/** 장이 닫혀 있을 때 마지막 종가가 자료보다 새로우면 하나씩 물어본다(1.3초에 하나) */
async function freshCloses() { if (OFFLINE || Date.now() - closeAt < 600000 || usSession(Date.now()).open) return; closeAt = Date.now(); const lc = usLastClose(Date.now()); for (const sym of hotSyms()) { const q = quotes.live[sym]; if ($('#stock').hidden) { closeAt = 0; return; } if (!lc || (q && q.ts >= lc - 900000)) continue; const f = await quotes.finnhub(sym.replace('-', '.')); if (f) { quotes.ingest(sym, f, Date.now()); if (net.st.status === 'online' && inWatch.has(sym)) net.writeQuote(sym, { p: f.p, pc: f.pc || 0, ts: f.ts }).catch(() => {}); } await new Promise(r => setTimeout(r, 1300)); } }
/** 루트 자료에 없는 종목의 종가(ant2/data/closes.json, 한 시간에 한 번 모음)를 덧붙인다. 없거나 깨져도 예전 종목은 그대로 쓴다 */
async function moreCloses() { if (!city.isLoaded()) return; try { const r = await fetch(new URL('../../data/closes.json', import.meta.url), { cache: 'no-cache' }); if (!r.ok) return; if (mergeCloses(city.st.items, await r.json()).length) city.settle(true); } catch { /* 다음에 다시 */ } }
const loadCity = () => cityP || (cityP = city.load().then(moreCloses).then(() => { cityBad = !city.isLoaded(); if (cityBad) cityP = null; fillCloses(); stock.render(); refresh(); if (!cityBad) freshCloses(); }));     // 종가 자료(약 800KB)는 모의투자를 열 때만 받는다
const favGet = () => { try { const v = JSON.parse(store.getItem('ac2:v1:fav') || '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(0, 300) : []; } catch { return []; } };
stock = createStock({ fav: { get: favGet, set: L => { try { store.setItem('ac2:v1:fav', JSON.stringify(L.slice(-300))); } catch { /* 저장 공간이 없으면 이번에만 기억한다 */ } } }, loadFail: () => cityBad, reload: () => { cityBad = false; stock.render(); loadCity(); }, cloud: () => cloudSave(true), seedNote: () => { const n = ui.seedNote | 0; if (n) { delete ui.seedNote; saveUi(); } return n; }, icon: s => iconHtml('ant:' + s, 44), $, $$, modal, closeSheet, say, play, getAcc: () => acc, save: onSaveInvest, quotes, net, sim: SIM, city, readonly: () => readonly, offlineOk: () => OFFLINE, onTrade: () => { publishInvest(true); }, news: s => mkt.newsFor(s) });
stock.bind();

// ── 화면(캔버스)
/** 방·일터가 열렸는지. 퀘스트가 순서를 정하고 싶으면 lockGate.f = k => false 로 닫아 둘 수 있다 */
const lockGate = { f: null }, unlocked = k => WK.unlocked(k, rushData.stage, lockGate.f);
let rushReady = false, rsel = 'earn', npcSay = 0; const reducedNow = reduced;
const roomLv = k => D.KINDS.includes(k) ? acc.den.up[k] : acc.den.rx[k] | 0, roomCost = k => D.KINDS.includes(k) ? M.costOf(acc.den, k) : X.roomCost(k, roomLv(k)), roomOpen = k => unlocked(k), roomFull = k => D.KINDS.includes(k) ? M.denFull(acc.den, k, rushData.stage) : roomLv(k) >= X.roomCap(rushData.stage), roomEnd = k => !D.KINDS.includes(k) && roomLv(k) >= X.ROOM_MAX, canRoom = k => !!X.ROOMS[k] && roomOpen(k) && !roomFull(k) && acc.gold >= roomCost(k);
const TALK = { any: ['영차영차', '오늘도 출근!', '여왕님 만세', '간식 시간이다', '굴이 넓어졌네', '나도 언젠가 대표로!'], mine: ['설탕이 반짝!', '달다 달아'], farm: ['버섯이 쑥쑥', '물 줬어요'], camp: ['원정 가고 싶다', '모닥불 최고'], lab: ['실험 성공!', '차트 연구 중'], smith: ['깡! 깡!', '뜨거워요'], play: ['미끄럼틀!', '볼풀 최고'], hall: ['나도 저기 서고 싶다'], queen: ['여왕님 안녕하세요'], earn: ['골드 차곡차곡'] };
const CRMAX = 12;
const field = createNest($('#game'), {
  reduced, kit: () => rush.kit, prop: (a, b) => rush.kit.prop(a, b), state: () => ({ lv: { ...acc.den.up, ...acc.den.rx }, open: Object.fromEntries(WK.ORDER.map(k => [k, unlocked(k)])), next: WK.nextLock(rushData.stage, lockGate.f), yard: fort.yard(), ore: acc.den.wk.o.k, dug: acc.den.wk.g.n }), hero: () => rush.hero(), dressKey: () => rush.dressKey(), art: id => (rush.kit.CH[antId(id)] || {}).a || rush.kit.HERO, tag: id => rush.kit.CH[id] ? rush.tagName(id) : '', pets: () => rushData.peq,
  crew: () => { const own = Object.keys(rushData.ch).sort((a, b) => rush.cg(b) - rush.cg(a)).slice(0, 10), base = ['w1', 'w2', 'w3', 'w4']; return own.length >= 6 ? own : [...own, ...base].slice(0, 6); }, best: () => Object.keys(rushData.ch).sort((a, b) => rush.cg(b) - rush.cg(a)).slice(0, 3).map(id => ({ id, a: rush.kit.CH[id].a })),
  say: (id, r) => { const L = [...(TALK[r] || []), ...TALK.any]; return L[Math.floor(Math.random() * L.length)]; }, guest: () => visit,
  move: { start: e => home.move.start(e), to: e => home.move.to(e), end: e => home.move.end(e) },
  // 깜짝 친구 보상: 하루 열두 번. 풍뎅이는 금고 2분어치, 반딧불이는 각설탕, 달팽이는 부품. 열두 번째에는 각설탕 10개를 더 준다
  critter: { left: () => { if (readonly || !rushReady || guideOn('new', 'play', 'won')) return 0; const c = acc.den.cr; return CRMAX - (c && c.d === dayKey() ? c.n : 0); }, got: k => { const d = dayKey(), c = acc.den.cr && acc.den.cr.d === d ? acc.den.cr : acc.den.cr = { d, n: 0 }; if (readonly || c.n >= CRMAX) return ''; c.n++; let t; if (k === 'beetle') { const g = Math.max(20, Math.floor(M.perMin(acc.den, rushData.stage) * 2)); D.gain(acc, g, 'crit'); t = '골드 +' + U.short(g); } else if (k === 'fly') { rushData.sugar += 2; t = '각설탕 +2'; } else { ft().part += 3; t = '부품 +3'; } if (c.n === CRMAX) { rushData.sugar += 10; say('오늘의 채집통을 다 채웠어요! 각설탕 +10', 3000); play('jack'); } else play('coin'); dirty = true; save(); refresh(); return t + ' (' + c.n + '/' + CRMAX + ')'; } },
  tap: id => { if (id === 'guest') visitSheet(); else if (id === 'deep') { const n = WK.nextLock(rushData.stage, lockGate.f); say('아직 흙 속이에요. 스테이지 ' + WK.fromOf(n) + '에 ' + WK.nameOf(n) + '부터 열려요'); } else if (id.startsWith('ant:')) { const c = rush.kit.CH[id.slice(4)]; if (c) say(rush.label(c.id) + (rush.brief(c.id) ? ' (' + rush.brief(c.id) + ')' : '')); play('tap'); } else { pickRoom(id); if (deck.step() === 0) deck.set(1); } },
});
/** 종목 코드 → 캐릭터 이름. 한국 종목은 코드(005930.KS)가 아니라 한글 이름으로 캐릭터를 찾는다 */
const antId = s => rush.kit.CH[s] ? s : s === 'BRK-B' ? 'BRKB' : UNI_BY.get(s)?.n || s;
const iconHtml = (k, p) => { if (!rushReady) return ''; const a = k.slice(0, k.indexOf(':')), b0 = k.slice(k.indexOf(':') + 1), b = a === 'ant' ? antId(b0) : b0; k = a + ':' + b; if (a === 'ant' && !rush.kit.CH[b]) return ''; const key = k + p; if (!iconHtml.c[key]) { const q = document.createElement('canvas'); q.width = q.height = p * 2; rush.kit.with(q.getContext('2d'), () => { const x = q.getContext('2d'), art = a === 'ant' ? rush.kit.CH[b].a : a === 'bot' ? crew(b).a : a === 'ch' ? (rush.kit.CH[b] || { a: rush.kit.HERO }).a : rush.hero(), z = p * 2 / (art.sp ? 82 : art.bk ? 88 : 68); x.lineCap = x.lineJoin = 'round'; x.translate(p, p); x.scale(z, z); x.translate(-1, 8); rush.kit.ant(art, .6); }); iconHtml.c[key] = q.toDataURL(); } return '<img alt="" width="' + p + '" height="' + p + '" src="' + iconHtml.c[key] + '">'; }; iconHtml.c = {};
// ── 땅속 일터: 자원 갱도 · 용병 여관 · 훈련장 · 보물 굴(규칙 shared/works.js, 화면 works_ui.js)
let stoneT = 0;
/** 강화석은 지갑 줄에 없으니 받을 때만 잠깐 나와 눈앞에서 올라간다 */
function stoneUp(n) { const el = $('#stone'), to = rushData.stone, from = Math.max(0, to - n), t0 = performance.now(); el.hidden = false; clearTimeout(stoneT); const f = () => { const q = reduced ? 1 : Math.min(1, (performance.now() - t0) / 600); el.innerHTML = icon('gem', 22) + '<b>' + Math.round(from + (to - from) * q).toLocaleString('ko-KR') + '</b>'; if (q < 1) requestAnimationFrame(f); }; f(); stoneT = setTimeout(() => { el.hidden = true; }, 3200); }
const works = createWorks({
  $, $$, esc, modal, close: closeSheet, say, play, reduced, short: U.short, icon: iconHtml, den: () => acc.den, stage: () => rushData.stage, day: dayKey, readonly: () => readonly, open: k => unlocked(k), perMin: () => M.perMin(acc.den, rushData.stage),
  has: id => !!id && (rushData.ch[id] | 0) > 0 && !!rush.kit.CH[id], grade: id => rush.cg(id) | 0, label: id => rush.label(id), owned: () => rushReady ? ownAnts() : [], pool: () => rush.chars.map(c => c.id), duty: id => ({ cut: '베기', boom: '폭발', zap: '번개', coin: '동전', heal: '회복', ice: '얼음', spear: '창', gun: '연사' })[rush.duty(id).role] || '', card: id => { rushData.ch[id] = (rushData.ch[id] | 0) + 1; rush.refresh?.(); },
  gain: (k, n) => { if (k === 'gold') D.gain(acc, n, 'works'); else rushData[k] = (rushData[k] || 0) + n; const b = document.activeElement?.closest?.('button') || $('#roomcard .up') || $('#gob'); refresh(); if (k === 'stone') stoneUp(n); else payFly(b, [k]); },
  save: () => { dirty = true; save(); }, refresh: () => refresh(), fx: (k, t) => field.got(k, t), fort: () => view('fort'),
});
let faces = [], faceKey = '';
function myFace() { const k = rush.dressKey(); if (k === faceKey) return; faceKey = k; delete iconHtml.c['me:44']; faces[0] = iconHtml('me:', 44); $('#face').innerHTML = faces[0]; }
$('#game').addEventListener('keydown', e => { if (e.key.startsWith('Arrow')) { e.preventDefault(); home.by({ ArrowUp: -90, ArrowDown: 90 }[e.key] || 0); } }); $('#fort').addEventListener('keydown', e => { if (e.key === 'PageDown') { e.preventDefault(); view('nest'); } }); $('#game').addEventListener('wheel', e => { e.preventDefault(); home.wheel(e.deltaY); }, { passive: false });
const peerHue = uid => [...uid].reduce((a, c) => a + c.charCodeAt(0), 0) % 3;
function peerList() { return rush.peers(); }
function whoLine() { const on = net.st.status === 'online'; $('#whoat').textContent = on ? (rush.count() + 1) + '명 접속' : net.st.status === 'connecting' ? '광장 연결 중…' : '연습 광장'; }

// ── 전투: 규칙은 0.1초씩, 화면은 매 프레임
// 성 대전: 왼쪽 내 성에서 부대를 보내 오른쪽 상대 가게를 무너뜨린다. 규칙은 shared/duel.js, 그림과 편성은 ./duel.js
const ft = () => acc.den.ft?.du ? acc.den.ft : F.ensure(acc.den);
const ownAnts = () => Object.keys(rushData.ch).filter(id => rush.kit.CH[id]).map(id => ({ id, ...rush.duty(id) })).sort((a, b) => F.antPower(b) - F.antPower(a));
const fortCtx = (slot = ft().du.deck) => ({ atk: D.atkOf(acc.den.up.atk, acc.level), wall: D.wallOf(acc.den.up.wall), hero: rushReady ? JB.heroMul(rushData.job, rushData.stage) : 1, ants: rushReady ? Object.fromEntries(slot.filter(v => v.startsWith('a:') && rushData.ch[v.slice(2)]).map(v => [v.slice(2), rush.duty(v.slice(2))])) : {} });
/** 이번 주 놀이가 성에 주는 변화와, 친구가 보낸 도움 개미를 새 전투에 얹는다 */
function muster(foe) {
  const c = fortCtx(), m = rushReady ? SEA.mods(rushData, Date.now(), 'fort') : {}, r = F.fight(ft(), { ...c, atk: c.atk * (m.dps || 1), wall: c.wall * (m.brick ? 1 + (m.brick - 1) / 2 : 1) }, foe ? foe.lv : undefined, foe || undefined); if (m.hp) { r.eu *= m.hp; r.foe *= m.hp; r.foeMax *= m.hp; }
  const aid = (id, a, nick, role, pw) => r.T.push({ id, v: 'a:' + a, ant: a, nick, role, cd: .5, d: { ...F.ROLE[role] || F.ROLE.cut, r: Math.max(190, (F.ROLE[role] || F.ROLE.cut).r), cd: 1, mend: role === 'heal' ? .006 : 0 }, pw });   // 친구·용병은 성 앞에서 함께 쏜다
  const g = rushReady ? pals.guard() : null, d = g && F.ROLE[g.role]; if (d) aid('guard', g.id, g.nick, g.role, F.antPower(g));
  const pet = rushReady && (rushData.peq || [])[0]; if (pet && rush.kit.PET[pet]) r.T.push({ id: 'pet', v: 'pet', pet, role: 'gun', cd: .9, d: { dps: .45, cd: 1.2, r: 230, air: 1 }, pw: 1 + rush.kit.PET[pet].g * .15 });
  const mc = rushReady ? works.merc() : null; if (mc && rush.kit.CH[mc.id]) aid('merc', mc.id, mc.rank + ' 용병', rush.duty(mc.id).role, mc.pw); return r;
}
let fight = muster(), weak = '', ups = 0;
function newWave(foe) { fight = muster(foe); fort.wave(); musicNow(); }
function happen(evs) {
  const seen = ui.tab === 'den', out = seen && home.showFort();
  for (const e of evs) {
    if (e.type === 'end') { endWave(); continue; }
    if (out) fort.act(e); if (!seen) continue;
    if (e.type === 'spawn' && e.boss) play('boss'); if (e.type === 'kill' && e.boss) play('bosskill');
  }
}
let auto10 = 0, autoN = 0;
function tick() {
  if (readonly || rush.battling()) return;      // 러시 전투 중에는 굴 그림을 쉰다(골드는 시간으로 계속 쌓인다)
  fight.teach = path?.now()?.id === 'bolt' ? 'bolt' : ''; happen(F.step(fight));
  if (++auto10 % 5 === 0 && acc.den.auto) { let n = 0; while (n++ < 4) { const k = M.autoUp(acc, rushData.stage); if (!k) break; if (D.KINDS.includes(k)) bump(k); autoN++; dirty = true; } }
}
const harvest = () => { if (readonly) return 0; const g = M.collect(acc, rushData.stage, Date.now()); if (M.takeSugar(acc.den, rushData)) dirty = true; return g; };
function endWave() {
  if (fight.rival) { const r = fight; newWave(); realm.done(r); dirty = true; save(); cloudSave(); return; }
  const d = acc.den, lost = !fight.win, r = F.settle(ft(), fight), g = harvest(); d.best = Math.max(d.best, d.ft.best, d.ft.du.best); d.hold = d.ft.du.back;      // 옛 기록은 줄지 않는다. hold 는 자동 키우기가 망루·성벽을 먼저 키우게 한다
  if (g && ui.tab === 'den') { field.coin(U.short(g)); play('coin'); }
  if (fight.win && GW.addXp(acc, 3, dayKey())) { if (!rush.battling()) say('레벨 ' + acc.level + '! ' + levelTitle(acc.level)); play('level'); }
  if (fight.win && rushReady) { rush.did('fort'); SEA.record(rushData, 'duel', fight.wave); }
  if (r.boss) {
    const sd = M.seedFor(acc.invest, 'boss', dayKey(), tune().seed);
    if (sd > 0) { if (ui.tab === 'den') { field.seed('+$' + sd); play('seed'); } }
  }
  if (lost) { const why = fort.lost(r.why, fight, r.part); weak = 'wall'; if (ui.tab === 'den' && fortOn() && fst() === 0) say(why.t, 3600); } else { fort.won(r); if (!d.hold) weak = ''; }
  if (r.first) publishDuel(); fort.pilot(r); newWave(); dirty = true; save(); cloudSave();
}
const HIDE = { label: 0, wave: 0, talk: 0, arrow: 0, snow: 0 }, SHOWN = [['label', '방 이름표'], ['wave', '단계 표시'], ['talk', '개미 말풍선'], ['arrow', '업그레이드 화살표'], ['snow', '눈 내림'], ['tag', '전투 중 이름표']];
const buildSkills = () => {}, hud = () => {};
function ctl() { const on = ui.sfx || ui.bgm; $('#sndb').innerHTML = icon(on ? 'son' : 'soff', 26) + '<span>소리 ' + (on ? '켜짐' : '꺼짐') + '</span>'; $('#sndb').setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); $('#eye').innerHTML = icon(ui.clean ? 'eyeoff' : 'eye', 24); $('#eye').setAttribute('aria-pressed', String(!!ui.clean)); $('#eye').setAttribute('aria-label', ui.clean ? '화면 표시 모두 보기' : '화면 깔끔하게 보기'); $('#app').classList.toggle('clean', !!ui.clean); $('#wave').classList.toggle('off', !ui.show.wave); }
function clean(v) { ui.clean = v; saveUi(); ctl(); visitTick(); play('tap'); say(v ? '깔끔하게 볼게요. 눈 단추를 다시 누르면 돌아와요' : '표시를 다시 켰어요'); }
function menu(on) { if (on) $('#toast').hidden = true; $('#menu').hidden = !on; $('#menub').setAttribute('aria-expanded', String(on)); }

// ── 오늘의 방문: 매일 손님(하루 5번)과 특별 손님(하루 3번). 누가 오는지는 예전과 같은 자료로 정하지만, 시세를 열어 볼 필요는 없다
let guest = null, guestAt = Date.now() + 9000, visit = null;
function guestTick() {
  if (!canP('cal')) return;
  if (readonly) return; const L = signals.list(), n = L && D.nextGuest(acc.den, L, dayKey());
  if (guest && (!n || n.t !== guest.sig.t)) guest = null;
  if (!guest && n && Date.now() > guestAt) { guest = { sig: n, sym: n.t, grade: n.g, x: 395 }; visitPaint(); }
}
const sigOf = t => (signals.list() || []).find(s => s.t === t);
function onSignals(d) { if (sigNow === 'bot') sigbot.render();
  const add = M.newSignals(d.signals, ui.known), all = d.signals.filter(s => M.top(s.g)).map(s => s.t); ui.known = all.slice(0, 200);
  ui.visits = [...new Set([...add, ...(ui.visits || [])])].filter(t => all.includes(t)).slice(0, M.VISIT_MAX); saveUi(); visitTick();
}
/** 아직 선물을 안 받은 특별 손님 */
const specials = () => M.visitLeft(acc.den, dayKey()) > 0 ? (ui.visits || []).filter(q => !acc.den.nv.done.includes(q) && sigOf(q)).slice(0, M.visitLeft(acc.den, dayKey())) : [];
function visitTick() {
  const t = canP('cal') && specials()[0]; if (!t) visit = null; else if (!visit || visit.sym !== t) { visit = { sig: sigOf(t), sym: t, x: reduced ? 236 : 395 }; if (!document.hidden && !guideOn('new', 'play')) { play('guest'); } }
  visitPaint();
}
function visitPaint() {
  const n = canP('cal') ? specials().length + (guest ? 1 : 0) : 0, hide = !n || !OPT.nNews || ui.tab !== 'den' || ui.clean || guideOn('new', 'play'); $('#newsig').hidden = hide; $('#t-den').classList.toggle('dot', !!n && ui.tab !== 'den' && !guideOn('new', 'play')); if (hide) return;
  const who = visit?.sym || guest?.sym || specials()[0], key = who + n; if ($('#newsig').dataset.k === key) return; $('#newsig').dataset.k = key;
  $('#newsig').innerHTML = '<button id="nvgo">' + (iconHtml('ant:' + who, 34) || iconHtml('ch:', 34)) + '<span><b>오늘의 방문</b><small>기다리는 손님 ' + n + '명</small></span><strong>선물 보기</strong></button>'; $('#nvgo').onclick = visitSheet;
}
const drop = t => { ui.visits = (ui.visits || []).filter(q => q !== t); saveUi(); };
function visitSheet() {
  play('ok'); const L = specials(), g = guest, row = (sym, n, what, id) => '<div class="vrow"><span class="qi">' + (iconHtml('ant:' + sym, 44) || iconHtml('ch:', 44)) + '</span><div><b>' + esc(n) + '</b><small>' + what + '</small></div><button class="go" ' + id + '>받기</button></div>', nm = t => rush.kit.CH[t] ? rush.label(t) : t;
  modal('오늘의 방문', L.map(t => { const q = M.visitGift(sigOf(t).g, acc.den, rushData.stage); return row(t, nm(t), '특별 손님 · 골드 ' + U.short(q.gold) + ' · 각설탕 ' + q.sugar + ' · 강화석 ' + q.stone, 'data-sp="' + esc(t) + '"'); }).join('')
    + (g ? row(g.sym, nm(g.sym), '매일 손님 · 골드 ' + U.short(M.guestGold(acc.den, rushData.stage)) + ' · 각설탕 ' + M.GUEST_SUGAR, 'data-dg="1"') : '') + (!L.length && !g ? '<p class="mid">지금 기다리는 손님이 없어요. 조금 뒤에 또 놀러 와요.</p>' : '')
    + '<p class="tiny">매일 손님 ' + D.guestDay(acc.den, dayKey()).done.length + '/' + D.GUEST_MAX + ' · 특별 손님 ' + (M.VISIT_MAX - M.visitLeft(acc.den, dayKey())) + '/' + M.VISIT_MAX + '. 시장 화면을 보지 않아도 선물은 똑같아요.</p>');
  $$('#sheet [data-sp]').forEach(b => b.onclick = () => { const t = b.dataset.sp, q = sigOf(t); if (readonly || !q || b.disabled) return; b.disabled = true; const o = M.claimVisit(acc, rushData, t, q.g, dayKey()); drop(t); visit = null; if (o) { play('seed'); field.coin(U.short(o.gold)); say('골드 +' + U.short(o.gold) + ' · 각설탕 +' + o.sugar + ' · 강화석 +' + o.stone); } save(); visitTick(); refresh(); visitSheet(); });
  $$('#sheet [data-dg]').forEach(b => b.onclick = () => { if (readonly || !guest || b.disabled) return; b.disabled = true; const n = M.claimGuest(acc, rushData, guest.sym, dayKey()); guest = null; guestAt = Date.now() + 40000; if (n) { play('seed'); field.coin(U.short(n)); say('골드 +' + U.short(n) + ' · 각설탕 +' + M.GUEST_SUGAR); } save(); guestTick(); visitPaint(); refresh(); visitSheet(); });
}
setInterval(() => { if (!document.hidden && signals.stale(600000)) signals.load(); }, 60000);
let prev = performance.now(), frameN = 0, presAt = 0, stockAt = 0, workAt = 0, workNow = {}, workReady = [], workOff = [];
function loop(now) {
  requestAnimationFrame(loop); if (skipFrame(now, prev)) return;   // 먼저 다음 장면을 예약한다: 한 장면이 틀려도 멈추지 않고, 계속 틀리면 boot.js 가 알아챈다
  const dt = Math.min(.1, (now - prev) / 1000); prev = now; frameN++;
  if (!document.hidden && ui.tab === 'den') {
    if (visit && visit.x > 236) visit.x = Math.max(236, visit.x - dt * 46); home.frame(dt); if (home.showFort()) fort.draw(dt, fight);
    if (home.showNest()) { if (now - workAt > 900) { workAt = now; workNow = works.scene(); workReady = works.ready(); workOff = works.busy(); } const calm = guideOn('new'); field.draw(dt, { calm, guest: visit, show: ui.clean ? HIDE : ui.show, pick: deck.step() > 0, work: workNow, ready: ui.clean ? [] : workReady, off: workOff, can: calm ? [] : Object.keys(X.ROOMS).filter(k => canRoom(k) && (roomLv(k) < 1 || k === rsel || acc.gold > roomCost(k) * 2)) }); }
  }
  if (!document.hidden) {
    if (now - presAt > 500) { presAt = now; net.presence(); }
    if (quoteDirty && now - stockAt > 1000) { stockAt = now; quoteDirty = false; if (!$('#stock').hidden) stock.render(); refresh(); }
  }
}
let logicAt = performance.now(), acc10 = 0, hudN = 0;
setInterval(() => {
  const n = performance.now(), dt = Math.min(2, (n - logicAt) / 1000); logicAt = n; if (document.hidden) return;
  acc10 += dt * (rush.battling() ? 1 : STAM.capSpeed(ui.fspd || 1)); let g = 0; while (acc10 >= D.TICK && g++ < 80) { acc10 -= D.TICK; tick(); }
  hud(); if (++hudN % 5 === 0) { refresh(); boxChip(); } if (hudN % 60 === 0 && harvest()) dirty = true; if (hudN % 20 === 0) { guestTick(); visitTick(); }
}, 50);
let hidAt = 0;
document.addEventListener('visibilitychange', () => { prev = logicAt = performance.now(); if (document.hidden) { save(); hidAt = Date.now(); } else if (hidAt) { if (Date.now() - hidAt > 60000) cloudSeen = 0; hidAt = 0; restReward(); } });

// ── 내 굴: 그림 속 방을 누르거나 아래 단추로 고른다
const SPOTS = WK.ORDER, hp = L => Math.min(50, L * .5).toFixed(1).replace('.0', '') + '%', eff = (k, L) => k === 'atk' ? '+' + hp(L) : k === 'wall' ? '+' + hp(L) : k === 'earn' ? '×' + D.earnOf(L).toFixed(2) : X.roomText(k, L);
$('#rooms').innerHTML = SPOTS.map(k => '<button class="rchip" data-r="' + k + '" id="r-' + k + '">' + icon(k, 26) + '<b></b><small>' + (k === 'hall' ? '전당' : WK.nameOf(k)) + '</small></button>').join('');
$$('.rchip').forEach(b => b.onclick = () => pickRoom(b.dataset.r));
function pickRoom(k) { ui.dv = 'nest'; saveUi(); home.place = 'nest'; viewSync(); rsel = k; field.sel = k; home.room(k); workAt = 0; play('tap'); refresh(); const b = $('#r-' + k); if (b) $('#rooms').scrollTo({ left: b.offsetLeft - 90, behavior: reduced ? 'auto' : 'smooth' }); }
const EXTRA = { camp: ['원정 보내기', () => selectTab('rush', 'dun:trip')], smith: ['장비 강화', () => selectTab('rush', 'gear')], play: ['펫 보기', () => selectTab('rush', 'pet:pet')], hall: ['도감 보기', () => selectTab('rush', 'pet:ant')], lab: ['전직·성장', () => selectTab('rush', 'up:job')] };
$('#nall').onclick = () => { const L = works.all(); if (!L.length) { say('지금은 할 일이 없어요'); return; } modal('할 일을 모두 했어요', '<ul class="nlist">' + L.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul><p class="tiny">갱도와 훈련은 8시간 뒤에 또 받을 수 있어요. 방을 누르면 직접 고를 수도 있어요.</p>'); refresh(); };
function roomHtml(k) {
  let h;
  if (k === 'hall') h = '<span class="ri">' + icon('hall', 34) + '</span><div class="rt"><b>명예의 전당</b><small>모은 종목 개미 ' + Object.keys(rushData.ch).length + ' / ' + rush.chars.length + '</small></div><button class="up can" data-x="hall">도감 보기</button>';
  else if (!roomOpen(k)) h = '<span class="ri">' + icon(k, 34) + '</span><div class="rt"><b>' + WK.nameOf(k) + '</b><small>' + WK.HINT[k] + '</small></div><button class="up" disabled data-x="hall"><span>스테이지 ' + WK.fromOf(k) + '</span><b>에 열려요</b></button>';
  else if (WK.WORKS[k]) { const c = works.card(k); h = '<span class="ri">' + icon(k, 34) + '</span><div class="rt"><b>' + WK.nameOf(k) + '</b><small>' + c.t + '</small>' + (c.more ? '<button class="lnk" data-w="' + c.more[0] + '">' + c.more[1] + ' ›</button>' : '') + '</div><button class="up' + (c.on ? ' can' : '') + '" data-w="' + c.act + '"' + (c.on ? '' : ' disabled') + '><b>' + c.b + '</b>' + (c.sub ? '<span>' + c.sub + '</span>' : '') + '</button>'; }
  else { const R_ = X.ROOMS[k], l = roomLv(k), open = roomOpen(k), c = roomCost(k), can = canRoom(k); h = '<span class="ri">' + icon(k, 34) + '</span><div class="rt"><b>' + R_.n + ' <em>' + (l ? 'Lv.' + l : '') + '</em></b><small>' + (open ? !l ? WK.HINT[k] : R_.t + ' ' + eff(k, l) + ' → <u>' + (roomEnd(k) ? '최고 단계' : eff(k, l + 1)) + '</u>' : '') + '</small>' + (EXTRA[k] && l ? '<button class="lnk" data-x="' + k + '">' + EXTRA[k][0] + ' ›</button>' : '') + '</div><button class="up' + (can ? ' can' : '') + '" data-k="' + k + '"' + (open && !roomFull(k) ? '' : ' disabled') + ' aria-label="' + R_.n + (l ? ' 키우기 ' : ' 짓기 ') + U.short(c) + '골드"><span>' + (roomEnd(k) ? '끝까지' : roomFull(k) ? '한도까지' : l ? '키우기' : '짓기') + '</span><b>' + (roomEnd(k) ? '키웠어요' : roomFull(k) ? '스테이지 ↑' : icon('coin', 15) + U.short(c)) + '</b></button>'; }
  return h;
}
function roomPaint(el, k) { const h = roomHtml(k); if (el.dataset.h === h) return; el.dataset.h = h; el.innerHTML = h; for (const b of el.querySelectorAll('[data-x]')) b.onclick = () => EXTRA[b.dataset.x][1](); for (const b of el.querySelectorAll('[data-w]')) b.onclick = () => { works.act(b.dataset.w); workAt = 0; }; bindUp(el); }
/** 아직 먼 방은 단추 줄에도 내보이지 않는다: 바로 다음에 열릴 하나만 보여 준다 */
const far = k => !roomOpen(k) && !roomLv(k) && WK.nextLock(rushData.stage, lockGate.f) !== k;
function roomCard() {
  roomPaint($('#roomcard'), rsel); if ($('#rlist').hidden) return;
  for (const k of SPOTS) { const el = $('#l-' + k); roomPaint(el, k); el.hidden = far(k); el.classList.toggle('off', !roomOpen(k)); el.classList.toggle('on', rsel === k); el.classList.toggle('need', weak === k); }
}
function grow(k, quiet) {
  if (readonly) { say('다른 탭에서 하는 중이에요'); return false; }
  const c = roomCost(k), l0 = roomLv(k), base = D.KINDS.includes(k); if (!roomOpen(k)) return false; if (roomFull(k)) { if (!quiet) say(roomEnd(k) ? '끝까지 키웠어요' : '스테이지를 올리면 더 키울 수 있어요'); return false; }
  if (!(base ? M.up(acc, k) : M.roomUp(acc, k, rushData.stage))) { if (!quiet) say('골드가 ' + U.short(Math.max(0, c - acc.gold)) + ' 더 필요해요'); return false; }
  if (weak === k) weak = ''; changed(X.ROOMS[k].n + ' ' + roomLv(k) + '단계. ' + X.ROOMS[k].t + ' ' + eff(k, roomLv(k))); if (!l0) { play('jack'); say(X.ROOMS[k].n + ' 완성! ' + X.ROOMS[k].t + ' 효과가 생겼어요'); } else play('up', ups++); field.bump(k); dirty = true; refresh(); return true;
}
function bump(k) { if (ui.tab === 'den') field.bump(k); }
/** 출격 직전에 한 줄로 되짚을 최근 변화 */
function changed(t) { ui.chg = String(t).slice(0, 60); saveUi(); }
// 한 번 누르면 한 번, 누르고 있으면 손을 뗄 때까지 쭉 키운다(점점 빨라진다). 골드가 모자라거나 최고 단계면 저절로 멈춘다
function bindUp(el) {
  const b = el.querySelector('[data-k]'); if (!b) return; const k = b.dataset.k;
  b.addEventListener('pointerdown', e => { if (e.button > 0 || readonly || !roomOpen(k) || roomFull(k) || !roomLv(k)) return; const l0 = roomLv(k); holdStart(() => !roomFull(k) && $('#shade').hidden && ui.tab === 'den' && grow(k, true), () => { const n = roomLv(k) - l0; say(X.ROOMS[k].n + ' +' + n + '단계 · 지금 ' + roomLv(k) + '단계' + (roomFull(k) ? ' (최고)' : acc.gold < roomCost(k) ? ' · 골드를 다 썼어요' : ''), 2200); }); });
  b.onclick = () => { if (heldJust()) return; grow(k); }; b.oncontextmenu = e => e.preventDefault();
}
$('#auto').onclick = () => { if (readonly) return; acc.den.auto = !acc.den.auto; dirty = true; save(); refresh(); autoN = 0; say(acc.den.auto ? '싼 방부터 알아서 키워요. 한 번에 가진 골드의 10%까지만 써요' : '이제 직접 키워요'); };

// ── 성 | 굴 속: 첫 안내가 끝나면 성이 먼저 보인다. 고른 쪽을 기억한다
const fortOn = () => ui.dv !== 'nest' || guideOn('new', 'play', 'won') && canP('fort'), fst = () => $('#app').dataset.deck | 0;
const fort = createDuel({ send: $('#fsend'), den: () => acc.den,
  canvas: $('#fort'), panel: $('#fpan'), tabs: $('#ftab'), cmd: $('#fcmd'), ui, saveUi, reduced, esc, short: U.short, say, play, modal, close: closeSheet, ft, ctx: L => fortCtx(L), fight: () => fight, own: () => rushReady ? ownAnts() : [], kit: () => rush.kit, hero: () => rush.hero(), dressKey: () => rush.dressKey(), art: id => (rush.kit.CH[antId(id)] || {}).a || rush.kit.HERO, label: id => rush.label(id), tag: id => rush.tagName(id), icon: iconHtml, readonly: () => readonly,
  speed: go => { if (go) { ui.fspd = STAM.nextSpeed(ui.fspd || 1); saveUi(); } return STAM.capSpeed(ui.fspd || 1); }, battling: () => rush.battling(), still: () => rush.calm(), save: () => { dirty = true; }, restart: () => { newWave(); fort.clear(); refresh(); }, open: () => canP('fput') ? fst() : 0, taught: () => !!path?.on(), teach: () => path?.now()?.id === 'bolt' ? 'bolt' : '', did: k => did(k), expand: () => { if (fst() === 0) deck.set(1); }, zoom: on => { $('#fzoom').hidden = !on; }, room: k => pickRoom(k), move: { start: e => home.move.start(e), to: e => home.move.to(e), end: e => home.move.end(e) }, wheel: n => home.wheel(n), canEdit: () => !guideOn('new', 'play', 'won'),
});
// 킹덤(땅·세금)과 도전(토너먼트·순위 도전). 성 순위는 기존 순위와 같은 자리 규칙(rooms/ac2n-dl-<기간>)을 쓴다
/** 봇도 함께 겨룬다(shared/botgame.js). 봇 글을 끈 사람에게는 순위에서도 빠진다 */
const BNAME = Object.fromEntries(CREW.map(b => [b.id, b.n])), botRank = by => !botsOn() ? [] : BG.botRows(BNAME, Date.now(), by);
const realm = createRealm({ $, esc, short: U.short, say, play, modal, close: closeSheet, side: $('#rside'), ft, name: () => acc.nick, uid: () => net.st.uid || acc.nick, readonly: () => readonly, online: () => net.st.status === 'online', keys: () => { const K = M.periodKeys(Date.now()); return { d: K.d, w: K.w }; }, perMin: () => M.perMin(acc.den, rushData.stage), known: id => rushReady && !!rush.kit.CH[id], roleOf: id => rush.duty(id).role,
  shopPic: (k, n) => fort.shopPic(k, n, 62), unitPic: (k, p) => k === 'me' ? iconHtml('me:', p) : fort.unitPic(k, p), ctxAll: () => fortCtx(ft().du.deck), save: () => { dirty = true; save(); }, pay: o => { if (o.gold) D.gain(acc, o.gold, 'tax'); if (o.cube) rushData.cube = (rushData.cube || 0) + o.cube; refresh(); }, canShow: () => $('#shade').hidden && ui.tab === 'den' && fortOn() && !rush.battling(),
  begin: foe => { newWave(foe); fort.clear(); if (!fortOn()) view('fort'); deck.set(0); refresh(); }, readRank: k => net.st.status === 'online' ? net.readBoardRank('dl', M.periodKeys(Date.now())[k]) : Promise.reject(new Error('off')), publish: () => publishDuel(true), bots: by => botRank(by), pals: () => pals.friendsOf(), botProf: t => social.open(typeof t === 'string' ? { bot: t } : t) });
// 성과 굴을 한 세상으로 잇는다. 손을 떼어 다른 쪽에 멈추면 아래 판도 그쪽 것으로 바뀐다
const home = createHome({ scene: $('#scene'), top: $('#fort'), bot: $('#game'), nest: field, reduced, lip: LIP, locked: () => guideOn('new', 'play', 'won'), settle: p => { if (ui.dv !== p && !guideOn('new', 'play', 'won')) { ui.dv = p; if (p === 'nest') $('#fview [data-v=nest]').classList.remove('new'); ui[p === 'fort' ? 'fstep' : 'dstep'] = 0; saveUi(); viewSync(); refresh(); } } });
let viewNow = '';
function viewSync() {
  const v = fortOn() ? 'fort' : 'nest', g = guideOn('new', 'play', 'won') || !canP('fort'); $('#fview').hidden = g; $('#fcmd').hidden = $('#fsend').hidden = g || v !== 'fort'; if (v === viewNow) return; viewNow = v; if (rushReady) musicNow(); $('#app').dataset.dv = v; const on = v === 'fort';
$('#fcmd').hidden = $('#fpan').hidden = $('#ftab').hidden = !on; $('#fzoom').hidden = true; $$('#fview button').forEach(b => { b.hidden = (b.dataset.v === 'fort') === on; }); fort.reset(); deck.view();
}
/** 'fort' 는 성, 'nest' 는 땅속으로 화면을 옮긴다. at 이 참이면 미끄러지지 않고 바로 */
function view(v, at) { v = v === 'nest' ? 'nest' : 'fort'; if (ui.dv !== v) { ui.dv = v; ui[v === 'fort' ? 'fstep' : 'dstep'] = 0; saveUi(); } home.place = v; if (v === 'nest') $('#fview [data-v=nest]').classList.remove('new'); viewSync(); refresh(); home.view(v, at); }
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
  const room = () => spanOf() - $('.hdl').offsetHeight - 14, max = () => Math.max(60, room() - Math.min(100, room() * .2)), one = () => fortOn() ? Math.max(132, Math.min(300, spanOf() * .4 - $('.hdl').offsetHeight - 8)) : mid.hidden ? 140 : mid.scrollHeight;
  function kind(full) { if (fortOn()) { list.hidden = mid.hidden = true; return; } if (mid.hidden && list.hidden) list.hidden = !!full; if (list.hidden === !full) return; list.hidden = !full; mid.hidden = full; if (full) { roomCard(); const el = $('#l-' + rsel); list.scrollTop = Math.max(0, el.offsetTop - 50); } }
  function put(v) { h = lim(v, 0, max()); body.style.height = h + 'px'; }
  function set(s, quiet) {
    if (s !== step && step !== 2) prev = step; step = s; if (ui[key()] !== s) { ui[key()] = s; saveUi(); } $('#app').dataset.deck = s; const w = wideView(); if (!mid.hidden && mid.scrollHeight) base = one(); kind(s === 2); body.classList.toggle('mv', !quiet && !reduced && !w); if (w) body.style.height = ''; else put(s === 0 ? 0 : s === 1 ? one() : Math.max(base + 50, room() * ui.dh));
    grip.setAttribute('aria-expanded', String(s > 0)); grip.setAttribute('aria-label', s ? '방 접기. 끌어서 크기 조절' : '방 보기'); const fo = fortOn(); $('#gript').textContent = fo ? s ? '부대 꾸리기' : '부대 편성 · 강화' : s ? '방 접기' : '방 보기'; if (fo) grip.setAttribute('aria-label', s ? '부대 꾸리기 접기. 끌어서 크기 조절' : '부대 편성과 강화 열기'); $('#dall').textContent = fo ? '접기' : s === 2 ? '한 방만' : '전체'; $('#dall').setAttribute('aria-label', fo ? '성 꾸리기 접기' : s === 2 ? '한 방만 보기' : '모든 방 한꺼번에 보기'); body.inert = s === 0;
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
  const key = () => ui.plz !== 'chat' ? 'pb' : 'ph', keep = () => { ui[key()] = h / Math.max(1, max()); saveUi(); }, busy = dragBar($('#phdl'), { start: () => $('#deck').getBoundingClientRect().height, move: v => put(v), end: v => { if (Math.abs(v) > 60) put(h + v); keep(); if (ui.plz === 'chat') $('#feed').scrollTop = $('#feed').scrollHeight; } });
  $('#pall').onclick = () => { put(h > max() * .8 ? max() * .5 : max()); keep(); play('tap'); };
  return { full: () => ui.tab === 'plaza' && h > max() * .8, small: () => $('#pall').onclick(), fit: () => { if (!busy() && ui.tab === 'plaza' && !wideView()) put(max() * ui[key()]); }, put: f => { put(max() * f); keep(); }, get h() { return h; } };
})();

// ── 지갑 숫자: 받으면 눈앞에서 올라간다. 저장은 받는 즉시 끝나 있고, '받기'를 누르기 전에는 숫자만 기다린다(창을 그냥 닫아도 잃지 않는다)
const shown = { gold: null, sugar: null }, hold = { gold: 0, sugar: 0 }; let purseR = 0, purseT = 0;
const purseOf = k => k === 'gold' ? acc.gold : rushData.sugar, purseTxt = (k, v) => k === 'gold' ? U.short(v) : Math.round(v).toLocaleString('ko-KR');
function purse() {
  cancelAnimationFrame(purseR); const now = performance.now(), dt = Math.min(.1, (now - purseT) / 1000); purseT = now; let more = false;
  for (const k of ['gold', 'sugar']) { const to = Math.max(0, purseOf(k) - hold[k]), a = shown[k], d = a == null ? 0 : to - a; shown[k] = a == null || reduced || d < 0 || Math.abs(d) < 1 ? to : Math.min(to, a + Math.max(1, d * Math.min(1, dt * 5))); if (shown[k] !== to) more = true; const t = purseTxt(k, shown[k]), el = $('#' + k); if (el.dataset.t !== t) { el.dataset.t = t; if (!el.firstElementChild) el.innerHTML = (k === 'gold' ? icon('coin', 22) : SUGAR) + '<b></b>'; el.querySelector('b').textContent = t; } el.classList.toggle('rise', more && d > 0); }
  if (more) purseR = requestAnimationFrame(purse);
}
/** 받은 것이 단추에서 지갑으로 날아간다 */
function payFly(from, what) {
  for (const k of what) { const a = from.getBoundingClientRect(), b = $('#' + k).getBoundingClientRect(); if (!reduced && b.width) for (let i = 0; i < 7; i++) { const e = document.createElement('i'); e.className = 'fly'; e.innerHTML = k === 'gold' ? icon('coin', 22) : SUGAR; document.body.append(e); const x = a.left + a.width / 2 - 11, y = a.top + a.height / 2 - 11; e.animate([{ transform: `translate(${x}px,${y}px) scale(.6)`, opacity: 0 }, { transform: `translate(${x + (Math.random() - .5) * 120}px,${y - 30 - Math.random() * 50}px) scale(1.1)`, opacity: 1, offset: .35 }, { transform: `translate(${b.left + 8}px,${b.top + 8}px) scale(.8)`, opacity: .9 }], { duration: 620 + i * 60, easing: 'ease-in' }).onfinish = () => e.remove(); } }
  setTimeout(() => { hold.gold = hold.sugar = 0; refresh(); play('coin'); }, reduced ? 0 : 520);
}
/** 스테이지가 올라 새 방이 열리면 한 번만, 한 줄로 알려 준다 */
function newRoom() {
  if (ui.wk == null) { ui.wk = rushData.stage; saveUi(); return; } if (rushData.stage <= ui.wk || guideOn('new', 'play', 'won') || !$('#shade').hidden || rush.battling()) return;
  const L = SPOTS.filter(k => unlocked(k) && WK.fromOf(k) > ui.wk), k = L[L.length - 1]; ui.wk = rushData.stage; saveUi(); if (!k) return; $('#fview [data-v=nest]').classList.add('new'); say('땅속에 새 방이 열렸어요 · ' + WK.nameOf(k) + '. ' + WK.HINT[k], 4200); $('#toast').style.top = $('#top').offsetHeight + 62 + 'px'; play('level');
}
function refresh() {
  const d = acc.den, on = acc.level < GW.LV_MAX;
  $('#nickv').textContent = acc.nick; $('#lvv').textContent = 'Lv.' + acc.level + (innerWidth < 375 ? '' : ' ' + (rushData.ttl || levelTitle(acc.level))); $('#xpb').style.width = (on ? acc.xp / GW.xpNeed(acc.level) * 100 : 100) + '%';
  purse(); { const f = ui.tab === 'plaza' || ui.tab === 'rush'; $('#sugar').hidden = ui.tab === 'signal' || guideOn('new'); $('#seed').hidden = f || (ui.tab === 'den' && innerWidth < 700); }
  myFace(); $('#seed').setAttribute('aria-label', '모의 달러. 누르면 모의투자로 가요'); $('#seed').innerHTML = icon('usd', 22) + '<b>$' + Math.floor(Number(BigInt(S3.mark3x(acc.invest.book, quotes.live, USD_F).equity) / 10000n) / 100).toLocaleString('en-US') + '</b><small>모의투자 →</small>';
  if (ui.tab !== 'den') return;
  const boss = fight.boss, w = fight.wave; viewSync(); fort.paint(); if (rushReady) { if (realm.tick()) dirty = true; realm.sync(fortOn() && canP('fort') && !guideOn('new', 'play', 'won') && !path?.on()); }
  $('#wtx').textContent = fight.rival ? '도전 · 성 ' + w + '단계' : w + '단계' + (fight.drill ? ' · 몸풀기' : boss ? ' · 대장' : ''); $('#pmv').textContent = '1분에 +' + U.short(M.perMin(d, rushData.stage)); $('#pms').textContent = '쉬어도 ' + Math.floor(X.restCap(d.rx.farm)) + '시간 쌓여요'; $('#gos').textContent = guideOn('new') ? '첫 러시 시작' : '러시 ' + rushData.sel + '단계'; $('#firstl').hidden = !guideOn('new'); $('#app').dataset.guide = guideOn('new') ? 'new' : '';
  const rd = rushReady ? works.ready() : []; newRoom(); $('#fview [data-v=nest]').classList.toggle('dot', !!rd.length && !guideOn('new', 'play', 'won')); { const b = $('#nall'), on = !!rd.length && !fortOn() && !path?.on() && !ui.clean && !guideOn('new', 'play', 'won'); b.hidden = !on; if (on) b.innerHTML = '할 일 <b>' + rd.length + '</b> 모두 하기'; }
  for (const k of SPOTS) { const b = $('#r-' + k), hall = k === 'hall' || !!WK.WORKS[k], l = hall ? 0 : roomLv(k), open = roomOpen(k); b.hidden = far(k); b.classList.toggle('go', rd.includes(k)); b.querySelector('b').textContent = hall ? '' : l || (open ? '' : ''); b.classList.toggle('lv', !!l); b.classList.toggle('on', rsel === k); b.classList.toggle('off', !open); b.classList.toggle('new', !hall && open && !l); b.classList.toggle('can', !hall && canRoom(k)); b.classList.toggle('need', weak === k); b.setAttribute('aria-label', WK.nameOf(k) + (l ? ' ' + l + '단계' : open ? '' : ' 잠김')); }
  if (!fortOn()) roomCard();
  $('#auto').setAttribute('aria-checked', String(d.auto)); $('#auto').setAttribute('aria-label', '자동 키우기'); $('#auto').textContent = d.auto ? '자동 켜짐' + (autoN ? ' +' + autoN : '') : '자동 꺼짐';
  $('#wsub').textContent = fight.rival ? (fight.rival.bot ? '봇' : '순위 도전') : fight.drill ? d.ft.du.back + '번 남았어요' : weak && !fortOn() ? '성벽을 키워요!' : F.TOWN[fight.plan.chap].n;
}

// ── 보상
/** 돌아왔을 때: 쉬는 동안 번 것과 상자를 한 화면에서 한꺼번에 받고, 바로 재탕으로 이어 간다 */
function restReward() {
  if (readonly || rush.battling()) return; const o = M.takeRest(acc, rushData, Date.now()); if (!o || !o.gold) { harvest(); return; } why('쉬는 보상');
  save(); hold.gold = o.gold; hold.sugar = o.sugar || 0; refresh();
  const h = Math.floor(o.sec / 3600), m = Math.floor(o.sec % 3600 / 60), bx = rush.box(), box = bx.ok && bx.i >= 0 && canP('rush');
  modal('쉬는 동안 개미가 일했어요', '<div class="big">' + icon('coin', 40) + '<b>+' + U.short(o.gold) + '</b></div><p class="mid">' + (h ? h + '시간 ' : '') + m + '분 동안 번 골드예요.' + (o.sugar ? ' 각설탕도 ' + o.sugar + '개 모았어요.' : '') + (o.used < o.sec ? ' 한 번에 최대 ' + Math.floor(o.cap) + '시간까지 쌓여요. 버섯 농장을 키우면 늘어나요.' : '') + '</p>' + (box ? '<div class="rbx">' + ricon('box:' + bx.i, 64) + '<p><b>' + GW.BOX[bx.i].n + '도 도착했어요</b><small>열면 골드와 각설탕이 최대 10배</small></p></div>' : '') + '<button class="go wide" id="okb">' + (box ? '받고 상자 열기' : '받기') + '</button>'); const n0 = $('#heading');
  $('#okb').onclick = () => { payFly($('#okb'), o.sugar ? ['gold', 'sugar'] : ['gold']); closeSheet(); if (!box) say('골드 +' + U.short(o.gold) + (o.sugar ? ' · 각설탕 +' + o.sugar : '') + ' 받았어요'); if (box) setTimeout(boxSheet, reduced ? 0 : 650); };
  const w = setInterval(() => { if ($('#heading') === n0 && !$('#shade').hidden) return; clearInterval(w); if (hold.gold || hold.sugar) setTimeout(() => { hold.gold = hold.sugar = 0; refresh(); }, 900); }, 400);   // 단추 대신 닫기를 눌러도 숫자는 올라간다
}
/** 쉬는 상자를 내 성에서 열기. 내용과 확률은 러시 화면과 같은 규칙(shared/grow.js)이다 */
function boxSheet() {
  if (readonly || rush.battling()) return; why('쉬는 상자'); const r = rush.boxOpen(); if (!r) return; save(); play(r.m > 1 ? 'jack' : 'ok'); refresh(); const n = Math.floor(rush.energy().n / GW.SWEEP.en), st = rush.sweepTop();
  modal(GW.BOX[r.i].n + '를 열었어요', '<div class="bxo">' + ricon('box:' + r.i, 84) + (r.m > 1 ? '<b class="bxm">골드·각설탕 ×' + r.m + '!</b>' : '') + '</div><div class="prw">' + r.rw.map(q => '<span>' + ricon(q[0], 26) + '<b' + (q[2] ? ' style="color:' + q[2] + '"' : '') + '>' + esc(q[1]) + '</b></span>').join('') + '</div><p class="tiny">불어날 확률 ' + GW.odds(GW.LUCK, k => '×' + k) + '. 상자는 1·3·6시간마다 커져요.</p>' + (n > 0 && st > 0 && canP('rush') ? '<button class="go wide" id="bxs">번개로 ' + st + '단계 재탕하기 · ' + n + '번</button>' : '') + '<button class="' + (n > 0 ? 'sub' : 'go') + ' wide" id="bxk">좋아요</button>');
  $('#bxk').onclick = closeSheet; if ($('#bxs')) $('#bxs').onclick = () => { closeSheet(); selectTab('rush', 'swp'); }; boxChip();
}
function boxChip() { const e = $('#bxd'); if (!e) return; const b = rushReady && !readonly && ui.tab === 'den' ? rush.box() : null, on = !!b && b.ok && b.i >= 0 && !guideOn('new', 'play', 'won'); e.hidden = !on; if (on && e.dataset.i !== String(b.i)) { e.dataset.i = b.i; e.innerHTML = ricon('box:' + b.i, 34) + '<b>열기</b>'; e.setAttribute('aria-label', GW.BOX[b.i].n + ' 열기'); } }
$('#bxd').onclick = () => boxSheet();
const gifts = createGifts({ $, $$, modal: (t, b) => modal(t, b), sugarIcon: w => SUGAR.replace(/width="\d+" height="\d+"/, 'width="' + w + '" height="' + w + '"'), g: () => rushData.gf, unit: () => rush.unit(), mis: () => rush.missN(), short: n => U.short(n), say, play, readonly: () => readonly || !rushReady,
  pay: (s, g) => { why('선물함'); rushData.sugar += s; if (g > 0) D.gain(acc, g, 'gift'); }, dot: () => badge(), done: () => { save(); refresh(); badge(); }, free: () => $('#shade').hidden && !rush.battling() && !document.hidden && !guideOn('new', 'play', 'won'),
  attend: {
    html: () => { const a = acc.den.att, done = a.d === dayKey(), nextN = done ? a.n : a.n % 7 + 1; return '<div class="days">' + [1, 2, 3, 4, 5, 6, 7].map(n => '<div class="' + (n < nextN || (done && n === nextN) ? 'got' : n === nextN ? 'now' : '') + '"><small>' + n + '일째</small>' + SUGAR + '<b>' + M.LOGIN[n - 1] + '</b><small>+' + U.short(M.attendGold(acc.den, rushData.stage, n)) + ' G</small></div>').join('') + '</div><p class="mid">하루 빠져도 이어져요.</p><button class="go wide" id="attb" ' + (done ? 'disabled' : '') + '>' + (done ? '오늘은 받았어요' : '오늘 보상 받기') + '</button>'; },
    bind: again => { $('#attb').onclick = () => { if (readonly) return; const r = M.attend(acc, rushData, dayKey()); if (!r) return; const usd = M.seedFor(acc.invest, 'attend', dayKey(), tune().seed); rush.stat('days', 1); save(); play('jack'); refresh(); badge(); again(); say('출석 ' + r.day + '일째 · 각설탕 +' + r.sugar + ' · 골드 +' + U.short(r.gold) + (usd ? ' · $' + usd : '')); }; }
  } });
const attendSheet = () => gifts.open();
setInterval(() => { if (!document.hidden && rushReady && !readonly) { gifts.tick(10); dirty = true; } }, 10000);
// 이벤트 창은 들어온 직후(또는 5분 넘게 비웠다 돌아온 직후)에만 한 번. 놀던 도중에는 띄우지 않고 메뉴의 빨간 점으로만 알린다
let greetN = 0, awayAt = 0, busyAt = 0; const greetGo = () => { if (OFFLINE || LOCAL ? !params.has('gift') : false) return; greetN = 25; busyAt = 0; };
addEventListener('pointerdown', e => { if ($('#shade').hidden && !e.target.closest?.('#shade')) busyAt = 1; }, true);
document.addEventListener('visibilitychange', () => { if (document.hidden) awayAt = Date.now(); else if (awayAt && Date.now() - awayAt > 3e5) greetGo(); });
setInterval(() => { if (greetN > 0 && rushReady && !document.hidden) { greetN--; if (busyAt) greetN = 0; else if (canP('cal') && gifts.greet()) greetN = 0; } }, 800); greetGo();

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
let dlAt = 0, rsN = 0;
/** 성 대전 순위: 전체 방에는 가장 멀리 간 단계와 부대 한 줄, 이번 주 방에는 승점 */
async function publishDuel(force) { if (readonly || acc.adm || net.st.status !== 'online' || !rushReady || (!force && Date.now() - dlAt < 300000)) return; const K = M.periodKeys(Date.now()), q = realm.row(), b = { nick: pubNick(), title: rushData.ttl || levelTitle(acc.level) }; if (q.best < 4) return; dlAt = Date.now(); await Promise.all([net.putBoardRank('dl', K.a, { ...b, pts: q.best, gr: q.gr }), q.p > 0 ? net.putBoardRank('dl', K.w, { ...b, pts: q.p, stv: q.best, gr: q.log }) : null].map(p => p?.catch?.(() => {}))); }
async function rankSheet(kind) {
  if (kind === 'rush' || kind === 'iv') rkKind = kind;
  const inv = rkKind === 'iv', what = inv ? '모의투자 수익률 순서예요. 받은 달러는 빼고 계산해서 늦게 시작해도 불리하지 않아요.' : rkPer === 'd' ? '오늘 물리친 악재 수예요.' : '러시에서 가장 멀리 간 스테이지예요.';
  modal('순위', '<div class="rtabs two"><button data-k="rush" class="' + (inv ? '' : 'on') + '">러시</button><button data-k="iv" class="' + (inv ? 'on' : '') + '">모의투자</button></div><div class="rtabs">' + M.PERIODS.map(([k, n]) => '<button data-p="' + k + '" class="' + (k === rkPer ? 'on' : '') + '">' + n + '</button>').join('') + '</div><p class="mid">' + what + '</p><div id="rk"><p class="mid">불러오는 중…</p></div>');
  $$('.rtabs [data-k]').forEach(b => b.onclick = () => rankSheet(b.dataset.k)); $$('.rtabs [data-p]').forEach(b => b.onclick = () => { rkPer = b.dataset.p; rankSheet(); });
  const box = $('#rk'), mk = inv ? M.rankMarks(acc.invest, stock.summary().equity, Date.now())[rkPer] : null, bpT = v => '<b class="' + (v > 0 ? 'up-c' : v < 0 ? 'dn' : '') + '">' + (v > 0 ? '+' : '') + (v / 100).toFixed(2) + '%</b>';
  if (net.st.status !== 'online') { box.innerHTML = (inv ? '<div class="rank me"><b>-</b><span>내 수익률</span>' + bpT(mk.bp) + '</div>' : '') + '<p class="mid">서버에 연결되면 순위가 보여요.</p>'; return; }
  try {
    if (inv) await publishInvest(true); else { publishDen(true); await publishRush(); } await new Promise(r => setTimeout(r, 300));
    const K = M.periodKeys(Date.now()), bz = inv ? [] : botRank(rkPer === 'd' ? 'kills' : 'st'), l = inv ? (await net.readBoardRank('iv', K[rkPer])).sort((a, b) => b.stv - a.stv) : rkPer === 'w' ? await net.readDen() : (await net.readBoardRank('rs', K[rkPer])).filter(r => r.pts > 0).sort((a, b) => b.pts - a.pts); if (bz.length) { l.push(...bz); l.sort((a, b) => b.pts - a.pts); } if ($('#rk') !== box) return;
    const mine = l.findIndex(r => r.me), row = (r, i) => '<div class="rank' + (r.me ? ' me' : '') + '"' + (r.bot ? ' data-pb="' + r.id + '"' : r.uid ? ' data-pu="' + esc(r.uid) + '" data-nk="' + esc(r.nick) + '"' : '') + '><b>' + (i + 1) + '</b><span>' + (r.bot ? '<i class="bt">봇</i> ' : '') + (!inv && rkPer !== 'd' && r.pts > TRI.LAST ? '👑 ' : '') + esc(r.nick) + ' <small>' + (r.bot ? BG.mindOf(r.id).a[0] + ' · ' + BG.PLAY[BG.SOUL[r.id][0]] : esc(r.title)) + '</small></span>' + (inv ? bpT(r.stv) : '<b>' + r.pts.toLocaleString('ko-KR') + (rkPer === 'd' ? '마리' : '스테이지') + '</b>') + '</div>';
    box.innerHTML = (inv && !acc.invest.rankOptIn ? '<div class="rank me"><b>-</b><span>내 수익률 <small>아직 나만 보여요</small></span>' + bpT(mk.bp) + '</div><button id="optin" class="go wide">이름과 수익률을 순위에 올리기</button>' : '') + (l.map((r, i) => i < 50 || bz.length && !r.bot && i < 144 ? row(r, i) : '').join('') || '<p class="mid">첫 번째 주인공이 되어 보세요.</p>') + (mine >= (bz.length ? 144 : 50) ? row(l[mine], mine) : '') + (inv && acc.invest.rankOptIn ? (acc.invest.book.trades > 0 ? '' : '<p class="mid">한 번이라도 사고팔면 순위에 올라가요.</p>') + '<button id="optout" class="sub wide">순위에서 내리기</button>' : '') + (acc.adm ? '<p class="mid">' + (acc.adm === 2 ? '다른 곳에서 만든 세이브를 가져온 기록이라' : '방장 시험 도구를 쓴 계정이라') + ' 순위에 올라가지 않아요.</p>' : '') + '<p class="tiny">각자 기기에서 계산한 기록이라 참고용이에요.</p>';
    $$('#rk [data-pb]').forEach(q => q.onclick = () => social.open({ bot: q.dataset.pb })); $$('#rk [data-pu]').forEach(q => q.onclick = () => social.open({ uid: q.dataset.pu, nick: q.dataset.nk })); if ($('#optin')) $('#optin').onclick = () => { acc.invest.rankOptIn = true; save(); rankSheet(); }; if ($('#optout')) $('#optout').onclick = async () => { acc.invest.rankOptIn = false; save(); await Promise.all(Object.values(K).map(k => net.dropBoardRank('iv', k).catch(() => {}))); say('순위에서 내렸어요'); rankSheet(); };
  } catch { if ($('#rk') === box) box.innerHTML = '<p class="mid">순위를 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.</p>'; }
}
$('#rankbtn').onclick = () => rankSheet('iv');

// ── 방장: 조절값·공지·제재를 모두가 받아 쓰고, 방장 화면은 설정 맨 아래에서 연다
let noteAt = 0, kicked = false, muteAt = 0, hideKey = '';
const tune = () => tuneNow(net.board?.()?.cfg?.ac2m), hcfg = () => net.board?.()?.cfg?.ac2m || {}, muted = uid => !!banOf(net.board?.(), uid);
/** 빠르기 위 끝: 보통 1.5배. 방장이 모두에게 풀면(cfg.fast) 2배·3배, 방장 자신은 언제나 3배까지 */
function speedTop() { const f = +hcfg().fast, v = admin.isHost() ? 3 : f === 2 || f === 3 ? f : 1.5; if (v !== speedTop.v) { speedTop.v = v; STAM.setTop(v); rush.speedUI?.(); } }
function onBoard() {
  speedTop(); notDot();
  M.setDenX(tune().den); const c = hcfg(), n = c.note, b = banOf(net.board(), net.st.uid), bw = net.st.uid && net.board?.()?.ban?.[id8(net.st.uid)], bn = b || (bw?.w && Date.now() - bw.ts < 6048e5 ? bw : null);   // 경고는 글쓰기를 막지 않고, 7일 안에 들어오면 꼭 보인다
  if (n?.t && n.ts > (ui.noteSeen || 0) && n.ts !== noteAt && !rush.battling() && $('#shade').hidden) { noteAt = n.ts; ui.noteSeen = n.ts; saveUi(); const l = linkOf(n); modal('방장 공지', '<p class="gsay">' + esc(String(n.t).slice(0, 300)) + '</p>' + (l ? '<a class="sub wide nlk" target="_blank" rel="noopener noreferrer" href="' + esc(l.u) + '">' + esc(l.b) + ' ↗</a>' : '') + '<button class="go wide" id="nok">확인</button>'); $('#nok').onclick = closeSheet; }
  GD.setMore(badOf(c)); { const h = $('#hih'), t = String(c.hi || '').slice(0, 60); if (h && h.textContent !== t) { h.textContent = t; h.hidden = !t; } } mailIn(c);
  if (b?.m === 'kick' && !kicked) { kicked = true; modal('잠시 쉬어 가요', '<p>방장이 ' + Math.ceil((b.u - Date.now()) / 60000) + '분 동안 입장을 막았어요. 기록은 그대로 남아 있어요.</p>'); selectTab('den'); }
  // 제재는 까닭과 끝나는 시각, 이의를 말할 곳을 함께 보여 준다
  if (bn?.m === 'mute' && bn.ts !== muteAt && bn.ts !== ui.muteSeen && !rush.battling() && $('#shade').hidden) { muteAt = ui.muteSeen = bn.ts; saveUi(); modal(bn.w ? '경고를 받았어요' : '잠시 글을 쓸 수 없어요', '<p>' + (bn.y ? '까닭: ' + esc(String(bn.y).slice(0, 20)) + '<br>' : '') + (bn.w ? '다음에는 글쓰기가 멈출 수 있어요.' : new Date(bn.u).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + '에 풀려요. 게임과 기록은 그대로예요.') + '</p><button class="sub wide" id="mtT">잘못된 것 같아요</button><button class="go wide" id="mtO">확인</button>'); $('#mtO').onclick = closeSheet; $('#mtT').onclick = tellSheet; }
  { const k = Object.keys(c.hide || {}).join() + (c.bots === false ? 'x' : ''); if (k !== hideKey) { hideKey = k; for (const e of $$('#feed .msg')) if (e.dataset.id && c.hide?.[e.dataset.id]) e.remove(); board.render(); } }
  $('#t-plaza').classList.toggle('off', !!b && b.m === 'kick'); { const e = eventOf(c), L = $('#lockn'); L.hidden = !c.lock && !e; L.classList.toggle('ev', !c.lock && !!e); L.textContent = c.lock ? String(c.lockT || '점검 중이에요. 기록은 안전해요').slice(0, 40) : e ? e.n + ' 이벤트 · ' + leftOf(e.u - Date.now()) + ' 남음' : ''; if (e && ui.evSeen !== e.u && !rush.battling()) { ui.evSeen = e.u; saveUi(); say('방장 이벤트가 열렸어요: ' + e.n, 4000); } }
}
/** 전체 선물: 한 기록에 한 번. 받은 번호를 기록에 남겨 다른 기기에서 또 받지 않는다 */
function mailIn(c) { if (readonly || rush.battling() || !$('#shade').hidden || guideOn('new')) return; const m = mailOf(c, acc.mails || []); if (!m) return; why('전체 선물'); acc.mails = [...(acc.mails || []), m.id].slice(-20); if (m.k === 'gold') D.gain(acc, m.n, 'gift'); else if (m.k === 'usd') M.giftSeed(acc.invest, m.n); else rushData[m.k] = (rushData[m.k] || 0) + m.n; save(); refresh(); play('jack'); modal('선물이 왔어요!', '<div class="gmail"><i aria-hidden="true">🎁</i><b>' + MAIL[m.k][0] + ' ' + m.n.toLocaleString('ko-KR') + '</b><p>' + esc(m.t || '방장이 모두에게 보낸 선물이에요.') + '</p></div><button class="go wide" id="nok">고마워요!</button>'); $('#nok').onclick = closeSheet; }
setInterval(() => { if (!document.hidden && net.board?.()) onBoard(); }, 5000);   // 전투 중이거나 창이 열려 있어 못 본 공지·경고를 다시 확인한다
/** 다른 사람에게 보이는 이름. 저장된 이름은 그대로 두고, 운영자처럼 보이거나 거친 이름만 바꿔 내보낸다 */
const pubNick = () => GD.checkNick(acc.nick, admin.isHost()) ? '개미' + String([...String(net.st.uid || 'x')].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 9000 + 1000) : acc.nick;
/** 방장이 나에게만 보낸 선물. 기록에 적고 저장한 뒤에만 서버에서 지운다: 못 받는 창이면 그대로 둔다. 받은 번호를 남겨 두 번 받지 않는다 */
function onGrant(v) {
  if (readonly || frozen || overtaken()) return false; const L = [v, ...(Array.isArray(v.more) ? v.more : Object.values(v.more || {}))], got = []; acc.gids = Array.isArray(acc.gids) ? acc.gids : [];
  for (const g of L) { const k = String(g?.note || '').replace(/^ac2:/, ''), n = Math.floor(+g?.pts || 0), id = String(g?.ts || ''); if (!/^ac2:/.test(g?.note || '') || !(n > 0) || acc.gids.includes(id)) continue; why('방장 선물'); if (k === 'gold') D.gain(acc, n, 'gift'); else if (k === 'usd') M.giftSeed(acc.invest, n); else if (['sugar', 'stone', 'cube'].includes(k)) rushData[k] = (rushData[k] || 0) + n; else continue; acc.gids = [...acc.gids, id].slice(-30); got.push(admin.GIFT[k][0] + ' +' + n.toLocaleString('ko-KR')); }
  const e = save(); if (e) return false; if (got.length) { refresh(); play('jack'); say('방장 선물이 왔어요! ' + got.join(' · ')); } return true;
}
const useTest = f => () => { if (readonly) return; if (!acc.adm) { acc.adm = 1; } why('시험 도구'); f(); save(); refresh(); rush.refresh?.(); play('ok'); say('적용했어요'); };
const admin = createAdmin({ ranks: async () => { const [a, b] = await Promise.all([net.readBoardRank('rs', 'all').catch(() => []), net.readBoardRank('dl', 'all').catch(() => [])]); return [...a.map(r => ({ uid: r.uid, nick: r.nick, st: r.pts, ts: r.ts })), ...b.map(r => ({ uid: r.uid, nick: r.nick, w: r.pts, ts: r.ts }))]; }, $, $$, esc, modal, closeSheet, say, net, play, store: { get: k => { try { return raw.getItem(k); } catch { return ''; } }, set: (k, v) => { try { v ? raw.setItem(k, v) : raw.removeItem(k); } catch { /* 저장 막힘 */ } } },
  test: [['스테이지 +1', useTest(() => { rushData.stage++; rushData.sel = rushData.stage; })], ['스테이지 +10', useTest(() => { rushData.stage += 10; rushData.sel = rushData.stage; })], ['스테이지 1로', useTest(() => { rushData.stage = rushData.sel = 1; })], ['골드 ×10', useTest(() => D.gain(acc, Math.max(1000, acc.gold * 9), 'test'))], ['각설탕 +5,000', useTest(() => { rushData.sugar += 5000; })], ['강화석 +500', useTest(() => { rushData.stone = (rushData.stone || 0) + 500; })], ['큐브 +50', useTest(() => { rushData.cube = (rushData.cube || 0) + 50; })], ['달러 +$10,000', useTest(() => M.giftSeed(acc.invest, 10000))], ['던전 횟수 채우기', useTest(() => { rushData.dun.n = {}; if (rushData.raid) rushData.raid.n = 0; })], ['굴 방 모두 +5', useTest(() => { for (const k of D.KINDS) acc.den.up[k] += 5; for (const k of X.RX) acc.den.rx[k] = Math.min(X.ROOM_MAX, (acc.den.rx[k] || 0) + 5); buildSkills(); })]] });

// ── 채널·초대·설정
const LINKS = (cfg.links || []).filter(l => /youtube|instagram|blog\.naver|open\.kakao|t\.me/.test(l.url));
const SHORT = l => /youtube/.test(l.url) ? '유튜브' : /instagram/.test(l.url) ? '인스타' : /naver/.test(l.url) ? '블로그' : /kakao/.test(l.url) ? '오카방' : '신호봇';

function channelSheet() {
  if (news[0]) { ui.newsAt = news[0].u; saveUi(); }
  modal('레버가치 새 소식', '<p class="mid">영상과 분석 글, 신호 알림을 여기서 바로 볼 수 있어요.</p>' + (news.length ? '<h3>방금 올라온 것</h3>' + news.slice(0, 5).map(x => '<a class="chan nw" href="' + esc(x.u) + '" target="_blank" rel="noopener"><b>' + esc(x.t) + '</b><small>' + x.k + (x.ts ? ' · ' + new Date(x.ts).toLocaleDateString('ko-KR', { month: 'long', day: 'numeric' }) : '') + '</small></a>').join('') + '<h3>채널</h3>' : '') + LINKS.map(l => '<a class="chan" href="' + esc(l.url) + '" target="_blank" rel="noopener"><b>' + esc(l.name) + '</b><small>' + esc(l.desc) + '</small></a>').join(''));
}
async function invite() {
  const url = HOME + 'min/ant2/merge.html', text = '나 「주식개미 월가정복」 러시 ' + rushData.stage + '단계까지 왔어. 무료니까 같이 하자!';
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '주식개미 월가정복', text, url }); } catch { /* 취소 */ } } else copyText(text + ' ' + url, '초대 문구를 복사했어요');
}
function meSheet() {
  const d = acc.den;
  modal(esc(acc.nick), '<div class="box">' + pair('레벨', acc.level + ' · ' + levelTitle(acc.level)) + pair('다음 레벨까지', acc.level < GW.LV_MAX ? (GW.xpNeed(acc.level) - acc.xp) + ' 경험치' : '최고 레벨') + pair('직업', rushData.job ? X.JOBS[rushData.job][rushData.stage >= X.AWAKE ? 'n2' : 'n'] : '스테이지 ' + X.JOB_STAGE + '에 전직') + pair('종목 개미 도감', Object.keys(rushData.ch).length + ' / ' + rush.chars.length) + pair('러시 최고 스테이지', rushData.stage) + pair('전투력', U.short(rush.power())) + pair('최다 처치', rushData.rec.kills.toLocaleString('ko-KR')) + pair('성 대전 최고 단계', F.ensure(d).du.best) + pair('굴이 1분에 버는 골드', U.short(M.perMin(d, rushData.stage))) + '</div><div class="row"><button class="sub" id="toset">이름·저장 설정</button><button class="go" id="torank">순위 보기</button></div><button class="sub wide" id="topal">친구 ' + pals.data().list.length + '명 보기</button>');
  $('#topal').onclick = () => pals.open(); $('#toset').onclick = settingSheet; $('#torank').onclick = rankSheet;
}
/** 골드 칩: 지금 버는 속도와 더 버는 방법. 누르면 그 자리로 바로 간다 */
function goldSheet() {
  const d = acc.den, pm = M.perMin(d, rushData.stage), cap = X.restCap(d.rx?.farm || 0), tips = [['금고 키우기', '가만히 있어도 더 쌓여요', 'earn', () => { selectTab('den'); view('nest'); pickRoom('earn'); }], ['러시 한 판', '한 판에 약 ' + U.short(M.runGold(rushData.stage) * 2) + ' 골드', 'rush', () => selectTab('rush')], ['버섯 농장', '쉬는 동안 ' + cap + '시간까지 쌓여요', 'farm', () => { selectTab('den'); view('nest'); pickRoom('farm'); }]];
  modal('골드', '<div class="box">' + pair('가진 골드', U.short(acc.gold)) + pair('1분에', '+' + U.short(pm)) + pair('한 시간에', '+' + U.short(pm * 60)) + pair('꺼 둔 동안', '최대 ' + cap + '시간 · 약 ' + U.short(pm * 60 * cap * M.REST_RATE)) + '</div><h3>더 버는 방법</h3>' + tips.map(([n, t], i) => '<button class="sub wide gtip" data-g="' + i + '"><b>' + n + '</b><small>' + t + '</small></button>').join('') + '<details class="unitT"><summary>숫자 단위 보기</summary><p>' + U.table().map(([u, z]) => '<span><b>' + u + '</b>0이 ' + z + '개</span>').join('') + '</p></details><p class="tiny">골드는 공격 훈련, 방 키우기, 강화에 써요. 게임 안에서만 쓰는 돈이에요.</p>');
  $$('#sheet .gtip').forEach(b => b.onclick = () => { closeSheet(); tips[+b.dataset.g][3](); });
}
/** 각설탕 칩: 얼마를 왜 받고 썼는지. 저절로 줄어드는 일은 없다는 것을 눈으로 보게 한다 */
function sugarSheet() {
  ledTick(); const day = new Date(); day.setHours(0, 0, 0, 0); const q = LG.sum(led, +day), sg = d => (d > 0 ? '+' : '−') + Math.abs(d).toLocaleString('ko-KR'), when = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  modal('각설탕', '<div class="ledh">' + SUGAR + '<b>' + rushData.sugar.toLocaleString('ko-KR') + '</b><span>오늘 <em class="lup">+' + q.up.toLocaleString('ko-KR') + '</em> <em class="ldn">−' + q.dn.toLocaleString('ko-KR') + '</em></span></div><div class="row"><button class="go" id="sgP">뽑기에 쓰기</button><button class="sub" id="sgM">미션에서 모으기</button></div><h3>들어오고 나간 내역</h3>' + (led.length ? '<ul class="led">' + led.slice(0, 40).map(([t, d, n, w]) => '<li><span><b>' + esc(w) + '</b><small>' + when(t) + '</small></span><em class="' + (d > 0 ? 'lup' : 'ldn') + '">' + sg(d) + '<small>' + n.toLocaleString('ko-KR') + '</small></em></li>').join('') + '</ul>' : '<p class="mid">이제부터 여기에 적혀요.</p>') + '<p class="tiny">각설탕은 단추를 눌러 쓸 때만 줄어요. 내역은 이 기기에만 남아요.</p>');
  $('#sgP').onclick = () => { closeSheet(); selectTab('rush', 'pull'); }; $('#sgM').onclick = () => { closeSheet(); selectTab('rush', 'miss'); };
}
const botText = () => '봇 이야기 ' + (settings.nobot ? '숨김' : '보임');
// ── 설정: 값은 settings.o(이 기기)와 ui.sfx·ui.bgm, 러시의 S.set 에 있다. 바뀌면 applyOpt 가 바로 적용한다
let optT = 0; const flushOpt = () => { if (optT) { clearTimeout(optT); optT = 0; saveUi(); } };
function applyOpt(k) {
  const v = loud(OPT.vol); bgm.master(v); bgm.volume(ui.bgm ? loud(OPT.bgm) : 0); bgm.amb(ui.sfx || ui.bgm ? loud(OPT.amb) * .9 : 0); bgm.lite(OPT.gfx === 'low' || OPT.fps === 30); snd.sync();
  document.documentElement.classList.toggle('tx1', OPT.text === 1); document.documentElement.classList.toggle('tx2', OPT.text === 2); $('#app').classList.toggle('nodot', !OPT.nDot); mdot('pal', palDot); rush.opts?.(k); if (k) { ctl(); if (k === 'nNews' || k === 'all') { $('#newsig').dataset.k = ''; visitPaint(); } clearTimeout(optT); optT = setTimeout(flushOpt, 250); }
}
addEventListener('pagehide', flushOpt);
/** 지금 화면에 맞는 음악. 러시 화면에서는 러시가 알려 준다 */
let ended = '';
const musicNow = () => { if (ui.tab === 'rush') return; ended = ''; bgm.duck(false); const f = fortOn(); bgm.scene(ui.tab === 'signal' ? 'market' : ui.tab === 'plaza' ? 'plaza' : f ? 'castle' : 'home'); bgm.level(ui.tab === 'den' && f && fight?.boss ? .9 : .25); bgm.place(ui.tab === 'den' ? (f ? 'wind' : 'cave') : 'street'); };
function rushMusic(q, lv, duck, place) { if (ui.tab !== 'rush') return; bgm.duck(duck); bgm.place(place); if (q === 'win' || q === 'lose') { if (ended !== q) { ended = q; bgm.sting(q); } return; } ended = ''; bgm.level(lv); bgm.scene(q); }
const setg = createSettings({ $, $$, modal, say, play, ui, rset: k => k === 'shake' ? rush.calm() | 0 : rush.data.set[k] | 0, rput: (k, v) => { if (readonly) return; if (k === 'shake') rush.calm(v); else rush.setOpt(k, v); }, changed: applyOpt, host: () => admin.gate(), pro: () => rushData.stage >= 15,
  test: k => { snd.unlock(); if (k === 'fx') { play('win'); return; } if (!ui.bgm) { say('배경음악이 꺼져 있어요'); return; } const hot = k === 'hot'; bgm.duck(false); bgm.scene(hot ? 'battle' : 'home'); bgm.level(hot ? 1 : 0); clearTimeout(setg.t); setg.t = setTimeout(() => { if (ui.tab !== 'rush') musicNow(); }, 9000); },
  acct: { html: acctHtml, bind: acctBind }, noti: { html: () => '<h3>광장</h3><button id="botB" class="sub wide" aria-pressed="' + !settings.nobot + '">' + botText() + '</button><button id="blkL" class="sub wide">차단한 사람 ' + settings.blocked.length + '명</button>', bind: notiBind }, help: { html: helpHtml, bind: helpBind } });
/** 세이브 내보내기·가져오기(save_ui.js). 고치는 일은 게임이 늘 쓰는 고치기 함수에 맡긴다 */
const fixSave = (a, r) => { if (!a || typeof a !== 'object' || a.schema !== SCHEMA_VERSION || !r || typeof r !== 'object') return null; const n = (v, lo, hi) => Math.min(hi, Math.max(lo, Math.floor(Number.isFinite(+v) ? +v : lo))); a.uid = acc.uid; a.nick = String(a.nick || '').replace(/[\u0000-\u001f<>"'`]/g, '').trim().slice(0, 12) || acc.nick; a.level = n(a.level, 1, GW.LV_MAX); a.xp = n(a.xp, 0, 1e7); a.gold = n(a.gold, 0, U.NUM_MAX); const o = upgrade(a); M.ensure(o); F.ensure(o.den); WK.ensure(o.den); return { acc: o, rush: M.fixRush(r) }; };
const saveUi_ = createSaveUi({ $, modal, close: closeSheet, say, esc, pair, store, now: () => ({ acc, rush: rushData }), fix: fixSave, back: () => settingSheet('acct'), flush: () => { save(); saveUi(); }, freeze: (on = true) => { readonly = on; },
  can: () => readonly && !frozen ? '다른 탭에서 하는 중이에요' : clash ? '먼저 서버 기록과 비교해 하나를 골라 주세요' : rush.battling() ? '전투를 마친 뒤 해 주세요' : frozen && !thaw() ? '원본을 보관하지 못했어요' : '',
  put: (a, r) => { a.uid = acc.uid; a.cloud = { code: acc.cloud.code, rev: acc.cloud.rev, at: 0, reset: true }; putAll(a, r); cloudSave(true); } });   // 서버에 있던 기록은 덮기 전에 이 기기에 남는다(cloudCheck 의 reset)
const settingSheet = tab => setg.open(typeof tab === 'string' ? tab : '');
function acctHtml() {
  const on = net.st.status === 'online';
  return '<h3>이름</h3><div class="row"><input id="nick" maxlength="12" value="' + esc(acc.nick) + '" aria-label="이름 1~12자"><button id="nickok" class="sub">바꾸기</button></div><h3>저장</h3><p class="tiny" id="cst"></p>'
    + '<h3>다른 기기에서 이어하기</h3>' + (on ? '<p>이 코드를 적어 두면 다른 기기에서 불러올 수 있어요. 남에게 알려 주지 마세요.</p><div class="code" id="mycode">' + esc(acc.cloud.code || '만드는 중…') + '</div><div class="row"><input id="rcode" placeholder="XXXX-XXXX-XXXX" maxlength="14" aria-label="복구 코드"><button id="restore" class="sub">불러오기</button></div><p class="tiny" id="rfb"></p><button id="howk" class="sub wide">기록이 이어지는 방법 보기</button>' : '<p>서버에 연결되면 이어하기 코드가 생겨요. 지금은 이 기기에만 저장돼요.</p>')
    + '<h3>기록 관리</h3><button id="reset" class="sub wide">기록 처음부터</button><p class="tiny">주식개미 월가정복은 2026년 12월 26일에 모두 새로 시작했어요. 예전 개미시티 기록은 따로 그대로 있어요.</p>' + saveUi_.html() + '<button id="logb" class="sub wide">시험 기록 복사</button><p class="tiny">단계, 승패, 보상 같은 전투 기록만 이 기기에 남아요. 이름과 코드, 채팅은 들어가지 않아요.</p>';
}
/** 이어하기 코드로 기록 찾기 → 한 번 더 부르면 바꾼다. 바꿨으면 true */
async function restoreCode(st, raw, fb) {
    const code = String(raw).trim().toUpperCase(); if (!/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(code)) { fb.textContent = '코드는 XXXX-XXXX-XXXX 모양이에요.'; return false; }
    if (st.armed?.code === code) { const armed = st.armed; if (!(frozen ? thaw() : !SV.keepCopy(store, 'local', packNow()))) return false; cloudSeen = Date.now(); clash = null; if (armed.old) { startOver(armed.a.nick, code, acc.uid, armed.full); say('이름과 코드를 이어받아 처음부터 시작해요'); return true; } const a = armed.a; a.cloud = { code, rev: a.cloud?.rev || 0, at: Date.now() }; putAll(a, armed.r); say('기록을 불러왔어요'); return true; }
    try { let a = JSON.parse((await net.loadAccount(code))?.inv || 'null'), r = null; if (a) r = M.unpackRush((await net.loadAccount(code, 'rush'))?.inv || '{}'); else { const o = JSON.parse((await net.loadAccount(code, 'old'))?.inv || 'null'); if (o && o.schema === SCHEMA_VERSION) { const m = M.migrate(upgrade(o), null, null, Date.now()); a = m.acc; r = m.rush; } } if (!a || a.schema !== SCHEMA_VERSION) { fb.textContent = '그 코드의 기록이 없어요.'; return false; } if (!IO.isNow(a)) { st.armed = { code, a: { nick: String(a.nick || acc.nick).slice(0, 12) }, full: { acc: a, rush: r }, old: true }; fb.textContent = '초기화 전 기록이에요. 한 번 더 누르면 이름과 코드만 이어받아 처음부터 시작해요. 지금 이 기기 기록은 사라져요.'; return false; } st.armed = { code, a: upgrade(a), r }; fb.textContent = 'Lv.' + a.level + ' · 스테이지 ' + r.stage + ' 기록을 찾았어요. 한 번 더 누르면 이 기기 기록을 덮어써요.'; } catch { fb.textContent = '불러오지 못했어요. 잠시 뒤 다시 해 보세요.'; }
    return false;
}
function acctBind() {
  saveUi_.bind();
  $('#logb').onclick = () => copyText(JSON.stringify(SV.logRead(store)), '시험 기록을 복사했어요'); if (clash) { const b = document.createElement('button'); b.className = 'go wide'; b.textContent = '서버 기록과 비교하기'; b.onclick = clashSheet; $('#cst').after(b); }
  if ($('#howk')) $('#howk').onclick = () => hello.keep();
  $('#nickok').onclick = () => { const v = $('#nick').value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!v) { say('1~12자로 정해 주세요'); return; } { const c = GD.checkNick(v, admin.isHost()); if (c) { say(c.t); return; } } acc.nick = v; save(); refresh(); say('이름을 바꿨어요'); };
  $('#cst').textContent = cloudErr || (acc.cloud.at ? '마지막 서버 저장 ' + new Date(acc.cloud.at).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' }) : '아직 서버에 저장하기 전이에요');
  if ($('#restore')) { const st = {}; $('#restore').onclick = () => restoreCode(st, $('#rcode').value, $('#rfb')); }
  let arm = false; $('#reset').onclick = () => { if (readonly) return; if (!arm) { arm = true; $('#reset').textContent = '한 번 더 누르면 모두 지워져요'; return; } SV.keepCopy(store, 'local', packNow()); startOver(acc.nick, acc.cloud.code, acc.uid); say('처음부터 다시 시작해요'); };
}
/** 이름·코드·번호만 두고 처음부터 */
function startOver(nick, code, uid, full) { store.removeItem(PATHK); const f = freshSave({ nick, code, uid, ...full }); f.acc.cloud.reset = true; putAll(f.acc, f.rush); cloudSave(true); }
function notiBind() { $('#blkL').onclick = blockSheet;
  $('#botB').onclick = () => { settings.nobot = !settings.nobot; saveUi(); $('#botB').textContent = botText(); $('#botB').setAttribute('aria-pressed', String(!settings.nobot)); if (settings.nobot) for (const e of $$('#feed .msg.bot')) e.remove(); board.render(); };
}
function helpHtml() { return '<button id="notB" class="go wide">공지사항 · 업데이트 이력</button><ul class="ophelp"><li><b>움직이기</b>화면을 누른 채 끌어요. 컴퓨터는 WASD나 화살표예요.</li><li><b>피하기</b>빨간 표시가 보이면 벗어나요. 구르기를 누르면 잠깐 맞지 않아요(E, Shift).</li><li><b>떡상</b>동그라미가 다 차면 눌러요(스페이스). 6초 동안 두 배로 강해져요.</li><li><b>성장</b>골드로 공격과 체력을 올리고, 장비를 끼면 더 세져요.</li><li><b>쉬는 동안</b>꺼 두어도 골드가 쌓여요. 다시 들어오면 받아요.</li></ul><button id="guideA" class="go wide">길잡이 다시 보기</button><div class="row"><button id="ruleB" class="sub">광장 약속</button><button id="tellB" class="sub">운영자에게 알리기</button></div><a class="sub wide link" href="../room3d.html">3D 개미시티로 가기</a><p class="tiny">게임 모의투자 · 투자 권유 아님</p>'; }
function helpBind() { $('#notB').onclick = () => notice.open(); $('#ruleB').onclick = () => modal('광장 약속', '<ul class="rules">' + GD.RULES.map(t => '<li>' + t + '</li>').join('') + '</ul>', { back: () => settingSheet('help') }); $('#tellB').onclick = tellSheet; $('#guideA').onclick = () => { if (window.guideAgain) { closeSheet(); window.guideAgain(); } else say('위 도움말을 차례로 읽어 보세요'); }; }
$('#menu').innerHTML = [['bell', '공지사항'], ['cal', '선물'], ['cup', '순위'], ['tv', '새 소식'], ['book', '수첩'], ['pal', '친구'], ['gift', '초대'], ['help', '도움말'], ['gear', '설정']].map(([i, n]) => '<button data-m="' + i + '">' + icon(i, 26) + '<span>' + n + '</span></button>').join('') + '<button id="sndb"></button><button id="viewb">' + icon('eye', 26) + '<span>화면 표시</span></button>';
const notice = createNotice({ $, $$, esc, modal, play, ui, saveUi, cfg: () => hcfg(), link: linkOf, tell: () => tellSheet(), links: () => MY.filter(q => /오카방|유튜브|블로그|카페/.test(q[0])).map(q => [q[0], q[1]]), dot: () => notDot() });
function notDot() { return mdot('bell', !guideOn('new', 'play', 'won') && notice.unread()); }
const MENU = { bell: () => notice.open(), cal: attendSheet, cup: rankSheet, tv: channelSheet, gift: invite, book: () => { season.open(); did('book'); }, help: () => path.help(), pal: () => pals.open(), gear: settingSheet };
$$('#menu [data-m]').forEach(b => b.onclick = () => { menu(false); MENU[b.dataset.m](); }); $('#viewb').onclick = () => { menu(false); viewSheet(); };
$('#menub').innerHTML = icon('menu', 24); $('#menub').onclick = e => { e.stopPropagation(); menu($('#menu').hidden); play('tap'); }; $('#eye').onclick = () => clean(!ui.clean); $('#chanb').onclick = channelSheet;
document.addEventListener('pointerdown', e => { if (!$('#menu').hidden && !e.target.closest('#menu,#menub')) menu(false); }, true);
$('#sndb').onclick = () => { const on = !(ui.sfx || ui.bgm); ui.sfx = ui.bgm = on; saveUi(); applyOpt(); ctl(); play('ok'); }; ctl();
function viewSheet() {
  modal('화면 표시', '<p>보고 싶은 것만 켜 두세요. 눈 단추를 누르면 한 번에 숨기고, 다시 누르면 돌아와요.</p><div class="row"><button id="vmin" class="sub">깔끔하게</button><button id="vall" class="sub">모두 보기</button></div><div class="vlist">' + SHOWN.map(([k, n]) => '<button data-v="' + k + '" role="switch"><span>' + n + '</span><i></i></button>').join('') + '</div>');
  const lab = () => { $$('.vlist button').forEach(b => b.setAttribute('aria-checked', String(!!ui.show[b.dataset.v]))); }; lab();
  const put = f => { for (const [k] of SHOWN) ui.show[k] = f(k); ui.clean = false; saveUi(); ctl(); lab(); play('tap'); }; $$('.vlist button').forEach(b => b.onclick = () => put(k => k === b.dataset.v ? (ui.show[k] ? 0 : 1) : ui.show[k])); $('#vmin').onclick = () => put(() => 0); $('#vall').onclick = () => put(() => 1);
}
$('#me').onclick = meSheet; $('#gold').onclick = goldSheet; $('#sugar').onclick = sugarSheet; $('#seed').onclick = () => { selectTab('signal'); sigView('invest'); };
/** 빨간 점은 무료로 받을 것이 있을 때만. 첫 안내 동안에는 켜지 않는다. 메뉴 단추의 점은 안에 점이 하나라도 있으면 켠다 */
const mdots = {}; let palDot = false;
function mdot(k, on) { mdots[k] = on && (k !== 'pal' || !!OPT.nPal); const q = !guideOn('new', 'play'); for (const n in mdots) $('#menu [data-m=' + n + ']')?.classList.toggle('dot', q && mdots[n]); $('#menub').classList.toggle('dot', q && Object.values(mdots).some(Boolean)); return on; }
function badge() { mdot('cal', canP('cal') && (acc.den.att.d !== dayKey() || rushReady && gifts.ready() > 0)); }

// ── 저장(서버)
let lastCloud = 0, cloudBusy = false, cloudErr = '';
const CAP = 6000;                                    // 서버 규칙의 한 칸 최대 글자 수
let cloudSeen = 0, clash = null;
/** 서버 사본을 먼저 읽는다. '없음'과 '못 읽음'을 구분하고, 못 읽었으면 덮어쓰지 않는다 */
async function cloudCheck() {
  if (clash) return false; if (Date.now() - cloudSeen < 1800000) return true; let v, r = null;
  try { v = await within(net.loadAccount(acc.cloud.code)); } catch { cloudErr = '서버 기록을 확인하지 못해 서버 저장을 미뤘어요. 이 기기에는 저장돼 있어요'; return false; }
  if (v) { let sv = null; try { sv = JSON.parse(v.inv || 'null'); } catch { /* 아래 compareCloud 가 bad 로 알려 준다 */ } const c = SV.compareCloud(acc, v.inv || '', DEV), was = sv && !IO.isNow(sv); if (acc.cloud.reset === 'era' && IO.isNow(sv)) { delete acc.cloud.reset; c.k = 'theirs'; } if (was) acc.cloud.reset ||= true;   // 초기화 전 서버 기록은 덮고, 다른 기기에서 이미 새로 시작한 기록이면 물어본다
    if (acc.cloud.reset) SV.keepCopy(store, 'server', { inv: v.inv }); else if (c.k === 'theirs' || c.k === 'bad') { try { r = await within(net.loadAccount(acc.cloud.code, 'rush')); } catch { /* 숫자만 못 보여 준다 */ } clashAt = 0; clash = { ...c, inv: v.inv, rush: r?.inv || '', at: +v.ts || 0 }; cloudErr = '서버에 다른 기기에서 저장한 기록이 있어요. 어느 쪽으로 이어 할지 골라 주세요'; return false; } }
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
    const body = fitBody({ ...acc, cloud: { code: '', rev: acc.cloud.rev + 1, at: Date.now(), dev: DEV } }, CAP), rb = M.packRush(rushData), rs = acc.cloud.reset ? { rs: true } : {};
    if (body.length > CAP || rb.length > CAP) { if (!cloudErr) say('기록이 커서 서버 저장을 못 했어요. 이 기기에는 저장돼 있어요', 4200); cloudErr = '서버 저장 실패 · 기록이 너무 커요(이 기기에는 저장됨)'; return false; }
    await within(net.saveAccount(acc.cloud.code, { nick: acc.nick, pts: acc.stats.rounds + acc.den.wins, inv: body, ts: Date.now(), v: 'ac2m1', ...rs }));
    await within(net.saveAccount(acc.cloud.code, { nick: acc.nick, pts: rushData.rec.runs, inv: rb, ts: Date.now(), v: 'ac2m1r', ...rs }, 'rush'));
    acc.cloud.rev++; acc.cloud.at = Date.now(); delete acc.cloud.reset; lastCloud = Date.now(); cloudErr = ''; cloudDue = false; save(); return true;
  } catch { cloudSeen = 0; cloudErr = '서버 저장이 잠시 안 됐어요. 곧 다시 해요'; return false; } finally { cloudBusy = false; }   // 거절됐으면(cloudSeen=0) 다음 저장 전에 서버 기록을 다시 읽는다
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
  modal('기록을 읽지 못했어요', '<p>' + (moveErr === 'newer' ? '더 새 버전에서 저장한 기록이에요. 다시 읽어 보면 새 버전으로 열릴 수 있어요.' : '이 기기에 기록이 있지만 열지 못했어요.') + ' 원본은 그대로 두었고, 지금은 저장하지 않는 연습 상태예요.</p><button class="go wide" id="fzRe">다시 읽어 보기</button><button class="sub wide" id="fzCode">이어하기 코드로 불러오기</button><button class="sub wide" id="fzNew">원본을 보관하고 새로 시작</button>');
  $('#fzRe').onclick = () => location.reload(); $('#fzCode').onclick = settingSheet;
  $('#fzNew').onclick = () => { const b = $('#fzNew'); if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더 누르면 새로 시작해요. 원본은 보관돼요'; return; } if (!thaw()) return; const a = getOrCreate({ getItem: () => null, setItem() {} }, KEY, 'local-' + Math.random().toString(36).slice(2, 10)).acc; a.nick = acc.nick; M.ensure(a); D.gain(a, 60, 'welcome'); putAll(a, M.freshRush(Date.now())); say('원본을 보관하고 새로 시작했어요'); };
}
/** 읽지 못한 원본을 옆 칸에 옮겨 적은 뒤에만 저장 잠금을 푼다 */
function thaw() { if (!frozen) return true; const e = SV.keepCopy(store, 'bad', { acc: boxA.raw, rush: boxR.raw }); if (e) { say('저장 공간이 부족해서 원본을 보관하지 못했어요. 그대로 둘게요'); return false; } frozen = false; readonly = false; holdLock(); if (moveErr === 'newer') IO.stamp(store); $('#ro').hidden = true; return true; }
/** 기록 통째로 바꾸기(불러오기·처음부터). 러시 엔진이 붙잡고 있는 객체는 그대로 두고 내용만 바꾼다 */
function putAll(a, r) { acc = a; acc.ep = IO.EPOCH; M.ensure(acc); F.ensure(acc.den); WK.ensure(acc.den); guide.step = 'done'; saveGuide(); const n = M.fixRush(r); for (const k of Object.keys(rushData)) delete rushData[k]; Object.assign(rushData, n); why('기록 불러오기'); newWave(); buildSkills(); save(); closeSheet(); if (rush.mode() !== 'off') rush.show(rush.mode()); refresh(); }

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
const botSheet = id => social.open({ bot: id }), msgSheet = m => social.open({ uid: m.uid, nick: m.nick, id: m.id, quote: m.text, src: '채팅', hide: admin.isHost() && m.id && net.st.status === 'online' ? () => admin.hide(m.id) : null }), peerSheet = p => social.open({ uid: p.uid, nick: p.nick, ttl: p.title, src: '이웃' });
$('#feed').onscroll = () => { const f = $('#feed'); if (f.scrollHeight - f.scrollTop - f.clientHeight < 40) { unread = 0; $('#newmsg').hidden = true; } };
$('#newmsg').onclick = () => { $('#feed').scrollTop = $('#feed').scrollHeight; };
$('#chatin').addEventListener('compositionstart', () => composing = true); $('#chatin').addEventListener('compositionend', () => composing = false);
$('#compose').onsubmit = e => { e.preventDefault(); if (composing) return; const i = $('#chatin'); if (sendChat(i.value)) i.value = ''; };
let lastSay = 0;
function sendChat(v) {
  const text = v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120); if (!text) return false; if (!agreed()) { agree(() => { if (sendChat(v)) $('#chatin').value = ''; }); return false; } { const w = stopText(text, 'chat'); if (w) { say(w); return false; } } if (hcfg().chat === false && !admin.isHost()) { say('방장이 채팅을 잠시 꺼 두었어요'); return false; } { const w = slowOf(hcfg()) * 1000 - (Date.now() - lastSay); if (w > 0 && !admin.isHost()) { say(Math.ceil(w / 1000) + '초 뒤에 쓸 수 있어요. 지금은 천천히 이야기하는 시간이에요'); return false; } } lastSay = Date.now();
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
const mile = () => ({ stage: rushData.stage, wave: acc.den.ft?.du?.best || acc.den.ft?.best || 0, level: acc.level, ants: Object.keys(rushData.ch).length }), botSay = (bot, text, id) => bubble({ nick: botNm(bot).n, text, bot, id });
function botAnswer(text) { const r = chatReply(text, text + Date.now() % 997, botUsed); if (r) setTimeout(() => { if (botsOn()) botSay(r.bot, r.text); }, reduced ? 900 : 1600 + Math.random() * 2600); }
/** 내 글에 새 댓글이 달리면 광장 단추에 점을 켜고 한 번 알려 준다. 광장에 들어가면 본 것으로 친다 */
let comN = 0; function comTick() { const f = board.fresh(ui.comSeen || 0), on = ui.tab === 'plaza'; if (on) { if (f.n) { ui.comSeen = Date.now(); saveUi(); } comN = 0; } else if (f.n > comN) { if (!rush.battling() && $('#shade').hidden) say('내 글에 댓글이 ' + f.n + '개 달렸어요', 2600); comN = f.n; } $('#t-plaza').classList.toggle('dot', !on && f.n > 0); }
function botTick(first) {
  const now = Date.now(); if (!botsOn()) { chatAt = now; mileOld = mile(); return; } const L = botChat(chatAt, now, net.st.status === 'online' ? rush.count() : 0); chatAt = now;
  for (const c of first ? L.slice(-3) : L) botSay(c.bot, c.text, c.id); if (first) { unread = 0; $('#newmsg').hidden = true; mileOld = mile(); return; }
  const cur = mile(); if (rush.battling()) return; for (const [i, q] of praise(mileOld, cur, dayKey()).entries()) setTimeout(() => { if (botsOn()) botSay(q.bot, q.text); }, 4000 + i * 9000); mileOld = cur;
}
$('#emos').innerHTML = ['👋', '🚀', '😭', '💃'].map((c, i) => '<button type="button" data-e="' + i + '" aria-label="' + ['인사', '떡상', '눈물', '춤'][i] + '">' + c + '</button>').join('');
$$('#emos button').forEach(b => b.onclick = () => { rush.emote(+b.dataset.e); $('#emos').hidden = true; did('hi'); }); $('#emob').onclick = () => { $('#emos').hidden = !$('#emos').hidden; };

// ── 새 글·영상 간판(주소는 레버가치 채널 것만 통과)
let news = [], newsTitle = '';
const mine = u => /^https:\/\/(blog\.naver\.com\/leverage_expert|www\.youtube\.com\/(watch\?v=|shorts\/)|youtu\.be\/)/.test(u);
function setNews(v) {
  const pick = (a, k) => (Array.isArray(a) ? a : Object.values(a || {})).filter(x => x && typeof x.t === 'string' && mine(String(x.u || ''))).slice(0, 4).map(x => ({ k, t: x.t.slice(0, 80), u: x.u, ts: +x.ts || 0 }));
  news = [...pick(v?.yt, '영상'), ...pick(v?.blog, '글')].sort((a, b) => b.ts - a.ts); newsTitle = news[0]?.t || '';
}

// ── 시장 기록
const signals = createSignals({ onData: onSignals, $, $$, esc, modal, closeSheet, ui, url: params.get('sigurl') || '/data.json' });
// 시장 탭: 시장(첫 화면) / 모의투자 / 배우기. 시세는 '시장'이 보일 때만 새로 받는다
let sigNow = 'mkt'; const scored = new Set(ALLM.filter(w => w.u?.priced).map(w => w.sym));
const sigbot = createSigbot({ $, el: $('#sigbot'), data: () => signals.data(), failed: () => signals.failed(), reload: () => signals.load().then(() => sigbot.render()), modal, close: closeSheet, say, play, has: s => BY.has(s), openStock: s => mktOpen(s) });
const mktOpen = s => { if (path && !path.pass('invest')) return false; sigView('invest'); loadCity().then(() => { if (ui.tab === 'signal' && sigNow === 'invest') stock.detailBySym(s); }); return true; };
const mkt = createMkt({ $, say, modal, bot: () => sigView('bot'), play, reduced, db: OFFLINE && !TRY && !params.has('mq') ? '' : String(cfg.firebase?.databaseURL || '').replace(/\/$/, ''), chk: t => GD.check(t), shown: () => ui.tab === 'signal' && sigNow === 'mkt' && !rush.battling(), nameOf, has: s => BY.has(s), scored: s => scored.has(s), openNow: m => m === 'kr' ? krOpen(Date.now()) : usSession(Date.now()).open, openStock: s => mktOpen(s), learn: () => { sigView('list'); },
  talk: { ready: () => board.ready(), hot: n => board.hot(n).map(p => ({ id: p.id, text: p.id.startsWith('ta-') ? p.text : p.src?.t || p.text, who: p.bot ? '봇 ' + (crew(p.bot)?.n || '') : p.nick || '개미', face: iconHtml(p.bot ? 'bot:' + p.bot : 'ch:' + (p.ch || ''), 40), like: board.loves(p), com: p.com.map(c => ({ text: c.text, who: c.bot ? '봇 ' + (crew(c.bot)?.n || '') : c.nick || '개미' })) })), view: id => board.view(id), all: () => { if (path && !path.pass('plaza')) return; ui.plz = 'board'; board.pick('인기'); selectTab('plaza'); } } });
function sigView(v) { sigNow = v; $$('#sigseg button').forEach(b => { b.classList.toggle('on', b.dataset.s === v); b.setAttribute('aria-pressed', String(b.dataset.s === v)); }); $('#mkt').hidden = v !== 'mkt'; $('#sigbot').hidden = v !== 'bot'; if (v === 'bot') sigbot.render(); $('#siglist').hidden = v !== 'list'; $('#stock').hidden = v !== 'invest'; if (v === 'mkt') mkt.open(); else mkt.close(); if (v === 'invest') { did('iv'); stock.render(); loadCity(); freshCloses(); } $('#signal').scrollTop = 0; }
$$('#sigseg button').forEach(b => b.onclick = () => sigView(b.dataset.s)); $('#siglist').addEventListener('toggle', e => { if (e.target.open && e.target.classList.contains('term')) did('term'); }, true);

// ── 게시판
// ── 친구(규칙 shared/pals.js, 화면 pals.js). 저장은 이 기기에만 한다
const PKEY = 'ac2:v1:pals', topCh = () => { const own = Object.keys(rushData.ch).filter(k => rush.kit.CH[k]).sort((a, b) => rush.cg(b) - rush.cg(a)); return rush.kit.CH[rushData.lead] ? rushData.lead : own[0] || ''; }, starN = n => [3, 6, 10, 16].filter(q => n >= q).length;
const pals = createPals({ botName: id => crew(id)?.n || id,
  $, $$, esc, modal, closeSheet, say, play, net, agreed, agree, block: blockUser, blocked: () => settings.blocked, readonly: () => readonly, battling: () => rush.battling(), botsOn, copy: copyText,
  load: () => { try { return JSON.parse(store.getItem(PKEY) || 'null'); } catch { return null; } }, save: p => { if (!readonly) SV.writeAll(store, [[PKEY, JSON.stringify(p)]]); }, today: dayKey, week: () => weekId(Date.now()),
  me: () => { const id = topCh(); return { nick: pubNick(), st: rushData.stage, w: acc.den.ft?.du?.best || acc.den.ft?.best || acc.den.best, lead: id, g: id ? rush.cg(id) : 0, s: id ? starN(rushData.ch[id] || 0) : 0, lv: acc.level, ttl: rushData.ttl || levelTitle(acc.level) }; },
  wins: () => (acc.den.ft ? acc.den.ft.win : acc.den.wins) || 0, top: () => Math.max(0, ...Object.keys(rushData.ch).filter(k => rush.kit.CH[k]).map(k => rush.cg(k))), leads: ['KO', 'JNJ', 'AAPL', 'NVDA', 'MSFT', '삼성전자'], art: id => rush.kit.CH[id]?.a, label: id => rush.label(id),
  sugar: (n, why) => { if (why === 'cheer') did('cheer'); rushData.sugar += n; dirty = true; save(); refresh(); }, icon: k => iconHtml(k, 44), dot: n => mdot('pal', palDot = !!n),
});
// ── 주식개미 수첩: 오늘 목표 · 주간 놀이 · 지도 · 오래 키우기(규칙 shared/season.js)
let oddOn = false, oddRun = false;   // 엉뚱한 규칙은 고른 그 한 판에만
const season = createSeason({
  S: () => rushData, now: () => Date.now(), modal: (t, html) => modal(t, html), root: () => $('#sheet'), say, save: () => { dirty = true; save(); refresh(); seaDot(); }, sfx: k => play(k), readonly: () => readonly, changed: t => { changed(t); rush.refresh?.(); },
  gear: () => rushData.gear, eq: () => rushData.eq, slot: i => rush.slotOf(i), slotName: k => rush.slotN(k), room: k => acc.den.rx[k] | 0, drop: ids => { rushData.gear.splice(0, rushData.gear.length, ...rushData.gear.filter(q => !ids.includes(q.id))); }, power: () => rush.power(), looks: seaLook, play: () => { closeSheet(); selectTab('rush'); oddOn = true; rush.start(Math.max(1, rushData.stage - 1)); },
});
function seaDot() { const r = season.ready(); return mdot('book', !!(r.day || r.week || r.map)); }
function seaLook(l = rushData.sea?.look || {}) { for (const [k, el] of [['frame', $('#face')], ['plate', $('#nickv')]]) { if (!el) continue; el.className = el.className.split(' ').filter(c => !c.startsWith('lk-')).join(' ') + (l[k] ? ' lk-' + k + ' lk-' + l[k] : ''); } }
SEA.wire('fort', 'quest', 'hi'); SEA.roll(rushData, Date.now()); seaLook(); setInterval(() => { if (!readonly && !document.hidden) { SEA.roll(rushData, Date.now()); seaDot(); } }, 30000);
/** 게시판 글에서 찾아볼 종목 이름 */
const NMS = ['삼성전자', 'SK하이닉스', '현대차', '카카오', 'NAVER', '네이버', '엔비디아', '테슬라', '애플', '마이크로소프트', '팔란티어', '비트코인', '이더리움', 'SOXL', 'TQQQ', 'QQQ', 'NVDA', 'TSLA', 'AAPL'];
const board = createBoard({ $, $$, esc, modal, closeSheet, say, net, play, blocked: () => settings.blocked, block: blockUser, hidden: isHidden, report: reportSheet, stop: stopText, agreed, agree, wrote: (t, o) => { if (!o.del) { settings.said = GD.remember(settings.said, t, Date.now()); saveUi(); } }, icon: k => iconHtml(k, 40), env: () => ({ mood: moodNow(), bots: botsOn(), sns: hcfg().sns }), palBtn: (u, n) => pals.button(u, n), me: () => ({ nick: pubNick(), stage: rushData.stage, ch: rushData.lead, ttl: rushData.ttl }), posted: () => { rush.stat('post', 1); say('올렸어요! 봇들이 금방 달려올 거예요', 2600); }, duel: id => { if (ft().du.best < 4) { say('성 대전 4단계부터 할 수 있어요'); return; } selectTab('den'); realm.vsBot(id); }, names: () => NMS, talked: () => mkt.talk?.(), isFol: k => social.isFol(k), voted: id => social.voted(id), profile: (t, back) => social.open(t, back) });
const duelOk = () => { if (ft().du.best >= 4) return true; say('성 대전 4단계부터 할 수 있어요'); return false; };
const social = createSocial({ $, $$, esc, modal, closeSheet, say, play, net, settings, board, pals, save: saveUi, readonly: () => readonly, agreed, agree, uid: () => acc.uid, icon: (k, z) => iconHtml(k, z || 40), pic: (k, z) => icon(k, z), botsOn, castle: () => ft().du.best, me: () => ({ nick: pubNick(), lv: acc.level, stage: rushData.stage, ch: rushData.lead, ttl: rushData.ttl }), here: u => !!net.st.peers?.has?.(u), hello: (u, n) => { selectTab('plaza'); plzView('chat'); rush.hello(u); sendChat(n + '님 안녕하세요!'); }, block: blockUser, report: reportSheet, duelBot: id => { if (!duelOk()) return; closeSheet(); selectTab('den'); realm.vsBot(id); }, duelMan: r => { if (!duelOk()) return; closeSheet(); selectTab('den'); realm.vsUser(r); }, pvp: () => { selectTab('den'); realm.pvp(); }, raids: () => { try { return realm.raids(); } catch { return []; } }, readRank: k => net.readBoardRank(k, M.periodKeys(Date.now()).a), dot: n => { const b = $('#plseg [data-v=alarm]'); b.classList.toggle('dot', n > 0); b.textContent = n > 0 ? '알림 ' + Math.min(99, n) : '알림'; } });
function plzView(v) { ui.plz = v; saveUi(); $$('#plseg button').forEach(b => { b.classList.toggle('on', b.dataset.v === v); b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); $('#app').dataset.plz = v === 'alarm' ? 'board' : v; plzDeck.fit(); for (const s of ['#feed', '#compose']) $(s).hidden = v !== 'chat'; $('#newmsg').hidden = true; $('#emos').hidden = true; board.show(v === 'board' && ui.tab === 'plaza'); social.show(v === 'alarm' && ui.tab === 'plaza'); if (ui.tab === 'plaza') layout(); if (v === 'chat') $('#feed').scrollTop = $('#feed').scrollHeight; }
$$('#plseg button').forEach(b => b.onclick = () => plzView(b.dataset.v));

// ── 화면 전환
const TABS = [['den', '성'], ['rush', '러시'], ['plaza', '광장'], ['signal', '시장']], tabWas = [];
TABS.forEach(([k, n]) => { $('#t-' + k).innerHTML = icon(k, 26) + '<span>' + n + '</span>'; $('#t-' + k).onclick = () => selectTab(k); });
$('nav').addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; const i = (TABS.findIndex(t => t[0] === ui.tab) + d + TABS.length) % TABS.length; selectTab(TABS[i][0]); $('#t-' + TABS[i][0]).focus(); });
function selectTab(k, sub, back_) {
  if (path && !back_ && k !== 'den' && !path.pass(k)) return;
  closeSheet(); $('#toast').hidden = true; if (!back_ && ui.tab !== k) { tabWas.push(ui.tab); if (tabWas.length > 8) tabWas.shift(); } ui.tab = k; saveUi(); $('#app').dataset.tab = k; $('#app').classList.remove('fight'); $('nav').inert = false;
  for (const [x] of TABS) { $('#' + x).hidden = x !== k; $('#t-' + x).setAttribute('aria-selected', String(x === k)); $('#t-' + x).tabIndex = x === k ? 0 : -1; }
  $('#wave').hidden = k !== 'den'; visitPaint(); $('#ctl').hidden = k !== 'den' && k !== 'plaza'; menu(false); $('#emos').hidden = true; musicNow(); hud(); $('#whoat').hidden = k !== 'plaza'; field.clear(); refresh(); if (k === 'den') home.jump(fortOn() ? 'fort' : 'nest');
  if (rush.battling()) rush.show('off'); layout(); deck.fit(); plzDeck.fit(); rush.show(k === 'plaza' ? 'plaza' : k === 'rush' ? 'prep' : 'off', sub);
  if (k === 'plaza') { plzView(ui.plz); whoLine(); comTick(); } else { board.show(false); social.show(false); }
  if (k === 'signal') { signals.open(); if (sigNow === 'mkt') mkt.open(); } else mkt.close();
}
// 러시 그림이 놓일 자리: 광장은 #scene, 러시 준비는 위·아래 막대 사이, 전투는 화면 전체
function layout() {
  const a = $('#app').getBoundingClientRect(), t = $('#top').getBoundingClientRect(), n = $('nav').getBoundingClientRect(), s = $('#scene').getBoundingClientRect(), side = n.left > a.left + 4;
  const headH = t.bottom - a.top, navH = a.bottom - n.top, b = rush.battling() ? { left: 0, top: 0, width: a.width, height: a.height } : ui.tab === 'plaza' ? { left: s.left - a.left, top: s.top - a.top, width: s.width, height: s.height } : { left: 0, top: headH, width: a.width, height: a.height - headH - (side ? 0 : navH) };
  rush.layout({ ...b, headH, navH: side ? 0 : navH });
}
// 글자를 크게 쓰는 기기(150% 이상)면 줄을 풀어 세로로 흐르게 한다
function bigText() { const p = $('#probe'), c = bigText.c ||= document.createElement('canvas').getContext('2d'); { const q = getComputedStyle(p); c.font = q.fontWeight + ' 16px ' + q.fontFamily; } const on = p.getBoundingClientRect().width / Math.max(1, c.measureText(p.textContent).width) > 1.3; if (document.documentElement.classList.contains('bigtx') !== on) { document.documentElement.classList.toggle('bigtx', on); rush.big?.(on); } }
/* 아이폰 홈 화면 앱은 다른 앱에 다녀오면 화면 높이를 상태 표시줄만큼 짧게 알려 줄 때가 있다. 기기 높이와 조금만 다르면 기기 높이를 쓴다 */
function fitH() { const el = document.documentElement; if (!(IOS && navigator.standalone)) { el.style.removeProperty('--fullh'); return; } const port = innerHeight >= innerWidth, full = port ? Math.max(screen.width, screen.height) : Math.min(screen.width, screen.height), h = Math.abs(full - innerHeight) <= 110 ? full : innerHeight; el.style.setProperty('--fullh', h + 'px'); if (scrollY) scrollTo(0, 0); }
const wake = () => { if (document.hidden) return; for (const t of [0, 120, 600]) setTimeout(() => { fitH(); layout(); }, t); }; fitH(); for (const n of ['resize', 'orientationchange', 'pageshow', 'focus']) addEventListener(n, wake); document.addEventListener('visibilitychange', wake);
new ResizeObserver(() => { bigText(); layout(); deck.fit(); plzDeck.fit(); }).observe($('#app')); new ResizeObserver(bigText).observe($('#probe'));

// ── 뒤로: 시스템 뒤로·웹 뒤로·Esc·닫기가 모두 같은 순서로 한 단계씩 닫는다
// 자판 → 확인 → 상세 → 판의 직전 높이 → 앞 탭 → 내 굴. 닫을 것이 없으면 false
function back() {
  const host_ = $('#rush'), a = document.activeElement, f = a === host_ ? host_.shadowRoot.activeElement : a; if (f && /^(INPUT|TEXTAREA)$/.test(f.tagName)) { f.blur(); return true; }
  if (!$('#shade').hidden) { const b = sheetBack; if (b) b(); else closeSheet(); return true; }
  if (!$('#menu').hidden) { menu(false); $('#menub').focus({ preventScroll: true }); return true; }
  if (rush.back()) return true;
  if (!$('#emos').hidden) { $('#emos').hidden = true; return true; }
  if (ui.tab === 'den' && fortOn() && fort.esc()) return true; if (ui.tab === 'den' && deck.step() === 2) { deck.set(deck.prev()); return true; } if (ui.tab === 'den' && deck.step() === 1 && !guideOn('new')) { deck.set(0); return true; } if (ui.tab === 'den' && !fortOn()) { view('fort'); return true; } if (plzDeck.full()) { plzDeck.small(); return true; }
  if (ui.tab !== 'den') { let k = tabWas.pop(); while (k === ui.tab) k = tabWas.pop(); selectTab(k || 'den', undefined, true); return true; }
  return false;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); back(); } });
// 웹 뒤로: 손가락이 닿은 뒤에만 빈 기록을 몇 칸 쌓아 두고, 뒤로 올 때마다 한 단계씩 닫는다
const depth = () => history.state?.ac2 | 0; function pad() { try { for (let i = depth() + 1; i <= 3; i++) history.pushState({ ac2: i }, ''); } catch { /* 막힌 환경 */ } }
let leaving = false; for (const n of ['pointerup', 'keydown']) addEventListener(n, () => { if (!leaving && depth() < 3) pad(); }, true);
addEventListener('popstate', () => { if (leaving) return; if (back()) { if (depth() < 1) pad(); return; } leaving = true; const n = depth(); history.go(-n - 1); setTimeout(() => { if (depth() === n && n) history.go(-n); setTimeout(() => { leaving = false; }, 300); }, 400); }); $('#gob').onclick = () => { if ((guideOn('new') || !canP('rush')) && !readonly) { selectTab('rush', undefined, true); rush.start(1); } else selectTab('rush'); };
$('#ro').onclick = () => { if (frozen) { frozenSheet(); return; } try { sessionStorage.setItem('ac2:m1:takeover', '1'); } catch {} location.reload(); };

// ── 오늘의 장세(공포·탐욕 지수)와 신호 종목
let market = null; const dataSay = (k, ok) => dispatchEvent(new CustomEvent('ac2:data', { detail: { k, ok } })), loadMood = () => fetch(params.get('sigurl') || '/data.json').then(r => r.json()).then(j => { market = j.market || null; if (rushReady) rush.refresh(); dataSay('mood', true); }).catch(() => dataSay('mood', false)); loadMood();
function moodNow() { const f = market && Number(market.fg); return !market || !Number.isFinite(f) ? 'calm' : /공포/.test(market.label || '') || f < 45 ? 'fear' : /탐욕/.test(market.label || '') || f >= 57 ? 'greed' : 'calm'; }
let hotN = null, hotSet = new Set(); function isHot(id) { const L = signals.list(); if (L && L !== hotN) { hotN = L; hotSet = new Set(L.flatMap(s => [s.t, String(s.n).replace(/\(.*$/, '').trim()])); } return hotSet.has(id); }

// ── 무쌍 러시(메인 전투 + 광장 그림)
const rush = createRush($('#rush'), {
  coachBattle: k => path?.battle(k), lockOf: k => !path || path.sheet(k), canOf: k => !path || path.can(k), did: k => did(k), dev: OFFLINE, load: () => rushData, save: () => { dirty = true; }, back, guide: guideOn, guideTo, guideOff: () => { guide.off = 1; saveGuide(); }, changed, lastChange: () => ui.chg || '', denGo: () => selectTab('den'),
  /** 결과를 적는다. cb 는 'local' → 'server' 또는 'fail' */
  commit: (first_, cb) => { const e = save(); cb(e ? 'fail' : 'local'); if (e) return false; cloudSave(first_).then(ok => { if (ok) cb('server'); }); if (first_) { publishDen(); publishDuel(); } return true; },
  log: o => { if (!readonly) SV.logAdd(store, { v: IO.REL, at: Date.now(), mood: moodNow(), ...o }); }, gold: () => acc.gold, setGold: v => { const d = Math.max(0, Math.round(v)) - acc.gold; if (d > 0) D.gain(acc, d, 'rush'); else if (d < 0) { acc.gold += d; acc.ledger.burned -= d; acc.ledger.byReason.rushUp = (acc.ledger.byReason.rushUp || 0) + d; } dirty = true; },
  clean: () => ui.clean, tag: () => !ui.clean && !!ui.show.tag, mood: moodNow, hot: isHot, room: k => roomLv(k), rooms: () => Object.keys(X.ROOMS).reduce((a, k) => a + roomLv(k), 0), perMin: () => M.perMin(acc.den, rushData.stage), raid: pts => { if (!readonly && net.st.status === 'online') net.putRaid({ nick: acc.nick, pts, title: rushData.ttl || levelTitle(acc.level) }).catch(() => {}); }, tune: k => { oddRun = oddOn && k === 'rush'; oddOn = false; const t = tune(), m = k ? SEA.mods(rushData, Date.now(), k, oddRun) : {}; return { ...t, hp: t.hp * (m.hp || 1), dmg: t.dmg * (m.dmg || 1), cnt: t.cnt * (m.n || 1), gold: t.gold * (m.gold || 1), xp: t.xp * (m.xp || 1), spd: t.spd * (m.spd || 1), joy: m.joy, rate: m.rate, rw: m.rw, atk: m.atk, me: m.me, pet: m.pet, mag: m.mag }; }, count: (k, n) => SEA.count(rushData, k, n, Date.now()), sea: () => SEA.bonus(rushData), raidRank: () => net.st.status === 'online' ? net.readRaid() : Promise.reject(new Error('off')),
  helps: () => M.helps(acc.den), nick: () => acc.nick, short: U.short, say, refresh, sfx: () => ui.sfx, bgm: () => ui.bgm, toggleSound: () => $('#sndb').onclick(), music: rushMusic, settings: () => setg.open('', true), blocked: () => settings.blocked, news: () => newsTitle && '새 소식: ' + newsTitle,
  dot: v => $('#t-rush').classList.toggle('dot', v), openNews: channelSheet, openPeer: peerSheet, go: (t, sub) => rush.battling() && t !== 'den' && path && !path.can(t) ? selectTab('den') : selectTab(t, sub),   // 싸우다 나갈 때 갈 곳이 아직 잠겨 있으면 내 성으로
  sheet: on => $('#app').classList.toggle('rsheet', on), battle: () => { closeSheet(); $('#app').classList.add('fight'); $('nav').inert = true; guideTo('play'); layout(); },
  level: () => acc.level, xp: n => { if (!readonly && GW.addXp(acc, n, dayKey())) { dirty = true; refresh(); } },
  onResult: r => {
    const o = { seed: '' }; if (readonly) return o; if (GW.addXp(acc, r.win ? 24 : 8, dayKey())) o.lv = '레벨 ' + acc.level + '이 됐어요';
    if (oddRun) { oddRun = false; const q = SEA.oddDone(rushData, Date.now()); if (q) say('엉뚱한 규칙을 즐겼어요 · 각설탕 +' + q.sugar); }
    if (r.win) { const sd = M.seedFor(acc.invest, 'clear', dayKey(), tune().seed); if (sd > 0) o.seed = String(sd); }
    return o;
  },
});
rush.big?.(document.documentElement.classList.contains('bigtx')); rushReady = true; { const d = ft().du; if (d.back0 != null && !d.s0) { d.s0 = 1; const q = F.suggest(d, ownAnts()); d.deck = q.deck; d.tow = q.tow; } } newWave();   // 처음 여는 성은 첫 공격로에 맞춘 배치로 시작한다
 faces = ['me:', 'ant:IWM', 'ant:QLD'].map(k => iconHtml(k, 44)); myFace(); field.sel = rsel;
/** 새 출발 안내. 한 번만 뜬다 */
/** 옆으로 넘기는 줄: 컴퓨터에서도 마우스로 끌거나 휠을 굴려 넘긴다(손가락은 원래대로) */
function dragRows(at) {
  const rowOf = e => { for (const n of e.composedPath()) if (n.nodeType === 1 && n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) return n; return null; }; let r = null, x = 0, s0 = 0, mv = false;
  at.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button || e.target.closest?.('input,textarea')) return; r = rowOf(e); if (r) { x = e.clientX; s0 = r.scrollLeft; mv = false; } });
  addEventListener('pointermove', e => { if (!r) return; const d = e.clientX - x; if (Math.abs(d) > 5) mv = true; if (mv) r.scrollLeft = s0 - d; }); addEventListener('pointerup', () => { if (r && mv) { const stop = e => { e.stopPropagation(); e.preventDefault(); }; addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => removeEventListener('click', stop, true), 0); } r = null; });
  at.addEventListener('wheel', e => { if (e.deltaX || !e.deltaY || e.ctrlKey) return; const n = rowOf(e); if (!n || n.scrollHeight > n.clientHeight + 4) return; const b = n.scrollLeft; n.scrollLeft += e.deltaY; if (n.scrollLeft !== b) e.preventDefault(); }, { passive: false });
}
dragRows(document);
const setNick = t => { const c = GD.checkNick(t, admin.isHost()); if (c) return c.t; acc.nick = t; save(); refresh(); return ''; };
const hello = createHello({ $, modal, close: closeSheet, say, esc, get icon() { return iconHtml('job:none', 84) || iconHtml('ant:QQQ', 84); }, copy: copyText, name: () => acc.nick, setName: setNick, code: () => acc.cloud.code || '', online: () => net.st.status === 'online' || net.st.conn !== 'off', wantCode: () => { if (!acc.cloud.code && net.st.status === 'online') cloudSave(true); }, restore: restoreCode, done: () => { path && path.tick(); } });
/** 미리보기(?try=new&pick): 100단계 가운데 하나를 골라 그 단계에 알맞은 힘으로 바로 해 본다. 아무것도 저장하지 않는다 */
function pickStage() {
  guide.off = 1; guideTo('done'); const b = document.createElement('button'); b.id = 'pickb'; b.textContent = '단계 고르기'; document.querySelector('#app').append(b);
  const go = n => { rush.preview(n); const d = ft().du, lv = Math.round(F.usual(n)); d.w = d.best = n; d.got = n - 1; ft().part = 3000 + n * 900; acc.den.up.atk = acc.den.up.wall = lv; F.ensure(acc.den); const q = F.suggest(d, ownAnts()); d.deck = q.deck; d.tow = q.tow; F.autoUp(ft(), 400); newWave(); rush.preview(n); closeSheet(); selectTab('rush'); rush.show('prep'); refresh(); say(n + '단계 힘으로 맞췄어요', 2200); };
  const open = () => { modal('미리보기 · 단계 고르기', '<p>해 보고 싶은 단계를 눌러요. 여기서 한 것은 저장되지 않아요.</p><div class="pks">' + Array.from({ length: TRI.MADE }, (_, i) => { const q = TRI.at(i + 1); return '<button data-n="' + (i + 1) + '"><b>' + (i + 1) + '</b><span>' + esc(rush.firm(q.boss)) + '</span></button>'; }).join('') + '</div>'); $$('.pks [data-n]').forEach(x => x.onclick = () => go(+x.dataset.n)); };
  b.onclick = open; setInterval(() => { b.hidden = rush.battling(); }, 500); setTimeout(open, 600);
}
/** 50단계를 깬 사람에게 2막을 한 번 알린다 */
function skyHello() {
  if (readonly || rushData.stage <= TRI.LAST || rushData.a2 || rush.battling() || !$('#shade').hidden || document.hidden) return; rushData.a2 = 1; dirty = true; confettiUi(); play('jack');
  modal('👑 월가 정복!', '<div class="skyh"><b>2막 · 하늘 위 월가</b><span>51단계부터 끝이 없어요</span></div><ul class="skyl"><li><b>새 판 쉰 개</b>두더지 오락실, 개미 월드컵, OX 퀴즈, 탄산 왕국, 반도체 대전. 지도도 규칙도 대장도 모두 새로워요.</li><li><b>100단계 최종전</b>쫄병까지 모두 이름 있는 종목이에요. 이겼다 싶을 때를 조심하세요.</li><li><b>시장 이변</b>판마다 금리 인상, 공매도 폭격, 거래 정지 같은 이변이 붙어 같은 판도 다르게 풀어요.</li><li><b>정복 훈장</b>단계를 깰 때마다 훈장을 받아 공격, 체력, 골드를 내 맘대로 키워요. 먼저 다섯 개를 드렸어요.</li><li><b>성 대전도 계속</b>성 50단계 위에도 상대가 기다려요.</li><li><b>왕관과 칭호</b>순위표 이름 앞에 왕관이 달리고, 업적에서 칭호 「월가 정복자」를 달 수 있어요.</li></ul><div class="row"><button class="go" id="skG">훈장 찍으러 가기</button></div>');
  $('#skG').onclick = () => { closeSheet(); selectTab('rush', 'up:medal'); };
}
const confettiUi = () => rush.cheer?.(); setInterval(skyHello, 2500);
function eraSheet() { const v = rushData.vet; modal('🎉 정식 출시!', '<p><b>베타를 마치고 정식으로 문을 열었어요.</b> 러시와 성 대전이 50단계로 새로 태어났어요. 러시는 쉰 판이 모두 달라요. 다음 판에는 무엇이 나올까요?</p><div class="box">' + pair('처음부터', '레벨 · 골드 · 동료 · 장비 · 단계') + pair('그대로', '이름 · 친구 · 글 · 꾸미기 · 모의투자') + '</div>' + (v ? '<div class="box">' + pair('지난 기록', '러시 ' + v.st + '단계 · 성 ' + v.w + '단계') + pair('선물', '칭호 ‘' + ERA.VET + '’ · 각설탕 ' + (v.n * ERA.PULL).toLocaleString() + '개') + '</div><p class="tiny">각설탕으로 뽑기를 ' + v.n + '번쯤 할 수 있어요. 지난 기록은 이 기기에 한 벌 남겨 두었어요.</p>' : '') + '<button class="go wide" id="okb">새로 시작하기</button>'); }

// ── 길잡이(규칙 shared/path.js, 화면 path.js). 기록은 따로 두고, 없어져도 진행에는 영향이 없다
const PATHK = 'ac2:v1:path', nextUp = k => D.KINDS.includes(k) || k === 'camp' ? roomCost(k) : 0;
path = createPath({
  $, modal, close: closeSheet, say, play, icon, sugar: w => SUGAR.replace(/width="\d+" height="\d+"/, 'width="' + w + '" height="' + w + '"'), ricon: (k, w) => { const q = rush.icon(k, w * 2); return '<img alt="" width="' + w + '" height="' + w + '" src="' + q.toDataURL() + '">'; }, root: () => $('#rush').shadowRoot, readonly: () => readonly, isNew: first,
  load: () => { try { return store.getItem(PATHK); } catch { return ''; } }, save: v => SV.writeAll(store, [[PATHK, v]]), tab: () => ui.tab, dv: () => fortOn() ? 'fort' : 'nest', look: v => view(v), battling: () => rush.battling(), deck: n => { if (deck.step() !== n) deck.set(n, true); },
  view: () => { const f = ft(), a = rush.pathInfo(); return { ...a, runs: rushData.rec.runs | 0, stage: rushData.stage, atk: rushData.up.atk | 0, eq: rushData.eq.filter(Boolean).length, pulls: rushData.stat.pulls | 0, chars: Object.keys(rushData.ch).length, lead: rushData.lead, earn: acc.den.up.earn, fwin: f.win | 0, fbest: f.du.best | 0, fants: f.du.deck.filter(v => v.startsWith('a:')).length, flv: Object.values({ ...f.lv, ...f.du.lv, }).reduce((x, y) => x + (y | 0), 0), part: f.part | 0, dun: rushData.stat.dun | 0, att: acc.den.att.n | 0, camp: acc.den.rx.camp | 0, trips: rushData.ex.length + (rushData.stat.trip | 0), job: rushData.job, plus: rushData.stat.plus | 0, loop: !!rushData.set.loop, gold: acc.gold, sugar: rushData.sugar, stone: rushData.stone | 0, old: acc.stats.rounds > 0, works: acc.den.wk ? { ore: acc.den.wk.o?.a?.length | 0, hire: (acc.den.wk.m?.p ?? -1) >= 0 ? 1 : 0, drill: acc.den.wk.t?.a ? 1 : 0, dig: acc.den.wk.g?.n | 0 } : null }; },
  cost: () => ({ earn: nextUp('earn'), camp: nextUp('camp'), fup: Math.min(...Object.keys(F.UPS).map(k => F.upCost(ft(), k))), ...rush.pathCost() }),
  give: o => { if (readonly) return; if (o.gold) D.gain(acc, o.gold, 'path'); for (const k of ['sugar', 'stone']) if (o[k]) rushData[k] = (rushData[k] || 0) + o[k]; if (o.part) ft().part = (ft().part || 0) + o.part; if (o.ants || o.gear) rush.pathGift(o); if (o.en) rush.enAdd(o.en); dirty = true; save(); refresh(); },
  taught: () => { guide.step = 'done'; saveGuide(); refresh(); layout(); }, reset: () => { closeSheet(); menu(false); rush.closeSheet && rush.closeSheet(); }, onOpen: () => { $('#app').classList.toggle('learn', path?.on()); refresh(); visitPaint(); badge(); }, grad: () => { rushData.ttl ||= '고수'; dirty = true; save(); },
});
if (TRY) { acc.nick = '체험 개미'; refresh(); $('#tryn').hidden = false; setTimeout(() => { $('#tryn').hidden = true; }, 7000); if (params.has('pick')) { path.off(); pickStage(); } }
/** 설정 화면의 '길잡이 다시 보기' */
const guideAgain = window.guideAgain = () => { closeSheet(); path.again(); };
// 땅속 일터는 단계뿐 아니라 길잡이 차례도 지킨다(놀던 사람은 path.can 이 늘 참)
lockGate.f = k => { const q = { ore: 'wk_mine', hire: 'wk_merc', drill: 'wk_train', dig: 'wk_dig' }[k]; return !q || canP(q); };
$('#qhelp').onclick = () => path.help();

// ── 시작
buildSkills(); ctl(); applyOpt();
// 새로고침해도 보던 탭으로 돌아온다. 처음 온 사람과 첫 안내 중에는 늘 성에서 시작한다
selectTab([params.get('tab'), first || guideOn('new') ? 'den' : ui.tab].find(k => ['den', 'rush', 'plaza', 'signal'].includes(k)) || 'den');
try { if (sessionStorage.getItem('ac2:m1:stale')) { sessionStorage.removeItem('ac2:m1:stale'); setTimeout(() => say('다른 창에서 더 논 기록이 있어서, 그 기록으로 다시 열었어요', 4200), 1200); } } catch { /* 안내만 빠진다 */ }
if (readonly) { $('#ro').hidden = false; if (frozen) { $('#ro').textContent = '기록을 읽지 못했어요 · 눌러서 고르기'; frozenSheet(); } }
if (first && !readonly) { acc.den.last = Date.now(); const go = () => { deck.set(0, true); guideTo('new'); saveGuide(); }; if (era.k === 'reset') { eraSheet(); $('#okb').onclick = closeSheet; } else if (!params.has('nohello') && (!OFFLINE || params.has('hello'))) setTimeout(() => { if ($('#shade').hidden) hello.start(); }, 350); go(); }
else if (!readonly) restReward();
// 시작 자금은 예전과 똑같이 한 번만 넣고, 안내는 모의투자를 처음 열 때 한다
if (!readonly) { const u = M.welcomeSeed(acc.invest); if (u) { ui.seedNote = u; save(); } ui.seenVer = 'm2'; saveUi(); }
badge(); refresh(); requestAnimationFrame(loop); signals.load();
if (Object.keys(acc.invest.book.pos || {}).length) loadCity();       // 보유 종목이 있으면 하루 한 번 정산이 필요
(async () => {
  whoLine();
  if (await net.connect()) {
    net.joinRoom(() => ({ nick: pubNick(), ...rush.pres(), title: rush.battling() ? '출격 중 St' + rushData.sel : rushData.ttl || levelTitle(acc.level) }));
    net.watchQuotes(WATCHM.map(w => w.sym)); setInterval(() => { if (!$('#stock').hidden) quotes.refreshTick(hotSyms()); }, 5000);
    net.watchBoard(onBoard); net.watchGrant(onGrant); admin.resume(); const vi = () => ({ n: acc.nick, rm: PG.pack({ tab: ui.tab, job: rushData.job, st: rushData.stage, w: ft().du.best, lv: acc.level, pow: rushReady ? rush.power?.() || 1 : 1, min: rushData.stat?.pm, loss: Array.isArray(rushData.fs) && rushData.fs[0] === rushData.stage ? rushData.fs[1] : 0, cf: ft().du.fail, runs: rushData.rec?.runs }) }); net.visitStart(vi); setInterval(() => { if (!document.hidden) { if (!readonly && rushData.stat) { rushData.stat.pm = (rushData.stat.pm | 0) + 1; dirty = true; } net.visitTouch(vi); publishInvest(); if (++rsN % 5 === 1 && rushData.stage > 1) publishRush(); } }, 60000);
    $('#chatsys').textContent = '모두에게 보이는 광장이에요. 이름을 누르면 차단하거나 신고할 수 있어요.'; cloudSave(true); publishDen(); publishDuel(); const pull = () => net.readNews().then(setNews).catch(() => {}); pull(); setInterval(pull, 900000);
  } else {
    $('#chatsys').textContent = '서버에 연결되지 않아 봇과 이야기하는 연습 광장이에요.';
  }
  whoLine(); stock.render(); refresh(); if (ui.tab === 'plaza') plzView(ui.plz);
  botTick(true); setInterval(() => { if (!document.hidden) { botTick(); comTick(); } }, 20000); realm.look().then(() => refresh()).catch(() => {}); pals.start();
})();
window.__ac2 = { mkt, board, social, notice, gifts, fightNow: () => fight, cloudState: () => ({ conn: net.st.conn, busy: cloudBusy, due: cloudDue, clash: !!clash, readonly, next: !!cloudNext }), pals, botTick, rush, snap: () => JSON.parse(JSON.stringify({ acc, rush: rushData, first, cloudErr, fight, tab: ui.tab, net: net.st.status, weak, guest: guest && guest.sym, guide, clash: clash && clash.k, frozen, saveErr })), back, guideTo: OFFLINE || LOCAL ? k => { guideTo(k); if (k === 'done') path.off(); } : undefined, path, guideAgain, safe: SV, store: OFFLINE ? store : undefined, cam: () => ({ y: field.cam, max: field.max() }), home, works, WK, unlocked, lockGate, pay: payFly, wk: OFFLINE ? () => acc.den.wk : undefined, rx: OFFLINE ? (k, n) => { acc.den.rx[k] = n; } : undefined, day: dayKey, fort, F, realm, beginFoe: OFFLINE ? f => { newWave(f); fort.clear(); refresh(); } : undefined, view, fortOn, ftSet: OFFLINE ? (w, o) => { const f = ft(); f.du.w = w; f.du.best = Math.max(f.du.best, w); Object.assign(f, o); F.ensure(acc.den); newWave(); refresh(); } : undefined, duelSet: OFFLINE ? (w, o) => { const f = ft(); f.du.w = w; f.du.best = Math.max(f.du.best, w); f.du.back = 0; Object.assign(f.du, o || F.suggest(f.du, ownAnts())); acc.den.up.atk = acc.den.up.wall = Math.max(1, Math.round(F.usual(w))); F.ensure(acc.den); newWave(); refresh(); } : undefined, nest: field, deck, plzDeck, ui, board, room: pickRoom, X, sec: n => { for (let i = 0; i < Math.min(n, 5000) * 10; i++) tick(); hud(); refresh(); }, snd: () => snd.state(), frames: () => frameN, bgm, opt: OPT, setg, settingSheet, give: OFFLINE ? n => { D.gain(acc, n, 'test'); refresh(); } : undefined, set: OFFLINE ? (w, up) => { acc.den.wave = w; acc.den.best = Math.max(w, acc.den.best); if (up) acc.den.up = up; buildSkills(); newWave(); refresh(); } : undefined, callGuest: OFFLINE ? () => { guestAt = 0; guestTick(); } : undefined, visitSheet, cloudNow: LOCAL ? () => { cloudSeen = 0; return cloudSave(true); } : undefined, admin, tune, onBoard, invest: () => acc.invest, loadCity, netTest: LOCAL ? (f, ...a) => net[f](...a) : undefined, stockRender: OFFLINE ? () => stock.render() : undefined, buyTest: LOCAL ? (s, q) => stock.buyTest(s, q) : undefined, callVisit: OFFLINE ? t => { ui.known = (ui.known || []).filter(q => q !== t); ui.visits = [t]; visitTick(); if (visit) visit.x = 268; return visit && visit.sym; } : undefined, news: OFFLINE ? setNews : undefined, rest: OFFLINE ? h => { closeSheet(); acc.den.last = Date.now() - h * 3600000; restReward(); } : undefined, sim: SIM, book: () => JSON.parse(JSON.stringify(acc.invest.book)), orders: () => stock.processReserves(), signals: () => signals.state(), cloud: OFFLINE ? undefined : () => cloudSave(true), tab: selectTab, accTest: LOCAL ? () => acc : undefined, econ: OFFLINE ? { M, acc: () => acc, perMin: () => M.perMin(acc.den, rushData.stage), harvest, spend: f => { const cap = acc.gold * f; let u = 0, n = 0; while (n < 99) { const k = M.autoPick(acc.den), c = M.costOf(acc.den, k); if (u + c > cap || !M.up(acc, k, false, rushData.stage)) break; u += c; n++; } return n; }, up: k => M.up(acc, k) } : undefined };
// ── 앱 껍데기(boot.js)와 이어지는 곳: 저장 멈추기, 전투 중인지, 다시 받기, 다 열렸다는 신호
Object.assign(window.__shell ||= {}, { freeze: () => { readonly = true; }, readonly: () => readonly, battling: () => rush.battling() });
addEventListener('ac2:retry', () => { loadMood(); signals.load(); net.wake?.(); });
if (moveErr && moveErr !== 'moved' && !frozen) say('기록을 새 모양으로 옮기지 못해 예전 그대로 두었어요', 4000);
// ── 달라진 점: 전부터 하던 사람에게 판이 바뀐 뒤 한 번만 보여 준다
const NEWS_REL = RELEASES[0].v;
const relNews = force => { force = force === true; if (ui.rel === NEWS_REL && !force) return; if (force) ui.rel = ''; const old = force === true || rushReady && rushData.rec?.runs > 0 && !guideOn('new', 'play', 'won'); const show = () => { if (ui.rel === NEWS_REL) return; if (!$('#shade').hidden || rush.battling() || document.hidden) { setTimeout(show, 4000); return; } ui.rel = NEWS_REL; saveUi(); ui.nrel = NEWS_REL; saveUi(); notDot(); modal('달라진 점', notice.list(RELEASES[0]) + '<p class="tiny">메뉴 → 공지사항에서 언제든 다시 볼 수 있어요.</p><button class="go wide" id="nwok">좋아요</button>'); $('#nwok').onclick = closeSheet; }; if (old && !SIM) show(); else { ui.rel = ui.nrel = NEWS_REL; saveUi(); notDot(); } }; window.__ac2.relNews = relNews; if (!OFFLINE && !LOCAL) setTimeout(relNews, 3500);
dispatchEvent(new Event('ac2:ready'));
