#!/usr/bin/env python3
"""Art for the pizza ingredients: the review page, and the export of the agreed ones to src/art.

    python3 docs/minigames/pizza-art-sample.py

Writes pizza-art-sample.html next to this file; with an ingredient id as argument,
pizza-art-one.html with only that one, large. With `export`, writes the agreed
ingredients (NEW_IDS) to src/art; the other drawings stay drafts. See pizzeria.md.
"""
import base64
import math
import random
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
ART = HERE.parent.parent / 'src' / 'art'
INK = '#5a3a22'


def svg(size, body, stroke=6):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">'
            f'<g stroke="{INK}" stroke-width="{stroke}" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>')


def path(d, fill='none', w=None, stroke=None, extra=''):
    a = f' stroke-width="{w}"' if w is not None else ''
    s = f' stroke="{stroke}"' if stroke else ''
    return f'<path d="{d}" fill="{fill}"{a}{s} {extra}/>'


def circ(x, y, r, fill, w=None, stroke=None):
    a = f' stroke-width="{w}"' if w is not None else ''
    s = f' stroke="{stroke}"' if stroke else ''
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{fill}"{a}{s}/>'


def oval(x, y, rx, ry, fill, w=None, stroke=None, rot=0):
    a = f' stroke-width="{w}"' if w is not None else ''
    s = f' stroke="{stroke}"' if stroke else ''
    t = f' transform="rotate({rot} {x} {y})"' if rot else ''
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}"{a}{s}{t}/>'


def rect(x, y, w, h, r, fill, sw=None, stroke=None):
    a = f' stroke-width="{sw}"' if sw is not None else ''
    s = f' stroke="{stroke}"' if stroke else ''
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}"{a}{s}/>'


def at(x, y, body, rot=0, s=1.0):
    return f'<g transform="translate({x:.0f} {y:.0f}) rotate({rot:.0f}) scale({s:.2f})">{body}</g>'


def spots(n, seed, radius=165, gap=None):
    """n evenly spread places on the pizza, the same every run."""
    rnd = random.Random(seed)
    gap = gap or radius * 1.55 / math.sqrt(n)
    out = []
    while len(out) < n:
        for _ in range(400):
            x, y = rnd.uniform(-radius, radius), rnd.uniform(-radius, radius)
            if x * x + y * y <= radius * radius and all((x - a) ** 2 + (y - b) ** 2 >= gap * gap for a, b, _r in out):
                out.append((x, y, rnd.uniform(0, 360)))
                break
        else:
            gap *= 0.92
    return [(250 + x, 250 + y, r) for x, y, r in out]


def scatter(piece, n, seed, baked, radius=165, scale=1.0):
    return ''.join(at(x, y, piece(baked), r, scale) for x, y, r in spots(n, seed, radius))


def c(baked, raw, done):
    return done if baked else raw


def char(baked, *pts, r=4):
    """Little brown oven spots."""
    return ''.join(circ(x, y, r, '#7a4318', 0, 'none') for x, y in pts) if baked else ''


# --- pieces: centred on 0,0, about 40-90 px on the 500 px pizza -----------------------------

def salami(b):
    fat = ''.join(circ(x, y, 4.5, '#ffe9d6', 0, 'none') for x, y in [(-13, -8), (9, -15), (15, 9), (-6, 14), (0, -2), (-18, 6)])
    return circ(0, 0, 32, c(b, '#c23b3b', '#96252a')) + fat + char(b, (20, -12), (-14, 18))


def sausage(b):
    return (circ(0, 0, 29, c(b, '#a9543a', '#80351f'))
            + ''.join(circ(x, y, 6, c(b, '#f0c9a8', '#dca066'), 0, 'none') for x, y in [(-11, -9), (10, -6), (-2, 12), (14, 12)])
            + circ(-15, 9, 3.5, '#5e2a1c', 0, 'none') + circ(3, -17, 3.5, '#5e2a1c', 0, 'none'))


def pancetta(b):
    band = 'M-52 -16 C-30 -28 -12 -4 10 -14 C28 -22 42 -20 52 -12 L50 18 C34 8 22 12 8 18 C-14 28 -30 6 -52 16Z'
    return (path(band, c(b, '#f3a0a0', '#b8483a'), 5)
            + path('M-48 -5 C-28 -16 -12 7 10 -3 C28 -12 40 -9 48 -3', w=8, stroke=c(b, '#fff1e4', '#f0bc7a'))
            + path('M-48 9 C-30 0 -16 17 8 9 C24 2 36 3 48 9', w=5, stroke=c(b, '#fff1e4', '#f0bc7a')))


def pork_neck(b):
    """A wide, ragged slice, much bigger than a salami round, with thick seams of fat."""
    d = 'M-52 -10 C-54 -36 -22 -40 -6 -30 C10 -44 50 -34 50 -8 C64 14 36 36 14 28 C-4 44 -46 32 -40 12 C-52 8 -54 0 -52 -10Z'
    fat = c(b, '#fff0ea', '#f2cd9c')
    return (path(d, c(b, '#e8808a', '#b5523c'), 5)
            + path('M-40 -12 C-24 -30 -14 2 4 -10 C18 -20 26 -8 42 -16', w=10, stroke=fat)
            + path('M-28 16 C-14 4 -4 26 14 12 C22 6 30 12 38 8', w=8, stroke=fat)
            + oval(-12, 4, 8, 5, fat, 0, 'none', 20) + oval(24, -24, 7, 4, fat, 0, 'none', -15))


def chicken(b):
    """A torn chunk of meat: pink-tan raw, deep golden roasted, never as white as the mozzarella."""
    d = 'M-30 -8 L-22 -24 L-4 -20 L12 -28 L30 -14 L26 2 L34 16 L14 26 L-4 20 L-22 26 L-32 10Z'
    fibres = path('M-18 -10 q14 -4 26 4 M-20 6 q18 -6 36 6', w=4, stroke=c(b, '#fbd3bd', '#f0b765'))
    grill = path('M-14 -17 l16 34 M6 -19 l16 34', w=7, stroke='#8a4a17') if b else ''
    return path(d, c(b, '#eea184', '#d68a35'), 6) + fibres + grill


def anchovy(b):
    """A long thin salted fillet in one colour, without head or tail."""
    d = 'M-58 6 C-42 -14 -14 -16 8 -8 C28 -2 44 -10 58 -8 C46 10 26 14 6 8 C-16 2 -36 18 -58 6Z'
    return path(d, c(b, '#a9585c', '#854039'), 5)


def anchovy_whole(b):
    """The whole little fish, for the button (on the pizza it is the fillet)."""
    d = 'M-48 4 C-30 -18 6 -16 28 -4 C36 -12 46 -16 50 -16 C46 -6 46 8 52 16 C40 14 32 10 26 6 C4 18 -28 20 -48 4Z'
    return (path(d, c(b, '#8d98a8', '#7a6658'), 5) + path('M-38 2 C-18 -6 6 -4 26 1', w=4, stroke=c(b, '#dfe6ee', '#cda983'))
            + circ(-34, 0, 3.5, INK, 0, 'none'))


def prawn(b):
    """A peeled tail: thick where the head was, curled and tapering into the fan."""
    body = 'M30 6 C28 34 -4 44 -24 30 C-44 14 -42 -22 -18 -34 C-4 -41 10 -37 18 -28 L10 -16 C2 -23 -10 -20 -15 -10 C-20 2 -10 14 2 12 C8 11 10 6 10 2 C16 -4 28 -2 30 6Z'
    fan = 'M10 -24 C18 -40 32 -42 42 -36 L30 -26 L44 -16 C34 -6 20 -10 10 -18Z'
    return (path(body, c(b, '#b9b4bd', '#ff8a5c'), 5) + path(fan, c(b, '#9d97a4', '#e8603a'), 5)
            + path('M14 33 L5 12 M-13 36 L-9 11 M-35 17 L-16 3 M-37 -10 L-15 -10 M-22 -31 L-7 -19', w=4, stroke=c(b, '#7f7988', '#fff0e0')))


def mussel(b):
    return (path('M-34 6 C-30 -26 14 -34 34 -10 C24 22 -12 30 -34 6Z', '#3d4766', 5)
            + path('M-22 4 C-18 -14 10 -20 22 -8 C12 12 -10 16 -22 4Z', c(b, '#f4b860', '#e08a35'), 4))


def ring(b):
    return (circ(0, 0, 25, c(b, '#f2e6ee', '#f0c98a'), 5) + circ(0, 0, 11, c(b, '#e5483f', '#b0392c'), 4)
            + char(b, (-17, -5), (12, 15), r=3.5))


def seafood(b, seed=7):
    parts = [prawn, mussel, ring]
    return ''.join(at(x, y, parts[i % 3](b), r) for i, (x, y, r) in enumerate(spots(12, seed)))


def mussel_whole(b):
    """A mussel on the half shell: one opened half with its meat, the empty half thrown away. Raw the meat is
    pale and wet; the oven turns it orange and browns its edge."""
    half = 'M-42 24 C-40 -4 -14 -30 18 -32 C40 -32 46 -14 36 4 C22 28 -12 36 -42 24Z'
    pearl = 'M-33 20 C-30 -1 -9 -22 17 -24 C32 -24 37 -12 29 1 C18 20 -9 27 -33 20Z'
    meat = 'M-22 15 C-20 0 -4 -16 14 -17 C28 -17 29 -5 19 5 C7 17 -10 21 -22 15Z'
    crisp = path(meat, 'none', 3, '#a8501c') if b else ''
    return (path(half, c(b, '#2b2f4a', '#3a2f38'), 5) + path(pearl, c(b, '#dfe1f2', '#d5cfdc'), 0, 'none')
            + path(meat, c(b, '#f4b98a', '#ee7f2c'), 4) + crisp + path('M-10 9 C-2 -1 6 -8 15 -10', w=4, stroke=c(b, '#fde3c8', '#ffc27a'))
            + path('M-34 12 C-28 -4 -14 -17 2 -24', w=4, stroke='#ffffff'))


def egg(b):
    """One cracked egg. Raw it is a runny, see-through puddle round a wet orange yolk; baked the white sets."""
    if not b:
        puddle = ('M-58 4 C-66 -26 -38 -38 -20 -46 C4 -62 26 -42 40 -36 C68 -30 56 -6 62 10 C74 36 44 40 36 46 '
                  'C24 66 4 46 -12 50 C-30 68 -52 46 -46 30 C-54 22 -54 16 -58 4Z')
        thick = 'M-34 -4 C-34 -28 -8 -34 10 -28 C36 -26 38 -2 34 12 C28 34 4 32 -12 30 C-34 28 -36 14 -34 -4Z'
        return (path(puddle, '#ffffff', 3, '#c9a77a', 'fill-opacity=".5"') + path(thick, '#fff6c9', 0, 'none', 'fill-opacity=".65"')
                + circ(3, 0, 23, '#ff9410', 4) + oval(-5, -9, 9, 6, '#ffe27a', 0, 'none', -30) + circ(11, 8, 3, '#ffd05a', 0, 'none')
                + path('M-46 0 C-46 -16 -36 -26 -24 -32', w=5, stroke='#ffffff') + path('M22 40 C32 38 40 32 44 26', w=5, stroke='#ffffff')
                + circ(46, -12, 4, '#ffffff', 2, '#c9a77a') + circ(-30, 36, 3, '#ffffff', 2, '#c9a77a'))
    white = 'M-52 -8 C-58 -42 -12 -60 14 -46 C48 -46 62 -10 46 14 C46 46 8 56 -16 44 C-48 46 -62 16 -52 -8Z'
    return (path(white, '#fffdf6', 5) + path(white, 'none', 9, '#d99a4e') + circ(4, -2, 21, '#ffc21f', 5)
            + path('M-6 -10 q5 -7 13 -7', w=5, stroke='#ffe9a0'))


