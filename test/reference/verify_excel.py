"""Checks downloaded workbooks against the Tanzil files: python test/reference/verify_excel.py file.xlsx ... (needs openpyxl)
Every verse must be the exact source text, counts must add up, and letter counts are redone from the text."""
import os, re, sys, zipfile
from openpyxl import load_workbook
from urllib.parse import parse_qs, urlsplit
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_classes, verify_pairs, verify_roots
UTHMANI, ROOTS = verify_roots.load()
CLASSES, JOINED = verify_classes.load(), verify_pairs.uthmani_words()
SORTS = {'الاسم من ': 'noun', 'الحرف من ': 'particle', 'الفعل من ': 'all', 'الفعل الماضي من ': 'past', 'الفعل المضارع من ': 'present', 'فعل الأمر من ': 'command'}
def root_term(name):
    """root, or a sort of verify_classes.py, for a name such as: الفعل الماضي من الجذر «علم»"""
    m = re.match('(.*?)الجذر «', name)
    return m and (SORTS.get(m[1]) if m[1] else 'root')
# A sort after the word itself, such as: «ما» حرفًا
AFTER = {'اسمًا': 'noun', 'فعلًا ماضيًا': 'past', 'فعلًا مضارعًا': 'present', 'فعل أمر': 'command', 'فعلًا': 'all', 'حرفًا': 'particle'}
def word_sort(name):
    m = re.match('(?:كلمة )?«[^»]+» (%s)' % '|'.join(AFTER), name)
    return m and AFTER[m[1]]
# The person, gender and number in brackets after a term, such as: الفعل المضارع من الجذر «علم» (للمتكلم، جمع)
FEATURES = {'للمتكلم': '1', 'للمخاطب': '2', 'للغائب': '3', 'مذكر': 'M', 'مؤنث': 'F', 'مفرد': 'S', 'مثنى': 'D', 'جمع': 'P'}
def feature_of(name):
    m = re.search('» [^«:]*?\\(([^()]+)\\)', name)
    return ''.join(FEATURES[x] for x in m[1].split('، ')) if m else ''
feature_mark = lambda name: '/' + feature_of(name) if feature_of(name) else ''
def word_filter(name):
    """The sort and the person, gender and number of a word, such as «جنتان» اسمًا (مثنى), or None for a word without them."""
    return (word_sort(name) or '', feature_of(name)) if re.match('(?:كلمة )?«', name) and (word_sort(name) or feature_of(name)) else None
def lemma_term(name):
    """The term of verify_pairs.py for a lemma, alone or of one sort, from a name such as: المدخل «قَالَ» فعلًا مضارعًا"""
    m = re.match('المدخل «([^»]+)»(?: (%s))?' % '|'.join(AFTER), name)
    return m and 'lemma%s%s:%s' % ('.' + AFTER[m[2]] if m[2] else '', feature_mark(name), m[1])
def sorted_word(name):
    """For every verse, how many words of this spelling are of the sort, and of the person, gender and number."""
    found, (sort, feature) = verify_classes.find(re.search('«(.+?)»', name)[1], CLASSES, JOINED), word_filter(name)
    return {p: n for p, x in found.items() if (n := sum(verify_classes.is_a(held, sort, feature) for held in x))}
def root_places(name):
    """Every (surah, verse, word of the Uthmani verse) of a root, or of its words of one sort, or of one person, gender and number."""
    root, term, feature = re.search('«(.+?)»', name)[1], root_term(name), feature_of(name)
    if term == 'root' and not feature: return ROOTS[root]
    return {(s, a, w) for s, a, w in ROOTS[root] if any(verify_classes.is_a(CLASSES[s, a][k][1], '' if term == 'root' else term, feature) for k in JOINED[s, a][w - 1])}
