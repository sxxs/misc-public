"""Things that somebody left in the station: python spuren.py <work folder> [samples] [werk | decke | kran | zug]
werk: the room behind a pane (mission 12). ../art/werk.webp is the lit room with a guard on the bench, werkteil0 and werkteil1 its
module without and with power, werkarm what moves in there: always dark and out of focus. view.js moves them behind the pane.
kran: the crane the empty guard hangs on (mission 11), ../art/kran.webp, it stands on the block behind her field and reaches over it;
../art/haken.webp the hook alone, at the place where it holds ../art/haengt14.webp (drohne.py). view.js draws the chain between them.
schaltuch: a woollen cloth tied round the tube (mission 16), ../art/rohrtuch.webp.
decke: a pillow, two blankets and a mug on the floor (mission 13), ../art/decke.webp. The cloth is simulated.
zug: a knitted hat (../art/muetze.webp) and a scarf on a pipe, hanging still (schal0) and in the wind (schal1 to schal6, one flutter), mission 14.
kessel, leine, becher, tisch, bord, dose: missions 18 and 20: the stove the big core belongs in (../art/kessel.webp, its door looks
along x), a pipe on a wall with two gloves (leine1) and without (leine0), a mug, a table laid for one, a shelf with tins and one tin that rolls (dose0 to dose5).
luefter, luke: the fans of missions 14 and 15 (luefter0 to 3, laeufer0 to 5), the hatches of mission 20 (lukew, lukes).
schrank, spule, buerste, drehkreuz, gelaender, rad, portal, waage, ladung, fach, huelse, stapel, wischer, tafel, bank: what the rooms beside the ways home are for (missions 2 to 16).
Needs bpy, numpy, Pillow. Same camera and scale as the models: 160 pixels are one field. x runs like x in a level, y like -y.
"""
import bpy, math, os, random, sys
import numpy as np
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [48])[2]); WAS = sys.argv[3:] or ['werk', 'decke']
ART = os.path.dirname(os.path.abspath(__file__)) + '/../art/'; os.makedirs(W, exist_ok=True)
def neu():
    global sc
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .09, .11, 1)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'High Contrast'; sc.view_settings.exposure = .3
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
def bild(name, nur=None, weich=0): # nur: only these can be seen
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE'): o.hide_render = nur is not None and o not in nur or nur is None and o in EXTRA
    sc.render.filepath = f'{W}/{name}.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image, ImageFilter
    b = Image.open(f'{W}/{name}.png').convert('RGBA')
    if weich: b = b.filter(ImageFilter.GaussianBlur(weich))
    b.save(f'{ART}{name}.webp', quality=88, method=6)
EXTRA = set()
def alle(o): return [o, *o.children_recursive]
def werk():
    # 0,0,0 is the middle of the front, on the floor. The room is 2 fields wide and .85 deep, the pane looks along -y.
    neu(); B = 1.0; T = .85; H = 1.92; U, O = .44, 1.70 # half width, depth, height, lower and upper edge of the pane
    INNEN = mat((.20, .175, .13), .1, .7, fleck=(.115, .10, .08), scale=4, rau=.3); WAND = mat((.045, .07, .085), .5, .5, fleck=(.09, .085, .07), scale=3.2, rau=.25); AUSSEN = mat((.06, .095, .118), .55, .42, fleck=(.035, .05, .06), scale=4, rau=.15); RAND = mat((.17, .22, .25), .7, .38); DUNKEL = mat((.012, .017, .02), .4, .5)
    HOLZ = mat((.17, .085, .035), 0, .7, fleck=(.10, .05, .022), scale=9, rau=.3); STAHL = mat((.45, .50, .53), .8, .34); OCKER = mat((.62, .26, .03), 0, .5); ROST = mat((.36, .11, .025), .3, .65, fleck=(.17, .06, .02), scale=11)
    WEISS = mat((.62, .66, .69), .05, .34); SCHWARZ = mat((.006, .01, .014), .1, .22); GRAU = mat((.05, .065, .075), .5, .4)
    # shell
    kasten((0, T + .03, H / 2), (2 * B - .06, .06, H), INNEN); kasten((-B + .03, T / 2, H / 2), (.06, T, H), INNEN); kasten((B - .04, T / 2 + .02, H / 2), (.06, T + .06, H), AUSSEN, r=.004)
    for y, z, h in ((.13, 1.38, .8), (.62, 1.38, .8)): kasten((B + .005, y + .05, z), (.02, .42, h), WAND); [rund((B + .02, y + .05 + a * .17, z + b * .34), (.01, .014, .014), STAHL, 1) for a in (-1, 1) for b in (-1, 1)]
    for i in range(3): kasten((0, T, .75 + i * .4), (2 * B - .1, .012, .012), DUNKEL); kasten((-B + .06, T / 2, .75 + i * .4), (.012, T, .012), DUNKEL); kasten((0, T / 2, .035), (2 * B - .1, T - .02, .06), DUNKEL)
    kasten((0, T / 2, H + .03), (2 * B + .06, T + .1, .07), AUSSEN); kasten((0, T / 2, H + .075), (1.5, .5, .04), DUNKEL)
    for i in range(6): kasten((-.6 + i * .24, T / 2, H + .10), (.10, .46, .02), GRAU, r=.006)
    kasten((0, -.02, U / 2), (2 * B - .08, .08, U), AUSSEN); kasten((0, -.02, (O + H) / 2), (2 * B - .08, .08, H - O), AUSSEN)
    for s in (-1, 1): kasten((s * (B - .05), -.02, H / 2), (.10, .09, H), AUSSEN, r=.008)
    kasten((0, -.05, U - .02), (2 * B, .10, .05), RAND); kasten((0, -.05, O + .015), (2 * B - .1, .07, .04), RAND) # sill, lintel
    for s in (-1, 1): kasten((s * (B - .1), -.05, (U + O) / 2), (.035, .06, O - U), RAND)
    for i in range(5): kasten((-.72 + i * .36, -.065, .20), (.25, .015, .19), WAND); [rund((-.72 + i * .36 + k * .1, -.078, .27), (.011, .008, .011), STAHL, 1) for k in (-1, 1)]
    for i in range(9): kasten((-.88 + i * .22, -.066, H - .08), (.085, .008, .035), OCKER, rot=(0, .5, 0), r=.003) # worn warning stripes
    # inside: bench, lamp, hooks with red parts, tools
    kasten((.02, .42, .40), (1.72, .62, .06), HOLZ); [kasten((x, y, .2), (.06, .06, .36), GRAU) for x in (-.78, .8) for y in (.2, .66)]
    ROT = mat((.20, .006, .009), .1, .3, .05); ROTHELL = mat((1, .045, .035), 0, .4, 3.2)
    def teil(p, rot, an=False, to=None): # what the guards wear on their faces: a dark tube with the red eye
        e = leer(p, rot, to); rohr((0, .03, 0), (0, -.075, 0), .128, SCHWARZ, e, seg=48); ring((0, -.075, 0), .112, .018, GRAU, (math.pi / 2, 0, 0), e); rohr((0, -.07, 0), (0, -.092, 0), .088, ROTHELL if an else ROT, e, seg=48); ring((0, -.094, 0), .056, .006, ROT if an else SCHWARZ, (math.pi / 2, 0, 0), e)
        for k in (-1, 1): kasten((k * .15, .0, 0), (.09, .05, .05), GRAU, to=e)
        return e
    def haken(p, d): # a hook on the wall, d points into the room
        d = Vector(d); p = Vector(p); rohr(p, p + d * .12, .012, STAHL); rohr(p + d * .12, p + d * .12 + Vector((0, 0, .05)), .012, STAHL)
    for y, z in ((.18, 1.18), (.55, 1.30)): haken((-B + .06, y, z + .10), (1, 0, 0)); teil((-B + .15, y, z), (0, 0, math.pi / 2 - .25))
    for x, z in ((-.62, 1.02), (.52, .92)): haken((x, T, z + .10), (0, -1, 0)); teil((x, T - .09, z), (0, 0, .3))
    kasten((-.12, T - .02, .84), (.52, .03, .035), GRAU)
    for i, l in enumerate((.17, .23, .14, .20)): rohr((-.30 + i * .12, T - .05, .84), (-.30 + i * .12, T - .05, .84 - l), .012, STAHL); kasten((-.30 + i * .12, T - .05, .84 - l), (.045, .02, .05), ROST if i % 2 else OCKER)
    rohr((.30, .30, O + .2), (.30, .30, 1.60), .008, DUNKEL); rohr((.30, .30, 1.62), (.30, .30, 1.52), .05, ROST, r2=.15)
    BIRNE = mat((1, .62, .24), 0, .5, 9); rund((.30, .30, 1.50), (.045, .045, .04), BIRNE, 1); licht((.30, .28, 1.44), 15, .10, (1, .66, .34), art='POINT'); licht((-.2, .12, 1.66), 16, .6, (1, .74, .44), (-.25, .6, .6))
    # things on the bench
    kasten((-.70, .30, .46), (.20, .14, .07), ROST, (0, 0, .3)); rohr((-.72, .52, .43), (-.72, .52, .53), .05, STAHL); rohr((.72, .20, .445), (.52, .13, .445), .014, STAHL); rohr((.60, .62, .43), (.60, .62, .56), .06, GRAU)
    for i in range(5): rund((.55 + .06 * i, .22 + .03 * (i % 3), .438), (.013, .013, .009), STAHL, 1)
    # a guard of the second kind (wachen.py): leans back on a block, its face up to the pane. What shines in the plate is drawn by view.js
    HUELLE = mat((.085, .095, .10), .1, .66, fleck=(.045, .038, .03), scale=5, rau=.25); BLECH = mat((.27, .32, .33), .35, .5, fleck=(.16, .10, .06), scale=9); STATION = mat((.62, .27, .08), .1, .5, fleck=(.30, .11, .03), scale=9); KABEL = mat((.32, .035, .02), .1, .5)
    kasten((-.08, .64, .52), (.5, .16, .2), GRAU, (-.35, 0, 0)); g = leer(GUARD, (-.42, 0, .50)); K = leer((0, 0, -.455), to=g)
    rund((0, 0, .47), (.33, .295, .26), HUELLE, to=K); rund((0, -.215, .435), (.285, .125, .185), SCHWARZ, .62, (.1, 0, 0), K); rund((0, 0, .205), (.205, .195, .075), SCHWARZ, .75, to=K)
    for s in (-1, 1):
        rund((s * .195, .02, .765), (.047, .05, .098), HUELLE, .8, (0, s * .2, 0), K); rund((s * .194, -.022, .755), (.036, .032, .082), SCHWARZ, .8, (0, s * .2, 0), K)
        rohr((s * .28, .02, .45), (s * .35, .02, .45), .095, SCHWARZ, K); rohr((s * .33, .02, .45), (s * .36, .02, .45), .07, GRAU, K); rund((s * .285, -.03, .245), (.07, .078, .092), HUELLE, .8, to=K)
    def modul(p, rot, an=False): # what will be screwed on its head, p: the place of the lens
        e = leer(p, rot); m = Vector(LINSE); q = lambda *v: Vector(v) - m
        rohr(q(0, -.24, .665), q(0, -.315, .665), .122, STATION, e, seg=48); rohr(q(0, -.30, .665), q(0, -.335, .665), .108, SCHWARZ, e, seg=48); rohr(q(0, -.32, .665), q(0, -.345, .665), .090, ROTHELL if an else ROT, e, seg=48); ring(q(0, -.347, .665), .056, .006, ROT if an else SCHWARZ, (math.pi / 2, 0, 0), e)
        kasten(q(0, -.21, .75), (.11, .18, .03), STATION, (-.55, 0, 0), .006, e); kasten(q(0, .045, .80), (.19, .235, .085), STATION, to=e); kasten(q(0, .045, .848), (.15, .19, .016), BLECH, r=.005, to=e)
        rohr(q(-.045, .095, .85), q(-.045, .095, .95), .016, STAHL, e); rund(q(-.045, .095, .982), (.034, .034, .036), ROTHELL if an else ROT, .9, to=e)
        for s in (-1, 1): kasten(q(s * .205, .135, .715), (.24, .05, .02), BLECH, (0, s * .75, 0), .005, e); kasten(q(s * .315, .135, .60), (.03, .075, .06), STATION, (0, s * .35, 0), .006, e)
        for a, b in (((.09, .1, .80), (.24, .15, .77)), ((.24, .15, .77), (.36, .11, .62)), ((.36, .11, .62), (.375, .04, .47))): rohr(q(*a), q(*b), .0155, KABEL, e); rund(q(*b), (.0155,) * 3, KABEL, 1, to=e)
        return e
    draussen(); kamera(3.2, MITTE)
    # what moves: the part, turned as it will sit on the face, and the dark arm that holds it
    bpy.context.view_layer.update(); M = K.matrix_world; ort = M @ Vector(LINSE); dreh = M.to_euler()
    a, b = modul(ort, dreh), modul(ort, dreh, True); SCHATTEN = mat((.004, .005, .006), 0, .95, rau=.6, scale=5); arm = leer(ort)
    EXTRA.update(alle(a) + alle(b))
    def glied(p, q, r, r2): rohr(p, q, r, SCHATTEN, arm, r2); rund(q, (r2,) * 3, SCHATTEN, 1, to=arm)
    h = Vector((.20, .06, .13)); rund(h, (.15, .12, .14), SCHATTEN, .95, (0, .5, .3), arm) # hand in a thick glove
    for i in range(3): p = h + Vector((-.04, -.07, .09 - i * .075)); glied(p, p + Vector((-.14, -.10, .015)), .050, .046); glied(p + Vector((-.14, -.10, .015)), p + Vector((-.21, -.03, .0)), .046, .038)
    glied(h + Vector((.0, -.06, -.09)), h + Vector((-.08, -.12, -.21)), .055, .045)
    ring(h + Vector((.10, .08, .09)), .125, .045, SCHATTEN, (.75, .8, 0), arm); glied(h + Vector((.10, .08, .09)), h + Vector((.45, .36, .36)), .16, .215); glied(h + Vector((.45, .36, .36)), h + Vector((1.0, .62, .66)), .215, .28)
    for i, (u, d) in enumerate(((.16, .02), (.23, .024), (.31, .02), (.40, .03))): ring(h + Vector((u * 1.0, u * .8, u * .8)), .165 + i * .015, d, SCHATTEN, (.75, .8 + .1 * (i % 2), 0), arm) # folds of the sleeve
    glied(h + Vector((1.0, .62, .66)), h + Vector((1.9, 1.0, .5)), .33, .5)
    EXTRA.update(alle(arm)); bild('werk'); bild('werkteil0', alle(a)); bild('werkteil1', alle(b)); bild('werkarm', alle(arm), 2)
    print('places (game x, y, z from the middle of the front):', [tuple(round(v, 3) for v in (p.x, -p.y, p.z)) for p in (ort, *(M @ Vector((s * .092, -.33, .432)) for s in (-1, 1)))])
