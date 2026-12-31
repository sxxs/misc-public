"""The scores of missions 18 to 20 and the alarm: python spaet.py <work folder> [18 18k 19 20 20da alarm]
Writes loops into <work folder>/<piece>/, not into the game. Same needs as musik.py (VSCO, MUSESCORE_SF).

18  The theme climbs, the bass goes down step by step (d c b flat a): the core stands in its place.
18k The core has been pulled. Bars 0 to 5 are the feast, once in the mission, at the first pull: a run, a blow in D major, theme A
    as everybody knows it over b flat, F, d, C, and home in D major. Not in F major and no bells: that was Christmas.
    Bars 6 to 21 go round while the core is carried. Every later pull begins there. The last two bars are only for the end to ring.
    Measured, a pull lasts 6 to 26 s, the first one 10 to 20 s.
19, 20  The flight score itself, whose room opens. A cheerful march and a waltz were turned down: too far from the theme, and Christmas.
    We are on a station in space: wide fifths, low brass, the pulse. No bells, no choir, no pure F major.
19  Two switches are needed to get on, only they open the music. That a guard follows is no reason to be glad, nothing reacts to it.
    `m19` empty station (9 to 16 s), `m19eins` (cello, or `m19einshorn`) joins after the first switch (29 to 42 s), `m19zwei` takes over after the second and
    begins with the whole theme (14 to 21 s are left, the theme lasts 11.4).
20  `m20` far away (21 to 56 s), `m20halb` joins half way (10 to 25 s), `m20nah` takes over close to the stove (16 to 32 s),
    `m20da` once when the core is back in its place.
alarm  Four bars, started from the beginning with every sighting. A sighting lasts 1.5 to 2.6 seconds. Turned down: a heartbeat,
    high horns, plucked strings, low brass, a siren. So no orchestra, no tune, nothing high:
    `puls` a synthetic bass in sixteenths, the player's filter opens as long as somebody looks (live, not in the file).
    `riss` the running music itself breaks: chopped, dark and distorted by the player, the file is only the growl under it.
"""
import os, sys
import numpy as np
import orchester as o
from orchester import T
from kammer import drum, section, soft, piano, cello, horn_section, strings
from musikthemen import A, AB, B, B2

# Open voicings: b flat stays in the bass where the tunes have an a, and f where they have an e.
C = {'Dm': (38, [57, 62, 64]), 'F/C': (36, [57, 60, 69]), 'Bb': (34, [53, 62, 65]), 'Am': (33, [55, 60, 64]), 'F/A': (33, [57, 60, 69]),
     'Gm': (31, [55, 62, 67]), 'F': (41, [57, 60, 69]), 'C': (36, [55, 60, 64])}
J = {**C, 'Dm': (38, [57, 62, 69]), 'Bb7': (34, [50, 57, 62])}                                                # the cheerful pieces have an f over it
STEPS = [p for p in range(24, 108) if p % 12 in (0, 2, 4, 5, 7, 9, 10)]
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


