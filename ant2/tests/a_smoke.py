"""앱 껍데기 화면 시험: 여는 화면 · 서비스워커 · 오프라인 · 새 버전 · 세이브 · 오류 복구 · 노치.  CHROME · FIXTURES · SHOTS"""
import functools, http.server, json, os, re, shutil, socketserver, sys, tempfile, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FX = os.environ.get('FIXTURES', ''); SH = os.environ.get('SHOTS', '')
if SH: os.makedirs(SH, exist_ok=True)
SITE = tempfile.mkdtemp(); shutil.copytree(ROOT + '/ant2', SITE + '/min/ant2', ignore=shutil.ignore_patterns('tests', 'node_modules', '__pycache__')); [shutil.copy(ROOT + '/' + f, SITE + '/min/' + f) for f in ('sw.js', 'icon-192.png')]
open(SITE + '/min/config.js', 'w').write('window.LEVER_CONFIG={firebase:null,links:[]};')
for n in ('data', 'charts', 'stocks'):
    if FX: shutil.copy(f'{FX}/{n}.json', f'{SITE}/{n}.json')
SLOW = {'ms': 0, 'js': 0}
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
    def end_headers(s): s.send_header('Cache-Control', 'max-age=0'); super().end_headers()
    def do_GET(s):
        if SLOW['ms'] and 'merge.html' in s.path: time.sleep(SLOW['ms'] / 1000)
        if SLOW['js'] and 'merge/main.js' in s.path: time.sleep(SLOW['js'] / 1000)
        try: super().do_GET()
        except (BrokenPipeError, ConnectionResetError): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=SITE)); srv.daemon_threads = True; P = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start(); U = f'http://127.0.0.1:{P}/min/ant2/merge.html'
res = [0, 0]
def ck(n, c, x=''): res[0 if c else 1] += 1; print('PASS' if c else 'FAIL', n, '' if c else str(x)[:500], flush=True)
def ctx(b, w=390, h=844, **k): return b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=True, accept_downloads=True, **k)
def page(c, q='', wait=True, init=None):
    g = c.new_page(); g.errs = []; g.bad = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.on('console', lambda m: m.type == 'error' and g.errs.append(m.text[:200])); g.on('response', lambda r: r.status >= 400 and g.bad.append(r.url)); g.set_default_timeout(30000)
    if init: g.add_init_script(init)
    g.goto(U + q)
    if wait: g.wait_for_function('window.__ac2'); g.wait_for_timeout(400)
    return g
snap = lambda g: g.evaluate('__ac2.snap()')
def shot(g, n):
    if SH: g.screenshot(path=f'{SH}/{n}.png')
