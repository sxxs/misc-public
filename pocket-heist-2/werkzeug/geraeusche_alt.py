"""Builds the sound effects of Einheit Eins from recordings: python geraeusche.py <work folder> [only these names]
Needs numpy, scipy, soundfile, ffmpeg. Every source is CC0: SFX Kit by Wyzowl (names) and clips of FSD50K / Freesound (numbers), see ../klang/QUELLEN.md.
A sound is a stack of layers: a mechanical body, something that rings, sometimes air or bass. All of them stand in the same concrete room.
"""
import os, subprocess, sys, urllib.request
import numpy as np, soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt
W = sys.argv[1]; NUR = sys.argv[2:]; SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'klang', 'sfx'); os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(3)
HF = 'https://huggingface.co/datasets/'
KAT = dict(l.split('/')[::-1] for l in open(f'{W}/kit.txt').read().split()) # category/id
def src(n):
    f = f'{W}/{n}.wav'
    if not os.path.exists(f):
        u = f'{HF}Fhrozen/FSD50k/resolve/main/clips/dev/{n}.wav' if isinstance(n, int) else f'{HF}wyzowl/sfx-kit/resolve/main/sounds/{KAT[n]}/{n}.wav'
        urllib.request.urlretrieve(u, f)
    x, sr = sf.read(f); x = x.mean(1) if x.ndim > 1 else x
    if sr != SR: g = np.gcd(sr, SR); x = resample_poly(x, SR // g, sr // g)
    i = np.argmax(np.abs(x) > .02 * np.abs(x).max()) if len(x) < 8 * SR else 0
    return x[max(0, i - 80):]
def rate(x, k): return np.interp(np.arange(0, len(x) - 1, k), np.arange(len(x)), x)
def bp(x, a, b): return sosfilt(butter(2, [a, min(b, 20000)], 'bandpass', fs=SR, output='sos'), x)
def L(n, vol=1, at=0, k=1, a=30, b=18000, start=0, dur=None, att=.001, dec=None, tail=.03):
    x = src(n)[int(start * SR):]; x = x[:int(dur * k * SR)] if dur else x; x = bp(rate(x, k), a, b); t = np.arange(len(x)) / SR; x = x / (np.abs(x).max() + 1e-9) * vol
    x *= np.clip(t / att, 0, 1) * np.clip((t[-1] - t) / tail, 0, 1) * (np.exp(-t / dec) if dec else 1); return int(at * SR), x
def mix(*layers):
    y = np.zeros(max(i + len(x) for i, x in layers))
    for i, x in layers: y[i:i + len(x)] += x
    return y
def syn(f0, f1, dur, vol, at=0, dec=.1, harm=1): # only for the deep end, where recordings of small things have nothing
    t = np.arange(int(dur * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t / (dur * .25)); p = 2 * np.pi * np.cumsum(f) / SR; return int(at * SR), vol * sum(np.sin(p * h) / h ** 2 for h in range(1, harm + 1)) * np.exp(-t / dec) * np.clip(t / .003, 0, 1)
t = np.arange(int(1.1 * SR)) / SR; IR = [bp(rng.standard_normal(len(t)) * np.exp(-t / .2) * np.clip(t / .012, 0, 1), 220, 5200) for _ in 'lr']; IR = [i / np.sqrt((i ** 2).sum()) for i in IR]
def save(name, x, room=.18, peak=.8, kbps=96, stereo=True):
    if room: y = np.stack([np.concatenate([x, np.zeros(int(.7 * SR))]) + room * fftconvolve(x, i)[:len(x) + int(.7 * SR)] for i in IR], 1)
    else: y = np.stack([x, x], 1)
    e = np.where(np.abs(y).max(1) > .002 * np.abs(y).max())[0][-1]; y = y[:e]; k = min(len(y), 800); y[-k:] *= np.linspace(1, 0, k)[:, None]
    y = np.tanh(1.1 * y / np.abs(y).max()) ; y *= peak / np.abs(y).max(); write(name, y, kbps)
def write(name, y, kbps=96):
    if NUR and name not in NUR: return
    sf.write(f'{W}/_{name}.wav', y, SR); subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f'{W}/_{name}.wav', '-b:a', f'{kbps}k', f'{OUT}/{name}.mp3'], check=True)
    m = y.mean(1); S = np.abs(np.fft.rfft(m, 1 << 18)) ** 2; f = np.fft.rfftfreq(1 << 18, 1 / SR); print(f'{name:9} {len(y) / SR:5.2f}s centre {(S * f).sum() / S.sum():5.0f} Hz  rms {np.sqrt((y ** 2).mean()):.3f}', flush=True)
