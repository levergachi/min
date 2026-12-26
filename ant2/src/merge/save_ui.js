// 설정 › 계정·저장 안의 세이브 내보내기·가져오기·백업. 규칙은 save_io.js
import * as IO from './save_io.js?v=m2-13';
/** h: {$, modal, close, say, copy, pair, store, now()->{acc,rush}, fix(acc,rush), can()->'' 또는 못 하는 까닭, put(acc,rush), freeze(), back()} */
export function createSaveUi(h) {
  const { $ } = h; let undo = null;
  const html = () => '<h3>세이브 파일</h3><div class="row"><button id="svX" class="sub">내보내기</button><button id="svI" class="sub">가져오기</button><button id="svB" class="sub">백업 ' + IO.backups(h.store).length + '개</button></div>' + (undo ? '<button id="svU" class="sub wide">가져오기 전으로 되돌리기</button>' : '') + '<p class="tiny">이 기기에서 내보낸 세이브는 순위까지 그대로예요. 다른 곳에서 만든 세이브는 순위에 올라가지 않으니, 기기를 바꿀 때는 이어하기 코드를 쓰세요.</p>';
  function bind() { $('#svX').onclick = outSheet; $('#svI').onclick = inSheet; $('#svB').onclick = backSheet; if ($('#svU')) $('#svU').onclick = () => { const why = h.can(); if (why) { h.say(why); return; } const u = undo; undo = null; h.put(u.acc, u.rush); h.say('가져오기 전 기록으로 돌아왔어요'); }; }
  function outSheet() {
    const n = h.now(), t = IO.pack(n.acc, n.rush, { key: IO.deviceKey(h.store) }), d = new Date(), f = 'antcity-' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.json';
    h.modal('세이브 내보내기', '<p>글자를 복사해 메모에 붙여 두거나 파일로 받아 두세요. 이어하기 코드와 채팅은 들어 있지 않아요.</p><textarea id="svT" readonly rows="4" aria-label="세이브 글자"></textarea><div class="row"><button id="svC" class="sub">글자 복사</button><button id="svF" class="go">파일로 받기</button></div><p class="tiny">' + Math.ceil(t.length / 1024) + 'KB</p>', { back: h.back });
    $('#svT').value = t; $('#svT').onfocus = e => e.target.select(); $('#svC').onclick = async () => { try { await navigator.clipboard.writeText(t); h.say('세이브 글자를 복사했어요'); } catch { $('#svT').focus(); $('#svT').select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* 옛 기기 */ } h.say(ok ? '세이브 글자를 복사했어요' : '글자를 길게 눌러 직접 복사해 주세요'); } };
    $('#svF').onclick = async () => { const F = new File([t], f, { type: 'application/json' }); if (/iP(hone|ad|od)/.test(navigator.userAgent) && navigator.canShare?.({ files: [F] })) { try { await navigator.share({ files: [F] }); } catch { /* 취소 */ } return; } window.__shell?.down(f, t); h.say('파일로 내보냈어요'); };
  }
  function inSheet() {
    h.modal('세이브 가져오기', '<p>내보낸 글자를 붙여 넣거나 파일을 고르세요. 지금 기록은 먼저 백업해요.</p><textarea id="svT" rows="4" placeholder="여기에 붙여 넣기" aria-label="세이브 글자 붙여 넣기" autocomplete="off" spellcheck="false"></textarea><div class="row"><label class="sub svf">파일 고르기<input id="svf" type="file" accept=".json,.txt,application/json,text/plain"></label><button id="svO" class="go">살펴보기</button></div><div id="svR" role="status"></div>', { back: h.back });
    const R = t => { $('#svR').textContent = t; };
    $('#svf').onchange = async e => { const f = e.target.files[0]; if (!f) return; if (f.size > IO.MAX) { R(IO.whyText('size')); return; } try { look(await f.text()); } catch { R('파일을 읽지 못했어요.'); } }; $('#svO').onclick = () => look($('#svT').value);
    function look(t) {
      if (!t.trim()) { R('먼저 글자를 붙여 넣어 주세요.'); return; } const o = IO.unpack(t, { key: IO.deviceKey(h.store), fix: h.fix }); if (o.err) { R(IO.whyText(o.err)); return; }
      const n = h.now(), line = (k, a, b) => h.pair(k, a + ' → ' + b), num = v => Math.floor(+v || 0).toLocaleString('ko-KR');
      $('#svR').innerHTML = '<div class="box"><h3>지금 → 가져올 기록</h3>' + line('이름', h.esc(n.acc.nick), h.esc(o.acc.nick)) + line('레벨', num(n.acc.level), num(o.acc.level)) + line('러시 단계', num(n.rush.stage), num(o.rush.stage)) + line('골드', num(n.acc.gold), num(o.acc.gold)) + h.pair('만든 때', o.at ? new Date(o.at).toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : '알 수 없음') + '</div><p class="mid">' + (o.own ? '이 기기에서 만든 세이브예요.' : '다른 곳에서 만든 세이브라 가져오면 순위에 올라가지 않아요.') + '</p><button id="svP" class="go wide">이 기록으로 바꾸기</button>';
      let arm = false; $('#svP').scrollIntoView?.({ block: 'nearest' }); $('#svP').onclick = () => {
        if (!arm) { arm = true; $('#svP').textContent = '한 번 더 누르면 지금 기록을 바꿔요'; return; } const why = h.can(); if (why) { R(why); return; }
        const e = IO.addBackup(h.store, 'import'); if (e) { R('저장 공간이 부족해서 백업을 만들지 못했어요. 바꾸지 않았어요.'); return; }
        const p = h.now(); undo = structuredClone({ acc: p.acc, rush: p.rush }); if (!o.own) o.acc.adm = 2; h.put(o.acc, o.rush); h.say('세이브를 가져왔어요. 되돌리기는 설정의 계정·저장에 있어요', 4200);
      };
    }
  }
  function backSheet() {
    const L = IO.backups(h.store), WHY = { daily: '하루 한 번', import: '가져오기 전', restore: '되돌리기 전', migrate: '새 버전으로 옮기기 전' };
    h.modal('세이브 백업', '<p>백업은 이 기기에만 있어요. 새것부터 몇 벌만 남겨요.</p>' + (L.map((b, i) => '<div class="svb"><span><b></b><small>' + (WHY[b.why] || '백업') + '</small></span><button class="sub" data-i="' + i + '">되돌리기</button></div>').join('') || '<p class="mid">아직 백업이 없어요. 하루 한 번 저절로 만들어요.</p>') + '<button id="svN" class="sub wide">지금 백업하기</button><p class="tiny" id="svm" role="status"></p>', { back: h.back });
    const N = document.querySelectorAll('.svb'); N.forEach((e, i) => { e.querySelector('b').textContent = window.__shell?.sayBackup(L[i]) || new Date(L[i].at).toLocaleString('ko-KR'); const b = e.querySelector('button'); b.onclick = () => { if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더'; $('#svm').textContent = '한 번 더 누르면 그때 기록으로 돌아가고 게임이 다시 열려요. 지금 기록도 백업해요.'; return; } const why = h.can(); if (why) { $('#svm').textContent = why; return; } h.flush(); h.freeze(); const x = IO.restoreBackup(h.store, L[i].key); if (x) { h.freeze(false); $('#svm').textContent = '저장 공간이 부족해서 바꾸지 않았어요.'; return; } (window.__shell?.again || (() => location.reload()))(); }; });
    $('#svN').onclick = () => { h.flush(); const e = IO.addBackup(h.store, 'hand'); if (e) $('#svm').textContent = '저장 공간이 부족해서 백업하지 못했어요.'; else { backSheet(); h.say('지금 기록을 백업했어요'); } };
  }
  return { html, bind };
}
