"""Flohmarkt: finger-picked handmade miniature, F major, 96 bpm, form 7+8+10+7+4 = 36 bars"""
import sys
from studio import Song
s = Song(bpm=96, swing=.11, beats=4, seed=11); T = s.track
git = T('gitarre', 24, 74, 50, 45); bass = T('bass', 32, 62, 64, 25)
mar = T('marimba', 12, 100, 78, 45); pno = T('klavier', 0, 100, 42, 50)
kal = T('kalimba', 108, 73, 92, 55, stem='voll'); acc = T('akkordeon', 21, 92, 30, 60, stem='voll'); prc = T('holz', 0, 88, 72, 45, stem='voll', drums=True)
V = {'Bbh': (53,58,61,67), 'FAh': (53,57,60,65), 'F': (53,57,60,64), 'Am': (52,57,60,64), 'Eb': (51,55,58,62), 'D': (50,54,60,64), 'Gm': (50,53,58,62), 'Cs': (48,53,58,62),
     'C': (48,52,58,62), 'F6': (48,53,57,62), 'Bbm': (49,55,58,65), 'FA': (48,53,57,65), 'dim': (50,53,56,59), 'Bb': (50,53,57,62),
     'A': (49,55,57,64), 'Dm': (50,53,57,65), 'DmC': (53,57,62,65), 'Bm': (50,53,57,62), 'Db': (53,56,60,65), 'Cs2': (53,58,62,65), 'C2': (52,58,62,64), 'Eb6': (51,55,60,65)}
B = dict(F=41, Am=40, Eb=39, D=38, Gm=43, Cs=36, C=36, F6=41, Bbm=34, FA=33, Bbh=46, FAh=45, dim=44, Bb=34, A=37, Dm=38, DmC=36, Bm=35, Db=37, Cs2=36, C2=36, Eb6=39)
P = {1: ((0,0),(1,2),(1.5,1),(2.5,3),(3,2)), 2: ((0,0),(.5,2),(1.5,3),(2,1),(3,2),(3.5,1)), 3: ((0,0),(1,(1,2)),(2.5,(2,3))),
     4: ((0,0),(1,1),(1.5,2),(2,3)), 5: ((0,(0,2)),), 6: ((0,0),(1.5,2),(2,1),(3,3)), 7: ((0,0),(1,1),(1.5,2))}
# (chord, picking pattern, bass onsets); two chords in a bar: tuple of names
bars = [('F',1,(0,)),('Am',2,(0,)),('Eb',1,(0,2.5)),('D',7,(0,)),('Gm',2,(0,)),('Cs/C',0,(0,)),('F6',5,(0,)),
        ('F',2,(0,)),('Am',6,(0,)),('Eb',1,(0,)),('D',3,(0,2.5)),('Gm',2,(0,)),('Bbh',6,(0,)),('FAh',4,(0,)),('dim/C',0,(0,2)),
        ('Bb',6,(0,)),('A',3,(0,)),('Dm',2,(0,)),('DmC',4,(0,)),('Bm',1,(0,)),('Bbm',6,(0,)),('FA',3,(0,2.5)),('Db',1,(0,)),('Cs2',4,(0,)),('C2',5,(0,)),
        ('F',6,(0,)),('Am',1,(0,)),('Eb',2,(0,)),('D',7,(0,)),('Gm',1,(0,2.5)),('Cs/C',0,(0,)),('F6',5,(0,)),
        ('F6',2,(0,)),('Eb6',4,(0,)),('F6',3,(0,)),('Cs',4,(0,))]
assert len(bars) == 36
r = s.r
for i, (c, p, bo) in enumerate(bars):
    o = 4 * i; cs = c.split('/')
    if len(cs) == 2:                       # split bar: thumb + two fingers, twice
        for k, n in enumerate(cs):
            v = V[n]; git.note(o+2*k, 1.4, v[0], 62); git.note(o+2*k+.5, 1.2, v[2], 50); git.note(o+2*k+1, .9, v[1 if k else 3], 54)
    else:
        for b, ix in P[p]:
            for q, x in enumerate(ix if isinstance(ix, tuple) else (ix,)):
                git.note(o+b+.03*q, .35 if p == 5 else min(1.8, 4-b), V[c][x], (64 if b == 0 else 52) + r.randint(-4, 4))
    for b in bo:
        n = cs[-1] if (b == 2 and len(cs) == 2) else cs[0]
        bass.note(o+b, .5 if p == 5 else (1.3 if b else 2.1), B[n], 62 if b == 0 else 48)
def mel(t, bar, notes, vel=66):            # bar counted from 1
    for b, d, p, *a in notes: t.note(4*(bar-1)+b, d, p, vel+(a[0] if a else 0))
