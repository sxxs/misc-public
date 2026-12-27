"""The opening film, picture only: python vorspann.py <work folder> <shot or alle> [samples] [NUR=0,12,30]
Needs bpy (Blender as a Python package), numpy. Writes <work folder>/<shot>/0000.png ..., 640x360, 12 pictures a second; what is there
already is skipped, so it can be stopped and started again (several shots side by side gain nothing, one picture uses all cores).

Every shot is a function: it builds its scene and gives back a function of the time in seconds that puts everything in its place.
No keyframes and no physics, a picture can be rendered alone. The drone is the one of drohne.py, Vera the one of vera.py, the gate the one of tore.py.
Fog is no volume but a colour mixed in by distance in every material (nebel). Grain and subtitles are laid over it in film.js, only the disturbance when Vera appears is drawn here (stoerung).
"""
import bpy, bmesh, math, os, random, shutil, sys, time
import numpy as np
from mathutils import Euler, Matrix, Vector
A = [a for a in sys.argv[1:] if not a.startswith('NUR=')]; W, WAS = A[0], A[1]; SAMPLES = int(A[2]) if len(A) > 2 else 10
NUR = next(([int(i) for i in a[4:].split(',')] for a in sys.argv if a.startswith('NUR=')), None); FPS = 12; PI = math.pi
V = Vector; sin, cos = math.sin, math.cos

# ---- time
def S(t, a, b): u = max(0, min(1, (t - a) / (b - a))); return u * u * u * (u * (6 * u - 15) + 10) # soft from 0 to 1
def mix(a, b, u): return a + (b - a) * u
def kurve(t, *p): # (time, value), soft in between
    v = p[0][1]
    for (a, x), (b, y) in zip(p, p[1:]): v = mix(x, y, S(t, a, b)) if t >= a else v
    return v
def feder(t, a, f=5, d=5): return 0 if t < a else math.exp(-(t - a) * d) * sin((t - a) * 2 * PI * f) # rings out
def zwinkern(t, *wann): return min([1] + [mix(1, .06, max(0, 1 - abs(t - w) / .13)) for w in wann])

# ---- things
def neu():
    global sc, r; bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = random.Random(4)
def bsdf(m): return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
def mat(col, metal=.6, rough=.45, glow=0, wear=0, unter=(.05, .055, .055), scale=5, bump=.2, ort=False):
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = bsdf(m)
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough; b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    if wear: # paint that has come off in patches
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; n.inputs['Roughness'].default_value = .7
        c = t.nodes.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].position = wear; c.color_ramp.elements[1].position = wear + .06; c.color_ramp.elements[0].color = (*unter, 1); c.color_ramp.elements[1].color = (*col, 1)
        o = t.nodes.new('ShaderNodeNewGeometry' if ort else 'ShaderNodeTexCoord'); t.links.new(o.outputs['Position' if ort else 'Object'], n.inputs['Vector']); t.links.new(n.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Base Color']) # ort: goes on from one tile to the next
        if bump: u = t.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump; t.links.new(n.outputs[0], u.inputs['Height']); t.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def glut(m, e, col=None):
    b = bsdf(m); b.inputs['Emission Strength'].default_value = e
    if col: b.inputs['Emission Color'].default_value = (*col, 1)
def leer(p=(0, 0, 0), to=None): o = bpy.data.objects.new('e', None); sc.collection.objects.link(o); o.location = p; o.parent = to; return o
def put(o, m, bevel=0, to=None, seg=2):
    o.data.materials.append(m); o.parent = to
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'
    for q in o.data.polygons: q.use_smooth = len(o.data.polygons) > 12
    return o
def box(p, s, m, bevel=.03, rot=(0, 0, 0), to=None, taper=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False)
    for v in o.data.vertices if taper else ():
        if v.co.z < 0: v.co.x *= taper; v.co.y *= .86
    return put(o, m, bevel, to)
def rohr(p, q, d, m, achse='y', bevel=.015, to=None, n=48, offen=False): # a cylinder along an axis
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=q, depth=d, location=p, rotation=dict(x=(0, PI / 2, 0), y=(PI / 2, 0, 0), z=(0, 0, 0))[achse], end_fill_type='NOTHING' if offen else 'NGON'); return put(bpy.context.object, m, bevel, to)
def ring(p, q, d, m, achse='z', to=None): bpy.ops.mesh.primitive_torus_add(location=p, rotation=dict(x=(0, PI / 2, 0), y=(PI / 2, 0, 0), z=(0, 0, 0))[achse], major_radius=q, minor_radius=d, major_segments=72, minor_segments=10); return put(bpy.context.object, m, 0, to)
def netz(ecken, flaechen, m, to=None): d = bpy.data.meshes.new('n'); d.from_pydata(ecken, [], flaechen); o = bpy.data.objects.new('n', d); sc.collection.objects.link(o); return put(o, m, 0, to)
def blick(o, ziel): o.rotation_euler = (V(ziel) - o.matrix_world.translation if o.parent else V(ziel) - o.location).to_track_quat('-Z', 'Y').to_euler()
def licht(p, e, size, col, to=(0, 0, 0), art='AREA', winkel=None):
    l = bpy.data.lights.new('l', art); l.energy = e; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; blick(o, to)
    if art == 'AREA': l.size = size
    elif art == 'SUN': l.angle = size
    else: l.shadow_soft_size = size
    if winkel: l.spot_size = winkel; l.spot_blend = .12
    return o
def welt(col): w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (*col, 1)
def kamera(p, ziel, lens=35, fokus=None, blende=2.8):
    c = bpy.data.cameras.new('c'); c.lens = lens; c.clip_end = 3000; c.clip_start = .02; o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); sc.camera = o; o.location = p; blick(o, ziel)
    if fokus: c.dof.use_dof = True; c.dof.focus_distance = fokus; c.dof.aperture_fstop = blende
    return o

# ---- light that is only painted: transparent, seen by the camera, lights nothing
def schein(col, staerke, form='strahl', korn=0):
    m = bpy.data.materials.new('schein'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N = t.nodes.new; L = t.links.new
    out = N('ShaderNodeOutputMaterial'); add = N('ShaderNodeAddShader'); tr = N('ShaderNodeBsdfTransparent'); em = N('ShaderNodeEmission'); em.inputs[0].default_value = (*col, 1); co = N('ShaderNodeTexCoord')
    def rechne(op, a, b=None):
        n = N('ShaderNodeMath'); n.operation = op
        for i, x in enumerate((a, b)):
            if x is None: continue
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: L(x, n.inputs[i])
        return n.outputs[0]
    if form == 'strahl': # bright in the middle, nothing at the rim, thinner towards the floor; only its far side, so that what flies inside stands before it
        w = N('ShaderNodeLayerWeight'); f = rechne('POWER', rechne('SUBTRACT', 1, w.outputs['Facing']), 2.2); x = N('ShaderNodeSeparateXYZ'); L(co.outputs['UV'], x.inputs[0]); h = N('ShaderNodeNewGeometry'); f = rechne('MULTIPLY', f, rechne('MULTIPLY', h.outputs['Backfacing'], 2)); f = rechne('MULTIPLY', f, rechne('ADD', rechne('MULTIPLY', x.outputs[1], .75), .25))
    else: # a soft ball seen from the front
        x = N('ShaderNodeVectorMath'); x.operation = 'LENGTH'; L(co.outputs['Object'], x.inputs[0]); f = rechne('POWER', rechne('MAXIMUM', rechne('SUBTRACT', 1, x.outputs[1]), 0), 1.6)
    if korn: n = N('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = korn; n.inputs['Detail'].default_value = 4; L(co.outputs['Object'], n.inputs[0]); f = rechne('MULTIPLY', f, rechne('MAXIMUM', rechne('MULTIPLY', rechne('SUBTRACT', n.outputs[0], .3), 2.4), 0))
    p = N('ShaderNodeLightPath'); s = N('ShaderNodeValue'); s.outputs[0].default_value = staerke; m['wert'] = s.name
    L(rechne('MULTIPLY', rechne('MULTIPLY', f, s.outputs[0]), p.outputs['Is Camera Ray']), em.inputs[1]); L(tr.outputs[0], add.inputs[0]); L(em.outputs[0], add.inputs[1]); L(add.outputs[0], out.inputs[0]); return m
def stark(m, v): m.node_tree.nodes[m['wert']].outputs[0].default_value = v
def strahl(oben, unten, q0, q1, col, staerke):
    oben, unten = V(oben), V(unten); bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=q1, radius2=q0, depth=(oben - unten).length, end_fill_type='NOTHING', location=(oben + unten) / 2); o = bpy.context.object
    uv = o.data.uv_layers.active.data; h = (oben - unten).length / 2
    for q in o.data.polygons:
        for i in q.loop_indices: uv[i].uv = (0, (o.data.vertices[o.data.loops[i].vertex_index].co.z / h + 1) / 2)
    o.rotation_euler = (oben - unten).to_track_quat('Z', 'Y').to_euler(); put(o, schein(col, staerke)); o.visible_shadow = False; return o
def wolke(p, m): bpy.ops.mesh.primitive_plane_add(size=2, location=p); o = bpy.context.object; put(o, m); o.visible_shadow = False; o.rotation_euler = sc.camera.rotation_euler; return o
def staub(n, wo, q, col=(.6, .85, .95), glow=.7): # motes, each with a slow way of its own
    m = mat((0, 0, 0), 0, 1); glut(m, glow, col); bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1); d = bpy.context.object; d.data.materials.append(m); d.hide_render = True; L = []
    for i in range(n): o = d.copy(); sc.collection.objects.link(o); o.hide_render = False; o.visible_shadow = False; o.scale = [q * r.uniform(.5, 1.4)] * 3; L.append((o, V(wo(r)), r.uniform(0, 6), r.uniform(.03, .1), r.uniform(-.05, .02)))
    def zeit(t):
        for o, p, a, v, z in L: o.location = p + V((sin(t * .7 + a) * v * 1.6, cos(t * .5 + a * 2) * v, t * z))
    return zeit
