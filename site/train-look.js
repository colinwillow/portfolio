// THE TRAIN'S LOOK. Everything built is one graphite, and the light on it was baked in Blender
// (tools/train): each piece carries one picture whose channels are light, not colour --
// R = the soft white light of the room, G = the light its accent strips throw, B = the creases.
// So a car's whole mood is one accent colour, and nothing here costs a light or a shadow.
import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { COMMON, U } from './ink.js?v=66f95e0c';
import { DRACOLoader } from '../vendor/DRACOLoader.js';
export const DIR = 'models/train/', PV = 1, NEWER = { garage: 2 };         // raise PV when a piece is baked again
const abs = u => new URL('../' + u, import.meta.url).href;

/* THE WET FLOOR. The platform and the boards are one level, so one small mirrored picture of the station
   serves both: drawn at a third of the size, every second frame. It is never shown as a mirror: it is
   read in rows of torn strokes, pulled long towards you, and only where the floor is wet -- the way the
   road takes the lamps in Silent Night Shift, and the alley in Cyanide. */
const MIRROR = `uniform sampler2D uMir; uniform mat4 uMirM; uniform float uMirK;
vec3 wetted(vec3 c, vec3 p, float wet, float fine, float j){ if (uMirK < .5) return c; float D = distance(cameraPosition, p), v = gl_FragCoord.y / (3.2 * uPx.z) + (fine - .5) * 1.6, n = floor(v), h1 = hsh(vec2(n, 3.)), h2 = hsh(vec2(n, 8.));
  vec3 q = p; q.x += ((h1 - .5) * .055 + (fine - .5) * .09) * (1. + D * .03); vec4 m = uMirM * vec4(q, 1.); vec2 uv = m.xy / m.w; float sx = (h2 - .5) * .0025; vec3 r = texture2D(uMir, uv + vec2(sx, 0.)).rgb, pull = vec3(0.);
  for (int i = 1; i < 9; i++) { float k = float(i); vec3 s = texture2D(uMir, uv + vec2(sx * k, k * .026 + h1 * .016)).rgb; float mx = max(s.r, max(s.g, s.b)); pull = max(pull, s * smoothstep(.34, .72, mx) * (1. - k * .085)); }      // whatever is bright runs down the wet in one long streak
  r = max(r * .92, pull); r = mix(vec3(dot(r, vec3(.3, .6, .1))), r, 1.25); float fr = pow(1. - max(normalize(cameraPosition - p).y, 0.), 2.), gap = step(.10, fract(h1 * 7.3 + fine * .4)) * .75 + .25;
  return mix(c, c * .34 + r * 1.06, wet * gap * clamp(.38 + fr * .85, 0., 1.)); }
`;
const VS = `attribute vec3 iAcc; varying vec2 vU; varying vec3 vN, vP, vA; varying float vB; uniform vec3 uAcc;
#ifdef PANEL
attribute vec4 aUv; varying vec2 vL;
#endif
void main(){ vU = uv; vec4 p = vec4(position, 1.); vec3 n = normal;
#ifdef USE_INSTANCING
p = instanceMatrix * p; n = mat3(instanceMatrix) * n; vA = iAcc; vB = instanceMatrix[3].x;
#else
vA = uAcc; vB = 0.;
#endif
#ifdef PANEL
vL = uv.x < -1. ? vec2(-9.) : uv * aUv.zw + aUv.xy; vA = uAcc;
#endif
p = modelMatrix * p; vN = normalize(mat3(modelMatrix) * n); vP = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
/* THE CARRIAGE, IN INK. The bake still says where the light of the room falls, but it is cut into three
   painted tones with a torn edge; its creases are drawn as ink; the lamps lie on it as pools. Three
   paints only: off-white enamel round the windows (chipped, with rust running down), off-grey boards,
   and off-black for everything that carries. */
const FS = COMMON + MIRROR + `uniform sampler2D uT0x; uniform float uPart, uKind, uLiv; varying vec2 vU; varying vec3 vN, vP, vA; varying float vB;
#ifdef PANEL
varying vec2 vL;
#endif
void main(){ if (vP.y < uClip) discard; vec3 c, N = normalize(vN), E = normalize(cameraPosition - vP); if (dot(N, E) < 0.) N = -N;
if (uPart > 1.5) c = vec3(1., .97, .86);
else if (uPart > .5) c = mix(vA, vec3(1.), .20);
else {
  vec2 q = vec2(vP.x + vP.z * .83 + vP.y * .21, vP.y * 1.15 - vP.x * .31 + vP.z * .27); vec4 n1 = texture2D(uNo, q * .19), n2 = texture2D(uNo, q * 1.9 + .3); float j = n1.g * .7 + n2.g * .3;
  float drip = texture2D(uNo, vec2((vP.x + vP.z) * .9, vP.y * .10)).g, big = texture2D(uNo, q * .07 + .4).r;
#ifdef PANEL
  vec4 sign = vec4(0.); float r = .52 + N.y * .3, g = 0., ao = 1.; vec3 a = vec3(.215, .228, .232); if (vL.x > -1.) { vec4 l = texture2D(uT0x, vL); a = mix(a, l.rgb, l.a); sign = l; }
  vec2 e2 = min(fract(vU), 1. - fract(vU)); if (vL.x > -1.) ao = smoothstep(.0, .035, min(e2.x, e2.y));
#else
  vec3 b = texture2D(uT0x, vU).rgb; float r = b.r, g = b.g, ao = b.b; vec3 a = vec3(.205, .218, .222);
  if (uKind > .5) { float lx = mod(vP.x - vB, 2.6), rib = min(lx, 2.6 - lx);
    bool wall = vP.z < -1.5 && vP.y > .52 && vP.y < 3.35 && rib > .10, top = vP.y > 3.2 && rib > .10, boards = N.y > .9 && vP.y < .06;
    if (wall) a = mix(vec3(.640, .640, .590), vec3(.560, .572, .540), st(.52, big)); else if (top) a = vec3(.335, .350, .345); else if (boards) a = mix(vec3(.300, .315, .312), vec3(.262, .278, .280), st(.5, n1.r)); else if (vP.y < .05 && vP.z > 1.9 && vP.y > -.19) a = vec3(.40, .40, .37);
    if (wall) { float chip = st(.735 - .10 * smoothstep(1.35, .55, vP.y), n1.g * .55 + n2.g * .45 + (1. - ao) * .12); a = mix(a, vec3(.235, .200, .170), chip); a = mix(a, vec3(.385, .270, .180), st(.60, drip * .7 + n2.g * .3 + .10 * smoothstep(1.5, .6, vP.y)) * .60 * (1. - chip)); }                // where the enamel has gone, and the rust that runs from it
    else if (top || boards) a *= mix(1., .80, st(.56, big * .6 + n2.g * .4)); }
  else if (uKind > -.5) a = mix(vec3(.190, .205, .212), vec3(.145, .158, .166), st(.52, n1.r * .6 + n2.g * .4));
#endif
  float t = r + (j - .5) * .20; vec3 s0 = a * vec3(.27, .325, .345), s1 = a * vec3(.52, .585, .60); c = mix(s0, s1, st(.34, t)); c = mix(c, a * .92, st(.74, t));     // three tones
  c *= mix(1., .60, uDim); c = pools(c, a * 1.08, vP, N, j, .12);
  float gl = st(.60, g + (j - .5) * .24) * .55 + st(.30, g + (j - .5) * .20) * .30; c = mix(c, max(c, a * vA * 1.25 + vA * .10), gl);                 // the accent, as a painted edge of light along its strip
  c = mix(c, vec3(.052, .060, .064), 1. - st(.40 + (j - .5) * .16, ao));                                                                                   // the drawn line
  vec3 R = reflect(-E, N); float hot = st(.965, R.y * .94 + abs(R.x) * .06 + (j - .5) * .05) * st(.35, r) * step(abs(N.y), .8); c = mix(c, c * 1.5 + .10, hot * .55);   // a blocky highlight on what is round
#ifdef PANEL
  c = max(c, sign.rgb * sign.a * .62);                                                     // the name and the stripe are lit from behind
#else
  if (N.y > .97 && vP.y < .03 && vP.y > -.03 && uKind > .5) { float w1 = st(.50, big * .55 + n1.g * .30 + n2.g * .15); c = wetted(c, vP, mix(.30, .85, w1), n2.g, j); }
#endif
}
gl_FragColor = vec4(paper(c), 1.); }`;
let MIR = { uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirK: { value: 0 } };
export function material(tex, part, acc, kind = 0) { return new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: part ? THREE.FrontSide : THREE.DoubleSide, uniforms: { ...U, ...MIR, uT0x: { value: tex }, uPart: { value: part }, uKind: { value: kind }, uAcc: { value: rawC(acc || '#ffffff') } } }); }
export function panelMaterial(tex, acc) { return new THREE.ShaderMaterial({ defines: { PANEL: 1 }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, uniforms: { ...U, ...MIR, uT0x: { value: tex }, uPart: { value: 0 }, uKind: { value: 0 }, uAcc: { value: rawC(acc) } } }); }
export const rawC = h => { const c = new THREE.Color(h).convertLinearToSRGB(); return new THREE.Vector3(c.r, c.g, c.b); };

// a piece: its geometry split by part (body, accent strip, lamp) and its light. Loaded once, shared by every car.
const pieces = new Map(), TL = new THREE.TextureLoader(); let gl = null; const glb = u => (gl ||= new GLTFLoader().setDRACOLoader(new DRACOLoader().setDecoderPath(new URL('../vendor/draco/', import.meta.url).href)), gl.loadAsync(u));
export function piece(name) {
  if (!pieces.has(name)) pieces.set(name, Promise.all([glb(abs(DIR + name + '.glb') + '?v=' + (NEWER[name] || PV)), TL.loadAsync(abs(DIR + name + '.webp') + '?v=' + (NEWER[name] || PV))]).then(([g, tex]) => {
    tex.flipY = false; tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 4; tex.needsUpdate = true; const parts = [];
    g.scene.updateMatrixWorld(true); g.scene.traverse(o => { if (!o.isMesh) return; const geo = o.geometry.clone().applyMatrix4(o.matrixWorld), n = o.material.name; parts.push({ geo, part: /^accent/.test(n) ? 1 : /^light/.test(n) ? 2 : 0 }); });
    return { parts, tex };
  }));
  return pieces.get(name);
}
export async function mesh(name, acc) { const p = await piece(name), g = new THREE.Group(); for (const q of p.parts) { const m = new THREE.Mesh(q.geo, material(p.tex, q.part, acc)); g.add(m); } return g; }
export function mirrored(geo) { const g = geo.clone(), P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { P.setX(i, -P.getX(i)); N.setX(i, -N.getX(i)); } return g; }   // (the body is drawn double-sided and lit by its bake, so the winding does not matter)

/* A FLEET: one piece standing in many places along the train. Only the ones near the lens are
   handed to the GPU, so a train of fifty bays costs what the three or four you can see cost. */
export async function fleet(scene, name, places, { mirror = false, low = false } = {}) {
  const p = await piece(name), max = Math.min(places.length, 26), col = places.map(q => rawC(q.acc)), M = places.map(q => q.m), all = [];
  for (const q of p.parts) { const geo = (mirror ? mirrored(q.geo) : q.geo.clone()), a = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3); geo.setAttribute('iAcc', a); const mat = material(p.tex, q.part, null, name === 'module' ? 1 : /^(portal|bogie|wheel)$/.test(name) ? -1 : 0); if (mirror) mat.side = THREE.DoubleSide; const im = new THREE.InstancedMesh(geo, mat, max); im.frustumCulled = false; im.count = 0; if (low) im.layers.set(1); scene.add(im); all.push({ im, a }); }
  let was = '';
  return { places, step(cx, half, spin) {
    const near = []; for (let i = 0; i < places.length && near.length < max; i++) if (Math.abs(places[i].x - cx) < half + (places[i].w || 0)) near.push(i);
    const now = near.join(); if (now === was && !spin) return; was = now;
    for (const { im, a } of all) { near.forEach((i, k) => { im.setMatrixAt(k, spin ? spin(M[i]) : M[i]); a.setXYZ(k, col[i].x, col[i].y, col[i].z); }); im.count = near.length; im.instanceMatrix.needsUpdate = true; a.needsUpdate = true; }
  } };
}

/* THE STATION. Under the ground, at night: across the track a tunnel wall of dirty white tiles, on this
   side a platform with water standing on it. Dark first; the lamps decide what you see. Now and then a
   train goes by on the far track. */
export function station(scene, x0, x1) {
  const plain = `varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`, u = { ...U, ...MIR, uPass: { value: -1 }, uAcc: { value: new THREE.Vector3(1, .6, .2) } }, L = x1 - x0 + 80, mx = (x0 + x1) / 2;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(L, 9), new THREE.ShaderMaterial({ uniforms: u, vertexShader: plain, fragmentShader: COMMON + `uniform float uPass; uniform vec3 uAcc; varying vec3 vP;
