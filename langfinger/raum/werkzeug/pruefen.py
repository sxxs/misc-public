"""Checks what can be checked without ears.  python3 pruefen.py [noten|klang]
noten: ranges, semitones that sound together, register of the themes.  klang: the finished MP3 files."""
import itertools, json, os, subprocess, sys
import numpy as np, partitur as P
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'musik'); SR = 44100; BAD = []
nm = lambda p: 'C Db D Eb E F Gb G Ab A Bb B'.split()[p % 12] + str(p // 12 - 1)
def bad(*a): BAD.append(a); print('  !!', *a)
def noten():
    ns = []
    for name, t in P.TR.items():
        ps = [e[2] for e in t['ev']]
        if min(ps) < t['rng'][0] or max(ps) > t['rng'][1]: bad('range', name, nm(min(ps)), nm(max(ps)))
        if any(e[0] < 0 or e[0] + e[1] > P.BEATS + 1 for e in t['ev']): bad('outside the loop', name)
        if t['bank'] != 128 and name not in ('clock', 'castanets', 'timpani'): ns += [(e[0], e[0] + e[1], e[2], name, t['stem']) for e in t['ev']]
        for p in set(ps):
            z = sorted((e[0], e[0] + e[1]) for e in t['ev'] if e[2] == p)
            if any(b[0] < a[1] - 1e-6 for a, b in zip(z, z[1:])): bad('note struck twice', name, nm(p), [round(b[0], 2) for a, b in zip(z, z[1:]) if b[0] < a[1] - 1e-6][:3])
    seen = {}
    for a, b in itertools.combinations(ns, 2):
        lo, hi = max(a[0], b[0]), min(a[1], b[1])
        if hi - lo < .15 or abs(a[2] - b[2]) % 12 not in (1, 11): continue
        strong = any(lo - .01 <= x < hi - .05 for x in range(int(lo), int(hi) + 2)); x, y = sorted((a, b), key=lambda v: v[2])
        k = (int(lo // 4) + 1, round(lo % 4, 2), nm(x[2]), nm(y[2])); seen.setdefault((strong, k), set()).add(f'{x[3]}/{y[3]}')
    for (s, k), v in sorted(seen.items(), key=lambda z: (not z[0][0], z[0][1])): print('  strong beat' if s else '  weak beat  ', 'bar %d beat %s: %s + %s' % k, '|', ', '.join(sorted(v)))
    print('semitones on strong beats:', sum(s for s, _ in seen), ' on weak beats:', sum(not s for s, _ in seen))
    g, h = [e[2] for e in P.GRAF], [e[2] for e in P.GEIST]; print('Count', nm(min(g)), nm(max(g)), 'ghost', nm(min(h)), nm(max(h)), 'sounding: Count %.0f %%, ghost %.0f %%' % (100 * sum(e[1] for e in P.GRAF) / P.BEATS, 100 * sum(e[1] for e in P.GEIST) / P.BEATS))
    if min(h) <= max(g): bad('registers overlap')
def load(f):                                      # decoded with its own channels; mono plays on both sides at full level, as in Web Audio
    f = os.path.join(D, f + '.mp3'); c = int(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=channels', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip() or 0)
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, c).astype(float); return np.repeat(x, 2, 1) if c == 1 else x
def klang():
    import pyloudnorm; lu = lambda x: pyloudnorm.Meter(SR).integrated_loudness(x); db = lambda v: 20 * np.log10(v + 1e-12); J = json.load(open(os.path.join(D, 'dauer.json'))); n = round(J['loop'] * SR); a = round(J['start'] * SR); S = {}
    for k in ('bett', 'graf', 'geist', 'voll'):
        x = load(k); 
        if len(x) < a + n + 100: bad('too short', k)
        L = x[a:a + n]; S[k] = L; j = np.abs(L[0] - L[-1]).max(); typ = np.percentile(np.abs(np.diff(L, axis=0)).max(1), 99)
        w = 2048; loop = np.vstack([L, L[:w]]); sp = lambda i: np.log10(np.abs(np.fft.rfft(loop[i:i + w].mean(1) * np.hanning(w)))[:700] + 1e-3)
        two = np.vstack([L, L]); sp2 = lambda i: np.log10(np.abs(np.fft.rfft(two[i:i + w].mean(1) * np.hanning(w)))[:700] + 1e-3)
        seam = np.abs(sp2(n - w // 2) - sp2(n - w // 2 - 512)).mean(); other = np.percentile([np.abs(sp2(i) - sp2(i - 512)).mean() for i in range(w, n - w, 6007)], 95)
        same = db(np.sqrt(((x[a + n:a + n + 2000] - x[a:a + 2000]) ** 2).mean()) / np.sqrt((L ** 2).mean()))
        F = np.fft.rfftfreq(n, 1 / SR); W = np.abs(np.fft.rfft(L.mean(1))) ** 2; b = [100 * W[(F >= u) & (F < v)].sum() / W.sum() for u, v in ((0, 120), (120, 300), (300, 1000), (1000, 3000), (3000, 16000))]
        print(f'{k:6s} samples {len(x)}  {lu(L):.1f} LUFS  peak {db(np.abs(L).max()):.1f}  seam jump {j:.4f} (99 % of all steps < {typ:.4f})  spectral step {seam:.2f} (95 % < {other:.2f})  overlap differs {same:.0f} dB  <120/300/1k/3k/>3k Hz: ' + '/'.join('%.0f' % v for v in b))
        if j > 2 * typ or seam > 1.3 * other: bad('seam', k)
        bar = n // P.BARS; print('       per bar dB', ' '.join('%.0f' % db(np.sqrt((L[i * bar:(i + 1) * bar] ** 2).mean())) for i in range(P.BARS)))
    for r in range(1, 5):
        for c in itertools.combinations(S, r):
            pk = db(np.abs(sum(S[k] for k in c)).max()); print('  %-24s peak %.2f dBFS  %.1f LUFS' % ('+'.join(c), pk, lu(sum(S[k] for k in c))))
            if pk > -1: bad('too loud', c, pk)
    for k in ('beute', 'sieg', 'erwischt', 'vorschau'):
        x = load(k); print(f'{k:9s} {len(x) / SR:.2f} s  {lu(np.vstack([x] * 4)):.1f} LUFS  peak {db(np.abs(x).max()):.1f}')
        if db(np.abs(x).max()) > -1: bad('too loud', k)
    # is the hook on top of the big layer? energy at the partials of the hook compared with the rest of the spectrum
    f = lambda p: 440 * 2 ** ((p - 69) / 12); V = S['voll'].mean(1); q = 60 / P.BPM * SR
    for name, ev, up in (('hook in voll', P.COUNT, 12), ('Count in the sum', P.COUNT, 0)):
        x = V if name == 'hook in voll' else sum(S.values()).mean(1); out = []
        for b, d, p, v in [e for e in ev if e[1] >= .4]:
            i = int((b + 64) * q); y = x[i:i + int(d * q)]; W = np.abs(np.fft.rfft(y * np.hanning(len(y)), 65536)) ** 2; F = np.fft.rfftfreq(65536, 1 / SR); m = (F > 200) & (F < 5000); z = np.zeros(len(F), bool)
            for h in range(1, 17): z |= np.abs(F - h * f(p + up)) < 9 + h * .012 * f(p + up)
            out.append(100 * W[m & z].sum() / W[m].sum())
        print(name, 'bars 17-24: share of the energy 200-5000 Hz on its partials, per note %:', ' '.join('%.0f' % o for o in out))
    s = sum(os.path.getsize(os.path.join(D, f)) for f in os.listdir(D)); print('all files %.2f MB' % (s / 1e6), {f: os.path.getsize(os.path.join(D, f)) // 1000 for f in sorted(os.listdir(D))})
if __name__ == '__main__':
    for a in sys.argv[1:] or ['noten', 'klang']: globals()[a]()
    print('PROBLEMS: %d' % len(BAD)); sys.exit(bool(BAD))
