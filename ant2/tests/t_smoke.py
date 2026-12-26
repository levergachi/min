"""이야기·맵 화면 검사. 사용: python3 tests/s_smoke.py [fast]   (가짜 시세: /home/claude/build/web1)
빠른 시계로 이야기마다 한 판을 끝까지 돌리고(무적), 보스 자리·사건·규칙이 나오는지와 오류 0건을 본다."""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); FX = '/home/claude/build/web1'; ok = bad = 0
def ck(n, v, x=''):
    global ok, bad
    if v: ok += 1
    else: bad += 1; print('✗', n, x, flush=True)
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start(); PORT = srv.server_address[1]
CLOCK = '''(()=>{const AN={cancel(){},finish(){},finished:Promise.resolve()};Element.prototype.animate=()=>AN;Element.prototype.getAnimations=()=>[];window.AudioContext=window.webkitAudioContext=undefined;let a=7;Math.random=()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};let t=1000,q=[],id=0;performance.now=()=>t;window.requestAnimationFrame=f=>{q.push(f);return ++id};const D0=1798174800000;Date.now=()=>D0+t;window.__tick=(n,ms)=>{for(let i=0;i<n;i++){t+=ms;const c=q;q=[];for(const f of c)f(t)}}})()'''
def page(b, w, h, fast=False, rm=False):
    c = b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, reduced_motion='reduce' if rm else 'no-preference')
    if fast: c.add_init_script(CLOCK)
    def r(x):
        u = x.request.url.split('?')[0]
        for n in ['data', 'charts', 'stocks']:
            if u.endswith(f'/{n}.json'): return x.fulfill(path=f'{FX}/{n}.json', content_type='application/json')
        x.continue_() if '127.0.0.1' in u else x.abort()
    c.route('**/*', r); g = c.new_page(); g.errs = []; g.on('pageerror', lambda e: g.errs.append(str(e)[:200])); g.goto(f'http://127.0.0.1:{PORT}/ant2/merge.html?offline=1'); g.wait_for_timeout(1500)
    g.evaluate("()=>{__ac2.guideTo('done');document.querySelector('#okb')?.click();__ac2.tab('rush')}"); g.evaluate("window.__tick&&__tick(5,20)"); g.wait_for_timeout(300); return g
