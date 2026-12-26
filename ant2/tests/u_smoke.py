"""모의투자 종목 찾기 화면 시험. FIXTURES(charts.json 폴더) · CHROME · SHOTS"""
import os, sys, functools, http.server, socketserver, threading, datetime as dt_
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FX = os.environ['FIXTURES']; SH = os.environ.get('SHOTS'); SH and os.makedirs(SH, exist_ok=True); P = F_ = 0
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); PORT = srv.server_address[1]
def ck(n, ok, d=''):
    global P, F_
    P += bool(ok); F_ += not ok; print(('PASS ' if ok else 'FAIL ') + n, '' if ok else str(d)[:300], flush=True)
SMALL = """()=>{const o=[],S=document.querySelector('#shade').hidden?'#stock':'#sheet';for(const e of document.querySelectorAll(S+' button,'+S+' input')){const r=e.getBoundingClientRect();if(!r.width)continue;const b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute'?18:0;if(r.height+x<43.5||r.width<43.5)o.push([e.id||e.className||e.textContent.slice(0,9),Math.round(r.width),Math.round(r.height)])}for(const e of document.querySelectorAll(S+' *')){if(e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.offsetWidth&&parseFloat(getComputedStyle(e).fontSize)<(e.closest('#stno,#book,#x3b,.lch,.rnw')?12:14))o.push(['글자',e.textContent.slice(0,12),getComputedStyle(e).fontSize])}return o}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    def page(w, h, q='?offline=1', big=False):
        c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce'); er = []
        def r(x):
            u = x.request.url.split('?')[0]
            for n in ['data', 'charts', 'stocks']:
                if u.endswith(f'/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
            if u.endswith('/closes.json'): return x.fulfill(body='{}', content_type='application/json')   # 가격 없는 종목 화면을 보기 위해 덧붙는 종가를 비운다(k_smoke 가 채운 경우를 본다)
            x.continue_() if '127.0.0.1' in u else x.abort()
        c.route('**/*', r); g = c.new_page(); g.errs = er; g.on('pageerror', lambda e: er.append(str(e)[:300])); g.goto(f'http://127.0.0.1:{PORT}/ant2/merge.html{q}' + ('&' if '?' in q else '?') + 'nohello=1'); g.wait_for_function('window.__ac2'); g.wait_for_timeout(600); g.evaluate("__ac2.guideTo('done')")
        if g.is_visible('#okb'): g.click('#okb')
        g.click('#t-signal'); g.click('#sigseg [data-s=invest]'); g.wait_for_timeout(1500); return c, g
    shot = lambda g, n: SH and g.screenshot(path=f'{SH}/{n}.png'); names = lambda g: g.eval_on_selector_all('#quotes .qn b', 'a=>a.map(x=>x.textContent)'); book = lambda g: g.evaluate("JSON.parse(JSON.stringify(__ac2.invest().book))")
    for w, h in [(390, 780), (320, 568)]:
        T = f'{w} '; c, g = page(w, h); shot(g, f'{w}_1'); ck(T + '처음: 40줄·1,000개 넘는 목록·고지', g.locator('#quotes .quote').count() == 40 and int(g.inner_text('#fcnt b').replace(',', '').replace('개', '')) >= 1000 and '투자 권유 아님' in g.inner_text('#stno'), g.inner_text('#fcnt'))
        ck(T + '누르는 자리 44px·글자 14px', not g.evaluate(SMALL), g.evaluate(SMALL)[:6]); ck(T + '가로로 넘치지 않음', g.evaluate("document.querySelector('#signal').scrollWidth<=document.querySelector('#signal').clientWidth+1"))
        g.fill('#search', 'ㅅㅅㅈㅈ'); g.wait_for_timeout(250); ck(T + '첫소리 찾기', names(g)[0] == '삼성전자', names(g)[:3]); g.fill('#search', 'nvda'); g.wait_for_timeout(250); ck(T + '코드 찾기', names(g)[0] == '엔비디아'); g.fill('#search', ''); g.wait_for_timeout(250)
        for k, t in [('KR', '원'), ('US', '$')]: g.click(f'#fmk [data-mk={k}]'); g.wait_for_timeout(200); ck(T + k + ' 가격 단위', t in g.inner_text('.qmid b >> nth=0'), g.inner_text('.qmid >> nth=0')); shot(g, f'{w}_{k}')
        n0 = g.inner_text('#fcnt b'); g.click('#fty [data-ty=배당]'); g.wait_for_timeout(200); ck(T + '유형을 누르면 줄어듦', g.inner_text('#fcnt b') != n0 and g.get_attribute('#fty [data-ty=배당]', 'aria-pressed') == 'true'); g.click('#fty [data-ty=배당]'); g.wait_for_timeout(200); ck(T + '한 번 더 누르면 풀림', g.inner_text('#fcnt b') == n0)
        g.click('#typeb'); g.wait_for_timeout(150); shot(g, f'{w}_type'); L = g.eval_on_selector_all('#sheet [data-t]', 'a=>a.map(x=>x.dataset.t)'); g.click('#close'); bad = []
        for t in L[1:]: g.click('#typeb'); g.click(f'#sheet [data-t="{t}"]'); g.wait_for_timeout(60); (g.locator('#quotes .quote').count() > 0) or bad.append(t)
        ck(T + f'유형 {len(L) - 1}개를 하나씩 눌러 모두 결과가 있음', not bad and len(L) > 20, bad); g.click('#typeb'); g.click('#sheet [data-t=""]'); g.click('#fmk [data-mk=all]')
        for so in ['name', 'up', 'down', 'fav', 'div', 'base']: g.click('#sortb'); g.click(f'#sheet [data-so={so}]'); g.wait_for_timeout(80); so == 'up' and ck(T + '많이 오른 순', g.evaluate("(()=>{const v=[...document.querySelectorAll('.qmid small')].slice(0,12).map(x=>parseFloat(x.textContent.replace('실제 ','').replace('−','-')));return v.every((q,i)=>!i||q<=v[i-1])&&v[0]>0})()"))
        for _ in range(3): g.evaluate("document.querySelector('#signal').scrollTop=1e6"); g.wait_for_timeout(250)
        ck(T + '내리면 이어서 나옴', g.locator('#quotes .quote').count() >= 120, g.locator('#quotes .quote').count()); ck(T + '자산 줄은 위에 붙어 있음', g.evaluate("(()=>{const a=document.querySelector('#stbar').getBoundingClientRect(),b=document.querySelector('#signal').getBoundingClientRect();return Math.abs(a.top-b.top)<3})()")); shot(g, f'{w}_scroll')
        g.fill('#search', '농심'); g.wait_for_timeout(250); g.click('#quotes .qleft >> nth=0'); g.wait_for_timeout(150); s = g.inner_text('#sheet'); ck(T + '시세 준비 중: 주문 단추 없음·예상 가격 없음', '시세 준비 중' in s and not g.locator('#db').count() and '예상 가격은 보여' in s); shot(g, f'{w}_wait'); g.click('#dfav'); g.wait_for_timeout(80); ck(T + '즐겨찾기 켬', '빼기' in g.inner_text('#dfav')); g.click('#close'); g.fill('#search', ''); g.wait_for_timeout(200); g.click('#fmk [data-mk=fav]'); g.wait_for_timeout(150); ck(T + '즐겨찾기 목록', names(g) == ['농심'], names(g)); g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500); g.click('#t-signal'); g.click('#sigseg [data-s=invest]'); g.wait_for_timeout(1200); g.click('#fmk [data-mk=fav]'); g.wait_for_timeout(150); ck(T + '다시 열어도 즐겨찾기가 남음', names(g) == ['농심'], names(g)); g.click('#quotes .qfav'); g.wait_for_timeout(100); ck(T + '별을 다시 누르면 빠짐', '별을 누르면' in g.inner_text('#quotes'))
        g.click('#fmk [data-mk=all]'); g.fill('#search', 'SOXL'); g.wait_for_timeout(250); g.click('#quotes .qleft >> nth=0'); g.wait_for_timeout(150); s = g.inner_text('#sheet'); ck(T + '배수 상품: 0이 될 수 있음·값이 줄 수 있음 안내', '0이 될 수 있어요' in s and '줄어들 수 있어요' in s and '분류' in s); ck(T + '종목 창 단추 크기·글자', not g.evaluate(SMALL), g.evaluate(SMALL)[:6]); shot(g, f'{w}_lev'); g.click('#sheet [data-ty] >> nth=0'); g.wait_for_timeout(200); ck(T + '분류를 누르면 그 유형 목록', g.is_hidden('#sheet') and 'on' in (g.get_attribute('#fty button:nth-child(2)', 'class') or '') or g.locator('#fty .on').count() == 1); ck(T + '오류 없음', not g.errs, g.errs); c.close()
    # 거래: 시각을 정한 시험 시세. 토요일(2026-12-19) → 한국·미국 모두 마지막 종가
    c, g = page(390, 780, '?offline=1&sim=1'); g.evaluate('t=>__ac2.sim.set(t)', int(dt_.datetime(2026, 12, 19, 5, tzinfo=dt_.timezone.utc).timestamp() * 1000)); g.wait_for_timeout(400)
    def trade(name, buy=True, q=1):
        g.fill('#search', name); g.wait_for_timeout(350); g.click('#quotes .qleft >> nth=0'); g.wait_for_timeout(150); g.click('#db' if buy else '#ds'); g.wait_for_timeout(100)
        for _ in range(q): g.click('#qp1')
        shot(g, f'order_{name}_{buy}'); g.click('#confirm'); g.wait_for_timeout(100); t = g.inner_text('#sheet'); shot(g, f'review_{name}'); g.click('#review'); g.wait_for_timeout(500); g.is_visible('#close') and g.is_visible('#sheet') and g.click('#close'); return t
    t = trade('삼성전자', q=3); k = book(g); ck('한국 종목 매수: 원·달러·고정 환율이 함께 보임', '178,100원' in t and '게임 환율 1달러 = 1,400원(고정)' in t and k['x3']['p']['005930.KS']['q'] == 300, (t, k['x3'])); ck('정산 시작일은 마지막 종가 날', k['x3']['p']['005930.KS']['t'] == '261218', k['x3'])
    t = trade('코스트코', q=2); k = book(g); ck('실시간 목록 밖·안 미국 종목도 종가로 매수', 'COST' in k['x3']['p'], k['x3']); trade('PG', q=1); k = book(g); ck('새로 늘린 미국 종목 매수', len(k['x3']['p']) == 3, list(k['x3']['p']))
    g.fill('#search', ''); g.wait_for_timeout(200); g.click('#fmk [data-mk=held]'); g.wait_for_timeout(200); shot(g, 'held'); ck('보유 3종', len(names(g)) == 3, names(g)); g.click('#fmk [data-mk=all]'); trade('삼성전자', False, 3); k = book(g); ck('한국 종목 전량 매도', '005930.KS' not in k['x3']['p'], k['x3']); ck('장부: 현금은 원금에서 수수료만 줄어듦', 0 < 1e10 - int(k['cashMu']) - sum(int(v['b']) for v in k['x3']['p'].values()) < 2e7, k['cashMu'])
    g.evaluate('t=>__ac2.sim.set(t)', int(dt_.datetime(2026, 12, 21, 1, tzinfo=dt_.timezone.utc).timestamp() * 1000)); g.fill('#search', '삼성전자'); g.wait_for_timeout(300); g.click('#quotes .qleft >> nth=0'); g.wait_for_timeout(150); ck('한국장 장중에는 새 주문을 잠금', g.is_disabled('#db') and '한국장이 열려' in g.inner_text('#sheet'), g.inner_text('#sheet')[:200]); ck('오류 없음(거래)', not g.errs, g.errs); c.close(); b.close()
print(f'E2E: {P} pass / {F_} fail'); sys.exit(bool(F_))
