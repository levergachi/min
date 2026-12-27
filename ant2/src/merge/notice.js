// 공지사항: 업데이트 이력 · 운영자 공지 · 자주 묻는 것. 언제든 메뉴 → 공지사항에서 다시 볼 수 있다.
// 운영자 공지는 방장 화면에서 올린 것(cfg.note, cfg.notes)을 읽기만 한다. 업데이트 이력은 이 파일에 적는다(새 판을 낼 때 맨 위에 한 덩이를 더한다).
export const RELEASES = [
  { v: 'm2-21', d: '2026-12-27', t: '뽑기는 싸게, 보상은 크게', big: 1, l: [
    ['뽑기 값', '10회 뽑기가 각설탕 900개에서 500개로, 1회는 100개에서 60개로 내렸어요'],
    ['각설탕 보상', '클리어, 미션, 출석, 재탕, 쉬는 상자, 원정에서 전보다 많이 받아요'],
    ['새 친구 챙기기', '종목 친구 10회 뽑기마다 아직 못 만난 친구가 나오도록 도와줘요. 자세한 확률은 뽑기의 확률 보기에 있어요'],
    ['레벨 100', '최고 레벨이 50에서 100으로 올랐어요. 레벨이 오를 때 받는 선물도 커졌고 10레벨마다 각설탕 1,000개를 받아요'],
    ['골드', '10단계를 넘으면 전투와 재탕 골드가 조금씩 늘어 60단계부터는 20% 더 받아요']] },
  { v: 'm2-20', d: '2026-12-27', t: '토론방과 공지사항, 난장판 전투', big: 1, l: [
    ['주식 토론방', '성격이 다른 봇 44명이 시세와 기사를 보고 글을 쓰고 댓글로 토론해요. 나도 끼어들 수 있어요'],
    ['공지사항', '업데이트 이력과 운영자 공지를 메뉴에서 언제든 다시 봐요'],
    ['전투 흐름', '처음에는 한산하게, 끝으로 갈수록 화면이 가득 차게 몰려와요'],
    ['빠르기', '1배 · 1.25배 · 1.5배로 바꿔 눈이 편해졌어요'],
    ['성 부품', '부품은 내가 누를 때만 써요. 추천 강화 단추가 생기고, 다시 이겼을 때 받는 부품이 늘었어요'],
    ['고친 것', '울타리 밖 몬스터, 아이폰에서 아래 메뉴가 잘리던 것, 쌍둥이 대장에서 드물게 멈추던 것']] },
  { v: 'm2-18', d: '2026-12-26', t: '넓어진 성 대전과 킹덤', l: [['성 대전', '길이 두 배로 길어지고 가운데 깃발·작전·대장 출격이 생겼어요'], ['킹덤과 도전', '이긴 곳은 내 땅이 되어 세금이 쌓여요. 토너먼트와 순위 도전도 있어요'], ['전직 11차', '스테이지 500까지 새 전직과 갈림길이 열려요'], ['밸런스', '10스테이지마다 관문이 있고 권장 전투력을 미리 알려 줘요'], ['제한 시간과 부활', '마지막 대장은 시간 안에 잡아야 하고, 무료 부활은 5스테이지까지예요']] },
  { v: 'm2-16', d: '2026-12-26', t: '친구의 기술과 새 소리', l: [['기술 42가지', '데리고 나온 친구의 기술만 나와요. 같은 계열을 모으면 세트 효과가 있어요'], ['대장 필살기', '대장 20마리가 저마다 다른 공격을 해요'], ['소리', '효과음 87가지를 새로 만들었어요'], ['시장 탭', '신호봇 순위, 지금 이슈, 유튜브, 계산기를 넣었어요']] },
  { v: 'm2-15', d: '2026-12-26', t: '이름이 「주식개미 월가정복」으로', l: [['새 출발', '이름과 아이콘을 바꾸고 모두의 기록을 처음으로 되돌렸어요'], ['무료 베타', '모든 기능을 무료로 열어 두었어요']] },
  { v: 'm2-14', d: '2026-12-26', t: '성 대전', l: [['한 줄 싸움', '내 성에서 부대를 보내 상대 가게를 무너뜨려요'], ['열 동네 백 곳', '구멍가게에서 월가까지 이어져요']] },
  { v: 'm2-13', d: '2026-12-26', t: '번개와 레벨 카드', l: [['번개 30', '하루에 싸울 힘이 번개로 바뀌었어요'], ['재탕과 쉬는 상자', '깬 단계를 바로 받고, 쉬는 동안 상자가 커져요'], ['전직 갈림길', '10·20·35단계에 길이 갈라져요']] },
  { v: 'm2-10', d: '2026-12-26', t: '국장 종목과 공탐지수', l: [['국장 종목 383개', '한국 종목도 모두 캐릭터가 생겼어요'], ['레버가치 공탐지수', '주식개미만의 시장 분위기 지표예요'], ['순위', '거래량·거래대금·인기·외국인 매매를 볼 수 있어요']] },
  { v: 'm2-9', d: '2026-12-26', t: '시장 탭과 홈 화면 앱', l: [['시장 탭', '지수·환율·코인·히트맵·뉴스를 한곳에 모았어요'], ['홈 화면에 추가', '앱처럼 바로 열 수 있어요'], ['기록 지키기', '백업과 이어하기 코드를 넣었어요']] },
  { v: 'm2-8', d: '2026-12-25', t: '캐릭터 1,326명', l: [['캐릭터', '종목마다 다른 캐릭터를 모아요'], ['맵과 이야기', '한 판마다 다른 맵과 사건이 나와요'], ['모의투자 1,290종목', '한국과 미국 종목을 연습할 수 있어요']] },
  { v: 'm2-7', d: '2026-12-25', t: '친구와 수첩', l: [['친구', '응원하고 도움 개미를 불러요'], ['수첩', '오늘 목표와 주간 놀이가 생겼어요']] },
  { v: 'm2-1', d: '2026-12-24', t: '첫 시험판', l: [['합치기', '굴 키우기와 러시를 하나로 합쳤어요']] }];
