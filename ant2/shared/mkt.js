// 시장 탭의 계산: 자료 읽기·걸러 내기·지도 배치. 화면(DOM)은 src/merge/mktab.js, 여기는 순수 함수라 시험하기 쉽다.
// 바깥 자료는 모두 믿지 않는다: 모양이 다르면 버리고, 링크는 허용한 주소만 남긴다.
const num = v => typeof v === 'number' && Number.isFinite(v) ? v : null, p2 = n => String(n).padStart(2, '0');
/** 한국 시각 조각 */
export const kst = t => { const d = new Date((typeof t === 'number' ? t : Date.parse(t)) + 324e5); return isNaN(d) ? null : { y: d.getUTCFullYear(), md: (d.getUTCMonth() + 1) + '/' + d.getUTCDate(), hm: p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()), ymd: d.toISOString().slice(0, 10), wd: '일월화수목금토'[d.getUTCDay()] }; };
/** '12/25 03:00'. 오늘이면 시각만 */
export const stamp = (t, now = Date.now()) => { const a = kst(t), b = kst(now); return !a ? '' : a.ymd === b.ymd ? a.hm : a.md + ' ' + a.hm; };

// ── 지수·환율·코인 (Firebase mkt/q, 읽기만)
/** [열쇠, 이름, 소수 자리, 앞 글자, 눌렀을 때 여는 모의투자 종목] */
export const STRIP = [['NASDAQ', '나스닥', 2, '', 'QQQ'], ['SPX', 'S&P500', 2, '', 'SPY'], ['DJI', '다우', 0, '', 'DIA'], ['SOX', '반도체', 2, '', 'SMH'], ['USDKRW', '원/달러', 2, '', ''], ['BTC', '비트코인', 0, '$', ''], ['ETH', '이더리움', 1, '$', ''], ['VIX', 'VIX', 2, '', '']];
export const FULL = { NASDAQ: '나스닥 종합지수', SPX: 'S&P 500 지수', DJI: '다우존스 산업평균지수', SOX: '필라델피아 반도체지수', USDKRW: '원/달러 환율', BTC: '비트코인', ETH: '이더리움', VIX: '변동성 지수 VIX', TNX: '미국 국채 10년물 금리' };
export const POPULAR = ['SOXL', 'KORU', 'NVDA', 'TSLA', 'AAPL', 'QQQ', 'TQQQ', 'SPY', 'DIA'];
/** {p, pc, ts} → {p, chg(%)|null, ts}. 값이 이상하면 null */
export function quote(r) { const p = num(r?.p), pc = num(r?.pc); if (!(p > 0)) return null; const ts = num(r.ts); return { p, chg: pc > 0 ? (p / pc - 1) * 100 : null, diff: pc > 0 ? p - pc : null, ts: ts > 1e12 ? ts : null }; }
export const fmt = (v, d = 2, pre = '') => pre + v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
export const pct = v => v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
export const tone = v => v == null || Math.abs(v) < .005 ? '' : v > 0 ? 'up' : 'dn';
/** 기준 시각 한 줄: 지수 / 환율 / 코인마다 가장 늦은 시각 */
export function stampLine(q, now = Date.now()) { const g = (n, ks) => { const t = Math.max(0, ...ks.map(k => q[k]?.ts || 0)); return t ? n + ' ' + stamp(t, now) : ''; }; return [g('지수', ['NASDAQ', 'SPX', 'DJI', 'SOX']), g('환율', ['USDKRW']), g('코인', ['BTC', 'ETH'])].filter(Boolean).join(' · '); }

