// 2D 계정 스키마 v1. 구 3D 세이브(lv_*, lv3d_*)는 읽지도 쓰지도 않는다.
import { newInvestWallet, migrateWallet, THEME_NONE } from './invest.js?v=p2-9';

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
    nick: '',                      // 광장 표시 이름(1~12자)
    cloud: { code: '', rev: 0, at: 0 },   // 복구 코드·저장 순번
    theme: THEME_NONE,
  };
}
function box() { return { free: [0, 0, 0, 0], locked: [0, 0, 0, 0] }; }

// 원자적 생성: 이미 있으면 그대로 반환(덮어쓰지 않음)
export function getOrCreate(storage, key, uid) {
  const raw = storage.getItem(key);
  if (raw) {
    try { const a = JSON.parse(raw); if (a && a.schema === SCHEMA_VERSION) return { acc: upgrade(a), created: false }; } catch { /* 손상 → 새로 */ }
  }
  const acc = newAccount(uid);
  storage.setItem(key, JSON.stringify(acc));
  return { acc, created: true };
}

// Phase 1 → 2 · 1단계(확정 7) 필드 보강(값은 보존). 모두 선택 필드라 schema 는 1 그대로.
export function upgrade(a) {
  a.invest = migrateWallet(a.invest);
  if (typeof a.nick !== 'string') a.nick = '';
  if (!a.cloud) a.cloud = { code: '', rev: 0, at: 0 };
  if (!a.harbor || typeof a.harbor !== 'object') a.harbor = {};   // 본전항: 종목별 내 배 {d, m}
  if (!Array.isArray(a.absence)) a.absence = [];                 // 결근개미: 완료된 인사평가 사례(≤5)
  if (!Array.isArray(a.lost)) a.lost = [];                       // 분실물센터: 분실 신고(≤5)
  if (a.col === undefined) a.col = null;                         // 용병 도감(압축)
  if (!a.lever || typeof a.lever !== 'object') a.lever = { rolls: 0, normal: 0, big: 0, jack: 0, bomb: 0, bust: 0 };  // 확정 4 배수 레버 누적(칭호)
  if (!a.rsv || typeof a.rsv !== 'object') a.rsv = null;         // 2단계 목표 예약 소환 상태
  // 3단계(p2-9): 아침 종가 개봉식 · 주간 같은 차트전 · 배당락 해적단 · 옷장/패스 · 손실 직후 가드(모두 선택 필드)
  if (!a.morningOpen || typeof a.morningOpen !== 'object') a.morningOpen = { last: '', at: 0, count: 0 };
  if (!a.contest || typeof a.contest !== 'object') a.contest = null;
  if (!a.pirate || typeof a.pirate !== 'object') a.pirate = {};
  if (!a.look || typeof a.look !== 'object') a.look = {};        // 3단계: 옷장 무료 시착 상태(모자·테두리·칭호·아파트 스킨)
  if (typeof a.look.hat !== 'string') a.look.hat = 'hat_basic';
  if (typeof a.look.frame !== 'string') a.look.frame = 'frame_basic';
  if (typeof a.look.title !== 'string') a.look.title = 'title_basic';
  if (typeof a.look.skin !== 'string') a.look.skin = 'skin_basic';
  if (!a.pass || typeof a.pass !== 'object') a.pass = {};
  if (a.lossGuard === undefined) a.lossGuard = null;
  if (!a.dayPnl || typeof a.dayPnl !== 'object') a.dayPnl = { day: '', realizedMu: '0' };
  return a;
}
