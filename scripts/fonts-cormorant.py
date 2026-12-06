#!/usr/bin/env python3
"""Subset Cormorant Garamond (OFL, google/fonts) to the chronicle's Latin
glyphs -> public/fonts/cormorant-*.woff2 (~11-17 KB each).

Usage: download the variable TTFs from
  https://github.com/google/fonts/raw/main/ofl/cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf
  https://github.com/google/fonts/raw/main/ofl/cormorantgaramond/CormorantGaramond-Italic%5Bwght%5D.ttf
into /tmp/fonts/, then run this script (needs fonttools + brotli).
If chronicle text gains new Latin letters, add them to TEXT and re-run.
"""
from fontTools import subset
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.ttLib import TTFont
import os

TEXT = "User Being banned Subscriber Muse Anthropic Google Gemini ChatGPT X CHRONICLE 0123456789-·.,'&—–"
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "fonts")


def make(src, wght, out, feats):
    f = TTFont(src)
    instantiateVariableFont(f, {"wght": wght}, inplace=True)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = feats
    opts.name_IDs = []
    opts.name_legacy = False
    opts.hinting = False
    opts.notdef_outline = False
    ss = subset.Subsetter(options=opts)
    ss.populate(text=TEXT)
    ss.subset(f)
    f.save(out)
    print(out, os.path.getsize(out))


make("/tmp/fonts/CormorantGaramond.ttf", 500, f"{OUT}/cormorant-Medium.woff2", ["lnum", "kern", "liga"])
make("/tmp/fonts/CormorantGaramond.ttf", 600, f"{OUT}/cormorant-SemiBold.woff2", ["lnum", "smcp", "kern"])
make("/tmp/fonts/CormorantGaramond-Italic.ttf", 500, f"{OUT}/cormorant-MediumItalic.woff2", ["kern", "liga"])