def loop(name, x, dur, fade=.6, room=0, peak=.5): # crossfades the end into the beginning
    n, k = int(dur * SR), int(fade * SR); x = x[:n + k].copy(); w = np.sin(np.linspace(0, np.pi / 2, k)); h = x[:n]; h[:k] = h[:k] * w + x[n:n + k] * w[::-1]; r = bp(np.tile(h, 3), 30, 16000)[n:2 * n]; r *= peak / np.abs(r).max()
    c = SR // 10; r = np.concatenate([r[-c:], r, r[:c]]); write(name, np.stack([r, np.roll(r, 40)], 1), 96)

# ---- interface: small, dry, close to the ear
save('click', mix(L('click-tap-firm', .8), L('impact-light-soft', .4, k=1.2, b=2500), L('mechanical-switch-light', .3, .012, 1.3)), .04, .5)
save('setzen', mix(L('mechanical-latch-light', .8, k=.9), L('impact-medium-soft', .7, .03, b=1800), L(386114, .12, .04, 1.6, 900, 9000, dec=.07)), .08, .6)
save('weg', mix(L('mechanical-slider-light', .5, k=1.4), L('impact-light-soft', .5, .05)), .06, .5)
save('drehen', mix(L('mechanical-ratchet-light', .7, k=1.1), L(353531, .25, 0, 1.6, 300, 6000, dur=.3)), .08, .5)
save('taste', mix(L('click-latch-medium', .7, k=.9), L('tone-step-1', .5, 0, 2, dec=.09)), .06, .5)
save('nein', mix(L('mechanical-lock-light', .6, k=.8, dur=.3), L('digital-denied', .5, .03, .8, 90, 2600), syn(110, 70, .25, .5, .03, .09)), .2, .7)
# ---- the thief
save('start', mix(L('digital-power-up', .5, 0, .85, 60, 7000), L('riser-1s-soft', .3), L('impact-heavy-soft', .7, .9), L(255651, .35, .95, 1, 400, 9000, dec=.7), syn(90, 45, .7, .8, .95, .25)), .3)
for i, k in enumerate((1, 1.189, 1.335, 1.498)): # d f g a
    save(f'kern{i + 1}', mix(L(255654, .7, 0, k * 1.122, 300, 14000, dec=.9), L(255651, .4, .07, k * 1.335, 300, 14000, dec=.7), L('shimmer-short-soft', .2, .05, k * 1.335), L('mechanical-latch-light', .35, 0, .8), syn(147 * k, 147 * k, .5, .2, 0, .16)), .35, .7)
save('tarnung', mix(L('reverse-whoosh-short-soft', .7, 0, .8), L('foley-glass-slide', .35, .1, .7, 500, 9000), L('whoosh-slow-soft', .5, .35, .7, 60, 3000), syn(180, 60, .9, .5, .4, .35)), .35, .65)
save('enttarnt', mix(L('whoosh-fast-soft', .6, 0, .9), L('shimmer-short-soft', .25, .05, 1.3), L('click-toggle-off-soft', .4, .08)), .25, .5)
# ---- machinery
save('schalter', mix(L('mechanical-switch-heavy', .9, 0, .8), L('mechanical-lock-heavy', .5, .02, 1.2, dur=.4), L(434344, .22, .08, 2, 80, 4000, dur=.45, att=.05, tail=.3), L(255658, .2, .1, 1.189, 400, 9000, dec=.4), syn(120, 60, .3, .6, 0, .08)), .3)
save('tor', mix(L('mechanical-lock-heavy', .9, 0, .8), L(275443, .6, .25, 1, 80, 9000, dur=1.1, tail=.4), L(257908, .45, .3, .8, 50, 7000, dur=1.5, tail=.5), L('impact-deep-firm', .7, 1.45, .9), syn(75, 45, .8, .45, 1.45, .25, 5)), .4)
save('notiz', mix(L('digital-decrypt', .45, 0, .9, 200, 9000), L(255662, .35, .5, .94, 300, 9000, dec=.6), L('click-latch-soft', .5)), .25, .6)
save('koeder', mix(L('mechanical-latch-heavy', .6), L(271370, .7, .06, 1.68, 150, 9000, dur=1.6, tail=.9), L(386117, .35, .06, .8, 400, 8000, dec=.25), syn(220, 210, 1, .3, .06, .4, 3)), .5, .8)
save('klemmt', mix(L('mechanical-ratchet-heavy', .5, k=.8), L('impact-medium-firm', .7, .3, .7), syn(90, 60, .25, .5, .3, .08)), .25, .7)
save('laden', mix(L('digital-interference', .4, 0, 1.5, 300, 7000, dur=.5), L(434344, .5, 0, 2.6, 100, 5000, dur=.55, att=.3, tail=.05)), .2, .4)
save('strom', mix(L(396240, .8, 0, 1, 250, 15000, start=2, dur=.55, att=.002, tail=.3), L('mechanical-switch-heavy', .5, 0, .6), syn(100, 96, .5, .5, 0, .2, 6)), .25, .6)
save('dreh1', L(353531, 1, 0, 1.25, 250, 7000, dur=.55, att=.05, tail=.2)[1], .2, .4); save('dreh2', L(424390, 1, 0, 1.3, 250, 7000, start=1.2, dur=.6, att=.06, tail=.2)[1], .2, .4)
# ---- trouble
save('alarm', mix(L('cinematic-metal-big', .5, 0, 1.25, dur=.9, tail=.5), L(386252, .4, .02, 1.4, 300, 9000, dur=.5, tail=.25), L('digital-breach', .28, .04, .75, 200, 3500, dur=.7), syn(73, 55, .6, .5, 0, .2, 5)), .3, .75)
save('erwischt', mix(L('cinematic-metal-massive', .7, 0, .85), L(48980, .7, .06, .8), L('digital-power-down', .5, .35, .7, 50, 6000), syn(75, 38, 1.6, .55, .05, .5, 6)), .45, .85)
save('kurz', mix(L(396240, .9, 0, .8, 120, 14000, start=3, dur=.9, tail=.5), L('digital-power-down', .6, .25, .8), L('impact-deep-hard', .8, 0, .9), syn(80, 40, 1.2, .5, 0, .35, 5)), .4, .85)
save('sieg', mix(L('impact-heavy-soft', .7), L('riser-1s-soft', .2), *[L(255654 if i == 3 else 255650, .55, .12 * i, k, 250, 12000, dec=1.1) for i, k in enumerate((.707, .885, 1.053, 1.122))], L('shimmer-long-soft', .35, .4), L(275443, .3, .2, .9, 100, 6000, dur=1), syn(146.8, 146.8, 1.6, .3, .36, .6, 3)), .5, .8)
# ---- things that go on

