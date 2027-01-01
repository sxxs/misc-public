"""The old guard of the station that patrols, in two parts: python altwache.py <work folder> [samples] [unten|kopf|kopfaus] [which, 0,2,8]
A box of worn sheet metal on tracks with one round red eye; its closed back carries a bolted battery box. The tracks never turn, they run
forwards and backwards; the head above them does. unten: raupe<way>_<step>.webp, way 0 to 3 (it looks along x, y, -x, -y of the grid), step 0
to 11 of the running tracks. What moves has to be coarse: links of 4 pixels were lost on a phone, so every third one carries a
bar of bare steel and the wheels have two large openings. kopf: kopf<0-47>.webp, 0 faces the camera, 12 looks left, 24 away. kopfaus: without power, sunk down, eye and lamp
dark, kopfaus<0-15>.webp. The part that is not in the picture still throws its shadow. Needs bpy, Pillow. Camera and light as in drohne.py.
Its origin is the floor, BODEN sets it as deep as the round ones hover. The guards that stand and the second kind: wachen.py, which takes the
paint from here. From another scene: exec the part up to "# ---- light and camera" and use `root`; `kopf` is everything above the tracks,
`laufen(k)` sets the tracks, k from 0 to 1 are three links, from one cleat to the next.
"""
import bpy, bmesh, math, os, random, sys
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [48])[2]); TEIL = sys.argv[3] if len(sys.argv) > 3 else ''; AUS = TEIL == 'kopfaus' or 'aus' in sys.argv; ANZAHL = {'unten': 48, 'kopf': 48}.get(TEIL, 16); WELCHE = [int(i) for i in sys.argv[4].split(',')] if len(sys.argv) > 4 else range(ANZAHL)
os.makedirs(W, exist_ok=True); BODEN = -.185
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
root = bpy.data.objects.new('r', None); sc.collection.objects.link(root); kopf = bpy.data.objects.new('k', None); sc.collection.objects.link(kopf); kopf.parent = root
def mat(col, metal, rough, glow=0):
    m = bpy.data.materials.new('m'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    return m
def blech(farbe, ab=.42, metal=.35, rough=.5): # old paint: rust where it has come off, bare metal along the edges, dirt in the corners, dents
    m = mat(farbe, metal, rough); t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'); N = t.nodes.new; L = t.links.new
    ort = N('ShaderNodeTexCoord').outputs['Object']
    def rausch(scale, detail=8, rauh=.65, dehnung=(1, 1, 1), w=0):
        p = N('ShaderNodeMapping'); p.inputs['Scale'].default_value = dehnung; p.inputs['Location'].default_value = (w, w * 2, w * 3); L(ort, p.inputs[0])
        n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rauh; L(p.outputs[0], n.inputs['Vector']); return n.outputs[0]
    def stufe(x, a, z, u=0, o=1):
        n = N('ShaderNodeMapRange'); [setattr(n.inputs[k], 'default_value', v) for k, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (a, z, u, o))]; L(x, n.inputs[0]); return n.outputs[0]
    def rechne(op, x, y):
        n = N('ShaderNodeMath'); n.operation = op; n.use_clamp = op == 'ADD'
        for s, v in zip(n.inputs, (x, y)): s.default_value = v if isinstance(v, (int, float)) else 0; isinstance(v, (int, float)) or L(v, s)
        return n.outputs[0]
    def misch(f, x, y):
        n = N('ShaderNodeMix'); n.data_type = 'RGBA'; L(f, n.inputs[0]); e = [s for s in n.inputs if s.type == 'RGBA']
        for s, v in zip(e, (x, y)):
            if isinstance(v, tuple): s.default_value = (*v, 1)
            else: L(v, s)
        return next(s for s in n.outputs if s.type == 'RGBA')
    k = N('ShaderNodeBevel'); k.samples = 8; k.inputs[0].default_value = .022; g = N('ShaderNodeNewGeometry'); d = N('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; L(k.outputs[0], d.inputs[0]); L(g.outputs['Normal'], d.inputs[1])
    kante = stufe(d.outputs['Value'], .995, .86); fein = rausch(16, w=3)
    blank = stufe(rechne('MULTIPLY', kante, stufe(fein, .34, .56)), .25, .6)
    rost = rechne('ADD', stufe(rausch(4.6), ab + .0, ab - .045), stufe(rechne('MULTIPLY', kante, stufe(rausch(8, w=7), .42, .5)), .1, .35))
    ao = N('ShaderNodeAmbientOcclusion'); ao.samples = 8; ao.inputs['Distance'].default_value = .1; schmutz = stufe(ao.outputs['AO'], .95, .35)
    laeufe = stufe(rausch(9, 4, .5, (1, 1, .12), 5), .55, .72, 0, .55)
    lack = misch(stufe(rausch(3, w=9), .35, .65), tuple(c * .72 for c in farbe), farbe)
    braun = misch(stufe(rausch(22, w=11), .35, .65), (.055, .022, .012), (.25, .085, .025))
    c = misch(laeufe, lack, (.075, .045, .03)); c = misch(rost, c, braun); c = misch(blank, c, (.55, .53, .49)); c = misch(schmutz, c, (.012, .012, .012)); L(c, b.inputs['Base Color'])
    L(stufe(rost, 0, 1, rough, .85), b.inputs['Roughness']); L(stufe(blank, 0, 1, metal, .8), b.inputs['Metallic'])
    h = rechne('ADD', rechne('MULTIPLY', rausch(3.4, 2, .4, w=13), .8), rechne('MULTIPLY', rechne('SUBTRACT', 1, rost), .06)); u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = .75; u.inputs['Distance'].default_value = .07; L(h, u.inputs['Height']); L(u.outputs[0], b.inputs['Normal'])
    return m
# the hull is warm and light: a blue one vanished among the crates
HUELLE = blech((.48, .215, .085), .52, .1); BLAU = blech((.075, .115, .135), .485); HELL = blech((.27, .32, .33), .455); OCKER = blech((.48, .215, .085), .52, .1); DUNKEL = blech((.035, .047, .055), .36, .5); STAHL = mat((.33, .35, .36), .8, .42); GUMMI = mat((.012, .014, .016), .1, .7); LOCH = mat((.004, .005, .006), 0, .7)
GLAS = mat((.05, .006, .008), .1, .16) if AUS else mat((1, .012, .012), 0, .4, 1.7); KERN = mat((.09, .012, .014), .1, .16) if AUS else mat((1, .1, .07), 0, .4, 2.6); LAMPE = mat((.16, .07, .015), .1, .3)
def fertig(o, m, wo, kante=.012, seg=3):
    o.data.materials.append(m); o.parent = wo
    if kante: b = o.modifiers.new('b', 'BEVEL'); b.width = kante; b.segments = seg; b.limit_method = 'ANGLE'
    return o
def box(p, s, m, rot=(0, 0, 0), kante=.01, wo=kopf):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return fertig(o, m, wo, kante)
def rad(p, r, d, m, achse='y', wo=kopf, n=40, kante=.008, rot=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=d, location=p, rotation=rot or {'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0), 'z': (0, 0, 0)}[achse]); o = bpy.context.object
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    return fertig(o, m, wo, kante)
def profil(P, x0, x1, m, wo=kopf, kante=.02): # an outline (y, z), drawn out along x
    b = bmesh.new(); A, B = ([b.verts.new((x, *q)) for q in P] for x in (x0, x1)); b.faces.new(A); b.faces.new(B[::-1])
    for i in range(len(P)): j = (i + 1) % len(P); b.faces.new((A[i], B[i], B[j], A[j]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); d = bpy.data.meshes.new('p'); b.to_mesh(d); b.free(); o = bpy.data.objects.new('p', d); sc.collection.objects.link(o); return fertig(o, m, wo, kante)
def kabel(P, r, m, wo=kopf):
    d = bpy.data.curves.new('k', 'CURVE'); d.dimensions = '3D'; d.bevel_depth = r; d.bevel_resolution = 4; s = d.splines.new('BEZIER'); s.bezier_points.add(len(P) - 1)
    for q, p in zip(s.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('k', d); sc.collection.objects.link(o); d.materials.append(m); o.parent = wo
Z = random.Random(4)
# it looks along -y. The tracks: links at equal distances around two wheels, moved by laufen()
GLIEDER = 15; GLIED = blech((.06, .068, .07), .46, .5); BLANK = mat((.86, .8, .68), .3, .45); kette = []; raeder = []
for s in (-1, 1):
    n = 9; r = .115; l = .235; ring = [(-l - r * math.sin(a), .125 - r * math.cos(a)) for a in [math.pi * i / n for i in range(n + 1)]] + [(l + r * math.sin(a), .125 + r * math.cos(a)) for a in [math.pi * i / n for i in range(n + 1)]]
    profil(ring, s * .4 - .062, s * .4 + .062, GUMMI, root, .006)
    for i in range(GLIEDER): # a plate around the track with a flank on the outside, on every third one a bar
        n = bpy.data.objects.new('glied', None); sc.collection.objects.link(n); n.parent = root; kette.append((n, s, i))
        box((0, 0, 0), (.136, .098, .024), GLIED, kante=.004, wo=n); box((s * .071, 0, .012), (.014, .098, .046), GLIED, kante=.003, wo=n)
        if i % 3 == 0: box((s * .003, 0, -.018), (.15, .05, .026), BLANK, kante=.005, wo=n); box((s * .077, 0, .008), (.016, .055, .066), BLANK, kante=.005, wo=n)
    for y in (-.225, 0, .225):
        n = bpy.data.objects.new('rad', None); sc.collection.objects.link(n); n.parent = root; n.location = (s * .465, y, .125); raeder.append(n); r = .078 if y else .056
        rad((0, 0, 0), r, .03, HELL if y else STAHL, 'x', n); rad((s * .017, 0, 0), .024, .02, DUNKEL, 'x', n, 12, .003)
        for a in (0, math.pi): # two openings, so that one sees it turn
            P = [(.84 * r * math.cos(a + w), .84 * r * math.sin(a + w)) for w in [-1.05 + .15 * j for j in range(15)]] + [(.34 * r * math.cos(a + w), .34 * r * math.sin(a + w)) for w in (.8, 0, -.8)]
            profil(P, *sorted((s * .012, s * .0185)), LOCH, n, 0)
    box((s * .4, 0, .268), (.155, .66, .02), OCKER if s < 0 else BLAU, (0, 0, 0) if s < 0 else (.025, 0, 0), .005, root) # a guard above the track, one of them bent
    box((s * .4, -.337, .245), (.155, .02, .06), OCKER if s < 0 else BLAU, (-.3, 0, 0), .005, root)
box((0, 0, .2), (.68, .5, .14), DUNKEL, wo=root)
rad((0, 0, .262), .25, .03, STAHL, 'z', root) # the ring on which the head turns
def laufen(k): # forwards is -y: below the links stay where they are on the floor, so they go back
    l, r = .235, .117; U = 4 * l + 2 * math.pi * r; w = 3 * U / GLIEDER * k
    for o, s, i in kette:
        t = (i * U / GLIEDER + w) % U
        if t < 2 * l: y, z, a = -l + t, .125 - r, 0
        elif t < 2 * l + math.pi * r: b = (t - 2 * l) / r; y, z, a = l + r * math.sin(b), .125 - r * math.cos(b), b
        elif t < 4 * l + math.pi * r: y, z, a = l - (t - 2 * l - math.pi * r), .125 + r, 0
        else: b = (t - 4 * l - math.pi * r) / r; y, z, a = -l - r * math.sin(b), .125 + r * math.cos(b), b
        o.location = (s * .4, y, z); o.rotation_euler = (a, 0, 0)
    for n in raeder: n.rotation_euler = (math.pi * k, 0, 0) # nearly what three links are around the wheel, and the openings meet again
laufen(0)
# the hull, with a sloping brow above the eye
profil([(-.29, .27), (-.33, .32), (-.33, .70), (-.215, .85), (.25, .85), (.29, .81), (.29, .27)], -.33, .33, HUELLE)
for s in (-1, 1): # edge irons and side plates
    profil([(-.345, .31), (-.345, .705), (-.223, .866), (.262, .866), (.305, .82), (.305, .29), (.255, .29), (.255, .79), (.235, .815), (-.2, .815), (-.285, .69), (-.285, .31)], s * .335 - .018, s * .335 + .018, HELL, kante=.006)
    box((s * .334, .02, .56), (.02, .34, .34), DUNKEL, kante=.004)
    for y in (-.255, .275):
        for z in (.35, .56, .76)[:3 if y > 0 else 2]: rad((s * .357, y, z), .013, .014, STAHL, 'x', n=8, kante=.003)
for i in range(4): box((-.345, .02, .47 + i * .06), (.02, .27, .02), HELL, (0, .5, 0), .003) # one side has slats, one of them hangs
box((.345, .03, .56), (.022, .3, .29), HELL, (.05, 0, 0), .006); box((.36, -.02, .5), (.012, .15, .13), OCKER, (-.12, 0, 0), .004) # the other a patch
for y, z in ((-.09, .44), (.05, .455), (-.08, .55), (.045, .56)): rad((.369, y, z), .01, .01, STAHL, 'x', n=8, kante=.002)
# the front: a dark plate with the eye, built like the lock of a gate
box((0, -.337, .56), (.5, .03, .4), DUNKEL, kante=.012); box((0, -.345, .345), (.5, .03, .04), DUNKEL, kante=.005)
for x in (-1, 1):
    for z in (.4, .72): rad((x * .215, -.355, z), .016, .016, STAHL, n=8, kante=.003)
rad((0, -.365, .575), .178, .06, DUNKEL, n=8, kante=.012, rot=(math.pi / 2, math.pi / 8, 0)); rad((0, -.392, .575), .15, .05, STAHL, n=64); rad((0, -.4, .575), .13, .05, LOCH, n=64); rad((0, -.405, .575), .114, .05, GLAS, n=64); rad((0, -.413, .575), .078, .05, LOCH, n=64); rad((0, -.418, .575), .056, .05, KERN, n=64)
box((0, -.415, .735), (.27, .13, .018), HELL, (.32, .05, 0), .005) # a crooked visor above it
# the lid: a stripe of old paint, a vent that has come loose, a stump, the small lamp
box((0, .02, .856), (.52, .4, .02), HELL, kante=.006); box((-.17, .02, .868), (.09, .405, .008), BLAU, kante=.003)
box((.075, .02, .872), (.24, .2, .026), DUNKEL, (0, .03, .16), .006)
for i in range(5): t = -.07 + i * .035; box((.075 - t * .16, .02 + t, .89), (.205, .014, .016), HELL, (.5, .03, .16 + (i == 3) * .13), .002)
for x in (-.235, .235):
    for y in (-.155, .195): rad((x, y, .87), .012, .012, STAHL, 'z', n=8, kante=.002)
rad((.24, .24, .875), .036, .03, DUNKEL, 'z'); rad((.24, .24, .9), .024, .035, LAMPE, 'z', kante=.01)
rad((-.22, .23, .875), .05, .09, DUNKEL, rot=(.3, -.35, 0)); rad((-.236, .216, .915), .06, .02, HELL, rot=(.3, -.35, 0)) # an exhaust, bent
# behind: the battery box, closed for good, two straps bolted across it
box((0, .36, .545), (.5, .15, .4), DUNKEL, kante=.02); box((0, .365, .755), (.52, .17, .022), OCKER, (-.06, 0, 0), .005)
for i in range(6): box((0, .435, .395 + i * .058), (.42, .035, .03), BLAU, (.35, 0, 0), .004)
for x in (-.13, .13):
    box((x, .455, .545), (.055, .016, .42), HELL, (0, 0, 0), .004)
    for z in (.365, .725): rad((x, .467, z), .015, .014, STAHL, n=8, kante=.003)
kabel([(-.24, .4, .42), (-.33, .42, .38), (-.35, .34, .5), (-.3, .3, .66), (-.29, .26, .8)], .018, GUMMI); kabel([(.22, .43, .68), (.29, .4, .74), (.27, .31, .83), (.2, .25, .87)], .016, mat((.3, .05, .02), .1, .5))
root.location.z = BODEN
kopf.rotation_euler = (0, math.radians(1.6), math.radians(-1.2)) # sits crooked on its tracks
if AUS: kopf.location = (0, -.02, -.035); kopf.rotation_euler = (math.radians(7), math.radians(-2.5), 0)
# ---- light and camera
def licht(p, e, size, col):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
licht((-1.5, 1, 4.5), 190, 1.6, (.85, .95, 1)); licht((4, -1, 2.4), 95, 1.6, (.8, .92, 1)); licht((1, -4, 2.4), 105, 1.6, (1, .95, .9))
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.07, .11, .13, 1)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.4; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30); ziel = Vector((0, 0, .36))
o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .45
from PIL import Image
alle = lambda o: [o] + [q for c in o.children for q in alle(c)]
oben = set(alle(kopf))
for q in alle(root): q.visible_camera = TEIL == '' or (q in oben) == (TEIL != 'unten')
steht = kopf.rotation_euler.z; dreh = lambda i, n: math.radians(45 - 360 / n * i)
for i in WELCHE:
    if TEIL == 'unten': d, k = divmod(i, 12); laufen(k / 12); root.rotation_euler.z = dreh((14, 2, 6, 10)[d], 16); name = f'raupe{d}_{k}'
    else: root.rotation_euler.z = dreh(i, ANZAHL); name = f'{TEIL or "ganz"}{i}'
    sc.render.filepath = f'{W}/{name}.png'; bpy.ops.render.render(write_still=True)
    Image.open(f'{W}/{name}.png').convert('RGBA').save(f'{W}/{name}.webp', quality=80, method=6)
