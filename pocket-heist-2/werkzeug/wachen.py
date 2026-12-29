"""Two kinds of guards from sixteen sides: python wachen.py <work folder> <who> [samples] [frames, for a test 0,2,8]
The second kind (modul): a small round body with two ears and ONE thing mounted on it: the guard module, a clamp of old station metal over
the head between the ears, with the red search lens on the forehead, a short cable into the socket of the side lamp and a signal lamp on a
stub. It can be taken off (`modul` in the scene holds all of it). Never leave off the ears or cover the face.
  modul      on guard, the plate below the lens is dark     modulhoch  the signal lamp shines, the ears stand high and lean forward
  modulauf   open back, frames 3-13, the cores are drawn by view.js    modulvoll  the same with three cores in it, for pictures only
  modulaus   without power, view.js draws what shines in the plate      modulteil  the module alone, frame 14 is ../art/modulteil.webp beside the hook
  modulleer  without power and with the open back, frames 3-13
The old round guard (rund): the first round white one, whose source is lost, built once more as an old machine: yellowed, rusty, dented,
one arm hangs on its cable, a panel is missing. rundaus: the same without power.
Needs bpy, Pillow. Paint: blech() of altwache.py. Camera and light as in drohne.py. Writes <who><0-15>.webp into the work folder.
modul* are drawn at 1.19 like the player's drone, rund* at 1.1.
"""
import bpy, bmesh, math, os, sys
from mathutils import Vector
W = sys.argv[1]; WER = sys.argv[2]; SAMPLES = int((sys.argv + [48])[3]) if len(sys.argv) > 3 else 48
WELCHE = [int(i) for i in sys.argv[4].split(',')] if len(sys.argv) > 4 else (0, 2, 6, 14) if WER == 'modulteil' else range(3, 14) if WER in ('modulauf', 'modulleer') else (6, 7, 8, 9, 10) if WER == 'modulvoll' else range(16)
ALT = WER.startswith('rund'); AUS = WER in ('modulaus', 'modulleer', 'rundaus', 'modulteil'); OFFEN = WER in ('modulauf', 'modulleer', 'modulvoll'); LAUSCH = WER == 'modulhoch'; ALLEIN = WER == 'modulteil'
os.makedirs(W, exist_ok=True); HIER = os.path.dirname(os.path.abspath(__file__))
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = bpy.data.objects.new('r', None); sc.collection.objects.link(root)
quelle = open(HIER + '/altwache.py').read(); quelle = quelle[quelle.index('def mat('):quelle.index('# the hull is warm')]; exec(quelle) # mat and blech
R0 = '.55, .72, 0, .55'; assert R0 in quelle; q = {}; exec(quelle.replace(R0, '.42, .66, 0, .8'), {**globals()}, q); schmutzig = q['blech'] # the same with far more dirt running down
def fertig(o, m, wo=None, kante=0, seg=3):
    o.data.materials.append(m); o.parent = wo or root
    if kante: b = o.modifiers.new('b', 'BEVEL'); b.width = kante; b.segments = seg; b.limit_method = 'ANGLE'
    return o
