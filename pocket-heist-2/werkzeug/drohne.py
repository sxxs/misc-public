"""The player's drone from sixteen sides: python drohne.py <work folder> [samples] [frames, for a test 1,5] [zwei | leer | haengt]
zwei: the second drone, one ear is bent and bare rusty metal, writes ../art/zwei<0-15>.webp. leer: the same with dark eyes, as it hangs on
the hook (../art/leer<number>.webp, only the frames asked for). haengt: that drone without any tension, as she hangs on the crane: nose down, legs
and ears limp, a ring on her back for the hook (../art/haengt<number>.webp, only 14 is used; the crane itself comes from spuren.py).
Needs bpy (Blender as a Python package), numpy, Pillow. A rebuild of the first model, of which only one picture was left.
Writes ../art/hero<0-15>.webp with the camera of the other models (see tore.py). 0 faces the camera, 4 looks left, 8 away.
"""
import bpy, math, os, sys
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [32])[2]); WELCHE = [int(i) for i in sys.argv[3].split(',')] if len(sys.argv) > 3 and sys.argv[3] != 'alle' else range(16)
WER = sys.argv[4] if len(sys.argv) > 4 else 'hero'
ART = os.path.dirname(os.path.abspath(__file__)) + '/../art/'; os.makedirs(W, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = bpy.data.objects.new('r', None); sc.collection.objects.link(root)
def mat(col, metal, rough, glow=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    return m
WEISS = mat((.62, .66, .69), .05, .34); SCHWARZ = mat((.006, .01, .014), .1, .22); GRAU = mat((.03, .045, .055), .5, .4); OCKER = mat((.62, .26, .03), 0, .5); AUGE = mat((.3, .88, 1), 0, .4, 1.9); LAMPE = mat((.12, .62, .85), 0, .4, 1.3); ROST = mat((.60, .165, .022), .35, .5)
SCHLAFF = WER == 'haengt'; BEINE = []
if WER == 'leer' or SCHLAFF: AUGE = mat((.02, .035, .045), .1, .3); LAMPE = mat((.03, .05, .06), .1, .4)
def rund(p, r, m, e=.72, rot=(0, 0, 0), nur=None): # a ball on its way to becoming a box
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1); o = bpy.context.object; f = lambda v: math.copysign(abs(v) ** e, v)
    for v in o.data.vertices: v.co = Vector((f(v.co.x) * r[0], f(v.co.y) * r[1], f(v.co.z) * r[2]))
    if nur: # a patch of the shell only
        import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if not nur(v.co)], context='VERTS'); b.to_mesh(o.data); b.free()
    for q in o.data.polygons: q.use_smooth = True
    o.location = p; o.rotation_euler = rot; o.data.materials.append(m); o.parent = root; return o