def m18k():
    o.begin(o.OUT, 84, 24); S = 'm18gezogen'
    feast = ['Bb7', 'F', 'Dm', 'C']; carry = 'Bb7 F Dm C Bb F/A Gm Am Dm Bb F C Dm Bb F C'.split()
    horn = T(S, 60, -17, -.1, .6); pos = T(S, 57, -22, .2, .5); trp = T(S, 56, -25, .2, .6); stri = T(S, 49, -23, 0, .65); vio = T(S, 48, -26, -.25, .8)
    pia = T(S, 0, -18, -.15, .7); cel = T(S, 42, -19, .16, .6); kb = T(S, 43, -20, 0, .3); ost = T(S, 48, -23, -.1, .3); taik = T(S, 116, -17, 0, .6); beck = T(S, 0, -28, .1, .8, True)
    # bar 0: two beats up, then the blow, D major like in triumph.py
    up = [p for p in STEPS if 50 <= p <= 74]
    for k, p in enumerate(up): stri.n(k * 2 / len(up), .2, p, 60 + 3 * k); ost.n(k * 2 / len(up), .2, p, 70 + 3 * k)
    for k in range(8): taik.n(k / 4, .2, 45 + k % 2 * 3, 44 + 8 * k)
    kb.n(0, 1, 34, 90); kb.n(1, 1, 36, 96); [pos.n(b, .95, p, 88) for b, t in ((0, (53, 58, 62)), (1, (55, 60, 64))) for p in t]

    def major(b, d, v):
        for p in (50, 57, 62, 66): horn.n(b, d, p, v); pos.n(b, d, p, v - 10); stri.n(b, d, p, v - 14)
        for p in (69, 74): trp.n(b, d, p, v - 14)
        kb.n(b, d, 38, v); pia.n(b, d, 38, v - 14); pia.n(b, d, 50, v - 14); beck.n(b, 3, 49, v - 6)
        for k, w in ((0, 124), (.75, 86), (1, 104)): taik.n(b + k, .5, 38, w)
    major(2, 2, 116)
    # bars 1 to 4: theme A as everybody knows it, its harmony turned to the light
    horn.line(1, A, 0, 112); trp.line(1, A, 0, 82); pia.line(1, A, 0, 92); pia.line(1, A, 12, 74); pia.line(1, A, -12, 80); vio.line(1, A, 12, 70); cel.line(1, A, -12, 92)
    for i, c in enumerate(feast):
        R, V = J[c]; b = 4 + i * 4
        kb.n(b, 3.9, R, 104)
        for p in V: stri.n(b, 4, p, 86); pos.n(b, 3.7, p, 88)
        for k in range(8): ost.n(b + k / 2, .42, low(R) + (7 if k in (3, 6) else 0), 100 if k in (0, 3, 6) else 74)
        for k, v in ((0, 120), (1.5, 88), (2, 104), (3, 80), (3.5, 94)): taik.n(b + k, .4, 38 if k in (0, 2) else 45, v)
    # bar 5: home in D major, the third lets go before the way begins
    major(20, 2.4, 120)
    for p in (50, 57): horn.n(22.5, 1.4, p, 80); stri.n(22.5, 1.5, p, 70)
    # bars 6 to 21, round and round while the core is carried: the sound of the game, a step brighter and always moving
    pia.line(6, A, 0, 80); horn.line(6, A, -12, 74); cel.line(10, B2, -12, 94); pia.line(10, [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)], 0, 52)
    pia.line(14, A, 0, 86); pia.line(14, A, 12, 58); horn.line(14, A, 0, 80); cel.line(18, AB, -12, 92); horn.line(18, [(0, 3.9, 57), (4, 3.9, 58), (8, 3.9, 60), (12, 3.8, 55)], 0, 70); pia.line(18, A, 0, 66)
    for i, c in enumerate(carry):
        R, V = J[c]; b = 24 + i * 4
        kb.n(b, 3.9, R, 80)
        for p in V: stri.n(b, 4.05, p, 62 if i < 8 else 72)
        for k in range(8): ost.n(b + k / 2, .4, low(R) + (7 if k in (3, 6) and c != 'F/A' else 0), 78 if k in (0, 3, 6) else 54)
        for k, v in ((0, 92), (1.5, 58), (3, 66)): taik.n(b + k, .4, 41 if k == 0 else 45, v)
    breathe(vio, cel)
    roots = [38] + [J[c][0] for c in feast] + [38] + [J[c][0] for c in carry] + [34, 41]
    o.mix({S: .5}, {horn: horn_section(horn), pos: soft(2100, .85), trp: soft(3000, .75), stri: strings, vio: soft(3000, .7), pia: piano, cel: cello(cel), kb: soft(1470, .9),
           ost: section(ost, 'bow', .85, 3000), taik: drum(taik), beck: soft(6000, .7)}, roots, (-28, -28))


