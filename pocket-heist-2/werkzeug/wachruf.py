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
scan, diaphragm, hit = take('scanner'), take('membran'), take('verlust')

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
    if name == 'licht':
        return beam(answer)
    if name == 'stahl':
        return klaxon(answer)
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

def beam(answer):
    # The flying guard locks onto D from above. Air from a scanner sweep,
    # pitched down into the passband of a small speaker. No bell or reed.
    length = .081 if answer else .207
    focus = env(.004,.036 if answer else .064)
    p = phase(D*(1+.022*focus))
    core = .195*np.sin(p)+.25*np.sin(2*p)+.14*np.sin(3*p)
    # Two oscillators fall at different rates while the low pulse stays on D.
    a = phase(D*(4+(.19 if answer else .68)*focus))
    b = phase(D*(6+(.23 if answer else 2.15)*env(.006,.048)))
    air = cut(scan,.854 if answer else .393,.25 if answer else .22,3750)
    sweep = (.26*np.sin(a+.52*np.sin(b))+.16*np.sin(b+.18*np.sin(a)))
    sweep *= (.8+.2*np.cos(tau*48*t))*env(.065,.14)
    halo = .115*np.sin(6.008*p)*env(.043,.106)+.079*np.sin(8.025*p)*env(.015,.071)
    return (core+sweep)*env(length,.028) + .64*air*env(.055,.078) + halo

def klaxon(answer):
    # Compressed air flexing a large diaphragm, two unequal breaths.
    length = .105 if answer else .241
    reed = cut(diaphragm,1.165 if answer else .356,D/190,3100)
    p = phase(D*(1+.075*env(0,.016)-.046*(1-env(length,.035))))
    throat = .34*np.sin(p)+.23*np.sin(3*p)+.16*np.sin(5*p)
    rasp = cut(relay,1.28 if answer else 1.56,.69,2400)
    lip = chime(4*D,[(1,.21,.097),(1.51,.215,.082),(2.03,.175,.064)])
    lip += .25*cut(relay,1.052,.68,3250)*env(.005,.04)
    return (.48*reed+throat+.31*rasp)*env(length,.029)+lip

def loss():
    # Keep one attack, but spread the pressure over the first half second.
    # Aim the collapsing field at speakers which lose the lowest octave.
    u = np.arange(round(3.6*SR))/SR
    def layer(source, start, rate, lo, hi):
        x = np.interp((start+u*rate)*24000, np.arange(len(source)), source, right=0)
        x = band(x,lo,hi)
        return x/rms(x[:SR//2])

    chamber = layer(take('druckwelle'),.044,.88, 42,2800)
    field = layer(hit,.049,.89,35,1100)
    motor = layer(take('reaktor'),.032,1.08,125,1900)
    # A descending fundamental with audible upper harmonics.
    p = phase(D*(.38+.175*np.exp(-u/.49)+.37*np.exp(-u/.038)))
    core = np.sin(p)+.52*np.sin(2*p)+.33*np.sin(3*p)
    pressure = .15*chamber+.144*field+.165*core*np.exp(-u/.7)
    body = band(pressure,105,465)
    bite = band(np.tanh(pressure*3.1+.36*motor),185,1600)
    # Keep weight centred and widen the room, never the sub.
    shape = np.exp(-np.maximum(u-.245,0)/1.07)
    growl = (.105*motor+.33*bite)*shape
    centre = pressure+.96*body+growl
    ears = []
    for side in range(2):
        rng = np.random.default_rng(349+side)
        h = band(rng.standard_normal(len(u)),140,2400)*np.exp(-u/.49)
        h[:round(.032*SR)] = 0
        h /= np.linalg.norm(h)
        wet = fftconvolve(.24*chamber+growl,h)[:len(u)]
        wet *= .069/rms(wet[:SR])
        ears.append(centre+wet)
    stereo = np.array(ears)
    return .89*np.tanh(1.43*stereo)*np.clip((3.6-u)/.6,0,1)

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
    encode(out+name, y, loop)

def encode(key, y, loop=False):
    path = HERE.parent/'klang'/f'{key}.mp3'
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
        offset = {'rost': BEAT//2, 'stahl': 3*BEAT//4, 'licht': BEAT*3//8}[name]
        reply = .69 if name=='licht' else .89
        pair = warning(name,False) + reply*np.roll(warning(name,True),offset)
        render(name,pair,True)
        render(name,capture(name),False)
    encode('sfx/verlust', loss())
