# 개미시티 2D (ant2) — Phase 1 연습판

하락장에서 올라온 곰 군단을 개미굴 요새에서 막는 방치형 디펜스. 기존 3D(`/min/room3d.html`)와 완전히 분리된 제로베이스 경로.

- 실행: 정적 파일. `/min/ant2/` 로 열린다. 빌드 없음.
- 구조: `shared/` 순수 규칙(전투·슬롯·경제·카메라·계정·투자 훅) · `src/` 화면(field.js 렌더러, app.js UI) · `css/` · `tests/` · `qa/`
- 테스트: `npm test`(단위) · `npm run e2e`(Playwright, 로컬 서버·외부 요청 차단) · `npm run verify:legacy`(기존 파일 해시)
- 저장: 이 기기 localStorage `ac2:v1:*` 연습 원장만. 공개 순위·서버 원장 아님.
- 다음 단계: `PHASE2_INVEST.md`(달러 시드 모의투자·투자 버프·티커 테마), GPT 구현지시서 Phase 2~7.
- 1단계(2026-12-22): 확정 1~4 + 확정 7 TOP3 뼈대 — `shared/settle3x.js`(×3 일별 정산)·`shared/apartment.js`(평단 아파트·본전항)·`shared/absence.js`(결근개미)·`shared/lostfound.js`(분실물센터)·`shared/merge3.js`(용병 200종 뽑기·합성·천장)·`src/city.js`(도시 데이터·시트)·`assets/top3/`(병렬 트랙 WebP 20종). 변경·검증 기록은 `qa/phase-1-level1.md`.
- 1단계 후속(2026-12-22 p2-7): **움직이는 평단 아파트** — `src/apartment_view.js`(밤하늘 네이비 8줄 단면 타워·유리 엘리베이터 직전→현재 종가 층 이동·옥상 본전항·정전/원복 요약·[다시 타기]·[공유 문구 복사]·[출항 인사]), 주식 탭 `[아파트]` 칩 1탭·종목 상세 상단 타워·빠른 전환 필 5종, `assets/top3/apt/` 컷아웃 5종(`tools/cutout_apt.py`). **주문 시트 빠른 수량** — `1주`·`+1주`·`10%`·`20%`·`50%`·`100%`(수수료 0.15%·허용 범위 반영 최대 수량에서 0.01주 단위). 기록은 `qa/phase-1-moving-apartment.md`.
- 테스트 데이터: E2E는 `/charts.json`·`/stocks.json` 요청을 로컬 실데이터 파일로 라우팅(`CHARTS_FIXTURE`/`STOCKS_FIXTURE` 환경변수, 기본 경로 자동 탐색). 브라우저 경로·라이브러리는 `CHROME_BIN`/`CHROME_LIBS`로 덮어쓸 수 있음.
