"""The gates: python tore.py <work folder> [samples] [which, e.g. G]
Needs bpy (Blender as a Python package), numpy, Pillow. Renders ../art/tor<D|P|E|G><0 closed|1 open><x|y the way it spans>.webp with the
camera of the other models: a field is one unit, seen from 30 degrees, 384 pixels are 2.4 units.
"""
# Intermediate frames: blender -b -P werkzeug/tore.py -- <work folder> 12
# Then python3 werkzeug/posen.py <work folder> tor
import bpy, math, os, sys
motion = '--' in sys.argv
if motion: sys.argv = ['tore.py'] + sys.argv[sys.argv.index('--') + 1:]
from mathutils import Vector
W = sys.argv[1]; SAMPLES = int((sys.argv + [48])[2]); ARTEN = sys.argv[3] if len(sys.argv) > 3 else 'DPEG'; ART = os.path.dirname(os.path.abspath(__file__)) + '/../art/'; os.makedirs(W, exist_ok=True)
FARBE = {'D': (.0, .2, 1), 'P': (.26, .04, 1), 'E': (.0, .8, .2), 'G': (1, .5, .01)}
def szene(art, offen, quer, step=0):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; root = bpy.data.objects.new('r', None); sc.collection.objects.link(root)
    def mat(col, metal=.6, rough=.45, glow=0, wear=0):
        m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = next(n for n in t.nodes if n.type == 'BSDF_PRINCIPLED')
        b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
        if glow: b.inputs['Emission Color'].default_value = (*col, 1); b.inputs['Emission Strength'].default_value = glow
        if glow: # worn diodes: no stretch as bright as the next
            o = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 11; n.inputs['Detail'].default_value = 5; c = t.nodes.new('ShaderNodeMapRange')
            for k, v in zip(('From Min', 'From Max', 'To Min', 'To Max'), (.36, .66, .12 * glow, 1.5 * glow)): c.inputs[k].default_value = v
            t.links.new(o.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Emission Strength'])
        if wear:
            o = t.nodes.new('ShaderNodeTexCoord'); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 7; n.inputs['Detail'].default_value = 9; n.inputs['Roughness'].default_value = .72
            c = t.nodes.new('ShaderNodeValToRGB'); c.color_ramp.elements[0].position = wear; c.color_ramp.elements[1].position = wear + .06; c.color_ramp.elements[0].color = (.09, .06, .04, 1); c.color_ramp.elements[1].color = (*col, 1)
            t.links.new(o.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], c.inputs[0]); t.links.new(c.outputs[0], b.inputs['Base Color'])
        return m
    F = FARBE[art]; RAHMEN = mat((.06, .115, .14), .6, .42, wear=.38); BLATT = mat((.27, .33, .35), .75, .4, wear=.4); DUNKEL = mat((.012, .018, .022), .3, .5); GELB = mat((.75, .36, .03), .1, .5, wear=.42); LICHT = mat(F, 0, .4, 2.6 if offen else 1.1); MATT = mat(F, 0, .4, .45)
    def box(p, s, m, bevel=.012, rot=(0, 0, 0)):
        bpy.ops.mesh.primitive_cube_add(size=1, location=p, rotation=rot); o = bpy.context.object; o.scale = s; bpy.ops.object.transform_apply(location=False, rotation=False); o.data.materials.append(m); o.parent = root
        if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 2
        return o
    def rad(p, q, d, m, n=32):
        bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=q, depth=d, location=p, rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; o.data.materials.append(m); o.parent = root; b = o.modifiers.new('b', 'BEVEL'); b.width = .008
    for s in (-1, 1):
        box((s * .43, 0, .5), (.13, .36, 1.0), RAHMEN); box((s * .43, 0, .05), (.17, .44, .1), DUNKEL); box((s * .43, 0, .72), (.15, .4, .05), BLATT)
        for y in (-1, 1): box((s * .43, y * .186, .4), (.035, .02, .5), LICHT if offen else MATT, .004); box((s * .43, y * .19, .87), (.07, .02, .1), GELB, .004)
    box((0, 0, 1.06), (1.0, .4, .15), RAHMEN, .02); box((0, 0, 1.14), (.7, .24, .03), DUNKEL)
    for y in (-1, 1): box((0, y * .205, 1.06), (.46, .02, .045), LICHT, .004)
    for x in (-.4, .4): rad((x, 0, 1.08), .02, .43, BLATT, 8)
    box((0, 0, .012), (.76, .4, .024), DUNKEL, .004)
    if offen: # rolled up, only its lower rail looks out
        box((0, 0, .95), (.74, .12, .07), GELB); box((0, 0, .028), (.7, .05, .012), LICHT, .003); box((0, 0, .028), (.7, .012, .02), LICHT, 0)
    else:
        before = set(root.children)
        lift = .86 * step / 7
        for i in range(7):
            if .2 + i * .115 + lift < 1.06: box((0, 0, .2 + i * .115), (.76, .1, .1), BLATT, .022)
        box((0, 0, .09), (.76, .14, .12), GELB, .01)
        for i in range(5): box((-.3 + i * .15, 0, .09), (.05, .146, .121), DUNKEL, 0, (0, .5, 0))
        for y in (() if lift > .36 else (-1, 1)): # the lock in the middle, with a bar across the whole gate
            box((0, y * .07, .56), (.78, .05, .09), RAHMEN, .012); rad((0, y * .09, .56), .15, .07, DUNKEL); rad((0, y * .115, .56), .115, .04, LICHT); rad((0, y * .125, .56), .075, .05, DUNKEL); box((0, y * .15, .56), (.09, .02, .025), LICHT, .003)
        if step:
            for o in set(root.children) - before:
                o.location.z += lift
    if quer: root.rotation_euler.z = math.pi / 2
    def licht(p, e, size, col):
        l = bpy.data.lights.new('l', 'AREA'); l.energy = e; l.size = size; l.color = col; o = bpy.data.objects.new('l', l); sc.collection.objects.link(o); o.location = p; o.rotation_euler = (Vector((0, 0, .4)) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
    licht((-1.5, 1, 4.5), 150, 2, (.72, .9, 1)); licht((4, -1, 2), 75, 2, (.8, .93, 1)); licht((1, -4, 2), 75, 2, (.75, .9, 1))
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.05, .08, .095, 1)
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 2.4; o = bpy.data.objects.new('c', cam); sc.collection.objects.link(o); sc.camera = o; e = math.radians(30)
    ziel = Vector((0, 0, .36)); o.location = ziel + 9 * Vector((math.cos(e) * .7071, -math.cos(e) * .7071, math.sin(e))); o.rotation_euler = (ziel - o.location).to_track_quat('-Z', 'Y').to_euler()
    sc.render.engine = 'CYCLES'; sc.cycles.samples = SAMPLES; sc.cycles.use_denoising = True; sc.render.resolution_x = sc.render.resolution_y = 384; sc.render.film_transparent = True; sc.view_settings.view_transform = 'Filmic'; sc.view_settings.look = 'Medium High Contrast'; sc.view_settings.exposure = .35
    if step:
        sc.cycles.use_denoising = False
        sc.render.resolution_x = sc.render.resolution_y = 320
        i = 'DPEG'.index(art) * 12 + int(quer) * 6 + step - 1
        sc.render.filepath = f'{W}/tor_{i}.png'
        bpy.ops.render.render(write_still=True)
        return
    n = f'tor{art}{int(offen)}{"y" if quer else "x"}'; sc.render.filepath = f'{W}/{n}.png'; bpy.ops.render.render(write_still=True); return n
if motion:
    for a in ARTEN:
        for q in (False, True):
            for step in range(1, 7):
                szene(a, False, q, step)
else:
    from PIL import Image
    for n in [szene(a, o, q) for a in ARTEN for o in (False, True) for q in (False, True)]: Image.open(f'{W}/{n}.png').convert('RGBA').save(f'{ART}{n}.webp', quality=88, method=6)
