"""Score of "Graf Langfinger". 126 bpm, 4/4, 28 bars = 53.333 s, D minor.
Bars  1- 8  A    the Count's theme, the ghost only answers in the gaps
      9-16  B    the ghost's lullaby (the same answers, now a whole tune) over major harmonies, the Count butts in
     17-24  A+B  both themes complete, at the same time
     25-28  turn whispered dialogue, B flat - F - E flat - A7, leads back to bar 1
The hook is an arm: low note, reach, loot, home. Every time it reaches further: sixth (D-Bflat), seventh (D-C), octave (D-D).
It can be sung: "Graf Langfinger kommt, Graf Langfinger nimmt! Was glitzert, was glaenzt - ist fuer ihn bestimmt."
Beats count from 0; n(track, bar, beat, dur, midi, velocity)."""
import random
BPM, BARS = 126, 28; BEATS = BARS * 4; R = random.Random(7)
TR = {}                                                       # name -> dict(stem, bank, prog, lvl, pan, wet, hp, ev, bend)
def track(name, stem, bank, prog, lvl, pan=0, wet=.2, hp=60, late=0, loose=.008, rng=(0, 127)):
    TR[name] = dict(stem=stem, bank=bank, prog=prog, lvl=lvl, pan=pan, wet=wet, hp=hp, late=late, loose=loose, rng=rng, ev=[], bend=[]); return name
def n(t, bar, beat, dur, pitch, vel): TR[t]['ev'].append(((bar - 1) * 4 + beat, dur, pitch, vel))
def line(t, bar, ev, up=0, vel=0, only=None, short=1):
    for b, d, p, v in ev:
        if only is None or only(b): n(t, bar, b, d * short, p + up, v + vel)
# ---------------------------------------------------------------- theme A, the Count (beats from bar 1 of the section)
def hook(a, b, c, d, e, v=92): return [(0, .5, a, v), (1.5, .95, b, v + 14), (2.5, .42, c, v), (3, .5, d, v - 2), (4, .85, e, v + 6)]
def at(bar, ev): return [((bar - 1) * 4 + b, d, p, v) for b, d, p, v in ev]
P1 = hook(50, 58, 57, 53, 50); P2 = hook(50, 60, 57, 54, 55); P4 = hook(50, 62, 61, 57, 50, 96)
def P3(top=58, pick=58): return [(-.5, .38, 50, 80), (0, .85, top, 100), (1, .42, 55, 86), (3.5, .38, pick, 88), (4, 1.3, 63, 108)]
COUNT = at(1, P1) + at(3, P2) + at(5, P3()) + at(7, P4)
# ---------------------------------------------------------------- theme B, the ghost: he repeats "lang-fin-ger?" in his sleep
def yawn(a, b, c, v=78): return [(1.5, .95, a, v + 6), (2.5, .45, b, v - 6), (3, .8, c, v)]
def rock(a, b, v=76): return [(.5, 1.4, a, v), (2, 1.3, b, v - 4)]
def who(a, b, v=78): return [(1.5, .35, a, v - 4), (2, .35, a, v), (2.5, 1.0, b, v + 8)]
ANSWER = at(2, yawn(77, 76, 69)) + at(4, yawn(79, 77, 70)) + at(5, who(74, 79)) + at(6, who(75, 79)) + at(8, yawn(69, 67, 65, 74))
FULL = at(1, rock(77, 74)) + at(3, rock(78, 74)) + at(7, rock(70, 67)) + ANSWER
FULL16 = [e for e in FULL if e[0] < 28] + at(8, yawn(69, 67, 64, 74))      # ends on the dominant, back to the Count

GRAF = at(1, COUNT) + at(9, [(4, .4, 53, 74), (5, .4, 57, 80), (12, .4, 55, 74), (13, .4, 58, 80)]) + at(13, P3(59, 62)) \
     + at(16, [(3, .42, 57, 84), (3.5, .42, 49, 90)]) + at(17, COUNT) + at(25, hook(50, 58, 57, 53, 53, 78)) + at(27, hook(51, 60, 58, 55, 57, 84))
GEIST = at(1, ANSWER) + at(9, FULL16) + at(17, FULL) + at(26, yawn(77, 76, 69, 70)) + at(28, yawn(79, 76, 73, 74))

