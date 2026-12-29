"""Tube, bolt, levers and panes: python post.py <work folder> [samples] [rohr mund klappe fan riegel deckel hebel glas]
Everything of the tube stands on a block (lid at .9): rohr<two of n o s w> a piece between these sides, mund<side of the tube><side
it is served from> an opening with the glass bowl a key core rattles in, klappe0 shut, klappe1 open (tube runs n to s), fan0 to
fan2 the rotor. riegel0 to riegel3: the hatch in the floor with a place for a key core, shut to open. deckel0 to deckel6: a large one with six
bolts, so many of them are drawn back, deckel7 and deckel8 it opens. hebel0 to hebel2: a lever up, half way, pulled. glas: a
block of glass. Needs bpy, numpy, Pillow. Same camera and scale as the models: 160 pixels are one field, o is +x in a level, s is +y.
"""
import bpy, math, os, sys
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [48])[2]); WAS = sys.argv[3:]
ART = os.path.dirname(os.path.abspath(__file__)) + '/../art/'; os.makedirs(W, exist_ok=True)
def neu():
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .09, .11, 1)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.render.threads_mode = 'FIXED'; sc.render.threads = 2; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
def mat(col, metal=0, rough=.5, glow=0, fleck=None, scale=6, rau=0): # fleck: a second colour in cloudy patches, rau: how rough the surface feels
    m = bpy.data.materials.new('m'); m.use_nodes = True; T = m.node_tree; b = next(n for n in T.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
    if fleck or rau:
        o = T.nodes.new('ShaderNodeTexCoord'); n = T.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 9; T.links.new(o.outputs['Object'], n.inputs['Vector'])
        if fleck:
            r = T.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .44; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = (*col, 1); r.color_ramp.elements[1].color = (*fleck, 1)
            T.links.new(n.outputs['Fac'], r.inputs[0]); T.links.new(r.outputs[0], b.inputs['Base Color'])
        if rau: u = T.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = rau; u.inputs['Distance'].default_value = .02; T.links.new(n.outputs['Fac'], u.inputs['Height']); T.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def put(o, m, to=None):
    o.data.materials.append(m); o.parent = to; return o
def kasten(p, s, m, rot=(0, 0, 0), r=.014, to=None):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL'); b.width = min(r, min(s) * .45); b.segments = 3; return put(o, m, to)
def rund(p, r, m, e=.72, rot=(0, 0, 0), to=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=128, ring_count=64, radius=1); o = bpy.context.object; f = lambda v: math.copysign(abs(v) ** e, v)
    for v in o.data.vertices: v.co = Vector((f(v.co.x) * r[0], f(v.co.y) * r[1], f(v.co.z) * r[2]))
    for q in o.data.polygons: q.use_smooth = True
    o.location = p; o.rotation_euler = rot; return put(o, m, to)
def rohr(a, b, r, m, to=None, r2=None, seg=32):
    a = Vector(a); b = Vector(b); d = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r if r2 is None else r2, depth=d.length, location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object
    for q in o.data.polygons: q.use_smooth = len(q.vertices) == 4
    return put(o, m, to)
def ring(p, r, d, m, rot=(0, 0, 0), to=None):
    bpy.ops.mesh.primitive_torus_add(location=p, major_radius=r, minor_radius=d, major_segments=48, minor_segments=12, rotation=rot); o = bpy.context.object
    for q in o.data.polygons: q.use_smooth = True
    return put(o, m, to)
def leer(p, rot=(0, 0, 0), to=None):
    o = bpy.data.objects.new('r', None); sc.collection.objects.link(o); o.location = p; o.rotation_euler = rot; o.parent = to; return o
def licht(p, e, size, col, ziel=(0, 0, .4), art='AREA'):
    l = bpy.data.lights.new('l', art); l.energy = e; l.color = col
    if art == 'AREA': l.size = size
    else: l.shadow_soft_size = size
    o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector(ziel) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
def draussen(): licht((-1.5, 1, 4.5), 150, 1.6, (.85, .95, 1)); licht((4, -1, 2.4), 70, 1.6, (.8, .92, 1)); licht((1, -4, 2.4), 80, 1.6, (1, .95, .9))
def kamera(breite, ziel): # width in fields, what is in the middle of the picture
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = breite; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30); ziel = Vector(ziel)
    o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.resolution_x = sc.render.resolution_y = round(breite * 160)
