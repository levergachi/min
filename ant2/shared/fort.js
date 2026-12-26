// 둥근 성 지키기 규칙(순수 함수). 성은 가운데, 적은 사방에서 온다.
// 능력치만 올리는 놀이가 아니라 "어느 쪽에 무엇을 세우느냐"가 승패를 가르게 만든다. 돈으로 사는 것은 없다.
// 저장: den.ft = { v, w, best, hold, part, ring, slot:{자리:무엇}, lv:{건물:단계}, brick:[북,동,남,서], deco:{}, auto, win }
export const FT_V = 1, TICK = 0.1, SIDES = ['북', '동', '남', '서'], RAD = [92, 150, 208], KEEP_R = 40, FIELD = 460, KEEP_HP = 100;
export const SIDE_A = [-Math.PI / 2, 0, Math.PI / 2, Math.PI];
/** 세울 수 있는 것. dps 는 망루 공격력 1당 초당 피해, r 은 사거리 */
export const KIT = {
  bow:    { n: '석궁 탑',   from: 1,  c: '#C98D55', dps: .85, cd: .45, r: 178, air: 1, aid: .5, t: '빠르게 한 마리씩. 하늘도 맞히고 옆쪽도 도와요', good: '박쥐·여우' },
  cannon: { n: '대포',     from: 1,  c: '#5A6B86', dps: .86, cd: 1.7, r: 168, splash: 50, min: 45, pierce: 1, t: '뭉친 적을 한꺼번에. 하늘은 못 쏴요', good: '무리·뚱보곰' },
  oil:    { n: '기름 솥',   from: 4,  c: '#B5542F', dps: 1.25, cd: 1.4, r: 84, splash: 52, t: '성벽에 붙은 적에게 가장 아파요', good: '성벽 앞 무리' },
  frost:  { n: '얼음 탑',   from: 7,  c: '#6FB8E0', dps: .22, cd: 1, r: 156, splash: 52, slow: 2, air: 1, t: '걸음과 공격을 늦추고 유령을 드러내요', good: '유령·여우' },
  spring: { n: '수리소',    from: 10, c: '#5FC98D', dps: 0, cd: 1, r: 0, mend: .028, t: '같은 쪽과 양옆 성벽을 싸우는 동안 고쳐요', good: '오래 버티기' },
  zap:    { n: '번개 탑',   from: 16, c: '#8A7BE0', dps: .56, cd: 1.5, r: 158, chain: 4, air: 1, t: '네 마리까지 이어져요. 갑옷에는 약해요', good: '박쥐·흩어진 무리' }
};
export const TRAPS = {
  spike: { n: '가시밭',  from: 8,  c: '#8A6334', t: '밟고 지나가면 계속 아파요', good: '여우·무리' },
  mud:   { n: '진흙탕',  from: 8,  c: '#6B4A2A', t: '땅으로 오는 적이 느려져요', good: '여우·뚱보곰' },
  net:   { n: '방울 그물', from: 13, c: '#D9B45A', t: '두더지를 땅 위로 끌어내고 유령을 드러내요', good: '두더지·유령' }
};
/** 개미의 싸움 방식 → 성에서 하는 일 */
export const DUTY = {
  cut:   { dps: 1.05, cd: .6, r: 96, splash: 26, t: '성벽 앞 적을 베요' }, boom: { dps: .82, cd: 1.6, r: 162, splash: 52, pierce: 1, t: '뭉친 적을 터뜨려요' },
  zap:   { dps: .54, cd: 1.4, r: 156, chain: 4, air: 1, t: '번개가 이어져요' }, coin: { dps: .48, cd: .6, r: 165, air: 1, part: .08, t: '부품을 8% 더 벌어요' },
  heal:  { dps: .20, cd: .8, r: 150, air: 1, mend: .014, t: '성벽을 고쳐요' }, ice: { dps: .30, cd: 1, r: 156, splash: 46, slow: 2, air: 1, t: '적을 얼려요' },
  spear: { dps: .70, cd: 1.1, r: 212, line: 1, aid: .5, pierce: 1, air: 1, t: '줄지어 오는 적을 꿰뚫고 옆쪽도 도와요' }, gun: { dps: .80, cd: .3, r: 170, aid: .5, air: 1, t: '쉬지 않고 쏘고 옆쪽도 도와요' }
};
export const MOBS = {
  cub:   { n: '꼬마곰',      hp: 1,    sp: 1,    hit: 1,   from: 1,  t: '평범한 돌격대' },
  fox:   { n: '재빠른 여우',  hp: .55,  sp: 1.8,  hit: .7,  from: 3,  quick: .3, t: '빨라서 폭발을 피해요. 느리게 하거나 석궁으로 막아요' },
  slime: { n: '손절 슬라임',  hp: .9,   sp: .85,  hit: .8,  from: 5,  t: '쓰러지면 둘로 나뉘어요. 폭발이 좋아요' },
  bat:   { n: '공매도 박쥐',  hp: .6,   sp: 1.25, hit: .9,  from: 8,  air: 1, t: '성벽을 넘어 날아와요. 대포로는 못 맞혀요' },
  tank:  { n: '뚱보곰',      hp: 2.6,  sp: .6,   hit: 2,   from: 11, armor: .65, t: '갑옷이 피해를 많이 막아요. 대포·폭발·창이 뚫어요' },
  mole:  { n: '떡락 두더지',  hp: .95,  sp: 1.1,  hit: 1.1, from: 14, dig: 1, t: '바깥 성벽 밑으로 파고들어요. 방울 그물이 좋아요' },
  robot: { n: '기관 로봇',    hp: 1.5,  sp: .8,   hit: 1.1, from: 18, shoot: 120, t: '멀리서 성벽을 쏴요. 사거리가 긴 탑이 좋아요' },
  ghost: { n: '물림 유령',    hp: .8,   sp: 1.2,  hit: 1,   from: 22, dodge: .7, t: '열 번에 일곱 번 피해요. 얼음과 그물이 드러내요' }
};
export const BOSS = [
  { k: 'king', n: '하락장 곰대장', t: '6초마다 꼬마곰을 불러요', hp: 1, sp: .5 }, { k: 'short', n: '공매도 박쥐왕', t: '하늘로 날아와요', hp: .5, sp: .42, air: 1, hit: 2.5 },
  { k: 'rate', n: '금리 거인', t: '갑옷을 입고 성벽을 크게 부숴요', hp: .95, sp: .42, armor: .65, slam: 2.2 }, { k: 'margin', n: '마진콜 군주', t: '5초마다 둘레의 적을 치료해요', hp: .95, sp: .48, healer: 1 }
];
export const RAGE = 30;
export const isBoss = w => w % 5 === 0, bossOf = w => BOSS[(Math.floor(w / 5) - 1 + BOSS.length * 9) % BOSS.length];
export const RING = [{ w: 0, part: 0 }, { w: 25, part: 180 }, { w: 60, part: 1000 }];
const int = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : lo; };
const h32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; };

