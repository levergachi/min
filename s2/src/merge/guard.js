// 광장·게시판 보호(M05): 글 거르기, 이용 약속, 신고 사유. 화면을 모르는 순수 함수만 둔다.
export const RULE_V = 1;
export const RULES = ['서로 존중해요. 욕설과 따돌림은 가려져요.', '이름, 학교, 연락처 같은 개인정보는 적지 않아요.', '링크, 오픈채팅, 리딩방 광고는 올릴 수 없어요.', '사라거나 팔라는 말, 수익을 보장한다는 말은 하지 않아요.', '운영자인 척하지 않아요. 운영자는 비밀번호나 코드를 묻지 않아요.'];
/** 신고 사유. 위험한 것부터 방장 화면 위쪽에 놓인다 */
export const WHYS = [['priv', '개인정보가 있어요'], ['harm', '위험하거나 해로운 내용이에요'], ['fake', '운영자나 다른 사람인 척해요'], ['lead', '리딩방·투자 권유예요'], ['ad', '광고나 링크예요'], ['abuse', '욕설이나 괴롭힘이에요'], ['etc', '그 밖의 이유예요']];
export const whyRank = t => { const i = WHYS.findIndex(w => String(t || '').includes(w[1])); return i < 0 ? WHYS.length : i; };

const KNUM = { 공: 0, 영: 0, 빵: 0, 일: 1, 이: 2, 삼: 3, 사: 4, 오: 5, 육: 6, 륙: 6, 칠: 7, 팔: 8, 구: 9 };
/** 띄어쓰기·기호·보이지 않는 글자를 지운 모양(거르기에만 쓴다. 보여 주는 글은 그대로다) */
const wide = s => String(s || '').replace(/[^ㄱ-ㆎ]+/g, q => q.normalize('NFKC'));   // 낱자(ㅅㅂ)는 그대로 둔다
export const norm = s => wide(s).toLowerCase().replace(/[^0-9a-z가-힣ㄱ-ㅎㅏ-ㅣ]/g, '');
const digits = s => String(s || '').normalize('NFKC').replace(/[공영빵일이삼사오육륙칠팔구]/g, c => KNUM[c]).replace(/[oO]/g, '0').replace(/[^0-9가-힣a-zA-Z]/g, '');
// '사기당하지 않게', '사라는 말은 위험해요' 같은 예방 글은 막지 않는다
const CARE = /조심|주의|속지|사기(예요|에요|입니다|니까|당|래)|마세요|말아|말자|금지|신고|믿지|거짓|가짜|안 ?돼|보장은 ?없|위험해|위험하/;
/** 모집하는 말이 함께 있으면 예방 글로 보지 않는다 */
const LURE = /들어오|들어와|따라오|따라와|문의|입장|드려요|드립니다|유료방|모집|초대/;
// 낱말 경계가 있어야 하는 것은 띄어쓰기를 지우지 않은 글에서 찾는다('실적 다시 발표', '생산라인 추가', '오늘 사라졌어요'는 보통 말이다)
const RUDE = s => /(^|[^가-힣])(시|씨|쒸|씹)[^가-힣a-z0-9]*발(?!점|역|택시|차|행|지|전|표|생|견|목|열|빠|디|매|간|언|사|동|굴|명|달|걸)/.test(s) || /(씨|쒸|씹)발(?!점|역|아|효)/.test(norm(s));
const ORDER = /(지금|당장|오늘|내일|빨리|꼭|무조건)\s*(([가-힣]+\s+){0,2})(당장\s*|무조건\s*|꼭\s*)?(사세요|사라(?=$|[\s!.~]|고)|매수하세요|매수해라|풀매수하세요|풀매수\s*가즈아|몰빵하세요|몰빵해라|파세요|팔아라|매도하세요|매도해라)/;

