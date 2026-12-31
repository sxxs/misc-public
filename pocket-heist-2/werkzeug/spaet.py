"""The scores of missions 18 to 20 and the alarm: python spaet.py <work folder> [18 19 20 alarm]
Writes loops into <work folder>/<piece>/, not into the game. Same needs as musik.py (VSCO, MUSESCORE_SF).

Each piece is one thought about theme A (musikthemen.py), and each has a second stem that the game can open and close:
18 The theme climbs, the bass goes down step by step (d c b flat a). `warm` has the bass and all that carries, `kalt` the same tune
   with nothing under it: high strings and single bells, always too late. One of the two sounds.
19 The other way round: the theme falls, the bass climbs (d f a b flat). `folge` is a strict canon, the cello does what the
   piano did one bar before.
20 The theme in three-four time, 32 bars, and for once the harmony comes home (g minor, b flat, c, F). Piano and cello pass
   the tune on, each begins on the note where the other stopped. `heim` is what fills the room.

The alarm is entered at any moment and one sighting lasts only 1.5 to 2.6 seconds (engine.js, audio.js), two to four beats. So nothing in it tells a story: it is full on
every beat, it has no tune that could be cut off, and it is written over the chords of the piece it belongs to.
`jagd` drives (the first notes of theme A in sixteenths), `starre` holds its breath (tremolo, no drums in time).
"""
import os, sys
import numpy as np
import orchester as o
from orchester import T
from kammer import drum, section, soft, piano, cello, horn_section, strings
from musikthemen import A, AB, B, B2, CH as OLD

# Open voicings: b flat stays in the bass where the tunes have an a, and f where they have an e.
C = {'Dm': (38, [57, 62, 64]), 'F/C': (36, [57, 60, 69]), 'Bb': (34, [53, 62, 65]), 'Am': (33, [55, 60, 64]), 'F/A': (33, [57, 60, 69]),
     'Gm': (31, [55, 62, 67]), 'F': (41, [57, 60, 69]), 'Bb+': (46, [53, 62, 65]), 'Am+': (45, [57, 60, 64]), 'C': (36, [55, 60, 64])}
SCALE = {2, 4, 5, 7, 9, 10, 0}
drone, puls = o.drone, o.puls


def low(r): return r + 12 if r < 41 else r                                      # where small speakers still hear it


def alarm(chords, bar):
    """chords: (root, voices) for each bar, bar: beats"""
    run = T('jagd', 48, -18, -.12, .25); deep = T('jagd', 43, -21, .1, .2); trem = T('jagd', 44, -25, .25, .6); war = T('jagd', 116, -18, 0, .4)
    ice = T('starre', 44, -22, .2, .7); floor = T('starre', 43, -20, 0, .3); knock = T('starre', 0, -21, -.2, .7); far = T('starre', 116, -22, 0, .8)
    accents = (0, 3, 6, 10, 12) if bar == 4 else (0, 3, 6, 9)
    for i, (R, V) in enumerate(chords):
        b = i * bar; r = low(R)
        ninth = next(p for p in (r + 14, r + 15) if p % 12 in SCALE)
        climb = (r, r + 7, ninth, r + 7, r + 12)
        for k in range(bar * 4):
            hit = accents.index(k) if k in accents else None
            run.n(b + k / 4, .2, r if hit is None else climb[hit], 62 if hit is None else 108)
            if hit is not None: war.n(b + k / 4, .3, 41 if hit in (0, 3) else 45, 112 if hit == 0 else 88)
        for k in range(bar): deep.n(b + k, .8, R if R > 35 else R + 12, 100 if k == 0 else 80)
        for p in V[1:]: trem.n(b, bar, p + 12, 74)
        # held breath: the top of the chord and its neighbour in the scale, a deep tone, one key struck on every beat
        top = V[2] + 12; near = next(p for p in (top + 1, top + 2) if p % 12 in SCALE)
        ice.n(b, bar, top, 84); ice.n(b, bar, near, 70); floor.n(b, bar, r, 92)
        for k in range(bar): knock.n(b + k, .3, r + (12 if k % 2 else 0), 96 if k % 2 == 0 else 70)
        far.n(b, .5, 38, 100)
    return {run: section(run, 'bow', .8, 3600), deep: soft(1500, .9), trem: soft(3400, .8), war: drum(war, .52, 1.1),
            ice: soft(4200, .9), floor: soft(1300, .95), knock: lambda x: o.weich(x, 2200), far: drum(far)}


