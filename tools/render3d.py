# Renders the logo, the medicine pictures and the sign-in background with Blender (pip install bpy).
import bpy, math, os, random, sys
from mathutils import Vector
OUT, ONLY = sys.argv[1], sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
R = math.radians

def reset(size, samples=48, clear=True):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.samples, s.cycles.use_denoising = samples, True
    s.cycles.max_bounces = 6
    s.render.resolution_x, s.render.resolution_y = size
    s.render.film_transparent = clear
    s.render.image_settings.file_format = 'WEBP'
    s.render.image_settings.color_mode = 'RGBA' if clear else 'RGB'
    s.render.image_settings.quality = 82
    s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('w')
    s.world.use_nodes = True
    s.world.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, .82, 1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value = .45 if clear else .03

def mat(c, rough=.35, metal=0, glass=0, glow=0):
    c = tuple(int(c[i:i + 2], 16) / 255 for i in (0, 2, 4))
    c = tuple(x / 12.92 if x < .04 else ((x + .055) / 1.055) ** 2.4 for x in c) + (1,)
    m = bpy.data.materials.new('m'); m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs
    b['Base Color'].default_value, b['Roughness'].default_value, b['Metallic'].default_value = c, rough, metal
    b['Transmission Weight'].default_value = glass
    b['Coat Weight'].default_value = .4 if not metal else 0
    if glow: b['Emission Color'].default_value, b['Emission Strength'].default_value = c, glow
    return m

def done(o, m, parent=None, bevel=0, smooth=True):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = bevel, 4
    if smooth and o.type == 'MESH':
        for p in o.data.polygons: p.use_smooth = True
        if bevel or len(o.data.polygons) < 80:
            bpy.context.view_layer.objects.active = o; o.select_set(True)
            bpy.ops.object.shade_auto_smooth(angle=R(40)); o.select_set(False)
    if parent: o.parent = parent
    return o

def empty(loc=(0, 0, 0), rot=(0, 0, 0)):
    o = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]
    return o
def box(size, loc, m, parent=None, bevel=.03, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=[R(a) for a in rot])
    o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False)
    return done(o, m, parent, bevel)
def cyl(r, h, loc, m, parent=None, bevel=.03, rot=(0, 0, 0), r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r, radius2=r if r2 is None else r2, depth=h, location=loc, rotation=[R(a) for a in rot])
    return done(bpy.context.object, m, parent, bevel)
def ball(r, loc, m, parent=None, scale=(1, 1, 1)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=loc)
    o = bpy.context.object; o.scale = scale
    return done(o, m, parent)
def text(t, size, loc, m, parent=None, rot=(90, 0, 0), deep=.002, width=0, bold=.012):
    c = bpy.data.curves.new('t', 'FONT'); c.body, c.size, c.extrude, c.offset = t, size, deep, bold * size
    c.align_x = c.align_y = 'CENTER'
    o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, [R(a) for a in rot]; c.materials.append(m)
    o.visible_shadow = o.visible_glossy = False
    bpy.context.view_layer.update()
    if width and o.dimensions.x > width: c.size *= width / o.dimensions.x
    if parent: o.parent = parent
    return o
def capsule(loc, rot, a, b, parent=None, r=.16, h=.34):
    e = empty(loc, rot); e.parent = parent
    for s, m in ((1, a), (-1, b)):
        cyl(r * (1.03 if s > 0 else 1), h, (0, 0, s * h / 2), m, e, 0); ball(r * (1.03 if s > 0 else 1), (0, 0, s * h), m, e)
    return e
def tablet(loc, rot, m, parent=None, r=.2, h=.1):
    e = empty(loc, rot); e.parent = parent
    cyl(r, h, (0, 0, 0), m, e, .035); box((r * 1.7, .012, .01), (0, 0, h / 2), m, e, 0)
    return e

def light(loc, power, size, color=(1, 1, 1), shine=True):
    l = bpy.data.lights.new('l', 'AREA'); l.energy, l.size, l.color = power, size, color
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location, o.visible_glossy = loc, shine
    o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def camera(loc, look, lens=94, blur=0):
    c = bpy.data.cameras.new('c'); c.lens = lens
    o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = loc
    d = Vector(look) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    if blur: c.dof.use_dof, c.dof.focus_distance, c.dof.aperture_fstop = True, d.length, blur
    bpy.context.scene.camera = o
