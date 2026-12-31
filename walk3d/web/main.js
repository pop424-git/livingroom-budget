import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { step, floorAt, inRoom, PLACES, GND, seatNear } from "./walk.js?v=16";

const $ = (s) => document.querySelector(s);
const VER = new URL(import.meta.url).search; // same version on every file, so old copies are never mixed in
const query = new URLSearchParams(location.search);
const touch = matchMedia("(pointer: coarse)").matches || query.has("touch");
if (touch) document.body.classList.add("touch");

// AgX keeps highlights natural but comes out flat: a touch more contrast and colour after it.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(/(vec3 AgXToneMapping\([\s\S]*?)return color;/, `$1
  color = pow(max(color, 0.0), vec3(1.16)); color = max(mix(vec3(dot(color, vec3(.2126, .7152, .0722))), color, 1.1), 0.0); color = clamp(color * 1.06, 0.0, 1.0);
  return color;`);

const canvas = $("#c");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.toneMapping = THREE.AgXToneMapping;
let ratio = Math.min(devicePixelRatio, touch ? 1.75 : 2);
renderer.setPixelRatio(ratio);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, 1, 0.04, 400);
camera.rotation.order = "YXZ";

// ---- light state. Every surface adds the same baked parts: day + three lamp circuits + the solar strip,
// which has a colour of its own and no switch: it comes on by itself at night.
const LAMP = 0.12; // lamps against daylight
const STRIP = 0.42; // how bright the strip is
const AMBER = new THREE.Color(1, 0.21, -0.08); // blue below zero, or the tone curve washes the amber out to cream
const state = { day: 1, lamps: [0, 0, 0], goal: { day: 1, lamps: [0, 0, 0] } };
const U = {
  uDay: { value: 1 }, uMoon: { value: new THREE.Vector3() }, uLamps: { value: new THREE.Vector4() },
  uTintA: { value: new THREE.Vector3() }, uTintB: { value: new THREE.Vector3() }, uTintC: { value: new THREE.Vector3() }, uTintD: { value: new THREE.Vector3() },
  uSunV: { value: new THREE.Vector3() }, uUpV: { value: new THREE.Vector3() },
};
const az = THREE.MathUtils.degToRad(122), el = THREE.MathUtils.degToRad(23);
const SUN = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));

const LIGHT_GLSL = /* glsl */ `
#ifdef INDOOR
#define DAYWB vec3(.84, 1.02, 1.24) // eyes get used to the warm light bounced off wood and cream paint
#else
#define DAYWB vec3(1.0)
#endif
uniform float uDay; uniform vec4 uLamps; uniform vec3 uMoon, uTintA, uTintB, uTintC, uTintD;
vec3 bakedLight(vec3 d, vec4 l) { l *= uLamps; return d * DAYWB * (uDay + uMoon) + l.r * uTintA + l.g * uTintB + l.b * uTintC + l.a * uTintD; }`;
const ENV_GLSL = /* glsl */ `
uniform vec3 uSunV, uUpV; varying vec3 vPosW; uniform float uSpec;
vec3 roomBox(vec3 r) {
#ifdef INDOOR
  vec3 lo = vec3(-4.0, 0.0, -9.6), hi = vec3(0.0, 3.1, 0.0);
  vec3 p = clamp(vPosW, lo + .01, hi - .01);
  vec3 t = max((hi - p) / r, (lo - p) / r);
  r = p + r * min(min(t.x, t.y), t.z) - vec3(-2.0, 1.4, -5.0);
#endif
  return normalize(r);
}
vec3 bakedSpecular(vec3 V, vec3 N, float rough) {
#ifndef USE_ENVMAP
  return vec3(0.0);
#else
  vec3 r = normalize(mix(reflect(-V, N), N, rough * rough));
  r = roomBox(inverseTransformDirection(r, viewMatrix));
  return textureCubeUV(envMap, r, rough).rgb;
#endif
}`;

/** Teach a standard material to take its light from the bake instead of lamps. */
function patch(mat, { kind, indoor, spec = 1, ground, light }) {
  mat.defines = { ...mat.defines, ...(indoor ? { INDOOR: 1 } : {}) };
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U, { uSpec: { value: spec } }, light || {});
    const varying = kind === "map" ? "varying vec2 vLm;" : "varying vec3 vDayC; varying vec4 vLampC;";
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vPosW;\n${kind === "map" ? "attribute vec2 lm;" : "attribute vec3 ld; attribute vec4 ll;"}\n${varying}`)
      .replace("#include <project_vertex>", `#include <project_vertex>\nvPosW = (modelMatrix * vec4(transformed, 1.0)).xyz;\n${kind === "map" ? "vLm = lm;" : "vDayC = ld; vLampC = ll;"}`);
    let f = sh.fragmentShader
      .replace("#include <envmap_physical_pars_fragment>", `#include <envmap_physical_pars_fragment>\n${LIGHT_GLSL}\n${ENV_GLSL}\n${varying}\n${kind === "map" ? "uniform sampler2D tDay, tLamp, tStrip; uniform float uDayMax; uniform vec4 uLampMax;" : "uniform float uDayMax; uniform vec4 uLampMax;"}`)
      .replace("#include <lights_fragment_maps>", /* glsl */ `
        vec3 L = ${kind === "map" ? `bakedLight(texture2D(tDay, vLm).rgb * uDayMax, vec4(texture2D(tLamp, vLm).rgb, ${indoor ? "0.0" : "texture2D(tStrip, vLm).r"}) * uLampMax)` : "bakedLight(vDayC * vDayC * uDayMax, vLampC * vLampC * uLampMax)"};
        float relief = dot(normal - nonPerturbedNormal, ${indoor ? "normalize(uUpV + uSunV)" : "uSunV"});
        L *= clamp(1.0 + 1.1 * relief, 0.35, 1.7);
        irradiance += L * PI;
        float seen = clamp(dot(L, vec3(.2126, .7152, .0722)) / (0.35 * dot(irradianceRef(), vec3(1.0))), 0.0, 1.0);
        radiance += bakedSpecular(geometryViewDir, geometryNormal, material.roughness) * uSpec * mix(0.25, 1.0, seen);`)
      .replace("void main() {", /* glsl */ `vec3 irradianceRef() { return ${indoor ? "vec3(.05 * uDay + .06 * (uLamps.x + uLamps.y) + .0002)" : "vec3(.5 * uDay + .01 * uLamps.z + .0004)"}; }\nvoid main() {`);
    if (ground) {
      sh.uniforms.tGrass = { value: ground }; 
      f = f.replace("void main() {", "uniform sampler2D tGrass;\nfloat boxd(vec2 p, vec2 a, vec2 b) { vec2 d = max(a - p, p - b); return max(d.x, d.y); }\nvoid main() {")
        .replace("#include <map_fragment>", /* glsl */ `#include <map_fragment>
        { vec2 q = vec2(-vPosW.x, -vPosW.z);
          vec3 big = texture2D(tGrass, q * .061).rgb, near = texture2D(tGrass, q / 2.2).rgb;
          float d = min(boxd(q, vec2(-6.3, -6.5), vec2(6.0, 14.0)), boxd(q, vec2(-6.3, -40.), vec2(-2.0, 40.)));
          d += (big.g - .43) * 5.0 + (near.g - .43) * 1.2 - (diffuseColor.g - .37) * .8;
          float g = smoothstep(-.15, .35, d);
          diffuseColor.rgb = mix(diffuseColor.rgb * vec3(.80, .765, .70) * (.80 + .6 * big.r), near * (.55 + 1.1 * big.g), g); }`);
    }
    sh.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => [kind, indoor, !!ground].join();
}