def done(g): g.evaluate("()=>{__ac2.guideTo('done');document.querySelector('#okb')?.click()}"); g.wait_for_timeout(200)
def acct(g): g.evaluate("document.querySelector('#menu').hidden&&document.querySelector('#menub').click()"); g.click('#menu [data-m=gear]'); g.click('#optabs [data-st=acct]')
RICH = "()=>{const S=__ac2.rush.data;S.stage=S.sel=23;S.gold=54321;S.sugar=777;S.job='value';const D=__ac2.rush.dev;if(D){for(let i=0;i<40;i++)D.addGear(i%6,i%40);for(const c of D.CHARS.slice(0,300))D.gainCh(c.id)}__ac2.rush.refresh()}"
NOX = "()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('#app').scrollWidth<=document.querySelector('#app').clientWidth+1"
SWON = "navigator.serviceWorker.controller&&navigator.serviceWorker.controller.scriptURL.includes('/ant2/sw.js')"
REL = re.search(r'main\.js\?v=([\w.-]+)', open(ROOT + '/ant2/merge.html', encoding='utf-8').read())[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in [(390, 844), (360, 640)]:
        T = f'{w}x{h} '; c = ctx(b, w, h); t0 = time.time(); SLOW['js'] = 900; g = c.new_page(); g.errs = []; g.bad = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.on('console', lambda m: m.type == 'error' and g.errs.append(m.text[:200])); g.on('response', lambda r: r.status >= 400 and g.bad.append(r.url)); g.set_default_timeout(30000); g.goto(U + '?offline=1&splash=1&sw=1', wait_until='commit'); g.wait_for_selector('#sp img'); g.wait_for_timeout(500); shot(g, f'{w}_splash'); SLOW['js'] = 0; g.wait_for_function('window.__ac2'); g.wait_for_selector('#sp', state='detached'); dt = time.time() - t0
        ck(T + '여는 화면이 보였다가 사라진다', .7 < dt < 15, dt); ck(T + '첫 화면 오류 0·실패 요청 0·가로 넘침 0', not g.errs and not g.bad and g.evaluate(NOX), (g.errs, g.bad)); shot(g, f'{w}_home')
        g.wait_for_function(SWON); r = g.evaluate("navigator.serviceWorker.getRegistrations().then(L=>L.map(r=>new URL(r.scope).pathname))"); ck(T + '서비스워커는 merge.html 만 맡는다', r == ['/min/ant2/merge.html'], r)
        done(g); g.evaluate(RICH); g.wait_for_timeout(2300); acct(g); shot(g, f'{w}_acct'); g.evaluate("document.querySelector('.ver').scrollIntoView()"); t = g.inner_text('.ver'); ck(T + '버전과 고지', REL in t and '빌드 2026-12-26' in t and '투자 권유 아님' in t and '실제 주문·결제 없음' in t, t); shot(g, f'{w}_ver')
        # 내보내기 → 고치기 → 가져오기 → 되돌리기
        g.click('#svX'); txt = g.input_value('#svT'); shot(g, f'{w}_export'); ck(T + '내보낸 글자에 계정 번호 없음', '\\"uid\\"' not in txt and len(txt) > 500, len(txt))
        with g.expect_download() as d: g.click('#svF')
        ck(T + '파일로 받기', re.fullmatch(r'antcity-\d{8}\.json', d.value.suggested_filename) and open(d.value.path(), encoding='utf-8').read().count('"body"') == 1, d.value.suggested_filename)
        a0 = json.loads(json.loads(txt)['body']); g.click('#close'); g.evaluate("__ac2.rush.data.stage=2;__ac2.rush.data.gold=5"); acct(g); g.click('#svI'); g.click('#svO'); ck(T + '빈 칸이면 알려 줌', '붙여' in g.inner_text('#svR')); g.fill('#svT', txt[:200]); g.click('#svO'); ck(T + '잘린 글자는 거절', '세이브 글자가 아니' in g.inner_text('#svR'), g.inner_text('#svR')); g.fill('#svT', txt); g.click('#svO'); s = g.inner_text('#svR'); ck(T + '바꾸기 전에 비교를 보여 줌', '2 → 23' in s and '이 기기에서 만든' in s and '골드' in s, s); g.locator('#svP').scroll_into_view_if_needed(); shot(g, f'{w}_import')
        g.click('#svP'); ck(T + '한 번으로는 안 바뀜', snap(g)['rush']['stage'] == 2); g.click('#svP'); g.wait_for_timeout(300); a1 = snap(g)
        same = lambda x, y: json.dumps(x, sort_keys=True) == json.dumps(y, sort_keys=True); ch = [k for k in a0['rush'] if not same(a0['rush'][k], a1['rush'].get(k))]; ck(T + '가져온 러시 기록이 같음', set(ch) <= {'day', 'sea', 'stat', 'free', 'jp'}, ch); diff = [k for k in a0['acc'] if k not in ('cloud', 'ledger', 'den', 'gold', 'uid') and not same(a0['acc'][k], a1['acc'].get(k))]; ck(T + '가져온 계정도 같음·순위 그대로', not diff and not a1['acc'].get('adm') and abs(a1['acc']['gold'] - a0['acc']['gold']) < 5000, (diff, a0['acc']['gold'], a1['acc']['gold']))
        acct(g); g.click('#svU'); g.wait_for_timeout(200); ck(T + '가져오기 전으로 되돌리기', snap(g)['rush']['stage'] == 2)
        o = json.loads(txt); o['sig'] = 'x'; acct(g); g.click('#svI'); g.fill('#svT', json.dumps(o)); g.click('#svO'); s = g.inner_text('#svR'); g.click('#svP'); g.click('#svP'); g.wait_for_timeout(200); ck(T + '다른 곳에서 만든 세이브는 순위에서 빠짐', '순위에 올라가지 않' in s and snap(g)['acc'].get('adm') == 2, s)
        acct(g); g.click('#svB'); g.wait_for_timeout(150); shot(g, f'{w}_backups'); n = g.locator('.svb').count(); L = [g.inner_text(f'.svb >> nth={i}') for i in range(n)]; ck(T + '백업 목록', 1 <= n <= 4 and '단계' in L[0], L); i = next(i for i, t in enumerate(L) if '· 2단계' in t); q = g.locator('.svb button').nth(i); q.click(); q.click(); g.wait_for_timeout(600); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500); s = snap(g); ck(T + '백업으로 되돌리기: 다시 열리고 그때 기록', s['rush']['stage'] == 2 and not g.evaluate("__ac2.cloudState().readonly"), s['rush']['stage'])
        # 오프라인
        g.wait_for_timeout(700); c.set_offline(True); g.wait_for_timeout(2700); ck(T + '끊기면 얇은 띠', g.is_visible('#netb') and '오프라인' in g.inner_text('#netb') and g.evaluate(NOX) and g.evaluate("(()=>{const a=document.querySelector('#netb').getBoundingClientRect(),b=document.querySelector('#top .chip').getBoundingClientRect();return a.bottom<=b.top+1&&a.height<=34})()"), g.evaluate("document.querySelector('#netb').outerHTML")); shot(g, f'{w}_offline')
        g.errs.clear(); g.reload(); g.wait_for_function('window.__ac2', timeout=20000); g.wait_for_timeout(600); s = snap(g); ck(T + '끊긴 채 새로 열어도 저장된 화면과 기록', s['rush']['stage'] == 2 and g.locator('#oops').count() == 0, s['rush']['stage']); g.click('#t-rush'); g.wait_for_timeout(300); g.click('#rush #goBtn'); g.wait_for_timeout(2600); ck(T + '전투 중에는 띠를 숨김', not g.is_visible('#netb') and g.evaluate('__rushState.running')); shot(g, f'{w}_fight_off')
        c.set_offline(False); g.wait_for_timeout(3200); c.set_offline(True); g.wait_for_timeout(300); c.set_offline(False); g.wait_for_timeout(2300); ck(T + '짧게 끊긴 것은 알리지 않음', not g.is_visible('#netb') and not g.evaluate("document.querySelector('#app').classList.contains('net')")); c.close()
    # ── 예전 기록에서 올라오기
    c = ctx(b); g = page(c, '?offline=1'); done(g); g.evaluate(RICH); g.wait_for_timeout(2300); g.evaluate("()=>{const o=JSON.parse(localStorage['ac2:m1:settings']);o.o.vib=0;o.o.vol=40;localStorage.setItem('zz',JSON.stringify(o))}"); old = g.evaluate("({p:localStorage['ac2:m1:practice'],r:localStorage['ac2:m1:rush'],s:localStorage.zz,d:localStorage['ac2:m1:den'],g:localStorage['ac2:m1:guide'],t:localStorage['ac2:m1:path']||''})"); c.close()
    SET = "o=>{for(const [k,v] of [['practice',o.p],['rush',o.r],['settings',o.s],['den',o.d],['guide',o.g],['path',o.t]])if(v)localStorage.setItem('ac2:m1:'+k,v);localStorage.setItem('ac2:m1:meta','{\"schema\":0,\"ep\":1}')}"
    def seeded(o, q='?offline=1', init=None): c = ctx(b); g = c.new_page(); g.goto(f'http://127.0.0.1:{P}/min/icon-192.png'); g.evaluate(SET, o); g.close(); return c, page(c, q, init=init)
    c, g = seeded(old); s = snap(g); L = g.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ac2:m1:backup_')).map(k=>JSON.parse(localStorage[k]))"); m = json.loads(g.evaluate("localStorage['ac2:m1:meta']")); V = g.evaluate("JSON.parse(localStorage['ac2:m1:settings']).o"); ck('m2-8 기록 그대로 열림·버전 표시·옮기기 전 복사본·진동 기본 켬', s['rush']['stage'] == 23 and len(s['rush']['ch']) >= 300 and m['schema'] == 1 and any(x['why'] == 'migrate' and x['box']['rush'] == old['r'] for x in L) and V['vib'] == 1 and V['vol'] == 40, (s['rush']['stage'], m, V, [x['why'] for x in L])); ck('잠금 없음(놀던 사람)', g.locator('nav .plk').count() == 0); c.close()
    c, g = seeded({**old, 'p': old['p'][:300]}); ck('깨진 기록: 원본 그대로 두고 물어봄', snap(g)['frozen'] and '기록을 읽지 못했어요' in g.inner_text('#sheet') and g.evaluate("localStorage['ac2:m1:practice']") == old['p'][:300]); g.click('#fzNew'); g.click('#fzNew'); g.wait_for_timeout(300); ck('새로 시작해도 원본이 보관됨', g.evaluate("JSON.parse(localStorage['ac2:m1:keep:bad0']).acc") == old['p'][:300] and not snap(g)['frozen']); c.close()
    c, g = seeded(old, init="(()=>{const s=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(this===localStorage&&this.getItem(k)==null&&k.startsWith('ac2:m1:')&&!k.endsWith('lock'))throw new DOMException('q','QuotaExceededError');return s.call(this,k,v)}})()"); ck('저장 공간이 꽉 차도 열리고 기록 그대로', snap(g)['rush']['stage'] == 23 and g.evaluate("localStorage['ac2:m1:settings']") and not g.errs, g.errs); c.close()
    c = ctx(b); g = page(c, '?offline=1', init="Object.defineProperty(window,'localStorage',{get(){throw new DOMException('no','SecurityError')}})"); ck('저장이 막힌 창에서도 열림', snap(g)['acc']['level'] >= 1 and g.locator('#oops').count() == 0 and not g.errs, g.errs); c.close()
    # ── 처음 온 사람의 소리·진동
    c = ctx(b); g = page(c, '?offline=1'); done(g); acct(g); g.click('#optabs [data-st=snd]'); mu = g.get_attribute('#opb [data-f=mute]', 'aria-checked'); g.click('#optabs [data-st=ctl]'); vi = g.get_attribute('#opb [data-f=vib]', 'aria-checked'); ck('처음부터 소리·진동 켜짐', mu == 'false' and vi == 'true', (mu, vi)); ck('시험 주소에는 서비스워커·여는 화면 없음', g.evaluate("navigator.serviceWorker.getRegistrations().then(L=>L.length)") == 0 and not g.is_visible('#sp')); c.close()
    # ── 느린 연결 · 새 버전
    c = ctx(b); g = page(c, '?offline=1&sw=1'); g.wait_for_function(SWON); SLOW['ms'] = 14000; t0 = time.time(); g.reload(wait_until='commit'); g.wait_for_function('window.__ac2'); dt = time.time() - t0; SLOW['ms'] = 0; g.wait_for_timeout(9000); ck('화면 주소가 느리면 저장된 화면으로 먼저 연다', dt < 11, dt)
    done(g); f = SITE + '/min/ant2/'
    for q in [os.path.join(d, x) for d, _, L in os.walk(f) for x in L if x.endswith(('.js', '.css', '.html'))]:
        t = open(q, encoding='utf-8').read()
        if REL in t: open(q, 'w', encoding='utf-8').write(t.replace(REL, 'm9-9'))
    g.evaluate("__shell.checkNew()"); g.wait_for_selector('#newv'); shot(g, 'newver'); ck('새 버전 알림', '새 버전' in g.inner_text('#newv')); lv = snap(g)['acc']['gold']; g.click('#newv .r'); g.wait_for_timeout(500); g.wait_for_function("window.__shell&&__shell.REL==='m9-9'&&window.__ac2"); g.wait_for_timeout(500); ck('새로고침하면 새 버전·기록 그대로·잠기지 않음', snap(g)['acc']['gold'] >= lv and not g.evaluate("__ac2.cloudState().readonly")); g.wait_for_function("caches.open('ac2app-shell-m9-9').then(c=>c.keys()).then(L=>L.length>60)"); g.wait_for_timeout(2500); c.set_offline(True); g.reload(); g.wait_for_function("window.__ac2&&__shell.REL==='m9-9'"); ck('새 버전도 끊긴 채 열림', True); c.set_offline(False)
    g2 = c.new_page(); g2.goto(U.replace('merge.html', 'classic.html')); g2.wait_for_timeout(800); ck('본편 화면은 이 서비스워커가 맡지 않음', not g2.evaluate(SWON)); g2.close(); c.close()
    # 되돌려 놓고 오류 복구
    for q in [os.path.join(d, x) for d, _, L in os.walk(f) for x in L if x.endswith(('.js', '.css', '.html'))]:
        t = open(q, encoding='utf-8').read()
        if 'm9-9' in t: open(q, 'w', encoding='utf-8').write(t.replace('m9-9', REL))
    def broken(name, body=None):
        c = ctx(b); g = page(c, '?offline=1'); done(g); g.evaluate(RICH); g.wait_for_timeout(2300); c.route('**/' + name + '*', (lambda r: r.abort()) if body is None else (lambda r: r.fulfill(body=body, content_type='text/javascript'))); g.reload(); return c, g
    c, g = broken('merge/duel.js'); g.wait_for_selector('#oops'); shot(g, 'oops'); ck('파일 하나를 못 받으면 복구 화면', '기록은 안전해요' in g.inner_text('#oops') and g.evaluate("JSON.parse(localStorage['ac2:m1:rush']).stage") == 23)
    with g.expect_download() as d: g.click('#oC')
    ck('복구 화면에서 내보내기', json.loads(open(d.value.path(), encoding='utf-8').read())['app'] == 'antcity-2d'); g.click('#oB'); ck('복구 화면의 백업 목록', g.locator('#oL button').count() >= 1 and '단계' in g.inner_text('#oL'), g.inner_text('#oL')); shot(g, 'oops_backup')
    g.click('#oA'); g.wait_for_timeout(900); g.wait_for_selector('#oops'); ck('다시 실패하면 멈춰 서서 알려 줌(저절로 되풀이하지 않음)', '화면 파일도 새로' in g.inner_text('#oops'), g.inner_text('#oops')); c.unroute_all(); g.click('#oA'); g.wait_for_timeout(700); g.wait_for_function('window.__ac2'); ck('고쳐지면 기록 그대로 열림', snap(g)['rush']['stage'] == 23 and not g.evaluate('__ac2.cloudState().readonly')); c.close()
    c, g = broken('merge/main.js', 'throw new Error("boom")'); g.wait_for_selector('#oops'); ck('여는 중 오류도 복구 화면', 'boom' in g.inner_text('#oops')); c.close()
    c, g = broken('save_io.js'); g.wait_for_timeout(3600); ck('껍데기까지 못 열려도 짧은 글과 단추', g.is_visible('#sp button') and '문제가 생겼어요' in g.inner_text('#sp')); shot(g, 'bare'); c.close()
    c = ctx(b); g = page(c, '?offline=1'); done(g); g.evaluate("()=>{setTimeout(()=>{throw new Error('one')},0);Promise.reject(new Error('net'));setTimeout(()=>dispatchEvent(new ErrorEvent('error',{filename:'https://x.y/ads.js',message:'z'})),0)}"); g.wait_for_timeout(600); ck('오류 한 번·통신 실패·남의 스크립트로는 멈추지 않음', g.locator('#oops').count() == 0); g.evaluate("()=>{for(let i=0;i<20;i++)dispatchEvent(new ErrorEvent('error',{filename:location.origin+'/min/ant2/src/merge/fort.js?v=1',message:'loop'}))}"); g.wait_for_timeout(300); ck('그리기가 계속 틀리면 복구 화면', g.locator('#oops').count() == 1); c.close()
    # ── 노치와 홈 막대
    c = ctx(b, 390, 844); g = page(c, '?offline=1'); done(g); cd = c.new_cdp_session(g)
    try:
        cd.send('Emulation.setSafeAreaInsetsOverride', {'insets': {'top': 47, 'topMax': 47, 'bottom': 34, 'bottomMax': 34}}); g.wait_for_timeout(500); BX = "q=>{const e=q.startsWith('R:')?document.querySelector('#rush').shadowRoot.querySelector(q.slice(2)):document.querySelector(q),r=e.getBoundingClientRect();return [r.top,r.bottom]}"
        ck('노치: 머리줄이 47px 아래·메뉴가 홈 막대 위', g.evaluate(BX, '#me')[0] >= 47 and g.evaluate(BX, '#t-den')[1] <= 844 - 30, (g.evaluate(BX, '#me'), g.evaluate(BX, '#t-den'))); shot(g, 'safe_home'); acct(g); shot(g, 'safe_sheet'); g.evaluate("(()=>{const e=document.querySelector('#sheet');e.scrollTop=1e6;const o=document.querySelector('#opb');o.scrollTop=1e6})()"); shot(g, 'safe_sheet2'); ck('노치: 창 끝 글자가 홈 막대 위', g.evaluate(BX, '.ver')[1] <= 844 - 30, g.evaluate(BX, '.ver')); g.click('#close'); g.click('#t-rush'); g.wait_for_timeout(300); shot(g, 'safe_prep'); g.click('#rush #goBtn'); g.wait_for_timeout(900); shot(g, 'safe_fight'); ck('노치: 전투 단추도 안쪽', g.evaluate(BX, 'R:#pauseBtn')[0] >= 44 and g.evaluate(BX, 'R:#ultBtn')[1] <= 844 - 34, (g.evaluate(BX, 'R:#pauseBtn'), g.evaluate(BX, 'R:#ultBtn')))
    except Exception as e: ck('노치 흉내', False, e)
    c.close(); b.close()
shutil.rmtree(SITE, ignore_errors=True); print('A E2E:', res[0], 'pass /', res[1], 'fail'); sys.exit(1 if res[1] else 0)
