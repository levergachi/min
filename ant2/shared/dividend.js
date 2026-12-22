// shared/dividend.js — 배당락 해적단 (확정 5 3단계 ②, 순수)
// 배당주·배당 ETF에만 가벼운 이벤트 연출: 보스 체력 10%를 배당 상자 10개로 분리 · 도주 · '해적의 금고' 표시.
// 시작 전 '추격/호위' 택1 · 보스당 1회 · 상자별 회수/탈취 상태 기록으로 이중 차감 방지.
// 실제 원금·평단·배당금·세금은 건드리지 않는다(재미·연출 전용 · 보상 0).
export const CHESTS = 10;              // 상자 10개 = 보스 체력 10%씩
export const CHEST_HP = 10;            // 상자 하나당 몸체 체력 10%
export const RAID_MODES = Object.freeze({ chase: '추격', guard: '호위' });
export const SAVED_RATE = Object.freeze({ chase: 0.5, guard: 0.8 });   // 상자 회수 확률(연출)
export const DIV_DISCLAIMER = '게임 설정 예시값 · 실제 배당·세금·원금과 무관한 연출이며 배당금을 지급하지 않아요.';
export const QUARTER_MONTHS = Object.freeze([2, 5, 8, 11]);          // 3·6·9·12월 (0-based)
export const KST_MS = 9 * 3600 * 1000;

// 대표 배당주·배당 ETF 20종 (배당률은 게임 설정 예시값)
export const DIV_TABLE = Object.freeze({
  SCHD: { yieldPct: 3.5, label: '배당 ETF' }, JEPI: { yieldPct: 7.2, label: '미국 배당' }, JEPQ: { yieldPct: 9.1, label: '커버드콜' },
  KO: { yieldPct: 3.0, label: '코카콜라' }, PG: { yieldPct: 2.5, label: 'P&G' }, MCD: { yieldPct: 2.4, label: '맥도날드' },
  PEP: { yieldPct: 3.1, label: '펩시코' }, PM: { yieldPct: 4.7, label: '필립모리스' }, MO: { yieldPct: 7.0, label: '알트리아' },
  O: { yieldPct: 5.5, label: '리얼티인컴' }, DLR: { yieldPct: 3.8, label: '디지털리얼티' }, EQIX: { yieldPct: 2.0, label: '에퀴닉스' },
  T: { yieldPct: 4.0, label: 'AT&T' }, VZ: { yieldPct: 6.2, label: '버라이즌' }, TLT: { yieldPct: 4.4, label: '미국장기국채' },
  SGOV: { yieldPct: 4.2, label: '초단기국채' }, GIS: { yieldPct: 3.6, label: '제너럴밀스' }, JNJ: { yieldPct: 2.9, label: '존슨앤드존슨' },
  PLD: { yieldPct: 3.2, label: '프롤로지스' }, AMT: { yieldPct: 3.5, label: '아메리칸타워' },
});
export const DIV_TICKERS = Object.freeze(Object.keys(DIV_TABLE));

export function dividendOf(sym) { const x = DIV_TABLE[sym]; return x ? { ticker: sym, ...x, freq: 4 } : null; }
export const isDividend = sym => !!DIV_TABLE[sym];

const pad2 = n => String(n).padStart(2, '0');
const kstYMD = ms => { const d = new Date(ms + KST_MS); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
/** 분기 배당락일(3·6·9·12월 셋째 금요일, KST 00:00) 목록 */
export function exDatesOfYear(y) {
  return QUARTER_MONTHS.map(m => {
    const first = new Date(Date.UTC(y, m, 1)).getUTCDay();
    const firstFri = 1 + ((5 - first + 7) % 7);
    const thirdFri = firstFri + 14;
    return Date.UTC(y, m, thirdFri) - KST_MS;
  });
}
/** 다음 배당락일: { at, key:'YYYY-MM-DD', label:'MM/DD', daysLeft } */
export function nextExDate(now = Date.now()) {
  const [y] = kstYMD(now);
  const list = [...exDatesOfYear(y), ...exDatesOfYear(y + 1)];
  const at = list.find(t => t + 86400000 > now) ?? list[list.length - 1];
  const [yy, mm, dd] = kstYMD(at);
  return { at, key: yy + '-' + pad2(mm + 1) + '-' + pad2(dd), label: pad2(mm + 1) + '/' + pad2(dd), daysLeft: Math.max(0, Math.ceil((at - now) / 86400000)) };
}

// ── 해적단 상태: acc.pirate[sym] = { sym, ex, mode, chests:[null|'saved'|'taken'×10], bodyHp, fled, at } ──
export function raidOf(pirate, sym, exKey) {
  const r = pirate && pirate[sym];
  return r && r.ex === exKey ? r : null;
}
/** 시작: 모드 택1 · 같은 보스(같은 배당락일)당 1회 */
export function startRaid(pirate, sym, exKey, mode, now = Date.now()) {
  if (!isDividend(sym)) return { ok: false, reason: 'not-dividend' };
  if (mode !== 'chase' && mode !== 'guard') return { ok: false, reason: 'mode' };
  const cur = pirate[sym];
  if (cur && cur.ex === exKey) return { ok: false, reason: 'already', raid: cur };
  const raid = { sym, ex: exKey, mode, chests: Array(CHESTS).fill(null), bodyHp: 100, fled: false, at: now };
  pirate[sym] = raid;
  return { ok: true, raid };
}
/** 상자 하나 열기: 몸체 −10% · 같은 상자 다시 열면 차감 없음(이중 차감 방지) */
export function openChest(raid, idx, rng = Math.random) {
  if (!raid) return { ok: false, reason: 'no-raid' };
  if (raid.fled) return { ok: false, reason: 'fled' };
  if (!Number.isInteger(idx) || idx < 0 || idx >= CHESTS) return { ok: false, reason: 'range' };
  if (raid.chests[idx]) return { ok: false, reason: 'opened', outcome: raid.chests[idx], bodyHp: raid.bodyHp, fled: raid.fled, opened: raid.chests.filter(Boolean).length };
  const p = SAVED_RATE[raid.mode] ?? SAVED_RATE.chase;
  const outcome = rng() < p ? 'saved' : 'taken';
  raid.chests[idx] = outcome;
  const opened = raid.chests.filter(Boolean).length;
  raid.bodyHp = Math.max(0, 100 - opened * CHEST_HP);
  if (opened >= CHESTS) raid.fled = true;
  return { ok: true, outcome, bodyHp: raid.bodyHp, fled: raid.fled, opened };
}
export function raidSummary(raid) {
  if (!raid) return null;
  const opened = raid.chests.filter(Boolean).length;
  return { opened, left: CHESTS - opened, saved: raid.chests.filter(x => x === 'saved').length, taken: raid.chests.filter(x => x === 'taken').length, bodyHp: raid.bodyHp, fled: raid.fled, mode: raid.mode };
}
/** 오늘의 배당주 목록(차트에 있는 것만 · 배당률 높은 순) */
export function dividendList(items) {
  return DIV_TICKERS.filter(t => items && items[t]).map(t => ({ ...dividendOf(t) })).sort((a, b) => b.yieldPct - a.yieldPct);
}