def kran():
    # 0,0,0 is the floor below the hook, the block with the foot of the crane lies at y = 1, its lid at .9
    neu(); GELB = mat((.60, .27, .03), .25, .5, fleck=(.23, .13, .05), scale=5, rau=.15); DUNKEL = mat((.02, .028, .034), .4, .5); STAHL = mat((.40, .45, .48), .8, .36, fleck=(.22, .17, .13), scale=9); GRAU = mat((.10, .13, .15), .6, .45, fleck=(.06, .06, .06), scale=5)
    LICHT = mat((1, .80, .50), 0, .5, 7); Y = .92; Z = 3.22
    kasten((0, Y, .93), (.52, .52, .06), GRAU); [rohr((a * .2, Y + b * .2, .95), (a * .2, Y + b * .2, .985), .032, STAHL, seg=6) for a in (-1, 1) for b in (-1, 1)]
    kasten((0, Y, 1.0), (.30, .30, .10), DUNKEL); kasten((0, Y, 2.10), (.17, .17, 2.22), GELB, r=.02); [kasten((a * .089, Y, 2.1), (.006, .07, 2.1), DUNKEL, r=.002) for a in (-1, 1)]
    kasten((0, .42, Z), (.17, 1.32, .19), GELB, r=.02) # the arm
    for i in range(6): kasten((0, -.10 + i * .20, Z), (.176, .075, .196), DUNKEL, (.5, 0, 0), r=.004) # stripes
    a = Vector((0, Y - .06, Z - .67)); b = Vector((0, .36, Z - .06)); d = b - a; kasten((a + b) / 2, (.09, .09, d.length), GRAU, d.to_track_quat('Z', 'Y').to_euler())
    kasten((0, Y + .26, Z - .02), (.26, .26, .30), GRAU); kasten((0, Y + .26, Z + .15), (.20, .20, .05), DUNKEL) # winch
    kasten((0, 0, Z - .13), (.22, .20, .12), DUNKEL); rohr((-.10, 0, Z - .14), (.10, 0, Z - .14), .085, STAHL) # the pulley the chain runs over
    e = leer((.03, .40, Z - .17), (.45, 0, 0)); rohr((0, 0, .05), (0, 0, -.10), .05, DUNKEL, e, .13); rund((0, 0, -.10), (.105, .105, .03), LICHT, 1, to=e); licht((.03, .32, Z - .32), 5, .12, (1, .78, .48), (0, 0, 1), 'POINT')
    draussen(); kamera(3.6, KRAN)
    # the hook in the plane of the picture, so that it can be read from afar
    q = Vector((1, 1, 0)).normalized(); P = lambda u, z: q * u + Vector((0, 0, z)); weg = [(0, 1.19, .030), (0, 1.10, .034)] + [(.105 * math.sin(math.radians(w)), .955 + .105 * math.cos(math.radians(w)), .034 + .020 * math.sin(math.radians(max(0, min(180, w - 40))))) for w in range(20, 251, 11)] + [(-.128, .955, .017), (-.150, .985, .006)]
    c = bpy.data.curves.new('h', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 1; c.bevel_resolution = 8; c.use_fill_caps = True; k = c.splines.new('POLY'); k.points.add(len(weg) - 1)
    for p, (u, z, r) in zip(k.points, weg): p.co = (*P(u, z), 1); p.radius = r
    h = bpy.data.objects.new('h', c); sc.collection.objects.link(h); put(h, STAHL); g = leer((0, 0, 1.30), (0, 0, math.pi / 4))
    teile = [h, kasten((0, 0, 0), (.24, .15, .24), GELB, r=.03, to=g), *[kasten((0, 0, z), (.246, .156, .045), DUNKEL, (0, .5, 0), r=.004, to=g) for z in (-.055, .055)], rohr((0, 0, .11), (0, 0, .17), .045, STAHL, g)]; ring((0, 0, 1.51), .045, .016, STAHL, (math.pi / 2, 0, math.pi / 4)); teile.append(bpy.context.object)
    EXTRA.update(teile); bild('kran'); kamera(2.4, (0, 0, .36)); bild('haken', teile)
def tuch(b, l, n, m, form, dicke=.012): # a piece of cloth, form(u, v) gives where it starts
    me = bpy.data.meshes.new('t'); q = round(n * l / b); P = [form(i / n - .5, j / q - .5) for j in range(q + 1) for i in range(n + 1)]
    me.from_pydata(P, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(q) for i in range(n)])
    uv = me.uv_layers.new(); [setattr(uv.data[k], 'uv', ((v % (n + 1)) / n, (v // (n + 1)) / q)) for k, v in enumerate(x.vertex_index for x in me.loops)]
    o = bpy.data.objects.new('t', me); sc.collection.objects.link(o); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); put(o, m); c = o.modifiers.new('c', 'CLOTH'); s = c.settings
    s.quality = 5; s.mass = .25; s.tension_stiffness = s.compression_stiffness = 12; s.shear_stiffness = 5; s.bending_stiffness = .25; s.tension_damping = 8; s.air_damping = 2
    k = c.collision_settings; k.distance_min = .008; k.use_self_collision = True; k.self_distance_min = .008; k.collision_quality = 2
    d = o.modifiers.new('d', 'SOLIDIFY'); d.thickness = dicke; u = o.modifiers.new('u', 'SUBSURF'); u.levels = u.render_levels = 2; return o, s
def hart(o): bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_add(type='COLLISION'); o.collision.thickness_outer = .008; o.collision.cloth_friction = 18; return o
def laufen(bis):
    import time; t = time.time()
    for i in range(1, bis + 1): sc.frame_set(i)
    print('cloth', bis, round(time.time() - t, 1), flush=True)
def wolle(col, streifen, wo, abgetragen, quer=1, kariert=False): # stripes across, wo: their places in 0..1 and half widths, kariert: both ways
    m = mat(col, 0, .95, fleck=abgetragen, scale=5, rau=0); T = m.node_tree; b = next(n for n in T.nodes if n.type == 'BSDF_PRINCIPLED'); N = T.nodes.new; L = T.links.new
    uv = N('ShaderNodeTexCoord'); sx = N('ShaderNodeSeparateXYZ'); L(uv.outputs['UV'], sx.inputs[0]); alt = next(n for n in T.nodes if n.type == 'VALTORGB').outputs[0]
    for p, w, quer in [(*q, quer) for q in wo] + ([(*q, 1 - quer) for q in wo] if kariert else []):
        a = N('ShaderNodeMath'); a.operation = 'COMPARE'; L(sx.outputs[quer], a.inputs[0]); a.inputs[1].default_value = p; a.inputs[2].default_value = w; x = N('ShaderNodeMix'); x.data_type = 'RGBA'; L(a.outputs[0], x.inputs[0]); L(alt, x.inputs[6]); x.inputs[7].default_value = (*streifen, 1); alt = x.outputs[2]
    fus = N('ShaderNodeTexNoise'); fus.inputs['Scale'].default_value = 90; fus.inputs['Detail'].default_value = 6; L(uv.outputs['Object'], fus.inputs['Vector']); y = N('ShaderNodeMix'); y.data_type = 'RGBA'; y.blend_type = 'MULTIPLY'; y.inputs[0].default_value = .7; L(alt, y.inputs[6]); r = N('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .32; r.color_ramp.elements[1].position = .62; r.color_ramp.elements[0].color = (.42, .40, .38, 1); L(fus.outputs['Fac'], r.inputs[0]); L(r.outputs[0], y.inputs[7]); L(y.outputs[2], b.inputs['Base Color'])
    u = N('ShaderNodeBump'); u.inputs['Strength'].default_value = .8; u.inputs['Distance'].default_value = .012; L(fus.outputs['Fac'], u.inputs['Height']); L(u.outputs[0], b.inputs['Normal']); b.inputs['Sheen Weight'].default_value = .5; b.inputs['Sheen Roughness'].default_value = .5; return m
def wolle(): # the colour of the red blanket, coarse and dull
    return mat((.42, .070, .030), 0, .95, fleck=(.31, .045, .022), scale=14, rau=.9)
def flaeche(name, punkte, m, dick=0): # a grid of points as a smooth surface
    n = len(punkte[0]); v = [p for z in punkte for p in z]; f = [(i * n + j, i * n + j + 1, i * n + n + j + 1, i * n + n + j) for i in range(len(punkte) - 1) for j in range(n - 1)]
    d = bpy.data.meshes.new(name); d.from_pydata(v, [], f); [setattr(q, 'use_smooth', True) for q in d.polygons]; o = bpy.data.objects.new(name, d); sc.collection.objects.link(o); d.materials.append(m)
    if dick: k = o.modifiers.new('d', 'SOLIDIFY'); k.thickness = dick; k.offset = 0
    return o
def zug():
    neu(); W1 = wolle(); HELL = mat((.62, .40, .24), 0, .95, scale=14, rau=.9); STAHL = mat((.20, .26, .29), .7, .42, fleck=(.11, .075, .05), scale=9)
    # the hat: ribs all round, two rows of stitches show as small waves, the top hangs over a little
    R = random.Random(4); e = leer((0, 0, .055), (.16, -.12, .4)); S = 288; Z = 60
    def rippe(a, h): return .0085 * abs(math.cos(a * 17)) + .003 * math.cos(h * 150 + 2 * math.cos(a * 34))
    for unten in (False, True):
        P = []
        for i in range(Z + 1):
            u = i / Z; z = -.02 + u * .115 if unten else u * .30; r = .232 + .026 * math.sin(u * math.pi) ** .6 if unten else .225 * max(0, 1 - u ** 2.9) ** .56
            P.append([((r + rippe(a, z)) * math.cos(a) + (0 if unten else .05 * u ** 2), (r + rippe(a, z)) * math.sin(a) * .94 + (0 if unten else .03 * u ** 2), z) for a in (j * 2 * math.pi / S for j in range(S + 1))])
        flaeche('m', P, W1).parent = e
    for i in range(420): # the bobble
        d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(0, 1))).normalized(); m = Vector((.055, .03, .325)); rohr(m, m + d * R.uniform(.062, .08), .011, HELL if i % 3 else W1, e, .006, 5)
    draussen(); kamera(1, (0, 0, .15)); bild('muetze')
    # the scarf: tied to a pipe across the hall, the wind comes along -x
    for n in range(7):
        neu(); W1 = wolle(); HELL = mat((.62, .40, .24), 0, .95, scale=14, rau=.9); STAHL = mat((.20, .26, .29), .7, .42, fleck=(.11, .075, .05), scale=9); H = 1.32
        rohr((0, -.5, H), (0, .5, H), .045, STAHL); [ring((0, s * .47, H), .05, .018, STAHL, (math.pi / 2, 0, 0)) for s in (-1, 1)]
        for lage, (lang, breit, vor) in enumerate(((.78, .17, 0), (.60, .15, .7))):
            P = []; x = 0; z = H - .05; L = 90; t = (n - 1) / 6 * 2 * math.pi
            for i in range(L + 1):
                u = i / L
                w = -math.pi / 2 + (.05 * math.sin(u * 5 + lage) if not n else math.pi / 2 * -1 + .30 - .22 * u + (.25 + .55 * u) * math.sin(u * 7.5 - t - vor)) # direction of the cloth: down, or away with the wind
                y0 = (lage - .5) * .06 + (.03 * math.sin(u * 4 + lage) if not n else .06 * u * math.sin(u * 5 - t + vor))
                P.append([(x + .006 * math.cos(v * 40), y0 + breit * (v - .5) * (.55 + .45 * min(1, u * 5)), z + .006 * math.cos(v * 40)) for v in (k / 24 for k in range(25))])
                x += math.cos(w) * lang / L; z += math.sin(w) * lang / L
            for a, b, m in ((0, 62, W1), (61, 67, HELL), (66, 73, W1), (72, 78, HELL), (77, 90, W1)): flaeche('s', P[a:b + 1], m, .022)
            for k in range(0, 25, 3): p = Vector(P[-1][k]); q = Vector(P[-6][k]); d = (p - q).normalized(); rohr(p, p + d * .055 + Vector((0, 0, -.012)), .010, W1, seg=8)
        ring((0, 0, H), .062, .034, W1, (math.pi / 2, .2, 0)); rund((.03, 0, H - .055), (.055, .062, .05), W1, .9) # the knot
        draussen(); kamera(2, (-.25, 0, 1.05)); bild(f'schal{n}')
def schaltuch(): # a grey woollen cloth somebody tied round the tube (mission 16), ../art/rohrtuch.webp. 0,0,0 is the middle of the tube, it runs along x
    neu(); GRAU = mat((.20, .175, .145), 0, .95, fleck=(.125, .112, .098), scale=11, rau=.9); HELL = mat((.50, .47, .41), 0, .95, scale=14, rau=.9); T = math.tau; R = random.Random(3)
    def bahn(mitte, breit, dick0, phase, schief, m): # one turn round the tube (radius .225), pulled together at the knot, in folds
        P = []
        for i in range(145):
            w = i / 144 * T; eng = math.exp(-((w - KNOTEN + math.pi) % T - math.pi) ** 2 / .22); zeile = []
            for k in range(41):
                v = k / 40 - .5; falte = .013 * math.sin(v * 24 + 1.6 * math.sin(w * 2 + phase) + phase) + .006 * math.sin(v * 51 + w * 3)
                r = dick0 + falte * (1 + .8 * eng) * (1.15 - 1.6 * v * v) + .040 * math.cos(v * math.pi) + .05 * eng * math.cos(v * math.pi); x = mitte + schief * math.sin(w + phase) + v * breit * (1 - .62 * eng)
                zeile.append((x, -r * math.sin(w), r * math.cos(w) - .02 * (math.cos(w) < 0) * math.cos(w)))
            P.append(zeile)
        flaeche('b', P, m, .02)
    KNOTEN = 1.25; K = Vector((.02, -.262 * math.sin(KNOTEN), .262 * math.cos(KNOTEN))) # in front, a little above the middle
    bahn(-.10, .33, .212, .4, .02, GRAU); bahn(.11, .31, .214, 2.1, -.02, GRAU)
    def ende(seite, lang, breit, schwung): # an end that hangs down from the knot, with two pale stripes and a fringe
        P = []; L = 70; p = K + Vector((seite * .02, -.03, -.03)); w = .55
        for i in range(L + 1):
            u = i / L; b = breit * (.38 + .62 * min(1, u * 2.6) ** .7); zeile = []
            for k in range(25):
                v = k / 24 - .5; f = .020 * math.sin(v * 15 + seite + u * 2.5) * (1 - .35 * u); zeile.append((p.x + b * v, p.y + f * (1 - u) - .012 * math.cos(v * 3), p.z + .016 * v * seite + .7 * f * u))
            P.append(zeile); w = .55 * (1 - u) ** 2 + .05 * math.sin(u * 5); s = lang / L
            liegt = min(1, max(0, (-.06 - p.z) / .125)) ** 2; ab = math.sqrt(max(.1, 1 - w * w)) * (1 - liegt) # it lies down on the lid of the block
            p = p + Vector((seite * s * (.34 * (1 - u) + schwung * math.sin(u * 3)), -s * (w * (1 - liegt) + .8 * liegt), -s * ab))
        for a, b, m in ((0, 47, GRAU), (46, 51, HELL), (50, 56, GRAU), (55, 60, HELL), (59, 70, GRAU)): flaeche('e', P[a:b + 1], m, .018)
        for k in range(0, 25, 2): q = Vector(P[-1][k]); rohr(q, q + Vector((R.uniform(-.014, .014), -R.uniform(.04, .06), -.008)), .0075, GRAU, seg=8, r2=.004)
    ende(-1, .40, .19, .10); ende(1, .33, .18, .16)
    for p, r, w in ((K + Vector((0, -.045, 0)), (.062, .05, .072), .35), (K + Vector((-.045, -.022, .012)), (.05, .04, .045), -.5), (K + Vector((.048, -.02, -.008)), (.05, .04, .05), .7)): # the knot: a band over two bulges
        o = rund(p, r, GRAU, .9, (.2, w, 0))
        for v in o.data.vertices: v.co *= 1 + .05 * math.sin(v.co.x * 90 + v.co.z * 30)
    rohr((-.27, 0, 0), (1, 0, 0), .20, GRAU).is_holdout = True # the tube goes on there
    draussen(); kamera(1.6, (0, 0, -.1)); sc.render.resolution_percentage = 200; bild('rohrtuch')
def decke():
    # 0,0,0 is the floor in the middle. Lies along x, the pillow at the far end. Everything stays below .3, nobody has to fly round it.
    neu(); random.seed(5); sc.gravity = (0, 0, -9.81); sc.frame_end = 200
    ROT = wolle((.42, .022, .016), (.72, .36, .05), tuple((.09 + .205 * i, .017) for i in range(5)), (.30, .018, .014), kariert=True); GRAUGRUEN = wolle((.20, .15, .085), (.40, .32, .19), ((.06, .014), (.94, .014)), (.14, .10, .06)); LEINEN = wolle((.90, .74, .50), (.62, .20, .08), ((.14, .012), (.19, .012), (.81, .012), (.86, .012)), (.78, .62, .40), 0)
    BLECH = mat((.36, .38, .37), .55, .42, fleck=(.17, .12, .08), scale=9, rau=.12); DUNKEL = mat((.02, .012, .008), 0, .3)
    boden = kasten((0, 0, -.05), (6, 6, .1), BLECH); hart(boden)
    hart(kasten((.02, 0, .035), (1.34, .66, .07), GRAUGRUEN, r=.03)).hide_render = True # an old mat under the lower blanket
    huegel = [hart(rund(p, q, BLECH, 1)) for p, q in (((-.34, .02, .06), (.26, .20, .10)), ((-.14, -.12, .06), (.10, .16, .11)))]
    unten, _ = tuch(1.5, .82, 40, GRAUGRUEN, lambda u, v: (1.5 * u + .02, .82 * v, .11 + .012 * math.sin(19 * u + 5 * v) * math.cos(9 * v)))
    # the pillow: thin at the seams, drawn in between the corners, with the dent of a head and folds that run into the corners
    n = 44; P = []; F = []; pr = lambda t: math.copysign(abs(t) ** .8, t)
    for lage in (1, -1):
        for j in range(n + 1):
            for i in range(n + 1):
                u, v = pr(2 * i / n - 1), pr(2 * j / n - 1); d = max(0, (1 - u ** 4) * (1 - v ** 4)); h = d ** .55
                x = .215 * u * (1 - .10 * (1 - v * v)); y = .32 * v * (1 - .07 * (1 - u * u)); f = .010 * math.sin(9 * math.atan2(v, u) + 4 * u) * min(1, d * 3) * (u * u + v * v)
                z = h * (.105 if lage > 0 else .035) + f - (.045 * math.exp(-((u + .05) / .5) ** 2 - ((v - .08) / .45) ** 2) + .012 * math.sin(7 * u + 3 * v) * d if lage > 0 else 0); w = .22
                P.append((.43 + x * math.cos(w) - y * math.sin(w), .02 + x * math.sin(w) + y * math.cos(w), .125 + lage * z))
        o = 0 if lage > 0 else (n + 1) ** 2; F += [tuple(o + j * (n + 1) + i + k for k in (0, 1, n + 2, n + 1)[::lage]) for j in range(n) for i in range(n)]
    me = bpy.data.meshes.new('k'); me.from_pydata(P, [], F); uv = me.uv_layers.new(); [setattr(uv.data[k], 'uv', ((v % (n + 1)) / n, (v // (n + 1) % (n + 1)) / n)) for k, v in enumerate(x.vertex_index for x in me.loops)]
    kissen = bpy.data.objects.new('kissen', me); sc.collection.objects.link(kissen); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); put(kissen, LEINEN)
    laufen(45); grob = [hart(o) for o in fest([unten])]; hart(kissen)
    sc.frame_set(1); wurf = lambda u, v: (-.24 + .74 * u + .10 * v, -.03 + .95 * v * (1 - .25 * u), .40 + .05 * math.sin(17 * u + 3 * v) + .045 * math.sin(13 * v - 7 * u) + (.20 * max(0, u - .2) / .3)) # thrown back by somebody who got up
    oben, _ = tuch(.80, 1.0, 46, ROT, wurf); laufen(70); fest([oben])
    boden.hide_render = True; EXTRA.update(huegel + [boden]); EXTRA.update(o for o in sc.objects if o.name.startswith('Cube') and o.hide_render)
    # the mug: tin, dented, half full
    b = leer((.40, -.49, 0), (0, 0, .5)); rohr((0, 0, .002), (0, 0, .135), .062, BLECH, b, .068, 48); rohr((0, 0, .118), (0, 0, .1362), .058, DUNKEL, b, seg=48); ring((0, 0, .136), .067, .0055, BLECH, to=b); ring((.082, 0, .07), .036, .008, BLECH, (math.pi / 2, 0, 0), b)
    draussen(); licht((.2, -1.6, 1.4), 9, 1, (1, .72, .45), (0, 0, .1)); kamera(2.4, (0, 0, .15)); bild('decke')
def fest(oo): # what the simulation has reached becomes the shape. Gives plain copies back for others to fall on
    grob = []
    for o in oo:
        for m in o.modifiers: m.show_viewport = m.type == 'CLOTH'
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.remove(o.modifiers['c']); o.data = me
        for m in o.modifiers: m.show_viewport = True
        k = bpy.data.objects.new('grob', me.copy()); sc.collection.objects.link(k); EXTRA.add(k); grob.append(k)
    return grob
def blech():
    return dict(BLAU=mat((.060, .092, .100), .15, .46, fleck=(.030, .040, .042), scale=5, rau=.15), KUPFER=mat((.42, .165, .065), .85, .36, fleck=(.20, .085, .045), scale=7, rau=.1), GELB=mat((.52, .26, .035), .2, .42, fleck=(.30, .13, .03), scale=8),
        EISEN=mat((.16, .18, .19), .8, .42, fleck=(.10, .06, .04), scale=9), RUSS=mat((.012, .010, .009), 0, .9), DOSE=mat((.52, .55, .54), .8, .34, fleck=(.30, .26, .20), scale=11, rau=.06), HOLZ=mat((.25, .135, .06), 0, .68, fleck=(.13, .07, .035), scale=5, rau=.4),
        ROT=mat((.40, .035, .02), 0, .55, fleck=(.27, .03, .02), scale=9), OLIV=mat((.17, .19, .07), 0, .6, fleck=(.11, .12, .05), scale=9), CREME=mat((.70, .60, .42), 0, .6, fleck=(.52, .42, .27), scale=9))
def kessel():
    # 0,0,0 is the middle of its field on the floor. The round opening looks along x: the place of the core is the field before it.
    neu(); M = blech(); X = .36; Z = .80; r = .37
    def dreh(profil, m, seg=96): # a profile (radius, x) round the axis of the opening
        P = [[(X + b, a * math.cos(w), Z + a * math.sin(w)) for a, b in profil] for w in (i * 2 * math.pi / seg for i in range(seg + 1))]; return put(flaeche('d', P, None), m) if False else flaeche('d', P, m)
    kasten((-.02, 0, .06), (.92, 1.02, .12), M['RUSS'], r=.02)
    kasten((-.08, 0, .28), (.80, .96, .34), M['BLAU'], r=.03); kasten((-.08, 0, 1.30), (.80, .96, .26), M['BLAU'], r=.03); kasten((-.44, 0, .8), (.08, .96, 1.2), M['BLAU'], r=.02)
    for y in (-.445, .445): kasten((-.08, y, .8), (.80, .07, 1.1), M['BLAU'], r=.02)
    kasten((-.40, 0, .8), (.02, .84, .9), M['RUSS'])
    # the front plate with its round hole: rings from the corners of a square to the circle
    P = []
    for i in range(97):
        w = i / 96 * 2 * math.pi; c, s_ = math.cos(w), math.sin(w); k = min(.48 / max(abs(c), 1e-6), .50 / max(abs(s_), 1e-6)); P.append([(X - .03, k * c, Z + k * s_), (X, k * c, Z + k * s_), (X, r * c, Z + r * s_), (X - .30, (r + .02) * c, Z + (r + .02) * s_)])
    flaeche('front', P, M['BLAU']); dreh([(r + .02, -.05), (r + .05, -.45), (0, -.5)], M['RUSS'])
    dreh([(r - .015, .0), (r - .015, .05), (r + .01, .075), (r + .06, .075), (r + .095, .045), (r + .10, 0), (r - .015, 0)], M['KUPFER'])
    for i in range(14): w = (i + .5) * math.pi / 7; rund((X + .078, (r + .04) * math.cos(w), Z + (r + .04) * math.sin(w)), (.014, .017, .017), M['EISEN'], 1)
    for z in (.37, 1.24): kasten((X + .012, 0, z), (.03, .97, .035), M['GELB'], r=.006)
    for y in (-.42, .42):
        for z in (.18, .30, 1.31, 1.39): rund((X + .005, y, z), (.012, .016, .016), M['EISEN'], 1)
    kasten((X + .02, .02, .235), (.05, .36, .17), M['RUSS'], r=.012); kasten((X + .05, .02, .22), (.02, .30, .13), M['GELB'], (0, -.18, 0), .008) # the small flap below
    ring((X + .07, -.33, .24), .062, .010, M['GELB'], (0, math.pi / 2, 0)); [kasten((X + .07, -.33, .24), (.010, .115, .012), M['GELB'], (a, 0, 0), .003) for a in (0, math.pi / 3, 2 * math.pi / 3)]
    kasten((-.08, 0, 1.45), (.62, .74, .07), M['RUSS'], r=.02)
    for x, y, q, h in ((-.12, 0, .11, 2.06), (-.16, .27, .06, 1.86), (-.16, -.27, .06, 1.86)): # the pipes, warm: something may hang over them
        rohr((x, y, 1.45), (x, y, h), q, M['KUPFER'] if q < .1 else M['EISEN']); ring((x, y, 1.50), q + .012, .018, M['EISEN']); ring((x, y, h - .06), q + .010, .015, M['EISEN'])
    rohr((-.16, .27, 1.86), (-.16, -.27, 1.86), .06, M['KUPFER']); [rund((-.16, y, 1.86), (.066, .066, .066), M['KUPFER'], 1) for y in (-.27, .27)]
    draussen(); kamera(3, (0, 0, 1)); bild('kessel')
def finger(M, wo, rot, spiegel=1): # an old leather glove, hanging with the fingers down
    e = leer(wo, rot); L = mat((.20, .092, .042), 0, .62, fleck=(.11, .048, .022), scale=16, rau=.35); N = mat((.36, .22, .12), 0, .8)
    rund((0, 0, -.16), (.058, .028, .075), L, .8, to=e); rohr((0, 0, -.02), (0, 0, -.13), .062, L, e, .045); ring((0, 0, -.022), .058, .010, N, to=e)
    for i, (x, l, a) in enumerate(((-.043, .085, -.10), (-.015, .105, -.03), (.014, .10, .05), (.042, .075, .14))):
        a = a * spiegel; x = x * spiegel; q = Vector((x, 0, -.215)); z = q + Vector((math.sin(a) * l, .012 + .006 * i, -math.cos(a) * l)); rohr(q, z, .0165, L, e, .0145); rund(z, (.0148, .0148, .0165), L, 1, to=e); rund(q, (.017, .017, .02), L, 1, to=e)
    a = Vector((.050 * -spiegel, .004, -.135)); b = a + Vector((.040 * -spiegel, .012, -.062)); rohr(a, b, .019, L, e, .015); rund(b, (.0155, .0155, .018), L, 1, to=e)
def leine():
    for n in (0, 1): # 0,0,0: the foot of a wall that looks along -y
        neu(); M = blech(); H = .94
        rohr((-.62, -.11, H), (.62, -.11, H), .034, M['KUPFER'])
        for x in (-.5, .5): kasten((x, -.05, H), (.05, .12, .05), M['EISEN'], r=.01); ring((x, -.11, H), .040, .012, M['EISEN'], (0, math.pi / 2, 0))
        for x, a in ((-.13, -.06), (.15, .09)):
            kasten((x, -.155, H - .012), (.020, .022, .085), M['HOLZ'], (.05, a, 0), .004); ring((x, -.155, H + .0), .013, .004, M['EISEN'], (math.pi / 2, 0, 0))
            if n: finger(M, (x, -.165, H - .03), (.03, a, .25 * (1 if x > 0 else -1)), 1 if x > 0 else -1)
        draussen(); licht((-1.2, -1.6, 1.0), 14, .8, (1, .70, .42), (0, 0, .7)); kamera(1.6, (0, 0, .7)); bild(f'leine{n}')
def tasse(M, p, dreh=0, voll=True):
    b = leer(p, (0, 0, dreh)); rohr((0, 0, .002), (0, 0, .135), .062, M['DOSE'], b, .068, 48); rohr((0, 0, .118), (0, 0, .1362), .058, mat((.03, .014, .007), 0, .25) if voll else M['RUSS'], b, seg=48); ring((0, 0, .136), .067, .0055, M['DOSE'], to=b); ring((.082, 0, .07), .036, .008, M['DOSE'], (math.pi / 2, 0, 0), b)
def becher(): # stands on something: 0,0,0 is what it stands on
    neu(); M = blech(); tasse(M, (0, 0, 0), .4); draussen(); licht((-1.2, -1.2, 1), 10, .8, (1, .70, .42), (0, 0, .1)); kamera(.6, (0, 0, .08)); bild('becher')
def tin(M, p, h=.13, r=.052, was='ROT', to=None, rot=(0, 0, 0)):
    e = leer(p, rot, to); rohr((0, 0, 0), (0, 0, h), r, M['DOSE'], e, seg=40); rohr((0, 0, h * .14), (0, 0, h * .86), r + .0015, M[was], e, seg=40); [ring((0, 0, z), r + .001, .0045, M['DOSE'], to=e) for z in (.003, h - .003)]; rohr((0, 0, h - .004), (0, 0, h - .001), r - .008, M['EISEN'], e, seg=40)
    return e
def bord(): # a shelf on a wall that looks along -y, not many tins are left
    neu(); M = blech(); R = random.Random(3)
    for z in (.36, .72):
        kasten((0, -.10, z), (.92, .20, .030), M['HOLZ'], r=.006)
        for x in (-.36, .36): kasten((x, -.09, z - .045), (.025, .16, .06), M['EISEN'], r=.005)
    for z, liste in ((.375, ((-.36, 'ROT', .13), (-.24, 'ROT', .13), (-.10, 'CREME', .10), (.30, 'OLIV', .15))), (.735, ((-.33, 'OLIV', .15), (-.20, 'OLIV', .15), (.02, 'ROT', .13), (.02, 'CREME', .10), (.33, 'CREME', .10)))):
        oben = {}
        for x, w, h in liste: q = oben.get(x, 0); tin(M, (x + R.uniform(-.008, .008), -.10 + R.uniform(-.02, .02), z + q), h, .052, w, rot=(0, 0, R.uniform(0, 6))); oben[x] = q + h + .002
    tin(M, (.17, -.10, .375 + .052), .13, .052, 'ROT', rot=(0, math.pi / 2, .5)) # one has fallen over
    draussen(); kamera(1.6, (0, 0, .55)); bild('bord')
def tisch(): # laid for one
    neu(); M = blech(); H = .44
    kasten((0, 0, H), (.74, .60, .035), M['HOLZ'], (0, 0, .06), .008)
    for x in (-.31, .31):
        for y in (-.24, .24): rohr((x, y, 0), (x * .95, y * .95, H), .020, M['EISEN'], seg=16)
    kasten((0, .24, .16), (.60, .02, .025), M['EISEN'], (0, 0, .06), .004)
    rohr((-.04, -.10, H + .018), (-.04, -.10, H + .034), .095, M['DOSE'], None, .135, 64); rohr((-.04, -.10, H + .0335), (-.04, -.10, H + .0348), .118, M['EISEN'], seg=64); ring((-.04, -.10, H + .034), .134, .005, M['DOSE'])
    l = leer((.17, -.13, H + .024), (0, 0, 1.45)); rund((.075, 0, .004), (.030, .021, .006), M['DOSE'], 1, to=l); rohr((.05, 0, .004), (-.085, 0, .004), .0055, M['DOSE'], l, seg=12)
    tasse(M, (.20, .12, H + .018), 2.2); tin(M, (-.22, .15, H + .018), .13, .052, 'ROT', rot=(0, 0, 1)); tin(M, (-.10, .19, H + .018), .06, .052, 'CREME')
    e = leer((-.05, -.50, 0)); rohr((0, 0, .26), (0, 0, .295), .145, M['HOLZ'], e, seg=48); [rohr((.12 * math.cos(a), .12 * math.sin(a), 0), (.075 * math.cos(a), .075 * math.sin(a), .26), .013, M['EISEN'], e, seg=12) for a in (.5, 2.6, 4.7)] # one stool
    draussen(); licht((-1.4, -1.4, 1.6), 12, .8, (1, .72, .45), (0, 0, .4)); kamera(1.8, (0, -.1, .3)); bild('tisch')
def dose(): # rolls along x or y: 0 stands, 1 to 5 lie, a fifth of a turn each
    for n in range(6):
        neu(); M = blech()
        if n: tin(M, (0, .065, .052), .13, .052, 'ROT', rot=(math.pi / 2, 0, 0)).rotation_euler = (math.pi / 2, (n - 1) * 2 * math.pi / 5, 0); kasten((0, 0, 0), (.001, .001, .001), M['ROT'])
        else: tin(M, (0, 0, 0), .13, .052, 'ROT')
        draussen(); kamera(.6, (0, 0, .06)); bild(f'dose{n}')
def stahl(): # colours of the rooms beside the ways home
    return dict(blech(), WAND=mat((.062, .088, .104), .5, .44, fleck=(.033, .046, .054), scale=4, rau=.18), TUER=mat((.10, .128, .138), .45, .46, fleck=(.055, .066, .070), scale=5, rau=.15), DUNKEL=mat((.012, .018, .022), .3, .5), OCKER=mat((.50, .24, .035), .1, .5, fleck=(.27, .12, .03), scale=9),
        FILZ=mat((.07, .20, .23), 0, .8, fleck=(.045, .13, .15), scale=7), TON=mat((.42, .20, .10), 0, .22, fleck=(.28, .125, .06), scale=6), PORZ=mat((.66, .62, .52), 0, .2, fleck=(.44, .38, .29), scale=7))
def schrank(): # a switch cabinet instead of a block, its doors look along -y and x. view.js lights its lamps
    neu(); M = stahl()
    kasten((0, 0, .05), (.90, .90, .10), M['DUNKEL']); kasten((0, 0, .70), (.86, .86, 1.22), M['WAND'], r=.02); kasten((0, 0, 1.33), (.90, .90, .05), M['TUER'], r=.012)
    for w in (0, math.pi / 2):
        e = leer((0, 0, 0), (0, 0, w))
        for s in (-1, 1):
            kasten((s * .205, -.437, .53), (.385, .03, .78), M['TUER'], r=.01, to=e); kasten((s * .05, -.462, .58), (.025, .03, .15), M['EISEN'], r=.006, to=e)
            for i in range(6): kasten((s * .22, -.455, .24 + i * .045), (.25, .012, .016), M['DUNKEL'], r=.003, to=e)
        kasten((0, -.437, 1.11), (.80, .03, .29), M['DUNKEL'], r=.01, to=e)
        for i in range(5):
            for z in (1.18, 1.08): ring((-.31 + i * .095, -.456, z), .026, .007, M['EISEN'], (math.pi / 2, 0, 0), e)
        ring((.27, -.456, 1.12), .085, .012, M['EISEN'], (math.pi / 2, 0, 0), e); rohr((.27, -.45, 1.12), (.27, -.458, 1.12), .08, M['CREME'], e); kasten((.25, -.462, 1.145), (.008, .006, .09), M['ROT'], (0, -.7, 0), .002, e)
        kasten((-.205, -.457, .78), (.13, .008, .10), M['GELB'], r=.003, to=e); kasten((-.205, -.463, .78), (.018, .006, .07), M['DUNKEL'], (0, .5, 0), .002, e)
    for y in (-.25, 0, .25): rohr((-.25, y, 1.35), (-.25, y, 1.47), .05, M['DUNKEL']); rohr((-.25, y, 1.45), (-.46, y, 1.45), .04, M['CREME'])
    draussen(); kamera(2.4, (0, 0, .7)); bild('schrank')
def spule(): # a transformer with three insulators, view.js lets sparks jump between the balls
    neu(); M = stahl()
    kasten((0, 0, .05), (.90, .90, .10), M['DUNKEL']); kasten((0, 0, .36), (.66, .66, .52), M['WAND'], r=.03); kasten((0, 0, .65), (.74, .74, .06), M['TUER'], r=.015)
    for w in (0, math.pi / 2):
        e = leer((0, 0, 0), (0, 0, w)); [kasten((-.27 + i * .09, -.375, .35), (.022, .13, .42), M['TUER'], r=.008, to=e) for i in range(7)]; kasten((0, -.445, .35), (.30, .012, .09), M['GELB'], r=.003, to=e)
    for x, y, h in ((-.20, -.20, 1.35), (.20, -.02, 1.35), (-.06, .22, 1.35)):
        rohr((x, y, .66), (x, y, h), .045, M['TON'])
        for i in range(6): rohr((x, y, .72 + i * .095), (x, y, .76 + i * .095), .125 - i * .008, M['TON'], None, .055, 48)
        rohr((x, y, h - .06), (x, y, h), .055, M['KUPFER']); rund((x, y, h + .05), (.085,) * 3, M['KUPFER'], 1)
    draussen(); kamera(2.4, (0, 0, .7)); bild('spule')
def buerste(): # a standing brush of a washing bay, four pictures of one turn from tooth to tooth
    for n in range(4):
        neu(); M = stahl(); Z = 14
        kasten((0, 0, .06), (.86, .86, .12), M['DUNKEL']); kasten((0, 0, .13), (.74, .74, .03), M['GELB'], r=.006); rohr((0, 0, .12), (0, 0, 1.52), .05, M['EISEN']); rohr((0, 0, .15), (0, 0, .21), .2, M['EISEN'], r2=.14)
        rohr((0, 0, 1.44), (0, 0, 1.56), .13, M['EISEN'], r2=.16); rund((0, 0, 1.58), (.10, .10, .05), M['OCKER'], 1)
        for j in range(24):
            z = .25 + j * .049; P = []; A = (n / 4 + j * .22) * 2 * math.pi / Z
            for i in range(Z * 8 + 1):
                w = i / (Z * 8) * 2 * math.pi; r = .27 + .055 * math.cos(w * Z) + .012 * math.sin(w * 5 + j); P.append([(.05 * math.cos(w + A), .05 * math.sin(w + A), z + .02), (r * .8 * math.cos(w + A), r * .8 * math.sin(w + A), z + .016), (r * math.cos(w + A), r * math.sin(w + A), z - .022), (.05 * math.cos(w + A), .05 * math.sin(w + A), z - .008)])
            flaeche('b', P, M['FILZ'] if j % 8 < 4 else M['PORZ'])
        draussen(); kamera(2.4, (0, 0, .7)); bild(f'buerste{n}')
def drehkreuz(): # a turnstile, its four arms reach into the lanes beside it; twelve pictures of a quarter of a turn
    for n in range(12):
        neu(); M = stahl(); e = leer((0, 0, 0), (0, 0, -n * math.pi / 24))
        kasten((0, 0, .05), (.46, .46, .10), M['DUNKEL']); rohr((0, 0, .1), (0, 0, .36), .15, M['WAND'], seg=48); rohr((0, 0, .36), (0, 0, 1.12), .055, M['EISEN']); rund((0, 0, 1.14), (.10, .10, .06), M['DOSE'], 1)
        for z in (.52, .74, .96):
            rohr((0, 0, z - .045), (0, 0, z + .045), .085, M['DOSE'], e, seg=48)
            for k in range(4): c, s = math.cos(k * math.pi / 2 + .5), math.sin(k * math.pi / 2 + .5); rohr((0, 0, z), (.92 * c, .92 * s, z), .024, M['DOSE'], e); rund((.92 * c, .92 * s, z), (.032,) * 3, M['DUNKEL'], 1, to=e)
        draussen(); kamera(2.4, (0, 0, .7)); bild(f'kreuz{n}')
def gelaender(): # a rail that leads a queue, one field long in y
    neu(); M = stahl()
    for y in (-.25, .25): kasten((0, y, .03), (.24, .16, .06), M['DUNKEL'], r=.01); rohr((0, y, .05), (0, y, .98), .034, M['EISEN'])
    for z in (.42, .70, .98): rohr((0, -.5, z), (0, .5, z), .027 if z < .9 else .036, M['DOSE'])
    draussen(); kamera(2.4, (0, 0, .7)); bild('gelaender')
def rad(): # a sprocket that lost its track: 0 lies, 1 to 5 roll along y, a fifth of a tooth each
    for n in range(6):
        neu(); M = stahl(); Z = 10; e = leer((0, 0, .03) if not n else (0, 0, .13), (0, 0, 0) if not n else (0, math.pi / 2, 0)); d = leer((0, 0, 0), (0, 0, (n or 1) * 2 * math.pi / Z / 5), e)
        ring((0, 0, 0), .085, .024, M['EISEN'], to=d); rohr((0, 0, -.022), (0, 0, .022), .032, M['EISEN'], d)
        for k in range(Z): w = k * 2 * math.pi / Z; kasten((.117 * math.cos(w), .117 * math.sin(w), 0), (.035, .024, .034), M['EISEN'], (0, 0, w), .004, d)
        for k in range(5): w = k * 2 * math.pi / 5; rohr((0, 0, 0), (.08 * math.cos(w), .08 * math.sin(w), 0), .011, M['EISEN'], d, seg=12)
        draussen(); kamera(.6, (0, 0, .06)); bild(f'rad{n}')
def portal(): # a gantry crane four fields wide: portal0 its left leg, portal1 bridge, trolley and right leg. 0,0,0 is the floor below its middle
    neu(); M = stahl(); H = 3.0; L = 2.02; links, rest = [], []
    def bein(x, wo):
        for y in (-.46, .46): wo.append(kasten((x, y, .13), (.20, .34, .17), M['DUNKEL'], r=.03)); wo.extend(rohr((x - .11, y + d, .075), (x + .11, y + d, .075), .075, M['EISEN']) for d in (-.10, .10)); wo.append(rohr((x, y, .18), (x, y * .28, H - .06), .062, M['PORZ'], r2=.05))
        wo.append(kasten((x, 0, .24), (.13, .82, .09), M['PORZ'], r=.015)); wo.append(kasten((x, 0, 1.5), (.08, .50, .07), M['PORZ'], r=.012)); wo.append(kasten((x, 0, H - .05), (.24, .42, .10), M['DUNKEL'], r=.02))
    bein(-L, links); bein(L, rest)
    for y in (-.13, .13): rest.append(kasten((0, y, H + .11), (2 * L + .34, .10, .24), M['PORZ'], r=.014))
    for i in range(12): rest.append(kasten((-1.98 + i * .36, -.184, H + .11), (.13, .008, .20), M['DUNKEL'], (0, .45, 0), .003))
    rest += [kasten((0, 0, H + .27), (.52, .46, .14), M['WAND'], r=.025), kasten((.05, 0, H + .39), (.28, .30, .13), M['TUER'], r=.02), rohr((0, -.16, H - .02), (0, .16, H - .02), .09, M['EISEN']), kasten((1.62, -.30, H - .16), (.44, .34, .42), M['WAND'], r=.03), kasten((1.62, -.478, H - .12), (.34, .012, .20), mat((.16, .34, .38), .1, .15, .35), r=.01)]
    for x in (-.95, .95): rest += [rohr((x, -.13, H - .02), (x, -.13, H - .12), .05, M['DUNKEL']), rohr((x, -.13, H - .12), (x, -.13, H - .20), .07, M['TUER'], r2=.12)]
    draussen(); kamera(6.4, (0, 0, 1.5)); bild('portal0', links); bild('portal1', rest)
def ladung(): # a container the gantry carries, its foot at 0
    neu(); M = stahl(); kasten((0, 0, .36), (.74, .74, .60), M['FILZ'], r=.02)
    for a in (-.35, .35):
        for z in (.05, .67): kasten((0, a, z), (.82, .09, .08), M['EISEN'], r=.012); kasten((a, 0, z), (.09, .82, .08), M['EISEN'], r=.012)
        for b in (-.35, .35): kasten((a, b, .36), (.10, .10, .70), M['EISEN'], r=.015)
    for i in range(-3, 4): kasten((i * .085, -.375, .36), (.035, .03, .50), M['FILZ'], r=.01); kasten((.375, i * .085, .36), (.03, .035, .50), M['FILZ'], r=.01)
    for a, b in ((-.3, -.3), (.3, -.3), (.3, .3), (-.3, .3)): rohr((a, b, .70), (0, 0, .98), .014, M['DUNKEL'])
    ring((0, 0, .99), .05, .016, M['EISEN'], (math.pi / 2, 0, math.pi / 4)); draussen(); kamera(2.4, (0, 0, .7)); bild('ladung')
def waage(): # the dial of a floor scale, it looks between -y and x; view.js draws its two hands
    neu(); M = stahl(); e = leer((0, 0, 0), (0, 0, math.pi / 4)) # -y of e looks into the camera
    kasten((0, 0, .06), (.56, .40, .12), M['DUNKEL'], to=e); kasten((0, .02, .58), (.17, .14, .98), M['WAND'], r=.03, to=e)
    rohr((0, .13, 1.42), (0, -.10, 1.42), .47, M['WAND'], e, seg=96); ring((0, -.10, 1.42), .435, .035, M['EISEN'], (math.pi / 2, 0, 0), e); rohr((0, -.09, 1.42), (0, -.108, 1.42), .41, M['PORZ'], e, seg=96)
    for i in range(21):
        w = math.radians(-130 + i * 13); l = .09 if i % 5 == 0 else .045; kasten(((.375 - l / 2) * math.sin(w), -.112, 1.42 + (.375 - l / 2) * math.cos(w)), (.016 if i % 5 == 0 else .009, .006, l), M['DUNKEL'], (0, w, 0), .001, e)
    draussen(); kamera(2.4, (0, 0, .9)); bild('waage')
def fach(): # pigeonholes of the tube post instead of a block: round ports in rows, they look along -y and x. view.js draws the lids that move and the tube on top
    neu(); M = stahl(); kasten((0, 0, .42), (.90, .90, .80), M['WAND'], r=.02); kasten((0, 0, .03), (.94, .94, .06), M['DUNKEL'], r=.01); kasten((0, 0, .84), (.95, .95, .05), M['TUER'], r=.012)
    for w in range(2):
        e = leer((0, 0, 0), (0, 0, w * math.pi / 2)) # -y, then x
        for i in range(3):
            for j in range(2):
                x, z = -.28 + .28 * i, .26 + .33 * j; ring((x, -.455, z), .105, .018, M['EISEN'], (math.pi / 2, 0, 0), e); rohr((x, -.44, z), (x, -.458, z), .098, M['DUNKEL'], e); kasten((x, -.462, z - .145), (.11, .012, .026), M['PORZ'], r=.004, to=e)
    for a in (-.3, .3): rohr((a, 0, 0.86), (a, 0, .96), .03, M['EISEN']); rohr((0, a, 0.86), (0, a, .96), .03, M['EISEN'])
    draussen(); kamera(2.4, (0, 0, .5)); bild('fach')
def huelse(): # the capsules of the tube post: one alone, seen in 2 directions, and a wire basket full of them, its foot at 0
    neu(); M = stahl(); G = mat((.55, .68, .70), .1, .15)
    def eine(ort, dreh, to=None):
        e = leer(ort, dreh, to); return [rohr((-.13, 0, 0), (.13, 0, 0), .062, G, e), rohr((-.17, 0, 0), (-.12, 0, 0), .078, M['FILZ'], e), rohr((.12, 0, 0), (.17, 0, 0), .078, M['FILZ'], e), rohr((-.19, 0, 0), (-.16, 0, 0), .05, M['DUNKEL'], e), rohr((.16, 0, 0), (.19, 0, 0), .05, M['DUNKEL'], e)]
    q = []; import random; z = random.Random(4)
    for k in range(46):
        h = .14 + .62 * (k / 46) ** .8; r = .30 if h < .6 else .24; a = k * 2.4; q += eine((math.cos(a) * r * (k % 3) / 2, math.sin(a) * r * (k % 3) / 2, h), (0, z.uniform(-.35, .35), z.uniform(0, 3.1)))
    for h in (.04, .28, .52, .70):
        for a, b, c in ((0, -.45, 0), (0, .45, 0), (-.45, 0, 1), (.45, 0, 1)): q.append(kasten((a, b, h), (.025 if c else .92, .92 if c else .025, .03), M['EISEN'], r=.006))
    for a in range(-3, 4):
        for b in (-.45, .45): q.append(rohr((a * .15, b, .02), (a * .15, b, .70), .009, M['EISEN'])); q.append(rohr((b, a * .15, .02), (b, a * .15, .70), .009, M['EISEN']))
    q.append(kasten((0, 0, .03), (.9, .9, .04), M['DUNKEL']))
    a = eine((0, 0, 0), (0, 0, 0)); b = eine((0, 0, 0), (0, 0, math.pi / 2)); draussen(); kamera(2.4, (0, 0, .5)); bild('korb', q); kamera(.5, (0, 0, 0)); bild('huelse0', a); bild('huelse1', b)
def stapel(): # spare floor plates on a pallet, strapped together, low enough to look across
    neu(); M = stahl(); z = .0
    for a in (-.3, 0, .3): kasten((0, a, .045), (.86, .12, .09), M['DUNKEL'], r=.01)
    for i, (d, a, b) in enumerate([(0, 0, 0), (.02, .01, -.01), (-.03, -.02, .01), (.01, 0, .02), (.06, .03, -.02), (-.02, 0, 0)]):
        z = .125 + i * .066; kasten((a, b, z), (.84, .84, .052), M['WAND' if i % 3 else 'TUER'], (0, 0, d), .012)
    for a in (-.30, .30):
        for b in (-.30, .30): rund((a, b, z + .028), (.028, .028, .012), M['EISEN'], 1)
    kasten((0, 0, .29), (.07, .90, .42), M['DUNKEL'], r=.006); draussen(); kamera(2.4, (0, 0, .5)); bild('stapel')
def wischer(): # an arm on a foot that polishes the plate beside it: wischer0 to 7 one round of its pad, 8 to 10 it lifts the pad and holds it up.
    # It reaches along -y, wischerx the same along x
    for name, grad in (('wischer', 0), ('wischerx', 90)):
        for n in range(11):
            neu(); M = stahl(); e = leer((0, 0, 0), (0, 0, math.radians(grad))); w = n * math.pi / 4; u = max(0, n - 7) / 3
            x, y, h = (.17 * math.cos(w), -1 + .17 * math.sin(w), .17) if n < 8 else (.17 * (1 - u), -1 + .48 * u, .17 + .95 * u)
            kasten((0, 0, .07), (.72, .72, .14), M['DUNKEL'], to=e); rohr((0, 0, .14), (0, 0, .50), .21, M['WAND'], e, r2=.17, seg=48); rohr((0, 0, .50), (0, 0, .60), .19, M['EISEN'], e, seg=48)
            S = Vector((0, 0, .74)); T = Vector((x, y, h + .12)); d = T - S; l = .70; m = S + d / 2; quer = Vector((d.x, d.y, 0)).normalized(); hoch = (Vector((0, 0, 1)) - d.normalized() * d.normalized().z).normalized()
            K = m + hoch * math.sqrt(max(0, l * l - d.length_squared / 4))
            rund(S, (.16, .16, .16), M['PORZ'], 1, to=e); rohr(S, K, .085, M['PORZ'], e, r2=.07); rund(K, (.105,) * 3, M['DUNKEL'], 1, to=e); rohr(K, T, .062, M['PORZ'], e, r2=.05); rund(T, (.07,) * 3, M['DUNKEL'], 1, to=e)
            k = leer((x, y, h), (-.9 * u, 0, w if n < 8 else 0), e); rohr((0, 0, .02), (0, 0, .11), .06, M['EISEN'], k); rohr((0, 0, -.03), (0, 0, .03), .235, M['WAND'], k, seg=48); rohr((0, 0, -.10), (0, 0, -.03), .25, M['FILZ'], k, r2=.235, seg=48)
            draussen(); kamera(3.2, (0, 0, .6)); bild(f'{name}{n}')
def tafel(): # an old board with flaps in a waiting hall, five fields wide, it looks along -y; view.js draws the flaps into its eight windows
    neu(); M = stahl(); F = mat((.006, .009, .011), .1, .8)
    for x in (-2.1, 2.1): kasten((x, 0, .05), (.34, .62, .10), M['DUNKEL']); rohr((x, 0, .1), (x, 0, 1.0), .075, M['EISEN'])
    kasten((0, 0, 1.60), (4.7, .34, 1.42), M['WAND'], r=.04); kasten((0, 0, 2.34), (4.8, .42, .08), M['EISEN'], r=.015); kasten((0, 0, .87), (4.8, .42, .07), M['EISEN'], r=.015)
    for i in range(4):
        for j in range(2):
            x = -1.65 + i * 1.1; z = 1.93 - j * .66; kasten((x, -.17, z), (.98, .02, .58), F, r=.01)
            for k in (-.5, .5): kasten((x + k, -.185, z), (.03, .03, .60), M['EISEN'], r=.006)
    for x in (-1.9, 0, 1.9): rohr((x, .05, 2.36), (x, .05, 2.50), .04, M['DUNKEL'])
    draussen(); kamera(6.4, (0, 0, 1.3)); bild('tafel')
def bank(): # a row of seats in a waiting hall, one field of it, back to back along x
    neu(); M = stahl()
    for x in (-.36, .36): kasten((x, 0, .03), (.07, .62, .06), M['DUNKEL'], r=.01); rohr((x, 0, .05), (x, 0, .34), .03, M['EISEN'])
    kasten((0, 0, .34), (1.0, .10, .06), M['EISEN'], r=.01)
    for s in (-1, 1):
        for x in (-.25, .25): kasten((x, s * .21, .39), (.45, .34, .05), M['FILZ'], (-s * .06, 0, 0), .02); kasten((x, s * .045, .60), (.45, .045, .36), M['FILZ'], (s * .14, 0, 0), .02)
    draussen(); kamera(2.4, (0, 0, .5)); bild('bank')
def luefter(): # a fan on the lid of a block (view.js draws the block): a collar with a deep well and a hood that leads the air over the edge, where it leaves
    # through a grille. luefter0 to 3 blow along x, y, -x, -y of a level; laeufer0 to 5 are the rotor under its guard, a fifth of a turn, a little blurred
    from PIL import Image
    def bau():
        neu(); M = stahl(); M['BLATT'] = mat((.50, .56, .58), .7, .34, fleck=(.30, .27, .22), scale=7, rau=.05); M['SCHWARZ'] = mat((.004, .006, .008), 0, .9); H = .90
        b = kasten((0, 0, H / 2), (.985, .985, H), M['DUNKEL'], r=.03); b.is_holdout = True; return M, H
    def kragen(M, H):
        q = []; N = 72; prof = [(.335, .02), (.335, .17), (.355, .20), (.385, .20), (.405, .17), (.42, .02)]
        P = [[(a * math.cos(w), a * math.sin(w), H + h) for a, h in prof] for w in (i * 2 * math.pi / N for i in range(N + 1))]; q.append(flaeche('k', P, M['WAND'])); q.append(ring((0, 0, H + .198), .37, .013, M['EISEN']))
        q.append(rohr((0, 0, H), (0, 0, H + .012), .34, M['SCHWARZ'], seg=64))
        q.append(kasten((0, 0, H + .012), (.90, .90, .03), M['TUER'], r=.012)); q.append(rohr((0, 0, H + .02), (0, 0, H + .032), .336, M['SCHWARZ'], seg=64))
        for w in range(8): a = w * math.pi / 4 + math.pi / 8; q.append(rund((.395 * math.cos(a), .395 * math.sin(a), H + .19), (.016, .016, .012), M['EISEN'], 1))
        for a in (-1, 1):
            for b in (-1, 1): q.append(rund((a * .40, b * .40, H + .03), (.022, .022, .012), M['EISEN'], 1))
        return q
    for i in range(4):
        M, H = bau(); kragen(M, H); e = leer((0, 0, 0), (0, 0, -i * math.pi / 2)) # +x of the empty is where it blows
        kasten((.44, 0, H + .075), (.13, .66, .15), M['OCKER'], r=.02, to=e); kasten((.445, 0, H + .155), (.06, .60, .02), M['DUNKEL'], r=.006, to=e)
        for k in range(4): kasten((.44, -.24 + k * .16, H + .153), (.132, .05, .008), M['DUNKEL'], (0, 0, .6), .003, to=e) # worn stripes
        kasten((.53, 0, H - .02), (.07, .66, .30), M['OCKER'], r=.02, to=e) # the hood goes down over the edge
        kasten((.50, 0, .44), (.03, .74, .62), M['WAND'], r=.012, to=e); kasten((.515, 0, .43), (.02, .62, .50), M['SCHWARZ'], r=.006, to=e)
        for k in range(6): kasten((.535, 0, .23 + k * .082), (.055, .62, .016), M['EISEN'], (0, .55, 0), .004, to=e)
        draussen(); kamera(2.4, (0, 0, .75)); bild(f'luefter{i}')
    for i in range(6):
        teile = []
        for j in range(3):
            M, H = bau(); [setattr(o, 'is_holdout', True) for o in kragen(M, H)[:1]]; w0 = math.radians(i * 12 + j * 4)
            rohr((0, 0, H + .032), (0, 0, H + .036), .333, M['SCHWARZ'], seg=64); r = leer((0, 0, H + .095), (0, 0, -w0))
            for k in range(5): # blades: wide outside, pitched
                a = k * 2 * math.pi / 5; P = []
                for u in range(9):
                    s = .07 + .25 * u / 8; b = .30 + .22 * u / 8; P.append([(s * math.cos(a + b * (v / 6 - .5) * 1.9), s * math.sin(a + b * (v / 6 - .5) * 1.9), (v / 6 - .5) * (.085 - .03 * u / 8)) for v in range(7)])
                flaeche('b', P, M['BLATT'], .008).parent = r
            rohr((0, 0, -.04), (0, 0, .05), .085, M['OCKER'], r, r2=.07, seg=48); rund((0, 0, .05), (.07, .07, .025), M['OCKER'], 1, to=r)
            for d in (.14, .24): ring((0, 0, H + .185), d, .006, M['EISEN'])
            for k in range(3): a = k * math.pi / 3 + .3; rohr((.35 * math.cos(a), .35 * math.sin(a), H + .185), (-.35 * math.cos(a), -.35 * math.sin(a), H + .185), .007, M['EISEN'], seg=12)
            draussen(); kamera(2.4, (0, 0, .75)); sc.render.filepath = f'{W}/l{j}.png'; bpy.ops.render.render(write_still=True); teile.append(np.asarray(Image.open(f'{W}/l{j}.png').convert('RGBA').convert('RGBa'), float))
        Image.frombytes('RGBa', (384, 384), np.mean(teile, 0).round().astype('uint8').tobytes()).convert('RGBA').save(f'{ART}laeufer{i}.webp', quality=88, method=6)
def luke(): # a hatch through a wall instead of a block, open at the top: lukewx and lukewy wide enough for the big core, lukesx and lukesy for a key core,
    # x or y: the way through. The core rests on the ring, view.js draws it and the light in the hatch
    for name, breit, grad in (('lukewx', .70, 0), ('lukewy', .70, 90), ('lukesx', .46, 0), ('lukesy', .46, 90)):
        neu(); M = stahl(); F = M['OCKER'] if breit > .6 else M['TUER']; e = leer((0, 0, 0), (0, 0, math.radians(grad))); s = (1 - breit) / 2; m = .5 - s / 2; o = .74 if breit > .6 else .62
        B = mat((.040, .078, .108), .5, .42, fleck=(.024, .044, .060), scale=5, rau=.15); T = mat((.055, .100, .132), .55, .40, fleck=(.034, .058, .074), scale=6)
        for k in (-1, 1): # the two cheeks, the way through runs along x
            kasten((0, k * m, .45), (.985, s, .90), B, r=.02, to=e); kasten((0, k * .497, .46), (.74, .03, .62), T, r=.012, to=e); [kasten((0, k * .512, .30 + i * .055), (.52, .02, .022), M['DUNKEL'], r=.005, to=e) for i in range(6)]; kasten((0, k * m, .05), (1.0, s + .01, .10), M['DUNKEL'], r=.012, to=e)
            kasten((0, k * (.5 - s * .5), .905), (.99, s * .94, .03), F, r=.012, to=e)
            for x in (-.40, .40): rund((x, k * m, .925), (.020, .020, .012), M['EISEN'], 1, to=e)
            for x in (-1, 1): kasten((x * .495, k * (breit / 2 + .03), .46), (.035, .06, .86), F, r=.010, to=e); kasten((x * .497, k * (.5 - .035), .46), (.02, .035, .70), M['EISEN'], r=.006, to=e)
            for z in (.30, .55): kasten((0, k * (breit / 2 + .004), z), (.80, .02, .03), M['EISEN'], r=.006, to=e) # rails inside
        kasten((0, 0, .06), (.985, breit + .02, .12), M['DUNKEL'], r=.012, to=e); kasten((0, 0, .125), (.90, breit - .06, .02), M['EISEN'], r=.006, to=e)
        for x in (-1, 1): kasten((x * .47, 0, .875), (.055, breit + .04, .06), F, r=.012, to=e); kasten((x * .485, 0, .22), (.04, breit + .04, .40), T, r=.012, to=e); kasten((x * .497, 0, .43), (.045, breit + .10, .05), F, r=.01, to=e) # lintel and sill: nobody shall think she fits through
        r = breit * .33; rohr((0, 0, .12), (0, 0, o - .10), .07, M['EISEN'], e, r2=.05); rohr((0, 0, o - .12), (0, 0, o), .06, M['DUNKEL'], e, r2=r, seg=48); ring((0, 0, o), r, .028, M['EISEN'], to=e); rohr((0, 0, o), (0, 0, o + .006), r * .86, M['RUSS'], e, seg=48)
        for k in range(4): a = k * math.pi / 2 + math.pi / 4; kasten((r * 1.02 * math.cos(a), r * 1.02 * math.sin(a), o + .02), (.05, .04, .06), M['OCKER'], (0, 0, a), .008, to=e)
        l = licht((0, 0, .30), 2.2, .12, (1, .62, .28), art='POINT'); draussen(); kamera(2.4, (0, 0, .5)); bild(name)
KRAN = (0, .5, 2.05); MITTE = (0, .3, .95); GUARD = (-.10, .36, .73); LINSE = (0, -.345, .665)
for w in WAS: globals()[w]()
