// =====================================================================
// 개미시티 2.0 · 《0원역 막차》 — balance.js
// 기획서 v1.0 수치 엔진: 12부위 × 16등급, 강화(부위 귀속), 세트,
// DPS·EHP·전투력, 스마트 장비 추천(+3 강화 시나리오), 회사 데이터.
// =====================================================================

export const STAT_KEYS = ['atk', 'hp', 'def', 'spd', 'dodge', 'crit', 'luck', 'amp', 'regen', 'res'];
export const STAT_NAMES = {
  atk: '공격', hp: '체력', def: '방어', spd: '공속', dodge: '회피',
  crit: '치명', luck: '행운', amp: '증폭', regen: '재생', res: '저항',
};

// ── 12부위 ────────────────────────────────────────────────────────────
export const SLOTS = [
  { id: 'weapon',   name: '무기',   icon: '⚔️' },
  { id: 'offhand',  name: '보조',   icon: '🛡️' },
  { id: 'head',     name: '머리',   icon: '⛑️' },
  { id: 'chest',    name: '상의',   icon: '🦺' },
  { id: 'legs',     name: '하의',   icon: '👖' },
  { id: 'gloves',   name: '장갑',   icon: '🧤' },
  { id: 'boots',    name: '신발',   icon: '🥾' },
  { id: 'cloak',    name: '망토',   icon: '🧣' },
  { id: 'necklace', name: '목걸이', icon: '📿' },
  { id: 'ring',     name: '반지',   icon: '💍' },
  { id: 'earring',  name: '귀걸이', icon: '✨' },
  { id: 'badge',    name: '배지',   icon: '🎖️' },
];
export const SLOT_BY_ID = Object.fromEntries(SLOTS.map(s => [s.id, s]));

// ── 16등급 (기획서 13쪽 표) ───────────────────────────────────────────
export const TIERS = [
  { t: 1,  name: 'T1',  where: '찜질방 · 던전' },
  { t: 2,  name: 'T2',  where: '스튜디오' },
  { t: 3,  name: 'T3',  where: '어비스' },
  { t: 4,  name: 'T4',  where: '판타지' },
  { t: 5,  name: 'T5',  where: '카오스' },
  { t: 6,  name: 'T6',  where: '별' },
  { t: 7,  name: 'T7',  where: '금고' },
  { t: 8,  name: 'T8',  where: '1차 각성' },
  { t: 9,  name: 'T9',  where: '2차 각성' },
  { t: 10, name: 'T10', where: '3차 각성' },
  { t: 11, name: 'T11', where: '4차 각성' },
  { t: 12, name: 'T12', where: '5차 각성' },
  { t: 13, name: 'T13', where: '6차 각성' },
  { t: 14, name: 'T14', where: '7차 각성' },
  { t: 15, name: 'T15', where: '8차 각성' },
  { t: 16, name: 'T16', where: '9차 각성' },
];

// d = 등급 T − 1 → 한 부위 +0 점수 q = 10 × (1 + 0.09d + 0.002d²)
export function tierBaseScore(t) {
  const d = t - 1;
  return 10 * (1 + 0.09 * d + 0.002 * d * d);
}
export function tierMult(t) { return tierBaseScore(t) / 10; }
// u = max(0, h − 1,000) → H(h) = 1 + 0.05√min(h,1,000) + 0.25u/(u+1,000)
export function enhanceFactor(h) {
  const m = Math.min(h, 1000);
  const u = Math.max(0, h - 1000);
  return 1 + 0.05 * Math.sqrt(m) + 0.25 * u / (u + 1000);
}
export function pieceScore(t, h) { return tierBaseScore(t) * enhanceFactor(h); }
// h → h+1 비용 = ceil(10 + 0.10h + 0.00036h²) G  (실패·파괴 없음)
export function enhanceCost(h) { return Math.ceil(10 + 0.10 * h + 0.00036 * h * h); }
export function enhanceTotalCost(fromH, toH) {
  let c = 0;
  for (let h = fromH; h < toH; h++) c += enhanceCost(h);
  return c;
}

