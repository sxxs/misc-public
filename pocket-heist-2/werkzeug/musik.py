"""Composes and renders the score of Pocket Heist 2: python musik.py <work folder>
Instruments, room and mix: orchester.py. Needs mido, numpy, scipy, fluidsynth, ffmpeg and the sound library MuseScore General (MIT, package musescore-general-soundfont).

Far out in space: slow, wide, open fifths, nothing chromatic, no swing, no plucked bass. (The first score sounded like James Bond.)
Two themes that answer each other. A climbs in fifths and lets go: a soft piano with a long echo. B comes down in steps: a solo cello.
24 bars: A | B | A with strings and horn | B with voices | both at once | almost nothing, then the horn calls the beginning of A.
Three stems of the same length run in step (audio.js): grund (drone, pulse, both themes), schlag (drums far away), alarm (low strings, brass, taiko).
"""
import sys
import numpy as np
from orchester import T, begin, echo, fell, mix, weich
begin(sys.argv[1], 84, 24); BEATS = 96

# ---------------------------------------------------------------- material (d minor, only its own seven notes)
A = [(0, 1, 62), (1, 1, 69, 2), (2, 1.9, 76, 8), (4, 1.4, 74), (5.5, .5, 72, -6), (6, 1.9, 69, -4),
     (8, 1, 62), (9, 1, 69, 2), (10, 1.9, 77, 10), (12, 1.4, 76), (13.5, .5, 72, -6), (14, 1.9, 67, -4)]
B = [(0, 3, 69), (3, 1, 67), (4, 2, 65), (6, 2, 64), (8, 3, 62), (11, 1, 64), (12, 3.8, 64, -6)]
B2 = [(0, 3, 69), (3, 1, 72), (4, 2, 74, 6), (6, 2, 72), (8, 3, 70), (11, 1, 69), (12, 3.8, 64, -4)]
AB = [(0, 3, 69), (3, 1, 67), (4, 3, 65), (7, 1, 67), (8, 2, 69), (10, 2, 72, 6), (12, 3.8, 67)]        # B over the chords of A
CH = {'Dm': (38, [57, 62, 64]), 'Bb': (34, [57, 62, 65]), 'F': (41, [57, 60, 67]), 'C': (36, [55, 60, 64]), 'Gm': (43, [58, 62, 69]), 'Am': (33, [57, 59, 64])}
FORM = 'Dm Bb F C Bb F Gm Am Dm Bb F C Bb F Gm Am Dm Bb F C Dm Dm Bb C'.split()

pia = T('grund', 0, -19, -.12, .75); hoch = T('grund', 15, -31, .4, .9)                     # hammered strings, only a shimmer on the piano
cel = T('grund', 42, -18.5, .16, .6); voc = T('grund', 53, -26, -.25, .9); horn = T('grund', 60, -24, .3, .8)
stri = T('grund', 49, -26, 0, .7); vio = T('grund', 48, -26, -.3, .8); kb = T('grund', 43, -22, 0, .3); glas = T('grund', 92, -31, .3, .9)
taik = T('schlag', 116, -19, 0, .7); tom = T('schlag', 117, -27, .3, .7); gran = T('schlag', 0, -25, -.1, .5, True, 0)
ost = T('alarm', 48, -20, -.15, .3); ost2 = T('alarm', 43, -21, .15, .25); blech = T('alarm', 57, -22, 0, .6); hor2 = T('alarm', 60, -24, .3, .6); war = T('alarm', 116, -18, 0, .45); see = T('alarm', 49, -26, .2, .7)

