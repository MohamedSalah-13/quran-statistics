"""Find Uthmani words for which folding the simple spelling would give a different count."""
from collections import Counter
from pathlib import Path
import json
import re

folder = Path(__file__).resolve().parent.parent / "source-text"
fold = str.maketrans("أإآؤئىة", "اااوييه")


def spellings(kind):
    # Include opening basmalas just as in the raw search index, before scope filters.
    result = Counter()
    with (folder / ("quran-" + kind + ".txt")).open(encoding="utf-8") as source:
        for line in source:
            if line[0].isdigit():
                text = line.split("|")[2].replace("ٱ", "ا").replace("ٔ", "ء")
                result.update(re.sub("[^ء-غف-ي ]", "", text).split())
    return result


simple = spellings("simple")
folded = Counter()
for word, count in simple.items():
    folded[word.translate(fold)] += count
cases = []
for word, count in spellings("uthmani").items():
    flexible = folded[word.translate(fold)]
    if word not in simple and flexible and flexible != count:
        cases.append([word, count, flexible])
print(json.dumps(sorted(cases)))