def nebel(col, dichte, ab=0, ohne=()): # colour by distance, for the camera only; call it when everything is built
    for m in bpy.data.materials:
        if m.name.startswith('schein') or m in ohne or not m.node_tree: continue
        t = m.node_tree; out = next(n for n in t.nodes if n.type == 'OUTPUT_MATERIAL'); alt = out.inputs[0].links[0].from_socket; N = t.nodes.new; c = N('ShaderNodeCameraData'); p = N('ShaderNodeLightPath'); g = []
        for op, a, b in (('SUBTRACT', c.outputs['View Distance'], ab), ('MAXIMUM', None, 0), ('MULTIPLY', None, -dichte), ('EXPONENT', None, 0), ('SUBTRACT', 1, None), ('MULTIPLY', None, p.outputs['Is Camera Ray'])):
            n = N('ShaderNodeMath'); n.operation = op
            for i, x in enumerate((a, b)):
                x = g[-1].outputs[0] if x is None else x
                if isinstance(x, (int, float)): n.inputs[i].default_value = x
                else: t.links.new(x, n.inputs[i])
            g.append(n)
        e = N('ShaderNodeEmission'); e.inputs[0].default_value = (*col, 1); x = N('ShaderNodeMixShader'); t.links.new(g[-1].outputs[0], x.inputs[0]); t.links.new(alt, x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], out.inputs[0])

def himmel(cam, weit, breit, planet, sterne=140, hell=1): # a painted sky: gradient, stars, a planet (x, y, radius, where its light comes from), all in picture widths
    w, h = 1536, 864; y, x = np.mgrid[0:h, 0:w] / w; x = x + .5 / w; g = np.random.default_rng(7); u = np.clip(y / (h / w), 0, 1)[..., None]
    b = (1 - u) * np.array([.004, .012, .018]) + u * np.array([.02, .07, .085]); N = np.zeros((h, w))
    for k in range(3, 8): # clouds of dust
        m = 2 ** (k - 1); q = g.random((m + 2, m * 2 + 2)); fy, fx = y / (h / w) * m, x * m * 2; iy, ix = fy.astype(int).clip(0, m), fx.astype(int).clip(0, m * 2); ty, tx = fy - iy, fx - ix; ty, tx = ty * ty * (3 - 2 * ty), tx * tx * (3 - 2 * tx)
        N += ((q[iy, ix] * (1 - tx) + q[iy, ix + 1] * tx) * (1 - ty) + (q[iy + 1, ix] * (1 - tx) + q[iy + 1, ix + 1] * tx) * ty) / 2 ** (k - 2)
    N = N / N.max(); b = b * (.45 + 1.1 * N[..., None] ** 2)
    for _ in range(sterne): sx, sy = int(g.integers(2, w - 3)), int(g.integers(2, h - 3)); b[sy:sy + 2, sx:sx + 2] += np.array([.8, .95, 1]) * g.random() ** 3 * 1.2
    px, py, q, a, sichel = planet; dx, dy = (x - px) / q, (y - py) / q; d = np.hypot(dx, dy); z = np.sqrt(np.clip(1 - d * d, 0, 1)); s = (dx * cos(a) - dy * sin(a)) * cos(sichel) + z * sin(sichel); kante = np.clip((1 - d) * q * w / 1.5, 0, 1)[..., None]
    tag = (np.clip(s, 0, 1) ** .8 * (.72 + .5 * N))[..., None]; b = b * (1 - kante) + kante * (np.array([.003, .008, .011]) + tag * tag * np.array([.115, .27, .3])) # its night side hides the stars
    b += (np.exp(-np.abs(d - 1) * 16) * np.clip(dx * cos(a) - dy * sin(a) + .25, 0, 1) * .35)[..., None] * np.array([.25, .75, .85])
    i = bpy.data.images.new('h', w, h, float_buffer=True); i.pixels = np.dstack([b[::-1] * hell, np.ones((h, w))]).astype(np.float32).ravel(); i.pack()
    bpy.ops.mesh.primitive_plane_add(size=1); o = bpy.context.object; o.scale = (breit, breit * h / w, 1); m = bpy.data.materials.new('schein-himmel'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); a, b, c = (t.nodes.new('ShaderNode' + n) for n in ('TexImage', 'Emission', 'OutputMaterial')); a.image = i; t.links.new(a.outputs[0], b.inputs[0]); t.links.new(b.outputs[0], c.inputs[0]); o.data.materials.append(m)
    o.rotation_euler = cam.rotation_euler; o.location = cam.location + cam.rotation_euler.to_matrix() @ V((0, 0, -weit)); o.visible_diffuse = o.visible_glossy = o.visible_shadow = False; return o

# ---- the drone (drohne.py), with joints: ears turn at their foot, eyes shut, the body turns about its middle
KOERPER = V((0, 0, .47)); AUGE, LAMPE = (.3, .88, 1), (.12, .62, .85)
class Drohne:
    def __init__(s, scale=1, seg=128, dreck=0):
        s.root = leer(); s.scale = scale; f = lambda *a: mat(*a); WEISS, SCHWARZ, GRAU, OCKER = f((.62, .66, .69), .05, .34), f((.006, .01, .014), .1, .22), f((.03, .045, .055), .5, .4), f((.62, .26, .03), 0, .5); s.lampe = f(LAMPE, 0, .4, 1.3); s.auge = [f((.01, .03, .035), 0, .3) for _ in 'lr']
        if dreck: # dust on the shell, most of it on top
            t = WEISS.node_tree; b = bsdf(WEISS); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 5; n.inputs['Detail'].default_value = 5; n.inputs['Roughness'].default_value = .75; c = t.nodes.new('ShaderNodeMapRange'); q = t.nodes.new('ShaderNodeMix'); q.data_type = 'RGBA'; o = t.nodes.new('ShaderNodeTexCoord')
            c.inputs['From Min'].default_value = .56; c.inputs['From Max'].default_value = .72; c.inputs['To Max'].default_value = dreck; t.links.new(o.outputs['Object'], n.inputs[0]); t.links.new(n.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], q.inputs[0]); q.inputs[6].default_value = (.62, .66, .69, 1); q.inputs[7].default_value = (.17, .16, .14, 1); t.links.new(q.outputs[2], b.inputs['Base Color']); b.inputs['Roughness'].default_value = .5
        def rund(p, q, m, e=.72, rot=(0, 0, 0), nur=None, to=s.root): # a ball on its way to becoming a box
            bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=1); o = bpy.context.object; f = lambda v: math.copysign(abs(v) ** e, v)
            for v in o.data.vertices: v.co = V((f(v.co.x) * q[0], f(v.co.y) * q[1], f(v.co.z) * q[2]))
            if nur: b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if not nur(v.co)], context='VERTS'); b.to_mesh(o.data); b.free()
            for q in o.data.polygons: q.use_smooth = True
            o.location = V(p) - (KOERPER if to is s.root else V()); o.rotation_euler = rot; o.data.materials.append(m); o.parent = to; return o
        def rad(p, q, d, m): return rohr(V(p) - KOERPER, q, d, m, 'x', .012, s.root)
        R = (.33, .295, .26); K = KOERPER; rund(K, R, WEISS); rund(K, [1.012 * q for q in R], OCKER, nur=lambda c: abs(c.x) < .044 and -.2 < c.y < .06 and c.z > 0); rund(K, [1.02 * q for q in R], GRAU, nur=lambda c: abs(c.x) < .045 and -.01 < c.y < .025 and c.z > 0)
        rund((0, -.215, .435), (.285, .125, .185), SCHWARZ, .62, (.1, 0, 0)); s.augen = []; s.ohren = []
        for i, k in enumerate((-1, 1)):
            s.augen.append(rund((k * .092, -.333, .432), (.031, .018, .063), s.auge[i], .5, (.1, 0, 0))); fuss = V((k * .178, .02, .675)); o = leer(fuss - K, s.root); s.ohren.append(o)
            rund(V((k * .195, .02, .765)) - fuss, (.047, .05, .098), WEISS, .8, (0, k * .2, 0), to=o); rund(V((k * .194, -.022, .755)) - fuss, (.036, .032, .082), SCHWARZ, .8, (0, k * .2, 0), to=o)
            rad((k * .315, .02, .45), .095, .07, SCHWARZ); rad((k * .345, .02, .45), .07, .03, GRAU); rad((k * .357, .02, .45), .044, .02, s.lampe)
            rund((k * .285, -.03, .245), (.07, .078, .092), WEISS, .8); rund((k * .285, -.035, .195), (.063, .07, .062), SCHWARZ, .8)
        rund((0, 0, .205), (.205, .195, .075), SCHWARZ, .75); rund((0, .285, .45), (.12, .025, .1), SCHWARZ, .6)
        for i in range(4): rund((0, .305, .395 + i * .032), (.09, .01, .007), GRAU, .5)
        rund((0, .29, .575), (.05, .02, .01), OCKER, .5); s.haut = np.array([o.matrix_local @ v.co for o in s.root.children if o.type == 'MESH' for v in list(o.data.vertices)[::7]])
        s.ohr(0, 0); s.licht(1, 1); s.pose((0, 0, .47))
    def pose(s, p, gier=0, nick=0, roll=0, boden=None): # turn (degrees, 0 looks along -y), up, sideways; boden: rests on this height
        a = [math.radians(v) for v in (gier, nick, roll)]; M = (Matrix.Rotation(a[0], 3, 'Z') @ Matrix.Rotation(-a[1], 3, 'X') @ Matrix.Rotation(a[2], 3, 'Y')); p = V(p)
        if boden is not None: p.z = boden - (s.haut @ np.array(M)[2]).min() * s.scale
        s.root.location = p; s.root.rotation_euler = M.to_euler(); s.root.scale = [s.scale] * 3
    def ohr(s, l, r, vor=0): # 0 up as built, 1 lies flat outwards, -.2 pricked
        for o, k, v in zip(s.ohren, (-1, 1), (l, r)): o.rotation_euler = (vor, k * v * 1.45, 0)
    def licht(s, l, r, zu=1, lampe=None): # brightness and height of the eyes
        for m, o, v in zip(s.auge, s.augen, (l, r)): glut(m, v * 1.55, AUGE); o.scale.z = zu
        glut(s.lampe, 1.3 * (max(l, r) if lampe is None else lampe)); bsdf(s.lampe).inputs['Base Color'].default_value = [.02, .06, .08, 1]