// ── 공포·탐욕
export const fgName = s => s < 25 ? '극단적 공포' : s < 45 ? '공포' : s <= 55 ? '중립' : s <= 75 ? '탐욕' : '극단적 탐욕';
/** 실시간(fg.json)과 하루 한 번 자료(data.json) 가운데 새것을 고르고, 구성요소는 그 자료의 날짜를 함께 낸다 */
export function fearGreed(live, market) {
  const a = num(live?.s), at = num(live?.ts), b = num(market?.fg), bd = /^\d{4}-\d\d-\d\d$/.test(market?.date || '') ? market.date : '', bt = bd ? Date.parse(bd + 'T21:00:00Z') : 0, okA = a != null && a >= 0 && a <= 100 && at > 1e12, okB = b != null && b >= 0 && b <= 100;
  const comps = Object.entries(market?.comps || {}).map(([k, v]) => [String(k).slice(0, 8), num(v)]).filter(x => x[1] != null && x[1] >= 0 && x[1] <= 100).slice(0, 7);
  if (!okA && !okB) return null; const useA = okA && (!okB || at >= bt), s = useA ? a : b;
  return { s, name: fgName(s), when: useA ? at : null, day: useA ? '' : bd, was: useA ? [['전날', live.pc], ['1주 전', live.w], ['1달 전', live.m], ['1년 전', live.y]].filter(x => num(x[1]) != null) : [], comps, compDay: comps.length ? bd : '' };
}

// ── 경제 일정
const CALH = new Set(['www.bls.gov', 'www.federalreserve.gov']);
const https = (u, ok) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.username && ok(x.hostname, x) ? x.href : ''; } catch { return ''; } };
export function events(j, now = Date.now(), max = 4) {
  const today = kst(now).ymd, day = s => Date.parse(s + 'T00:00:00Z');
  return (Array.isArray(j?.events) ? j.events : []).filter(x => x && /^\d{4}-\d\d-\d\d$/.test(x.d) && !isNaN(day(x.d)) && x.n && (x.e || x.d) >= today).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0).slice(0, max)
    .map(x => { const n = Math.round((day(x.d) - day(today)) / 864e5); return { n: String(x.n).slice(0, 60), k: String(x.k || ''), left: n, dd: n > 0 ? 'D-' + n : n === 0 ? '오늘' : '진행 중', when: +x.d.slice(5, 7) + '/' + +x.d.slice(8) + '(' + '일월화수목금토'[new Date(day(x.d)).getUTCDay()] + ')' + (x.e ? '~' + +x.e.slice(5, 7) + '/' + +x.e.slice(8) : '') + (/^\d\d:\d\d$/.test(x.t || '') ? ' ' + x.t : ''), url: https(x.src, h => CALH.has(h)), by: /bls\.gov/.test(x.src || '') ? '미국 노동통계국' : /federalreserve/.test(x.src || '') ? '연준' : '' }; });
}
/** '미국 고용보고서 (12월분)' → '고용보고서' */
export const shortEv = n => String(n).replace(/\(.*?\)/g, '').replace(/^미국\s*/, '').replace(/정례회의|소비자물가지수/g, '').trim() || String(n);

