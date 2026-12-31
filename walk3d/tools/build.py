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
        mp = nt.nodes.new("ShaderNodeMapping"); sc = d["scale"]; mp.inputs["Scale"].default_value = [1/sc[0], 1/sc[1], 1] if isinstance(sc, tuple) else [1/sc]*3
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
# skirting: pale wood inside, the west one stops where the slats begin
for a, b in ((0.0, DOOR[0]), (DOOR[1], L)):
    I.box("baseboard", 0, .012, a, b, 0, .08, "tw")
I.box("baseboard", W-.012, W, BY+T, L-3.04, 0, .08, "te")
I.box("baseboard", 0, W, L-.012, L, 0, .08, "ts")
I.box("baseboard", 2.92, W, BY+T, BY+T+.012, 0, .08, "tn")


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
    return z, o[0][1]


LED_E = cove("door", 0, L)[0]
LED_W, SLAT_TOP = cove("sofa", BY+T, L)
SLAT_Y = L-3.04         # 19 panels of 16 cm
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
    for y in (0, 3.2, 6.4, L):
        D.box("steelpaint", x-.06, x+.06, y-.06, y+.06, GND+.10, -.14, "nsew")
        E.box("concrete", x-.14, x+.14, y-.14, y+.14, GND, GND+.10, "nsewt")

# ---------------------------------------------------------------- deck
E.box("deck", -T-DECK, -T, -T, L+T, -.022, 0, "tnse", (0, 1, 0))   # board joints are in the texture
E.box("black", -T-DECK, -T, -T, L+T, -.05, -.03, "t")
ex = -T-DECK
D.box("steelpaint", ex, ex+.05, -T, L+T, -.047, -.022); D.box("steelpaint", ex, ex+.05, -T, L+T, -.21, -.11)
y = -T+.02
while y < L+T:
    D.box("steelpaint", ex+.005, ex+.6, y, y+.045, -.11, -.047); y += .455
for y in (-T, L+T-.05): D.box("steelpaint", ex, -T, y, y+.05, -.21, -.022)
POSTS = (-.04, 3.2, 6.4, L+.04)                             # four, evenly spaced, as in the site photos
for y in POSTS:
    x = ex+.06
    D.box("steelpaint", x-.06, x+.06, y-.06, y+.06, GND+.12, under(x+.06), "nsew")
    E.box("concrete", x-.16, x+.16, y-.16, y+.16, GND, GND+.12, "nsewt")
# stairs, centred on the deck's 2 m width
SX = -T-1.0
for edge, d in ((-T, -1), (L+T, 1)):
    for k in (1, 2, 3):
        z = -k*.1125; o = k*.20+.06
        E.box("deck", SX-.6, SX+.6, edge+d*(o-.28), edge+d*o, z-.05, z, "tbnsew", (1, 0, 0))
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
    E.quad("soffit", [(a, Y0, soffit(a)), (b, Y0, soffit(b)), (b, Y1, soffit(b)), (a, Y1, soffit(a))], (0, 0, -1), (b-a, 0, soffit(b)-soffit(a)))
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

for a, b in ((-T, DOOR[0]), (DOOR[1], L+T)):
    E.box("baseboard_out", -T-.014, -T, a, b, 0, .08, "tnse")

# ---------------------------------------------------------------- deck lights
DECK_LED = (2.55, 7.05)                        # slim battens under the middle purlin, clear of the rafters
LED_X = -.95; LED_Z = under(LED_X)+.10
for y in DECK_LED:
    D.box("white", LED_X-.022, LED_X+.022, y-.30, y+.30, LED_Z-.028, LED_Z, "tnsew")
    X.box("tube", LED_X-.018, LED_X+.018, y-.29, y+.29, LED_Z-.040, LED_Z-.028)

# solar strip on the inner side of the edge beams, round the deck and under both gable walls: the beam hides the strip and cuts
# the light off just outside the edge, as in the evening photos
EDGE = [((ex+.075, -T+.08, -.130), (ex+.075, L+T-.08, -.130)), ((ex+.10, -T+.075, -.130), (-T-.05, -T+.075, -.130)), ((ex+.10, L+T-.075, -.130), (-T-.05, L+T-.075, -.130)),
        ((.05, -T+.075, -.085), (W-.05, -T+.075, -.085)), ((.05, L+T-.075, -.085), (W-.05, L+T-.075, -.085))]
for a, b in EDGE: X.beam("strip", a, b, .010, .004)

