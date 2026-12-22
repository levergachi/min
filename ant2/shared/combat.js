// 요새 방어 전투 — 순수 함수. 마스터 설계서 09·10절 (세계관만 개미 vs 곰으로 교체)
// 30초 판: 0·8·16초에 곰 무리 출현 → 각 무리 1~8틱 공격 → 8틱에 남으면 요새 누수
// 24~30초 정비. 5의 배수 웨이브의 셋째 무리는 보스.
export const ROUND_SEC = 30, GROUP_SEC = 8, GROUPS = 3, BASE_HP = 100;
const S = 10n ** 12n;            // 단위 계수(bp 세 개)
const BP = 10000n;

export const COMPANION = {
  A: { base: 6n, name: '단타개미', role: '번개 공격 · 망루' },
  B: { base: 4n, name: '존버개미', role: '방패 · 지상 성벽' },
};
export const BRANCH = {
  A: [null, { key: 'leap', name: '도약', desc: '일반 곰 무리 피해 ×1.30' }, { key: 'focus', name: '집속', desc: '보스 피해 ×1.50' }],
  B: [null, { key: 'push', name: '밀기', desc: '존버개미 공격 ×1.25' }, { key: 'wall', name: '방벽', desc: '누수 피해 감소 5 → 12' }],
};

export const levelBp = L => 10000 + 250 * (L - 1);            // B = 1 + 0.025(L−1)
export const tier = wave => Math.min(24, Math.floor((wave - 1) / 5));
export const isBossGroup = (wave, g) => wave % 5 === 0 && g === 2;

// 무리 최대 HP = ceil((64+5d) × ΣB × M)
export function groupHp(wave, levels, boss) {
  const sumB = BigInt(levels.reduce((s, L) => s + levelBp(L), 0));
  const num = BigInt(64 + 5 * tier(wave)) * sumB * (boss ? 12500n : 10000n);
  const den = BP * BP;
  return Number((num + den - 1n) / den);
}

// 동료 하나의 기본항 U (S 배율 정수)
function unitScaled(kind, c, boss) {
  if (!c) return 0n;
  let cls = 10000n;
  if (kind === 'A' && c.job === 1 && !boss) cls = 13000n;
  if (kind === 'A' && c.job === 2 && boss) cls = 15000n;
  if (kind === 'B' && c.job === 1) cls = 12500n;
  const gradeBp = [10000n, 11200n, 12800n, 15000n][c.grade];
  return COMPANION[kind].base * gradeBp * (BP + 500n * BigInt(c.rank)) * cls;
}

/**
 * 참가자 한 명의 틱 피해.
 * p = {level, A?:{grade,rank,job}, B?:{grade,rank,job}, gearLv, eventBp?, squad?:{atkBp}}
 * k = 무리 안의 틱(1~8), crit = 이 틱 치명 여부
 */
export function hitFor(p, k, boss, crit) {
  const skill = p.A && (k === 4 || k === 8) ? 6n * S : 0n;
  const raw = 10n * S + unitScaled('A', p.A, boss) + unitScaled('B', p.B, boss) + skill;
  const sq = p.squad && p.squad.atkBp ? BigInt(p.squad.atkBp) : BP;   // 2단계: 200종 용병 편성 공격 보정(없으면 중립)
  const db = p.dexBp ? BigInt(p.dexBp) : BP;                          // 3단계: 도감 영구 보유 효과(종×+0.05%·없으면 중립 10000)
  const mul = BigInt(levelBp(p.level)) * (BP + 200n * BigInt(p.gearLv || 0)) * BigInt(p.eventBp || 10000) * (crit ? 17500n : 10000n);
  return Number(raw * mul * sq * db / (S * BP * BP * BP * BP * BP * BP));
}

// 방패 효과는 참가자 중 최댓값 하나(중첩 금지)
export function shieldOf(parts) {
  let s = 0;
  for (const p of parts) if (p.B) s = Math.max(s, p.B.job === 2 ? 12 : 5);
  return s;
}
// 2단계: 용병 편성 탱커 슬롯의 누수 방패(방벽 12에 더해진다 · 최대 8)
export function squadShieldOf(parts) {
  let s = 0;
  for (const p of parts) if (p.squad && p.squad.shield > s) s = p.squad.shield;
  return s;
}

