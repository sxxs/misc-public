"""Ten men who call together: python chor.py <folder with the parquet files of VocalSet> <target folder> cuts their long notes out, once.
VocalSet 1.2 (Wilkins, Seetharaman, Wahl, Pardo 2018), CC BY 4.0, doi 10.5281/zenodo.1442513, singers m1 to m8, m10, m11: it has to be named in
klang/QUELLEN.md and in the credits as soon as something of it is in the game. The score reads the target folder from the variable CHOR.

    calls([(beat, length of the first tone before it, first pitch, second pitch, loudness, vowel 'o' or 'u', seconds in which it dies away)], ...)
Each singer comes early or late, off pitch, from below and from a place of his own: a rough crowd, not a key.
"""
from functools import lru_cache
import os, sys
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, sosfiltfilt
import soundfile as sf
import orchester as o
from saal import stretch

# where c (48) and the c above (60) are held longest: file, start, seconds, pitch. Measured by autocorrelation.
HELD = {
    'm1': (('long_straight_o', 1.4, 1.75, 47.65), ('long_pp_u', .7, .95, 47.65), ('long_straight_o', 3.6, 2.6, 59.65), ('long_straight_u', 3.3, 2.7, 59.85)),
    'm2': (('long_straight_o', .25, 1.75, 47.11), ('long_straight_u', .3, 1.9, 47.3), ('long_pp_o', 3.05, 2.1, 60.16), ('long_pp_u', 3.2, 2.6, 60.21)),
    'm3': (('long_straight_o', .65, 2.75, 47.5), ('long_straight_u', .35, 2.6, 47.6), ('long_straight_o', 4.75, 2.4, 59.35), ('long_straight_u', 4.1, 3.2, 59.65)),
    'm4': (('long_straight_o', .35, 1.45, 48.11), ('long_pp_u', 1.45, 1.2, 48.08), ('long_pp_o', 2.9, 2.8, 60.06), ('long_pp_u', 3.3, 2.85, 60.58)),
    'm5': (('long_pp_o', .9, 1.85, 47.55), ('long_pp_u', .35, 2.9, 48.06), ('long_straight_o', 3.45, 2.45, 60.16), ('long_straight_u', 3.75, 3.3, 60.37)),
    'm6': (('long_straight_o', .7, 2.4, 48.37), ('long_straight_u', .85, 1.05, 48.47), ('long_straight_o', 4.45, 3.35, 60.37), ('long_straight_u', 4.35, 3.25, 60.58)),
    'm7': (('long_straight_o', 2.15, 1.15, 47.7), ('long_straight_u', .6, 2.6, 47.63), ('long_straight_o', 3.45, 3.05, 60.06), ('long_straight_u', 3.35, 2.95, 59.96)),
    'm8': (('long_straight_o', .45, 2.25, 47.85), ('long_straight_u', .45, 2.3, 47.96), ('long_straight_o', 3.2, 2.6, 59.96), ('long_straight_u', 3.2, 2.7, 59.9)),
    'm10': (('long_straight_o', 1.2, 1.0, 47.75), ('long_straight_u', .55, 1.8, 48.06), ('long_straight_o', 2.35, 1.85, 60.16), ('long_straight_u', 2.5, 1.05, 60.16)),
    'm11': (('long_straight_o', .75, 1.0, 47.7), ('long_straight_u', .45, 1.85, 47.8), ('long_straight_o', 3.0, 1.6, 59.8), ('long_straight_u', 2.9, 1.9, 59.75)),
}


def cut(source, target):
    import io, pyarrow.parquet as pq
    want = {f'{m}_{h[0]}.wav' for m, hs in HELD.items() for h in hs}; os.makedirs(target, exist_ok=True)
    for f in sorted(Path(source).glob('*.parquet')):
        t = pq.ParquetFile(f)
        for k in range(t.num_row_groups):
            names = [a['path'] for a in t.read_row_group(k, columns=['audio.path']).to_pydict()['audio']]
            if not want & set(names): continue
            for a in t.read_row_group(k, columns=['audio']).to_pydict()['audio']:
                if a['path'] not in want: continue
                x, sr = sf.read(io.BytesIO(a['bytes'])); x = x if x.ndim == 1 else x.mean(1); assert sr == o.SR
                m, rest = a['path'][:-4].split('_', 1)
                for name, start, length, pitch in HELD[m]:
                    if name == rest: sf.write(f'{target}/{m}_{rest[-1]}_{pitch:.2f}.wav', x[int((start + .06) * sr):int((start + length - .04) * sr)], sr, subtype='PCM_16')


