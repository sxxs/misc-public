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
from saal import Player, play
from kammer import cello, drum, dynamics, piano
from orchester import T
from skizzen import B, B2, R1, R2, R4, C, flat, ln, low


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
    pia = T('', 0, -18, -.18, .7); cel = T('', 42, -19, .2, .6); v1 = Player('', 'violins', -22, -.4, .7); v2 = Player('', 'violins', -25, -.2, .7); va = Player('', 'violas', -24, .2, .65)
    kb = Player('', 'bass', -19, .05, .3); spi = Player('', 'celli_spic', -23, -.1, .35); spv = Player('', 'violas_spic', -26, .3, .4); horn = Player('', 'horns', -21, .3, .8); pos = Player('', 'trombones_stac', -25, -.25, .7); tim = T('', 116, -20, 0, .6)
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
    fx = {pia: db(piano, (0, 2), (7.7, 1), (8, -3), (11.8, -3), (12, 4), (15.7, 4), (16, 0), (19.7, 0), (20, 3), (24, 2)), cel: db(cello(cel), (0, 0), (7.6, 0), (8, -1.5), (12, -1.5), (16, 1), (20, 0), (24, 0)),
          v1: db(play(v1, 5200), (0, 0), (11, 0), (12, 1), (15.7, 1), (16, 3.5), (20, 3), (24, 0)), v2: db(play(v2, 4200), (0, 0), (15.7, 0), (16, 2.5), (20, 1), (24, 0)), va: play(va, 4000), kb: play(kb, 1900, 1, 0), pos: play(pos, 2600),
          spi: db(play(spi, 4200), (0, 0), (8, -7), (11, -2), (12, 0), (15, -3), (16, 0), (24, 0)), spv: db(play(spv, 4200), (0, 0), (15, -2), (16, 0), (24, 0)), horn: play(horn, 3000), tim: drum(tim)}
    finish('gespraech', fx, hum=-24)


# ---------------------------------------------------------------- the same piece as the game needs it
# It goes round for minutes, so a crescendo and an afterglow would soon be a nuisance (the author). Three loops of the same length and
# harmony run in step: `weg` is even in loudness, only who plays changes every four bars. With the last core `trieb` (low strings, soft
# drums) comes in at once and `alle` (violins, horns, trombones, big drums)
# swells during the bar before the next line of two bars; both stay until the exit.
# There is no way back and no ending: the fanfare of the success takes over, as in audio.js.
LOOP = [C[c] for c in 'Dm Dm/C Bb As Bb F/A Eb As Dm Dm/F Gm Am Bb F Gm Am Dm Dm/C Eb As Bb F/A Eb As'.split()]
ASK = [(0, 1, 62), (1, 1, 62, -12), (2, 1, 65), (3, 2.6, 62, -8), (6, 1, 67, 2), (7, 2.6, 69, 4), (11, .5, 70, -8), (11.5, .5, 69, -8), (12, 2, 67), (14, 1.8, 64, -6)]