def studio():
    light((-3, -4, 4), 260, 2.5); light((4, -2, 2.5), 110, 2, (.8, 1, .93)); light((0, 4, 4), 200, 2)
    camera((0, -7.2, 2.5), (0, 0, .02))
def save(name):
    bpy.context.scene.render.filepath = f'{OUT}/{name}.webp'; bpy.ops.render.render(write_still=True)

def carton(p, name, sub, c, loc=(0, 0, 0), w=1.9, h=1.05, d=.5):
    white, col, dark = mat('f7f8f5'), mat(c), mat('17332c')
    box((w, d, h), loc, white, p, .02)
    x, y, z = loc; f = y - d / 2 - .003
    box((w * .998, .01, h * .24), (x, f, z - h * .37), col, p, 0); box((.1, .01, h * .74), (x - w / 2 + .06, f, z + h * .12), col, p, 0)
    text(name, .25, (x + .05, f - .006, z + .17), dark, p, width=w * .8); text(sub, .12, (x + .05, f - .006, z - .08), col, p, width=w * .8)
    text('HEALTHCARE PHARMACY', .075, (x, f - .008, z - h * .37), white, p, bold=.02)
    box((w * .998, d * .998, .01), (x, y, z + h / 2 + .001), col, p, 0)
def blister(p, loc, rot, pill, cap=None):
    e = empty(loc, rot); e.parent = p
    box((1.35, .62, .03), (0, 0, 0), mat('cfd6d8', .28, .9), e, .02)
    for i in range(5):
        for j in (-1, 1):
            at = (-.52 + i * .26, j * .15, .05)
            if cap: capsule(at, (90, 0, 0), pill, cap, e, .055, .1)
            else: ball(.1, at, pill, e, (1, 1, .55))
def tablets(name, sub, c, pill, cap=None):
    def go(p):
        carton(p, name, sub, c, (0, .15, .22)); blister(p, (.35, -.62, -.24), (14, 0, -12), mat(pill), cap and mat(cap))
        for x, y in ((-.62, -.62), (-.36, -.86)):
            capsule((x, y, -.22), (90, 0, 40 + 60 * x), mat(pill), mat(cap), p, .085, .15) if cap else tablet((x, y, -.23), (0, 0, 30), mat(pill), p, .13, .08)
    return go
def inhaler(p):
    blue, white, grey = mat('2f7fc4'), mat('eef3f5'), mat('c9d2d6', .25, .9)
    e = empty((-.35, -.1, .05), (0, 0, -28)); e.parent = p
    box((.5, .5, 1.05), (0, 0, .05), blue, e, .12); cyl(.19, .7, (0, 0, .75), grey, e, .05)
    box((.62, .42, .36), (.42, 0, -.34), blue, e, .1); box((.12, .36, .3), (.76, 0, -.34), white, e, .06)
    text('ALBUTEROL', .1, (0, -.256, .2), white, e, width=.42)
    carton(p, 'Albuterol', 'Inhaler 100 mcg', '2f7fc4', (.45, .75, .22), 1.3, 1.15, .4)
def sachets(p):
    for i, (x, r) in enumerate(((-.5, 10), (.5, -9), (0, 0))):
        e = empty((x, .3 - i * .22, .1), (-12, r, 0)); e.parent = p
        box((.95, .1, 1.35), (0, 0, 0), mat('f3f6f2'), e, .045); box((.955, .104, .4), (0, 0, -.42), mat('f08a24'), e, .04)
        for z in (.63, -.63): box((.97, .03, .09), (0, 0, z), mat('dfe6e2'), e, .01)
        text('ORS', .38, (0, -.06, .25), mat('f08a24'), e); text('Oral rehydration salts', .1, (0, -.06, -.03), mat('17332c'), e, width=.8)
        text('ORANGE', .11, (0, -.06, -.42), mat('ffffff'), e)
