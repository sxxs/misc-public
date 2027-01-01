"""Render game effects from the accompanying mono takes. No network or sample pack needed.

python werkzeug/geraeusche.py <work folder> [only these names]
Needs numpy, scipy, soundfile, ffmpeg. The second warning, success chime and character sigh stay as recorded.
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
    drive = {'nein': 2.84, 'dreh1': 2.35, 'feder': 2.38, 'taste': 1.72}.get(name, 1.16)
    y = norm(np.tanh(norm(stereo)*drive)) * peak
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
    if name in ('riegel', 'bolzen', 'tor', 'torzu', 'einlegen', 'schalter', 'klemmt',
                'notiz', 'taste', 'click', 'feder'):
        # Keep the leading edge, not the silence before the first firm contact.
        hit = np.argmax(abs(x) >= .53*abs(x).max())
        x = x[max(0, hit-round(.004*SR)):]
        x[:66] *= np.linspace(0, 1, 66)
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
    if name == 'schacht':
        # Parallel mid band, processed across the seam for small speakers.
        mids = band(np.tile(x, 2), 420, 2600)[n:]
        x += .52 * norm(mids)
    # A quiet, decorrelated side signal. Summing to mono recovers the centre exactly.
    side = .13*(np.roll(x, 73) - np.roll(x, 119))
    y = np.stack([x+side, x-side], axis=1)
    pad = SR//10
    write(name, np.concatenate([y[-pad:], y, y[:pad]]), peak)


# UI and level editor. No reflections from the game world.
L, R = layer, resonance
cue('click', L('buttons', .091, .105, speed=1.09), R(370, 235, .09, .16), wet=0, peak=.81)
cue('taste', L('buttons', 4.84, .12), R(690, 620, .085, .17), wet=.015, peak=.79)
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
cue('nein', L('buttons', 6.02, .38, speed=.83), R(247, 158, .32, .56),
    R(181, 112, .38, .52, .115), wet=.06, peak=.84)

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
    L('metal', .338, .12, .6), R(165, 198, .45, .18), wet=.2, peak=.245)

# Moving steel, old relays and compressed air.
cue('schalter', L('bolt', 3.917, .41, speed=.79), L('clock', 1.29, .12, .45, .17, .8),
    R(178, 89, .28, .57, .04), L('arc', 2, .29, .19, .19, hi=6200, tail=.16))
# One set of rails. The opening stroke exhausts air, the return engages a latch.
rail = L('slide', .53, .88, .78, .075, .82, lo=130)
cue('tor', L('hatch', .96, .51, .85, speed=.87), rail,
    L('gust', 2.91, .78, .46, .10, .67, hi=5100), L('bolt', 2.31, .19, .47, .77, .85),
    wet=.22, peak=.73)
cue('torzu', L('bolt', .297, .2, .82, speed=.84), rail,
    L('slide', 4.35, .97, .94, .13, .94), R(183, 118, .24, .33, .85), wet=.21, peak=.71)
cue('klemmt', L('bolt', 2.214, .29, speed=.83), L('metal', .341, .20, .58, .195, .85),
    R(153, 94, .26, .28, .016))
cue('laden', L('arc', 1.73, .48, .57, hi=8100, fade=.055), R(132, 204, .74, .23, attack=.24), peak=.5)
def current():
    # Rectifier hum with small, uneven breaks as the contact sparks.
    t = np.arange(round(.78*SR))/SR
    phase = 2*np.pi*100*t + .21*np.sin(2*np.pi*17*t)
    buzz = np.tanh(3*np.sin(phase)) + .33*np.sin(phase*5) + .17*np.sin(phase*13) + .17*np.sin(phase*19)
    gate = np.interp(t, [0,.007,.13,.14,.18,.21,.38,.42,.46,.54,.78], [0,1,.6,0,.2,1,.7,.1,.76,.55,0])
    return 0, buzz*gate*.285


cue('strom', L('arc', .12, .84, hi=10900, tail=.19), current(),
    L('arc', 1.55, .28, .67, .43, 1.28, lo=1400), peak=.64)
for i, (start, speed) in enumerate(((4.42, 1.6), (6.29, 1.21))):
    cue('dreh'+str(i+1), L('servo', start, .43, .33, speed=speed, fade=.026),
        L('tread', 3.2+i*.55, .37, .48, speed=.87, hi=5200, fade=.044, tail=.084),
        L('metal', .345, .1, .8, .405, .76), wet=.18, peak=.73 if i == 0 else .45)
cue('koeder', L('bolt', .279, .35, .78), L('orb', 3.015, .57, .73, .045, .54),
    R(861, 854, 1.64, .37, .05), R(432, 427, 1.3, .25, .053), wet=.39)
cue('alarm', L('arc', .118, .39, .59), L('rock', .568, .43, .59, speed=.83),
    R(465, 478, .55, .4), R(694, 709, .55, .32, .03),
    R(465, 478, .53, .36, .235), R(694, 709, .47, .33, .26), R(108, 57, .76, .64), wet=.23)
cue('erwischt', L('hatch', 3.416, 1.53, speed=.67), L('rock', .563, 1.4, .73, speed=.77),
    R(101, 46, 1.47, .9), L('arc', 1.46, 1.03, .32, .24, .69, hi=5400, tail=.56), wet=.32, peak=.68)
cue('kurz', L('arc', .119, 1.31, speed=.71, tail=.46), L('hatch', 3.53, .9, .74),
    R(143, 49, 1.15, .81), R(125, 56, .89, .32, .17), wet=.22, peak=.72)

# Faceted core with a metal band in a glass tube. Movement, obstruction and the final lock are distinct.
cue('einlegen', L('orb', 2.062, .41, .83, speed=.68), L('bolt', .29, .21, .75, .08),
    L('gust', .115, .45, .41, .11, .83))
cue('klack', L('orb', 2.464, .26, speed=.53), L('hatch', 1.142, .35, .59, .018),
    R(174, 124, .27, .39))
# A questioning inflection from two small resonators, then the coils settle.
def query():
    t = np.arange(round(.69*SR))/SR
    grid = [0,.07,.155,.2,.26,.45,.58,.69]
    phase = 2*np.pi*np.cumsum(np.interp(t, grid, [306,283,265,280,326,427,440,440]))/SR
    voice = np.sin(phase) + .37*np.sin(2*phase) + .24*np.sin(3*phase)*np.clip((.2-t)/.04, 0, 1)
    return 0, voice*np.interp(t, grid, [0,.51,.4,0,.65,.56,.27,0])


cue('blick', query(), L('servo', 6.28, .23, .18, speed=1.96),
    R(440,440,2.4,.31,.43,.22), R(659,659,2.8,.17,.48,.28), wet=.26, peak=.43)
cycle('ruhe', 5, L('coil', 1.25, 5.6, .11, speed=.65),
      R(220,220,5.6,.56,attack=1.35), R(330,330,5.6,.44,attack=1.6),
      R(441,440,5,.25,.6,1.5), fade=.6, peak=.29)
cue('aufhorchen', L('servo', 6.28, .27, .7, speed=1.96), L('bolt', 4.12, .23, .95, .22), peak=.59)
cue('hebel', L('tread', 3.58, .26, .8, speed=.79), L('bolt', 2.286, .39, 1, .2, .7),
    R(157, 83, .4, .58, .27))
cue('feder', L('clock', 2.094, .27, speed=.85), L('buttons', 1.867, .11, .66, .16),
    R(389, 374, .38, .29), R(722, 701, .39, .16, .08), peak=.77)
cue('bolzen', L('bolt', .302, .46, speed=.58), L('gust', 5.61, .44, .45, .026, .74),
    R(112, 63, .37, .49, .27))
cue('riegel', L('bolt', 3.942, .51, speed=.52), L('gust', .11, 1.21, .54, .12, .49),
    L('rock', 4.96, .91, .91, .93, .76), L('hatch', 3.46, 1, .7, .8, .87),
    R(93, 42, .94, .7, .96), wet=.32, peak=.71)
def contacts(held):
    # The ring touches first. Air pins the core in place at ~7.3 Hz in the vent.
    for i, t in enumerate(np.arange(.12, 3.47, 1/7.3) if held else [.21,.53,1.04,1.46,2.12,2.71]):
        a = .44 + .34*np.sin(i*2.35)
        pitch = .68 + .035*np.cos(i*1.73)
        yield L('orb', 2.062 if i%2 else 2.464, .158, a, t, pitch, hi=7500)
        yield L('metal', .349, .091, a*.29, t+.024, 1.12, lo=710)
        yield R(1175,1175,.16,a*.16,t+.042)


cycle('rollen', 3, L('air', 3.84, 3.51, .35, speed=.83, lo=340, hi=3900),
      L('gust', .21, 3.5, .29, speed=.52, lo=280, hi=2700), *contacts(False), peak=.49)
cycle('klappern', 3.5, L('air', 1.55, 4, .41, speed=1.32, lo=200, hi=5300),
      *contacts(True), peak=.44)

# The continuous load on the grid sits above the hum of the drones.
cycle('schacht', 12, L('grid', .3, 13.5, .87, lo=245, hi=3950),
      L('coil', .42, 13.5, .47, speed=.55, lo=320, hi=1950),
      L('hall', 1, 13.5, .41, lo=78, hi=740),
      L('air', .4, 13.5, .32, speed=.82, lo=176), fade=1.5, peak=.325)
cycle('luefter', 6, L('fan', .33, 6.8), L('air', 1.2, 6.8, .72, speed=1.42, lo=230), fade=.8)
cycle('raupe', 6, L('tread', 1.47, 6.6, speed=.95, hi=6750), L('fan', .62, 6.6, .29, speed=.93, hi=690),
      L('tread', 2.34, 6.6, .41, speed=.79, hi=1340), peak=.48)
for i, (name, start, length, pitch, lowpass) in enumerate([
        ('coil', 2.1, 2.9, .92, 1780), ('servo', 4.12, 3.1, .83, 1630),
        ('arc', 1.44, 2.68, .68, 3230), ('fan', 1, 4.6, 1.21, 1820),
        ('grid', 3.4, 3.2, 1.15, 3200), ('clock', 1.25, 1.92, .91, 2140)]):
    cue('fern'+str(i+1), L(name, start, length, speed=pitch, lo=165, hi=lowpass,
                          fade=.52, tail=length*.37), wet=.54, peak=.29)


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

# Close inserts. No long station return: a cut can end the sound at any time.
cue('streu', L('streu', .884, 1.53, .78, speed=.89, lo=270, hi=8500, tail=.29),
    L('streu', 4.036, 1.32, .51, .88, .92, 250, 6800, .027, .31),
    L('streu', 1.61, .74, .26, 2.25, .92, 350, 7100, .07, .27), wet=.09, peak=.44)
cue('suchlicht', L('orb', 2.062, .117, .37, speed=1.19),
    L('chime', 2.432, .25, .64, speed=.81, hi=6100, tail=.15),
    R(587.33, 587.33, .39, .33), R(293.66, 293.66, .32, .21), wet=.11, peak=.47)
cue('zaehler', L('buttons', .091, .065, .59, speed=1.33, hi=6400, tail=.021),
    L('metal', 5.068, .076, .21, .009, 1.15, hi=4500),
    R(457, 353, .109, .56), wet=.035, peak=.43)
cue('leer', L('bolt', .29, .156, .76, speed=.82, hi=4800),
    L('buttons', 1.869, .12, .4, .061, .92), R(214, 92, .32, .62), wet=.13, peak=.5)
cue('versiegen', L('coil', 1.22, .62, .51, speed=-.82, hi=2800, fade=.028, tail=.34),
    L('arc', .121, .18, .24, .085, .88, hi=4800), R(290, 66, .52, .43, attack=.012),
    L('metal', .332, .2, .53, .18, .82, hi=3700), wet=.12, peak=.52)
cue('standby', L('coil', 2.11, 1.71, .31, speed=.67, hi=2100, fade=.07, tail=.35),
    R(147, 147, 1.98, .36, attack=.3), R(220, 220, 1.95, .19, attack=.33),
    L('servo', 6.265, .25, .27, speed=.85, hi=2800), wet=.1, peak=.33)
cue('blende', L('servo', 4.413, .33, .61, speed=1.19, hi=6000),
    L('slide', .53, .29, .29, .04, 1.08, hi=3800),
    L('metal', .332, .145, .55, .338, .82, hi=4300), wet=.1, peak=.5)
t = np.arange(round(1.5*SR))/SR
u = np.clip((t-.10)/1.25, 0, 1)
phase = 2*np.pi*np.cumsum(330*2**(-1.1*u*u*(3-2*u)))/SR
fall = (np.sin(phase)+.35*np.sin(phase*2))*(1-.5*u)*np.minimum(1, np.minimum(t/.20, (1.5-t)/.35))
cue('sinken', (0, fall), L('orb', .48, 1.12, .49, .16, .76, hi=3300, fade=.13, tail=.34),
    wet=.09, peak=.31)
