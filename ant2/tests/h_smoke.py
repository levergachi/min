"""m2-21 화면 시험: 첫 인사(이름·이어하기) · 튜토리얼 건너뛰기 · 연속 뽑기 · 기술 풍선 · 내 팀 기술만 · 보스 필살기 · 대기 화면"""
import os, sys, json, threading, functools, http.server, socketserver
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); FX = os.environ['FIXTURES']; res = [0, 0]; SH = os.environ.get('SHOTS')
if SH: os.makedirs(SH, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); P = srv.server_address[1]
def ck(n, ok, x=''):
    res[0 if ok else 1] += 1; print(('PASS ' if ok else 'FAIL ') + n + ('' if ok else ' ' + str(x)[:300]), flush=True)
def page(b, w=390, h=780, q='?offline=1', ua=None):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, **({'user_agent': ua} if ua else {}))
    def r(x):
        u = x.request.url.split('?')[0]
        for n in ['data', 'charts', 'stocks']:
            if u.endswith(f'/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
        x.continue_() if '127.0.0.1' in u else x.abort()
    c.route('**/*', r); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{P}/ant2/merge.html{q}'); g.wait_for_function('window.__ac2'); g.wait_for_timeout(700); return g
def shot(g, n):
    if SH: g.screenshot(path=f'{SH}/{n}.png')
D = '__ac2.rush.dev'
IP = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    # 첫 인사
    for w, h, ua, t in [(390, 780, None, '안드로이드'), (390, 780, IP, '아이폰'), (320, 568, IP, '작은 화면')]:
        g = page(b, w, h, '?offline=1&hello=1', ua); g.wait_for_selector('#hn'); shot(g, f'hello1-{t}'); T = t + ': '
        ck(T + '처음 열면 이름부터', '이름을 정해' in g.inner_text('#sheet') and g.locator('[data-hn]').count() == 3); g.click('#hnO'); ck(T + '빈 이름은 알려 준다', '이름을 적' in g.inner_text('#hnE'))
        g.click('[data-hn] >> nth=1'); v = g.input_value('#hn'); ck(T + '추천 이름은 12자 안', 2 < len(v) <= 12, v); g.fill('#hn', '운영자'); g.click('#hnO'); ck(T + '쓸 수 없는 이름은 까닭을 말한다', g.is_visible('#hn') and len(g.inner_text('#hnE')) > 4, g.inner_text('#sheet')[:200]); g.fill('#hn', '월가새싹7'); g.click('#hnO'); g.wait_for_timeout(300)
        s = g.inner_text('#sheet'); ck(T + '이름이 정해지고 이어지는 방법', g.evaluate('__ac2.snap().acc.nick') == '월가새싹7' and '같은 기기' in s and '다른 기기' in s and '이어하기 코드' in s, s[:300]); ck(T + '사파리와 홈 화면 앱은 따로라는 안내', ('기록이 따로' in s) == (ua is not None)); shot(g, f'hello2-{t}')
        ck(T + '가로로 넘치지 않음', g.evaluate('document.documentElement.scrollWidth') <= w); g.click('#hgo'); g.wait_for_timeout(400); ck(T + '닫히고 첫 할 일로', not g.is_visible('#shade') and not g.errs, g.errs); g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(700); ck(T + '두 번째부터는 묻지 않음', not g.is_visible('#hn')); g.context.close()
    g = page(b, q='?offline=1&hello=1'); g.wait_for_selector('#hn'); g.click('#hnR'); g.wait_for_selector('#hr'); g.fill('#hr', 'abcd2345efgh'); ck('코드는 저절로 모양을 맞춘다', g.input_value('#hr') == 'ABCD-2345-EFGH', g.input_value('#hr')); g.click('#hrO'); g.wait_for_timeout(700); ck('없는 코드는 알려 준다', len(g.inner_text('#hrF')) > 4 and g.is_visible('#hr'), g.inner_text('#hrF')); g.click('#hrB'); g.wait_for_selector('#hn'); ck('새로 시작으로 돌아간다', True); g.context.close()
    # 튜토리얼 건너뛰기
    g = page(b); g.wait_for_timeout(600); ck('건너뛰기 단추가 처음부터 보인다', g.is_visible('#pqS')); q0 = g.evaluate('__ac2.path.data().i'); g.click('#pqS'); s = g.inner_text('#sheet'); ck('두 가지 건너뛰기', '이번 단계만' in s and '모든 단계' in s); shot(g, 'skip'); g.click('#pk1'); g.wait_for_timeout(500)
    ck('이번 단계만: 하나 넘어간다', g.evaluate('__ac2.path.data().i') == q0 + 1 and g.evaluate('__ac2.path.on()')); g.click('#pqS'); g.click('#pkA'); ck('모두: 한 번 더 묻는다', g.is_visible('#pkA') and g.evaluate('__ac2.path.on()')); g.click('#pkA'); g.wait_for_timeout(700); ck('모두: 안내가 꺼지고 기능이 열린다', not g.evaluate('__ac2.path.on()') and not g.is_visible('#pqS') and not g.is_visible('#pq') and g.locator('nav .plk').count() == 0 and g.evaluate("__ac2.path.can('invest')")); ck('건너뛰기 오류 없음', not g.errs, g.errs)
    # 연속 뽑기
    g.evaluate(f"()=>{{const S={D}.S();S.sugar=9350;S.stage=S.sel=12;S.stat.pk=1;S.set.pick=1;S.set.ch3=1}}"); g.evaluate("__ac2.tab('rush')"); g.wait_for_timeout(500); g.evaluate(f"{D}.openSheet('pull')"); g.wait_for_timeout(300); R = lambda q: g.evaluate(f"q=>{D}.$('shB').querySelector(q).click()", q); I = lambda q: g.evaluate(f"q=>{D}.$(q).click()", q)
    R('[data-a=pk][data-v=c]'); ck('연속 뽑기: 할 수 있는 만큼만 켜짐', g.evaluate(f"[...{D}.$('shB').querySelectorAll('[data-a=chain]')].map(e=>e.disabled).join()") == 'false,false,false'); R('[data-a=chain][data-v="5"]'); g.wait_for_timeout(450); I('askOk'); g.wait_for_timeout(300); ck('연속 뽑기 진행 화면', g.evaluate(f"!{D}.$('chS').hidden")); shot(g, 'chain'); g.wait_for_function(f"!{D}.$('pullB').hidden", timeout=20000)
    n = g.evaluate(f"Object.values({D}.S().ch).reduce((a,v)=>a+v,0)"); ck('50회: 각설탕 4,500개로 50장', g.evaluate(f"{D}.S().sugar") == 9350 - 4500 and n == 50, [g.evaluate(f"{D}.S().sugar"), n]); shot(g, 'chain-end'); I('pullAgain'); g.wait_for_timeout(450); I('askOk'); g.wait_for_timeout(150); I('chF'); g.wait_for_timeout(300)
    ck('끝까지 · 바로 끝내기: 남는 것은 900개보다 적다', 0 <= g.evaluate(f"{D}.S().sugar") < 900 and g.evaluate(f"Object.values({D}.S().ch).reduce((a,v)=>a+v,0)") == 100, g.evaluate(f"{D}.S().sugar")); I('pullOk'); g.wait_for_timeout(700)
    g.evaluate(f"{D}.S().sugar=90000;{D}.S().set.ch3=1;{D}.openSheet('gear')"); g.evaluate(f"{D}.openSheet('pull')"); R('[data-a=pk][data-v=g]'); R('[data-a=chain][data-v="0"]'); g.wait_for_timeout(450); I('askOk'); g.wait_for_timeout(1200); I('chS'); g.wait_for_timeout(500); k = g.evaluate(f"{D}.S().sugar"); ck('장비: 멈추면 거기까지만 쓴다', 0 < k < 90000 and k % 900 == 0 and not g.evaluate(f"{D}.S().gear.some(i=>i.g<2&&!{D}.S().eq.includes(i.id))"), k); I('pullOk'); g.wait_for_timeout(200); ck('뽑기 오류 없음', not g.errs, g.errs)
    # 내 팀 기술만
    g.evaluate(f"()=>{{const S={D}.S();S.ch={{NVDA:4,삼성전자:2,KORU:1,SCHD:1}};S.lead='NVDA';S.duo=['삼성전자','KORU','SCHD'];S.up.hp=80;S.set.auto=1;S.set.mt2=1;{D}.openSheet('gear')}}"); I('shX'); g.wait_for_timeout(300); n0 = g.evaluate(f"{D}.EB.a.length+{D}.FX.count()"); g.wait_for_timeout(1200); ck('대기 화면은 가만히 있다(총알 없음)', g.evaluate(f"{D}.EB.a.length") == 0 and g.evaluate(f"{D}.EN.a.length") == 0)
    ck('무음 단추가 한 번에 듣는다', (I('muB'), g.wait_for_timeout(150), g.evaluate(f"{D}.$('muB').getAttribute('aria-pressed')"))[2] == 'true'); I('muB'); I('goBtn'); g.wait_for_function("__rushState.phase==='play'"); own = g.evaluate(f"Object.values({D}.KO()).filter(k=>k.who).map(k=>k.who)"); ck('나올 기술의 주인은 모두 내 팀', len(own) >= 6 and set(own) <= {'NVDA', '삼성전자', 'KORU', 'SCHD'}, own)
    bad = []
    for i in range(5):
        g.wait_for_function("__rushState.phase!=='levelup'", timeout=9000); g.evaluate(f"{D}.P.hp=1e7;{D}.openLevel()"); g.wait_for_function("__rushState.phase==='levelup'", timeout=20000); g.wait_for_timeout(120); bad += [x for x in g.evaluate(f"[...{D}.$('cards').children].map(c=>c.dataset.who)") if x and x not in ('NVDA', '삼성전자', 'KORU', 'SCHD')]; g.evaluate(f"{D}.$('cards').children[0].click()"); g.wait_for_timeout(500)
    ck('고르는 카드에도 남의 캐릭터 없음', not bad, bad)
    # 풍선
    g.evaluate(f"{D}.G.need=1e15;{D}.G.lvT=1e9;{D}.P.hp=1e7"); XY = lambda i, z: g.evaluate(f"([i,z])=>{{const r={D}.$(z).children[i].getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}}", [i, z]); BT = lambda: g.evaluate(f"{D}.$('bal').hidden?'':{D}.$('bal').innerText")
    g.wait_for_timeout(1200); g.mouse.move(*XY(0, 'slots')); g.wait_for_timeout(200); a = BT(); ck('기술 칸에 대면 풍선: 지금·다음', '지금' in a and '다음' in a, a); shot(g, 'balloon'); g.mouse.move(*XY(1, 'slots')); g.wait_for_timeout(200); ck('옆 칸으로 옮기면 바뀐다', BT() and BT() != a); g.mouse.move(195, 420); g.wait_for_timeout(200); ck('떼면 사라진다', BT() == ''); g.mouse.move(*XY(0, 'mtL')); g.wait_for_timeout(200); ck('위쪽 기여도 칸도 같다', '활약' in BT(), BT())
    box = g.evaluate(f"(()=>{{const r={D}.$('bal').getBoundingClientRect();return [r.left,r.right,r.top,r.bottom]}})()"); ck('풍선이 화면 안', box[0] >= 0 and box[1] <= 390 and box[2] >= 0 and box[3] <= 780, box); g.mouse.move(195, 420)
    # 보스
    for i in range(g.evaluate(f"{D}.BOSSES.length")):
        g.evaluate(f"i=>{{const D={D};D.G.bn=3;D.bossAt(i);D.P.hp=1e7;D.P.inv=9;D.G.boss.in=.01;D.G.boss.hp=D.G.boss.mh=1e12}}", i); g.wait_for_timeout(180); n = g.evaluate(f"()=>{{const D={D};D.sign('',2);return D.ZO.a.length+D.EB.a.length+(D.G.boss.q||[]).length+(D.G.boss.ch>0?1:0)+(D.G.boss.pull>0?1:0)}}"); g.wait_for_timeout(500); m = g.evaluate(f"()=>{{const D={D};return D.ZO.a.length+D.EB.a.length+D.LZN()}}"); ck(f'보스 {i + 1} 필살기가 나간다', n + m > 0, [n, m])
    g.mouse.move(195, 84); g.wait_for_timeout(200); ck('보스 줄 풍선: 필살기와 피하는 법', '필살기' in BT(), BT()); r = g.evaluate(f"(()=>{{const a={D}.$('bossBar').getBoundingClientRect(),b={D}.$('mt').getBoundingClientRect();return [a.bottom,b.top]}})()"); ck('보스 줄과 기여도 줄이 겹치지 않음', r[0] <= r[1] + 1, r)
    f = g.evaluate("()=>new Promise(r=>{let n=0,t=performance.now();const f=()=>{n++;performance.now()-t<2000?requestAnimationFrame(f):r(n/2)};f()})"); print('초당 그림', round(f)); ck('싸움 오류 없음', not g.errs, g.errs); shot(g, 'boss'); g.context.close()
    # 시장: 내 채널 · 신호봇 · 이슈 · 계산기 · 바로가기
    g = page(b); g.click('#pqS'); g.click('#pkA'); g.click('#pkA'); g.wait_for_timeout(500); g.click('#t-signal'); g.wait_for_timeout(1500); L = g.evaluate("[...document.querySelectorAll('.mych a')].map(a=>[a.innerText.trim(),a.href,a.target,a.rel])"); ck('내 채널 단추 여덟, 새 창', len(L) == 8 and all(x[1].startswith('https://') and x[2] == '_blank' and 'noopener' in x[3] for x in L) and L[0][0] == '오카방' and 'open.kakao.com' in L[0][1], L)
    J = json.load(open(f'{FX}/data.json')); top = J['signals'][0]; ck('시장 첫 화면에 신호봇 다섯', g.locator('.b5 button').count() == 5); g.click('#mk-jump button >> nth=1'); g.wait_for_timeout(300); ck('신호봇 칸: 자료 수와 같다', g.inner_text('.sgc button >> nth=0').split()[0] == str(len(J['signals'])) and g.inner_text('.sgc button >> nth=1').split()[0] == str(len(J['near']))); shot(g, 'sig')
    n1 = g.inner_text('.sgr >> nth=0'); g.click('.sgr >> nth=0'); s = g.inner_text('#sheet'); ck('종목 세부 점수: 칸마다 막대와 통과', g.locator('.sgi > div').count() >= 3 and '/ 100점' in s and '권유가 아니에요' in s and g.locator('#sgd a.go').get_attribute('href').startswith('https://levergachi.github.io/#s='), s[:200]); shot(g, 'sig-d'); g.click('#close')
    g.click('.sgm'); s = g.inner_text('#sheet'); ck('성적표: 자료의 평균을 그대로', f"{J['perf']['avg']:+.1f}%" in s and f"{J['perf']['n_have']}개" in s, s[:300]); g.click('#close'); g.fill('.sgf input', '없는종목'); ck('신호 찾기: 없으면 알려 준다', '찾는 종목이 없' in g.inner_text('#sigbot')); g.fill('.sgf input', ''); g.click('#sigseg [data-s=mkt]'); g.wait_for_timeout(300)
    ck('계산기 넷', g.locator('.mtl button').count() == 4)
    for i in range(4): g.locator('.mtl button').nth(i).click(); ck(f'계산기 {i + 1} 셈', g.locator('#tcr div').count() >= 3); g.fill('.tcal input >> nth=0', ''); ck(f'계산기 {i + 1} 빈 칸', '숫자를 모두' in g.inner_text('#tcr')); g.click('#close')
    ck('재생기는 누르기 전에는 없다', g.locator('iframe').count() == 0); g.locator('.ytp').click(); ck('누르면 공식 재생기', g.locator('#mk-lega iframe').get_attribute('src').startswith('https://www.youtube-nocookie.com/embed/videoseries?list=UU')); ck('바로가기 여덟', g.locator('.mgo a').count() == 8); ck('시장 가로로 넘치지 않음', g.evaluate('document.documentElement.scrollWidth') <= 390)
    g.evaluate("document.querySelector('.mych').scrollIntoView({block:'center'})"); g.wait_for_timeout(300); a = g.evaluate("document.querySelector('.mych').scrollLeft"); bx = g.locator('.mych').bounding_box(); g.mouse.move(bx['x'] + 260, bx['y'] + 30); g.mouse.down(); g.mouse.move(bx['x'] + 80, bx['y'] + 30, steps=6); g.mouse.up(); ck('마우스로 끌어 옆으로 넘긴다', g.evaluate("document.querySelector('.mych').scrollLeft") > a + 60 and len(g.context.pages) == 1); ck('시장 오류 없음', not g.errs, g.errs); shot(g, 'mkt'); b.close()
print('통과', res[0], '실패', res[1]); sys.exit(1 if res[1] else 0)
