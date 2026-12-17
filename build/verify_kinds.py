"""The type of every word of the simple text, and the tense, form and voice of its verbs, straight from the Quranic Arabic Corpus file
without the page's code.
Usage: python -I build/verify_kinds.py          one checksum over every word, the opening basmala of each surah included
       python -I build/verify_kinds.py 20:94    the words of one verse"""
import os, re, sys
from collections import defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_verbs

def kind(tag, about):
    if tag != 'V': return tag
    form = next((x.strip('()') for x in about if re.fullmatch(r'\([IVX]+\)', x)), 'I')
    return ' '.join(['V', next(t for t in verify_verbs.TENSES if t in about)] + [form] * (form != 'I') + ['PASS'] * ('PASS' in about))

def load():
    """For every verse, each simple word with its type. A word of several stems, such as مما, has the types of all of them."""
    verses = defaultdict(list)
    for (s, a, w), segments, (i, simple, n), _ in verify_verbs.blocks():
        stems = [kind(tag, about) for _, tag, about in segments if 'STEM' in about]
        if n == 1: mine = ['+'.join(stems)]
        # إل ياسين is one name in two words. Otherwise the call comes first, and each stem is a word
        elif (s, a) == (37, 130): mine = stems * 2
        else: mine = [tag for _, tag, about in segments if tag == 'VOC' and 'PREFIX' in about] + stems
        assert len(mine) == n, (s, a, w, mine)
        verses[s, a] += zip(simple[i:i + n], mine)
    return verses

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    verses = load()
    if sys.argv[1:]:
        print(' | '.join(w + ' ' + k for w, k in verses[tuple(map(int, sys.argv[1].split(':')))]))
        sys.exit()
    h = n = 0
    for s, a in sorted(verses):
        for part in ([(1, 1)] if a == 1 and s not in (1, 9) else []) + [(s, a)]:
            for _, k in verses[part]:
                n += 1
                for c in [ord(c) for c in k] + [0]: h = (h * 31 + c) % 1000000007
    print('%d words, types %d' % (n, h))
