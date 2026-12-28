"""The fanfare of a success: python triumph.py <work folder>, writes ../klang/musik/triumph.mp3 (first mission, hard levels) and triumph2.mp3 (shorter).
The climbing fifths of the score at last reach their major chord: d minor, b flat, c, D. One beat of roll, then the blow; app.js knows when the last chord falls.
"""
import sys
import numpy as np
from orchester import T, begin, echo, fell, mix, weich
def stueck(name, melodie, akkorde, ende, takte):
    begin(sys.argv[1], 100, takte); n = takte * 4
    horn = T(name, 60, -15, -.2, .6); trp = T(name, 56, -20, .15, .55); pos = T(name, 57, -18, .3, .5); tub = T(name, 58, -20, 0, .4)
    chor = T(name, 52, -21, 0, .9); stri = T(name, 48, -20, -.1, .6); kb = T(name, 43, -20, .1, .3); pia = T(name, 0, -22, -.15, .7)
    taik = T(name, 116, -14, 0, .6); pauk = T(name, 47, -17, 0, .5); beck = T(name, 0, -24, 0, .8, True, 0); glock = T(name, 14, -25, .3, .9)
    for k in range(12): taik.n(k / 12, .1, 45 + k % 3, 44 + 6 * k); pauk.n(k / 12, .1, 38, 40 + 6 * k) # the roll
    for b, d, p in melodie:
        w = 118 if b >= ende else 104
        horn.n(b, d, p - 12, w); trp.n(b, d, p, w - 8); stri.n(b, d, p, w - 14); stri.n(b, d, p + 12, w - 22); pia.n(b, min(d, 3), p, 96); pia.n(b, min(d, 3), p + 12, 84)
    for b, d, wurzel, toene in akkorde:
        for p in (wurzel, wurzel + 12): kb.n(b, d, p, 112); tub.n(b, d, p, 108)
        for p in toene: pos.n(b, d, p, 104); chor.n(b, d, p + 12, 108); stri.n(b, d, p + 12, 84)
        beck.n(b, 1, 49 if b in (1, ende) else 57, 118 if b in (1, ende) else 84)
        for k, v in ((0, 124), (.75, 86), (1, 100), (1.5, 92)):
            if b + k < ende + 1: taik.n(b + k, .4, 41 if k == 0 else 46, v); pauk.n(b + k, .4, 38 if wurzel % 12 in (2, 9) else 36 + wurzel % 12 - 12 * (wurzel % 12 > 5), v - 12)
    for k in range(10): glock.n(ende + k * .25, 1.5, (74, 78, 81, 86, 90, 86, 93, 90, 98, 102)[k], 96 - 4 * k)
    for k, v in ((0, 127), (1, 104), (2, 110), (2.5, 84), (3, 122)): taik.n(ende + k, .8, 38, v); pauk.n(ende + k, .8, 38, v - 8)
    zart = lambda y: weich(y, 7500)
    mix({name: .75}, {pia: echo, taik: fell, trp: zart, chor: zart}, [38] * takte, (-60, -90))
D, BB, C = [57, 62, 65], [58, 62, 65], [60, 64, 67]; DUR = [57, 62, 66]
stueck('triumph', [(1, 1, 62), (2, 1, 69), (3, 1.9, 76), (5, 1, 77), (6, .9, 74), (7, 1, 79), (8, .9, 76), (9, 1, 78), (10, 5.5, 81)], [(1, 3.9, 38, D), (5, 1.9, 34, BB), (7, 1.9, 36, C), (9, 6.5, 38, DUR)], 9, 7)
stueck('triumph2', [(1, 1, 62), (2, 1, 69), (3, 1, 79), (4, .9, 76), (5, 1, 78), (6, 3.8, 81)], [(1, 1.9, 34, BB), (3, 1.9, 36, C), (5, 4.8, 38, DUR)], 5, 6)
