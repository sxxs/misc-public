"""Der Schleicher - original sneaking tune. G major (B in E minor), 112 bpm, 36 bars = 77 s.
Form: A clarinet (1-8), A' muted trumpet (9-16), B bassoon (17-24), A'' clarinet + trumpet peeks (25-32), breather pizzicato (33-36)."""
import sys
from studio import Song
s = Song(bpm=112, beats=4, seed=11)
bass = s.track('pizz bass', 45, vol=83, pan=60, reverb=30)
pz   = s.track('pizz chords', 45, vol=67, pan=42, reverb=38)
cl   = s.track('clarinet', 71, vol=70, pan=68, reverb=45)
tp   = s.track('muted trumpet', 59, vol=62, pan=56, reverb=50)
bn   = s.track('bassoon', 70, vol=67, pan=72, reverb=40)
ph   = s.track('pizz lead', 45, vol=92, pan=50, reverb=45)
mb   = s.track('marimba', 12, vol=70, pan=30, reverb=50, stem='voll')
bc   = s.track('bassoon counter', 70, vol=40, pan=80, reverb=45, stem='voll')
pc   = s.track('percussion', 0, vol=110, pan=64, reverb=40, stem='voll', drums=True)
LEAD = ('clarinet', 'muted trumpet', 'bassoon', 'pizz lead')
LOG = []
def n(t, bar, beat, dur, p, vel):
    t.note((bar - 1) * 4 + beat, dur, p, vel); LOG.append(((bar - 1) * 4 + beat, dur, p, t.name))
def play(t, bar, fig, v=0, o=0):
    for bt, d, p, vel in fig: n(t, bar, bt, d, p + o, vel + v)
# ---- the hook: tip-tip, held breath, PEEK (syncopated leap of a sixth), da-dum
h1 = [(0,.28,67,76),(.5,.28,67,78),(1.5,1.4,76,92),(3,.4,74,78),(3.5,.4,71,72)]
h2 = [(0,.28,69,76),(.5,.28,69,78),(1.5,1.4,78,94),(3,.4,76,78),(3.5,.45,74,74)]
h4 = [(0,.28,72,78),(.5,.28,72,80),(1.5,1.0,75,96),(3,.5,74,80)]            # punch line: E flat over C minor, then silence
h6 = [(0,.28,72,78),(.5,.28,72,80),(1.5,1.4,79,96),(3,.4,78,80),(3.5,.45,76,76)]
h7 = [(0,.9,74,84),(1,.45,71,76),(1.5,.45,67,74),(2,.9,69,80),(3,.5,66,72)]
h8 = [(0,1.2,67,80)]
h15 = [(0,.9,74,84),(1,.45,71,76),(1.5,.45,67,74),(2,.9,69,80),(3,.9,71,80)]
h16 = [(0,1.0,71,82),(1.5,1.3,69,74)]
A = [h1, h2, h1, h4, h1, h6, h7, h8]
for i, f in enumerate(A): play(cl, 1 + i, f)
for i, f in enumerate(A[:6] + [h15, h16]): play(tp, 9 + i, f, v=-4)
for i, f in enumerate(A): play(cl, 25 + i, f, v=-2)
for i, f in enumerate(A[:6]): play(tp, 25 + i, [f[2]], v=-14)                  # trumpet joins only on the peeks
# pizzicato doubles the tip-tips in A', and carries the breather alone
for b in range(9, 15): play(ph, b, A[b - 9][:2], v=-12)
play(ph, 33, h1[:2], v=-6); n(ph, 33, 3, .3, 62, 60); n(ph, 33, 3.5, .3, 62, 62)
play(ph, 34, h1[:2], v=-8); n(ph, 34, 3, .3, 62, 60); n(ph, 34, 3.5, .3, 64, 62)
play(ph, 35, [(0,.28,72,72),(.5,.28,72,74),(1.5,.5,75,82)]); n(ph, 36, 0, .4, 74, 70); n(ph, 36, 1, .4, 66, 62)
# ---- B theme (bassoon, E minor): bom bom ba-ba
def bb(a, b, c, v=0): return [(0,.6,a,84+v),(1,.6,b,86+v),(2,.28,c,82+v),(2.5,.35,c,86+v)]
Bt = [bb(52,55,59), bb(57,60,64), [(0,.4,62,84),(.5,.4,60,78),(1,.7,57,82),(2,.7,54,80),(3,.7,50,82)], [(0,1.8,55,84)],
      bb(52,55,59,2), bb(57,60,64,2), bb(64,61,57,2), [(0,.7,62,84),(1,.7,60,80),(2,.8,57,78)]]
