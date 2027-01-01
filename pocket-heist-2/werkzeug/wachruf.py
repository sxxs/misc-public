"""python3 werkzeug/wachruf.py  (NumPy, SciPy, ffmpeg with libmp3lame).
Three paired warning and capture sounds. No score or gameplay recording needed.
"""
from pathlib import Path
import subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

HERE = Path(__file__).resolve().parent
SR, BEAT, EDGE = 44100, 31500, 4410  # 84 bpm
N = BEAT * 2
D = 440 * 2**(-19/12)
t = np.arange(N) / SR
tau = 2*np.pi

def band(x, lo, hi):
    return sosfilt(butter(2, (lo, hi), 'band', fs=SR, output='sos'), x)

def take(key):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', HERE/'foley'/f'{key}.flac',
                                   '-ar', '24000', '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(raw, '<f4')

bell, latch = take('rufglocke'), take('fangriegel')
piston, gong, relay = take('anschlag'), take('wecker'), take('schuetz')

def cut(x, at, speed, hi):
    y = band(np.interp((at+t*speed)*24000, np.arange(len(x)), x, right=0), 180, hi)
    return y / np.max(np.abs(y[:SR//10]))

def env(hold, release):
    return np.exp(-np.maximum(t-hold, 0)/release)

def phase(freq):
    return tau*np.cumsum(freq)/SR

def chime(f, modes):
    return sum(a*np.sin(tau*f*n*t)*env(0,r) for n,a,r in modes)

def warning(name, answer):
    if name != 'rost':
        return machine(name, answer)
    # Keep the first worn bell exactly as auditioned.
    rise, speed, grit, current, length = .58, .345, .74, .115, .142
    if answer:
        length *= .77
        rise *= .42
        speed *= .981
    # One common attack and cutoff. The mouth closes from the top down.
    p = phase(D*(1+.068*env(0,.009)-.026*(1-env(length,.025))))
    body = sum(a*np.sin(n*p)*env(length*.36, .34/n+.024) for n,a in
               [(1,.58),(2,.34),(3,.43),(4,.28),(5,.21),(6,.18),(7,.086),(9,.056)])
    mouth = env(length,.021)
    wheel = phase(4*D*2**((rise*(1-env(0,.048)) - 1.3*(1-env(length,.045)))/12))
    whirr = np.sin(wheel+.44*env(0,.11)*np.sin(2*wheel))+.23*np.sin(2*wheel)
    whirr *= 1+.115*np.sin(tau*(22*t-4*t*t))
    ring = chime(8*D, [(1,.28,.093),(1.501,.15,.062),(2.36,.08,.026),(3.18,.06,.019)])
    metal = cut(bell, .189 if not answer else .662, speed, 3600)
    ring += .145*np.sin(tau*D*10*t)*(1+.55*np.sin(tau*29*t))*env(.065,.067)
    body *= 1+.115*np.sin(tau*32*t)
    return (.48*body+current*whirr+grit*metal*env(.042,.119))*mouth + ring*(.74 if answer else 1)

def machine(name, answer):
    # Both domes strike with the armature. Use the actual partials of the
    # large bell at 1313 Hz and the relay at 1054 Hz as tuning references.
    flight = name == 'licht'
    length = (.132 if flight else .186)*(.78 if answer else 1)
    f = D*(6 if flight else 4)
    cup = cut(gong, .468 if answer else .185, f/1313, 3800)
    motor = cut(relay, 1.53 if answer else 1.29, (6 if flight else 4)*D/1054, 2600)
    key = cut(relay, 1.052, .96 if flight else .75, 3200)
    # The field pulls slightly sharp and settles, without a pitch sweep.
    p = phase(D*(1+.064*env(0,.01)+.006*np.sin(tau*24*t)-.021*(1-env(length,.03))))
    body = sum(a*np.sin(n*p)*env(length*.44,.027+.21/n) for n,a in
               [(1,.44),(2,.26),(3,.31),(4,.17),(5,.12),(6,.09),(9,.052)])
    mask = env(length,.022)
    body *= 1+.08*np.sin(tau*28*t)
    casing = chime(f, [(1,.15,.124),(1.008,.09,.078),(2.71,.075,.038)])
    if flight:
        # Smooth laminated core, with a bright edge as the magnet releases.
        edge = cut(bell,.189 if not answer else .662,.278,3400)
        # Shorter armature contact. The two sides of the thin housing
        # ring out at slightly different frequencies around the same A.
        air = chime(f, [(1,.125,.159),(.994,.11,.14),(1.335,.084,.085)])
        return ((.68*body + .104*motor + .17*key)*mask + .48*casing + air +
                .43*cup*env(.018,.056) + .36*edge*env(.017,.095))
    return ((.87*body + .138*motor + .45*key)*mask + casing +
            .58*cup*env(.026,.075))

def capture(name):
    # The pin, the armature and the rubber stop make one contact. Leave
    # the low impact intact and let the steel carry it on small speakers.
    speed = {'rost':.34, 'stahl':.32, 'licht':.39}[name]
    pin = cut(latch,.753,speed,4400)
    stop = np.interp((.262+t*1.04)*24000, np.arange(len(piston)), piston, right=0)
    stop = band(stop,39,1200)
    stop /= np.max(abs(stop))
    plate = cut(relay,1.052,.61,2600)
    edge = cut(bell,.66,speed,3000) if name=='rost' else cut(gong,.185,.447 if name=='stahl' else .67,3300)
    shell = chime(D, [(1,.16,.17),(2,.14,.088),(3.02,.16,.095),
                      (4.013,.115,.114),(6.03,.095,.064),(8,.085,.038)])
    impact = 1.02*stop*env(.092,.074) + .36*plate*env(.022,.067)
    return impact + .86*pin + .18*edge*env(.008,.041) + shell

def room(x, loop):
    ears = []
    for side in range(2):
        rng = np.random.default_rng(855+side)
        h = band(rng.standard_normal(N),250,3100)*env(0,.176)
        h[:700] = 0
        h *= .18/np.linalg.norm(h)
        for ms, strength in [(17,.095),(29,.067),(41,.052),(63,.037)]:
            h[round((ms+3.7*side)*SR/1000)] += strength
        wet = fftconvolve(x,h)
        if loop:
            wet[:N-1] += wet[N:]
        ears.append(x+wet[:N])
    return np.array(ears)

def rms(x):
    return np.sqrt(np.mean(x*x))

def render(name, x, loop):
    dry = room(x,loop)
    if loop:
        level = rms(band(x,400,6500))
        y = .92*np.tanh(dry*.133/level/.92)
    else:
        y = .91*np.tanh(dry*1.38)
    if loop:
        y = np.pad(y, ((0,0),(EDGE,EDGE)), mode='wrap')
        out = 'musik/alarm-'
    else:
        y = y[:,:round(.88*SR)]*env(.67,.034)[:round(.88*SR)]
        out = 'sfx/erwischt-'
    path = HERE.parent/'klang'/f'{out}{name}.mp3'
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2',
                    '-i','-','-b:a','192k',path],input=y.T.astype('<f4').tobytes(),check=True)
    raw = subprocess.check_output(['ffmpeg','-v','error','-i',path,'-f','f32le','-'])
    z = np.frombuffer(raw,'<f4').reshape(-1,2)
    assert z.shape == y.T.shape and np.max(np.abs(z)) < 1
    a = z[EDGE:-EDGE] if loop else z
    phone = band(a.mean(axis=1),400,6500)
    print(path.name,len(z),'peak',round(float(np.max(abs(z))),3),'mono 400-6500 Hz, first 50 ms / total dB',
          *[round(float(20*np.log10(rms(s))),1) for s in (phone[:SR//20],phone)])

if __name__ == '__main__':
    for name in ('rost','stahl','licht'):
        pair = warning(name,False) + .89*np.roll(warning(name,True),BEAT//2)
        render(name,pair,True)
        render(name,capture(name),False)
