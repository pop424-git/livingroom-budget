"""Download the CC0 Poly Haven assets the walkthrough uses into walk3d/assets/."""
import json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets")
UA = {"User-Agent": "blender-asset-fetch"}

TEXTURES = ["laminate_floor_02", "laminate_floor_03", "gravel_floor_02", "leafy_grass",
            "rough_linen", "hessian_230", "brown_mud_leaves_01", "white_plaster_02"]
MODELS = ["potted_plant_01", "potted_plant_02", "pachira_aquatica_01", "ceramic_vase_03", "tree_small_02", "island_tree_01",
          "jacaranda_tree", "searsia_lucida", "shrub_02", "shrub_03", "shrub_04", "calathea_orbifolia_01", "fern_02"]
HDRIS = ["farm_field_puresky", "kloofendal_48d_partly_cloudy_puresky", "kloofendal_43d_clear_puresky"]


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
        return r.read()


def files(asset):
    return json.loads(get(f"https://api.polyhaven.com/files/{asset}"))


def plan():
    jobs = []
    for t in TEXTURES:
        f = files(t)
        for key, name in (("Diffuse", "diff"), ("nor_gl", "nor"), ("Rough", "rough")):
            if key in f:
                jobs.append((f[key]["1k"]["jpg"]["url"], f"textures/{t}_{name}.jpg"))
    for m in MODELS:
        g = files(m)["gltf"]["1k"]["gltf"]
        jobs.append((g["url"], f"models/{m}/{m}.gltf"))
        for path, inc in g["include"].items():
            path = os.path.normpath(path)
            if path.startswith("..") or os.path.isabs(path):
                raise SystemExit(f"unexpected path in {m}: {path}")
            jobs.append((inc["url"], f"models/{m}/{path}"))
    for h in HDRIS:
        jobs.append((files(h)["hdri"]["2k"]["hdr"]["url"], f"hdri/{h}.hdr"))
    return jobs


def fetch(job):
    url, rel = job
    if not url.startswith("https://dl.polyhaven.org/"):
        raise SystemExit(f"unexpected host: {url}")
    dst = os.path.join(ROOT, rel)
    if os.path.exists(dst):
        return 0
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    data = get(url)
    with open(dst, "wb") as f:
        f.write(data)
    return len(data)


if __name__ == "__main__":
    jobs = plan()
    with ThreadPoolExecutor(12) as pool:
        total = sum(pool.map(fetch, jobs))
    print(len(jobs), "files", round(total / 1e6, 1), "MB new")
