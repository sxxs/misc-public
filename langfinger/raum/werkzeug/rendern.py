"""Renders partitur.py into ../musik/.
Needs: apt install fluidsynth musescore-general-soundfont-lossless (MuseScore General, MIT, recorded instruments), pip install mido numpy scipy pyloudnorm, ffmpeg.
  python3 rendern.py spuren    every instrument on its own (cached outside the repository, about half a minute)
  python3 rendern.py mischen   stems, one-shots, preview, dauer.json, noten.json
Afterwards: python3 pruefen.py
Seamless by construction: what rings on after the last bar is added to the start, reverb and limiter run in a circle."""
import json, os, subprocess, sys, tempfile, warnings
from concurrent.futures import ThreadPoolExecutor
import numpy as np, mido, random, pyloudnorm
from scipy.io import wavfile
from scipy.ndimage import minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt
import partitur as P
warnings.filterwarnings('ignore')
SR = 44100; N = round(P.BEATS * 60 / P.BPM * SR); SPB = 60 / P.BPM
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musik'); TMP = os.environ.get('LANGFINGER_TMP') or os.path.join(tempfile.gettempdir(), 'langfinger-musik')
SF = next((f for f in ('/usr/share/sounds/sf2/MuseScore_General_Full.sf2', '/usr/share/sounds/sf3/MuseScore_General.sf3', '/usr/share/sounds/sf2/FluidR3_GM.sf2') if os.path.exists(f)), None)
PAD = .1                                          # copy of the loop's end before, of its start after the loop: survives every MP3 decoder
LEVEL = dict(bett=-24, graf=-21, geist=-22, voll=-18.5); RATE = dict(bett=96, graf=56, geist=56, voll=112, vorschau=96)
meter = pyloudnorm.Meter(SR)
def lufs(x): return meter.integrated_loudness(np.vstack([x] * (1 + int(2 * SR / len(x)))) if len(x) < 2 * SR else x)
def synth(name, ev, bend, lead=1.0, seed=0, rng=2):
    """Plays one instrument dry; returns stereo starting `lead` seconds before beat 0."""
    t = P.TR[name]; r = random.Random(name + str(seed)); drum = t['bank'] == 128; ch = 9 if drum else 0
    m = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=round(60e6 / P.BPM))); off = lead / SPB
    cc = lambda c, v: mido.Message('control_change', channel=ch, control=c, value=v)
    L = [(0, 0, cc(0, 0 if drum else t['bank'])), (0, 1, mido.Message('program_change', channel=ch, program=t['prog']))] + [(0, 2 + k, cc(c, v)) for k, (c, v) in enumerate(((7, 100), (10, 64), (91, 0), (93, 0), (101, 0), (100, 0), (6, rng)))]
    for b, d, p, v in ev:
        a = b + off + t['late'] + max(-.02, min(.02, r.gauss(0, t['loose'])))
        L += [(a, 20, mido.Message('note_on', channel=ch, note=p, velocity=int(max(1, min(127, v + r.gauss(0, 3)))))), (a + d, 10, mido.Message('note_off', channel=ch, note=p))]
    L += [(b + off, 15, mido.Message('pitchwheel', channel=ch, pitch=v)) for b, v in bend]; last = 0
    for a, _, e in sorted(L, key=lambda x: (x[0], x[1])): k = max(last, round(a * 960)); tr.append(e.copy(time=k - last)); last = k
    f = os.path.join(TMP, f'{name}-{seed}'.replace(' ', '_')); m.save(f + '.mid')
    subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '.5', '-r', str(SR), '-o', 'synth.midi-bank-select=gs', '-O', 'float', '-T', 'wav', '-F', f + '.wav', SF, f + '.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x = wavfile.read(f + '.wav')[1].astype(float); os.remove(f + '.wav'); os.remove(f + '.mid'); return x
def fold(x, lead):                                # onto the circle: run-in and ringing end land where they belong
    y = np.zeros((N, 2)); i = (np.arange(len(x)) - round(lead * SR)) % N; np.add.at(y, i, x); return y