# ---------------------------------------------------------------- pendants
def pendant(x, y, bottom, dia):
    top = ceil(x); k = dia/.35
    h = lambda v: bottom+v*k
    C.lathe("brass", x, y, [(0, top-.045), (.055, top-.045), (.06, top-.035), (.06, top+.01)], 32)
    C.lathe("brass", x, y, [(.003, h(.28)), (.003, top-.04)], 6)
    C.lathe("brass", x, y, [(0, h(.215)), (.05*k, h(.215)), (.05*k, h(.235)), (.012, h(.25)), (.012, h(.29)), (0, h(.29))], 24)
    dome = [(.90, 0), (.985, .11), (1, .24), (.975, .44), (.89, .67), (.73, .86), (.50, .97), (.03, 1)]   # broad and flat, as fitted
    X.lathe("lampglass", x, y, [(.175*k*r, bottom+.215*k*z) for r, z in dome], 40)
    X.lathe("opal", x, y, [(0, h(.028)), (.134*k, h(.030)), (.142*k, h(.048)), (.136*k, h(.090)), (.118*k, h(.150)), (.104*k, h(.182)), (.085*k, h(.196)), (0, h(.199))], 32)


L1, L2 = (1.80, 7.70, 2.00, .25), (1.85, 3.85, 2.00, .39)      # as hung, measured from the photos of 24 Dec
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
# Positions follow drawings/plan.mjs and the wall drawings: S1-S4 and P1-P7.
def plate(axis, at, a, z, n, kind="switch", gangs=1, upright=False, cover=False, g=C):
    w, h = (.072, .12) if upright else (.12, .072)
    def b(m, a0, a1, z0, z1, d0, d1):
        (g.box(m, at+n*d0, at+n*d1, a0, a1, z0, z1) if axis == "x" else g.box(m, a0, a1, at+n*d0, at+n*d1, z0, z1))
    d = 0
    if cover:                                            # weatherproof surround with a small hood
        b("white", a-w/2-.014, a+w/2+.014, z-h/2-.014, z+h/2+.014, 0, .018)
        b("white", a-w/2-.014, a+w/2+.014, z+h/2+.006, z+h/2+.014, .018, .045)
        d = .018
    b("white", a-w/2, a+w/2, z-h/2, z+h/2, d, d+.008)
    f = d+.008
    if kind == "switch":
        if gangs == 1: b("skirting", a-.013, a+.013, z-.024, z+.024, f, f+.004)
        else:
            for i in range(gangs):
                c = a-w/2+w*(i+.5)/gangs
                b("skirting", c-w/gangs*.42, c+w/gangs*.42, z-h*.38, z+h*.38, f, f+.003)
    else:                                                # a double: two sockets, each two slots and an earth
        for s in (-1, 1):
            ca, cz = (a, z+s*.028) if upright else (a+s*.028, z)
            b("skirting", ca-.021, ca+.021, cz-.021, cz+.021, f, f+.002)
            for e in (-1, 1): b("black", ca+e*.0075-.0018, ca+e*.0075+.0018, cz-.002, cz+.010, f+.002, f+.0026)
            b("black", ca-.003, ca+.003, cz-.013, cz-.007, f+.002, f+.0026)
def rings(g, mat, c, axis, r, n, t=.004, spokes=8, seg=28):
    """A round wire grille on px=c or py=c, facing along that axis."""
    a_, u0, z0 = c
    at = lambda q, w: (a_, u0+q*math.cos(w), z0+q*math.sin(w)) if axis == "x" else (u0+q*math.cos(w), a_, z0+q*math.sin(w))
    up = (1, 0, 0) if axis == "x" else (0, 1, 0)
    for i in range(1, n+1):
        for k in range(seg): g.beam(mat, at(r*i/n, 2*math.pi*k/seg), at(r*i/n, 2*math.pi*(k+1)/seg), t, t, up)
    for k in range(spokes): g.beam(mat, at(r*.12, 2*math.pi*k/spokes), at(r, 2*math.pi*k/spokes), t, t, up)
def disc(g, mat, c, axis, r, n, seg=32):
    a_, u0, z0 = c
    q = [(a_, u0+r*math.cos(2*math.pi*k/seg), z0+r*math.sin(2*math.pi*k/seg)) if axis == "x" else (u0+r*math.cos(2*math.pi*k/seg), a_, z0+r*math.sin(2*math.pi*k/seg)) for k in range(seg)]
    for k in range(seg): g.face(mat, [V(*q[k]), V(*q[(k+1) % seg]), V(*((a_, u0, z0) if axis == "x" else (u0, a_, z0)))], V(*n))
SW = 6.50                                                # one line for S1, S2, P2 and, outside, S4 and P6
plate("x", 0, SW, 1.245, 1, gangs=3); plate("x", 0, SW, 1.155, 1)                       # S1 over S2
plate("y", BY+T, 3.08, 1.20, 1, gangs=2)                                                # S3
plate("x", -T, SW, 1.20, -1, cover=True, g=D)                                           # S4
plate("x", 0, 8.00, 1.10, 1, "outlet"); plate("x", 0, SW, .40, 1, "outlet")              # P1 behind the TV, P2
plate("y", 0, .57, 1.16, 1, "outlet", upright=True)                                     # P3
plate("x", W, 3.73, .60, -1, "outlet"); plate("x", W, 6.17, .50, -1, "outlet")          # P4, P5 (clear of the 40 cm side table)
plate("x", -T, SW, 1.00, -1, "outlet", cover=True, g=D)                                 # P6, straight under S4
plate("x", -T, 3.10, .40, -1, "outlet", cover=True, g=D)                                # P7

