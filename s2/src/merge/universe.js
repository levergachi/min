// 모의투자에서 찾을 수 있는 종목 목록. 종목 코드·이름·분야·꼬리표·하는 일만 있고 가격·등급·전망은 없다.
// 가격이 있는 종목(priced)은 charts.json 에 실제 종가가 있는 것뿐이다. 나머지는 '시세 준비 중'으로 이름만 보인다.
// 지수 편입(S&P500·나스닥100·다우·코스피200), 배당·가치·성장 꼬리표, 상장 상태는 손으로 적은 분류다. 2026년 기준 확인 필요. 투자 권유가 아니다.
// 적는 법: '@분야,나라,종류,가격있음' 다음 줄에 '코드 이름=하는 일#꼬리표'. 한국은 코스피 그대로, 코스닥은 코드 뒤에 q. 하는 일이 없으면 facts.js 사전에서 찾는다.
import { brief } from './facts.js?v=m2-3';
export const TAGS = {'L': '대형', 'G': '성장', 'V': '가치', 'D': '배당', 'M': '월배당', 'E': '필수소비', 'R': '리츠', '2': '2배', '3': '3배', 'I': '인버스', 'N': 'S&P500', 'Q': '나스닥100', 'W': '다우', 'K': '코스피200'};
const D = `
@반도체,US,stock,1
ALAB 아스테라랩스#G|AMD AMD#LGNQ|SITM SI타임|TXN 텍사스인스트루먼츠#DNQ|MRVL 마벨테크놀로지#NQ|SIMO 실리콘모션테크놀로지|COHR 코히런트|LITE 루멘텀|ASML ASML#LGQ|ONTO 온투이노베이션|AVGO 브로드컴#LGDNQ|NXPI NXP반도체#NQ|TSM TSMC#LG|ASX ASE테크놀로지|MXL 맥스리니어|KLAC KLA#NQ|ADI 아날로그디바이스#NQ|MPWR 모노리식파워#N|NVDA 엔비디아#LGNQW|RMBS 램버스|STX 씨게이트#N|MU 마이크론#LGNQ|ARM ARM#GQ|WDC 웨스턴디지털#N|TER 테라다인#N|AMAT 어플라이드머티리얼즈#NQ|MCHP 마이크로칩#NQ|CRDO 크레도테크놀로지#G|SNDK 샌디스크#N|LRCX 램리서치#NQ|QCOM 퀄컴#DNQ|INTC 인텔#VNQ|AAOI 어플라이드옵토|POET 포엣테크놀로지스
@배터리·에너지,US,stock,1
SEI 솔라리스에너지|PSX 필립스66#VDN|BE 블룸에너지|EOG EOG#DN|COP 코노코필립스#VDN|VLO 발레로에너지#VDN|CEG 컨스텔레이션에너지#GNQ|CVX 셰브론#LVDNW|MPC 마라톤페트롤리엄#VDN|GEV GE버노바#GN|VST 비스트라#GN|XOM 엑슨모빌#LVDN|PBR-A 페트로브라스(우선주)|OXY 옥시덴탈#N|TLN 탈렌에너지|FANG 다이아몬드백#NQ|D 도미니언에너지#DN|TTE 토탈에너지스#VD|TPL 텍사스퍼시픽랜드#N|NEE 넥스트라에너지#DN|VNOM 바이퍼에너지|FSLR 퍼스트솔라#N|NXT 넥스트랙커|ENS 에너시스|DVN 데본에너지#VDN|LNG 셰니어|OKE 원오크#DN|CCJ 카메코|BKR 베이커휴즈#NQ|TRGP 타르가리소시스#N|KMI 킨더모건#DN|E 에니(Eni)#VD|DUK 듀크에너지#DN|EQT EQT#N|WMB 윌리엄스#DN|SLB SLB(슐럼버거)#N|ALB 알버말#N|SEDG 솔라엣지|OKLO 오클로#G
@전자·IT기기,US,stock,1
NTAP 넷앱#N|HPE HPE#VN|TEL TE커넥티비티#N|P 에버퓨어=기업용 저장장치를 만드는 회사|DELL 델#N|SANM 산미나|GRMN 가민#N|SMCI 슈퍼마이크로#N|APH 암페놀#N|KEYS 키사이트#N|TTMI TTM테크놀로지스|JBL 자빌#N|CLS 셀레스티카|ANET 아리스타네트웍스#GN|FLEX 플렉스|GLW 코닝#N|CSCO 시스코#LVDNQW|ENVX 에노빅스|AAPL 애플#LNQW
@소프트웨어·AI,US,stock,1
MSFT 마이크로소프트#LGNQW|CDNS 케이던스#NQ|APP 앱러빈#GNQ|TEM 템퍼스AI#G|DDOG 데이터독#GNQ|SNPS 시놉시스#NQ|TYL 타일러#N|CRWV 코어위브#G|ADSK 오토데스크#NQ|SNOW 스노우플레이크#G|PLTR 팔란티어#LGNQ|WDAY 워크데이#NQ|TRI 톰슨로이터#Q|TEAM 아틀라시안#Q|ORCL 오라클#LN|CRWD 크라우드스트라이크#GNQ|OKTA 옥타|SAP SAP#L|INTU 인튜이트#NQ|IBM IBM#LVDNW|INOD 이노데이터|CRM 세일즈포스#LNW|NBIS 네비우스그룹#G|ACN 액센츄어#N|SHOP 쇼피파이#GQ|FISV 파이서브#N|FROG 제이프로그|FTNT 포티넷#NQ|NET 클라우드플레어#G|ADBE 어도비#NQ|ROP 로퍼#NQ|ZS 지스케일러#GNQ|TWLO 트윌리오|IONQ 아이온큐#G|U 유니티|QUBT 퀀텀컴퓨팅#G|IREN 아이렌#G|PANW 팰로앨토#GNQ|NOW 서비스나우#GN|APLD 어플라이드디지털#G
@의료·바이오,US,stock,1
ISRG 인튜이티브서지컬#GNQ|ENSG 엔사인그룹|MRNA 모더나#GN|LLY 일라이릴리#LGN|EXEL 엑셀리시스|ABT 애보트#DN|CNC 센틴#VN|REGN 리제네론#NQ|TEVA 테바|MOH 몰리나헬스케어|NTRA 나테라#G|HCA HCA#N|TMO 써모피셔#LN|RXRX 리커젼파마#G|AMGN 암젠#DNQW|GMED 글로버스메디컬|UNH 유나이티드헬스#LVNW|CRVL 코르벨=의료비 심사·관리 서비스|ELV 엘리번스헬스#VN|JNJ 존슨앤드존슨#LVDNW|RVMD 레볼루션메디신|EYE 내셔널비전|ABBV 애브비#LDN|NVO 노보노디스크#LG|VRTX 버텍스파마#GNQ|CVS CVS헬스#VN|SYK 스트라이커#N|MCK 매케슨#N|PFE 화이자#VDN|MRK 머크#LVDNW|HIMS 힘스앤허스#G
@금융,US,stock,1
SEZL 세즐#G|PGY 파가야#G|BLK 블랙록#DN|PYPL 페이팔#NQ|ARES 아레스매니지먼트|AMP 아메리프라이즈#N|KKR KKR#N|SPGI S&P글로벌#N|HOOD 로빈후드#GN|AON AON(에이온 보험중개)#N|IBKR 인터랙티브브로커스#N|AJG 아서갤러거#N|XYZ 블록(스퀘어)#N|ACGL 아치캐피털#N|V 비자#LNW|CBOE CBOE글로벌마켓#N|MCO 무디스#N|MA 마스터카드#LN|BX 블랙스톤#N|MET 메트라이프#VDN|BRK-B 버크셔B#LVN|MSCI MSCI#N|SCHW 찰스슈왑#N|CME CME그룹#N|NDAQ 나스닥(거래소)#N|ALL 올스테이트#VN|WFC 웰스파고#LVDN|GS 골드만삭스#LVDNW|MRSH 마시#N|TRIN 트리니티캐피탈#D|AFL 애플랙#DN|ICE 인터컨티넨탈익스체인지#N|MS 모건스탠리#LDN|AIG AIG#VN|RJF 레이먼드제임스#N|NTRS 노던트러스트#N|PGR 프로그레시브#N|HIG 하트퍼드#VN|TRV 트래블러스#VNW|BMNR 비트마인|BNY BNY멜론#N|COF 캐피털원#N|HBAN 헌팅턴뱅크셰어스#DN|JPM JP모건#LVDNW|WTW 윌리스타워스왓슨#N|AXP 아메리칸익스프레스#LNW|C 씨티그룹#VDN|CB 처브#VDN|BAC 뱅크오브아메리카#LVDN|PRU 프루덴셜파이낸셜#VDN|APO 아폴로글로벌#N|BAC-PQ BofA 우선주 Q#D|USB US뱅코프#VDN|FITB 피프스서드#DN|TFC 트루이스트#VDN|PNC PNC파이낸셜#VDN|MAIN 메인스트리트캐피탈#DM|MTB M&T뱅크#DN|MSTR 스트래티지#GQ|STT 스테이트스트리트#N|CM CIBC#D|COIN 코인베이스#GN
@산업·로봇·방산,US,stock,1
NVT 엔벤트일렉트릭|FIX 컴포트시스템즈#N|PWR 콴타서비시스#N|AAON 에이온|VRT 버티브#GN|PH 파카하니핀#N|IR 잉거솔랜드#N|PAYX 페이첵스#DNQ|MYRG MYR그룹|GE GE에어로스페이스#LN|ESLT 엘빗|LHX L3해리스#N|ROK 로크웰오토메이션#N|HWM 하우멧에어로#N|ETN 이튼#N|CGNX 코그넥스|CW 커티스라이트|JCI 존슨콘트롤즈#N|RTX RTX#N|LMT 록히드마틴#DN|TDG 트랜스다임#N|GWW 그레인저#N|AME 아메텍#N|MMM 3M#DNW|FAST 패스널#NQ|CTAS 신타스#NQ|OTIS 오티스#N|CAT 캐터필러#LVDNW|URI 유나이티드렌탈#N|ADP ADP#DNQ|EMR 에머슨일렉트릭#DN|GD 제너럴다이내믹스#DN|MTZ 마스텍|MOD 모딘|HON 하니웰#NQW|TT 트레인테크놀로지#N|NOC 노스롭그루먼#N|AVAV 에어로바이런먼트|CMI 커민스#DN|ITW 일리노이툴웍스#DN|WAB 웨스팅하우스에어브레이크#N|WM 웨이스트매니지먼트#DN|BA 보잉#NW|RSG 리퍼블릭서비스#N|CARR 캐리어글로벌#N
@인터넷·미디어,US,lev,1
AMZU 아마존 2배#2|FBL 메타 2배#2|METU 메타 2배 디렉시온#2|GGLL 알파벳 2배#2
@우주·통신,US,stock,1
TMUS T모바일#NQ|CIEN 시에나#N|TIGO 밀리콤|T AT&T#VDN|VISN 비스탄스네트웍스=통신망 장비를 만드는 회사|VZ 버라이즌#VDNW|MSI 모토로라솔루션스#N|RKLB 로켓랩#G|RDW 레드와이어|ASTS AST스페이스모바일#G
@자동차·전기차,US,stock,1
CVNA 카바나#N|TSLA 테슬라#LGNQ|ORLY 오릴리#NQ|GM GM#VN|F 포드#VDN|AZO 오토존#N|PCAR 팩카#NQ
@음식·음료,US,stock,1
CELH 셀시어스#G|DPZ 도미노피자#N|PEP 펩시코#DENQ|EAT 브링커|MNST 몬스터#ENQ|CASY 케이시스#E|MCD 맥도날드#LDNW|STZ 콘스텔레이션브랜즈#DEN|SBUX 스타벅스#DNQ|PM 필립모리스#LVDEN|MO 알트리아#VDEN|CMG 치폴레#GN|KO 코카콜라#LVDENW|QSR 레스토랑브랜즈#D|HSY 허쉬#DEN|DE 디어#VN|YUM 얌브랜즈#N|GIS 제너럴밀스#VDEN|UVV 유니버설#DE|CTVA 코르테바#N
@인터넷·미디어,US,stock,1
AMZN 아마존#LGNQW|RDDT 레딧#G|TTD 트레이드데스크#GN|PDD PDD홀딩스(테무)#Q|META 메타#LGNQ|NFLX 넷플릭스#LGNQ|DASH 도어대시#GNQ|DUOL 듀오링고#G|GRAB 그랩|GOOGL 구글#LGNQ|SPOT 스포티파이#G|EBAY 이베이#N|MELI 메르카도리브레#GQ|SKYD 파라마운트스카이댄스=영화·방송을 만드는 미디어 회사|UBER 우버#GN|CMCSA 컴캐스트#VNQ|FOXA 폭스#N
@여행·운송,US,stock,1
BKNG 부킹홀딩스#NQ|RCL 로열캐리비안#N|CCL 카니발#N|CHRW CH로빈슨#N|ABNB 에어비앤비#GNQ|EXPE 익스피디아#N|UNP 유니온퍼시픽#N|CSX CSX#NQ|UAL 유나이티드항공#N|FDX 페덱스#VN|ODFL 올드도미니언#NQ|MAR 메리어트#NQ|AER 에어캡|NSC 노퍽서던#N|CNI 캐나디안내셔널레일|DAL 델타항공#N|UPS UPS#VDN|HLT 힐튼#N
@건설·소재,US,stock,1
NUE 뉴코#VN|STLD 스틸다이내믹스#VN|NEM 뉴몬트#N|AA 알코아|CRH CRH#N|FCX 프리포트맥모란#N|FERG 퍼거슨|LIN 린데#LNQ|APD 에어프로덕츠#N|MLM 마틴마리에타#N|ECL 에코랩#N|SHW 셔윈윌리엄스#NW|VMC 벌칸머티리얼즈#N|DHI D.R.호튼#N|MP MP머티리얼스
@반도체,KR,stock,1
000660 SK하이닉스#LGK|005930 삼성전자#LK
@의료·바이오,US,etf,1
ARKG 유전체 ETF#G|IBB 바이오 ETF|XLV 헬스케어 ETF
@소비·유통,US,stock,1
OLLI 올리스|TJX TJX#N|CROX 크록스|PG P&G#LVDENW|EL 에스티로더#EN|COST 코스트코#LENQ|WMT 월마트#LDENW|LOW 로우스#DN|HD 홈디포#LDNW|POOL 풀#N|ROST 로스#NQ|TSCO 트랙터서플라이#N|WSM 윌리엄스소노마#N|DECK 데커스#GN|PSMT 프라이스스마트#E|DDS 딜라즈|LULU 룰루레몬#N|NKE 나이키#DNW
@소프트웨어·AI,US,lev,1
PLTU 팔란티어 2배 ETF#2|PTIR 팔란티어 2배#2|TEMT 템퍼스 2배#2|MSFU 마소 2배#2|TECL 기술 3배#3|IONX 아이온큐 2배#2|AIBU AI빅데이터 2배#2|ORCX 오라클 2배#2|APLX 어플라이드디지털 2배#2
@부동산·리츠,US,stock,1
DLR 디지털리얼티#DRN|VTR 벤타스#DRN|IRM 아이언마운틴#DRN|EQIX 에퀴닉스#RN|CBRE CBRE#N|O 리얼티인컴#DMRN|EXR 엑스트라스페이스#DRN|PLD 프롤로지스#DRN|AMT 아메리칸타워#DRN|CCI 크라운캐슬#DRN|VICI 비치프라퍼티스(VICI)#DRN|PSA 퍼블릭스토리지#DRN|SPG 사이먼프로퍼티#DRN|WELL 웰타워#DRN|VMRK 비브마크레지덴셜=미국 임대 아파트를 가진 리츠#R
@게임·엔터,US,stock,1
TTWO 테이크투#NQ|TKO TKO그룹#N|DIS 디즈니#LNW|LYV 라이브네이션#N
@배터리·에너지,US,etf,1
USO 원유 ETF|XLE 에너지 ETF|BATT 2차전지·리튬 ETF|LIT 리튬·배터리 ETF|XLU 유틸리티 ETF|ICLN 친환경 ETF
@의료·바이오,KR,etf,1
0083S0 1Q 미국메디컬AI=미국 의료 AI 회사 모음
@소프트웨어·AI,US,etf,1
XLK 기술 ETF|AIQ AI ETF|IGV 소프트웨어 ETF
@소프트웨어·AI,KR,etf,1
495940 RISE 미국AI테크액티브|465580 ACE 미국빅테크TOP7 Plus|381170 TIGER 미국테크TOP10 INDXX
@의료·바이오,US,lev,1
MRNX 모더나 2배#2|LABU 바이오 3배#3|LLYX 릴리 2배#2|RXL 헬스케어 2배#2|UNHG 유나이티드헬스 2배#2|NVOX 노보 2배#2
@지수·채권·금·코인,US,lev,1
TQQQ 나스닥100 3배 ETF#3|QLD 나스닥100 2배 ETF#2|SSO S&P 2배#2|UWM 러셀2000 2배#2|TMF 미국장기국채 3배#3|ETHU 이더리움 2배#2|KORU 한국 3배 ETF#3|BITX 비트코인 2배 ETF#2
@지수·채권·금·코인,US,etf,1
ARKK 혁신 ETF#G|MAGS M7 ETF|QQQ 나스닥100 ETF|PDP 모멘텀 ETF|JEPQ 나스닥 월배당 ETF#DM|FFTY IBD50 성장주 ETF#G|PFFD 미국우선주 ETF#DM|VT 전세계주식 ETF|EWY 한국 ETF|SPY S&P500 ETF|SPHY 하이일드채 ETF#M|VTI 미국전체주식 ETF|IWM 러셀2000 ETF|INDA 인도 ETF|QUAL 퀄리티 ETF|DIA 다우30 ETF|ALLW 올웨더 ETF|AOK 보수적자산배분 ETF|SCHD 배당 ETF#D|TSIC 미국 아이콘 ETF=미국 상징 기업 모음|RSP S&P500동일비중 ETF|BITO 비트코인선물 ETF|VEA 선진국 ETF|SGOV 초단기국채 ETF#M|GLDM 금 ETF|IDV 국제배당 ETF#D|EMLC 신흥국현지통화채 ETF|TLT 미국 장기국채#M|VUSB 초단기채 ETF|IEF 미국중기국채 ETF#M
@반도체,US,etf,1
SMH 반도체 ETF|SOXX 반도체 지수 ETF
@반도체,US,lev,1
AMDL AMD 2배 ETF#2|MVLL 마벨 2배#2|LITX 루멘텀 2배#2|ARMG ARM 2배#2|WDCX 웨스턴디지털 2배#2|MUU 마이크론 2배#2|TSMX TSMC 2배#2|SOXL 반도체 3배 ETF#3|SNXX 샌디스크 2배#2|NVDL 엔비디아 2배 ETF#2|CRDU 크레도 2배#2
@배터리·에너지,US,lev,1
UTSL 유틸리티 3배#3|OKLL 오클로 2배#2|BEX 블룸에너지 2배#2
@산업·로봇·방산,US,etf,1
ROBO 로봇·자동화 ETF|BOTZ 로봇·AI ETF|PAVE 미국인프라 ETF
@게임·엔터,US,etf,1
MEME 밈주식 ETF
@자동차·전기차,US,lev,1
TSLL 테슬라 2배 ETF#2
@지수·채권·금·코인,KR,etf,1
229200 KODEX 코스닥150|476760 ACE 미국30년국채액티브|481340 RISE 미국30년국채액티브|469830 SOL 초단기채권액티브|453850 ACE 미국30년국채액티브(H)
@소프트웨어·AI,KR,lev,1
465610 ACE 미국빅테크TOP7 Plus레버리지#2
@전자·IT기기,US,lev,1
ANEL 아리스타 2배#2|DLLL 델 2배#2|SMCX 슈퍼마이크로 2배#2
@배터리·에너지,KR,etf,1
487230 KODEX 미국AI전력핵심인프라|305720 KODEX 2차전지산업|305540 TIGER 2차전지테마|487240 KODEX AI전력핵심설비
@산업·로봇·방산,KR,etf,1
466920 SOL 조선TOP3플러스|494840 TIGER 미국방산TOP10
@우주·통신,US,etf,1
XOVR 스페이스X 간접 ETF=성장주와 비상장사에 투자
@금융,US,etf,1
VFH 뱅가드 금융 ETF|XLF 금융 ETF
@반도체,KR,lev,1
423920 TIGER 미국필라델피아반도체레버리지#2
@건설·소재,US,etf,1
REMX 희토류 ETF
@부동산·리츠,US,etf,1
VNQ 미국리츠 ETF#R
@전자·IT기기,KR,etf,1
0142D0 TIGER 미국AI데이터센터TOP4Plus=미국 AI 데이터센터 회사 모음
@산업·로봇·방산,US,lev,1
VRTL 버티브 2배#2
@음식·음료,US,etf,1
DBA 농산물 ETF|VDC 뱅가드 필수소비 ETF#E|MOO 농업 ETF|XLP 필수소비 ETF#E
@지수·채권·금·코인,KR,lev,1
233740 KODEX 코스닥150레버리지#2
@자동차·전기차,KR,etf,1
371460 TIGER 차이나전기차SOLACTIVE
@금융,KR,etf,1
484880 SOL 금융지주플러스고배당#D
@금융,US,lev,1
BMNU 비트마인 2배#2|MSTX 스트래티지 2배#2
@건설·소재,US,lev,1
NAIL 주택건설 3배#3
@반도체,US,stock,0
ON 온세미#N|WOLF 울프스피드|SWKS 스카이웍스=스마트폰 무선 칩#N|QRVO 코보=무선 통신 칩#N|GFS 글로벌파운드리스=반도체 위탁 생산|STM ST마이크로=자동차·산업용 칩
@소프트웨어·AI,US,stock,0
MDB 몽고DB|PATH 유아이패스|AI C3AI|SOUN 사운드하운드|BBAI 빅베어AI|DOCU 도큐사인|ZM 줌|GTLB 깃랩|S 센티넬원|CHKP 체크포인트|RGTI 리게티#G|QBTS 디웨이브#G|HUBS 허브스팟=영업·마케팅 관리 프로그램|FIG 피그마=화면 디자인 협업 프로그램|FICO 페어아이작=신용점수를 만드는 회사#N|GDDY 고대디=인터넷 주소와 홈페이지#N|AKAM 아카마이=인터넷 전송과 보안#N|VRSN 베리사인=닷컴 주소를 관리하는 회사#N|CTSH 코그니전트=기업 IT 업무 대행#NQ|EPAM EPAM=소프트웨어 개발 대행#N|FFIV F5=앱 접속과 보안 장비#N|GEN 젠디지털=개인용 보안 프로그램#N|IT 가트너=IT 조사와 자문#N|PTC PTC=제품 설계 소프트웨어#N|TRMB 트림블=측량·위치 정보 기술#N|CDW CDW=기업용 IT 제품 판매#N|LDOS 레이도스=미국 정부 IT·방산 서비스#N|BR 브로드리지=금융회사용 전산 서비스#N|JKHY 잭헨리=은행용 전산 프로그램#N|RBRK 루브릭=데이터 백업과 보안
@전자·IT기기,US,stock,0
SONY 소니|HPQ HP=노트북과 프린터#N|ZBRA 지브라=바코드·물류용 단말기#N|TDY 텔레다인=정밀 센서와 카메라#N|LOGI 로지텍=마우스와 키보드
@인터넷·미디어,US,stock,0
PINS 핀터레스트|SNAP 스냅|CPNG 쿠팡|BABA 알리바바#V|JD 징둥|BIDU 바이두|SE 씨|ETSY 엣시|LYFT 리프트|ROKU 로쿠|CHTR 차터=미국 케이블·인터넷 회사#NQ|MTCH 매치그룹=데이팅 앱 틴더 운영#N|NWSA 뉴스코프=신문과 책을 내는 회사#N|OMC 옴니콤=세계적인 광고 회사#N|ZG 질로우=미국 부동산 정보 앱
@게임·엔터,US,stock,0
WBD 워너브라더스#NQ|EA EA#NQ|RBLX 로블록스#G|DKNG 드래프트킹스|NTDOY 닌텐도|AMC AMC|WMG 워너뮤직|HAS 해즈브로=장난감과 보드게임#N|MAT 마텔=인형과 장난감 자동차|NTES 넷이즈=중국의 온라인 게임 회사
@자동차·전기차,US,stock,0
RIVN 리비안#G|LCID 루시드|NIO 니오|LI 리오토|XPEV 샤오펑|TM 토요타#V|RACE 페라리|HMC 혼다#V|CHPT 차지포인트|APTV 앱티브=자동차 전기·전자 부품#N|GPC 제뉴인파츠=자동차 부품 유통#N|STLA 스텔란티스=지프·푸조를 만드는 회사|MBLY 모빌아이=자율주행용 카메라와 칩|HOG 할리데이비슨=대형 오토바이
@배터리·에너지,US,stock,0
QS 퀀텀스케이프|ENPH 엔페이즈|PLUG 플러그파워|EOSE 이오스에너지|RUN 선런|HAL 할리버튼#N|SO 서던컴퍼니#DN|SMR 뉴스케일#G|NRG NRG에너지#N|LEU 센트러스|NNE 나노뉴클리어|UEC 우라늄에너지|APA APA=석유와 가스 개발#N|EXE 익스팬드에너지=미국 천연가스 생산#N|AEP 아메리칸일렉트릭파워=미국 여러 주에 전기 공급#DNQ|AES AES=발전소와 재생에너지#N|AEE 아메렌=미주리·일리노이 전기 공급#N|ATO 애트모스에너지=도시가스 공급#N|AWK 아메리칸워터웍스=수돗물 공급 회사#N|CNP 센터포인트에너지=텍사스 전기·가스 공급#N|CMS CMS에너지=미시간 전기·가스 공급#N|ED 콘솔리데이티드에디슨=뉴욕의 전기 회사#DN|DTE DTE에너지=디트로이트 전기·가스#N|EIX 에디슨인터내셔널=남부 캘리포니아 전기#N|ES 에버소스에너지=뉴잉글랜드 전기·가스#N|ETR 엔터지=미국 남부 전기 공급#N|EVRG 에버지=캔자스 전기 공급#N|EXC 엑셀론=시카고 등 대도시 전기 공급#NQ|FE 퍼스트에너지=오하이오 등 전기 공급#N|LNT 얼라이언트에너지=아이오와 전기·가스#N|NI 나이소스=미국 중부 도시가스#N|PCG PG&E=북부 캘리포니아 전기·가스#N|PNW 피너클웨스트=애리조나 전기 공급#N|PEG PSEG=뉴저지 전기·가스#N|PPL PPL=펜실베이니아 전기 공급#N|SRE 셈프라=캘리포니아·텍사스 전기·가스#N|WEC WEC에너지=위스콘신 전기·가스#N|XEL 엑셀에너지=미국 중서부 전기·가스#NQ|BP BP=영국의 석유 회사|SHEL 셸=유럽의 큰 석유 회사|BWXT BWX테크놀로지스=원자로 부품 제작
@의료·바이오,US,stock,0
BMY BMS#VDN|GILD 길리어드#VDNQ|BNTX 바이오엔텍|BIIB 바이오젠#N|CRSP 크리스퍼|AZN 아스트라제네카|NVS 노바티스|VKTX 바이킹|MDT 메드트로닉#N|BSX 보스턴사이언티픽#N|DHR 다나허#N|CI 시그나#VN|DXCM 덱스콤#NQ|ILMN 일루미나|VEEV 비바|A 애질런트=실험실 분석 장비#N|ALGN 얼라인=투명 치아 교정기#N|BAX 박스터=수액과 병원용품#N|BDX 벡턴디킨슨=주사기와 검사 장비#N|CAH 카디널헬스=의약품 유통#N|COR 센코라=의약품 도매 유통#N|COO 쿠퍼=콘택트렌즈#N|CRL 찰스리버=신약 실험 대행#N|DVA 다비타=신장 투석 병원#N|DGX 퀘스트다이아그노스틱스=혈액 검사 기관#N|EW 에드워즈=심장 판막 기기#N|GEHC GE헬스케어=병원 영상 촬영 장비#NQ|HSIC 헨리샤인=치과용품 유통#N|HUM 휴매나=노인 건강보험#N|IDXX 아이덱스=반려동물 검사 장비#NQ|INCY 인사이트=혈액암·피부 질환 약#N|IQV 아이큐비아=임상시험 대행과 자료#N|LH 랩코프=검사 전문 기관#N|MTD 메틀러토레도=정밀 저울과 측정기#N|PODD 인슐렛=붙이는 인슐린 펌프#N|RMD 레즈메드=수면 무호흡 치료기#N|RVTY 레비티=진단·연구 장비#N|STE 스테리스=병원 소독 장비#N|TECH 바이오테크네=연구용 단백질과 시약#N|UHS 유니버설헬스=병원 운영 회사#N|VTRS 비아트리스=복제약 회사#N|WST 웨스트파마슈티컬=주사약 용기와 마개#N|WAT 워터스=화학 분석 장비#N|ZBH 짐머바이오메트=인공 관절#N|ZTS 조에티스=동물용 약과 백신#N|SNY 사노피=프랑스 제약회사|GSK GSK=영국 제약·백신 회사
@금융,US,stock,0
AFRM 어펌#G|SOFI 소파이#G|UPST 업스타트|NU 누뱅크#G|TOST 토스트#G|CRCL 서클|FOUR 시프트4|MARA 마라|RIOT 라이엇|CLSK 클린스파크|AIZ 어슈어런트=휴대폰·주택 보험#N|BEN 프랭클린템플턴=자산운용사#DN|BRO 브라운앤브라운=보험 중개#N|CFG 시티즌스파이낸셜=미국 동부 은행#N|CINF 신시내티파이낸셜=손해보험#N|CPAY 코페이=기업용 결제 카드#N|EG 에베레스트그룹=보험사의 보험(재보험)#N|ERIE 이리인뎀니티=보험 관리 회사#N|FDS 팩트셋=금융 자료 제공#N|FIS FIS=은행용 전산 시스템#N|GL 글로브라이프=생명보험#N|GPN 글로벌페이먼츠=가게 카드 결제 처리#N|IVZ 인베스코=QQQ를 운용하는 회사#DN|KEY 키코프=미국 중부 은행#N|L 로우스코퍼레이션=보험·호텔 지주회사#N|PFG 프린시펄=퇴직연금과 보험#N|RF 리전스파이낸셜=미국 남부 은행#N|SYF 싱크로니=매장 제휴 카드#N|TROW T로프라이스=자산운용사#DN|WRB WR버클리=기업용 손해보험#N|EFX 에퀴팩스=신용정보 회사#N|HSBC HSBC=영국계 세계 은행
@소비·유통,US,stock,0
CL 콜게이트#DEN|KMB 킴벌리클라크#VDEN|TGT 타깃#DEN|DG 달러제너럴#EN|DLTR 달러트리#EN|BBY 베스트바이#N|KR 크로거#EN|CHWY 츄이|W 웨이페어|GME 게임스톱|ONON 온홀딩#G|ULTA 울타뷰티#N|ELF 엘프뷰티|RL 랄프로렌#N|TPR 태피스트리#N|VFC VF코퍼레이션|UAA 언더아머|CHD 처치앤드와이트=베이킹소다 생활용품#EN|CLX 클로락스=표백제와 청소용품#DEN|KVUE 켄뷰=타이레놀 등 생활 의약품#N|DKS 딕스스포팅굿즈=운동용품 매장|GAP 갭=갭·올드네이비 옷|LEVI 리바이스=청바지 회사|BIRK 버켄스탁=샌들과 신발|UL 유니레버=비누·식품 생활용품
@음식·음료,US,stock,0
KHC 크래프트하인즈#VDENQ|MDLZ 몬델리즈#ENQ|BUD AB인베브|CAVA 카바#G|WING 윙스탑|BROS 더치브로스|ADM ADM=곡물 가공과 유통#EN|BF-B 브라운포맨=잭다니엘 위스키#N|BG 벙기=콩·곡물 가공#EN|CAG 콘아그라=냉동식품과 간식#DEN|CPB 캠벨=수프와 과자#DEN|DRI 다든=올리브가든 식당#N|HRL 호멜=스팸을 만드는 회사#DEN|KDP 큐리그닥터페퍼=커피와 탄산음료#ENQ|LW 램웨스턴=냉동 감자튀김#N|MKC 맥코믹=향신료와 소스#EN|SJM 스머커=잼과 커피#DEN|SYY 시스코푸드=식당 식재료 배달#DEN|TAP 몰슨쿠어스=맥주 회사#N|TSN 타이슨푸드=닭고기·소고기 가공#EN|SHAK 쉐이크쉑=햄버거 가게|DEO 디아지오=조니워커 등 술|BTI 브리티시아메리칸토바코=담배 회사#D
@여행·운송,US,stock,0
AAL 아메리칸항공|LUV 사우스웨스트#N|LVS 라스베이거스샌즈#N|JOBY 조비|ACHR 아처에비에이션|NCLH 노르웨지안크루즈=크루즈 여행#N|WYNN 윈리조트=고급 호텔과 카지노#N|MGM MGM리조트=라스베이거스 호텔#N|EXPD 익스피다이터스=국제 화물 대행#N|JBHT JB헌트=트럭 화물 운송#N|TCOM 트립닷컴=중국 여행 예약 앱
@산업·로봇·방산,US,stock,0
SERV 서브로보틱스|KTOS 크라토스|AXON 액손#GNQ|AOS AO스미스=온수기#N|ALLE 알레지온=문과 자물쇠#N|DOV 도버=산업 기계와 부품#N|GNRC 제너락=비상용 발전기#N|HII 헌팅턴잉걸스=미국 군함 조선소#N|HUBB 허벨=전기 배선 부품#N|IEX 아이덱스코퍼레이션=펌프와 정밀 기계#N|J 제이콥스=건설·설계 자문#N|LII 레녹스=에어컨과 난방기#N|NDSN 노드슨=접착제 분사 장비#N|PNR 펜테어=수영장·물 처리 장비#N|ROL 롤린스=해충 방제 서비스#N|SNA 스냅온=정비용 공구#N|SWK 스탠리블랙앤데커=전동 공구#N|TXT 텍스트론=비행기와 헬기#N|VLTO 베랄토=수질 검사 장비#N|XYL 자일럼=물 펌프와 처리 장비#N|FTV 포티브=측정 장비#N|VRSK 버리스크=보험용 자료 분석#NQ|CPRT 코파트=사고 차량 온라인 경매#NQ|EME 엠코=전기·설비 공사#N
@우주·통신,US,stock,0
LUNR 인튜이티브머신스#G|NOK 노키아|PL 플래닛랩스=위성 사진 회사
@건설·소재,US,stock,0
CLF 클리블랜드클리프스|DOW 다우#DN|DD 듀폰#N|AMCR 암코=식품 포장재#DN|AVY 에이버리데니슨=라벨과 스티커#N|BALL 볼=음료 캔#N|CF CF인더스트리스=질소 비료#N|IFF IFF=향료와 식품 원료#N|IP 인터내셔널페이퍼=종이 상자#DN|LYB 라이온델바젤=플라스틱 원료#DN|MOS 모자이크=비료 회사#N|PKG 패키징코프=종이 상자#N|PPG PPG=페인트 회사#N|SW 스머핏웨스트록=골판지 상자#N|LEN 레나=미국 주택 건설#N|NVR NVR=미국 주택 건설#N|PHM 펄티그룹=미국 주택 건설#N|BLDR 빌더스퍼스트소스=집 짓는 자재 유통#N|MAS 마스코=수도꼭지와 페인트#N|B 배릭마이닝=금과 구리 광산|RIO 리오틴토=철광석 광산|BHP BHP=호주 광산 회사
@부동산·리츠,US,stock,0
ARE 알렉산드리아=바이오 연구소 임대#RN|BXP BXP=대도시 사무실 임대#RN|CPT 캠던프로퍼티=아파트 임대#RN|CSGP 코스타그룹=부동산 자료와 사이트#N|DOC 헬스피크=병원 건물 임대#RN|ESS 에섹스=캘리포니아 아파트 임대#RN|FRT 페더럴리얼티=상가 임대#RN|HST 호스트호텔=호텔 건물 소유#RN|INVH 인비테이션홈즈=단독주택 임대#RN|KIM 킴코=동네 상가 임대#RN|MAA 미드아메리카아파트먼트=남부 아파트 임대#RN|REG 리전시센터스=마트 상가 임대#RN|SBAC SBA커뮤니케이션스=통신 기지국 임대#RN|UDR UDR=아파트 임대#RN|WY 와이어하우저=숲과 목재#RN
@지수·채권·금·코인,US,etf,0
VOO S&P500 저비용 ETF|IVV 아이셰어즈 S&P500 ETF=미국 대표 기업 500개|QQQM 나스닥100 미니 ETF=나스닥 큰 회사 100개|GLD 스파이더 금 ETF|SLV 은 ETF|VUG 미국 성장주 ETF=미국 큰 성장 회사 모음|VTV 미국 가치주 ETF=값이 덜 비싼 미국 회사 모음#V|SCHG 슈왑 성장주 ETF=미국 큰 성장 회사 모음|VXUS 미국 밖 전세계 ETF=미국을 뺀 전 세계 주식|EEM 신흥국 ETF|VWO 뱅가드 신흥국 ETF=중국·인도 등 신흥국 주식|FXI 중국 대형주 ETF|KWEB 중국 인터넷 ETF=중국 인터넷 회사 모음|EWJ 일본 ETF|EWT 대만 ETF=대만 대표 회사 모음|EWZ 브라질 ETF=브라질 대표 회사 모음|VYM 고배당 ETF#D|DGRO 배당성장 ETF#D|VIG 배당성장 귀족 ETF#D|HDV 핵심 고배당 ETF#D|SPYD S&P 고배당 ETF#D|NOBL 배당귀족 ETF#D|QYLD 나스닥 커버드콜 ETF#DM|JEPI JP모건 월배당 ETF#DM|DIVO 배당 프리미엄 ETF#DM|SPYI S&P 월배당 ETF#DM|QQQI 네오스 나스닥 월배당 ETF#DM|USMV 저변동 ETF=덜 흔들리는 미국 회사 모음|SHY 단기국채 ETF|BIL 초단기국채 3개월 ETF=만기 3개월 안쪽 미국 국채|BND 종합채권 ETF|AGG 미국 종합채권 ETF=미국 국채와 회사채 모음|LQD 회사채 ETF|HYG 하이일드 ETF|TIP 물가연동 ETF|EDV 초장기국채 ETF|UNG 천연가스 ETF|CPER 구리 ETF|PPLT 백금 ETF|WEAT 밀 ETF|CORN 옥수수 ETF|UUP 달러 ETF=달러 가치를 따라가는 상품|IBIT 비트코인 현물 ETF=비트코인 값을 따라가는 상품|ETHA 이더리움 현물 ETF=이더리움 값을 따라가는 상품
@소프트웨어·AI,US,etf,0
VGT 미국 기술주 ETF|CIBR 사이버보안 ETF=보안 회사 모음
@의료·바이오,US,etf,0
XBI 바이오 소형 ETF=미국 바이오 회사 고르게 모음
@금융,US,etf,0
KRE 지역은행 ETF=미국 지역 은행 모음
@배터리·에너지,US,etf,0
URA 우라늄 ETF|NLR 원자력 ETF=원전과 우라늄 회사 모음|TAN 태양광 ETF=태양광 회사 모음
@산업·로봇·방산,US,etf,0
ITA 항공·방산 ETF|XLI 산업재 ETF=미국 산업 회사 모음
@우주·통신,US,etf,0
ARKX 우주 탐험 ETF=우주·드론 회사 모음|XLC 통신·미디어 ETF=미국 통신·인터넷 회사 모음
@건설·소재,US,etf,0
GDX 금광기업 ETF|XLB 소재 ETF=미국 소재 회사 모음|ITB 주택건설 ETF=미국 집 짓는 회사 모음
@소비·유통,US,etf,0
XLY 임의소비 ETF=미국 쇼핑·자동차 회사 모음
@여행·운송,US,etf,0
JETS 항공사 ETF=항공사 모음
@부동산·리츠,US,etf,0
XLRE 부동산 ETF=미국 리츠 모음#R
@지수·채권·금·코인,US,lev,0
UPRO S&P500 3배#3|SPXU S&P500 인버스 3배#3I|SQQQ 나스닥100 인버스 3배#3I|SH S&P500 인버스=S&P500 거꾸로 1배#I|TNA 소형주 3배#3|YINN 중국 3배#3|TMV 장기국채 인버스 3배#3I|UVXY 공포지수 1.5배|BOIL 천연가스 2배#2|KOLD 천연가스 인버스 2배#2I|UCO 원유 2배#2|AGQ 은 2배#2
@반도체,US,lev,0
SOXS 반도체 인버스 3배#3I|NVDX 엔비디아 2배 티렉스#2|MULL 마이크론 2배 그래닛#2
@전자·IT기기,US,lev,0
AAPU 애플 2배#2
@인터넷·미디어,US,lev,0
WEBL 인터넷 3배#3
@자동차·전기차,US,lev,0
TSLQ 테슬라 인버스 2배#2I
@금융,US,lev,0
FAS 금융 3배#3|DPST 지역은행 3배#3|CONL 코인베이스 2배#2
@건설·소재,US,lev,0
NUGT 금광 2배#2
@산업·로봇·방산,US,lev,0
DFEN 방산 3배#3
@반도체,KR,stock,0
402340 SK스퀘어#LK|042700 한미반도체#GK|000990 DB하이텍#K|058470q 리노공업|039030q 이오테크닉스|403870q HPSP|240810q 원익IPS|036930q 주성엔지니어링|357780q 솔브레인|005290q 동진쎄미켐|095340q ISC|089030q 테크윙|222800q 심텍|140860q 파크시스템스|084370q 유진테크=반도체 박막 장비|319660q 피에스케이=반도체 세정 장비|098460q 고영=3차원 검사 장비|067310q 하나마이크론=반도체 포장과 검사|108320 LX세미콘=화면 구동 칩 설계|005935 삼성전자우=삼성전자 우선주#D
@전자·IT기기,KR,stock,0
009150 삼성전기#K|011070 LG이노텍#K|066570 LG전자#K|007660 이수페타시스#K|353200 대덕전자#K|034220 LG디스플레이=TV·휴대폰 화면#K|090460 비에이치=휘어지는 회로 기판|489790 한화비전=보안 카메라와 장비|046890q 서울반도체=LED 조명 칩|012750 에스원=보안 경비 서비스#K
@소프트웨어·AI,KR,stock,0
012510 더존비즈온#K|018260 삼성SDS#K|064400 LG씨엔에스=기업 전산·클라우드 구축#K|022100 포스코DX=공장 자동화와 IT#K|304100q 솔트룩스|402030q 코난테크놀로지|030520q 한글과컴퓨터|042000q 카페24|053800q 안랩=백신 등 보안 프로그램|093320q 케이아이엔엑스|079940q 가비아|307950 현대오토에버#K
@인터넷·미디어,KR,stock,0
035420 네이버#LK|035720 카카오#LK|067160q SOOP|035760q CJ ENM|253450q 스튜디오드래곤|030000 제일기획=광고 회사#DK|034120 SBS=방송사|181710 NHN=게임·결제·클라우드
@게임·엔터,KR,stock,0
352820 하이브#GK|035900q JYP|041510q 에스엠|122870q 와이지엔터|259960 크래프톤#GK|036570 엔씨소프트#K|251270 넷마블#K|263750q 펄어비스|293490q 카카오게임즈|112040q 위메이드|462870 시프트업#K|194480q 데브시스터즈|192080 더블유게임즈=온라인 카지노 게임|095660q 네오위즈=PC·콘솔 게임|078340q 컴투스=모바일 야구·전략 게임|079160 CJ CGV=영화관
@자동차·전기차,KR,stock,0
005380 현대차#LVDK|005385 현대차우=현대차 우선주#D|000270 기아#LVDK|012330 현대모비스#LVK|204320 HL만도#K|018880 한온시스템#K|011210 현대위아#K|005850 에스엘#K|161390 한국타이어#K|073240 금호타이어=자동차 타이어#K|003620 KG모빌리티=SUV를 만드는 회사|007340 DN오토모티브=차 진동 부품과 배터리#K
@배터리·에너지,KR,stock,0
373220 LG에너지솔루션#LK|006400 삼성SDI#K|096770 SK이노베이션#K|086520q 에코프로#G|247540q 에코프로비엠#G|450080 에코프로머티=배터리 양극재 재료#K|003670 포스코퓨처엠#K|066970 엘앤에프#K|051910 LG화학#LK|020150 롯데에너지머티리얼즈#K|278280q 천보|348370q 엔켐|393890q 더블유씨피|361610 SK아이이테크놀로지=배터리 분리막#K|011790 SKC=배터리용 얇은 구리판#K|005070 코스모신소재=배터리 양극재#K|137400q 피엔티=배터리 전극 장비|010950 S-Oil#DK|078930 GS#VDK|036460 한국가스공사#K|018670 SK가스|017940 E1|034020 두산에너빌리티#LK|015760 한국전력#VK|298040 효성중공업#GK|010120 LS일렉트릭#K|267260 HD현대일렉트릭#GK|052690 한전기술#K|051600 한전KPS#K|083650q 비에이치아이|001440 대한전선#K|006260 LS#K|103590 일진전기#K|112610 씨에스윈드#K|062040 산일전기=변압기를 만드는 회사#K|033100q 제룡전기=변압기를 만드는 회사|336260 두산퓨얼셀=수소 연료전지|229640 LS에코에너지=해저·전력 케이블|082920q 비츠로셀=특수용 1차 전지
@의료·바이오,KR,stock,0
207940 삼성바이오로직스#LK|068270 셀트리온#LK|196170q 알테오젠#G|000100 유한양행#K|128940 한미약품#K|326030 SK바이오팜#K|302440 SK바이오사이언스#K|028300q HLB|141080q 리가켐바이오#G|087010q 펩트론#G|298380q 에이비엘바이오#G|000250q 삼천당제약|185750 종근당#K|069620 대웅제약#K|006280 녹십자#K|145020q 휴젤|214450q 파마리서치#G|310210q 보로노이|086900q 메디톡스|214150q 클래시스|145720 덴티움|096530q 씨젠|041830q 인바디|336570q 원텍|328130q 루닛#G|338220q 뷰노|068760q 셀트리온제약=셀트리온 약 국내 판매|237690q 에스티팜=신약 원료 생산|195940q HK이노엔=위장약과 숙취 음료|085660q 차바이오텍=줄기세포와 병원|226950q 올릭스=RNA 방식 신약|039200q 오스코텍=폐암·면역 질환 신약|950160q 코오롱티슈진=무릎 관절염 신약|086450q 동국제약=상처 연고와 화장품|215600q 신라젠=항암 신약 개발|008930 한미사이언스=한미약품 지주회사#K|009420 한올바이오파마=면역 질환 신약#K|003850 보령=고혈압·항암제#K|285130 SK케미칼=친환경 플라스틱과 백신#K|137310 에스디바이오센서=감염병 진단 키트#K|009290 광동제약=비타500과 한방약|001060 JW중외제약=수액과 전문 의약품#K
@금융,KR,stock,0
105560 KB금융#LVDK|055550 신한지주#LVDK|086790 하나금융지주#VDK|316140 우리금융지주#VDK|138040 메리츠금융지주#DK|024110 기업은행#VDK|138930 BNK금융지주#VDK|139130 iM금융지주#VDK|175330 JB금융지주#VDK|323410 카카오뱅크#K|377300 카카오페이#K|006800 미래에셋증권#VK|071050 한국금융지주#VDK|039490 키움증권#K|016360 삼성증권#VDK|005940 NH투자증권#VDK|032830 삼성생명#VK|000810 삼성화재#VDK|005830 DB손해보험#VDK|001450 현대해상#VK|088350 한화생명#VK|029780 삼성카드=신용카드#DK|003540 대신증권=증권사|060250q NHN KCP=온라인 결제 대행|052400q 코나아이=지역화폐 카드
@소비·유통,KR,stock,0
004170 신세계#K|139480 이마트#VEK|023530 롯데쇼핑#VK|069960 현대백화점#K|282330 BGF리테일#EK|007070 GS리테일#EK|021240 코웨이#DK|051900 LG생활건강#EK|278470 에이피알#GK|090430 아모레퍼시픽#K|002790 아모레퍼시픽홀딩스=화장품 지주회사#K|161890 한국콜마#K|192820 코스맥스#K|257720q 실리콘투#G|483650 달바글로벌|383220 F&F#K|081660 휠라홀딩스#K|111770 영원무역#K|237880q 클리오|018290q 브이티=리들샷 화장품|241710q 코스메카코리아=화장품 대신 만들기|020000 한섬=국내 고급 의류|009240 한샘=부엌 가구와 인테리어#K|284740 쿠쿠홈시스=정수기·가전 대여|192400 쿠쿠홀딩스=전기밥솥
@음식·음료,KR,stock,0
003230 삼양식품#GK|004370 농심#EK|007310 오뚜기#EK|271560 오리온#EK|097950 CJ제일제당#EK|005180 빙그레#K|000080 하이트진로#K|005300 롯데칠성#K|280360 롯데웰푸드#K|006040 동원산업#K|017810 풀무원|339770 교촌에프앤비|033780 KT&G#VDEK|001680 대상=청정원·종가 김치#K|136480q 하림=닭고기|026960 동서=커피믹스 회사 지주|475560 더본코리아=빽다방 등 외식|145990 삼양사=설탕과 밀가루|264900 크라운제과=과자
@여행·운송,KR,stock,0
003490 대한항공#K|089590 제주항공|272450 진에어=저가 항공사|091810 티웨이항공|020560 아시아나항공=항공사|180640 한진칼=대한항공 지주회사#K|008770 호텔신라#K|039130 하나투어|080160q 모두투어|035250 강원랜드#K|034230 파라다이스#K|032350 롯데관광개발#K|114090 GKL=외국인 전용 카지노|086280 현대글로비스#K|000120 CJ대한통운#K|011200 HMM#K|028670 팬오션#K|005880 대한해운|002320 한진=택배와 항만 물류
@산업·로봇·방산,KR,stock,0
012450 한화에어로스페이스#LGK|064350 현대로템#GK|079550 LIG넥스원#K|047810 한국항공우주#K|272210 한화시스템#K|103140 풍산#K|329180 HD현대중공업#LK|042660 한화오션#LK|010140 삼성중공업#K|009540 HD한국조선해양#K|443060 HD현대마린솔루션#K|082740 한화엔진#K|071970 HD현대마린엔진=배 엔진 부품#K|075580 세진중공업|439260 대한조선=중형 배를 만드는 회사|267250 HD현대=조선·정유 지주회사#K|000150 두산#K|241560 두산밥캣#K|267270 HD건설기계=굴착기 등 건설기계#K|017800 현대엘리베이터#K|000880 한화#VK|034730 SK#VK|003550 LG#VK|028260 삼성물산#LVK|001040 CJ=식품·물류·영화 지주회사#K|004990 롯데지주=롯데그룹 지주회사#K|004800 효성=효성그룹 지주회사#K|047050 포스코인터내셔널=무역과 가스전#K|001120 LX인터내셔널=석탄·팜유 등 무역#K|454910 두산로보틱스#GK|277810q 레인보우로보틱스#G|108490q 로보티즈|058610q 에스피지|056080q 유진로봇|348340q 뉴로메카|056190q 에스에프에이=공장 물류 자동화 장비|003570 SNT다이내믹스=전차 변속기#K|215000q 골프존=스크린 골프|000490 대동=트랙터 등 농기계
@우주·통신,KR,stock,0
017670 SK텔레콤#DK|030200 KT#VDK|032640 LG유플러스#DK|050890q 쏠리드|032500q 케이엠더블유|099320q 쎄트렉아이|189300q 인텔리안테크|274090q 켄코아에어로스페이스|218410q RFHIC=통신·레이더용 부품|462350q 이노스페이스=소형 우주 로켓
@건설·소재,KR,stock,0
005490 POSCO홀딩스#LVK|004020 현대제철#VK|010130 고려아연#K|011170 롯데케미칼#K|011780 금호석유#K|009830 한화솔루션#K|298020 효성티앤씨#K|010060 OCI홀딩스#K|001430 세아베스틸지주#K|460860 동국제강|002380 KCC#K|000720 현대건설#K|028050 삼성E&A#K|047040 대우건설#K|006360 GS건설#K|375500 DL이앤씨#K|294870 HDC현대산업개발=아이파크 아파트 건설#K|300720 한일시멘트=시멘트#K|120110 코오롱인더=타이어 섬유와 필름#K|014680 한솔케미칼=반도체·화장지용 화학 소재#K|298050 HS효성첨단소재=타이어 보강 섬유#K|004000 롯데정밀화학=의약·건축용 화학 소재#K|006650 대한유화=플라스틱 원료#K|000670 영풍=아연 제련#K|003030 세아제강지주=강관 지주회사#K|069260 TKG휴켐스=산업용 화학 원료#K|003240 태광산업=섬유와 화학#K|108670 LX하우시스=창호와 바닥재|344820 KCC글라스=유리와 인테리어|017960 한국카본=LNG선 단열재
@부동산·리츠,KR,stock,0
088980 맥쿼리인프라#DR|395400 SK리츠#DR|330590 롯데리츠#DR|365550 ESR켄달스퀘어리츠#DR
@지수·채권·금·코인,KR,etf,0
069500 KODEX 200=한국 대표 기업 200개|102110 TIGER 200=한국 대표 기업 200개|360750 TIGER 미국S&P500=미국 대표 기업 500개|379800 KODEX 미국S&P500=미국 대표 기업 500개|133690 TIGER 미국나스닥100=나스닥 큰 회사 100개|379810 KODEX 미국나스닥100=나스닥 큰 회사 100개|458730 TIGER 미국배당다우존스=배당을 주는 미국 회사 100개#DM|446720 SOL 미국배당다우존스=배당을 주는 미국 회사 100개#DM|161510 PLUS 고배당주=배당을 많이 주는 한국 회사#D|279530 KODEX 고배당=배당을 많이 주는 한국 회사#D|132030 KODEX 골드선물(H)=금 선물 값을 따라가는 상품|411060 ACE KRX금현물=국내 금값을 따라가는 상품|153130 KODEX 단기채권=만기가 짧은 한국 채권|305080 TIGER 미국채10년선물=미국 10년 국채 선물|261240 KODEX 미국달러선물=달러 값을 따라가는 상품|241180 TIGER 일본니케이225=일본 대표 기업 225개
@반도체,KR,etf,0
091160 KODEX 반도체=한국 반도체 회사 모음|396500 TIGER 반도체TOP10=한국 반도체 큰 회사 10개|381180 TIGER 미국필라델피아반도체나스닥=미국 반도체 회사 30개
@산업·로봇·방산,KR,etf,0
449450 PLUS K방산=한국 방산 회사 모음
@금융,KR,etf,0
091170 KODEX 은행=한국 은행 모음|102970 KODEX 증권=한국 증권사 모음
@자동차·전기차,KR,etf,0
091180 KODEX 자동차=한국 자동차 회사 모음
@의료·바이오,KR,etf,0
244580 KODEX 바이오=한국 바이오 회사 모음
@부동산·리츠,KR,etf,0
329200 TIGER 리츠부동산인프라=한국 리츠와 인프라 모음#R
@지수·채권·금·코인,KR,lev,0
122630 KODEX 레버리지=코스피200 하루 2배#2|252670 KODEX 200선물인버스2X=코스피200 거꾸로 2배#2I|114800 KODEX 인버스=코스피200 거꾸로 1배#I|251340 KODEX 코스닥150선물인버스=코스닥150 거꾸로 1배#I|418660 TIGER 미국나스닥100레버리지=나스닥100 하루 2배#2
`;
export const UNI = [];
{
  let h = null;
  for (const l of D.trim().split('\n')) {
    if (l[0] === '@') { h = l.slice(1).split(','); continue; }
    for (const e of l.split('|')) {
      const j = e.lastIndexOf('#'), body = j < 0 ? e : e.slice(0, j), i = body.indexOf(' '), eq = body.indexOf('='), raw = body.slice(0, i), n = body.slice(i + 1, eq < 0 ? undefined : eq);
      const s = h[1] === 'KR' ? (raw.endsWith('q') ? raw.slice(0, -1) + '.KQ' : raw + '.KS') : raw;
      UNI.push({ s, n, m: h[1], k: h[2], sec: h[0], tags: j < 0 ? [] : [...e.slice(j + 1)].map(c => TAGS[c]), biz: eq < 0 ? brief(s, n) || brief(n, n) : body.slice(eq + 1), priced: h[3] === '1' });
    }
  }
}
export const UNI_BY = new Map(UNI.map(u => [u.s, u]));
export const SECS = [...new Set(UNI.map(u => u.sec))];
