"""Samtpfoten - chamber miniature for a comic night-time sneak. F major, 100 bpm, 36 bars.
Form: A(1-8) A'(9-16) B(17-24, D minor) A''(25-32) codetta(33-36)."""
import sys
from studio import Song
s = Song(bpm=100, beats=4, seed=7)
bass = s.track('pizz bass', 45, vol=84, pan=58, reverb=35)
pz   = s.track('pizz chords', 45, vol=70, pan=44, reverb=40)
cl   = s.track('clarinet', 71, vol=66, pan=70, reverb=48)
hp   = s.track('harp', 46, vol=72, pan=30, reverb=55)
bn   = s.track('bassoon', 70, vol=62, pan=76, reverb=40)
ce   = s.track('celesta', 8, vol=80, pan=36, reverb=60, stem='voll')
ph   = s.track('pizz high', 45, vol=92, pan=84, reverb=50, stem='voll')
pc   = s.track('percussion', 0, vol=100, pan=64, reverb=45, stem='voll', drums=True)
LOG = []
def n(t, bar, beat, dur, p, vel):
    if t.name == 'harp': dur = min(dur, 4.15 - beat)   # damp at the bar line, no smear into the next harmony
    t.note((bar - 1) * 4 + beat, dur, p, vel); LOG.append(((bar - 1) * 4 + beat, dur, p, t.name))
# voicings (upper pizz, viola/violin II register)
V = dict(F6=[57,60,62], F=[57,60,65], D7=[57,60,62], Gm=[55,58,62], C7=[55,58,64], Db=[56,61,65], Gm7=[58,62,65],
         C7b=[58,60,64], A7=[55,61,64], Dm=[57,62,65], Bb=[58,62,65], G7=[59,62,65], Bbm6=[55,58,61], C9=[58,62,64])
# per bar: bass [(beat,pitch)], chords [(beat,name)]
B = {
 1:([(0,41)],[(1,'F6'),(3,'F6')]),      2:([(0,41),(2,42)],[(1,'F6'),(3,'D7')]),
 3:([(0,43)],[(1,'Gm'),(2,'Gm')]),      4:([(0,48)],[(1,'C7')]),
 5:([(0,41)],[(1,'F'),(3,'F6')]),       6:([(0,37)],[(1,'Db'),(3,'Db')]),
 7:([(2,48)],[(1,'Gm7'),(3,'C7b')]),    8:([(0,41)],[(1,'F')]),
 9:([(0,41)],[(2,'F6')]),               10:([(0,41),(2,42)],[(3,'D7')]),
 11:([(0,43)],[(1,'Gm'),(3,'Gm')]),     12:([(0,48),(3,36)],[(1,'C7'),(2,'C7')]),
 13:([(0,41)],[(1,'F'),(3,'F6')]),      14:([(0,49)],[(1,'Db'),(3,'Db')]),
 15:([(0,43),(2,48)],[(1,'Gm7'),(3,'C7b')]), 16:([(0,45)],[(1,'A7'),(2,'A7')]),
 17:([(0,38)],[(1,'Dm'),(3,'Dm')]),     18:([(0,48)],[(2,'Dm')]),
 19:([(0,46)],[(1,'Bb')]),              20:([(0,45)],[(1,'A7')]),
 21:([(0,38)],[(1,'Dm'),(3,'Dm')]),     22:([(0,43)],[(1,'G7'),(3,'G7')]),
 23:([(0,48)],[(1,'C9')]),              24:([(0,36)],[(0,'C7b')]),
 25:([(0,41)],[(1,'F6'),(3,'F6')]),     26:([(0,41),(2,42)],[(1,'F6'),(3,'D7')]),
 27:([(0,43)],[(1,'Gm'),(2,'Gm')]),     28:([(0,48)],[(1,'C7'),(3,'C7')]),
 29:([(0,41)],[(1,'F'),(3,'F6')]),      30:([(0,37)],[(1,'Db'),(3,'Db')]),
 31:([(2,48)],[(1,'Gm7'),(3,'C7b')]),   32:([(0,41)],[(1,'F')]),
 33:([(0,41)],[]),                      34:([(0,41)],[]),
 35:([(0,41)],[(1,'F'),(2,'F6')]),      36:([(0,36)],[(1,'C7')]),
}
for bar, (bs, ch) in B.items():
    for bt, p in bs: n(bass, bar, bt, .9, p, 66 if bt == 0 else 58)
    for i, (bt, nm) in enumerate(ch):
        for j, p in enumerate(V[nm]): n(pz, bar, bt + j * .012, .45, p, (50 if i == 0 else 43) + (4 if j == 2 else 0))
# clarinet: the tiptoe motif
def motif(bar, o=0, v=0, tail=True):
    n(cl, bar, 1, .3, 69+o, 62+v); n(cl, bar, 1.5, .3, 72+o, 64+v); n(cl, bar, 2, .85, 74+o, 68+v); n(cl, bar, 3.5, .3, 72+o, 58+v)
    n(cl, bar+1, 0, .9, 69+o, 64+v); n(cl, bar+1, 1.5, .3, 72+o, 60+v); n(cl, bar+1, 2, .95, 75+o, 68+v); n(cl, bar+1, 3, .45, 74+o, 60+v)
    if tail: n(cl, bar+2, 0, .4, 70+o, 56+v)