# motif: three steps up, a hole where the landing should be, then a late chromatic slip onto the target
mel(mar, 1, [(.5,.4,69),(1,.4,72,4),(1.5,.5,74,6),(3.5,.3,68,-8),(4,.8,69,2)])
mel(pno, 4, [(2.5,.4,65,-6),(3,.9,66)], 56)
mel(mar, 7, [(1.5,.3,72),(2,.3,65,-4)], 68)
mel(mar, 8, [(.5,.4,69),(1,.4,72,4),(1.5,.5,74,6),(3.5,.3,68,-8),(4,.8,69,2)], 63)
mel(mar, 10, [(.5,.4,67),(1,.4,70,3),(1.5,.5,74,5),(3.5,.3,65,-8),(4,.8,66,2)], 63)
mel(pno, 13, [(1,.8,70),(2,1.4,67,-2),(4,1.2,69,2)], 58)
# B: the motif turned upside down, on the piano
mel(pno, 16, [(.5,.4,74),(1,.4,72),(1.5,.8,69,-4),(3.5,.3,68,-8),(4,1.2,69)], 58)
mel(pno, 21, [(2,1.7,73),(4,1.4,72),(5.5,1,69,-4)], 56)
mel(pno, 23, [(.5,.4,68),(1,.4,72),(1.5,1.6,75,2)], 58)
mel(mar, 25, [(1.5,.3,67),(2,.3,64,-4)], 66)
# A'': motif enters one beat late
mel(mar, 26, [(1.5,.4,69),(2,.4,72,4),(2.5,.5,74,6),(4.5,.3,68,-8),(5,.8,69,2)], 64)
mel(pno, 29, [(2.5,.4,65,-6),(3,.9,66)], 54)
mel(mar, 32, [(2.5,.3,72),(3,.3,65,-4)], 66)
mel(pno, 34, [(1.5,.4,67),(2,.4,70),(2.5,1,72)], 52)
# --- extra layer: answers sit in the holes
mel(kal, 2, [(2,.8,76),(2.5,.8,72,-4)], 62); mel(kal, 3, [(2,.8,74),(3,.8,70,-4)], 60)
mel(kal, 5, [(1,.8,70),(1.5,.8,74),(3,1,77,-2)], 62); mel(kal, 6, [(2,1,76,-4)], 60)
mel(kal, 9, [(2,.8,76),(3.5,.8,72,-6)], 60); mel(kal, 12, [(1,.8,77),(1.5,.8,74),(3,1,70,-2)], 62)
mel(kal, 15, [(2.5,.8,76),(3,.8,72,-4)], 58)
mel(kal, 18, [(1,.8,77),(2,.8,76),(3,1,74,-2)], 60); mel(kal, 20, [(2,.8,77),(3,.8,74,-4)], 58)
mel(kal, 24, [(2.5,.8,70),(3,.8,77)], 58)
mel(kal, 28, [(1,.8,70),(1.5,.8,74),(3,1,79,-4)], 60); mel(kal, 30, [(1,.8,77),(2.5,.8,74)], 60)
mel(kal, 33, [(1,.8,74),(1.5,.8,72),(3,1,69)], 58); mel(kal, 36, [(2,.8,74),(2.5,.8,70,-4)], 54)
# accordion: guide-tone dyads, breathing, only A' second half, B and the coda
for bar, d, ps in [(12,3.4,(58,65)),(13,3.4,(58,61)),(14,3,(57,60)),(18,3.4,(57,62)),(19,3.4,(57,60)),(20,3.4,(59,62)),(21,3.4,(58,61)),(22,3,(57,60)),
                   (30,3.4,(58,62)),(31,1.8,(58,62)),(34,3,(55,60))]:
    for p in ps: acc.note(4*(bar-1)+.1, d, p, 50)
    for k in range(5): acc.cc(4*(bar-1)+k*d/4, 11, (62,88,96,84,58)[k])
# wood block, sparse and never on every bar
for i in range(36):
    b = i + 1; o = 4*i
    if b in (7, 25, 32): prc.note(o+3, .2, 77, 38); continue
    if b in (6, 15, 24, 31, 34, 36): continue
    prc.note(o+1, .2, 77, 36 + (b % 3)*3)
    if b % 2 == 0: prc.note(o+3, .2, 77, 32)
    if b % 4 == 3: prc.note(o+3.5, .2, 76, 28)
if __name__ == '__main__':
    if 'solo' in sys.argv:
        import numpy as np
        from studio import SF
        for t in s.tr:
            x = s._wav([t], 'flohmarkt-solo', 144, SF[0]); e = np.sqrt((x**2).mean(1)); w = np.sqrt((x[:len(x)//4410*4410]**2).mean(1).reshape(-1,4410).mean(1))
            print(t.name, 'rms %.1f  p95 %.1f dB' % (20*np.log10(np.sqrt((x**2).mean())), 20*np.log10(np.percentile(w,95))))
    elif 'check' in sys.argv:
        N = 'C Db D Eb E F Gb G Ab A Bb B'.split(); nn = lambda p: N[p%12]+str(p//12-1); notes = []
        for t in s.tr:
            if t.drums: continue
            on = {}
            for b, k, m in sorted(t.ev, key=lambda e: (e[0], e[1])):
                if m.type == 'note_on': on.setdefault(m.note, []).append(b)
                elif m.type == 'note_off' and on.get(m.note): notes.append((on[m.note].pop(0), b, m.note, t.name))
        for q in range(144):
            l = [(p, n) for a, e, p, n in notes if a < q+.8 and e > q+.15]
            if q % 4 == 0: print('--', q//4+1, bars[q//4][0])
            cl = {f'{nn(a[0])}({a[1][:3]})/{nn(b[0])}({b[1][:3]})' for a in l for b in l if b[0]-a[0] in (1,13)}
            print('  ', q%4+1, ' '.join(nn(p) for p in sorted({p for p,_ in l})), '   !!'+' '.join(cl) if cl else '')
    else: s.render('flohmarkt', bars=36)