def bild(name):
    sc.render.filepath = f'{W}/{name}.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image
    b = Image.open(f'{W}/{name}.png').convert('RGBA')
    b.save(f'{ART}{name}.webp', quality=88, method=6)

R = {'n': Vector((0, 1, 0)), 's': Vector((0, -1, 0)), 'o': Vector((1, 0, 0)), 'w': Vector((-1, 0, 0))}; DACH = (0, 0, .75); H = 1.13 # height of the tube
def glas(col=(.55, .85, .92), mitte=.10, rand=.75): # clear in the middle, bright at the edge, so that a key core in it is always seen
    m = bpy.data.materials.new('g'); m.use_nodes = True; T = m.node_tree; T.nodes.clear(); a = T.nodes.new('ShaderNodeOutputMaterial'); x = T.nodes.new('ShaderNodeMixShader'); t = T.nodes.new('ShaderNodeBsdfTransparent'); p = T.nodes.new('ShaderNodeBsdfPrincipled'); l = T.nodes.new('ShaderNodeLayerWeight'); r = T.nodes.new('ShaderNodeMapRange')
    p.inputs['Base Color'].default_value = (*col, 1); p.inputs['Roughness'].default_value = .08; p.inputs['Emission Color'].default_value = (*col, 1); p.inputs['Emission Strength'].default_value = .12; l.inputs['Blend'].default_value = .35
    r.inputs['To Min'].default_value = mitte; r.inputs['To Max'].default_value = rand; T.links.new(l.outputs['Facing'], r.inputs[0]); T.links.new(r.outputs[0], x.inputs[0]); T.links.new(t.outputs[0], x.inputs[1]); T.links.new(p.outputs[0], x.inputs[2]); T.links.new(x.outputs[0], a.inputs[0]); return m
def stoffe():
    global STAHL, HELL, DUNKEL, GELB, GLAS, LAMPE, MATT, WARM, ROT
    STAHL = mat((.13, .18, .205), .55, .42, fleck=(.075, .095, .105), scale=6, rau=.12); HELL = mat((.42, .47, .49), .75, .36, fleck=(.23, .20, .17), scale=9); DUNKEL = mat((.012, .017, .021), .3, .5)
    GELB = mat((.72, .35, .03), .15, .5, fleck=(.34, .16, .04), scale=8); GLAS = glas(); LAMPE = mat((1, .55, .04), 0, .4, 5); MATT = mat((.30, .15, .02), .1, .35); WARM = mat((1, .66, .22), 0, .5, 5); ROT = mat((.62, .05, .02), .1, .45, fleck=(.33, .03, .015), scale=8)
def fertig(name, breite=2.4, ziel=(0, 0, .36)): draussen(); kamera(breite, ziel); bild(name)
def start(): neu(); stoffe()
def schelle(p, r, quer): # a clamp around the tube, it stands on the lid
    rohr(p - quer * .035, p + quer * .035, .225, STAHL); ring(p, .225, .022, HELL, quer.to_track_quat('Z', 'Y').to_euler()); kasten((p.x, p.y, (.9 + p.z - .1) / 2 + .02), (.16, .16, .16), DUNKEL)
def rohrglas(a, b): # glass without lids at its ends, so that the pieces join
    a = Vector(a); b = Vector(b); d = b - a; bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.19, depth=d.length, end_fill_type='NOTHING', location=(a + b) / 2, rotation=d.to_track_quat('Z', 'Y').to_euler()); o = bpy.context.object
    for q in o.data.polygons: q.use_smooth = True
    return put(o, GLAS)
def halb(d, von=0, bis=.5): rohrglas(R[d] * von + Vector((0, 0, H)), R[d] * bis + Vector((0, 0, H)))
def stueck(ab):
    start(); a, b = ab; m = Vector((0, 0, H))
    if R[a] == -R[b]: rohrglas(R[a] * .5 + m, R[b] * .5 + m); [schelle(R[q] * .30 + m, 0, R[q]) for q in ab]
    else: # a bend of steel, the glass goes on behind it
        for q in ab: halb(q, .22); schelle(R[q] * .24 + m, 0, R[q])
        o = (R[a] + R[b]) * .24; u, v = R[a], R[b]; N = 12; K = 32; V = []
        for i in range(N + 1): # a quarter of a ring
            w = i * math.pi / 2 / N; q = o + m - u * .24 * math.sin(w) - v * .24 * math.cos(w); aus = -(u * math.sin(w) + v * math.cos(w)); V += [q + aus * .19 * math.cos(k * math.tau / K) + Vector((0, 0, .19 * math.sin(k * math.tau / K))) for k in range(K)]
        me = bpy.data.meshes.new('b'); me.from_pydata(V, [], [(i * K + k, i * K + (k + 1) % K, (i + 1) * K + (k + 1) % K, (i + 1) * K + k) for i in range(N) for k in range(K)]); x = bpy.data.objects.new('b', me); sc.collection.objects.link(x)
        for q in me.polygons: q.use_smooth = True
        put(x, GLAS)
        kasten((0, 0, .93), (.3, .3, .06), DUNKEL)
    fertig('rohr' + ab, ziel=DACH)
