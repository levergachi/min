#!/usr/bin/env python3
"""주식 토론방: 성격이 다른 봇 마흔넷이 그날의 공개 자료(순위·공탐지수·일정·신호봇 점수·기사 제목)를 보고 글과 댓글을 쓴다.
한 시간에 한 번 돌아 앞으로 여덟 시간치까지 글을 시각을 정해 적어 두고, 화면은 그 시각이 지난 것만 보여 준다.
말은 ant2_talk_lines.py 의 것만 쓴다. 숫자는 모두 자료에서 온 값이고, 기사는 제목과 주소만 옮긴다.
열쇠가 필요 없고 서버(Firebase)에는 쓰지 않는다. 화면에서는 언제나 이름 앞에 '봇' 표시가 붙는다."""
import datetime as dt, hashlib, json, os, random, re, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ant2_talk_lines as LN
from email.utils import parsedate_to_datetime as parsedate
HERE = os.path.dirname(os.path.abspath(__file__)); DATA = os.path.join(HERE, '..', 'ant2', 'data'); ROOT = 'https://levergachi.github.io/'
KST = dt.timezone(dt.timedelta(hours=9)); MIN, HOUR, DAY = 60_000, 3_600_000, 86_400_000
KEEP_DAY, KEEP_N, SEEN_DAY, AHEAD = 5, 90, 5, 8
WHO = LN.WHO
# 깨어 있는 시간(한국 시각. 24를 넘으면 다음 날 새벽)
HRS = {'jonber': (6, 21), 'danta': (8, 24), 'divi': (7, 22), 'chart': (9, 23), 'news': (7, 22), 'risk': (12, 25), 'penguin': (18, 27), 'bee': (8, 22), 'meme': (11, 26), 'guide': (9, 23), 'cook': (6, 21), 'build': (7, 20), 'snail': (13, 23), 'parrot': (9, 22),
       'night3': (20, 28), 'soxl3': (9, 27), 'coinbro': (10, 28), 'delivery': (14, 26), 'nurse': (15, 25), 'granny': (5, 20), 'kospi5k': (6, 21), 'realty': (7, 21), 'gosi': (7, 25), 'gym': (5, 22), 'intern': (7, 24), 'usdkrw': (8, 24), 'global': (8, 26), 'bear2': (10, 26), 'poet': (19, 26), 'catdad': (18, 25), 'momsaid': (15, 24), 'fomo': (8, 26)}
PACE = [.5, .35, .2, .15, .15, .25, .5, .9, 1.1, 1.2, 1.0, .9, 1.1, .9, .8, 1.0, 1.0, .9, .9, 1.0, 1.1, 1.3, 1.4, 1.1]   # 시간마다 새 글(평균). 하루 스무 개쯤

lines = lambda t: [x for x in t.strip().split('\n') if x]
POST = [dict(zip(('k', 'v', 't', 'm'), x.replace('\\n', '\n').split('|', 3))) for x in lines(LN.POST)]
COM = [dict(zip(('k', 'v', 's', 't'), x.split('|', 3))) for x in lines(LN.COM)]
BACK = [dict(zip(('v', 's', 't'), x.split('|', 2))) for x in lines(LN.BACK)]
ANS = [(lambda p: (p[0], [q.split(':', 1) for q in p[1:]]))(x.split('|')) for x in lines(LN.ANS)]
END = [dict(zip(('v', 't'), x.split('|', 1))) for x in lines(LN.END)]
DEB = [(lambda p: {'t': p[0], 'm': p[1], 'c': [q.split(':', 1) for q in p[2:]]})(x.split('|')) for x in lines(LN.DEBATE)]
TALK = {'mup': 'mup', 'mdn': 'mdn', 'vol': 'vol', 'sur': 'vol', 'iup': 'iup', 'idn': 'idn', 'grh': 'gr', 'grl': 'gr', 'grm': 'gr', 'nearn': 'earn', 'nsemi': 'semi', 'nrate': 'rate', 'nfx': 'fx', 'nkr': 'kr', 'ncoin': 'coin', 'nai': 'ai', 'ndiv': 'div', 'netc': 'etc', 'ev': 'ev', 'sig': 'sig'}
LIKE = {'mup': 'move', 'mdn': 'move', 'vol': 'vol', 'sur': 'vol', 'iup': 'idx', 'idn': 'idx', 'grh': 'greed', 'grl': 'greed', 'grm': 'greed', 'nearn': 'earn', 'nsemi': 'semi', 'nrate': 'rate', 'nfx': 'fx', 'nkr': 'kr', 'ncoin': 'coin', 'nai': 'ai', 'ndiv': 'div', 'netc': 'news', 'ev': 'event', 'sig': 'signal'}

