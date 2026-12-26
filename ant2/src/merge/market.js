// 모의투자 가격표: 실제 종가(charts.json, 매일 갱신)와 실시간 시세를 합친다. 예시 가격은 쓰지 않는다.
import { WATCH } from '../../shared/themes.js?v=p2-9';
import { brief } from './facts.js?v=m2-3';
import { UNI, UNI_BY, SECS } from './universe.js?v=m2-10';
// 기존 12종 뒤에 덧붙인다. lev: 원래 상품의 하루 배수, base: 무엇을 따라가나
const MORE = 'GOOGL 구글|AMZN 아마존|META 메타|AVGO 브로드컴|TSM TSMC|PLTR 팔란티어|MU 마이크론|NFLX 넷플릭스|COIN 코인베이스|MSTR 스트래티지|IONQ 아이온큐|RKLB 로켓랩|LLY 일라이릴리|COST 코스트코|SCHD 배당 ETF|JEPQ 나스닥 월배당 ETF|SMH 반도체 ETF|TLT 미국 장기국채|QLD 나스닥100 2배 ETF|NVDL 엔비디아 2배 ETF|TSLL 테슬라 2배 ETF|PLTU 팔란티어 2배 ETF|AMDL AMD 2배 ETF|BITX 비트코인 2배 ETF';
const LEV = { SOXL: [3, '반도체지수(SOX)'], TQQQ: [3, '나스닥100'], KORU: [3, '한국 주식'], QLD: [2, '나스닥100'], NVDL: [2, '엔비디아'], TSLL: [2, '테슬라'], PLTU: [2, '팔란티어'], AMDL: [2, 'AMD'], BITX: [2, '비트코인'] };
// 실시간 시세를 함께 보는 종목(기존 36종 그대로). 나머지는 하루 한 번 종가와, 열어 봤을 때의 시세 한 건만 쓴다
export const WATCHM = [...WATCH, ...MORE.split('|').map(s => { const i = s.indexOf(' '), sym = s.slice(0, i); return { sym, name: s.slice(i + 1), theme: brief(sym), lev: !!LEV[sym] }; })];
export const GAME_X = 3;
const KR_RE = /\.K[SQ]$/;
export const isKR = sym => KR_RE.test(String(sym));
/** 1달러 = 1,400원. 실제 환율이 아니라 게임에서만 쓰는 고정 값이다. 바꾸면 가진 종목의 평단 표시가 달라지므로 바꾸지 않는다 */
export const KRW = 1400;
export const FX_TEXT = '게임 환율 1달러 = ' + KRW.toLocaleString('en-US') + '원(고정)';
/** 원 → 달러 만분의 1(정수). 화면·주문·장부가 모두 이 정수 하나를 쓴다 */
export const wonToP4 = won => (BigInt(Math.round(won)) * 10000n * 2n + BigInt(KRW)) / (2n * BigInt(KRW));
export const p4ToWon = p4 => Number((BigInt(p4) * BigInt(KRW) + 5000n) / 10000n);
/** 가격 글자: 한국은 원, 미국은 달러 */
export const priceText = (sym, p4) => p4 == null ? '—' : isKR(sym) ? p4ToWon(p4).toLocaleString('en-US') + '원' : '$' + (Number(p4) / 10000).toFixed(2);
// ── 전체 종목: 36종이 먼저(이름은 예전 그대로), 그다음 큰 회사, 나머지, 끝에 시세 준비 중
export const BY = new Map(WATCHM.map(w => [w.sym, w]));
for (const w of WATCHM) w.u = UNI_BY.get(w.sym);
export const ALLM = [...WATCHM, ...UNI.filter(u => !BY.has(u.s)).map(u => ({ sym: u.s, name: u.n, theme: u.biz, lev: u.k === 'lev', u })).sort((a, b) => rankOf(a.u) - rankOf(b.u))];
for (const w of ALLM) BY.set(w.sym, w);
function rankOf(u) { return (u.priced ? 0 : 10) + (u.tags.includes('대형') ? 0 : u.k === 'stock' ? 1 : u.k === 'etf' ? 2 : 3); }
export const nameOf = sym => BY.get(sym)?.name || sym;
/** 코드에서 거래소 꼬리표를 뗀 짧은 글자 */
export const codeOf = sym => String(sym).replace(KR_RE, '');
function levOf(sym) { if (LEV[sym]) return LEV[sym]; const w = BY.get(sym); if (!w?.lev || w.u?.tags.includes('인버스')) return null; return [w.u.tags.includes('3배') ? 3 : 2, w.name.replace(/^(KODEX|TIGER|ACE|SOL|RISE|PLUS) /, '').replace(/ ?[23]배.*$|레버리지$/, '').trim() || '원래 지수']; }

