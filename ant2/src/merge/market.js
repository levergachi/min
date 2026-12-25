// 모의투자 가격표: 실제 종가(charts.json, 매일 갱신)와 실시간 시세를 합친다. 예시 가격은 쓰지 않는다.
import { WATCH } from '../../shared/themes.js?v=p2-9';
import { brief } from './facts.js?v=m2-3';
// 기존 12종 뒤에 덧붙인다. lev: 원래 상품의 하루 배수, base: 무엇을 따라가나
const MORE = 'GOOGL 구글|AMZN 아마존|META 메타|AVGO 브로드컴|TSM TSMC|PLTR 팔란티어|MU 마이크론|NFLX 넷플릭스|COIN 코인베이스|MSTR 스트래티지|IONQ 아이온큐|RKLB 로켓랩|LLY 일라이릴리|COST 코스트코|SCHD 배당 ETF|JEPQ 나스닥 월배당 ETF|SMH 반도체 ETF|TLT 미국 장기국채|QLD 나스닥100 2배 ETF|NVDL 엔비디아 2배 ETF|TSLL 테슬라 2배 ETF|PLTU 팔란티어 2배 ETF|AMDL AMD 2배 ETF|BITX 비트코인 2배 ETF';
const LEV = { SOXL: [3, '반도체지수'], TQQQ: [3, '나스닥100'], KORU: [3, '한국 주식'], QLD: [2, '나스닥100'], NVDL: [2, '엔비디아'], TSLL: [2, '테슬라'], PLTU: [2, '팔란티어'], AMDL: [2, 'AMD'], BITX: [2, '비트코인'] };
export const WATCHM = [...WATCH, ...MORE.split('|').map(s => { const i = s.indexOf(' '), sym = s.slice(0, i); return { sym, name: s.slice(i + 1), theme: brief(sym), lev: !!LEV[sym] }; })];
export const GAME_X = 3;
const ga = s => { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 ? '이' : '가'; };
const pct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
/** 실제 등락 → 게임 등락(한 종목은 −100% 아래로 안 간다) */
export const gameChg = chg => Math.max(-100, chg * GAME_X);
export const pctText = pct;
/** 3배 설명. 2배·3배 상품은 원래 따라가는 것이 1% 움직일 때를 함께 알려 준다 */
export function x3Text(sym, name) { const l = LEV[sym]; return l ? l[1] + '이 1% 오르면 ' + sym + '는 약 ' + l[0] + '%, 게임에서는 약 ' + l[0] * GAME_X + '% 올라요. 내릴 때도 같은 크기로 내려요.' : name + ga(name) + ' 실제로 1% 오르면 게임에서는 3%, 2% 오르면 6% 올라요. 내릴 때도 3배로 내려요.'; }
/** 'YYMMDD' 미국 거래일 마감 시각(뉴욕 16시) */
export function closeTs(day) { const y = 2000 + +day.slice(0, 2), m = +day.slice(2, 4) - 1, d = +day.slice(4, 6), t = Date.UTC(y, m, d, 21), h = +new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: '2-digit', hourCycle: 'h23' }).format(new Date(t)); return t - (h - 16) * 3600000; }
/** 종가 자료 한 종목 → {p, pc, ts, day} */
export function closeOf(it) { if (!it?.d?.length || it.p.length < 2) return null; const n = it.p.length - 1; return it.p[n] > 0 ? { p: it.p[n], pc: it.p[n - 1] > 0 ? it.p[n - 1] : null, ts: closeTs(it.d[n]), day: it.d[n] } : null; }
export const dayText = ts => new Date(ts).toLocaleDateString('ko-KR', { timeZone: 'America/New_York', month: 'long', day: 'numeric' });
