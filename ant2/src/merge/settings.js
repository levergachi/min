// 설정: 이 기기에만 적는 값(소리 크기·그래픽·조작·글자·알림)과 설정 화면. 켜고 끄기 중 이미 있던 것(효과음·음악·흔들림·배속·자동)은 원래 자리의 값을 그대로 쓴다.
import { speeds, capSpeed } from '../../shared/stam.js?v=m2-19';
import { REL, BUILD, VER } from './save_io.js?v=m2-19';
const RANGE = { vol: [0, 100, 100], bgm: [5, 100, 70], fx: [5, 100, 100], amb: [0, 100, 35], zoom: [80, 125, 100], fxa: [20, 100, 100] };
const PICK = { gfx: ['auto', 'low', 'mid', 'high'], num: [2, 1, 0], fps: [60, 30], hand: ['r', 'l'], btn: ['m', 's', 'l'], stick: ['free', 'fix'], ault: [1, 0, 2], aroll: [1, 0, 2], text: [0, 1, 2] };   // 첫 값이 기본값
const FLAG = { flash: 0, vib: 1, nDot: 1, nNews: 1, nPal: 1 };                 // 기본값(0 끔 · 1 켬)
export const DEF = Object.freeze({ ...Object.fromEntries(Object.entries(RANGE).map(([k, v]) => [k, v[2]])), ...Object.fromEntries(Object.entries(PICK).map(([k, v]) => [k, v[0]])), ...FLAG });
/** 저장된 값을 고친다: 모르는 칸은 버리고, 틀린 값은 기본값으로 */
export function fixOpt(o) {
  const q = { ...DEF }; if (!o || typeof o !== 'object' || Array.isArray(o)) return q;
  for (const k in RANGE) { const v = o[k]; if (typeof v === 'number' && Number.isFinite(v)) q[k] = Math.round(Math.min(RANGE[k][1], Math.max(RANGE[k][0], v))); }
  for (const k in PICK) if (PICK[k].includes(o[k])) q[k] = o[k]; for (const k in FLAG) if (o[k] === 0 || o[k] === 1 || typeof o[k] === 'boolean') q[k] = +o[k]; return q;
}
/** 모든 화면이 함께 보는 지금 값. 바꾸면 다음 장면부터 바로 쓴다 */
export const OPT = { ...DEF };
const GFX = { auto: { dpr: 2.5, part: 1, shade: 1 }, low: { dpr: 1.25, part: .35, shade: 0 }, mid: { dpr: 1.75, part: .7, shade: 1 }, high: { dpr: 3, part: 1.25, shade: 1 } };
export const gfx = () => GFX[OPT.gfx] || GFX.auto;
/** 화면을 그리는 촘촘함. cap 은 그 화면이 원래 쓰던 한도 */
export const dprOf = (cap = 2) => Math.min(globalThis.devicePixelRatio || 1, OPT.gfx === 'auto' ? cap : gfx().dpr);
/** 절전(30장): 이번 차례를 건너뛸까 */
export const skipFrame = (now, last) => OPT.fps === 30 && now - last < 30;
export const loud = v => (Math.min(100, Math.max(0, v)) / 100) ** 1.6;
export const buzz = p => { if (OPT.vib) try { navigator.vibrate?.(p); } catch { /* 지원하지 않는 기기 */ } };

const TABS = [['snd', '소리'], ['view', '화면'], ['ctl', '조작'], ['text', '글자'], ['noti', '알림'], ['acct', '계정·저장'], ['help', '도움']], QUICK = ['snd', 'view', 'ctl'];
const tip = t => t ? '<small>' + t + '</small>' : '';
const slide = (k, n, t, v, a = 0, z = 100, st = 5) => '<label class="opr sl"><span><b>' + n + '</b>' + tip(t) + '</span><input class="rg" type="range" data-r="' + k + '" min="' + a + '" max="' + z + '" step="' + st + '" value="' + v + '" aria-label="' + n + '"><output data-o="' + k + '">' + v + '</output></label>';
const seg = (k, n, t, L, v) => '<div class="opr sg"><span><b>' + n + '</b>' + tip(t) + '</span><div class="opseg" role="group" aria-label="' + n + '">' + L.map(([q, w]) => '<button data-s="' + k + '" data-v="' + q + '" aria-pressed="' + (String(v) === String(q)) + '">' + w + '</button>').join('') + '</div></div>';
const sw = (k, n, t, v) => '<button class="opr sw" data-f="' + k + '" role="switch" aria-checked="' + !!v + '"><span><b>' + n + '</b>' + tip(t) + '</span><i></i></button>';

