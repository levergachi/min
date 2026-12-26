// merge.html 에서 시작해 게임이 읽는 파일을 끝까지 따라가 ant2/sw.js 의 저장 목록을 만든다.
// node tools/ant2_sw_list.mjs          → sw.js 를 고쳐 쓴다(CACHE_V 도 main.js 의 ?v= 에 맞춘다)
// import { graph } from ...            → 시험에서 목록이 맞는지 본다
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), rd = f => readFileSync(join(ROOT, 'ant2', f), 'utf8');
/** 따라간 결과: ant2/ 를 기준으로 한 주소들(?v= 포함) */
export function graph() {
  const seen = new Set(), files = new Map(), go = (ref, from) => {
    if (/^(https?:|data:|#|\/)/.test(ref)) return; const u = posix.normalize(posix.join(posix.dirname(from), ref)), f = u.split('?')[0]; if (seen.has(u)) return;
    if (!existsSync(join(ROOT, 'ant2', f))) throw new Error('없는 파일 ' + u + ' ← ' + from); seen.add(u); files.set(f, [...(files.get(f) || []), u]);
    if (/\.m?js$/.test(f)) { const s = rd(f).replace(/^\s*\/\/.*$/gm, ''); for (const m of s.matchAll(/(?:^|[;\n}])\s*(?:import|export)\s*(?:[\w$*{][^'"`;]*?\bfrom\s*)?['"]([^'"]+)['"]/g)) go(m[1], f); for (const m of s.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)) go(m[1], f); for (const m of s.matchAll(/new URL\(\s*['"]([^'"]+\.(?:css|js(?!on)|png)[^'"]*)['"]\s*,\s*import\.meta\.url/g)) go(m[1], f); for (const m of s.matchAll(/\.href\s*=\s*['"]((?:css|icons)\/[^'"]+)['"]/g)) go(m[1], 'merge.html'); }
    if (/\.css$/.test(f)) for (const m of rd(f).matchAll(/@import\s+(?:url\()?['"]?([^'")]+)|url\(['"]?([^'")]+)/g)) go(m[1] || m[2], f);
    if (/\.webmanifest$/.test(f)) for (const i of JSON.parse(rd(f)).icons) go(i.src, f);
  };
  for (const m of rd('merge.html').matchAll(/<(?:script|link|img)\b[^>]*?\b(?:src|href)="([^"]+)"/g)) go(m[1], 'merge.html');
  return { list: [...seen].sort(), twice: [...files].filter(([, v]) => v.length > 1).map(([, v]) => v) };
}
export const tagOf = () => rd('merge.html').match(/main\.js\?v=([\w.-]+)/)[1];
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { list, twice } = graph(), s = rd('sw.js'), n = s.replace(/const CACHE_V = '[^']*'/, "const CACHE_V = '" + tagOf() + "'").replace(/\/\* 목록 시작 \*\/[\s\S]*?\/\* 목록 끝 \*\//, '/* 목록 시작 */\nconst LIST = [\n' + list.map(f => "  '" + f + "'").join(',\n') + '\n];\n/* 목록 끝 */');
  writeFileSync(join(ROOT, 'ant2', 'sw.js'), n); console.log(tagOf(), list.length + '개', twice.length ? '두 이름으로 읽히는 파일: ' + JSON.stringify(twice) : '');
}