// ── 뉴스. 분류와 허용 주소는 루트 news.js 와 같다
export const NSRC = { fed: ['연준(Fed)', 'off'], sec: ['SEC', 'off'], dart: ['DART 공시', 'off'], stk: ['봇 종목', 'stk', 1], krn: ['봇 종목', 'stk'], usj: ['미국 언론', 'usj', 1], krj: ['국내 언론', 'krj'], rd: ['레딧', 'com', 1], st: ['StockTwits', 'com', 1] };
export const NFILT = [['stk', '봇 종목'], ['usj', '미국 언론'], ['krj', '국내 언론'], ['com', '종목 커뮤니티'], ['off', '공식·공시'], ['all', '전체']];
const HOSTS = { fed: /^www\.federalreserve\.gov$/, sec: /^www\.sec\.gov$/, dart: /^dart\.fss\.or\.kr$/, stk: /(^|\.)(yahoo|seekingalpha)\.com$/, st: /(^|\.)stocktwits\.com$/, usj: /(^|\.)(cnbc|marketwatch|wsj|bloomberg|reuters|yahoo)\.com$|^news\.google\.com$/, rd: /(^|\.)reddit\.com$/, pp: /^www\.ppomppu\.co\.kr$/, hn: /^news\.ycombinator\.com$/, krj: /(^|\.)(hankyung\.com|mk\.co\.kr|yna\.co\.kr)$|^news\.google\.com$/, krn: /^news\.google\.com$/ };
const EN_BAD = /\b(fuck\w*|shit\w*|bitch\w*|cunt\w*|dick\w*|cock\w*|puss(y|ies)|ass(hole|es)?|porn\w*|nude\w*|sex\w*|rape\w*|retard\w*|fag\w*|nigg\w*|whore\w*|slut\w*|kill (yourself|myself|himself|herself)|suicid\w*|kys)\b/i, AD = /(t\.me|discord|whats ?app|telegram|join (my|our|the) |free signals|link in bio|dm me)/i;
/** 바깥 사람이 쓴 글: 거친 말·광고·연락처가 있으면 싣지 않는다. chk 는 guard.check */
export const cleanPost = (t, chk) => { const s = String(t || ''); return s.trim().length > 3 && !EN_BAD.test(s) && !AD.test(s) && !(chk && chk(s)); };
export function news(j, chk) {
  const seen = new Set(), L = [];
  for (const i of Array.isArray(j?.items) ? j.items : []) {
    const S = NSRC[i?.s]; if (!S || typeof i.t !== 'string' || !i.t.trim() || isNaN(Date.parse(i.d))) continue; const l = https(i.l, h => HOSTS[i.s].test(h)); if (!l || seen.has(l)) continue;
    if (S[1] === 'com' && !cleanPost(i.t, chk)) continue; seen.add(l);
    L.push({ s: i.s, g: S[1], en: !!S[2] && !/[가-힣]/.test(i.t), t: i.t.trim().slice(0, 220), l: i.l, d: Date.parse(i.d), tk: typeof i.tk === 'string' ? i.tk : '', co: typeof i.co === 'string' ? i.co : '', pub: String(i.pub || S[0]).slice(0, 40) });
  }
  return L.sort((a, b) => b.d - a.d);
}
/** 레딧: 모아 둔 뉴스의 rd 와 community.json 을 합친다 */
export function redditOf(list, com, chk) {
  const L = list.filter(i => i.s === 'rd'), seen = new Set(L.map(i => i.l));
  for (const i of Array.isArray(com?.reddit?.items) ? com.reddit.items : []) { const l = https(i?.l, h => HOSTS.rd.test(h)); if (!l || seen.has(i.l) || isNaN(Date.parse(i.d)) || !cleanPost(i.t, chk)) continue; seen.add(i.l); L.push({ s: 'rd', g: 'com', en: !/[가-힣]/.test(i.t), t: String(i.t).trim().slice(0, 220), l: i.l, d: Date.parse(i.d), tk: '', co: '', pub: 'r/' + String(i.sub || 'stocks').slice(0, 24) }); }
  return L;
}
/** 뽐뿌 공식 RSS 의 새 글(community.json 의 kr) */
export function ppomppuOf(com, chk) {
  const seen = new Set(), L = []; for (const i of Array.isArray(com?.kr?.items) ? com.kr.items : []) { const l = https(i?.l, h => HOSTS.pp.test(h)); if (!l || seen.has(l) || isNaN(Date.parse(i.d)) || !cleanPost(i.t, chk)) continue; seen.add(l); L.push({ s: 'pp', g: 'com', en: false, t: String(i.t).trim().slice(0, 220), l, d: Date.parse(i.d), tk: '', co: '', pub: String(i.pub || '뽐뿌').slice(0, 24) }); }
  return L;
}
/** 해커뉴스 인기글(community.json 의 hn). 추천 많은 순서 그대로 */
export function hackerOf(com, chk) {
  const seen = new Set(), L = []; for (const i of Array.isArray(com?.hn?.items) ? com.hn.items : []) { const l = https(i?.l, h => HOSTS.hn.test(h)); if (!l || seen.has(l) || isNaN(Date.parse(i.d)) || !cleanPost(i.t, chk)) continue; seen.add(l); L.push({ s: 'hn', g: 'com', en: !/[가-힣]/.test(i.t), t: String(i.t).trim().slice(0, 220), l, d: Date.parse(i.d), tk: '', co: '', pub: '해커뉴스', n: num(i.n) }); }
  return L;
}
/** 자동번역한 제목. 커뮤니티 글은 어디 글인지도 앞에 붙인다: (번역)(스톡트윗) … */
const FROM = { st: '스톡트윗', rd: '레딧', hn: '해커뉴스' };
export const koTitle = (i, ko) => '(번역)' + (FROM[i.s] ? '(' + FROM[i.s] + ')' : '') + ' ' + ko;
/** 번역기에 보내기 전 다듬기: 종목 꼬리표는 살리고 주소와 줄바꿈은 뺀다 */
export const forKo = t => String(t).replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim();
/** 외국인 매매를 다룬 국내 기사. side: 'buy'(사는 쪽) | 'sell'(파는 쪽) */
export const foreignOf = (list, side) => list.filter(i => /외국인|외인/.test(i.t) && (/krj|krn/.test(i.s)) && (side === 'sell' ? /순매도|팔자|팔았|팔아|매도|이탈|던[져졌]/ : /순매수|사자|샀|사들|매수|담았|담은|쓸어/).test(i.t));
/** 종목 창의 관련 뉴스: 코드가 낱말로 들어 있거나 한국 이름이 제목에 있을 때만(짧은 코드는 $·괄호가 있거나 자료에 꼬리표가 있을 때) */
export function newsFor(list, sym, name, max = 2) {
  const code = String(sym).replace(/\.K[SQ]$/, ''), e = code.replace(/[^A-Za-z0-9]/g, '\\$&'), kr = /\.K[SQ]$/.test(sym), re = kr ? null : new RegExp(code.length < 3 ? '(\\$' + e + '|[(:]\\s*' + e + ')(?![A-Za-z0-9])' : '(^|[^A-Za-z0-9])' + e + '(?![A-Za-z0-9])'), nm = String(name || '').replace(/\s*(ETF|2배|3배).*$/, '').trim(), ko = /^[가-힣A-Za-z0-9&·]*[가-힣]{2,}/.test(nm) && nm.length >= 3 ? nm : '';
  return list.filter(i => i.g !== 'com' && (i.tk === sym || (re && re.test(i.t)) || (ko && i.t.includes(ko)))).slice(0, max);
}

