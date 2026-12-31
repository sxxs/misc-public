"""What the game scores share: instruments, the hangar's reverb, the hum of the ship, the tape, the mix.
begin(folder, bpm, bars) first, then T(...) for every instrument, then mix(...).
"""
import mido, os, random, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, fftconvolve, sosfilt
SF = os.environ.get('MUSESCORE_SF', '/usr/share/sounds/sf3/MuseScore_General_Full.sf3')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klang', 'musik'); SR = 44100
def begin(w, bpm, bars):
    global W, BPM, BARS, BEATS, N, r, rng, IR
    W, BPM, BARS, BEATS = w, bpm, bars, bars * 4; N = int(round(BEATS * 60 / BPM * SR)); r = random.Random(7); rng = np.random.default_rng(7); os.makedirs(W, exist_ok=True); T.all.clear()
    t = np.arange(int(5.5 * SR)) / SR # a hangar with nobody in it: long, dark, wide
    IR = rng.standard_normal((len(t), 2)) * (np.exp(-t / 1.15) * np.clip(t / .05, 0, 1))[:, None]; IR = sosfilt(butter(2, [150, 3300], 'bandpass', fs=SR, output='sos'), IR, axis=0); IR /= np.sqrt((IR ** 2).sum(0))

class T:
    all = []
    def __init__(s, stem, prog, gain=0, pan=0, rev=.15, drums=False, bank=0):
        s.__dict__.update(stem=stem, prog=prog, gain=gain, pan=pan, rev=rev, drums=drums, bank=bank, ev=[]); T.all.append(s)
    def n(s, beat, dur, p, v=84):
        b = beat + r.gauss(0, .008)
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
hz = lambda p: 440 * 2 ** ((p - 69) / 12)
def drone(): # the ship itself: detuned strings of electricity on d and a, the light on them comes and goes with the loop
    q = np.arange(N) / SR; T0 = N / SR; y = np.zeros((N, 2)); rund = lambda f: round(f * T0) / T0 # whole periods, so that the seam is silent
    for f0, g in ((hz(26), .8), (hz(38), 1), (hz(45), .5)):
        for h in range(1, 14):
            hell = (.5 + .5 * np.sin(2 * np.pi * q * 3 / T0 + h * .5)) ** 1.5 if h > 3 else 1
            for d, ch in ((-.13, 0), (.11, 1), (.02, 0), (-.03, 1)): y[:, ch] += g / h ** 1.35 * hell * np.sin(2 * np.pi * rund(f0 * h + d * h) * q + h * ch * 1.7)
    return y
def puls(grundton): # eighths of a quiet sequencer on the open fifths, its filter opens towards the middle; grundton: a bass note for each bar
    y = np.zeros((2 * N + SR * 6, 2))
    for k in range(BEATS * 2):
        R = grundton[k // 8]; p = R + (24, 31, 36, 31, 38, 31, 36, 31)[k % 8]; q = np.arange(int(.5 * SR)) / SR; cut = 2.2 + 3.5 * np.sin(np.pi * k / (BEATS * 2)) ** 2
        s = sum(np.sin(2 * np.pi * hz(p) * h * q * (1 + .001 * h)) / h * np.exp(-h / cut) for h in range(1, 14)) * np.exp(-q * 8) * np.clip(q / .006, 0, 1)
        for e in range(4): # echo on dotted eighths, from side to side
            for w in (0, N): i = int((k * .5 + e * .75) * 60 / BPM * SR) + w; y[i:i + len(s), (k + e) % 2] += s * .5 ** e; y[i:i + len(s), 1 - (k + e) % 2] += .35 * s * .5 ** e
    return y[N:2 * N]
def echo(x, n=4, g=.42): # a tape: every repetition is darker
    y = x.copy(); z = x; lp = butter(1, 1500, 'lowpass', fs=SR, output='sos')
    for e in range(1, n): z = np.roll(sosfilt(lp, np.vstack([z, z]), axis=0)[N:], int(.75 * 60 / BPM * SR), 0)[:, ::-1] * g * 1.25; y = y + z
    return y
def weich(x, f): return sosfilt(butter(1, f, 'lowpass', fs=SR, output='sos'), np.vstack([x, x]), axis=0)[N:]

def fell(y): return .5 * y + .5 * sosfilt(butter(1, [180, 1600], 'bandpass', fs=SR, output='sos'), np.tanh(y * 14) / 5, axis=0) # small speakers hear a drum by its skin

def mix(G, effekt, grundton, pegel=(-25, -28)): # G: file and loudness, the drone and the pulse go into the first
    boden = next(iter(G))
    stems = {k: np.zeros((N, 2)) for k in G}; send = {k: np.zeros((N, 2)) for k in stems}
    with ThreadPoolExecutor(4) as pool: raw = list(pool.map(lambda q: q[1].wav(q[0]), enumerate(T.all)))
    for k, x in enumerate(T.all):
        y = pan(norm(raw[k], x.gain), x.pan)
        if x in effekt: y = effekt[x](y)
        stems[x.stem] += y; send[x.stem] += y * x.rev; print(x.stem, x.prog, 'peak %.2f' % np.abs(y).max(), flush=True)
    s = norm(drone(), pegel[0]); stems[boden] += s; s = norm(puls(grundton), pegel[1]); stems[boden] += s; send[boden] += .4 * s
    hp = butter(2, 34, 'highpass', fs=SR, output='sos')
    for k in stems:
        x = stems[k] + .8 * loopconv(send[k], IR); x = x + 1.1 * sosfilt(butter(1, 1300, 'highpass', fs=SR, output='sos'), np.vstack([x, x]), axis=0)[N:] # some air on top
        x = sosfilt(hp, np.vstack([x, x]), axis=0)[N:]; x = np.tanh(x * G[k] * .9) / .9; print(k, 'rms %.3f peak %.2f' % (np.sqrt((x ** 2).mean()), np.abs(x).max()))
        m = x.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; f = np.fft.rfftfreq(N, 1 / SR); print('  <120 %.0f 120-300 %.0f 300-1k %.0f 1-3k %.0f 3-8k %.0f %%' % tuple(100 * S[(f >= a) & (f < b)].sum() / S.sum() for a, b in ((0, 120), (120, 300), (300, 1000), (1000, 3000), (3000, 8000))))
        print('  per bar dB', ' '.join('%.0f' % (20 * np.log10(np.sqrt((x[i * N // BARS:(i + 1) * N // BARS] ** 2).mean()) + 1e-9)) for i in range(BARS)))
        write_loop(k, x)
    print('length', N / SR)


def write_loop(k, x):
    # Leave 100 ms of the adjacent cycle on each side for the MP3 decoder.
    c = SR // 10
    y = np.vstack([x[-c:], x, x[:c]])
    wavfile.write(f'{W}/{k}.wav', SR, (np.clip(y, -1, 1)*32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/{k}.wav',
                    '-b:a', '128k', f'{OUT}/{k}.mp3'], check=True)
