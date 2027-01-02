// 81~100단계: 업종 마을과 최종전. 숫자와 글만. 쫄병(#업종)은 그 업종의 모든 종목이 이름표를 달고 나온다(firms.js packOf).
// 이름|한 줄|문제들|세기|지도|대장|중간 대장|쫄병|공격|필살기 꼴:이름|말|아픔
export const ROWS3 = `한 캔 더|탄산 대장 넷이 차례로 나와요|keg|3|soda|KO|MNST|#식음료|zone,radial|split:탄산 대폭발|톡 쏘는|1.5
손님이 너무 많아요|맛집 대장 다섯이 기다려요|order|3|foodst|MCD|YUM|#식음료|minion,slam|volley:주문 폭주|주문|1.5
마을 잔치 열렸네|집 안 가득 채운 대장 다섯이에요|color|3|apt|WMT|LG생활건강|#소비재|slam,charge|snake:카트 행렬|최저가|1.5
이번 시즌 신상|런웨이의 대장 다섯이에요|light|3|stage|NKE|EL|#패션뷰티|radial,charge|flower:플래시 세례|신상|1.5
결승선은 어디에|자동차 대장 여섯이 달려요|lure|3|track|TSLA|현대모비스|#전기차|charge,slam|zig:급커브 드리프트|가속|1.5
금고 문이 열렸다|금융 대장 다섯을 넘어요|scale|3|gold|JPM|미래에셋증권|#금융,#결제|slam,zone|cage:대형 금고|이자|1.5
검은 황금의 땅|에너지 대장 다섯이 솟아나요|keg|3|volcano|XOM|COP|#에너지|zone,slam|bomb:유전 대폭발|배럴당|1.5
변이를 막아라|약이 안 듣는 대장이 숨어 있어요|stance|3|server|LLY|MRK|#바이오,#의료|radial,zone|split:세포 분열|임상|1.5
하늘을 지켜라|방산 대장 다섯이 편대로 와요|charge|3|cloud|한화에어로스페이스|GD|#우주방산|breath,zone|strike:정밀 유도탄|조준|1.5
반도체 대전|칩 대장 여덟이 줄줄이 나와요|beam|3|chip|NVDA|QCOM|#반도체|spiral,radial|spin:GPU 대폭주|연산 중|1.5
밤새 놀아 봅시다|무대와 게임의 대장 여섯이에요|plate|3|park|DIS|와이지엔터|#엔터게임|radial,spiral|hoop:야간 불꽃|앙코르|1.5
구름 위의 본사|빅테크 대장 일곱이 층마다 있어요|mirror|3|cloud|AAPL|SNOW|#소프트웨어,#인터넷,#보안|spiral,blink|grid:구름 서버 폭격|접속 중|1.5
땅속의 보물|원자재 대장 여섯이 묻혀 있어요|cannon|3|mine|GLD|FCX|#원자재,#소재,#산업|slam,zone|quake:갱도 붕괴|순금|1.5
전기가 모자라요|전기 대장 여섯을 깨워요|lamp|3|server|두산에너빌리티|NEE|#원전전력,#배터리|zone,radial|zig:초고압 번개|고압|1.5
왕관의 무게|배당 대장 일곱이 성을 지켜요|greed|3|palace|SCHD|DUK|#배당,#리츠,#채권|slam,radial|coins:배당금 소나기|배당|1.5
안전벨트 매세요|세 배짜리 대장 일곱이에요|shrink|3|park|TQQQ|LABU|#레버리지|charge,spiral|tri:세 배 삼연격|세 배|1.5
국가대표 총출동|한국 대장 여덟이 모두 나와요|candle|3|street|삼성전자|KB금융|#kr|charge,radial|hoop:상한가 고리|국가 대표|1.5
개막식을 시작합니다|세계 지수 대장 여덟이에요|fence|3|field|SPY|EWJ|#지수ETF|radial,zone|flower:성화 불꽃|개장|1.5
천 마리의 행진|시총 거인 열이 길을 막아요|totem|3|nasdaq|AAPL|COST|#*|radial,slam|meteor:거인의 발자국|시총|1.5
레버가치 최종전|배운 것을 모두, 정말 모두 써요|price,shrink|3|final|레버가치전문가|TQQQ|#*|radial,charge|zig:상승 전환 번개|저점 매수|1.99`;
/** 피하는 법: 필살기 꼴마다 한 줄 */
export const SAYS = { quake: '갈라지는 길 옆으로 비켜요', march: '줄마다 빈 곳이 하나 있어요', meteor: '동그라미 밖으로 계속 움직여요', coins: '그림자가 진 곳을 벗어나요', cage: '좁혀 오기 전에 빈 곳으로 나가요', flower: '날개 사이로 같이 돌아요', gyre: '총알이 모이기 전에 옆으로', volley: '줄 사이 빈틈으로 빠져나가요', tri: '세 번 달려와요. 화살표 옆으로', spin: '광선보다 앞서 돌아요', stomp: '고리와 고리 사이가 안전해요', bomb: '큰 동그라미 사이로 빠져나가요', tide: '물결 사이 틈으로 지나가요', strike: '한 방향으로 쭉 움직여요', clone: '나타난 곳에서 멀어져요', zig: '꺾이는 길 사이로 들어가요', weave: '꼬불꼬불한 틈을 따라가요', boomer: '지나간 것이 되돌아와요', grid: '꺼진 칸으로 한 칸씩 옮겨요', hoop: '고리의 빈 곳으로 지나가요', snake: '꼬리를 끊지 말고 바깥으로 돌아요', bounce: '벽에 맞고 돌아오는 총알을 봐요', split: '갈라지기 전에 멀리 떨어져요', claw: '긁는 줄 사이에 서요' };
/** 대장 차례. 기업|문제|공격|필살기 꼴:이름|말 */
const P = { 81: `롯데칠성|color|zone,radial|bounce:별 모양 사이다|청량한
MNST|lure|charge,slam|tri:에너지 폭주|각성
PEP|stance|radial,blink|tide:파란 탄산 물결|파란 맛
KO|keg|zone,radial|split:콜라 대폭발|비밀 레시피`,
82: `교촌에프앤비|order|minion,radial|volley:간장 닭날개 비|바삭
DPZ|plate|radial,spiral|hoop:피자 한 판 돌리기|따끈한
SBUX|lamp|radial,zone|tide:라떼 물결|샷 추가
농심|totem|breath,radial|snake:라면 면발 기차|매운맛
MCD|cannon|slam,charge|bomb:햄버거 투하|바삭한`,
83: `코웨이|color|radial,zone|weave:정수기 물줄기|맑은
CL|order|radial,slam|hoop:치약 거품 고리|상쾌한
PG|twin|zone,radial|split:거품 분열|뽀득
COST|parry|spiral,radial|bounce:대용량 상자|묶음
WMT|courier|slam,charge|snake:카트 행렬|최저가`,
84: `F&F|light|radial,zone|flower:모자 꽃잎|시즌
아모레퍼시픽|stance|radial,pull|tide:쿠션 물결|촉촉
LULU|eye|breath,radial|gyre:요가 회전|유연한
RL|plate|radial,slam|march:말발굽 행진|클래식
NKE|lure|charge,radial|tri:삼단 점프|한정판`,
85: `F|lure|charge,slam|quake:픽업 돌진|튼튼한
기아|color|charge,radial|boomer:되돌아오는 차|디자인
TM|order|radial,zone|march:조립 라인|연비
현대차|pass|charge,zone|zig:전기차 슬라럼|충전
RACE|parry|charge,blink|tri:붉은 질주|최고 속도
TSLA|back|charge,spiral|spin:자율주행 광선|자율주행`,
86: `신한지주|candle|radial,zone|grid:대출 서류 폭격|금리
KB금융|fence|slam,radial|cage:통장 감옥|저축
V|pass|charge,blink|boomer:돌아오는 카드값|결제
GS|greed|zone,breath|coins:보너스 폭포|수수료
JPM|scale|slam,zone|stomp:대형 금고 낙하|이자`,
87: `S-Oil|keg|zone,slam|meteor:기름 불꽃비|휘발유
SLB|tether|slam,zone|quake:시추 지진|시추
OXY|totem|breath,zone|strike:유전 조준|셰일
CVX|price|zone,radial|tide:원유 파도|정제
XOM|keg|slam,zone|bomb:유전 대폭발|배럴당`,
88: `셀트리온|order|radial,minion|volley:주사기 비|항체
MRNA|clone|blink,radial|split:백신 분열|백신
PFE|stance|radial,zone|hoop:알약 고리|처방
NVO|shrink|breath,radial|gyre:다이어트 회오리|한 주 한 번
LLY|cannon|zone,breath|strike:신약 조준|임상
알테오젠|totem|spiral,blink|clone:변이 분열|변이`,
89: `한국항공우주|lure|charge,zone|boomer:선회 비행|이륙
NOC|eye|breath,blink|strike:보이지 않는 폭격|스텔스
RTX|parry|breath,zone|volley:미사일 일제 사격|요격
LMT|beam|spiral,breath|spin:레이더 광선|탐지
한화에어로스페이스|charge|breath,zone|quake:자주포 사격|조준`,
90: `한미반도체|color|slam,zone|grid:본딩 폭격|적층
MU|plate|radial,spiral|march:메모리 행진|용량
AMD|scale|radial,charge|flower:코어 폭주|오버클럭
ASML|beam|spiral,zone|spin:극자외선 광선|노광
TSM|fence|spiral,pull|gyre:웨이퍼 회전|미세 공정
삼성전자|back|breath,zone|hoop:접히는 화면|찰칵
SK하이닉스|color|zone,spiral|stomp:고층 적층|고대역폭
NVDA|totem|spiral,breath|claw:GPU 대폭주|연산 중`,
91: `에스엠|light|radial,spiral|weave:안무 물결|컴백
크래프톤|eye|breath,zone|cage:안전 구역|생존
NTDOY|plate|radial,charge|bounce:벽돌 깨기|한 판 더
하이브|light|radial,zone|flower:앙코르 불꽃|떼창
NFLX|order|radial,spiral|cage:다음 화 감옥|몰아 보기
DIS|eye|radial,spiral|hoop:야간 불꽃|개장`,
92: `ORCL|plate|zone,radial|grid:데이터 폭격|저장
CRM|color|radial,pull|tide:고객 물결|영업
META|mirror|blink,radial|weave:좋아요 물결|좋아요
AMZN|courier|minion,zone|coins:상자 산더미|당일 배송
GOOGL|order|minion,spiral|volley:검색 결과 폭주|검색 1위
MSFT|candle|zone,breath|claw:창 가르기|업데이트
AAPL|eye|breath,radial|cage:생태계 감옥|신제품`,
93: `USO|keg|zone,slam|meteor:원유 불꽃|배럴당
UNG|hole|radial,pull|gyre:가스 회오리|난방
CPER|tether|slam,zone|zig:구리 전선|전선
URA|stance|radial,zone|spin:푸른 빛줄기|원자로
SLV|mirror|radial,blink|boomer:은빛 부메랑|은빛
GLD|totem|slam,radial|quake:금맥 붕괴|순금`,
94: `LG에너지솔루션|keg|zone,slam|bomb:배터리 폭발|충전
LS일렉트릭|plate|zone,radial|zig:변압기 번개|변압
VST|light|breath,zone|strike:송전탑 조준|발전
CEG|lamp|radial,spiral|flower:원자 궤도|원전
GEV|tether|slam,breath|spin:터빈 회전|터빈
두산에너빌리티|cannon|zone,slam|stomp:원자로 낙하|고압`,
95: `O|order|zone,slam|march:월세 받는 날|매달
VZ|beam|spiral,radial|tide:통신 물결|통화
JNJ|totem|radial,slam|hoop:반창고 고리|반창고
MCD|cannon|slam,charge|split:감자튀김 분열|바삭
PG|color|radial,zone|weave:거품 물결|뽀득
KO|keg|zone,radial|bomb:탄산 투하|톡 쏘는
SCHD|greed|slam,radial|coins:배당금 소나기|배당`,
96: `TSLL|lure|charge,slam|tri:두 배 드리프트|두 배
NVDL|totem|spiral,breath|claw:두 배 GPU|두 배
CONL|price|radial,spiral|coins:두 배 코인|두 배
SOXL|lamp|spiral,breath|spin:세 배 회로|세 배
KORU|eye|minion,spiral|bounce:세 배 튕기기|세 배
TQQQ|shrink|charge,radial|zig:세 배 급등락|세 배
곱버스|mirror|blink,spiral|gyre:거꾸로 소용돌이|거꾸로`,
97: `카카오|stance|pull,radial|weave:말풍선 물결|읽음
네이버|order|minion,radial|volley:초록 검색창|검색
셀트리온|color|radial,zone|split:항체 분열|바이오
한화오션|keg|slam,zone|tide:조선소 파도|진수식
현대차|lure|charge,slam|zig:풀 가속|가속
두산에너빌리티|cannon|zone,slam|quake:원전 지진|고압
SK하이닉스|plate|zone,spiral|grid:메모리 폭격|적층
삼성전자|back|breath,zone|hoop:국가대표 고리|찰칵`,
98: `EWJ|eye|blink,zone|flower:여름 축제 불꽃|일본
EEM|color|slam,zone|split:열대 과일|신흥국
코스닥150|clone|blink,radial|clone:작은 거인 분신|성장주
코스피200|light|charge,radial|hoop:상한가 고리|한국
DIA|scale|slam,radial|march:다우 기둥|서른 개
IWM|order|minion,radial|snake:작은 기업 행렬|이천 개
QQQ|mirror|spiral,zone|zig:나스닥 급등락|기술주
SPY|fence|radial,charge|stomp:오백 기업 행진|오백 개`,
99: `BRKB|scale|slam,radial|stomp:복리의 발걸음|복리
TSLA|lure|charge,slam|tri:자율주행 돌진|자율주행
TSM|fence|spiral,pull|gyre:웨이퍼 회전|공장
AVGO|beam|radial,spiral|grid:회로 폭격|맞춤 칩
META|mirror|blink,radial|weave:좋아요 물결|연결
AMZN|courier|minion,zone|coins:상자 산더미|배송
GOOGL|order|minion,spiral|volley:검색 폭주|검색
MSFT|candle|zone,breath|claw:창 가르기|업데이트
AAPL|eye|breath,radial|cage:생태계 감옥|신제품
NVDA|totem|spiral,breath|spin:GPU 대폭주|연산 중`,
100: `레버가치전문가|light|radial,zone|tide:파동의 시작|파동
레버가치전문가|price|zone,charge|strike:저점 번개|저점
레버가치전문가|clone|blink,radial|clone:다중 분신술|분신
레버가치전문가|candle|charge,spiral|tri:세 배 레버리지|세 배
레버가치전문가|back|breath,zone|meteor:황금 소나기|목표가
레버가치전문가|totem|spiral,breath|claw:불사조의 날갯짓|부활
레버가치전문가|price,shrink|radial,spiral|flower:은하 대폭발|초월` };
export const PHASE3 = Object.fromEntries(Object.entries(P).map(([s, t]) => [s, t.split('\n').map(l => { const [b, k, at, sg, tag] = l.split('|'); return [b, k.split(','), at, sg, tag]; })]));
