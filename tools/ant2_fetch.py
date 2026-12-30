# -*- coding: utf-8 -*-
"""개미시티 2D 자료 수집기 (GitHub Actions 에서 한 시간에 한 번 실행)

만드는 파일(모두 ant2/data/):
- closes.json    모의투자 종목의 일별 종가 70일. charts.json(루트 사이트)에 없는 종목만 담는다.
- rank.json      거래량·거래대금 상위 10과 '평소보다 거래가 몰린' 상위 10(미국·한국), 사람들이 많이 이야기하는 종목(StockTwits 공개 목록),
                 레버가치 공탐지수(lg: 미국·한국, 0 공포 ~ 100 탐욕, 아래 greed 참고)
- tube.json      인기 주식 유튜브 채널들의 새 영상(유튜브 공식 채널 RSS, 채널 목록은 tools/ant2_tubes.json)
- press.json     연합뉴스·한국경제·매일경제가 공식으로 내주는 증권 RSS 의 제목과 링크, 그날의 '외국인·기관 순매수 상위' 표 기사 링크
- value.json     시가총액 상위 종목의 PER·PBR·배당수익률(야후 파이낸스)
- community.json 뽐뿌 공식 RSS(증권포럼·재테크포럼), 해커뉴스 공식 검색 API, 레딧 공개 RSS 의 글 제목과 링크. 막히면 '못 가져옴'으로 적고 우회하지 않는다.

지키는 것: 공개된 주소만, 정직한 이름표(User-Agent), 로그인·차단 우회 없음, 비밀키 없음, Firebase 쓰기 없음.
실패하면 그 파일은 손대지 않아 마지막 성공 자료가 남는다. 내용이 같으면 파일을 다시 쓰지 않는다(빈 커밋 방지).
"""
import datetime as dt, html, json, os, re, subprocess, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'ant2', 'data')
UA = 'levergachi-antcity/1.0 (+https://levergachi.github.io/min/ant2/merge.html)'
CHARTS = 'https://levergachi.github.io/charts.json'
KEEP = 70
MK = {'us': (ZoneInfo('America/New_York'), 9 * 60 + 30, 16 * 60 + 20), 'kr': (ZoneInfo('Asia/Seoul'), 9 * 60, 15 * 60 + 50)}
now = lambda: dt.datetime.now(dt.timezone.utc)
utc = lambda d: d.astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
iso = lambda: now().strftime('%Y-%m-%dT%H:%M:%SZ')


def get(url, accept='application/json', tries=2):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA, 'Accept': accept}), timeout=20) as r:
                return r.read(4_000_000)
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(4)


def load(name):
    try:
        with open(os.path.join(OUT, name), encoding='utf-8') as f: return json.load(f)
    except Exception: return None


def save(name, data):
    """updated 만 다르면 쓰지 않는다. 다 쓴 뒤에 바꿔치기해서 반쪽 파일이 남지 않는다"""
    old = load(name); strip = lambda d: {k: v for k, v in (d or {}).items() if k != 'updated'}
    if old and strip(old) == strip(data): print(name, '그대로'); return False
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name)
    with open(p + '.tmp', 'w', encoding='utf-8') as f: json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    os.replace(p + '.tmp', p); print(name, '새로 씀', os.path.getsize(p)); return True


# ── 시세 ──────────────────────────────────────────────
def symbols():
    raw = subprocess.run(['node', os.path.join(HERE, 'ant2_symbols.mjs')], capture_output=True, text=True, check=True).stdout
    return [(s, 'kr' if k else 'us') for s, k in json.loads(raw)]


def is_open(mk, t=None):
    tz, a, b = MK[mk]; n = (t or now()).astimezone(tz); m = n.hour * 60 + n.minute
    return n.weekday() < 5 and a <= m < b


def bars(syms, period):
    """{종목: [(YYMMDD, 종가, 거래량)]}. 200개씩 나눠 받고 한 묶음이 실패해도 나머지는 살린다"""
    import yfinance as yf
    out = {}
    for i in range(0, len(syms), 200):
        part = syms[i:i + 200]
        try: df = yf.download(part, period=period, interval='1d', group_by='ticker', auto_adjust=False, progress=False, threads=8)
        except Exception as e: print('묶음 실패', i, type(e).__name__); continue
        for s in part:
            try:
                q = df[s][['Close', 'Volume']].dropna()
                L = [(ix.strftime('%y%m%d'), float(c), int(v)) for ix, c, v in zip(q.index, q['Close'], q['Volume']) if c > 0]
                if L: out[s] = L
            except Exception: pass
        time.sleep(1.5)
    return out


