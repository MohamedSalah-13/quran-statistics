"""Counts verbs by root and tense straight from the Quranic Arabic Corpus file, before the page has such a search,
and finds the word that carries each verb in both Tanzil texts. It uses none of the page's code.
Usage: python -I test/reference/verify_verbs.py              the totals, then the reference cases. It stops if a rule below does not hold
       python -I test/reference/verify_verbs.py علم          the verbs of a root: each tense, voice and lemma
       python -I test/reference/verify_verbs.py علم PERF     every place of one tense (PERF, IMPF or IMPV)"""
import os, re, sys
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_filters as filters, verify_roots, verify_top

TENSES = ('PERF', 'IMPF', 'IMPV')
# The letters of the corpus, as it writes them. Marks and small letters are left out
LETTERS = dict(zip("'>&<}AbptvjHxd*rzs$SDTZEgfqklmnhwYy{", 'ءأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىيا'))
# Letters that both spellings write alike, to prove that a verb was found on its own word
frame = lambda t: re.sub('[^ب-غف-هت]', '', t.replace('ة', 'ت'))

# The simple text writes ويبسط and ننجي here, the Uthmani text and the corpus ويبصط and نجى
DIFFER = {(2, 245, 14), (21, 88, 7)}
# Verbs whose parsing is known from grammar, written by hand: verse, word, root, tense, passive, pieces before and after the verb,
# and the number of the word in the simple and the Uthmani verse
CASES = [
    ((2, 31), 'وعلم', 'علم', 'PERF', False, 1, 0, 1, 1),
    ((18, 66), 'علمت', 'علم', 'PERF', True, 0, 1, 10, 10),
    ((29, 3), 'فليعلمن', 'علم', 'IMPF', False, 2, 1, 6, 6),
    ((47, 19), 'فاعلم', 'علم', 'IMPV', False, 1, 0, 1, 1),
    # Two objects after the verb
    ((2, 137), 'فسيكفيكهم', 'كفي', 'IMPF', False, 2, 2, 15, 15),
    ((11, 28), 'أنلزمكموها', 'لزم', 'IMPF', False, 1, 2, 17, 16),
    ((15, 22), 'فأسقيناكموه', 'سقي', 'PERF', False, 1, 3, 8, 8),
    ((47, 30), 'لأريناكهم', 'رأي', 'PERF', False, 1, 3, 3, 3),
    # The lam of command comes before an imperfect verb, so this is not an imperative
    ((38, 57), 'فليذوقوه', 'ذوق', 'IMPF', False, 2, 2, 2, 2),
    # After words that the texts split differently: يا ابن أم is three words and one, بعد ما two words in both texts and one in the corpus
    ((20, 94), 'تأخذ', 'أخذ', 'IMPF', False, 0, 0, 6, 4),
    ((2, 181), 'سمعه', 'سمع', 'PERF', False, 0, 1, 5, 5),
]

def corpus():
    """Every word address of the corpus with its segments: [letters, tag, features]."""
    words = defaultdict(list)
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quranic-corpus-morphology-0.4.txt'), encoding='ascii'):
        if l[0] != '(': continue
        where, form, tag, about = l.rstrip('\n').split('\t')
        s, a, w, _ = map(int, where.strip('()').split(':'))
        words[s, a, w].append((''.join(LETTERS.get(c, '') for c in form), tag, about.split('|')))
    return words

def blocks():
    """Every word address: the address, its segments, and the words that each text writes for it, as (first, words of the verse, how many)."""
    words, texts = corpus(), {}
    for kind in ('simple', 'uthmani'):
        texts[kind] = {(s, a): t.split(' ') for s, a, _, t in filters.rows(kind) if a}
    verses = defaultdict(list)
    for s, a, w in sorted(words): verses[s, a].append(w)
    for at, list_ in verses.items():
        simple, uthmani = texts['simple'][at], texts['uthmani'][at]
        bare = [re.sub('[^ء-غف-ي]', '', x) for x in simple]
        i = j = 0
        for w in list_:
            odd = verify_top.ODD.get((*at, w))
            n = len(odd) if odd else 2 if bare[i] in ('يا', 'ويا') or bare[i:i + 2] == ['ها', 'أنتم'] else 1
            m = 2 if verify_roots.SPLIT.get(at) == w else 1
            yield (*at, w), words[(*at, w)], (i, simple, n), (j, uthmani, m)
            i += n; j += m
        assert i == len(simple) and j == len(uthmani), at

