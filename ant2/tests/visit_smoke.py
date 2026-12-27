"""방문 기록이 실제 보안 규칙 아래에서 쌓이는지(모의 서버)"""
import os
_s = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'merge_smoke.py'), encoding='utf-8').read(); exec(_s[:_s.index('OLD = {')])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox'])
    if EMU:
        api('_reset'); on = lambda k: k.wait_for_function("__ac2.snap().net==='online'", timeout=20000)
        def rows(): d = json.loads(api('_dump')); return list(d['data'].get('visits', {}).values()), d['log']['deny']
        c = ctx(b, 390, 780, 'uidV1'); g = page(c, ''); on(g); fresh(g); g.wait_for_timeout(1500); R, deny = rows(); bad = [x['p'] for x in deny if 'visit' in x['p']]
        ck('들어오면 방문 한 줄이 생긴다', len(R) == 1 and R[0]['off'] >= R[0]['on'] > 0 and R[0]['rm'].startswith('ac2:'), (R, bad)); ck('방문 기록이 거절되지 않는다', not bad, bad)
        off = R[0]['off']; g.evaluate("(()=>{__ac2.rush.data.stage=6})()"); g.wait_for_timeout(64000); R, deny = rows(); ck('1분마다 마지막 시각과 진행이 새로 적힌다', len(R) == 1 and R[0]['off'] > off + 40000, R)
        q = g.evaluate("async r=>{const n=[...performance.getEntriesByType('resource')].map(r=>r.name).find(n=>n.includes('/shared/progress.js')),I=await import(n);return I.open(r)}", R[0]['rm']); ck('적힌 진행을 풀면 러시 6단계', q.get('st') == 6, q)
        c.close(); g = None; time.sleep(1.5); R, deny = rows(); ck('나가면 나간 시각이 남고 줄은 하나', len(R) == 1 and not [x for x in deny if 'visit' in x['p']], (R, deny[:3]))
    b.close()
