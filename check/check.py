"""每周检查 data.js 里的官方网页有没有变化。
只记录每行文字的指纹，不保存网页原文。有变化时写出 check/report.md。
只用标准库。本机试跑：python3 check/check.py"""
import concurrent.futures as cf, datetime, hashlib, html, json, pathlib, re, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
STATE, REPORT = ROOT/'check/state.json', ROOT/'check/report.md'
JST = datetime.timezone(datetime.timedelta(hours=9))
# 会定期贴出新募集的汇总页面
EXTRA = {
 '筑波大学 留学生奖学金一览': 'https://www.tsukuba.ac.jp/campuslife/support-international/scholarships/individual/',
 '東京大学 留学生民间奖学金一览': 'https://www.u-tokyo.ac.jp/en/prospective-students/privateorg.html',
 '東京大学 独自奖学金一览': 'https://www.u-tokyo.ac.jp/ja/students/welfare/h02_04.html',
 '東京大学 直接应募奖学金一览': 'https://www.u-tokyo.ac.jp/ja/students/welfare/scholarships_direct.html',
 '電気通信大学 留学生通知': 'https://www.fedu.uec.ac.jp/current/news/',
}
KEY = re.compile(r'募集|奨学|締切|締め切|期限|期間|年度|応募|出願|月額|万円|scholarship|deadline|application|20\d\d', re.I)

def entries():
    s = (ROOT/'data.js').read_text(encoding='utf-8')
    const = {}
    def value(expr):
        out = ''
        for part in re.findall(r"'[^']*'|\"[^\"]*\"|ut\(\d+\)|\w+", expr):
            if part[0] in '\'"': out += part[1:-1]
            elif part.startswith('ut('): out += f'https://www.u-tokyo.ac.jp/content/{part[3:-1]}.pdf'
            else: out += const[part]
        return out
    for line in s.splitlines():
        if line.startswith('const '):
            for k, v in re.findall(r"(\w+)=((?:'https[^']*'|\w+\+'[^']*'))", line): const[k] = value(v)
    rows = [l for l in s.splitlines() if l.startswith('{id:')]
    res = []
    for l in rows:
        name = re.search(r"name:(['\"])(.*?)\1", l)[2]
        url = re.search(r",url:((?:'[^']*'|\"[^\"]*\"|ut\(\d+\)|\w+)(?:\+'[^']*')?)", l)[1]
        d = re.search(r"[,{]date:['\"]([\d-]+)", l)
        res.append((name, value(url), d and d[1]))
    assert rows and len(res) == len(rows)
    return res

def fetch(url):
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (weekly page change check)'})
        with urllib.request.urlopen(req, timeout=25) as r:
            body, kind = r.read(20_000_000), r.headers.get('Content-Type', '')
    except Exception as e:
        return url, None, type(e).__name__
    if body[:5] == b'%PDF-': return url, [('PDF 文件已更换', hashlib.sha1(body).hexdigest()[:12])], None
    m = re.search(r'charset=([\w-]+)', kind + body[:3000].decode('latin-1'), re.I)
    try: t = body.decode(m[1] if m else 'utf-8', 'replace')
    except LookupError: t = body.decode('utf-8', 'replace')
    t = re.sub(r'(?s)<(script|style|noscript).*?</\1>|<!--.*?-->', ' ', t)
    lines = {re.sub(r'\s+', ' ', x).strip() for x in html.unescape(re.sub(r'<[^>]+>', '\n', t)).splitlines()}
    return url, [(x, hashlib.sha1(x.encode()).hexdigest()[:12]) for x in sorted(lines) if len(x) > 3 and KEY.search(x)], None

def main():
    today = datetime.datetime.now(JST).date().isoformat()
    old = json.loads(STATE.read_text()) if STATE.exists() else {}
    pages, last = old.get('pages', {}), old.get('checked', today)
    rows, names = entries(), {}
    for n, u, _ in rows: names.setdefault(u, []).append(n)
    for n, u in EXTRA.items(): names.setdefault(u, []).append(n)
    changed, broken, new = [], [], {}
    with cf.ThreadPoolExecutor(8) as ex:
        for url, lines, err in ex.map(fetch, names):
            prev = pages.get(url)
            if err:
                fails = (prev or {}).get('fails', 0) + 1
                new[url] = {**(prev or {}), 'fails': fails}
                if fails == 2: broken.append((url, err))   # 连续两周打不开才提醒一次
                continue
            new[url] = {'h': [h for _, h in lines]}
            if prev and 'h' in prev:
                add = [t for t, h in lines if h not in set(prev['h'])]
                if add: changed.append((url, add))
    ended = [(n, d) for n, _, d in rows if d and last <= d < today]
    out = []
    if changed:
        out.append('## 官网有变化\n')
        for u, add in changed:
            who = names[u]; label = '、'.join(who[:3]) + (f' 等 {len(who)} 项' if len(who) > 3 else '')
            out.append(f'- [ ] **{label}**\n  {u}')
            out += ['  - `' + t[:90].replace('`', "'") + '`' for t in add[:5]]
            if len(add) > 5: out.append(f'  - 另有 {len(add)-5} 处')
    if ended: out += ['\n## 本周刚截止\n'] + [f'- {n}（{d}）' for n, d in ended]
    if broken: out += ['\n## 连续两周打不开\n'] + [f'- {"、".join(names[u][:3])}：{u}（{e}）' for u, e in broken]
    REPORT.unlink(missing_ok=True)
    if out: REPORT.write_text('\n'.join(out) + '\n\n把这条内容发给 Claude 或 ChatGPT，请它读官方原文后更新 data.js。\n', encoding='utf-8')
    STATE.write_text(json.dumps({'checked': today, 'pages': new}, ensure_ascii=False, indent=0, sort_keys=True))
    ok = sum('fails' not in v for v in new.values())
    print(f'奖学金 {len(rows)} 项，网页 {len(new)} 个，打开成功 {ok} 个，有变化 {len(changed)} 个')
    for u, v in new.items():
        if 'fails' in v: print('打不开', u)

main()
