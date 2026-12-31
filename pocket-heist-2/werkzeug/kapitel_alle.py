"""The five other chapter pieces and the endings of all six: python kapitel_alle.py <work folder> [glasfaser_weg ...]
Same plan as `weg`, `trieb`, `alle` in kapitel.py (24 bars, in step):
weg     even in loudness, every four bars somebody else plays, nothing that asks to be finished
trieb   with the last core, at once: motion and soft drums
alle    grows into it within a bar: the horns lead, violins stay behind them (asked for)
ziel    four bars that go round, when nothing can go wrong any more: the falling line turned round, it climbs (b flat c d, e, d e g, f sharp)
schluss for levels without a fanfare: one chord and the last three notes, plays once
Learned from missions 18 to 20: low recorded cellos never alone with a short stroke, horns soft and open instead of loud and filtered.
"""
import os, sys
import numpy as np
import orchester as o
import saal
from kammer import cello, drum, dynamics, piano
from kapitel import ASK, finish, part, swell
from orchester import T
from saal import Player, play
from zupf import plucked
from skizzen import B, B2, C, R1, R2, R4, cembalo, flat, hits, ln, low, wobble

W = 'Woodwinds/'
saal.KINDS.update({'clarinet': (W + 'Clarinet/susLong', 0, 1), 'clarinet_stac': (W + 'Clarinet/stac', 0, 0), 'bassoon': (W + 'Bassoon/sus', 0, 1), 'bassoon_stac': (W + 'Bassoon/stac', 0, 0),
                   'flute': (W + 'Flute/susNV', 0, 1), 'flute_stac': (W + 'Flute/stac', 0, 0), 'violins_pizz': ('Strings/Violin Section/Pizz', 0, 0), 'violas_pizz': ('Strings/Viola Section/pizz', 0, 0), 'celli_pizz': ('Strings/Cello Section/pizzT', 0, 0)})
# over d no f: the main theme has an e there
TOP = {'Dm': 57, 'Dm/C': 57, 'Bb': 65, 'As': 64, 'F/A': 65, 'Eb': 67, 'Dm/F': 57, 'Gm': 67, 'Am': 64, 'F': 65}
MID = {'Dm': 62, 'Dm/C': 62, 'Bb': 62, 'As': 62, 'F/A': 60, 'Eb': 62, 'Dm/F': 62, 'Gm': 62, 'Am': 60, 'F': 60}
FORMS = {'glasfaser': 'Dm Dm/C Bb As Bb F/A Eb As Dm Dm/F Gm Am Bb F Gm Am Dm Dm/C Eb As Bb F/A Eb As', 'maschinenraum': 'Dm Dm Dm Dm Dm Dm/F Eb As Dm Dm/C Bb As Dm Dm Dm Dm Dm Dm/F Gm Am Bb F/A Eb As',
         'klavier': 'Dm Dm Dm/C Dm/C Bb F/A Eb As Bb Dm/C Gm Am Bb F/A Eb As Dm Dm/F Eb As Bb F Gm Am', 'zehen': 'Dm Dm Dm As Bb F/A Eb As Bb F/A Gm Am Dm Dm Eb As Dm Dm/C Bb As Bb F Gm Am',
         'schieflage': 'Dm Dm Dm Dm Bb Dm/F Eb As Dm Dm Dm/C Bb Bb F Gm Am Dm Dm/F Eb As Bb F/A Eb As'}
FORMS = {k: v.split() for k, v in FORMS.items()}
STEPS = [(0, 1, 50), (1, 1, 57), (2, 5.6, 64), (8, 3.8, 62), (12, 3.6, 57)]        # the three steps of the main theme
UNDER = [(0, 2, 53), (2, 2, 58), (4, 4, 60), (8, 4, 55), (12, 3.8, 57)]             # what the horns have against the line
def V(k, g, p=0., r=.6): return Player('', k, g, p, r)
def even(*tracks):
    for x in tracks: swell(x, *[(b, (94, 106, 112, 100)[b % 4]) for b in range(int(o.BEATS) + 1)])


