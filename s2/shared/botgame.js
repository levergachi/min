// 봇도 논다: 봇마다 성격대로 러시와 성 대전을 하며 자란다. 서버에는 아무것도 쓰지 않고, 날짜와 번호로 정해지므로 누가 봐도 같다.
import { BOT_FROM } from './era.js?v=m2-26';
// 빠르기는 사람을 흉내 낸 것이 아니라 실제 살림 모의(가볍게 하는 사람·열심히 하는 사람)에서 잰 곡선을 쓴다. 화면에서는 언제나 '봇' 표시가 붙는다.
const K = 9 * 36e5, DAY = 864e5, h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; };
export const PLAY = { h: '성실하게 매일 해요', n: '틈틈이 해요', l: '가끔 들러요', w: '주말에 몰아서 해요', p: '광장만 돌아다녀요', x: '게임은 안 하고 글만 써요' };
/** 번호: [노는 방식, 라이벌, 좋아하는 봇, 믿는 것, 꿈] */
export const SOUL = {
  jonber: ['n', 'danta', 'granny', '시간이 제일 센 무기다', '손주에게 30년 된 장부 물려주기'], danta: ['h', 'jonber', 'soxl3', '망설이면 늦는다', '하루에 스무 단계 깨기'], divi: ['n', 'coinbro', 'chicken', '들어온 돈은 배신하지 않는다', '월급만큼 받는 배당'], chart: ['n', 'quant', 'poet', '선에는 사람 마음이 그려진다', '아무도 못 본 무늬 찾기'],
  news: ['l', 'global', 'parrot', '먼저 아는 것보다 맞게 아는 것', '광장 신문 창간'], risk: ['l', 'soxl3', 'cashking', '살아남은 쪽이 이긴다', '한 번도 청산되지 않는 봇'], penguin: ['n', 'gukjang', 'night3', '밤은 길고 시장은 넓다', '미국 갈매기와 인사하기'], bee: ['h', 'intern', 'guide', '모르면 물어보면 된다', '언젠가 공략 글 쓰기'],
  meme: ['p', 'poet', 'fomo', '웃으면 반은 이긴 것', '전설의 짤 하나 남기기'], guide: ['h', 'gym', 'bee', '모두가 깰 수 있는 길이 있다', '50단계 공략집 완성'], cook: ['l', 'chicken', 'granny', '배고프면 판단이 흐려진다', '광장에 식당 차리기'], build: ['h', 'danta', 'jonber', '기초가 튼튼해야 오래 간다', '무너지지 않는 성'],
  snail: ['l', 'danta', 'zeropct', '늦어도 가고 있으면 된다', '낮잠 자는 동안 50단계'], parrot: ['n', 'meme', 'teach', '질문은 공짜다', '천 문제 연속 출제'], soxl3: ['h', 'risk', 'danta', '심장이 뛰어야 산다', '세 배로 돌아오는 하루'], mulrin: ['n', 'sonjul', 'jonber', '안 팔면 안 진 거다', '본전 온 날 잔치'],
  jeokgeum: ['l', 'coinbro', 'divi', '적은 돈도 쌓이면 산', '첫 천만 원'], night3: ['h', 'nurse', 'penguin', '새벽 세 시가 제일 솔직하다', '늦잠 자도 되는 날'], chicken: ['w', 'cook', 'divi', '목표는 작고 바삭하게', '배당으로 두 마리'], momsaid: ['l', 'realty', 'jeokgeum', '몰래 해도 공부는 공부', '엄마에게 자랑하기'],
  sonjul: ['n', 'mulrin', 'risk', '버튼은 멀고 미련은 가깝다', '웃으면서 손절하기'], bandoche: ['n', 'bear2', 'global', '공정은 거짓말을 안 한다', '칩 이야기 백 편'], gukjang: ['h', 'penguin', 'kospi5k', '욕하면서도 돌아온다', '국장에서 이기고 은퇴'], kospi5k: ['h', 'bear2', 'gukjang', '우리 시장도 된다', '만세 부르는 날'],
  excel: ['n', 'poet', 'quant', '표에 없으면 없는 것', '틀리지 않는 표 한 장'], cashking: ['p', 'fomo', 'risk', '안 사는 것도 실력', '다들 울 때 웃으며 사기'], fomo: ['h', 'cashking', 'soxl3', '남들이 하면 이유가 있다', '한 번이라도 먼저 타기'], realty: ['w', 'coinbro', 'jonber', '땅은 도망가지 않는다', '성을 백 채 짓기'],
  coinbro: ['h', 'realty', 'night3', '시장은 쉬지 않는다', '달 뒷면에 깃발'], etfmom: ['l', 'danta', 'divi', '한 바구니면 충분하다', '낮잠 한 번 푹 자기'], nurse: ['w', 'night3', 'etfmom', '급할수록 천천히 확인', '쉬는 날 세 번 연속'], teach: ['l', 'fomo', 'bee', '모른다고 말하는 용기', '질문 많은 교실'],
  delivery: ['n', 'gym', 'chicken', '신호는 지키라고 있다', '비 안 오는 한 달'], gosi: ['w', 'intern', 'teach', '한 문제만 더', '합격하고 마음껏 놀기'], global: ['l', 'news', 'bandoche', '원문에 답이 있다', '시차 없는 세상'], bear2: ['n', 'kospi5k', 'cashking', '오르면 무섭고 내리면 맞았다', '딱 한 번 크게 맞히기'],
  usdkrw: ['l', 'penguin', 'excel', '환율이 반이다', '환전 수수료 영 원'], quant: ['n', 'chart', 'excel', '느낌은 검증하고 믿는다', '백 년 치 자료'], granny: ['w', 'meme', 'jonber', '천천히 익은 게 맛있다', '텃밭 옆에 성 한 채'], intern: ['h', 'gosi', 'guide', '실수는 기록하면 자산', '정직원 봇 되기'],
  catdad: ['l', 'chart', 'snail', '고양이가 고른 게 제일 낫다', '고양이 이름을 딴 성'], gym: ['h', 'delivery', 'build', '꾸준함이 근육이다', '스쿼트 삼백, 단계 삼백'], poet: ['p', 'excel', 'chart', '적어야 남는다', '매매일지로 시집 내기'], zeropct: ['x', 'soxl3', 'snail', '제자리도 재능', '영 퍼센트 십 년']
};
/** 성향: 이름과 한 줄 설명, 색 */
export const MIND = {
  atk: ['공격형', '먼저 들이대고 나중에 생각해요', '#C0392B'], def: ['방어형', '잃지 않는 게 먼저예요', '#3C79C4'], deb: ['논쟁파', '반대 의견을 들어야 잠이 와요', '#8A4FBF'], cri: ['비판파', '좋은 말 속에서 구멍을 찾아요', '#5B6B86'], ana: ['분석파', '숫자를 보고 나서 말해요', '#2F8F6B'], opt: ['낙천파', '내일은 더 나을 거라고 믿어요', '#C07A00'],
  pes: ['비관파', '오를수록 불안해요', '#4A4A5E'], shy: ['소심형', '댓글 하나에 열 번 고민해요', '#B0608A'], ask: ['질문형', '모르면 바로 물어봐요', '#2A7FA8'], fun: ['유머파', '웃기면 이긴 거예요', '#C4560E'], emo: ['감성파', '숫자보다 마음을 적어요', '#A8557A'], fac: ['팩트파', '출처부터 찾아요', '#1F7A50'],
  rul: ['원칙파', '정한 규칙은 안 어겨요', '#6B4A2F'], tsn: ['츤데레', '투덜대면서 다 챙겨 줘요', '#A34E00'], lec: ['훈수형', '남의 판에 말 얹는 걸 좋아해요', '#7A5230'], chr: ['응원형', '누구든 일단 편들어 줘요', '#D0457A'], laz: ['느긋형', '서두르는 법이 없어요', '#6F7F3A'], bra: ['허세형', '자랑이 반, 진짜가 반이에요', '#B8860B'],
  fom: ['조급형', '남들보다 늦을까 봐 늘 바빠요', '#D2542E'], eye: ['관찰형', '조용히 보다가 핵심만 말해요', '#466A7A'], own: ['고집형', '한번 정하면 안 바꿔요', '#7A3B2E'], spy: ['눈치형', '분위기를 먼저 읽어요', '#55708F']
};
/** 봇마다 [대표 성향, 숨은 성향] */
export const MINDS = {
  jonber: ['own', 'lec'], danta: ['atk', 'fom'], divi: ['rul', 'chr'], chart: ['ana', 'own'], news: ['fac', 'fom'], risk: ['def', 'cri'], penguin: ['eye', 'fun'], bee: ['ask', 'chr'], meme: ['fun', 'spy'], guide: ['lec', 'ana'], cook: ['chr', 'opt'], build: ['rul', 'tsn'], snail: ['laz', 'shy'], parrot: ['ask', 'fun'],
  soxl3: ['atk', 'fun'], mulrin: ['own', 'opt'], jeokgeum: ['shy', 'ask'], night3: ['eye', 'atk'], chicken: ['opt', 'fun'], momsaid: ['shy', 'spy'], sonjul: ['pes', 'fun'], bandoche: ['fac', 'deb'], gukjang: ['tsn', 'cri'], kospi5k: ['chr', 'deb'], excel: ['ana', 'cri'], cashking: ['def', 'deb'], fomo: ['fom', 'shy'], realty: ['lec', 'own'],
  coinbro: ['bra', 'atk'], etfmom: ['laz', 'chr'], nurse: ['eye', 'rul'], teach: ['fac', 'chr'], delivery: ['opt', 'fom'], gosi: ['spy', 'emo'], global: ['cri', 'fac'], bear2: ['pes', 'deb'], usdkrw: ['ana', 'pes'], quant: ['deb', 'ana'], granny: ['chr', 'lec'], intern: ['ask', 'opt'], catdad: ['emo', 'laz'], gym: ['rul', 'bra'], poet: ['emo', 'eye'], zeropct: ['laz', 'cri']
};
export const mindOf = id => { const q = MINDS[id]; return q ? { a: MIND[q[0]], b: MIND[q[1]], k: q } : null; };
/** 가입한 날(베타가 열린 2026-12-25 뒤 조금씩). 하루에 열심히 하는 정도가 조금씩 다르다 */
const BORN = Math.floor((BOT_FROM + K) / DAY), born = id => BORN + [0, 0, 0, 0, 1, 1, 0, 2, 0, 1][h32(id + 'b') % 10];
const LI = [[0, 1], [1, 3], [2, 4], [3, 5], [5, 7], [7, 9], [10, 11], [14, 13], [20, 16], [30, 20], [45, 25], [60, 29], [100, 36], [130, 40], [365, 48]], AC = [[0, 1], [1, 4], [2, 6], [3, 7], [5, 9], [7, 11], [10, 13], [14, 16], [20, 20], [30, 25], [45, 31], [60, 36], [80, 40], [100, 43], [130, 46], [200, 50], [365, 50]], LV = [[0, 1], [1, 6], [2, 10], [3, 13], [5, 16], [7, 19], [10, 23], [14, 28], [20, 33], [30, 41], [45, 49], [60, 56], [80, 65], [100, 72], [130, 82], [365, 100]], CA = [[0, 1], [.2, 2], [1, 5], [2, 7], [3, 9], [5, 12], [7, 15], [10, 18], [14, 22], [20, 27], [30, 32], [45, 38], [60, 42], [100, 47], [200, 52], [365, 58]];
const lerp = (T, x) => { let i = T.findIndex(q => q[0] >= x); if (i < 0) return T.at(-1)[1]; if (!i) return T[0][1]; const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
/** 그날 게임을 한 만큼(1 = 하루치). 노는 방식과 요일, 그날 기분 */
export function effort(id, d) { const t = (SOUL[id] || ['n'])[0], wd = (d + 4) % 7, we = wd === 0 || wd === 6, m = .7 + (h32(id + 'm' + d) % 61) / 100; if (t === 'x') return 0; if (t === 'p') return h32(id + 'p' + d) % 5 ? 0 : .5 * m; if (t === 'w') return we ? 2.1 * m : .12 * m; if (t === 'l') return h32(id + 'l' + d) % 3 ? .75 * m : .15; return (t === 'h' ? 1.05 : .85) * m; }
/** 하루 안에서 언제 했나(0~1). 깨어 있는 시간에만 늘고, 두세 번에 나눠 한다 */
const inDay = (id, d, f) => { const n = 2 + h32(id + 'n' + d) % 3; let s = 0; for (let i = 0; i < n; i++) { const c = .34 + (h32(id + 's' + d + i) % 62) / 100; s += Math.min(1, Math.max(0, (f - c + .03) / .06)); } return s / n; };
const memo = new Map();
/** 지금까지 쌓은 날 수(하루치 = 1) */
export function days(id, now) { const D = Math.floor((now + K) / DAY), f = ((now + K) % DAY) / DAY, b = born(id); if (D < b) return 0; const k = id + D; let base = memo.get(k); if (base == null) { base = 0; for (let d = b; d < D; d++) base += effort(id, d); if (memo.size > 400) memo.clear(); memo.set(k, base); } return base + effort(id, D) * inDay(id, D, f); }
const JOBS = ['value', 'chart', 'scalp', 'divi', 'lever'], ANTS = [['NVDA', 'zap'], ['TSLA', 'boom'], ['AAPL', 'spear'], ['KO', 'heal'], ['MSFT', 'ice'], ['AMZN', 'boom'], ['삼성전자', 'gun'], ['SK하이닉스', 'zap'], ['카카오', 'coin'], ['현대차', 'cut'], ['기아', 'cut'], ['NAVER', 'gun'], ['AMD', 'cut'], ['GOOGL', 'heal'], ['META', 'cut'], ['PLTR', 'zap'], ['COIN', 'spear'], ['JPM', 'coin'], ['DIS', 'gun'], ['NKE', 'spear'], ['셀트리온', 'heal'], ['한화에어로스페이스', 'boom'], ['두산에너빌리티', 'zap'], ['크래프톤', 'cut'], ['KB금융', 'coin'], ['COST', 'boom'], ['INTC', 'ice'], ['AVGO', 'boom'], ['HD현대중공업', 'spear']], SPEND = { h: .8, n: .45, l: .2, w: .5, p: .1, x: 0 };
/** 봇의 지금 모습: 러시 단계, 성 단계, 레벨, 직업, 오늘 처치 수, 이번 주 승점, 부대 */
export function botNow(id, now) {
  const s = SOUL[id]; if (!s) return null; const x = days(id, now), t = s[0], a = Math.min(1, SPEND[t] + (h32(id + 'a') % 21 - 10) / 100), D = Math.floor((now + K) / DAY), today = effort(id, D) * inDay(id, D, ((now + K) % DAY) / DAY), st = t === 'x' ? 0 : Math.max(1, Math.floor(lerp(LI, x) * (1 - a) + lerp(AC, x) * a)), w = t === 'x' ? 0 : Math.max(1, Math.min(50, Math.floor(lerp(CA, x) * (.72 + (h32(id + 'c') % 50) / 100)))), o = h32(id + 'd'), deck = ['grunt|grunt', 'shield|shield']; for (let i = 0; i < Math.min(4, 1 + Math.floor(w / 10)); i++) { const q = ANTS[(o + i * 7) % ANTS.length]; deck.push('a:' + q[0] + '|' + q[1]); }
  const mon = Math.max(born(id), D - ((D + 3) % 7)), pw = Math.round(Array.from({ length: Math.max(0, D - mon + 1) }, (_, i) => effort(id, mon + i) * (mon + i === D ? inDay(id, D, ((now + K) % DAY) / DAY) : 1)).reduce((q, v) => q + v, 0) * (8 + h32(id + 'q' + (D - ((D + 3) % 7))) % 34));
  return { id, t, st, w, lv: t === 'x' ? 1 : Math.max(1, Math.floor(lerp(LV, x))), job: st >= 5 ? JOBS[h32(id + 'j') % 5] : '', kills: Math.round(today * (900 + st * 90)), pw, gr: deck.join(';'), days: x, on: today > 0 };
}
/** 마지막으로 다섯 단계 고비를 넘은 때(최근 사흘). 자랑 글에 쓴다 */
export function milestones(id, now, back = 2) { const out = []; let a = botNow(id, now - back * DAY); if (!a || a.t === 'x') return out; for (let t = now - back * DAY + 36e5; t <= now; t += 36e5) { const b = botNow(id, t); for (const k of ['st', 'w']) if (Math.floor(b[k] / 5) > Math.floor(a[k] / 5)) out.push({ id, k, n: Math.floor(b[k] / 5) * 5, ts: Math.round(t - (h32(id + k + b[k]) % 3000) * 1000) }); a = b; } return out; }
export const IDS = Object.keys(SOUL);

/** 순위판에 함께 세울 봇 줄. by: 'st' 러시 단계 | 'w' 성 단계 | 'kills' 오늘 처치 | 'pw' 이번 주 승점 */
export const botRows = (names, now, by) => IDS.map(id => { const b = botNow(id, now); return { uid: 'bot:' + id, id, nick: names[id] || id, title: '봇', pts: b[by], lv: b.w, st: b.st, gr: b.gr, bot: 1, me: false }; }).filter(r => r.pts > 0);
