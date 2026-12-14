# Khử nhiễu ảnh render bằng Intel Open Image Denoise rồi xuất PNG (áp dụng AgX của Blender).
# blender -b -P denoise.py -- <thu-muc-render> <duong-dan-oidnDenoise> <file-png-ra>
import bpy, sys, os, subprocess
import numpy as np

argv = sys.argv[sys.argv.index('--') + 1:]
d, oidn, out_png = argv[0], argv[1], argv[2]

def load(name):
    img = bpy.data.images.load(os.path.join(d, name))
    w, h = img.size
    a = np.empty(w * h * 4, np.float32)
    img.pixels.foreach_get(a)
    return a.reshape(h, w, 4), w, h

def write_pfm(path, rgb):
    h, w, _ = rgb.shape
    with open(path, 'wb') as f:
        f.write(b'PF\n%d %d\n-1.0\n' % (w, h))
        f.write(np.ascontiguousarray(rgb, dtype='<f4').tobytes())

def read_pfm(path):
    with open(path, 'rb') as f:
        assert f.readline().strip() == b'PF'
        w, h = map(int, f.readline().split())
        scale = float(f.readline())
        data = np.frombuffer(f.read(), dtype='<f4' if scale < 0 else '>f4')
    return data.reshape(h, w, 3)

color, w, h = load('color_0001.exr')
alb, _, _ = load('albedo_0001.exr')
nrm, _, _ = load('normal_0001.exr')
write_pfm(os.path.join(d, 'color.pfm'), color[..., :3])
write_pfm(os.path.join(d, 'albedo.pfm'), alb[..., :3])
write_pfm(os.path.join(d, 'normal.pfm'), nrm[..., :3])
subprocess.run([oidn, '-f', 'RT', '--hdr', os.path.join(d, 'color.pfm'), '--alb', os.path.join(d, 'albedo.pfm'),
                '--nrm', os.path.join(d, 'normal.pfm'), '-q', 'high', '-o', os.path.join(d, 'denoised.pfm')], check=True)
den = read_pfm(os.path.join(d, 'denoised.pfm'))

img = bpy.data.images.new('denoised', w, h, alpha=True, float_buffer=True)
img.colorspace_settings.name = 'Linear Rec.709'
rgba = np.ones((h, w, 4), np.float32)
rgba[..., :3] = den
img.pixels.foreach_set(rgba.ravel())

scene = bpy.context.scene
vs = scene.view_settings
vs.view_transform = 'AgX'
for look in ('AgX - Medium High Contrast', 'Medium High Contrast'):
    try:
        vs.look = look
        break
    except TypeError:
        pass
vs.exposure = float(os.environ.get('EXPOSURE', '0.0'))
scene.render.image_settings.file_format = 'PNG'
scene.render.image_settings.color_mode = 'RGB'
img.save_render(out_png, scene=scene)
print('DENOISE_DONE', out_png)
