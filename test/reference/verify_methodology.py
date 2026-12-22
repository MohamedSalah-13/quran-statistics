"""Works out every number in the tables of METHODOLOGY.ar.md again from the source files, without the page's code.
A row with a number that is not known here fails too, so a number cannot be added to the tables without a count behind it.
Usage: python -I test/reference/verify_methodology.py"""
import os, re, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
sys.dont_write_bytecode = True
import verify_classes, verify_filters as filters, verify_lemmas, verify_roots, verify_verbs
sys.stdout.reconfigure(encoding='utf-8')

def figures():
    texts = {kind: {(s, a): t for s, a, _, t in filters.rows(kind)} for kind in ('simple', 'uthmani')}
    simple, uthmani = ({k: t for k, t in texts[kind].items() if k[1]} for kind in texts)
    openings = [t for (_, a), t in texts['simple'].items() if not a]
    strip = lambda t: re.sub('[^ء-غف-ي ]', '', t.replace('ٱ', 'ا').replace('ٔ', 'ء'))
    letters = lambda t: len(strip(t).replace(' ', ''))
    words = [w for t in simple.values() for w in strip(t).split()]
    marked = [w for t in simple.values() for w in t.split()]
    count = lambda texts_, chars: sum(strip(t).count(c) for t in texts_.values() for c in chars)
    flexible = lambda w: w.translate(str.maketrans('أإآؤئىة', 'اااوييه'))
    both = [t for t in simple.values() if {'الصلاة', 'الزكاة'} <= set(strip(t).split())]

    _, roots = verify_roots.load()
    tagged = sum(map(len, roots.values()))
    verses = lambda places: len({p[:2] for p in places})
    corpus = verify_verbs.corpus()
    segments = [x for w in corpus.values() for x in w]
    stems = [about for _, _, about in segments if 'STEM' in about]
    nouns = [about for _, tag, about in segments if tag == 'N' and 'STEM' in about]
    number, gender = {'MS', 'MD', 'MP', 'FS', 'FD', 'FP', 'P', 'D', 'S'}, {'M', 'F'}
    # The person, gender and number of each stem, one feature such as 3MS, written here apart from the other checks
    tagged_as = lambda about: next((x for x in about if x and re.fullmatch('[123]?[MF]?[SDP]?', x)), '')
    pgn = [tagged_as(x) for x in stems]
    with_gender, with_number = (lambda f: bool(re.search('[MF]', f))), (lambda f: bool(re.search('[SDP]', f)))
    verb_stems = [tagged_as(about) for _, tag, about in segments if tag == 'V' and 'STEM' in about]
    heart = [tagged_as(about) for _, _, about in segments if 'STEM' in about and 'LEM:qalob' in about]
    verbs = verify_verbs.load()
    knows = {t: [r for r in verbs if r['root'] == 'علم' and r['tense'] == t] for t in verify_verbs.TENSES}
    tense = lambda t: sum(r['tense'] == t for r in verbs)
    pair = lambda rows: [len(rows), verses([r['at'] for r in rows])]
    commanded = [w for w in corpus.values() if any('IMPF' in x[2] for x in w) and any('l:IMPV+' in x[2] for x in w)]

    classed = verify_classes.load()
    classes = verify_classes.totals(classed)
    parts = [(tag, lemma, name, verify_classes.plain(word)) for held in classed.values() for word, stems_ in held for tag, lemma, name, *_ in stems_]
    of = lambda lemmas, *tags: [sum(lemma in lemmas.split() and tag == t for tag, lemma, _, _ in parts) for t in tags]
    split = lambda tag: [sum(t == tag and name == x for t, _, name, _ in parts) for x in ('حرف', 'اسم')]
    # In three places the corpus writes the conditional إن in another way
    IF = '<in <iyn <im~aA <il~am'
    named = verify_lemmas.load()
    held, per = [h for (_, a), ws in named.items() if a for _, h in ws], verify_lemmas.counts(named)
    times = lambda *names: [sum(per[n][:-1]) for n in names]

    return {
        'السور': [len({s for s, _ in simple})],
        'الآيات': [len(simple)],
        'كلمات الإملائي': [len(words)],
        'كلمات العثماني': [sum(len(t.split()) for t in uthmani.values())],
        'عناوين الكلمات في التحليل': [len(corpus)],
        'المقاطع الصرفية': [len(segments)],
        'آيات يختلف فيها عدد كلمات الرسمين': [sum(len(simple[k].split()) != len(uthmani[k].split()) for k in simple)],
        'الكتابات المختلفة': [len(set(words))],
        'كلمات لها جذر': [tagged],
        'كلمات بلا جذر': [len(words) - tagged],
        'الجذور المختلفة': [len(roots)],
        'المداخل المختلفة': [len(per)],
        'كلمات لها مدخل ثم كلمات لها مدخلان': [sum(bool(h) for h in held), sum(len(h) == 2 for h in held)],
        'كلمات بلا مدخل': [sum(not h for h in held)],
        'المدخل «مُلْك» ثم «مَلَك» ثم «مَلِك»': times('مُلْك', 'مَلَك', 'مَلِك'),
        'المدخل «صَٰلِح» ثم «صَٰلِح٢»': times('صَٰلِح', 'صَٰلِح٢'),
        '«كتاب» كاملة ثم المدخل «كِتَٰب» ثم الجذر «كتب»': [words.count('كتاب'), *times('كِتَٰب'), len(roots['كتب'])],
        'حروف الإملائي': [sum(map(letters, simple.values()))],
        'حروف العثماني': [sum(map(letters, uthmani.values()))],
        'البسملات الافتتاحية': [len(openings)],
        'كلمات البسملات الافتتاحية ثم حروفها': [sum(len(t.split()) for t in openings), sum(map(letters, openings))],
        'كل الأفعال ثم آياتها': pair(verbs),
        'الماضي': [tense('PERF')],
        'المضارع': [tense('IMPF')],
        'الأمر': [tense('IMPV')],
        'المبني للمجهول': [sum(r['passive'] for r in verbs)],
        'المضارع بعد لام الأمر': [len(commanded)],
        'كل كلمات الجذر «علم» ثم آياتها': [len(roots['علم']), verses(roots['علم'])],
        'ماضي «علم» ثم آياته': pair(knows['PERF']),
        'من ماضي «علم»: عَلِمَ ثم عَلَّمَ': [sum(r['lemma'] == x for r in knows['PERF']) for x in ('Ealima', 'Eal~ama')],
        'مضارع «علم» ثم آياته': pair(knows['IMPF']),
        'أمر «علم» ثم آياته': pair(knows['IMPV']),
        'اسم فقط': [classes['اسم']],
        'فعل فقط': [classes['فعل']],
        'حرف فقط': [classes['حرف']],
        'اسم وحرف معًا': [classes['اسم + حرف']],
        'اسم وفعل معًا': [classes['اسم + فعل']],
        'حروف مقطعة': [classes['حروف مقطعة']],
        'مجموع الأقسام': [sum(classes.values())],
        '«مَنْ» الموصولة ثم الشرطية ثم الاستفهامية': of('man', 'REL', 'COND', 'INTG'),
        '«مَا» الموصولة ثم الاستفهامية ثم الشرطية': of('maA', 'REL', 'INTG', 'COND'),
        '«مَا» النافية ثم الكافة ثم المصدرية ثم الزائدة في الإعراب': of('maA', 'NEG', 'PREV', 'SUB', 'SUP'),
        '«إِنْ» الشرطية ثم النافية ثم المخففة': of(IF, 'COND') + of('<in', 'NEG', 'CERT'),
        'أدوات الشرط: الحروف ثم الأسماء': split('COND'),
        'أدوات الاستفهام: الحروف ثم الأسماء': split('INTG'),
        '«إِذَا» الفجائية': of('<i*aA <i*aA2', 'SUR'),
        '«إِذًا»': [sum(lemma == '<i*FA' for _, lemma, _, _ in parts)],
        '«لَمَّا» بمعنى حين': of('lam~aA', 'T'),
        '«مَا» المصدرية': of('maA', 'SUB'),
        '«رُبَّ» في «رُبَمَا»': [sum(word == 'ربما' and tag == 'N' for tag, _, _, word in parts)],
        'اسم الفعل، مثل «هَاؤُمُ» و«هَيْهَاتَ» و«أُفٍّ»': [sum(word in ('هاؤم', 'هيهات', 'أف') for _, _, _, word in parts)],
        '«الله» دون البسملات ثم معها': [words.count('الله'), words.count('الله') + sum(strip(t).split().count('الله') for t in openings)],
        '«رحمة» بالدقيقة ثم بالمرنة': [words.count('رحمة'), sum(flexible(w) == 'رحمه' for w in words)],
        '«رحمة» ثم كل كلمات الجذر «رحم»': [words.count('رحمة'), len(roots['رحم'])],
        '«ملك» دون حركات ثم «مُلْك» بالحركات': [words.count('ملك'), sum(bool(re.fullmatch('م[\u064f\u0651]+ل\u0652ك[\u064b-\u0652]*', w)) for w in marked)],
        '«الآخرة» كاملة ثم جزءًا من كلمة': [words.count('الآخرة'), sum('الآخرة' in w for w in words)],
        'مواضع «الصلاة» ثم آيات اجتماعها مع «الزكاة»': [words.count('الصلاة'), len(both)],
        'الألف مع ضم الهمزة ثم مع فصلها': [count(simple, 'اأإآ'), count(simple, 'ا')],
        'الألف في الإملائي ثم العثماني': [count(simple, 'اأإآ'), count(uthmani, 'اأإآ')],
        'همزات العثماني: المستقلة ثم العلامة الفوقية': [sum(t.count(c) for t in uthmani.values()) for c in 'ءٔ'],
        'حروف الفاتحة 4 بالإملائي ثم العثماني': [letters(simple[1, 4]), letters(uthmani[1, 4])],
        'كلمات طه 94 بالإملائي ثم العثماني': [len(simple[20, 94].split()), len(uthmani[20, 94].split())],
        'أسماء موسومة بالتذكير أو التأنيث دون عدد، من كل الأسماء': [sum(bool(gender & set(x)) and not number & set(x) for x in nouns), len(nouns)],
        'جذوع بلا مدخل معجمي، من كل الجذوع': [sum(not any(y.startswith('LEM:') for y in x) for x in stems), len(stems)],
        'جذوع موسومة بالجنس والعدد': [sum(with_gender(f) and with_number(f) for f in pgn)],
        'جذوع موسومة بالعدد دون الجنس': [sum(with_number(f) and not with_gender(f) for f in pgn)],
        'جذوع موسومة بالجنس دون العدد': [sum(with_gender(f) and not with_number(f) for f in pgn)],
        'جذوع بلا شخص ولا جنس ولا عدد': [sum(not f for f in pgn)],
        'جذوع الأفعال ثم الموسوم منها بالشخص والعدد': [len(verb_stems), sum(bool(re.fullmatch('[123][MF]?[SDP]', f)) for f in verb_stems)],
        # Every place of the lemma قلب must be tagged feminine, or the row cannot hold
        '«قَلْب» مفردًا ومثنى ثم «قُلُوب»، وكلها موسومة مؤنثة': [sum(f in ('FS', 'FD') for f in heart), sum(f == 'FP' for f in heart)] if all(f[:1] == 'F' for f in heart) else ['not all feminine'],
        # The search by person, gender and number: counted here from the stems of the corpus, and for بئسما from its words in the simple text
        'الفعل المضارع من الجذر «علم» للمتكلم، جمع': [sum(tag == 'V' and 'STEM' in about and 'ROOT:Elm' in about and 'IMPF' in about and tagged_as(about) == '1P' for _, tag, about in segments)],
        'المدخل «جَنَّة» مثنى، ثم جمع، ثم موسومًا بالجنس وحده': [sum(tagged_as(about) == f for _, _, about in segments if 'STEM' in about and 'LEM:jan~ap' in about) for f in ('FD', 'FP', 'F')],
        '«بِئْسَمَا» للغائب، ثم الأسماء منها للغائب': [sum(verify_classes.is_a(h, sort, '3') for x in verify_classes.find('بئسما', classed, {}).values() for h in x) for sort in ('', 'noun')],
    }

if __name__ == '__main__':
    known, seen, wrong = figures(), set(), []
    for line in open(os.path.join(here, '..', '..', 'METHODOLOGY.ar.md'), encoding='utf-8'):
        cells = [c.strip() for c in line.strip().strip('|').split('|')]
        # Dates and version numbers are not counts
        if line[0] != '|' or len(cells) < 2 or not re.match(r'\d', cells[1]) or re.search(r'\d{4}$', cells[1]) and ',' not in cells[1]: continue
        name, shown = cells[0], [int(x.replace(',', '')) for x in re.findall(r'\d[\d,]*', cells[1])]
        seen.add(name)
        if known.get(name) != shown: wrong.append('%s: the document has %s, the sources give %s' % (name, shown, known.get(name)))
    wrong += ['%s: not in the document' % name for name in known if name not in seen]
    print('; '.join(wrong) or '%d rows right' % len(seen))
