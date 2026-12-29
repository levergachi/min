// 미국 주식 티커 테마 (이름·외형만. 확률·수치에는 영향 없음)
// 티커는 글자 콘셉트로만 쓰고 기업 로고·상표 그림은 쓰지 않는다. 화면에는 '게임 모의투자 · 투자 권유 아님'을 함께 둔다.
export const UNIT_THEME = {
  A: [ // 단타개미 · 번개 공격
    { ticker: 'QQQ', concept: '나스닥100', label: 'QQQ 단타개미' },
    { ticker: 'SOXL', concept: '반도체 3배', label: 'SOXL 번개 부츠' },
    { ticker: 'TSLA', concept: '전기차', label: 'TSLA 부스터' },
    { ticker: 'NVDA', concept: 'AI 반도체', label: 'NVDA 번개 텐배거' },
  ],
  B: [ // 존버개미 · 방패
    { ticker: 'SPY', concept: 'S&P500', label: 'SPY 존버개미' },
    { ticker: 'KO', concept: '배당 귀족', label: 'KO 배당 방패' },
    { ticker: 'JNJ', concept: '경기 방어', label: 'JNJ 방벽 갑옷' },
    { ticker: 'BRK.B', concept: '가치 투자', label: 'BRK 버핏 방패' },
  ],
  C: [ // 레버 코일 · 장비
    { ticker: 'AAPL', concept: '현금 흐름', label: 'AAPL 코일' },
    { ticker: 'MSFT', concept: '클라우드', label: 'MSFT 클라우드 코일' },
    { ticker: 'AMD', concept: '칩 설계', label: 'AMD 칩 코일' },
    { ticker: 'NVDA', concept: 'AI 가속기', label: 'NVDA AI 코어' },
  ],
};
export const BRANCH_THEME = {
  A: [null, { label: 'AI 모멘텀 도약', ticker: 'NVDA' }, { label: '실적 시즌 집속', ticker: 'TSLA' }],
  B: [null, { label: '배당 재투자 밀기', ticker: 'KO' }, { label: '경기방어 방벽', ticker: 'JNJ' }],
};
// 레벨 칭호 (경험치 = EPS 성장)
const TITLES = [[1, '동전주 개미'], [5, 'ETF 개미'], [10, '성장주 개미'], [20, '블루칩 개미'], [30, '매그니피센트 개미'], [50, '텐배거 개미']];
export function levelTitle(L) { let t = TITLES[0][1]; for (const [lv, name] of TITLES) if (L >= lv) t = name; return t; }
export function unitTheme(sym, grade) { return UNIT_THEME[sym][grade]; }
export function unitLabel(sym, grade) { return UNIT_THEME[sym][grade].label; }
// 도감: 섹터 페이지
export const CODEX_PAGES = [
  { name: '반도체·AI', keys: ['A1', 'A3', 'C2', 'C3'] },
  { name: '빅테크·성장', keys: ['A0', 'A2', 'C0', 'C1'] },
  { name: '배당·방어', keys: ['B0', 'B1', 'B2', 'B3'] },
];
// 모의투자 종목 (기존 min 시세 데이터 mkt/q 에 있는 미국 종목)
export const WATCH = [
  { sym: 'NVDA', name: '엔비디아', theme: 'AI 코어' },
  { sym: 'SOXL', name: '반도체 3배 ETF', theme: '번개 부츠', lev: true },
  { sym: 'TSLA', name: '테슬라', theme: '부스터' },
  { sym: 'AAPL', name: '애플', theme: '코일' },
  { sym: 'MSFT', name: '마이크로소프트', theme: '클라우드 코일' },
  { sym: 'AMD', name: 'AMD', theme: '칩 코일' },
  { sym: 'KO', name: '코카콜라', theme: '배당 방패' },
  { sym: 'JNJ', name: '존슨앤드존슨', theme: '방벽 갑옷' },
  { sym: 'SPY', name: 'S&P500 ETF', theme: '존버' },
  { sym: 'QQQ', name: '나스닥100 ETF', theme: '단타' },
  { sym: 'TQQQ', name: '나스닥100 3배 ETF', theme: '단타 3배', lev: true },
  { sym: 'KORU', name: '한국 3배 ETF', theme: '코리아 레버', lev: true },
];
export const TAPE = ['QQQ', 'NVDA', 'SOXL', 'TSLA', 'KO', 'SPY'];