// ── 세트 ──────────────────────────────────────────────────────────────
export const SETS = {
  stationmaster: {
    id: 'stationmaster', name: '역무원', color: '#FFD18B',
    bonuses: [
      { count: 4,  key: 's4', label: 'HP +5%', text: '4세트 · HP +5%' },
      { count: 8,  key: 's8', label: 'DPS +5%', text: '8세트 · DPS +5%' },
      { count: 12, key: 's12', label: '전용 행동', text: '12세트 · 안전판 이동' },
    ],
  },
  attacker: {
    id: 'attacker', name: '공격', color: '#ff8f6b',
    bonuses: [{ count: 4, key: 's4', label: 'DPS +5%', text: '4세트 · DPS +5%' }],
  },
};

// ── 12부위 T1 +0 기준 스탯 (합계 26·20·12·12·8·10·6·10·8·8 = 120점) ──
// 상의(역무원)는 기획서 시나리오 그대로 체력·방어·저항 6·2·2.
const BASE_T1 = {
  weapon:   { atk: 8, hp: 2 },                 // 주 공6 · 부 공2 · 부 체2
  offhand:  { atk: 6, hp: 2, spd: 2 },
  head:     { def: 6, hp: 2, spd: 2 },
  chest:    { hp: 6, def: 2, res: 2 },          // 역무원 4세트
  legs:     { hp: 6, def: 2, regen: 2 },        // 역무원 4세트
  gloves:   { spd: 6, atk: 2, crit: 2 },        // 역무원 4세트
  boots:    { dodge: 6, atk: 2, hp: 2 },        // 역무원 4세트
  cloak:    { crit: 6, amp: 2, atk: 2 },
  necklace: { amp: 6, atk: 2, crit: 2 },
  ring:     { regen: 6, atk: 2, spd: 2 },
  earring:  { res: 6, amp: 2, atk: 2 },
  badge:    { luck: 6, def: 2, dodge: 2 },
};
const DEFAULT_SET = { chest: 'stationmaster', legs: 'stationmaster', gloves: 'stationmaster', boots: 'stationmaster' };
const DEFAULT_ITEM_NAME = {
  weapon: '정비사 렌치', offhand: '공구함', head: '야간 투구', chest: '역무원 조끼',
  legs: '역무원 바지', gloves: '역무원 장갑', boots: '역무원 부츠', cloak: '야간 망토',
  necklace: '역무원 배지 목걸이', ring: '놋쇠 반지', earring: '등불 귀걸이', badge: '0원역 배지',
};

export function makeT1Item(slot) {
  return {
    slot, tier: 1, h: 0, set: DEFAULT_SET[slot] || null,
    name: DEFAULT_ITEM_NAME[slot], base: { ...BASE_T1[slot] },
  };
}
export function buildDefaultLoadout() {
  const eq = {};
  for (const s of SLOTS) eq[s.id] = makeT1Item(s.id);
  return eq;
}
// 던전/보급 상자에서 나오는 T2 공격 조끼 (기획서: 공격·방어·저항 6.552·2.184·2.184)
export function makeChestT2() {
  return { slot: 'chest', tier: 2, h: 0, set: 'attacker', name: '공격 조끼', base: { atk: 6, def: 2, res: 2 } };
}

export function itemStats(item) {
  const m = tierMult(item.tier) * enhanceFactor(item.h);
  const out = {};
  for (const k of STAT_KEYS) out[k] = (item.base[k] || 0) * m;
  return out;
}
export function itemScore(item) { return pieceScore(item.tier, item.h); }
export function itemMainStatText(item) {
  return STAT_KEYS.filter(k => item.base[k]).map(k => `${STAT_NAMES[k]} ${round(item.base[k] * tierMult(item.tier) * enhanceFactor(item.h), 2)}`).join(' · ');
}