def breathe(*tracks, bar=4):
    for x in tracks:
        for b in np.arange(0, 96, .25): x.cc(b, 11, 90 + 28 * np.sin(np.pi * ((b / bar) % 1)))


def beats(track, at, notes, tr=0, v=80):
    for x in notes: track.n(at + x[0], x[1], x[2] + tr, v + (x[3] if len(x) > 3 else 0))


def m18():
    form = 'Dm F/C Bb Am Bb F/A Gm Am Dm F/C Bb Am Bb F/A Gm Am Dm Dm F/C F/C Bb Bb Am Am'.split(); ch = [C[c] for c in form]
    pia = T('m18', 0, -18.5, -.12, .75)
    kb = T('m18warm', 43, -20, 0, .3); stri = T('m18warm', 49, -23.5, 0, .7); cel = T('m18warm', 42, -18.5, .16, .6); horn = T('m18warm', 60, -23, .3, .8); voc = T('m18warm', 53, -27, -.25, .9)
    eis = T('m18kalt', 49, -25, -.1, 1); bell = T('m18kalt', 8, -23, .3, 1); glas = T('m18kalt', 92, -32, -.3, .9)
    broad = [(2 * n[0], 2 * n[1], *n[2:]) for n in A]
    pia.line(0, A, 0, 72); pia.line(8, A, 0, 80); pia.line(16, broad, 0, 78); pia.line(16, broad, -12, 58)
    for b in (4, 12): pia.line(b, [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)], 0, 50)           # only the ends of the other's phrases
    cel.line(4, B, -12, 84); cel.line(12, B2, -12, 94); voc.line(12, B2, 0, 70)
    cel.line(16, [(0, 8, 53), (8, 8, 57), (16, 8, 50), (24, 4, 52), (28, 3.8, 57)], 0, 78)
    for b, v in ((0, 60), (8, 74)): horn.line(b, [(0, 4, 57), (4, 4, 60), (8, 4, 62), (12, 2, 64), (14, 1.8, 60)], 0, v)  # up against the bass
    horn.line(16, [(0, 7.8, 57), (8, 7.8, 60), (16, 7.8, 62), (24, 7.6, 64)], 0, 70)
    high = {'Dm': (81, 88), 'F/C': (81, 84), 'Bb': (81, 86), 'Am': (79, 88), 'F/A': (81, 84), 'Gm': (82, 86)}
    for i, (R, V) in enumerate(ch):
        kb.n(i * 4, 3.95, R, 66 if i < 8 else 80)
        for p in V: stri.n(i * 4, 4.05, p, 52 if i < 8 else 68)
        for p in high[form[i]]: eis.n(i * 4, 4.1, p, 60)
        if i % 4 == 0: glas.n(i * 4, 7.6, 81, 60)
    for b in (0, 8): bell.line(b, [(3, 1, 88), (6.5, 1, 81, -14), (11, 1, 89), (14.5, 1, 79, -14)], 0, 74)       # the top of each phrase comes back late
    for b, t in ((4, B), (12, B2)): bell.line(b, [(x[0] + .5, x[1], x[2] + 12) for x in t], 0, 66)
    bell.line(16, [(7, 1, 88), (14.5, 1, 81, -14), (23, 1, 89), (30.5, 1, 79, -14)], 0, 70)
    breathe(cel, voc, horn, eis)
    fx = alarm(ch, 4)
    fx.update({pia: piano, kb: soft(1470, .9), stri: strings, cel: cello(cel, 12), horn: horn_section(horn), voc: soft(2300, .5),
               eis: soft(5200, .8), bell: lambda x: o.echo(o.weich(x, 5200), 4, .4) * .8, glas: soft(3200, .5)})
    # the hum and the pulse of the station come out of the core: they are in `warm`
    o.mix({'m18warm': .6, 'm18': .62, 'm18kalt': .62, 'jagd': .6, 'starre': .6}, fx, [c[0] for c in ch], (-26, -30))


FALL = [(0, 1, 76, 4), (1, 1, 69), (2, 1.9, 62, 4), (4, 1.4, 64), (5.5, .5, 65, -6), (6, 1.9, 69),
        (8, 1, 76, 6), (9, 1, 69), (10, 1.9, 60, 4), (12, 1.4, 62), (13.5, .5, 65, -6), (14, 1.9, 72)]
