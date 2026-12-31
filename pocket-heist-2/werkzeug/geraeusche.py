"""Render game effects from the accompanying mono takes. No network or sample pack needed.

python werkzeug/geraeusche.py <work folder> [only these names]
Needs numpy, scipy, soundfile, ffmpeg. The success chime and the character sigh stay as recorded.
"""
from functools import lru_cache
from pathlib import Path
import subprocess
import sys
import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

HERE = Path(__file__).resolve().parent
OUT = HERE.parent / 'klang/sfx'
SR = 44100
work = Path(sys.argv[1])
work.mkdir(parents=True, exist_ok=True)
only = set(sys.argv[2:])
rng = np.random.default_rng(42)


@lru_cache(None)
def take(name):
    x, rate = sf.read(HERE / 'foley' / (name + '.flac'))
    assert rate == 24000 and x.ndim == 1
    return resample_poly(x, 147, 80)


def band(x, lo, hi):
    return sosfilt(butter(2, (lo, hi), 'bandpass', fs=SR, output='sos'), x)


def norm(x):
    return x / max(np.abs(x).max(), 1e-10)


def layer(name, start, length, level=1, at=0, speed=1, lo=55, hi=11500, fade=.002, tail=.027):
    """Start in the take, length and offset in the result. Negative speed plays backwards."""
    x = take(name)
    u = start * SR + np.arange(round(length * SR)) * abs(speed)
    assert u[-1] < len(x), (name, start, length)
    y = np.interp(u, np.arange(len(x)), x)
    y = band(y if speed > 0 else y[::-1], lo, hi)
    t = np.arange(len(y)) / SR
    y *= np.clip(t / fade, 0, 1) * np.clip((t[-1] - t) / tail, 0, 1)
    return round(at * SR), norm(y) * level


def resonance(hz, end, length, level, at=0, attack=.004):
    """Decaying case/coil response. The transient itself comes from a take."""
    t = np.arange(round(length * SR)) / SR
    phase = 2 * np.pi * np.cumsum(end + (hz - end) * np.exp(-9*t/length)) / SR
    y = np.sin(phase) + .25*np.sin(2*phase) + .11*np.sin(3*phase)
    return round(at * SR), level * y * np.exp(-5*t/length) * np.minimum(1, t/attack)


def mix(*layers):
    y = np.zeros(max(a + len(x) for a, x in layers))
    for a, x in layers:
        y[a:a+len(x)] += x
    return y


def write(name, stereo, peak):
    if only and name not in only:
        return
    path = work / (name + '.wav')
    # Leave headroom for MP3 reconstruction and concurrent cues.
    y = norm(np.tanh(norm(stereo)*1.16)) * peak
    sf.write(path, y, SR, subtype='PCM_24')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(path), '-b:a', '112k',
                    str(OUT / (name + '.mp3'))], check=True)


def reflections():
    t = np.arange(round(.74 * SR)) / SR
    x = band(rng.normal(size=len(t)), 150, 4900)
    x *= np.exp(-9*t) * np.clip((t-.012)/.035, 0, 1)
    return x / np.linalg.norm(x)


room = [reflections(), reflections()]


def cue(name, *layers, wet=.16, peak=.67):
    x = mix(*layers)
    dry = np.pad(x, (0, len(room[0])-1))
    y = np.stack([dry + wet*fftconvolve(x, h) for h in room], axis=1)
    n = np.flatnonzero(abs(y).max(axis=1) > abs(y).max()*.002)[-1]+1
    y = y[:n]
    y[-660:] *= np.linspace(1, 0, 660)[:, None]
    write(name, y, peak)


def cycle(name, seconds, *layers, fade=.48, peak=.49):
    """Equal-power splice, then circular filtering and 100 ms handles for audio.js."""
    n, k = round(seconds*SR), round(fade*SR)
    x = mix(*layers)
    assert len(x) >= n+k, name
    a = np.linspace(0, np.pi/2, k)
    x[:k] = np.sin(a)*x[:k] + np.cos(a)*x[n:n+k]
    x = band(np.tile(x[:n], 2), 34, 10900)[n:]
    # A quiet, decorrelated side signal. Summing to mono recovers the centre exactly.
    side = .13*(np.roll(x, 73) - np.roll(x, 119))
    y = np.stack([x+side, x-side], axis=1)
    pad = SR//10
    write(name, np.concatenate([y[-pad:], y, y[:pad]]), peak)


# UI and level editor. No reflections from the game world.
L, R = layer, resonance
cue('click', L('buttons', .091, .105, speed=1.09), R(370, 235, .09, .16), wet=0, peak=.5)
cue('taste', L('buttons', 4.84, .12), R(690, 620, .085, .17), wet=.015, peak=.48)
# Same console throughout. Power relay, detent in/out, then the mission lock.
cue('wecken', L('bolt', .289, .18, speed=.9), L('coil', 1.2, .65, .21, fade=.08, tail=.38),
    R(116, 147, .43, .21, .018, .035), L('metal', .337, .21, .28, .121), wet=.09, peak=.53)
