"""같은 난수·같은 시계로 두 판의 전투를 비교한다.  python3 tests/same_seed.py <이전 폴더> <새 폴더> [판 수]
이전 폴더의 rush.js 는 피해 숫자 흩뿌림(num 의 rnd(-8, 8))이 전투 난수를 쓰므로 그 자리만 0 으로 바꾼 사본을 쓴다. 소리는 끈다."""
import http.server,socketserver,threading,functools,json,sys
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d):
    s=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=d)); threading.Thread(target=s.serve_forever,daemon=True).start(); return s.server_address[1]
CLOCK='''(()=>{window.AudioContext=window.webkitAudioContext=undefined;let a=SEED>>>0;Math.random=()=>{if(window.__L)__L.push(new Error().stack.split('\\n').slice(2,6).map(x=>x.trim().replace(/https?:\\S+\\/(\\w+\\.js)\\S*?:(\\d+):(\\d+)/,'$1:$2:$3').replace('at ','')).join(' < '));a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};window.__seed=v=>{a=v>>>0};let t=1000,q=[],id=0;performance.now=()=>t;window.requestAnimationFrame=f=>{q.push(f);return ++id};window.setInterval=()=>0;const D0=1798174800000;Date.now=()=>D0+t;window.__tick=(n,ms)=>{for(let i=0;i<n;i++){t+=ms;const c=q;q=[];for(const f of c)f(t)}}})()'''
RUN='''([st,seed])=>{const D=__ac2.rush.dev,S=D.S(),G=D.G;S.stage=S.sel=st;S.up={atk:st*4,hp:st*4};S.set.pick=0;S.set.spd=1;S.set.loop=0;S.stat.pk=1;S.rec.runs=3;D.frame.skip=true;__seed(seed);D.startStage(st);const out=[];for(let i=0;i<9000;i++){__tick(1,20);if(G.phase==='levelup'){D.$('cards').children[0].click()}if(G.phase==='roulette'){const b=D.$('roulBtn');if(!b.disabled)b.click()}if(i%500===0)out.push([+G.t.toFixed(4),G.kills,Math.round(G.dmgSum),+G.gold.toFixed(3),G.sugar,+D.P.hp.toFixed(3),Math.round(G.taken),G.level,+G.xp.toFixed(3)]);if(G.phase==='result')break}out.push([+G.t.toFixed(4),G.kills,Math.round(G.dmgSum),+G.gold.toFixed(3),G.sugar,+D.P.hp.toFixed(3),Math.round(G.taken),G.level,Object.entries(G.up).join()]);return JSON.stringify([G.phase,G.win,out])}'''
A,B=serve(sys.argv[1]),serve(sys.argv[2]); same=diff=0
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
    for st,seed in ([(1,11),(3,5),(6,77),(9,3),(13,42),(16,8),(21,19),(26,1)][:int(sys.argv[3]) if len(sys.argv)>3 else 8]):
        R=[]
        for port in (A,B):
            c=b.new_context(viewport={'width':360,'height':640},device_scale_factor=1); c.add_init_script(CLOCK.replace('SEED',str(seed))); c.route('**/*',lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort()); g=c.new_page(); g.goto(f'http://127.0.0.1:{port}/ant2/merge.html?offline=1'); g.wait_for_timeout(900); g.evaluate("document.querySelector('#okb')?.click();__ac2.guideTo&&__ac2.guideTo('done');__ac2.tab('rush');__tick(3,20)"); R.append(g.evaluate(RUN,[st,seed])); c.close()
        ok=R[0]==R[1]; same+=ok; diff+=not ok; x=json.loads(R[1]); print(st,'같음' if ok else '다름',x[0],x[1],x[2][-1][:4],'' if ok else [(i,u,v) for i,(u,v) in enumerate(zip(json.loads(R[0])[2],x[2])) if u!=v][:1],flush=True)
    b.close()
print('같음',same,'다름',diff)
