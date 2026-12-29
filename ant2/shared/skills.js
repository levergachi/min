// 캐릭터 기술: 종족 계열이 기본 기술 넷을, 종목의 업종이 특성을, 등급과 별이 세기를 정한다. 순수 함수만.
// 러시에는 내 팀(대표·동료)의 기술과 내 개미의 기본기만 나온다. 안 뽑은 캐릭터의 기술은 나오지 않는다.
// 기술의 움직임(엔진) 이름은 예전 카드 번호를 그대로 쓴다. 화면에는 나오지 않는다.

/** 계열: n 이름, sp 종족, sk [엔진, 기술 이름] 넷 */
export const CLANS = {
  dragon: { n: '용', c: '#C0392B', sp: 'loong dragon wyvern seaking', sk: [['BTC', '용의 숨결'], ['SOXL', '용의 번개'], ['MSTR', '도는 여의주'], ['TMF', '하늘 불비']] },
  beast: { n: '맹수', c: '#D9822B', sp: 'wolf tiger bear cat fox bull mantis', sk: [['KORU', '맹수 베기'], ['AMD', '쌍발톱'], ['TSLL', '들이받기'], ['NFLX', '우렁찬 포효']] },
  wing: { n: '날개', c: '#4F7FD0', sp: 'phoenix owl eagle bee moth', sk: [['DIA', '깃털 폭풍'], ['IWM', '쫓는 깃털'], ['SQQQ', '꼬리 깃 쏘기'], ['RKLB', '하늘 급강하']] },
  sea: { n: '바다', c: '#2A8FA8', sp: 'whale shark turtle octopus penguin water ship', sk: [['SPY', '밀물 파도'], ['JEPI', '얼음 바다'], ['SCHD', '등껍질 방패'], ['NVDL', '작살 던지기']] },
  magic: { n: '마법', c: '#7C5BB0', sp: 'mage hermit fairy imp ghost alien nimbus volt', sk: [['MSFT', '번개 구름'], ['IONQ', '순간 폭발'], ['PLTR', '추적 주문'], ['ASML', '마력 광선']] },
  knight: { n: '용사', c: '#3C4A78', sp: 'knight king rogue archer', sk: [['NVDL', '돌격창'], ['AAPL', '급소 저격'], ['GOOGL', '일제 사격'], ['SCHD', '방패진']] },
  holy: { n: '천상', c: '#C98A12', sp: 'angel unicorn satellite astro rocket', sk: [['TQQQ', '빛기둥'], ['LLY', '치유의 빛'], ['NVDA', '별의 심판'], ['SPY', '수호 결계']] },
  machine: { n: '기계', c: '#5B6B86', sp: 'mech bot drone racer surgeon tower', sk: [['AMZN', '드론 출동'], ['TSM', '연사 포탑'], ['삼성전자', '로켓 포대'], ['TSLA', '전기 바퀴']] },
  earth: { n: '대지', c: '#8A6334', sp: 'golem treant beetle slime flame', sk: [['COST', '바위 낙하'], ['SK하이닉스', '층층 폭탄'], ['AVGO', '연쇄 폭발'], ['MSTR', '바위 철퇴']] },
  trick: { n: '재주꾼', c: '#28766A', sp: 'ant rabbit coiny bag bowl', sk: [['META', '분신술'], ['COIN', '동전 폭풍'], ['QQQ', '씨앗 탄막'], ['COST', '선물 상자']] }
};
const SPC = {}; for (const k in CLANS) for (const s of CLANS[k].sp.split(' ')) SPC[s] = k;
export const clanOf = sp => SPC[sp] || 'trick';
/** 내 개미의 기본기: 언제나 나온다 */
export const BASIC = ['VOO', 'QLD', 'UPRO', 'GLD', 'TLT', 'JEPQ', 'SGOV'];
/** 전직하면 내 개미의 기술 계열도 바뀐다 */
export const JOB_CLAN = { value: 'knight', chart: 'magic', scalp: 'beast', divi: 'holy', lever: 'dragon' }, heroClan = job => JOB_CLAN[job] || 'trick';