def mund(von, zu):
    start(); d = R[zu]; q = Vector((-d.y, d.x, 0)); m = Vector((0, 0, H)); aus = d.to_track_quat('Z', 'Y').to_euler()
    halb(von, .3); schelle(R[von] * .40 + m, 0, R[von])
    # the bowl: a cage of glass, a key core in it stands out in the open
    kasten((0, 0, .925), (.74, .74, .05), STAHL); rohr((0, 0, .94), (0, 0, 1.0), .33, DUNKEL, seg=48); ring((0, 0, 1.0), .33, .03, GELB); rund((0, 0, 1.20), (.32, .32, .27), GLAS, 1); ring((0, 0, 1.47), .07, .022, HELL)
    # the chute in front of the wall and the round opening at the height of a drone
    kasten(d * .40 + Vector((0, 0, .90)), (.40, .40, .10), STAHL); kasten(d * .53 + Vector((0, 0, .60)), tuple(abs(d[i]) * .16 + abs(q[i]) * .62 + (.62 if i == 2 else 0) for i in range(3)), STAHL, r=.05)
    p = d * .61 + Vector((0, 0, .58)); rohr(p, p + d * .05, .255, HELL, seg=48); rohr(p + d * .045, p + d * .065, .185, DUNKEL, seg=48); ring(p + d * .06, .215, .032, LAMPE, aus)
    for i in range(4): w = i * math.pi / 2 + math.pi / 4; rund(p + d * .01 + q * .27 * math.cos(w) + Vector((0, 0, .27 * math.sin(w))), (.03, .03, .03), HELL, 1)
    fertig('mund' + von + zu, ziel=DACH)
def klappe(offen):
    start(); m = Vector((0, 0, H))
    for d in 'ns': halb(d, .10); schelle(R[d] * .42 + m, 0, R[d])
    z = .50 if offen else 0 # a blade that falls from above
    for s in (-1, 1): kasten((s * .30, 0, 1.30), (.10, .20, .84), STAHL); kasten((s * .30, 0, .93), (.16, .26, .06), DUNKEL)
    kasten((0, 0, 1.76), (.74, .22, .12), STAHL)
    kasten((0, 0, 1.13 + z), (.50, .07, .50), GELB if not offen else GELB, r=.02)
    for i in (-1, 0, 1): kasten((i * .16, 0, 1.13 + z), (.055, .075, .46), DUNKEL, (0, .6, 0), .004)
    L = LAMPE if offen else MATT
    kasten((.36, 0, 1.52), (.05, .13, .13), DUNKEL); rund((.39, 0, 1.52), (.035, .05, .05), L, 1); rohr((0, -.10, 1.76), (0, -.125, 1.76), .055, DUNKEL); rund((0, -.13, 1.76), (.05, .03, .05), L, 1)
    rohr((-.30, -.10, 1.60), (-.30, -.10, .92), .022, DUNKEL) # where the cable goes up
    fertig(f'klappe{int(offen)}', ziel=DACH)
