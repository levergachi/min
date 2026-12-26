"""캐릭터 종족·도감·내 모습(2026-12-26) 화면 시험. merge_smoke.py 의 준비 코드를 그대로 쓴다.  CHROME · FIXTURES · SHOTS"""
import os
_d = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(_d, 'merge_smoke.py'), encoding='utf-8').read(); exec(_s[:_s.index('with sync_playwright() as p:')])
D = '__ac2.rush.dev'; SHT = os.environ.get('SHOTS')
if SHT: os.makedirs(SHT, exist_ok=True)
def S(g, js): return g.evaluate(f"(()=>{{const D={D},S=D.S(),G=D.G,R=document.querySelector('#rush').shadowRoot;{js}}})()")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in [(390, 780), (320, 568), (844, 390)]:
        T = f'{w}x{h} '; c = ctx(b, w, h); g = page(c); fresh(g); n = [0]
        def shot(k):
            if SHT: g.wait_for_timeout(250); g.screenshot(path=f'{SHT}/c_{w}_{k}.png')
        over = lambda: S(g, "const b=R.querySelector('#shB'),r=b.getBoundingClientRect();return [...b.querySelectorAll('button,select,b,span,i')].filter(e=>{const q=e.getBoundingClientRect();return q.width&&!e.closest('.fils')&&(q.right>r.right+2||q.left<r.left-2)}).map(e=>e.className+e.textContent.slice(0,20)).slice(0,4)")
        g.click('#t-rush'); g.wait_for_timeout(300); S(g, "S.stage=S.sel=5;S.sugar=9000;S.gold=9e5;S.set.pick=1;S.stat.pk=1;D.CHARS.forEach((q,i)=>{if(i%9===0)S.ch[q.id]=1+i%7})")
        r = S(g, "const L=D.CHARS;return [L.length,new Set(L.map(q=>q.a.sp)).size,L.every(q=>q.a.sp&&D.SPN[q.a.sp]),L.find(q=>q.id==='ISRG').a.sp]"); ck(T + '모든 종목 친구에 종족 그림', r[0] == 1326 and r[1] >= 50 and r[2] and r[3] == 'surgeon', r)
        # 도감
        rp(g, 'pet'); g.wait_for_timeout(250); shot('1book'); sel = lambda k, v: (g.select_option(f'#rush [data-s={k}]', v), g.wait_for_timeout(120)); cnt = lambda: g.locator('#rush #antL [data-v][data-a=csel]').count()
        ck(T + '도감: 고르기 넷이 44px 이상·칸 밖으로 안 나감', S(g, "return [...R.querySelectorAll('.cfs select')].map(e=>e.getBoundingClientRect().height)") == [44] * 4 and not over(), over())
        ck(T + '도감: 한 쪽에 40명까지', cnt() == 40, cnt()); sel('csp', 'dragon'); a = cnt(); ids = S(g, "return [...R.querySelectorAll('#antL [data-a=csel]')].map(e=>D.CHARS.find(q=>q.id===e.dataset.v).a.sp)"); ck(T + '종족으로 찾기: 용만', a > 15 and set(ids) == {'dragon'}, a); shot('2dragon')
        sel('cgr', '6'); ck(T + '등급까지 함께 고르기', 1 <= cnt() < a); sel('cgr', '-1'); sel('csp', ''); sel('cfil', '전체'); f0 = S(g, "return R.querySelector('#antL [data-a=csel]').dataset.v"); g.locator('#rush [data-a=cpg][data-v="1"]').click(); g.wait_for_timeout(150)
        ck(T + '다음 쪽', '2 / 34' in g.inner_text('#rush .cpg') and S(g, "return R.querySelector('#antL [data-a=csel]').dataset.v") != f0, g.inner_text('#rush .cpg')); g.fill('#rush #cq', '드래곤'); g.wait_for_timeout(120); ck(T + '이름·종족 말로도 찾음', cnt() > 5); g.fill('#rush #cq', 'ISRG'); g.wait_for_timeout(120); g.locator('#rush #antL [data-a=csel]').first.click(); g.wait_for_timeout(200)
        t = g.inner_text('#rush .show1'); ck(T + '수술 로봇 회사는 수술 로봇', 'ISRG' in t and ('로봇' in t), t[:120]); shot('3isrg')
        # 대표·동료
        S(g, "D.gainCh('ISRG');D.gainCh('NVDA');S.duo=['ISRG','NVDA'];S.lead=''"); S(g, "D.ACT.csel('NVDA');D.ACT.clead()"); ck(T + '대표로 두면 그 모습', S(g, "return D.heroLook().sp") == 'dragon')
        # 내 모습
        g.locator('#rush [data-v="pet|me"]').click(); g.wait_for_timeout(200); t = g.inner_text('#rush #shB'); ck(T + '내 모습: 대표와 내 변신을 고를 수 있음', '내 변신 모습으로 보기' in t and '세기는 그대로' in t); g.click('#rush [data-a=stme]'); ck(T + '내 변신 모습으로 바뀜', S(g, "return [undefined,'','knight','mage'].includes(D.heroLook().sp)&&S.lead==='NVDA'"))
        g.click('#rush [data-a=stp][data-v="8"]'); g.wait_for_timeout(100); ck(T + '아직 못 연 모습은 안내만', S(g, 'return S.sty.f') == -1)
        S(g, "S.stage=50;S.sty.s=8;D.ACT.stk('f')"); ck(T + '44단계 뒤: 용이 됨', S(g, "return D.heroLook().sp") == 'dragon'); g.click('#rush [data-a=stp][data-v="3"]'); ck(T + '예전 모습도 다시 고름', S(g, "return D.heroLook().sp") == 'mage'); shot('4me')
        p0 = S(g, 'return D.power()'); g.click('#rush [data-a=stk][data-v=b]'); g.click('#rush [data-a=stp][data-v="4"]'); g.wait_for_timeout(100); s0 = S(g, 'return S.sugar'); ck(T + '사기 전에는 미리 볼 뿐', S(g, 'return S.sty.b') == 0); g.click('#rush [data-a=stbuy]'); g.wait_for_timeout(100); ck(T + '각설탕 250개로 받고 바로 입음·세기 그대로', S(g, 'return [S.sugar,S.sty.b,D.heroLook().bk,D.power()]') == [s0 - 250, 4, 'flame', p0]); shot('5back')
        S(g, 'S.sugar=10'); g.click('#rush [data-a=stp][data-v="5"]'); ck(T + '모자라면 단추가 꺼짐', g.locator('#rush [data-a=stbuy]').is_disabled()); ck(T + '칸 밖으로 안 나감', not over(), over()); S(g, 'S.sugar=9000')
        # 다시 열어도 남음
        g.click('#rush #shX'); g.wait_for_timeout(2300); g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500); ck(T + '다시 열어도 모습이 남음', g.evaluate(D + ".S().sty.b") == 4 and g.evaluate(D + ".heroLook().sp") == 'mage')
        # 뽑기·전투·광장
        g.evaluate("document.querySelector('#okb')?.click()"); g.click('#t-rush'); g.wait_for_timeout(300); rp(g, 'pull'); g.click('#rush [data-a=pk][data-v=c]'); g.evaluate("document.querySelector('#rush').shadowRoot.querySelector('#shB details').open=true"); t = g.inner_text('#rush #shB'); ck(T + '뽑기: 1326종·만난 친구 확률까지 적음', '1326종' in t and '15%는 이미 만난' in t and '0.3%' in t); shot('6pull'); g.click('#rush #shX')
        S(g, "S.duo=['ISRG','TSM','KO','LLY','QQQ'].filter(i=>{S.ch[i]=S.ch[i]||3;return 1});S.sty.o+='t4';S.sty.t=4;S.set.auto=1;S.up.hp=300;D.startStage(12)"); g.wait_for_timeout(3000); shot('7fight')
        r = g.evaluate("()=>new Promise(d=>{const D=__ac2.rush.dev;const e0=D.MOBS.length;let n=0,t0=performance.now();for(let i=0;i<200;i++){const e=D.EN.a[i%Math.max(1,D.EN.a.length)]}const f=()=>{if(++n<40)requestAnimationFrame(f);else d((performance.now()-t0)/40)};f()})"); ck(T + '전투가 이어짐', r < 120 and not g.errs, (r, g.errs[:2])); c.close()
    c = ctx(b, 390, 780); g = page(c); fresh(g); g.click('#t-plaza'); g.wait_for_timeout(700); r = S(g, "return [D.peerLook('m2~~~8b0304'),D.peerLook('m2~'+D.CHARS.findIndex(q=>q.id==='NVDA').toString(36)+'~~900000'),D.peerLook('m2~~'),D.peerLook('m2~~~zzzzzz'),D.peerLook('m2~~~<b>aaa')]"); ck('광장 이웃: 변신·색·등 장식이 보이고 이상한 값은 무시', r[0]['sp'] == 'dragon' and r[0]['bk'] == 'bat' or r[0].get('bk'), r[0]); ck('광장 이웃: 대표 용·예전 판 이웃도 그대로', r[1]['sp'] == 'dragon' and r[2] and r[3] and r[4] is None, r[1:]); ck('오류 없음', not g.errs, g.errs); c.close(); b.close()
print('C E2E:', res[0], 'pass /', res[1], 'fail'); sys.exit(1 if res[1] else 0)
