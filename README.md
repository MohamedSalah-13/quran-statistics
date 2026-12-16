# Quran statistics

[العربية](README.ar.md)

[![Check the numbers](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml/badge.svg)](https://github.com/MohamedSalah-13/quran-statistics/actions/workflows/check.yml)

An interactive Arabic web page for letter and word statistics of the Holy Quran. Pick a letter, or search for a word or its root, to see every verse that contains it, with the match shaded.

**Open the page: <https://mohamedsalah-13.github.io/quran-statistics/>**

It is a single file, `index.html`. You can also download it and open it in a browser: it needs no server and no internet connection.

## Features

- **Letters:** how often each letter occurs, and the verses it occurs in.
- **Words and phrases:** whole word or part of a word, with a list of the spellings that matched.
- **Roots:** type a root such as «رحم», or any word from it, to see every word of that root and how often each one occurs.
- **Press a word:** press any word in a verse to see its root and how often it occurs, then open all of its verses. The browser's back button returns to the same verse.
- **Context:** show the verses before and after any verse of the result, two on each side and then five more at a time.
- **Most frequent:** the top 50 roots or words of the Quran, a surah, a juz or the Meccan or Medinan surahs. Each one opens its verses.
- **Filters:** by surah, by juz, and by Meccan or Medinan surahs. Filters combine.
- **Two spellings:** the simple (imlaei) text and the Uthmani text. A word typed in everyday spelling is found in both.
- **Quran font:** the verses use a font that is inside the page, so they look the same on every device, with no connection.
- **Chart:** distribution over the 114 surahs, as a count or as a share of the surah.
- **Excel file:** download every verse of the result, with the count for each surah.
- **Links:** the address keeps the letter or word, the filters and the spelling, so a copied link opens the same result.
- **Comparison:** put a second letter or word on the same chart, one above the line and one below it, on one scale.
- **Counting rules:** join or separate hamza forms, and count or skip the basmala at the start of surahs. All rules are written at the foot of the page.

## Project layout

| Path | Contents |
|---|---|
| `index.html` | The finished page. It is generated, so do not edit it by hand |
| `build/template.html` | The page's markup, styles and code |
| `build/build.mjs` | Puts the two texts, the roots and the font inside the template |
| `build/roots.mjs` | Matches each word of the simple text to its root, and stops if the two sources disagree |
| `build/check.mjs` | Compares the page with the independent counts |
| `build/verify_*.py` | Independent checks of the texts and the counts |
| `source-text/` | The two Tanzil texts and the Quranic Arabic Corpus file, unchanged |
| `source-font/` | The font of the verses and its licence, unchanged |

## Build

Edit `build/template.html`, then run (Node.js, no packages needed):

```
node build/build.mjs
```

## Check the numbers

One command opens the page in a hidden browser and compares what it shows with independent counts (Python 3 and Chrome or Edge needed):

```
node build/check.mjs
```

GitHub runs it on every push. It also fails if a source text or the font was changed, or if `index.html` was not rebuilt.

The Python scripts behind it count straight from the texts, without using the page's code:

```
python -I build/verify_counts.py source-text/quran-simple.txt
python -I build/verify_counts.py source-text/quran-uthmani.txt
python -I build/verify_filters.py
python -I build/verify_words.py "رحمة" "رب العالمين"
python -I build/verify_roots.py رحم قول
python -I build/verify_top.py 12
python -I build/verify_press.py 20:94
```

`build/verify_source.py` compares a text with a second online source, so it needs a connection. `build/verify_excel.py file.xlsx` checks a downloaded Excel file and needs the `openpyxl` package.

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
