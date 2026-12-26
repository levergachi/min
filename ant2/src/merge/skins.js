// 켤 때는 쓰지 않는 도구다: 새 종목의 모습을 뽑을 때만 쓰고 결과는 looks.js 에 적어 둔다.
// 종목 → 종족·색·이름. 회사가 하는 일에서 생김새를 고른다(로고·상표·마스코트는 쓰지 않는다).
// 유명한 종목은 손으로, 나머지는 '하는 일' 낱말 규칙 + 정해진 씨앗으로 고른다. 같은 분야에서 같은 생김새가 나오지 않게 겹침을 센다.
/** 색 묶음 [몸, 배, 포인트] */
export { PAL } from './looks.js?v=m2-12';
import { PAL } from './looks.js?v=m2-12';

// 티커 종족 색번호 모양번호 떠다니는조각 [손에 든 것]=이름
const HAND_ = `
QQQ loong 2 0 5=나스닥 100 청룡|SOXL wyvern 1 1 3=3배 반도체 와이번|SCHD turtle 15 0 1=배당 방패 거북|TQQQ phoenix 3 1 3=3배 나스닥 불사조|GLD golem 6 1 0=황금 금괴 골렘|SPY angel 13 1 2=S&P 500 수호 천사
NVDA dragon 23 7 4=칩 비늘 용|TSLA mech 5 1 5=전기차 번개 메카|AMZN drone 7 4 0=배송 드론 군주|TLT tower 25 0 0=장기국채 성채지기|JEPQ treant 12 0 1=커버드콜 과수원 정령|VOO knight 1 0 2=초저비용 500 성기사|DIA king 7 0 0=다우 30 노왕
IWM bee 16 1 0=러셀 2000 벌떼 대장|QLD eagle 3 1 5=2배 나스닥 매|UPRO knight 4 1 4=3배 S&P 폭주 기사|KORU tiger 3 4 5=코리아 3배 호랑이|TSLL volt 16 0 5=2배 테슬라 번개 정령|NVDL wyvern 20 0 4=2배 GPU 돌격 와이번|SQQQ shark 7 1 5=3배 인버스 역주행 상어
JEPI penguin 13 2 1=저변동 얼음 펭귄|SGOV bag 5 2 1=초단기 국채 돈주머니|TMF mage 4 4 2=3배 장기국채 유성 술사|TSM mage 15 1 0 disc=웨이퍼 주조 대마법사|삼성전자 mech 2 5 4=종합 전자 거신|SK하이닉스 loong 1 2 3 slab=HBM 적층 화룡|ASML unicorn 21 3 0=EUV 빛의 기린
AAPL king 11 1 0 phone=거울 세계의 여왕|AVGO golem 17 0 0 hammer=맞춤칩 대장장이 골렘|MSFT nimbus 13 1 0=클라우드 폭풍 정령|PLTR alien 10 2 0 orb=데이터 작전 외계 참모|META fox 23 1 2=가상 세계 분신 여우|GOOGL owl 16 1 0 lantern=무엇이든 찾는 부엉이 탐정|AMD mantis 17 1 3=쌍검 코어 사마귀
COIN ship 2 2 1=코인 항해 돛배|MSTR bull 3 1 1=디지털 금고 황소|NFLX ghost 19 6 2=밤샘 상영 유령|IONQ cat 4 1 0 orb=양자 고양이|RKLB rocket 5 3 5=로켓 발사 대장|LLY mage 8 5 0 flask=기적의 연금 마녀|COST bear 12 4 1 box=대용량 창고 곰|BTC dragon 6 1 1=비트 황금용
KO water 24 1 0=탄산 물 정령|JNJ angel 22 0 0=반창고 천사|JPM dragon 19 0 1 safe=금고 지키는 용|V rabbit 7 2 4 bolt=결제 번개 토끼|WMT bag 15 0 1=최저가 장바구니 정령|XOM flame 1 1 3=유전 불꽃 정령|NKE wolf 5 5 5=질주 운동화 늑대|MCD bowl 3 2 0=버거 만찬 대장
SBUX bowl 24 1 0=새벽 원두 컵 정령|BA eagle 13 0 0=구름 위 비행 독수리|UNH turtle 2 1 0 umbrella=우산 보험 거북|BRKB hermit 12 0 1 book=가치 투자 신선|SMH beetle 15 0 4=반도체 군단장 풍뎅이|ARKK fairy 4 0 2=혁신을 보는 별 요정|SLV archer 5 9 0=은빛 달 궁수|USO slime 10 6 1=원유 슬라임
ETH golem 21 1 0=스마트 계약 수정 골렘|UVXY imp 19 1 3 scythe=공포 지수 낫 악마|현대차 racer 2 5 5=질주 자동차 정령|네이버 octopus 0 1 0 book=지식 바다 문어|카카오 penguin 12 2 0 mic=수다쟁이 펭귄|LG에너지솔루션 bot 14 2 5 battery=급속 충전 로봇|한화에어로스페이스 wyvern 10 1 3 cannon=하늘 포병 와이번
한화오션 seaking 2 0 0 anchor=조선소 용왕|삼성바이오로직스 moth 13 1 0 dna=유전자 나비 술사|KB금융 cat 6 2 1 coin=복 부르는 금고 고양이|XMAS rabbit 1 0 2 box=산타 랠리 토끼
ISRG surgeon 11 1 0=여러 팔 수술 로봇|INTC knight 2 3 4 chip=중앙처리 근위 기사|QCOM satellite 14 0 0=무선 신호 위성|MU golem 23 2 4 slab=메모리 벽돌 골렘|ARM octopus 23 3 0 chip=설계도 여덟 팔 박사|AMAT bot 5 1 0=증착 장인 로봇|LRCX mantis 5 0 0=식각 칼날 사마귀|KLAC owl 13 1 0=불량 찾는 부엉이
SMCI tower 10 2 4=서버 탑 거인|SNDK golem 25 1 0=모래 기억 골렘|CRM nimbus 8 2 0=고객 구름 정령|ADBE fox 14 1 2 fan=그림 붓 여우|ORCL hermit 1 2 0 book=데이터 신전 신선|NOW bot 9 3 0=업무 자동화 로봇|SNOW bear 18 2 0 ice=눈송이 데이터 북극곰|NET nimbus 3 1 5=번개 전송 구름|SHOP bag 20 1 1=가게 차려 주는 수레 정령
APP rabbit 23 1 5=앱 튀기는 토끼|OKLO volt 9 1 0 orb=꼬마 원자로 번개|IBM golem 7 1 4=계산하는 거인 골렘|TEM owl 9 3 0 book=의료 데이터 부엉이|UBER racer 10 4 5=부르면 오는 자동차 정령|ABNB tower 22 0 0=어디든 내 집 정령|SPOT phoenix 4 1 2 mic=노래하는 봉황|BABA mage 3 0 1 coin=보물 상점 도사|DUOL eagle 21 3 0 book=외국어 매 선생
CRWD eagle 1 1 3=사이버 파수 매|PANW knight 10 5 0=방화벽 문지기 기사|FTNT tower 1 1 0 shield=보안 요새 정령|RDDT alien 3 1 5=수다 광장 외계인|CPNG drone 2 6 5=새벽 배송 드론|RIVN bear 0 2 0 lantern=캠핑 트럭 곰|F bull 2 2 0=픽업트럭 황소|GM mech 7 0 0=자동차 왕국 메카|TM turtle 1 4 5=오래 달리는 거북 장인
RACE tiger 1 2 3=붉은 질주 표범|GEV dragon 9 4 0=바람과 전기의 용|CEG golem 9 1 0 orb=원자로 수호 골렘|VST volt 1 0 5=발전소 번개 대장|NEE treant 0 1 0=바람 농장 나무 정령|CCJ slime 20 4 0=우라늄 빛 슬라임|CVX flame 2 0 3=푸른 유전 불꽃|GS king 19 2 1=투자은행 황금왕|MS wolf 10 4 4=월가의 회색 늑대
BLK whale 7 1 1=세계 자산 고래|HOOD rogue 0 1 5=수수료 없는 그림자 도적|MA imp 3 0 1 coin=결제 불씨 악마|AXP knight 13 4 1 shield=여행 카드 기사|PYPL penguin 2 2 1 phone=송금 배달 펭귄|SOFI fairy 13 1 1=학자금 은행 요정|CRCL coiny 13 8 1=달러 코인 동전 정령|NVO penguin 9 1 0 flask=북쪽 나라 약사 펭귄
PFE angel 2 2 0 shield=백신 방패 천사|MRNA moth 14 1 0 dna=설계도 백신 나비|REGN archer 23 1 0=항체 화살 궁수|VRTX fairy 21 3 0 dna=유전자 고치는 요정|CRSP mantis 8 0 0 dna=유전자 가위 사마귀|TMO octopus 5 2 0 flask=실험실 여덟 팔 조수|MDT bot 13 0 0 shield=심장 지킴이 로봇|SYK surgeon 6 0 0=인공 관절 수술 로봇
PG slime 13 0 0 flask=거품 세제 슬라임|HD beetle 3 2 0 hammer=공구 장수풍뎅이|SONY bot 10 9 2 disc=음악과 놀이 로봇|GME imp 23 3 5=밈 주식 게임 악마|PEP water 23 4 2=톡톡 청량 물 정령|MNST volt 10 1 3=에너지 음료 번개|CMG bowl 17 0 0=부리토 그릇 정령|HSY bear 24 4 0=초콜릿 곰
DIS king 14 3 2=이야기 왕국의 여왕|RBLX golem 13 0 2 box=블록 세계 골렘|EA knight 23 1 5 disc=경기장 게임 기사|TTWO rogue 7 1 5=열린 세계 도적|NTDOY hermit 22 2 2=놀이 공방 신선|BKNG satellite 16 2 0=숙소 찾는 위성|DAL eagle 7 0 0=대륙 횡단 독수리|UAL wyvern 13 0 0=하늘길 와이번|RCL whale 13 2 0=바다 여행 고래
JOBY drone 18 3 5=하늘 택시 드론|LMT wyvern 5 1 0=스텔스 전투 와이번|RTX mech 10 3 3 rocket=미사일 방패 메카|NOC dragon 10 3 0=밤하늘 정찰 용|GE phoenix 2 1 3=제트 엔진 봉황|ASTS satellite 5 2 0=우주 기지국 위성|LUNR astro 11 4 2=달 착륙 비행사|AXON owl 7 2 0 shield=보안 카메라 부엉이
NEM beetle 6 1 1 drill=금광 캐는 풍뎅이|FCX golem 17 1 0 drill=구리 광산 골렘|MP slime 14 4 0=희토류 자석 슬라임|CAT mech 6 4 0 hammer=노란 중장비 메카|DE bull 0 0 0=밭 가는 황소|FDX rabbit 4 3 5 box=하룻밤 배송 토끼|UPS beetle 12 0 0 box=갈색 택배 풍뎅이|VRT penguin 7 1 0 ice=서버 식히는 펭귄
RGTI alien 21 1 0=초전도 양자 외계인|QBTS cat 13 0 0 ice=얼음 양자 고양이|CRWV nimbus 23 3 4=GPU 구름 정령|NBIS alien 9 2 4=데이터 별 외계인|SOL volt 21 1 1=빠른 블록 번개|XRP water 2 0 1=송금 물방울 정령|DOGE fox 6 0 2=밈 코인 여우|한미반도체 beetle 1 1 4 hammer=본딩 집게 풍뎅이
삼성전기 bee 13 0 0 chip=부품 나르는 꿀벌|LG이노텍 owl 14 1 0=카메라 눈 부엉이|SK스퀘어 king 3 0 4=반도체 투자 군주|기아 racer 10 2 3=디자인 질주 정령|현대모비스 bot 3 1 0 car=자동차 부품 로봇|삼성SDI volt 2 0 0 battery=각형 전지 번개|에코프로 seaking 9 0 5 battery=양극재 용왕|에코프로비엠 loong 9 1 5=양극재 새끼 청룡
포스코퓨처엠 golem 13 1 0 battery=검은 음극 골렘|두산에너빌리티 dragon 22 2 3=원전 심장 용|효성중공업 golem 2 2 0 bolt=변압기 거인 골렘|HD현대일렉트릭 volt 6 1 0=송전탑 번개 정령|LS일렉트릭 mech 1 4 0 bolt=배전반 메카|한국전력 loong 16 0 5=전력망 황룡|셀트리온 unicorn 9 1 0 dna=항체 유니콘|알테오젠 fairy 14 0 0=주사 바꾸는 요정
HLB octopus 8 0 0 flask=항암제 연구 문어|삼양식품 bowl 1 0 3=불맛 라면 정령|농심 bowl 2 0 0=얼큰 국물 정령|오리온 bear 1 4 2=정 많은 과자 곰|하이브 phoenix 14 0 2 mic=월드투어 봉황|JYP fox 13 1 2 mic=무대 위 구미호|에스엠 angel 14 1 2 mic=아이돌 천사|와이지엔터 tiger 19 0 2 mic=힙합 흑호랑이
크래프톤 rogue 24 0 5=전장 생존 도적|엔씨소프트 dragon 4 6 2 sword=공성전 용|펄어비스 knight 19 0 0=검은 들판 기사|대한항공 phoenix 13 0 0=하늘빛 봉황|현대로템 tiger 0 4 3 cannon=전차 탄 호랑이|LIG넥스원 archer 7 2 5=유도 화살 궁수|한국항공우주 eagle 2 1 5=국산 전투기 매|한화시스템 satellite 10 2 0=레이더 눈 위성
HD현대중공업 seaking 7 0 0 hammer=큰 배 만드는 용왕|HD한국조선해양 whale 10 1 0 anchor=조선 삼총사 고래|삼성중공업 whale 23 2 0 ship=해양 설비 고래|HMM ship 1 1 1=컨테이너 선단 정령|POSCO홀딩스 flame 10 0 3 hammer=용광로 불 정령|고려아연 golem 16 1 0=아연 제련 골렘|현대건설 tower 3 1 0 hammer=고층 건물 거인
SK텔레콤 satellite 1 0 0=이동통신 위성|KT alien 1 0 0 phone=통신망 외계인|레인보우로보틱스 bot 11 5 2=두 발로 걷는 로봇|두산로보틱스 mech 11 5 0=협동 로봇 팔 메카|에이피알 fairy 22 2 0=피부 미용 요정|아모레퍼시픽 moth 8 2 0 fan=화장품 나비|카카오뱅크 cat 16 0 1 phone=모바일 은행 고양이|LG전자 bot 14 6 0=똑똑한 가전 로봇
메리츠금융지주 bull 14 1 1=보험 금융 황소|KT&G hermit 0 3 0=홍삼 신선|신한지주 owl 2 0 1 coin=은행 지키는 부엉이|하나금융지주 turtle 9 0 1 coin=외환 은행 거북|HD현대마린솔루션 octopus 2 2 0 hammer=배 고치는 문어
복리의 신 hermit 6 0 1 coin=눈덩이 굴리는 신|배당 여신 king 9 1 1 basket=곳간을 여는 여신|세력 대왕 king 10 2 4=장막 뒤의 대왕|공매도 사신 ghost 10 2 5 scythe=떨어지길 비는 사신|존버 대선사 turtle 12 2 0 staff=천년을 버틴 대선사|황소 군주 bull 6 1 5=오르는 장의 군주|곰 황제 bear 7 5 4=내리는 장의 황제
캔들 용왕 seaking 1 0 4=붉은 봉을 부리는 용왕|이동평균 신선 hermit 13 2 4=선 위를 걷는 신선|거래량 해일신 whale 2 3 4 trident=해일을 부르는 고래신|골든크로스 천사 angel 6 1 5=금빛 교차 천사|데드크로스 마왕 imp 4 3 4 scythe=검은 교차 마왕|따따블 불사조 phoenix 1 1 5=네 배로 타오르는 새
손절의 현자 mage 13 0 0 sword=끊을 때를 아는 현자|물타기 수룡 loong 13 2 0=물을 타는 수룡|상한가 뇌신 volt 6 0 5=천장을 뚫는 뇌신|하한가 빙신 golem 18 1 5 ice=바닥을 얼리는 빙신|우상향 산신령 tiger 11 4 5=산길을 오르는 산신령|분할매수 수호령 fox 9 1 1=아홉 번 나눠 사는 영물|떡상 천마 unicorn 11 1 5=하늘로 달리는 천마`;
const HAND_SKIN = {}; for (const e of HAND_.trim().split(/[|\n]/)) { const m = e.match(/^(.+?) ([a-z]+) (\d+) (\d+) (\d)(?: ([a-z0-9]+))?=(.+)$/); if (!m) throw new Error('skins: ' + e); HAND_SKIN[m[1]] = { sp: m[2], p: +m[3], v: +m[4], fl: +m[5], pr: m[6] || '', ch: m[7] }; }
export const HANDMADE = Object.keys(HAND_SKIN);

