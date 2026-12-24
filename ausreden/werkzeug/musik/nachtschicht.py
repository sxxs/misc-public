"""Nachtschicht - lo-fi beat for 'Ausreden'. 32 bars, 80 bpm, F major. Form A A' B A''."""
import sys, os, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from studio import Song, SF

NAME, BARS, BPM, SW = 'nachtschicht', 32, 80, 0.10      # SW: delay of off-beat eighths in beats
s = Song(bpm=BPM, swing=0, seed=7)
LOG = []                                                  # (abs beat, dur, pitch, track) for symbolic checks

def sw(b):                                                # own swing so that lag can be added afterwards
    return b + SW if abs(b % 1 - .5) < .01 else b

def put(t, bar, beat, dur, pitch, vel, lag=0.0):
    b = (bar - 1) * 4 + sw(beat) + lag
    t.note(b, dur, pitch, vel)
    if not t.drums: LOG.append(((bar - 1) * 4 + beat, dur, pitch, t.name))

rh = s.track('rhodes', program=4, vol=80, pan=58, reverb=45, chorus=20, stem='ruhig')
ba = s.track('bass', program=33, vol=74, pan=64, reverb=10, stem='ruhig')
ka = s.track('kalimba', program=108, vol=98, pan=74, reverb=60, stem='ruhig')
dr = s.track('drums', vol=78, reverb=25, stem='ruhig', drums=True)
gt = s.track('gitarre', program=28, vol=96, pan=40, reverb=45, stem='voll')
pn = s.track('klavier', program=0, vol=96, pan=84, reverb=70, stem='voll')
hh = s.track('hats', vol=118, reverb=20, stem='voll', drums=True)

# ---- harmony: voicing (rootless, close, around middle C) and bass root per chord
V = {
 'Fmaj9':  ([57, 60, 64, 67], 41), 'Am7':   ([55, 59, 60, 64], 45), 'Bbmaj7': ([57, 60, 62, 65], 46),
 'Bbm6':   ([55, 58, 61, 65], 46), 'D7b9':  ([54, 57, 60, 63], 38), 'Gm9':    ([53, 57, 58, 62], 43),
 'C13':    ([52, 57, 58, 62], 36), 'Em7b5': ([55, 58, 62], 40),     'A7b13':  ([55, 59, 61, 65], 45),
 'Dm9':    ([53, 57, 60, 64], 38), 'G13':   ([53, 57, 59, 64], 43), 'Cmaj9':  ([52, 55, 59, 62], 36),
 'Dbmaj7': ([53, 56, 60, 63], 37), 'C9sus': ([53, 55, 58, 62], 36), 'C7b9':   ([52, 55, 58, 61], 36),
}
A  = ['Fmaj9', 'Am7', 'Bbmaj7', 'Bbm6', 'Am7', 'D7b9', 'Gm9', 'C13']
A1 = ['Fmaj9', 'Am7', 'Bbmaj7', 'Bbm6', 'Am7', 'D7b9', 'Gm9', ('Em7b5', 'A7b13')]
B  = ['Dm9', 'G13', 'Cmaj9', 'A7b13', 'Dm9', 'Dbmaj7', 'Gm9', ('C9sus', 'C7b9')]
FORM = A + A1 + B + A
ANT = {3, 7, 11, 19, 23, 27, 31}                           # bars whose chord is pushed onto the 4+ of the bar before
RE  = {1, 5, 9, 13, 17, 21, 25, 29, 10, 26}                # bars with a soft second strike on 3+

def chord(bar, beat, dur, name, vel, top=None):
    notes = V[name][0] if top is None else V[name][0][-top:]
    for i, p in enumerate(notes):                          # slow roll upwards, top voice a touch louder, laid back
        put(rh, bar, beat, dur - i * .03, p, vel - 5 + 2 * i + (3 if i == len(notes) - 1 else 0), lag=.03 + i * .022)

