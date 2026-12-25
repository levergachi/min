import { brief, detailOf } from './facts.js?v=m2-2';
// 합친 판용(src/signals.js 에서 옮김): 종목 한 줄 설명을 붙였다.
// 신호 화면: 신호 웹페이지(levergachi.github.io)가 쓰는 /data.json 을 그대로 읽어 보여 준다. 점수를 다시 계산하지 않는다.
export function createSignals(ctx) {
  const { $, $$, esc, modal, say, ui, saveUi, badge, home, url, watch, invest, chat } = ctx;
  let data = null, err = false, busy = false, all = false, at = 0;
  const nm = s => String(s.n || s.t).replace(/\([^)]*\)\s*$/, '').trim() || s.t;
  const num = v => Number.isFinite(+v) ? +v : null;
  const price = s => { const kr = /\.K[SQ]$|^\d{6}$/.test(s.t), p = num(s.p); return p == null ? '' : kr ? Math.round(p).toLocaleString('ko-KR') + '원' : '$' + p.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  const cls = g => /^S/.test(g) ? 'gs' : /^A/.test(g) ? 'ga' : 'gb';
  const md = d => { const m = /^\d{4}-(\d\d)-(\d\d)/.exec(d || ''); return m ? +m[1] + '월 ' + +m[2] + '일' : ''; };

  async function load() {
    if (busy) return; busy = true;
    try {
      const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw 0; const j = await r.json();
      if (!Array.isArray(j.signals)) throw 0;
      data = j; err = false; at = Date.now();
    } catch { err = !data; } finally { busy = false; }
    if (data && !err) ctx.onData?.(data); badge(); if (ui.tab === 'signal') { render(); seen(); }
  }
  const fresh = () => !!data && data.scan_id !== ui.seenScan && data.signals.some(s => !(ui.seenN || []).includes(s.t));
  function seen() { if (!data) return; ui.seenScan = data.scan_id; ui.seenN = data.signals.map(s => s.t).slice(0, 80); saveUi(); badge(); }

  function render() {
    const el = $('#siglist'); if (!el) return;
    if (!data) { el.innerHTML = '<p class="mid">' + (err ? '신호를 불러오지 못했어요.' : '오늘의 신호를 불러오는 중…') + '</p>' + (err ? '<button class="sub wide" id="sigre">다시 불러오기</button>' : ''); if ($('#sigre')) $('#sigre').onclick = load; return; }
    const m = data.market || {}, L = data.signals, show = all ? L : L.slice(0, 8), old = (ui.seenScan && ui.seenScan !== data.scan_id) ? ui.seenN || [] : null;
    const fg = num(m.fg), lev = watch.reduce((o, w) => (o[w.sym] = 1, o), {});
    el.innerHTML = '<div class="mood">' + (fg == null ? '' : '<div class="gauge"><i style="left:' + Math.max(2, Math.min(98, fg)) + '%"></i></div><p><b>시장 분위기 ' + Math.round(fg) + ' · ' + esc(m.label || '') + '</b><small>0에 가까울수록 공포, 100에 가까울수록 탐욕</small></p>') + '</div>'
      + '<h3 class="sh">저점신호 ' + L.length + '개 <small>' + md(data.market_date) + ' 미국 종가 기준</small></h3>'
      + (L.length ? '' : '<p class="mid">오늘은 조건을 모두 채운 종목이 없어요. 기다리는 것도 방법이에요.</p>')
      + show.map((s, i) => '<button class="sig" data-i="' + i + '"><i class="gr ' + cls(s.g) + '">' + esc(s.g) + '</i><span class="sn"><b>' + esc(nm(s)) + (old && !old.includes(s.t) ? ' <em>새로</em>' : '') + '</b>' + (brief(s.t, s.n) ? '<small class="bf">' + esc(brief(s.t, s.n)) + '</small>' : '') + '<small>' + esc(s.t) + (num(s.dd) != null ? ' · 고점보다 ' + Math.abs(Math.round(s.dd)) + '% 낮음' : ' · ' + esc(s.k || '')) + '</small></span><span class="sp"><b>' + price(s) + '</b><small>' + Math.round(+s.s) + '점</small></span></button>').join('')
      + (L.length > 8 && !all ? '<button class="sub wide" id="more">나머지 ' + (L.length - 8) + '개 보기</button>' : '')
      + '<a class="go wide" href="' + home + '" target="_blank" rel="noopener">신호 페이지에서 전체 보기</a>' + perf()
      + '<p class="tiny">' + esc(data.disclaimer || '참고 정보예요. 매수·매도 권유가 아니에요.') + '</p>';
    $$('.sig').forEach(b => b.onclick = () => detail(L[+b.dataset.i], lev));
    if ($('#more')) $('#more').onclick = () => { all = true; render(); };
  }
  function perf() {
    const p = data.perf || {}; if (!p.n || num(p.avg) == null) return '';
    const f = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1) + '%';
    return '<p class="tiny">지난 신호 ' + p.n + '건의 현재 평균은 ' + f(+p.avg) + (num(p.spy_avg) != null ? '예요. 같은 기간 S&amp;P500 ETF는 ' + f(+p.spy_avg) : '') + '예요.</p>';
  }
  function detail(s, lev, g) {
    const rows = (s.it || []).map(([n, why, v, max, need]) => '<div class="bar"><span><b>' + esc(n) + '</b><small>' + esc(why || '') + '</small></span><i><i style="width:' + Math.max(0, Math.min(100, v / max * 100)) + '%"></i><u style="left:' + Math.max(0, Math.min(100, need / max * 100)) + '%"></u></i><em>' + Math.round(v) + '/' + Math.round(max) + '</em></div>').join('');
    modal(esc(nm(s)) + ' <small>' + esc(s.t) + '</small>', (detailOf(s.t).length || brief(s.t, s.n) ? '<p class="bfd">' + esc(detailOf(s.t)[0] || brief(s.t, s.n)) + '</p>' : '') + (g ? '<p class="gsay">"오늘 저점신호에 뜬 ' + esc(nm(s)) + '예요. 왜 떴는지 들려 드릴게요!"</p>' : '') + '<div class="sigtop"><i class="gr big ' + cls(s.g) + '">' + esc(s.g) + '</i><p><b>' + price(s) + '</b>' + esc(s.x || s.v || '') + '</p></div>' + rows
      + '<p class="tiny">세로 줄을 넘으면 조건을 채운 거예요. 참고 정보이고 매수 권유가 아니에요.</p>' + (g ? '<button class="go wide" id="gok">잘 들었어요 · ' + g.gold + '</button>' : '') + '<div class="row"><button class="sub" id="schat">광장에서 얘기하기</button>' + (lev[s.t] ? '<button class="go" id="sbuy">모의로 사 보기</button>' : '<a class="go" href="' + home + '" target="_blank" rel="noopener">신호 페이지</a>') + '</div>');
    if (g) $('#gok').onclick = () => { ctx.closeSheet(); g.done(); };
    $('#schat').onclick = () => chat(s.t); if ($('#sbuy')) $('#sbuy').onclick = () => { ctx.closeSheet(); invest(s.t); };
  }
  function open() { render(); if (data) seen(); if (!data || Date.now() - at > 600000) load(); }
  const levs = () => watch.reduce((o, w) => (o[w.sym] = 1, o), {});
  return { load, open, fresh, stale: ms => Date.now() - at > ms, list: () => data && data.signals, guest: (s, gold, done) => detail(s, levs(), { gold, done }), state: () => ({ n: data ? data.signals.length : -1, err, scan: data?.scan_id }) };
}
