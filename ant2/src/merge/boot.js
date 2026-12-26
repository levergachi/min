// 앱 껍데기: 여는 화면 · 오류 복구 · 연결 띠 · 서비스워커와 새 버전 알림.
// 게임(main.js)과 따로 읽힌다. main.js 가 통째로 안 열려도 이 파일은 살아서 기록을 지킨다. 이 파일도 안 열리면 merge.html 안의 짧은 글이 나온다.
import * as IO from './save_io.js?v=m2-13';
const q = new URLSearchParams(location.search), TEST = q.has('offline') || q.get('try') === 'new', B = window.__boot ||= { t: Date.now(), e: [] }, $ = s => document.querySelector(s);
const el = (t, id, h) => { const e = document.createElement(t); e.id = id; if (h) e.innerHTML = h; return e; };
const store = (() => { try { return IO.mapStore(localStorage); } catch { return null; } })();
const sess = { get: () => { try { return JSON.parse(sessionStorage.getItem('ac2app:fail') || '[]').filter(t => Date.now() - t < 600e3); } catch { return []; } }, set: L => { try { L.length ? sessionStorage.setItem('ac2app:fail', JSON.stringify(L.slice(-9))) : sessionStorage.removeItem('ac2app:fail'); } catch { /* 막힌 환경 */ } } };
/** main.js 가 채워 주는 것: freeze() 저장 멈추기 · battling() */
const shell = window.__shell = { REL: IO.REL };
let ready = false, dead = false;

// ── 여는 화면: 준비되면 사라진다(짧아도 0.8초는 보여 준다)
const sp = $('#sp');
function splashOff() { if (!sp || sp.dataset.off) return; sp.dataset.off = 1; const wait = sp.hidden ? 0 : Math.max(0, 800 - (Date.now() - B.t)); sp.classList.add('full'); setTimeout(() => { sp.classList.add('out'); setTimeout(() => sp.remove(), 260); }, wait); }
if (sp && !sp.hidden) { setTimeout(() => { if (!ready && !dead) $('#spt').textContent = '처음에는 조금 걸려요'; }, 5000); setTimeout(() => { if (!ready && !dead) sp.classList.add('slow'); }, 20000); }
addEventListener('ac2:ready', () => { if (dead) return; ready = true; splashOff(); setTimeout(() => { if (!dead) sess.set([]); }, 20000); setTimeout(checkNew, 30000); netTick(); if (store) try { if (!shell.readonly?.()) IO.dailyBackup(store); } catch { /* 자리 부족 */ } });

// ── 오류 복구: 게임이 아예 못 열렸거나, 그리는 중에 같은 오류가 쏟아질 때만. 통신 실패나 다른 곳의 스크립트 오류는 세지 않는다
const OURS = f => { try { const u = new URL(f, location.href); return u.origin === location.origin && /\/ant2\/(src|shared)\//.test(u.pathname); } catch { return false; } };
let hits = [];
function onErr(e) {
  if (dead || !OURS(e.f)) return; if (e.k === 'load') { if (!ready) fatal('load', e.f); return; } if (!ready) { fatal('boot', e.m); return; }
  const t = performance.now(); hits = hits.filter(x => t - x < 4000); hits.push(t); if (hits.length >= 12) fatal('loop', e.m);
}
B.on = onErr; B.e.splice(0).forEach(onErr);
const down = (name, text) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
shell.down = down;
/** 저장된 화면 파일(기록 아님)을 비운다. 상한 파일이 남아 계속 실패하는 경우를 푼다 */
async function dropFiles() { try { for (const k of await caches.keys()) if (k.startsWith('ac2app-')) await caches.delete(k); const r = await navigator.serviceWorker?.getRegistration('./merge.html'); if (r && new URL(r.scope).pathname.endsWith('/merge.html')) await r.unregister(); } catch { /* 없는 기능 */ } }
const again = () => { try { sessionStorage.setItem('ac2:m1:takeover', '1'); } catch { /* 막힌 환경 */ } location.reload(); };
shell.again = again;
const when = t => new Date(t).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });
/** 백업을 사람이 고를 수 있게 한 줄로 */
shell.sayBackup = b => { let a = {}, r = {}; try { a = JSON.parse(b.box.practice || '{}'); r = JSON.parse(b.box.rush || '{}'); } catch { /* 숫자 없이 */ } return when(b.at) + ' · 레벨 ' + ((+a.level | 0) || '?') + ' · ' + ((+r.stage | 0) || '?') + '단계'; };
function fatal(k, m) {
  if (dead) return; dead = true; try { shell.freeze?.(); } catch { /* 이미 멈춤 */ } const L = [...sess.get(), Date.now()]; sess.set(L); if (sp) sp.remove();
  const bs = store ? IO.backups(store) : [], e = el('div', 'oops', '<div role="alertdialog" aria-labelledby="oh"><h1 id="oh">문제가 생겼어요</h1><p>기록은 안전해요. 이 기기에 그대로 있어요.</p>' + (navigator.onLine ? '' : '<p>지금 인터넷이 끊겨 있어요. 연결한 뒤 다시 시작해 보세요.</p>') + (L.length > 1 ? '<p>다시 시작하면 화면 파일도 새로 받아요.</p>' : '') + '<button id="oA" class="go">다시 시작</button><button id="oB" class="sub">세이브 백업 복원</button><div id="oL" hidden></div><button id="oC" class="sub">기록 내보내기</button><p id="oM" role="status"></p><small></small></div>');
  e.querySelector('small').textContent = '알림 번호 ' + k + ' · ' + IO.REL + (m ? ' · ' + String(m).replace(location.origin, '').slice(0, 90) : ''); document.body.append(e); $('#oA').focus({ preventScroll: true });
  $('#oA').onclick = async () => { $('#oA').disabled = true; if (L.length > 1) await dropFiles(); again(); };
  $('#oB').onclick = () => { const o = $('#oL'); o.hidden = !o.hidden; o.textContent = ''; if (!bs.length) { o.textContent = '아직 만들어 둔 백업이 없어요.'; return; } for (const b of bs) { const c = document.createElement('button'); c.className = 'sub'; c.textContent = shell.sayBackup(b); c.onclick = () => { if (!c.dataset.a) { c.dataset.a = 1; c.textContent = '한 번 더 누르면 이 백업으로 돌아가요. 지금 기록도 백업해요'; return; } const x = IO.restoreBackup(store, b.key); if (x) $('#oM').textContent = '저장 공간이 부족해서 바꾸지 않았어요.'; else again(); }; o.append(c); } };
  $('#oC').onclick = () => { try { const a = JSON.parse(store.getItem('ac2:v1:practice')), r = JSON.parse(store.getItem('ac2:v1:rush')); if (!a || !r) throw 0; down('antcity-save.json', IO.pack(a, r, { key: IO.deviceKey(store) })); $('#oM').textContent = '파일로 내보냈어요. 설정의 계정·저장에서 다시 가져올 수 있어요.'; } catch { $('#oM').textContent = '기록을 읽지 못해 내보내지 못했어요. 원본은 그대로 있어요.'; } };
}
shell.fatal = OK => { if (OK === 'test') fatal('test', ''); };