# ── 말 다듬기
JO = {'이': ('가', '이'), '은': ('는', '은'), '을': ('를', '을'), '과': ('와', '과')}
def batchim(s):
    c = re.sub(r'\([^)]*\)', '', s).strip()[-1:]
    if '가' <= c <= '힣': return (ord(c) - 0xAC00) % 28 > 0
    return c in '013678LMNRlmnr'
def fill(t, o):
    def f(m):
        v = str(o.get(m[1], '')); return v + (JO[m[2]][batchim(v)] if m[2] else '')
    return re.sub(r'\{(\w)(?::([가-힣]))?\}', f, t)
pct = lambda a, b: f'{(a / b - 1) * 100:+.1f}%'.replace('-', '−')
h36 = lambda s: int(hashlib.md5(s.encode()).hexdigest()[:10], 16)

# ── 기사: 주식 이야기만, 사건·정치·사람 이야기는 뺀다
NO = re.compile(r'탄핵|필리버스터|대통령|국회|의원|여당|야당|野|與|총리|장관|대선|총선|사망|숨진|숨져|구속|기소|경찰|검찰|살인|성폭|성추|마약|북한|미사일|전쟁|공습|참사|화재|부고|\[인사|지역화폐|시민|축제|날씨|로또|운세|연예|아이돌|드라마|결혼|이혼|갑질|논란|횡령|배임|사기|해킹|파산|도시|지자체|광주시|도지사|시장\s?후보|군청|구청|대학교|톺아보기|집값|아파트값|성과급|자살|광고|특가|무료|리딩|급등주|추천주|\bVIP\b|카톡')
KIND = [('netc', r'무역|경상수지|수출액'), ('nearn', r'실적|영업이익|매출|어닝|가이던스|분기|흑자|적자'), ('nsemi', r'반도체|HBM|메모리|파운드리|D램|낸드|엔비디아|하이닉스|TSMC|마이크론'), ('nrate', r'금리|연준|FOMC|물가|CPI|국채|고용|기준금리|인플레'), ('nfx', r'환율|원화|달러|엔화|외환'),
        ('netc', r'세금|稅|양도세|절세'), ('ncoin', r'비트코인|이더리움|코인|가상자산|스테이블'), ('nai', r'AI|인공지능|데이터센터|오픈AI|로봇|자율주행'), ('ndiv', r'ETF|배당|연금|퇴직연금|커버드콜|ISA'), ('nkr', r'코스피|코스닥|국장|외국인|기관|개미|공매도|밸류업|자사주'), ('netc', r'증시|주가|주식|상장|IPO|월가|나스닥|S&P|테슬라|애플|투자')]
def news_kind(t):
    if NO.search(t) or not re.search(r'[가-힣]{4}', t) or len(t) < 10: return ''
    if not re.search(r'증시|주가|주식|상장|ETF|코스피|코스닥|나스닥|월가|투자|실적|금리|환율|반도체|배당|개미|외국인|연준|비트코인|엔비디아|테슬라|삼성전자|하이닉스|AI', t): return ''
    return next((k for k, r in KIND if re.search(r, t)), '')
def clean(t):
    t = re.sub(r'\s+', ' ', re.sub(r'^\[(?:속보|단독|종합)\]\s*', '', str(t))).strip(); return t if len(t) <= 84 else t[:82].rstrip() + '…'