// ── 종목 찾기: 이름·코드·하는 일·분야, 첫소리(ㅅㅅㅈㅈ)
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const choOf = s => [...String(s)].map(c => { const n = c.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? CHO[Math.floor(n / 588)] : c; }).join('').replace(/\s/g, '').toUpperCase();
const norm = s => String(s).replace(/\s/g, '').toUpperCase();
export function matchW(w, term) {
  const t = norm(term); if (!t) return true;
  if (!w.q) { w.q = norm(w.name + '|' + w.sym + '|' + (w.u ? w.u.n + '|' + w.u.biz + '|' + w.u.sec : w.theme)); w.c = choOf(w.name); }
  return w.q.includes(t) || (/[ㄱ-ㅎ]/.test(t) && w.c.includes(t));
}
// ── 유형. [이름, 묶음, 고르는 법, 뜻]
const tag = t => w => !!w.u?.tags.includes(t), sec = (...a) => w => a.includes(w.u?.sec);
export const TYPES = [
  ['기술주', '많이 찾는 유형', w => w.u?.k === 'stock' && ['반도체', '소프트웨어·AI', '전자·IT기기', '인터넷·미디어'].includes(w.u.sec), '반도체·소프트웨어·전자·인터넷 회사예요.'],
  ['대형주', '많이 찾는 유형', tag('대형'), '회사 전체 값이 아주 큰 회사예요.'],
  ['성장주', '많이 찾는 유형', tag('성장'), '매출이 빠르게 늘 것으로 기대받는 회사예요. 기대가 식으면 크게 내리기도 해요.'],
  ['가치주', '많이 찾는 유형', tag('가치'), '버는 돈이나 가진 재산에 견줘 값이 낮은 편이라고 이야기되는 회사예요.'],
  ['배당', '많이 찾는 유형', tag('배당'), '번 돈의 일부를 주주에게 나눠 주는 종목이에요. 금액은 줄거나 없어질 수 있어요.'],
  ['월배당', '많이 찾는 유형', tag('월배당'), '나눠 주는 돈을 달마다 주는 종목이에요. 금액은 달라질 수 있어요.'],
  ['필수소비', '많이 찾는 유형', tag('필수소비'), '먹을거리·생활용품처럼 늘 사는 물건을 파는 회사예요.'],
  ['리츠', '많이 찾는 유형', tag('리츠'), '건물을 사서 받은 임대료를 나눠 주는 회사예요.'],
  ['ETF', '상품', w => w.u?.k === 'etf', '여러 종목을 한 바구니에 담아 주식처럼 사고파는 상품이에요.'],
  ['레버리지', '상품', w => w.u?.k === 'lev' && !w.u.tags.includes('인버스'), '하루 움직임을 2배나 3배로 따라가는 상품이에요. 오래 들고 있으면 몇 배가 그대로 유지되지 않아요.'],
  ['인버스', '상품', tag('인버스'), '따라가는 것이 내리면 오르고, 오르면 내리는 상품이에요.'],
  ['S&P500', '지수에 든 종목', tag('S&P500'), '미국 대표 기업 500개를 모은 지수예요.'],
  ['나스닥100', '지수에 든 종목', tag('나스닥100'), '나스닥에 상장된 큰 회사 100개를 모은 지수예요.'],
  ['다우30', '지수에 든 종목', tag('다우'), '미국 대표 기업 30개를 모은 지수예요.'],
  ['코스피200', '지수에 든 종목', tag('코스피200'), '코스피 대표 기업 200개를 모은 지수예요.'],
  ...SECS.map(s => [s, '분야', sec(s), ''])
].map(([n, g, f, d]) => ({ n, g, f, d }));
export const TYPE_BY = new Map(TYPES.map(t => [t.n, t]));
export const MARKETS = [['all', '전체'], ['US', '미국'], ['KR', '한국'], ['held', '보유'], ['fav', '즐겨찾기']];
export const SORTS = [['base', '기본'], ['name', '이름'], ['up', '많이 오른'], ['down', '많이 내린'], ['fav', '내 관심 먼저'], ['div', '배당형 먼저']];
/** 조건에 맞는 종목을 순서대로. chg(sym) 는 실제 하루 등락률(%) 또는 null */
export function findW({ term = '', market = 'all', type = '', sort = 'base', held = new Set(), fav = new Set(), chg = () => null }) {
  const T = TYPE_BY.get(type), L = ALLM.filter(w => (market === 'all' || (market === 'held' ? held.has(w.sym) : market === 'fav' ? fav.has(w.sym) : (isKR(w.sym) ? 'KR' : 'US') === market)) && (!T || T.f(w)) && matchW(w, term));
  if (term) { const t = norm(term), sc = w => w.sym === t || codeOf(w.sym) === t || norm(w.name) === t ? 0 : codeOf(w.sym).startsWith(t) || norm(w.name).startsWith(t) || w.c.startsWith(t) ? 1 : 2; L.sort((a, b) => sc(a) - sc(b)); }
  if (sort === 'fav') L.sort((a, b) => fav.has(b.sym) - fav.has(a.sym));
  if (sort === 'div') { const v = w => w.u?.tags.includes('월배당') ? 0 : w.u?.tags.includes('배당') ? 1 : 2; L.sort((a, b) => v(a) - v(b)); }
  if (sort === 'name') L.sort((a, b) => a.name.localeCompare(b.name, 'ko'));
  if (sort === 'up' || sort === 'down') { const k = sort === 'up' ? -1 : 1, v = w => { const c = chg(w.sym); return c == null ? Infinity : c * k; }; L.sort((a, b) => { const x = v(a), y = v(b); return x === y ? 0 : x < y ? -1 : 1; }); }
  return L;
}
// ── 한국장 달력(평일 09:00~15:30). 휴장일은 2026년 말과 2027년만 적었다. 틀려도 '종가 기다리는 중'으로 잠기는 쪽이다. 거래소 공지로 해마다 확인 필요
const KRX_OFF = new Set('261225 261231 270101 270208 270209 270301 270505 270513 270719 270816 270914 270915 270916 271004 271011 271227 271231'.split(' '));
const kstDay = ms => new Date(ms + 324e5).toISOString().slice(2, 10).replace(/-/g, ''), kstWd = ms => new Date(ms + 324e5).getUTCDay();
const krDay = ms => kstWd(ms) % 6 !== 0 && !KRX_OFF.has(kstDay(ms));
export const krCloseTs = day => Date.UTC(2000 + +day.slice(0, 2), +day.slice(2, 4) - 1, +day.slice(4, 6), 6, 30);
export const krOpen = ms => { const m = Math.floor((ms + 324e5) % 864e5 / 6e4); return krDay(ms) && m >= 540 && m < 930; };
export function krLastClose(ms) { for (let i = 0; i < 15; i++) { const t = ms - i * 864e5; if (krDay(t)) { const c = krCloseTs(kstDay(t)); if (c <= ms) return c; } } return null; }
/** 한국 종목 새 주문을 잠그는 까닭. 장중에는 오른 걸 보고 지난 종가로 사는 일이 없게 잠근다 */
export function krLock(q, now) { if (krOpen(now)) return '한국장이 열려 있어요. 오늘 종가가 들어오면 할 수 있어요'; const lc = krLastClose(now); return lc && q.ts < lc - 6e4 ? '오늘 종가를 기다리는 중이에요' : ''; }