track('bassoon', 'graf', 0, 70, -21, wet=.16, hp=90, rng=(34, 75))
track('cello', 'graf', 0, 42, -23, wet=.2, hp=90, late=-.08, rng=(36, 76))
track('bari sax', 'graf', 0, 67, -29, wet=.12, hp=150, rng=(36, 69))
for t, v in (('bassoon', 0), ('cello', 0), ('bari sax', -14)): line(t, 1, GRAF, vel=v)
# the arm slides into its reach
for b, d, p, v in GRAF:
    if b % 4 == 1.5 and d > .9: TR['cello']['bend'] += [(b - .02, -8191), (b + .1, -4600), (b + .2, -1800), (b + .3, 0)]
track('muted trumpet', 'geist', 0, 59, -23, wet=.3, hp=200, late=.045, loose=.012, rng=(54, 82))
track('celesta', 'geist', 0, 8, -26, wet=.38, hp=250, late=.05, loose=.015, rng=(60, 108))
line('muted trumpet', 1, GEIST); line('celesta', 1, GEIST, up=12, vel=-6)
for b, d, p, v in GEIST:                                                  # every yawn sinks a little at its end
    if b % 4 == 3: TR['muted trumpet']['bend'] += [(b - .05, 0), (b + .5, 0), (b + .62, -1200), (b + .74, -3000), (b + .84, -5000), (b + .98, 0)]
# ---------------------------------------------------------------- harmony: bar -> (chord on beat 1, chord on beat 3), bass [(beat, midi)]
CH = dict(Dm=(62, 65, 69), D7=(60, 66, 69), Gm=(58, 62, 67), Eb=(58, 63, 67), A7=(61, 64, 67), Bb=(58, 62, 65), F=(60, 65, 69), D=(62, 66, 69), G7=(59, 62, 65), Cm=(60, 63, 67), C7=(58, 64, 67))
A = [('Dm', 'Dm', [(0, 38), (1.5, 34), (3, 33)]), ('Dm', 'Dm', [(0, 38), (1.5, 33), (2, 38)]), ('D7', 'D7', [(0, 38), (1.5, 33), (3, 36)]), ('Gm', 'Gm', [(0, 31), (1.5, 38), (2, 43)]),
     ('Gm', 'Gm', [(0, 31), (1.5, 38), (3, 34)]), ('Eb', 'Eb', [(0, 39), (1.5, 34), (2, 39)]), ('Gm', 'A7', [(0, 31), (1.5, 34), (2.5, 33), (3, 37)]), ('Dm', 'Dm', [(0, 38), (1.5, 33), (2, 38)])]
B = [('Bb', 'Bb', [(0, 34), (1.5, 41), (3, 38)]), ('F', 'F', [(0, 41), (1.5, 36), (3, 33)]), ('D', 'D7', [(0, 42), (1.5, 38), (3, 33)]), ('Gm', 'Gm', [(0, 31), (1.5, 38), (3, 34)]),
     ('G7', 'G7', [(0, 35), (1.5, 38), (3, 31)]), ('Cm', 'Cm', [(0, 36), (1.5, 31), (3, 39)]), ('C7', 'C7', [(0, 36), (1.5, 43), (3, 40)]), ('F', 'A7', [(0, 41), (1.5, 36), (3, 33)])]