// ---- loading
const manager = new THREE.LoadingManager();
const bar = $("#load span");
const texLoader = new THREE.TextureLoader(manager);
const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
const texCache = new Map();
function tex(url, srgb, repeat = true) {
  const k = url + srgb;
  if (!texCache.has(k)) {
    const t = texLoader.load("data/" + url + VER);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = maxAniso;
    texCache.set(k, t);
  }
  return texCache.get(k);
}
/** The geometry, reporting how far along it is. The website keeps it gzipped. */
async function grab(meta, onPart) {
  const r = await fetch((meta.gz ? "data/scene.bin.gz" : "data/scene.bin") + VER);
  if (!r.ok) throw new Error(`scene.bin: ${r.status}`);
  const out = new Uint8Array(meta.bytes); let at = 0;
  const body = meta.gz ? r.body.pipeThrough(new DecompressionStream("gzip")) : r.body;
  for (const rd = body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; out.set(value, at); at += value.length; onPart(at / meta.bytes); }
  if (at !== meta.bytes) throw new Error("scene.bin is cut short");
  return out.buffer;
}

const glowLamps = { pendant: 0, cove: 1, deck: 2, strip: 3 };
const WARM = new THREE.Color(1, 0.74, 0.46), WARMER = new THREE.Color(1, 0.68, 0.36);
const emitters = [], roomMats = [], outMats = [], glassMats = [];

