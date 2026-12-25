#!/bin/bash
# Rebuild everything: ./tools/all.sh [samples] [light]   (light: keep the model, redo only the light)
set -e; cd "$(dirname "$0")/.."; B="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"; N=${1:-128}; mkdir -p assets/log
run() { local l=$1; shift; "$B" "$@" > "assets/log/$l.txt" 2>&1; ! grep -qE "^Traceback|^Error" "assets/log/$l.txt" || { grep -A8 -E "^Traceback|^Error" "assets/log/$l.txt"; return 1; }; }
[ "$2" = light ] || { run build -b --factory-startup -P tools/build.py; run prep -b assets/scene.blend -P tools/prep.py; }
for s in day pendant cove deck strip; do run bake_$s -b assets/bake.blend -P tools/bake.py -- $s $N; done
p=(); for s in day pendant cove deck strip; do run dn_$s -b --factory-startup -P tools/denoise.py -- $s & p+=($!); done; for x in "${p[@]}"; do wait $x; done
run export -b assets/bake.blend -P tools/export.py; python tools/pack_light.py
grep -hE "BAKED|HEAL|EXPORT|DN" assets/log/*.txt
