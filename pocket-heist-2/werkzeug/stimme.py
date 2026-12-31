"""Vera's voice: python stimme.py <folder with models> <work folder> [render|finish|check]
Needs torch, qwen-tts, soundfile, scipy, pyworld, ffmpeg, for the check faster-whisper. Runs on a CPU, about ten minutes for everything.

render: Qwen3-TTS (Apache 2.0) clones vera.flac for every new line of ../briefings.js. vera.flac was designed once with
        Qwen3-TTS-12Hz-1.7B-VoiceDesign from the description below, so she stays the same person.
finish: makes a machine of her (WORLD vocoder: one pitch per syllable, sound held in short steps) and sends her through a radio. Writes ../klang/stimme/<id>.mp3 and the times into briefings.js. The mood of a briefing decides pitch, speed and pauses, its 'do' what else is heard in her room.
check:  a speech recogniser writes down what it hears.
NUR='s5 s7' limits render and finish to these briefings.
"""
import hashlib, json, os, re, subprocess, sys, zlib
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt
HIER = os.path.dirname(os.path.abspath(__file__)); DATEI = HIER + '/../briefings.js'; ZIEL = HIER + '/../klang/stimme'
BESCHREIBUNG = 'Eine moderne, weiche, helle Frauenstimme einer kleinen fliegenden Roboterdame aus einem Animationsfilm: klar, gehaucht, freundlich, leicht verspielt, ruhig, präzise, trockener Humor.'
VORLAGE = 'Guten Abend. Hier spricht Vera. Drei Datenkerne, zwei Drohnen, ein Ausgang. Bleib im Schatten, dann bist du gleich wieder draußen.'
SPRICH = {'Replay': 'Riepläi'} # what the model is told to say
modelle, W = sys.argv[1:3]; was = sys.argv[3:] or ['render', 'finish', 'check']; os.makedirs(W, exist_ok=True); os.makedirs(ZIEL, exist_ok=True)
kopf, rest = open(DATEI).read().split('export default ', 1); B = json.loads(rest); sagt = lambda l: re.sub(r'\s*\*[^*]*\*', '', l['text']).strip() # what stands between two * is a sound, not a word
NUR = os.environ.get('NUR', '').split(); ZEILEN = [l for b in B if not NUR or b['id'] in NUR for l in b['lines'] if sagt(l)]
roh = lambda t: f'{W}/{hashlib.md5(t.encode()).hexdigest()[:10]}.wav'
def laut(t):
    for a, b in SPRICH.items(): t = t.replace(a, b)
    return t
if 'render' in was:
    L = sorted((sagt(l) for l in ZEILEN if not os.path.exists(roh(sagt(l)))), key=len)
    if L:
        import torch
        from qwen_tts import Qwen3TTSModel
        m = Qwen3TTSModel.from_pretrained(modelle + '/base', device_map='cpu', dtype=torch.bfloat16); v = m.create_voice_clone_prompt(ref_audio=HIER + '/vera.flac', ref_text=VORLAGE)
        for i in range(0, len(L), 6):
            g = L[i:i + 6]; torch.manual_seed(int(os.environ.get('SAAT', 11))); X, sr = m.generate_voice_clone(text=[laut(t) for t in g], language=['German'] * len(g), voice_clone_prompt=v * len(g), max_new_tokens=160)
            for t, x in zip(g, X): sf.write(roh(t), x, sr)
            print(i + len(g), '/', len(L), flush=True)
