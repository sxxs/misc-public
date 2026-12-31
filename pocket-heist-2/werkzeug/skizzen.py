"""Ten sketches for the music of the chapters: python skizzen.py <work folder> [names], writes loops there, not into the game.
Same needs as musik.py, of VSCO-2-CE also "VSCO 1 Percussion".
All are 84 bpm and in d minor, so that any alarm fits. Theme: the second one (menue.py), mostly its long falling line, over chords
that are not those of the menu: no A major, instead a lowered second step (E flat) or an open fourth. Of the riff its chromatic step
is left out (that was James Bond), except in `zehen`. The main theme (first notes of A) only shines through where it says so.
Every sketch has four stretches, begins with little and adds one thing at a time; the end thins out, so that the loop returns to little.
"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np
import soundfile as sf
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
import kammer
import orchester as o
from kammer import cello, drum, horn_section, piano, read, section, soft, strings
from orchester import T
SR = o.SR

# ---------------------------------------------------------------- material
R1 = [(0, .45, 62), (.5, .45, 62, -12), (1, .45, 65), (1.5, .45, 62, -10), (2.5, .45, 67, 4), (3, 1, 69, 8)]             # g instead of g sharp
R2 = [(.5, .45, 72, 4), (1, .45, 69), (1.5, .45, 67), (2, .45, 65), (2.5, .45, 64), (3, 1, 62, 6)]
R4 = [(.5, .45, 65), (1, .45, 67), (1.5, 2.4, 69, 8)]
B = [(0, 2, 74), (2, 1, 72), (3, 1, 70), (4, 2.9, 69, -4), (7, 1, 72, -4), (8, 2, 70), (10, 1, 69), (11, 1, 67), (12, 2, 69), (14, 1.8, 64, -8)]
B2 = [(0, 2, 74), (2, 1, 77), (3, 1, 76), (4, 2.9, 72, -4), (7, 1, 69, -4), (8, 2, 70), (10, 1, 74), (11, 1, 72), (12, 2, 72, 4), (14, 1.8, 76, -4)]
A3 = [(0, 1, 62), (1, 1, 69, 2), (2, 1.9, 76, 8)]                                                                         # the main theme's three steps up
C = {'Dm': (38, [57, 62, 64]), 'Bb': (34, [53, 62, 65]), 'F': (41, [57, 60, 67]), 'F/A': (33, [57, 60, 65]), 'Gm': (31, [55, 62, 65]), 'Eb': (39, [55, 62, 67]),
     'As': (33, [57, 62, 64]), 'Am': (33, [55, 60, 64]), 'C': (36, [55, 60, 64]), 'Dm/C': (36, [57, 62, 65]), 'Dm/F': (41, [57, 62, 69])}
def chords(s): return [C[c] for c in s.split()]
def low(r): return r + 12 if r < 38 else r


def ln(track, at, notes, tr=0, v=80, stretch=1):
    for x in notes: track.n(at + x[0] * stretch, x[1] * stretch, x[2] + tr, v + (x[3] if len(x) > 3 else 0))


def breathe(*tracks, bar=4):
    for x in tracks:
        for b in np.arange(0, o.BEATS, .25): x.cc(b, 11, 88 + 30 * np.sin(np.pi * ((b / bar) % 1)))


def pads(track, form, first, last, v, bar=4):
    for i in range(first, last):
        for p in form[i][1]: track.n(i * bar, bar + .05, p, v)


def bass(track, form, first, last, v, bar=4):
    for i in range(first, last): track.n(i * bar, bar - .05, form[i][0], v)


# ---------------------------------------------------------------- electricity and recorded blows, all on a ring as long as the loop
def ring(): return np.zeros((o.N, 2))
def put(y, beat, s, side=0., g=1.):
    i = (int(beat * 60 / o.BPM * SR) + np.arange(len(s))) % o.N
    a = np.array([np.cos((side + 1) * np.pi / 4), np.sin((side + 1) * np.pi / 4)]) * g
    np.add.at(y, i, (s[:, None] if s.ndim == 1 else s) * a)


def tone(p, dur, partials, fall, bright, detune=0., attack=.003, release=.02):
    """partials(h): how strong; the high ones die sooner"""
    q = np.arange(int(dur * SR)) / SR; f = o.hz(p) * 2 ** (detune / 1200); s = np.zeros(len(q))
    for h in range(1, 40):
        if f * h > 11000: break
        s += partials(h) * np.sin(2 * np.pi * f * h * q + h * .7) * np.exp(-h / bright - q * fall * (1 + h * .12))
    return s * np.clip(q / attack, 0, 1) * np.clip((q[-1] - q) / release, 0, 1)


def cembalo(notes, bright=14, second=.35, side=.0, spread=.35):
    """A harpsichord built of electricity: narrow pulse, two slightly wrong strings, a second row an octave up, the click of the key"""
    y = ring()
    for b, d, p, v, *_ in notes:
        n = lambda h: np.sin(np.pi * h * .13) / h ** .6
        dur = d * 60 / o.BPM + .12; s = tone(p, dur, n, 2.6, bright, -4) + tone(p, dur, n, 2.6, bright, 5)
        if second: s += second * tone(p + 12, dur, n, 3.6, bright, 2)
        k = int(.012 * SR); s[:k] += .5 * o.rng.standard_normal(k) * np.linspace(1, 0, k) ** 2
        put(y, b + o.r.gauss(0, .004), s, side + spread * ((p - 64) / 14), v / 100)
    return y


def sequence(notes, bright, tail=.3, echo=(.75, .4), saw=True):
    """notes: (beat, pitch, loudness); bright(beat): partials, it opens and closes with the loop"""
    y = ring()
    for j, (b, p, v) in enumerate(notes):
        s = v * tone(p, tail * 2, lambda h: 1 / h if saw else (h % 2) / h, 3 / tail, bright(b), attack=.004)
        for e in range(4 if echo else 1): put(y, b + e * (echo[0] if echo else 0), s, .7 * (-1) ** (j + e), (echo[1] if echo else 1) ** e)
    return y


def glide(notes, bright=6, slur=.09):
    """One voice that slides from note to note, like an old synthesizer"""
    n = np.zeros(o.N); g = np.zeros(o.N); beat = 60 / o.BPM * SR; now = notes[0][2]
    for b, d, p, *x in notes:
        i = int(b * beat); n[i:] = p; g[i:min(o.N, i + int(d * beat))] = 1 + (x[0] if x else 0) / 60
    a = np.exp(-1 / (slur * SR / 3)); from scipy.signal import lfilter
    n[:int(notes[0][0] * beat)] = now; n = lfilter([1 - a], [1, -a], n - now) + now; k = np.exp(-1 / (.05 * SR)); g = lfilter([1 - k], [1, -k], g)
    q = np.arange(o.N) / SR; y = np.zeros((o.N, 2))
    for side, d in ((0, -.05), (1, .05)):
        f = o.hz(n + d + .07 * np.sin(2 * np.pi * 4.6 * q)); w = 2 * np.pi * np.cumsum(f) / SR
        y[:, side] = sum(np.sin(h * w) / h * np.exp(-h / bright) for h in range(1, 14)) * g
    return y


def bubble(notes, tail=.5):
    """Deep round bass, with a little of its octave for small speakers"""
    y = ring()
    for b, d, p, v in notes: put(y, b, v / 100 * tone(p, d * 60 / o.BPM, lambda h: (1, .55, .22, .1)[h - 1] if h < 5 else 0, 1.2 / tail, 20, attack=.012, release=.06))
    return y


V1 = 'VSCO 1 Percussion/'
KIT = {'hand': V1 + 'drums/other/ethnic/giant/hand/EthnicLargeHand_hit_%s_1.wav', 'stick': V1 + 'drums/other/ethnic/giant/sticks/EthnicLargeSticks_hit_%s_1.wav',
       'mallet': V1 + 'drums/other/ethnic/giant/mallet/EthnicLargeMallet_hit_%s_1.wav', 'rim': V1 + 'drums/other/ethnic/giant/EthnicLargeStick_rimshot_1.wav', 'brake': V1 + 'varMetal/various/brake_mf_1.wav',
       'cabasa': V1 + 'varMetal/various/cabasa_%s.wav', 'log': V1 + 'varWood/log_drum/slitdrum%s_mp_1.wav', 'fing': V1 + 'varMetal/various/Fing_Cymb.wav'}


def hits(notes, length=1.2, cut=6000, deep=1.):
    """notes: (beat, which, variant or None, loudness, side). deep: played slower, so lower"""
    y = ring()
    for b, w, var, v, side in notes:
        f = kammer.ROOT / (KIT[w] % var if var else KIT[w]); x, sr = sf.read(f); x = x.mean(1) if x.ndim > 1 else x
        on = np.argmax(np.abs(x) > .05 * np.abs(x).max()); x = x[max(0, on - 40):]; n = int(min(length, len(x) / sr / deep) * SR)
        x = np.interp(np.arange(n) * deep * sr / SR, np.arange(len(x)), x); x /= np.abs(x).max()
        put(y, b + o.r.gauss(0, .006), x * np.clip((n - np.arange(n)) / (.05 * SR), 0, 1), side, (v / 100) ** 1.5)
    return o.weich(y, cut)


CEL = kammer.CELLO
def pizz(notes, up=1.):
    y = ring()
    for j, (b, d, p, v, *_) in enumerate(notes):
        root = min(CEL, key=lambda k: abs(k - p)); x = read(f'Strings/Cello Section/pizzT/pizzT_{CEL[root]}_v{2 if v > 78 else 1}_RR{1 + j % 2}.wav')
        n = int(min(1.6, len(x) / SR * .95) * SR); q = np.arange(n) * 2 ** ((p - root) / 12); s = np.stack([np.interp(q, np.arange(len(x)), c, right=0) for c in x.T], 1)
        put(y, b - .01, s * np.clip((n - np.arange(n)) / (.1 * SR), 0, 1)[:, None], (-.15, .15)[j % 2], (v / 100) ** 1.5)
    return y


def wobble(x, deep=.0016, turns=9):
    """A tape that does not run evenly any more. deep in seconds"""
    q = np.arange(o.N); w = deep * SR * (np.sin(2 * np.pi * turns * q / o.N) + .5 * np.sin(2 * np.pi * (turns * 4 + 1) * q / o.N + 1)); i = (q + w) % o.N
    return np.stack([np.interp(i, np.arange(o.N + 1), np.append(c, c[0])) for c in x.T], 1)


def flat(at, notes, tr=0, v=80, stretch=1): return [(at + x[0] * stretch, x[1] * stretch, x[2] + tr, v + (x[3] if len(x) > 3 else 0)) for x in notes]


# ---------------------------------------------------------------- mix: as in orchester.py, but every layer is optional and all come out equally loud
def mix(name, fx, layers=(), hum=-28, loud=-17):
    """layers: (sound, loudness, how much of it into the hall)"""
    with ThreadPoolExecutor(2) as pool: raw = list(pool.map(lambda q: q[1].wav(q[0]), enumerate(T.all)))
    dry = ring(); send = ring(); print(name)
    def add(tag, y, rev):
        dry.__iadd__(y); send.__iadd__(y * rev)
        e = [20 * np.log10(np.sqrt((y[int(k * o.N / 4):int((k + 1) * o.N / 4)] ** 2).mean()) + 1e-6) for k in range(4)]; print('  %-8s' % tag, ' '.join('%4.0f' % v for v in e))
    for k, x in enumerate(T.all): add(getattr(x, 'kind', x.prog), fx.get(x, lambda y: y)(o.pan(o.norm(raw[k], x.gain), x.pan)), x.rev)
    for k, (y, db, rev) in enumerate(layers): add(f'layer{k}', o.norm(y, db), rev)
    if hum: add('hum', o.norm(o.drone(), hum), 0)
    f2 = lambda s, x: sosfilt(s, np.vstack([x, x]), axis=0)[o.N:]
    x = dry + .8 * o.loopconv(send, o.IR); x = x + 1.1 * f2(butter(1, 1300, 'highpass', fs=SR, output='sos'), x); x = f2(butter(2, 34, 'highpass', fs=SR, output='sos'), x)
    x = x / np.sqrt((x ** 2).mean()) * .12; c = SR // 10; f = f'{o.W}/{name}.wav'
    for _ in range(3):
        y = np.tanh(x * .9) / .9; wavfile.write(f, SR, (np.clip(np.vstack([y[-c:], y, y[:c]]), -1, 1) * 32767).astype(np.int16))
        r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
        I = float(r.split('I:')[-1].split()[0]); x = x * 10 ** ((loud - I) / 20)
    m = y.mean(1); S = np.abs(np.fft.rfft(m)) ** 2; q = np.fft.rfftfreq(o.N, 1 / SR)
    print('  LUFS %.1f peak %.2f' % (I, np.abs(y).max()), ' <120 %.0f 120-300 %.0f 300-1k %.0f 1-3k %.0f 3-8k %.0f %%' % tuple(100 * S[(q >= a) & (q < b)].sum() / S.sum() for a, b in ((0, 120), (120, 300), (300, 1000), (1000, 3000), (3000, 8000))))
    n = int(o.BEATS / 4); print('  bars', ' '.join('%.0f' % (20 * np.log10(np.sqrt((y[i * o.N // n:(i + 1) * o.N // n] ** 2).mean()) + 1e-9)) for i in range(n)))
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f, '-b:a', '128k', f[:-3] + 'mp3'], check=True)


# ---------------------------------------------------------------- the ten
def glasfaser():
    """Synthetic harpsichord. The riff alone; broken chords that carry the falling line on top; a second one answers; the cello sings the line itself."""
    F = chords('Dm Dm Dm/C Dm/C Bb F/A Eb As Dm Dm Dm/C Dm/C Bb F/A Eb As'); one, two = [], []
    for i, m in enumerate((R1, R2, R1, R4)):
        one += flat(i * 4, m, 0, 80); one += [(i * 4, 1.4, F[i][0] + 12, 64)]; one += flat(32 + i * 4, m, 0, 84); two += flat(32 + i * 4 + .25, m[-3:], 12, 50)
    def broken(at, tune, v):
        for i in range(4):
            r, V = F[4 + i]; N = [low(r)] + [p for p in V]
            for k in range(16):
                b = i * 4 + k / 4; hit = [x for x in tune if x[0] == b]
                if hit: one.append((at + b, .9, hit[0][2], v + 14))
                else: one.append((at + b, .24, N[(0, 1, 2, 3, 2, 1, 2, 3)[k % 8]], v - 12 + 8 * (k % 4 == 0)))
    broken(16, B, 78); broken(48, [], 70)
    cel = T('', 42, -19, .16, .6); kb = T('', 43, -23, 0, .3); ost = T('', 48, -25, -.2, .3); stri = T('', 49, -29, 0, .8)
    ln(cel, 48, B, -12, 88); bass(kb, F, 4, 16, 62); pads(stri, F, 12, 16, 60)
    for i in range(8, 16): [ost.n(i * 4 + k, .4, low(F[i][0]) + (12 if k == 1.5 else 0), 84 if k == 0 else 62) for k in (0, 1.5, 3)]
    breathe(cel)
    mix('glasfaser', {cel: cello(cel), kb: soft(1470, .9), ost: section(ost, 'bow', .85, 2900), stri: strings}, [(o.weich(cembalo(one), 5200), -17, .28), (o.weich(cembalo(two, 9, 0, .5), 3500), -28, .9)], -29)


def maschinenraum():
    """Only drums and metal; the riff is their rhythm. Then low strings play it, the horn stretches the line to one note a bar."""
    F = chords('Dm Dm Dm Dm Dm Dm Dm/C Bb Dm Dm/F Eb As Dm Dm/F Eb As'); h, big = [], []
    for i in range(16):
        b = i * 4; s = i // 4; full = s == 3
        for k in range(16):                                                       # hands: sixteenths in 3 3 2, the holes belong to the others
            if i == 15 and k > 9: break
            acc = k % 8 in (0, 3, 6)
            if acc or s > 0 or k % 2 == 0: h.append((b + k / 4, 'hand', 'mp' if acc else 'pp', (74 if acc else 34) + 6 * s, -.3 if k % 2 else .25))
        for k in ((2.5, 3) if s < 2 else (1, 2.5, 3)): h.append((b + k, 'log', '0' if k == 3 else '2', 46 + 4 * s, .55))
        if s: h += [(b + 1, 'brake', None, 40, -.6), (b + 3, 'brake', None, 50, -.6)]
        if s > 1: big += [(b, 'mallet', 'ff', 92, 0), (b + 1.5, 'mallet', 'f', 62, 0), (b + 2.5, 'stick', 'f', 74, .1)]
        if full: big += [(b + 3 + k / 4, 'stick', 'mf', 56 + 9 * k, .2 - .13 * k) for k in range(4 if i % 2 and i < 15 else 0)]
    ost = T('', 48, -19, -.1, .3); kb = T('', 43, -22, 0, .3); horn = T('', 60, -20, .2, .8); pos = T('', 57, -27, -.2, .7)
    for i in range(4, 15):
        ln(ost, i * 4, (R1, R1, R2, R1)[i % 4], -24 if i % 4 != 2 else -24, 80 if i < 8 else 92)
        if i > 7: kb.n(i * 4, 1.4, F[i][0], 88); kb.n(i * 4 + 2.5, 1.3, F[i][0], 80)
    for j, p in enumerate((62, 60, 58, 57)): horn.n(32 + j * 4, 3.7, p, 76); horn.n(48 + j * 4, 1.8 if j == 3 else 3.7, p, 90); pos.n(48 + j * 4, 3.6, F[12 + j][1][0], 80)
    ln(horn, 61, A3, -12, 92)
    breathe(horn, pos)
    mix('maschinenraum', {ost: section(ost, 'bow', .88, 3100), kb: soft(1470, .9), horn: horn_section(horn), pos: soft(1900, .9)}, [(hits(h, .7, 5200, .85), -19, .22), (hits(big, 1.4, 3000, .62), -19, .4)], -26)


def weite():
    """Two horns that call each other across a wide room, the falling line at half its speed. Nothing else moves."""
    F = chords('Bb Bb Dm/F Dm/F Eb Eb As Am Bb Bb F F Gm Gm Am Am')
    L = T('', 60, -17, -.65, 1.0); R = T('', 60, -20, .7, 1.2); pos = T('', 57, -25, .1, .9); kb = T('', 43, -23, 0, .5); cel = T('', 42, -23, .1, .9); tim = T('', 47, -23, 0, .9); pia = T('', 0, -29, -.1, 1.2)
    ln(L, 0, B, -12, 78, 2); ln(L, 32, B2, -12, 88, 2)
    ln(R, 0, [(5, 2.6, 53), (12, 1, 50), (13, 2.7, 57, 4), (20, 3.2, 55), (28, 1, 52), (29, 2.6, 57, 4), (33, 2.8, 58), (40, 1, 53), (42, 4, 60, 5), (49, 3, 58), (57, 1, 52), (58, 4, 57, 4)], 0, 72)
    for i in range(16):
        if i % 2 == 0: kb.n(i * 4, 7.9, F[i][0], 58 + i)
    for i in range(4, 16): [pos.n(i * 4 + .5 * k, 3.7 - .5 * k, p, 60 + i) for k, p in enumerate(p if p < 63 else p - 12 for p in F[i][1])]
    ln(cel, 32, B2, -24, 78, 2)
    for i in (8, 10, 12, 14): [tim.n(i * 4 + k / 4 - 2, .3, low(F[i][0]), 34 + 6 * k) for k in range(8)]; tim.n(i * 4, 2, low(F[i][0]), 84)
    for b, p in ((15, 81), (31, 76), (47, 81), (62, 76)): pia.n(b, 1.8, p, 52)
    breathe(L, R, pos, cel, bar=8)
    mix('weite', {L: horn_section(L), R: horn_section(R), pos: soft(1500, .95), kb: soft(1300, .9), cel: cello(cel), tim: drum(tim), pia: piano}, [], -26)


def gespraech():
    """Piano and strings: she begins every sentence, the cello ends it. At the end they say it together, and the main theme shows for a moment."""
    F = chords('Dm Dm/C Bb As Bb F/A Eb As Bb F Gm Am Bb F/A Eb As')
    pia = T('', 0, -17, -.2, .75); cel = T('', 42, -18, .25, .65); vio = T('', 48, -24, -.3, .85); bra = T('', 48, -26, .3, .8); stri = T('', 49, -28, 0, .8); kb = T('', 43, -23, 0, .3)
    ln(pia, 0, [(0, 1, 62), (1, 1, 62, -10), (2, 1, 65), (3, 2.4, 62, -6), (6, 1, 67, 2), (7, 1.6, 69, 6)], 0, 70); ln(pia, 8, [(1, 1, 72), (2, 1, 69), (3, 1, 67), (4, 1, 65), (5, 2.6, 64)], 0, 68)
    ln(pia, 16, B[:5], 0, 74); ln(cel, 16, B[5:], -12, 84)
    ln(pia, 32, [(2.5, .5, 81), (3, 1, 79), (6, 1, 76), (7, 1, 77), (10.5, .5, 77), (11, 1, 74), (14, 1.8, 72)], 0, 50); ln(cel, 32, B2, -12, 90)
    ln(vio, 48, B, 0, 78); ln(cel, 48, [(0, 4, 62), (4, 4, 60), (8, 4, 58), (12, 3.6, 57)], -12, 80); ln(pia, 48, B[:5], 0, 78); ln(pia, 60, A3, 0, 72)
    ln(bra, 48, [(0, 2, 65), (2, 2, 62), (4, 4, 65), (8, 4, 62), (12, 3.6, 62)], 0, 66)
    for i, (r, V) in enumerate(F):                                                # the left hand: open tenths, slower than the tune
        if i < 8 or i > 11: pia.n(i * 4, 3.8, low(r), 52); pia.n(i * 4 + 1.5, 2.3, low(r) + (8 if i in (5, 13) else 7) if i % 4 != 2 or i < 4 else V[0], 42)
        else: [pia.n(i * 4 + k / 2, 1.2, (low(r), V[0], V[1], V[2], V[1], V[0], V[1], V[0])[k], 46 if k else 56) for k in range(8)]
    bass(kb, F, 8, 16, 60); pads(stri, F, 8, 16, 52); breathe(cel, vio, bra)
    mix('gespraech', {pia: piano, cel: cello(cel), vio: soft(3000, .8), bra: soft(2300, .9), stri: strings, kb: soft(1470, .9)}, [], -30)


def nachtschicht():
    """Electric piano, deep bass and a dusty beat at half speed. The game at three in the morning."""
    G = [(38, [60, 64, 65, 69]), (34, [57, 60, 62, 65]), (31, [58, 62, 65, 69]), (33, [55, 60, 62, 64])]; k1, k2, sub = [], [], []
    ep = T('', 4, -18, -.15, .45); git = T('', 28, -23, .4, .5); cel = T('', 42, -20, .15, .7); vio = T('', 49, -30, 0, .9)
    for i in range(16):
        r, V = G[i % 4]; b = i * 4; s = i // 4
        for p in V: ep.n(b, 1.7, p, 62); ep.n(b + 2.5, 1.2 if i % 2 else .4, p, 48)
        if i % 2: ep.n(b + 3.25, .7, V[-1] + 3 if i % 4 == 1 else V[-1] + 8, 50)
        if s: 
            sub += [(b, 1.6, low(r) - (0 if low(r) < 44 else 12), 90), (b + 2.25, .5, low(r), 60), (b + 2.75, 1.1, low(r) - (0 if low(r) < 44 else 12), 80)]
            if i < 15: k1 += [(b, 'mallet', 'ff', 88, 0), (b + 2.75, 'mallet', 'f', 64, 0)] + ([(b + 1.25, 'mallet', 'mf', 44, 0)] if i % 2 else [])
            k2 += [(b + 2, 'rim', None, 58, .08)] + [(b + k / 4 + (.05 if k % 2 else 0), 'cabasa', str(1 + k % 5), 40 if k % 4 == 2 else 22, .4) for k in range(16)]
        if s == 2: ln(git, b, (R1, R2, R1, R4)[i % 4], 0, 70)
    for x in B: cel.n(48 + x[0], x[1], x[2] - 12, 88)
    pads(vio, [(r, V) for r, V in G * 4], 12, 16, 46); breathe(cel)
    mix('nachtschicht', {ep: lambda x: o.echo(o.weich(np.tanh(x * 5) / 5, 2600), 3, .25), git: lambda x: o.echo(o.weich(x, 2100), 4, .4), cel: cello(cel), vio: strings},
        [(bubble(sub), -19, .03), (hits(k1, .8, 1800, .7), -21, .08), (hits(k2, .4, 4800), -29, .2)], -31)


def klavier():
    """The piano is damaged: e and f sound together, one key hangs, the tape wavers. What is broken becomes the rhythm, and the cello finds its way round it."""
    F = chords('Dm Dm Dm/C Dm/C Bb F/A Eb As Bb Dm/C Gm Am Bb F/A Eb As')
    pia = T('', 0, -17, -.15, .7); old = T('', 3, -26, .35, .9); cel = T('', 42, -18, .2, .7); kb = T('', 43, -24, 0, .4); far = T('', 60, -29, .5, 1.2)
    ln(pia, 0, R1[:4] + [(2.5, .45, 67)], 0, 70); ln(pia, 4, [(3, 1, 69)], 0, 74); ln(pia, 8, R1, 0, 72); pia.n(11, 1, 68, 34); ln(pia, 12, R4[:2], 0, 66); pia.n(13.5, 2, 64, 66); pia.n(13.5, 2, 65, 60)
    ln(pia, 16, [B[0], B[1], B[3], B[5], B[7], B[8]], 0, 74); pia.n(23, 1, 76, 42); pia.n(23, 1, 77, 40); pia.n(30, 1.8, 64, 68); pia.n(30, 1.8, 65, 60); ln(old, 16, B, 0, 50)
    for k in range(0, 62):                                                        # the hanging key: f belongs to nearly every chord here
        if k % 16 not in (7, 13, 14) and k < 60: pia.n(32 + k / 2, .4, 65, 58 if k % 8 == 0 else 36 + 8 * (k % 3 == 0))
    for i in range(16):
        r = low(F[i][0])
        if i > 7: pia.n(i * 4, 3.6, r, 60); pia.n(i * 4 + 1.5, 2.2, r + 7 if i not in (13, 11) else F[i][1][0], 46)
        elif i > 3: pia.n(i * 4, 3.6, r, 54)
        if i > 7: kb.n(i * 4, 3.9, F[i][0], 56)
    ln(pia, 32, [(3, 1, 81), (7, 1, 79), (11, 1, 77), (15, .9, 76)], 0, 50); ln(cel, 48, B, -12, 88); far.n(38, 5, 57, 60); far.n(46, 1.8, 52, 56)
    breathe(cel, far)
    mix('klavier', {pia: lambda x: wobble(o.echo(o.weich(x, 3000), g=.3)), old: lambda x: wobble(o.weich(x, 2100), .004, 5), cel: cello(cel), kb: soft(1400, .9), far: horn_section(far)}, [], -28)


def zehen():
    """On tiptoe: low clarinet, plucked cellos, many pauses. Vera would never admit that this is funny. The only one with the chromatic step of the old riff."""
    a1 = [*R1[:4], (2.5, .45, 68, 4), (3, .8, 69, 8)]; a2 = [(.5, .45, 72, 4), (1, .45, 69), (1.5, .45, 68), (2, .45, 67), (2.5, .45, 65), (3, .6, 62, 6)]
    kla = T('', 71, -18, .2, .5); fag = T('', 70, -22, -.3, .5); flo = T('', 73, -28, .4, .8); kb = T('', 43, -25, 0, .3); P = []; h = []
    F = chords('Dm Dm Dm As Bb F/A Eb As Bb F/A Gm Am Dm Dm Eb As')
    for b, m in ((0, a1), (8, a1), (32, None), (48, a1), (56, a1)): m and ln(kla, b, m, -12, 78)
    P += flat(4, a2, -12, 76) + flat(12, [(.5, .4, 65), (1, .4, 67), (1.5, .4, 68), (2, .8, 69)], -12, 74)
    ln(kla, 16, B, -12, 76)
    ln(kla, 32, [(0, .4, 74), (.5, .4, 74), (1.5, .4, 72), (2.5, .4, 70), (3, .8, 69), (7, .4, 72), (8, .4, 70), (8.5, .4, 70), (9.5, .4, 69), (10.5, .4, 67), (11, .8, 69), (14, .4, 64), (14.5, .4, 65), (15, .8, 64)], -12, 78)
    ln(fag, 49, a1, -12, 74); ln(fag, 53, a2, -12, 72); ln(kla, 52, a2, -12, 78); ln(flo, 48, [(3.5, .3, 81), (7.5, .3, 74), (11.5, .3, 81)], 0, 66)
    for i in range(4, 15):
        r = low(F[i][0]); b = i * 4
        P += [(b, .4, r, 84), (b + 1.5, .4, r + 7 if i % 4 != 1 else r + 12, 66), (b + 2.5, .4, r + 12 if i % 4 != 1 else r + 3, 70)] + ([(b + 3.5, .3, r - 1 if i % 4 == 0 else r + 1, 58)] if i > 7 and i % 2 == 0 and r - 1 != 37 else [])
        if i > 7: h += [(b + k, 'hand', 'pp', 48, .3) for k in (1, 1.75, 3)] + [(b + 2, 'log', '3', 34, -.5)]
        if i > 7: kb.n(b, .5, F[i][0], 70)
    P += [(60, .4, 45, 90), (60.5, .4, 45, 70), (61.5, .4, 50, 92)]                                      # and stands still
    mix('zehen', {kla: soft(1500, 1), fag: soft(1900, .9), flo: soft(3000, .8), kb: soft(1200, .8)}, [(pizz(P), -20, .35), (hits(h, .5, 4500), -29, .3)], -29)


def sequenzer():
    """Electricity only. Six steps against four beats, so that the pattern keeps turning; its filter opens over the whole loop. Above it one old synthesizer slides down the line."""
    F = chords('Dm Dm Dm Dm Bb Bb Gm Gm Bb F/A Eb As Bb F/A Eb As'); lo, hi, sub, tick = [], [], [], []
    for k in range(256):
        i = k // 16; r, V = F[i]; s = i // 4; q = low(r)
        lo.append((k / 4, (q, q + 7, q + 12, V[0], q + 12, q + 7)[k % 6], 1 if k % 6 == 0 else .6))
        if s and k % 10 in (0, 3, 6): hi.append((k / 4, (V[2], V[1], V[0])[k % 10 // 3] + 12, .8 if k % 10 == 0 else .5))
        if s > 1 and k % 4 == 2: tick.append((k / 4, 'cabasa', str(1 + k % 5), 40, .3))
    up = [(56 + b * .5 + j, p, 1) for j in (0, 3) for b, _, p, *_x in A3]                                # the main theme, very small and quick
    for i in range(4, 16): sub += [(i * 4, 3.8, low(F[i][0]) - (12 if low(F[i][0]) > 43 else 0), 90)]
    lead = [(32 + b, d * .97, p, *x) for b, d, p, *x in B] + [(48 + b, d * .97, p, *x) for b, d, p, *x in B]
    op = lambda b: 1.4 + 5 * np.sin(np.pi * min(1, b / 64) ** 1.3) ** 2
    stri = T('', 50, -27, 0, .9); pads(stri, F, 12, 16, 60)
    mix('sequenzer', {stri: soft(2400, .9)}, [(sequence(lo, op, .22), -20, .2), (sequence(hi, lambda b: 2 + b / 24, .35, saw=False), -25, .5), (bubble(sub, 2), -22, 0), (glide(lead, 5) , -20, .55),
        (sequence([(b, p + 12, v) for b, p, v in up], lambda b: 3, .5), -26, .8), (hits(tick, .3, 5500), -34, .2)], -27)


def schieflage():
    """Seven eighths: the riff without its pause fits exactly. Low strings walk crooked, horns lay the line across, at the end the main theme on top."""
    bar = 3.5; F = chords('Dm Dm Dm Dm Dm Dm Dm/C Bb Bb Dm/F Eb As Bb Dm/F Eb As')
    s1 = [(0, .45, 62), (.5, .45, 62, -12), (1, .45, 65), (1.5, .45, 62, -10), (2, .45, 67, 4), (2.5, .95, 69, 8)]; s2 = [(0, .45, 72, 4), (.5, .45, 69), (1, .45, 67), (1.5, .45, 65), (2, .45, 64), (2.5, .95, 62, 6)]
    ost = T('', 48, -18, -.1, .3); kb = T('', 43, -21, 0, .3); pia = T('', 0, -20, .2, .6); horn = T('', 60, -18, -.2, .75); pos = T('', 57, -25, .25, .6); taik = T('', 116, -19, 0, .6); h = []
    for i in range(16):
        b = i * bar; r = low(F[i][0]); s = i // 4
        for k, p in enumerate((0, 0, 7, 0, 12, 7, 5 if i % 4 == 3 else 7)):
            if i < 15 or k < 5: ost.n(b + k / 2, .4, r + (p if (F[i][0], p) != (34, 5) else 7), 90 if k in (0, 2, 4) else 62)
        if s: kb.n(b, .9, F[i][0], 84); kb.n(b + 2, 1.3, F[i][0], 76)
        if s == 1: ln(pia, b, (s1, s2, s1, s2)[i % 4], 0, 76); ln(pia, b, (s1, s2, s1, s2)[i % 4], -12, 60)
        if s: h += [(b + k, 'hand', 'mp', 52, .3) for k in (1, 2, 3)]
        if s > 1 and i < 15: [taik.n(b + k, .4, p, v) for k, p, v in ((0, 38, 112), (1, 45, 70), (2, 41, 96), (3, 45, 66))]
        if s == 3: [pos.n(b, 3.2, p if p < 63 else p - 12, 84) for p in F[i][1]]; i < 15 and ln(pia, b, s1 if i % 2 == 0 else s2, 12, 54)
    L = [(0, 2, 74), (2, 1.5, 72), (3.5, 3.3, 69), (7, 2, 70), (9, 1.5, 67), (10.5, 3.2, 69)]
    ln(horn, 28, L, -12, 84); ln(horn, 42, [(0, 2, 62), (2, 1.5, 69, 2), (3.5, 3.3, 76, 6), (7, 2, 74), (9, 1.5, 70), (10.5, 3, 69)], -12, 96); breathe(horn, bar=bar)
    mix('schieflage', {ost: section(ost, 'bow', .88, 3100), kb: soft(1470, .9), pia: piano, horn: horn_section(horn), pos: soft(2000, .9), taik: drum(taik)}, [(hits(h, .6, 4500), -27, .3)], -27)


def rueckwaerts():
    """Every note of the line comes out of the dark backwards and breaks off when it is there. Nothing marks the time. Only warmth is added: violas, then a bass."""
    F = chords('Bb Bb F/A F/A Eb Eb As As Bb F/A Eb As Bb F Gm Am')
    rev = T('', 0, -18, -.2, .9); rev2 = T('', 11, -27, .4, 1.0); after = T('', 0, -25, .3, 1.1); bra = T('', 48, -22, .15, .9); kb = T('', 43, -23, 0, .5); trem = T('', 44, -30, -.4, 1); cel = T('', 42, -21, .2, .8)
    def back(track, b, d, p, v): track.n((o.BEATS - b) % o.BEATS, d, p, v)       # rendered forwards, then the whole loop is turned round
    slow = [(4, 74), (6, 72), (8, 69), (14, 72), (18, 70), (21, 67), (24, 69), (29, 64)]
    for b, p in slow: back(rev, b, 2.6, p, 84); back(rev2, b, 3, p + 12, 70); after.n(b, 1.8, p - 12, 54)
    for at, tune in ((32, B), (48, B2)):
        for x in tune: back(rev, at + x[0], 1.6 if x[1] > 1.5 else .9, x[2], 84); x[1] > 1.5 and (after.n(at + x[0], 1.8, x[2], 56), back(rev2, at + x[0], 2.4, x[2] + 12, 66))
    for i in range(4, 16): [bra.n(i * 4, 4.05, p, 54 + i) for p in F[i][1]]
    for i in range(8, 16): kb.n(i * 4, 3.9, F[i][0], 64)
    for b, p in ((44, 81), (60, 81)): trem.n(b, 3.8, p, 60)
    ln(cel, 48, [(0, 4, 62), (4, 4, 60), (8, 4, 58), (12, 3.6, 57)], -12, 78); breathe(bra, cel, trem)
    turn = lambda x: o.weich(x[::-1], 2900)
    mix('rueckwaerts', {rev: turn, rev2: turn, after: piano, bra: soft(1900, .95), kb: soft(1300, .9), trem: soft(2800, .8), cel: cello(cel)}, [], -26)


ALL = {f.__name__: (f, 14 if f is schieflage else 16) for f in (glasfaser, maschinenraum, weite, gespraech, nachtschicht, klavier, zehen, sequenzer, schieflage, rueckwaerts)}
if __name__ == '__main__':
    for name in sys.argv[2:] or ALL:
        f, bars = ALL[name]; o.begin(os.path.join(sys.argv[1], name), 84, bars); o.OUT = o.W; f()
