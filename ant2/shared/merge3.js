// shared/merge3.js — 입문 승급 합성 · 여분 3기 합성 · 1,200회 천장 (순수 로직)
// 앱 시작 때 loadRoster(roster.json 내용)를 한 번 부른다.
export const INTRO_TICKERS = Object.freeze(['SITM', 'GIS', 'RXRX']);
export const INTRO_RESULT = 'ALAB';
export const INTRO_COPIES = 2;
export const INTRO_LABEL = '입문 계약 · 결과 고정';
export const MERGE_COST = 3;
export const CEILING = 1200;
export const TOP_GRADE = 'MYTHIC';
export const TRANSCEND_DUPS = Object.freeze([0, 1, 3, 5]); // 단계별 필요 중복 수
const MAX_COPIES = 1295; // 36진수 2자리 상한
let R = null;
/** 로스터 등록 + 검사. 문제 목록을 돌려주며 비어 있어야 정상이다 */
export function loadRoster(data) {
  // roster.json 의 grade_order 는 신화→일반(내림차순)이므로 승급 순(F→MYTHIC)으로 뒤집는다
  const order = [...data.grade_order].reverse();
  const byGrade = Object.fromEntries(order.map((g) => [g, []]));
  const byTicker = {};
  const byNo = {};
  const problems = [];
  for (const u of data.roster) {
    if (byTicker[u.ticker]) problems.push(`티커 중복 ${u.ticker}`);
    if (byNo[u.no]) problems.push(`번호 중복 ${u.no}`);
    if (!byGrade[u.grade]) {
      problems.push(`등급 오류 ${u.ticker}`);
      continue;
    }
    byTicker[u.ticker] = u;
    byNo[u.no] = u;
    byGrade[u.grade].push(u);
  }
  for (const g of order) if (!byGrade[g].length) problems.push(`빈 등급 ${g}`);
  if (data.level_curve?.length !== 6) problems.push('level_curve 는 6구간이어야 함');
  for (const t of INTRO_TICKERS) if (byTicker[t]?.grade !== 'F') problems.push(`입문 재료 ${t} 가 F급이 아님`);
  if (byTicker[INTRO_RESULT]?.grade !== 'E') problems.push(`${INTRO_RESULT} 가 E급이 아님`);
  R = { order, byGrade, byTicker, byNo, curve: data.level_curve };
  return problems;
}
function need() {
  if (!R) throw new Error('merge3: loadRoster 를 먼저 호출');
  return R;
}
/**
 * 새 도감. own=보유 수, c=일반 소환 누적, y=천장 사용 횟수, i=입문 단계(0·1·2), m=합성 순 번,
 * lock·fav=티커 목록, rsv={티커:목표 초월 단계}, out={티커:출전 수}
 */