# extractor fan over the toilet, plugged in on its right
C.cushion("white", W-.045, W-.001, 1.035, 1.385, 1.875, 2.225, .015)
disc(C, "black", (W-.0465, 1.21, 2.05), "x", .135, (-1, 0, 0)); rings(C, "white", (W-.050, 1.21, 2.05), "x", .140, 5, .005)
disc(C, "white", (W-.054, 1.21, 2.05), "x", .032, (-1, 0, 0))
plate("x", W, 1.445, 2.05, -1, "outlet", upright=True)
C.box("white", W-.045, W-.010, 1.430, 1.460, 2.008, 2.036)
for a, b in (((W-.03, 1.445, 2.010), (W-.03, 1.435, 1.955)), ((W-.03, 1.435, 1.955), (W-.03, 1.400, 1.935)), ((W-.03, 1.400, 1.935), (W-.03, 1.375, 1.945))): C.beam("white", a, b, .007, .007, (1, 0, 0))
E.box("white", W+T, W+T+.05, 1.06, 1.36, 1.90, 2.20)
for i in range(5): D.beam("white", (W+T+.062, 1.075, 1.935+i*.055), (W+T+.062, 1.345, 1.935+i*.055), .045, .004, (1, 0, .9))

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
# TV, 55", on the door wall, over 104 cm slats that run from the corner to the door frame, both on one centre line
TVY, TVZ, TVW, TVH = 8.10, 1.345, 1.23, .71               # lower edge at 99 cm, measured from a photo
I.box("black", .035, .075, TVY-TVW/2, TVY+TVW/2, TVZ-TVH/2, TVZ+TVH/2, "tbnse"); I.box("screen", .035, .076, TVY-TVW/2+.007, TVY+TVW/2-.007, TVZ-TVH/2+.007, TVZ+TVH/2-.007, "w")
TS0, TSB, TST, TR = DOOR[1]+.012, TVZ-.52, TVZ+.52, .012       # TR: width of the edge trim, outside the slats
# opening round S1 and S2, trimmed the same way; P1 is out of sight behind the screen
HOLES = [(SW-.075, SW+.075, 1.104, 1.296)]
y = TS0
for h0, h1, z0, z1 in HOLES:
    for a, b, c, d in ((y, h0-TR, TSB, TST), (h0-TR, h1+TR, TSB, z0-TR), (h0-TR, h1+TR, z1+TR, TST)): I.box("slatbase", 0, .006, a, b, c, d, "w")
    y = h1+TR
I.box("slatbase", 0, .006, y, L, TSB, TST, "w")
def strip_(a, b, c, d, dep0, dep1):                      # one upright slat, in short lengths so that it takes the light
    n = max(1, math.ceil((d-c)/.27-1e-6))
    for i in range(n): C.box("slat", dep0, dep1, a, b, c+(d-c)*i/n, c+(d-c)*(i+1)/n, "wns", (0, 0, 1))
y = TS0+.006
while y < L-.024:
    y0, y1 = y, y+.022
    hole = next((h for h in HOLES if y1 > h[0]-TR and y0 < h[1]+TR), None)
    if not hole: strip_(y0, y1, TSB, TST, .006, .028)
    else:
        h0, h1, z0, z1 = hole[0]-TR, hole[1]+TR, hole[2]-TR, hole[3]+TR
        strip_(y0, y1, TSB, z0, .006, .028); strip_(y0, y1, z1, TST, .006, .028)
        for a, b in ((y0, h0), (h1, y1)):
            if b-a > .004: strip_(a, b, z0, z1, .006, .028)
    y += .040
def rail(a, b, z):                                             # level trim
    n = math.ceil((b-a)/.28)
    for i in range(n): C.box("slat", 0, .031, a+(b-a)*i/n, a+(b-a)*(i+1)/n, z, z+TR, "wtb"+("s" if i == 0 else "")+("n" if i == n-1 else ""), (0, 1, 0))
rail(TS0-TR, L, TSB-TR); rail(TS0-TR, L, TST); strip_(TS0-TR, TS0, TSB, TST, 0, .031)
for h0, h1, z0, z1 in HOLES:
    rail(h0-TR, h1+TR, z0-TR); rail(h0-TR, h1+TR, z1); strip_(h0-TR, h0, z0, z1, 0, .031); strip_(h1, h1+TR, z0, z1, 0, .031)