RUN = '''s=>{const D=__ac2.rush.dev,S=D.S(),G=D.G;S.set.pick=1;S.set.auto=1;S.set.spd=1;S.set.loop=0;S.stat.pk=1;D.frame.skip=true;S.stage=Math.max(s,S.stage);S.sel=s;const lv=Math.round(s*2.8+4);S.up={atk:Math.round((lv+14+Math.min(60,s*2))*(1.6+s/11)*(s%10?1:2.5)),hp:lv,rate:40,crit:40,gold:20,ult:40};
 D.startStage(s);const o={k:G.tale.k,fin:G.tale.fin,map:__rushState.map,packs:0,boss:new Set(),bossN:0,rule:G.tale.rule,rl:0,tw:0,slp:!!G.slp,say:new Set(),caps:0};let lastB=null,pk=null;
 for(let i=0;i<40000;i++){D.P.inv=Math.max(D.P.inv,.2);__tick(1,20);if(G.boss&&G.boss!==lastB){lastB=G.boss;o.bossN++;o.boss.add(G.boss.boss)}if(G.pk&&G.pk!==pk){pk=G.pk;o.packs++;o.caps=Math.max(o.caps,pk.n)}if(G.rl)o.rl=1;if(G.tw)o.tw=1;const t=D.$('tale');if(!t.hidden)o.say.add(t.textContent);if(G.phase==='roulette'){const b=D.$('roulBtn');if(!b.disabled)b.click()}if(G.phase==='result')break}
 return {...o,say:[...o.say],boss:o.boss.size,win:G.win&&!G.dead,t:Math.round(G.t),T:Math.round(G.T),bar:D.$('bossBar').hidden}}'''
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    # 1. 출격 화면 미리보기
    for w, h in [(390, 780), (320, 568), (360, 640)]:
        g = page(b, w, h); g.evaluate("()=>{const S=__ac2.rush.dev.S();S.stage=62}")
        for s in [1, 16, 20, 47]:
            r = g.evaluate("""s=>{const D=__ac2.rush.dev,S=D.S();S.sel=s>1?s-1:3;D.$('goR').click();S.sel=s>1?s-1:2;D.$(s>1?'goR':'goL').click();const q=D.$('qPrev'),R=q.getBoundingClientRect(),go=D.$('goBtn').getBoundingClientRect(),n=D.TL.story(s);return {t:q.textContent,n:n.n,p:n.p,sel:S.sel,hid:q.hidden,l:R.left,r:R.right,ov:q.scrollWidth-q.clientWidth,go:go.bottom,goh:go.height,fs:Math.min(...[...q.querySelectorAll('*')].map(e=>parseFloat(getComputedStyle(e).fontSize))),map:D.THEMES[D.MP.idx(n.map)].n,gn:D.$('goN').textContent}}""", s)
            ck(f'{w} 미리보기 {s}', r['sel'] == s and '이번 판' in r['t'] and r['n'] in r['t'] and r['p'] in r['t'] and not r['hid'] and r['l'] >= 0 and r['r'] <= w and r['ov'] <= 1 and r['go'] <= h and r['goh'] >= 44 and r['fs'] >= 14 and r['map'] in r['gn'], r)
        g.evaluate("__ac2.rush.dev.$('qPrev').click()"); ck(f'{w} 설명 창', g.evaluate("()=>{const t=__ac2.rush.dev.$('app').textContent;return t.includes(__ac2.rush.dev.TL.story(47).p)}")); ck('오류', not g.errs, g.errs); g.context.close()
    # 2. 이야기마다 한 판 끝까지
    g = page(b, 390, 640, True); g.set_default_timeout(0); seen = {}; t0 = time.time()
    pick = g.evaluate("()=>{const D=__ac2.rush.dev,o=[],k={};for(let s=1;s<62;s++){const q=D.TL.story(s);if(!k[q.k]){k[q.k]=1;o.push(s)}}return o}")
    if len(sys.argv) > 1: pick = [1, 2, 6, 9]
    for s in pick:
        r = g.evaluate(RUN, s); seen[r['k']] = r; f = r['fin']; ck(f"{s} {r['k']} 끝까지", r['win'] and not g.errs and r['bar'], (r, g.errs))
        ck(f"{s} 보스 자리", {'siege': r['bossN'] <= 2, 'horde': r['caps'] == 10, 'rush': r['bossN'] >= 3 and r['boss'] >= 3, 'evo': r['bossN'] >= 3, 'twin': r['tw'] == 1, 'hunt': r['bossN'] in (2, 3) and r['boss'] == 1, 'sleep': r['slp']}.get(f, r['bossN'] >= 1), r)
        ck(f"{s} 규칙·한 줄", (r['rule'] in ('none', 'bell', 'lift') or r['rl']) and len(r['say']) >= 2, r)
        print(s, r['k'], r['map'], r['t'], '초', 'ok' if r['win'] else 'X', flush=True)
    # 3. 다른 놀이는 그대로
    r = g.evaluate("()=>{const D=__ac2.rush.dev,G=D.G,o={};D.startStage(1,{raid:1});for(let i=0;i<150;i++)D.step(.02);o.raid=[!!G.tale,!!G.boss,__rushState.map,G.t,G.paused,G.phase];__ac2.tab('rush');D.startStage(1,{dun:['mine',1]});__tick(200,20);o.dun=[!!G.tale,G.dun&&G.dun.room,__rushState.map];__ac2.rush.show('prep');__tick(20,20);o.prep=[!!G.tale,G.phase];return o}")
    ck('레이드·던전·준비 화면에는 이야기가 없다', not r['raid'][0] and r['raid'][1] and not r['dun'][0] and r['dun'][2] == 'gold' and not r['prep'][0], r); ck('오류', not g.errs, g.errs); g.context.close()
    # 4. 움직임 줄이기에서도 그려진다
    g = page(b, 320, 568, rm=True); g.evaluate("()=>{const S=__ac2.rush.dev.S();S.stage=62;S.stat.pk=1}")
    for s in [4, 8, 16, 22, 25, 26, 33, 38]:
        r = g.evaluate("s=>{const D=__ac2.rush.dev,G=D.G;D.startStage(s);G.T=200;G.t=60;G.bt=[199];for(let i=0;i<500&&!G.paused;i++){D.P.inv=1;D.step(.02)}return 1}", s); g.wait_for_timeout(250)
        q = g.evaluate("()=>{const t=__ac2.rush.dev.$('tale'),r=t.getBoundingClientRect();return t.hidden||(r.left>=0&&r.right<=320&&parseFloat(getComputedStyle(t).fontSize)>=14)}"); ck(f'320 이야기 줄 {s}', q)
    ck('오류', not g.errs, g.errs); b.close()
print(f'통과 {ok} · 실패 {bad}'); sys.exit(1 if bad else 0)