def weg():
    F = LOOP; even = [(b, (92, 106, 112, 98)[b % 4]) for b in range(97)]
    pia = T('', 0, -18, -.18, .7); cel = T('', 42, -19.5, .2, .6); v2 = Player('', 'violins', -26, -.3, .75); va = Player('', 'violas', -24, .2, .65); kb = Player('', 'bass', -20, .05, .3); solo = Player('', 'violin', -25, -.35, .95); horn = Player('', 'horns', -27, .35, 1)
    ln(pia, 0, ASK, 0, 70)                                                       # the piano asks
    ln(pia, 16, B[:5], 0, 72); ln(cel, 16, B[5:], -12, 84)                       # it begins, the cello ends
    ln(solo, 32, [(1, 3, 69), (4, 4, 72), (8, 2, 70), (10, 2, 69), (12, 3.6, 64)], 0, 76)  # a single violin, the riff small beneath it
    for i, m in enumerate((R1, R2, R1, R4)): ln(pia, 32 + i * 4, m, -12 if i % 2 else 0, 58)
    ln(cel, 48, B2, -12, 88); ln(pia, 48, [(2.5, .5, 81), (3, 1, 79), (6, 1, 76), (7, 1, 77), (10.5, .5, 77), (11, 1, 74), (14, 1.8, 72)], 0, 50)
    ln(pia, 64, [(b, d, p + 12, *x) for b, d, p, *x in ASK[:6]], 0, 60); part(horn, 64, [(1, 3, 57), (5, 3, 60), (9, 3, 58), (13, 2.6, 57)], 70); ln(pia, 72, [(1, 1, 70), (2, 1, 69), (3, 1, 67), (4, 2.6, 69)], 0, 62)
    ln(cel, 80, B[:5], -12, 84); ln(pia, 80, B[5:], 0, 70)                       # the other way round: the cello begins, the piano ends
    for i, (r, V) in enumerate(F):                                               # a left hand that never stops and never pushes
        r = low(r); b = i * 4; n = (r, r + (8 if i in (5, 21) else 7), V[1], V[0]) if i % 8 < 4 else (r, V[0], V[2], V[1])
        for k, p in enumerate(n): pia.n(b + k, 3.6 - k if k < 3 else 1, p, 52 if k == 0 else 40)
    top = {'Dm': 65, 'Dm/C': 65, 'Bb': 65, 'As': 64, 'F/A': 65, 'Eb': 67, 'Dm/F': 65, 'Gm': 67, 'Am': 64, 'F': 65}; mid = {'Dm': 62, 'Dm/C': 62, 'Bb': 62, 'As': 62, 'F/A': 60, 'Eb': 62, 'Dm/F': 62, 'Gm': 62, 'Am': 60, 'F': 60}
    names = 'Dm Dm/C Bb As Bb F/A Eb As Dm Dm/F Gm Am Bb F Gm Am Dm Dm/C Eb As Bb F/A Eb As'.split()
    for i, c in enumerate(names):                                                # one bow where the note stays
        va.n(i * 4, 4.0, mid[c], 66)
        if i % 8 > 3 or 8 <= i < 12: v2.n(i * 4, 4.0, top[c], 64)
        kb.n(i * 4, 4.0, F[i][0], 70)
    for x in (cel, solo): swell(x, *even)
    finish('weg', {pia: dynamics(piano, (0, 1.5), (3.7, 1.5), (4, 0), (8, 0), (15.7, 0), (16, 2), (19.7, 2), (20, 0), (23.7, 0), (24, 1.5)), cel: cello(cel), solo: play(solo, 4200), v2: play(v2, 4200), va: play(va, 4000), kb: play(kb, 1900, 1, 0), horn: play(horn, 2600)}, hum=-24, loud=-17.5)


def trieb():
    F = LOOP; spi = Player('', 'celli_spic', -20, -.1, .35); bas = Player('', 'bass_spic', -22, .05, .25); spv = Player('', 'violas_spic', -24, .3, .4); tim = T('', 116, -23, 0, .6)
    for i, (r, V) in enumerate(F):
        q = low(r); b = i * 4
        for k in range(16): spi.n(b + k / 4, .22, q + (0, 0, 7 if i not in (5, 21) else 8, 0, 0, 0, 12, 0)[k % 8], 86 if k % 8 in (0, 3, 6) else 60)
        for k in (0, 1.5, 3): bas.n(b + k, .4, r if r > 27 else r + 12, 88 if k == 0 else 70)
        for k in range(8): spv.n(b + k / 2, .4, V[(2, 1, 0, 1)[k % 4]], 76 if k % 4 == 0 else 58)
        [tim.n(b + k, .5, p, v) for k, p, v in ((0, 41, 84), (1.5, 45, 54), (3, 45, 62))]
    finish('trieb', {spi: play(spi, 4200), bas: play(bas, 2600), spv: play(spv, 4200), tim: drum(tim)}, hum=None, loud=-21)


