"""The scores of missions 18 to 20 and the alarm: python spaet.py <work folder> [18 18dark 18light 19 20 20nah 20sieg alarm]
Writes loops into <work folder>/<piece>/, not into the game. Same needs as musik.py (VSCO, MUSESCORE_SF) and the folders that saal.py names.

18  The theme climbs, the bass goes down step by step (d c b flat a): the core stands in its place.
18dark   The core has been pulled, 18light it has reached the light: see there. A triumph at the first pull was turned down, too much
    like Mario: cheering belongs to the ends of missions and to Vera.
19, 20  The flight score itself, whose room opens. A cheerful march and a waltz were turned down: too far from the theme, and Christmas.
    We are on a station in space: wide fifths, low brass, the pulse. No bells, no choir, no pure F major.
19  Only the switches open the music. That a guard follows is no reason to be glad, nothing reacts to it.
    `m19` empty station (9 to 16 s), `m19eins` (the pulse, on top of it perhaps `m19einshorn`) joins after the first switch (29 to 42 s), `m19zwei`
    takes over with the whole theme when only one of the three switches is missing (14 to 21 s are left): the third one opens the gate, and that is the end.
20  Begins small and gets one thing more at a time: `m20` far away, only brass and only the accompaniment, `m20halb` half way the theme in
    soft violins, `m20tief` below the high synths, `m20nah` takes over when the guard has opened the last door, `m20sieg` once, when the
    core is back: a violin and a horn.
alarm  Four bars, started from the beginning with every sighting. A sighting lasts 1.5 to 2.6 seconds. Turned down: a heartbeat,
    high horns, plucked strings, low brass, a siren. So no orchestra, no tune, nothing high:
    `puls` a synthetic bass in sixteenths, the player's filter opens as long as somebody looks (live, not in the file).
    The other way needs no file: the running music itself is broken by the player, pieces of it get stuck, drop an octave, run
    backwards, fail (`glitch` in the listening page). A growl under it and a filter that wobbled in sixteenths were turned down.
"""
import os, sys
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
import chor
import orchester as o
from orchester import T
from kammer import drum, dynamics, piano, soft
from musikthemen import A, AB, B, B2
import saal
from saal import Player, play

# Layers come and go every four bars. But these loops go round for minutes, so none of them swells up and dies away (asked for): growing
# belongs to an event of the game, and there the player fades over. Four real string parts with as few steps as possible instead of block chords.
#           bass   celli violas violins
PARTS = {'Dm': (38, 50, 57, 62), 'Bb': (34, 50, 53, 62), 'F': (41, 48, 57, 65), 'C': (36, 48, 55, 64), 'Gm': (31, 50, 58, 67), 'Am': (33, 48, 57, 64),
         'F/C': (36, 48, 57, 65), 'F/A': (33, 48, 57, 65)}
STEPS = [p for p in range(24, 108) if p % 12 in (0, 2, 4, 5, 7, 9, 10)]
drone, puls = o.drone, o.puls


class Band:
    """Who plays, how loud over the bars, and through which filter. b.add('horns', -18, -.1, .7, (0, -6), (8, 0)) -> a track"""
    def __init__(s, stem): s.stem = stem; s.fx = {}
    def add(s, kind, gain, pan, rev, *curve, cut=None, **how):
        x = Player(s.stem, kind, gain, pan, rev); e = play(x, cut, **how); s.fx[x] = dynamics(e, *curve) if curve else e; return x
    def synth(s, prog, gain, pan, rev, effect, *curve, drums=False):
        x = T(s.stem, prog, gain, pan, rev, drums); s.fx[x] = dynamics(effect(x) if effect is drum else effect, *curve) if curve else (effect(x) if effect is drum else effect); return x
    def strings(s, form, gain=-22, *curve, top=True, first=0):
        """The four parts under everything; common notes are held over the bar line"""
        who = [s.add('bass', gain + 2, 0, .3, *curve), s.add('celli', gain, .25, .5, *curve), s.add('violas', gain - 1, .1, .6, *curve)] + ([s.add('violins', gain - 4, -.3, .7, *curve, cut=4200)] if top else [])
        for i, c in enumerate(form):
            for x, p in zip(who, PARTS[c]): x.n((first + i) * 4, 4, p, 72)
        return who


def ostinato(who, form, steps, v=84, first=0):
    """Short bows on root and fifth. steps: length of a step for every bar, None: silence"""
    for i, (c, step) in enumerate(zip(form, steps)):
        if not step: continue
        r = PARTS[c][0]; r = r + 12 if r < 41 else r
        for k, b in enumerate(np.arange(0, 4, step)):
            fifth = 7 if step <= .5 and b % 2 == 1.5 else 0
            for x, tr in who: x.n((first + i) * 4 + b, .3, r + tr + fifth, v - (0 if b % 1 == 0 else 16) - (10 if step >= 1 else 0))


def quiet(*_): return np.full((o.N, 2), 1e-3)