def rnd(x): return round(x, 4 if x < 1 else 2)


def settled(L, mk, open_):
    """장이 열려 있으면 오늘 봉은 아직 종가가 아니다"""
    today = now().astimezone(MK[mk][0]).strftime('%y%m%d')
    return [b for b in L if not (open_ and b[0] == today)]


def closes(B, uni, have):
    data = {'v': 1, 'updated': iso(), 'src': 'Yahoo Finance 일별 종가(액면분할 반영, 배당 미반영)', 'us': [], 'kr': [], 'items': {}}
    for mk in ('us', 'kr'):
        op = is_open(mk); C = {s: settled(B[s], mk, op) for s, m in uni if m == mk and s in B and s not in have}
        cnt = {}
        for L in C.values():
            for d, _, _ in L: cnt[d] = cnt.get(d, 0) + 1
        days = sorted(d for d, n in cnt.items() if n >= max(3, len(C) * .3))[-KEEP:]; data[mk] = days   # 몇 종목에만 있는 날은 거래일로 보지 않는다
        if not days: continue
        for s, L in C.items():
            m = {d: rnd(c) for d, c, _ in L}
            if days[-1] not in m and (len(days) < 4 or not any(d in m for d in days[-4:])): continue   # 거래가 멈춘 종목
            v = [m.get(d) for d in days]
            while v and v[0] is None: v.pop(0)
            if len(v) >= 2: data['items'][s] = v   # 뒤를 맞춘 배열: 마지막 값이 마지막 날
    return data


def ranks(B, uni):
    out = {'v': 1, 'updated': iso(), 'src': 'Yahoo Finance 일별 거래량, 개미시티 목록 안에서 계산'}
    for mk in ('us', 'kr'):
        L = [(s, B[s]) for s, m in uni if m == mk and s in B and len(B[s]) >= 2]
        if not L: continue
        cnt = {}
        for _, b in L: cnt[b[-1][0]] = cnt.get(b[-1][0], 0) + 1
        day = max(cnt, key=lambda d: (cnt[d] >= len(L) * .3, d)); R = [[s, rnd(b[-1][1]), rnd(b[-2][1]), b[-1][2]] for s, b in L if b[-1][0] == day and b[-1][2] > 0]
        out[mk] = {'date': day, 'open': is_open(mk) and day == now().astimezone(MK[mk][0]).strftime('%y%m%d'), 'n': len(R), 'vol': sorted(R, key=lambda r: -r[3])[:10], 'val': sorted(R, key=lambda r: -r[3] * r[1])[:10], 'sur': surge(L, mk, out)}
    return out


def surge(L, mk, out):
    """평소보다 거래가 몰린 종목: 끝난 하루의 거래량 ÷ 그 앞 20일 평균. 거래대금이 아주 작은 종목은 뺀다. 사람들의 관심을 보여 주는 대신 값"""
    big = 5e7 if mk == 'us' else 5e9; D = {s: settled(b, mk, is_open(mk)) for s, b in L}; ds = [b[-1][0] for b in D.values() if b]
    if not ds: return []
    day = max(set(ds), key=ds.count); R = []
    for s, b in D.items():
        if len(b) < 21 or b[-1][0] != day: continue
        avg = sum(x[2] for x in b[-21:-1]) / 20
        if avg > 0 and b[-1][1] * b[-1][2] >= big: R.append([s, rnd(b[-1][1]), rnd(b[-2][1]), b[-1][2], round(b[-1][2] / avg, 2)])
    return sorted(R, key=lambda r: -r[4])[:10]


# ── 레버가치 공탐지수 ──────────────────────────────────
# 개미시티가 스스로 만든 참고용 지표. 공개 시세만 쓰고 다섯 가지를 0(공포)~100(탐욕)으로 바꿔 똑같은 무게로 평균 낸다. CNN 지수와는 따로 계산한다.
LEVER = {'us': (['TQQQ', 'SOXL', 'UPRO', 'TNA', 'TSLL', 'NVDL', 'QLD'], ['SQQQ', 'SOXS', 'SPXU']), 'kr': (['122630.KS', '233740.KS'], ['252670.KS', '114800.KS', '251340.KS'])}
HEART = {'us': (['SMH', 'SOXX'], 'SPY', 'TLT'), 'kr': (['005930.KS', '000660.KS'], '069500.KS', None)}
cl = lambda x: max(0.0, min(100.0, x))


