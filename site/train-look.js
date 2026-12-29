// THE TRAIN'S LOOK. Everything built is one graphite, and the light on it was baked in Blender
// (tools/train): each piece carries one picture whose channels are light, not colour --
// R = the soft white light of the room, G = the light its accent strips throw, B = the creases.
// So a car's whole mood is one accent colour, and nothing here costs a light or a shadow.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';
export const DIR = 'models/train/', PV = 1;         // raise PV when a piece is baked again
const abs = u => new URL('../' + u, import.meta.url).href;

const VS = `attribute vec3 iAcc; varying vec2 vU; varying vec3 vN, vP, vA; varying float vB; uniform vec3 uAcc;
void main(){ vU = uv; vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n; vA = iAcc; vB = instanceMatrix[3].x;
#else
vA = uAcc; vB = 0.;
#endif
p = modelMatrix * p; vN = normalize(mat3(modelMatrix) * n); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FS = `uniform sampler2D uT; uniform float uPart, uT0, uK, uGain, uFloor; varying vec2 vU; varying vec3 vN, vP, vA; varying float vB;
void main(){ vec3 c;
if (uPart > 1.5) c = vec3(1.02, 1.0, .97);
else if (uPart > .5) c = mix(vA, vec3(1.), .22) * (1.15 + .12 * sin(uT0 * 1.3 + vP.x * .25));
else { vec3 b = texture2D(uT, vU).rgb; float r = b.r * b.r, g = b.g * b.g, ao = b.b; vec3 N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N; vec3 R = reflect(-E, N);
  float fr = pow(1. - max(dot(N, E), 0.), 4.);
  // a studio to reflect: a long softbox overhead, a thinner one in front, and a dark floor
  float box = smoothstep(.55, .8, R.y) * .5 + smoothstep(.10, .0, abs(R.y - .32)) * .55 + smoothstep(-.4, .6, R.y) * .10;
  float hi = smoothstep(4.3, .6, vP.y);
  vec3 body = mix(vec3(.030, .032, .040), vec3(.150, .150, .158), smoothstep(.05, .95, r));   // graphite: the shade is cooler and deeper than the light
  c = body * (.10 + pow(r, 1.35) * 1.25 * uGain) * mix(.35, 1., ao) * mix(.42, 1.08, hi) + box * (.040 + fr * .55) * ao * mix(.25, 1., r);
  c += vA * pow(min(g, 1.5), 1.7) * uK * (.35 + .65 * ao) * .7; c += vA * fr * .05 * ao;
  if (uFloor > .5 && vP.y < .03 && N.y > .97 && R.z < -.02) { float t = (-1.95 - vP.z) / R.z; vec2 h = vec2(mod(vP.x + R.x * t - vB, 2.6) - 1.3, vP.y + R.y * t - 2.17);   // the boards are polished: the windows lie in them, long and soft
    vec2 q = abs(h) - vec2(1.04 - .36, .85 - .36); float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .36, sf = .05 + t * .035, k = (.10 + fr * 1.3) * ao; c = mix(c, c * .55, smoothstep(sf, -sf, d) * .55); c += vA * exp(-d * d / (sf * sf)) * k * .8; } }
gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}`;
const clock = { value: 0 }; export const tickLook = t => { clock.value = t; };
export function material(tex, part, acc, gain = 1, floor = false) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: part ? THREE.FrontSide : THREE.DoubleSide, uniforms: { uT: { value: tex }, uPart: { value: part }, uAcc: { value: new THREE.Color(acc || '#ffffff') }, uK: { value: 1.0 }, uGain: { value: gain }, uFloor: { value: floor ? 1 : 0 }, uT0: clock } }); }

// a piece: its geometry split by part (body, accent strip, lamp) and its light. Loaded once, shared by every car.
const pieces = new Map(), TL = new THREE.TextureLoader(); let gl = null; const glb = u => (gl ||= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(new URL('../vendor/draco/', import.meta.url).href)), gl.loadAsync(u));
export function piece(name) {
  if (!pieces.has(name)) pieces.set(name, Promise.all([glb(abs(DIR + name + '.glb') + '?v=' + PV), TL.loadAsync(abs(DIR + name + '.webp') + '?v=' + PV)]).then(([g, tex]) => {
    tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.needsUpdate = true; const parts = [];
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.material.name; parts.push({ geo, part: /^accent/.test(n) ? 1 : /^light/.test(n) ? 2 : 0 }); });
    return { parts, tex };
  }));
  return pieces.get(name);
}
export async function mesh(name, acc) { const p = await piece(name), g = new THREE.Group(); for (const q of p.parts) { const m = new THREE.Mesh(q.geo, material(p.tex, q.part, acc, 0.78)); g.add(m); } return g; }
export function mirrored(geo) { const g = geo.clone(), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } return g; }   // (the body is drawn double-sided and lit by its bake, so the winding does not matter)

/* A FLEET: one piece standing in many places along the train. Only the ones near the lens are
   handed to the GPU, so a train of fifty bays costs what the three or four you can see cost. */
export async function fleet(scene, name, places, { mirror = false } = {}) {
  const p = await piece(name), max = Math.min(places.length, 26), col = places.map(q => new THREE.Color(q.acc)), M = places.map(q => q.m), all = [];
  for (const q of p.parts) { const geo = (mirror ? mirrored(q.geo) : q.geo.clone()), a = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); geo.setAttribute('iAcc', a); const mat = material(p.tex, q.part, null, 1, name === 'module'); if (mirror) mat.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(geo, mat, max); im.frustumCulled = false; im.count = 0; scene.add(im); all.push({ im, a }); }
  let was = '';
  return { places, step(cx, half, spin) {
    const near = []; for (let i = 0; i < places.length && near.length < max; i++) if (Math.abs(places[i].x - cx) < half + (places[i].w || 0)) near.push(i);
    const now = near.join(); if (now === was && !spin) return; was = now;
    for (const { im, a } of all) { near.forEach((i, k) => { im.setMatrixAt(k, spin ? spin(M[i]) : M[i]); a.setXYZ(k, col[i].r, col[i].g, col[i].b); }); im.count = near.length; im.instanceMatrix.needsUpdate = true; a.needsUpdate = true; }
  } };
}

/* OUTSIDE THE WINDOWS: ridgelines drawn as hairlines on graphite, like a contour map at night, each
   layer at its own distance so it slides past at its own speed. Each game has its own horizon
   (peaks, a skyline, sawtooth roofs, stadium arches, pines, growths, rings) and one bends into the next. */
export const HORIZON = { korajin: 0, cyanide: 1, machines: 2, 'goal-hogs': 3, 'silent-night-shift': 4, 'zap-n-clancy': 5, strays: 6 };
export function outside(camera) {
  const u = { uA: { value: 0 }, uB: { value: 0 }, uM: { value: 1 }, uRoll: { value: 0 }, uT: clock, uAcc: { value: new THREE.Color('#ff9d3c') }, uInv: { value: new THREE.Matrix4() }, uCam: { value: new THREE.Vector3() }, uRing: { value: new THREE.Vector2() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vD; varying vec2 vS; uniform mat4 uInv; uniform vec3 uCam; void main(){ vS = position.xy; vec4 p = uInv * vec4(position.xy, 1., 1.); vD = p.xyz / p.w - uCam; gl_Position = vec4(position.xy, .9999, 1.); }',
    fragmentShader: `varying vec3 vD; varying vec2 vS; uniform float uA, uB, uM, uRoll, uT; uniform vec3 uAcc, uCam; uniform vec2 uRing;