// ── 저장
export const START = { '0-0-0': 'bow', '1-0-0': 'cannon', '2-0-0': 'bow', '3-0-0': 'cannon' };
export function newFort(oldBest = 1) { const w = int(1 + Math.sqrt(Math.max(0, oldBest - 1)) * .5, 1, 8); return { v: FT_V, w, best: w, hold: 0, fail: 0, part: 10 + w * 4, ring: 1, slot: { ...START }, lv: {}, brick: [1, 1, 1, 1], deco: { roof: 0, flag: 0, yard: 0 }, auto: 1, win: 0, got: w }; }
/** 저장값 보정. 모르는 자리·건물은 버리고, 예전 굴 기록(파도·골드·방)은 건드리지 않는다 */
export function ensure(den) {
  const f = den.ft; if (!f || typeof f !== 'object' || f.v !== FT_V) { den.ft = newFort(den.best); return den.ft; }
  f.w = int(f.w, 1, 99999); f.best = Math.max(f.w, int(f.best, 1, 99999)); f.got = int(f.got, 0, f.best); f.hold = int(f.hold, 0, 9); f.fail = int(f.fail, 0, 99); f.part = int(f.part, 0, 1e9); f.ring = int(f.ring, 1, 3); f.win = int(f.win, 0, 1e9); f.auto = f.auto ? 1 : 0;
  if (!f.lv || typeof f.lv !== 'object') f.lv = {}; for (const k in f.lv) if (KIT[k] || TRAPS[k]) f.lv[k] = int(f.lv[k], 0, 60); else delete f.lv[k];
  if (!f.slot || typeof f.slot !== 'object') f.slot = { ...START }; const ok = new Set(slots(f).map(s => s.id)), seen = new Set(); for (const id in f.slot) { const v = f.slot[id]; if (!ok.has(id) || typeof v !== 'string' || !(v.startsWith('a:') ? !id.endsWith('t') && !seen.has(v) : id.endsWith('t') ? TRAPS[v] : KIT[v])) delete f.slot[id]; else if (v.startsWith('a:')) seen.add(v); }
  for (const k of Object.keys(f.slot).filter(q => f.slot[q].startsWith('a:')).slice(antCap(f))) delete f.slot[k];
  for (const t of [0, 1]) { const L = Object.keys(f.slot).filter(k => k.endsWith('t') === !!t); for (const k of L.slice(t ? trapCap(f) : troopCap(f))) delete f.slot[k]; }
  if (!Array.isArray(f.brick) || f.brick.length !== 4) f.brick = [1, 1, 1, 1]; f.brick = f.brick.map(b => int(b, 0, 99)); while (f.brick.reduce((a, b) => a + b, 0) > bricks(f)) f.brick[f.brick.indexOf(Math.max(...f.brick))]--;
  if (!f.deco || typeof f.deco !== 'object') f.deco = {}; for (const k of ['roof', 'flag', 'yard']) f.deco[k] = int(f.deco[k], 0, DECO[k].length - 1); return f;
}
/** 꾸미기: 능력치는 없고 모습만 바뀐다. from = 열리는 파도 */
export const DECO = {
  roof: [['붉은 지붕', '#C9503E', 1], ['초록 지붕', '#3FA06A', 1], ['바다 지붕', '#3F7FC4', 6], ['보라 지붕', '#7A5BB8', 12], ['꿀 지붕', '#E0A21B', 20], ['눈 지붕', '#E6EEF6', 30], ['밤 지붕', '#34406E', 45], ['황금 지붕', '#FFD23E', 80]],
  flag: [['떡상 깃발', 'up', 1], ['별 깃발', 'star', 5], ['하트 깃발', 'heart', 10], ['왕관 깃발', 'crown', 25], ['번개 깃발', 'bolt', 40]],
  yard: [['풀밭', 'grass', 1], ['꽃밭', 'flower', 4], ['버섯 숲', 'shroom', 9], ['눈밭', 'snow', 15], ['사막', 'sand', 28], ['캔들 도시', 'city', 50]]
};
// ── 자리
const TWO = [1, 9, 1, 9];   // 둘째 자리가 열리는 파도(동·서는 조금 늦게)
/** 지금 열려 있거나 곧 열릴 자리. 방향-성벽-번호, 덫은 방향-t */
export function slots(f) {
  const L = []; for (let r = 0; r < f.ring; r++) for (let s = 0; s < 4; s++) for (let i = 0; i < 2; i++) { const a = SIDE_A[s] + (i ? .4 : -.4) * (r === 0 ? 1 : r === 1 ? .95 : .9), from = r === 0 && i ? 4 + TWO[s] - 1 : 0; L.push({ id: s + '-' + r + '-' + i, s, r, i, a, x: Math.cos(a) * RAD[r], y: Math.sin(a) * RAD[r], open: f.best >= from, from }); }
  for (let s = 0; s < 4; s++) { const d = RAD[f.ring - 1] + 76; L.push({ id: s + '-t', s, trap: 1, x: Math.cos(SIDE_A[s]) * d, y: Math.sin(SIDE_A[s]) * d, open: f.best >= TRAPS.spike.from, from: TRAPS.spike.from }); } return L;
}
/** 한꺼번에 세울 수 있는 수. 자리는 넉넉하지만 일꾼이 모자라서, 어느 쪽에 몰아 둘지 골라야 한다 */
const CAP_W = [5, 12, 20, 40, 80, 110];
export const troopCap = f => 4 + CAP_W.filter(w => f.best >= w).length + (f.ring - 1) * 2, trapCap = f => f.best >= TRAPS.spike.from ? f.ring : 0;
export const nextCap = f => CAP_W.find(w => f.best < w) || 0;
export const troops = f => Object.keys(f.slot).filter(k => !k.endsWith('t')).length, antCap = f => 1 + f.ring * 2, ants = f => Object.values(f.slot).filter(v => v.startsWith('a:')).length, trapsOn = f => Object.keys(f.slot).filter(k => k.endsWith('t')).length;
const fits = (f, id) => f.slot[id] || (id.endsWith('t') ? trapsOn(f) < trapCap(f) : troops(f) < troopCap(f));
export const bricks = f => 4 + Math.floor((f.best || 1) / 4), brickLeft = f => bricks(f) - f.brick.reduce((a, b) => a + b, 0);
export const lvOf = (f, k) => f.lv[k] || 0, upCost = (f, k) => Math.round((TRAPS[k] ? 10 : 12) * 1.3 ** lvOf(f, k)), power = l => 1.07 ** l;
export const openKit = (f, k) => f.best >= (KIT[k] || TRAPS[k]).from;
export function upgrade(f, k) { const c = upCost(f, k); if (!openKit(f, k) || f.part < c || lvOf(f, k) >= 60) return 0; f.part -= c; f.lv[k] = lvOf(f, k) + 1; return c; }
export const nextRing = f => f.ring >= 3 ? null : { n: f.ring + 1, ...RING[f.ring], ok: f.best >= RING[f.ring].w && f.part >= RING[f.ring].part };
export function buildRing(f) { const n = nextRing(f); if (!n || !n.ok) return false; f.part -= n.part; f.ring++; return true; }
/** 놓기. 같은 개미는 한 자리에만 */
export function put(f, id, v) { const s = slots(f).find(q => q.id === id); if (!s || !s.open) return false; if (!v) { delete f.slot[id]; return true; } if (v.startsWith('a:') && !s.trap && Object.values(f.slot).includes(v)) { if (f.slot[id] === v) return true; for (const k in f.slot) if (f.slot[k] === v) delete f.slot[k]; f.slot[id] = v; return true; } if (!fits(f, id)) return false; if (v.startsWith('a:')) { if (s.trap || (ants(f) >= antCap(f) && !f.slot[id]?.startsWith('a:'))) return false; } else if (s.trap ? !TRAPS[v] || !openKit(f, v) : !KIT[v] || !openKit(f, v)) return false; f.slot[id] = v; return true; }
export function swap(f, a, b) { const S = slots(f), p = S.find(q => q.id === a), q = S.find(z => z.id === b); if (!p?.open || !q?.open || !!p.trap !== !!q.trap) return false; const t = f.slot[a]; if (f.slot[b]) f.slot[a] = f.slot[b]; else delete f.slot[a]; if (t) f.slot[b] = t; else delete f.slot[b]; return true; }
export function brick(f, s, d) { if (d > 0 ? brickLeft(f) < 1 : f.brick[s] < 1) return false; f.brick[s] += d > 0 ? 1 : -1; return true; }

