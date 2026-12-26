// 처음 온 사람: 이름 정하기 → 기록이 이어지는 방법(같은 기기 · 다른 기기) → 시작. 이미 하던 사람은 코드로 이어한다.
// h = { $, modal, close, say, esc, icon, copy, name:()=>지금 이름, setName(v)->까닭|'', code:()=>코드, wantCode(), online:()=>bool, restore(상태, 코드, 칸)->Promise<bool>, done() }
const FIRST = ['월가', '새싹', '든든한', '느긋한', '용감한', '반도체', '배당', '우주', '황금', '야무진', '씩씩한', '번개'], LAST = ['개미', '투자자', '탐험가', '대장', '꿈나무', '여왕개미', '저금통', '황소'];
export const suggest = (r = Math.random) => FIRST[r() * FIRST.length | 0] + LAST[r() * LAST.length | 0] + (10 + (r() * 90 | 0));
export const isIos = (ua = navigator.userAgent) => /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), isApp = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const PH = '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect x="13" y="4" width="22" height="40" rx="5" fill="#FFFAF0" stroke="#3a2116" stroke-width="3"/><rect x="17" y="10" width="14" height="24" rx="2" fill="#BFE6F2"/><path d="m19 23 4 4 7-9" fill="none" stroke="#1f7a50" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="39" r="1.800" fill="#3a2116"/></svg>';
const TWO = '<svg viewBox="0 0 48 48" width="44" height="44" aria-hidden="true"><rect x="3" y="9" width="16" height="30" rx="4" fill="#FFFAF0" stroke="#3a2116" stroke-width="3"/><rect x="29" y="9" width="16" height="30" rx="4" fill="#FFFAF0" stroke="#3a2116" stroke-width="3"/><path d="M20 20h7m-3-4 4 4-4 4M28 30h-7m3-4-4 4 4 4" fill="none" stroke="#E8642C" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round"/></svg>';
export function createHello(h) {
  const { $ } = h; let poll = 0; const stop = () => { clearInterval(poll); poll = 0; };
  const dots = n => '<div class="hdots" aria-hidden="true"><i class="' + (n === 1 ? 'on' : '') + '"></i><i class="' + (n === 2 ? 'on' : '') + '"></i></div>';
  function name(v = '') {
    stop(); const L = [suggest(), suggest(), suggest()]; h.modal('이름을 정해 주세요', '<div class="hel"><div class="hic">' + h.icon + '</div><p>광장과 순위에 보이는 이름이에요. 설정에서 언제든 바꿀 수 있어요.</p><input id="hn" maxlength="12" autocomplete="off" enterkeyhint="done" placeholder="1~12자" aria-label="이름"><div class="hsg" role="group" aria-label="추천 이름">' + L.map(n => '<button type="button" class="sub" data-hn="' + n + '">' + n + '</button>').join('') + '</div><p class="tiny" id="hnE" role="alert"></p><button class="go wide" id="hnO">이 이름으로 시작하기</button><button class="hln" id="hnR">하던 기록이 있어요 · 코드로 이어하기</button></div>' + dots(1));
    const I = $('#hn'); I.value = v; for (const b of document.querySelectorAll('[data-hn]')) b.onclick = () => { I.value = b.dataset.hn; $('#hnE').textContent = ''; };
    const go = () => { const t = I.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!t) { $('#hnE').textContent = '이름을 적거나 아래에서 하나 골라 주세요.'; I.focus(); return; } const e = h.setName(t); if (e) { $('#hnE').textContent = e; return; } keep(); };
    $('#hnO').onclick = go; I.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } }; $('#hnR').onclick = restore;
  }
  function keep() {
    const ios = isIos(), app = isApp(); h.modal(h.esc(h.name()) + '님, 반가워요!', '<div class="hel"><p><b>회원 가입은 없어요.</b> 기록은 이렇게 이어져요.</p><div class="hrow">' + PH + '<div><b>같은 기기</b><small>아무것도 안 해도 돼요. 같은 주소나 같은 앱으로 다시 들어오면 그대로 이어져요.</small></div></div><div class="hrow">' + TWO + '<div><b>다른 기기</b><small>아래 코드를 적어 두고, 새 기기의 첫 화면에서 「코드로 이어하기」를 눌러 넣어요.</small></div></div>'
      + '<div class="hcd"><small>내 이어하기 코드</small><b id="hcd">만드는 중…</b><button class="sub" id="hcp" disabled>복사하기</button></div><p class="tiny">코드를 가진 사람은 이 기록을 열 수 있어요. 남에게 보여 주지 마세요. 잊어도 설정 → 계정·저장에서 다시 볼 수 있어요.</p>'
      + (ios && !app ? '<p class="hnt"><b>아이폰이라면 먼저 읽어 주세요</b>사파리와 홈 화면 앱은 기록이 따로예요. 홈 화면에 추가해서 쓸 거라면 <b>지금 추가하고 거기서 시작</b>하거나, 이 코드로 옮겨 주세요.</p>' : '') + '<button class="go wide" id="hgo">알겠어요, 시작!</button></div>' + dots(2));
    const put = () => { const e = $('#hcd'); if (!e) { stop(); return; } const c = h.code(); e.textContent = c || (h.online() ? '만드는 중…' : '서버에 연결되면 생겨요'); $('#hcp').disabled = !c; if (c) stop(); }; h.wantCode(); put(); stop(); poll = setInterval(put, 500);
    $('#hcp').onclick = () => h.copy(h.code(), '코드를 복사했어요. 메모장이나 나와의 채팅에 붙여 두세요'); $('#hgo').onclick = () => { stop(); h.close(); h.done(); };
  }
  function restore() {
    stop(); const st = {}; h.modal('코드로 이어하기', '<div class="hel"><div class="hrow">' + TWO + '<div><b>쓰던 기기에서 코드를 봐요</b><small>오른쪽 위 메뉴 → 설정 → 계정·저장에 「이어하기 코드」가 있어요.</small></div></div><input id="hr" maxlength="14" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="XXXX-XXXX-XXXX" aria-label="이어하기 코드"><p class="tiny" id="hrF" role="status"></p><button class="go wide" id="hrO">기록 찾기</button><button class="hln" id="hrB">코드가 없어요 · 새로 시작하기</button></div>');
    const I = $('#hr'); I.oninput = () => { const v = I.value.toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 12).replace(/(.{4})(?=.)/g, '$1-'); if (v !== I.value) I.value = v; };
    $('#hrO').onclick = async () => { const b = $('#hrO'); b.disabled = true; let ok = false; try { ok = await h.restore(st, I.value, $('#hrF')); } finally { if ($('#hrO')) { $('#hrO').disabled = false; $('#hrO').textContent = st.armed ? '이 기록으로 이어하기' : '기록 찾기'; } } if (ok) { stop(); h.close(); } }; $('#hrB').onclick = () => name(h.name().startsWith('개미') ? '' : h.name());
  }
  return { start: name, keep, restore };
}
