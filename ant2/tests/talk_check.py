# 토론방 봇의 약속: python3 ant2/tests/talk_check.py  (자료 없이 지어낸 값으로 열흘을 돌려 본다)
import sys, os, json, re, datetime as dt, collections
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tools')); import ant2_talk as T, ant2_talk_lines as L
bad = 0
def ck(n, ok, x=''):
    global bad; bad += not ok; print('PASS' if ok else 'FAIL', n, x if not ok else '')
TXT = [x for t in (L.POST, L.COM, L.BACK, L.ANS, L.END, L.DEBATE) for x in T.lines(t)]
ck('말투가 여섯이고 마흔 명이 넘는다', len(L.WHO) >= 40 and {v[0] for v in L.WHO.values()} == set('eybdhn')); ck('말이 400줄을 넘고 겹치지 않는다', len(TXT) > 400 and len({c['t'] for c in T.COM}) == len(T.COM))
ck('사라·팔아라 하지 않는다', not [x for x in TXT if re.search(r'(지금|당장|무조건|꼭) (사|팔|매수|매도)(라|세요|자)|목표가|추천 종목|수익 보장|원금 보장', x)])
ck('물음과 답이 이어진다', all(any(c['t'].startswith(q) and c['s'] == 'q' for c in T.COM) for q, _ in T.ANS), [q for q, _ in T.ANS if not any(c['t'].startswith(q) and c['s'] == 'q' for c in T.COM)])
for t in ['대통령 탄핵 정국에 코스피 급락', '30대 숨진 채 발견… 주식 투자 실패', '[부고] 증권사 임원', '무료 급등주 추천 리딩방', 'Stocks rally as Fed holds']: ck('쓰지 않는 기사: ' + t[:14], not T.news_kind(t))
for t, k in [('삼성전자 3분기 영업이익 12조 원', 'nearn'), ('엔비디아 새 칩 공개에 반도체주 강세', 'nsemi'), ('연준, 기준금리 동결', 'nrate'), ('외국인 11거래일째 코스피 순매도', 'nkr')]: ck('기사 갈래: ' + t[:14], T.news_kind(t) == k, T.news_kind(t))
ck('조사', [T.fill('{n:이}', {'n': x}) for x in ('삼성전자', '애플', 'SK하이닉스', 'AMD', 'SOXL')] == ['삼성전자가', '애플이', 'SK하이닉스가', 'AMD가', 'SOXL이'], [T.fill('{n:이}', {'n': x}) for x in ('삼성전자', '애플', 'SK하이닉스', 'AMD', 'SOXL')])
H = ['삼성전자 실적 기대에 코스피 {}% 상승 마감', '연준 위원 발언에 국채 금리 {}bp 하락', '반도체 수출 {}% 증가, 업황 회복 기대', '비트코인 {}만 달러 넘어', 'AI 데이터센터 투자 {}조 원 규모', 'ETF 순자산 {}조 원 돌파', '원달러 환율 {}원 하락 마감', '외국인 {}거래일 연속 코스닥 순매수']
now = dt.datetime(2026, 12, 21, 0, 5, tzinfo=T.KST); o = None; P = {}; nm = {'NVDA': '엔비디아', 'SOXL': 'SOXL', 'QQQ': 'QQQ', 'TSLA': '테슬라', '005930.KS': '삼성전자'}
for h in range(240):
    t = now + dt.timedelta(hours=h); d = (t - dt.timedelta(hours=8)).strftime('%y%m%d'); q = h // 24 % 5; rows = [['NVDA', 100 + q * 2, 101, 9e7, 1], ['SOXL', 40 - q, 39, 8e7, 2.1], ['QQQ', 600 + q, 598, 3e7, 1], ['TSLA', 390 + q * 9, 400, 2e7, 1.2]]
    D = {'rank': {'us': {'date': d, 'open': False, 'vol': rows, 'val': rows, 'sur': rows[1:2]}, 'lg': {'us': {'date': d, 's': 30 + q * 11}}}, 'names': nm, 'cal': {'events': [{'d': '2026-12-28', 'k': 'cpi', 'n': '미국 소비자물가지수 CPI (11월분)', 'src': 'https://www.bls.gov/'}]}, 'sig': {'market_date': d, 'signals': [{'n': '솔라리스에너지(SEI)', 's': 72.9}]}, 'news': {'items': [{'s': 'krj', 't': H[i].format(h + i + 3), 'l': 'https://example.com/%d' % (h * 9 + i), 'pub': '시험신문', 'd': (t - dt.timedelta(hours=1)).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} for i in range(8) if (h + i) % 5 == 0]}}
    m = T.Maker(o, t); m.run(D); o = json.loads(json.dumps(m.out())); P.update({p['id']: p for p in o['posts']})
