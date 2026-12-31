"""A rush of air that ends on a bar line and covers the change from one loop to the next: python wusch.py <folder>
RISE seconds up to the stroke, then it rings out. The player starts it somewhere inside the rise, so that the stroke meets the bar line.
Air of the station (filtered noise that opens), a recorded cymbal played backwards, on the line the same cymbal very softly and a big drum (VCSL and VSCO-2-CE, both CC0)."""
import os, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt
SR = 44100; RISE = 1.8; TAIL = 2.6
V = Path(os.environ['VCSL']) / 'Idiophones/Struck Idiophones'; O = Path(os.environ['VSCO']) / 'Percussion'


def load(f):
    x, sr = sf.read(f, always_2d=True); x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    if sr != SR: x = resample_poly(x, SR // 300, sr // 300)
    e = abs(x).max(1); return x[int(np.argmax(e > .1 * e.max())):] / e.max()


def air(rng, t):
    """Bands of noise that take over from one another, low to high, and move from left to right"""
    y = np.zeros((len(t), 2)); u = np.clip(t / RISE, 0, 1); centre = 250 * 14 ** (u ** 1.4); after = np.clip(t - RISE, 0, None)
    centre = centre * np.exp(-after * 1.1)
    for f in np.geomspace(180, 5200, 18):
        w = np.exp(-(np.log2(centre / f) / .7) ** 2); x = sosfilt(butter(2, [f / 1.18, f * 1.18], 'bandpass', fs=SR, output='sos'), rng.standard_normal(len(t)))
        side = .5 * np.sin((u - .5) * np.pi) + .15 * np.sin(f); y += (x * w)[:, None] * np.array([np.sqrt((1 - side) / 2), np.sqrt((1 + side) / 2)]).T
    y /= np.sqrt((y ** 2).mean()); return y * (u ** 2.6 * np.exp(-after / .28))[:, None]


def main(out):
    n = int((RISE + TAIL) * SR); t = np.arange(n) / SR; k = int(RISE * SR); y = .075 * air(np.random.default_rng(4), t)
    c = load(V / 'Clash Cymbals 2/cymbal_crash2_mp1.wav'); r = c[:k][::-1]; r = r * (np.linspace(0, 1, len(r)) ** 1.5)[:, None]; y[k - len(r):k] += .22 * r
    p = load(V / 'Clash Cymbals 1/cymbal_crash1_pp1.wav')[:n - k]; y[k:k + len(p)] += .13 * p
    b = load(sorted(O.glob('BDrumNewhit_v3*'))[0])[:n - k]; y[k:k + len(b)] += .42 * b
    y = sosfilt(butter(1, 7500, fs=SR, output='sos'), y, axis=0); y[-SR // 2:] *= np.linspace(1, 0, SR // 2)[:, None]
    y = np.vstack([np.zeros((int(.1 * SR), 2)), y])                               # EDGE, as in every file of the game
    f = os.path.join(out, 'wusch.wav'); sf.write(f, y, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-b:a', '160k', os.path.join(out, 'wusch.mp3')], check=True)
    print(*np.round(20 * np.log10(np.sqrt((y[:len(y) // 8820 * 8820].reshape(-1, 8820, 2) ** 2).mean((1, 2))) + 1e-6)).astype(int), 'peak %.2f' % abs(y).max())


if __name__ == '__main__': main(sys.argv[1])