def box(p, s, m, rot=(0, 0, 0), kante=.008, wo=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fertig(o, m, wo, kante)
def rad(p, r, d, m, achse='y', wo=None, n=48, kante=.006, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d, location=p, rotation=rot or {'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0)}[achse]); o = bpy.context.object
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    return fertig(o, m, wo, kante)
def kabel(P, r, m, wo=None):
    d = bpy.data.curves.new('k', 'CURVE'); d.dimensions = '3D'; d.bevel_depth = r; d.bevel_resolution = 4; s = d.splines.new('BEZIER'); s.bezier_points.add(len(P) - 1)
    for q, p in zip(s.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('k', d); sc.collection.objects.link(o); return fertig(o, m, wo)
def rund(p, r, m, e=.72, rot=(0, 0, 0), nur=None, wo=None, beulen=()): # as in drohne.py; beulen: dents (place, radius, depth)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=128, radius=1); o = bpy.context.object; f = lambda v: math.copysign(abs(v) ** e, v)
    for v in o.data.vertices:
        c = Vector((f(v.co.x) * r[0], f(v.co.y) * r[1], f(v.co.z) * r[2]))
        for q, w, t in beulen:
            a = (c - Vector(q)).length / w
            if a < 1: c -= c.normalized() * t * (1 - a * a) ** 2
        v.co = c
    if nur:
        b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if not nur(v.co)], context='VERTS'); b.to_mesh(o.data); b.free()
    for q in o.data.polygons: q.use_smooth = True
    o.location = p; o.rotation_euler = rot; return fertig(o, m, wo)
SCHWARZ = mat((.006, .01, .014), .1, .3); LOCH = mat((.004, .005, .006), 0, .7); GRAU = mat((.03, .045, .055), .5, .5); STAHL = mat((.33, .35, .36), .8, .42); GUMMI = mat((.012, .014, .016), .1, .7)
GLAS = mat((.06, .006, .008), .1, .16) if AUS else mat((1, .012, .012), 0, .4, 1.9); KERN = mat((.10, .012, .014), .1, .16) if AUS else mat((1, .1, .07), 0, .4, 3); ROT = mat((.05, .01, .012), .1, .4) if AUS else mat((1, .02, .015), 0, .4, 2)
def linse(x, y, z, k, wo): # the same eye as in altwache.py
    for r, d, m in ((.13, 0, STAHL), (.112, .008, LOCH), (.098, .013, GLAS), (.066, .021, LOCH), (.05, .026, KERN)): rad((x, y - d * k, z), r * k, .05 * k, m, wo=wo, n=64)
if not ALT:
    HUELLE = schmutzig((.35, .37, .38), .39, .1, .62); STUECK = schmutzig((.39, .41, .42), .405, .1, .62); EISEN = blech((.085, .10, .11), .43, .5); OCKER = blech((.34, .15, .03), .47, .1)
    MATT = mat((.008, .012, .016), .1, .4); TOT = mat((.02, .035, .045), .1, .3)
    STATION = blech((.62, .27, .08), .50, .1); BLECH = blech((.27, .32, .33), .455) # what the old guards are made of
    SIGNAL = mat((1, .24, .02), 0, .4, 2.6) if LAUSCH else mat((.22, .03, .02), .1, .3)
    K = (0, 0, .47); R = (.33, .295, .26)
    modul = bpy.data.objects.new('modul', None); sc.collection.objects.link(modul); modul.parent = root; modul.rotation_euler = (0, math.radians(3), math.radians(3)) # not quite straight
    def band(nur, f=1.05):
        o = rund(K, [f * r for r in R], BLECH, nur=nur, wo=modul); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02; s.offset = 1; return o
    band(lambda c: abs(c.x) < .062 and c.z > (.185 if c.y > 0 else .12)); band(lambda c: abs(c.y - .135) < .026 and c.z > .115) # over the head and across it, behind the ears
    for x in (-.034, .034): rad((x, .262, .70), .013, .022, STAHL, wo=modul, n=6, kante=.003, rot=(-.75, 0, 0))
    for s in (-1, 1): box((s * .315, .135, .605), (.03, .075, .05), STATION, (0, s * .35, 0), .006, modul); rad((s * .335, .135, .605), .015, .02, STAHL, n=6, kante=.003, wo=modul, rot=(0, math.pi / 2 + s * .35, 0))
    box((0, .045, .80), (.19, .235, .085), STATION, kante=.016, wo=modul); box((0, .045, .848), (.15, .19, .016), BLECH, kante=.005, wo=modul) # the box
    for x in (-.058, .058):
        for y in (-.03, .12): rad((x, y, .858), .01, .012, STAHL, 'z', modul, 6, .002)
    for i in range(3): box((0, .163, .782 + i * .02), (.11, .014, .009), LOCH, kante=.002, wo=modul)
    rad((.055, .168, .83), .014, .016, ROT, wo=modul)
    rad((-.045, .095, .885), .022, .06, STAHL, 'z', modul); rad((-.045, .095, .935), .013, .06, GUMMI, 'z', modul); rund((-.045, .095, .982), (.034, .034, .036), SIGNAL, .9, wo=modul) # the stub with the lamp
    kopf = bpy.data.objects.new('kopf', None); sc.collection.objects.link(kopf); kopf.parent = modul; kopf.location = (0, -.285, .665); kopf.rotation_euler = (math.radians(3), math.radians(5), 0) # the lens on its bracket
    box((0, .05, .085), (.11, .15, .03), STATION, (-.55, 0, 0), .006, kopf); box((0, .012, .0), (.245, .06, .205), STATION, kante=.022, wo=kopf)
    for x in (-.1, .1):
        for z in (-.08, .08): rad((x, -.022, z), .014, .016, STAHL, wo=kopf, n=6, kante=.003)
    linse(0, -.03, 0, .95, kopf); box((0, -.035, .112), (.21, .06, .014), BLECH, (.2, .04, 0), .004, kopf) # a visor above it
    kabel([(.09, .1, .80), (.17, .16, .80), (.27, .15, .73), (.375, .09, .60), (.40, .04, .50), (.385, .02, .455), (.345, .02, .45)] if not ALLEIN else [(.09, .1, .80), (.17, .16, .79), (.25, .15, .70), (.27, .10, .56), (.255, .08, .44)], .0155, mat((.32, .035, .02), .1, .5), modul)
    if ALLEIN: rad((.255, .078, .425), .024, .05, STAHL, 'z', modul)
if not ALT and not ALLEIN:
    hinten = lambda c: c.y > .12 and abs(c.x) < .235 and -.17 < c.z < .165 # what is cut out for the open back
    rund(K, R, HUELLE, beulen=(((.24, -.05, .2), .12, .03), ((-.24, .2, .1), .15, .035)), nur=(lambda c: not hinten(c)) if OFFEN else None)
    rund((0, -.215, .435), (.285, .125, .185), MATT, .62, (.1, 0, 0))
    for s in (-1, 1):
        if not AUS: rund((s * .092, -.333, .432), (.031, .018, .063), TOT, .5, (.1, 0, 0)) # two dark lamps in the plate; without power view.js draws there
        if LAUSCH: # upright, a third longer, the tips lean forward
            rund((s * .2, -.03, .825), (.052, .05, .15), STUECK, .8, (.3, s * .14, 0)); rund((s * .199, -.077, .825), (.038, .028, .122), SCHWARZ, .8, (.3, s * .14, 0))
        else: q = (-.5 if AUS else 0, s * (.45 if AUS else .2), 0); h = -.02 if AUS else 0; rund((s * .195, .02, .765 + h), (.047, .05, .098), STUECK, .8, q); rund((s * .194, -.022, .755 + h), (.036, .032, .082), SCHWARZ, .8, q)
        rad((s * .315, .02, .45), .095, .07, SCHWARZ, 'x'); rad((s * .345, .02, .45), .07, .03, GRAU, 'x'); rad((s * .357, .02, .45), .044, .02, TOT, 'x')
        if s < 0: rund((s * .285, -.03, .245), (.07, .078, .092), STUECK, .8)
        else: box((s * .285, -.03, .25), (.07, .1, .13), EISEN, kante=.012) # a foot without its shell
        rund((s * .285, -.035, .195), (.063, .07, .062), SCHWARZ, .8)
    rund((0, 0, .205), (.205, .195, .075), SCHWARZ, .75)
    if not OFFEN:
        rund((0, .285, .45), (.12, .025, .1), SCHWARZ, .6)
        for i in range(4): rund((0, .305, .395 + i * .032), (.09, .01, .007), GRAU, .5)
    else: # the back: a frame, three places, the lid hangs down
        Z = .465; Y = .32; B, H, D = .222, .15, .018
        box((0, Y - .11, Z), (2 * B, .02, 2 * H), LOCH)
        for s in (-1, 1):
            box((0, Y - .055, Z + s * H), (2 * B + 2 * D, .13, 2 * D), GRAU); box((s * B, Y - .055, Z), (2 * D, .13, 2 * H), GRAU); box((s * .073, Y - .05, Z), (.01, .06, 2 * H), GRAU, kante=.003)
            box((s * .13, Y + .012, Z - H - .012), (.05, .03, .03), STAHL)
        for i in (-1, 0, 1):
            for z in (-.105, .105): bpy.ops.mesh.primitive_torus_add(location=(i * .147, Y - .03, Z + z), major_radius=.042, minor_radius=.01, major_segments=40, minor_segments=12); fertig(bpy.context.object, STAHL)
            if WER == 'modulvoll':
                bpy.ops.mesh.primitive_uv_sphere_add(segments=6, ring_count=2, radius=1, location=(i * .147, Y - .02, Z)); o = bpy.context.object; o.scale = (.052, .045, .092); fertig(o, mat((1, .36, .02), 0, .3, 2.6))
        t = math.radians(28); l = .15; m = Vector((0, Y + .02 + math.sin(t) * l / 2, Z - H - .02 - math.cos(t) * l / 2)); box(m, (2 * B, .024, l), STUECK, (t, 0, 0), .01)
        n = Vector((0, math.cos(t), math.sin(t))); box(m + n * .012, (2 * B - .07, .008, l - .06), GRAU, (t, 0, 0), .003)
        if WER == 'modulvoll': q = bpy.data.lights.new('g', 'POINT'); q.energy = 3; q.color = (1, .5, .1); q.shadow_soft_size = .1; o = bpy.data.objects.new('g', q); sc.collection.objects.link(o); o.parent = root; o.location = (0, Y + .1, Z)
if ALT:
    HUELLE = blech((.50, .385, .20), .465, .1, .75); ARM = blech((.45, .345, .18), .48, .1, .75); EISEN = blech((.12, .12, .11), .47, .5); MATT = blech((.022, .024, .025), .42, .2, .7)
    K = (0, 0, .455); R = (.315, .29, .275)
    loch = lambda c: c.x > .12 and abs(c.y - .03) < .115 and -.06 < c.z < .15 # the missing panel
    auf = lambda c: loch(c) or c.y > .15 and abs(c.x + .06) < .12 and .03 < c.z < .14
    rund(K, R, HUELLE, .7, beulen=(((-.18, -.05, .27), .19, .06), ((.12, .24, .2), .15, .045), ((-.27, .15, .1), .14, .045)), nur=lambda c: not auf(c))
    rund(K, [r * .8 for r in R], LOCH, .7)
    for i, m in enumerate((mat((.35, .05, .02), .1, .5), GUMMI, mat((.4, .22, .03), .1, .5))): kabel([(.3, -.06 + i * .05, .60), (.325, -.05 + i * .045, .53 - i * .02), (.31, .0 + i * .04, .44), (.28, .03 + i * .04, .40)], .013, m)
    box((.30, .03, .47), (.02, .2, .018), STAHL, (.2, 0, 0), .003)
    for i in range(3): box((-.06, .272, .50 + i * .032), (.2, .02, .012), STAHL, (.4, 0, (i == 1) * .12), .002)
    # the hood round the face, the eye
    rund((0, -.16, .405), (.262, .2, .19), MATT, .66)
    linse(0, -.36, .415, .98, None); rad((0, -.335, .415), .15, .06, EISEN)
    box((.0, -.345, .585), (.24, .1, .02), EISEN, (.3, -.07, 0), .005)
    # the vent on the lid
    box((0, .02, .728), (.2, .16, .02), EISEN, (0, 0, .07), .005)
    for i in range(5): box((0, -.04 + i * .031, .742), (.17, .012, .014), STAHL, (.5, 0, .07 + (i == 3) * .15), .002)
    # one arm in its place, the other hangs on its cable
    for s in (-1, 1):
        a = bpy.data.objects.new('a', None); sc.collection.objects.link(a); a.parent = root; a.location = (s * .43, 0, .42) if s < 0 else (.435, -.02, .325); a.rotation_euler = (0, 0, 0) if s < 0 else (.35, .55, .15)
        rund((0, 0, 0), (.088, .112, .14), ARM, .7, wo=a, beulen=(((s * .08, 0, .05), .1, .03),)); rund((0, -.01, -.075), (.078, .1, .085), SCHWARZ, .7, wo=a)
        box((0, -.112, -.02), (.075, .02, .045), LOCH, kante=.005, wo=a); box((0, -.122, -.02), (.055, .015, .024), ROT if s < 0 else LOCH, kante=.004, wo=a)
        if s < 0: rad((s * .34, 0, .43), .06, .12, EISEN, 'x')
        else: rad((.325, -.02, .40), .055, .05, EISEN, 'x'); kabel([(.32, -.03, .41), (.38, -.06, .47), (.43, -.03, .445)], .014, GUMMI); kabel([(.32, .01, .40), (.37, .05, .44), (.43, .01, .43)], .012, mat((.35, .05, .02), .1, .5))
    rund((0, 0, .2), (.225, .2, .06), SCHWARZ, .8); rad((0, 0, .165), .15, .04, EISEN, 'z')
    box((.03, .285, .335), (.2, .03, .03), LOCH, kante=.004); box((.0, .295, .335), (.09, .02, .016), ROT, kante=.003)
    if AUS: root.location.z = -.05
# ---- light and camera
def licht(p, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
licht((-1.5, 1, 4.5), 150, 1.6, (.85, .95, 1)); licht((4, -1, 2.4), 70, 1.6, (.8, .92, 1)); licht((1, -4, 2.4), 80, 1.6, (1, .95, .9))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .09, .11, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.4; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30); ziel = Vector((0, 0, .36))
o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
from PIL import Image
for i in WELCHE:
    root.rotation_euler.z = math.radians(45 - 22.5 * i); sc.render.filepath = f'{W}/{WER}{i}.png'; bpy.ops.render.render(write_still=True)
    Image.open(f'{W}/{WER}{i}.png').convert('RGBA').save(f'{W}/{WER}{i}.webp', quality=84, method=6)
