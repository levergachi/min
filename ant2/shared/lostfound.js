// shared/lostfound.js — 국제 주가 분실물센터 (순수 계산, 보상·자금 이동 0)
// 매칭에는 ×3 정산 전 실제 종목 일별 등락률만 쓴다.
import { isKR, splitFactor } from '../shared/settle3x.js?v=p2-7';
export const FOUND_SIGN = 1; // 1=상승 종목에서 발견, -1=하락 종목에서 발견
export const LONG_DAYS = 20; // 이 거래일 수를 넘기면 장기 미발견 보관함
export const LOST_MAX = 5; // 동시에 보관할 신고 수
export const MIN_HUNDREDTH = 10; // 0.10% 미만은 접수하지 않음
export const DEFAULT_NOTE = '아침까지만 해도 멀쩡했음';
export const DISCLAIMER = '같은 숫자를 찾는 놀이입니다. 돈이 옮겨 가거나 손실이 회복된 것이 아닙니다.';
export const STAFF_LINES = Object.freeze([
  '주인은 찾았는데 돈은 못 찾았습니다.',
  '포장 상태는 양호합니다. 내용물은 남의 것입니다.',
  '본인 확인은 됐지만 반환은 안 됩니다.',
  '이 숫자는 새 주인과 잘 지내고 있습니다.',
  '세관 통과할 때 웃고 있었다고 합니다.',
]);
export const REPLIES = Object.freeze([
  '잘 키워 주세요.',
  '그거 제 거 맞는데요.',
  '다음엔 제가 줍겠습니다.',
  '숫자라도 무사해서 다행입니다.',
]);
/** 둘째 자리 정수: 2.37% → 237 */
export const hundredth = (pct) => Math.round(Math.abs(pct) * 100 + 1e-9);
/** 첫째 자리 정수. 화면에 보이는 둘째 자리 값에서 반올림한다: 237 → 24 */
export const tenth = (h) => Math.round(h / 10);
const pctText = (h) => `${(h / 100).toFixed(2)}%`;
const country = (sym) => (isKR(sym) ? '대한민국' : '미국');
const place = (sym, names) => `${country(sym)} ${names?.[sym] ?? sym}`;
// 같은 신고는 언제 계산해도 같은 결과가 나오도록 하는 해시(FNV-1a)
function hash(text) {
  let h = 0x811c9dc5;
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}
/**
 * 전 종목 일별 등락률. 휴장일은 차트에 날짜가 없어 저절로 건너뛴다. 분할 의심일은 뺀다.
 * → {bySym:{sym:[{d,pct}]}, byDay:{d:[{sym,pct,h}]}, days:[…]}
 */
export function buildChanges(chartsItems) {
  const bySym = {};
  const byDay = {};
  for (const [sym, it] of Object.entries(chartsItems ?? {})) {
    const list = [];
    let prev = 0;
    for (let i = 0; i < (it?.d?.length ?? 0); i++) {
      const p = it.p[i];
      if (!(p > 0)) continue;
      if (prev > 0 && !splitFactor(p / prev, sym)) {
        const d = it.d[i];
        const pct = (p / prev - 1) * 100;
        list.push({ d, pct });
        (byDay[d] ??= []).push({ sym, pct, h: hundredth(pct) });
      }
      prev = p;
    }
    bySym[sym] = list;
  }
  return { bySym, byDay, days: Object.keys(byDay).sort() };
}
/** 분실 신고. 하락한 날만 접수하며, 접수 대상이 아니면 null */
export function fileReport({ sym, dateKey, pct, nick = '', note = '', id }) {
  if (!Number.isFinite(pct) || pct >= 0) return null;
  const h = hundredth(pct);
  if (h < MIN_HUNDREDTH) return null;
  const r = {
    id: id ?? `${dateKey}-${sym}`,
    s: sym,
    d: dateKey,
    h,
    n: [...String(nick).trim()].slice(0, 12).join('') || '익명 개미',
  };
  const t = [...String(note).trim()].slice(0, 30).join('');
  if (t && t !== DEFAULT_NOTE) r.t = t;
  return r;
}
/** 신고 추가(같은 신고 중복 금지, 미발견 신고가 가득 차면 거절) → {ok, list, reason?} */
export function addReport(list, r) {
  if (!r) return { ok: false, reason: 'not-lost', list };
  if (list.some((x) => x.id === r.id)) return { ok: false, reason: 'dup', list };
  if (list.length < LOST_MAX) return { ok: true, list: [...list, r] };
  const old = list.findIndex((x) => x.f); // 이미 발견된 것부터 비운다
  if (old < 0) return { ok: false, reason: 'full', list };
  return { ok: true, list: [...list.filter((_, i) => i !== old), r] };
}
/**
 * 신고일 다음 날짜부터 찾는다. 가장 이른 날 → 둘째 자리 일치 → 다른 나라 → 해시 순.
 * gapDays=발견된 종목의 거래일 기준 경과일.
 */