def blob(d, fill, shine):
    return path(d, fill, 5) + path('M-20 -8 q8 -12 24 -12', w=6, stroke=shine)


def sour_cream(b):
    """One spoonful on the left half, added after baking, so it looks the same whatever b is."""
    d = ('M-92 14 C-108 -30 -66 -56 -40 -58 C-30 -90 22 -96 40 -66 C80 -70 108 -34 88 -6 C112 30 76 66 40 58 '
         'C20 88 -34 86 -50 62 C-88 66 -110 40 -92 14Z')
    swirl = 'M-52 14 C-56 -30 6 -56 40 -26 C62 -4 44 34 10 34 C-18 34 -30 4 -8 -10 C4 -18 20 -10 16 2'
    return (path(d, '#fffdf7', 6) + path(swirl, w=13, stroke='#e6ecea') + path(swirl, w=4, stroke='#ffffff')
            + path('M-70 -12 q8 -24 30 -32', w=9, stroke='#ffffff'))


def parmesan(b):
    """One small, thin shaving."""
    d = 'M-12 2 C-9 -6 -1 -8 5 -6 C7 -3 9 -5 13 -2 C11 4 5 1 2 5 C-4 4 -8 7 -12 2Z'
    return path(d, '#fdf0b8', 2.5) + path('M-7 0 C-3 -3 1 -3 5 -2', w=1.5, stroke='#fffbe4')


def parmesan_coat():
    """An even coat of small shavings: a jittered grid over the whole pizza."""
    rnd = random.Random(19)
    body = []
    for row in range(-9, 10):
        for col in range(-9, 10):
            x = 250 + col * 27 + (row % 2) * 13 + rnd.uniform(-6, 6)
            y = 250 + row * 24 + rnd.uniform(-6, 6)
            if math.hypot(x - 250, y - 250) < 168:
                body.append(at(round(x, 1), round(y, 1), parmesan(False), rnd.randrange(360), round(rnd.uniform(0.8, 1.05), 2)))
    rnd.shuffle(body)
    return ''.join(body)


def parmesan_baked():
    """The shavings have melted into the cheese: a faint trace of each, and many brown spots."""
    melted = ''.join(oval(x, y, 22, 13, '#fbe8a8', 0, 'none', r) for x, y, r in spots(11, 19, 150))
    brown = ''
    for i, (x, y, r) in enumerate(spots(30, 61, 165)):
        k = (1.0, 0.65, 0.45, 0.8, 0.55)[i % 5]
        brown += at(x, y, path('M-15 -2 C-13 -13 2 -12 8 -9 C18 -8 17 6 8 9 C0 15 -12 10 -15 -2Z', '#dfa246', 0, 'none')
                    + oval(1, 0, 7, 5, '#b9742a', 0, 'none'), r, k)
    return melted + brown


def gouda(b):
    if b:
        d = 'M-36 -6 C-34 -30 -6 -24 6 -32 C30 -34 40 -10 32 4 C40 26 12 34 -2 26 C-22 36 -42 16 -36 -6Z'
        return path(d, '#f9b52e', 4) + char(b, (-12, -10), (14, 8), r=6)
    return (path('M-30 22 L0 -30 L32 22Z', '#ffc93c', 5) + circ(-6, 8, 6, '#e0a019', 3) + circ(10, 14, 4, '#e0a019', 3)
            + circ(1, -8, 4, '#e0a019', 3))


def gorgonzola(b):
    d = 'M-32 -16 L6 -30 L34 -8 L24 24 L-16 30 L-36 8Z' if not b else 'M-36 -4 C-34 -30 0 -22 14 -30 C40 -24 30 0 38 12 C26 36 4 22 -12 32 C-36 30 -30 12 -36 -4Z'
    mould = ''.join(oval(x, y, 6, 4, c(b, '#5f8f9a', '#6f8c6a'), 0, 'none', rot) for x, y, rot in [(-14, -8, 30), (8, 6, -20), (16, -14, 50), (-10, 16, 0), (2, -20, 10)])
    return path(d, c(b, '#f6f2df', '#f3dca0'), 5) + mould


def feta_cube(b):
    cube = path('M-22 -14 L4 -24 L24 -12 L24 16 L-2 26 L-22 14Z', '#ffffff', 5) + path('M-22 -14 L-2 -2 L24 -12 M-2 -2 L-2 26', w=4)
    return cube + circ(12, 6, 2.5, '#d5d9cf', 0, 'none') + circ(-12, 8, 2.5, '#d5d9cf', 0, 'none')


def feta(b):
    """A big uneven crumble, so it does not pass for a piece of mozzarella."""
    d = 'M-34 -8 L-22 -26 L-4 -22 L10 -32 L30 -18 L28 -4 L38 10 L20 28 L4 22 L-16 30 L-32 16 L-26 4Z'
    facets = path('M-22 -26 L-10 -6 L10 -10 L28 -4 M-10 -6 L-14 14 L4 22', w=3.5, stroke='#d3d6c8')
    toast = path('M-20 -23 L-4 -20 L10 -29 L26 -17 L8 -12 L-10 -9Z M30 8 L20 24 L10 20Z', '#d9973f', 0, 'none') if b else ''
    holes = ''.join(circ(x, y, r, '#d3d6c8', 0, 'none') for x, y, r in [(14, 6, 4), (-20, 10, 3), (2, 8, 2.5)])
    return path(d, '#ffffff', 0, 'none') + toast + facets + holes + path(d, w=5)


def nacho(b):
    if b:
        d = 'M-42 -10 C-20 -34 8 -8 30 -22 C52 -16 30 10 40 24 C20 40 8 8 -14 26 C-42 32 -26 4 -42 -10Z'
        return path(d, '#ff9d14', 4) + char(b, (-12, 0), (20, -6))
    return ''.join(rect(x, y, 42, 9, 4, '#ff9d14', 3) for x, y in [(-30, -14), (-14, 0), (-28, 13)])


def garlic(b):
    d = 'M-20 6 C-20 -14 4 -24 20 -16 C16 -12 14 -8 16 0 C16 14 -16 22 -20 6Z'
    return path(d, c(b, '#fffbea', '#efc066'), 5) + path('M-12 2 q8 -12 22 -14', w=3, stroke=c(b, '#e6dcb8', '#a96a22'))


def feferoni(b):
    """A thin wrinkled pepper: wide cap at the stem, wavy body, curled point."""
    d = ('M-42 -13 C-32 -18 -22 -8 -10 -10 C4 -13 12 -2 24 -1 C36 1 40 14 48 18 C54 21 58 16 60 10 C64 26 50 34 38 26 '
         'C30 20 26 14 14 13 C0 12 -6 4 -18 7 C-28 10 -36 8 -42 11 C-48 6 -48 -8 -42 -13Z')
    cap = path('M-42 -15 C-32 -12 -34 -6 -28 -1 C-35 2 -32 9 -42 13 C-52 8 -52 -10 -42 -15Z', '#4f7d24', 4)
    stem = path('M-49 -1 C-58 0 -62 -6 -61 -15', w=12, stroke=INK) + path('M-49 -1 C-58 0 -62 -6 -61 -15', w=5, stroke='#4f7d24')
    creases = path('M-20 -5 q5 6 2 9 M-2 -6 q-1 6 6 10 M17 3 q-3 4 1 8 M35 11 q-2 5 4 10', w=3, stroke=c(b, '#6f9a2a', '#7d6f14'))
    shine = path('M-24 -9 q6 -1 10 0 M2 -6 q7 1 11 4', w=4, stroke=c(b, '#e4f4ae', '#e8d96a'))
    blisters = (path('M-13 1 q4 -3 9 1 q-3 5 -9 -1Z M22 8 q6 -1 8 5 q-6 3 -8 -5Z', '#8a5a18', 0, 'none') if b else '')
    return path(d, c(b, '#a9cc3a', '#bfa526'), 5) + creases + shine + blisters + stem + cap


def chilli(b):
    """Single flakes and seeds strewn evenly over the whole pizza: a jittered grid, no clumps."""
    rnd = random.Random(26)
    body = ''
    for row in range(-5, 6):
        for col in range(-5, 6):
            x = 250 + col * 40 + (row % 2) * 20 + rnd.uniform(-7, 7)
            y = 250 + row * 35 + rnd.uniform(-7, 7)
            if math.hypot(x - 250, y - 250) < 168:
                piece = (circ(0, 0, 4, '#ffd97a', 2) if (col + 2 * row) % 4 == 0
                         else rect(-7, -4.5, 14, 9, 3, c(b, '#e02b20', '#8f1c14'), 2.5))
                body += at(x, y, piece, rnd.randrange(360))
    return body


def rocket(b):
    """A long, narrow, deeply lobed leaf. Added fresh after baking, so it never changes."""
    d = ('M0 -68 C12 -58 16 -44 10 -34 C20 -38 27 -32 28 -24 C20 -18 12 -18 8 -12 C18 -14 26 -6 26 4 C16 6 8 4 6 10 '
         'C14 12 18 20 16 28 C10 26 5 28 3 34 L3 52 L-3 52 L-3 36 C-6 30 -12 30 -18 32 C-18 22 -12 18 -5 16 '
         'C-10 8 -18 10 -26 8 C-24 -2 -16 -8 -7 -8 C-12 -16 -22 -16 -28 -22 C-26 -32 -18 -36 -9 -32 C-16 -44 -12 -58 0 -68Z')
    veins = path('M0 46 L0 -52 M0 -6 L15 -18 M0 -14 L-16 -24 M0 14 L14 4 M0 12 L-15 4', w=3, stroke='#bfe89a')
    return path(d, '#4fae45', 5) + veins


def tomato(b):
    seeds = ''.join(at(0, 0, oval(0, -14, 9, 12, c(b, '#ff9a7a', '#d0553a'), 3) + circ(-2, -15, 2.5, '#ffe9a0', 0, 'none')
                    + circ(3, -9, 2.5, '#ffe9a0', 0, 'none'), a) for a in (0, 120, 240))
    return circ(0, 0, 34, c(b, '#ee3b30', '#b52d20')) + seeds + char(b, (26, 4), (-22, -16))