def greed(B, uni, mk):
    solo = [s for s, m in uni if m == mk and s in B]; D = {s: settled(B[s], mk, is_open(mk)) for s in solo}; long_, inv = LEVER[mk]; semi, idx, bond = HEART[mk]
    days = [b[0] for b in D.get(idx, [])]
    if len(days) < 30: return None
    M = {s: {d: (c, v) for d, c, v in b} for s, b in D.items()}
    def at(k):
        """days[k] 하루의 값"""
        d = days[:k + 1]; C = []; px = lambda s, i: (M.get(s, {}).get(d[i]) or (None,))[0]; avg = lambda s, n: (lambda v: sum(v) / len(v) if len(v) >= n * .8 else None)([M[s][x][0] for x in d[-n:] if x in M.get(s, {})])
        up = n = hi = lo = 0
        for s in solo:
            v = [M[s][x][0] for x in d[-20:] if x in M[s]]
            if len(v) < 16 or d[-1] not in M[s]: continue
            n += 1; p = v[-1]; up += p > sum(v) / len(v); hi += p >= max(v); lo += p <= min(v)
        if n >= 30:
            C.append(['종목 폭', cl(up / n * 100), f'{n}종목 가운데 {up}개가 20일 평균 위'])
            C.append(['새 고점', cl((hi + 3) / (hi + lo + 6) * 100), f'20일 새 고점 {hi}개 · 새 저점 {lo}개'])
        def share(j):
            f = lambda L: sum(M[s][x][0] * M[s][x][1] for s in L for x in days[max(0, j - 4):j + 1] if x in M.get(s, {})); a, b = f(long_), f(inv); return a / (a + b) if a + b > 0 else None
        H = [q for q in (share(j) for j in range(max(4, k - 59), k + 1)) if q is not None]
        if len(H) >= 20: C.append(['레버리지 쏠림', cl(100 * (sum(q < H[-1] for q in H) + .5 * sum(q == H[-1] for q in H)) / len(H)), f'오르는 레버리지 {H[-1] * 100:.0f}% · 내리는 상품 {100 - H[-1] * 100:.0f}% (5일 거래대금)'])
        g = [(px(s, -1) / avg(s, 50) - 1) * 100 for s in semi if px(s, -1) and avg(s, 50)]
        if g: z = sum(g) / len(g); C.append(['반도체 힘', cl(50 + z * 5), f'50일 평균보다 {z:+.1f}%'])
        r = lambda s: (px(s, -1) / px(s, -21) - 1) * 100 if len(d) > 21 and px(s, -1) and px(s, -21) else None
        if bond and r(idx) is not None and r(bond) is not None: z = r(idx) - r(bond); C.append(['주식 선호', cl(50 + z * 6), f'20일 동안 주식이 국채보다 {z:+.1f}%p'])
        elif not bond and r(idx) is not None: z = r(idx); C.append(['지수 흐름', cl(50 + z * 5), f'코스피200 ETF 20일 {z:+.1f}%'])
        return (sum(c[1] for c in C) / len(C), C) if len(C) >= 4 else None
    q = at(len(days) - 1)
    if not q: return None
    was = [[n, round(w[0])] for n, k in (('전날', 1), ('1주 전', 5), ('1달 전', 21)) if len(days) - 1 - k >= 29 and (w := at(len(days) - 1 - k))]
    return {'date': days[-1], 's': round(q[0], 1), 'comps': [[a, round(b), c] for a, b, c in q[1]], 'was': was}


def trending(uni, B):
    j = json.loads(get('https://api.stocktwits.com/api/2/trending/symbols.json')); known = dict(uni); L = []
    for q in j.get('symbols', []):
        s = str(q.get('symbol', '')).replace('.', '-')
        if s.endswith('-X') or not re.fullmatch(r'[A-Z][A-Z0-9-]{0,6}', s): continue
        b = B.get(s); L.append([s, str(q.get('title', ''))[:60], rnd(b[-1][1]) if b else None, rnd(b[-2][1]) if b and len(b) > 1 else None, 1 if s in known else 0])
    return L[:10]


# ── 커뮤니티 ───────────────────────────────────────────
def reddit():
    A = '{http://www.w3.org/2005/Atom}'; items, fail = [], []
    for sub in ('stocks', 'wallstreetbets', 'investing'):
        try:
            root = ET.fromstring(get(f'https://www.reddit.com/r/{sub}/hot.rss?limit=15', 'application/atom+xml', 1))
            for e in root.iter(A + 'entry'):
                t = html.unescape(e.findtext(A + 'title') or '').strip(); l = (e.find(A + 'link').get('href') if e.find(A + 'link') is not None else ''); d = e.findtext(A + 'published') or e.findtext(A + 'updated') or ''
                if t and re.match(r'https://www\.reddit\.com/r/', l) and not re.search(r'daily (discussion|thread)|weekly|megathread|what are your moves', t, re.I): items.append({'t': t[:200], 'l': l, 'd': d[:19] + 'Z', 'sub': sub})
        except Exception as e: fail.append(sub); print('레딧', sub, type(e).__name__, str(e)[:80])
        time.sleep(3)
    return items, fail


