// shared/wardrobe.js — 외형 옷장 · 도시 수집 패스 UI (확정 6 ③ · 결제 보류 원칙 · 3단계 ④, 순수)
// 모바일 웹 단계에서는 실제 유료 결제를 붙이지 않는다. 옷장·외형·패스 UI 구조와 무료 시착/미리보기만 연다.
// 손실 직후(손실 매도·−100% 청산·당일 큰 손실)에는 상점/옷장 추천 배너를 띄우지 않고 가드를 건다(직접 열면 안내와 함께 무료 시착은 가능).
export const PAY_NOTE = '웹 시범판 · 결제 미연결 (표시 가격은 예정가 · 앱 출시 때 연동)';
export const NO_PAY_TEXT = '결제하기 없음 · 실제 결제 기능은 연결되어 있지 않아요';
export const PASS_STEP_MS = 48 * 3600 * 1000;     // 48시간마다 1칸 자동 개방
export const PASS_SLOTS = 8;                      // 8칸 중 무료 4종 + 유료 외형 4종
export const PASS_FREE = 4;
export const PASS_WEEKS = 4;                      // 4주 테마 · 16일 완성
export const BIG_DAY_LOSS_MU = 50_000_000n;       // 당일 실현손실 −$50 이하 → 당일 큰 손실 가드

/** 확정 6 ③ 상품 3종 (예정가 · 결제 미연결) */
export const PRODUCTS = Object.freeze([
  { id: 'yeouido', name: '여의도 퇴근길', priceKr: 2900, kind: '1회', items: ['야경 1장', '신문 테두리 1종', '도장 1종'], when: '첫 신문 저장 후 꾸미기를 열 때' },
  { id: 'suit', name: '대표 용병 출근복', priceKr: 4900, kind: '1회', items: ['복장 1종', '등장 모션'], when: '대표 용병을 정한 뒤 옷장에서 시착할 때' },
  { id: 'pass', name: '도시 수집 패스', priceKr: 5900, kind: '4주 테마', items: ['8칸 중 무료 4종', '유료 외형 4종', '48시간마다 1칸 자동 개방(16일 완성)'], when: '3칸을 채운 뒤 보상판을 스스로 열 때' },
]);
export const KINDS = Object.freeze([
  { key: 'hat', name: '모자' }, { key: 'frame', name: '테두리' }, { key: 'title', name: '칭호' }, { key: 'skin', name: '아파트 스킨' },
]);
export const ITEMS = Object.freeze([
  // 모자
  { id: 'hat_basic', kind: 'hat', name: '기본 안테나', product: 'free', priceKr: 0, note: '언제나 무료' },
  { id: 'hat_yeouido', kind: 'hat', name: '여의도 야경 캡', product: 'yeouido', priceKr: 2900, note: '여의도 퇴근길 구성' },
  { id: 'hat_cleanroom', kind: 'hat', name: '클린룸 캡', product: 'suit', priceKr: 4900, note: '대표 용병 출근복 구성' },
  { id: 'hat_bull', kind: 'hat', name: '황소 뿔 헬멧', product: 'pass', priceKr: 5900, note: '도시 수집 패스 유료 칸' },
  { id: 'hat_cowboy', kind: 'hat', name: '종가 카우보이 모자', product: 'pass', priceKr: 5900, note: '도시 수집 패스 유료 칸' },
  // 테두리
  { id: 'frame_basic', kind: 'frame', name: '기본 테두리', product: 'free', priceKr: 0, note: '언제나 무료' },
  { id: 'frame_news', kind: 'frame', name: '여의도 퇴근길 신문 테두리', product: 'yeouido', priceKr: 2900, note: '여의도 퇴근길 구성' },
  { id: 'frame_rank', kind: 'frame', name: '같은 차트전 입상 테두리', product: 'earned', priceKr: 0, note: '비매품 · 주간 입상(공동 1위·상위 10%) 업적' },
  { id: 'frame_emperor', kind: 'frame', name: '100단계 황제 표식', product: 'earned', priceKr: 0, note: '비매품 · 100단계 황제 업적' },
  // 칭호
  { id: 'title_basic', kind: 'title', name: '동전주 개미', product: 'free', priceKr: 0, note: '언제나 무료' },
  { id: 'title_yeouido', kind: 'title', name: '여의도 퇴근반장', product: 'yeouido', priceKr: 2900, note: '여의도 퇴근길 구성' },
  { id: 'title_suit', kind: 'title', name: '출근복 담당관', product: 'suit', priceKr: 4900, note: '대표 용병 출근복 구성' },
  { id: 'title_pass', kind: 'title', name: '도시 수집가', product: 'pass', priceKr: 5900, note: '도시 수집 패스 유료 칸' },
  // 아파트 스킨
  { id: 'skin_basic', kind: 'skin', name: '기본 개미굴', product: 'free', priceKr: 0, note: '언제나 무료' },
  { id: 'skin_yeouido', kind: 'skin', name: '여의도 야경 스킨', product: 'yeouido', priceKr: 2900, note: '여의도 퇴근길 야경 1장' },
  { id: 'skin_suit', kind: 'skin', name: '출근복 로비 스킨', product: 'suit', priceKr: 4900, note: '대표 용병 출근복 구성' },
  { id: 'skin_pass', kind: 'skin', name: '새벽 반도체 스킨', product: 'pass', priceKr: 5900, note: '도시 수집 패스 유료 칸' },
]);
export const DEFAULT_LOOK = Object.freeze({ hat: 'hat_basic', frame: 'frame_basic', title: 'title_basic', skin: 'skin_basic' });
export const itemById = id => ITEMS.find(x => x.id === id) || null;
export function itemsOfKind(kind) { return ITEMS.filter(x => x.kind === kind); }
/** 현재 시착(미리보기) 상태 — 저장된 값이 없거나 알 수 없으면 기본값 */
export function lookOf(acc) {
  const l = (acc && acc.look) || {};
  const out = {};
  for (const k of KINDS) { const it = itemById(l[k.key]); out[k.key] = it && it.kind === k.key ? it.id : DEFAULT_LOOK[k.key]; }
  return out;
}
/** 무료 시착: 결제 없이 미리보기만 바꾼다 */
export function tryOn(acc, itemId) {
  const it = itemById(itemId);
  if (!it) return null;
  if (!acc.look || typeof acc.look !== 'object') acc.look = { ...DEFAULT_LOOK };
  acc.look[it.kind] = it.id;
  return lookOf(acc);
}
/** 요금 표기: '무료' / '예정가 2,900원 · 시착 가능' / '비매품 · 업적' */
export function priceLabel(it) {
  if (!it) return '';
  if (it.product === 'free') return '무료';
  if (it.product === 'earned') return '비매품 · 업적';
  return '예정가 ' + Number(it.priceKr).toLocaleString('ko-KR') + '원 · 무료 시착';
}

