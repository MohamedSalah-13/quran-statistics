"""Counts words straight from the Tanzil simple text, independently of the page's code.
Usage: python -I test/reference/verify_words.py "word" "another" ...   (verses and the opening basmala of each surah apart)"""
import sys, re, os
here = os.path.dirname(os.path.abspath(__file__))
rows = []
for l in open(os.path.join(here, '..', '..', 'source-text', 'quran-simple.txt'), encoding='utf-8'):
    p = l.rstrip('\n').split('|')
    if len(p) == 3 and p[0].isdigit():
        w = [re.sub('[^ء-غف-ي]', '', x) for x in p[2].split()]
        if p[1] == '1' and p[0] not in ('1', '9'): w = w[4:]
        rows.append((int(p[0]), w))
fold = lambda t: t.translate(str.maketrans('أإآؤئىة', 'اااويىه'.replace('ى', 'ي')))
out = []
for q in sys.argv[1:]:
    q = q.split(); n = len(q); res = []
    for f in (lambda t: t, fold):
        qq = [f(x) for x in q]; whole = part = wv = pv = 0; per = [0] * 115
        for s, w in rows:
            w = [f(x) for x in w]; a = b = 0
            for i in range(len(w) - n + 1):
                g = w[i:i + n]
                a += g == qq
                b += (qq[0] in g[0]) if n == 1 else (g[0].endswith(qq[0]) and g[1:-1] == qq[1:-1] and g[-1].startswith(qq[-1]))
            whole += a; part += b; wv += a > 0; pv += b > 0; per[s] += a
        h = 0
        for x in per[1:]: h = (h * 31 + x) % 1000000007
        res.append('whole %d/%d part %d/%d #%d' % (whole, wv, part, pv, h))
    out.append('%s: exact %s | folded %s' % (' '.join(q), *res))
out.append('words %d' % sum(len(w) for _, w in rows))
sys.stdout.buffer.write('\n'.join(out).encode('utf-8'))