/** 엔진마다: 기본 이름, 그림(손에 든 것), 색, 1~3단계 설명 */
export const SKILL = {
  QQQ: ['씨앗 탄막', 'star', '#F4C553', '발사체 2발 추가, 부채꼴 확산|발사체 4발, 관통 +1|6발 추가, 모두 관통'], SOXL: ['연쇄 번개', 'bolt', '#FFE79B', '적 사이를 튀는 번개 6번|번개 2갈래, 9번|번개 3갈래, 14번'],
  SCHD: ['회전 방패', 'shield', '#28766A', '방패 3개가 돌며 적을 갈아 내요|방패 5개, 더 빨리|이중 방패진 10개'], TQQQ: ['빛기둥', 'rocket', '#E8523F', '화면을 가르는 관통 빛|빛이 넓어지고 더 자주|양쪽으로 초대형 빛'],
  GLD: ['황금 자석', 'slab', '#F4C553', '줍는 범위 2배, 공격속도 +15%|범위 3배, 공격속도 +30%|화면 전체 줍기, 공격속도 +50%'], SPY: ['수호 결계', 'umbrella', '#3C79C4', '일정하게 터지는 방어 결계|결계 확대, 받는 피해 -25%|초대형 결계, 받는 피해 -40%'],
  NVDA: ['별의 심판', 'crystal', '#9CCB4A', '적이 모인 곳에 별빛 3발|5발, 더 자주|9발, 화면을 뒤덮어요'], TSLA: ['전기 바퀴', 'car', '#8FE3FF', '이동 +25%, 지나간 자리에 전기|이동 +45%, 전기 강화|이동 +70%, 번개 길'],
  AMZN: ['드론 출동', 'box', '#F4C553', '드론 2대가 저절로 쏴요|드론 4대|드론 7대 편대'], TLT: ['튼튼한 몸', 'hammer', '#8A6334', '최대 체력 +60, 초당 회복 3|체력 +130, 회복 6|체력 +220, 회복 12'],
  JEPQ: ['빨리 배우기', 'book', '#5FB3A3', '경험치 +25%|경험치 +50%|경험치 2배'], VOO: ['묵직한 한 방', 'sword', '#E8523F', '모든 공격력 +35%, 더 멀리 밀기|공격력 +75%|공격력 +130%'],
  DIA: ['깃털 폭풍', 'fan', '#4F7FD0', '사방으로 12발|20발|30발, 관통'], IWM: ['쫓는 깃털', 'arrow2', '#F28537', '적을 쫓는 5발|9발|16발'], QLD: ['빠른 손', 'drill', '#D9822B', '공격속도 +30%|공격속도 +65%|공격속도 +110%'],
  UPRO: ['급소 보기', 'lantern', '#8A5BC7', '치명타 확률 +15%|치명타 +28%, 피해 3배|치명타 +42%, 피해 4배'], KORU: ['맹수 베기', 'scythe', '#E8963A', '앞쪽을 크게 베어요|더 크게, 더 자주|사방을 도는 베기'],
  TSLL: ['들이받기', 'anchor', '#78869D', '이동 +15%, 부딪힌 적에게 피해|이동 +30%, 박치기 강화|이동 +45%, 박치기 폭발'], NVDL: ['꿰뚫는 창', 'lance', '#8A5BC7', '줄줄이 꿰는 거대한 창|창 2자루|창 3자루, 연속 던지기'],
  SQQQ: ['꼬리 깃 쏘기', 'bow', '#7C5BB0', '등 뒤로 2발 동시에|뒤로 4발|뒤로 6발, 옆구리까지'], JEPI: ['얼음 바다', 'ice', '#BFE9FF', '둘레 적을 느리게 + 지속 피해|범위 확대|초대형, 아주 느리게'],
  SGOV: ['보호막', 'safe', '#C9A15A', '공격 2번 막기, 저절로 충전|4번 막기|7번 막기, 깨질 때 폭발'], TMF: ['하늘 불비', 'barrel', '#E4572E', '하늘에서 불덩이 2발|4발|7발'], TSM: ['연사 포탑', 'cannon', '#5B6B86', '포탑이 가는 탄을 이어 쏴요|더 빨리 쏴요|두 줄로 아주 빨리'],
  삼성전자: ['로켓 포대', 'rocket', '#1E2A4A', '터지는 로켓 1발|로켓 2발|로켓 4발 한꺼번에'], SK하이닉스: ['층층 폭탄', 'slab', '#A4372B', '3층 폭탄이 떨어져요|5층 폭탄|8층 폭탄'], ASML: ['마력 광선', 'staff', '#D3A6FF', '광선이 돌며 적을 잘라요|광선 2개|광선 4개, 더 멀리'],
  AAPL: ['급소 저격', 'trident', '#FFFFFF', '가장 센 적에게 확정 치명타|더 세고 빠르게|3번 연속 저격'], AVGO: ['연쇄 폭발', 'barrel', '#F28537', '처치한 적이 20% 확률로 폭발|확률 35%|확률 50%, 더 넓게'], MSFT: ['번개 구름', 'cloud', '#CFE6FF', '먹구름이 적 무리를 쫓아요|먹구름 2개|먹구름 3개, 더 세게'],
  PLTR: ['추적 주문', 'orb', '#8FE3FF', '센 적 3마리를 쫓는 탄|5마리|8마리, 이어 쏘기'], META: ['분신술', 'phone', '#6F8FE8', '분신 2명이 함께 쏴요|분신 4명|분신 6명, 더 빨리'], GOOGL: ['일제 사격', 'disc', '#E0B45A', '가까운 적 3마리에게 광선|5마리 한꺼번에|9마리 한꺼번에'],
  AMD: ['쌍발톱', 'sword', '#321B15', '앞뒤를 함께 베어요|더 크게, 더 자주|사방 난무'], COIN: ['동전 폭풍', 'coin', '#F4C553', '동전 8발 + 골드|14발|22발, 골드 더 많이'], MSTR: ['도는 철퇴', 'hammer', '#F28537', '큰 철퇴가 둘레를 돌아요|2개|3개, 더 넓게'],
  NFLX: ['우렁찬 포효', 'mic', '#E8523F', '몸에서 퍼지는 충격파|2겹|3겹, 세게 밀기'], IONQ: ['순간 폭발', 'dna', '#D3A6FF', '적 사이에서 갑자기 폭발|4곳|7곳'], RKLB: ['하늘 급강하', 'rocket', '#C9D3E0', '하늘에서 큰 일격 1번|2번|3번, 초대형 폭발'],
  LLY: ['치유의 빛', 'flask', '#F27FA0', '5초마다 회복 + 폭발|회복 증가|크게 회복, 넓은 폭발'], COST: ['낙하', 'box', '#E0B483', '큰 덩어리 3개가 떨어져요|5개|8개'], BTC: ['용의 숨결', 'battery', '#FFB02E', '앞을 태우는 불길|불길 확대|양쪽으로 초대형 불길']
};
export const fxs = id => SKILL[id][3].split('|');

