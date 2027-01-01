"""Missions 2 and 3 with the last core: python steigerung.py <work folder> [trieb|alle]
Two layers over `grund` and `schlag` (musik.py), in step with them: same 24 bars, same chords, same themes at the same place.
trieb   low strings and drums, at once, on a bar line
alle    grows into it: the theme of the title in the horns and violins, where until now only the piano played it
Listen to them over grund, never alone: the bass drone and the piano are there.
"""
import os, sys
import kapitel_alle as k
import orchester as o
from kapitel import finish, part
from kapitel_alle import UNDER, V, drive, even
from kammer import drum
from musikthemen import A, AB, B, B2
from orchester import T
from saal import play
from skizzen import C, hits, ln, low

N = 'flug'
k.FORMS[N] = 'Dm Bb F C Bb F Gm Am Dm Bb F C Bb F Gm Am Dm Bb F C Dm Dm Bb C'.split()      # FORM in musik.py
k.TOP['C'] = 64; k.MID['C'] = 60
ROOTS = [(0, 4, 50), (4, 4, 53), (8, 4, 53), (12, 3.8, 55)]                                 # below theme A: d f f g
CALL = [(0, 1, 50), (1, 1, 57), (2, 5.8, 64), (8, 3.8, 62), (12, 3.6, 60)]                  # where grund is nearly silent the horn calls the beginning


def trieb():
    fx = drive(N, lambda i, j: j % 4 != 0, (0, 3, 6, 8, 11, 14), step=.25, db=(-26, -23, -22)); tim = T('', 116, -21, 0, .6); h = []
    for i in range(24):
        for b, p, v in ((0, 38, 112), (1.5, 45, 68), (2.5, 41, 92), (3.5, 45, 64)): tim.n(i * 4 + b, .5, p, v)
        h += [(i * 4 + 1, 'stick', 'f', 60, .15), (i * 4 + 3, 'stick', 'f', 66, .15)] + ([(i * 4 + 3.5 + j / 4, 'stick', 'mf', 44 + 8 * j, -.1) for j in range(2)] if i % 2 else [])
    finish(N + '_trieb', {**fx, tim: drum(tim)}, [(hits(h, 1.2, 3600, .62), -25, .35)], hum=None, loud=-19)


def alle():
    F = k.FORMS[N]; ho = V('horns', -18, .3, .75); h2 = V('horns', -25, -.3, .9); v1 = V('violins', -21, -.4, .8); v2 = V('violins', -27, -.2, .8); ce = V('celli', -24, .2, .6); pos = V('trombones_stac', -26, -.25, .7); tub = V('tuba', -25, 0, .5)
    for s, (tune, high, under, second) in enumerate(((A, A, ROOTS, None), (B, B, UNDER, 1), (A, A, ROOTS, None), (B2, B2, UNDER, 1), (A, AB, ROOTS, None), (None, None, None, None))):
        at = s * 16
        if tune is None: part(ho, at, CALL, 66); part(v1, at, [(2, 6, 69), (8, 4, 74), (12, 3.8, 72)], 64); part(ce, at, [(0, 8, 50), (8, 4, 46), (12, 3.8, 48)], 64); continue
        ln(ho, at, tune, -12, 66); ln(v1, at, high, 12 if tune is A and high is A else 0, 66); part(ce, at, under, 66)
        if second: part(h2, at, [(0, 4, 53), (4, 4, 53), (8, 4, 55), (12, 3.8, 52)], 58)
    for i, c in enumerate(F):
        b = i * 4; r = C[c][0]; v2.n(b, 4, k.TOP[c], 62); tub.n(b, 3.4, low(r), 68)
        for p in (low(r), low(r) + 7): pos.n(b, 1, p, 82); pos.n(b + 2.5, .9, p, 68)
    even(ho, h2, v1, ce)
    finish(N + '_alle', {ho: play(ho, 4300), h2: play(h2, 4000), v1: play(v1, 5000), v2: play(v2, 4000), ce: play(ce, 3600), pos: play(pos, 2800), tub: play(tub, 1600)}, hum=None, loud=-17)


if __name__ == '__main__':
    for name in sys.argv[2:] or ('trieb', 'alle'): o.begin(os.path.join(sys.argv[1], name), 84, 24); o.OUT = o.W; globals()[name]()
