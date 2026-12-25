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
    "soffit": ("laminate_floor_02", (222, 194, 134), .55),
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
