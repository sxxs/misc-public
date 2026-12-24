"""Gassenhauer: "Ich war's nicht!" (knock knock). C major, 112 bpm, A A' B A'' + minor-mode breather = 40 bars"""
import sys
from studio import Song
s = Song(bpm=112, swing=.14, beats=4, seed=5); T = s.track
# leads have their own tracks, so that their level can be set and measured against the rest
Lg = T('L-gitarre', 24, 120, 60, 40); Lm = T('L-marimba', 12, 104, 70, 42); La = T('L-akkordeon', 21, 127, 56, 50); Lp = T('L-klavier', 0, 110, 60, 45)
bass = T('bass', 32, 66, 64, 20); cp = T('b-klavier', 0, 75, 40, 40); cg = T('b-gitarre', 24, 70, 86, 40); wb = T('klopf', 0, 86, 74, 40, drums=True); kl = T('klopf-ton', 45, 84, 78, 45)
xa = T('x-akkordeon', 21, 102, 34, 60, stem='voll'); xm = T('x-marimba', 12, 90, 92, 50, stem='voll'); xg = T('x-gitarre', 24, 84, 30, 45, stem='voll'); xp = T('x-besen', 0, 84, 80, 35, stem='voll', drums=True)
# theme: (bar 0-7, beat, dur, pitch, accent); beat -.5 = pickup
KNOCK = (0, 1, 4, 5)
A = [(0,-.5,.4,67,-8),(0,0,.95,76,6),(0,1,.35,72,-2), (1,-.5,.4,67,-8),(1,0,.95,74,4),(1,1,.35,71,-3),
     (2,-.5,.4,67,-8),(2,0,.4,72,0),(2,.5,.4,72,-5),(2,1,.4,74,0),(2,1.5,.45,75,-3),(2,2,.9,76,5),(2,3,.8,72,-2), (3,0,.8,69,-2),(3,1,1.3,74,3),
     (4,-.5,.4,67,-8),(4,0,.95,76,6),(4,1,.35,72,-2), (5,-.5,.4,69,-6),(5,0,.95,77,8),(5,1,.35,74,-2),
     (6,0,.4,77,4),(6,.5,.4,76,-3),(6,1,.4,74,-1),(6,1.5,.4,72,-4),(6,2,.9,75,6),(6,3,.4,74,-1),(6,3.5,.4,71,-5), (7,0,.4,72,4)]
A2 = [n for n in A if n[0] != 2] + [(2,-.5,.4,67,-8),(2,0,.4,72,0),(2,.5,.4,72,-5),(2,1,.4,74,0),(2,1.5,.45,75,-3),(2,2,.45,76,5),(2,2.5,.4,74,-4),(2,3,.8,72,-2),
     (8,-.5,.4,67,-8)]
B = [(0,0,.45,69,-4),(0,.5,.45,72,-3),(0,1,.95,77,6),(0,2,.45,76,-1),(0,2.5,1.2,72,-4), (1,0,.45,67,-4),(1,.5,.45,71,-3),(1,1,.95,76,4),(1,2,.45,74,-2),(1,2.5,1.2,71,-5),
     (2,0,.45,65,-4),(2,.5,.45,69,-3),(2,1,.95,74,3),(2,2,.45,72,-2),(2,2.5,1.2,69,-5), (3,0,.4,67,-3),(3,.5,.4,69,-1),(3,1,.4,71,1),(3,1.5,.4,72,2),(3,2,.6,74,5),
     (4,0,.45,69,-4),(4,.5,.45,72,-3),(4,1,.95,77,7),(4,2,.45,76,-1),(4,2.5,1.2,72,-4), (5,0,.45,68,0),(5,.5,.45,71,-1),(5,1,.95,76,6),(5,2,.45,74,-1),(5,2.5,1.2,71,-4),
     (6,0,.45,69,-3),(6,.5,.45,72,-1),(6,1,.95,76,4),(6,2,.45,74,0),(6,2.5,1.2,72,-3), (7,0,.8,71,2)]
def play(t, bar, notes, vel, tr=0):
    for b, q, d, p, a in notes: t.note((4*(bar+b)+q) % 160, d, p+tr, vel+a)
