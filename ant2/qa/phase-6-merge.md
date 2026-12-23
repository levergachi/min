# m1 — 내 굴 + 무쌍 러시 합친 판(시험판 merge.html)
- 주소: `/min/ant2/merge.html`. 본편(`index.html`)이 읽는 파일은 하나도 바꾸지 않았다. 새 파일만 추가.
- 파일: `shared/merge.js`(골드·옮기기·저장 규칙) · `src/merge/{main,net,field,rush,rush_ui}.js` · `css/merge.css`(den.css 위에 얹음) · `tests/merge.test.mjs` · `tests/merge_smoke.py`. 러시는 그림자 돔(shadow DOM)이라 id·class 가 본편과 섞이지 않는다.
- 저장: 코드의 `ac2:v1:*` 를 `ac2:m1:*` 로 바꿔 쓴다. 본편·시범판(`ant2rush:*`) 기록은 처음 한 번 읽기만. 서버 열쇠도 `ac2:m1:`·`ac2:rush:m1:` 로 따로, 순위 방은 `ac2-rush-<주차>`. 채팅 방은 본편과 같은 `ac2-bell-01`. 보안 규칙 변경 0건.
- 골드: 러시 식(스테이지마다 ×1.13) 하나. 굴은 시간으로만 쌓인다(파도 결과와 무관). 예전 굴 골드는 2만까지 그대로, 넘는 몫은 500당 각설탕 1개(최대 3,000). 원래 액수는 `acc.merged` 에 남긴다. 방 단계는 그대로이고 값은 합친 뒤 올린 만큼만 비싸진다.
- 균형(자동 25판, 약 45분): 스테이지 22, 3패. 시험판에서 뺀 것: 개미탑, 인형뽑기, 배당 나무(굴로 합침), 러시 출석(출석 하나로 합침).
- 본편으로 바꿀 때: `main.js` 의 저장 이름 바꾸기(`to`)와 `net.js` 의 KEYS·순위 방 이름을 본편 것으로, `index.html` 을 이 틀로.
