"""Rotphase: own laid-back off-beat piece for the jam by day. G minor, 90 bpm, 36 bars: A | A | B | A with B's figure | breather. The tune keeps waiting on the wrong beat."""
from studio import Song; from werk import *
s=Song(bpm=90,swing=.16,beats=4,seed=22); T=s.track
fg=T('L-fagott',70,96,50,35); pz=T('L-pizz',45,127,50,35); cl=T('L-klarinette',71,78,78,42); ng=T('L-gitarre',24,127,60,40); vb=T('L-vibraphon',11,122,74,45)
ba=T('e-bass',33,76,64,15); sk=T('skank',26,74,92,35); rh=T('rhodes',4,58,38,40,20); rim=T('rim',0,76,70,30,drums=True)
kit=T('v-kit',0,122,64,30,stem='voll',drums=True); tp=T('v-jazzgitarre',26,80,96,50,stem='voll'); ce=T('v-cello',42,70,40,50,stem='voll'); mr=T('v-marimba',12,104,30,40,stem='voll')
A=['D5:.5! r:.5 D5:.5 Bb4:.5 r:.5 G4:1 r:.5','Eb5:.5! r:.5 Eb5:.5 C5:.5 r:.5 G4:1 r:.5','D5:.5! r:.5 D5:.5 C5:.5 Bb4:.5 A4:.5 G4:1','A4:1.5! r:1 D4:.5 F#4:.5 A4:.5',
   'D5:.5! r:.5 D5:.5 Bb4:.5 r:.5 G4:1 r:.5','G5:.5! r:.5 G5:.5 Eb5:.5 r:.5 Bb4:1 r:.5','Eb5:.5 D5:.5 C5:.5 Bb4:.5 A4:1! F#4:1','r:1.5 G4:.5! r:2']
B=['F4:.5 Bb4:.5 D5:1.5! C5:.5 Bb4:1','A4:.5 C5:.5 F5:1.5! Eb5:.5 C5:1','G4:.5 Bb4:.5 Eb5:1.5! D5:.5 C5:1','D5:2.5! r:1.5','Bb4:.5 D5:.5 G5:1.5! F5:.5 D5:1','Eb5:1.5! D5:.5 C5:1 Bb4:1','A4:1 Bb4:1 A4:1 F#4:1','A4:2! r:2']
def line(t,o,L,v,sh=0,leg=.85):
    for i,x in enumerate(L): seq(t,4*(o+i),x,v,sh,leg)
line(fg,0,A,86,-12); line(pz,0,A,72,-12); line(cl,8,A,80); line(ng,16,B[:4],88); line(vb,20,B[4:],88)
line(cl,24,A,82); line(fg,24,A,72,-12)
CH={'Gm':(55,58,62),'Cm':(55,60,63),'D7':(54,60,62),'Eb':(55,58,63),'Bb':(53,58,62),'F':(53,57,60)}
RT={'Gm':43,'Cm':36,'D7':38,'Eb':39,'Bb':46,'F':41}
PA=['Gm','Cm','Gm','D7','Gm','Eb','Cm D7','Gm']; PB=['Bb','F','Eb','D7','Gm','Cm','D7','D7']; prog=PA+PA+PB+PA+['Gm','Cm','Gm','D7']
for i,h in enumerate(prog):
    o=4*i; a,c=(h.split()*2)[:2]; stop=i in (7,15,31)
    if stop: ba.note(o,.5,43,86); rim.note(o+1.5,.1,76,66); rim.note(o+3,.1,77,48); continue     # late last note, everybody already stopped
    ba.note(o,.9,RT[a],90); ba.note(o+(2 if a!=c else 2.5),.6,RT[c],74)
    if i%2==0: ba.note(o+3.5,.3,RT[c]+(7 if RT[c]<42 else -5),60)
    for q in range(4):
        for k,x in enumerate(CH[a if q<2 else c]): sk.note(o+q+.5+.006*k,.13,x+(12 if k==0 else 0),62 if q%2 else 54)
    for x in CH[a]: rh.note(o,1.7,x,44)
    if a!=c:
        for x in CH[c]: rh.note(o+2,1.7,x,44)
    rim.note(o+2,.1,37,56)
    if i%4==3: rim.note(o+3.5,.1,76,44)
seq(pz,128,'D4:.5! r:.5 D4:.5 Bb3:.5 r:.5 G3:1 r:.5 r:4 D4:.5! r:.5 D4:.5 Bb3:.5 r:.5 G3:1 r:.5',80,0,.7); seq(vb,132,'Eb4:.5 r:.5 Eb4:.5 C4:.5 r:.5 G4:1 r:.5',72); seq(ng,140,'A4:1.5 r:1 D4:.5 F#4:.5 A4:.5',76)
for i in range(34):
    o=4*i
    if i in (7,15,31): kit.note(o,.2,36,78); continue
    kit.note(o+2,.2,36,82); kit.note(o+2,.2,38,40)
    if i%2: kit.note(o+3.5,.2,36,46)
    for k in range(8): kit.note(o+k/2,.1,42,26 if k%2==0 else 42)
    if i in (6,14,23,30): kit.note(o+3,.1,38,46); kit.note(o+3.5,.1,38,54)
for i in (8,12): seq(tp,4*i+2.5,'r:.5 D4:.5 r:.5',66)
seq(tp,4*11,'r:1.5 F#4:.5 A4:.5 C5:.5 r:1',62)
seq(tp,4*19,'r:2.5 A4:.5 C5:.5 D5:.5',62); seq(tp,4*23,'r:2 A4:.5 r:.5 A4:.5 F#4:.5',62)
BU=['Bb3:.5 D4:.5 G4:1.5! F4:.5 D4:1','C4:.5 Eb4:.5 G4:1.5! F4:.5 Eb4:1','Bb3:.5 D4:.5 G4:1.5! F4:.5 D4:1','F#4:2.5! r:1.5','Bb3:.5 D4:.5 G4:1.5! F4:.5 D4:1','Bb3:.5 Eb4:.5 G4:1.5! F4:.5 Eb4:1','C4:2 F#4:2','r:1.5 G4:.5! r:2']
line(vb,24,BU,44); line(tp,24,BU,50)
for i in range(16,24):
    for k,q in enumerate((0,1,1.5,2.5,3)): mr.note(4*i+q,.3,CH[prog[i]][(k*2)%3]+12,50)
for i,p in list(enumerate((58,57,58,57,58,60,57,57),16))+list(enumerate((50,51,50,48,50,51),24)): ce.note(4*i,3.6,p,58)
n=umbau(s,[(0,8,1,.5),(8,8,1,1),(0,4,0,.5),(16,8,1,.5),(24,8,1,1),(32,4,1,0)])
fertig(s,'rotphase',n,lowpass=9000)
