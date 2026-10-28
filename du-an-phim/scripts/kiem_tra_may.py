"""Kiểm tra máy trước khi sản xuất: phiên bản Blender, GPU, tốc độ render.

Chạy từ thư mục gốc repo:
    blender -b --factory-startup -P du-an-phim/scripts/kiem_tra_may.py
Ảnh thử được lưu vào du-an-phim/output/kiem_tra/.
"""
import os
import time

import bpy

OUT_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "output", "kiem_tra")
GPU_TYPES = ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI")


def bat_gpu_cycles():
    """Bật thiết bị GPU tốt nhất cho Cycles; trả về (loại, [tên thiết bị]) hoặc (None, [])."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    for kind in GPU_TYPES:
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.refresh_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            return kind, [d.name for d in gpus]
    prefs.compute_device_type = "NONE"
    return None, []


def dung_canh():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    bpy.ops.mesh.primitive_monkey_add(location=(0, 0, 1))
    head = bpy.context.object
    bpy.ops.object.shade_smooth()
    mod = head.modifiers.new("subsurf", "SUBSURF")
    mod.levels = mod.render_levels = 2
    mat = bpy.data.materials.new("son_mai")
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (0.55, 0.06, 0.03, 1)
    bsdf.inputs["Roughness"].default_value = 0.25
    head.data.materials.append(mat)
    bpy.ops.mesh.primitive_plane_add(size=20)
    bpy.ops.object.light_add(type="SUN", rotation=(0.8, 0.2, 0.6))
    bpy.context.object.data.energy = 4
    bpy.ops.object.camera_add(location=(0, -5, 2), rotation=(1.35, 0, 0))
    sc.camera = bpy.context.object
    sc.render.resolution_x, sc.render.resolution_y = 1280, 720
    return sc


def render(sc, engine, ten):
    sc.render.engine = engine
    sc.render.filepath = os.path.join(OUT_DIR, f"{ten}.png")
    t = time.time()
    try:
        bpy.ops.render.render(write_still=True)
    except Exception as e:
        return f"LỖI ({e})"
    return f"{time.time() - t:.1f} giây/khung hình"


def main():
    os.makedirs(OUT_DIR, exist_ok=True)
    print(f"\n=== Blender {bpy.app.version_string} ===")
    kind, gpus = bat_gpu_cycles()
    print("GPU cho Cycles:", f"{kind} – {', '.join(gpus)}" if kind else "không tìm thấy, dùng CPU")

    sc = dung_canh()
    sc.cycles.device = "GPU" if kind else "CPU"
    sc.cycles.samples = 64
    print("Cycles 720p, 64 samples:", render(sc, "CYCLES", "cycles"))
    print(f"Ảnh thử lưu tại: {os.path.normpath(OUT_DIR)}", flush=True)

    engines = bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items.keys()
    eevee = next((e for e in ("BLENDER_EEVEE", "BLENDER_EEVEE_NEXT") if e in engines), None)
    if eevee:  # máy không có GPU/OpenGL có thể thoát hẳn ở bước này
        print("EEVEE 720p:", render(sc, eevee, "eevee"), flush=True)


main()
