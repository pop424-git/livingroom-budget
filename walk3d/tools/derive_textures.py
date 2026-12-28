"""Retint the wood and gravel scans to the finishes in the photos: move each
texture's average to a target colour and scale its contrast."""
import os
import numpy as np
from PIL import Image
T = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "textures")
JOBS = {  # new name: (source, target sRGB, contrast)
    "oakfloor": ("laminate_floor_02", (194, 153, 97), .85),
    "ashlight": ("laminate_floor_02", (226, 199, 160), .60),
    "honey": ("laminate_floor_02", (184, 128, 66), .95),
    "oaklight": ("laminate_floor_02", (205, 172, 130), .70),
    "teak": ("laminate_floor_03", (134, 88, 54), .75),
    "bathplank": ("laminate_floor_03", (148, 88, 54), .80),
    "worktop": ("laminate_floor_03", (190, 138, 90), .70),
    "gravel": ("gravel_floor_02", (158, 162, 168), 1.15),
    "grass": ("leafy_grass", (104, 112, 66), .9),
}
for name, (src, target, k) in JOBS.items():
    a = np.asarray(Image.open(os.path.join(T, src+"_diff.jpg")).convert("RGB")).astype(np.float32)
    m = a.reshape(-1, 3).mean(0)
    out = np.clip((a-m)*k*(np.array(target)/m)**.5+np.array(target), 0, 255).astype(np.uint8)
    Image.fromarray(out).save(os.path.join(T, name+"_diff.jpg"), quality=90)
    print(name, m.round(), "->", target)

# Deck boards stained golden teak (DF-1404), 13 across a 2 m tile, joints and a slight cup in the normal map.
N, B = 1024, 13
rng = np.random.default_rng(2)
v = np.arange(N)/N*B; f = v % 1; k = v.astype(int)
edge = np.minimum(f, 1-f)*2.0/B                          # metres from the nearest joint
joint = np.clip(1-edge/.004, 0, 1)
tone = rng.normal(0, 3.5, B)[k]
grain = rng.normal(0, 1, (N, N//32)).repeat(32, 1)
grain = (grain+np.roll(grain, 11, 1)+np.roll(grain, 23, 1))/3*13
img = np.stack([c*(1+(tone[:, None]*2+grain)/130) for c in (164, 88, 36)], -1)*(1-.72*joint[:, None, None])
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)[::-1]).save(os.path.join(T, "deckboard_diff.jpg"), quality=92)
h = -np.clip(1-edge/.006, 0, 1)*3
g = (np.roll(h, -1)-np.roll(h, 1))/2
nrm = np.stack([np.zeros(N), -g, np.ones(N)], -1); nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
Image.fromarray(np.broadcast_to(((nrm*.5+.5)*255).astype(np.uint8)[::-1, None], (N, N, 3)).copy()).save(os.path.join(T, "deckboard_nor.jpg"), quality=95)

# Underside of the roof sheets: straw wood grain printed on the film, running down the slope, a joint every 76 cm.
N, S = 1024, 1.52
def streaks(along, across, seed):                       # tiling noise, stretched along u (sizes in metres)
    fu, fv = np.fft.fftfreq(N, S/N)[None, :], np.fft.fftfreq(N, S/N)[:, None]
    q = np.fft.fft2(np.random.default_rng(seed).normal(0, 1, (N, N)))*np.exp(-2*np.pi**2*((fu*along)**2+(fv*across)**2))
    q = np.fft.ifft2(q).real; return q/q.std()
g = streaks(.10, .0016, 3)*.5+streaks(.22, .006, 4)*.45+streaks(.30, .035, 5)*.4
d = np.arange(N)/N*S % .76; d = np.minimum(d, .76-d)     # metres from a sheet joint
img = np.array((214, 187, 126.))*(1+.034*g[..., None])+np.clip(streaks(.035, .0014, 6)-1.7, 0, 2)[..., None]*11
img *= 1-.55*np.clip(1-d/.0035, 0, 1)[:, None, None]
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(T, "soffit_diff.jpg"), quality=92)

# Small drawn patterns: mats, the perforated bin (one picture round the whole side) and the brushed front of the air conditioner.
def put(name, a): Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(T, name+"_diff.jpg"), quality=92)
n = 256; y, x = np.mgrid[0:n, 0:n]/n*8                      # 1 cm loops, every other row shifted
r = np.hypot((x+.5*(y.astype(int) % 2)) % 1-.5, y % 1-.5)[..., None]
put("matgold", np.where(r < .2, (44, 36, 26), np.array((196, 160, 104))*(1.12-.45*r))+rng.normal(0, 7, (n, n, 1)))
y, x = np.mgrid[0:n, 0:n]; f = (y/n*4) % 1                 # 3 cm ribs
put("matrib", np.where(((f < .10) | ((f > .5) & (f < .54)))[..., None], (38, 28, 25), (92, 74, 67))+rng.normal(0, 13, (n, n, 1)))
W_, H_ = 2048, 672; y, x = np.mgrid[0:H_, 0:W_].astype(float)   # 0.95 m round, 0.31 m high
u, v = x/W_*108, (H_-y)/H_*41
r = np.hypot((u+.5*(v.astype(int) % 2)) % 1-.5, v % 1-.5); hole = np.clip((.31-r)/.07, 0, 1)*((v > 2) & (v < 35))
put("perf", np.array((226, 214, 192))-hole[..., None]*np.array((120, 118, 112)))
put("brushed", np.broadcast_to(np.repeat(243+rng.normal(0, 4.5, 256), 2)[None, :, None], (512, 512, 3)))
# one plank without its joints, mirrored so that it tiles: tops and cabinet sides
a = np.asarray(Image.open(os.path.join(T, "laminate_floor_02_diff.jpg")).convert("RGB")).astype(np.float32); n = len(a)
a = a[int(.202*n):int(.302*n), int(.02*n):int(.87*n)]; a = (a-a.reshape(-1, 3).mean(0))*.8+np.array((210, 168, 116))
a = np.concatenate([a, a[:, ::-1]], 1); put("board", np.concatenate([a, a[::-1]], 0))
# kitchen mat: soft pads 1.8 x 2.4 cm on a flat weave, 7.2 cm tile
n = 384; y, x = np.mgrid[0:n, 0:n]/n; u, v = (x*4) % 1-.5, (y*3) % 1-.5
pad = np.clip((1-(np.abs(u/.43)**3+np.abs(v/.44)**3))*2.2, 0, 1)[..., None]; light = (.86-.30*v-.12*(u*u+v*v))[..., None]
put("matgrey", (1-pad)*np.array((82, 81, 86))+pad*np.array((146, 143, 145))*light+rng.normal(0, 7, (n, n, 1)))
# bath mat: rows of small loops, 5 mm apart, 8 cm tile
row = (x*16).astype(int); u, v = (x*16) % 1-.5, (y*12+.5*(row % 2)) % 1-.5
r = np.clip(np.hypot(u/.5, v/.62), 0, 1.3)[..., None]
put("matbeige", np.array((214, 180, 134))*(1.06-.24*r**2)+rng.normal(0, 5, (n, n, 1)))