/** ctx: {$, $$, modal, say, play, ui, rset(k)->값, rput(k,v), changed(k), test(kind), battling(), acct:{html,bind}, noti:{html,bind}, help:{html,bind}, host()} */
export function createSettings(ctx) {
  const { $, $$, modal, ui } = ctx; let tab = 'snd';
  const get = k => k === 'bgm' ? (ui.bgm ? OPT.bgm : 0) : k === 'fx' ? (ui.sfx ? OPT.fx : 0) : ['shake', 'spd', 'pick', 'auto'].includes(k) ? ctx.rset(k) : k === 'mute' ? +!(ui.sfx || ui.bgm) : OPT[k];
  function set(k, v) {
    if (k === 'bgm' || k === 'fx') { const s = k === 'fx' ? 'sfx' : 'bgm'; ui[s] = v > 0; if (v > 0) OPT[k] = v; } else if (k === 'mute') { ui.sfx = ui.bgm = !v; } else if (['shake', 'spd', 'pick', 'auto'].includes(k)) ctx.rput(k, v); else OPT[k] = v;
    ctx.changed(k);
  }
  const BODY = {
    snd: () => sw('mute', '모두 끄기', '효과음과 음악을 한 번에 꺼요', get('mute')) + slide('vol', '전체 크기', '', OPT.vol) + slide('bgm', '배경음악', '', get('bgm')) + slide('fx', '효과음', '', get('fx')) + slide('amb', '주변 소리', '바람·파도·거리 소리', OPT.amb) + '<div class="oprow"><button class="sub" data-t="fx">효과음 듣기</button><button class="sub" data-t="calm">잔잔한 음악</button><button class="sub" data-t="hot">격한 음악</button></div>',
    view: () => seg('gfx', '그래픽', '낮음은 덜 뜨거워지고 오래 가요', [['auto', '자동'], ['low', '낮음'], ['mid', '보통'], ['high', '높음']], OPT.gfx) + slide('zoom', '전투 화면 크기', '작을수록 넓게 보여요', OPT.zoom, 80, 125) + seg('shake', '화면 흔들림', '', [[0, '보통'], [1, '줄임'], [2, '끄기']], get('shake')) + sw('flash', '번쩍임 줄이기', '화면이 하얗게 번쩍이는 효과를 약하게', OPT.flash) + seg('num', '피해 숫자', '', [[2, '모두'], [1, '큰 것만'], [0, '끄기']], OPT.num) + slide('fxa', '내 공격 진하기', '낮추면 적 총알이 더 잘 보여요', OPT.fxa, 20, 100) + seg('fps', '움직임', '30장은 배터리를 아껴요', [[60, '부드럽게'], [30, '절전 30장']], OPT.fps),
    ctl: () => seg('hand', '단추 놓는 손', '구르기와 떡상 단추 자리', [['r', '오른손'], ['l', '왼손']], OPT.hand) + seg('btn', '전투 단추 크기', '', [['s', '작게'], ['m', '보통'], ['l', '크게']], OPT.btn) + seg('stick', '움직이는 자리', '', [['free', '누른 곳'], ['fix', '한자리']], OPT.stick) + sw('auto', '자동 이동', '끄면 내가 움직일 때만 움직여요', get('auto')) + seg('ault', '떡상 저절로', '', [[0, '안 함'], [1, '자동일 때'], [2, '늘']], OPT.ault) + seg('aroll', '구르기 저절로', '', [[0, '안 함'], [1, '자동일 때'], [2, '늘']], OPT.aroll) + sw('pick', '기술 저절로 고르기', '몇 초 뒤 추천 기술을 골라요', get('pick')) + seg('spd', '전투 배속', '', speeds().map(v => [v, v + '배']), capSpeed(get('spd'))) + sw('vib', '진동', 'vibrate' in navigator ? '맞거나 떡상할 때 짧게 울려요' : '이 기기의 브라우저는 진동을 지원하지 않아요', OPT.vib),
    text: () => seg('text', '글자 크기', '설명·채팅·게시판·창 안의 글자', [[0, '보통'], [1, '크게'], [2, '아주 크게']], OPT.text) + '<p class="opsay">주식개미에 온 걸 환영해요. 이 크기로 보여요.</p>',
    noti: () => sw('nDot', '빨간 점', '받을 것이 있으면 메뉴에 점으로 알려요', OPT.nDot) + sw('nNews', '손님·새 소식 띠', '화면 위에 뜨는 알림 띠', OPT.nNews) + sw('nPal', '친구 신청 알림', '친구 메뉴의 점', OPT.nPal) + ctx.noti.html(),
    acct: () => ctx.acct.html(), help: () => ctx.help.html()
  };
  function draw() {
    const el = $('#opb'); if (!el) return; el.innerHTML = BODY[tab]() + (tab === 'acct' || tab === 'help' ? '' : '<button class="sub wide" id="opre">기본값으로 되돌리기</button>'); el.scrollTop = 0; $$('#optabs button').forEach(b => { const on = b.dataset.st === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', String(on)); if (on) b.scrollIntoView?.({ inline: 'nearest', block: 'nearest' }); });
    $$('#opb [data-r]').forEach(e => { e.oninput = () => { set(e.dataset.r, +e.value); mark(e); if (e.dataset.r === 'bgm' || e.dataset.r === 'fx') paint(); }; e.onchange = () => { if (e.dataset.r === 'fx' || e.dataset.r === 'vol') ctx.test('fx'); }; mark(e); });
    $$('#opb [data-s]').forEach(b => b.onclick = () => { const v = b.dataset.v, n = Number(v); set(b.dataset.s, v !== '' && !Number.isNaN(n) ? n : v); paint(); ctx.play('tap'); });
    $$('#opb [data-f]').forEach(b => b.onclick = () => { set(b.dataset.f, get(b.dataset.f) ? 0 : 1); paint(); ctx.play('ok'); if (b.dataset.f === 'vib') buzz(40); });
    $$('#opb [data-t]').forEach(b => b.onclick = () => ctx.test(b.dataset.t));
    if ($('#opre')) $('#opre').onclick = () => { const b = $('#opre'); if (!b.dataset.a) { b.dataset.a = 1; b.textContent = '한 번 더 누르면 소리·화면·조작·글자·알림이 처음으로 돌아가요'; return; } reset(); draw(); ctx.play('ok'); ctx.say('기본값으로 되돌렸어요. 게임 기록은 그대로예요'); };
    if (tab === 'acct') ctx.acct.bind(); if (tab === 'help') ctx.help.bind(); if (tab === 'noti') ctx.noti.bind();
  }
  const mark = e => { const a = +e.min, z = +e.max; e.style.setProperty('--p', (e.value - a) / (z - a) * 100 + '%'); const o = $('#opb [data-o=' + e.dataset.r + ']'); if (o) o.textContent = e.value === '0' ? '끔' : e.value + (e.dataset.r === 'zoom' || e.dataset.r === 'fxa' ? '%' : ''); };
  function paint() { $$('#opb [data-s]').forEach(b => b.setAttribute('aria-pressed', String(String(get(b.dataset.s)) === b.dataset.v))); $$('#opb [data-f]').forEach(b => b.setAttribute('aria-checked', String(!!get(b.dataset.f)))); $$('#opb [data-r]').forEach(e => { const v = get(e.dataset.r); if (+e.value !== v) e.value = v; mark(e); }); }
  function reset() { Object.assign(OPT, DEF); ui.sfx = ui.bgm = true; for (const [k, v] of [['shake', 0], ['spd', 1.25], ['pick', 1], ['auto', 0]]) ctx.rput(k, v); ctx.changed('all'); }
  function open(k, quick) {
    if (k) tab = k; const L = quick ? TABS.filter(t => QUICK.includes(t[0])) : TABS; if (!L.some(t => t[0] === tab)) tab = 'snd';
    modal('설정', '<div class="optabs" id="optabs" role="tablist">' + L.map(([q, n]) => '<button role="tab" data-st="' + q + '">' + n + '</button>').join('') + '</div><div id="opb"></div>' + (quick ? '' : '<button id="hostb">방장 관리</button><p class="tiny ver">주식개미 월가정복 무료 베타 v' + VER + ' (' + REL + ', 빌드 ' + BUILD + ')<br>모의투자 게임 · 투자 권유 아님 · 실제 주문·결제 없음</p>'));
    $$('#optabs button').forEach(b => b.onclick = () => { tab = b.dataset.st; draw(); ctx.play('tap'); }); if ($('#hostb')) $('#hostb').onclick = ctx.host; draw();
  }
  return { open, get, set, reset, paint, tab: () => tab };
}
