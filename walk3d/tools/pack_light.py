"""Pack the denoised lightmaps for the web and finish scene.json. Day keeps its
colour; the three lamp circuits share one picture, one channel each."""
import json, os
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, "..", "assets"); OUT = os.path.join(HERE, "..", "web", "data")
L = np.array([.2126, .7152, .0722], np.float32)
meta = json.load(open(os.path.join(A, "scene_part.json"))); meta["light"] = {}; meta["bytes"] = os.path.getsize(os.path.join(OUT, "scene.bin"))
def load(st, n):
    d = os.path.join(A, "light", f"{st}_{n}_dn.npy")
    return np.load(d if os.path.exists(d) else d.replace("_dn", ""))
def srgb(x): return np.where(x <= .0031308, x*12.92, 1.055*np.maximum(x, 1e-8)**(1/2.4)-.055)
def save(name, a):
    rng = np.random.default_rng(1)
    b = srgb(np.clip(a, 0, 1))*255
    b = np.where(a > 0, b+rng.uniform(-.5, .5, b.shape), b)         # dither, so dim walls don't band
    Image.fromarray(np.clip(b.round(), 0, 255).astype(np.uint8)[::-1]).save(os.path.join(OUT, name), lossless=True, method=2)
def one(n):
    day = load("day", n); m = float(np.percentile(day[day.sum(-1) > 0], 99.7))
    lamps = [load(s, n)@L for s in ("pendant", "cove", "deck")]
    lm = [max(float(np.percentile(x[x > 0], 99.6)), 1e-4) for x in lamps]
    save(f"lm_{n}_day.webp", day/m); save(f"lm_{n}_lamp.webp", np.stack([x/k for x, k in zip(lamps, lm)], -1))
    return n, dict(day=m, lamp=lm)
with ThreadPoolExecutor(3) as ex: meta["light"] = dict(ex.map(one, ("int", "ext", "gnd")))
for t in ("t1", "t2", "t3", "s1", "s2"):
    im = Image.open(os.path.join(A, "trees", t+".png")).convert("RGBA"); im.thumbnail((768, 768))
    a = np.asarray(im).astype(np.float32); al = a[..., 3:]/255
    rgb = a[..., :3]; mean = (rgb*al).sum((0, 1))/al.sum()
    a[..., :3] = np.where(al > .02, rgb, mean)                      # no dark fringe round the leaves
    Image.fromarray(a.astype(np.uint8)).save(os.path.join(OUT, "tex", t+".webp"), quality=88, exact=True)
json.dump(meta, open(os.path.join(OUT, "scene.json"), "w"))
print({k: v for k, v in meta["light"].items()}, "tint", meta["tint"], "vday", meta["vday"], meta["vlamp"])