// ── 히트맵
export const heatRows = (j, mk) => (Array.isArray(j?.[mk]) ? j[mk] : []).filter(r => Array.isArray(r) && r.length >= 6 && r[3] > 0 && r[4] > 0 && typeof r[0] === 'string').map(r => ({ k: r[0], n: String(r[1]), g: String(r[2]), v: r[3], p: r[4], chg: r[5] > 0 ? (r[4] / r[5] - 1) * 100 : null }));
/** 게임 종목 코드: KS005930 → 005930.KS */
export const symOf = k => /^K[SQ]\d/.test(k) ? k.slice(2) + '.' + k.slice(0, 2) : k;
/** 칸을 되도록 정사각형에 가깝게 나누는 배치(squarified treemap) */
export function squarify(items, x, y, w, h) {
  const out = [], arr = items.slice().sort((a, b) => b.v - a.v), tot = arr.reduce((s, i) => s + i.v, 0); if (!tot || w < 1 || h < 1) return out;
  const sc = w * h / tot, A = i => i.v * sc, worst = (row, side) => { const s = row.reduce((t, i) => t + A(i), 0), mx = A(row[0]), mn = A(row.at(-1)); return Math.max(side * side * mx / (s * s), s * s / (side * side * mn)); };
  let row = [], i = 0; const flush = () => { const s = row.reduce((t, q) => t + A(q), 0), th = s / Math.min(w, h); let pos = 0; for (const q of row) { const len = A(q) / th; out.push(w >= h ? { it: q, x, y: y + pos, w: th, h: len } : { it: q, x: x + pos, y, w: len, h: th }); pos += len; } if (w >= h) { x += th; w -= th; } else { y += th; h -= th; } row = []; };
  while (i < arr.length) { const side = Math.min(w, h); if (!row.length || worst([...row, arr[i]], side) <= worst(row, side)) row.push(arr[i++]); else flush(); }
  if (row.length) flush(); return out;
}
/** 분야 묶음 → 칸. 작은 분야는 이름줄을 빼서 칸을 살린다 */
/** k < 1 이면 큰 회사와 작은 회사의 칸 차이를 줄인다(크게 보기에서 작은 회사 이름도 보이게) */
export function heatLayout(rows0, W, H, k = 1) {
  const rows = k === 1 ? rows0 : rows0.map(r => ({ ...r, v: r.v ** k })), by = new Map(); for (const r of rows) { if (!by.has(r.g)) by.set(r.g, []); by.get(r.g).push(r); }
  return squarify([...by].map(([g, L]) => ({ g, L, v: L.reduce((s, r) => s + r.v, 0) })), 0, 0, W, H).map(q => { const hd = q.h > 46 && q.w > 44 ? 14 : 0; return { g: q.it.g, x: q.x, y: q.y, w: q.w, h: q.h, hd, tiles: squarify(q.it.L, q.x + .5, q.y + hd + .5, q.w - 1, q.h - hd - 1).map(t => ({ r: t.it, x: t.x + .6, y: t.y + .6, w: t.w - 1.2, h: t.h - 1.2 })) }; });
}
export const heatFont = (name, w, h) => { const f = Math.min(w / ([...name].reduce((s, c) => s + (c.charCodeAt(0) > 255 ? 1.02 : .66), 0) + .5), h * .42, 22); return f < 8 ? 0 : f; };
/** 크게 보기의 글자: 한 줄로 안 들어가면 두 줄로 나눈다. {f, lines} 또는 null */
export function heatText(name, w, h, min = 7, max = 20) {
  const wd = s => [...s].reduce((t, c) => t + (c.charCodeAt(0) > 255 ? 1 : /[ilI.·]/.test(c) ? .4 : .66), 0) + .3, C = [...name], one = Math.min(w / wd(name), h * .62, max); let best = one >= min ? { f: one, lines: [name] } : null;
  if (C.length >= 4 && (!best || one < 10)) for (let i = 2; i <= C.length - 2; i++) { const a = C.slice(0, i).join(''), b = C.slice(i).join(''), f = Math.min(w / Math.max(wd(a), wd(b)), h * .4, max); if (f >= min && f > (best?.f || 0) * 1.15) best = { f, lines: [a, b] }; }
  return best;
}
/** 분야마다 시가총액으로 무게를 둔 평균 등락. 많이 오른 분야부터 */
export function sectors(rows) {
  const by = new Map(); for (const r of rows) if (r.chg != null) { const q = by.get(r.g) || by.set(r.g, { g: r.g, v: 0, s: 0, up: 0, dn: 0, n: 0 }).get(r.g); q.v += r.v; q.s += r.v * r.chg; q.n++; if (r.chg > 0) q.up++; else if (r.chg < 0) q.dn++; }
  return [...by.values()].map(q => ({ g: q.g, chg: q.s / q.v, up: q.up, dn: q.dn, n: q.n })).sort((a, b) => b.chg - a.chg);
}
export function heatColor(chg) { if (chg == null) return '#6d6a72'; const t = Math.max(-1, Math.min(1, chg / 3)), a = Math.pow(Math.abs(t), .75), b = [92, 88, 100], g = t >= 0 ? [205, 34, 52] : [30, 88, 205]; return 'rgb(' + b.map((v, i) => Math.round(v + (g[i] - v) * a)).join(',') + ')'; }

