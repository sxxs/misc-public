"""Record the instruments of ../sounds from FluidR3_GM.sf2 (MIT licence).

Needs fluidsynth, the package fluid-soundfont-gm and ffmpeg.
Every file is one row of notes: a click at 0.1 s (sounds.js finds it to undo
the delay of the MP3 codec), then one note per slot, starting at 0.5 s.
"""
import json, struct, subprocess, sys, tempfile
from pathlib import Path

FONT = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = Path(__file__).resolve().parent.parent / 'sounds'

# name: programme, first and last note, step, seconds held, slot, sustained
INSTRUMENTS = {
    'piano': (0, 36, 88, 4, 2.6, 3.0, False),
    'epiano': (4, 40, 84, 4, 2.4, 2.8, False),
    'vibes': (11, 53, 89, 4, 2.4, 2.8, False),
    'marimba': (12, 45, 89, 4, 1.2, 1.4, False),
    'nylon': (24, 40, 84, 4, 2.2, 2.5, False),
    'steel': (25, 40, 80, 4, 2.0, 2.3, False),
    'clean': (27, 40, 80, 4, 1.4, 1.6, False),
    'drive': (29, 36, 72, 4, 1.8, 2.1, True),
    'bass': (33, 28, 55, 3, 1.8, 2.1, False),
    'contrabass': (32, 28, 55, 3, 1.8, 2.1, False),
    'violin': (40, 55, 91, 4, 2.2, 2.5, True),
    'cello': (42, 36, 76, 4, 2.2, 2.5, True),
    'strings': (48, 40, 84, 4, 2.6, 3.0, True),
    'harp': (46, 40, 88, 4, 2.0, 2.3, False),
    'horn': (60, 41, 77, 4, 2.0, 2.3, True),
    'clarinet': (71, 50, 90, 4, 2.0, 2.3, True),
    'steeldrum': (114, 48, 88, 4, 1.5, 1.8, False),
    'glocken': (9, 72, 100, 4, 1.8, 2.1, False),
    'celesta': (8, 60, 96, 4, 1.8, 2.1, False),
    'musicbox': (10, 60, 92, 4, 1.8, 2.1, False),
    'bells': (14, 60, 84, 4, 2.6, 3.0, False),
    'accordion': (21, 48, 84, 4, 2.0, 2.3, True),
    'recorder': (74, 64, 92, 4, 2.0, 2.3, True),
    'flute': (73, 60, 92, 4, 2.0, 2.3, True),
    'oboe': (68, 58, 86, 4, 2.0, 2.3, True),
    'trumpet': (56, 53, 85, 4, 2.0, 2.3, True),
    'muted': (59, 53, 85, 4, 2.0, 2.3, True),
    'trombone': (57, 40, 72, 4, 2.0, 2.3, True),
    'sax': (66, 44, 76, 4, 2.0, 2.3, True),
    'brass': (61, 45, 81, 4, 2.0, 2.3, True),
    'choir': (52, 52, 84, 4, 2.6, 3.0, True),
    'pizz': (45, 37, 85, 4, 0.9, 1.1, False),
    'timpani': (47, 36, 57, 3, 1.8, 2.1, False),
}
# Recorded a quarter tone sharp in the sound font, the neighbours take over.
SKIP = {'pizz': [45]}
DRUMS = {'kick': 36, 'stick': 37, 'snare': 38, 'hat': 42, 'open': 46, 'crash': 49, 'ride': 51, 'shaker': 82,
         'pedal': 44, 'clap': 39, 'tamb': 54, 'triangle': 81, 'sleigh': 83}


def varlen(n):
    out = [n & 127]
    while n := n >> 7:
        out.insert(0, n & 127 | 128)
    return bytes(out)


def midi(program, notes, held, slot, channel):
    """Tempo 60 and 1000 ticks per beat: one tick is a millisecond."""
    events = [(0, bytes([0xC0 | channel, program]))]
    for i, note in enumerate(notes):
        at = round((0.5 + i * slot) * 1000)
        events += [(at, bytes([0x90 | channel, note, 96])), (at + round(held * 1000), bytes([0x80 | channel, note, 0]))]
    data, last = b'\x00\xff\x51\x03\x0f\x42\x40', 0
    for at, message in sorted(events, key=lambda e: e[0]):
        data += varlen(at - last) + message
        last = at
    data += varlen(1000) + b'\xff\x2f\x00'
    return b'MThd' + struct.pack('>IHHH', 6, 0, 1, 1000) + b'MTrk' + struct.pack('>I', len(data)) + data


def record(name, program, notes, held, slot, channel=0):
    with tempfile.TemporaryDirectory() as tmp:
        mid, wav = Path(tmp, 'a.mid'), Path(tmp, 'a.wav')
        mid.write_bytes(midi(program, notes, held, slot, channel))
        subprocess.run(['fluidsynth', '-ni', '-q', '-R', '0', '-C', '0', '-g', '0.9', '-r', '44100', '-F', wav, FONT, mid], check=True)
        length = 0.5 + slot * len(notes)
        click = "aevalsrc='if(between(t,0.1,0.1005),0.9,0)':s=44100:d=0.4"
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-f', 'lavfi', '-i', click, '-filter_complex',
             f'[0]pan=mono|c0=0.5*c0+0.5*c1,atrim=0:{length}[a];[a][1]amix=inputs=2:normalize=0:duration=first', '-ar', '32000',
             '-c:a', 'libmp3lame', '-b:a', '64k', OUT / f'{name}.mp3'], check=True)


OUT.mkdir(exist_ok=True)
table = {}
for name, (program, low, high, step, held, slot, sustained) in INSTRUMENTS.items():
    notes = [n for n in range(low, high + 1, step) if n not in SKIP.get(name, [])]
    table[name] = {'notes': notes, 'slot': slot, 'held': held, 'sustained': sustained}
    if not sys.argv[1:] or name in sys.argv[1:]:
        record(name, program, notes, held, slot)
table['drums'] = {'names': list(DRUMS), 'slot': 1.5, 'held': 1.4, 'sustained': False}
if not sys.argv[1:] or 'drums' in sys.argv[1:]:
    record('drums', 0, list(DRUMS.values()), 1.4, 1.5, channel=9)
rows = ',\n'.join(f'  {json.dumps(k)}: {json.dumps(v)}' for k, v in table.items())
(OUT / 'table.js').write_text('// Written by tools/sounds.py\nexport const table = {\n' + rows + ',\n}\n')
