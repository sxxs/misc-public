"""Bergkoenig auf Socken - relaxed lo-fi / light-funk arrangement of Grieg, In the Hall of the Mountain King (1875, PD),
written from the original melody. 36 bars, 92 bpm, B minor / D major. Form A(12) B(8) A'(12) breather(4). No accelerando."""
import sys, os, subprocess, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
from studio import Song, SF

NAME, BARS, BPM, SW = 'bergkoenig', 36, 92, 0.07
s = Song(bpm=BPM, swing=0, seed=11)
LOG = []
def sw(b): return b + SW if abs(b % 1 - .5) < .01 else b
def put(t, bar, beat, dur, pitch, vel, lag=0.0):
    t.note((bar - 1) * 4 + sw(beat) + lag, dur, pitch, vel)
    if not t.drums: LOG.append(((bar - 1) * 4 + beat, dur, pitch, t.name))

fg = s.track('fagott', program=70, vol=112, pan=56, reverb=35, stem='ruhig')
ka = s.track('kalimba', program=108, vol=118, pan=74, reverb=50, stem='ruhig')
rh = s.track('rhodes', program=4, vol=64, pan=50, reverb=40, chorus=20, stem='ruhig')
ba = s.track('bass', program=33, vol=68, pan=64, reverb=8, stem='ruhig')
dr = s.track('drums', vol=70, reverb=20, stem='ruhig', drums=True)
gt = s.track('gitarre', program=28, vol=112, pan=36, reverb=35, stem='voll')
k2 = s.track('kalimba2', program=108, vol=96, pan=88, reverb=60, stem='voll')
f2 = s.track('fagott2', program=70, vol=70, pan=44, reverb=45, stem='voll')
hh = s.track('hats', vol=112, reverb=15, stem='voll', drums=True)

# ---- Grieg's theme as semitones above B (e = eighth, q = quarter, h = half), 12 bars
e, q, h = .5, 1, 2
m1 = [(0, e, 0), (.5, e, 2), (1, e, 3), (1.5, e, 5), (2, e, 7), (2.5, e, 3), (3, q, 7)]          # B C# D E F# D F#-
m2 = [(0, e, 6), (.5, e, 2), (1, q, 6), (2, e, 5), (2.5, e, 1), (3, q, 5)]                       # E# C# E#- E C E-
m3 = [(0, e, 0), (.5, e, 2), (1, e, 3), (1.5, e, 5), (2, e, 7), (2.5, e, 3), (3, e, 7), (3.5, e, 12)]  # B C# D E F# D F# B'
m4 = [(0, e, 10), (.5, e, 7), (1, e, 3), (1.5, e, 7), (2, h, 10)]                                # A F# D F# A--
m5 = [(0, e, 7), (.5, e, 9), (1, e, 11), (1.5, e, 12), (2, e, 14), (2.5, e, 11), (3, q, 14)]     # F# G# A# B C# A# C#-
m6 = [(0, e, 15), (.5, e, 11), (1, q, 15), (2, e, 14), (2.5, e, 11), (3, q, 14)]                 # D A# D- C# A# C#-
m8 = [(0, e, 15), (.5, e, 11), (1, q, 15), (2, h, 14)]                                           # D A# D- C#--
m12 = [(0, e, 10), (.5, e, 7), (1, e, 3), (1.5, e, 7), (2, h, 0)]                                # A F# D F# B--
THEME = [m1, m2, m3, m4, m5, m6, m5, m8, m1, m2, m3, m12]

def lead(t, bar, cell, base, v=0, lag=.012):
    for beat, d, st in cell:
        acc = 2 if d == h else 8 if d == q else (4 if beat % 1 == 0 else 0)                 # long notes are the goals of each cell
        put(t, bar, beat, {e: .3, q: .78, h: 1.7}[d], base + st, 70 + acc + v + (3 if beat == 0 else 0), lag)

