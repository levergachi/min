"""넓어진 성 대전 · 추천 · 킹덤 · 도전 · 굴 할 일/깜짝 친구를 진짜 화면에서 눌러 본다. CHROME · FIXTURES · SHOTS"""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'merge_smoke.py'), encoding='utf-8').read(); exec(src[:src.index('OLD = {')])
OUT = os.environ.get('SHOTS', ''); OUT and os.makedirs(OUT, exist_ok=True)
SEE = """s=>{const e=document.querySelector(s);if(!e)return '없음';const r=e.getBoundingClientRect();if(r.width<40||r.height<24)return '작음 '+[r.width,r.height];const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return t&&(t===e||e.contains(t))?'':'가림 '+(t?.id||t?.className)}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    for w, h in [(390, 844), (360, 640), (320, 568), (844, 390)]:
        T = f'{w}x{h} '; c = b.new_context(viewport={'width': w, 'height': h}, has_touch=False)
        def r(x):
            u = x.request.url.split('?')[0]
            for n in ['data', 'charts', 'stocks']:
                if u.endswith(f':{P}/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
            x.continue_() if '127.0.0.1' in u else x.abort()
        c.route('**/*', r); g = page(c); G = g.evaluate; S = lambda n: OUT and g.screenshot(path=f'{OUT}/{w}_{n}.png')
        G("""()=>{const S=__ac2.rush.dev.S();for(const [i,n] of [['삼성전자',3],['SK하이닉스',1],['NVDA',20],['TSLL',6],['KORU',1],['SCHD',4],['AAPL',1],['KO',9]])S.ch[i]=n;S.lead='NVDA';S.stage=S.sel=40;S.rec.runs=50;S.stat.pk=1;__ac2.guideTo('done');__ac2.duelSet(37);__ac2.ftSet(37,{part:900,auto:1});const d=__ac2.econ.acc().den.ft.du;d.got=36;d.kt=Date.now()-9*36e5;__ac2.tab('den');__ac2.view('fort')}"""); g.wait_for_timeout(900)
        for s in ['#rside [data-r=king]', '#rside [data-r=cup]', '#ftacb', '#fspd', '#fauto', '#fcmd [data-c=hero]', '#fcards button']: v = G(SEE, s); ck(T + '성 화면에서 보이고 눌린다 ' + s, not v, v)
        G("__ac2.sec(20)"); g.click('#fcmd [data-c=hero]'); ck(T + '대장이 나간다', G("__ac2.fightNow().mine.some(m=>m.hero)")); a = G("__ac2.fightNow().tac"); g.click('#ftacb'); ck(T + '작전이 바뀐다', G("__ac2.fightNow().tac") != a); g.click('#fspd'); g.click('#fspd'); ck(T + '빠르기는 1.5배까지', G("document.querySelector('#fspd').textContent") == '1.5배'); g.click('#fspd'); ck(T + '다시 1배', G("document.querySelector('#fspd').textContent") == '1배'); g.wait_for_timeout(500); S('fort')
        ck(T + '한 장면 그리는 시간', G("__ac2.fort.cost") < 9, G("__ac2.fort.cost"))
        # 추천
        G("__ac2.deck.set(1)"); g.wait_for_timeout(500); G("document.querySelector('[data-sug]').scrollIntoView({block:'center'})"); g.click('[data-sug]')
        for _ in range(60):
            g.wait_for_timeout(250)
            if not G("!!__ac2.fort.adv"): break
        ck(T + '추천이 끝나고 이길 확률이 나온다', not G("!!__ac2.fort.adv") and G("__ac2.fort.odd&&__ac2.fort.odd.p!=null&&/%/.test(document.querySelector('.fodd').textContent)"), G("document.querySelector('.fodd').textContent")); S('put')
        g.click('#ftab [data-ft=up]'); n = G("__ac2.econ.acc().den.ft.part"); G("document.querySelector('[data-upall]').click()"); ck(T + '모두 강화: 부품을 쓴다', G("__ac2.econ.acc().den.ft.part") < n); G("__ac2.deck.set(0)"); g.wait_for_timeout(500)
        # 킹덤
        g.click('#rside [data-r=king]'); g.wait_for_timeout(300); ck(T + '킹덤: 땅 36곳, 다 모은 동네 셋', G("document.querySelectorAll('.kn.done').length") == 3 and '36/100' in g.inner_text('.kgtop')); ck(T + '지도 안에 모두 들어 있다', G("(()=>{const m=document.querySelector('.kgmap').getBoundingClientRect();return [...document.querySelectorAll('.kn')].every(e=>{const r=e.getBoundingClientRect();return r.left>=m.left-2&&r.right<=m.right+2&&r.top>=m.top-4&&r.bottom<=m.bottom+2})})()")); go = G("__ac2.econ.acc().gold"); g.click('#kgget'); ck(T + '세금을 거둔다', G("__ac2.econ.acc().gold") > go and G("document.querySelector('#kgget').disabled")); S('king'); G("document.querySelector('[data-kg=\"3\"]').click()"); ck(T + '동네를 누르면 자세히', '항구' in g.inner_text('.kgd')); g.click('#close')
        # 도전
        g.click('#rside [data-r=cup]'); g.wait_for_selector('.pvt'); ck(T + '유저 대결: 자리·상대·순위가 나온다', G("document.querySelectorAll('[data-rv]').length") >= 5 and g.is_visible('.pvt .tb') and G("document.querySelectorAll('#lgrk .rank').length") > 5, g.inner_text('#sheet')[:300]); ck(T + '봇에는 봇이라고 적혀 있다', G("[...document.querySelectorAll('.rv')].every(e=>e.querySelector('.bot'))")); S('pvp'); n0 = G("JSON.stringify([__ac2.econ.acc().den.ft.du.lg.p,__ac2.econ.acc().den.ft.du.lg.n])"); G("document.querySelector('[data-fr=\"6\"]').click()"); g.wait_for_timeout(300); ck(T + '친선 대결: VS 화면이 뜬다', g.is_visible('.vsx')); G("()=>{const f=__ac2.fightNow();f.auto=true;f.foe=.001;f.eu*=.001;f.eh*=.001;f.mobs.length=0}"); G('__ac2.sec(60)'); g.wait_for_timeout(400); ck(T + '친선은 승점과 횟수를 건드리지 않는다', G("JSON.stringify([__ac2.econ.acc().den.ft.du.lg.p,__ac2.econ.acc().den.ft.du.lg.n])") == n0); G("document.querySelector('#kgn')?.click()"); g.wait_for_timeout(600); g.is_visible('.pvt') or G('__ac2.realm.pvp()'); g.wait_for_selector('.pvt'); g.click('[data-sg=cup]'); g.wait_for_selector('#cpgo'); ck(T + '토너먼트 세 자리', G("document.querySelectorAll('.brk>div').length") == 3); S('cup'); w0 = G("__ac2.econ.acc().den.ft.du.w"); g.click('#cpgo'); g.wait_for_timeout(300); ck(T + '상대 성과 싸움이 시작된다', G("!!__ac2.fightNow().rival") and '도전' in g.inner_text('#wave')); G("()=>{const f=__ac2.fightNow();f.foe=.001;f.eu*=.001;f.mobs.length=0}")
        for _ in range(40):
            G("__ac2.sec(3)"); g.wait_for_timeout(80)
            if G("!document.querySelector('#shade').hidden"): break
        ck(T + '이기면 결과가 나오고 내 단계는 그대로', '이겼어요' in g.inner_text('#heading') and G("__ac2.econ.acc().den.ft.du.lg.t.r") == 1 and not G("!!__ac2.fightNow().rival"), (g.inner_text('#heading'), w0, G("__ac2.econ.acc().den.ft.du.w"))); S('win'); g.click('#close')
        # 굴
        G("__ac2.view('nest')"); g.wait_for_timeout(900); v = G(SEE, '#nall'); ck(T + '할 일 단추가 보인다', not v, v); g.click('#nall'); g.wait_for_timeout(300); ck(T + '할 일을 한 번에', G("document.querySelectorAll('.nlist li').length") >= 3 and G("__ac2.econ.acc().den.wk.g.l") == 0); g.click('#close'); k0 = G("__ac2.econ.acc().den.ft.part"); G("__ac2.nest.crit('snail')"); g.wait_for_timeout(200); q = G("(()=>{const n=__ac2.nest,r=document.querySelector('#game').getBoundingClientRect(),k=n.scale(),c=n.critter;return c?[r.left+(c.x+(r.width/k-400)/2)*k,r.top+(c.y-8-n.cam)*k]:null})()"); q and g.mouse.click(q[0], q[1]); g.wait_for_timeout(200); ck(T + '깜짝 친구를 누르면 잡힌다', G("__ac2.econ.acc().den.cr?.n") == 1 and G("__ac2.econ.acc().den.ft.part") == k0 + 3, (q, G("__ac2.econ.acc().den.cr"))); S('nest')
        G("__ac2.relNews(true)"); g.wait_for_timeout(300); ck(T + '달라진 점 안내', G("document.querySelectorAll('.nwl li').length") >= 3); g.click('#nwok'); ck(T + '가로로 넘치지 않음', G("document.documentElement.scrollWidth<=innerWidth")); ck(T + '오류 없음', not g.errs, g.errs[:2]); c.close()
    # 서버: 성 순위가 기존 규칙 그대로 받아들여지고, 다른 사람 성이 도전 목록에 나온다(에뮬레이터)
    if EMU:
        on = lambda k: k.wait_for_function("__ac2.snap().net==='online'", timeout=20000); L = []; api('_reset')
        for nick, best, pts in [('도전가', 41, 12), ('라이벌', 44, 30)]:
            c = ctx(b, 390, 780, 'uidV' + str(best)); g = page(c, ''); on(g); g.is_visible('#okb') and g.click('#okb'); g.evaluate("([n,w,p])=>{const S=__ac2.rush.data;for(const [i,q] of [['삼성전자',3],['NVDA',20],['TSLL',6],['KO',9]])S.ch[i]=q;S.stage=S.sel=40;S.rec.runs=50;__ac2.guideTo('done');const A=__ac2.accTest(),d=A.den.ft.du;A.nick=n;d.w=d.best=w;d.got=w-1;d.deck=['grunt','shield','a:NVDA','a:삼성전자'];__ac2.tab('den');__ac2.view('fort')}", [nick, best, pts]); g.wait_for_timeout(600); g.evaluate("()=>{__ac2.realm.pvp()}"); g.wait_for_selector('.pvt', timeout=20000); g.evaluate("p=>{const l=__ac2.accTest().den.ft.du.lg;l.p=p;l.log=p===30?[['uidV41',1,Math.floor(Date.now()/6e4)-3]]:[];__ac2.realm.pvp()}", pts); g.wait_for_timeout(1500); L.append((c, g))
        g = L[0][1]; g.evaluate("()=>{__ac2.realm.forget();__ac2.realm.pvp()}"); g.wait_for_timeout(2500); ck('내 성에 온 도전이 상대에게 보이고 되갚기가 있다', '라이벌' in g.inner_text('.df') and '뚫렸어요' in g.inner_text('.df') and '되갚기' in g.inner_text('.df'), g.inner_text('#sheet')[:300]); d = json.loads(api('_dump')); R = d['data'].get('rooms', {}); k = [r for r in R if r.startswith('ac2n-dl-')]; ck('성 순위: 새 방 둘에 쓰고 거절 없음', len(k) == 2 and not [x for x in d['log']['deny'] if 'dl' in x['p']], (k, d['log']['deny'][:3])); ck('순위 도전: 다른 사람 성이 부대와 함께 보인다', '라이벌' in g.inner_text('#sheet') and '성 44단계 · 부대 4' in g.inner_text('#sheet'), g.inner_text('#sheet')[:400]); ck('승점 순위', '30점' in g.inner_text('#lgrk') and '12점' in g.inner_text('#lgrk'), g.inner_text('#lgrk')); ck('서버 오류 없음', not g.errs and not L[1][1].errs, (g.errs, L[1][1].errs)); [c.close() for c, _ in L]
    b.close()
print('V E2E:', res)
