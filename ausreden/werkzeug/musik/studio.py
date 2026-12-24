"""Shared studio. Usage in your script:
  from studio import Song
  s = Song(bpm=92, swing=.0, beats=4)                     # swing 0..0.33 delays off-beat eighths
  t = s.track('pizz', program=45, vol=90, pan=50, reverb=50, stem='ruhig')  # GM program 0-127, drums=True for kit; stem 'ruhig' or 'voll'
  t.note(beat, dur_beats, pitch, vel)                      # beat counted from 0; small humanising is added
  t.cc(beat, controller, value); t.bend(beat, -8192..8191)
  s.render('name', bars=32)                                # writes name.mp3 (mix), name-ruhig.mp3, name-voll.mp3 (extra layer), seamless loops, prints a report
"""
import mido, random, subprocess, numpy as np, os, glob
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SF = [f for f in glob.glob('/usr/share/sounds/sf*/*') if 'eneral' in f] + ['/usr/share/sounds/sf2/FluidR3_GM.sf2']
class Track:
    def __init__(s, song, name, program, vol, pan, reverb, chorus, stem, drums): s.__dict__.update(locals()); s.ev = []
    def note(s, beat, dur, pitch, vel=80):
        r = s.song.r; b = beat; fr = b % 1
        if s.song.swing and abs(fr - .5) < .02: b += s.song.swing / 2
        b += r.gauss(0, .006); v = int(max(1, min(127, vel + r.gauss(0, 4)))); b = max(0, b)
        s.ev += [(b, 1, mido.Message('note_on', note=int(pitch), velocity=v)), (b + dur, 0, mido.Message('note_off', note=int(pitch)))]
    def cc(s, beat, c, v): s.ev.append((beat, .5, mido.Message('control_change', control=c, value=int(v))))
    def bend(s, beat, v): s.ev.append((beat, .5, mido.Message('pitchwheel', pitch=int(v))))
class Song:
    def __init__(s, bpm, swing=0, beats=4, seed=1): s.bpm, s.swing, s.beats, s.tr = bpm, swing, beats, []; s.r = random.Random(seed)
    def track(s, name, program=0, vol=90, pan=64, reverb=40, chorus=0, stem='ruhig', drums=False):
        t = Track(s, name, program, vol, pan, reverb, chorus, stem, drums); s.tr.append(t); return t
    def _wav(s, tracks, out, L, sf):
        m = mido.MidiFile(ticks_per_beat=480); free = [c for c in range(16) if c != 9]
        for two in [0]:
            for t in tracks:
                ch = 9 if t.drums else free.pop(0); tr = mido.MidiTrack(); m.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm)))
                ev = [(0, 0, mido.Message('program_change', program=t.program))] + [(0, .1, mido.Message('control_change', control=c, value=v)) for c, v in ((7, t.vol), (10, t.pan), (91, t.reverb), (93, t.chorus))]
                for rep in range(2): ev += [(b + rep * L, o, e) for b, o, e in t.ev]   # played twice, second pass is cut out: tails wrap round
                last = 0
                for b, o, e in sorted(ev, key=lambda x: (x[0], x[1])): tk = int(b * 480); tr.append(e.copy(time=max(0, tk - last), channel=ch)); last = max(last, tk)
        m.save(out + '.mid'); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '.6', '-r', '44100', '-o', 'synth.reverb.room-size=.55', '-o', 'synth.reverb.damp=.4', '-F', out + '.wav', sf, out + '.mid'], check=True, stderr=subprocess.DEVNULL)
        sr, x = wavfile.read(out + '.wav'); n = int(round(L * 60 / s.bpm * sr)); x = x.astype(float) / 32768; x = np.vstack([x, np.zeros((max(0, 2 * n - len(x)), 2))])[n:2 * n]; os.remove(out + '.wav'); os.remove(out + '.mid'); return x
    def render(s, name, bars, sf=0, lowpass=9000, rms=.07):
        L = bars * s.beats; st = {k: s._wav([t for t in s.tr if t.stem == k], f'{name}-{k}', L, SF[sf]) for k in ('ruhig', 'voll') if any(t.stem == k for t in s.tr)}
        sos = butter(2, [45, lowpass], 'bandpass', fs=44100, output='sos'); st = {k: sosfilt(sos, np.vstack([x, x]), axis=0)[len(x):] for k, x in st.items()}; mix = sum(st.values()); g = rms / np.sqrt((mix ** 2).mean()); g = min(g, .9 / np.abs(mix).max())
        for k, x in [('', mix)] + [('-' + k, x) for k, x in st.items()]:
            wavfile.write('_t%s.wav' % name, 44100, (np.clip(x * g, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', '_t%s.wav' % name, '-b:a', '128k', f'{name}{k}.mp3'], check=True)
        os.remove('_t%s.wav' % name); y = mix.mean(1) * g; S = np.abs(np.fft.rfft(y)) ** 2; f = np.fft.rfftfreq(len(y), 1 / 44100); T = S.sum(); band = lambda a, b: 100 * S[(f >= a) & (f < b)].sum() / T
        bar = int(s.beats * 60 / s.bpm * 44100); print(name, '%.1f s' % (len(y) / 44100), 'peak %.2f' % np.abs(mix * g).max(), 'bands%%: <120:%.0f 120-300:%.0f 300-1k:%.0f 1-3k:%.0f 3-8k:%.0f' % (band(0, 120), band(120, 300), band(300, 1000), band(1000, 3000), band(3000, 8000)))
        print('level per bar dB:', ' '.join('%.0f' % (20 * np.log10(np.sqrt((y[i * bar:(i + 1) * bar] ** 2).mean()) + 1e-9)) for i in range(bars)))
        for t in s.tr: on = [e for _, _, e in t.ev if e.type == 'note_on']; print(f'  {t.name}: {len(on)} notes, {len(on) / bars:.1f}/bar, range {min(e.note for e in on)}-{max(e.note for e in on)}' if on else f'  {t.name}: empty')