pia.line(0, A, 0, 70); pia.line(0, [(0, 3.8, 38), (4, 3.8, 46), (8, 3.8, 41), (12, 3.8, 48)], 0, 56)
cel.line(4, B, -12, 84); pia.line(4, [(2, 1, 81), (3, 1, 77), (6.5, 1.4, 76), (10, 1, 77), (11, 1, 74), (14, 1.8, 71)], 0, 46)   # the piano only nods meanwhile
pia.line(8, A, 0, 80); pia.line(8, A, -12, 62); hoch.line(8, A, 12, 60); horn.line(8, [(0, 3.8, 57), (4, 3.8, 58), (8, 3.8, 60), (12, 3.8, 55)], 0, 66)
cel.line(12, B2, -12, 92); voc.line(12, B2, 0, 78); vio.line(12, [(0, 7.8, 77), (8, 4, 74), (12, 3.8, 71)], 0, 62)
pia.line(16, A, 0, 84); pia.line(16, A, -12, 56); hoch.line(16, A, 12, 74); cel.line(16, AB, 0, 88); vio.line(16, AB, 12, 62); voc.line(16, AB, 0, 66); horn.line(16, [(0, 4, 50), (4, 4, 58), (8, 4, 53), (12, 3.8, 55)], 0, 68)
pia.line(20, [(2, 1.9, 81, -14), (6, 1.9, 76, -20)], 0, 60); horn.line(21, [(0, 1, 50), (1, 1, 57), (2, 6, 64, 6), (8, 1, 60), (9, 2.8, 55)], 0, 82); glas.line(20, [(0, 7.8, 76), (0, 7.8, 81), (8, 7.8, 77), (8, 7.8, 74)], 0, 70)
cel.line(20, [(0, 7.6, 38), (0, 7.6, 45), (8, 4, 46), (12, 3.8, 48)], 0, 60)
for i, c in enumerate(FORM):
    R, V = CH[c]; b = i * 4; voll = 8 <= i < 20
    kb.n(b, 3.95, R, 70 if voll else 56)
    if i >= 4:
        for p in V: stri.n(b, 4.05, p - (0 if voll else 12 if p > 60 else 0), 66 if voll else 46)
    # drums: one far blow and its answer, more of them only while both themes play
    taik.n(b, .5, 41, 104); taik.n(b + 2.75, .4, 45, 58)
    if voll: taik.n(b + 1.5, .4, 45, 66); taik.n(b + 3.5, .4, 48, 62)
    if i % 2: tom.n(b + 2.5, .3, 50, 70); tom.n(b + 3, .3, 46, 84)
    if 16 <= i < 20: [taik.n(b + p, .3, 50, 60 + 14 * (p % 1 == 0)) for p in (.5, 1, 2, 2.25, 3)]
    if i % 4 == 0: gran.n(b, .5, 36, 100)
    # alarm: three, three, two on the root, always the same: something is coming nearer
    for k in range(16):
        v = 100 if k % 16 in (0, 3, 6, 8, 11, 14) else 66; ost.n(b + k * .25, .2, R + 24 + (7 if k in (6, 14) else 0), v); ost2.n(b + k * .25, .2, R + 12, v)
    blech.n(b, 2.6, R + 12, 96); blech.n(b, 2.6, R + 19, 84); hor2.n(b + 3, .9, R + 24, 84); hor2.n(b, 2.8, R + 19, 84)
    for p in (0, .75, 1.5, 2, 2.75, 3.5): war.n(b + p, .3, 41 if p in (0, 2) else 47, 112 if p in (0, 2) else 84)
    for p in V: see.n(b, 4, p + 12, 70)
for x in (cel, vio, voc, horn): # breathing
    for b in np.arange(0, BEATS, .25): x.cc(b, 11, 88 + 30 * np.sin(np.pi * ((b / 4) % 1)))
for b in np.arange(0, BEATS, .25): blech.cc(b, 11, 127 - 75 * min(1, (b % 4) / 2.6))

zart = lambda y: weich(y, 5200)
mix({'grund': .55, 'schlag': 1.5, 'alarm': .55}, {pia: lambda y: echo(weich(y, 4200)), hoch: zart, voc: zart, vio: zart, stri: zart, taik: fell, tom: fell, war: fell}, [CH[c][0] for c in FORM])