def artichoke(b):
    """A quartered artichoke heart, as from a jar: one pale colour, straight cut edge, faint leaf layers."""
    shell = ('M-18 -46 C-4 -40 8 -30 14 -18 C24 -8 32 6 30 20 C28 38 14 46 2 45 L0 52 L-14 52 L-16 44 '
             'C-20 30 -20 -20 -18 -46Z')
    line = c(b, '#c4c27a', '#c99a45')
    layers = path('M-15 -24 C2 -18 18 0 20 20 M-14 -2 C-2 2 8 14 9 30', w=4, stroke=line)
    return (path(shell, c(b, '#e6e6a8', '#eccb74'), 0, 'none') + layers
            + path('M-15 26 C-6 20 2 28 -2 36 C-6 40 -12 40 -14 38Z', c(b, '#f6f3cc', '#f8e09a'), 0, 'none') + path(shell, w=5))


def basil(b):
    """A long, cupped leaf, from x=-56 (stalk) to 60 (drooping tip): domed top half, shaded fold, curled lower edge."""
    edge = 'M-44 3 C-36 -22 -6 -33 20 -27 C40 -22 46 -6 60 12 C44 11 38 23 18 27 C-8 32 -36 22 -44 3Z'
    vein = c(b, '#b4ea9c', '#93b874')
    return (path('M-56 7 Q-50 3 -42 3', w=8, stroke=c(b, '#3f9a3a', '#35682c'))
            + path(edge, c(b, '#2f9136', '#33602a'), 0, 'none')
            # top half, catching the light
            + path('M-44 3 C-36 -22 -6 -33 20 -27 C40 -22 46 -6 60 12 C36 -6 -8 -10 -44 3Z', c(b, '#55bd4a', '#4f803a'), 0, 'none')
            + path('M-24 -13 C-12 -26 14 -27 28 -18 C12 -21 -6 -19 -24 -13Z', c(b, '#96dd7c', '#739f50'), 0, 'none')
            # the fold, and the lower edge curling up
            + path('M-44 3 C-10 -10 32 -8 60 12 C30 3 -10 2 -44 3Z', c(b, '#1f6e2b', '#274a20'), 0, 'none')
            + path('M-30 16 C-8 27 20 26 41 15 C22 19 -6 20 -30 16Z', c(b, '#77cc60', '#628f45'), 0, 'none')
            + path('M-42 3 C-12 -10 28 -9 56 10', w=3.5, stroke=vein)
            + path('M-22 -4 C-14 -9 -10 -15 -10 -20 M2 -7 C11 -10 16 -15 17 -20 M-20 -1 C-10 4 -6 10 -6 16 M6 -3 C16 2 20 7 21 13', w=2.5, stroke=vein)
            + path(edge, 'none', 5))


def porcini(b):
    stem = 'M-14 -2 C-20 14 -28 34 -12 40 C4 46 22 40 18 28 C14 18 10 10 12 -2Z'
    cap = 'M-38 2 C-36 -48 36 -48 38 2 C20 12 -20 12 -38 2Z'
    return (path(stem, c(b, '#f6e7c4', '#e0b96e'), 5) + path(cap, c(b, '#9a5a2c', '#6f3a1a'), 5)
            + path('M-22 -18 q8 -12 22 -12', w=5, stroke=c(b, '#c4854f', '#9c5e30')))


def caper(b):
    one = lambda x, y, r: circ(x, y, r, c(b, '#6f8b2f', '#575f22'), 4) + circ(x - 4, y - 4, 3, '#b9cf6c', 0, 'none')
    return one(-12, -2, 13) + one(12, 6, 11) + one(4, -15, 9)


def capers_coat(b):
    """Single capers strewn evenly over the whole pizza: a jittered grid, no groups."""
    rnd = random.Random(32)
    body = ''
    for row in range(-4, 5):
        for col in range(-4, 5):
            x = 250 + col * 56 + (row % 2) * 28 + rnd.uniform(-8, 8)
            y = 250 + row * 50 + rnd.uniform(-8, 8)
            if math.hypot(x - 250, y - 250) < 165:
                body += at(x, y, circ(0, 0, rnd.choice((9, 10, 11)), c(b, '#6f8b2f', '#575f22'), 4) + circ(-3, -3, 2.5, '#b9cf6c', 0, 'none'))
    return body


def asparagus(b):
    """A spear: a ridged stalk with little triangular scales, and a tight green tip of overlapping buds."""
    g, hi, dark = c(b, '#72b544', '#7c8f30'), c(b, '#a9d97a', '#b3b352'), c(b, '#3f7a2c', '#4d4a16')
    stalk = rect(-54, -10, 84, 20, 9, g, 4) + path('M-46 -4 L18 -4', w=3, stroke=hi) + path('M-44 4 L14 4', w=2, stroke=dark)
    scales = ''.join(path(f'M{x} {y * 10} L{x + 16} {y * 3} L{x + 3} {y}Z', c(b, '#8cc456', '#858c34'), 2.5) for x, y in [(-38, -1), (-16, 1), (6, -1)])
    head = path('M24 -12 C38 -19 54 -10 62 0 C54 10 38 19 24 12Z', g, 4)
    buds = ''.join(path(f'M{x} {y} q10 {d} 17 {d * 0.3}', w=3.5, stroke=dark) for x, y, d in [(26, -9, 8), (26, 9, -8), (36, -5, 8), (37, 6, -8), (46, -2, 5)])
    tint = circ(56, 0, 3.5, c(b, '#7d6a86', '#564640'), 0, 'none') + circ(44, -10, 2.5, c(b, '#7d6a86', '#564640'), 0, 'none')
    grill = path('M-30 -10 l9 20 M-6 -10 l9 20 M16 -10 l9 20', w=4, stroke='#4d3a12') if b else ''
    return stalk + scales + head + buds + tint + grill


def corn(b):
    k = lambda x, y, a: at(x, y, rect(-9, -10, 18, 20, 8, c(b, '#ffd60a', '#eda100'), 3.5) + circ(-3, -3, 3, c(b, '#fff3a0', '#ffd45c'), 0, 'none'), a)
    return k(-14, -6, 20) + k(10, -10, -35) + k(2, 13, 70)


def pepper(b, colour=('#e53d2f', '#a92a1e')):
    d = 'M-36 -4 C-34 -30 -6 -36 6 -22 C24 -34 44 -12 32 6 C38 26 12 34 -2 22 C-22 34 -42 18 -36 -4Z'
    skin, flesh = c(b, *colour), c(b, '#ff8f7d', '#d96a4c')
    return (path(d, 'none', 20, INK) + path(d, 'none', 11, skin) + path(d, 'none', 3, flesh)) + char(b, (-32, -10), (26, 16))


def pepper_green(b):
    d = 'M-36 -4 C-34 -30 -6 -36 6 -22 C24 -34 44 -12 32 6 C38 26 12 34 -2 22 C-22 34 -42 18 -36 -4Z'
    return path(d, 'none', 20, INK) + path(d, 'none', 11, c(b, '#4cae3c', '#557a22')) + path(d, 'none', 3, c(b, '#b7e59a', '#a3ad5a')) + char(b, (-32, -10), (26, 16))


def cabbage(b):
    d = 'M-44 10 C-30 -26 8 -30 20 -10 C28 4 40 0 46 -12'
    return path(d, 'none', 17, INK) + path(d, 'none', 9, c(b, '#dff0b8', '#d9b961')) + path(d, 'none', 2.5, c(b, '#a9cf78', '#9a7730'))


def radicchio(b):
    d = 'M-38 8 C-40 -20 -16 -18 -8 -30 C6 -18 26 -34 38 -12 C28 -4 40 12 22 20 C8 34 -22 30 -38 8Z'
    return (path(d, c(b, '#9b2d5c', '#6b2a3c'), 5)
            + path('M-30 9 C-8 4 6 -6 26 -16 M-6 1 L-6 -18 M4 -3 L20 12', w=5, stroke=c(b, '#fbeaf0', '#d8b39a')))


def bean(b):
    k = 'M-16 -8 C-4 -18 18 -12 16 2 C14 14 -2 4 -12 10 C-24 14 -26 0 -16 -8Z'
    one = path(k, c(b, '#a8382f', '#7c2a20'), 4) + path('M-12 -5 q8 -5 16 -2', w=3.5, stroke=c(b, '#e58a7c', '#bd6a52'))
    return at(-14, -10, one, -20) + at(14, 12, one, 140)


def rosemary(b):
    leaf = c(b, '#3f8a54', '#5b6a2a')
    leaves = ''.join(oval(x, y - 9, 4, 12, leaf, 2.5, None, -40) + oval(x, y + 9, 4, 12, leaf, 2.5, None, 40) for x, y in [(-24, 0), (-6, 0), (12, 0), (28, 0)])
    return path('M-42 0 L40 0', w=5, stroke='#7a5a30') + leaves


def needles(b):
    """Single rosemary needles strewn over the whole pizza (the button keeps the sprigs)."""
    body = ''
    for x, y, r in spots(55, 39, 168):
        body += at(x, y, path('M-15 1 C-9 -5 6 -6 15 -1 C7 4 -7 5 -15 1Z', c(b, '#3f8a4a', '#5c6128'), 2.5)
                   + path('M-9 0 L8 -1', w=1.5, stroke=c(b, '#9ccf8a', '#98994f')), r)
    return body


def seed(b):
    pumpkin = lambda x, y, a: at(x, y, oval(0, 0, 14, 8, c(b, '#6f9b3a', '#5d6b24'), 3.5) + path('M-7 0 L7 0', w=2.5, stroke=c(b, '#c2dc8a', '#a9ae62')), a)
    sun = lambda x, y, a: at(x, y, path('M-11 0 C-4 -9 8 -8 12 0 C8 8 -4 9 -11 0Z', c(b, '#e9e0c6', '#c79a55'), 3.5), a)
    return pumpkin(-14, -8, 30) + sun(12, -10, -50) + sun(-8, 14, 80) + pumpkin(16, 10, -20)


def horseradish(b):
    shred = lambda x, y, a: at(x, y, path('M-18 2 q9 -10 18 0 q8 8 18 -2', w=10, stroke=INK) + path('M-18 2 q9 -10 18 0 q8 8 18 -2', w=5, stroke=c(b, '#fffdf0', '#f1d9a0')), a)
    return shred(-6, -14, 20) + shred(4, 0, -40) + shred(-4, 14, 60)


def horseradish_coat(b):
    """Single shreds strewn evenly over the whole pizza: a jittered grid, no groups."""
    rnd = random.Random(41)
    body = ''
    for row in range(-4, 5):
        for col in range(-4, 5):
            x = 250 + col * 56 + (row % 2) * 28 + rnd.uniform(-7, 7)
            y = 250 + row * 49 + rnd.uniform(-7, 7)
            if math.hypot(x - 250, y - 250) < 162:
                d = 'M-18 2 q9 -10 18 0 q8 8 18 -2'
                body += at(x, y, path(d, w=10, stroke=INK) + path(d, w=5, stroke=c(b, '#fffdf0', '#f1d9a0')), rnd.randrange(360))
    return body


