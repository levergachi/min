// 시련 50단계. 단계마다 푸는 문제(k: src/merge/gim.js 의 이름)·지도·대장이 다르다. 숫자와 글만 둔다(시험: tests/trial.test.mjs)
export const LAST = 50, CAPK = 1.7, FREE_AUTO = 5;   // 여기까지는 처음 깰 때도 자동을 쓸 수 있다
// 이름|한 줄|문제들|세기(1~3)|지도|대장 기업|중간 대장 기업|쫄병(firms.js 의 모양, @는 기업 개미 떼)|보통 공격|필살기 꼴:이름:피하는 법|따라다니는 말|체력 배율
// 대장은 그 회사의 특징으로 만든 장난스러운 패러디다. 로고와 실제 인물은 쓰지 않는다.
const R = `감자튀김 대소동|움직이고, 피하고, 모아 봐요||1|street|MCD|CMG|fries,burger|slam,radial|volley:감자튀김 폭우:줄 사이 빈틈으로 빠져나가요|바삭|1
놀이공원 조명 쇼|조명 안에서만 피해가 들어가요|light|1|park|DIS|MAR|balloon,ticket|radial,zone|flower:불꽃놀이:날개 사이로 같이 돌아요|야간 개장|1
탄산 토템|토템 셋을 부숴야 보호막이 풀려요|totem|1|oasis|KO|MNST|can,bottle|zone,slam|quake:탄산 폭발:갈라지는 길 옆으로 비켜요|톡 쏘는|1
창고 대왕의 등|앞은 방패, 등 뒤가 약점이에요|back|1|vault|COST|TGT|cart,box|charge,slam|stomp:대용량 쿵쿵:고리와 고리 사이가 안전해요|묶음 할인|1
빨간 캔 파란 캔|대장과 같은 색 발판을 밟아요|color|1|candy|PEP|MDLZ|can,cookie|radial,zone|bomb:톡톡 캔 폭탄:큰 동그라미 사이로 빠져나가요|파랑 빨강|1
드럼통 기지|드럼통을 대장 옆에서 터뜨려요|keg|1|factory|XOM|COP|barrel,drop|zone,slam|meteor:원유 불기둥:동그라미 밖으로 계속 움직여요|기름|.75
주문 번호를 불러 드려요|1번부터 차례로 쓰러뜨려요|order|1|library|SBUX|YUM|cup,donut|radial,minion|tide:뜨거운 라떼 물결:물결 사이 틈으로 지나가요|샷 추가|0.7
아직 보고 계신가요?|빨간 눈이 뜨면 멈춰요|eye|1|apt|NFLX|WBD|popcorn,play|radial,spiral|cage:다음 화 감옥:좁혀 오기 전에 빈 곳으로 나가요|몰아 보기|.8
붙었다 떨어졌다|빨강은 멀리, 파랑은 가까이|stance|1|snow|MMM|SHW|note,tape|pull,slam|claw:테이프 찢기:세 줄기 사이로 들어가요|찰싹|.7
활주로를 비워라|돌진하는 대장을 바위에 박아요|lure|1|cloud|BA|DAL|plane,bag|charge,breath|tri:삼연속 이륙:세 번 달려와요. 화살표 옆으로|이륙|1
정전 주의보|등불을 켜야 때릴 수 있어요|lamp|1|server|NEE|DUK|bolt,bulb|zone,radial|strike:고압 송전:한 방향으로 쭉 움직여요|고압|.9
오늘도 배송 완료|회복약 배달부를 막아요|courier|1|street|FDX|UPS|box,truck|charge,radial|coins:택배 상자 폭격:그림자가 진 곳을 벗어나요|당일|0.65
조준, 발사|멈춰서 모으고, 움직여서 쏴요|charge|1|roof|LMT|RTX|rocket,gear|breath,zone|meteor:유도탄 유성우:동그라미 밖으로 계속 움직여요|조준|.75
에어컨이 너무 세요|서 있을 땅이 점점 좁아져요|shrink|1|glacier|CARR|TT|flake,fan|breath,radial|gyre:냉방 소용돌이:총알이 모이기 전에 옆으로|18도|.8
복사하고 붙여넣기|땀 흘리는 진짜를 찾아요|clone|1|dream|ADBE|DOCU|brush,doc|blink,radial|clone:레이어 분신술:나타난 곳에서 멀어져요|Ctrl+V|1.35
터지는 전파|도는 빛줄기를 피하며 싸워요|beam|1|beach|T|VZ|phone,wave|spiral,radial|spin:5G 전파 광선:광선보다 앞서 돌아요|통화 중|.75
굴착기 대포|빛나는 공을 대포까지 옮겨요|cannon|1|jungle|CAT|DE|gear,rock|slam,charge|stomp:중장비 지진:고리와 고리 사이가 안전해요|공사 중|.75
오르내리는 코인|가격이 바닥일 때만 크게 들어가요|price|1|nasdaq|COIN|MSTR|coin,rocket|radial,spiral|coins:코인 폭포:그림자가 진 곳을 벗어나요|24시간|1
금융가의 양봉|초록 봉 위에서만 잘 들어가요|candle|1|floor|GS|MS|bar,bag|zone,breath|march:황금 기둥 행진:줄마다 빈 곳이 하나 있어요|수수료|0.85
금고를 가둬라|지나온 길로 원을 그려 가둬요|fence|1|gold|JPM|BAC|safe,coin|slam,radial|cage:은행 금고 감옥:좁혀 오기 전에 빈 곳으로 나가요|이자|0.38
두 장의 카드|둘을 함께 쓰러뜨려요|twin|1|subway|V|MA|card,coin|charge,radial|volley:카드 날리기:세 줄 모두 틈이 있어요|할부|0.33
달군 철퇴|사슬 철퇴를 휘둘러 맞혀요|tether|1|volcano|NUE|STLD|ingot,gear|slam,zone|quake:쇳물 균열:갈라지는 길 옆으로 비켜요|담금질|.4
우주 농구장|총알 쪽으로 굴러 되받아쳐요|parry|1|space|NKE|DECK|shoe,ball|spiral,radial|tri:삼단 점프:세 번 달려와요. 화살표 옆으로|슬램|1.3
3초 전 기록|3초 전의 나와 협공해요|ghost|1|deep|ORCL|IBM|disk,doc|blink,zone|tide:데이터 해일:물결 사이 틈으로 지나가요|백업|.85
블랙홀 운용사|블랙홀 위로 대장을 불러요|hole|1|moon|BLK|SCHW|star,coin|pull,radial|gyre:모두 빨아들이기:총알이 모이기 전에 옆으로|운용|1
콜 폭탄 돌리기|내게 붙은 폭탄을 넘겨요|pass|1|subway|UBER|DASH|car,pin|charge,blink|bomb:배차 폭탄:큰 동그라미 사이로 빠져나가요|배차|.85
비트를 밟아라|빛난 순서대로 발판을 밟아요|plate|1|park|SPOT|EA|music,headset|radial,spiral|flower:비트 드롭:날개 사이로 같이 돌아요|둠칫|.85
수정구슬 세상|방향이 반대로 바뀌는 시간이 와요|mirror|1|library|PLTR|CRWD|orb,doc|blink,spiral|strike:예언 적중:한 방향으로 쭉 움직여요|예측|1.15
욕심 많은 금광|금화를 들수록 세지고 느려져요|greed|1|gold|NEM|FCX|ingot,rock|slam,zone|coins:금괴 폭격:그림자가 진 곳을 벗어나요|순금|.5
가치의 저울|체력이 많은 쪽만 맞아요|scale|1|palace|BRKB|AXP|book,coin|slam,radial|stomp:복리의 발걸음:고리와 고리 사이가 안전해요|복리|.33
별빛 플래시|조명 안에서, 등 뒤를 노려요|back,light|2|roof|삼성전자|LG전자|phone,chip|breath,zone|strike:별빛 플래시:한 방향으로 쭉 움직여요|찰칵|0.24
하얀 거품 토템|토템을 부순 뒤 색까지 맞춰요|totem,color|2|candy|PG|CL|bubble,bottle|zone,radial|tide:거품 파도:물결 사이 틈으로 지나가요|뽀득|.8
등대와 기름 부두|빛줄기 사이로 드럼통을 굴려요|keg,beam|2|beach|CVX|SLB|barrel,drop|spiral,slam|spin:등대 화염 광선:광선보다 앞서 돌아요|점화|1
통신칩 번호표|등불을 켜고 순서대로 잡아요|order,lamp|2|server|AVGO|QCOM|chip,bolt|zone,breath|march:신호 기둥:줄마다 빈 곳이 하나 있어요|연결됨|.3
만년 라이벌|초록 봉 위에서 거리까지 맞춰요|stance,candle|2|chip|AMD|MU|chip,fan|radial,charge|flower:코어 폭주:날개 사이로 같이 돌아요|오버클럭|.95
차가운 회로|좁아지는 땅에서 바위에 박아요|lure,shrink|2|glacier|INTC|TXN|chip,flake|charge,zone|tri:삼세대 돌진:세 번 달려와요. 화살표 옆으로|냉각|1.9
가짜 호가창|진짜를 찾아 쌀 때 때려요|clone,price|2|dream|HOOD|COIN|ticket,coin|blink,radial|clone:호가 분신술:나타난 곳에서 멀어져요|수수료 0|1.9
카트 대행진|철퇴로 배달부부터 쓸어요|tether,courier|2|floor|WMT|DG|cart,box|slam,charge|quake:매장 대지진:갈라지는 길 옆으로 비켜요|최저가|.4
신약 대포|과거의 나를 피해 공을 날라요|cannon,ghost|2|jungle|LLY|PFE|pill,syringe|radial,breath|volley:알약 산탄:세 줄 모두 틈이 있어요|하루 한 번|.75
웨이퍼 궤도|울타리와 블랙홀로 가둬요|fence,hole|2|moon|TSM|ASML|disk,chip|spiral,pull|gyre:웨이퍼 회전:총알이 모이기 전에 옆으로|2나노|.45
자율주행 돌진|바위에 박고 배터리 폭탄을 넘겨요|lure,pass|3|volcano|TSLA|RIVN|car,battery|charge,slam|tri:풀 가속 삼연격:세 번 달려와요. 화살표 옆으로|자율주행|0.95
거울 속 아바타|거꾸로 움직이며 진짜를 찾아요|mirror,clone|3|dream|META|SNAP|vr,heart|blink,radial|clone:아바타 분신술:나타난 곳에서 멀어져요|좋아요|2
한밤의 충전소|멈출 때와 쏠 때를 가려요|charge,eye|3|apt|AAPL|DELL|phone,watch|breath,radial|cage:생태계 감옥:좁혀 오기 전에 빈 곳으로 나가요|신제품|1.1
당일 배송 정글|배달을 막고 드럼통을 터뜨려요|courier,keg|3|jungle|AMZN|EBAY|box,drone|minion,zone|coins:상자 산더미:그림자가 진 곳을 벗어나요|당일 배송|.7
검색 순위 전쟁|조명 안에서 1위부터 쓰러뜨려요|order,light|3|library|GOOGL|PINS|play,lens|minion,spiral|volley:쇼츠 총돌진:세 줄 모두 틈이 있어요|검색 1위|.6
엑셀의 방|초록 칸 위에서 순서를 외워요|candle,plate|3|server|MSFT|CRM|cell,doc|zone,breath|march:엑셀 셀 폭격:줄마다 빈 칸이 하나 있어요|=SUM(A1)|0.3
세 개의 GPU|광선을 피하며 GPU 셋을 부숴요|totem,beam|3|chip|NVDA|SMCI|chip,fan|spiral,breath|spin:GPU 광선:광선보다 앞서 돌아요|연산 중|.7
빅테크 7 총출동|일곱 대장이 차례로 나와요|courier|3|space|AMZN|ORCL|@big7|radial,zone|bomb:빅테크 합동 폭격:큰 동그라미 사이로 빠져나가요|M7|2.2
나스닥 100|진짜 나스닥을 쌀 때 때려요|price,beam|3|nasdaq|QQQ|TQQQ|@ndx|spiral,zone|meteor:기술주 유성우:동그라미 밖으로 계속 움직여요|나스닥|1.9
S&P 500|오백 기업이 모두 몰려와요|lure,shrink|3|floor|SPY|DIA|@spx|radial,spiral|flower:오백 기업 총공세:날개 사이로 같이 돌아요|S&P 500|1.7`.split('\n').map(l => l.split('|'));
/** 대장의 마당이 바뀔 때마다 문제와 대장이 바뀌는 단계. [기업, 문제들, 공격, 필살기 꼴:이름:피하는 법, 따라다니는 말] */
export const PHASE = {
  48: [['AMZN', ['courier'], 'minion,zone', 'coins:상자 산더미:그림자가 진 곳을 벗어나요', '당일 배송'], ['META', ['mirror'], 'blink,radial', 'clone:아바타 분신술:나타난 곳에서 멀어져요', '좋아요'], ['GOOGL', ['light'], 'minion,spiral', 'volley:쇼츠 총돌진:세 줄 모두 틈이 있어요', '검색 1위'], ['MSFT', ['candle'], 'zone,breath', 'march:엑셀 셀 폭격:줄마다 빈 칸이 하나 있어요', '=SUM(A1)'], ['TSLA', ['lure'], 'charge,slam', 'tri:풀 가속 삼연격:세 번 달려와요. 화살표 옆으로', '자율주행'], ['AAPL', ['eye'], 'breath,radial', 'cage:생태계 감옥:좁혀 오기 전에 빈 곳으로 나가요', '신제품'], ['NVDA', ['beam'], 'spiral,breath', 'spin:GPU 광선:광선보다 앞서 돌아요', '연산 중']],
  50: [['SPY', ['lure', 'shrink'], 'radial,charge', 'stomp:오백 기업 행진:고리와 고리 사이가 안전해요', 'S&P 500'], ['JPM', ['price', 'back'], 'slam,radial', 'cage:은행 금고 감옥:좁혀 오기 전에 빈 곳으로 나가요', '금융'], ['XOM', ['keg'], 'zone,slam', 'meteor:원유 불기둥:동그라미 밖으로 계속 움직여요', '에너지'], ['LLY', ['stance'], 'radial,breath', 'volley:알약 산탄:세 줄 모두 틈이 있어요', '헬스케어'], ['SPY', ['parry', 'shrink'], 'spiral,radial', 'flower:오백 기업 총공세:날개 사이로 같이 돌아요', 'S&P 500']]
};
/** 한 판 길이(초)와 대장에게 쓸 시간 */
export const LEN = s => s < 3 ? 60 : s < 11 ? 66 : s < 31 ? 72 : 78, LIMIT = (s, mid) => s < 6 ? 110 : mid ? s < 31 ? 60 : 65 : PHASE[s] ? 170 : s < 31 ? 80 : 95;
/** 별 셋: 깨기 · 이 시간(초) 안에 · 이만큼만 맞고 */
export const PAR = s => LEN(s) + Math.round(LIMIT(s) * .62), HITS = s => s < 11 ? 6 : s < 31 ? 5 : 4;
export const CHAP = [['개미, 시장에 가다', 1], ['금고의 비밀', 11], ['사라진 막차', 21], ['얼어붙은 시장', 31], ['월가의 꼭대기', 41]];
export const chapOf = s => CHAP[Math.min(4, Math.floor((Math.max(1, s) - 1) / 10))][0];
const sg = t => { const [k, n, say] = t.split(':'); return { k, n, say }; }, C_ = [];
export const at = s => { s = Math.min(LAST, Math.max(1, Math.floor(s) || 1)); if (C_[s]) return C_[s]; const q = R[s - 1]; return C_[s] = { s, n: q[0], p: q[1], k: q[2] ? q[2].split(',') : [], lv: +q[3], map: q[4], boss: q[5], mid: q[6], foe: q[7], at: q[8].split(','), sg: sg(q[9]), tag: q[10], hp: +q[11], rule: 'none', ph: PHASE[s] ? PHASE[s].map(p => ({ boss: p[0], k: p[1], at: p[2].split(','), sg: sg(p[3]), tag: p[4] })) : null }; };
/** 별 저장: {단계: 비트}. 1 깨기, 2 시간, 4 덜 맞기 */
export const starBits = (s, t, hits) => 1 | (t <= PAR(s) ? 2 : 0) | (hits <= HITS(s) ? 4 : 0), countBits = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1);
export function fixStars(o) { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k in o) { const s = +k, b = o[k] & 7; if (Number.isInteger(s) && s >= 1 && s <= LAST && b) r[s] = b | 1; } return r; }
export const starSum = o => Object.values(o || {}).reduce((a, b) => a + countBits(b), 0);
