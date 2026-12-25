// 모의투자 종목 목록(ant2/src/merge/universe.js)을 수집기가 읽을 수 있게 뽑는다: [[게임 코드, 한국이면 1]]
import { UNI } from '../ant2/src/merge/universe.js';
process.stdout.write(JSON.stringify(UNI.map(u => [u.s, u.m === 'KR' ? 1 : 0])));