REST = [(1, 1, 74), (2, 1, 72), (3, 1, 69), (4, 3, 72, 4), (8, 1, 69), (9, 1, 72), (10, 1.9, 76, 6), (12, 3.6, 74)]


def m19():
    up = ['Dm', 'F', 'Am+', 'Bb+']; form = up * 3 + ['Bb', 'F', 'Gm', 'Am'] + up * 2; ch = [C[c] for c in form]
    tune = [(bar * 4 + n[0], *n[1:]) for bar, t in ((0, FALL), (4, REST), (8, FALL), (12, B), (16, FALL), (20, REST)) for n in t]
    pia = T('m19', 0, -18, -.2, .7); left = T('m19', 0, -23, .05, .45); kb = T('m19', 43, -24, 0, .3); stri = T('m19', 49, -26, 0, .7); horn = T('m19', 60, -25, .3, .8)
    cel = T('m19folge', 42, -17.5, .25, .55); voc = T('m19folge', 53, -28, .3, .9)
    vel = lambda b: 72 if b < 32 else 80 if b < 64 else 88 if b < 80 else 64
    for n in tune:
        v = vel(n[0]) + (n[3] if len(n) > 3 else 0)
        pia.n(n[0], n[1], n[2], v)
        if 64 <= n[0] < 80: pia.n(n[0], n[1], n[2] + 12, v - 16)
        late = (n[0] + 4) % 96
        cel.n(late, n[1], n[2] - 12, v + 8)
        if 48 <= n[0] < 80: voc.n(late, n[1], n[2], v - 12)
    for i, (R, V) in enumerate(ch):
        b = i * 4; r = low(R); thin = i >= 20
        for k, p in ((0, r), (1.5, r + 7), (3, r + 12)): left.n(b + k, 1.2, p, (74 if k == 0 else 58) - 10 * thin)
        if not thin: kb.n(b, 3.95, R, 60)
        if 8 <= i < 20:
            for p in V: stri.n(b, 4.05, p, 60)
    horn.line(16, [(0, 4, 57), (4, 4, 60), (8, 4, 60), (12, 3.8, 62)], 0, 72)
    breathe(cel, voc, horn)
    fx = alarm(ch, 4)
    fx.update({pia: piano, left: lambda x: o.weich(x, 1900), kb: soft(1470, .9), stri: strings, horn: horn_section(horn), cel: cello(cel, 12), voc: soft(2300, .5)})
    o.mix({'m19': .6, 'm19folge': .66, 'jagd': .6, 'starre': .6}, fx, [low(c[0]) - 12 for c in ch], (-28, -34))