r = s.r
for bar, c in enumerate(FORM, 1):
    lastbar = bar % 8 == 0
    if isinstance(c, tuple):
        chord(bar, 0, 1.8, c[0], 54); chord(bar, 2, 1.7, c[1], 50)
        put(ba, bar, 0, 1.7, V[c[0]][1], 66); put(ba, bar, 2, 1.6, V[c[1]][1], 62)
    else:
        if bar in ANT: chord(bar - 1, 3.5, 3.6, c, 55)     # anticipated: nothing on the one
        else: chord(bar, 0, 3.3 if bar not in RE else 2.3, c, 56 if bar % 8 == 1 else 52)
        if bar in RE: chord(bar, 2.5, 1.2, c, 42, top=3)
        root = V[c][1]
        put(ba, bar, 0, 2.2, root, 68 if bar % 2 else 63)
        if bar % 4 == 2 and not lastbar: put(ba, bar, 2.5, 1.1, root, 54)          # second note only every 4th bar
        if bar % 8 == 7: put(ba, bar, 3.5, .45, root + 7 if root < 44 else root - 5, 50)
    # drums: soft kick, lazy rim; every 8th bar the groove trips and leaves a hole
    if lastbar:
        put(dr, bar, 0, .3, 36, 58); put(dr, bar, 1, .3, 37, 40, lag=.035); put(dr, bar, 3.5, .3, 37, 30, lag=.03)
    else:
        put(dr, bar, 0, .3, 36, 60); put(dr, bar, 2.5, .3, 36, 46 + (bar % 2) * 4)
        if bar % 4 == 3: put(dr, bar, 3.5, .3, 36, 38)
        put(dr, bar, 1, .3, 37, 42, lag=.035)
        if bar not in (4, 28): put(dr, bar, 3, .3, 37, 44 if bar % 2 else 40, lag=.04)   # bar 4/28: rim 'forgets' the 4
        else: put(dr, bar, 3.5, .3, 37, 34, lag=.03)
    # hats (voll): swung eighths, very soft, with gaps
    for k in range(8):
        b = k * .5
        if lastbar and b >= 1.5: continue
        if k % 2 == 1 and r.random() < .18: continue
        put(hh, bar, b, .2, 42, (62 if k % 2 == 0 else 46) + (4 if k == 4 else 0), lag=.01)
    if bar % 4 == 2: put(hh, bar, 3.5, .4, 46, 40)

# ---- kalimba motif 'tiptoe': three steps up, a hole where the arrival should be, then the late leap
def K(bar, seq):
    for beat, dur, p, v in seq: put(ka, bar, beat, dur, p, v, lag=.015)
tip = lambda v=62: [(1.5, .35, 69, v - 8), (2, .35, 72, v - 4), (2.5, .35, 74, v)]
for b0 in (1, 25):
    K(b0,     tip() + [(3.5, 1.2, 79, 66)])
    K(b0 + 1, [(1 if b0 == 1 else 1.5, .9 if b0 == 1 else .45, 76, 58), (2.5, .4, 74, 52), (3, 1.0, 72, 56)])   # A'': the E is late
    K(b0 + 4, tip(58) + [(3.5, 1.0, 76, 62)])
    K(b0 + 5, [(1, .7, 75, 58), (2.5, .4, 74, 50), (3, .8, 72, 54)])
    K(b0 + 6, [(0, 1.5, 69, 56)])
K(9,  tip() + [(3.5, .12, 78, 50), (3.62, 1.1, 79, 64)])    # A': the leap slips a semitone short and corrects itself
K(10, [(1, .9, 76, 56), (2.5, .4, 74, 50), (3, 1.0, 69, 54)])
K(13, tip(58))                                              # ... and this time it never arrives
for b0, low in ((17, 71), (21, 68)):                        # B: calmer falling line; the answer sinks with the Db chord
    K(b0,     [(.5, .4, 79, 54), (1, 1.4, 76, 60), (3, .4, 72, 52), (3.5, .45, 69, 54)])
    K(b0 + 1, [(2, 1.3, low, 58)])

