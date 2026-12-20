// ant2 밖의 기존 파일이 기준 해시와 같은지 확인 (기존 3D·v2·DB 규칙 보존 증거)
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
const root = resolve(new URL('../..', import.meta.url).pathname);
const lines = readFileSync(new URL('../qa/legacy-baseline.txt', import.meta.url), 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
let bad = 0;
for (const l of lines) {
  const [hash, ...rest] = l.split('  '); const f = rest.join('  ');
  const now = createHash('sha256').update(readFileSync(resolve(root, f))).digest('hex');
  if (now !== hash) { bad++; console.log('CHANGED', f); }
}
console.log(`legacy files checked: ${lines.length}, changed: ${bad}`);
process.exit(bad ? 1 : 0);
