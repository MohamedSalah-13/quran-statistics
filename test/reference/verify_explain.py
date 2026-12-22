"""The numbers behind a result, for the window that explains it, counted from the source files without the page's code.
Usage: python -I test/reference/verify_explain.py "word=الله&juz=30" "letter=ا&text=uthmani" ...
For each link: the count of its whole, the verses of theirs, the part of the count in the opening basmalas, and the surahs of the scope.
Two words together count verses, and a phrase is more than one word, so neither has a share of the words. The first line is the version in METHODOLOGY.ar.md."""
import os, re, sys
from urllib.parse import parse_qs
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_lemmas, verify_pairs as pairs
sys.stdout.reconfigure(encoding='utf-8')
APART = {'ء': 'ءأإآؤئ'}

def scope(q):
    """Whether a verse, or a basmala, given as (surah, verse, juz), is in the scope of the link."""
    runs = [[int(x) for x in r.split('-')] for r in q['surah'].split('.')] if 'surah' in q else [[1, 114]]
    return lambda s, j: (any(r[0] <= s <= r[-1] for r in runs) and ('juz' not in q or j == int(q['juz']))
                         and ('place' not in q or (s in filters.MEDINAN) == (q['place'] == 'madani')))

def term(q, name, how):
    """The term as verify_pairs.py reads it."""
    sort, text = q.get(how + 'verb') or q.get(how + 'type'), q[name]
    assert not (sort and q.get(how + 'match') == 'part'), 'a part of a word with a sort is not read here'
    # The person, gender and number go after /, such as present/1P
    feature = ''.join(codes[q[how + k]] for k, codes in pairs.FEATURES.items() if q.get(how + k) in codes)
    mark = '/' + feature if feature else ''
    # A lemma is the one that the page chooses for the written word
    if q.get(how + 'match') == 'lemma': return 'lemma%s%s:%s' % ('.' + sort if sort else '', mark, verify_lemmas.lemma_of(text))
    root = q.get(how + 'match') == 'root' or re.fullmatch(r'\S( \S){2,3}', text)
    if root: return (sort or 'root') + mark + ':' + text.replace(' ', '')
    return ('w%s%s:' % (sort or '', mark) if sort or feature else 'part:' if q.get(how + 'match') == 'part' else '') + text

def answer(link, verses):
    q = {k: v[0] for k, v in parse_qs(link).items()}
    inside, basmala, text = scope(q), q.get('basmala') == '1', q.get('text', 'simple')
    if 'word' in q:
        rows = [r for r in verses if inside(r[0], r[2])]
        if 'and' in q:
            # The second term is and=, then and3= and so on, each with its join after op=: or for one in place of the first, not for one not in the verse
            names = ['and'] + ['and%d' % n for n in range(3, 6) if 'and%d' % n in q]
            terms = [('', term(q, 'word', ''))] + [({'or': '|', 'not': '-'}.get(q.get(k + 'op'), '+'), term(q, k, k)) for k in names]
            found = [(r[1], 1 if pairs.combine(terms, r[3], q.get('order', ''), int(q['gap']) if 'gap' in q else None) else 0, 0) for r in rows]
        else: found = [(r[1], len(pairs.spots(term(q, 'word', ''), r[3])), len(r[3])) for r in rows]
    else:
        letter, found, rows = q.get('letter', 'ب'), [], []
        forms = (APART if q.get('hamza') == 'apart' else filters.FORMS).get(letter, letter)
        for s, a, j, t in filters.rows(text):
            if not inside(s, j): continue
            if text == 'uthmani': t = filters.KEEP.sub('#', t).replace('ى', 'ي').replace('#', 'ى').replace('ٱ', 'ا').replace('ٔ', 'ء')
            rows.append((s,)); found.append((a, sum(t.count(x) for x in forms), len(re.findall('[ء-غف-ي]', t))))
    mine = [x for x in found if x[0] or basmala]
    hits = '%d of %d' % (sum(bool(n) for a, n, _ in mine if a), sum(1 for x in mine if x[0]))
    surahs = len({r[0] for r in rows})
    if 'and' in q: return 'verses %s | surahs %d' % (hits, surahs)
    shares = '' if ' ' in re.sub(r'^.*:', '', term(q, 'word', '') if 'word' in q else '') else 'count %d of %d | ' % (sum(n for _, n, _ in mine), sum(x[2] for x in mine))
    return shares + 'verses %s | basmala %d | surahs %d' % (hits, sum(n for a, n, _ in mine if not a), surahs)

if __name__ == '__main__':
    with open(os.path.join(here, '..', '..', 'METHODOLOGY.ar.md'), encoding='utf-8') as f: print(re.search(r'^\*\*الإصدار ([\d.]+)\*\*', f.read(), re.M)[1])
    verses = pairs.load()
    for link in sys.argv[1:]: print(link + ' => ' + answer(link, verses))
