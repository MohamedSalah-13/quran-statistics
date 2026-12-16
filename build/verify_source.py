"""Checks a Tanzil file (source-text/quran-simple.txt or quran-uthmani.txt): structure, verse counts, characters, and a second source."""
import sys, json, urllib.request, unicodedata as u
from collections import Counter
raw = open(sys.argv[1], 'rb').read()
txt = raw.decode('utf-8')
out = ['bytes %d, CR chars %d, BOM %s' % (len(raw), txt.count('\r'), txt.startswith('﻿'))]
rows = [l.split('|', 2) for l in txt.split('\n') if l and not l.startswith('#')]
rows = [(int(a), int(b), t) for a, b, t in rows]
per = Counter(r[0] for r in rows)
out.append('verses %d, surahs %d' % (len(rows), len(per)))
get = lambda p: json.loads(urllib.request.urlopen('https://api.alquran.cloud/v1/' + p, timeout=90).read().decode('utf-8'))['data']
out.append('surahs whose verse count differs from second source: %s' % [s['number'] for s in get('surah') if per[s['number']] != s['numberOfAyahs']])
exp = 0; bad = 0; last = (1, 0)
for a, b, t in rows:
    if not ((a == last[0] and b == last[1] + 1) or (a == last[0] + 1 and b == 1)): bad += 1
    last = (a, b)
out.append('verses out of order: %d' % bad)
nfc = lambda t: u.normalize('NFC', t.strip('﻿\n ')).replace('ـ', '')
other = {(s['number'], a['numberInSurah']): a['text'] for s in get('quran/quran-uthmani' if 'uthmani' in sys.argv[1] else 'quran/quran-simple')['surahs'] for a in s['ayahs']}
diff = [(a, b) for a, b, t in rows if nfc(t) != nfc(other[(a, b)])]
out.append('verses whose text differs from second source: %d %s' % (len(diff), diff[:8]))
for k in diff[:3]:
    t = dict(((a, b), t) for a, b, t in rows)[k]
    out += ['  tanzil: ' + t[:160], '  other : ' + other[k][:160]]
# a hamza without a seat is U+0654 in one source and U+0621 in the other
letters = lambda t: ''.join(ch for ch in t.replace('\u0654', 'ء') if ch == ' ' or u.category(ch) == 'Lo')
words = lambda t: ' '.join(letters(t).split())
ldiff = [(a, b) for a, b, t in rows if words(t) != words(other[(a, b)])]
out.append('verses whose LETTERS differ from second source: %d' % len(ldiff))
D = dict(((a, b), t) for a, b, t in rows)
for k in ldiff[:12]:
    x, y = words(D[k]).split(), words(other[k]).split()
    out.append('  %d:%d  %s  <>  %s' % (k[0], k[1], [w for w in x if w not in y][:4], [w for w in y if w not in x][:4]))
L = sum(len(letters(t).replace(' ', '')) for _, _, t in rows)
B = rows[0][2]; lb = len(letters(B).replace(' ', ''))
out.append('letters in file %d, without the 112 opening basmalas %d' % (L, L - 112 * lb))
out.append('first verses without the exact basmala prefix: %s' % [a for a, b, t in rows if b == 1 and a != 1 and not t.startswith(B + ' ')])
for a, b, t in rows:
    if a in (95, 97) and b == 1: out.append('  %d:1 %s' % (a, t))
c = Counter(ch for _, _, t in rows for ch in t)
out += ['%04X %s %s %d' % (ord(k), k if u.category(k) == 'Lo' else '-', u.name(k), n) for k, n in sorted(c.items())]
sys.stdout.buffer.write('\n'.join(out).encode('utf-8'))
