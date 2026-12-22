"""Every place of a result in a line, counted and ordered from the source files without the page's code.
The places are those of the count: of a word, a phrase or a root in the scope of the link, and in the opening basmalas when they count.
They come in the order of the mushaf, or by the words after the place, or by the words before it, the nearest first: each word as written
in the simple text without vowels, compared by its characters, and a line whose words end first comes first. Equal lines keep the order of the mushaf.
Usage: python -I test/reference/verify_lines.py "word=الصلاة" "word=ر ح م&juz=30&basmala=1" ...
       for each link: the places, and one checksum over (surah, verse, first and last word) in each order
       python -I test/reference/verify_lines.py --top "word=الصلاة"     the first lines by the word after"""
import os, sys
from urllib.parse import parse_qs
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_explain as explain, verify_pairs as pairs
sys.stdout.reconfigure(encoding='utf-8')
ORDERS = {'mushaf': lambda r: 0, 'before': lambda r: r[4][:r[2]][::-1], 'after': lambda r: r[4][r[3]:]}

def lines(link, verses):
    """The places of the link as (surah, verse or 0 for a basmala, first word, word after the last, the words of the verse)."""
    q = {k: v[0] for k, v in parse_qs(link).items()}
    inside, basmala, term, rows = explain.scope(q), q.get('basmala') == '1', explain.term(q, 'word', ''), []
    for s, a, j, words in verses:
        if not inside(s, j) or not (a or basmala): continue
        spelled = [w[0][1] for w in words]
        rows += [(s, a, min(p), max(p) + 1, spelled) for p in sorted(pairs.spots(term, words), key=min)]
    return rows

if __name__ == '__main__':
    verses, top = pairs.load(), sys.argv[1] == '--top'
    for link in sys.argv[1 + top:]:
        rows = lines(link, verses)
        if top:
            for s, a, x, y, w in sorted(rows, key=ORDERS['after'])[:15]: print('%d:%d | %s | %s | %s' % (s, a, ' '.join(w[max(0, x - 4):x]), ' '.join(w[x:y]), ' '.join(w[y:y + 4])))
            continue
        sums = ['%s %d' % (name, pairs.mix(0, [n for r in sorted(rows, key=key) for n in r[:4]])) for name, key in ORDERS.items()]
        print('%s: %d places, %s' % (link, len(rows), ', '.join(sums)))