function build(meta, bin) {
  const T = meta.tint;
  const soft = (v, t, k = 0.42) => v.value.fromArray(t).lerp(new THREE.Vector3(1, 1, 1), k); // eyes adapt to lamplight
  U.uTintD.value.set(AMBER.r, AMBER.g, AMBER.b).divideScalar(0.2126 * AMBER.r + 0.7152 * AMBER.g + 0.0722 * AMBER.b);
  soft(U.uTintA, T.pendant); soft(U.uTintB, T.cove); soft(U.uTintC, T.deck, -0.2);
  const lights = {};
  for (const [n, l] of Object.entries(meta.light)) {
    const d = tex(`lm_${n}_day.webp`, true, false), m = tex(`lm_${n}_lamp.webp`, true, false);
    for (const t of [d, m]) t.anisotropy = 2;
    lights[n] = { tDay: { value: d }, tLamp: { value: m }, uDayMax: { value: l.day }, uLampMax: { value: new THREE.Vector4(...l.lamp, ...(l.lamp[3] === undefined ? [0] : [])) } };
    if (l.lamp[3] !== undefined) { const s = tex(`lm_${n}_strip.webp`, true, false); s.anisotropy = 2; lights[n].tStrip = { value: s }; }
  }
  const vl = { uDayMax: { value: meta.vday }, uLampMax: { value: new THREE.Vector4(...meta.vlamp) } };
  for (const p of meta.prims) {
    const g = new THREE.BufferGeometry();
    const add = (name, Type, off, size, norm, stride = size) => {
      const a = new Type(bin, off, p.verts * stride);
      if (stride === size) return g.setAttribute(name, new THREE.BufferAttribute(a, size, norm));
      g.setAttribute(name, new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(a, stride), size, 0, norm));
    };
    add("position", Float32Array, p.pos, 3); add("normal", Int8Array, p.nor, 3, true, 4); add("uv", Float32Array, p.uv, 2);
    if (p.uv1 !== undefined) add("lm", Uint16Array, p.uv1, 2, true);
    if (p.day !== undefined) { add("ld", Uint16Array, p.day, 3, true, 4); add("ll", Uint16Array, p.lamp, 4, true); }
    g.setIndex(new THREE.BufferAttribute(p.verts < 65536 ? new Uint16Array(new Uint32Array(bin, p.idx, p.count)) : new Uint32Array(bin, p.idx, p.count), 1));
    const d = meta.mats[p.mat];
    let mat;
    if (d.glass) { mat = glass(d); glassMats.push(mat); }
    else if (d.sheer) { mat = sheer(d); }
    else if (d.emit) { mat = new THREE.MeshBasicMaterial({ toneMapped: true }); emitters.push({ mat, i: glowLamps[d.emit], base: new THREE.Color(d.color), k: { pendant: 0.75, cove: 1.2, deck: 1.4, strip: 0.7 }[d.emit], glow: { deck: WARMER, strip: AMBER }[d.emit] ?? WARM }); }
    else {
      const indoor = p.group === "int" || p.group === "vin" || p.group === "pvin";
      mat = new THREE.MeshStandardMaterial({ color: d.color, roughness: d.rough, metalness: d.metal || 0, side: d.double ? THREE.DoubleSide : THREE.FrontSide });
      const at = (t) => { if (d.scale !== 1) { t = t.clone(); const [su, sv] = [d.scale].flat().concat(d.scale); t.repeat.set(1 / su, 1 / sv); texClones.push(t); } return t; };
      if (d.map) mat.map = at(tex(d.map, true));
      if (d.nor) { mat.normalMap = at(tex(d.nor, false)); mat.normalScale.setScalar(d.nscale ?? 1); }
      if (d.cut) mat.alphaTest = 0.45;
      const ground = d.map2 ? tex(d.map2, true) : null;
      patch(mat, { kind: p.uv1 !== undefined ? "map" : "vert", indoor, ground, light: lights[p.group] || vl, spec: ground || d.cut ? 0.25 : 1 });
      (indoor ? roomMats : outMats).push(mat);
      if (p.mat === "ground") farGround(mat, d);
    }
    const m = new THREE.Mesh(g, mat);
    m.matrixAutoUpdate = false;
    m.name = `${p.group}/${p.mat}`;
    if (d.glass) m.renderOrder = p.mat === "lampglass" ? 3 : 2;
    scene.add(m);
  }
}
const texClones = [];

