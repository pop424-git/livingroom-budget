"""Build the house from the drawings' dimensions. Run:
blender -b --factory-startup -P tools/build.py
Sizes come from drawings/*.mjs; where the photos show the built thing differs
(80 cm basin) the photos win."""
import math, os, random, sys
import bpy
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geo import Geo, V
from materials import MATS

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.abspath(os.path.join(HERE, "..", "assets"))
random.seed(4)

W, L, T, DECK = 4.0, 9.6, .10, 2.0
GND = -.45
RIDGE, HEAD = 3.65, 2.40
under = lambda x: RIDGE-(RIDGE-HEAD)*x/W if x >= 0 else RIDGE+(RIDGE-HEAD)*x/DECK
ceil = lambda x: under(x)-.10
soffit = lambda x: under(x)+.15
OVER = .80                     # gable overhang
X_E, X_W = -(DECK+T+.5), W+1.0  # eaves
DOOR = (3.40, 6.20, 0, 2.00)
WIN_N = (1.00, 2.80, .90, 2.00)
WIN_K = (.79, 1.79, 1.00, 2.00)
WIN_B = (3.35, 3.75, 1.70, 2.05)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
coll = scene.collection


def srgb(h):
    c = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
    return [x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c]


def make_material(name, d):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Roughness"].default_value = d["rough"]
    col = (*srgb(d["color"]), 1)
    b.inputs["Base Color"].default_value = col
    if "map" in d:
        uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UV0"
        mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = [1/d["scale"]]*3
        im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.join(ASSETS, d["map"]), check_existing=True)
        mx = nt.nodes.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"
        mx.inputs["Factor"].default_value = 1
        rgba = [s for s in mx.inputs if s.type == "RGBA"]
        rgba[1].default_value = col
        nt.links.new(uv.outputs[0], mp.inputs[0]); nt.links.new(mp.outputs[0], im.inputs[0])
        nt.links.new(im.outputs[0], rgba[0])
        nt.links.new([s for s in mx.outputs if s.type == "RGBA"][0], b.inputs["Base Color"])
    return m


mats = {k: make_material(k, d) for k, d in MATS.items()}

I = Geo("int")        # flat things in the room, lightmapped
E = Geo("ext")        # flat things outside, lightmapped
G = Geo("gnd")        # the ground, its own lightmap
C = Geo("vin")        # curved or tiny things in the room, lit per vertex
D = Geo("vout", .30)  # the same outside, and all the thin steel
R = Geo("vroof", .9)  # the metal roof
X = Geo("clear")      # glass and lamps, not baked

# ---------------------------------------------------------------- room shell
BX, BY = 2.0, 1.5      # bathroom inner corner
I.quad("spc", [(0, 0, 0), (BX-T, 0, 0), (BX-T, L, 0), (0, L, 0)], (0, 0, 1), (0, 1, 0))
I.quad("spc", [(BX-T, BY+T, 0), (W, BY+T, 0), (W, L, 0), (BX-T, L, 0)], (0, 0, 1), (0, 1, 0))
I.quad("bathfloor", [(BX, 0, 0), (W, 0, 0), (W, BY, 0), (BX, BY, 0)], (0, 0, 1), (1, 0, 0))
I.quad("ceiling", [(0, 0, ceil(0)), (BX-T, 0, ceil(BX-T)), (BX-T, L, ceil(BX-T)), (0, L, ceil(0))], (0, 0, -1))
I.quad("ceiling", [(BX-T, BY+T, ceil(BX-T)), (W, BY+T, ceil(W)), (W, L, ceil(W)), (BX-T, L, ceil(BX-T))], (0, 0, -1))
I.quad("ceiling", [(BX, 0, 2.3), (W, 0, 2.3), (W, BY, 2.3), (BX, BY, 2.3)], (0, 0, -1))
I.wall("wall_in", "x", 0, 0, L, 0, ceil(0), [DOOR], (1, 0, 0))
I.wall("wall_in", "x", W, BY+T, L, 0, ceil(W), [], (-1, 0, 0))
I.wall("wall_in", "y", L, 0, W, 0, ceil, [WIN_N], (0, -1, 0))
I.wall("wall_in", "y", 0, 0, BX-T, 0, ceil, [WIN_K], (0, 1, 0))
I.wall("wall_in", "x", BX-T, 0, BY+T, 0, ceil(BX-T), [], (-1, 0, 0))
BDOOR = (2.05, 2.85, 0, 2.0)
I.wall("wall_in", "y", BY+T, BX-T, W, 0, ceil, [BDOOR], (0, 1, 0))
# bathroom: tiles to 1.20 with a wood trim, paint above
for axis, at, a0, a1, n, hole in (("y", 0, BX, W, (0, 1, 0), []), ("x", BX, 0, BY, (1, 0, 0), []),
                                  ("x", W, 0, BY, (-1, 0, 0), []), ("y", BY, BX, W, (0, -1, 0), [BDOOR])):
    I.wall("tile", axis, at, a0, a1, 0, 1.2, [(h[0], h[1], 0, 1.2) for h in hole] and [(2.05, 2.85, 0, 1.1999)], n)
    hs = [WIN_B] if (axis, at) == ("y", 0) else [(h[0], h[1], 1.2, 2.0) for h in hole]
    I.wall("wall_in", axis, at, a0, a1, 1.2, 2.3, hs, n)