T = [('Bb', 'Bb', [(0, 34), (3, 41)]), ('F', 'F', [(0, 41), (1.5, 36), (3, 33)]), ('Eb', 'Eb', [(0, 39), (3, 43)]), ('A7', 'A7', [(0, 33), (1.5, 37), (3, 40)])]
HARM = A + B + A + T
# ---------------------------------------------------------------- bed: plucked basses and celli, plucked chords, brushes, a clock
track('pizz basses', 'bett', 50, 45, -31.5, wet=.12, hp=38, rng=(28, 60)); track('pizz celli', 'bett', 40, 45, -28.5, pan=-.15, wet=.15, hp=70, rng=(36, 72))
track('pizz violas', 'bett', 30, 45, -30, pan=.3, wet=.2, hp=140, rng=(48, 84)); track('pizz violins', 'bett', 20, 45, -33, pan=-.35, wet=.24, hp=200, rng=(55, 96))
track('guitar', 'bett', 0, 24, -31, pan=.4, wet=.2, hp=110, rng=(40, 83)); track('harp', 'bett', 0, 46, -32, pan=-.4, wet=.3, hp=150, rng=(40, 100))
track('brushes', 'bett', 128, 40, -37, pan=.1, wet=.12, hp=150); track('clock', 'bett', 0, 115, -42, pan=-.5, wet=.35, hp=200, rng=(48, 96))
for i, (c1, c2, bs) in enumerate(HARM):
    bar = i + 1; sec = 'A' if i < 8 else 'B' if i < 16 else 'C' if i < 24 else 'T'
    for b, p in bs: n('pizz basses', bar, b, .5, p, 84 if b == 0 else 66); n('pizz celli', bar, b, .4, p + 12, 72 if b == 0 else 58)
    if sec != 'B':
        for b, c in ((1, c1), (3, c2)):
            v = 62 if b == 1 else 54; x = CH[c]
            for p in x[:2]: n('pizz violas', bar, b, .3, p, v)
            if sec != 'T': n('pizz violins', bar, b, .3, x[2] + (0 if i % 2 else 12) if not (b == 1 and c == 'Dm') else x[1] + 12, v - 6)
        if sec == 'C':                                                    # the guitar pushes when both sing
            for b, c in ((.5, c1), (1, c1), (3, c2), (3.5, c2)):
                x = CH[c]; m = [x[0]] if b == .5 else [x[1]] if b == 3.5 else x[:2]
                for k, p in enumerate(m): n('guitar', bar, b + k * .02, .4, p, 58)
    else:                                                                 # lullaby: broken chords, rocking
        a, b_ = CH[c1], CH[c2]
        for b, p in ((.5, a[0]), (1, a[1]), (1.5, a[2]), (2, a[1]), (2.5, b_[0]), (3, b_[1])): n('guitar', bar, b, .9, p, 60 if b % 1 else 54)
        if i % 2 == 0:
            for k, p in enumerate((a[0], a[1], a[2], a[0] + 12)): n('harp', bar, k * .06, 2, p + 12, 50)
    # brushes: soft sweep on 2 and 4, a tap before the reach
    if sec != 'T':
        for b, k, v in ((1, 40, 50), (3, 40, 56), (1.5, 42, 30), (2.5, 42, 26)): n('brushes', bar, b, .3, k, v)
        if i % 4 == 3: n('brushes', bar, 3.5, .2, 38, 34)
    else: n('brushes', bar, 3, .3, 38, 34)
    for b, p in ((0, 76), (2, 64)): n('clock', bar, b, .1, p, 46 if sec == 'T' else 30)
for k, (b, p) in enumerate(((0, 70), (1, 74), (2, 77), (4, 69), (5, 72), (8, 67), (9, 70), (10, 75), (12, 69), (13, 73), (14, 76))): n('harp', 25, b, 1.5, p, 48 - (k % 3) * 3)
# ---------------------------------------------------------------- big arrangement
track('trombones', 'voll', 0, 57, -23, pan=.25, wet=.2, hp=110, rng=(34, 72)); track('trumpets', 'voll', 0, 56, -21, pan=-.1, wet=.22, hp=220, rng=(54, 84))
track('horns', 'voll', 0, 60, -24, pan=-.3, wet=.3, hp=170, rng=(41, 77)); track('tuba', 'voll', 0, 58, -28, wet=.14, hp=45, rng=(26, 58))
track('violins', 'voll', 20, 49, -24, pan=-.4, wet=.3, hp=260, late=-.13, rng=(55, 100)); track('strings short', 'voll', 0, 48, -26, pan=.3, wet=.22, hp=240, rng=(48, 96))
track('tremolo', 'voll', 0, 44, -30, pan=.15, wet=.3, hp=220, rng=(48, 96)); track('timpani', 'voll', 0, 47, -27, wet=.25, hp=50, rng=(38, 57))
track('snare', 'voll', 128, 48, -32, pan=.1, wet=.22, hp=150); track('castanets', 'voll', 8, 115, -36, pan=.55, wet=.25, hp=300); track('cymbals', 'voll', 128, 48, -30, pan=-.15, wet=.25, hp=250)
track('glockenspiel', 'voll', 0, 9, -34, pan=.45, wet=.35, hp=500, rng=(72, 108))
for sec in (1, 17):
    line('trombones', sec, COUNT, vel=2, short=.9); line('trumpets', sec, COUNT, up=12, vel=0, short=.85)
