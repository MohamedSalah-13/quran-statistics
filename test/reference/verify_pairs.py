"""Verses that contain two terms together, counted from the source files without the page's code.
A term is a whole word or phrase, a part of a word after "part:", a root after "root:", a lemma written with its marks after "lemma:",
or the words of a lemma of one sort after "lemma." and the sort, such as "lemma.present:قَالَ", or the verbs of a root
after "all:", "past:", "present:" or "command:", or its nouns or particles after "noun:" or "particle:". The same with a w in front, such as
"wnoun:", takes a whole word of that spelling in place of a root. After / the person, gender and number that the corpus gives the stem, such as
"present/1P:علم" or "w/D:جنتان": then only the words of a stem that carries them all, and is of the sort if one is given, are left.
The two terms must stand in different words, so one word never counts for both.
A pair may end in @ with an order and a distance, such as "الصلاة+الزكاة@first,1": first for the first term before the second,
second for the other way, then the most words that may stand between the two, counted in the simple text. Either may be left empty.
Then only the places that keep that order and distance with a place of the other term are left in each verse.
More terms, or two joined otherwise, are written with a sign before each term after the first: + for a term that must be in the verse too,
| for a term that may stand in place of the first, and - for a term that must not be in the verse, such as "الصلاة+الزكاة-الحج" or "رحمة|مغفرة".
A verse counts when it has the first term or one in its place, and every + term, in places that share no word, and no - term.
Two terms joined by + alone are the pair above. The marks are the first term and those in its place, then the + terms.
Usage: python -I test/reference/verify_pairs.py "الصلاة" "root:زكو"     the verses of one pair
       python -I test/reference/verify_pairs.py "الصلاة+root:زكو" ...    for each pair: verses in the whole Quran, then checksums over
                                                               the surahs, juz and places, and over every marked word in both texts
       python -I test/reference/verify_pairs.py                          one checksum over every pair of the most frequent roots, then one
                                                               over every root before every root with at most 3 words between"""
import os, re, sys
from collections import Counter, defaultdict
from itertools import combinations
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_press, verify_roots, verify_verbs, verify_classes, verify_lemmas
sys.stdout.reconfigure(encoding='utf-8')
MANY = 60
# The person, gender and number by their names in the links of the page
FEATURES = {'person': {'first': '1', 'second': '2', 'third': '3'}, 'gender': {'masculine': 'M', 'feminine': 'F'}, 'number': {'singular': 'S', 'dual': 'D', 'plural': 'P'}}

def load():
    """Every verse as (surah, verse or 0 for the opening basmala, juz, simple words). A word is [[root, spelling, its stems, its lemmas]]."""
    shown, classes, lemmas = verify_press.load(), verify_classes.load(), verify_lemmas.load()
    for (s, a), both in shown.items():
        for w, (_, held), (_, names) in zip(both[0], classes[(s, a) if a else (1, 1)], lemmas[(s, a) if a else (1, 1)]): w[0].extend([held, names])
    return [(s, a, j, shown[s, a][0]) for s, a, j, _ in filters.rows('simple')]

def spots(term, words):
    """Where the term stands in one verse: the numbers of the words of each match."""
    kind, _, text = term.rpartition(':')
    kind, _, feature = kind.partition('/')
    of = lambda w, sort='': (not sort and not feature) or verify_classes.is_a(w[0][2], sort, feature)
    if kind == 'root': return [{i} for i, w in enumerate(words) if w[0][0] == text and of(w)]
    if kind.split('.')[0] == 'lemma':
        sort = kind[len('lemma.'):]
        return [{i} for i, w in enumerate(words) if text in w[0][3] and of(w, sort)]
    if kind.lstrip('w') in verify_classes.SORTS: return [{i} for i, w in enumerate(words) if w[0][kind[0] == 'w'] == text and of(w, kind.lstrip('w'))]
    if kind == 'w': return [{i} for i, w in enumerate(words) if w[0][1] == text and of(w)]
    if kind == 'part': return [{i} for i, w in enumerate(words) if text in w[0][1] and of(w)]
    q = text.split()
    return [set(range(i, i + len(q))) for i in range(len(words) - len(q) + 1) if [w[0][1] for w in words[i:i + len(q)]] == q]

def before(x, y, gap):
    """Whether the place x ends before the place y begins, with no more than gap words between them."""
    between = min(y) - max(x) - 1
    return between >= 0 and (gap is None or between <= gap)

def together(one, two, words, order='', gap=None):
    """The places of both terms, or nothing if the verse has no two separate places for them. With an order or a distance,
    only the places that keep it with a place of the other term."""
    a, b = spots(one, words), spots(two, words)
    if not order and gap is None: return (a, b) if any(not x & y for x in a for y in b) else None
    fit = [(x, y) for x in a for y in b if (order != 'second' and before(x, y, gap)) or (order != 'first' and before(y, x, gap))]
    return ([x for x in a if any(x is p for p, _ in fit)], [y for y in b if any(y is q for _, q in fit)]) if fit else None

def asked(pair):
    """Terms as written on the command line: each with the sign before it ('' for the first), the order and the distance."""
    terms, _, limit = pair.partition('@')
    order, _, gap = limit.partition(',')
    parts = re.split(r'([+|-])', terms)
    return list(zip([''] + parts[1::2], parts[0::2])), order, int(gap) if gap else None