a = src(362431); a = np.tile(a, int(np.ceil(14 * SR / len(a)))); loop('schacht', bp(a, 35, 1400), 12, 1.5)
save('fern1', L(340632, 1, 0, .6, 40, 1600)[1][:int(3 * SR)], 1.2, .6, 80); save('fern2', L(406197, 1, 0, .55, 40, 1200)[1][:int(3 * SR)], 1.4, .6, 80)
save('fern3', L(275443, 1, 0, .5, 140, 2600, dur=2.6, att=.25, tail=1.4)[1], 1.3, .5, 80) # pressure leaves a pipe
save('fern4', L(398820, 1, 0, .75, 90, 1900, dur=4.2, att=1.7, tail=2)[1], 1, .5, 80) # a fan runs up and gives up again
save('fern5', mix(*[L(386114, v, at, k, 250, 3200, dec=.12) for v, at, k in ((.5, 0, .7), (.9, .62, .66), (.3, .8, .7), (.6, 1.9, .62))]), 1.5, .45, 80) # metal that cools down
save('fern6', mix(L('digital-interference', .5, 0, .6, 200, 2200, dur=.9, att=.1, tail=.4), L('mechanical-switch-heavy', .8, .95, .6, 100, 2200)), 1.3, .4, 80) # a relay thinks about it
# ---- tube, levers, heads that turn to something
save('einlegen', mix(L('mechanical-latch-light', .6, 0, .9), L('foley-glass-slide', .5, .03, 1.1, 300, 9000, dur=.25), L('whoosh-fast-soft', .8, .1, .8, 150, 5000), L(255658, .22, .16, .8, 300, 5000, dec=.2)), .15, .6)
w = np.random.default_rng(8); ab, at = [], 0 # a key core in the wind: it knocks against glass and steel, never quite in time
while at < 2.7: ab.append((at, .35 + .65 * w.random(), w.random())); at += .075 + .06 * w.random() + (.1 if w.random() < .12 else 0)
loop('klappern', mix(*[L(386114, .55 * v, t, 1.5 + .35 * q, 700, 9000, dec=.035) for t, v, q in ab], *[L(255650, .30 * v, t + .004, 1.1 + .3 * q, 500, 9000, dec=.05) for t, v, q in ab], *[L('impact-light-soft', .4 * v, t, 1.3 + .3 * q, 200, 4000) for t, v, q in ab[::2]]), 2.2, .3)
loop('rollen', mix(L('foley-glass-slide', .5, 0, .6, 200, 6000, dur=1.1, att=.05, tail=.3), L('foley-glass-slide', .5, .8, .66, 200, 6000, dur=1.1, att=.2, tail=.3), (0, bp(np.tile(src(353531), 3)[:int(2 * SR)], 120, 1600) * .5), *[L(386114, .3, .18 * i, 1.2, 400, 6000, dec=.05) for i in range(10)]), 1.4, .3)
save('klack', mix(L('mechanical-lock-light', .7, 0, .9, dur=.3), L(386114, .6, .0, .8, 200, 7000, dec=.08), L('impact-medium-soft', .6, .01, .9)), .3, .7)
save('blick', mix(L('mechanical-ratchet-light', .5, 0, 1.2, dur=.25), L('mechanical-switch-heavy', .8, .22, .9), L(386114, .3, .23, .9, 300, 7000, dec=.1), syn(110, 70, .2, .4, .22, .07)), .2, .55)
save('hebel', mix(L('mechanical-ratchet-heavy', .7, 0, .9, dur=.4), L('mechanical-latch-heavy', .8, .28, .8), syn(95, 60, .3, .5, .28, .08)), .25, .65)
save('feder', mix(L('mechanical-slider-light', .6, 0, .9), L('move-spring', .35, 0, .8, 150, 5000), L('mechanical-lock-light', .7, .16, .8, dur=.3)), .22, .55)
save('bolzen', mix(L('mechanical-lock-heavy', .8, 0, .9, dur=.5), L(275443, .35, .02, 1.3, 200, 8000, dur=.4, tail=.25), syn(90, 55, .3, .5, .05, .09)), .3, .65)
save('riegel', mix(L('mechanical-lock-heavy', .9, 0, .7), L(275443, .6, .2, .8, 80, 9000, dur=1.3, tail=.6), L('impact-deep-hard', .8, .95, .8), L(257908, .4, .3, .7, 50, 6000, dur=1.6, tail=.5), syn(70, 40, 1, .5, .95, .3, 5)), .45, .8)
# ---- her own hover: no motor and nothing that rattles, a field that hums. Everything goes round a whole number of times, so the loop has
# no seam. schweben: always there; schub: comes in when she flies. D and A, the notes of the music.
def runde(name, teile, luft=(), dur=8, peak=.5, takt=()): # teile: (Hz, volume, beat in Hz), luft: (Hz, width, volume), takt: (Hz, depth)
    n = int(dur * SR); t = np.arange(n) / SR; g = lambda f: round(f * dur) / dur; w = np.random.default_rng(12); out = []
    f = np.fft.rfftfreq(n, 1 / SR)
    for seite in (0, 1):
        x = np.zeros(n)
        for i, (hz, v, b) in enumerate(teile):
            welle = 1 + .3 * np.sin(2 * np.pi * (1 + i % 3) / dur * t + i * 1.7 + seite * .9) # each partial comes and goes slowly
            x += v * welle * (np.sin(2 * np.pi * g(hz) * t + i) + .8 * np.sin(2 * np.pi * g(hz + b) * t + 2 * i + seite * 1.1))
        for i, (hz, breit, v) in enumerate(luft):
            h = np.exp(-.5 * (np.log2(np.maximum(f, 1) / hz) / breit) ** 2) * np.exp(2j * np.pi * w.random(len(f))); r = np.fft.irfft(h, n)
            x += v * r / np.sqrt((r ** 2).mean()) * (1 + .4 * np.sin(2 * np.pi * (2 + i) / dur * t + i + seite))
        for hz, tief in takt: x *= 1 - tief * (.5 + .5 * np.sin(2 * np.pi * g(hz) * t + seite * .5))
        out.append(x)
    y = np.stack(out, 1); y *= peak / np.abs(y).max(); c = SR // 10; write(name, np.concatenate([y[-c:], y, y[:c]]), 96)