# ── 글감
def topics(D, now):
    """[(무게, 열쇠, 갈래, 채울 값, 출처)]"""
    L = []; N = D['names']; nm = lambda s: N.get(s) or (s if re.fullmatch(r'[A-Z]{1,5}', s) else ''); R = D.get('rank') or {}
    for mk in ('us', 'kr'):
        r = R.get(mk) or {}; day = r.get('date', ''); al = {}
        if not day or (now - dt.datetime.strptime(day, '%y%m%d').replace(tzinfo=KST)).days > 4 or r.get('open'): continue
        for g in ('vol', 'val', 'sur'):
            for x in r.get(g, []): al.setdefault(x[0], x)
        mv = sorted((x for x in al.values() if x[2] and nm(x[0])), key=lambda x: -abs(x[1] / x[2] - 1))
        for x in mv[:7]:
            c = x[1] / x[2] - 1
            if abs(c) >= .025: L.append((6 + min(4, abs(c) * 30), f'mv:{x[0]}:{day}', 'mup' if c > 0 else 'mdn', {'n': nm(x[0]), 'p': pct(x[1], x[2])}, None))
        if r.get('vol') and nm(r['vol'][0][0]): x = r['vol'][0]; v = x[3]; L.append((5, f'vol:{mk}:{day}', 'vol', {'n': nm(x[0]), 'x': f'{v / 1e8:.1f}억 주' if v >= 1e8 else f'{v / 1e4:,.0f}만 주'}, None))
        for x in [x for x in r.get('sur', []) if len(x) > 4 and x[4] >= 1.7 and nm(x[0])][:2]: L.append((5, f'sur:{x[0]}:{day}', 'sur', {'n': nm(x[0]), 'x': f'{x[4]:.1f}배'}, None))
        ix = [x for x in al.values() if x[0] in (('QQQ', 'SPY') if mk == 'us' else ('069500.KS',))]
        for x in ix[:2]:
            c = x[1] / x[2] - 1
            if abs(c) >= .003: L.append((7, f'ix:{x[0]}:{day}', 'iup' if c > 0 else 'idn', {'n': {'QQQ': '나스닥100(QQQ)', 'SPY': 'S&P500(SPY)'}.get(x[0], '코스피200 ETF'), 'p': pct(x[1], x[2])}, None))
        g = (R.get('lg') or {}).get(mk)
        if g: s = g['s']; L.append((5, f'gr:{mk}:{g["date"]}', 'grh' if s >= 60 else 'grl' if s <= 40 else 'grm', {'x': f'{s:.0f}'}, None))
    for i in (D.get('news') or {}).get('items', []):
        if i.get('s') not in ('krj', 'krn', 'stk') or not str(i.get('l', '')).startswith('https://'): continue
        k = news_kind(i['t']); age = (now - dt.datetime.fromisoformat(i['d'].replace('Z', '+00:00'))).total_seconds() / 3600
        if k and -1 < age < 30: L.append((9 - age / 6 - (2 if k == 'netc' else 0), 'nw:' + hashlib.md5(i['t'].encode()).hexdigest()[:10], k, {'t': ''}, {'t': clean(i['t']), 'l': i['l'], 'p': re.split(r'[|｜]', i.get('pub') or '기사')[0][:16]}))
    for e in (D.get('cal') or {}).get('events', []):
        d = (dt.date.fromisoformat(e['d']) - now.date()).days
        if d in (0, 1, 3, 7): L.append((8, f'ev:{e["d"]}:{e["k"]}:{d}', 'ev', {'n': re.sub(r'\s*\(.*?\)', '', e['n']).replace('정례회의', '회의').strip(), 'x': '오늘' if not d else '내일' if d == 1 else f'{d}일'}, {'l': e['src'], 'p': '공식 일정'} if str(e.get('src', '')).startswith('https://') else None))
    s = (D.get('sig') or {}).get('signals') or []
    if s: L.append((6, 'sig:' + str(D['sig'].get('market_date')), 'sig', {'n': re.sub(r'\(.*?\)', '', s[0]['n']).strip(), 'x': f'{s[0]["s"]:g}'}, {'l': ROOT, 'p': '신호봇 등급표'}))
    wk = now.weekday() >= 5
    for i, _ in enumerate(DEB): L.append((4.5 if wk else 3, f'db:{i}', 'debate', {'i': i}, None))
    return L

awake = lambda w, t: (lambda h, a, b: a <= h < b or a <= h + 24 < b)(dt.datetime.fromtimestamp(t / 1000, KST).hour, *HRS.get(w, (8, 24)))
def wake(w, t, R):
    """자는 시간이면 일어난 뒤 한 시간 반 안으로 미룬다"""
    if awake(w, t): return t
    d = dt.datetime.fromtimestamp(t / 1000, KST); a = HRS.get(w, (8, 24))[0]; n = d.replace(hour=a, minute=0, second=0, microsecond=0); n += dt.timedelta(days=1) if n <= d else dt.timedelta(); return int(n.timestamp() * 1000) + R.randrange(5, 95) * MIN