// ── 도시 수집 패스 미리보기: 테마 선택 후 48시간마다 1칸 자동 개방(16일 완성) ──
export function passOf(acc) {
  const p = (acc && acc.pass) || {};
  return { theme: p.theme || '', startedAt: p.startedAt || 0, preview: Object.keys(p).length > 0 };
}
export function startPassPreview(acc, theme = '여의도 야경', now = Date.now()) {
  if (!acc.pass || typeof acc.pass !== 'object') acc.pass = {};
  acc.pass = { theme, startedAt: now, preview: true };
  return acc.pass;
}
/** 경과 시간으로 열린 칸 수(0~8) · 48시간마다 1칸 · 16일 완성 */
export function passUnlocked(startedAt, now = Date.now()) {
  if (!(startedAt > 0)) return 0;
  return Math.max(0, Math.min(PASS_SLOTS, Math.floor((now - startedAt) / PASS_STEP_MS)));
}
export function passBoard(acc, now = Date.now()) {
  const p = passOf(acc);
  const unlocked = passUnlocked(p.startedAt, now);
  const slots = Array.from({ length: PASS_SLOTS }, (_, i) => {
    const free = i < PASS_FREE;
    const open = unlocked > i;
    const eta = !open && p.startedAt > 0 ? Math.max(0, p.startedAt + (i + 1) * PASS_STEP_MS - now) : (!p.startedAt && free ? 0 : null);
    return { i, free, open, eta };
  });
  const completeAt = p.startedAt > 0 ? p.startedAt + PASS_SLOTS * PASS_STEP_MS : null;
  return { ...p, unlocked, slots, completeAt, freeCount: PASS_FREE, paidCount: PASS_SLOTS - PASS_FREE };
}

// ── 손실 직후 상점 금지 가드 ──
export const GUARD_TEXT = '손실 직후 · 전멸 직후 · 무료분 소진 직후에는 상점·옷장 추천을 띄우지 않아요. 직접 여신 거예요 — 무료 시착은 그대로 가능해요.';
export const GUARD_KR = Object.freeze({ 'loss-sell': '방금 손실 매도', liquidation: '−100% 청산 직후', 'big-day': '당일 큰 손실' });
export function guardActive(acc, day) {
  const g = acc && acc.lossGuard;
  return !!(g && (!day || g.day === day));
}
export function guardOf(acc, day) {
  if (!guardActive(acc, day)) return null;
  const g = acc.lossGuard;
  return { ...g, label: GUARD_KR[g.kind] || g.kind || '손실 직후' };
}
export function clearGuard(acc) { if (acc) acc.lossGuard = null; }
/** 매도 체결 결과(실현손익 µ$)를 받아 가드를 건다. 손실 매도·당일 누적 큰 손실이면 잠근다 */
export function noteFill(acc, side, realizedMu, day, at = Date.now()) {
  if (String(side).toUpperCase() !== 'SELL') return null;
  const r = BigInt(realizedMu ?? 0);
  const dp = acc.dayPnl && acc.dayPnl.day === day ? acc.dayPnl : { day, realizedMu: '0' };
  dp.realizedMu = String(BigInt(dp.realizedMu || 0) + r);
  acc.dayPnl = dp;
  if (r < 0n) {
    const big = BigInt(dp.realizedMu) <= -BIG_DAY_LOSS_MU;
    acc.lossGuard = { day, at, kind: big ? 'big-day' : 'loss-sell', realizedMu: String(r) };
  }
  return acc.lossGuard || null;
}
export function liquidated(acc, day, at = Date.now(), sym = '') {
  acc.lossGuard = { day, at, kind: 'liquidation', sym };
  return acc.lossGuard;
}
