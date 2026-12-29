// 내 굴 규칙 v2 (순수 함수). 확률 뽑기 없음 — 골드로 세 방(망루·성벽·창고)을 키우면 반드시 세진다.
// 모든 식은 다항식이라 숫자가 폭발하지 않는다(1,000번째 파도도 백만 단위).
export const DEN_V = 1;
export const FORT_HP = 100, CRIT = 0.10, CRIT_X = 2;
export const BACK = 4;               // 지면 네 칸 뒤에서 빠르게 다시 올라온다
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
  d.hold = int(d.hold, 0, BACK); d.wins = int(d.wins, 0, 1e9); d.last = Number(d.last) || 0; d.auto = !!d.auto;
  if (!d.att || typeof d.att !== 'object') d.att = { d: '', n: 0 };
  return d;
}

export const isBoss = w => w % 5 === 0;
export const atkOf = (L, level = 1) => Math.round(10 * (1 + 0.15 * (L - 1)) ** 1.5 * (1 + 0.02 * (level - 1)));
export const wallOf = L => 1 + 0.08 * (L - 1);
export const earnOf = L => 1 + 0.06 * (L - 1);
export const enemyHp = (w, boss) => Math.round(34 * (1 + 0.12 * (w - 1)) ** 1.95 * (boss ? 2 : 1));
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

// ── 몬스터·보스·스킬 (from = 처음 나오는 파도)
export const MOBS = {
  cub:   { name: '꼬마곰',      hp: 1,    spd: 1,    hit: 1,   from: 1 },
  fox:   { name: '재빠른 여우',  hp: 0.55, spd: 1.9,  hit: 0.7, from: 2 },
  slime: { name: '손절 슬라임',  hp: 0.8,  spd: 0.85, hit: 0.8, from: 4 },
  bat:   { name: '공매도 박쥐',  hp: 0.6,  spd: 1.5,  hit: 0.8, from: 7 },
  tank:  { name: '뚱보곰',      hp: 2.4,  spd: 0.6,  hit: 1.8, from: 11 },
  mole:  { name: '떡락 두더지',  hp: 0.9,  spd: 1.25, hit: 1,   from: 16 },
  robot: { name: '기관 로봇',    hp: 1.6,  spd: 0.8,  hit: 1.4, from: 22 },
  ghost: { name: '물림 유령',    hp: 0.75, spd: 1.35, hit: 1,   from: 30 },
};
export const BOSSES = [{ key: 'king', name: '하락장 곰대장' }, { key: 'short', name: '공매도 박쥐왕' }, { key: 'rate', name: '금리 거인' }, { key: 'margin', name: '마진콜 군주' }];
export const bossOf = w => BOSSES[(Math.floor(w / 5) - 1 + BOSSES.length) % BOSSES.length];
export const SKILLS = [
  { key: 'bolt',   name: '떡상 번개',    cd: 4,  from: 1,  mul: 1.3, max: 5 },
  { key: 'fire',   name: '양봉 불기둥',  cd: 5.5, from: 6, mul: 1.6, max: 6 },
  { key: 'ice',    name: '거래정지 얼음', cd: 9, from: 13, mul: 0.4, max: 99, freeze: 2 },
  { key: 'swarm',  name: '개미떼 돌격',  cd: 7,  from: 21, mul: 0.9, max: 99 },
  { key: 'rocket', name: '달나라 로켓',  cd: 12, from: 31, mul: 2.2, max: 99 },
];
export const skillsOf = best => SKILLS.filter(s => best >= s.from);
export const TICK = 0.1, SHOT = 0.2, TRAVEL = 5.5, REST = 0.6, AUTO_DELAY = 0.7, TAP_BONUS = 1.3;
export const FEVER_NEED = 50, FEVER_SEC = 6, FEVER_X = 2, WAVE_SEC = 8;
export const SPAWN_X = 1.15, SEE_X = 0.95, RUSH_X = 0.6, RUSH = 3.4, BURST = 6;   // 무리 지어 나와 안쪽까지 돌진 · 화면에 보이는 몬스터만 맞는다
export const BUDGET = 1;                       // 한 파도 적 체력 합 = enemyHp(w) × BUDGET

const h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };
/** 파도 구성: 같은 번호는 항상 같은 구성(새로 풀린 몬스터가 먼저 나온다) */
export function planWave(w) {
  const open = Object.keys(MOBS).filter(k => MOBS[k].from <= w), fresh = open.find(k => w - MOBS[k].from < 2), pick = [];
  for (let i = 0; pick.length < Math.min(3, open.length) && i < 20; i++) { const k = i === 0 && fresh ? fresh : open[h32(w * 31 + i) % open.length]; if (!pick.includes(k)) pick.push(k); }
  const n = Math.min(30, 10 + Math.floor(w / 4)), list = Array.from({ length: n }, (_, i) => pick[h32(w * 97 + i) % pick.length]);
  if (fresh) list[1] = fresh;
  const sum = list.reduce((s, k) => s + MOBS[k].hp, 0), boss = isBoss(w), total = enemyHp(w, false) * BUDGET, unit = total * (boss ? 0.6 : 1) / sum;
  const mobs = list.map(k => ({ type: k, hp: Math.max(1, Math.round(unit * MOBS[k].hp)), spd: MOBS[k].spd / TRAVEL, hit: MOBS[k].hit }));
  if (boss) mobs.push({ type: 'boss', boss: bossOf(w).key, hp: Math.round(total * 0.75), spd: 0.55 / TRAVEL, hit: 6 });
  return { mobs, gap: Math.max(0.14, 0.4 - w * 0.006) };
}