export function newCollection() {
  return { v: 1, own: {}, c: 0, y: 0, i: 0, m: 0, lock: [], fav: [], rsv: {}, out: {} };
}
export const copiesOf = (col, ticker) => col.own[ticker] ?? 0;
function add(col, ticker, n = 1) {
  const isNew = !col.own[ticker];
  col.own[ticker] = Math.min(MAX_COPIES, copiesOf(col, ticker) + n);
  return isNew;
}
function take(col, ticker, n = 1) {
  const left = copiesOf(col, ticker) - n;
  if (left < 0) throw new Error(`merge3: ${ticker} 수량 부족`);
  if (left === 0) delete col.own[ticker];
  else col.own[ticker] = left;
}
const pick = (list, rng) => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
// ── 입문 계약 (소환 카운터 제외) ──
/** 입문 재료 지급: 3종 × 2기. 계정당 1회 */
export function grantIntro(col) {
  need();
  if (col.i !== 0) return { ok: false, reason: 'done' };
  for (const t of INTRO_TICKERS) add(col, t, INTRO_COPIES);
  col.i = 1;
  return {
    ok: true,
    label: INTRO_LABEL,
    granted: INTRO_TICKERS.map((ticker) => ({ ticker, n: INTRO_COPIES })),
  };
}
/** 입문 승급 체험: 한 기씩 합쳐 ALAB 1기 확정 */
export function introMerge(col) {
  const { byTicker } = need();
  if (col.i !== 1) return { ok: false, reason: col.i === 0 ? 'grant-first' : 'done' };
  if (INTRO_TICKERS.some((t) => copiesOf(col, t) < 1)) return { ok: false, reason: 'material' };
  for (const t of INTRO_TICKERS) take(col, t);
  const isNew = add(col, INTRO_RESULT);
  col.i = 2;
  return {
    ok: true,
    label: INTRO_LABEL,
    used: [...INTRO_TICKERS],
    result: { ticker: INTRO_RESULT, grade: byTicker[INTRO_RESULT].grade, isNew },
  };
}
// ── 일반 소환 ──
/** 소환 적용 레벨 */
export const effectiveLevel = (mainLevel, slotLevel) => Math.max(1, mainLevel || 1, slotLevel || 1);
/** 레벨에 맞는 확률 구간 */
export function curveAt(level) {
  const { curve } = need();
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  return curve[Math.min(curve.length - 1, Math.floor((lv - 1) / 10))];
}
function rollGrade(level, rng) {
  const { order } = need();
  const row = curveAt(level);
  const total = order.reduce((s, g) => s + (Number(row[g]) || 0), 0);
  let x = rng() * total;
  let last = order[0];
  for (const g of order) {
    const w = Number(row[g]) || 0;
    if (w <= 0) continue;
    last = g;
    if (x < w) return g;
    x -= w;
  }
  return last;
}
/** 쓸 수 있는 신화 선택권 수 */
export const ceilingTickets = (col) => Math.max(0, Math.floor(col.c / CEILING) - col.y);
/** 일반 소환 n회. 먼저 신화를 얻어도 카운터는 유지된다 */
export function summon(col, level, rng = Math.random, n = 1) {
  const { byGrade } = need();
  if (!Number.isInteger(n) || n < 1 || n > 100) throw new Error('summon: n 은 1~100');
  const pulls = [];
  for (let k = 0; k < n; k++) {
    const grade = rollGrade(level, rng);
    const { ticker } = pick(byGrade[grade], rng);
    const isNew = add(col, ticker);
    col.c += 1;
    pulls.push({ ticker, grade, isNew });
  }
  return {
    pulls,
    counter: col.c,
    toCeiling: CEILING - (col.c % CEILING),
    ceilingReady: ceilingTickets(col) > 0,
  };
}
// ── 천장 ──
/** 지금 고를 수 있는 신화 티커. 첫 번째는 전체, 이후는 미보유만(모두 보유했으면 전체) */
export function ceilingChoices(col) {
  const all = need().byGrade[TOP_GRADE].map((u) => u.ticker);
  if (col.y === 0) return all;
  const missing = all.filter((t) => !copiesOf(col, t));
  return missing.length ? missing : all;
}
/** 신화 1종 직접 선택 */
export function pickCeiling(col, ticker) {
  if (ceilingTickets(col) < 1) return { ok: false, reason: 'not-ready' };
  if (!ceilingChoices(col).includes(ticker)) return { ok: false, reason: 'not-allowed' };
  const isNew = add(col, ticker);
  col.y += 1;
  return { ok: true, result: { ticker, grade: TOP_GRADE, isNew }, left: ceilingTickets(col) };
}
// ── 보호 ──
/** 출전 목록 반영(같은 종목 여러 기 가능). 불러오기·편성 변경 뒤에 호출 */
export function setDeployed(col, tickers) {
  col.out = {};
  for (const t of tickers) if (t) col.out[t] = (col.out[t] ?? 0) + 1;
}
/** 잠금('lock') 또는 즐겨찾기('fav') 켜고 끄기 → 켜졌으면 true */
export function toggleFlag(col, kind, ticker) {
  if (kind !== 'lock' && kind !== 'fav') throw new Error('toggleFlag: lock 또는 fav');
  const on = !col[kind].includes(ticker);
  col[kind] = on ? [...col[kind], ticker] : col[kind].filter((t) => t !== ticker);
  return on;
}
/** 초월 예약: 목표 단계(1~3)에 필요한 수만큼 보호. 0이면 해제 */
export function reserveTranscend(col, ticker, tier) {
  if (tier >= 1 && tier <= 3) col.rsv[ticker] = Math.floor(tier);
  else delete col.rsv[ticker];
}
/** 합성에 쓰지 않고 남길 수. 어떤 경우에도 종류별 1기는 남는다 */
export function keepOf(col, ticker) {
  const n = copiesOf(col, ticker);
  if (col.lock.includes(ticker) || col.fav.includes(ticker)) return n;
  let keep = Math.max(1, col.out[ticker] ?? 0, 1 + TRANSCEND_DUPS[col.rsv[ticker] ?? 0]);
  if (col.i === 1 && INTRO_TICKERS.includes(ticker)) keep = Math.max(keep, INTRO_COPIES); // 입문 재료 보호
  return Math.min(n, keep);
}
// ── 합성 ──
/**
 * 합성 미리보기(상태 변경 없음). 여분이 많은 종목부터 3기를 고른다.
 * tierDrop=이번 합성으로 초월 단계가 내려가는 종목
 */
