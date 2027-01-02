// 세이브 버전·백업·내보내기·가져오기. 화면과 서버를 모르는 순수 함수만 둔다(시험: tests/save_io.test.mjs).
// st = {getItem,setItem,removeItem,keys()} — 이름은 'ac2:v1:*' 로 넘기고 시험판에서는 실제로 'ac2:m1:*' 에 적힌다(keys 도 'ac2:v1:*' 로 돌려준다).
// 큰 원칙: 원본을 읽을 수 없거나 옮기다 실패하면 원본은 손대지 않는다. 복사본을 먼저 남긴 뒤에만 바꾼다.
import { writeAll } from './safe.js?v=m2-29';

export const REL = 'm2-29', BUILD = '2027-01-03', VER = '1.2';
/** 저장 모양의 번호. 저장 칸의 모양을 바꾸면 하나 올리고 STEPS 에 옮기는 법을 한 줄 더한다 */
export const SCHEMA = 1;
/** 몇 번째 새 출발인가. 하나 올리면 모두 처음부터 다시 시작한다(1 = 2026-12-26). 이 번호가 없는 기록은 초기화 전 기록이다 */
export const EPOCH = 2, isNow = a => !!a && (a.ep | 0) === EPOCH;
const P = 'ac2:v1:', META = P + 'meta', BK = P + 'backup_';
/** 옮기고 지키는 칸. 잠금·시험 기록·기기 번호는 넣지 않는다 */
export const BOXES = ['practice', 'rush', 'settings', 'den', 'guide', 'path'];
const read = (st, k) => { try { return st.getItem(k); } catch { return null; } };
export const readMeta = st => { try { const m = JSON.parse(read(st, META)); return m && Number.isInteger(m.schema) ? m : null; } catch { return null; } };
/** 저장 버전 표시만 지금 것으로 적는다(새로 시작을 골랐을 때) */
export const stamp = (st, now = Date.now()) => writeAll(st, [[META, JSON.stringify({ schema: SCHEMA, at: now, rel: REL, ep: epOf(st) })]]);
const epOf = st => readMeta(st)?.ep | 0;
const boxOf = st => { const o = {}; for (const k of BOXES) { const v = read(st, P + k); if (v != null) o[k] = v; } return o; };

/** 초기화 전 기록을 한 벌 남기고 진행 칸만 비운다. 설정과 화면 상태는 그대로 둔다. 남기지 못하면 아무것도 지우지 않는다.
 *  k: '' 할 일 없음 · 'fresh' 처음 온 사람 · 'reset' 비웠음(keep = 이어 줄 이름·코드·번호) · 그 밖은 실패 까닭 */
export function newEra(st, now = Date.now()) {
  const m = readMeta(st); if ((m?.ep | 0) >= EPOCH || m && m.schema > SCHEMA) return { k: '' };
  const mark = [META, JSON.stringify({ schema: SCHEMA, at: now, rel: REL, ep: EPOCH })], box = boxOf(st), GO = ['practice', 'rush', 'guide', 'path'];
  const COPY = P + 'era_' + EPOCH, keepOf = raw => { let a = null; try { a = JSON.parse(raw); } catch { /* 깨진 기록: 글자 그대로 남겨 둔다 */ } return { nick: typeof a?.nick === 'string' ? a.nick.slice(0, 12) : '', uid: typeof a?.uid === 'string' ? a.uid : '', code: typeof a?.cloud?.code === 'string' ? a.cloud.code : '', acc: a && typeof a === 'object' ? a : null, rush: rushOf(box.rush) }; }; const rushOf = t => { try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : null; } catch { return null; } };
  if (box.practice == null && box.rush == null) {   // 비우다가 멈춘 적이 있으면 남겨 둔 사본에서 이름과 코드를 이어 준다
    let old = null; try { old = JSON.parse(read(st, COPY)); } catch { /* 없음 */ } const e = writeAll(st, [mark]); return e ? { k: e } : old?.box ? { k: 'reset', keep: { ...keepOf(old.box.practice), rush: rushOf(old.box.rush) } } : { k: 'fresh' };
  }
  const cp = JSON.stringify({ v: 1, at: now, why: 'era', rel: m?.rel || '', box }); let e = writeAll(st, [[COPY, cp]]);
  for (const b of e ? allBackups(st).reverse() : []) { try { st.removeItem(b.key); } catch { break; } e = writeAll(st, [[COPY, cp]]); if (!e) break; }   // 자리가 모자랄 때만 오래된 백업부터 비운다
  if (e) return { k: e }; try { for (const k of GO) st.removeItem(P + k); } catch { return { k: 'remove' }; }
  e = writeAll(st, [mark]); return e ? { k: e } : { k: 'reset', keep: keepOf(box.practice) };
}

