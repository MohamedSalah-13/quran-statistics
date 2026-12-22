"""The most frequent roots and words, counted from the source files without the page's code.
Usage: python -I test/reference/verify_top.py          checksums over every surah, juz and place, with and without the opening basmala
       python -I test/reference/verify_top.py 12       the first ten of each list in one surah"""
import os, re, sys
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_roots
sys.stdout.reconfigure(encoding='utf-8')
PARTICLE_NOUNS = {'>ay~uhaA', '>ay~atuhaA', '>aY~', '*uw', '*aA', 'ka>ay~in', 'kam', 'r~ub~', 'r~ub', 'hayohaAt'}
# Verses where the two sources split words differently: the corpus word, and what each of its simple words is
ODD = {(2, 181, 3): [1, 0], (8, 6, 4): [1, 0], (13, 37, 8): [1, 0], (37, 130, 3): [1, 1], (20, 94, 2): [0, 1, 1], (72, 16, 1): [0, 0]}

def load():
    """Every verse as (surah, verse or 0 for the opening basmala, juz, roots, spellings), and the particle spellings."""
    _, roots = verify_roots.load()
    by_verse, kinds = defaultdict(list), defaultdict(dict)
    for r, places in roots.items():
        for s, a, w in places: by_verse[s, a].append(r)
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quranic-corpus-morphology-0.4.txt'), encoding='ascii'):
        if l[0] != '(': continue
        where, _, tag, about = l.rstrip('\n').split('\t')
        s, a, w, _ = map(int, where.strip('()').split(':'))
        lemma = re.search('LEM:([^|]+)', about)
        real = 'ROOT:' in about or tag in ('PN', 'N', 'ADJ') and not (lemma and lemma[1] in PARTICLE_NOUNS)
        kinds[s, a][w] = kinds[s, a].get(w, 0) or int(real)
    verses, everywhere, particle = [], Counter(), Counter()
    for s, a, j, t in filters.rows('simple'):
        words = [re.sub('[^ء-غف-ي]', '', w) for w in t.split()]
        verses.append((s, a, j, by_verse[s, a] if a else by_verse[1, 1], words))
        if not a: continue
        flags, i = [], 0
        for w in sorted(kinds[s, a]):
            part = ODD.get((s, a, w)) or ([0, kinds[s, a][w]] if words[i] in ('يا', 'ويا') or words[i:i + 2] == ['ها', 'أنتم'] else [kinds[s, a][w]])
            flags += part; i += len(part)
        assert len(flags) == len(words), (s, a)
        for w, real in zip(words, flags): everywhere[w] += 1; particle[w] += not real
    return verses, {w for w in everywhere if particle[w] * 2 > everywhere[w]}

def top(counts, n): return sorted(counts.items(), key=lambda x: (-x[1], x[0]))[:n]

if __name__ == '__main__':
    verses, particles = load()
    if sys.argv[1:]:
        mine = [v for v in verses if v[1] and v[0] == int(sys.argv[1])]
        words = Counter(w for v in mine for w in v[4])
        print('roots', top(Counter(r for v in mine for r in v[3]), 10))
        print('words', top({w: n for w, n in words.items() if w not in particles}, 10))
        print('with particles', top(words, 10))
        sys.exit()
    scopes = [lambda v: True] + [lambda v, s=s: v[0] == s for s in range(1, 115)] + [lambda v, j=j: v[2] == j for j in range(1, 31)] + [lambda v, m=m: (v[0] in filters.MEDINAN) == m for m in (False, True)]
    for name in ('roots', 'words', 'with-particles'):
        for bas in (False, True):
            h = 0
            for scope in scopes:
                counts = Counter()
                for v in verses:
                    if (v[1] or bas) and scope(v): counts.update(v[3] if name == 'roots' else v[4])
                if name == 'words': counts = {w: n for w, n in counts.items() if w not in particles}
                for w, n in top(counts, 50):
                    for x in [ord(c) for c in w] + [n]: h = (h * 31 + x) % 1000000007
            print('%s%s: %d' % (name, '+basmala' if bas else '', h))