// ── 파도: 같은 번호는 언제나 같은 구성. 다섯 파도가 한 묶음(공격로)이라 오는 쪽과 주력 적이 이어지고, 묶음 끝에 대장이 온다.
// 그래서 배치는 다섯 파도에 한 번만 손보면 된다.
export const blockOf = w => Math.floor((w - 1) / 5), blockStart = w => blockOf(w) * 5 + 1;
const themeOf = b => { const L = Object.keys(MOBS).filter(k => MOBS[k].from <= b * 5 + 5), f = L.filter(k => MOBS[k].from > b * 5); if (f.length) return f[f.length - 1]; let k = L[h32(b * 31 + 5) % L.length]; const p = b > 5 ? L[h32((b - 1) * 31 + 5) % L.length] : ''; if (k === p) k = L[(L.indexOf(k) + 3) % L.length]; return k; };
/** 한 묶음의 이름표: 주력 적과 오는 쪽(첫째가 주공) */
export function route(w0) {
  const w = loopW(w0), add = w0 - w, b = blockOf(w), ns = b < 3 ? b + 1 : b < 5 ? 3 : [4, 2, 3, 1, 3, 2][b % 6], first = h32(b * 7 + 3) % 4;
  return { b, from: b * 5 + 1 + add, to: b * 5 + 5 + add, theme: themeOf(b), main: first, sides: Array.from({ length: ns }, (_, i) => (first + (ns === 2 ? i * 2 : i)) % 4) };
}
export function plan(w0) {
  const w = loopW(w0), o = route(w0), open = Object.keys(MOBS).filter(k => MOBS[k].from <= w), fresh = open.find(k => w - MOBS[k].from < 2 && w > 1), theme = open.includes(o.theme) ? o.theme : open[h32(o.b * 31) % open.length], nk = Math.min(1 + Math.ceil(o.b / 2), 4, open.length), kinds = [theme];
  for (let i = 0; kinds.length < nk && i < 60; i++) { const k = open[h32(o.b * 31 + i * 7 + 11) % open.length]; if (!kinds.includes(k)) kinds.push(k); }
  const ns = o.sides.length, sides = o.sides, n = Math.min(44, 10 + Math.floor(w * .6)), list = Array.from({ length: n }, (_, i) => { const a = h32(w * 97 + i), c = h32(w * 53 + i); return { k: kinds.length < 2 || a % 100 < 52 ? theme : kinds[1 + (a >>> 8) % (kinds.length - 1)], s: ns < 2 || c % 100 < (ns === 2 ? 64 : 56) ? sides[0] : sides[1 + (c >>> 8) % (ns - 1)] }; }); if (fresh) for (let i = 0; i < 3; i++) list[i * 2].k = fresh;
  const boss = isBoss(w) ? { ...bossOf(w0), s: sides[0] } : null, bySide = SIDES.map((_, s) => { const m = {}; for (const q of list) if (q.s === s) m[q.k] = (m[q.k] || 0) + 1; return { s, m, n: Object.values(m).reduce((a, b) => a + b, 0), boss: boss && boss.s === s ? boss : null }; }); return { w: w0, list, kinds, sides, boss, bySide, fresh: fresh || '', theme, route: o };
}
/** 하루 30분쯤 하는 사람이 그 파도에 왔을 때의 망루·성벽 단계(골드 수입 모의 진행으로 어림한 값). 적의 힘은 여기에 맞춘다 */
const LV_AT = [[1, 1], [5, 14], [10, 30], [16, 42], [25, 55], [38, 67], [50, 80], [72, 100], [100, 124], [120, 144], [150, 170]];
export const usualLv = w => { const T = LV_AT, i = T.findIndex(q => q[0] >= w); if (i < 0) return 170 + (w - 150) * .8; if (!i) return 1; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (w - a[0]) / (b[0] - a[0]); };
/** 파도별 적 체력 합. 추천 배치로 싸우면 거의 비기는 값을 재서 고르게 다듬었다(tests/fort_sim.mjs). 150 다음은 같은 구성이 더 세게 돌아온다 */
const HP_AT = [1800, 2870, 5200, 13700, 5070, 12300, 15200, 16400, 17700, 18000, 19600, 32900, 31800, 58500, 10600, 36900, 32500, 40700, 48800, 22800, 54200, 109000, 112000, 129000, 38200, 59100, 124000, 93500, 141000, 96300, 145000, 143000, 174000, 182000, 49300, 129000, 109000, 210000, 140000, 82600, 198000, 107000, 99400, 192000, 89500, 230000, 219000, 229000, 246000, 243000, 162000, 121000, 213000, 212000, 76300, 195000, 200000, 215000, 192000, 125000, 202000, 290000, 213000, 234000, 257000, 486000, 379000, 326000, 333000, 338000, 509000, 273000, 428000, 559000, 206000, 323000, 444000, 523000, 386000, 282000, 413000, 558000, 559000, 720000, 391000, 762000, 574000, 581000, 775000, 476000, 639000, 253000, 703000, 610000, 286000, 821000, 946000, 942000, 850000, 521000, 458000, 336000, 451000, 448000, 587000, 1630000, 1580000, 1590000, 1810000, 1270000, 949000, 1170000, 868000, 689000, 509000, 1810000, 1780000, 2220000, 2030000, 1070000, 1960000, 1600000, 1280000, 918000, 1090000, 1830000, 1850000, 2220000, 2300000, 1350000, 1610000, 1360000, 1750000, 1980000, 789000, 4820000, 3840000, 4530000, 4820000, 1750000, 3330000, 1380000, 3310000, 3010000, 2000000, 2720000, 3070000, 2150000, 3080000, 2250000];
export const loopW = w => w <= 150 ? w : 51 + (w - 51) % 100;
/** 첫 며칠은 방을 덜 키운 사람도 막을 수 있게 덜어 준다(32파도부터는 그대로) */
export const EASY = w => w === 15 ? .34 : w <= 2 ? .72 : w <= 14 ? .55 : Math.min(1, .55 + .45 * (w - 14) / 18);
export const waveHp = w => EASY(w) * (HP_AT[loopW(w) - 1] || 1000 * 1.05 ** w) * 1.021 ** Math.min(3e4, w - loopW(w));
/** 적 한 마리의 1초 공격. 보통 성벽을 여남은 마리가 십여 초에 무너뜨린다 */
export const hitOf = w => Math.sqrt(EASY(w)) * (1 + .08 * (usualLv(w) - 1)) * (1 + .09 * (4 + Math.floor(w / 4))) * .85;
export const wallHp = (f, wall, s, r) => 100 * wall * (1 + .25 * (f.brick[s] || 0)) * (r === 0 ? 1 : .85);

