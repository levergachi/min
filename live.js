// =====================================================================
//  live.js — 시세 공급 + 실시간 방(법당) 백엔드 (계산기·법당 공용)
//
//  모드
//   - firebase : config.firebase 가 있으면. 누구나 같은 방에서 만남.
//                시세는 DB의 prices/ 노드를 모두가 구독하고,
//                Finnhub 조회는 '대표 1명(lease)'만 해서 무료 한도를 지킴.
//                노트북 송신 스크립트(price_pusher.py)가 최근 값을 쓰고 있으면 그 값을 우선.
//   - local    : 설정이 없거나 연결 실패. 같은 브라우저의 탭끼리 BroadcastChannel 로만 연결.
//                시세는 finnhubKey 가 있으면 직접 조회, 없으면 수동 입력.
//
//  어떤 경우에도 가짜 시세·가짜 접속자를 만들지 않는다.
// =====================================================================

const FB_VER = "10.12.2";
const SYMS = ["KORU", "SOXL"];                       // ETF
const IDX = ["NASDAQ", "KOSPI", "SOX", "USDKRW"];      // 지수·환율
const ALL = SYMS.concat(IDX);
// Finnhub 무료 키로는 지수 시세가 안 나오므로 '대용 ETF'를 쓰고, 반드시 proxy 표시를 붙인다
const FINNHUB_MAP = { KORU: "KORU", SOXL: "SOXL", NASDAQ: "QQQ", KOSPI: "EWY", SOX: "SOXX" };
// ---- 시장 보드(히트맵·차트·테이프)용 종목. w = 대략적인 시총 비중(타일 면적용, 상대값) ----
export const MKT = [
  ["NVDA", "엔비디아", "기술", 4500], ["MSFT", "마이크로소프트", "기술", 3600], ["AAPL", "애플", "기술", 3800], ["AVGO", "브로드컴", "기술", 1600], ["ORCL", "오라클", "기술", 700], ["PLTR", "팔란티어", "기술", 450], ["AMD", "AMD", "기술", 380], ["CSCO", "시스코", "기술", 280], ["IBM", "IBM", "기술", 260], ["CRM", "세일즈포스", "기술", 240], ["MU", "마이크론", "기술", 250], ["ADBE", "어도비", "기술", 150], ["QCOM", "퀄컴", "기술", 180], ["TXN", "TI", "기술", 170], ["INTU", "인튜이트", "기술", 180], ["NOW", "서비스나우", "기술", 190], ["AMAT", "어플라이드", "기술", 200], ["LRCX", "램리서치", "기술", 180], ["KLAC", "KLA", "기술", 130], ["ADI", "ADI", "기술", 120], ["ARM", "ARM", "기술", 150], ["INTC", "인텔", "기술", 180], ["ANET", "아리스타", "기술", 170], ["PANW", "팔로알토", "기술", 130], ["CRWD", "크라우드스트라이크", "기술", 120], ["MRVL", "마벨", "기술", 80], ["DELL", "델", "기술", 90], ["SMCI", "슈퍼마이크로", "기술", 30],
  ["GOOGL", "알파벳", "커뮤니케이션", 3400], ["META", "메타", "커뮤니케이션", 1700], ["NFLX", "넷플릭스", "커뮤니케이션", 450], ["TMUS", "T모바일", "커뮤니케이션", 260], ["DIS", "디즈니", "커뮤니케이션", 200], ["T", "AT&T", "커뮤니케이션", 190], ["VZ", "버라이즌", "커뮤니케이션", 170],
  ["AMZN", "아마존", "경기소비재", 2400], ["TSLA", "테슬라", "경기소비재", 1400], ["HD", "홈디포", "경기소비재", 380], ["MCD", "맥도날드", "경기소비재", 220], ["BKNG", "부킹", "경기소비재", 170], ["NKE", "나이키", "경기소비재", 90], ["SBUX", "스타벅스", "경기소비재", 100],
  ["JPM", "JP모건", "금융", 820], ["V", "비자", "금융", 680], ["MA", "마스터카드", "금융", 520], ["BAC", "BofA", "금융", 380], ["WFC", "웰스파고", "금융", 270], ["GS", "골드만", "금융", 250], ["MS", "모건스탠리", "금융", 240], ["AXP", "아멕스", "금융", 220], ["BLK", "블랙록", "금융", 170], ["COIN", "코인베이스", "금융", 80],
  ["LLY", "일라이릴리", "헬스케어", 900], ["JNJ", "J&J", "헬스케어", 460], ["ABBV", "애브비", "헬스케어", 400], ["UNH", "유나이티드헬스", "헬스케어", 300], ["MRK", "머크", "헬스케어", 250], ["TMO", "써모피셔", "헬스케어", 210], ["ISRG", "인튜이티브", "헬스케어", 190], ["PFE", "화이자", "헬스케어", 150],
  ["WMT", "월마트", "필수소비재", 850], ["COST", "코스트코", "필수소비재", 420], ["PG", "P&G", "필수소비재", 360], ["KO", "코카콜라", "필수소비재", 300], ["PEP", "펩시", "필수소비재", 200], ["PM", "필립모리스", "필수소비재", 240],
  ["GE", "GE에어로", "산업재", 300], ["CAT", "캐터필러", "산업재", 250], ["RTX", "RTX", "산업재", 230], ["UBER", "우버", "산업재", 190], ["HON", "하니웰", "산업재", 140], ["BA", "보잉", "산업재", 160], ["ETN", "이튼", "산업재", 140], ["VRT", "버티브", "산업재", 60],
  ["XOM", "엑슨모빌", "에너지·유틸", 480], ["CVX", "셰브론", "에너지·유틸", 290], ["CEG", "컨스텔레이션", "에너지·유틸", 110], ["VST", "비스트라", "에너지·유틸", 65], ["NEE", "넥스트에라", "에너지·유틸", 160],
  ["TSM", "TSMC", "해외 반도체", 1400], ["ASML", "ASML", "해외 반도체", 350]
];
// 차트·테이프용 추가 시세 (키 → Finnhub 심볼). 10년 국채 수익률은 무료로 못 받아 '미국채 7-10년 ETF(IEF)'로 대용한다.
const XMAP = { IEF: "IEF", BTC: "BINANCE:BTCUSDT" };
export const XQ_KEYS = MKT.map(m => m[0]).concat(Object.keys(XMAP));
const XSYM = k => XMAP[k] || k;
export const CHART_KEYS = ["KORU", "SOXL", "NASDAQ", "TNX", "BTC"];
const mkt = { q: {}, h: {}, fg: null, opt: {}, news: null };
// v16: 이용자 '내 종목' 시세 요청 (송신기가 1분 안에 받아 옴, 미국 종목은 Finnhub 로 즉시)
let reqImpl = null; const reqSeen = {};
export function reqQuote(k) { k = String(k || '').toUpperCase(); if (!/^(KS|KQ)[0-9A-Z]{6}$|^[A-Z][A-Z0-9]{0,6}$/.test(k)) return false; if (reqSeen[k] && Date.now() - reqSeen[k] < 10 * 60000) return true; reqSeen[k] = Date.now(); if (reqImpl) reqImpl(k); return true; }
const mktSubs = new Set();
function emitMkt() { mktSubs.forEach(fn => { try { fn(mkt); } catch (e) { console.error(e); } }); }
export function onMarket(fn) { mktSubs.add(fn); fn(mkt); return () => mktSubs.delete(fn); }
export function getMarket() { return mkt; }
const parseHist = str => String(str || "").split(";").map(x => x.split(",")).filter(a => a.length === 2).map(a => [+a[0], +a[1]]).filter(a => isFinite(a[0]) && a[1] > 0);
const T0 = 1767225600000; // 2026-01-01 (분 단위 인덱스 기준)
export const histMin = ms => Math.floor((ms - T0) / 60000);
export const histMs = m => T0 + m * 60000;