# ---- harmony
V = {'Bm9': ([54, 57, 61], 35), 'C#7': ([53, 59, 63], 37), 'C7': ([52, 58, 62], 36), 'Gmaj9': ([57, 59, 62], 43),
     'F#9': ([52, 56, 58, 61], 42), 'F#7b13': ([52, 58, 62], 42), 'F#7': ([52, 58, 61], 42), 'G/A': ([55, 59, 62], 45),
     'Dmaj9': ([54, 57, 59, 64], 38), 'Bm7': ([54, 57, 59, 62], 35), 'A13': ([55, 59, 61, 66], 45), 'Em9': ([54, 55, 59, 62], 40)}
HA  = ['Bm9', ('C#7', 'C7'), 'Bm9', 'Gmaj9', 'F#9', ('F#7b13', 'F#7'), 'F#9', ('F#7b13', 'F#7'), 'Bm9', ('C#7', 'C7'), 'Bm9', ('Gmaj9', 'G/A')]
HB  = ['Dmaj9', 'Bm7', 'Gmaj9', 'A13', 'Dmaj9', 'Bm7', 'Em9', 'F#7b13']
HA2 = HA[:11] + ['Gmaj9']
HX  = ['Bm9', 'Gmaj9', 'Em9', ('F#7b13', 'F#7')]
FORM = HA + HB + HA2 + HX

def chord(bar, beat, dur, name, vel):
    for i, p in enumerate(V[name][0]): put(rh, bar, beat, dur, p, vel - 3 + 2 * i, lag=.02 + i * .012)
r = s.r
for bar, c in enumerate(FORM, 1):
    sec = 'A' if bar <= 12 else 'B' if bar <= 20 else 'A2' if bar <= 32 else 'X'
    trip = bar in (12, 20, 32, 36)                                          # groove leaves a hole at section ends
    if isinstance(c, tuple):
        chord(bar, 0, 1.4, c[0], 50); chord(bar, 2, 1.4, c[1], 48)
        put(ba, bar, 0, .9, V[c[0]][1], 64); put(ba, bar, 2, .9, V[c[1]][1], 60)
    else:
        long = sec in ('B', 'X')
        chord(bar, 0, 2.2 if long else 1.1, c, 50)
        if not trip: chord(bar, 2.5, 1.2 if long else .7, c, 42)
        root = V[c][1]
        put(ba, bar, 0, .8, root, 66)                                       # short muted notes: one, the push on 3+, rarely an octave pop
        if not trip: put(ba, bar, 2.5, .6, root, 56)
        if bar % 4 == 3 and sec != 'B': put(ba, bar, 3.5, .3, root + 12, 46)
    put(dr, bar, 0, .3, 36, 58)
    put(dr, bar, 1, .3, 37, 40, lag=.03)
    if not trip:
        put(dr, bar, 2.5, .3, 36, 46)
        if bar % 2 == 0: put(dr, bar, 1.5, .3, 36, 34)
        put(dr, bar, 3, .3, 37, 42, lag=.03)
    else: put(dr, bar, 3.5, .3, 37, 32, lag=.03)
    for k in range(8):                                                      # voll: soft hats with gaps
        if trip and k >= 3: continue
        if k % 2 == 1 and r.random() < .15: continue
        put(hh, bar, k * .5, .2, 42, 58 if k % 2 == 0 else 44, lag=.01)
    if not trip and sec != 'B':                                             # voll: two muted guitar chucks per bar on the off-beats
        top = V[c[0] if isinstance(c, tuple) else c][0][-2:]
        if isinstance(c, tuple): top2 = V[c[1]][0][-2:]
        else: top2 = top
        for p in top: put(gt, bar, 1.5, .18, p + 12, 62, lag=.015)
        for p in top2: put(gt, bar, 3.5, .18, p + 12, 56, lag=.015)

# ---- A: bassoon has the tune (a-phrases B3..B4, dominant phrase an octave lower than a literal continuation: F#3..D4)
for i, cell in enumerate(THEME):
    lead(fg, 1 + i, cell, 59 - (12 if 4 <= i <= 7 else 0), v=-3 if 4 <= i <= 7 else 0)
# ---- A': kalimba takes the a-phrase, bassoon answers with the dominant phrase, both in octaves for the last four bars
for i, cell in enumerate(THEME):
    bar = 21 + i
    if i < 4: lead(ka, bar, cell, 71)
    elif i < 8: lead(fg, bar, cell, 47, v=-2)
    else: lead(fg, bar, cell, 59, v=-4); lead(ka, bar, [(b, d, 12 if (i == 11 and b == 2) else st) for b, d, st in cell], 71, v=-10, lag=.02)