sys.stdout.reconfigure(encoding='utf-8')
MEDINAN = {2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 76, 98, 99, 110} | set(range(57, 67))
def read(kind):
    out, notice = {}, []
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quran-%s.txt' % kind), encoding='utf-8'):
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
    if name[0] != '«' and not root_term(name):
        c = LETTER[name]; forms = {'ا': 'اأإآ', 'و': 'وؤ'}.get(c, c) if facts['الهمزة'].startswith('مضمومة') else c
        return sum(t.count(x) for t in texts for x in forms)
    if root_term(name): return sum(x[0] == surah for x in root_places(name))
    if word_filter(name): return sum(n for (s, _), n in sorted_word(name).items() if s == surah)
    q, n = name.strip('«»').split(), 0
    for t in texts:
        w = [re.sub('[^ء-غف-ي]', '', x) for x in t.split()]
        for i in range(len(w) - len(q) + 1):
            n += w[i:i + len(q)] == q if 'جزءًا من كلمة' not in facts['المقارنة مع'] else q[0] in w[i]
    return n
def pair_checks(wb, facts, rows, surahs):
    """Two terms or more in one verse: every verse, and the number of matches of each term shown, worked out again by verify_pairs.py.
    The columns name the terms shown, in order, one in place of the first after أو. A term that must not be in the verse is named after بدون."""
    heads = [c.value for c in wb['الآيات'][1]]
    sides = ['المطابقة' + h[len('عدد المرات'):] for h in heads if h and h.startswith('عدد المرات، ')]
    sides += [k for k in facts if k and k.startswith('المطابقة، بدون ')]
    terms = []
    for k in sides:
        name, sign = k[len('المطابقة، '):], '' if not terms else '+'
        for word, mark in (('أو ', '|'), ('بدون ', '-')):
            if name.startswith(word): name, sign = name[len(word):], mark
        terms.append((sign, lemma_term(name) or (root_term(name) + feature_mark(name) + ':' if root_term(name) else 'w' + word_filter(name)[0] + feature_mark(name) + ':' if word_filter(name) else 'part:' if facts[k].startswith('جزء') else '') + re.search('«(.+)»', name)[1]))
    shown = [t for sign, t in terms if sign != '-']
    chosen, juz = {s[0] for s in surahs}, re.search(r'الجزء (\d+)', facts['النطاق'])
    bas, want = facts['البسملة في أوائل السور'].startswith('معروضة'), []
    # The order and the distance, as the workbook states them in words
    rule = facts['طريقة العد']
    order = 'first' if 'الأولى قبل الثانية' in rule else 'second' if 'الثانية قبل الأولى' in rule else ''
    far = re.search(r'بينهما (كلمة واحدة|كلمتان|(\d+) كلم)', rule)
    gap = 0 if 'متجاورتان' in rule else None if not far else int(far[2]) if far[2] else 1 if far[1] == 'كلمة واحدة' else 2
    assert 'الكلمتان' not in rule or ('بأي ترتيب' in rule) == (not order), rule
    for s, a, j, words in verify_pairs.load():
        both = verify_pairs.combine(terms, words, order, gap)
        # Two terms joined by و keep only the places that meet the order and the distance. Otherwise every place of a term shown is counted
        counts = [len(x) for x in both] if both and len(terms) == 2 and terms[1][0] == '+' else [len(verify_pairs.spots(t, words)) for t in shown]
        if both and s in chosen and (a or bas) and (not juz or j == int(juz[1])): want.append((s, a or 'البسملة', *counts))
    text, columns = 3 + 2 * len(shown), range(3, 3 + 2 * len(shown), 2)
    checks = {
        'every verse with both, and its two counts': [(r[0], r[2], *(r[k] for k in columns)) for r in rows] == want,
        'matched words are in the verse': all((len(r[k + 1].split('، ')) == r[k] if r[k] else not r[k + 1]) and all(w in r[text] for w in (r[k + 1] or '').split('، ') if w) for r in rows for k in columns),
        'headers name the terms': heads[3:text] == [h + k[len('المطابقة'):] for k in sides[:len(shown)] for h in ('عدد المرات', 'الكلمات المطابقة')],
    }
    for i, t in enumerate(shown, 1):
        if ':' in t and t[0] != 'w' and not t.startswith('part:'):
            words = list(wb['الكلمات %d' % i].iter_rows(min_row=2, values_only=True))
            checks['word sheet %d adds up' % i] = sum(w[1] for w in words) == sum(r[2 * i + 1] for r in rows)
    return checks