export const FAQ = [
  ['각설탕은 어디서 많이 얻나요?', '새 단계 첫 클리어, 오늘의 미션, 출석, 레벨 선물, 쉬는 상자가 커요. 이미 깬 단계는 재탕으로 바로 받을 수 있어요. 각설탕은 게임에서만 얻고 돈으로 살 수 없어요.'],
  ['모의투자가 실제보다 크게 움직여요', '하루 등락을 3배로 반영하는 게임 규칙이에요. 실제 +2%면 게임에서는 +6%, 실제 −2%면 −6%예요. 진짜 돈은 쓰지 않아요.'],
  ['토론방 글은 누가 쓰나요?', '이름 앞에 봇이 붙은 글은 게임이 움직이는 봇이 시세와 기사 제목을 보고 쓴 글이에요. 봇의 매매 이야기는 지어낸 연습 기록이에요. 봇 표시가 없으면 사람이에요.'],
  ['톱니바퀴(부품)는 어디서 얻나요?', '성 대전에서 이기면 나와요. 처음 이긴 상대가 가장 많이 주고, 다시 이겨도 받아요. 킹덤 세금과 도전에서도 나와요. 강화는 내가 누를 때만 써요.'],
  ['폰을 바꾸면 기록은요?', '메뉴 → 설정 → 계정에서 이어하기 코드를 받아 두세요. 새 폰에서 그 코드를 넣으면 이어져요.'],
  ['앱처럼 쓰고 싶어요', '아이폰은 사파리에서 공유 → 홈 화면에 추가, 갤럭시는 크롬 메뉴 → 홈 화면에 추가를 눌러요.'],
  ['번개가 없어요', '번개는 밤 12시에 가득 차요. 레벨이 오르거나 미션·쉬는 상자에서도 조금씩 나와요. 성 대전과 굴은 번개 없이 할 수 있어요.'],
  ['돈이 드나요?', '지금은 무료 베타라 결제도 광고도 없어요.'],
  ['시세는 언제 바뀌나요?', '지수·환율·코인은 화면을 보는 동안 새로 받아요. 거래소 사정으로 늦거나 전날 종가일 수 있어요.']];
