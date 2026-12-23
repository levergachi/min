# 개미시티 2D (ant2) — Phase 1 연습판

> **지금 첫 화면은 3화면 판(n2, 빠른 전투·소리·손님·새 소식)** — `index.html`·`src/main.js`·`src/signals.js`·`src/sound.js`·`shared/den.js`·`css/den.css`. 기록은 `qa/phase-4-three-screens.md`·`qa/phase-5-fast-battle.md`. 아래 설명은 이전 판(`old.html`·`src/app.js`) 기준.

하락장에서 올라온 곰 군단을 개미굴 요새에서 막는 방치형 디펜스. 기존 3D(`/min/room3d.html`)와 완전히 분리된 제로베이스 경로.

- 실행: 정적 파일. `/min/ant2/` 로 열린다. 빌드 없음.
- 구조: `shared/` 순수 규칙(전투·슬롯·경제·카메라·계정·투자 훅) · `src/` 화면(field.js 렌더러, app.js UI) · `css/` · `tests/` · `qa/`
- 테스트: `npm test`(단위) · `npm run e2e`(Playwright, 로컬 서버·외부 요청 차단) · `npm run verify:legacy`(기존 파일 해시)
- 저장: 이 기기 localStorage `ac2:v1:*` 연습 원장만. 공개 순위·서버 원장 아님.
- 다음 단계: `PHASE2_INVEST.md`(달러 시드 모의투자·투자 버프·티커 테마), GPT 구현지시서 Phase 2~7.
- 1단계(2026-12-22): 확정 1~4 + 확정 7 TOP3 뼈대 — `shared/settle3x.js`(×3 일별 정산)·`shared/apartment.js`(평단 아파트·본전항)·`shared/absence.js`(결근개미)·`shared/lostfound.js`(분실물센터)·`shared/merge3.js`(용병 200종 뽑기·합성·천장)·`src/city.js`(도시 데이터·시트)·`assets/top3/`(병렬 트랙 WebP 20종). 변경·검증 기록은 `qa/phase-1-level1.md`.
- 1단계 후속(2026-12-22 p2-7): **움직이는 평단 아파트** — `src/apartment_view.js`(밤하늘 네이비 8줄 단면 타워·유리 엘리베이터 직전→현재 종가 층 이동·옥상 본전항·정전/원복 요약·[다시 타기]·[공유 문구 복사]·[출항 인사]), 주식 탭 `[아파트]` 칩 1탭·종목 상세 상단 타워·빠른 전환 필 5종, `assets/top3/apt/` 컷아웃 5종(`tools/cutout_apt.py`). **주문 시트 빠른 수량** — `1주`·`+1주`·`10%`·`20%`·`50%`·`100%`(수수료 0.15%·허용 범위 반영 최대 수량에서 0.01주 단위). 기록은 `qa/phase-1-moving-apartment.md`.
- 테스트 데이터: E2E는 `/charts.json`·`/stocks.json` 요청을 로컬 실데이터 파일로 라우팅(`CHARTS_FIXTURE`/`STOCKS_FIXTURE` 환경변수, 기본 경로 자동 탐색). 브라우저 경로·라이브러리는 `CHROME_BIN`/`CHROME_LIBS`로 덮어쓸 수 있음.
- 2단계(2026-12-22 p2-8): 주문 시트 `정산` 라벨 1줄 수리 · **확정 4 배수 레버 ×1~×10**(`shared/lever.js`: 가방 n개 묶음 소비·기대 1.25배·폭탄 60G 환급·파산·칭호) · **일괄 합성**(`merge3.bulkPreview/bulkMerge` 연쇄 승급·확인 1회) · **목표 예약 소환**(`shared/reserve.js`: 최초 10회→30회·골드 모이면 자동·목표/횟수/정지) · **200종 도감**(`data/roster.json` 확장 데이터 연동·등급 필터·보유/미보유·섹터/역할/모티브) · **용병 전투 편성**(`shared/squad.js`: 공격·탱커·골드·지원 4슬롯·원탭 자동 최적 편성·`combat.hitFor`/`squadShieldOf`/`goldGain` 반영·`col.out` 출전 보호). 용병 메뉴는 소환·편성·합성·도감 4탭. 기록은 `qa/phase-2-level2.md`.
- 3단계(2026-12-22 p2-9, 최종 완결): **도감 영구 보유 효과+칭호**(`shared/codex_bonus.js`: 고유 보유 종×+0.05%·200종 +10.0% 상한·`combat.hitFor` `dexBp`·도감 상단 배지·10/30/50/100/150/200 칭호) · **아침 종가 개봉식**(`shared/morning.js`: 보유 종목 밤사이 확정 종가·×3 등가·알/로켓 1탭 즉시 개봉·수익 3종목 15초 개장 피버·하루 1회·시연) · **차트 위 평단선 베기**(`shared/avgline.js`: 종목 상세 금색 점선 평단선·상향 돌파 반짝임 '평단선 돌파!'·'평단선 아래'·연습탄 3발 수량 1주 고정·방패 약점 자동 추천) · **배당락 해적단**(`shared/dividend.js`: 배당주·배당 ETF 20종·배당락 예정일·보스 체력 10%×상자 10개·추격/호위 택1·보스당 1회·이중 차감 방지·해적의 금고·원금 변동 0) · **주간 같은 차트전**(`shared/contest.js`: 같은 과거 5거래일 차트·가상 시드 $10,000·용병/과금 0% 공정 룰·1판 매수/매도/제출·공식 주간 3회 최고·랭킹 보드 vs 기준선 Buy&Hold) · **외형 옷장/도시 수집 패스**(`shared/wardrobe.js`: HUD 1탭 옷장·모자/테두리/칭호/아파트 스킨 무료 시착·패스 8칸 48시간 16일·예정가 3상품·**결제 미연결**) · **손실 직후 상점 금지 가드**(손실 매도·당일 −$50·−100% 청산 → 프로필 추천 숨김·직접 열면 무료 시착 가능). 기록은 `qa/phase-3-level3.md`.