C.box("black", 0, .035, 7.95, 8.25, 1.05, 1.30)
I.box("board", .05, .32, 7.20, 9.00, 0, .05, "nsew", (0, 1, 0)); I.box("board", .02, .365, 7.10, 9.10, .05, .285, "bnsew")
I.box("board", .02, .387, 7.10, 9.10, .287, .31, "tbnsew", (0, 1, 0))
for i in range(4): I.box("white", .365, .383, 7.102+i*.4995, 7.102+i*.4995+.4965, .054, .283)
# air conditioner over the north window: flat brushed front, deep curve below, round display
prof = [(.002, 2.225), (.075, 2.222), (.120, 2.228), (.165, 2.245), (.198, 2.275), (.215, 2.315), (.220, 2.36), (.220, 2.42), (.219, 2.48), (.212, 2.512), (.192, 2.527), (.16, 2.53), (.002, 2.53)]
prof = [(d, 2.53-(2.53-z)*1.115) for d, z in prof]
AC0, AC1 = 1.44, 2.36                                      # centred on the window
C.grid("brushed", lambda u, v: (AC0+(AC1-AC0)*v, L-prof[min(int(u*12+1e-6), 12)][0], prof[min(int(u*12+1e-6), 12)][1]), 12, 6)
for x, n in ((AC0, -1), (AC1, 1)):
    for a, b in zip(prof, prof[1:]): C.face("white", [V(x, L-a[0], a[1]), V(x, L-b[0], b[1]), V(x, L-.09, 2.38)], V(n, 0, 0))
C.beam("black", (AC0+.06, L-.150, 2.205), (AC1-.06, L-.150, 2.205), .070, .008, (0, -.35, -1))
C.beam("white", (AC0+.07, L-.158, 2.168), (AC1-.07, L-.158, 2.168), .062, .005, (0, .75, -1))
disc(C, "black", (L-.2212, 1.53, 2.36), "y", .040, (0, -1, 0))
def digit(x, segs):                                      # seven-segment figures, right is towards -px
    w_, h_, y = .010, .009, L-.2220
    for k in segs:
        a = {"t": (0, w_, 2*h_), "m": (0, w_, h_), "b": (0, w_, 0)}.get(k)
        if a: C.box("white", x-a[1], x, y-.0004, y, 2.351+a[2]-.001, 2.351+a[2]+.001, "s")
        else:
            q = {"tl": (0, 1), "tr": (w_, 1), "bl": (0, 0), "br": (w_, 0)}[k]
            C.box("white", x-q[0]-.001, x-q[0]+.001, y-.0004, y, 2.351+q[1]*h_, 2.351+(q[1]+1)*h_, "s")
digit(1.544, ("t", "tr", "m", "bl", "b")); digit(1.526, ("t", "tl", "m", "bl", "br", "b"))
# slatted panel behind the sofa, 3.04 m from the north-west corner
I.box("slatbase", W-.006, W, SLAT_Y, L, 0, SLAT_TOP, "e")
y = SLAT_Y+.006
while y < L-.024:
    n = math.ceil(SLAT_TOP/.25)
    for i in range(n):
        z0, z1 = SLAT_TOP*i/n, SLAT_TOP*(i+1)/n
        C.box("slat", W-.028, W-.006, y, y+.022, z0, z1, "ens"+("t" if i == n-1 else ""), (0, 0, 1))
    y += .040
# three-seat sofa with a footstool end, 279 x 151 x 83, no arms
x1 = W-.035; SY = L-.02-2.79
for i in range(3):
    a = SY+i*.93; b = a+.93
    C.cushion("sofa", x1-.99, x1, a+.002, b-.002, .14, .29, .035)
    C.cushion("sofa", x1-.985, x1-.14, a+.008, b-.008, .275, .405, .055, (.012, .004, .020), 14)
    C.cushion("sofa", x1-.13, x1, a+.004, b-.004, .20, .68, .05, (0, 0, .006), 12)
    C.cushion("sofa", x1-.37, x1-.15, a+.05, b-.05, .39, .83, .085, (.055, .012, .014), 14, ("x", 9))
    C.cushion("sofa", x1-.52, x1-.39, a+.22, b-.22, .432, .642, .06, (.045, .010, .012), 12, ("x", 16))
a = SY+1.86
C.cushion("sofa", x1-1.51, x1-.99, a+.002, a+.928, .14, .29, .035)
C.cushion("sofa", x1-1.505, x1-.99, a+.008, a+.922, .275, .405, .055, (.012, .004, .020), 14)
for x, y in ((x1-.93, SY+.07), (x1-.07, SY+.07), (x1-.93, SY+1.79), (x1-1.45, SY+1.93), (x1-1.45, SY+2.72), (x1-.07, SY+2.72)):
    C.lathe("steel", x, y, [(.017, 0), (.017, .15)], 12)


