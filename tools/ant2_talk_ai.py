#!/usr/bin/env python3
"""토론방 AI 식구: 공개 언어 모델(Gemma 4, Apache 2.0)을 GitHub Actions 안에서 직접 돌려, 그날의 기사와 시세로 새 대화를 쓴다.
열쇠도 바깥 AI 서비스도 쓰지 않는다. 모델이 쓴 말은 아래 거름을 통과한 것만 싣고, 하나도 통과하지 못하면 아무것도 바꾸지 않는다.
  python3 tools/ant2_talk_ai.py write 결과.json    모델 서버(127.0.0.1:8080)에 물어 새 글을 쓴다(읽기 권한만 있는 작업에서)
  python3 tools/ant2_talk_ai.py merge 결과.json    한 번 더 검사하고 ant2/data/talk_ai.json 에 더한다(쓰기 권한이 있는 작업에서)"""
import datetime as dt, hashlib, json, os, random, re, subprocess, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ant2_talk as T, ant2_talk_lines as LN
URL = 'http://127.0.0.1:8080/v1/chat/completions'; KEEP_DAY, KEEP_N, THREADS = 5, 45, 4; MIN = T.MIN
TONE = {'e': '커뮤니티 음슴체. ~함, ~임, ~듯, ㅋㅋ, ㅠ. 짧고 웃김. 존댓말 금지', 'y': '다정한 해요체. ~했어요, ~인 것 같아요', 'b': '무뚝뚝한 반말. 한 문장. ~다, ~냐', 'd': '차분한 합니다체. 논리적', 'h': '구수한 어르신 말투. ~구먼, ~하네, 허허', 'n': '초보. 해요체에 질문이 많고 ㅠㅠ, 느낌표'}
KO = {'mup': '크게 오름', 'mdn': '크게 내림', 'vol': '거래량 1위', 'sur': '거래량 급증', 'iup': '지수 상승', 'idn': '지수 하락', 'grh': '공탐지수 탐욕', 'grl': '공탐지수 공포', 'grm': '공탐지수 중간', 'ev': '경제 일정', 'sig': '신호봇 등급표 1위'}

def crew():
    p = os.path.abspath(os.path.join(T.HERE, '..', 'ant2', 'src', 'merge', 'crew.js')).replace('\\', '/')
    return json.loads(subprocess.run(['node', '-e', "import('" + p + "').then(m=>process.stdout.write(JSON.stringify(Object.fromEntries(m.CREW.map(q=>[q.id,[q.n,q.t,q.say]])))))"], capture_output=True, text=True, check=True).stdout)

# ── 거름
BUY = re.compile(r'(사세요|사라[!.\s]|사셔야|매수하세요|매수 추천|담으세요|담아라|풀매수|팔아라|파세요|매도하세요|무조건|확실(히|한) (오|수익)|수익 보장|원금 보장|목표가|손절가|리딩|급등 예상|곧 오(릅|른)|사도 됩니다|지금이 기회|세력|작전주|내부 정보)')
ODD = re.compile(r'[぀-ヿ一-鿿Ѐ-ӿ؀-ۿ]|https?:|www\.|[{}\[\]<>*#_`|]|AI로서|언어 모델|봇입니다|챗봇|저는 AI|시발|씨발|병신|새끼|ㅅㅂ|ㅂㅅ|죽어|자살|지랄|미친')
nums = lambda s: set(re.findall(r'\d[\d,.]*', s.replace(',', ''))) - {'.'}
def ok(t, fact, lo=4, hi=150):
    t = re.sub(r'\s+', ' ', str(t)).strip().strip('"“”\'')
    if not lo <= len(t) <= hi or BUY.search(t) or ODD.search(t) or T.NO.search(t): return ''
    ko = len(re.findall(r'[가-힣ㄱ-ㅎㅏ-ㅣ]', t)); en = len(re.findall(r'[A-Za-z]', t))
    if ko < 3 or en > ko: return ''
    if {n.rstrip('.') for n in nums(t)} - {n.rstrip('.') for n in nums(fact)} - set('12345') - {'10', '100'}: return ''   # 자료에 없는 숫자는 쓰지 못한다
    F = re.sub(r'[\s,]', '', fact); G = re.sub(r'[\s,]', '', t)
    if any(q[0] not in F and q[0] not in ('2배', '3배', '100%', '1원') for q in re.finditer(r'\d[\d.]*(조|억|만|천|%|퍼센트|배|원|달러|포인트|bp)', G)): return ''
    return t