export const META = {
  KORU:   { label: "KORU", unit: "$", dec: 2 },
  SOXL:   { label: "SOXL", unit: "$", dec: 2 },
  NASDAQ: { label: "나스닥", unit: "pt", dec: 2, proxyLabel: "나스닥 대용(QQQ)" },
  KOSPI:  { label: "코스피", unit: "pt", dec: 2, proxyLabel: "한국 대용(EWY)" },
  SOX:    { label: "필라델피아 반도체", unit: "pt", dec: 2, proxyLabel: "반도체 대용(SOXX)" },
  USDKRW: { label: "원/달러", unit: "원", dec: 1 }
};
const CFG = Object.assign({ firebase: null, finnhubKey: "", priceRefreshSec: 15, roomCapacity: 100, channels: 3 }, window.LEVER_CONFIG || {});
// 채널(방) — ch1 … chN. 2D·3D 가 같은 이름을 써서 같은 채널끼리 만남.
// ※ Firebase 무료(Spark) 요금제는 데이터베이스 전체 '동시 접속 100명' 제한이 있음.
//   채널 정원(roomCapacity)을 300으로 두어도, Spark 에서는 사이트 전체 동시 접속이 100명에서 막힘 → Blaze(종량제)로 바꾸면 해제.
export const ROOM_CAP = Math.max(2, Math.min(2000, Math.floor(Number(CFG.roomCapacity) || 100)));
export const N_CHANNELS = Math.max(1, Math.min(30, Math.floor(Number(CFG.channels) || 3)));
export const CHANNELS = Array.from({ length: N_CHANNELS }, (_, i) => "ch" + (i + 1));
export function channelNo(room) { const m = /^ch(\d{1,2})$/.exec(String(room || "")); return m ? +m[1] : 0; }
const REFRESH = Math.max(10, Number(CFG.priceRefreshSec) || 15) * 1000;
const PUSHER_FRESH_MS = 3 * 60 * 1000; // 송신기(야후·프리/애프터 포함)가 최근 3분 안에 쓴 값은 Finnhub 로 덮지 않음
const wtOf = q => (q && (q.wt || q.ts)) || 0;
const STALE_MS = 75 * 1000; // 이 시간 동안 신호가 없으면 나간 사람으로 보고 숨김(유령 방지)

export const CLOUD_MAX = 1e300; // 규칙(database.rules.json)의 pts·p 상한과 같아야 함
function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function clampStr(s, n) { return String(s == null ? "" : s).replace(/[\u0000-\u001f]/g, "").slice(0, n); }

// ---------------- 미국 거래 세션 (뉴욕 시간 기준) ----------------
export function usSession(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false
  }).formatToParts(now);
  const g = t => (parts.find(p => p.type === t) || {}).value;
  const wd = g("weekday"); let h = parseInt(g("hour"), 10) % 24; const m = parseInt(g("minute"), 10);
  const mins = h * 60 + m;
  const weekend = wd === "Sat" || (wd === "Sun" && mins < 20 * 60) || (wd === "Fri" && mins >= 20 * 60);
  if (weekend) return { key: "closed", label: "휴장(주말)" };
  if (mins >= 4 * 60 && mins < 9 * 60 + 30) return { key: "pre", label: "프리마켓" };
  if (mins >= 9 * 60 + 30 && mins < 16 * 60) return { key: "regular", label: "정규장" };
  if (mins >= 16 * 60 && mins < 20 * 60) return { key: "after", label: "애프터마켓" };
  return { key: "overnight", label: "주간거래(데이마켓) 시간" };
}

// ---------------- 공용 이벤트 ----------------
const priceSubs = new Set();
let lastPrices = {};
function emitPrices(p) {
  lastPrices = Object.assign({}, lastPrices, p);
  priceSubs.forEach(fn => { try { fn(lastPrices); } catch (e) { console.error(e); } });
}
export function onPrices(fn) { priceSubs.add(fn); if (Object.keys(lastPrices).length) fn(lastPrices); return () => priceSubs.delete(fn); }
export function getPrices() { return lastPrices; }