export function totalStats(equipped) {
  const tot = Object.fromEntries(STAT_KEYS.map(k => [k, 0]));
  for (const s of SLOTS) {
    const it = equipped[s.id];
    if (!it) continue;
    const st = itemStats(it);
    for (const k of STAT_KEYS) tot[k] += st[k];
  }
  return tot;
}
export function setCounts(equipped) {
  const c = {};
  for (const s of SLOTS) {
    const it = equipped[s.id];
    if (it && it.set) c[it.set] = (c[it.set] || 0) + 1;
  }
  return c;
}
export function activeBonuses(equipped) {
  const counts = setCounts(equipped);
  const station = counts.stationmaster || 0;
  return {
    counts,
    station,
    s4: station >= 4,   // HP +5%
    s8: station >= 8,   // DPS +5%
    s12: station >= 12,
    attack4: (counts.attacker || 0) >= 4,
  };
}

// ── 전투력 (기획서 14쪽) ──────────────────────────────────────────────
export function combatRating(stats, level, evo, s4 = true, s8 = false) {
  const B = 1 + 0.018 * (Math.min(level, 1000) - 1) + 0.012 * (evo - 1);
  const F = (x, k) => x / (x + k);
  const A = B * (40 + 0.6 * stats.atk);
  const HP = B * (420 + 6 * stats.hp) * (s4 ? 1.05 : 1);
  const D = 0.65 * F(stats.def, 75);
  const S = 1 + 0.7 * F(stats.spd, 80);
  const V = 0.30 * F(stats.dodge, 95);
  const C = 0.65 * F(stats.crit, 100);
  const R = 0.01 * F(stats.regen, 100);
  const Z = 0.55 * F(stats.res, 100);
  const M = 0.50 * F(stats.amp, 110);
  const dps = A * S * (1 + 0.6 * C) * (1 + M) * (s8 ? 1.05 : 1);
  const ehp = HP * (1 + 10 * R) / [0.7 * (1 - D) * (1 - V) + 0.3 * (1 - Z)];
  const cp = Math.round(100 * Math.sqrt((dps / 40) * (ehp / 420)));
  return { B, A, HP, D, S, V, C, R, Z, M, dps, ehp, cp };
}

export function round(n, d = 0) {
  const p = Math.pow(10, d);
  return Math.round(n * p) / p;
}

// ── 스마트 장비 추천 시나리오 (기획서 18~19쪽) ────────────────────────
// 추천 검증 장면: Lv.10 · E10, 선택 도전의 내구도 목표 800, 보스 HP 2,690
export const SCENARIO = {
  level: 10, evo: 10,
  targetEhp: 800,
  bossHp: 2690,
  enhanceTo: 3,
  title: '이 조끼를 계속 입으세요',
  sub: '새 조끼를 입으면 공격이 빨라지지만 역무원 4세트가 풀려요. 지금 조끼의 체력을 더 올릴 수 있어요.',
  guide: '지금 조끼를 계속 입으세요. 새 조끼를 입으면 4세트 효과가 사라져요. 현재 조끼를 +3까지 강화하면 생존 기준(800)을 넘습니다.',
};