export function mergePreview(col, grade) {
  const { order, byGrade } = need();
  const base = { grade, next: null, spare: 0, times: 0, use: [], tierDrop: [], seq: col.m };
  const g = order.indexOf(grade);
  const next = order[g + 1];
  if (g < 0 || grade === TOP_GRADE || !next) return { ok: false, reason: 'grade', ...base };
  const pool = byGrade[grade]
    .map((u) => ({ t: u.ticker, no: u.no, n: copiesOf(col, u.ticker) - keepOf(col, u.ticker) }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n || a.no - b.no);
  const spare = pool.reduce((s, x) => s + x.n, 0);
  const info = { ...base, next, spare, times: Math.floor(spare / MERGE_COST) };
  if (spare < MERGE_COST) return { ok: false, reason: 'material', ...info };
  const count = {};
  const use = [];
  for (const x of pool) {
    const n = Math.min(x.n, MERGE_COST - use.length);
    for (let k = 0; k < n; k++) use.push(x.t);
    if (n > 0) count[x.t] = n;
    if (use.length === MERGE_COST) break;
  }
  const tierDrop = Object.entries(count)
    .map(([ticker, n]) => ({
      ticker,
      from: transcendTier(copiesOf(col, ticker)),
      to: transcendTier(copiesOf(col, ticker) - n),
    }))
    .filter((x) => x.to < x.from);
  return { ok: true, ...info, use, tierDrop };
}
/**
 * 여분 3기 → 상위 등급 1기 확정(소환 카운터 제외).
 * seq 에 미리보기의 seq 를 넘기면 두 번 누르기로 재차감되지 않는다.
 */
export function merge(col, grade, rng = Math.random, { seq } = {}) {
  const { byGrade } = need();
  if (seq !== undefined && seq !== col.m) return { ok: false, reason: 'stale' };
  const pv = mergePreview(col, grade);
  if (!pv.ok) return { ok: false, reason: pv.reason };
  for (const t of pv.use) take(col, t);
  const { ticker } = pick(byGrade[pv.next], rng);
  const isNew = add(col, ticker);
  col.m += 1;
  return { ok: true, used: pv.use, result: { ticker, grade: pv.next, isNew }, tierDrop: pv.tierDrop };
}
/** 한 등급 일괄 합성. MYTHIC 은 재료로 쓰지 않는다 */
export function mergeAll(col, grade, rng = Math.random) {
  const results = [];
  const times = mergePreview(col, grade).times;
  for (let k = 0; k < times; k++) {
    const r = merge(col, grade, rng);
    if (!r.ok) break;
    results.push(r);
  }
  return results;
}
/** 초월 단계(0~3). 중복 1·3·5기 = 보유 2·4·6기 */
export function transcendTier(copies) {
  const dup = Math.max(0, copies - 1);
  let tier = 0;
  for (let k = 1; k < TRANSCEND_DUPS.length; k++) if (dup >= TRANSCEND_DUPS[k]) tier = k;
  return tier;
}
// ── 저장 (acc.col) ──
/** 저장용 압축. 로스터 no 순서로 종목당 2자. no 는 배포 뒤 바꾸지 않는다 */
export function packCollection(col) {
  const { byNo } = need();
  const max = Math.max(...Object.keys(byNo).map(Number));
  let o = '';
  for (let no = 1; no <= max; no++) {
    const u = byNo[no];
    o += (u ? copiesOf(col, u.ticker) : 0).toString(36).padStart(2, '0');
  }
  const out = {
    v: 1,
    o: o.replace(/(?:00)+$/, (z, at) => (at % 2 ? '0' : '')),
    c: col.c,
    y: col.y,
    i: col.i,
    m: col.m,
  };
  if (col.lock.length) out.l = col.lock;
  if (col.fav.length) out.f = col.fav;
  if (Object.keys(col.rsv).length) out.r = col.rsv;
  return out;
}
/** 저장값 복원. 이후 setDeployed 로 출전 목록을 다시 넣는다 */
export function unpackCollection(saved) {
  const { byNo } = need();
  const col = newCollection();
  if (!saved) return col;
  const o = saved.o ?? '';
  for (let k = 0; k * 2 < o.length; k++) {
    const n = parseInt(o.slice(k * 2, k * 2 + 2).padEnd(2, '0'), 36);
    const u = byNo[k + 1];
    if (u && n > 0) col.own[u.ticker] = n;
  }
  col.c = saved.c ?? 0;
  col.y = saved.y ?? 0;
  col.i = saved.i ?? 0;
  col.m = saved.m ?? 0;
  col.lock = [...(saved.l ?? [])];
  col.fav = [...(saved.f ?? [])];
  col.rsv = { ...(saved.r ?? {}) };
  return col;
}