def ppomppu():
    """뽐뿌가 공식으로 내주는 RSS. 새 글 목록이라 '인기글'이라고 부르지 않는다. 제목·링크·시각만 쓰고 글쓴이는 담지 않는다"""
    out = {}
    for b, name in (('stock', '뽐뿌 증권포럼'), ('money', '뽐뿌 재테크포럼')):
        try:
            L = []
            raw = get(f'https://www.ppomppu.co.kr/rss.php?id={b}', '*/*', 1); print('뽐뿌', b, len(raw))
            if not raw.strip(): continue   # 이 서버에는 빈 답만 줄 때가 있다. 우회하지 않는다
            for e in ET.fromstring(raw).iter('item'):
                t = html.unescape(e.findtext('title') or '').strip(); m = re.fullmatch(r'https?://www\.ppomppu\.co\.kr/zboard/view\.php\?id=' + b + r'&no=(\d+)', (e.findtext('link') or '').strip())
                if not t or not m or re.search(r'네이버\s*페이|포인트|래플|출석|쿠폰|퀴즈|정답|적립|앱테크|https?:|010[- ]?\d', t): continue   # 적립 글·연락처는 주식 이야기가 아니다
                L.append({'t': t[:200], 'l': f'https://www.ppomppu.co.kr/zboard/view.php?id={b}&no={m[1]}', 'd': parsedate_to_datetime(e.findtext('pubDate')).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'pub': name})
            out[b] = L
        except Exception as e: print('뽐뿌', b, type(e).__name__, str(e)[:80])
        time.sleep(2)
    return out.get('stock', [])[:20] + out.get('money', [])[:8]


TOPIC = re.compile(r"\b(stocks?|stock market|wall street|nasdaq|s&p ?500|earnings|shares|ipo|invest(ors?|ing|ment)|hedge funds?|etfs?|fed|interest rates?|inflation|tariffs?|nvidia|tsmc|micron|broadcom|tesla|spacex|bitcoin|semiconductors?|chipmakers?|market cap|valuation|bubble|revenue|layoffs?|recession|acquires?|acquisition|antitrust|downgrades?|upgrades? .*rating)\b", re.I)


def hackernews():
    """해커뉴스 공식 검색 API(Algolia, 열쇠 없음): 지난 7일 증시·기술주 글을 추천 많은 순서로"""
    since = int(time.time()) - 7 * 86400; out = {}
    for q in ('stocks', 'stock market', 'Nvidia', 'investors', 'earnings', 'Federal Reserve', 'IPO', 'Tesla', 'layoffs', 'acquires', 'bubble', 'antitrust'):
        try:
            j = json.loads(get('https://hn.algolia.com/api/v1/search?' + urllib.parse.urlencode({'tags': 'story', 'query': q, 'numericFilters': f'points>25,created_at_i>{since}', 'hitsPerPage': 20}), tries=1))
            for h in j.get('hits', []):
                t = str(h.get('title') or '').strip(); i = str(h.get('objectID') or '')
                if t and i.isdigit() and TOPIC.search(t): out[i] = {'t': t[:200], 'l': 'https://news.ycombinator.com/item?id=' + i, 'd': str(h.get('created_at', ''))[:19] + 'Z', 'n': int(h.get('points') or 0)}
        except Exception as e: print('해커뉴스', q, type(e).__name__, str(e)[:80])
        time.sleep(1)
    return sorted(out.values(), key=lambda i: -i['n'])[:12]


BS_OK = re.compile(r'코스피|코스닥|나스닥|S&P|미국\s?주식|미장|국장|증시|주가|(?<!제)주식|ETF|실적|배당|반도체|금리|환율|상승|하락|급등|급락|매수|매도')
BS_NO = re.compile(r'대통령|이재명|윤석열|한동훈|이준석|트럼프|민주당|국민의힘|국힘|총선|대선|탄핵|계엄|페미|섹[트스블]|#건|노출|성인|무료\s?체험|리딩|콜라보|애셋|애니|게임|카톡|텔레그램|문의|https?:|\.com|채용|이벤트|병신|새끼|씨발|ㅅㅂ|ㅂㅅ|지랄|자살|죽')


