# Quran statistics

[العربية](README.ar.md)

An interactive Arabic web page for letter and word statistics of the Holy Quran. Pick a letter or search for a word to see every verse that contains it, with the letter or word shaded.

**Open the page: <https://mohamedsalah-13.github.io/quran-statistics/>**

It is a single file, `index.html`. You can also download it and open it in a browser: it needs no server and no internet connection.

## Features

- **Letters:** how often each letter occurs, and the verses it occurs in.
- **Words and phrases:** whole word or part of a word, with a list of the spellings that matched.
- **Filters:** by surah, by juz, and by Meccan or Medinan surahs. Filters combine.
- **Two spellings:** the simple (imlaei) text and the Uthmani text. A word typed in everyday spelling is found in both.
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
| `build/build.mjs` | Puts the two texts inside the template |
| `build/verify_*.py` | Independent checks of the texts and the counts |
| `source-text/` | The two Tanzil texts, unchanged |

## Build

Edit `build/template.html`, then run (Node.js, no packages needed):

```
node build/build.mjs
```

## Check the numbers

The Python scripts count straight from the texts, without using the page's code:

```
python -I build/verify_counts.py source-text/quran-simple.txt
python -I build/verify_counts.py source-text/quran-uthmani.txt
python -I build/verify_filters.py
python -I build/verify_words.py "رحمة" "رب العالمين"
```

`build/verify_source.py` compares a text with a second online source, so it needs a connection. `build/verify_excel.py file.xlsx` checks a downloaded Excel file and needs the `openpyxl` package.

| Letters, without the 112 opening basmalas | Total |
|---|---|
| Simple text | 330,709 |
| Uthmani text | 326,159 |

## Source of the text

The Quran text is from the [Tanzil Project](https://tanzil.net), version 1.1, copied without changes under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). Tanzil does not allow the text to be changed, and asks that the source be named with a link to tanzil.net.
