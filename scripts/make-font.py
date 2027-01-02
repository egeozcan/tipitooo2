"""Fredoka has no ğ Ğ ş Ş İ. This builds them from Fredoka's own parts (dot of the i, cedilla of the ç, and a breve
with the weight of its macron) as a small variable font, src/fonts/fredoka-tr.woff2. Fredoka is licensed under the
SIL Open Font License 1.1 without a reserved font name; the result is under the same licence (src/fonts/OFL.txt).

    pip install fonttools brotli && python3 scripts/make-font.py
"""
import math, os, shutil
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.TupleVariation import TupleVariation

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = ROOT + '/node_modules/@fontsource-variable/fredoka'
font = TTFont(SRC + '/files/fredoka-latin-wght-normal.woff2')
cmap = font.getBestCmap()

def contours(ch, w):
    """Outline of a letter at a weight, as a list of contours of pen commands."""
    gs = font.getGlyphSet(location={'wght': w}); pen = DecomposingRecordingPen(gs); gs[cmap[ord(ch)]].draw(pen)
    out = []
    for op, pts in pen.value:
        if op == 'moveTo': out.append([])
        out[-1].append((op, [p for p in pts]))
    return out, gs[cmap[ord(ch)]].width
def points(cs): return [p for c in cs for _, pts in c for p in pts if p]
def box(cs): p = points(cs); return min(x for x, _ in p), min(y for _, y in p), max(x for x, _ in p), max(y for _, y in p)
def move(cs, dx, dy): return [[(op, [p and (p[0] + dx, p[1] + dy) for p in pts]) for op, pts in c] for c in cs]
def bottom(cs):
    """Middle of the lowest part of a letter: where a cedilla hangs."""
    low = box(cs)[1]; xs = [x for x, y in points(cs) if y < low + 12]
    return (min(xs) + max(xs)) / 2

def breve(w):
    """A smile with round ends, as heavy as the macron, centred on x = 0, standing on y = 0."""
    (_, y0, _, y1) = box(contours('¯', w)[0]); t = y1 - y0
    half, rise = 108 + t * 0.25, 62 + t * 0.15
    R = (half ** 2 + rise ** 2) / (2 * rise); a = math.asin(half / R); cy = R + t / 2
    def arc(cx, cy, r, a0, a1, n):
        d = (a1 - a0) / n; k = r / math.cos(d / 2); pts = []
        for i in range(n):
            m, e = a0 + d * (i + 0.5), a0 + d * (i + 1)
            pts.append(('qCurveTo', [(cx + k * math.cos(m), cy + k * math.sin(m)), (cx + r * math.cos(e), cy + r * math.sin(e))]))
        return pts
    d = -math.pi / 2
    start = ((R + t / 2) * math.cos(d + a), cy + (R + t / 2) * math.sin(d + a))
    c = [('moveTo', [start])] + arc(0, cy, R + t / 2, d + a, d - a, 6)
    c += arc(R * math.cos(d - a), cy + R * math.sin(d - a), t / 2, d - a, d - a - math.pi, 4)
    c += arc(0, cy, R - t / 2, d - a, d + a, 6)
    c += arc(R * math.cos(d + a), cy + R * math.sin(d + a), t / 2, d + a + math.pi, d + a, 4)
    return [c + [('closePath', [])]]

def letter(ch, w):
    base = {'ğ': 'g', 'Ğ': 'G', 'ş': 's', 'Ş': 'S', 'İ': 'I'}[ch]; cs, width = contours(base, w); x0, _, x1, top = box(cs)
    if ch in 'ğĞ':
        # As far above the letter as the dots of the ä stand above the a.
        gap = min(y for _, y in points(contours('¨', w)[0])) - box(contours('a', w)[0])[3]
        b = breve(w); mid = (x0 + x1) / 2 + (8 if ch == 'Ğ' else 0)
        return cs + move(b, mid, top + gap * (0.72 if ch == 'ğ' else 0.62) + (w - 300) * 0.045), width
    if ch in 'şŞ':
        like, plain = contours('ç' if ch == 'ş' else 'Ç', w)[0], contours('c' if ch == 'ş' else 'C', w)[0]
        tail = like[len(plain):]
        return cs + move(tail, bottom(cs) - bottom(plain), box(cs)[1] - box(plain)[1]), width
    dots = [c for c in contours('i', w)[0] if box([c])[1] > 400]; i0, i1 = box(contours('ı', w)[0])[3], box(dots)
    return cs + move(dots, (x0 + x1) / 2 - (i1[0] + i1[2]) / 2, top - i0 - 18), width

LETTERS = {'gbreve': 'ğ', 'Gbreve': 'Ğ', 'scedilla': 'ş', 'Scedilla': 'Ş', 'Idotaccent': 'İ'}
def glyph(cs):
    pen = TTGlyphPen(None)
    for c in cs:
        for op, pts in c: getattr(pen, op)(*[p and (round(p[0]), round(p[1])) for p in pts])
    return pen.glyph(dropImpliedOnCurves=False)

order = ['.notdef'] + list(LETTERS); light, heavy = {}, {}
for n, ch in LETTERS.items(): light[n], heavy[n] = letter(ch, 300), letter(ch, 700)
fb = FontBuilder(font['head'].unitsPerEm, isTTF=True)
fb.setupGlyphOrder(order); fb.setupCharacterMap({ord(ch): n for n, ch in LETTERS.items()})
empty = TTGlyphPen(None).glyph(); fb.setupGlyf({'.notdef': empty, **{n: glyph(light[n][0]) for n in LETTERS}})
widths = {'.notdef': 300, **{n: round(light[n][1]) for n in LETTERS}}
fb.setupHorizontalMetrics({n: (w, getattr(fb.font['glyf'][n], 'xMin', 0) or 0) for n, w in widths.items()})
h, o = font['hhea'], font['OS/2']
fb.setupHorizontalHeader(ascent=h.ascent, descent=h.descent, lineGap=h.lineGap)
fb.setupNameTable({'familyName': 'Fredoka Turkish Letters', 'styleName': 'Regular', 'copyright': 'Based on Fredoka, Copyright 2016 The Fredoka Project Authors (https://github.com/hafontia/Fredoka-One)', 'licenseDescription': 'SIL Open Font License, Version 1.1'})
fb.setupOS2(sTypoAscender=o.sTypoAscender, sTypoDescender=o.sTypoDescender, sTypoLineGap=o.sTypoLineGap, usWinAscent=o.usWinAscent, usWinDescent=o.usWinDescent)
fb.setupPost(); fb.setupFvar([('wght', 300, 300, 700, 'Weight')], [])
variations = {}
for n in LETTERS:
    a, b = fb.font['glyf'][n].coordinates, glyph(heavy[n][0]).coordinates
    assert len(a) == len(b), n
    wide = round(heavy[n][1]) - widths[n]
    variations[n] = [TupleVariation({'wght': (0, 1, 1)}, [(q[0] - p[0], q[1] - p[1]) for p, q in zip(a, b)] + [(0, 0), (wide, 0), (0, 0), (0, 0)])]
fb.setupGvar(variations)
fb.font.flavor = 'woff2'
fb.save(ROOT + '/src/fonts/fredoka-tr.woff2'); shutil.copy(SRC + '/LICENSE', ROOT + '/src/fonts/OFL.txt')
print('src/fonts/fredoka-tr.woff2', os.path.getsize(ROOT + '/src/fonts/fredoka-tr.woff2'), 'bytes')
