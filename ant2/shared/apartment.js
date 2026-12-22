// shared/apartment.js — 평단 아파트 + 본전항 (순수 계산, 종가는 charts.json 의 p 배열)
import { LEV, isKR, priceToP4, splitFactor } from '../shared/settle3x.js?v=p2-7';
// ── 시험값 ──
export const FLOOR_STEP = 1.01; // 한 층 = 1%
export const FLOOR_BASE_P4 = 10_000; // 미국 기준가 $1
export const FLOOR_BASE_P4_KR = 10_000_000; // 한국 기준가 ₩1,000
export const BASE_LOW_FLOOR = 10; // 구운 기준가에서 100일 최저가가 놓일 층
export const ANTS_PER_DAY = 3; // 종가가 하루 머물 때마다 입주하는 개미 수
export const ABANDONED_SHOW = 3; // 최고층 위로 보여줄 폐건물 층수
export const ABANDONED_MAX = 300;
export const SHIP_START = 100; // 모의 $100
/** 봉인 대사: 출항 때 하나 고르고(생략 가능) 귀항 때 공개 */
export const SEALED_LINES = Object.freeze([
  '형들 나 잠깐만 다녀올게.',
  '엄마 나 오늘 늦어.',
  '여기서 더 떨어질 게 있나?',
  '이번엔 진짜 장기투자다.',
]);
const LN_STEP = Math.log(FLOOR_STEP);
/** 종목의 기본 기준가. bases 는 buildFloorBases 로 구운 표 */
export const baseOf = (sym, bases) => bases?.[sym] ?? (isKR(sym) ? FLOOR_BASE_P4_KR : FLOOR_BASE_P4);
/** 가격(p4) → 층(정수). 기준가보다 싸면 음수(지하) */
export function floorOf(p4, base = FLOOR_BASE_P4) {
  const x = Number(p4) / Number(base);
  if (!(x > 0) || !Number.isFinite(x)) return null;
  return Math.floor(Math.log(x) / LN_STEP + 1e-9);
}
/** 층 표시 이름 */
export const floorName = (f) => (f === 0 ? '로비' : f < 0 ? `지하 ${-f}층` : `${f}층`);
/** 기준가 표 생성. 배포 때 1회만 만들어 파일로 고정한다(매일 다시 만들면 층이 바뀐다). */
export function buildFloorBases(chartsItems) {
  const out = {};
  for (const [sym, it] of Object.entries(chartsItems ?? {})) {
    const closes = it.p ?? [];
    const { start } = scan(closes, sym);
    let low = Infinity;
    for (let i = start; i < closes.length; i++) if (closes[i] > 0) low = Math.min(low, closes[i]);
    if (Number.isFinite(low)) {
      out[sym] = Math.max(1, Math.floor(priceToP4(low) / FLOOR_STEP ** BASE_LOW_FLOOR));
    }
  }
  return out;
}
// 일별 비율과 안전 시작점. 분할로 의심되는 날이 있으면 그날 이후만 쓴다(값을 지어내지 않음).
function scan(closes, sym = '') {
  const ratio = new Array(closes.length).fill(NaN);
  let prev = 0;
  let start = 0;
  for (let i = 0; i < closes.length; i++) {
    const p = Number(closes[i]);
    if (!(p > 0)) continue;
    if (!prev) start = i;
    else if (splitFactor(p / prev, sym)) start = i;
    else ratio[i] = p / prev;
    prev = p;
  }
  return { ratio, start };
}
/**
 * 아파트 상태. closesArr=가격 배열(오래된 것부터), myAvgP4=내 평단(없으면 null).
 * blackoutDays: 0=불 켜짐, n=정전 n거래일째, null=기록 이전.
 */
export function apartmentOf(closesArr, myAvgP4 = null, { sym = '', base = baseOf(sym) } = {}) {
  const { start } = scan(closesArr, sym);
  const floors = [];
  for (let i = start; i < closesArr.length; i++) {
    if (closesArr[i] > 0) floors.push(floorOf(priceToP4(closesArr[i]), base));
  }
  if (!floors.length) return null;
  const npc = {};
  let minFloor = Infinity;
  let maxFloor = -Infinity;
  for (const f of floors) {
    npc[f] = (npc[f] ?? 0) + ANTS_PER_DAY;
    minFloor = Math.min(minFloor, f);
    maxFloor = Math.max(maxFloor, f);
  }
  const curFloor = floors.at(-1);
  const floor = myAvgP4 === null || myAvgP4 === undefined ? null : floorOf(myAvgP4, base);
  let lit = null;
  let blackoutDays = null;
  if (floor !== null) {
    lit = curFloor >= floor;
    for (let i = floors.length - 1; i >= 0; i--) {
      if (floors[i] >= floor) {
        blackoutDays = floors.length - 1 - i;
        break;
      }
    }
  }
  // 폐건물 = 기록 기간 중 종가가 한 번도 닿지 못한 위층
  const top = Math.min(Math.max(maxFloor + ABANDONED_SHOW, floor ?? -Infinity), maxFloor + ABANDONED_MAX);
  const abandoned = [];
  for (let f = maxFloor + 1; f <= top; f++) abandoned.push(f);
  return {
    sym,
    floor,
    curFloor,
    lit,
    blackoutDays,
    npc,
    abandoned,
    minFloor,
    maxFloor,
    mineAbandoned: floor !== null && floor > maxFloor,
    gapFloors: floor === null ? null : floor - curFloor,
    recordDays: floors.length,
  };
}
/** 그리기용 층 목록(위층부터) */
export function floorRows(ap) {
  if (!ap) return [];
  const top = ap.abandoned.at(-1) ?? ap.maxFloor;
  const bottom = Math.min(ap.minFloor, ap.floor ?? ap.minFloor);
  const rows = [];
  for (let f = top; f >= bottom; f--) {
    rows.push({
      floor: f,
      name: floorName(f),
      ants: ap.npc[f] ?? 0,
      lit: ap.curFloor >= f,
      mine: ap.floor === f,
      elevator: ap.curFloor === f,
      abandoned: f > ap.maxFloor,
    });
  }
  return rows;
}
// i일 종가에 출항한 배의 현재 상태
function sailFrom(ratio, i, last) {
  let v = SHIP_START;
  for (let j = i + 1; j <= last; j++) {
    if (!Number.isFinite(ratio[j])) continue;
    v *= Math.max(0, 1 + LEV * (ratio[j] - 1));
    if (v <= 0) return { status: 'sunk', days: j - i, value: 0 };
    if (v >= SHIP_START - 1e-9) return { status: 'returned', days: j - i, value: v };
  }
  return { status: 'sail', days: last - i, value: v };
}
/**
 * 매 거래일 종가에 띄운 배 목록. msgs={idx: 대사번호}는 귀항한 배만 공개된다.
 * days=출항 뒤 지난 거래일(귀항·침몰한 배는 그날까지).
 */
