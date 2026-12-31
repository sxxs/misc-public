"""Recorded plucked instruments from the Versilian Community Sample Library (CC0 1.0, https://github.com/sgossner/VCSL), folder in the variable VCSL.
plucked(notes, kind) takes the notes of `cembalo` in skizzen.py: (beat, length, pitch, loudness).
A string rings until its key goes up, then the damper falls and is heard (the library has recordings of that for the harpsichords).
"""
from functools import lru_cache
from pathlib import Path
import os, re
import numpy as np
import soundfile as sf
import orchester as o
from skizzen import put, ring

ROOT = Path(os.environ.get('VCSL', 'VCSL')) / 'Chordophones'; Z = 'Zithers/Harpsichord, '
# folder of the strings, folder of the dampers, octave correction of the names, seconds a string takes to stop, how much loudness changes
KINDS = {'cembalo': (Z + 'French/Sustains', Z + 'French/Releases', 0, .05, .45), 'laute': (Z + 'English/Sustains/Lute', Z + 'English/Releases/Lute', 0, .08, .6),
         'harfe': ('Composite Chordophones/Concert Harp', None, -12, .35, 1.)}
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


@lru_cache(maxsize=None)
def shelf(folder, shift):
    found = {}
    for f in sorted((ROOT / folder).glob('*.wav')):
        m = re.search(r'_([A-G])(#?)(-?\d)_', f.name); soft = '_f' not in f.name                 # of the harp the soft recordings, where there are any
        p = NAMES[m[1]] + bool(m[2]) + 12 * (int(m[3]) + 2) + shift
        if p not in found or soft and '_f' in found[p].name: found[p] = f
    if not found: raise FileNotFoundError(f'{ROOT / folder}: clone https://github.com/sgossner/VCSL')
    return found


@lru_cache(maxsize=None)
def sample(folder, shift, p):
    x, sr = sf.read(shelf(folder, shift)[p], always_2d=True); x = np.repeat(x, 2, 1) if x.shape[1] == 1 else x
    e = abs(x).max(1); first = int(np.argmax(e > .06 * e.max())); x = x[max(0, first - int(.002 * sr)):]
    return x / np.sqrt((x[:int(.4 * sr)] ** 2).mean() + 1e-12) * .12, sr


def note(folder, shift, p, seconds):
    near = min(shelf(folder, shift), key=lambda q: abs(q - p)); x, sr = sample(folder, shift, near); ratio = 2 ** ((p - near) / 12) * sr / o.SR
    i = np.arange(min(int(seconds * o.SR), int((len(x) - 2) / ratio))) * ratio; k = i.astype(int); w = (i - k)[:, None]
    return x[k] * (1 - w) + x[k + 1] * w


def plucked(notes, kind, side=0., spread=.3, hand=.006):
    strings, dampers, shift, stop, touch = KINDS[kind]; y = ring()
    for b, d, p, v, *_ in notes:
        long = d * 60 / o.BPM; s = note(strings, shift, p, long + stop * 5); q = np.arange(len(s)) / o.SR
        s = s * np.exp(-np.maximum(0, q - long) / stop)[:, None]; n = min(400, len(s)); s[-n:] *= np.linspace(1, 0, n)[:, None]
        at = b + abs(o.r.gauss(0, hand)) * o.BPM / 60; place = side + spread * (p - 62) / 14; g = (v / 80) ** touch
        put(y, at, s, place, g)
        if dampers: put(y, at + d, note(dampers, 0, p, .5) * .16, place, g)
    return y