def nur(l, d): # a light that shines on the drone alone
    k = bpy.data.collections.new('nur'); l.light_linking.receiver_collection = k
    for o in d.root.children_recursive:
        if o.type == 'MESH': k.objects.link(o)

# ---- the ship: lies along x, its row of hatches looks along -y, the seventh is at 0, the others behind it at -x
LUKE, ABSTAND, SCHEIN = .84, 2.75, V((1.75, -.42, -1.05)); GLIMM = (1, .4, .015) # amber; stronger than about 1 the film curve turns it into salmon
def schiff(nah=True):
    s = leer(); RUMPF = mat((.075, .1, .11), .55, .5, wear=.4, unter=(.03, .035, .035), scale=1.3); PLATTE = mat((.12, .155, .165), .6, .42, wear=.42, unter=(.04, .045, .045), scale=1.7); DUNKEL = mat((.02, .028, .032), .5, .55); RAND = mat((.34, .4, .42), .85, .33, wear=.36, unter=(.12, .1, .08), scale=4); TIEF = mat((.003, .004, .005), 0, 1)
    wand = box((-9, .2, 0), (38, .4, 3.6), RUMPF, 0, to=s); loch = [-i * ABSTAND for i in range(7)]; q = []
    for x in loch: q.append(rohr((x, .2, 0), LUKE, 2, TIEF, bevel=0, n=64))
    bpy.ops.object.select_all(action='DESELECT')
    for o in q: o.select_set(True)
    bpy.context.view_layer.objects.active = q[0]; bpy.ops.object.join(); q[0].parent = s; q[0].hide_render = True; b = wand.modifiers.new('l', 'BOOLEAN'); b.object = q[0]; b.operation = 'DIFFERENCE'; b.solver = 'EXACT'
    box((-9, 5, .5), (38, 5, 5), RUMPF, .3, to=s); box((-9, 4.6, 3.4), (30, 4, 1.4), DUNKEL, .3, to=s); box((-14, 4.4, 4.6), (12, 3, 1.4), RUMPF, .3, to=s); box((-9, 3, -2.3), (37, 3.4, 1.1), DUNKEL, .25, to=s); box((-9, 1.2, 1.98), (38, 2.2, .5), RUMPF, .12, to=s); box((-9, 1.2, -1.98), (38, 2, .5), RUMPF, .12, to=s)
    box((11.5, 4, .2), (4, 6.5, 6), RUMPF, .5, to=s); box((-29.5, 4, .4), (4, 5, 4.4), RUMPF, .6, to=s); rohr((-33, 4, .4), 1.5, 4, DUNKEL, 'x', .1, s); rohr((-34.6, 4, .4), 1.9, 1.2, RUMPF, 'x', .1, s)
    for x in loch: # ring, shaft, bolts
        rohr((x, 1.4, 0), LUKE + .02, 2.4, TIEF, bevel=0, to=s, n=64, offen=True); rohr((x, 2.55, 0), LUKE, .05, TIEF, to=s); ring((x, -.02, 0), LUKE + .1, .105, RAND, 'y', s); ring((x, .3, 0), LUKE, .03, RAND, 'y', s)
        for i in range(8 if nah else 0): a = (i + .5) * PI / 4; rohr((x + cos(a) * 1.12, -.02, sin(a) * 1.12), .045, .08, RAND, bevel=.01, to=s, n=6)
    for i in range(14): # repeated plates between and above
        x = ABSTAND * (3 - i) + ABSTAND / 2; box((x, -.05, 0), (.34, .12, 3.3), PLATTE, .03, to=s); box((x - ABSTAND / 2, .02, 1.95), (ABSTAND - .4, .3, .52), PLATTE, .05, to=s); box((x - ABSTAND / 2, .1, -1.95), (ABSTAND - .5, .3, .4), PLATTE, .05, to=s)
        if nah: box((x, 3, -2.4), (.3, 3.6, 1.2), PLATTE, .05, to=s); box((x - 1.2, .02, 1.45), (.5, .1, .16), DUNKEL, .02, to=s)
    for z, d in ((1.5, .05), (1.62, .035), (-1.5, .06)): rohr((-9, -.03, z), d, 37, DUNKEL, 'x', 0, s, 12)
    for x in (3.2, -7.5, -21): box((x, 3.2, 6), (.2, .2, 3.2), DUNKEL, .02, to=s); box((x - .8, 3.2, 6.6), (2, .12, .12), DUNKEL, .02, to=s)
    d = leer((1.02, -.13, .74), s); m = V((-1.02, 0, -.74)); rohr(m, LUKE + .07, .1, PLATTE, bevel=.03, to=d, n=64); ring(m + V((0, -.05, 0)), .5, .035, RAND, 'y', d); box(m + V((0, -.07, 0)), (1.1, .06, .13), RAND, .02, to=d); rohr((0, -.02, 0), .16, .2, RAND, to=d); box(m / 2, (.2, .08, .7), RAND, .02, (0, math.atan2(-m.x, -m.z), 0), d)
    # the lamp beside it, built like an eye
    k = leer(SCHEIN, s); rohr((0, .12, 0), .33, .5, DUNKEL, to=k); rohr((0, -.12, 0), .4, .14, RAND, bevel=.03, to=k); rohr((0, -.185, 0), .33, .04, TIEF, to=k); amber = mat((1, .24, .01), 0, .3); glut(amber, .95, GLIMM); rohr((0, -.215, 0), .2, .03, amber, bevel=.004, to=k); box((0, .42, 0), (.16, .5, .16), DUNKEL, .02, to=s).location = SCHEIN + V((0, .4, 0))
    return s, d, k, amber

