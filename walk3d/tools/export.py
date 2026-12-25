"""Write what the web viewer loads: geometry, light and textures into web/data/.
blender -b assets/bake.blend -P tools/export.py"""
import bpy, json, os, shutil, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from materials import MATS
A = os.path.join(HERE, "..", "assets"); LIGHT = os.path.join(A, "light"); OUT = os.path.join(HERE, "..", "web", "data")
os.makedirs(os.path.join(OUT, "tex"), exist_ok=True)
STATES = ("day", "pendant", "cove", "deck", "strip")
INDOOR = ("int", "vin", "pvin")                         # the strip is not baked for these
load = lambda st, n: np.zeros_like(np.load(os.path.join(LIGHT, f"deck_{n}.npy"))) if st == "strip" and n in INDOOR else np.load(os.path.join(LIGHT, f"{st}_{n}.npy"))
blob, prims, used, plant_mats = bytearray(), [], set(), {}

lum = lambda c: c@np.array([.2126, .7152, .0722], np.float32)
VN = ("vin", "vout", "vroof", "pvin")
tint = {}
for st in STATES[1:]:
    c = np.concatenate([load(st, "int").reshape(-1, 3), load(st, "ext").reshape(-1, 3)]).mean(0)
    tint[st] = (c/lum(c)).tolist()
vday = max(float(np.percentile(load("day", n), 99.8)) for n in VN)
vl = [max(float(np.percentile(lum(load(st, n)), 99.5)) for n in VN) for st in STATES[1:]]; assert min(vl) > 0


