"""The page of a root or a word, worked out from the source files without the page's code: its places, verses and surahs, its first
and last verse, its places in Makki and Madani surahs, its nouns, verbs and particles, and its spellings, vowels, types and roots.
Usage: python -I test/reference/verify_term.py                  one checksum over every root, then over every spelling, without and with the
                                                       opening basmalas
       python -I test/reference/verify_term.py root:علم رحمة    what the page of a root or of a word shows"""
import os, re, sys
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_classes as classes, verify_filters as filters, verify_kinds as kinds, verify_press as press
sys.stdout.reconfigure(encoding='utf-8')
# Pause marks and small letters above the line, which are no part of how the word is vowelled
PAUSE = re.compile('[ـۖ-ۭ]')

def places():
    """Every word as (surah, verse or 0 for the opening basmala, its number, root, spelling, with its vowels, its type, its stems)."""
    shown, held, names = press.load(), classes.load(), kinds.load()
    for s, a, _, t in filters.rows('simple'):
        at = (s, a) if a else (1, 1)
        for k, (word, simple) in enumerate(zip(t.split(' '), shown[s, a][0])):
            root, spelling = simple[0]
            # The basmala of two surahs (95 and 97) has a shadda that the one of al-Fatiha has not
            assert re.sub('[^ء-ي]', '', names[at][k][0]) == re.sub('[^ء-ي]', '', word), (s, a, k)
            yield s, a, k, root, spelling, PAUSE.sub('', word), kinds.shown(word, names[at][k][1], root), held[at][k][1]

def page(rows, basmala):
    rows = [r for r in rows if r[1] or basmala]
    verses = [r[:3] for r in rows if r[1]]
    return {'n': len(rows), 'verses': len({v[:2] for v in verses}), 'first': verses[0] if verses else (0, 0, 0), 'last': verses[-1] if verses else (0, 0, 0),
            'makki': sum(r[0] not in filters.MEDINAN for r in rows), 'sorts': [sum(classes.is_a(r[7], t) for r in rows) for t in classes.SORTS],
            'surahs': Counter(r[0] for r in rows), **{name: Counter(r[i] for r in rows) for name, i in (('root', 3), ('form', 4), ('vowel', 5), ('kind', 6))}}

def numbers(p):
    """The page as one list of numbers, the names letter by letter, in an order that does not depend on the program."""
    yield from (p['n'], p['verses'], *p['first'], *p['last'], p['makki'], *p['sorts'])
    for s in sorted(p['surahs']): yield from (s, p['surahs'][s])
    for name in ('root', 'form', 'vowel', 'kind'):
        for text in sorted(p[name]): yield from (*map(ord, text), p[name][text])

if __name__ == '__main__':
    by = {'root': defaultdict(list), 'word': defaultdict(list)}
    for r in places():
        if r[3]: by['root'][r[3]].append(r)
        by['word'][r[4]].append(r)
    for term in sys.argv[1:]:
        kind, _, name = term.rpartition(':'); p = page(by[kind or 'word'][name], False)
        print('%s: %d in %d verses and %d surahs | %s to %s | Makki %d | %s' % (term, p['n'], p['verses'], len(p['surahs']), *('%d:%d:%d' % (*p[x][:2], p[x][2] + 1) for x in ('first', 'last')), p['makki'], p['sorts']))
        for name in ('root', 'form', 'vowel', 'kind'): print('  ' + name, ' | '.join('%s %d' % x for x in p[name].most_common(12)))
    if not sys.argv[1:]:
        for kind in ('root', 'word'):
            for basmala in (False, True):
                h = 0
                for name in sorted(by[kind]):
                    for x in numbers(page(by[kind][name], basmala)): h = (h * 31 + x) % 1000000007
                print('%s%s: %d names, %d' % (kind, '+basmala' if basmala else '', len(by[kind]), h))