def fan(i): # blows to the north
    start(); kasten((0, .02, .94), (.80, .62, .08), STAHL); kasten((0, .0, 1.20), (.72, .44, .52), STAHL, r=.05)
    for y in (-1,):
        p = Vector((0, y * .23, 1.20)); rohr(p, p + Vector((0, y * .05, 0)), .245, HELL, seg=48); rohr(p + Vector((0, y * .045, 0)), p + Vector((0, y * .055, 0)), .215, DUNKEL, seg=48)
        for k in range(5): w = (k + i / 3) * math.tau / 5; kasten(p + Vector((math.cos(w) * .115, y * .065, math.sin(w) * .115)), (.17, .02, .085), GELB, (.35, -w, 0), .008)
        rund(p + Vector((0, y * .07, 0)), (.05, .04, .05), HELL, 1); [ring(p + Vector((0, y * .095, 0)), r, .008, HELL, (math.pi / 2, 0, 0)) for r in (.10, .17, .235)]; [kasten(p + Vector((0, y * .095, 0)), (.47, .012, .014), HELL, (0, k * math.pi / 3, 0), .003) for k in range(3)]
    halb('n', .2); schelle(Vector((0, .36, H)), 0, R['n'])
    for z in range(4): kasten((.365, 0, 1.04 + z * .09), (.015, .30, .035), DUNKEL, r=.003)
    fertig(f'fan{i}', ziel=DACH)
def riegel(i): # the hatch in the floor of one field: a bar with the place for the key core, two doors under it
    start(); u = (0, .5, 1, 1)[i]; v = (0, 0, .5, 1)[i]
    rohr((0, 0, 0), (0, 0, .07), .47, STAHL, seg=64); ring((0, 0, .07), .45, .028, GELB)
    for k in range(12): w = k * math.tau / 12; rund((.45 * math.cos(w), .45 * math.sin(w), .09), (.018, .018, .014), HELL, 1)
    rohr((0, 0, .06), (0, 0, .076), .39, WARM if i else DUNKEL, seg=64)
    if i: licht((0, 0, .2), 6 * i, .2, (1, .7, .3), art='POINT')
    for s in (-1, 1): # half discs that slide apart
        bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.385, depth=.05, location=(0, 0, .10)); o = bpy.context.object
        import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.bisect_plane(b, geom=b.verts[:] + b.edges[:] + b.faces[:], plane_co=(0, 0, 0), plane_no=(0, -s, 0), clear_outer=True); bmesh.ops.holes_fill(b, edges=b.edges[:]); b.to_mesh(o.data); b.free()
        o.location.y = s * .33 * v; o.scale.y = 1 - .62 * v; put(o, HELL); kasten((0, s * (.02 + .40 * v), .128), (.70 - .3 * v, .03, .012), GELB, r=.003)
    x = .62 * u # the bar slides out to the back
    kasten((0 - x, 0, .16), (.96 - .5 * u, .17, .09), ROT if not i else GELB, r=.025); [kasten((s * .47, 0, .13), (.10, .30, .20), STAHL) for s in (-1, 1)]
    if i < 1: rohr((0, 0, .18), (0, 0, .26), .20, STAHL, seg=48); ring((0, 0, .26), .165, .032, LAMPE); rohr((0, 0, .255), (0, 0, .27), .13, DUNKEL, seg=48)
    fertig(f'riegel{i}')
def deckel(i): # two fields wide, on a plinth: six bolts hold the lid, one is drawn back for every second
    start(); n = min(i, 6); auf = max(0, i - 6) / 2
    rohr((0, 0, -.8), (0, 0, .34), .98, STAHL, seg=96); [ring((0, 0, -.1 - .25 * k), .985, .02, DUNKEL) for k in range(3)]; rohr((0, 0, .30), (0, 0, .42), .92, DUNKEL, seg=96); ring((0, 0, .40), .90, .045, HELL)
    if auf: rohr((0, 0, .40), (0, 0, .43), .70, WARM, seg=64); licht((0, 0, .7), 30 * auf, .4, (1, .72, .35), art='POINT')
    e = leer((-.50, .50, .46), (0, 0, 0)); g = leer((0, 0, 0), to=e); e.rotation_mode = 'AXIS_ANGLE'; e.rotation_axis_angle = (-1.15 * auf, 1, 1, 0)
    D = Vector((.50, -.50, 0)); rohr(D + Vector((0, 0, -.03)), D + Vector((0, 0, .07)), .72, HELL, e, seg=96); rohr(D + Vector((0, 0, .06)), D + Vector((0, 0, .10)), .58, STAHL, e, seg=96); ring(D + Vector((0, 0, .10)), .40, .035, GELB, to=e); rohr(D + Vector((0, 0, .09)), D + Vector((0, 0, .15)), .16, HELL, e); [rohr(D + Vector((math.cos(w) * .36, math.sin(w) * .36, .12)), D - Vector((math.cos(w) * .36, math.sin(w) * .36, -.12)), .03, HELL, e) for w in (.4, 1.45, 2.5)]
    for s in (-.18, .18): kasten(Vector((-.60, .60, .46)) + Vector((s, s, 0)) , (.16, .16, .16), STAHL, (0, 0, math.pi / 4))
    for k in range(6): # clockwise in the picture, beginning at the back
        w = math.radians(100 - k * 60); d = Vector((math.cos(w), math.sin(w), 0)); frei = k < n; rot = (0, 0, w)
        kasten(d * .93 + Vector((0, 0, .50)), (.24, .28, .22), STAHL, rot); kasten(d * (.95 if frei else .72) + Vector((0, 0, .54)), (.42 if not frei else .26, .15, .13), GELB if frei else ROT, rot, .02)
        p = d * .93 + Vector((0, 0, .62)); rohr(p, p + Vector((0, 0, .03)), .085, DUNKEL); rund(p + Vector((0, 0, .035)), (.066, .066, .045), LAMPE if frei else MATT, 1)
    fertig(f'deckel{i}', 3.6, (0, 0, .5))