/* 하는 일 낱말 → [어울리는 종족들, 이름 앞말들]. 위에 있는 줄이 먼저다 */
const RULES = [
  [/수술|관절|정형|카테터/, 'surgeon bot angel mantis', '정밀 수술|관절 치료|몸속 탐험'],
  [/드론|무인/, 'drone bee eagle satellite', '무인 비행|하늘 정찰|자동 비행'],
  [/양자/, 'alien ghost cat mage', '양자|초전도|얽힘'],
  [/로봇|자동화/, 'bot mech surgeon mantis drone', '자동화|공장 일꾼|톱니바퀴'],
  [/위성|기지국|통신|안테나|케이블|광섬유|광통신/, 'satellite alien owl tower rabbit astro', '무선 신호|통신망|전파|기지국'],
  [/로켓|발사|우주/, 'rocket astro satellite alien dragon', '우주 탐험|발사장|별빛 궤도'],
  [/방산|무기|미사일|전투기|군함|탄약|국방/, 'mech wyvern tiger knight eagle wolf dragon', '방패|국방|강철 날개|철벽'],
  [/조선|선박|배 엔진|해운|크루즈|요트|항만|벌크/, 'ship whale seaking octopus shark turtle', '항해|큰 바다|파도 넘는|항구'],
  [/항공|비행기|공항/, 'eagle phoenix wyvern drone penguin moth', '하늘길|구름 위|비행'],
  [/반도체|칩|웨이퍼|메모리|노광|식각|증착|설계 자산/, 'dragon golem mantis beetle mage loong knight owl bot octopus wyvern cat', '회로|나노|웨이퍼|실리콘|클린룸|집적'],
  [/보안|해킹|경비|금고/, 'knight rogue wolf owl eagle tower', '방화벽|파수|암호|철통'],
  [/데이터센터|서버|클라우드|저장장치/, 'nimbus tower golem penguin whale', '구름|서버|데이터 창고'],
  [/인공지능|AI|음성|자율/, 'bot alien mage owl fox', '생각하는|인공지능|학습'],
  [/게임/, 'knight imp rogue dragon slime mage tiger', '게임|모험|던전|한판'],
  [/음악|공연|콘서트|엔터|가수|드라마|영화|방송|콘텐츠|스트리밍|미디어|뉴스|극장|골프|스포츠|운동/, 'phoenix fox angel cat ghost tiger moth imp', '무대|상영|방송|응원|인기'],
  [/배터리|양극재|음극재|전해|분리막|리튬|충전|이차전지|2차전지|전지/, 'volt bot slime loong beetle golem', '충전|배터리|양극|전극'],
  [/원전|원자력|우라늄|핵/, 'golem volt slime dragon mech', '원자로|우라늄|냉각탑'],
  [/태양광|풍력|재생|친환경|수소|연료전지/, 'phoenix treant flame moth unicorn', '햇빛|바람|청정|수소'],
  [/전력|전기|송전|변압|전선|발전/, 'volt loong golem mech bee tower', '전력망|송전|발전|변압'],
  [/석유|원유|정유|유전|시추|셰일|에너지/, 'flame slime dragon whale bull golem', '유전|시추|정유|검은 기름'],
  [/가스|파이프라인|LNG/, 'flame nimbus slime whale loong', '가스관|천연가스|파이프'],
  [/물 |수도|상하수|정수|수질|워터|펌프/, 'water turtle seaking octopus whale', '맑은 물|수도|샘물'],
  [/하수|쓰레기|폐기물|재활용/, 'beetle slime treant octopus', '재활용|청소|되살리는'],
  [/유전자|유전체|DNA|RNA/, 'moth fairy unicorn mantis', '유전자|나선|세포'],
  [/신약|제약|약|치료제|백신|항체|바이오|항암|비만|주사|임상/, 'fairy mage angel unicorn moth octopus rabbit hermit archer', '신약|항체|임상|처방|치료|약초'],
  [/병원|투석|요양|간병|의료비|건강보험/, 'angel bear turtle owl rabbit', '돌봄|병동|건강'],
  [/의료|진단|검사|임플란트|피부|레이저|치과|혈당|수면|심장|실험/, 'bot owl angel surgeon bear fairy octopus', '진료|검진|청진기|실험실'],
  [/반려|동물|사료/, 'cat rabbit fox wolf', '반려|발바닥|간식'],
  [/보험/, 'turtle knight angel penguin bear owl', '보험|안전망|우산|든든한'],
  [/카드|결제|송금|환전|페이|화폐/, 'coiny rabbit imp volt fox bag', '결제|송금|환전|간편'],
  [/거래소|증권|중개|시장 조성|주식 거래/, 'bull bear wolf eagle rogue tiger', '거래소|증권|호가창|장터'],
  [/은행|예금|대출|저축|금융지주|금융/, 'owl turtle bear king cat bag coiny bull penguin hermit', '예금|금고|이자|은행|대출'],
  [/자산운용|운용사|사모|투자|펀드|신용평가|지주/, 'whale hermit king owl wolf dragon fox', '운용|자산|투자|지분'],
  [/리츠|부동산|임대|아파트|건물|창고|쇼핑몰|오피스|주택|집/, 'tower golem treant bear turtle cat', '월세|빌딩|임대|집 짓는'],
  [/호텔|카지노|여행|리조트|관광|숙소/, 'moth fox king penguin tower cat ghost', '여행|휴가|리조트|별장'],
  [/라면|국수|버거|피자|치킨|식당|레스토랑|외식|급식|멕시칸|샌드위치/, 'bowl bear cat imp', '한 그릇|맛집|주방|불맛'],
  [/커피|음료|탄산|맥주|소주|술|와인|주스|차 /, 'bowl water bear bee penguin', '한 잔|시원한|거품|원두'],
  [/식품|과자|초콜릿|간식|닭|고기|빵|시리얼|조미|설탕|양념|식자재|김|참치|유제품|우유|음식/, 'bowl bear bee rabbit cat bull', '간식|양념|도시락|식탁|달콤한'],
  [/담배|건강기능/, 'hermit flame treant', '연기|건강|뿌리'],
  [/화장품|뷰티|미용|향수|보톡스/, 'fairy moth cat rabbit unicorn', '향기|피부광|미용|꽃잎'],
  [/옷|의류|패션|신발|명품|보석|가방|운동복|브랜드/, 'fox cat moth rabbit king unicorn wolf', '맵시|옷장|명품|발걸음'],
  [/마트|편의점|백화점|할인|온라인 쇼핑|유통|쇼핑|매장|소매|직구|생활용품|세제|용품/, 'bag bee bear penguin rabbit slime', '장바구니|할인|진열대|생활'],
  [/가구|가전|밥솥|주방/, 'bot bear turtle treant', '살림|집안|가전'],
  [/트럭|화물|물류|택배|철도|운송|배송/, 'racer beetle drone bull rabbit mech', '화물|철길|배송|운송'],
  [/자동차|전기차|차량|타이어|부품|모빌리티|오토바이|중고차/, 'racer mech wolf tiger bull beetle', '질주|엔진|바퀴|급가속'],
  [/농|비료|씨앗|곡물|밀|옥수수|콩/, 'treant bee bull rabbit moth', '밭|곡식|새싹'],
  [/금광|금 |금값|금 선물|귀금속|은 /, 'dragon golem beetle king', '황금|금맥|보물'],
  [/철강|강관|구리|알루미늄|아연|금속|광산|광물|희토류|제련/, 'golem beetle mech flame bull', '강철|광맥|용광로|구릿빛'],
  [/시멘트|건설|건축|골재|유리|자재|플랜트|엔지니어링/, 'golem tower beetle mech bull', '공사장|벽돌|주춧돌|설계'],
  [/화학|소재|접착|도료|페인트|플라스틱|산업용|섬유|탄소|포장|라벨|종이|상자/, 'slime octopus mage golem flame beetle', '합성|비커|신소재|방울'],
  [/장비|기계|엔진|공구|부품|엘리베이터|중장비|센서|계측|모터/, 'mech bot beetle golem mantis', '기계|톱니|정밀|공구'],
  [/디스플레이|화면|LED|카메라|스마트폰|전자|PC|프린터|스피커/, 'bot owl moth volt cat', '화면|전자|반짝이는'],
  [/광고|검색|소셜|메신저|커뮤니티|데이팅|플랫폼|인터넷/, 'fox penguin rabbit alien owl', '알림|수다|추천|연결'],
  [/소프트웨어|구독|데이터|앱|프로그램|IT|전산|교육|채용|세금/, 'mage octopus bot fairy owl hermit', '코드|구독|데이터|알고리즘'],
  [/배당|커버드콜|인컴/, 'angel bee treant bag fairy turtle', '배당|수확|월급날'],
  [/채권|국채|회사채|금리/, 'hermit knight turtle penguin tower owl', '만기|이표|금리'],
  [/코인|비트|이더|블록체인|채굴/, 'coiny dragon alien golem ghost', '블록|채굴|디지털'],
  [/한국|코스피|코스닥/, 'tiger loong seaking hermit fox', '한강|동방|아침 나라'],
  [/중국|일본|인도|신흥|유럽|독일|베트남|브라질|대만|세계|선진국|국제/, 'whale phoenix loong ship moth', '먼 나라|세계 일주|바다 건너'],
  [/지수|대표|500|100|모음|미국|대형|중형|소형|성장주|가치주/, 'king unicorn angel knight whale loong', '지수|분산|한 바구니|시장']
];
const SEC = { // 낱말이 안 맞을 때 쓰는 분야별 종족과 앞말
  반도체: ['dragon golem mantis beetle mage loong knight owl bot octopus wyvern', '회로|나노|웨이퍼|실리콘'], 소프트웨어: ['mage octopus bot nimbus owl fairy alien', '코드|구독|데이터|알고리즘'], 보안: ['knight rogue wolf owl eagle', '방화벽|파수|암호'], 인터넷: ['fox penguin rabbit alien owl cat', '알림|추천|연결'], 전기차: ['racer mech wolf tiger bull', '질주|급가속|바퀴'], 배터리: ['volt bot slime loong beetle', '충전|전극'], 에너지: ['flame slime dragon whale bull', '유전|시추'], 원전전력: ['volt golem loong mech', '전력망|발전'], 금융: ['owl turtle bear king cat bull wolf whale', '예금|금고|이자'], 결제: ['coiny rabbit imp volt fox', '결제|송금'], 바이오: ['fairy mage angel unicorn moth octopus', '신약|항체|임상'], 의료: ['bot owl angel surgeon bear', '진료|검진'], 소비재: ['bag bee bear penguin rabbit cat', '생활|장바구니'], 식음료: ['bowl bear bee cat water', '간식|한 그릇'], 패션뷰티: ['fairy fox moth cat rabbit', '맵시|향기'], 엔터게임: ['phoenix fox imp knight cat ghost', '무대|놀이'], 여행: ['eagle moth penguin ship fox', '여행|휴가'], 우주방산: ['mech wyvern rocket satellite eagle astro', '방패|별빛'], 조선해운: ['ship whale seaking octopus shark', '항해|파도 넘는'], 소재: ['golem beetle slime flame octopus', '광맥|합성'], 산업: ['mech beetle golem bull bot', '기계|공구'], 통신: ['satellite alien tower owl', '전파|통신망'], 리츠: ['tower golem treant turtle bear', '월세|빌딩'], 지수ETF: ['king unicorn angel knight whale loong seaking phoenix', '지수|분산|한 바구니'], 레버리지: ['dragon wyvern tiger shark volt wolf imp phoenix', '폭주|두 배'], 배당: ['angel bee treant bag fairy turtle', '배당|월급날'], 원자재: ['golem beetle dragon slime', '광맥|곡물'], 채권: ['hermit knight turtle penguin owl', '만기|금리'], 코인: ['coiny dragon alien ghost', '블록|디지털'], 신기술: ['alien bot mech cat ghost', '미래|새로운'], 신화: ['loong seaking phoenix', '전설의']
};
/** 종족별 부름말과 손에 든 것(싸우는 방식을 정한다. np 가 붙으면 그리지 않는다) */
const KIND = {
  loong: '용|청룡|새끼용|비룡/orb staff bolt', dragon: '드래곤|용|비늘용|드레이크/cannon orb hammer', wyvern: '와이번|비룡|날개용/lance rocket bow', phoenix: '봉황|불새|불사조/fan star rocket', mage: '마법사|술사|마도사|대마법사/staff orb book', knight: '기사|근위병|성기사|갑옷 기사/sword shield lance', archer: '궁수|명사수|숲 궁수/bow', rogue: '도적|그림자|밤손님/scythe sword', fairy: '요정|꽃 요정|날개 요정/flask lantern star', angel: '천사|수호천사|치유사/shield lantern bow', imp: '꼬마 악마|장난꾼 악마|뿔 악마/trident scythe', hermit: '신선|도사|은자/staff umbrella book', seaking: '용왕|바다 임금/trident anchor', king: '군주|임금|왕/coin sword safe',
  wolf: '늑대|은빛 늑대|파수 늑대/sword scythe', tiger: '호랑이|맹호|흑호/sword hammer', bear: '곰|불곰|곰 장군/hammer box', cat: '고양이|점박이 고양이|야옹이/ice coin orb', rabbit: '토끼|달토끼|껑충 토끼/arrow2 box', fox: '여우|구미호|꾀돌이 여우/fan lantern', bull: '황소|들소|뿔 황소/hammer lance', unicorn: '유니콘|기린|뿔말/lance dna orb', owl: '부엉이|올빼미|밤 부엉이/book lantern ice', eagle: '독수리|매|송골매/arrow2 rocket', penguin: '펭귄|황제펭귄|아기 펭귄/ice phone', whale: '고래|큰고래|혹등고래/anchor ice ship', shark: '상어|망치 상어|백상어/scythe trident', turtle: '거북|바다거북|거북 장로/shield safe umbrella', octopus: '문어|여덟 팔 박사|대왕문어/flask book chip', beetle: '장수풍뎅이|사슴벌레|풍뎅이/drill hammer box', moth: '나비|나방|비단나비/fan dna flask', bee: '꿀벌|여왕벌|일벌/basket lance', mantis: '사마귀|칼날 사마귀/sword scythe',
  golem: '골렘|바위 거인|돌 거인/hammer slab', treant: '나무 정령|숲지기|나무 할아범/lantern umbrella basket', slime: '슬라임|말랑이|방울이/flask barrel', ghost: '유령|꼬마 유령|혼불/scythe lantern', flame: '불 정령|불꽃이|화염 정령/cannon barrel', water: '물 정령|물방울|샘 정령/ice flask', volt: '번개 정령|벼락이|천둥 정령/bolt battery', nimbus: '구름 정령|먹구름|뭉게구름/cloud bolt', surgeon: '수술 로봇|네 팔 로봇/dna flask', mech: '메카|강철 거신|전투 메카/cannon rocket hammer', bot: '로봇|꼬마 로봇|도우미 로봇/chip phone battery', drone: '드론|배달 드론|정찰 드론/box rocket', racer: '자동차 정령|질주차|경주차/car arrow2', ship: '돛배|화물선|배 정령/ship anchor', rocket: '로켓 정령|꼬마 로켓/rocket', tower: '빌딩 정령|탑지기|건물 거인/safe slab umbrella', satellite: '위성|인공위성|궤도 위성/orb disc bolt', astro: '비행사|탐험가/rocket star', alien: '외계인|별나라 손님|꼬마 외계인/orb bolt', bowl: '맛 정령|그릇 정령|주방장/basket flask', bag: '장바구니 정령|주머니 정령|수레 정령/basket coin', coiny: '동전 정령|금화 정령|엽전 정령/coin'
};
const NAT = { surgeon: [5, 11, 13, 18, 9, 2, 21], water: [2, 13, 15, 18, 23, 9, 4, 0, 8], penguin: [7, 10, 2, 15, 4, 12, 19, 14, 17, 0], bee: [6, 16, 3, 14, 20, 22, 25, 8], treant: [12, 24, 25, 17, 10, 21, 5, 11], whale: [2, 7, 10, 13, 15, 23, 4, 0, 5, 8], coiny: [6, 16, 5, 25, 17, 9, 14, 13], nimbus: [13, 18, 5, 21, 8, 11, 10, 9, 23], bear: [12, 24, 17, 25, 11, 10, 18, 7, 8, 21, 5], golem: [5, 25, 12, 17, 10, 15, 2, 9, 21, 7, 6, 1], tiger: [3, 11, 19, 10, 2, 0, 8, 6, 13] };
const HATS = ['cap', 'goggle', 'band', 'top', 'helm', 'phones', 'flower', 'laurel', 'grad', 'cowboy', 'viking', 'chef', 'samurai', 'cyber', 'antler', 'crystal', 'wiz', 'pirate'], SELF = 'mage knight archer rogue fairy angel imp hermit seaking king astro loong wyvern phoenix treant ship tower rocket mantis rabbit surgeon mech whale octopus bowl flame volt turtle';
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
const inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
/** L: [{ id, sec, t(0~6), biz, kr, pr(지금까지 쓰던 무기) }] → Map(id → { a, ch }) . 순서와 상관없이 앞 종목의 모습이 바뀌지 않도록 앞에서부터 하나씩 정한다 */
export function dressAll(L) {
  const out = new Map(), uS = new Map(), uP = new Map(), uV = new Map(), uN = new Set(), all = new Map(), n = (m, k) => m.get(k) || 0;
  const mark = (sec, sp, p, v) => { inc(uS, sec + sp); inc(all, sp); inc(uP, sp + p); inc(uV, sec + sp + p); inc(uV, sp + p + '/' + v); };
  for (const x of L) { const q = HAND_SKIN[x.id]; if (q) { mark(x.sec, q.sp, q.p, q.v); uN.add(q.ch); } }
  for (const x of L) {
    const q = HAND_SKIN[x.id], h = hash(x.id), t = x.t; let sp, p, v, fl, ch, pr = x.pr, np = 1, hat = '';
    if (q) { ({ sp, p, v, fl, ch } = q); if (q.pr) { np = 0; if (!pr) pr = q.pr; } }
    else {
      const w = (x.biz || '') + ' ' + (x.name || ''), hit = RULES.filter(r => r[0].test(w)).slice(0, 3), S = SEC[x.sec] || SEC.산업, cand = new Map();
      if (x.sec === '레버리지') { const inv = /거꾸로|인버스|반대/.test(w); (inv ? 'shark imp ghost bear mantis wolf' : 'dragon wyvern tiger volt shark phoenix wolf bull flame racer').split(' ').forEach((s, i) => cand.set(s, i * .18)); }
      hit.forEach((r, k) => r[1].split(' ').forEach((s, i) => { const c = k * 1.1 + i * .22 + (cand.size && x.sec === '레버리지' ? 1.6 : 0); if (!(cand.get(s) <= c)) cand.set(s, c); })); S[0].split(' ').forEach((s, i) => { const c = (hit.length ? 2.2 : 0) + i * .2; if (!(cand.get(s) <= c)) cand.set(s, c); });
      let best = 1e9; for (const [s, c] of cand) { const z = c + n(uS, x.sec + s) * .62 + n(all, s) * .045 + (hash(x.id + s) % 100) / 90; if (z < best) { best = z; sp = s; } }
      const ps = NAT[sp] || PAL.map((_, i) => i); best = 1e9; ps.forEach(i => { const z = n(uV, x.sec + sp + i) * 9 + n(uP, sp + i) * 2 + (hash(x.id + 'p' + i) % 100) / 60; if (z < best) { best = z; p = i; } });
      best = 1e9; for (let i = 0; i < 24; i++) { const z = n(uV, sp + p + '/' + i) * 5 + (hash(x.id + 'v' + i) % 100) / 50; if (z < best) { best = z; v = i; } }
      fl = x.sec === '레버리지' ? 5 : /배당|금융|결제|코인/.test(x.sec) ? 1 : [0, 4, 2, 0, 5, 3][h % 6]; mark(x.sec, sp, p, v);
      const K = KIND[sp].split('/'), J = (hit[0] ? hit[0][2] : S[1]).split('|'), N = K[0].split('|'), it = K[1].split(' '); if (!pr) pr = it[h % it.length];
      const X3 = x.sec === '레버리지' ? [/인버스|거꾸로/.test(w) ? '거꾸로' : /3배|3X/.test(w) ? '세 배' : '두 배'] : []; ch = ''; for (let i = 0; i < J.length * N.length && !ch; i++) { const c = [...X3, J[(h + i) % J.length], N[((h >>> 6) + (i / J.length | 0)) % N.length]].join(' '); if (!uN.has(c)) ch = c; } if (!ch) for (const j of ['푸른', '붉은', '은빛', '금빛', '떠돌이', '새벽', '노을', '겨울', '봄날', '달빛', '꼬마', '늠름한']) { const c = j + ' ' + J[h % J.length] + ' ' + N[(h >>> 4) % N.length]; if (!uN.has(c)) { ch = c; break; } } ch ||= short(x.name || x.id) + ' ' + N[h % N.length]; uN.add(ch);
      if (!SELF.split(' ').includes(sp) && t < 5 && (h >>> 9) % 5 < 2) hat = HATS[(h >>> 12) % HATS.length]; if ((h >>> 17) % 4 === 0 && !/surgeon|drone|ship|racer|mantis|octopus|golem|rogue|archer|flame|volt|moth|whale|tower/.test(sp)) np = 0;
    }
    const [c1, c2, c3] = PAL[p], a = { sp, c1, c2, c3, v, t, fl, pr, pc: c3 }; if (np) a.np = 1; if (hat) { a.hat = hat; a.hc = c3; } if (x.id === 'XMAS') { a.hat = 'santa'; a.hc = '#D92F43'; } if (!q && !hat && (h >>> 20) % 4 === 0) a.mk = 1 + (h >>> 22) % 3; if (/^(mage|knight|archer|rogue|fairy|angel|imp|hermit|king|astro)$/.test(sp) && !q) a.v = v + 24 * ((h >>> 5) % 5);
    out.set(x.id, { a, ch });
  }
  return out;
}
const short = s => String(s).slice(0, 8);
