"""앱 아이콘 만들기: 게임 안의 개미 그림을 그대로 크게 그려 PNG 로 저장한다. python3 tools/ant2_icons.py"""
import base64, functools, http.server, os, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = """([n,mask,small])=>{const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),z=n/512;g.scale(z,z);
 if(!mask){g.beginPath();g.roundRect(0,0,512,512,small?96:116);g.clip()}
 const s=g.createLinearGradient(0,0,0,512);s.addColorStop(0,'#ffe9b8');s.addColorStop(1,'#ffc65a');g.fillStyle=s;g.fillRect(0,0,512,512);
 g.fillStyle='#fff3d2';for(let i=0;i<12;i++){g.save();g.translate(256,250);g.rotate(i*Math.PI/6);g.beginPath();g.moveTo(0,0);g.lineTo(-34,-420);g.lineTo(34,-420);g.fill();g.restore()}
 g.fillStyle='#8fcf6f';g.beginPath();g.ellipse(256,520,360,130,0,0,7);g.fill();g.strokeStyle='#4f8a3a';g.lineWidth=8;g.stroke();
 const k=__ac2.rush.kit,q=mask?.74:.94;g.translate(256,mask?262:268);g.scale(q,q);g.save();g.scale(7.6,7.6);g.lineCap=g.lineJoin='round';
 const u=__ac2.rush.icon('me:',Math.round(420*Math.max(1,z)));g.drawImage(u,-29,-30,58,58);g.restore();
 g.setTransform(z,0,0,z,0,0);g.fillStyle='#7cc25c';g.strokeStyle='#4f8a3a';g.lineWidth=8;g.beginPath();g.ellipse(230,mask?566:612,430,150,0,0,7);g.fill();g.stroke();return c.toDataURL('image/png')}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--no-sandbox']); g = b.new_page(); g.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
    g.goto(f'http://127.0.0.1:{srv.server_address[1]}/ant2/merge.html?offline=1'); g.wait_for_function('window.__ac2'); g.wait_for_timeout(500)
    os.makedirs(ROOT + '/ant2/icons', exist_ok=True)
    for f, n, m, s in [('icon-192', 192, 0, 0), ('icon-512', 512, 0, 0), ('maskable-512', 512, 1, 0), ('apple-touch-180', 180, 1, 0), ('favicon-48', 48, 0, 1)]:
        d = g.evaluate(JS, [n, m, s]); open(f'{ROOT}/ant2/icons/{f}.png', 'wb').write(base64.b64decode(d.split(',')[1])); print(f, os.path.getsize(f'{ROOT}/ant2/icons/{f}.png'))
    b.close()
