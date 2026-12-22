"""The lemma of every word of the simple text, by the rule in METHODOLOGY.ar.md, straight from the Quranic Arabic Corpus file without the page's code.
Every stem has a lemma, apart from the pronouns and the separate letters: a word of two stems, such as مما, has both lemmas.
Usage: python -I test/reference/verify_lemmas.py            the totals, the lemma names of every word as a checksum, then the count of every lemma
                                                   in each surah with its number of verses
       python -I test/reference/verify_lemmas.py ملك ...    for each word: the lemma that the page chooses for it, the others it offers, and the count
                                                   of the lemma in the verses. A lemma written with all its marks, such as مُلْك, is that lemma"""
import os, re, sys, unicodedata
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters, verify_verbs

# The Buckwalter letters and marks of the corpus, in the order of their Unicode letters, written here apart from the page's build
LETTERS = "'|>&<}AbptvjHxd*rzs$SDTZEg"
MARKS = {'_': '\u0640', '`': '\u0670', '{': '\u0671', ':': '\u06dc', '@': '\u06df', '"': '\u06e0', '[': '\u06e2', ';': '\u06e3', ',': '\u06e5',
         '.': '\u06e6', '!': '\u06e8', '-': '\u06ea', '+': '\u06eb', '%': '\u06ec', ']': '\u06ed'}
TABLE = {**{c: chr(0x621 + k) for k, c in enumerate(LETTERS)}, **{c: chr(0x641 + k) for k, c in enumerate('fqklmnhwYyFNKaui~o^#')}, **MARKS}

def name(lemma):
    """The Arabic name of a lemma with its marks. The corpus numbers a second lemma of the same letters and marks: the number follows in an Arabic digit."""
    return unicodedata.normalize('NFC', ''.join(chr(0x660 + int(c)) if c.isdigit() else TABLE[c] for c in lemma))

def load():
    """For every verse, each simple word with the names of its lemmas."""
    verses = defaultdict(list)
    for (s, a, w), segments, (i, simple, n), _ in verify_verbs.blocks():
        stems = [next((x[4:] for x in about if x.startswith('LEM:')), '') for _, _, about in segments if 'STEM' in about]
        if n == 1: mine = [[x for x in stems if x]]
        # إل ياسين is one name in two words, and its last word takes it. Otherwise the call يا comes first, with no lemma, and each stem is a word
        elif (s, a) == (37, 130): mine = [[], stems]
        else: mine = [[] for _, tag, about in segments if tag == 'VOC' and 'PREFIX' in about] + [[x] if x else [] for x in stems]
        assert len(mine) == n, (s, a, w, mine)
        verses[s, a] += [(word, [name(x) for x in held]) for word, held in zip(simple[i:i + n], mine)]
    return verses

bare = lambda w: re.sub('[^ء-غف-ي٠-٩]', '', w.replace('\u0654', 'ء').replace('ٱ', 'ا'))

def choose(q, verses, names):
    """The lemma that the page shows for a word, and the others it offers. The words that match it whole decide, or if there are none, the words
    that hold it: in the verses and in the opening basmala of each surah, whose words are those of the first verse of al-Fatiha."""
    places = [list(zip(map(bare, line.split(' ')), [held for _, held in verses[s, a] if a] or [held for _, held in verses[1, 1]]))
              for s, a, _, line in verify_filters.rows('simple')]
    k = bare(q)
    whole = [held for p in places for plain, held in p if plain == k]
    found = whole or [held for p in places for plain, held in p if k in plain]
    sums = Counter(x for held in found for x in dict.fromkeys(held))
    top = [x for x, _ in sorted(sums.items(), key=lambda x: -x[1])]
    named = sum(1 for held in found if held)
    ids = (top[:4] if whole and named * 2 >= len(found) else top[:1] if not whole and top and sums[top[0]] * 2 > len(found) else [])
    if q in names: ids.insert(0, q)
    ids = list(dict.fromkeys(ids))
    return ids[:1] + [ids[1:4]] if ids else None

LOADED, CHOSEN = [], {}
def lemma_of(q):
    """The lemma that the page chooses for a written word, or None. The source is read once, and each word looked up once."""
    if not LOADED: verses = load(); LOADED.extend([verses, {x for words in verses.values() for _, held in words for x in held}])
    if q not in CHOSEN: got = choose(q, *LOADED); CHOSEN[q] = got and got[0]
    return CHOSEN[q]

def counts(verses):
    """For every lemma: its count in each surah, then its number of verses."""
    per, seen = defaultdict(Counter), defaultdict(set)
    for (s, a), words in verses.items():
        for _, held in words:
            for x in held: per[x][s] += 1; seen[x].add((s, a))
    return {x: [per[x][s] for s in range(1, 115)] + [len(seen[x])] for x in per}

def mix(h, values):
    for x in values: h = (h * 31 + x) % 1000000007
    return h

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    verses = load()
    every = Counter(x for words in verses.values() for _, held in words for x in held)
    every_count = counts(verses)
    if sys.argv[1:]:
        for q in sys.argv[1:]:
            got = choose(q, verses, every)
            if not got: print('%s: none' % q); continue
            mine = every_count[got[0]]
            print('%s: %s | kin %s | %d in %d verses | %d' % (q, got[0], '، '.join(got[1]), sum(mine[:-1]), mine[-1], mix(0, mine)))
        sys.exit()
    words = [held for words in verses.values() for _, held in words]
    print('lemmas %d | words %d | with a lemma %d | with two %d | places %d' % (len(every), len(words), sum(1 for x in words if x), sum(1 for x in words if len(x) == 2), sum(every.values())))
    h = 0
    for s, a in sorted(verses):
        for _, held in verses[s, a]: h = mix(h, [ord(c) for c in '+'.join(held)] + [0])
    g = 0
    for lemma in sorted(every): g = mix(g, every_count[lemma])
    print('lemma of every word %d | every lemma in each surah %d' % (h, g))