def load():
    """One row for each verb: its address, root, lemma, tense, form, voice, and the number of its word in the two texts."""
    out = []
    for at, segments, (i, simple, n), (j, uthmani, m) in blocks():
        verbs = [x for x in segments if x[1] == 'V']
        # The rules the counting rests on: one verb in a word, on one word of each text, with a root, a lemma and one tense
        assert len(verbs) < 2, (at, 'two verbs')
        for _, _, about in verbs:
            found = {k: [x.split(':', 1)[1] for x in about if x.startswith(k + ':')] for k in ('ROOT', 'LEM')}
            tense = [t for t in TENSES if t in about]
            assert n == m == 1 and len(tense) == len(found['ROOT']) == len(found['LEM']) == 1, (at, about)
            whole = frame(''.join(x[0] for x in segments))
            for text, k in ((simple, i), (uthmani, j)):
                assert frame(text[k]) == whole or text is simple and at in DIFFER, (at, text[k], whole)
            out.append({'at': at, 'root': ''.join(verify_roots.NAMES[c] for c in found['ROOT'][0]), 'lemma': found['LEM'][0], 'tense': tense[0],
                        'form': next((x for x in about if re.fullmatch(r'\([IVX]+\)', x)), '(I)'), 'passive': 'PASS' in about,
                        'before': sum('PREFIX' in x[2] for x in segments), 'after': sum('SUFFIX' in x[2] for x in segments),
                        'simple': (i, simple[i]), 'uthmani': (j, uthmani[j])})
    return out

def total(rows):
    return '%d in %d' % (len(rows), len({r['at'][:2] for r in rows}))

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    rows = load()
    if sys.argv[1:]:
        mine = [r for r in rows if r['root'] == sys.argv[1]]
        if sys.argv[2:]:
            for r in mine:
                if r['tense'] == sys.argv[2]: print('%d:%d:%d' % r['at'], r['simple'][1], r['uthmani'][1], r['form'], 'PASS' if r['passive'] else 'ACT', r['lemma'])
        else:
            for (tense, voice, form, lemma), n in sorted(Counter((r['tense'], 'PASS' if r['passive'] else 'ACT', r['form'], r['lemma']) for r in mine).items()): print(tense, voice, form, lemma, n)
        print(sys.argv[1], ' '.join(sys.argv[2:]) + ':', total([r for r in mine if sys.argv[2:] in ([], [r['tense']])]), 'verses')
        sys.exit()
    print('verbs: %s verses |' % total(rows), ' '.join('%s %d' % (t, sum(r['tense'] == t for r in rows)) for t in TENSES), 'PASS %d' % sum(r['passive'] for r in rows))
    mine = [r for r in rows if r['root'] == 'علم']
    print('علم:', ' | '.join('%s %s verses' % (t, total([r for r in mine if r['tense'] == t])) for t in TENSES))
    right = 0
    for at, word, *known, i, j in CASES:
        got = [[r[k] for k in ('root', 'tense', 'passive', 'before', 'after')] + [r['simple'][0] + 1, r['uthmani'][0] + 1]
               for r in rows if r['at'][:2] == at and re.sub('[^ء-غف-ي]', '', r['simple'][1]) == word]
        if got == [[*known, i, j]]: right += 1
        else: print('%d:%d' % at, word, 'is', got, 'expected', [*known, i, j], file=sys.stderr)
    # The place of every verb in both texts, for the page to be compared with
    h = 0
    for r in rows:
        for x in (*r['at'][:2], r['simple'][0], r['uthmani'][0], TENSES.index(r['tense']), int(r['passive'])): h = (h * 31 + x) % 1000000007
    # Every root with all its verbs, then with each tense: the count in each surah and the number of verses
    by, g = defaultdict(list), 0
    for r in rows: by[r['root']].append(r)
    _, roots = verify_roots.load()
    for name in sorted(roots):
        for tense in ('', *TENSES):
            mine = [r['at'] for r in by[name] if tense in ('', r['tense'])]
            per = Counter(s for s, _, _ in mine)
            for x in [per[s] for s in range(1, 115)] + [len({p[:2] for p in mine})]: g = (g * 31 + x) % 1000000007
    print('known verbs: %d of %d right | places %d' % (right, len(CASES), h))
    print('roots and tenses', g)
