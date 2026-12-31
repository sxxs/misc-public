"""The recorded orchestra: every instrument that VSCO-2-CE (CC0, see klang/QUELLEN.md) has and the score needs, not only cello, horn and timpani.
Needs the folders in NEEDS of the library: python saal.py prints them for git sparse-checkout, and what is missing.

    v = Player('grund', 'violins', -24, -.3, .8)            # a track like T(...), without the detour over FluidSynth
    o.mix(G, {v: play(v)}, ...)                             # sustained notes: cc 11 shapes them, also from soft to loud samples
    play(v, cutoff=4200, gain=1, legato=.14, swell=.25)     # swell: how much every long note grows and falls by itself, slide: seconds of portamento
    section(track, kind, amount, cutoff, gain)              # called like kammer.section, for tracks that are T(...)
A note that ends where the next one of the same pitch begins is one bow. Where a line goes on without a gap, the bow glides over (legato).
"""
from functools import lru_cache
import os, re, sys
from pathlib import Path
import numpy as np
from scipy.ndimage import uniform_filter1d
import soundfile as sf
import orchester as o

ROOT = Path(os.environ.get('VSCO', 'VSCO-2-CE'))
# kind: folder, octave correction of the names (C3 is middle C), sustained?
KINDS = {
    'violins': ('Strings/Violin Section/susVib', 0, 1), 'violins_trem': ('Strings/Violin Section/Trem', 0, 1), 'violins_spic': ('Strings/Violin Section/Spic', 0, 0),
    'violas': ('Strings/Viola Section/susvib', 0, 1), 'violas_trem': ('Strings/Viola Section/trem', 0, 1), 'violas_spic': ('Strings/Viola Section/spic', 0, 0),
    'celli': ('Strings/Cello Section/susvib', 0, 1), 'celli_trem': ('Strings/Cello Section/trem', 0, 1), 'celli_spic': ('Strings/Cello Section/spic', 0, 0),
    'bass': ('Strings/Solo Contrabass/SusVib', 0, 1), 'bass_spic': ('Strings/Solo Contrabass/Spic', 0, 0), 'bass_pizz': ('Strings/Solo Contrabass/Pizz', 0, 0),
    'violin': ('Strings/Solo Violin/Arco Vib', -12, 1),
    'horns': ('Brass/F Horn/sus', 0, 1), 'horns_stac': ('Brass/F Horn/stac', 0, 0), 'trombones': ('Brass/Tenor Trombone/sus', 0, 1), 'trombones_stac': ('Brass/Tenor Trombone/stac', 0, 0),
    'tuba': ('Brass/Tuba/sus', 0, 1), 'trumpets': ('Brass/Trumpet/sus', 0, 1),
    # without a pitch: 60 is the recording as it is, 55 a fourth lower and slower
    'bigdrum': ('Percussion/BDrumNewhit*', 0, 0), 'logdrum': ('Percussion/LogDrumLo*', 0, 0), 'brakedrum': ('Percussion/BrakeDrum*', 0, 0),
}
NEEDS = sorted({k[0] for k in KINDS.values()} | {'Percussion/Timpani'})
NAMES = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


@lru_cache(maxsize=None)
def shelf(kind):
    """{pitch: [layers from soft to loud, each a list of takes]}"""
    folder, shift, _ = KINDS[kind]; found = {}
    if '*' in folder:
        for f in sorted(ROOT.glob(folder + '.wav')): found.setdefault(60, {}).setdefault(re.search(r'_(v\d)', f.name)[1], []).append(str(f))
    for f in sorted((ROOT / folder).glob('*.wav')) if '*' not in folder else ():
        m = re.search(r'_([A-G])(#?)(-?\d)_(v\d|[pf])', f.name)
        if m: found.setdefault(NAMES[m[1]] + bool(m[2]) + 12 * (int(m[3]) + 2) + shift, {}).setdefault({'p': 'v1', 'f': 'v2'}.get(m[4], m[4]), []).append(str(f))
    if not found: raise FileNotFoundError(f'{ROOT / folder}: see NEEDS in saal.py')
    return {p: [found[p][v] for v in sorted(found[p])] for p in found}


