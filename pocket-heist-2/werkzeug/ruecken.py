"""The open back of a guard from eleven sides: python ruecken.py <work folder> [samples] [frames, for a test 6,8]
Needs bpy, Pillow. Writes ../art/rueck<3-13>.webp, laid over ../art/bot<3-13>.webp (same camera, see drohne.py). 8 shows the back.
The body itself is only a stand-in that hides what is behind it; the cores are drawn by view.js at the places of the three rings.
"""
import bpy, math, os, sys
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [48])[2]); WELCHE = [int(i) for i in sys.argv[3].split(',')] if len(sys.argv) > 3 else range(3, 14)
ART = os.path.dirname(os.path.abspath(__file__)) + '/../art/'; os.makedirs(W, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = bpy.data.objects.new('r', None); sc.collection.objects.link(root)
def mat(col, metal, rough, glow=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    return m
WEISS = mat((.62, .66, .69), .05, .34); SCHWARZ = mat((.004, .007, .01), .1, .5); GRAU = mat((.05, .07, .085), .6, .4); STAHL = mat((.45, .52, .56), .8, .3); OCKER = mat((.62, .26, .03), 0, .5)
def fertig(o, m): o.data.materials.append(m); o.parent = root; return o
def kasten(p, s, m, rot=(0, 0, 0), r=.014):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False)
    b = o.modifiers.new('b', 'BEVEL'); b.width = r; b.segments = 4; return fertig(o, m)
def huelle(p, r, e): # hides, is not seen
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1); o = bpy.context.object; f = lambda v: math.copysign(abs(v) ** e, v)
    for v in o.data.vertices: v.co = Vector((f(v.co.x) * r[0], f(v.co.y) * r[1], f(v.co.z) * r[2]))
    o.location = p; o.is_holdout = True; o.parent = root
huelle((0, 0, .455), (.315, .285, .275), .7); huelle((-.43, 0, .42), (.085, .11, .14), .7); huelle((.43, 0, .42), (.085, .11, .14), .7)
Z = .465; Y = .335 # the middle of the opening, its outer face. It looks along +y
B, H, D = .262, .165, .021 # half width, half height, strength of the frame
kasten((0, Y - .06, Z), (2 * B, .02, 2 * H), SCHWARZ)
for s in (-1, 1):
    kasten((0, Y - .045, Z + s * H), (2 * B + 2 * D, .1, 2 * D), GRAU); kasten((s * B, Y - .045, Z), (2 * D, .1, 2 * H), GRAU)
    kasten((s * .086, Y - .035, Z), (.012, .05, 2 * H), GRAU, r=.004)
    kasten((s * (B - .03), Y + .008, Z + H), (.05, .006, .018), OCKER, r=.002)
    kasten((s * .15, Y + .012, Z - H - .012), (.05, .035, .035), STAHL, r=.01)
for i in (-1, 0, 1):
    for z in (-.118, .118): # clamps above and below each core
        bpy.ops.mesh.primitive_torus_add(location=(i * .172, Y - .02, Z + z), major_radius=.046, minor_radius=.011, major_segments=40, minor_segments=12); fertig(bpy.context.object, STAHL)
t = math.radians(28); l = .17; m = Vector((0, Y + .02 + math.sin(t) * l / 2, Z - H - .02 - math.cos(t) * l / 2)) # the lid hangs down, open
kasten(m, (2 * B, .026, l), WEISS, (t, 0, 0), .012); n = Vector((0, math.cos(t), math.sin(t)))
kasten(m + n * .013, (2 * B - .07, .008, l - .07), GRAU, (t, 0, 0), .004)
def licht(p, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
licht((-1.5, 1, 4.5), 150, 1.6, (.85, .95, 1)); licht((4, -1, 2.4), 70, 1.6, (.8, .92, 1)); licht((1, -4, 2.4), 80, 1.6, (1, .95, .9))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .09, .11, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.4; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30); ziel = Vector((0, 0, .36))
o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
from PIL import Image
for i in WELCHE:
    root.rotation_euler.z = math.radians(45 - 22.5 * i); sc.render.filepath = f'{W}/rueck{i}.png'; bpy.ops.render.render(write_still=True)
    if len(WELCHE) == 11: Image.open(f'{W}/rueck{i}.png').convert('RGBA').save(f'{ART}rueck{i}.webp', quality=90, method=6)
