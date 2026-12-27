# walk3d

The living room as a place you can walk through in a browser, day and night.

- `npm install`, then `npm start`. It prints the address for this computer and for phones on the same Wi-Fi.
- Rebuild the model and its light: `python tools/fetch_assets.py`, `python tools/derive_textures.py`, `python tools/sky.py`, `blender -b --factory-startup -P tools/impostor.py`, `bash tools/all.sh 128` (Blender 5.3, an AMD GPU for the bake).
- Check walking and collisions: `node tools/walk_test.mjs`.

`tools/build.py` holds the house; sizes come from `../drawings/`. `web/walk.js` holds what blocks you and where the floor is: change both when something moves.
Models, textures and skies are from Poly Haven (CC0). 
`python tools/publish.py` writes the small copy the website serves, `../public/walk/`; that one is in the repo.
`python tools/patch_tv_slats.py` put the TV-wall slats and the 55" TV into the published copy without a new bake, borrowing the light of the bare wall. A full rebuild replaces it.