P = list(P.values()); C = [c for p in P for c in p['com']]; n = len(P) / 10
ck('하루 열두 개에서 스물여섯 개', 12 <= n <= 26, n); ck('글마다 댓글이 있다(평균 셋 이상)', len(C) / len(P) >= 3, len(C) / len(P)); ck('댓글은 글보다 늦고 받는 사람이 앞에 있다', all(c['ts'] > p['ts'] and (not c.get('to') or c['to'] == p['bot'] or c['to'] in [q['bot'] for q in p['com'][:i]]) for p in P for i, c in enumerate(p['com'])))
ck('채우지 못한 칸이 없다', not [x for x in [p['text'] + p['more'] for p in P] + [c['text'] for c in C] if re.search(r'[{}]|undefined|None', x)]); top = collections.Counter(c['text'] for c in C).most_common(1)[0]; ck('같은 말이 열흘에 네 번을 넘지 않는다', top[1] <= 4, top); ck('한 글에서 같은 말이 없다', all(len({c['text'] for c in p['com']}) == len(p['com']) for p in P))
ck('마흔 명 넘게 말한다', len({p['bot'] for p in P} | {c['bot'] for c in C}) >= 40); ck('깨어 있는 시간에 쓴다', all(T.awake(p['bot'], p['ts']) for p in P)); ck('파일이 180KB 아래', len(json.dumps(o, ensure_ascii=False).encode()) < 180000, len(json.dumps(o, ensure_ascii=False).encode()))
ck('출처 주소는 https', all(p['src']['l'].startswith('https://') for p in P if p.get('src'))); ck('글감이 고르다', len({p['k'] for p in P}) >= 12, collections.Counter(p['k'] for p in P)); 
# 예약 실행이 밀리거나 빠져도 빈 시간이 생기지 않는다(진짜 main 을 들쭉날쭉한 시각에 부른다)
import tempfile, random; T.DATA = tempfile.mkdtemp(); json.dump(D['rank'], open(T.DATA + '/rank.json', 'w')); T.names = lambda: nm; real = dt.datetime; Rr = random.Random(3)
class Clock(dt.datetime):
    cur = real(2026, 12, 27, 1, 0, tzinfo=dt.timezone.utc).timestamp()
    @classmethod
    def now(c, tz=None): return c.fromtimestamp(Clock.cur, tz)
T.dt.datetime = Clock; T.print = lambda *a: None
def fetch(n, base=''): return {'news.json': {'items': [{'s': 'krj', 't': H[i].format(int(Clock.cur / 3600) % 97 + i), 'l': 'https://example.com/%d' % i, 'pub': '시험신문', 'd': Clock.fromtimestamp(Clock.cur - 3600 * i, dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')} for i in range(8)]}, 'calendar.json': D['cal'], 'data.json': D['sig']}[n]
T.fetch = fetch
for i in range(14): T.main(); Clock.cur += Rr.choice([1, 1, 2, 4, 7]) * 3600
J = T.local('talk.json'); t = sorted(p['ts'] for p in J['posts']); g = max((b - a) / 36e5 for a, b in zip(t, t[1:])); ck('실행이 빠져도 열두 시간 넘게 비지 않는다', g < 12 and J['until'] > J['at'], g); ck('같은 글이 두 번 나오지 않는다', len({p['id'] for p in J['posts']}) == len(J['posts']))
print('실패', bad); sys.exit(bad > 0)