def breathe(*tracks, bar=4):
    for x in tracks:
        for b in np.arange(0, o.BEATS, .25): x.cc(b, 11, 90 + 28 * np.sin(np.pi * ((b / bar) % 1)))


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


def low(r): return r + 12 if r < 41 else r                                      # where small speakers still hear it
NODS = [(3, 1, 69), (7, 1, 65), (11, 1, 62), (14, 1.8, 60)]                     # only the ends of the other's phrases


def m18():
    """The core stands in its place. The theme climbs, the bass goes down: d c b flat a."""
    S = 'm18'; o.begin(o.OUT, 84, 24); b = Band(S)
    form = 'Dm F/C Bb Am Bb F/A Gm Am Dm F/C Bb Am Bb F/A Gm Am Dm Dm F/C F/C Bb Bb Am Am'.split()
    pia = b.synth(0, -18, -.12, .75, piano, (0, 0))
    broad = [(2 * n[0], 2 * n[1], *n[2:]) for n in A]
    pia.line(0, A, 0, 74); pia.line(4, NODS, 0, 50); pia.line(8, A, 0, 80); pia.line(8, A, -12, 58); pia.line(12, NODS, 0, 54); pia.line(16, broad, 0, 78); pia.line(16, broad, -12, 58)
    b.strings(form, -24, (0, -5), (4, -3), (8, -4), (12, -3), (16, -3), (24, -5), top=False)
    cel = b.add('celli', -18, .16, .6, (0, 0)); cel.line(4, B, -12, 88); cel.line(12, B2, -12, 88); cel.line(20, [(0, 8, 50), (8, 7.6, 52)], 0, 64)
    vla = b.add('violas', -24, -.2, .7); vla.line(12, B2, 0, 60); vla.line(16, [(0, 8, 62), (8, 8, 65), (16, 8, 62), (24, 7.6, 60)], 0, 62)
    vio = b.add('violins', -27, -.35, .9, cut=4200); vio.line(12, [(0, 8, 77), (8, 4, 74), (12, 4, 72)], 0, 70); vio.line(16, [(0, 8, 74), (8, 7, 72)], 0, 56)
    horn = b.add('horns', -22, .3, .85); horn.line(8, [(0, 4, 57), (4, 4, 60), (8, 4, 62), (12, 3.4, 60)], 0, 66); horn.line(12, [(0, 4, 53), (4, 4, 57), (8, 4, 58), (12, 3.6, 57)], 0, 62); horn.line(16, [(0, 8, 57), (8, 7.6, 60)], 0, 62)
    breathe(cel, vla, vio, horn)
    o.mix({S: .56}, b.fx, [PARTS[c][0] for c in form], (-26, -30))


def m18dark():
    """The core has been pulled: the light goes, it gets cold. No triumph (asked for): pulling it is no feat, the way is. Joy about the big
    core is quieter and heavier. The theme is kept back until the core reaches the light. A pull lasts 6 to 26 s.
    Low calls, da-dumm, sliding a fifth down and dying away, every other bar: ten recorded men, rough, no harmony (that was Christmas), a
    muffled drum, and between them nearly nothing. No short tones, no held ones, the lowest not sung out (asked for). Horn, tuba and
    trombones among them sounded hollow. The player starts a beat and a half before the end, with the da."""
    roots = (38, 38, 34, 36, 38, 38, 31, 33); o.begin(o.OUT, 84, 16); c = Band('m18ruf'); shouts = []
    men = c.synth(52, -19, 0, 1.5, lambda _: o.norm(chor.calls(shouts), -19)); low8 = c.add('bass', -25, 0, .5, swell=0); drum2 = c.add('bigdrum', -23, 0, .9, cut=600)
    for i, r in enumerate(roots):
        at = i * 8; v = .8 if i % 2 else 1; men.n(at, .1, 50, 1)
        shouts.append((at, 1.5, r + 19, r + 12, v, 'u' if i % 2 else 'o', 1.25))
        low8.n(at, 6, r, 74); drum2.n(at, .5, 50, 84); drum2.n(at + 4, .5, 48, 56)
    render({'m18ruf': .5}, c.fx, drone, None, (-26, -90))


