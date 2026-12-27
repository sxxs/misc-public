"""Vera's voice: python stimme.py <folder with models> <work folder> [render|finish|check]
Needs torch, qwen-tts, soundfile, scipy, pyworld, ffmpeg, for the check faster-whisper. Runs on a CPU, about ten minutes for everything.

render: Qwen3-TTS (Apache 2.0) clones vera.flac for every new line of ../briefings.js. vera.flac was designed once with
        Qwen3-TTS-12Hz-1.7B-VoiceDesign from the description below, so she stays the same person.
finish: makes a robot of her: the WORLD vocoder takes the voice apart, the pitch snaps to semitones, the breath gets cleaner,
        a thin octave and a short chorus are added. Writes ../klang/stimme/<id>.mp3 and the times into briefings.js.
check:  a speech recogniser writes down what it hears.
"""
import hashlib, json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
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
    n = 12 * np.log2(np.where(an, f0, 265) / 265); n = .8 * n + 12 * np.log2(290 / 265) # brighter, calmer
    stufe = np.round(n); k = np.hanning(9); k /= k.sum(); stufe = np.convolve(np.pad(stufe, 4, 'edge'), k, 'valid')[:len(n)] # short glides between the steps
    q = np.where(an, 265 * 2 ** ((.25 * n + .75 * stufe) / 12), 0)
    # a slightly smaller head than any person has
    fr = np.arange(sp.shape[1]); warp = np.clip(fr / 1.06, 0, sp.shape[1] - 1); sp = np.exp(np.array([np.interp(warp, fr, np.log(r)) for r in sp])); ap = np.clip(ap ** 1.25, 1e-3, 1)
    y = pw.synthesize(q, sp.copy(order='C'), ap, sr); o = pw.synthesize(q * 2, sp.copy(order='C'), np.clip(ap * .6, 1e-3, 1), sr); k = min(len(y), len(o), len(x)); return .82 * y[:k] + .16 * o[:k] + .12 * x[:k]
def fein(x, sr):
    y = resample_poly(roboter(x, sr), 2, 1); y = sosfilt(butter(2, [170, 11000], 'bandpass', fs=SR, output='sos'), y); y = y + .55 * sosfilt(butter(1, 3800, 'highpass', fs=SR, output='sos'), y)
    e = np.abs(y) > .012 * np.abs(y).max(); i = np.where(e)[0]; y = y[max(0, i[0] - 900):i[-1] + 2600]; k = 1500; y[-k:] *= np.linspace(1, 0, k)
    return y / np.sqrt((y[np.abs(y) > .02 * np.abs(y).max()] ** 2).mean()) * .1
def zeile(t): return fein(*sf.read(roh(t)))
if 'finish' in was:
    rng = np.random.default_rng(1); t = np.arange(int(.5 * SR)) / SR; IR = [sosfilt(butter(2, [400, 7000], 'bandpass', fs=SR, output='sos'), rng.standard_normal(len(t)) * np.exp(-t / .07)) for _ in 'lr']; IR = [i / np.sqrt((i ** 2).sum()) for i in IR]
    with ProcessPoolExecutor(4) as pool: fertig = dict(zip([l['text'] for l in ZEILEN], pool.map(zeile, [l['text'] for l in ZEILEN])))
    for b in B:
        teile, p = [], .12
        for l in b['lines']:
            x = fertig[l['text']]; l['at'] = round(p, 2); teile.append((int(p * SR), x)); p += len(x) / SR + .3
        y = np.zeros(int((p + .3) * SR))
        for i, x in teile: y[i:i + len(x)] += x
        s = np.stack([y + g * np.roll(y, int(d * SR)) * .3 + .1 * fftconvolve(y, h)[:len(y)] for d, g, h in ((.0067, 1, IR[0]), (.0091, -1, IR[1]))], 1); s = np.tanh(s * 1.5) / 1.5; s *= .85 / np.abs(s).max(); b['time'] = round(p, 2)
        sf.write(f'{W}/_{b["id"]}.wav', s, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/_{b["id"]}.wav', '-b:a', '80k', f'{ZIEL}/{b["id"]}.mp3'], check=True); print(b['id'], b['time'], flush=True)
    eins = lambda b: ' {"id":%s,"time":%s,"lines":[%s]}' % (json.dumps(b['id']), b['time'], ','.join(json.dumps(l, ensure_ascii=False) for l in b['lines']))
    open(DATEI, 'w').write(kopf + 'export default [\n' + ',\n'.join(eins(b) for b in B) + '\n]\n')
if 'check' in was:
    from faster_whisper import WhisperModel
    m = WhisperModel('small', device='cpu', compute_type='int8')
    hoeren = lambda i: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{ZIEL}/{i}.mp3', '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True, check=True).stdout, np.float32)
    for b in B: print(b['id'], ' '.join(s.text.strip() for s in m.transcribe(hoeren(b['id']), language='de')[0]), flush=True)