def check(p, C, now):
    """모양·식구·시각·말을 모두 다시 본다. 고칠 수 없으면 None"""
    if not isinstance(p, dict) or p.get('bot') not in C or not re.fullmatch(r'ta-[0-9a-f]{9}', str(p.get('id'))): return None
    f = str(p.get('fact', '')); t, m = ok(p.get('text'), f, 5, 60), ok(p.get('more'), f, 4, 260); ts = p.get('ts')
    if not t or not m or not isinstance(ts, int) or abs(ts - now) > 16 * T.HOUR: return None
    com, seen = [], {t}
    for c in p.get('com', [])[:14]:
        if not isinstance(c, dict): continue
        x = ok(c.get('text'), f); w = c.get('bot')
        if not x or w not in C or x in seen or not isinstance(c.get('ts'), int) or not ts < c['ts'] < ts + 20 * T.HOUR: continue
        o = {'bot': w, 'text': x, 'ts': c['ts']}; seen.add(x)
        if c.get('to') and c['to'] != w and (c['to'] == p['bot'] or any(q['bot'] == c['to'] for q in com)): o['to'] = c['to']
        com.append(o)
    if len(com) < 3: return None
    q = {'id': p['id'], 'bot': p['bot'], 'tag': p['tag'] if p.get('tag') in ('이슈', '토론', '종목 얘기') else '이슈', 'text': t, 'more': m, 'ts': ts, 'com': com, 'k': 'ai'}; s = p.get('src')
    if isinstance(s, dict) and str(s.get('l', '')).startswith('https://'): q['src'] = {'t': str(s.get('t', ''))[:90], 'l': s['l'][:500], 'p': str(s.get('p', ''))[:16]}
    return q

# ── 쓰기
def ask(msg, schema, temp=.95, n=1100):
    b = json.dumps({'messages': msg, 'temperature': temp, 'top_p': .95, 'top_k': 64, 'max_tokens': n, 'response_format': {'type': 'json_schema', 'json_schema': {'name': 'thread', 'strict': True, 'schema': schema}}, 'chat_template_kwargs': {'enable_thinking': False}}).encode()
    with urllib.request.urlopen(urllib.request.Request(URL, b, {'Content-Type': 'application/json'}), timeout=900) as r: return json.loads(json.loads(r.read())['choices'][0]['message']['content'])
def fact_of(k, o, src):
    if src and src.get('t'): return f'기사 제목: {src["t"]} ({src["p"]})'
    if k == 'ev': return f'{o["n"]} 발표가 {o["x"]}{"" if o["x"] in ("오늘", "내일") else " 뒤"}에 있음'
    return f'{KO.get(k, "")}: ' + ' '.join(str(o[q]) for q in ('n', 'p', 'x') if o.get(q))
