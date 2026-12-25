"""OpenImageDenoise over the baked lightmaps: blender -b --factory-startup -P tools/denoise.py -- state"""
import bpy, os, sys
import numpy as np
st = sys.argv[-1]; L = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "light"))
s = bpy.context.scene
t = bpy.data.node_groups.new("dn", "CompositorNodeTree"); s.compositing_node_group = t
t.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
im = t.nodes.new("CompositorNodeImage"); dn = t.nodes.new("CompositorNodeDenoise"); out = t.nodes.new("NodeGroupOutput")
t.links.new(im.outputs["Image"], dn.inputs["Image"]); t.links.new(dn.outputs["Image"], out.inputs[0])
s.render.image_settings.file_format = "OPEN_EXR"; s.render.image_settings.color_depth = "32"; s.render.resolution_percentage = 100
for n in ("ext", "gnd") if st == "strip" else ("int", "ext", "gnd"):
    a = np.load(os.path.join(L, f"{st}_{n}.npy")); h, w = a.shape[:2]
    i = bpy.data.images.new("x"+n, w, h, float_buffer=True, alpha=True); i.colorspace_settings.name = "Linear Rec.709"
    i.pixels.foreach_set(np.concatenate([a, np.ones((h, w, 1), np.float32)], -1).ravel()); i.update()
    im.image = i; s.render.resolution_x, s.render.resolution_y = w, h
    s.render.filepath = os.path.join(L, f"{st}_{n}_dn.exr"); bpy.ops.render.render(write_still=True)
    r = bpy.data.images.load(s.render.filepath); px = np.empty(w*h*4, np.float32); r.pixels.foreach_get(px)
    b = px.reshape(h, w, 4)[..., :3]; b = np.where(a.sum(-1, keepdims=True) > 0, np.maximum(b, 0), 0)
    np.save(os.path.join(L, f"{st}_{n}_dn.npy"), b.astype(np.float32)); os.remove(s.render.filepath)
    print("DN", st, n, "mean before/after", a.mean().round(4), b.mean().round(4))