for i, f in enumerate(Bt): play(bn, 17 + i, f)
n(ph, 20, 2.5, .28, 74, 62); n(ph, 20, 3, .28, 74, 64)                         # the tip-tip looks round the corner
# ---- accompaniment: bass on 1 and 3, chords on 2 and 4
V = dict(G=[55,59,62], D7=[54,57,60], Cm=[55,60,63], C=[55,60,64], Em=[55,59,64], Am=[57,60,64], B7=[57,59,63], A7=[55,61,64])
H = {1:[(43,'G'),(38,'G')], 2:[(50,'D7'),(45,'D7')], 3:[(43,'G'),(38,'G')], 4:[(48,'Cm'),None,None,(50,'D7')],
     5:[(43,'G'),(38,'G')], 6:[(48,'C'),(43,'C')], 7:[(50,'G'),(45,'D7')], 8:[(43,'G'),(50,'D7')],
     15:[(50,'G'),(48,'Am')], 16:[(47,'B7'),(42,'B7')],
     17:[(40,'Em'),(47,'Em')], 18:[(45,'Am'),(40,'Am')], 19:[(50,'D7'),(45,'D7')], 20:[(43,'G'),(38,'G')],
     21:[(40,'Em'),(47,'Em')], 22:[(45,'Am'),(40,'Am')], 23:[(45,'A7'),(40,'A7')], 24:[(50,'D7'),(38,None)],
     33:[(43,'G'),(38,None)], 34:[(43,'G'),(38,None)], 35:[(48,'Cm'),None,None,None], 36:[(50,'D7'),None,None,None]}
for b in range(9, 15): H[b] = H[b - 8]
for b in range(25, 33): H[b] = H[b - 24]
for bar, h in H.items():
    up = 12 if 17 <= bar <= 24 else 0              # in B the chords move above the bassoon
    slots = h if len(h) == 4 else [h[0], (None, h[0][1]), h[1], (None, h[1][1])]
    if len(h) == 2: slots = [(h[0][0], None), (None, h[0][1]), (h[1][0], None), (None, h[1][1])]
    for bt, sl in enumerate(slots):
        if not sl: continue
        bp, ch = sl
        if bp: n(bass, bar, bt, .8, bp, 68 if bt == 0 else 60)
        if ch and (len(h) == 2 and bt in (1, 3) or len(h) == 4):
            soft = (bar % 8 in (3, 5)) and bt == 3   # thin out a little
            for j, p in enumerate(V[ch]): n(pz, bar, bt + j * .01, .4, p + up, (50 if bt == 1 else 44) - (8 if soft else 0))
# ---- voll: marimba answers in the gaps, bassoon guide tones in A'', a little percussion
for bar, fig in {2:[(2.5,62),(3,66)], 8:[(2,62),(2.5,66),(3,69),(3.5,72)], 10:[(2.5,62),(3,66)], 12:[(2,67),(2.5,63)], 16:[(3,66),(3.5,63)],
                 20:[(1,67),(1.5,71)], 24:[(3,66),(3.5,69)], 28:[(2,67),(2.5,63)], 32:[(2,62),(2.5,66),(3,69),(3.5,72)], 36:[(2,62),(2.5,66),(3,69)]}.items():
    for bt, p in fig: n(mb, bar, bt, .5, p, 62)
for bar, ps in zip(range(25, 33), ([59],[60],[59],[60,None,None,57],[59],[60],[59,57],[55])):
    if len(ps) == 1: n(bc, bar, 0, 1.8 if bar == 32 else 3.4, ps[0], 56)
    elif len(ps) == 2: n(bc, bar, 0, 1.8, ps[0], 56); n(bc, bar, 2, 1.8, ps[1], 54)
    else: n(bc, bar, 0, 1.6, ps[0], 56); n(bc, bar, 3, .8, ps[3], 54)
for bar in list(range(9, 33)):
    if bar % 8 == 4: n(pc, bar, 1, .2, 42, 34); continue        # percussion holds its breath with the punch line
    for bt in (1, 3): n(pc, bar, bt, .2, 42, 36 if bt == 1 else 30)
    if bar >= 17 and bar % 2 == 0: n(pc, bar, 3.5, .2, 42, 24)
for bar in (33, 34, 35): n(pc, bar, 2, .2, 77, 40); n(pc, bar, 2.5, .2, 76, 44)

if 'check' in sys.argv:
    N = 'C Db D Eb E F Gb G Ab A Bb B'.split(); nm = lambda p: N[p % 12] + str(p // 12 - 1)
    for bar in range(1, 37):
        row = []
        for h in range(8):
            t0 = (bar - 1) * 4 + h * .5; snd = sorted({(p, tr[:2] + tr[-2:]) for b, d, p, tr in LOG if b < t0 + .45 and b + max(d, .4) > t0 + .05})
            row.append(' '.join(nm(p) + ('*' if tr[:2] + '' in ('cl','mu','ba') and 'er' not in tr[2:] or tr == 'piad' else '') for p, tr in snd) or '-')
        print(bar, ' | '.join(row))
elif 'solo' in sys.argv:
    import numpy as np
    from studio import SF
    r = {}
    for k, f in (('lead', lambda t: t.name in LEAD), ('rest ruhig', lambda t: t.name not in LEAD and t.stem == 'ruhig'), ('voll', lambda t: t.stem == 'voll')):
        x = s._wav([t for t in s.tr if f(t)], '_schleicher_solo', 144, SF[0]).mean(1); bar = len(x) // 36
        r[k] = [10 * np.log10((x[i*bar:(i+1)*bar]**2).mean() + 1e-12) for i in range(36)]; print('%-10s' % k, ' '.join('%.0f' % v for v in r[k]))
else:
    s.render('schleicher', bars=36)