/** 서버에 있는 운영자 공지들을 새것부터. note(지금 띄운 것)와 notes(지난 것)를 합친다 */
export function hostNotes(c) { const L = [c?.note, ...(Array.isArray(c?.notes) ? c.notes : [])].filter(n => n && typeof n.t === 'string' && n.t.trim() && +n.ts > 0), o = new Map(); for (const n of L) if (!o.has(+n.ts)) o.set(+n.ts, { t: n.t.slice(0, 300), l: n.l, b: n.b, ts: +n.ts }); return [...o.values()].sort((a, b) => b.ts - a.ts).slice(0, 12); }
export const unread = (ui, c) => ui.nrel !== RELEASES[0].v || hostNotes(c).some(n => n.ts > (ui.nts || 0));

export function createNotice(h) {
  const { $, $$, esc, modal } = h; let tab = 'up', openV = '';
  const day = ts => new Date(ts).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' }), dl = d => { const [y, m, q] = d.split('-').map(Number); return y + '. ' + m + '. ' + q + '.'; };
  const list = r => '<ul class="nwl">' + r.l.map(([a, b]) => '<li><b>' + a + '</b><small>' + b + '</small></li>').join('') + '</ul>';
  const HTML = {
    up: () => RELEASES.map((r, i) => { const on = openV === r.v; return '<section class="ntc' + (on ? ' on' : '') + '"><button data-rv="' + r.v + '" aria-expanded="' + on + '"><span><b>' + r.t + '</b><small>' + dl(r.d) + ' · ' + r.v + '</small></span>' + (i ? '' : '<i class="nw">새 버전</i>') + '<em>' + (on ? '▴' : '▾') + '</em></button>' + (on ? list(r) : '') + '</section>'; }).join(''),
    host: () => { const L = hostNotes(h.cfg()); return (L.map(n => { const l = h.link(n); return '<article class="ntp"><small>' + day(n.ts) + '</small><p>' + esc(n.t) + '</p>' + (l ? '<a class="sub wide nlk" target="_blank" rel="noopener noreferrer" href="' + esc(l.u) + '">' + esc(l.b) + ' ↗</a>' : '') + '</article>'; }).join('') || '<article class="ntp"><small>안내</small><p>주식개미 월가정복 무료 베타를 즐겨 주셔서 고마워요. 불편한 점이나 바라는 점은 아래 단추로 알려 주세요. 새 공지가 올라오면 이 자리에 쌓여요.</p></article>') + '<button class="go wide" id="nTell">운영자에게 말하기</button><div class="nch">' + h.links().map(([n, u]) => '<a target="_blank" rel="noopener noreferrer" href="' + esc(u) + '">' + esc(n) + '</a>').join('') + '</div>'; },
    faq: () => FAQ.map(([q, a]) => '<details class="ntf"><summary>' + q + '</summary><p>' + a + '</p></details>').join('') + '<p class="tiny">게임 모의투자 · 투자 권유 아님</p>'
  };
  const seen = () => { const u = h.ui; if (tab === 'up') u.nrel = RELEASES[0].v; if (tab === 'host') u.nts = Math.max(u.nts || 0, ...hostNotes(h.cfg()).map(n => n.ts)); h.saveUi(); h.dot(); };
  function paint() {
    const c = h.cfg(), dot = { up: h.ui.nrel !== RELEASES[0].v, host: hostNotes(c).some(n => n.ts > (h.ui.nts || 0)) };
    modal('공지사항', '<div class="nseg" role="tablist">' + [['up', '업데이트'], ['host', '운영자 공지'], ['faq', '자주 묻는 것']].map(([k, n]) => '<button role="tab" data-nt="' + k + '" aria-selected="' + (tab === k) + '"' + (dot[k] && tab !== k ? ' class="dot"' : '') + '>' + n + '</button>').join('') + '</div><div id="ntb">' + HTML[tab]() + '</div>'); seen();
    $$('.nseg button').forEach(b => b.onclick = () => { tab = b.dataset.nt; h.play('tap'); paint(); }); $$('[data-rv]').forEach(b => b.onclick = () => { const v = b.dataset.rv, y = $('#sheet').scrollTop; openV = openV === v ? '' : v; h.play('tap'); paint(); $('#sheet').scrollTop = y; }); if ($('#nTell')) $('#nTell').onclick = h.tell;
  }
  return { open(t) { tab = t || (h.ui.nrel === RELEASES[0].v && hostNotes(h.cfg()).some(n => n.ts > (h.ui.nts || 0)) ? 'host' : 'up'); openV = RELEASES[0].v; paint(); }, list, unread: () => unread(h.ui, h.cfg()) };
}
