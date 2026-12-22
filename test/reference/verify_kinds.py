"""The type of every word of the simple text, the tense, form and voice of its verbs, and the person, gender and number of each stem,
straight from the Quranic Arabic Corpus file without the page's code.
Usage: python -I test/reference/verify_kinds.py          one checksum over every word, the opening basmala of each surah included, then the names
                                                that the page shows for the words of each text, and words whose type is well known
       python -I test/reference/verify_kinds.py 20:94    the words of one verse"""
import os, re, sys
from collections import Counter, defaultdict
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_verbs

# The person, gender and number of a stem are one feature, such as 3MS, MP or F. Each part may be missing
PERSON_GENDER_NUMBER = re.compile(r'([123]?)([MF]?)([SDP]?)')

def features(about):
    found = [x for x in about if x and PERSON_GENDER_NUMBER.fullmatch(x)]
    assert len(found) < 2, about
    return found[0] if found else ''

def kind(tag, about):
    f = '/' + features(about) if features(about) else ''
    if tag != 'V': return tag + f
    form = next((x.strip('()') for x in about if re.fullmatch(r'\([IVX]+\)', x)), 'I')
    return ' '.join(['V', next(t for t in verify_verbs.TENSES if t in about)] + [form] * (form != 'I') + ['PASS'] * ('PASS' in about)) + f

# The Arabic name of each type, written here apart from the page
NAMES = dict(x.split(':') for x in '''N:اسم|PN:اسم علم|ADJ:صفة|IMPN:اسم فعل أمر|PRON:ضمير|DEM:اسم إشارة|REL:اسم موصول|T:ظرف زمان|LOC:ظرف مكان|P:حرف جر
CONJ:حرف عطف|SUB:حرف مصدري|ACC:حرف ناسخ|AMD:حرف استدراك|ANS:حرف جواب|AVR:حرف ردع|CERT:حرف تحقيق|COND:أداة شرط|EXH:حرف تحضيض|EXL:حرف تفصيل
EXP:أداة استثناء|FUT:حرف استقبال|INC:حرف ابتداء أو استفتاح|INL:حروف مقطعة|INT:حرف تفسير|INTG:أداة استفهام|NEG:حرف نفي|PREV:ما الكافة|PRO:حرف نهي
RES:أداة حصر|RET:حرف إضراب|SUP:حرف زائد في الإعراب|SUR:حرف فجاءة|VOC:حرف نداء'''.replace('\n', '|').split('|'))
FORMS = dict(zip('II III IV V VI VII VIII IX X XII'.split(), 'فعّل فاعل أفعل تفعّل تفاعل انفعل افتعل افعلّ استفعل افعللّ'.split()))
# Places where the tag does not suit the word, such as الذين as a conditional. The page gives them a wider name that holds either way
WIDER = {'SUR': ('إذا وإذا فإذا', 'حرف'), 'VOC': ('ها', 'حرف'), 'IMPN': ('مساس', 'اسم'), 'COND': ('الذين والذين واللاتي', 'اسم'), 'REL': ('أولاء هؤلاء', 'اسم'), 'CERT': ('إلا', 'أداة'), 'P': ('مع معكم معهم', 'ظرف مكان')}
# Words whose type any grammar gives: the text, the place, the number of the word, and what the card of the word must show.
# The person, gender and number follow where the corpus tags them; ابن in طه 94 has a gender and no number there, which the card says
KNOWN = [
    ('simple', 2, 2, 1, 'اسم إشارة، مذكر، مفرد'), ('simple', 2, 3, 2, 'فعل مضارع، من وزن أفعل، للغائب، مذكر، جمع'),
    ('simple', 2, 11, 2, 'فعل ماضٍ مبني للمجهول، ثلاثي مجرد، للغائب، مذكر، مفرد'), ('simple', 2, 11, 9, 'حرف ناسخ + ما الكافة'),
    ('simple', 2, 25, 1, 'فعل أمر، من وزن فعّل، للمخاطب، مذكر، مفرد'), ('simple', 1, 5, 2, 'فعل مضارع، ثلاثي مجرد، للمتكلم، جمع'),
    ('simple', 1, 5, 4, 'فعل مضارع، من وزن استفعل، للمتكلم، جمع'), ('simple', 99, 1, 2, 'فعل ماضٍ مبني للمجهول، من وزن فعلل، للغائب، مؤنث، مفرد'),
    ('simple', 17, 42, 8, 'حرف'), ('simple', 69, 19, 7, 'اسم فعل أمر'), ('simple', 112, 1, 1, 'فعل أمر، ثلاثي مجرد، للمخاطب، مذكر، مفرد'),
    ('simple', 112, 1, 3, 'اسم علم'), ('simple', 2, 1, 1, 'حروف مقطعة'), ('simple', 2, 43, 6, 'ظرف مكان'), ('simple', 2, 91, 20, 'ظرف مكان'),
    ('simple', 2, 4, 1, 'اسم موصول، مذكر، جمع'), ('simple', 2, 4, 11, 'ضمير، للغائب، مذكر، جمع'), ('simple', 41, 11, 5, 'ضمير، للغائب، مؤنث، مفرد'),
    ('simple', 41, 11, 14, 'فعل ماضٍ، ثلاثي مجرد، للغائب، مؤنث، مثنى'), ('simple', 41, 11, 15, 'فعل ماضٍ، ثلاثي مجرد، للمتكلم، جمع'),
    ('simple', 55, 46, 5, 'اسم، مؤنث، مثنى'), ('simple', 33, 35, 3, 'اسم، مؤنث، جمع'), ('uthmani', 2, 21, 1, 'حرف نداء + اسم'),
    ('uthmani', 20, 94, 2, 'حرف نداء + اسم، مذكر، العدد غير محدد + اسم، مؤنث، مفرد'), ('uthmani', 12, 82, 1, 'فعل أمر، ثلاثي مجرد، للمخاطب، مذكر، مفرد'),
]

