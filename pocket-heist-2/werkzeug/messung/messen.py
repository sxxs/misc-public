"""How long does one picture of the films take on this computer? Renders the test picture on the graphics unit.

/Applications/Blender.app/Contents/MacOS/Blender -b messung.blend -P messen.py

Writes bild-*.png and ergebnis.txt next to this file. Needs Blender 5.3 or newer."""
import bpy, os, platform, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
PICTURES = 5000  # all films together, 12 pictures a second
QUICK = 'kurz' in sys.argv  # tiny pictures, only to see whether the script runs
lines = []


def say(text):
    print('>>> ' + text, flush=True)
    lines.append(text)


sc = bpy.context.scene
prefs = bpy.context.preferences.addons['cycles'].preferences
device = 'CPU'
for kind in ('METAL', 'OPTIX', 'CUDA', 'HIP'):
    try:
        prefs.compute_device_type = kind
    except TypeError:
        continue  # not offered on this system
    prefs.refresh_devices()
    if any(d.type == kind for d in prefs.devices):
        for d in prefs.devices:
            d.use = d.type == kind
        device = kind
        break
sc.cycles.device = 'CPU' if device == 'CPU' else 'GPU'
sc.cycles.denoising_use_gpu = device != 'CPU'
sc.render.threads_mode = 'AUTO'

names = ', '.join(d.name for d in prefs.devices if d.use) if device != 'CPU' else platform.processor() or 'CPU'
say(f'Blender {bpy.app.version_string}, {platform.platform()}')
say(f'Gerechnet mit: {device} ({names})')
if device == 'CPU':
    say('Achtung: keine Grafikeinheit gefunden, das Ergebnis gilt nur fuer den Prozessor.')


def picture(name, width, samples):
    if QUICK:
        width, samples = 160, 2
    sc.render.resolution_x, sc.render.resolution_y = width, width * 9 // 16
    sc.render.resolution_percentage = 100
    sc.cycles.samples = samples
    sc.render.filepath = os.path.join(HERE, f'bild-{name}.png')
    t = time.time()
    bpy.ops.render.render(write_still=True)
    return time.time() - t


say(f'Vorlauf (zaehlt nicht, hier wird einmalig eingerichtet): {picture("vorlauf", 320, 4):.1f} s')
for name, width, samples in (('1600', 1600, 40), ('1280', 1280, 40)):
    # from the second picture on the scene is kept in memory; in the films things move, so the truth lies between the two
    sc.render.use_persistent_data = False
    fresh = picture(name, width, samples)
    sc.render.use_persistent_data = True
    picture(name, width, samples)
    kept = picture(name, width, samples)
    say(f'{width} Punkte breit: {fresh:.1f} s je Bild, Szene schon geladen {kept:.1f} s. '
        f'Alle Filme ({PICTURES} Bilder): {kept * PICTURES / 3600:.0f} bis {fresh * PICTURES / 3600:.0f} Stunden')
say('Zum Vergleich: der Rechner in der Cloud brauchte fuer 1600 Punkte 185 s.')
with open(os.path.join(HERE, 'ergebnis.txt'), 'w', encoding='utf-8') as f:
    f.write('\n'.join(lines) + '\n')
