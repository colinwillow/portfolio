# Shared kit for the train's models: shapes, light and baking. Run with Blender as a Python module
# (`uv venv; uv pip install bpy pillow numpy`). Blender axes: X along the train, -Y toward the viewer, Z up.
#
# Every model is baked to ONE texture whose channels are not colours: R = the soft white light of the
# room (with all its occlusion), G = light from the accent strips alone, B = tight occlusion (creases).
# The page turns those into cream or graphite, and into whatever accent the game has (site/train.js).
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix
import numpy as np
OUT = os.path.join(os.path.dirname(__file__), '../../models/train'); os.makedirs(OUT, exist_ok=True)
D, H = 1.95, 4.1

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'
    s.world = bpy.data.worlds.new('w'); s.world.use_nodes = True; s.world.node_tree.nodes['Background'].inputs[1].default_value = 0
    global MAT, ACC, LIT
    MAT = mat('body', (.8, .8, .8)); ACC = mat('accent', (0, 0, 0), 1); LIT = mat('light', (0, 0, 0), 1)
def mat(n, c, e=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = 1; b.inputs['Specular IOR Level'].default_value = 0
    if e: b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 0
    return m
PARTS = []
def obj(bm, bevel=0, seg=1, m=None, smooth=True):
    me = bpy.data.meshes.new('m'); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); me.materials.append({None: MAT, 'a': ACC, 'l': LIT}[m])
    if smooth:
        for p in me.polygons: p.use_smooth = True
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = .6; b.harden_normals = False
    PARTS.append(o); return o
def prism(poly, x0, x1, **k):                 # a flat outline in (y, z), pushed along the train
    bm = bmesh.new(); a = [bm.verts.new((x0, y, z)) for y, z in poly]; b = [bm.verts.new((x1, y, z)) for y, z in poly]; n = len(poly)
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))
    return obj(bm, **k)
def plate(outer, holes, y0, y1, **k):         # an outline in (x, z) with holes, given thickness from y0 to y1
    R_ = [[Vector((x, 0, z)) for x, z in r] for r in [outer] + holes]; return slab(R_, Vector((0, y0, 0)), Vector((0, y1, 0)), **k)
def slab(rings, d0, d1, **k):                 # flat rings (the first is the outline, the rest are holes) given thickness from d0 to d1
    from mathutils.geometry import tessellate_polygon
    bm = bmesh.new(); f = [p for r in rings for p in r]; A = [bm.verts.new(p + d0) for p in f]; B = [bm.verts.new(p + d1) for p in f]
    for t in tessellate_polygon(rings):
        for V_ in (A, B):
            try: bm.faces.new([V_[i] for i in t])
            except ValueError: pass
    o = 0
    for r in rings: n = len(r); [bm.faces.new((A[o + i], A[o + (i + 1) % n], B[o + (i + 1) % n], B[o + i])) for i in range(n)]; o += n
    return obj(bm, **k)
def rrect(cx, cz, w, h, r, n=6):
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4); P = []
    for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
        for i in range(n + 1): a = math.radians(a0 + 90 * i / n); P.append((cx + sx * (w / 2 - r) + math.cos(a) * r, cz + sz * (h / 2 - r) + math.sin(a) * r))
    return P
def circle(cx, cz, r, n=48, ph=0): return [(cx + math.cos(ph + i / n * math.tau) * r, cz + math.sin(ph + i / n * math.tau) * r) for i in range(n)]
def box(x, y, z, w, d, h, rot=None, **k):     # centred
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.transform(bm, matrix=Matrix.Diagonal((w, d, h, 1)), verts=bm.verts)
    if rot: bmesh.ops.transform(bm, matrix=rot, verts=bm.verts)
    bmesh.ops.translate(bm, vec=(x, y, z), verts=bm.verts); return obj(bm, **k)
def tube(pts, r, n=8, closed=False, **k):     # a round bar along a path
    bm = bmesh.new(); P = [Vector(p) for p in pts]; rings = []; m = len(P); s = None
    for i, p in enumerate(P):                 # the ring's axes are CARRIED along the path, never re-derived, so nothing pinches where it turns vertical
        t = (P[(i + 1) % m] - P[i - 1]) if closed else (P[min(i + 1, m - 1)] - P[max(i - 1, 0)]); t.normalize()
        if s is None: s = t.orthogonal()
        s = (s - t * s.dot(t)).normalized(); u = s.cross(t); rr = r(i / (m - 1)) if callable(r) else r
        rings.append([bm.verts.new(p + s * math.cos(a) * rr + u * math.sin(a) * rr) for a in (j / n * math.tau for j in range(n))])
    for i in range(m if closed else m - 1):
        for j in range(n): bm.faces.new((rings[i][j], rings[(i + 1) % m][j], rings[(i + 1) % m][(j + 1) % n], rings[i][(j + 1) % n]))
    if not closed: bm.faces.new(rings[0]); bm.faces.new(rings[-1])
    return obj(bm, **k)