# Missions 19 and 20 are the flight score of musik.py itself: tempo, themes, chords, piano, cello, horn, hum and pulse. Only the
# room around it opens. 24 bars: A | A and the cello's answer at once | B, and the same again.
WAY = 'Dm Bb F C Dm Bb F C Bb F Gm Am'.split() * 2
RISE = [(0, 7.8, 57), (8, 7.8, 60), (16, 4, 62), (20, 4, 60), (24, 4, 65), (28, 3.8, 67)]             # a slow climb over A and AB
CALL = [(0, 1, 50), (1, 2.8, 57, 6), (8, 1, 53), (9, 2.8, 60, 6)]                                       # the fifth, from far away


def full(S):
    """Everything the score has: the theme in low brass and strings, the answer in the cellos, big drums. No bells, no choir."""
    horn = T(S, 60, -17, -.1, .65); pos = T(S, 57, -21, .2, .5); tub = T(S, 58, -23, 0, .4); pia = T(S, 0, -20, -.15, .7); cel = T(S, 42, -20, .16, .6)
    stri = T(S, 49, -22, 0, .7); vio = T(S, 48, -25, -.25, .8); kb = T(S, 43, -20, 0, .3); ost = T(S, 48, -22, -.1, .3); taik = T(S, 116, -17, 0, .65)
    for h in (0, 12):
        for q in (0, 4):
            horn.line(h + q, A, 0, 106); horn.line(h + q, A, -12, 88); pia.line(h + q, A, 0, 86); pia.line(h + q, A, -12, 74); vio.line(h + q, A, 12 if q else 0, 72)
        cel.line(h + 4, AB, -12, 98); cel.line(h + 8, B2, -12, 98); horn.line(h + 8, B2, -12, 98); vio.line(h + 8, B2, 0, 78); pia.line(h + 8, B2, 0, 66)
    for i, c in enumerate(WAY):
        R, V = J[c]; b = i * 4
        kb.n(b, 3.95, R, 98); tub.n(b, 3.4, low(R) - (12 if low(R) > 47 else 0), 82)
        for p in V: stri.n(b, 4.05, p, 82); pos.n(b, 3.7, p if p < 66 else p - 12, 82)
        for k in range(8): ost.n(b + k / 2, .42, low(R) + (7 if k in (3, 6) else 0), 96 if k in (0, 3, 6) else 70)
        for k, v in ((0, 118), (1.5, 82), (2, 98), (2.75, 74), (3.5, 86)): taik.n(b + k, .5, 38 if k in (0, 2) else 45, v)
        if i % 4 == 3: [taik.n(b + 3 + k / 4, .2, 48, 72 + 8 * k) for k in range(4)]
    breathe(vio, cel)
    return {horn: horn_section(horn), pos: soft(2000, .9), tub: soft(1200, .9), pia: piano, cel: cello(cel), stri: strings, vio: soft(2900, .75), kb: soft(1470, .9), ost: section(ost, 'bow', .85, 2900), taik: drum(taik)}


def m19():
    ch = [C[c] for c in WAY]; o.begin(o.OUT, 84, 24)
    # alone in the empty station: only the beginnings of the theme, long pauses, a horn far away. In bar 4 the piano strikes e and f
    # together, a mistake at first: it sounds slightly broken, the author likes the tension. It stays.
    pia = T('m19', 0, -18, -.12, .85); kb = T('m19', 43, -22, 0, .3); far = T('m19', 60, -27, .3, 1)
    # after the first switch one voice more and nothing else (asked for). The piano breaks off, the other one ends its sentence
    cel = T('m19eins', 42, -18, .16, .6); horn = T('m19einshorn', 60, -18, .2, .75)
    for h in (0, 12):
        pia.line(h, A[:3], 0, 74); pia.line(h + 2, A[6:9], 0, 74); pia.line(h + 4, A[:6], 0, 70)
        pia.line(h + 8, [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)], 0, 56)
        far.line(h + 6, CALL[:2], 3, 70); far.line(h + 10, [(1, 5.5, 55)], 0, 58)
        for x in (cel, horn):
            x.line(h, A[3:6], -12, 84); x.line(h, AB[4:] if h else [(12, 3.6, 67)], -12, 78); x.line(h + 4, A[6:], -12, 90)
            x.line(h + 8, B2 if h else [(0, 3, 69), (3, 1, 72), (4, 3.6, 74), (8, 3.6, 70), (12, 3.6, 64)], -12, 84)
    for i, (R, V) in enumerate(ch): kb.n(i * 4, 3.95, R, 62)
    breathe(cel, horn, far)
    fx = {pia: piano, kb: soft(1470, .9), far: horn_section(far), cel: cello(cel, 12), horn: horn_section(horn)}
    o.mix({'m19': .62, 'm19eins': .5, 'm19einshorn': .5}, fx, [c[0] for c in ch], (-24, -27))
    o.begin(o.OUT, 84, 24)
    o.mix({'m19zwei': .52}, full('m19zwei'), [c[0] for c in ch], (-28, -28))


