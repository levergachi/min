// 전직 차수: 5단계 첫 전직에서 500단계까지 열한 번. 넷째 차수부터는 오를 때마다 새 칭호, 기술 한도, 고르는 길 하나가 열린다.
// 고른 길은 rush.jp 의 셋째 칸부터 차례로 적는다(1 또는 2). 안 골라도 잃는 것은 없고 언제든 고를 수 있다.
export const TIER = [
  { s: 5, n: '1차 전직', cap: 10 }, { s: 15, n: '2차 각성', cap: 12 }, { s: 35, n: '3차 통달', cap: 18 }, { s: 60, n: '4차 전직', cap: 26 }, { s: 100, n: '5차 전직', cap: 38 }, { s: 150, n: '6차 전직', cap: 54 },
  { s: 210, n: '7차 전직', cap: 72 }, { s: 280, n: '8차 전직', cap: 92 }, { s: 360, n: '9차 전직', cap: 110 }, { s: 430, n: '10차 전직', cap: 130 }, { s: 500, n: '정점', cap: 150 }
];
/** 지금 차수(0 = 전직 전) */
export const tierOf = stage => TIER.filter(t => stage >= t.s).length, tierNext = stage => TIER.find(t => stage < t.s) || null;
export const skMax = stage => TIER[Math.max(0, tierOf(stage) - 1)].cap;
export const TITLE = {
  value: ['가치 전사', '우상향 검성', '안전마진 기사단장', '황금 해자의 검', '복리의 검제', '저평가 사냥왕', '장기투자 대원수', '세기의 가치왕', '흔들리지 않는 자', '우상향의 전설', '영원한 주주'],
  chart: ['차트 마법사', '캔들 대마도사', '골든크로스 현자', '추세의 예언자', '파동의 지배자', '거래량의 군주', '천 개의 보조지표', '신고가 창조주', '시간봉 초월자', '차트의 전설', '모든 봉의 주인'],
  scalp: ['단타 도적', '초단타 그림자', '호가창 암살자', '틱 사냥꾼', '번개손 대두목', '체결의 유령', '장 시작 3분의 왕', '0.1초의 지배자', '시장의 그림자', '단타의 전설', '시간을 훔친 자'],
  divi: ['배당 성직자', '배당 대주교', '월배당 추기경', '분기배당 성자', '배당 귀족', '현금흐름의 천사', '배당 황제', '은퇴 설계의 신', '경제적 자유의 인도자', '배당의 전설', '영원한 현금나무'],
  lever: ['레버리지 광전사', '세 배 파괴신', '변동성 폭주자', '풀레버리지 마왕', '청산을 이긴 자', '급등의 폭군', '떡상 대군주', '세 배의 화신', '무한 레버리지', '광기의 전설', '시장을 삼킨 자']
};
export const titleOf = (job, stage) => TITLE[job] ? TITLE[job][Math.max(0, tierOf(stage) - 1)] : '';
/* 차수마다 두 갈래의 능력. 직업이 달라도 크기는 같고, 이름과 곁들이는 능력이 다르다 */
const BODY = [
  [{ atk: .16 }, { hp: .24, arm: .02 }], [{ boss: .25, atk: .08 }, { pet: .3, atk: .08 }], [{ critd: .35, atk: .08 }, { rate: .08, hp: .14 }], [{ atk: .2 }, { hp: .3, atk: .06 }],
  [{ cd: .05, atk: .12 }, { gold: .25, atk: .14 }], [{ boss: .4, atk: .1 }, { pet: .45, atk: .1 }], [{ atk: .26 }, { hp: .34, atk: .1 }], [{ atk: .2, critd: .4, hp: .16 }, { hp: .4, boss: .3, atk: .12 }]
], SIDE = { value: { hp: .06 }, chart: { blast: .02 }, scalp: { crit: .015 }, divi: { gold: .06 }, lever: { critd: .08 } };
const NAME = {
  value: ['해자를 파는 검|성벽 같은 신념', '거품을 베는 자|주주 동맹', '정확한 적정가|빠른 결산', '십 년의 무게|마르지 않는 현금', '짧은 숨 긴 안목|배당 재투자', '큰손 사냥|동업자 정신', '저평가의 심판|요새가 된 계좌', '우상향의 증명|절대 안전마진'],
  chart: ['겹치는 이동평균|두꺼운 지지선', '저항선 돌파|캔들의 군대', '완벽한 타점|빠른 시간봉', '거대한 파동|매물대의 벽', '이어지는 주문|거래량 폭발', '천장 깨기|추세 추종자들', '하늘에 그린 선|바닥 다지기', '모든 봉이 양봉|무너지지 않는 추세'],
  scalp: ['칼 같은 익절|재빠른 도망', '큰 물량 노리기|작전 동료', '급소만 찌르기|손이 보이지 않는', '연속 체결|두꺼운 배짱', '쉬지 않는 손|잔돈도 모으기', '고래 사냥꾼|그림자 부대', '한 틱의 전부|맞지 않는 몸', '시간을 멈춘 손|끝까지 살아남기'],
  divi: ['심판의 배당락|넉넉한 곳간', '빛의 응징|함께 걷는 신도', '축복의 일격|가벼운 발걸음', '하늘의 분노|마르지 않는 샘', '이어지는 기도|복리의 기적', '악재 퇴치|천사의 군단', '황금빛 심판|영원한 안식처', '현금의 폭풍|모두를 지키는 날개'],
  lever: ['세 배로 찌르기|버티는 광기', '대장만 노린다|함께 풀매수', '변동성 폭발|가속 페달', '끝없는 증폭|강제청산 거부', '멈추지 않는 매수|떡상의 이자', '큰손을 삼키다|광란의 무리', '다섯 배의 꿈|불타는 심장', '시장을 부수는 손|꺼지지 않는 불꽃']
};
export const KN = { atk: '공격력', hp: '체력', arm: '받는 피해', boss: '보스 피해', pet: '동료·펫 피해', critd: '치명타 피해', crit: '치명타 확률', rate: '공격속도', cd: '기술 대기', gold: '골드', blast: '처치 폭발', regen: '체력 재생' };
export const statText = m => Object.entries(m).map(([k, v]) => KN[k] + ' ' + (k === 'arm' || k === 'cd' ? '-' : '+') + Math.round(v * 1000) / 10 + '%').join(', ');
/** 넷째 차수부터의 길. i = 0 은 60단계. 돌려주는 값: [[이름, 설명, 능력], [이름, 설명, 능력]] */
export function roads(job, i) { const N = NAME[job]?.[i]; if (!N) return null; return N.split('|').map((n, j) => { const m = { ...BODY[i][j] }; for (const k in SIDE[job]) m[k] = (m[k] || 0) + SIDE[job][k]; return [n, statText(m), m]; }); }
export const ROADS = BODY.length, ROAD_AT = TIER.slice(3).map(t => t.s);
/** 지금 고를 수 있는 길(0~). 없으면 -1 */
export const roadOpen = (job, jp, stage) => job ? ROAD_AT.findIndex((s, i) => stage >= s && !(jp?.[i + 2] > 0)) : -1;
export function roadStats(job, jp, stage) { const m = {}; ROAD_AT.forEach((s, i) => { const v = jp?.[i + 2] | 0; if (!v || stage < s) return; const q = roads(job, i); if (q) for (const k in q[v - 1][2]) m[k] = (m[k] || 0) + q[v - 1][2][k]; }); return m; }
/** 기술 점수의 효과: 10점까지 그대로, 그 뒤로는 조금씩 완만해진다. 한도가 있는 능력은 더 완만하다 */
const SOFT = new Set(['arm', 'cd', 'crit', 'dodge', 'rate', 'blast', 'spd', 'regen']);
export const skEff = (k, l) => l <= 10 ? l : 10 * (l / 10) ** (k === 'act' ? .5 : SOFT.has(k) ? .4 : .75);
