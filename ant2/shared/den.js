// 내 굴 규칙 v1 (순수 함수). 확률 뽑기 없음 — 골드로 세 방(망루·성벽·창고)을 키우면 반드시 세진다.
// 모든 식은 다항식이라 숫자가 폭발하지 않는다(1,000번째 파도도 백만 단위).
export const DEN_V = 1;
export const GROUPS = 3, GROUP_SEC = 8, FORT_HP = 100, CRIT = 0.10, CRIT_X = 2, REST_SEC = 2;
export const HOLD_WINS = 3;          // 지면 한 칸 아래에서 3번 이기고 다시 도전
export const OFFLINE_CAP_H = 8, OFFLINE_RATE = 0.5, OFFLINE_MIN_SEC = 300;
export const KINDS = ['atk', 'wall', 'earn'];
export const ROOM = {
  atk:  { name: '망루', who: '단타개미', does: '공격력', base: 30 },
  wall: { name: '성벽', who: '존버개미', does: '방어력', base: 25 },
  earn: { name: '창고', who: '배당개미', does: '골드', base: 40 },
};

export function newDen() { return { v: DEN_V, wave: 1, best: 1, up: { atk: 1, wall: 1, earn: 1 }, auto: false, hold: 0, last: 0, att: { d: '', n: 0 }, wins: 0 }; }

/** 예전 2D 기록 → 시작 단계 보너스. 옛 필드는 읽기만 하고 지우지 않는다. */
export function denFrom(acc) {
  const d = newDen(), u = acc.units || {};
  const lv = x => (x ? 1 + (x.grade || 0) * 3 + (x.rank || x.lv || 0) * 2 : 0);
  d.up.atk += lv(u.A); d.up.wall += lv(u.B); d.up.earn += lv(u.coil);
  return d;
}
/** 저장값 보정(없으면 생성, 이상값은 안전한 값으로) */
export function ensureDen(acc) {
  const d = acc.den;
  if (!d || d.v !== DEN_V || !d.up) { acc.den = denFrom(acc); return acc.den; }
  const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
  for (const k of KINDS) d.up[k] = int(d.up[k], 1, 9999);
  d.wave = int(d.wave, 1, 99999); d.best = Math.max(d.wave, int(d.best, 1, 99999));
  d.hold = int(d.hold, 0, HOLD_WINS); d.wins = int(d.wins, 0, 1e9); d.last = Number(d.last) || 0; d.auto = !!d.auto;
  if (!d.att || typeof d.att !== 'object') d.att = { d: '', n: 0 };
  return d;
}

export const isBoss = w => w % 5 === 0;
export const atkOf = (L, level = 1) => Math.round(10 * (1 + 0.15 * (L - 1)) ** 1.5 * (1 + 0.02 * (level - 1)));
export const wallOf = L => 1 + 0.12 * (L - 1);
export const earnOf = L => 1 + 0.06 * (L - 1);
export const enemyHp = (w, boss) => Math.round(34 * (1 + 0.12 * (w - 1)) ** 1.95 * (boss ? 2 : 1));
export const enemyHit = (w, boss) => (boss ? 60 : 38) * (1 + 0.03 * (w - 1));
export const waveGold = (w, earnL) => Math.round((isBoss(w) ? 26 : 12) * (1 + 0.1 * (w - 1)) ** 1.15 * earnOf(earnL));
export const costOf = (kind, L) => Math.round(ROOM[kind].base * (1 + 0.2 * (L - 1)) ** 2.25);

export function canUp(acc, kind) { return acc.gold >= costOf(kind, acc.den.up[kind]); }
export function up(acc, kind) {
  const c = costOf(kind, acc.den.up[kind]); if (acc.gold < c) return 0;
  acc.gold -= c; acc.ledger.burned += c; acc.ledger.byReason.den = (acc.ledger.byReason.den || 0) - c;
  acc.den.up[kind]++; return c;
}
/** 자동 키우기: 힘 모으는 중엔 공격·성벽 중 싼 것, 평소엔 셋 중 싼 것. 한 번에 하나. */
export function autoPick(acc) {
  const ks = acc.den.hold > 0 ? ['atk', 'wall'] : KINDS;
  return ks.map(k => [k, costOf(k, acc.den.up[k])]).sort((a, b) => a[1] - b[1])[0][0];
}
export function gain(acc, n, why) {
  const g = Math.max(0, Math.floor(n)); acc.gold += g; acc.ledger.issued += g;
  acc.ledger.byReason[why] = (acc.ledger.byReason[why] || 0) + g; return g;
}

