// 궁합(증폭): 고른 기술 + 동료 + 펫 + 장비 + 직업이 서로 어울리면 판 중간에 켜진다. 순수 함수만. 누구를 데려가느냐로 켜지는 팀 세트는 skills.js
// ctx = { up:{기술:단계}, duo:[{id, sec, role}], pets:[기술], gear:[능력], job, lead, own:[대표가 맡은 기술] }
const BOOM = ['TMF', 'RKLB', 'IONQ', '삼성전자', 'SK하이닉스', 'COST', 'BTC'], ZAP = ['SOXL', 'NVDA', 'GOOGL', 'MSFT', 'TSLA', 'ASML'], CASH = ['COIN', 'GLD', 'JEPQ'], SAFE = ['SCHD', 'JEPI', 'SGOV', 'TLT', 'SPY', 'LLY'], CUT = ['KORU', 'AMD', 'TSLL', 'NFLX'], CALL = ['TSM', '삼성전자', 'SK하이닉스', 'META', 'AMZN'], SHOT = ['QQQ', 'DIA', 'IWM', 'SQQQ', 'NVDL', 'PLTR'];
const n = (c, L) => L.filter(i => c.up[i]).length, muls = (L, v) => Object.fromEntries(L.map(i => [i, v]));
/** need(c) → [지금, 필요]. cards: 이 기술을 고르면 가까워지는 목록 */
export const COMBOS = [
  { id: 'bal', n: '골고루 배우기', cards: null, t: '공격력 +15%, 받는 피해 -10%, 체력 재생 +3', how: '서로 다른 종류의 기술 5가지', need: (c, themes) => [themes, 5], eff: { atk: .15, arm: .1, regen: 3 } },
  { id: 'safe', n: '철벽 금고', cards: SAFE, t: '받는 피해 -12%, 체력 재생 +5', how: '수호 기술 2개 + 수비 장비나 보호막 펫', need: c => [Math.min(2, n(c, SAFE)) + (c.pets.includes('guard') || c.gear.some(e => ['arm', 'hp', 'regen'].includes(e)) ? 1 : 0), 3], eff: { arm: .12, regen: 5 } },
  { id: 'ice', n: '얼렸다 깨기', cards: [...BOOM, 'JEPI'], t: '느려진 적에게 주는 피해 +35%', how: '얼음 기술·동료·펫 + 폭발 기술', need: c => [(c.up.JEPI || c.pets.includes('ice') || c.duo.some(q => q.role === 'ice') ? 1 : 0) + Math.min(1, n(c, BOOM)), 2], eff: { slow: .35 } },
  { id: 'zap', n: '번개 회로', cards: ZAP, t: '번개 기술 위력 +30%, 공격속도 +8%', how: '번개 기술 2개, 또는 1개 + 번개 동료나 번개창', need: c => [Math.min(2, n(c, ZAP)) + (n(c, ZAP) && (c.duo.some(q => q.role === 'zap') || c.gear.includes('spark')) ? 1 : 0), 2], eff: { mul: muls(ZAP, 1.3), rate: .08 } },
  { id: 'boom', n: '와르르 폭발', cards: [...BOOM, 'AVGO'], t: '공격력 +12%, 처치할 때 폭발 확률 +12%', how: '폭발 기술 2개 + 연쇄 폭발 기술이나 폭발 장비', need: c => [Math.min(2, n(c, BOOM)) + (c.up.AVGO || c.gear.includes('blast') ? 1 : 0), 3], eff: { atk: .12, blast: .12 } },
  { id: 'cash', n: '배당 재투자', cards: CASH, t: '골드 +25%, 체력 재생 +2', how: '동전·자석·배우기 기술 2개, 또는 1개 + 동전 펫이나 동전 동료', need: c => [Math.min(2, n(c, CASH)) + (n(c, CASH) && (c.pets.includes('coin') || c.duo.some(q => q.role === 'coin')) ? 1 : 0), 2], eff: { gold: .25, regen: 2 } },
  { id: 'crit', n: '급소 사냥', cards: ['UPRO', 'AAPL'], t: '치명타 피해 +40%', how: '급소 보기나 급소 저격 + 치명타 장비나 단타 도적', need: c => [Math.min(1, n(c, ['UPRO', 'AAPL'])) + (c.gear.some(e => ['crit', 'critd'].includes(e)) || c.job === 'scalp' ? 1 : 0), 2], eff: { critd: .4 } },
  { id: 'pack', n: '개미 군단', cards: CALL, t: '동료·펫·부른 친구 피해 +30%', how: '동료 + 펫 + 부르는 기술이 7 이상', need: c => [c.duo.length + c.pets.length + n(c, CALL), 7], eff: { pet: .3, mul: muls(CALL, 1.3) } },
  { id: 'cut', n: '검무', cards: CUT, t: '베기 기술 위력 +30%, 치명타 피해 +15%', how: '베기 기술 2개', need: c => [n(c, CUT), 2], eff: { mul: muls(CUT, 1.3), critd: .15 } },
  { id: 'shot', n: '총알 비', cards: SHOT, t: '쏘기 기술 위력 +25%, 공격속도 +8%', how: '쏘기 기술 3개', need: c => [n(c, SHOT), 3], eff: { mul: muls(SHOT, 1.25), rate: .08 } },
  { id: 'j-value', n: '검성의 방패', job: 'value', cards: ['SPY', 'SCHD', 'NVDL', 'KORU'], t: '결계·방패·창·베기 위력 +40%', how: '가치 전사 + 결계·방패·창·베기 가운데 하나', need: c => [c.job === 'value' ? 1 + Math.min(1, n(c, ['SPY', 'SCHD', 'NVDL', 'KORU'])) : 0, 2], eff: { mul: muls(['SPY', 'SCHD', 'NVDL', 'KORU'], 1.4) } },
  { id: 'j-chart', n: '하늘의 차트', job: 'chart', cards: ['MSFT', 'IONQ', 'TMF', 'RKLB'], t: '구름·순간 폭발·불비·급강하 위력 +40%', how: '차트 마법사 + 하늘에서 치는 기술 하나', need: c => [c.job === 'chart' ? 1 + Math.min(1, n(c, ['MSFT', 'IONQ', 'TMF', 'RKLB'])) : 0, 2], eff: { mul: muls(['MSFT', 'IONQ', 'TMF', 'RKLB'], 1.4) } },
  { id: 'j-scalp', n: '초고속 매매', job: 'scalp', cards: ['QLD', 'QQQ', 'DIA', 'AMD'], t: '공격속도 +25%', how: '단타 도적 + 빠른 손·탄막·깃털·쌍발톱 가운데 하나', need: c => [c.job === 'scalp' ? 1 + Math.min(1, n(c, ['QLD', 'QQQ', 'DIA', 'AMD'])) : 0, 2], eff: { rate: .25 } },
  { id: 'j-divi', n: '축복받은 배당', job: 'divi', cards: ['TLT', 'LLY', 'SCHD', 'SPY'], t: '공격력 +15%, 체력 재생 +6', how: '배당 성직자 + 튼튼한 몸·치유·방패·결계 가운데 하나', need: c => [c.job === 'divi' ? 1 + Math.min(1, n(c, ['TLT', 'LLY', 'SCHD', 'SPY'])) : 0, 2], eff: { atk: .15, regen: 6 } },
  { id: 'j-lever', n: '풀레버리지', job: 'lever', cards: ['BTC', 'SOXL', 'MSTR', 'TMF', 'VOO'], t: '공격력 +25%', how: '레버리지 광전사 + 용의 기술이나 묵직한 한 방 2개', need: c => [c.job === 'lever' ? 1 + Math.min(2, n(c, ['BTC', 'SOXL', 'MSTR', 'TMF', 'VOO'])) : 0, 3], eff: { atk: .25 } },
  { id: 'lead', n: '대표 각성', cards: null, t: '대표 캐릭터 기술 위력 +35%', how: '대표 캐릭터의 기술 2개', need: c => [Math.min(2, n(c, c.own || [])), 2], eff: { own: 1.35 } }
];
/** 지금 켜진 궁합 */
export const active = (c, themes) => COMBOS.filter(q => { const [a, b] = q.need(c, themes(c.up)); return a >= b; });
export function sum(list, c) {
  const s = { atk: 0, rate: 0, critd: 0, arm: 0, regen: 0, gold: 0, pet: 0, slow: 0, blast: 0, mul: {} };
  for (const q of list) for (const k in q.eff) { if (k === 'mul') for (const i in q.eff.mul) s.mul[i] = Math.min(2.2, (s.mul[i] || 1) * q.eff.mul[i]); else if (k === 'own') for (const i of c.own || []) s.mul[i] = Math.min(2.2, (s.mul[i] || 1) * q.eff.own); else s[k] += q.eff[k]; }
  return s;
}
/** 카드를 고르면 궁합이 어떻게 되나 → { on:[새로 켜짐], off:[꺼짐], near:[하나만 더 있으면 켜짐] } */
export function preview(c, id, themes) {
  const c2 = { ...c, up: { ...c.up, [id]: (c.up[id] || 0) + 1 } }, a = new Set(active(c, themes).map(q => q.id)), t1 = themes(c.up), t2 = themes(c2.up), b = active(c2, themes);
  if (c.up[id]) return { on: [], off: [], near: [] };
  return { on: b.filter(q => !a.has(q.id)), off: COMBOS.filter(q => a.has(q.id) && !b.includes(q)), near: COMBOS.filter(q => { const [x, y] = q.need(c, t1), [z, w] = q.need(c2, t2); return z > x && w - z === 1; }) };
}
