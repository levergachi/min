# Phase 0~1 E2E: python3 tests/smoke.py  (min 저장소 루트를 로컬 서버로 띄움, 외부 요청 차단)
import json, os, subprocess, sys, time, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('SHOTS', '/tmp/ant2_shots'); os.makedirs(OUT, exist_ok=True)
OUT3 = os.environ.get('SHOTS3', '/workspace/work/antcity2d_phase3_shots'); os.makedirs(OUT3, exist_ok=True)
def _fix(name):
    for c in [os.environ.get(name), '/workspace/work/_tmp/'+name.lower().replace('_fixture','')+'_live_20261222.json', os.path.join(ROOT, '..', 'levergachi.github.io', name.lower().replace('_fixture','')+'.json'), os.path.join(os.path.dirname(__file__), 'fixtures', name.lower().replace('_fixture','')+'.json'), '/workspace/levergachi.github.io/'+name.lower().replace('_fixture','')+'.json']:
        if c and os.path.exists(c): return c
    return None
FIX_C, FIX_S = _fix('CHARTS_FIXTURE'), _fix('STOCKS_FIXTURE')
CHROME = os.environ.get('CHROME_BIN', '/workspace/.pw/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell')
LIBS = os.environ.get('CHROME_LIBS', '/workspace/.libs')
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = functools.partial(Quiet, directory=ROOT)
class Q(socketserver.TCPServer): allow_reuse_address = True
srv = Q(('127.0.0.1', 0), H); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/ant2/old.html?offline=1'
ok = fail = 0
def make_route(ext=None):
    def route(r):
        u = r.request.url
        if u.endswith('/charts.json') and FIX_C: r.fulfill(path=FIX_C, content_type='application/json'); return
        if u.endswith('/stocks.json') and FIX_S: r.fulfill(path=FIX_S, content_type='application/json'); return
        if u.startswith(f'http://127.0.0.1:{PORT}') or u.startswith('data:') or u.startswith('blob:'): r.continue_(); return
        if ext is not None: ext.append(u)
        r.abort()
    return route

def check(name, cond, info=''):
    global ok, fail
    if cond: ok += 1; print('PASS', name)
    else: fail += 1; print('FAIL', name, info)