def write(out):
    now = dt.datetime.now(T.KST); ms = int(now.timestamp() * 1000); C = crew(); old = T.local('talk_ai.json') or {}; seen = old.get('seen', {}); R = random.Random(ms)
    D = {'rank': T.local('rank.json'), 'news': T.fetch('news.json'), 'cal': T.fetch('calendar.json'), 'sig': T.fetch('data.json'), 'names': T.names()}; L = [x for x in T.topics(D, now) if x[2] != 'debate' and 'ai:' + x[1] not in seen]; P = []; t0 = time.time(); kinds = set(); base = ms if now.hour >= 7 else int(now.replace(hour=7, minute=20).timestamp() * 1000)   # 새벽에 돌면 아침 글로 미룬다
    for i in range(THREADS + 2):
        if len(P) >= THREADS or time.time() - t0 > 1500: break
        Q = [x for x in L if x[2] not in kinds] or L
        if not Q: break
        W, key, k, o, src = R.choices(Q, [x[0] ** 2 for x in Q])[0]; L = [x for x in L if x[1] != key]; kinds.add(k); fact = fact_of(k, o, src); ts = base + len(P) * 70 * MIN + R.randrange(4, 50) * MIN
        like = T.LIKE.get(k, 'any'); al = [w for w in C if T.awake(w, ts)]; R.shuffle(al); al.sort(key=lambda w: -(like in LN.WHO[w][2].split())); who = al[:3] + R.sample(al[3:], min(4, max(0, len(al) - 3))); R.shuffle(who); op = who[0]
        cast = '\n'.join(f'- {C[w][0]}: {C[w][1]}. {C[w][2]} 말투: {TONE[LN.WHO[w][0]]}. 시장을 {"좋게" if LN.WHO[w][1] > 0 else "조심스럽게" if LN.WHO[w][1] < 0 else "중립으로"} 봄' for w in who); N = {C[w][0]: w for w in who}
        sch = {'type': 'object', 'properties': {'title': {'type': 'string', 'maxLength': 40}, 'body': {'type': 'string', 'maxLength': 160}, 'comments': {'type': 'array', 'minItems': 7, 'maxItems': 10, 'items': {'type': 'object', 'properties': {'who': {'type': 'string', 'enum': list(N)}, 'to': {'type': 'string', 'enum': ['', *N]}, 'text': {'type': 'string', 'maxLength': 90}}, 'required': ['who', 'to', 'text']}}}, 'required': ['title', 'body', 'comments']}
        msg = [{'role': 'user', 'content': f'''한국 주식 커뮤니티 게시판의 글 하나와 댓글을 써 줘. 등장인물은 모두 성격이 다르고, 진짜 커뮤니티처럼 자연스럽게 말해.

[글감] {fact}
[글쓴이] {C[op][0]}
[등장인물]
{cast}

규칙
1. 글감에 적힌 사실만 써. 제목만 보고 알 수 없는 내용은 단정하지 말고 궁금해하거나 자기 생각으로 말해.
2. 글감에 없는 숫자, 회사 실적, 날짜, 통계를 만들지 마.
3. 사라, 팔아라, 오른다, 내린다 같은 권유나 단정은 하지 마.
4. 서로 의견이 갈리게 해. 누군가는 반박하고, 누군가는 농담하고, 초보는 물어보고, 아는 사람이 쉽게 답해.
5. 댓글은 대부분 한 문장, 가끔 두 문장. 길이를 들쭉날쭉하게. 앞 사람에게 답할 때만 to 에 그 이름을 적고, 글에는 이름을 다시 쓰지 마.
6. 욕, 정치, 실제 사람 비난은 금지. 이모지는 거의 쓰지 마. 등장인물의 말투를 꼭 지켜.
7. 글쓴이 본문은 두세 문장으로, 왜 이 이야기를 꺼냈는지 자기 상황을 섞어 써.
8. 뻔한 말("투자는 신중하게", "좋은 정보 감사합니다")은 쓰지 마.'''}]
        try: J = ask(msg, sch)
        except Exception as e: print('모델 답을 못 읽음', type(e).__name__, str(e)[:120]); continue
        at, com = ts, []
        for c in J.get('comments', []):
            w = N.get(c.get('who')); at = T.wake(w, at + int(R.expovariate(1 / 14) * MIN) + R.randrange(2, 7) * MIN, R) if w else at
            if w: com.append({'bot': w, 'text': c.get('text', ''), 'ts': at, **({'to': N[c['to']]} if c.get('to') in N else {})})
        p = {'id': 'ta-' + hashlib.md5(f'{ts}{key}'.encode()).hexdigest()[:9], 'bot': op, 'tag': '종목 얘기' if k in ('mup', 'mdn', 'vol', 'sur', 'sig') else '이슈', 'text': J.get('title', ''), 'more': J.get('body', ''), 'ts': ts, 'com': com, 'fact': fact, 'key': key, **({'src': src} if src else {})}; q = check(p, C, ms)
        print(f'[{round(time.time() - t0)}초] {fact}\n  {op}: {J.get("title")} / {J.get("body")}'); [print('   ', '통과' if q and any(x['text'] == ok(c['text'], fact) for x in q['com']) else '버림', c['bot'], '→' + c['to'] if c.get('to') else '', c['text']) for c in com]
        if q: P.append(p)
    json.dump({'posts': P}, open(out, 'w', encoding='utf-8'), ensure_ascii=False); print('쓴 글', len(P)); return 0
def merge(src):
    now = int(time.time() * 1000); C = crew(); old = T.local('talk_ai.json') or {}; J = json.load(open(src, encoding='utf-8')); new = [(q, p) for p in J.get('posts', [])[:6] if (q := check(p, C, now))]
    if not new: print('통과한 글이 없다. 그대로 둔다'); return 0
    ids = {q['id'] for q, _ in new}; posts = [p for p in old.get('posts', []) if now - p['ts'] < KEEP_DAY * T.DAY and p['id'] not in ids] + [q for q, _ in new]; seen = {k: v for k, v in old.get('seen', {}).items() if now - v < KEEP_DAY * T.DAY}
    for _, p in new: seen['ai:' + str(p.get('key', ''))[:60]] = now
    posts = sorted(posts, key=lambda p: p['ts'])[-KEEP_N:]; f = os.path.join(T.DATA, 'talk_ai.json')
    with open(f + '.tmp', 'w', encoding='utf-8') as g: json.dump({'v': 1, 'updated': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'posts': posts, 'seen': seen}, g, ensure_ascii=False, separators=(',', ':'))
    os.replace(f + '.tmp', f); print('더한 글', len(new), '모두', len(posts)); return 0
if __name__ == '__main__': sys.exit({'write': write, 'merge': merge}[sys.argv[1]](sys.argv[2]))
