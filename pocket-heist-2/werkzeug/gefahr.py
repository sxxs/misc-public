"""One pulse for every room. python werkzeug/gefahr.py <work folder>"""
import sys
import numpy as np
from scipy.signal import butter, sosfilt
import orchester as o


def render(folder):
    # A heartbeat with an uneven second stroke. No third, so it can also
    # run under the change of mode on the way home. Everything wraps at 96 beats.
    o.begin(folder, 84, 24)
    beat = round(60*o.SR/o.BPM)
    x = np.zeros((o.N, 2))

    def strike(at, note, velocity, tail, colour, pan=0):
        t = np.arange(round(tail*o.SR))/o.SR
        f = o.hz(note)
        phase = 2*np.pi*f*(t+.012*(1-np.exp(-66*t)))
        env = np.minimum(1,t/.004)*np.exp(-7*t/tail)
        y = np.sin(phase)+.42*np.sin(phase*2)+.18*np.sin(phase*3)
        skin = sosfilt(butter(2, (160,colour), 'bandpass', fs=o.SR, output='sos'), o.rng.normal(size=len(t)))
        y = np.tanh(1.7*y)*env + 1.5*skin*env*np.exp(-30*t)
        pos = (round(beat*at)+np.arange(len(t)))%o.N
        x[pos] += (velocity*y)[:, None]*np.sqrt([1-pan,1+pan])

    for bar in range(24):
        b = bar*4
        for offset in (0,1,2,3):
            strong = offset%2 == 0
            strike(b+offset, 38 if strong else 45, .52 if strong else .32, .62, 940)
            strike(b+offset+.34, 50, .26 if strong else .19, .32, 1850, -.12)
        # Answer in struck metal and wood. Leave a breath every fourth bar.
        for j, offset in enumerate(((.75,2.50,3.75),(.5,1.75,3.5),(.75,1.5,2.75,3.5),(.5,1.75))[bar%4]):
            strike(b+offset, (57,62,69,57)[j], .135, .37, 3650, .38*(-1)**j)

    x = o.fell(x*.23)
    # A short intake before each downbeat, with a much closer double pulse.
    # This layer stays audible when a phone loses the bottom octave.
    q = np.arange(round(.47*o.SR))/o.SR
    for b in range(0, 96, 2):
        breath = sosfilt(butter(2, (380, 2500), 'bandpass', fs=o.SR, output='sos'),
                         o.rng.normal(size=len(q)))
        env = np.sin(np.pi*q/.47)**1.8
        edge = np.sin(2*np.pi*(192*q+31*q*q))
        pos = (b*beat+np.arange(len(q))-round(.37*o.SR))%o.N
        x[pos] += (env*(.064*breath + .043*edge))[:, None]
    # Bowed glass under the skin. Slow beating between two adjacent partials.
    t = np.arange(o.N)/o.SR
    envelope = .64+.23*np.sin(2*np.pi*t*o.BPM/60-1.6)+.13*np.cos(2*np.pi*t*7*o.SR/o.N)
    for note, amp in [(45,.056),(57,.036),(64,.033),(69,.021),(76,.013),(81,.007)]:
        turns = round(o.hz(note)*o.N/o.SR)
        for channel, drift in enumerate((-11,14)):
            phase = 2*np.pi*(turns+drift)*t*o.SR/o.N
            x[:, channel] += amp*envelope*np.sin(phase+.41*np.sin(2*np.pi*t*36*o.SR/o.N))
    x += .23*o.loopconv(x,o.IR)
    o.write_loop('alarm', .82*np.tanh(x*1.87))


if __name__ == '__main__':
    render(sys.argv[1])