def chopped(rnd, rx, ry, n, garlic_n):
    """Finely chopped parsley with little cubes of garlic, filling an ellipse round 0,0."""
    body = ''
    kinds = ['p'] * n + ['g'] * garlic_n
    rnd.shuffle(kinds)
    for i, kind in enumerate(kinds):
        r, a = math.sqrt((i + 0.5) / len(kinds)), i * 2.4
        x, y = math.cos(a) * r * rx + rnd.uniform(-2, 2), math.sin(a) * r * ry + rnd.uniform(-2, 2)
        if kind == 'g':
            piece = rect(-4, -3.5, 8, 7, 2, '#f8f3d2', 1.5, '#8a8a3a')
        else:
            piece = path('M-7 0 L-3 -5 L1 -2 L6 -4 L5 3 L0 5 L-4 3Z', rnd.choice(('#2f6b1f', '#3f8a28', '#57a032')), 1.5, '#1f4a14')
        body += at(x, y, piece, rnd.randrange(360))
    return body


def trieste_coat(b):
    """A few teaspoons of the sauce, spooned on after baking: puddles of oil heaped with parsley and garlic."""
    rnd = random.Random(43)
    puddle = ('M-48 4 C-54 -22 -30 -36 -10 -34 C6 -46 34 -38 38 -22 C58 -16 56 10 42 18 C40 38 12 44 -2 36 '
              'C-24 46 -46 28 -48 4Z')
    body = ''
    for x, y, r in [(192, 192, -20), (326, 236, 70), (222, 326, 160)]:  # three tablespoons
        oil = (path(puddle, '#b9b12a', 0, 'none', 'fill-opacity=".8"') + path(puddle, 'none', 3, '#7d7a1c')
               + path('M-38 -6 C-36 -20 -26 -26 -14 -28', w=5, stroke='#f6ee8c'))
        body += at(x, y, oil + chopped(rnd, 36, 28, 26, 7) + circ(24, 24, 4, '#f6ee8c', 0, 'none'), r, 0.95)
    return body


def drizzle(d, raw, done, w=16):
    return lambda b: path(d, 'none', w + 8, INK) + path(d, 'none', w, c(b, raw, done))


def ajvar(b):
    """One spoonful on the right half, added after baking. Chunky: flecks of roasted pepper and seeds."""
    d = ('M-90 -10 C-104 -48 -56 -66 -30 -54 C-8 -90 46 -84 52 -54 C92 -52 108 -8 82 14 C102 48 62 76 32 58 '
         'C8 88 -42 80 -48 52 C-86 56 -108 22 -90 -10Z')
    swirl = 'M-50 12 C-54 -30 6 -54 40 -24 C60 -2 42 32 10 32 C-16 32 -28 4 -8 -10 C4 -18 20 -10 16 2'
    bits = ''.join(circ(x, y, r, fill, 0, 'none') for x, y, r, fill in
                   [(-64, -14, 9, '#ff8a3d'), (-30, -46, 7, '#b32a0c'), (22, -58, 8, '#ff8a3d'), (68, -20, 9, '#b32a0c'), (58, 30, 8, '#ff8a3d'),
                    (16, 54, 7, '#b32a0c'), (-34, 46, 9, '#ff8a3d'), (-70, 22, 7, '#b32a0c'), (-44, -26, 3.5, '#ffd97a'), (48, -36, 3.5, '#ffd97a'),
                    (36, 42, 3.5, '#ffd97a'), (-14, 60, 3.5, '#ffd97a')])
    return path(d, '#e04a16', 6) + path(swirl, w=13, stroke='#f4702f') + bits + path('M-70 -18 q8 -22 28 -30', w=9, stroke='#ff9a66')


garlic_sauce = drizzle('M-42 8 C-24 -22 -6 -20 2 0 C10 20 28 20 42 -8', '#f7f4d8', '#eed79a', 13)


def garlic_sauce_piece(b):
    herbs = ''.join(circ(x, y, 3.5, c(b, '#3f9a3a', '#56702a'), 0, 'none') for x, y in [(-28, -6), (-8, -13), (6, 8), (24, 13), (36, 0)])
    return garlic_sauce(b) + herbs


def tartar(b):
    d = 'M-36 -2 C-34 -26 -8 -20 4 -28 C28 -30 40 -8 30 6 C40 24 16 34 2 24 C-18 36 -44 18 -36 -2Z'
    bits = ''.join(rect(x, y, 8, 8, 2, fill, 0, 'none') for x, y, fill in [(-20, -4, '#5f8f2f'), (8, -16, '#c9d96a'), (14, 6, '#5f8f2f'), (-8, 10, '#e8a23a'), (-4, -14, '#5f8f2f')])
    return blob(d, c(b, '#f7eeb4', '#eacb68'), c(b, '#fffbe0', '#f6e29a')) + bits


