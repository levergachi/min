# 배포 전 실행: 내부 모듈 import·index.html 자산 주소에 버전 꼬리표를 붙여 브라우저 캐시(Pages 10분)와 섞이지 않게 한다.
# 사용: python3 tools/stamp.py p2-2
import re, sys, pathlib
v = sys.argv[1]; root = pathlib.Path(__file__).resolve().parent.parent
pat = re.compile(r"""(from\s+'|import\(\s*')(\.{1,2}/[^'?]+\.js)(\?v=[^']*)?'""")
for f in list((root / 'src').glob('*.js')) + list((root / 'shared').glob('*.js')):
    s = f.read_text(); n = pat.sub(lambda m: f"{m.group(1)}{m.group(2)}?v={v}'", s)
    if n != s: f.write_text(n)
h = root / 'index.html'; s = h.read_text()
s = re.sub(r'(css/app\.css|src/app\.js)\?v=[^"]+', lambda m: f'{m.group(1)}?v={v}', s)
h.write_text(s); print('stamped', v)