C.box("trim", BX, W, 0, .012, 1.19, 1.215); C.box("trim", BX, BX+.012, 0, BY, 1.19, 1.215); C.box("trim", W-.012, W, 0, BY, 1.19, 1.215)
C.box("trim", 2.9, W, BY-.012, BY, 1.19, 1.215)
# skirting
for a, b in ((0.0, DOOR[0]), (DOOR[1], L)):
    I.box("skirting", 0, .012, a, b, 0, .08, "tw")
I.box("skirting", W-.012, W, BY+T, L, 0, .08, "te")
I.box("skirting", 0, W, L-.012, L, 0, .08, "ts")
I.box("skirting", 2.92, W, BY+T, BY+T+.012, 0, .08, "tn")


# ---------------------------------------------------------------- cove troughs
def cove(side, y0, y1, out=.15, lip=.10, gap=.10, bd=.009):
    gx = (lambda u: u) if side == "door" else (lambda u: W-u)
    c0 = ceil(gx(0)); m = (ceil(gx(1))-c0); r = math.hypot(1, m)
    P = lambda v, d: (gx((v+d*m)/r), c0+(v*m-d)/r)
    wv = lambda d: -d*m
    dd = gap+lip; df = dd-bd; vo = wv(dd)+out; vi = vo-bd
    o = [P(wv(dd), dd), P(vo, dd), P(vo, gap), P(vi, gap), P(vi, df), P(wv(df), df)]
    s = 1 if side == "door" else -1
    ns = [(0, -1), (s, 0), (0, 1), (-s, 0), (0, 1)]
    for (a, b), n in zip(zip(o, o[1:]), ns):
        I.quad("ceiling", [(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], (n[0], 0, n[1]))
    z = o[5][1]+.025
    X.box("strip", gx(0), gx(.004), y0+.05, y1-.05, z-.005, z+.005)
    return z


LED_E = cove("door", 0, L)
LED_W = cove("sofa", BY+T, L)
# bathroom: a flat trough on the south wall over the vent
I.box("ceiling", BX, W, 0, .15, 2.09, 2.10, "bt"); I.box("ceiling", BX, W, .14, .15, 2.10, 2.19, "nst")
X.box("strip", BX+.05, W-.05, 0, .004, 2.12, 2.13)


# ---------------------------------------------------------------- frames
def frame(axis, hole, depth, bar=.045, bottom=True, geo=None):
    """Lining of an opening; depth = (from, to) through the wall."""
    g = geo or I
    a0, a1, z0, z1 = hole; d0, d1 = depth
    def b(a, bb, c, d):
        (g.box("frame", d0, d1, a, bb, c, d) if axis == "x" else g.box("frame", a, bb, d0, d1, c, d))
    b(a0, a0+bar, z0, z1); b(a1-bar, a1, z0, z1); b(a0+bar, a1-bar, z1-bar, z1)
    if bottom:
        b(a0+bar, a1-bar, z0, z0+bar)


def sash(axis, a0, a1, z0, z1, at, bar=.04, th=.022, mun=(), glass="glass"):
    def b(g, m, a, bb, c, d, t=th):
        (g.box(m, at-t/2, at+t/2, a, bb, c, d) if axis == "x" else g.box(m, a, bb, at-t/2, at+t/2, c, d))
    b(C, "frame", a0, a0+bar, z0, z1); b(C, "frame", a1-bar, a1, z0, z1)
    b(C, "frame", a0+bar, a1-bar, z0, z0+bar); b(C, "frame", a0+bar, a1-bar, z1-bar, z1)
    for k, v in mun:
        if k == "v": b(C, "frame", v-.009, v+.009, z0+bar, z1-bar, .014)
        else: b(C, "frame", a0+bar, a1-bar, v-.009, v+.009, .014)
    if axis == "x": X.quad(glass, [(at, a0+bar, z0+bar), (at, a1-bar, z0+bar), (at, a1-bar, z1-bar), (at, a0+bar, z1-bar)], (-1, 0, 0))
    else: X.quad(glass, [(a0+bar, at, z0+bar), (a1-bar, at, z0+bar), (a1-bar, at, z1-bar), (a0+bar, at, z1-bar)], (0, 1, 0))


frame("x", DOOR, (-T-.02, .02), .05, bottom=False)
I.box("frame", -T-.02, .02, DOOR[0], DOOR[1], -.01, .012, "t")
p = (DOOR[1]-DOOR[0]-.10)/4
for a in (DOOR[0]+.05, DOOR[1]-.05-p):                       # fixed, 2 x 4 grid
    sash("x", a, a+p, .012, 1.95, -.085, .05, mun=[("v", a+p/2), ("h", .52), ("h", .98), ("h", 1.45)])
for a in (DOOR[0]+.07, DOOR[1]-.07-p):                       # sliding pair, open
    sash("x", a, a+p, .012, 1.95, -.035, .05)
frame("y", WIN_N, (L-.02, L+T+.02))
w = (WIN_N[1]-WIN_N[0]-.09)/3
for i, y in enumerate((L+.03, L+.07, L+.03)):
    a = WIN_N[0]+.045+i*w
    sash("y", a, a+w, .945, 1.955, y)
frame("y", WIN_K, (-T-.02, .02))
sash("y", .835, 1.31, 1.045, 1.955, -.03); sash("y", 1.27, 1.745, 1.045, 1.955, -.07)
frame("y", WIN_B, (-T-.02, .02), .03)
for i in range(3):
    z = 1.735+i*.095
    X.quad("frosted", [(3.38, -.03, z), (3.72, -.03, z), (3.72, -.075, z+.10), (3.38, -.075, z+.10)], (0, 1, .4))
# bathroom door, open against the east partition
frame("y", (2.0, 2.90, 0, 2.05), (BY-.012, BY+T+.012), .05, bottom=False)
for m in ("doorframe",):
    pass
I.box("bathdoor", BX+.055, BX+.09, BY-.80, BY-.01, .01, 1.99)
C.lathe("steel", BX+.125, BY-.74, [(0, .97), (.022, .975), (.03, 1.0), (.022, 1.025), (0, 1.03)], 16)

# ---------------------------------------------------------------- outer shell
base = -.02
ot = lambda x: soffit(x)
E.wall("wall_out", "x", -T, -T, L+T, base, soffit(-T), [DOOR], (-1, 0, 0))
E.wall("wall_out", "x", W+T, -T, L+T, base, soffit(W+T), [], (1, 0, 0))
for at, n, holes in ((-T, (0, -1, 0), [WIN_K, WIN_B]), (L+T, (0, 1, 0), [WIN_N])):
    E.wall("wall_out", "y", at, 0, W+T, base, ot, holes, n)
    E.wall("wall_out", "y", at, -T, 0, base, ot, [], n)
# floor slab so no light comes up, base beams, piers
E.box("concrete", -T, W+T, -T, L+T, -.05, -.02, "b")
for y in (-T, L+T-.05): D.box("steelpaint", -T, W+T, y, y+.05, -.14, base)
for x in (-T, W+T-.05): D.box("steelpaint", x, x+.05, -T, L+T, -.14, base)
for x in (-.05, W/2, W+.03):
    for y in (0, 2.4, 4.8, 7.2, L):
        D.box("steelpaint", x-.06, x+.06, y-.06, y+.06, GND+.10, -.14, "nsew")
        E.box("concrete", x-.14, x+.14, y-.14, y+.14, GND, GND+.10, "nsewt")

# ---------------------------------------------------------------- deck
E.box("deck", -T-DECK, -T, -T, L+T, -.022, 0, "tnse", (0, 1, 0))   # board joints are in the texture
E.box("black", -T-DECK, -T, -T, L+T, -.05, -.03, "t")
ex = -T-DECK
D.box("steelpaint", ex, ex+.05, -T, L+T, -.065, -.022); D.box("steelpaint", ex, ex+.05, -T, L+T, -.20, -.15)
y = -T+.02
while y < L+T:
    D.box("steelpaint", ex+.005, ex+.6, y, y+.045, -.15, -.065); y += .40
for y in (-T, L+T-.05): D.box("steelpaint", ex, -T, y, y+.05, -.20, -.022)
POSTS = (-.04, 2.4, 4.8, 7.2, L+.04)
for y in POSTS:
    x = ex+.06
    D.box("steelpaint", x-.06, x+.06, y-.06, y+.06, GND+.12, under(x+.06), "nsew")
    E.box("concrete", x-.16, x+.16, y-.16, y+.16, GND, GND+.12, "nsewt")
# stairs, centred on the deck's 2 m width
SX = -T-1.0
for edge, d in ((-T, -1), (L+T, 1)):
    for k in (1, 2, 3):
        z = -k*.1125; o = k*.20+.06
        E.box("tread", SX-.6, SX+.6, edge+d*(o-.28), edge+d*o, z-.05, z)
        for x in (SX-.35, SX+.35):
            D.box("tread", x-.03, x+.03, edge+d*(o-.19), edge+d*(o-.13), GND, z-.05, "nsew")
    E.box("concrete", SX-.7, SX+.7, edge+d*.25, edge+d*1.0, GND, GND+.02, "tnsew")

# ---------------------------------------------------------------- roof
Y0, Y1 = -T-OVER, L+T+OVER
for y in POSTS:                                             # rafters
    y = min(max(y, 0), L)
    for a, b in ((X_E+.05, -.0), (0, X_W-.05)):
        D.beam("steelpaint", (a, y, under(a)+.05), (b, y, under(b)+.05), .05, .10)
for x in (X_E+.10, -1.75, -.95, -.14, .55, 1.45, 2.35, 3.25, 4.16, X_W-.10):  # purlins
    D.beam("steelpaint", (x, Y0+.03, under(x)+.125), (x, Y1-.03, under(x)+.125), .05, .05)
for a, b in ((X_E, 0), (0, X_W)):
    E.quad("soffit", [(a, Y0, soffit(a)), (b, Y0, soffit(b)), (b, Y1, soffit(b)), (a, Y1, soffit(a))], (0, 0, -1), (0, 1, 0))
    # ribbed metal sheet
    y = Y0-.02; pitch = .20
    ln = math.hypot(b-a, soffit(b)-soffit(a))
    while y < Y1+.02:
        prof = [(0, 0), (.12, 0), (.14, .028), (.18, .028), (.20, 0)]
        for (p0, h0), (p1, h1) in zip(prof, prof[1:]):
            ya, yb = min(y+p0, Y1+.02), min(y+p1, Y1+.02)
            if yb-ya < 1e-4: continue
            R.quad("roof", [(a, ya, soffit(a)+.06+h0), (b, ya, soffit(b)+.06+h0), (b, yb, soffit(b)+.06+h1), (a, yb, soffit(a)+.06+h1)], (0, 0, 1))
        y += pitch
for x, s in ((X_E, -1), (X_W, 1)):
    D.box("fascia", x, x+s*.02, Y0, Y1, soffit(x)-.13, soffit(x)+.05)
for y, s in ((Y0, -1), (Y1, 1)):
    for a, b in ((X_E, 0), (0, X_W)):
        D.beam("fascia", (a, y+s*.01, soffit(a)-.04), (b, y+s*.01, soffit(b)-.04), .02, .16)
        R.beam("flashing", (a, y+s*.02, soffit(a)+.075), (b, y+s*.02, soffit(b)+.075), .05, .11)
R.beam("flashing", (-.10, Y0-.04, soffit(-.10)+.10), (-.10, Y1+.04, soffit(-.10)+.10), .24, .012, (-.53, 0, 1))
R.beam("flashing", (.11, Y0-.04, soffit(.11)+.10), (.11, Y1+.04, soffit(.11)+.10), .24, .012, (.3, 0, 1))

# ---------------------------------------------------------------- deck lights
for y in (2.4, 7.2):
    x = -1.0; z = 2.78
    D.box("oak", x-.06, x-.05, y-.65, y+.65, z, z+.16); D.box("oak", x+.05, x+.06, y-.65, y+.65, z, z+.16)
    D.box("oak", x-.06, x+.06, y-.65, y+.65, z+.15, z+.16); D.box("oak", x-.05, x+.05, y-.65, y-.64, z, z+.15); D.box("oak", x-.05, x+.05, y+.64, y+.65, z, z+.15)
    X.box("tube", x-.015, x+.015, y-.60, y+.60, z+.11, z+.14)
    for yy in (y-.5, y+.5): D.box("black", x-.004, x+.004, yy-.004, yy+.004, z+.16, under(x)+.10)

# ---------------------------------------------------------------- pendants
def pendant(x, y, bottom):
    top = ceil(x)
    C.lathe("brass", x, y, [(0, top-.045), (.055, top-.045), (.06, top-.035), (.06, top+.01)], 32)
    C.lathe("brass", x, y, [(.003, bottom+.28), (.003, top-.04)], 6)
    C.lathe("brass", x, y, [(0, bottom+.215), (.05, bottom+.215), (.05, bottom+.235), (.012, bottom+.25), (.012, bottom+.29), (0, bottom+.29)], 24)
    dome = lambda r, h, z: [(r*.93, z), (r, z+h*.12), (r*.99, z+h*.35), (r*.9, z+h*.62), (r*.68, z+h*.85), (r*.36, z+h*.97), (.03, z+h)]
    X.lathe("lampglass", x, y, dome(.175, .215, bottom), 40)
    X.lathe("opal", x, y, [(0, bottom+.035), (.09, bottom+.037)]+dome(.13, .165, bottom+.045), 32)


L1, L2 = (2.4, 7.9, 2.12), (2.4, 3.73, 1.45)
pendant(*L1); pendant(*L2)

# ---------------------------------------------------------------- kitchen
I.box("fridge", .08, .63, .03, .56, .03, .97, "n"); I.box("black", .08, .63, .03, .56, .03, .97, "tew")
C.box("steel", .10, .115, .56, .585, .74, .90)
C.box("black", .08, .63, .555, .563, .695, .705)
I.box("white", .69, 1.89, .02, .56, .08, .821, "ew"); I.box("black", .69, 1.89, .02, .52, 0, .08, "n")
for a in (.69, 1.09, 1.49):
    z1 = .665 if a < .7 else .82
    I.box("white", a+.002, a+.398, .56, .58, .083, z1)
    if a < .7: I.box("white", a+.002, a+.398, .56, .58, .669, .82)
# counter with the sink cut out
s0, s1, t0, t1 = 1.52, 1.86, .10, .52
for x0, x1, y0, y1 in ((.68, s0, 0, .61), (s1, 1.90, 0, .61), (s0, s1, 0, t0), (s0, s1, t1, .61)):
    I.box("counter", x0, x1, y0, y1, .821, .85, "t"+("n" if y1 > .6 else ""), (1, 0, 0))
I.box("counter", .68, 1.90, 0, .61, .821, .85, "e")
def basin(mat, x0, x1, y0, y1, zt, zb, g=C):
    def f(u, v):
        a = u*2*math.pi; q = 4.5
        c, s = math.cos(a), math.sin(a)
        k = (abs(c)**q+abs(s)**q)**(-1/q)
        r = [1.08, 1.0, .97, .93, .80, .35, 0][min(int(v*6+1e-6), 6)]
        z = [zt+.003, zt+.003, zt-.02, zb+.03, zb+.004, zb, zb][min(int(v*6+1e-6), 6)]
        return ((x0+x1)/2+c*k*r*(x1-x0)/2, (y0+y1)/2+s*k*r*(y1-y0)/2, z)
    g.grid(mat, f, 40, 6, flip=True)
basin("steel", s0, s1, t0, t1, .85, .69)
def tube(mat, pts, r, g=C, seg=10):
    for a, b in zip(pts, pts[1:]):
        g.beam(mat, a, b, r*2, r*2, (0, 0, 1) if abs(a[2]-b[2]) < .9*math.dist(a, b) else (1, 0, 0))
arc = [(1.69, .06, .85), (1.69, .06, 1.07)]+[(1.69, .06+.075-.075*math.cos(t*math.pi/8), 1.07+.075*math.sin(t*math.pi/8)) for t in range(1, 9)]+[(1.69, .21, 1.02)]
tube("steel", arc, .010); C.box("steel", 1.675, 1.705, .045, .075, .85, .90); C.box("steel", 1.705, 1.75, .055, .065, .885, .895)
I.box("white", .12, .48, .0, .07, 1.70, 2.0, "tbnew"); C.box("black", .18, .42, .07, .073, 1.79, 1.91)

# ---------------------------------------------------------------- plates
def plate(axis, at, a, z, n, w=.12, h=.072, g=C, rock=2):
    s = n
    def b(m, a0, a1, z0, z1, d0, d1):
        (g.box(m, at+s*d0, at+s*d1, a0, a1, z0, z1) if axis == "x" else g.box(m, a0, a1, at+s*d0, at+s*d1, z0, z1))
    b("white", a-w/2, a+w/2, z-h/2, z+h/2, 0, .008)
    for i in range(rock):
        c = a-w/2+w*(i+.5)/rock
        b("skirting", c-w/rock*.36, c+w/rock*.36, z-h*.32, z+h*.32, .008, .011)
plate("x", 0, 6.50, 1.24, 1, rock=3); plate("x", 0, 6.50, 1.15, 1, rock=1); plate("x", 0, 6.80, .40, 1)
plate("x", W, 3.73, .60, -1); plate("x", W, 6.17, .40, -1); plate("y", BY+T, 3.08, 1.20, 1)
plate("y", 0, .57, 1.155, 1, .072, .12, rock=1)
plate("x", -T, 6.50, 1.20, -1, g=D, rock=1); plate("x", -T, 6.76, 1.0, -1, g=D); plate("x", -T, 3.10, .40, -1, g=D)

# ---------------------------------------------------------------- bathroom
I.box("bathwood", 2.07, 2.87, 0, .44, .45, .78, "bnew"); C.box("black", 2.468, 2.472, .44, .442, .46, .77)
I.box("ceramic", 2.05, 2.89, 0, .47, .78, .86, "nsewb")
for x0, x1, y0, y1 in ((2.05, 2.14, 0, .47), (2.80, 2.89, 0, .47), (2.14, 2.80, 0, .12), (2.14, 2.80, .42, .47)):
    I.box("ceramic", x0, x1, y0, y1, .85, .86, "t")
basin("ceramic", 2.14, 2.80, .12, .42, .86, .76)
tube("steel", [(2.47, .06, .86), (2.47, .06, .98), (2.47, .17, .97)], .012)
I.box("frame", 2.12, 2.82, 0, .025, 1.30, 1.85); C.box("mirror", 2.15, 2.79, .025, .027, 1.33, 1.82)
def toilet(cx, cy):
    """Back against the west wall, facing east."""
    egg = lambda a, r: (cx+.05-(.24+.06*max(0, math.cos(a)))*math.cos(a)*r, cy+.185*math.sin(a)*r)
    def body(u, v):
        a = u*2*math.pi
        r, z = [(.62, 0), (.60, .10), (.66, .20), (.88, .32), (.99, .38), (1.0, .40)][min(int(v*5+1e-6), 5)]
        x, y = egg(a, r); return (x+(1-r)*.10, y, z)
    C.grid("ceramic", body, 36, 5)
    def lid(u, v):
        a = u*2*math.pi
        r, z = [(1.0, .40), (1.02, .41), (1.02, .435), (.97, .45), (.6, .458), (0, .46)][min(int(v*5+1e-6), 5)]
        x, y = egg(a, r); return (x, y, z)
    C.grid("ceramic", lid, 36, 5)
    C.cushion("ceramic", cx+.20, 3.985, cy-.19, cy+.19, .02, .40, .03)
    C.cushion("ceramic", cx+.24, 3.985, cy-.20, cy+.20, .40, .78, .03); C.cushion("ceramic", cx+.23, 3.99, cy-.21, cy+.21, .775, .815, .015)
    C.lathe("steel", cx+.36, cy, [(.02, .815), (.02, .822), (0, .823)], 16)
toilet(3.50, .72)
C.box("steel", 3.93, 3.985, .28, .31, .60, .70); tube("steel", [(3.95, .295, .60), (3.93, .30, .42), (3.96, .33, .33), (3.985, .36, .40)], .006)
C.box("steel", 3.80, 3.90, .10, .20, .001, .004)

# ---------------------------------------------------------------- living end
# TV, 65", on the door wall, and the cabinet under it
I.box("black", .035, .075, 7.375, 8.825, .75, 1.58, "tbnse"); I.box("screen", .035, .076, 7.382, 8.818, .757, 1.573, "w")
C.box("black", 0, .035, 7.95, 8.25, 1.05, 1.30)
I.box("oak", .02, .42, 7.20, 9.00, .12, .45)
for i in range(4):
    a = 7.21+i*.4475
    I.box("oak", .42, .435, a+.002, a+.4455, .13, .44)
for y in (7.28, 8.92):
    for x in (.07, .37): C.box("oak", x-.018, x+.018, y-.018, y+.018, 0, .12)
# air conditioner over the north window
C.cushion("white", 1.38, 2.42, L-.225, L-.002, 2.22, 2.53, .035); C.box("black", 1.45, 2.35, L-.229, L-.20, 2.238, 2.262)
# L sofa, back to the west wall, chaise at the north end
x1 = W-.04
C.cushion("sofa", x1-.94, x1, 6.62, 9.40, .09, .29, .04)
C.cushion("sofa", x1-1.60, x1-.90, 8.42, 9.40, .09, .29, .04)
C.cushion("sofa", x1-.22, x1, 6.62, 9.40, .20, .74, .07, (0, 0, .01), 12)
C.cushion("sofa", x1-.94, x1, 6.60, 6.80, .10, .58, .06, (0, .008, .008), 12)
C.cushion("sofa", x1-.94, x1, 9.24, 9.44, .10, .58, .06, (0, .008, .008), 12)
for a, b in ((6.81, 7.61), (7.62, 8.42)):
    C.cushion("sofa", x1-.96, x1-.20, a, b, .28, .45, .05, (.012, .004, .022), 14)
    C.cushion("sofa", x1-.42, x1-.20, a+.02, b-.02, .44, .84, .08, (.05, .01, .015), 14, ("x", 10))
C.cushion("sofa", x1-1.62, x1-.20, 8.43, 9.23, .28, .45, .05, (.012, .004, .022), 14)
C.cushion("sofa", x1-.42, x1-.20, 8.45, 9.22, .44, .84, .08, (.05, .01, .015), 14, ("x", 10))
C.cushion("pillow", x1-.56, x1-.40, 6.86, 7.28, .46, .86, .06, (.07, .0, .0), 14, ("x", 20))
C.cushion("pillow2", x1-.60, x1-.44, 7.18, 7.58, .46, .84, .06, (.07, .0, .0), 14, ("x", 24))
C.cushion("pillow2", x1-.58, x1-.42, 8.74, 9.16, .46, .86, .06, (.07, .0, .0), 14, ("x", 20))
for y in (6.70, 9.32):
    for x in (x1-.88, x1-.08): C.lathe("black", x, y, [(.015, 0), (.018, .09)], 10)
C.lathe("black", x1-1.52, 8.52, [(.015, 0), (.018, .09)], 10); C.lathe("black", x1-1.52, 9.30, [(.015, 0), (.018, .09)], 10)
# armchair, facing the door
C.cushion("sofa", 3.16, 3.94, 5.78, 6.54, .12, .30, .05)
C.cushion("sofa", 3.13, 3.78, 5.92, 6.40, .29, .45, .05, (.01, .01, .025), 14)
C.cushion("sofa", 3.72, 3.95, 5.80, 6.52, .20, .82, .08, (.03, .0, .01), 14, ("x", 8))
C.cushion("sofa", 3.16, 3.90, 5.77, 5.92, .14, .57, .055, (0, .008, .008), 12); C.cushion("sofa", 3.16, 3.90, 6.40, 6.55, .14, .57, .055, (0, .008, .008), 12)
for x in (3.24, 3.84):
    for y in (5.86, 6.46): C.lathe("oak", x, y, [(.014, 0), (.02, .13)], 10)
# rug
I.box("rug", 1.15, 2.95, 6.55, 9.25, .0, .012, "tnsew")
# dining set: table end on the west wall, three chairs, a bench
I.box("oak", 1.98, 3.98, 3.23, 4.23, .67, .70)
for x in (2.06, 3.90):
    for y in (3.31, 4.15): C.beam("oak", (x, y, 0), (x, y, .67), .05, .05, (1, 0, 0))
I.box("oak", 2.10, 3.86, 3.30, 3.325, .60, .67, "bns"); I.box("oak", 2.10, 3.86, 4.135, 4.16, .60, .67, "bns")
I.box("oak", 1.98, 3.98, 4.29, 4.67, .41, .45)
for x in (2.10, 3.86):
    I.box("oak", x-.02, x+.02, 4.32, 4.64, 0, .41, "nsew")
def chair(cx, cy):
    C.cushion("sofa", cx-.225, cx+.225, cy-.20, cy+.22, .41, .475, .03, (0, 0, .015), 12)
    C.cushion("oak", cx-.215, cx+.215, cy-.19, cy+.21, .385, .415, .012)
    for x, y, tx, ty in ((-.18, .17, -.03, .03), (.18, .17, .03, .03), (-.18, -.17, -.03, -.05), (.18, -.17, .03, -.05)):
        C.beam("oak", (cx+x+tx, cy+y+ty, 0), (cx+x, cy+y, .39), .028, .028, (1, 0, 0))
    for s in (-1, 1): C.beam("oak", (cx+s*.19, cy-.18, .38), (cx+s*.215, cy-.235, .66), .026, .026, (1, 0, 0))
    def back(u, v):                                      # a curved padded band
        a = math.pi*(1.0+u); t = v*2*math.pi
        r = 1+.055*math.cos(t)
        return (cx+.245*math.cos(a)*r, cy-.06+.20*math.sin(a)*r, .68+.085*math.sin(t))
    C.grid("sofa", back, 24, 14, flip=True)
for x in (2.42, 2.98, 3.54): chair(x, 2.97)
# blind over the north window, let halfway down, and a roller over the sink
C.box("blind", .92, 2.88, L-.075, L-.025, 2.02, 2.07)
for i in range(14):
    z = 1.99-i*.042
    C.beam("blind", (.94, L-.05, z), (2.86, L-.05, z), .046, .003, (0, .35, 1))
C.box("blind", .94, 2.86, L-.072, L-.028, 1.385, 1.41)
for x in (1.25, 1.9, 2.55): C.box("blind", x-.001, x+.001, L-.051, L-.049, 1.40, 2.03)
def roll(u, v):
    a = u*2*math.pi; return (.74+1.10*v, .06+.03*math.cos(a), 2.06+.03*math.sin(a))
C.grid("blind", roll, 16, 1); C.box("blind", .75, 1.83, .085, .088, 1.84, 2.06)
# curtains drawn back either side of the door
C.beam("frame", (.09, 2.92, 2.22), (.09, 6.44, 2.22), .024, .024)
for a, b in ((2.98, 3.44), (6.02, 6.38)):
    folds = 7
    def cur(u, v, a=a, b=b):
        s = u*folds*2*math.pi; z = 2.20-v*2.185
        sw = .7+.3*v
        return (.09+.036*math.sin(s)*sw+.006*math.sin(3*s+v*4), a+(b-a)*(u+.012*math.sin(2*s)), z)
    C.grid("curtain", cur, 98, 10)
# pictures over the bench wall, and a few things that make it lived in
for y, z, w_, h_, m in ((7.05, 1.42, .50, .70, "print1"), (7.72, 1.52, .42, .42, "print2"), (8.28, 1.42, .50, .70, "print1")):
    I.box("oak", W-.025, W, y-w_/2, y+w_/2, z-h_/2, z+h_/2, "tbnse")
    for f, t, k in (("print0", .0255, .014), (m, .026, .075)): C.box(f, W-t, W-t+.0004, y-w_/2+k, y+w_/2-k, z-h_/2+k, z+h_/2-k, "e")
    q = {"print1": ((-.06, .08, .20, .16), (.05, -.12, .17, .20)), "print2": ((0, .02, .15, .15),)}[m]
    for i, (dy, dz, a_, b_) in enumerate(q): C.box("print3" if i else "print4", W-.0265-.0002*i, W-.0262-.0002*i, y+dy-a_/2, y+dy+a_/2, z+dz-b_/2, z+dz+b_/2, "e")
# threshold under the bathroom door
I.box("frame", 2.05, 2.85, 1.5, 1.6, -.02, .004, "tns")
C.lathe("oak", 2.7, 3.73, [(0, .70), (.10, .702), (.155, .735), (.165, .765), (.150, .762), (.10, .725), (0, .72)], 32)

# ---------------------------------------------------------------- outside: ground, garden, neighbours
N = 48
gx0, gx1, gy0, gy1 = -20.0, 18.0, -15.0, 25.0
for i in range(N):
    for j in range(N):
        xs = [gx0+(gx1-gx0)*(i+k)/N for k in (0, 1)]; ys = [gy0+(gy1-gy0)*(j+k)/N for k in (0, 1)]
        G.quad("ground", [(xs[0], ys[0], GND), (xs[1], ys[0], GND), (xs[1], ys[1], GND), (xs[0], ys[1], GND)], (0, 0, 1))
# vegetable plot east of the drive: raised soil, white posts, wires, blue net
E.box("soil", -11.5, -6.6, .5, 9.5, GND, GND+.12, "tnsew")
for y in (.6, 2.8, 5.0, 7.2, 9.4):
    for x in (-6.7, -9.0, -11.3):
        E.box("post", x-.04, x+.04, y-.04, y+.04, GND, 1.35, "nsewt")
    D.beam("post", (-6.7, y, 1.33), (-11.3, y, 1.33), .03, .03)
for x in (-6.7, -7.85, -9.0, -10.15, -11.3): D.beam("wire", (x, .6, 1.36), (x, 9.4, 1.36), .008, .008)
for a, b in ((.6, 2.8), (5.0, 7.2)):
    E.quad("bluenet", [(-6.66, a, GND+.1), (-6.66, b, GND+.1), (-6.66, b, .25), (-6.66, a, .25)], (1, 0, 0))
# work shed to the north
E.box("sheet", -6.5, .5, 19.0, 19.05, GND, 2.2, "s"); E.box("roof", -7, 1, 15.5, 19.4, 2.2, 2.26)
for x in (-6.4, -3, .4):
    for y in (15.8, 18.9): D.box("steelpaint", x-.05, x+.05, y-.05, y+.05, GND, 2.2, "nsew")
# power pole and lines to the west
E.box("concrete", 10.4, 10.62, 6.0, 6.18, GND, 8.0, "nsewt"); E.box("concrete", 10.45, 10.55, 5.2, 7.0, 7.4, 7.5)
for y0 in (5.3, 5.8, 6.4, 6.9):
    for d in (-1, 1):
        pts = [(10.5+d*0, y0+d*28*t/12, 7.52-1.3*4*(t/24)*(1-t/24)) for t in range(13)]
        for a, b in zip(pts, pts[1:]): D.beam("wire", a, b, .016, .016)

objs = {g.name: g.build(mats, coll) for g in (I, E, G, C, D, R, X)}
for k, o in objs.items():
    print("GEO", k, len(o.data.polygons), "faces")


# ---------------------------------------------------------------- plants (Poly Haven)
def bring(name, pick, at, rot, scale, group):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ASSETS, "models", name, name+".gltf"))
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == "MESH"]
    keep = [o for o in meshes if any(p in o.name for p in pick)] if pick else meshes
    out = []
    for o in keep:
        c = o.copy(); c.data = o.data.copy(); coll.objects.link(c)
        mw = o.matrix_world.copy()
        if pick:                                       # these sheets lay several plants side by side
            mw.translation = (0, 0, 0)
        c.parent = None
        from mathutils import Matrix
        c.matrix_world = Matrix.Translation(V(*at)) @ Matrix.Rotation(rot, 4, "Z") @ Matrix.Scale(scale, 4) @ mw
        c["group"] = group; c.name = f"plant_{name}_{len(bpy.data.objects)}"
        out.append(c)
    for o in new:
        bpy.data.objects.remove(o)
    return out