class Maker:
    def __init__(s, old, now):
        s.old = old or {}; s.now = int(now.timestamp() * 1000); s.dt = now; s.seen = {k: v for k, v in (s.old.get('seen') or {}).items() if s.now - v < SEEN_DAY * DAY}; s.posts = [p for p in s.old.get('posts', []) if s.now - p['ts'] < KEEP_DAY * DAY]; s.R = random.Random(h36(now.strftime('%Y%m%d%H') + 'talk'))
    def used(s, k): return k in s.seen
    def mark(s, k, t): s.seen[k] = max(t, s.seen.get(k, 0))
    def who(s, tone, like, t, out, lean=0):
        rec = [p['bot'] for p in s.posts[-6:]]; W = []
        for w, (v, ln, lk) in WHO.items():
            if (tone and v != tone) or w in out or not awake(w, t): continue
            W.append((w, (3 if like in lk.split() else 1.4 if 'any' in lk.split() else .7) * (.25 if w in rec and not lean else 1) * (1.5 if lean and lean * ln > 0 else 1)))
        return s.R.choices([a for a, _ in W], [b for _, b in W])[0] if W else ''
    def pick(s, L, key):
        L = [x for x in L if not s.used(key(x))]; return s.R.choice(L) if L else None
    def talk(s, k, like, op, t, n):
        """댓글: 생각을 말하고, 셋 가운데 하나는 앞 사람에게 받아친다. 글쓴이도 한두 번 돌아와 답한다"""
        C, out, at = [], {op}, t; pool = [c for c in COM if c['k'] == k]; n0 = 0
        while len(C) < n and n0 < n * 6:
            n0 += 1; at += int(s.R.expovariate(1 / 16) * MIN) + s.R.randrange(1, 6) * MIN; last = C[-1] if C else None
            if last and last.get('_s') == 'q' and s.R.random() < .85:   # 물음에는 답을 단다
                A = next((a for q0, a in ANS if last['text'].startswith(q0)), None); A = [a for a in A or [] if not any(c['text'] == a[1] for c in C)]
                if A:
                    v, x = s.R.choice(A); w = s.who(v, like, at, {last['bot']} | out) or s.who(v, like, at, {last['bot']})
                    if w: C.append({'bot': w, 'text': x, 'ts': at, 'to': last['bot'], '_s': 'ans'}); out.add(w); continue
                last['_s'] = 'done'; continue
            if last and last.get('_s') in ('u', 'd', 'x') and s.R.random() < .5:   # 받아치기: 맞장구 한 번, 또는 주고받다가 부드럽게 맺는다
                duel = last['_s'] == 'x'; w = last['to'] if duel else op if s.R.random() < .3 and last['bot'] != op else s.who('', like, at, {last['bot']} | out)
                if not w or w == last['bot']: continue
                v, ln, _ = WHO[w]
                if duel and (sum(c.get('_s') == 'x' for c in C[-3:]) >= 2 or s.R.random() < .45): L, ag, key = [e for e in END if e['v'] == v], 'end', 'e:'
                else: ag = 'x' if duel or (ln < 0) != (last['_s'] == 'd') or s.R.random() < .35 else 'a'; L, key = [b for b in BACK if b['v'] == v and b['s'] == ag], 'b:'
                q = s.pick(L, lambda b: key + b['t'][:14])
                if not q or any(c['text'] == q['t'] for c in C): last['_s'] = 'done'; continue
                at = wake(w, at, s.R); C.append({'bot': w, 'text': q['t'], 'ts': at, 'to': last['bot'], '_s': ag}); out.add(w); s.mark(key + q['t'][:14], at - 3 * DAY); continue
            st = s.R.choice('uudddqj'); w = s.who('', like, at, out, 1 if st == 'u' else -1 if st == 'd' else 0)
            if not w: continue
            q = s.pick([c for c in pool if c['v'] == WHO[w][0] and c['s'] == st] or [c for c in pool if c['v'] == WHO[w][0]], lambda c: 'c:' + c['t'][:14])
            if not q: out.add(w); continue
            out.add(w); C.append({'bot': w, 'text': q['t'], 'ts': at, '_s': st if any(c['t'] == q['t'] and c['s'] == st for c in pool) else q['s']}); s.mark('c:' + q['t'][:14], at - DAY)
        for c in C: c.pop('_s', None)
        return C
    def debate(s, d, op, t):
        C, at, prev = [], t, op
        for w, x in d['c']:
            at += s.R.randrange(4, 34) * MIN; o = {'bot': w, 'text': x.lstrip('@ ').strip(), 'ts': at}
            if x.startswith('@'): o['to'] = prev
            prev = w; C.append(o)
        return C
    def one(s, T, t):
        L = [x for x in T if not s.used(x[1])]; kinds = [p.get('k') for p in s.posts[-4:]]
        if not L: return False
        w = [max(.3, x[0]) ** 2 * (.12 if x[2] in kinds else 1) for x in L]; W, key, k, o, src = s.R.choices(L, w)[0]; s.mark(key, t); n = s.R.choices((3, 4, 5, 6, 8, 10), (2, 4, 5, 4, 2, 1))[0]
        if k == 'debate':
            d = DEB[o['i']]; op = s.who('', 'any', t, {c[0] for c in d['c']})
            if not op: return False
            p = {'bot': op, 'tag': '토론', 'text': d['t'], 'more': d['m'], 'com': s.debate(d, op, t)}; s.mark(key, t + 9 * DAY)
        else:
            q = s.pick([x for x in POST if x['k'] == k and not (o.get('n') == '코스피200 ETF' and re.search('미장|미국장|새벽|산타', x['t'] + x['m'])) and any(WHO[w][0] == x['v'] and awake(w, t) for w in WHO)], lambda x: 'p:' + x['t'][:16])
            if not q: return False
            op = s.who(q['v'], LIKE[k], t, set())
            if not op: return False
            s.mark('p:' + q['t'][:16], t - 2 * DAY); p = {'bot': op, 'tag': '이슈' if k[0] == 'n' or k == 'ev' else '종목 얘기', 'text': fill(q['t'], o), 'more': fill(q['m'], o).strip(), 'com': s.talk(TALK[k], LIKE[k], op, t, n)}
        p.update(id='tk-' + hashlib.md5(f'{t}{key}'.encode()).hexdigest()[:9], ts=t, k=k); p['text'] = p['text'][:80]
        if src: p['src'] = src
        s.posts.append(p); return True
    def run(s, D, hours=1, skip=0):
        T = topics(D, s.dt); made = 0
        for h in range(skip, hours):
            m = PACE[(s.dt.hour + h) % 24]; n = int(m) + (s.R.random() < m % 1)
            for _ in range(n):
                t = s.now + h * HOUR + s.R.randrange(3, 60) * MIN; s.R.random()
                if any(abs(t - p['ts']) < 5 * MIN for p in s.posts): t += 7 * MIN
                made += s.one(T, t)
        s.posts.sort(key=lambda p: p['ts']); s.posts = s.posts[-KEEP_N:]; return made
    def out(s): return {'v': 1, 'updated': s.dt.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'posts': s.posts, 'seen': s.seen}

