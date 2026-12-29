// 운명의 호가창 — 3×3 슬롯 판정 (순수 함수). 마스터 설계서 11·12절 규칙.
// 심볼: A=단타개미(번개), B=존버개미(방패), C=레버 코일(장비)
export const SYMBOLS = ['A', 'B', 'C'];
// 심볼 가중치(100칸 중 정수): 기본 / 집중 코어 / 정비 자석
export const MODES = {
  base:   { name: '기본', w: [40, 35, 25], cost: 0,  minLv: 1 },
  focus:  { name: '집중 코어', w: [50, 30, 20], cost: 60, minLv: 10 },
  magnet: { name: '정비 자석', w: [25, 25, 50], cost: 50, minLv: 10 },
};
export const SPIN_COST = 120;
export const PITY_AT = 39;            // miss가 39면 이번 판 프리즘 확정(40번째)
export const GRADES = ['일반', '고급', '희귀', '프리즘'];
export const GRADE_NAMES = ['동전', '성장', '우량', '텐배거'];   // 세계관 표기
export const GRADE_BP = [10000, 11200, 12800, 15000];
export const ABSORB_PTS = [1, 2, 4, 8];

// 중앙 등급: 0~9999 정수 → 0~3
export function gradeOf(roll) {
  if (!Number.isInteger(roll) || roll < 0 || roll > 9999) throw new RangeError('roll');
  return roll < 7000 ? 0 : roll < 9300 ? 1 : roll < 9950 ? 2 : 3;
}

// 가중치에서 심볼 하나 추출 (u: 0~99 정수)
export function symbolOf(u, mode = 'base') {
  const w = MODES[mode].w;
  return u < w[0] ? 'A' : u < w[0] + w[1] ? 'B' : 'C';
}

// 가로줄만 판정. 첫 행 = 최하위 비트
export function lineMask(board) {
  let m = 0;
  for (let r = 0; r < 3; r++) {
    const i = r * 3;
    if (board[i] === board[i + 1] && board[i] === board[i + 2]) m |= 1 << r;
  }
  return m;
}

/**
 * @param {string[]|string} board 9칸 (행 우선)
 * @param {number} roll 중앙 등급 추첨 0~9999
 * @param {number} miss 연속 미획득 판 수(0~39)
 * @returns {{board:string[],mask:number,lines:number,center:{sym:string,grade:number,cause:string},items:{sym:string,grade:number,src:string}[],miss:number}}
 */
export function resolveSpin(board, roll, miss) {
  const b = Array.isArray(board) ? board.slice() : Array.from(board);
  if (b.length !== 9 || b.some(s => !SYMBOLS.includes(s))) throw new TypeError('board');
  const mask = lineMask(b);
  const lines = (mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1);
  const natural = gradeOf(roll);
  const jackpot = lines === 3, pity = miss >= PITY_AT;
  let sym = b[4], grade = natural, cause = 'natural';
  if (jackpot || pity) {
    grade = 3; cause = jackpot ? 'jackpot' : 'pity';
    if (sym === 'C') sym = 'A';             // 보장 판 중앙 코일 → 텐배거 단타개미(빛배달부)
  }
  const items = [{ sym, grade, src: 'center' }];
  for (let r = 0; r < 3; r++) if (mask & (1 << r)) items.push({ sym: b[r * 3], grade: 0, src: 'row' + r });
  return { board: b, mask, lines, center: { sym, grade, cause }, items, miss: grade === 3 ? 0 : miss + 1 };
}

// 서버/로컬 공용 추첨기: rng() → [0,1) 균등
export function drawSpin(rng, mode = 'base') {
  const board = Array.from({ length: 9 }, () => symbolOf(Math.floor(rng() * 100), mode));
  return { board, roll: Math.floor(rng() * 10000) };
}

// 확률표 표시용: 한 행 확률 q와 0~3줄 확률
export function lineOdds(mode = 'base') {
  const [a, b, c] = MODES[mode].w.map(x => x / 100);
  const q = a ** 3 + b ** 3 + c ** 3;
  const C = [1, 3, 3, 1];
  return { q, k: [0, 1, 2, 3].map(k => C[k] * q ** k * (1 - q) ** (3 - k)) };
}
