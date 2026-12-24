"""Cycles stills for checking the model: blender -b assets/scene.blend -P tools/stills.py -- outdir day|night view,view size samples"""
import sys, os, math, bpy
from mathutils import Vector
out, mode, names, size, spp = sys.argv[sys.argv.index("--")+1:]
V = lambda p: Vector((-p[0], p[1], p[2]))
VIEWS = {  # eye, target (plan coordinates), lens
    "northwest": ((.5, 1.9, 1.55), (3.0, 9.0, 1.0), 18),
    "south": ((1.0, 9.1, 1.55), (2.4, 0, 1.2), 18),
    "sofa": ((.6, 5.2, 1.5), (3.6, 8.6, .8), 20),
    "tv": ((3.6, 6.0, 1.5), (0, 8.4, 1.0), 18),
    "kitchen": ((1.6, 4.0, 1.5), (1.5, 0, 1.1), 22),
    "bath": ((2.45, 1.75, 1.5), (3.1, 0, .8), 16),
    "deck": ((-1.6, 10.0, 1.6), (-.6, 0, 1.2), 20),
    "ne": ((-6.0, 14.5, 1.3), (.5, 5, 1.2), 24),
    "south_out": ((1.0, -7.5, 1.2), (.7, 0, 1.4), 24),
    "front": ((-9.5, 4.8, 1.2), (0, 4.8, 1.2), 20),
    "nw_out": ((9.0, 14.5, 1.3), (2, 6, 1.2), 22),
}
s = bpy.context.scene
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "HIP"; p.get_devices()
for d in p.devices: d.use = d.type == "HIP"
s.render.engine = "CYCLES"; s.cycles.device = "GPU"; s.cycles.samples = int(spp); s.cycles.use_denoising = True
s.cycles.max_bounces = 10; s.cycles.diffuse_bounces = 8
w, h = map(int, size.split("x")); s.render.resolution_x, s.render.resolution_y = w, h
s.render.image_settings.file_format = "JPEG"
s.view_settings.view_transform = "AgX"
cam = bpy.data.cameras.new("c"); co = bpy.data.objects.new("c", cam); s.collection.objects.link(co); s.camera = co
cam.clip_start = .02
bg = next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND")
for o in bpy.data.objects:
    if "lamp" in o: o.hide_render = (o["lamp"] == "day") != (mode == "day")
if mode == "night": bg.inputs[1].default_value = .004
for n in names.split(","):
    e, t, lens = VIEWS[n]; cam.lens = lens
    co.location = V(e); co.rotation_euler = (V(t)-V(e)).to_track_quat("-Z", "Y").to_euler()
    inside = 0 < e[0] < 4 and 0 < e[1] < 9.6
    s.view_settings.exposure = (1.7 if inside else -.4) if mode == "day" else (-.6 if inside else .6)
    s.render.filepath = os.path.join(out, f"{mode}_{n}.jpg"); bpy.ops.render.render(write_still=True)
