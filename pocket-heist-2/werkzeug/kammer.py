"""Recorded articulations for title, menu and flight. See klang/QUELLEN.md for the CC0 library."""
from functools import lru_cache
import os
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt
import soundfile as sf
import orchester as o

ROOT = Path(os.environ.get('VSCO', 'VSCO-2-CE'))
# Pitch names in this library use C3 for middle C.
CELLO = {36:'C1', 40:'E1', 43:'G1', 47:'B1', 50:'D2', 53:'F2', 57:'A2', 60:'C3', 64:'E3', 67:'G3', 71:'B3', 74:'D4'}
HORN = {46:'A#1', 50:'D2', 53:'F2', 57:'A2', 60:'C3', 74:'D4'}


@lru_cache(maxsize=48)
def read(sample):
    x, sr = sf.read(ROOT / sample)
    assert sr == o.SR
    x = sosfilt(butter(2, 38, 'highpass', fs=sr, output='sos'), x, axis=0)
    return x / np.sqrt(np.mean(x[:sr]**2))


def source(kind, note, velocity, alternate):
    if kind == 'skin':
        # The lowest two kettles have a strong resonance at 90 and 122 Hz.
        drum = 1 if note < 45 else 2
        layer = 3 if velocity >= 85 else 1
        return f'Percussion/Timpani/Timpani{drum}_Hit_v{layer}_rr{alternate}_Sum.wav', (41.53 if drum == 1 else 46.79)
    keys = HORN if kind == 'horn' else CELLO
    root = min(keys, key=lambda p: abs(p-note))
    key = keys[root]
    if kind == 'horn':
        layer = 2 if velocity >= 79 and root != 74 else 1
        return f'Brass/F Horn/sus/MOHorn_sus_{key}_v{layer}_1.wav', root
    if kind == 'bow':
        return f'Strings/Cello Section/spic/spic_{key}_v1_RR{alternate}.wav', root
    return f'Strings/Cello Section/susvib/susvib_{key}_v1_1.wav', root


def perform(track, kind):
    """Play the same timed notes as FluidSynth, including tails across the loop boundary."""
    y = np.zeros((o.N, 2))
    changes = [(b, v) for b, _, event, cc, v in track.ev if event == 'cc' and cc == 11]
    notes = [e for e in track.ev if e[2] != 'cc']
    count = {}
    for on, off in zip(notes[::2], notes[1::2]):
        beat, _, _, pitch, velocity = on
        count[pitch] = count.get(pitch, 0) + 1
        path, root = source(kind, pitch, velocity, 2-count[pitch]%2)
        sample = read(path)
        duration = (off[0]-beat)*60/o.BPM
        release = {'bow':.19, 'skin':1.68, 'horn':.18, 'cello':.22}[kind]
        t = np.arange(round((duration+release)*o.SR))/o.SR
        index = t * o.SR * 2**((pitch-root)/12)
        x = np.stack([np.interp(index, np.arange(len(ch)), ch, right=0) for ch in sample.T], axis=1)
        env = np.cos(np.pi/2*np.clip((t-duration)/release, 0, 1))**2
        if kind in ('cello', 'horn'):
            # A little overlap gives the bow and breath time to form before the downbeat.
            env *= np.minimum(1, t/.078)
            if changes:
                env *= np.interp(beat+t*o.BPM/60, *zip(*changes))/110
        start = round((beat*60/o.BPM - {'bow':.012, 'skin':0, 'horn':.066, 'cello':.092}[kind])*o.SR)
        y[(start+np.arange(len(t)))%o.N] += x * (env*(velocity/100)**1.55)[:,None]
    if kind == 'cello':
        # Tame long sustained swells before the cello meets the room microphone.
        y = .37*np.tanh(o.norm(y, track.gain)/.37)
    return o.pan(o.norm(y, track.gain), track.pan)


def section(track, kind, amount, cutoff, gain=1):
    def effect(dry):
        x = (1-amount)*dry + amount*perform(track, kind)
        return o.weich(o.norm(x, track.gain)*gain, cutoff)
    return effect


def soft(cutoff, gain):
    return lambda x: o.weich(x, cutoff)*gain


def piano(x):
    return o.echo(o.weich(x, 3550), g=.34)


def curve(points):
    bars = np.arange(o.N)*o.BPM/(240*o.SR)
    return np.interp(bars, *zip(*points))[:, None]


def dynamics(effect, *points):
    # Gain in dB at zero-based bar positions, including the room send.
    return lambda x: effect(x)*10**(curve(points)/20)


def drum(track, amount=.57, gain=1):
    skin = section(track, 'skin', amount, 3200, gain)
    return lambda x: o.fell(skin(x))


def cello(track, reprise=None):
    if reprise is None:
        return section(track, 'cello', .71, 3850)

    def effect(dry):
        # Let the grain of the original solo come through in the second phrase.
        rise = curve([(reprise-.5, 0), (reprise+.4, 1), (reprise+3.8, 1), (reprise+4.5, 0)])
        mic = .71 - .49*rise
        x = dry*(1-mic) + perform(track, 'cello')*mic
        return o.weich(o.norm(x, track.gain)*(1+.15*rise), 4400)
    return effect


def horn_section(track):
    return section(track, 'horn', .92, 2950)


strings = soft(3900, 1.05)