def heal(name, pos, nor):
    """Corners buried in a neighbour bake black; give them the light of the nearest open corner facing the same way."""
    from mathutils import kdtree
    from mathutils.bvhtree import BVHTree
    global bvh
    if bvh is None:
        vs, fs = [], []
        for n in ("int", "ext", "gnd", "vin", "vout", "vroof"):
            me = bpy.data.objects[n].data; k = len(vs); vs += [v.co[:] for v in me.vertices]; fs += [[i+k for i in p.vertices] for p in me.polygons]
        bvh = BVHTree.FromPolygons(vs, fs)
    from mathutils import Vector
    key = np.concatenate([pos.round(3), nor.round(1)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    shut = np.zeros(len(first), bool)
    for i, f in enumerate(first):
        n = Vector(nor[f]); a = n.orthogonal().normalized(); b = n.cross(a); o = Vector(pos[f])+n*.003; hit = 0
        for u, v in ((1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7)):
            d = (n+a*u+b*v).normalized(); h = bvh.ray_cast(o, d, 1.2); hit += h[0] is not None and (h[3] < .07 or h[1].dot(d) > .05)   # close by, or seen from inside a solid
        shut[i] = hit >= 4
    ok = np.flatnonzero(~shut); t = kdtree.KDTree(len(ok))
    # stay on the same strip: weigh facing far above distance
    for j in ok: t.insert(Vector(pos[first[j]]), int(j))
    t.balance(); src = np.arange(len(first))
    for i in np.flatnonzero(shut):
        for co_, j, d in t.find_n(Vector(pos[first[i]]), 60):
            if d < .9 and nor[first[i]]@nor[first[j]] > .95: src[i] = j; break
        else:                                       # nothing on the same strip: borrow from the nearest face turned roughly the same way
            for co_, j, d in t.find_n(Vector(pos[first[i]]), 60):
                if d < .4 and nor[first[i]]@nor[first[j]] > .2: src[i] = j; break
    print("HEAL", name, int(shut.sum()), "of", len(first))
    return first[src][inv]


bvh = None
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(a.tobytes()); return o


def image_name(sock):
    while sock.is_linked:
        n = sock.links[0].from_node
        if n.type == "TEX_IMAGE": return os.path.basename(bpy.path.abspath(n.image.filepath)) or n.image.name, n.image
        s = [i for i in n.inputs if i.is_linked]
        if not s: return None
        sock = s[0]
    return None


for name in ("int", "ext", "gnd")+VN+("clear",):
    o = bpy.data.objects[name]; me = o.data; mw = np.array(o.matrix_world)
    me.calc_loop_triangles()
    nt, nl = len(me.loop_triangles), len(me.loops)
    tri = np.empty(nt*3, np.int32); me.loop_triangles.foreach_get("loops", tri)
    tm = np.empty(nt, np.int32); me.loop_triangles.foreach_get("material_index", tm)
    lv = np.empty(nl, np.int32); me.loops.foreach_get("vertex_index", lv)
    co = np.empty(len(me.vertices)*3, np.float32); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)@mw[:3, :3].T+mw[:3, 3]
    no = np.empty(nl*3, np.float32); me.corner_normals.foreach_get("vector", no); no = no.reshape(-1, 3)
    uv = np.empty(nl*2, np.float32); me.uv_layers["UV0"].data.foreach_get("uv", uv); uv = uv.reshape(-1, 2)
    yup = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], -1)
    pos, nor = yup(co[lv]).astype(np.float32), yup(no)
    extra = {}
    if name in ("int", "ext", "gnd"):
        u1 = np.empty(nl*2, np.float32); me.uv_layers["UV1"].data.foreach_get("uv", u1)
        extra["uv1"] = (np.clip(u1.reshape(-1, 2), 0, 1)*65535).round().astype(np.uint16)
    elif name in VN:
        q = lambda x, m: (np.sqrt(np.clip(x/m, 0, 1))*65535).round().astype(np.uint16)
        pad = lambda a: np.concatenate([a, np.zeros((len(a), 1), np.uint16)], 1)
        pick = heal(name, co[lv], no) if name in ("vin", "vout", "vroof") else slice(None)
        extra["day"] = pad(q(load("day", name)[pick], vday))
        extra["lamp"] = np.stack([q(lum(load(st, name))[pick], m) for st, m in zip(STATES[1:], vl)], -1)
    if name in ("vin", "vout"):                                   # furniture frames sit so close to their cushions that some corners bake black
        soft = {i for i, m in enumerate(me.materials) if m.name in ("birch", "sofa", "poang", "honey", "beige")}
        lm = np.empty(nl, np.int32)
        for q_ in me.polygons: lm[q_.loop_start:q_.loop_start+q_.loop_total] = q_.material_index
        cell = np.round(pos/.7).astype(np.int64); cid = cell[:, 0]*10007+cell[:, 2]
        for i in soft:
            for c_ in np.unique(cid[lm == i]):
                k_ = np.flatnonzero((lm == i) & (cid == c_))
                for e in extra: extra[e][k_] = np.maximum(extra[e][k_], (np.median(extra[e][k_], 0)*.62).astype(np.uint16))
    n8 = np.concatenate([(np.clip(nor, -1, 1)*127).round().astype(np.int8), np.zeros((nl, 1), np.int8)], 1)
    base = lambda m: m.name if m.name in MATS else m.name.split(".")[0]
    kinds = {}
    for mi, m in enumerate(me.materials): kinds.setdefault(base(m), (m, []))[1].append(mi)
    for mname, (m, slots) in kinds.items():
        t = tri.reshape(-1, 3)[np.isin(tm, slots)].ravel()
        if not len(t): continue
        cols = [pos[t].round(4).view(np.uint8).reshape(len(t), -1), n8[t].view(np.uint8).reshape(len(t), -1), uv[t].round(5).view(np.uint8).reshape(len(t), -1)]
        cols += [np.ascontiguousarray(v[t]).view(np.uint8).reshape(len(t), -1) for v in extra.values()]
        row = np.ascontiguousarray(np.concatenate(cols, 1))
        _, first, inv = np.unique(row.view(np.dtype((np.void, row.shape[1]))).ravel(), return_index=True, return_inverse=True)
        k = t[first]
        d = dict(group=name, mat=mname, count=len(t), verts=len(k), pos=put(pos[k]), nor=put(n8[k]), uv=put(uv[k]),
                 idx=put(inv.ravel().astype(np.uint32)))
        for e, v in extra.items(): d[e] = put(np.ascontiguousarray(v[k]))
        prims.append(d); used.add(mname)
        if mname not in MATS:                         # a Poly Haven plant
            b = next(x for x in m.node_tree.nodes if x.type == "BSDF_PRINCIPLED")
            r = image_name(b.inputs["Base Color"])
            nm = mname+"_diff.webp"
            tmp = r[1].copy(); tmp.scale(512, 512); tmp.file_format = "WEBP"; tmp.filepath_raw = os.path.join(OUT, "tex", nm); tmp.save()
            plant_mats[mname] = dict(map="tex/"+nm, color="#ffffff", rough=.6, scale=1, cut=b.inputs["Alpha"].is_linked, double=True)
            print("PLANTMAT", mname, r[0], plant_mats[mname]["cut"])

mats = {}
for k in used & set(MATS):
    d = dict(MATS[k])
    for f in ("map", "nor", "rgh", "map2"):
        if f in d:
            src = os.path.join(A, d[f]); dst = "tex/"+os.path.basename(src)
            shutil.copyfile(src, os.path.join(OUT, dst)); d[f] = dst
    mats[k] = d
mats.update(plant_mats)
open(os.path.join(OUT, "scene.bin"), "wb").write(blob)
json.dump(dict(prims=prims, mats=mats, tint=tint, vday=vday, vlamp=vl), open(os.path.join(A, "scene_part.json"), "w"))
print("EXPORT", len(prims), "prims", sum(p["count"] for p in prims)//3, "tris", round(len(blob)/1e6, 1), "MB")
