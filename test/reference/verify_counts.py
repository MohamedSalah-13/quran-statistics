"""Counts every letter in every surah straight from a Tanzil file, independently of the page's code.
Usage: python -I test/reference/verify_counts.py source-text/quran-simple.txt|quran-uthmani.txt"""
import sys, re
uth = 'uthmani' in sys.argv[1]
H, V = 'ٔ', 'ً-ْ'
def prep(t):
    if uth:
        # alef maqsura: carries a dagger alef and no vowel, or follows a fatha and carries no vowel; every other ى is a yaa
        M = '[ٰٓٔۖ-۪ۤۧۨ-ۭ]*'
        keep = '(?:ى(?=' + M + 'ٰ)(?!' + M + '[' + V + '])|(?<=[ًَ])ى(?!' + M + '[' + V + ']))'
        t = re.sub(keep, '#', t).replace('ى', 'ي').replace('#', 'ى').replace('ٱ', 'ا').replace(H, 'ء')
    return t
body, bas = {}, {}
for l in open(sys.argv[1], encoding='utf-8'):
    p = l.rstrip('\n').split('|')
    if len(p) != 3 or not p[0].isdigit(): continue
    a, b, t = int(p[0]), int(p[1]), p[2]
    if b == 1 and a not in (1, 9):
        i = next(i for i in range(len(t)) if t[i] == ' ' and ''.join(c for c in t[:i].replace('ٱ', 'ا') if c.isalpha()) == 'بسماللهالرحمنالرحيم')
        bas[a], t = prep(t[:i]), t[i:]
    body.setdefault(a, []).append(prep(t))
order = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويةىء'
out = []
for ham in (True, False):
    for wb in (False, True):
        h = 0; tot = []; total = 0
        for c in order:
            f = ({'ا': 'اأإآ', 'و': 'وؤ', 'ي': 'يئ'} if ham else {'ء': 'ءأإآؤئ'}).get(c, c)
            cnt = lambda t: sum(t.count(x) for x in f)
            per = [sum(map(cnt, body[s])) + (cnt(bas.get(s, '')) if wb else 0) for s in range(1, 115)]
            for n in per: h = (h * 31 + n) % 1000000007
            total += sum(per)
            tot.append('%s%d/%d' % (c, sum(per), sum(1 for s in body for t in body[s] if cnt(t))))
        out.append('%s%s: %d total %d %s' % ('joined' if ham else 'split', '+basmala' if wb else '', h, total, ' '.join(tot)))
sys.stdout.buffer.write('\n'.join(out).encode('utf-8'))
