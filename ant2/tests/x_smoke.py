"""아무 단추나 누르는 사람 시험: 처음 온 사람이 길잡이를 따르다 말다 해도 멈추거나 막히지 않는지. CHROME · FIXTURES · SEED · STEPS"""
import os, random, sys
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'merge_smoke.py'), encoding='utf-8').read(); exec(src[:src.index('OLD = {')])
SEED = int(os.environ.get('SEED', '1')); STEPS = int(os.environ.get('STEPS', '260')); rnd = random.Random(SEED)
BAD = '삭제|초기화|내보내|가져오|본편|신고|처음부터|끄고|길잡이 끄|모두 지|새로 시작|다시 시작|차단|이어하기|코드|안내 그만'
LIST = """bad=>{const o=[],R=document.querySelector('#rush').shadowRoot,B=new RegExp(bad),add=(e,sh)=>{const r=e.getBoundingClientRect();if(r.width<6||r.height<6||e.disabled||B.test(e.textContent+(e.getAttribute('aria-label')||''))||e.closest('a')||e.id==='readonly')return;const x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)return;const t=sh?R.elementFromPoint(x,y):document.elementFromPoint(x,y);if(!t||!(e===t||e.contains(t)))return;if(sh){const h=document.elementFromPoint(x,y);if(!h||h.id!=='rush')return}o.push([x,y,(sh?'R:':'')+(e.id||e.dataset.a||e.dataset.k||e.dataset.v||e.className||e.textContent.trim().slice(0,12))])};document.querySelectorAll('button').forEach(e=>add(e,0));R.querySelectorAll('button').forEach(e=>add(e,1));return o}"""
ST = """()=>{const D=__ac2.rush.dev,G=D.G,v=i=>!D.$(i).hidden,p=__ac2.path,q=p&&p.now(),b=__ac2.rush.mode()==='battle';return {b,ph:G.phase,pa:!!G.paused,t:G.t,over:['pause','levelup','gp','rev','roul','result','pull','ask','gft','lvc'].some(v),q:q?q.id:'',on:p?p.on():false,tg:!!(p&&p.target()),shade:!document.querySelector('#shade').hidden,oops:!!document.querySelector('#oops')}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']); c = b.new_context(viewport={'width': 390, 'height': 780}, has_touch=False)
    def r(x):
        u = x.request.url.split('?')[0]
        for n in ['data', 'charts', 'stocks']:
            if u.endswith(f':{P}/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
        x.continue_() if '127.0.0.1' in u else x.abort()
    c.route('**/*', r); g = page(c); g.set_default_timeout(20000); log = []; frozen = 0; lost = 0; seen = []; maxlost = 0; maxfr = 0; quits = 0
    for i in range(STEPS):
        s = g.evaluate(ST)
        if s['oops']: ck('오류 화면이 뜨지 않음', False, (log[-6:], g.errs[:2])); break
        if s['q'] and (not seen or seen[-1] != s['q']): seen.append(s['q'])
        # 판은 빨리 끝낸다: 대부분 이기고 가끔 진다
        if s['b'] and s['ph'] in ('play', 'fever') and rnd.random() < .5: g.evaluate("w=>{const D=__ac2.rush.dev,G=D.G;if(G.running&&!G.ending&&!G.paused){if(w){G.win=true;G.ending={t:.2,win:true}}else{G.rev=0;D.P.inv=0;D.P.shield=0;D.P.hp=1;D.harm(1e9,'mob')}}}", rnd.random() < .8)
        f = s['b'] and s['pa'] and not s['over'] and not s['shade'] and s['ph'] in ('paused', 'levelup', 'revive'); frozen = frozen + 1 if f else 0; maxfr = max(maxfr, frozen)
        n = s['on'] and s['q'] and not s['b'] and not s['shade'] and not s['tg']; lost = lost + 1 if n else 0; maxlost = max(maxlost, lost)
        L = g.evaluate(LIST, BAD); go = [q for q in L if q[2] in ('pqG', 'pgo', 'gob', 'okb')]
        if s['b'] and rnd.random() < .35: L = [q for q in L if q[2] in ('R:pauseBtn', 'R:pQuit', 'R:pResume', 'R:homeBtn', 'R:retryBtn')] or L
        if rnd.random() < .45 and s['on'] and not s['b']:
            t = g.evaluate("()=>{const t=__ac2.path&&__ac2.path.target();if(!t)return null;const r=t.e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2,'손가락:'+(t.e.id||t.e.dataset.a||t.e.dataset.c||'')]}"); L = [t] if t else go or L
        elif go and rnd.random() < .25: L = go
        if L: q = rnd.choice(L); log.append(q[2]); quits += q[2] == 'R:pQuit'; g.mouse.click(q[0], q[1])
        elif rnd.random() < .5: g.keyboard.press('Escape'); log.append('Esc')
        g.wait_for_timeout(rnd.choice([120, 200, 420]))
    print('   지나온 퀘스트', len(seen), ' '.join(seen)); print('   그만두기', quits, '· 멈춤 이어짐', maxfr, '· 손가락 없음 이어짐', maxlost, '· 마지막', log[-8:])
    ck('전투가 멈춘 채 남지 않음', maxfr < 12, (maxfr, log[-14:])); ck('손가락이 오래 사라지지 않음', maxlost < 60, (maxlost, log[-14:])); ck('퀘스트가 앞으로 나아감', len(seen) >= 4, seen); ck('스크립트 오류 없음', not g.errs, g.errs[:3]); SH and g.screenshot(path=f'{SH}/x_last.png'); b.close()
print('X E2E:', res); sys.exit(1 if res[1] else 0)
