"""index.html의 파일 주소 뒤 ?v= 값을 지금 시각으로 바꿉니다. 올리기(push) 전에 한 번 실행합니다.

    python3 tools/bump.py

브라우저가 예전 파일을 기억하고 있어도 새 파일을 받게 하려는 것입니다.
"""
import os, re, time

path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'index.html')
v = time.strftime('%y%m%d%H%M')
s = open(path, encoding='utf-8').read()
s = re.sub(r'((?:src|href)="(?:js|css)/[^"?]+)(?:\?v=\d+)?"', r'\1?v=%s"' % v, s)
open(path, 'w', encoding='utf-8').write(s)
print('v=' + v)