// ── 가진 종목 수: 서버 한 칸이 6,000자라 새 종목은 20개까지만 늘린다. 이미 가진 종목은 줄이지 않는다
export const MAX_HOLD = 20;
/** 서버에 적을 글자가 넘치면 끝난 주문 기록을 오래된 것부터 뺀다(가진 종목·예약·돈은 그대로, 이 기기 기록도 그대로) */
export function fitBody(o, cap) {
  let s = JSON.stringify(o); const L = o.invest?.book?.orders; if (s.length <= cap || !L?.length) return s;
  const keep = [...L]; while (s.length > cap) { let i = keep.length - 1; while (i >= 0 && keep[i].status === 'pending') i--; if (i < 0) break; keep.splice(i, 1); s = JSON.stringify({ ...o, invest: { ...o.invest, book: { ...o.invest.book, orders: keep } } }); }
  return s;
}
/** 이/가. 괄호로 끝나면 괄호 앞 글자로 고른다 */
const ga = s => { const t = s.replace(/\([^)]*\)$/, ''), c = t.charCodeAt(t.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '이' : '가'; };
const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
/** 실제 등락 → 게임 등락(한 종목은 −100% 아래로 안 간다) */
export const gameChg = chg => Math.max(-100, chg * GAME_X);
export const pctText = pct;
/** 3배 설명. 2배·3배 상품은 원래 따라가는 것이 1% 움직일 때를 함께 알려 준다 */
export function x3Text(sym, name) { const l = levOf(sym); return l ? l[1] + (/[가-힣]$/.test(l[1]) ? ga(l[1]) : l[1].endsWith(')') ? '가' : '이') + ' 1% 오르면 ' + (isKR(sym) ? '이 상품은' : sym + '는') + ' 약 ' + l[0] + '%, 게임에서는 약 ' + l[0] * GAME_X + '% 올라요. 내릴 때도 같은 크기로 내려요.' : name + ga(name) + ' 실제로 1% 오르면 게임에서는 3%, 2% 오르면 6% 올라요. 내릴 때도 3배로 내려요.'; }
/** 'YYMMDD' 미국 거래일 마감 시각(뉴욕 16시) */
export function closeTs(day) { const y = 2000 + +day.slice(0, 2), m = +day.slice(2, 4) - 1, d = +day.slice(4, 6), t = Date.UTC(y, m, d, 21), h = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t)); return t - (h - 16) * 3600000; }
/** 종가 자료 한 종목 → {p, pc, ts, day} */
export function closeOf(it, sym = '') { if (!it?.d?.length || it.p.length < 2) return null; const n = it.p.length - 1; if (!(it.p[n] > 0)) return null; const pc = it.p[n - 1] > 0 ? it.p[n - 1] : null; return isKR(sym) ? { p: Number(wonToP4(it.p[n])) / 10000, pc: pc && pc / it.p[n] * (Number(wonToP4(it.p[n])) / 10000), ts: krCloseTs(it.d[n]), day: it.d[n] } : { p: it.p[n], pc, ts: closeTs(it.d[n]), day: it.d[n] }; }
export const dayText = ts => new Date(ts).toLocaleDateString('ko-KR', { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