def loft(mat, fn, nu, nv):
    """A closed skin from fn(u, v), wound so that it faces outwards."""
    vol = 0
    for j in range(nv):
        for i in range(nu):
            q = [V(*fn(a/nu, b/nv)) for a, b in ((i, j), (i+1, j), (i+1, j+1), (i, j+1))]
            for p0, p1, p2 in ((q[0], q[1], q[2]), (q[0], q[2], q[3])):
                vol += (p0[0]*(p1[1]*p2[2]-p1[2]*p2[1])-p0[1]*(p1[0]*p2[2]-p1[2]*p2[0])+p0[2]*(p1[0]*p2[1]-p1[1]*p2[0]))/6
    C.grid(mat, fn, nu, nv, flip=vol < 0)


def poang(cx, cy, face):
    """Bent-birch armchair; face = degrees, 0 looks north, 90 looks west."""
    a = math.radians(face); fx, fy = math.sin(a), math.cos(a)
    at = lambda f, s, z: (cx+f*fx+s*fy, cy+f*fy-s*fx, z)
    side = (fy, -fx, 0)
    def bent(pts, s, w=.035, h=.05):
        for (f0, z0), (f1, z1) in zip(pts, pts[1:]):
            C.beam("birch", at(f0, s, z0), at(f1, s, z1), h, w, side)
    for s in (-.31, .31):
        bent([(-.38, .03), (.22, .03), (.31, .07), (.35, .16), (.33, .48), (.29, .56), (.19, .595), (-.02, .61), (-.26, .60)], s)
    for s in (-.264, .264):
        bent([(.33, .39), (.10, .345), (-.11, .33), (-.20, .37), (-.25, .47), (-.33, .72), (-.41, .98)], s, .018, .045)
    for f, z in ((.31, .27), (-.34, .03), (-.19, .36), (-.40, .94)):
        C.beam("birch", at(f, -.31 if z < .3 else -.265, z), at(f, .31 if z < .3 else .265, z), .045, .022, (0, 0, 1))
    path = [(.34, .435), (.20, .415), (.04, .385), (-.09, .385), (-.16, .42), (-.21, .52), (-.29, .77), (-.37, 1.02)]
    def skin(u, v, width, thick):
        t = min(v*(len(path)-1), len(path)-1-1e-6); i = int(t); t -= i
        (f0, z0), (f1, z1) = path[i], path[i+1]
        def normal(j):
            (a0, b0), (a1, b1) = path[max(j-1, 0)], path[min(j+1, len(path)-1)]
            l = math.hypot(a1-a0, b1-b0); return (-(b1-b0)/l, (a1-a0)/l)
        n0, n1 = normal(i), normal(i+1)
        nf, nz = n0[0]+(n1[0]-n0[0])*t, n0[1]+(n1[1]-n0[1])*t
        if nz*1+nf*.4 < 0: nf, nz = -nf, -nz
        f, z = f0+(f1-f0)*t, z0+(z1-z0)*t
        end = min(1, v*18, (1-v)*18)**.5
        c, s_ = math.cos(u*2*math.pi), math.sin(u*2*math.pi)
        s = width*math.copysign(abs(c)**.25, c)*(.9+.1*end)
        d = thick*math.copysign(abs(s_)**.5, s_)*end
        return at(f+nf*(d+.028), s, z+nz*(d+.028))
    loft("poang", lambda u, v: skin(u, v, .240, .033), 24, 42)


C, indoors = D, C; poang(-.60, 2.50, 275); C = indoors       # on the deck by outlet P7, back to the wall
# side table under outlet P5
tx0, tx1, ty0, ty1 = 3.59, 3.95, 6.05, 6.41
C.cushion("honey", tx0, tx1, ty0, ty1, .375, .40, .010)
for x in (tx0+.03, tx1-.03):
    for y in (ty0+.03, ty1-.03): C.box("honey", x-.019, x+.019, y-.019, y+.019, 0, .374, "nsew")
    C.box("honey", x-.010, x+.010, ty0+.05, ty1-.05, .315, .373); C.box("honey", x-.012, x+.012, ty0+.05, ty1-.05, .05, .085)
for y in (ty0+.03, ty1-.03): C.box("honey", tx0+.05, tx1-.05, y-.010, y+.010, .315, .373)
C.box("honey", tx0+.043, tx1-.043, (ty0+ty1)/2-.018, (ty0+ty1)/2+.018, .052, .083)


