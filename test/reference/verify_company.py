"""What stands with a word, a phrase or a root in its verses, counted from the source files without the page's code: for every root,
or every word as written in the simple text, the verses where it stands with the term and the number of its places there.
The rule is that of two words in one verse (verify_pairs.py): a place counts if it is apart from a place of the term, and with an
order or a distance only if it keeps them with a place of the term. Without them every place in such a verse counts. Words are those
of the simple text, and only verses count, not the opening basmalas.
Usage: python -I test/reference/verify_company.py "word=الصلاة&near=roots" "word=ر ح م&near=words&side=after&within=0&juz=30" ...
       for each link: the verses of the term in its scope, the number of rows, and one checksum over the rows in the page's order
       python -I test/reference/verify_company.py --top "word=الصلاة&near=roots"     the first rows themselves"""
import os, sys
from collections import Counter, defaultdict
from urllib.parse import parse_qs
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_explain as explain, verify_pairs as pairs
sys.stdout.reconfigure(encoding='utf-8')

def company(link, verses):
    """The verses of the term in the scope of the link, and its rows: name, verses, places, from the most verses to the fewest."""
    q = {k: v[0] for k, v in parse_qs(link).items()}
    inside, term, unit = explain.scope(q), explain.term(q, 'word', ''), 0 if q['near'] == 'roots' else 1
    order, gap = {'after': 'first', 'before': 'second'}.get(q.get('side'), ''), int(q['within']) if 'within' in q else None
    seen, got = 0, defaultdict(lambda: [0, 0])
    for s, a, j, words in verses:
        mine = pairs.spots(term, words) if a and inside(s, j) else []
        if not mine: continue
        seen += 1
        at = defaultdict(list)
        for k, w in enumerate(words):
            if w[0][unit]: at[w[0][unit]].append(k)
        for name, ks in at.items():
            if order or gap is not None: fit = [k for k in ks if any(order != 'second' and pairs.before(p, {k}, gap) or order != 'first' and pairs.before({k}, p, gap) for p in mine)]
            else: fit = ks if any(k not in p for k in ks for p in mine) else []
            if fit: got[name][0] += 1; got[name][1] += len(fit)
    return seen, sorted(([name, v, n] for name, (v, n) in got.items()), key=lambda r: (-r[1], -r[2], r[0]))

if __name__ == '__main__':
    verses, top = pairs.load(), sys.argv[1] == '--top'
    for link in sys.argv[1 + top:]:
        seen, rows = company(link, verses)
        if top: print(link, seen, 'verses |', ' · '.join('%s %d %d' % tuple(r) for r in rows[:20])); continue
        h = 0
        for name, v, n in rows:
            for x in [ord(c) for c in name] + [v, n]: h = (h * 31 + x) % 1000000007
        print('%s: %d verses, %d rows, %d' % (link, seen, len(rows), h))
