"""The scores of missions 18 to 20 and the alarm: python spaet.py <work folder> [18 18k 19 20 alarm]
Writes loops into <work folder>/<piece>/, not into the game. Same needs as musik.py (VSCO, MUSESCORE_SF).

18  The theme climbs, the bass goes down step by step (d c b flat a): the core stands in its place.
18k The core has been pulled: pure joy, theme A in F major. Measured in flown solutions this happens three times for 6 to 26
    seconds, so everything important comes at once: a run, the blow on beat 2, a call, and from bar 2 on 16 bars that go round.
    It is started from its beginning with every pull. The last two bars are empty, only the end rings there.
19  A cheerful walk in F that gathers company. Measured, a guard follows almost from the beginning to the end, so the piece grows
    with the switches that have been pressed: `m19` alone (2 to 4 s), `m19folge` the first one sings along in thirds and sixths and
    trots half a beat behind, `m19zwei` after the first switch (29 to 42 s), `m19alle` after the second (14 to 21 s).
20  A waltz at 168, 64 bars, three layers that add up: far away (measured 21 to 56 s), half way (10 to 25 s, one may already be glad),
    close to the stove (16 to 32 s, everything). A sentence of the tune lasts 17 s, so every layer is heard with a whole one.
alarm  Four bars, started from the beginning with every sighting, the music steps far back meanwhile. A sighting lasts 1.5 to
    2.6 seconds, so each beat repeats the alarm. Nothing in it is high. One alarm for all pieces, all share these notes.
    `tief` pushed low brass, `heuler` a low siren, once up and down in a beat. High horns and plucked strings were turned down.
"""
import os, sys
import numpy as np
import orchester as o
from orchester import T
from kammer import drum, section, soft, piano, cello, horn_section, strings
from musikthemen import A, B, B2

# Open voicings: b flat stays in the bass where the tunes have an a, and f where they have an e.
C = {'Dm': (38, [57, 62, 64]), 'F/C': (36, [57, 60, 69]), 'Bb': (34, [53, 62, 65]), 'Am': (33, [55, 60, 64]), 'F/A': (33, [57, 60, 69]),
     'Gm': (31, [55, 62, 67]), 'F': (41, [57, 60, 69]), 'C': (36, [55, 60, 64])}
J = {**C, 'Dm': (38, [57, 62, 69])}                                                # the cheerful pieces have an f over it
STEPS = [p for p in range(24, 108) if p % 12 in (0, 2, 4, 5, 7, 9, 10)]
TRIAD = {'Dm': (2, 5, 9), 'F/C': (5, 9, 0), 'F/A': (5, 9, 0), 'F': (5, 9, 0), 'Bb': (10, 2, 5), 'Am': (9, 0, 4), 'Gm': (7, 10, 2), 'C': (0, 4, 7)}
drone, puls = o.drone, o.puls


def low(r): return r + 12 if r < 41 else r                                      # where small speakers still hear it
def quiet(*_): return np.full((o.N, 2), 1e-3)


def breathe(*tracks, bar=4):
    for x in tracks:
        for b in np.arange(0, o.BEATS, .25): x.cc(b, 11, 90 + 28 * np.sin(np.pi * ((b / bar) % 1)))


def beats(track, at, notes, tr=0, v=80):
    for x in notes: track.n(at + x[0], x[1], x[2] + tr, v + (x[3] if len(x) > 3 else 0))


def synth(notes, tail=.45, bright=4, echo=(.75, .45), attack=.004):
    """Plucked electricity that dances from side to side. notes: (beat, pitch, loudness)"""
    y = np.zeros((2 * o.N + 8 * o.SR, 2)); beat = 60 / o.BPM * o.SR
    for j, (b, p, v) in enumerate(notes):
        q = np.arange(int(tail * 2.2 * o.SR)) / o.SR; f = o.hz(p)
        s = v * sum(np.sin(2 * np.pi * f * h * q * (1 + .0007 * h)) / h * np.exp(-h / bright) for h in range(1, 9) if f * h < 9000) * np.exp(-q * 3 / tail) * np.clip(q / attack, 0, 1) * np.clip((q[-1] - q) / .02, 0, 1)
        for e in range(4 if echo else 1):
            i = int((b + e * (echo[0] if echo else 0)) * beat); g = (echo[1] if echo else 1) ** e
            side = (j + e) % 2
            for w in (0, o.N): y[i + w:i + w + len(s), side] += g * s; y[i + w:i + w + len(s), 1 - side] += .4 * g * s
    return y[o.N:2 * o.N]


