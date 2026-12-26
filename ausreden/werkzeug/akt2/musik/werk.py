"""Shared helpers for the act 2 samples: note names, playing a list, clash check, level of the lead against the rest."""
import sys, mido, numpy as np
from studio import SF
ST=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11)
def P(n): return ST[n[0]]+n.count('#')-n.count('b')+12*(int(n[-1])+1)
def seq(t,start,txt,vel=70,shift=0,leg=.94):
    """'G4:.5 A4:.5 r:1' one after the other; '!' behind a note = accent, '?' = soft"""
    b=start
    for w in txt.replace('|',' ').split():
        n,d=w.split(':'); acc=(9 if '!' in d else 0)-(9 if '?' in d else 0); d=float(d.strip('!?'))
        if n!='r':
            for p in n.split('+'): t.note(b,d*leg,P(p)+shift,vel+acc)
        b+=d
    return b
def fertig(s,name,bars,**k):
    if 'check' in sys.argv:
        N='C Db D Eb E F Gb G Ab A Bb B'.split(); nn=lambda p:N[p%12]+str(p//12-1); ns=[]
        for t in s.tr:
            if t.drums: continue
            on={}
            for b,o,e in sorted(t.ev,key=lambda e:(e[0],e[1])):
                if e.type=='note_on': on.setdefault(e.note,[]).append(b)
                elif e.type=='note_off' and on.get(e.note): ns.append((on[e.note].pop(0),b,e.note,t.name))
        ns.sort(); c=0
        for i,a in enumerate(ns):
            for b in ns[i+1:]:
                if b[0]>=a[1]: break
                ov=min(a[1],b[1])-b[0]; d=abs(a[2]-b[2])
                if ov>.45 and d in (1,11,13): c+=1; print('bar %d beat %.1f %s %s / %s %s %.1f'%(b[0]//s.beats+1,b[0]%s.beats+1,nn(a[2]),a[3],nn(b[2]),b[3],ov))
        print(name,'clashes',c); return
    L=bars*s.beats
    s.render(name,bars,**k)
    ld=[t for t in s.tr if t.name[0]=='L']; rest=[t for t in s.tr if t.stem=='ruhig' and t not in ld]; vo=[t for t in s.tr if t.stem=='voll']
    for n,tt in (('lead',ld),('rest',rest),('voll',vo)):
        x=s._wav(tt,name+'-solo',L,SF[0]); k8=len(x)//8
        print('  %-5s'%n,' '.join('%6.1f'%(10*np.log10((x[i*k8:(i+1)*k8]**2).mean()+1e-9)) for i in range(8)))
def umbau(s,plan,lead=.8):
    """plan: list of (first bar, bars, lead on?, strength of the extra layer 0..1). Puts the sections in a new order, so that full, quiet and tune-free stretches alternate."""
    for t in s.tr:
        L=t.name[0]=='L'; offen={}; no=[]
        if L: t.vol=int(t.vol*lead)
        for b,o,e in sorted(t.ev,key=lambda x:(x[0],x[1])):
            if e.type=='note_on': offen.setdefault(e.note,[]).append((b,e.velocity))
            elif offen.get(e.note): a,v=offen[e.note].pop(0); no.append((a,b,e.note,v))
        t.ev=[]; ziel=0
        for von,n,an,voll in plan:
            f=(1 if an else 0) if L else (voll if t.stem=='voll' else 1)
            for a,b,p,v in no:
                if von*s.beats-.1<=a<(von+n)*s.beats-.1 and f:
                    x=max(0,a-von*s.beats+ziel); t.ev+=[(x,1,mido.Message('note_on',note=p,velocity=max(1,int(v*f)))),(x+b-a,0,mido.Message('note_off',note=p))]
            ziel+=n*s.beats
    return sum(p[1] for p in plan)