async function finnhubQuote(sym) {
  const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${encodeURIComponent(CFG.finnhubKey)}`);
  if (!r.ok) throw new Error("finnhub " + r.status);
  const j = await r.json();
  if (!(j && j.c > 0)) throw new Error("finnhub empty");
  return { p: +j.c, pc: j.pc > 0 ? +j.pc : null, ts: j.t ? j.t * 1000 : Date.now(), src: "finnhub" };
}
async function finnhubX(key) { const q = await finnhubQuote(XSYM(key)); return { p: q.p, pc: q.pc, ts: q.ts }; }
async function finnhubKey(key) {
  const tk = FINNHUB_MAP[key]; if (!tk) throw new Error("no map");
  const q = await finnhubQuote(tk);
  if (tk !== key) q.proxy = tk;
  return q;
}

// ---------------- 상태 ----------------
let ready = null;
export const live = {
  mode: "local",          // 'firebase' | 'local'
  priceSource: "manual",  // 'finnhub' | 'db' | 'manual'
  uid: null,
  error: null,
  setManualPrice(sym, p, pc) {
    p = Number(p);
    if (!(p > 0)) return;
    pc = Number(pc) > 0 ? Number(pc) : null; // (선택) 전일 종가 — 등락률 표시용
    emitPrices({ [sym]: { p, pc, ts: Date.now(), src: "manual" } });
    if (this.mode === "local") { try { bc && bc.postMessage({ t: "price", sym, v: lastPrices[sym] }); } catch (e) {} }
  },
  joinRoom: null
};

// =====================================================================
//  LOCAL backend (BroadcastChannel)
// =====================================================================
let bc = null;
function localInit() {
  live.mode = "local";
  live.uid = (() => { try { let u = sessionStorage.getItem("lv_uid"); if (!u) { u = "local-" + rid(); sessionStorage.setItem("lv_uid", u); } return u; } catch (e) { return "local-" + rid(); } })();
  try {
    bc = new BroadcastChannel("levergachi-prices");
    bc.onmessage = ev => {
      const d = ev.data || {};
      if (d.t === "price" && ALL.includes(d.sym) && d.v && d.v.p > 0) {
        const cur = lastPrices[d.sym];
        if (!cur || (d.v.ts || 0) >= (cur.ts || 0)) emitPrices({ [d.sym]: d.v });
      } else if (d.t === "priceReq") {
        ALL.forEach(s => { if (lastPrices[s]) bc.postMessage({ t: "price", sym: s, v: lastPrices[s] }); });
      }
    };
    bc.postMessage({ t: "priceReq" }); // 나중에 연 탭도 기존 입력 시세를 받도록
  } catch (e) { bc = null; }
  if (CFG.finnhubKey) {
    live.priceSource = "finnhub";
    const poll = async () => {
      for (const s of Object.keys(FINNHUB_MAP)) { try { emitPrices({ [s]: await finnhubKey(s) }); live.error = null; } catch (e) { live.error = "시세 조회 실패: " + e.message; } }
    };
    poll(); setInterval(poll, REFRESH);
  } else live.priceSource = "manual";

  live.joinRoom = (room) => localRoom(room);
  // 각 채널 인원 (같은 브라우저 탭의 접속 신호를 엿들어 셈)
  live.channelCounts = (cb) => {
    const seen = CHANNELS.map(() => new Map()); const chs = [];
    CHANNELS.forEach((name, i) => { try { const c = new BroadcastChannel("levergachi-room-" + name); c.onmessage = ev => { const d = ev.data || {}; if (d.t === "hi" && d.uid) seen[i].set(d.uid, Date.now()); else if (d.t === "bye") seen[i].delete(d.uid); }; c.postMessage({ t: "who", uid: "probe-" + rid() }); chs.push(c); } catch (e) {} });
    const emit = () => { const now = Date.now(); cb(seen.map(m => { let n = 0; m.forEach(t => { if (now - t < 6000) n++; }); return n; })); };
    emit(); const t = setInterval(emit, 800);
    return () => { clearInterval(t); chs.forEach(c => { try { c.close(); } catch (e) {} }); };
  };
}

function localRoom(room) {
  const ch = new BroadcastChannel("levergachi-room-" + room);
  const peers = new Map(); // uid -> {data, seen}
  let me = null;
  const subs = { peers: new Set(), chat: new Set(), fx: new Set(), moktak: new Set() };
  const chatKey = "lv_chat_" + room, mokKey = "lv_mok_" + room, cntKey = "lv_cnt_" + room, voteKey = "lv_vote_" + room;
  let counters = {}; try { counters = JSON.parse(localStorage.getItem(cntKey) || "{}"); } catch (e) {}
  let votes = {}; try { votes = JSON.parse(localStorage.getItem(voteKey) || "{}"); } catch (e) {}
  const cntSubs = {}, voteSubs = {};
  const fireVotes = (topic) => { const t = votes[topic] || {}; const c = { up: 0, down: 0 }; Object.values(t).forEach(v => { if (v === "up" || v === "down") c[v]++; }); (voteSubs[topic] || []).forEach(f => f(c, t[live.uid] || null)); };
  let chat = []; try { chat = JSON.parse(localStorage.getItem(chatKey) || "[]"); } catch (e) {}
  let moktak = 0; try { moktak = +localStorage.getItem(mokKey) || 0; } catch (e) {}
  const firePeers = () => { const arr = []; if (me) arr.push(Object.assign({ uid: live.uid, you: true }, me)); peers.forEach((v, k) => arr.push(Object.assign({ uid: k, you: false }, v.data))); subs.peers.forEach(f => f(arr)); };
  const hb = () => { if (me) ch.postMessage({ t: "hi", uid: live.uid, data: me }); };
  const sweep = () => { const now = Date.now(); let ch2 = false; peers.forEach((v, k) => { if (now - v.seen > 6000) { peers.delete(k); ch2 = true; } }); if (ch2) firePeers(); };
  const t1 = setInterval(hb, 2000), t2 = setInterval(sweep, 2000);
  const seaSubs = {}; const seaList = wk => { let m = {}; try { m = JSON.parse(localStorage.getItem('lv3d_season_' + wk) || '{}'); } catch (e) {} return Object.entries(m).map(([uid, v]) => Object.assign({ uid }, v)).sort((a, b) => b.p - a.p).slice(0, 10); };
  const bdSubs = new Set(); const bdList = () => { try { return JSON.parse(localStorage.getItem('lv3d_board_local') || '[]'); } catch (e) { return []; } };
  const gbKey = 'lv3d_gb_local', gbSubs = new Set(); const gbList = () => { try { return JSON.parse(localStorage.getItem(gbKey) || '[]'); } catch (e) { return []; } };
  ch.onmessage = ev => {
    const d = ev.data || {};
    if (d.uid === live.uid) return;
    if (d.t === "hi") { peers.set(d.uid, { data: d.data, seen: Date.now() }); firePeers(); }
    else if (d.t === "bye") { peers.delete(d.uid); firePeers(); }
    else if (d.t === "chat") { chat.push(d.msg); chat = chat.slice(-50); subs.chat.forEach(f => f(d.msg)); }
    else if (d.t === "fx") subs.fx.forEach(f => f(d.fx));
    else if (d.t === "mok") { moktak = Math.max(moktak, d.n); subs.moktak.forEach(f => f(moktak)); }
    else if (d.t === "gb") { gbSubs.forEach(f => f(gbList())); }
    else if (d.t === "cnt") { counters[d.name] = Math.max(counters[d.name] || 0, d.n); (cntSubs[d.name] || []).forEach(f => f(counters[d.name])); }
    else if (d.t === "vote") { const t = votes[d.topic] = votes[d.topic] || {}; t[d.uid] = d.choice; fireVotes(d.topic); }
    else if (d.t === "who") hb();
  };
  window.addEventListener("pagehide", () => { try { ch.postMessage({ t: "bye", uid: live.uid }); } catch (e) {} });
  return {
    mode: "local", uid: live.uid, room,
    setMe(data) { me = data; hb(); firePeers(); ch.postMessage({ t: "who", uid: live.uid }); },
    onPeers(f) { subs.peers.add(f); firePeers(); },
    sendChat(text) {
      const msg = { id: rid(), uid: live.uid, nick: me ? me.nick : "?", text: clampStr(text, 120), ts: Date.now() };
      chat.push(msg); chat = chat.slice(-1000); try { localStorage.setItem(chatKey, JSON.stringify(chat)); } catch (e) {}
      ch.postMessage({ t: "chat", uid: live.uid, msg }); subs.chat.forEach(f => f(msg));
    },
    onChat(f, history) { subs.chat.add(f); if (history) history(chat.slice()); },
    sendFx(kind) { const fx = { id: rid(), uid: live.uid, kind: clampStr(kind, 20), ts: Date.now() }; ch.postMessage({ t: "fx", uid: live.uid, fx }); subs.fx.forEach(f => f(fx)); },
    onFx(f) { subs.fx.add(f); },
    gbAdd(nick, text) { const l = gbList(); l.push({ id: rid(), uid: live.uid, nick: clampStr(nick, 12), text: clampStr(text, 100), ts: Date.now() }); try { localStorage.setItem(gbKey, JSON.stringify(l.slice(-100))); } catch (e) {} ch.postMessage({ t: 'gb', uid: live.uid }); gbSubs.forEach(f => f(gbList())); return Promise.resolve(); },
    onGuestbook(f) { gbSubs.add(f); f(gbList()); },
    boardAdd(nick, kind, text) { const l = bdList(); l.push({ id: rid(), uid: live.uid, nick: clampStr(nick, 12), k: kind === 'b' ? 'b' : 'i', text: clampStr(text, 300), ts: Date.now(), v: 0, mine: 0 }); try { localStorage.setItem('lv3d_board_local', JSON.stringify(l.slice(-60))); } catch (e) {} bdSubs.forEach(f => f(bdList())); return Promise.resolve(); },
    boardVote(id) { const l = bdList(); const m = l.find(x => x.id === id); if (m && !m.mine) { m.mine = 1; m.v = (m.v || 0) + 1; try { localStorage.setItem('lv3d_board_local', JSON.stringify(l)); } catch (e) {} bdSubs.forEach(f => f(bdList())); } return Promise.resolve(); },
    boardDel(id) { const l = bdList().filter(x => x.id !== id); try { localStorage.setItem('lv3d_board_local', JSON.stringify(l)); } catch (e) {} bdSubs.forEach(f => f(bdList())); return Promise.resolve(); },
    onBoard(f) { bdSubs.add(f); f(bdList()); },
    seasonSet(wk, nick, p, cp, lv) { const k = 'lv3d_season_' + wk; let m = {}; try { m = JSON.parse(localStorage.getItem(k) || '{}'); } catch (e) {} m[live.uid] = { nick: clampStr(nick, 12), p: Math.max(0, Math.floor(p) || 0), cp: Math.max(0, Math.floor(cp) || 0), lv: Math.max(0, Math.min(1000, Math.floor(lv) || 0)) }; try { localStorage.setItem(k, JSON.stringify(m)); } catch (e) {} (seaSubs[wk] || new Set()).forEach(f => f(seaList(wk))); return Promise.resolve(); },
    onSeason(wk, f) { (seaSubs[wk] = seaSubs[wk] || new Set()).add(f); f(seaList(wk)); return () => seaSubs[wk].delete(f); },
    bumpMoktak() { moktak += 1; try { localStorage.setItem(mokKey, String(moktak)); } catch (e) {} ch.postMessage({ t: "mok", uid: live.uid, n: moktak }); subs.moktak.forEach(f => f(moktak)); },
    onMoktak(f) { subs.moktak.add(f); f(moktak); },
    // 공용 누적 카운터 (예: offer=시주함 동전, bell=종)
    bumpCounter(name, n) { n = Math.max(1, Math.min(99999, Math.floor(n) || 1)); name = clampStr(name, 16); counters[name] = (counters[name] || 0) + n; try { localStorage.setItem(cntKey, JSON.stringify(counters)); } catch (e) {} ch.postMessage({ t: "cnt", uid: live.uid, name, n: counters[name] }); (cntSubs[name] || []).forEach(f => f(counters[name])); },
    onCounter(name, f) { (cntSubs[name] = cntSubs[name] || []).push(f); f(counters[name] || 0); return () => { cntSubs[name] = (cntSubs[name] || []).filter(x => x !== f); }; },
    // 투표: topic 별로 1인 1표(바꾸기 가능), choice = 'up' | 'down'
    vote(topic, choice) { if (choice !== "up" && choice !== "down") return; const t = votes[topic] = votes[topic] || {}; t[live.uid] = choice; try { localStorage.setItem(voteKey, JSON.stringify(votes)); } catch (e) {} ch.postMessage({ t: "vote", uid: live.uid, topic, choice }); fireVotes(topic); },
    onVotes(topic, f) { (voteSubs[topic] = voteSubs[topic] || []).push(f); fireVotes(topic); },
    leave() { try { ch.postMessage({ t: "bye", uid: live.uid }); } catch (e) {} clearInterval(t1); clearInterval(t2); ch.close(); }
  };
}

// =====================================================================
//  FIREBASE backend (Realtime Database + 익명 로그인)
// =====================================================================
async function firebaseInit() {
  const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
  const [{ initializeApp }, A, D] = await Promise.all([
    import(base + "firebase-app.js"), import(base + "firebase-auth.js"), import(base + "firebase-database.js")
  ]);
  const app = initializeApp(CFG.firebase);
  const auth = A.getAuth(app);
  const cred = await A.signInAnonymously(auth);
  const db = D.getDatabase(app);
  live.mode = "firebase"; live.uid = cred.user.uid;

  let offset = 0;
  D.onValue(D.ref(db, ".info/serverTimeOffset"), s => { offset = s.val() || 0; });
  const now = () => Date.now() + offset;

  // ---- 시세 구독 ----
  live.priceSource = "db";
  D.onValue(D.ref(db, "prices"), s => {
    const v = s.val() || {}; const out = {};
    ALL.forEach(k => { if (v[k] && v[k].p > 0) { out[k] = { p: +v[k].p, pc: v[k].pc > 0 ? +v[k].pc : null, ts: +v[k].ts || 0, src: String(v[k].src || "db") }; if (v[k].proxy) out[k].proxy = String(v[k].proxy).slice(0, 8); if (v[k].wt) out[k].wt = +v[k].wt; } });
    if (Object.keys(out).length) emitPrices(out);
  });

  // ---- 시장 보드 구독(mkt/q, mkt/h) ----
  D.onValue(D.ref(db, "mkt/q"), s => {
    const v = s.val() || {}; const o = {};
    Object.keys(v).forEach(k => { const r = v[k]; if (r && r.p > 0) o[k] = { p: +r.p, pc: r.pc > 0 ? +r.pc : null, ts: +r.ts || 0, src: String(r.src || ""), wt: +r.wt || 0 }; });
    mkt.q = o; emitMkt();
  });
  D.onValue(D.ref(db, "mkt/fg"), s => { mkt.fg = s.val() || null; emitMkt(); });
  D.onValue(D.ref(db, "mkt/opt"), s => { mkt.opt = s.val() || {}; emitMkt(); });
  D.onValue(D.ref(db, "mkt/news"), s => { mkt.news = s.val() || null; emitMkt(); });
  reqImpl = async k => { try { await D.set(D.ref(db, "mkt/req/" + k), D.serverTimestamp()); } catch (e) {} if (CFG.finnhubKey && /^[A-Z][A-Z0-9]{0,6}$/.test(k)) { try { const q = await finnhubQuote(k); if (q && q.p > 0) await D.set(D.ref(db, "mkt/q/" + k), { p: q.p, pc: q.pc || 0, ts: q.ts || Date.now() }); } catch (e) {} } };
  D.onValue(D.ref(db, "mkt/h"), s => {
    const v = s.val() || {}; const o = {};
    Object.keys(v).forEach(k => { o[k] = parseHist(v[k]); });
    mkt.h = o; emitMkt();
  });

  // ---- Finnhub 대표 조회(lease) ----
  if (CFG.finnhubKey) {
    const leaseRef = D.ref(db, "priceLease");
    const tick = async () => {
      // 노트북 송신기가 최근에 썼으면 양보
      const fresh = SYMS.every(k => lastPrices[k] && lastPrices[k].src === "pusher" && now() - wtOf(lastPrices[k]) < PUSHER_FRESH_MS);
      if (fresh) return;
      let mine = false;
      try {
        const r = await D.runTransaction(leaseRef, cur => {
          const t = now();
          if (!cur || !cur.until || cur.until < t || cur.uid === live.uid) return { uid: live.uid, until: t + REFRESH * 3 };
          return; // abort
        });
        mine = r.committed && r.snapshot.val() && r.snapshot.val().uid === live.uid;
      } catch (e) { mine = false; }
      if (!mine) return;
      for (const s of Object.keys(FINNHUB_MAP)) {
        // 송신기가 진짜 지수를 최근에 썼으면 대용 ETF로 덮어쓰지 않음
        const cur = lastPrices[s];
        if (cur && cur.src === "pusher" && now() - wtOf(cur) < PUSHER_FRESH_MS) continue;
        try { const q = await finnhubKey(s); const row = { p: q.p, pc: q.pc, ts: q.ts, src: "finnhub" }; if (q.proxy) row.proxy = q.proxy; await D.set(D.ref(db, "prices/" + s), row); live.error = null; }
        catch (e) { live.error = "시세 조회 실패: " + e.message; }
      }
    };
    let xi = 0, nTick = 0;
    const tickX = async () => {
      // 대표(lease 보유자)만 추가 종목을 돌려가며 조회: 한 번에 6개 → 분당 총 ~45회로 무료 한도(60) 이내
      try {
        const lr = await D.get(leaseRef); const lv = lr.val();
        if (!(lv && lv.uid === live.uid && lv.until > now())) return;
      } catch (e) { return; }
      for (let i = 0; i < 6; i++) {
        const k = XQ_KEYS[xi % XQ_KEYS.length]; xi++;
        const ex = mkt.q[k]; if (ex && ex.src === "pusher" && now() - wtOf(ex) < PUSHER_FRESH_MS) continue; // 송신기 값(프리·애프터 포함) 우선
        try { const q = await finnhubX(k); await D.set(D.ref(db, "mkt/q/" + k), { p: q.p, pc: q.pc || 0, ts: q.ts }); } catch (e) { /* 개별 실패는 무시 */ }
      }
      nTick++;
      const pusherAlive = Object.values(lastPrices).some(q => q && q.src === "pusher" && now() - wtOf(q) < 10 * 60 * 1000);
      if (nTick % 4 === 0 && !pusherAlive) {
        const t = histMin(now());
        for (const k of CHART_KEYS) {
          if (k === "NASDAQ" && lastPrices.NASDAQ && lastPrices.NASDAQ.proxy) continue; // 대용 ETF 값은 지수 차트에 섞지 않음
          const cur = k === "KORU" || k === "SOXL" || k === "NASDAQ" ? (lastPrices[k] && lastPrices[k].p) : (mkt.q[k] && mkt.q[k].p);
          if (!(cur > 0)) continue;
          const arr = (mkt.h[k] || []).slice(); const last = arr[arr.length - 1];
          if (last && last[0] >= t) continue;
          if (last && last[1] === cur && t - last[0] < 15) continue; // 장 마감 중 같은 값은 15분에 한 번만
          arr.push([t, cur]); const keep = arr.slice(-240);
          const str = keep.map(a => a[0] + "," + (a[1] >= 1000 ? a[1].toFixed(1) : a[1].toFixed(3))).join(";");
          try { await D.set(D.ref(db, "mkt/h/" + k), str); } catch (e) {}
        }
      }
    };
    setTimeout(() => { tickX(); setInterval(tickX, REFRESH); }, 4000);
    tick(); setInterval(tick, REFRESH);
  }

  live.setManualPrice = function (sym, p, pc) { p = Number(p); if (p > 0) emitPrices({ [sym]: { p, pc: Number(pc) > 0 ? Number(pc) : null, ts: Date.now(), src: "manual" } }); };

  live.channelCounts = (cb) => {
    const counts = CHANNELS.map(() => 0); const offs = [];
    const alive = v => v ? Object.values(v).filter(u => u && (!u.ts || now() - u.ts < STALE_MS)).length : 0;
    CHANNELS.forEach((name, i) => { offs.push(D.onValue(D.ref(db, "rooms/" + name + "/users"), s => { counts[i] = alive(s.val()); cb(counts.slice()); }, () => {})); });
    cb(counts.slice());
    return () => offs.forEach(f => { try { f(); } catch (e) {} });
  };
  // 방장 인증: 비밀 코드는 DB 규칙(콘솔)에만 있고, 맞아야 hosts/<uid> 가 써진다
  // 🔐 아이디·비밀번호 저장(키 = SHA-256(아이디|비번) → 목록 조회 불가, 아는 사람만 읽고 씀)
  live.saveGet = async (key) => { const s = await D.get(D.ref(db, "saves/" + key)); return s.val(); };
  // 📌 방장 공지·후원 문구 (방장만 쓰기 — DB 규칙이 확인)
  live.boardSet = async (k, text) => { await D.set(D.ref(db, "board/" + k), { text: String(text || "").slice(0, 300), ts: D.serverTimestamp() }); return true; };
  live.onBoard = f => D.onValue(D.ref(db, "board"), s => f(s.val() || {}), () => f({}));
  live.boardPut = async (path, val) => { await D.set(D.ref(db, "board/" + path), val); return true; };
  live.seasonGet = async (wk, uid) => { try { const sn = await D.get(D.ref(db, "season/" + String(wk).replace(/[^a-z0-9]/g, "") + "/" + String(uid).replace(/[^A-Za-z0-9_-]/g, ""))); return sn.val(); } catch (e) { return null; } };
  live.chatLastId = async (room) => { try { const q = D.query(D.ref(db, "rooms/" + String(room).replace(/[^a-z0-9-]/g, "") + "/chat"), D.limitToLast(1)); const sn = await D.get(q); let k = null; sn.forEach(c => { k = c.key; }); return k; } catch (e) { return null; } };
  live.savePut = async (key, data) => { await D.set(D.ref(db, "saves/" + key), data); return true; };
  // 🗂 범용 DB 도우미 (쪽지·친구·접속기록) — 권한은 DB 규칙이 판단
  const PP = p => String(p).replace(/[.#$\[\]]/g, "");
  live.TS = () => D.serverTimestamp();
  live.dKey = p => D.push(D.ref(db, PP(p))).key;
  live.dGet = async p => (await D.get(D.ref(db, PP(p)))).val();
  live.dSet = (p, v) => D.set(D.ref(db, PP(p)), v);
  live.dUpdate = (p, v) => D.update(D.ref(db, PP(p)), v);
  live.dRemove = p => D.remove(D.ref(db, PP(p)));
  live.dOn = (p, f, last) => { const r = last ? D.query(D.ref(db, PP(p)), D.limitToLast(last)) : D.ref(db, PP(p)); return D.onValue(r, s => f(s.val()), e => { console.warn("dOn", p, e && e.code); f(null, e); }); };
  live.onConn = f => D.onValue(D.ref(db, ".info/connected"), s => f(s.val() === true));
  live.presence = (p, onVal, offVal) => { const r = D.ref(db, PP(p)); return D.onValue(D.ref(db, ".info/connected"), s => { if (s.val() !== true) return; D.update(r, onVal()).then(() => D.onDisconnect(r).update(offVal())).catch(e => console.warn("presence", e && e.code)); }); };
  live.claimHost = async (code) => {
    try { await D.set(D.ref(db, "hosts/" + live.uid), { code: String(code || "").slice(0, 40) }); return true; }
    catch (e) { return false; }
  };
  live.joinRoom = (room) => {
    const R = "rooms/" + room;
    const meRef = D.ref(db, `${R}/users/${live.uid}`);
    D.onDisconnect(meRef).remove();
    let me = null, lastSig = '', lastSigAt = 0;
    const api = {
      mode: "firebase", uid: live.uid, room,
      setMe(data) {
        me = data;
        const clean = {
          nick: clampStr(data.nick, 12), color: clampStr(data.color, 9), seat: Number.isInteger(data.seat) ? data.seat : -1,
          koru: data.koru > 0 ? Number(data.koru) : 0, soxl: data.soxl > 0 ? Number(data.soxl) : 0,
          pose: clampStr(data.pose || "sit", 12), ts: D.serverTimestamp()
        };
        // 자유 이동 좌표(바닥 기준 %), 바라보는 방향, 걷는 중 여부
        const cl = v => Math.max(0, Math.min(100, Math.round(Number(v) * 100) / 100));
        if (isFinite(Number(data.x)) && isFinite(Number(data.y))) { clean.x = cl(data.x); clean.y = cl(data.y); }
        clean.dir = data.dir === "l" ? "l" : "r";
        clean.mv = !!data.mv;
        // 게임 요소: 공덕 포인트(정수), 머리띠 문구(짧은 문자열), 획득 칭호
        if (data.pts > 0) clean.pts = Math.min(CLOUD_MAX, Math.floor(Number(data.pts)) || 0);
        if (data.hb) clean.hb = clampStr(data.hb, 6);
        if (data.title) clean.title = clampStr(data.title, 12);
        if (/^[wh]\d{1,2}-\d{1,2}-\d$/.test(data.wp || '')) clean.wp = data.wp; if (/^[wh]\d{1,2}-\d{1,2}-\d$/.test(data.ht || '')) clean.ht = data.ht;
        if (/^[a-z]\d{1,2}-\d{1,2}-\d(,[a-z]\d{1,2}-\d{1,2}-\d){0,11}$/.test(data.gr || '')) clean.gr = data.gr; // 부위별 장비 12칸
        if (isFinite(Number(data.h)) && Number(data.h) > 0) clean.h = Math.max(0, Math.min(30, Math.round(Number(data.h) * 10) / 10)); // 높이(옥상·밧줄)
        if (Number.isInteger(data.hp) && data.hp >= 0 && data.hp < 100) clean.hp = data.hp; // 체력 %
        if (/^(KS|KQ)[0-9A-Z]{6}$|^[A-Z][A-Z0-9]{0,6}$/.test(data.stk || '')) clean.stk = data.stk; // 내 대표 종목
        if (typeof data.stn === 'string' && data.stn) clean.stn = clampStr(data.stn, 12);
        if (isFinite(Number(data.stp)) && data.stp !== null && data.stp !== '') clean.stp = Math.max(-100, Math.min(9999, Math.round(Number(data.stp) * 10) / 10));
        if ([1, 2].includes(data.stv)) clean.stv = data.stv;
        if (/^[a-z0-9]{1,8}$/.test(data.rg || '')) clean.rg = data.rg; // v37: 세계 번호
        if (data.host === true) clean.host = true;
        if (Number.isInteger(data.en) && data.en > 0 && data.en <= 30) clean.en = data.en; if (Number.isInteger(data.aw) && data.aw > 0 && data.aw <= 5) clean.aw = data.aw; if (/^[a-z0-9]{1,8}$/.test(data.pet || '')) clean.pet = data.pet; if (/^[a-z0-9]{1,8}$/.test(data.car || '')) clean.car = data.car; // 🔨 강화 단계
        if (typeof data.cs === 'string' && /^b\d{1,2}t\d{1,2}n\d{1,2}$/.test(data.cs)) clean.cs = data.cs; // 💬 꾸미기
        if (Number.isInteger(data.lk) && data.lk >= 0 && data.lk <= 99) clean.lk = data.lk; // 🎭 예전 모습
        // v19: 같은 내용이면 다시 보내지 않음(전송량 절감) — 단, 20초마다는 살아 있다는 신호로 보냄
        const sig = JSON.stringify(Object.assign({}, clean, { ts: 0 })), tn = Date.now();
        if (sig === lastSig && tn - lastSigAt < 20000) return; lastSig = sig; lastSigAt = tn;
        D.set(meRef, clean).catch(e => console.error(e));
      },
      onPeers(f) {
        // 인원이 많아도 가볍게: 개별 변경(child 이벤트)만 받아 모았다가 최대 10번/초로 전달
        const map = new Map(); let t = null;
        const flush = () => { t = null; const arr = []; const tn = now(); map.forEach((v, k) => { if (k !== live.uid && v.ts && tn - v.ts > STALE_MS) return; arr.push(Object.assign({ uid: k, you: k === live.uid }, v)); }); f(arr); };
        const soon = () => { if (!t) t = setTimeout(flush, 100); };
        setInterval(soon, 15000); // 오래 조용한 사람(유령) 주기적으로 걸러내기
        const ref = D.ref(db, `${R}/users`);
        D.onChildAdded(ref, s => { map.set(s.key, s.val() || {}); soon(); });
        D.onChildChanged(ref, s => { map.set(s.key, s.val() || {}); soon(); });
        D.onChildRemoved(ref, s => { map.delete(s.key); soon(); });
        D.get(ref).then(() => soon()).catch(() => soon());
      },
      sendChat(text, opt) {
        const t = clampStr(text, 120).trim(); if (!t) return;
        const row = { uid: live.uid, nick: me ? clampStr(me.nick, 12) : "?", text: t, ts: D.serverTimestamp() };
        if (opt && opt.host && me && me.host === true) row.host = true;
        D.push(D.ref(db, `${R}/chat`), row);
      },
      onChat(f, history) {
        let first = true; const seen = new Set();
        const q = D.query(D.ref(db, `${R}/chat`), D.limitToLast(1000));
        D.onValue(q, s => {
          const arr = []; s.forEach(c => { arr.push(Object.assign({ id: c.key }, c.val())); });
          if (first) { first = false; arr.forEach(m => seen.add(m.id)); if (history) history(arr); return; }
          arr.forEach(m => { if (!seen.has(m.id)) { seen.add(m.id); f(m); } });
        });
      },
      // 📖 방명록 (채널과 상관없이 하나)
      gbAdd(nick, text) { return D.push(D.ref(db, 'guestbook'), { uid: live.uid, nick: clampStr(nick, 12), text: clampStr(text, 100), ts: D.serverTimestamp() }); },
      seasonSet(wk, nick, p, cp, lv) { if (!/^(w[0-9]{6}|m[0-9]{6}|t[0-9]{6}|all|tw)$/.test(wk)) return Promise.resolve(); return D.set(D.ref(db, `season/${wk}/${live.uid}`), { nick: clampStr(nick, 12), p: Math.max(0, Math.min(CLOUD_MAX, Math.floor(p) || 0)), cp: Math.max(0, Math.min(1e300, Math.floor(cp) || 0)), lv: Math.max(0, Math.min(1000, Math.floor(lv) || 0)), ts: D.serverTimestamp() }).catch(e => console.warn('season', e && e.code)); },
      onSeason(wk, f) { if (!/^(w[0-9]{6}|m[0-9]{6}|t[0-9]{6}|all|tw)$/.test(wk)) { f([]); return () => {}; } return D.onValue(D.query(D.ref(db, `season/${wk}`), D.orderByChild('p'), D.limitToLast(10)), s => { const arr = []; s.forEach(c => { arr.push(Object.assign({ uid: c.key }, c.val())); }); f(arr.sort((a, b) => b.p - a.p)); }, () => f([])); },
      boardAdd(nick, kind, text) { return D.push(D.ref(db, 'bugs'), { uid: live.uid, nick: clampStr(nick, 12), k: kind === 'b' ? 'b' : 'i', text: clampStr(text, 300), ts: D.serverTimestamp() }); },
      boardVote(id) { return D.set(D.ref(db, `bugsv/${String(id).replace(/[^A-Za-z0-9_-]/g, '')}/${live.uid}`), true); },
      boardDel(id) { return D.remove(D.ref(db, `bugs/${String(id).replace(/[^A-Za-z0-9_-]/g, '')}`)); },
      onBoard(f) { let L = [], V = {}; const push = () => f(L.map(m => Object.assign({}, m, { v: Object.keys(V[m.id] || {}).length, mine: (V[m.id] || {})[live.uid] ? 1 : 0 }))); D.onValue(D.query(D.ref(db, 'bugs'), D.limitToLast(60)), s => { L = []; s.forEach(c => { L.push(Object.assign({ id: c.key }, c.val())); }); push(); }); D.onValue(D.ref(db, 'bugsv'), s => { V = s.val() || {}; push(); }); },
      onGuestbook(f) { D.onValue(D.query(D.ref(db, 'guestbook'), D.limitToLast(100)), s => { const arr = []; s.forEach(c => { arr.push(Object.assign({ id: c.key }, c.val())); }); f(arr); }); },
      sendFx(kind) { D.push(D.ref(db, `${R}/fx`), { uid: live.uid, kind: clampStr(kind, 20), ts: D.serverTimestamp() }); },
      onFx(f) {
        const q = D.query(D.ref(db, `${R}/fx`), D.limitToLast(20));
        const seen = new Set(); let first = true;
        D.onValue(q, s => {
          const arr = []; s.forEach(c => { arr.push(Object.assign({ id: c.key }, c.val())); });
          arr.forEach(x => { if (seen.has(x.id)) return; seen.add(x.id); if (!first && now() - (x.ts || 0) < 8000) f(x); });
          first = false;
        });
      },
      bumpMoktak() { D.runTransaction(D.ref(db, `${R}/moktak`), n => (n || 0) + 1).catch(() => {}); },
      onMoktak(f) { D.onValue(D.ref(db, `${R}/moktak`), s => f(s.val() || 0)); },
      bumpCounter(name, k) { k = Math.max(1, Math.min(99999, Math.floor(k) || 1)); name = String(name).replace(/[^a-z0-9]/g, "").slice(0, 16); if (!name) return; D.runTransaction(D.ref(db, `${R}/counters/${name}`), n => (n || 0) + k).catch(() => {}); },
      onCounter(name, f) { name = String(name).replace(/[^a-z0-9]/g, "").slice(0, 16); return D.onValue(D.ref(db, `${R}/counters/${name}`), s => f(s.val() || 0)); },
      vote(topic, choice) { topic = String(topic).replace(/[^a-z0-9-]/g, "").slice(0, 32); if (!topic || (choice !== "up" && choice !== "down")) return; D.set(D.ref(db, `${R}/votes/${topic}/${live.uid}`), choice).catch(() => {}); },
      onVotes(topic, f) { topic = String(topic).replace(/[^a-z0-9-]/g, "").slice(0, 32); D.onValue(D.ref(db, `${R}/votes/${topic}`), s => { const v = s.val() || {}; const c = { up: 0, down: 0 }; Object.values(v).forEach(x => { if (x === "up" || x === "down") c[x]++; }); f(c, v[live.uid] || null); }); },
      leave() { D.remove(meRef).catch(() => {}); }
    };
    return api;
  };
}

live.claimHost = async () => false;
if (!live.boardPut) { live.boardPut = async (path, val) => { const b = JSON.parse(localStorage.getItem('lv_board') || '{}'); const ks = path.split('/'); let o = b; ks.slice(0, -1).forEach(k => { o = o[k] = o[k] || {}; }); if (val == null) delete o[ks[ks.length - 1]]; else o[ks[ks.length - 1]] = val; localStorage.setItem('lv_board', JSON.stringify(b)); (live._bs || []).forEach(f => f(b)); return true; }; }
if (!live.boardSet) { live.boardSet = async (k, text) => { const b = JSON.parse(localStorage.getItem('lv_board') || '{}'); b[k] = { text: String(text || '').slice(0, 300), ts: Date.now() }; localStorage.setItem('lv_board', JSON.stringify(b)); (live._bs || []).forEach(f => f(b)); return true; }; live.onBoard = f => { if (!live._bsL) { live._bsL = 1; try { addEventListener('storage', e => { if (e.key === 'lv_board') { let b = {}; try { b = JSON.parse(e.newValue || '{}'); } catch (x) {} (live._bs || []).forEach(g => g(b)); } }); } catch (x) {} } (live._bs = live._bs || []).push(f); try { f(JSON.parse(localStorage.getItem('lv_board') || '{}')); } catch (e) { f({}); } }; }
if (!live.saveGet) { live.saveGet = async k => { try { return JSON.parse(localStorage.getItem('lv_save_' + k) || 'null'); } catch (e) { return null; } }; live.savePut = async (k, d) => { localStorage.setItem('lv_save_' + k, JSON.stringify(d)); return true; }; }

export function initLive() {
  if (ready) return ready;
  ready = (async () => {
    if (CFG.firebase && CFG.firebase.apiKey && CFG.firebase.databaseURL) {
      try { await firebaseInit(); return live; }
      catch (e) { console.warn("Firebase 연결 실패, 미리보기 모드로 전환", e); live.error = "Firebase 연결 실패 → 미리보기 모드"; }
    }
    localInit();
    return live;
  })();
  return ready;
}

export const SYMBOLS = SYMS;
export const INDEXES = IDX;
export const ALL_KEYS = ALL;
export const CONFIG = CFG;
if (!live.chatLastId) live.chatLastId = async () => null;
if (!live.seasonGet) live.seasonGet = async () => null;
// 🗂 미리보기(로컬) 모드용 범용 DB — localStorage 한 덩어리 + 탭 간 storage 이벤트
if (!live.dGet) {
  const K = "lv_db", rd = () => { try { return JSON.parse(localStorage.getItem(K) || "{}"); } catch (e) { return {}; } };
  const at = (o, p) => String(p).split("/").filter(Boolean).reduce((a, k) => (a == null ? a : a[k]), o);
  const subs = new Set(); let kc = 0;
  const lim = (v, n) => { if (!n || !v || typeof v !== "object") return v; const o = {}; Object.keys(v).sort().slice(-n).forEach(k => { o[k] = v[k]; }); return o; };
  const fire = () => { const t = rd(); subs.forEach(s => { const v = lim(at(t, s.p) ?? null, s.n), j = JSON.stringify(v); if (j !== s.j) { s.j = j; try { s.f(v == null ? null : JSON.parse(j)); } catch (e) { console.warn(e); } } }); };
  const put = (p, v, merge) => { const t = rd(), ks = String(p).split("/").filter(Boolean); let o = t; ks.slice(0, -1).forEach(k => { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k]; }); const l = ks[ks.length - 1];
    if (v == null) delete o[l]; else if (merge && o[l] && typeof o[l] === "object") Object.assign(o[l], v); else o[l] = v; localStorage.setItem(K, JSON.stringify(t)); fire(); };
  addEventListener("storage", e => { if (e.key === K) fire(); });
  live.TS = () => Date.now();
  live.dKey = () => "k" + Date.now().toString(36).padStart(9, "0") + (kc++).toString(36).padStart(3, "0") + Math.random().toString(36).slice(2, 6);
  live.dGet = async p => { const v = at(rd(), p); return v == null ? null : JSON.parse(JSON.stringify(v)); };
  live.dSet = async (p, v) => put(p, v, false);
  live.dUpdate = async (p, v) => put(p, v, true);
  live.dRemove = async p => put(p, null);
  if (!live.onConn) live.onConn = f => { f(true); return () => {}; };
  live.dOn = (p, f, n) => { const s = { p, f, n, j: undefined }; subs.add(s); setTimeout(fire, 0); return () => subs.delete(s); };
  live.presence = (p, onVal, offVal) => { live.dUpdate(p, onVal()); addEventListener("pagehide", () => live.dUpdate(p, offVal())); };
}