def fetch(n, base=ROOT):
    for k in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(base + n, headers={'User-Agent': 'levergachi-antcity/1.0'}), timeout=20) as r: return json.loads(r.read(8_000_000))
        except Exception as e:
            print(n, '못 받음', type(e).__name__); time.sleep(3)
    return None
def local(n, d=None):
    try: return json.load(open(os.path.join(d or DATA, n), encoding='utf-8'))
    except Exception: return None
def names():
    js = "import('" + os.path.abspath(os.path.join(HERE, '..', 'ant2', 'src', 'merge', 'universe.js')).replace('\\', '/') + "').then(m=>process.stdout.write(JSON.stringify(Object.fromEntries(m.UNI.map(u=>[u.s,u.n||''])))))"
    try: return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)
    except Exception as e: print('이름 못 읽음', type(e).__name__); return {}

def main():
    now = dt.datetime.now(KST); old = local('talk.json'); D = {'rank': local('rank.json'), 'news': fetch('news.json'), 'cal': fetch('calendar.json'), 'sig': fetch('data.json'), 'names': names()}
    m = Maker(old, now); last = (old or {}).get('at', 0)
    if not m.posts:   # 처음: 지난 이틀치를 채워 빈방으로 시작하지 않는다
        for h in range(40, 0, -1): q = Maker(m.out(), now - dt.timedelta(hours=h)); q.run(D); m.posts, m.seen = q.posts, q.seen
    if int(now.timestamp() * 1000) - last < 40 * MIN: print('방금 돌았다'); return 0
    # 예약 실행은 자주 밀리거나 빠진다. 그래서 늘 여덟 시간 앞까지 채워 두고, 이미 채운 시간은 건너뛴다
    skip = max(0, min(AHEAD, -(-(int((old or {}).get('until', 0)) - m.now) // HOUR))); n = m.run(D, AHEAD, skip); o = m.out(); o['at'] = m.now; o['until'] = m.now + AHEAD * HOUR; p = os.path.join(DATA, 'talk.json')
    with open(p + '.tmp', 'w', encoding='utf-8') as f: json.dump(o, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p); print('새 글', n, '모두', len(o['posts']), '크기', os.path.getsize(p)); return 0

if __name__ == '__main__': sys.exit(main())
