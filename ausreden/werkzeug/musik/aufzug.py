"""Aufzug ins falsche Stockwerk - lounge bossa, F major, 40 bars: A A' B C(lift between floors) A''"""
import sys
from studio import Song
s = Song(bpm=108, seed=7)
git = s.track('guitar', 24, vol=76, pan=50, reverb=45)
bas = s.track('bass', 32, vol=66, pan=64, reverb=20)
vib = s.track('vibes', 11, vol=112, pan=80, reverb=60)
ep  = s.track('epiano', 4, vol=88, pan=72, reverb=50, chorus=25)
ep2 = s.track('ep-counter', 4, vol=76, pan=34, reverb=50, chorus=30, stem='voll')
mar = s.track('marimba', 12, vol=94, pan=30, reverb=55, stem='voll')
per = s.track('perc', 40, vol=78, pan=74, reverb=35, stem='voll', drums=True)
# chord: guitar voicing, bass root, bass second note
F9=([52,57,60,67],41,36); F69=([57,62,67],41,36); Gm=([53,58,62,69],43,38); Gm7=([53,58,62,65],43,38)
C7=([52,58,61,67],36,43); Cs=([53,58,62,67],36,43); Am=([55,60,64,67],45,40); Ab=([55,60,62,67],44,39)
Gb=([52,58,60,63],42,37); D7=([54,60,63,69],38,45); Db=([53,56,60,63],37,44); Db6=([53,58,63],37,44)
Cm=([51,55,58,62],36,43); F7=([51,57,61,66],41,36); Bb=([50,57,60,65],46,41); Eb=([55,61,65,69],39,46)
FA=([57,60,64,67],45,40); Ao=([53,59,62,65],44,38); Gbm=([53,58,60,65],42,37); Eh=([55,58,62,64],40,46); Ebm=([50,55,57,62],39,46)
CH=[F9,F69,Gm,C7,Am,Ab,Gm7,Gb,  F9,F69,Gm,C7,Am,D7,Cs,F9,
    Db,Db6,Cm,F7,Bb,Eb,(Am,D7),(Gm,C7),  FA,Ao,Gm7,Gbm,F9,Eh,Ebm,Cs,
    F9,F69,Gm,Db,Am,Ab,Gm7,Gb]
at=lambda b,t: (CH[b%40] if isinstance(CH[b%40][0],list) else CH[b%40][int(t>=2)])
# comping: (time, dur, vel); time 3.5 anticipates the next bar's chord
P={'a':[(0,1.2,62),(1.5,1.1,54),(3,.6,50)],'b':[(.5,.9,54),(2,1.1,58),(3.5,.92,56)],'c':[(1,.5,50),(2.5,1.2,56)],
   'd':[(0,2.2,60),(2.5,.9,50)],'e':[(0,1.4,60),(2,1.4,55)],'r':[(0,3.4,56)],'f':[(.5,1.3,54),(2.5,1.2,52)]}
PAT='abcd'+'abcr' + 'fbcd'+'afdr' + 'dfdb'+'cfee' + '.......r' + 'abfd'+'abcr'
for b,p in enumerate(PAT):
    if p=='.':                              # slow broken chords while the lift travels
        v=CH[b][0]; o=[(0,0),(1,2),(1.5,1),(2.5,3)] if b%2==0 else [(0,0),(1,1),(2,3)]
        for t,i in o: git.note(b*4+t, 3.8-t, v[i], 56-3*i+(3 if t==0 else 0))
        continue
    for t,d,v in P[p]:
        ch=(at(b+1,0) if t==3.5 else at(b,t))[0]
        for i,n in enumerate(ch): git.note((b*4+t)+i*.018, d, n, v-(4 if i in(1,2) else 0)+(2 if b%4==0 else 0))
for b in range(40):
    c=CH[b]
    if not isinstance(c[0],list):
        for k,x in enumerate(c): bas.note(b*4+2*k,1.6,x[1],56-3*k); continue
        continue
    if 24<=b<31: bas.note(b*4,3.3,c[1],54); continue
    if b in (15,31,39): bas.note(b*4,2.4,c[1],52); continue
    bas.note(b*4,2.1 if b%2 else 1.7,c[1],57)
    if b%2==0: bas.note(b*4+2.5,1.1,c[2],47)
def line(t,ev):
    for bar,beat,dur,p,v in ev: t.note((bar-1)*4+beat,dur,p,v)
