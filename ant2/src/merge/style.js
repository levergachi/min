// 내 모습: 단계가 오르면 개미에서 기사·마법사·용으로 변신한다. 꾸미기는 겉모습만 바꾸고 세기는 그대로다.
// 순서가 저장 번호다. 고치거나 끼워 넣지 말고 맨 뒤에만 덧붙인다. 각설탕은 게임 안에서만 얻는다(결제 없음).
/** [여는 단계, 이름, 종족, 색번호(skins.js PAL), 모양번호, 꾸밈 등급, 떠다니는 조각] */
export const FORMS = [
  [1, '동전주 개미', '', 0, 0, 0, 0], [2, '망토 개미', '', 0, 1, 0, 0], [4, '강철 기사', 'knight', 1, 0, 3, 2], [7, '별빛 마법사', 'mage', 4, 4, 3, 2], [11, '은빛 늑대왕', 'wolf', 5, 1, 4, 0], [16, '번개 메카', 'mech', 2, 5, 4, 5],
  [23, '붉은 와이번', 'wyvern', 1, 1, 4, 3], [32, '황금 불사조', 'phoenix', 6, 1, 5, 3], [44, '흑요석 드래곤', 'dragon', 20, 7, 5, 4], [60, '깊은 바다 용왕', 'seaking', 7, 1, 5, 0], [80, '하늘 청룡', 'loong', 2, 0, 6, 5], [110, '별을 삼킨 신룡', 'loong', 4, 3, 6, 2]
];
const back = 'angel:천사 날개 bat:박쥐 날개 fly:나비 날개 flame:불꽃 날개 jet:추진기 ray:햇살 tails:꼬리 깃 banner:깃발 gear:톱니 leaf:잎사귀 orbit:행성 고리'.split(/ (?=[a-z]+:)/).map(q => q.split(':'));
export const BACKS = ['', ...back.map(q => q[0])];
/** 갈래마다 [이름, 물건 이름들(0번은 기본), 값(각설탕), 처음부터 있는 개수] */
export const KINDS = {
  c: ['색', ['기본 색', '숲 초록', '불꽃 빨강', '바다 파랑', '노을 주황', '밤 보라', '은회색', '황금', '남색', '분홍', '민트', '먹색', '진주', '흙빛', '하늘', '자두', '청록', '레몬', '구리', '얼음', '흑요석', '연두', '라벤더', '산호', '제비꽃', '초콜릿', '모래'], 80, 6],
  e: ['떠다니는 것', ['기본', '보석', '동전', '별', '불꽃', '봉차트', '상승 화살'], 150, 1],
  b: ['등', ['기본', ...back.map(q => q[1])], 250, 0],
  m: ['이마 무늬', ['없음', '보석', '별', '점'], 100, 0],
  t: ['발자취', ['없음', '별가루', '동전', '불꽃', '무지개', '꽃잎'], 300, 0]
};
export const KEYS = Object.keys(KINDS);
const C = '0123456789abcdefghijklmnopqrstuvwxyz';
export const freshSty = () => ({ f: -1, c: 0, e: 0, b: 0, m: 0, t: 0, s: 0, o: '' });
export const formTop = stage => { let i = 0; FORMS.forEach((q, k) => { if (stage >= q[0]) i = k; }); return i; };
/** o 에는 산 물건을 두 글자씩(갈래+번호) 적는다 */
export const has = (sty, k, i) => i <= KINDS[k][3] || (sty.o.match(/../g) || []).includes(k + C[i]);
export function fixSty(o) {
  const f = freshSty(); if (!o || typeof o !== 'object') return f; const n = (v, a, b) => Number.isFinite(+v) ? Math.min(b, Math.max(a, Math.trunc(+v))) : a;
  f.f = n(o.f ?? -1, -1, FORMS.length - 1); f.s = n(o.s, 0, FORMS.length - 1); f.o = [...new Set(String(o.o || '').match(/../g) || [])].filter(q => KINDS[q[0]] && C.indexOf(q[1]) > 0 && C.indexOf(q[1]) < KINDS[q[0]][1].length).join('');
  for (const k of KEYS) { f[k] = n(o[k], 0, KINDS[k][1].length - 1); if (!has(f, k, f[k])) f[k] = 0; } return f;
}
export const formOf = (sty, stage) => sty.f >= 0 && sty.f <= formTop(stage) ? sty.f : formTop(stage);
/** 사기: 각설탕이 모자라거나 이미 있으면 아무것도 바뀌지 않는다 */
export function buySty(sty, k, i, sugar) { const q = KINDS[k]; if (!q || !(i > 0 && i < q[1].length) || has(sty, k, i) || sugar < q[2]) return -1; sty.o += k + C[i]; sty[k] = i; return q[2]; }
/** 초보 선물: 앞 단계를 처음 깰 때마다 꾸미기 하나. [깬 단계, 갈래, 번호] */
export const GIFTS = [[1, 't', 1], [2, 'c', 7], [3, 'e', 3], [4, 'b', 3], [5, 'm', 1], [6, 'b', 1], [7, 't', 4], [8, 'c', 9], [9, 'b', 5], [10, 'e', 2]];
export const giftAt = stage => GIFTS.find(g => g[0] === stage) || null;
/** 선물 넣기. 빈 자리면 바로 입혀서 달라진 모습이 보이게 한다. 이미 있으면 null */
export function giveSty(sty, k, i) { const q = KINDS[k]; if (!q || !(i > 0 && i < q[1].length) || has(sty, k, i)) return null; sty.o += k + C[i]; if (!sty[k]) sty[k] = i; return q[1][i] + (k === 'c' ? ' 옷' : k === 'e' ? ' 장식' : k === 'm' ? ' 무늬' : k === 't' ? ' 발자취' : ''); }
/** 광장 이웃에게 보내는 여섯 글자 */
export const styCode = (sty, stage) => C[formOf(sty, stage)] + KEYS.map(k => C[sty[k]]).join('');
export function readCode(s) { if (!/^[0-9a-z]{6}$/.test(s || '')) return null; const o = { f: C.indexOf(s[0]) }; if (o.f >= FORMS.length) return null; KEYS.forEach((k, i) => { const v = C.indexOf(s[i + 1]); o[k] = v < KINDS[k][1].length ? v : 0; }); return o; }
/** 변신 모습. base: 개미 그림 값 두 벌 */
export function formLook(sty, i, PAL, ants) { const q = FORMS[i]; if (!q[2]) { const a = { ...ants[q[4]] }; if (sty.c) { const p = PAL[sty.c - 1]; a.su = p[0]; a.cape = p[2]; a.hc = p[2]; } return a; } const p = PAL[sty.c ? sty.c - 1 : q[3]]; return { sp: q[2], c1: p[0], c2: p[1], c3: p[2], v: q[4], t: q[5], fl: q[6], pr: 'coin', pc: p[2], np: 1 }; }
/** 꾸미기 덧입히기(장비 모습 위에) */
export function addSty(a, sty) { const o = { ...a }; if (sty.e) { o.fl = sty.e - 1; if (o.sp && o.t < 3) o.t = 3; } if (sty.b) { o.bk = BACKS[sty.b]; o.bc = o.sp ? o.c3 : o.hc || '#FFFCF4'; } if (sty.m) o.mk = sty.m; return o; }
