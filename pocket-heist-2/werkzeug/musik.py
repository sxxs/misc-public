"""Composes and renders the score of Einheit Eins: python musik.py <work folder>
Instruments, room and mix: orchester.py. Needs VSCO-2-CE (VSCO environment variable), soundfile, mido, numpy, scipy, fluidsynth, ffmpeg and the sound library MuseScore General (MIT, package musescore-general-soundfont).

Far out in space: slow, wide, open fifths, nothing chromatic, no swing, no plucked bass. (The first score sounded like James Bond.)
Two themes that answer each other. A climbs in fifths and lets go: a soft piano with a long echo. B comes down in steps: a solo cello.
24 bars: A | B | A with strings and horn | B with voices | both at once | almost nothing, then the horn calls the beginning of A.
Three stems of the same length run in step (audio.js): grund (drone, pulse, both themes), schlag (drums far away), alarm (low strings, brass, taiko).
"""
import os, sys
from kammer import drum, dynamics, section, soft, piano, cello, horn_section, strings
import numpy as np
from orchester import SF, T, begin, fell, mix
if not os.path.isfile(SF):
    raise FileNotFoundError(f'{SF}: set MUSESCORE_SF to MuseScore_General_Full.sf3')
begin(sys.argv[1], 84, 24); BEATS = 96

# ---------------------------------------------------------------- material (d minor, only its own seven notes)
from musikthemen import A, AB, B, B2, CH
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

# Alarm can fade in on any beat. A brass warning across two bars, with
# space for a reply. The bowed parts hold the tension through each rest.
for i, chord in enumerate(FORM):
    R, V = CH[chord]
    b = 4*i
    ost.n(b, 3.78, V[1], 70)
    ost2.n(b, 1.36, R+12, 89)
    ost2.n(b+2, 1.72, R+12, 78)
    if i % 2 == 0:
        blech.n(b, .64, R+12, 104)
        blech.n(b+1, 1.78, R+19, 100)
        hor2.n(b+1, 2.2, R+24, 84)
        hits = [(0, 41, 118), (.75, 45, 80), (1, 41, 105), (3.5, 47, 74)]
    else:
        blech.n(b, 2.42, R+12, 92)
        hor2.n(b+.5, 1.45, V[2], 90)
        hor2.n(b+2, 1.28, V[1], 82)
        hits = [(0, 41, 113), (2, 45, 94), (2.5, 41, 106)]
        if i % 4 == 3:
            hits.extend([(3.25, 47, 71), (3.5, 47, 88), (3.75, 45, 98)])
    for offset, pitch, velocity in hits:
        war.n(b+offset, .35, pitch, velocity)
    see.n(b, 3.85, V[0]+12, 68)
    see.n(b, 3.85, V[2]+12, 60)
for x in (cel, vio, voc, horn): # breathing
    for b in np.arange(0, BEATS, .25): x.cc(b, 11, 88 + 30 * np.sin(np.pi * ((b / 4) % 1)))
for b in np.arange(0, BEATS, .25): blech.cc(b, 11, 127 - 75 * min(1, (b % 4) / 2.6))


# Leave room for the pickups and Vera. Keep the hammered attacks behind the piano.
mix({'grund': .56, 'schlag': .83, 'alarm': .55}, {
    pia: piano,
    hoch: soft(2550, .39), glas: soft(2450, .45), voc: soft(2300, .49),
    cel: cello(cel, 12),
    horn: dynamics(horn_section(horn), (19.9, 0), (20, -5), (22.95, -5), (23.3, 0)),
    vio: soft(3200, .78), stri: strings,
    taik: drum(taik, gain=1.32), tom: fell,
    ost: soft(2700, .65), ost2: soft(2650, .84),
    blech: soft(2950, .95), hor2: section(hor2, 'horn', .88, 2750),
    war: drum(war, .52, 1.28), see: soft(2900, .77),
}, [CH[c][0] for c in FORM])