/** 새 판 상태 */
export function newRound(wave, parts) {
  const r = { wave, t: 0, baseHp: BASE_HP, group: 0, done: false, result: null, leaks: [], levels: parts.map(p => p.level) };
  r.enemyMax = groupHp(wave, r.levels, isBossGroup(wave, 0));
  r.enemyHp = r.enemyMax;
  return r;
}

/**
 * 1초 진행(t → t+1). critFor(pi, t) 로 치명 결과를 주입한다(결정론).
 * 반환: 이번 초에 일어난 사건 목록 (연출·보상용)
 */
export function stepSecond(r, parts, critFor, leakExtra = 0) {
  if (r.done) return [];
  const ev = [];
  r.t += 1;
  const t = r.t;
  if (t <= GROUPS * GROUP_SEC) {
    const g = Math.floor((t - 1) / GROUP_SEC), k = t - g * GROUP_SEC;
    const boss = isBossGroup(r.wave, g);
    if (r.enemyHp > 0) {
      const hits = parts.map((p, i) => { const c = !!critFor(i, t); return { i, crit: c, dmg: hitFor(p, k, boss, c) }; });
      const total = hits.reduce((s, h) => s + h.dmg, 0);
      const dealt = Math.min(r.enemyHp, total);
      r.enemyHp -= dealt;
      ev.push({ type: 'hit', t, g, k, boss, hits, dealt, skill: parts.some(p => p.A) && (k === 4 || k === 8) });
      if (r.enemyHp === 0) ev.push({ type: 'kill', t, g, boss });
    }
    if (k === GROUP_SEC) {
      if (r.enemyHp > 0) {
        const base = boss ? 60 : 40;
        const loss = Math.max(0, base - shieldOf(parts) - squadShieldOf(parts) - leakExtra);
        const before = r.baseHp;
        r.baseHp = Math.max(0, r.baseHp - loss);
        r.leaks.push({ g, boss, short: r.enemyHp, loss });
        ev.push({ type: 'leak', t, g, boss, short: r.enemyHp, loss, before, after: r.baseHp });
      }
      if (g + 1 < GROUPS) {
        r.group = g + 1;
        r.enemyMax = groupHp(r.wave, r.levels, isBossGroup(r.wave, g + 1));
        r.enemyHp = r.enemyMax;
        ev.push({ type: 'spawn', t, g: g + 1, boss: isBossGroup(r.wave, g + 1), hp: r.enemyMax });
      } else {
        r.enemyHp = 0;
      }
    }
    if (r.baseHp === 0 && !r.result) { r.result = 'lose'; ev.push({ type: 'fallen', t }); }
  }
  if (t === GROUPS * GROUP_SEC && !r.result) r.result = 'win';
  if (t >= ROUND_SEC) { r.done = true; ev.push({ type: 'end', t, result: r.result, baseHp: r.baseHp }); }
  return ev;
}

// 결과 문구: 100 완전 방어 / 1~99 요새 생존 / 0 재도전
export const outcomeLabel = hp => hp === 100 ? '완전 방어' : hp > 0 ? '요새 생존' : '재도전';

// 다음 웨이브 번호: 승리 +1, 첫 패배 유지, 연속 두 번째부터 −2 (하한 1)
export function nextWave(wave, result, lossStreak) {
  if (result === 'win') return { wave: wave + 1, lossStreak: 0 };
  const s = lossStreak + 1;
  return { wave: s >= 2 ? Math.max(1, wave - 2) : wave, lossStreak: s };
}

// 부족 피해 한 줄 복기
export function leakNote(leak) {
  return `${leak.boss ? '보스' : (leak.g + 1) + '번째 무리'} 8초 안에 ${leak.short} 피해 부족 · 요새 −${leak.loss}`;
}
