"""러시 중간 미션·갈림길·새 덫 화면 시험. merge_smoke.py 의 준비 코드를 쓴다.  CHROME · FIXTURES · EMU · SHOTS"""
import os
_d = os.path.dirname(os.path.abspath(__file__)); _s = open(os.path.join(_d, 'merge_smoke.py'), encoding='utf-8').read(); exec(_s[:_s.index('with sync_playwright() as p:')])
D = '__ac2.rush.dev'; SHT = os.environ.get('SHOTS')
def shot(g, n):
    if SHT: g.screenshot(path=f'{SHT}/q_{n}.png')
def S(g, js): return g.evaluate(f"(()=>{{const D={D},S=D.S(),G=D.G,P=D.P,Q=D.quest;{js}}})()")
KS = ['lead', 'key', 'egg', 'free', 'plate', 'bomb', 'cart', 'duel', 'torch', 'chase', 'wire']
# 조종: 목표 쪽으로 가짜 손잡이를 민다. mode good 목표로 · still 가만히 · bad 실패하게
DRIVE = """([k,st,mode])=>new Promise(done=>{const D=__ac2.rush.dev,S=D.S(),G=D.G,P=D.P,Q=D.quest,J=Q.joy;S.stage=S.sel=st;D.startStage(st);G.qp={list:[],at:[],routes:[]};G.lvT=1e9;G.auto=false;P.inv=1e9;G.qLog=[];const t0=performance.now(),s0=G.sugar;let log=null,z=9,bar='',arrow=0;
 setTimeout(()=>{Q.start(k);if(mode==='bad'&&Q.on().bait)Q.on().bait.hp=4;if(mode!=='good')Q.on().left=Math.min(Q.on().left,mode==='bad'?6:7);if(k==='chase'&&mode==='good')G.auto=true;else J.on=true;J.dx=J.dy=0;const T0=G.t,H0=G.T;
 const h=setInterval(()=>{const q=Q.on();P.hp=D.G.dead?P.hp:1e9;G.lvT=1e9;z=Math.min(z,__rushState.zoom);if(!G.paused&&q&&!q.done&&q.goal&&mode==='good'){const g=q.goal,dx=g.x-P.x,dy=g.y-P.y,d=Math.hypot(dx,dy)||1,s=g.keep?(Math.abs(d-g.keep)<10?0:d>g.keep?1:-1):d<8?0:1;J.dx=dx/d*s;J.dy=dy/d*s}else J.dx=J.dy=0;if(q)bar=D.$('qbar').textContent;
  if(G.qLog.length||performance.now()-t0>45000){clearInterval(h);J.on=false;setTimeout(()=>done({r:G.qLog[0]||null,z,bar,left:!D.$('qbar').hidden,dT:+(G.T-H0).toFixed(1),dt:+(G.t-T0).toFixed(1),sug:G.sugar-s0,run:G.running,stuck:D.EN.a.filter(e=>!isFinite(e.x)||!isFinite(e.y)).length}),60)}},16)},700)})"""