def m18light():
    """The core has reached the light, and in the same moment the mission is won. The game goes on like this: up to 2.7 s the drone rises, at
    3 s the word, 4.4 to 9.1 s Vera speaks, from 5.3 s on the button to go on. So the theme takes two breaths, half as fast, low and in
    earnest: the first climbs and arrives with the word, only a fifth stays while she speaks, the second answers her and rings out.
    Solemn (asked for): trombones in wide chords and one stroke of the big drum under each arrival, the last chord in major. No trumpets."""
    S = 'm18licht'; o.begin(o.OUT, 84, 12); b = Band(S); low = -9
    way = ((0, -6), (0.5, -3), (0.9, 0), (1.25, -2), (1.55, low), (3.25, low), (3.5, -6), (4.25, -4), (4.6, -4), (5.4, 0), (5.8, 0), (6.8, -13), (8, -40))
    first = [(0, 2.1, 62), (2, 2.1, 69), (4, 3.4, 76)]; second = [(14, 3.1, 74), (17, 1.1, 72), (18, 13, 69)]
    horn = b.add('horns', -18, -.15, .85, *way, cut=3400); cel = b.add('celli', -18, .2, .7, *way); vla = b.add('violas', -21, .1, .75, *way); pia = b.synth(0, -20, -.1, .9, piano)
    bas = b.add('bass', -17, 0, .4, *way); tub = b.add('tuba', -22, 0, .6, *way, cut=1600); vio = b.add('violins', -25, -.35, .9, (0, -30), (0.475, -12), (0.9, 0), (1.25, -3), (1.55, -18), (3.25, -18), (3.625, -5), (4.75, -6), (5.4, 0), (5.8, 0), (6.8, -14), (8, -40), cut=3800)
    for notes, v in ((first, 0), (second, -10)):
        horn.line(0, notes, -12, 84 + v); cel.line(0, notes, -12, 90 + v); pia.line(0, notes, 0, 66 + v); pia.line(0, notes, -12, 58 + v); vla.line(0, notes, 0, 74 + v)
    for at, d, R, p in ((0, 13.9, 38, 45), (14, 3, 34, 41), (17, 1, 36, 43), (18, 14, 38, 45)): bas.n(at, d, R, 86); tub.n(at, min(d, 6), R, 76)
    for p, x in ((50, cel), (57, vla)): x.n(4, 9.9, p, 70); x.n(18, 14, p, 74)
    for at, d, p in ((4, 9.8, 69), (14, 4, 74), (18, 14, 74)): vio.n(at, d, p, 64)
    pos = b.add('trombones', -19, .25, .75, *way, cut=3000, swell=.3); gong = b.add('bigdrum', -19, 0, .9, cut=900)
    for at, d, *up in ((2, 2, 45, 53), (4, 9.8, 45, 50, 57), (14, 3, 46, 53, 58), (17, 1, 48, 55, 60), (18, 14, 45, 50, 57)): [pos.n(at, d, p, 78) for p in up]
    # the last chord is full: every part twice, from the low d up to a'', and it swells once more before it rings out
    for x, *up in ((horn, 62, 66), (vla, 62, 66), (cel, 62, 66), (vio, 78, 81, 86)): [x.n(18, 14, q, 72) for q in up]
    tub.n(24, 7, 38, 70); vio.n(4, 4, 81, 62)
    for q in (38, 50, 57, 62, 66): pia.n(18, 10, q, 58)
    for at, v in ((4, 104), (18, 96)): gong.n(at, .5, 50, v)
    render({S: .56}, b.fx, None, None)


# Missions 19 and 20 are the flight score of musik.py itself: tempo, themes, chords, hum and pulse. Only the room around it opens.
# 24 bars: A | A and the cello's answer at once | B, and the same again.
WAY = 'Dm Bb F C Dm Bb F C Bb F Gm Am'.split() * 2
ROOTS = [PARTS[c][0] for c in WAY]
CALL = [(0, 1, 50), (1, 2.8, 57, 6), (8, 1, 53), (9, 2.8, 60, 6)]                                       # the fifth, from far away