def render(G, fx, hum=None, dance=None, levels=(-90, -90)):
    """hum and dance are drawn into the first stem"""
    o.drone, o.puls = hum or quiet, dance or quiet
    try: o.mix(G, fx, None, levels)
    finally: o.drone, o.puls = drone, puls


def m18():
    o.begin(o.OUT, 84, 24)
    form = 'Dm F/C Bb Am Bb F/A Gm Am Dm F/C Bb Am Bb F/A Gm Am Dm Dm F/C F/C Bb Bb Am Am'.split(); ch = [C[c] for c in form]; S = 'm18'
    pia = T(S, 0, -18, -.12, .75); kb = T(S, 43, -21, 0, .3); stri = T(S, 49, -25, 0, .7); cel = T(S, 42, -19, .16, .6); horn = T(S, 60, -24, .3, .8); voc = T(S, 53, -29, -.25, .9)
    broad = [(2 * n[0], 2 * n[1], *n[2:]) for n in A]
    pia.line(0, A, 0, 72); pia.line(8, A, 0, 80); pia.line(16, broad, 0, 78); pia.line(16, broad, -12, 58)
    for b in (4, 12): pia.line(b, [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)], 0, 50)           # only the ends of the other's phrases
    cel.line(4, B, -12, 84); cel.line(12, B2, -12, 94); voc.line(12, B2, 0, 70)
    cel.line(16, [(0, 8, 53), (8, 8, 57), (16, 8, 50), (24, 4, 52), (28, 3.8, 57)], 0, 78)
    for b, v in ((0, 60), (8, 74)): horn.line(b, [(0, 4, 57), (4, 4, 60), (8, 4, 62), (12, 2, 64), (14, 1.8, 60)], 0, v)  # up against the bass
    horn.line(16, [(0, 7.8, 57), (8, 7.8, 60), (16, 7.8, 62), (24, 7.6, 64)], 0, 70)
    for i, (R, V) in enumerate(ch):
        kb.n(i * 4, 3.95, R, 66 if i < 8 else 80)
        for p in V: stri.n(i * 4, 4.05, p, 52 if i < 8 else 68)
    breathe(cel, voc, horn)
    o.mix({S: .6}, {pia: piano, kb: soft(1470, .9), stri: strings, cel: cello(cel, 12), horn: horn_section(horn), voc: soft(2300, .5)}, [c[0] for c in ch], (-26, -30))


# Theme A in major (two steps higher in the scale of f), its answer, and the way back
JOY = [(0, 1, 65), (1, 1, 72, 2), (2, 1.9, 79, 8), (4, 1.4, 77), (5.5, .5, 76, -6), (6, 1.9, 72), (8, 1, 65), (9, 1, 72, 2), (10, 1.9, 81, 10), (12, 1.4, 79), (13.5, .5, 76, -6), (14, 1.9, 72)]
GLAD = [(0, 1.5, 82, 4), (1.5, .5, 81), (2, 2, 77), (4, 1.5, 79), (5.5, .5, 77), (6, 1, 76), (7, 1, 79), (8, 1.5, 81, 6), (9.5, .5, 79), (10, 2, 76), (12, 2, 77), (14, 1, 74), (15, 1, 77)]
HOME = [(0, 1, 82, 4), (1, 1, 81), (2, 2, 77), (4, 2, 84, 10), (6, 2, 79), (8, 1.5, 81, 6), (9.5, .5, 79), (10, 2, 77), (12, 3.8, 79, 4)]