TAKT = os.environ.get('TAKT', '4'); Q = 4 if TAKT == '4' else 3.5; N3 = (0, 1.5, 3) if TAKT == '4' else (0, 1.5, 2.5)      # Schieflage: 4/4 as 3+3+2 (chosen), or 7/8
def seven(notes):
    """A line in four quarters becomes one in seven eighths, 3+2+2: the long note at the beginning loses its half.
    Never the upbeats: a shortened upbeat stumbles into the next bar (Dominik: against all feeling for the melody)"""
    if TAKT == '4': return notes
    f = lambda b: int(b // 4) * 3.5 + (b % 4 if b % 4 <= 1 else 1 + (b % 4 - 1) / 2 if b % 4 <= 2 else b % 4 - .5)
    return [(f(b), max(.4, f(b + d) - f(b)), *x) for b, d, *x in notes]


def bed(name, db=(-27, -25, -21), v=66, bar=4., where=lambda i: True):
    """Second violins, violas, bass: the floor of every `weg`. One bow where the note stays"""
    F = FORMS[name]; v2 = V('violins', db[0], -.3, .75); va = V('violas', db[1], .2, .65); kb = V('bass', db[2], .05, .3)
    for i, c in enumerate(F):
        if where(i): v2.n(i * bar, bar, TOP[c], v - 4)
        va.n(i * bar, bar, MID[c], v); kb.n(i * bar, bar, C[c][0], v + 4)
    return {v2: play(v2, 4200), va: play(va, 4000), kb: play(kb, 1900, 1, 0)}


def drive(name, high, pat, bar=4., step=.5, cel=True, db=(-23, -23, -23)):
    """Motion under a short bow, always violas and violins over the low ones. pat: accents"""
    F = FORMS[name]; vi = V('violins_spic', db[0] - 1, -.35, .5); va = V('violas_spic', db[1], .25, .45); ba = V('bass_spic', db[2], .05, .3); fx = {vi: play(vi, 4600), va: play(va, 4400), ba: play(ba, 2600)}
    ce = V('celli_spic', db[2] - 3, -.1, .4)
    n = int(round(bar / step))
    for i, c in enumerate(F):
        r, v = C[c]; b = i * bar; q = low(r)
        for k in range(n):
            a = k in pat; va.n(b + k * step, step * .85, v[(2, 1, 0, 1)[k % 4]], 80 if a else 58)
            if high(i, k): vi.n(b + k * step, step * .85, v[(1, 2, 2, 1)[k % 4]] + (12 if v[1] < 60 else 0), 74 if a else 54)
            if cel and a: ce.n(b + k * step, step * .85, q, 72)
            if a: ba.n(b + k * step, .45, r if r > 27 else r + 12, 84 if k == 0 else 68)
    if cel: fx[ce] = play(ce, 3000)
    return fx


def crowd(name, tunes, bar=4., timp=((0, 38, 112), (1.5, 45, 70), (2.5, 41, 94), (3.5, 45, 64)), lead='horns', extra=(), odd=False):
    """What `alle` has in common: horns in front with the tune or its counterpart, violins behind, short trombones, tuba, big drum.
    tunes: six of 'steps', 'B', 'B2', one for every four bars"""
    F = FORMS[name]; f = seven if odd else (lambda n: n)
    ho = V('horns', -19, .3, .75); h2 = V('horns', -25, -.3, .9); v1 = V('violins', -25, -.4, .85); v2 = V('violins', -28, -.2, .8); ce = V('celli', -25, .2, .6); pos = V('trombones_stac', -26, -.25, .7); tub = V('tuba', -26, 0, .5); tim = T('', 116, -21, 0, .6)
    for k, t in enumerate(tunes):
        at = k * 4 * bar
        if t == 'steps': part(ho, at, [(0, N3[1], 50), (N3[1], N3[2] - N3[1], 57), (N3[2], bar * 2 - N3[2] - .3, 64), (bar * 2, bar - .2, 62), (bar * 3, bar - .3, 57)] if odd else STEPS, 64); part(v1, at, f([(2, 6, 69), (8, 3.9, MID[F[k * 4 + 2]] + 12), (12, 3.8, 69)]), 62); part(ce, at, f([(0, 8, 50), (8, 4, low(C[F[k * 4 + 2]][0])), (12, 3.8, low(C[F[k * 4 + 3]][0]))]), 64)
        else:
            m = {'B': B, 'B2': B2}[t]; ln(ho, at, f(m), -12, 66); ln(v1, at, f(m), 0, 66); part(ce, at, f(UNDER if t == 'B' else [(0, 4, 53), (4, 4, 57), (8, 4, 55), (12, 3.8, 57)]), 66); part(h2, at, f([(0, 4, 53), (4, 4, 53), (8, 4, 55), (12, 3.8, 52)]), 58)
    for i, c in enumerate(F):
        r, v = C[c]; q = low(r); b = i * bar; v2.n(b, bar, TOP[c], 62); tub.n(b, bar * .85, q, 66)
        for p in (q, q + (8 if c == 'F/A' else 7)): pos.n(b, 1, p, 82); pos.n(b + (N3[2] if odd else 2.5), .9, p, 68)
        [tim.n(b + k, .5, p, w) for k, p, w in timp]
    even(ho, v1, ce, h2)
    return {ho: play(ho, 4300), h2: play(h2, 4000), v1: play(v1, 4600), v2: play(v2, 4000), ce: play(ce, 3600), pos: play(pos, 2800), tub: play(tub, 1600), tim: drum(tim)}


# ---------------------------------------------------------------- Glasfaser: a recorded harpsichord (samples: zupf.py)
def broken(name, at, bars, tune, v, order=(0, 1, 2, 3, 2, 1, 2, 3), up=0):
    out = []; F = FORMS[name]
    for i in range(bars):
        r, c = C[F[int(at // 4) + i]]; N = [low(r)] + c
        for k in range(16):
            b = i * 4 + k / 4; hit = [x for x in tune if x[0] == b]
            out.append((at + b, .9, hit[0][2] + up, v + 14) if hit else (at + b, .24, N[order[k % 8]] + up, v - 12 + 8 * (k % 4 == 0)))
    return out


KLANG = os.environ.get('KLANG', 'cembalo')      # who plays Glasfaser: cembalo, laute (its muted stop), harfe, alt (harpsichord in even sixteenths, as at first), synth (rejected: cheap)
OTHER = {'cembalo': 'laute', 'laute': 'harfe', 'harfe': 'laute', 'alt': 'laute'}
OPEN = {'cembalo': 6000, 'laute': 7000, 'harfe': 9000}


def hand(notes, second=False, side=0., spread=.3):
    if KLANG == 'synth': return o.weich(cembalo(notes, 9 if second else 12), 3600 if second else 4600)
    k = OTHER[KLANG] if second else 'cembalo' if KLANG == 'alt' else KLANG
    return o.weich(plucked(notes, k, side, spread), OPEN[k])


def brise(name, at, bars, tune, v, up=0):
    """Broken like a lute would: the tune on top is held, the chord falls in below it in eighths and stays, no two bars alike.
    Sixteenths only lead into the next bar"""
    if KLANG in ('alt', 'synth'): return broken(name, at, bars, tune, v, up=up)
    out = []; F = FORMS[name]; ways = ((None, 0, 1, 2, None, 1, 2, 1), (None, 1, 0, 2, 1, None, 0, 2), (None, 0, 2, None, 1, 2, 0, 1), (None, 2, 1, 0, None, 1, 2, None))
    for i in range(bars):
        r, c = C[F[int(at // 4) + i]]; b = at + i * 4; top = [x for x in tune if i * 4 <= x[0] < i * 4 + 4]; q = low(r) + up
        out.append((b, 3.9, q, v - 6)); out += [(at + x[0] + (.045 if x[0] == i * 4 else 0), x[1] + .1, x[2] + up, v + 14) for x in top]     # bass first, then the tune: a small roll
        busy = {x[0] - i * 4 for x in top}
        for k, w in enumerate(ways[i % 4]):
            if w is None or k / 2 in busy: continue
            out.append((b + k / 2, min(2.2, 3.95 - k / 2), c[w] + up, v - (12 if k % 2 else 8)))
        if i % 2: out += [(b + 3.5 + j / 4, .5, c[w] + up, v - 14) for j, w in ((1, 1),) if 3.75 not in busy]
        if i % 4 == 0: out.append((b + 2, 1.9, q + 7, v - 14))
    return out


def glasfaser_weg():
    n = 'glasfaser'; F = FORMS[n]; riff, runs, two = [], [], []; new = KLANG not in ('alt', 'synth')
    for s, up in ((0, 0), (64, 0)):
        for i, m in enumerate((R1, R2, R1, R4)):
            riff += [(b, max(d, .7) if new else d, *x) for b, d, *x in flat(s + i * 4, m, up, 78)]; riff += [(s + i * 4 + k, 1.7 if new else .8, low(C[F[int(s // 4) + i]][0]) + (7 if k == 2 else 0), 60) for k in (0, 2)]
            if s: two += flat(s + i * 4 + .25, m[-3:], 12, 60)
    runs += brise(n, 16, 4, B, 76) + brise(n, 48, 4, B2, 76); a = brise(n, 80, 4, B, 76); runs += [x for x in a if (x[0] - 80) // 4 % 2 == 0]; two += [x for x in a if (x[0] - 80) // 4 % 2]
    two += brise(n, 32, 4, [], 74) if new else broken(n, 32, 4, [], 74, (0, 2, 1, 3, 2, 3, 1, 2)); riff += [y for i in (0, 2) for y in flat(32 + i * 4, [(2.5, .45, 81), (3, 1, 79 - 2 * i // 2)], 0, 54)]
    fx = bed(n, (-29, -26, -21)); va = V('violas', -21, .15, .7); cel = T('', 42, -22, .16, .6)
    part(va, 32, [(0, 3, 69), (3, 1, 67), (4, 4, 65), (8, 3, 62), (11, 1, 64), (12, 3.7, 64)], 72); ln(cel, 64, [(2, 6, 57), (8, 4, 58), (12, 3.6, 57)], 0, 74); even(va, cel)
    finish(n + '_weg', {**fx, va: play(va, 4200), cel: cello(cel)}, [(hand(riff), -18, .35), (hand(runs), -18, .35), (hand(two, True), -20, .5)], hum=-25, loud=-17.5)


def glasfaser_trieb():
    n = 'glasfaser'; fx = drive(n, lambda i, k: i % 2 == 1 or k > 3, (0, 3, 6)); h = [(i * 4 + k, 'hand', 'mp', v, .25) for i in range(24) for k, v in ((0, 66), (1.5, 44), (3, 54))]
    low8 = [(i * 4 + k / 4, .3, low(C[c][0]) + (0, 12, 7, 12)[k % 4], 74 if k % 8 in (0, 6) else 54) for i, c in enumerate(FORMS[n]) for k in range(16) if KLANG in ('alt', 'synth') or k % 8 in (0, 2, 3, 6)]
    finish(n + '_trieb', fx, [(hand(low8, True, 0, .1), -25, .15), (hits(h, .7, 4200, .75), -27, .3)], hum=None, loud=-20)


def glasfaser_alle():
    n = 'glasfaser'; new = KLANG not in ('alt', 'synth'); high = [x for i in range(6) for x in (brise(n, i * 16, 4, [], 70, 12) if new else broken(n, i * 16, 4, [], 70, (1, 3, 2, 3, 1, 2, 3, 2), 12))]
    if new: high = [(b, d, p - (p % 12 == 5 and int(b // 4) % 8 == 1), v) for b, d, p, v in high]       # no f where the horns hold the e of the main theme
    finish(n + '_alle', crowd(n, ('steps', 'B', 'steps', 'B2', 'steps', 'B')), [(hand(high, False, 0, .5), -24, .5)], hum=None, loud=-17)


# ---------------------------------------------------------------- Maschinenraum: drums and metal
def works(i, end=False):
    """The hands of bar i: threes against the four, the pattern changes with every stretch"""
    s = i // 4; h = []; b = i * 4; acc = ((0, 3, 6), (0, 3, 6), (0, 6, 5), (0, 3, 6), (0, 3, 5), (0, 3, 6))[s]
    for k in range(16):
        a = k % 8 in acc
        if a or k % 2 == 0 or s in (0, 3): h.append((b + k / 4, 'hand', 'mp' if a else 'pp', 76 if a else 40, -.3 if k % 2 else .25))
    for k, w in (((2.5, '2'), (3, '0')), ((1, '2'), (3.5, '1')), ((1.5, '1'), (3, '0')), ((0, '0'), (.5, '0'), (1, '2'), (1.5, '0'), (2.5, '3'), (3, '1')), ((2.5, '3'), (3, '2')), ((1, '2'), (3, '0')))[s]: h.append((b + k, 'log', w, 62 if s == 3 else 50, .5))
    for k in ((), (1, 3), (1, 2.75), (3,), (1, 3), (1, 2.75))[s]: h.append((b + k, 'brake', None, 40, -.6))
    return h


def maschinenraum_weg():
    n = 'maschinenraum'; F = FORMS[n]; h = [x for i in range(24) for x in works(i)]; fx = {}
    kb = V('bass', -20, .05, .3); [kb.n(i * 4, 4, C[c][0], 70) for i, c in enumerate(F)]
    lo = V('celli_spic', -24, -.15, .4); vs = V('violas_spic', -22, .2, .45); bp = V('bass_pizz', -23, 0, .3); ho = V('horns', -22, .25, .9); va = V('violas', -25, -.2, .8)
    for i in (*range(4, 8), *range(16, 20)):
        m = (R1, R2, R1, R4)[i % 4]; up = 0 if i < 8 else 12; ln(vs, i * 4, m, -12 + up, 76); ln(lo, i * 4, m, -24 + up, 66)
    for i in (*range(0, 4), *range(12, 16)): [bp.n(i * 4 + k, .5, p, v) for k, p, v in ((0, 38, 84), (1.5, 45, 64), (2.5, 41 if i % 2 else 43, 70), (3, 45, 74))]
    part(ho, 32, [(0, 4, 57), (4, 4, 60), (8, 4, 58), (12, 3.6, 57)], 62); part(ho, 80, [(0, 4, 58), (4, 4, 57), (8, 4, 55), (12, 3.6, 57)], 62)
    part(va, 32, [(0, 8, 62), (8, 4, 62), (12, 3.6, 64)], 62); part(va, 64, [(0, 8, 62), (8, 4, 62), (12, 4, 60)], 58); part(va, 80, [(0, 4, 65), (4, 4, 65), (8, 4, 67), (12, 3.6, 64)], 62); even(ho, va)
    fx = {kb: play(kb, 1900, 1, 0), lo: play(lo, 3200), vs: play(vs, 4200), bp: play(bp, 2400), ho: play(ho, 4300), va: play(va, 4000)}
    finish(n + '_weg', fx, [(hits(h, .7, 5000, .85), -18, .22)], hum=-25, loud=-17.5)


def maschinenraum_trieb():
    n = 'maschinenraum'; fx = drive(n, lambda i, k: k % 4 != 0, (0, 3, 6, 8, 11, 14), step=.25, db=(-25, -24, -23)); h = []
    for i in range(24): h += [(i * 4, 'mallet', 'ff', 84, 0), (i * 4 + 1.5, 'mallet', 'f', 56, 0), (i * 4 + 2.5, 'stick', 'f', 64, .1), (i * 4 + 3.5, 'stick', 'mf', 44, -.1)]
    finish(n + '_trieb', fx, [(hits(h, 1.4, 3000, .62), -21, .35)], hum=None, loud=-19.5)


def maschinenraum_alle():
    n = 'maschinenraum'; h = [(i * 4 + 3 + k / 4, 'stick', 'mf', 50 + 8 * k, .2 - .13 * k) for i in range(1, 24, 2) for k in range(4)] + [(i * 4 + k, 'brake', None, 54, .6) for i in range(24) for k in (1, 3)]
    finish(n + '_alle', crowd(n, ('steps', 'steps', 'steps', 'steps', 'steps', 'B'), timp=((0, 38, 118), (1.5, 45, 80), (2.5, 41, 104), (3, 45, 70), (3.5, 45, 76))), [(hits(h, .8, 4200, .75), -26, .35)], hum=None, loud=-16.8)


# ---------------------------------------------------------------- Klavier mit Schaden
def broken_piano(x): return wobble(o.echo(o.weich(x, 3000), g=.3))


def klavier_weg():
    n = 'klavier'; F = FORMS[n]; pia = T('', 0, -18, -.15, .7); key = T('', 0, -24, .1, .5); old = T('', 3, -26, .35, .9); cel = T('', 42, -21, .2, .65); ho = V('horns', -27, .4, 1.1)
    ln(pia, 0, R1[:4] + [(2.5, .45, 67)], 0, 68); ln(pia, 4, [(1, 1, 65), (3, 1, 69)], 0, 70); ln(pia, 8, R1, 0, 70); pia.n(11, 1, 68, 36); ln(pia, 12, R4[:2], 0, 66); pia.n(13.5, 2, 64, 66); pia.n(13.5, 2, 65, 58)
    for at, tune in ((16, B), (80, B2)):                                         # the line with holes, and an old piano that knows it all
        ln(pia, at, [x for j, x in enumerate(tune) if j not in (2, 4, 6)], 0, 72); ln(old, at, tune, 0, 52)
    pia.n(30, 1.8, 65, 56); pia.n(23, 1, 77, 38); pia.n(87, 1, 70, 40); pia.n(94, 1.8, 77, 40)
    for at, p in ((32, 65), (64, 77)):                                           # the hanging key
        for k in range(32):
            if k % 16 not in (7, 13, 14) and k < 31: key.n(at + k / 2, .4, p, 60 if k % 8 == 0 else 40 + 8 * (k % 3 == 0))
    ln(pia, 32, [(3, 1, 81), (7, 1, 79), (11, 1, 77), (15, .9, 76)], 0, 52); ln(pia, 64, [(1, 1, 62), (2, 1, 65), (3, 2, 62), (6, 1, 67), (7, 1.6, 69), (11, 1, 70), (12, 2, 69)], 0, 60)
    ln(cel, 48, B, -12, 80); part(ho, 40, [(0, 4, 58), (4, 3.6, 57)], 58); part(ho, 68, [(0, 3.8, 57), (4, 3.8, 55)], 58)
    for i, c in enumerate(F):                                                    # the left hand is in order
        r = low(C[c][0]); f = 8 if c == 'F/A' else 7
        for k, p in enumerate((r, r + f, r + 12, r + f)): pia.n(i * 4 + k, 3.6 - k if k < 3 else 1, p, 52 if k == 0 else 40)
    even(cel, ho)
    finish(n + '_weg', {**bed(n, (-29, -26, -21), where=lambda i: i > 3), pia: broken_piano, key: broken_piano, old: lambda x: wobble(o.weich(x, 2100), .004, 5), cel: cello(cel), ho: play(ho, 4300)}, hum=-25, loud=-17.5)


def klavier_trieb():
    n = 'klavier'; key = T('', 0, -20, .1, .4); h = []
    for i in range(24):                                                          # one key was a nuisance, now the whole machine follows it
        for k in range(8): key.n(i * 4 + k / 2, .4, 65 if k % 2 else 53, 78 if k in (0, 3, 6) else 56)
        h += [(i * 4 + k, 'hand', 'mp', v, .25) for k, v in ((0, 70), (1.5, 48), (3, 58))]
    finish(n + '_trieb', {**drive(n, lambda i, k: k in (1, 4, 7), (0, 3, 6)), key: broken_piano}, [(hits(h, .8, 3600, .7), -25, .3)], hum=None, loud=-20)


def klavier_alle():
    n = 'klavier'; pia = T('', 0, -22, -.15, .7); F = FORMS[n]
    for i, c in enumerate(F):
        for k, j in ((0, 0), (1.5, 1), (2.5, 2)): pia.n(i * 4 + k, 1.2, C[c][1][j] + 12, 70)
        pia.n(i * 4, 3.6, low(C[c][0]), 76)
    finish(n + '_alle', {**crowd(n, ('steps', 'B', 'B', 'B', 'steps', 'B2')), pia: broken_piano}, hum=None, loud=-17)


# ---------------------------------------------------------------- Auf Zehenspitzen: low clarinet, bassoon, plucked strings
TIP = [*R1[:4], (2.5, .45, 68, 4), (3, .8, 69, 8)]; TOE = [(.5, .45, 72, 4), (1, .45, 69), (1.5, .45, 68), (2, .45, 67), (2.5, .45, 65), (3, .6, 62, 6)]; HALT = [(.5, .4, 65), (1, .4, 67), (1.5, .4, 68), (2, 1.2, 69)]


# The long bassoon notes grow so slowly that `perform` began them 0.12 s before the beat, which sounded like a mistake: let them speak on it
_sample = saal.sample
def on_time(path, pitch, held):
    x, speaks, off = _sample(path, pitch, held); return x, min(speaks, .04) if '/Bassoon/sus' in path else speaks, off
saal.sample = on_time


class Wind:
    """One player, short notes with the tongue, long ones held"""
    def __init__(s, kind, g, p, r=.5): s.a = V(kind + '_stac', g, p, r); s.b = V(kind, g, p, r)
    def ln(s, at, notes, tr=0, v=72): [(s.a if x[1] < .7 else s.b).n(at + x[0], x[1] if x[1] < .7 else x[1] * .97, x[2] + tr, v + (x[3] if len(x) > 3 else 0)) for x in notes]
    def fx(s, cut): return {x: play(x, cut, 1, .06, .1) for x in (s.a, s.b) if x.ev}


def drop(*winds): o.T.all[:] = [t for t in o.T.all if t.ev]


def tiptoe(i, c, ba, ce, soft=0):
    r = low(C[c][0]); b = i * 4; f = r + (8 if c == 'F/A' else 7)
    for k, p, v in ((0, r, 84), (1.5, f, 64), (2.5, r + 12, 70), (3.5, f, 54)):
        if i % 4 == 3 and k == 3.5: continue
        ce.n(b + k, .4, p, v - soft); k in (0, 2.5) and ba.n(b + k, .5, C[c][0] if k == 0 else r, v - soft)


def zehen_weg():
    n = 'zehen'; F = FORMS[n]; ba = V('bass_pizz', -21, 0, .3); ce = V('celli_pizz', -22, -.2, .4); vp = V('violas_pizz', -25, .3, .5); kl = Wind('clarinet', -19, .2); fa = Wind('bassoon', -20, -.3); fl = Wind('flute', -25, .4, .8)
    for i, c in enumerate(F): tiptoe(i, c, ba, ce)
    kl.ln(0, TIP, -12); ln(vp, 4, TOE, -12, 74); kl.ln(8, TIP, -12); ln(vp, 12, HALT, -12, 74)
    kl.ln(16, B, -12, 70)
    fa.ln(32, [(0, .4, 74), (.5, .4, 74), (1.5, .4, 72), (2.5, .4, 70), (3, .9, 69), (7, .4, 72), (8, .4, 70), (8.5, .4, 70), (9.5, .4, 69), (10.5, .4, 67), (11, .9, 69), (14, .4, 64), (14.5, .4, 65), (15, .8, 64)], -12, 76)
    kl.ln(48, TIP, -12); fl.ln(52, TOE, 0, 66); kl.ln(56, [(0, .45, 67), (.5, .45, 67), (1, .45, 70), (1.5, .45, 67), (2.5, .45, 72), (3, .8, 74)], -12); fl.ln(60, [(.5, .4, 76), (1, .4, 74), (1.5, .4, 72), (2, 1.4, 69)], 0, 66)
    fa.ln(64, TIP, -12, 76); kl.ln(68, TOE, -12); fa.ln(72, TIP, -12, 76); kl.ln(76, HALT, -12)
    kl.ln(80, B2, -12, 70); [ln(vp, 80 + i * 4, [(1, .4, 0), (3, .4, 0)], C[F[20 + i]][1][1], 58) for i in range(4)]
    drop(); fx = {**kl.fx(4200), **fa.fx(3400), **fl.fx(5000), ba: play(ba, 2400), ce: play(ce, 3400), vp: play(vp, 4200)}
    kb = V('bass', -26, .05, .4); [kb.n(i * 4, 4, C[c][0], 60) for i, c in enumerate(F)]
    finish(n + '_weg', {**fx, kb: play(kb, 1700, 1, 0)}, hum=-26, loud=-17.5)


def zehen_trieb():
    n = 'zehen'; F = FORMS[n]; vi = V('violins_pizz', -22, -.35, .5); va = V('violas_pizz', -22, .3, .45); ce = V('celli_pizz', -23, 0, .4); h = []
    for i, c in enumerate(F):
        r, v = C[c]; b = i * 4
        for k in range(8): (va if k % 2 == 0 else vi).n(b + k / 2, .4, v[(0, 2, 1, 2)[k % 4]] + (12 if k % 2 else 0), 78 if k in (0, 3, 6) else 58)
        for k in (0, 1, 2, 3): ce.n(b + k, .4, low(r) + (0, 12, 7 if c != 'F/A' else 8, 12)[k], 80 if k == 0 else 62)
        h += [(b + k, 'hand', 'mp', v, .3) for k, v in ((0, 60), (1.75, 40), (2.5, 52))] + [(b + 1, 'log', '3', 44, -.5), (b + 3, 'log', '2', 48, -.5)]
    finish(n + '_trieb', {vi: play(vi, 4800), va: play(va, 4200), ce: play(ce, 3200)}, [(hits(h, .6, 4500), -24, .3)], hum=None, loud=-20)


def zehen_alle():
    n = 'zehen'; F = FORMS[n]; kl = Wind('clarinet', -20, .25); fl = Wind('flute', -23, .4, .7); fa = Wind('bassoon', -21, -.3); hs = V('horns_stac', -23, -.2, .7); v1 = V('violins', -28, -.4, .85); tim = T('', 116, -22, 0, .5); ba = V('bass_pizz', -21, 0, .3)
    for k, t in enumerate(('tip', 'B', 'B', 'tip', 'tip', 'B2')):
        at = k * 16
        if t == 'tip':
            for j, m in enumerate((TIP, TOE, TIP, HALT)):
                if F[k * 4 + j] in ('Eb', 'Bb') and m is TIP: m = [(0, .45, 67), (.5, .45, 67), (1, .45, 70), (1.5, .45, 67), (2.5, .45, 72), (3, .8, 74)] if F[k * 4 + j] == 'Eb' else R1
                kl.ln(at + j * 4, m, 0, 74); fl.ln(at + j * 4, m, 12, 64); fa.ln(at + j * 4, m, -12, 76)
        else: m = B if t == 'B' else B2; kl.ln(at, m, 0, 74); fl.ln(at, m, 12, 60); ln(v1, at, m, 0, 62); fa.ln(at, UNDER if t == 'B' else [(0, 4, 53), (4, 4, 57), (8, 4, 55), (12, 3.8, 57)], 0, 72)
    for i, c in enumerate(F):
        for k, v in ((1, 66), (2.5, 74), (3, 62)): [hs.n(i * 4 + k, .3, p if p < 63 else p - 12, v) for p in C[c][1][:2]]
        ba.n(i * 4, .5, C[c][0], 88); ba.n(i * 4 + 2.5, .5, low(C[c][0]), 74); [tim.n(i * 4 + k, .4, p, v) for k, p, v in ((0, 41, 92), (2.5, 45, 66))]
    drop(); finish(n + '_alle', {**kl.fx(4600), **fl.fx(5200), **fa.fx(3400), hs: play(hs, 4000), v1: play(v1, 4400), ba: play(ba, 2400), tim: drum(tim)}, hum=None, loud=-17)


# ---------------------------------------------------------------- Schieflage: seven eighths
S1 = [(0, .95, 62), (1, .45, 65), (N3[1], .45, 67, 4), (N3[2] - .5, .45, 65), (N3[2], .95, 69, 8)]; S2 = [(0, .95, 72, 4), (1, .45, 69), (N3[1], .45, 67, 4), (N3[2] - .5, .45, 65), (N3[2], .95, 62, 4)]
S3 = [(0, .95, 67), (1, .45, 70), (N3[1], .45, 72, 4), (N3[2] - .5, .45, 70), (N3[2], .95, 74, 8)]


def schieflage_weg():
    n = 'schieflage'; F = FORMS[n]; q = Q; pia = T('', 0, -19, .2, .6); va = V('violas_spic', -21, .2, .45); ce = V('celli_pizz', -21, -.15, .35); ba = V('bass_pizz', -22, 0, .3); ho = V('horns', -21, -.2, .9); vl = V('violas', -22, -.1, .75); pad = V('violins', -28, -.3, .8); kb = V('bass', -23, .05, .35)
    for i, c in enumerate(F):
        r, v = C[c]; b = i * q; f = 8 if c == 'F/A' else 7
        for k in range(int(q * 2)): va.n(b + k / 2, .42, v[(0, 1, 2, 0, 2, 1, 2, 1)[k]], 78 if k / 2 in N3 else 54)
        for k, p in zip(N3, (0, f, 12)): ce.n(b + k, .5, low(r) + p, 78 if k != 1.5 else 64)
        ba.n(b, .5, r, 84); ba.n(b + N3[2], .5, low(r), 70); kb.n(b, q, r, 62); pad.n(b, q, TOP[c], 60)
    for s, up, v in ((0, 0, 74), (8, -12, 74), (16, 0, 64)):
        for j, m in enumerate((S1, S2, S1, S2)): (s != 16 or j % 2 == 0) and ln(pia, (s + j) * q, m if F[s + j] not in ('Eb', 'As') or m is S2 else S3, up, v)
    ln(pia, 17 * q, [(N3[1], 1, 81), (N3[2], 1, 77)], 0, 52); ln(pia, 19 * q, [(N3[1], 1, 76), (N3[2], 1, 74)], 0, 52)
    ln(ho, 4 * q, seven(B), -12, 62); ln(vl, 12 * q, seven(B2), -12, 70); ln(ho, 20 * q, seven(B), -12, 62); even(ho, vl)
    finish(n + '_weg', {pia: piano, va: play(va, 4200), ce: play(ce, 3300), ba: play(ba, 2300), ho: play(ho, 4300), vl: play(vl, 3900), pad: play(pad, 4000), kb: play(kb, 1800, 1, 0)}, hum=-26, loud=-17.5)


def schieflage_trieb():
    n = 'schieflage'; tim = T('', 116, -21, 0, .5); h = []; acc = [int(k * 2) for k in N3]
    for i in range(24): [tim.n(i * Q + k, .4, p, v) for k, p, v in zip((*N3, Q - .5), (41, 45, 41, 45), (92, 60, 76, 46))]; h += [(i * Q + k / 2, 'hand', 'mp', 56 if k in acc else 34, .3) for k in range(int(Q * 2))]
    finish(n + '_trieb', {**drive(n, lambda i, k: k not in acc, acc, bar=Q), tim: drum(tim)}, [(hits(h, .6, 4500), -26, .3)], hum=None, loud=-20)


def schieflage_alle():
    finish('schieflage_alle', crowd('schieflage', ('steps', 'B', 'steps', 'B2', 'steps', 'B'), bar=Q, timp=tuple(zip((*N3, Q - .5), (38, 45, 41, 45), (114, 68, 98, 52))), odd=True), hum=None, loud=-17)


# ---------------------------------------------------------------- the way home, for all six
# The change can come in any bar, and in three bars out of four a note of the old chord lies a semitone beside one of B flat, where this once began.
# So nothing overlaps any more: the old stops, `bruecke` holds the dominant (the note a, no third), and it leads into D major, whatever was before.
UP = [(0, 2, 69), (2, 1, 74), (3, 1, 76), (4, 2.9, 77), (7, 1, 74), (8, 2, 76), (10, 2, 79), (12, 3.8, 78)]
HOME = [(38, [57, 62, 66]), (34, [53, 62, 65]), (36, [55, 60, 64]), (38, [57, 62, 66])]
AGAINST = [(0, 4, 57), (4, 4, 58), (8, 4, 60), (12, 3.8, 62)]
LAST = [(0, .9, 74), (1, .9, 76), (2, 7, 78)]


def lead(name, at, tune, v):
    """Who sings on the way home. The damaged piano is whole here, for the first time"""
    fx = {}; layer = []
    if name in ('gespraech', 'klavier'):
        p = T('', 0, -17, -.15, .7); ln(p, at, tune, 0, v + 6); ln(p, at, tune, -12, v - 8); fx[p] = piano
        if name == 'gespraech': c = T('', 42, -20, .2, .6); ln(c, at, tune, -12, v + 6); fx[c] = cello(c)
    if name in ('glasfaser',): layer.append(tune)
    if name in ('maschinenraum', 'schieflage', 'klavier', 'glasfaser'): h = V('horns', -18 if name != 'glasfaser' else -21, .3, .8); ln(h, at, tune, -12, v - 6); fx[h] = play(h, 4400)
    if name == 'zehen':
        for k, g, tr, cut in (('clarinet', -18, 0, 4600), ('flute', -21, 12, 5200), ('bassoon', -21, -12, 3400)): w = V(k, g, .2 if tr else -.2, .6); ln(w, at, tune, tr, v - 4); fx[w] = play(w, cut, 1, .06, .15)
    s = V('violins', -23, -.4, .85); ln(s, at, tune, 0, v - 8); fx[s] = play(s, 4800)
    return fx, layer


def ziel(name):
    odd = name == 'schieflage'; q = Q if odd else 4; f = seven if odd else (lambda x: x); acc = [int(k * 2) for k in N3] if odd else (0, 3, 6); fx, layer = lead(name, 0, f(UP), 74); h = []; lay = []
    kb = V('bass', -20, .05, .3); va = V('violas', -24, .2, .7); h2 = V('horns', -24, -.3, .9); part(h2, 0, f(AGAINST), 58); tim = T('', 116, -22, 0, .6)
    pl = name == 'zehen'; mo = V('violas_pizz' if pl else 'violas_spic', -23, .3, .5); m2 = V('violins_pizz' if pl else 'violins_spic', -25, -.3, .5); emb = []
    for i, (r, v) in enumerate(HOME):
        b = i * q; kb.n(b, q, r, 78); [va.n(b, q, p, 62) for p in v[1:]]
        for k in range(int(q * 2)): mo.n(b + k / 2, .4, v[(0, 1, 2, 1)[k % 4]], 74 if k in acc else 56); k % 2 and m2.n(b + k / 2, .4, v[2 if k % 4 == 1 else 1] + 12, 60)
        for k in (() if name != 'glasfaser' else range(16) if KLANG in ('alt', 'synth') else (0, 2, 4, 5, 6, 8, 10, 12, 14, 15)): emb.append((b + k / 4, .24 if KLANG in ('alt', 'synth') else min(1.2, 4 - k / 4), ([low(r)] + v)[(0, 1, 2, 3, 2, 1, 2, 3)[k % 8]] + 12, 66 if k % 4 == 0 else 54))
        [tim.n(b + k, .5, p, w) for k, p, w in ((0, 38, 108), (1.5, 45, 64), (N3[2] if odd else 2.5, 41, 88))]
        if name in ('maschinenraum', 'klavier'): h += [(b + k / 4, 'hand', 'mp' if k % 8 in (0, 3, 6) else 'pp', 74 if k % 8 in (0, 3, 6) else 40, -.3 if k % 2 else .25) for k in range(16)]
        if name == 'maschinenraum': h += [(b + k, 'brake', None, 46, -.6) for k in (1, 3)]
    if h: lay.append((hits(h, .7, 5000, .85), -20 if name == 'maschinenraum' else -27, .25))
    if emb: lay += [(hand(flat(0, UP, 0, 88)), -20, .4), (hand(emb, True), -22, .4)]
    finish(name + '_ziel', {**fx, kb: play(kb, 1900, 1, 0), va: play(va, 4000), h2: play(h2, 4000), mo: play(mo, 4200), m2: play(m2, 4600), tim: drum(tim)}, lay, hum=-27, loud=-15.8)


def schluss(name):
    """Once: two steps up and the third stays, D major. It rings out within the four bars"""
    fx, layer = lead(name, 0, LAST, 72); kb = V('bass', -20, .05, .4); va = V('violas', -22, .2, .8); h2 = V('horns', -22, -.3, .9); tim = T('', 116, -22, 0, .7); lay = []
    for b in (0, 1): kb.n(b, 1, 33, 80); va.n(b, 1, 62 if b == 0 else 64, 66); va.n(b, 1, 66 if b == 0 else 67, 62); h2.n(b, 1, 57, 60); tim.n(b, .5, 45, 74)      # d over a, a with e and g, d: the cadence
    kb.n(2, 7, 38, 82); [va.n(2, 7, p, 64) for p in (62, 66)]; [h2.n(2, 7, p, 60) for p in (50, 57)]; tim.n(2, 1, 38, 110)
    if name == 'glasfaser': lay = [(hand([(0, .9, 74, 84), (1, .9, 76, 84), *[(2 + k / 4, 7 - k / 4, p, 82 - 3 * k) for k, p in enumerate((50, 57, 62, 66, 69, 74, 78))]]), -19, .5)]
    if name == 'zehen': p = V('celli_pizz', -20, 0, .5); [p.n(b, .5, r, 84) for b, r in ((0, 45), (1, 45), (2, 50), (4, 45), (5, 38))]; fx[p] = play(p, 3400)
    if name == 'maschinenraum': lay = [(hits([(0, 'hand', 'mp', 60, .2), (.5, 'hand', 'mp', 50, -.2), (1, 'hand', 'mp', 66, .2), (1.5, 'hand', 'mp', 56, -.2), (2, 'mallet', 'ff', 90, 0), (2, 'brake', None, 50, -.5)], 1.6, 4000, .7), -22, .5)]
    finish(name + '_schluss', {**fx, kb: play(kb, 1900, 1, 0), va: play(va, 4000), h2: play(h2, 4000), tim: drum(tim)}, lay, hum=None, loud=-16.5)


def bruecke():
    """Four beats of the dominant that swell: goes with the roll or the cymbal of wusch.py. Every chord of the pieces can go to it.
    The note a belongs to the new chord too: it does not stop on the line, that was a gap, it goes down slowly inside D major"""
    kb = V('bass', -20, .05, .3); ce = V('celli', -23, .2, .5); va = V('violas_trem', -23, .3, .6); v2 = V('violins_trem', -26, -.3, .7); ho = V('horns', -22, -.2, .8); tr = (kb, ce, va, v2, ho)
    for t, p, d in zip(tr, (33, 45, 57, 69, 57), (4.1, 6.5, 6.5, 6.5, 6.5)): t.n(0, d, p, 74); swell(t, (0, 46), (2, 78), (3.8, 120), (4.2, 116), (6.5, 40), (12, 40))
    va.n(0, 4.05, 64, 60); finish('bruecke', {kb: play(kb, 1900, 1, 0), ce: play(ce, 3000, 1, .13, 0), va: play(va, 3600, 1, .13, 0), v2: play(v2, 4000, 1, .13, 0), ho: play(ho, 4000, 1, .13, 0)}, hum=None, loud=-19)


ALL = {'bruecke': (bruecke, 3)}
for _n in FORMS:
    for _s in ('weg', 'trieb', 'alle'): ALL[f'{_n}_{_s}'] = (globals()[f'{_n}_{_s}'], 24 * Q / 4 if _n == 'schieflage' else 24)
for _n in ('gespraech', *FORMS): ALL[_n + '_ziel'] = (lambda n=_n: ziel(n), Q if _n == 'schieflage' else 4); ALL[_n + '_schluss'] = (lambda n=_n: schluss(n), 4)
if __name__ == '__main__':
    for name in sys.argv[2:] or ALL:
        f, bars = ALL[name]; o.begin(os.path.join(sys.argv[1], name), 84, bars); o.OUT = o.W; f()