# ---- shots
def luke():
    neu(); welt((.004, .008, .01)); f = 28 / 36 * 640; cam = kamera((0, 0, 0), (0, 10, -.35), 28)
    s, deckel, lampe, _ = schiff(); s.location = (1.65, 7.6, 1.72); s.rotation_euler = (Matrix.Rotation(math.radians(-41), 3, 'Z') @ Matrix.Rotation(math.radians(16), 3, 'X')).to_euler(); himmel(cam, 900, 900 * 36 / 28 * 1.04, (.36, .56, .25, .75, .05), hell=1.15)
    STATION = mat((.004, .007, .008), .3, .7); KANTE = mat((.05, .08, .09), .5, .5); st = leer((-9, 118, -23)); q = random.Random(8) # black against the pale planet
    for i in range(34): x = q.gauss(0, 15); h = q.uniform(2, 13) * math.exp(-(x / 26) ** 2); box((x, q.uniform(-8, 8), -8 + h / 2), (q.uniform(1.5, 6), q.uniform(3, 7), h), STATION, .1, to=st)
    box((0, 0, -9), (84, 16, 2), STATION, .3, to=st)
    for i in range(22): x = q.uniform(-34, 34); h = q.uniform(2, 15) * math.exp(-(x / 26) ** 2) + 1; box((x, q.uniform(-7, 7), -9 - h / 2), (q.uniform(1, 5), q.uniform(3, 7), h), STATION, .1, to=st)
    box((-52, 0, -8.6), (26, 5, .7), STATION, .1, to=st); box((52, 0, -8.6), (24, 5, .7), STATION, .1, to=st); box((-62, 0, -8), (9, 6, 4), STATION, .2, to=st); ring((6, 0, 1), 12, .75, KANTE, 'y', st).rotation_euler = (1.35, .25, 0); rohr((6, 0, 0), .7, 34, STATION, 'z', 0, st)
    for x in (-30, 24, 38): rohr((x, 0, -2), .16, 14, STATION, 'z', 0, st, 8)
    lampen = mat((0, 0, 0), 0, 1); glut(lampen, 1.6, (.5, .85, .95))
    for i in range(9): box((q.uniform(-26, 26), -9, q.uniform(-9, -4)), (.5, .1, .16), lampen, 0, to=st)
    licht((-30, 40, 16), 5, .02, (.62, .88, 1), (0, 8, 0), 'SUN'); licht((-13, 1, 3.5), 1300, 2.5, (.55, .85, 1), (-2, 10, 1.6)); licht((-6, -3, -5), 160, 4, (.35, .7, .85), (0, 9, 2)); folge = licht((0, 0, 0), 0, 1, (.85, .96, 1))
    d = Drohne(1.5, 96); bpy.context.view_layer.update(); M = s.matrix_world; aus = M @ V((0, .9, 0)); vorn = M @ V((0, -1.25, -.15)); n = (M.to_3x3() @ V((0, -1, 0))).normalized()
    nur(folge, d)
    spot = licht((0, 0, 0), 0, .1, (1, .5, .14), art='SPOT', winkel=.8)
    def bild(t):
        deckel.rotation_euler = (0, 2.35 * S(t, 1, 2.0), 0); k = max(0, t - 2.8); weg = 1 - 1 / (1 + (.16 * k ** 1.3 + .05 * k ** 3) * 5.2) # out of the shaft, then it falls away
        p = aus.lerp(vorn, S(t, 2.05, 3.05)) + V((0, 0, -.12)) * max(0, t - 2.4) * (1 - weg); tief = 1 / p.y + (1 / 100 - 1 / p.y) * weg ** 2.3; p = V((mix(p.x / p.y, -.03, weg ** 1.2), 1, mix(p.z / p.y, -.268, weg))) / tief # its way in the picture first, the depth later: below the hull before it is behind it
        folge.location = p + V((-1.2, -3, 1.4)); blick(folge, p); folge.data.energy = 46 * S(t, 2.5, 3.2)
        d.root.location = p; g = max(0, t - 2.3); d.pose(p, -30 + 34 * g, -14 - 26 * g, 10 + 30 * g); d.ohr(.25 + .1 * sin(g * 3), .1); d.licht(0, 0, 1, 0); d.root.scale = [1.5 if t > 2 else .001] * 3
        ziel = M @ (SCHEIN + V((-.35, -3, .1))); ziel = ziel.lerp(p, .4 * S(t, 2.5, 3.6) / max(1, p.y / 7)); lampe.rotation_euler = ((M.inverted() @ ziel) - SCHEIN).to_track_quat('-Y', 'Z').to_euler(); o = M @ SCHEIN; spot.location = o + (ziel - o).normalized() * .3; blick(spot, ziel); spot.data.energy = 200 * (1 - .8 * S(t, 3.3, 4)) * S(t, 2.4, 3.3)
    return bild

def halle():
    neu(); welt((.006, .013, .016)); cam = kamera((0, 0, 3.1), (0, 10, 3.45), 24); S0, S1 = V((2.3, 17.2, 10)), V((-1.1, 13, 0)); H = 10
    STEIN = mat((.07, .1, .11), .35, .6, wear=.42, unter=(.03, .035, .035), scale=1.4); DUNKEL = mat((.03, .042, .048), .4, .6); BODEN = mat((.07, .09, .095), .25, .42, wear=.44, unter=(.035, .04, .042), scale=1.1, bump=.35); HOLZ = mat((.05, .06, .062), .3, .6, wear=.4, scale=3); FENSTER = mat((0, 0, 0), 0, 1); glut(FENSTER, .55, (.16, .5, .58))
    box((0, 15, -.1), (24, 40, .2), BODEN, 0); box((0, 31, 5), (24, .4, 11), DUNKEL, 0); box((-10.5, 15, 5), (.4, 40, 11), DUNKEL, 0); box((10.5, 15, 5), (.4, 40, 11), DUNKEL, 0)
    decke = box((0, 15, H + .3), (24, 40, .6), DUNKEL, 0); q = rohr((S0.x, S0.y, H), 1.35, 3, DUNKEL, 'z', 0); q.hide_render = True; b = decke.modifiers.new('l', 'BOOLEAN'); b.object = q; b.solver = 'EXACT'; RAND = mat((.3, .4, .43), .6, .5, wear=.4); ring((S0.x, S0.y, H), 1.4, .12, RAND)
    AUSSEN = mat((0, 0, 0), 0, 1); glut(AUSSEN, .9, (.55, .85, .92)); rohr((S0.x, S0.y, H + 1.2), 1.7, .1, AUSSEN, 'z', 0)
    for i in range(6): a = i * 1.1 + .4; box((S0.x + cos(a) * 1.28, S0.y + sin(a) * 1.28, H - .12), (.05, .5 + .2 * (i % 3), .05), RAND, 0, (.5 * sin(a * 3), .3, a)) # bent rods
    for y in (9.2, 14.8, 20.4, 26):
        for k in (-1, 1): # pillars with ribs that meet above
            x = k * 7; box((x, y, 5), (.95, 1.1, 10), STEIN, .08); box((x - k * .55, y, 5), (.22, .6, 10), DUNKEL, .04); box((x, y, .4), (1.5, 1.7, .8), STEIN, .1); box((x, y, 6.6), (1.3, 1.4, .35), STEIN, .06)
            for j in range(4): u0, u1 = j / 4, (j + 1) / 4; a0, b0, a1, b1 = 7 * cos(u0 * PI / 2), 6.8 + 3.1 * sin(u0 * PI / 2), 7 * cos(u1 * PI / 2), 6.8 + 3.1 * sin(u1 * PI / 2); box((k * (a0 + a1) / 2, y, (b0 + b1) / 2), (math.hypot(a1 - a0, b1 - b0) + .12, .5, .5), STEIN, .05, (0, math.atan2(-(b1 - b0), k * (a1 - a0)) if k > 0 else math.atan2(b1 - b0, -(a1 - a0)) * -1, 0))
    for x in (-10, 10): rohr((x * .96, 15, 7.6), .22, 40, DUNKEL, 'y', 0, n=16); rohr((x * .96, 15, 7), .13, 40, DUNKEL, 'y', 0, n=16)
    box((4.1, 30.7, 4.6), (4.2, .1, 7.6), FENSTER, 0) # the tall window of shot 4
    for x in (2, 3.4, 4.8, 6.2): box((x, 30.5, 4.6), (.22, .3, 7.8), DUNKEL, 0)
    for z in (.8, 3.3, 5.8, 8.4): box((4.1, 30.5, z), (4.4, .3, .22), DUNKEL, 0)
    for p, g, w in (((-4.6, 11.5), 1.3, .3), ((-5.3, 12.9), 1, -.2), ((4.4, 10.6), 1.2, .5), ((5, 16.4), 1.5, .1), ((-3.9, 19), 1.2, .7)): box((*p, g / 2), (g, g, g), HOLZ, .05, (0, 0, w)); box((*p, g + .02), (g * .8, g * .12, .05), RAND, .01, (0, 0, w))
    r.seed(3)
    for i in range(26): a = r.uniform(0, 6.3); w = r.uniform(1.2, 3.4); g = r.uniform(.05, .2); box((S1.x + cos(a) * w, S1.y + sin(a) * w, g / 3), (g * 1.6, g, g * .7), STEIN, .01, (r.random(), 0, a)) # what came down with the ceiling
    licht(S0 + (S0 - S1).normalized() * -.4, 14000, .12, (.8, .95, 1), S1, 'SPOT', .30); strahl(S0, S1, 1.2, 1.55, (.4, .75, .85), .11); strahl(S0, S1, .55, .8, (.5, .85, .95), .09)
    licht((4, 29, 5), 120, 4, (.3, .75, .85), (0, 10, 0)); licht((-6, 2, 8), 130, 6, (.3, .6, .7), (0, 14, 1)); licht((S1.x, S1.y, .03), 60, 3, (.6, .9, 1), (S1.x, S1.y + 1, 9)) # on the floor: any higher it cuts the drone in two
    m = [schein((.55, .7, .74), 0, 'ball', 1.7 + i * .3) for i in range(4)]; w = [wolke((S1.x + (i - 1.5) * .5, S1.y - .5 - .1 * i, .3), m[i]) for i in range(4)]
    def ort(r): u = r.random(); a, q = r.uniform(0, 6.3), r.random() ** .5 * 1.3; return S0.lerp(S1, u) + V((cos(a) * q, sin(a) * q, 0))
    motes = staub(90, ort, .014, glow=1.1); nebel((.009, .031, .038), .04, 9); d = Drohne(1.4, 96)
    folge = licht((0, 0, 0), 60, 1.2, (.8, .95, 1)); nur(folge, d)
    def bild(t):
        motes(t); d.licht(0, 0, 1, 0); u = (t - 1.0) / .5
        if t < 1.5: p = S1 + V((.45, 0, 0)) + (S0 - S1 - V((.45, 0, 0))) * (1 - max(0, u) ** 1.7); p.z += .5; d.pose(p, 20 + 150 * u, -30, 60 * u); d.ohr(.2, .1)
        else: # one bounce, a second small one, then it rolls onto its side
            h = .85 * max(0, 1 - ((t - 1.75) / .25) ** 2) + .16 * max(0, 1 - ((t - 2.13) / .13) ** 2); w2 = S(t, 1.5, 2.45); d.pose(S1 + V((.45 - .45 * S(t, 1.5, 2.4), 0, 0)), mix(170, 372, w2), mix(-30, 2, w2) + 25 * sin(w2 * PI), mix(60, 84, S(t, 1.6, 2.5)) + 5 * feder(t, 2.4, 1.6, 5), 0); d.root.location.z += h; d.ohr(.95 * S(t, 1.5, 1.7), .1 + .3 * feder(t, 1.5, 3, 4))
        folge.location = d.root.location + V((-1.5, -3, 1.6)); blick(folge, d.root.location); folge.data.energy = 60 * (1 - .75 * S(t, 1.5, 2.4))
        for o in d.root.children_recursive: o.hide_render = t < 1.0
        for i, o in enumerate(w): a = max(0, t - 1.52 - .04 * i); g = .35 + (1.9 + .35 * i) * (1 - math.exp(-a * 1.9)); o.scale = (g, g * .42, 1); o.location.x = S1.x + (i - 1.5) * (.35 + .9 * (1 - math.exp(-a * 1.6))); o.location.z = .22 + .3 * (1 - math.exp(-a)); stark(m[i], (.8 * S(a, 0, .16) * math.exp(-a * 1.25)) if a else 0)
        e = 1.0 if 1.49 < t < 1.55 else -1.0 if 1.55 < t < 1.63 else 0; cam.data.shift_y = e * 2 / 640; cam.data.shift_x = -e / 640 # the blow
    return bild

