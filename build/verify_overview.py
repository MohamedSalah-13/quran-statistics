"""Independent per-surah vocabulary, verse lengths and vocalized word counts."""
import json
import os
import re
import sys
import unicodedata
from collections import Counter, defaultdict

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import verify_filters
import verify_roots

# Build the multiset of roots by verse from the morphology file.
_, places = verify_roots.load()
roots = defaultdict(list)
for name, occurrences in places.items():
    for s, a, _ in occurrences:
        roots[s, a].append(name)

def word(t):
    return re.sub('[^ء-غف-ي]', '', t)

def letters(t):
    return len(word(t.replace('ٱ', 'ا').replace('ٔ', 'ء')))

simple = list(verify_filters.rows('simple'))
other = {(s, a): letters(t) for s, a, _, t in verify_filters.rows('uthmani')}
data = []
for s, a, j, t in simple:
    data.append((s, a, j, [word(w) for w in t.split()], roots[(s, a) if a else (1, 1)], letters(t), other[s, a]))

def stats(rows):
    words = Counter(w for r in rows for w in r[3])
    base = Counter(w for r in rows for w in r[4])
    verses = [r for r in rows if r[1]]
    output = [len(verses), sum(words.values()), sum(r[5] for r in rows), sum(r[6] for r in rows)]
    for counts in (words, base):
        output.extend([len(counts), sum(n == 1 for n in counts.values()), sum(n == 2 for n in counts.values())])
    for key in (lambda r: len(r[3]), lambda r: r[5], lambda r: r[6]):
        output.extend([min(verses, key=key)[1], max(verses, key=key)[1]])
    return output

out = {}
for bas in (0, 1):
    available = [r for r in data if r[1] or bas]
    out[str(bas)] = [stats(available)] + [stats([r for r in available if r[0] == s]) for s in range(1, 115)]
    out['juz' + str(bas)] = [stats([r for r in available if r[2] == j]) for j in range(1, 31)]

def units(t):
    return re.findall(r'[ء-غف-ي][ً-ْ]*', unicodedata.normalize('NFC', t))

# Compare each explicitly supplied mark to its own letter. No application search code is used.
queries = ['مَلِك', 'مُلْك', 'مَلِكِ', 'مُلْكُ', 'رَبِّ', 'مِنْ', 'مَنْ', 'اللَّهُ', 'رَحْمَةً']
words = Counter(w for _, a, _, t in simple if a for w in t.split())
out['vowels'] = {}
for q in queries:
    candidates = [(units(w), n) for w, n in words.items() if word(w) == word(q)]
    pattern = units(q)
    out['vowels'][q] = [
        sum(n for w, n in candidates if all(set(x) <= set(y) for x, y in zip(pattern, w))),
        sum(n for w, n in candidates if w == pattern)
    ]
print(json.dumps(out))