def bluesky(raw=None):
    """블루스카이 공식 공개 검색(열쇠 없음): 닷새 안의 한국어 주식 글. 정치·광고·거친 말은 뺀다. 앞부분과 원문 링크만, 글쓴이 이름은 담지 않는다"""
    out, since = {}, utc(now() - dt.timedelta(days=5))
    for q in ('코스피', '코스닥', '나스닥', '미국주식', '미장', '증시', '주식', '하이닉스', '삼성전자', '엔비디아', '테슬라', 'ETF', '배당주'):
        try:
            j = raw or json.loads(get('https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?' + urllib.parse.urlencode({'q': q, 'sort': 'latest', 'limit': 40, 'lang': 'ko'}), tries=1))
            for x in j.get('posts', []):
                r = x.get('record') or {}; t = re.sub(r'\s+', ' ', str(r.get('text') or '')).strip(); m = re.fullmatch(r'at://(did:[\w:.%-]+)/app\.bsky\.feed\.post/(\w+)', str(x.get('uri') or '')); d = str(x.get('indexedAt') or '')[:19] + 'Z'
                if not m or r.get('reply') or x.get('labels') or not 12 <= len(t) or d < since or not BS_OK.search(t) or BS_NO.search(t): continue
                k = re.sub(r'\W', '', t)[:30]
                if k not in out: out[k] = {'t': t[:110] + ('…' if len(t) > 110 else ''), 'l': f'https://bsky.app/profile/{m[1]}/post/{m[2]}', 'd': d, 'n': int(x.get('likeCount') or 0), 'a': m[1]}
        except Exception as e: print('블루스카이', q, type(e).__name__, str(e)[:80])
        if not raw: time.sleep(1)
    by, L = {}, []
    for i in sorted(out.values(), key=lambda i: (-min(i['n'], 20), i['d']), reverse=False):   # 한 사람이 도배하지 않게 둘까지
        a = i.pop('a'); by[a] = by.get(a, 0) + 1
        if by[a] <= 2: L.append(i)
    return sorted(L[:24], key=lambda i: i['d'], reverse=True)


