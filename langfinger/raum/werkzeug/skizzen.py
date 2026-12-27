"""Hook candidates for the Count and why number 1 won.  python3 skizzen.py
Every sketch is [(beat, midi)]. The measurable criteria are counted, the comments are judgement.
The comparison with known tunes only covers the openings listed below (intervals written down from memory)."""
SKETCHES = {
 '1 Langer Arm': ([(0, 50), (1.5, 58), (2.5, 57), (3, 53), (4, 50)],
   'WINNER. Low step, the arm reaches up a sixth, comes back with the loot. Fits "Graf Langfinger kommt". The reach can grow (sixth, seventh, octave).'),
 '2 Schleichstufen': ([(0, 57), (.5, 58), (1, 59), (1.5, 60), (2.5, 62), (3, 57)], 'Chromatic creeping: every cartoon sneak and the Pink Panther live here. Out.'),
 '3 Spazierstock': ([(0, 50), (.75, 53), (1, 57), (2, 56), (2.5, 57), (3, 57)], 'Struts well, but the minor triad climbing in even steps is Mountain King country. Out.'),
 '4 Verbeugung': ([(0, 57), (.5, 57), (1, 62), (2.5, 61), (3, 58), (4, 57)], 'Fine klezmer colour, but the augmented second is hard to sing for a child and sounds borrowed.'),
 '5 Tangoschritt': ([(0, 62), (.5, 61), (1, 62), (2.5, 57), (3, 53)], 'Good rhythm, but any tango in a hat; no interval to remember.'),
 '6 Tritonus': ([(0, 53), (.5, 50), (1.5, 53), (2, 50), (3, 56), (4, 55)], 'Sticks quickly, but more villain than vain gentleman, and spy films own the sound.'),
 '7 Doppelsprung': ([(0, 50), (.5, 57), (1.5, 63), (2.5, 62)], 'Most striking contour, but two leaps in a row up to the flat ninth: nobody sings that back.'),
}
KNOWN = {'Pink Panther': [1, 2, 1], 'Mountain King': [2, 1, 2, 2, -3, 3], 'Addams Family': [5, 4, -4, 5], 'Hedwig': [5, 3, -1, -2, 7, -2], 'Godfather': [5, 3, -1, -2, 3, -3],
 'Go Down Moses': [8, 0, -1, -1, 1, 1], 'Love Story': [-9, 0, 9, 0], 'Nature Boy': [8, -1, -2, -4, -3], 'Black Orpheus': [8, -1, -2, 0], 'Tristan': [8, -1, -1], 'Habanera': [-1, -1, 0, 0, -1],
 'Fuer Elise': [-1, 1, -1, 1, -5], 'James Bond': [2, 0, 0, 0, -2], 'Imperial March': [0, 0, -4, 7, -3], "Hernando's Hideaway": [0, 1, 0, -1], 'Funeral March of a Marionette': [0, -1, 0, 1], 'Danse Macabre': [-1, 1, -3, 1]}
def dist(a, b):                                   # edit distance on intervals, cost grows with the difference
    D = [[i + j if not i * j else 0 for j in range(len(b) + 1)] for i in range(len(a) + 1)]
    for i in range(1, len(a) + 1):
        for j in range(1, len(b) + 1): D[i][j] = min(D[i-1][j] + 1, D[i][j-1] + 1, D[i-1][j-1] + min(1, abs(a[i-1] - b[j-1]) / 3))
    return D[-1][-1] / max(len(a), len(b))
if __name__ == '__main__':
    for name, (ev, why) in SKETCHES.items():
        p = [m for _, m in ev]; iv = [y - x for x, y in zip(p, p[1:])]; on = [b for b, _ in ev]; gaps = [y - x for x, y in zip(on, on[1:])]
        near = sorted((round(dist(iv, k[:len(iv)]), 2), n) for n, k in KNOWN.items())[:2]
        print(f'{name}: {len(p)} notes, range {max(p) - min(p)}, leaps>4: {sum(abs(i) > 4 for i in iv)}, off-beat attacks {sum(b % 1 != 0 for b in on)}, different note lengths {len(set(gaps))}, nearest {near}\n    {why}')
