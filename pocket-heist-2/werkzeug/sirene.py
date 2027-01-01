"""Three alarms to compare in the game: python sirene.py   (writes klang/musik/alarm-klingel, alarm-sirene, alarm-beides .mp3)
Each is a loop of two beats at 84 BPM with a tenth of a second more at both ends, like all music (EDGE in audio.js).
The base is always "doedd-doedd", twice the note d, low and synthetic. klingel: an electric bell rattles on both strokes.
sirene: a horn howls upwards on both. beides: bell, horn and a blow on steel. Nothing is recorded except the steel (foley/metal.flac).
Everything has to speak within 50 ms and above 400 Hz: whoever flies into the light is caught after a third of a second, and a
phone plays nothing below."""
import os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; BEAT = 60 / 84; N = round(2 * BEAT * SR); EDGE = round(.1 * SR)
here = os.path.dirname(os.path.abspath(__file__)); rng = np.random.default_rng(7)
t = np.arange(round(.34 * SR)) / SR
env = lambda a, hold, r: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - hold) / r)
band = lambda x, lo, hi: sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), x)
def doedd(cents):  # two saws a little apart, driven, closes like a mouth
    f = 146.83 * 2 ** (cents / 1200) * (1 + .05 * np.exp(-t / .012)); ph = np.cumsum(f) / SR
    y = sum(np.sin(2 * np.pi * n * ph) * np.exp(-t * n * .9) / n ** .75 for n in range(1, 16)) + .6 * np.sin(np.pi * ph)
    return np.tanh(1.4 * y) * env(.003, .2, .018)
def bell(shift):  # the clapper strikes 26 times a second, never twice alike
    y = np.zeros(len(t))
    for k in range(7):
        i = round((k / 26 + (rng.uniform(-.003, .003) if k else 0)) * SR); u = t[:len(t) - i]
        for q, a, d in ((1, 1, .11), (1.53, .7, .08), (2.41, .8, .05), (3.17, .45, .035), (4.6, .3, .02)):
            y[i:] += rng.uniform(.75, 1) * a * np.sin(2 * np.pi * 1174.7 * shift * q * u + rng.uniform(0, 6)) * np.exp(-u / d)
    return y * .3
def howl(shift):  # a horn that is wound up: a minor third upwards
    f = 587.3 * shift * 2 ** (3.2 / 12 * (1 - np.exp(-t / .07))); ph = np.cumsum(f) / SR
    y = sum(np.sin(2 * np.pi * n * ph) / n for n in range(1, 11))
    return np.tanh(1.3 * band(y, 500, 3600)) * (1 + .25 * np.sin(2 * np.pi * 31 * t)) * env(.006, .2, .03) * .6
def steel():
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', here + '/foley/metal.flac', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32); i = np.argmax(np.abs(x)); x = x[max(0, i - 90):i + round(.6 * SR)].copy()
    x *= np.exp(-np.arange(len(x)) / SR / .16); return x / np.abs(x).max()
def room(x):  # a dark hall, and the loop wraps around
    n = round(.7 * SR); u = np.arange(n) / SR; h = band(rng.standard_normal(n), 250, 3200) * np.exp(-u / .13); h /= np.sqrt((h ** 2).sum())
    return x + .2 * fftconvolve(np.concatenate([x, x]), h)[N:2 * N]
def put(out, x, at, g):
    i = round(at * SR); np.add.at(out, (i + np.arange(len(x))) % N, x * g)
for name, b, h, s in (('klingel', .55, 0, 0), ('sirene', 0, .5, 0), ('beides', .42, .34, .5)):
    ears = []
    for side in (-1, 1):
        y = np.zeros(N)
        for k, at in enumerate((0, BEAT / 2)):
            put(y, doedd(7 * side), at, .5)
            if b: put(y, bell(1 + .002 * side), at, b)
            if h: put(y, howl(1 + .003 * side), at, h * (1 if k else .85))
        if s: put(y, steel(), 0, s)
        ears.append(room(y))
    x = np.array(ears); loud = band(x[0], 400, 6000); x *= .16 / np.sqrt((loud ** 2).mean()); x = np.tanh(x * 1.1) / 1.1; x *= min(1, .89 / np.abs(x).max())
    x = np.concatenate([x[:, -EDGE:], x, x[:, :EDGE]], 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', f'{here}/../klang/musik/alarm-{name}.mp3'], input=x.T.astype(np.float32).tobytes(), check=True)
    a = x[0][EDGE:EDGE + N]; print(name, 'peak %.2f' % np.abs(x).max(), 'rms first 50/150/330 ms', [round(20 * np.log10(np.sqrt((band(a, 400, 8000)[:round(q * SR)] ** 2).mean())), 1) for q in (.05, .15, .33)])