def apart(groups, used=()):
    """Whether one place can be taken from each group with no two of them sharing a word."""
    if not groups: return True
    return any(not any(p & u for u in used) and apart(groups[1:], used + (p,)) for p in groups[0])

def combine(terms, words, order='', gap=None):
    """The marks of a verse that the terms take, as (the first and those in its place, the + terms), or nothing."""
    if len(terms) == 2 and terms[1][0] == '+': return together(terms[0][1], terms[1][1], words, order, gap)
    places = [(sign, spots(term, words)) for sign, term in terms]
    if any(found for sign, found in places if sign == '-'): return None
    first = [p for sign, found in places if sign in ('', '|') for p in found]
    musts = [found for sign, found in places if sign == '+']
    return (first, [p for found in musts for p in found]) if apart([first] + musts) else None

def uthmani_words():
    """The simple words that each Uthmani word stands for. Only these are written as one word there:
    يا with the word after it (and يا ابن أم in 20:94), ها أنتم, and وأن لو in 72:16."""
    simple = {(s, a): t.split(' ') for s, a, _, t in filters.rows('simple')}
    out = {}
    for s, a, _, t in filters.rows('uthmani'):
        words, at, i = simple[s, a], [], 0
        plain = [re.sub('[^ء-غف-ي]', '', w) for w in words]
        for w in t.split(' '):
            joined = re.sub('[^ء-يٱ]', '', w)
            n = 1
            if plain[i] in ('يا', 'ويا') and joined not in ('يا', 'ويا'): n = 3 if plain[i + 1:i + 3] == ['ابن', 'أم'] else 2
            elif plain[i:i + 2] == ['ها', 'أنتم']: n = 2
            elif (s, a, i) == (72, 16, 0): n = 2
            at.append(set(range(i, i + n))); i += n
        assert i == len(words), (s, a, i, len(words))
        out[s, a] = at
    return out

def mix(h, values):
    for x in values: h = (h * 31 + x) % 1000000007
    return h

if __name__ == '__main__':
    verses = load()
    if len(sys.argv) == 3 and not re.search('[+|-]', sys.argv[1]):
        mine = [(s, a, together(*sys.argv[1:], w), w) for s, a, _, w in verses if a and together(*sys.argv[1:], w)]
        print(len(mine), 'verses')
        for s, a, (x, y), words in mine: print('%d:%d' % (s, a), *(' + '.join(' '.join(words[i][0][1] for i in sorted(p)) for p in side) for side in (x, y)), sep=' | ')
    elif sys.argv[1:]:
        joined = uthmani_words()
        for pair in sys.argv[1:]:
            terms, order, gap = asked(pair)
            mine = [(s, a, j, *both) for s, a, j, w in verses for both in [combine(terms, w, order, gap)] if both]
            real = [v for v in mine if v[1]]
            scopes = [sum(v[0] == s for v in real) for s in range(1, 115)] + [sum(v[2] == j for v in real) for j in range(1, 31)]
            scopes += [sum((v[0] in filters.MEDINAN) == m and j in (0, v[2]) for v in real) for m in (False, True) for j in (0, 1, 30)]
            # For every marked word: 1 for the first term, 2 for the second, 3 for both. The opening basmala is verse 0
            marks = []
            for at in ({(s, a): [{i} for i in range(len(w))] for s, a, _, w in verses}, joined):
                h = 0
                for s, a, _, x, y in mine:
                    for i, held in enumerate(at[s, a]):
                        k = any(held & p for p in x) + 2 * any(held & p for p in y)
                        if k: h = mix(h, (s, a, i, k))
                marks.append(h)
            print('%s: %d verses, scopes %d, words %d %d' % (pair, len(real), mix(0, scopes), *marks))
    else:
        counts = Counter(w[0][0] for _, a, _, words in verses if a for w in words if w[0][0])
        names, h = [r for r, _ in sorted(counts.items(), key=lambda x: (-x[1], x[0]))[:MANY]], 0
        at = defaultdict(Counter)
        for s, a, _, words in verses:
            if a: at[s, a] = Counter(w[0][0] for w in words)
        total = 0
        for x, y in combinations(names, 2):
            n = sum(v[x] > 0 and v[y] > 0 for v in at.values()); h = mix(h, [n]); total += n
        # A root with itself: the verses that repeat it
        for x in names: h = mix(h, [sum(v[x] > 1 for v in at.values())])
        print('every pair of %d roots: %d | %d verses' % (MANY, h, total))
        # Every root before every root, itself too, with at most 3 words between them
        near, order = Counter(), {name: k for k, name in enumerate(names)}
        for s, a, _, words in verses:
            if not a: continue
            mine = [(i, w[0][0]) for i, w in enumerate(words) if w[0][0] in order]
            near.update({(x, y) for i, x in mine for j, y in mine if 0 <= j - i - 1 <= 3})
        h = mix(0, [near[x, y] for x in names for y in names])
        print('every root before every root of %d, within 3 words: %d | %d verses' % (MANY, h, sum(near.values())))
