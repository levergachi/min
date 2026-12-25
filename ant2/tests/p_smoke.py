"""친구·봇 화면 시험. merge_smoke.py 의 준비 코드를 쓴다. 서버 부분은 EMU_PORT(기본 9100)의 모의 서버에서만 한다."""
import os
_d = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(_d, 'merge_smoke.py'), encoding='utf-8').read(); exec(_s[:_s.index('with sync_playwright() as p:')].replace('localhost:9000', 'localhost:' + os.environ.get('EMU_PORT', '9100')))
SHT = os.environ.get('SHOTS')
def shot(g, n):
    if SHT: g.wait_for_timeout(300); g.screenshot(path=f'{SHT}/p_{n}.png')
def pals(g):
    if g.is_visible('#shade'): g.click('#close')
    g.click('#menub'); g.click('#menu [data-m=pal]'); g.wait_for_selector('#palL')
SMALL = """()=>{const out=[];for(const b of document.querySelectorAll('#sheet button:not([hidden]),#sheet input,#sheet summary')){const r=b.getBoundingClientRect();if(r.width&&(r.height<47.5||r.width<40)&&b.id!=='close')out.push([b.id||b.className||b.textContent.slice(0,12),Math.round(r.width),Math.round(r.height)])}
for(const e of document.querySelectorAll('#sheet *'))if(e.childNodes.length&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(e).fontSize)<14)out.push(['글자',e.textContent.slice(0,12),getComputedStyle(e).fontSize]);const s=document.querySelector('#sheet');if(s.scrollWidth>s.clientWidth+1)out.push(['가로 넘침',s.scrollWidth,s.clientWidth]);return out}"""
P_ = "__ac2.pals.data()"
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in [(320, 568), (390, 844), (1280, 800)]:
        T = f'{w}x{h} '; c = ctx(b, w, h); g = page(c); g.evaluate("__ac2.guideTo('done')"); [g.click('#okb') for _ in [0] if g.is_visible('#okb')]
        g.click('#t-plaza'); g.click('#plseg [data-v=chat]'); g.wait_for_timeout(300); t = g.inner_text('#feed'); n = g.locator('#feed .msg.bot').count(); ck(T + '채팅에 봇 이야기, 모두 봇 표시', g.locator('#feed .msg').count() == n and g.locator('#feed .msg.bot small', has_text='봇').count() == n, t[:200]); shot(g, f'{w}_1chat')
        pals(g); ck(T + '처음부터 봇 친구 셋', g.locator('.palr .pv').count() == 3 and g.locator('.palr .pv .bt').count() == 3); q = g.evaluate(SMALL); ck(T + '친구 창 48px·14px·가로', not q, q); shot(g, f'{w}_2pals')
        s0 = snap(g)['rush']['sugar']; k0 = int(re.sub(r'\D', '', g.inner_text('#palT')) or 0) if g.is_visible('#palT') else 0; [g.click('#palT') for _ in [0] if k0]; ck(T + '도착한 응원 받기', snap(g)['rush']['sugar'] == s0 + k0 and not g.is_visible('#palT') and k0 <= 20, k0); s0 += k0; g.locator('[data-pc]').first.click(); ck(T + '응원하면 각설탕 4', snap(g)['rush']['sugar'] == s0 + 4 and g.locator('[data-pc]:disabled').count() == 1)
        g.locator('.palr .pv').first.click(); g.wait_for_selector('#pvG'); q = g.evaluate(SMALL); ck(T + '친구 보기 48px·14px·가로', not q, q); g.click('#pvG'); r = g.evaluate('__ac2.pals.guard()'); ck(T + '도움 개미', r and r['bot'] and r['role'] and r['nick'] and r['g'] <= 3, r); shot(g, f'{w}_3view'); g.click('#pvB'); ck(T + '목록에 도움 개미', '도움 개미:' in g.inner_text('.palg')); shot(g, f'{w}_4guard')
        g.locator('#sheet summary').click(); g.locator('[data-pb]').first.scroll_into_view_if_needed(); g.locator('[data-pb]').first.click(); ck(T + '봇 친구 더 맺기', g.evaluate(P_ + '.list.length') == 4)
        g.click('#close'); g.click('#plseg [data-v=board]'); g.wait_for_timeout(300); ck(T + '게시판 봇 글', g.locator('#blist .post').count() >= 8 and g.locator('#blist .post .bt').count() == g.locator('#blist .post').count()); shot(g, f'{w}_5board')
        for i in range(g.locator('#blist .post').count()):
            if int(g.locator('#blist .post').nth(i).locator('.cmb b').inner_text()) >= 3: g.locator('#blist .post').nth(i).locator('h4').click(); break
        ck(T + '글 안에서 봇끼리 대화', g.locator('.com').count() >= 3 and g.locator('.com .bt').count() == g.locator('.com').count()); shot(g, f'{w}_6thread'); g.click('#close')
        ck(T + '오류 없음', not g.errs, g.errs)
        if w == 390:
            g.click('#plseg [data-v=chat]'); g.fill('#chatin', '안녕하세요 처음 왔어요'); g.click('#send'); g.click('#agY'); n0 = g.locator('#feed .msg.bot').count(); g.wait_for_function("n=>document.querySelectorAll('#feed .msg.bot').length>n", arg=n0, timeout=9000); ck('내 말에 봇이 답함', True); shot(g, '7reply')
            g.evaluate("__ac2.rush.data.stage=14;__ac2.botTick();__ac2.rush.data.stage=15;__ac2.botTick()"); g.wait_for_function("[...document.querySelectorAll('#feed .msg.bot')].some(e=>e.innerText.includes('스테이지 15'))", timeout=9000); ck('스테이지 15 축하', True)
            g.locator('#feed .msg.bot button').last.click(); ck('봇을 누르면 사람이 아니라고 알려 줌', '사람이 아니라' in g.inner_text('#sheet')); g.click('#close')
            g.click('#menub'); g.click('#menu [data-m=gear]'); g.click('#optabs [data-st=noti]'); g.click('#botB'); ck('봇 이야기 숨기기', '숨김' in g.inner_text('#botB') and g.locator('#feed .msg.bot').count() == 0); g.click('#close'); g.click('#plseg [data-v=board]'); g.wait_for_timeout(200); ck('숨기면 게시판에도 봇 글 없음', g.locator('#blist .post').count() == 0); g.reload(); g.wait_for_function('window.__ac2'); g.wait_for_timeout(600); ck('친구·도움 개미가 남아 있음', g.evaluate(P_ + '.list.length') == 4 and g.evaluate('!!__ac2.pals.guard()'))
            g.evaluate("(()=>{const p=__ac2.pals.data();p.wk.base=0;const a=__ac2.snap().acc.den;})()"); g.evaluate("document.documentElement.style.fontSize='200%'"); pals(g); q = [x for x in g.evaluate(SMALL) if x[0] == '가로 넘침']; ck('글자 200%에서 가로 넘침 없음', not q, q); shot(g, '8big')
        c.close()
    if EMU:
        api('_reset'); A = ctx(b, 390, 844, 'uidA'); B = ctx(b, 390, 844, 'uidB'); g = page(A, ''); k = page(B, '')
        for i, q in enumerate((g, k)): q.wait_for_function("__ac2.snap().net==='online'", timeout=20000); q.evaluate("__ac2.guideTo('done')"); [q.click('#okb') for _ in [0] if q.is_visible('#okb')]; q.evaluate("n=>{__ac2.dev||0}", i)
        dump = lambda: json.loads(api('_dump')); ck('켜기 전에는 공개하지 않음', not any(r.startswith('ac2m-pal') for r in dump()['data'].get('rooms', {})))
        pals(k); k.click('#palM'); k.wait_for_function("document.querySelector('#palM').textContent.includes('-')"); code = re.search(r'[A-Z2-9]{4}-[A-Z2-9]{4}', k.inner_text('#palM'))[0]; row = [list(v['users'].values())[0] for r, v in dump()['data']['rooms'].items() if r.startswith('ac2m-pal')]; ck('코드를 만들면 모습 한 줄만 올라감', len(row) == 1 and set(row[0]) == {'nick', 'pts', 'title', 'lk', 'gr', 'ts'}, row); shot(k, 'n1code')
        pals(g); g.fill('#palI', 'zzzz-zzzz'); g.evaluate('__ac2.pals.sync(true)'); g.wait_for_timeout(500); ck('적는 중에는 창이 다시 그려지지 않음', g.input_value('#palI') == 'zzzz-zzzz'); g.click('#palF button'); g.wait_for_function("document.querySelector('#toast').innerText.includes('찾지 못했')"); ck('없는 코드', True)
        g.fill('#palI', code.lower()); g.click('#palF button'); g.wait_for_timeout(700); g.click('#agY'); g.wait_for_function("Object.keys(__ac2.pals.data().out).length===1", timeout=9000); pals(g); ck('코드로 요청', '답을 기다리는 중' in g.inner_text('#palL')); shot(g, 'n2out')
        k.wait_for_selector('[data-py]', timeout=9000); shot(k, 'n3req'); k.click('[data-py]'); k.wait_for_function(P_ + ".list.some(q=>!q.bot&&q.ok)", timeout=9000); g.evaluate('__ac2.pals.sync(true)'); g.wait_for_function(P_ + ".list.some(q=>q.u==='uidB'&&q.ok)", timeout=9000); ck('서로 친구', True)
        g.evaluate("__ac2.rush.data.stage=21"); s0 = snap(k)['rush']['sugar']; pals(g); g.click('[data-pc=uidB]'); g.wait_for_timeout(500); k.evaluate('__ac2.pals.sync(true)'); k.wait_for_timeout(900); pals(k); shot(k, 'n5came'); w = int(re.sub(r'\D', '', k.inner_text('#palT'))); k.click('#palT'); ck('받은 응원', k.evaluate("__ac2.pals.data().got.from.includes('uidA')") and snap(k)['rush']['sugar'] == s0 + w and w % 4 == 0, [w, snap(k)['rush']['sugar'] - s0]); a = snap(k)['rush']['sugar']; k.evaluate('__ac2.pals.sync(true)'); k.wait_for_timeout(700); ck('같은 날 두 번 받지 않음', snap(k)['rush']['sugar'] == a and not k.is_visible('#palT'))
        k.click('#close') if k.is_visible('#close') else None; pals(k); k.click('[data-pv=uidA]'); shot(k, 'n4view'); ck('친구 모습', '러시 최고 스테이지' in k.inner_text('#sheet')); k.click('#pvK'); k.wait_for_timeout(500); ck('차단하면 친구에서도 빠짐', k.evaluate(P_ + ".list.every(q=>q.u!=='uidA')") and 'uidA' not in dump()['data'].get('fr', {}).get('uidB', {})); g.evaluate('__ac2.pals.sync(true)'); g.wait_for_timeout(700); ck('끊긴 친구는 응원·도움이 멈춤', g.evaluate(P_ + ".list.find(q=>q.u==='uidB').ok") == 0)
        # 차단한 사람의 새 요청은 보이지 않는다
        g.evaluate("__ac2.pals.data().list=__ac2.pals.data().list.filter(q=>q.bot);__ac2.pals.ask('uidB','비')"); g.wait_for_timeout(900); pals(k); ck('차단한 사람의 요청은 안 보임', k.locator('[data-py]').count() == 0)
        L = [x for x in dump()['log']['deny'] if 'read' in x or re.search('fr|pal', x.get('p', ''))]; ck('규칙에 막힌 쓰기 없음', not L, L[:2]); W = [x for x in dump()['data'].get('rooms', {}) if 'board' in x]; ck('봇은 서버에 쓰지 않음', not W and not any('bot' in json.dumps(v) for v in dump()['data'].get('fr', {}).values()), W); ck('오류 없음(서버)', not g.errs and not k.errs, g.errs + k.errs)
    b.close()
print('P E2E:', res[0], 'pass /', res[1], 'fail'); sys.exit(1 if res[1] else 0)
