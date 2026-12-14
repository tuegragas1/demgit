# Render ảnh chân thực từ file GLB bằng Blender Cycles.
# blender -b -P render.py -- <file.glb> <thu-muc-ra> <rong> <cao> <samples> [view]
import bpy, math, sys, os
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
glb, outdir, RW, RH, SPP = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4])
VIEW = argv[5] if len(argv) > 5 else 'goc'

# phải khớp VIEWS trong scene.js
VIEWS = {
    'goc': ((1.5, 1.5, 2.6), (3.6, 0.98, 0.84), 55),
    'rong': ((0.85, 1.6, 3.75), (3.4, 0.95, 0.8), 56),
}
W, H, L, MZ = 3.8, 2.85, 1.9, 0.98

def B(x, y, z):  # toạ độ three.js (y lên) -> Blender (z lên)
    return Vector((x, -z, y))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
scene = bpy.context.scene

# ---- vật liệu ----
EMIT = {
    'LED_trung_tinh_4000K': 40, 'LED_am_3000K': 25, 'LED_hat_sau_man_hinh': 25, 'Den_am_tran': 60,
    'Man_hinh_may_tinh': 2.2, 'Man_hinh_laptop': 1.8, 'Man_hinh_TV': 1.4,
}
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    bsdf = next((n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if not bsdf:
        continue
    base = mat.name.split('.')[0]
    if base in EMIT:
        bsdf.inputs['Emission Strength'].default_value = EMIT[base]
    if base == 'Kinh_khoi':
        bsdf.inputs['Roughness'].default_value = 0.03
        bsdf.inputs['Alpha'].default_value = 0.32
    if base == 'San_da_van_may':
        bsdf.inputs['Roughness'].default_value = 0.1
        bsdf.inputs['Coat Weight'].default_value = 0.35
        bsdf.inputs['Coat Roughness'].default_value = 0.03

# ---- đèn ----
def area(name, loc, size, power, color, rot=(0, 0, 0), shape='RECTANGLE', spread=None):
    d = bpy.data.lights.new(name, 'AREA')
    d.shape = shape
    if shape in ('RECTANGLE', 'ELLIPSE'):
        d.size, d.size_y = size
    else:
        d.size = size[0]
    d.energy = power
    d.color = color
    if spread:
        d.spread = spread
    o = bpy.data.objects.new(name, d)
    o.location = loc
    o.rotation_euler = rot
    o.visible_camera = False
    scene.collection.objects.link(o)
    return o

NEUTRAL = (1.0, 0.86, 0.72)
WARM = (1.0, 0.72, 0.45)
CEIL = (1.0, 0.88, 0.76)
for i, (x, z) in enumerate([(1.3, 1.35), (2.55, 1.35), (1.9, 3.0)]):
    area(f'Den_tran_{i}', B(x, H - 0.012, z), (0.1, 0.1), 55, CEIL, shape='DISK', spread=math.radians(110))
# đèn LED dưới tủ (dải dài theo trục z của three = trục -y của Blender)
area('LED_duoi_tu', B(W - 0.315, 1.388, L / 2), (0.02, L - 0.08), 16, NEUTRAL)
# đèn treo màn hình, nghiêng nhẹ về phía người ngồi
area('Den_treo_man_hinh', B(3.455, 1.284, MZ), (0.01, 0.42), 2.5, NEUTRAL, rot=(0, math.radians(-18), 0))
# đèn hắt sau màn hình chiếu vào tường
area('LED_sau_man_hinh', B(3.53, 1.08, MZ), (0.24, 0.38), 6, (0.55, 0.68, 1.0), rot=(0, math.radians(-90), 0))
# đèn trong tủ kính
for i in range(1, 4):
    zc = (i + 0.5) * L / 4
    for y in (2.076, 1.748):
        area(f'LED_tu_kinh_{i}_{y}', B(W - 0.2, y, zc), (0.26, 0.42), 1.6, WARM)

world = bpy.data.worlds.new('World')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs[0].default_value = (0.02, 0.022, 0.025, 1)
scene.world = world

# ---- camera ----
pos, tgt, vfov = VIEWS[VIEW]
cd = bpy.data.cameras.new('Cam')
cd.sensor_fit = 'VERTICAL'
cd.sensor_height = 24
cd.lens = 12 / math.tan(math.radians(vfov) / 2)
cd.clip_start = 0.02
cam = bpy.data.objects.new('Cam', cd)
scene.collection.objects.link(cam)
cam.location = B(*pos)
cam.rotation_euler = (B(*tgt) - cam.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

# ---- thiết lập render ----
r = scene.render
r.engine = 'CYCLES'
r.resolution_x, r.resolution_y, r.resolution_percentage = RW, RH, 100
c = scene.cycles
c.device = 'CPU'
c.samples = SPP
c.use_adaptive_sampling = True
c.adaptive_threshold = 0.01
c.use_denoising = False
c.max_bounces = 8
c.diffuse_bounces = 4
c.glossy_bounces = 4
c.transparent_max_bounces = 16
c.caustics_reflective = False
c.caustics_refractive = False
c.blur_glossy = 1.0
c.sample_clamp_indirect = 6
c.use_light_tree = True
r.threads_mode = 'AUTO'
r.film_transparent = False
vs = scene.view_settings
vs.view_transform = 'AgX'
for look in ('AgX - Medium High Contrast', 'Medium High Contrast'):
    try:
        vs.look = look
        break
    except TypeError:
        pass
vs.exposure = float(os.environ.get('EXPOSURE', '0.0'))

# lưu thêm albedo + normal để khử nhiễu bằng OIDN
vl = scene.view_layers[0]
vl.cycles.denoising_store_passes = True
scene.use_nodes = True
nt = scene.node_tree
for n in list(nt.nodes):
    nt.nodes.remove(n)
rl = nt.nodes.new('CompositorNodeRLayers')
comp = nt.nodes.new('CompositorNodeComposite')
nt.links.new(rl.outputs['Image'], comp.inputs['Image'])
fo = nt.nodes.new('CompositorNodeOutputFile')
fo.base_path = outdir
fo.format.file_format = 'OPEN_EXR'
fo.format.color_depth = '32'
fo.format.exr_codec = 'ZIP'
fo.file_slots.clear()
for name, sock in (('color_', 'Image'), ('albedo_', 'Denoising Albedo'), ('normal_', 'Denoising Normal')):
    fo.file_slots.new(name)
    nt.links.new(rl.outputs[sock], fo.inputs[name])

r.filepath = os.path.join(outdir, f'noisy_{VIEW}.png')
bpy.ops.render.render(write_still=True)
print('RENDER_DONE')