# ---- voll: muted guitar answers in the holes (below the kalimba), sparse felt-piano colour
def G(bar, seq):
    for beat, dur, p, v in seq: put(gt, bar, beat, dur, p, v + 10, lag=.02)
G(3,  [(2.5, .3, 62, 52), (3, .3, 65, 56), (3.5, .5, 69, 58)])
G(4,  [(1, .3, 67, 54), (1.5, .3, 65, 50), (2.5, .6, 61, 56)])
G(7,  [(1.5, .3, 62, 50), (2, .3, 65, 54), (3, .5, 69, 56)])
G(8,  [(1, .4, 70, 54), (2.5, .3, 69, 50), (3.5, .5, 64, 54)])
G(11, [(2.5, .3, 62, 52), (3, .3, 65, 56), (3.5, .5, 69, 58)])
G(12, [(1, .3, 67, 54), (2.5, .3, 65, 50), (3, .6, 61, 56)])
G(15, [(2, .3, 62, 50), (2.5, .3, 65, 52), (3.5, .5, 70, 56)])
G(16, [(1, .4, 67, 52), (2.5, .4, 65, 54), (3.5, .4, 61, 52)])
G(19, [(1.5, .3, 64, 50), (2, .3, 67, 54), (2.5, .5, 71, 56)])
G(20, [(1, .4, 69, 54), (2.5, .3, 65, 50), (3, .5, 61, 54)])
G(23, [(1.5, .3, 62, 50), (2, .3, 65, 54), (3, .5, 70, 56)])
G(24, [(1, .4, 67, 52), (2.5, .3, 64, 50), (3.5, .4, 61, 52)])
G(27, [(2.5, .3, 62, 52), (3, .3, 65, 56), (3.5, .5, 69, 58)])
G(28, [(1, .3, 67, 54), (1.5, .3, 65, 50), (2.5, .6, 61, 56)])
G(31, [(1.5, .3, 62, 50), (2, .3, 65, 54), (3, .5, 69, 56)])
G(32, [(1, .4, 69, 52), (2.5, .5, 64, 50)])
for bar, dy in ((3, (77, 81)), (7, (74, 77)), (11, (74, 81)), (15, (74, 77)), (19, (74, 79)), (23, (77, 81)), (27, (77, 81)), (31, (74, 77))):
    for p in dy: put(pn, bar, 0.5, 2.2, p, 50 + (p == dy[1]) * 4, lag=.03)       # soft high dyad in the kalimba's holes

