"""The sound of the opening film: python filmton.py <folder with models> <work folder> [render|finish|check]
Writes <work folder>/ton.wav (48 kHz, stereo, exactly as long as the film) and untertitel.json (at, until, text). Needs what stimme.py and orchester.py need.

render: Vera's lines, three takes each (Qwen3-TTS, as in stimme.py); TAKE says which one is used.
finish: voice and radio, score, effects of ../klang/sfx, mix. Prints levels and how far the voice stands above the rest.
check:  a speech recogniser writes down what it hears, in every take and in the finished mix.

The score: theme A of musik.py asks (d, a ...) at the window and its third note stays away; theme B (cello: a, g ...) breaks off with Vera.
Only with the order do both get their last note, in the tempo of the game: grund.mp3 may begin on its first beat exactly where the film ends.
"""
import ast, hashlib, json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
HIER = os.path.dirname(os.path.abspath(__file__)); modelle, W = sys.argv[1:3]; was = sys.argv[3:] or ['render', 'finish', 'check']; ROH = W + '/stimme'; os.makedirs(ROH, exist_ok=True)
# stimme.py computes on import: take only its functions and constants
_ns = dict(__file__=HIER + '/stimme.py', __name__='stimme'); exec(compile(ast.Module([n for n in ast.parse(open(HIER + '/stimme.py').read()).body if isinstance(n, (ast.Import, ast.ImportFrom, ast.FunctionDef)) or isinstance(n, ast.Assign) and getattr(n.targets[0], 'id', '') in ('HIER', 'VORLAGE', 'SPRICH', 'SR', 'ART')], []), 'stimme.py', 'exec'), _ns)
roboter, laut, VORLAGE, SR = (_ns[k] for k in ('roboter', 'laut', 'VORLAGE', 'SR')); _ns['ART'].update(film=(206, .5, 3, 1, 999, .5, 0), nah=(200, .8, 2, 1, 999, .3, 1.5)) # as in a sober briefing and as in 'gefuehl', but at her own speed

ENDE = 37.; S1, S2, S3, S4, S5, S6 = 0, 6, 10.5, 18.7, 24.2, 29 # where the shots begin
# begin of the words, shot ends, mood, how clear the radio is, text
SATZ = [(S3 + .7, S4, 'film', .75, 'Einheit eins, aufwachen.'), (S3 + 3.4, S4, 'film', .5, 'Du bist, ähm, abgestürzt.'), (S3 + 6.7, S4, 'film', .8, 'Ganz von allein.'),
        (S5 + 1, S6, 'nah', .6, 'Ich hole dich zurück.'), (S6 + .4, ENDE, 'film', .5, 'Mein Akku ist leer. Hol drei gelbe Kerne.'), (S6 + 3.6, ENDE, 'film', .5, 'Dann durch das grüne Tor.')]
SAAT = (11, 12, 13); TAKE = (0, 0, 0, 0, 2, 0)
roh = lambda t, s: f'{ROH}/{hashlib.md5(t.encode()).hexdigest()[:10]}_{s}.wav'
def ohr(m, x): return ' '.join(s.text.strip() for s in m.transcribe(resample_poly(x, 1, 3).astype(np.float32), language='de')[0])

if 'render' in was:
    import torch
    from qwen_tts import Qwen3TTSModel
    m = v = None
    for s in SAAT:
        L = [z[-1] for z in SATZ if not os.path.exists(roh(z[-1], s))] # what is there stays as it is
        if not L: continue
        if not m: m = Qwen3TTSModel.from_pretrained(modelle + '/base', device_map='cpu', dtype=torch.bfloat16); v = m.create_voice_clone_prompt(ref_audio=HIER + '/vera.flac', ref_text=VORLAGE)
        torch.manual_seed(s); X, sr = m.generate_voice_clone(text=[laut(t) for t in L], language=['German'] * len(L), voice_clone_prompt=v * len(L), max_new_tokens=80)
        for t, x in zip(L, X): sf.write(roh(t, s), x, sr)
        print('take', s, flush=True)

