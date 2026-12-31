"""Music of the menu and the editor: python menue.py <work folder>, writes ../klang/musik/menue.mp3 (instruments, room and mix: orchester.py)
The theme of the first score, the sneaking riff that stops before its last note, taken into space: slower, no swing, no walking
bass, no drum kit. A soft piano and a clean guitar with a tape echo have the riff, the cello answers. 16 bars: A | B | A fuller | B with voices.
"""
import sys
from kammer import soft, piano, cello, horn_section, strings
import numpy as np
from orchester import T, begin, echo, mix, weich
begin(sys.argv[1], 84, 16)
A1 = [(0, .45, 62), (.5, .45, 62, -12), (1, .45, 65), (1.5, .45, 62, -10), (2.5, .45, 68, 4), (3, 1, 69, 8)]     # da da di da . ba DAA
A2 = [(.5, .45, 72, 4), (1, .45, 69), (1.5, .45, 68), (2, .45, 67), (2.5, .45, 65), (3, 1, 62, 6)]
A4 = [(.5, .45, 65), (1, .45, 67), (1.5, .45, 68), (2, 2, 69, 8)]
B = [(0, 2, 74), (2, 1, 72), (3, 1, 70), (4, 2.9, 69, -4), (7, 1, 72, -4), (8, 2, 70), (10, 1, 69), (11, 1, 67), (12, 2, 69), (14, 1.8, 64, -8)]
B2 = [(0, 2, 74), (2, 1, 77), (3, 1, 76), (4, 2.9, 72, -4), (7, 1, 69, -4), (8, 2, 70), (10, 1, 74), (11, 1, 72), (12, 2, 73, 4), (14, 1.8, 76, -4)]
CH = {'Dm': (38, [57, 62, 65]), 'Bb': (34, [58, 62, 65]), 'F': (41, [57, 60, 65]), 'Gm': (43, [58, 62, 67]), 'A': (33, [57, 61, 64])}
FORM = 'Dm Dm Dm A Bb F Gm A Dm Dm Dm A Bb F Gm A'.split()
pia = T('menue', 0, -20, -.15, .7); git = T('menue', 27, -24, .25, .7); cel = T('menue', 42, -19, .12, .6); voc = T('menue', 53, -27, -.25, .9)
stri = T('menue', 49, -26, 0, .8); kb = T('menue', 43, -23, 0, .3); horn = T('menue', 60, -27, .3, .9); glas = T('menue', 92, -31, -.3, .9)
for b in (0, 8):
    for i, m in enumerate((A1, A2, A1, A4)): pia.line(b + i, m, 0, 74 + b // 2); pia.line(b + i, m[-1:], -12, 56); git.line(b + i, m, -12 if b else 0, 62)
cel.line(4, B, -12, 84); cel.line(12, B2, -12, 92); voc.line(12, B2, 0, 74)
for b in (4, 12): pia.line(b, [(2.5, .45, 80, -8), (3, 1, 81), (6.5, .45, 80, -8), (7, 1, 81), (10.5, .45, 76), (11, 1, 77), (14.5, .45, 80, -8), (15, .9, 81)], 0, 48) # only its last two notes, from far away
horn.line(8, [(0, 7.8, 50), (8, 4, 53), (12, 3.8, 52)], 0, 62); glas.line(8, [(0, 7.8, 81), (8, 7.8, 76)], 0, 64)
for i, c in enumerate(FORM):
    R, V = CH[c]; kb.n(i * 4, 3.95, R, 60)
    if i >= 4:
        for p in V: stri.n(i * 4, 4.05, p, 50 if i < 12 else 62)
for x in (cel, voc, horn):
    for b in np.arange(0, 64, .25): x.cc(b, 11, 88 + 30 * np.sin(np.pi * ((b / 4) % 1)))

# Same room as flight, enough space for the short metallic menu actions.
mix({'menue': .59}, {
    pia: piano, git: lambda x: echo(weich(x, 2350), 4, .36)*.76,
    cel: cello(cel, 12), horn: horn_section(horn),
    voc: soft(2300, .49), glas: soft(2450, .45), stri: strings,
}, [CH[c][0] for c in FORM], (-26, -29))
