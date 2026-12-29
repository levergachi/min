// 저장 보호(W01)·첫 안내 상태(W03)·기기 안 시험 기록(W09). 화면과 서버를 모르는 순수 함수만 둔다.
// 저장소 이름은 부르는 쪽이 'ac2:v1:*' 로 넘기고, 시험판에서는 실제로 'ac2:m1:*' 에 적힌다.

/** 읽기: '기록이 없음'(none)과 '읽지 못함'(bad)을 구분한다. bad 이면 원본 글자를 그대로 돌려준다 */
export function readBox(store, key, ok) {
  let raw; try { raw = store.getItem(key); } catch { return { state: 'bad', raw: null, data: null }; }
  if (raw == null) return { state: 'none', raw: null, data: null };
  try { const d = JSON.parse(raw); if (ok(d)) return { state: 'ok', raw, data: d }; } catch { /* 깨진 글자 */ }
  return { state: 'bad', raw, data: null };
}
/** 쓰기: 여러 칸을 함께 적고 다시 읽어 확인한다. 하나라도 어긋나면 모두 예전 글자로 되돌린다. 성공하면 '' */
export function writeAll(store, list) {
  const old = []; try { for (const [k, v] of list) { old.push([k, store.getItem(k)]); store.setItem(k, v); if (store.getItem(k) !== v) throw new Error('mismatch'); } return ''; }
  catch (e) { for (const [k, v] of old.reverse()) { try { if (v == null) store.removeItem(k); else store.setItem(k, v); } catch { /* 저장소가 막혀 있으면 원본이 그대로 남는다 */ } } return (e && e.name) || 'error'; }
}
/** 바꾸기 전 기록을 옆 칸에 남긴다(읽지 못한 원본은 세 벌까지 따로) */
export function keepCopy(store, tag, body) {
  let k = 'ac2:v1:keep:' + tag; if (tag === 'bad') { let n = 0; while (n < 2 && store.getItem(k + n) != null) n++; k += n; }
  return writeAll(store, [[k, JSON.stringify({ at: Date.now(), ...body })]]);
}
/** 서버 사본과 이 기기 기록 가운데 어느 쪽이 앞서 있나. same · mine · theirs(양쪽을 남기고 물어본다) · bad(서버 사본을 읽을 수 없음) */
export function compareCloud(mine, inv, dev) {
  let a = null; try { a = JSON.parse(inv); } catch { return { k: 'bad', a: null }; } if (!a || typeof a !== 'object' || a.schema !== mine.schema) return { k: 'bad', a: null };
  const sr = Math.floor(+a.cloud?.rev) || 0, my = Math.floor(+mine.cloud?.rev) || 0; if (a.cloud?.dev && a.cloud.dev === dev) return { k: sr === my ? 'same' : 'mine', a };
  return { k: sr > my + (a.cloud?.dev ? 0 : 1) ? 'theirs' : sr === my ? 'same' : 'mine', a };
}

// ── 첫 안내: new(첫 입장 전) → play → won(첫 승리) → up(강화 확인) → done
const STEPS = ['new', 'play', 'won', 'done'];
export function guideOf(raw, fresh) { try { const g = JSON.parse(raw); if (g && g.v === 1 && STEPS.includes(g.step)) return g; } catch { /* 아래 */ } return { v: 1, step: raw == null && fresh ? 'new' : 'done' }; }
export const guideOn = (g, ...s) => !g.off && s.includes(g.step);
export const guideNext = (g, to) => { if (STEPS.indexOf(to) > STEPS.indexOf(g.step)) { g.step = to; return true; } return false; };

// ── 시험 기록: 이 기기에만 남는다. 이름·코드·채팅·보유 종목은 적지 않는다
const FIELDS = ['v', 'at', 'id', 'kind', 'st', 'job', 'mood', 'auto', 'pick', 'spd', 'seed', 'win', 'end', 'hp', 't', 'lv', 'kills', 'run', 'src', 'pay', 'first', 'save'];
export function logAdd(store, row, max = 80) {
  let L = []; try { const q = JSON.parse(store.getItem('ac2:v1:log') || '[]'); if (Array.isArray(q)) L = q; } catch { /* 새로 */ }
  const o = {}; for (const k of FIELDS) if (row[k] !== undefined) o[k] = row[k]; L.push(o); return writeAll(store, [['ac2:v1:log', JSON.stringify(L.slice(-max))]]);
}
export function logRead(store) { try { const q = JSON.parse(store.getItem('ac2:v1:log') || '[]'); return Array.isArray(q) ? q : []; } catch { return []; } }
/** 비율을 합이 정확히 100이 되게 나눈다(최대 나머지 방식) */
export function share100(list) {
  const t = list.reduce((a, v) => a + Math.max(0, v), 0); if (!(t > 0)) return list.map(() => 0); const q = list.map(v => Math.max(0, v) / t * 100), f = q.map(Math.floor); let left = 100 - f.reduce((a, v) => a + v, 0);
  for (const i of q.map((v, j) => [v - f[j], j]).sort((a, b) => b[0] - a[0]).map(v => v[1])) { if (left-- <= 0) break; f[i]++; } return f;
}