def bin_(cx, cy, w=.26, h=.31):
    """Perforated paper bin, a rounded square that narrows a little to the floor."""
    def ring(a, r):
        c_, s_ = math.cos(a), math.sin(a); k = (abs(c_)**5+abs(s_)**5)**(-1/5)
        return cx+c_*k*r, cy+s_*k*r
    def wall(u, v, inner=0):
        r = (w/2-.014*(1-v))*(1 if v > .06 else .95)-inner
        x, y = ring(u*2*math.pi, r); return (x, y, .002+h*v+.006*math.cos(8*math.pi*u)*(v > .99))
    loft("perf", wall, 40, 12)
    def lining(u, v):                                    # over the rim, down the inside, across the bottom
        q = [(.0, h), (.004, h+.004), (.010, h), (.012, h-.04), (.018, h*.4), (.026, .02), (w/2, .02)]
        d, z = q[min(int(v*6+1e-6), 6)]; x, y = ring(u*2*math.pi, max(w/2-d, .0))
        return (x, y, .002+z+(.006*math.cos(8*math.pi*u) if z >= h else 0))
    C.grid("taupe", lining, 40, 6, flip=False)


bin_(3.06, .17); bin_(.16, 6.90)
# slim pedal bin by the bathroom partition, just past the kitchen mat
PB = .45
C.cushion("white", 1.692, 1.888, PB+.645, PB+.955, .004, .475, .025); C.cushion("white", 1.688, 1.890, PB+.640, PB+.962, .474, .52, .018, (0, 0, .004), 10)
C.box("black", 1.735, 1.845, PB+.9555, PB+.9565, .015, .075, "n"); C.cushion("white", 1.745, 1.835, PB+.945, PB+.985, .022, .036, .006)
poang(1.72, L-.52, 180)       # in front of the north window
# dining set in honey wood: splayed end frames on floor rails, padded chairs and bench
I.box("honey", 1.98, 3.98, 3.23, 4.23, .69, .75)
for x in (2.16, 3.80):
    for yb, yt in ((3.43, 3.31), (4.03, 4.15)):
        C.beam("honey", (x, yb, .03), (x, yt, .69), .07, .06, (1, 0, 0))
    C.box("honey", x-.035, x+.035, 3.38, 4.08, 0, .055)
C.box("honey", 2.19, 3.77, 3.70, 3.76, .008, .05)
I.box("honey", 2.12, 3.84, 3.33, 3.355, .63, .69, "bns"); I.box("honey", 2.12, 3.84, 4.105, 4.13, .63, .69, "bns")
I.box("honey", 1.98, 3.98, 4.29, 4.67, .38, .43)
C.cushion("beige", 2.00, 3.96, 4.30, 4.66, .42, .475, .03, (0, 0, .012), 14)
for x in (2.10, 3.86):
    for y in (4.34, 4.62):
        C.box("honey", x-.03, x+.03, y-.028, y+.028, .05, .38)
    C.box("honey", x-.03, x+.03, 4.312, 4.648, 0, .055)
def chair(cx, cy):
    C.cushion("beige", cx-.225, cx+.225, cy-.20, cy+.22, .43, .495, .03, (0, 0, .015), 12)
    C.cushion("honey", cx-.215, cx+.215, cy-.19, cy+.21, .405, .435, .012)
    for x, y, tx, ty in ((-.18, .17, -.02, .02), (.18, .17, .02, .02), (-.18, -.17, -.02, -.05), (.18, -.17, .02, -.05)):
        C.beam("honey", (cx+x+tx, cy+y+ty, 0), (cx+x, cy+y, .41), .036, .036, (1, 0, 0))
    for s in (-1, 1): C.beam("honey", (cx+s*.19, cy-.18, .40), (cx+s*.205, cy-.235, .74), .034, .034, (1, 0, 0))
    for z in (.17,):
        C.beam("honey", (cx-.19, cy-.19, z), (cx-.19, cy+.18, z), .03, .018, (0, 0, 1)); C.beam("honey", (cx+.19, cy-.19, z), (cx+.19, cy+.18, z), .03, .018, (0, 0, 1))
    def back(u, v):
        a = math.pi*(1.0+u); t = v*2*math.pi
        r = 1+.055*math.cos(t)
        return (cx+.235*math.cos(a)*r, cy-.14+.11*math.sin(a)*r, .75+.075*math.sin(t))
    C.grid("beige", back, 24, 14, flip=True)
for x in (2.42, 2.98, 3.54): chair(x, 2.97)
# wooden venetian blind over the north window, let halfway down; a roller over the sink
C.box("venetian", .92, 2.88, L-.092, L-.02, 1.995, 2.075)
for i in range(14):
    z = 1.972-i*.042
    for k in range(4): C.beam("venetian", (.94+k*.48, L-.05, z), (.94+(k+1)*.48, L-.05, z), .050, .003, (0, .45, 1))
C.box("venetian", .94, 2.86, L-.075, L-.025, 1.375, 1.398)
for x in (1.12, 1.64, 2.16, 2.68):
    for y in (L-.0785, L-.0225):
        for k in range(4): C.box("tape", x-.019, x+.019, y-.0006, y+.0006, 1.38+k*.155, 1.38+(k+1)*.155, "nsew")
def roll(u, v):
    a = u*2*math.pi; return (.74+1.10*v, .06+.03*math.cos(a), 2.06+.03*math.sin(a))
