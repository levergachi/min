// 시세·뉴스·봇 이야기 파일이 있는 곳. 미리보기(/s2/)는 본편이 한 시간마다 새로 받는 파일을 함께 읽는다
export const OWN = n => new URL((import.meta.url.includes('/s2/') ? '../../../ant2/data/' : '../../data/') + n, import.meta.url).href;