runde('schweben', [(73.42, .5, .25), (146.84, .8, .5), (220, .45, .375), (293.7, .35, .625), (440, .12, .5)], [(420, .35, .05)])
runde('schub', [(146.84, .5, .75), (293.7, .7, .875), (440, .45, 1), (587.3, .22, 1.25), (880, .07, 1.5)], [(900, .4, .10)])
# The guards that fly: a coil like hers, but it pulses, five or six times a second. That is how one hears that it is somebody else.
runde('wache', [(73.42, .4, .25), (146.84, .8, .375), (220, .45, .5), (293.7, .4, .5), (440, .2, .75), (587.3, .1, 1)], [(500, .3, .04)], takt=[(5.5, .45)])
# The guards on tracks: a small motor far down, and links that fall on the floor one after the other, never two alike.
w = np.random.default_rng(21); schlag = []; at = .02
while at < 6.5: schlag.append((at, .3 + .7 * w.random(), w.random())); at += .076 + .012 * w.random()
kiste = np.tile(src(353531), 9); boden = bp(rate(kiste, .42), 45, 420)[:int(6.6 * SR)]
loop('raupe', mix((0, boden / np.abs(boden).max() * .5), *[L('mechanical-ratchet-light', .34 * v, t, .62 + .1 * q, 180, 3200, start=.04, dur=.05, tail=.02) for t, v, q in schlag],
    *[L(386114, .10 * v, t + .006, .5 + .08 * q, 250, 2600, dec=.03) for t, v, q in schlag[::2]]), 6, .4)