/** n → n+1 로 옮기는 법. 칸(글자)을 받아 새 칸을 돌려준다. 못 읽는 칸은 그대로 둔다 */
export const STEPS = {
  // 버전 표시가 없던 기록(m2-8 까지). 진동은 켜 둔 것이 기본이 됐다: 예전 기본값(끔)이 그대로 적혀 있으므로 한 번만 켠다
  0: b => { if (!b.settings) return b; let s; try { s = JSON.parse(b.settings); } catch { return b; } if (!s || typeof s !== 'object' || !s.o || typeof s.o !== 'object') return b; s.o.vib = 1; return { ...b, settings: JSON.stringify(s) }; },
};
/** 저장 버전을 지금 것으로. '' 처음·이미 최신 · 'moved' 옮김 · 'newer' 더 새 버전이 적은 기록(손대지 않음) · 그 밖은 실패(원본 그대로, 복사본 있음) */
export function migrate(st, { now = Date.now(), steps = STEPS, schema = SCHEMA } = {}) {
  const m = readMeta(st), b0 = boxOf(st), none = !Object.keys(b0).length; let from = m ? m.schema : none ? schema : 0;
  if (from > schema) return 'newer'; if (from === schema) { if (!m) writeAll(st, [[META, JSON.stringify({ schema, at: now, rel: REL, ep: 0 })]]); return ''; }
  const was = from; let b = b0;
  try { for (; from < schema; from++) { if (!steps[from]) throw new Error('no-step-' + from); b = steps[from]({ ...b }); if (!b || typeof b !== 'object') throw new Error('bad-step-' + from); for (const k in b) if (typeof b[k] !== 'string') throw new Error('bad-box-' + k); } }
  catch (e) { addBackup(st, 'migrate', now); return String(e?.message || e) || 'error'; }
  const ch = Object.keys(b).filter(k => b[k] !== b0[k]); if (ch.length && addBackup(st, 'migrate', now)) return 'no-room';
  const e = writeAll(st, [...ch.map(k => [P + k, b[k]]), [META, JSON.stringify({ schema, at: now, rel: REL, from: was, ep: m?.ep | 0 })]]); return e || 'moved';
}

// ── 백업: 이유가 있는 것(옮기기·가져오기·되돌리기)은 새것부터 3벌, 하루 한 벌은 따로 하나
export const KEEP = 3;
/** 지금 판의 백업만. 초기화 전 백업은 남아 있지만 되돌리기 목록에 넣지 않는다 */
export const backups = st => allBackups(st).filter(b => b.ep === EPOCH);
function allBackups(st) {
  let K = []; try { K = st.keys().filter(k => k.startsWith(BK)); } catch { return []; }
  return K.map(k => { try { const o = JSON.parse(st.getItem(k)); return o && o.box ? { key: k, at: +o.at || 0, why: String(o.why || ''), ep: o.ep | 0, box: o.box } : null; } catch { return null; } }).filter(Boolean).sort((a, b) => b.at - a.at);
}
/** 지금 칸들을 옆에 남긴다. 자리가 모자라면 더 오래된 백업을 하나씩 비우며 다시 하되, 하나뿐인 백업은 지우지 않는다. 성공하면 '' */
export function addBackup(st, why, now = Date.now()) {
  const box = boxOf(st); if (!box.practice && !box.rush) return ''; let L = backups(st); const same = L.find(b => (why === 'daily') === (b.why === 'daily') && BOXES.every(k => b.box[k] === box[k])); if (same) return '';
  let at = now; while (L.some(b => b.key === BK + at)) at++;
  const v = JSON.stringify({ v: 1, at, why, rel: REL, ep: EPOCH, box }); let e = writeAll(st, [[BK + at, v]]);
  for (const x of e ? allBackups(st).filter(b => b.ep !== EPOCH).reverse() : []) { try { st.removeItem(x.key); } catch { return e; } e = writeAll(st, [[BK + at, v]]); if (!e) break; }
  while (e && L.length > 1) { const x = L.pop(); try { st.removeItem(x.key); } catch { return e; } e = writeAll(st, [[BK + at, v]]); }
  if (e) return e; L = backups(st); const old = [...L.filter(b => b.why !== 'daily').slice(KEEP), ...L.filter(b => b.why === 'daily').slice(1)]; for (const b of old) try { st.removeItem(b.key); } catch { /* 다음에 */ } return '';
}
/** 하루 한 번, 읽을 수 있는 기록일 때만 */
export function dailyBackup(st, now = Date.now()) { const d = backups(st).find(b => b.why === 'daily'); return d && now - d.at < 20 * 3600e3 ? '' : addBackup(st, 'daily', now); }
/** 백업을 제자리로. 지금 것은 먼저 백업한다 */
export function restoreBackup(st, key, now = Date.now()) {
  const b = backups(st).find(q => q.key === key); if (!b) return 'none'; const box = b.box, e = addBackup(st, 'restore', now); if (e) return e;
  return writeAll(st, BOXES.filter(k => typeof box[k] === 'string').map(k => [P + k, box[k]]));
}