export function newFight(den, level) {
  const w = den.wave, p = planWave(w);
  return { wave: w, t: 0, fort: FORT_HP, atk: atkOf(den.up.atk, level), wall: wallOf(den.up.wall), queue: p.mobs, gap: p.gap, next: 0, mobs: [], id: 0, total: p.mobs.length, killed: 0, shot: 0, freeze: 0, rest: 0, done: false, win: false, boss: isBoss(w), skills: skillsOf(den.best).map(s => s.key) };
}
/** 파도가 바뀌어도 이어지는 것: 스킬 대기시간·피버·연속 처치 */
export function newFlow() { return { cd: Object.fromEntries(SKILLS.map(s => [s.key, 0])), fever: 0, gauge: 0, combo: 0, comboT: 0 }; }
const front = r => r.mobs.filter(m => m.x <= SEE_X).sort((a, b) => a.x - b.x);
function hurt(r, flow, m, dmg, crit, ev, by) {
  const d = Math.min(m.hp, Math.max(1, Math.round(dmg))); m.hp -= d; ev.push({ type: 'hit', id: m.id, x: m.x, dmg: d, crit, by });
  if (m.hp <= 0) {
    r.mobs.splice(r.mobs.indexOf(m), 1); r.killed++; flow.combo++; flow.comboT = 2.5;
    if (!flow.fever && ++flow.gauge >= FEVER_NEED) { flow.gauge = 0; flow.fever = FEVER_SEC; ev.push({ type: 'fever' }); }
    ev.push({ type: 'kill', id: m.id, x: m.x, mob: m.type, boss: m.boss, combo: flow.combo, by });
  }
  return d;
}
/** 스킬 쓰기. tap=직접 누름(위력 +30%). 준비 안 됐으면 null */
export function cast(r, flow, key, tap, rng = Math.random) {
  const s = SKILLS.find(x => x.key === key); if (!s || !r.skills.includes(key) || (flow.cd[key] || 0) > 0 || r.rest > 0 || r.done) return null;
  const hit = front(r).slice(0, s.max); if (!hit.length) return null;
  const ev = []; flow.cd[key] = s.cd; if (s.freeze) r.freeze = s.freeze;
  ev.push({ type: 'skill', key, tap: !!tap, xs: hit.map(m => m.x), ids: hit.map(m => m.id) });
  for (const m of hit) hurt(r, flow, m, r.atk * s.mul * (tap ? TAP_BONUS : 1) * (0.9 + rng() * 0.2), false, ev, key);
  return ev;
}
/** 0.1초 진행 → 사건 목록 */
export function step(r, flow, rng = Math.random) {
  if (r.done) return [];
  const ev = []; r.t += TICK;
  for (const k in flow.cd) if (flow.cd[k] > -9) flow.cd[k] -= TICK;
  if (flow.fever > 0) flow.fever = Math.max(0, flow.fever - TICK);
  if (flow.comboT > 0) { flow.comboT -= TICK; if (flow.comboT <= 0) flow.combo = 0; }
  if (r.rest > 0) { r.rest -= TICK; if (r.rest <= 0) { r.done = true; ev.push({ type: 'end', win: r.win }); } return ev; }
  r.next -= TICK;
  if (r.queue.length && (r.next <= 0 || !r.mobs.length)) {
    for (let i = 0; i < BURST && r.queue.length; i++) { const q = r.queue.shift(), m = { ...q, id: ++r.id, max: q.hp, x: SPAWN_X + i * 0.05 }; r.mobs.push(m); ev.push({ type: 'spawn', id: m.id, mob: m.type, boss: m.boss }); }
    r.next = r.gap * BURST;
  }
  if (r.freeze > 0) r.freeze -= TICK; else for (const m of r.mobs) m.x -= m.spd * TICK * (m.x > RUSH_X ? RUSH : 1);
  for (const m of r.mobs.slice()) if (m.x <= 0) {
    const loss = Math.max(1, Math.round(24 * m.hit * (1 + 0.03 * (r.wave - 1)) * (0.4 + 0.6 * m.hp / m.max) / r.wall));
    r.fort = Math.max(0, r.fort - loss); r.mobs.splice(r.mobs.indexOf(m), 1); flow.combo = 0; ev.push({ type: 'leak', id: m.id, loss, boss: m.boss });
  }
  if (r.fort <= 0) { r.win = false; r.rest = REST + 0.5; r.queue = []; ev.push({ type: 'lose' }); return ev; }
  r.shot += TICK;
  if (r.shot >= SHOT - 1e-9 && r.mobs.length) {
    r.shot = 0; const crit = rng() < CRIT; let dmg = r.atk * SHOT * (0.9 + rng() * 0.2) * (crit ? CRIT_X : 1) * (flow.fever > 0 ? FEVER_X : 1);
    for (const m of front(r)) { dmg -= hurt(r, flow, m, dmg, crit, ev, 'shot'); if (dmg < 1) break; }        // 남은 피해는 뒤 몬스터에게
  }
  for (const k of r.skills) if ((flow.cd[k] || 0) <= -AUTO_DELAY && (front(r).length >= 2 || r.boss)) { const e = cast(r, flow, k, false, rng); if (e) { ev.push(...e); break; } }
  if (!r.queue.length && !r.mobs.length && !r.rest) { r.win = true; r.rest = REST; ev.push({ type: 'win' }); }
  return ev;
}
/** 파도 결과 정산. 이기면 다음 파도. 지면 네 칸 뒤에서 빠르게 다시 올라온다(hold = 남은 칸). 골드·단계는 절대 줄지 않는다. */
export function settle(acc, r) {
  const d = acc.den; let gold;
  if (r.win) {
    gold = gain(acc, waveGold(r.wave, d.up.earn), 'den'); d.wins++;
    d.wave = r.wave + 1; if (d.hold > 0) d.hold--;
    d.best = Math.max(d.best, d.wave);
  } else {
    gold = gain(acc, waveGold(r.wave, d.up.earn) * 0.5 * r.killed / Math.max(1, r.total), 'den');
    d.wave = Math.max(1, r.wave - BACK); d.hold = r.wave - d.wave;
  }
  return { gold, boss: r.win && isBoss(r.wave) };
}
/** 쉬는 동안 번 골드(최대 8시간, 켜 둔 효율의 절반) */
export function offline(den, nowMs) {
  const sec = Math.floor((nowMs - (den.last || nowMs)) / 1000); if (sec < OFFLINE_MIN_SEC) return null;
  const s = Math.min(sec, OFFLINE_CAP_H * 3600);
  return { sec, used: s, gold: Math.floor(s / WAVE_SEC * waveGold(Math.max(1, den.wave - 1), den.up.earn) * OFFLINE_RATE * (isBoss(den.wave - 1) ? 0.5 : 1)) };
}
/** 출석: 하루 한 번, 끊겨도 처음부터가 아니라 이어서 1~7일 반복 */
export function attend(acc, dayKey) {
  const a = acc.den.att; if (a.d === dayKey) return null;
  a.d = dayKey; a.n = (a.n % 7) + 1;
  return { day: a.n, gold: gain(acc, attendGold(acc.den, a.n), 'attend') };
}
export const attendGold = (den, n) => (n === 7 ? 30 : 6 + n * 2) * waveGold(Math.max(1, den.best - (isBoss(den.best) ? 1 : 0)), 1);
export function short(n) { n = Math.floor(n); if (n < 1e4) return n.toLocaleString('ko-KR'); if (n < 1e8) return (Math.floor(n / 1e3) / 10).toLocaleString('ko-KR') + '만'; if (n < 1e12) return (Math.floor(n / 1e7) / 10).toLocaleString('ko-KR') + '억'; return (Math.floor(n / 1e11) / 10).toLocaleString('ko-KR') + '조'; }

