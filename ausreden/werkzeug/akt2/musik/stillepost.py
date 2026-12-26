"""Stille Post: own quick piece. D minor, 118 bpm. A whispered figure is handed from instrument to instrument and arrives wrong: the last note is E flat. B states the wrong message with full conviction, then A and B together."""
from studio import Song; from werk import *
s=Song(bpm=118,swing=.08,beats=4,seed=24); T=s.track
pz=T('L-pizz',45,127,34,35); cl=T('L-klarinette',71,98,52,40); tp=T('L-jazzgitarre',26,82,78,42); fg=T('L-fagott',70,106,94,38); mr=T('L-marimba',12,122,64,40)
ba=T('e-bass',33,80,64,15); gt=T('muted-git',28,72,90,25); rh=T('rhodes',4,64,42,40,20); rim=T('rim',0,76,70,30,drums=True)
kit=T('v-kit',0,116,64,28,stem='voll',drums=True); ce=T('v-cello',42,84,44,45,stem='voll'); m2=T('v-marimba',12,96,30,40,stem='voll'); r2=T('v-rhodes',4,70,96,40,30,stem='voll')
A=['A4:.25 A4:.25 A4:.5! Bb4:.5 A4:.5 F4:.5 D4:.5 r:1','A4:.25 A4:.25 A4:.5! C5:.5 A4:.5 G4:.5 F4:.5 r:1','Bb4:.25 Bb4:.25 Bb4:.5! D5:.5 C5:.5 Bb4:.5 G4:.5 r:1','A4:.25 A4:.25 A4:.5! C#5:.5 Bb4:.5 A4:.5 G4:.5 r:1',
   'A4:.25 A4:.25 A4:.5! D5:.5 C5:.5 A4:.5 F4:.5 D4:.5 F4:.5','Bb4:.5 D5:.5 F5:1! D5:.5 Bb4:.5 r:1','G4:.5 Bb4:.5 D5:.5! Bb4:.5 C#5:.5! A4:.5 G4:.5 E4:.5','D4:.5!']
B=['C5:1 A4:.5 C5:1.5! A4:1','Bb4:1 G4:.5 Bb4:1.5! G4:1','A4:1 F4:.5 D5:1.5! A4:1','Bb4:2.5! r:1.5','C5:1 A4:.5 F5:1.5! C5:1','E5:1 C5:.5 G4:1.5! C5:1','Bb4:1 D5:.5 G5:1.5! D5:1','C#5:2! r:2']
def kette(o,wer,v,sh):
    for i,x in enumerate(A): t=wer[i]; seq(t,4*(o+i),x,v,sh.get(t,0),.72)
    seq(fg,4*(o+7),'r:2 Eb3:.6!',v+6)                                   # arrives wrong
kette(0,[pz,cl,tp,fg,pz,cl,mr,mr],82,{fg:-12}); kette(8,[mr,pz,cl,tp,mr,tp,cl,cl],82,{})
for i,x in enumerate(B): seq(cl if i<4 else tp,4*(16+i),x,78)
kette(24,[pz,mr,tp,cl,pz,tp,cl,cl],84,{})
U=['F3:1 D3:.5 A3:1.5! F3:1','F3:1 D3:.5 A3:1.5! F3:1','G3:1 Bb3:.5 D4:1.5! Bb3:1','E3:1 G3:.5 C#4:1.5! A3:1','F3:1 D3:.5 A3:1.5! F3:1','D3:1 F3:.5 Bb3:1.5! F3:1','G3:2 A3:2','D3:.5!']
for i,x in enumerate(U): seq(fg,4*(24+i),x,72); seq(ce,4*(24+i),x,78)
seq(pz,128,A[0],78,0,.7); seq(mr,132,A[1],74,0,.7); seq(fg,136,A[2],74,-12,.7); seq(pz,140,A[3],70,0,.7)
CH={'Dm':(57,62,65),'Gm':(55,58,62),'A7':(55,57,61),'Bb':(53,58,62),'F':(57,60,65),'C':(55,60,64)}; RT={'Dm':38,'Gm':43,'A7':45,'Bb':46,'F':41,'C':36}
PA=['Dm','Dm','Gm','A7','Dm','Bb','Gm A7','Dm']; PB=['F','C','Dm','Bb','F','C','Gm','A7']; prog=PA+PA+PB+PA+['Dm','Dm','Gm','A7']
for i,h in enumerate(prog):
    o=4*i; a,c=(h.split()*2)[:2]
    if i in (7,15,31): ba.note(o,.4,38,88); [rh.note(o,.35,x,70) for x in CH['Dm']]; rim.note(o+3,.1,76,58); rim.note(o+3.5,.1,77,50); continue
    ba.note(o,.5,RT[a],88); ba.note(o+2,.5,RT[c] if a!=c else RT[a]+(7 if RT[a]<42 else -5),72)
    for q in (.5,1.5,2.5,3.5):
        for x in CH[a if q<2 else c][1:]: gt.note(o+q,.09,x,58 if q in(1.5,3.5) else 46)
    for x in CH[a]: rh.note(o+1.5,.3,x,42)
    rim.note(o+1,.1,37,42); rim.note(o+3,.1,37,46)
for i in range(32):
    o=4*i
    if i in (7,15,31): kit.note(o,.2,36,80); continue
    kit.note(o,.2,36,70); kit.note(o+2,.2,36,54); [kit.note(o+q,.1,38,42) for q in (1,3)]
    for k in range(16): kit.note(o+k/4,.08,42,(38,18,28,20)[k%4])
    if i%8==6: [kit.note(o+3+k/4,.1,38,30+9*k) for k in range(4)]
for i in range(16,24):
    c=CH[prog[i]]; [m2.note(4*i+q,.25,c[k%3]+12,48) for k,q in enumerate((.5,1,2.5,3))]
for i,p in enumerate((53,55,53,53,53,52,50,49)): ce.note(4*(16+i),3.6,p,60)
for i in (8,10,12): seq(r2,4*i+3,'A4:.25 A4:.25 D5:.4',50)
seq(r2,4*19+2.5,'A4:.25 A4:.25 Bb4:.5',52); seq(r2,4*23+2,'A4:.25 A4:.25 A4:.5 C#5:.5',52)
n=umbau(s,[(0,8,1,.5),(8,8,1,1),(0,4,0,.5),(16,8,1,.5),(24,8,1,1),(32,4,1,0)],.82)
fertig(s,'stillepost',n,lowpass=9000)
