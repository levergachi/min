// 합친 판용 연결(src/net.js 에서 옮김). 다른 점: 접속자에 펫·모습·감정 표시, 45초마다 살아 있음 알림, 시험판 전용 순위·저장 열쇠.
// Firebase 연결 (RTDB wonbok-gaekjang). 기존 보안 규칙 안의 2D 전용 자리만 쓴다.
//  - 광장·채팅: rooms/ac2-bell-01/{users,chat}   (3D 방은 ch1~ch3 — 겹치지 않음)
//  - 순위판:   rooms/ac2-rank-<주차>/users/{uid} {nick, pts=순자산 센트, stv=수익률 bp, title, ts}  (공개 동의자만)
//  - 계정 저장: saves/<sha256('ac2:v1:'+복구코드)>  {nick, pts=누적 판수, inv=계정 JSON, ts}
//  - 시세:     mkt/q/<SYM> 읽기. 정규장에 45초 넘게 묵은 종목만 3D와 같은 형식으로 보충(Finnhub)
//  - 신고:     reports/<push>  (운영자 열람)
// 2D는 이름 붙은 앱('ac2')으로 초기화해 3D의 익명 계정과 분리한다.
import { codeOf, palRoom } from '../../shared/pals.js?v=m2-30';
const FB_VER = '10.12.2';
const KEYS = { acc: 'ac2:m1:', rush: 'ac2:rush:m1:', old: 'ac2:v1:' };   // old(본편 저장)는 읽기만 한다
export const ROOM = 'ac2-bell-01';
export function weekId(ms) {                                  // KST 기준 ISO 주차 'YYYYwWW'
  const d = new Date(ms + 9 * 3600000), t = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const thu = t + (3 - (new Date(t).getUTCDay() + 6) % 7) * 86400000, y = new Date(thu).getUTCFullYear();
  return y + 'w' + String(1 + Math.floor((thu - Date.UTC(y, 0, 1)) / 604800000)).padStart(2, '0');
}
export const rankRoom = ms => 'ac2-mrank2-' + weekId(ms);   // 시험판 순위는 본편과 섞지 않는다

export async function sha256hex(s) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
export function newCode() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', r = crypto.getRandomValues(new Uint8Array(12)); return [...r].map(x => a[x % a.length]).join('').replace(/(.{4})(?=.)/g, '$1-'); }