bad = 0
for path in sys.argv[1:]:
    assert zipfile.ZipFile(path).testzip() is None
    wb = load_workbook(path); verses, per, about = (wb[n] for n in ('الآيات', 'السور', 'عن النتيجة'))
    facts = {r[0]: r[1] for r in about.iter_rows(values_only=True)}
    source, notice = read('simple' if facts['الرسم'] == 'الإملائي' else 'uthmani')
    rows, surahs = list(verses.iter_rows(min_row=2, values_only=True)), list(per.iter_rows(min_row=2, values_only=True))
    total, count = sum(r[3] for r in rows), sum(1 for r in rows if r[2] != 'البسملة')
    pair = 'طريقة العد' in facts
    # Neither the terms nor the distance between them are numbers of the result
    said = re.sub('بينهما [^،]*? على الأكثر', '', re.sub('«.*?»', '', facts['النتيجة']))
    for one, n in (('مرة واحدة', '1'), ('مرتان', '2'), ('آية واحدة', '1'), ('آيتين', '2')): said = said.replace(one, n)
    numbers = [int(x.replace(',', '')) for x in re.findall(r'[\d,]*\d', said)]
    checks = {
        'text is verbatim': all(source[r[0], r[2]] == r[-1] for r in rows),
        'no verse twice, in order': [(r[0], 0 if r[2] == 'البسملة' else r[2]) for r in rows] == sorted({(r[0], 0 if r[2] == 'البسملة' else r[2]) for r in rows}),
        'totals match the page': numbers[:1] == [count] if pair else numbers == [total, count],
        'surah sheet adds up': all(sum(1 for r in rows if r[0] == s[0] and r[2] != 'البسملة') == s[3] for s in surahs) and sum(s[3] for s in surahs) == count if pair else all(sum(r[3] for r in rows if r[0] == s[0]) == s[3] and sum(1 for r in rows if r[0] == s[0] and r[2] != 'البسملة') == s[6] for s in surahs) and sum(s[3] for s in surahs) == total,
        'shares': all(abs((s[5] or 0) - (s[3] / s[4] if s[4] else 0)) < 1e-12 for s in surahs),
        'makki or madani': all((s[2] == 'مدنية') == (s[0] in MEDINAN) for s in surahs),
        'copyright notice': facts['مصدر نص القرآن الكريم'] == notice,
        'filter buttons on every column': all(wb[n].auto_filter.ref == wb[n].dimensions for n in ('الآيات', 'السور')),
    }
    # Check recorded modes against the link. Read rows in order, even if both terms have the same label.
    query = parse_qs(urlsplit(facts['رابط النتيجة']).fragment)
    modes = {'exact': 'دقيقة بالإملائي', 'uthmani': 'دقيقة بالعثماني', 'flexible': 'مرنة بالإملائي',
             'marked': 'بالحركات المكتوبة', 'vocalized': 'بالتشكيل الكامل'}
    match_rows = [v for k, v in about.iter_rows(values_only=True) if k and k.startswith('المطابقة')]
    for i, key in enumerate(('mode', 'andmode')):
        if key in query:
            checks[key + ' in workbook'] = modes[query[key][0]] in match_rows[i]
    if 'withmode' in query:
        checks['comparison mode'] = facts.get('مطابقة كتابة المقارنة') == modes[query['withmode'][0]]
    if pair: checks.update(pair_checks(wb, facts, rows, surahs))
    if len(rows[0]) == 6:
        checks['matched words are in the verse'] = all(len(r[4].split('، ')) == r[3] and all(w in r[5] for w in r[4].split('، ')) for r in rows)
    if len(surahs[0]) == 10: checks['second side recount'] = all(recount(s[0], per['I1'].value[4:], facts) == s[8] and abs(s[9] - s[8] / s[4]) < 1e-12 for s in surahs)
    root = None if pair else root_term(facts['النتيجة'])
    if root and not pair:
        places = {}
        for a, b, w in sorted(root_places(facts['النتيجة'])): places.setdefault((a, b), []).append(w)
        mine = [r for r in rows if r[2] != 'البسملة']
        checks['root recount'] = all(len(places[r[0], r[2]]) == r[3] for r in mine)
        if len(surahs) == 114 and 'ضمن' not in facts['النطاق'] and 'الجزء' not in facts['النطاق']: checks['root total'] = {(r[0], r[2]) for r in mine} == set(places)
        if facts['الرسم'] == 'العثماني': checks['root words'] = all(r[4] == '، '.join(UTHMANI[r[0], r[2]].split(' ')[w - 1] for w in places[r[0], r[2]]) for r in mine)
        words = list(wb['الكلمات'].iter_rows(min_row=2, values_only=True))
        checks['word sheet adds up'] = sum(w[1] for w in words) == total and len({w[0] for w in words}) == len(words)
        if root in ('all', 'past', 'present', 'command'): checks['forms add up'] = sum(int(x) for x in re.findall(r'\((\d+)\)', facts['الأوزان'].replace(',', ''))) == total
        if root != 'root': checks['the rule is named'] = facts['المطابقة'].startswith(facts['النتيجة'].split(':')[0])
    # A lemma: the count of every verse worked out again from its words, the words it shows, and the rule in the workbook
    lemma = None if pair else lemma_term(facts['النتيجة'])
    if lemma:
        want = {(s, a): n for s, a, _, words in verify_pairs.load() if a and (n := len(verify_pairs.spots(lemma, words)))}
        mine = {(r[0], r[2]): r[3] for r in rows if r[2] != 'البسملة'}
        checks['lemma recount'] = all(want.get(k) == n for k, n in mine.items())
        if len(surahs) == 114 and 'ضمن' not in facts['النطاق'] and 'الجزء' not in facts['النطاق']: checks['lemma total'] = mine == want
        words = list(wb['الكلمات'].iter_rows(min_row=2, values_only=True))
        checks['word sheet adds up'] = sum(w[1] for w in words) == total and len({w[0] for w in words}) == len(words)
        checks['the rule is named'] = facts['المطابقة'].startswith('كل كلمات المدخل المعجمي «%s»' % lemma.split(':')[1] if lemma.startswith('lemma:') else facts['النتيجة'].split(':')[0] + '، كما في مصدر الجذور')
    sort = None if pair else word_filter(facts['النتيجة'])
    if sort:
        sort = sort[0]
        want = sorted_word(facts['النتيجة'])
        checks['sorted words recount'] = {(r[0], r[2]): r[3] for r in rows} == want and len(surahs) == 114
        checks['the sort is named'] = facts['النتيجة'].split('» ')[1].split(':')[0] in facts['المطابقة'] and 'Kais Dukes' in facts['مصدر الجذور']
        if sort in ('all', 'past', 'present', 'command'): checks['forms add up'] = sum(int(x) for x in re.findall(r'\((\d+)\)', facts['الأوزان'].replace(',', ''))) == total
    if root or lemma or 'الجذر' in facts.get('المقارنة مع', '') or pair and ('الجذر' in facts['النتيجة'] or 'المدخل' in facts['النتيجة']): checks['root notice'] = 'Kais Dukes' in facts['مصدر الجذور'] and 'http://corpus.quran.com' in facts['مصدر الجذور']
    m = re.match('حرف الباء', facts['النتيجة'])
    if m: checks['letter recount'] = all(r[-1].count('ب') == r[3] for r in rows) and (len(surahs) < 114 or count == sum(1 for k, t in source.items() if k[1] != 'البسملة' and 'ب' in t))
    if facts['النتيجة'].startswith('حرف الألف') and facts['الهمزة'].startswith('مفصولة'): checks['letter recount'] = all(sum(r[-1].count(c) for c in 'اٱ') == r[3] for r in rows) and total == sum(t.count('ا') + t.count('ٱ') for t in source.values())
    fails = [k for k, ok in checks.items() if not ok]; bad += len(fails)
    print(os.path.basename(path), facts['النتيجة'], '| %d rows, %d surahs, %d checks |' % (len(rows), len(surahs), len(checks)), 'FAILED: ' + ', '.join(fails) if fails else 'ok')
sys.exit(bad > 0)
