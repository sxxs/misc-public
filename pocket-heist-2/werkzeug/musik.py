"""Composes and renders the score of Pocket Heist 2: python musik.py <work folder>
Needs mido, numpy, scipy, fluidsynth, ffmpeg and the sound library MuseScore General (MIT, package musescore-general-soundfont).

Two themes that answer each other. A: a short sneaking riff for guitar and pizzicato, it always stops before the last note.
B: a slow line for the cello. 32 bars: A, B | A, B with company | both at once | the bass has the riff, build-up.
Three stems of the same length run in step (audio.js): grund (bass, chords, both themes), schlag (drums), alarm (strings, brass, taiko).
"""
import mido, os, random, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt
SF = '/usr/share/sounds/sf3/MuseScore_General_Full.sf3'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klang', 'musik')
W = sys.argv[1]; SR = 44100; BPM = 112; BARS = 32; BEATS = BARS * 4; N = int(round(BEATS * 60 / BPM * SR)); SWING = .055
r = random.Random(7); rng = np.random.default_rng(7)

class T:
    all = []
    def __init__(s, stem, prog, gain=0, pan=0, rev=.15, drums=False, bank=0):
        s.__dict__.update(stem=stem, prog=prog, gain=gain, pan=pan, rev=rev, drums=drums, bank=bank, ev=[]); T.all.append(s)
    def n(s, beat, dur, p, v=84):
        b = beat + (SWING if abs(beat % 1 - .5) < .02 else SWING * .6 if abs(beat % .5 - .25) < .02 else 0) + r.gauss(0, .005)
        s.ev += [(max(0, b), 1, 'on', p, int(np.clip(v + r.gauss(0, 4), 1, 127))), (max(0, b) + dur, 0, 'off', p, 0)]
    def line(s, bar, notes, tr=0, v=84):
        for x in notes: s.n(bar * 4 + x[0], x[1], x[2] + tr, v + (x[3] if len(x) > 3 else 0))
    def cc(s, beat, c, v): s.ev.append((beat, .5, 'cc', c, int(v)))
    def wav(s, k):
        m = mido.MidiFile(ticks_per_beat=480); t = mido.MidiTrack(); m.tracks.append(t); ch = 9 if s.drums else 0
        t.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(BPM)))
        t.append(mido.Message('program_change', channel=ch, program=s.prog))
        ev = sorted([(b + q * BEATS, o, a, x, y) for q in (0, 1) for b, o, a, x, y in s.ev], key=lambda e: e[:2]); last = 0 # twice, the second pass is kept: tails wrap round
        for b, o, a, x, y in ev:
            tk = int(b * 480); d = max(0, tk - last); last = max(last, tk)
            t.append(mido.Message('control_change', channel=ch, control=x, value=y, time=d) if a == 'cc' else mido.Message('note_' + a, channel=ch, note=x, velocity=y, time=d))
        f = f'{W}/t{k}'; m.save(f + '.mid')
        subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.5', '-r', str(SR), '-o', 'synth.reverb.active=0', '-o', 'synth.chorus.active=0', '-F', f + '.wav', SF, f + '.mid'], check=True, stderr=subprocess.DEVNULL)
        x = wavfile.read(f + '.wav')[1].astype(float) / 32768
        return np.vstack([x, np.zeros((max(0, 2 * N - len(x)), 2))])[N:2 * N]

def norm(x, db): return x * 10 ** (db / 20) / (np.sqrt((x[np.abs(x).max(1) > 1e-4] ** 2).mean()) + 1e-9)
def pan(x, p): m = x.mean(1); g = np.array([np.cos((p + 1) * np.pi / 4), np.sin((p + 1) * np.pi / 4)]); return .35 * x + .92 * m[:, None] * g
def loopconv(x, ir): # reverb of a loop: what rings on past the end belongs to the beginning
    y = np.stack([fftconvolve(np.tile(x[:, c], 2), ir[:, c])[N:2 * N] for c in (0, 1)], 1); return y
t = np.arange(int(2.6 * SR)) / SR # a tall concrete shaft: dark, wide, a slightly late first reflection
IR = rng.standard_normal((len(t), 2)) * (np.exp(-t / .5) * np.clip(t / .03, 0, 1))[:, None]; IR = sosfilt(butter(2, [170, 4200], 'bandpass', fs=SR, output='sos'), IR, axis=0); IR /= np.sqrt((IR ** 2).sum(0))