# motif: three steps up, the doors wait, arrival late (sometimes on the wrong floor)
line(vib,[(1,1.5,.4,69,54),(1,2,.4,72,58),(1,2.5,.6,76,62),(2,1.5,1.4,74,56),
 (3,1.5,.4,70,54),(3,2,.4,74,58),(3,2.5,.6,77,62),(4,1.5,1.6,73,60),
 (5,.5,.8,76,58),(5,1.5,1.2,72,52),
 (8,2.5,1.2,84,40),
 (9,1.5,.4,69,54),(9,2,.4,72,57),(9,2.5,.6,76,61),(10,1.5,.4,74,54),(10,2,1.2,74,46),
 (11,1.5,.4,70,54),(11,2,.4,74,58),(11,2.5,.6,77,62),(12,1.5,1.5,76,56),
 (13,.5,.5,79,56),(13,1,.5,76,54),(13,1.5,1.2,72,52),(14,1.5,1.4,75,56),(15,.5,2,74,50),
 (32,1.5,.8,81,44),(32,2.5,1.5,77,40),
 (33,1.5,.4,69,52),(33,2,.4,72,56),(33,2.5,.6,76,60),(34,1.5,1.4,74,54),
 (36,1.5,1.8,72,58),
 (37,.5,.8,76,56),(37,1.5,1.2,72,50)])
line(ep,[(17,1,1.4,75,56),(17,2.5,1.2,72,52),(18,.5,2.2,68,52),(19,1,1.4,74,56),(19,2.5,1.2,70,52),(20,.5,2.2,69,52),
 (21,1,1.4,74,56),(21,2.5,1.6,72,52)])
# extra layer: soft dyads and a marimba that repeats the arrival an octave lower, a bit too late
line(ep2,[(2,3,.8,69,42),(4,3,.8,70,46),(6,3,.8,67,44),(6,3,.8,72,44),(10,3,.8,69,40),(12,3,.8,70,46),
 (7,1.5,1,70,50),(7,2.5,1.2,69,46),
 (17,0,3.6,65,40),(18,0,3.6,65,40),(19,0,3.6,67,38),(20,0,3.6,66,38),(21,0,3.6,65,40),(22,.5,3,67,40),(24,.5,1,74,48),(24,1.5,.5,70,44),
 (25,2,1.8,72,46),(26,2,1.8,71,46),(27,2,1.8,70,46),(28,2,1.8,72,48),(29,2,1.8,69,44),(31,2,1.8,69,42),
 (39,1.5,1,70,48),(39,2.5,1.2,69,44),
 (34,3,.8,69,46),(36,3.3,.6,68,44),(38,3,.8,67,44),(38,3,.8,72,44)])
line(mar,[(2,2.5,.4,62,56),(4,2.5,.4,61,58),(8,3.5,.3,72,44),(10,2.5,.4,62,54),(12,2.5,.4,64,56),
 (16,2.5,.4,57,52),(16,3,.4,60,52),(22,3.5,.4,57,48),(23,1,.4,72,48),(23,1.5,.4,76,50),(23,2.5,.8,75,50),
 (25,3,.4,67,46),(27,3,.4,65,46),(29,3,.4,67,46),(30,1,.4,70,46),(30,1.5,.4,67,44),
 (34,2.5,.4,62,54),(35,1.5,.4,58,48),(35,2,.4,62,50),(35,2.5,.5,65,54),(36,3,.4,60,50),(39,3.5,.3,62,46),(40,1.5,.4,72,48)])
for b in range(40):
    if 24<=b<32 or b in (15,39): continue
    for t,v in ((0,26),(1,36),(1.5,22),(2,26),(3,36),(3.5,22)):
        if t==1.5 and b%2 or t==3.5 and b%4==1: continue
        per.note(b*4+t,.2,82,v)
    if b%2==0: per.note(b*4+3,.2,37,24)
    elif b%4==1: per.note(b*4+1,.2,37,22)
if 'check' in sys.argv:
    N='C Db D Eb E F Gb G Ab A Bb B'.split(); nm=lambda n:N[n%12]+str(n//12-1)
    notes=[]
    for t in s.tr:
        if t.drums: continue
        on={}
        for b,o,e in sorted(t.ev,key=lambda x:(x[0],x[1])):
            if e.type=='note_on': on.setdefault(e.note,[]).append(b)
            elif on.get(e.note): notes.append((on[e.note].pop(0),b,e.note,t.name))
    seen=set()
    for x in range(160*2):
        q=x/2+.12; S=sorted([n for n in notes if n[0]<=q<n[1] or n[0]<=q+160<n[1]],key=lambda n:n[2])
        if x%4==0: print(f'{int(q//4)+1}.{q%4:.0f}',' '.join(nm(n[2])+n[3][0]+('2' if 'count' in n[3] else '') for n in S))
        for i,a in enumerate(S):
            for c in S[i+1:]:
                d=c[2]-a[2]
                if d in (1,13,25) and (a[:3],c[:3]) not in seen: seen.add((a[:3],c[:3])); print('   CLASH',f'{int(q//4)+1}.{q%4:.1f}',nm(a[2]),a[3],nm(c[2]),c[3],d)
                if d==0: print('   UNISON',f'{int(q//4)+1}.{q%4:.1f}',nm(a[2]),a[3],c[3])
else:
    s.render('aufzug',bars=40)
    if 'solo' in sys.argv:
        import numpy as np
        from studio import SF
        for t in s.tr: x=s._wav([t],'aufzug_solo',160,SF[0]); print(t.name,'rms %.4f peak %.3f'%(np.sqrt((x**2).mean()),abs(x).max()))