cue('auf', L('buttons', 1.863, .14, speed=1.08), L('metal', .78, .17, .32, .048, .93, hi=5950),
    R(213, 294, .145, .19, .018), wet=.018, peak=.45)
cue('zu', L('buttons', 3.009, .15, speed=.87), L('bolt', 2.317, .15, .41, .042, 1.21, hi=3800),
    R(262, 147, .165, .21, .025), wet=.018, peak=.45)
cue('wahl', L('bolt', 3.93, .165, speed=1.14), L('chime', 2.432, .34, .27, .067, .81, hi=4900, tail=.23),
    R(147, 147, .25, .27), R(587.33, 587.33, .34, .11, .073), wet=.06, peak=.51)
cue('setzen', L('knock', .49, .19), L('bolt', .29, .16, .6, .014, 1.24), wet=.048, peak=.55)
cue('weg', L('servo', 6.46, .18, .42, speed=1.75), L('buttons', .96, .14, at=.09), wet=.025)
cue('drehen', L('bolt', 2.19, .23, speed=1.32), L('tread', 3.32, .16, .4), wet=.028)
cue('nein', L('buttons', 6.02, .38, speed=.83), R(277, 170, .22, .45),
    R(181, 112, .29, .4, .115), wet=.06)

# Light, charge and proximity. Keep the four ascending core pitches readable.
cue('start', L('coil', 1, .95, .53, fade=.25, tail=.3),
    L('gust', 2.92, .6, .46, speed=-.72, hi=5200), R(110, 147, 1.23, .32, attack=.21),
    L('bolt', 3.935, .27, .7, .54), R(115, 59, .54, .7, .57), wet=.28)
for i, ratio in enumerate((1, 1.1892, 1.3348, 1.4983)):
    f = 587.33 * ratio
    cue('kern'+str(i+1), L('chime', 2.432, .56, .87, speed=ratio*.81),
        L('metal', .341, .09, .24), R(f, f, 1.16, .33), R(1.5*f, 1.5*f, .91, .14, .065),
        R(f/4, f/4, .46, .215), wet=.29, peak=.51)
cue('notiz', L('buttons', 7.14, .35, .9, speed=1.16), L('arc', 1.55, .28, .23, .05),
    R(881, 882, .55, .37, .1), R(1175, 1175, .61, .26, .19), wet=.12)
cue('tarnung', L('gust', 2.92, .49, .55, speed=-.62, hi=6400),
    L('coil', 1, 1.22, .77, fade=.11, tail=.61), R(218, 147, 1.2, .28, attack=.21),
    R(149, 53, .78, .68, .35), wet=.26)
cue('enttarnt', L('gust', .118, .44, .7, speed=1.07, hi=8200),
    L('metal', .338, .12, .6), R(165, 198, .45, .18), wet=.2, peak=.52)

# Moving steel, old relays and compressed air.
cue('schalter', L('bolt', 3.917, .41, speed=.79), L('clock', 1.29, .12, .45, .17, .8),
    R(178, 89, .28, .57, .04), L('arc', 2, .29, .19, .19, hi=6200, tail=.16))
cue('tor', L('hatch', .96, .63, .77, speed=.87), L('gust', 2.91, .92, .58, .12, .57, hi=5100),
    L('tread', 2.94, 1.05, .49, .16, .58, hi=3200), L('hatch', 3.42, 1.02, 1, .98, .71),
    R(116, 48, .82, .78, 1.19), wet=.29, peak=.73)
cue('klemmt', L('bolt', 2.184, .41, speed=.69), L('wood', .094, .39, .87, .22),
    R(135, 85, .26, .31, .03))
cue('laden', L('arc', 1.73, .48, .57, hi=8100, fade=.055), R(132, 204, .74, .23, attack=.24), peak=.5)
cue('strom', L('arc', .12, .84, hi=10400, tail=.25), L('bolt', .29, .22, .52, speed=.7),
    R(154, 95, .59, .42), peak=.62)
for i, (start, speed) in enumerate(((4.42, 1.6), (6.29, 1.21))):
    cue('dreh'+str(i+1), L('servo', start, .43, .33, speed=speed, fade=.026),
        L('tread', 3.2+i*.55, .37, .48, speed=.87, hi=5200, fade=.044, tail=.084),
        L('metal', .345, .1, .8, .405, .76), wet=.18, peak=.45)
cue('koeder', L('bolt', .279, .35, .78), L('orb', 3.015, .57, .73, .045, .54),
    R(861, 854, 1.64, .37, .05), R(432, 427, 1.3, .25, .053), wet=.39)
cue('alarm', L('arc', .118, .39, .59), L('rock', .568, .43, .59, speed=.83),
    R(465, 478, .55, .4), R(694, 709, .55, .32, .03),
    R(465, 478, .53, .36, .235), R(694, 709, .47, .33, .26), R(108, 57, .76, .64), wet=.23)
