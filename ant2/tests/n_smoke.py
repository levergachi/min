# 길잡이 시험: 새 사람이 되어 손가락이 가리키는 곳만 누르며 끝까지 간다. SIZE=390x780 · SHOTS=폴더 · STOP=퀘스트 이름(거기서 멈춤)
import sys, os, http.server, socketserver, threading, functools, json
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); FX = os.environ.get('FIXTURES', ''); SHOTS = os.environ.get('SHOTS', ''); STOP = os.environ.get('STOP', ''); SIZES = [tuple(int(v) for v in s.split('x')) for s in os.environ.get('SIZE', '390x780,320x568').split(',')]
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); port = srv.server_address[1]
ok = bad = 0
def ck(n, v, x=''):
    global ok, bad
    if v: ok += 1
    else: bad += 1
    print('PASS' if v else 'FAIL', n, '' if v else x, flush=True)
INIT = "(()=>{let off=0,q=[];const R=window.requestAnimationFrame.bind(window),P=performance.now.bind(performance);performance.now=()=>P()+off;window.requestAnimationFrame=f=>{q.push(f);return q.length};const run=()=>{const c=q;q=[];for(const f of c)f(performance.now())};const loop=()=>{run();R(loop)};R(loop);window.__ff=ms=>{off+=ms;run()}})()"
FIGHT = "()=>{const R=__ac2.rush,D=R.dev,G=D.G,S=D.S();if(!R.battling())return 'no';const pk=S.set.pick,a=G.auto;G.auto=true;S.set.pick=1;S.stat.pk=1;D.frame.skip=true;for(let i=0;i<30000&&G.phase!=='result';i++){__ff(33);if(i%60===0)D.P.hp=1e7;if(G.phase==='roulette'){const b=D.$('roulBtn');if(!b.disabled)b.click()}}D.frame.skip=false;S.set.pick=pk;G.auto=a;return G.phase+' '+Math.round(G.t)+' '+G.win}"
LOOK = """()=>{const P=__ac2.path,t=P.target(),n=P.now(),r=t&&t.r,c=document.querySelector('#coach'),b=c.querySelector('.csay'),sh=!document.querySelector('#shade').hidden,bb=b.getBoundingClientRect(),h=c.querySelector('.chand').getBoundingClientRect();
 return {q:n?n.id:'끝',t:r?[r.left+r.width/2,r.top+r.height/2,t.e.offsetWidth,t.e.offsetHeight].map(Math.round):null,say:t?t.say:'',txt:t?t.e.textContent.trim().slice(0,20):'',last:!!(t&&t.last),b:__ac2.rush.battling(),m:sh&&document.querySelector('#heading').textContent,out:!!(t&&c.classList.contains('on')&&(!b.hidden&&(bb.left<0||bb.right>innerWidth+1||bb.top<0||bb.bottom>innerHeight+1)||h.right>innerWidth+6||h.bottom>innerHeight+6)),bar:!document.querySelector('#pq').hidden,line:!document.querySelector('#pbt').hidden}}"""