def lathe(prof, at=(0, 0, 0), axis='y', n=32, **k):   # (radius, along) pairs spun round an axis
    bm = bmesh.new(); f = {'y': lambda r, a, t: (math.cos(t) * r, a, math.sin(t) * r), 'z': lambda r, a, t: (math.cos(t) * r, math.sin(t) * r, a), 'x': lambda r, a, t: (a, math.cos(t) * r, math.sin(t) * r)}[axis]
    R = [[bm.verts.new(Vector(f(max(r, 1e-4), a, j / n * math.tau)) + Vector(at)) for j in range(n)] for r, a in prof]
    for i in range(len(R) - 1):
        for j in range(n): bm.faces.new((R[i][j], R[i + 1][j], R[i + 1][(j + 1) % n], R[i][(j + 1) % n]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-4); return obj(bm, **k)
def bez(*c, n=24):
    c = [Vector(p) for p in c]; out = []
    for i in range(n + 1):
        q = c[:]; t = i / n
        while len(q) > 1: q = [q[j].lerp(q[j + 1], t) for j in range(len(q) - 1)]
        out.append(q[0])
    return out
bolt = lambda x, y, z, r=.016, axis='y', s=-1: lathe([(0, s * .008), (r * .8, s * .008), (r, s * .004), (r, 0)], (x, y, z), axis, 8)

def join():
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in PARTS:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); n = bpy.data.objects.new('j', me); bpy.context.collection.objects.link(n); out.append(n); bpy.data.objects.remove(o)
    PARTS.clear(); bpy.ops.object.select_all(action='DESELECT')
    for o in out: o.select_set(True)
    bpy.context.view_layer.objects.active = out[0]; bpy.ops.object.join(); o = bpy.context.object
    with bpy.context.temp_override(object=o, active_object=o, selected_objects=[o]): bpy.ops.object.shade_auto_smooth(angle=.6)
    bpy.ops.object.modifier_apply(modifier=o.modifiers[-1].name) if o.modifiers else None
    return o
def area(loc, look, size, e, sy=None):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = e; l.size = size; l.shape = 'RECTANGLE'; l.size_y = sy or size; o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(look) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(o); return o
def emit(m, v): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = v

def bake(o, name, size=1024, spp=96, tile=0, key=None, export=True):
    s = bpy.context.scene; tris = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if os.environ.get('DRAFT'): size, spp = size // 2, 10          # a quick rough bake, to judge a shape in place
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.0012, area_weight=.6, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    ghosts = []
    for k in ([-1, 1] if tile else []):
        g = bpy.data.objects.new('g', o.data); g.location.x = k * tile; bpy.context.collection.objects.link(g); ghosts.append(g)
    img = bpy.data.images.new(name, size, size, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
    for m in o.data.materials:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    b = s.render.bake; b.margin = 6; b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False
    def run(kind, n): s.cycles.samples = n; bpy.ops.object.bake(type=kind, **({'pass_filter': {'DIRECT', 'INDIRECT'}} if kind == 'DIFFUSE' else {})); a = np.empty(size * size * 4, np.float32); img.pixels.foreach_get(a); return a.reshape(size, size, 4)[..., 0].copy()
    L = key(); emit(LIT, 5); emit(ACC, 0); R = run('DIFFUSE', spp)
    for l in L: l.hide_render = True
    emit(LIT, 0); emit(ACC, 9); G = run('DIFFUSE', spp); emit(ACC, 0)
    s.world.light_settings.distance = .22; Bc = run('AO', max(24, spp // 2))
    from PIL import Image, ImageFilter
    f = lambda a, g: Image.fromarray((np.clip(a, 0, 1) ** g * 255).astype(np.uint8)[::-1]).filter(ImageFilter.MedianFilter(3))
    Image.merge('RGB', [f(R, .5), f(G, .5), f(Bc, 1)]).save(f'{OUT}/{name}.webp', quality=86, method=6)
    for g in ghosts: bpy.data.objects.remove(g)
    for i, m in enumerate(o.data.materials):                                   # tell the page which part is which through plain names
        for n in [n for n in m.node_tree.nodes if n.type == 'TEX_IMAGE']: m.node_tree.nodes.remove(n)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); o.name = name
    if export: bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', use_selection=True, export_apply=True, export_draco_mesh_compression_enable=False, export_yup=True, export_animations=False)
    print('BAKED', name, tris, 'tris', os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB', 'R', float(np.percentile(R, 50)), float(np.percentile(R, 98)), 'G', float(np.percentile(G, 98)), flush=True)
def preview(o, name, cam, look, lens=40, dark=False, tile=0, res=(1100, 700)):   # a quick look, in Cycles, before anything is wired up
    s = bpy.context.scene; c = bpy.data.cameras.new('c'); c.lens = lens; co = bpy.data.objects.new('c', c); co.location = cam; co.rotation_euler = (Vector(look) - Vector(cam)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(co); s.camera = co
    for k in ([-2, -1, 1, 2] if tile else []): g = bpy.data.objects.new('g', o.data); g.location.x = k * tile; bpy.context.collection.objects.link(g)
    s.render.resolution_x, s.render.resolution_y = res; s.cycles.samples = 40; s.cycles.use_denoising = True; s.view_settings.view_transform = 'Standard'; s.world.node_tree.nodes['Background'].inputs[1].default_value = .35; s.render.filepath = name; bpy.ops.render.render(write_still=True)