def rad(p, r, d, m):
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=r, depth=d, location=p, rotation=(0, math.pi / 2, 0)); o = bpy.context.object; o.data.materials.append(m); o.parent = root; b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 3
# it looks along -y
K = (0, 0, .47); R = (.33, .295, .26); rund(K, R, WEISS)
schale = [1.012 * r for r in R]; rund(K, schale, OCKER, nur=lambda c: abs(c.x) < .044 and -.2 < c.y < .06 and c.z > 0); rund(K, [1.02 * r for r in R], GRAU, nur=lambda c: abs(c.x) < .045 and -.01 < c.y < .025 and c.z > 0)
rund((0, -.215, .435), (.285, .125, .185), SCHWARZ, .62, (.1, 0, 0))
for s in (-1, 1):
    rund((s * .092, -.333, .432), (.031, .018, .063), AUGE, .5, (.1, 0, 0))
    if SCHLAFF: # both ears have fallen over, the rusty one lies on the shell
        if s > 0: rund((.215, -.01, .725), (.047, .05, .062), ROST, .8, (.5, .5, 0)); rund((.30, -.07, .735), (.046, .05, .078), ROST, .8, (.7, 2.1, 0)); rund((.312, -.105, .725), (.034, .030, .060), SCHWARZ, .8, (.7, 2.1, 0))
        else: rund((-.292, .0, .655), (.047, .05, .105), WEISS, .8, (0, -2.35, 0)); rund((-.300, -.043, .650), (.036, .032, .085), SCHWARZ, .8, (0, -2.35, 0))
    elif WER != 'hero' and s > 0: # kinked half way up, the upper half hangs outwards
        rund((.195, .02, .735), (.047, .05, .062), ROST, .8, (0, .2, 0)); rund((.262, .02, .786), (.046, .05, .072), ROST, .8, (0, 1.95, 0)); rund((.268, -.02, .776), (.034, .032, .056), SCHWARZ, .8, (0, 1.95, 0))
    else: rund((s * .195, .02, .765), (.047, .05, .098), WEISS, .8, (0, s * .2, 0)); rund((s * .194, -.022, .755), (.036, .032, .082), SCHWARZ, .8, (0, s * .2, 0))
    rad((s * .315, .02, .45), .095, .07, SCHWARZ); rad((s * .345, .02, .45), .07, .03, GRAU); rad((s * .357, .02, .45), .044, .02, LAMPE)
    if SCHLAFF: # the legs have slipped out of their joints and dangle, straight down whatever the body does
        e = bpy.data.objects.new('e', None); sc.collection.objects.link(e); e.location = (s * .262, 0, .27); e.parent = root; BEINE.append(e)
        for o in (rund((0, 0, -.08), (.032, .032, .10), GRAU, .8), rund((0, -.01, -.215), (.07, .078, .092), WEISS, .8, (.3, s * .1, 0)), rund((0, .005, -.265), (.063, .07, .062), SCHWARZ, .8, (.3, s * .1, 0))): o.parent = e
        continue
    rund((s * .285, -.03, .245), (.07, .078, .092), WEISS, .8); rund((s * .285, -.035, .195), (.063, .07, .062), SCHWARZ, .8)
rund((0, 0, .205), (.205, .195, .075), SCHWARZ, .75); rund((0, .285, .45), (.12, .025, .1), SCHWARZ, .6) # behind: a fan with one warm lamp above, nothing that could be taken for a face
for i in range(4): rund((0, .305, .395 + i * .032), (.09, .01, .007), GRAU, .5)
rund((0, .29, .575), (.05, .02, .01), OCKER, .5)
if SCHLAFF: # the ring the hook goes through
    rund((0, .03, .722), (.10, .085, .022), GRAU, .6)
    STAHL = mat((.45, .50, .53), .8, .34); bpy.ops.mesh.primitive_torus_add(location=(0, .03, .80), major_radius=.072, minor_radius=.020, rotation=(math.pi / 2, 0, math.pi / 4)); o = bpy.context.object; o.data.materials.append(STAHL); o.parent = root; [setattr(q, 'use_smooth', True) for q in o.data.polygons]
def licht(p, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
licht((-1.5, 1, 4.5), 150, 1.6, (.85, .95, 1)); licht((4, -1, 2.4), 70, 1.6, (.8, .92, 1)); licht((1, -4, 2.4), 80, 1.6, (1, .95, .9))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .09, .11, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.4; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30); ziel = Vector((0, 0, .36))
o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
from PIL import Image
for i in WELCHE:
    root.rotation_euler.z = math.radians(45 - 22.5 * i)
    if SCHLAFF: # tilted about the ring
        from mathutils import Matrix; P = Matrix.Translation((0, 0, .82)); D = Matrix.Rotation(math.radians(45 - 22.5 * i), 4, 'Z'); N = Matrix.Rotation(math.radians(25), 4, 'X') @ Matrix.Rotation(math.radians(15), 4, 'Y'); root.matrix_world = P @ D @ N @ P.inverted()
        for e in BEINE: e.rotation_euler = N.inverted().to_euler()
    sc.render.filepath = f'{W}/{WER}{i}.png'; bpy.ops.render.render(write_still=True)
    if len(WELCHE) == 16 or len(sys.argv) > 4: Image.open(f'{W}/{WER}{i}.png').convert('RGBA').save(f'{ART}{WER}{i}.webp', quality=90, method=6)
