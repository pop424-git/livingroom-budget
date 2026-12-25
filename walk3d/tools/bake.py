"""Bake one lighting state: blender -b assets/bake.blend -P tools/bake.py -- day|pendant|cove|deck|strip samples
The solar strip has its own colour and only reaches outdoor things."""
import bpy, os, sys, time
import numpy as np
state, spp, *only_verts = sys.argv[sys.argv.index("--")+1:]
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"))
OUT = os.path.join(A, "light"); os.makedirs(OUT, exist_ok=True)
s = bpy.context.scene
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "HIP"; p.get_devices()
for d in p.devices: d.use = d.type == "HIP"
s.render.engine = "CYCLES"; s.cycles.device = "GPU"; s.cycles.use_denoising = False
s.cycles.diffuse_bounces = 8; s.cycles.max_bounces = 10; s.cycles.sample_clamp_indirect = 4; s.cycles.transparent_max_bounces = 16
s.cycles.use_adaptive_sampling = False
b = s.render.bake
b.use_pass_direct = b.use_pass_indirect = True; b.use_pass_color = False; b.use_clear = True; b.margin = 6; b.margin_type = "EXTEND"
for o in bpy.data.objects:
    if "lamp" in o: o.hide_render = o["lamp"] != state
next(n for n in s.world.node_tree.nodes if n.type == "BACKGROUND").inputs[1].default_value = 1 if state == "day" else 0
def only(o):
    bpy.ops.object.select_all(action="DESELECT"); o.select_set(True); bpy.context.view_layer.objects.active = o
for n, size in () if only_verts else (("int", 2048), ("ext", 2048), ("gnd", 1024)):
    if state == "strip" and n == "int": continue
    t = time.time(); o = bpy.data.objects[n]; only(o)
    im = bpy.data.images.new("bake_"+n, size, size, float_buffer=True, alpha=True)
    o.data.uv_layers.active = o.data.uv_layers["UV1"]
    for m in o.data.materials:
        nd = m.node_tree.nodes.new("ShaderNodeTexImage"); nd.image = im; m.node_tree.nodes.active = nd
        for q in m.node_tree.nodes: q.select = q == nd
    s.cycles.samples = int(spp)*((4 if state == "day" else 3) if n == "int" else 1); b.target = "IMAGE_TEXTURES"
    bpy.ops.object.bake(type="DIFFUSE")
    px = np.empty(size*size*4, np.float32); im.pixels.foreach_get(px)
    np.save(os.path.join(OUT, f"{state}_{n}.npy"), px.reshape(size, size, 4)[..., :3])
    print("BAKED", state, n, round(time.time()-t, 1), "s mean", px.reshape(-1, 4)[:, :3].mean(0).round(4), flush=True)
for n in ("vin", "vout", "vroof", "pvin"):
    if state == "strip" and n in ("vin", "pvin"): continue
    t = time.time(); o = bpy.data.objects[n]; only(o); b.target = "VERTEX_COLORS"
    s.cycles.samples = int(spp)*((32 if state == "day" else 12) if n in ("vin", "pvin") else 3)   # nothing denoises these
    bpy.ops.object.bake(type="DIFFUSE")
    c = np.empty(len(o.data.loops)*4, np.float32); o.data.color_attributes["LIGHT"].data.foreach_get("color", c)
    np.save(os.path.join(OUT, f"{state}_{n}.npy"), c.reshape(-1, 4)[:, :3])
    print("BAKED", state, n, round(time.time()-t, 1), "s mean", c.reshape(-1, 4)[:, :3].mean(0).round(4), flush=True)