void main(){ if (vP.y < uClip) discard; vec2 p = vP.xy; float w = fwidth(p.x) + 1e-4; vec4 n1 = texture2D(uNo, p * .13), n2 = texture2D(uNo, p * 1.1 + .3); float j = n1.g * .7 + n2.g * .3, big = texture2D(uNo, p * .045 + .2).r, drip = texture2D(uNo, vec2(p.x * .55, p.y * .05)).g;
  vec2 q = p / vec2(.34, .17); float row = floor(q.y); q.x += mod(row, 2.) * .5; vec2 id = floor(q), f = fract(q); bool tiled = p.y > .35 && p.y < 3.75; float h = hsh(id);
  vec3 a = vec3(.42, .43, .41); if (tiled) { a = mix(vec3(.700, .705, .655), vec3(.610, .625, .590), step(.62, h)); a = mix(a, vec3(.500, .515, .490), step(.90, h)); if (abs(p.y - 3.32) < .17) a = vec3(.135, .165, .170); if (abs(p.y - .62) < .10) a = vec3(.135, .165, .170); float gone = step(.955, hsh(floor(id / vec2(2., 3.)) + 7.) * .6 + h * .4); a = mix(a, vec3(.235, .225, .205), gone);
    float gw = clamp(w * 1.4 / .34, .035, .4), gr = max(step(f.x, gw), step(f.y, gw * 1.6)); a = mix(a, a * .52, gr * (1. - smoothstep(.02, .06, w))); }
  else if (p.y >= 3.75) a = mix(vec3(.20, .22, .22), vec3(.16, .175, .18), st(.5, big)); else a = mix(vec3(.25, .26, .25), vec3(.19, .20, .195), st(.52, big));
  a = mix(a, a * vec3(.52, .46, .38), st(.565, drip * .6 + big * .4) * .75); a = mix(a, a * .55, st(.63, j * .6 + big * .4 + .16 * smoothstep(1.2, .3, p.y)));                     // water has run down here for years
  float s = p.x / 7.8, c0 = floor(s) + .5, lit = step(.28, hsh(vec2(c0, 5.))), fl = hsh(vec2(c0, 9.)) > .75 ? step(.12, fract(sin(floor(uT * 9.) * 12.9 + c0) * 437.5)) : 1.; vec2 lp = vec2(c0 * 7.8, 3.05); float d = length((p - lp) * vec2(.80, 1.)) + (j - .5) * .7;
  vec3 c = a * vec3(.20, .245, .262); c = mix(c, a * vec3(.40, .47, .47), st(d, 3.6) * lit * fl); c = mix(c, a * vec3(.80, .86, .78), st(d, 2.05) * lit * fl); c = mix(c, vec3(.93, .98, .90), step(abs(p.x - lp.x), .62) * step(abs(p.y - lp.y - .36), .035) * lit * fl); c = mix(c, vec3(.07, .08, .085), step(abs(p.x - lp.x), .72) * step(abs(p.y - lp.y - .455), .06));
  if (uPass > 0.) { float x = p.x - uPass, on = step(0., x) * step(x, 74.), wx = mod(x, 2.9), wy = p.y; float win = step(.35, wx) * step(wx, 2.5) * step(1.35, wy) * step(wy, 2.75), bodyv = step(-1., wy) * step(wy, 3.55); vec3 t = mix(vec3(.075, .088, .094), vec3(.95, .84, .56) * (.82 + .18 * hsh(vec2(floor(x / 2.9), 1.))), win); t = mix(t, uAcc * .8, step(abs(wy - .98), .035)); c = mix(c, t, on * bodyv); }
  gl_FragColor = vec4(paper(c), 1.); }` })); wall.position.set(mx, 3, -7.4); scene.add(wall);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, 16).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: plain, fragmentShader: COMMON + MIRROR + `uniform vec3 uAcc; varying vec3 vP;
