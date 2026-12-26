"""전투 단추·이름표·자동 구르기·본편→시험판 옮기기 시험. CHROME · FIXTURES · SHOTS"""
import os, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'merge_smoke.py'), encoding='utf-8').read(); exec(src[:src.index('OLD = {')])
RB = "id=>{const r=__ac2.rush.dev.$(id).getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]}"
START = "s=>{const D=__ac2.rush.dev,S=D.S();S.stage=Math.max(s,S.stage);S.sel=s;S.set.pick=1;S.set.auto=0;S.stat.pk=1;__ac2.tab('rush');D.startStage(s);D.P.inv=1e9;D.G.auto=false}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    for w, h in [(390, 844), (360, 640)]:
        T = f'{w} '; c = ctx(b, w, h); g = page(c); g.evaluate("__ac2.guideTo('done')"); g.is_visible('#okb') and g.click('#okb')
        g.evaluate(START, 3); g.wait_for_timeout(700); D = c.new_cdp_session(g); on = {}
        def send(t): D.send('Input.dispatchTouchEvent', {'type': t, 'touchPoints': [{'x': v[0], 'y': v[1], 'id': k} for k, v in on.items()]})
        def joy(dx): on[1] = [w * .4 + dx, h * .6]; send('touchStart' if dx == 0 else 'touchMove')
        def tap2(i):
            """한 손가락을 끌고 있는 채로 다른 손가락이 단추를 눌렀다 뗀다"""
            if 1 not in on: joy(0); joy(30); joy(45); g.wait_for_timeout(60)
            on[2] = g.evaluate(RB, i); send('touchStart'); g.wait_for_timeout(60); mv.append(G('D.joy.on')); on.clear(); send('touchEnd'); g.wait_for_timeout(120)
        mv = []
        joy(0); joy(30); joy(45); g.wait_for_timeout(200); G = lambda q: g.evaluate('()=>{const D=__ac2.rush.dev,G=D.G,P=D.P;return ' + q + '}')
        ck(T + '한 손가락으로 움직이는 중', G('D.joy.on')); r0 = G('G.rolls'); g.evaluate('()=>{__ac2.rush.dev.P.rollC=0}'); tap2('rollBtn'); ck(T + '움직이며 구르기', G('G.rolls') == r0 + 1, (r0, G('G.rolls')))
        a0 = G('G.auto'); tap2('autoToggle'); a1 = G('G.auto'); ck(T + '움직이며 자동 단추(한 번만)', a1 != a0, (a0, a1)); g.wait_for_timeout(200); tap2('autoToggle'); ck(T + '다시 눌러 끄기', G('G.auto') == a0)
        g.evaluate('()=>{__ac2.rush.dev.G.ult=100}'); tap2('ultBtn'); ck(T + '움직이며 떡상', G('G.ult') < 100 or G('G.ultT') > 0, G('G.ult'))
        s0 = G('D.S().set.spd'); tap2('spdBtn'); ck(T + '움직이며 배속', G('D.S().set.spd') != s0); tap2('mtBtn'); ck(T + '움직이며 그래프', not G("D.$('gp').hidden")); ck(T + '누르는 동안에도 계속 움직임', len(mv) == 6 and all(mv), mv)
        g.evaluate("()=>{const x=__ac2.rush.dev.$('gp').querySelector('button[id$=X],button');x&&x.click()}"); g.wait_for_timeout(200)
        # 마우스는 예전처럼 한 번만
        g.evaluate(START, 3); g.wait_for_timeout(400); a0 = G('G.auto'); q = g.evaluate(RB, 'autoToggle'); g.touchscreen.tap(*q); g.wait_for_timeout(150); ck(T + '한 손가락 누르기는 한 번만', G('G.auto') != a0); ck(T + '오류 없음(단추)', not g.errs, g.errs[:3])
        # 자동 모드의 앞구르기: 둘러싸이면 구르고, 설정에서 끄면 구르지 않는다. 손으로 움직이는 중에는 저절로 구르지 않는다
        BUL = "async a=>{(await import(new URL([...performance.getEntriesByType('resource')].map(r=>r.name).find(n=>n.includes('/merge/settings.js')),location.href))).OPT.aroll=a[0];const D=__ac2.rush.dev,G=D.G;D.startStage(5);G.auto=!!a[1];G.rolls=0;D.frame.skip=true;for(let i=0;i<(a[0]&&a[1]?5000:900)&&!G.paused&&!(a[0]&&a[1]&&G.rolls>1);i++){D.P.inv=0;D.P.hp=1e9;if(i%100===0)for(let k=0;k<5;k++)D.spawnT();D.step(.02)}D.frame.skip=false;return [G.rolls,G.t]}"
        on_, off, man = (g.evaluate(BUL, q) for q in ([1, 1], [0, 1], [1, 0])); print('   자동 구르기 켬/끔/손으로', on_, off, man); ck(T + '자동 모드가 앞구르기를 쓴다', on_[0] >= 1, on_); ck(T + '끄면 안 구름', off[0] == 0, off); ck(T + '손으로 움직일 때는 저절로 안 구름(처음 설정)', man[0] == 0, man)
        # 이름표
        g.evaluate("()=>{for(const i of ['NVDA','삼성전자'])__ac2.rush.dev.gainCh(i)}"); t = g.evaluate("[__ac2.rush.tagName('NVDA'),__ac2.rush.tagName('삼성전자'),__ac2.rush.tagName('SOXL')]"); ck(T + '이름표 글', t[0] == '엔비디아(NVDA)' and t[1] == '삼성전자' and t[2].endswith('(SOXL)'), t); c.close()
    # 본편 저장 → 시험판: 레벨·시드·보유·방
    for lv, atk in [(1, 3), (12, 33), (47, 80), (120, 150)]:
        c = ctx(b, 390, 844); g = c.new_page(); g.goto(f'http://127.0.0.1:{P}/ant2/index.html?offline=1&sim=1'); g.wait_for_timeout(700); g.is_visible('#okb') and g.click('#okb'); g.evaluate("a=>{__ac2.give(5000);__ac2.set(5,{atk:a,wall:a>>1,earn:a>>1})}", atk); g.wait_for_timeout(2600); raw = json.loads(g.evaluate("localStorage.getItem('ac2:v1:practice')"))
        raw['level'] = lv; raw['invest']['book'] = g.evaluate("async b=>{const PF=await import('./shared/portfolio.js?v=p2-9'),S3=await import('./shared/settle3x.js?v=p2-9');b.cashMu=String(50000n*1000000n);const r=S3.with3x(b,{side:'buy',sym:'NVDA',p4:1418300,f:PF.USD_F,q:12n,day:'261224',chg:.72,prevDay:'261223'},()=>PF.buy(b,'NVDA',1418300n,PF.USD_F,12n));return JSON.parse(JSON.stringify(b,(k,v)=>typeof v==='bigint'?String(v):v))}", raw['invest']['book']); assert 'NVDA' in raw['invest']['book']['pos']
        old = json.dumps(raw); g.close()
        g = page(c, old={'ac2:v1:practice': old}); s = snap(g)['acc']; ck(f'옮기기 Lv{lv}: 레벨·이름·방·시드 그대로', s['level'] == lv and s['nick'] == raw['nick'] and s['den']['up'] == raw['den']['up'] and int(s['invest']['book']['cashMu']) >= int(raw['invest']['book']['cashMu']) and s['invest']['book']['pos'] == raw['invest']['book']['pos'], (s['level'], s['invest']['book'], raw['invest']['book'])); ck(f'옮기기 Lv{lv}: 본편 원본 그대로', g.evaluate("localStorage.getItem('ac2:v1:practice')") == old); ck(f'옮기기 Lv{lv}: 오류 없음', not g.errs, g.errs[:2])
        g2 = c.new_page(); e2 = []; g2.on('pageerror', lambda e: e2.append(str(e)[:200])); g2.goto(f'http://127.0.0.1:{P}/ant2/index.html?offline=1'); g2.wait_for_timeout(900); ck(f'옮긴 뒤에도 본편이 열림 Lv{lv}', not e2 and json.loads(g2.evaluate("localStorage.getItem('ac2:v1:practice')"))['level'] == lv, e2); c.close()
    b.close()
print('G E2E:', res); sys.exit(1 if res[1] else 0)
