"""Give every object its light target: a packed lightmap UV, or a per-corner colour.
blender -b assets/scene.blend -P tools/prep.py"""
import bpy, os
A = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets"))
ops, ctx = bpy.ops, bpy.context
def only(*obs):
    ops.object.select_all(action="DESELECT")
    for o in obs: o.select_set(True)
    ctx.view_layer.objects.active = obs[0]
for g in ("vin", "vout"):
    ps = [o for o in bpy.data.objects if o.name.startswith("plant_") and o["group"] == g]
    only(*ps); ops.object.transform_apply(location=True, rotation=True, scale=True); ops.object.join()
    ctx.view_layer.objects.active.name = "p"+g
    ctx.view_layer.objects.active.data.uv_layers[0].name = "UV0"
for n, margin in (("int", .0022), ("ext", .0016)):
    o = bpy.data.objects[n]; only(o)
    o.data.uv_layers.new(name="UV1"); o.data.uv_layers.active = o.data.uv_layers["UV1"]
    ops.object.mode_set(mode="EDIT"); ops.mesh.select_all(action="SELECT")
    ops.uv.smart_project(angle_limit=1.0, island_margin=margin, area_weight=0, scale_to_bounds=False)
    ops.uv.select_all(action="SELECT"); ops.uv.average_islands_scale()
    ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=margin, shape_method="AABB")
    ops.object.mode_set(mode="OBJECT")
    import numpy as np
    uv = np.empty(len(o.data.loops)*2, np.float32); o.data.uv_layers["UV1"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    used = 0; area3 = 0
    for p in o.data.polygons:
        q = uv[list(p.loop_indices)]; x, y = q[:, 0], q[:, 1]
        used += abs((x*np.roll(y, -1)-y*np.roll(x, -1)).sum())/2; area3 += p.area
    print("UV", n, uv.min().round(3), uv.max().round(3), "fill", round(float(used), 3), "m2", round(area3), "texel/m @2048", round(2048*(used/area3)**.5))
o = bpy.data.objects["gnd"]
uv1 = o.data.uv_layers.new(name="UV1"); co = o.data.vertices
for l in o.data.loops:
    v = co[l.vertex_index].co; uv1.data[l.index].uv = ((v.x+18)/38, (v.y+15)/40)
for n in ("vin", "vout", "vroof", "pvin", "pvout"):
    me = bpy.data.objects[n].data
    for c in list(me.color_attributes): me.color_attributes.remove(c)
    c = me.color_attributes.new("LIGHT", "FLOAT_COLOR", "CORNER"); me.color_attributes.active_color = c
    print("VC", n, len(me.polygons), "faces")
ops.wm.save_as_mainfile(filepath=os.path.join(A, "bake.blend"), compress=False)