def m20():
    ch = [C[c] for c in WAY]; o.begin(o.OUT, 84, 24)
    pia = T('m20', 0, -18, -.12, .75); cel = T('m20', 42, -19, .16, .6); kb = T('m20', 43, -21, 0, .3); stri = T('m20', 49, -27, 0, .8)
    vio = T('m20halb', 48, -22, -.25, .8); horn = T('m20halb', 60, -19, .25, .7); ost = T('m20halb', 48, -23, -.1, .3); taik = T('m20halb', 116, -19, 0, .7); stri2 = T('m20halb', 49, -23, 0, .7)
    for h in (0, 12):
        pia.line(h, A, 0, 74); pia.line(h + 4, A, 0, 80); pia.line(h + 4, A, -12, 58); cel.line(h + 4, AB, -12, 86); cel.line(h + 8, B2, -12, 92)
        pia.line(h + 8, [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)], 0, 52)
        horn.line(h, RISE, 0, 92); horn.line(h + 8, B2, -12, 84); vio.line(h, A, 0, 70); vio.line(h + 4, AB, 0, 76); vio.line(h + 8, B2, 0, 76)
    for i, (R, V) in enumerate(ch):
        b = i * 4; r = low(R)
        kb.n(b, 3.95, R, 70)
        for p in V: stri.n(b, 4.05, p, 56); stri2.n(b, 4.05, p, 70)
        for k in range(8): ost.n(b + k / 2, .42, r + (7 if k in (3, 6) else 0), 88 if k in (0, 3, 6) else 62)
        for k, v in ((0, 104), (1.5, 62), (2.75, 72)): taik.n(b + k, .5, 38 if k == 0 else 45, v)
    breathe(cel, vio)
    fx = {pia: piano, cel: cello(cel, 12), kb: soft(1470, .9), stri: strings, vio: soft(2900, .8), horn: horn_section(horn), ost: section(ost, 'bow', .85, 2800), taik: drum(taik), stri2: strings}
    o.mix({'m20': .6, 'm20halb': .6}, fx, [c[0] for c in ch], (-25, -28))
    # close to the stove: everything, and the pulse of the station begins to dance two octaves higher
    o.begin(o.OUT, 84, 24); fx = full('m20nah')
    dance = [(i * 4 + k / 4, low(R) + (24, 31, 36, 31, 24, 31, 43, 36)[k % 8], 1 if k % 8 in (0, 3, 6) else .55) for i, (R, _) in enumerate(ch) for k in range(16)]
    render({'m20nah': .52}, fx, None, lambda *_: synth(dance, .3, 3.5), (-90, -25))


