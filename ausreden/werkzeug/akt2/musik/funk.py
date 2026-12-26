"""Bitte kommen: own light-funk piece for the radio. A dorian, 100 bpm, 36 bars: X (call and answer) | X other voices | Y | X and Y together | breather. Every X ends on red: the whole band stops."""
from studio import Song; from werk import *
s=Song(bpm=100,swing=.10,beats=4,seed=21); T=s.track
cl=T('L-klarinette',71,98,44,42); tp=T('L-jazzgitarre',26,90,86,45); vb=T('L-vibraphon',11,127,60,45); fg=T('L-fagott',70,100,46,40)
ba=T('e-bass',33,86,64,15); rh=T('rhodes',4,74,50,40,20); gt=T('muted-git',28,74,88,25); rim=T('rim',0,78,70,30,drums=True)
kit=T('v-kit',0,120,64,30,stem='voll',drums=True); ce=T('v-cello',42,74,54,50,stem='voll'); mr=T('v-marimba',12,112,96,40,stem='voll'); r2=T('v-rhodes',4,62,30,40,30,stem='voll')
CALL={0:'A4:.5 C5:.5 D5:.5 E5:1! r:.5 C5:.5 r:.5',2:'A4:.5 C5:.5 D5:.5 E5:1! r:.5 G5:.5 r:.5',4:'A4:.5 C5:.5 D5:.5 E5:1! D5:.5 C5:.5 A4:.5',5:'D5:1! C5:.5 A4:1 r:1.5'}
ANSW={1:'r:1 E4:.5 G4:.5 r:.5 A4:.5! r:1',3:'r:1 F#4:.5 A4:.5 r:.5 C5:.5! r:1',5:'r:2.5 A4:.5? C5:.5 r:.5'}
UNI='C5:.5! C5:.5 r:.5 C5:.5 B4:.5! B4:.5 r:.5 G#4:.5'; END='A4:.5!'
def X(o,c,a,v,sc=0,sa=0):
    for b,x in CALL.items(): seq(c,4*(o+b),x,v,sc,.86)
    for b,x in ANSW.items(): seq(a,4*(o+b),x,v-4,sa,.7)
    for t,q in ((c,sc),(a,sa)): seq(t,4*(o+6),UNI,v-4,q,.7); seq(t,4*(o+7),END,v,q,.7)
Y=['C5:1.5! A4:.5 C5:2','B4:1.5! G4:.5 D5:2','E5:1.5! D5:.5 C5:1 A4:1','r:1 G4:.5 A4:.5 C5:1 D5:1','C5:1.5! A4:.5 C5:1 E5:1','D5:1.5! B4:.5 G4:2','E4:1 G#4:1 B4:1 D5:1','B4:2.5! r:1.5']
X(0,cl,tp,82); X(8,vb,fg,84,0,-12)
for i,x in enumerate(Y): seq(tp if i<4 else cl,4*(16+i),x,78)
X(24,cl,tp,84)
# Y under X, same rhythm, bent to the other chords
YU=['C4:1.5! A3:.5 E4:2','F#4:1.5! D4:.5 A3:2','C4:1.5! A3:.5 E4:2','F#4:1.5! D4:.5 C4:2','C4:1.5! A3:.5 F4:2','F#4:1.5! D4:.5 C4:2','D4:2 E4:1 G#3:1','A3:.5!']
for i,x in enumerate(YU): seq(vb,4*(24+i),x,66); seq(ce,4*(24+i),x,72)
CH={'Am':(55,60,64),'D7':(54,60,64),'F':(57,60,64),'G':(55,59,62),'Dm':(57,60,65),'E7':(56,59,62)}
RT={'Am':45,'D7':38,'F':41,'G':43,'Dm':38,'E7':40}
PX=['Am','D7','Am','D7','F','D7','Dm E7','Am']; PY=['F','G','Am','Am','F','G','E7','E7']; PB=['Am','D7','Am','E7']
prog=PX+PX+PY+PX+PB
def stab(t,b,c,d,v):
    for k,x in enumerate(CH[c]): t.note(b+.008*k,d,x,v-2*k)
for i,h in enumerate(prog):
    o=4*i; red=i in (7,15,31); y=16<=i<24
    a,c=(h.split()*2)[:2]; r=RT[a]
    if red: ba.note(o,.4,45,92); stab(rh,o,'Am',.35,72); rim.note(o+3,.1,76,60); rim.note(o+3.5,.1,77,52); continue   # red
    ba.note(o,.42 if not y else 1.2,r,90)
    if a==c: ba.note(o+1.5,.3,r,70); ba.note(o+2.5 if i%2 else o+3.5,.35,r+(12 if r<43 else -5) if i%2 else r+7 if r<43 else r-2,66)
    else: ba.note(o+1.5,.3,r,68); ba.note(o+2,.4,RT[c],84); ba.note(o+3.5,.3,RT[c],64)
    if y: stab(rh,o,a,1.4,54); stab(rh,o+2.5,a,.6,48)
    else: stab(rh,o+.5,a,.25,56); stab(rh,o+2.5,c,.35,60)
    if i<32:
        for q,v in ((1,64),(1.75,38),(3,62),(3.75,36)): 
            for x in CH[a if q<2 else c][1:]: gt.note(o+q,.09,x+12,v)
    rim.note(o+1,.1,37,44); rim.note(o+3,.1,37,46)
seq(fg,128,'A3:.5 C4:.5 D4:.5 E4:1! r:1.5',76,0,.8); seq(vb,132,'r:1 F#4:.5 A4:.5 r:.5 C5:.5! r:1',70,0,.8); seq(fg,136,'A3:.5 C4:.5 D4:.5 E4:1! r:1.5',76,0,.8); seq(cl,140,'r:1 E4:.5 G#4:.5 r:.5 B4:.5! r:1',70,0,.8)
for i in range(32):
    o=4*i
    if i in (7,15,31): kit.note(o,.2,36,84); continue
    kit.note(o,.2,36,78); kit.note(o+2.5,.2,36,62); 
    if i%2: kit.note(o+1.75,.2,36,46)
    for q in (1,3): kit.note(o+q,.2,38 if i>=16 else 37,50)
    for k in range(8): kit.note(o+k/2,.1,42,40 if k%2==0 else 28)
    if i in (6,14,23,30): [kit.note(o+3+k*.25,.1,38,34+8*k) for k in range(4)]
for i in range(8,16):
    if i%8 in (0,2): seq(mr,4*i,'r:2.5 E5:.25 G5:.25 A5:.5 r:.5',56)
    if i%8==4: seq(mr,4*i+2.5,'A4:.5 F4:.5 C5:.5',54)
for i in range(16,24): 
    if i%2==0: seq(mr,4*i+2,'r:.5 '+{16:'A4:.5 F4:.5 E4:.5',18:'E4:.5 A4:.5 G4:.5',20:'F4:.5 A4:.5 G4:.5',22:'G#4:.5 E4:.5 B4:.5'}[i],56)
for i,p in enumerate((57,55,57,60,57,55,56,56)): ce.note(4*(16+i),3.6,p,54)
for i in (0,2,24,26): seq(r2,4*i+3,'G4:.25 A4:.5',52)
n=umbau(s,[(0,8,1,.5),(8,8,1,1),(0,4,0,.5),(16,8,1,.5),(24,8,1,1),(4,2,0,0),(32,4,1,0)])
fertig(s,'funk',n,lowpass=9000)
