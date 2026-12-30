// 성 대전 50단계의 특별 규칙. 4단계부터 단계마다 규칙이 하나(26단계부터 둘) 붙는다. 숫자와 글만 둔다. 실제로 쓰는 곳은 duel.js 의 fight·step.
// rate 자금 빠르기 · m0 시작 자금 · cost 부대 값 · cd 부대 준비 · pw 우리 부대 힘 · my 우리 성 · foe 상대 성 · eu/eh/es 적의 체력/공격/걸음 · ev 적이 나오는 간격 · max 우리 부대 수 · only 나오는 적 · hold 이만큼 버티면 승리 · lim 이 안에 이겨야 함
export const TWIST = {
  sprint: { n: '시간 승부', t: '75초 안에 무너뜨려야 해요', h: '싼 부대로 처음부터 밀어붙이고, 망치 병정을 섞어요.', lim: 75 },
  hold: { n: '버티기', t: '65초 동안 성을 지키면 이겨요', h: '작전은 지키다 치기. 방패와 탑을 앞세우고 수리를 아껴 둬요.', hold: 65 },
  poor: { n: '빈 지갑', t: '자금이 절반 빠르기로 모여요', h: '비싼 부대 하나보다 싼 부대 여럿. 가운데 깃발을 먼저 잡아요.', rate: .55 },
  rich: { n: '돈벼락', t: '자금이 두 배로 모이고 적도 세요', h: '비싼 부대만 골라 담아요. 자금이 가득 차 있으면 손해예요.', rate: 2, m0: 150, eu: 1.5, eh: 1.25 },
  swarm: { n: '벌레 떼', t: '작은 적이 두 배로 쏟아져요', h: '폭발과 얼음처럼 한꺼번에 때리는 부대가 좋아요.', ev: .5, eu: .52, eh: .6 },
  giant: { n: '거인들', t: '적이 적게 나오지만 아주 커요', h: '한 명을 세게 때리는 부대가 좋아요. 방패로 발을 묶어요.', ev: 2.1, eu: 2.3, eh: 1.7, es: .8 },
  sky: { n: '하늘길', t: '하늘로 오는 적만 나와요', h: '활, 번개, 총처럼 하늘을 맞히는 부대만 넣어요.', only: ['bat'] },
  nohero: { n: '대장 결석', t: '우리 대장이 못 나와요', h: '대장 몫을 방패 병정이 대신해야 해요.', no: ['hero'] },
  nocmd: { n: '맨손 지휘', t: '돌격과 벼락, 수리를 못 써요', h: '명령이 없으니 편성이 전부예요. 치료 부대를 넣어 봐요.', no: ['focus', 'bolt', 'fix'] },
  notow: { n: '탑 고장', t: '성의 탑이 움직이지 않아요', h: '성 앞이 비어요. 방패 병정을 늘 둘은 남겨 둬요.', tow: 0 },
  five: { n: '정예 다섯', t: '우리 부대는 다섯까지. 대신 1.9배 세요', h: '꼬마 병정 자리를 비우고 가장 센 다섯을 골라요.', max: 5, pw: 1.9 },
  slow: { n: '느린 훈련', t: '부대 준비가 두 배로 걸려요', h: '여러 종류를 넣어 번갈아 보내면 쉬는 시간이 줄어요.', cd: 2 },
  glass: { n: '유리 성벽', t: '우리 성이 아주 약해요', h: '성에 닿기 전에 막아요. 얼음과 수리가 살려 줘요.', my: .35 },
  flag: { n: '깃발 전쟁', t: '가운데 깃발을 잡아야 자금이 모여요', h: '초반에 싼 부대 둘을 바로 깃발로 보내요.', rate: .5, flag: 3 },
  tide: { n: '밀물과 썰물', t: '20초마다 적이 한꺼번에 밀려와요', h: '밀물에는 막고 썰물에 쳐요. 벼락은 밀물까지 아껴요.', tide: 1 },
  dear: { n: '비싼 부대', t: '부대 값이 1.7배예요', h: '값에 비해 튼튼한 방패와 종목 개미를 골라요.', cost: 1.7 },
  leak: { n: '새는 성벽', t: '우리 성이 저절로 조금씩 무너져요', h: '오래 끌면 져요. 수리는 절반 아래일 때 써요.', leak: .0095 },
  armor: { n: '강철 부대', t: '모든 적이 갑옷을 입었어요', h: '갑옷을 뚫는 폭발, 창, 망치 부대와 대포를 써요.', armor: .6 },
  mist: { n: '유령 안개', t: '적이 자주 피해요. 얼리면 못 피해요', h: '얼음 개미나 얼음 탑을 꼭 하나 넣어요.', dodge: .55 },
  split: { n: '갈라지는 적', t: '쓰러지면 둘로 나뉘는 적뿐이에요', h: '폭발과 번개로 한꺼번에 정리해요.', only: ['slime'] },
  spies: { n: '몰래 숨어든 자', t: '앞줄을 지나쳐 뒤로 오는 적이 섞여요', h: '뒤의 쏘는 부대 곁에도 방패를 하나 남겨요.', ag: 'spy' },
  bounty: { n: '현상금', t: '자금은 적을 잡아야 모여요', h: '빨리 잡을수록 부자가 돼요. 꼬마 병정으로 시작해요.', rate: .3, kill: 3 },
  king: { n: '대장이 먼저', t: '상대 대장이 처음부터 나와요', h: '모아서 치기로 여섯을 모아 한꺼번에 붙어요.', king: 6 },
  fort: { n: '두꺼운 성문', t: '상대 성이 두 배 튼튼해요', h: '망치 병정이 성을 2.4배로 때려요.', foe: 1.9 },
  fast: { n: '달리는 적', t: '적이 1.7배 빠르게 달려와요', h: '느리게 하는 얼음과 앞을 막는 방패가 좋아요.', es: 1.7, eh: .9 },
  bombs: { n: '폭탄 배달', t: '폭탄 배달부가 잔뜩 섞여요', h: '멀리서 먼저 잡아요. 부대를 뭉쳐 두지 말아요.', ag: 'bomb' }
};
export const TK = Object.keys(TWIST);
/** 단계마다 붙는 규칙. 1~3은 없음, 26부터 둘, 41부터는 더 까다로운 짝 */
const MAP = ',,,sprint,rich,poor,swarm,hold,armor,fort,sky,nohero,giant,flag,bombs,split,glass,king,slow,tide,mist,five,notow,dear,leak,swarm+poor,giant+sprint,sky+nohero,hold+fast,king+armor,split+dear,flag+spies,rich+fort,mist+slow,five+swarm,bounty,tide+glass,armor+notow,nocmd+hold,king+sprint,bombs+five,bounty+fast,leak+giant,mist+poor,fort+tide,spies+glass,sky+dear,split+nocmd,hold+giant,king+tide+armor'.split(',').map(q => q ? q.split('+') : []);
export const twistOf = w => MAP[Math.min(50, Math.max(1, w)) - 1] || [];
const MUL = ['rate', 'cost', 'cd', 'pw', 'my', 'foe', 'eu', 'eh', 'es', 'ev'];
/** 규칙들을 하나로 합친 값. 배율은 곱하고 나머지는 나중 것이 이긴다 */
export function mods(ks) { const o = { no: [], m0: 0 }; for (const k of MUL) o[k] = 1; for (const k of ks) { const q = TWIST[k]; for (const p in q) if (MUL.includes(p)) o[p] *= q[p]; else if (p === 'no') o.no.push(...q.no); else if (p === 'only') o.only = q.only; else if (!'nth'.includes(p)) o[p] = q[p]; } return o; }
