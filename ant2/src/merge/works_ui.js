// 땅속 일터 화면: 방 카드 한 장과 고르는 판. 규칙은 shared/works.js 에만 있다.
import * as W from '../../shared/works.js?v=m2-24';
export const WICON = {
  ore: '<path d="M4 31 14 12l7 8 4-6 8 17z" fill="#8a7be0" stroke="#4a3b2c" stroke-width="2.4"/><path d="M6 6q12-5 20 6M27 5 11 24" fill="none" stroke="#4a3b2c" stroke-width="5"/><path d="M6 6q12-5 20 6" fill="none" stroke="#c9d3e0" stroke-width="2.4"/>',
  hire: '<path d="M7 5h22v26H7z" fill="#fff3d4" stroke="#4a3b2c" stroke-width="2.4"/><circle cx="18" cy="14" r="5" fill="#e8523f" stroke="#4a3b2c" stroke-width="2"/><path d="M11 25q7-8 14 0" fill="#e8523f" stroke="#4a3b2c" stroke-width="2"/><path d="M14 5V2h8v3" fill="none" stroke="#4a3b2c" stroke-width="2.4"/>',
  drill: '<path d="M12 18h12" stroke="#4a3b2c" stroke-width="5"/><rect x="4" y="9" width="7" height="18" rx="2.5" fill="#4f7fd0" stroke="#4a3b2c" stroke-width="2.4"/><rect x="25" y="9" width="7" height="18" rx="2.5" fill="#4f7fd0" stroke="#4a3b2c" stroke-width="2.4"/>',
  dig: '<path d="M4 17q0-9 9-9h10q9 0 9 9z" fill="#c9742f" stroke="#4a3b2c" stroke-width="2.4"/><path d="M4 17h28v14H4z" fill="#e0a86a" stroke="#4a3b2c" stroke-width="2.4"/><path d="M14 15h8v8h-8z" fill="#ffc53e" stroke="#4a3b2c" stroke-width="2.2"/>'
};
export function createWorks(h) {
  const wk = () => h.den().wk || W.ensure(h.den()), g = id => h.grade(id), ants = () => wk().o.a.map(id => ({ id, g: g(id) })), now = () => Date.now(), day = () => h.day(), left = ms => { const m = Math.ceil(ms / 60000); return m >= 60 ? Math.floor(m / 60) + '시간' + (m % 60 ? ' ' + m % 60 + '분' : '') : m + '분'; };
  const tidy = () => { const w = wk(), o = w.o.a.filter(h.has); if (o.length !== w.o.a.length) w.o.a = o; if (w.t.a && !h.has(w.t.a)) W.drillSet(w, '', 0); W.digFill(w, day(), W.dayGap); return w; };
  const amount = (k, n) => k === 'gold' ? h.short(Math.floor(n * h.perMin())) + ' 골드' : W.ORES[k].n + ' ' + n, pay = (k, n) => { const v = k === 'gold' ? Math.floor(n * h.perMin()) : n; if (v > 0) h.gain(k, v); return v; };
  const ok = k => h.open(k), can = () => !h.readonly() || (h.say('다른 탭에서 하는 중이에요'), false);
  const bag = w => { const q = W.oreNow(w, ants(), now(), day()), n = w.o.k === 'gold' ? Math.floor(q.v * h.perMin()) : q.n; return { ...q, got: n }; };
  /** 지금 손이 갈 만한 방. 그림 위 느낌표와 ▼ 단추의 점에 쓴다 */
  function ready() { const w = tidy(), L = []; if (ok('ore') && (w.o.a.length ? bag(w).full : h.owned().length)) L.push('ore'); if (ok('hire') && !W.hireOn(w, day())) L.push('hire'); if (ok('drill') && w.t.a && !W.drillLeft(w, now())) L.push('drill'); if (ok('dig') && w.g.l > 0) L.push('dig'); return L; }
  /** 그림에 필요한 만큼만 */
  function scene() { const w = wk(), m = W.hireOn(w, day()), q = bag(w); return { ore: w.o.a.filter(h.has), bag: Math.min(1, q.h / W.BAG_H), merc: m, cand: m ? null : W.hireRolled(w, day()) ? w.m.c : null, pupil: h.has(w.t.a) ? w.t.a : '', train: w.t.a ? 1 - W.drillLeft(w, now()) / (W.DRILL_H * 36e5) : 0, left: w.g.l }; }
  const merc = () => { const m = ok('hire') && W.hireOn(wk(), day()); return m && { id: m[0], rank: W.MERC[m[1]].n, pw: W.MERC[m[1]].pw }; };

  /** 카드: 이름 · 한 줄 · 단추 하나 */
  function card(k) {
    const w = tidy(), o = { t: '', b: '', act: k, on: true, more: '' };
    if (k === 'ore') { if (!w.o.a.length) return { ...o, t: W.WORKS.ore.t, b: '보내기' }; const q = bag(w); return { ...o, t: '<u>' + amount(w.o.k, q.n && w.o.k !== 'gold' ? q.n : w.o.k === 'gold' ? q.v : 0) + '</u> 모음 · ' + (q.full ? '바구니가 가득 찼어요' : '가득 찰 때까지 ' + left((W.BAG_H - q.h) * 36e5)), b: q.got > 0 ? '받기' : '캐는 중', act: 'oreGet', on: q.got > 0, more: ['ore', '개미·자원 고르기'] }; }
    if (k === 'hire') { const m = W.hireOn(w, day()); if (m) return { ...o, t: '<u>' + W.MERC[m[1]].n + ' ' + h.esc(h.label(m[0])) + '</u> 용병이 오늘 성에서 함께 싸워요', b: '성 보기', act: 'fort' }; return { ...o, t: W.hireRolled(w, day()) ? '셋 가운데 한 명을 골라 주세요' : W.WORKS.hire.t, b: W.hireRolled(w, day()) ? '고르기' : '굴리기', sub: '공짜' }; }
    if (k === 'drill') { if (!w.t.a) return { ...o, t: W.WORKS.drill.t, b: '고르기' }; const n = w.t.s[w.t.a] || 0, need = W.needOf(g(w.t.a)), l = W.drillLeft(w, now()); return { ...o, t: h.esc(h.label(w.t.a)) + ' · 별 조각 ' + n + ' → <u>' + (n + 1) + '/' + need + '</u>' + (l ? ' · ' + left(l) + ' 남음' : ''), b: l ? '훈련 중' : '조각 받기', act: 'drillGet', on: !l, more: ['drill', '개미 바꾸기'] }; }
    const c = W.cellAt(w.g.n), nx = c[0] === 'story' ? '이야기 조각 · 각설탕 ' + c[1] : amount(c[0], c[1]); return { ...o, t: '지하 ' + (w.g.n + 1) + '칸 · 다음은 <u>' + nx + '</u>' + (w.g.l ? '' : '<br>내일 세 칸을 또 팔 수 있어요'), b: w.g.l ? '파기' : '내일 또', sub: w.g.l ? w.g.l + '칸 남음' : '', act: 'digGo', on: w.g.l > 0, more: ['dig', '이야기 모음 ' + Math.min(W.STORY.length, W.storyAt(w.g.n)) + '/' + W.STORY.length] };
  }
  const done = () => { h.save(); h.refresh(); };
  function act(k) {
    if (k === 'fort') { h.fort(); return; } if (k === 'ore') { oreSheet(); return; } if (k === 'hire') { hireSheet(); return; } if (k === 'drill') { drillSheet(); return; } if (k === 'dig') { storySheet(); return; } if (!can()) return; const w = tidy();
    if (k === 'oreGet') { const r = W.oreTake(w, ants(), now(), day()), v = pay(r.k, r.n); if (v > 0) { h.play('seed'); h.fx('ore', '+' + h.short(v)); h.say(W.ORES[r.k].n + ' +' + h.short(v) + ' 받았어요'); } done(); }
    else if (k === 'drillGet') { const id = w.t.a, r = W.drillTake(w, g(id), now()); if (!r) return; if (r.up) { h.card(id); h.play('jack'); h.fx('drill', '★'); h.say(h.label(id) + ' 한 장이 늘었어요!'); } else { h.play('ok'); h.fx('drill', '별 조각 +1'); h.say('별 조각 ' + r.n + '/' + r.need + ' · 바로 다음 훈련을 시작해요'); } done(); }
    else if (k === 'digGo') { const r = W.dig(w); if (!r) return; const v = pay(r.k, r.v), nm = W.ORES[r.k].n + ' +' + h.short(v); h.play(r.story ? 'jack' : 'seed'); h.fx('dig', '+' + h.short(v)); done(); if (r.story) { h.$('#toast').hidden = true; h.modal('이야기 조각 ' + (W.storyAt(r.n) + 1), '<div class="wstory"><p>' + r.story + '</p></div><p class="mid">' + nm + '</p><button class="go wide" id="wOk">간직하기</button>'); } else h.say(nm + ' 나왔어요'); if (r.story) h.$('#wOk').onclick = h.close; }
  }
  /** 오늘 할 일 모두 하기: 갱도(빈 자리는 가장 센 개미), 용병(가장 좋은 등급), 훈련(가장 센 남는 개미), 보물 굴. 한 일을 한 줄씩 돌려준다 */
  function all() {
    if (!can()) return []; const w = tidy(), L = [], own = h.owned(), rest = () => own.filter(a => !w.o.a.includes(a.id) && a.id !== w.t.a);
    if (ok('ore')) { if (w.o.a.length && bag(w).got > 0) { const r = W.oreTake(w, ants(), now(), day()), v = pay(r.k, r.n); if (v > 0) L.push(W.ORES[r.k].n + ' +' + h.short(v)); } const max = W.oreSlots(h.stage()); if (w.o.a.length < max && rest().length) { const a = [...w.o.a, ...rest().slice(0, max - w.o.a.length).map(q => q.id)]; W.oreSet(w, a, w.o.k, now()); L.push('갱도에 개미 ' + a.length + '마리'); } }
    if (ok('hire') && !W.hireOn(w, day())) { if (!W.hireRolled(w, day())) W.hireRoll(w, h.pool(), day()); let b = 0; (w.m.c || []).forEach((c, i) => { if (c[1] > w.m.c[b][1]) b = i; }); const m = W.hirePick(w, b, day()); if (m) L.push(W.MERC[m[1]].n + ' 용병 ' + h.label(m[0])); }
    if (ok('drill')) { if (w.t.a && !W.drillLeft(w, now())) { const id = w.t.a, r = W.drillTake(w, g(id), now()); if (r) { if (r.up) h.card(id); L.push(r.up ? h.label(id) + ' 한 장' : '별 조각 +1'); } } else if (!w.t.a && rest().length) { const a = rest()[0]; W.drillSet(w, a.id, now()); L.push(h.label(a.id) + ' 훈련 시작'); } }
    if (ok('dig')) { let n = 0; const S = {}; while (w.g.l > 0 && n++ < 60) { const r = W.dig(w); if (!r) break; S[r.k] = (S[r.k] || 0) + pay(r.k, r.v); if (r.story) L.push('이야기 조각 하나'); } for (const k in S) L.push('보물 굴 ' + W.ORES[k].n + ' +' + h.short(S[k])); }
    if (L.length) { h.play('jack'); done(); } return L;
  }
  const pickGrid = (sel, off) => { const L = h.owned(); return L.length ? '<div class="wgrid" role="group" aria-label="개미 고르기">' + L.slice(0, 60).map(a => '<button data-a="' + h.esc(a.id) + '" aria-pressed="' + sel.includes(a.id) + '"' + (off(a.id) ? ' disabled' : '') + '>' + h.icon('ant:' + a.id, 44) + '<small>' + h.esc(h.label(a.id)) + '</small>' + (off(a.id) ? '<em>' + off(a.id) + '</em>' : '') + '</button>').join('') + '</div>' : '<p class="mid">아직 종목 개미가 없어요. 러시와 뽑기에서 만날 수 있어요.</p>'; };
  function oreSheet() {
    const w = tidy(); let a = w.o.a.slice(), k = w.o.k; const st = h.stage(), max = W.oreSlots(st), nx = W.nextSlot(st);
    const draw = () => { const p = W.orePower(a.map(id => ({ g: g(id) }))) || 1, per = q => q === 'gold' ? '8시간에 ' + h.short(Math.floor(W.ORES.gold.per * 8 * p * h.perMin())) : '8시간에 ' + (Math.floor(W.ORES[q].per * 8 * p * 10) / 10), y = h.$('#sheet').scrollTop; h.modal('자원 갱도', '<p class="mid">캘 자원과 보낼 개미를 골라요. 바구니는 8시간이면 가득 차요.</p><div class="wseg" role="group" aria-label="캘 자원">' + Object.entries(W.ORES).map(([q, o]) => '<button data-k="' + q + '" aria-pressed="' + (q === k) + '"><b>' + o.n + '</b><small>' + per(q) + '</small></button>').join('') + '</div><p class="wcap"><b>보낼 개미 ' + a.length + '/' + max + '</b>' + (nx ? '<small>스테이지 ' + nx + '에 한 자리 더</small>' : '') + '</p>' + pickGrid(a, id => id === w.t.a ? '훈련 중' : '') + '<button class="go wide" id="wGo"' + (a.length ? '' : ' disabled') + '>' + (a.length ? '이렇게 보내기' : '개미를 골라 주세요') + '</button>'); h.$('#sheet').scrollTop = y;
      for (const b of h.$$('#sheet [data-k]')) b.onclick = () => { k = b.dataset.k; h.play('tap'); draw(); }; for (const b of h.$$('#sheet [data-a]')) b.onclick = () => { const id = b.dataset.a; a = a.includes(id) ? a.filter(q => q !== id) : [...a, id].slice(-max); h.play('tap'); draw(); };
      h.$('#wGo').onclick = () => { if (!can()) return; const r = W.oreTake(w, ants(), now(), day()); pay(r.k, r.n); W.oreSet(w, a, k, now()); h.close(); h.play('ok'); h.say(W.ORES[k].n + ' 캐러 갔어요. 게임을 꺼도 계속 캐요'); done(); }; }; draw();
  }
  function drillSheet() { const w = tidy(); h.modal('훈련장', '<p class="mid">8시간마다 별 조각이 하나 생겨요. 다 모으면 그 개미가 한 장 늘어나요. 바꾸면 지금 하던 8시간은 처음부터예요.</p>' + pickGrid([w.t.a], id => w.o.a.includes(id) ? '갱도' : '')); for (const b of h.$$('#sheet [data-a]')) { const id = b.dataset.a, n = w.t.s[id] || 0; b.querySelector('small').insertAdjacentHTML('afterend', '<i>' + n + '/' + W.needOf(g(id)) + '</i>'); b.onclick = () => { if (!can()) return; if (!W.drillSet(w, id, now())) { h.close(); return; } h.close(); h.play('ok'); h.say(h.label(id) + ' 훈련을 시작했어요'); done(); }; } }
  function hireSheet(roll) {
    const w = tidy(), rolled = W.hireRolled(w, day()), odds = '<p class="tiny">등급 확률 ' + W.MERC.map(m => m.n + ' ' + m.rate + '%').join(' · ') + '<br>하루 한 번 공짜예요. 고른 용병은 오늘 자정까지 성을 도와요.</p>';
    h.modal('용병 여관', '<div class="wmerc' + (roll && !h.reduced ? ' roll' : '') + '">' + (rolled ? w.m.c.map(([id, r], i) => '<button data-m="' + i + '" class="r' + r + '">' + h.icon('ant:' + id, 56) + '<em>' + W.MERC[r].n + '</em><b>' + h.esc(h.label(id)) + '</b><small>' + h.duty(id) + '</small><i>힘 ×' + W.MERC[r].pw + '</i></button>').join('') : '<span>?</span><span>?</span><span>?</span>') + '</div>' + (rolled ? '<p class="mid">함께할 한 명을 눌러 주세요.</p>' : '<button class="go wide" id="wRoll">공짜로 굴리기</button>') + odds);
    if (!rolled) h.$('#wRoll').onclick = () => { if (!can()) return; if (W.hireRoll(w, h.pool(), day())) { h.play('jack'); done(); hireSheet(true); } };
    for (const b of h.$$('#sheet [data-m]')) b.onclick = () => { if (!can()) return; const m = W.hirePick(w, +b.dataset.m, day()); if (!m) return; h.close(); h.play('level'); h.say(h.label(m[0]) + ' 용병이 성으로 갔어요. 다음 판부터 함께 싸워요'); done(); };
  }
  function storySheet() { const n = Math.min(W.STORY.length, W.storyAt(tidy().g.n)); h.modal('이야기 모음', '<p class="mid">열 칸을 팔 때마다 한 조각씩 나와요.</p><ol class="wlist">' + W.STORY.map((t, i) => '<li class="' + (i < n ? '' : 'no') + '">' + (i < n ? t : '지하 ' + (i + 1) * 10 + '칸에 묻혀 있어요') + '</li>').join('') + '</ol>'); }
  return { all, card, act, ready, scene, merc, busy: () => { const w = wk(); return [...w.o.a, w.t.a].filter(Boolean); }, W };
}