def m18k():
    o.begin(o.OUT, 84, 20); S = 'm18gezogen'
    form = 'F Dm Bb C Bb C Am Dm F Dm Bb C Bb C F C'.split()
    horn = T(S, 60, -17, -.1, .6); pos = T(S, 57, -24, .2, .5); trp = T(S, 56, -25, .2, .6); vio = T(S, 48, -25, -.25, .8); stri = T(S, 49, -23, 0, .6); voc = T(S, 52, -25, 0, .9)
    kb = T(S, 43, -20, 0, .3); run = T(S, 46, -21, .15, .7); pia = T(S, 0, -22, -.15, .6); taik = T(S, 116, -18, 0, .6); beck = T(S, 0, -27, .1, .8, True); glock = T(S, 9, -28, .3, .8)
    # the pull: two beats up, then the blow
    up = [p for p in STEPS if 60 <= p <= 88]
    for k, p in enumerate(up): run.n(k * 2 / len(up), .5, p, 70 + 2 * k); vio.n(k * 2 / len(up), .16, p, 56 + 2 * k)
    for k in range(8): taik.n(k / 4, .2, 45 + k % 2 * 3, 44 + 8 * k)
    kb.n(0, 1.9, 36, 90); [stri.n(0, 1.9, p, 70) for p in C['C'][1]]
    for p in (53, 57, 60, 65): horn.n(2, 2, p, 112); pos.n(2, 2, p, 100); voc.n(2, 2, p + 12, 100); stri.n(2, 2, p, 96)
    for p in (72, 77, 81): trp.n(2, 1.9, p, 96); vio.n(2, 2, p, 84)
    kb.n(2, 2, 41, 110); beck.n(2, 3, 49, 112)
    for k, v in ((2, 124), (2.75, 90), (3, 104), (3.5, 84)): taik.n(k, .5, 38, v)
    beats(horn, 4, [(0, .5, 65), (.5, .5, 72), (1, 1, 77, 6), (2, .5, 72), (2.5, .5, 77), (3, 1, 79, 8)], 0, 108); beats(trp, 4, [(2, .5, 72), (2.5, .5, 77), (3, 1, 79)], 0, 96)
    for b, c in ((4, 'Bb'), (6, 'C')):
        kb.n(b, 1.95, J[c][0], 100); [stri.n(b, 2, p, 84) for p in J[c][1]]; taik.n(b, .5, 38, 112); taik.n(b + 1.5, .4, 45, 84)
    # 16 bars that go round
    for bar, t in ((2, JOY), (6, GLAD), (10, JOY), (14, HOME)):
        big = bar >= 10
        horn.line(bar, t, -12 if t is not JOY else 0, 100 + 6 * big); pia.line(bar, t, 0, 84); pia.line(bar, t, 12, 64)
        vio.line(bar, t, 0 if t is not JOY else 12, 70); glock.line(bar, t, 12 if t is JOY else 0, 62)
        if big: trp.line(bar, t, 0, 88); voc.line(bar, t, 0, 84)
    for i, c in enumerate(form):
        R, V = J[c]; b = 8 + i * 4; big = i >= 8
        kb.n(b, 1.9, R, 100); kb.n(b + 2, 1.9, R, 88)
        for p in V: stri.n(b, 4.05, p, 80); big and pos.n(b, 3.6, p, 84)
        for k, v in ((0, 118), (1.5, 78), (2, 98), (3, 76), (3.5, 86)): taik.n(b + k, .4, 38 if k in (0, 2) else 45, v - 14 * (not big))
        if i % 4 == 3: [taik.n(b + 3 + k / 4, .2, 48, 70 + 10 * k) for k in range(4)]
        if i % 4 == 0: beck.n(b, 3, 49, 104 if i in (0, 8) else 84)
    breathe(vio, voc)
    spark = []
    for i, c in enumerate(form):
        t = sorted(p for p in range(77, 101) if p % 12 in TRIAD[c]); shape = (0, 2, 4, 3, 1, 3, 5, 4)
        spark += [(8 + i * 4 + k / 4, t[min(shape[k % 8], len(t) - 1)], 1 if k % 4 == 0 else .6) for k in range(16)]
    render({S: .6}, {horn: horn_section(horn), pos: soft(2300, .8), trp: soft(3600, .8), vio: soft(3400, .75), stri: strings, voc: soft(2800, .8), kb: soft(1470, .9), pia: piano, taik: drum(taik), run: soft(5000, .9), beck: soft(7000, .8)},
           None, lambda *_: synth(spark), (-90, -25))


