// The window that explains a result. This runs inside the page, where T holds the page's own functions.
// Its numbers are read from the text of the window and compared in check.mjs with verify_explain.py
export async function checkExplain(T, LINKS, step) {
  const $ = id => document.getElementById(id), out = {}, number = t => +t.replace(/[^\d]/g, '');
  const go = hash => { history.replaceState(null, '', '#' + hash); T.follow(); };
  const read = () => {
    $('counting').click();
    if (!$('viewer').open || $('viewTitle').textContent !== 'كيف حُسب هذا الرقم؟') throw new Error('the window does not open ' + location.hash);
    const rows = new Map([...document.querySelectorAll('#viewBody .facts > div')].map(r => [r.querySelector('dt').textContent, [...r.querySelector('dd').children].map(x => x.textContent).join('\n')]));
    rows.set('title', document.querySelector('#viewBody .headline').textContent);
    $('closeView').click(); return rows;
  };
  // «مرة واحدة», «سورتان» and the like are written without a digit
  const amount = t => /^\S+ واحدة$/.test(t) ? 1 : /^(سورتان|آيتان|آيتين|كلمتين)$/.test(t) ? 2 : number(t);
  const share = (rows, name) => { const m = new RegExp(`${name}: ([\\d,]+) من ([^،]+)، أي (.+?)\\.(?: |$)`, 'm').exec(rows.get('النسبة') || ''); return m ? [number(m[1]), amount(m[2]), m[3]] : null; };
  let off = '';
  for (const link of LINKS) {
    step('explaining ' + link); go(link);
    const rows = read(), letter = !T.st.word, count = share(rows, letter ? 'من الحروف' : 'من الكلمات'), verses = share(rows, 'من الآيات'), title = $('line1').textContent;
    const surahs = amount(/: ([^:]+)، و[^،]+\.$/.exec(rows.get('النطاق').split('\n')[0])[1]), bas = number(/في هذا العدد: ([\d,]+)/.exec(rows.get('البسملة'))?.[1] || '0');
    out['explained, ' + link] = `${count ? `count ${count[0]} of ${count[1]} | ` : ''}verses ${verses[0]} of ${verses[1]}${T.st.duo ? '' : ` | basmala ${bas}`} | surahs ${surahs}`;
    // The window repeats the result: its title, and the same shares as the line under it
    const under = $('line2').textContent;
    for (const x of [count, verses]) if (x && (Math.abs(x[0] / x[1] * 100 - parseFloat(x[2].replace('أقل من 0.01', '0'))) > .051 || !under.includes(x[2]))) off ||= `${link}: ${x.join(' ')} under ${under}`;
    if (rows.get('title') !== title) off ||= `${link}: ${rows.get('title')}`;
  }
  out['explained shares'] = off || 'the same as the line of the result';

  step('the rules in the explanation');
  const says = (link, ...facts) => {
    go(link); const rows = read();
    for (const [name, text] of facts) {
      const got = rows.get(name);
      if (text === null ? got !== undefined : !got?.includes(text)) off ||= `${link}: «${name}» is ${got}`;
    }
  };
  off = '';
  const roots = 'Quranic Arabic Corpus';
  says('', ['المطابقة', 'كل موضع فيه حرف الباء'], ['الهمزة', null], ['النوع', null], ['الرسم', 'يتبع عدد الحروف'], ['البسملة', 'غير محتسبة'], ['المصدر', '(Tanzil) الإملائي، النسخة 1.1']);
  says('letter=ا', ['الهمزة', 'مضمومة']);
  says('letter=ء&hamza=apart&text=uthmani', ['الهمزة', 'مفصولة'], ['المصدر', '(Tanzil) العثماني، النسخة'], ['الرسم', 'العثماني. ']);
  says('word=رحمة', ['المطابقة', 'من أولها إلى آخرها'], ['مطابقة الكتابة', 'تلقائية. طابقت حروفها النص الإملائي'], ['التشكيل', 'لا أثر له'], ['الرسم', 'للعرض فقط']);
  says('word=صلوة', ['مطابقة الكتابة', 'النص العثماني'], ['المصدر', 'الإملائي والعثماني']);
  says('word=رحمه&mode=flexible', ['مطابقة الكتابة', 'مرنة بالإملائي. المطابقة المرنة تجمع']);
  says('word=مُلْك&mode=marked', ['التشكيل', 'الحركات المكتوبة فقط'], ['مطابقة الكتابة', 'بالحركات المكتوبة. طابقت']);
  says('word=مَلِكِ&mode=vocalized', ['التشكيل', 'كل الحركات']);
  says('word=زززز', ['مطابقة الكتابة', 'ولم ترد'], ['النسبة', null], ['title', 'لم ترد']);
  says('word=كتاب&match=part', ['المطابقة', 'تحتوي على «كتاب»']);
  says('word=رب+العالمين', ['وحدة العد', 'موضع العبارة'], ['المطابقة', 'متتالية']);
  says('word=ع+ل+م', ['المطابقة', 'إلى الجذر «علم»'], ['الكتابة والتشكيل', 'لا أثر لهما'], ['التشكيل', null], ['المصدر', roots]);
  says('word=ع+ل+م&verb=past', ['النوع', 'الأفعال الماضية وحدها'], ['النوع', 'لا زمن المعنى'], ['الشخص والجنس والعدد', null]);
  says('word=ع+ل+م&verb=present&person=first&number=plural', ['النوع', 'الأفعال المضارعة وحدها'], ['الشخص والجنس والعدد', 'وسم المصدر أصلها: للمتكلم، جمع،'], ['الشخص والجنس والعدد', 'لا يُستنتج ما لم يوسم']);
  says('word=ابن&person=second', ['الشخص والجنس والعدد', 'للمخاطب'], ['النوع', null], ['المصدر', roots]);
  says('word=الله&and=ق+و+ل&andgender=feminine', ['الجذر «قول» (مؤنث)', 'الشخص والجنس والعدد: المواضع التي وسم المصدر أصلها: مؤنث']);
  says('word=كتاب&match=lemma', ['المطابقة', 'إلى المدخل المعجمي «كِتَٰب»، مهما اختلفت صيغتها'], ['الكتابة والتشكيل', 'فالمدخل من ملف التحليل'], ['مطابقة الكتابة', null], ['المصدر', roots], ['title', 'المدخل «كِتَٰب»']);
  says('word=الصلاة&and=زكاة&andmatch=lemma', ['المدخل «زَكَوٰة»', 'ينسبها المصدر إلى المدخل المعجمي'], ['المصدر', roots]);
  says('word=ما&type=particle', ['النوع', 'لم يراجعها متخصص بعد'], ['المصدر', roots]);
  says('word=ما', ['النوع', null], ['المصدر', '1.1.']);
  says('word=الصلاة&and=ز+ك+و', ['وحدة العد', 'تُعد الآية مرة واحدة'], ['«الصلاة»', 'من أولها إلى آخرها'], ['الجذر «زكو»', 'ينسبها المصدر'], ['المصدر', roots]);
  says('word=الله&and=الله', ['«الله»', 'من أولها إلى آخرها'], ['وحدة العد', 'بأي ترتيب.']);
  says('word=الصلاة&and=الزكاة&order=first&gap=1', ['وحدة العد', 'والأولى قبل الثانية، وبينهما كلمة واحدة على الأكثر.'], ['وحدة العد', 'بتقسيم النص الإملائي'], ['وحدة العد', 'يسبق موضعٌ'], ['title', '«الصلاة» قبل «الزكاة»، بينهما كلمة واحدة على الأكثر']);
  says('word=الله&and=الله&order=second', ['وحدة العد', 'والثانية قبل الأولى.'], ['وحدة العد', 'تحقق ذلك وحدها']);
  says('word=الصلاة&and=الزكاة&and3=ح+ج+ج&and3match=root&and3op=not', ['وحدة العد', 'إذا ورد فيها «الصلاة»، و«الزكاة»، في موضعين لا يشتركان في كلمة، ولم يرد فيها الجذر «حجج».'], ['بدون الجذر «حجج»', 'ينسبها المصدر'], ['المصدر', roots]);
  says('word=رحمة&and=مغفرة&andop=or&and3=الله&and4=عذاب&and4op=not', ['وحدة العد', 'إذا ورد فيها «رحمة» أو «مغفرة»، و«الله»، في موضعين لا يشتركان في كلمة، ولم يرد فيها «عذاب».'], ['أو «مغفرة»', 'من أولها إلى آخرها'], ['بدون «عذاب»', 'من أولها إلى آخرها']);
  says('word=غفور&match=part&and=رحيم&andmatch=part&gap=0', ['وحدة العد', 'بأي ترتيب، وهما متجاورتان لا كلمة بينهما.']);
  says('word=الله&with=الرحيم', ['المقارنة', '«الرحيم»: ']);
  says('letter=ب&with=ت', ['المقارنة', 'التاء: ']);
  says('surah=1.112-114', ['النطاق', '(الفاتحة، الإخلاص، الفلق، الناس): 4 سور، و22 آية']);
  says('juz=2&place=madani', ['النطاق', 'الجزء وحدها'], ['النطاق', '86 سورة مكية و28 مدنية']);
  go('');
  out['rules in the explanation'] = off || 'each result names its own';
  const link = ($('counting').click(), document.querySelector('#viewBody .facts a'));
  out['version of the methodology on the page'] = link.textContent.match(/[\d.]+$/)[0] + ' ' + link.href; $('closeView').click();
  return out;
}
