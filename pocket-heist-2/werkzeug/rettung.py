"""Three scores for the last missions. python werkzeug/rettung.py work [glas spur heimweg]
Each pair starts together. The second player comes forward on events in the room.
"""
from pathlib import Path
import sys
import numpy as np
from orchester import begin, T, mix, echo, weich
from kammer import piano, cello, soft, strings, drum

# Bass and inner voices. Keep D and A as common tones of the station.
harmony = {
    'd': (38, (53, 57, 64)), 'b': (34, (53, 57, 62)),
    'f': (41, (53, 60, 69)), 'c': (36, (55, 62, 64)),
    'g': (31, (53, 58, 62)), 'a': (33, (55, 60, 64)),
    'e': (40, (55, 59, 62)), 'D': (38, (54, 57, 64)),
    'G': (31, (55, 59, 62)), 'A': (33, (52, 57, 62)),
}


def phrase(track, bar, notes, velocity, octave=0):
    # A rest is a real breath between two bows. Durations are in beats.
    beat = bar*4
    for pitch, length in notes:
        if pitch:
            track.n(beat, length*.95, pitch+octave, velocity + (5 if beat%4==0 else -2))
        beat += length
    assert beat == bar*4+16


def play(name):
    begin(str(Path(sys.argv[1])/name), 84, 24)
    reply = name+'2'
    keys = T(name, 0, -19.5, -.18, .64)
    bed = T(name, 49, -25, .02, .78)
    bass = T(name, 43, -22, .02, .32)
    solo = T(reply, 42, -18, .17, .53)
    effects = {keys: piano, bed: strings, bass: soft(1470, .88), solo: cello(solo, 16)}
    # D, F, E, A: the core. At first it cannot finish its phrase.
    question = [(62,1.5),(65,.5),(64,1),(57,3),(0,1),(60,1),(62,3),(57,1),(55,2),(0,2)]
    if name == 'glas':
        chords = 'dbgc dbga dfcb gbda bdgc bgAd'
        # High, uneven drops separated by empty beats. A long rising bow under the glass.
        glass = T(reply, 8, -29, -.24, .93)
        effects[glass] = soft(3950, .76)
        answer = [(0,2),(50,2),(53,3),(57,1),(58,2),(57,1.5),(55,.5),(52,3),(0,1)]
        phrase(keys, 0, question, 63, 12)
        phrase(solo, 0, answer, 65)
        phrase(keys, 4, [(0,2),(69,1),(74,1),(77,2),(76,1),(0,1),(74,3),(70,1),(69,2),(0,2)], 65)
        phrase(solo, 4, question, 70, -12)
        phrase(keys, 8, [(74,1),(69,2),(65,1),(69,3),(0,1),(67,1),(64,2),(60,1),(62,4)], 72)
        phrase(solo, 8, [(50,3),(57,1),(60,2),(65,2),(64,3),(60,1),(58,3),(0,1)], 77)
        phrase(keys, 12, [(0,3),(74,1),(77,2),(69,2),(76,2),(74,1),(0,2),(72,1),(69,2)], 59)
        phrase(solo, 12, [(55,2),(53,2),(50,3),(0,1),(57,3),(53,1),(52,4)], 64)
        phrase(keys, 16, question, 73, 12)
        phrase(solo, 16, [(58,3),(60,1),(62,2),(65,1),(64,1),(62,2.5),(58,1.5),(55,2),(52,2)], 85)
        phrase(keys, 20, [(65,2),(62,2),(58,2),(55,2),(57,3),(64,1),(62,1),(0,3)], 62)
        phrase(solo, 20, [(53,4),(50,4),(45,3),(0,1),(50,3),(0,1)], 60)
        for bar, pitch in enumerate([81,77,74,76,81,77,79,76,81,84,79,77,74,77,76,72,77,81,82,79,77,74,76,69]):
            glass.n(bar*4+2.5, 1.2, pitch, 52 if bar%2 else 66)
            if bar in (2,6,9,13,16,18):
                glass.n(bar*4+3.25, .65, pitch-5, 49)
    elif name == 'spur':
        chords = 'dgba dcbA gcda bfgA dbcg bgAd'
        # The answer walks round the wall. A five-beat knock crosses the four-beat bar.
        pluck = T(name, 45, -22, .23, .36)
        skin = T(reply, 116, -23, -.09, .43)
        effects.update({pluck: lambda x: echo(weich(x, 2700), 3, .24), skin: drum(skin)})
        phrase(solo, 0, question, 69, -12)
        phrase(solo, 4, [(50,1),(57,2),(53,1),(52,3),(48,1),(50,1.5),(53,.5),(57,3),(0,3)], 72)
        phrase(solo, 8, [(0,1),(55,2),(58,1),(60,3),(55,1),(57,3),(53,1),(52,1),(0,3)], 76)
        phrase(solo, 12, [(53,2),(50,2),(48,2),(53,2),(55,1),(58,1),(62,3),(57,2),(0,1)], 78)
        phrase(solo, 16, [(62,1.5),(65,.5),(64,1),(57,2),(58,2),(62,1),(60,3),(55,1),(58,1),(55,3)], 82)
        phrase(solo, 20, [(53,2),(50,2),(55,1),(50,3),(52,3),(45,1),(50,2),(0,2)], 68)
        for i, chord in enumerate(chords.replace(' ', '')):
            root, (low, mid, top) = harmony[chord]
            b = i*4
            for t, p in ((0,root+12),(1.5,mid),(2.5,root+12)):
                pluck.n(b+t,.38,p,87 if t==0 else 68)
            if i%4 in (1,2): pluck.n(b+3.5,.28,top,66)
            keys.n(b+.75, 1.16, top+12, 72 if i%2 else 55)
            keys.n(b+2, 1.43, mid+12, 60)
            if i%4==3: keys.n(b+3.25, .65, 69, 48)
        for b in range(0, 94, 5):
            skin.n(b, .55, 38, 94)
            skin.n(b+1.5, .4, 45, 70)
    elif name == 'heimweg':
        chords = 'dfcb gdaA bfcg dbca GDAe GbAD'
        # Hand-off: the piano leaves the end of the thought to the cello.
        harp = T(name, 46, -26, .23, .77)
        high = T(reply, 48, -26, -.27, .7)
        effects.update({harp: soft(3600, .77), high: soft(3100, .85)})
        phrase(keys, 0, [(62,1.5),(65,.5),(64,1),(57,1),(60,2),(65,2),(0,4),(0,4)], 78, 12)
        phrase(solo, 0, [(0,4),(0,3),(53,1),(55,1.5),(60,.5),(64,1),(60,1),(58,3),(0,1)], 72)
        phrase(keys, 4, [(67,1),(70,1),(74,2),(76,1),(74,3),(0,4),(0,4)], 72)
        phrase(solo, 4, [(55,3),(0,1),(50,3),(53,1),(52,1),(55,2),(60,1),(57,4)], 75)
        phrase(keys, 8, [(0,4),(0,3),(69,1),(72,1.5),(76,.5),(74,1),(67,1),(70,2),(67,2)], 76)
        phrase(solo, 8, [(58,1.5),(62,.5),(60,1),(53,1),(57,3),(53,1),(55,3),(52,1),(50,4)], 79)
        phrase(keys, 12, question, 73, 12)
        phrase(solo, 12, [(50,3),(53,1),(58,3),(57,1),(55,3),(52,1),(57,2),(0,2)], 73)
        phrase(keys, 16, [(71,1),(74,2),(79,1),(78,3),(74,1),(69,2),(74,2),(76,3),(0,1)], 73)
        phrase(solo, 16, [(55,1.5),(59,.5),(57,1),(50,1),(54,2),(57,2),(62,3),(61,1),(59,4)], 84)
        phrase(high, 16, [(67,4),(69,4),(64,4),(67,4)], 62)
        phrase(keys, 20, [(79,2),(74,2),(77,3),(74,1),(76,2),(69,2),(74,1),(0,3)], 66)
        phrase(solo, 20, [(55,3),(59,1),(58,3),(53,1),(52,2),(57,2),(54,3),(0,1)], 77)
        phrase(high, 20, [(71,4),(70,4),(69,3),(64,1),(62,3),(0,1)], 57)
        for i, chord in enumerate(chords.replace(' ', '')):
            root, (low, mid, top) = harmony[chord]
            for t, p in ((0,root+12),(.75,low),(1.5,mid),(2.5,top),(3.25,mid)):
                harp.n(4*i+t, .94, p, 67 if i<16 else 79)

    else:
        raise ValueError(f'Unknown score: {name}')

    roots = []
    for i, chord in enumerate(chords.replace(' ', '')):
        root, voices = harmony[chord]
        roots.append(root)
        b = i*4
        bass.n(b, 3.75, root, 58 if i<16 else 71)
        for p in voices:
            bed.n(b, 3.92, p, 57 if i<16 else 70)
        for track in (solo, bed):
            for beat in np.arange(0, 4, .25):
                track.cc(b+beat, 11, 89+29*np.sin(np.pi*beat/4))
    assert len(roots) == 24
    mix({name: .61, reply: .78}, effects, roots, (-27, -35 if name!='spur' else -31))


for piece in sys.argv[2:] or ['glas', 'spur', 'heimweg']:
    play(piece)
