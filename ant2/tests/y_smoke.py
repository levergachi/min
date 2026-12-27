"""m2-23 자라는 재미: 쉬는 상자 · 재탕 · 레벨 카드 · 갈림길 · 번개 30 · 얇은 피해 표. CHROME · FIXTURES"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'merge_smoke.py'), encoding='utf-8').read(); exec(src[:src.index('OLD = {')])
OUT = "()=>{const R=__ac2.rush.dev.$('gft').getRootNode(),o=[];for(const e of R.querySelectorAll('#gft:not([hidden]) *,#lvc:not([hidden]) *,#sheet:not([hidden]) *,#dock *,#mt:not([hidden]) *')){const r=e.getBoundingClientRect();if(r.width&&(r.left<-1||r.right>innerWidth+1)&&!e.closest('#mtL')&&!e.closest('#quick'))o.push(e.id||e.className||e.tagName)}return o}"
SMALL = "()=>{const R=__ac2.rush.dev.$('gft').getRootNode();return [...R.querySelectorAll('#gft:not([hidden]) button,#lvc:not([hidden]) button,#chipL button:not([hidden]),#swB')].filter(e=>{const r=e.getBoundingClientRect();return r.height&&r.height<43.5}).map(e=>e.id||e.className)}"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    for w, h in [(390, 780), (360, 640), (320, 568)]:
        c = b.new_context(viewport={'width': w, 'height': h}, has_touch=False); T = f'{w}: '
        def r(x):
            u = x.request.url.split('?')[0]
            for n in ['data', 'charts', 'stocks']:
                if u.endswith(f':{P}/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
            x.continue_() if '127.0.0.1' in u else x.abort()
        c.route('**/*', r); g = page(c); g.set_default_timeout(9000); V = lambda q: g.evaluate("()=>{const D=__ac2.rush.dev,S=D.S(),G=D.G;return " + q + "}")
        def okui(t): ck(T + t + ' 화면 밖으로 나가지 않음', g.evaluate(OUT) == [], g.evaluate(OUT)[:4]); ck(T + t + ' 단추 44px', g.evaluate(SMALL) == [], g.evaluate(SMALL)[:4])
        g.evaluate("()=>{const S=__ac2.rush.dev.S();S.stage=11;S.sel=10;S.gold=90000;S.sugar=900;S.job='value';S.bx=Date.now()-7*36e5;__ac2.guideTo('done');__ac2.path.off();document.querySelector('#okb')?.click();__ac2.tab('den')}"); g.wait_for_timeout(1300)
        ck(T + '번개는 30에서 시작', V('S.en.n') == 30); ck(T + '성에 상자 단추', g.is_visible('#bxd')); q = g.evaluate("(()=>{const a=document.querySelector('#bxd').getBoundingClientRect();const e=document.elementFromPoint(a.left+a.width/2,a.top+a.height/2);return !!e.closest('#bxd')})()"); ck(T + '상자 단추가 가려지지 않음', q)
        # 돌아온 화면 → 상자 → 재탕
        g.evaluate("__ac2.rest(7)"); g.wait_for_timeout(500); ck(T + '쉬는 보상과 상자가 한 화면', '황금 상자' in g.inner_text('#sheet')); s0 = V('[S.gold,S.sugar]'); g.click('#okb'); g.wait_for_selector('#bxk'); s1 = V('[S.gold,S.sugar,S.en.n]'); ck(T + '상자 보상이 들어옴', s1[0] > s0[0] and s1[1] > s0[1] and s1[2] == 36, (s0, s1)); ck(T + '확률을 적어 둠', '×10 2%' in g.inner_text('#sheet'))
        g.click('#bxs'); g.wait_for_selector('#rush .swb'); g.wait_for_timeout(300); okui('재탕 창'); ck(T + '재탕 확률을 적어 둠', '0.5%' in g.inner_text('#rush #shB')); s0 = V('[S.gold,S.sugar,S.stone,S.en.n,S.gear.length]'); lv = g.evaluate("__ac2.snap().acc.level"); g.click('#rush [data-a=swpgo][data-v="5"]'); g.wait_for_timeout(700); okui('재탕 결과'); s1 = V('[S.gold,S.sugar,S.stone,S.en.n,S.gear.length]')
        ck(T + '재탕 5번: 번개 10, 장비 5, 보상 늘어남', s1[3] == s0[3] - 10 and s1[4] == s0[4] + 5 and all(s1[i] > s0[i] for i in range(3)), (s0, s1)); ck(T + '재탕으로 단계는 오르지 않음', V('S.stage') == 11); ck(T + '재탕 경험치로 레벨이 오름', g.evaluate("__ac2.snap().acc.level") == lv + 1)
        g.click('#rush #gfOk'); g.wait_for_selector('#rush .tcard'); g.wait_for_timeout(300); okui('레벨 카드'); o = V('S.tl.o'); g.evaluate("__ac2.back()"); g.wait_for_timeout(200); ck(T + '나중에 고르면 알약이 남음', g.is_visible('#rush #tlB')); okui('준비 화면'); g.click('#rush #tlB'); ck(T + '다시 열어도 같은 세 장', V('S.tl.o') == o); s0 = V('[S.sugar,S.en.n,D.power()]'); g.click('#rush .tcard >> nth=1'); g.wait_for_timeout(300); ck(T + '카드를 고르면 선물과 함께 끝', V('S.tl.n') == 1 and V('S.sugar') == s0[0] + 30 and V('S.en.n') == s0[1] + 2 and g.is_hidden('#rush #lvc'))
        # 갈림길
        g.evaluate("__ac2.rush.openSheet('up:job')"); g.wait_for_timeout(400); okui('전직'); g.click('#rush [data-a=fork][data-v="0|0"]'); g.wait_for_timeout(450); g.click('#rush #askOk'); g.wait_for_timeout(300); ck(T + '갈림길을 고름', V('S.jp[0]') == 1 and V("D.GW.traits(S.job,S.jp,S.stage).join()") == 'spin'); g.evaluate("__ac2.rush.closeSheet()")
        # 번개가 없을 때
        g.evaluate("()=>{__ac2.rush.dev.S().en.n=1;__ac2.rush.refresh()}"); g.click('#rush #goBtn'); g.wait_for_timeout(500); t = g.inner_text('#rush #shB'); ck(T + '번개가 없으면 채우기와 다른 할 일을 보여 줌', '번개 없이도' in t and '물약' in t and g.evaluate("__ac2.rush.mode()") == 'prep'); okui('번개 창'); g.evaluate("__ac2.rush.closeSheet();__ac2.rush.dev.S().en.n=30")
        # 전투: 얇은 피해 표, 연승, 직업마다 갈림길 기술
        if w == 390:
            for j in ['value', 'chart', 'scalp', 'divi', 'lever']:
                for k in (1, 2): g.evaluate("([j,k])=>{const D=__ac2.rush.dev,S=D.S();S.job=j;S.jp=[k,k];S.stage=40;S.en.n=60;D.startStage(12);D.P.inv=99}", [j, k]); g.wait_for_timeout(2600); ck(T + f'{j} 갈림길 {k} 전투', not g.errs, g.errs[:2])
            g.evaluate("__ac2.rush.dev.S().stage=11")
        g.evaluate("()=>{const D=__ac2.rush.dev,S=D.S();S.set.mt2=1;S.wn=2;S.sel=10;D.startStage(10);D.P.inv=99}"); g.wait_for_timeout(5000); m = g.evaluate("(()=>{const r=__ac2.rush.dev.$('mt').getBoundingClientRect();return [r.top,r.height,r.width]})()"); ck(T + '피해 표는 위쪽 얇은 두 줄 안', m[1] <= 42 and m[0] < 130, m); okui('전투')
        g.evaluate("()=>{const G=__ac2.rush.dev.G;G.win=true;G.ending={t:.1,win:true}}"); g.wait_for_function("__ac2.rush.dev.G.phase==='result'"); ck(T + '연승 표시', '3연승' in g.text_content('#rush #rSub'), g.text_content('#rush #rSub')); ck(T + '콘솔 오류 없음', not g.errs, g.errs[:3]); c.close()
    b.close()
print(f'통과 {res[0]} · 실패 {res[1]}'); sys.exit(1 if res[1] else 0)