def page(p, w, h, q):
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']); c = b.new_context(viewport={'width': w, 'height': h}); er = []
    def r(x):
        u = x.request.url.split('?')[0]
        for n in ['data', 'charts', 'stocks']:
            if FX and u.endswith('/' + n + '.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
        x.continue_() if '127.0.0.1' in u else x.abort()
    c.route('**/*', r); g = c.new_page(); g.on('pageerror', lambda e: er.append(str(e)[:200])); g.add_init_script(INIT); g.goto(f'http://127.0.0.1:{port}/ant2/merge.html?{q}&nohello=1'); g.wait_for_timeout(2200); return b, g, er
def walk(p, w, h):
    T = f'{w}x{h} '; b, g, er = page(p, w, h, 'try=new&offline=1'); n = 0; seen = []; last = ''; same = 0; out = []; small = []
    ck(T + '처음 화면: 러시·광장은 자물쇠, 시장은 열려 있다', g.evaluate("['rush','plaza'].every(k=>document.querySelector('#t-'+k).classList.contains('plk'))&&!document.querySelector('#t-signal').classList.contains('plk')"))
    v = g.evaluate("[...document.querySelectorAll('#app button')].filter(e=>e.offsetWidth&&!e.classList.contains('plk')&&!e.closest('#rush')&&getComputedStyle(e).visibility!=='hidden').map(e=>e.id||e.className)"); v = [x for x in v if x != 'pqS']; ck(T + '처음 화면의 누를 것 일곱 이하(건너뛰기 빼고)', len(v) <= 7, v)
    g.click('#t-plaza', force=True); g.wait_for_timeout(300); ck(T + '자물쇠를 누르면 언제 열리는지 말한다', g.evaluate("!document.querySelector('#shade').hidden&&/열려요/.test(document.querySelector('#sheet').textContent)")); g.click('#close'); g.wait_for_timeout(300)
    for i in range(260):
        g.wait_for_timeout(330); q = g.evaluate(LOOK); k = json.dumps([q['q'], q['txt'], q['m'], q['say']])
        if q['q'] not in seen: seen.append(q['q'])
        if q['q'] == STOP and STOP: break
        if k != last:
            n += 1; same = 0
            if SHOTS: os.makedirs(SHOTS, exist_ok=True); g.screenshot(path=f'{SHOTS}/{w}_{n:03d}_{q["q"]}.png')
        else: same += 1
        last = k
        if q['out']: out.append([q['q'], q['txt'], q['say']])
        if q['t'] and min(q['t'][2], q['t'][3]) < 40: small.append([q['q'], q['txt'], q['t']])
        if q['q'] == '끝' and not q['m']: break
        if q['t']: g.mouse.click(q['t'][0], q['t'][1])
        elif q['b']:
            if q['q'] == 'run1' and not same: g.wait_for_timeout(900); ck(T + '첫 판에 움직이는 법 한 줄', g.evaluate("!document.querySelector('#pbt').hidden"))
            r = g.evaluate(FIGHT)
            if 'true' not in r: ck(T + '판을 끝냈다 ' + q['q'], False, r)
        elif same > 2: g.evaluate("__ac2.sec(20)")
        if same > 22: break
    d = g.evaluate("[__ac2.path.data(),__ac2.snap().rush.stage]"); ck(T + '손가락만 따라가면 졸업한다', d[0]['end'] == 1 or bool(STOP), [q, d]); ck(T + '손가락과 말풍선이 화면 안', not out, out[:4]); ck(T + '가리킨 단추가 40px 이상', not small, small[:4])
    g.wait_for_timeout(1200)
    if not STOP: ck(T + '졸업 축하가 나온다', '졸업' in (g.evaluate("document.querySelector('#shade').hidden?'':document.querySelector('#heading').textContent") or ' '.join([last])), last)
    if not STOP: ck(T + '졸업하면 자물쇠가 없다', g.evaluate("!document.querySelector('.plk,.phd')&&!document.querySelector('#rush').shadowRoot.querySelector('.plk,.phd')"))
    ck(T + '체험은 내 기록을 건드리지 않는다', g.evaluate("Object.keys(localStorage).length") == 0); ck(T + '오류 없음', not er, er[:3]); b.close(); print(T, '거친 퀘스트', len(seen), seen)
def rest(p):
    b, g, er = page(p, 390, 780, 'offline=1'); G = lambda s: g.evaluate(s)
    ck('손님 점검: 새 기록은 길잡이가 켜진다', G("__ac2.path.on()")); G("__ac2.path.help()"); g.wait_for_timeout(200)
    for k in ['here', 'word', 'way']: G(f"document.querySelector('[data-ph={k}]').click()"); g.wait_for_timeout(120); ck('도움말 ' + k + ' 글이 안 잘림', *(lambda L: (not L, L))(G("[...document.querySelectorAll('#sheet .phelp *,#sheet .rtabs *')].filter(e=>!(e instanceof SVGElement)&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).display!=='inline').map(e=>e.tagName+':'+e.textContent.slice(0,20)+e.scrollWidth+'/'+e.clientWidth).slice(0,4)")))
    G("document.querySelector('#poff').click()"); G("document.querySelector('#poff').click()"); g.wait_for_timeout(400); ck('길잡이 끄기는 두 번 눌러야 하고 모두 열린다', not G("__ac2.path.on()") and not G("!!document.querySelector('.plk,.phd')"))
    G("__ac2.guideAgain()"); g.wait_for_timeout(400); ck('다시 보기: 켜지지만 잠기지 않는다', G("__ac2.path.on()") and not G("!!document.querySelector('.plk')")); G("__ac2.path.detail()"); g.wait_for_timeout(100); a = G("__ac2.path.now().id"); G("document.querySelector('#pskip').click()"); g.wait_for_timeout(300); G("document.querySelector('#pk1').click()"); g.wait_for_timeout(300); ck('이번 단계만 건너뛰기: 다음으로 넘어간다', G("__ac2.path.now().id") != a)
    G("__ac2.guideTo('done')"); g.wait_for_timeout(300); ck("guideTo('done') 이면 모두 열린다", not G("__ac2.path.on()") and not G("!!document.querySelector('.plk,.phd')")); g.reload(); g.wait_for_timeout(2000); ck('새로 열어도 그대로', not G("__ac2.path.on()")); ck('오류 없음', not er, er[:3]); b.close()
with sync_playwright() as p:
    if not os.environ.get('REST'):
        for w, h in SIZES: walk(p, w, h)
    rest(p)
print(f'E2E: {ok} pass / {bad} fail'); sys.exit(bad > 0)
