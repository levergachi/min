// 주식개미 2D(merge.html) 서비스워커. 등록 범위가 './merge.html' 이라 본편(index.html)과 3D 개미시티는 맡지 않는다.
// - 화면(merge.html): 네트워크 먼저, 2.5초 안에 안 오면 저장된 화면. 저장된 화면과 파일은 늘 같은 버전끼리 묶여 있다(아래 V 칸 하나).
// - ?v= 가 붙은 파일: 저장된 것 먼저(이름에 버전이 있어 내용이 바뀌지 않는다). 버전 표시가 없는 아이콘·설정: 저장된 것을 쓰고 뒤에서 새로 받는다.
// - 자료(json): 네트워크 먼저, 안 되면 마지막으로 받은 것.
// - 다른 주소(Firebase·구글·시세 서버), GET 이 아닌 요청, 새 버전 확인(?chk=)은 손대지 않는다.
// 새 판을 낼 때: CACHE_V 를 화면의 ?v= 와 같게 바꾸고 `node tools/ant2_sw_list.mjs` 로 목록을 다시 만든다(tests/sw.test.mjs 가 확인한다).
const CACHE_V = 'm2-31', PRE = 'ac2app-', SHELL = PRE + 'shell-' + CACHE_V, DATA = PRE + 'data';
/* 목록 시작 */
const LIST = [
  '../config.js',
  'css/den.css?v=n3',
  'css/duel.css?v=m2-31',
  'css/fort.css?v=m2-31',
  'css/home.css?v=m2-31',
  'css/merge.css?v=m2-31',
  'css/mktab.css?v=m2-31',
  'css/neat.css?v=m2-31',
  'css/pals.css?v=m2-31',
  'css/path.css?v=m2-31',
  'css/quest.css?v=m2-31',
  'css/realm.css?v=m2-31',
  'css/season.css?v=m2-31',
  'css/settings.css?v=m2-31',
  'css/shell.css?v=m2-31',
  'css/stock.css?v=m2-31',
  'css/story.css?v=m2-31',
  'icons/apple-touch-180.png',
  'icons/favicon-48.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'manifest.webmanifest',
  'shared/absence.js?v=p2-9',
  'shared/account.js?v=p2-9',
  'shared/apartment.js?v=p2-9',
  'shared/botgame.js?v=m2-31',
  'shared/cal27.js?v=m2-31',
  'shared/codex_bonus.js?v=p2-9',
  'shared/combo.js?v=m2-31',
  'shared/curve.js?v=m2-31',
  'shared/den.js?v=n2',
  'shared/duel.js?v=m2-31',
  'shared/economy.js?v=p2-9',
  'shared/era.js?v=m2-31',
  'shared/foe.js?v=m2-31',
  'shared/fort.js?v=m2-31',
  'shared/gift.js?v=m2-31',
  'shared/grow.js?v=m2-31',
  'shared/invest.js?v=p2-9',
  'shared/jobs.js?v=m2-31',
  'shared/ledger.js?v=m2-31',
  'shared/lever.js?v=p2-9',
  'shared/lostfound.js?v=p2-9',
  'shared/market.js?v=p2-9',
  'shared/merge.js?v=m2-31',
  'shared/merge3.js?v=p2-9',
  'shared/mkt.js?v=m2-31',
  'shared/orders.js?v=p2-9',
  'shared/pals.js?v=m2-31',
  'shared/path.js?v=m2-31',
  'shared/portfolio.js?v=p2-9',
  'shared/progress.js?v=m2-31',
  'shared/pvp.js?v=m2-31',
  'shared/realm.js?v=m2-31',
  'shared/reserve.js?v=p2-9',
  'shared/road.js?v=m2-31',
  'shared/rpg.js?v=m2-31',
  'shared/season.js?v=m2-31',
  'shared/settle3x.js?v=p2-9',
  'shared/skills.js?v=m2-31',
  'shared/sky.js?v=m2-31',
  'shared/slot.js?v=p2-9',
  'shared/social.js?v=m2-31',
  'shared/squad.js?v=p2-9',
  'shared/stam.js?v=m2-31',
  'shared/team.js?v=m2-31',
  'shared/themes.js?v=p2-9',
  'shared/trial.js?v=m2-31',
  'shared/trial3.js?v=m2-31',
  'shared/twist.js?v=m2-31',
  'shared/unit.js?v=m2-31',
  'shared/works.js?v=m2-31',
  'src/city.js?v=p2-9',
  'src/merge/admin.js?v=m2-31',
  'src/merge/beasts.js?v=m2',
  'src/merge/bgm.js?v=m2-31',
  'src/merge/board.js?v=m2-31',
  'src/merge/boot.js?v=m2-31',
  'src/merge/botlife.js?v=m2-31',
  'src/merge/city.js?v=m2-31',
  'src/merge/city_art.js?v=m2-31',
  'src/merge/crew.js?v=m2-31',
  'src/merge/data.js?v=m2-31',
  'src/merge/duel.js?v=m2-31',
  'src/merge/facts.js?v=m2-3',
  'src/merge/firms.js?v=m2-31',
  'src/merge/foes.js?v=m2-31',
  'src/merge/fx.js?v=m2-31',
  'src/merge/gifts.js?v=m2-31',
  'src/merge/gim.js?v=m2-31',
  'src/merge/guard.js?v=m2-31',
  'src/merge/hello.js?v=m2-31',
  'src/merge/hold.js?v=m2-31',
  'src/merge/home.js?v=m2-31',
  'src/merge/lega.js?v=m2-31',
  'src/merge/looks.js?v=m2-31',
  'src/merge/main.js?v=m2-31',
  'src/merge/maps.js?v=m2-31',
  'src/merge/market.js?v=m2-31',
  'src/merge/mktab.js?v=m2-31',
  'src/merge/nest.js?v=m2-31',
  'src/merge/net.js?v=m2-31',
  'src/merge/notice.js?v=m2-31',
  'src/merge/pals.js?v=m2-31',
  'src/merge/path.js?v=m2-31',
  'src/merge/quest.js?v=m2-31',
  'src/merge/react.js?v=m2-31',
  'src/merge/realm_ui.js?v=m2-31',
  'src/merge/rega.js?v=m2-31',
  'src/merge/roster.js?v=m2-31',
  'src/merge/rush.js?v=m2-31',
  'src/merge/rush_ui.js?v=m2-31',
  'src/merge/safe.js?v=m2-31',
  'src/merge/samples.js?v=m2-31',
  'src/merge/save_io.js?v=m2-31',
  'src/merge/save_ui.js?v=m2-31',
  'src/merge/season.js?v=m2-31',
  'src/merge/settings.js?v=m2-31',
  'src/merge/sfxmap.js?v=m2-31',
  'src/merge/show.js?v=m2-31',
  'src/merge/sigbot.js?v=m2-31',
  'src/merge/signals.js?v=m2-31',
  'src/merge/social.js?v=m2-31',
  'src/merge/sound.js?v=m2-31',
  'src/merge/species.js?v=m2-31',
  'src/merge/stages.js?v=m2-31',
  'src/merge/stages2.js?v=m2-31',
  'src/merge/stages3.js?v=m2-31',
  'src/merge/stock.js?v=m2-31',
  'src/merge/story.js?v=m2-31',
  'src/merge/style.js?v=m2-31',
  'src/merge/thrill.js?v=m2-31',
  'src/merge/universe.js?v=m2-31',
  'src/merge/works_ui.js?v=m2-31',
  'src/quotes.js?v=p2-9'
];
/* 목록 끝 */
const PAGE = 'merge.html', BASE = new URL('./', self.location).pathname, abs = f => new URL(f, self.location).href;

