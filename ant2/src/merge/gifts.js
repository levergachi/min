// 선물 화면: 오늘의 이벤트 · 출석 · 놀이 시간 · 미션 모두 완료. 규칙은 shared/gift.js, 출석은 shared/merge.js
import * as X from '../../shared/gift.js?v=m2-24';
const fmt = n => Math.round(n).toLocaleString('ko-KR');
/** h = { $, $$, modal, sugarIcon, g:()=>저장 칸, unit:()=>골드 단위, mis:()=>[받은,전체], short, pay(각설탕,골드), say, play, readonly, done() 저장·새로 그리기, attend:{html(),bind(다시 그리기)}, free():지금 창을 띄워도 되나 } */
export function createGifts(h) {
  const { $, $$ } = h, now = () => Date.now(), amt = q => '각설탕 ' + fmt(q.sugar) + (q.gold ? ' · 골드 ' + h.short(Math.round(q.gold * h.unit())) : ''), L = () => X.ready(h.g(), now(), h.mis());
  function take(k) { if (h.readonly()) return; const r = X.claim(h.g(), now(), h.mis(), k); if (!r) return; h.pay(r.sugar, Math.round(r.gold * h.unit())); h.play('jack'); h.done(); open(); h.say((r.n > 1 ? '선물 ' + r.n + '개' : r.list[0].n) + ' · ' + amt(r) + ' 받았어요'); }
  const btn = (q, t = '받기') => '<button class="go gfb" data-gf="' + q.k + '">' + t + '</button>';
  function open() {
    const g = X.roll(h.g(), now()), A = L(), has = k => A.find(q => q.k === k), e = X.eventOf(g.d), nx = X.nextEvent(g.d), back = has('back'), m = h.mis(), sum = A.reduce((a, q) => a + q.sugar, 0), min = Math.floor(g.s / 60);
    h.modal('선물', (A.length > 1 ? '<button class="go wide" data-gf="all" id="gfall">선물 ' + A.length + '개 모두 받기 · 각설탕 ' + fmt(sum) + '</button>' : '')
      + (e ? '<section class="gfe' + (g.ev ? ' got' : '') + '">' + h.sugarIcon(52) + '<div><b>' + e.n + '</b><span>' + amt(e) + '</span></div>' + (g.ev ? '<em>받았어요</em>' : btn({ k: 'ev' })) + '</section>' : '')
      + (back ? '<section class="gfe">' + h.sugarIcon(52) + '<div><b>지난 레벨 선물</b><span>레벨 선물이 커져서 모자란 만큼 드려요 · ' + amt(back) + '</span></div>' + btn(back) + '</section>' : '')
      + (nx ? '<p class="gfn">다음 이벤트: ' + (nx.in === 1 ? '내일' : nx.in + '일 뒤') + ' ' + nx.n + ' · 각설탕 ' + fmt(nx.sugar) + '. 평일에도 한 주에 하루 깜짝 선물이 와요.</p>' : '')
      + '<h3>출석</h3>' + h.attend.html()
      + '<h3>오늘 놀이 시간 <small>' + min + '분</small></h3><div class="gfp">' + X.PLAY.map((q, i) => { const c = has('p' + i), got = g.p >> i & 1; return '<div class="' + (got ? 'got' : c ? 'now' : '') + '"><small>' + q[0] + '분</small>' + h.sugarIcon(26) + '<b>' + fmt(q[1]) + '</b>' + (c ? btn(c) : '<small>' + (got ? '받았어요' : Math.max(1, q[0] - min) + '분 뒤') + '</small>') + '</div>'; }).join('') + '</div>'
      + '<h3>오늘의 미션 모두 받기 <small>' + m[0] + ' / ' + m[1] + '</small></h3><section class="gfe' + (g.m ? ' got' : '') + '">' + h.sugarIcon(40) + '<div><b>' + (g.m ? '오늘 몫을 받았어요' : '미션을 다 받으면 한 번 더') + '</b><span>' + amt(X.MISSALL) + '</span></div>' + (has('m') ? btn({ k: 'm' }) : '') + '</section><p class="tiny">날짜는 한국 시각 밤 12시에 바뀌어요. 레벨이 오를 때마다 각설탕 1,000개도 받아요.</p>');
    $$('#sheet [data-gf]').forEach(b => b.onclick = () => take(b.dataset.gf)); h.attend.bind(open);
  }
  /** 켜 둔 시간을 센다. 새 선물이 생기면 알려 준다 */
  function tick(sec) { if (h.readonly()) return; const g = X.roll(h.g(), now()), a = L().length; g.s = Math.min(86400, g.s + sec); const B = L(); if (B.length > a) { const q = B.find(z => z.k[0] === 'p'); h.dot(); if (q && h.free()) h.say(q.n + '이 도착했어요 · 메뉴의 선물에서 받아요'); } }
  /** 하루 한 번, 이벤트 선물이 있는 날 처음 들어오면 창을 띄운다 */
  function greet() { const g = X.roll(h.g(), now()); if (h.readonly() || g.pop === g.d || !L().some(q => q.k === 'ev' || q.k === 'back') || !h.free()) return false; g.pop = g.d; h.done(); open(); return true; }
  return { open, tick, greet, ready: () => L().length, take };
}
