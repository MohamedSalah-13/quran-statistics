/* بداية الصفحة. يربط كل ملف من ملفات الواجهة أزراره عند استيراده، ثم تُعرض النتيجة المكتوبة في الرابط.
   لا يعتمد شيء على ترتيب هذه الأسطر: ما يحتاج إلى ملف آخر من الواجهة يُستدعى هنا بعد استيرادها كلها */
import './ui/controls.js';
import './ui/links.js';
import './ui/results.js';
import './ui/ranking.js';
import './ui/terms.js';
import './ui/extras.js';
import './ui/charts.js';
import './export/excel.js';
import './ui/highlights.js';
import './ui/word-info.js';
import './ui/verses.js';
import './ui/install.js';
import './ui/explore.js';
import './ui/explain.js';
import './ui/term.js';
import './ui/company.js';
import './ui/concordance.js';
import './ui/library.js';
import './ui/reading.js';
import {follow} from './ui/links.js';
import {applyReading} from './ui/reading.js';

applyReading();
follow();