for i, (c1, c2, bs) in enumerate(HARM[:24]):
    bar = i + 1; sec = 'A' if i < 8 else 'B' if i < 16 else 'C'
    n('tuba', bar, 0, .5, bs[0][1], 88)
    if len(bs) > 2: n('tuba', bar, bs[-1][0], .4, bs[-1][1], 74)
    if sec != 'B':
        for b, c in ((1, c1), (3, c2)):
            x = CH[c]; hi = [x[1] + 12, (x[2] if not (c == 'Dm' and b == 1) else x[0] + 12) + (12 if x[2] < 68 and not (c == 'Dm' and b == 1) else 0)]
            for p in hi: n('strings short', bar, b, .32, p, 84)
            if sec == 'C': n('strings short', bar, b + .5, .22, hi[0], 66)
        for b, v in ((0, 62), (.75, 40), (1, 70), (2, 48), (2.75, 40), (3, 74), (3.5, 46)): n('snare', bar, b, .2, 38, v)
        for b, v in ((.5, 50), (1.5, 74), (1.75, 50), (3, 70), (3.5, 60)): n('castanets', bar, b, .15, 60, v)
        n('timpani', bar, 0, .8, {38: 50, 31: 43, 39: 51}[bs[0][1]], 88)
    else:
        for p in CH[c1][:2]: n('tremolo', bar, 0, 3.8 if c1 == c2 else 2.4, p, 60)
        if c1 != c2:
            for p in CH[c2][:2]: n('tremolo', bar, 2.5 if bar != 11 else 2.4, 1.3, p, 62)
        for b in (1, 3): n('snare', bar, b, .2, 38, 30)
# B: violins sing the lullaby, horns answer with the hook in slow motion
line('violins', 9, FULL16, vel=4); line('glockenspiel', 9, [e for e in FULL16 if e[1] < 1.2], up=12, vel=-6)
line('horns', 9, [(0, 2.9, 50 + 12, 78), (3, 1.9, 70, 88), (5, 1.9, 69, 80), (7, .95, 65, 76), (8, 2.9, 62, 80), (11, 1.9, 72, 92), (13, 1.9, 70, 84), (15, .95, 67, 78)])
line('trombones', 13, P3(59, 62), vel=-6, short=.9); line('horns', 13, P3(59, 62), up=12, vel=-6)
line('horns', 15, [(0, 1.9, 64, 80), (2, 1.9, 67, 86), (4, 1.4, 69, 92), (5.5, .95, 72, 94), (7, .9, 73, 100)]); line('trombones', 16, [(3, .42, 57, 100), (3.5, .42, 49, 104)])
line('trumpets', 16, [(3, .4, 69, 84), (3.5, .4, 73, 92)])
# A+B: violins and glockenspiel carry the ghost, horns hold the middle
line('violins', 17, FULL, vel=10); line('glockenspiel', 17, FULL, up=12, vel=0)
line('horns', 17, [(4, 2.4, 65, 74), (7, .9, 62, 70), (12, 2.4, 62, 74), (15, .9, 58, 70), (21, 2.3, 67, 78), (28, 1.6, 65, 84), (30, 1.6, 62, 76)])
for b, k, v in ((0, 57, 74), (64, 57, 92), (80, 57, 70), (92, 57, 84)): n('cymbals', 1, b, 3, k, v)
for b in range(32, 64, 4): n('cymbals', 1, b + 1, .4, 81, 46)               # triangle in the lullaby
# little violin runs that push into the next phrase
for bar, ps in ((4, (62, 63, 65, 66)), (20, (86, 87, 89, 90)), (8, (72, 74, 75, 76))):
    for k, p in enumerate(ps): n('strings short', bar, 3 + k * .25, .22, p, 74 + 4 * k)
def roll(bar, beat, length, p, v0, v1):
    m = int(length * 8)
    for k in range(m): n('timpani' if p else 'snare', bar, beat + k / 8, .12, p or 38, v0 + (v1 - v0) * k / m)
roll(16, 2.5, 1.5, 45, 40, 96)
# turn: suddenly quiet, then the whole orchestra breathes in
line('trombones', 25, hook(50, 58, 57, 53, 53, 60), short=.8); n('timpani', 25, 0, 1, 46, 84); n('tuba', 25, 0, 1.4, 34, 80)
for bar, ps, v in ((25, (58, 65), 52), (26, (60, 65), 50), (27, (63, 67), 62), (28, (61, 67), 76)):
    for p in ps: n('tremolo', bar, 0, 3.9, p, v)