# The Arabic names of the person, gender and number, written here apart from the page
PERSON, GENDER, NUMBER = {'1': 'للمتكلم', '2': 'للمخاطب', '3': 'للغائب'}, {'M': 'مذكر', 'F': 'مؤنث'}, {'S': 'مفرد', 'D': 'مثنى', 'P': 'جمع'}

def shown(word, kind, root, full=False):
    """What the page says about one simple word. full adds the person, gender and number, as the card of a pressed word does."""
    out = []
    for part in kind.split('+'):
        part, _, f = part.partition('/')
        tag, *about = part.split(' '); plain = re.sub('[^ء-غف-ي]', '', word)
        if tag == 'V':
            name = {'PERF': 'فعل ماضٍ', 'IMPF': 'فعل مضارع', 'IMPV': 'فعل أمر'}[about[0]] + ' مبني للمجهول' * ('PASS' in about)
            form = next((x for x in about[1:] if x != 'PASS'), 'I')
            if len(root) == 4: name += '، من وزن ' + {'I': 'فعلل', 'IV': 'افعللّ'}[form]
            else: name += '، ثلاثي مجرد' if form == 'I' else '، من وزن ' + FORMS[form]
        elif plain in WIDER.get(tag, ('',))[0].split() and (tag != 'SUR' or '\u064b' in word): name = WIDER[tag][1]; WIDENED[tag] += 1
        else: name = NAMES[tag]
        if full and f:
            p, g, n = PERSON_GENDER_NUMBER.fullmatch(f).groups()
            # A gender without a number is not taken for one: the corpus did not say
            name += '، ' + '، '.join(x for x in (PERSON.get(p), GENDER.get(g), NUMBER.get(n) or g and 'العدد غير محدد') if x)
        out.append(name)
    return ' + '.join(out)
WIDENED = Counter()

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
    import verify_filters, verify_pairs, verify_press
    press, joined, names = verify_press.load(), verify_pairs.uthmani_words(), {}
    for s, a, _, _ in verify_filters.rows('simple'):
        words = verses[(s, a) if a else (1, 1)]
        mine = [shown(w, k, press[s, a][0][i][0][0], True) for i, (w, k) in enumerate(words)]
        names['simple', s, a] = mine
        names['uthmani', s, a] = [' + '.join(mine[i] for i in sorted(held)) for held in joined[s, a]]
    for text in ('simple', 'uthmani'):
        h = 0
        for s, a, _, _ in verify_filters.rows('simple'):
            for x in names[text, s, a]:
                for c in [ord(c) for c in x] + [0]: h = (h * 31 + c) % 1000000007
        print('%s: names %d' % (text, h))
    wrong = [x for x in KNOWN if names[x[:3]][x[3] - 1] != x[4]]
    print('known words: %d of %d right | wider names: %d' % (len(KNOWN) - len(wrong), len(KNOWN), sum(WIDENED.values())), *wrong)