def tuning(x, pitch):
    """How far the recording is off, in semitones: up to 20 cents here and there"""
    y = x[int(.35 * o.SR):int(2.35 * o.SR)].mean(1) if len(x) > 3 * o.SR else x[int(.03 * o.SR):int(.45 * o.SR)].mean(1)
    if len(y) < 4000: return 0
    n = 1 << 19; S = np.abs(np.fft.rfft(y * np.hanning(len(y)), n)); c = np.arange(-.35, .36, .01)
    f = o.hz(pitch + c); v = [sum(np.sqrt(S[int(round(h * q * n / o.SR))]) for h in range(1, 9) if h * q < 5000) for q in f]
    return float(c[int(np.argmax(v))])


@lru_cache(maxsize=160)
def sample(path, pitch, held):
    """The recording from its first sound on, evenly loud where it is held; and the seconds until it speaks"""
    x, sr = sf.read(path, always_2d=True); assert sr == o.SR
    if x.shape[1] == 1: x = np.repeat(x, 2, 1)
    e = np.sqrt(uniform_filter1d((x ** 2).mean(1), int(.02 * sr)) + 1e-14); top = np.percentile(e, 97) if held else e.max()
    if held:                                                                     # the players swell by themselves, every one differently: even it out
        wide = np.sqrt(uniform_filter1d((x ** 2).mean(1), int(.35 * sr)) + 1e-14); x = x * (np.minimum(4, top / wide) ** .85)[:, None]
        e = np.sqrt(uniform_filter1d((x ** 2).mean(1), int(.02 * sr)) + 1e-14); top = np.median(e[e > .3 * e.max()])
    first = int(np.argmax(e > (.22 if held else .08) * top)); speaks = int(np.argmax(e[first:] > .7 * top)) / sr
    x = x[max(0, first - int(.004 * sr)):]; last = len(e) - int(np.argmax(e[::-1] > .25 * top)) - first
    if held: x = x[:max(sr, last)]
    return x / top, min(speaks, .16), 0 if '/Percussion/' in path else tuning(x, pitch)


def stretch(x, n, ratio):
    """n samples at another pitch (ratio may change along the way); a held note that is too short goes on from its middle"""
    i = np.arange(n) * ratio if np.ndim(ratio) == 0 else np.cumsum(ratio) - ratio[0]; end = len(x) - 1
    if i[-1] <= end: return np.stack([np.interp(i, np.arange(len(x)), c) for c in x.T], 1)
    fade = int(.6 * o.SR); back = max(end - fade - int(.4 * o.SR), 1); y = x
    if back < o.SR // 2: return np.stack([np.interp(i, np.arange(len(x)), c, right=0) for c in x.T], 1)
    w = np.linspace(0, 1, fade)[:, None]
    while len(y) <= i[-1] + 2: a = end - fade - back; y = np.vstack([y[:-fade], y[-fade:] * np.cos(w * np.pi / 2) + x[a:a + fade] * np.sin(w * np.pi / 2), x[a + fade:]])
    return np.stack([np.interp(i, np.arange(len(y)), c) for c in y.T], 1)