void main(){ vec2 p = vP.xz; vec4 n1 = texture2D(uNo, p * .17), n2 = texture2D(uNo, p * 1.3 + .3); float j = n1.g * .7 + n2.g * .3, big = texture2D(uNo, p * vec2(.060, .075) + .12).r, D = distance(cameraPosition, vP);
  vec2 q = p / vec2(1.6, 1.15), id = floor(q), f = fract(q); float h = hsh(id), gw = clamp(fwidth(q.x) * 1.2, .010, .08); vec3 a = mix(vec3(.375, .385, .370), vec3(.325, .338, .330), step(.5, h)); a = mix(a, a * .80, st(.55, j)); a = mix(a, vec3(.12, .135, .14), max(step(f.x, gw), step(f.y, gw * 1.4)));
  float e = p.y - 2.62; if (e < .46) { a = vec3(.30, .305, .29); vec2 k = vec2(p.x / .115, e / .115); if (e > .10) { a = mix(vec3(.66, .64, .55), vec3(.52, .505, .44), st(.5, n2.g)); float dt = length(fract(k) - .5); a = mix(a, a * .62, st(.30, .62 - dt) * st(dt, .34) * (1. - smoothstep(.3, 1., fwidth(k.x)))); a = mix(a, vec3(.28, .285, .27), st(.60, n1.g * .5 + n2.g * .5)); } if (abs(e - .10) < .012 || abs(e - .455) < .010) a = vec3(.08, .09, .095); }
  float pud = big * .62 + n1.g * .26 + n2.g * .12, w1 = st(.505, pud), rimp = st(.485, pud) - w1; a = mix(a, a * .55, w1); a = mix(a, a * .72, rimp);
  vec3 c = a * vec3(.24, .29, .31); c = pools(c, a, vP, vec3(0., 1., 0.), j, .1); c = mix(c, a * vec3(.42, .47, .47), st(.62, j) * .5 * smoothstep(9., 3., p.y)); c = wetted(c, vP, mix(.24, .98, w1), n2.g, j); c = mix(c, vec3(.030, .037, .042), smoothstep(6.5, 13., p.y + (j - .5) * 1.4) * .8); gl_FragColor = vec4(paper(c), 1.); }` })); floor.position.set(mx, -0.012, 2.46 + 8); floor.layers.set(1); scene.add(floor);
  const edge = new THREE.Mesh(new THREE.PlaneGeometry(L, 1.4), new THREE.ShaderMaterial({ vertexShader: plain, fragmentShader: 'void main(){ gl_FragColor = vec4(.045, .052, .056, 1.); }', side: THREE.DoubleSide })); edge.position.set(mx, -0.72, 2.46); edge.layers.set(1); scene.add(edge);
  return { u, step(t, cx) { const T = t % 26; u.uPass.value = T < 5.2 ? cx + 46 - T * 27 : -1; } };
}
/* the light in the air under a lamp: two flat steps with a brushed edge, as it is drawn */
export function cones(scene, list) {
  const g = new THREE.CylinderGeometry(0.30, 1.55, 1, 28, 1, true).translate(0, -0.5, 0), a = new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(l => [...l.c, l.air ?? 1])), 4); g.setAttribute('iC', a);
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U, vertexShader: 'attribute vec4 iC; varying vec4 vC; varying vec3 vP, vN; varying float vY; void main(){ vC = iC; vY = -position.y; vec4 w = instanceMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(vec3(normal.x, 0., normal.z)); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: COMMON + 'varying vec4 vC; varying vec3 vP, vN; varying float vY; void main(){ if (vP.y < uClip) discard; float f = abs(dot(normalize(vN), normalize(cameraPosition - vP) * vec3(1., 0., 1.))), n = texture2D(uNo, vec2(vP.x * .35 + uT * .012, vP.y * .22 - uT * .02)).g; float k = st(.34, f + (n - .5) * .35) * .55 + st(.72, f + (n - .5) * .35) * .45; k *= smoothstep(1., .25, vY + (n - .5) * .3); gl_FragColor = vec4(vC.rgb * k * .105 * vC.a, 1.); }' }), list.length);
  list.forEach((l, i) => m.setMatrixAt(i, new THREE.Matrix4().makeScale(1, l.at[1] - 0.05, 1).setPosition(l.at[0], l.at[1], l.at[2]))); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
  return { set(i, k) { if (a.getW(i) !== k) { a.setW(i, k); a.needsUpdate = true; } } };
}
export function mirror(renderer, scene) {
  const rt = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: true, stencilBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), cam = new THREE.PerspectiveCamera(), v = new THREE.Vector3(), t = new THREE.Vector3(), o = new THREE.Vector3(); rt.texture.colorSpace = THREE.NoColorSpace; MIR.uMir.value = rt.texture; cam.layers.set(0); cam.layers.enable(2);   // (2 = only in the floor: Colin, who is drawn on a canvas of his own)
  return { on: true, render(c, w, h) { MIR.uMirK.value = this.on ? 1 : 0; if (!this.on) return; const W = Math.max(64, Math.round(w)), H = Math.max(64, Math.round(h)); if (rt.width !== W || rt.height !== H) rt.setSize(W, H); c.updateMatrixWorld(); v.setFromMatrixPosition(c.matrixWorld); t.set(0, 0, -1).transformDirection(c.matrixWorld).add(v); o.set(0, 1, 0).transformDirection(c.matrixWorld);
    cam.position.set(v.x, -v.y, v.z); cam.up.set(o.x, -o.y, o.z); cam.lookAt(t.x, -t.y, t.z); cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix); cam.projectionMatrixInverse.copy(c.projectionMatrixInverse);
    MIR.uMirM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); const px = U.uPx.value.clone(), k = MIR.uMirK.value; MIR.uMir.value = null; MIR.uMirK.value = 0; U.uClip.value = 0.03; U.uGrain.value = 0; U.uPx.value.set(W, H, 0.6); renderer.setRenderTarget(rt); renderer.setClearColor(0x080a0b, 1); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null); MIR.uMir.value = rt.texture; MIR.uMirK.value = k; U.uClip.value = -99; U.uGrain.value = 1; U.uPx.value.copy(px); } };
}