C.grid("blind", roll, 16, 1); C.box("blind", .75, 1.83, .085, .088, 1.84, 2.06)
# curtains: sheer by the glass, cream on the room side, on a white double track hung high so that the 2.40 m panels stay uncut; they end 9 cm off the floor
CT = 2.53               # top of the track, measured from two photos
for x in (.060, .125):
    C.box("white", x-.012, x+.012, 3.30, 6.30, CT-.025, CT)          # 3 m, 10 cm past the door each side
for y in (3.34, 4.11, 4.90, 5.50, 6.24):
    C.box("white", 0, .137, y-.012, y+.012, CT, CT+.004); C.box("white", 0, .004, y-.012, y+.012, CT, CT+.05)
def drape(g, mat, x, a, b, folds, amp):
    def f(u, v):
        s = u*folds*2*math.pi; sw = .65+.35*v
        return (x+amp*math.sin(s)*sw+.004*math.sin(3*s+v*4), a+(b-a)*(u+.010*math.sin(2*s)), CT-.035-v*2.40)
    g.grid(mat, f, folds*18, 10)
drape(C, "curtain", .128, 3.31, 3.85, 5, .034); drape(C, "curtain", .128, 5.75, 6.29, 5, .034)
drape(X, "sheer", .060, 3.32, 4.12, 9, .022); drape(X, "sheer", .060, 5.48, 6.28, 9, .022)
# threshold under the bathroom door
I.box("frame", 2.05, 2.85, 1.5, 1.6, -.02, .004, "tns")
C.lathe("honey", 2.7, 3.73, [(0, .75), (.10, .752), (.155, .785), (.165, .815), (.150, .812), (.10, .775), (0, .77)], 32)

# mats with a sewn hem: 45 x 120 along the counter, end to end; 40 x 60 at the bathroom door and inside the sliding door
for m, x0, x1, y0, y1 in (("grey", .69, 1.89, .62, 1.07), ("beige", 2.15, 2.75, 1.63, 2.03), ("beige", .05, .45, 4.50, 5.10)):
    I.box("hem"+m, x0, x1, y0, y1, 0, .008, "tnsew"); I.box("mat"+m, x0+.010, x1-.010, y0+.010, y1-.010, .008, .012, "tnsew")

# ---------------------------------------------------------------- on the deck
# shoe cabinet under S4 and P6, clear of the door
sx0, sx1, sy0, sy1 = -.415, -.115, 6.35, 6.95
for y in (sy0, sy1-.018): E.box("board", sx0, sx1, y, y+.018, 0, .80)
E.box("board", sx1-.015, sx1, sy0+.018, sy1-.018, .10, .80, "wte"+"b")
for z in (.10, .545, .70): E.box("board", sx0+.004, sx1-.015, sy0+.018, sy1-.018, z-.018, z, "tbe", (0, 1, 0))
E.box("white", sx0+.003, sx0+.021, sy0+.020, sy1-.020, .549, .680)
for a, b in ((sy0+.020, 6.649), (6.651, sy1-.020)): E.box("white", sx0+.003, sx0+.021, a, b, .103, .524)
D.box("black", sx0+.001, sx0+.003, 6.60, 6.70, .667, .680, "e"); D.box("black", sx0+.001, sx0+.003, 6.638, 6.650, .46, .524, "e")
# shoe bench
bx0, bx1, by0, by1 = -.46, -.12, 7.05, 8.05
for y in (by0, by1-.045):
    for x in (bx0, bx1-.045): D.box("honey", x, x+.045, y, y+.045, .02, .37)
    D.box("honey", bx0+.01, bx1-.01, y, y+.045, 0, .045); D.box("honey", bx0+.01, bx1-.01, y, y+.045, .345, .385); D.box("honey", bx0+.045, bx1-.045, y+.010, y+.035, .150, .180)
for x in (bx0+.02, bx1-.045): D.box("honey", x, x+.025, by0+.045, by1-.045, .305, .365)
for x in (bx0+.045, (bx0+bx1)/2-.0125, bx1-.070): D.box("honey", x, x+.025, by0+.030, by1-.030, .180, .200)
D.cushion("beige", bx0+.02, bx1-.02, by0+.01, by1-.01, .365, .42, .022, (0, 0, .004), 12)
# mats at the head of each stair and at the door
for y in (-T+.04, L+T-.04-.45):
    E.box("rubber", -1.475, -.725, y, y+.45, 0, .010, "tnsew"); E.box("matgold", -1.430, -.770, y+.045, y+.405, .010, .013, "tnsew")
E.box("matrib", -.76, -.16, 4.35, 5.25, 0, .012, "tnsew", (1, 0, 0))

