"""설정·소리·방장 화면 시험. 설정 하나하나를 눌러 실제로 바뀌는지 본다.  CHROME · FIXTURES · EMU · SHOTS"""
import os
_d = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(_d, 'merge_smoke.py'), encoding='utf-8').read(); exec(_s[:_s.index('with sync_playwright() as p:')].replace('9000', os.environ.get('EMU_PORT', '9000')))
D = '__ac2.rush.dev'; SHT = os.environ.get('SHOTS')
def shot(g, n):
    if SHT: g.wait_for_timeout(250); g.screenshot(path=f'{SHT}/s_{n}.png')
def tab(g, k): g.click(f'#optabs [data-st={k}]')
def sl(g, k, v): g.evaluate("([k,v])=>{const e=document.querySelector('#opb [data-r='+k+']');e.value=v;e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))}", [k, v])
def sg(g, k, v): g.click(f'#opb [data-s={k}][data-v="{v}"]')
O = lambda g: g.evaluate('JSON.parse(JSON.stringify(__ac2.opt))'); B = lambda g: g.evaluate('__ac2.bgm.state()')
def openS(g): menu(g, None) if not g.is_visible('#menu') else None; g.click('#menu [data-m=gear]')
SAVED = "JSON.parse(localStorage.getItem('ac2:m1:settings')).o"
def fight(g, s=6):
    g.evaluate("s=>{const D=__ac2.rush.dev,S=D.S();S.stage=S.sel=s;S.stat.pk=1;S.up.hp=200;S.set.pick=1;D.startStage(s)}", s); g.wait_for_timeout(400)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    c = ctx(b, 390, 780); g = page(c); ck('음악: 첫 터치 전에는 조용함', B(g)['ctx'] == 'none', B(g)); fresh(g); g.mouse.click(195, 300); g.wait_for_timeout(600); s = B(g); ck('음악: 첫 터치 뒤 성 음악', s['on'] and s['scene'] in ('castle', 'home') and s['notes'] > 0, s)
    openS(g); ck('설정: 칸 일곱', g.locator('#optabs button').count() == 7); tab(g, 'snd'); shot(g, 'snd')
    sl(g, 'bgm', 30); g.wait_for_timeout(500); s = B(g); ck('배경음악 크기', abs(s['vol'] - .3 ** 1.6) < .01, s); sl(g, 'bgm', 0); g.wait_for_timeout(200); ck('배경음악 0 = 꺼짐, 예약도 멈춤', not B(g)['on'] and g.evaluate('__ac2.ui.bgm') is False, B(g)); sl(g, 'bgm', 80); g.wait_for_timeout(300); ck('다시 올리면 켜짐', B(g)['on'] and g.evaluate('__ac2.ui.bgm') is True)
    sl(g, 'fx', 50); g.wait_for_timeout(300); ck('효과음 크기', abs(g.evaluate('__ac2.snd().sfx') - .55 * .5 ** 1.6) < .03, g.evaluate('__ac2.snd()')); sl(g, 'vol', 50); g.wait_for_timeout(300); ck('전체 크기: 음악과 효과음 함께', abs(B(g)['master'] - .5 ** 1.6) < .01 and g.evaluate('__ac2.snd().sfx') < .08, B(g))
    sl(g, 'amb', 0); g.wait_for_timeout(200); ck('주변 소리 끔', B(g)['ambOn'] == ''); sl(g, 'amb', 60); g.wait_for_timeout(200); ck('주변 소리 켬', B(g)['ambOn'] in ('wind', 'cave'), B(g))
    g.click('#opb [data-f=mute]'); g.wait_for_timeout(200); ck('모두 끄기', not g.evaluate('__ac2.ui.sfx||__ac2.ui.bgm') and not B(g)['on'] and g.input_value('#opb [data-r=bgm]') == '0'); g.click('#opb [data-f=mute]'); ck('다시 켜면 앞 크기로', g.input_value('#opb [data-r=bgm]') == '80', g.input_value('#opb [data-r=bgm]'))
    g.click('#opb [data-t=hot]'); g.wait_for_timeout(400); ck('미리 듣기', B(g)['scene'] == 'battle'); g.click('#opb [data-t=calm]'); ck('미리 듣기 잔잔', B(g)['scene'] == 'home'); g.wait_for_timeout(300)
    ck('이 기기에 저장', g.evaluate(SAVED + '.bgm') == 80, g.evaluate(SAVED)); g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500); ck('다시 열어도 그대로', O(g)['bgm'] == 80 and O(g)['vol'] == 50)
    # 화면
    g.evaluate("document.querySelector('#okb')?.click()"); g.click('#t-rush'); g.wait_for_timeout(300); g.evaluate("__ac2.settingSheet('view')"); shot(g, 'view')
    dpr = lambda: g.evaluate("(()=>{const c=" + D + ".$('game');return c.width/c.clientWidth})()"); c2 = b.new_context
    for k in ('low', 'mid', 'high', 'auto'): sg(g, 'gfx', k); ck('그래픽 ' + k, O(g)['gfx'] == k and abs(dpr() - min(1, 9)) < .02)
    g.evaluate("__ac2.settingSheet('view')"); g.click('#close'); fight(g)
    zz = lambda n=2600: (g.wait_for_timeout(n), st(g)['zoom'])[1]; z0 = zz(); g.evaluate("__ac2.setg.set('zoom',125)"); z1 = zz(3500); g.evaluate("__ac2.setg.set('zoom',80)"); z2 = zz(9000); ck('전투 화면 크기: 확대·축소', z1 > z0 * 1.07 and z2 < z0 * .9, [z0, z1, z2])
    r = g.evaluate("""()=>{const D=__ac2.rush.dev,T=__ac2.setg,o={};D.frame.skip=true;const G=D.G,shk=()=>{G.shake=0;return 0};
      D.NU.a.length=0;const nn=()=>{D.NU.a.length=0;const e=D.EN.a.find(q=>!q.dead);D.num&&(D.num(0,0,10,0),D.num(0,0,10,1));return D.NU.a.length};o.num=[2,1,0].map(v=>{T.set('num',v);return nn()});T.set('num',2);D.frame.skip=false;return o}"""); ck('피해 숫자 모두·큰 것만·끄기', r['num'] == [2, 1, 0], r)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,G=D.G;return [0,1,2].map(v=>{T.set('shake',v);G.shake=0;D.shake(20);return +G.shake.toFixed(2)})}"""); ck('흔들림 보통·줄임·끄기', r[0] > r[1] > 0 and r[2] == 0, r); g.evaluate("__ac2.setg.set('shake',0)")
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,f=D.$('flash'),o=f.animate;let m=[];f.animate=(k,t)=>{m.push(k[0].opacity);return o.call(f,k,t)};for(const v of [0,1]){T.set('flash',v);D.flash(.9)}f.animate=o;T.set('flash',0);return m}"""); ck('번쩍임 줄이기', r[1] < r[0] * .4, r)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,c=D.$('game'),x=c.getContext('2d'),al=[],P=D.P;T.set('fxa',30);const o=x.drawImage;D.shot0(P.x+20,P.y);x.drawImage=function(...a){al.push(x.globalAlpha);return o.apply(x,a)};D.render();delete x.drawImage;const lo=al.filter(v=>Math.abs(v-.3)<.001).length;T.set('fxa',100);return lo}"""); ck('내 공격 진하기 30%', r > 0, r)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev;const n=k=>{T.set('gfx',k);D.PA.a.length=0;D.puff(0,0,'#fff',20,100);return D.PA.a.length};const o=['low','mid','auto','high'].map(n);T.set('gfx','auto');return o}"""); ck('그래픽: 입자 수', r[0] < r[1] <= r[2] <= r[3], r)
    fr = "new Promise(r=>{let n=0;const D=__ac2.rush.dev,c=D.$('game').getContext('2d'),o=c.setLineDash;const x=D.G;let f0=x.fr;setTimeout(()=>r(x.fr-f0),1500)})"
    g.evaluate("__ac2.setg.set('fps',30)"); f3 = g.evaluate("new Promise(r=>{const s=__ac2.frames();setTimeout(()=>r(__ac2.frames()-s),1500)})"); ck('절전 30장', 10 < f3 <= 50, f3); g.evaluate("__ac2.setg.set('fps',60)")
    # 조작
    bx = lambda q: g.evaluate("q=>{const r=__ac2.rush.dev.$(q).getBoundingClientRect();return [r.left,r.width]}", q); g.evaluate(D + ".$('rollBtn').hidden=false"); a = bx('ultBtn'); g.evaluate("__ac2.setg.set('hand','l')"); l = bx('ultBtn'); m = bx('mtBtn'); ck('왼손 배치', a[0] > 250 and l[0] < 40 and m[0] > 300, [a, l, m]); shot(g, 'left'); g.evaluate("__ac2.setg.set('hand','r')")
    w = []
    for k in ('s', 'm', 'l'): g.evaluate("k=>__ac2.setg.set('btn',k)", k); w.append((bx('ultBtn')[1], bx('rollBtn')[1], bx('ultBtn')[0] - bx('rollBtn')[0] - bx('rollBtn')[1]))
    ck('단추 크기 셋, 서로 안 겹침', w[0][0] < w[1][0] < w[2][0] and all(q[2] > 0 for q in w) and all(q[1] >= 46 for q in w), w); shot(g, 'big'); g.evaluate("__ac2.setg.set('btn','m')")
    g.evaluate("(()=>{const D=__ac2.rush.dev;D.G.auto=false;if(D.G.phase==='levelup'){D.$('cards').children[0].click()}__ac2.setg.set('auto',0)})()"); g.evaluate("__ac2.setg.set('stick','fix')"); g.wait_for_timeout(200)
    def up():
        for _ in range(12):
            if st(g)['phase'] in ('play', 'fever'): return
            g.evaluate("(()=>{const D=__ac2.rush.dev;if(D.G.phase==='levelup')D.$('cards').children[0].click();else if(D.G.phase==='route')D.quest.go(Object.keys(D.QU.ROUTE)[0]);else if(!D.$('roul').hidden)D.$('roulBtn').click()})()"); g.wait_for_timeout(250)
    up(); g.mouse.move(120, 630); g.mouse.down(); g.wait_for_timeout(80); j = g.evaluate(D + '.joy'); ck('조이스틱 한자리', j['sx'] == 84 and j['dx'] > .5, j); g.mouse.up(); g.evaluate("__ac2.setg.set('stick','free')"); up(); g.mouse.move(200, 400); g.mouse.down(); j = g.evaluate(D + '.joy'); g.mouse.up(); ck('조이스틱 누른 곳', abs(j['sx'] - 200) < 2, j)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,G=D.G,o=[];D.frame.skip=true;for(const [v,au] of [[0,true],[1,true],[1,false],[2,false]]){T.set('ault',v);G.auto=au;G.ult=100;G.ultT=0;while(D.EN.a.length<60)D.spawnT();if(G.boss)G.boss.in=0;G.paused=false;G.phase='play';D.step(.016);o.push(G.ultT>0)}T.set('ault',1);G.auto=false;G.ultT=0;D.frame.skip=false;return o}"""); ck('떡상 저절로: 안 함·자동일 때·늘', r == [False, True, False, True], r)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,G=D.G,P=D.P,o=[];D.frame.skip=true;for(const [v,au] of [[0,true],[1,true],[1,false],[2,false]]){T.set('aroll',v);G.auto=au;let hit=0;for(let i=0;i<60&&!hit;i++){P.rollC=0;P.roll=0;P.thinkT=0;P.arT=0;P.inv=1;D.ZO.a.length=0;D.ZO.a.push({x:P.x,y:P.y,r:60,t:.2,m:1});G.paused=false;G.phase='play';const n=G.rolls;D.step(.016);if(G.rolls>n)hit=1}o.push(hit)}T.set('aroll',1);G.auto=false;D.ZO.a.length=0;D.frame.skip=false;return o}"""); ck('구르기 저절로: 안 함·자동일 때·늘', r == [0, 1, 0, 1], r)
    r = g.evaluate("""()=>{const T=__ac2.setg,D=__ac2.rush.dev,S=D.S(),o=[];for(const v of [1,0]){T.set('auto',v);o.push(D.G.auto,S.set.auto)}for(const v of [1.5,1]){T.set('spd',v);o.push(S.set.spd,D.$('spdBtn').textContent)}for(const v of [0,1]){T.set('pick',v);o.push(S.set.pick)}return o}"""); ck('자동 이동·배속·기술 저절로', r == [True, 1, False, 0, 1.5, '×1.5', 1, '×1', 0, 1], r)
    r = g.evaluate("""()=>{const v=[];try{Object.defineProperty(navigator,'vibrate',{configurable:true,value:q=>{v.push(q);return true}})}catch{}const T=__ac2.setg,G=__ac2.rush.dev.G;T.set('vib',0);G.ult=100;G.ultT=0;__ac2.rush.dev.$('ultBtn').click();const a=v.length;T.set('vib',1);G.ult=100;G.ultT=0;__ac2.rush.dev.$('ultBtn').click();T.set('vib',0);return [a,v.length]}"""); ck('진동', r[0] == 0 and r[1] == 1, r)
    # 전투 음악·멈춤 판에서 설정
    s = B(g); ck('전투 음악', s['scene'] in ('battle', 'boss') and s['on'], s); up(); g.click('#rush #pauseBtn'); g.wait_for_timeout(200); ck('멈추면 작게', B(g)['duck'] == 1); shot(g, 'pause'); g.click('#rush #setBtn'); g.wait_for_timeout(200); ck('멈춤 판에서 소리·화면·조작만', g.locator('#optabs button').count() == 3 and g.is_visible('#opb')); tab(g, 'ctl'); shot(g, 'ctl'); top = g.evaluate("(()=>{const r=document.querySelector('#opb').getBoundingClientRect();return !!document.elementFromPoint(r.left+60,r.top+20)?.closest('#sheet')})()"); ck('전투 위에 뜸', top); g.click('#close'); ck('닫으면 그대로 멈춤', st(g)['phase'] == 'paused', st(g)['phase']); g.click('#rush #pResume'); g.wait_for_timeout(200)
    g.evaluate("(()=>{const G=__ac2.rush.dev.G;G.win=true;G.dead=false;__ac2.rush.dev.showResult()})()"); g.wait_for_timeout(300); ck('이기면 승리 토막 뒤 조용히', B(g)['scene'] == '', B(g)); g.wait_for_timeout(4300); ck('잠시 뒤 준비 음악', B(g)['scene'] == 'ready', B(g))
    g.click('#rush #homeBtn'); g.wait_for_timeout(300); g.click('#t-signal'); ck('시장 음악', B(g)['scene'] == 'market'); g.click('#t-plaza'); ck('광장 음악', B(g)['scene'] == 'plaza')
    g.evaluate("(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__h||false});window.__h=true;document.dispatchEvent(new Event('visibilitychange'))})()"); g.wait_for_timeout(700); s = B(g); n0 = s['notes']; g.wait_for_timeout(700); ck('숨으면 멈춤', not s['on'] and s['ctx'] == 'suspended' and B(g)['notes'] == n0, s); g.evaluate("(()=>{window.__h=false;document.dispatchEvent(new Event('visibilitychange'))})()"); g.mouse.click(200, 200); g.wait_for_timeout(700); ck('돌아오면 이어짐', B(g)['on'] and B(g)['notes'] > n0, B(g))
    # 글자·알림·계정·도움
    g.click('#t-den'); g.evaluate("__ac2.settingSheet('text')"); h = lambda: g.evaluate("document.querySelector('.opsay').getBoundingClientRect().height"); hs = []
    for k in (0, 1, 2): sg(g, 'text', k); hs.append(h())
    ck('글자 크기 셋', hs[0] < hs[1] < hs[2], hs); shot(g, 'text2'); g.click('#close'); g.click('#t-rush'); g.click('#rush #quick [data-p=up]'); g.wait_for_timeout(200); r = g.evaluate("(()=>{const e=__ac2.rush.dev.$('shB');return [e.scrollWidth,e.clientWidth]})()"); ck('아주 크게: 성장 판 옆으로 안 넘침', r[0] <= r[1] + 1, r); shot(g, 'text2up'); g.click('#t-den'); g.evaluate("__ac2.setg.set('text',0)")
    g.evaluate("__ac2.settingSheet('noti')"); g.click('#opb [data-f=nDot]'); ck('빨간 점 끄기', g.evaluate("getComputedStyle(document.querySelector('#menub'),'::after').display==='none'||!document.querySelector('#menub').classList.contains('dot')") and g.evaluate("document.querySelector('#app').classList.contains('nodot')")); g.click('#opb [data-f=nDot]'); g.click('#opb [data-f=nPal]'); ck('친구 점 끄기', O(g)['nPal'] == 0); g.click('#botB'); ck('봇 이야기 숨김', '숨김' in g.inner_text('#botB')); g.click('#botB'); shot(g, 'noti')
    g.evaluate("__ac2.guideTo('done');__ac2.callGuest()"); g.wait_for_timeout(600); n1 = g.evaluate("!document.querySelector('#newsig').hidden"); g.click('#opb [data-f=nNews]'); g.wait_for_timeout(400); ck('손님 띠 끄기', g.evaluate("document.querySelector('#newsig').hidden"), n1); g.click('#opb [data-f=nNews]')
    tab(g, 'acct'); ck('계정 칸: 이름·저장·기록', all(g.locator(q).count() == 1 for q in ('#nick', '#cst', '#reset', '#logb'))); shot(g, 'acct'); g.fill('#nick', '설정개미'); g.click('#nickok'); ck('이름 바꾸기', snap(g)['acc']['nick'] == '설정개미'); tab(g, 'help'); shot(g, 'help'); g.evaluate("window.guideAgain=()=>{window.__ga=1}"); g.click('#guideA'); ck('길잡이 다시 보기', g.evaluate('window.__ga') == 1 and not g.is_visible('#sheet'))
    g.evaluate("__ac2.settingSheet('view')"); sg(g, 'fps', 30); sg(g, 'num', 0); g.click('#opre'); ck('되돌리기는 한 번 더 물음', O(g)['fps'] == 30); g.click('#opre'); q = O(g); ck('기본값으로', q['fps'] == 60 and q['num'] == 2 and q['bgm'] == 70 and q['vol'] == 100 and snap(g)['acc']['nick'] == '설정개미', q); ck('오류 없음', not g.errs, g.errs); c.close()
    # 망가진 저장
    c = ctx(b, 390, 640); g = page(c, old={'ac2:m1:settings': json.dumps({'blocked': 'x', 'o': {'vol': 'loud', 'zoom': 9999, 'gfx': '??', 'fps': 30, 'zzz': 1}})}); q = O(g); ck('망가진 설정을 고침', q['vol'] == 100 and q['zoom'] == 125 and q['gfx'] == 'auto' and q['fps'] == 30 and 'zzz' not in q and not g.errs, [q, g.errs]); c.close()
    # 크기
    for w_, h_ in ((320, 568), (844, 390), (1280, 800)):
        c = ctx(b, w_, h_); g = page(c); fresh(g); bad = []
        for k in ('snd', 'view', 'ctl', 'text', 'noti', 'acct', 'help'):
            g.evaluate("k=>__ac2.settingSheet(k)", k); r = g.evaluate("""()=>{const s=document.querySelector('#sheet'),b=[];if(s.scrollWidth>s.clientWidth+1)b.push('넘침'+s.scrollWidth+'/'+s.clientWidth);for(const e of s.querySelectorAll('button,input,a')){const q=e.getBoundingClientRect();if(q.width&&(q.height<43.5||q.width<40))b.push(e.id||e.textContent.slice(0,8),Math.round(q.width)+'x'+Math.round(q.height));}for(const e of s.querySelectorAll('small,b,button,p,output')){if(parseFloat(getComputedStyle(e).fontSize)<14)b.push('글자 '+e.textContent.slice(0,8))}return b}"""); bad += [k, r] if r else []
        ck(f'{w_}x{h_}: 안 넘침·44px·14px', not bad, bad); g.evaluate("__ac2.settingSheet('view')"); shot(g, f'{w_}'); c.close()
    # 음악을 그려서 확인
    c = ctx(b, 390, 640); g = page(c); JS = """async([k,o])=>{const m=await import('./src/merge/bgm.js?v=m2-20');const b=await m.renderScene(k,o),d=b.getChannelData(0),n=b.sampleRate;let pk=0,ss=0,quiet=0;for(let i=0;i<d.length;i++){const a=Math.abs(d[i]);if(a>pk)pk=a;ss+=a*a}for(let i=n;i<d.length-n;i+=n){let q=0;for(let j=0;j<n;j++)q=Math.max(q,Math.abs(d[i+j]));if(q<.004)quiet++}
      let dc=0;for(const v of d)dc+=v;return {pk:+pk.toFixed(3),rms:+Math.sqrt(ss/d.length).toFixed(4),quiet,dc:+(dc/d.length).toFixed(4),nan:d.some(v=>!(v===v))}}"""
    for k, l in (('home', 0), ('castle', .2), ('castle', .9), ('market', 0), ('plaza', 0), ('ready', 0), ('battle', 0), ('battle', .4), ('battle', 1), ('boss', 1)): r = g.evaluate(JS, [k, {'level': l, 'secs': 10}]); ck(f'소리 그리기 {k} {l}: 조용하지 않고 찢어지지 않음', .02 < r['pk'] < .85 and r['rms'] > .004 and not r['quiet'] and not r['nan'], r)
    for k in ('win', 'lose'): r = g.evaluate(JS, [k, {'secs': 4}]); ck('토막 ' + k, .02 < r['pk'] < .85, r)
    for k in ('바람', '심해', '우주 정거장', '화산', '정글', '반도체 공단', '한밤의 나스닥', '동굴'): r = g.evaluate(JS, ['', {'secs': 4, 'amb': 1, 'place': k, 'vol': 0}]); ck('주변 소리 ' + k, .002 < r['pk'] < .6, r)
    c.close()
    # 방장
    if EMU:
        api('_reset'); A = ctx(b, 390, 780, 'uidA'); K = ctx(b, 390, 640, 'uidB'); g = page(A, ''); k = page(K, '')
        for q in (g, k): fresh(q); q.wait_for_function("__ac2.snap().net==='online'", timeout=20000)
        openS(g); g.click('#hostb'); g.fill('#hcode', 'CHANGE_ME_HOST_CODE'); g.click('#hgo'); g.wait_for_selector('.hnum', timeout=8000); g.click('.htabs [data-h=tune]'); g.wait_for_selector('#evs'); shot(g, 'host1')
        g.click('[data-em="60"]'); ck('이벤트: 먼저 고르라고 알려 줌', '먼저 골라' in g.inner_text('#toast')); g.click('[data-ev=gold]'); g.click('[data-em="60"]'); ck('이벤트: 한 번 더 확인', k.evaluate('__ac2.tune().gold') == 1); g.click('[data-em="60"]'); k.wait_for_timeout(1200); t = k.evaluate('__ac2.tune()'); ck('이벤트가 모두에게: 골드 2배·남은 시간', t['gold'] == 2 and t['den'] == 2 and '골드 2배' in k.inner_text('#lockn'), [t, k.inner_text('#lockn')]); ck('이벤트 상태 보임', '골드 2배' in g.inner_text('#evs')); shot(g, 'host2')
        g.fill('#lockT', '밤 11시에 잠깐 점검해요'); g.click('#lockS'); g.wait_for_timeout(300); g.click('#tlock'); k.wait_for_timeout(900); ck('점검 문구', '밤 11시' in k.inner_text('#lockn')); g.click('#tlock'); g.click('#evx'); k.wait_for_timeout(1200); ck('이벤트 끝', k.evaluate('__ac2.tune().gold') == 1)
        for q in ('tchat', 'tbrd', 'tbot'): g.click('#' + q); g.wait_for_timeout(350); ck('끄기 ' + q, g.get_attribute('#' + q, 'aria-checked') == 'false'); g.click('#' + q); g.wait_for_timeout(350)
        t = g.inner_text('#hlog'); ck('바꾼 기록', '골드 2배' in t and '광장 채팅 끔' in t, t[:200]); g.evaluate("document.querySelector('#hlog').scrollIntoView()"); shot(g, 'host3')
        ck('방장 메뉴: 아홉 칸이 넘침 없이 모두 보인다', g.locator('.htabs button').count() == 9 and g.evaluate("(()=>{const e=document.querySelector('.htabs');return e.scrollWidth<=e.clientWidth+1})()")); t_ = g.inner_text('.htabs .on'); g.click('#hNext'); g.wait_for_timeout(200); ck('다음 단추로 넘기기', g.inner_text('.htabs .on') != t_); g.click('#hPrev'); g.wait_for_timeout(200); ck('이전 단추로 돌아오기', g.inner_text('.htabs .on') == t_)
        g.click('.htabs [data-h=mail]'); g.wait_for_selector('#mls'); shot(g, 'mail'); g.click('[data-mk=cube]'); g.fill('#mln', '7'); g.fill('#mlt', '공개 기념이에요'); c0 = snap(k)['rush'].get('cube', 0); g.click('#mls'); ck('전체 선물: 한 번 더 확인', '한 번 더' in g.inner_text('#mls') and snap(k)['rush'].get('cube', 0) == c0); g.click('#mls'); k.wait_for_timeout(6500); ck('전체 선물이 온다', snap(k)['rush'].get('cube', 0) == c0 + 7 and '공개 기념이에요' in k.inner_text('#sheet'), [snap(k)['rush'].get('cube'), k.inner_text('#sheet')[:120]]); k.evaluate("document.querySelector('#nok')?.click()"); k.wait_for_timeout(5600); ck('한 번만 받는다', snap(k)['rush'].get('cube', 0) == c0 + 7); g.click('#mlx'); g.wait_for_timeout(500)
        g.click('.htabs [data-h=chat]'); g.wait_for_selector('#bwo'); g.fill('#bwi', '펌핑방'); g.click('#bwo'); g.wait_for_timeout(500); g.fill('#hii', '어서 오세요 광장이에요'); g.click('#hio'); g.click('[data-sl="15"]'); k.wait_for_timeout(1200); k.click('#t-plaza'); ck('광장 인사말', '어서 오세요 광장' in k.inner_text('#plaza')); shot(g, 'hostchat'); g.click('[data-sl="0"]'); g.wait_for_timeout(400); g.click('[data-bw]'); g.wait_for_timeout(400); ck('막는 말 빼기', g.locator('[data-bw]').count() == 0); g.fill('#hii', ''); g.click('#hio'); g.wait_for_timeout(300)
        g.click('.htabs [data-h=who]'); g.wait_for_selector('#gall'); g.click('#gall'); g.click('.hgrid [data-k=stone]'); g.click('#gs'); ck('선물: 한 번 더 확인', '보낼까요' in g.inner_text('#gs')); s0 = snap(k)['rush'].get('stone', 0); g.click('#gs'); k.wait_for_timeout(1300); ck('모두에게 선물', snap(k)['rush'].get('stone', 0) == s0 + 50, snap(k)['rush'].get('stone'))
        g.click('#close'); 
        for q in (g, k): q.click('#t-plaza'); q.click('#plseg [data-v=chat]')
        k.fill('#chatin', '가려질 글이에요'); k.click('#send'); k.wait_for_timeout(300); (k.click('#agY') if k.is_visible('#agY') else None); k.wait_for_timeout(500)
        for _ in range(20):
            if k.locator('#feed .msg:has-text("가려질 글이에요")').count(): break
            k.wait_for_timeout(200)
        else: k.fill('#chatin', '가려질 글이에요'); k.click('#send')
        g.wait_for_timeout(900); g.click('#feed .msg:has-text("가려질 글이에요") >> nth=-1'); g.wait_for_timeout(200)
        if not g.is_visible('#hhide'): g.click('#feed .msg:has-text("가려질 글이에요") button >> nth=0')
        g.click('#hhide'); k.wait_for_timeout(1300); ck('방장: 채팅 글 바로 가리기(쓴 사람 화면에는 남음)', '가려질 글' not in g.inner_text('#feed') and '가려질 글' in k.inner_text('#feed'), [k.inner_text('#feed')[-200:], k.evaluate("__ac2.onBoard&&JSON.stringify([...document.querySelectorAll('#feed .msg')].map(e=>e.dataset.id))")]); ck('방장 오류 없음', not g.errs and not k.errs, [g.errs, k.errs])
    b.close()
print('통과', res[0], '실패', res[1]); sys.exit(1 if res[1] else 0)
