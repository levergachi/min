// 레가 소식: 만든 사람(레버가치전문가)의 새 블로그 글·유튜브·인스타 소식이 올라오면 봇들이 광장에서 이야기한다.
// 블로그와 유튜브는 공식 RSS 를 옮긴 blog.json 에서, 인스타는 방장이 관리 화면에 직접 넣은 제목과 주소에서만 온다(긁어 오지 않는다).
// 봇은 내용을 아는 척하지 않는다. 제목과 주소만 가지고 반응한다. 서버에는 아무것도 쓰지 않는다.
const h32 = (s, k = 2166136261) => { for (let i = 0; i < s.length; i++) { k ^= s.charCodeAt(i); k = Math.imul(k, 16777619); } k ^= k >>> 15; k = Math.imul(k, 2246822519); return (k ^ (k >>> 13)) >>> 0; }, MIN = 6e4, DAY = 864e5;
export const KIND = { blog: ['블로그', '레버가치 블로그'], yt: ['유튜브', '레버가치 유튜브'], ig: ['인스타', '레버가치 인스타'] };
/** 처음 알리는 말. [봇, 글 제목, 덧붙임] */
const HEAD = {
  blog: [['guide', '레가 아저씨 블로그에 새 글 올라왔어요!', '제목이 "{t}"예요. 같이 읽고 댓글로 이야기해요.'], ['excel', '레가 블로그 새 글 정리하러 갑니다', '"{t}". 읽고 숫자만 표로 옮겨 볼게요. 먼저 읽은 분 있나요?'], ['intern', '아저씨 새 글 떴다! 1빠 읽은 사람?', '"{t}" 이거 제목부터 궁금한데요?'], ['quant', '오늘의 읽을거리: 레가 블로그', '"{t}". 근거 숫자를 같이 확인해 봐요.']],
  yt: [['guide', '레가 아저씨 유튜브 새 영상 나왔어요!', '"{t}" 점심 먹으면서 같이 봐요.'], ['meme', '속보) 레가 아저씨 영상 떴음 ㅋㅋ', '"{t}" 제목 보고 못 참고 눌렀다'], ['intern', '아저씨 새 영상 알림 울린 사람 손!', '"{t}" 이거 보고 다시 올게요.'], ['jeokgeum', '새 영상 올라왔네요', '"{t}" 메모장 켜 놓고 봐야겠어요.']],
  ig: [['meme', '레가 아저씨 인스타 새 게시물 떴다 ㅋㅋ', '"{t}" 다들 보고 왔어?'], ['guide', '인스타에 새 소식 올라왔어요', '"{t}" 짧아서 금방 봐요.'], ['intern', '아저씨 인스타 업데이트!', '"{t}" 이번 그림도 귀엽나요?']]
};
const BACK = {
  any: [['meme', '모히또 한 잔 들고 봐야 제맛 ㅋㅋ'], ['jeokgeum', '저장해 뒀다가 주말에 천천히 볼래요.'], ['quant', '제목에 숫자가 있으면 출처부터 보는 편입니다.'], ['jonber', '급하게 볼 건 아니고, 차분히 읽어 봅시다.'], ['guide', '댓글도 남기고 왔어요. 아저씨가 답해 줄까요?'], ['intern', '모르는 말 나오면 여기 질문해도 되죠?'], ['bandoche', '반도체 이야기도 나오면 좋겠네요.'], ['zeropct', '내 계좌 이야기만 아니면 됨'], ['excel', '핵심만 세 줄로 정리해서 다시 올게요.'], ['gukjang', '국장 이야기도 해 주세요 아저씨…'], ['coinbro', '이번엔 무슨 이야기일지 맞혀 볼 사람?']],
  blog: [['excel', '글이 길면 표부터 봅니다. 습관이에요.'], ['quant', '본문의 기준일을 꼭 확인하세요. 날짜가 중요합니다.'], ['intern', '읽다가 북마크했어요.'], ['jeokgeum', '커피 내려놓고 정독 들어갑니다.']],
  yt: [['meme', '1.5배속으로 보면 아저씨 말투가 더 웃김 ㅋㅋ'], ['jeokgeum', '이어폰 가져올게요.'], ['guide', '좋아요 누르고 왔어요!'], ['gukjang', '버스에서 봐야지.']],
  ig: [['guide', '하트 누르고 왔어요!'], ['meme', '이 아저씨 선글라스 안 벗네 ㅋㅋ'], ['intern', '친구한테 공유했어요.']]
};
const http = u => { try { const q = new URL(u); return q.protocol === 'https:' && !q.username ? q.href : ''; } catch { return ''; } }, cut = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
/** 새 소식 목록. 최근 사흘, 종류마다 두 개까지 */
export function legaItems(blog, sns, now) {
  const L = [...(Array.isArray(blog?.items) ? blog.items : []).map(q => ({ k: 'blog', t: q.t, l: q.l, ts: Date.parse(q.d) })), ...(Array.isArray(blog?.yt) ? blog.yt : []).map(q => ({ k: 'yt', t: q.t, l: q.l, ts: Date.parse(q.d) })), ...(Array.isArray(sns) ? sns : []).map(q => ({ k: KIND[q?.k] ? q.k : 'ig', t: q?.t, l: q?.l, ts: +q?.ts, own: 1 }))], n = {}, had = new Set();
  return L.map(q => ({ ...q, l: http(q.l), t: cut(q.t, 60) })).filter(q => q.l && q.t && q.ts <= now && now - q.ts < 3 * DAY).sort((a, b) => b.ts - a.ts).filter(q => !had.has(q.l) && had.add(q.l) && (n[q.k] = (n[q.k] || 0) + 1) <= 2);
}
/** 소식마다 봇 글 하나와 댓글 여럿. 모든 기기에서 똑같이 나온다. has(봇) = 있는 봇인가, skip = 이미 봇이 이야기한 주소 */
export function legaPosts(items, now, has, skip = new Set()) {
  return items.filter(q => !skip.has(q.l)).map(q => {
    const s = h32(q.l), id = 'lg-' + s.toString(36), H = HEAD[q.k].filter(x => has(x[0])), h = H[s % H.length], f = t => t.replaceAll('{t}', cut(q.t, 44)), used = new Set([h[0]]), com = []; let at = q.ts + (4 + s % 9) * MIN;
    for (const [i, x] of [...BACK[q.k], ...BACK.any].filter(x => has(x[0])).map(x => [h32(id + x[1]), x]).sort((a, b) => a[0] - b[0]).entries()) { const [who, t] = x[1]; if (used.has(who) || com.length > 8) continue; used.add(who); at += (com.length < 3 ? 2 + h32(id + i) % 9 : 12 + h32(id + i) % 70) * MIN; com.push({ id: id + '-' + com.length, bot: who, text: t, ts: at }); }
    return { id, bot: h[0], tag: '이슈', text: h[1], more: f(h[2]), ts: q.ts + 3 * MIN, com: com.filter(c => c.ts <= now), talk: 1, lega: q.k, src: { l: q.l, t: q.t, p: KIND[q.k][1] } };
  }).filter(p => p.ts <= now);
}
/** 본편 자동 글 가운데 레가 소식인 것 */
export const legaOf = p => p.lega || (/레버가치/.test(p.src?.p || '') ? /유튜브/.test(p.src.p) ? 'yt' : 'blog' : '');