def thin(obs, ratio):
    for o in obs:
        m = o.modifiers.new("d", "DECIMATE"); m.ratio = ratio
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.select_all(action="DESELECT"); o.select_set(True)
        bpy.ops.object.modifier_apply(modifier="d")


thin([o for o in bring("potted_plant_02", None, (.46, 9.24, 0), 0, .98, "vin") if len(o.data.polygons) > 20000], .06)
thin(bring("ceramic_vase_03", None, (3.55, 3.75, .70), .4, .55, "vin"), .2)
bring("calathea_orbifolia_01", ["_e"], (.22, 8.80, .45), .5, .55, "vin")
kinds = [("shrub_02", "_a"), ("shrub_02", "_c"), ("shrub_03", "_a"), ("shrub_03", "_b"), ("shrub_03", "_c"), ("shrub_03", "_d"), ("fern_02", "_b"), ("fern_02", "_c")]
spots = [(-7.3+random.uniform(-.3, .3), 1.2+i*.62, GND+.1) for i in range(13)]
spots += [(-8.6+random.uniform(-.5, .5), 1.0+i*1.25, GND+.1) for i in range(7)]
spots += [(6.6+random.uniform(-.3, .5), -1.0+i*.85, GND) for i in range(14)]
for i, s in enumerate(spots):
    n_, p_ = kinds[(i*5+i//3) % len(kinds)]
    bring(n_, [p_], s, random.uniform(0, 6.28), random.uniform(.9, 1.35), "vout")

for o in list(bpy.data.objects):
    if o.name.startswith("plant_"):
        bb = [o.matrix_world @ __import__("mathutils").Vector(c) for c in o.bound_box]
        if o["group"] == "vin":
            print("PLANT", o.name, len(o.data.polygons), [round(max(b[i] for b in bb)-min(b[i] for b in bb), 2) for i in range(3)], round(min(b[2] for b in bb), 2))

# ---------------------------------------------------------------- lamps, one collection per switch
def lamp(kind, name, group, loc, power, **k):
    d = bpy.data.lights.new(name, kind); d.energy = power; d.color = (1, .72, .43)
    for a, b in k.items(): setattr(d, a, b)
    o = bpy.data.objects.new(name, d); o.location = V(*loc); o["lamp"] = group; coll.objects.link(o)
    return o
from mathutils import Vector
def aim(o, d): o.rotation_euler = Vector(V(*d)).to_track_quat("-Z", "Y").to_euler()

for i, (x, y, b) in enumerate((L1, L2)): lamp("POINT", f"pendant{i}", "pendant", (x, y, b+.12), 60, shadow_soft_size=.10)
o = lamp("AREA", "bathcove", "pendant", ((BX+W)/2, .012, 2.125), 22, shape="RECTANGLE", size=1.9, size_y=.012); aim(o, (0, 1, .35))
for nm, x, z, d, y0, y1 in (("e", .012, LED_E, 1, 0, L), ("w", W-.012, LED_W, -1, BY+T, L)):
    ln = y1-y0-.1
    o = lamp("AREA", "cove_"+nm, "cove", (x, (y0+y1)/2, z), 11*ln, shape="RECTANGLE", size=.012, size_y=ln)
    o.rotation_euler = (0, math.radians(90 if d > 0 else -90), 0)
for y in (2.4, 7.2):
    o = lamp("AREA", f"deckbox{y}", "deck", (-1.0, y, 2.885), 34, shape="RECTANGLE", size=.04, size_y=1.18)

sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 5.0; sun.angle = math.radians(.6); sun.color = (1, .87, .70)
so = bpy.data.objects.new("sun", sun); so["lamp"] = "day"; coll.objects.link(so)
az, el = math.radians(122), math.radians(23)          # a late-December morning, facing the deck
so.rotation_euler = Vector((-math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), -math.sin(el))).to_track_quat("-Z", "Y").to_euler()

wd = bpy.data.worlds.new("sky"); scene.world = wd; wd.use_nodes = True
nt = wd.node_tree; bg = next(n for n in nt.nodes if n.type == "BACKGROUND")
env = nt.nodes.new("ShaderNodeTexEnvironment"); env.image = bpy.data.images.load(os.path.join(ASSETS, "hdri", "sky.hdr"))
nt.links.new(env.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = 1.0

# lamps line up with the strips; keep glass and lamp bodies out of every bake
objs["clear"].hide_render = True
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ASSETS, "scene.blend"), compress=False)
print("SAVED")
