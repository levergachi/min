// 시즌 2(50단계 러시·성)의 시작. 봇의 성장과 이용자 현황은 이때부터 센다. 진짜 초기화는 save_io.js 의 EPOCH 가 한다
export const SEASON_AT = Date.UTC(2026, 11, 30, 15);   // 2026-12-31 00:00 한국 시간
/** 봇이 자라기 시작한 때. 문을 연 날부터 겨룰 상대와 순위가 있게 사흘 먼저 시작한 것으로 친다 */
export const BOT_FROM = SEASON_AT - 3 * 864e5;
/** 원년 멤버 선물. old = { st 러시 단계, w 성 단계 } (예전 500·100단계 자) → 뽑기 번 수 */
export const vetPulls = old => old && (old.st > 1 || old.w > 1) ? 10 + Math.min(50, Math.floor((old.st | 0) / 2) + Math.floor((old.w | 0) / 4)) : 0;
export const VET = '원년 멤버', PULL = 90;
