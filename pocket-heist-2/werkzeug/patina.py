"""Haze, dust, dirt and grain over the rendered pictures of the intro film, so that it looks like the
painted backdrop of the game (art/shaft.webp). Works on finished pictures, nothing is rendered again.
python patina.py <pictures> <output> [numbers, e.g. 0,120,443]     needs numpy, scipy, Pillow"""
import sys, glob, os
from multiprocessing import Pool
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as blur, zoom
W, H, FPS = 640, 360, 12
# haze, floating dust, dirt on the lens, how fast the haze drifts (space has hardly any, the hall is full of it)
SHOT = {'1': (.26, .35, .5, 5), '2': (.75, 1, .6, 7), '3': (.62, 1.1, .7, 9), '4': (.42, .7, .8, 6), '5': (.5, .8, .9, 8), '6': (.6, .7, .5, 7)}
def clouds(seed, w, h, first=3, detail=5, squash=1.8):
    r = np.random.default_rng(seed); out = np.zeros((h, w)); a = 1
    for k in range(detail):
        n = first * 2 ** k; g = r.random((int(n * h / w * squash) + 3, n + 3))
        g = zoom(g, (h / (g.shape[0] - 2), w / (g.shape[1] - 2)), order=3)[:h, :w]; out += a * g; a *= .55
    out -= out.min(); return out / out.max()
FAR, NEAR = clouds(4, 1500, H), clouds(9, 1500, H, 2, 6, 1.4)
DIRT = np.clip(clouds(21, W, H, 5, 6, 1) * 1.9 - .95, 0, 1) ** 1.4
r = np.random.default_rng(12); SPOTS = np.zeros((H, W))
yy, xx = np.mgrid[:H, :W]
for _ in range(46):
    x, y, s = r.random() * W, r.random() * H, 1.5 + r.random() ** 3 * 13; d = np.hypot(xx - x, yy - y)
    SPOTS += (.25 + .5 * r.random()) * np.clip((s - d) / 1.6, 0, 1) * (.55 + .45 * np.clip(d / s, 0, 1) ** 3)
SPOTS = blur(np.clip(SPOTS, 0, 1), .8)
MOTES = [(r.random() * W, r.random() * H, .7 + r.random() ** 4 * 5.5, r.normal() * 6, -2 - r.random() * 7, r.random() * 7) for _ in range(70)]
EDGE = np.clip(1.14 - .62 * (((xx / W - .5) / .62) ** 2 + ((yy / H - .5) / .66) ** 2), .45, 1)[..., None]
def picture(job):
    i, f, to = job; haze, dust, dirt, speed = SHOT[os.path.basename(os.path.dirname(f))[0]]; t = i / FPS
    p = (np.asarray(Image.open(f).convert('RGB').resize((W, H))) / 255.) ** 2.2
    glow = np.stack([blur(p[..., c], 26) for c in range(3)], -1); lamp = glow.max(-1, keepdims=True)
    def drift(n, v): # moves less than a pixel in a picture, so it has to be read between pixels
        x = 60 + t * v; a = int(x); q = x - a; return n[:, a:a + W] * (1 - q) + n[:, a + 1:a + 1 + W] * q
    fog = np.clip((.55 * drift(FAR, speed) + .55 * drift(NEAR, speed * 2.1) - .34) * 2.3, 0, 1) ** 1.5 * (.6 + .7 * yy / H)
    a = np.clip(haze * fog * 1.05, 0, .72)[..., None] # haze takes contrast away and is lit by whatever shines near it
    p = p * (1 - a) + a * (np.array([.009, .044, .064]) + glow * 1.1)
    p += glow * .1 * haze
    m = np.zeros((H, W))
    for x, y, s, vx, vy, k in MOTES[:int(62 * dust)]:
        x = (x + vx * t + np.sin(t * .7 + k) * 5) % (W + 30) - 15; y = (y + vy * t) % (H + 30) - 15; u = int(s + 3)
        x0, x1, y0, y1 = max(0, int(x) - u), min(W, int(x) + u + 2), max(0, int(y) - u), min(H, int(y) + u + 2)
        if x0 < x1 and y0 < y1: m[y0:y1, x0:x1] += np.clip(s - np.hypot(xx[y0:y1, x0:x1] - x, yy[y0:y1, x0:x1] - y) + .5, 0, 1) * (.7 / (1 + s * .75)) * (.7 + .3 * np.sin(t * 2 + k * 3))
    p += m[..., None] * (lamp * 1.1 + .02) * np.array([.8, 1, 1.02])
    p *= 1 - (.3 * dirt * DIRT)[..., None]
    p += (SPOTS * dirt)[..., None] * glow * .3
    p = np.clip(p * EDGE, 0, 1) ** (1 / 2.2); l = p.mean(-1, keepdims=True)
    p = l + (p - l) * .9; p = p * np.array([.95, .96, .975]) + np.array([.006, .022, .031]) # faded: black is petrol, as in the backdrop
    g = np.random.default_rng(i); n = blur(g.normal(size=(H, W)), .55) * 1.7 + blur(g.normal(size=(H, W)), 1.3) * 1.3
    c = np.stack([blur(g.normal(size=(H, W)), .8) for _ in range(3)], -1)
    p += (n[..., None] * .0125 + c * .01) * (.55 + 1.1 * np.sqrt(np.clip(l, 0, 1)) * (1.25 - l))
    Image.fromarray((np.clip(p, 0, 1) * 255 + .5).astype('uint8')).save(f'{to}/{i:04}.png')
if __name__ == '__main__':
    src, to = sys.argv[1:3]; os.makedirs(to, exist_ok=True)
    F = sorted(f for f in glob.glob(src + '/*/0*.png')); want = [int(n) for n in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(len(F))
    with Pool(3) as pool: pool.map(picture, [(i, F[i], to) for i in want], chunksize=4)
