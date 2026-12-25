// 하루 재화 장부(M02): 실제 지급 함수로 계산한다.  node tests/ledger.mjs [단계]
// 러시 한 판의 골드·각설탕은 tests/balance.py 실측 중앙값을 넣는다(RUN).
import * as M from '../shared/merge.js'; import * as X from '../shared/rpg.js';
const RUN = JSON.parse(process.env.RUN || '{"g":0,"sg":25}');
const s = +(process.argv[2] || 16), GB = 1.7 * 1.13 ** (s - 1), rx = { mine: 8, farm: 5, camp: 6 }, den = { up: { atk: 20, wall: 20, earn: 20 }, best: 60, rx, last: 0 }, r = M.perMin(den, s);
const LOG4 = M.LOGIN[3], day = (min, win, lose, mission) => {
  const rest = M.rest({ ...den, last: 1 }, s, 1 + 8 * 36e5), sweep = { mine: X.dunReward('mine', 5, GB), den: X.dunReward('den', 4, GB), ship: X.dunReward('ship', 5, GB) }, trip = { sugar: Math.round(50 * X.tripMul([2, 2, 2], 6)), stone: Math.round(15 * X.tripMul([2, 2, 2], 6)), gold: Math.round(140 * X.tripMul([2, 2, 2], 6) * r), cube: 1 };
  const g = { '굴(접속)': r * min, '쉬는 보상 8시간': rest.gold, '러시 전투': (win + lose * .5) * RUN.g, '러시 클리어': win * Math.round(90 * GB), '출석 4일째': M.attendGold(den, s, 4), '매일 손님 5명': 5 * M.guestGold(den, s), '원정 8시간 1팀': trip.gold, '던전 소탕': 2 * (sweep.mine.gold + sweep.ship.gold) };
  const u = { '출석 4일째': LOG4, '매일 손님 5명': 5 * M.GUEST_SUGAR, '쉬는 보상·광산': rest.sugar + Math.floor(min / 60 * X.sugarPerH(rx.mine)), '러시(다시 깨기)': win * (40 + RUN.sg), '미션': mission, '원정': trip.sugar, '해적선 소탕': 20 };
  const t = { '러시 승리': win * (2 + (s / 4 | 0)), '던전 소탕': 2 * (sweep.mine.stone + sweep.den.stone), '원정': trip.stone }, c = { '소굴 소탕': 2 * sweep.den.cube, '원정': trip.cube }, usd = Math.min(M.USD.cap, M.USD.attend + win * M.USD.clear + Math.floor(min / 5) * M.USD.boss);
  const sum = o => Math.round(Object.values(o).reduce((a, b) => a + b, 0)); return { g, u, t, c, usd, G: sum(g), U: sum(u), T: sum(t), C: sum(c) };
};
export const table = () => [['10분', 10, 3, 1, 140], ['30분', 30, 9, 3, 250], ['2시간', 120, 36, 12, 360]].map(([n, ...a]) => [n, day(...a)]);
if (process.argv[1]?.endsWith('ledger.mjs')) { console.log('단계', s, '굴 분당', Math.round(r), '골드 단위', GB.toFixed(2)); for (const [n, d] of table()) { console.log('\n[' + n + '] 골드', d.G.toLocaleString(), '· 각설탕', d.U, '· 강화석', d.T, '· 큐브', d.C, '· 달러', d.usd); for (const [k, o] of [['골드', d.g], ['각설탕', d.u], ['강화석', d.t], ['큐브', d.c]]) console.log('  ' + k + ': ' + Object.entries(o).map(([a, b]) => a + ' ' + Math.round(b).toLocaleString()).join(', ')); } }