// ── 오늘의 저점신호 손님: 하루 최대 5명, 같은 날은 같은 순서. 보상은 설명을 본 값(매수와 무관)
export const GUEST_MAX = 5;
export function guestList(signals, dayKey) {
  const day = [...String(dayKey)].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7), key = s => h32([...String(s.t)].reduce((a, c) => a * 33 + c.charCodeAt(0) | 0, day));
  const ok = (signals || []).filter(s => s && s.t && s.g), top = ok.filter(s => /^S/.test(s.g)), rest = ok.filter(s => !/^S/.test(s.g)).sort((a, b) => key(a) - key(b));
  return [...top, ...rest].slice(0, GUEST_MAX);
}
export function guestDay(den, dayKey) { if (!den.g || den.g.d !== dayKey || !Array.isArray(den.g.done)) den.g = { d: dayKey, done: [] }; return den.g; }
export function nextGuest(den, signals, dayKey) { const g = guestDay(den, dayKey); return g.done.length >= GUEST_MAX ? null : guestList(signals, dayKey).find(s => !g.done.includes(s.t)) || null; }
export const guestGold = den => 10 * waveGold(Math.max(1, den.best - (isBoss(den.best) ? 1 : 0)), 1);
export function claimGuest(acc, sym, dayKey) { const g = guestDay(acc.den, dayKey); if (g.done.includes(sym) || g.done.length >= GUEST_MAX) return 0; g.done.push(sym); return gain(acc, guestGold(acc.den), 'guest'); }