line('horns', 27, hook(51, 60, 58, 55, 57, 74), up=12); n('tuba', 27, 0, 2.5, 39, 74); n('tuba', 28, 0, 3.4, 33, 82)
for k, p in enumerate((69, 73, 76, 79)): n('trumpets', 28, 2 + k * .5, .4, p, 74 + 6 * k)
roll(28, 2, 2, 45, 36, 100); roll(28, 3, 1, 0, 36, 84)
# ---------------------------------------------------------------- one-shots: name -> (seconds, [(track, beat, dur, midi, vel)], bends)
def shot(parts): return [(t, b, d, p + up, v + dv) for t, ev, up, dv in parts for b, d, p, v in ev]
TAG = [(0, .35, 62, 96), (.5, .45, 71, 112), (1, .22, 69, 98), (1.25, .22, 66, 98), (1.5, 1.3, 74, 116)]
DUR = hook(50, 59, 57, 54, 50, 96)[:4] + [(4, .5, 50, 104), (5.5, .95, 62, 114), (6.5, .42, 61, 104), (7, .5, 57, 102), (8, 1.9, 50, 112)]
SHOTS = {
 'beute': (1.6, shot([('trumpets', TAG, 0, 0), ('trombones', TAG, -12, 0), ('bassoon', TAG, -12, 0), ('glockenspiel', TAG, 12, -10), ('strings short', TAG, 0, -10),
    ('horns', [(1.5, 1.3, p, 96) for p in (57, 62, 66)], 0, 0), ('timpani', [(0, .4, 50, 80), (1.5, 1, 50, 110)], 0, 0), ('cymbals', [(1.5, 1, 57, 84)], 0, 0),
    ('celesta', [(1.75 + k * .125, .5, p, 86) for k, p in enumerate((86, 90, 93, 98))], 0, 0)])),
 'sieg': (6.0, shot([('trumpets', DUR, 12, 0), ('trombones', DUR, 0, 0), ('bassoon', DUR, 0, 0), ('cello', DUR, 0, 0), ('violins', DUR, 24, -4), ('glockenspiel', DUR, 24, -14),
    ('horns', [(b, d, p, 92) for b, d, c in ((1, .4, (57, 62, 66)), (3, .4, (57, 62, 66)), (5, .4, (59, 62, 67)), (6.5, .9, (61, 64, 67)), (8, 1.9, (57, 62, 66)), (11, 1.2, (57, 62, 66))) for p in c], 0, 0),
    ('strings short', [(b, .3, p, 92) for b, c in ((1, (74, 78)), (3, (74, 78)), (5, (74, 79)), (7, (73, 79)), (11, (74, 78, 81))) for p in c], 0, 0),
    ('tuba', [(0, .5, 38, 96), (3, .4, 33, 84), (4, .5, 31, 96), (6.5, .9, 33, 96), (8, 1.9, 38, 108), (11, 1, 26, 110)], 0, 0),
    ('timpani', [(0, .5, 50, 96), (4, .5, 43, 92)] + [(6.5 + k / 8, .12, 45, 56 + 4 * k) for k in range(12)] + [(8, 1, 50, 112), (11, 1, 38, 114)], 0, 0),
    ('snare', [(b, .2, 38, v) for b, v in ((1, 70), (1.75, 44), (2, 52), (3, 74), (5, 74), (5.75, 44), (6, 56), (7, 84), (7.25, 64), (7.5, 74), (7.75, 84), (11, 96))], 0, 0),
    ('cymbals', [(0, 3, 57, 80), (8, 3, 57, 104), (11, 1.4, 57, 90)], 0, 0),
    ('muted trumpet', [(9.0, .5, 74, 84), (9.5, .35, 73, 78), (10, .7, 69, 82)], 0, 0), ('celesta', [(9.0, .5, 86, 84), (9.5, .35, 85, 78), (10, .7, 81, 82)], 0, 0), ('trombones', [(11, .7, 50, 112)], 0, 0), ('trumpets', [(11, .7, 74, 108)], 0, 0)])),
 'erwischt': (1.5, shot([('bassoon', [(0, .2, 62, 112), (.3, .2, 61, 104), (.6, .2, 59, 100), (.9, .22, 57, 96), (1.25, .25, 54, 92), (1.65, .3, 51, 90), (2.1, .7, 38, 104)], 0, 0),
    ('strings short', [(0, .25, p, 112) for p in (70, 73, 76)], 0, 0), ('trombones', [(.1, 1.9, 62, 108)], 0, 0), ('tuba', [(2.1, .7, 26, 116)], 0, 0), ('timpani', [(2.1, .6, 38, 104)], 0, 0),
    ('castanets', [(.3 + k * .3, .1, 60, 90 - 6 * k) for k in range(6)], 0, 0)])),
}
SHOT_BEND = {('erwischt', 'trombones'): [(b / 20, -int(8191 * min(1, max(0, (b / 20 - .15) / 1.7) ** 1.3))) for b in range(2, 42)]}   # slide falls an octave (bend range 12)