play(Lg, 0, A, 84); play(Lm, 8, A2, 80); play(La, 16, B, 86); play(Lp, 24, A, 76)
for b in range(16, 24): La.cc(4*b, 11, 100); La.cc(4*b+1, 11, 112); La.cc(4*b+2.5, 11, 92)
# breather: the hook tiptoes past in minor, then B's figure turns the light on again
M = [(0,-.5,.4,55,-6),(0,0,.95,63,4),(0,1,.35,60,-2),(1,-.5,.4,55,-6),(1,0,.95,62,3),(1,1,.35,59,-2),(2,-.5,.4,55,-6),(2,0,.4,60,0),(2,.5,.4,60,-4),(2,1,.4,62,0),(2,1.5,.4,63,0),(2,2,.9,65,3),(2,3,.8,63,-2),(3,0,1.4,62,0)]
play(Lm, 32, [n for n in M if n[:2] != (0,-.5)], 84); Lp.note(127.5, .4, 55, 62)
play(Lg, 36, [(0,0,.45,69,-4),(0,.5,.45,72,-3),(0,1,.95,77,4),(0,2,.45,76,-2),(0,2.5,1.2,72,-5),(1,0,.45,68,-2),(1,.5,.45,72,-3),(1,1,.95,77,2),(1,2,.45,75,2),(1,2.5,1.2,72,-5),(2,0,.9,76,0),(2,1,.9,72,-4),(2,2,1.4,69,-4),(3,0,1.2,74,0)], 80)
C = {'C':(55,60,64),'G7':(55,59,65),'Am':(57,60,64),'D7':(57,60,66),'Dm':(57,62,65),'F':(57,60,65),'Ab':(56,60,66),'Em':(55,59,62),'E7':(56,59,62),'Cm':(60,63,67),'Gm':(59,62,65),'AbM':(60,63,68),'Fm':(56,60,62)}
R = {'C':(48,43),'G7':(43,50),'Am':(45,40),'D7':(50,45),'Dm':(50,45),'F':(41,48),'Ab':(44,44),'Em':(40,47),'E7':(40,47),'Cm':(48,43),'Gm':(43,43),'AbM':(44,44),'Fm':(41,48)}
HA = ['C','G7','C Am','D7 G7','C','Dm','F Ab*','C']; HB = ['F','Em','Dm','G7','F','E7','Am D7','G7']
HZ = ['Cm','Gm','AbM','Gm','F','Fm','C Am','D7 G7']
def comp(t, bar, H, vel, theme):
    for i, h in enumerate(H):
        o = 4*(bar+i); hs = h.split()
        if h == 'F Ab*':                                    # punch line: everybody stops, one sly chord
            for k, x in enumerate(C['F']): t.note(o+1+.01*k, .4, x, vel)
            for k, x in enumerate(C['Ab']): t.note(o+2+.015*k, .8, x, vel+7)
            for k, x in enumerate((55,59,65)): t.note(o+3+.01*k, .4, x, vel)
            bass.note(o, .9, 41, 66); bass.note(o+2, .8, 44, 68); bass.note(o+3, .6, 43, 60); continue
        knock = theme and i in KNOCK; last = theme and i == 7
        for q in ((1,) if knock or last else (1, 3)):
            for k, x in enumerate(C[hs[-1] if q == 3 else hs[0]]): t.note(o+q+.01*k, .4, x, vel - (4 if q == 3 else 0) - 2*k)
        bass.note(o, 1.1, R[hs[0]][0], 66)
        if len(hs) == 2: bass.note(o+2, 1, R[hs[1]][0], 60)
        elif not knock and not last and i % 2 == 0: bass.note(o+2, .9, R[h][1], 54)
comp(cp, 0, HA, 50, 1); comp(cg, 8, HA, 62, 1); comp(cg, 16, HB, 53, 0); comp(cg, 24, HA, 62, 1)
comp(cp, 32, HZ[:4], 42, 1); comp(cp, 36, HZ[4:], 46, 0)
def knock(b, v=74, pit=None):                              # the answer that belongs to the tune
    for q, p, dv in ((2, 76, 0), (2.5, 77, -6)):
        wb.note(4*b+q, .2, p, v+dv)
        for x in pit or (): kl.note(4*b+q, .3, x, v-8+dv)
for b, p in ((0,None),(1,None),(4,(60,64)),(5,(62,65))): knock(b, 74, p)
for b, p in ((8,(55,60)),(9,(55,59)),(12,(60,64)),(13,(62,65))): knock(b, 74, p)
for b, p in ((24,(60,64)),(25,(59,65)),(28,(60,64)),(29,(62,65))): knock(b, 76, p)
knock(23, 68); knock(32, 62, (48,)); knock(33, 58, (43,))
for b in (7, 15, 31): kl.note(4*b+1, .3, 55, 62); kl.note(4*b+2, .3, 48, 66); wb.note(4*b+2, .2, 77, 62)
# --- extra layer
def pad(b, d, ps, v=56):
    for p in ps: xa.note(4*b+.05, d, p, v)
    for k in range(5): xa.cc(4*b+k*d/4, 11, (64,92,100,86,56)[k])
