# Quran statistics

An interactive Arabic web page for letter, word and root statistics of the Holy Quran, in one file that works offline.

[![Check the numbers](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml/badge.svg)](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml)
[![License](https://img.shields.io/github/license/MohamedSalah-13/quran-statistics)](LICENSE)
[![Last commit](https://img.shields.io/github/last-commit/MohamedSalah-13/quran-statistics)](https://github.com/MohamedSalah-13/quran-statistics/commits/main)
![HTML5](https://img.shields.io/badge/HTML5-single_file-E34F26?logo=html5&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-no_libraries-F7DF1E?logo=javascript&logoColor=black)
![Node.js](https://img.shields.io/badge/Node.js-build-5FA04E?logo=nodedotjs&logoColor=white)
![Python](https://img.shields.io/badge/Python-3-3776AB?logo=python&logoColor=white)

**English** | [العربية](README.ar.md) | [Project roadmap (Arabic)](ROADMAP.md) | [Counting methodology (Arabic)](METHODOLOGY.ar.md)

<img src="docs/screenshots/ar/01-home.png" alt="The page: letter bars, the most frequent roots and the count of the letter ب" width="800">

**Open the page: <https://quran.hamzasoftware.com/>**

## About

Pick a letter, or search for a word or its root, to see every verse that contains it, with the match shaded. The page counts over the whole Quran or any surah, juz or the Meccan or Medinan surahs, and draws the result on a chart of the 114 surahs.

It is a single file, `index.html`. You can also download it and open it in a browser: it needs no server and no internet connection. The page itself is in Arabic.

## Features

- **Letters:** how often each letter occurs, and the verses it occurs in.
- **Words and phrases:** whole word or part of a word, with a list of the spellings that matched.
- **Spelling controls** — Choose automatic, exact simple, exact Uthmani, flexible simple, partial vowel or full vowel matching independently for each term, including comparisons. Links and Excel exports retain the selections.
- **Roots:** type a root such as «رحم», or any word from it, to see every word of that root and how often each one occurs.
- **Dictionary words:** type a word and choose «المدخل» to see all its forms with whatever is joined to them, without the other words of the root. [The dictionary word «كِتَٰب»](https://quran.hamzasoftware.com/#word=كتاب&match=lemma) occurs 260 times, the root «كتب» 319. When several dictionary words share the letters, the page shows them all, such as «مُلْك», «مَلَك» and «مَلِك».
- **A page for every root and every word:** its types, spellings and vowelled forms, its first and last verse, and its spread over the surahs, Makki and Madani, with a link to share, such as [the root علم](https://quran.hamzasoftware.com/#word=ع+ل+م&page=1).
- **How was this number counted?** A button under every result shows its own rules: the unit, the matching, the vowel marks, the scope, the basmala, what the share is taken of, and the source with its version.
- **Word type and verb tense:** keep only the nouns, the verbs or the particles of a word or a root, or only the past, the present or the imperative, with the count of each verb form. «ما», for one, is a noun 774 times and a particle 239 times. The choice works with two words in one verse and with comparisons, and links, favourites and Excel files keep it.
- **Person, gender and number:** keep only the places of a word, a root or a dictionary word that the corpus tags as first, second or third person, masculine or feminine, or singular, dual or plural, one of each or with a word type. The present of «علم» for "we" is there 14 times, and «جَنَّة» is dual 8 times. Nothing is guessed: a noun tagged with a gender and no number is not counted as singular.
- **Two words in one verse:** add a second word or root to a search, such as «الصلاة» with «الزكاة», to see only the verses that contain both, in any order. Each term has its own colour and its own way of matching, and the result says how many verses have both, in the whole Quran and in the chosen surahs.
- **Order and distance between the two words:** ask for one before the other, and for the most words that may stand between them. [«غفور» comes right before «رحيم»](https://quran.hamzasoftware.com/#word=غفور&match=part&and=رحيم&andmatch=part&order=first&gap=0) in 71 verses, and «رحيم» right before «غفور» in one.
- **Three words or more, «or» and «without»:** add up to five words, each with or in place of the first, or not in the verse at all, and each with its own way of matching. [«الصلاة» without «الزكاة»](https://quran.hamzasoftware.com/#word=الصلاة&and=الزكاة&andop=not) is in 31 verses, and «الصلاة» with «الزكاة» and «الله» in 14.
- **What stands with a word:** a button under the result lists the words and roots that occur with it in its verses, or before or after it within a distance you choose, with the number of verses and of places for each. [«الصلاة»](https://quran.hamzasoftware.com/#word=الصلاة&near=roots) occurs in 55 verses, and the root «قوم» in 48 of them. Press a row to see the verses where they meet.
- **Every place in a line:** a button under the result shows each of its places in a line, the term in a fixed column with the words before and after it, in the order of the mushaf or [by the word after it](https://quran.hamzasoftware.com/#word=الصلاة&lines=after) or before it. Press the name of the surah to see the whole verse.
- **Press a word:** press any word in a verse to see its type, such as a noun, a preposition or a past verb with its form, its person, gender and number where the corpus tags them, and its root and dictionary word with how often each occurs. Then open all of their verses, or the verbs of the root in the same tense. The browser's back button returns to the same verse.
- **Context:** show the verses before and after any verse of the result, two on each side and then five more at a time.
- **Copy and share a verse:** copy any verse of the result with its surah and number, or open WhatsApp with it ready to send.
- **Most frequent:** the top 50 roots or words of the Quran, a surah, a juz or the Meccan or Medinan surahs. Each one opens its verses.
- **Filters:** by surah, by juz, and by Meccan or Medinan surahs. Filters combine.
- **Two spellings:** the simple (imlaei) text and the Uthmani text. A word typed in everyday spelling is found in both.
- **Quran font:** the verses use a font that is inside the page, so they look the same on every device, with no connection.
- **Chart:** distribution over the 114 surahs, as a count or as a share of the surah.
- **Excel file:** download every verse of the result, with the count for each surah.
- **Links:** the address keeps the letter or word, the filters and the spelling, so a copied link opens the same result.
- **Phone app:** install the page on a phone or a computer, with its own icon. After it is opened once it works without a connection, and with one it shows the latest version.
- **Comparison:** put a second letter or word on the same chart, one above the line and one below it, on one scale. The two need not meet in any verse.
- **Counting rules:** join or separate hamza forms, and count or skip the basmala at the start of surahs. All rules are written at the foot of the page.
- **Notes and ideas:** the address at the foot of the page, quran@hamzasoftware.com, opens your own mail program with a subject and the link of the result on screen, which you can remove before sending. A button copies the address. The page itself sends nothing.

## Statistics and comparison

- The overview follows the active filters and opening basmala rule. Letter totals use the displayed script. Words are counted using the simple text, including particles and pronouns, with vowel marks removed.
- Open any surah for verse lengths, averages, frequent opening and closing words, letter counts and exclusive words. For example, see [Al-Fatihah](https://quran.hamzasoftware.com/#profile=1).
- Compare two full surahs independently of the active juz. Browse shared words and roots or those found in just one of the two. Switch between counts and rates per thousand words. Try [surahs 112 and 113](https://quran.hamzasoftware.com/#compare=112.113).
- Find words or roots occurring once or twice in the selected scope. For a subset, the exclusive filter shows terms that never occur outside it, even if repeated inside it.
- On smaller screens, collapse the letter panel, enlarge the chart or sort the distribution table. Reading preferences control font size and theme.
- Favorites keep the search with its filters. The last 30 distinct searches with results are stored in this browser. Pause or clear the history or remove individual entries. If browser storage is unavailable, changes last for the current page only.

## Choosing a spelling

Automatic search tries whole words in the simple text and then the Uthmani text before folding letters. For example, «صلوة» finds two occurrences in 24:58. A separate button shows the flexible match «صَلُّوهُ» in 69:31. Switching the displayed script leaves the search unchanged.

Exact modes restrict searches to one script and keep a zero whole-word result until you choose a partial or root search. Vowel marks are ignored, and a typed dagger alif is respected in exact modes. Flexible matching groups «أ إ آ ا», «ؤ و», «ئ ى ي» and «ة ه» even when an exact spelling exists. For example, searching for «رحمة» gives 34 exact matches and 35 flexible matches including «رحمه».

Use «بالحركات المكتوبة» to require only the marks you type, for example «مَلِك» versus «مُلْك». Use «بالتشكيل الكامل» to require all vowel marks, tanwin, shadda and sukun, including word endings. Pause marks are ignored. These modes leave root searches unchanged.

The surah filter and numeric surah and juz link parameters accept digits such as ١١٤, ۱۱۴ and 114.

## What's New

Phases 1 and 2 are live. The [Arabic roadmap](ROADMAP.md) links to the release checks and lists the proposed priorities for phases 3 and 4.

- Each [surah](https://quran.hamzasoftware.com/surah/) and each [letter](https://quran.hamzasoftware.com/letter/) has a small page of its own with its counts, which search engines can read.
- Choose the nouns, the verbs or the particles among the places of a word such as «ما» or a root such as «علم».
- Choose the places of one person, gender or number, such as the present of «علم» for "we", or the dual of «جَنَّة».
- Press any word to see its type, the tense, form and voice of a verb, and the person, gender and number the corpus gives it. Where it gives a gender and no number, the card says the number is not set.
- Find the verbs of a root such as «علم» in the past, the present or the imperative, and see their forms.
- Explore scope totals, surah profiles, comparisons, and rare words and roots.
- Search with partial or full vowel marks, save results, and adjust the theme and verse size.
- Automated checks cover ambiguous spellings, surah and juz statistics, and Excel exports before deployment.

**Earlier features**

- Copy a verse with its surah and number, or send it on WhatsApp.
- Search for two words together, or a word with a root, and see the verses that contain both.
- An address for notes and ideas at the foot of the page. It opens your mail program with the link of the result you are looking at.
- Install the page as an app that works without a connection, and a preview picture when its link is sent.
- Context around a verse: open the verses before and after any verse of the result, and widen it five verses at a time.
- Press any word in a verse to see its root and its counts, then open all of its verses.
- The most frequent roots and words, for the whole Quran or for the surahs, juz or part you chose.
- Search by root.

**Improved**

- The page moved to its own address: <https://quran.hamzasoftware.com/>.
- The verses are shown in a Quran font that is part of the page, so they look the same everywhere, even offline.
- Every push is checked: the numbers the page shows are compared with independent counts, and a version that fails is not published.
- When the check stops because the page gives no answer, it now says at which step, and it fails at once if the browser closes by itself.

**Fixed**

- The «السياق» (context) button no longer runs into a short count such as «مرتان».

## Screenshots

| | |
|---|---|
| <img src="docs/screenshots/ar/02-root.png" alt="A root search with its words and chart" width="400"><br>Root search and its chart | <img src="docs/screenshots/ar/03-compare.png" alt="Two words compared on one chart" width="400"><br>Two words on one chart |
| <img src="docs/screenshots/ar/04-verses.png" alt="Verses with the match shaded, Uthmani text" width="400"><br>Shaded verses, Uthmani text | <img src="docs/screenshots/ar/05-press-word.png" alt="The window shown when a word is pressed" width="400"><br>Pressing a word shows its root |
| <img src="docs/screenshots/ar/06-context.png" alt="The verses before and after a verse" width="400"><br>Context around a verse | <img src="docs/screenshots/ar/07-top-words.png" alt="The most frequent words of a surah" width="400"><br>Most frequent words of a surah |
| <img src="docs/screenshots/ar/08-install-notes.png" alt="The foot of the page: installing it as an app, and the address for notes" width="400"><br>Installing the app, and the address for notes | <img src="docs/screenshots/ar/09-together.png" alt="The verses that contain two words, each in its own colour" width="400"><br>Two words in one verse |

## Tech Stack

- **Page:** one HTML file with plain JavaScript and CSS, no libraries. The texts, the roots and the font are inside it, so it needs nothing else to work.
- **Installed app:** a web app manifest and a small service worker, `sw.js`, that keeps the last copy of the page so it opens without a connection. With a connection the page always comes from the site.
- **Build:** Node.js and one package, [esbuild](https://esbuild.github.io), which joins the source files into one script. It is needed only to build: the page itself uses no library.
- **Checks:** Python 3 scripts that count straight from the texts, and Node.js scripts that compare them with the page in headless Chrome or Edge and open the installed page with the site down, changed, silent and failing.
- **CI and hosting:** GitHub Actions runs the checks on every push, and publishes the page on GitHub Pages only after they pass.

## Project layout

| Path | Contents |
|---|---|
| `METHODOLOGY.ar.md` | The counting rules with a version number, and why two counts may differ, in Arabic. The check works out the numbers in its tables again |
| `ROADMAP.md` | Milestones, completed work, remaining tasks and proposed improvements in Arabic |
| `index.html` | The finished page. It is generated, so do not edit it by hand |
| `src/template.html` | Page markup, and the order of the styles. It has no text: each `{{name}}` is a text of `src/wording/page.js` |
| `src/main.js` | Where the script of the page starts: it imports the interface, then shows the result written in the link |
| `src/styles/` | Colours, page and mobile styles |
| `src/pages/` | Styles of the static pages |
| `src/core/` | Text loading, alignment, spelling, roots and counts. It knows nothing of the page: what to count, and in which surahs, is passed to it |
| `src/state/` | What the reader has chosen: the search, the surahs, the script and the rules of counting. In `terms.js`, the model of a search term and how it is written in a link |
| `src/wording/` | Every text of the interface and the workbook, in Arabic. `page.js` has the texts of the template, `names.js` the names of what the counting code knows by codes, and the other files the texts of the results, the windows and the workbook |
| `src/ui/` | Filters, search controls, links, charts and verses |
| `src/export/excel.js` | Browser workbook generation |
| `test/core/` | Fast tests of the counting, and of the search terms and their links, without a browser. They also stop the counting code from using the page |
| `test/page/check_overview.mjs` and `test/reference/verify_overview.py` | Check surah and juz summaries, vowels, dialogs and saved results |
| `test/page/check_search.mjs` | Browser checks for spellings, digits, links and workbook downloads |
| `test/page/check_verbs.mjs` | Checks the verbs of every root, and the buttons and links for word types and tenses on the page |
| `test/page/check_explain.mjs` and `test/reference/verify_explain.py` | The window that explains a result: its counts, what they are shares of, and its rules |
| `test/page/check_term.mjs` and `test/reference/verify_term.py` | The page of every root and every word, its buttons and its links |
| `test/page/check_company.mjs` and `test/reference/verify_company.py` | What stands with a result: its words and roots, its rows and its links |
| `test/page/check_lines.mjs` and `test/reference/verify_lines.py` | Every place in a line: the lines and their orders, the whole verse, the links |
| `test/page/check_terms.mjs` and `test/reference/verify_pairs.py` | Three words or more, «or» and «without»: the verses of each join, typing, the link, the history and the colours |
| `test/page/check_lemmas.mjs` and `test/reference/verify_lemmas.py` | The dictionary word of every word, the one chosen for each spelling, and its buttons and links |
| `build/build.mjs` | Puts the two texts, the roots and the font inside the template |
| `build/template.mjs` | Puts the texts of `src/wording/page.js` in the template, and stops if a name has no text |
| `build/bundle.mjs` | Joins the files that `src/main.js` imports into the script of the page. It stops if a file uses a name that nobody declared, or if the counting code reaches for the browser |
| `build/core.mjs` | Gives the counting code its texts in Node.js, for the static pages and the fast tests |
| `package.json`, `package-lock.json`, `.npmrc` | The commands of the project and the exact version of esbuild. No package may run a script when it is installed |
| `build/pages.mjs` | Makes `_site`, the folder that is published: the page, a static page for each surah and each letter, the counting rules, and the sitemap. GitHub runs it when it publishes, and Git ignores the folder |
| `build/roots.mjs` | Matches each word of the simple text to its root and dictionary word, and stops if the two sources disagree |
| `build/morphology.mjs` | Packs the type of each word, the tense, form and voice of each verb, the person, gender and number of each stem, and the dictionary word of each word into the page. `src/core/morphology.js` and `src/core/lemmas.js` read it |
| `manifest.webmanifest`, `sw.js` | The name and icons of the installed app, and the copy it keeps to open without a connection |
| `images/` | The icons and the preview picture of the link. Drawn by `build/images.mjs` |
| `build/images.mjs` | Draws the icons and the preview picture. Run it only after changing it |
| `test/check.mjs` | Compares the page with the independent counts |
| `test/page/check_app.mjs` | Opens the page with the site up, down, changed, silent and failing. `check.mjs` runs it |
| `test/page/check_contrast.mjs` | Opens the page in the high contrast mode of the system, and checks that the marked words, the bars, the pressed buttons and the edges of the fields are still seen. `check.mjs` runs it |
| `test/page/check_pages.mjs` and `test/reference/verify_pages.py` | Every number on the static pages, their titles and links, and the sitemap. `check.mjs` runs them |
| `build/browser.mjs` | Finds Chrome or Edge for the checks and the pictures, and says where a page stopped if it gives no answer |
| `test/reference/verify_methodology.py` | Works out every number in the tables of the methodology again |
| `test/reference/verify_kinds.py` | Reads the type of every word, the form of its verb and its person, gender and number from the corpus file, and the name its card shows, to compare the page with |
| `test/reference/verify_classes.py` | Sorts the words into nouns, verbs and particles from the corpus file, by the rule written in the methodology, and finds those of each person, gender and number, to compare the page with |
| `test/reference/verify_verbs.py` | Counts verbs by root and tense from the corpus file, to compare the page with |
| `test/reference/verify_*.py` | Independent checks of the texts and the counts |
| `source-text/` | The two Tanzil texts and the Quranic Arabic Corpus file, unchanged |
| `source-font/` | The font of the verses and its licence, unchanged |
| `docs/screenshots/` | The pictures in this file |

The code goes in one direction: `core`, then `state`, `wording`, and `ui` with `export`. A file imports only from its own layer and those before it. Each file names what it takes from the others in the `import` lines at its top. The counting code takes its texts through `src/core/source.js`: `src/ui/dom.js` gives them in the page, and `build/core.mjs` in Node.js. The words of a search are one list, `st.terms`, and every one of them has the same fields: a new choice is added to `newTerm`, `putTerms` and `readTerms` in `src/state/terms.js`, and then to the boxes that show it. The order of the keys in a link may not change, because favourites and the history compare its text. A new file is in the page once another file imports it, and the fast tests fail if none does.

No text of the interface is written outside `src/wording/`: the other files take it by name, as in `texts.showLess`, and a text with numbers in it is a function that receives them. The fast tests fail if a text is written elsewhere, if nothing uses a text, or if a code has no name. The names of the surahs and the letters stay in `src/core/text.js`, and the static pages have their own texts in `build/pages.mjs`.

## Build

Install the bundler once, with Node.js 20.11 or later. It goes into `node_modules`, which Git ignores:

```
npm ci
```

Then edit the files under `src/` and build. The build puts the sources, the texts and the font into one offline HTML file:

```
node build/build.mjs
```

The static pages are made when the site is published. To see them, run this command and open the folder `_site` with any local server:

```
node build/pages.mjs
```

## Check the numbers

While you work, run the fast tests. They take a few seconds and need no browser. They read the texts from the built page, so build first:

```
node build/build.mjs
node --test "test/core/*.test.mjs"
```

One command opens the page in hidden browsers and compares what it shows with independent counts (Python 3 and Chrome or Edge needed):

```
node test/check.mjs
```

The page is checked in six parts, three at a time: `counts`, `verbs`, `windows`, `search`, `overview` and `terms`. To run some of them while you work on one place, name them. The checks of the other parts are counted as not run:

```
node test/check.mjs --only=search,terms
```

For the full check, install openpyxl in the Python environment used by the checker. It captures the workbooks of many results from the download button and verifies them in a temporary directory.

```
python -m pip install openpyxl==3.1.5
node test/check.mjs --excel
```

GitHub runs the fast tests and the full check on every push, and a push to `main` is published only if it passes, a few minutes later. It also fails if a source text or the font was changed, or if `index.html` was not rebuilt.

If the page in the browser stops answering, the check names the step it stopped at, how long it had been there and the steps before it. If the browser closes by itself, the check fails at once instead of waiting.

The Python scripts behind it count straight from the texts, without using the page's code:

```
python -I test/reference/verify_counts.py source-text/quran-simple.txt
python -I test/reference/verify_counts.py source-text/quran-uthmani.txt
python -I test/reference/verify_filters.py
python -I test/reference/verify_spellings.py
python -I test/reference/verify_words.py "رحمة" "رب العالمين"
python -I test/reference/verify_roots.py رحم قول
python -I test/reference/verify_pairs.py الصلاة root:زكو
python -I test/reference/verify_pairs.py "part:غفور+part:رحيم@first,0"
python -I test/reference/verify_pairs.py "رحمة|مغفرة+الله-root:عذب"
python -I test/reference/verify_company.py --top "word=الصلاة&near=roots"
python -I test/reference/verify_lines.py --top "word=الصلاة"
python -I test/reference/verify_top.py 12
python -I test/reference/verify_press.py 20:94
python -I test/reference/verify_verbs.py علم
python -I test/reference/verify_kinds.py 20:94
python -I test/reference/verify_methodology.py
python -I test/reference/verify_pages.py
```

`test/reference/verify_source.py` compares a text with a second online source, so it needs a connection. `test/reference/verify_excel.py file.xlsx` checks a downloaded Excel file and needs the `openpyxl` package.

| Letters, without the 112 opening basmalas | Total |
|---|---|
| Simple text | 330,709 |
| Uthmani text | 326,159 |

## Sources

The Quran text is from the [Tanzil Project](https://tanzil.net), version 1.1, copied without changes under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Tanzil does not allow the text to be changed, and asks that the source be named with a link to tanzil.net.

The roots are from the [Quranic Arabic Corpus](http://corpus.quran.com), morphology version 0.4, Copyright (C) 2011 Kais Dukes, under the GNU General Public License. The file `source-text/quranic-corpus-morphology-0.4.txt` is a verbatim copy: its terms, written at its top, do not allow changing it, and ask that the source be named with a link to corpus.quran.com. It gives a root to 49,968 of the 77,800 words of the simple text. The rest are particles, pronouns and many proper names.

The verses are shown in [Scheherazade New](https://software.sil.org/scheherazade/), version 4.500, Copyright (c) 1994-2026 SIL Global, under the [SIL Open Font License 1.1](source-font/OFL.txt). Its letters stand side by side, so the shading falls on the letter itself. Fonts such as Amiri Quran draw some letters above one another. The licence reserves the font's name, so the file must stay as published: do not convert it or cut it down.

## License

Copyright (C) 2026 MohamedSalah-13. The code is free software under the [GNU General Public License](LICENSE), version 3 or later. The files in `source-text/` and `source-font/` are not part of it: the Quran texts, the corpus and the font keep the terms described above.