def alle():
    F = LOOP; v1 = Player('', 'violins', -20, -.4, .7); v2 = Player('', 'violins', -24, -.2, .7); ce = Player('', 'celli', -22, .2, .6); horn = Player('', 'horns', -20, .3, .8); pos = Player('', 'trombones_stac', -24, -.25, .7); tub = Player('', 'tuba', -25, 0, .5); tim = T('', 116, -20, 0, .6)
    def tune(at, notes, v=90): ln(v1, at, notes, 0, v); ln(ce, at, notes, -12, v - 4)
    three = [(0, 1, 50), (1, 1, 57), (2, 5.6, 64), (8, 3.8, 62), (12, 3.6, 57)]    # the main theme's three steps
    part(horn, 0, three, 92); ln(v1, 0, [(2, 6, 69), (8, 4, 74), (12, 3.8, 69)], 0, 80); tune(16, B); part(horn, 16, [(0, 2, 53), (2, 2, 58), (4, 4, 60), (8, 4, 55), (12, 3.8, 57)], 88)
    ln(v1, 32, ASK[:6], 12, 82); ln(v1, 40, [(3, 1, 69), (4, 3.6, 72)], 0, 84); part(horn, 32, [(0, 4, 57), (4, 4, 60), (8, 4, 62), (12, 3.6, 60)], 90); tune(48, B2); part(horn, 48, [(0, 4, 53), (4, 4, 57), (8, 4, 55), (12, 3.8, 57)], 88)
    part(horn, 64, [(0, 1, 50), (1, 1, 57), (2, 5.6, 64), (8, 3.8, 62), (12, 3.6, 57)], 92); ln(v1, 64, [(2, 6, 69), (8, 4, 74), (12, 3.8, 69)], 0, 82); tune(80, B, 92); part(horn, 80, [(0, 2, 53), (2, 2, 58), (4, 4, 60), (8, 4, 55), (12, 3.8, 57)], 90)
    for i, (r, V) in enumerate(F):
        q = low(r); b = i * 4; v2.n(b, 4.0, V[1] if V[1] > 54 else V[2], 74); tub.n(b, 3.4, q, 76)
        for p in (q, q + (8 if i in (5, 21) else 7)): pos.n(b, 1.2, p, 88); pos.n(b + 2.5, 1, p, 74)
        [tim.n(b + k, .5, p, v) for k, p, v in ((0, 38, 114), (1.5, 45, 74), (2.5, 41, 96), (3.5, 45, 68))]
    even = [(b, (96, 108, 114, 100)[b % 4]) for b in range(97)]
    for x in (v1, ce, horn): swell(x, *even)
    finish('alle', {v1: play(v1, 5200), v2: play(v2, 4200), ce: play(ce, 3800), horn: play(horn, 3000), pos: play(pos, 2600), tub: play(tub, 1500), tim: drum(tim)}, hum=None, loud=-17)


def finish(name, fx, layers=(), hum=-25, loud=-15.2):
    """The mix of the sketches, with a hollow where all the middle voices meet and a floor under it"""
    cut = butter(1, [300, 640], 'bandpass', fs=o.SR, output='sos'); keep = o.loopconv
    def hall(x, ir):                                                             # the hall adds most of the mud: thin it there
        y = keep(x, ir); return y - .38 * sosfilt(cut, np.vstack([y, y]), axis=0)[o.N:]
    o.loopconv = hall
    try: s.mix(name, fx, layers, hum, loud)
    finally: o.loopconv = keep


ALL = {'gespraech': (gespraech, 24), 'weg': (weg, 24), 'trieb': (trieb, 24), 'alle': (alle, 24)}
if __name__ == '__main__':
    for name in sys.argv[2:] or ALL:
        f, bars = ALL[name]; o.begin(os.path.join(sys.argv[1], name), 84, bars); o.OUT = o.W; f()
