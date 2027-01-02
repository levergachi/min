// 시련 50단계. 단계마다 푸는 문제(k: src/merge/gim.js 의 이름)·지도·대장이 다르다. 숫자와 글만 둔다(시험: tests/trial.test.mjs)
import { ROWS3, PHASE3, SAYS } from './trial3.js?v=m2-31';
export const LAST = 50, MADE = 100, END = 100, CAPK = 1.7, FREE_AUTO = 5, ONLY = '레버가치전문가';   // 여기까지는 처음 깰 때도 자동을 쓸 수 있다
// 이름|한 줄|문제들|세기(1~3)|지도|대장 기업|중간 대장 기업|쫄병(firms.js 의 모양, @는 기업 개미 떼)|보통 공격|필살기 꼴:이름:피하는 법|따라다니는 말|아픔 배율(모의전으로 맞춘 값)
// 대장은 그 회사의 특징으로 만든 장난스러운 패러디다. 로고와 실제 인물은 쓰지 않는다.
const R = `매운 라면 소동|움직이고, 피하고, 모아 봐요||1|street|농심|오리온|ramen,cookie|slam,radial|volley:라면 면발 폭우:줄 사이 빈틈으로 빠져나가요|매운맛|0.31
응원봉 콘서트|조명 안에서 싸우면 훨씬 세져요|light|1|park|하이브|JYP|stick,music|radial,zone|flower:앙코르 불꽃:날개 사이로 같이 돌아요|떼창|0.39
블록 탑 쌓기|블록 탑 셋을 부숴야 보호막이 풀려요|totem|1|dream|RBLX|크래프톤|block,headset|zone,slam|stomp:블록 와르르:고리와 고리 사이가 안전해요|조립|0.48
새벽 배송 카트|앞은 방패, 등 뒤가 약점이에요|back|1|vault|CPNG|이마트|cart,box|charge,slam|zig:지그재그 배송길:꺾이는 길 사이로 들어가요|새벽|0.88
빨간 끈 파란 끈|대장과 같은 색 발판을 밟아요|color|1|candy|NKE|DECK|shoe,ball|radial,zone|tri:삼단 점프:세 번 달려와요. 화살표 옆으로|한정판|1.26
기름 가득이요|드럼통을 대장 옆에서 터뜨려요|keg|1|factory|S-Oil|SK이노베이션|barrel,drop|zone,slam|meteor:기름 불꽃비:동그라미 밖으로 계속 움직여요|휘발유|1.23
주문 번호를 불러 드려요|1번부터 차례로 쓰러뜨려요|order|1|library|SBUX|DPZ|cup,donut|radial,minion|tide:뜨거운 라떼 물결:물결 사이 틈으로 지나가요|샷 추가|0.64
친구 추가와 차단|빨강은 멀리, 파랑은 가까이|stance|1|apt|카카오|네이버|talk,lens|pull,radial|weave:말풍선 물결:꼬불꼬불한 틈을 따라가요|읽음|2.4
활주로를 비워라|돌진하는 대장을 바위에 박아요|lure|1|cloud|BA|대한항공|plane,bag|charge,breath|boomer:돌아오는 비행기:지나간 비행기가 되돌아와요|이륙|2.4
유령의 집|빨간 눈이 뜨면 멈춰요|eye|1|palace|DIS|WBD|balloon,ticket|radial,spiral|hoop:불꽃놀이 고리:고리의 빈 곳으로 지나가요|야간 개장|0.55
정전 주의보|등불을 켜야 때릴 수 있어요|lamp|1|server|한국전력|두산에너빌리티|bolt,bulb|zone,radial|zig:고압 전류:꺾이는 전기 사이로 들어가요|고압|0.57
배달 왔어요|회복약 배달부를 막아요|courier|1|subway|UBER|DASH|car,pin|charge,radial|snake:배달 오토바이 꼬리:꼬리를 끊지 말고 바깥으로 돌아요|배차|2.4
조준, 발사|멈춰서 모으고, 움직여서 쏴요|charge|1|roof|한화에어로스페이스|LMT|rocket,gear|breath,zone|strike:유도 로켓:한 방향으로 쭉 움직여요|조준|0.72
에어컨이 너무 세요|서 있을 땅이 점점 좁아져요|shrink|1|glacier|LG전자|CARR|fan,flake|breath,radial|gyre:냉방 소용돌이:총알이 모이기 전에 옆으로|18도|1.25
복사하고 붙여넣기|땀 흘리는 진짜를 찾아요|clone|1|dream|ADBE|ADSK|brush,doc|blink,radial|clone:레이어 분신술:나타난 곳에서 멀어져요|Ctrl+V|0.98
터지는 전파|도는 빛줄기를 피하며 싸워요|beam|1|beach|T|SK텔레콤|phone,wave|spiral,radial|spin:5G 전파 광선:광선보다 앞서 돌아요|통화 중|2.4
감자튀김 대포|빛나는 공을 대포까지 옮겨요|cannon|1|street|MCD|YUM|fries,burger|slam,charge|split:감자튀김 와르르:갈라지기 전에 멀리 떨어져요|바삭|0.34
오르내리는 코인|가격이 바닥일 때만 크게 들어가요|price|1|nasdaq|COIN|MSTR|coin,rocket|radial,spiral|coins:코인 폭포:그림자가 진 곳을 벗어나요|24시간|2.4
금융가의 양봉|초록 봉 위에서만 잘 들어가요|candle|1|floor|GS|MS|bar,bag|zone,breath|march:황금 기둥 행진:줄마다 빈 곳이 하나 있어요|수수료|1.5
금고를 가둬라|지나온 길로 원을 그려 가둬요|fence|1|gold|BAC|WFC|safe,coin|slam,radial|cage:은행 금고 감옥:좁혀 오기 전에 빈 곳으로 나가요|이자|2.4
만년 라이벌 콜라|둘을 함께 쓰러뜨려요|twin|1|oasis|KO|PEP|can,bottle|zone,radial|split:탄산 폭발:거품이 갈라지기 전에 멀어져요|톡 쏘는|0.62
굴착기 철퇴|사슬 철퇴를 휘둘러 맞혀요|tether|1|volcano|CAT|두산밥캣|gear,rock|slam,zone|quake:공사장 지진:갈라지는 길 옆으로 비켜요|공사 중|2.4
다음 화 이어 보기|빛난 순서대로 발판을 밟아요|plate|1|apt|NFLX|SPOT|popcorn,play|radial,spiral|cage:다음 화 감옥:좁혀 오기 전에 빈 곳으로 나가요|몰아 보기|1.29
수정구슬 세상|방향이 반대로 바뀌는 시간이 와요|mirror|1|library|PLTR|CRWD|orb,doc|blink,spiral|weave:예언의 물결:꼬불꼬불한 틈을 따라가요|예측|2.4
환불 대작전|날아오는 상자를 굴러서 돌려보내요|parry|1|vault|COST|TGT|cart,box|spiral,radial|bounce:대용량 상자 튕기기:벽에 맞고 돌아오는 상자를 봐요|묶음 할인|0.74
욕심 많은 유전|금화를 들수록 세지고 느려져요|greed|1|factory|XOM|CVX|barrel,ingot|slam,zone|bomb:유전 폭발:큰 동그라미 사이로 빠져나가요|배럴당|1.43
벤치마크 저울|체력이 많은 쪽만 맞아요|scale|1|chip|AMD|INTC|chip,fan|radial,charge|flower:코어 폭주:날개 사이로 같이 돌아요|오버클럭|0.28
할부 폭탄 돌리기|내게 붙은 폭탄을 넘겨요|pass|1|subway|V|MA|card,coin|charge,blink|boomer:돌아오는 카드값:지나간 카드가 되돌아와요|할부|2.08
카트 대행진|철퇴로 배달부부터 쓸어요|tether,courier|2|floor|WMT|HD|cart,bag|slam,charge|snake:카트 기차:꼬리를 끊지 말고 바깥으로 돌아요|최저가|2.4
메모리 탑|탑을 부순 뒤 색까지 맞춰요|totem,color|2|chip|SK하이닉스|MU|chip,disk|zone,spiral|grid:메모리 칸 폭격:꺼진 칸으로 한 칸씩 옮겨요|8단 적층|2.4
별빛 플래시|조명 안에서, 등 뒤를 노려요|back,light|2|roof|삼성전자|삼성전기|phone,watch|breath,zone|hoop:접히는 화면 고리:고리의 빈 곳으로 지나가요|찰칵|0.84
자율주행 돌진|바위에 박고 배터리 폭탄을 넘겨요|lure,pass|2|volcano|TSLA|현대차|car,battery|charge,slam|zig:급커브 드리프트:꺾이는 길 사이로 들어가요|자율주행|2.04
웨이퍼 궤도|울타리와 블랙홀로 가둬요|fence,hole|2|moon|TSM|ASML|disk,chip|spiral,pull|gyre:웨이퍼 회전:총알이 모이기 전에 옆으로|2나노|0.49
거울 속 아바타|거꾸로 움직이며 진짜를 찾아요|mirror,clone|2|dream|META|SNAP|vr,heart|blink,radial|weave:좋아요 물결:꼬불꼬불한 틈을 따라가요|좋아요|0.3
발사 십 초 전|과거의 나를 피해 연료를 날라요|cannon,ghost|2|space|SPCX|RKLB|rocket,star|breath,charge|boomer:돌아오는 로켓:쏘아 올린 로켓이 되돌아와요|발사|1.04
당일 배송 정글|배달을 막고 드럼통을 터뜨려요|courier,keg|3|jungle|AMZN|EBAY|box,drone|minion,zone|coins:상자 산더미:그림자가 진 곳을 벗어나요|당일 배송|2.4
세 개의 GPU|광선을 피하며 GPU 셋을 부숴요|totem,beam|3|chip|NVDA|SMCI|chip,fan|spiral,breath|spin:GPU 광선:광선보다 앞서 돌아요|연산 중|1.12
엑셀의 방|초록 칸 위에서 순서를 외워요|candle,plate|3|server|MSFT|CRM|cell,doc|zone,breath|grid:엑셀 셀 폭격:꺼진 칸으로 한 칸씩 옮겨요|=SUM(A1)|0.34
검색 순위 전쟁|조명 안에서 1위부터 쓰러뜨려요|order,light|3|library|GOOGL|RDDT|play,lens|minion,spiral|volley:쇼츠 총돌진:세 줄 모두 틈이 있어요|검색 1위|0.34
한밤의 신제품 발표|멈출 때와 쏠 때를 가려요|charge,eye|3|apt|AAPL|DELL|phone,watch|breath,radial|cage:생태계 감옥:좁혀 오기 전에 빈 곳으로 나가요|신제품|2.4
반도체 총집합|칩 대장 다섯이 차례로 나와요|beam|3|chip|AVGO|QCOM|@semi|radial,spiral|grid:회로 폭격:꺼진 칸으로 한 칸씩 옮겨요|반도체|2.4
배당 가치주 총집합|느리지만 단단한 대장 넷이에요|totem|3|oasis|SCHD|O|@div|zone,slam|snake:배당금 행렬:꼬리를 끊지 말고 바깥으로 돌아요|배당|1.0
바이오 헬스케어 총집합|약과 치료의 대장 다섯이에요|stance|3|jungle|LLY|PFE|@bio|radial,breath|split:알약 쪼개기:갈라지기 전에 멀리 떨어져요|임상|1.44
금융의 킹|왕의 금고를 지키는 넷을 넘어요|scale|3|palace|BRKB|AXP|@fin|slam,radial|stomp:복리의 발걸음:고리와 고리 사이가 안전해요|복리|0.92
나스닥 기술주 총집합|빅테크 일곱이 차례로 나와요|courier|3|space|QQQ|ORCL|@big7|radial,zone|bomb:빅테크 합동 폭격:큰 동그라미 사이로 빠져나가요|나스닥|1.84
S&P 500 총집합|업종 대장이 모두 몰려와요|lure,shrink|3|floor|SPY|DIA|@spx|radial,spiral|flower:오백 기업 총공세:날개 사이로 같이 돌아요|S&P 500|2.4
한국 총집합|한국 대표 여섯이 차례로 나와요|lamp|3|street|코스피200|코스닥150|@kr|charge,radial|hoop:상한가 고리:고리의 빈 곳으로 지나가요|국가 대표|2.4
미국 종목 전집합|미국 시장 전체가 움직여요|price,beam|3|nasdaq|VTI|IWM|@us|spiral,zone|meteor:개장 종 유성우:동그라미 밖으로 계속 움직여요|미국 전체|0.83
전 종목 전 졸병 출동|지금까지 만난 모두가 몰려와요|shrink|3|deep|KORU|SOXL|@all|minion,spiral|bounce:세 배 튕기기:벽에 맞고 돌아오는 총알을 봐요|세 배|1.57
레버가치전문가|배운 것을 모두 써서 스승을 넘어요|price,shrink|3|beach|레버가치전문가|TQQQ|@all|radial,charge|zig:상승 전환 번개:꺾이는 번개 사이로 들어가요|저점 매수|1.99
번호표를 뽑으세요|1번 승객부터 차례로 쓰러뜨려요|order|2|cloud|DAL|UAL|plane,bag,#여행|charge,radial|boomer:돌아오는 비행기:지나간 비행기가 되돌아와요|탑승|1.5
동전 넣고 한 판|빛난 순서대로 발판을 밟아요|plate|2|arcade|NTDOY|넷마블|capsule,star,#엔터게임|radial,spiral|bounce:벽돌 깨기 공:벽에 맞고 돌아오는 공을 봐요|한 판 더|1.5
하나 사면 하나 더|대장과 같은 색 발판을 밟아요|color|2|mart|BGF리테일|GS리테일|onigiri,cup,#소비재|zone,radial|volley:진열대 와르르:줄 사이 빈틈으로 빠져나가요|1+1|1.5
큰돈의 유혹|금화를 들수록 세지고 느려져요|greed|2|casino|LVS|강원랜드|dice,coin,#여행|radial,spiral|coins:잭팟 폭포:그림자가 진 곳을 벗어나요|잭팟|1.5
출항의 뱃고동|드럼통을 대장 옆에서 터뜨려요|keg|2|beach|HMM|한화오션|box,barrel,#조선해운|slam,zone|tide:큰 파도:물결 사이 틈으로 지나가요|컨테이너|1.5
문이 닫힙니다|빨강은 멀리, 파랑은 가까이|stance|2|palace|HLT|호텔신라|bag,bulb,#여행|radial,blink|stomp:층간 소음:고리와 고리 사이가 안전해요|체크인|1.5
앙코르를 외쳐라|조명 안에서 싸우면 훨씬 세져요|light|2|stage|SONY|에스엠|mic,music,#엔터게임|spiral,radial|flower:조명 폭죽:날개 사이로 같이 돌아요|앙코르|1.5
메스와 로봇 팔|철퇴를 휘둘러 맞혀요|tether|2|server|ISRG|MDT|syringe,robot,#의료|zone,charge|grid:정밀 레이저:꺼진 칸으로 한 칸씩 옮겨요|정밀|1.5
연장전의 사나이|총알을 굴러서 되돌려 보내요|parry|2|field|EA|TTWO|soccer,shoe,#엔터게임|charge,radial|tri:헛다리 짚기:세 번 달려와요. 화살표 옆으로|로스타임|1.5
황금 신전의 주인|토템 셋을 부숴야 보호막이 풀려요|totem|3|gold|GLD|NEM|ingot,rock,#원자재,#소재|slam,zone|quake:신전 붕괴:갈라지는 길 옆으로 비켜요|순금|1.5
낯선 집의 초인종|분신 속에서 진짜를 찾아요|clone|2|apt|ABNB|하나투어|bag,pin,#인터넷|blink,radial|weave:이불 물결:꼬불꼬불한 틈을 따라가요|슈퍼 호스트|1.5
받는 분이 누구시죠|회복약 배달부를 막아요|courier|2|factory|FDX|UPS|box,truck,#산업|minion,zone|snake:상자 기차:꼬리를 끊지 말고 바깥으로 돌아요|반품|1.5
정답입니다|번쩍이는 눈이 뜨면 멈춰요|eye|2|library|DUOL|키움증권|book,note,#금융|radial,zone|hoop:보너스 문제:고리의 빈 곳으로 지나가요|하루 한 번|1.5
무대 위의 단 하나|등불을 켜야 때릴 수 있어요|lamp|2|stage|LYV|WMG|ticket,mic,#엔터게임|breath,radial|spin:서치라이트:광선보다 앞서 돌아요|전석 매진|1.5
방화벽을 뚫어라|도는 빛줄기를 피하며 싸워요|beam|2|nasdaq|PANW|FTNT|robot,orb,#보안,#소프트웨어|spiral,zone|cage:방화벽 감옥:좁혀 오기 전에 빈 곳으로 나가요|차단|1.5
여름 한정 빙수|안전한 원이 점점 좁아져요|shrink|2|snow|빙그레|롯데웰푸드|icebar,flake,#식음료|breath,radial|split:얼음 조각:갈라지기 전에 멀리 떨어져요|꽁꽁|1.5
다음 역은 종점|돌진하는 대장을 바위에 박아요|lure|2|subway|현대로템|UNP|loco,gear,#산업|charge,slam|zig:급행열차:꺾이는 길 사이로 들어가요|급행|1.5
공포에 사라|가격이 바닥일 때만 크게 들어가요|price|2|apt|UVXY|신세계|spook,balloon,#레버리지|blink,spiral|gyre:비명 소용돌이:총알이 모이기 전에 옆으로|공포|1.5
작은 한 걸음|블랙홀이 터질 때 대장을 올려요|hole|2|moon|LUNR|RDW|moonb,rocket,#우주방산|radial,pull|meteor:운석 비:동그라미 밖으로 계속 움직여요|착륙|1.5
코인 은하|코인 대장 다섯이 섬마다 기다려요|candle|3|space|BTC|CONL|coin,rocket,#코인|radial,spiral|meteor:코인 유성우:동그라미 밖으로 계속 움직여요|24시간|1.5
우유 있는 분|움직이는 드럼통을 터뜨려요|keg|2|street|삼양식품|CJ제일제당|ramen,bottle,#식음료|breath,zone|volley:매운 면발 폭우:줄 사이 빈틈으로 빠져나가요|불맛|1.5
밤에만 나타나는 무늬|지나온 길로 원을 그려 가둬요|fence|2|field|DE|DBA|corn,gear,#원자재|slam,charge|march:수확기 행진:줄마다 빈 곳이 하나 있어요|풍년|1.5
달콤한 강물|빛나는 공을 대포까지 옮겨요|cannon|2|candy|HSY|MDLZ|choco,cookie,#식음료|zone,slam|bomb:초콜릿 분수:큰 동그라미 사이로 빠져나가요|달콤|1.5
뽀득뽀득 대작전|두 형제를 함께 쓰러뜨려요|twin|2|bath|아모레퍼시픽|에이피알|duck,bubble,#패션뷰티|radial,zone|hoop:비눗방울 고리:고리의 빈 곳으로 지나가요|촉촉|1.5
해가 지기 전에|초록 봉 위에서만 잘 들어가요|candle|2|oasis|FSLR|ENPH|bulb,bolt,#배터리|breath,spiral|strike:햇살 조준:한 방향으로 쭉 움직여요|일조량|1.5
발 크기가 몇이세요|과거의 나와 협공해요|ghost|2|candy|CROX|ONON|clog,shoe,#패션뷰티|slam,charge|stomp:발 구르기:고리와 고리 사이가 안전해요|말랑|1.5
옥상까지 몇 층|조명 안에서 싸우면 훨씬 세져요|light|3|palace|MAR|BKNG|bag,bulb,#여행,#리츠|radial,zone|grid:객실 불 끄기:꺼진 칸으로 한 칸씩 옮겨요|스위트룸|1.5
신호가 끊겼습니다|멈춰서 모으고, 움직여서 쏴요|charge|3|space|ASTS|ACHR|drone,wave,#통신,#우주방산|spiral,radial|spin:위성 광선:광선보다 앞서 돌아요|교신|1.5
태엽을 감아라|저울처럼 번갈아 깎아요|scale|3|factory|BOTZ|TER|robot,gear,#신기술|charge,zone|march:로봇 행진:줄마다 빈 곳이 하나 있어요|충전 완료|1.5
세계 시장 일주|나라마다 다른 대장 여섯을 만나요|mirror|3|street|VT|EEM|globe,bag,#지수ETF|radial,spiral|flower:전 세계 불꽃:날개 사이로 같이 돌아요|시차|1.5
${ROWS3}`.split('\n').map(l => l.split('|'));
/** 대장의 마당이 바뀔 때마다 문제와 대장이 바뀌는 단계. [기업, 문제들, 공격, 필살기 꼴:이름:피하는 법, 따라다니는 말] */
export const PHASE = {
  41: [['SK하이닉스', ['color'], 'zone,spiral', 'grid:메모리 칸 폭격:꺼진 칸으로 한 칸씩 옮겨요', '적층'], ['삼성전자', ['back'], 'breath,zone', 'hoop:접히는 화면 고리:고리의 빈 곳으로 지나가요', '찰칵'], ['TSM', ['fence'], 'spiral,pull', 'gyre:웨이퍼 회전:총알이 모이기 전에 옆으로', '2나노'], ['AVGO', ['lamp'], 'zone,breath', 'march:신호 기둥:줄마다 빈 곳이 하나 있어요', '연결됨'], ['NVDA', ['beam'], 'spiral,breath', 'spin:GPU 광선:광선보다 앞서 돌아요', '연산 중']],
  42: [['KO', ['totem'], 'zone,radial', 'split:탄산 폭발:거품이 갈라지기 전에 멀어져요', '톡 쏘는'], ['PG', ['color'], 'radial,zone', 'tide:거품 파도:물결 사이 틈으로 지나가요', '뽀득'], ['XOM', ['keg'], 'zone,slam', 'bomb:유전 폭발:큰 동그라미 사이로 빠져나가요', '배럴당'], ['SCHD', ['greed'], 'slam,radial', 'snake:배당금 행렬:꼬리를 끊지 말고 바깥으로 돌아요', '배당']],
  43: [['셀트리온', ['order'], 'radial,minion', 'volley:주사기 화살비:세 줄 모두 틈이 있어요', '바이오'], ['삼성바이오로직스', ['cannon'], 'zone,breath', 'strike:배양 탱크 조준:한 방향으로 쭉 움직여요', '생산'], ['JNJ', ['totem'], 'radial,slam', 'hoop:반창고 고리:고리의 빈 곳으로 지나가요', '반창고'], ['UNH', ['courier'], 'zone,radial', 'march:보험 서류 기둥:줄마다 빈 곳이 하나 있어요', '보험'], ['LLY', ['stance'], 'radial,breath', 'split:알약 쪼개기:갈라지기 전에 멀리 떨어져요', '하루 한 번']],
  44: [['V', ['pass'], 'charge,blink', 'boomer:돌아오는 카드값:지나간 카드가 되돌아와요', '할부'], ['GS', ['candle'], 'zone,breath', 'coins:황금 폭포:그림자가 진 곳을 벗어나요', '수수료'], ['JPM', ['fence'], 'slam,radial', 'cage:은행 금고 감옥:좁혀 오기 전에 빈 곳으로 나가요', '이자'], ['BRKB', ['scale'], 'slam,radial', 'stomp:복리의 발걸음:고리와 고리 사이가 안전해요', '복리']],
  45: [['META', ['mirror'], 'blink,radial', 'weave:좋아요 물결:꼬불꼬불한 틈을 따라가요', '좋아요'], ['TSLA', ['lure'], 'charge,slam', 'zig:급커브 드리프트:꺾이는 길 사이로 들어가요', '자율주행'], ['AMZN', ['courier'], 'minion,zone', 'coins:상자 산더미:그림자가 진 곳을 벗어나요', '당일 배송'], ['NVDA', ['beam'], 'spiral,breath', 'spin:GPU 광선:광선보다 앞서 돌아요', '연산 중'], ['MSFT', ['candle'], 'zone,breath', 'grid:엑셀 셀 폭격:꺼진 칸으로 한 칸씩 옮겨요', '=SUM(A1)'], ['GOOGL', ['light'], 'minion,spiral', 'volley:쇼츠 총돌진:세 줄 모두 틈이 있어요', '검색 1위'], ['AAPL', ['eye'], 'breath,radial', 'cage:생태계 감옥:좁혀 오기 전에 빈 곳으로 나가요', '신제품']],
  46: [['SPY', ['shrink'], 'radial,charge', 'stomp:오백 기업 행진:고리와 고리 사이가 안전해요', 'S&P 500'], ['CAT', ['tether'], 'slam,zone', 'quake:공사장 지진:갈라지는 길 옆으로 비켜요', '산업재'], ['WMT', ['back'], 'charge,slam', 'snake:카트 기차:꼬리를 끊지 말고 바깥으로 돌아요', '소비재'], ['NFLX', ['plate'], 'radial,spiral', 'weave:몰아 보기 물결:꼬불꼬불한 틈을 따라가요', '통신'], ['SPY', ['parry', 'shrink'], 'spiral,radial', 'flower:오백 기업 총공세:날개 사이로 같이 돌아요', 'S&P 500']],
  47: [['카카오', ['stance'], 'pull,radial', 'weave:말풍선 물결:꼬불꼬불한 틈을 따라가요', '읽음'], ['LG에너지솔루션', ['keg'], 'zone,slam', 'bomb:배터리 폭발:큰 동그라미 사이로 빠져나가요', '충전'], ['현대차', ['lure'], 'charge,slam', 'tri:풀 가속 삼연격:세 번 달려와요. 화살표 옆으로', '가속'], ['한화에어로스페이스', ['charge'], 'breath,zone', 'strike:유도 로켓:한 방향으로 쭉 움직여요', '조준'], ['SK하이닉스', ['totem'], 'zone,spiral', 'grid:메모리 칸 폭격:꺼진 칸으로 한 칸씩 옮겨요', '적층'], ['삼성전자', ['light'], 'breath,zone', 'hoop:접히는 화면 고리:고리의 빈 곳으로 지나가요', '찰칵']],
  48: [['DIA', ['candle'], 'slam,radial', 'march:다우 기둥 행진:줄마다 빈 곳이 하나 있어요', '다우'], ['IWM', ['clone'], 'blink,radial', 'clone:작은 기업 분신술:나타난 곳에서 멀어져요', '러셀'], ['QQQ', ['mirror'], 'spiral,zone', 'zig:나스닥 급등락:꺾이는 길 사이로 들어가요', '나스닥'], ['SPY', ['scale'], 'radial,charge', 'flower:오백 기업 총공세:날개 사이로 같이 돌아요', 'S&P 500'], ['VTI', ['price', 'beam'], 'spiral,zone', 'meteor:개장 종 유성우:동그라미 밖으로 계속 움직여요', '미국 전체']],
  49: [['TQQQ', ['shrink'], 'charge,radial', 'tri:세 배 돌진:세 번 달려와요. 화살표 옆으로', '나스닥 세 배'], ['SOXL', ['lamp'], 'spiral,breath', 'spin:세 배 회로 광선:광선보다 앞서 돌아요', '반도체 세 배'], ['KORU', ['eye'], 'minion,spiral', 'bounce:세 배 튕기기:벽에 맞고 돌아오는 총알을 봐요', '한국 세 배'], ['곱버스', ['mirror'], 'blink,spiral', 'gyre:거꾸로 소용돌이:총알이 모이기 전에 옆으로', '거꾸로 두 배']],
  50: [['레버가치전문가', ['light'], 'radial,zone', 'tide:모히토 파도:물결 사이 틈으로 지나가요', '모히토'], ['레버가치전문가', ['price'], 'zone,spiral', 'weave:파동 타기:꼬불꼬불한 틈을 따라가요', '파동'], ['레버가치전문가', ['back', 'shrink'], 'breath,zone', 'zig:상승 전환 번개:꺾이는 번개 사이로 들어가요', '지지선'], ['레버가치전문가', ['clone'], 'spiral,radial', 'tri:세 배 돌진:세 번 달려와요. 화살표 옆으로', '레버리지'], ['레버가치전문가', ['charge', 'beam'], 'spiral,radial', 'flower:황금 불꽃:날개 사이로 같이 돌아요', '황금']],
  70: [['BTC', ['candle'], 'radial,zone', 'meteor:코인 유성우:동그라미 밖으로 계속 움직여요', '반감기'], ['ETH', ['stance'], 'spiral,pull', 'gyre:가스비 소용돌이:총알이 모이기 전에 옆으로', '가스비'], ['SOL', ['lamp'], 'breath,radial', 'spin:초고속 광선:광선보다 앞서 돌아요', '초고속'], ['XRP', ['color'], 'zone,blink', 'tide:송금 물결:물결 사이 틈으로 지나가요', '송금'], ['DOGE', ['lure'], 'charge,radial', 'tri:달까지 점프:세 번 달려와요. 화살표 옆으로', '달까지']],
  80: [['EWY', ['light'], 'charge,radial', 'hoop:상모 돌리기:고리의 빈 곳으로 지나가요', '한국'], ['EWJ', ['eye'], 'blink,zone', 'flower:여름 축제 불꽃:날개 사이로 같이 돌아요', '일본'], ['FXI', ['totem'], 'slam,radial', 'snake:연등 행렬:꼬리를 끊지 말고 바깥으로 돌아요', '중국'], ['INDA', ['color'], 'zone,spiral', 'weave:물감 축제:꼬불꼬불한 틈을 따라가요', '인도'], ['EEM', ['keg'], 'slam,zone', 'split:열대 과일 폭발:갈라지기 전에 멀리 떨어져요', '신흥국'], ['VT', ['scale'], 'radial,spiral', 'bomb:지구 반대편:큰 동그라미 사이로 빠져나가요', '전 세계']]
};
Object.assign(PHASE, PHASE3);
/** 한 판 길이(초)와 대장에게 쓸 시간 */
export const LEN = s => s < 3 ? 60 : s < 11 ? 66 : s < 31 ? 72 : 78, LIMIT = (s, mid) => s < 6 ? 110 : mid ? s < 31 ? 60 : 65 : PHASE[baseOf(s)] ? 170 : s < 31 ? 80 : 95;
/** 별 셋: 깨기 · 이 시간(초) 안에 · 이만큼만 맞고 */
const HITL = '5,6,3,6,3,10,13,8,5,22,13,3,27,20,15,5,19,3,5,3,23,3,13,3,16,6,28,3,3,7,8,3,21,30,18,3,10,30,28,8,8,7,8,12,5,9,5,18,9,22'.split(',').map(Number);
const PARS = '60,70,100,100,110,110,150,140,100,140,120,150,130,130,120,160,120,140,130,140,150,160,150,170,160,180,170,160,120,170,190,140,290,170,180,180,160,190,170,130,170,180,180,180,180,180,170,190,240,220'.split(',').map(Number);
/* ── 2막 '하늘 위 월가': 51단계부터 끝이 없다. 손으로 만든 50판이 바퀴마다 새 순서로 나오고, 판마다 시장 이변이 붙는다(shared/sky.js).
   51~80은 2막 새 판(stages2.js), 81~100은 업종 마을과 최종전(stages3.js, trial3.js)이다. 101부터는 51~99의 판이 쉰 단계 바퀴마다 새 순서로 나오고 마지막은 늘 최종전이다. 몇 단계든 누구에게나 같은 판이다. baseOf = 그 단계가 빌려 쓰는 1~50단계 판. 쉰 판마다 마지막은 늘 스승(50)이다 */