// 장비 상태(equipped)와 강화 비용으로 3개 후보를 계산한다.
export function evaluateSmartGuide(equipped, gold = 148) {
  const { level, evo, targetEhp, bossHp, enhanceTo } = SCENARIO;
  const chest = equipped.chest;
  const fromH = chest.h;
  const cost = enhanceTotalCost(fromH, enhanceTo);
  const seconds = dps => round(bossHp / dps, 2);
  const mk = (label, eq, tag, verdict) => {
    const b = activeBonuses(eq);
    const stats = totalStats(eq);
    const c = combatRating(stats, level, evo, b.s4, b.s8);
    return {
      label, tag, verdict,
      dps: round(c.dps, 2), ehp: Math.round(c.ehp), sec: seconds(c.dps),
      setCount: b.station, setText: `${b.station}세트`,
      s4: b.s4, s8: b.s8, stats,
    };
  };
  const currentEq = cloneEquipped(equipped);
  const swapEq = cloneEquipped(equipped);
  swapEq.chest = makeChestT2();
  const upEq = cloneEquipped(equipped);
  upEq.chest = { ...upEq.chest, h: enhanceTo };

  const current = mk('역무원 T1 +0 · 4세트', currentEq, '현재', '현재 · 소폭 부족');
  const swap = mk('공격 T2 +0 · 3세트', swapEq, '교체안', '속도 상승, 생존 하락');
  const up = mk(`역무원 T1 +${enhanceTo} · 4세트`, upEq, '추천', `추천 · ${cost}G로 통과`);

  const safe = [current, swap, up].filter(o => o.ehp >= targetEhp);
  // 안전 통과 후보 중 먼저 무료, 다음은 저비용, 같은 비용은 예상 시간이 짧은 순
  safe.sort((a, b) => (a.tag === '추천' ? 0 : 1) - (b.tag === '추천' ? 0 : 1) || b.dps - a.dps);
  return {
    current, swap, up,
    recommended: up,
    meets: current.ehp >= targetEhp,
    cost,
    goldBefore: gold,
    goldAfter: gold - cost,
    ehpBefore: current.ehp,
    ehpAfter: up.ehp,
    targetEhp,
    canAfford: gold >= cost,
    preview: {
      fromH, toH: enhanceTo, cost,
      hFactorBefore: round(enhanceFactor(fromH), 4),
      hFactorAfter: round(enhanceFactor(enhanceTo), 4),
      setKept: up.s4,
      breakText: '분해할 물건 없음 · 4세트 유지',
    },
  };
}
function cloneEquipped(eq) {
  const out = {};
  for (const k of Object.keys(eq)) out[k] = eq[k] ? { ...eq[k], base: { ...eq[k].base } } : null;
  return out;
}

// ── 회사 / 조직 (기획서 7~9쪽) ────────────────────────────────────────
export const ROLE_INFO = [
  { id: 'analyst',   name: '분석가', icon: '🔎', solo: '운송장과 시각 대조',   party: '가짜 약점을 지워 준다',       help: '약점 핀 1개' },
  { id: 'driver',    name: '기관사', icon: '🚂', solo: '수레를 빈 칸으로 이동', party: '열차 방향을 돌린다',           help: '우회 경로 1개' },
  { id: 'mechanic',  name: '정비사', icon: '🔧', solo: '낚싯줄로 부품 조립',    party: '보호판을 수리한다',           help: '발판 1개' },
  { id: 'archivist', name: '기록원', icon: '📖', solo: '사라진 승객 찾기',      party: '실패한 신호를 다시 띄운다',   help: '경고 예고 1회' },
];
export const ROLE_BY_ID = Object.fromEntries(ROLE_INFO.map(r => [r.id, r]));

export const RANKS = [
  { id: 'ceo',    name: '대표', count: 1,  color: '#FFD18B', note: '사명·문장 제안, 확정 안건 집행' },
  { id: 'director', name: '이사', count: 2, color: '#c9a8ff', note: '사원 투표 · 안건 2개 상정' },
  { id: 'lead',   name: '팀장', count: 4,  color: '#7dfcff', note: '작전 핀 1개 · 일정 2개 게시' },
  { id: 'member', name: '사원', count: 11, color: '#75DDBA', note: '건설 투표 · 수주 · 제작 요청' },
  { id: 'trainee', name: '견습', count: 6,  color: '#a8b6d4', note: 'Lv.5 · 공공 조합 공동 의뢰 체험' },
];