SR = 48000
# How she speaks: middle of the voice, how much melody is left, steps in semitones, speed, longest pause (5 ms), hardness of the machine, how far each line sinks
ART = {'': (208, .45, 3, 1.13, 40, .6, 0), 'muede': (178, .2, 2, .98, 100, .6, 3), 'fliege': (212, .6, 3, 1.13, 48, .6, 0), 'besuch': (202, .5, 3, 1.1, 52, .6, 0), 'angriff': (236, .75, 3, 1.27, 24, .75, -2), 'jubel': (238, 1.0, 3, 1.16, 44, .6, -3), 'gefuehl': (200, .8, 2, 1.02, 70, .3, 1.5)}
def roboter(x, sr, art=''):
    MITTE, MELODIE, STUFE, TEMPO, PAUSE, HART, SINKT = ART[art]
    import pyworld as pw
    x = x.astype(np.float64); f0, t = pw.harvest(x, sr, f0_floor=90, f0_ceil=600); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr); an = f0 > 0
    n = 12 * np.log2(np.where(an, f0, 265) / 265); q = np.zeros(len(n)); i = 0
    while i < len(n): # every syllable keeps one pitch, only steps of three semitones, nothing glides
        if not an[i]: i += 1; continue
        j = i
        while j < len(n) and an[j] and j - i < 34: j += 1
        q[i:j] = MITTE * 2 ** (STUFE * np.clip(np.round((MELODIE * np.median(n[i:j]) - SINKT * (i / len(n) - .4)) / STUFE), -2, 3) / 12); i = j
    halt = np.arange(len(n)) // 4 * 4; sp = sp[halt].copy(order='C'); ap = np.clip(ap[halt] ** 1.6, 1e-3, 1).copy(order='C')  # the sound itself moves in steps of 20 ms, like a cheap codec
    laut_ = sp.sum(1) > sp.sum(1).max() * 2e-5; still = 0; da = [] # pauses are cut to what her mood allows, and she speaks faster or slower
    for i, l in enumerate(laut_):
        still = 0 if l else still + 1
        if still < PAUSE: da.append(i)
    q, sp, ap = q[da].copy(), sp[da].copy(order='C'), ap[da].copy(order='C'); P = 5 / TEMPO
    y = pw.synthesize(q, sp, ap, sr, P); o = pw.synthesize(q * 1.5, sp, ap, sr, P); k = min(len(y), len(o)); y = .85 * y[:k] + .22 * o[:k]
    z = np.arange(k) / sr; y = y * (.8 + .2 * np.sign(np.sin(2 * np.pi * 52 * z)) * HART); d = int(.0052 * sr)
    for i in range(1, 4): y[d * i:] += .32 ** i * y[:-d * i] # a tin box around her
    return y