export const TOP = 999;
const H32 = n => { n = Math.imul(n ^ (n >>> 15), 2246822519); n = Math.imul(n ^ (n >>> 13), 3266489917); return (n ^ (n >>> 16)) >>> 0; }, LOOPS = [];
const loopOf = c => { if (LOOPS[c]) return LOOPS[c]; const sh = (L, sd) => { const a = L.slice(); for (let i = a.length - 1; i > 0; i--) { const j = H32(sd * 131 + i * 7 + 11) % (i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }, G = sh([41, 42, 43, 44, 45, 46, 47, 48, 49, 60, 70, 80, 90], c * 3 + 1), gate = G.slice(0, 4), rest = sh(Array.from({ length: 49 }, (_, i) => i + 51).filter(k => k % 10), c * 3 + 2), o = []; for (let i = 0; i < 50; i++) o.push(i === 49 ? END : i % 10 === 9 ? gate.shift() : rest.shift()); return LOOPS[c] = o; };
export const baseOf = s => { s = Math.max(1, Math.floor(s) || 1); return s <= MADE ? s : loopOf(Math.floor((s - MADE - 1) / 50))[(s - MADE - 1) % 50]; };
export const PAR = s => PARS[baseOf(s) - 1] || 200, HITS = s => (HITL[baseOf(s) - 1] || 7) + (s > LAST ? 3 : 0);
export const CHAP = [['개미, 시장에 가다', 1], ['금고의 비밀', 11], ['사라진 막차', 21], ['얼어붙은 시장', 31], ['월가의 꼭대기', 41]];
export const SKY = ['구름 위 거래소', '성층권 객장', '달빛 선물 시장', '별똥별 파생 거리', '은하 본점'], chapOf = s => s > LAST ? SKY[Math.floor((s - LAST - 1) / 10) % 5] : CHAP[Math.min(4, Math.floor((Math.max(1, s) - 1) / 10))][0];
/** 대장 체력 배율(모든 단계 같음). 세기는 단계마다 맞을 때의 아픔으로 맞춘다 */
export const BOSSK = 1;
/** 총알 한 대가 내 체력의 몇 배인가(권장 힘일 때). 단계가 오를수록 아파지고, 단계마다 모의전으로 잰 배율을 곱한다 */
export const hurtOf = s0 => { const s = baseOf(s0), v = hurt1(s); return s0 > LAST ? Math.min(.58, (s === LAST ? v * .7 : .18 * Math.min(2.2, Math.max(1.4, at(s).hurt))) * (LOOPK[s] || 1.3) * (s0 % 10 === 0 && s !== LAST ? 1.1 : 1)) : v; };
/** 2막 대장 체력 배율: 맞출 데 없는 판도 오래 버티게 */
export const bulkOf = s0 => s0 > LAST ? LOOPB[baseOf(s0)] || 1 : 1;
export const LOOPB = { 51: 1.25, 52: 1.4, 55: 1.2, 56: 1.5, 57: 1.5, 64: 1.2, 65: 1.5, 66: 1.4, 70: 1.15, 1: 1.5, 3: 1.5, 4: 1.4, 5: 1.6, 6: 1.6, 8: 1.4, 9: 1.7, 12: 1.4, 20: 1.3, 22: 1.2, 25: 1.4, 29: 1.3, 11: 1.5, 2: 1.4,
  81: 2.2, 82: 1.1, 83: .65, 84: 1.9, 85: 2, 86: 1.8, 87: 1.25, 88: 1.35, 89: 1.1, 90: 1.35, 91: .85, 92: 3.2, 95: 1.1, 96: 1.2, 97: 1.1, 98: .9, 99: 1.9, 100: 1.5 };
/** 2막에서 판마다 어려움을 고르게 맞춘 배율(모의전으로 잼) */
export const LOOPK = { 27: .75, 31: .85, 34: .6, 35: 1, 17: 1, 21: 1.1, 33: 1, 48: .85, 43: 1, 46: 1.6, 52: 1.9, 55: 1.9, 56: 1.8, 57: 1.7, 59: 1.3, 60: 1.3, 61: 1, 62: 1.9, 63: 1.6, 64: 1.5, 65: 1.9, 66: 1.6, 68: 1.9, 70: 1.1, 72: 1.6, 76: 1.5, 77: .8, 78: 1.9, 79: .65, 80: 1.1, 58: .9, 38: .8, 39: .8, 50: .5,
  81: 4, 82: 4.6, 83: 2.6, 84: 3.8, 85: 4.2, 86: 1.7, 87: 3.8, 88: 2, 89: 2.5, 90: 2.3, 91: 2.8, 92: 2.5, 93: 4.5, 94: 2.4, 95: 3.3, 96: 1.6, 97: 3.4, 98: 3, 99: 4, 100: 1.25 };
const hurt1 = s => (.075 + .105 * ((Math.min(LAST, s) - 1) / 49) ** .8) * Math.min(s === LAST ? 3 : 1.6 + .6 * (s / LAST) ** 2, at(s).hurt);
/** 아픔만으로 모자라는 단계는 대장이 손을 더 자주 쓴다(1~1.5배) */
export const pressOf = s0 => { const s = baseOf(s0); return s0 > LAST ? Math.max(1.2, press1(s)) : press1(s); };
const press1 = s => Math.min(s === LAST ? 1.7 : 1.5, 1 + Math.max(0, at(s).hurt - 1.6) * .42);
/** 문제를 못 풀어도 들어가는 피해. 처음에는 넉넉하고 갈수록 줄어든다 */
export const softOf = s => s > LAST ? .05 : soft1(s);
const soft1 = s => s <= 3 ? .45 : s <= 5 ? .36 : s <= 10 ? .26 : s <= 20 ? .17 : s <= 30 ? .12 : s <= 40 ? .08 : .05;
const sg = t => { const [k, n, say] = t.split(':'); return { k, n, say: say || SAYS[k] || '' }; }, C_ = [];
export const at = s => { s = Math.min(TOP, Math.max(1, Math.floor(s) || 1)); if (C_[s]) return C_[s]; if (s > MADE) return C_[s] = { ...at(baseOf(s)), s, base: baseOf(s) }; const q = R[s - 1]; return C_[s] = { s, n: q[0], p: q[1], k: q[2] ? q[2].split(',') : [], lv: +q[3], map: q[4], boss: q[5], mid: q[6], foe: q[7], at: q[8].split(','), sg: sg(q[9]), tag: q[10], hurt: +q[11], rule: 'none', ph: PHASE[s] ? PHASE[s].map(p => ({ boss: p[0], k: p[1], at: p[2].split(','), sg: sg(p[3]), tag: p[4] })) : null }; };
/** 별 저장: {단계: 비트}. 1 깨기, 2 시간, 4 덜 맞기 */
export const starBits = (s, t, hits) => 1 | (t <= PAR(s) ? 2 : 0) | (hits <= HITS(s) ? 4 : 0), countBits = b => (b & 1) + (b >> 1 & 1) + (b >> 2 & 1);
export function fixStars(o) { const r = {}; if (o && typeof o === 'object' && !Array.isArray(o)) for (const k in o) { const s = +k, b = o[k] & 7; if (Number.isInteger(s) && s >= 1 && s <= TOP && b) r[s] = b | 1; } return r; }
export const starSum = o => Object.values(o || {}).reduce((a, b) => a + countBits(b), 0);