# ---------------------------------------------------------------- material (d minor, octave of the guitar)
A1 = [(0, .4, 62), (.5, .4, 62, -10), (1, .4, 65), (1.5, .4, 62, -8), (2.5, .4, 68, 4), (3, .8, 69, 8)]     # da da di da . ba DAA
A2 = [(.5, .4, 72, 4), (1, .4, 69), (1.5, .4, 68), (2, .4, 67), (2.5, .4, 65), (3, .7, 62, 6)]              # and slides back down
A4 = [(.5, .4, 65), (1, .4, 67), (1.5, .4, 68), (2, 1.3, 69, 10)]                                           # left open
B = [(0, 2, 74), (2, 1, 72), (3, 1, 70), (4, 2.9, 69, -4), (7, 1, 72, -4), (8, 2, 70), (10, 1, 69), (11, 1, 67), (12, 2, 69), (14, 1.8, 64, -8)]
B2 = [(0, 2, 74), (2, 1, 77), (3, 1, 76), (4, 2.9, 72, -4), (7, 1, 69, -4), (8, 2, 70), (10, 1, 74), (11, 1, 72), (12, 2, 73, 4), (14, 1.8, 76, -4)]
SEQ = {'Dm': A1, 'Bb': [(0, .4, 62), (.5, .4, 62, -10), (1, .4, 65), (1.5, .4, 62, -8), (2.5, .4, 69, 4), (3, .8, 70, 8)],
  'Gm': [(0, .4, 62), (.5, .4, 62, -10), (1, .4, 67), (1.5, .4, 62, -8), (2.5, .4, 69, 4), (3, .8, 70, 8)], 'A7': [(0, .4, 61), (.5, .4, 61, -10), (1, .4, 64), (1.5, .4, 61, -8), (2.5, .4, 68, 4), (3, .8, 69, 8)]}
CB = [(0, 2, 77), (2, 1, 76), (3, 1, 74), (4, 2.9, 74), (7, 1, 72), (8, 2, 70), (10, 1, 69), (11, 1, 67), (12, 2, 69), (14, 2, 73),
  (16, 2, 77), (18, 1, 76), (19, 1, 74), (20, 2.9, 77), (23, 1, 79), (24, 2, 79), (26, 1, 77), (27, 1, 74), (28, 2, 76, 6), (30, 1.8, 73)]
CH = {'Dm': (38, [57, 62, 65]), 'Bb': (34, [58, 62, 65]), 'F': (41, [57, 60, 65]), 'Gm': (43, [58, 62, 67]), 'A7': (33, [55, 61, 64]), 'E7b9': (40, [56, 62, 65])}
FORM = 'Dm Dm Dm A7 Bb F Gm A7 Dm Dm Dm A7 Bb F Gm A7 Dm Bb Gm A7 Dm Bb Gm A7 Dm Dm Gm Gm Bb E7b9 A7 A7'.split()

git = T('grund', 28, -20, -.18, .16); clean = T('grund', 27, -23, .1, .22); piz = T('grund', 45, -22, .28, .3); mar = T('grund', 12, -27, .35, .3)
cel = T('grund', 42, -17.5, .12, .34); cel2 = T('grund', 48, -24, -.1, .45); klar = T('grund', 71, -24, -.3, .3)
bas = T('grund', 32, -19, 0, .06); vib = T('grund', 11, -26, .4, .4); pad = T('grund', 49, -31, 0, .5); snap = T('grund', 0, -27, .15, .35, True)
kit = T('schlag', 0, -21, 0, .12, True); hat = T('schlag', 0, -30, .25, .1, True); kong = T('schlag', 0, -27, -.35, .22, True)
trem = T('alarm', 44, -21, 0, .3); stab = T('alarm', 61, -23, -.12, .3); hoch = T('alarm', 48, -26, .2, .4); taik = T('alarm', 116, -20, 0, .25); tim = T('alarm', 47, -22, 0, .3)

def thema(bar, n, v=86, oct=0): git.line(bar, n, -12 + oct, v); clean.line(bar, n, oct, v - 14); piz.line(bar, n, oct, v - 4)
for b in (0, 8):
    for i, m in enumerate((A1, A2, A1, A4)): thema(b + i, m); (b and mar.line(b + i, m, 12, 70))
