"""Vera's voice: python stimme.py <folder with models> <work folder> [render|finish|check]
Needs torch, qwen-tts, soundfile, scipy, pyworld, ffmpeg, for the check faster-whisper. Runs on a CPU, about ten minutes for everything.

render: Qwen3-TTS (Apache 2.0) clones vera.flac for every new line of ../briefings.js. vera.flac was designed once with
        Qwen3-TTS-12Hz-1.7B-VoiceDesign from the description below, so she stays the same person.
finish: makes a machine of her (WORLD vocoder: one pitch per syllable, sound held in short steps) and sends her through a radio. Writes ../klang/stimme/<id>.mp3 and the times into briefings.js.
check:  a speech recogniser writes down what it hears.
"""
import hashlib, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import butter, resample_poly, sosfilt
HIER = os.path.dirname(os.path.abspath(__file__)); DATEI = HIER + '/../briefings.js'; ZIEL = HIER + '/../klang/stimme'
BESCHREIBUNG = 'Eine moderne, weiche, helle Frauenstimme einer kleinen fliegenden Roboterdame aus einem Animationsfilm: klar, gehaucht, freundlich, leicht verspielt, ruhig, präzise, trockener Humor.'
VORLAGE = 'Guten Abend. Hier spricht Vera. Drei Datenkerne, zwei Drohnen, ein Ausgang. Bleib im Schatten, dann bist du gleich wieder draußen.'
SPRICH = {'Replay': 'Riepläi'} # what the model is told to say
modelle, W = sys.argv[1:3]; was = sys.argv[3:] or ['render', 'finish', 'check']; os.makedirs(W, exist_ok=True); os.makedirs(ZIEL, exist_ok=True)
kopf, rest = open(DATEI).read().split('export default ', 1); B = json.loads(rest); ZEILEN = [l for b in B for l in b['lines']]
roh = lambda t: f'{W}/{hashlib.md5(t.encode()).hexdigest()[:10]}.wav'
def laut(t):
    for a, b in SPRICH.items(): t = t.replace(a, b)
    return t
if 'render' in was:
    L = sorted((l['text'] for l in ZEILEN if not os.path.exists(roh(l['text']))), key=len)
    if L:
        import torch
        from qwen_tts import Qwen3TTSModel
        m = Qwen3TTSModel.from_pretrained(modelle + '/base', device_map='cpu', dtype=torch.bfloat16); v = m.create_voice_clone_prompt(ref_audio=HIER + '/vera.flac', ref_text=VORLAGE)
        for i in range(0, len(L), 6):
            g = L[i:i + 6]; torch.manual_seed(int(os.environ.get('SAAT', 11))); X, sr = m.generate_voice_clone(text=[laut(t) for t in g], language=['German'] * len(g), voice_clone_prompt=v * len(g), max_new_tokens=160)
            for t, x in zip(g, X): sf.write(roh(t), x, sr)
            print(i + len(g), '/', len(L), flush=True)
SR = 48000
def roboter(x, sr):
    import pyworld as pw
    x = x.astype(np.float64); f0, t = pw.harvest(x, sr, f0_floor=90, f0_ceil=600); sp = pw.cheaptrick(x, f0, t, sr); ap = pw.d4c(x, f0, t, sr); an = f0 > 0
    n = 12 * np.log2(np.where(an, f0, 265) / 265); q = np.zeros(len(n)); i = 0
    while i < len(n): # every syllable keeps one pitch, only steps of three semitones, nothing glides
        if not an[i]: i += 1; continue
        j = i
        while j < len(n) and an[j] and j - i < 34: j += 1
        q[i:j] = 208 * 2 ** (3 * np.clip(np.round(.45 * np.median(n[i:j]) / 3), -1, 2) / 12); i = j
    halt = np.arange(len(n)) // 4 * 4; sp = sp[halt].copy(order='C'); ap = np.clip(ap[halt] ** 1.6, 1e-3, 1).copy(order='C')  # the sound itself moves in steps of 20 ms, like a cheap codec
    laut_ = sp.sum(1) > sp.sum(1).max() * 2e-5; still = 0; da = [] # pauses are cut to a fifth of a second, and she speaks an eighth faster
    for i, l in enumerate(laut_):
        still = 0 if l else still + 1
        if still < 40: da.append(i)
    q, sp, ap = q[da].copy(), sp[da].copy(order='C'), ap[da].copy(order='C'); P = 5 / 1.13
    y = pw.synthesize(q, sp, ap, sr, P); o = pw.synthesize(q * 1.5, sp, ap, sr, P); k = min(len(y), len(o)); y = .85 * y[:k] + .22 * o[:k]
    z = np.arange(k) / sr; y = y * (.8 + .2 * np.sign(np.sin(2 * np.pi * 52 * z)) * .6); d = int(.0052 * sr)
    for i in range(1, 4): y[d * i:] += .32 ** i * y[:-d * i] # a tin box around her
    return y