/** Past the baked patch the ground just carries on to the horizon. */
const farMat = new THREE.MeshBasicMaterial();
function farGround(_, d) {
  const t = tex(d.map2, true).clone(); t.repeat.setScalar(120); texClones.push(t);
  farMat.map = t;
  const hole = new THREE.Shape([[-300, -300], [300, -300], [300, 300], [-300, 300]].map((p) => new THREE.Vector2(...p)));
  hole.holes.push(new THREE.Path([[-18, -15], [20, -15], [20, 25], [-18, 25]].map((p) => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(hole);
  const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 600, uv.getY(i) / 600);
  const m = new THREE.Mesh(g, farMat); m.rotation.x = -Math.PI / 2; m.position.y = GND; scene.add(m);
}

// ---- reflections: one picture of the room, one of outside, retaken when the light changes
const cubeOpt = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter };
const cubeIn = new THREE.WebGLCubeRenderTarget(256, cubeOpt), cubeOut = new THREE.WebGLCubeRenderTarget(256, cubeOpt);
const camIn = new THREE.CubeCamera(0.05, 400, cubeIn), camOut = new THREE.CubeCamera(0.05, 400, cubeOut);
camIn.position.set(-2, 1.4, -5); camOut.position.set(5.4, 1.2, -5);
const pmrem = new THREE.PMREMGenerator(renderer);
let envIn = null, envOut = null;
function retake() {
  for (const m of glassMats) m.visible = false;
  mirror.visible = false; camIn.update(renderer, scene); camOut.update(renderer, scene);
  for (const m of glassMats) m.visible = true;
  const a = pmrem.fromCubemap(cubeIn.texture, envIn), b = pmrem.fromCubemap(cubeOut.texture, envOut);
  if (!envIn) { for (const m of roomMats) { m.envMap = a.texture; m.needsUpdate = true; } for (const m of outMats) { m.envMap = b.texture; m.needsUpdate = true; } }
  envIn = a; envOut = b;
}
const uIn = { value: 0 };
function glass(d) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    uniforms: { cIn: { value: cubeIn.texture }, cOut: { value: cubeOut.texture }, uIn, col: { value: new THREE.Color(d.color) }, body: { value: d.glass }, soft: { value: d.rough * 5 } },
    vertexShader: "varying vec3 vN, vP; void main() { vN = normal; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }",
    fragmentShader: /* glsl */ `varying vec3 vN, vP; uniform samplerCube cIn, cOut; uniform float uIn, body, soft; uniform vec3 col;
      void main() { vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
        vec3 r = reflect(-V, N); vec3 q = vec3(-r.x, r.yz);
        float f = .08 + .92 * pow(1. - max(dot(N, V), 0.), 5.);
        vec3 a = textureCube(cIn, q, soft).rgb, b = textureCube(cOut, q, soft).rgb;
        vec3 env = mix(b, a, uIn);
        vec3 haze = mix(textureCube(cOut, vec3(-N.x, N.yz), 6.).rgb, textureCube(cIn, vec3(-N.x, N.yz), 6.).rgb, .5) * col;
        gl_FragColor = vec4(env * f + haze * body * .55, clamp(f * .6 + body * .8, 0., 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

/** The thin curtain: lets the view through, takes the light of the room, and glows with the daylight where there is glass behind it. */
const uSheer = { value: new THREE.Color() }, uRoom = { value: new THREE.Color() };
function sheer(d) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { k: uSheer, room: uRoom, col: { value: new THREE.Color(d.color) }, body: { value: d.sheer } },
    vertexShader: "varying vec3 vN, vP; void main() { vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: /* glsl */ `varying vec3 vN, vP; uniform vec3 k, room, col; uniform float body;
      void main() { float face = abs(normalize(vN).x);
        float glass = (1. - smoothstep(1.95, 1.97, vP.y)) * step(3.45, -vP.z) * step(-vP.z, 6.15);
        gl_FragColor = vec4(col * (k * glass + room) * (.55 + .45 * face), clamp(body + (1. - face) * .35, 0., 1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

// ---- sky
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { t: { value: null }, uDay: U.uDay },
  vertexShader: "varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }",
  fragmentShader: /* glsl */ `varying vec3 d; uniform sampler2D t; uniform float uDay;
    float h3(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
    void main() { vec3 n = normalize(d); vec3 m = vec3(n.x, max(n.y, .012), n.z);
      vec2 uv = vec2(atan(m.z, m.x) / 6.2831853 + .5, asin(clamp(m.y, -1., 1.)) / 3.14159265 + .5);
      vec3 day = textureGrad(t, uv, vec2(0.), vec2(0.)).rgb; day *= day * 8.;
      vec3 c = floor(n * 190.); float s = h3(c); vec3 o = fract(n * 190.) - .5;
      float star = step(.9972, s) * smoothstep(.45, .05, length(o)) * smoothstep(.03, .35, n.y) * (.3 + fract(s * 9137.));
      vec3 night = mix(vec3(.0042, .0040, .0046), vec3(.0008, .0013, .0030), smoothstep(0., .55, n.y)) + star * .02;
      gl_FragColor = vec4(mix(night, day, uDay), 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(200, 32, 16), skyMat); sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);

// ---- a soft halo round each pendant
const halos = [];
function haloSprites() {
  const c = document.createElement("canvas"); c.width = c.height = 128;
  const x = c.getContext("2d"), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.12, "rgba(255,255,255,.35)"); g.addColorStop(0.4, "rgba(255,255,255,.07)"); g.addColorStop(1, "rgba(255,255,255,0)");
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const map = new THREE.CanvasTexture(c);
  const add = (i, size, px, py, z, k) => { const m = new THREE.SpriteMaterial({ map, color: 0, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }); const s = new THREE.Sprite(m); s.position.set(-px, z, -py); s.scale.setScalar(size); s.renderOrder = 4; scene.add(s); halos.push({ m, i, k }); };
  add(0, 0.75, 1.80, 7.70, 2.07, 0.05); add(0, 1.1, 1.85, 3.85, 2.11, 0.05);
}

// ---- the bathroom mirror, a real one, drawn only from where it can be seen
const mirror = new Reflector(new THREE.PlaneGeometry(0.64, 0.49), { textureWidth: 768, textureHeight: 588, color: 0x74797a, clipBias: 0.001 });
mirror.position.set(-2.47, 1.575, -0.029); mirror.rotation.y = Math.PI; mirror.visible = false; scene.add(mirror);

// ---- moving about
const EYE = 1.58; // someone about 1.70 tall
const me = { x: -1.55, y: 9, z: 0, yaw: 0, pitch: 0, eye: EYE };
function go(place) {
  const [, x, y, h, p] = place;
  Object.assign(me, { x, y, z: floorAt(x, y), yaw: -THREE.MathUtils.degToRad(h), pitch: THREE.MathUtils.degToRad(p) });
  me.eye = me.z + EYE; seat = shift = null;
}
// Sitting: the camera eases to the seat; walking, or the button again, gets you up where you stood.
let seat = null, shift = null, stood = null, rested = false;
function sit(s) {
  if (shift || seat || !s) return;
  const turn = -THREE.MathUtils.degToRad(s[4]) - me.yaw;
  stood = { x: me.x, y: me.y }; seat = s; rested = false;
  shift = { t: 0, from: { ...me }, to: { x: s[1], y: s[2], eye: me.z + s[3], yaw: me.yaw + Math.atan2(Math.sin(turn), Math.cos(turn)), pitch: -0.05 } };
}
function rise() {
  if (shift || !seat) return;
  seat = null; shift = { t: 0, from: { ...me }, to: { ...stood, eye: me.z + EYE } };
}
const sitButton = $("#sit"); let offer = null;
const toggleSeat = () => (seat ? rise() : sit(offer));
sitButton.addEventListener("click", () => { toggleSeat(); hideHint(); sitButton.blur(); });
function showSeat() {
  offer = seat || shift ? null : seatNear(me);
  const text = shift ? "" : seat ? "ลุก" : offer ? offer[0] : "", label = text && text + (touch ? "" : " (E)");
  if (label && sitButton.textContent !== label) sitButton.textContent = label;
  if (sitButton.hidden === !!label) sitButton.hidden = !label;
}
const keys = new Set();
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], KeyD: [1, 0], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
addEventListener("keydown", (e) => { if (e.code in MOVE || e.code.startsWith("Shift")) { keys.add(e.code); if (e.code.startsWith("Arrow")) e.preventDefault(); hideHint(); } if (e.code === "KeyE" && !e.repeat) { toggleSeat(); hideHint(); } if (e.code === "KeyN" && !e.repeat) setTime(state.goal.day ? "night" : "day"); });
addEventListener("keyup", (e) => keys.delete(e.code)); addEventListener("blur", () => keys.clear());

// Two fingers pinch the view wider or closer. A finger that has only just landed on the walking side counts as half of a pinch.
let zoom = 1; const ZOOM = [0.85, 2.5];
const pinch = () => { const p = [...pads.values()].filter((q) => !q.stick); return p.length === 2 ? p : null; };
const spread = ([a, b]) => Math.max(20, Math.hypot(a.x - b.x, a.y - b.y));
const look = (dx, dy, k) => { k /= Math.max(1, zoom); me.yaw -= dx * k; me.pitch = Math.max(-1.35, Math.min(1.35, me.pitch - dy * k)); };
const pads = new Map(); const stick = { x: 0, y: 0 }; const knob = $("#stick b");
canvas.addEventListener("pointerdown", (e) => {
  canvas.focus({ preventScroll: true }); hideHint(); closePlaces(); closeLights();
  if (e.pointerType === "mouse") { canvas.requestPointerLock?.()?.catch?.(() => {}); }
  const left = e.pointerType !== "mouse" && e.clientX < innerWidth * 0.42 && e.clientY > innerHeight * 0.35 && ![...pads.values()].some((p) => p.stick);
  for (const p of pads.values()) if (!left && p.stick && e.timeStamp - p.t < 300 && Math.hypot(p.x - p.ox, p.y - p.oy) < 10) { p.stick = false; stick.x = stick.y = 0; knob.style.transform = ""; }
  pads.set(e.pointerId, { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, stick: left, t: e.timeStamp });
  try { canvas.setPointerCapture(e.pointerId); } catch {}
});
canvas.addEventListener("pointermove", (e) => {
  if (document.pointerLockElement === canvas) return look(e.movementX, e.movementY, 0.0021);
  const p = pads.get(e.pointerId); if (!p) return;
  const two = !p.stick && pinch();
  if (two) {
    const was = spread(two); p.x = e.clientX; p.y = e.clientY;
    zoom = Math.min(ZOOM[1], Math.max(ZOOM[0], zoom * spread(two) / was)); resizeView(); return;
  }
  if (p.stick) {
    const dx = (e.clientX - p.ox) / 52, dy = (e.clientY - p.oy) / 52, n = Math.max(1, Math.hypot(dx, dy));
    stick.x = dx / n; stick.y = -dy / n; knob.style.transform = `translate(${stick.x * 34}px, ${-stick.y * 34}px)`;
  } else look(e.clientX - p.x, e.clientY - p.y, 0.0046);
  p.x = e.clientX; p.y = e.clientY;
});
const lift = (e) => { if (pads.get(e.pointerId)?.stick) { stick.x = stick.y = 0; knob.style.transform = ""; } pads.delete(e.pointerId); };
canvas.addEventListener("pointerup", lift); canvas.addEventListener("pointercancel", lift);

// ---- controls
const hint = $("#hint");
const upright = () => innerWidth < innerHeight;
let tip = false; if (touch && upright()) { try { tip = !localStorage.getItem("walk-tip"); localStorage.setItem("walk-tip", "1"); } catch { tip = true; } } // only on the first visit
const touchHint = () => "นิ้วซ้ายเดิน · นิ้วขวาหันมอง · จีบซูม" + (tip && upright() ? "\nหมุนจอแนวนอน เห็นกว้างขึ้น" : "");
if (touch) addEventListener("resize", () => (hint.textContent = touchHint()));
hint.textContent = touch ? touchHint() : "คลิกภาพแล้วขยับเมาส์เพื่อมอง · W A S D เดิน · E นั่ง · Shift เดินเร็ว · Esc ปล่อยเมาส์";
let hintOff = false; function hideHint() { if (!hintOff) { hintOff = true; setTimeout(() => (hint.style.opacity = 0), 2500); } }
function show() {
  for (const b of document.querySelectorAll("#time button")) b.setAttribute("aria-pressed", String((b.dataset.t === "day") === !!state.goal.day));
  for (const b of document.querySelectorAll("#lights [data-l]")) b.setAttribute("aria-pressed", String(!!state.goal.lamps[b.dataset.l]));
}
let moving = true;
function setTime(t) { state.goal.day = t === "day" ? 1 : 0; state.goal.lamps = t === "day" ? [0, 0, 0] : [1, 1, 1]; moving = true; show(); }
$("#time").addEventListener("click", (e) => e.target.dataset.t && setTime(e.target.dataset.t));
$("#lights").addEventListener("click", (e) => { const b = e.target.closest("[data-l]"); if (!b) return; state.goal.lamps[b.dataset.l] ^= 1; moving = true; show(); });
const lights = $("#lights"), lightsButton = lights.firstElementChild; // folded away on small screens
function closeLights() { lights.classList.remove("open"); lightsButton.setAttribute("aria-expanded", "false"); }
lightsButton.addEventListener("click", () => lightsButton.setAttribute("aria-expanded", String(lights.classList.toggle("open"))));
const places = $("#places"), list = places.querySelector("ul");
if (location.pathname.startsWith("/walk")) { const li = document.createElement("li"), a = document.createElement("a"); a.href = "/"; a.textContent = "‹ กลับหน้าสรุปยอด"; li.append(a); list.append(li); }
function closePlaces() { places.classList.remove("open"); places.firstElementChild.setAttribute("aria-expanded", "false"); }
places.firstElementChild.addEventListener("click", (e) => e.currentTarget.setAttribute("aria-expanded", String(places.classList.toggle("open"))));
for (const p of PLACES) { const li = document.createElement("li"), b = document.createElement("button"); b.textContent = p[0]; b.onclick = () => { go(p); closePlaces(); hideHint(); }; li.append(b); list.insertBefore(li, list.querySelector('a')?.parentElement ?? null); }

// ---- every frame
let exposure = 0;
function applyLight() {
  const d = state.day, l = state.lamps;
  U.uDay.value = d; U.uMoon.value.set(0.0018, 0.0023, 0.0034).multiplyScalar(1 - d); const on = [...l, 1 - d]; // the solar strip follows the dark
  U.uLamps.value.set(l[0], l[1], l[2], on[3] * STRIP).multiplyScalar(LAMP);
  farMat.color.setRGB(1.6 * d + 0.0018 * (1 - d), 1.6 * d + 0.0024 * (1 - d), 1.6 * d + 0.0038 * (1 - d));
  const amb = 0.10 * d + 0.03 * LAMP * (l[0] + l[1]) * 3 + 0.0004;
  for (const e of emitters) e.mat.color.copy(e.base).multiplyScalar(amb).add(e.glow.clone().multiplyScalar(on[e.i] * e.k));
  uSheer.value.setRGB(1, 0.98, 0.94).multiplyScalar(0.3 * d + 0.0008 * (1 - d));
  uRoom.value.setRGB(1, 0.93, 0.82).multiplyScalar(0.06 * d).add(new THREE.Color(1, 0.74, 0.46).multiplyScalar(LAMP * (0.5 * l[0] + 0.7 * l[1])));
  for (const h of halos) h.m.color.setRGB(1, 0.66, 0.36).multiplyScalar(l[h.i] * h.k * (1 - 0.7 * d));
}
function wantExposure() {
  const d = state.day, l = state.lamps;
  const lit = 0.05 * d + LAMP * (0.31 * l[0] + 0.45 * l[1]) + 0.0006, outLit = 0.85 * d + LAMP * 0.05 * l[2] + 0.0016;
  const edge = inRoom(me.x, me.y) ? Math.min(1, 0.55 + Math.max(0, me.x) * 0.45) : 0;
  const bath = me.x > 1.95 && me.y < 1.6 ? 1 + 0.9 * d : 1;
  const a = Math.min(26, (0.32 + 0.21 * d) * bath / Math.pow(lit, 0.78)), b = Math.min(26, 0.72 / Math.pow(outLit, 0.72));
  return Math.exp(Math.log(a) * edge + Math.log(b) * (1 - edge));
}
let last = performance.now(), retakeAt = 0, slow = 0, frames = 0;
function resizeView() {
  camera.aspect = innerWidth / innerHeight;
  const base = camera.aspect < 0.8 ? 100 : 64; // an upright phone is so narrow that it needs a tall view to see the room's width
  camera.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(base / 2)) / zoom)); camera.updateProjectionMatrix();
}
function resize() { renderer.setSize(innerWidth, innerHeight, false); resizeView(); }
addEventListener("resize", resize);
function tick(now) {
  const dt = Math.min(0.05, (now - last) / 1000); const raw = now - last; last = now;
  let mx = stick.x, my = stick.y;
  for (const k of keys) if (MOVE[k]) { mx += MOVE[k][0]; my += MOVE[k][1]; }
  const n = Math.hypot(mx, my);
  if (n < 0.05) rested = true;
  if (seat && rested && n > 0.3) rise();
  if (shift) {
    shift.t = Math.min(1, shift.t + dt / 0.7); const k = shift.t * shift.t * (3 - 2 * shift.t);
    for (const i in shift.to) me[i] = shift.from[i] + (shift.to[i] - shift.from[i]) * k;
    if (shift.t === 1) shift = null;
  } else if (seat) { /* stay put, only look about */ } else if (n > 0.05) {
    const v = ((keys.has("ShiftLeft") || keys.has("ShiftRight") ? 3.4 : 1.7) * dt) / Math.max(1, n), s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    const ex = (c * mx - s * my) * v, north = (s * mx + c * my) * v; // east, north
    step(me, -ex, north);
  } else step(me, 0, 0);
  if (!seat && !shift) me.eye += (me.z + EYE - me.eye) * Math.min(1, dt * 12);
  showSeat();
  camera.position.set(-me.x, me.eye, -me.y); camera.rotation.set(me.pitch, me.yaw, 0);
  camera.updateMatrixWorld();
  U.uSunV.value.copy(SUN).transformDirection(camera.matrixWorldInverse); U.uUpV.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
  if (moving) {
    let far = 0; const ease = (a, b, sp) => { const d = b - a; far = Math.max(far, Math.abs(d)); return Math.abs(d) < 0.004 ? b : a + d * Math.min(1, Math.min(0.3, raw / 1000) * sp); };
    state.day = ease(state.day, state.goal.day, 2.6); for (let i = 0; i < 3; i++) state.lamps[i] = ease(state.lamps[i], state.goal.lamps[i], 6);
    applyLight();
    if (far < 0.004) { moving = false; retake(); } else if (now > retakeAt) { retake(); retakeAt = now + (touch ? 1500 : 600); }
  }
  mirror.visible = me.y > 0 && me.y < 4.5 && me.x > 1.2 && me.x < 4 && !(me.y > 1.6 && Math.cos(me.yaw) > 0.3);
  uIn.value = inRoom(me.x, me.y) ? 1 : 0;
  const want = wantExposure(); exposure = exposure ? exposure * Math.pow(want / exposure, Math.min(1, dt * 3)) : want;
  renderer.toneMappingExposure = exposure;
  renderer.render(scene, camera);
  if (document.visibilityState === "visible" && raw < 400) { slow += raw > 30 ? 1 : 0; if (++frames === 90) { if (slow > 55 && ratio > 1) { ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); resize(); } frames = slow = 0; } }
}

try {
  const parts = [0, 0]; const prog = () => (bar.style.width = `${Math.round(100 * (0.7 * parts[0] + 0.3 * parts[1]))}%`);
  manager.onProgress = (_, a, b) => { parts[1] = a / b; prog(); };
  const meta = await fetch("data/scene.json" + VER).then((r) => { if (!r.ok) throw new Error("scene.json"); return r.json(); });
  const bin = await grab(meta, (p) => { parts[0] = p; prog(); });
  skyMat.uniforms.t.value = tex("sky.webp", false);
  const ready = new Promise((ok, no) => { manager.onLoad = ok; manager.onError = (u) => no(new Error(u)); });
  build(meta, bin); haloSprites(); await ready;
  for (const t of texClones) t.needsUpdate = true;
  go(PLACES.find((p) => p[5] === query.get("view")) || PLACES[0]);
  if (query.get("t") === "night") { setTime("night"); state.day = 0; state.lamps = [1, 1, 1]; }
  show(); resize(); applyLight(); retake(); retake(); moving = false;
  exposure = wantExposure();
  renderer.setAnimationLoop(tick);
  $("#load").style.opacity = 0; setTimeout(() => $("#load").remove(), 650);
  window.__walk = { camera, me, state, renderer, scene, go, sit, rise, PLACES, setTime, step, exposure: () => exposure, frame: () => tick(performance.now()) };
} catch (e) {
  console.error(e);
  $("#load p").textContent = "โหลดไม่สำเร็จ ลองรีเฟรชอีกครั้ง"; $("#load div").remove();
}
