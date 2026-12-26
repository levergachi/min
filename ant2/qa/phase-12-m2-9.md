# phase 12 · m2-9: 시장 탭, 홈 화면 앱, 세이브 지키기

시험판(`merge.html`) 전용. 본편, 루트 사이트 파일, 보안 규칙은 바꾸지 않았다.

| 갈래 | 내용 | 파일 |
|---|---|---|
| 시장 탭 | 시장·모의투자·배우기 세 칸. 지수 8칸, 인기 종목, 지표 요약(누르면 펼침), 히트맵, 뉴스, 커뮤니티, 거래량·인기 순위 | `shared/mkt.js` `src/merge/mktab.js` `css/mktab.css` |
| 모의투자 | 자산 한 줄, 고지 한 번, 60일 차트와 평단선, 관련 뉴스. 종가 있는 종목 1,282/1,290 | `src/merge/stock.js` `market.js` |
| 자료 수집 | GitHub Actions 한 시간에 한 번. 공개 자료만, 실패하면 마지막 자료 유지, 바뀐 것이 없으면 커밋하지 않음 | `.github/workflows/ant2-data.yml` `tools/ant2_fetch.py` `ant2/data/*.json` |
| 앱 | 설치 정보, 아이콘, 서비스워커(범위는 merge.html 하나), 새 버전 알림, 오프라인 열기 | `manifest.webmanifest` `sw.js` `icons/` |
| 안드로이드 | Capacitor 6 설정, 손으로만 도는 빌드, 안내 | `ant2/app/` `ant2/APK_BUILD.md` `.github/workflows/android-apk.yml` |
| 기본기 | 저장 버전과 옮기기, 백업 3벌+하루 한 벌, 내보내기·가져오기, 여는 화면, 오류 복구, 연결 띠, 노치 여백, 버전 표기 | `src/merge/boot.js` `save_io.js` `save_ui.js` `css/shell.css` |
| 체험 의견 | 보던 탭 유지, 골드 안내, 아래쪽 기술 카드, 자동 선택 표기, 짧은 시트, 말머리 여백 | `main.js` `rush.js` `rush_ui.js` |

새 판을 낼 때: `?v=` 와 `sw.js` 의 `CACHE_V`, `save_io.js` 의 `REL` 을 함께 바꾸고 `node tools/ant2_sw_list.mjs` 를 돌린다.

## 알아 둘 것
- 레딧은 자동 수집을 막는다(403). 우회하지 않고 화면에 못 받는다고 적는다. 네이버 카페·종토방은 공개 API가 없어 넣지 않았다.
- 요청에는 화면도 '저장된 것 먼저'였지만 화면 파일만 네트워크 먼저(2.5초)로 했다. 새 판을 올린 뒤 옛 화면이 먼저 뜨는 일을 막으려는 것이다.
- 시세는 야후 파이낸스 공개 자료다. 스토어에 내기 전에 시세 이용 권리를 따로 확인해야 한다.

## 아직 확인하지 못한 것
실제 아이폰·안드로이드 설치, APK 빌드, 진동.