const T = {
  contact: '연락처나 메신저 아이디는 올릴 수 없어요', link: '링크와 초대 주소는 올릴 수 없어요', person: '학교나 주민번호 같은 개인정보가 들어 있어요', abuse: '거친 말이 들어 있어요. 조금만 부드럽게 바꿔 주세요',
  lead: '리딩방·종목 추천 광고는 올릴 수 없어요', gain: '수익을 보장한다는 글은 올릴 수 없어요', order: '사라거나 팔라는 말은 올릴 수 없어요', fake: '운영자인 척하는 글은 올릴 수 없어요'
};
/** 방장이 더한 막는 말 */
let MORE = []; export const setMore = L => { MORE = (L || []).map(norm).filter(w => w.length > 1); };
/** 올려도 되면 null, 안 되면 { k, t } */
export function check(raw, host = false) {
  const s = String(raw || ''), n = norm(s), d = digits(s), no = k => ({ k, t: T[k] }), care = CARE.test(s) && !LURE.test(n);
  if (/\d{6}[-\s]?[1-4]\d{6}/.test(s.normalize('NFKC')) || /[가-힣]{1,10}(초|중|고|초등학교|중학교|고등학교)\s*\d\s*학년\s*\d+\s*반/.test(s)) return no('person');
  if (/01[016789]\d{7,8}/.test(d) || /[a-z0-9._%+-]+@[a-z0-9-]+\.[a-z]{2,}/i.test(s) || /(카톡|카카오톡|카카오|kakao|텔레그램|텔레|telegram|디스코드|인스타|dm|디엠)(아이디|id|문의|추가|주세요|주시|방으로|방입장|친추|방들어|방초대|:)/.test(n) || /(^|[^가-힣])라인\s*(아이디|id|친추|추가\s*(해|하))/i.test(s)) return no('contact');
  if (/(https?:|www\.|t\.me|discord\.gg|open\.?kakao|bit\.ly|\b[a-z0-9-]{2,}\.(com|net|org|kr|io|me|gg|xyz|shop|link|site|top)\b)/i.test(s) || /오픈채팅|오픈톡방|닷컴/.test(n)) return no('link');
  if (RUDE(s) || /ㅅㅂ|ㅆㅂ|병신|ㅂㅅ(?![가-힣])|개새끼|개세끼|지랄|좆|존나|썅|느금|니애미|애미없|엠창|닥쳐|뒤져라|죽어버려|fuck|bitch/.test(n)) return no('abuse');
  if (!host && MORE.some(w => n.includes(w))) return { k: 'more', t: '방장이 막아 둔 말이 들어 있어요' };
  if (!host && /(운영자|방장|관리자|레버가치|운영진)\s*(입니다|이에요|예요|인데요|임다|공식\s*계정|이다(?=$|[\s!.~])|직접)/.test(s) && !care) return no('fake');
  if (!care && /리딩방|리딩해|무료리딩|유료방|vip방|체험방|급등주추천|종목추천해|종목픽(드|공유|방|받)|픽공유|따라만사|따라오세요/.test(n)) return no('lead');
  if (!care && /(수익|원금|이익)(을|은|이)?(100|백)?(퍼센트|%|프로)?보장|확정수익|무조건(오른|오릅|올라|상한가|수익|벌)|손실(은|이)?(0|제로)|월\d+(프로|퍼)?수익/.test(n)) return no('gain');
  if (!care && ORDER.test(s)) return no('order');
  return null;
}
/** 이름: 운영자로 보이는 이름과 거친 말을 막는다 */
export function checkNick(raw, host = false) { const n = norm(raw); if (!host && /운영자|운영진|방장|관리자|레버가치|admin|gm공식/.test(n)) return { k: 'fake', t: '운영자로 보이는 이름은 쓸 수 없어요' }; const c = check(raw, true); return c && ['abuse', 'link', 'contact'].includes(c.k) ? c : null; }
/** 같은 글 되풀이(24시간) */
export function dup(list, text, now) { const n = norm(text).replace(/(.)\1{2,}/g, '$1$1'); if (n.length < 6) return false; return (list || []).some(q => now - q.t < 864e5 && q.n === n); }
export const remember = (list, text, now) => [...(list || []).filter(q => now - q.t < 864e5).slice(-19), { n: norm(text).replace(/(.)\1{2,}/g, '$1$1').slice(0, 80), t: now }];
/** 제재 단계: 경고 → 1시간 → 24시간 → 7일 */
export const STEPS = [['경고', 0], ['1시간', 36e5], ['24시간', 864e5], ['7일', 6048e5]];
/** 가린 글 목록(방장이 서버에 적는다). 오래된 것부터 버리고 200개까지 */
export const hideAdd = (h, id, now) => Object.fromEntries([...Object.entries(h || {}).filter(q => q[0] !== id), [id, now]].sort((a, b) => a[1] - b[1]).slice(-200));