# ---------------------------------------------------------------- outdoor unit on the north wall
ux0, ux1, uy0, uy1, uz0, uz1 = 2.07, 2.99, L+T+.14, L+T+.49, -.28, .36        # stands on a slab on the ground
E.box("concrete", 2.00, 3.24, L+T+.06, L+T+.60, GND, GND+.09, "nsewt")
E.box("white", ux0, ux1, uy0, uy1, uz0, uz1)
fc = (uy1+.002, ux0+.33, uz0+.32)
disc(D, "black", fc, "y", .275, (0, 1, 0))
for k in range(3):
    pts = [(.05, -.35), (.16, -.50), (.255, -.20), (.255, .42), (.14, .38), (.05, .35)]
    D.face("bronze", [V(fc[1]+r*math.cos(w+k*2*math.pi/3), uy1+.004, fc[2]+r*math.sin(w+k*2*math.pi/3)) for r, w in pts], V(0, 1, 0))
disc(D, "bronze", (uy1+.006, fc[1], fc[2]), "y", .06, (0, 1, 0))
rings(D, "black", (uy1+.016, fc[1], fc[2]), "y", .285, 11, .0035, 12, 32)
for i in range(6): D.box("white", ux0+.68, ux0+.82, uy1, uy1+.005, uz0+.10+i*.058, uz0+.108+i*.058, "tbnew")
D.box("white", ux1, ux1+.045, uy0+.06, uy1-.08, uz0+.08, uz0+.36)
for x in (ux0+.14, ux1-.22):                              # steel feet on rubber blocks
    D.box("steel", x+.02, x+.06, uy0-.02, uy1+.03, uz0-.03, uz0); D.box("rubber", x, x+.10, uy0-.05, uy1+.06, GND+.09, uz0-.03)
# pipe trunking: out above the window, along, straight down to the floor line, then bare pipe to the valves
D.box("white", 2.30, 3.04, L+T, L+T+.06, 2.15, 2.23); D.box("white", 3.04, 3.12, L+T, L+T+.06, .06, 2.13)
D.box("white", 3.02, 3.13, L+T, L+T+.067, 2.12, 2.24); D.box("white", 2.25, 2.37, L+T, L+T+.067, 2.13, 2.24)
D.box("white", 3.032, 3.128, L+T, L+T+.067, -.03, .07)
D.box("black", 3.055, 3.095, L+T+.015, L+T+.05, -.12, -.03); D.box("black", 3.055, 3.095, L+T+.015, uy0+.16, -.15, -.12); D.box("black", ux1+.04, 3.095, uy0+.12, uy0+.16, -.15, -.12)

# ---------------------------------------------------------------- outside: just the ground
N = 48
gx0, gx1, gy0, gy1 = -20.0, 18.0, -15.0, 25.0
for i in range(N):
    for j in range(N):
        xs = [gx0+(gx1-gx0)*(i+k)/N for k in (0, 1)]; ys = [gy0+(gy1-gy0)*(j+k)/N for k in (0, 1)]
        G.quad("ground", [(xs[0], ys[0], GND), (xs[1], ys[0], GND), (xs[1], ys[1], GND), (xs[0], ys[1], GND)], (0, 0, 1))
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


thin(bring("ceramic_vase_03", None, (3.55, 3.75, .75), .4, .55, "vin"), .2)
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

for i, (x, y, b, dia) in enumerate((L1, L2)): lamp("POINT", f"pendant{i}", "pendant", (x, y, b+.12*dia/.35), 60, shadow_soft_size=.10)
o = lamp("AREA", "bathcove", "pendant", ((BX+W)/2, .012, 2.125), 22, shape="RECTANGLE", size=1.9, size_y=.012); aim(o, (0, 1, .35))
for nm, x, z, d, y0, y1 in (("e", .012, LED_E, 1, 0, L), ("w", W-.012, LED_W, -1, BY+T, L)):
    ln = y1-y0-.1
    o = lamp("AREA", "cove_"+nm, "cove", (x, (y0+y1)/2, z+.032), 14*ln, shape="RECTANGLE", size=.07, size_y=ln)   # tall and soft: the glow reaches far over the ceiling with no edge
    o.rotation_euler = (0, math.radians(90 if d > 0 else -90), 0)
for y in DECK_LED:
    o = lamp("AREA", f"deck{y}", "deck", (LED_X, y, LED_Z-.045), 24, shape="RECTANGLE", size=.035, size_y=.58)
    o.rotation_euler = (0, math.atan(.625)*(1 if V(1, 0, 0)[0] < 0 else -1), 0)          # square to the sloping roof, so it does not shine on the boards beside it

for i, (a, b) in enumerate(EDGE):
    ln = math.dist(a, b)
    o = lamp("AREA", f"edge{i}", "strip", tuple((a[k]+b[k])/2-(.006 if k == 2 else 0) for k in range(3)), 7*ln, shape="RECTANGLE", size=.015 if i == 0 else ln, size_y=ln if i == 0 else .015)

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
