// 궁합(증폭): 기술 카드 + 동료 + 펫 + 장비 + 직업이 서로 어울리면 저절로 켜진다. 순수 함수만.
// ctx = { up:{카드:단계}, duo:[{id, sec, role}], pets:[기술], gear:[능력], job, lead }
export const LEV = ['SOXL', 'TQQQ', 'QLD', 'UPRO', 'KORU', 'TSLL', 'NVDL', 'SQQQ', 'TMF'];
const BOOM = ['TMF', 'RKLB', 'IONQ', '삼성전자', 'SK하이닉스', 'SPY', 'COST'], ZAP = ['SOXL', 'NVDA', 'GOOGL', 'MSFT'], CASH = ['SCHD', 'JEPI', 'JEPQ', 'GLD', 'COIN'], SAFE = ['SCHD', 'JEPI', 'SGOV', 'TLT', 'TMF', 'GLD', 'SPY'];
const n = (c, L) => L.filter(i => c.up[i]).length, muls = (L, v) => Object.fromEntries(L.map(i => [i, v]));
const PAIR = [['NVDA', 'NVDL', '본주와 2배'], ['TSLA', 'TSLL', '본주와 2배'], ['QQQ', 'TQQQ', '1배와 3배'], ['QQQ', 'QLD', '1배와 2배'], ['SPY', 'UPRO', '1배와 3배'], ['VOO', 'UPRO', '1배와 3배'], ['TLT', 'TMF', '국채 1배와 3배'], ['BTC', 'MSTR', '비트코인 단짝'], ['BTC', 'COIN', '코인과 거래소'], ['삼성전자', 'SK하이닉스', '메모리 형제'], ['TSM', 'NVDA', '설계와 생산'], ['SOXL', 'ASML', '장비와 반도체'], ['SCHD', 'JEPI', '배당 남매'], ['AAPL', 'TSM', '폰과 칩'], ['PLTR', 'MSFT', '데이터와 구름'], ['RKLB', 'IONQ', '미래 과학']];
/** need(c) → [지금, 필요]. cards: 이 카드를 고르면 가까워지는 목록 */
export const COMBOS = [
  ...PAIR.map(([a, b, t]) => ({ id: a + '+' + b, n: t, cards: [a, b], t: a + '·' + b + ' 위력 +35%', how: a + '와 ' + b, need: c => [n(c, [a, b]), 2], eff: { mul: { [a]: 1.35, [b]: 1.35 }, atk: .04 } })),
  { id: 'lev', n: '레버리지 폭주', cards: LEV, t: '공격력 +30%, 치명타 피해 +30%. 대신 받는 피해 +8%', how: '레버리지 카드 3장', need: c => [n(c, LEV), 3], eff: { atk: .3, critd: .3, arm: -.08 } },
  { id: 'bal', n: '균형 투자', cards: null, t: '공격력 +15%, 받는 피해 -10%, 체력 재생 +3', how: '서로 다른 테마 5가지, 레버리지는 2장까지', need: (c, themes) => [n(c, LEV) > 2 ? 0 : themes, 5], eff: { atk: .15, arm: .1, regen: 3 } },
  { id: 'safe', n: '철벽 금고', cards: SAFE, t: '받는 피해 -12%, 체력 재생 +5', how: '안전자산 카드 2장 + 수비 장비나 보호막 펫', need: c => [Math.min(2, n(c, SAFE)) + (c.pets.includes('guard') || c.gear.some(e => ['arm', 'hp', 'regen'].includes(e)) ? 1 : 0), 3], eff: { arm: .12, regen: 5 } },
  { id: 'ice', n: '얼렸다 깨기', cards: [...BOOM, 'JEPI'], t: '느려진 적에게 주는 피해 +35%', how: '느리게 하는 카드·동료·펫 + 폭발 카드', need: c => [(c.up.JEPI || c.pets.includes('ice') || c.duo.some(q => q.role === 'ice') ? 1 : 0) + Math.min(1, n(c, BOOM)), 2], eff: { slow: .35 } },
  { id: 'zap', n: '번개 회로', cards: ZAP, t: '번개 카드 위력 +30%, 공격속도 +8%', how: '번개 카드 2장, 또는 1장 + 번개 동료나 번개창', need: c => [Math.min(2, n(c, ZAP)) + (n(c, ZAP) && (c.duo.some(q => q.role === 'zap') || c.gear.includes('spark')) ? 1 : 0), 2], eff: { mul: muls(ZAP, 1.3), rate: .08 } },
  { id: 'boom', n: '연쇄 폭발', cards: [...BOOM, 'AVGO'], t: '공격력 +12%, 처치할 때 폭발 확률 +12%', how: '폭발 카드 2장 + 브로드컴 카드나 엔비디아 대포', need: c => [Math.min(2, n(c, BOOM)) + (c.up.AVGO || c.gear.includes('blast') ? 1 : 0), 3], eff: { atk: .12, blast: .12 } },
  { id: 'cash', n: '배당 재투자', cards: CASH, t: '골드 +25%, 체력 재생 +2', how: '배당·금 카드 2장, 또는 1장 + 동전 펫이나 동전 동료', need: c => [Math.min(2, n(c, CASH)) + (n(c, CASH) && (c.pets.includes('coin') || c.duo.some(q => q.role === 'coin')) ? 1 : 0), 2], eff: { gold: .25, regen: 2 } },
  { id: 'crit', n: '급소 사냥', cards: ['UPRO', 'AAPL'], t: '치명타 피해 +40%', how: 'UPRO나 애플 카드 + 치명타 장비나 단타 도적', need: c => [Math.min(1, n(c, ['UPRO', 'AAPL'])) + (c.gear.some(e => ['crit', 'critd'].includes(e)) || c.job === 'scalp' ? 1 : 0), 2], eff: { critd: .4 } },
  { id: 'pack', n: '개미 군단', cards: ['TSM', '삼성전자', 'SK하이닉스', 'META', 'AMZN'], t: '동료·펫·소환수 피해 +30%', how: '동료 + 펫 + 소환 카드가 7마리 이상', need: c => [c.duo.length + c.pets.length + n(c, ['TSM', '삼성전자', 'SK하이닉스', 'META', 'AMZN']), 7], eff: { pet: .3, mul: muls(['TSM', '삼성전자', 'SK하이닉스', 'META', 'AMZN'], 1.3) } },
  { id: 'j-value', n: '검성의 결계', job: 'value', cards: ['SPY', 'KORU', 'AMD'], t: 'SPY·KORU·AMD 위력 +45%', how: '가치 전사 + SPY·KORU·AMD 가운데 하나', need: c => [c.job === 'value' ? 1 + Math.min(1, n(c, ['SPY', 'KORU', 'AMD'])) : 0, 2], eff: { mul: muls(['SPY', 'KORU', 'AMD'], 1.45) } },
  { id: 'j-chart', n: '하늘의 차트', job: 'chart', cards: ['TMF', 'BTC', 'TQQQ', 'RKLB'], t: 'TMF·BTC·TQQQ·RKLB 위력 +40%', how: '차트 마법사 + TMF·BTC·TQQQ·RKLB 가운데 하나', need: c => [c.job === 'chart' ? 1 + Math.min(1, n(c, ['TMF', 'BTC', 'TQQQ', 'RKLB'])) : 0, 2], eff: { mul: muls(['TMF', 'BTC', 'TQQQ', 'RKLB'], 1.4) } },
  { id: 'j-scalp', n: '초고속 매매', job: 'scalp', cards: ['QLD', 'QQQ', 'DIA'], t: '공격속도 +25%', how: '단타 도적 + QLD·QQQ·DIA 가운데 하나', need: c => [c.job === 'scalp' ? 1 + Math.min(1, n(c, ['QLD', 'QQQ', 'DIA'])) : 0, 2], eff: { rate: .25 } },
  { id: 'j-divi', n: '축복받은 배당', job: 'divi', cards: ['TLT', 'LLY', 'SCHD'], t: '공격력 +15%, 체력 재생 +6', how: '배당 성직자 + TLT·LLY·SCHD 가운데 하나', need: c => [c.job === 'divi' ? 1 + Math.min(1, n(c, ['TLT', 'LLY', 'SCHD'])) : 0, 2], eff: { atk: .15, regen: 6 } },
  { id: 'j-lever', n: '풀레버리지', job: 'lever', cards: LEV, t: '공격력 +25%', how: '레버리지 광전사 + 레버리지 카드 2장', need: c => [c.job === 'lever' ? 1 + Math.min(2, n(c, LEV)) : 0, 3], eff: { atk: .25 } },
  { id: 'lead', n: '본캐 각성', cards: null, t: '대표와 같은 카드 위력 +50%', how: '대표 개미와 같은 종목 카드', need: c => [c.lead && c.up[c.lead] ? 1 : 0, 1], eff: { self: 1.5 } }
];
/** 지금 켜진 궁합 */
export const active = (c, themes) => COMBOS.filter(q => { const [a, b] = q.need(c, themes(c.up)); return a >= b; });
export function sum(list, c) {
  const s = { atk: 0, rate: 0, critd: 0, arm: 0, regen: 0, gold: 0, pet: 0, slow: 0, blast: 0, mul: {} };
  for (const q of list) for (const k in q.eff) { if (k === 'mul') for (const i in q.eff.mul) s.mul[i] = Math.min(2.2, (s.mul[i] || 1) * q.eff.mul[i]); else if (k === 'self') s.mul[c.lead] = Math.min(2.2, (s.mul[c.lead] || 1) * q.eff.self); else s[k] += q.eff[k]; }
  return s;
}
/** 카드를 고르면 궁합이 어떻게 되나 → { on:[새로 켜짐], off:[꺼짐], near:[하나만 더 있으면 켜짐] } */
export function preview(c, id, themes) {
  const c2 = { ...c, up: { ...c.up, [id]: (c.up[id] || 0) + 1 } }, a = new Set(active(c, themes).map(q => q.id)), t1 = themes(c.up), t2 = themes(c2.up), b = active(c2, themes);
  if (c.up[id]) return { on: [], off: [], near: [] };
  return { on: b.filter(q => !a.has(q.id)), off: COMBOS.filter(q => a.has(q.id) && !b.includes(q)), near: COMBOS.filter(q => { const [x, y] = q.need(c, t1), [z, w] = q.need(c2, t2); return z > x && w - z === 1; }) };
}