cue('erwischt', L('hatch', 3.416, 1.53, speed=.67), L('rock', .563, 1.4, .73, speed=.77),
    R(101, 46, 1.47, .9), L('arc', 1.46, 1.03, .32, .24, .69, hi=5400, tail=.56), wet=.32, peak=.68)
cue('kurz', L('arc', .119, 1.31, speed=.71, tail=.46), L('hatch', 3.53, .9, .74),
    R(143, 49, 1.15, .81), R(125, 56, .89, .32, .17), wet=.22, peak=.72)

# Glass core in a steel tube. Movement, obstruction and the final lock are distinct.
cue('einlegen', L('orb', 2.062, .41, .83, speed=.68), L('bolt', .29, .21, .75, .08),
    L('gust', .115, .45, .41, .11, .83))
cue('klack', L('orb', 2.464, .26, speed=.53), L('hatch', 1.142, .35, .59, .018),
    R(174, 124, .27, .39))
cue('blick', L('servo', 6.28, .27, .7, speed=1.96), L('bolt', 4.12, .23, .95, .22), peak=.59)
cue('hebel', L('tread', 3.58, .26, .8, speed=.79), L('bolt', 2.286, .39, 1, .2, .7),
    R(157, 83, .4, .58, .27))
cue('feder', L('clock', 2.094, .27, speed=.85), L('buttons', 1.867, .11, .66, .16),
    R(289, 293, .29, .135), peak=.56)
cue('bolzen', L('bolt', .14, .59, speed=.58), L('gust', 5.61, .44, .45, .026, .74),
    R(112, 63, .37, .49, .27))
cue('riegel', L('bolt', 3.847, .68, speed=.52), L('gust', .11, 1.21, .54, .12, .49),
    L('rock', 4.96, .91, .91, .93, .76), L('hatch', 3.46, 1, .7, .8, .87),
    R(93, 42, .94, .7, .96), wet=.32, peak=.71)
cycle('rollen', 3, L('orb', 5.66, 3.5, .76, speed=.64, hi=5400),
      L('tread', 1.63, 3.5, .54, speed=.53, hi=1150), peak=.55)
cycle('klappern', 3.5, L('orb', 1.52, 4, speed=.89),
      L('tread', 2.31, 4, .36, speed=1.14, hi=4200), peak=.48)

# Station. The fan no longer shares a pitched-up copy of the room tone.
cycle('schacht', 12, L('hall', 1, 13.5, hi=1750), L('air', .4, 13.5, .63, speed=.82, lo=96), fade=1.5, peak=.255)
cycle('luefter', 6, L('fan', .33, 6.8), L('air', 1.2, 6.8, .72, speed=1.42, lo=230), fade=.8)
cycle('raupe', 6, L('tread', 1.47, 6.6, speed=.95, hi=6750), L('fan', .62, 6.6, .29, speed=.93, hi=690),
      L('tread', 2.34, 6.6, .41, speed=.79, hi=1340), peak=.48)
for i, (name, start, length, pitch, lowpass) in enumerate([
        ('rock', 4.91, 2.9, .52, 1210), ('hatch', 3.32, 3.1, .47, 1340),
        ('gust', 2.89, 2.68, .39, 2900), ('fan', 1, 4.6, 1.21, 1820),
        ('orb', 1.95, 3.2, .46, 2100), ('bolt', 3.72, 1.92, .48, 1320)]):
    cue('fern'+str(i+1), L(name, start, length, speed=pitch, hi=lowpass,
                          fade=1.4 if name == 'fan' else .04, tail=length*.37), wet=.87, peak=.44)


def field(name, partials, air, pulsing=False):
    # No rotor on the player. Slow independent drift, fast beating only on guards.
    t = np.arange(9*SR)/SR
    y = np.zeros_like(t)
    for i, (hz, gain) in enumerate(partials):
        phase = 2*np.pi*hz*t + .64*np.sin((1+i*.28)*t+i)
        y += gain * np.sin(phase) * (.82 + .18*np.cos((1.1+i*.37)*t+i))
    if pulsing:
        y *= .69 + .31*np.cos(2*np.pi*5.5*t + .52*np.sin(1.43*t))
    cycle(name, 8, (0, norm(y)), air, fade=.92, peak=.37)


field('schweben', [(73.42, .65), (146.84, 1), (220, .36), (293.66, .29)],
      L('coil', 2.56, 9, .32, speed=.59, lo=115, hi=1800))
field('schub', [(146.84, .74), (293.66, .5), (440, .19), (587.3, .1)],
      L('air', .32, 9, .83, speed=1.24, lo=230, hi=3600))
field('wache', [(73.42, .5), (146.84, .72), (220, .45), (440, .4), (587.3, .21)],
      L('coil', 2.11, 9, .34, speed=.65, lo=160, hi=3200), pulsing=True)
