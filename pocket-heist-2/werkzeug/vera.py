"""Vera's picture: python vera.py <work folder> [frames] [samples] [posen]
Needs bpy (Blender as a Python package), numpy, Pillow. A few minutes on a CPU.

She is no drone but the machine that sends them: a dark, heavy camera head on a neck of cables, one large amber optic,
two small sensors beside it, a slot of lights that speaks. A loop of slow head movements is rendered as one strip,
art/vera.webp; with 'posen' (always 24 frames) the moods, art/vera2.webp: tired 0-7, looking past the camera 8-13, alarmed 14-17,
moved 18-23. For these she has a lid of steel in front of the optic. Where optic and slot are in each frame is printed, briefing.js needs it. The bad picture is made there.
"""
import bpy, math, os, random, sys
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view as wtc
W = sys.argv[1]; N = int((sys.argv + ['', '16'])[2] or 16) if len(sys.argv) > 2 else 16; SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 48; SIZE = 288; POSEN = 'posen' in sys.argv
os.makedirs(W, exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = random.Random(4)

def mat(name, col, metal=.6, rough=.5, glow=0, wear=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    if wear: # paint that has come off in patches
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .7
        c = t.nodes.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].position = wear; c.color_ramp.elements[1].position = wear + .05
        c.color_ramp.elements[0].color = (.16, .15, .14, 1); c.color_ramp.elements[1].color = (*col, 1)
        o = t.nodes.new('ShaderNodeTexCoord'); t.links.new(o.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Base Color'])
        u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = .25; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
DARK = mat('dark', (.1, .115, .12), .7, .42, wear=.36); OCHRE = mat('ochre', (.5, .23, .035), .2, .55, wear=.45); STEEL = mat('steel', (.3, .32, .33), 1, .32)
BLACK = mat('black', (.006, .007, .008), .2, .28); AMBER = mat('amber', (1, .24, .01), 0, .3, 3); SMALL = mat('small', (1, .4, .08), 0, .3, 4); SLOT = mat('slotlight', (1, .38, .05), 0, .4, 1.2); WAND = mat('wall', (.022, .03, .034), .4, .6); RUBBER = mat('rubber', (.012, .013, .015), 0, .6)
GLASS = mat('glass', (.05, .02, .008), .1, .04)
head = bpy.data.objects.new('head', None); sc.collection.objects.link(head)
def put(o, m, bevel=0, to=head):
    o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; b.limit_method = 'ANGLE'
    for p in o.data.polygons: p.use_smooth = len(o.data.polygons) > 12
    if to: o.parent = to
    return o
def box(p, s, m, bevel=.03, rot=(0, 0, 0), to=head, taper=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False)
    if taper: # narrower towards the chin
        for v in o.data.vertices:
            if v.co.z < 0: v.co.x *= taper; v.co.y *= .86
    return put(o, m, bevel, to)
def tube(p, rad, d, m, bevel=.015, to=head, n=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=rad, depth=d, location=p, rotation=(math.pi / 2, 0, 0)); return put(bpy.context.object, m, bevel, to)
# the head looks along -y
box((0, .1, .1), (1.5, 1.25, 1.75), DARK, .09, taper=.68); box((0, .02, 1.0), (1.18, 1.0, .16), DARK, .05); box((0, -.52, .82), (1.3, .2, .2), OCHRE, .05)
for s in (-1, 1): # cheeks, side pods, bolts
    box((s * .8, .12, .28), (.16, .8, .95), STEEL, .05); box((s * .9, .15, .3), (.1, .5, .6), DARK, .04)
    box((s * .5, -.51, -.45), (.2, .12, .5), DARK, .04, (0, s * .2, 0))
    for z in (-.05, .6): tube((s * .67, -.55, z), .035, .06, STEEL, .008, n=6)
box((.72, .2, 1.2), (.05, .05, .7), STEEL, .01); box((.72, .2, 1.58), (.09, .09, .09), SMALL, .02); box((.6, .3, 1.1), (.04, .04, .4), STEEL, .01)
OPT = Vector((-.12, -.62, .3)) # off the middle: nothing about her was built to be looked at
tube(OPT + Vector((0, .02, 0)), .5, .2, STEEL, .03); tube(OPT + Vector((0, -.06, 0)), .45, .2, RUBBER, .03); tube(OPT + Vector((0, -.13, 0)), .37, .14, BLACK, .02)
bpy.ops.mesh.primitive_torus_add(location=OPT + Vector((0, -.2, 0)), rotation=(math.pi / 2, 0, 0), major_radius=.29, minor_radius=.022, major_segments=64); put(bpy.context.object, AMBER)
tube(OPT + Vector((0, -.19, 0)), .24, .05, GLASS, .02); tube(OPT + Vector((0, -.215, 0)), .1, .02, AMBER, .004)
for i in range(8): a = i * math.pi / 4 + .2; tube(OPT + Vector((math.cos(a) * .475, -.09, math.sin(a) * .475)), .022, .04, STEEL, .005, n=6)
for z, q in ((.62, .1), (.32, .075)): tube((.5, -.57, z), q + .04, .14, STEEL, .015); tube((.5, -.63, z), q, .08, BLACK, .01); tube((.5, -.675, z), q * .38, .02, SMALL, .003)
box((0, -.52, -.42), (.72, .12, .24), BLACK, .03) # the slot that speaks
SL = [Vector((x * .055 - .275, -.6, -.42)) for x in range(11)]
for p in SL: box(p, (.03, .03, .1), SLOT, .006)
for i in range(4): box((0, -.47, -.62 - i * .055), (.5 - i * .04, .1, .022), STEEL, .005)
# neck and shoulders do not move with her
bpy.ops.mesh.primitive_cylinder_add(radius=.3, depth=1, location=(0, .25, -1.15)); put(bpy.context.object, RUBBER, 0, None)
for i in range(6): bpy.ops.mesh.primitive_torus_add(location=(0, .25, -.85 - i * .13), major_radius=.32, minor_radius=.05); put(bpy.context.object, DARK, 0, None)
box((0, .4, -1.85), (2.7, 1.1, .7), DARK, .12, to=None); box((-.8, -.17, -1.75), (.55, .06, .2), OCHRE, .02, to=None)
for k in range(7): # cables from the head to the shoulders
    s = -1 if k % 2 else 1; x = s * (.32 + .09 * k); c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .025 + .012 * (k % 3); q = c.splines.new('BEZIER'); q.bezier_points.add(1)
    for p, a, h in zip(q.bezier_points, ((x * .8, .25, -.6), (x * 1.35, .1, -1.6)), ((s * .25, -.25, -.4), (s * .2, -.3, .35))): p.co = a; p.handle_left = Vector(a) - Vector(h) * (1 if a[2] > -1 else -1); p.handle_right = Vector(a) + Vector(h) * (1 if a[2] > -1 else -1)
    o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(OCHRE if k == 3 else RUBBER)
# her place: racks, far back and out of focus
box((0, 4.6, 0), (12, .2, 9), WAND, 0, to=None)
for i in range(9):
    box((-4 + i, 4.2, 0), (.09, .5, 9), WAND, .02, to=None)
    for k in range(13):
        if r.random() < .8: box((-3.5 + i, 4.2, -3 + k * .5), (.8, .4, r.choice((.2, .34, .42))), WAND, .03, to=None)
        if r.random() < .45: box((-3.8 + i + r.random() * .5, 3.95, -3 + k * .5), (.09, .04, .04), SMALL if r.random() < .7 else AMBER, 0, to=None)
def light(p, e, size, col, to=(0, 0, .1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
light((-3, -3.4, 3.2), 520, 1.6, (.75, .9, 1)); light((3.4, 1.8, 2.2), 620, 1, (.45, .8, 1)); light((2.2, -3.5, -1.5), 60, 2, (1, .6, .3)); light((-1, 1.5, 4), 38, 2, (.5, .8, 1), (0, 4.5, 0)); light((-3.2, 2, .5), 170, 1, (1, .5, .2))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.012, .02, .024, 1)
cam = bpy.data.cameras.new('cam'); cam.lens = 55; cam.dof.use_dof = True; cam.dof.focus_distance = 5.0; cam.dof.aperture_fstop = 1.2; co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); sc.camera = co
co.location = (.5, -5.6, .55); co.rotation_euler = (Vector((0, 0, .02)) - co.location).to_track_quat('-Z', 'Y').to_euler() # slightly from above, as cameras hang
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = SIZE; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .5
def lid(h, tilt=0, below=False): # a steel plate that covers the optic down to the height h; tilted it looks sad or cross
    R = .35; e = math.asin(max(-1, min(1, h / R))); k = 30; P = [(R * math.cos(e + (math.pi - 2 * e) * i / k), R * math.sin(e + (math.pi - 2 * e) * i / k)) for i in range(k + 1)]
    if below: P = [(x, -z) for x, z in P][::-1]
    n = len(P); m = bpy.data.meshes.new('lid'); m.from_pydata([(x, 0, z) for x, z in P] + [(x, -.05, z) for x, z in P], [], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
    o = bpy.data.objects.new('lid', m); sc.collection.objects.link(o); put(o, DARK, .008); o.location = OPT + Vector((0, -.24, 0)); o.rotation_euler = (0, tilt, 0); o.hide_render = True; return o
def pose(i): # pitch, roll, yaw, forward, sink, lids
    if not POSEN: a = i / N * 2 * math.pi; return .05 * math.sin(a * 2 + 1), .045 * math.sin(a + .6), .27 * math.sin(a) + .06 * math.sin(a * 3), 0, .02 * math.sin(a * 2), []
    if i < 8: a = i / 8 * 2 * math.pi; return .2 + .07 * math.sin(a), .13 + .02 * math.sin(a + 1), .1 * math.sin(a), 0, -.1 - .03 * math.sin(a), ['tief' if i in (2, 3) else 'halb'] # nods off
    if i < 14: a = (i - 8) / 6 * 2 * math.pi; return -.06 + .03 * math.sin(a), -.07 + .03 * math.sin(a), .62 + .1 * math.sin(a), .05, 0, ['oben', 'unten'] # who is that?
    if i < 18: return (-.16, -.1, -.2, .02)[i - 14], (.05, -.07, .02, .08)[i - 14], (-.42, .1, .42, -.12)[i - 14], .1, .04, []
    a = (i - 18) / 6 * 2 * math.pi; return .1 + .02 * math.sin(a), .15 + .03 * math.sin(a), .1 + .05 * math.sin(a + 1), .5 + .06 * math.sin(a), -.02, ['traurig'] # closer to the camera than she has to be
LIDS = dict(halb=lid(.06), tief=lid(-.12), oben=lid(.13, -.12), unten=lid(.14, 0, True), traurig=lid(.15, .3)) if POSEN else {}
if POSEN: N = 24
orte = []
for i in map(int, os.environ.get('NUR', '').split() or range(N)):
    x, y, z, vor, tief, zu = pose(i); head.rotation_euler = (x, y, z); head.location = (0, -vor, tief)
    for k, o in LIDS.items(): o.hide_render = k not in zu
    bpy.context.view_layer.update(); f = lambda p: [round(v, 3) for v in (lambda q: (q.x, 1 - q.y))(wtc(sc, co, head.matrix_world @ Vector(p)))]
    orte.append([*f(OPT + Vector((0, -.22, 0))), *f(SL[0]), *f(SL[-1])]); sc.render.filepath = f'{W}/v{i:02}.png'; bpy.ops.render.render(write_still=True)
if 'NUR' in os.environ: sys.exit() # a look at single frames
from PIL import Image
streifen = Image.new('RGB', (SIZE * N, SIZE))
for i in range(N): streifen.paste(Image.open(f'{W}/v{i:02}.png').convert('RGB'), (i * SIZE, 0))
if N > 4: streifen.save(os.path.dirname(os.path.abspath(__file__)) + '/../art/vera' + ('2' if POSEN else '') + '.webp', quality=82, method=6)
print('ORTE', str(orte).replace(' ', ''))
