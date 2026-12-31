"""What leads into a new part: a swell of four beats that ends on a bar line. python wusch.py <folder> <m20wirbel.mp3> <bruecke.wav>
becken   two hanging cymbals under soft mallets (recorded crescendos), slowed to about half: twice as large and an octave lower; on the line a big drum
trommel  the muffled roll of mission 20 (`wirbel` in spaet.py), with some of the skin made audible: 9 tenths of it lie below 120 Hz, where a laptop is silent
bruecke  the dominant from kapitel_alle.py, its loudness drawn by hand: recorded notes sink before their end, and that was heard as a stumble before the line
First version was filtered noise and a cymbal backwards: too high (Dominik). Cymbals from VCSL, drum from VSCO-2-CE, both CC0."""
import os, subprocess, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.ndimage import uniform_filter1d
from scipy.signal import butter, sosfilt
SR = 44100; RISE = 4 * 60 / 84; TAIL = 4.2; EDGE = .1
S = Path(os.environ.get('VCSL', 'VCSL')) / 'Idiophones/Struck Idiophones'; D = Path(os.environ.get('VSCO', 'VSCO-2-CE')) / 'Percussion'


def low(y, f, n=2): return sosfilt(butter(n, f, fs=SR, output='sos'), y, axis=0)
def loud(y): return np.sqrt(uniform_filter1d((y ** 2).mean(1), int(.12 * SR)) + 1e-12)


def swell(name, speed, y, g):
    """Its loudest moment lies on the line"""
    x, sr = sf.read(S / name, always_2d=True); x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    i = np.arange(0, len(x) - 1, speed * sr / SR); x = np.stack([np.interp(i, np.arange(len(x)), c) for c in x.T], 1); e = loud(x); top = int(np.argmax(e)); x = x / e.max()
    a = int((EDGE + RISE) * SR) - top; n = min(len(y) - max(a, 0), len(x) - max(-a, 0)); y[max(a, 0):max(a, 0) + n] += g * x[max(-a, 0):max(-a, 0) + n]


def drawn(y, *points):
    """The loudness follows the points (seconds from the line, dB) instead of the players"""
    t = np.arange(len(y)) / SR - EDGE - RISE; e = np.sqrt(uniform_filter1d((y ** 2).mean(1), int(.25 * SR)) + 1e-9)
    goal = 10 ** (np.interp(t, *zip(*points)) / 20); return y * uniform_filter1d(np.minimum(goal / e, 12 * goal / goal.max() / e.max()), int(.06 * SR))[:, None]


def save(y, name, out, level):
    k = int(EDGE * SR); t = np.arange(len(y)) / SR; y = y * (np.clip((t - EDGE) / .5, 0, 1) * np.clip((t[-1] - t) / .8, 0, 1))[:, None]
    y = y * level / loud(y).max(); f = os.path.join(out, name + '.wav'); sf.write(f, y, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-b:a', '160k', f[:-3] + 'mp3'], check=True)
    X = abs(np.fft.rfft(y.mean(1))) ** 2; q = np.fft.rfftfreq(len(y), 1 / SR); s = [round(100 * X[(q >= a) & (q < b)].sum() / X.sum()) for a, b in ((0, 120), (120, 400), (400, 1500), (1500, 4000), (4000, 20000))]
    print(name, 'share by pitch', s, 'loudest at %.2f, line at %.2f' % (loud(y).argmax() / SR, EDGE + RISE), 'peak %.2f' % abs(y).max(), *(20 * np.log10(loud(y)[::SR // 2])).round().astype(int))


def main(out, roll, bridge):
    n = int((EDGE + RISE + TAIL) * SR); k = int((EDGE + RISE) * SR)
    y = np.zeros((n, 2)); swell('Suspended Cymbal 2/susCymb2_cresc_2.5s2.wav', .55, y, 1); swell('Suspended Cymbal 1/susCymb1_cresc_2s.wav', .42, y, .8); y = low(y, 1500, 1); y = low(y, 4200)
    b, sr = sf.read(sorted(D.glob('BDrumNewhit_v3*'))[0], always_2d=True); b = np.repeat(b, 2, 1) if b.shape[1] == 1 else b; assert sr == SR
    i = int(np.argmax(abs(b).max(1) > .1 * abs(b).max())); a = min(i, int(.03 * SR)); b = b[i - a:][:n - k + a]; b = b * np.clip(np.arange(len(b)) / max(a, 1), 0, 1)[:, None]      # begins before the line, no cut
    y[k - a:k - a + len(b)] += 1.1 * b / abs(b).max(); save(y, 'becken', out, .2)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', roll, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, 'f4').reshape(-1, 2)[:n].astype(float)
    x = np.vstack([x, np.zeros((n - len(x), 2))]); skin = sosfilt(butter(2, [130, 700], 'bandpass', fs=SR, output='sos'), np.tanh(x * 12) , axis=0); save(x + .28 * skin, 'trommel', out, .24)
    x, sr = sf.read(bridge, always_2d=True); assert sr == SR; x = np.vstack([x, np.zeros((max(0, n - len(x)), 2))])[:n]
    save(drawn(x, (-RISE, -26), (-1.4, -9), (0, 0), (.15, -4), (.9, -10), (2, -24), (3.2, -50)), 'bruecke', out, .17)


if __name__ == '__main__': main(*sys.argv[1:])