// ── 연결 띠: 2초 넘게 끊겼을 때만. 전투 중에는 화면을 가리지 않게 숨긴다
let net = '', netT = 0, badData = new Set(); const bar = el('div', 'netb', '<span role="status"></span><button>다시 시도</button>'); bar.hidden = true; const app = $('#app'); app?.prepend(bar);
function netShow(k) { net = k; const s = bar.firstChild, t = k === 'off' ? '오프라인 · 저장된 화면이에요' : k === 'data' ? '시세를 새로 받지 못했어요 · 저장된 값이에요' : k === 'on' ? '다시 연결됐어요' : ''; if (s.textContent !== t) s.textContent = t; bar.dataset.k = k; netFit(); }
function netFit() { const on = !!net && !app.classList.contains('fight'); if (bar.hidden === !on && app.classList.contains('net') === on) return; bar.hidden = !on; app.classList.toggle('net', on); dispatchEvent(new Event('resize')); }
function netTick() { clearTimeout(netT); const bad = navigator.onLine === false ? 'off' : badData.size && (!TEST || q.has('net')) ? 'data' : ''; if (bad === net) return; if (!bad && (net === '' || net === 'on')) return; netT = setTimeout(() => { if (bad) netShow(bad); else { netShow('on'); netT = setTimeout(() => netShow(''), 2000); } }, bad ? 2000 : 300); }
if (app) { new MutationObserver(netFit).observe(app, { attributes: true, attributeFilter: ['class'] }); for (const n of ['online', 'offline']) addEventListener(n, () => { netTick(); if (n === 'online') dispatchEvent(new Event('ac2:retry')); });
  /** 시세·뉴스를 받는 쪽이 알려 준다: dispatchEvent(new CustomEvent('ac2:data', {detail:{k:'news', ok:false}})) */
  addEventListener('ac2:data', e => { const d = e.detail || {}; if (d.ok) badData.delete(d.k); else badData.add(d.k); netTick(); });
  bar.lastChild.onclick = () => { bar.firstChild.textContent = '다시 불러오는 중이에요'; dispatchEvent(new Event('ac2:retry')); setTimeout(() => { if (net && net !== 'on') netShow(net); }, 2500); }; }

// ── 새 버전: 켜 둔 채 새 판이 올라오면 작은 알림. 전투 중에는 기다린다
let chkAt = 0, newV = '';
async function checkNew() { if (dead || TEST && !q.has('sw') || navigator.onLine === false || Date.now() - chkAt < 240e3) return; chkAt = Date.now(); try { const r = await fetch('merge.html?chk=' + chkAt, { cache: 'no-store' }); if (!r.ok) return; const m = (await r.text()).match(/src\/merge\/main\.js\?v=([\w.-]{1,24})/); if (m && m[1] !== IO.REL) { newV = m[1]; newShow(); } } catch { /* 다음에 */ } }
shell.checkNew = () => { chkAt = 0; return checkNew(); };
function newShow() { if (!newV || $('#newv')) return; if (shell.battling?.()) { setTimeout(newShow, 5000); return; } const b = el('div', 'newv', '<span role="status">새 버전이 있어요</span><button class="r">새로고침</button><button class="x" aria-label="나중에">✕</button>'); app.append(b); b.querySelector('.r').onclick = () => location.reload(); b.querySelector('.x').onclick = () => { b.remove(); newV = ''; chkAt = Date.now() + 1800e3; }; }
document.addEventListener('visibilitychange', () => { if (!document.hidden && ready) checkNew(); }); setInterval(() => { if (!document.hidden && ready) checkNew(); }, 900e3);

// ── 서비스워커: merge.html 만 맡는다. 본편(index.html)과 3D 는 건드리지 않는다. 이미 있으면 새 파일이 나왔는지 바로 물어본다(update)
if ('serviceWorker' in navigator && isSecureContext && (!TEST || q.has('sw'))) { const go = () => navigator.serviceWorker.register('sw.js', { scope: './merge.html', updateViaCache: 'none' }).then(r => r.active && !r.installing && r.update()).catch(() => {}); if (document.readyState === 'complete') setTimeout(go, 1500); else addEventListener('load', () => setTimeout(go, 1500)); }
