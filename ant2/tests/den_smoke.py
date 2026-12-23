# 3화면 판 화면 테스트: python3 tests/den_smoke.py  (외부 요청 차단 · 신호 자료는 SITE 폴더의 실제 파일)
import http.server, threading, functools, socketserver, os, json, sys
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); SITE = os.environ.get('SITE', os.path.join(ROOT, '..', 'lgio')); OUT = os.environ.get('SHOTS', '/tmp/den'); os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); P = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{P}/ant2/'; SIGFAIL = {'on': False}; ok = fail = 0
def route(r):
    u = r.request.url.split('?')[0]
    for n in ['data', 'charts', 'stocks']:
        if u.endswith(f':{P}/{n}.json'):
            if n == 'data' and SIGFAIL['on']: r.fulfill(status=503, body=''); return
            r.fulfill(path=f'{SITE}/{n}.json', content_type='application/json'); return
    r.continue_() if f'127.0.0.1:{P}' in u else r.abort()
def ck(n, c, i=''):
    global ok, fail
    if c: ok += 1; print('PASS', n)
    else: fail += 1; print('FAIL', n, i)
LAY = """()=>{const a=document.querySelector('#app').getBoundingClientRect(),bad=[];for(const e of document.querySelectorAll('button,input,a')){const r=e.getBoundingClientRect();if(!r.width||e.closest('[hidden]')||getComputedStyle(e).visibility==='hidden')continue;const n=(e.id||e.textContent||e.className).slice(0,12);if(n!=='game'&&(r.height<43.5||r.width<43))bad.push(n+' '+Math.round(r.width)+'x'+Math.round(r.height));if(r.left<a.left-1||r.right>a.right+1)bad.push(n+' 밖')}
 for(const e of document.querySelectorAll('.up b,#menu span,.who b,.money b,.seg button,nav span,.lk,.rt b'))if(e.offsetParent&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline')bad.push('잘림 '+e.textContent.slice(0,10));
 if(document.documentElement.scrollWidth>innerWidth)bad.push('가로 스크롤');return bad}"""