def splash(p0, p1, p2, p3, widths):
    """A slosh of sauce along a curve, pooling where `widths` is large. Ink circles first, then fill, so they merge."""
    steps = 60
    dots = []
    for i in range(steps + 1):
        t = i / steps
        x, y = (sum(k * q[n] for k, q in zip(((1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3), (p0, p1, p2, p3))) for n in (0, 1))
        k = t * (len(widths) - 1)
        j = min(int(k), len(widths) - 2)
        ease = (1 - math.cos((k - j) * math.pi)) / 2
        dots.append((round(x, 1), round(y, 1), widths[j] + (widths[j + 1] - widths[j]) * ease))
    return ''.join(circ(x, y, w + 4, INK, 0, 'none') for x, y, w in dots) + ''.join(circ(x, y, w, '#e8360f', 0, 'none') for x, y, w in dots)


def tabasco(b):
    """Splashes across the whole pizza, added after baking."""
    sloshes = (splash((118, 190), (175, 90), (235, 215), (352, 135), (11, 4, 14, 5, 3, 9))
               + splash((108, 292), (200, 200), (270, 350), (392, 232), (4, 15, 5, 4, 13, 3))
               + splash((160, 370), (215, 310), (275, 405), (345, 340), (8, 3, 11, 3)))
    drops = ''.join(circ(x, y, r, '#e8360f', 4) for x, y, r in
                    [(150, 118, 7), (262, 112, 5), (385, 170, 8), (232, 225, 6), (125, 245, 5), (345, 318, 7), (262, 300, 4), (128, 340, 6), (300, 392, 5)])
    shine = ''.join(oval(x, y, 7, 3.5, '#ffb08a', 0, 'none', r) for x, y, r in [(117, 185, -40), (222, 154, 20), (147, 252, -30), (335, 289, -20), (239, 365, 25)])
    return sloshes + drops + shine


# --- button icons: 200x200 -----------------------------------------------------------------

def big(piece, s=2.3, rot=0, dx=0, dy=0):
    return svg(200, at(100 + dx, 100 + dy, piece(False), rot, s), 6)


def pile(piece, places, s):
    return svg(200, ''.join(at(x, y, piece(False), r, s) for x, y, r in places))


THREE = [(68, 74, -15), (134, 88, 25), (90, 138, 5)]


def jar(fill, label, lid):
    return (rect(52, 62, 96, 112, 22, fill) + rect(58, 34, 84, 30, 9, lid) + rect(52, 96, 96, 52, 0, '#fff6e0', 5)
            + label + path('M66 76 v10 M66 154 v8', w=8, stroke='#ffffff', extra='opacity=".7"'))


def bowl(sauce, extra):
    return (path('M24 100 C28 164 66 178 100 178 C134 178 172 164 176 100Z', '#5aa9d6') + oval(100, 100, 76, 26, sauce)
            + extra + path('M46 122 C52 146 66 158 82 162', w=8, stroke='#bfe4f7'))


def trieste_icon():
    """A clear glass jar: chopped parsley and garlic settled in olive oil, a layer of oil on top."""
    jar_shape = 'M58 56 L142 56 C142 66 156 70 156 88 L156 160 C156 174 146 180 132 180 L68 180 C54 180 44 174 44 160 L44 88 C44 70 58 66 58 56Z'
    oil = 'M48 80 C70 74 130 86 152 78 L152 160 C152 171 144 176 132 176 L68 176 C56 176 48 171 48 160Z'
    rnd = random.Random(44)
    bits = ''
    for row in range(9):
        for col in range(9):
            x = 55 + col * 11 + (row % 2) * 4 + rnd.uniform(-2, 2)
            y = 90 + row * 10 + rnd.uniform(-2, 2)
            piece = (rect(-4, -3.5, 8, 7, 2, '#f8f3d2', 1.5, '#8a8a3a') if (col + 2 * row) % 3 == 0
                     else path('M-7 0 L-3 -5 L1 -2 L6 -4 L5 3 L0 5 L-4 3Z', rnd.choice(('#2f6b1f', '#3f8a28', '#57a032')), 1.5, '#1f4a14'))
            bits += at(x, y, piece, rnd.randrange(360))
    return svg(200, path(jar_shape, '#e8f6fb', 0, 'none', 'fill-opacity=".8"') + path(oil, '#d7bc24', 0, 'none', 'fill-opacity=".9"') + bits
               + path(jar_shape, 'none', 7) + oval(100, 56, 44, 11, '#e8f6fb', 7) + path('M57 92 L57 156', w=8, stroke='#ffffff', extra='opacity=".75"'))


def salami_icon():
    """A stick running up to the right with its cut face in front: the face is exactly as wide as the stick."""
    r, length = 46, 80
    stick = (path(f'M0 {-r} L{length} {-r} A{r} {r} 0 0 1 {length} {r} L0 {r}Z', '#a83232', 7)
             + path(f'M52 {-r + 16} l0 {2 * r - 32} M82 {-r + 16} l0 {2 * r - 32}', w=5, stroke='#f7e2cf'))
    fat = ''.join(circ(x * r / 32, y * r / 32, 6.5, '#ffe9d6', 0, 'none') for x, y in [(-13, -8), (9, -15), (15, 9), (-6, 14), (0, -2), (-18, 6)])
    return svg(200, at(72, 128, stick + circ(0, 0, r, '#c23b3b', 7) + fat, -45))


def sour_cream_icon():
    cup = 'M42 58 L58 172 C62 184 138 184 142 172 L158 58Z'
    body = (f'<clipPath id="cup"><path d="{cup}"/></clipPath>' + path(cup, '#ffffff', 0, 'none')
            + '<g clip-path="url(#cup)">' + path('M30 56 H170 V126 H30Z', '#1f63b5', 0, 'none')
            + path('M30 112 L62 86 L82 102 L112 74 L146 106 L170 92 V130 H30Z', '#8cc4ee', 0, 'none')
            + path('M30 132 C70 108 110 140 170 116 V190 H30Z', '#5cb531', 0, 'none')
            + path('M30 160 C74 140 118 170 170 146 V190 H30Z', '#3d9424', 0, 'none') + '</g>'
            + path(cup))
    lid = oval(100, 56, 66, 17, '#3d9424') + oval(100, 53, 50, 9, '#7cc94a', 0, 'none')
    spoonful = path('M64 128 C60 104 82 100 90 108 C94 90 122 94 122 110 C142 108 144 134 126 140 C104 150 72 146 64 128Z', '#fffdf7', 5)
    heart = path('M140 152 C128 144 128 132 135 132 C139 132 140 136 140 138 C140 136 142 132 146 132 C153 132 152 144 140 152Z', '#d9242c', 3.5)
    return svg(200, body + lid + spoonful + path('M80 122 q12 -10 30 0', w=5, stroke='#dbe6ee') + heart)


def sausage_icon():
    """A pair of klobasa still joined by the casing: one link drawn once, mirrored for the other, symmetric top to bottom."""
    link = 'M80 46 C30 60 30 140 80 154'
    one = (path(link, w=50, stroke=INK) + path(link, w=36, stroke='#b0462a') + path('M58 78 C48 92 48 108 58 122', w=8, stroke='#e08a63'))
    joins = path('M80 46 Q100 40 120 46 M80 154 Q100 160 120 154', w=8)
    return svg(200, joins + one + f'<g transform="translate(200 0) scale(-1 1)">{one}</g>')


def sauce_icon():
    """Replaces the whole tomato of pizza-ico-sauce, which looked like the fresh tomato: a bowl of sauce with a ladle."""
    swirl = path('M52 102 C66 90 96 92 92 104 C88 114 66 110 72 101', w=6, stroke='#ff8a7a')
    handle = 'M118 104 L160 42 C166 32 178 34 180 44'
    ladle = path(handle, w=20, stroke=INK) + path(handle, w=9, stroke='#cfd6dd') + oval(114, 106, 24, 11, '#cfd6dd', 6) + oval(114, 105, 15, 5, '#c22f27', 0, 'none')
    return svg(200, bowl('#e5483f', swirl + ladle))


ICONS = {
    'salami': salami_icon(),
    'sausage': sausage_icon(),
    'pancetta': big(pancetta, 1.75, -20),
    'pork-neck': big(pork_neck, 1.6),
    'chicken': svg(200, path('M70 40 C118 12 184 62 168 112 C154 150 112 132 92 140 C50 156 22 118 32 90 C40 66 52 50 70 40Z', '#e9ab5c', 7)
                   + path('M92 138 L62 162', w=30, stroke=INK) + path('M92 138 L62 162', w=16, stroke='#fff6e6')
                   + circ(50, 160, 15, '#fff6e6') + circ(64, 176, 15, '#fff6e6') + path('M74 62 q30 -16 60 6', w=9, stroke='#fbd193')),
    'anchovies': pile(anchovy_whole, [(100, 62, -8), (98, 104, 6), (102, 146, -4)], 1.55),
    'prawns': big(prawn, 2.4, 0, -4, 0),
    'mussels': pile(mussel_whole, [(76, 70, -20), (128, 100, 8), (80, 134, -5)], 1.35),
    'seafood': svg(200, at(70, 74, prawn(False), -10, 1.6) + at(138, 92, mussel(False), 30, 1.5) + at(84, 140, ring(False), 0, 1.7)),
    'egg': svg(200, path('M100 22 C142 22 168 86 168 120 C168 160 138 180 100 180 C62 180 32 160 32 120 C32 86 58 22 100 22Z', '#f3d2a8', 7)
               + path('M62 90 q8 -32 32 -44', w=10, stroke='#fff0da')),
    'sour-cream': sour_cream_icon(),
    'parmesan': svg(200, path('M24 134 L140 46 L178 92 L178 140 L24 164Z', '#f8dc7c', 7) + path('M24 134 L178 92', w=6) + path('M140 46 L178 92 L178 140', w=12, stroke='#c98f3a')
                    + ''.join(circ(x, y, r, '#e0b84a', 0, 'none') for x, y, r in [(60, 142, 4), (96, 130, 5), (130, 128, 3), (156, 118, 4), (112, 90, 4)])),
    'gouda': svg(200, path('M20 138 L128 44 C160 56 180 86 180 112 L180 148 L20 168Z', '#ffc93c', 7) + path('M20 138 L180 112', w=6)
                 + path('M128 44 C160 56 180 86 180 112 L180 148', w=14, stroke='#d9342b') + circ(70, 148, 10, '#e0a019', 4) + circ(124, 138, 7, '#e0a019', 4) + circ(112, 92, 9, '#e0a019', 4)),
    'gorgonzola': svg(200, path('M22 136 L132 42 L178 100 L178 146 L22 166Z', '#f6f2df', 7) + path('M22 136 L178 100', w=6)
                      + ''.join(oval(x, y, rx, ry, '#5f8f9a', 0, 'none', a) for x, y, rx, ry, a in [(80, 140, 11, 6, 20), (124, 130, 8, 11, 30), (158, 124, 7, 5, 0), (112, 82, 10, 6, -40), (132, 100, 6, 9, 20), (52, 152, 7, 4, 0)])),
    'feta': pile(feta_cube, [(68, 128, 0), (134, 128, 8), (100, 72, -6)], 1.6),
    'nacho-cheese': svg(200, path('M24 164 L100 30 L178 164Z', '#f6bd45', 7) + path('M62 98 C80 70 100 108 118 88 C130 76 146 110 140 118 C130 122 130 100 120 112 C116 124 130 148 114 150 C100 148 112 120 98 116 C84 112 90 140 76 136 C66 130 76 112 62 98Z', '#ff8c14', 6)
                        + ''.join(circ(x, y, 4, '#b9781c', 0, 'none') for x, y in [(56, 148), (148, 150), (96, 58)])),
    'garlic': (ART / 'garlic.svg').read_text(),
    'feferoni': svg(200, at(100, 74, feferoni(False), 28, 1.45) + at(100, 130, feferoni(False), -18, 1.45)),
    'chilli': svg(200, path('M56 62 C88 36 122 60 130 98 C138 134 158 150 180 148 C158 188 104 180 84 140 C72 114 46 96 56 62Z', '#e02b20', 7)
                  + path('M58 64 C40 56 36 40 40 24', w=12, stroke=INK) + path('M58 64 C40 56 36 40 40 24', w=5, stroke='#4f9a2c')
                  + path('M46 68 C54 48 74 46 90 56 C78 64 62 62 46 68Z', '#4f9a2c', 5) + path('M88 82 q18 18 22 50', w=9, stroke='#ff7a66')),
    'rocket': pile(rocket, [(66, 108, -32), (134, 108, 32), (100, 98, 0)], 1.3),
    'tomato': svg(200, circ(100, 114, 66, '#ee3b30', 7) + path('M100 56 l-22 -16 l18 3 l4 -20 l6 20 l20 -5 l-16 16 l12 8 l-22 -4Z', '#3f9a3a', 5)
                  + path('M54 104 q6 -26 30 -34', w=10, stroke='#ff9a8c') + path('M70 160 q30 14 60 0', w=7, stroke='#c22a22')),
    'artichoke': svg(200, path('M90 152 L88 182 L112 182 L110 152Z', '#8da944', 6)
                     + path('M100 24 C150 50 172 108 152 140 C132 166 68 166 48 140 C28 108 50 50 100 24Z', '#a9be58', 7)
                     + ''.join(path(f'M{x - 26} {y} Q{x} {y - 6} {x + 26} {y} Q{x + 20} {y + 30} {x} {y + 40} Q{x - 20} {y + 30} {x - 26} {y}Z', '#bdd06f', 5) for x, y in [(100, 54), (76, 84), (124, 84), (100, 108)])),
    # a sprig: two leaves out to the sides and one on top, the stalk showing below
    'basil': svg(200, path('M100 188 C106 160 98 130 100 96', w=10, stroke='#3f9a3a')
                 + at(62, 112, basil(False), -164, 1.08) + at(138, 112, basil(False), -16, 1.08)
                 + at(100, 68, basil(False), -90, 1.08)),
    'porcini': big(porcini, 1.9, 0, 0, 6),
    'capers': big(caper, 3.0, 0, 0, 6),
    'asparagus': pile(asparagus, [(92, 68, -38), (100, 100, -40), (110, 134, -42)], 1.45),
    'corn': svg(200, path('M100 18 C136 30 144 110 126 164 L74 164 C56 110 64 30 100 18Z', '#ffd60a', 7)
                + path('M100 26 V160 M80 50 V158 M120 50 V158 M70 62 H130 M66 88 H134 M66 114 H134 M70 140 H130', w=4, stroke='#c99200')
                + path('M70 176 C24 150 34 96 58 74 C58 122 80 144 100 176Z', '#6cbf45', 6) + path('M130 176 C176 150 166 96 142 74 C142 122 120 144 100 176Z', '#6cbf45', 6)),
    'pepper': svg(200, path('M50 62 C24 76 24 120 40 150 C52 184 82 184 100 170 C118 184 148 184 160 150 C176 120 176 76 150 62 C130 50 112 60 100 66 C88 60 70 50 50 62Z', '#e53d2f', 7)
                  + path('M100 68 C96 50 102 34 118 26', w=18, stroke=INK) + path('M100 68 C96 50 102 34 118 26', w=8, stroke='#4f9a2c')
                  + path('M54 90 q-8 24 4 50', w=10, stroke='#ff8f7d') + path('M100 72 q-10 46 0 94', w=5, stroke='#b02a20')),
    'cabbage': svg(200, circ(100, 104, 72, '#b9df86', 7) + path('M100 172 C60 140 40 90 62 50 M100 172 C140 140 160 90 138 50 M100 172 C84 120 90 76 100 34 M46 96 q20 16 40 14 M154 96 q-20 16 -40 14', w=6, stroke='#eaf7cd')
                   + path('M30 90 C10 128 40 180 100 176 C62 160 36 130 30 90Z', '#8cc862', 6) + path('M170 90 C190 128 160 180 100 176 C138 160 164 130 170 90Z', '#8cc862', 6)),
    'radicchio': svg(200, circ(100, 104, 68, '#8c2350', 7) + path('M100 170 C96 130 98 80 100 40 M98 120 C76 104 62 84 56 66 M100 102 C122 88 136 74 142 58 M98 144 C74 138 56 124 42 108 M102 136 C128 130 146 116 158 100', w=8, stroke='#fbeaf0')),
    'beans': pile(bean, [(72, 72, 10), (130, 124, -15)], 2.0),
    'rosemary': svg(200, ''.join(at(x, y, rosemary(False), a, 1.75) for x, y, a in [(90, 90, -55), (114, 122, -38)])),
    'seeds': big(seed, 2.9),
    'horseradish': svg(200, path('M40 54 C70 36 108 62 132 100 C148 126 168 146 176 172 C146 166 126 160 104 140 C76 116 34 90 40 54Z', '#e3c48e', 7)
                       + path('M62 66 l22 -6 M82 98 l24 -8 M112 126 l20 -8', w=5, stroke='#a98650') + path('M44 52 C20 48 20 26 30 18 M48 46 C46 26 58 16 70 16 M42 50 C32 34 40 22 44 18', w=9, stroke='#4f9a2c')),
    'ajvar': svg(200, jar('#e8541f', at(100, 122, pepper(False), 0, 0.6), '#f2c14e')),
    'trieste-sauce': trieste_icon(),
    'tartar-sauce': svg(200, bowl('#f7eeb4', ''.join(rect(x, y, 13, 11, 3, fill, 0, 'none') for x, y, fill in [(60, 92, '#5f8f2f'), (92, 104, '#c9d96a'), (120, 90, '#5f8f2f'), (140, 102, '#e8a23a'), (88, 84, '#5f8f2f')])
                                                 + path('M112 92 L160 30', w=20, stroke=INK) + path('M112 92 L160 30', w=9, stroke='#cfd6dd'))),
    'tabasco': svg(200, path('M84 56 L84 76 C68 88 66 96 66 110 L66 170 C66 184 134 184 134 170 L134 110 C134 96 132 88 116 76 L116 56Z', '#d92c1a', 7)
                   + rect(80, 22, 40, 36, 8, '#3f9a3a') + rect(66, 112, 68, 46, 0, '#fff6e0', 5) + at(100, 138, feferoni(False), -10, 0.55)),
}


# --- pizza layers --------------------------------------------------------------------------

def layer(body):
    return svg(500, body)


def pieces(fn, n, seed_, radius=165, scale=1.0):
    return lambda b: layer(scatter(fn, n, seed_, b, radius, scale))


LAYERS = {
    'salami': pieces(salami, 12, 11), 'sausage': pieces(sausage, 13, 12), 'pancetta': pieces(pancetta, 7, 13, 150),
    'pork-neck': pieces(pork_neck, 7, 14, 145), 'chicken': pieces(chicken, 11, 15, 160),
    'anchovies': pieces(anchovy, 8, 16, 135, 1.25), 'prawns': pieces(prawn, 10, 17, 155), 'seafood': lambda b: layer(seafood(b)), 'mussels': pieces(mussel_whole, 7, 57, 140),
    'egg': pieces(egg, 1, 56, 110, 1.2), 'sour-cream': lambda b: layer(at(160, 250, sour_cream(b), 0, 0.7)), 'parmesan': lambda b: layer(parmesan_baked() if b else parmesan_coat()),
    'gouda': pieces(gouda, 10, 20, 155), 'gorgonzola': pieces(gorgonzola, 9, 21, 155), 'feta': pieces(feta, 7, 22, 145, 1.2),
    'nacho-cheese': pieces(nacho, 10, 23, 150), 'garlic': pieces(garlic, 15, 24, 170), 'feferoni': lambda b: hot_peppers(b, 1),
    'chilli': lambda b: layer(chilli(b)), 'rocket': pieces(rocket, 22, 27, 138), 'tomato': pieces(tomato, 5, 28, 130, 1.3),
    'artichoke': pieces(artichoke, 5, 29, 135, 1.3), 'basil': pieces(basil, 5, 30, 132, 1.15), 'porcini': pieces(porcini, 9, 31, 155),
    'capers': lambda b: layer(capers_coat(b)), 'asparagus': pieces(asparagus, 5, 33, 130, 1.2), 'corn': pieces(corn, 15, 34, 170),
    'pepper': lambda b: layer(''.join(at(x, y, (pepper if i % 2 else pepper_green)(b), r, 0.85) for i, (x, y, r) in enumerate(spots(10, 35, 155)))),
    'cabbage': pieces(cabbage, 13, 36, 150), 'radicchio': pieces(radicchio, 11, 37, 155), 'beans': pieces(bean, 11, 38, 165),
    'rosemary': lambda b: layer(needles(b)), 'seeds': pieces(seed, 13, 40, 170), 'horseradish': lambda b: layer(horseradish_coat(b)),
    'ajvar': lambda b: layer(at(340, 250, ajvar(b), 0, 0.7)), 'trieste-sauce': lambda b: layer(trieste_coat(b)),
    'tartar-sauce': pieces(tartar, 8, 44, 145), 'tabasco': lambda b: layer(tabasco(b)),
}

# One tap puts one pepper on. Spicy pizzas take more taps, each on a new place.
PEPPER_PLACES = [(190, 190, -35), (318, 250, 100), (205, 328, 195)]


def hot_peppers(b, taps):
    return layer(''.join(at(x, y, feferoni(b), rot, 1.5) for x, y, rot in PEPPER_PLACES[:taps]))


# --- what goes on the page -----------------------------------------------------------------

EXISTING = [
    ('sauce', 'Tomato sauce', 'Pelati'), ('cheese', 'Mozzarella', 'Mocarela'), ('ham', 'Ham', 'Šunka'), ('mushrooms', 'Mushrooms', 'Gobe'),
    ('olives', 'Olives', 'Olive'), ('frankfurter', 'Frankfurter', 'Hrenovka'), ('prosciutto', 'Prosciutto', 'Pršut'),
    ('onion', 'Onion', 'Čebula'), ('tuna', 'Tuna', 'Tuna'),
]

# Added to the baked pizza, not before the oven.
AFTER = {'sour-cream', 'ajvar', 'rocket', 'prosciutto', 'tabasco', 'parmesan', 'horseradish', 'trieste-sauce'}

# (id, English, Slovene, menu pizzas that need it, what changes in the oven)
GROUPS = [
    ('Unlock the most pizzas', 'a', [
        ('salami', 'Salami', 'Salama', 'Ogrska, Špica, Dr\'gačna, Pivska, Gozdarska, Pikantna, Kurišče', 'darker, crisp spots'),
        ('sour-cream', 'Sour cream', 'Kisla smetana', 'Ogrska, Špica, Sv. Ana, Calzone', 'not baked: one pile on one half, added after the oven'),
        ('ajvar', 'Ajvar', 'Ajvar', 'Ogrska, Špica, Žerjavica', 'not baked: one pile on the other half, added after the oven'),
        ('pancetta', 'Pancetta', 'Panceta', 'Kmečka, Pivska', 'turns into crispy bacon'),
        ('sausage', 'Sausage', 'Klobasa', 'Kmečka', 'browned'),
        ('garlic', 'Garlic', 'Česen', 'Mornarska, Pikantna, Feta, Pomladna', 'golden'),
        ('feferoni', 'Hot peppers', 'Feferoni', 'Špica, Pikantna, Žerjavica', 'blistered'),
        ('rocket', 'Rocket', 'Rukola', 'Sv. Ana, Gamberi, Rukola', 'not baked: added fresh after the oven'),
        ('tomato', 'Fresh tomato', 'Svež paradižnik', 'Ribn\'čan, Rukola, Mediteranska, Pomladna', 'roasted edges'),
        ('artichoke', 'Artichokes', 'Artičoke', 'Vegetarijanska, Feta, Mediteranska', 'golden brown'),
        ('feta', 'Feta', 'Feta', 'Feta, Mediteranska', 'toasted tops'),
    ]),
    ('Meat, fish and egg', 'b', [
        ('pork-neck', 'Pork neck', 'Vratovina', 'Pivska, Ribn\'čan, Gozdarska, Žerjavica', 'browned'),
        ('chicken', 'Chicken', 'Piščanec', 'Sv. Ana', 'golden with grill marks'),
        ('egg', 'Egg', 'Jajce', 'Gozdarska, Žerjavica', 'bright white and yolk, crisp edge. Icon is a whole egg'),
        ('anchovies', 'Anchovies', 'Slani fileti', 'Mornarska', 'darker'),
        ('prawns', 'Prawns', 'Gamberi', 'Gamberi', 'grey turns pink'),
        ('mussels', 'Mussels', 'Klapavice', 'Morski sade\u017ei', 'the shells open'),
        ('seafood', 'Seafood mix', 'Morski sadeži', 'Morski sadeži', 'prawn turns pink, rings golden'),
    ]),
    ('Cheeses', 'b', [
        ('parmesan', 'Parmesan', 'Parmezan', 'Sv. Ana, Gamberi, Štirje siri, Rukola', 'melts in, more brown spots'),
        ('gouda', 'Gouda', 'Gauda', 'Štirje siri', 'wedges melt into puddles'),
        ('gorgonzola', 'Gorgonzola', 'Gorgonzola', 'Štirje siri', 'crumbles melt, mould stays'),
        ('nacho-cheese', 'Nacho cheese', 'Nacho sir', 'Kurišče', 'strips melt'),
    ]),
    ('Vegetables and herbs', 'b', [
        ('porcini', 'Porcini', 'Jurčki', 'Ribn\'čan, Gozdarska', 'darker cap'),
        ('basil', 'Basil', 'Bazilika', 'Ribn\'čan, Feta, Pomladna', 'darker'),
        ('pepper', 'Bell pepper', 'Paprika', 'Vegetarijanska', 'charred edges'),
        ('corn', 'Sweetcorn', 'Koruza', 'Vegetarijanska', 'darker yellow'),
        ('asparagus', 'Asparagus', 'Šparglji', 'Vegetarijanska, Lahka', 'grill stripes'),
        ('capers', 'Capers', 'Kapre', 'Vegetarijanska, Lahka', 'darker'),
        ('chilli', 'Chilli', 'Čili', 'Žerjavica, Kurišče', 'darker flakes'),
        ('cabbage', 'Cabbage', 'Zelje', 'Dr\'gačna', 'golden'),
        ('radicchio', 'Radicchio', 'Radič', 'Dr\'gačna', 'darker, wilted'),
        ('beans', 'Beans', 'Fižol', 'Dr\'gačna', 'darker'),
        ('rosemary', 'Rosemary', 'Rožmarin', 'Mediteranska', 'olive brown'),
        ('seeds', 'Sunflower and pumpkin seeds', 'Semena', 'Pomladna', 'toasted'),
    ]),
    ('Sauces and extras', 'b', [
        ('trieste-sauce', 'Trieste sauce (garlic and parsley)', 'Tržaška omaka', 'Špica, Morski sadeži', 'golden'),
        ('tartar-sauce', 'Tartar sauce', 'Tatarska omaka', 'Dr\'gačna', 'warmer yellow'),
        ('horseradish', 'Horseradish', 'Hren', 'Gozdarska', 'lightly golden'),
        ('tabasco', 'Tabasco', 'Tabasco', 'Pikantna', 'not baked: splashed over after the oven'),
    ]),
]


def uri(text):
    return 'data:image/svg+xml;base64,' + base64.b64encode(text.encode()).decode()


def art(name):
    return uri((ART / f'{name}.svg').read_text())


# --- baked looks for toppings already in the game -------------------------------------------
# Each is the game's own drawing, recoloured, with oven marks added to every piece.

def _marks(colour, *dots):
    return ''.join(circ(x, y, r, colour, 0, 'none') for x, y, r in dots)


def _line(d, colour, w=4):
    return path(d, 'none', w, colour)


OVEN_LOOKS = {
    # browned edge, deeper pink, crisp spots
    'ham': ({'#ffd9de': '#dc9168', '#ff9eb0': '#f08390', '#ff7f98': '#c96a55', '#ff6f8a': '#c04a5c'},
            _marks('#a85a36', (-20, 18, 5), (18, -20, 4), (26, 12, 3))),
    # golden brown, toasted rim
    'mushrooms': ({'#f3e3c8': '#dcb176', '#c9a574': '#8e5c2b'},
                  _line('M-26 -10 C-20 -28 -4 -32 8 -30', '#a8702f', 7) + _marks('#8e5c2b', (20, -4, 5))),
    # roasted, with dark stripes
    'frankfurter': ({'#f4b394': '#dc8658', '#d9744f': '#a94c2b'},
                    _line('M-28 -14 L-18 14 M-8 -16 L2 14', '#8a3a1c', 6)),
    # added after baking, but the heat of the pizza still darkens it
    'prosciutto': ({'#f19a8a': '#cf6a62', '#ee8a80': '#c35c58', '#f4a08e': '#d67266', '#fff3ea': '#f6dcc6',
                    '#ffd9d0': '#eeb4a2', '#e0766c': '#a84a48', '#dc6a62': '#a04044'}, ''),
    # toasted flakes
    'tuna': ({'#c9a89a': '#b28163', '#e8d2c8': '#dcb48e'},
             _marks('#7a4a2c', (12, 12, 5), (-12, 14, 3.5), (16, -10, 3))),
}


# Toppings already in the game whose drawing is replaced, raw and baked.

def one_olive(b):
    """A single whole olive in the middle of the pizza."""
    body = oval(250, 250, 36, 29, c(b, '#4a4a5a', '#322d3a'), 6, rot=-20)
    body += oval(237, 239, 11, 6, c(b, '#8a8aa0', '#6a6480'), 0, 'none', -30) + oval(276, 242, 5, 7, '#2a2430', 0, 'none', -20)
    if b:
        body += path('M228 258 q10 11 25 12 M262 232 q9 5 12 14 M250 268 q12 -2 20 -10', 'none', 3.5, '#7a7090')
    return body


def onion_rings(b):
    """Loose rings of red onion, separated from the slices."""
    body = ''
    for i, (x, y, r) in enumerate(spots(11, 63, 138)):
        size = (46, 34, 27, 40, 31)[i % 5]
        ry = round(size * 0.82, 1)
        ring = lambda colour, width, grow=0: (f'<ellipse cx="0" cy="0" rx="{size + grow}" ry="{ry + grow}" fill="none" '
                                              f'stroke="{colour}" stroke-width="{width}"/>')
        piece = ring(INK, 17) + ring(c(b, '#f7ecf8', '#f2d9a8'), 8) + ring(c(b, '#b45cc0', '#b06a78'), 4, 3.5)
        if b:
            piece += path(f'M{-size} 4 C{-size} {-ry * 0.6} {-size * 0.6} {-ry} {-size * 0.2} {-ry} M{size * 0.7} {ry * 0.7} l{-size * 0.3} {ry * 0.25}',
                          'none', 6, '#96561f')
        body += at(x, y, piece, r)
    return body


REDRAWN = {'olives': one_olive, 'onion': onion_rings}


def baked_art(k):
    colours, marks = OVEN_LOOKS[k]
    text = (ART / f'pizza-{k}.svg').read_text()
    for raw, done in colours.items():
        assert raw in text, (k, raw)
        text = text.replace(raw, done)
    lines = text.split('\n')
    for i, line in enumerate(lines):
        if line.lstrip().startswith('<g transform='):
            head, tail = line.rsplit('</g>', 1)
            lines[i] = head + marks + '</g>' + tail
    return '\n'.join(lines)


# An after-baking topping that went into the oven comes out charred: the same drawing in browns and black.

CHAR = '#140b06'


def _char(*dots):
    return ''.join(circ(x, y, r, CHAR, 0, 'none') for x, y, r in dots)


BURNT_MARKS = {  # in the coordinates of one piece (tabasco: of the whole pizza)
    'sour-cream': _char((-62, -18, 17), (30, -44, 13), (48, 30, 21), (-30, 40, 11), (4, -4, 9), (78, -8, 9)),
    'ajvar': _char((-58, 4, 19), (18, -40, 15), (52, 26, 18), (-20, 48, 10), (6, 10, 8), (68, -24, 9)),
    'rocket': _char((-3, -46, 8), (14, 0, 6), (-16, -22, 5), (-6, 22, 7)),
    'parmesan': _char((2, -2, 3)),
    'prosciutto': _char((-46, 4, 11), (8, -12, 8), (44, 8, 12), (-8, 16, 5)),
    'horseradish': _char((-8, 0, 4), (9, 3, 3.5)),
    'trieste-sauce': _char((186, 188, 13), (212, 204, 8), (322, 228, 11), (338, 254, 8), (214, 322, 12), (240, 338, 8)),
    'tabasco': _char((150, 160, 9), (262, 165, 12), (205, 262, 8), (318, 268, 11), (232, 352, 9), (352, 140, 8), (125, 300, 7)),
}


def charred(colour):
    """Any colour as burnt food: its lightness mapped from near black to a scorched brown."""
    r, g, b = (int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5))
    light = 0.3 * r + 0.55 * g + 0.15 * b
    return '#' + ''.join(f'{round(lo + (hi - lo) * light):02x}' for lo, hi in zip((26, 14, 8), (126, 82, 46)))


