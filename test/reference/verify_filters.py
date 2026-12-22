"""Letter, verse and word totals for every juz and place of revelation, straight from the Tanzil files.
Prints one checksum per text and basmala rule, over 31 juz choices x 3 places x 31 letters."""
import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
MEDINAN = {2, 3, 4, 5, 8, 9, 13, 22, 24, 33, 47, 48, 49, 55, 76, 98, 99, 110} | set(range(57, 67))
START = [(1, 1), (2, 142), (2, 253), (3, 93), (4, 24), (4, 148), (5, 82), (6, 111), (7, 88), (8, 41), (9, 93), (11, 6), (12, 53), (15, 1), (17, 1),
         (18, 75), (21, 1), (23, 1), (25, 21), (27, 56), (29, 46), (33, 31), (36, 28), (39, 32), (41, 47), (46, 1), (51, 31), (58, 1), (67, 1), (78, 1)]
V = 'ً-ْ'; M = '[ٰٓٔۖ-۪ۤۧۨ-ۭ]*'
KEEP = re.compile('(?:ى(?=' + M + 'ٰ)(?!' + M + '[' + V + '])|(?<=[ًَ])ى(?!' + M + '[' + V + ']))')
ORDER = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويةىء'
FORMS = {'ا': 'اأإآ', 'و': 'وؤ', 'ي': 'يئ'}
def rows(kind):
    for l in open(os.path.join(here, '..', '..', 'source-text', 'quran-%s.txt' % kind), encoding='utf-8'):
        p = l.rstrip('\n').split('|')
        if len(p) != 3 or not p[0].isdigit(): continue
        a, b, w = int(p[0]), int(p[1]), p[2].split(' ')
        juz = max(i for i, s in enumerate(START, 1) if s <= (a, b))
        if b == 1 and a not in (1, 9): yield a, 0, juz, ' '.join(w[:4]); w = w[4:]
        yield a, b, juz, ' '.join(w)
if __name__ == '__main__':
    out = []
    for kind in ('simple', 'uthmani'):
        data = []
        for a, b, j, t in rows(kind):
            if kind == 'uthmani': t = KEEP.sub('#', t).replace('ى', 'ي').replace('#', 'ى').replace('ٱ', 'ا').replace('ٔ', 'ء')
            data.append((b, j, a in MEDINAN, [sum(t.count(x) for x in FORMS.get(c, c)) for c in ORDER], re.sub('[^ء-ي ]', '', t).split().count('الله')))
        for bas in (False, True):
            h = 0; show = []
            for juz in range(31):
                for place in (None, False, True):
                    d = [r for r in data if (r[0] or bas) and juz in (0, r[1]) and place in (None, r[2])]
                    tot = [sum(r[3][i] for r in d) for i in range(31)]
                    verses = sum(1 for r in d if r[0] and r[3][1]); word = sum(r[4] for r in d) if kind == 'simple' else 0
                    for x in tot + [verses]: h = (h * 31 + x) % 1000000007
                    if juz in (0, 1, 30): show.append('%d%s ب %d/%d%s' % (juz, {None: '', False: ' makki', True: ' madani'}[place], tot[1], verses, ' الله %d' % word if kind == 'simple' else ''))
            out.append('%s%s: %d | %s' % (kind, '+basmala' if bas else '', h, ' | '.join(show)))
    sys.stdout.buffer.write('\n'.join(out).encode('utf-8'))