@lru_cache(maxsize=1)
def singers():
    who = {}
    for f in sorted(Path(os.environ.get('CHOR', 'chor')).glob('m*_[ou]_*.wav')):
        m, vowel, pitch = f.stem.split('_'); x, sr = sf.read(f)
        e = np.sqrt(sosfiltfilt(butter(1, 6, fs=sr, output='sos'), x ** 2).clip(1e-9)); x = sosfilt(butter(2, 70, 'highpass', fs=sr, output='sos'), x / np.maximum(e, .3 * e.max()))
        who.setdefault(m, []).append((vowel, float(pitch), x / np.sqrt((x ** 2).mean())))
    if not who: raise FileNotFoundError('CHOR: the folder that chor.py has written')
    return who


def calls(phrases, spread=.085, cents=26, seed=5):
    """da-dumm in one breath: nobody lets go of the first tone, it slides down into the second, which is not struck and not held but dies away."""
    y = np.zeros((o.N, 2)); rng = np.random.default_rng(seed); beat = 60 / o.BPM; men = singers()
    dark = butter(2, 280, fs=o.SR, output='sos'); soft = butter(1, 1500, fs=o.SR, output='sos')
    for k, m in enumerate(men):
        place = -.85 + 1.7 * ((k * 7) % len(men)) / (len(men) - 1); late = rng.uniform(-spread, 1.6 * spread); far = rng.uniform(.6, 1.15); off = rng.normal(0, cents)
        for at, first, high, low, loud, vowel, fall in phrases:
            n = int((first * beat + fall * 3.4 + .5) * o.SR); t = np.arange(n) / o.SR
            turn = first * beat + rng.normal(0, .05); glide = rng.uniform(.16, .42); u = np.clip((t - turn + glide * .6) / glide, 0, 1); u = u * u * (3 - 2 * u)
            wander = np.cumsum(rng.standard_normal(n // 3000 + 3)); wander = np.interp(t, np.arange(len(wander)) * 3000 / o.SR, wander - wander.mean()) * 5
            sing = 14 * np.sin(2 * np.pi * rng.uniform(4.4, 5.6) * t + rng.uniform(0, 6)) * np.clip((t - turn - .3) / .8, 0, 1)   # the voice begins to shake a little
            scoop = rng.uniform(40, 170) * np.exp(-t / rng.uniform(.05, .12))                          # comes from below
            bend = (off + rng.normal(0, 9) + wander + sing - scoop) / 100 - .35 * np.clip((t - turn - .5) / 2.5, 0, 1) * rng.uniform(.2, 1)
            pitch = high + (low - high) * u + bend; x = 0
            for w, p in ((np.cos(u * np.pi / 2), high), (np.sin(u * np.pi / 2), low)):
                root = min((q for q in men[m] if q[0] == vowel), key=lambda q: abs(q[1] - p + 1))
                x = x + w * stretch(np.stack([root[2]] * 2, 1), n, 2 ** ((pitch - root[1]) / 12))[:, 0]
            rough = np.convolve(rng.standard_normal(n), np.ones(900) / 30, 'same'); x = np.tanh(1.5 * x * (1 + .22 * rough)) / 1.3
            muffled = sosfilt(dark, x) * 1.5; x = sosfilt(soft, x); mouth = np.clip(t / .09, 0, 1) * np.exp(-np.maximum(0, t - turn) / (.75 * fall))
            # the lowest tones are only let go, not sung out: quieter, and by fewer men
            deep = (1.2 if low >= 48 else 1 if low >= 46 else .7) * (.35 if low < 46 and k % 2 else 1)
            env = np.clip(t / .13, 0, 1) ** 1.3 * ((1 - u) * .75 + u * deep) * np.exp(-np.maximum(0, t - turn) / (fall * rng.uniform(.75, 1.15))) * np.clip((n / o.SR - t) / .5, 0, 1)
            s = (x * mouth + muffled * (1 - mouth)) * env * loud * far * rng.uniform(.75, 1.15)
            i = (int(((at - first) * beat + late + rng.normal(0, spread / 2)) * o.SR) + np.arange(n)) % o.N
            np.add.at(y[:, 0], i, s * np.cos((place + 1) * np.pi / 4)); np.add.at(y[:, 1], i, s * np.sin((place + 1) * np.pi / 4))
    # the hall behind them, long and dark: it goes on when they have stopped
    t = np.arange(4 * o.SR) / o.SR; hall = sosfilt(butter(1, 1300, fs=o.SR, output='sos'), rng.standard_normal((len(t), 2)) * (np.exp(-t / .95) * np.clip(t / .05, 0, 1))[:, None], axis=0)
    hall /= np.sqrt((hall ** 2).sum(0)); room = np.fft.irfft(np.fft.rfft(y, axis=0) * np.fft.rfft(hall, o.N, axis=0), o.N, axis=0)
    return y + .3 * room


if __name__ == '__main__': cut(*sys.argv[1:3])
