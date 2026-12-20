# 개미시티 2D (ant2) — Phase 1 연습판

하락장에서 올라온 곰 군단을 개미굴 요새에서 막는 방치형 디펜스. 기존 3D(`/min/room3d.html`)와 완전히 분리된 제로베이스 경로.

- 실행: 정적 파일. `/min/ant2/` 로 열린다. 빌드 없음.
- 구조: `shared/` 순수 규칙(전투·슬롯·경제·카메라·계정·투자 훅) · `src/` 화면(field.js 렌더러, app.js UI) · `css/` · `tests/` · `qa/`
- 테스트: `npm test`(단위) · `npm run e2e`(Playwright, 로컬 서버·외부 요청 차단) · `npm run verify:legacy`(기존 파일 해시)
- 저장: 이 기기 localStorage `ac2:v1:*` 연습 원장만. 공개 순위·서버 원장 아님.
- 다음 단계: `PHASE2_INVEST.md`(달러 시드 모의투자·투자 버프·티커 테마), GPT 구현지시서 Phase 2~7.