def full(S, bright):
    """Everybody. Bars 0 to 3 the theme in the horns, 4 to 7 the strings take it over the answer of the celli, 8 to 11 step back,
    then the same once more from the trombones up. bright: with trumpets and violins an octave higher, only for the end of mission 20."""
    b = Band(S); wave = ((0, -1), (4, 0), (7.8, 0), (8.2, -3), (11.5, -3), (12, -1), (16, 0), (19.8, 0), (20.2, -3), (23.5, -3), (24, -1))
    horn = b.add('horns', -17, -.2, .65); pos = b.add('trombones', -20, .25, .6, *wave); tub = b.add('tuba', -21, 0, .5, *wave)
    vio = b.add('violins', -20, -.35, .7, cut=4800); vla = b.add('violas', -21, .12, .6); cel = b.add('celli', -18, .25, .55); bas = b.add('bass', -17, 0, .3)
    ost = b.add('celli_spic', -20, .15, .35, *wave); ost2 = b.add('bass_spic', -21, 0, .3, *wave); ost3 = b.add('violas_spic', -23, -.15, .4, *wave)
    pia = b.synth(0, -21, -.12, .7, piano); taik = b.synth(116, -17, 0, .65, drum, *wave); beck = b.synth(0, -30, .15, .8, soft(6000, .7), drums=True)
    for h in (0, 12):
        horn.line(h, A, 0, 100); vla.line(h, A, 0, 84); pia.line(h, A, 0, 84); pia.line(h, A, -12, 72)
        if h: pos.line(h, A[:6], -12, 92); pos.line(h, A[6:], -12, 92)
        vio.line(h + 4, A, 0, 98); vla.line(h + 4, A, 0, 88); pia.line(h + 4, A, 0, 80); cel.line(h + 4, AB, -12, 100)
        horn.line(h + 4, [(0, 4, 57), (4, 4, 62), (8, 4, 60), (12, 1.9, 60), (14, 1.8, 64)], 0, 92)      # climbs under it
        cel.line(h + 8, B2, -12, 108); horn.line(h + 8, [(0, 4, 53), (4, 4, 57), (8, 4, 58), (12, 3.6, 57)], 0, 86); vio.line(h + 8, [(0, 8, 77), (8, 4, 74), (12, 3.7, 76)], 0, 62); pia.line(h + 8, NODS, 0, 60)
        if bright: vio.line(h + 4, A, 12, 84)
    if bright:
        trp = b.add('trumpets', -23, .15, .75, cut=5000); trp.line(4, A, 0, 86); trp.line(16, A, 0, 92)
    for i, c in enumerate(WAY):
        R, lo, mi, hi = PARTS[c]; at = i * 4; back = i % 12 > 7
        bas.n(at, 4, R, 74 if back else 96)
        if i % 12 < 4: cel.n(at, 4, lo, 84); vio.n(at, 4, hi, 66)
        if back: vla.n(at, 4, mi, 66)
        else:
            tub.n(at, 2.5, R, 94)
            if i < 12 or i > 15: [pos.n(at, 2.5, p, 90) for p in (R + 12, mi if mi < 58 else 53)]
        for k, v in ((0, 104), (2.75, 60)) if back else ((0, 120), (1.5, 82), (2.75, 90), (3.5, 76)): taik.n(at + k, .5, 38 if k == 0 else 45, v)
        if i % 12 in (3, 11): [taik.n(at + 2 + k / 4, .2, 50 if k % 2 else 45, 66 + 7 * k) for k in range(8)]
        if i % 12 == 4: beck.n(at, 3, 49, 100)
    ostinato([(ost, 0), (ost2, 0)], WAY, [.5] * 8 + [1] * 2 + [.5] * 2 + [.5] * 8 + [1] * 2 + [.5] * 2, 94)
    ostinato([(ost3, 12)], WAY, [None] * 3 + [.25] + [.5] * 4 + [None] * 4 + [.5] * 3 + [.25] * 5 + [None] * 4, 86)
    breathe(cel, vla)
    return b.fx


def m19():
    o.begin(o.OUT, 84, 24)
    # alone in the empty station: only the beginnings of the theme, long pauses, a horn far away. In bar 4 the piano strikes e and f
    # together, a mistake at first: it sounds slightly broken, the author likes the tension. It stays. The pulse can hardly be heard.
    a = Band('m19'); pia = a.synth(0, -18, -.12, .85, piano); far = a.add('horns', -26, .35, 1, cut=2600); bas = a.add('bass', -21, 0, .4)
    # after the first switch the pulse comes forward, and at most a horn that ends the sentence the piano breaks off. A cello was too much:
    # low and alone one hears every stroke of the bow
    d = Band('m19einshorn'); horn = d.add('horns', -22, .25, .9, cut=4200, swell=.35, legato=.2)
    for h in (0, 12):
        pia.line(h, A[:3], 0, 74); pia.line(h + 2, A[6:9], 0, 74); pia.line(h + 4, A[:6], 0, 70); pia.line(h + 8, NODS, 0, 56)
        far.line(h + 6, CALL[:2], 3, 62); far.line(h + 10, [(1, 5.5, 55)], 0, 56)
        horn.line(h, A[3:6], -12, 62); horn.line(h + 4, A[9:], -12, 66); horn.line(h + 8, [(8, 3, 70), (11, 1, 69), (12, 3.7, 64)], -12, 58)
    for i, R in enumerate(ROOTS): bas.n(i * 4, 4, R, 60)
    breathe(horn, far)
    o.mix({'m19': .6, 'm19einshorn': .5}, {**a.fx, **d.fx}, ROOTS, (-24, -38))
    o.begin(o.OUT, 84, 24); render({'m19eins': .6}, {}, None, lambda *_: puls(ROOTS), (-90, -27))
    # only one switch is missing: everything goes on as it is, piano, pulse and horn, and the strings and drums join them (asked for: no
    # other instruments all at once). It can come in at any bar, so every four bars have a tune and the same drive. No brass of its own. The strings stay behind piano and
    # horn (asked for), what one notices are the drums.
    # Drums, bass and short bows (m19zwei) enter on a bar line, the tune of the strings (m19weit) fades in over the next bars.
    o.begin(o.OUT, 84, 24); b = Band('m19weit'); d = Band('m19zwei')
    vio = b.add('violins', -26, -.3, .95, cut=3800); vla = b.add('violas', -28, .12, .85, cut=3000); cel = b.add('celli', -28, .25, .75, cut=2600); bas = d.add('bass', -20, 0, .3)
    ost = d.add('celli_spic', -26, .15, .45); ost2 = d.add('bass_spic', -25, 0, .35); ost3 = d.add('violas_spic', -28, -.15, .5); taik = d.synth(116, -18, 0, .65, drum)
    for h in (0, 12):
        vio.line(h, A, 0, 80)
        vio.line(h + 4, A, 0, 82); vla.line(h + 4, AB, 0, 78); cel.line(h + 4, AB, -12, 84)
        vio.line(h + 8, B2, 0, 84); cel.line(h + 8, B2, -12, 88)
    for i, c in enumerate(WAY):
        R, lo, mi, hi = PARTS[c]; at = i * 4; bas.n(at, 4, R, 92)
        if i % 12 < 4: cel.n(at, 4, lo, 80)
        if i % 12 > 7: vla.n(at, 4, mi, 70)
        for k, v in ((0, 116), (1.5, 78), (2.75, 86), (3.5, 72)): taik.n(at + k, .5, 38 if k == 0 else 45, v)
        if i % 4 == 3: [taik.n(at + 2 + k / 4, .2, 50 if k % 2 else 45, 60 + 6 * k) for k in range(8)]
    ostinato([(ost, 0), (ost2, 0)], WAY, [.5] * 24, 88); ostinato([(ost3, 12)], WAY, [.5] * 24, 78)
    breathe(cel, vla); render({'m19weit': .4, 'm19zwei': .4}, {**b.fx, **d.fx}, None, None)
    # the way there: begins within a moment after the switch and ends on the bar line, so the player starts it somewhere in its first bar.
    # Drums that gather, and the note a, which fits every chord of the piece, growing in the violins until the tune takes it over
    S = 'm19auftakt'; o.begin(o.OUT, 84, 2); b = Band(S); taik = b.synth(116, -18, 0, .65, drum); low8 = b.add('bigdrum', -24, 0, .8, cut=700)
    vio = b.add('violins', -25, -.3, .95, (0, -16), (1, -7), (1.45, 0), (1.55, -6), (1.75, -30), (2, -60), cut=3800); vla = b.add('violas', -27, .12, .9, (0, -16), (1, -7), (1.45, 0), (1.55, -6), (1.75, -30), (2, -60), cut=3000)
    vio.n(.05, 6, 69, 76); vla.n(.05, 6, 57, 72)
    for at, p, v in ((0, 38, 52), (1, 45, 44), (2, 38, 62), (3, 45, 54), (3.5, 45, 58), (4, 38, 76), (4.5, 45, 66), (5, 45, 74), (5.25, 45, 78), (5.5, 50, 84), (5.75, 50, 92)): taik.n(at, .2, p, v)
    for at, v in ((0, 60), (2, 72), (4, 88)): low8.n(at, .5, 50, v)
    render({S: .4}, b.fx, None, None)


