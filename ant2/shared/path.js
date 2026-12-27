// 길잡이: 처음 온 사람이 하나씩 배우도록 퀘스트를 차례로 주고, 끝낼 때마다 기능을 하나씩 연다. 화면을 모르는 순수 규칙만 둔다.
// 저장(ac2:v1:path)은 진행 기록과 따로다. 지워져도 골드·장비·단계에는 영향이 없다.
export const PATH_V = 1;
/** 열리는 기능. n 이름, t 한 줄 쓸모, ic 그림(화면 쪽 이름), go 바로 가기 */
export const FEATS = {
  rush: { n: '러시', t: '단계를 하나씩 깨며 강해지는 곳이에요', ic: 'rush', go: 'rush' }, up: { n: '성장', t: '골드로 공격과 체력을 키워요', ic: 'R:bld:forge', go: 'rush:up:up' },
  gear: { n: '장비', t: '장비를 끼면 바로 강해져요', ic: 'R:gear:7', go: 'rush:gear' }, pull: { n: '뽑기', t: '새 개미와 장비를 만나요. 날마다 무료가 있어요', ic: 'R:bld:gacha', go: 'rush:pull' },
  pet: { n: '동료', t: '뽑은 개미가 옆에서 함께 싸워요', ic: 'R:ant:NVDA', go: 'rush:pet:ant' }, rooms: { n: '굴 속 금고', t: '쉬는 동안에도 골드가 쌓여요', ic: 'earn', go: 'den:nest' },
  fort: { n: '성 대전', t: '부대를 보내 상대 가게를 차지해요', ic: 'wall', go: 'den:fort' }, fput: { n: '부대 편성', t: '누구를 보내고 어떤 탑을 세울지 정해요', ic: 'R:ant:NVDA', go: 'den:fort' },
  fcmd: { n: '성 명령', t: '급할 때 돌격과 벼락을 써요', ic: 'bolt', go: 'den:fort' }, dun: { n: '모험', t: '던전에서 강화 재료를 얻어요', ic: 'R:boss:3', go: 'rush:dun:dun' },
  miss: { n: '미션', t: '놀다 보면 채워지고 각설탕을 받아요', ic: 'R:bld:board', go: 'rush:miss:miss' }, cal: { n: '출석과 선물', t: '날마다 들르면 선물을 받아요', ic: 'cal', go: 'menu:cal' },
  camp: { n: '원정 캠프', t: '쉬는 개미를 보내 재료를 받아 와요', ic: 'camp', go: 'den:nest' }, fup: { n: '성 강화', t: '상대를 이기고 얻은 부품으로 부대를 키워요', ic: 'smith', go: 'den:fort' },
  brick: { n: '벽돌', t: '적이 몰리는 쪽 성벽을 두껍게 해요', ic: 'wall', go: 'den:fort' }, plaza: { n: '광장', t: '다른 개미들과 인사하고 이야기해요', ic: 'plaza', go: 'plaza' },
  pal: { n: '친구', t: '서로 응원하고 성을 도와요', ic: 'pal', go: 'menu:pal' }, book: { n: '수첩', t: '오늘 할 일 두 가지만 알려 줘요', ic: 'book', go: 'menu:book' },
  job: { n: '전직', t: '나만의 싸움 방법을 골라요', ic: 'R:job:value', go: 'rush:up:job' }, loop: { n: '연속 출격', t: '이기면 이어서 싸워요', ic: 'rush', go: 'rush' },
  plus: { n: '장비 강화', t: '강화석으로 장비를 더 세게 만들어요', ic: 'R:stone', go: 'rush:gear' }, signal: { n: '시장', t: '지수·뉴스를 보고 주식 말을 쉽게 배워요', ic: 'signal', go: 'signal' },
  invest: { n: '모의투자', t: '가짜 달러로 연습만 해요', ic: 'usd', go: 'signal:invest' }, deco: { n: '성 꾸미기', t: '지붕과 깃발을 바꿔요', ic: 'hall', go: 'den:fort' },
  wk_mine: { n: '자원 캐기', t: '일꾼이 땅속에서 재료를 캐 와요', ic: 'mine', go: 'den:nest', wk: 1 }, wk_merc: { n: '용병', t: '하루하루 새 용병을 만나 성에 세워요', ic: 'camp', go: 'den:nest', wk: 1 },
  wk_train: { n: '훈련장', t: '쉬는 동료가 조금씩 강해져요', ic: 'smith', go: 'den:nest', wk: 1 }, wk_dig: { n: '보물 파기', t: '흙을 파서 숨은 보물을 찾아요', ic: 'gift', go: 'den:nest', wk: 1 },
  all: { n: '모든 기능', t: '레이드, 순위, 새 소식까지 모두 열려요', ic: 'cup', go: '' }
};
export const CHAPS = [['첫걸음', '싸움과 성장'], ['내 굴과 성', '저절로 크는 집'], ['모험', '던전과 원정'], ['전직', '나만의 싸움 방법'], ['이웃', '광장과 친구'], ['고수의 길', '내 굴을 넓혀요']];
const Q = k => 'R:#quick [data-p=' + k + ']', tab = (k, ...m) => ['#t-rush', Q(k), Q(k), Q(k), ...m], fight = ['#t-rush', 'R:#goBtn'], menu = k => ['#t-den', '#menub', '#menu [data-m=' + k + ']'], castle = (...m) => ['#t-den', '#fview [data-v=fort]', ...m];
/** 땅속 일터(shared/works.js). 화면에 아직 없거나 단계가 모자라면 조용히 건너뛴다. 기능 열쇠: ore→wk_mine · hire→wk_merc · drill→wk_train · dig→wk_dig */
export const WORK = { ore: ['wk_mine', 5], hire: ['wk_merc', 7], drill: ['wk_train', 10], dig: ['wk_dig', 11] };
const work = (id, k, ch, t, why, how, tail, say, open) => ({ id, ch, t, why, how, dv: 'nest', deck: 1, way: ['#t-den', '#fview [data-v=nest]', '#r-' + k, '#roomcard [data-w=' + k + '], #roomcard [data-w=' + k + 'Go]', ...tail], say: ['', '', '', ...say], off: k === 'drill' || k === 'dig' ? 1 : 0, if: s => !!s.works && s.stage >= WORK[k][1], done: s => !!s.works && s.works[k] > 0, rw: { sugar: 20 }, open });
/**
 * 퀘스트. 하나에 배울 것 하나. s = 화면 쪽이 만드는 상태(view), ev = 사건 횟수
 * way 는 눌러야 할 곳(뒤로 갈수록 가까운 곳, 'R:' 는 러시 화면 안). say 는 손가락 옆 말
 * need 는 시작할 때 모자라면 채워 주는 최소값, rw 는 보상, open 은 끝내면 열리는 기능
 */