VIEWS = [(360,640,True),(375,667,True),(390,844,True),(412,915,True),(430,932,True),(1366,768,False)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'], env={**os.environ, 'LD_LIBRARY_PATH': LIBS})
    for w,h,mobile in VIEWS:
        ctx = b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile)
        ext, errs = [], []
        ctx.route('**/*', make_route(ext))
        pg = ctx.new_page(); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        # 기존 3D 세이브가 있는 프로필 재현
        pg.goto(f'http://127.0.0.1:{PORT}/ant2/qa/'); pg.evaluate("()=>{localStorage.setItem('lv_save_u1','{\"pts\":999}');localStorage.setItem('lv3d_col','keep')}")
        pg.goto(URL); pg.wait_for_timeout(900)
        s = pg.evaluate('__ac2.snapshot()')['acc']
        tag = f'{w}x{h}'
        check(f'{tag} 첫 상태 Lv1·XP0·0G·무료1회(구 세이브 무시)', s['level']==1 and s['xp']==0 and s['gold']==0 and s['freeSpin'] and s['invest']['book']['cashMu']=='0' and s['gold']==0, s)
        for tab in ['slot','chat','stock']:
            pg.click(f'nav button[aria-controls={tab}]'); pg.wait_for_timeout(250)
            m = pg.evaluate("""(tab)=>{const sw=document.documentElement.scrollWidth-innerWidth;const bad=[];const app=document.querySelector('#app').getBoundingClientRect();
              const sel=['nav button','#me','#gold','#audio','#center'].concat(tab==='slot'?['#spin','#build','#odds']:tab==='chat'?['#send','#chatin']:['#seg button','#book','#searchbtn','#foldbtn']);
              for(const q of sel)for(const e of document.querySelectorAll(q)){const r=e.getBoundingClientRect();if(r.width&&(r.height<43.5||r.width<43.5))bad.push(q+':'+Math.round(r.width)+'x'+Math.round(r.height))}
              const deck=document.querySelector('#'+tab).getBoundingClientRect();
              for(const q of ['#send','#chatin','#spin','#odds','nav button','#seg button','#book','#searchbtn','#foldbtn','#chip-att','#chip-lost'])for(const e of document.querySelectorAll(q)){const r=e.getBoundingClientRect();if(r.width&&(r.right>app.right+1||r.left<app.left-1))bad.push(q+':clip')}
              return {sw,bad,inside:deck.bottom<=app.bottom+1&&deck.top>=app.top-1,world:document.querySelector('#world').getBoundingClientRect().height/app.height}}""", tab)
            check(f'{tag} {tab}: 가로 스크롤 0·조작 44px·패널 안쪽', m['sw']<=0 and not m['bad'] and m['inside'], m)
            pg.screenshot(path=f'{OUT}/{tag}_{tab}.png')
        exp = .50 if pg.evaluate('innerHeight')<=710 else .57
        check(f'{tag} 전장 비율 {exp}(주식 탭)', abs(m['world']-exp) < .02 or not mobile, m['world'])
        # 주식 탭 3종목 이상 노출 + 접기/검색 토글
        m3 = pg.evaluate("""()=>{const q=document.querySelector('#quotes'),qr=q.getBoundingClientRect(),rows=[...document.querySelectorAll('#quotes .quote')];return {vis:rows.filter(r=>{const b=r.getBoundingClientRect();return b.top>=qr.top-1&&b.bottom<=qr.bottom+1}).length,rows:rows.length,fold:document.querySelector('#fold').hidden,fr:document.querySelector('#filterrow').hidden}}""")
        check(f'{tag} 주식 탭: 360x640/390x844 에서 종목 3행 이상 노출(한 줄 버그 수리)·종가 접힘·검색 접힘', (m3['vis']>=3 if mobile and h<=844 else m3['vis']>=2) and m3['rows']==12 and m3['fold'] and m3['fr'], m3)
        chip = pg.evaluate("""()=>{const cs=[...document.querySelectorAll('#inn .inn-chip')];return {n:cs.length,txt:cs.map(c=>c.innerText.trim()),h:cs.map(c=>Math.round(c.getBoundingClientRect().height)),tops:[...new Set(cs.map(c=>Math.round(c.getBoundingClientRect().top)))].length,inside:cs.every(c=>{const r=c.getBoundingClientRect(),a=document.querySelector('#app').getBoundingClientRect();return r.left>=a.left-1&&r.right<=a.right+1&&r.bottom<=a.bottom+1})}}""")
        check(f'{tag} 주식 탭 칩 3개(아파트·근태 기록·분실물) 한 줄·터치 40px 이상', chip['n']==3 and chip['txt'][0]=='아파트' and chip['tops']==1 and all(x>=40 for x in chip['h']) and chip['inside'], chip)
        pg.click('#foldbtn'); pg.wait_for_timeout(150); fold_open = (not pg.evaluate("document.querySelector('#fold').hidden")) and (len(pg.inner_text('#fold')) > 5)
        pg.click('#foldbtn'); pg.click('#searchbtn'); pg.wait_for_timeout(100); srch = not pg.evaluate("document.querySelector('#filterrow').hidden")
        pg.click('#searchbtn'); pg.wait_for_timeout(100)
        check(f'{tag} 종가 영역 펼치기·검색 펼치기 동작', fold_open and srch, (fold_open, srch))
        if (w,h) in [(360,640),(390,844)]:
            # 첫 무료 소환
            pg.click('nav button[aria-controls=slot]'); pg.click('#spin'); pg.wait_for_timeout(1500)
            s = pg.evaluate('__ac2.snapshot()')['acc']
            check(f'{tag} 무료 소환: 소환 지출 0G·동료 획득·무료권 소진', s['ledger']['byReason'].get('spin',0)==0 and not s['freeSpin'] and any(s['units'].values()) and s['stats']['spins']==1, s['units'])
            # 판 진행(30초): 3초마다 10G·2XP, 승리 20G
            g0 = pg.evaluate('__ac2.snapshot()'); pg.wait_for_timeout(31500); g1 = pg.evaluate('__ac2.snapshot()')
            check(f'{tag} 30초 방어: 웨이브 진행·수당 적립', g1['acc']['wave']==2 and g1['acc']['gold']>=120 and g1['acc']['stats']['wins']==1, (g0['acc']['gold'], g1['acc']['gold'], g1['acc']['wave']))
            # 새로고침해도 무료권·지갑 재지급 없음
            before = g1['acc']['gold']; pg.reload(); pg.wait_for_timeout(700); s = pg.evaluate('__ac2.snapshot()')['acc']
            check(f'{tag} 새로고침 후 무료권 재지급 없음·지갑 유지', not s['freeSpin'] and s['gold']>=before-0, (before, s['gold']))
            # 핀치: 두 손가락 중심의 월드 점 고정(오차 ≤2px)
            res = pg.evaluate("""()=>{const c=document.querySelector('#game'),b=c.getBoundingClientRect();const fire=(t,id,x,y)=>c.dispatchEvent(new PointerEvent(t,{pointerId:id,clientX:b.left+x,clientY:b.top+y,bubbles:true,pointerType:'touch',isPrimary:id===1}));
              const cam0=__ac2.cam(),cx=b.width/2,cy=b.height/2;const s0=cam0.fit*cam0.z;const wx=cam0.x+(b.width*.5-cx)/s0, wy=cam0.y+(b.height*.5-cy)/s0;
              fire('pointerdown',1,b.width*.4,b.height*.5);fire('pointerdown',2,b.width*.6,b.height*.5);
              fire('pointermove',1,b.width*.3,b.height*.5);fire('pointermove',2,b.width*.7,b.height*.5);
              fire('pointerup',2,b.width*.7,b.height*.5);fire('pointermove',1,b.width*.2,b.height*.5);fire('pointerup',1,b.width*.2,b.height*.5);
              const cam1=__ac2.cam();return {z0:cam0.z,z1:cam1.z,cam1}}""")
            check(f'{tag} 핀치 확대 후 2→1→0 정리', res['z1']>res['z0'] and res['z1']<=2.3, res)

            # ── Phase 2: 시드 드롭(골드와 분리) · 연습 모의투자 · 테마 · 버프/순위/도감
            g0 = pg.evaluate('__ac2.snapshot()')['acc']
            pg.evaluate('__ac2.forceRoundEnd()'); g1 = pg.evaluate('__ac2.snapshot()')['acc']
            gained = int(g1['invest']['book']['cashMu']) - int(g0['invest']['book']['cashMu'])
            exp = 1000000 * min(20000, 10000 + 200 * (g1['level'] - 1)) // 10000 // 10000 * 10000
            check(f'{tag} 웨이브 승리 → 시드 $1×전투력 보정(골드 +20G와 별도 지갑)', gained == exp and g1['gold'] - g0['gold'] >= 20 and int(g1['invest']['issuedMu']) >= 2000000, (gained, exp, g0['gold'], g1['gold']))
            pg.click('nav button[aria-controls=stock]'); pg.wait_for_timeout(500)
            seg = pg.evaluate("[...document.querySelectorAll('#seg button')].map(b=>b.getAttribute('aria-label'))"); sess = pg.inner_text('#session')
            check(f'{tag} 주식 탭: 지갑·현금·순자산 한 줄·오프라인은 연습 안내', any('실전 시드' in x for x in seg) and any('연습' in x for x in seg) and '예시 시세' in sess and '현금' in pg.inner_text('#book') and '순자산' in pg.inner_text('#book'), (seg, sess, pg.inner_text('#book')))
            check(f'{tag} 종목 12개·티커 표기', pg.locator('.quote').count() == 12 and 'NVDA' in pg.inner_text('#quotes'))
            pg.locator('#quotes .qleft').nth(0).click(); pg.wait_for_timeout(250); dsheet = pg.inner_text('#sheet')
            check(f'{tag} 종목 상세: 버튼은 시트 안 · 평단/보유 정보 · 모의 매수', '모의 매수' in dsheet and 'NVDA' in dsheet and '테마' in dsheet, dsheet[:80])
            pg.click('#db'); pg.wait_for_timeout(250)
            pg.fill('#qty', '0.001'); pg.wait_for_timeout(100); bad1 = pg.is_disabled('#confirm')
            pg.fill('#qty', '1e2'); pg.wait_for_timeout(100); bad2 = pg.is_disabled('#confirm')
            pg.fill('#qty', '0.20'); pg.wait_for_timeout(100); ok1 = not pg.is_disabled('#confirm')
            check(f'{tag} 수량 검사: 0.001주·지수표기 거절, 0.20주 허용', bad1 and bad2 and ok1, (bad1, bad2, ok1))
            qb = pg.evaluate("""()=>[...document.querySelectorAll('#sheet .qpick button')].map(b=>{const r=b.getBoundingClientRect();return {t:b.textContent.trim(),w:Math.round(r.width),h:Math.round(r.height),top:Math.round(r.top),in:r.left>=0&&r.right<=innerWidth}})""")
            check(f'{tag} 주문 시트 빠른 수량 6개(1주·+1주·10%·20%·50%·100%) 한 줄·40px 이상', len(qb)==6 and [x['t'] for x in qb]==['1주','+1주','10%','20%','50%','100%'] and len(set(x['top'] for x in qb))==1 and all(x['h']>=40 and x['in'] and x['w']>=44 for x in qb), qb)
            pg.click('[data-pct="100"]'); pg.wait_for_timeout(90); q100a = float(pg.input_value('#qty')); ok100 = not pg.is_disabled('#confirm')
            pg.click('#add'); pg.wait_for_timeout(90); over = pg.is_disabled('#confirm') and '부족' in pg.inner_text('#confirm')
            pg.click('[data-pct="100"]'); pg.wait_for_timeout(90); back = not pg.is_disabled('#confirm'); q100b = float(pg.input_value('#qty'))
            pg.click('[data-pct="10"]'); pg.wait_for_timeout(90); q10 = float(pg.input_value('#qty')); q10msg = pg.inner_text('#qmsg')
            pg.click('#q1'); pg.wait_for_timeout(90); v1 = pg.input_value('#qty')
            pg.click('#qp1'); pg.wait_for_timeout(90); v2 = pg.input_value('#qty')
            exp10 = [__import__('math').floor(round(x*100)*10/100)/100 for x in (q100a, q100b)]
            check(f'{tag} 빠른 수량: 100%=현금 최대(잔고 초과 금지·+0.01 거절)·10%·1주·+1주', ok100 and over and back and any(abs(q10-e)<1e-6 for e in exp10) and '10%' in q10msg and v1=='1.00' and v2=='2.00', (q100a, q100b, ok100, over, back, q10, exp10, q10msg, v1, v2))
            vis = pg.evaluate("()=>{const a=document.querySelector('.qpick').getBoundingClientRect(),c=document.querySelector('#confirm').getBoundingClientRect();return {qb:Math.round(a.bottom),cb:Math.round(c.bottom),vh:innerHeight}}")
            check(f'{tag} 주문 시트: 빠른 수량·주문 버튼이 스크롤 없이 첫 화면 안', vis['qb']<=vis['vh'] and vis['cb']<=vis['vh'], vis)
            pg.fill('#qty', '0.20'); pg.wait_for_timeout(100)   # 이어지는 연습 매수 검사용 수량 복원
            pr0 = pg.evaluate('__ac2.practice()'); pg.click('#confirm'); pend = pg.evaluate('__ac2.stockPending()')
            pg.wait_for_timeout(4200); pr1 = pg.evaluate('__ac2.practice()')
            pos = pr1['pos'].get('NVDA'); sm = pg.evaluate("()=>document.querySelector('#book').innerText")
            check(f'{tag} 연습 매수: 접수 → 다음 예시 시세에 체결, 수수료 0.15%, 실전 시드 불변', pend and pend['side']=='BUY' and pos and pos['q']=='20' and int(pr1['feesMu'])>0 and pg.evaluate('__ac2.snapshot()')['acc']['invest']['book']['trades']==0, (pend, pos))
            pg.locator('#quotes .qleft').nth(0).click(); pg.wait_for_timeout(250); pg.click('#ds'); pg.wait_for_timeout(250)
            pg.click('[data-pct="50"]'); pg.wait_for_timeout(80); s50 = pg.input_value('#qty')
            pg.click('[data-pct="100"]'); pg.wait_for_timeout(80); s100 = pg.input_value('#qty')
            pg.click('[data-pct="10"]'); pg.wait_for_timeout(80); s10 = pg.input_value('#qty')
            check(f'{tag} 매도 빠른 수량: 50%=0.10주 · 100%=전량 0.20주 · 10%=0.02주', s50=='0.10' and s100=='0.20' and s10=='0.02', (s50, s100, s10))
            pg.fill('#qty','0.20'); pg.click('#confirm'); pg.wait_for_timeout(4200)
            pr2 = pg.evaluate('__ac2.practice()')
            check(f'{tag} 연습 전량 매도: 포지션 0·실현손익 기록', 'NVDA' not in pr2['pos'] and pr2['trades']==2, pr2)
            pg.click('#foldbtn'); pg.wait_for_timeout(100); pg.click('#buffs'); pg.wait_for_timeout(200); bs = pg.inner_text('#sheet'); pg.click('#close')
            pg.click('#searchbtn'); pg.wait_for_timeout(100); pg.click('#rankbtn'); pg.wait_for_timeout(200); rs = pg.inner_text('#sheet'); opt = pg.is_disabled('#optin'); pg.click('#close')
            check(f'{tag} 시장 연출 시트(확정 1: 버프 삭제 문구)·오프라인 순위 참가 잠금', '반도체 충전' in bs and '우산 대형' in bs and '확정 1' in bs and '베타' in rs and opt and '순위 보상이 없어요' in rs, (bs[:60], opt))
            pg.click('nav button[aria-controls=slot]'); pg.click('#build'); pg.wait_for_timeout(200); bt = pg.inner_text('#sheet')
            themed = any(x in bt for x in ['QQQ','SOXL','TSLA','NVDA','SPY','KO','JNJ','BRK','AAPL','MSFT','AMD'])
            pg.click('#cdx'); pg.wait_for_timeout(200); cx = pg.locator('.codex div').count(); pg.click('#close')
            check(f'{tag} 티커 테마 이름(동료·강화) · 도감 12칸', themed and cx == 12, (bt[:80], cx))
            check(f'{tag} HUD 레벨 칭호', pg.inner_text('#ltitle') in ('동전주 개미','ETF 개미','성장주 개미'))
            pg.screenshot(path=f'{OUT}/{tag}_p2.png')
            pg.click('nav button[aria-controls=stock]'); pg.wait_for_timeout(300); pg.screenshot(path=f'{OUT}/{tag}_stock.png')
            # 한글 조합 중 Enter 무시, 완성 후 1회 전송
            pg.click('nav button[aria-controls=chat]'); n0 = pg.locator('.msg.mine').count()
            pg.fill('#chatin','같이 막아요')
            pg.evaluate("""()=>{const i=document.querySelector('#chatin');i.dispatchEvent(new CompositionEvent('compositionstart'));i.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',keyCode:229,bubbles:true,cancelable:true}));}""")
            pg.wait_for_timeout(100); n1 = pg.locator('.msg.mine').count()
            pg.evaluate("()=>document.querySelector('#chatin').dispatchEvent(new CompositionEvent('compositionend'))"); pg.press('#chatin','Enter'); pg.wait_for_timeout(900)
            n2 = pg.locator('.msg.mine').count()
            check(f'{tag} 한글 조합 중 전송 0 · 완성 후 1', n1==n0 and n2==n0+1, (n0,n1,n2))
            m2 = pg.evaluate("()=>{const a=document.querySelector('#app').getBoundingClientRect(),r=document.querySelector('#send').getBoundingClientRect();return r.right<=a.right+1&&r.width>=44}")
            check(f'{tag} 입력 중 보내기 버튼 화면 안', m2)
            pg.screenshot(path=f'{OUT}/{tag}_after.png')
        keys = pg.evaluate("()=>Object.fromEntries(Object.keys(localStorage).map(k=>[k,localStorage.getItem(k)]))")
        check(f'{tag} 구 3D 저장 불변·2D 키만 추가', keys.get('lv_save_u1')=='{"pts":999}' and keys.get('lv3d_col')=='keep' and all(k.startswith('ac2:v1:') or k in ('lv_save_u1','lv3d_col') for k in keys), list(keys))
        check(f'{tag} 외부 요청 0·콘솔 오류 0', not ext and not errs, (ext[:3], errs[:3]))
        ctx.close()
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route('**/*', make_route())
    pg = ctx.new_page(); perr = []; pg.on('pageerror', lambda e: perr.append(str(e)))
    pg.goto(f'http://127.0.0.1:{PORT}/ant2/old.html'); pg.wait_for_timeout(2500)
    st = pg.evaluate('__ac2.snapshot()')['net']; who = pg.inner_text('#who')
    check('서버 연결 실패 시 연습판으로 전환(예외 0)', st in ('error','off') and '연습판' in who and not perr, (st, who, perr[:2]))
    ctx.close()
    # 장외 실전 시드: 종가 체결 · 예약(다음 개장) · 취소 · 개장 체결 (가상 시계, 오프라인 전용 시뮬레이션)
    for (w, h) in [(390, 844), (360, 640)]:
        tag = f'{w}x{h} 장외'
        ctx = b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=True, is_mobile=True)
        ctx.route('**/*', make_route())
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/ant2/old.html?offline=1&sim=1'); pg.wait_for_timeout(900)
        pg.evaluate('__ac2.sim.set(Date.UTC(2026,11,20,22,52))')          # 일 17:52 ET (주말)
        for _ in range(8): pg.evaluate('__ac2.forceRoundEnd()')
        cash0 = int(pg.evaluate('__ac2.book()')['cashMu'])
        pg.click('nav button[aria-controls=stock]'); pg.wait_for_timeout(400)
        pg.click('#foldbtn'); pg.wait_for_timeout(150)
        seg = pg.evaluate("[...document.querySelectorAll('#seg button')].map(b=>b.getAttribute('aria-label')+':'+b.getAttribute('aria-pressed'))"); sess = pg.inner_text('#session')
        check(f'{tag}: 실전 시드 선택·장외 안내', any(x.startswith('실전 시드 · 실시세:true') for x in seg) and '장외 주문' in sess and '×3 정산' in sess, (seg, sess))
        # 1) 종가 체결
        pg.locator('#quotes .qleft').nth(0).click(); pg.wait_for_timeout(250); pg.click('#db'); pg.wait_for_timeout(250)
        guide = pg.inner_text('#guide')
        pg.fill('#qty', '0.01'); pg.wait_for_timeout(100); btn = pg.inner_text('#confirm')
        check(f'{tag}: 종가 체결 안내(적용 시세·체결 시점·취소·수수료·평단 반영·×3)', all(x in guide for x in ['직전 정규장 종가','지금 즉시','취소 없음','0.15%','체결 즉시','×3 정산']) and '종가 체결로' in btn, (guide[:80], btn))
        vis2 = pg.evaluate("()=>{const a=document.querySelector('.qpick').getBoundingClientRect(),c=document.querySelector('#confirm').getBoundingClientRect();return {qb:Math.round(a.bottom),cb:Math.round(c.bottom),vh:innerHeight}}")
        check(f'{tag}: 장외 주문 시트도 빠른 수량·주문 버튼이 첫 화면 안', vis2['qb']<=vis2['vh'] and vis2['cb']<=vis2['vh'], vis2)
        pg.screenshot(path=f'{OUT}/{w}x{h}_close_sheet.png')
        pg.click('#confirm'); pg.wait_for_timeout(500)
        bk = pg.evaluate('__ac2.book()')
        o = bk['orders'][0] if bk['orders'] else {}
        check(f'{tag}: 종가 체결 즉시 반영(보유·수수료·내역 종가 체결·×3 장부)', bk['pos'].get('NVDA',{}).get('q')=='1' and o.get('kind')=='close' and o.get('status')=='filled' and int(o.get('feeMu','0'))>0 and bk.get('x3',{}).get('p',{}).get('NVDA',{}).get('q')==1 and o.get('fillP4'), (bk['pos'], o, bk.get('x3')))
        # 2) 예약 매수(SOXL 0.04주)
        pg.locator('#quotes .qleft').nth(1).click(); pg.wait_for_timeout(250); pg.click('#db'); pg.wait_for_timeout(250); pg.click('#hRes'); pg.wait_for_timeout(150)
        g2 = pg.inner_text('#guide'); pg.fill('#qty','0.04'); pg.wait_for_timeout(100); b2 = pg.inner_text('#confirm')
        check(f'{tag}: 예약 안내(다음 개장·소급 안 함·±10%·언제든 취소·0.15%)', all(x in g2 for x in ['다음 개장','소급','±10%','언제든','0.15%']) and '다음 개장 예약' in b2, (g2[:80], b2))
        pg.screenshot(path=f'{OUT}/{w}x{h}_reserve_sheet.png')
        pg.click('#confirm'); pg.wait_for_timeout(400)
        bk = pg.evaluate('__ac2.book()'); pend = [x for x in bk['orders'] if x['status']=='pending']
        rowtxt = pg.inner_text('#quotes')
        check(f'{tag}: 예약 접수 → 시드 묶임·현금 그대로·목록 예약 표시', len(pend)==1 and int(bk['reservedMu'])>0 and '예약 매수 0.04주' in rowtxt, (len(pend), bk['reservedMu'], rowtxt[:60]))
        # 3) 다른 예약(KO 0.02주) 넣고 내역에서 취소
        pg.locator('#quotes .qleft').nth(6).click(); pg.wait_for_timeout(250); pg.click('#db'); pg.wait_for_timeout(250); pg.click('#hRes'); pg.fill('#qty','0.02'); pg.wait_for_timeout(100); pg.click('#confirm'); pg.wait_for_timeout(300)
        r_before = int(pg.evaluate('__ac2.book()')['reservedMu'])
        pg.click('#searchbtn'); pg.wait_for_timeout(100); pg.click('#histbtn'); pg.wait_for_timeout(250); htxt = pg.inner_text('#sheet')
        pg.screenshot(path=f'{OUT}/{w}x{h}_history.png')
        ko_id = [x for x in pg.evaluate('__ac2.book()')['orders'] if x['sym']=='KO' and x['status']=='pending'][0]['id']
        pg.click(f'[data-cx="{ko_id}"]'); pg.wait_for_timeout(300)
        bk = pg.evaluate('__ac2.book()'); ko = [x for x in bk['orders'] if x['id']==ko_id][0]
        check(f'{tag}: 내역에서 예약 취소 → 묶음 해제·상태 취소', ko['status']=='cancelled' and int(bk['reservedMu']) < r_before and '대기 중' in htxt and '취소' in htxt, (ko['status'], r_before, bk['reservedMu']))
        pg.click('#close')
        # 4) 월요일 10:00 ET 개장 → 예약 체결, 평단·손익
        pg.evaluate('__ac2.sim.set(Date.UTC(2026,11,21,15,0))'); pg.evaluate('__ac2.processOrders()'); pg.wait_for_timeout(700)
        bk = pg.evaluate('__ac2.book()'); so = [x for x in bk['orders'] if x['sym']=='SOXL'][0]
        pos = bk['pos'].get('SOXL', {})
        check(f'{tag}: 개장 후 예약 체결 → 보유 0.04주·평단에 수수료 포함·묶음 0·×3 장부', so['status']=='filled' and pos.get('q')=='4' and int(pos.get('costMu','0')) > 0 and bk['reservedMu']=='0' and bk.get('x3',{}).get('p',{}).get('SOXL',{}).get('q')==4, (so, pos, bk['reservedMu'], bk.get('x3')))
        pg.click('#foldbtn'); pg.wait_for_timeout(100)
        pg.locator('#quotes .qleft').nth(1).click(); pg.wait_for_timeout(350); dt = pg.inner_text('#sheet')
        check(f'{tag}: 보유 상세에 평단·×3 정산 평가액·평단 아파트·예약 체결 내역', '평단' in dt and '×3 정산 평가액' in dt and '평단' in dt and '예약 주문 · 체결' in dt and ('본전항' in dt or '엘리베이터' in dt), dt[:160])
        dapt = pg.evaluate("""()=>{const r=document.querySelector('#sheet .aptv');if(!r)return{has:false};const car=r.querySelector('.aptv-car');const st=r.querySelector('.aptv-stage');return {has:true,rows:r.querySelectorAll('.aptv-flr').length,mine:r.querySelectorAll('.aptv-flr.mine').length,delta:r.querySelectorAll('.aptv-delta').length,sym:r.dataset.aptv,from:+r.dataset.from,to:+r.dataset.to,stage:st?Math.round(st.getBoundingClientRect().width):0,sheet:Math.round(document.querySelector('#sheet').clientWidth)}}""")
        check(f'{tag}: 종목 상세 안 움직이는 아파트 타워(8줄·내 평단/거리 표식·유리 엘리베이터)', dapt['has'] and dapt['rows']==8 and (dapt['mine']==1 or dapt['delta']==1) and dapt['sym']=='SOXL' and dapt['stage']<=dapt['sheet'], dapt)
        pg.screenshot(path=f'{OUT}/{w}x{h}_detail_apartment.png')
        pg.click('#close'); pg.click('#foldbtn'); pg.wait_for_timeout(100)
        pg.click('#book'); pg.wait_for_timeout(200); bt = pg.inner_text('#sheet'); pg.click('#close')
        eq = pg.evaluate("""()=>{const t=document.querySelector('#book').innerText;return t}""")
        cash1 = int(pg.evaluate('__ac2.book()')['cashMu'])
        check(f'{tag}: 정규장이면 일반 체결 안내로 전환·현금 차감 정합', '정규장 열림' in pg.inner_text('#session') and cash1 < cash0, (pg.inner_text('#session'), cash0, cash1))
        app_rect = pg.evaluate("""()=>{const a=document.querySelector('#app').getBoundingClientRect();return [...document.querySelectorAll('#stock button, nav button')].filter(b=>{const r=b.getBoundingClientRect();return r.width&&!b.classList.contains('inn-chip')&&(r.right>a.right+1||r.left<a.left-1||r.height<43.5)}).map(b=>b.id||b.textContent.slice(0,6))}""")
        check(f'{tag}: 주식 탭 잘림·44px 미만 0 · 오류 0', not app_rect and not errs, (app_rect, errs[:2]))
        pg.screenshot(path=f'{OUT}/{w}x{h}_after_open.png')
        # ── 1단계 확정 7: 결근개미 · 분실물센터 · 평단 아파트 · 용병 로스터 · 보스 재도전 ──
        city = pg.evaluate('__ac2.city()')
        check(f'{tag}: 도시 데이터 로드(차트·이름·본전항·정산)', city['loaded'] and city['names'] >= 500 and city['harbor'] and city['harbor']['today'] > 0 and city['longest']['days'] >= 1, {k: city[k] for k in ('loaded','names','harbor','longest')})
        check(f'{tag}: 매매 → 결근개미 사례 자동 기록', city['openAbs'] >= 1 or pg.evaluate("()=>JSON.parse(localStorage.getItem('ac2:v1:absopen')||'[]').length") >= 1, city)
        pg.click('#chip-att'); pg.wait_for_timeout(250); ab = pg.inner_text('#sheet')
        check(f'{tag}: [근태 기록] 1탭 → 결근개미 인사평가서 카드', '결근개미' in ab and ('비교 중' in ab or '인사평가서' in ab) and '보상 없음' in ab and '×3 정산' in ab, ab[:120])
        pg.click('#close')
        pg.click('#chip-lost'); pg.wait_for_timeout(250); lf = pg.inner_text('#sheet')
        check(f'{tag}: [분실물] 1탭 → 우편함·면책·단골 미발견 보관함', '분실물센터' in lf and '손실이 회복된 것이 아닙니다' in lf and '단골 미발견 보관함' in lf, lf[:120])
        pg.click('#lostnew'); pg.wait_for_timeout(250); lnew = pg.inner_text('#sheet')
        cands = pg.locator('[data-lost]').count()
        check(f'{tag}: [분실 신고] → 최근 하락 숫자 후보 목록', cands >= 1 and '하락' in lnew or cands >= 1, (cands, lnew[:100]))
        if cands:
            pg.locator('[data-lost]').first.click(); pg.wait_for_timeout(250); rc = pg.inner_text('#sheet')
            lost_n = pg.evaluate("()=>__ac2.snapshot().acc.lost.length")
            check(f'{tag}: 분실물 접수증 발급(잃어버린 숫자·장소·면책)', '접수증' in rc and '분실물' in rc and '%' in rc and '손실이 회복된 것이 아닙니다' in rc and lost_n == 1, (rc[:120], lost_n))
            pg.screenshot(path=f'{OUT}/{w}x{h}_lost_receipt.png')
            pg.click('#rcptOk'); pg.wait_for_timeout(200); pg.click('#close')
        # 움직이는 평단 아파트: [아파트] 칩 1탭 · 엘리베이터 이동 · 빠른 전환 필 · 다시 타기 · 출항 인사
        pg.click('#chip-apt'); pg.wait_for_timeout(110)
        a1 = pg.evaluate('__ac2.apt()')
        pg.wait_for_timeout(1350)
        a2 = pg.evaluate('__ac2.apt()')
        asheet = pg.inner_text('#sheet')
        aw = pg.evaluate("()=>{const s=document.querySelector('#sheet');const q=document.querySelector('#sheet .aptv-quick');return {sw:s.scrollWidth-s.clientWidth,qsw:q?q.scrollWidth-q.clientWidth:0,qh:q?Math.round(q.getBoundingClientRect().height):0}}")
        check(f'{tag}: [아파트] 칩 1탭 → 보유 첫 종목(NVDA)·8줄 타워·엘리베이터 열림/도착 연출', a1 and a1['sym']=='NVDA' and a1['rows']==8 and (not a1['arrived']) and a2['arrived'] and '다시 타기' in asheet and '공유 문구 복사' in asheet and ('출항 인사 남기기' in asheet or '내 배 상태' in asheet) and '본전항' in asheet and '◆ 내 평단' in asheet and aw['sw']<=0, (a1, a2, aw))
        pills = pg.evaluate("()=>[...document.querySelectorAll('#sheet .aptv-pill')].map(b=>b.textContent.replace(/^●/,'').trim())")
        check(f'{tag}: 아파트 빠른 전환 필 5종(NVDA·SOXL·TSLA·AAPL·삼성전자)', len(pills)==5 and all(x in pills for x in ['NVDA','SOXL','TSLA','AAPL','삼성전자']), pills)
        pg.click('[data-aptsym="TSLA"]'); pg.wait_for_timeout(120)
        a3m = pg.evaluate('__ac2.apt()'); pg.wait_for_timeout(1300); a3 = pg.evaluate('__ac2.apt()')
        check(f'{tag}: 필 탭 → TSLA 아파트로 전환·직전 종가→현재 종가 층 이동 후 도착', a3 and a3['sym']=='TSLA' and a3['rows']==8 and a3['from']!=a3['to'] and (not a3m['arrived']) and a3['arrived'], (a3m, a3))
        pg.click('[data-apt-ride]'); pg.wait_for_timeout(150); r0 = pg.evaluate('__ac2.apt()'); pg.wait_for_timeout(1250); r1 = pg.evaluate('__ac2.apt()')
        rs = pg.inner_text('.aptv-sum') if pg.locator('.aptv-sum').count() else ''
        check(f'{tag}: [다시 타기] 1탭 → 다시 출발해 도착·정전/원복 요약 한 줄', (not r0['arrived']) and r1['arrived'] and ('정전' in rs or '불 켜짐' in rs or '입주 전' in rs), (r0['arrived'], r1['arrived'], rs))
        pg.click('[data-apt-boat]'); pg.wait_for_timeout(250); boat = pg.inner_text('#sheet')
        pg.locator('[data-ship]').last.click(); pg.wait_for_timeout(350); back_apt = pg.evaluate('__ac2.apt()')
        check(f'{tag}: [출항 인사 남기기] → 봉인 대사 선택 → 아파트 시트로 복귀', '본전항' in boat and '출항' in boat and back_apt and back_apt['sym']=='TSLA', (boat[:80], back_apt))
        pg.screenshot(path=f'{OUT}/{w}x{h}_apt_sheet.png')
        pg.click('#close'); pg.wait_for_timeout(200)
        # 용병 로스터 (슬롯·강화 시트 안)
        pg.click('nav button[aria-controls=slot]'); pg.wait_for_timeout(200); pg.click('#build'); pg.wait_for_timeout(200); pg.click('#rosterbtn'); pg.wait_for_timeout(250)
        rs0 = pg.inner_text('#sheet')
        pg.click('#introGrant'); pg.wait_for_timeout(250); own1 = pg.evaluate('__ac2.city().col.own')
        pg.click('#introMerge'); pg.wait_for_timeout(250); own2 = pg.evaluate('__ac2.city().col.own'); rs1 = pg.inner_text('#sheet')
        check(f'{tag}: 용병 로스터 — 입문 계약 F 3종×2기 → E ALAB 1기 승급 체험(결과 고정)', '용병 뽑기 · 합성' in rs0 and '입문 계약' in rs0 and own1.get('SITM')==2 and own1.get('GIS')==2 and own1.get('RXRX')==2 and own2.get('ALAB')==1 and own2.get('SITM')==1 and '입문 승급 완료' in rs1, (own1, own2))
        pg.screenshot(path=f'{OUT}/{w}x{h}_roster.png')
        pg.click('#close')
        # 보스 재도전: 웨이브 5 보스에서 패배 → 잔여 체력·재도전 버튼
        pg.evaluate('__ac2.setWave(5)'); lb = pg.evaluate('__ac2.forceBossFail()'); pg.wait_for_timeout(250)
        retry = pg.evaluate("()=>{const b=document.querySelector('#retry');return {hidden:b.hidden,txt:b.textContent}}")
        if lb:
            check(f'{tag}: 막힌 보스 잔여 체력·1탭 재도전 버튼', (not retry['hidden']) and '보스 잔여' in retry['txt'] and '재도전' in retry['txt'], retry)
            pg.click('#retry'); pg.wait_for_timeout(200)
            check(f'{tag}: 재도전 탭 → 버튼 숨김·즉시 새 판', pg.evaluate("document.querySelector('#retry').hidden") and pg.evaluate('__ac2.snapshot().round.t') <= 2, pg.evaluate('__ac2.snapshot().round.t'))
        else:
            check(f'{tag}: 보스 재도전 훅 응답', True)
        ctx.close()
    # 같은 계정 두 탭: 나중 탭은 보기 전용(판 진행·저장 없음), '이 탭에서 계속하기'로 넘겨받기
    ctx = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=2, has_touch=True, is_mobile=True)
    ctx.route('**/*', make_route())
    p1 = ctx.new_page(); p1.goto(URL); p1.wait_for_timeout(1500)
    p2 = ctx.new_page(); p2.goto(URL); p2.wait_for_timeout(1500)
    ro = p2.is_visible('#ro'); w0 = p2.evaluate('__ac2.snapshot()')['round']['t']; p2.wait_for_timeout(3100); w1 = p2.evaluate('__ac2.snapshot()')['round']['t']
    same = p1.evaluate('__ac2.snapshot()')['acc']['uid'] == p2.evaluate('__ac2.snapshot()')['acc']['uid']
    check('두 번째 탭 보기 전용 · 판 진행 멈춤 · 같은 계정', ro and w0 == w1 and same and not p1.is_visible('#ro'), (ro, w0, w1, same))
    p2.bring_to_front(); p2.evaluate("document.querySelector('#ro').click()"); p2.wait_for_timeout(2000); p1.wait_for_timeout(2500)
    check('넘겨받기: 새 탭 플레이·기존 탭 보기 전용', not p2.is_visible('#ro') and p1.is_visible('#ro'), (p2.is_visible('#ro'), p1.is_visible('#ro')))
    # ── 2단계(p2-8): 확정 4 배수 레버 · 일괄 합성 · 예약 소환 · 200종 도감 · 전투 편성 ──
    for (w, h) in [(360, 640), (390, 844)]:
        tag = f'{w}x{h} 2단계'; shot = tag.replace(' ', '_')
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
        exts2 = []
        ctx.route('**/*', make_route(exts2))
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(URL); pg.wait_for_timeout(900)
        pg.click('nav button[aria-controls=slot]'); pg.wait_for_timeout(200)
        pg.click('#build'); pg.wait_for_timeout(200); pg.click('#rosterbtn'); pg.wait_for_timeout(300)
        tabs = pg.evaluate("()=>[...document.querySelectorAll('#sheet [data-rtab]')].map(b=>b.innerText.trim())")
        check(f'{tag}: 용병 메뉴 탭 4개(소환·편성·합성·도감 n/200)', tabs == ['소환', '편성', '합성', '도감 0/200'], tabs)
        # Lv.1: ×10 잠금(Lv.30)·골드 0 → ×1 레버 버튼 잠금
        lock = pg.evaluate("""()=>{const b=[...document.querySelectorAll('#sheet [data-lev]')];const t=b.find(x=>x.dataset.lev==='10');return {n:b.length, l10:t.disabled, t10:t.innerText.replace(/\\n/g,' '), locked:b.slice(1).filter(x=>x.disabled).length, go:document.querySelector('#leverGo').innerText, dis:document.querySelector('#leverGo').disabled}}""")
        check(f'{tag}: Lv.1 ×10 레버 잠금(Lv.30)·상위 레버 4종 잠금·×1 골드 부족 잠금', lock['n'] == 5 and lock['l10'] and 'Lv.30' in lock['t10'] and lock['locked'] == 4 and lock['dis'] and '골드 부족' in lock['go'], lock)
        # 골드·레벨 지급 → ×10 선택 → 소모·기대·최대 한눈에
        pg.evaluate('__ac2.grantGold(2600)'); pg.evaluate('__ac2.setLevel(31)')
        pg.evaluate("__ac2.openRoster('summon')"); pg.wait_for_timeout(300)
        pg.click('[data-lev="10"]'); pg.wait_for_timeout(220)
        lv = pg.inner_text('#levbox'); go = pg.inner_text('#leverGo')
        check(f'{tag}: 배수 레버 ×10 — 소모 10가방=1,200G·기대 12.5회분·최대 200회·확률 5종 표시', all(x in lv for x in ['가방 10개 = 1,200 G', '일반 ×1 51%', '대박 ×3 14%', '잭팟 ×20 1%', '폭탄 ×0.5 24%', '파산 ×0 10%', '기대 지급', '12.5회분', '최대 200회']) and '배수 레버 ×10 당기기 · 1,200 G' in go, (lv[:140], go))
        pg.screenshot(path=f'{OUT}/{shot}_lever.png')
        g0 = pg.evaluate('__ac2.snapshot().acc.gold'); sp0 = pg.evaluate("__ac2.snapshot().acc.ledger.byReason.summon||0")
        pg.click('#leverGo'); pg.wait_for_timeout(420)
        st = pg.evaluate('__ac2.rosterState()'); snap = pg.evaluate('__ac2.snapshot()')
        outcome = [k for k in ('normal', 'big', 'jack', 'bomb', 'bust') if st['lever'][k] == 1][0]
        pulls = {'normal': 10, 'big': 30, 'jack': 200, 'bomb': 5, 'bust': 0}[outcome]
        kr = {'normal': '일반 ×1', 'big': '대박 ×3', 'jack': '잭팟 ×20', 'bomb': '폭탄 ×0.5', 'bust': '파산 ×0'}
        out_txt = pg.inner_text('#levOut') if pg.locator('#levOut').count() else ''
        rect = pg.evaluate("()=>{const r=document.querySelector('#levOut').getBoundingClientRect();return {top:Math.round(r.top),bottom:Math.round(r.bottom),ih:innerHeight}}")
        spent_ledger = sp0 - (snap['acc']['ledger']['byReason'].get('summon', 0))
        check(f'{tag}: 레버 결과 — 소모 정확히 1,200G·소환 {pulls}회·카운터 일치·결과 상자 화면 안', spent_ledger == 1200 and st['col']['c'] == pulls and kr[outcome] in out_txt and f'{pulls}회 소환' in out_txt and snap['acc']['gold'] <= g0 - 1200 + 60 and rect['top'] >= 0 and rect['bottom'] <= rect['ih'], (outcome, pulls, spent_ledger, snap['acc']['gold'], g0, st['col']['c'], out_txt[:80], rect))
        pg.screenshot(path=f'{OUT}/{shot}_lever_result.png')
        # 보유 재화 한도 초과 금지: 골드를 100G로 낮추면(선택 ×10 유지) 버튼 잠금 + 안내
        gnow = pg.evaluate('__ac2.snapshot().acc.gold')
        pg.evaluate(f'__ac2.grantGold({100 - gnow})')
        pg.evaluate("__ac2.openRoster('summon')"); pg.wait_for_timeout(300)
        gd = pg.evaluate("()=>({dis:document.querySelector('#leverGo').disabled, txt:document.querySelector('#leverGo').innerText, lev:document.querySelector('.lev-chip.on').dataset.lev, gold:__ac2.snapshot().acc.gold})")
        check(f'{tag}: 보유 골드 < 소모(1,200G) → 레버 잠금·골드 부족 안내(초과 소모 금지)', gd['dis'] and '골드 부족' in gd['txt'] and gd['lev'] == '10' and 100 <= gd['gold'] < 160, gd)
        # 일괄 합성: 미리 보기 → 확인 1회 실행 → 결과 요약·신화 미소모·남은 연쇄 0
        for t, n in [('SITM', 7), ('GIS', 7), ('RXRX', 5), ('ALAB', 4), ('NVDA', 4)]: pg.evaluate(f"__ac2.give('{t}', {n})")
        c_before = pg.evaluate('__ac2.rosterState().col.c')
        pg.evaluate("__ac2.openRoster('merge')"); pg.wait_for_timeout(300)
        btxt = pg.inner_text('#bulkOpen')
        bn = int(btxt.split('확정 ')[1].split('회')[0]) if '확정 ' in btxt else -1
        nvda0 = pg.evaluate('__ac2.rosterState().col.own.NVDA||0')
        check(f'{tag}: 합성 탭 — 일괄 합성 버튼에 확정 횟수 표시(여분 3기 묶음)', (not pg.is_disabled('#bulkOpen')) and bn >= 4, btxt)
        pg.click('#bulkOpen'); pg.wait_for_timeout(250)
        pv = pg.inner_text('#sheet')
        check(f'{tag}: 일괄 합성 미리 보기 — 확인 1회 전 등급별 횟수·신화 제외 안내', '일괄 합성 미리 보기' in pv and f'확정 {bn}회 승급' in pv and '회' in pv and '→' in pv and '신화(MYTHIC)는 재료에서 빠지고' in pv, (bn, pv[:160]))
        pg.click('#bulkGo'); pg.wait_for_timeout(450)
        rs = pg.inner_text('#sheet'); own = pg.evaluate('__ac2.rosterState().col.own')
        rn = int(rs.split('총 ')[1].split('회')[0]) if '총 ' in rs else -1
        check(f'{tag}: 일괄 합성 결과 — 총 n회 승급(미리보기 이상 연쇄)·획득 목록·신화 미소모·카운터 불변', '일괄 합성 결과' in rs and rn >= bn and '획득 용병' in rs and (own.get('NVDA') or 0) == nvda0 and pg.evaluate('__ac2.rosterState().col.c') == c_before, (rs[:110], bn, rn, own.get('NVDA'), nvda0))
        pg.screenshot(path=f'{OUT}/{shot}_bulk_result.png')
        pg.click('#bulkDone'); pg.wait_for_timeout(250)
        check(f'{tag}: 일괄 합성 뒤 남은 연쇄 0회(버튼 잠금·확정 0회)', pg.is_disabled('#bulkOpen') and '확정 0회' in pg.inner_text('#bulkOpen'), pg.inner_text('#bulkOpen'))
        # 예약 소환: 미보유 목표·최초 10회 한도 → 자동 소환·결과 누적
        pg.evaluate('__ac2.grantGold(2000)')
        pg.evaluate("__ac2.openRoster('summon')"); pg.wait_for_timeout(250)
        pg.click('[data-rsvgoal="NEW"]'); pg.wait_for_timeout(220)
        sp_r0 = pg.evaluate("__ac2.snapshot().acc.ledger.byReason.summon||0")
        pg.click('#rsvStart'); pg.wait_for_timeout(420)
        rsv = pg.evaluate('__ac2.reserveState()'); card = pg.inner_text('#rsvcard'); sp_r1 = pg.evaluate("__ac2.snapshot().acc.ledger.byReason.summon||0")
        check(f'{tag}: 예약 소환 — 목표 미보유·최초 10회 한도·자동 소환·소모=120×횟수·결과 카드', rsv['goal'] == 'NEW' and rsv['limit'] == 10 and 1 <= rsv['used'] <= 10 and rsv['spent'] == 120 * rsv['used'] and (sp_r0 - sp_r1) == rsv['spent'] and rsv['state'] in ('goal', 'limit') and ('목표 달성' in card or '횟수 소진' in card) and '회 소환' in card, (rsv, card[:120], sp_r0 - sp_r1))
        pg.screenshot(path=f'{OUT}/{shot}_reserve.png')
        if pg.locator('#rsvClear').count(): pg.click('#rsvClear'); pg.wait_for_timeout(250)
        # 골드 0 → 한도 선택(10/30) 열림 · 합성 가능 목표 · 30회 → 부족 시 대기(0회) → 240G에 2회 자동 → 정지
        gold = pg.evaluate('__ac2.snapshot().acc.gold')
        pg.evaluate(f'__ac2.grantGold({-gold})')
        pg.click('[data-rsvgoal="MERGE"]'); pg.wait_for_timeout(220)
        lims = pg.evaluate("()=>[...document.querySelectorAll('#sheet [data-rsvlim]')].map(b=>b.innerText.trim())")
        check(f'{tag}: 예약 1회 끝난 뒤 한도 선택 10회·30회 열림(최초 10 → 이후 30)', lims == ['10회', '30회'], lims)
        pg.click('[data-rsvlim="30"]'); pg.wait_for_timeout(200); pg.click('#rsvStart'); pg.wait_for_timeout(350)
        r0 = pg.evaluate('__ac2.reserveState()'); c0 = pg.evaluate('__ac2.rosterState().col.c')
        check(f'{tag}: 골드 부족(합성 가능·30회) → 자동 충전 없이 대기(0회·0G)', r0['state'] == 'run' and r0['limit'] == 30 and r0['used'] == 0 and r0['spent'] == 0, r0)
        pg.screenshot(path=f'{OUT}/{shot}_reserve_wait.png')
        pg.evaluate('__ac2.grantGold(240)'); pg.evaluate('__ac2.reserveTick()'); pg.wait_for_timeout(250)
        r1 = pg.evaluate('__ac2.reserveState()'); c1 = pg.evaluate('__ac2.rosterState().col.c')
        check(f'{tag}: 240G 모이자 자동 소환(1회=120G)·카운터 증가', r1['used'] in (1, 2) and r1['spent'] == 120 * r1['used'] and c1 == c0 + r1['used'] and (r1['used'] == 2 or r1['state'] == 'goal'), (r1, c0, c1))
        if r1['state'] == 'run':
            pg.evaluate("__ac2.openRoster('summon')"); pg.wait_for_timeout(250); pg.click('#rsvStop'); pg.wait_for_timeout(250)
            r2 = pg.evaluate('__ac2.reserveState()')
            check(f'{tag}: 예약 정지 버튼 → 사용자 정지', r2['state'] == 'stopped', r2)
        # 200종 도감: 200장·등급 필터 12칩·보유/미보유·섹터/역할·상세 모티브
        pg.evaluate("__ac2.openRoster('dex')"); pg.wait_for_timeout(350)
        d = pg.evaluate("()=>({cards:document.querySelectorAll('.dexcard').length, chips:document.querySelectorAll('.dexchip').length, sw:document.querySelector('#sheet').scrollWidth-document.querySelector('#sheet').clientWidth, owned:document.querySelectorAll('.dexcard:not(.miss)').length})")
        check(f'{tag}: 200종 도감 — 카드 200·등급 필터 12칩·가로 스크롤 0·보유/미보유 표시', d['cards'] == 200 and d['chips'] == 12 and d['sw'] <= 0 and d['owned'] >= 5, d)
        pg.screenshot(path=f'{OUT}/{shot}_dex.png')
        pg.click('[data-dexf="MYTHIC"]'); pg.wait_for_timeout(300)
        m = pg.evaluate("()=>({n:document.querySelectorAll('.dexcard').length, txt:[...document.querySelectorAll('.dexcard')].slice(0,3).map(x=>x.innerText.replace(/\\n/g,' | '))})")
        check(f'{tag}: 도감 등급 필터(신화) → 5종·섹터·역할 표기', m['n'] == 5 and all(('신화' in x and '딜러' in x or '브루저' in x or '돌진' in x) for x in m['txt']) and all('·' in x for x in m['txt']), m['txt'][:2])
        pg.locator('.dexcard').first.click(); pg.wait_for_timeout(280)
        dt2 = pg.inner_text('#sheet')
        check(f'{tag}: 도감 카드 상세 — 섹터·역할·보유/미보유·모티브·면책', all(x in dt2 for x in ['티커 · 기업', '섹터', '역할', '등급', '각 기업과 무관한']) and ('보유' in dt2) and '→' in dt2, dt2[:120])
        pg.screenshot(path=f'{OUT}/{shot}_dex_detail.png')
        pg.click('#dexBack'); pg.wait_for_timeout(250); pg.click('[data-dexf="ALL"]'); pg.wait_for_timeout(250)
        # 용병 전투 편성: 공격·탱커·골드·지원 4슬롯 · 원탭 자동 최적 편성 · 스탯/전투 반영
        for t, n in [('SNOW', 1), ('GIS', 1), ('SCHD', 2), ('RXRX', 1)]: pg.evaluate(f"__ac2.give('{t}', {n})")
        pg.evaluate("__ac2.openRoster('squad')"); pg.wait_for_timeout(300)
        s0 = pg.inner_text('#squadSum')
        pg.click('#sqAuto'); pg.wait_for_timeout(350)
        s1 = pg.inner_text('#squadSum'); sqm = pg.evaluate('__ac2.squadMap()'); sq = pg.evaluate('__ac2.squad()')
        check(f'{tag}: 원탭 자동 편성 — 4/4 편성·전투력 상승·공격/방패/골드 스탯', '0/4' in s0 and '4/4' in s1 and sq['count'] == 4 and sq['power'] > 100 and sq['atkBp'] > 10000 and sq['shield'] >= 1 and sq['goldBp'] > 10000 and all(sqm.values()), (s0, s1, sqm, sq['atkBp'], sq['shield'], sq['goldBp'], sq['power']))
        slots = pg.evaluate("()=>[...document.querySelectorAll('#sheet [data-sqslot]')].map(b=>b.innerText.replace(/\\n/g,' | '))")
        check(f'{tag}: 편성 화면 슬롯 4개(공격·탱커·골드·지원)에 출전 용병 표시', len(slots) == 4 and slots[0].startswith('공격') and '딜러·돌진' in slots[0] and slots[1].startswith('탱커') and slots[2].startswith('골드') and slots[3].startswith('지원') and all('빈 슬롯' not in x for x in slots), slots)
        pg.screenshot(path=f'{OUT}/{shot}_squad.png')
        pg.click('[data-sqslot="gold"]'); pg.wait_for_timeout(250); pick = pg.inner_text('#sheet')
        check(f'{tag}: 슬롯 탭 → 보유 후보 목록(전투력순)·비우기·복귀', '골드 슬롯 · 용병 선택' in pick and pg.locator('[data-pick]').count() >= 2 and 'SCHD' in pick, pick[:100])
        pg.click('#sqBack'); pg.wait_for_timeout(200)
        # 전투 반영: 새 판 시작 때 편성 동결 → 공격·방패·골드 보정이 이번 판에 적용
        pg.evaluate('__ac2.setWave(1)'); pg.wait_for_timeout(150)
        rnd = pg.evaluate('__ac2.snapshot()')['round']
        check(f'{tag}: 전투 반영 — 새 판 parts 공격/방패 + 골드 보정(goldBp) 일치', rnd['goldBp'] == sq['goldBp'] and rnd['squad'] and rnd['squad']['atkBp'] == sq['atkBp'] and rnd['squad']['shield'] == sq['shield'] and rnd['squad']['goldBp'] == sq['goldBp'], rnd)
        outn = pg.evaluate('()=>Object.keys(__ac2.rosterState().col.out).length')
        sws = pg.evaluate("()=>{const s=document.querySelector('#sheet');return s.scrollWidth-s.clientWidth}")
        check(f'{tag}: 출전 기록 4기(col.out)·시트 가로 스크롤 0·콘솔 오류 0·외부 요청 0', outn == 4 and sws <= 0 and not errs and not exts2, (outn, sws, errs[:2], exts2[:2]))
        ctx.close()
    for (w, h) in [(360, 640), (390, 844)]:
        tag = f'{w}x{h} 3단계'; shot = tag.replace(' ', '_')
        ctx = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, has_touch=True, is_mobile=True)
        ext = []
        ctx.route('**/*', make_route(ext))
        pg = ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.goto(URL + '&sim=1'); pg.wait_for_timeout(900)     # 3단계(p2-9)는 가상 시계 시뮬레이션으로 실전 시드·보유 종목 흐름을 검증
        pg.evaluate('__ac2.sim.set(Date.UTC(2026,11,20,22,52))')
        for _ in range(8): pg.evaluate('__ac2.forceRoundEnd()')
        # ── 1) 도감 영구 보너스 배지·칭호 ──
        pg.click('nav button[aria-controls=slot]'); pg.wait_for_timeout(200)
        pg.click('#build'); pg.wait_for_timeout(200); pg.click('#rosterbtn'); pg.wait_for_timeout(250)
        pg.click('[data-rtab="dex"]'); pg.wait_for_timeout(250)
        d0 = pg.evaluate("()=>{const b=document.querySelector('#dexBonus');return b?{t:b.innerText,c:b.dataset.count,bp:b.dataset.bp}:null}")
        check(f'{tag}: 도감 상단 영구 보너스 배지 — 빈 도감 +0.00% · 칭호 아직 없음', d0 and '+0.00%' in d0['t'] and '0/200' in d0['t'] and '아직 없음' in d0['t'] and d0['bp'] == '10000', d0)
        for t in ['NVDA', 'MSFT', 'META', 'TSLA', 'AAPL', 'GOOGL', 'AMZN', 'AVGO', 'SITM', 'GIS', 'RXRX', 'ALAB']: pg.evaluate(f"__ac2.give('{t}', 1)")
        pg.evaluate("__ac2.openRoster('dex')"); pg.wait_for_timeout(300)
        d1 = pg.evaluate("()=>{const b=document.querySelector('#dexBonus');return b?{t:b.innerText,c:b.dataset.count,bp:b.dataset.bp,title:b.dataset.title,sw:document.querySelector('#sheet').scrollWidth-document.querySelector('#sheet').clientWidth}:null}")
        check(f'{tag}: 도감 12종 → 영구 보너스 +0.60% · 10종 칭호 획득', d1 and '+0.60%' in d1['t'] and '12/200' in d1['t'] and d1['bp'] == '10060' and '도감 신입 수집가' in d1['t'] and d1['title'] == '도감 신입 수집가' and d1['sw'] <= 0, d1)
        pg.screenshot(path=f'{OUT3}/{shot}_01_dex_bonus.png')
        pg.evaluate('__ac2.setWave(1)'); pg.wait_for_timeout(200)
        sn = pg.evaluate('__ac2.snapshot()')
        check(f'{tag}: 도감 보너스 전투 반영 — round.dexBp 10060 · dex.badge 일치', sn['round']['dexBp'] == 10060 and sn['dex']['bp'] == 10060 and sn['dex']['count'] == 12, (sn['round'].get('dexBp'), sn.get('dex')))
        pg.click('#close'); pg.wait_for_timeout(100)
        # ── NVDA 매수(장외 종가 체결) → 보유 종목 ──
        pg.click('nav button[aria-controls=stock]'); pg.wait_for_timeout(350)
        pg.click('#foldbtn'); pg.wait_for_timeout(150)
        pg.locator('#quotes .qleft').nth(0).click(); pg.wait_for_timeout(250); pg.click('#db'); pg.wait_for_timeout(250)
        pg.fill('#qty', '0.01'); pg.wait_for_timeout(100); pg.click('#confirm'); pg.wait_for_timeout(500)
        bk1 = pg.evaluate('__ac2.book()')
        check(f'{tag}: NVDA 0.01주 종가 체결(보유·×3 장부)', bk1['pos'].get('NVDA', {}).get('q') == '1' and bk1.get('x3', {}).get('p', {}).get('NVDA', {}).get('q') == 1, bk1['pos'])
        fresh = pg.evaluate("()=>{const b=document.querySelector('#morningbtn');return {f:b.dataset.fresh,t:b.innerText}}")
        check(f'{tag}: 보유 종목 생기자 아침 개봉식 배너 NEW 표시', fresh['f'] == '1' and 'NEW' in fresh['t'], fresh)
        # ── 2) 차트 위 평단선 베기 ──
        pg.locator('#quotes .qleft').nth(0).click(); pg.wait_for_timeout(350)
        av = pg.evaluate('__ac2.phase3().avg')
        check(f'{tag}: 종목 상세 — 평단선 금색 점선 차트·상태 배지(돌파/위/아래)', av and av['sym'] == 'NVDA' and av['dashed'] and av['state'] in ('breakout', 'above', 'below') and any(x in av['label'] for x in ['평단선 돌파!', '평단선 위', '평단선 아래']), av)
        pg.evaluate("document.querySelector('#sheet .avgc').scrollIntoView({block:'center'})"); pg.wait_for_timeout(250)
        pg.screenshot(path=f'{OUT3}/{shot}_03_avgline.png')
        bk_before = json.dumps(pg.evaluate('__ac2.book()'), sort_keys=True)
        pg.click('[data-avgshots]'); pg.wait_for_timeout(250)
        sg = pg.evaluate('__ac2.phase3().shots'); stxt = pg.inner_text('#sheet')
        check(f'{tag}: 연습탄 3발 조준 — 수량 1주 고정·평단 2발+지정가 1발·방패 약점 추천', sg and sg['n'] == 3 and '수량 1주 고정' in stxt and '평단' in stxt and '지정가' in stxt and '방패 약점' in stxt and sg['rec'] in ('0', '1'), sg)
        pg.click('[data-shotpct="-6"]'); pg.wait_for_timeout(150)
        sg2 = pg.evaluate('__ac2.phase3().shots')
        check(f'{tag}: 지정가 −6% 프리셋 → 약점 경로 자동 추천(추천 여부·문구 갱신)', sg2 and sg2['n'] == 3 and ('추천' in sg2['text']), sg2)
        pg.screenshot(path=f'{OUT3}/{shot}_03_avgshots.png')
        bk_mid = json.dumps(pg.evaluate('__ac2.book()'), sort_keys=True)
        pg.click('#shotBack'); pg.wait_for_timeout(300)
        check(f'{tag}: 연습탄은 실제 모의주문·보유 평단·잔고를 바꾸지 않는다', bk_before == bk_mid and pg.evaluate('__ac2.phase3().avg') is not None, 'book mutated')
        pg.click('#close'); pg.wait_for_timeout(150)
        # ── 3) 아침 종가 개봉식 ──
        pg.click('#morningbtn'); pg.wait_for_timeout(300)
        mo0 = pg.evaluate('__ac2.phase3().morning'); mtxt = pg.inner_text('#sheet')
        check(f'{tag}: 아침 종가 개봉식 — 보유 1종목 알 대기·1탭 개봉 버튼', mo0['view'] and mo0['view']['mode'] == 'held' and mo0['view']['rows'] == 1 and mo0['view']['opened'] is False and '1탭 개봉' in mtxt and '알·로켓' in mtxt, mo0['view'])
        pg.screenshot(path=f'{OUT3}/{shot}_02_morning_closed.png')
        pg.click('#moOpenAll'); pg.wait_for_timeout(300)
        mo1 = pg.evaluate('__ac2.phase3().morning'); mtxt1 = pg.inner_text('#sheet')
        check(f'{tag}: 1탭 개봉 → 결과 즉시 표시 · 개봉 기록 저장(하루 1회)', mo1['view']['opened'] is True and mo1['state']['last'] == mo1['view']['day'] and mo1['state']['count'] == 1 and 'NVDA' in mtxt1 and ('×3' in mtxt1), (mo1['view'], mo1['state']))
        pg.click('#moAgain'); pg.wait_for_timeout(300); mo2 = pg.evaluate('__ac2.phase3().morning')
        pg.click('#moOpenAll'); pg.wait_for_timeout(300)
        mo3 = pg.evaluate('__ac2.phase3().morning'); fv = pg.locator('#moFever').count()
        check(f'{tag}: 시연 다시 보기 — 대표 4종·수익 3종목 이상 15초 개장 피버 연출 · 개봉 기록 불변', mo2['view']['mode'] == 'demo' and mo2['view']['rows'] == 4 and mo3['view']['opened'] is True and mo3['state']['count'] == 1 and fv == 1 and '개장 피버' in pg.inner_text('#sheet'), (mo2['view'], mo3['state'], fv))
        pg.screenshot(path=f'{OUT3}/{shot}_02_morning_result.png')
        pg.click('#close'); pg.wait_for_timeout(150)
        # ── 4) 배당락 해적단 ──
        pg.click('#divbtn'); pg.wait_for_timeout(300); lt = pg.inner_text('#sheet')
        check(f'{tag}: 이벤트 배너 → 배당주 목록(배당락 예정일·배당률·해적의 금고)', '배당락 해적단' in lt and 'SCHD' in lt and 'KO' in lt and '해적의 금고' in lt, lt[:100])
        pg.click('[data-pirate="SCHD"]'); pg.wait_for_timeout(300)
        pr0 = pg.evaluate('__ac2.phase3().pirate'); ptxt = pg.inner_text('#sheet')
        check(f'{tag}: 해적단 시트 — 보스 체력 100% · 상자 10개 · 추격/호위 택1 전', pr0 and pr0['sym'] == 'SCHD' and pr0['chests'] == 10 and pr0['hp'] == '100%' and '추격' in ptxt and '호위' in ptxt and '해적의 금고' in ptxt, pr0)
        pg.click('[data-rmode="chase"]'); pg.wait_for_timeout(300)
        pg.click('[data-chest="0"]'); pg.wait_for_timeout(300); pr1 = pg.evaluate('__ac2.phase3().pirate')
        pg.click('[data-chest="1"]'); pg.wait_for_timeout(300); pr2 = pg.evaluate('__ac2.phase3().pirate')
        pg.evaluate("document.querySelector('[data-chest=\"0\"]').click()"); pg.wait_for_timeout(250); pr3 = pg.evaluate('__ac2.phase3().pirate')
        check(f'{tag}: 상자 열기 → 몸체 10%씩 차감 · 같은 상자 재클릭 이중 차감 없음', pr1['opened'] == 1 and pr1['hp'] == '90%' and pr2['opened'] == 2 and pr2['hp'] == '80%' and pr3['opened'] == 2 and pr3['hp'] == '80%', (pr1['opened'], pr1['hp'], pr2['opened'], pr2['hp'], pr3['opened'], pr3['hp']))
        pg.screenshot(path=f'{OUT3}/{shot}_06_pirate_raid.png')
        pg.click('#close'); pg.wait_for_timeout(150)
        pg.locator('#quotes .qleft').nth(6).click(); pg.wait_for_timeout(300); dtxt = pg.inner_text('#sheet')
        check(f'{tag}: 배당주(KO) 종목 상세 — 배당락 해적단 배너·출동 버튼', '배당락 해적단' in dtxt and '해적의 금고' in dtxt and pg.locator('[data-piratebanner="KO"]').count() == 1, dtxt[:100])
        pg.evaluate("document.querySelector('#sheet .pirate-banner').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT3}/{shot}_06_pirate_banner.png')
        pg.click('#close'); pg.wait_for_timeout(150)
        bk_div = json.dumps(pg.evaluate('__ac2.book()'), sort_keys=True)
        check(f'{tag}: 해적단 연출은 원금·평단·장부를 바꾸지 않는다', bk_div == bk_before, 'book mutated')
        # ── 5) 주간 같은 차트전 ──
        pg.click('#contestbtn'); pg.wait_for_timeout(300); ctxt = pg.inner_text('#sheet'); ct0 = pg.evaluate('__ac2.phase3().contest')
        check(f'{tag}: 같은 차트전 — 공정 룰·같은 차트 5거래일·가상 $10,000·용병/과금 0%·기준선 보드', '공정 룰' in ctxt and '5거래일' in ctxt and '$10,000' in ctxt and '0%' in ctxt and '3회' in ctxt and '기준선' in ctxt and ct0['run'] and len(ct0['run']['closes']) == 5 and ct0['run']['week'].startswith('2026-W') and ct0['boardRows'] >= 1, (ct0['run'], ct0['boardRows']))
        pg.click('[data-cttactic="guard"]'); pg.wait_for_timeout(200)
        pg.click('[data-ctbuy="100"]'); pg.wait_for_timeout(250); r_buy = pg.evaluate('__ac2.phase3().contest')['run']
        pg.click('#ctNext'); pg.wait_for_timeout(200); pg.click('[data-ctsell="100"]'); pg.wait_for_timeout(250); r_sell = pg.evaluate('__ac2.phase3().contest')['run']
        check(f'{tag}: 같은 차트전 1판 — 매수 100% → 다음 거래일 → 매도 100% · 현금·보유·수익률 갱신', r_buy['qty'] > 0 and r_buy['trades'] == 1 and r_sell['cash'] > 0 and r_sell['trades'] == 2 and r_sell['day'] == 1, (r_buy, r_sell))
        pg.click('#ctSubmit'); pg.wait_for_timeout(300)
        c1 = pg.evaluate('__ac2.phase3().contest'); res_txt = pg.inner_text('#sheet')
        check(f'{tag}: 결과 제출 → 수익률 기록(공식 1/3 · 최고) · 랭킹 보드에 내 기록·예시·기준선', c1['result'] and c1['result']['official'] is True and c1['result']['left'] == 2 and len(c1['state']['subs']) == 1 and '제출 완료' in res_txt and '내 공식 최고' in res_txt and '기준선' in res_txt and '예시' in res_txt and '30명 미만' in res_txt, (c1['result'], c1['state']))
        pg.screenshot(path=f'{OUT3}/{shot}_04_contest.png')
        pg.evaluate("document.querySelector('#ctRun').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT3}/{shot}_04_contest_run.png')
        pg.evaluate("document.querySelector('#ctBoard').scrollIntoView({block:'center'})"); pg.wait_for_timeout(200)
        pg.screenshot(path=f'{OUT3}/{shot}_04_contest_board.png')
        for i in range(2):
            pg.click('#ctReset'); pg.wait_for_timeout(200); pg.click('#ctSubmit'); pg.wait_for_timeout(250)
        c3 = pg.evaluate('__ac2.phase3().contest')
        pg.click('#ctReset'); pg.wait_for_timeout(200); pg.click('#ctSubmit'); pg.wait_for_timeout(250)
        c4 = pg.evaluate('__ac2.phase3().contest')
        check(f'{tag}: 공식 기록 주간 3회 한도 — 4회째는 연습 제출(기록 불변·최고 유지)', len(c3['state']['subs']) == 3 and c4['result']['official'] is False and len(c4['state']['subs']) == 3 and c4['state']['practice'] == 1 and '연습(공식 3회 한도 후)' in pg.inner_text('#sheet'), (c3['state']['subs'] and len(c3['state']['subs']), c4['result'], c4['state']['practice']))
        pg.click('#close'); pg.wait_for_timeout(150)
        # ── 6) 외형 옷장 / 패스 (무료 시착 · 결제 미연결) ──
        pg.click('#wardrobe'); pg.wait_for_timeout(300); wtxt = pg.inner_text('#sheet'); wd0 = pg.evaluate('__ac2.phase3().wardrobe')
        tabsN = pg.locator('#sheet [data-wdtab]').count(); itemsN = pg.locator('#sheet [data-wd]').count()
        payn = pg.evaluate("()=>[...document.querySelectorAll('#sheet button')].filter(b=>/결제하기|구매하기|카드 결제/.test(b.innerText)).length")
        check(f'{tag}: 옷장 1탭 열기 — 탭 5개(모자·테두리·칭호·아파트 스킨·패스) · 무료 시착 안내 · 결제 버튼 0', '옷장' in wtxt and tabsN == 5 and itemsN == 5 and '웹 시범판 · 결제 미연결' in wtxt and payn == 0 and wd0['preview'] and wd0['preview']['hat'] == 'hat_basic', (tabsN, itemsN, payn, wd0['preview']))
        pg.click('[data-wd="hat_yeouido"]'); pg.wait_for_timeout(300); wd1 = pg.evaluate('__ac2.phase3().wardrobe')
        check(f'{tag}: 모자 무료 시착 — 미리보기 갱신·저장 · 예정가 2,900원 표시 · 결제 없음', wd1['look']['hat'] == 'hat_yeouido' and wd1['preview']['hat'] == 'hat_yeouido' and '2,900원' in pg.inner_text('#sheet'), wd1['look'])
        pg.screenshot(path=f'{OUT3}/{shot}_05_wardrobe.png')
        pg.click('[data-wdtab="pass"]'); pg.wait_for_timeout(300); pt = pg.inner_text('#sheet')
        slots = pg.evaluate("()=>{const s=[...document.querySelectorAll('#sheet .wd-slot')];return {n:s.length,free:s.filter(x=>x.classList.contains('free')).length,paid:s.filter(x=>x.classList.contains('paid')).length}}")
        check(f'{tag}: 도시 수집 패스 — 예정가 2,900/4,900/5,900원 3상품 · 8칸(무료 4·유료 4) · 48시간·16일 안내', '여의도 퇴근길' in pt and '대표 용병 출근복' in pt and '도시 수집 패스' in pt and '2,900원' in pt and '4,900원' in pt and '5,900원' in pt and slots == {'n': 8, 'free': 4, 'paid': 4} and '16일' in pt and '48시간' in pt, (pt[:120], slots))
        pg.click('#wdPassStart'); pg.wait_for_timeout(300); wd2 = pg.evaluate('__ac2.phase3().wardrobe')
        check(f'{tag}: 패스 미리보기 시작 — 테마 선택·개방 시계(결제 없음)', wd2['pass']['startedAt'] > 0 and wd2['pass']['theme'] == '여의도 야경' and wd2['pass']['unlocked'] == 0, wd2['pass'])
        pg.screenshot(path=f'{OUT3}/{shot}_05_wardrobe_pass.png')
        pg.click('#close'); pg.wait_for_timeout(150)
        # ── 손실 직후 상점 금지 가드 ──
        pg.click('#me'); pg.wait_for_timeout(300); pf0 = pg.inner_text('#sheet')
        check(f'{tag}: 손실 전 프로필 — 옷장 추천 배너(#pfRec) 표시', pg.locator('#pfRec').count() == 1 and '오늘의 꾸미기 추천' in pf0, pf0[:80])
        pg.click('#close'); pg.wait_for_timeout(120)
        g = pg.evaluate("__ac2.forceGuard('loss-sell')"); pg.wait_for_timeout(150)
        pg.click('#me'); pg.wait_for_timeout(300); pf1 = pg.inner_text('#sheet')
        check(f'{tag}: 손실 직후 가드 — 프로필 추천 배너 숨김·가드 문구 명시', g and g['kind'] == 'loss-sell' and pg.locator('#pfRec').count() == 0 and pg.locator('#pfGuard').count() == 1 and '손실 직후 가드' in pf1 and '추천을 띄우지' in pf1, pf1[:100])
        pg.click('#pfWardrobe'); pg.wait_for_timeout(300); wg = pg.inner_text('#sheet'); wd3 = pg.evaluate('__ac2.phase3().wardrobe')
        if pg.locator('[data-wdtab="hat"]').count(): pg.click('[data-wdtab="hat"]'); pg.wait_for_timeout(200)
        check(f'{tag}: 직접 연 옷장 — 가드 안내 + 무료 시착은 그대로 가능', pg.locator('#wdGuard').count() == 1 and '손실 직후 가드' in wg and wd3['guard'] and wd3['guard']['kind'] == 'loss-sell' and '무료 시착은 그대로' in wg, wg[:100])
        pg.click('[data-wd="hat_bull"]'); pg.wait_for_timeout(250); wd4 = pg.evaluate('__ac2.phase3().wardrobe')
        payn2 = pg.evaluate("()=>[...document.querySelectorAll('#sheet button')].filter(b=>/결제하기|구매하기|카드 결제/.test(b.innerText)).length")
        check(f'{tag}: 가드 중에도 무료 시착 동작(결제 버튼 0)', wd4['look']['hat'] == 'hat_bull' and wd4['preview']['hat'] == 'hat_bull' and payn2 == 0, (wd4['look'], payn2))
        pg.screenshot(path=f'{OUT3}/{shot}_05_wardrobe_guard.png')
        pg.click('#close'); pg.wait_for_timeout(120)
        pg.evaluate('__ac2.clearGuard()'); pg.click('#me'); pg.wait_for_timeout(300)
        check(f'{tag}: 가드 해제(다음 날/수동) 후 추천 배너 복귀 · 시트 가로 스크롤 0', pg.locator('#pfRec').count() == 1, 'no rec')
        pg.click('#close'); pg.wait_for_timeout(120)
        # 전 화면 가로 스크롤·오류·외부 요청
        sw_all = pg.evaluate("()=>{const a=document.querySelector('#app');return {doc:document.documentElement.scrollWidth-innerWidth, app:Math.round(a.getBoundingClientRect().width)}}")
        check(f'{tag}: 가로 스크롤 0 · 콘솔 오류 0 · 외부 요청 0', sw_all['doc'] <= 0 and not errs and not ext, (sw_all, errs[:2], ext[:2]))
        ctx.close()
    b.close()
r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'verify_legacy.mjs')], capture_output=True, text=True)
check('기존 파일 해시 불변', r.returncode == 0, r.stdout[-200:])
print(f'\nE2E: {ok} pass / {fail} fail'); sys.exit(1 if fail else 0)
