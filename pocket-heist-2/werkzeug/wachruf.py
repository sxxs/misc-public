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

def cut(x, at, speed, hi):
    y = band(np.interp((at+t*speed)*24000, np.arange(len(x)), x, right=0), 180, hi)
    return y / np.max(np.abs(y[:SR//10]))

def env(hold, release):
    return np.exp(-np.maximum(t-hold, 0)/release)

def phase(freq):
    return tau*np.cumsum(freq)/SR

def chime(f, modes):
    return sum(a*np.sin(tau*f*n*t)*env(0,r) for n,a,r in modes)

# Rise of the scanning coil (semitones), speed of the clapper tape,
# amount of real bell, amount of coil, length of the first syllable.
voices = {'rost': (.58, .345, .74, .115, .142),
          'stahl': (1.72, .416, .38, .225, .174),
          'licht': (3.08, .553, .11, .33, .179)}

def warning(name, answer):
    rise, speed, grit, current, length = voices[name]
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
    if name == 'rost':
        # The clapper buzzes within the first strike. The worn housing
        # keeps a little ring after the coil has cut out.
        ring += .145*np.sin(tau*D*10*t)*(1+.55*np.sin(tau*29*t))*env(.065,.067)
        body *= 1+.115*np.sin(tau*32*t)
    elif name == 'licht':
        # A cleaner, glassy pickup at the same instant, no separate ping.
        ring = .21*np.sin(2*wheel)*env(0,.071) + .13*np.sin(3*wheel)*env(0,.058)
        whirr = np.sin(wheel+.24*np.sin(2*wheel))*(1+.07*np.sin(tau*26*t))
        body *= .84
    return (.48*body+current*whirr+grit*metal*env(.042,.119))*mouth + ring*(.74 if answer else 1)

def capture(name):
    # The same mechanism closes. Its field winds down to D in the time
    # the picture freezes. No second impact in the tail.
    rise, speed, grit, current, _ = voices[name]
    strike = cut(latch,.753, speed-.005,4000)
    p = phase(D*(.5+.18*env(.008,.046)+.7*env(0,.006)))
    shell = chime(D, [(1,.31,.215),(2,.22,.155),(3,.19,.102),
                      (4.013,.16,.17),(6.03,.12,.08),(8,.17,.052),(12.2,.09,.04)])
    field = phase(2*D*(1+(.09+rise*.178)*env(.015,.05)))
    coast = np.sin(field+.5*np.sin(field*2)*env(0,.13))+.33*np.sin(2*field)
    if name == 'licht':
        shell += .145*np.sin(2*field)*env(.025,.092)
        strike *= .64
    elif name == 'rost':
        shell += .12*np.sin(tau*D*10*t)*env(0,.066)
    return (1.26*strike + grit*.48*cut(bell,.66,speed,3000)*env(0,.07) + shell
            + .51*(np.sin(p)+.42*np.sin(2*p))*env(.065,.083)
            + .72*current*coast*env(.05,.074))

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
    target = .133 if loop else .148
    size = N if loop else SR//4
    level = rms(band(x[:size],400,6500))
    y = .92*np.tanh(dry*target/level/.92)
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
    for name in voices:
        pair = warning(name,False) + .89*np.roll(warning(name,True),BEAT//2)
        render(name,pair,True)
        render(name,capture(name),False)