def answer(bar, v=0, cad=False, late=False):
    if late: n(cl, bar, 2, .3, 69, 62+v); n(cl, bar, 2.5, .3, 72, 64+v); n(cl, bar, 3, .8, 74, 66+v)   # enters a beat late
    else: n(cl, bar, 1, .3, 69, 62+v); n(cl, bar, 1.5, .3, 72, 64+v); n(cl, bar, 2, .85, 74, 68+v); n(cl, bar, 3.5, .3, 72, 58+v)
    n(cl, bar+1, 0, .9, 68, 64+v); n(cl, bar+1, 1.5, .3, 70, 60+v); n(cl, bar+1, 2, .5, 73, 66+v)
    if cad:   # wrong-footed cadence: nobody plays the downbeat
        n(cl, bar+2, 1, .3, 70, 60); n(cl, bar+2, 1.5, .3, 69, 60); n(cl, bar+2, 2, .45, 67, 62); n(cl, bar+2, 3, .4, 64, 58); n(cl, bar+3, 0, .6, 65, 62)
motif(1); answer(5)
motif(9, o=-12, v=4); answer(13, v=-3, late=True)
for bar, top in ((17, None), (21, 71)):          # B: low legato line
    n(cl, bar, 0, 1.5, 62, 62); n(cl, bar, 1.5, .5, 64, 58); n(cl, bar, 2, 1.0, 65, 62); n(cl, bar, 3, .9, 69, 64)
    if top is None: n(cl, bar+1, 0, .4, 69, 62); n(cl, bar+1, 1.5, .3, 67, 56); n(cl, bar+1, 2, .45, 65, 58); n(cl, bar+1, 3, .9, 64, 58); n(cl, bar+2, 0, 1.8, 62, 60)
    else: n(cl, bar+1, 0, 1.3, 71, 66); n(cl, bar+1, 1.5, .3, 69, 58); n(cl, bar+1, 2, .45, 67, 60); n(cl, bar+1, 3, .9, 65, 58); n(cl, bar+2, 0, 2.0, 62, 58)
motif(25, v=-2); n(cl, 25, 3, .3, 74, 54)       # small extra step in the reprise
answer(29, cad=True)
# bassoon punch lines (rare)
n(bn, 24, 2, .3, 46, 70); n(bn, 24, 2.5, .3, 43, 70); n(bn, 24, 3, .8, 36, 76)
n(bn, 36, 3, .35, 36, 62)
# harp: winks at phrase ends, arpeggios in the B rests and the codetta
for bt, p, v in ((1.5,67,50),(2,70,52),(2.5,72,54),(3,76,50)): n(hp, 4, bt, 1.2, p, v)
for bt, p, v in ((2,72,52),(2.5,69,50),(3,65,48)): n(hp, 8, bt, 1.5, p, v)
for bt, p, v in ((2.5,76,50),(3,72,48),(3.5,70,46)): n(hp, 12, bt, 1.2, p, v)
for bar, ps in ((19,(58,62,65,70,74)),(20,(57,61,64,67,73)),(33,(53,57,60,65,69,72)),(34,(53,58,61,67,70,73))):
    for i, p in enumerate(ps): n(hp, bar, 1 + i * .5, 2.5, p, 46 + i * 2)
for bt, p, v in ((1.5,67,48),(2,70,50),(2.5,72,52),(3,76,48)): n(hp, 28, bt, 1.2, p, v)
n(hp, 36, 2, 1.5, 64, 46); n(hp, 36, 2.5, 1.5, 70, 46)
# ---- voll: celesta echoes, high pizz glints, woodblock tiptoes
for bar, fig in {3:((1,74),(1.5,79),(2,82)), 11:((1,82),(1.5,79),(2,74)), 12:((1,76),(1.5,79)), 15:((1.5,77),(3.5,76)),
                 16:((1,76),(1.5,73),(2,69)), 19:((3,77),(3.5,74)), 20:((3,76),(3.5,73)), 23:((2,79),(2.5,76),(3,72)),
                 27:((1,74),(1.5,79),(2,82)), 32:((1,77),(1.5,81)), 33:((3,81),), 34:((3,82),), 35:((1,81),(2,84))}.items():
    for bt, p in fig: n(ce, bar, bt, .8, p, 50)
for bar in (5, 13, 14, 21, 22, 25, 29, 30):
    for i, (bt, nm) in enumerate(B[bar][1]):
        for p in V[nm][1:]: n(ph, bar, bt, .4, p + 12, 44 - 4 * i)
for bar in (3, 7, 11, 15, 19, 27, 31, 35):
    n(pc, bar, 2.5, .2, 77, 34); n(pc, bar, 3, .2, 76, 40)
for bar in (4, 20, 28): n(pc, bar, 3.5, .2, 77, 30)
for bar in (17, 33): n(pc, bar, 0, 1, 81, 30)

if 'check' in sys.argv:
    N = 'C Db D Eb E F Gb G Ab A Bb B'.split(); nm = lambda p: N[p % 12] + str(p // 12 - 1)
    for bar in range(1, 37):
        row = []
        for h in range(8):
            t0 = (bar - 1) * 4 + h * .5; snd = sorted({(p, tr[:2]) for b, d, p, tr in LOG if b < t0 + .45 and b + max(d, .4) > t0 + .05})
            row.append(' '.join(nm(p) + '.' + tr for p, tr in snd) or '-')
        print(bar, ' | '.join(row))
elif 'solo' in sys.argv:
    import numpy as np
    from studio import SF
    for t in s.tr:
        x = s._wav([t], '_samtpfoten_solo', 144, SF[0]); bar = len(x) // 36
        r = [np.sqrt((x[i*bar:(i+1)*bar]**2).mean()) for i in range(36)]; act = [v for v in r if v > 1e-4]
        print('%-12s rms active bars %.1f dB, peak %.1f dB, loudest bar %d' % (t.name, 20*np.log10(np.mean(act)), 20*np.log10(abs(x).max()), int(np.argmax(r))+1))
else:
    s.render('samtpfoten', bars=36)
