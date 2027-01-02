"""Additional views of the original models. No changes to the stills or the film.
blender -b -P werkzeug/posen.py -- <work folder> [samples] [hero zwei rund modul modulauf modulhoch]
python3 werkzeug/posen.py <work folder>  # Pillow, assemble the WebP sheets
"""
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODELS = ['hero', 'rund', 'zwei', 'modul', 'modulauf', 'modulhoch']

# Spotted. It has to read at the size of a phone, where she is 40 pixels high: the outline changes (ears spread, head thrown back),
# and the eyes are big and round instead of upright bars. tilt: how far outwards, in degrees.
SCARE = {'pitch': -11, 'eye': (1.75, 1.3), 'tilt': 32}


def poses(name):
    if name == 'rund':
        for i in range(48):
            if i % 3:
                yield i * 7.5, 0, 1
        return
    for i in (range(3, 13) if name == 'modulauf' else range(16)):
        yield (i + .5) * 22.5, 0, 1
    if name in ('hero', 'zwei'):
        for i in (2, 6, 10, 14):
            for pitch in (-6, -3, 3, 6, 8):
                yield i * 22.5, pitch, 1
        for i in range(-3, 4):
            for eyes in (.5, .15):
                yield i * 22.5, 0, eyes
        for i in range(-3, 4):
            yield i * 22.5, 0, 1, 'listen' # one ear turns to listen
        for i in range(16): # spotted: from every side, she mostly flees with her back to the light
            yield i * 22.5, SCARE['pitch'], SCARE['eye'][1], 'alert'


def render(folder, name, samples):
    import bpy
    from math import radians
    from mathutils import Matrix

    player = name in ('hero', 'zwei')
    source = HERE / ('drohne.py' if player else 'wachen.py')
    sys.argv = [str(source), str(folder)] + ([samples, 'alle', name] if player else [name, samples])
    # Stop before the original render loop, just as symbol.py reuses the same model.
    scene = {'__file__': str(source)}
    code = source.read_text().split('from PIL import Image')[0]
    # At sprite scale 112 meridians already give sub-pixel curvature.
    code = code.replace('segments=256, ring_count=128', 'segments=112, ring_count=56')
    exec(compile(code, str(source), 'exec'), scene)
    sc, root = scene['sc'], scene['root']
    # Resolution, light and denoising stay those of the stills: grain that comes and goes flickers while a guard turns.
    sc.render.use_persistent_data = True
    pivot = Matrix.Translation((0, 0, .465))
    eyes = [o for o in root.children if player and o.active_material == scene['AUGE']]
    # Hinge at the base, matching Drohne.ohr in vorspann.py. Never straighten
    # the broken ear of the second drone. The white shell and stripe stay put.
    bpy.context.view_layer.update()
    ears = [(o, o.matrix_local.copy()) for o in root.children if player
            and abs(o.location.x) > .18 and o.location.z > .74 and (name == 'hero' or o.location.x < 0)]
    for i, (angle, pitch, opening, *gesture) in enumerate(poses(name)):
        path = folder / f'{name}_{i}.png'
        if path.exists():
            continue
        for eye in eyes:
            eye.scale = (SCARE['eye'][0] if gesture == ['alert'] else 1, 1, opening)
        for ear, home in ears:
            side = 1 if home.translation.x > 0 else -1
            base = Matrix.Translation((side * .178, .02, .675))
            tilt = side * SCARE['tilt'] if gesture == ['alert'] else -24 if gesture and side < 0 else 0
            ear.matrix_local = base @ Matrix.Rotation(radians(tilt), 4, 'Y') @ base.inverted() @ home
        root.matrix_world = (Matrix.Rotation(radians(45 - angle), 4, 'Z') @ pivot
                             @ Matrix.Rotation(radians(pitch), 4, 'X') @ pivot.inverted())
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)


def sheet(folder, name):
    from PIL import Image
    # Keep a transparent gutter for filtering. Original centre, same camera as the stills.
    count = 48 if name == 'tor' else len(list(poses(name)))
    tile = 264 if name == 'tor' else 184
    edge = (320 - tile) // 2
    out = Image.new('RGBA', (tile * 8, tile * ((count + 7) // 8)))
    for i in range(count):
        with Image.open(folder / f'{name}_{i}.png') as src:
            im = src.convert('RGBA').resize((320, 320), Image.Resampling.LANCZOS)
        assert all(edge + 1 <= v <= 319 - edge for v in im.getbbox()), (name, i, im.getbbox())
        out.paste(im.crop((edge, edge, 320 - edge, 320 - edge)), (i % 8 * tile, i // 8 * tile))
    out.save(HERE.parent / 'art' / f'pose{name}.webp', quality=86, method=6)


if __name__ == '__main__':
    if '--' in sys.argv:
        folder, *options = sys.argv[sys.argv.index('--') + 1:]
        for name in options[1:] or MODELS:
            render(Path(folder).resolve(), name, options[0] if options else '48')
    else:
        for name in sys.argv[2:] or MODELS:
            sheet(Path(sys.argv[1]), name)
