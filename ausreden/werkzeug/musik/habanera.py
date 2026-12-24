"""Habanera, after Bizet (Carmen, 1875, public domain), own arrangement with an own D major middle part. D minor, 2/4, 56 bars.
Theme notation below was written from memory; only the opening 'r4 d8 cis | (3 c c c) b8 bes8' was confirmed by a published engraving."""
import sys
from studio import Song
s = Song(bpm=84, beats=2, seed=5); T = s.track
bas = T('bass', 32, 66, 60, 25); gui = T('guitar', 24, 60, 46, 45)
cla = T('clarinet', 71, 90, 72, 50); tru = T('muted-tp', 59, 90, 54, 55); vib = T('vibes', 11, 112, 78, 60)
piz = T('pizz', 45, 122, 52, 50); mar = T('marimba', 12, 94, 56, 50)
cel = T('celesta', 8, 74, 96, 60, stem='voll'); vc = T('cello', 42, 58, 36, 60, stem='voll')
cas = T('castanets', 48, 82, 84, 50, stem='voll', drums=True)
D5,Cs5,C5,B4,Bb4,A4,Ab4,G4,F4,E4,D4 = 74,73,72,71,70,69,68,67,65,64,62
t=1/3
TH=[(1,.5,D5,6),(1.5,.5,Cs5,2), (2,t,C5,0),(2+t,t,C5,-6),(2+2*t,t,C5,-4),(3,.5,B4,4),(3.5,.5,Bb4,2),(4,.45,A4,6),(4.5,.35,A4,-8),
    (5,.5,A4,2),(5.5,.5,Ab4,0), (6,t,G4,2),(6+t,t,F4,-6),(6+2*t,t,G4,-2),(7,.5,Bb4,8),(7.5,.5,A4,2),(8,.8,G4,0),
    (9,.5,G4,2),(9.5,.5,F4,0), (10,t,E4,2),(10+t,t,E4,-6),(10+2*t,t,E4,-4),(11,.5,F4,2),(11.5,.5,G4,4),(12,.45,A4,6),(12.5,.35,A4,-8),
    (13,.5,A4,2),(13.5,.5,G4,0), (14,t,F4,2),(14+t,t,E4,-6),(14+2*t,t,F4,-2),(15,.5,G4,4),(15.5,.5,E4,0),(16,.7,D4,2)]
def tune(tr,o,ev,vel,shift=0,short=1):
    for b,d,p,a in ev: tr.note(o+b,d*.92*short,p+shift,vel+a)
FS,E5,G5=78,76,79
OWN=[(0,.7,FS,6),(.75,.25,E5,-8),(1,.5,D5,2),(1.5,.4,A4,-4),(2,1.1,B4,4),(3.5,.4,Cs5,-4),
     (4,t,D5,2),(4+t,t,Cs5,-6),(4+2*t,t,D5,-2),(5,.5,FS,6),(5.5,.4,D5,-2),(6,1.2,E5,2),
     (8,.7,G5,6),(8.75,.25,FS,-8),(9,.5,E5,2),(9.5,.4,B4,-4),(10,1.1,Cs5,4),(11.5,.4,D5,-4),
     (12,t,E5,2),(12+t,t,D5,-6),(12+2*t,t,E5,-2),(13,.5,G5,6),(13.5,.4,E5,0),(14,1.2,FS,2),
     (16,.7,FS,6),(16.75,.25,E5,-8),(17,.5,D5,2),(17.5,.4,A4,-4),(18,1.1,B4,4),(19.5,.4,Cs5,-4),
     (20,t,D5,2),(20+t,t,Cs5,-6),(20+2*t,t,D5,-2),(21,.5,77,8),(21.5,.4,D5,-2),(22,1.4,A4,0),
     (24,.7,A4,2),(24.75,.25,B4,-8),(25,.5,Cs5,0),(25.5,.4,D5,2),(26,.8,E5,6),
     (28,.5,77,6),(28.5,.5,E5,0),(29,.5,Cs5,0),(30,.6,A4,-4)]
# chord: bass root, bass fifth, dyad for beat 2, inner note for the last eighth
K=dict(Dm=(38,45,(57,65),57),Gm=(38,43,(58,62),55),A7=(45,40,(55,61),57),Bo=(35,41,(57,62),53),Bb=(34,41,(57,62),53),Eb=(39,46,(58,62),55),
       D=(38,45,(57,66),57),G=(43,38,(59,62),55),Bm=(47,42,(57,62),54),Em=(40,47,(59,62),55),Dm7=(38,45,(57,60),53),A7b=(45,40,(55,61),52))