def burnt_art(k):
    text = re.sub(r'#[0-9a-fA-F]{6}', lambda m: charred(m[0]), (ART / f'pizza-{k}.svg').read_text())
    if k in ('tabasco', 'trieste-sauce'):  # marks placed on the whole pizza, not on each piece
        head, tail = text.rsplit('</g>', 1)
        return head + BURNT_MARKS[k] + '</g>' + tail
    text, n = re.subn(r'(<g transform=.*?)</g>', lambda m: m[1] + BURNT_MARKS[k] + '</g>', text, flags=re.S)
    assert n, k
    return text


def stack(srcs):
    return '<div class="pie">' + ''.join(f'<img src="{s}" alt="">' for s in srcs) + '</div>'


BASE_RAW = [art('pizza-dough'), art('pizza-sauce'), art('pizza-cheese')]
BASE_BAKED = [art('pizza-dough'), art('pizza-sauce'), art('pizza-cheese-baked')]


def card(title, sub, icon, raw, baked, note='', labels=('assembling', 'baked')):
    return (f'<article><h3>{title}</h3><p class="sl">{sub}</p><div class="row">'
            f'<figure><div class="btn"><img src="{icon}" alt="button icon"></div><figcaption>button</figcaption></figure>'
            f'<figure>{stack(raw)}<figcaption>{labels[0]}</figcaption></figure>'
            f'<figure>{stack(baked)}<figcaption>{labels[1]}</figcaption></figure></div>{note}</article>')


