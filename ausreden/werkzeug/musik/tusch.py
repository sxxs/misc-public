from studio import *
s=Song(120,seed=3); tp=s.track('tp',56,100,70,45); hn=s.track('hn',60,95,50,45); tb=s.track('tb',57,90,40,45); pk=s.track('pk',47,110,64,45); bk=s.track('bk',0,70,64,50,drums=True)
A=[(0,.28,(67,64,60,48)),(.33,.28,(67,64,60,48)),(.66,.28,(69,65,60,53)),(1,1.6,(72,67,64,48))]
for b,d,(a,c,e,g) in A:
    v=98 if b==1 else 84
    tp.note(b,d,a,v); tp.note(b,d,c,v-10); hn.note(b,d,e,v-6); tb.note(b,d,g,v-8)
for b in (0,.33,.66,1): pk.note(b,.6,48 if b!=.66 else 43,80)
bk.note(1,2,49,70)
s.render('tusch',2,rms=.12)
