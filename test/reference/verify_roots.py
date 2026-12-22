"""Counts roots straight from the Quranic Arabic Corpus file, independently of the page's code.
Usage: python -I test/reference/verify_roots.py [root ...]   With no root it prints checksums over every root:
the count in each surah, and where each marked word starts and ends in the Uthmani verse (the opening basmala left out)."""
import os, re, sys
from collections import defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.stdout.reconfigure(encoding='utf-8')
NAMES = dict(zip('AbtvjHxd*rzs$SDTZEgfqklmnhwy', 'أبتثجحخدذرزسشصضطظعغفقكلمنهوي'))
# Tanzil 1.1 writes بعد ما as two words in these verses, and إل ياسين in 37:130
SPLIT = {(2, 181): 3, (8, 6): 4, (13, 37): 8, (37, 130): 3}

def load():
    text, roots = {}, defaultdict(set)
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quran-uthmani.txt'), encoding='utf-8'):
        p = l.rstrip('\n').split('|')
        if len(p) == 3 and p[0].isdigit():
            s, a, t = int(p[0]), int(p[1]), p[2]
            text[s, a] = ' '.join(t.split(' ')[4:]) if a == 1 and s not in (1, 9) else t
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quranic-corpus-morphology-0.4.txt'), encoding='ascii'):
        if l[0] != '(': continue
        where, _, _, about = l.rstrip('\n').split('\t')
        s, a, w, _ = map(int, where.strip('()').split(':'))
        for r in re.findall(r'ROOT:([^|]+)', about):
            roots[''.join(NAMES[c] for c in r)].add((s, a, w + (w > SPLIT.get((s, a), 999))))
    return text, roots

if __name__ == '__main__':
    text, roots = load()
    if sys.argv[1:]:
        for r in sys.argv[1:]:
            print(r, len(roots[r]), 'in', len({x[:2] for x in roots[r]}), 'verses')
    else:
        edges = {}
        for k, t in text.items():
            at, out = 0, []
            for w in t.split(' '): out.append((at, at + len(w))); at += len(w) + 1
            edges[k] = out
        h = g = 0
        for r in sorted(roots):
            per = [0] * 115
            for s, a, w in roots[r]: per[s] += 1
            for x in per[1:] + [len({x[:2] for x in roots[r]})]: h = (h * 31 + x) % 1000000007
            for s, a, w in sorted(roots[r]):
                for x in (s, a) + edges[s, a][w - 1]: g = (g * 31 + x) % 1000000007
        print(len(roots), 'roots', sum(map(len, roots.values())), 'words | surah counts', h, '| places', g)
