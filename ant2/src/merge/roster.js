// 종목 개미 명부: 이름표만 있고 그림은 분야별 옷장에서 조합한다(로고·상표 그림 없음).
// 순서가 곧 저장 번호다. 새 종목은 반드시 분야 맨 끝이 아니라 EXTRA 끝에 덧붙인다.
const T = (hats, prs, bks, sus, sks, jobs, faces = []) => ({ hats, prs, bks, sus, sks, jobs, faces });
export const SECTORS = {
  반도체: T(['cyber', 'goggle', 'wiz', 'robot', 'samurai'], ['chip', 'slab', 'disc', 'bolt', 'hammer', 'orb'], ['gear', 'orbit', 'ray', 'flame'], ['#1E2A4A', '#28766A', '#5E4384', '#3C4A78'], ['#6E7FA8', '#8A7BE0', '#5F9E8E', '#C56F33'], ['회로 술사', '웨이퍼 장인', '나노 검객', '칩 수호자', '식각의 달인', '클린룸 기사']),
  소프트웨어: T(['phones', 'cyber', 'cap', 'wiz', 'halo'], ['cloud', 'book', 'orb', 'staff', 'phone'], ['fly', 'orbit', 'angel', 'gear'], ['#3C79C4', '#5E4384', '#28766A', '#C9507E'], ['#8FB0E8', '#C56F33', '#A8D0C8', '#B79BE0'], ['구독 마법사', '코드 음유시인', '데이터 요리사', '클라우드 목수', '버그 사냥꾼', '알고리즘 도사']),
  보안: T(['ninja', 'hood', 'helm', 'cyber'], ['shield', 'lantern', 'staff', 'sword'], ['banner', 'bat', 'orbit'], ['#1E2A4A', '#321B15', '#A4372B'], ['#6B5B8C', '#4A4A5E', '#C56F33'], ['방화벽 수문장', '암호 닌자', '침입 감시자', '제로트러스트 기사'], ['shade']),
  인터넷: T(['cap', 'phones', 'cowboy', 'goggle', 'flower'], ['phone', 'mic', 'box', 'fan', 'arrow2'], ['jet', 'fly', 'ray', 'tails'], ['#E8523F', '#28766A', '#3C79C4', '#F28537'], ['#E0B45A', '#C56F33', '#F2B8A0', '#9CCB4A'], ['플랫폼 개척자', '알림 폭격기', '배달 질주꾼', '중고 거래왕', '추천 알고리즘 점술가']),
  전기차: T(['helm', 'goggle', 'cap', 'cyber'], ['car', 'battery', 'bolt', 'arrow2'], ['jet', 'flame', 'gear'], ['#FFFCF4', '#3C79C4', '#28766A', '#A4372B'], ['#7FA8C8', '#C9D3E0', '#C56F33', '#8CC07A'], ['급가속 돌격병', '자율주행 기사', '충전 순찰대', '모터 장군', '드리프트 왕']),
  배터리: T(['cyber', 'robot', 'goggle', 'helm'], ['battery', 'bolt', 'flask', 'chip'], ['orbit', 'jet', 'ray'], ['#28766A', '#C9507E', '#1E2A4A'], ['#7DC8A0', '#A9B6C8', '#C56F33'], ['양극재 연금술사', '전해액 술사', '급속 충전병', '배터리 셀 장인']),
  에너지: T(['cowboy', 'cap', 'helm', 'goggle'], ['drill', 'barrel', 'lantern', 'hammer'], ['flame', 'gear', 'banner'], ['#A4372B', '#39424E', '#8A6334'], ['#5A4A44', '#8A6A4A', '#C56F33'], ['시추 대장', '정유 화부', '파이프라인 파수꾼', '셰일 광부', '유전 카우보이'], ['beard']),
  원전전력: T(['cyber', 'crystal', 'helm', 'goggle'], ['orb', 'bolt', 'lantern', 'battery'], ['orbit', 'ray', 'gear'], ['#28766A', '#F4C553', '#3C4A78'], ['#A9E08A', '#8FC7FF', '#C56F33'], ['원자로 수호자', '송전탑 거인', '전력망 마법사', '발전소 야간반장', '우라늄 현자']),
  금융: T(['top', 'grad', 'crown', 'laurel'], ['safe', 'coin', 'staff', 'book'], ['banner', 'angel', 'ray'], ['#3C2A20', '#1E2A4A', '#5A4632', '#28766A'], ['#9C6A44', '#C98A5A', '#E0B48A'], ['금고 백작', '예금 집사', '대출 심판관', '이자 음유시인', '자산 지휘자', '투자은행 책사'], ['mono', 'beard']),
  결제: T(['goggle', 'cap', 'top', 'phones'], ['phone', 'coin', 'bolt', 'safe'], ['jet', 'orbit', 'fly'], ['#3C4A9A', '#28766A', '#F28537'], ['#F4C553', '#C56F33', '#8FC7FF'], ['결제 번개', '환전 도사', '간편송금 요정', '수수료 사냥꾼']),
  바이오: T(['halo', 'flower', 'crystal', 'laurel'], ['dna', 'flask', 'staff', 'orb'], ['fly', 'leaf', 'angel', 'orbit'], ['#FFFCF4', '#4F7FD0', '#C9507E', '#28766A'], ['#E0A0B8', '#A8D8C0', '#C56F33', '#D8C4F0'], ['유전자 술사', '임상 탐험가', '항체 궁수', '신약 연금술사', '백신 성기사', '세포 정령']),
  의료: T(['halo', 'helm', 'cap', 'grad'], ['shield', 'flask', 'umbrella', 'book'], ['angel', 'leaf', 'banner'], ['#FFFCF4', '#4F7FD0', '#5FB37A'], ['#E8C0A0', '#C56F33', '#A9D9E8'], ['수술 로봇 조종사', '반창고 기사', '진단 탐정', '보험 우산대장']),
  소비재: T(['cap', 'chef', 'flower', 'cowboy'], ['box', 'basket', 'flask', 'fan'], ['leaf', 'fly', 'banner'], ['#3C79C4', '#E8523F', '#5FB37A', '#F4C553'], ['#E8C0A0', '#C56F33', '#B5652F'], ['생활용품 대장', '세제 거품 마술사', '장바구니 무사', '할인 전령', '창고 관리왕']),
  식음료: T(['chef', 'flower', 'cap', 'santa'], ['flask', 'basket', 'lantern', 'fan'], ['fly', 'leaf', 'tails'], ['#E8523F', '#F4C553', '#7A4A2E', '#5FB37A'], ['#8C3A2A', '#E0B02E', '#C56F33', '#F2B8A0'], ['불맛 라면 장인', '탄산 요정', '초콜릿 기사', '간식 정령', '커피 연금술사', '만두 권법가']),
  패션뷰티: T(['flower', 'top', 'laurel', 'band', 'crystal'], ['fan', 'mic', 'flask', 'umbrella'], ['fly', 'tails', 'ray'], ['#C9507E', '#321B15', '#F28537', '#FFFCF4'], ['#F2B8C8', '#E8C0A0', '#C56F33'], ['런웨이 검객', '쿠션 마술사', '향수 술사', '운동화 질주꾼', '피부광 전도사'], ['shade']),
  엔터게임: T(['phones', 'crown', 'tiger', 'band', 'wiz'], ['mic', 'guitar', 'star', 'sword', 'fan'], ['bat', 'tails', 'ray', 'fly'], ['#321B15', '#C9507E', '#5E4384', '#E8523F'], ['#E0A0B8', '#B79BE0', '#C56F33', '#8FC7FF'], ['콘서트 폭격기', '월드투어 록커', '픽셀 용사', '시즌패스 군주', '예능 마왕', '스트리밍 음유시인'], ['shade']),
  여행: T(['cowboy', 'goggle', 'pirate', 'cap'], ['umbrella', 'lantern', 'ship', 'arrow2', 'book'], ['angel', 'sail', 'jet'], ['#3C79C4', '#F28537', '#28766A'], ['#E8C0A0', '#C56F33', '#D8A070'], ['구름 위 기장', '크루즈 선장', '호텔 야간 집사', '숙소 탐험가', '면세점 질주꾼']),
  우주방산: T(['astro', 'cap', 'viking', 'samurai', 'helm'], ['rocket', 'cannon', 'trident', 'lance', 'shield'], ['jet', 'orbit', 'banner', 'flame'], ['#5A6B3A', '#39424E', '#E8EDF4', '#3C4A78'], ['#8A7A5A', '#A9B6C8', '#C56F33'], ['궤도 폭격수', '하늘 포병', '레이더 감시자', '방공 수호기사', '달 탐사 대원', '전차 장군'], ['shade', 'scar']),
  조선해운: T(['pirate', 'viking', 'cap'], ['ship', 'anchor', 'trident', 'hammer'], ['sail', 'banner'], ['#1E3A6A', '#3C79C4', '#A4372B'], ['#7FA8C8', '#C56F33', '#8A6A4A'], ['조선소 선장', '용접의 신', '해적 사냥꾼', '컨테이너 항해사'], ['beard', 'patch']),
  소재: T(['helm', 'cap', 'viking', 'flame'], ['hammer', 'slab', 'drill', 'flask', 'barrel'], ['flame', 'gear', 'banner'], ['#39424E', '#A4372B', '#8A6334'], ['#8A7A6A', '#B5652F', '#A9B6C8'], ['용광로 대장장이', '강철 광전사', '화학 연금술사', '구리 광부', '합금 권법가'], ['beard', 'scar']),
  산업: T(['cap', 'goggle', 'helm', 'robot'], ['drill', 'hammer', 'box', 'slab'], ['gear', 'jet', 'banner'], ['#F4C553', '#F28537', '#39424E'], ['#C98A4A', '#C56F33', '#A9B6C8'], ['중장비 대왕', '공장장 로봇', '철도 기관사', '건설 현장소장', '물류 돌격대장']),
  통신: T(['phones', 'cyber', 'cap'], ['phone', 'mic', 'staff', 'bolt'], ['orbit', 'ray', 'fly'], ['#C9507E', '#A4372B', '#3C79C4'], ['#E0A0B8', '#C56F33', '#8FC7FF'], ['5G 전령', '기지국 거인', '무제한 요금 마왕', '해저케이블 잠수부']),
  리츠: T(['top', 'laurel', 'grad', 'halo'], ['umbrella', 'safe', 'coin', 'lantern'], ['leaf', 'angel', 'banner'], ['#8A6334', '#28766A', '#5A4632'], ['#D8B080', '#C56F33', '#A8C8A0'], ['월세 집사', '빌딩 정령', '물류센터 영주', '타워 지기'], ['mono']),
  지수ETF: T(['halo', 'laurel', 'crown', 'grad'], ['shield', 'star', 'staff', 'orb'], ['angel', 'ray', 'orbit'], ['#4F7FD0', '#FFFCF4', '#28766A'], ['#C56F33', '#E0B48A', '#A9B6C8'], ['지수 수호신', '분산투자 현자', '시장 관찰자', '바구니 정령']),
  레버리지: T(['flame', 'tiger', 'goggle', 'viking', 'samurai'], ['bolt', 'arrow2', 'lance', 'sword', 'hammer', 'scythe'], ['flame', 'jet', 'tails', 'bat'], ['#E8523F', '#5E4384', '#F28537', '#321B15'], ['#D8683A', '#8C5A9A', '#C56F33', '#4A4A5E'], ['두 배 폭주족', '세 배 광전사', '풀악셀 돌격대', '변동성 서퍼', '롤러코스터 기사'], ['scar', 'shade']),
  배당: T(['top', 'laurel', 'halo', 'santa'], ['coin', 'umbrella', 'basket', 'shield'], ['leaf', 'angel', 'fly'], ['#28766A', '#8A6334', '#3C79C4'], ['#C98A4A', '#C56F33', '#A8C8A0'], ['월배당 집사', '커버드콜 요리사', '배당 왕족', '현금흐름 정원사']),
  원자재: T(['crown', 'cowboy', 'crystal', 'helm'], ['slab', 'barrel', 'drill', 'coin'], ['ray', 'gear', 'flame', 'leaf'], ['#D49A12', '#8A6334', '#39424E'], ['#F4C553', '#A9B6C8', '#B5652F'], ['광맥 탐지자', '보물 창고지기', '원자재 상단주', '곡물 거인']),
  채권: T(['grad', 'top', 'halo', 'wiz'], ['book', 'ice', 'shield', 'umbrella'], ['angel', 'leaf', 'bat'], ['#5A4632', '#5F7FA0', '#28766A'], ['#C98A5A', '#A9B6C8', '#C56F33'], ['만기 수도승', '금리 점술가', '국채 기사', '이표 수집가'], ['beard', 'mono']),
  코인: T(['pirate', 'crystal', 'cyber', 'flame'], ['coin', 'orb', 'anchor', 'hammer'], ['orbit', 'flame', 'tails'], ['#F28537', '#5B6BC4', '#1E2A4A'], ['#F2A33A', '#8FA0E8', '#7DC8A0'], ['블록 광부', '지갑 수호자', '온체인 탐정', '디지털 정령']),
  신기술: T(['crystal', 'wiz', 'cyber', 'astro'], ['orb', 'rocket', 'staff', 'dna'], ['orbit', 'ray', 'jet'], ['#5E4384', '#1E2A4A', '#28766A'], ['#8A7BE0', '#8FE3FF', '#C56F33'], ['양자 도사', '로봇 조련사', '미래 설계자', '드론 조종왕']),
  신화: T(['crown', 'crystal', 'flame', 'antler', 'samurai'], ['staff', 'scythe', 'trident', 'orb', 'cannon'], ['ray', 'tails', 'flame', 'bat', 'orbit', 'angel'], ['#F4C553', '#A4372B', '#5E4384', '#1E2A4A'], ['#F4C553', '#E8523F', '#8FE3FF', '#D3A6FF'], ['시장의 신화'])
};
// '티커 한글이름 등급' (등급 0 일반 ~ 6 신화). 한국 주식은 한글 이름이 곧 이름표다
const US = {
  반도체: 'INTC 인텔 2,QCOM 퀄컴 4,MU 마이크론 5,TXN 텍사스인스트루먼트 3,ADI 아날로그디바이스 2,AMAT 어플라이드머티어리얼즈 4,LRCX 램리서치 4,KLAC KLA 4,MRVL 마벨 4,ARM 암홀딩스 5,NXPI NXP 2,ON 온세미 2,MCHP 마이크로칩 1,MPWR 모놀리식파워 3,SMCI 슈퍼마이크로 4,TER 테라다인 2,CRDO 크레도 3,ALAB 아스테라랩스 3,SIMO 실리콘모션 1,SITM SI타임 2,COHR 코히런트 3,LITE 루멘텀 3,WOLF 울프스피드 0,SNDK 샌디스크 3',
  소프트웨어: 'CRM 세일즈포스 3,ADBE 어도비 3,ORCL 오라클 5,NOW 서비스나우 4,INTU 인튜이트 3,SNOW 스노우플레이크 3,DDOG 데이터독 3,MDB 몽고DB 2,NET 클라우드플레어 4,TEAM 아틀라시안 1,WDAY 워크데이 1,SHOP 쇼피파이 4,TWLO 트윌리오 1,PATH 유아이패스 1,AI C3AI 1,SOUN 사운드하운드 2,BBAI 빅베어AI 1,TEM 템퍼스AI 3,APP 앱러빈 5,U 유니티 2,DOCU 도큐사인 0,ZM 줌 1,OKLO 오클로 4,GTLB 깃랩 1,IBM IBM 4,DELL 델 3,HPE HPE 1,ANET 아리스타 4',
  보안: 'CRWD 크라우드스트라이크 5,PANW 팔로알토 4,FTNT 포티넷 3,ZS 지스케일러 3,S 센티넬원 2,OKTA 옥타 1,CHKP 체크포인트 1',
  인터넷: 'UBER 우버 4,ABNB 에어비앤비 3,DASH 도어대시 3,PINS 핀터레스트 1,SNAP 스냅 0,RDDT 레딧 4,SPOT 스포티파이 4,EBAY 이베이 1,CPNG 쿠팡 4,BABA 알리바바 4,PDD 핀둬둬 3,JD 징둥 2,BIDU 바이두 2,SE 씨 2,MELI 메르카도리브레 4,DUOL 듀오링고 3,ETSY 엣시 0,LYFT 리프트 1,CVNA 카바나 3,GRAB 그랩 1',
  전기차: 'RIVN 리비안 2,LCID 루시드 1,F 포드 2,GM 제너럴모터스 2,NIO 니오 1,LI 리오토 1,XPEV 샤오펑 1,TM 토요타 3,RACE 페라리 5,HMC 혼다 1,CHPT 차지포인트 0',
  배터리: 'ALB 앨버말 2,QS 퀀텀스케이프 2,ENPH 엔페이즈 2,FSLR 퍼스트솔라 3,SEDG 솔라엣지 0,PLUG 플러그파워 1,BE 블룸에너지 4,EOSE 이오스에너지 2,RUN 선런 0',
  에너지: 'CVX 셰브론 3,COP 코노코필립스 2,EOG EOG 1,SLB SLB 2,OXY 옥시덴탈 3,PSX 필립스66 1,VLO 발레로 1,MPC 마라톤페트롤리엄 1,KMI 킨더모건 1,SEI 솔라리스에너지 2,HAL 할리버튼 0',
  원전전력: 'VST 비스트라 4,CEG 콘스텔레이션 4,NEE 넥스트에라 3,DUK 듀크에너지 1,SO 서던컴퍼니 1,SMR 뉴스케일 3,CCJ 카메코 3,GEV GE버노바 5,NRG NRG에너지 2,LEU 센트러스 3,NNE 나노뉴클리어 2,UEC 우라늄에너지 1',
  금융: 'BAC 뱅크오브아메리카 3,WFC 웰스파고 2,GS 골드만삭스 5,MS 모건스탠리 4,C 씨티 2,BLK 블랙록 4,SCHW 찰스슈왑 2,USB US뱅코프 0,PNC PNC 0,KKR KKR 2,BX 블랙스톤 3,SPGI S&P글로벌 3,MCO 무디스 2,CME CME 1,ICE 인터컨티넨털익스체인지 1,PGR 프로그레시브 2,AIG AIG 1',
  결제: 'MA 마스터카드 4,AXP 아메리칸익스프레스 4,PYPL 페이팔 2,XYZ 블록 2,AFRM 어펌 3,SOFI 소파이 3,HOOD 로빈후드 5,UPST 업스타트 2,NU 누뱅크 3,TOST 토스트 1,CRCL 서클 3,FOUR 시프트4 0',
  바이오: 'NVO 노보노디스크 4,PFE 화이자 3,MRK 머크 3,ABBV 애브비 3,BMY BMS 1,AMGN 암젠 2,GILD 길리어드 2,REGN 리제네론 3,VRTX 버텍스 3,MRNA 모더나 3,BNTX 바이오엔텍 2,BIIB 바이오젠 1,CRSP 크리스퍼 3,AZN 아스트라제네카 2,NVS 노바티스 2,HIMS 힘스앤허스 3,RXRX 리커전 1,VKTX 바이킹 2',
  의료: 'ISRG 인튜이티브서지컬 4,ABT 애보트 2,MDT 메드트로닉 1,SYK 스트라이커 2,BSX 보스턴사이언티픽 2,TMO 써모피셔 3,DHR 다나허 2,CVS CVS헬스 1,CI 시그나 1,ELV 엘리번스 1,DXCM 덱스콤 1,ILMN 일루미나 1,VEEV 비바 1',
  소비재: 'PG 프록터앤갬블 3,CL 콜게이트 1,KMB 킴벌리클라크 0,TGT 타깃 2,HD 홈디포 3,LOW 로우스 2,DG 달러제너럴 1,DLTR 달러트리 0,BBY 베스트바이 1,TJX TJX 2,KR 크로거 0,CHWY 츄이 1,W 웨이페어 0,GRMN 가민 2,SONY 소니 4,GME 게임스톱 4',
  식음료: 'PEP 펩시코 3,MNST 몬스터베버리지 2,KHC 크래프트하인즈 0,GIS 제너럴밀스 0,HSY 허쉬 1,MDLZ 몬델리즈 1,CMG 치폴레 3,YUM 얌브랜즈 1,DPZ 도미노피자 2,CELH 셀시우스 2,BUD AB인베브 1,CAVA 카바 2,WING 윙스탑 1,BROS 더치브로스 1',
  패션뷰티: 'LULU 룰루레몬 2,DECK 데커스 2,ONON 온홀딩 3,EL 에스티로더 1,ULTA 울타뷰티 1,ELF 엘프뷰티 2,RL 랄프로렌 1,CROX 크록스 1,TPR 태피스트리 1,VFC VF코퍼레이션 0,UAA 언더아머 0',
  엔터게임: 'DIS 디즈니 4,WBD 워너브라더스 1,EA EA 2,TTWO 테이크투 3,RBLX 로블록스 4,ROKU 로쿠 1,LYV 라이브네이션 2,DKNG 드래프트킹스 1,NTDOY 닌텐도 4,AMC AMC 1,WMG 워너뮤직 0',
  여행: 'BKNG 부킹홀딩스 4,EXPE 익스피디아 1,MAR 메리어트 2,HLT 힐튼 2,DAL 델타항공 2,UAL 유나이티드항공 2,AAL 아메리칸항공 0,LUV 사우스웨스트 0,CCL 카니발 2,RCL 로열캐리비안 3,LVS 라스베이거스샌즈 1,JOBY 조비 3',
  우주방산: 'LMT 록히드마틴 4,RTX RTX 3,NOC 노스롭그루먼 3,GD 제너럴다이내믹스 2,LHX L3해리스 1,GE GE에어로스페이스 4,HON 하니웰 2,ASTS AST스페이스모바일 4,LUNR 인튜이티브머신스 2,AVAV 에어로바이런먼트 2,KTOS 크라토스 2,AXON 액손 3,ACHR 아처에비에이션 2,RDW 레드와이어 1',
  소재: 'LIN 린데 2,FCX 프리포트맥모란 2,NEM 뉴몬트 2,NUE 뉴코 1,AA 알코아 1,CLF 클리블랜드클리프스 0,DOW 다우 0,DD 듀폰 1,SHW 셔윈윌리엄스 1,MP MP머티리얼즈 3',
  산업: 'CAT 캐터필러 4,DE 디어 3,UPS UPS 2,FDX 페덱스 2,UNP 유니언퍼시픽 2,MMM 3M 1,EMR 에머슨 1,ETN 이튼 3,PH 파커하니핀 1,IR 잉거솔랜드 1,VRT 버티브 4,PWR 콴타서비스 2,WM 웨이스트매니지먼트 1,TEL TE커넥티비티 1,CSX CSX 0',
  통신: 'T AT&T 2,VZ 버라이즌 2,TMUS T모바일 3,CMCSA 컴캐스트 1,NOK 노키아 1',
  리츠: 'O 리얼티인컴 3,AMT 아메리칸타워 2,PLD 프로로지스 2,EQIX 에퀴닉스 3,SPG 사이먼프로퍼티 1,DLR 디지털리얼티 2,VICI VICI 1',
  신기술: 'RGTI 리게티 3,QBTS 디웨이브 3,QUBT 퀀텀컴퓨팅 2,SERV 서브로보틱스 2,IREN 아이렌 3,NBIS 네비우스 4,CRWV 코어위브 4,BMNR 비트마인 2',
  지수ETF: 'RSP 동일가중500 1,VTI 전체시장 3,VT 전세계 2,EWY 한국ETF 2,EEM 신흥국 1,FXI 중국대형주 1,INDA 인도 1,EWJ 일본 1,XLK 기술섹터 3,XLF 금융섹터 1,XLE 에너지섹터 1,XLV 헬스케어섹터 1,SOXX 반도체ETF 3,ARKG 유전체 1,BOTZ 로봇ETF 2,ITA 방산ETF 2,VGT 기술ETF 2,MAGS 매그니피센트7 4',
  레버리지: 'FAS 금융3배 3,TNA 소형주3배 3,LABU 바이오3배 3,YINN 중국3배 3,NUGT 금광2배 2,CONL 코인베이스2배 3,MSTX 스트래티지2배 4,PLTU 팔란티어2배 3,FBL 메타2배 2,GGLL 구글2배 2,AMZU 아마존2배 2,AAPU 애플2배 2,MSFU 마소2배 2,AMDL AMD2배 3,TSMX TSMC2배 3,BITX 비트코인2배 3,ETHU 이더리움2배 2,SOXS 반도체인버스3배 3,BOIL 천연가스2배 1,NAIL 주택건설3배 2,WEBL 인터넷3배 2,DPST 지역은행3배 1,IONX 아이온큐2배 3,MULL 마이크론2배 3',
  배당: 'VYM 고배당 2,DGRO 배당성장 2,VIG 배당귀족성장 2,HDV 핵심고배당 1,SPYD S&P고배당 1,NOBL 배당귀족 2,QYLD 나스닥커버드콜 1,DIVO 배당프리미엄 1,SPYI S&P월배당 2,QQQI 나스닥월배당 3',
  원자재: 'UNG 천연가스 1,CPER 구리 1,PPLT 백금 1,DBA 농산물 0,URA 우라늄 2,LIT 리튬 1,GDX 금광기업 2,WEAT 밀 0,CORN 옥수수 0',
  채권: 'IEF 중기국채 1,SHY 단기국채 0,BND 종합채권 1,LQD 회사채 1,HYG 하이일드 1,TIP 물가연동 1,EDV 초장기국채 2',
  코인: 'SOL 솔라나 4,XRP 리플 4,DOGE 도지코인 4,ADA 에이다 1,AVAX 아발란체 1,LINK 체인링크 2,MARA 마라 2,RIOT 라이엇 2,CLSK 클린스파크 1'
};
const KR = {
  반도체: 'SK스퀘어 4,한미반도체 4,DB하이텍 2,리노공업 3,이오테크닉스 3,HPSP 3,원익IPS 2,주성엔지니어링 2,솔브레인 1,동진쎄미켐 1,삼성전기 4,LG이노텍 3,ISC 2,테크윙 2,심텍 0,대덕전자 1,이수페타시스 4,파크시스템스 2',
  소프트웨어: '더존비즈온 1,삼성SDS 2,솔트룩스 1,코난테크놀로지 1,한글과컴퓨터 1,루닛 3,뷰노 1,카페24 1',
  인터넷: '카카오뱅크 2,카카오페이 2,SOOP 2,가비아 0,케이아이엔엑스 1',
  전기차: '기아 4,현대모비스 3,HL만도 1,한온시스템 0,현대위아 1,에스엘 1,한국타이어 2,현대오토에버 3',
  배터리: '삼성SDI 4,SK이노베이션 3,에코프로 5,에코프로비엠 4,포스코퓨처엠 4,엘앤에프 3,LG화학 4,롯데에너지머티리얼즈 1,천보 0,엔켐 1,더블유씨피 0',
  에너지: 'S-Oil 2,GS 2,한국가스공사 1,SK가스 1,E1 1',
  원전전력: '두산에너빌리티 5,한국전력 3,효성중공업 5,LS일렉트릭 4,HD현대일렉트릭 5,한전기술 2,한전KPS 1,비에이치아이 2,대한전선 2,LS 3,일진전기 2,씨에스윈드 1',
  금융: '신한지주 3,하나금융지주 3,우리금융지주 2,메리츠금융지주 4,기업은행 2,BNK금융지주 2,iM금융지주 0,JB금융지주 1,미래에셋증권 3,한국금융지주 3,키움증권 3,삼성증권 2,NH투자증권 2,삼성생명 3,삼성화재 3,DB손해보험 2,현대해상 1,한화생명 1',
  바이오: '셀트리온 4,알테오젠 5,유한양행 3,한미약품 3,SK바이오팜 3,SK바이오사이언스 1,HLB 3,리가켐바이오 3,펩트론 3,에이비엘바이오 4,삼천당제약 2,종근당 1,대웅제약 2,녹십자 1,휴젤 3,파마리서치 4,보로노이 2,메디톡스 1',
  의료: '클래시스 3,오스템임플란트 1,덴티움 0,씨젠 1,인바디 1,원텍 1',
  소비재: 'LG전자 4,삼성물산 3,신세계 2,이마트 1,롯데쇼핑 1,현대백화점 2,BGF리테일 1,GS리테일 1,코웨이 2,LG생활건강 2,KT&G 3',
  식음료: '삼양식품 5,농심 3,오뚜기 2,오리온 3,CJ제일제당 2,빙그레 2,하이트진로 1,롯데칠성 1,롯데웰푸드 1,동원산업 1,풀무원 0,교촌에프앤비 0',
  패션뷰티: '에이피알 5,아모레퍼시픽 4,한국콜마 2,코스맥스 3,실리콘투 4,달바글로벌 2,F&F 2,휠라홀딩스 1,영원무역 1,클리오 0',
  엔터게임: '하이브 5,JYP 4,에스엠 4,와이지엔터 3,CJ ENM 1,스튜디오드래곤 1,크래프톤 5,엔씨소프트 2,넷마블 2,펄어비스 3,카카오게임즈 0,위메이드 1,시프트업 3,데브시스터즈 1',
  여행: '대한항공 4,제주항공 1,호텔신라 2,하나투어 1,모두투어 0,강원랜드 2,파라다이스 2,롯데관광개발 2,티웨이항공 0',
  우주방산: '현대로템 5,LIG넥스원 5,한국항공우주 4,한화시스템 4,풍산 2,쎄트렉아이 1,인텔리안테크 1,켄코아에어로스페이스 0',
  조선해운: 'HD현대중공업 5,삼성중공업 4,HD한국조선해양 4,HD현대미포 3,HMM 4,팬오션 1,한화엔진 2,HD현대마린솔루션 3,대한해운 0,세진중공업 0',
  소재: 'POSCO홀딩스 4,현대제철 2,고려아연 4,롯데케미칼 1,금호석유 1,한화솔루션 2,효성티앤씨 1,OCI홀딩스 1,세아베스틸지주 0,동국제강 0,KCC 1',
  산업: '두산 4,현대건설 3,삼성E&A 2,대우건설 1,GS건설 1,DL이앤씨 1,두산밥캣 2,HD현대건설기계 1,현대글로비스 3,CJ대한통운 1,현대엘리베이터 2,한화 3,SK 3,LG 3',
  통신: 'SK텔레콤 3,KT 3,LG유플러스 1,쏠리드 0,케이엠더블유 1',
  신기술: '두산로보틱스 4,레인보우로보틱스 5,로보티즈 3,에스피지 1,유진로봇 1,뉴로메카 1',
  리츠: '맥쿼리인프라 3,SK리츠 1,롯데리츠 0,ESR켄달스퀘어리츠 1',
  지수ETF: '코스피200 4,코스닥150 3',
  레버리지: '코스피레버리지 3,곱버스 4,코스닥레버리지 2'
};
// 시장의 전설: 종목이 아니라 투자 이야기에서 나온 신화 개미
const MYTH = '복리의 신 6,배당 여신 6,세력 대왕 5,공매도 사신 5,존버 대선사 6,황소 군주 6,곰 황제 5,캔들 용왕 6,이동평균 신선 5,거래량 해일신 5,골든크로스 천사 6,데드크로스 마왕 5,따따블 불사조 6,손절의 현자 5,물타기 수룡 4,상한가 뇌신 6,하한가 빙신 5,우상향 산신령 6,분할매수 수호령 5,떡상 천마 6';
const FIX = { NVDA: '엔비디아', TSLA: '테슬라', AAPL: '애플', MSFT: '마이크로소프트', AMZN: '아마존', AVGO: '브로드컴', TSM: 'TSMC', ASML: 'ASML', QQQ: '나스닥100', SOXL: '반도체3배', SCHD: '배당다우존스', TQQQ: '나스닥3배', GLD: '금', SPY: 'S&P500', TLT: '장기국채', JEPQ: '나스닥프리미엄', VOO: 'S&P500 저비용', DIA: '다우존스', IWM: '러셀2000', QLD: '나스닥2배', UPRO: 'S&P3배', KORU: '한국3배', TSLL: '테슬라2배', NVDL: '엔비디아2배', SQQQ: '나스닥인버스3배', JEPI: 'S&P프리미엄', SGOV: '초단기국채', TMF: '장기국채3배', PLTR: '팔란티어', META: '메타', GOOGL: '알파벳', AMD: 'AMD', COIN: '코인베이스', MSTR: '스트래티지', NFLX: '넷플릭스', IONQ: '아이온큐', RKLB: '로켓랩', LLY: '일라이릴리', COST: '코스트코', BTC: '비트코인', KO: '코카콜라', JNJ: '존슨앤드존슨', JPM: 'JP모건', V: '비자', WMT: '월마트', XOM: '엑슨모빌', NKE: '나이키', MCD: '맥도날드', SBUX: '스타벅스', BA: '보잉', UNH: '유나이티드헬스', BRKB: '버크셔', SMH: '반도체ETF', ARKK: '혁신ETF', SLV: '은', USO: '원유', ETH: '이더리움', UVXY: '공포지수', XMAS: '산타 랠리' };
export const NAMES = { ...FIX };
const GR = ['일반', '고급', '정예', '영웅', '유니크', '레전드', '신화'];
const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const TINT = ['#E8523F', '#F28537', '#F4C553', '#5FB37A', '#28766A', '#4F7FD0', '#3C4A78', '#8A5BC7', '#C9507E', '#8FE3FF', '#FFFCF4', '#A9B6C8'];
function look(id, sec, gr, used) {
  const w = SECTORS[sec]; let h = hash(id), k = 0; const p = (a, s) => a[(h >>> s) % a.length];
  for (;; k++, h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0) {
    const hat = p(w.hats, 2), pr = p(w.prs, 5), bk = gr > 2 ? p(w.bks, 9) : '', su = p(w.sus, 12), c1 = p(TINT, 15), key = [hat, pr, bk, su, c1].join();
    if (used.has(key) && k < 60) continue; used.add(key);
    const a = { sk: p(w.sks, 18), su, hat, hc: c1, pr, pc: p(TINT, 21), pt: (h >>> 24) % 5 }; if ((h >>> 7) % 3 === 0) a.tie = p(TINT, 6); if (gr === 2 || (gr > 2 && (h >>> 11) % 2)) a.cape = p(TINT, 10);
    if (bk) { a.bk = bk; a.bc = p(TINT, 3); if (a.bk === 'angel' && (h & 1)) a.bc = '#FFFCF4'; } if (w.faces.length && (h >>> 14) % 3 === 0) a.fc = w.faces[(h >>> 8) % w.faces.length]; return a;
  }
}
/** taken: 이미 손으로 그린 종목 id. 돌려주는 순서는 늘 같다 */
export function buildRoster(taken) {
  const out = [], have = new Set(taken), used = new Set();
  const put = (id, name, gr, sec, kr) => { if (have.has(id)) return; have.add(id); NAMES[id] = name; const j = SECTORS[sec].jobs; out.push({ id, gr: GR[gr], ch: sec === '신화' ? '시장의 신화' : j[hash(id + sec) % j.length], sec, kr, a: look(id, sec, gr, used) }); };
  for (const sec in US) for (const s of US[sec].split(',')) { const m = s.match(/^(\S+) (.+) (\d)$/); put(m[1], m[2], +m[3], sec, 0); }
  for (const sec in KR) for (const s of KR[sec].split(',')) { const m = s.match(/^(.+) (\d)$/); put(m[1], m[1], +m[2], sec, 1); }
  for (const s of MYTH.split(',')) { const m = s.match(/^(.+) (\d)$/); put(m[1], m[1], +m[2], '신화', 0); }
  return out;
}
export const nameOf = id => NAMES[id] || id;
/** 이름표: 한국 주식은 한글만, 미국 주식은 티커 + 한글 */
export const label = id => /^\d/.test(id) || !/^[A-Z.]+$/.test(id) || nameOf(id) === id ? nameOf(id) : id === 'XMAS' ? nameOf(id) : id + ' ' + nameOf(id);
export const short = id => /^\d/.test(id) || id === 'XMAS' ? nameOf(id) : id;
/** 손으로 그린 종목(rush.js 의 CARDS + CREW 순서와 같아야 한다. 테스트가 확인한다) */
export const HAND = 'QQQ SOXL SCHD TQQQ GLD SPY NVDA TSLA AMZN TLT JEPQ VOO DIA IWM QLD UPRO KORU TSLL NVDL SQQQ JEPI SGOV TMF TSM 삼성전자 SK하이닉스 ASML AAPL AVGO MSFT PLTR META GOOGL AMD COIN MSTR NFLX IONQ RKLB LLY COST BTC KO JNJ JPM V WMT XOM NKE MCD SBUX BA UNH BRKB SMH ARKK SLV USO ETH UVXY 현대차 네이버 카카오 LG에너지솔루션 한화에어로스페이스 한화오션 삼성바이오로직스 KB금융 XMAS'.split(' ');
export const ROSTER = buildRoster(HAND);
/** 저장 순번: 뒤에만 덧붙인다 */
export const ORDER = [...HAND, ...ROSTER.map(x => x.id)];