# ---- B: own warm tune in D major on the kalimba; its last bar quotes Grieg's 'D A# D C#' cell as the way home
def K(t, bar, seq, v=0):
    for beat, d, p, vel in seq: put(t, bar, beat, d, p, vel + v, lag=.015)
b1 = [(0, .4, 69, 66), (.5, .4, 74, 70), (1, 1.3, 78, 78), (2.5, .4, 76, 68), (3, .9, 74, 72)]             # A D F#-. E D-
b2 = [(.5, .4, 74, 66), (1, .4, 76, 70), (1.5, 1.2, 78, 76), (3, .9, 74, 70)]                               # (rest) D E F#~ D
b3 = [(0, .4, 67, 66), (.5, .4, 71, 70), (1, 1.3, 74, 76), (2.5, .4, 76, 68), (3, .9, 78, 74)]             # G B D-. E F#-
b4 = [(.5, .4, 76, 68), (1, .9, 73, 72), (2, 1.8, 69, 70)]                                                  # (rest) E C#- A--
b6 = [(.5, .4, 74, 66), (1, .4, 76, 70), (1.5, 1.2, 78, 76), (3, .9, 81, 74)]                               # (rest) D E F#~ A
b7 = [(0, .4, 79, 72), (.5, .4, 78, 68), (1, 1.3, 76, 76), (2.5, .4, 74, 66), (3, .9, 71, 70)]             # G F# E-. D B-
b8 = [(.5, .4, 73, 66), (1, .9, 74, 74), (2, .9, 73, 70), (3, .9, 70, 68)]                                  # (rest) C# D- C#- A#-
BT = [b1, b2, b3, b4, b1, b6, b7, b8]
for i, cell in enumerate(BT): K(ka, 13 + i, cell, v=16)
# voll in B: bassoon hums guide tones underneath
for bar, p in ((13, 54), (14, 57), (15, 59), (16, 61), (17, 57), (18, 59), (19, 59), (20, 58)):
    put(f2, bar, 0, 3.4, p, 50, lag=.03)
# voll in A: kalimba echoes the tail of the long notes; breather: a memory of bar 4
for bar in (4, 12): K(k2, bar, [(3, .3, 81, 52), (3.5, .4, 78, 48)])
for bar in (8,): K(k2, bar, [(3, .3, 73, 50), (3.5, .4, 70, 46)])
for bar in (24,): K(k2, bar, [(3, .3, 69, 50), (3.5, .4, 66, 46)], v=0)
K(ka, 34, [(0, .3, 81, 52), (.5, .3, 78, 48), (1, .3, 74, 48), (1.5, .3, 78, 50), (2, 1.6, 81, 56)])      # breather: A F# D F# A, far away
K(k2, 35, [(2, .4, 79, 46), (3, 1.0, 76, 46)])