// ── 순위
export const volText = v => v >= 1e8 ? (v / 1e8).toFixed(1) + '억 주' : v >= 1e4 ? Math.round(v / 1e4).toLocaleString('en-US') + '만 주' : Math.round(v).toLocaleString('en-US') + '주';
const okSym = s => typeof s === 'string' && /^[A-Z0-9][A-Z0-9.-]{0,11}$/.test(s);
/** 거래대금: 달러는 억 달러, 원은 억 원·조 원 */
export const valText = (v, kr) => kr ? (v >= 1e12 ? (v / 1e12).toFixed(1) + '조 원' : Math.round(v / 1e8).toLocaleString('en-US') + '억 원') : v >= 1e8 ? (v / 1e8).toFixed(v >= 1e10 ? 0 : 1) + '억 달러' : Math.round(v / 1e4).toLocaleString('en-US') + '만 달러';
/** 레버가치 공탐지수(rank.json 의 lg). 모양이 틀리면 null */
export function lgOf(j, mk) {
  const q = j?.lg?.[mk], s = num(q?.s); if (s == null || s < 0 || s > 100) return null;
  return { s, name: fgName(s), day: /^\d{6}$/.test(q.date || '') ? +q.date.slice(2, 4) + '/' + +q.date.slice(4) : '', comps: (Array.isArray(q.comps) ? q.comps : []).filter(c => Array.isArray(c) && num(c[1]) != null && c[1] >= 0 && c[1] <= 100).slice(0, 7).map(c => [String(c[0]).slice(0, 10), c[1], String(c[2] || '').slice(0, 60)]), was: (Array.isArray(q.was) ? q.was : []).filter(c => Array.isArray(c) && num(c[1]) != null).slice(0, 4).map(c => [String(c[0]).slice(0, 6), c[1]]) };
}
export function rankOf(j, kind, mk) {
  if (kind === 'hot' && mk !== 'kr') { const L = (Array.isArray(j?.hot?.items) ? j.hot.items : []).filter(r => Array.isArray(r) && okSym(r[0])).slice(0, 10).map(r => ({ s: r[0], t: String(r[1] || '').slice(0, 60), p: num(r[2]), chg: r[2] > 0 && r[3] > 0 ? (r[2] / r[3] - 1) * 100 : null, v: null, has: !!r[4] })); return { at: /^\d{4}-\d\d-\d\dT\d\d/.test(j?.hot?.at || '') ? Date.parse(j.hot.at.slice(0, 13) + ':00:00Z') : null, day: '', open: false, list: L }; }
  const q = j?.[mk] || {}; return { at: isNaN(Date.parse(j?.updated)) ? null : Date.parse(j.updated), day: /^\d{6}$/.test(q.date || '') ? +q.date.slice(2, 4) + '/' + +q.date.slice(4) : '', open: !!q.open, list: (Array.isArray(q[kind === 'hot' ? 'sur' : kind]) ? q[kind === 'hot' ? 'sur' : kind] : []).filter(r => Array.isArray(r) && okSym(r[0]) && r[1] > 0 && r[3] > 0).slice(0, 10).map(r => ({ s: r[0], t: '', p: r[1], chg: r[2] > 0 ? (r[1] / r[2] - 1) * 100 : null, v: r[3], x: num(r[4]), has: true })) };
}

