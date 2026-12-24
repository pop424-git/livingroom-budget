"""Small geometry kit. Plan coordinates in metres, as in drawings/plan.mjs:
px runs west from the door wall's inner face, py runs north, z is up from the
room floor. Blender's x is east, so x = -px."""
import math
import bpy

V = lambda px, py, z: (-px, py, z)


def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def dot(a, b): return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
def cross(a, b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def unit(a):
    n = math.sqrt(dot(a, a)) or 1
    return (a[0]/n, a[1]/n, a[2]/n)


class Geo:
    """Collects faces per material, then becomes one Blender object."""

    def __init__(self, name, split=None):
        self.name, self.split = name, split
        self.v, self.f, self.uv, self.m, self.s = [], [], [], [], []
        self.mats = []

    def slot(self, mat):
        if mat not in self.mats:
            self.mats.append(mat)
        return self.mats.index(mat)

    def face(self, mat, pts, n=None, grain=None, uv=None, smooth=False):
        """pts are Blender-space corners; n is the wanted normal; grain is the
        direction the texture's length runs (Blender space). With split set,
        long quads are cut up so per-corner light has somewhere to vary."""
        if self.split and uv is None and len(pts) == 4:
            ln = lambda a, b: math.dist(pts[a], pts[b])
            nu = math.ceil(max(ln(0, 1), ln(3, 2))/self.split-1e-6); nv = math.ceil(max(ln(1, 2), ln(0, 3))/self.split-1e-6)
            if nu > 1 or nv > 1:
                mix = lambda a, b, t: tuple(a[k]+(b[k]-a[k])*t for k in range(3))
                at = lambda u, v: mix(mix(pts[0], pts[1], u), mix(pts[3], pts[2], u), v)
                keep, self.split = self.split, None
                for i in range(nu):
                    for j in range(nv):
                        self.face(mat, [at(i/nu, j/nv), at((i+1)/nu, j/nv), at((i+1)/nu, (j+1)/nv), at(i/nu, (j+1)/nv)], n, grain)
                self.split = keep
                return
        nn = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))
        if dot(nn, nn) < 1e-14 and len(pts) > 3:
            nn = cross(sub(pts[2], pts[0]), sub(pts[3], pts[0]))
        nn = unit(nn)
        if n and dot(nn, n) < 0:
            pts = pts[::-1]
            uv = uv[::-1] if uv else None
            nn = (-nn[0], -nn[1], -nn[2])
        if uv is None:
            g = grain or ((0, 1, 0) if abs(nn[2]) > .5 else (0, 0, 1))
            g = unit(g)
            if abs(dot(g, nn)) > .9:
                g = (1, 0, 0) if abs(nn[0]) < .5 else (0, 1, 0)
            t = unit(cross(nn, g))
            g = cross(t, nn)
            uv = [(dot(p, g), dot(p, t)) for p in pts]
        i = len(self.v)
        self.v += pts
        self.f.append(tuple(range(i, i+len(pts))))
        self.uv += uv
        self.m.append(self.slot(mat))
        self.s.append(smooth)

    def quad(self, mat, pts, n, grain=None):
        self.face(mat, [V(*p) for p in pts], V(*n), V(*grain) if grain else None)

    def box(self, mat, x0, x1, y0, y1, z0, z1, faces="tbnsew", grain=None):
        x0, x1 = sorted((x0, x1)); y0, y1 = sorted((y0, y1)); z0, z1 = sorted((z0, z1))
        q = {
            "t": ([(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], (0, 0, 1)),
            "b": ([(x0, y0, z0), (x1, y0, z0), (x1, y1, z0), (x0, y1, z0)], (0, 0, -1)),
            "n": ([(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], (0, 1, 0)),
            "s": ([(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)], (0, -1, 0)),
            "e": ([(x0, y0, z0), (x0, y1, z0), (x0, y1, z1), (x0, y0, z1)], (-1, 0, 0)),
            "w": ([(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], (1, 0, 0)),
        }
        if grain is None:
            d = (x1-x0, y1-y0, z1-z0)
            grain = [(1, 0, 0), (0, 1, 0), (0, 0, 1)][d.index(max(d))]
        for k in faces:
            self.quad(mat, *q[k], grain)

    def beam(self, mat, a, b, w, h, up=(0, 0, 1)):
        """Box from a to b (plan coords, centre line), w wide, h deep along up."""
        a, b, up = V(*a), V(*b), V(*up)
        d = unit(sub(b, a))
        s = unit(cross(d, up))
        u = cross(s, d)
        c = lambda p, i, j: tuple(p[k]+s[k]*i*w/2+u[k]*j*h/2 for k in range(3))
        for i, j, i2, j2, n in ((-1, 1, 1, 1, u), (-1, -1, 1, -1, tuple(-k for k in u)),
                                (1, -1, 1, 1, s), (-1, -1, -1, 1, tuple(-k for k in s))):
            self.face(mat, [c(a, i, j), c(a, i2, j2), c(b, i2, j2), c(b, i, j)], n, d)
        for p, n in ((a, tuple(-k for k in d)), (b, d)):
            self.face(mat, [c(p, -1, -1), c(p, 1, -1), c(p, 1, 1), c(p, -1, 1)], n)

    def wall(self, mat, axis, at, a0, a1, z0, top, holes, n):
        """Flat wall on px=at (axis 'x') or py=at (axis 'y'), cut by holes
        (a0, a1, z0, z1). top is a number or a function of the running axis.
        Every strip breaks at the same heights so neighbours share edges."""
        t = top if callable(top) else (lambda a: top)
        cuts = sorted({a0, a1, *[h[0] for h in holes], *[h[1] for h in holes]})
        zs = sorted({z0, *[h[2] for h in holes], *[h[3] for h in holes]})
        zs = [z for z in zs if z >= z0]
        p = (lambda a, z: (at, a, z)) if axis == "x" else (lambda a, z: (a, at, z))
        for a, b in zip(cuts, cuts[1:]):
            for i, lo in enumerate(zs):
                last = i == len(zs)-1
                hi = None if last else zs[i+1]
                ha, hb = (t(a), t(b)) if last else (hi, hi)
                if min(ha, hb) <= lo:
                    continue
                m, mz = (a+b)/2, (lo+(ha+hb)/2)/2
                if any(h[0] < m < h[1] and h[2] < mz < h[3] for h in holes) and not last:
                    continue
                self.quad(mat, [p(a, lo), p(b, lo), p(b, hb), p(a, ha)], n)

    def grid(self, mat, fn, nu, nv, closed_u=False, flip=False, uvs=1.0):
        """Smooth surface from fn(u, v) -> plan point, u and v in 0..1."""
        base = [[V(*fn(i/nu, j/nv)) for i in range(nu+1)] for j in range(nv+1)]
        for j in range(nv):
            for i in range(nu):
                pts = [base[j][i], base[j][i+1], base[j+1][i+1], base[j+1][i]]
                uv = [(i/nu*uvs, j/nv*uvs), ((i+1)/nu*uvs, j/nv*uvs), ((i+1)/nu*uvs, (j+1)/nv*uvs), (i/nu*uvs, (j+1)/nv*uvs)]
                if flip:
                    pts, uv = pts[::-1], uv[::-1]
                keep, kuv = [], []
                for p, w in zip(pts, uv):
                    if not any(dot(sub(p, q), sub(p, q)) < 1e-12 for q in keep):
                        keep.append(p); kuv.append(w)
                if len(keep) > 2:
                    self.face(mat, keep, uv=kuv, smooth=True)

    def lathe(self, mat, cx, cy, prof, seg=32, flip=False, sx=1, sy=1):
        """Turn profile [(r, z)...], listed bottom to top on the outside."""
        n = len(prof)-1
        def fn(u, v):
            k = min(int(v*n+1e-6), n)
            r, z = prof[k]
            a = u*2*math.pi
            return (cx+math.cos(a)*r*sx, cy+math.sin(a)*r*sy, z)
        self.grid(mat, fn, seg, n, flip=not flip)

    def cushion(self, mat, x0, x1, y0, y1, z0, z1, r=.05, puff=(0, 0, 0), seg=8, tilt=None):
        """Rounded, slightly swollen box. tilt = (axis 'x'|'y', degrees) about its base centre."""
        c = ((x0+x1)/2, (y0+y1)/2, (z0+z1)/2)
        h = (abs(x1-x0)/2, abs(y1-y0)/2, abs(z1-z0)/2)
        r = min(r, *h)
        def ease(t):  # bunch the rows towards the edges
            return math.sin((t-.5)*math.pi)
        def place(q):
            inner = [max(-(h[k]-r), min(h[k]-r, q[k]*h[k])) for k in range(3)]
            d = [q[k]*h[k]-inner[k] for k in range(3)]
            l = math.sqrt(sum(k*k for k in d)) or 1
            p = [inner[k]+d[k]/l*r for k in range(3)]
            for k in range(3):
                o = [i for i in range(3) if i != k]
                if abs(q[k]) == 1 and puff[k]:
                    p[k] += q[k]*puff[k]*(1-q[o[0]]**2)*(1-q[o[1]]**2)
            if tilt:
                a = math.radians(tilt[1]); z = p[2]+h[2]
                k = 0 if tilt[0] == "x" else 1
                p[k], z = p[k]*math.cos(a)+z*math.sin(a), z*math.cos(a)-p[k]*math.sin(a)
                p[2] = z-h[2]
            return tuple(c[k]+p[k] for k in range(3))
        size = 2*max(h)
        for k in range(3):
            o = [i for i in range(3) if i != k]
            for s in (-1, 1):
                for i in range(seg):
                    for j in range(seg):
                        pts, uv = [], []
                        for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)):
                            q = [0, 0, 0]
                            q[k] = s; q[o[0]] = ease((i+di)/seg); q[o[1]] = ease((j+dj)/seg)
                            pts.append(V(*place(q)))
                            uv.append((q[o[0]]*h[o[0]], q[o[1]]*h[o[1]]))
                        n = [0, 0, 0]; n[k] = s
                        self.face(mat, pts, V(*n) if not tilt else None, uv=uv, smooth=True) if not tilt else self._tilted(mat, pts, uv, n, tilt)

    def _tilted(self, mat, pts, uv, n, tilt):
        a = math.radians(tilt[1]); k = 0 if tilt[0] == "x" else 1
        m = list(n)
        m[k], m[2] = n[k]*math.cos(a)+n[2]*math.sin(a), n[2]*math.cos(a)-n[k]*math.sin(a)
        self.face(mat, pts, V(*m), uv=uv, smooth=True)

    def build(self, materials, coll):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata(self.v, [], self.f)
        for m in self.mats:
            me.materials.append(materials[m])
        me.polygons.foreach_set("material_index", self.m)
        me.polygons.foreach_set("use_smooth", self.s)
        uv = me.uv_layers.new(name="UV0")
        uv.data.foreach_set("uv", [c for p in self.uv for c in p])
        ob = bpy.data.objects.new(self.name, me)
        coll.objects.link(ob)
        import bmesh
        bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bm.to_mesh(me); bm.free()
        return ob