export function findMatch(report, changes) {
  const want = tenth(report.h);
  for (const day of changes.days) {
    if (day <= report.d) continue;
    let best = null;
    for (const e of changes.byDay[day]) {
      if (e.sym === report.s || Math.sign(e.pct) !== FOUND_SIGN || tenth(e.h) !== want) continue;
      const rank = [e.h === report.h ? 0 : 1, isKR(e.sym) !== isKR(report.s) ? 0 : 1, hash(`${report.id}|${e.sym}`)];
      const diff = best ? rank[0] - best.rank[0] || rank[1] - best.rank[1] || rank[2] - best.rank[2] : -1;
      if (diff < 0) best = { e, rank };
    }
    if (best) {
      const { sym, pct, h } = best.e;
      const gapDays = changes.bySym[sym].filter((x) => x.d > report.d && x.d <= day).length;
      return { sym, dateKey: day, pct, exact2: h === report.h, gapDays };
    }
  }
  return null;
}
/** 신고 상태 → {status:'found'|'waiting'|'longterm', waited, match} */
export function statusOf(report, changes) {
  const match = report.f ? matchOf(report) : findMatch(report, changes);
  const waited = (changes.bySym[report.s] ?? []).filter((x) => x.d > report.d).length;
  if (match) return { status: 'found', waited, match };
  return { status: waited >= LONG_DAYS ? 'longterm' : 'waiting', waited, match: null };
}
/** 발견 결과를 신고에 새긴다(차트 창이 밀려도 유지) */
export const markFound = (r, m) => ({
  ...r,
  f: [m.sym, m.dateKey, hundredth(m.pct), m.exact2 ? 1 : 0, m.gapDays],
});
/** 새겨 둔 발견 결과를 되돌린다 */
export function matchOf(r) {
  if (!r.f) return null;
  const [sym, dateKey, h, exact, gapDays] = r.f;
  return { sym, dateKey, pct: (FOUND_SIGN * h) / 100, exact2: exact === 1, gapDays };
}
/** 새 종가가 들어왔을 때 한 번에 확인 → {list, found:[{report, match}]} */
export function refreshReports(list, changes) {
  const found = [];
  const next = list.map((r) => {
    if (r.f) return r;
    const m = findMatch(r, changes);
    if (!m) return r;
    const done = markFound(r, m);
    found.push({ report: done, match: m });
    return done;
  });
  return { list: next, found };
}
/** 접수증 문구. names={sym:회사명} */
export function receiptLines(r, names = {}) {
  return [
    `분실물 ${pctText(r.h)}`,
    `분실 장소 ${place(r.s, names)}`,
    `분실자 ${r.n}`,
    `특징 ${r.t ?? DEFAULT_NOTE}`,
    DISCLAIMER,
  ];
}
/** 발견 우편 문구 */
export function foundLines(r, m, names = {}) {
  const staff = STAFF_LINES[hash(`${r.id}|${m.dateKey}`) % STAFF_LINES.length];
  return [
    m.exact2 ? '분실물 발견! 소수점 둘째 자리까지 일치합니다.' : '분실물 발견!',
    `${m.gapDays}거래일 전 ${place(r.s, names)}에서 잃어버린 ${pctText(r.h)}`,
    `${place(m.sym, names)}에서 발견 (${m.pct > 0 ? '+' : '−'}${pctText(hundredth(m.pct))})`,
    `담당 직원의 한마디 "${staff}"`,
    DISCLAIMER,
  ];
}
/** 단골 미발견 보관함 기본 항목(첫 주 전시용, 매칭 대상 아님). 배포 전 수치 확인 */
export function archiveDefaults() {
  return [
    {
      id: 'def-1',
      fixed: true,
      h: 3512,
      place: '미국 넷플릭스',
      when: '2022-04-20',
      note: '구독만 해지했는데 같이 사라짐',
    },
    { id: 'def-2', fixed: true, h: 2639, place: '미국 메타', when: '2022-02-03', note: '메타버스에서 마지막으로 목격' },
    {
      id: 'def-3',
      fixed: true,
      h: 2261,
      place: '미국 다우지수',
      when: '1987-10-19',
      note: '월요일에 출근했다가 연락 두절',
    },
    { id: 'def-4', fixed: true, h: 1697, place: '미국 엔비디아', when: '2025-01-27', note: '주말까지만 해도 멀쩡했음' },
    {
      id: 'def-5',
      fixed: true,
      h: 1198,
      place: '미국 S&P 500',
      when: '2020-03-16',
      note: '마스크를 쓰고 있어 식별 곤란',
    },
  ].map((x) => ({ ...x, label: `${pctText(x.h)} · ${x.place} · ${x.when}` }));
}