// ── 종가 덧붙이기: closes.json(뒤를 맞춘 배열) → charts.json 과 같은 모양
export function mergeCloses(items, j) {
  const add = []; if (!j || typeof j.items !== 'object' || !j.items) return add;
  for (const [s, a] of Object.entries(j.items)) {
    if (items[s] || !Array.isArray(a)) continue; const D = /\.K[SQ]$/.test(s) ? j.kr : j.us; if (!Array.isArray(D) || a.length > D.length) continue;
    const o = D.length - a.length, d = [], p = []; a.forEach((v, i) => { if (typeof v === 'number' && v > 0 && /^\d{6}$/.test(D[o + i])) { d.push(D[o + i]); p.push(v); } }); if (d.length < 2) continue; items[s] = { d, p }; add.push(s);
  }
  return add;
}

// ── 종목 창의 60일 선
export function lineOf(it, W, H, avg = null, n = 60, pad = [10, 6, 18, 6]) {
  if (!it?.p?.length) return null; const P = [], D = []; it.p.slice(-n).forEach((v, i, a) => { if (v > 0) { P.push(v); D.push(it.d[it.d.length - a.length + i]); } }); if (P.length < 5) return null;
  let lo = Math.min(...P), hi = Math.max(...P); const far = avg > 0 && (avg < lo - (hi - lo) * .8 || avg > hi + (hi - lo) * .8); if (avg > 0 && !far) { lo = Math.min(lo, avg); hi = Math.max(hi, avg); } if (hi === lo) { hi *= 1.01; lo *= .99; }
  const X = i => pad[3] + i / (P.length - 1) * (W - pad[1] - pad[3]), Y = v => pad[0] + (hi - v) / (hi - lo) * (H - pad[0] - pad[2]);
  return { pts: P.map((v, i) => [X(i), Y(v)]), last: P.at(-1), chg: P.length > 1 ? (P.at(-1) / P.at(-2) - 1) * 100 : null, span: (P.at(-1) / P[0] - 1) * 100, lo: Math.min(...P), hi: Math.max(...P), d0: D[0], d1: D.at(-1), n: P.length, avgY: avg > 0 ? (far ? (avg > hi ? pad[0] : H - pad[2]) : Y(avg)) : null, far };
}
