"""Every number on the pages of the surahs and the letters, counted from the source files without the page's code.
Usage: python -I test/reference/verify_pages.py          one line of JSON, which check_pages.mjs compares with the pages"""
import json, os, sys
from collections import Counter
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_top

def plain(kind, t):
    """The text with each letter in the form it is counted by."""
    if kind == 'uthmani': t = filters.KEEP.sub('#', t).replace('ى', 'ي').replace('#', 'ى').replace('ٱ', 'ا').replace('ٔ', 'ء')
    return ''.join(c for c in t if 'ء' <= c <= 'غ' or 'ف' <= c <= 'ي')

if __name__ == '__main__':
    spelled, particles = verify_top.load()
    spelled = {(v[0], v[1]): v for v in spelled}
    texts = {kind: [r for r in filters.rows(kind) if r[1]] for kind in ('simple', 'uthmani')}
    count = {kind: [(s, Counter(plain(kind, t))) for s, _, _, t in rows] for kind, rows in texts.items()}
    forms = {c: filters.FORMS.get(c, c) for c in filters.ORDER}
    surahs, letters = [], {c: {'per': []} for c in filters.ORDER}
    for n in range(1, 115):
        mine = [r for r in texts['simple'] if r[0] == n]
        words = [w for _, a, _, _ in mine for w in spelled[n, a][4]]
        roots = Counter(r for _, a, _, _ in mine for r in spelled[n, a][3])
        size = lambda r: len(r[3].split())
        longest, shortest = max(mine, key=size), min(mine, key=size)
        sums = {kind: sum((c for s, c in count[kind] if s == n), Counter()) for kind in count}
        for c in filters.ORDER:
            simple, uthmani = (sum(sums[kind][x] for x in forms[c]) for kind in ('simple', 'uthmani'))
            letters[c]['per'].append([simple, sum(any(v[x] for x in forms[c]) for s, v in count['simple'] if s == n), uthmani])
        surahs.append({'verses': len(mine), 'words': len(words), 'simple': sum(sums['simple'].values()), 'uthmani': sum(sums['uthmani'].values()),
                       'forms': len(set(words)), 'roots': len(roots), 'juz': sorted({r[2] for r in mine}), 'medinan': n in filters.MEDINAN,
                       'longest': [longest[1], size(longest), longest[3]], 'shortest': [shortest[1], size(shortest), shortest[3]],
                       'topRoots': verify_top.top(roots, 10), 'topWords': verify_top.top({w: k for w, k in Counter(words).items() if w not in particles}, 10)})
    for c in filters.ORDER: letters[c]['all'] = [sum(p[k] for p in letters[c]['per']) for k in range(3)]
    print(json.dumps({'surahs': surahs, 'letters': letters, 'roots': len({r for v in spelled.values() for r in v[3]})}))
