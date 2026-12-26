"""Nachtfunk: the radio piece at night, slow. A minor, 76 bpm, 28 bars: Y on the Rhodes | Y muted trumpet, vibes answer with the call | Y vibes and trumpet | breather."""
from studio import Song; from werk import *
s=Song(bpm=76,swing=.2,beats=4,seed=23); T=s.track
rh=T('L-rhodes',4,104,58,50,25); tp=T('L-klarinette',71,68,48,60); vb=T('L-vibraphon',11,122,82,60)
ba=T('kontrabass',32,82,64,25); ng=T('akkorde',24,70,84,45); 
kit=T('v-besen',0,116,64,40,stem='voll',drums=True); ce=T('v-cello',42,76,44,60,stem='voll'); cl=T('v-klarinette',71,90,100,80,stem='voll')
Y=['C5:1.5! A4:.5 C5:2','B4:1.5! G4:.5 D5:2','E5:1.5! D5:.5 C5:1 A4:1','r:4','C5:1.5! A4:.5 C5:1 E5:1','D5:1.5! B4:.5 G4:2','E4:1 G#4:1 B4:1 D5:1','B4:2.5! r:1.5']
ANT='r:.5 A4:.5 C5:.5 D5:.5 E5:1! r:1'
for i,x in enumerate(Y): seq(rh,4*i,x,78); seq(tp,4*(8+i),x,76); seq(vb,4*(16+i),x,78); seq(tp,4*(16+i),x,60,-12) if i not in (3,) else None
seq(rh,12,ANT,68); seq(vb,44,ANT,74); seq(rh,76,ANT,70); seq(vb,60+2.5,'E4:.5 G#4:.5 B4:.5',62)
CH={'F':(57,60,64),'G':(55,59,64),'Am':(55,60,64),'E7':(56,59,62),'Dm':(53,57,60)}; RT={'F':41,'G':43,'Am':45,'E7':40,'Dm':38}
PY=['F','G','Am','Am','F','G','E7','E7']; prog=PY*3+['F','G','Am','E7']
for i,h in enumerate(prog):
    o=4*i; ba.note(o,1.6,RT[h],84); 
    if i%2==0: ba.note(o+2.5,.8,RT[h]+(7 if RT[h]<42 else -5),60)
    for k,x in enumerate(CH[h]): ng.note(o+1+.03*k,.8,x,52); ng.note(o+2.5+.03*k,1.1,x,44)
seq(vb,96,'C5:1.5 A4:.5 r:2',62); seq(tp,100,'B4:1.5 G4:.5 r:2',56,-12); seq(vb,104,ANT,60)
for i in range(1,27):
    o=4*i; kit.note(o,.2,36,46); kit.note(o+2.5,.2,36,34)
    for q in (1,3): kit.note(o+q,.2,37,38)
    for q in (0,1,1.5,2,3,3.5): kit.note(o+q,.1,42,24)
for i,p in enumerate((53,55,57,57,53,50,56,56)):
    for r in (8,16): ce.note(4*(r+i),3.7,p,62)
for b in (12,44,76): seq(cl,b+3,'E4:.25 G4:.25 A4:.5',50); 
seq(cl,30,'r:.5 E4:.5 G#4:.5 B4:.5',50); seq(cl,94,'r:.5 E4:.5 G#4:.5 B4:.5',50)
n=umbau(s,[(0,8,1,1),(8,8,1,1),(0,4,0,.6),(16,8,1,1),(24,4,1,0)])
fertig(s,'nachtfunk',n,lowpass=7000)