def sanft():
    neu(); welt((.01, .02, .024)); cam = kamera((.12, -4.05, .52), (.2, 0, .37), 50, 3.75, 1.6)
    BODEN = mat((.06, .08, .086), .25, .5, wear=.45, unter=(.03, .035, .037), scale=2.4, bump=.3, ort=True); STEIN = mat((.09, .125, .135), .3, .6, wear=.42, unter=(.035, .04, .04), scale=1.6); DUNKEL = mat((.03, .04, .045), .4, .6)
    for x in range(-3, 4):
        for y in range(-1, 6): box((x * 1.7 + .5, y * 1.7 - .2, -.06), (1.68, 1.68, .12), BODEN, .018)
    box((2.35, 5.2, 4), (1.1, 1.2, 9), STEIN, .1); box((2.35, 5.2, .4), (1.7, 1.8, .8), STEIN, .1); box((-3.6, 8.5, 4), (1.1, 1.2, 9), STEIN, .1); box((-3.6, 8.5, .4), (1.7, 1.8, .8), STEIN, .1); box((0, 13, 4), (30, .4, 12), DUNKEL, 0); box((-1.9, 4.4, .45), (.9, .9, .9), DUNKEL, .05, (0, 0, .4))
    FENSTER = mat((0, 0, 0), 0, 1); glut(FENSTER, .4, (.16, .5, .58))
    for i in range(3): box((3.9 + i * 1.1, 12.7, 3.4), (.9, .1, 5), FENSTER, 0)
    r.seed(5)
    for i in range(34): a, w = r.uniform(0, 6.3), r.uniform(.6, 2.6); g = r.uniform(.012, .05); box((cos(a) * w, sin(a) * w * .8 - .1, g / 3), (g * 1.6, g, g * .8), STEIN, .003, (r.random(), 0, a))
    OBEN = V((2.6, 3.2, 7.5)); licht(OBEN, 4600, .1, (.8, .95, 1), (0, 0, .1), 'SPOT', .36); strahl(OBEN, (-.1, .25, 0), 1.0, 1.25, (.4, .75, .85), .13); licht((-3, -1.5, 2.6), 28, 2, (.5, .8, .95), (0, 0, .4)); licht((.8, -3.6, 1.6), 9, 1.5, (.7, .92, 1), (0, 0, .4)); licht((-1.5, 3.5, 1.5), 45, 1.2, (.4, .8, .95), (0, 0, .4)).data.specular_factor = .15
    motes = staub(40, lambda r: (r.uniform(-1.6, 1.9), r.uniform(-1, 2.2), r.uniform(.05, 1.9)), .003, glow=1); nebel((.012, .036, .043), .075, 3.6); d = Drohne(1, 128, .8); aug = licht((0, 0, 0), 0, .3, (.3, .88, 1))
    KORN = mat((.3, .3, .28), 0, .9); koerner = []; m = schein((.6, .75, .78), 0, 'ball', 2.4); puff = wolke((0, -.5, .1), m)
    for i in range(30): bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r.uniform(.005, .012)); o = put(bpy.context.object, KORN); koerner.append((o, r.uniform(0, 6.3), r.uniform(.12, .32), r.uniform(2.78, 3.35), r.uniform(-.1, .1)))
    def bild(t):
        motes(t); wach = S(t, 2.72, 3.25); ruck = S(t, 2.76, 3.0); oben = S(t, 4.7, 5.15) * (1 - S(t, 5.28, 5.55)); ruhe = 1 - S(t, 5.3, 5.5)
        nah = 8 * S(t, 3.7, 4.1) * (1 - S(t, 4.4, 4.7)) # listens
        gier = mix(24, 6, ruck) + 34 * oben + 3 * feder(t, 2.95, 2, 4); nick = mix(4, 1, ruck) + 27 * oben; roll = mix(84, 0, ruck) - 11 * feder(t, 2.9, 2.2, 5) + nah + 4 * feder(t, 7.4, 4, 7)
        if ruck < 1 and t < 2.76: roll += 1.6 * feder(t, 2.0, 6, 6) + 2.2 * feder(t, 2.5, 6, 6)
        x = mix(-.02, -.12, ruck); d.pose((x, 0, 0), gier, nick, roll, 0); d.root.location.z = mix(d.root.location.z, .47 + .13, S(t, 2.8, 3.3)) + .16 * feder(t, 2.95, .9, 3.4) * wach + .014 * sin(t * 2.6) * S(t, 3.4, 3.8) * ruhe
        knick = 1.02 + .03 * feder(t, 2.9, 4, 3); auf = S(t, 7.36, 7.46); d.ohr(mix(knick, 0, auf) - .42 * feder(t, 7.44, 5.5, 5.5), .06 - .16 * oben + .22 * feder(t, 2.9, 3, 4) - .1 * S(t, 3.35, 3.5) * (1 - S(t, 4.4, 4.7)))
        flacker = .9 if 2.0 <= t < 2.12 else .25 if 2.12 <= t < 2.2 else .7 if 2.2 <= t < 2.3 else 0; an = S(t, 2.46, 2.62); offen = zwinkern(t, 3.62, 6.25) * mix(.55, 1, S(t, 2.62, 2.95)) # still sleepy at first
        d.licht(an, max(flacker, an), offen, max(.3 * flacker, an)); vor = Matrix.LocRotScale(d.root.location, d.root.rotation_euler, None)
        aug.location = vor @ V((0, -.5, -.02)); blick(aug, vor @ V((0, -1.2, -.5))); aug.data.energy = 2.6 * max(an, .4 * flacker) * offen
        for o, a, w, los, q in koerner: # dust slides off when it rights itself
            u = max(0, t - los); ab = .62 - 2.6 * u * u; o.location = V((x + cos(a) * (w + .22 * u) + .1 * q, sin(a) * (w + .16 * u) - .05, max(.008, ab))); o.hide_render = t < los
        u = max(0, t - 2.85); g = .3 + 1.1 * (1 - math.exp(-u * 2)); puff.scale = (g, g * .36, 1); puff.location = (x, -.42, .1 + .12 * u); stark(m, .5 * S(u, 0, .2) * math.exp(-u * 1.3) if u else 0)
    return bild

