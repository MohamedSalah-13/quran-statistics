"""What pressing each word of a verse must show, worked out from the source files without the page's code:
the root of the word, and its spelling in the simple text.
Usage: python -I test/reference/verify_press.py          checksums over every word of both texts, the opening basmala included
       python -I test/reference/verify_press.py 20:94    the words of one verse"""
import os, re, sys
from collections import defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_roots, verify_top
sys.stdout.reconfigure(encoding='utf-8')

def load():
    """For every verse (0 is the opening basmala): what each simple word shows, and what each Uthmani word shows."""
    corpus = defaultdict(lambda: defaultdict(list))
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quranic-corpus-morphology-0.4.txt'), encoding='ascii'):
        if l[0] != '(': continue
        where, _, _, about = l.rstrip('\n').split('\t')
        s, a, w, _ = map(int, where.strip('()').split(':'))
        corpus[s, a][w] += [''.join(verify_roots.NAMES[c] for c in r) for r in re.findall(r'ROOT:([^|]+)', about)]
    shown = {}
    for s, a, _, t in filters.rows('simple'):
        words = [re.sub('[^ء-غف-ي]', '', w) for w in t.split()]
        simple, uthmani, i = [], [], 0
        at = (s, a) if a else (1, 1)
        for w, roots in sorted(corpus[at].items()):
            odd = verify_top.ODD.get((*at, w))
            n = len(odd) if odd else 2 if words[i] in ('يا', 'ويا') or words[i:i + 2] == ['ها', 'أنتم'] else 1
            block = [['', x] for x in words[i:i + n]]; i += n
            # The root belongs to the last of the simple words, except where the two sources split words differently
            places = [k for k, real in enumerate(odd) if real] if odd else [n - 1]
            assert len(roots) <= len(places), (s, a, w, roots)
            for k, r in zip(places, roots): block[k][0] = r
            simple += [[x] for x in block]
            # Tanzil 1.1 itself writes these as two words
            if verify_roots.SPLIT.get(at) == w: uthmani += [[x] for x in block]
            else: uthmani.append([x for x in block if x[0]] or block[-1:])
        assert i == len(words), (s, a)
        shown[s, a] = simple, uthmani
    return shown

if __name__ == '__main__':
    shown = load()
    if sys.argv[1:]:
        for name, words in zip(('simple', 'uthmani'), shown[tuple(map(int, sys.argv[1].split(':')))]):
            print(name, ' | '.join(' + '.join((r or '-') + ' ' + x for r, x in w) for w in words))
        sys.exit()
    for k, name in enumerate(('simple', 'uthmani')):
        h = n = 0
        for key in sorted(shown):
            for w in shown[key][k]:
                n += 1
                for x in [ord(c) for r, f in w for c in r + ' ' + f] + [0]: h = (h * 31 + x) % 1000000007
        print('%s: %d | %d words' % (name, h, n))
