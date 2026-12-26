# -*- coding: utf-8 -*-
"""개미시티 2D 자료 수집기 (GitHub Actions 에서 한 시간에 한 번 실행)

만드는 파일(모두 ant2/data/):
- closes.json    모의투자 종목의 일별 종가 70일. charts.json(루트 사이트)에 없는 종목만 담는다.
- rank.json      거래량 상위 10, 거래대금 상위 10(미국·한국), 사람들이 많이 이야기하는 종목(StockTwits 공개 목록)
- community.json 레딧 공개 RSS 인기글 제목과 링크. 막히면 '못 가져옴'으로 적고 우회하지 않는다.

지키는 것: 공개된 주소만, 정직한 이름표(User-Agent), 로그인·차단 우회 없음, 비밀키 없음, Firebase 쓰기 없음.
실패하면 그 파일은 손대지 않아 마지막 성공 자료가 남는다. 내용이 같으면 파일을 다시 쓰지 않는다(빈 커밋 방지).
"""
import datetime as dt, html, json, os, re, subprocess, sys, time, urllib.request
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '..', 'ant2', 'data')
UA = 'levergachi-antcity/1.0 (+https://levergachi.github.io/min/ant2/merge.html)'
CHARTS = 'https://levergachi.github.io/charts.json'
KEEP = 70
MK = {'us': (ZoneInfo('America/New_York'), 9 * 60 + 30, 16 * 60 + 20), 'kr': (ZoneInfo('Asia/Seoul'), 9 * 60, 15 * 60 + 50)}
now = lambda: dt.datetime.now(dt.timezone.utc)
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
        out[mk] = {'date': day, 'open': is_open(mk) and day == now().astimezone(MK[mk][0]).strftime('%y%m%d'), 'n': len(R), 'vol': sorted(R, key=lambda r: -r[3])[:10], 'val': sorted(R, key=lambda r: -r[3] * r[1])[:10]}
    return out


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


def main():
    ok = 0; uni = symbols(); print('종목', len(uni))
    try:
        items, fail = reddit(); old = (load('community.json') or {}).get('reddit') or {}
        if items:   # 게시판마다 고르게 섞는다
            by = {}; [by.setdefault(i['sub'], []).append(i) for i in items]; mix = [i for k in range(8) for L in by.values() for i in L[k:k + 1]]; rd = {'ok': True, 'at': iso(), 'items': mix[:15]}
            if [i['l'] for i in old.get('items', [])] == [i['l'] for i in rd['items']]: rd['at'] = old.get('at', rd['at'])
        else: rd = {**old, 'ok': False} if old.get('items') else {'ok': False, 'items': []}
        save('community.json', {'v': 1, 'updated': iso(), 'reddit': rd}); ok += bool(items)
    except Exception as e: print('커뮤니티 실패', type(e).__name__, e)
    try:
        old = load('closes.json'); sy = [s for s, _ in uni]; B = bars(sy, '5d' if old else '6mo'); print('시세', len(B))
        if len(B) < len(sy) * .5: raise RuntimeError('절반도 못 받음')
        rk = ranks(B, uni)
        try: rk['hot'] = {'at': iso()[:13], 'items': trending(uni, B)}
        except Exception as e: print('인기 목록 실패', type(e).__name__, str(e)[:80]); rk['hot'] = (load('rank.json') or {}).get('hot') or {'items': []}
        save('rank.json', rk); ok += 1
        have = set(json.loads(get(CHARTS))['items'])
        last = {mk: max((settled(B[s], mk, is_open(mk))[-1][0] for s, m in uni if m == mk and s in B and settled(B[s], mk, is_open(mk))), default='') for mk in ('us', 'kr')}
        if not old or any(last[mk] > (old[mk][-1] if old.get(mk) else '') for mk in ('us', 'kr')):
            full = bars([s for s, _ in uni if s not in have], '6mo') if old else B; new = closes(full, uni, have)
            if old and len(new['items']) < len(old['items']) * .8: raise RuntimeError('종가가 너무 줄어듦, 이전 것을 둠')
            if new['items']: save('closes.json', new)
        else: print('종가는 최신', last)
    except Exception as e: print('시세 실패', type(e).__name__, e)
    return 0


if __name__ == '__main__': sys.exit(main())
