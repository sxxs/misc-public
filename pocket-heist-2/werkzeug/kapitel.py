"""Chapter music, worked out: python kapitel.py <work folder> [names]. The sketches are in skizzen.py, tools shared.
What the sketches lacked beside titel.py and menue.py (measured): an arc instead of a slope, a loudness curve for every instrument,
real parts instead of block chords struck anew in every bar, a floor below 80 Hz, less between 300 and 650 Hz.
So: calm and lively stretches take turns, strings are written in parts and hold a note where the harmony allows it, the low strings
speed up towards a full stretch, before it nearly everything stops.
"""
import os, sys
import numpy as np
from scipy.signal import butter, sosfilt
import orchester as o
import skizzen as s
from kammer import cello, drum, dynamics, horn_section, piano, soft
from orchester import T
from skizzen import B, B2, R1, R2, R4, C, flat, ln, low

try: import saal                                                                 # recorded strings and brass
except ImportError: saal = None


def part(track, at, notes, v): [track.n(at + b, d + .06, p, v) for b, d, p in notes]
def swell(track, *points):
    """cc 11 over the whole loop: (beat, value), with a small breath in every note group"""
    for b in np.arange(0, o.BEATS, .25): track.cc(b, 11, np.interp(b, *zip(*points)))


def run(track, at, form, bars, v, up=0):
    """Low strings that speed up. bars: for every bar how many strokes, on root, fifth and octave"""
    for i, n in enumerate(bars):
        r = low(form[i][0]) + up; third = 4 if form[i][0] % 12 in (5, 10, 3) else 3
        for k in range(n):
            p = r + ((0, 7, 12, 7) if n < 9 else (0, 7, 12, 7, third + 12, 7, 12, 7))[k % (4 if n < 9 else 8)]
            track.n(at + i * 4 + k * 4 / n, min(.9, 3.4 / n), p, v + (12 if k % (n // 2 or 1) == 0 else 0))


def gespraech():
    """Zwiegespräch, 24 bars: question | answer | lively, the cello tells | breath | all, the line in the violins | afterglow, the main theme from afar"""
    F = [C[c] for c in 'Dm Dm Bb As Bb F/A Eb As Bb F Gm Am Dm Dm/F Eb As Bb F/A Eb As Dm Bb Gm As'.split()]
    pia = T('', 0, -18, -.18, .7); cel = T('', 42, -19, .2, .6); v1 = T('', 48, -22, -.4, .75); v2 = T('', 48, -25, -.2, .75); va = T('', 48, -24, .15, .7)
    kb = T('', 43, -19, .05, .35); spi = T('', 48, -23, -.1, .35); spv = T('', 48, -26, .3, .4); horn = T('', 60, -21, .3, .85); pos = T('', 57, -25, -.25, .7); tim = T('', 116, -20, 0, .6)
    # --- question: the piano alone, below it one low tone
    ln(pia, 0, [(0, 1, 62), (1, 1, 62, -12), (2, 1, 65), (3, 2.6, 62, -8), (6, 1, 67, 2), (7, 2.6, 69, 6), (11, .5, 70, -8), (11.5, .5, 69, -8), (12, 2, 67), (14, 1.8, 64, -8)], 0, 70)
    for b, p, v in ((0, 38, 50), (4, 45, 40), (8, 46, 52), (12, 45, 50)): pia.n(b, 3.8, p, v)
    # --- answer: the piano begins the line, the cello ends it. Violas and second violins hold
    ln(pia, 16, B[:5], 0, 74); ln(cel, 16, B[5:], -12, 88); pia.n(28, 1, 76, 40); pia.n(29, 2.5, 81, 38)
    for i, tens in enumerate((((46, 0), (53, 1), (62, 2)), ((45, 0), (53, 1), (60, 2)), ((51, 0), (55, 1)), ((45, 0), (52, 1)))): [pia.n(16 + i * 4 + b, 3.8 - b, p, 52 - 5 * b) for p, b in tens]
    part(v2, 16, [(0, 8, 65), (8, 4, 67), (12, 4, 64)], 70); part(va, 16, [(0, 4, 62), (4, 4, 60), (8, 8, 62)], 74)
    # --- lively: the riff turns in the piano, the cello tells the line, low strings from two strokes to sixteen
    for i, m in enumerate((R1, R2, R1, R4)): ln(pia, 32 + i * 4, m, -12, 74 + 3 * i); ln(pia, 32 + i * 4, m[-2:], 0, 56 + 3 * i)
    ln(cel, 32, B2, -12, 98); run(spi, 32, F[8:12], (4, 8, 8, 16), 72)
    part(v1, 32, [(0, 3, 70), (3, 5, 72), (8, 4, 74), (12, 4, 72)], 76); part(v2, 32, [(0, 8, 65), (8, 4, 67), (12, 4, 64)], 76); part(va, 32, [(0, 4, 62), (4, 4, 60), (8, 4, 58), (12, 4, 60)], 78)
    part(horn, 40, [(0, 4, 55), (4, 3.6, 57)], 74)
    for i in range(2): [tim.n(40 + i * 4 + b, .5, p, v) for b, p, v in ((0, 38, 88), (1.5, 45, 60), (2.75, 45, 66))]
    # --- breath: one held tone, the piano far above, then the strings gather for the return
    part(v1, 48, [(0, 9, 69)], 62); part(va, 48, [(0, 8, 62)], 60)
    ln(pia, 48, [(0, 1, 74), (1, 1, 74, -12), (2, 1, 77), (3, 2.4, 74, -8), (6, 1, 79, 2), (7, 2.4, 81, 6)], 0, 58); pia.n(48, 6, 38, 50); pia.n(52.5, 3, 53, 40)
    ln(pia, 56, [(1, 1, 70), (2, 1, 69), (3, 1, 67), (4, 1.6, 69)], 0, 60); pia.n(56, 3.8, 51, 48)
    for k, p in enumerate((45, 52, 57, 52, 57, 62, 57, 62, 64, 62, 64, 69)): (spi if p < 58 else spv).n(61 + k / 4, .23, p, 48 + 5 * k)
    [tim.n(62 + k / 4, .3, 41, 36 + 8 * k) for k in range(8)]
    # --- all: the line in the violins, an octave lower in the cellos, horns against it, violas in motion
    ln(v1, 64, B, 0, 92); ln(cel, 64, B, -12, 88); part(horn, 64, [(0, 2, 53), (2, 2, 58), (4, 4, 60), (8, 4, 55), (12, 3.8, 57)], 94)
    part(v2, 64, [(0, 4, 65), (4, 4, 65), (8, 4, 67), (12, 4, 64)], 82)
    run(spi, 64, F[16:20], (16, 16, 16, 16), 84)
    for i in range(4):
        for k in range(8): spv.n(64 + i * 4 + k / 2, .4, F[16 + i][1][(2, 1, 0, 1)[k % 4]], 80 if k % 4 == 0 else 62)
        pia.n(64 + i * 4, 3.5, low(F[16 + i][0]), 84); [pia.n(64 + i * 4, 3, p, 66) for p in F[16 + i][1]]
        for p in (low(F[16 + i][0]), low(F[16 + i][0]) + (8 if i == 1 else 7)): pos.n(64 + i * 4, 1.2, p, 92); pos.n(66.5 + i * 4, 1.1, p, 80)
        [tim.n(64 + i * 4 + b, .5, p, v) for b, p, v in ((0, 38, 118), (1.5, 45, 80), (2.5, 41, 100), (3.5, 45, 74))]
    # --- afterglow: the main theme's three steps in the horns, the strings let go one by one, cello, piano
    part(horn, 80, [(0, 1, 50), (1, 1, 57), (2, 5, 64)], 88); part(v1, 80, [(0, 6, 69)], 70); part(v2, 80, [(0, 8, 57)], 68); part(va, 80, [(0, 12, 62), (12, 3, 57)], 66)
    ln(cel, 88, [(0, 2, 58), (2, 1, 57), (3, 1, 55), (4, 2.6, 57)], 0, 78); pia.n(80, 5, 38, 74); pia.n(88, 3.8, 43, 50); pia.n(92, 3.6, 45, 48); ln(pia, 93, [(0, 1, 69), (1, 1.8, 64, -8)], 0, 56)
    # the basses: one tone, then walking with the harmony, plucked nowhere
    for i in range(24):
        if i in (0, 12): kb.n(i * 4, 7.9, 38, 62)
        elif i in (1, 13): pass
        elif 16 <= i < 20: kb.n(i * 4, 2.4, F[i][0], 100); kb.n(i * 4 + 2.5, 1.4, F[i][0], 90)
        else: kb.n(i * 4, 3.98, F[i][0], 64 if i < 8 or i > 19 else 78 if i < 12 else 60)
    for x in (cel, horn): swell(x, *[(b, (84, 106, 118, 92)[int(b) % 4]) for b in range(0, 97)])
    swell(v1, (0, 100), (32, 78), (44, 110), (48, 96), (56, 58), (57, 90), (64, 100), (76, 122), (80, 104), (86, 40), (96, 90)); swell(v2, (0, 60), (16, 60), (24, 92), (32, 78), (46, 110), (62, 80), (76, 118), (80, 90), (88, 36), (96, 60))
    swell(va, (0, 60), (16, 66), (26, 100), (32, 84), (46, 112), (48, 84), (56, 40), (78, 110), (88, 74), (95, 44), (96, 60))
    db = lambda f, *p: dynamics(f, *p)
    rec = saal is not None
    S = lambda t, kind, plain, cut, gain=1: saal.section(t, kind, .92, cut, gain) if rec else soft(plain, gain)
    fx = {pia: db(piano, (0, 2), (7.7, 1), (8, -3), (11.8, -3), (12, 4), (15.7, 4), (16, 0), (19.7, 0), (20, 3), (24, 2)), cel: db(cello(cel), (0, 0), (7.6, 0), (8, -1.5), (12, -1.5), (16, 1), (20, 0), (24, 0)),
          v1: db(S(v1, 'violin', 3300, 4600), (0, 0), (11, 0), (12, 1), (15.7, 1), (16, 3.5), (20, 3), (24, 0)), v2: db(S(v2, 'violin', 2900, 3800), (0, 0), (15.7, 0), (16, 2.5), (20, 1), (24, 0)), va: S(va, 'viola', 2700, 3600), kb: S(kb, 'bass', 1470, 1900), pos: S(pos, 'trombone', 1900, 2300),
          spi: db(S(spi, 'cellospic', 3000, 3800), (0, 0), (8, -7), (11, -2), (12, 0), (15, -3), (16, 0), (24, 0)), spv: db(S(spv, 'violaspic', 3000, 3900), (0, 0), (15, -2), (16, 0), (24, 0)), horn: horn_section(horn), tim: drum(tim)}
    finish('gespraech', fx, hum=-24)


def finish(name, fx, layers=(), hum=-25, loud=-15.2):
    """The mix of the sketches, with a hollow where all the middle voices meet and a floor under it"""
    cut = butter(1, [300, 640], 'bandpass', fs=o.SR, output='sos'); keep = o.loopconv
    def hall(x, ir):                                                             # the hall adds most of the mud: thin it there
        y = keep(x, ir); return y - .38 * sosfilt(cut, np.vstack([y, y]), axis=0)[o.N:]
    o.loopconv = hall
    try: s.mix(name, fx, layers, hum, loud)
    finally: o.loopconv = keep


ALL = {'gespraech': (gespraech, 24)}
if __name__ == '__main__':
    for name in sys.argv[2:] or ALL:
        f, bars = ALL[name]; o.begin(os.path.join(sys.argv[1], name), 84, bars); o.OUT = o.W; f()
