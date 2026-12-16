"""Checks downloaded workbooks against the Tanzil files: python build/verify_excel.py file.xlsx ... (needs openpyxl)
Every verse must be the exact source text, counts must add up, and letter counts are redone from the text."""
import os, re, sys, zipfile
from openpyxl import load_workbook
here = os.path.dirname(os.path.abspath(__file__))
sys.stdout.reconfigure(encoding='utf-8')
MEDINAN = {2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 76, 98, 99, 110} | set(range(57, 67))
def read(kind):
    out, notice = {}, []
    for l in open(os.path.join(here, '..', 'source-text', 'quran-%s.txt' % kind), encoding='utf-8'):
        l = l.rstrip('\n')
        if l.startswith('#'): notice.append(l)
        p = l.split('|')
        if len(p) != 3 or not p[0].isdigit(): continue
        a, b, t = int(p[0]), int(p[1]), p[2]
        if b == 1 and a not in (1, 9): w = t.split(' '); out[a, 'البسملة'] = ' '.join(w[:4]); t = ' '.join(w[4:])
        out[a, b] = t
    return out, '\n'.join(notice)
LETTER = dict(zip('الباء التاء الجيم القاف اللام الميم الواو الألف'.split(), 'ب ت ج ق ل م و ا'.split()))
def recount(surah, name, facts):
    """The compared letter or word in one whole surah, without the opening basmala."""
    source = read('simple' if name[0] == '«' or facts['الرسم'] == 'الإملائي' else 'uthmani')[0]
    texts = [t for (a, b), t in source.items() if a == surah and b != 'البسملة']
    if name[0] != '«':
        c = LETTER[name]; forms = {'ا': 'اأإآ', 'و': 'وؤ'}.get(c, c) if facts['الهمزة'].startswith('مضمومة') else c
        return sum(t.count(x) for t in texts for x in forms)
    q, n = name.strip('«»').split(), 0
    for t in texts:
        w = [re.sub('[^ء-غف-ي]', '', x) for x in t.split()]
        for i in range(len(w) - len(q) + 1):
            n += w[i:i + len(q)] == q if 'جزءًا من كلمة' not in facts['المقارنة مع'] else q[0] in w[i]
    return n
bad = 0
for path in sys.argv[1:]:
    assert zipfile.ZipFile(path).testzip() is None
    wb = load_workbook(path); verses, per, about = (wb[n] for n in ('الآيات', 'السور', 'عن النتيجة'))
    facts = {r[0]: r[1] for r in about.iter_rows(values_only=True)}
    source, notice = read('simple' if facts['الرسم'] == 'الإملائي' else 'uthmani')
    rows, surahs = list(verses.iter_rows(min_row=2, values_only=True)), list(per.iter_rows(min_row=2, values_only=True))
    total, count = sum(r[3] for r in rows), sum(1 for r in rows if r[2] != 'البسملة')
    numbers = [int(x.replace(',', '')) for x in re.findall(r'[\d,]*\d', re.sub('«.*?»', '', facts['النتيجة']))]
    checks = {
        'text is verbatim': all(source[r[0], r[2]] == r[-1] for r in rows),
        'no verse twice, in order': [(r[0], 0 if r[2] == 'البسملة' else r[2]) for r in rows] == sorted({(r[0], 0 if r[2] == 'البسملة' else r[2]) for r in rows}),
        'totals match the page': numbers == [total, count],
        'surah sheet adds up': all(sum(r[3] for r in rows if r[0] == s[0]) == s[3] and sum(1 for r in rows if r[0] == s[0] and r[2] != 'البسملة') == s[6] for s in surahs) and sum(s[3] for s in surahs) == total,
        'shares': all(abs((s[5] or 0) - (s[3] / s[4] if s[4] else 0)) < 1e-12 for s in surahs),
        'makki or madani': all((s[2] == 'مدنية') == (s[0] in MEDINAN) for s in surahs),
        'copyright notice': facts['مصدر نص القرآن الكريم'] == notice,
    }
    if len(rows[0]) == 6:
        checks['matched words are in the verse'] = all(len(r[4].split('، ')) == r[3] and all(w in r[5] for w in r[4].split('، ')) for r in rows)
    if len(surahs[0]) == 10: checks['second side recount'] = all(recount(s[0], per['I1'].value[4:], facts) == s[8] and abs(s[9] - s[8] / s[4]) < 1e-12 for s in surahs)
    m = re.match('حرف الباء', facts['النتيجة'])
    if m: checks['letter recount'] = all(r[-1].count('ب') == r[3] for r in rows) and (len(surahs) < 114 or count == sum(1 for k, t in source.items() if k[1] != 'البسملة' and 'ب' in t))
    if facts['النتيجة'].startswith('حرف الألف') and facts['الهمزة'].startswith('مفصولة'): checks['letter recount'] = all(sum(r[-1].count(c) for c in 'اٱ') == r[3] for r in rows) and total == sum(t.count('ا') + t.count('ٱ') for t in source.values())
    fails = [k for k, ok in checks.items() if not ok]; bad += len(fails)
    print(os.path.basename(path), facts['النتيجة'], '| %d rows, %d surahs, %d checks |' % (len(rows), len(surahs), len(checks)), 'FAILED: ' + ', '.join(fails) if fails else 'ok')
sys.exit(bad > 0)
