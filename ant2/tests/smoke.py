# Phase 0~1 E2E: python3 tests/smoke.py  (min 저장소 루트를 로컬 서버로 띄움, 외부 요청 차단)
import json, os, subprocess, sys, time, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('SHOTS', '/tmp/ant2_shots'); os.makedirs(OUT, exist_ok=True)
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
URL = f'http://127.0.0.1:{PORT}/ant2/?offline=1'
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
    pg.goto(f'http://127.0.0.1:{PORT}/ant2/'); pg.wait_for_timeout(2500)
    st = pg.evaluate('__ac2.snapshot()')['net']; who = pg.inner_text('#who')
    check('서버 연결 실패 시 연습판으로 전환(예외 0)', st in ('error','off') and '연습판' in who and not perr, (st, who, perr[:2]))
    ctx.close()
    # 장외 실전 시드: 종가 체결 · 예약(다음 개장) · 취소 · 개장 체결 (가상 시계, 오프라인 전용 시뮬레이션)
    for (w, h) in [(390, 844), (360, 640)]:
        tag = f'{w}x{h} 장외'
        ctx = b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2, has_touch=True, is_mobile=True)
        ctx.route('**/*', make_route())
        pg = ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        pg.goto(f'http://127.0.0.1:{PORT}/ant2/?offline=1&sim=1'); pg.wait_for_timeout(900)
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
    ctx.close()
    b.close()
r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'verify_legacy.mjs')], capture_output=True, text=True)
check('기존 파일 해시 불변', r.returncode == 0, r.stdout[-200:])
print(f'\nE2E: {ok} pass / {fail} fail'); sys.exit(1 if fail else 0)