# ================= symbolic report =================
NN = 'C C# D D# E F F# G G# A A# B'.split(); nm = lambda p: NN[p % 12] + str(p // 12 - 1)
if '-v' in sys.argv:
    print('THEME (bassoon):'); 
    for i, cell in enumerate(THEME): print('  T%2d  ' % (i + 1) + ' '.join(nm(59 - (12 if 4 <= i <= 7 else 0) + st) + {e: '', q: '-', h: '--'}[d] for _, d, st in cell))
    print('B THEME (kalimba):')
    for i, cell in enumerate(BT): print('  T%2d  ' % (13 + i) + ' '.join('%s@%g(%g)' % (nm(p), b, d) for b, d, p, _ in cell))
    for bar in range(1, BARS + 1):
        row = []
        for qq in range(8):
            t = (bar - 1) * 4 + qq * .5 + .2
            snd = sorted({(p, tr) for b, d, p, tr in LOG if b <= t < b + d})
            flag = ''
            for i, (p, tr) in enumerate(snd):
                for p2, tr2 in snd[i + 1:]:
                    if (p2 - p) in (1, 13) and tr != tr2 and tr != 'bass': flag += '!%s/%s ' % (nm(p), nm(p2))
            if flag: row.append('%g: %s[%s]' % (qq * .5, flag, ' '.join(nm(p) for p, _ in snd)))
        c = FORM[bar - 1]
        if row: print('%2d %-12s| %s' % (bar, c if isinstance(c, str) else '/'.join(c), ' | '.join(row)))

# ================= render (circular post-processing, lighter than a full lo-fi treatment so the lead stays clear) =================
SR = 44100; L = BARS * 4; n = int(round(L * 60 / BPM * SR))
circ = lambda sos, x: sosfilt(sos, np.vstack([x, x]), axis=0)[len(x):]
def wobble(x):
    t = np.arange(n) / n; d = SR * (.0007 * np.sin(2 * np.pi * 41 * t) + .0004 * np.sin(2 * np.pi * 13 * t + 1))
    pos = (np.arange(n) - d - d.min()) % n; i = pos.astype(int); f = (pos - i)[:, None]
    return x[i] * (1 - f) + x[(i + 1) % n] * f
def process(x): return wobble(circ(butter(2, [45, 7500], 'bandpass', fs=SR, output='sos'), x))
sat = lambda x: np.tanh(x * 1.4) / 1.4
db = lambda z: 20 * np.log10(np.sqrt((z ** 2).mean()) + 1e-9)
bar_n = int(4 * 60 / BPM * SR)
if 'check' in sys.argv:                                    # lead against the rest of the ruhig stem, per section
    ld = process(s._wav([fg, ka], f'{NAME}-c', L, SF[0])).mean(1); rest = process(s._wav([rh, ba, dr], f'{NAME}-c', L, SF[0])).mean(1)
    bs = process(s._wav([ba], f'{NAME}-c', L, SF[0])).mean(1)
    for nm_, a, b in (('A', 0, 12), ('B', 12, 20), ("A'", 20, 32), ('X', 32, 36)):
        print('  %-2s lead %.1f dB, rest %.1f dB, bass %.1f dB' % (nm_, db(ld[a * bar_n:b * bar_n]), db(rest[a * bar_n:b * bar_n]), db(bs[a * bar_n:b * bar_n])))
    sys.exit()
st = {k: process(s._wav([t for t in s.tr if t.stem == k], f'{NAME}-{k}', L, SF[0])) for k in ('ruhig', 'voll')}
g = .07 / np.sqrt((sum(st.values()) ** 2).mean()); st = {k: sat(x * g) for k, x in st.items()}
mix = st['ruhig'] + st['voll']; pk = np.abs(mix).max(); g2 = min(1, .9 / pk)
for k, x in (('', mix), ('-ruhig', st['ruhig']), ('-voll', st['voll'])):
    wavfile.write(f'_t{NAME}.wav', SR, (np.clip(x * g2, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'_t{NAME}.wav', '-b:a', '128k', f'{NAME}{k}.mp3'], check=True)
os.remove(f'_t{NAME}.wav')
y = mix.mean(1) * g2; S = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / SR); T = S.sum(); band = lambda a, b: 100 * S[(f >= a) & (f < b)].sum() / T
print(NAME, '%.1f s' % (n / SR), 'peak %.2f' % (pk * g2), 'bands%%: <120:%.0f 120-300:%.0f 300-1k:%.0f 1-3k:%.0f 3-8k:%.0f' % (band(0, 120), band(120, 300), band(300, 1000), band(1000, 3000), band(3000, 8000)))
for k in ('ruhig', 'voll'):
    z = st[k].mean(1) * g2; print('%-6s rms %.1f dB | per bar:' % (k, db(z)), ' '.join('%.0f' % db(z[i * bar_n:(i + 1) * bar_n]) for i in range(BARS)))
print('seam: jump %.4f' % abs(y[0] - y[-1]))
for t in s.tr: on = [m for _, _, m in t.ev if m.type == 'note_on']; print(f'  {t.name}: {len(on)} notes, {len(on) / BARS:.1f}/bar, range {min(m.note for m in on)}-{max(m.note for m in on)}')