def m20():
    a = ['Dm', 'F', 'Bb', 'C', 'Gm', 'Bb', 'C', 'F']; form = a * 2 + ['F', 'Dm', 'Bb', 'F', 'Gm', 'C', 'Am', 'C'] + a; ch = [C[c] for c in form]
    give = [(0, 1, 62), (1, 1, 69, 2), (2, 1, 76, 6), (3, 1.5, 74), (4.5, .5, 72, -6), (5, 1, 69, -4), (6, 1, 62), (7, 1, 69, 2), (8, 1, 77, 8), (9, 1.5, 76), (10.5, .5, 72, -6), (11, 1, 67, -4)]
    back = [(12, 2, 67), (14, 1, 69), (15, 2, 70, 4), (17, 1, 69), (18, 2, 67), (20, 1, 64, -4), (21, 2.8, 65, -4)]
    mid1 = [(0, 2, 72, 4), (2, 1, 70), (3, 2, 69), (5, 1, 67), (6, 2, 65), (8, 1, 67), (9, 2.8, 69)]
    mid2 = [(12, 2, 70, 4), (14, 1, 69), (15, 2, 67), (17, 1, 65), (18, 2, 64), (20, 1, 62), (21, 2.8, 64)]
    pia = T('m20', 0, -18, -.2, .7); cel = T('m20', 42, -18, .2, .6); harp = T('m20', 46, -26, .05, .6); kb = T('m20', 43, -24, 0, .3)
    stri = T('m20heim', 49, -21, 0, .7); horn = T('m20heim', 60, -21, .3, .75); vio = T('m20heim', 48, -24, -.3, .8); deep = T('m20heim', 43, -21, 0, .3); voc = T('m20heim', 53, -27, -.2, .9)
    beats(pia, 0, give, 0, 72); beats(cel, 0, back, -12, 82)
    beats(cel, 24, give, -12, 84); beats(pia, 24, back, 0, 70)
    beats(pia, 48, mid1, 0, 74); beats(cel, 48, mid2, -12, 86)
    beats(pia, 72, give, 0, 82); beats(pia, 72, give, 12, 58); beats(cel, 72, [(0, 3, 57), (3, 2, 60), (5, 1, 57), (6, 2, 62), (8, 1, 58), (9, 2, 60), (11, 1, 55)], 0, 76)
    beats(pia, 72, back, 0, 70); beats(cel, 72, back, -12, 86)
    beats(horn, 24, [(0, 3, 57), (3, 3, 60), (6, 3, 58), (9, 3, 60), (12, 3, 55), (15, 3, 62), (18, 3, 60), (21, 2.8, 57)], 0, 66)
    beats(horn, 72, give, 0, 86); beats(horn, 72, [(12, 3, 55), (15, 3, 62), (18, 3, 60), (21, 2.8, 57)], 0, 76)
    beats(vio, 72, back, 12, 70); beats(vio, 48, mid1, 0, 56); beats(voc, 72, give, 0, 66); beats(voc, 72, back, 0, 66)
    for i, (R, V) in enumerate(ch):
        b = i * 3
        harp.n(b, 1.4, low(R), 74); harp.n(b + 1, 1, V[1], 54); harp.n(b + 2, 1, V[2], 58)              # rocks like a cradle
        kb.n(b, 2.95, R, 56); deep.n(b, 2.95, low(R), 72)
        for p in V: stri.n(b, 3.05, p, 58 if i < 24 else 74)
    breathe(cel, horn, vio, voc, bar=3)
    fx = alarm(ch, 3)
    fx.update({pia: piano, cel: cello(cel), harp: soft(3400, .8), kb: soft(1470, .9), stri: strings, horn: horn_section(horn), vio: soft(3200, .8), deep: soft(1470, .9), voc: soft(2300, .5)})

    def home():                                                                  # the hum on f and c instead of d and a
        hz = o.hz; o.hz = lambda p: hz({26: 29, 38: 41, 45: 48}[p])
        try: return drone()
        finally: o.hz = hz

    def triple(_):                                                               # the pulse, six eighths to a bar
        full = [R for R, _ in ch]; y = np.zeros((2 * o.N + 6 * o.SR, 2)); q = np.arange(int(.5 * o.SR)) / o.SR
        for k in range(192):
            p = low(full[k // 6]) + (12, 19, 24, 19, 24, 19)[k % 6]
            s = sum(np.sin(2 * np.pi * o.hz(p) * h * q) / h * np.exp(-h / 3) for h in range(1, 10)) * np.exp(-q * 8) * np.clip(q / .006, 0, 1)
            for w in (0, o.N): i = int(k * .5 * 60 / o.BPM * o.SR) + w; y[i:i + len(s), k % 2] += s; y[i:i + len(s), 1 - k % 2] += .35 * s
        return y[o.N:2 * o.N]
    o.drone, o.puls = home, triple
    try: o.mix({'m20': .62, 'm20heim': .6, 'jagd': .6, 'starre': .6}, fx, None, (-30, -36))
    finally: o.drone, o.puls = drone, puls


def spiel():
    """The alarm over the chords of the score of all other missions (musik.py)."""
    ch = [OLD[c] for c in 'Dm Bb F C Bb F Gm Am Dm Bb F C Bb F Gm Am Dm Bb F C Dm Dm Bb C'.split()]
    o.drone = o.puls = lambda *a: np.full((o.N, 2), 1e-3)                        # no hum here, it is in `grund`
    try: o.mix({'jagd': .6, 'starre': .6}, alarm(ch, 4), None, (-90, -90))
    finally: o.drone, o.puls = drone, puls


if __name__ == '__main__':
    for name in sys.argv[2:] or ['18', '19', '20', 'alarm']:
        work = os.path.join(sys.argv[1], name); o.OUT = work
        o.begin(work, 84, 24)
        {'18': m18, '19': m19, '20': m20, 'alarm': spiel}[name]()
