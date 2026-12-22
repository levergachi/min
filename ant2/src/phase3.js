// src/phase3.js — 3단계(p2-9) 최종 완결 UI: 아침 종가 개봉식 · 차트 위 평단선 베기 · 배당락 해적단 · 주간 같은 차트전 · 외형 옷장/패스 · 손실 직후 가드
// 계산은 모두 shared/ 순수 모듈(codex_bonus·morning·avgline·dividend·contest·wardrobe)에 맡기고, 이 파일은 바텀시트·버튼·연출만 담당한다.
// 실제 유료 결제 연결 없음(웹 시범판 · 결제 미연결) · 새 전투력/보상 없음(도감 영구 보너스만 기존 hitFor에 dexBp로 반영).
import * as CH from '../shared/avgline.js?v=p2-9';
import * as MO from '../shared/morning.js?v=p2-9';
import * as DI from '../shared/dividend.js?v=p2-9';
import * as CT from '../shared/contest.js?v=p2-9';
import * as W from '../shared/wardrobe.js?v=p2-9';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const usd2 = n => (n < 0 ? '−' : '') + '$' + Math.abs(Number(n)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct2 = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(Number(n)).toFixed(2) + '%';
const dayKo = k => (k && k.length === 6 ? k.slice(2, 4) + '/' + k.slice(4, 6) : String(k || ''));
const pair = (k, v) => '<div class="pair"><span>' + k + '</span><b>' + v + '</b></div>';

export function createPhase3(ctx) {
  const { $, $$, modal, say, play, getAcc, save, city, dayKey } = ctx;
  const items = () => (city && city.st && city.st.items) || {};
  const names = () => (city && city.st && city.st.names) || {};
  const getStock = () => (ctx.getStock ? ctx.getStock() : null);
  const heldSyms = () => { const s = getStock(); return s && s.heldSyms ? s.heldSyms() : []; };

  // ── 모듈 화면 상태 ──
  let morningView = null;
  let shotSym = null, shotAvg = 0, shotLimit = '';
  let pirateSym = null;
  let ct = null, ctResult = null;
  let wdTab = 'hat';
  let ctTimer = null, moTimer = null;

  // 바인딩된 버튼 이벤트를 매번 새로 걸어 누수 없이 한 번만 실행되게: 시트를 다시 그릴 때마다 modal() 이 #sheet 를 통째로 바꾼다.

  // ════════════ 1) 도감 영구 보유 효과 배지 (도감 탭 상단 · city.js 가 붙임) ════════════

  // ════════════ 2) 아침 종가 개봉식 ════════════
  function updateMorningBtn() {
    const b = $('#morningbtn'); if (!b) return;
    const acc = getAcc(), held = heldSyms(), last = MO.stateOf(acc).last;
    const fresh = MO.isOfferable(items(), held, last);
    b.classList.toggle('mglow', fresh);
    b.innerHTML = fresh ? '<b>🌅 아침 개봉식</b> <em class="bdg">NEW</em>' : '<b>🌅 아침 개봉식</b>';
    b.title = '아침 종가 개봉식 · 보유 ' + held.length + '종목' + (fresh ? ' · 새 종가 도착' : ' · 시연 가능');
    b.dataset.fresh = fresh ? '1' : '0';
  }
  function openMorning(demo = false) {
    const held = heldSyms();
    const isDemo = !!demo || !held.length;
    const syms = isDemo ? MO.DEMO_SYMS.filter(s => items()[s]) : held;
    const rows = MO.overnightRows(items(), syms, names());
    if (!rows.length) { modal('🌅 아침 종가 개봉식', '<p class="small">차트 데이터를 불러오면 아침 종가 개봉식이 열려요.</p>'); return; }
    const day = MO.latestDay(items(), syms);
    morningView = { mode: isDemo ? 'demo' : 'held', rows, day, opened: false, summary: MO.summaryOf(rows, day) };
    renderMorning();
  }
  function renderMorning() {
    const v = morningView; if (!v) return;
    const { rows, summary } = v;
    clearInterval(moTimer);
    let html = '';
    if (!v.opened) {
      html += '<p>밤사이 확정 종가(' + dayKo(v.day) + ')를 <b>알·로켓</b>으로 개봉해요. <b>1탭이면 바로 결과</b> — 알을 누르거나 아래 버튼을 한 번 누르면 끝나요.</p>'
        + '<div class="mo-eggs">' + rows.map(r => '<button type="button" class="mo-egg" data-mo-open aria-label="' + esc(r.sym + ' 종가 개봉') + '"><span class="mo-egg-ico">🥚</span><b>' + esc(r.sym) + '</b><small>' + esc(r.name) + '</small></button>').join('') + '</div>'
        + '<button id="moOpenAll" class="go">1탭 개봉 · 결과 바로 보기 (' + rows.length + '종목)</button>'
        + (v.mode === 'demo' ? '<p class="small">시연 모드 · 보유 종목이 없거나 언제든 다시 확인할 때 대표 4종으로 보여 줘요. (오늘 개봉 기록에 영향 없음)</p>' : '<p class="small">보유 종목 ' + rows.length + '개의 밤사이 종가 · 하루 1회 개봉 · 7일치 연속 개봉은 하지 않아요.</p>')
        + '<p class="small">수익 3종목 이상이면 개장 피버 15초 연출 · 전투력·보상 영향 0</p>';
    } else {
      html += '<div class="box gold" id="moSum"><b>' + dayKo(v.day) + ' 아침 종가 개봉 완료</b> · 수익 ' + summary.winners + '종목 · 하락 ' + summary.losers + '종목'
        + (summary.best ? ' · 최고 ' + esc(summary.best.sym) + ' ' + pct2(summary.best.chg) : '') + '</div>'
        + (summary.fever ? '<div class="mo-fever" id="moFever"><b>🔥 개장 피버!</b> 수익 ' + summary.winners + '종목 이상 → <b>15초</b> 개장 피버 연출 <small id="moFeverLeft">남은 15초</small><br><small>연출 전용 · 전투력·발급량·보상 영향 0</small></div>'
          : '<div class="mo-nofever">수익 3종목 이상이면 개장 피버 15초가 열려요 (오늘 ' + summary.winners + '종목)</div>')
        + '<div class="mo-rows">' + rows.map(r => '<div class="mo-row mo-' + r.kind + '" data-mo-sym="' + esc(r.sym) + '" data-mo-kind="' + r.kind + '"><span class="mo-ico">' + (r.kind === 'rocket' ? '🚀' : r.kind === 'egg' ? '🐣' : '🥚') + '</span><div><b>' + esc(r.name) + '</b> <small>' + esc(r.sym) + '</small><br><small>종가 ' + usd2(r.curP) + ' · 어제 ' + usd2(r.prevP) + '</small></div><div class="mo-num ' + (r.chg >= 0 ? 'up' : 'dn') + '"><b>' + pct2(r.chg) + '</b><small>×3 ' + pct2(r.chg3) + '</small></div></div>').join('') + '</div>'
        + '<p class="small">' + (v.mode === 'demo' ? '시연 결과 · 개봉 기록은 바뀌지 않아요.' : '오늘 개봉 완료 · 결과는 연출이며 잔고·평단·순위를 바꾸지 않아요.') + '</p>'
        + '<div class="row"><button id="moAgain" class="outline">시연으로 한 번 더 보기</button></div>';
    }
    modal('🌅 아침 종가 개봉식', html);
    const reveal = () => {
      if (!morningView || morningView.opened) return;
      morningView.opened = true;
      if (morningView.mode === 'held') { MO.markOpened(getAcc(), morningView.day, Date.now()); save(); }
      play(morningView.summary.fever ? 'jack' : 'ok');
      updateMorningBtn();
      renderMorning();
    };
    $$('#sheet [data-mo-open]').forEach(b => b.onclick = reveal);
    if ($('#moOpenAll')) $('#moOpenAll').onclick = reveal;
    if ($('#moAgain')) $('#moAgain').onclick = () => openMorning(true);
    if ($('#moFeverLeft')) {
      let left = MO.FEVER_SEC; const el = $('#moFeverLeft');
      moTimer = setInterval(() => { left -= 1; if (left <= 0) { clearInterval(moTimer); if (el) el.textContent = '종료'; } else if (el) el.textContent = '남은 ' + left + '초'; }, 1000);
    }
  }

  // ════════════ 3) 차트 위 평단선 베기 (종목 상세 미니 차트 + 연습탄 3발) ════════════
  function avgChartHtml(sym, avgP4, live) {
    const it = items()[sym]; if (!it || !it.p || !it.p.length) return '';
    const avg = live && avgP4 ? Number(avgP4) / 10000 : 0;
    const closes = it.p.filter(v => v > 0);
    if (!closes.length) return '';
    const cur = closes[closes.length - 1], prev = closes[closes.length - 2];
    const st = CH.statusOf(cur, avg, prev);
    const ch = CH.buildChart(closes, avg);
    if (!ch) return '';
    const W = 300, H = 118;
    const pts = ch.points.map(p => p[0] + ',' + p[1]).join(' ');
    const avgLine = ch.avgY != null
      ? '<line class="avgc-avg" x1="10" x2="290" y1="' + ch.avgY + '" y2="' + ch.avgY + '" stroke="#d99a00" stroke-width="2" stroke-dasharray="6 4"/><text class="avgc-avglb" x="12" y="' + Math.max(12, ch.avgY - 4) + '">내 평단 ' + usd2(avg) + '</text>'
      : '';
    const last = ch.lastPt;
    const dot = '<circle class="avgc-dot ' + st.state + '" cx="' + last[0] + '" cy="' + last[1] + '" r="' + (st.state === 'breakout' ? 5 : 4) + '" fill="#e5384b" stroke="#fff" stroke-width="1.5"/>'
      + (st.state === 'breakout' ? '<text class="avgc-spark" x="' + Math.min(W - 34, last[0] + 8) + '" y="' + Math.max(16, last[1] - 8) + '">✨ 돌파</text>' : '');
    const gridLb = '<text class="avgc-hi" x="292" y="14" text-anchor="end">' + usd2(ch.hi) + '</text><text class="avgc-lo" x="292" y="' + (H - 4) + '" text-anchor="end">' + usd2(ch.lo) + '</text>';
    const foot = st.state === 'none'
      ? '아직 보유하지 않았어요 · 모의 매수하면 내 평단선(금색 점선)이 여기에 그어져요'
      : '내 평단 ' + usd2(avg) + ' · 마지막 종가 ' + usd2(ch.last) + ' · 평단 대비 ' + pct2(st.distPct)
        + (st.state === 'breakout' ? ' · 어제 평단 아래 → 오늘 상향 돌파' : st.state === 'above' ? ' · 평단 위 유지' : ' · 평단 아래 (차분히 기다리는 중)');
    return '<div class="avgc" data-avgc="' + esc(sym) + '" data-state="' + st.state + '" data-avg="' + (avg ? avg.toFixed(2) : '') + '" data-cur="' + ch.last.toFixed(2) + '">'
      + '<div class="avgc-head"><b>⚔️ 평단선 베기</b><span class="avgc-badge st-' + st.state + '">' + esc(st.label) + '</span></div>'
      + '<svg class="avgc-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(sym + ' 최근 종가와 내 평단선 차트 · ' + st.label) + '">'
      + '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#fffaf0"/>'
      + '<polyline class="avgc-line" points="' + pts + '" fill="none" stroke="#2b2118" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'
      + avgLine + gridLb + dot + '</svg>'
      + '<div class="avgc-foot">' + esc(foot) + '</div>'
      + '<button type="button" class="outline wide avgc-btn" data-avgshots="' + esc(sym) + '">평단선 베기 · 연습탄 3발 조준 (수량 1주 고정)</button>'
      + '</div>';
  }
  function divBannerHtml(sym) {
    const d = DI.dividendOf(sym); if (!d) return '';
    const ex = DI.nextExDate(Date.now());
    const acc = getAcc(); const raid = DI.raidOf(acc.pirate || {}, sym, ex.key);
    const rs = DI.raidSummary(raid);
    return '<div class="pirate-banner" data-piratebanner="' + esc(sym) + '"><div><b>🏴‍☠️ 배당락 해적단</b> <small>배당락 예정 ' + ex.label + ' (D-' + ex.daysLeft + ') · 배당률 ' + d.yieldPct.toFixed(1) + '% (게임 설정)</small>'
      + '<br><small>보스 체력 10% × 상자 10개 · 해적의 금고' + (rs ? ' · 열린 상자 ' + rs.opened + '/10' + (rs.fled ? ' · 도주!' : '') : '') + '</small></div>'
      + '<button type="button" class="outline" data-pirate="' + esc(sym) + '">' + (rs ? '이어서' : '출동') + '</button></div>';
  }
  function detailHtml(sym, avgP4, live) {
    return avgChartHtml(sym, avgP4, live) + divBannerHtml(sym);
  }
  function bindDetail(root, sym, avgP4) {
    if (!root) return;
    const b = root.querySelector('[data-avgshots]');
    if (b) b.onclick = () => openShots(sym, avgP4);
    root.querySelectorAll('[data-pirate]').forEach(x => x.onclick = () => openPirate(x.dataset.pirate));
  }
  function openShots(sym, avgP4) {
    shotSym = sym; shotAvg = avgP4 ? Number(avgP4) / 10000 : 0;
    const it = items()[sym]; const closes = it && it.p ? it.p.filter(v => v > 0) : [];
    const cur = closes.length ? closes[closes.length - 1] : 0;
    shotLimit = shotAvg > 0 ? CH.presetLimit(shotAvg, -6) : (cur ? CH.presetLimit(cur, -3) : 0);
    renderShots();
  }
  function shotsPlan() { return CH.planShots({ avg: shotAvg, cur: shotCur(), limit: Number(shotLimit) }); }
  function shotCur() { const it = items()[shotSym]; const p = it && it.p ? it.p.filter(v => v > 0) : []; return p.length ? p[p.length - 1] : 0; }
  function renderShots() {
    const sym = shotSym; if (!sym) return;
    const plan = shotsPlan();
    let html = '<p class="small">평단선 베기 연습 — <b>수량 1주 고정</b> · 첫 두 발은 <b>내 평단</b>, 셋째 탄은 <b>지정가 방향</b>으로 평단선을 베어요. 경로가 방패 약점(평단 ±3%·±6%·±9%)을 지나면 자동 추천!</p>';
    html += '<div class="box">' + pair('종목', esc(sym) + ' · ' + esc(names()[sym] || sym)) + pair('마지막 종가', usd2(shotCur())) + pair('내 평단', shotAvg > 0 ? usd2(shotAvg) : '없음') + pair('연습탄', SHOT_INFO) + '</div>';
    if (!(shotAvg > 0)) {
      html += '<p>아직 내 평단이 없어요. 실전 시드로 이 종목을 모의 매수하면 내 평단선이 생기고 연습탄을 조준할 수 있어요.</p><div class="row"><button id="shotBack" class="go">종목으로 돌아가기</button></div>';
      modal('⚔️ 평단선 베기 · 연습탄 3발', html);
      $('#shotBack').onclick = () => openPirate(sym, true);
      return;
    }
    html += '<h3>셋째 탄 지정가 정하기</h3><div class="row"><input id="shotLimit" class="txt" inputmode="decimal" aria-label="연습탄 지정가 달러" value="' + Number(shotLimit).toFixed(2) + '"></div>'
      + '<div class="shot-presets" role="group" aria-label="지정가 프리셋">' + [-9, -6, -3, 3, 6, 9].map(p => '<button type="button" class="outline" data-shotpct="' + p + '">' + (p > 0 ? '+' : '') + p + '%<small>' + usd2(CH.presetLimit(shotAvg, p)) + '</small></button>').join('') + '</div>'
      + '<div class="box shot-out ' + (plan.recommend ? 'rec' : '') + '" id="shotOut" data-rec="' + (plan.recommend ? '1' : '0') + '"><b>' + (plan.recommend ? '🎯 ' : '') + esc(plan.text) + '</b>'
      + '<div class="shot-list">' + plan.shots.map(s => '<div class="shot-row" data-shot="' + s.n + '"><span>' + s.n + '번째 탄</span><b>' + esc(s.kind) + ' ' + usd2(s.target) + '</b><small>수량 ' + s.qty + '주 고정</small></div>').join('') + '</div>'
      + '<small>방패 약점: ' + (plan.weak.length ? plan.weak.map(v => usd2(v)).join(' · ') : '—') + '</small></div>'
      + '<p class="small">연습탄은 실제 모의주문·보유 평단·잔고를 바꾸지 않아요(표시 전용 · 시간제한·시장가 3배 공격 없음).</p>'
      + '<div class="row"><button id="shotBack" class="outline">종목으로 돌아가기</button></div>';
    modal('⚔️ 평단선 베기 · 연습탄 3발', html);
    const upd = lim => {
      const v = Number(lim); if (!(v > 0)) return;
      shotLimit = v; const o = $('#shotOut'); const pl = shotsPlan();
      if (o) { o.dataset.rec = pl.recommend ? '1' : '0'; o.className = 'box shot-out ' + (pl.recommend ? 'rec' : ''); o.querySelector('b').textContent = (pl.recommend ? '🎯 ' : '') + pl.text; o.querySelector('.shot-list').innerHTML = pl.shots.map(s => '<div class="shot-row" data-shot="' + s.n + '"><span>' + s.n + '번째 탄</span><b>' + esc(s.kind) + ' ' + usd2(s.target) + '</b><small>수량 ' + s.qty + '주 고정</small></div>').join(''); o.querySelector('small').textContent = '방패 약점: ' + (pl.weak.length ? pl.weak.map(v => usd2(v)).join(' · ') : '—'); }
    };
    const inp = $('#shotLimit'); if (inp) inp.oninput = () => upd(inp.value);
    $$('#sheet [data-shotpct]').forEach(b => b.onclick = () => { const v = CH.presetLimit(shotAvg, +b.dataset.shotpct); shotLimit = v; if (inp) inp.value = v.toFixed(2); upd(v); play('ok'); });
    $('#shotBack').onclick = () => openShotsBack(sym, avgOfSym(sym));
  }
  const SHOT_INFO = '3발 · 수량 1주 고정 · 첫 두 발 평단 → 셋째 탄 지정가';
  function avgOfSym(sym) { const s = getStock(); return s && s.avgOf ? s.avgOf(sym) : null; }
  function openShotsBack(sym, avgP4) { if (ctx.reopenDetail) ctx.reopenDetail(sym); else openShots(sym, avgP4); }

  // ════════════ 4) 배당락 해적단 ════════════
  function updateDivBtn() {
    const b = $('#divbtn'); if (!b) return;
    const ex = DI.nextExDate(Date.now());
    const d = DI.dividendList(items())[0];
    b.innerHTML = '<b>🏴‍☠️ 해적단</b>';
    b.title = '배당락 해적단 · ' + (d ? d.ticker + ' 배당락 ' + ex.label + ' 예정' : '배당주 상자 10개') + ' · 해적의 금고';
  }
  function openPirate(sym) {
    const acc = getAcc();
    if (!acc.pirate || typeof acc.pirate !== 'object') acc.pirate = {};
    if (!sym) {
      const list = DI.dividendList(items());
      const ex = DI.nextExDate(Date.now());
      modal('🏴‍☠️ 배당락 해적단', '<p>배당주·배당 ETF에만 나타나는 가벼운 이벤트예요. 보스 체력 10%를 <b>배당 상자 10개</b>로 쪼개 두고, <b>추격</b>이나 <b>호위</b>를 골라 상자를 하나씩 열어요. 보스당 1회 · 「해적의 금고」.</p>'
        + '<div class="box"><b>다음 배당락 예정</b> ' + ex.label + ' (D-' + ex.daysLeft + ') · 3·6·9·12월 셋째 금요일</div>'
        + (list.length ? '<div class="pr-list">' + list.map(d => { const r = DI.raidOf(acc.pirate, d.ticker, ex.key); const rs = DI.raidSummary(r); return '<button type="button" class="outline wide pr-item" data-pirate="' + esc(d.ticker) + '"><b>' + esc(d.ticker) + '</b> ' + esc(d.label) + ' · 배당률 ' + d.yieldPct.toFixed(1) + '% <small>' + (rs ? '열린 상자 ' + rs.opened + '/10 · 몸체 ' + rs.bodyHp + '%' : '🏴‍☠️ 출동 전 · 해적의 금고') + '</small></button>'; }).join('') + '</div>' : '<p class="small">차트 데이터를 불러오면 배당주 목록이 보여요.</p>')
        + '<p class="small">' + esc(DI.DIV_DISCLAIMER) + '</p>');
      $$('#sheet [data-pirate]').forEach(b => b.onclick = () => openPirate(b.dataset.pirate));
      return;
    }
    const d = DI.dividendOf(sym);
    if (!d) { modal('🏴‍☠️ 배당락 해적단', '<p class="small">이 종목은 배당주 목록에 없어요.</p>'); return; }
    pirateSym = sym;
    const ex = DI.nextExDate(Date.now());
    const raid = DI.raidOf(acc.pirate, sym, ex.key);
    const rs = DI.raidSummary(raid);
    const hp = raid ? raid.bodyHp : 100;
    let html = '<div class="box"><b>' + esc(sym) + ' · ' + esc(d.label) + '</b> · 배당락 예정 ' + ex.label + ' (D-' + ex.daysLeft + ') · 배당률 ' + d.yieldPct.toFixed(1) + '% <small>(게임 설정)</small></div>'
      + '<div class="pr-boss"><span>🏴‍☠️ 배당락 해적단 보스</span><div class="pr-hp"><i style="width:' + hp + '%"></i></div><b id="prHp">' + hp + '%</b></div>';
    if (!raid) {
      html += '<p>시작 전 <b>추격 / 호위</b> 중 하나를 골라요(보스당 1회). 몸체 체력 10%가 상자 하나씩이에요 — 상자를 열면 몸체가 10%씩 줄고, 10개를 다 열면 해적이 도주해요.</p>'
        + '<div class="row"><button type="button" class="outline" data-rmode="chase">🏃 추격 · 회수 50%</button><button type="button" class="outline" data-rmode="guard">🛡️ 호위 · 회수 80%</button></div>';
    } else {
      html += '<p class="small">진행 중 · <b>' + DI.RAID_MODES[raid.mode] + '</b> · 열린 상자 <b>' + rs.opened + '/10</b> · 회수 ' + rs.saved + ' · 탈취 ' + rs.taken + (rs.fled ? ' · <b>해적 도주!</b>' : '') + '</p>';
    }
    html += '<div class="pr-grid" data-sym="' + esc(sym) + '">' + Array.from({ length: DI.CHESTS }, (_, i) => {
      const st = raid ? raid.chests[i] : null;
      return '<button type="button" class="pr-chest' + (st ? ' opened ' + st : '') + '" data-chest="' + i + '" ' + (raid ? (st || raid.fled ? 'disabled ' : '') : 'disabled ') + ' aria-label="해적의 금고 상자 ' + (i + 1) + '">'
        + '<span>' + (st === 'saved' ? '💰' : st === 'taken' ? '🕳️' : '🎁') + '</span><small>' + (st === 'saved' ? '회수' : st === 'taken' ? '탈취' : raid ? '열기' : '출동 전') + '</small></button>';
    }).join('') + '</div>'
      + '<div class="box"><b>해적의 금고</b> · ' + (rs ? (rs.fled ? '봉인됨 · 해적 도주 완료' : '남은 상자 ' + rs.left + '개 · 몸체 ' + rs.bodyHp + '%') : '상자 10개 잠김 · 추격/호위를 고르면 열려요') + '</div>'
      + (rs && rs.fled ? '<p class="small">해적이 도주했어요! 보상·골드·모의금 변동은 없어요(재미 연출).</p>' : '')
      + '<div class="row"><button type="button" id="prBack" class="outline">배당주 목록</button><button type="button" id="prClose" class="go">닫기</button></div>'
      + '<p class="small">' + esc(DI.DIV_DISCLAIMER) + ' · 상자 하나는 한 번만 — 같은 상자를 다시 눌러도 두 번 차감되지 않아요.</p>';
    modal('🏴‍☠️ 배당락 해적단 · ' + sym, html);
    $$('#sheet [data-rmode]').forEach(b => b.onclick = () => {
      const r = DI.startRaid(acc.pirate, sym, ex.key, b.dataset.rmode, Date.now());
      if (!r.ok) { say(r.reason === 'already' ? '이미 이번 배당락 해적단은 출동했어요 · 보스당 1회' : '출동할 수 없어요'); return; }
      save(); play('ok'); say('해적단 출동 · ' + DI.RAID_MODES[b.dataset.rmode] + ' · 상자 10개 · 해적의 금고');
      openPirate(sym);
    });
    $$('#sheet [data-chest]').forEach(b => b.onclick = () => {
      const cur = DI.raidOf(acc.pirate, sym, ex.key);
      if (!cur) { say('먼저 추격/호위를 골라 주세요'); return; }
      const r = DI.openChest(cur, +b.dataset.chest, Math.random);
      if (!r.ok) { say(r.reason === 'opened' ? '이미 연 상자예요 · 다시 차감되지 않아요' : r.reason === 'fled' ? '해적이 이미 도주했어요' : '열 수 없어요'); return; }
      save(); play(r.outcome === 'saved' ? 'ok' : 'leak');
      say((r.outcome === 'saved' ? '상자 회수!' : '상자 탈취…') + ' · 몸체 ' + r.bodyHp + '%' + (r.fled ? ' · 해적 도주!' : ''), 2400);
      openPirate(sym);
    });
    if ($('#prBack')) $('#prBack').onclick = () => openPirate(null);
    if ($('#prClose')) $('#prClose').onclick = () => ctx.closeSheet();
  }

  // ════════════ 5) 주간 '같은 차트전' ════════════
  function updateContestBtn() {
    const b = $('#contestbtn'); if (!b) return;
    const r = CT.weekRangeKST(Date.now());
    b.innerHTML = '<b>🏁 같은 차트전</b>';
    b.title = '주간 같은 차트전 · ' + r.key + ' · 같은 차트 · 같은 시드 $10,000';
  }
  function openContest() {
    const week = CT.weekKeyKST(Date.now());
    const cfg = CT.pickWeekChart(items(), week, names());
    if (!cfg) { modal('🏁 주간 같은 차트전', '<p class="small">차트 데이터를 불러오면 이번 주 같은 차트전이 열려요.</p>'); return; }
    ct = { cfg, run: CT.newRun(cfg), tactic: 'break' }; ctResult = null;
    renderContest();
  }
  function contestChartSvg(cfg, run) {
    const W = 300, H = 104, pad = 14;
    const vals = cfg.closes; const min = Math.min(...vals), max = Math.max(...vals), span = (max - min) || max * 0.01 || 1;
    const lo = min - span * 0.12, hi = max + span * 0.12;
    const x = i => pad + i * (W - pad * 2) / (vals.length - 1);
    const y = v => pad + (hi - v) * (H - pad * 2) / (hi - lo);
    const pts = vals.map((v, i) => x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
    const marks = vals.map((v, i) => '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="' + (i === 0 ? 4.5 : 3) + '" fill="' + (i === run.day ? '#e5384b' : '#2b2118') + '" stroke="#fff" stroke-width="1.2"/>'
      + '<text x="' + x(i).toFixed(1) + '" y="' + (H - 1) + '" text-anchor="middle" class="ct-day' + (i === run.day ? ' on' : '') + '">' + esc(cfg.dayLabel[i]) + '</text>'
      + '<text x="' + x(i).toFixed(1) + '" y="' + Math.max(10, y(v) - 8).toFixed(1) + '" text-anchor="middle" class="ct-px' + (i === run.day ? ' on' : '') + '">$' + v.toFixed(2) + '</text>').join('');
    return '<svg class="ct-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(cfg.sym + ' 같은 차트 ' + cfg.days.join(' ')) + '">'
      + '<rect x="0" y="0" width="' + W + '" height="' + H + '" rx="10" fill="#fffaf0"/>'
      + '<polyline points="' + pts + '" fill="none" stroke="#8a5a1f" stroke-width="2" stroke-linejoin="round"/>' + marks + '</svg>';
  }
  function renderContest() {
    if (!ct) return;
    const { cfg, run, tactic } = ct, acc = getAcc(), nick = acc.nick || '나';
    const eq = CT.equityAt(run, cfg), ret = CT.returnAt(run, cfg), price = CT.priceOf(cfg, run.day);
    const rngK = CT.weekRangeKST(Date.now());
    const board = CT.board(acc, cfg, nick);
    let html = '<p class="small">주간 <b>' + esc(rngK.key) + '</b> · ' + esc(rngK.startLabel) + ' ~ ' + esc(rngK.endLabel) + ' (월 00:00 ~ 다음 월 00:00 한국 시간)</p>'
      + '<div class="box ct-rules"><b>공정 룰 · 확정 6 ①</b><ul>' + CT.FAIR_RULES.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul></div>'
      + '<h3>이번 주 같은 차트 · ' + esc(cfg.sym) + ' (' + esc(cfg.name) + ')</h3>'
      + contestChartSvg(cfg, run)
      + '<div class="box ct-run" id="ctRun" data-day="' + run.day + '" data-cash="' + run.cash.toFixed(2) + '" data-qty="' + run.qty + '" data-eq="' + eq.toFixed(2) + '" data-ret="' + ret.toFixed(2) + '">'
      + pair('거래일', 'D+' + (run.day + 1) + ' / ' + cfg.closes.length + ' (' + esc(cfg.dayLabel[run.day]) + ' 종가)')
      + pair('가상 시드', usd2(CT.SEED_USD) + ' · 모두 동일')
      + pair('현재 종가', usd2(price) + ' (' + pct2((price / cfg.closes[run.day === 0 ? 0 : run.day - 1] - 1) * 100) + ')')
      + pair('현금 · 보유', usd2(run.cash) + ' · ' + run.qty.toFixed(4) + '주')
      + pair('평가액 · 수익률', usd2(eq) + ' · <b class="' + (ret >= 0 ? 'up' : 'dn') + '">' + pct2(ret) + '</b>')
      + '</div>'
      + '<div class="seg ct-tac" role="group" aria-label="전술 선택">' + CT.TACTICS.map(t => '<button type="button" data-cttactic="' + t.key + '" class="' + (tactic === t.key ? 'on' : '') + '" aria-pressed="' + (tactic === t.key) + '">' + t.name + ' · ' + t.desc + '</button>').join('') + '</div>'
      + '<div class="ct-btns">'
      + '<button type="button" class="outline" data-ctbuy="50" ' + (run.cash < 1 ? 'disabled ' : '') + '>매수 50%</button>'
      + '<button type="button" class="outline" data-ctbuy="100" ' + (run.cash < 1 ? 'disabled ' : '') + '>매수 100%</button>'
      + '<button type="button" class="outline" data-ctsell="50" ' + (!(run.qty > 0) ? 'disabled ' : '') + '>매도 50%</button>'
      + '<button type="button" class="outline" data-ctsell="100" ' + (!(run.qty > 0) ? 'disabled ' : '') + '>매도 100%</button>'
      + '</div>'
      + '<div class="row"><button type="button" id="ctNext" class="outline" ' + (run.day >= cfg.closes.length - 1 ? 'disabled ' : '') + '>다음 거래일 →</button><button type="button" id="ctReset" class="outline">연습 다시</button></div>'
      + '<button type="button" id="ctSubmit" class="go">결과 제출 · 공식 ' + board.subs.length + ' / ' + CT.MAX_OFFICIAL + '</button>'
      + '<p class="small">제출하면 남은 거래일은 마지막 종가로 평가돼요 · 공식 3회 중 최고 기록 · 연습 자유 · 동점 공동 순위</p>';
    if (ctResult) {
      const rr = ctResult;
      html += '<div class="box ' + (rr.official ? 'gold' : '') + ' ct-result" id="ctResult" data-official="' + (rr.official ? '1' : '0') + '" data-ret="' + rr.record.returnPct + '">'
        + '<b>' + (rr.official ? '제출 완료 · 공식 기록 ' + (CT.MAX_OFFICIAL - rr.left) + '/' + CT.MAX_OFFICIAL : '제출 완료 · 연습(공식 3회 한도 후)') + '</b><br>'
        + '수익률 <b>' + pct2(rr.record.returnPct) + '</b> · 평가액 ' + usd2(rr.record.equity) + ' · 매매 ' + rr.record.trades + '회 · 전술 ' + esc((CT.TACTICS.find(t => t.key === rr.record.tactic) || {}).name || '') + '<br>'
        + '내 공식 최고 <b>' + pct2(rr.best.returnPct) + '</b>' + (rr.best.id !== rr.record.id ? ' (이번 제출은 최고 기록 갱신 실패)' : ' · 최고 기록!')
        + '</div>';
    }
    html += '<h3>랭킹 보드 · 내 기록 vs 기준선</h3><div class="ct-board" id="ctBoard">';
    if (board.rows.length) {
      html += board.rows.map(r => '<div class="ct-row' + (r.me ? ' me' : '') + '"><b>' + (r.me ? '★' : r.rank + '위') + '</b><span>' + esc(r.me ? (r.nick + ' (나' + (r.tactic ? ' · ' + ((CT.TACTICS.find(t => t.key === r.tactic) || {}).name || '') : '') + ')') : r.nick + ' · 예시') + '</span><b>' + pct2(r.returnPct) + '</b>' + (r.me ? '<small>공식 최고</small>' : '<small>' + r.rank + '위</small>') + '</div>').join('');
    } else html += '<p class="small">아직 제출 전이에요 · 연습 1판을 끝내고 [결과 제출]을 누르면 내 기록이 올라가요.</p>';
    html += '<div class="ct-row bench"><b>—</b><span>기준선 · 단순 보유(Buy &amp; Hold, 첫날 종가→마지막 날 종가) · ' + esc(cfg.sym) + '</span><b>' + pct2(board.benchPct) + '</b><small>기준선</small></div>';
    html += '</div>'
      + '<p class="small">이번 주 참여 ' + board.participants + '명(이 기기) · 참가 30명 미만이라 공개 순위 대신 개인 기록·참여 인원만 표시해요. 서버 검증 전 기기 계산 기록(개인 기록) · 예시 참가자는 연습용 기준선. 참가 도장: ' + (board.stamp ? '🟢 획득' : '⬜ 미획득') + ' · 예시 ' + board.examples.length + '명</p>'
      + '<p class="small">같은 차트전에서 얻는 것은 참가 주간 도장과 공동 1위·상위 10% 외형 테두리뿐 — 거래·환전·입장권 없음.</p>';
    modal('🏁 주간 같은 차트전', html);
    $$('#sheet [data-cttactic]').forEach(b => b.onclick = () => { ct.tactic = b.dataset.cttactic; renderContest(); });
    $$('#sheet [data-ctbuy]').forEach(b => b.onclick = () => contestTrade('buy', +b.dataset.ctbuy));
    $$('#sheet [data-ctsell]').forEach(b => b.onclick = () => contestTrade('sell', +b.dataset.ctsell));
    if ($('#ctNext')) $('#ctNext').onclick = () => { const r = CT.nextDay(ct.run, ct.cfg); if (r.ok) { play('ok'); renderContest(); } };
    if ($('#ctReset')) $('#ctReset').onclick = () => { ct.run = CT.newRun(ct.cfg); ctResult = null; say('연습 1판 다시 시작 · 같은 차트 · 가상 $10,000'); renderContest(); };
    if ($('#ctSubmit')) $('#ctSubmit').onclick = () => {
      const res = CT.submitRun(getAcc(), ct.cfg, ct.run, ct.tactic, Date.now());
      save(); ctResult = res; play(res.official ? (res.best.id === res.record.id ? 'jack' : 'ok') : 'ok');
      say(res.official ? '같은 차트전 제출 · 수익률 ' + pct2(res.record.returnPct) + (res.left ? ' · 공식 ' + res.left + '회 남음' : ' · 공식 3회 마침') : '연습 제출 · 공식 3회 한도 후라 기록은 바뀌지 않아요', 3200);
      renderContest();
    };
  }
  function contestTrade(side, pct) {
    if (!ct) return;
    const r = CT.trade(ct.run, ct.cfg, side, pct);
    if (!r.ok) { say(r.reason === 'cash' ? '현금이 부족해요' : '보유 수량이 부족해요'); return; }
    play('ok'); say((side === 'buy' ? '매수' : '매도') + ' ' + pct + '% · ' + usd2(r.amount) + ' @ ' + usd2(r.price), 2000);
    renderContest();
  }

  // ════════════ 6) 외형 옷장 · 도시 수집 패스 (결제 보류 · 무료 시착) ════════════
  function antSvg(hatId) {
    const ant = '<ellipse cx="50" cy="62" rx="27" ry="25" fill="#8a5634"/><ellipse cx="50" cy="72" rx="15" ry="12" fill="#c98a57"/>'
      + '<circle cx="40" cy="56" r="4.5" fill="#fff"/><circle cx="60" cy="56" r="4.5" fill="#fff"/><circle cx="41" cy="57" r="2.4" fill="#2b2118"/><circle cx="61" cy="57" r="2.4" fill="#2b2118"/>'
      + '<path d="M42 71q8 6 16 0" stroke="#2b2118" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    const base = '<path d="M40 40q-8-14-16-16M60 40q8-14 16-16" stroke="#2b2118" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    const hats = {
      hat_basic: base,
      hat_yeouido: base + '<path d="M26 42q24-26 48 0z" fill="#1E2D4F" stroke="#0f1a33" stroke-width="2"/><rect x="30" y="36" width="6" height="6" fill="#F4C553"/><rect x="40" y="32" width="6" height="10" fill="#FFE79B"/><rect x="50" y="35" width="6" height="7" fill="#F4C553"/><rect x="60" y="31" width="6" height="11" fill="#FFE79B"/>',
      hat_cleanroom: base + '<path d="M28 42q22-20 44 0v4H28z" fill="#f4f7fa" stroke="#9fb6cc" stroke-width="2"/><rect x="43" y="30" width="14" height="8" rx="3" fill="#cfe3f5" stroke="#9fb6cc"/>',
      hat_bull: base + '<path d="M28 40q-16-10-14 4q10 0 14 4M72 40q16-10 14 4q-10 0-14 4" fill="#e5384b" stroke="#7a1c26" stroke-width="2"/>',
      hat_cowboy: base + '<path d="M18 44q32-8 64 0v4H18z" fill="#8a5634" stroke="#4b2c16" stroke-width="2"/><path d="M34 42q16-22 32 0z" fill="#a86a3f" stroke="#4b2c16" stroke-width="2"/>',
    };
    return '<svg viewBox="0 0 100 100" width="112" height="112" role="img" aria-label="내 개미 시착 미리보기">' + (hats[hatId] || base) + ant + '</svg>';
  }
  function previewHtml(look) {
    const hat = W.itemById(look.hat), frame = W.itemById(look.frame), title = W.itemById(look.title), skin = W.itemById(look.skin);
    const fcls = frame ? frame.product : 'free';
    return '<div class="wd-prev" id="wdPreview" data-hat="' + esc(look.hat) + '" data-frame="' + esc(look.frame) + '" data-title="' + esc(look.title) + '" data-skin="' + esc(look.skin) + '">'
      + '<div class="wd-frame f-' + fcls + '">' + antSvg(look.hat)
      + '<span class="wd-title">' + esc(title ? title.name : '') + '</span></div>'
      + '<div class="wd-meta"><small>모자 · ' + esc(hat ? hat.name : '') + ' / 테두리 · ' + esc(frame ? frame.name : '') + ' / 아파트 · ' + esc(skin ? skin.name : '') + '</small><br><small>무료 시착 중 · ' + W.PAY_NOTE + '</small></div></div>';
  }
  function wardrobeItemsHtml(kind, look) {
    return '<div class="wd-grid">' + W.itemsOfKind(kind).map(it => {
      const on = look[kind] === it.id;
      return '<button type="button" class="wd-item' + (on ? ' on' : '') + '" data-wd="' + esc(it.id) + '" aria-pressed="' + on + '"><b>' + esc(it.name) + '</b><small>' + esc(W.priceLabel(it)) + '</small><small>' + esc(it.note) + '</small></button>';
    }).join('') + '</div>';
  }
  function passHtml(acc) {
    const pb = W.passBoard(acc, Date.now());
    let h = '<h3>외형 패스 구성 <small>예정가 · 결제 미연결</small></h3><div class="wd-products">';
    for (const p of W.PRODUCTS) {
      h += '<div class="wd-prod"><b>' + esc(p.name) + '</b> <em>' + Number(p.priceKr).toLocaleString('ko-KR') + '원 <small>(' + p.kind + ' 예정가)</small></em><br><small>' + p.items.map(esc).join(' · ') + '</small><br><small>처음 보여 줄 때: ' + esc(p.when) + '</small></div>';
    }
    h += '</div><h3>도시 수집 패스 · 4주 테마 <small>8칸 중 무료 4 + 유료 외형 4</small></h3>'
      + '<div class="wd-slots">' + pb.slots.map(s => '<div class="wd-slot' + (s.free ? ' free' : ' paid') + (s.open ? ' open' : '') + '"><b>' + (s.i + 1) + '칸</b><small>' + (s.free ? '무료' : '유료') + '</small><small>' + (s.open ? '열림' : s.eta != null ? Math.ceil(s.eta / 3600000) + '시간 뒤' : '테마 선택 전') + '</small></div>').join('') + '</div>'
      + (pb.startedAt > 0
        ? '<div class="box"><b>테마 ' + esc(pb.theme) + '</b> · 열린 칸 ' + pb.unlocked + '/8 · 48시간마다 1칸 자동 개방 · 16일 완성' + (pb.unlocked >= 8 ? ' · 완성!' : '') + '</div>'
        : '<button type="button" id="wdPassStart" class="go">패스 미리보기 시작 · 테마 선택 (무료 · 결제 없음)</button>')
      + '<p class="small">미접속이어도 시간은 흐르는 것처럼 미리 보여 줘요(서버 시간 기준은 앱 출시 때) · 지금은 미리보기라 무료 시착만 열려 있어요.</p>';
    return h;
  }
  function openWardrobe(tab) {
    wdTab = tab || wdTab || 'hat';
    renderWardrobe();
  }
  function renderWardrobe() {
    const acc = getAcc(); const guard = W.guardOf(acc, dayKey()); const look = W.lookOf(acc);
    let html = '';
    if (guard) html += '<div class="box guard" id="wdGuard"><b>⚡ ' + esc(guard.label) + ' · 손실 직후 가드</b><br>' + esc(W.GUARD_TEXT) + '</div>';
    html += previewHtml(look);
    html += '<div class="wd-tabs" role="tablist" aria-label="옷장 분류">'
      + W.KINDS.map(k => '<button type="button" role="tab" aria-selected="' + (wdTab === k.key) + '" data-wdtab="' + k.key + '" class="' + (wdTab === k.key ? 'on' : '') + '">' + k.name + '</button>').join('')
      + '<button type="button" role="tab" aria-selected="' + (wdTab === 'pass') + '" data-wdtab="pass" class="' + (wdTab === 'pass' ? 'on' : '') + '">도시 패스</button></div>';
    html += wdTab === 'pass' ? passHtml(acc) : wardrobeItemsHtml(wdTab, look);
    html += '<p class="small">' + esc(PAY_NOTE_TEXT) + '</p><p class="small">' + esc(W.NO_PAY_TEXT) + '</p>';
    modal('👒 옷장 · 외형 미리보기', html);
    $$('#sheet [data-wdtab]').forEach(b => b.onclick = () => { wdTab = b.dataset.wdtab; renderWardrobe(); });
    $$('#sheet [data-wd]').forEach(b => b.onclick = () => {
      const l = W.tryOn(getAcc(), b.dataset.wd); if (!l) return;
      save(); play('ok'); const it = W.itemById(b.dataset.wd);
      say('무료 시착 · ' + (it ? it.name : '') + ' · 결제 미연결(웹 시범판)', 2400);
      renderWardrobe();
    });
    if ($('#wdPassStart')) $('#wdPassStart').onclick = () => { W.startPassPreview(getAcc(), '여의도 야경', Date.now()); save(); play('ok'); say('도시 수집 패스 미리보기 시작 · 48시간마다 1칸 · 16일 완성(결제 없음)'); renderWardrobe(); };
  }
  const PAY_NOTE_TEXT = '웹 시범판 · 결제 미연결 — 가격은 예정가이고 실제 유료 결제 기능은 연결되어 있지 않아요.';
  /** 프로필 시트 안 꾸미기·옷장 섹션 (손실 직후 가드면 추천 대신 가드 문구, 직접 열기 버튼은 유지) */
  function profileHtml() {
    const acc = getAcc(); const g = W.guardOf(acc, dayKey());
    if (g) {
      return '<h3>꾸미기 · 옷장</h3><div class="box guard" id="pfGuard"><b>⚡ ' + esc(g.label) + ' · 손실 직후 가드</b><br>오늘은 옷장·상점 추천을 띄우지 않아요. 직접 열면 무료 시착은 그대로 가능해요.</div><div class="row"><button type="button" id="pfWardrobe" class="outline">👒 옷장 직접 열기 · 무료 시착</button></div>';
    }
    const look = W.lookOf(acc); const hat = W.itemById(look.hat);
    return '<h3>꾸미기 · 옷장</h3><div class="box gold" id="pfRec"><b>👒 오늘의 꾸미기 추천</b> · ' + esc(hat ? hat.name : '무료 시착') + ' 등 옷장 무료 시착/미리보기 (' + esc(PAY_NOTE_SHORT) + ')</div><div class="row"><button type="button" id="pfWardrobe" class="outline">👒 옷장 열기 · 무료 시착</button></div>';
  }
  const PAY_NOTE_SHORT = '웹 시범판 · 결제 미연결';
  function bindProfile() { const b = $('#pfWardrobe'); if (b) b.onclick = () => openWardrobe(); }

  // ════════════ 공통: 배너 갱신 · 손실 가드 훅 · 디버그 ════════════
  function updateBanners() { updateMorningBtn(); updateContestBtn(); updateDivBtn(); }
  function fillHook(side, sym, realizedMu) {
    try {
      const acc = getAcc();
      const g = W.noteFill(acc, side, realizedMu ?? 0n, dayKey(), Date.now());
      save();
      if (g) say('손실 기록 · 오늘은 옷장 추천을 잠시 꺼 둘게요(직접 열면 무료 시착 가능)', 2600);
      updateBanners();
    } catch {}
  }
  function liquidatedHook(syms) {
    try {
      const acc = getAcc();
      W.liquidated(acc, dayKey(), Date.now(), Array.isArray(syms) ? syms.join(',') : String(syms || ''));
      save(); updateBanners();
    } catch {}
  }
  function debug() {
    const acc = getAcc();
    const avgEl = document.querySelector('#sheet .avgc');
    const shotEl = document.querySelector('#shotOut');
    const prGrid = document.querySelector('#sheet .pr-grid');
    const pv = document.querySelector('#wdPreview');
    return {
      morning: {
        view: morningView ? { mode: morningView.mode, opened: morningView.opened, rows: morningView.rows.length, day: morningView.day, fever: morningView.summary.fever, winners: morningView.summary.winners } : null,
        state: JSON.parse(JSON.stringify(MO.stateOf(acc))),
        offerable: MO.isOfferable(items(), heldSyms(), MO.stateOf(acc).last),
      },
      avg: avgEl ? { sym: avgEl.dataset.avgc, state: avgEl.dataset.state, label: (avgEl.querySelector('.avgc-badge') || {}).textContent || '', cur: avgEl.dataset.cur, avg: avgEl.dataset.avg, dashed: !!avgEl.querySelector('.avgc-avg'), spark: !!avgEl.querySelector('.avgc-spark') } : null,
      shots: shotEl ? { rec: shotEl.dataset.rec, text: shotEl.textContent, n: document.querySelectorAll('#sheet .shot-row').length, limit: shotLimit } : null,
      pirate: prGrid ? { sym: prGrid.dataset.sym, hp: (document.querySelector('#prHp') || {}).textContent || '', opened: document.querySelectorAll('#sheet .pr-chest.opened').length, chests: document.querySelectorAll('#sheet .pr-chest').length, state: JSON.parse(JSON.stringify(acc.pirate || {})) } : null,
      contest: {
        run: ct ? { day: ct.run.day, cash: ct.run.cash, qty: ct.run.qty, eq: CT.equityAt(ct.run, ct.cfg), ret: CT.returnAt(ct.run, ct.cfg), week: ct.cfg.week, sym: ct.cfg.sym, tactic: ct.tactic, trades: ct.run.trades.length, closes: ct.cfg.closes, benchPct: ct.cfg.benchPct } : null,
        result: ctResult ? { official: ctResult.official, returnPct: ctResult.record.returnPct, left: ctResult.left } : null,
        state: JSON.parse(JSON.stringify(acc.contest || null)),
        boardRows: document.querySelectorAll('#sheet .ct-row').length,
      },
      wardrobe: {
        guard: W.guardOf(acc, dayKey()), look: W.lookOf(acc), tab: wdTab,
        preview: pv ? { hat: pv.dataset.hat, frame: pv.dataset.frame, title: pv.dataset.title, skin: pv.dataset.skin } : null,
        pass: W.passBoard(acc),
      },
      lossGuard: acc.lossGuard || null,
    };
  }
  // E2E·시연용 손실 가드 강제 훅 (실제 손실 매도 흐름과 같은 noteFill/liquidated 경로를 쓴다)
  function forceGuard(kind = 'loss-sell') {
    const acc = getAcc();
    if (kind === 'liquidation') W.liquidated(acc, dayKey(), Date.now(), 'TEST');
    else W.noteFill(acc, 'SELL', kind === 'big-day' ? -60_000_000n : -1_000_000n, dayKey(), Date.now());
    save(); updateBanners();
    return acc.lossGuard;
  }
  function clearGuard() { W.clearGuard(getAcc()); save(); updateBanners(); }

  return {
    updateBanners, detailHtml, bindDetail, openMorning, openShots, openPirate, openContest, openWardrobe,
    profileHtml, bindProfile, fillHook, liquidatedHook, debug, forceGuard, clearGuard,
    contestTrade,
  };
}
