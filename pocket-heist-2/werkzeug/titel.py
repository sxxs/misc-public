"""Music of the first screen: python titel.py <work folder>, writes ../klang/musik/titel.mp3 (instruments, room and mix: orchester.py)
There from the first beat on: the climbing fifths of the score with drums and low strings. 16 bars that go round:
A with horn and piano | A higher, with brass and voices | B, the cello alone over the drums | A and B at once. The bow accelerates on each return and releases before the seam.
"""
import sys
from kammer import drum, dynamics, section, soft, piano, cello, horn_section, strings
import numpy as np
from orchester import T, begin, fell, mix
from musikthemen import A, AB, B2, CH
begin(sys.argv[1], 84, 16)
FORM = 'Dm Bb F C Dm Bb F C Bb F Gm Am Dm Bb F C'.split()
pia = T('titel', 0, -20, -.12, .6); horn = T('titel', 60, -18, .25, .7); cel = T('titel', 42, -20, .16, .6); voc = T('titel', 53, -25, -.25, .9)
stri = T('titel', 49, -23, 0, .6); vio = T('titel', 48, -24, -.3, .8); kb = T('titel', 43, -20, 0, .3); blech = T('titel', 57, -23, 0, .6)
ost = T('titel', 48, -23, -.15, .3); taik = T('titel', 116, -16, 0, .6); tom = T('titel', 117, -25, .3, .6); becken = T('titel', 0, -29, .2, .8, True)
horn.line(0, A, 0, 96); pia.line(0, A, 0, 84); pia.line(0, A, -12, 70)
horn.line(4, A, 0, 100); vio.line(4, A, 12, 84); voc.line(4, A, 0, 80); pia.line(4, A, 12, 74)
cel.line(8, B2, -12, 100); vio.line(8, [(0, 7.8, 77), (8, 4, 74), (12, 3.8, 76)], 0, 66); voc.line(8, B2, 0, 64)
horn.line(12, A, 0, 104); vio.line(12, A, 12, 90); cel.line(12, AB, 0, 96); voc.line(12, AB, 0, 82); pia.line(12, A, -12, 78)
for i, c in enumerate(FORM):
    R, V = CH[c]; b = i * 4; ruhig = 8 <= i < 12
    kb.n(b, 3.95, R, 84)
    for p in V: stri.n(b, 4.05, p, 66 if ruhig else 80)
    # Half notes at load, then quarters, eighths and finally sixteenths.
    step = (2, 2, 1, 1, .5, .5, .5, .5, 2, 2, 1, 1, .25, .25, .25, .5)[i]
    for beat in np.arange(0, 4, step):
        fifth = beat in (1.5, 3.5) and step <= .5
        pitch = R + (24 if R < 40 else 12) + 7*fifth
        ost.n(b + beat, step*.86, pitch, (88 if beat % 1 == 0 else 68) - 18*(step >= 1))
    for p, n, v in ((0, 41, 118), (1.5, 45, 84), (2.75, 45, 92), (3.5, 48, 78)): taik.n(b + p, .4, n, v - 12 * ruhig)
    if i % 2: tom.n(b + 2.5, .3, 50, 78); tom.n(b + 3, .3, 46, 92)
    if not ruhig: blech.n(b, 2.4, R + 12, 88); blech.n(b, 2.4, R + 19, 78)
    if i in (3, 7, 11): [taik.n(b + 2 + k * .25, .25, 50 if k % 2 else 45, 74 + 6 * k) for k in range(8)]     # each part pushes into the next
    if i in (4, 12): becken.n(b, 3, 49, 100)
for x in (cel, voc, vio):
    for b in np.arange(0, 64, .25): x.cc(b, 11, 92 + 28 * np.sin(np.pi * ((b / 4) % 1)))

def opening(effect, db):
    return dynamics(effect, (0, db), (2, db), (5, -1), (8, -3),
                    (11, -3), (12, 0), (15.25, 0), (16, db))


mix({'titel': .41}, {
    pia: piano, cel: cello(cel, 12),
    horn: opening(horn_section(horn), -4), voc: soft(2300, .49),
    vio: soft(3200, .78), stri: opening(strings, -6), blech: opening(soft(1800, .57), -8),
    ost: opening(section(ost, 'bow', .89, 3500), -11),
    taik: opening(drum(taik, gain=.72), -8), tom: opening(fell, -6), becken: soft(7400, .84),
}, [CH[c][0] for c in FORM], (-27, -26))