/** 전투 준비. ctx = { atk, wall, ants:{id:{role,g,s}} } */
export const DRILL = .62, cheerOf = f => { const n = f.fail || 0; return n <= 8 ? n * .03 : Math.min(.6, .24 + (n - 8) * .02); };
/** 연습을 건너뛰고 바로 도전 */
export function retry(f) { f.hold = 0; return f.w; }
export function fight(f, ctx, w = f.w) {
  const drill = w === f.w && f.hold > 0, ease = (drill ? DRILL : 1) * (w === f.w ? 1 - cheerOf(f) : 1), p = plan(w), hpSum = p.list.reduce((a, q) => a + MOBS[q.k].hp, 0), unit = waveHp(w) * ease * (p.boss ? .62 : 1) / hpSum, gap = Math.max(.16, 13 / p.list.length);
  const queue = p.list.map((q, i) => ({ k: q.k, s: q.s, at: .4 + i * gap, hp: unit * MOBS[q.k].hp })); if (p.boss) queue.push({ k: 'boss', b: p.boss, s: p.boss.s, at: 5, hp: waveHp(w) * ease * .75 * p.boss.hp }); queue.sort((a, b) => a.at - b.at);
  const T = slots(f).filter(s => s.open && f.slot[s.id]).map(s => { const v = f.slot[s.id], base = { id: s.id, v, s: s.s, r: s.r, x: s.x, y: s.y, cd: .2 + s.s * .1, off: 0 }; if (s.trap) return { ...base, trap: v, pw: power(lvOf(f, v)) }; if (v.startsWith('a:')) { const a = ctx.ants?.[v.slice(2)]; if (!a) return null; const d = DUTY[a.role] || DUTY.cut; return { ...base, ant: v.slice(2), d, pw: antPower(a) }; } return { ...base, d: KIT[v], pw: power(lvOf(f, v)) }; }).filter(Boolean);
  const wall = []; for (let r = 0; r < f.ring; r++) wall.push([0, 1, 2, 3].map(s => { const h = wallHp(f, ctx.wall, s, r); return { hp: h, max: h, up: true }; }));
  return { v: FT_V, wave: w, drill, cheer: w === f.w ? cheerOf(f) : 0, plan: p, boss: !!p.boss, t: 0, queue, mobs: [], T, wall, ring: f.ring, keep: KEEP_HP, atk: ctx.atk, hit: hitOf(w), id: 0, total: queue.length, killed: 0, done: false, win: false, rest: 0, focus: { s: -1, t: 0 }, cd: { focus: 0, bolt: 0, fix: 0 }, by: {}, lost: [0, 0, 0, 0], auto: !!f.auto, coin: T.reduce((a, q) => a + (q.d?.part || 0), 0) };
}
export const antPower = a => (1 + .22 * (a.g || 0)) * (1 + .12 * (a.s || 0));
/** 방장도 이용자도 같은 규칙: 명령 셋. 버튼을 누르면 가장 급한 쪽(또는 고른 쪽)에 쓴다 */
export const CMD = { focus: { n: '집중 사격', cd: 14, t: '그쪽과 양옆 탑이 5초 동안 두 배로 쏴요' }, bolt: { n: '벼락', cd: 18, t: '그쪽 적 모두에게 큰 피해' }, fix: { n: '긴급 수리', cd: 22, t: '그쪽 성벽을 40% 고쳐요' } };
export function hot(r) { const q = [0, 0, 0, 0]; for (const m of r.mobs) { const d = Math.hypot(m.x, m.y); q[m.s] += (m.b ? 6 : 1) * (1.6 - Math.min(1.5, d / FIELD)); } for (let s = 0; s < 4; s++) { const W = r.wall.map(a => a[s]); q[s] *= 1 + W.reduce((a, x) => a + (1 - x.hp / x.max), 0); } return q.indexOf(Math.max(...q)); }
export function command(r, k, side = -1, tap = true) {
  if (tap && r.teach === k) r.cd[k] = 0;   // 길잡이가 이 명령을 가르치는 중에는 늘 바로 쓸 수 있다
  if (!CMD[k] || r.cd[k] > 0 || r.done || r.rest > 0) return null; const s = side >= 0 ? side : hot(r), ev = [{ type: 'cmd', k, s, tap }];
  if (k === 'focus') r.focus = { s, t: tap ? 5 : 3 };
  else if (k === 'bolt') { let L = r.mobs.filter(m => m.s === s && !m.under); if (!L.length && tap && r.mobs.length) { ev[0].s = hot(r); L = r.mobs.filter(m => m.s === ev[0].s && !m.under); } if (!L.length && r.teach !== k) return null; for (const m of L.slice()) hurt(r, m, r.atk * (tap ? 5 : 3), 'bolt', ev, 1); }
  else { const L = r.wall.map(a => a[s]).filter(x => x.hp < x.max && x.hp > 0); if (!L.length && r.keep >= KEEP_HP) return null; for (const x of L) x.hp = Math.min(x.max, x.hp + x.max * (tap ? .4 : .25)); r.keep = Math.min(KEEP_HP, r.keep + (tap ? 8 : 4)); }
  r.cd[k] = CMD[k].cd * (tap || k === 'bolt' ? 1 : 1.35); return ev;
}
function hurt(r, m, n, by, ev, pierce) {
  if (m.hp <= 0) return; if (m.armor && !pierce) n *= 1 - m.armor; if (m.slow > 0) n *= 1.2; m.hp -= n; const real = Math.max(0, n + Math.min(0, m.hp)); r.by[by] = (r.by[by] || 0) + real; m.hurt = .12;
  if (m.hp <= 0) { const i = r.mobs.indexOf(m); if (i >= 0) r.mobs.splice(i, 1); r.killed++; ev.push({ type: 'kill', id: m.id, x: m.x, y: m.y, k: m.k, boss: !!m.b }); if (m.k === 'slime' && !m.mini) for (const d of [-1, 1]) { r.total++; r.mobs.push({ ...m, id: ++r.id, mini: 1, hp: m.max * .3, max: m.max * .3, x: m.x + d * 9, y: m.y + d * 6, hurt: 0 }); } }
}
/** 이 적이 지금 부딪히는 성벽(바깥부터). 없으면 -1 → 성 한가운데로 */
const wallAt = (r, m) => { for (let i = r.ring - 1; i >= 0; i--) { if (r.wall[i][m.s].hp > 0) return i; } return -1; };
/** 이 탑이 이 적을 겨눌 수 있는지: 같은 쪽, 옆쪽(aid), 또는 첫째 성벽 안까지 들어온 옆쪽 적 */
const sees = (t, m) => m.s === t.s || ((m.s - t.s + 4) % 4 !== 2 && (t.d.aid || (t.r === 0 && Math.hypot(m.x, m.y) < RAD[0])));
export function step(r, rng = Math.random) {
  if (r.done) return []; const ev = [], dt = TICK; r.t += dt; for (const k in r.cd) r.cd[k] = Math.max(0, r.cd[k] - dt); if (r.focus.t > 0) r.focus.t -= dt;
  if (r.rest > 0) { r.rest -= dt; if (r.rest <= 0) { r.done = true; ev.push({ type: 'end', win: r.win }); } return ev; }
  while (r.queue.length && r.queue[0].at <= r.t) { const q = r.queue.shift(), d = q.b || MOBS[q.k], a = SIDE_A[q.s] + (rng() - .5) * 1.1, R = FIELD + rng() * 30; const m = { id: ++r.id, k: q.k, b: q.b ? q.b.k : '', s: q.s, a, x: Math.cos(a) * R, y: Math.sin(a) * R, hp: q.hp, max: q.hp, sp: d.sp * 46 * (.93 + rng() * .14), hit: (d.hit || 5) * (d.slam || 1), air: d.air || 0, armor: d.armor || 0, dodge: d.dodge || 0, shoot: d.shoot || 0, dig: d.dig || 0, under: !!d.dig, slow: 0, seen: 0, cd: .5, sk: 4, hurt: 0, quick: d.quick || 0 }; r.mobs.push(m); ev.push({ type: 'spawn', id: m.id, k: m.k, boss: !!m.b }); }
  // 적 움직임. 30초가 지나면 점점 사나워져서 끝나지 않는 싸움이 없다
  const rage = r.t > RAGE ? 1 + (r.t - RAGE) * .1 + (r.t - RAGE) ** 2 * .006 : 1;
  for (const m of r.mobs.slice()) {
    if (m.hp <= 0) continue; m.hurt = Math.max(0, m.hurt - dt); m.seen = Math.max(0, m.seen - dt); m.slow = Math.max(0, m.slow - dt); const d = Math.hypot(m.x, m.y); let v = m.sp * (m.slow > 0 ? .55 : 1);
    for (const t of r.T) if (t.trap && !m.air && Math.hypot(t.x - m.x, t.y - m.y) < (t.trap === 'net' ? 74 : 62)) { if (t.trap === 'mud') v *= m.b ? .75 : .5; else if (t.trap === 'net') { m.under = false; m.dig = 0; m.seen = 4; } if (t.trap === 'spike' && !m.under) hurt(r, m, r.atk * .55 * t.pw * dt, 'spike', ev, 0); } if (m.hp <= 0) continue;
    if (m.b === 'king' || m.b === 'margin') { m.sk -= dt; if (m.sk <= 0) { m.sk = m.b === 'king' ? 6 : 5; if (m.b === 'king') { for (let i = 0; i < 2; i++) { r.total++; const h = m.max * .035; r.mobs.push({ ...m, id: ++r.id, k: 'cub', b: '', hp: h, max: h, sp: 46, hit: 1, armor: 0, air: 0, x: m.x + (i ? 16 : -16), y: m.y + 10, sk: 9, hurt: 0 }); } } else for (const q of r.mobs) if (q !== m && Math.hypot(q.x - m.x, q.y - m.y) < 110) q.hp = Math.min(q.max, q.hp + q.max * .18); ev.push({ type: 'boss', k: m.b, x: m.x, y: m.y }); } }
    const w = m.air ? -1 : m.dig ? (r.wall[0][m.s].hp > 0 ? 0 : -1) : wallAt(r, m), stop = w >= 0 ? RAD[w] + 13 : KEEP_R;
    if (m.dig && d < RAD[0] + 34) m.under = false;
    const reach = m.shoot && w >= 0 ? m.shoot : 0;
    if (d > stop + reach) { const go = Math.min(v * dt, d - stop - reach + .01); m.x -= m.x / d * go; m.y -= m.y / d * go; continue; }
    m.cd -= dt * (m.slow > 0 ? .62 : 1); if (m.cd > 0) continue; m.cd = 1; const n = r.hit * m.hit * rage;
    if (w >= 0) { const W = r.wall[w][m.s]; W.hp = Math.max(0, W.hp - n); r.lost[m.s] += n; if (reach) ev.push({ type: 'shell', x: m.x, y: m.y, s: m.s, r: w }); if (!W.hp && W.up) { W.up = false; ev.push({ type: 'break', s: m.s, r: w }); for (const t of r.T) if (!t.trap && t.s === m.s && t.r === w) t.off = 1; } }
    else { r.keep = Math.max(0, r.keep - 3 * m.hit * rage); ev.push({ type: 'keep', s: m.s }); }
  }
  if (r.keep <= 0) { r.win = false; r.rest = 1.6; r.queue = []; ev.push({ type: 'lose' }); return ev; }
  // 탑과 개미는 자기 쪽만 지킨다(aid 가 있으면 옆쪽도 약하게). 성 한가운데는 대장이 사방을 지킨다
  if (!r.lead) r.lead = { id: 'lead', v: 'lead', s: -1, x: 0, y: 0, cd: 0, off: 0, pw: 1, d: { dps: 1.1, cd: .5, r: 135 + (r.ring - 1) * 50, air: 1 } };
  for (const t of [r.lead, ...r.T]) {
    if (t.trap || t.off) continue; const D = t.d, near = r.focus.t > 0 && (t.s < 0 || t.s === r.focus.s || (t.s + 1) % 4 === r.focus.s || (t.s + 3) % 4 === r.focus.s); t.cd -= dt * (near ? 2 : 1); if (t.cd > 0) continue;
    if (D.mend) { for (let i = 0; i < r.ring; i++) for (const o of t.s < 0 ? [0, 1, 2, 3] : [0, 1, 3]) { const W = r.wall[i][(Math.max(0, t.s) + o) % 4];   // 가운데 선 회복형(용병)은 네 벽을 모두 고친다
      if (W.hp > 0) W.hp = Math.min(W.max, W.hp + W.max * D.mend * t.pw ** .5 * D.cd * (o || t.s < 0 ? .5 : 1)); } if (!D.dps) { t.cd += D.cd; continue; } }
    let best = null, bd = 1e9; for (const m of r.mobs) { if (m.under || (m.air && !D.air) || (t.s >= 0 && !sees(t, m))) continue; const q = Math.hypot(m.x - t.x, m.y - t.y); if (q > D.r || (D.min && q < D.min)) continue; const c = Math.hypot(m.x, m.y) + (t.s >= 0 && m.s !== t.s ? 500 : 0) - (m.b ? 20 : 0) - (m.air && D.air ? 60 : 0) - (D.pierce && m.armor ? 40 : 0); if (c < bd) { bd = c; best = m; } } if (!best) { t.cd = 0; continue; }
    t.cd = D.cd; const n = r.atk * D.dps * D.cd * t.pw * (t.s >= 0 && best.s !== t.s ? .5 : 1), one = (m, x) => { if (m.dodge && !(m.slow > 0) && !(m.seen > 0) && rng() < m.dodge) { ev.push({ type: 'miss', x: m.x, y: m.y }); return; } if (D.slow) m.slow = Math.max(m.slow, m.b ? D.slow * .4 : D.slow); hurt(r, m, x, t.v, ev, D.pierce); }; ev.push({ type: 'shot', from: t.id, v: t.v, x: t.x, y: t.y, to: best.id, tx: best.x, ty: best.y, sp: D.splash || 0 });
    if (D.chain) { const L = [best]; while (L.length < D.chain) { const a = L[L.length - 1], q = r.mobs.filter(m => !L.includes(m) && !m.under && Math.hypot(m.x - a.x, m.y - a.y) < 80)[0]; if (!q) break; L.push(q); } ev[ev.length - 1].pts = L.map(m => [m.x, m.y]); L.forEach((m, i) => one(m, n * (1 - i * .12))); }
    else if (D.splash) { for (const m of r.mobs.filter(m => !m.under && (!m.air || D.air) && Math.hypot(m.x - best.x, m.y - best.y) < D.splash)) one(m, n * (m === best ? 1 : .7) * (m.quick && !(m.slow > 0) && !D.slow ? m.quick : 1)); }
    else if (D.line) { const L = Math.hypot(best.x - t.x, best.y - t.y) || 1, ux = (best.x - t.x) / L, uy = (best.y - t.y) / L; for (const m of r.mobs.filter(m => { const px = m.x - t.x, py = m.y - t.y, al = px * ux + py * uy; return !m.under && al > 0 && al < D.r && Math.abs(px * uy - py * ux) < 16; })) one(m, n * (m === best ? 1 : .7)); }
    else one(best, n);
  }
  // 손대지 않아도 부관이 약하게 도와준다
  r.idle = r.cd.bolt > 0 ? 0 : (r.idle || 0) + dt;   // 벼락이 찬 뒤 8초는 사람이 누를 틈을 준다
  if (r.auto && r.mobs.length) { const s = hot(r), W = r.wall[r.ring - 1][s]; let e = null; if (W.hp > 0 && W.hp < W.max * .4) e = command(r, 'fix', s, false); if (!e && r.mobs.filter(m => m.s === s).length > 5) e = (r.teach !== 'bolt' && r.idle > 8 && command(r, 'bolt', s, false)) || command(r, 'focus', s, false); if (e) ev.push(...e); }
  if (!r.queue.length && !r.mobs.length && !r.rest) { r.win = true; r.rest = 1.2; ev.push({ type: 'win' }); } return ev;
}
/** 부품: 처음 막은 파도에서 많이, 연습이나 다시 막기는 조금 */
export const partOf = (w, first) => first ? Math.round((6 + w * .9) * (isBoss(w) ? 2.5 : 1)) : Math.max(1, Math.round((6 + w * .9) * .12));
/** 결과 정산. 지면 파도 번호는 그대로 두고, 같은 적이 약하게 오는 연습을 몇 번 한 뒤 다시 도전한다. 질 때마다 다음 도전의 적이 3%쯤씩(최대 60%) 약해진다 */
export function settle(f, r) {
  const mul = 1 + Math.min(.4, r.coin || 0);
  if (r.win && r.drill) { const part = Math.max(1, Math.round(partOf(r.wave, false) * mul)); f.part += part; f.win++; f.hold = Math.max(0, f.hold - 1); return { win: true, part, first: false, boss: false, drill: true }; }
  if (r.win) { const first = r.wave > (f.got || 0), part = Math.round(partOf(r.wave, first) * mul); f.part += part; f.win++; if (first) { f.got = r.wave; f.fail = 0; } f.hold = 0; f.w = r.wave + 1; f.best = Math.max(f.best, f.w); return { win: true, part, first, boss: isBoss(r.wave) }; }
  const part = Math.floor(partOf(r.wave, false) * r.killed / Math.max(1, r.total)); f.part += part; f.fail = Math.min(99, (f.fail || 0) + 1); f.hold = Math.min(8, 2 + f.fail); return { win: false, part, first: false, boss: false, why: advice(f, r) };
}
/** 졌을 때 무엇을 바꾸면 좋은지 한 줄: [글, 바꿀 것]. 가장 많이 맞은 쪽을 본다 */
export function advice(f, r) {
  const s = r.lost.some(x => x > 0) ? r.lost.indexOf(Math.max(...r.lost)) : r.plan.sides[0], L = r.T.filter(t => !t.trap && t.s === s), left = {}, S = SIDES[s] + '쪽'; for (const m of r.mobs) left[m.b || m.k] = (left[m.b || m.k] || 0) + 1; for (const k in r.plan.bySide[s].m) left[k] = left[k] || 0;
  const trap = r.T.some(t => t.trap === 'net' && t.s === s), slow = L.some(t => t.d.slow), n = k => left[k] || 0;
  if (L.length < Math.max(2, troops(f) * .3)) return [S + '으로 가장 많이 왔는데 지키는 수가 ' + L.length + '뿐이에요. 그쪽으로 옮겨 보세요', 's' + s];
  if ((n('bat') || n('short')) && L.filter(t => t.d.air).length < 2) return ['하늘로 온 적을 못 막았어요. ' + S + '에 석궁 탑이나 번개 탑을 세워 보세요', 'bow'];
  if (n('ghost') && !slow && !trap) return ['유령이 계속 피했어요. ' + S + '에 얼음 탑이나 방울 그물이 필요해요', 'frost']; if (n('mole') && !trap && openKit(f, 'net')) return ['두더지가 성벽 밑으로 들어왔어요. ' + S + '에 방울 그물을 깔아 보세요', 'net'];
  if ((n('tank') || n('rate')) && L.filter(t => t.d.pierce).length < 2) return ['갑옷을 못 뚫었어요. ' + S + '에 대포나 폭발·창 개미를 두세요', 'cannon'];
  if (f.brick[s] < bricks(f) * .4) return [S + ' 성벽이 먼저 무너졌어요. 벽돌을 그쪽으로 옮겨 보세요', 's' + s]; return ['조금 모자랐어요. 부품으로 ' + S + ' 탑을 강화하고 다시 도전해요', 'up'];
}
/** 이 무기가 이 적에게 얼마나 통하는지(0~). slow = 그쪽에 느리게 하는 것이 있는지, net = 방울 그물이 있는지 */
export function effect(D, k, slow = false, net = false) {
  const m = MOBS[k] || BOSS.find(b => b.k === k); if (!m || !D.dps) return 0; if (m.air && !D.air) return 0; let e = D.dps * (slow ? 1.2 : 1); const big = !MOBS[k];
  if (m.armor && !D.pierce) e *= 1 - m.armor; if (m.dodge && !slow && !D.slow && !net) e *= 1 - m.dodge; if (m.quick && D.splash && !D.slow && !slow) e *= m.quick; if (!big) e *= D.splash ? 1.9 : D.chain ? 2.3 : D.line ? 1.7 : 1;
  if (m.shoot && D.r < 130) e *= .15; if (m.dig && !net) e *= D.r < 100 ? .9 : .5; if (k === 'bat' && D.r < 100) e *= .3; if (D.r < 100 && !m.dodge && !m.dig) e *= .7; return e;
}
/** 그쪽에 오는 적의 비중 { 종류: 몫 }. 묶음의 대장까지 미리 본다 */
export function need(w) { const p = plan(w), q = plan(route(w).to), L = SIDES.map(() => ({})); let sum = 0; for (const [P, x] of [[p, 1], [q, .7]]) for (const m of P.list) { const v = MOBS[m.k].hp * x; L[m.s][m.k] = (L[m.s][m.k] || 0) + v; sum += v; } const b = q.boss, v = sum * .3 * b.hp * (b.air ? 1.8 : 1); L[b.s][b.k] = (L[b.s][b.k] || 0) + v; return L.map(o => { for (const k in o) o[k] /= sum + v; return o; }); }
/** 추천 배치: 이번 묶음에 오는 쪽과 적을 보고 고른다. own = [{id, role, g, s}]. 웬만큼 좋지만 최고는 아니다(사거리 겹침·명령·수리 시점은 사람이 더 잘 본다) */
export function suggest(f, own = [], w = f.w) {
  const N = need(w), S = slots(f).filter(s => s.open), out = {}, acc = SIDES.map(() => ({})), kits = Object.keys(KIT).filter(k => openKit(f, k)), traps = Object.keys(TRAPS).filter(k => openKit(f, k)), wt = N.map(o => Object.values(o).reduce((a, b) => a + b, 0));
  const has = (s, q) => q === 'slow' ? !!acc[s].slow : acc[s].net, ants = own.slice().sort((a, b) => antPower(b) - antPower(a)).slice(0, 14); let crew = antCap(f);
  for (const s of S.filter(x => x.trap).sort((a, b) => wt[b.s] - wt[a.s]).slice(0, trapCap(f))) { const o = N[s.s], v = { net: (o.mole || 0) * 1.6 + (o.ghost || 0) * 1.2, mud: (o.fox || 0) * 1.3 + (o.tank || 0) * .7 + .06, spike: (o.cub || 0) + (o.slime || 0) + (o.fox || 0) * .4 }; const k = traps.sort((a, b) => v[b] - v[a])[0]; out[s.id] = k; if (k === 'net') acc[s.s].net = 1; }
  const gain = (s, D, pw) => { let g = 0; const o = N[s]; for (const k in o) { const e = effect(D, k, has(s, 'slow'), has(s, 'net')) * pw, a = acc[s][k] || 0; g += o[k] * (Math.log(a + e + .25) - Math.log(a + .25)); } if (D.slow && !acc[s].slow) g += wt[s] * .28 + ((o.ghost || 0) + (o.fox || 0)) * .5; if (D.mend) g += (acc[s].mend ? .05 : 1) * (wt[s] * .14 + ((o.king || 0) + (o.rate || 0) + (o.cub || 0) + (o.tank || 0) + (o.robot || 0) * .6) * .5) * (D.mend > .02 ? .8 : .5); if (D.aid) for (const q of [1, 3]) { const z = (s + q) % 4, w2 = N[z]; for (const k in w2) { const e = effect(D, k, has(z, 'slow'), has(z, 'net')) * pw * .3, a = acc[z][k] || 0; g += w2[k] * (Math.log(a + e + .25) - Math.log(a + .25)); } } return g; };
  let left = S.filter(x => !x.trap).sort((a, b) => b.r - a.r || a.i - b.i), room = troopCap(f); while (left.length && room-- > 0) { let best = null; for (const s of ['0', '1', '2', '3'].map(q => left.find(x => x.s === +q)).filter(Boolean)) { for (const k of kits) { const g = gain(s.s, KIT[k], power(lvOf(f, k))); if (!best || g > best.g) best = { g, s, v: k, D: KIT[k], pw: power(lvOf(f, k)) }; } if (crew > 0) for (const a of ants) { const D = DUTY[a.role] || DUTY.cut, pw = antPower(a), g = gain(s.s, D, pw); if (g > best.g) best = { g, s, v: 'a:' + a.id, D, pw, a }; } }
    const { s, D, pw } = best; out[s.id] = best.v; if (best.a) crew--, ants.splice(ants.indexOf(best.a), 1); for (const k in N[s.s]) acc[s.s][k] = (acc[s.s][k] || 0) + effect(D, k, has(s.s, 'slow'), has(s.s, 'net')) * pw; if (D.aid) for (const q of [1, 3]) { const z = (s.s + q) % 4; for (const k in N[z]) acc[z][k] = (acc[z][k] || 0) + effect(D, k) * pw * .3; } if (D.slow) acc[s.s].slow = 1; if (D.mend) acc[s.s].mend = 1; left = left.filter(x => x !== s); }
  const B = bricks(f), br = wt.map(x => Math.floor(B * x)); let rest = B - br.reduce((a, b) => a + b, 0); const o = [0, 1, 2, 3].sort((a, b) => wt[b] - wt[a]); for (let i = 0; rest > 0; i++, rest--) br[o[i % 4]]++; return { slot: out, brick: br };
}