export const COMPANY = {
  name: '제0호선 야간정비소',
  emblem: '🚂',
  motto: '내가 고친 선로로 내일 누군가 집에 돌아온다',
  founded: '첫 회사 · 24인 정원',
  weeklyBuild: 66.7,
  weeklyBuildFormula: '주간 공사치 = min(120, 100 × Σ min(개인 완료 작업, 4) / (3 × N))',
  weeklyBuildCase: '활동 6명 중 4명만 각 3건 완료 → 12 / (3 × 6) × 100 = 66.7점',
  activeMembers: 6,
  clients: [
    { id: 'lighthouse', name: '등대', icon: '🗼', order: '운송장 위조 3건 찾아내기', exhibit: '정정 게시판', who: '기자 · 분석가', status: '대기' },
    { id: 'anchor',     name: '닻',   icon: '⚓', order: '어비스에서 승객 5명 구조하기', exhibit: '구명망', who: '낚시 · 전투', status: '대기' },
    { id: 'sprout',     name: '발아', icon: '🌱', order: '세 렐름에 씨앗 운반하기', exhibit: '분재', who: '복구한 역', status: '대기' },
    { id: 'beat',       name: '박자', icon: '🥁', order: '북과 제동기 경고를 4번 맞추기', exhibit: '출근 종', who: '동료의 박자', status: '대기' },
    { id: 'orbit',      name: '궤도', icon: '🛤️', order: '끊긴 길을 다른 이용자가 2회 쓰기', exhibit: '야간 노선도', who: '두 사람의 궤적', status: '이번 주 선택', progress: 1, goal: 2 },
  ],
  hqStages: [
    { at: 0,   name: '매표소',     icon: '🎫', scene: '사원 직무에 따라 등 색이 바뀐다', unlock: '공유 의뢰판 · 파티' },
    { at: 50,  name: '공방',       icon: '🔨', scene: '제작자의 서명이 물건에 찍힌다', unlock: '회사 주문 묶어 보기' },
    { at: 100, name: '휴게실',     icon: '🛋️', scene: '구조한 반딧불이가 산다', unlock: '공동 사진 · 방명록' },
    { at: 200, name: '방송실',     icon: '📻', scene: '사원이 고른 주간 제보가 흘러나온다', unlock: '사내 신문 한 면' },
    { at: 350, name: '관제탑',     icon: '🗼', scene: '기여한 역의 불빛을 옥상에서 본다', unlock: '노선 투표 · 예약' },
    { at: 500, name: '야간 정거장', icon: '🚉', scene: '외부 손님이 회사의 막차를 탄다', unlock: '사옥 공개 · 축제' },
  ],
  seasonFormula: '주간 점수 = 500 × 복구율 + 300 × 구조율 + 200 × 참여율',
  seasonRule: '6주 시즌 · 상위 4주 합계 / 최대 4,000 · 인원 구간 3~7 / 8~15 / 16~24명',
  members: [
    { name: '은하', rank: 'ceo', role: 'driver' },
    { name: '차륜', rank: 'director', role: 'driver' }, { name: '모루', rank: 'director', role: 'mechanic' },
    { name: '솔', rank: 'lead', role: 'analyst' }, { name: '보리', rank: 'lead', role: 'archivist' },
    { name: '먹물', rank: 'lead', role: 'analyst' }, { name: '별이', rank: 'lead', role: 'driver' },
    { name: '등불', rank: 'member', role: 'archivist' }, { name: '루미', rank: 'member', role: 'analyst' },
    { name: '톱니', rank: 'member', role: 'mechanic' }, { name: '송이', rank: 'member', role: 'mechanic' },
    { name: '콩이', rank: 'member', role: 'archivist' }, { name: '물결', rank: 'member', role: 'driver' },
    { name: '방울', rank: 'member', role: 'analyst' }, { name: '조각', rank: 'member', role: 'mechanic' },
    { name: '새벽', rank: 'member', role: 'archivist' }, { name: '은수', rank: 'member', role: 'driver' },
    { name: '가온', rank: 'member', role: 'mechanic' },
    { name: '김민석', rank: 'trainee', role: 'mechanic', me: true }, { name: '나무', rank: 'trainee', role: 'mechanic' },
    { name: '총알', rank: 'trainee', role: 'driver' }, { name: '여울', rank: 'trainee', role: 'analyst' },
    { name: '노을', rank: 'trainee', role: 'archivist' }, { name: '이슬', rank: 'trainee', role: 'mechanic' },
  ],
};

