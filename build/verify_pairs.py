"""Verses that contain two terms together, counted from the source files without the page's code.
A term is a whole word or phrase, a part of a word after "part:", a root after "root:", or the verbs of a root
after "all:", "past:", "present:" or "command:", or its nouns or particles after "noun:" or "particle:". The same with a w in front, such as
"wnoun:", takes a whole word of that spelling in place of a root.
The two terms must stand in different words, so one word never counts for both.
Usage: python -I build/verify_pairs.py "الصلاة" "root:زكو"     the verses of one pair
       python -I build/verify_pairs.py "الصلاة+root:زكو" ...    for each pair: verses in the whole Quran, then checksums over
                                                               the surahs, juz and places, and over every marked word in both texts
       python -I build/verify_pairs.py                          one checksum over every pair of the most frequent roots"""
import os, re, sys
from collections import Counter, defaultdict
from itertools import combinations
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_press, verify_roots, verify_verbs, verify_classes
sys.stdout.reconfigure(encoding='utf-8')
MANY = 60

def load():
    """Every verse as (surah, verse or 0 for the opening basmala, juz, simple words). A word is [[root, spelling, its stems]]."""
    shown, classes = verify_press.load(), verify_classes.load()
    for (s, a), both in shown.items():
        for w, (_, held) in zip(both[0], classes[(s, a) if a else (1, 1)]): w[0].append(held)
    return [(s, a, j, shown[s, a][0]) for s, a, j, _ in filters.rows('simple')]

def spots(term, words):
    """Where the term stands in one verse: the numbers of the words of each match."""
    kind, _, text = term.rpartition(':')
    if kind == 'root': return [{i} for i, w in enumerate(words) if w[0][0] == text]
    if kind.lstrip('w') in verify_classes.SORTS: return [{i} for i, w in enumerate(words) if w[0][kind[0] == 'w'] == text and verify_classes.is_a(w[0][2], kind.lstrip('w'))]
    if kind == 'part': return [{i} for i, w in enumerate(words) if text in w[0][1]]
    q = text.split()
    return [set(range(i, i + len(q))) for i in range(len(words) - len(q) + 1) if [w[0][1] for w in words[i:i + len(q)]] == q]

def together(one, two, words):
    """The places of both terms, or nothing if the verse has no two separate places for them."""
    a, b = spots(one, words), spots(two, words)
    return (a, b) if any(not x & y for x in a for y in b) else None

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
    if len(sys.argv) == 3 and '+' not in sys.argv[1]:
        mine = [(s, a, together(*sys.argv[1:], w), w) for s, a, _, w in verses if a and together(*sys.argv[1:], w)]
        print(len(mine), 'verses')
        for s, a, (x, y), words in mine: print('%d:%d' % (s, a), *(' + '.join(' '.join(words[i][0][1] for i in sorted(p)) for p in side) for side in (x, y)), sep=' | ')
    elif sys.argv[1:]:
        joined = uthmani_words()
        for pair in sys.argv[1:]:
            mine = [(s, a, j, *both) for s, a, j, w in verses for both in [together(*pair.split('+'), w)] if both]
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