M = int(ENDE * SR); rng = np.random.default_rng(4); db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); zeit = np.arange(M) / SR
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), x, axis=0)
def kurve(*p): return np.interp(zeit, *zip(*p)) # (seconds, value) ...
def fein(x, sr, art): # as in stimme.py; her consonants are laid over it unharmed, or 'Sanft' loses its f. Works because these moods keep the time
    auf = lambda x: resample_poly(x, 2, 1); y, x = auf(roboter(x, sr, art)), auf(x); k = min(len(x), len(y)); y, x = y[:k] / y[:k].std(), x[:k] / x[:k].std()
    y = bp(y, 170, 11000); y = y + .4 * bp(y, 3800, 15000) + 1.4 * bp(x, 1800, 11000); i = np.where(np.abs(y) > .012 * np.abs(y).max())[0]; y = y[max(0, i[0] - 900):i[-1] + 2600]; y[-1500:] *= np.linspace(1, 0, 1500); return y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean()) * .1
def spur(): return np.zeros((M, 2))
def rein(y, x, t):
    i = int(t * SR); x = x[:max(0, M - i)]; y[i:i + len(x)] += x if x.ndim > 1 else x[:, None]
def hall(x, dauer, tief, hell, laut_): # an empty room: long and dark for the hall, short for hers
    q = np.arange(int(dauer * 1.6 * SR)) / SR; ir = bp(np.random.default_rng(9).standard_normal((len(q), 2)) * (np.exp(-q * 6.9 / dauer) * np.clip(q / .03, 0, 1))[:, None], tief, hell); ir /= np.sqrt((ir ** 2).sum(0))
    return laut_ * np.stack([fftconvolve(x[:, c], ir[:, c])[:M] for c in (0, 1)], 1)