def hebel(i): # stands at the left corner of its field, so that a drone on it does not hide it
    start(); q = Vector((-.40, -.40, 0)) # left in the picture
    kasten(q + Vector((0, 0, .04)), (.30, .30, .08), DUNKEL); kasten(q + Vector((0, 0, .36)), (.20, .20, .60), STAHL, r=.03); kasten(q + Vector((0, 0, .70)), (.26, .26, .12), HELL)
    for k in range(4): kasten(q + Vector((.0, .0, .16 + k * .11)), (.206, .206, .035), GELB if k % 2 else DUNKEL, r=.003)
    w = (1.10, .35, -.55)[i]; quer = Vector((1, 1, 0)).normalized(); p = q + Vector((0, 0, .74)) + Vector((.13, -.13, 0)); a = quer * math.cos(w) + Vector((0, 0, math.sin(w))); a.normalize()
    rohr(p - Vector((.05, -.05, 0)), p + Vector((.05, -.05, 0)), .11, DUNKEL); ring(p + Vector((.05, -.05, 0)), .09, .02, HELL, Vector((1, -1, 0)).to_track_quat('Z', 'Y').to_euler())
    rohr(p, p + a * .46, .034, HELL); rohr(p + a * .30, p + a * .56, .062, ROT); rund(p + a * .58, (.085, .085, .085), ROT, 1)
    f = p - quer * .16 + Vector((0, 0, -.02)); z = p - quer * .02 - a * .10 # the spring that pulls it back
    for k in range(7): t = k / 6; ring(f + Vector((0, 0, -.30)) * (1 - t) + (z - f) * t, .045, .011, HELL)
    fertig(f'hebel{i}')
def scheibe():
    start(); G = glas((.50, .84, .92), .07, .36) # no floor of its own: the light that falls through stays visible
    for s in (-1, 1): kasten((s * .455, 0, .08), (.08, .98, .16), STAHL, r=.02); kasten((0, s * .455, .08), (.98, .08, .16), STAHL, r=.02)
    for x in (-1, 1):
        for y in (-1, 1): kasten((x * .46, y * .46, .50), (.07, .07, .80), STAHL)
    for s in (-1, 1): kasten((s * .46, 0, .90), (.07, .98, .06), HELL); kasten((0, s * .46, .90), (.98, .07, .06), HELL)
    kasten((0, 0, .52), (.90, .90, .70), G, r=.01)
    S = glas((.80, .97, 1), .20, .30) # what it mirrors
    for u, b in ((-.22, .12), (.02, .05)): kasten((u, -.458, .54), (b, .004, .74), S, (0, .45, 0), .001); kasten((.458, u, .54), (.004, b, .74), S, (.45, 0, 0), .001)
    fertig('glas')
ALLE = {'rohr': lambda: [stueck(k) for k in ('ow', 'ns', 'so', 'sw', 'no')], 'mund': lambda: [mund(*k) for k in ('no', 'ws')], 'klappe': lambda: [klappe(k) for k in (0, 1)], 'fan': lambda: [fan(k) for k in range(3)],
    'riegel': lambda: [riegel(k) for k in range(4)], 'deckel': lambda: [deckel(k) for k in range(9)], 'hebel': lambda: [hebel(k) for k in range(3)], 'glas': scheibe}
for k in WAS or ALLE: ALLE[k]()
