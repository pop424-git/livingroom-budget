"""Put the TV-wall slats, the 55" TV and the 19-panel sofa wall into ../public/walk/ without a new bake.
The light is borrowed from the bake of the bare wall. build.py holds the same sizes, so after a full rebuild
(tools/all.sh, tools/publish.py) this is not needed.
python tools/patch_tv_slats.py"""
import gzip, json, math, os, sys
import numpy as np
from PIL import Image
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public", "walk", "data")
meta = json.load(open(os.path.join(D, "scene.json")))
if meta.get("tv_slats"): sys.exit("already patched")
blob = bytearray(gzip.open(os.path.join(D, "scene.bin.gz")).read())
prim = lambda g, m: next(p for p in meta["prims"] if (p["group"], p["mat"]) == (g, m))
def view(p, key, dtype, n): return np.frombuffer(blob, dtype, p["verts"]*n, p[key]).reshape(-1, n).copy()
def put(a):
    while len(blob) % 4: blob.append(0)
    o = len(blob); blob.extend(np.ascontiguousarray(a).tobytes()); return o

# ---- the baked light of the bare walls, looked up by plan position
lin = lambda a: np.where(a <= .04045, a/12.92, ((a+.055)/1.055)**2.4)
img = {k: lin(np.asarray(Image.open(os.path.join(D, f"lm_int_{k}.webp")).convert("RGB"), np.float64)/255) for k in ("day", "lamp")}
wall = prim("int", "wall_in")
WP, WN, WL = view(wall, "pos", np.float32, 3), view(wall, "nor", np.int8, 4), view(wall, "uv1", np.uint16, 2)/65535
WT = np.frombuffer(blob, np.uint32, wall["count"], wall["idx"]).reshape(-1, 3).copy()
def light(px, y, z):
    """Day rgb and lamp levels on the long wall at px, plan y, height z."""
    face = -1 if px < 2 else 1
    for t in WT:
        if not (np.allclose(-WP[t, 0], px, atol=1e-3) and (WN[t, 0]*face > 90).all()): continue
        a, b, c = np.stack([-WP[t, 2], WP[t, 1]], 1)
        w = np.linalg.solve(np.array([[a[0], b[0], c[0]], [a[1], b[1], c[1]], [1, 1, 1]]), [y, z, 1])
        if w.min() > -1e-4:
            u, v = w@WL[t]; out = []
            for k in ("day", "lamp"):
                h, wd, _ = img[k].shape; x, r = int(u*wd), int((1-v)*h)
                out.append(img[k][max(r-1, 0):r+2, max(x-1, 0):x+2].mean((0, 1)))
            return out[0]*meta["light"]["int"]["day"], out[1]*np.array(meta["light"]["int"]["lamp"][:3])
    raise ValueError((px, y, z))

class Mesh:
    def __init__(s): s.p, s.n, s.uv, s.day, s.lamp, s.i = [], [], [], [], [], []
    def strip(s, a, b, zs, n, uvo, lit, shade):
        """A tall band between plan points a and b, facing n (plan), with a row of corners at every height."""
        k = len(s.p); nw = (-n[0], 0, -n[1])
        for z in zs:
            for x, y in (a, b):
                d, l = lit(z); q = shade(y, z)
                s.p.append((-x, z, -y)); s.n.append(nw); s.uv.append((z+uvo[0], -(x+y)+uvo[1])); s.day.append(d*q); s.lamp.append(l*q)
        for j in range(len(zs)-1): s.quad(k+2*j, k+2*j+1, k+2*j+3, k+2*j+2)
    def quad(s, *v):
        a, b, c = (np.array(s.p[i]) for i in v[:3])
        if np.cross(b-a, c-a)@np.array(s.n[v[0]]) < 0: v = v[::-1]
        s.i += [v[0], v[1], v[2], v[0], v[2], v[3]]
    def add(s, mat):
        q = lambda a, m: (np.sqrt(np.clip(np.array(a)/m, 0, 1))*65535).round().astype(np.uint16)
        n = len(s.p); pad = np.zeros((n, 1))
        meta["prims"].append(dict(group="vin", mat=mat, count=len(s.i), verts=n, pos=put(np.array(s.p, np.float32)),
            nor=put(np.hstack([np.array(s.n)*127, pad]).round().astype(np.int8)), uv=put(np.array(s.uv, np.float32)), idx=put(np.array(s.i, np.uint32)),
            day=put(q(np.hstack([s.day, pad]), meta["vday"])), lamp=put(q(np.hstack([s.lamp, pad]), np.array(meta["vlamp"])))))