def fenster():
    neu(); welt((.004, .01, .012)); cam = kamera((0, 0, 0), (0, 10, 2), 35); auge = V((0, 0, 1.15)); D = 90
    s, deckel, lampe, glanz = schiff(False); k = .85; s.scale = [k] * 3; s.rotation_euler = (math.radians(4), 0, math.radians(-5)); bpy.context.view_layer.update(); s.location = V((4.3 + 9 * k, D, 14.2)); bpy.context.view_layer.update(); amber = s.matrix_world @ (SCHEIN + V((0, -.23, 0))); deckel.rotation_euler = (0, 2.35, 0)
    start = V((0, 12, 2.75)) # what the camera looks at before it moves
    cam.location = auge; blick(cam, start); himmel(cam, 1500, 1500 * 36 / 35 * 1.7, (.535, .275, .159, .75, .62), 170, .85)
    INNEN = mat((.03, .044, .05), .4, .55, wear=.42, scale=2); DUNKEL = mat((.02, .03, .034), .5, .5); BODEN = mat((.05, .065, .07), .4, .3, wear=.45, scale=1.5); Y = 9.2
    box((0, 6, -.1), (30, 12, .2), BODEN, 0); box((-6.4, Y + .1, 4), (3.8, .6, 10), INNEN, .05); box((7.6, Y + .1, 4), (4, .6, 10), INNEN, .05); box((0, Y + .1, .25), (16, .7, .5), INNEN, .06); box((0, Y + .1, 6.5), (16, .7, .8), INNEN, .06)
    X = (-4.6, -1.75, 2.95, 5.6)
    for x in X: box((x, Y, 3.4), (.3, .55, 6.4), INNEN, .04); box((x, Y - .3, 3.4), (.12, .08, 6.2), DUNKEL, .02)
    box((.6, Y + .05, 5.35), (11, .4, .2), INNEN, .03)
    # it has to look shut: thin bars, none of them before the ship, and light that slides over old glass (soft streaks, no real glass)
    for a, b in zip(X, X[1:]):
        for z in (1.72, 3.5): box(((a + b) / 2, Y + .02, z), (b - a, .12, .075), INNEN, .015)
    for x in (-3.4, -2.55, 3.85, 4.75): box((x, Y + .02, 3), (.075, .12, 4.8), INNEN, .015)
    for x, z, la, br, v in ((-3.3, 3.6, 2.6, .2, .16), (-2.75, 3.1, 2.3, .09, .13), (-.95, 3.7, 3, .26, .15), (-.4, 3.4, 2.6, .09, .13), (2.1, 1.5, 1.9, .13, .11), (4.2, 3.2, 2.7, .22, .15)): o = wolke((x, Y - .06, z), schein((.6, .88, .95), v, 'ball')); o.scale = (la, br, 1); o.rotation_euler = (Matrix.Rotation(PI / 2, 4, 'X') @ Matrix.Rotation(.95, 4, 'Z')).to_euler()
    for x, z, a, b in ((-1.5, .7, 1.3, .6), (2.7, .7, 1.4, .7), (-1.55, 5.2, 1.1, .6), (2.75, 5.2, 1.3, .6), (-4.3, .7, 1.2, .6)): o = wolke((x, Y - .05, z), schein((.35, .5, .52), .2, 'ball', 5)); o.scale = (a, b, 1); o.rotation_euler = (PI / 2, 0, 0) # dirt in the corners
    for x in X:
        for z in (.75, 5.35): box((x, Y - .2, z), (.55, .4, .45), INNEN, .05)
    for x in (-5.8, 6.7): rohr((x, Y - .5, 4), .14, 10, DUNKEL, 'z', 0, n=16)
    licht((6, 60, 22), 1.6, .05, (.6, .9, 1), (0, 9, 1), 'SUN'); licht((2, Y + .8, 5.8), 160, 2.6, (.5, .85, .95), (-1, 4, 0)); licht((-3, -1, 4), 7, 3, (.4, .7, .8), (-1, 8, 1)); licht((20, D - 60, 40), 26000, 12, (.6, .88, 1), (4, D, 12)); licht((-30, D + 12, 30), 26000, 10, (.6, .9, 1), (0, D, 14))
    d = Drohne(1.15, 96); start_d = V((-2.15, 6.7, 1.62)); an_d = V((-2.16, Y - .62, 2.1)); motes = staub(26, lambda r: (r.uniform(-4, 4), r.uniform(3, 8.6), r.uniform(.4, 4)), .008, glow=.35)
    ende = amber - V((0, 1, 0)) * (.4 * k * 622 / 100) # there the disc is 100 pixels wide, as Vera's in the next shot
    lampe.rotation_euler = (0, 0, 0)
    def bild(t):
        motes(t); u = max(0, min(1, (t - 1) / 1.2)); u = u * u * (2 - u); stoss = feder(t, 2.2, 1.7, 3.2); p = start_d.lerp(an_d, u) + V((-.01, -.24, .03)) * max(0, stoss) * 1.6 + V((0, 0, .03 * sin(t * 2.4))); zurueck = S(t, 2.2, 3.1); p.y -= .22 * zurueck
        d.pose(p, mix(180 - 14, 180 - 24, S(t, 1.0, 2)) + 16 * zurueck * .6, 12 * S(t, .15, .7) + 5 - 14 * sin(u * PI) - 9 * stoss - 8 * S(t, 2.6, 3.2), 5 * S(t, .5, .9) * (1 - S(t, .9, 1.3)) + 5 * stoss + 7 * S(t, 2.7, 3.2)); hoch = S(t, .3, .65); sinkt = S(t, 2.35, 3.05); o = mix(mix(.55, -.08, hoch), .8, sinkt); d.ohr(o - .15 * feder(t, .6, 4, 6), o + .06 - .12 * feder(t, .62, 4, 6), .25 * sinkt); d.licht(1, 1)
        w = max(0, min(1, (t - 3.2) / (5.42 - 3.2))); e = w ** 3; L0 = (amber - auge).length; L1 = (amber - ende).length; L = L0 * (L1 / L0) ** e # each moment nearer by the same share, and faster and faster
        cam.location = ende + V((0, -(L - L1), 0)) + (auge - (ende - V((0, L0 - L1, 0)))) * ((L - L1) / (L0 - L1)); g = S(t, 3.2, 4.3); a = (start - auge).normalized().lerp((amber - cam.location).normalized(), g); cam.rotation_euler = a.to_track_quat('-Z', 'Y').to_euler()
        glut(glanz, mix(40, .95, S(t, 3.3, 4.8)), GLIMM) # far away it has to shine to be seen
    return bild

# when her slot is lit: one beat for each syllable of "Ich hole dich zurueck" (second, strength), read from the loudness of the recording: a new take needs new ones
SILBEN = [(1.06, .8), (1.3, 1.05), (1.41, .95), (1.53, .7), (1.77, .7), (1.88, .95)]
def vera():
    neu(); r.seed(4); DARK = mat((.1, .115, .12), .7, .42, wear=.36, unter=(.16, .15, .14), bump=.25); OCHRE = mat((.5, .23, .035), .2, .55, wear=.45, unter=(.16, .15, .14), bump=.25); STEEL = mat((.3, .32, .33), 1, .32); BLACK = mat((.006, .007, .008), .2, .28); AMBER = mat((1, .36, .015), 0, .3, .62); SMALL = mat((1, .42, .04), 0, .3, .9); WAND = mat((.022, .03, .034), .4, .6); RUBBER = mat((.012, .013, .015), 0, .6); GLASS = mat((.05, .02, .008), .1, .04)
    head = leer(); tube = lambda p, q, d, m, b=.015, n=48, to=head: rohr(p, q, d, m, 'y', b, to, n); kiste = lambda p, s, m, b=.03, rot=(0, 0, 0), to=head, taper=None: box(p, s, m, b, rot, to, taper)
    kiste((0, .1, .1), (1.5, 1.25, 1.75), DARK, .09, taper=.68); kiste((0, .02, 1.0), (1.18, 1.0, .16), DARK, .05); kiste((0, -.52, .82), (1.3, .2, .2), OCHRE, .05)
    for s in (-1, 1):
        kiste((s * .8, .12, .28), (.16, .8, .95), STEEL, .05); kiste((s * .9, .15, .3), (.1, .5, .6), DARK, .04); kiste((s * .5, -.51, -.45), (.2, .12, .5), DARK, .04, (0, s * .2, 0))
        for z in (-.05, .6): tube((s * .67, -.55, z), .035, .06, STEEL, .008, 6)
    kiste((.72, .2, 1.2), (.05, .05, .7), STEEL, .01); kiste((.72, .2, 1.58), (.09, .09, .09), SMALL, .02); kiste((.6, .3, 1.1), (.04, .04, .4), STEEL, .01)
    OPT = V((-.12, -.62, .3)); tube(OPT + V((0, .02, 0)), .5, .2, STEEL, .03); tube(OPT + V((0, -.06, 0)), .45, .2, RUBBER, .03); tube(OPT + V((0, -.13, 0)), .37, .14, BLACK, .02); ring(OPT + V((0, -.2, 0)), .29, .022, AMBER, 'y', head); tube(OPT + V((0, -.19, 0)), .24, .05, GLASS, .02); PUPILLE = mat((1, .24, .01), 0, .3); tube(OPT + V((0, -.215, 0)), .1, .02, PUPILLE, .004)
    for i in range(8): a = i * PI / 4 + .2; tube(OPT + V((cos(a) * .475, -.09, sin(a) * .475)), .022, .04, STEEL, .005, 6)
    for z, q in ((.62, .1), (.32, .075)): tube((.5, -.57, z), q + .04, .14, STEEL); tube((.5, -.63, z), q, .08, BLACK, .01); tube((.5, -.675, z), q * .38, .02, SMALL, .003)
    kiste((0, -.52, -.42), (.72, .12, .24), BLACK, .03); dioden = []
    for x in range(11): m = mat((.3, .1, .01), 0, .4); dioden.append(m); kiste((x * .055 - .275, -.6, -.42), (.03, .03, .1), m, .006)
    for i in range(4): kiste((0, -.47, -.62 - i * .055), (.5 - i * .04, .1, .022), STEEL, .005)
    rohr((0, .25, -1.15), .3, 1, RUBBER, 'z', 0)
    for i in range(6): ring((0, .25, -.85 - i * .13), .32, .05, DARK)
    box((0, .4, -1.85), (2.7, 1.1, .7), DARK, .12); box((-.8, -.17, -1.75), (.55, .06, .2), OCHRE, .02)
    for k in range(7): # cables from the head to the shoulders
        s = -1 if k % 2 else 1; x = s * (.32 + .09 * k); c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = .025 + .012 * (k % 3); q = c.splines.new('BEZIER'); q.bezier_points.add(1)
        for p, a, h in zip(q.bezier_points, ((x * .8, .25, -.6), (x * 1.35, .1, -1.6)), ((s * .25, -.25, -.4), (s * .2, -.3, .35))): p.co = a; p.handle_left = V(a) - V(h) * (1 if a[2] > -1 else -1); p.handle_right = V(a) + V(h) * (1 if a[2] > -1 else -1)
        o = bpy.data.objects.new('c', c); sc.collection.objects.link(o); c.materials.append(OCHRE if k == 3 else RUBBER)
    box((0, 4.6, 0), (16, .2, 9), WAND, 0)
    for i in range(-3, 13): # her racks, wider than in vera.py: the picture is
        box((-4 + i, 4.2, 0), (.09, .5, 9), WAND, .02)
        for k in range(13):
            if r.random() < .8: box((-3.5 + i, 4.2, -3 + k * .5), (.8, .4, r.choice((.2, .34, .42))), WAND, .03)
            if r.random() < .45: box((-3.8 + i + r.random() * .5, 3.95, -3 + k * .5), (.09, .04, .04), SMALL if r.random() < .7 else AMBER, 0)
    H = (0, 0, .1); licht((-3, -3.4, 3.2), 480, 1.6, (.62, .87, 1), H); licht((3.4, 1.8, 2.2), 620, 1, (.45, .8, 1), H); licht((2.2, -3.5, -1.5), 26, 2, (1, .6, .3), H); licht((-1, 1.5, 4), 45, 3, (.4, .8, 1), (0, 4.5, 0)); licht((-3.2, 2, .5), 45, 1, (1, .5, .2), H); welt((.012, .02, .024))
    f = 55 / 36 * 640; o = OPT + V((0, -.225, 0)); nah = kamera(o - V((0, .2 * f / 100, 0)), o, 55); fern = kamera((.5, -5.6, .45), (.0, 0, -.13), 48, 5.0, 1.2); klappe = []
    def lid(h): # the steel plate in front of the optic down to the height h
        R = .35; e = math.asin(max(-1, min(1, h / R))); k = 30; P = [(R * cos(e + (PI - 2 * e) * i / k), R * sin(e + (PI - 2 * e) * i / k)) for i in range(k + 1)]; n = len(P)
        o = netz([(x, 0, z) for x, z in P] + [(x, -.05, z) for x, z in P], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)], DARK, head); o.location = OPT + V((0, -.24, 0)); return o
    def bild(t):
        sc.camera = nah if t < .39 else fern
        while klappe: bpy.data.objects.remove(klappe.pop())
        zu = S(t, 2.9, 3.3) * (1 - .22 * S(t, 4.05, 4.4)); h = mix(.36, .03, zu)
        if zu > .02: klappe.append(lid(h))
        weg = kurve(t, (0, 0), (3.0, 0), (3.5, 1), (3.85, 1), (4.3, .1)); spricht = S(t, .9, 1.05) * (1 - S(t, 1.85, 2.1)); y = 0 if t < .39 else 1
        head.rotation_euler = (y * (.05 + .035 * sin(t * 3.1) * spricht + .06 * S(t, 2.95, 3.4)), y * (.03 - .07 * weg + .05 * S(t, 4.2, 4.6)), y * (-.06 + .05 * sin(t * 1.5) * (1 - S(t, 2.4, 2.9)) + .62 * weg)); head.location = (0, 0, -.01 * y * sin(t * 2))
        laut = sum(k * math.exp(-((t - a) / .06) ** 2) for a, k in SILBEN); noch = S(t, 4.05, 4.3) * (1 - .55 * S(t, 4.5, 4.75)) # nearly says something
        for i, m in enumerate(dioden): w = abs(i - 5) / 5; e = laut * max(0, 1.25 - w * (1.35 - .5 * laut)) * (.75 + .25 * sin(i * 2.3 + t * 40)) + noch * max(0, .55 - w * .75); glut(m, .025 + 1.3 * e, (1, .42, .025))
        glut(PUPILLE, .95 + .3 * laut, GLIMM)
    return bild