def blog(raw=None):
    """레버가치 네이버 블로그가 공식으로 내주는 RSS. 채널 주인이 자기 글을 자기 게임에 거는 것이라 제목·링크·시각만 옮긴다"""
    raw = raw or get('https://rss.blog.naver.com/leverage_expert.xml', '*/*', 2); L = []
    for e in ET.fromstring(raw).iter('item'):
        t = html.unescape(e.findtext('title') or '').strip(); m = re.match(r'https?://blog\.naver\.com/leverage_expert/(\d+)', (e.findtext('link') or '').strip())
        if t and m: L.append({'t': t[:120], 'l': 'https://blog.naver.com/leverage_expert/' + m[1], 'd': parsedate_to_datetime(e.findtext('pubDate')).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')})
    return L[:8]


def tube(raw=None):
    """레버가치 유튜브 채널이 공식으로 내주는 RSS. 제목·링크·시각만 옮긴다(봇들이 새 영상을 이야기할 때 쓴다)"""
    raw = raw or get('https://www.youtube.com/feeds/videos.xml?channel_id=UCxgpU_0d-Pz1O2hPhERD_1w', '*/*', 2); L = []; a, y = '{http://www.w3.org/2005/Atom}', '{http://www.youtube.com/xml/schemas/2015}'
    for e in ET.fromstring(raw).iter(a + 'entry'):
        t, i, d = html.unescape(e.findtext(a + 'title') or '').strip(), e.findtext(y + 'videoId') or '', e.findtext(a + 'published') or ''
        if t and re.fullmatch(r'[\w-]{11}', i): L.append({'t': t[:120], 'l': 'https://www.youtube.com/watch?v=' + i, 'd': dt.datetime.fromisoformat(d).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')})
    return L[:6]


def trends(raw=None):
    """구글이 공개로 내주는 한국 '지금 뜨는 검색어' RSS. 검색어·대략의 횟수·대표 기사 하나(제목과 링크)만 쓴다"""
    raw = raw or get('https://trends.google.com/trending/rss?geo=KR', '*/*', 2); H = '{https://trends.google.com/trending/rss}'; L = []
    for e in ET.fromstring(raw).iter('item'):
        w = html.unescape(e.findtext('title') or '').strip(); n = (e.findtext(H + 'approx_traffic') or '').strip(); k = e.find(H + 'news_item'); x = lambda q: html.unescape((k.findtext(H + q) or '')).strip() if k is not None else ''
        if w: L.append({'w': w[:40], 'n': n[:12], 't': x('news_item_title')[:120], 'l': x('news_item_url'), 'p': x('news_item_source')[:24], 'q': int(re.sub(r'\D', '', n) or 0)})
    L.sort(key=lambda i: -i['q']); return [{a: b for a, b in i.items() if a != 'q'} for i in L[:20]]


def side():
    """작은 목록들. 하나가 막혀도 나머지와 예전 것은 그대로 둔다"""
    for name, f in (('blog.json', blog), ('issue.json', trends)):
        try:
            L = f(); print(name, len(L))
            if L and (load(name) or {}).get('items') != L: save(name, {**(load(name) or {}), 'v': 1, 'updated': iso(), 'items': L})
        except Exception as e: print(name, '실패', type(e).__name__, str(e)[:80])
    try:
        L, J = tube(), load('blog.json') or {}; print('blog.json yt', len(L))
        if L and J.get('items') and J.get('yt') != L: save('blog.json', {**J, 'yt': L})
    except Exception as e: print('yt', '실패', type(e).__name__, str(e)[:80])


A_, Y_ = '{http://www.w3.org/2005/Atom}', '{http://www.youtube.com/xml/schemas/2015}'


def tubes(raw=None):
    """인기 주식 유튜브: 채널마다 새 영상 셋까지. 쇼츠는 뺀다. 한 채널이 막히면 그 채널의 예전 것을 둔다"""
    with open(os.path.join(HERE, 'ant2_tubes.json'), encoding='utf-8') as f: CH = json.load(f)
    old = {}; [old.setdefault(i['c'], []).append(i) for i in (load('tube.json') or {}).get('items', [])]; out, bad = [], []; since = utc(now() - dt.timedelta(days=21))
    for name, c, _ in CH:
        try:
            L = []
            for e in ET.fromstring((raw or (lambda i: get('https://www.youtube.com/feeds/videos.xml?channel_id=UC' + i, '*/*', 2)))(c)).iter(A_ + 'entry'):
                t, i, d = html.unescape(e.findtext(A_ + 'title') or '').strip(), e.findtext(Y_ + 'videoId') or '', utc(dt.datetime.fromisoformat(e.findtext(A_ + 'published'))); k = e.find(A_ + 'link')
                if t and re.fullmatch(r'[\w-]{11}', i) and d > since and '/shorts/' not in (k.get('href') if k is not None else ''): L.append({'c': c, 't': re.sub(r'\s+', ' ', t)[:120], 'i': i, 'd': d})
            out += sorted(L, key=lambda x: x['d'], reverse=True)[:3]
        except Exception as e: bad.append(name); out += old.get(c, []); print('유튜브', name, type(e).__name__, str(e)[:60])
        if not raw: time.sleep(1)
    if len(bad) == len(CH): raise RuntimeError('모두 못 받음')
    return sorted(out, key=lambda x: x['d'], reverse=True)


PRESS = (('연합뉴스', 'https://www.yna.co.kr/rss/market.xml', r'https://www\.yna\.co\.kr/view/\w+'), ('한국경제', 'https://www.hankyung.com/feed/finance', r'https://www\.hankyung\.com/article/\w+'), ('매일경제', 'https://www.mk.co.kr/rss/50200011/', r'https://www\.mk\.co\.kr/news/\w+/\d+'))


def press(raw=None):
    """언론사가 공식으로 내주는 증권 RSS: 제목·링크·시각만. 표 기사는 따로 모은다(표 내용은 옮기지 않고 원문으로 잇는다)"""
    out, tbl = [], []; new, wk = utc(now() - dt.timedelta(hours=36)), utc(now() - dt.timedelta(days=5))
    for pub, u, ok in PRESS:
        try:
            n = 0
            for e in ET.fromstring((raw or (lambda x: get(x, '*/*', 2)))(u)).iter('item'):
                t, l = html.unescape(e.findtext('title') or '').strip(), (e.findtext('link') or '').strip().split('?')[0]; d = utc(parsedate_to_datetime(e.findtext('pubDate')))
                if not t or not re.fullmatch(ok, l): continue
                if t.startswith('[표]'):
                    if re.search(r'(외국인|기관).*순매수', t) and d > wk: tbl.append({'t': t[3:].strip()[:80], 'l': l, 'd': d})
                elif d > new and n < 30 and not re.match(r'\[(인사|부고|게시판|사진|그래픽|동정)', t): n += 1; out.append({'t': t[:160], 'l': l, 'd': d, 'pub': pub})
            print(pub, n)
        except Exception as e: print(pub, type(e).__name__, str(e)[:80])
        if not raw: time.sleep(1)
    return sorted(out, key=lambda x: x['d'], reverse=True), sorted(tbl, key=lambda x: x['d'], reverse=True)[:16]


def value(uni, ask=None):
    """PER·PBR·배당: 야후의 여러 종목 한꺼번에 묻기. 시가총액이 큰 순서로 시장마다 150개. 줄: [종목, 가격, PER, PBR, 배당률%, 시가총액]"""
    if not ask:
        from yfinance.data import YfData
        ask = lambda L: YfData().get_raw_json('https://query1.finance.yahoo.com/v7/finance/quote', params={'symbols': ','.join(L), 'formatted': 'false'})['quoteResponse']['result']
    num = lambda v, lo, hi: round(float(v), 2) if isinstance(v, (int, float)) and lo < v < hi else None; res = {'us': [], 'kr': []}
    for mk in res:
        S = [s for s, m in uni if m == mk]
        for k in range(0, len(S), 80):
            for q in ask(S[k:k + 80]):
                p, c = num(q.get('regularMarketPrice'), 0, 1e9), q.get('marketCap')
                if q.get('quoteType') != 'EQUITY' or not p or not isinstance(c, (int, float)) or c <= 0 or q.get('symbol') not in S: continue
                y = q.get('trailingAnnualDividendRate'); same = q.get('financialCurrency') in (None, q.get('currency'))   # 해외 회사 증서는 재무 통화가 달라 배당·PBR 이 틀어진다
                res[mk].append([q['symbol'], p, num(q.get('trailingPE'), 0, 2000), num(q.get('priceToBook'), 0, 500) if same else None, num(y / p * 100, 0, 30) if same and isinstance(y, (int, float)) else None, int(c)])
            time.sleep(1)
        res[mk] = sorted(res[mk], key=lambda r: -r[5])[:150]; print('가치 지표', mk, len(res[mk]), 'PER', sum(r[2] is not None for r in res[mk]), 'PBR', sum(r[3] is not None for r in res[mk]))
    return res


def value_kr(rows, ask=None, most=120, divs=None):
    """국장은 묶음 묻기에 PER·PBR 이 없어서 재무 자료로 셈한다: PER = 시가총액 ÷ 최근 네 분기 순이익, PBR = 시가총액 ÷ 가장 최근 자기자본,
    배당 = 지난 1년에 실제로 준 주당 배당금 ÷ 지금 가격.
    재무는 석 달에 한 번 바뀌므로 하루 한 번만 묻고, 같은 날에는 시가총액만 새 값으로 다시 나눈다. 우선주는 뺀다."""
    old = load('value.json') or {}; day = dt.datetime.now(MK['kr'][0]).strftime('%y%m%d'); fin = old.get('fin', {}) if old.get('krd') == day else {}; rows = [r for r in rows if re.match(r'\d{5}0\.', r[0])]
    if len(fin) < 30:
        if not ask:
            from yfinance.data import YfData
            z = int(time.time()); ask = lambda s: YfData().get_raw_json(f'https://query2.finance.yahoo.com/ws/fundamentals-timeseries/v1/finance/timeseries/{s}', params={'symbol': s, 'type': 'trailingNetIncomeCommonStockholders,quarterlyStockholdersEquity', 'period1': z - 420 * 86400, 'period2': z}); divs = lambda s: YfData().get_raw_json(f'https://query2.finance.yahoo.com/v8/finance/chart/{s}', params={'range': '1y', 'interval': '1d', 'events': 'div'})
        fin, t0, bad = {}, time.time(), 0
        for r in rows[:most]:
            if time.time() - t0 > 300 or bad >= 8: break
            try:
                v = {}
                for x in ask(r[0])['timeseries']['result']:
                    k = x['meta']['type'][0]; L = [q for q in x.get(k) or [] if q and (q.get('currencyCode') or 'KRW') == 'KRW']
                    if L: v[k[:1]] = float(max(L, key=lambda q: q['asOfDate'])['reportedValue']['raw'])
                D = ((divs(r[0])['chart']['result'][0].get('events') or {}).get('dividends') or {}).values()
                fin[r[0]] = [v.get('t'), v.get('q'), round(sum(float(x['amount']) for x in D if time.time() - x['date'] < 366 * 86400), 2)]; bad = 0
            except Exception as e: bad += 1; print('국장 재무', r[0], type(e).__name__, str(e)[:60])
            time.sleep(.3)
        print('국장 재무', len(fin), round(time.time() - t0), '초')
    d = lambda c, v, hi: round(c / v, 2) if v and v > 0 and c / v < hi else None
    out = [[r[0], r[1], d(r[5], (fin.get(r[0]) or [None])[0], 2000), d(r[5], (fin.get(r[0]) or [None, None])[1], 500), (lambda y: y if y and y < 30 else None)(round(((fin.get(r[0]) or [0, 0, 0])[2] or 0) / r[1] * 100, 2)), r[5]] for r in rows]
    print('국장 PER', sum(r[2] is not None for r in out), 'PBR', sum(r[3] is not None for r in out), '배당', sum(r[4] is not None for r in out)); return out, day, fin


def more(uni):
    """국장 자료실·유튜브·언론사. 하나가 막혀도 나머지와 예전 것은 그대로 둔다"""
    def tb():
        L = tubes(); print('유튜브', len(L)); save('tube.json', {'v': 1, 'updated': iso(), 'items': L})
    def pr():
        L, T = press()
        if L or T: save('press.json', {'v': 1, 'updated': iso(), 'items': L, 'tbl': T or (load('press.json') or {}).get('tbl', [])})
    def va():
        r = value(uni)
        if len(r['kr']) < 30 or len(r['us']) < 30: raise RuntimeError('너무 적음')
        r['kr'], day, fin = value_kr(r['kr']); save('value.json', {'v': 1, 'updated': iso(), 'krd': day, **r, 'fin': fin})
    for n, f in (('유튜브', tb), ('언론사', pr), ('가치 지표', va)):
        try: f()
        except Exception as e: print(n, '실패', type(e).__name__, str(e)[:120])


def main():
    ok = 0; side(); uni = symbols(); print('종목', len(uni)); more(uni)
    try:
        items, fail = reddit(); old = (load('community.json') or {}).get('reddit') or {}
        if items:   # 게시판마다 고르게 섞는다
            by = {}; [by.setdefault(i['sub'], []).append(i) for i in items]; mix = [i for k in range(8) for L in by.values() for i in L[k:k + 1]]; rd = {'ok': True, 'at': iso(), 'items': mix[:15]}
            if [i['l'] for i in old.get('items', [])] == [i['l'] for i in rd['items']]: rd['at'] = old.get('at', rd['at'])
        else: rd = {**old, 'ok': False} if old.get('items') else {'ok': False, 'items': []}
        pp = ppomppu(); o2 = (load('community.json') or {}).get('kr') or {}; kr = {'ok': True, 'items': pp} if pp else {**o2, 'ok': False} if o2.get('items') else {'ok': False, 'items': []}
        hn = hackernews(); o3 = (load('community.json') or {}).get('hn') or {}; hk = {'ok': True, 'items': hn} if hn else {**o3, 'ok': False} if o3.get('items') else {'ok': False, 'items': []}; bs = bluesky(); o4 = (load('community.json') or {}).get('bs') or {}; bk = {'ok': True, 'items': bs} if bs else {**o4, 'ok': False}; print('뽐뿌', len(pp), '해커뉴스', len(hn), '블루스카이', len(bs))
        save('community.json', {'v': 1, 'updated': iso(), 'reddit': rd, 'kr': kr, 'hn': hk, 'bs': bk}); ok += bool(items or pp)
    except Exception as e: print('커뮤니티 실패', type(e).__name__, e)
    try:
        old = load('closes.json'); sy = [s for s, _ in uni]; B = bars(sy, '6mo')   # 평소 거래량과 공탐지수에 지난 날들이 필요하다
        print('시세', len(B))
        if len(B) < len(sy) * .5: raise RuntimeError('절반도 못 받음')
        rk = ranks(B, uni)
        try: rk['hot'] = {'at': iso()[:13], 'items': trending(uni, B)}
        except Exception as e: print('인기 목록 실패', type(e).__name__, str(e)[:80]); rk['hot'] = (load('rank.json') or {}).get('hot') or {'items': []}
        rk['lg'] = {}
        for mk in ('us', 'kr'):
            try:
                g = greed(B, uni, mk)
                if g: rk['lg'][mk] = g
            except Exception as e: print('공탐지수 실패', mk, type(e).__name__, str(e)[:80])
        save('rank.json', rk); ok += 1
        have = set(json.loads(get(CHARTS))['items'])
        last = {mk: max((settled(B[s], mk, is_open(mk))[-1][0] for s, m in uni if m == mk and s in B and settled(B[s], mk, is_open(mk))), default='') for mk in ('us', 'kr')}
        if not old or any(last[mk] > (old[mk][-1] if old.get(mk) else '') for mk in ('us', 'kr')):
            new = closes(B, uni, have)
            if old and len(new['items']) < len(old['items']) * .8: raise RuntimeError('종가가 너무 줄어듦, 이전 것을 둠')
            if new['items']: save('closes.json', new)
        else: print('종가는 최신', last)
    except Exception as e: print('시세 실패', type(e).__name__, e)
    return 0


if __name__ == '__main__': sys.exit(main())