# ---- the TV: 65" becomes the Xiaomi A Pro 55, 122.6 x 71.1, and moves out in front of the slats
TV = (8.1-.613, 8.1+.613, .75, 1.461)
for m in ("black", "screen"):
    p = prim("int", m); P = view(p, "pos", np.float32, 3).copy(); x, z, y = -P[:, 0], P[:, 1], -P[:, 2]
    t = (x > .03) & (x < .08) & (y > 7.37) & (y < 8.83) & (z > .74) & (z < 1.59); assert t.sum() in (4, 20)
    P[t, 0] -= .03; P[t, 2] = -(8.1+(y[t]-8.1)*1.226/1.45); P[t, 1] = TV[2]+(z[t]-.75)*.711/.83
    blob[p["pos"]:p["pos"]+P.nbytes] = P.tobytes()
p = prim("vin", "black"); P = view(p, "pos", np.float32, 3).copy()          # the bracket reaches through the slats
t = (np.abs(P[:, 0]+.035) < 1e-3) & (P[:, 2] < -7.9) & (P[:, 2] > -8.3) & (P[:, 1] > 1) & (P[:, 1] < 1.35); assert t.sum()
P[t, 0] -= .03; blob[p["pos"]:p["pos"]+P.nbytes] = P.tobytes()

# ---- slats behind it: 11 panels of 16 cm, two rows of 87 cm, standing on the cabinet
Y0, N, Z0, ROW = 7.22, 11, .312, .87
def shade(k):
    """Grooves and sides get less light, and the TV throws a soft shadow round itself."""
    def f(y, z):
        d = math.hypot(max(TV[0]-y, y-TV[1], 0), max(TV[2]-z, z-TV[3], 0))
        return k*(1-(.42 if z < TV[2] else .2)*math.exp(-d/.07))
    return f
memo = {}
def lit(z):                                                                   # from the clean wall beside the old TV
    if z not in memo: memo[z] = light(0, 7.12, max(z, .36))
    return memo[z]
slat, base = Mesh(), Mesh()
for row in range(2):
    a, b = Z0+row*ROW, Z0+(row+1)*ROW-.0015
    zs = sorted({a, b, *(z for z in np.arange(.36, 2.05, .12).round(3) if a+.01 < z < b-.01), *(z for e in TV[2:] for z in (e-.07, e-.03, e, e+.03, e+.07) if a < z < b)})
    base.strip((.006, Y0), (.006, Y0+N*.16), zs, (1, 0), (0, 0), lit, shade(.42))
    for i in range(N*4):
        y = Y0+.009+i*.04; o = ((i*.37+row*.5) % 1.2, (i*.29) % 1.2)
        slat.strip((.028, y), (.028, y+.022), zs, (1, 0), o, lit, shade(1))
        slat.strip((.006, y), (.028, y), zs, (0, -1), o, lit, shade(.62)); slat.strip((.006, y+.022), (.028, y+.022), zs, (0, 1), o, lit, shade(.62))
        k = len(slat.p)
        for x, yy in ((.006, y), (.028, y), (.028, y+.022), (.006, y+.022)):
            d, l = lit(b); slat.p.append((-x, b, -yy)); slat.n.append((0, 1, 0)); slat.uv.append((x, yy)); slat.day.append(d*.95); slat.lamp.append(l*.95)
        slat.quad(k, k+1, k+2, k+3)
slat.add("slat"); base.add("slatbase")

# ---- the sofa wall loses its 20th panel: 3.04 m of slats, bare wall and skirting where it was
p = prim("vin", "slat"); P = view(p, "pos", np.float32, 3); ix = np.frombuffer(blob, np.uint32, p["count"], p["idx"]).reshape(-1, 3).copy()
keep = ix[(-P[ix, 2]).min(1) > 6.56]; assert len(ix)-len(keep) == 4*len(ix)//80
blob[p["idx"]:p["idx"]+keep.nbytes] = keep.tobytes(); p["count"] = keep.size
p = prim("int", "baseboard"); P = view(p, "pos", np.float32, 3).copy()
t = (P[:, 0] < -3.98) & (np.abs(P[:, 2]+6.4) < 1e-3); assert t.sum() == 4
P[t, 2] = -6.56; blob[p["pos"]:p["pos"]+P.nbytes] = P.tobytes()
patch = Mesh(); top = float(view(prim("int", "slatbase"), "pos", np.float32, 3)[:, 1].max())
patch.strip((3.993, 6.385), (3.993, 6.561), list(np.linspace(0, top, 17)), (-1, 0), (0, 0), lambda z: light(4, 6.33, max(z, .11)), lambda y, z: 1)
patch.add("wall_in")

meta["bytes"] = len(blob); meta["tv_slats"] = True
open(os.path.join(D, "scene.bin.gz"), "wb").write(gzip.compress(bytes(blob), 9, mtime=0))
json.dump(meta, open(os.path.join(D, "scene.json"), "w"))
print("patched", len(slat.p), "slat corners,", len(blob), "bytes")
