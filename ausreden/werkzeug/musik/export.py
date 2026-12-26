import subprocess,json,numpy as np,sys
D=__import__('os').path.dirname(__import__('os').path.abspath(__file__))+'/../../musik/'; L=json.load(open(D+'dauer.json')) # keeps the pieces that are not exported this time
N=sys.argv[1:] or ['gassenhauer','schleicher','bergkoenig','habanera','funk','rotphase','nachtfunk','stillepost']
for n in N:
    X=[]
    for s in ('ruhig','voll'):
        r=subprocess.run(['ffmpeg','-v','error','-i',f'{n}-{s}.mp3','-f','f32le','-ac','2','-ar','44100','-'],capture_output=True).stdout; X.append(np.frombuffer(r,np.float32).reshape(-1,2))
    m=min(map(len,X)); print(n,[len(x) for x in X]); L[n]=m/44100; k=4410
    for s,x in zip(('ruhig','voll'),X):
        x=x[:m]; y=np.vstack([x[-k:],x,x[:k]]); print('  naht',float(abs(x[-1]-x[0]).max()),'rms %.3f'%np.sqrt((x**2).mean()))
        subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar','44100','-i','-','-b:a','96k',D+f'{n}-{s}.mp3'],input=y.tobytes(),check=True)
json.dump(L,open(D+'dauer.json','w'))