def existing_card(k, en, sl):
    icon = uri(sauce_icon()) if k == 'sauce' else art(f'pizza-ico-{k}')
    if k == 'sauce':
        raw = baked = BASE_RAW[:2]
    elif k == 'cheese':
        raw, baked = BASE_RAW, BASE_BAKED
    elif k in AFTER:
        return card(en, sl, icon, BASE_BAKED, BASE_BAKED + [layer_src(k, True)], labels=('out of the oven', 'added'))
    else:
        raw, baked = BASE_RAW + [layer_src(k, False)], BASE_BAKED + [layer_src(k, True)]
    return card(en, sl, icon, raw, baked)


def new_card(k, en, sl, used, change):
    note = f'<p class="note"><b>Oven:</b> {change}<br><b>For:</b> {used}</p>'
    if k in AFTER:
        return card(en, sl, uri(ICONS[k]), BASE_BAKED, BASE_BAKED + [uri(LAYERS[k](True))], note, ('out of the oven', 'added'))
    return card(en, sl, uri(ICONS[k]), BASE_RAW + [uri(LAYERS[k](False))], BASE_BAKED + [uri(LAYERS[k](True))], note)


# (name, toppings, base, is it in the game). Recipes: pizzaData.ts and TODO-pizzas.md.
SC = ('sauce', 'cheese')
MENU = [
    ('In the game today', [
        ('Margerita', [], SC), ('Romana', ['ham'], SC), ('Gobova', ['mushrooms'], SC),
        ('\u0160tirje letni \u010dasi', ['ham', 'mushrooms'], SC), ('Pica s tuno', ['tuna', 'onion'], SC),
        ('Hrenovka', ['frankfurter', 'mushrooms', 'olives'], SC), ('Kra\u0161ka', ['mushrooms', 'olives', 'prosciutto'], SC),
        ('Harlekin', ['ham', 'mushrooms', 'frankfurter', 'olives'], SC),
    ]),
    ('Klasi\u010dne', [
        ('Ogrska', ['ham', 'salami', 'mushrooms', 'sour-cream', 'ajvar'], SC),
        ('Kme\u010dka', ['pancetta', 'onion', 'mushrooms', 'sausage'], SC),
        ('Pica \u0160pica', ['ham', 'salami', 'mushrooms', 'frankfurter', 'feferoni', 'trieste-sauce', 'prosciutto', 'ajvar', 'sour-cream'], SC),
        ("T' dr'ga\u010dna", ['ham', 'salami', 'mushrooms', 'frankfurter', 'cabbage', 'radicchio', 'beans', 'tuna', 'tartar-sauce'], SC),
    ]),
    ('Hi\u0161ne', [
        ('Pivska', ['pancetta', 'pork-neck', 'prosciutto', 'salami'], ('cheese',)),
        ("Ribn'\u010dan", ['pork-neck', 'tomato', 'porcini', 'basil'], SC),
        ('Sv. Ana', ['chicken', 'rocket', 'sour-cream', 'parmesan'], SC),
        ('Gozdarska', ['pork-neck', 'salami', 'porcini', 'egg', 'horseradish'], SC),
    ]),
    ('Morske', [
        ('Mornarska', ['anchovies', 'garlic'], SC), ('Gamberi', ['prawns', 'rocket', 'parmesan'], SC),
        ('Morski sade\u017ei', ['mussels', 'prawns', 'olives', 'trieste-sauce'], SC),
    ]),
    ('Pikantne', [
        ('Pikantna', ['salami', 'tabasco', 'mushrooms', 'feferoni-3', 'garlic'], SC),
        ('\u017derjavica', ['chilli', 'pork-neck', 'feferoni-3', 'egg', 'ajvar'], SC),
        ('Kuri\u0161\u010de', ['chilli', 'salami', 'mushrooms', 'onion', 'nacho-cheese'], SC),
    ]),
    ('Vegetarijanske', [
        ('Vegetarijanska', ['asparagus', 'capers', 'artichoke', 'mushrooms', 'olives', 'corn', 'pepper'], SC),
        ('\u0160tirje siri', ['gouda', 'gorgonzola', 'parmesan'], SC),
        ('Feta', ['basil', 'olives', 'garlic', 'artichoke', 'feta'], ('sauce',)),
        ('Rukola', ['tomato', 'mushrooms', 'rocket', 'parmesan'], ('sauce',)),
        ('Mediteranska', ['tomato', 'artichoke', 'feta', 'rosemary'], SC),
        ('Pomladna', ['garlic', 'basil', 'tomato', 'seeds'], SC),
        ('Lahka', ['asparagus', 'capers', 'olives'], SC),
    ]),
]