PLAN = '''   .....   |  ....*..B.| ...##....E|.......##..|.*..5......|...#......T|.B.#...0...|.....##..B.|..B.....*..|.S........ |   ....    '''.split('|') # Sektor Null, engine.js
def auftrag():
    neu(); welt((.008, .018, .022)); e = math.radians(30); hin = V((cos(e) * .7071, -cos(e) * .7071, sin(e))); cam = kamera((0, 0, 0), (0, 1, 0)); cam.data.type = 'ORTHO'; cam.rotation_euler = (-hin).to_track_quat('-Z', 'Y').to_euler()
    BODEN = mat((.075, .1, .11), .35, .5, wear=.44, unter=(.03, .036, .038), scale=.9, bump=.25, ort=True); BODEN2 = mat((.06, .082, .092), .35, .5, wear=.46, unter=(.028, .032, .034), scale=.9, bump=.25, ort=True); KISTE = mat((.045, .085, .1), .6, .42, wear=.38, unter=(.03, .03, .03)); DECKEL = mat((.075, .125, .14), .6, .4, wear=.4, unter=(.04, .04, .04)); TIEF = mat((.012, .018, .022), .3, .5); HOLZ = mat((.055, .075, .08), .4, .5, wear=.4); GELB = mat((.6, .3, .04), .1, .5, wear=.42, unter=(.09, .06, .04)); RAND = mat((.04, .06, .068), .5, .5, wear=.4)
    feld = lambda x, y: PLAN[y][x] if 0 <= y < 11 and 0 <= x < 11 else ' '; P = lambda x, y, z=0: V((x, -y, z)); q = random.Random(2); kerne = []
    for y in range(11):
        for x in range(11):
            t = feld(x, y)
            if t == ' ': continue
            box(P(x, y, -.2), (.985, .985, .4), BODEN if (x * 7 + y * 3) % 3 else BODEN2, .012)
            for dx, dy, s in ((0, -1, (1, .08, .55)), (-1, 0, (.08, 1, .55))): # raised panels behind
                if feld(x + dx, y + dy) == ' ': box(P(x + dx * .54, y + dy * .54, .27), s, RAND, .02); box(P(x + dx * .49, y + dy * .49, .3), [v * .72 if v > .1 else .04 for v in s], KISTE, .02); box(P(x + dx * .54, y + dy * .54, .56), [v + .02 for v in s[:2]] + [.05], DECKEL, .01)
            for dx, dy, s in ((0, 1, (1, .06, .5)), (1, 0, (.06, 1, .5))):
                if feld(x + dx, y + dy) == ' ': box(P(x + dx * .5, y + dy * .5, -.5), s, RAND, .02)
            if t == '#': box(P(x, y, .39), (.94, .94, .78), KISTE, .035); box(P(x, y, .83), (.98, .98, .09), DECKEL, .025); box(P(x, y, .89), (.7, .7, .05), DECKEL, .02); box(P(x, y - .0, .4) + V((0, -.48, 0)), (.6, .03, .42), TIEF, .01); box(P(x, y, .4) + V((.48, 0, 0)), (.03, .6, .42), TIEF, .01)
            if t == 'B':
                box(P(x, y, .38), (.84, .84, .72), HOLZ, .02); box(P(x, y, .76), (.9, .9, .07), HOLZ, .015)
                for k in (-.24, .24): box(P(x + k, y, .8), (.13, .92, .035), GELB, .006)
                box(P(x, y, .66) + V((0, -.44, 0)), (.9, .03, .07), GELB, .006); box(P(x, y, .66) + V((.44, 0, 0)), (.03, .9, .07), GELB, .006)
            if t == '*': # a crystal like core() in view.js: four faces, two bright, two dark
                fl = [mat(c, .1, .25) for c in ((1, .5, .02), (1, .82, .3), (1, .36, .01), (1, .1, .0))]; E = [(0, 0, .31), (.19, .0, .02), (0, -.19, .02), (-.19, 0, .02), (0, .19, .02), (0, 0, -.27)]; o = leer(P(x, y, .56)); o.rotation_euler.z = PI / 4 + .25
                for m, a in zip(fl, ([0, 3, 2], [0, 2, 1], [5, 2, 3], [5, 1, 2])): netz([E[i] for i in a], [(0, 1, 2)], m, o)
                netz(E, [(0, 4, 3), (0, 1, 4), (5, 3, 4), (5, 4, 1)], fl[0], o); s = mat((.3, .15, .02), .2, .5); ring(P(x, y, .015), .21, .022, s); rohr(P(x, y, .012), .12, .02, s, 'z', .004); l = licht(P(x, y, .62), 0, .12, (1, .5, .03), art='POINT'); h = schein((1, .56, .05), 0, 'ball'); w = wolke(P(x, y, .5) + hin * 1.2, h); w.scale = (1, 1.15, 1); kerne.append((x, fl, s, l, h))
                for w in o.children: w.visible_shadow = False # its own light sits inside
    kerne.sort(key=lambda k: (k[0] != 1, k[0] != 5)) # left behind, right behind, in front
    # the gate of tore.py, exit, shut
    T = leer(P(10, 2) + V((0, .4, 0))); F = (.0, .8, .2); RAHMEN = mat((.06, .115, .14), .6, .42, wear=.38); BLATT = mat((.27, .33, .35), .75, .4, wear=.4); L1, L2 = mat((.01, .05, .02), 0, .4), mat((.01, .05, .02), 0, .4); K = lambda p, s, m, b=.012, rot=(0, 0, 0): box(p, s, m, b, rot, T); R = lambda p, a, d, m, n=32: rohr(p, a, d, m, 'y', .008, T, n)
    for s in (-1, 1):
        K((s * .43, 0, .5), (.13, .36, 1.0), RAHMEN); K((s * .43, 0, .05), (.17, .44, .1), TIEF); K((s * .43, 0, .72), (.15, .4, .05), BLATT); K((s * .43, -.186, .4), (.035, .02, .5), L2, .004); K((s * .43, -.19, .87), (.07, .02, .1), GELB, .004)
    K((0, 0, 1.06), (1.0, .4, .15), RAHMEN, .02); K((0, 0, 1.14), (.7, .24, .03), TIEF); K((0, -.205, 1.06), (.46, .02, .045), L1, .004); K((0, 0, .012), (.76, .4, .024), TIEF, .004)
    for i in range(7): K((0, 0, .2 + i * .115), (.76, .1, .1), BLATT, .022)
    K((0, 0, .09), (.76, .14, .12), GELB, .01); K((0, -.07, .56), (.78, .05, .09), RAHMEN); R((0, -.09, .56), .15, .07, TIEF); R((0, -.115, .56), .115, .04, L1); R((0, -.125, .56), .075, .05, TIEF); K((0, -.15, .56), (.09, .02, .025), L1, .003)
    for i in range(5): K((-.3 + i * .15, 0, .09), (.05, .146, .121), TIEF, 0, (0, .5, 0))
    hof = schein((.02, .75, .25), 0, 'ball'); o = wolke(P(10, 2) + V((0, .1, .55)) + hin * 1.2, hof); o.scale = (1.5, 1.4, 1); hof2 = schein((.05, .6, .75), 0, 'ball'); o = wolke(P(1, 9, .1) - hin * .1, hof2); o.scale = (1.5, .8, 1)
    gruen = licht(P(10, 2) + V((0, -.15, .75)), 0, .5, (.1, 1, .35), P(10, 2) + V((0, -1.2, 0)))
    M = P(5, 5.4, 0); licht(M + V((-7, 5, 11)), 700, 7, (.42, .78, .92), M); licht(M + V((7, 7, 6)), 330, 3, (.4, .8, .95), M); licht(M + V((3, -9, 6)), 90, 5, (.5, .8, .9), M)
    START = P(1, 9); licht(START + V((-1.2, 1.6, 4)), 60, .8, (.7, .92, 1), START); d = Drohne(1.19, 96); an = mat((.02, .07, .08), 0, .4); ring(START + V((0, 0, .015)), .5, .022, an); tuerkis = licht(START + V((0, 0, .08)), 0, .4, (.2, .85, 1), art='POINT'); aug = licht((0, 0, 0), 0, .3, (.3, .88, 1))
    grund = schein((.02, .09, .11), .55, 'ball', .9); o = wolke(M - hin * 14, grund); o.rotation_euler = cam.rotation_euler; o.scale = (13, 7, 1); zu = lambda a, b: math.degrees(math.atan2(b.x - a.x, a.y - b.y))
    ZIEL = [zu(START, P(*p)) for p in ((1, 4), (5, 1), (8, 8), (10, 2))]
    def bild(t):
        w = S(t, 0, 1.95); cam.data.ortho_scale = mix(5.2, 14.9, w); cam.location = mix(START + V((.5, .1, .5)), P(5.37, 5.32, 0) , w) + hin * 30
        jung = kurve(t, (0, 100), (.45, 100), (.8, 128), (1.42, 128), (1.68, ZIEL[0]), (2.02, ZIEL[0]), (2.28, ZIEL[1]), (2.62, ZIEL[1]), (2.88, ZIEL[2]), (3.3, ZIEL[2]), (3.75, 118), (4.55, 118), (4.8, ZIEL[3]), (5.35, ZIEL[3]), (5.85, 22.5)); hopp = sum(max(0, 1 - abs(t - a) / .16) for a in (1.72, 2.32, 2.92, 4.86))
        still = 1 - S(t, 6.5, 6.8); hoch = S(t, 5.5, 5.95); neig = 9 * S(t, 3.35, 3.7) * (1 - S(t, 4.4, 4.7))
        d.pose(START + V((0, 0, .47 * 1.19 + .1 + .02 * sin(t * 2.5) * still + .05 * hopp)), jung, 4 * hopp + 15 * hoch * (1 - .45 * S(t, 6.3, 6.7)), neig); d.ohr(*[mix(.32, -.06, max(hopp, S(t, 5.85, 6.05))) - .2 * feder(t, 6.0, 4, 6)] * 2); d.licht(1, 1, zwinkern(t, 1.0, 3.45, 6.0))
        vor = Matrix.LocRotScale(d.root.location, d.root.rotation_euler, None); aug.location = vor @ V((0, -.55, 0)); blick(aug, vor @ V((0, -1.1, -.6))); aug.data.energy = 3
        for i, (_, fl, s, l, h) in enumerate(kerne):
            a = S(t, 1.42 + .6 * i, 1.75 + .6 * i); glut(s, .62 * a, (1, .45, .0)); stark(h, .17 * a); l.data.energy = 24 * a
            for m, v, c in zip(fl, (.7, 1.05, .62, .6), ((1, .52, .0), (1, .72, .12), (1, .36, .0), (1, .15, .0))): glut(m, v * a, c); bsdf(m).inputs['Base Color'].default_value = [.05, .032, .01, 1]
        a = S(t, 4.5, 4.95); glut(L1, 1.2 * a, F); glut(L2, .9 * a, F); stark(hof, .1 * a); gruen.data.energy = 34 * a; a = S(t, 6.2, 6.6); glut(an, .95 * a, (.1, .75, .95)); stark(hof2, .28 * a); tuerkis.data.energy = 9 * a
    return bild