def quelle(name, vol, tempo=1): # one of the game's own effects
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{HIER}/../klang/sfx/{name}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(int(SR / tempo)), '-'], capture_output=True, check=True).stdout, np.float32); return x / np.abs(x).max() * vol
def raum(b, n, rng): # what else is heard in her room; it follows the same script as the picture
    y = np.zeros(n); L = b['lines']; m = b.get('mood', '')
    def legt(x, t): i = max(0, int(t * SR)); x = x[:max(0, n - i)]; y[i:i + len(x)] += x
    ende = lambda i: L[i + 1]['at'] if i + 1 < len(L) else b['time']
    for i, l in enumerate(L):
        a, e, d = l['at'], ende(i), l.get('do')
        if d == 'fliegt': # loud when it is near; the picture draws its own path, nobody can tell
            z = np.arange(int((e - a) * SR)) / SR; nah = .5 + .5 * np.sin(z * 2.9 + rng.random() * 6); f = 205 + 38 * np.sin(z * 2.9 + 1) + 14 * np.sin(z * 17); p = np.cumsum(f) / SR; s = (2 * (p % 1) - 1) + .6 * (2 * (p * 2.01 % 1) - 1)
            legt(s * (.012 + .05 * nah ** 2) * np.clip(np.minimum(z, z[-1] - z) / .15, 0, 1), a)
        if d == 'sitzt':
            legt(quelle('taste', .16, .8), a); [legt(quelle('taste', .035, 1.9), a + 1.3 + .075 * k + .05 * rng.random()) for k in range(max(0, int((e - a - 1.6) / .075)))]
        if l.get('hear'): [legt(x, e - .22 - l['wait'] + t) for t, x in telefon(l['hear'], rng)] # fills the wait after the words
        if d == 'schatten': [legt(quelle('weg', .13 + .05 * k, .55), a - .5 + .42 * k) for k in range(4)]; legt(quelle('fern5', .1, 1.3), a + 1.5)
        if d == 'winkt': [legt(quelle('dreh1', .05, 2.2), a + .3 + .36 * k) for k in range(4)]
        if d == 'weg': [legt(quelle('weg', .2 - .045 * k, .55), a + .25 + .4 * k) for k in range(4)]; legt(quelle('tor', .1, 1.2), a + 1.4)
        if d == 'treffer': legt(quelle('erwischt', .34, .62), a - .1); legt(quelle('klemmt', .2, .6), a + .02); legt(quelle('fern5', .16, 1.4), a + .5)
        if d == 'dunkel': legt(quelle('kurz', .22, .8), a - .05)
        if d == 'warten': # the queue has music: the menu's own piece, too fast, down a telephone
            z = np.arange(int((e - a) * SR)); x = quelle('../musik/menue', .16, 1.22)[int((4 + a) * SR):][:len(z)]; legt(x * np.clip(np.minimum(np.arange(len(x)), len(x) - np.arange(len(x))) / 2000, 0, 1), a)
        if d == 'schlaf': legt(quelle('kurz', .12, .5), e - 1.1)
    z = np.arange(n) / SR
    if m == 'angriff': f = np.where((z * 1.1) % 1 < .5, 760, 570); y += .03 * np.tanh(3 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * np.clip(z / .4, 0, 1); [legt(quelle('fern1', .1, .8), t) for t in np.arange(1.7, b['time'] - 1, 3.1)]
    if m == 'muede': [legt(quelle('taste', .045 if k % 2 else .065, 1.4), .5 + k) for k in range(int(b['time']))] # a clock
    return sosfilt(butter(2, [300, 4200], 'bandpass', fs=SR, output='sos'), y)
def telefon(k, rng): # the call to a guard: ringing, the keys it presses, and how it falls asleep
    def ton(d, *f, sinkt=0, v=.09): # sinkt: semitones it has gone down at the end
        z = np.arange(int(d * SR)) / SR; g = 2 ** (-sinkt * (z / d) ** 1.6 / 12); return v * sum(np.sin(2 * np.pi * np.cumsum(h * g) / SR) for h in f) * np.clip(np.minimum(z, d - z) / .012, 0, 1)
    def atem(d, f, rau, v): # one breath through an old speaker: the rattle of the snore, or air
        z = np.arange(int(d * SR)) / SR; r = (1 - ((z * f * (1 + .12 * np.sin(z * 9))) % 1)) ** 3; n = sosfilt(butter(2, [380, 1500], 'bandpass', fs=SR, output='sos'), rng.standard_normal(len(z)))
        return v * n / n.std() * (1 - rau + rau * r * 1.9) * np.sin(np.pi * np.clip(z / d, 0, 1)) ** .7
    def schnarcht(n): return [x for i in range(n) for x in ((1.3 * i, atem(.62, 31, 1, .24)), (.7 + 1.3 * i, atem(.5, 8, .15, .07)), (.72 + 1.3 * i, ton(.42, 1150, sinkt=7, v=.03)))]
    if k == 'tutet': return [(0, ton(.62, 425)), (.92, ton(.42, 425)), (1.38, quelle('taste', .14, .8))]
    if k == 'piep': return [(.1, ton(.17, 697, 1209))]
    if k == 'piiep': return [(.3, ton(.42, 697, 1336, sinkt=.6, v=.08))]
    if k == 'schnarcht': return [(0, ton(1.1, 697, 1477, sinkt=17, v=.08))] + [(t + 1.15, x) for t, x in schnarcht(2)]
    return [(0, ton(.45, 425)), (.5, quelle('taste', .14, .8)), (.68, ton(.62, 697, 1209, sinkt=14, v=.08))] + [(t + 1.4, x) for t, x in schnarcht(1)]
def wandert(n, f, rng): # a curve that wanders at about f hertz and never repeats, mean 0, spread 1
    m = int(n / SR * f * 4) + 8; q = np.convolve(rng.standard_normal(m + 6), np.hanning(7)[1:-1], 'valid')[:m]; q = np.interp(np.linspace(1, m - 3, max(n, 1)), np.arange(m), q); return q / 1.73
def funk(y, rng, dazu): # a hand-held radio: narrow, driven too hard, hiss while the channel is open, its clicks and a beep at the end
    band = butter(3, [420, 3300], 'bandpass', fs=SR, output='sos'); y = sosfilt(band, y); y = np.tanh(y * 22) * .5; h = SR // 11000; y = np.repeat(y[::h], h)[:len(y)]; y = sosfilt(band, y); z = np.arange(len(y)) / SR
    N = len(y); da = np.convolve(np.abs(y), np.ones(4800) / 4800, 'same') > .02 # where she speaks
    y *= 1 + .07 * wandert(N, 2.1, rng) * np.clip(1 + .8 * wandert(N, .4, rng), 0, 2)
    farbe = lambda a, b: (lambda q: q / q.std())(sosfilt(butter(2, [a, b], 'bandpass', fs=SR, output='sos'), rng.standard_normal(N)))
    hell = .5 + .5 * np.tanh(1.1 * wandert(N, .5, rng)); n = farbe(500, 2300) * np.sqrt(1 - hell) + farbe(1300, 4300) * np.sqrt(hell) # the hiss changes its colour
    n *= .0095 * 10 ** (np.clip(1.5 * wandert(N, .16, rng) + 1.1 * wandert(N, 1.3, rng) + .7 * wandert(N, 7, rng), -4, 5) / 20) # and wanders without a rhythm, by a few decibels
    t = .5 + rng.exponential(1.6)
    while t < N / SR - .7: # disturbances at chance intervals, never two alike; strong ones only while she is silent
        i = int(t * SR); d = int(rng.uniform(.05, .42) * SR); d = min(d, N - i); still = not da[i:i + d].any(); h = np.abs(wandert(d, 24, rng)) ** 1.5 * np.sin(np.pi * np.linspace(0, 1, d)) ** .5
        n[i:i + d] *= 1 + h * (rng.uniform(1.2, 3.2) if still else rng.uniform(.3, 1.1)); t += .35 + rng.exponential(2.6)
    dicht = np.clip(wandert(N, .5, rng), 0, None) ** 1.5 + .12; wo = rng.random(int(N / SR * 9)) # crackle comes in clusters
    for i in (rng.random(len(wo)) * (N - 900)).astype(int)[wo < dicht[(np.arange(len(wo)) * N // len(wo))]]: k = int(rng.uniform(40, 260)); n[i:i + k] += rng.uniform(.02, .10) * rng.standard_normal(k) * np.exp(-np.arange(k) / (k / 6))
    n[:int(.16 * SR)] *= np.linspace(13, 1, int(.16 * SR)) ** 1.2 / 1.4; e = int(.2 * SR); n[-e:-e // 4] *= 9 # squelch opens and falls shut
    y = y + n + dazu; b = int(.1 * SR); p = len(y) - e - int(.13 * SR); w = np.sin(2 * np.pi * 1180 * np.arange(b) / SR) + .4 * np.sin(2 * np.pi * 1770 * np.arange(b) / SR); y[p:p + b] += .11 * w * np.clip(np.minimum(np.arange(b), b - np.arange(b)) / 200, 0, 1)
    k = 300; y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k); return y
def fein(x, sr, art=''):
    y = resample_poly(roboter(x, sr, art), 2, 1); y = sosfilt(butter(2, [170, 11000], 'bandpass', fs=SR, output='sos'), y); y = y + .55 * sosfilt(butter(1, 3800, 'highpass', fs=SR, output='sos'), y)
    e = np.abs(y) > .012 * np.abs(y).max(); i = np.where(e)[0]; y = y[max(0, i[0] - 900):i[-1] + 2600]; k = 1500; y[-k:] *= np.linspace(1, 0, k)
    return y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean()) * .1
def zeile(ta): return fein(*sf.read(roh(ta[0])), ta[1])
if 'finish' in was:
    C = [b for b in B if not NUR or b['id'] in NUR]
    with ProcessPoolExecutor(4) as pool: PAAR = [(sagt(l), b.get('mood', '')) for b in C for l in b['lines'] if sagt(l)]; fertig = dict(zip(PAAR, pool.map(zeile, PAAR)))
    for b in C:
        teile, p = [], .3
        for l in b['lines']:
            x = fertig[sagt(l), b.get('mood', '')] if sagt(l) else np.zeros(0); l['at'] = round(p, 2); teile.append((int(p * SR), x)); p += len(x) / SR + l.get('wait', 0) + (1.6 if l.get('do') == 'warten' else 0) + {'muede': .5, 'gefuehl': .42, 'angriff': .16}.get(b.get('mood'), .22)
        y = np.zeros(int((p + .42) * SR))
        for i, x in teile: y[i:i + len(x)] += x
        b['time'] = round(p, 2); rng = np.random.default_rng(zlib.crc32(b['id'].encode())); s = funk(y, rng, raum(b, len(y), rng)); s = np.stack([s, s], 1); r = int(.25 * SR); s = np.clip(s * .85 / np.abs(s[r:-r]).max(), -.85, .85) # her voice sets the level, not the click of the radio
        sf.write(f'{W}/_{b["id"]}.wav', s, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/_{b["id"]}.wav', '-b:a', '80k', f'{ZIEL}/{b["id"]}.mp3'], check=True); print(b['id'], b['time'], flush=True)
    eins = lambda b: ' ' + json.dumps(b, ensure_ascii=False)
    open(DATEI, 'w').write(kopf + 'export default [\n' + ',\n'.join(eins(b) for b in B) + '\n]\n')
if 'check' in was:
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8')
    hoeren = lambda i: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ZIEL}/{i}.mp3', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.float32)
    for b in B: print(b['id'], ' '.join(s.text.strip() for s in m.transcribe(hoeren(b['id']), language='de')[0]), flush=True)