cel.line(4, B, -12, 82); cel.line(12, B2, -12, 88); klar.line(12, [(0, 3.8, 65), (4, 3.8, 65), (8, 3.8, 62), (12, 1.9, 64), (14, 1.8, 61)], 0, 62)
for i in range(4): git.line(12 + i, SEQ[FORM[12 + i]][:2] if FORM[12 + i] in SEQ else A1[:2], -12, 62) # the riff only nods while the cello speaks
for i in range(8): thema(16 + i, SEQ[FORM[16 + i]], 88 + i); mar.line(16 + i, SEQ[FORM[16 + i]], 12, 68)
cel.line(16, CB, -12, 92); cel2.line(16, CB, 0, 84); vib.line(20, [(0, 3, 69), (4, 3, 70), (8, 3, 70), (12, 3, 67)], 12, 60)
for i, m in enumerate((A1, A2)): bas.line(24 + i, m, -24, 104)                       # the bass steals the riff
bas.line(26, SEQ['Gm'], -24, 104); bas.line(27, [(x[0], x[1], x[2] + 5, *x[3:]) for x in A2], -24, 100)
klar.line(24, [(0, 2, 69), (2, 1, 68), (3, 1, 67), (4, 3.6, 65), (8, 2, 70), (10, 1, 69), (11, 1, 67), (12, 3.6, 62)], 0, 78)
for b, p in ((28, 70), (28.5, 70), (29, 68), (29.5, 74)): vib.n(b * 4 + .5, 1.6, p + 12, 66); vib.n(b * 4 + 1, 1.4, p + 9, 60)
for i in range(4): git.line(28 + i, [(0, .3, 62 + i), (.5, .3, 62 + i), (1.5, .3, 62 + i)], -12, 76 + 5 * i); piz.line(28 + i, [(0, .3, 62 + i), (.5, .3, 62 + i), (1.5, .3, 62 + i)], 0, 74 + 5 * i)
thema(31, [(2, .4, 69), (2.5, .4, 67), (3, .4, 65), (3.5, .4, 64)], 96)

for i, c in enumerate(FORM):
    R, V = CH[c]; b = i * 4; nxt = CH[FORM[(i + 1) % BARS]][0]
    if not 24 <= i < 28: # leaves the place after the two free
        for p, d, v, o in ((0, .9, 96, 0), (1.5, .4, 78, 0), (2.5, .4, 84, 7 if R + 7 < 48 else -5), (3.5, .4, 80, None)): bas.n(b + p, d, (nxt + (1 if nxt < R else -1)) if o is None else R + o, v)
    for p in V: pad.n(b, 4, p, 58)
    if i >= 4 and i not in (28, 29, 30, 31):
        for p in V: vib.n(b + 1.5, .3, p + 12, 42); clean.n(b + 1.5, .25, p, 46)
    snap.n(b + 1, .1, 37, 80); snap.n(b + 3, .1, 37, 92); snap.n(b + 1, .1, 39, 34); snap.n(b + 3, .1, 39, 44)
    for k in range(8): snap.n(b + k * .5, .1, 70, 60 if k % 2 else 38)
    # drums: a dry, light groove with a late kick; fills every eight bars
    if i not in (30, 31):
        for p, v in ((0, 104), (1.75, 70), (2.5, 94)): kit.n(b + p, .1, 36, v)
        for p in (1, 3): kit.n(b + p, .1, 38, 86)
        for p in (.75, 2.25, 3.75): kit.n(b + p, .1, 38, 26)
    for k in range(16): hat.n(b + k * .25, .08, 46 if k == 14 and i % 2 else 42, (78, 38, 62, 44)[k % 4])
    for p, k, v in ((.5, 63, 70), (1.25, 64, 62), (1.5, 62, 60), (2.75, 63, 72), (3.25, 64, 66), (3.5, 64, 74)): kong.n(b + p, .1, k, v)
    if i % 8 == 7:
        for k, q in enumerate((50, 50, 48, 48, 45, 45, 43, 41)): kit.n(b + 2 + k * .25, .1, q, 66 + 6 * k)
    if i % 8 == 0: kit.n(b, .1, 49, 70)
    # alarm: the same chords, but the semitone above the root never lets go
    for k in range(8): trem.n(b + k * .5, .45, R + 12 + (1 if k in (3, 6) else 0), 96 if k % 2 == 0 else 78); trem.n(b + k * .5, .45, R + 24 + (1 if k in (3, 6) else 0), 90)
    for p in (0, .75, 1.5, 2.5, 3): taik.n(b + p, .3, 45 if p in (0, 2.5) else 50, 108 if p == 0 else 86)
    for p in V: stab.n(b + 2.5, .22, p, 104); stab.n(b + 3, .4, p, 92)
    hoch.n(b, 3.9, max(V) + 12, 70); hoch.n(b, 3.9, max(V) + 13 if i % 2 else max(V) + 12, 60)
    tim.n(b, .5, R if R > 35 else R + 12, 100)