SCHUESSE = {'1-luke': (luke, 72, 'AgX', .6), '2-halle': (halle, 54, 'AgX', .7), '3-sanft': (sanft, 98, 'AgX', .7), '4-fenster': (fenster, 66, 'AgX', .7), '5-vera': (vera, 58, 'AgX', .5), '6-auftrag': (auftrag, 96, 'AgX', .7)}

# ---- rendering
def technik(sicht, belichtung):
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.samples = SAMPLES; c.use_denoising = True; c.seed = 3; c.max_bounces = 5; c.diffuse_bounces = 2; c.glossy_bounces = 3; c.transparent_max_bounces = 24; c.sample_clamp_indirect = 3; c.adaptive_threshold = .03; c.caustics_reflective = c.caustics_refractive = False # the same seed always: grain that stands still is no flicker
    sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y = 640, 360; sc.view_settings.view_transform = sicht; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = belichtung; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGB'
    t = bpy.data.node_groups.new('c', 'CompositorNodeTree'); t.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor'); a = t.nodes.new('CompositorNodeRLayers'); g = t.nodes.new('CompositorNodeGlare'); o = t.nodes.new('NodeGroupOutput') # light spills a little
    g.inputs['Type'].default_value = 'Bloom'; g.inputs['Threshold'].default_value = .55; g.inputs['Strength'].default_value = .65; g.inputs['Size'].default_value = .55; t.links.new(a.outputs['Image'], g.inputs['Image']); t.links.new(g.outputs[0], o.inputs[0]); sc.compositing_node_group = t; sc.render.use_compositing = True
def stoerung(datei, k): # Vera's picture jumps back: torn lines, the first picture after the jump too bright
    b = bpy.data.images.load(datei); w, h = b.size; p = np.empty(w * h * 4, np.float32); b.pixels.foreach_get(p); p = p.reshape(h, w, 4); z = np.random.default_rng(k); y = 0
    while y < h: n = int(z.integers(3, 34)); p[y:y + n, :, :3] = np.roll(p[y:y + n, :, :3], int(z.normal(0, (10, 34, 7)[k])) if z.random() < .75 else 0, 1); y += n
    p[:, :, 0] = np.roll(p[:, :, 0], (2, 6, 1)[k], 1); p[::2, :, :3] *= .86; p[:, :, :3] = np.clip(p[:, :, :3] * (1.1, 1.5, 1.05)[k] + (0, .07, 0)[k], 0, 1); b.pixels.foreach_set(p.ravel()); b.filepath_raw = datei; b.file_format = 'PNG'; b.save(); bpy.data.images.remove(b)
def zustand(): # two pictures in which nothing differs need only one
    bpy.context.view_layer.update(); z = lambda M: tuple(round(v, 5) for q in M for v in q); return hash((sc.camera.name, sc.camera.data.ortho_scale, sc.camera.data.shift_y) + tuple((o.name, o.hide_render, z(o.matrix_world), round(o.data.energy, 3) if o.type == 'LIGHT' else 0) for o in sc.objects if not o.hide_render) + tuple(round(n.inputs['Emission Strength'].default_value, 4) if n.type == 'BSDF_PRINCIPLED' else round(n.outputs[0].default_value, 4) for m in bpy.data.materials if m.node_tree for n in m.node_tree.nodes if n.type in ('BSDF_PRINCIPLED', 'VALUE')))
for name in SCHUESSE if WAS == 'alle' else WAS.split(','):
    bau, n, sicht, hell = SCHUESSE[name]; ordner = f'{W}/{name}'; os.makedirs(ordner, exist_ok=True); fehlt = [i for i in (NUR or range(n)) if 0 <= i < n and not os.path.exists(f'{ordner}/{i:04}.png')]
    if not fehlt: continue
    bild = bau(); technik(sicht, hell); fertig = {}
    for i in fehlt:
        t0, c0 = time.time(), time.process_time(); bild(i / FPS); z = zustand(); ziel = f'{ordner}/{i:04}.png'; halb = f'{ordner}/halb-{os.getpid()}.png'
        if z in fertig: shutil.copy(fertig[z], halb)
        else: sc.render.filepath = halb; bpy.ops.render.render(write_still=True)
        if name == '5-vera' and 4 <= i <= 6: stoerung(halb, i - 4)
        else: fertig[z] = ziel
        os.replace(halb, ziel); print(f'BILD {name} {i} {time.time() - t0:.1f}s, cpu {time.process_time() - c0:.1f}s', flush=True)