/** 저장된 순서가 바뀐 적이 있다. OLD_ORDER 는 m2-11 까지의 순서로, 그때 어디까지 했는지를 새 순서로 옮길 때만 쓴다 */
export const OLD_ORDER = 'run1 atk equip pull team earn fort1 put bolt st2 dun1 miss1 cal1 st3 camp1 trip1 fup1 brick1 hi1 pal1 book1 st4 job1 sk1 ore1 plus1 hire1 term1 iv1 drill1 dig1 loop1 deco1 grad'.split(' ');
export const QUESTS = [
  { id: 'run1', ch: 0, t: '첫 판 해 보기', why: '개미가 알아서 쏘고, 나는 움직이기만 하면 돼요.', how: '주황색 큰 단추를 눌러요.', way: ['#t-den', 'R:#goBtn', '#gob'], say: ['', '다시 한 번 가 봐요', ''], battle: 1, done: s => s.runs >= 1 && s.stage >= 2, rw: { gold: 60, gear: 2 }, open: ['rush', 'up'] },
  { id: 'atk', ch: 0, t: '공격 훈련', why: '골드를 쓰면 공격이 6% 세져요.', how: '성장에서 공격 훈련 옆 초록 단추를 눌러요.', way: tab('up', 'R:#shB [data-v="up|up"][aria-pressed=false]', 'R:#shB [data-a=up][data-v=atk]'), say: '골드로 공격을 키워요', need: { gold: 'atk' }, done: s => s.atk >= 1, rw: { gold: 60 }, open: ['gear'] },
  { id: 'equip', ch: 0, t: '장비 끼우기', why: '가방에 선물로 받은 장비가 있어요. 끼면 바로 강해져요.', how: '장비에서 추천 장착을 눌러요.', way: tab('gear', 'R:#gearBest'), say: '좋은 장비를 알아서 끼워 줘요', done: s => s.eq >= 1, rw: { gold: 80 }, open: ['pull'] },
  { id: 'st2', ch: 0, t: '2단계 깨기', why: '단계를 깰 때마다 새 개미와 꾸미기 선물이 나와요.', how: '러시에서 출격을 눌러요.', way: fight, say: '한 단계 더 가 봐요', battle: 1, done: s => s.stage >= 3, rw: { gold: 200, stone: 5 }, open: [] },
  { id: 'pull', ch: 0, t: '무료 뽑기', why: '날마다 한 번은 공짜예요. 새 개미가 나와요.', how: '뽑기에서 무료 단추를 눌러요.', way: tab('pull', 'R:#shB [data-a=pull][data-v="1"]', 'R:#shB [data-a=pull0]', 'R:#shB [data-a=pk][data-v=c][aria-pressed=false]'), fin: 4, say: ['', '', '', '', '한 번 뽑아요', '무료로 한 번 뽑아요', '종목 개미를 눌러요'], need: { sugar: 100 }, done: s => s.pulls >= 1 && s.chars >= 1, rw: { ants: 2 }, open: ['pet'] },
  { id: 'team', ch: 0, t: '동료 고르기', why: '대표 개미는 나를 세게 하고, 동료는 옆에서 싸워요.', how: '동료에서 추천 편성을 눌러요.', way: tab('pet', 'R:#shB [data-v="pet|ant"][aria-pressed=false]', 'R:#shB [data-a=cbest]'), say: '센 개미를 골라 줘요', done: s => !!s.lead, rw: { gold: 100 }, open: ['rooms'] },
  { id: 'st3', ch: 1, t: '3단계 깨기', why: '이기면 새 모습으로 변신하고 선물도 받아요.', how: '쓰러져도 한 번은 공짜로 일어나요. 마음껏 싸워요.', way: fight, say: '준비됐으면 출격해요', battle: 1, done: s => s.stage >= 4, rw: { gold: 300 }, open: ['camp'] },
  { id: 'earn', dv: 'nest', ch: 1, t: '금고 키우기', why: '금고가 커지면 가만히 있어도 골드가 더 쌓여요.', how: '내 굴에서 금고 키우기를 눌러요.', way: ['#t-den', '#fview [data-v=nest]', '#r-earn', '#roomcard [data-k=earn]'], say: '골드가 저절로 더 쌓여요', deck: 1, need: { gold: 'earn' }, done: s => s.earn >= 2, rw: { gold: 60 }, open: ['fort'] },
  { id: 'fort1', dv: 'fort', ch: 1, t: '성 대전 구경', why: '내 성에서 부대가 나가 상대 가게를 무너뜨려요.', how: '성을 누르고 한 판을 지켜봐요.', way: castle(), say: '내 성을 보러 가요', wait: '부대가 싸우는 걸 지켜봐요', deck: 0, done: (s, ev) => s.fwin >= 1 && ev.see >= 1, rw: { part: 10 }, open: ['fput'] },
  { id: 'put', dv: 'fort', ch: 1, t: '내 개미를 부대로', why: '뽑은 개미를 부대로 보내면 훨씬 세요.', how: '편성에서 빈칸을 누르고, 내 개미를 골라요.', way: castle('#grip[aria-expanded=false]', '#ftab [data-ft=put][aria-pressed=false]', '#fpan .fslots button:not(.lock)', '#fpan .fslots .emp', '#fpick [data-set^="a:"]:not(.on)'), say: ['', '', '', '', '이 칸을 눌러요', '빈칸을 눌러요', '이 개미를 넣어요'], deck: 1, done: (s, ev) => s.fants >= 1 || ev.put >= 1, rw: { gold: 80 }, open: ['fcmd'] },
  { id: 'bolt', dv: 'fort', ch: 1, t: '벼락 써 보기', why: '적이 몰렸을 때 한 번에 크게 혼내 줘요.', how: '벼락을 한 번 눌러 봐요. 지금은 바로 쓸 수 있어요.', way: castle('#fcmd [data-c=bolt]'), say: ['', '', '한 번 눌러 봐요'], deck: 0, done: (s, ev) => ev.bolt >= 1, rw: { sugar: 40 }, open: ['dun'] },
  { id: 'dun1', ch: 2, t: '던전 다녀오기', why: '장비를 강화할 돌이 나와요. 하루 두 번 갈 수 있어요.', how: '모험에서 차트 광산 도전을 눌러요.', way: tab('dun', 'R:#shB [data-v="dun|dun"][aria-pressed=false]', 'R:#shB [data-a=dgo][data-v=mine]'), say: '강화석을 캐러 가요', battle: 1, done: s => s.dun >= 1, rw: { gold: 200 }, open: ['miss'] },
  { id: 'miss1', ch: 2, t: '미션 보상 받기', why: '놀기만 해도 채워지는 숙제예요. 각설탕을 줘요.', how: '미션에서 켜진 단추를 눌러요.', way: tab('miss', 'R:#shB [data-v="miss|miss"][aria-pressed=false]', 'R:#shB [data-a=miss]', 'R:#missAll'), say: '다 채운 것부터 받아요', alt: fight, altSay: '한 판 더 하면 미션이 채워져요', can: s => s.claim > 0, done: (s, ev) => ev.miss >= 1, rw: { sugar: 40 }, open: ['cal'] },
  { id: 'cal1', ch: 2, t: '출석 선물 받기', why: '하루 한 번 들르기만 해도 받아요. 빠져도 이어져요.', how: '메뉴에서 선물을 눌러요.', way: [...menu('cal'), '#attb'], say: '오늘 선물이 있어요', done: s => s.att >= 1, rw: { sugar: 30 }, open: ['job'] },
  { id: 'camp1', dv: 'nest', ch: 2, t: '원정 캠프 짓기', why: '캠프가 있어야 개미를 원정 보내요.', how: '굴 속에서 원정 캠프를 지어요.', way: ['#t-den', '#fview [data-v=nest]', '#r-camp', '#roomcard [data-k=camp]'], say: '캠프를 지어요', deck: 1, need: { gold: 'camp' }, done: s => s.camp >= 1, rw: { ants: 3 }, open: [] },
  { id: 'trip1', ch: 2, t: '원정 보내기', why: '쉬는 개미 셋이 재료를 가져와요. 내가 꺼도 다녀와요.', how: '모험의 원정에서 보내기를 눌러요.', way: tab('dun', 'R:#shB [data-v="dun|trip"][aria-pressed=false]', 'R:#shB [data-a=tgo]'), say: '셋이 다녀올 거예요', need: { ants: 3 }, done: s => s.trips >= 1, rw: { part: 14 }, open: ['fup'] },
  { id: 'st4', ch: 3, t: '4단계 깨기', why: '5단계가 열리면 직업을 고를 수 있어요.', how: '빠르기와 자동 이동은 위쪽 단추로 바꿔요.', way: fight, say: '이번만 깨면 전직이에요', battle: 1, done: s => s.stage >= 5, rw: { gold: 300, stone: 5 }, open: [] },
  { id: 'job1', ch: 3, t: '직업 고르기', why: '직업마다 싸우는 방법이 달라요. 나중에 바꿀 수 있어요.', how: '성장의 전직에서 마음에 드는 직업을 골라요.', way: tab('up', 'R:#shB [data-v="up|job"][aria-pressed=false]', 'R:#shB [data-a=job]'), say: '마음에 드는 직업을 골라요', done: s => !!s.job, rw: { gold: 150 }, open: [] },
  { id: 'sk1', ch: 3, t: '기술 배우기', why: '단계를 깰 때마다 점수가 하나 생겨요.', how: '전직 화면에서 배우기를 눌러요.', way: tab('up', 'R:#shB [data-v="up|job"][aria-pressed=false]', 'R:#shB [data-a=sk]'), say: '점수로 기술을 배워요', done: s => s.sk >= 1, rw: { stone: 5 }, open: ['plus', 'wk_mine'] },
  { id: 'fup1', dv: 'fort', ch: 3, t: '부대 강화하기', why: '한 번 강화하면 같은 부대가 모두 세져요.', how: '성의 강화에서 초록 단추를 눌러요.', way: castle('#grip[aria-expanded=false]', '#ftab [data-ft=up][aria-pressed=false]', '#fpan .fup.can[data-up]'), say: '부품으로 부대를 키워요', deck: 1, need: { part: 'fup' }, done: s => s.flv >= 1, rw: { sugar: 30 }, open: ['brick'] },
  { off: 1, id: 'brick1', dv: 'fort', ch: 3, t: '벽돌 옮기기', why: '적이 몰리는 쪽 성벽이 두꺼우면 오래 버텨요.', how: '배치에서 벽돌의 빼기와 더하기를 눌러요.', way: castle('#grip[aria-expanded=false]', '#ftab [data-ft=put][aria-pressed=false]', '#fpan [data-br="-1"]:not(:disabled)', '#fpan [data-br="1"]:not(:disabled)'), say: ['', '', '', '', '벽돌을 하나 빼요', '벽돌을 더해요'], deck: 1, done: (s, ev) => ev.brick >= 1, rw: { part: 10 }, open: ['plaza'] },
  { id: 'hi1', ch: 4, t: '광장에서 인사하기', why: '다른 개미들이 노는 곳이에요. 봇에는 봇 표시가 있어요.', how: '광장에서 웃는 얼굴을 누르고 손을 흔들어요.', way: ['#t-plaza', '#plseg [data-v=chat]:not(.on)', '#emob', '#emos [data-e="0"]'], say: '반갑게 인사해요', done: (s, ev) => ev.hi >= 1, rw: { sugar: 30 }, open: ['pal'] },
  { id: 'pal1', ch: 4, t: '친구 응원하기', why: '응원하면 둘 다 각설탕을 받아요.', how: '메뉴의 친구에서 응원을 눌러요.', way: [...menu('pal'), '#sheet [data-pb]', '#sheet [data-pc]:not(:disabled)'], say: ['', '', '', '봇 친구를 사귀어요', '하루 한 번 응원해요'], done: (s, ev) => ev.cheer >= 1, rw: { sugar: 30 }, open: ['book'] },
  { off: 1, id: 'book1', ch: 4, t: '수첩 열어 보기', why: '무엇을 할지 모를 때 오늘 목표를 봐요.', how: '메뉴에서 수첩을 눌러요.', way: menu('book'), say: '오늘 목표가 적혀 있어요', done: (s, ev) => ev.book >= 1, rw: { sugar: 30 }, open: ['loop'] },
  work('ore1', 'ore', 5, '자원 캐러 보내기', '일꾼이 땅속에서 재료를 캐 와요. 게임을 꺼도 계속 캐요.', '굴 속 자원 갱도에서 보내기를 눌러요.', ['#sheet [data-a][aria-pressed=false]', '#sheet:has([data-a][aria-pressed=true]) #wGo'], ['일꾼을 보내요', '보낼 개미를 골라요', '캐러 보내요'], []),
  { id: 'plus1', ch: 5, t: '장비 강화하기', why: '실패해도 부서지지 않으니 마음껏 해요.', how: '낀 장비를 누르고 강화를 눌러요.', way: tab('gear', 'R:#shB .doll [data-a=gsel]', 'R:#plusBtn'), say: ['', '', '', '', '강화할 장비를 눌러요', '강화석으로 강화해요'], need: { gold: 'plus', stone: 'plus' }, done: s => s.plus >= 1, rw: { gold: 100 }, open: ['signal', 'wk_merc'] },
  work('hire1', 'hire', 5, '용병 만나기', '하루 한 번 공짜로 용병이 내 성을 도와요.', '굴 속 용병 여관을 눌러요.', ['#wRoll', '#sheet [data-m]'], ['오늘의 용병을 만나요', '용병을 불러요', '한 명을 골라요'], []),
  { off: 1, id: 'term1', ch: 5, t: '시장 말 배우기', why: '게임에 나오는 말의 진짜 뜻을 알 수 있어요.', how: '배우기에서 궁금한 말을 눌러 펼쳐요.', way: ['#t-signal', '#sigseg [data-s=list]:not(.on)', '#terms details:not([open]) summary'], say: '궁금한 말을 펼쳐요', done: (s, ev) => ev.term >= 1, rw: { sugar: 30 }, open: ['invest'] },
  { id: 'iv1', ch: 5, t: '모의투자 둘러보기', why: '진짜 돈이 아니라 가짜 달러로 하는 연습이에요.', how: '모의투자를 누르고 종목 하나를 열어 봐요.', way: ['#t-signal', '#sigseg [data-s=invest]:not(.on)', '#quotes .qleft'], say: '어떤 화면인지 구경만 해요', done: (s, ev) => ev.iv >= 1, rw: { sugar: 30 }, open: ['wk_train', 'wk_dig'] },
  work('drill1', 'drill', 5, '훈련 시키기', '쉬는 개미가 별 조각을 모아 강해져요.', '굴 속 훈련장에서 개미를 골라요.', ['#sheet [data-a][aria-pressed=false]'], ['훈련장을 열어요', '훈련할 개미를 골라요'], []),
  work('dig1', 'dig', 5, '보물 파 보기', '하루 세 칸씩 파면 보물과 이야기가 나와요.', '굴 속 보물 굴에서 파기를 눌러요.', [], ['흙을 파 봐요'], []),
  { off: 1, id: 'loop1', ch: 5, t: '연속 출격 켜기', why: '이기면 다음 판이 저절로 이어져요.', how: '러시의 더 보기에서 연속 출격을 켜요.', way: ['#t-rush', 'R:#moreB[aria-expanded=false]', 'R:#hLoop'], say: '한 번만 켜 두면 돼요', done: (s, ev) => ev.loop >= 1 || s.loop, rw: { sugar: 30 }, open: ['deco'] },
  { id: 'deco1', dv: 'fort', ch: 5, t: '성 꾸미기', why: '세기는 그대로고 모습만 바뀌어요.', how: '성의 꾸미기에서 마음에 드는 지붕을 골라요.', way: castle('#grip[aria-expanded=false]', '#ftab [data-ft=deco][aria-pressed=false]', '#fpan [data-deco][aria-pressed=false]:not(:disabled)'), say: '마음에 드는 걸 골라요', deck: 1, done: (s, ev) => ev.deco >= 1, rw: { part: 20 }, open: [] },
  { id: 'grad', ch: 5, t: '졸업하기', why: '이제 혼자서도 잘할 수 있어요.', how: '졸업 단추를 누르면 남은 기능이 모두 열려요.', way: ['#t-den', '#pqG'], say: '축하해요!', done: (s, ev) => ev.grad >= 1, rw: { sugar: 200 }, open: ['all'] }
];
/* 숨긴 퀘스트가 열던 기능은 바로 앞 퀘스트가 대신 연다 */
QUESTS.forEach((q, i) => { if (!q.off || !q.open.length) return; let k = i; while (k > 0 && QUESTS[k].off) k--; QUESTS[k].open = [...QUESTS[k].open, ...q.open]; q.open = []; });
export const LAST = QUESTS.length;
export const openerOf = k => QUESTS.findIndex(q => q.open.includes(k));
const int = (v, a, b) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : a; };
export const EVS = ['see', 'put', 'bolt', 'miss', 'brick', 'hi', 'cheer', 'book', 'term', 'iv', 'loop', 'deco', 'grad'];
export const fresh = (on, keep = []) => ({ v: PATH_V, od: 2, dn: [], on: on ? 1 : 0, i: 0, ev: {}, keep: keep.filter(k => FEATS[k]), top: '', skip: [], bt: {}, mini: 0, end: 0, paid: 0 });
/** 저장값 보정. 알아볼 수 없으면 null(처음 만드는 규칙이 정한다) */
export function ensure(p) {
  if (!p || typeof p !== 'object' || p.v !== PATH_V) return null; const o = (v, f) => v && typeof v === 'object' && !Array.isArray(v) ? f(v) : {};
  const q = { v: PATH_V, od: 2, dn: Array.isArray(p.dn) ? [...new Set(p.dn.filter(k => QUESTS.some(q => q.id === k)))] : [], on: p.on ? 1 : 0, i: int(p.i, 0, LAST), ev: o(p.ev, e => Object.fromEntries(EVS.filter(k => e[k] > 0).map(k => [k, int(e[k], 0, 99)]))), keep: Array.isArray(p.keep) ? [...new Set(p.keep.filter(k => FEATS[k]))] : [], top: QUESTS.some(q => q.id === p.top) ? p.top : '', skip: Array.isArray(p.skip) ? p.skip.filter(k => QUESTS.some(q => q.id === k)) : [], bt: o(p.bt, e => Object.fromEntries(Object.keys(e).slice(0, 20).map(k => [k, int(e[k], 0, 9)]))), mini: p.mini ? 1 : 0, end: p.end ? 1 : 0, paid: int(p.paid, 0, LAST) };
  if (p.od !== 2) reorder(q); return q;
}
/** 예전 순서로 적힌 진행을 새 순서로. 이미 마친 것은 다시 시키지 않고, 열려 있던 기능은 잠그지 않는다 */
function reorder(q) {
  if (q.i >= LAST) return; const done = OLD_ORDER.slice(0, q.i), paid = OLD_ORDER.slice(0, q.paid); q.dn = [...new Set([...done, ...paid])]; if (q.end) return;
  for (const k of done) for (const f of QUESTS.find(x => x.id === k)?.open || []) if (!q.keep.includes(f)) q.keep.push(f);
  let i = 0; while (i < LAST && done.includes(QUESTS[i].id)) i++; q.i = q.paid = i; q.top = '';
}
/** 길잡이를 켤지: 새 기록이거나, 아직 거의 놀지 않은 기록만. 본편에서 놀던 사람(old)은 켜지 않는다 */
export const starts = (s, isNew) => !s.old && (!!isNew || (s.stage <= 2 && s.runs <= 4));
/** 첫 상태. 이미 놀던 기록은 안내만 하고 아무것도 잠그지 않는다 */
export function first(s, isNew) { if (starts(s, isNew)) return fresh(1, isNew ? [] : Object.keys(FEATS)); const p = fresh(0); p.end = 1; return p; }
/** 지금 화면에 있는 퀘스트인지 */
export const avail = (q, s) => !q.off && (!q.if || !!q.if(s || {}));
export const now = p => p.on && p.i < LAST ? QUESTS[p.i] : null;
/** 이 기능이 열려 있나. 길잡이가 꺼져 있으면 모두 열려 있다 */
/** 시장(내 채널·신호봇·지수·뉴스)은 게임을 배우기 전에도 누구나 볼 수 있다 */
const ALWAYS = ['signal'];
export function isOpen(p, k) { if (!p.on || p.end || ALWAYS.includes(k) || p.keep.includes(k)) return true; const i = openerOf(k); return i < 0 ? p.i >= openerOf('all') + 1 : p.i > i; }
/** 다음에 열릴 기능 몇 개(자물쇠로 살짝 보여 줄 것) */
export const nextOpen = (p, n = 2) => { const L = []; for (let i = p.i; i < LAST && L.length < n; i++) for (const k of QUESTS[i].open) if (!isOpen(p, k)) L.push(k); return L.slice(0, n); };
export const ev = (p, k) => { if (p.on && EVS.includes(k)) p.ev[k] = Math.min(99, (p.ev[k] || 0) + 1); };
/** 끝낸 퀘스트를 차례로 넘긴다. 이미 해 둔 것은 한꺼번에 지나간다. pre 는 차례가 오기 전에 벌써 해 둔 것(차례가 와서 한 번이라도 '아직'이었으면 top0 에 적힌다) */
export function advance(p, s) {
  const L = []; L.pre = []; const at = p.i, was = p.top0 === p.i; while (p.on && p.i < LAST) { const q = QUESTS[p.i]; if (avail(q, s) && !p.dn.includes(q.id)) { if (!q.done(s, p.ev)) { if (p.top0 !== p.i) p.top0 = p.i; break; } if (p.i !== at || !was) L.pre.push(q.id); L.push(q); } p.i++; p.top = ''; } if (p.on && p.i >= LAST) { p.end = 1; p.on = 0; } return L;
}
/** 보상 합계. 한 번 받은 퀘스트는 길잡이를 다시 켜도 또 주지 않는다 */
export function pay(p, L) { const o = {}; let hi = p.paid; for (const q of L) { const i = QUESTS.indexOf(q); if (i < p.paid || p.dn.includes(q.id)) continue; hi = Math.max(hi, i + 1); for (const k in q.rw) o[k] = (o[k] || 0) + q.rw[k]; o.en = (o.en || 0) + 2; } p.paid = hi; return o; }
/** 나중에 하기: 보상 없이 넘기고 기능은 연다 */
export function skip(p) { const q = now(p); if (!q) return null; p.skip.push(q.id); p.i++; p.paid = Math.max(p.paid, p.i); p.top = ''; if (p.i >= LAST) { p.end = 1; p.on = 0; } return q; }
export const off = p => { p.on = 0; return p; };
/** 다시 켜기: 이미 쓸 수 있던 것은 그대로 열어 둔다 */
export const restart = p => { const q = fresh(1, Object.keys(FEATS)); q.i = p && p.i < LAST ? p.i : 0; q.paid = p ? p.paid : 0; q.dn = p && p.i < LAST ? p.dn || [] : []; return q; };
/** 모자란 만큼만 채워 주는 양. cost = { atk, earn, camp, fup, plusGold, plusStone } */
export function topUp(p, s, cost) {
  const q = now(p); if (!q || !q.need || p.top === q.id) return null; p.top = q.id; const o = {}, n = q.need, g = n.gold ? n.gold === 'plus' ? cost.plusGold : cost[n.gold] : 0, st = n.stone ? cost.plusStone : 0, pt = n.part ? cost.fup : 0;
  if (g > s.gold) o.gold = Math.ceil(g - s.gold); if (st > s.stone) o.stone = Math.ceil(st - s.stone); if (n.sugar && !s.free && n.sugar > s.sugar) o.sugar = Math.ceil(n.sugar - s.sugar); if (pt > s.part) o.part = Math.ceil(pt - s.part); if (n.ants && s.idle < n.ants) o.ants = n.ants - s.idle; return Object.keys(o).length ? o : null;
}
/** 단계(장)별로 어디까지 왔는지. 아직 먼 것은 이름을 숨긴다 */
export const place = (p, s) => { const L = QUESTS.map((q, i) => i).filter(i => avail(QUESTS[i], s)); return { n: L.filter(i => i < p.i).length + 1, all: L.length }; };
export const journey = (p, s) => CHAPS.map((c, i) => ({ n: c[0], area: c[1], q: QUESTS.map((q, k) => ({ q, k })).filter(o => o.q.ch === i && avail(o.q, s)).map(({ q, k }) => ({ id: q.id, t: k <= p.i + 1 || p.end ? q.t : '???', st: p.end || k < p.i ? 'done' : k === p.i ? 'now' : 'lock', open: q.open })) }));
