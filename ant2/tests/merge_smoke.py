"""합친 판(merge.html) 화면 시험.  CHROME · FIXTURES(data/charts/stocks.json 폴더) · EMU(연습 서버의 node_modules, 포트 9000) · SHOTS 환경변수 사용"""
import base64, functools, http.server, json, os, re, socketserver, sys, threading, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FX = os.environ.get('FIXTURES', ''); EMU = os.environ.get('EMU', ''); SH = os.environ.get('SHOTS', '')
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(Q, directory=ROOT)); P = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
res = [0, 0]
def ck(n, c, x=''): res[0 if c else 1] += 1; print('PASS' if c else 'FAIL', n, '' if c else x, flush=True)
def api(p, d=None): return urllib.request.urlopen(urllib.request.Request('http://localhost:9000/' + p, data=json.dumps(d).encode() if d is not None else None), timeout=5).read().decode()
def ctx(b, w, h, uid=None, **k):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, has_touch=True, is_mobile=w < 900, **k)
    def r(route):
        u = route.request.url; q = u.split('?')[0]
        for n in ['data', 'charts', 'stocks']:
            if FX and q.endswith(f':{P}/{n}.json'): return route.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
        if uid and q.endswith('/config.js'): return route.fulfill(body=re.sub(r'databaseURL:\s*"https://wonbok[^"]*"', 'databaseURL:"http://localhost:9000?ns=t"', open(ROOT + '/config.js', encoding='utf-8').read()), content_type='text/javascript')
        if u.startswith((f'http://127.0.0.1:{P}', 'http://localhost:9000')): return route.continue_()
        m = re.match(r'https://www\.gstatic\.com/firebasejs/10\.12\.2/(firebase-\w+\.js)$', u)
        if uid and m: return route.fulfill(path=EMU + '/firebase/' + m[1], content_type='text/javascript', headers={'access-control-allow-origin': '*'})
        if uid and 'identitytoolkit' in u:
            n = int(time.time()); e = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).decode().rstrip('='); t = e({'alg': 'none'}) + '.' + e({'user_id': uid, 'sub': uid, 'iat': n, 'exp': n + 3600, 'provider_id': 'anonymous', 'firebase': {'sign_in_provider': 'anonymous'}}) + '.x'; H = {'access-control-allow-origin': '*', 'access-control-allow-headers': '*'}
            if route.request.method == 'OPTIONS': return route.fulfill(status=200, headers=H)
            return route.fulfill(json={'users': [{'localId': uid}]} if 'lookup' in u else {'idToken': t, 'refreshToken': 'r', 'expiresIn': '3600', 'localId': uid}, headers=H)
        route.abort()
    c.route('**/*', r); return c
def page(c, q='?offline=1', old=None):
    g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:300])); g.set_default_timeout(9000)
    if old: g.goto(f'http://127.0.0.1:{P}/ant2/README.md'); g.evaluate('o=>{for(const k in o)localStorage.setItem(k,o[k])}', old)
    g.goto(f'http://127.0.0.1:{P}/ant2/merge.html{q}'); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500); return g
snap = lambda g: g.evaluate('__ac2.snap()'); st = lambda g: g.evaluate('JSON.parse(JSON.stringify(__rushState))')
BOX = "q=>{const e=q.startsWith('R:')?document.querySelector('#rush').shadowRoot.querySelector(q.slice(2)):document.querySelector(q),r=e.getBoundingClientRect(),a=document.querySelector('#app').getBoundingClientRect();return {l:r.left-a.left,t:r.top-a.top,r:r.right-a.left,b:r.bottom-a.top,w:r.width,h:r.height,W:a.width,H:a.height}}"
box = lambda g, q: g.evaluate(BOX, q)
inside = lambda o: o['w'] > 0 and o['h'] > 0 and o['l'] >= -1 and o['t'] >= -1 and o['r'] <= o['W'] + 1 and o['b'] <= o['H'] + 1
def finish(g, win=True):
    g.evaluate("w=>{const D=__ac2.rush.dev,G=D.G;D.S().set.pick=1;if(!w){D.P.hp=0.01;G.rev=0;D.P.shield=0;G.HS=1}clearInterval(window.__fi);window.__fi=setInterval(()=>{if(G.phase==='result')return clearInterval(window.__fi);if(G.phase==='roulette'){const b=D.$('roulBtn');if(!b.disabled)b.click();return}if(!w){G.DM=1e6;G.rev=0;D.P.inv=0;D.P.shield=0;G.auto=false;return}D.P.hp=1e6;if(G.boss){G.boss.hp=Math.min(G.boss.hp,1)}else if(!G.ending&&G.phase!=='levelup')G.t=Math.max(G.t,(G.bt[G.bn]||G.T)-.3)},60)}", win)
    g.wait_for_function("__rushState.phase==='result'", timeout=60000)
