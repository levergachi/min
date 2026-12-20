// 시세 공급자: LIVE(기존 min 시세 데이터 mkt/q + 정규장 Finnhub 보충) / FIXTURE(예시 시세, 연습 지갑 전용)
import { quoteOf, usSession } from '../shared/market.js?v=p2-3';
import { toP4 } from '../shared/portfolio.js?v=p2-3';
import { WATCH } from '../shared/themes.js?v=p2-3';

export function createQuotes({ net, finnhubKey, onChange }) {
  const live = {};          // sym → quoteOf + {src, p4}
  const fx = {};            // 예시 시세
  let backoff = 0, nextAt = 0, cursor = 0;

  // ── LIVE: mkt/q 구독 결과
  function ingest(sym, row, rt) {
    const q = quoteOf(row, rt); if (!q) return;
    q.p4 = safeP4(q.p); q.src = row.src === 'pusher' ? '송신기' : 'Finnhub';
    live[sym] = q; onChange?.(sym);
  }
  const safeP4 = p => { try { return toP4(Math.round(p * 10000) / 10000); } catch { return null; } };

  // Finnhub 단건 조회 (주문 체결 판정·정규장 보충). 429 → 15·30·60초 물러남
  async function finnhub(sym) {
    if (!finnhubKey || Date.now() < nextAt) return null;
    try {
      const r = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}&token=${encodeURIComponent(finnhubKey)}`, { cache: 'no-store' });
      if (r.status === 429) { backoff = Math.min(60, backoff ? backoff * 2 : 15); nextAt = Date.now() + backoff * 1000 + Math.random() * 3000; return null; }
      if (!r.ok) return null;
      const j = await r.json(); backoff = 0;
      if (!(j && j.c > 0 && j.t > 0)) return null;
      return { p: +j.c, pc: j.pc > 0 ? +j.pc : null, ts: j.t * 1000 };
    } catch { return null; }
  }
  // 정규장에 45~75초 넘게 묵은 관심 종목만 하나씩 보충(접속자 1명당 5초에 1건)
  async function refreshTick(syms) {
    if (net.st.status !== 'online' || !usSession(Date.now()).open || document.hidden) return;
    for (let i = 0; i < syms.length; i++) {
      const s = syms[(cursor + i) % syms.length], q = live[s];
      if (q && Date.now() - q.ts < 45000 + Math.random() * 30000) continue;
      cursor = (cursor + i + 1) % syms.length;
      const f = await finnhub(s); if (!f) return;
      try { await net.writeQuote(s, { p: f.p, pc: f.pc || 0, ts: f.ts }); } catch { ingest(s, f, Date.now()); }
      return;
    }
  }

  // ── FIXTURE: 예시 시세(실제 가격 아님). 3초마다 새 시각
  const BASE = { NVDA: 140, SOXL: 30, TSLA: 250, AAPL: 230, MSFT: 430, AMD: 130, KO: 62, JNJ: 155, SPY: 590, QQQ: 510, TQQQ: 80, KORU: 14 };
  let ft = 0;
  function fixtureTick(now = Date.now()) {
    ft++;
    WATCH.forEach((w, i) => {
      const b = BASE[w.sym] || 50, chg = (w.lev ? 2.4 : .9) * Math.sin(ft * .37 + i * 1.7);
      const p = Math.round(b * (1 + chg / 100) * 100) / 100;
      fx[w.sym] = { p, pc: b, ts: now, rt: now, chg: (p / b - 1) * 100, p4: toP4(p.toFixed(2)), src: '예시' };
    });
    onChange?.('*');
  }
  fixtureTick();

  return { live, fx, ingest, finnhub, refreshTick, fixtureTick };
}