for o in (0, 8):
    for b, d, ps in ((2,3.6,(57,64)),(3,1.7,(57,60)),(3.5,1.6,(59,62)),(4,1.6,(55,64)),(5,1.6,(57,65))): pad(o+b, d, ps)
def ln(t, b, L, v):
    for q, d, p in L: t.note(4*b+q, d, p, v)
for o in (0, 8):                                           # little run that hands the tune over
    ln(xm, o+3, [(2,.4,65),(2.5,.4,67),(3,.4,71)], 62); ln(xm, o+7, [(2,.4,67),(2.5,.4,64),(3,.6,60)], 60)
# B: marimba rocks on off-beats
for i, (a, b) in enumerate([(65,60),(64,59),(62,57),(62,59),(65,60),(62,59)]): ln(xm, 16+i, [(1.5,.4,a),(2,.4,b),(3.5,.4,a)], 56)
ln(xm, 22, [(1.5,.4,64),(3,.6,66)], 56)
for i, x in enumerate([(57,65),(55,62),(57,62),None,(57,65),(56,62),(57,64)]):
    if x and i % 2 == 0: ln(xg, 16+i, [(0,1.6,x[0]),(.5,1.2,x[1])], 52)
# A'': second voice below the tune, thirds and sixths
second = {76:72, 74:71, 72:67, 71:67, 67:64, 77:74, 69:65, 75:72}
for b, q, d, p, a in A:
    if b in (0,1,4,5) and q >= 0: xg.note(4*(24+b)+q, d, {5: {77:69, 74:65}}.get(b, second).get(p, p), 64+a)
    if b == 2 and q >= 0: xg.note(4*26+q, d, {72:64, 74:67, 75:66, 76:67}[p] if q < 2 else {76:72, 72:64}[p], 62+a)
pad(26, 3.6, (57,60), 52); pad(27, 1.7, (57,60), 52); pad(27.5, 1.6, (59,62), 52); pad(30, 1.6, (57,60), 54)
for b, ps in ((36,(57,60)),(37,(56,60)),(38,(55,60))): pad(b, 3.5 if b < 38 else 1.8, ps, 52)
for b in range(40):
    if b % 8 in (6, 7) or b in (32, 33, 34, 35, 39): continue
    xp.note(4*b+1, .2, 70, 46); xp.note(4*b+3, .2, 70, 40)
    if b % 2: xp.note(4*b+3.5, .2, 70, 30)
if __name__ == '__main__':
    if 'solo' in sys.argv:
        import numpy as np
        from studio import SF
        ld = [t for t in s.tr if t.name[0] == 'L']; G = {'lead': ld, 'ruhig-rest': [t for t in s.tr if t.stem == 'ruhig' and t not in ld], 'voll': [t for t in s.tr if t.stem == 'voll']}
        for n, tt in G.items():
            x = s._wav(tt, 'gassenhauer-solo', 160, SF[0]); n8 = len(x)//5
            print(f'{n:11}', ' '.join('%6.1f' % (10*np.log10((x[i*n8:(i+1)*n8]**2).mean())) for i in range(5)), 'peak %.1f' % (20*np.log10(np.abs(x).max())))
    elif 'check' in sys.argv:
        N = 'C Db D Eb E F Gb G Ab A Bb B'.split(); nn = lambda p: N[p%12]+str(p//12-1); notes = []
        for t in s.tr:
            if t.drums: continue
            on = {}
            for b, k, m in sorted(t.ev, key=lambda e: (e[0], e[1])):
                if m.type == 'note_on': on.setdefault(m.note, []).append(b)
                elif m.type == 'note_off' and on.get(m.note): notes.append((on[m.note].pop(0), b, m.note, t.name))
        for q in range(320):
            q /= 2; l = [(p, n) for a, e, p, n in notes if a < q+.3 and e > q+.12]
            cl = {f'{nn(a[0])}({a[1]})/{nn(b[0])}({b[1]})' for a in l for b in l if b[0]-a[0] in (1,13)}
            if cl or 'all' in sys.argv: print(int(q//4+1), q%4+1, ' '.join(nn(p) for p in sorted({p for p,_ in l})), '   !!'+' '.join(cl) if cl else '')
    else: s.render('gassenhauer', bars=40, lowpass=7500)