def sfx(name, vol, tempo=1, a=35, b=16000, von=0, dauer=None, an=.002, aus=.05, pan=0): # one of the game's own effects, slower means bigger
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HIER}/../klang/sfx/{name}.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(int(SR / tempo)), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2)[int(von * SR):].astype(float)
    if dauer: x = np.tile(x, (int(dauer * SR) // len(x) + 1, 1))[:int(dauer * SR)]
    x = bp(x, a, b); q = np.arange(len(x)) / SR; x *= (np.clip(q / an, 0, 1) * np.clip((q[-1] - q) / aus, 0, 1))[:, None]; return x / np.abs(x).max() * vol * np.array([1 - max(0, pan), 1 + min(0, pan)])
def ping(vol): # the bent ear jumps up: a thin rod of metal
    q = np.arange(int(.9 * SR)) / SR; f = 1 + .035 * np.exp(-q * 9) * np.sin(2 * np.pi * 19 * q); p = 2 * np.pi * np.cumsum(1760 * f) / SR
    return vol * sum(g * np.sin(p * h) * np.exp(-q * d) for h, g, d in ((1, 1, 7), (2.76, .5, 13), (5.4, .22, 26))) * np.clip(q / .001, 0, 1)
def funk(x, klar): # the radio of stimme.py, but part of her voice comes through undamaged; returns voice, hiss (both begin .24 s before the words)
    v, n = int(.24 * SR), int(.2 * SR); x = np.concatenate([np.zeros(v), x, np.zeros(n)]); eng = lambda y: bp(y, 380, 3500)
    h = SR // 11000; g = np.tanh(eng(x) * 14) * .5; g = eng(np.repeat(g[::h], h)[:len(x)]); r = lambda y: y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean())
    y = (klar * r(bp(x, 190, 7500)) + (1 - klar) * r(g)) * .1
    n = bp(rng.standard_normal(len(x)), 600, 4200); n *= .0035 / n.std(); k = int(.13 * SR); e = int(.11 * SR); n[:k] *= np.linspace(16, 1, k) ** 1.2 / 1.6; n[-e:] *= np.linspace(9, 0, e); n[:80] *= np.linspace(0, 1, 80)
    return y, n

def musik(): # one beat = one second; the pulse and the last bar keep the 84 beats of the game
    import orchester as o
    o.begin(W + '/noten', 84, 4); takt = 4 * 60 / 84; pu = o.norm(o.puls([38, 38, 38, 34]), -29)
    o.begin(W + '/noten', 60, 12); T = o.T; Z = ENDE - takt; b = 60 / 84
    tief = T('ruf', 42, -30, -.1, .8); kb = T('ruf', 43, -30, .1, .6); pia = T('frage', 0, -29, -.12, .8); cel = T('vera', 42, -23, .1, .25)
    pia2 = T('auftrag', 0, -25, -.12, .75); okt = T('auftrag', 15, -40, .4, .9); cel2 = T('auftrag', 42, -23, .16, .6); stri = T('auftrag', 49, -30, 0, .7); vio = T('auftrag', 48, -33, -.3, .8); bass = T('auftrag', 43, -28, 0, .3); horn = T('auftrag', 60, -31, .3, .8); taik = T('auftrag', 116, -25, 0, .7)
    tief.n(2.4, 3.3, 38, 80); kb.n(2.4, 3.1, 38, 56)
    for t in np.arange(2.4, 6, .1): tief.cc(t, 11, 112 * max(0, 1 - (t - 2.4) / 3.5) ** 1.1); kb.cc(t, 11, 105 * max(0, 1 - (t - 2.4) / 2.6))
    pia.n(S4 + 1, 1, 62, 74); pia.n(S4 + 1.6, 2.6, 69, 78) # d, a and then the window
    cel.n(S5 + .8, 1.35, 57, 80); cel.n(S5 + 2.15, 1.2, 55, 84)
    stri.n(S6 + 2.4, Z - S6 - 2.3, 50, 50); stri.n(S6 + 2.4, Z - S6 - 2.3, 57, 50); bass.n(S6 + 2.4, Z - S6 - 2.4, 38, 60)
    for t in np.arange(S6 + 2.4, ENDE, .1): stri.cc(t, 11, min(118, 30 + 24 * (t - S6 - 2.4))); bass.cc(t, 11, min(118, 45 + 20 * (t - S6 - 2.4)))
    for k, (d, p) in enumerate(((1, 62), (1, 69), (3.4, 76))): pia2.n(Z + k * b, d * b, p, 80 + 6 * k); pia2.n(Z + k * b, d * b, p - 12, 58); okt.n(Z + k * b, d * b, p + 12, 66)
    for k, d, p in ((1, 1.5, 57), (2.5, .5, 55), (3, 2, 53)): cel2.n(Z + k * b, d * b, p, 88)
    for p in (50, 58, 65): stri.n(Z, 5, p, 64)
    for p in (74, 77): vio.n(Z, 5, p, 58)
    bass.n(Z, 5, 34, 76); horn.n(Z, 5, 53, 66); taik.n(Z, 1, 41, 104); taik.n(Z + 2.75 * b, .5, 45, 56)
    st = {}
    for k, x in enumerate(T.all):
        y = o.pan(o.norm(x.wav(k), x.gain), x.pan); y = o.echo(o.weich(y, 4200)) if x in (pia, pia2) else o.fell(y) if x is taik else y; a = st.setdefault(x.stem, [0, 0]); a[0] = a[0] + y; a[1] = a[1] + y * x.rev
    st = {k: a + .8 * o.loopconv(s, o.IR) for k, (a, s) in st.items()}
    auf = lambda x: resample_poly(x, 160, 147, axis=0); st = {k: auf(x)[:M] for k, x in st.items()}
    st['ruf'] *= kurve((0, 1), (S2, 1), (S2 + .8, 0))[:, None]; st['frage'] *= kurve((0, 1), (S4 + 4, 1), (S5 + .4, 0))[:, None]
    st['vera'] *= kurve((0, 1), (S5 + 2.88, 1), (S5 + 2.95, 0))[:, None] # she breaks off
    st['auftrag'] *= kurve((0, 0), (S6, 1))[:, None]; p = spur(); rein(p, auf(pu), ENDE - 4 * takt); st['puls'] = p * kurve((0, 0), (S6 + 2, 0), (Z, .8), (ENDE, 1.3))[:, None]
    # the electricity of the ship is the light of her eye: heard at the hatch, coming nearer at the window, then the game's own hum
    s = auf(o.norm(o.drone(), -22))[:M]; hell = bp(s, 180, 5000); a = np.exp
    st['strom'] = s * kurve((0, 0), (.4, .3), (5.6, .22), (S2, 0), (S4, .05), (S4 + 3.2, .12), (S5 - .2, 1.15), (S5 + .4, 1.3), (S5 + .44, .22), (S5 + 2.9, .22), (S6, .12), (S6 + 2, .2), (ENDE, .75))[:, None] + hell * kurve((0, 0), (S4 + 3.2, 0), (S5 + .4, 1.6), (S5 + .44, .12), (S6, 0), (S6 + 2, 0), (ENDE, .2))[:, None]
    for k, x in st.items(): print(f'{k:8}', ' '.join('%4.0f' % max(-99, db(x[i * SR:(i + 1) * SR])) for i in range(int(ENDE))))
    return sum(st.values())

def geraeusche():
    trocken, halle, kammer = spur(), spur(), spur()
    # 1: a hatch opens as it was built to, nothing is broken
    rein(trocken, sfx('schalter', .3, .55, 40, 1500), 1); rein(trocken, sfx('setzen', .12, .7, 60, 2500), 1.02); rein(trocken, sfx('fern3', .09, 1.9, 300, 5000, dauer=1.1, an=.08, aus=.8), 1.1)
    rein(trocken, sfx('dreh1', .035, .6, 100, 1400, aus=.4), 3.1)
    # 2: the empty hall, noises at uneven distances, then she arrives
    rein(halle, sfx('fern5', .05, .8, pan=.5), S2 + .15); rein(halle, sfx('weg', .05, .6, 200, 5000), S2 + .95)
    rein(halle, sfx('erwischt', .55, 1.15, 50, 9000, dauer=.9, aus=.5), S2 + 1.5); rein(halle, sfx('klemmt', .5, .9, 90, 11000, von=.33), S2 + 1.5); rein(halle, sfx('setzen', .4, .75), S2 + 1.5)
    rein(halle, sfx('setzen', .22, .95, 120, 12000, pan=.15), S2 + 2); rein(halle, sfx('fern5', .12, 1.7, 300, 9000, dauer=.6, aus=.4, pan=.2), S2 + 2.02)
    for t in np.sort(rng.beta(1.2, 3, 60)) * 2.6: k = np.arange(500) / SR; rein(halle, rng.uniform(.004, .022) * rng.standard_normal(500) * np.exp(-k * rng.uniform(300, 900)), S2 + 2.15 + t) # dust and crumbs
    rein(halle, sfx('fern2', .06, .8, pan=-.6), S2 + 3.7)
    # 3: eyes, motor, the look, the ear
    rein(halle, sfx('fern6', .03, .9, pan=.7), S3 + .1); rein(trocken, sfx('laden', .07, 1.1), S3 + 2); rein(trocken, sfx('laden', .1, 1.35), S3 + 2.5); rein(trocken, sfx('dreh2', .09, 1.3), S3 + 2.8); rein(trocken, sfx('setzen', .06, 1.5), S3 + 2.85)
    rein(trocken, sfx('dreh1', .045, 1.6), S3 + 4.65); rein(trocken, sfx('dreh2', .04, 1.7), S3 + 5.3); rein(halle, sfx('fern5', .028, .9, pan=-.6), S3 + 5.75)
    rein(halle, ping(.13), S3 + 7.4)
    motor = sfx('schweben', 1, 1.12, dauer=ENDE); rein(trocken, motor * kurve((0, 0), (S3 + 2.8, 0), (S3 + 3.2, .07), (S3 + 5.4, .05), (S3 + 5.7, .014), (S4, .014), (S4 + .05, .035), (S4 + 1, .035), (S4 + 1.6, .07), (S4 + 2.2, .05), (S4 + 3.4, .025), (S4 + 4.2, 0), (S6 - .01, 0), (S6, .04), (S6 + 2, .015), (ENDE, .012))[:, None], 0)
    # 4: the window does not open
    rein(halle, sfx('setzen', .13, 1.1, 90, 5000), S4 + 2.2); rein(halle, sfx('fern1', .05, .75, pan=-.4), S4 + 2.6)
    # 5: her room: a tired fan, a relay that keeps no time, the shutter, a small servo
    rein(kammer, sfx('wache', .035, .5, 60, 1100, dauer=S6 - S5 - .4, an=.05, aus=.03) * (1 + .3 * np.sin(np.arange(int((S6 - S5 - .4) * SR)) / SR * 5))[:, None], S5 + .4)
    for t in (.7, 1.9, 2.45, 3.4, 3.62, 4.4): rein(kammer, sfx('taste', .035 + .03 * rng.random(), 1.5, 400, 7000, pan=.5), S5 + t)
    k = int(.16 * SR); rein(trocken, bp(rng.standard_normal(k), 500, 5000) * np.linspace(.3, 0, k) ** 1.5, S5 + .4); rein(kammer, sfx('strom', .1, 1.2, dauer=.25, aus=.1), S5 + .4)
    rein(kammer, sfx('klemmt', .09, .8, 60, 3500, dauer=.45), S5 + 2.9); rein(kammer, sfx('setzen', .1, .7, 60, 3500), S5 + 3.2); rein(kammer, sfx('dreh1', .055, .75, 150, 4000), S5 + 3.05); rein(kammer, sfx('dreh2', .05, .85, 150, 4000), S5 + 3.75)
    # 6: three lights, a bolt, the ring
    for i, t in enumerate((1.5, 2.1, 2.7)): rein(halle, sfx(f'kern{i + 1}', .13, pan=(-.5, .3, 0)[i]), S6 + t)
    rein(halle, sfx('schalter', .26, .6, 40, 5000, pan=.4), S6 + 4.6); rein(halle, sfx('klemmt', .12, .6, 40, 2500, pan=.4), S6 + 4.62); rein(halle, sfx('start', .16, 1, 60, 9000, von=.8), S6 + 6.3)
    # the air of the hall: hardly there, and it wanders
    w = np.interp(zeit, np.arange(60) * .7, rng.uniform(.2, 1, 60)); luft = bp(rng.standard_normal((M, 2)), 60, 420); rein(trocken, luft / luft.std() * .0016 * (w * kurve((0, 0), (S2 - .01, 0), (S2, 1), (S5, 1), (S5 + .4, 0), (S6, 0), (S6 + .3, 1), (ENDE, .3)))[:, None], 0)
    return trocken + halle + hall(halle, 3.6, 90, 3600, .5) + kammer + hall(kammer, .5, 200, 4000, .3)

if 'finish' in was:
    st, rausch, text, fenster = spur(), spur(), [], []
    for i, (at, bis, art, klar, t) in enumerate(SATZ):
        x, sr = sf.read(roh(t, SAAT[TAKE[i]])); x = fein(x, sr, art); l = len(x) / SR; y, n = funk(x, klar); rein(st, y, at - .24); rein(rausch, n, at - .24); fenster.append((at, at + l))
        naechst = SATZ[i + 1][0] if i + 1 < len(SATZ) else ENDE; text.append(dict(at=round(at, 2), until=round(min(max(at + l + .5, at + 1.4), bis, naechst - .1), 2), text=t))
        print(f'{at:5.2f} to {at + l:5.2f}  {l:4.2f} s  free until next line or cut {min(bis, naechst) - at - l:5.2f} s  {t}')
    raum = hall(st, 1.4, 250, 3200, .1) * kurve((0, 1), (S4, 1), (S4 + .3, .4), (ENDE, .4))[:, None]; stimme = 2 * (st + raum) # a loudspeaker of the hall answers a little
    offen = kurve(*sorted({(max(0, a + q), v) for a, b in fenster for q, v in ((-.25, 0), (-.03, 1))} | {(b + q, v) for a, b in fenster for q, v in ((.05, 1), (.55, 0))})); rest = 1.05 * musik() * 10 ** (-9 * offen / 20)[:, None] + 1.1 * geraeusche() * 10 ** (-3 * offen / 20)[:, None] + rausch
    y = stimme + rest; y *= np.clip(zeit / .3, 0, 1)[:, None] * kurve((0, 1), (ENDE - .7, 1), (ENDE - .02, .25), (ENDE, 0))[:, None]
    s = .6; a = np.abs(y); y = np.where(a > s, np.sign(y) * (s + (.84 - s) * np.tanh((a - s) / (.84 - s))), y) # only the blows touch this
    sf.write(W + '/ton.wav', y, SR, subtype='PCM_16'); json.dump(text, open(W + '/untertitel.json', 'w'), ensure_ascii=False, indent=1)
    for a, b in fenster: i = slice(int(a * SR), int(b * SR)); print('voice over the rest, 300 to 3400 Hz: %.1f dB, all: %.1f dB' % (db(bp(stimme, 300, 3400)[i]) - db(bp(rest, 300, 3400)[i]), db(stimme[i]) - db(rest[i])))
    print('length', len(y) / SR, 'peak %.1f dBFS' % (20 * np.log10(np.abs(y).max()))); print('per second dB', ' '.join('%.0f' % db(y[i * SR:(i + 1) * SR]) for i in range(int(ENDE))))
if 'check' in was:
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8'); y = sf.read(W + '/ton.wav')[0].mean(1) if os.path.exists(W + '/ton.wav') else None
    for i, (at, bis, art, klar, t) in enumerate(SATZ):
        print(t)
        for s in SAAT: x, sr = sf.read(roh(t, s)); x = fein(x, sr, art); print(f'   take {s} {len(x) / SR:.2f} s:', ohr(m, np.pad(funk(x, klar)[0], SR // 2)), flush=True)
    if y is not None:
        print('film:', ohr(m, y))
        for i, z in enumerate(SATZ): print('  ', z[-1], '->', ohr(m, np.pad(y[int((z[0] - .3) * SR):int(((SATZ + [(ENDE + .2,)])[i + 1][0] - .3) * SR)], SR // 2)))
