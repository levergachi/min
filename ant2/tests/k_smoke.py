"""시장 탭 화면 시험. ROOTJSON(heat·news·calendar·charts·stocks·data.json 폴더) · CHROME · SHOTS. Firebase 는 합성 자료, 모음 파일은 REAL=1 이면 ROOTJSON/ant2data 의 실제 것"""
import os, sys, functools, http.server, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); FX = os.environ.get('ROOTJSON', '/home/claude/build/web2'); SH = os.environ.get('SHOTS'); SH and os.makedirs(SH, exist_ok=True); P = F_ = 0
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); PORT = srv.server_address[1]
def ck(n, ok, d=''):
    global P, F_
    P += bool(ok); F_ += not ok; print(('PASS ' if ok else 'FAIL ') + n, '' if ok else str(d)[:400], flush=True)
T0 = 1798135200000; NOW = 1798218600000   # 2026-12-26 02:10 KST
Q = {k: {'p': p, 'pc': c, 'ts': t} for k, p, c, t in [('NASDAQ', 25187.15, 25028.96, T0), ('SPX', 7431.11, 7378.44, T0), ('DJI', 50538.62, 50106.46, T0), ('SOX', 9743.25, 9831.27, T0), ('USDKRW', 1342.14, 1336.25, 1798206180000), ('BTC', 49249.72, 49187.5, 1798211940000), ('ETH', 1567.4, 1560.0, 1798211880000), ('VIX', 14.82, 15.68, 1798136100000), ('TNX', 5.03, 5.028, 1798138800000)]}
FG = {'m': 11.0, 'pc': 48.7, 'r': 'neutral', 's': 54.3, 'ts': 1798211785277, 'w': 37.4, 'y': 58.0}
COM = {'v': 1, 'updated': '2026-12-25T16:23:00Z', 'reddit': {'ok': True, 'at': '2026-12-25T16:23:00Z', 'items': [{'t': f'Reddit sample post number {i} about markets', 'l': f'https://www.reddit.com/r/stocks/comments/{i}/', 'd': '2026-12-25T12:00:00Z', 'sub': 'stocks'} for i in range(7)]}, 'kr': {'ok': True, 'items': [{'t': f'국내 증권 글 보기 {i}번째', 'l': f'https://www.ppomppu.co.kr/zboard/view.php?id=stock&no={900+i}', 'd': '2026-12-25T12:00:00Z', 'pub': '뽐뿌 증권포럼'} for i in range(7)]}}
RANK = {'v': 1, 'updated': '2026-12-25T16:23:00Z', 'src': '', 'us': {'date': '261224', 'open': True, 'n': 900, 'vol': [[s, 38.77 + i, 40.05, 81234567 - i * 5e6] for i, s in enumerate(['SOXL', 'NVDA', 'TSLA', 'TQQQ', 'PLTR', 'AAPL', 'INTC', 'AMD', 'SPY', 'F'])], 'val': []}, 'kr': {'date': '261224', 'open': False, 'n': 300, 'vol': [['005930.KS', 183700, 180800, 15234567], ['005380.KS', 251000, 250000, 1234567]], 'val': []}, 'hot': {'at': '2026-12-25T16', 'items': [['NVDA', 'NVIDIA Corp', 141.83, 140.81, 1], ['ZZZZ', 'Some Unlisted Co', None, None, 0]]}}
RANK['kr'].update(val=[['005930.KS', 183700, 180800, 15234567]], sur=[['005380.KS', 251000, 250000, 1234567, 4.2]])
RANK['lg'] = {'us': {'date': '261224', 's': 61.4, 'comps': [['종목 폭', 63, '907종목 가운데 571개가 20일 평균 위'], ['새 고점', 71, '20일 새 고점 128개 · 새 저점 51개'], ['레버리지 쏠림', 42, '오르는 레버리지 71% · 내리는 상품 29% (5일 거래대금)'], ['반도체 힘', 58, '50일 평균보다 +1.6%']], 'was': [['전날', 57], ['1주 전', 38]]}, 'kr': {'date': '261224', 's': 24.2, 'comps': [['종목 폭', 21, '383종목 가운데 80개가 20일 평균 위']], 'was': []}}
days = ['26%02d%02d' % (m, d) for m in (9, 10, 11, 12) for d in range(1, 25)][-70:]
CLO = {'v': 1, 'updated': '', 'src': '', 'us': days, 'kr': days, 'items': {'005380.KS': [250000 + 1000 * (i % 9) for i in range(70)], '004370.KS': [None if i == 40 else 400000 + 500 * (i % 7) for i in range(70)]}}
MODE = {'ok': True, 'real': False}
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    def page(w, h, big=False, extra='&mq=1'):
        c = b.new_context(viewport={'width': w, 'height': h}, reduced_motion='reduce', is_mobile=big, has_touch=big); er, bad, tr = [], [], []
        c.add_init_script("Date.now=()=>%d+(performance.now()|0);" % NOW)
        if big: c.add_init_script("addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='*{-webkit-text-size-adjust:200%!important;text-size-adjust:200%!important}';document.head.append(s)})")
        def r(x):
            u = x.request.url; q = u.split('?')[0]; J = lambda o: x.fulfill(json=o)
            if not MODE['ok'] and ('.json' in q or '127.0.0.1' not in u): return x.fulfill(status=503, body='') if '127.0.0.1' in u else x.abort()
            if '/mkt/q.json' in q: return J(Q)
            if '/mkt/fg.json' in q: return J(FG)
            for n, o in [('community', COM), ('rank', RANK), ('closes', CLO)]:
                if q.endswith(f'/data/{n}.json'): return x.fulfill(path=f'{FX}/ant2data/{n}.json', content_type='application/json') if MODE['real'] else J(o)
            if 'translate.googleapis.com' in u: tr.append(u); return J([[['번역한 제목 ' + str(len(tr)), 'x']]])
            for n in ['heat', 'news', 'calendar', 'charts', 'stocks', 'data']:
                if q == f'http://127.0.0.1:{PORT}/{n}.json': return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
            x.continue_() if '127.0.0.1' in u else x.abort()
        c.route('**/*', r); g = c.new_page(); g.er = er; g.bad = bad; g.tr = tr
        g.on('pageerror', lambda e: er.append(str(e)[:300])); g.on('console', lambda m: m.type == 'error' and er.append(m.text[:200])); g.on('requestfailed', lambda q: bad.append(q.url[:120])); g.on('response', lambda q: q.status >= 400 and bad.append(str(q.status) + ' ' + q.url[:120]))
        g.goto(f'http://127.0.0.1:{PORT}/ant2/merge.html?offline=1{extra}'); g.wait_for_function('window.__ac2'); g.wait_for_timeout(600); g.evaluate("__ac2.guideTo('done')")
        if g.is_visible('#okb'): g.click('#okb')
        g.click('#t-signal'); g.wait_for_timeout(1500); return c, g
    shot = lambda g, n: SH and g.screenshot(path=f'{SH}/{n}.png')
    TOP = "q=>{const e=document.querySelector(q),n=document.querySelector('nav').getBoundingClientRect(),r=e.getBoundingClientRect(),land=n.left>200;return {t:Math.round(r.top),b:Math.round(r.bottom),end:Math.round(land?innerHeight:n.top)}}"
    WIDE = "()=>{const s=document.querySelector('#signal');return s.scrollWidth<=s.clientWidth+1&&document.documentElement.scrollWidth<=innerWidth+1}"
    SMALL = """()=>{const o=[],S=document.querySelector('#shade').hidden?'#mkt':'#sheet';for(const e of document.querySelectorAll(S+' button,'+S+' a')){const r=e.getBoundingClientRect(),b=getComputedStyle(e,'::before'),x=b.content!=='none'&&b.position==='absolute'?18:0;if(r.width&&(r.height+x<43.5||r.width<43.5))o.push([e.id||e.className||e.textContent.slice(0,9),Math.round(r.width),Math.round(r.height)])}for(const e of document.querySelectorAll(S+' *')){if([...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&e.offsetWidth&&parseFloat(getComputedStyle(e).fontSize)<11.9)o.push(['글자',e.textContent.slice(0,12),getComputedStyle(e).fontSize])}return o}"""
    see = lambda g, q: g.evaluate("q=>document.querySelector(q).scrollIntoView()", q)
    for w, h in [(390, 844), (360, 640), (320, 568), (844, 390)]:
        T = f'{w}x{h} '; c, g = page(w, h); shot(g, f'{w}_1')
        ck(T + '첫 칸이 시장', g.is_visible('#mkt') and g.is_hidden('#stock') and g.is_hidden('#siglist') and g.evaluate("[...document.querySelectorAll('#sigseg button')].map(b=>b.textContent).join()") == '시장,모의투자,배우기')
        V = {k: g.evaluate(TOP, q) for k, q in [('지수', '#stp'), ('일정', '.indc'), ('히트맵', '#heatw canvas'), ('뉴스', '#mkh-news'), ('첫 기사', '#nwl .mnw')]}; print('   ', T, {k: ('보임' if v['b'] <= v['end'] else '일부' if v['t'] < v['end'] else '아래') + ' ' + str(v['t']) + '~' + str(v['b']) + '/' + str(v['end']) for k, v in V.items()})
        if h > 600: ck(T + '첫 화면에 지수·일정·히트맵', all(V[k]['b'] <= V[k]['end'] for k in ('지수', '일정', '히트맵')), V); ck(T + '첫 화면에 뉴스 제목', V['뉴스']['t'] < V['뉴스']['end'] - 12, V['뉴스'])
        s = g.inner_text('#stp'); ck(T + '지수 8칸 값과 등락', g.locator('#stp button').count() == 8 and all(x in s for x in ['25,187.15', '+0.63%', '−0.90%', '1,342.14', '$49,250', '14.82']), s); ck(T + '기준 시각·지연 안내', '12/25 03:00' in g.inner_text('#stt') and '지연' in g.inner_text('#stt'), g.inner_text('#stt'))
        ck(T + '값이 칸을 넘지 않음', g.evaluate("[...document.querySelectorAll('#stp button *')].every(e=>e.getBoundingClientRect().width<=e.parentElement.getBoundingClientRect().width+1&&e.scrollWidth<=e.clientWidth+1)")); ck(T + '가로로 넘치지 않음', g.evaluate(WIDE)); ck(T + '누르는 자리 44·글자 12 이상', not g.evaluate(SMALL), g.evaluate(SMALL)[:6])
        g.click('#indb'); g.wait_for_timeout(200); s = g.inner_text('#indx'); ck(T + '지표 펼치기 네 칸', all(x in s for x in ['54', '중립', '모멘텀', '14.82', '20 아래면 평온', '5.03%', '성장주', '고용보고서', 'D-13', '12/24 종가 기준']) and g.locator('#indx .mblk').count() == 5 and all(x in s for x in ['레버가치 공탐지수', '61', '탐욕', '종목 폭', '전날 57', '사고팔 때를 알려 주는 값이 아니에요']), s); shot(g, f'{w}_ind'); ck(T + '펼쳐도 안 넘침', g.evaluate(WIDE)); g.click('#lgb [data-l=kr]'); ck(T + '레버가치 지수 국장', '24' in g.inner_text('#lgb') and '극단적 공포' in g.inner_text('#lgb'), g.inner_text('#lgb')); ck(T + '한 줄에도 레버가치', '61 탐욕' in g.inner_text('#indb'), g.inner_text('#indb')); g.click('#indb')
        see(g, '#mk-heat'); bx = g.locator('#heatw canvas').bounding_box(); g.mouse.click(bx['x'] + 20, bx['y'] + 30); g.wait_for_timeout(150); s = g.inner_text('.htp'); ck(T + '히트맵 칸: 이름·등락·점수 보기', '%' in s and '점수 보기' in s and g.get_attribute('.htp a', 'href').startswith('/#s='), s); h0 = bx['height']; g.click('.hft .sub'); g.wait_for_timeout(150); see(g, '#mk-heat'); bx = g.locator('#heatw canvas').bounding_box(); ck(T + '크게 보기', bx['height'] > h0 * 1.2, (h0, bx['height'])); ck(T + '분야별 평균 등락', g.locator('.hsr').count() >= 8 and '오름' in g.inner_text('.hsec') and g.evaluate(WIDE)); shot(g, f'{w}_heat'); g.click('[data-h=kr]'); g.wait_for_timeout(150); shot(g, f'{w}_heatkr'); ck(T + '국장', g.get_attribute('[data-h=kr]', 'aria-pressed') == 'true' and '한국' in g.get_attribute('#heatw canvas', 'aria-label'))
        for k in ['usj', 'krj', 'com', 'off', 'all', 'stk']: g.click(f'#nwf [data-n={k}]'); g.wait_for_timeout(60); ck(T + '뉴스 ' + k, 0 < g.locator('#nwl .mnw').count() <= 8, g.locator('#nwl .mnw').count())
        ck(T + '새 탭·안전한 링크', g.evaluate("[...document.querySelectorAll('#mkt a.mnw')].every(a=>a.target==='_blank'&&/noopener/.test(a.rel)&&a.protocol==='https:')")); n0 = g.locator('#nwl .mnw').count()
        if g.locator('#nwl .wide').count(): g.click('#nwl .wide')
        ck(T + '더 보기', g.locator('#nwl .mnw').count() > n0 or n0 < 8); see(g, '#mk-news'); g.wait_for_timeout(1200); ck(T + '영어 제목 자동 번역·저장', '번역한 제목' in g.inner_text('#nwl') and '(번역) ' in g.inner_text('#nwl') and g.evaluate("Object.keys(JSON.parse(localStorage.lgnk1)).length>0") and len(g.tr) <= 24, len(g.tr)); shot(g, f'{w}_news')
        ck(T + '뽐뿌가 먼저', g.locator('#cml .mnw').count() == 5 and '뽐뿌 증권포럼' in g.inner_text('#cml') and '막아 두어' in g.inner_text('#cml'), g.inner_text('#cml')); g.click('#cmf [data-c=rd]'); ck(T + '레딧은 자료가 있을 때만', g.locator('#cml .mnw').count() == 5); g.click('#cmf [data-c=st]'); g.wait_for_timeout(1300); ck(T + '스톡트윗 번역 표시', 0 < g.locator('#cml .mnw').count() <= 5 and '(번역)(스톡트윗) 번역한 제목' in g.inner_text('#cml'), g.inner_text('#cml')[:200]); ck(T + '커뮤니티 고지', '투자 권유 아님' in g.inner_text('#mk-com')); see(g, '#mk-com'); shot(g, f'{w}_com')
        ck(T + '거래량 10·휴장일에 장중이라고 하지 않음', g.locator('.rkr').count() == 10 and '만 주' in g.inner_text('#rkl') and '장중' not in g.inner_text('#rkl'), g.inner_text('#rkl')[-120:]); g.click('#rkl [data-m=kr]'); ck(T + '한국 거래량', '원' in g.inner_text('#rkl') and '삼성전자' in g.inner_text('#rkl')); g.click('#rkf [data-r=val]'); ck(T + '국장 거래대금', '억 원' in g.inner_text('#rkl') or '조 원' in g.inner_text('#rkl'), g.inner_text('#rkl')[:200]); g.click('#rkf [data-r=hot]'); ck(T + '국장 관심은 뜻을 밝힘', '평소의' in g.inner_text('#rkl') and '20일 평균' in g.inner_text('#rkl'), g.inner_text('#rkl')[-200:]); g.click('#rkf [data-r=for]'); ck(T + '외국인: 솔직한 안내와 링크', '표로 싣지 못해요' in g.inner_text('#rkl') and g.locator('#rkl .fgo').count() == 2 and 'type=buy' in g.get_attribute('#rkl .fgo >> nth=0', 'href')); g.click('#rkl [data-f=sell]'); ck(T + '외국인 파는 쪽', 'type=sell' in g.get_attribute('#rkl .fgo >> nth=0', 'href')); ck(T + '외국인 칸 안 넘침', g.evaluate(WIDE)); g.click('#rkf [data-r=hot]'); g.click('#rkl [data-m=us]'); ck(T + '미국 인기 순위와 출처', '스톡트윗' in g.inner_text('#rkl')); g.click('.rkr >> nth=1'); ck(T + '없는 종목은 안내', '모의투자에 없는' in g.inner_text('#toast')); ck(T + '아래쪽도 안 넘침', g.evaluate(WIDE)); ck(T + '아래쪽 크기', not g.evaluate(SMALL), g.evaluate(SMALL)[:6])
        g.click('#stp [data-k=USDKRW]'); ck(T + '환율은 지표 안내', '지표' in g.inner_text('#toast') and g.is_visible('#mkt')); g.click('#moodb'); ck(T + '분위기 → 배우기', g.is_visible('#siglist') and g.locator('.term').count() == 12)
        g.click('#sigseg [data-s=mkt]'); g.click('.mkp [data-p=SOXL]'); g.wait_for_selector('.lch svg', timeout=9000); s = g.inner_text('#sheet'); ck(T + '인기 칩 → 종목 창', 'SOXL' in s and '반도체지수(SOX)가 1% 오르면' in s, s[:200]); ck(T + '60일 선', 110 <= g.locator('.lch svg').bounding_box()['height'] <= 145 and '최근 60거래일' in s); ck(T + '종목 창 크기', not g.evaluate(SMALL), g.evaluate(SMALL)[:6]); shot(g, f'{w}_detail'); g.click('#close')
        g.click('#sigseg [data-s=mkt]'); g.click('.mkp [data-p=NVDA]'); g.wait_for_timeout(700); ck(T + '관련 뉴스 1~2건', 1 <= g.locator('#rnw .mnw').count() <= 2, g.locator('#rnw .mnw').count()); shot(g, f'{w}_nvda'); g.click('#close'); g.evaluate("document.querySelector('#signal').scrollTop=0"); shot(g, f'{w}_inv')
        R = g.evaluate("()=>{const n=document.querySelector('nav').getBoundingClientRect(),e=n.left>200?innerHeight:n.top;return [...document.querySelectorAll('#quotes .quote')].filter(q=>q.getBoundingClientRect().bottom<=e+1).length}"); print('   ', T, '모의투자 첫 화면 종목 줄', R)
        if h > 600: ck(T + '모의투자 첫 화면에 종목 3줄 이상', R >= 3, R)
        ck(T + '고지는 한 번', g.evaluate("(document.querySelector('#stock').innerText.match(/투자 권유 아님/g)||[]).length") == 1); ck(T + '자산 한 줄', g.locator('#book').bounding_box()['height'] <= 52 and all(x in g.inner_text('#book') for x in ['내 모의 자산', '투자 중', '쓸 수 있는 돈'])); ck(T + '모의투자 안 넘침', g.evaluate(WIDE))
        g.evaluate("document.querySelector('#signal').scrollTop=600"); g.wait_for_timeout(100); ck(T + '자산 줄은 붙어 있음', abs(g.evaluate("document.querySelector('#stbar').getBoundingClientRect().top-document.querySelector('#signal').getBoundingClientRect().top")) < 3); shot(g, f'{w}_inv2')
        g.fill('#search', '농심'); g.wait_for_timeout(250); s = g.inner_text('#quotes .quote >> nth=0'); ck(T + '모은 종가가 들어온 종목은 바로 연습', '준비 중' not in s and '원' in s, s); g.fill('#search', '')
        g.wait_for_timeout(200); ck(T + '오류·실패한 요청 없음', not g.er and not g.bad, (g.er[:3], g.bad[:3])); c.close()
    # 실제 모음 파일
    if os.path.exists(f'{FX}/ant2data/closes.json'):
        MODE['real'] = True; c, g = page(390, 844); s = g.inner_text('#cml'); ck('실제 자료: 레딧이 막히면 단추를 숨김', g.locator('#cml .mnw').count() > 0 and not g.is_visible('#cmf [data-c=rd]'), s); ck('실제 자료: 거래량 10', g.locator('.rkr').count() == 10); see(g, '#mk-rank'); shot(g, 'real_rank'); g.click('#rkf [data-r=hot]'); ck('실제 자료: 인기', g.locator('.rkr').count() > 0); shot(g, 'real_hot')
        g.click('#sigseg [data-s=invest]'); g.wait_for_timeout(2500); s = g.inner_text('#fcnt'); print('    종목 수', s.replace('\n', ' ')); g.click('#fmk [data-mk=KR]'); g.wait_for_timeout(300); n = g.evaluate("[...document.querySelectorAll('#quotes .quote')].filter(q=>/준비/.test(q.textContent)).length"); ck('실제 자료: 한국 종목도 거래 가능', n <= 2, n); shot(g, 'real_kr'); ck('실제 자료: 오류 없음', not g.er and not g.bad, (g.er[:3], g.bad[:3])); c.close(); MODE['real'] = False
    # 보유: 주문 단추와 평단선
    c, g = page(390, 844, extra='&mq=1&sim=1'); g.click('#sigseg [data-s=invest]'); g.wait_for_timeout(1500); s = g.inner_text('#session'); ck('장 닫힘 한 줄', '장 닫힘 · 12/28 23:30에 열려요' in s, s); g.fill('#search', 'NVDA'); g.wait_for_timeout(300); g.click('#quotes .qleft >> nth=0'); g.click('#db'); g.click('#qp1'); g.click('#confirm'); g.click('#review'); g.wait_for_timeout(1500)
    if g.is_visible('#close'): g.click('#close')
    g.fill('#search', ''); g.wait_for_timeout(200); g.click('#fmk [data-mk=held]'); g.wait_for_timeout(300); shot(g, 'held'); ck('가진 종목은 주문 단추', g.locator('#quotes .qord').count() == 1 and g.inner_text('#quotes .qord') == '주문 ›', g.inner_text('#quotes')[:200]); ck('투자 중 금액', '투자 중\n$0' not in g.inner_text('#book'), g.inner_text('#book'))
    if g.locator('#quotes .qord').count(): g.click('#quotes .qord'); g.wait_for_timeout(200); ck('주문 단추 → 주문 창', g.locator('#qty').count() == 1); g.click('#close')
    g.click('#quotes .qleft >> nth=0'); g.wait_for_timeout(300); ck('평단 점선', g.locator('.lch text.av').count() == 1); shot(g, 'held_detail'); c.close()
    # 글자 200%
    for w, h in [(320, 568), (390, 844)]:
        c, g = page(w, h, big=True); shot(g, f'big_{w}'); g.click('#indb'); g.wait_for_timeout(200); ck(f'글자 200% {w} 안 넘침', g.evaluate(WIDE)); g.click('#sigseg [data-s=invest]'); g.wait_for_timeout(900); ck(f'글자 200% {w} 모의투자', g.evaluate(WIDE)); shot(g, f'big_{w}_inv'); c.close()
    # 숨기면 받지 않는다
    c, g = page(390, 844); n = []; g.on('request', lambda q: '/mkt/' in q.url and n.append(q.url)); g.click('#t-den'); g.wait_for_timeout(6500); ck('다른 탭이면 시세를 받지 않음', not n and not g.evaluate("__ac2.mkt.state().on"), n[:2]); c.close()
    # 모든 자료가 막혔을 때
    MODE['ok'] = False; c, g = page(390, 844); s = g.inner_text('#mkt'); ck('모두 막힘: 화면은 살아 있고 안내가 나옴', all(x in s for x in ['받지 못했어요', '불러오지 못했어요', '다시 받기', '준비 중이에요']), s[:300]); pe = [e for e in g.er if 'Failed to load' not in e and 'net::' not in e]; ck('모두 막힘: 스크립트 오류 없음', not pe, pe[:3]); shot(g, 'down'); MODE['ok'] = True; g.click('#heatw .sub'); g.wait_for_timeout(1500); ck('다시 받기로 살아남', g.locator('#heatw canvas').count() == 1); c.close(); b.close()
print('K E2E:', P, 'pass /', F_, 'fail'); sys.exit(1 if F_ else 0)
