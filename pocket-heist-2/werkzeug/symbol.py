"""The face of the player's drone as the symbol of the game: python symbol.py <work folder> [samples]
Needs what drohne.py needs, whose model it takes. Writes ../art/icon-512.png and icon-180.png. (The small ../logo.svg is drawn by hand after it.)
"""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); W = sys.argv[1]; N = int((sys.argv + [48])[2]); sys.argv = [H + '/drohne.py', W]
exec(open(H + '/drohne.py').read().split("cam = bpy.data")[0].replace('__file__', 'sys.argv[0]'))
from PIL import Image, ImageFilter
import numpy as np
licht((-2.5, -3, 1.6), 60, 1.2, (.75, .93, 1))
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 1.02; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o
ziel = Vector((0, 0, .492)); e = math.radians(9); o.location = ziel + 9 * Vector((0, -math.cos(e), math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = N; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 1024; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
sc.render.filepath = W + '/symbol.png'; bpy.ops.render.render(write_still=True)
k = Image.open(W + '/symbol.png').convert('RGBA'); y, x = np.mgrid[0:1024, 0:1024] / 1023; d = np.clip(1 - np.hypot(x - .5, y - .47) / .72, 0, 1)[..., None] ** 1.3
b = Image.fromarray((np.array([4, 16, 25]) * (1 - d) + np.array([38, 122, 146]) * d).astype(np.uint8)).convert('RGBA')
schein = Image.new('RGBA', b.size, (90, 215, 245, 0)); schein.putalpha(k.getchannel('A').filter(ImageFilter.GaussianBlur(46)).point(lambda v: v * .55)); b.alpha_composite(schein); b.alpha_composite(k)
r = np.array(k).astype(float); auge = ((r[..., 2] > 200) & (r[..., 0] < r[..., 2] - 25) & (y > .45) & (y < .7) & (abs(x - .5) < .2)) * 255 # the eyes shine a little
g = Image.new('RGBA', b.size, (120, 235, 255, 0)); g.putalpha(Image.fromarray(auge.astype(np.uint8)).filter(ImageFilter.GaussianBlur(20)).point(lambda v: v * .5)); b.alpha_composite(g)
for n in (512, 180): b.convert('RGB').resize((n, n), Image.LANCZOS).save(f'{H}/../art/icon-{n}.png', optimize=True)
