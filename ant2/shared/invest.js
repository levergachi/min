// Phase 2 확장 훅 — 모의투자 달러 시드 · 투자 버프 · 티커 테마 (Phase 1에서는 모두 비활성)
// 설계 메모: docs/PHASE2_INVEST.md
// 원칙
//  1) 게임 골드(G)와 모의투자 시드(USD 센트)는 지갑·원장·상한이 완전히 분리된다. 서로 환전하지 않는다.
//  2) 시드는 서버가 웨이브 클리어/처치 이벤트로만 발급한다. 클라이언트 계산값은 표시용이다.
//  3) 투자 버프는 수익률·순위 '구간'으로만 결정하고, 특정 종목 매수 버튼과 연결하지 않는다.
export const INVEST_HOOK_VERSION = 0;
export const INVEST_ENABLED = false;            // Phase 2에서 서버 검증과 함께 켠다

/** 투자 지갑 초기값 (계정 스키마에 포함) */
export function newInvestWallet() {
  return {
    v: INVEST_HOOK_VERSION,
    enabled: false,
    seedCents: '0',            // 달러 시드 잔액, 센트 정수 문자열($1 = '100')
    issuedCents: '0',          // 누적 발급
    positions: {},             // {SYMBOL: {qty01, costCents, realizedCents}} — Phase 2
    returnBp: null,            // 기간 수익률(bp). 표시·버프 구간 판정용
    rankBand: null,            // 'top1'|'top10'|'top50'|'rest' — 서버 정산값
    seasonId: null,
  };
}

/**
 * 웨이브 클리어 시 달러 시드 드롭(훅). Phase 1은 항상 0.
 * Phase 2 후보식: 클리어당 $1 × 드롭배율, 일일 상한, 전투력 비례 보정(상한 있음)
 * @param {{wave:number,result:string,power:number,dropBp:number}} ctx
 * @returns {{cents:number, reason:string}}
 */
export function seedDropForWave(ctx) {
  if (!INVEST_ENABLED) return { cents: 0, reason: 'disabled' };
  return { cents: 0, reason: 'server-only' };   // 실제 발급은 서버 원장에서만
}

/**
 * 투자 성과 → 사냥 버프(훅). Phase 1은 중립값.
 * @returns {{atkBp:number, goldBp:number, dropBp:number, source:string}}
 */
export function investBuff(wallet) {
  return { atkBp: 10000, goldBp: 10000, dropBp: 10000, source: INVEST_ENABLED && wallet?.enabled ? 'pending' : 'none' };
}

// 티커 테마 자리: 아이템/장비/전직/도감 항목에 붙는 선택 필드. Phase 1은 null.
// 예시(Phase 2 후보): {ticker:'SOXL', concept:'반도체 3배', label:'SOXL 번개 신발'}
export const THEME_NONE = null;