/** 특성: 업종에서 온다. t(v) 설명, v 기본값. 별 다섯이면 절반 더 세다 */
export const TRAITS = {
  chain: { n: '번개 튀기', v: .16, t: v => '맞은 적에서 ' + pc(v) + ' 확률로 번개가 옆으로 튀어요' }, boom: { n: '작은 폭발', v: .13, t: v => '맞힐 때 ' + pc(v) + ' 확률로 작게 터져요' },
  frost: { n: '서늘한 바람', v: .22, t: v => '맞힐 때 ' + pc(v) + ' 확률로 적이 느려져요' }, heal: { n: '기운 회복', v: .004, t: v => '맞힐 때마다 조금씩 회복해요(한 번에 체력의 ' + pc(v) + ')' },
  coin: { n: '동전 줍기', v: .05, t: v => '맞힐 때 ' + pc(v) + ' 확률로 골드가 나와요' }, crit: { n: '급소 보기', v: .12, t: v => '이 기술의 치명타 확률 +' + pc(v) },
  swing: { n: '출렁임', v: .28, t: v => '피해가 크게 오르내려요. 평균 +' + pc(v) }, boss: { n: '대장 사냥', v: .22, t: v => '보스에게 주는 피해 +' + pc(v) }
};
const pc = v => Math.round(v * 1000) / 10 + '%';
const SECT = { chain: '반도체 배터리 전기차 원전전력 신기술', boom: '우주방산 조선해운 산업 에너지 소재', frost: '통신 리츠 채권', heal: '바이오 의료 식음료 소비재', coin: '금융 결제 배당 원자재', crit: '소프트웨어 보안 엔터게임 패션뷰티', swing: '레버리지 코인', boss: '지수ETF 인터넷 여행 신화' };
const TOF = {}; for (const k in SECT) for (const s of SECT[k].split(' ')) TOF[s] = k;
export const traitOf = sec => TOF[sec] || 'boss', traitV = (k, star = 0) => TRAITS[k].v * (star >= 4 ? 1.5 : 1);