export function ships(closesArr, { sym = '', msgs = {} } = {}) {
  const { ratio, start } = scan(closesArr, sym);
  const last = closesArr.length - 1;
  const out = [];
  for (let i = start; i <= last; i++) {
    if (!(closesArr[i] > 0)) continue;
    const ship = { idx: i, ...sailFrom(ratio, i, last) };
    const line = SEALED_LINES[msgs[i]];
    if (ship.status === 'returned' && line) ship.msg = line;
    out.push(ship);
  }
  return out;
}
/** dayIdx 날 귀항한 배들(기본값은 마지막 거래일) */
export function returningOn(closesArr, dayIdx = closesArr.length - 1, opts = {}) {
  return ships(closesArr, opts).filter((s) => s.status === 'returned' && s.idx + s.days === dayIdx);
}
/** 내 배. mine={d:'YYMMDD', m?:대사번호}. 기록 이전이면 null */
export function myShip(item, mine, sym = '') {
  if (!item?.d?.length || !mine?.d) return null;
  if (mine.d > item.d.at(-1)) return { status: 'sail', days: 0, value: SHIP_START };
  const idx = item.d.indexOf(mine.d);
  const { ratio, start } = scan(item.p, sym);
  if (idx < start) return null;
  const ship = { idx, ...sailFrom(ratio, idx, item.d.length - 1) };
  const line = SEALED_LINES[mine.m];
  if (ship.status === 'returned' && line) ship.msg = line;
  return ship;
}
/** 전 종목 본전항 집계. 하루 한 번만 계산해 메모리에 둔다. */
export function buildApartmentFromCharts(chartsItems) {
  const bySym = {};
  const total = { today: 0, todayUS: 0, todayKR: 0, sailing: 0, sunk: 0 };
  let longest = { sym: null, days: 0, status: null };
  for (const [sym, it] of Object.entries(chartsItems ?? {})) {
    if (!it?.p?.length) continue;
    const last = it.p.length - 1;
    const row = { day: it.d?.[last] ?? null, today: 0, sailing: 0, sunk: 0, longest: 0 };
    for (const s of ships(it.p, { sym })) {
      if (s.status === 'returned' && s.idx + s.days === last) row.today++;
      if (s.status === 'sail') row.sailing++;
      if (s.status === 'sunk') {
        row.sunk++;
        continue;
      }
      row.longest = Math.max(row.longest, s.days);
      if (s.days > longest.days) longest = { sym, days: s.days, status: s.status };
    }
    bySym[sym] = row;
    total.today += row.today;
    total[isKR(sym) ? 'todayKR' : 'todayUS'] += row.today;
    total.sailing += row.sailing;
    total.sunk += row.sunk;
  }
  return { bySym, total, longest };
}
/** 공유 문구. ap=apartmentOf 결과, harbor={today, longest}, ship=myShip 결과 */
export function shareLines({ sym = '', ap = null, harbor = null, ship = null } = {}) {
  const lines = [];
  if (ap && ap.floor !== null) {
    lines.push(`${sym} ${floorName(ap.floor)} 주민회`);
    if (ap.lit) {
      const up = ap.curFloor - ap.floor;
      lines.push(
        up > 0
          ? `불 켜졌습니다. 엘리베이터는 ${up}층 위에 있습니다.`
          : '불 켜졌습니다. 엘리베이터가 우리 층에 있습니다.',
      );
    } else {
      const head = ap.blackoutDays === null ? '정전 시작일은 기록 이전입니다.' : `정전 ${ap.blackoutDays}일째.`;
      lines.push(`${head} 엘리베이터는 ${ap.gapFloors}층 아래에 있습니다.`);
    }
    if (ap.mineAbandoned) lines.push(`최근 ${ap.recordDays}거래일 동안 불이 켜진 적 없는 층입니다.`);
  }
  if (harbor) lines.push(`오늘 ${harbor.today}척 귀항 · 최장 표류 ${harbor.longest}일`);
  if (ship?.status === 'returned') {
    lines.push(`내 배 ${ship.days}거래일 만에 귀항${ship.msg ? ` — "${ship.msg}"` : ''}`);
  } else if (ship?.status === 'sunk') {
    lines.push(`내 배 ${ship.days}거래일 만에 침몰`);
  } else if (ship) {
    lines.push(`내 배 ${ship.days}거래일째 표류 중`);
  }
  return lines;
}