// ── 첫 15분 퀘스트 ────────────────────────────────────────────────────
export const QUESTS = {
  talk:     { title: '찜질방 매표소의 단추에게 말을 걸어요', sub: '표 두 장 · 첫 점등', target: 'danchu', tip: '황금 마름모를 따라가요' },
  inspect:  { title: '북문 쪽 끊어진 선로를 조사해요', sub: '0원역 북문 선로', target: 'gap', tip: '북문 선로가 끊겼어요' },
  foothold: { title: '끊어진 선로에 발판을 놓아요', sub: '정비사 · 발판 1개', target: 'gap', tip: '발판을 놓으면 다음 개미가 건널 수 있어요' },
  crate:    { title: '0원역 보급 상자에서 새 장비를 확인해요', sub: '스튜디오 보급품', target: 'crate', tip: '보급 상자에 T2 조끼가 들어 있어요' },
  boss:     { title: 'Lv.5 승급 시험 · 멈춘 광차의 수호자를 격파해요', sub: '북문 광장', target: 'arena', tip: '붉은 빗금이 생기면 회피!' },
  ride:     { title: '0원역 막차에 올라타요', sub: '0원역 · 막차 승차', target: 'trainDoor', tip: '0원역 불이 모두 켜졌어요' },
  done:     { title: '첫 15분 여정 완료 · 0원역 막차가 출발합니다', sub: '다음 역: 던전', target: 'trainDoor', tip: '자유롭게 도시를 둘러보세요' },
};
export const XP_NEXT = { 1: 80, 2: 120, 3: 160, 4: 200, 5: 260, 6: 400 };

export const DIALOGUES = {
  danchu_intro: [
    { who: '단추', role: '역무원', text: '목욕 끝나면 막차가 와. 여기 네 표, 그리고 한 장 더.' },
    { who: '나', role: '정비사', text: '누구 건데요?' },
    { who: '단추', role: '역무원', text: '네가 없으면 못 타는 애 거지. …북문 선로가 끊겼어. 정비사인 네가 발판 하나 놓아 줄래?' },
  ],
  danchu_after: [
    { who: '단추', role: '역무원', text: '막차는 네가 고친 선로로 와. 고마워, 정비사.' },
  ],
  solip: [
    { who: '솔잎', role: '동료 · 기록원', text: '덕분에 잘 건넜어요! 이제 북문으로 막차가 올 수 있어요.' },
  ],
  danchu_wait: [
    { who: '단추', role: '역무원', text: '북문 선로는 아직이야. 발판 하나면 막차가 다시 와.' },
  ],
  danchu_boss: [
    { who: '단추', role: '역무원', text: '수호자를 멈췄어! 이제 막차가 0원역에 들어와.' },
  ],
};

export const FOOTHOLD_NOTICE = '솔잎 님이 회원님의 발판을 사용했습니다!';
export const FOOTHOLD_RECEIPT = '두 이름이 함께 찍힌 표 — 정비사 김민석 × 솔잎 · “덕분에 탔어요!”';

export const COMPANY_CHAT = [
  { who: '차륜', text: '북문 선로 끊김 확인! 기관사는 우회 경로 잡아 둘게.' },
  { who: '모루', text: '보일러 압력 올려 뒀어. 발판 나무는 마당에 있어.' },
  { who: '솔', text: '발판 남겨 주시면 제가 바로 써 볼게요!' },
  { who: '보리', text: '보급 상자 스튜디오에서 왔다던데… T2 조끼래요.' },
];

// 사옥 미리보기 상태 계산
export function hqStatus(points) {
  const stages = COMPANY.hqStages.map((s, i) => {
    const next = COMPANY.hqStages[i + 1];
    const built = points >= s.at + 0.0001 && (i === 0 || points >= s.at);
    const isNext = !built && (i === 0 || points >= COMPANY.hqStages[i - 1].at);
    return { ...s, built, isNext, toNext: next ? round(next.at - points, 1) : 0 };
  });
  const builtCount = stages.filter(s => s.built).length;
  const nextStage = stages.find(s => !s.built) || null;
  return { points, stages, builtCount, nextStage };
}