export const GMUL = [.9, .96, 1.03, 1.1, 1.2, 1.32, 1.48], power = (g, star) => GMUL[g] * (1 + .05 * star);
const h32 = s => { let k = 2166136261; for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } return (k ^ (k >>> 15)) >>> 0; };
/** 이 캐릭터의 기술 넷을 배우는 순서로. 같은 계열이라도 캐릭터마다 먼저 배우는 기술이 다르다 */
export function skillsOf(q) { const L = CLANS[clanOf(q.sp)].sk, o = h32(q.id) % 4; return [0, 1, 2, 3].map(i => L[(o + i) % 4]); }
/** 별에 따라 쓸 수 있는 기술 수: ★1 둘 · ★2 셋 · ★3 부터 넷 */
export const openN = star => Math.min(4, 2 + star), OPEN_AT = [0, 0, 1, 2];
/** 팀 → 이번 판에 나올 기술. 같은 기술을 둘이 가지면 더 센 쪽이 맡는다. team: [{id, sp, sec, g, star, lead}] */
export function poolOf(team, job) {
  const P = {}; for (const id of BASIC) P[id] = { id, n: SKILL[id][0], who: '', mul: 1, tr: '' };
  for (const [id, n] of CLANS[heroClan(job)].sk) P[id] = { id, n, who: '', mul: 1, tr: '', clan: heroClan(job) };
  for (const q of team) skillsOf(q).slice(0, openN(q.star)).forEach(([id, n]) => { const m = power(q.g, q.star) * (q.lead ? 1.15 : 1), o = P[id]; if (!o || !o.who || m > o.mul) P[id] = { id, n, who: q.id, mul: m, tr: traitOf(q.sec), tv: traitV(traitOf(q.sec), q.star), clan: clanOf(q.sp) }; });
  return P;
}