# ================= symbolic report =================
NN = 'C Db D Eb E F Gb G Ab A Bb B'.split()
nm = lambda p: NN[p % 12] + str(p // 12 - 1)
if '-v' in sys.argv:
    for bar in range(1, BARS + 1):
        row = []
        for q in range(4):
            t = (bar - 1) * 4 + q + .75                    # sample late in the beat (after swung off-beat entries)
            snd = sorted({(p, tr) for b, d, p, tr in LOG if b <= t < b + d} | {(p, tr) for b, d, p, tr in LOG if b - BARS * 4 <= t < b + d - BARS * 4})
            ps = [p for p, _ in snd]; flag = ''
            for i, (p, tr) in enumerate(snd):
                for p2, tr2 in snd[i + 1:]:
                    if (p2 - p) in (1, 13) and tr != tr2 and 'bass' not in (tr,): flag += ' !%s/%s' % (nm(p), nm(p2))
            row.append(' '.join(nm(p) for p in ps) + flag)
        c = FORM[bar - 1]; print('%2d %-12s| %s' % (bar, c if isinstance(c, str) else '/'.join(c), ' | '.join(row)))
mel = {int(b // 4) + 1 for b, d, p, tr in LOG if tr == 'kalimba'}
print('kalimba bars: %d of %d' % (len(mel), BARS), sorted(mel))

# ================= render with own post-processing (seamless: everything is circular) =================
SR = 44100; L = BARS * 4; n = int(round(L * 60 / BPM * SR))
circ = lambda sos, x: sosfilt(sos, np.vstack([x, x]), axis=0)[len(x):]
def wobble(x):                                             # tape wow: whole cycles per loop, identical for both stems
    t = np.arange(n) / n
    d = SR * (.0011 * np.sin(2 * np.pi * 43 * t) + .0006 * np.sin(2 * np.pi * 17 * t + 1) + .00005 * np.sin(2 * np.pi * 610 * t))
    pos = (np.arange(n) - d - d.min()) % n; i = pos.astype(int); f = (pos - i)[:, None]
    return x[i] * (1 - f) + x[(i + 1) % n] * f
def crackle():
    g = np.random.default_rng(3); c = np.zeros((n, 2))
    k = g.integers(0, n, int(n / SR * 5)); a = g.exponential(.012, len(k)) * g.choice([-1, 1], len(k))
    c[k, 0] += a; c[k, 1] += a * g.uniform(.3, 1, len(k))
    c = circ(butter(2, [900, 5000], 'bandpass', fs=SR, output='sos'), c) * 3
    hiss = circ(butter(1, [300, 3500], 'bandpass', fs=SR, output='sos'), g.normal(0, .0009, (n, 2)))
    return c + hiss
def process(x):
    x = circ(butter(2, 45, 'highpass', fs=SR, output='sos'), x)
    x = circ(butter(2, 6500, 'lowpass', fs=SR, output='sos'), x)      # dusty top
    return wobble(x)
sat = lambda x: np.tanh(x * 1.6) / 1.6

solo = [a.split('=')[1] for a in sys.argv if a.startswith('solo=')]
if solo:                                                   # level check of single tracks
    for t in s.tr:
        x = process(s._wav([t], f'{NAME}-solo', L, SF[0])); print('  solo %-8s rms %.1f dB  peak %.1f dB' % (t.name, 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9), 20 * np.log10(np.abs(x).max() + 1e-9)))
    sys.exit()
st = {k: process(s._wav([t for t in s.tr if t.stem == k], f'{NAME}-{k}', L, SF[0])) for k in ('ruhig', 'voll')}
g = .07 / np.sqrt((sum(st.values()) ** 2).mean())
st = {k: sat(x * g) for k, x in st.items()}
st['ruhig'] = st['ruhig'] + crackle()
mix = st['ruhig'] + st['voll']; pk = np.abs(mix).max(); g2 = min(1, .9 / pk)
for k, x in (('', mix), ('-ruhig', st['ruhig']), ('-voll', st['voll'])):
    wavfile.write(f'_t{NAME}.wav', SR, (np.clip(x * g2, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'_t{NAME}.wav', '-b:a', '128k', f'{NAME}{k}.mp3'], check=True)
os.remove(f'_t{NAME}.wav')
y = mix.mean(1) * g2; S = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); T = S.sum(); band = lambda a, b: 100 * S[(f >= a) & (f < b)].sum() / T
bar = int(4 * 60 / BPM * SR); db = lambda z: 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9)
print(NAME, '%.1f s' % (n / SR), 'peak %.2f' % (pk * g2), 'bands%%: <120:%.0f 120-300:%.0f 300-1k:%.0f 1-3k:%.0f 3-8k:%.0f' % (band(0, 120), band(120, 300), band(300, 1000), band(1000, 3000), band(3000, 8000)))
for k in ('ruhig', 'voll'):
    z = st[k].mean(1) * g2; print('%-6s rms %.1f dB | per bar:' % (k, db(z)), ' '.join('%.0f' % db(z[i * bar:(i + 1) * bar]) for i in range(BARS)))
print('seam: last 5 ms rms %.4f, first 5 ms rms %.4f, jump %.4f' % (np.sqrt((y[-220:] ** 2).mean()), np.sqrt((y[:220] ** 2).mean()), abs(y[0] - y[-1])))
for t in s.tr: on = [e for _, _, e in t.ev if e.type == 'note_on']; print(f'  {t.name}: {len(on)} notes, {len(on) / BARS:.1f}/bar, range {min(e.note for e in on)}-{max(e.note for e in on)}')
