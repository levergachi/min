// 성 대전의 길 모양. 길마다 생김새(pts)와 지형 효과가 다르다. 자리(zone)는 길 위의 0(내 성)~1(상대) 사이. 숫자와 글만 두고, 쓰는 곳은 duel.js 의 step, 그리는 곳은 src/merge/duel.js.
// spd 걸음 · far 쏘는 부대의 힘 · all 모두의 힘 · area 한꺼번에 때리는 공격 · kb 밀려나는 거리 · hide 멀리서 쏠 수 없는 자리
export const ROAD = {
  line: { n: '곧은 길', t: '숨을 곳 없는 곧은 길이에요', h: '앞줄과 뒷줄을 고르게 보내면 돼요.', pts: [[0, 0], [1, 1]], z: [] },
  hill: { n: '언덕길', t: '언덕 꼭대기에 선 쪽이 35% 세게 때려요', h: '초반에 싼 부대로 꼭대기부터 잡고, 빼앗기면 모아서 되찾아요.', pts: [[0, 0], [.2, .1], [.36, .62], [.5, .86], [.64, .72], [.82, .7], [1, 1]], z: [[.38, .62]], all: 1.35 },
  zig: { n: '지그재그 산길', t: '모퉁이에 선 쏘는 부대가 40% 세게 쏴요', h: '활과 총, 번개 부대를 모퉁이에 세우고 방패로 그 앞을 막아요.', pts: [[0, 0], [.45, .0], [.9, .06], [1.03, .2], [.84, .36], [.5, .42], [.14, .48], [-.02, .62], [.14, .8], [.5, .9], [1, 1]], z: [[.25, .4], [.6, .75]], far: 1.4 },
  wave: { n: '굽이치는 냇물', t: '물이 흐르는 곳에서는 걸음이 느려져요. 하늘은 그대로예요', h: '물속에서 느려진 적을 멀리서 쏴요. 우리 부대는 돌격으로 한 번에 건너요.', pts: [[0, 0], [.14, .3], [.28, .34], [.42, .16], [.56, .3], [.7, .72], [.84, .78], [1, 1]], z: [[.28, .44], [.62, .76]], spd: .58 },
  bridge: { n: '외나무다리', t: '다리 위에서는 한꺼번에 때리는 공격이 1.6배 아파요', h: '폭발과 얼음, 번개처럼 여럿을 때리는 부대를 넣고, 다리 위에 우리 부대를 뭉쳐 두지 말아요.', pts: [[0, 0], [.22, .34], [.38, .46], [.62, .54], [.78, .66], [1, 1]], z: [[.33, .67]], area: 1.6 },
  ice: { n: '미끄러운 빙판', t: '얼음 위에서는 빨라지고, 맞으면 두 배로 밀려나요', h: '빨리 끝내기 좋아요. 대신 무거운 방패를 섞어 밀리지 않게 해요.', pts: [[0, 0], [.5, .04], [.84, .16], [.9, .34], [.6, .5], [.22, .58], [.12, .76], [.44, .92], [1, 1]], z: [[.2, .82]], spd: 1.45, kb: 2 },
  cave: { n: '어두운 굴', t: '굴 안에 있는 적은 멀리서 쏠 수 없어요', h: '병정, 칼, 망치처럼 붙어 싸우는 부대가 굴 안을 맡아요. 벼락과 필살기는 굴에도 닿아요.', pts: [[0, 0], [.26, .04], [.5, .2], [.68, .56], [.82, .82], [1, 1]], z: [[.36, .62]], hide: 1 }
};
export const RK = Object.keys(ROAD);
const MAP = ('line,hill,zig,wave,bridge,zig,hill,wave,zig,bridge,cave,zig,hill,wave,zig,wave,bridge,zig,hill,cave,zig,ice,wave,bridge,hill,cave,zig,ice,wave,zig,' + 'hill,bridge,zig,cave,wave,ice,zig,hill,bridge,zig,wave,cave,ice,zig,hill,bridge,zig,cave,ice,zig').split(',');
export const roadOf = w => MAP[Math.min(50, Math.max(1, Math.floor(w) || 1)) - 1];
/** 길을 고르게 나눈 점들: 부드러운 곡선으로 잇고 길이를 재서, u 만큼 갔을 때의 자리와 방향을 돌려준다 */
const LINES = {};
export function lineOf(k) {
  if (LINES[k]) return LINES[k]; const A = ROAD[k].pts, Q = i => A[Math.min(A.length - 1, Math.max(0, i))], P = []; for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < 14; j++) { const t = j / 14, a = Q(i - 1), b = Q(i), c = Q(i + 1), d = Q(i + 2), f = n => .5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3); P.push(A.length < 3 ? [b[0] + (c[0] - b[0]) * t, b[1] + (c[1] - b[1]) * t] : [f(0), f(1)]); } P.push(A.at(-1));
  let s = 0; const L = [0]; for (let i = 1; i < P.length; i++) L.push(s += Math.hypot(P[i][0] - P[i - 1][0], (P[i][1] - P[i - 1][1]) * .5)); return LINES[k] = { P, L: L.map(q => q / s) };
}
/** u(0~1, 밖으로 나가면 곧게 이어진다) → [가로, 세로, 가로 방향, 세로 방향] */
export function spot(k, u) {
  const { P, L } = lineOf(k), n = L.length; let i = 1; if (u >= 1) i = n - 1; else if (u > 0) { let a = 1, b = n - 1; while (a < b) { const m = (a + b) >> 1; L[m] >= u ? b = m : a = m + 1; } i = a; }
  const p = P[i - 1], q = P[i], t = (u - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]); return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, q[0] - p[0], q[1] - p[1]];
}