for x in (cel, cel2, klar): # breathing: every long note swells
    for b in np.arange(0, BEATS, .25): x.cc(b, 11, 92 + 26 * np.sin(np.pi * ((b / 4) % 1)))

def synthbass(): # an analogue-like voice under the double bass: harmonics that die the sooner the higher they are
    y = np.zeros(2 * N + SR * 4)
    for b, o, a, p, v in bas.ev:
        if a != 'on': continue
        d = next(e[0] for e in bas.ev if e[2] == 'off' and e[3] == p and e[0] > b) - b; q = np.arange(int((d * 60 / BPM + .12) * SR)) / SR; f = 440 * 2 ** ((p - 69) / 12)
        s = sum(np.sin(2 * np.pi * f * k * q * (1 + .0015 * (k % 2))) / k * np.exp(-q * (1.2 + .75 * k)) for k in range(1, 22)); s *= np.clip(q / .004, 0, 1) * np.clip((q[-1] - q) / .09, 0, 1) * v / 100
        for w in (0, N): i = int(b * 60 / BPM * SR) + w; y[i:i + len(s)] += s
    return np.stack([y[N:2 * N]] * 2, 1)
def puls(): # quiet electronic sixteenths, left and right in turn: the machine behind the heist
    y = np.zeros((2 * N + SR * 4, 2))
    for k in range(BEATS * 4):
        V = CH[FORM[k // 16]][1]; f = 440 * 2 ** ((V[(0, 2, 1, 2)[k % 4]] + 12 - 69) / 12); q = np.arange(int(.16 * SR)) / SR; cut = 5 + 4 * np.sin(2 * np.pi * k / 256)
        s = sum(np.sin(2 * np.pi * f * h * q) / h * np.exp(-h / cut) for h in range(1, 12, 2)) * np.exp(-q * 26) * np.clip(q / .003, 0, 1) * (.6 + .4 * (k % 4 == 0))
        for w in (0, N): i = int(k * 15 / BPM * SR) + w; y[i:i + len(s), k % 2] += s; y[i:i + len(s), 1 - k % 2] += .3 * s
    return y[N:2 * N]

stems = {k: np.zeros((N, 2)) for k in ('grund', 'schlag', 'alarm')}; send = {k: np.zeros((N, 2)) for k in stems}
with ThreadPoolExecutor(4) as pool: raw = list(pool.map(lambda q: q[1].wav(q[0]), enumerate(T.all)))
for k, x in enumerate(T.all):
    y = pan(norm(raw[k], x.gain), x.pan)
    if x is git: y = np.tanh(y * 7) / 7
    stems[x.stem] += y; send[x.stem] += y * x.rev; print(x.stem, x.prog, 'peak %.2f' % np.abs(y).max(), flush=True)
s = norm(synthbass(), -23); stems['grund'] += s; s = norm(puls(), -33); stems['grund'] += s; send['grund'] += .5 * s
hp = butter(2, 32, 'highpass', fs=SR, output='sos'); G = {'grund': .72, 'schlag': 1.15, 'alarm': .75}
for k in stems:
    x = stems[k] + .9 * loopconv(send[k], IR); x = sosfilt(hp, np.vstack([x, x]), axis=0)[N:]; x = np.tanh(x * G[k] * .9) / .9; print(k, 'rms %.3f peak %.2f' % (np.sqrt((x ** 2).mean()), np.abs(x).max()))
    m = x.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(N, 1 / SR); print('  <120 %.0f 120-300 %.0f 300-1k %.0f 1-3k %.0f 3-8k %.0f %%' % tuple(100 * S[(f >= a) & (f < b)].sum() / S.sum() for a, b in ((0, 120), (120, 300), (300, 1000), (1000, 3000), (3000, 8000))))
    print('  per bar dB', ' '.join('%.0f' % (20 * np.log10(np.sqrt((x[i * N // BARS:(i + 1) * N // BARS] ** 2).mean()) + 1e-9)) for i in range(BARS)))
    c = SR // 10; y = np.vstack([x[-c:], x, x[:c]]) # a tenth of a second more on both ends, so that the codec does no harm at the seam
    wavfile.write(f'{W}/{k}.wav', SR, (np.clip(y, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/{k}.wav', '-b:a', '128k', f'{OUT}/{k}.mp3'], check=True)
print('length', N / SR)
