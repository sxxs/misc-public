"""Ten men who call together: python chor.py <folder with the parquet files of VocalSet> <target folder> cuts their long notes out, once.
VocalSet 1.2 (Wilkins, Seetharaman, Wahl, Pardo 2018), CC BY 4.0, doi 10.5281/zenodo.1442513, singers m1 to m8, m10, m11: it has to be named in
klang/QUELLEN.md and in the credits as soon as something of it is in the game. The score reads the target folder from the variable CHOR.

    calls([(beat, length, pitch, loudness, vowel, hum)], ...)    vowel 'o' or 'u'; hum: seconds before the end in which the mouth closes
Each singer comes a little early or late, a few cents off and from a place of his own: a choir, not a key.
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


def calls(notes, spread=.028, cents=9, seed=3):
    y = np.zeros((o.N, 2)); rng = np.random.default_rng(seed); beat = 60 / o.BPM; men = singers()
    dark = butter(2, 300, fs=o.SR, output='sos'); soft = butter(1, 1500, fs=o.SR, output='sos')
    for k, m in enumerate(men):
        place = -.8 + 1.6 * ((k * 7) % len(men)) / (len(men) - 1); late = rng.normal(0, spread / 2); far = rng.uniform(.75, 1.1)
        for at, length, pitch, loud, vowel, hum in notes:
            root = min((q for q in men[m] if q[0] == vowel), key=lambda q: abs(q[1] - pitch + 1))
            n = int((length * beat + .3) * o.SR); t = np.arange(n) / o.SR; end = length * beat + rng.normal(0, .04)
            wobble = np.cumsum(rng.standard_normal(n // 2000 + 2)); wobble = np.interp(t, np.arange(len(wobble)) * 2000 / o.SR, (wobble - wobble.mean()) * 3)
            x = stretch(np.stack([root[2]] * 2, 1), n, 2 ** ((pitch - root[1] + (rng.normal(0, cents) + wobble.mean()) / 100) / 12))[:, 0]
            shut = sosfilt(dark, x) * 1.5; x = sosfilt(soft, x)
            # d: the voice behind closed teeth, then the mouth opens; m: it closes again and the tone goes on
            mouth = np.clip((t - .045) / .05, 0, 1) * (1 - np.clip((t - (end - hum)) / max(.01, hum * .45), 0, 1) if hum else 1)
            env = np.clip(t / .03, 0, 1) * (.5 + .5 * np.clip((t - .04) / .05, 0, 1)) * (1 + .35 * np.exp(-np.maximum(0, t - .09) * 7)) * np.clip((end + .22 - t) / .22, 0, 1) ** 1.5
            s = (x * mouth + shut * (1 - mouth)) * env * loud * far * rng.uniform(.8, 1.15)
            i = (int((at * beat - .06 + late + rng.normal(0, spread / 2)) * o.SR) + np.arange(n)) % o.N
            np.add.at(y[:, 0], i, s * np.cos((place + 1) * np.pi / 4)); np.add.at(y[:, 1], i, s * np.sin((place + 1) * np.pi / 4))
    return y


if __name__ == '__main__': cut(*sys.argv[1:3])
