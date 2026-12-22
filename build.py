# 把网站合成一个可双击打开的 HTML 文件：python3 build.py
import base64,pathlib
d=pathlib.Path(__file__).parent; r=lambda n:(d/n).read_text()
img='data:image/jpeg;base64,'+base64.b64encode(b'').decode()
import re
h=re.sub(r'\?v=\w+"','"',r('index.html')).replace('<link rel="stylesheet" href="style.css">','<style>'+r('style.css').replace('campus.jpg',img)+'</style>')
for n in ('data','filter','app'): h=h.replace(f'<script defer src="{n}.js"></script>','')
h=h.replace('</body>','<script>'+'\n'.join(r(n+'.js') for n in ('data','filter','app'))+'</script></body>')
(d/'奖学金雷达_单文件版.html').write_text(h)
