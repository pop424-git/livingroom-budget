"""Render one tree as a cut-out picture: blender -b -P tools/impostor.py -- model part|- out.png"""
import bpy, os, sys, math
from mathutils import Vector
name, part, out = sys.argv[sys.argv.index("--")+1:]
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(A, "models", name, name+".gltf"))
s = bpy.context.scene
obs = []
for o in list(bpy.data.objects):
    if o.type != "MESH": continue
    if part != "-" and part not in o.name: o.hide_render = True
    else: obs.append(o)
bb = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]
lo = Vector([min(b[i] for b in bb) for i in range(3)]); hi = Vector([max(b[i] for b in bb) for i in range(3)])
size = hi-lo; c = (lo+hi)/2
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "HIP"; p.get_devices()
for d in p.devices: d.use = d.type == "HIP"
s.render.engine = "CYCLES"; s.cycles.device = "GPU"; s.cycles.samples = 48; s.cycles.use_denoising = True
s.cycles.transparent_max_bounces = 48; s.render.film_transparent = True
w = max(size.x, size.y)
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; cam.ortho_scale = max(w, size.z)
co = bpy.data.objects.new("c", cam); s.collection.objects.link(co); s.camera = co
co.location = c+Vector((0, -50, 0)); co.rotation_euler = (math.pi/2, 0, 0)
H = 1024
s.render.resolution_y = H if size.z >= w else round(H*size.z/w); s.render.resolution_x = H if w > size.z else round(H*w/size.z)
wd = bpy.data.worlds.new("w"); s.world = wd; wd.use_nodes = True
next(n for n in wd.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (.75, .85, 1, 1)
sun = bpy.data.lights.new("s", "SUN"); sun.energy = 2.6; sun.angle = .3; so = bpy.data.objects.new("s", sun); s.collection.objects.link(so)
so.rotation_euler = (math.radians(48), 0, math.radians(-28))
s.view_settings.view_transform = "Standard"
s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"
s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
print("SIZE", name, part, round(w, 2), round(size.z, 2))
