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
    # 첫 판에서 그만두고 다시 들어가기 · 이미 해 둔 퀘스트 · 벼락 · 부활 · 번개
    c = ctx(b, 390, 780); g = page(c); g.is_visible('#okb') and g.click('#okb'); g.wait_for_timeout(500); g.click('#gob'); g.wait_for_timeout(1500); V = lambda q: g.evaluate('()=>{const D=__ac2.rush.dev,G=D.G,S=D.S();return ' + q + '}')
    ck('처음은 ×1.25', V('S.set.spd') == 1.25 and V("D.$('spdBtn').getBoundingClientRect().width>10")); g.evaluate("__ac2.rush.dev.$('pauseBtn').click()"); ck('멈춤 창', V("!D.$('pause').hidden")); g.evaluate("__ac2.rush.dev.$('pQuit').click()"); g.wait_for_timeout(600)
    ck('첫 판 그만두기: 잠긴 러시 대신 내 성으로', g.evaluate("__ac2.ui.tab") == 'den' and g.is_visible('#gob') and g.is_hidden('#shade') and V('S.en.n') == 30, (g.evaluate("__ac2.ui.tab"), V('S.en.n'))); g.click('#gob'); g.wait_for_timeout(1500); t0 = V('G.t'); g.wait_for_timeout(700); ck('다시 들어가도 멈추지 않음', V('G.t') > t0 or V('G.phase') == 'levelup', (t0, V('G.t'), V('G.phase')))
    g.evaluate("()=>{const D=__ac2.rush.dev,G=D.G;G.paused=true;G.phase='paused';D.$('pause').hidden=true}"); g.wait_for_timeout(2200); ck('멈춘 채 창이 사라지면 스스로 다시 띄움', V("!D.$('pause').hidden")); g.evaluate("__ac2.rush.dev.$('pResume').click()")
    KILL = "()=>{const D=__ac2.rush.dev;D.$('levelup').hidden||D.$('cards').children[0].click();D.G.rev=0;D.P.inv=0;D.P.shield=0;D.G.ultT=0;D.P.hp=1;for(let i=0;i<20&&D.G.phase!=='revive';i++){D.P.inv=0;D.harm(1e9,'mob')}}"
    g.evaluate(KILL); g.wait_for_timeout(200); ck('초보 부활은 공짜', V("G.phase==='revive'&&!D.$('revGo').hidden&&D.$('revC').hidden")); g.evaluate("__ac2.rush.dev.$('revGo').click()"); g.wait_for_timeout(200); ck('부활하면 가득 찬 체력과 무적', V('D.P.hp') > 50 and V('D.P.inv') > 2 and not V('G.paused')); q = V('S.cube')
    g.evaluate(KILL); g.wait_for_timeout(200); ck('두 번째는 큐브나 골드', V("D.$('revGo').hidden&&!D.$('revC').hidden")); g.evaluate("__ac2.rush.dev.$('revC').click()"); g.wait_for_timeout(200); ck('큐브를 쓰고 일어남', V('S.cube') == q - 2 and V('G.revN') == 2, (q, V('S.cube'), V('G.revN'))); g.evaluate(KILL); g.wait_for_timeout(200); g.evaluate("__ac2.rush.dev.$('revNo').click()"); g.wait_for_timeout(2600); ck('여기까지 하면 결과로', V("G.phase") == 'result' and V('S.en.n') == 29, (V('G.phase'), V('S.en.n')))
    g.evaluate("()=>{const D=__ac2.rush.dev,S=D.S();S.up.atk=2;S.stage=3;S.rec.runs=2;S.sel=3;__ac2.tab('den')}"); g.wait_for_timeout(1500); s_ = g.inner_text('#sheet') if g.is_visible('#sheet') else ''; ck('먼저 해 둔 퀘스트는 완료로 알려 줌', '이미 완료' in s_, s_[:200]); g.is_visible('#pgo') and g.click('#pgo'); g.wait_for_timeout(300)
    g.evaluate("()=>{const p=__ac2.path.data(),i=__P.QUESTS.findIndex(q=>q.id==='bolt');p.i=i;p.paid=i;p.top0=-1}") if g.evaluate("typeof __P") != 'undefined' else g.evaluate("async()=>{const n=[...performance.getEntriesByType('resource')].map(r=>r.name).find(n=>n.includes('/shared/path.js')),P=await import(n),p=__ac2.path.data(),i=P.QUESTS.findIndex(q=>q.id==='bolt');p.i=i;p.paid=i}"); g.evaluate("__ac2.rush.closeSheet()"); g.evaluate("()=>{const p=__ac2.path.data(),q={i:p.i,paid:p.paid};__ac2.guideTo('done');Object.assign(p,{on:1,end:0,...q})}"); g.evaluate("__ac2.tab('den')"); g.wait_for_timeout(1500); g.is_visible('#close') and g.click('#close'); g.is_visible('#fview [data-v=fort]') and g.click('#fview [data-v=fort]'); g.wait_for_timeout(900)
    ck('벼락 퀘스트: 부관이 먼저 쓰지 않고 늘 준비됨', g.evaluate("(()=>{const f=__ac2.fightNow();f.cd.bolt=18;return f.teach})()") == 'bolt' and g.is_visible('#fcmd [data-c=bolt]'), g.evaluate("__ac2.path.now()&&__ac2.path.now().id")); g.click('#fcmd [data-c=bolt]'); g.wait_for_timeout(900); ck('벼락을 한 번 누르면 끝', g.evaluate("(__ac2.path.now()||{}).id") != 'bolt', g.evaluate("(__ac2.path.now()||{}).id"))
    g.evaluate("()=>{const S=__ac2.rush.dev.S();S.en.n=2;S.stage=S.sel=16;S.sugar=500;__ac2.path.off()}"); g.evaluate("__ac2.tab('rush')"); g.wait_for_timeout(900); g.evaluate("__ac2.rush.dev.$('goBtn').click()"); g.wait_for_timeout(400); ck('번개가 모자라면 채우는 창', V("!D.$('sheet').hidden&&D.$('shT').textContent==='번개'") and g.evaluate("__ac2.rush.mode()") == 'prep'); g.evaluate("__ac2.rush.dev.$('shB').querySelector('[data-a=enfill]').click()"); g.wait_for_timeout(200); ck('각설탕으로 채우기', V('S.en.n') == 17 and V('S.sugar') == 400, (V('S.en.n'), V('S.sugar'))); g.evaluate("__ac2.rush.closeSheet()"); g.evaluate("__ac2.rush.dev.$('goBtn').click()"); g.wait_for_timeout(500); ck('한 판에 번개 3', V('S.en.n') == 14); g.evaluate("__ac2.rush.dev.$('spdBtn').click()"); ck('빠르기 ×1.25 다음은 ×1.5', V('S.set.spd') == 1.5); g.evaluate("__ac2.rush.dev.$('spdBtn').click()"); ck('×1.5 다음은 ×1', V('S.set.spd') == 1); g.evaluate(KILL); g.wait_for_timeout(200); ck('중수 부활은 처음부터 값이 듦', V("G.phase==='revive'&&D.$('revGo').hidden")); ck('오류 없음(초보 흐름)', not g.errs, g.errs[:3]); c.close()
    b.close()
print('G E2E:', res); sys.exit(1 if res[1] else 0)