OLD = {'ac2:v1:practice': None, 'ant2rush:v1': json.dumps({'best': 4321, 'runs': 3}), 'ant2rush:v2': json.dumps({'v': 2, 'name': '러시개미', 'gold': 1234, 'sugar': 500, 'up': {'atk': 7}, 'stage': 6, 'sel': 5, 'gear': [{'id': 3, 'i': 2, 'g': 3}], 'eq': [3, 0, 0, 0, 0, 0], 'nid': 4, 'pets': {'dog': 2}, 'peq': ['dog'], 'block': ['badguy'], 'rec': {'kills': 900, 'combo': 80, 'runs': 9}}), 'ac2:v1:settings': json.dumps({'muted': True, 'blocked': ['old1']})}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    # 0. 본편에서 만든 진짜 저장
    c = ctx(b, 390, 844); g = c.new_page(); g.goto(f'http://127.0.0.1:{P}/ant2/index.html?offline=1'); g.wait_for_timeout(600); g.click('#okb'); g.evaluate("__ac2.give(50000);__ac2.set(41,{atk:33,wall:22,earn:28})"); g.wait_for_timeout(2600); OLD['ac2:v1:practice'] = json.dumps({**json.loads(g.evaluate("localStorage.getItem('ac2:v1:practice')")), 'nick': '민석개미', 'level': 12}); c.close()
    # 1. 기록 옮기기
    c = ctx(b, 390, 844); g = page(c, old=OLD); s = snap(g); v1 = json.loads(OLD['ac2:v1:practice'])
    ck('옮기기: 이름·레벨·방 단계', s['acc']['nick'] == '민석개미' and s['acc']['level'] == 12 and s['acc']['den']['up'] == {'atk': 33, 'wall': 22, 'earn': 28}, s['acc'])
    ck('옮기기: 골드 = 굴(2만까지)+러시', abs(s['acc']['gold'] - (min(20000, v1['gold']) + 1234)) < 400, (s['acc']['gold'], v1['gold']))
    ck('옮기기: 러시 스테이지·장비·펫·강화', s['rush']['stage'] == 6 and len(s['rush']['gear']) == 1 and s['rush']['eq'][0] == 3 and s['rush']['peq'] == ['dog'] and s['rush']['up']['atk'] == 7, s['rush'])
    ck('안내 글에 옮긴 내용', '그대로 가져왔어요' in g.inner_text('#sheet')); g.click('#okb'); g.wait_for_timeout(2600)
    ck('차단 목록 합치기', set(json.loads(g.evaluate("localStorage.getItem('ac2:m1:settings')") or '{}').get('blocked', [])) >= {'old1'} and g.evaluate("(()=>{__ac2.tab('den');return JSON.parse(localStorage.getItem('ac2:m1:settings')).blocked})()") == ['old1', 'badguy'])
    ck('원본 저장은 한 글자도 안 바뀜', all(g.evaluate('k=>localStorage.getItem(k)', k) == v for k, v in OLD.items()))
    g.evaluate("__ac2.rush.dev.S().gold+=777"); g.wait_for_timeout(2300); a = snap(g)['acc']['gold']; g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(400); s = snap(g); ck('다시 열어도 이어짐(두 번 옮기지 않음)', s['acc']['gold'] >= a and s['acc']['gold'] < a + 3000 and not s['first'], (a, s['acc']['gold']))
    g2 = page(c); ck('두 번째 탭은 보기 전용', g2.is_visible('#ro') or g2.evaluate("!document.querySelector('#ro').hidden")); a = snap(g)['acc']['gold']; g2.evaluate("__ac2.tab('rush')"); g2.close()
    ck('원본 저장(끝까지) 그대로', all(g.evaluate('k=>localStorage.getItem(k)', k) == v for k, v in OLD.items())); ck('오류 없음(옮기기)', not g.errs, g.errs); c.close()
    # 2. 화면 크기별
    for w, h in [(320, 568), (360, 560), (360, 640), (375, 667), (390, 844), (412, 915), (844, 390), (1366, 768)]:
        T = f'{w}x{h}'; c = ctx(b, w, h); g = page(c); g.click('#okb'); g.evaluate("(()=>{const D=__ac2.rush.dev;D.S().gold=8e4;D.S().sugar=9000})()")
        ck(T + ' 내 굴: 출격·세 방·자동이 보임', all(inside(box(g, q)) for q in ['#gob', '#r-atk .up', 'nav']) and g.evaluate("(()=>{const d=document.querySelector('#deck');d.scrollTop=9999;const a=document.querySelector('#auto').getBoundingClientRect(),n=document.querySelector('nav').getBoundingClientRect();return n.left>5?a.bottom<=innerHeight+1:a.bottom<=n.top+1})()"))
        g.click('#t-rush'); g.wait_for_timeout(500); d = box(g, 'R:#dock'); n = box(g, 'nav'); gb = box(g, 'R:#goBtn'); ck(T + ' 러시 준비: 출격·정비 단추', inside(d) and d['b'] <= n['t'] + 1 and gb['w'] > 110 and d['t'] > box(g, '#top')['b'], (d, n))
        for k in ['up', 'gear', 'pull', 'pet', 'miss']:
            g.click(f'#rush [data-p={k}]'); g.wait_for_timeout(260); o = box(g, 'R:#sheet'); ck(T + ' 시트 ' + k + ' 화면 안·끝까지 내려감', inside(o) and o['h'] > 150 and g.evaluate("(()=>{const e=document.querySelector('#rush').shadowRoot.querySelector('#shB');e.scrollTop=1e5;return e.scrollTop+e.clientHeight>=e.scrollHeight-2&&e.scrollWidth<=e.clientWidth+1})()"), o); g.click('#rush #shX')
        if SH: g.screenshot(path=f'{SH}/m_{T}_rush.png')
        g.click('#t-plaza'); g.wait_for_timeout(700); s_ = box(g, 'R:#stage'); q_ = box(g, '#scene'); f = box(g, '#feed'); ck(T + ' 광장: 그림이 제자리·채팅 칸 충분', abs(s_['t'] - q_['t']) < 2 and abs(s_['h'] - q_['h']) < 2 and abs(s_['w'] - q_['w']) < 2 and f['h'] >= (70 if h < 540 else 120) and inside(box(g, '#send')), (s_, q_, f))
        if SH: g.screenshot(path=f'{SH}/m_{T}_plaza.png')
        g.click('#t-rush'); g.click('#rush #goBtn'); g.wait_for_timeout(900); s_ = box(g, 'R:#stage'); ck(T + ' 전투는 화면 전체', abs(s_['h'] - s_['H']) < 2 and abs(s_['w'] - s_['W']) < 2 and all(inside(box(g, 'R:#' + i)) for i in ['pauseBtn', 'ultBtn', 'muteBtn', 'clock']), s_)
        ck(T + ' 전투 중 아래 탭은 안 눌림', g.evaluate("(()=>{const n=document.querySelector('#t-den').getBoundingClientRect();return document.elementFromPoint(n.left+n.width/2,n.top+n.height/2).id})()") == 'rush')
        if SH: g.screenshot(path=f'{SH}/m_{T}_fight.png')
        g.click('#rush #pauseBtn'); g.click('#rush #pQuit'); g.wait_for_timeout(300); ck(T + ' 그만하기 → 러시 준비', snap(g)['tab'] == 'rush' and g.evaluate('__ac2.rush.mode()') == 'prep')
        g.click('#t-signal'); g.wait_for_timeout(500); ck(T + ' 신호 화면 그대로', g.is_visible('#sigseg') and g.evaluate("__ac2.rush.mode()") == 'off' and (not FX or g.locator('.sig').count() > 0)); ck(T + ' 오류 없음', not g.errs, g.errs); c.close()
    # 3. 한 바퀴
    c = ctx(b, 390, 844); g = page(c); g.click('#okb')
    s = snap(g); ck('새 이용자: 골드 60·각설탕 1000', s['acc']['gold'] in range(60, 70) and s['rush']['sugar'] == 1000, (s['acc']['gold'], s['rush']['sugar']))
    g.click('#gob'); ck('내 굴의 출격 → 러시', snap(g)['tab'] == 'rush'); g.click('#rush #goBtn'); g.wait_for_timeout(400); den = snap(g)['acc']['den']; finish(g); g.wait_for_timeout(500); s = snap(g); ck('이기면 스테이지·골드·장비·경험치·달러 시드', s['rush']['stage'] == 2 and s['acc']['gold'] > 100 and len(s['rush']['gear']) == 1 and s['acc']['xp'] >= 24 and s['acc']['invest']['book']['cashMu'] == '1000000', (s['rush']['stage'], s['acc']['gold'], s['acc']['xp'], s['acc']['invest']['book']['cashMu']))
    ck('원장: 발행−소모 = 골드', s['acc']['ledger']['issued'] - s['acc']['ledger']['burned'] == s['acc']['gold'], (s['acc']['ledger'], s['acc']['gold'])); ck('전투 중 굴 파도는 쉼', s['acc']['den']['wave'] - den['wave'] <= 1)
    g.click('#rush #homeBtn'); g.wait_for_timeout(600); ck('승리 → 광장으로(그림 크기 정상)', snap(g)['tab'] == 'plaza' and box(g, 'R:#stage')['h'] < 400, box(g, 'R:#stage'))
    B = g.evaluate("(()=>{const r=document.querySelector('#rush').shadowRoot.querySelector('#stage').getBoundingClientRect();return [r.left,r.top,r.width,r.height]})()"); g.evaluate("(()=>{const h=__ac2.rush.dev.hub;h.x=h.tx=h.cx=400;h.npc.length=0})()"); g.wait_for_timeout(200); z = g.evaluate("[__rushState.zoom]")[0]
    g.mouse.click(B[0] + B[2] / 2, B[1] + B[3] * .36); g.wait_for_timeout(900); ck('광장 건물(출격) 누르면 러시로', snap(g)['tab'] == 'rush', snap(g)['tab'])
    g.click('#t-plaza'); g.wait_for_timeout(300); g.evaluate("__ac2.rush.dev.openSheet('up')"); g.wait_for_timeout(250); a = snap(g); g.click('#rush [data-a=up][data-v=atk]'); s = snap(g); ck('강화소: 같은 지갑에서 빠짐', s['rush']['up']['atk'] == 1 and s['acc']['gold'] <= a['acc']['gold'] - 40 + 5, s['acc']['gold'])
    ck('위쪽 골드 표시가 바로 바뀜', re.sub(r'\D', '', g.inner_text('#gold')) == str(s['acc']['gold']) or abs(int(re.sub(r'\D', '', g.inner_text('#gold'))) - s['acc']['gold']) < 30, g.inner_text('#gold')); g.click('#rush #shX')
    g.fill('#chatin', '안녕하세요 시험'); g.click('#send'); g.wait_for_timeout(200); ck('채팅: 목록과 말풍선', '안녕하세요 시험' in g.inner_text('#feed') and g.evaluate("__ac2.rush.dev.hub.say") == '안녕하세요 시험'); g.fill('#chatin', '바로 또'); g.click('#send'); ck('너무 빠른 채팅은 막고 글은 남김', g.input_value('#chatin') == '바로 또')
    g.click('#emob'); g.click('#emos [data-e="1"]'); ck('감정 표현', g.evaluate("__ac2.rush.pres().pose").startswith('e1_'))
    g.click('#t-rush'); g.wait_for_timeout(200); g.click('#rush [data-p=pull]'); a = snap(g)['rush']['sugar']; g.evaluate("__ac2.rush.dev.$('pull1').click()"); g.wait_for_timeout(2400); g.click('#rush #pullOk'); ck('무료 뽑기 1회', snap(g)['rush']['sugar'] == a and snap(g)['rush']['pg'] == 1)
    g.click('#rush #shX'); g.click('#rush #goBtn'); g.wait_for_timeout(300); finish(g, False); g.wait_for_timeout(400); ck('지면 강화하러 가기', g.inner_text('#rush #homeBtn') == '강화하러 가기'); a = snap(g)['rush']['stage']; g.click('#rush #homeBtn'); g.wait_for_timeout(400); ck('강화 시트가 열림·스테이지 유지', snap(g)['tab'] == 'rush' and g.is_visible('#rush #upAll') and snap(g)['rush']['stage'] == a); g.click('#rush #shX')
    # 보상
    g.click('#t-den'); g.click('[data-m=cal]'); a = snap(g); g.click('#attb'); s = snap(g); ck('출석: 각설탕 200 + 골드, 하루 한 번', s['rush']['sugar'] == a['rush']['sugar'] + 200 and s['acc']['gold'] > a['acc']['gold'] and g.is_disabled('#attb')); g.click('#close')
    if FX: g.evaluate('__ac2.callGuest()'); a = snap(g); g.click('#guestb'); g.click('#gok'); s = snap(g); ck('손님 개미: 골드와 각설탕 30', s['rush']['sugar'] == a['rush']['sugar'] + 30 and s['acc']['gold'] > a['acc']['gold'] + 300)
    a = snap(g); g.evaluate('__ac2.rest(20)'); s = snap(g); ck('쉬는 보상: 8시간까지·각설탕 40', s['rush']['sugar'] == a['rush']['sugar'] + 40 and s['acc']['gold'] > a['acc']['gold'] + 3000 and '8시간' in g.inner_text('#sheet'), s['acc']['gold'] - a['acc']['gold']); g.click('#okb')
    a = snap(g)['acc']; g.evaluate("(()=>{__ac2.rush.dev.S().gold=5e6})()"); g.click('#auto'); g.wait_for_timeout(2500); s = snap(g)['acc']; ck('자동 키우기는 러시 골드를 안 씀', s['gold'] >= 5e6 - 10 - 0 or s['den']['pot'] >= 0 and 5e6 - s['gold'] <= a['den']['pot'] + 200, (s['gold'], a['den']['pot'])); g.click('#auto')
    # 소리·설정
    g.click('#sndb'); ck('소리 하나로 끄기', not g.evaluate("JSON.parse(localStorage.getItem('ac2:m1:den')).sfx")); g.click('#t-rush'); g.click('#rush #goBtn'); g.wait_for_timeout(300); ck('러시 소리 단추도 꺼짐', g.inner_text('#rush #muteBtn') == '🔇'); g.click('#rush #muteBtn'); ck('러시에서 켜면 본편도 켜짐', g.evaluate("JSON.parse(localStorage.getItem('ac2:m1:den')).bgm")); g.wait_for_timeout(900); ck('음악은 하나만', g.evaluate("__ac2.snd().bgm") is False and g.evaluate("__ac2.rush.dev.AU.c.state") == 'running'); g.click('#rush #pauseBtn'); g.click('#rush #pQuit')
    g.click('#t-den'); g.click('[data-m=gear]'); g.click('#reset'); g.click('#reset'); g.wait_for_timeout(300); s = snap(g); ck('처음부터: 굴·러시 모두 새로', s['rush']['stage'] == 1 and s['rush']['gear'] == [] and s['acc']['gold'] <= 70 and g.evaluate("__ac2.rush.data.stage") == 1, s['rush']['stage']); ck('오류 없음(한 바퀴)', not g.errs, g.errs); c.close()
    # 4. 연습 서버(실제 보안 규칙)
    if EMU:
        api('_reset'); A = ctx(b, 390, 844, 'uidA'); g = page(A, '', OLD); g.click('#okb'); B_ = ctx(b, 390, 844, 'uidB'); k = page(B_, ''); k.click('#okb')
        for x in (g, k): x.wait_for_function("__ac2.snap().net==='online'", timeout=20000); x.click('#t-plaza')
        g.wait_for_timeout(1500); ck('서버: 서로 보임', g.evaluate('__ac2.rush.count()') == 1 and k.evaluate('__ac2.rush.count()') == 1); g.fill('#chatin', '실시간 확인'); g.click('#send'); k.wait_for_timeout(900); ck('서버: 채팅이 상대 목록과 말풍선에', '실시간 확인' in k.inner_text('#feed') and k.evaluate("Object.values(__ac2.rush.peers()).some(p=>p.say==='실시간 확인')")); ck('서버: 상대 펫이 보임', k.evaluate("__ac2.rush.peers()[0].pet") == 'dog')
        g.click('#emob'); g.click('#emos [data-e="3"]'); k.wait_for_timeout(1500); ck('서버: 감정 표현 전달', k.evaluate("__ac2.rush.peers()[0].emo") == 3)
        g.evaluate('__ac2.cloud()'); g.wait_for_timeout(1500); d = json.loads(api('_dump')); sv = d['data'].get('saves', {}); code = snap(g)['acc']['cloud']['code']; ck('서버 저장: 굴·러시 두 칸', len(sv) >= 2 and snap(g)['cloudErr'] == '', (len(sv), snap(g)['cloudErr'])); ck('서버 저장: 6,000자 안', all(len(v.get('inv', '')) <= 6000 for v in sv.values()), [len(v.get('inv', '')) for v in sv.values()]); ck('서버: 규칙이 거절한 글 0', d['log']['deny'] == [], d['log']['deny'][:2])
        ck('서버: 순위는 시험판 방에만', any('ac2-rush-' in r for r in d['data']['rooms']) and not any('ac2-den-' in r or 'ac2-rank-' in r for r in d['data']['rooms']), list(d['data']['rooms']))
        k.click('#t-den'); k.click('[data-m=gear]'); k.fill('#rcode', code); k.click('#restore'); k.wait_for_timeout(900); k.click('#restore'); k.wait_for_timeout(500); s = snap(k); ck('다른 기기에서 불러오기: 러시까지', s['rush']['stage'] == 6 and s['acc']['level'] == 12 and len(s['rush']['gear']) == 1 and s['rush']['eq'][0] > 0, (s['rush']['stage'], k.inner_text('#sheet')[:200] if k.is_visible('#sheet') else ''))
        g.click('#t-den'); g.click('[data-m=cup]'); g.wait_for_timeout(1200); ck('순위판: 스테이지', '6스테이지' in g.inner_text('#rk'), g.inner_text('#rk')); g.click('#close')
        k.evaluate("(()=>{const S=__ac2.rush.data;for(let i=0;i<3200;i++)S.gear.push({id:9000+i,i:i%18,g:i%7});return __ac2.cloud()})()"); k.wait_for_timeout(600); ck('너무 크면 조용히 멈추지 않고 알림', '너무 커요' in snap(k)['cloudErr'], snap(k)['cloudErr'])
        api('_down'); g.wait_for_timeout(1200); api('_up'); g.wait_for_function("(()=>{__ac2.tab('plaza');return __ac2.rush.count()>=1})()", timeout=60000); ck('서버: 끊겼다 다시 이어짐', True); ck('오류 없음(서버)', not g.errs and not k.errs, (g.errs, k.errs)); A.close(); B_.close()
    b.close()
print('E2E:', res[0], 'pass /', res[1], 'fail'); sys.exit(1 if res[1] else 0)
