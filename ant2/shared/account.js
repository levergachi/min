// 2D 계정 스키마 v1. 구 3D 세이브(lv_*, lv3d_*)는 읽지도 쓰지도 않는다.
import { newInvestWallet, THEME_NONE } from './invest.js';

export const SCHEMA_VERSION = 1;
export const RULES_VERSION = 'p1-2026.12.21';

export function newAccount(uid) {
  return {
    schema: SCHEMA_VERSION,
    rules: RULES_VERSION,
    uid,
    createdAt: 0,                  // 서버 시각(로컬 연습은 0)
    practice: true,                // 로컬 연습 원장 표시. 공개 순위·서버 원장과 섞지 않음
    level: 1, xp: 0,
    gold: 0,                       // 게임 골드(G, 정수)
    freeSpin: true,
    miss: 0,                       // 텐배거(프리즘) 연속 미획득
    wave: 1, lossStreak: 0,
    units: { A: null, B: null, coil: null },   // {grade, rank, job, theme?} / coil {grade, lv, theme?}
    dups: { A: box(), B: box(), C: box() },
    pts: { A: 0, B: 0, C: 0 },
    ledger: { issued: 0, burned: 0, byReason: {} },
    day: { key: '', xp: 0, issued: 0 },
    stats: { rounds: 0, wins: 0, perfect: 0, spins: 0, jackpots: 0 },
    codex: {},                     // 도감: {itemKey: {first, count, theme}} — Phase 2에 티커 테마 이름 연결
    invest: newInvestWallet(),     // 모의투자 달러 시드 지갑(골드와 분리) — Phase 2
    theme: THEME_NONE,
  };
}
function box() { return { free: [0, 0, 0, 0], locked: [0, 0, 0, 0] }; }

// 원자적 생성: 이미 있으면 그대로 반환(덮어쓰지 않음)
export function getOrCreate(storage, key, uid) {
  const raw = storage.getItem(key);
  if (raw) {
    try { const a = JSON.parse(raw); if (a && a.schema === SCHEMA_VERSION) return { acc: a, created: false }; } catch { /* 손상 → 새로 */ }
  }
  const acc = newAccount(uid);
  storage.setItem(key, JSON.stringify(acc));
  return { acc, created: true };
}