def along(notes, form, bar):
    """A second voice for a tune: a third or a sixth below, whichever belongs to the chord and lies nearer to its last note."""
    out, last = [], None
    for n in notes:
        c = TRIAD[form[int(n[0] // bar) % len(form)]]; i = STEPS.index(n[2]); two = [STEPS[i - 2], STEPS[i - 5]]
        fit = [p for p in two if p % 12 in c] or two
        p = min(fit, key=lambda q: abs(q - (last if last is not None else n[2] - 9))); last = p; out.append((n[0], n[1], p, *n[3:]))
    return out


def m19():
    o.begin(o.OUT, 84, 24)
    one = 'F C Dm Bb F Am Bb C'.split(); two = 'Dm Am Bb F Gm F/A Bb C'.split(); form = one + two + one
    P = [(0, 1, 77, 4), (1, 1, 72), (2, 1.9, 69), (4, 1.5, 67), (5.5, .5, 69), (6, 1.9, 72, 4), (8, 1, 77, 4), (9, 1, 74), (10, 1.9, 69), (12, 1.5, 70), (13.5, .5, 72), (14, 1.9, 74, 4),
         (16, 1, 77, 4), (17, 1, 72), (18, 1.9, 69), (20, 1.5, 72), (21.5, .5, 74), (22, 1.9, 76, 6), (24, 1, 77), (25, 1, 74), (26, 1, 70), (27, 1, 74), (28, 1, 76), (29, 1, 79, 6), (30, 1.8, 76)]
    Q = [(0, 1.5, 74), (1.5, .5, 76), (2, 2, 77, 4), (4, 1, 76), (5, 1, 72), (6, 2, 69), (8, 1.5, 70), (9.5, .5, 72), (10, 2, 74, 4), (12, 3, 72), (15, .9, 69),
         (16, 1, 70), (17, 1, 74), (18, 2, 79, 8), (20, 1, 77), (21, 1, 76), (22, 2, 72), (24, 1, 74), (25, 1, 72), (26, 1, 70), (27, 1, 74), (28, 1.9, 76, 6), (30, 1.8, 72)]
    tune = [(at + n[0], *n[1:]) for at, t in ((0, P), (32, Q), (64, P)) for n in t]
    pia = T('m19', 0, -18, -.2, .6); harp = T('m19', 46, -22, .1, .5); piz = T('m19', 45, -26, .25, .5); kb = T('m19', 43, -23, 0, .3); stri = T('m19', 49, -28, 0, .7); fl = T('m19', 73, -27, .3, .7)
    cel = T('m19folge', 42, -19, .25, .5); fag = T('m19folge', 70, -24, .1, .5); trot = T('m19folge', 115, -28, .3, .5); horn = T('m19folge', 60, -25, -.3, .7)
    beats(pia, 0, tune, 0, 80); beats(fl, 32, Q, 0, 72); beats(fl, 64, P, 12, 66); beats(pia, 64, P, 12, 58)
    second = along(tune, form, 4)
    vio = T('m19zwei', 48, -21, -.25, .7); glock = T('m19zwei', 9, -27, .3, .8); hor2 = T('m19zwei', 60, -23, .2, .7); trom = T('m19zwei', 116, -23, 0, .5)
    trp = T('m19alle', 56, -23, .2, .6); hor3 = T('m19alle', 60, -18, -.1, .6); pos = T('m19alle', 57, -24, .25, .5); voc = T('m19alle', 52, -25, 0, .9); taik = T('m19alle', 116, -18, 0, .5); beck = T('m19alle', 0, -28, .1, .8, True); hoch = T('m19alle', 48, -25, -.3, .8)
    beats(vio, 0, tune, 0, 80); beats(glock, 0, tune, 12, 60); beats(hor3, 0, tune, -12, 102); beats(trp, 0, tune, 0, 80); beats(hoch, 0, tune, 12, 72)
    for i, c in enumerate(form):
        R, V = J[c]; b = i * 4
        hor2.n(b, 1.9, V[1], 76); hor2.n(b + 2, 1.9, V[2], 76)
        for k, v in ((0, 90), (1, 60), (2, 80), (3, 60), (3.5, 66)): trom.n(b + k, .3, 45 if k % 2 == 0 else 50, v)
        for p in V: pos.n(b, 1.7, p, 86); pos.n(b + 2, 1.7, p, 78); voc.n(b, 3.9, p + 12, 78)
        for k, v in ((0, 118), (1.5, 74), (2, 100), (3, 80), (3.5, 92)): taik.n(b + k, .4, 38 if k in (0, 2) else 45, v)
        if i % 4 == 0: beck.n(b, 3, 49, 100 if i % 8 == 0 else 80)
    beats(cel, 0, second, 0, 84); beats(fag, 0, second, -12, 78)
    for i, c in enumerate(form):
        R, V = J[c]; b = i * 4; r = low(R)
        kb.n(b, 1.6, R, 78); kb.n(b + 2, 1.6, R + (7 if c != 'F/A' else 0), 64); harp.n(b, 1, r, 80); harp.n(b + 2, 1, r + (7 if c != 'F/A' else 0), 66)
        for k in (.5, 1.5, 2.5, 3.5):
            for p in V[1:]: piz.n(b + k, .3, p, 72 if k in (.5, 2.5) else 58)
        for p in V: stri.n(b, 4.05, p, 56)
        for k in range(4): trot.n(b + k + .5, .1, 62, 76 if k % 2 == 0 else 56); trot.n(b + k + .75, .1, 67, 50)   # short legs
        horn.n(b, 3.8, V[1], 60)
    breathe(cel, stri, vio, voc, hoch)
    render({'m19': .62, 'm19folge': .6, 'm19zwei': .6, 'm19alle': .6}, {vio: soft(3600, .85), hor2: horn_section(hor2), trom: drum(trom), trp: soft(3600, .8), hor3: horn_section(hor3), pos: soft(2300, .85), voc: soft(2800, .8), taik: drum(taik), beck: soft(7000, .8), hoch: soft(4200, .75),
        pia: piano, harp: soft(3400, .9), piz: soft(3200, .9), kb: soft(1470, .9), stri: strings, fl: soft(4200, .7), cel: cello(cel), fag: soft(2400, .8), trot: soft(3000, .7), horn: horn_section(horn)})


def m20():
    o.begin(o.OUT, 168, 48)
    a = 'F F Dm Dm Bb Bb C C F F/A Bb Gm F/C C F F'.split(); b_ = 'Dm Dm Am Am Bb Bb F F Gm Gm Dm Dm Bb Bb C C'.split(); form = (a + b_) * 2
    P = [(0, 1, 65), (1, 1, 72, 2), (2, 1, 79, 6), (3, 2, 81, 8), (5, 1, 79), (6, 2, 77), (8, 1, 76), (9, 2.8, 72), (12, 1, 65), (13, 1, 70, 2), (14, 1, 77, 4), (15, 2, 79, 6), (17, 1, 77), (18, 2, 76), (20, 1, 74), (21, 2.8, 72),
         (24, 1, 65), (25, 1, 72, 2), (26, 1, 79, 6), (27, 2, 81, 8), (29, 1, 84, 8), (30, 2, 82, 8), (32, 1, 81), (33, 2, 79), (35, 1, 77), (36, 2, 77), (38, 1, 81, 4), (39, 2, 79), (41, 1, 76), (42, 5.6, 77)]
    Q = [(0, 2, 81, 6), (2, 1, 79), (3, 1, 77), (4, 1, 79), (5, 1, 81), (6, 3, 76), (9, 2, 72), (11, 1, 76), (12, 2, 74), (14, 1, 72), (15, 1, 70), (16, 1, 72), (17, 1, 74), (18, 5.6, 72, 4),
         (24, 2, 74), (26, 1, 72), (27, 1, 70), (28, 1, 74), (29, 1, 79, 6), (30, 3, 77, 4), (33, 2, 74), (35, 1, 77), (36, 2, 82, 8), (38, 1, 81), (39, 2, 77), (41, 1, 74), (42, 3, 79, 6), (45, 1, 76), (46, 1, 72), (47, .9, 76)]
    HP = [(0, 3, 53), (3, 3, 60), (6, 6, 69, 8), (12, 3, 58), (15, 3, 65), (18, 6, 67, 6), (24, 3, 65), (27, 3, 69), (30, 3, 74, 8), (33, 3, 70), (36, 3, 69), (39, 3, 67), (42, 5.7, 65)]
    HQ = [(0, 6, 62), (6, 6, 64), (12, 6, 65), (18, 6, 69, 4), (24, 6, 70), (30, 6, 69), (36, 6, 74, 8), (42, 5.7, 76, 10)]
    pia = T('m20', 0, -18, -.2, .6); kla = T('m20', 71, -23, .25, .6); bas = T('m20', 43, -21, 0, .3); pah = T('m20', 46, -23, .1, .5)
    vio = T('m20halb', 48, -20, -.25, .7); cel = T('m20halb', 42, -22, .2, .5); piz = T('m20halb', 45, -24, .3, .5); glock = T('m20halb', 9, -27, .3, .8); tri = T('m20halb', 0, -31, .3, .6, True); hor1 = T('m20halb', 60, -24, .2, .7)
    horn = T('m20da', 60, -17, -.1, .6); trp = T('m20da', 56, -23, .2, .6); pos = T('m20da', 57, -22, .25, .5); voc = T('m20da', 52, -21, 0, .9); hoch = T('m20da', 48, -24, -.3, .8); taik = T('m20da', 116, -16, 0, .6); beck = T('m20da', 0, -26, .1, .8, True); ost = T('m20da', 48, -22, -.1, .3)
    for q, at in enumerate((0, 96)):
        beats(pia, at, P, 0, 82); beats(kla, at + 48, Q, 0, 84); beats(pia, at + 48, Q, 0, 60)
        if q: beats(kla, at, P, 0, 70); beats(pia, at, P, 12, 60)
        for off, t, h in ((0, P, HP), (48, Q, HQ)):
            beats(vio, at + off, t, 0, 84); beats(vio, at + off, t, -12, 66); beats(glock, at + off, t, 12, 60)
            beats(cel, at + off, h, -12, 80); beats(hor1, at + off, h, 0, 60)
            beats(horn, at + off, h, 0, 108); beats(trp, at + off, h, 12, 88); beats(hoch, at + off, t, 12, 80); beats(voc, at + off, h, 12, 92)
    spark, deep = [], []
    for i, c in enumerate(form):
        R, V = J[c]; b = i * 3; r = low(R)
        bas.n(b, 1.3, R if i % 2 == 0 or c in ('F/A', 'F/C') else R + 7 if R < 38 else R - 5, 92); pah.n(b, .9, r, 70)
        for k, v in ((1, 74), (2, 62)):
            for p in V: pah.n(b + k, .5, p, v)
            for p in V[1:]: piz.n(b + k, .3, p, v)
        tri.n(b, .3, 81, 72 if i % 2 == 0 else 50)
        for p in V: pos.n(b, 2.9, p, 84)
        for k in range(6): ost.n(b + k / 2, .4, r + (7 if k in (2, 5) and c not in ('F/A', 'F/C') else 0), 104 if k == 0 else 76)
        for k, v in (((0, 124), (2, 84)) if i % 2 == 0 else ((0, 104), (1, 80), (2, 92))): taik.n(b + k, .4, 38 if k == 0 else 45, v)
        if i % 8 == 7: [taik.n(b + k / 2, .3, 48, 70 + 9 * k) for k in range(6)]
        if i % 8 == 0: beck.n(b, 3, 49, 112 if i % 16 == 0 else 90)
        t = sorted(p for p in range(77, 103) if p % 12 in TRIAD[c])
        spark += [(b + k / 2, t[(0, 2, 4, 5, 3, 1)[k] if i % 2 == 0 else (1, 3, 5, 4, 2, 0)[k]], 1 if k == 0 else .6) for k in range(6)]
        deep += [(b, r - 12 if r > 47 else r, 1), (b + 1.5, r, .5)]
    breathe(vio, cel, voc, hoch, bar=6)
    render({'m20da': .6, 'm20': .62, 'm20halb': .6}, {pia: piano, kla: soft(3200, .85), bas: soft(1470, .9), pah: soft(3400, .9), vio: soft(3600, .85), cel: cello(cel), piz: soft(3200, .9), hor1: horn_section(hor1),
           horn: horn_section(horn), trp: soft(3800, .8), pos: soft(2400, .85), voc: soft(2800, .85), hoch: soft(4200, .75), taik: drum(taik), beck: soft(7000, .8), ost: section(ost, 'bow', .8, 3400)},
           lambda: synth(deep, .5, 3, None), lambda *_: synth(spark, .4, 3), (-24, -23))


def alarm():
    o.begin(o.OUT, 84, 4)
    pos = T('tief', 57, -15, .15, .35); tub = T('tief', 58, -18, 0, .3); horn = T('tief', 60, -18, -.2, .4); war = T('tief', 116, -16, 0, .35)
    under = T('heuler', 57, -20, .1, .35); drum2 = T('heuler', 116, -19, 0, .35)
    # d minor and its neighbour over the same d, nothing above b flat 3. Two beats: a long push, two short ones.
    for b in range(0, 16, 2):
        for k, d, v, c in ((0, .8, 122, (50, 53, 57)), (1, .28, 104, (50, 55, 58)), (1.5, .3, 112, (50, 55, 58))):
            for p in c: pos.n(b + k, d, p, v)
            for p in c[1:]: horn.n(b + k, d, p, v - 8)
            tub.n(b + k, d, 38, v); war.n(b + k, .3, 38 if k == 0 else 41, v)
        for k in (0, 1): under.n(b + k, .7, 45, 92); under.n(b + k, .7, 38, 96); drum2.n(b + k, .3, 38, 104 if k == 0 else 84)

    def siren(*_):                                                               # wee-ooh once a beat: up to d in a moment, down to f in the rest
        beat = o.N / 16; x = (np.arange(o.N) % beat) / beat
        pitch = np.interp(x, (0, .22, .36, .92, 1), (53, 62, 62, 53.5, 53)); y = np.zeros((o.N, 2))
        for tune, side in ((-.07, 0), (.07, 1), (-12, 0), (-12, 1)):
            f = o.hz(pitch + tune); turns = np.cumsum(f) / o.SR; turns *= round(turns[-1]) / turns[-1]     # whole turns, a silent seam
            y[:, side] += sum(np.sin(2 * np.pi * h * turns) / h * np.exp(-h / 4) for h in range(1, 13))
        return np.tanh(1.2 * y) * np.interp(x, (0, .08, .4, .9, 1), (.55, 1, 1, .7, .55))[:, None]
    dark = lambda x: o.weich(x, 1900)
    render({'heuler': .7, 'tief': .7}, {pos: dark, tub: dark, horn: section(horn, 'horn', .7, 2200), war: drum(war, .5, 1.1), under: dark, drum2: drum(drum2)}, None, siren, (-90, -17))


if __name__ == '__main__':
    for name in sys.argv[2:] or ['18', '18k', '19', '20', 'alarm']:
        o.OUT = os.path.join(sys.argv[1], name)
        {'18': m18, '18k': m18k, '19': m19, '20': m20, 'alarm': alarm}[name]()