NAMES = {'feferoni-3': 'Hot peppers \u00d73', **{k: en for k, en, _ in EXISTING}, **{row[0]: row[1] for _, _, rows in GROUPS for row in rows}}


def layer_src(k, baked):
    if k == 'feferoni-3':
        return uri(hot_peppers(baked, 3))
    if k in LAYERS:
        return uri(LAYERS[k](baked))
    if k in REDRAWN:
        return uri(layer(REDRAWN[k](baked)))
    if baked and k in OVEN_LOOKS:
        return uri(baked_art(k))
    return art('pizza-cheese-baked' if k == 'cheese' and baked else f'pizza-{k}')


def calzone_closed():
    body = (path('M14 300 C14 40 486 40 486 300 C440 346 60 346 14 300Z', '#e8a84b', 10)
            + path('M52 286 C80 110 420 110 448 286', '#f3bd63', 0, 'none')
            + path('M26 300 C90 326 410 326 474 300', w=5)
            + ''.join(path(f'M{x} {y} l{dx} {dy}', w=7, stroke='#b8772c') for x, y, dx, dy in
                      [(40, 300, -10, 24), (90, 312, -4, 26), (145, 320, 0, 26), (200, 324, 0, 26), (255, 325, 2, 26), (310, 323, 3, 26), (365, 318, 6, 25), (418, 308, 10, 23)])
            + path('M170 170 l40 44 M250 150 l30 52 M330 176 l20 40', w=12, stroke='#8a4f1e')
            + ''.join(oval(x, y, rx, ry, '#c9822f', 0, 'none') for x, y, rx, ry in [(130, 230, 26, 14), (300, 260, 34, 16), (390, 215, 20, 12), (220, 120, 22, 10)]))
    return uri(layer(body))


def calzone():
    half = ('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500" viewBox="0 0 500 500">'
            '<clipPath id="h"><rect x="0" y="0" width="250" height="500"/></clipPath><g clip-path="url(#h)">{}</g></svg>')
    filling = [uri(half.format(f'<image href="{layer_src(k, False)}" width="500" height="500"/>')) for k in ('ham', 'mushrooms')]
    return (f'<article><h3>Calzone</h3><p class="sl">Ham, mushrooms, sour cream. Needs its own folded shape.</p><div class="row two">'
            f'<figure>{stack(BASE_RAW[:2] + [layer_src("cheese", False)] + filling)}<figcaption>assembling (filling on one half)</figcaption></figure>'
            f'<figure>{stack([calzone_closed(), layer_src("sour-cream", True)])}<figcaption>baked (folded)</figcaption></figure></div></article>')


def menu_card(name, toppings, base):
    keys = list(base) + toppings
    note = ', '.join(NAMES[k] for k in toppings) or 'Plain'
    if len(base) == 1:
        note += '. <b>No mozzarella.</b>' if base[0] == 'sauce' else '. <b>No tomato sauce.</b>'
    layers = len(keys)
    if layers > 8:
        note += f' <b>{layers} layers (the game allows 8 today).</b>'
    def pie(baked):
        shown = sorted((k for k in keys if baked or k not in AFTER), key=lambda k: k in AFTER)
        return stack([art('pizza-dough')] + [layer_src(k, baked) for k in shown])

    return (f'<article><h3>{name}</h3><p class="sl">{note}</p><div class="row two"><figure>{pie(False)}<figcaption>assembling</figcaption></figure>'
            f'<figure>{pie(True)}<figcaption>baked</figcaption></figure></div></article>')


def one(k):
    """A large view of one ingredient, for reviewing them one at a time."""
    if k in OVEN_LOOKS or k in REDRAWN:
        row = next(e for e in EXISTING if e[0] == k)
    else:
        row = next(r for _, _, rows in GROUPS for r in rows if r[0] == k)
    css = ('body{font-family:ui-rounded,system-ui,sans-serif;background:#fff1c9;color:#3d2817;margin:0;padding:20px;text-align:center}'
           '.row{display:grid;grid-template-columns:1fr 2fr 2fr;gap:16px;align-items:center;max-width:1100px;margin:auto}'
           'figure{margin:0}.pie{position:relative;aspect-ratio:1}.pie img{position:absolute;inset:0;width:100%}'
           '.btn{aspect-ratio:1;background:#fff;border:5px solid #5a3a22;border-radius:50%;display:grid;place-items:center}.btn img{width:76%}')
    before = BASE_BAKED if k in AFTER else BASE_RAW + [layer_src(k, False)]
    labels = ('out of the oven', f'{row[1].lower()} added') if k in AFTER else ('assembling', 'baked')
    page = (f'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{row[1]}</title><style>{css}</style>'
            f'<h1>{row[1]} / {row[2]}</h1><div class="row"><figure><div class="btn"><img src="{uri(ICONS[k]) if k in ICONS else art(f'pizza-ico-{k}')}" alt="button"></div><figcaption>button</figcaption></figure>'
            f'<figure>{stack(before)}<figcaption>{labels[0]}</figcaption></figure>'
            f'<figure>{stack(BASE_BAKED + [layer_src(k, True)])}<figcaption>{labels[1]}</figcaption></figure></div>')
    if k in OVEN_LOOKS or k in REDRAWN:
        page += ('<h2>In the game today</h2><div class="row"><span></span><span></span>'
                 f'<figure>{stack(BASE_BAKED + [art(f"pizza-{k}")])}<figcaption>baked today</figcaption></figure></div>')
    if k == 'feferoni':
        page += ('<h2>Spicy pizza: added three times</h2><div class="row"><span></span>'
                 f'<figure>{stack(BASE_RAW + [uri(hot_peppers(False, 3))])}<figcaption>assembling</figcaption></figure>'
                 f'<figure>{stack(BASE_BAKED + [uri(hot_peppers(True, 3))])}<figcaption>baked</figcaption></figure></div>')
    target = HERE / 'pizza-art-one.html'
    target.write_text(page)
    print(target)


# --- export: the agreed art, written to src/art --------------------------------------------

NEW_IDS = ['salami', 'sour-cream', 'ajvar', 'pancetta', 'sausage', 'garlic', 'feferoni', 'rocket', 'tomato', 'artichoke',
           'feta', 'tabasco', 'basil', 'parmesan', 'rosemary',
           'pork-neck', 'porcini', 'chicken', 'prawns', 'anchovies',
           'egg', 'chilli', 'asparagus', 'capers', 'horseradish', 'trieste-sauce', 'mussels']


def export():
    """Write the SVGs of the agreed ids (the other drawings here stay drafts)."""
    files = {'pizza-ico-sauce': sauce_icon()}
    for k in NEW_IDS:
        files[f'pizza-ico-{k}'] = ICONS[k]
        if k == 'feferoni':
            for taps in (1, 2, 3):
                name = 'pizza-feferoni' if taps == 1 else f'pizza-feferoni-{taps}'
                files[name], files[f'{name}-baked'] = hot_peppers(False, taps), hot_peppers(True, taps)
        elif k in AFTER:
            files[f'pizza-{k}'] = LAYERS[k](False)  # never seen baked
        else:
            files[f'pizza-{k}'], files[f'pizza-{k}-baked'] = LAYERS[k](False), LAYERS[k](True)
    for k, draw in REDRAWN.items():
        files[f'pizza-{k}'], files[f'pizza-{k}-baked'] = layer(draw(False)), layer(draw(True))
    for k in OVEN_LOOKS:  # recoloured from the fresh drawing, which stays as it is
        files[f'pizza-{k}-baked'] = baked_art(k)
    def write(files):
        for name, body in files.items():
            (ART / f'{name}.svg').write_text(body.rstrip('\n') + '\n')
        print(len(files), 'files ->', ART)

    write(files)
    write({f'pizza-{k}-burnt': burnt_art(k) for k in BURNT_MARKS})  # recoloured from what was just written


def main():
    if sys.argv[1:] == ['export']:
        return export()
    if len(sys.argv) > 1:
        return one(sys.argv[1])
    ids = [row[0] for _, _, rows in GROUPS for row in rows]
    assert sorted(ids) == sorted(ICONS) == sorted(LAYERS), set(ids) ^ set(ICONS) ^ set(LAYERS)
    out = ['<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Pizza ingredients</title>',
           '<style>body{font-family:ui-rounded,system-ui,sans-serif;background:#fff1c9;color:#3d2817;margin:0 auto;max-width:1240px;padding:24px}'
           'h2{margin:36px 0 12px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(370px,1fr));gap:14px}'
           'article{background:#fff;border:3px solid #5a3a22;border-radius:18px;padding:12px}h3{margin:0}.sl{margin:0 0 8px;color:#8a6a4e}'
           '.row{display:grid;grid-template-columns:1fr 1.5fr 1.5fr;gap:6px;align-items:end}.two{grid-template-columns:1fr 1fr}'
           'figure{margin:0;text-align:center}figcaption{font-size:12px;color:#8a6a4e}.pie{position:relative;aspect-ratio:1}'
           '.pie img{position:absolute;inset:0;width:100%}.btn{aspect-ratio:1;border:3px solid #5a3a22;border-radius:50%;display:grid;place-items:center}'
           '.btn img{width:76%}.note{font-size:13px;margin:8px 0 0}</style>',
           f'<h1>Pizza ingredients</h1><p>{len(EXISTING)} in the game, {len(ids)} proposed. Each shows the button, the pizza while assembling (raw mozzarella) and the baked pizza.</p>',
           '<h2>In the game today</h2><div class="grid">', *[existing_card(*e) for e in EXISTING], '</div>']
    for name, _, rows in GROUPS:
        out += [f'<h2>New: {name}</h2><div class="grid">', *[new_card(*r) for r in rows], '</div>']
    out.append(f'<h1>Menu pizzas</h1><p>All {sum(len(r) for _, r in MENU) + 1} pizzas from the menu. Picete and lepinje are left out: they are other dishes, not pizzas.</p>')
    for name, rows in MENU:
        extra = [calzone()] if name == 'Klasi\u010dne' else []
        out += [f'<h2>{name}</h2><div class="grid">', *[menu_card(*r) for r in rows], *extra, '</div>']
    target = HERE / 'pizza-art-sample.html'
    target.write_text('\n'.join(out))
    print(target, len(ids), 'new ingredients,', target.stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main()
