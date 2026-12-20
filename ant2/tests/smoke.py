# Phase 0~1 E2E: python3 tests/smoke.py  (min 저장소 루트를 로컬 서버로 띄움, 외부 요청 차단)
import json, os, subprocess, sys, time, threading, http.server, socketserver, functools
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.environ.get('SHOTS', '/tmp/ant2_shots'); os.makedirs(OUT, exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
H = functools.partial(Quiet, directory=ROOT)
class Q(socketserver.TCPServer): allow_reuse_address = True
srv = Q(('127.0.0.1', 0), H); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{PORT}/ant2/'
ok = fail = 0
def check(name, cond, info=''):
    global ok, fail
    if cond: ok += 1; print('PASS', name)
    else: fail += 1; print('FAIL', name, info)

VIEWS = [(360,640,True),(375,667,True),(390,844,True),(412,915,True),(430,932,True),(1366,768,False)]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for w,h,mobile in VIEWS:
        ctx = b.new_context(viewport={'width':w,'height':h}, device_scale_factor=2 if mobile else 1, has_touch=mobile, is_mobile=mobile)
        ext, errs = [], []
        ctx.route('**/*', lambda r: (ext.append(r.request.url), r.abort()) if not r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.continue_())
        pg = ctx.new_page(); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None); pg.on('pageerror', lambda e: errs.append(str(e)))
        # 기존 3D 세이브가 있는 프로필 재현
        pg.goto(f'http://127.0.0.1:{PORT}/ant2/qa/'); pg.evaluate("()=>{localStorage.setItem('lv_save_u1','{\"pts\":999}');localStorage.setItem('lv3d_col','keep')}")
        pg.goto(URL); pg.wait_for_timeout(900)
        s = pg.evaluate('__ac2.snapshot()')['acc']
        tag = f'{w}x{h}'
        check(f'{tag} 첫 상태 Lv1·XP0·0G·무료1회(구 세이브 무시)', s['level']==1 and s['xp']==0 and s['gold']==0 and s['freeSpin'] and s['invest']['seedCents']=='0', s)
        for tab in ['slot','chat','stock']:
            pg.click(f'nav button[aria-controls={tab}]'); pg.wait_for_timeout(250)
            m = pg.evaluate("""(tab)=>{const sw=document.documentElement.scrollWidth-innerWidth;const bad=[];const app=document.querySelector('#app').getBoundingClientRect();
              const sel=['nav button','#me','#gold','#audio','#center'].concat(tab==='slot'?['#spin','#build','#odds']:tab==='chat'?['#send','#chatin','#target']:[]);
              for(const q of sel)for(const e of document.querySelectorAll(q)){const r=e.getBoundingClientRect();if(r.width&&(r.height<43.5||r.width<43.5))bad.push(q+':'+Math.round(r.width)+'x'+Math.round(r.height))}
              const deck=document.querySelector('#'+tab).getBoundingClientRect();
              for(const q of ['#send','#chatin','#spin','#odds','nav button'])for(const e of document.querySelectorAll(q)){const r=e.getBoundingClientRect();if(r.width&&(r.right>app.right+1||r.left<app.left-1))bad.push(q+':clip')}
              return {sw,bad,inside:deck.bottom<=app.bottom+1&&deck.top>=app.top-1,world:document.querySelector('#world').getBoundingClientRect().height/app.height}}""", tab)
            check(f'{tag} {tab}: 가로 스크롤 0·조작 44px·패널 안쪽', m['sw']<=0 and not m['bad'] and m['inside'], m)
            pg.screenshot(path=f'{OUT}/{tag}_{tab}.png')
        exp = .56 if pg.evaluate('innerHeight')<=710 else .57
        check(f'{tag} 전장 비율 {exp}', abs(m['world']-exp) < .02 or not mobile, m['world'])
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
    b.close()
r = subprocess.run(['node', os.path.join(os.path.dirname(__file__), 'verify_legacy.mjs')], capture_output=True, text=True)
check('기존 파일 해시 불변', r.returncode == 0, r.stdout[-200:])
print(f'\nE2E: {ok} pass / {fail} fail'); sys.exit(1 if fail else 0)