A1='Dm Dm Dm Gm Gm A7 Dm A7'.split(); A3='Dm Bo Bb Eb Eb A7 Dm A7'.split()
BB='D G Bm A7 Em A7 A7 D D G Bb Bb A7 A7 A7b A7'.split()
PROG=['Dm','Dm']+A1+['Dm']+A1[1:]+['Dm','A7']+BB+A3+['Dm']+A1[1:6]+['Bb','Dm','A7','Dm','Dm','Dm']
assert len(PROG)==56,len(PROG)
STOP={50,51}                                  # the band holds its breath in the last theme
for b,c in enumerate(PROG):
    r,f,dy,l=K[c]; o=2*b
    if b==50: bas.note(o,.6,r,52); continue   # 'Bb' : surprise, everything stops
    if b==51: continue
    bas.note(o,.65,r,56)
    if b%4!=3: bas.note(o+.75,.22,f,42)
    for i,p in enumerate(dy): gui.note(o+1+i*.015,.42,p,52-3*i)
    gui.note(o+1.5,.4,l,44)
tune(cla,4,TH,66)
tune(tru,20,TH,64)
tune(vib,40,OWN,66)
tune(piz,72,TH,72,0,.7); tune(mar,72,TH,60,0,.7)
# last time: the tune stops before the end and finishes much too late
tune(cla,88,[e for e in TH if e[0]<11.9],66)
cla.note(100,.45,A4,72); cla.note(100.5,.3,A4,56)
for b,d,q,v in [(103,.5,A4,60),(103.5,.5,G4,58),(104,t,F4,60),(104+t,t,E4,54),(104+2*t,t,F4,58),(105,.5,G4,62),(105.5,.45,E4,58)]: cla.note(b,d*.92,q,v)
cla.note(106,.8,D4,62); vib.note(107,.35,D5,50); vib.note(107.5,.35,Cs5,46)      # and starts again ... no, it was only a joke
# --- extra layer: celesta answers in the gaps, cello sings slowly against the tune, castanets
def ln(tr,ev,v):
    for b,d,q in ev: tr.note(b,d,q,v)
ln(cel,[(12.8,.3,79),(13.3,.3,82)][:0]+[(20.5,.3,81),(28.5,.3,82),(36.5,.3,81),(37,.3,86),(38,.3,85),(38.5,.3,81),
    (42.8,.3,83),(43.1,.3,86),(46.8,.3,81),(50.8,.3,81),(54.8,.3,81),(58.8,.3,83),(59.1,.3,86),(62.6,.3,81),(63.1,.3,86),(70.8,.3,81),
    (80.5,.3,79),(80.8,.3,82),(101,.3,82),(101.5,.3,81),(106.8,.3,86)],50)
ln(vc,[(20,1.9,57),(22,1.9,57),(24,1.9,57),(26,1.9,58),(28,1.9,58),(30,1.9,57),(32,1.9,57),(34,1.9,55),(36,1.9,53),
    (72,1.9,53),(74,1.9,53),(76,1.9,50),(78,1.9,55),(80,1.9,55),(82,1.9,49),(84,1.9,53),(86,1.9,49),
    (88,1.9,50),(90,1.9,53),(92,1.9,53),(94,1.9,55),(96,1.9,55),(98,1.9,57),(100,.9,53),(104,1.9,49),(106,2.5,50)],50)
ln(vc,[(40+2*i,1.9,q) for i,q in enumerate([54,55,54,55,55,55,55,54,54,55,53,53,55,55,52,49])],44)
for b in range(2,54):
    if b in (18,19,50,51,52) or b%4==1: continue
    cas.note(2*b+.75,.1,85,30); cas.note(2*b+1,.1,85,38)
    if b%4==0: cas.note(2*b+1.5,.1,85,28)
if 'check' in sys.argv:
    N='C C# D Eb E F F# G G# A Bb B'.split(); nm=lambda n:N[n%12]+str(n//12-1); ns=[]
    for name,o,ev in (('THEME',0,TH),('OWN',0,OWN)):
        print(name); print(' '.join(('| ' if (abs(b%2)<.01) else '')+nm(q)+f'({d:.2f})' for b,d,q,a in ev))
    LE=('clarinet','muted-tp','vibes','pizz','marimba')
    for x in s.tr:
        if x.drums: continue
        on={}
        for b,o,e in sorted(x.ev,key=lambda v:(v[0],v[1])):
            if e.type=='note_on':
                if on.get(e.note): print('OVERLAP',x.name,b,nm(e.note))
                on.setdefault(e.note,[]).append(b)
            elif on.get(e.note): ns.append((on[e.note].pop(0),b,e.note,x.name))
    for i,a in enumerate(ns):
        for c in ns[i+1:]:
            ov=min(a[1],c[1])-max(a[0],c[0]); d=abs(a[2]-c[2])
            if ov>.2 and d in (1,11,13,23,25): 
                lo,hi=sorted((a,c),key=lambda v:v[2]); print('bar %d beat %.2f  %s %s / %s %s  %d semis for %.2f'%(max(a[0],c[0])//2+1,max(a[0],c[0])%2,nm(lo[2]),lo[3],nm(hi[2]),hi[3],d,ov))
else:
    s.render('habanera',bars=56)
