"""Copy the walk to the website: web/ -> ../public/walk/, made small enough for a phone.
python tools/publish.py"""
import gzip, json, os, shutil
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
H = os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."); W = os.path.join(H, "web"); OUT = os.path.abspath(os.path.join(H, "..", "public", "walk"))
three = os.path.join(H, "node_modules", "three")
shutil.rmtree(OUT, ignore_errors=True); os.makedirs(os.path.join(OUT, "data", "tex")); os.makedirs(os.path.join(OUT, "three"))
for f in ("main.js", "walk.js"): shutil.copy(os.path.join(W, f), OUT)
html = open(os.path.join(W, "index.html"), encoding="utf8").read()
html = html.replace("/three/build/three.module.js", "./three/three.module.min.js").replace("/three/examples/jsm/", "./three/")
open(os.path.join(OUT, "index.html"), "w", encoding="utf8", newline="\n").write(html)
for f in ("build/three.module.min.js", "build/three.core.min.js", "LICENSE"): shutil.copy(os.path.join(three, f), os.path.join(OUT, "three"))
os.makedirs(os.path.join(OUT, "three", "objects")); shutil.copy(os.path.join(three, "examples/jsm/objects/Reflector.js"), os.path.join(OUT, "three", "objects"))
D = os.path.join(W, "data"); meta = json.load(open(os.path.join(D, "scene.json"))); jobs = []
for m in meta["mats"].values():
    m.pop("rgh", None)
    for k, q in (("map", 82), ("map2", 82), ("nor", 84)):
        if k in m: new = os.path.splitext(m[k])[0]+".webp"; jobs.append((m[k], new, q)); m[k] = new
jobs += [(f"tex/{t}.webp",)*2+(0,) for t in ("t1", "t2", "t3", "s1", "s2")]
def shrink(j):
    a, b, q = j; src, dst = os.path.join(D, a), os.path.join(OUT, "data", b)
    if a == b: shutil.copy(src, dst)
    else: Image.open(src).convert("RGB").save(dst, quality=q, method=6)
with ThreadPoolExecutor(8) as ex: list(ex.map(shrink, set(jobs)))
for f in os.listdir(D):
    if f.endswith(".webp"): shutil.copy(os.path.join(D, f), os.path.join(OUT, "data"))
raw = open(os.path.join(D, "scene.bin"), "rb").read(); meta["gz"] = True
open(os.path.join(OUT, "data", "scene.bin.gz"), "wb").write(gzip.compress(raw, 9, mtime=0))
json.dump(meta, open(os.path.join(OUT, "data", "scene.json"), "w"))
sizes = {os.path.relpath(os.path.join(d, f), OUT): os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs}
print(round(sum(sizes.values())/1e6, 1), "MB", len(sizes), "files"); [print(round(v/1e6, 2), k) for k, v in sorted(sizes.items(), key=lambda x: -x[1])[:14]]
