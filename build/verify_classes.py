"""Noun, verb or particle for every word of the simple text, by the rule in METHODOLOGY.ar.md, straight from the Quranic Arabic Corpus file.
The tag of a stem decides, except for conditionals and questions, which hold nouns and particles together: there the lemma decides.
Usage: python -I build/verify_classes.py          the words of each class, the words that the lemma decides, and two checksums: the class
                                                  of every word, the opening basmala included, then the nouns and particles of every root
       python -I build/verify_classes.py 2:8      the words of one verse
       python -I build/verify_classes.py ما ...   for each term: its nouns, verbs, past, present, imperative and particles. A part of a word
                                                  goes after "part:", and a word of the Uthmani text after "uthmani:"."""
import os, re, sys
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters, verify_verbs

NOUN, VERB, PARTICLE, LETTERS = 'اسم', 'فعل', 'حرف', 'حروف مقطعة'
TAGS = {NOUN: 'N PN ADJ PRON DEM REL T LOC IMPN', VERB: 'V', LETTERS: 'INL',
        PARTICLE: 'P CONJ SUB ACC AMD ANS AVR CERT EXH EXL EXP FUT INC INT NEG PREV PRO RES RET SUP SUR VOC'}
CLASS = {tag: name for name, tags in TAGS.items() for tag in tags.split()}
# The particles among the conditionals and the questions: إن ولو ولولا وأما, and the corpus writes إن in three more ways. Then هل. The others are nouns
PARTICLES = {'COND': {'<in', '<iyn', '<im~aA', '<il~am', 'law', 'lawolaA^', '>am~aA'}, 'INTG': {'hal'}}
plain = lambda w: re.sub('[^ء-غف-ي]', '', w)

def classify(tag, lemma, word):
    if tag in PARTICLES: return PARTICLE if lemma in PARTICLES[tag] else NOUN
    # مع is tagged as a preposition in five places, with a pronoun in two of them, and as an adverb of place in all others
    if tag == 'P' and plain(word) in ('مع', 'معكم', 'معهم'): return NOUN
    return CLASS[tag]

def load():
    """For every verse, each simple word with (tag, lemma, class, tense) for each of its stems."""
    verses = defaultdict(list)
    for (s, a, w), segments, (i, simple, n), _ in verify_verbs.blocks():
        stems = [(tag, next((x[4:] for x in about if x.startswith('LEM:')), ''), next((t for t in verify_verbs.TENSES if tag == 'V' and t in about), '')) for _, tag, about in segments if 'STEM' in about]
        if n == 1: mine = [stems]
        # إل ياسين is one name in two words. Otherwise the call comes first, and each stem is a word
        elif (s, a) == (37, 130): mine = [stems] * 2
        else: mine = [[(tag, '', '')] for _, tag, about in segments if tag == 'VOC' and 'PREFIX' in about] + [[x] for x in stems]
        assert len(mine) == n, (s, a, w, mine)
        verses[s, a] += [(word, [(tag, lemma, classify(tag, lemma, word), tense) for tag, lemma, tense in held]) for word, held in zip(simple[i:i + n], mine)]
    return verses

def totals(verses):
    """The words of each class. A word of two classes is in neither of them alone: it has its own count."""
    return Counter(' + '.join(sorted({c for _, _, c, _ in held})) for words in verses.values() for _, held in words)

# The choices of the page, by their names in its links
SORTS = {'noun': (NOUN, ''), 'all': (VERB, ''), 'past': (VERB, 'PERF'), 'present': (VERB, 'IMPF'), 'command': (VERB, 'IMPV'), 'particle': (PARTICLE, '')}
def is_a(held, sort):
    """Whether a word, given as its stems, is of this sort. A word of two classes is of both."""
    name, tense = SORTS[sort]
    return any(c == name and tense in ('', t) for _, _, c, t in held)

def find(term, verses, joined):
    """For every verse, the stems of each word that matches the term."""
    how, _, text = term.rpartition(':')
    out = {}
    for s, a, _, line in verify_filters.rows('uthmani' if how == 'uthmani' else 'simple'):
        if not a: continue
        words = [re.sub('[^ء-غف-ي]', '', w.replace('\u0654', 'ء').replace('ٱ', 'ا')) for w in line.split()]
        at = [i for i, w in enumerate(words) if (text in w if how == 'part' else w == text)]
        out[s, a] = [[x for k in sorted(joined[s, a][i]) for x in verses[s, a][k][1]] if how == 'uthmani' else verses[s, a][i][1] for i in at]
    return out

def per_surah(found):
    """The count in each surah, and the number of verses, from the count in each verse."""
    return [sum(n for (s, _), n in found.items() if s == k) for k in range(1, 115)] + [sum(n > 0 for n in found.values())]

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    verses = load()
    if sys.argv[1:] and not re.match(r'\d', sys.argv[1]):
        import verify_pairs
        joined = verify_pairs.uthmani_words()
        for term in sys.argv[1:]:
            h, found, shown = 0, find(term, verses, joined), []
            for sort in SORTS:
                mine = per_surah({p: sum(is_a(held, sort) for held in x) for p, x in found.items()})
                for n in mine: h = (h * 31 + n) % 1000000007
                shown.append('%s %d' % (sort, sum(mine[:-1])))
            print('%s: %s | %d' % (term, ' '.join(shown), h))
        sys.exit()
    if sys.argv[1:]:
        print(' | '.join(w + ' ' + ' + '.join(c for _, _, c, _ in held) for w, held in verses[tuple(map(int, sys.argv[1].split(':')))]))
        sys.exit()
    all_ = totals(verses)
    print('%d words | ' % sum(all_.values()) + ' | '.join('%s %d' % x for x in all_.most_common()))
    for tag in PARTICLES:
        c = Counter((name, lemma) for words in verses.values() for _, held in words for t, lemma, name, _ in held if t == tag)
        for name in (PARTICLE, NOUN): print(tag, name, sum(n for (x, _), n in c.items() if x == name), ' '.join('%s %d' % (l, n) for (x, l), n in c.most_common() if x == name))
    import verify_press
    roots, by, h, g = verify_press.load(), defaultdict(lambda: defaultdict(list)), 0, 0
    for s, a, _, _ in verify_filters.rows('simple'):
        for i, (_, held) in enumerate(verses[(s, a) if a else (1, 1)]):
            for c in sorted({c for _, _, c, _ in held}): h = (h * 31 + [NOUN, VERB, PARTICLE, LETTERS].index(c) + 1) % 1000000007
            h = h * 31 % 1000000007
            root = roots[s, a][0][i][0][0]
            if a and root: by[root][s, a].append(held)
    for root in sorted(by):
        for sort in ('noun', 'particle'):
            for n in per_surah({p: sum(is_a(held, sort) for held in x) for p, x in by[root].items()}): g = (g * 31 + n) % 1000000007
    print('every word %d | every root %d' % (h, g))