def room(secs=1.5, seed=3):                       # a stone hall, not too large: early reflections and a dark tail
    r = np.random.default_rng(seed); n = int(secs * SR); t = np.arange(n) / SR; h = r.standard_normal((n, 2)) * np.exp(-t * 6.9 / secs)[:, None]
    h = sosfilt(butter(1, 3200, 'low', fs=SR, output='sos'), h, axis=0); h = sosfilt(butter(2, 220, 'high', fs=SR, output='sos'), h, axis=0); h[:int(.018 * SR)] = 0
    for d, a in ((.011, 9), (.017, -7), (.023, 6), (.031, 5)): h[int(d * SR)] += (a * .5, a * .4) if d < .02 else (a * .3, a * .45)
    return h / np.sqrt((h ** 2).sum(0))
HALL = room()
def circ(x, h): n = len(x); return np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(h, n, axis=0), n, axis=0)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), np.vstack([x, x]), axis=0)[len(x):]
def bell(x, f, db, q=1):                          # one equaliser band, also in a circle
    F = np.fft.rfftfreq(len(x), 1 / SR); g = 10 ** (db / 20 * np.exp(-(np.log2(np.maximum(F, 1) / f) * q) ** 2)); return np.fft.irfft(np.fft.rfft(x, axis=0) * g[:, None], len(x), axis=0)
def place(x, t):                                  # high-pass, position, room
    x = hp(x, t['hp']); m = x.mean(1); a = (t['pan'] + 1) * np.pi / 4; w = np.stack([m * np.cos(a), m * np.sin(a)], 1) * 1.414 * .8 + x * .2; return w + circ(np.stack([m, m], 1), HALL) * t['wet']
def limit(x, top, ms=6):
    k = int(ms * SR / 1000) | 1; g = np.minimum(1, top / np.maximum(np.abs(x).max(1), 1e-9)); g = minimum_filter1d(g, 2 * k + 1, mode='wrap')
    for _ in range(2): g = uniform_filter1d(g, k, mode='wrap')
    return x * g[:, None]
def gate_db(x, thr=-30):                          # loudness while it sounds
    return lufs(x)
def spuren():
    os.makedirs(TMP, exist_ok=True)
    def one(name):
        t = P.TR[name]; x = fold(synth(name, t['ev'], t['bend']), 1.0); assert np.abs(x).max() > 1e-3, name + ' is silent'; np.save(os.path.join(TMP, name.replace(' ', '_')), x.astype(np.float32)); return name
    with ThreadPoolExecutor(4) as ex: print(', '.join(ex.map(one, P.TR)))
def stems():
    S = {k: np.zeros((N, 2)) for k in LEVEL}
    for name, t in P.TR.items():
        x = place(np.load(os.path.join(TMP, name.replace(' ', '_') + '.npy')).astype(float), t); t['gain'] = 10 ** ((t['lvl'] - gate_db(x)) / 20); S[t['stem']] += x * t['gain']
    S['voll'] = bell(bell(S['voll'], 300, -2.5, 1.2), 2400, 1.5); S['graf'] = bell(bell(S['graf'], 1300, 3), 220, -2); S['geist'] = bell(S['geist'], 2600, 1.5)
    for k in S:
        if k in ('graf', 'geist'): S[k] = np.repeat(S[k].mean(1, keepdims=True), 2, 1)
        S[k] *= 10 ** ((LEVEL[k] - lufs(S[k])) / 20); S[k] = limit(S[k], dict(bett=.3, graf=.36, geist=.3, voll=.5)[k])
    # the big layer gives way wherever the sum would get too loud, so all four fit together at gain 1
    rest = S['bett'] + S['graf'] + S['geist']; tot = np.abs(rest + S['voll']).max(1); k = 401; g = np.minimum(1, .8 / np.maximum(tot, 1e-9)); g = minimum_filter1d(g, 2 * k + 1, mode='wrap')
    for _ in range(2): g = uniform_filter1d(g, k, mode='wrap')
    print('common limiter: at most %.1f dB, active %.2f %% of the time' % (-20 * np.log10(g.min()), 100 * (g < .98).mean()))
    return {k: x * g[:, None] for k, x in S.items()}
