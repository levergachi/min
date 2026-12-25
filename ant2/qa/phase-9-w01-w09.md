# 시험판 m2-5 · 1차 개선 W01~W09 (2026-12-25)

기준: 개선 실행 보고서 13장. 5~9장의 실험용 밸런스·큐브 부활·광고·결제·커뮤니티 보상·체결식은 켜지 않았다.

## 변경 전 목록
| 일 | 담당 파일 | 비고 |
|---|---|---|
| 시험판 진입 | `ant2/merge.html` → `src/merge/main.js` | 본편은 `ant2/index.html` → `src/main.js`(손대지 않음) |
| 저장 칸 | `ac2:m1:practice`(굴·모의) · `ac2:m1:rush`(러시) | 코드에서는 `ac2:v1:*` 이름, 시험판에서 `ac2:m1:*`로 바뀌어 적힌다 |
| 서버 사본·12자리 이어하기 | `src/merge/net.js` load/saveAccount | 보안 규칙 그대로 |
| 판 번호·정산 | `src/merge/rush.js` startStage / finish | 판 번호 `G.rid`, 지급 완료 `S.paid` |
| 확률표·보장 | `src/merge/rush.js`, `shared/rpg.js` | 값 변경 없음 |
| 주문·시세 | `src/merge/stock.js`, `market.js`, `shared/orders.js` | 계산식 변경 없음 |
| 시험 | `node --test tests/*.test.mjs`, `tests/merge_smoke.py` | 변경 전 137개, 265개 통과 |

## 변경
| 번호 | 경로 |
|---|---|
| W01 | `src/merge/safe.js`(새 파일), `src/merge/main.js`, `shared/merge.js`, `tests/safe.test.mjs` |
| W02 | `merge.html`, `css/merge.css`, `src/merge/main.js`, `src/merge/rush.js`, `src/merge/rush_ui.js` |
| W03 | `src/merge/safe.js`(guide), `src/merge/main.js`, `src/merge/rush.js`, `src/merge/stock.js` |
| W04 | `src/merge/rush_ui.js`, `src/merge/rush.js` |
| W05 | `src/merge/rush.js`, `src/merge/rush_ui.js` |
| W06 | `src/merge/rush.js`, `src/merge/rush_ui.js`, `src/merge/main.js`(commit) |
| W07 | `src/merge/signals.js`, `src/merge/stock.js`, `src/merge/main.js`(오늘의 방문), `src/merge/board.js`, `src/merge/nest.js` |
| W08 | `src/merge/rush.js`, `src/merge/main.js`(방 5회) |
| W09 | `src/merge/safe.js`(logAdd), `tests/w_smoke.py`, `tests/same_seed.py`, 이 문서 |

새 저장 칸: `ac2:v1:guide`(첫 안내) · `ac2:v1:dev`(기기 구분값) · `ac2:v1:log`(시험 기록, 최대 80줄) · `ac2:v1:keep:*`(고르지 않은 기록·읽지 못한 원본 보관).

## 결과
| 시험 | 변경 전(m2-4) | 변경 후(m2-5) |
|---|---|---|
| 단위 `node --test tests/*.test.mjs` | 137/137 | 145/145 |
| 회귀 `tests/merge_smoke.py`(8개 크기) | 265/265 | 266/266 |
| 새 화면 시험 `tests/w_smoke.py`(LONG=1) | 없음 | 176/176 + 뒤에 더한 5/5(정산 직전·직후 강제 종료, 가격 누락) |
| 같은 난수 전투 비교 `tests/same_seed.py` | 기준 | 8개 단계(1·3·6·9·13·16·21·26) 모두 피해·처치·골드·각설탕·체력·레벨·기술 일치 |

- 화면 크기 320×568 · 360×640 · 390×640 · 430×844, 글자 200%: 가로 넘침·48px 미만 단추·14px 미만 글자·잘림 확인.
- 시험 중 찾아 고친 것: 끊긴 직후 서버 저장이 끝없이 기다리던 것(10초 제한), 실패한 서버 저장을 다음 판까지 다시 하지 않던 것(20초마다 재시도), 앞선 저장이 도는 중에 요청한 저장이 버려지던 것(이어서 한 번 더), 글자 200%에서 화면이 14px 밀리던 것, 좁은 화면에서 2배·3배 종목 이름이 똑같이 잘리던 것.

## 되돌리기
본편과 서버 규칙은 바뀌지 않았다. 시험판은 `ant2/merge.html`, `ant2/css/merge.css`, `ant2/shared/merge.js`, `ant2/src/merge/*` 를 m2-4 커밋의 파일로 다시 올리면 된다. 새 저장 칸은 m2-4가 읽지 않으므로 지울 필요가 없다.

## 미실행
- 실제 휴대폰, 화면 읽기 프로그램(VoiceOver·TalkBack)으로 듣는 시험. 이름표·역할·초점 이동만 코드로 확인했다.
- 실제 방장 코드 입력, 실제 미국 장 시간의 체결. 시각을 정한 연습 시세로 확인했다.
- 난이도·직업 균형(2차 M01).