export function createNet(cfg, h) {
  const st = { status: 'off', uid: null, err: '', peers: new Map(), db: null, D: null, hiddenAt: 0, offline: false };
  let presenceRef = null, lastPres = '', presTimer = 0, myPres = null, unsub = [];
  const set = (s, err = '') => { st.status = s; st.err = err; h.onStatus?.(s, err); };

  async function connect() {
    if (!cfg?.firebase?.databaseURL) { set('off', '설정 없음'); return false; }
    set('connecting');
    try {
      const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
      const [{ initializeApp, getApps }, A, D] = await Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-database.js')]);
      const app = getApps().find(a => a.name === 'ac2') || initializeApp(cfg.firebase, 'ac2');
      const auth = A.getAuth(app);
      const cred = await Promise.race([A.signInAnonymously(auth), new Promise((_, rj) => setTimeout(() => rj(new Error('인증 시간 초과')), 12000))]);
      st.uid = cred.user.uid; st.D = D; st.db = D.getDatabase(app);
      D.onValue(D.ref(st.db, '.info/connected'), s => { st.conn = s.val() === true; });
      set('online');
      return true;
    } catch (e) { set('error', String(e?.message || e).slice(0, 80)); return false; }
  }
  /** 오래 끊겼다가 돌아오면 다음 재접속까지 몇 분을 기다리기도 한다. 끊겨 있을 때만 바로 다시 걸게 한다(접속 표시와 듣기는 연결되면 저절로 이어진다) */
  const wake = () => { if (st.db && !st.conn && !st.offline) { try { st.D.goOffline(st.db); st.D.goOnline(st.db); } catch { /* 다음 차례에 다시 */ } } };
  const R = p => st.D.ref(st.db, p);

  // ── 광장 접속·채팅
  function joinRoom(me) {
    const D = st.D; myPres = me;
    presenceRef = R(`rooms/${ROOM}/users/${st.uid}`);
    unsub.push(D.onValue(R('.info/connected'), async s => {
      if (s.val() !== true) return;
      try { await D.onDisconnect(presenceRef).remove(); await D.set(presenceRef, presRow()); lastPres = ''; } catch (e) { h.onError?.('presence', e); }
    }));
    const users = R(`rooms/${ROOM}/users`);
    const upd = s => { const v = s.val(); if (!v || s.key === st.uid) return; st.peers.set(s.key, { uid: s.key, nick: String(v.nick || '개미').slice(0, 12), x: +v.x || 50, y: +v.y || 50, dir: v.dir, ts: +v.ts || 0, title: v.title }); h.onPeer?.(s.key, v); h.onPeers?.(st.peers); };
    unsub.push(D.onChildAdded(users, upd), D.onChildChanged(users, upd), D.onChildRemoved(users, s => { st.peers.delete(s.key); h.onPeer?.(s.key, null); h.onPeers?.(st.peers); }));
    const q = D.query(R(`rooms/${ROOM}/chat`), D.orderByChild('ts'), D.limitToLast(40));
    unsub.push(D.onChildAdded(q, s => { const v = s.val(); if (v && typeof v.text === 'string') h.onChat?.({ id: s.key, uid: v.uid, nick: String(v.nick || '').slice(0, 12), text: v.text.slice(0, 120), ts: +v.ts || 0, mine: v.uid === st.uid }); }));
  }
  const presRow = () => { const m = myPres(); return { nick: m.nick, x: Math.round(m.x), y: Math.round(m.y), dir: m.dir, mv: !!m.mv, title: m.title.slice(0, 12), pet: m.pet, lk: m.lk, pose: m.pose, gr: String(m.gr || '').slice(0, 130), ts: st.D.serverTimestamp() }; };
  function presence() {                                       // 바뀐 경우만, 초당 2회 이하
    if (st.status !== 'online' || !presenceRef || st.offline) return;
    const r = presRow(), key = [r.nick, r.x, r.y, r.dir, r.mv, r.title, r.pet, r.lk, r.pose, r.gr].join('|');
    if (Date.now() - presTimer < (key === lastPres ? 45000 : 600)) return;
    lastPres = key; presTimer = Date.now(); st.D.set(presenceRef, r).catch(e => h.onError?.('presence', e));
  }
  async function sendChat(nick, text) {
    const D = st.D; const ref = D.push(R(`rooms/${ROOM}/chat`));
    await D.set(ref, { uid: st.uid, nick, text, ts: D.serverTimestamp() });
    return ref.key;
  }
  async function report(m, why, myNick) {
    const D = st.D;
    await D.set(D.push(R('reports')), { by: st.uid, bn: myNick, u: String(m.uid || '').slice(0, 64), un: m.nick || '-', why: why.slice(0, 30), t: m.text.slice(0, 200), mid: String(m.id).slice(0, 40), rm: ROOM, ts: Date.now() });
  }

  // ── 시세
  const quoteSubs = new Map();
  function watchQuotes(syms) {
    for (const s of syms) {
      if (quoteSubs.has(s)) continue;
      quoteSubs.set(s, st.D.onValue(R('mkt/q/' + s), snap => h.onQuote?.(s, snap.val(), Date.now())));
    }
  }
  async function writeQuote(sym, row) { await st.D.set(R('mkt/q/' + sym), row); }   // 3D와 같은 {p, pc, ts}

  // ── 저장·복구
  async function saveAccount(code, data, kind = 'acc') { const k = await sha256hex(KEYS[kind] + code); await st.D.set(R('saves/' + k), data); return k; }
  async function loadAccount(code, kind = 'acc') { const k = await sha256hex(KEYS[kind] + code); const s = await st.D.get(R('saves/' + k)); return s.val(); }

  // ── 순위판
  let rankUnsub = null;
  function watchRank(cb) {
    rankUnsub?.(); const room = rankRoom(Date.now());
    rankUnsub = st.D.onValue(R(`rooms/${room}/users`), s => { const v = s.val() || {}; cb(Object.entries(v).map(([uid, r]) => ({ uid, nick: String(r.nick || '').slice(0, 12), equityC: +r.pts || 0, returnBp: typeof r.stv === 'number' ? r.stv : null, title: r.title || '', ts: +r.ts || 0, me: uid === st.uid })), room); });
  }
  async function putRank(row) { await st.D.set(R(`rooms/${rankRoom(Date.now())}/users/${st.uid}`), { ...row, ts: st.D.serverTimestamp() }); }
  async function dropRank() { await st.D.remove(R(`rooms/${rankRoom(Date.now())}/users/${st.uid}`)); }

  // 러시 주간 순위: rooms/ac2-rush3-<주차>/users/{uid} {nick, pts=러시 최고 스테이지, title, ts} — 기존 규칙 안
  const denRoom = () => 'ac2-rush3-' + weekId(Date.now());
  async function readDen() { const s = await st.D.get(st.D.query(R(`rooms/${denRoom()}/users`), st.D.limitToLast(300))); const v = s.val() || {}; return Object.entries(v).map(([uid, r]) => ({ uid, nick: String(r.nick || '').slice(0, 12), pts: +r.pts || 0, title: String(r.title || '').slice(0, 12), me: uid === st.uid })).sort((x, y) => y.pts - x.pts); }
  async function putDen(row) { await st.D.set(R(`rooms/${denRoom()}/users/${st.uid}`), { ...row, ts: st.D.serverTimestamp() }); }

  async function readNews() { const [b, y] = await Promise.all(['blog', 'yt'].map(k => st.D.get(R('mkt/news/' + k)).then(s => s.val()).catch(() => null))); return { blog: b, yt: y }; }   // 새 글·영상(시세 수집기가 10여 분마다 갱신)

  // ── 연결 예산: 2분 넘게 숨기면 끊고, 돌아오면 다시 연결(Spark 동시 연결 100)
  document.addEventListener('visibilitychange', () => {
    if (st.status !== 'online') return;
    if (document.hidden) { st.hiddenAt = Date.now(); setTimeout(() => { if (document.hidden && Date.now() - st.hiddenAt >= 119000) { st.D.goOffline(st.db); st.offline = true; } }, 120000); }
    else if (st.offline) { st.D.goOnline(st.db); st.offline = false; lastPres = ''; }
  });

  // 레이드 주간 순위: pts = 겹×100 + 남은 겹의 %
  const raidRoom = () => 'ac2-mraid2-' + weekId(Date.now()).toLowerCase();
  async function putRaid(row) { await st.D.set(R(`rooms/${raidRoom()}/users/${st.uid}`), { ...row, ts: st.D.serverTimestamp() }); }
  async function readRaid() { const s = await st.D.get(st.D.query(R(`rooms/${raidRoom()}/users`), st.D.limitToLast(300))), v = s.val() || {}; return Object.entries(v).map(([uid, r]) => ({ uid, nick: String(r.nick || '').slice(0, 12), pts: +r.pts || 0, me: uid === st.uid })).sort((a, b) => b.pts - a.pts); }

  // 게시판: 글·댓글은 chat(수정·삭제 불가), 좋아요는 votes(본인 칸만). 규칙은 그대로 쓴다
  const BOARD = 'ac2-board-01';
  function boardOpen(cb) { const D = st.D, q = D.query(R(`rooms/${BOARD}/chat`), D.orderByChild('ts'), D.limitToLast(400)); unsub.push(D.onChildAdded(q, s => { const v = s.val(), t = (k, n) => typeof v[k] === 'string' ? v[k].slice(0, n) : undefined; if (v && typeof v.text === 'string') cb({ id: s.key, uid: String(v.uid || ''), nick: String(v.nick || '').slice(0, 12), text: v.text.slice(0, 120), ts: +v.ts || Date.now(), more: t('more', 400), tag: t('tag', 8), re: t('re', 60), del: t('del', 60), ed: t('ed', 60), ttl: t('ttl', 12), ch: t('ch', 24), st: +v.st || 0 }); })); }
  async function boardSend(row) { const D = st.D; await D.set(D.push(R(`rooms/${BOARD}/chat`)), { ...row, uid: st.uid, ts: D.serverTimestamp() }); }
  function watchVotes(topic, cb) { unsub.push(st.D.onValue(R(`rooms/${BOARD}/votes/${topic}`), s => cb(s.val()), () => {})); }
  async function vote(topic, on) { const r = R(`rooms/${BOARD}/votes/${topic}/${st.uid}`); if (on) await st.D.set(r, 'up'); else await st.D.remove(r); }

  // 방장·공지·방문 기록: 모두 기존 보안 규칙 안의 자리(hosts, board, visits, reports, grants)를 쓴다
  let BD = null;
  function watchBoard(cb) { unsub.push(st.D.onValue(R('board'), s => { BD = s.val() || {}; cb(BD); }, () => {})); }
  const hostIn = code => st.D.set(R('hosts/' + st.uid), { code }), hostOut = () => st.D.remove(R('hosts/' + st.uid));
  const cfgPut = o => st.D.set(R('board/cfg/ac2m'), o), banPut = (id, v) => v ? st.D.set(R('board/ban/' + id), v) : st.D.remove(R('board/ban/' + id));
  const visits = n => st.D.get(st.D.query(R('visits'), st.D.limitToLast(n))).then(s => s.val());
  const reports = () => st.D.get(st.D.query(R('reports'), st.D.limitToLast(100))).then(s => s.val()), reportDone = id => st.D.remove(R('reports/' + id));
  /** 아직 안 받은 선물이 있으면 뒤에 이어 붙인다(예전에는 새 선물이 앞 선물을 덮었다). more 는 스무 개까지 */
  const grantPut = async (uid, o) => { let b = null; try { b = (await st.D.get(R('grants/' + uid))).val(); } catch { /* 못 읽으면 새로 적는다 */ } if (!b || !(+b.pts > 0)) return st.D.set(R('grants/' + uid), o); const more = [...(Array.isArray(b.more) ? b.more : Object.values(b.more || {})), o].slice(-20); return st.D.set(R('grants/' + uid), { ...b, more }); };
  /** 먼저 기록에 적고(cb 가 true), 그다음에 서버에서 지운다. 못 적었으면 5초마다 다시 해 본다 */
  function watchGrant(cb) { let v = null, t = 0; const go = () => { if (!v) return; let ok = false; try { ok = cb(v) === true; } catch { /* 다음에 다시 */ } if (ok) { v = null; clearInterval(t); t = 0; st.D.remove(R('grants/' + st.uid)).catch(() => {}); } else t ||= setInterval(go, 5000); }; unsub.push(st.D.onValue(R('grants/' + st.uid), s => { v = s.val(); if (v) go(); }, () => {})); unsub.push(() => clearInterval(t)); }
  let vRef = null, vOn = 0;
  /** 들어온 시각·나간 시각·어디까지 했는지. 서버는 '연결이 끊기면 할 일'도 맡길 때 규칙을 보므로, 줄을 먼저 만들고 나서 맡긴다.
   *  1분마다 off 를 지금으로 밀어 두면 갑자기 닫혀도 머문 시간이 남고, 방장 화면은 off 가 방금이면 접속 중으로 본다 */
  let vAt = 0; const vRow = info => { const o = info(); return { ...o, n: String(o.n || '개미').slice(0, 12) || '개미', rm: String(o.rm || 'ac2').slice(0, 24) }; };
  async function vNew(info) { const D = st.D; vOn = 0; vRef = D.push(R('visits')); await D.set(vRef, { u: st.uid, ...vRow(info), on: D.serverTimestamp(), off: D.serverTimestamp() }); vOn = 1; vAt = Date.now(); D.onDisconnect(vRef).update({ off: D.serverTimestamp() }).catch(() => {}); }
  function visitStart(info) { unsub.push(st.D.onValue(R('.info/connected'), async s => { if (s.val() !== true) return; try { if (!vOn || Date.now() - vAt > 6e5) await vNew(info); else { await st.D.update(vRef, { ...vRow(info), off: st.D.serverTimestamp() }); vAt = Date.now(); st.D.onDisconnect(vRef).update({ off: st.D.serverTimestamp() }).catch(() => {}); } } catch (e) { h.onError?.('visit', e); } })); }
  /** 화면을 보고 있는 동안 1분마다. 10분 넘게 떠났다 오면 새 방문으로 센다 */
  function visitTouch(info) { if (st.status !== 'online' || st.offline) return; if (!vOn || Date.now() - vAt > 6e5) { vNew(info).catch(e => h.onError?.('visit', e)); return; } vAt = Date.now(); st.D.update(vRef, { ...vRow(info), off: st.D.serverTimestamp() }).catch(() => {}); }
  // 투자·러시 기간별 순위: rooms/ac2m-<갈래>-<기간>/users/{uid} (투자 iv 는 ac2n 그대로). m 은 시즌 2. 이름 끝의 2 와 n 은 2026-12-26 초기화 뒤의 새 순위판이라는 뜻(예전 방은 읽지 않는다)
  async function putBoardRank(kind, key, row) { await st.D.set(R(`rooms/${kind === 'iv' ? 'ac2n' : 'ac2m'}-${kind}-${key}/users/${st.uid}`), { ...row, ts: st.D.serverTimestamp() }); }
  async function dropBoardRank(kind, key) { await st.D.remove(R(`rooms/${kind === 'iv' ? 'ac2n' : 'ac2m'}-${kind}-${key}/users/${st.uid}`)); }
  async function readBoardRank(kind, key) { const s = await st.D.get(st.D.query(R(`rooms/${kind === 'iv' ? 'ac2n' : 'ac2m'}-${kind}-${key}/users`), st.D.limitToLast(500))), v = s.val() || {}; return Object.entries(v).map(([uid, r]) => ({ uid, nick: String(r.nick || '').slice(0, 12), title: String(r.title || '').slice(0, 12), pts: +r.pts || 0, stv: +r.stv || 0, gr: String(r.gr || '').slice(0, 130), ts: +r.ts || 0, me: uid === st.uid })); }

  // 친구: 기존 규칙의 fr(내 친구 목록)·freq(받은 요청)과, 공개 모습 한 줄(rooms/ac2m-pal-<코드>/users/{uid})만 쓴다. 우편은 쓰지 않는다
  const palRef = uid => R(`rooms/${palRoom(codeOf(uid))}/users/${uid}`), palPut = row => st.D.set(palRef(st.uid), { ...row, ts: st.D.serverTimestamp() }), palOff = () => st.D.remove(palRef(st.uid)), palGet = uid => st.D.get(palRef(uid)).then(s => s.val());
  /** 코드로 찾기. 접속 번호에서 나온 코드와 맞는 줄만 믿는다(남의 코드 방에 끼어든 줄은 버린다) */
  const palFind = code => st.D.get(R(`rooms/${palRoom(code)}/users`)).then(s => Object.entries(s.val() || {}).filter(([u, r]) => codeOf(u) === code && r).map(([uid, r]) => ({ uid, r }))[0] || null);
  const frSet = (uid, o) => o ? st.D.set(R(`fr/${st.uid}/${uid}`), { ...o, ts: st.D.serverTimestamp() }) : st.D.remove(R(`fr/${st.uid}/${uid}`)), frGet = uid => st.D.get(R(`fr/${uid}/${st.uid}`)).then(s => s.val());
  const reqSend = (to, n) => st.D.set(R(`freq/${to}/${st.uid}`), { n, ts: st.D.serverTimestamp() }), reqDrop = from => st.D.remove(R(`freq/${st.uid}/${from}`)), reqBack = to => st.D.remove(R(`freq/${to}/${st.uid}`));
  const watchReq = cb => { unsub.push(st.D.onValue(R(`freq/${st.uid}`), s => cb(s.val() || {}), () => {})); };

  return { wake, palPut, palOff, palGet, palFind, frSet, frGet, reqSend, reqDrop, reqBack, watchReq, board: () => BD, watchBoard, hostIn, hostOut, cfgPut, banPut, visits, reports, reportDone, grantPut, watchGrant, visitStart, visitTouch, putBoardRank, dropBoardRank, readBoardRank, st, putRaid, readRaid, boardOpen, boardSend, watchVotes, vote, connect, joinRoom, presence, sendChat, report, watchQuotes, writeQuote, saveAccount, loadAccount, watchRank, putRank, dropRank, readDen, putDen, readNews };
}