def mp3(name, x, kb, mono=False):
    f = os.path.join(OUT, name + '.mp3'); y = x[:, :1] if mono else x
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ac', str(y.shape[1]), '-ar', str(SR), '-i', '-', '-map_metadata', '-1', '-b:a', f'{kb}k', f], input=y.astype(np.float32).tobytes(), check=True); return f
def shot(name):
    secs, ev = P.SHOTS[name]; n = int(secs * SR); y = np.zeros((n + 4 * SR, 2))
    for t in dict.fromkeys(e[0] for e in ev):
        b = P.SHOT_BEND.get((name, t), []); x = synth(t, [e[1:] for e in ev if e[0] == t], b, lead=.1, seed=name, rng=12 if b else 2); x = x[int(.09 * SR):][:len(y)]; x = np.vstack([x, np.zeros((len(y) - len(x), 2))])
        y += place(x, P.TR[t]) * P.TR[t]['gain'] * (2 if P.TR[t]['stem'] in ('graf', 'geist') else 1)
    y = y[:n]; f = int(min(.9, secs * .3) * SR); y[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 2; y[:40] *= np.linspace(0, 1, 40)[:, None]
    y *= 10 ** ((-15 - lufs(y)) / 20); return limit(np.vstack([y, np.zeros((600, 2))]), .7)[:n]
def vorschau(S, sh):
    bar = N / P.BARS; at = lambda b: round(b * bar)
    # (bar in the loop, {stem: gain}) from there on; the loop itself never stops
    plan = [(25, dict(bett=1)), (29, dict(bett=1, graf=1)), (33, dict(bett=1, graf=1, geist=.45)), (37, dict(bett=1, graf=.35, geist=1)), (43, dict(bett=1, graf=.9, geist=1, voll=.55)), (45, dict(bett=1, graf=1, geist=1, voll=1)), (53, {})]
    n = at(53 - 25); y = np.zeros((n + 7 * SR, 2)); idx = (np.arange(n) + at(24)) % N
    for k in S:
        g = np.zeros(n)
        for (b, v), (e, _) in zip(plan, plan[1:]): g[at(b - 25):at(e - 25)] = v.get(k, 0)
        y[:n] += S[k][idx] * uniform_filter1d(g, int(.35 * SR), mode='nearest')[:, None]
    y[n - 300:n] *= np.linspace(1, 0, 300)[:, None]
    b = at(35.75 - 25); dk = np.ones(len(y)); dk[b:b + int(1.2 * SR)] = .4; y *= uniform_filter1d(dk, 4000)[:, None]; x = sh['beute']; y[b:b + len(x)] += x * .8
    x = sh['sieg']; y[n:n + len(x)] += x; return limit(y[:n + len(x) + SR // 2], .85)
def mischen():
    os.makedirs(OUT, exist_ok=True); S = stems(); p = round(PAD * SR)
    for k, x in S.items(): mp3(k, np.vstack([x[-p:], x, x[:2 * p]]), RATE[k], k in ('graf', 'geist'))
    sh = {k: shot(k) for k in P.SHOTS}
    for k, x in sh.items(): mp3(k, x, 80)
    mp3('vorschau', vorschau(S, sh), RATE['vorschau'])
    json.dump(dict(loop=round(N / SR, 6), start=PAD, bpm=P.BPM, beats=P.BEATS), open(os.path.join(OUT, 'dauer.json'), 'w'))
    row = lambda ev: '[' + ','.join('[%g,%g,%d]' % e[:3] for e in sorted(ev)) + ']'
    open(os.path.join(OUT, 'noten.json'), 'w').write('{"graf":%s,\n"geist":%s}\n' % (row(P.GRAF), row(P.GEIST)))
if __name__ == '__main__':
    for a in sys.argv[1:] or ['spuren', 'mischen']: globals()[a]()