def pinch(cdp, cx, cy, a, b):
    f = lambda d: [{'x': cx-d, 'y': cy, 'id': 0}, {'x': cx+d, 'y': cy, 'id': 1}]
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': f(a)})
    for i in range(1, 7): cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': f(a+(b-a)*i/6)})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    def page(w, h, m, init=None):
        c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2 if m else 1, has_touch=m, is_mobile=m); c.route('**/*', route)
        if init: c.add_init_script(init)
        g = c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e))); g.on('console', lambda x: er.append(x.text) if x.type == 'error' else None); return c, g, er
    for w, h, m in [(360, 500, True), (375, 553, True), (360, 640, True), (390, 844, True), (412, 915, True), (1366, 768, False)]:
        T = f'{w}x{h}'; c, g, er = page(w, h, m); g.goto(BASE+'?offline=1'); g.wait_for_timeout(900)
        ck(T+' 첫 안내', '환영' in g.inner_text('#sheet')); g.click('#okb')
        ck(T+' 내 굴 배치', g.evaluate(LAY) == [], g.evaluate(LAY))
        s0 = g.evaluate('__ac2.snap()'); g.click('.up[data-k=atk]'); s1 = g.evaluate('__ac2.snap()')
        ck(T+' 키우기 1회', s1['acc']['den']['up']['atk'] == 2 and s1['acc']['gold'] == s0['acc']['gold']-30, (s0['acc']['gold'], s1['acc']['gold']))
        g.evaluate('__ac2.sec(400)'); s = g.evaluate('__ac2.snap()')['acc']; ck(T+' 켜 두면 파도·골드·시드 증가', s['den']['best'] > 5 and s['gold'] > 100 and int(s['invest']['book']['cashMu']) >= 1000000, s['den'])
        g.click('#auto'); g.evaluate('__ac2.sec(60)'); s2 = g.evaluate('__ac2.snap()')['acc']['den']; ck(T+' 자동 키우기', s2['auto'] and sum(s2['up'].values()) > sum(s['den']['up'].values()), s2['up'])
        g.evaluate('__ac2.give(5e9)'); g.wait_for_timeout(200); ck(T+' 큰 숫자 배치', g.evaluate(LAY) == [], g.evaluate(LAY))
        if m:
            r = g.evaluate("(()=>{const r=document.querySelector('#game').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()"); cdp = c.new_cdp_session(g)
            pinch(cdp, *r, 35, 95); z1 = g.evaluate('__ac2.cam().z'); pinch(cdp, *r, 120, 25); z2 = g.evaluate('__ac2.cam().z')
        else:
            g.mouse.move(683, 330); [g.mouse.wheel(0, -200) for _ in range(5)]; g.wait_for_timeout(200); z1 = g.evaluate('__ac2.cam().z'); [g.mouse.wheel(0, 200) for _ in range(12)]; g.wait_for_timeout(200); z2 = g.evaluate('__ac2.cam().z')
        ck(T+' 확대·축소', z1 > 1.5 and z2 < .85, (z1, z2)); g.evaluate("document.querySelector('#zoom [data-z=\"0\"]').click()"); ck(T+' 시야 처음으로', g.evaluate('__ac2.cam().z') == 1)
        g.evaluate("document.querySelector('#deck').scrollTop=9999"); ck(T+' 아래 끝까지 보임', g.evaluate("document.querySelector('#auto').getBoundingClientRect().bottom<=document.querySelector('nav').getBoundingClientRect().top+1"))
        g.evaluate("__ac2.set(33,{atk:20,wall:60,earn:9})"); ck(T+' 스킬 5개 열림', g.locator('#skills button:not([disabled])').count() == 5); g.wait_for_timeout(1500); c0 = g.evaluate('__ac2.snap()'); g.wait_for_timeout(6000 if h == 844 else 1500); c1 = g.evaluate('__ac2.snap()'); ck(T+' 전투가 저절로 빠르게 진행', c1['acc']['den']['wins'] >= c0['acc']['den']['wins'] and (c1['fight']['t'], c1['fight']['wave']) != (c0['fight']['t'], c0['fight']['wave']))
        g.click('#speed'); ck(T+' 속도 ×2→×3→×1', g.inner_text('#speed') == '×3'); g.click('#speed'); ck(T+' 속도 ×1', g.inner_text('#speed') == '×1'); g.click('#speed')
        sd = g.evaluate('__ac2.snd()'); ck(T+' 소리 켜짐', sd['ctx'] == 'running' and sd['bgm'], sd); g.click('#sndb'); ck(T+' 소리 끄기', not g.evaluate('__ac2.snd()')['bgm']); g.click('#sndb')
        g.evaluate('__ac2.callGuest()'); g.wait_for_timeout(250); g.click('#guestb'); g.wait_for_timeout(150); ck(T+' 손님 설명', '저점신호' in g.inner_text('#sheet') and '권유' in g.inner_text('#sheet') and g.locator('#sheet .bar').count() == 4 and g.evaluate(LAY) == [], g.evaluate(LAY)); g.evaluate("document.querySelector('#gok').click()"); g.wait_for_timeout(100); ck(T+' 손님 보상 한 번', g.evaluate('__ac2.snap()')['acc']['ledger']['byReason'].get('guest', 0) > 0 and len(g.evaluate('__ac2.snap()')['acc']['den']['g']['done']) == 1 and not g.is_visible('#guestb'))
        if h == 500: ck(T+' 오류 0', not er, er[:3]); c.close(); continue
        for k, w_ in [('cal', '출석 보상'), ('cup', '이번 주 순위'), ('tv', '레버가치 새 소식'), ('gear', '설정')]:
            g.click(f'[data-m={k}]'); g.wait_for_timeout(150); ck(f'{T} 메뉴 {w_}', w_ in g.inner_text('#sheet') and g.evaluate(LAY) == [], g.evaluate(LAY))
            if k == 'cal': g.click('#attb'); ck(T+' 출석 하루 한 번', g.is_disabled('#attb') and not g.evaluate("document.querySelector('[data-m=cal]').classList.contains('dot')"))
            if k == 'tv': ck(T+' 채널 5곳', g.locator('#sheet .chan:not(.nw)').count() == 5)
            g.click('#close')
        g.click('#me'); ck(T+' 내 정보', '최고 파도' in g.inner_text('#sheet')); g.click('#close')
        g.evaluate("__ac2.news({yt:[{t:'새 영상 제목',u:'https://www.youtube.com/watch?v=a',ts:2}],blog:[{t:'<img src=x onerror=alert(1)>',u:'https://blog.naver.com/leverage_expert/1',ts:1},{t:'남의 주소',u:'https://evil.example/x',ts:9},{t:'가짜',u:'javascript:alert(1)',ts:9}]})"); g.click('#t-plaza'); g.wait_for_timeout(300); ck(T+' 새 소식 간판(내 채널 주소만)', '새 영상 제목' in g.inner_text('#newsb') and 'evil' not in g.content() and g.locator('#sheet img, #newsb img').count() == 0); ck(T+' 광장 배치', g.evaluate(LAY) == [], g.evaluate(LAY)); g.fill('#chatin', '안녕하세요 <b>'); g.press('#chatin', 'Enter'); ck(T+' 채팅', '안녕하세요 <b>' in g.inner_text('#feed') and g.input_value('#chatin') == ''); g.screenshot(path=f'{OUT}/{T}_plaza.png')
        g.wait_for_timeout(250); fh = g.evaluate("document.querySelector('#feed').getBoundingClientRect().height"); ck(T+' 광장 채팅 칸이 충분히 보임', fh >= (70 if h < 540 else 130), fh)
        n0 = g.evaluate('__ac2.snap()')['acc']['den']['wins']; g.click('#t-signal'); g.wait_for_timeout(500); d = json.load(open(SITE+'/data.json'))
        tx = g.inner_text('#siglist'); ck(T+' 신호: 실제 자료와 같음', f"저점신호 {len(d['signals'])}개" in tx and d['signals'][0]['t'] in tx and f"${d['signals'][0]['p']:,.2f}" in tx and '권유' in tx and f"{abs(d['perf']['avg']):.1f}%" in tx, tx[:200])
        ck(T+' 신호 배치·새 신호 표시 지움', g.evaluate(LAY) == [] and not g.evaluate("document.querySelector('#t-signal').classList.contains('dot')"), g.evaluate(LAY)); g.screenshot(path=f'{OUT}/{T}_signal.png')
        g.click('.sig >> nth=1'); ck(T+' 신호 상세(4조건)', g.locator('#sheet .bar').count() == 4 and g.evaluate(LAY) == [], g.evaluate(LAY)); g.click('#sbuy'); g.wait_for_timeout(400); ck(T+' 신호→모의투자', 'MSFT' in g.inner_text('#sheet') and '모의 매수' in g.inner_text('#sheet')); g.screenshot(path=f'{OUT}/{T}_detail.png')
        g.click('#db'); g.wait_for_timeout(200); ck(T+' 주문 창 배치', g.evaluate(LAY) == [], g.evaluate(LAY)); g.screenshot(path=f'{OUT}/{T}_order.png'); g.fill('#qty', '0.10'); g.click('#confirm'); g.wait_for_timeout(3600); g.screenshot(path=f'{OUT}/{T}_invest.png'); ck(T+' 연습 매수 반영', '0.10주' in g.inner_text('#quotes'), g.inner_text('#quotes')[:80])
        g.wait_for_timeout(200); ck(T+' 신호 보는 동안에도 굴은 계속', g.evaluate('__ac2.snap()')['acc']['den']['wins'] >= n0); g.click('#t-den'); g.evaluate('__ac2.rest(3)'); ck(T+' 쉬는 보상', '3시간' in g.inner_text('#sheet')); g.click('#okb')
        g.screenshot(path=f'{OUT}/{T}_den.png'); a = g.evaluate('__ac2.snap()')['acc']['den']; g.reload(); g.wait_for_timeout(700); e = g.evaluate('__ac2.snap()')['acc']['den']; ck(T+' 새로고침 뒤 이어짐', e['up'] == a['up'] or sum(e['up'].values()) >= sum(a['up'].values())); ck(T+' 첫 안내는 한 번만', not g.is_visible('#shade')); ck(T+' 오류 0', not er, er[:3]); c.close()
    # 실전 시드: 가상 시계로 장외 종가 체결 → 예약 → 개장 체결
    c, g, er = page(390, 844, True); g.goto(BASE+'?offline=1&sim=1'); g.wait_for_timeout(700); g.click('#okb'); g.evaluate('__ac2.sim.set(Date.UTC(2026,11,20,22,52))'); g.evaluate('__ac2.give(1e6)'); g.click('#auto'); [g.evaluate('__ac2.sec(2000)') for _ in range(2)]; g.click('#seed'); g.wait_for_timeout(1500)
    g.click('[data-d="1"]'); g.click('#db'); g.fill('#qty', '0.05'); g.click('#confirm'); g.wait_for_timeout(500); bk = g.evaluate('__ac2.book()'); ck('실전 종가 체결', bk['orders'] and bk['orders'][0]['kind'] == 'close' and bk['orders'][0]['status'] == 'filled', bk.get('orders'))
    g.click('[data-d="6"]'); g.click('#db'); g.click('#hRes'); g.fill('#qty', '0.02'); g.click('#confirm'); g.wait_for_timeout(300); g.evaluate('__ac2.sim.set(Date.UTC(2026,11,21,15,0))'); g.evaluate('__ac2.orders()'); g.wait_for_timeout(700)
    o = [x for x in g.evaluate('__ac2.book()')['orders'] if x['sym'] == 'KO']; ck('예약 → 개장 체결', o and o[0]['status'] == 'filled', o); ck('실전 흐름 오류 0', not er, er[:3]); c.close()
    # 예전 유저 기록 이어받기
    old = {"schema":1,"rules":"p1","uid":"u1","createdAt":0,"practice":True,"level":12,"xp":5,"gold":4321,"freeSpin":False,"miss":3,"wave":77,"lossStreak":0,"units":{"A":{"grade":2,"rank":3,"job":1},"B":{"grade":1,"rank":1,"job":0},"coil":{"grade":0,"lv":2}},"dups":{k:{"free":[1,0,0,0],"locked":[0,0,0,0]} for k in "ABC"},"pts":{"A":1,"B":2,"C":3},"ledger":{"issued":9000,"burned":4679,"byReason":{}},"day":{"key":"","xp":0,"issued":0},"stats":{"rounds":200,"wins":150,"perfect":9,"spins":40,"jackpots":1},"codex":{"A0":{"count":3}},"invest":{"v":1,"enabled":True,"issuedMu":"55000000","day":{"key":"","issuedMu":"0"},"book":{"cashMu":"55000000","pos":{},"realizedMu":"0","feesMu":"0","boughtMu":"0","trades":0},"rankOptIn":False},"nick":"옛개미","cloud":{"code":"ABCD-EFGH-JKLM","rev":4,"at":1},"theme":None,"col":{"z":1}}
    c, g, er = page(390, 844, True, "if(!localStorage.getItem('ac2:v1:practice')){localStorage.setItem('ac2:v1:practice',%s);localStorage.setItem('lv3d_x','keep')}" % json.dumps(json.dumps(old))); g.goto(BASE+'?offline=1'); g.wait_for_timeout(700)
    a = g.evaluate('__ac2.snap()')['acc']; ck('옛 기록: 이름·골드·시드·레벨 유지', a['nick'] == '옛개미' and a['gold'] == 4381 and a['invest']['book']['cashMu'] == '55000000' and a['level'] == 12 and a['units'] == old['units'] and a['codex'] == old['codex'] and a['col'] == old['col'], a['gold']); ck('옛 기록: 방 단계 반영', a['den']['up'] == {'atk': 14, 'wall': 7, 'earn': 6}, a['den']['up']); ck('옛 기록 안내', '그대로예요' in g.inner_text('#sheet')); ck('3D 저장 안 건드림', g.evaluate("localStorage.getItem('lv3d_x')") == 'keep')
    g2 = c.new_page(); g2.goto(BASE+'?offline=1'); g2.wait_for_timeout(600); ck('두 번째 탭은 보기 전용', g2.is_visible('#ro')); g2.close(); g.goto(BASE+'old.html?offline=1'); g.wait_for_timeout(900); a2 = g.evaluate('__ac2.snapshot()')['acc']; ck('이전 판도 같은 기록으로 열림', a2['nick'] == '옛개미' and a2['wave'] >= 76 and 'den' in a2, a2['wave']); ck('옛 기록 오류 0', not er, er[:3]); c.close()
    SIGFAIL['on'] = True; c, g, er = page(390, 844, True); g.goto(BASE+'?offline=1&tab=signal'); g.wait_for_timeout(700); g.click('#okb'); ck('신호 서버 장애 안내', '불러오지 못했어요' in g.inner_text('#siglist')); SIGFAIL['on'] = False; g.click('#sigre'); g.wait_for_timeout(500); ck('신호 다시 불러오기', '저점신호' in g.inner_text('#siglist')); c.close(); b.close()
print(f'E2E: {ok} pass / {fail} fail'); sys.exit(1 if fail else 0)