// ── 내보내기·가져오기
export const MAX = 1_500_000;
/** 글자 묶음의 지문(깨짐 확인용. 비밀 유지용이 아니다) */
export function sum(s, seed = 0) {
  let a = 0xdeadbeef ^ seed, b = 0x41c6ce57 ^ seed; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
const sign = (key, body) => key ? sum(key + '|' + body + '|' + key, 7) : '';
/** 내보내는 글자. 이어하기 코드·계정 번호·기기 번호는 뺀다. 채팅과 차단 목록은 처음부터 이 안에 없다 */
export function pack(acc, rush, { key = '', now = Date.now() } = {}) {
  const a = structuredClone(acc); delete a.uid; a.cloud = { code: '', rev: 0, at: 0 }; const body = JSON.stringify({ acc: a, rush });
  return JSON.stringify({ app: 'antcity-2d', fmt: 1, schema: SCHEMA, rel: REL, at: now, sum: sum(body), sig: sign(key, body), body });
}
const BADKEY = new Set(['__proto__', 'constructor', 'prototype']);
/** 남이 만든 글자일 수 있다: 이상한 이름의 칸, 태그 글자, 끝없는 깊이를 버린다 */
export function clean(v, d = 0) {
  if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'string') { const s = v.slice(0, 20000).replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ''); return /^\s*[[{]/.test(s) ? s : s.replace(/["'`]/g, ''); }
  if (typeof v !== 'object' || d > 14) return null; if (Array.isArray(v)) return v.slice(0, 5000).map(q => clean(q, d + 1));
  const o = {}; for (const k of Object.keys(v).slice(0, 5000)) if (!BADKEY.has(k) && !/[<>"'`]/.test(k)) o[k] = clean(v[k], d + 1); return o;
}
const WHY = { size: '너무 큰 파일이에요.', json: '세이브 글자가 아니에요. 처음부터 끝까지 다 복사했는지 봐 주세요.', app: '주식개미 세이브가 아니에요.', newer: '더 새 버전에서 만든 세이브예요. 새로고침한 뒤 다시 해 주세요.', old: '초기화 전 기록이라 가져올 수 없어요. 주식개미는 2026년 12월 26일에 모두 새로 시작했어요.', sum: '중간에 글자가 빠지거나 바뀌었어요. 다시 복사해 주세요.', shape: '안에 든 기록을 읽지 못했어요.' };
export const whyText = k => WHY[k] || WHY.shape;
/** 읽기만 한다. fix(acc, rush) 는 게임의 고치기 함수들로 두 기록을 바로잡아 돌려준다. {err} 또는 {acc, rush, own, at} */
export function unpack(text, { key = '', fix }) {
  if (typeof text !== 'string' || text.length > MAX) return { err: 'size' }; let o; try { o = JSON.parse(text.trim().replace(/^\ufeff/, '')); } catch { return { err: 'json' }; }
  if (!o || o.app !== 'antcity-2d' || typeof o.body !== 'string') return { err: 'app' }; if (!(o.fmt <= 1) || !(o.schema <= SCHEMA)) return { err: 'newer' }; if (sum(o.body) !== o.sum) return { err: 'sum' };
  try { const b = clean(JSON.parse(o.body)); if (b?.acc && !isNow(b.acc)) return { err: 'old' }; const q = fix(b.acc, b.rush); if (!q) return { err: 'shape' }; return { ...q, own: !!key && o.sig === sign(key, o.body), at: +o.at || 0 }; } catch { return { err: 'shape' }; }
}
/** 이 기기에서 만든 세이브인지 알아보는 열쇠. 내보내는 글자에는 들어가지 않는다 */
export function deviceKey(st) { let k = read(st, P + 'savekey'); if (k && k.length >= 16) return k; const a = new Uint32Array(5); try { crypto.getRandomValues(a); } catch { for (let i = 0; i < 5; i++) a[i] = Math.random() * 2 ** 32; } k = [...a].map(n => n.toString(36)).join(''); return writeAll(st, [[P + 'savekey', k]]) ? '' : k; }
/** 진짜 저장소를 'ac2:v1:*' 이름으로 보는 창. 시험판은 'ac2:m1:*' 에 적는다 */
export function mapStore(raw) {
  const to = k => k.replace(/^ac2:v1:/, 'ac2:m1:');
  return { getItem: k => raw.getItem(to(k)), setItem: (k, v) => raw.setItem(to(k), v), removeItem: k => raw.removeItem(to(k)), keys: () => { const L = raw.keys ? raw.keys() : Array.from({ length: raw.length }, (_, i) => raw.key(i)); return L.filter(k => k && k.startsWith('ac2:m1:')).map(k => k.replace(/^ac2:m1:/, 'ac2:v1:')); } };
}