// ── 한 파도
export function newFight(den, level) {
  const w = den.wave, r = { wave: w, g: 0, k: 0, fort: FORT_HP, atk: atkOf(den.up.atk, level), wall: wallOf(den.up.wall), killed: 0, rest: 0, done: false, win: false, t: 0 };
  r.max = r.hp = enemyHp(w, false); r.boss = false; return r;
}
/** 1초 진행 → 사건 목록 */
export function step(r, rng) {
  if (r.done) return [];
  const ev = []; r.t++;
  if (r.rest > 0) { r.rest--; if (r.rest === 0) { r.done = true; ev.push({ type: 'end', win: r.win }); } return ev; }
  r.k++;
  const crit = rng() < CRIT, dmg = Math.max(1, Math.round(r.atk * (0.9 + rng() * 0.2) * (crit ? CRIT_X : 1))), dealt = Math.min(r.hp, dmg);
  r.hp -= dealt; ev.push({ type: 'hit', dmg: dealt, crit, bolt: r.k % 4 === 0 });
  let next = false;
  if (r.hp <= 0) { r.killed++; ev.push({ type: 'kill', boss: r.boss }); next = true; }
  else if (r.k >= GROUP_SEC) {
    const loss = Math.max(1, Math.round(enemyHit(r.wave, r.boss) * (0.35 + 0.65 * r.hp / r.max) / r.wall));
    r.fort = Math.max(0, r.fort - loss); ev.push({ type: 'leak', loss, left: Math.ceil(r.hp / r.max * 100), boss: r.boss }); next = true;
  }
  if (next) {
    if (r.fort <= 0) { r.win = false; r.rest = REST_SEC; }
    else if (r.g + 1 >= GROUPS) { r.win = true; r.rest = REST_SEC; }
    else { r.g++; r.k = 0; r.boss = isBoss(r.wave) && r.g === GROUPS - 1; r.max = r.hp = enemyHp(r.wave, r.boss); ev.push({ type: 'spawn', boss: r.boss }); }
    if (r.rest) r.hp = 0;
  }
  return ev;
}
/** 파도 결과 정산. 이기면 다음 파도. 지면 한 칸 아래에서 힘을 모은 뒤 다시 도전. 골드·단계는 절대 줄지 않는다. */
export function settle(acc, r) {
  const d = acc.den; let gold;
  if (r.win) {
    gold = gain(acc, waveGold(r.wave, d.up.earn), 'den'); d.wins++;
    if (d.hold > 0) { d.hold--; if (d.hold === 0) d.wave = r.wave + 1; }
    else d.wave = r.wave + 1;
    d.best = Math.max(d.best, d.wave);
  } else {
    gold = gain(acc, waveGold(r.wave, d.up.earn) * r.killed / (GROUPS * 2), 'den');
    d.wave = Math.max(1, r.wave - 1); d.hold = HOLD_WINS;
  }
  return { gold, boss: r.win && isBoss(r.wave) };
}
/** 쉬는 동안 번 골드(최대 8시간, 켜 둔 효율의 절반) */
export function offline(den, nowMs) {
  const sec = Math.floor((nowMs - (den.last || nowMs)) / 1000); if (sec < OFFLINE_MIN_SEC) return null;
  const s = Math.min(sec, OFFLINE_CAP_H * 3600);
  return { sec, used: s, gold: Math.floor(s / 14 * waveGold(Math.max(1, den.wave - 1), den.up.earn) * OFFLINE_RATE * (isBoss(den.wave - 1) ? 0.5 : 1)) };
}
/** 출석: 하루 한 번, 끊겨도 처음부터가 아니라 이어서 1~7일 반복 */
export function attend(acc, dayKey) {
  const a = acc.den.att; if (a.d === dayKey) return null;
  a.d = dayKey; a.n = (a.n % 7) + 1;
  return { day: a.n, gold: gain(acc, attendGold(acc.den, a.n), 'attend') };
}
export const attendGold = (den, n) => (n === 7 ? 30 : 6 + n * 2) * waveGold(Math.max(1, den.best - (isBoss(den.best) ? 1 : 0)), 1);
export function short(n) { n = Math.floor(n); if (n < 1e4) return n.toLocaleString('ko-KR'); if (n < 1e8) return (Math.floor(n / 1e3) / 10).toLocaleString('ko-KR') + '만'; if (n < 1e12) return (Math.floor(n / 1e7) / 10).toLocaleString('ko-KR') + '억'; return (Math.floor(n / 1e11) / 10).toLocaleString('ko-KR') + '조'; }