self.addEventListener('install', e => { e.waitUntil((async () => {
  const c = await caches.open(SHELL), html = await fetch(abs(PAGE), { cache: 'no-cache' }); if (!html.ok || !(await html.clone().text()).includes('main.js?v=' + CACHE_V)) throw new Error('version');   // 올리는 도중이면 다음에 다시
  let i = 0; const work = async () => { while (i < LIST.length) { const u = abs(LIST[i++]), r = await fetch(u, { cache: 'no-cache' }); if (!r.ok) throw new Error(u); await c.put(u, r); } }; await Promise.all(Array.from({ length: 6 }, work)); await c.put(abs(PAGE), html); await self.skipWaiting();
})()); });
self.addEventListener('activate', e => { e.waitUntil((async () => {
  const old = (await caches.keys()).filter(k => k.startsWith(PRE + 'shell-') && k !== SHELL); await Promise.all(old.slice(0, -1).map(k => caches.delete(k)));   // 바로 앞 버전 하나는 아직 열려 있는 화면을 위해 남긴다
  await self.clients.claim();
})()); });

const late = ms => new Promise((_, no) => setTimeout(() => no(new Error('late')), ms));
async function page(r) {
  const c = await caches.open(SHELL), net = fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }).then(x => { if (!x.ok && x.status !== 404) throw new Error('bad'); return x; }), kept = await c.match(abs(PAGE)); net.catch(() => {});
  if (!kept) return net; try { return await Promise.race([net, late(2500)]); } catch { return kept; }
}
async function file(r, versioned) {
  const c = await caches.open(SHELL), hit = await c.match(r) || (versioned ? await caches.match(r) : null), pull = () => fetch(r).then(x => { if (x.ok && x.type === 'basic') c.put(r, x.clone()).catch(() => {}); return x; });
  if (hit) { if (!versioned) pull().catch(() => {}); return hit; } return pull();
}
async function data(r) {
  const c = await caches.open(DATA), k = r.url.split('?')[0]; try { const x = await Promise.race([fetch(r), late(9000)]); if (x.ok && x.type === 'basic') c.put(k, x.clone()).catch(() => {}); if (x.ok) return x; return await c.match(k) || x; } catch (e) { const x = await c.match(k); if (x) return x; throw e; }
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== self.location.origin || u.searchParams.has('chk') || r.headers.has('range')) return;
  if (r.mode === 'navigate') { if (u.pathname === BASE + PAGE) e.respondWith(page(r)); return; }
  if (/\.json$/.test(u.pathname)) { e.respondWith(data(r)); return; }
  const v = u.searchParams.has('v'); if (v ? u.pathname.startsWith(BASE) && /\.(js|css|mp3)$/.test(u.pathname) : LIST.some(f => abs(f) === u.href)) e.respondWith(file(r, v));
});
