<div dir="rtl">

# إحصاء القرآن الكريم

صفحة ويب تفاعلية لإحصاء حروف القرآن الكريم وكلماته وجذورها، في ملف واحد يعمل دون إنترنت.

[![Check the numbers](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml/badge.svg)](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml)
[![License](https://img.shields.io/github/license/MohamedSalah-13/quran-statistics)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/MohamedSalah-13/quran-statistics)](https://github.com/MohamedSalah-13/quran-statistics/commits/main)
![HTML5](https://img.shields.io/badge/HTML5-single_file-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-no_libraries-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-build-5FA04E?logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)

[English](README.md) | **العربية**

<img src="docs/screenshots/ar/01-home.png" alt="الصفحة: أعمدة الحروف، والجذور الأكثر ورودًا، وعدد حرف الباء" width="800">

**افتح الصفحة: <https://quran.hamzasoftware.com/>**

## عن المشروع

اختر حرفًا، أو ابحث عن كلمة أو جذرها، لترى كل آية ورد فيها مع تظليل المطابق. تعد الصفحة في القرآن كله، أو في أي سورة أو جزء، أو في السور المكية أو المدنية، وترسم النتيجة على السور الـ114.

الصفحة ملف واحد هو `index.html`. يمكنك أيضًا تنزيله وفتحه في المتصفح مباشرة، فهو لا يحتاج إلى خادم ولا إلى إنترنت.

## المزايا

- **الحروف:** عدد مرات ورود كل حرف والآيات التي ورد فيها.
- **الكلمات والعبارات:** كلمة كاملة أو جزء من كلمة، مع قائمة بالكتابات المطابقة.
- **الجذور:** اكتب جذرًا مثل «رحم»، أو أي كلمة منه، لترى كل كلمات الجذر وعدد مرات كل منها.
- **الضغط على كلمة:** اضغط على أي كلمة في آية لترى جذرها وعدد مرات وروده، ثم اعرض كل آياته. زر الرجوع في المتصفح يعيدك إلى الآية نفسها.
- **السياق:** زر بجانب كل آية في النتيجة يعرض ما قبلها وما بعدها من السورة، آيتين من كل جهة، ثم خمسًا أخرى في كل مرة.
- **الأكثر ورودًا:** أكثر 50 جذرًا أو كلمة في القرآن كله أو في سورة أو جزء أو في المكي أو المدني، والضغط على أي منها يعرض آياته.
- **التصفية:** بالسورة، وبالجزء، وبالمكي والمدني، ويمكن الجمع بينها.
- **رسمان:** الإملائي والعثماني. تكتب الكلمة بالإملاء المعتاد فتظهر في الرسمين.
- **خط قرآني:** خط الآيات موجود داخل الصفحة، فيظهر شكلها نفسه على كل جهاز، حتى دون إنترنت.
- **الرسم البياني:** التوزيع على السور الـ114، بالعدد أو بالنسبة من السورة.
- **ملف Excel:** تنزيل كل آيات النتيجة مع عدد كل سورة.
- **الروابط:** يحفظ رابط الصفحة الحرف أو الكلمة والتصفية والرسم، فيفتح الرابط المنسوخ النتيجة نفسها.
- **المقارنة:** أضف حرفًا أو كلمة ثانية إلى الرسم نفسه، الأول فوق الخط والثاني تحته بمقياس واحد.
- **قواعد العد:** ضم الهمزات أو فصلها، واحتساب البسملة في أوائل السور أو تركها. القواعد كلها مكتوبة أسفل الصفحة.

## الجديد

**مزايا جديدة**

- سياق الآية: اعرض الآيات التي قبل أي آية في النتيجة وبعدها، ووسّعه خمس آيات في كل مرة.
- اضغط على أي كلمة في آية لترى جذرها وأعداده، ثم اعرض كل آياته.
- الجذور والكلمات الأكثر ورودًا، في القرآن كله أو فيما اخترته من سور أو أجزاء.
- البحث بالجذر.

**تحسينات**

- انتقلت الصفحة إلى عنوانها الخاص: <https://quran.hamzasoftware.com/>.
- تظهر الآيات بخط قرآني موجود داخل الصفحة، فيبقى شكلها واحدًا في كل مكان حتى دون إنترنت.
- يُفحص كل رفع: تُقارن الأرقام التي تعرضها الصفحة بأعداد محسوبة بطريقة مستقلة.

## صور من الصفحة

| | |
|---|---|
| <img src="docs/screenshots/ar/02-root.png" alt="البحث بجذر مع كلماته ورسمه البياني" width="400"><br>البحث بالجذر ورسمه البياني | <img src="docs/screenshots/ar/03-compare.png" alt="مقارنة كلمتين على رسم واحد" width="400"><br>كلمتان على رسم واحد |
| <img src="docs/screenshots/ar/04-verses.png" alt="آيات مظلل فيها المطابق بالرسم العثماني" width="400"><br>تظليل المطابق بالرسم العثماني | <img src="docs/screenshots/ar/05-press-word.png" alt="النافذة التي تظهر عند الضغط على كلمة" width="400"><br>الضغط على كلمة يعرض جذرها |
| <img src="docs/screenshots/ar/06-context.png" alt="الآيات التي قبل الآية وبعدها" width="400"><br>سياق الآية | <img src="docs/screenshots/ar/07-top-words.png" alt="الكلمات الأكثر ورودًا في سورة" width="400"><br>الكلمات الأكثر ورودًا في سورة |

## التقنيات المستخدمة

- **الصفحة:** ملف HTML واحد بلغة JavaScript وتنسيق CSS، دون مكتبات ودون أي طلب من الشبكة. النصوص والجذور والخط كلها داخله.
- **البناء:** Node.js دون أي حزم.
- **الفحص:** ملفات Python 3 تعد من النصوص مباشرة، وملف Node.js يقارن أعدادها بالصفحة في Chrome أو Edge دون واجهة.
- **الفحص الآلي والاستضافة:** يشغّل GitHub Actions الفحص عند كل رفع، وتُنشر الصفحة على GitHub Pages.

## محتويات المشروع

| المسار | المحتوى |
|---|---|
| `index.html` | الصفحة الجاهزة. تُولَّد آليًا فلا تعدلها يدويًا |
| `build/template.html` | محتوى الصفحة وتنسيقها وبرمجتها |
| `build/build.mjs` | يضع النصين والجذور والخط داخل القالب |
| `build/roots.mjs` | يربط كل كلمة في النص الإملائي بجذرها، ويتوقف إذا اختلف المصدران |
| `build/check.mjs` | يقارن الصفحة بالأعداد المستقلة |
| `build/verify_*.py` | فحوص مستقلة للنصين وللأعداد |
| `source-text/` | نصا Tanzil وملف Quranic Arabic Corpus دون تغيير |
| `source-font/` | خط الآيات ورخصته دون تغيير |
| `docs/screenshots/` | الصور المعروضة في هذا الملف |

## البناء

عدّل `build/template.html` ثم شغّل الأمر التالي (يحتاج إلى Node.js فقط):

</div>

```
node build/build.mjs
```

<div dir="rtl">

## التحقق من الأرقام

أمر واحد يفتح الصفحة في متصفح مخفي ويقارن ما تعرضه بأعداد محسوبة بطريقة مستقلة (يحتاج إلى Python 3 وإلى Chrome أو Edge):

</div>

```
node build/check.mjs
```

<div dir="rtl">

يشغله GitHub عند كل رفع. ويفشل أيضًا إذا تغير أحد النصوص المصدرية أو ملف الخط، أو إذا لم يُعد بناء `index.html`.

وتعد ملفات Python التي يعتمد عليها من النص مباشرة دون استخدام برمجة الصفحة:

</div>

```
python -I build/verify_counts.py source-text/quran-simple.txt
python -I build/verify_counts.py source-text/quran-uthmani.txt
python -I build/verify_filters.py
python -I build/verify_words.py "رحمة" "رب العالمين"
python -I build/verify_roots.py رحم قول
python -I build/verify_top.py 12
python -I build/verify_press.py 20:94
```

<div dir="rtl">

أما `build/verify_source.py` فيقارن النص بمصدر ثانٍ على الإنترنت، فيحتاج إلى اتصال. ويفحص `build/verify_excel.py file.xlsx` ملف Excel بعد تنزيله، ويحتاج إلى حزمة `openpyxl`.

| الحروف دون البسملات الافتتاحية الـ112 | المجموع |
|---|---|
| الرسم الإملائي | 330,709 |
| الرسم العثماني | 326,159 |

## المصادر

نص القرآن الكريم من [مشروع تنزيل (Tanzil)](https://tanzil.net)، النسخة 1.1، منقول دون تغيير بترخيص [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). لا يسمح المشروع بتغيير النص، ويطلب ذكر المصدر مع رابط إلى tanzil.net.

الجذور من [Quranic Arabic Corpus](http://corpus.quran.com)، التحليل الصرفي الإصدار 0.4، حقوقه لـ Kais Dukes عام 2011، برخصة GNU GPL. الملف `source-text/quranic-corpus-morphology-0.4.txt` نسخة مطابقة للأصل: شروطه المكتوبة في أوله لا تسمح بتغييره، وتطلب ذكر المصدر مع رابط إلى corpus.quran.com. يعطي الملف جذرًا لـ 49,968 كلمة من 77,800 في النص الإملائي، والباقي حروف وضمائر وكثير من الأعلام.

خط الآيات هو [Scheherazade New](https://software.sil.org/scheherazade/)، الإصدار 4.500، حقوقه لـ SIL Global من 1994 إلى 2026، برخصة [SIL Open Font License 1.1](source-font/OFL.txt). حروفه متجاورة فيقع التظليل على الحرف نفسه، أما خطوط مثل Amiri Quran فترسم بعض الحروف فوق بعض. الرخصة تحجز اسم الخط، لذلك يجب أن يبقى الملف كما نُشر، فلا تحوّله ولا تختصره.

## الرخصة

حقوق النشر 2026 MohamedSalah-13. الكود برنامج حر برخصة [GNU GPL](LICENSE)، الإصدار 3 أو أحدث. ولا تشمل الرخصة ملفات `source-text/` و`source-font/`، فنصا القرآن الكريم وملف الجذور والخط على شروطها المذكورة أعلاه.

</div>