def syrup(p):
    e = empty(rot=(0, 0, -16)); e.parent = p; p = e
    b = mat('6b2f10', .08, 0, .35)
    cyl(.5, 1.05, (-.2, 0, -.05), b, p, .08); cyl(.46, .25, (-.2, 0, .55), b, p, .04, r2=.2); cyl(.22, .3, (-.2, 0, .78), mat('f5f5f2'), p, .03)
    cyl(.507, .66, (-.2, 0, -.08), mat('f7f8f5'), p, 0); cyl(.51, .14, (-.2, 0, -.34), mat('2aa36b'), p, 0)
    text('Antacid', .22, (-.2, -.53, .06), mat('17332c'), p, width=.72); text('Syrup 120 ml', .1, (-.2, -.53, -.12), mat('2aa36b'), p)
    cyl(.2, .22, (.62, -.45, -.46), mat('e8f3ef', .1, 0, .5), p, .02, r2=.25); cyl(.19, .1, (.62, -.45, -.46), mat('f3b6c6'), p, 0, r2=.21)
def thermometer(p):
    e = empty((0, 0, .12), (0, -24, -8)); e.parent = p
    box((1.7, .22, .42), (0, 0, 0), mat('f4f7f6'), e, .1); box((.5, .2, .2), (-1.05, 0, 0), mat('22997a'), e, .08)
    cyl(.05, .35, (-1.42, 0, 0), mat('d5dadd', .15, 1), e, .04, (0, 90, 0)); box((.62, .02, .26), (.1, -.11, 0), mat('b9d3c4', .15), e, .02)
    text('36.8', .22, (.1, -.125, 0), mat('17332c'), e); cyl(.09, .04, (.62, -.11, 0), mat('22997a'), e, .01, (90, 0, 0))
def masks(p):
    carton(p, 'Face masks', '3 ply, 50 pieces', '3b9fc9', (0, .25, .1), 1.9, .95, .8)
    e = empty((.25, -.62, -.2), (-62, 0, 10)); e.parent = p
    for i in range(3): box((1.15, .03, .6 - i * .16), (0, -.02 * i, 0), mat('8fd0e6', .7), e, .012)
    for s in (-1, 1):
        bpy.ops.mesh.primitive_torus_add(major_radius=.21, minor_radius=.012, location=(s * .58, 0, 0), rotation=(R(90), 0, 0)); done(bpy.context.object, mat('ffffff'), e)
def kit(p):
    red, white = mat('c9302c'), mat('fafafa')
    box((1.9, .75, 1.2), (0, 0, 0), red, p, .13); box((1.92, .77, .035), (0, 0, .2), mat('8f1f1c'), p, .01)
    for sz in ((.62, .02, .2), (.2, .022, .62)): box(sz, (0, -.385, -.08), white, p, .005)
    text('FIRST AID', .13, (0, -.39, .4), white, p)
    for x in (-.3, .3): box((.09, .1, .24), (x, 0, .68), mat('303638'), p, .03)
    box((.7, .11, .1), (0, 0, .82), mat('303638'), p, .04)
    for x in (-.65, .65): box((.18, .04, .2), (x, -.38, .2), mat('d5dadd', .2, 1), p, .02)

def heart(m, size, deep, loc=(0, 0, 0)):
    c = bpy.data.curves.new('h', 'CURVE'); c.dimensions, c.fill_mode = '2D', 'BOTH'
    s = c.splines.new('POLY'); s.points.add(119); s.use_cyclic_u = True
    ts = [i / 120 * 2 * math.pi for i in range(120)]
    q = [(math.sin(t) ** 3, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16) for t in ts]
    for _ in range(26): q = [tuple((q[i - 1][k] + 2 * q[i][k] + q[(i + 1) % 120][k]) / 4 for k in (0, 1)) for i in range(120)]
    for a, (x, y) in zip(s.points, q): a.co = (size * x, size * y, 0, 1)
    c.extrude, c.bevel_depth, c.bevel_resolution = deep, .09, 6
    o = bpy.data.objects.new('h', c); bpy.context.collection.objects.link(o)
    o.location, o.rotation_euler = loc, (R(90), 0, 0); c.materials.append(m)
    return o
def logo():
    p = empty(rot=(0, 0, 24)); green, cream = mat('1fa883', .18), mat('fbf4e2', .25)
    heart(green, 1.02, .2, (0, 0, .08)).parent = p
    c = bpy.data.curves.new('l', 'CURVE'); c.dimensions = '3D'; c.bevel_depth, c.bevel_resolution = .075, 6
    pts = ((-.8, 0), (-.36, 0), (-.18, .36), (.06, -.42), (.26, .16), (.36, 0), (.8, 0)); s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for a, (x, z) in zip(s.points, pts): a.co = (x, -.33, z + .1, 1)
    c.use_fill_caps = True
    o = bpy.data.objects.new('l', c); bpy.context.collection.objects.link(o); c.materials.append(cream); o.parent = p
    capsule((.98, -.1, -.62), (0, 38, 0), mat('f2b441', .15), cream, p, .2, .3)

