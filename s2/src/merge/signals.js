// 합친 판용: 시장 기록 화면. 신호 웹페이지가 쓰는 /data.json 을 읽지만, 여기서는 기준 거래일·시장 분위기·용어 풀이만 보여 준다.
// 등급과 점수는 '신호봇' 칸(sigbot.js)이 맡는다. 여기서는 뜻풀이만 한다.
const TERMS = [
  ['종가', '정규장이 끝날 때 마지막으로 거래된 가격이에요. 모의투자에서 사고파는 기준이 돼요.'],
  ['등락률', '어제 종가와 비교해 오늘 가격이 얼마나 움직였는지 나타내요. 100달러가 102달러가 되면 +2%예요.'],
  ['정규장', '거래소가 정해 둔 거래 시간이에요. 미국은 한국 시각으로 겨울 밤 11시 30분, 여름 밤 10시 30분에 열려요.'],
  ['거래량', '하루 동안 사고판 주식 수예요. 많다고 꼭 오르거나 내리는 것은 아니에요.'],
  ['변동성', '가격이 흔들리는 크기예요. 변동성이 크면 오르는 폭도 내리는 폭도 커요.'],
  ['지수', '여러 종목을 묶어 시장이 어떻게 움직였는지 보여 주는 숫자예요. S&P 500과 나스닥 100이 대표적이에요.'],
  ['ETF', '여러 종목을 한 바구니에 담아 주식처럼 거래하는 상품이에요.'],
  ['레버리지 상품', '따라가는 지수의 하루 움직임을 2배나 3배로 따라가도록 만든 상품이에요. 여러 날을 두면 지수의 2배, 3배와 달라질 수 있어요.'],
  ['배당', '회사가 번 돈의 일부를 주주에게 나눠 주는 것이에요. 줄거나 없어질 수도 있어요.'],
  ['평균 단가', '여러 번 나눠 샀을 때 한 주를 평균 얼마에 샀는지 나타내요.'],
  ['분산', '한 곳에 몰지 않고 나눠 담는 것이에요. 손실이 없어지지는 않아요.'],
  ['공포·탐욕 지수', '시장의 여러 움직임을 0부터 100까지 한 숫자로 모은 거예요. 0에 가까우면 불안이, 100에 가까우면 기대가 크다는 뜻이고 앞날을 알려 주지는 않아요.'],
];
export function createSignals(ctx) {
  const { $, esc, modal, ui, url } = ctx; let data = null, err = false, busy = false, at = 0, q = '';
  const num = v => Number.isFinite(+v) ? +v : null, ymd = d => { const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || ''); return m ? +m[1] + '년 ' + +m[2] + '월 ' + +m[3] + '일' : '확인 못 함'; };
  const late = d => { const t = Date.parse((d || '') + 'T21:00:00Z'), n = Math.floor((Date.now() - t) / 864e5); return !Number.isFinite(t) ? '' : n >= 4 ? '새 자료를 기다리는 중이에요. ' + n + '일 전 기록이에요.' : '실시간이 아니라 장이 끝난 뒤 모은 기록이에요.'; };
  async function load() {
    if (busy) return; busy = true;
    try { const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw 0; const j = await r.json(); if (!Array.isArray(j.signals)) throw 0; data = j; err = false; at = Date.now(); } catch { err = !data; } finally { busy = false; }
    if (data && !err) ctx.onData?.(data); if (ui.tab === 'signal') render();
  }
  const terms = () => { const L = TERMS.filter(t => (t[0] + t[1]).toUpperCase().includes(q.trim().toUpperCase())); return L.length ? L.map(t => '<details class="term"><summary>' + t[0] + '</summary><p>' + t[1] + '</p></details>').join('') : '<p class="mid">찾는 말이 아직 없어요.</p>'; };
  function basis() {
    modal('기록 기준', '<div class="box"><div class="pair"><span>기준 거래일</span><b>' + esc(ymd(data?.market_date)) + '</b></div><div class="pair"><span>모은 시각</span><b>' + esc(data?.updated || '확인 못 함') + '</b></div><div class="pair"><span>시장</span><b>미국 정규장 종가</b></div></div><p>장이 끝난 뒤 모은 기록이라 지금 시장과 다를 수 있어요. 빠지거나 늦은 자료가 있을 수 있어요.</p><p>시장 화면을 보지 않아도 게임 보상은 똑같아요.</p>');
  }
  function mood() {
    const c = data?.market?.comps || {}; modal('시장 분위기는 이런 뜻이에요', '<p>' + TERMS[TERMS.length - 1][1] + '</p>' + (Object.keys(c).length ? '<div class="box">' + Object.entries(c).map(([k, v]) => '<div class="pair"><span>' + esc(k) + '</span><b>' + Math.round(+v) + '</b></div>').join('') + '</div>' : '') + '<p class="tiny">게임에서는 이 숫자로 오늘의 장세(공포장·횡보장·탐욕장)만 정해요.</p>');
  }
  function render() {
    const el = $('#siglist'); if (!el) return; const m = data?.market || {}, fg = num(m.fg);
    el.innerHTML = (data ? '<div class="mkd"><div><b>기준 거래일 ' + esc(ymd(data.market_date)) + '</b><small>' + late(data.market_date) + '</small></div><button class="sub" id="mkb">기록 기준</button></div>'
      + '<div class="mkd"><div><b>시장 분위기 ' + (fg == null ? '확인 못 함' : Math.round(fg) + ' · ' + esc(m.label || '')) + '</b>' + (fg == null ? '' : '<div class="gauge"><i style="left:' + Math.max(2, Math.min(98, fg)) + '%"></i></div>') + '<small>0은 불안, 100은 기대 쪽이에요</small></div><button class="sub" id="mkm">뜻 보기</button></div>'
      : '<p class="mid">' + (err ? '시장 기록을 불러오지 못했어요.' : '시장 기록을 불러오는 중…') + '</p>' + (err ? '<button class="sub wide" id="sigre">다시 불러오기</button>' : ''))
      + '<h3 class="sh">용어 풀이</h3><input id="termq" type="search" placeholder="용어 찾기" aria-label="용어 찾기" autocomplete="off" maxlength="20" value="' + esc(q) + '"><div id="terms">' + terms() + '</div><p class="tiny">공부용 설명이에요. 종목을 고르거나 사고팔라는 뜻이 아니에요. 자료를 읽어도 게임 보상은 같아요.</p>';
    if ($('#sigre')) $('#sigre').onclick = load; if ($('#mkb')) $('#mkb').onclick = basis; if ($('#mkm')) $('#mkm').onclick = mood; $('#termq').oninput = e => { q = e.target.value; $('#terms').innerHTML = terms(); };
  }
  function open() { render(); if (!data || Date.now() - at > 600000) load(); }
  return { data: () => data, failed: () => err, load, open, stale: ms => Date.now() - at > ms, list: () => data && data.signals, state: () => ({ n: data ? data.signals.length : -1, err, scan: data?.scan_id }) };
}