# Mission 20 begins small (asked for): only what accompanies, in the brass, solemn and without a tune. No hymn: that would be Christmas
# again, so the voices enter one after the other, breathe, and leave room. Bars 0 to 3 without trombones.
TOP = [(0, 3.6, 57), (4, 3.6, 58), (8, 7.6, 60), (16, 7.6, 62), (24, 3.8, 65), (28, 3.6, 67), (32, 7.6, 65), (40, 3.6, 62), (44, 3.4, 60)]
MID = [(50, 57), (53, 58), (53, 57), (52, 55), (50, 57), (53, 58), (53, 60), (55, 60), (53, 58), (53, 57), (50, 58), (52, 57)]


def sparks(steps):
    """The pulse of the station dances two octaves higher. steps: how many in a bar"""
    n = 16 // steps
    return [(i * 4 + k / 4, low(R) + (24, 31, 36, 31, 24, 31, 43, 36)[k // n % 8], 1 if k // n % 8 in (0, 3, 6) else .55) for i, R in enumerate(ROOTS) for k in range(0, 16, n)]


def m20():
    S = 'm20'; o.begin(o.OUT, 84, 24); b = Band(S); wave = ((0, 0), (4, -1), (12, -1), (24, 0))
    horn = b.add('horns', -18, -.2, .85, *wave, cut=3800, swell=.35); far = b.add('horns', -27, .4, 1, cut=2200); pos = b.add('trombones', -22, .25, .75, *wave, cut=2600, swell=.35); tub = b.add('tuba', -20, 0, .5, *wave, swell=.3); bas = b.add('bass', -23, 0, .3)
    for h in (0, 12):
        for at, d, p in TOP: horn.n(h * 4 + at + 1, d - 1, p, 78)                             # the horns come a beat later
        far.line(h + 2, CALL[:2], 3, 60); far.line(h + 10, [(2, 5, 55)], 0, 58)
    for i, R in enumerate(ROOTS):
        tub.n(i * 4, 3.7, R, 74); bas.n(i * 4, 4, R, 60)
        if i % 12 > 3 or i > 11: [pos.n(i * 4 + k / 2, 3.5 - k / 2, p, 68) for k, p in enumerate(MID[i % 12])]
    render({S: .56}, b.fx, drone, None, (-26, -90))
    # half way one thing more, then another: first the theme, alone and soft in the violins, further down the high electricity. No drums
    S = 'm20halb'; o.begin(o.OUT, 84, 24); b = Band(S); vio = b.add('violins', -22, -.2, .95, cut=3600)
    for h in (0, 12): vio.line(h, A, 0, 56); vio.line(h + 4, AB, 0, 56); vio.line(h + 8, B2, 0, 58)
    breathe(vio); render({S: .5}, b.fx, None, None)
    o.begin(o.OUT, 84, 24); render({'m20tief': .5}, {}, None, lambda *_: synth(sparks(8), .4, 3), (-90, -28))


def m20nah():
    """The guard follows the core. Brass, soft violins and electricity of m20 go on as they are (another instrumentation all at once was
    felt too much), the same run-up as in mission 19 leads to the bar line, there the drums join (m20trommel), and over the next bars
    everybody else on the same tune (m20voll). When nobody flies on, m20voll leaves again."""
    o.begin(o.OUT, 84, 24); b = Band('m20voll'); d = Band('m20trommel')
    vio = b.add('violins', -19, -.3, .75, cut=4800); vla = b.add('violas', -22, .12, .65); cel = b.add('celli', -21, .25, .6); horn = b.add('horns', -21, -.2, .75); trp = b.add('trumpets', -28, .15, .85, cut=4200)
    bas = d.add('bass', -19, 0, .3); ost = d.add('celli_spic', -23, .15, .4); ost2 = d.add('bass_spic', -23, 0, .3); ost3 = d.add('violas_spic', -25, -.15, .45); taik = d.synth(116, -17, 0, .65, drum)
    for h in (0, 12):
        vio.line(h, A, 0, 94); vla.line(h, A, 0, 84); horn.line(h, A, 0, 80)                        # not an octave lower: there its a rubs against the b flat of the brass
        vio.line(h + 4, A, 0, 98); vla.line(h + 4, AB, 0, 80); cel.line(h + 4, AB, -12, 90); trp.line(h + 4, A, 0, 78)
        vio.line(h + 8, B2, 0, 98); horn.line(h + 8, B2, 0, 76)
    for i, c in enumerate(WAY):
        R, lo, mi, hi = PARTS[c]; at = i * 4; bas.n(at, 4, R, 92)
        if not 3 < i % 12 < 8: cel.n(at, 4, lo, 82)
        if i % 12 > 7: vla.n(at, 4, mi, 72)
        for k, v in ((0, 118), (1.5, 80), (2.75, 88), (3.5, 74)): taik.n(at + k, .5, 38 if k == 0 else 45, v)
        if i % 4 == 3: [taik.n(at + 2 + k / 4, .2, 50 if k % 2 else 45, 62 + 6 * k) for k in range(8)]
    ostinato([(ost, 0), (ost2, 0)], WAY, [.5] * 24, 90); ostinato([(ost3, 12)], WAY, [.5] * 24, 80)
    breathe(cel, vla); render({'m20voll': .4, 'm20trommel': .4}, {**b.fx, **d.fx}, None, None)


# What the single violin sings at the end of the last mission: four bars that climb and end in a run upwards
SONG = [(0, 3, 74), (3, .5, 76), (3.5, .6, 78), (4.1, 1.9, 79), (6, 1, 78), (7, 1, 76), (8, 1, 74), (9, 1.1, 78), (10.1, 1.9, 81), (12, 1.5, 79), (13.5, .5, 78), (14, .5, 76), (14.5, .5, 78), (15, .5, 79), (15.5, .5, 81)]
SOFT = ((0, 4, 38, 50, 57, 66), (4, 4, 31, 50, 59, 67), (8, 4, 30, 50, 57, 66), (12, 2, 31, 50, 59, 67), (14, 2, 33, 49, 57, 64))
HORN = ((1, .5, 57), (1.5, .5, 62), (2, 2, 66), (4, 2, 67), (6, 2, 62), (8, 2, 66), (10, 2, 69), (12, 2, 71), (14, 2, 69))


def m20tuer():
    """Behind the last door, until the core is in its place, 1 to 3 s or as long as somebody waits: four even bars over the bass note a, all
    of them the way to D major. Every half bar can be followed by the beginning of m20sieg, that is the point of it. The single violin
    (m20solo) begins on a, which is in every chord of the orchestra before, the others (m20tuer) come in behind it as the orchestra leaves."""
    o.begin(o.OUT, 84, 4); b = Band('m20tuer'); d = Band('m20solo')
    vio = d.add('violin', -20, -.12, .95, cut=4000, legato=.17, swell=.25, slide=.1)
    vla = b.add('violas', -25, .15, .85); cel = b.add('celli', -25, .3, .75); bas = b.add('bass', -23, 0, .4); horn = b.add('horns', -27, .3, .95, cut=3400); tutti = b.add('violins', -29, -.4, .95, cut=3800)
    for x in ((0, 4, 69), (4, 2, 66), (6, 2, 69), (8, 2, 71), (10, 2, 74), (12, 2, 73), (14, 2, 71)): vio.n(*x, 84)
    for at, c, v, h, w in ((0, 52, 57, 57, 62), (4, 50, 57, 57, 66), (8, 50, 59, 55, 67), (12, 52, 57, 57, 64)):
        bas.n(at, 4, 33, 74); cel.n(at, 4, c, 76); vla.n(at, 4, v, 74); horn.n(at, 4, h, 62); tutti.n(at, 4, w, 66)
    render({'m20tuer': .42, 'm20solo': .42}, {**b.fx, **d.fx}, None, None)


def m20sieg():
    """The core is in its place. At once the single violin sings its happy tune, four bars that climb and end in a run upwards; there the
    whole orchestra comes in with the theme in D major, four bars, horns and trumpets call it once more over D, G and D, and the last chord
    is struck by all, 26 s after the beginning. No bells."""
    S = 'm20sieg'; o.begin(o.OUT, 84, 13); b = Band(S); end = ((8, 0), (9.6, 0), (10.2, -5), (11, -16), (12.2, -50))
    arc = ((0, -1.5), (.5, -2.5), (2, -2), (3.4, 0), (4, 0), *end); late = ((0, -60), (3.4, -40), (4, 0), *end); light = ((0, -30), (1, -13), (3, -8), (4, 0), *end)
    vio = b.add('violin', -14, -.12, .95, (0, 0), (3.8, 0), (4.2, -3), (8, -4), (9.6, -4), *end[2:], cut=4200, legato=.17, swell=.3, slide=.13); horn = b.add('horns', -19, .3, .9, (0, -3), (3.6, 0), *end, swell=.35)
    tutti = b.add('violins', -21, -.4, .85, *arc, cut=4400); vla = b.add('violas', -22, .15, .8, *arc); cel = b.add('celli', -21, .3, .7, *arc); bas = b.add('bass', -19, 0, .4, *arc)
    trp = b.add('trumpets', -24, .15, .9, *late, cut=4400); pos = b.add('trombones', -26, .25, .8, *late, cut=2800); tub = b.add('tuba', -24, 0, .6, *late)
    high = b.add('violins', -25, -.3, .9, *late, cut=5200); run = b.add('violas_spic', -27, -.2, .6, *light); run2 = b.add('celli_spic', -26, .2, .5, *light); pia = b.synth(0, -24, 0, 1, piano); taik = b.synth(116, -22, 0, .8, drum)
    for x in SONG: vio.n(*x, 92)
    for q in (62, 66, 74): pia.n(0, 3.5, q, 64)                                                 # the moment itself has an edge
    theme = [(0, 1, 62), (1, 1, 69, 2), (2, 1.9, 76, 8), (4, 1.4, 74), (5.5, .5, 73, -4), (6, 1.9, 69, -2), (8, 1, 62), (9, 1, 69, 4), (10, 1.9, 78, 12), (12, 1.4, 76, 4), (13.5, .5, 74), (14, 1, 69), (15, .5, 71), (15.5, .5, 73), (16, 2, 74), (18, 1, 79), (19, 1, 76), (20, 8, 78)]
    tutti.line(4, theme, 0, 92); horn.line(4, theme[:-4], 0, 90); trp.line(4, theme[:-4], 0, 78); high.line(4, theme, 12, 82); pia.line(4, theme, 0, 70); pia.line(4, theme[:-1], 12, 48)
    for x in ((16, 3.9, 81), (20, 1.9, 78), (22, 1.9, 81), (24, 2, 79), (26, 2, 81), (28, 1.9, 81), (30, 1, 79), (31, 1, 76), (32, 2, 78), (34, 1, 83), (35, 1, 79), (36, 8, 81)): vio.n(*x, 88)
    for x in (*HORN, (32, .75, 62), (32.75, .25, 62), (33, 1, 69), (34, 1, 74), (35, 1, 71), (36, 8, 69), (36, 8, 62)): horn.n(*x, 88)
    for x in ((33, .75, 69), (33.75, .25, 69), (34, 1, 74), (35, 1, 76), (36, 7, 78), (36, 7, 74)): trp.n(*x, 84)
    chords = (*SOFT,
              (16, 4, 38, 54, 57, 0), (20, 4, 35, 50, 54, 0), (24, 2, 31, 50, 59, 0), (26, 2, 30, 50, 57, 0), (28, 2, 33, 52, 57, 0), (30, 2, 33, 52, 61, 0), (32, 2, 38, 54, 57, 0), (34, 2, 38, 55, 59, 0), (36, 8, 38, 54, 57, 74))
    for at, d, R, c, v, w in chords:
        bas.n(at, d, R, 84); cel.n(at, d, c, 82); vla.n(at, d, v, 82); w and tutti.n(at, d, w, 62)
        if at % 4 == 0: pia.n(at, min(3.5, d), R, 58); pia.n(at, min(3.5, d), R + 12, 54)
        if at >= 16:
            tub.n(at, d, R, 74); pos.n(at, d, c, 70); pos.n(at, d, v, 70)
        for k in range(0, 2 * d if at < 36 else 0): run2.n(at + k / 2, .3, (c, v)[k % 2], 70); run.n(at + k / 2, .3, (v, c + 12)[k % 2], 70)
    for at, v in ((0, 104), (8, 70), (14, 60), (15, 70), (15.5, 80), (16, 112), (18.75, 66), (20, 92), (22.75, 66), (24, 98), (26, 80), (28, 96), (30, 84), (31, 88), (31.5, 96), (32, 112), (32.75, 70), (33.5, 78), (34, 98), (34.75, 76), (35, 80), (35.25, 84), (35.5, 92), (35.75, 100), (36, 124)): taik.n(at, .6, 38 if at % 1 == 0 else 45, v)
    for at, v in ((0, 112), (3, 108), (4.5, 120), (7, 106), (8, 104), (10.5, 125), (13.9, 108), (15.8, 127), (18, 108), (22, 112), (32, 108), (36, 112), (40, 90), (46, 40), (51.9, 40)): vio.cc(at, 11, v)
    render({S: .42}, b.fx, None, None)


def hits(files, at, cutoff, warm=0):
    """Blows on recorded drums: (beat, loudness 0 to 1, how many semitones higher). files: from soft to loud, alternating; warm: saturation"""
    beat = 60 / o.BPM; y = np.zeros((o.N, 2)); layers = [[sf.read(f, always_2d=True) for f in fs] for fs in files]
    for j, (b, v, up) in enumerate(at):
        x, sr = layers[min(int(v * len(layers)), len(layers) - 1)][j % len(layers[0])]; n = int(min(len(x) / sr / 2 ** (up / 12), 5) * o.SR)
        t = np.arange(n) * sr / o.SR * 2 ** (up / 12); s = np.stack([np.interp(t, np.arange(len(x)), x[:, c % x.shape[1]], right=0) for c in (0, 1)], 1)
        i = int((b * beat) * o.SR); k = min(n, o.N - i); y[i:i + k] += s[:k] / max(np.abs(s).max(), 1e-6) * v
    y = np.stack([sosfilt(butter(2, cutoff, fs=o.SR, output='sos'), c) for c in y.T], 1)
    return y if not warm else y + warm * np.tanh(y * 3) / 3


def wirbel():
    """Two rolls of four beats that end in a blow on the next change; the player begins them somewhere inside (asked for: like in trailers, to
    digest the change of harmony). At the door: big drum, muffled, without a pitch. At the core: timpani on a, which leads to d, and a cymbal."""
    root = saal.ROOT / 'Percussion'; rng = np.random.default_rng(4); pitch = {1: 41.53, 2: 46.79}
    swell = lambda b: .14 + .62 * (b / 4) ** 1.7
    big = [[root / f'BDrumNewhit_v{v}_rr{r}_Sum.wav' for r in (1, 2)] for v in range(1, 8)]
    pauke = lambda d: [[root / f'Timpani/Timpani{d}_Hit_v{v}_rr{r}_Sum.wav' for r in (1, 2)] for v in (1, 3)]
    def roll(rate): return [(b + rng.normal(0, .012) if b else 0, swell(b) * rng.uniform(.85, 1.1), rng.normal(0, .15)) for b in np.arange(0, 3.95, 1 / rate)]
    S = 'm20wirbel'; o.begin(o.OUT, 84, 3); b = Band(S); blows = [(q, v, u - 5) for q, v, u in roll(9)] + [(4, 1, -9)]
    b.synth(0, -16, 0, 1.3, lambda _: o.norm(hits(big, blows, 380, .8), -16)); render({S: .5}, b.fx, None, None)
    S = 'm20pauke'; o.begin(o.OUT, 84, 3); b = Band(S); blows = [(q, v, u + 45 - pitch[2]) for q, v, u in roll(10)]
    b.synth(0, -18, .15, 1.1, lambda _: o.norm(hits(pauke(2), blows, 1500), -18)); b.synth(1, -18, .1, 1.1, lambda _: o.norm(hits(pauke(1), [(4, 1, 38 - pitch[1])], 1300), -20))
    beck = b.synth(0, -30, -.2, 1, soft(5200, .7), (0, -26), (.6, -10), (1, 0), (1.1, -4), (2, -20), drums=True)
    for q in np.arange(0, 4, .125): beck.n(q, .2, 49, 40 + 10 * q)
    render({S: .5}, b.fx, None, None)


def alarm():
    """Electricity only, on d and a, which belong to every chord of the score."""
    o.begin(o.OUT, 84, 4); beat = o.N // 16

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

    render({'puls': .8}, {}, None, bass, (-90, -14))


if __name__ == '__main__':
    for name in sys.argv[2:] or ['18', '18dark', '18light', '19', '20', '20nah', '20sieg', '20tuer', 'wirbel', 'alarm']:
        o.OUT = os.path.join(sys.argv[1], name)
        {'18': m18, '18dark': m18dark, '18light': m18light, '19': m19, '20': m20, '20nah': m20nah, '20sieg': m20sieg, '20tuer': m20tuer, 'wirbel': wirbel, 'alarm': alarm}[name]()