def scene():
    random.seed(11)
    box((40, 40, .1), (0, 0, -.05), mat('0b2c25', .32), None, 0)
    pal = [mat(c, .22) for c in ('fbf4e2', '1fa883', 'f2b441', 'e2674a', 'f7f8f5', '7cc9b4')]
    spots = []
    for _ in range(4000):
        a, d = random.uniform(0, 2 * math.pi), random.uniform(0, 1)
        x, y = random.uniform(-6.5, 6.5), random.uniform(-3, 5.5)
        if (abs(x) < 2.1 and y < 2.2) and random.random() < .93: continue
        if any((x - u) ** 2 + (y - v) ** 2 < .62 ** 2 for u, v in spots): continue
        spots.append((x, y))
        if len(spots) == 95: break
    for x, y in spots:
        if abs(x + 3.5) < 1.4 and abs(y - .9) < 1 or abs(x - 3.7) < 1.3 and abs(y - 1) < 1.1: continue
        z = random.uniform(0, 360)
        if random.random() < .5: capsule((x, y, .17), (90, 0, z), random.choice(pal), pal[0], None, .165, .27)
        else: tablet((x, y, .07), (0, 0, z), random.choice(pal), None, random.uniform(.2, .27), .13)
    p = empty((-3.5, .9, .62), (0, 0, 14)); p.scale = (1.15,) * 3; tablets('Paracetamol', '500 mg, 20 tablets', '1fa883', 'fbf4e2')(p)
    p = empty((3.7, 1, .66), (0, 0, -14)); p.scale = (1.15,) * 3; syrup(p)
    light((-5, -2, 6), 700, 2.5, (1, .93, .8)); light((6, 5, 5), 500, 3, (.55, 1, .85), False); light((0, 6, 7), 260, 4, (1, 1, 1), False)
    camera((0, -8.2, 6.6), (0, 1.1, .2), 40, 1.6)

T = tablets
items = {
    'paracetamol-500mg': T('Paracetamol', '500 mg, 20 tablets', '22997a', 'fbfaf4'), 'ibuprofen-400mg': T('Ibuprofen', '400 mg, 20 tablets', 'd9534f', 'e9807a'),
    'aspirin-81mg': T('Aspirin', '81 mg, 30 tablets', 'd98a1f', 'f6e3b8'), 'amoxicillin-500mg': T('Amoxicillin', '500 mg, 20 capsules', 'b5332f', 'c9302c', 'f3c94b'),
    'azithromycin-250mg': T('Azithromycin', '250 mg, 6 capsules', '6b4fb0', '7b5fc4', 'f4f1fb'), 'atorvastatin-20mg': T('Atorvastatin', '20 mg, 30 tablets', '2b62b5', 'f4f7fb'),
    'lisinopril-10mg': T('Lisinopril', '10 mg, 28 tablets', 'c2447a', 'f0a9c4'), 'metformin-500mg': T('Metformin', '500 mg, 50 tablets', '0f7f8c', 'ffffff'),
    'cetirizine-10mg': T('Cetirizine', '10 mg, 10 tablets', '7a9a1e', 'eef3cf'), 'loratadine-10mg': T('Loratadine', '10 mg, 10 tablets', '3a8fd0', 'cfe6f7'),
    'albuterol-inhaler': inhaler, 'ors-sachet': sachets, 'antacid-syrup': syrup, 'digital-thermometer': thermometer, 'face-masks-50': masks, 'first-aid-kit': kit,
}
for name, go in items.items():
    if ONLY and name not in ONLY: continue
    reset((560, 560)); go(empty(rot=(0, 0, 18))); studio(); save(name)
if not ONLY or 'logo' in ONLY:
    reset((400, 400), 96); logo(); studio(); save('logo')
if not ONLY or 'medicines' in ONLY:
    reset((1600, 1000), 56, False); scene(); save('medicines')