def m20da():
    """The core is back in its place: three steps up to D major, then the piano alone in the hum. Runs once."""
    S = 'm20da'; o.begin(o.OUT, 84, 12)
    horn = T(S, 60, -17, -.1, .7); pos = T(S, 57, -21, .2, .6); stri = T(S, 49, -21, 0, .8); kb = T(S, 43, -20, 0, .3); pia = T(S, 0, -19, -.12, .85); taik = T(S, 116, -17, 0, .7); cel = T(S, 42, -21, .16, .6)
    for b, d, R, V in ((0, 2, 34, (53, 58, 62, 65)), (2, 2, 36, (55, 60, 64, 67)), (4, 8, 38, (50, 57, 62, 66))):
        kb.n(b, d, R, 108); [(horn.n(b, d, p, 110), pos.n(b, d, p, 96), stri.n(b, d + .5, p, 96)) for p in V]
        for k, v in ((0, 122), (.75, 84), (1, 100)): taik.n(b + k, .5, 38, v)
    beats(pia, 0, [(0, 1, 62), (1, 1, 69), (2, 1, 76), (3, 1, 79), (4, 4, 78, 6)], 0, 96); beats(horn, 0, [(0, 1, 62), (1, 1, 69), (2, 1, 76), (3, 1, 79), (4, 6, 78)], 0, 112)
    for b, d, v in ((12, 8, 54), (20, 8, 40)): [stri.n(b, d, p, v) for p in (50, 57, 62)]
    beats(pia, 12, [(0, 1, 62), (1, 1, 69), (2, 3.5, 76), (8, 1, 62), (9, 1, 69), (10, 5, 78)], 0, 62); cel.n(14, 6, 50, 60); cel.n(22, 5, 45, 52)
    render({S: .5}, {horn: horn_section(horn), pos: soft(2100, .9), stri: strings, kb: soft(1470, .9), pia: piano, taik: drum(taik), cel: cello(cel)})


def alarm():
    """Electricity only, on d and a, which belong to every chord of the score."""
    o.begin(o.OUT, 84, 4); beat = o.N // 16; t = np.arange(o.N) / o.SR

    def saw(turns, bright):                                                      # bright: how many partials, may change in time
        return sum(np.sin(2 * np.pi * h * turns) / h * np.exp(-h / bright) for h in range(1, 40))

    def bass(*_):                                                                # sixteenths, all alike: nothing that could be a heart
        y = np.zeros((o.N, 2)); q = np.arange(beat // 4) / o.SR; env = np.clip(q / .003, 0, 1) * np.exp(-q * 7) * np.clip((q[-1] - q) / .012, 0, 1)
        for k in range(64):
            f = o.hz((50, 50, 57, 50, 50, 62, 50, 57)[k % 8]); v = 1 if k % 8 in (0, 3, 6) else .72; i = k * beat // 4
            for side, d in ((0, .997), (1, 1.003)):
                x = saw(f * d * q, 18) + .55 * saw(f * d / 2 * q, 10); x += .05 * o.rng.standard_normal(len(q)) * np.exp(-q * 60)
                y[i:i + len(q), side] += v * env * np.tanh(1.6 * x)
        return y

    def tear(*_):                                                                # a machine loses its power: falls a fourth, then growls on
        y = np.zeros((o.N, 2)); q = t % (4 * beat / o.SR); first = t < 4 * beat / o.SR
        bend = np.where(first, 5, 1) * np.exp(-q / .13); bright = 2.5 + 13 * np.exp(-q / .4)
        for side, d in ((0, -.09), (1, .09)):
            for note, g in ((26, .4), (38, .9), (45, .4), (50, .7)):
                f = o.hz(note + d + bend); y[:, side] += g * saw(np.cumsum(f) / o.SR, bright)
        shake = 1 - .3 * (.5 + .5 * np.sin(2 * np.pi * 8 * t * o.SR / beat / 2)) ** 2
        return np.tanh(.9 * y) * (np.clip(q / .008, 0, 1) * (.42 + .58 * np.exp(-q / .7)) * shake * np.clip((4 * beat / o.SR - q) / .03, 0, 1))[:, None]
    render({'puls': .8}, {}, None, bass, (-90, -14))
    render({'riss': .8}, {}, None, tear, (-90, -14))


if __name__ == '__main__':
    for name in sys.argv[2:] or ['18', '18k', '19', '20', '20da', 'alarm']:
        o.OUT = os.path.join(sys.argv[1], name)
        {'18': m18, '18k': m18k, '19': m19, '20': m20, '20da': m20da, 'alarm': alarm}[name]()