def perform(track, kind, legato=.13, swell=.2, slide=0):
    held = KINDS[kind][2]; keys = shelf(kind); y = np.zeros((o.N, 2)); beat = 60 / o.BPM; rng = np.random.default_rng(len(track.ev))
    changes = sorted((b, v) for b, _, e, c, v in track.ev if e == 'cc' and c == 11)
    ev = [e for e in track.ev if e[2] != 'cc']; notes = sorted([a[0], b[0], a[3], a[4]] for a, b in zip(ev[::2], ev[1::2]))
    if held:                                                                     # the same pitch goes on: one bow
        one = []
        for n in notes:
            same = next((q for q in reversed(one[-12:]) if q[2] == n[2] and -.1 < n[0] - q[1] < .12), None)
            if same and n[0] - same[0] < 14: same[1] = n[1]; same.append((n[0], n[3]))
            else: one.append(n)
        notes = one
    takes = {}
    for on, off, pitch, vel, *more in notes:
        root = min(keys, key=lambda p: (abs(p - pitch), p)); layers = keys[root]; k = takes[pitch] = takes.get(pitch, -1) + 1
        joined = held and legato and any(abs(q[1] - on) < .12 and q[2] != pitch and abs(q[2] - pitch) < 13 for q in notes)
        before = next((q for q in notes if abs(q[1] - on) < .12 and q[2] != pitch and 1 < abs(q[2] - pitch) < 13), None) if slide else None
        rel = legato if held and legato else {0: .25, 1: .2}[held]; rel = rel if held else (3 if '*' in KINDS[kind][0] else .9 if 'pizz' in kind else .22)
        n = int(((off - on) * beat + rel) * o.SR); t = np.arange(n) / o.SR; b = on + t / beat
        loud = np.full(n, vel / 100.)
        if more: loud = np.interp(b, [on] + [m[0] + .2 for m in more], [vel / 100.] + [m[1] / 100. for m in more])
        if changes: loud = loud * np.interp(b % o.BEATS, *zip(*changes)) / 110
        if held and off - on > 1.8: loud = loud * (1 - swell + swell * 1.5 * np.sin(np.pi * np.clip(t / t[-1], 0, 1) ** .8))
        place = np.clip((loud - .45) / .6, 0, 1) * (len(layers) - 1); z = 0; speaks = 0
        for j, files in enumerate(layers):                                       # louder is also brighter
            w = np.clip(1 - np.abs(place - j), 0, 1)
            if not held: w = np.full(n, float(round(float(place[0])) == j))
            if w.max() < .02: continue
            x, s, off_key = sample(files[k % len(files)], root, held)
            if joined: x = x[int(s * o.SR):]; s = .05
            speaks = max(speaks, s); bend = pitch + ((before[2] - pitch) * .75 * (1 - np.clip(t / slide, 0, 1)) ** 2 if before else 0)              # the finger glides
            z = z + stretch(x, n, 2 ** ((bend - root - off_key) / 12)) * np.sqrt(w)[:, None]
        env = np.cos(np.pi / 2 * np.clip((t - (off - on) * beat) / rel, 0, 1)) ** 2
        if held: env = env * np.sin(np.pi / 2 * np.clip(t / (legato if joined else .05), 0, 1))
        start = int((on * beat - speaks + (rng.normal(0, .006) if held else 0)) * o.SR)
        np.add.at(y, (start + np.arange(n)) % o.N, z * (env * np.clip(loud, .05, 1.4) ** 1.4)[:, None])
    return y


def play(track, cutoff=None, gain=1, legato=.13, swell=.2, slide=0):
    def effect(_):
        x = o.pan(o.norm(perform(track, track.kind, legato, swell, slide), track.gain), track.pan) * gain
        return o.weich(x, cutoff) if cutoff else x
    return effect


def section(track, kind, amount=1, cutoff=6000, gain=1):
    def effect(dry): return o.weich(o.norm((1 - amount) * dry + amount * o.pan(o.norm(perform(track, kind), track.gain), track.pan), track.gain) * gain, cutoff)
    return effect


class Player(o.T):
    def __init__(s, stem, kind, gain=0, pan=0, rev=.5): super().__init__(stem, 0, gain, pan, rev); s.kind = kind
    def wav(s, k): return np.full((o.N, 2), 1e-3)


if __name__ == '__main__':
    print('\n'.join(f'/{n}' + ('' if '*' in n else '/') for n in NEEDS))
    for k in KINDS:
        try: q = shelf(k); print(k, 'plays from', min(q), 'to', max(q), 'in', max(len(v) for v in q.values()), 'layers', file=sys.stderr)
        except FileNotFoundError as e: print('missing:', e, file=sys.stderr)
