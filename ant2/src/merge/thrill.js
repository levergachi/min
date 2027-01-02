// 판마다 달라지는 재미 셋: 불장(골드가 쏟아지는 8초) · 대장 앞 거래 · 수업료 환급. 숫자와 고르는 규칙만 둔다(화면은 rush.js).
// 2027-01-02. 인기 방치형·로그라이크에서 통한 것(판마다 다른 선택, 져도 남는 성장, 짧은 대박 순간)을 주식 이야기로 바꿨다.

// ── 불장: 한 판에 두 번. 판이 이만큼 나아가면 저절로 켜진다. 한 판 기본 골드의 몇 배를 더 주나
export const BULL_T = 8, BULL_AT = [.34, .76], BULL_X = .2, BULL_TICK = .18, BULL_FROM = 2;
/** 판이 얼마나 나아갔나(0~1): 할 일과 대장 칸을 반반으로. 할 일이 없는 판은 대장만 */
export const progOf = (done, need, bar, bars, hp = 1) => { const b = bars > 0 ? Math.min(1, (bar + Math.min(1, Math.max(0, 1 - hp))) / bars) : 0, a = need > 0 ? Math.min(1, done / need) : 0; return need > 0 ? a * .5 + b * .5 : b; };
/** 지금 불장을 켤까? n = 이번 판에 이미 켠 횟수 */
export const BULL_MORE = [BULL_AT, [.25, .5, .8], [.2, .42, .64, .86]];
/** more = 이변이나 훈장으로 더 오는 횟수(0~2) */
export const bullDue = (p, n, stage, more = 0) => { const A = BULL_MORE[Math.min(2, more)]; return stage >= BULL_FROM && n < A.length && p >= A[n] && p < .97; };
export const BULL_N = Math.round(BULL_T / BULL_TICK), bullCoin = base => base * BULL_X / BULL_N;

// ── 거래: 대장 앞에서 한 번. 셋 가운데 하나를 고른다. 이번 판에만 듣는다
// atk·hp·arm(덜 맞기)·gold 는 더하는 몫, heal 은 체력, ult 는 떡상 게이지
export const DEALS = [
  { id: '천사투자자', gr: '레전드', pk: 3, nm: '천사 투자자', fx: '체력을 모두 채우고, 맞는 피해 15% 줄기', d: { heal: 1, arm: .15 } },
  { id: '작전세력', gr: '신화', pk: 1, nm: '작전 세력', fx: '공격 +35%, 대신 최대 체력 −15%', d: { atk: .35, hp: -.15 } },
  { id: '배당요정', gr: '신화', pk: 4, nm: '배당 요정', fx: '이번 판에 버는 골드 +50%', d: { gold: .5 } },
  { id: '공매도꾼', gr: '레전드', pk: 6, nm: '공매도꾼', fx: '떡상 게이지 100%, 공격 +12%', d: { ult: 1, atk: .12 } },
  { id: '존버장인', gr: '레전드', pk: 2, nm: '존버 장인', fx: '최대 체력 +30%, 체력도 30% 회복', d: { hp: .3, heal: .3, arm: .05 } }
];
export const DEAL_FROM = 4;
/** 셋을 고른다: 늘 공격·방어·골드 쪽이 하나씩 섞이게 */
export function dealPick(rnd) { const A = ['작전세력', '공매도꾼'], B = ['천사투자자', '존버장인'], o = [A[rnd() * 2 | 0], B[rnd() * 2 | 0], '배당요정'].map(i => DEALS.find(d => d.id === i)); for (let i = 2; i > 0; i--) { const j = rnd() * (i + 1) | 0; [o[i], o[j]] = [o[j], o[i]]; } return o; }
/** 자동으로 고를 때의 점수: 다쳤으면 방어, 힘이 모자라면 공격, 넉넉하면 골드 */
export const dealWorth = (q, hp, k) => q.d.gold ? (k >= 1.1 && hp > .6 ? 30 : 8) : q.d.heal ? (hp < .45 ? 40 : 14) : 22;
/** 이번 판에 쌓인 거래 */
export const dealSum = (L, k_ = 1) => { const o = { atk: 0, hp: 0, arm: 0, gold: 0 }; for (const id of L || []) { const q = DEALS.find(d => d.id === id); if (q) for (const k in o) o[k] += (q.d[k] || 0) * (q.d[k] > 0 ? k_ : 1); } return o; };

// ── 수업료 환급: 져도 나아간 만큼 골드가 남는다(한 판 기본 골드의 절반까지)
export const REFUND = .5, refundOf = (base, p) => p < .08 ? 0 : Math.round(base * REFUND * Math.min(1, p));