SZ = [tuple(map(int, x.split('x'))) for x in os.environ.get('QS', '390x740,320x568,844x390').split(',')]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
    for w, h in SZ:
        c = ctx(b, w, h); g = page(c); g.set_default_timeout(50000); fresh(g); n = f'{w}x{h} '; g.click('#t-rush'); g.wait_for_timeout(300); S(g, "S.stage=S.sel=16;S.rec.runs=5;S.stat.pk=1;S.set.pick=1;S.set.spd=2;S.up={atk:200,hp:120,rate:40,crit:40,ult:20};S.ch={NVDA:9,'삼성전자':5,AAPL:3,TSLA:3};S.duo=['삼성전자','AAPL','TSLA'];S.lead='NVDA'")
        S(g, "__ac2.rush.show('prep')"); g.wait_for_timeout(300); t = g.inner_text('#rush #qPrev'); ck(n + '출격 화면: 이번 단계 미션 미리보기', '이번 단계 미션' in t and '갈림길' in t, t); q = box(g, 'R:#qPrev'); k = box(g, 'R:#goBtn'); ck(n + '미리보기 단추 48px·출격 단추 안 가림', q['h'] >= 48 and (q['b'] <= k['t'] + 1 or q['l'] >= k['r']) and q['t'] > 55 and k['b'] <= q['H'], [q, k]); shot(g, n.strip() + '_prep')
        g.click('#rush #qPrev'); g.wait_for_timeout(300); t = g.inner_text('#rush #askB'); ck(n + '미션 설명: 할 일·덤·실패해도 이어짐', '성공하면' in t and '실패해도' in t, t[:200]); shot(g, n.strip() + '_info'); g.click('#rush #askNo')
        S(g, "S.stage=S.sel=2;__ac2.rush.show('prep')"); g.wait_for_timeout(200); ck(n + '1~3단계는 미션 없음', S(g, "return !D.$('qPrev').textContent.includes('미션')")); S(g, "S.stage=S.sel=16")
        main = (w, h) == SZ[0]
        for k in KS:
            st = max(16, S(g, f"return D.QU.KIND['{k}'].from"))
            if SHT: g.evaluate("([k,st,m])=>{window.__done=null;(" + DRIVE + ")([k,st,m]).then(r=>window.__done=r)}", [k, st, 'good']); g.wait_for_timeout(2600); shot(g, n.strip() + '_' + k); g.wait_for_function('window.__done'); r = g.evaluate('window.__done')
            else: r = g.evaluate(DRIVE, [k, st, 'good'])
            ck(f'{n}{k}: 따라가면 성공·덤', r['r'] and r['r'][1] > 0 and r['sug'] >= 10, r); ck(f'{n}{k}: 넓은 화면·안내줄·끝나면 사라짐', r['z'] < .8 and len(r['bar']) > 4 and not r['left'], r); ck(f'{n}{k}: 미션 동안 보스 시각도 밀림', abs(r['dT'] - (r['r'] or [0, 0, 0])[2]) < .4, r)
            if main:
                r = g.evaluate(DRIVE, [k, st, 'still']); ck(f'{n}{k}: 가만히 있으면 제시간에 끝나고 단계는 이어짐', r['r'] and r['run'] and r['stuck'] == 0 and (r['r'][1] == 0 or k in ('egg', 'duel')), r)
                if k in ('egg', 'cart'): r = g.evaluate(DRIVE, [k, st, 'bad']); 
        # 화면 글자·겹침
        S(g, "D.startStage(16);G.qp={list:[],at:[],routes:[]};G.lvT=1e9;P.inv=1e9;Q.start('duel')"); g.wait_for_timeout(400); r = g.evaluate("(()=>{const R=document.querySelector('#rush').shadowRoot,q=R.querySelector('#qbar').getBoundingClientRect(),a=document.querySelector('#app').getBoundingClientRect(),o=['#pauseBtn','#hpB','#ultBtn'].map(s=>R.querySelector(s).getBoundingClientRect()),hit=o.some(x=>x.left<q.right&&x.right>q.left&&x.top<q.bottom&&x.bottom>q.top),t=getComputedStyle(R.querySelector('#qbT'));return {w:q.width,h:q.height,in:q.left>=a.left&&q.right<=a.right,hit,f:parseFloat(t.fontSize),pe:getComputedStyle(R.querySelector('#qbar')).pointerEvents}})()"); ck(n + '안내줄: 화면 안·단추와 안 겹침·14px 이상·손가락을 막지 않음', r['in'] and not r['hit'] and r['f'] >= 14 and r['pe'] == 'none' and r['h'] < 80, r)
        # 갈림길
        S(g, "Q.off();G.qp.routes=['safe','gold','elite'];S.set.pick=0;Q.route()"); g.wait_for_timeout(200); ck(n + '갈림길: 전투가 멈추고 세 길·좋은 점과 위험', S(g, "return G.paused&&G.phase==='route'") and g.inner_text('#rush #qrB').count('길') >= 3, g.inner_text('#rush #qroute')); shot(g, n.strip() + '_route')
        r = g.evaluate("[...document.querySelector('#rush').shadowRoot.querySelectorAll('#qrB button')].map(b=>{const q=b.getBoundingClientRect();return [q.height,q.width,b.scrollWidth<=b.clientWidth+1]})"); ck(n + '갈림길 단추 48px 이상·글자 안 잘림', all(x[0] >= 48 and x[2] for x in r), r); g.wait_for_timeout(300)
        q0 = S(g, 'return [G.GB,G.sugar]'); g.click('#rush [data-r=gold]'); g.wait_for_timeout(100); q1 = S(g, 'return [G.GB,G.sugar,G.paused,G.phase]'); ck(n + '보물 길: 골드 15%·각설탕 8·전투 이어짐', abs(q1[0] / q0[0] - 1.15) < .001 and q1[1] == q0[1] + 8 and not q1[2], [q0, q1])
        S(g, "S.set.pick=1;Q.route()"); g.wait_for_timeout(8200); ck(n + '자동 선택이면 7초 뒤 안전한 길', S(g, "return G.route==='safe'&&!G.paused"), S(g, 'return [G.route,G.phase]'))
        S(g, "P.inv=1e9;Q.route()"); g.wait_for_timeout(350); g.click('#rush [data-r=elite]'); g.wait_for_timeout(200); ck(n + '정예 길: 정예 셋', S(g, 'return D.EN.a.filter(e=>G.qEl&&G.qEl.includes(e.id)).length') == 3); lv0 = S(g, "const l=G.level;G.lvT=G.t;for(const e of D.EN.a)if(G.qEl.includes(e.id))e.hp=0,e.dead=true;return l"); g.wait_for_timeout(1500); ck(n + '정예를 다 잡으면 기술 카드', S(g, "return G.level") > lv0 or S(g, "return G.phase") == 'levelup', S(g, 'return [G.level,G.phase]'))
        if main:
            # 멈춤·부활·쓰러짐·던전·레이드·첫 안내·다시 시작
            S(g, "D.startStage(16);G.qp={list:[],at:[],routes:[]};G.lvT=1e9;P.inv=1e9;Q.start('torch')"); g.wait_for_timeout(500); g.click('#rush #pauseBtn'); a = S(g, 'return Q.on().left'); g.wait_for_timeout(500); ck('멈추면 미션 시간도 멈춤', S(g, 'return Q.on().left') == a); shot(g, 'pause'); g.click('#rush #pResume'); g.wait_for_timeout(300); ck('이어 하면 다시 흐름', S(g, 'return Q.on().left') < a)
            S(g, "G.rev=0;P.inv=0;P.shield=0;G.DM=1e9;Q.joy.on=false;G.auto=true;for(let i=0;i<9;i++){P.inv=0;P.shield=0;D.harm(50,'mob')}"); g.wait_for_function(D + ".G.phase==='result'", timeout=20000) ; ck('미션 중 쓰러지면 결과로, 안내줄 사라짐', S(g, "return D.$('qbar').hidden&&D.$('qroute').hidden&&!Q.on()"))
            S(g, "D.startStage(1,{dun:['mine',4]})"); g.wait_for_timeout(300); ck('던전에는 미션·갈림길 없음', S(g, 'return G.qp===null')); S(g, "D.startStage(1,{raid:1})"); g.wait_for_timeout(200); ck('레이드에는 미션 없음', S(g, 'return G.qp===null'))
            r = S(g, "S.stage=S.sel=30;D.startStage(30);return [G.qp.list.length,G.qp.routes.length,G.qT,G.qN]"); ck('30단계: 미션 셋과 갈림길', r[0] == 3 and r[1] >= 2 and r[2] == 0 and r[3] == 0, r)
            # 실제 흐름: 정해진 때에 시작, 두 번째 미션·갈림길까지 자동으로
            S(g, "S.stage=S.sel=16;S.set.pick=1;D.startStage(16);G.t=G.T*.17;G.evT=1e9;G.auto=true;G.lvT=1e9"); g.wait_for_function("!!" + D + ".quest.on()", timeout=9000); k0 = S(g, 'return [Q.on().k,G.qp.list[0]]'); ck('정해진 때에 첫 미션이 저절로 시작', k0[0] == k0[1], k0); S(g, 'Q.on().left=.1;Q.on().ob.forEach(o=>o.on=0)'); g.wait_for_function(D + ".G.phase==='route'", timeout=9000); ck('첫 미션 뒤 갈림길', True); g.wait_for_timeout(8000); ck('갈림길 뒤 전투 이어짐', S(g, "return !G.paused||G.phase==='levelup'"), S(g, 'return G.phase'))
            # 덫
            r = g.evaluate("""()=>new Promise(d=>{const D=__ac2.rush.dev,G=D.G,P=D.P,Q=D.quest;D.startStage(16);G.qp={list:[],at:[],routes:[]};G.lvT=1e9;G.auto=false;P.inv=1e9;D.OB.a.length=0;const o=D.spawnObj('gust',P.x,P.y);o.a=0;const x0=P.x,c=D.spawnObj('crack',P.x+200,P.y),s=D.spawnObj('spike',P.x-200,P.y);let up=0;setTimeout(()=>{const dx=P.x-x0;P.x=c.x;P.y=c.y;const h=setInterval(()=>{if(s.up)up=1},30);setTimeout(()=>{clearInterval(h);d({dx,broke:c.t>0,up})},2600)},900)})"""); ck('덫: 바람이 밀고, 금 간 바닥이 꺼지고, 가시가 솟음', r['dx'] > 15 and r['broke'] and r['up'], r); shot(g, 'trap')
        ck(n + '오류 없음', not g.errs, g.errs[:3]); c.close()
    b.close(); print('E2E:', res[0], 'pass /', res[1], 'fail')