float h1(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(h1(i), h1(i + 1.), f); }
float tri(float x){ return abs(fract(x) - .5) * 2.; }
float ridge(float id, float x){
  if (id < .5) { float a = n1(x * .11), b = n1(x * .37 + 9.); return pow(a, 1.6) * .95 + b * .16 + tri(x * .21) * .10; }
  if (id < 1.5) { float c = floor(x * .55), f = fract(x * .55); float e = smoothstep(0., .03, f) * smoothstep(1., .97, f); return (.12 + pow(h1(c), 2.) * .95) * mix(.75, 1., e) ; }
  if (id < 2.5) { float f = fract(x * .22); return .28 + (f < .06 ? f / .06 : 1. - (f - .06) / .94) * .34 + step(.82, h1(floor(x * .22))) * smoothstep(.47, .48, f) * smoothstep(.56, .55, f) * .5; }
  if (id < 3.5) { return .16 + sqrt(max(0., 1. - pow(fract(x * .10) * 2. - 1., 2.))) * .46; }
  if (id < 4.5) { float c = floor(x * .62); return .10 + n1(x * .09) * .32 + (1. - tri(x * .62)) * (.16 + h1(c) * .30); }
  if (id < 5.5) { return .14 + pow(abs(sin(x * .21 + sin(x * .13) * 1.4)), .5) * .42 + pow(max(0., sin(x * .83)), 6.) * .24; }
  return .26 + sin(x * .13) * .16 + sin(x * .047 + 2.) * .2;
}
float R(float x){ return uM >= 1. ? ridge(uB, x) : uM <= 0. ? ridge(uA, x) : mix(ridge(uA, x), ridge(uB, x), smoothstep(0., 1., clamp(uM * 1.8 - .8 * fract(x * .05), 0., 1.))); }
void main(){ vec3 d = normalize(vD); float el = d.y / max(-d.z, .05);
  vec3 c = mix(vec3(.115, .117, .130), vec3(.016, .0165, .020), smoothstep(-.01, .085, el));            // the air: graphite at the horizon, near black above
  vec2 q = vec2(d.x / max(-d.z, .05), el) - uRing; float r = length(q), w = fwidth(r);            // one large ring, low on the horizon
  c += uAcc * exp(-abs(r - .040) * 70.) * .10 + mix(uAcc, vec3(1.), .4) * smoothstep(w * 1.3, 0., abs(r - .040)) * .75 + vec3(1.) * smoothstep(w, 0., abs(r - .044)) * .16;
  for (int i = 0; i < 4; i++) { float k = float(i), D = 74. - k * 17., x = uCam.x + d.x / max(-d.z, .05) * D - uRoll * (.55 + k * .12) + k * 37., y = uCam.y + el * D;
    float amp = .072 * D * (1. - k * .13), base = 1.7 - k * .45, h = base + R(x * (.62 + k * .2)) * amp, e = (R((x + .12) * (.62 + k * .2)) * amp - (h - base)) / .12, px = fwidth(y) + 1e-4, s = sqrt(1. + min(e * e, 40.)), dy = (h - y) / s;
    float in_ = smoothstep(-px, px, dy); vec3 fill = mix(vec3(.062, .063, .072), vec3(.018, .0182, .021), k / 3.) * (1. + .7 * exp(-max(dy, 0.) * 1.2));
    float gap = .52 - k * .09, m = (h - y) / gap, ln = smoothstep(px / gap * 1.5, 0., abs(fract(m + .5) - .5)) * exp(-max(m, 0.) * .42) * step(.4, m);   // contours, fading as they go down
    fill += vec3(.14, .142, .155) * ln * (1. - smoothstep(.12, .5, px / gap)); c = mix(c, fill, in_);
    float edge = smoothstep(px * 1.5, 0., abs(dy)); float pulse = i == 2 ? smoothstep(.94, 1., sin(x * .05 + uT * .5)) : 0.; c += edge * mix(vec3(.42, .425, .45) * (.55 + k * .15), uAcc * 1.1, pulse); }
  if (d.y < 0.) { float t = (uCam.y + 1.62) / -d.y; vec3 p = uCam + d * t; float g = smoothstep(-13.5, -11.5, p.z); vec2 f = vec2((p.x - uRoll) * .16, p.z * 2.2); float id = floor(f.y), on = step(.70, h1(id + floor(f.x + h1(id) * 9.) * 17.)), a = smoothstep(.5, .1, abs(fract(f.y) - .5) * 9.);   // the ballast rushing past
    vec3 fl = mix(vec3(.016), vec3(.034, .035, .040), exp(-abs(p.z) * .16)); fl += vec3(.11) * on * a * exp(-abs(p.z - 2.) * .22) * (1. - smoothstep(.2, 1., fwidth(f.y))); fl += uAcc * .012 * exp(-pow(p.z - 2.7, 2.) * .5); c = mix(c, fl, g); }
  gl_FragColor = vec4(c, 1.);
#include <colorspace_fragment>
}` }));
  m.frustumCulled = false; m.renderOrder = -10;
  return { mesh: m, u, to(key, now) { const id = HORIZON[key] ?? 0; if (u.uB.value === id && !now) return; u.uA.value = now ? id : u.uM.value > 0.5 ? u.uB.value : u.uA.value; u.uB.value = id; u.uM.value = now ? 1 : 0; }, step(dt, roll, car) { u.uM.value = Math.min(1, u.uM.value + dt / 2.2); u.uRoll.value = roll; camera.updateMatrixWorld(); u.uInv.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse); u.uCam.value.setFromMatrixPosition(camera.matrixWorld); const c = u.uCam.value, q = car?.def.piece; if (q) u.uRing.value.set((car.x0 + q.x - c.x) / (c.z - q.z), 0.012); } };
}

// a small studio for the few things lit the ordinary way (the folding sides): soft boxes over a dark floor
export function studio(renderer) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0.012, 0.012, 0.014); const add = (x, y, z, w, h, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * 1.03), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(0, 6, 3, 14, 3, 5); add(-7, 2, 5, 1.2, 7, 4); add(7, 1, 6, 0.8, 6, 3); add(0, 1, -8, 14, 1, 1.4); add(0, 2.4, 9, 16, 0.5, 5); const g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.02).texture; g.dispose(); return t;
}