// ── 팀 세트: 누구를 데려가느냐로 켜진다
const TH = { atk: '공격력', rate: '공격속도', critd: '치명타 피해', arm: '받는 피해 감소', regen: '체력 재생', gold: '골드', pet: '동료·펫 피해' };
const SECE = { chain: ['rate', .06], boom: ['atk', .06], frost: ['arm', .04], heal: ['regen', 2], coin: ['gold', .12], crit: ['critd', .15], swing: ['critd', .18], boss: ['atk', .06] };
export const PAIRS = [['NVDA', 'NVDL', '본주와 2배'], ['TSLA', 'TSLL', '본주와 2배'], ['QQQ', 'TQQQ', '1배와 3배'], ['QQQ', 'QLD', '1배와 2배'], ['SPY', 'UPRO', '1배와 3배'], ['VOO', 'UPRO', '1배와 3배'], ['TLT', 'TMF', '국채 1배와 3배'], ['BTC', 'MSTR', '비트코인 단짝'], ['BTC', 'COIN', '코인과 거래소'], ['BTC', 'ETH', '코인 형제'], ['삼성전자', 'SK하이닉스', '메모리 형제'], ['TSM', 'NVDA', '설계와 생산'], ['SOXL', 'SMH', '반도체 묶음'], ['SCHD', 'JEPI', '배당 남매'], ['AAPL', 'TSM', '폰과 칩'], ['PLTR', 'MSFT', '데이터와 구름'], ['RKLB', 'IONQ', '미래 과학'], ['네이버', '카카오', '국민 앱 짝꿍'], ['GLD', 'SLV', '금과 은'], ['KO', 'MCD', '콜라와 감자튀김'], ['SOXL', 'KORU', '세 배 형제'], ['META', 'GOOGL', '광고 맞수'], ['V', 'JPM', '카드와 은행']];
export const CLAN_MUL = [0, 0, .2, .4, .65, .9, 1.2];
/** → [{id, n, how, t, on, have, need, eff:{…, clan:[계열, 배율], who:[종목들, 배율]}}]. 켜진 것과 하나만 더 있으면 켜지는 것 */
export function teamSets(team, name = x => x) {
  const out = [], cl = {}, se = {}; for (const q of team) { const k = clanOf(q.sp); (cl[k] ||= []).push(q.id); (se[q.sec] ||= []).push(q.id); }
  for (const k in cl) { const n = cl[k].length, m = Math.max(2, n), v = CLAN_MUL[Math.min(6, m)]; out.push({ id: 'c-' + k, n: CLANS[k].n + ' 계열 ' + m, how: CLANS[k].n + ' 계열 ' + m + '명', t: CLANS[k].n + ' 계열 기술 위력 +' + pc(v) + (n > 1 && n < 6 ? ' (' + (n + 1) + '명이면 +' + pc(CLAN_MUL[n + 1]) + ')' : ''), on: n >= 2, have: n, need: m, eff: { clan: [k, 1 + v] } }); }
  for (const k in se) { const n = se[k].length, m = Math.max(2, n), [e, b] = SECE[traitOf(k)], v = b * (m - 1); out.push({ id: 's-' + k, n: k + ' ' + m + '인조', how: '같은 업종 ' + m + '명', t: TH[e] + ' +' + (e === 'regen' ? v : pc(v)), on: n >= 2, have: n, need: m, eff: { [e]: v } }); }
  const has = new Set(team.map(q => q.id)); for (const [a, b, t] of PAIRS) { const n = has.has(a) + has.has(b); if (n) out.push({ id: 'p-' + a + b, n: t, how: name(a) + '와(과) ' + name(b), t: '둘의 기술 위력 +30%, 공격력 +5%', on: n === 2, have: n, need: 2, eff: { atk: .05, who: [[a, b], 1.3] } }); }
  const kinds = Object.keys(cl).length; if (kinds >= 3) out.push({ id: 'mix', n: '무지개 팀', how: '서로 다른 계열 4가지', t: '공격력 +12%, 받는 피해 -6%', on: kinds >= 4, have: Math.min(4, kinds), need: 4, eff: { atk: .12, arm: .06 } });
  return out.sort((a, b) => b.on - a.on || b.have - a.have);
}
export const EFF = ['atk', 'rate', 'critd', 'arm', 'regen', 'gold', 'pet'];
/** 켜진 팀 세트를 모아 → {더하는 능력…, mul:{엔진:배율}} */
export function setSum(sets, pool) { const s = { mul: {} }; for (const k of EFF) s[k] = 0; for (const q of sets) if (q.on) { for (const k of EFF) s[k] += q.eff[k] || 0; for (const id in pool) { const p = pool[id]; if (!p.who) continue; if (q.eff.clan && p.clan === q.eff.clan[0]) s.mul[id] = (s.mul[id] || 1) * q.eff.clan[1]; if (q.eff.who && q.eff.who[0].includes(p.who)) s.mul[id] = (s.mul[id] || 1) * q.eff.who[1]; } } return s; }
/** 가진 캐릭터로 가장 센 팀을 고른다: 센 순서로 뽑되 세트가 켜지는 쪽을 조금 더 좋게 본다. val(id) 힘 */
export function bestTeam(all, n, val, seed = []) {
  const top = all.slice().sort((a, b) => val(b) - val(a)).slice(0, 40), T = seed.slice(0, n); const score = L => { let p = L.reduce((s, q) => s + val(q), 0), m = 1; for (const q of teamSets(L)) if (q.on) m += q.eff.clan ? (q.eff.clan[1] - 1) * .3 : q.eff.who ? .12 : q.id === 'mix' ? .15 : .06; return p * m; };
  while (T.length < n) { let b = null, bs = -1; for (const q of top) if (!T.includes(q)) { const s = score([...T, q]); if (s > bs) { bs = s; b = q; } } if (!b) break; T.push(b); } return T;
}

// ── 합성: 겹친 캐릭터 여러 장 → 한 등급 위 무작위 한 장. 별은 절대 내려가지 않는다
export const FUSE = [3, 3, 3, 3, 4, 5, 0];
/** 쓸 수 있는 여분. ch:{id:장수}, star(n) 별, at 별마다 필요한 장수, keep 아끼는 캐릭터(팀). full 이면 별을 다 채운 것만 */
export function spare(ch, gradeOf, at, keep = [], g = 0, full = false) { const L = []; for (const id in ch) { const n = ch[id] | 0; if (n < 2 || gradeOf(id) !== g || keep.includes(id)) continue; let s = 0; for (let i = 0; i < at.length; i++) if (n >= at[i]) s = i; const max = s === at.length - 1; if (full && !max) continue; const x = n - at[s]; if (x > 0) L.push({ id, x, max }); } return L.sort((a, b) => b.max - a.max || b.x - a.x); }
/** 몇 번 합성할 수 있나, 무엇이 쓰이나 */
export function fusePlan(L, g, times = 99) { const c = FUSE[g], tot = L.reduce((s, q) => s + q.x, 0), n = c ? Math.min(times, Math.floor(tot / c)) : 0; let left = n * c; const use = []; for (const q of L) { if (!left) break; const k = Math.min(left, q.x); use.push([q.id, k]); left -= k; } return { n, c, tot, use }; }