def funk(y, rng): # a hand-held radio: narrow, driven too hard, hiss while the channel is open, its clicks and a beep at the end
    band = butter(3, [420, 3300], 'bandpass', fs=SR, output='sos'); y = sosfilt(band, y); y = np.tanh(y * 22) * .5; h = SR // 11000; y = np.repeat(y[::h], h)[:len(y)]; y = sosfilt(band, y); z = np.arange(len(y)) / SR
    y *= 1 + .16 * np.sin(2 * np.pi * .7 * z + rng.random() * 6) * np.sin(2 * np.pi * 2.3 * z)
    n = sosfilt(butter(2, [600, 4200], 'bandpass', fs=SR, output='sos'), rng.standard_normal(len(y))); n /= n.std(); n *= .011 * (1 + .5 * np.sin(2 * np.pi * .9 * z))
    for i in rng.integers(0, len(y) - 900, int(len(y) / SR * 5)): n[i:i + 200] += rng.uniform(.03, .1) * rng.standard_normal(200) * np.exp(-np.arange(200) / 30)
    n[:int(.16 * SR)] *= np.linspace(13, 1, int(.16 * SR)) ** 1.2 / 1.4; e = int(.2 * SR); n[-e:-e // 4] *= 9 # squelch opens and falls shut
    y = y + n; b = int(.1 * SR); p = len(y) - e - int(.13 * SR); w = np.sin(2 * np.pi * 1180 * np.arange(b) / SR) + .4 * np.sin(2 * np.pi * 1770 * np.arange(b) / SR); y[p:p + b] += .11 * w * np.clip(np.minimum(np.arange(b), b - np.arange(b)) / 200, 0, 1)
    k = 300; y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k); return y
def fein(x, sr):
    y = resample_poly(roboter(x, sr), 2, 1); y = sosfilt(butter(2, [170, 11000], 'bandpass', fs=SR, output='sos'), y); y = y + .55 * sosfilt(butter(1, 3800, 'highpass', fs=SR, output='sos'), y)
    e = np.abs(y) > .012 * np.abs(y).max(); i = np.where(e)[0]; y = y[max(0, i[0] - 900):i[-1] + 2600]; k = 1500; y[-k:] *= np.linspace(1, 0, k)
    return y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean()) * .1
def zeile(t): return fein(*sf.read(roh(t)))
if 'finish' in was:
    rng = np.random.default_rng(1)
    with ProcessPoolExecutor(4) as pool: fertig = dict(zip([l['text'] for l in ZEILEN], pool.map(zeile, [l['text'] for l in ZEILEN])))
    for b in B:
        teile, p = [], .3
        for l in b['lines']:
            x = fertig[l['text']]; l['at'] = round(p, 2); teile.append((int(p * SR), x)); p += len(x) / SR + .22
        y = np.zeros(int((p + .42) * SR))
        for i, x in teile: y[i:i + len(x)] += x
        s = funk(y, rng); s = np.stack([s, s], 1); s *= .85 / np.abs(s).max(); b['time'] = round(p, 2)
        sf.write(f'{W}/_{b["id"]}.wav', s, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/_{b["id"]}.wav', '-b:a', '80k', f'{ZIEL}/{b["id"]}.mp3'], check=True); print(b['id'], b['time'], flush=True)
    eins = lambda b: ' {"id":%s,"time":%s,"lines":[%s]}' % (json.dumps(b['id']), b['time'], ','.join(json.dumps(l, ensure_ascii=False) for l in b['lines']))
    open(DATEI, 'w').write(kopf + 'export default [\n' + ',\n'.join(eins(b) for b in B) + '\n]\n')
if 'check' in was:
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8')
    hoeren = lambda i: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ZIEL}/{i}.mp3', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.float32)
    for b in B: print(b['id'], ' '.join(s.text.strip() for s in m.transcribe(hoeren(b['id']), language='de')[0]), flush=True)
