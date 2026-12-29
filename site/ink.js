// THE INK LOOK: Silent Night Shift's drawing, for the website. Everything is two painted tones with
// a hard, torn edge between them, thin dark ink, one cold rim, and lamps that lie as pools with an
// edge. Brought over from the game (pieces/corner/look.js, santa/body.js, assets/wet.js) with its
// brush noise and its paper; the numbers that make the look are the game's.
//
//   paint(model, o)   everything a character is made of, redrawn that way (skin, morphs, chunks)
//   LAMPS / U         what lights them: six lamps at most, each { at, r, c }
//
// COLOURS ARE WORKED IN AS THE EYE SEES THEM (sRGB values straight from the picture), as in the game:
// a tone picked off a painting stays that tone. So these shaders never go through tone mapping.
import * as THREE from '../vendor/three.module.min.js';
const abs = u => new URL('../' + u, import.meta.url).href;

export const INK = { shade: [0.40, 0.475, 0.50], own: 0.06, line: 0.0095, rim: 1, dim: 0.62, posterize: 1 };
export const U = {
  uNo: { value: null }, uT: { value: 0 }, uPx: { value: new THREE.Vector3(1024, 768, 1) },          // brush noise, clock, the picture in pixels and how many pixels one is
  uLP: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -99, 0, 0.001)) }, uLC: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) },
  uKey: { value: new THREE.Vector3(-0.35, 0.8, 0.5) }, uRimC: { value: new THREE.Vector3(0.29, 0.80, 0.73) }, uDim: { value: 0 }, uClip: { value: -99 }, uGrain: { value: 1 },
};
{ const t = new THREE.TextureLoader().load(abs('site/ink/noise.webp')); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; U.uNo.value = t; }

export const COMMON = `
uniform sampler2D uNo; uniform float uT, uDim, uClip, uGrain; uniform vec3 uPx, uKey, uRimC; uniform vec4 uLP[6]; uniform vec3 uLC[6];
float st(float a, float x){ return clamp((x - a) / max(fwidth(x - a), 1e-5) + .5, 0., 1.); }          // a hard edge, one pixel soft
float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 paper(vec3 c){ vec2 q = gl_FragCoord.xy / uPx.z; float g = texture2D(uNo, q / 380.).b - .5, m = texture2D(uNo, q / 900.).r - .5; return c * (1. + (g * .2 + m * .09) * uGrain) + g * .018 * uGrain; }
// warm light on cold paint turns olive and ochre, never lime
vec3 warm(vec3 a, vec3 C){ return mix(a * C, dot(a, vec3(.3, .6, .1)) * C * vec3(.88, .92, .95), smoothstep(-.02, .10, min(a.g, a.b) - a.r) * smoothstep(.15, .6, C.r - C.b)); }
// the lamps: each a pool in two steps, with a brushed edge
vec3 pools(vec3 c, vec3 a, vec3 p, vec3 N, float j, float wrap){ for (int i = 0; i < 6; i++) { vec4 l = uLP[i]; vec3 r = l.xyz - p; float d = length(r) + (j - .5) * .55; float f = st(.05 - wrap, dot(N, r / max(d, .01)) + (j - .5) * .10) * (st(d, l.w) * .45 + st(d, l.w * .74) * .55); c = max(c, mix(c, warm(a, uLC[i]), f)); } return c; }
`;

const CHUNK = `attribute vec3 aC, aR; uniform float uAsm, uSize;
mat3 turn(vec3 a, float t){ float s = sin(t), c = cos(t), k = 1. - c; a = normalize(a); return mat3(k*a.x*a.x+c, k*a.x*a.y+a.z*s, k*a.x*a.z-a.y*s, k*a.x*a.y-a.z*s, k*a.y*a.y+c, k*a.y*a.z+a.x*s, k*a.x*a.z+a.y*s, k*a.y*a.z-a.x*s, k*a.z*a.z+c); }
`;
const POSE = `vec3 objectNormal = normal;
#ifdef HULL
objectNormal = aSm;
#endif
#ifdef FLAT
objectNormal = aSm;
#endif
#include <morphnormal_vertex>
vec3 transformed = position;
#include <morphtarget_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
#ifdef CHUNKY
{ float q = 1. - smoothstep(aR.x * .55, aR.x * .55 + .45, uAsm); if (q > 0.) { vec3 o = aC * 1.1 + (aR - .5) * uSize * 2.4; mat3 m = turn(aR - .45, q * (4. + aR.y * 6.)); transformed = m * (transformed - aC) * (1. - q * .55) + aC + o * q * q; objectNormal = m * objectNormal; } }
#endif
vec4 w = modelMatrix * vec4(transformed, 1.); vec3 wn = normalize(mat3(modelMatrix) * objectNormal);
`;
const PARS = `
#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#ifdef HULL
attribute vec3 aSm;
#endif
#ifdef CHUNKY
${CHUNK}
#endif
`;
const VS = PARS + `varying vec3 vP, vN, vO; varying vec2 vU; varying float vD;
#ifdef USE_COLOR
varying vec3 vCo;
#endif
#include <clipping_planes_pars_vertex>
void main(){ ${POSE} vP = w.xyz; vN = wn; vU = uv; vO = position; vec4 q = viewMatrix * w; vD = -q.z; gl_Position = projectionMatrix * q;
#ifdef USE_COLOR
vCo = color.rgb;
#endif
}`;
const FS = COMMON + `uniform sampler2D uMap, uEm; uniform vec3 uCol, uShade; uniform float uHasMap, uEmK, uCut, uFlash, uOwn, uGloss, uPersp, uRim, uOS, uUnit; varying vec3 vP, vN, vO; varying vec2 vU; varying float vD;
#ifdef USE_COLOR
varying vec3 vCo;
#endif
void main(){ if (vP.y < uClip) discard; vec4 t = uHasMap > .5 ? texture2D(uMap, vU) : vec4(1.); if (t.a < uCut) discard; vec3 a = t.rgb * uCol;
#ifdef USE_COLOR
a *= pow(vCo, vec3(.4545));
#endif
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (!gl_FrontFacing) N = -N; vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), L = normalize(uKey * .9 - right * .45 + V * .75), G = vec3(.3, .6, .1);
  vec3 o3 = vO * uOS; float j = texture2D(uNo, vec2(o3.x + o3.z * .83, o3.y * 1.15 + o3.z * .27) * .55).g * .7 + texture2D(uNo, vec2(o3.x - o3.z, o3.y) * 2.3 + .3).g * .3;      // the brush
  float nl = dot(N, L) + (j - .5) * .22, lit = st(.13, nl), y = dot(a, G), red = st(.22, a.r - a.g) * st(.3, a.r - a.b), dark = 1. - st(.25, y);
  vec3 sd = a * uShade; sd = mix(sd, sd * vec3(.80, .86, .92), 1. - st(-.42, nl)); sd += (a * .55 + vec3(.022, .029, .030)) * (1. - smoothstep(.10, .80, y)) * uOwn;      // the shade: cold, two steps, and dark paint gives a little of itself back
  vec3 c = mix(sd, a * 1.03, lit), H = normalize(L + V); c = mix(c, min(a * 1.24 + vec3(.10, .09, .08), 1.), lit * st(.957 - .02 * uGloss, dot(N, H) + (j - .5) * .012) * max(max(red, dark) * .9, uGloss));
  c *= mix(1., ${INK.dim.toFixed(2)}, uDim); c = pools(c, a, vP, N, j, .0);
  // the rim: one cold line down the side away from the lamp, always about as thick as the ink
  vec3 Nv = mat3(viewMatrix) * N; float nv = max(dot(N, V), 0.), px = nv / max(fwidth(nv), 1e-4), wd = clamp(.017 * uUnit * uPersp * uPx.y * .5 / vD, 1.5 * uPx.z, 8. * uPx.z);
  c = mix(c, uRimC, clamp(wd - px + .5, 0., 1.) * st(.66, 1. - nv) * st(.30, dot(Nv, normalize(vec3(-.86, .42, -.3)))) * step(1.6, fwidth(nv) * uPersp * uPx.y * .5 / vD) * uRim);
  if (uEmK > 0.) { vec3 e = texture2D(uEm, vU).rgb; float k = max(e.r, max(e.g, e.b)); c = mix(c, max(c, e * 1.12), st(.28, k) * uEmK); }
  c = mix(c, vec3(1., .95, .86), uFlash); gl_FragColor = vec4(paper(c), 1.); }`;
const HV = PARS + `uniform vec3 uPx; uniform float uInk; varying float vY; void main(){ ${POSE} vec4 q = viewMatrix * w; vec3 n = mat3(viewMatrix) * wn; float k = clamp(uInk * projectionMatrix[1][1] * uPx.y * .5 / max(-q.z, .001), .8 * uPx.z, 2.5 * uPx.z); vY = w.y; vec4 p = projectionMatrix * q; p.xy += normalize(n.xy + 1e-5) * k / uPx.xy * 2. * p.w; p.z += .0006 * p.w; gl_Position = p; }`;
const HF = `uniform float uClip; varying float vY; void main(){ if (vY < uClip) discard; gl_FragColor = vec4(.066, .070, .066, 1.); }`;
// his shadow: the body itself, pressed flat onto the floor away from the light. A hard drawn shape, never a blur
const SV = PARS + `uniform vec3 uKey; uniform float uFloor, uUnit; varying vec3 vS; void main(){ ${POSE} float h = max(w.y - uFloor, 0.); vec3 s = w.xyz - vec3(uKey.x, 0., uKey.z) / uKey.y * h * .62; s.y = uFloor + .012 * uUnit; vS = s; gl_Position = projectionMatrix * viewMatrix * vec4(s, 1.); }`;
const SF = COMMON + `uniform float uBack, uLift; varying vec3 vS; void main(){ if (vS.z < uBack) discard; gl_FragColor = vec4(.018, .028, .032, .62 * (1. - uLift)); }`;

/* Hard-edged models have a normal per face, and an outline pushed out along those falls apart at every
   edge. So each point also gets the average of all faces that meet there, by place. */
export function smooth(g) {
  if (g.attributes.aSm) return; const P = g.attributes.position, N = g.attributes.normal, n = P.count, m = new Map(), id = new Int32Array(n), sum = []; if (!N) return; g.computeBoundingBox(); const s = 4096 / Math.max(1e-6, g.boundingBox.getSize(new THREE.Vector3()).length());
  for (let i = 0; i < n; i++) { const k = Math.round(P.getX(i) * s) * 73856093 ^ Math.round(P.getY(i) * s) * 19349663 ^ Math.round(P.getZ(i) * s) * 83492791; let q = m.get(k); if (q === undefined) { q = sum.length / 3; m.set(k, q); sum.push(0, 0, 0); } id[i] = q; sum[q * 3] += N.getX(i); sum[q * 3 + 1] += N.getY(i); sum[q * 3 + 2] += N.getZ(i); }
  const o = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = id[i] * 3, l = Math.hypot(sum[q], sum[q + 1], sum[q + 2]) || 1; o[i * 3] = sum[q] / l; o[i * 3 + 1] = sum[q + 1] / l; o[i * 3 + 2] = sum[q + 2] / l; } g.setAttribute('aSm', new THREE.BufferAttribute(o, 3));
}

const raw = c => { const k = c.clone().convertLinearToSRGB(); return new THREE.Vector3(k.r, k.g, k.b); }, asIs = t => { if (t) { t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; } return t; };
/* o.asm: { u, size } for a machine that comes apart; o.shadow: true for a drawn shadow on the floor at o.floor;
   o.ink: outline in metres (0 = none); o.calm: names of meshes with no rim (a face); o.unit: how long a metre is where he stands; o.tall: its height in metres (for the size of the brush). */
export function paint(model, o = {}) {
  const S = { uFlash: { value: 0 }, uShade: { value: new THREE.Vector3(...INK.shade) }, uOwn: { value: 1 }, uPersp: { value: 2 }, uUnit: { value: o.unit ?? 1 }, uRim: { value: o.rim ?? INK.rim }, uInk: { value: (o.ink ?? INK.line) * (o.unit ?? 1) }, uFloor: { value: o.floor ?? 0 }, uBack: { value: o.back ?? -99 }, uLift: { value: 0 }, uAsm: o.asm?.u || { value: 1 }, uSize: { value: o.asm?.size || 1 } }, list = [], made = new Map(), box = new THREE.Box3();
  model.traverse(m => { if (m.isMesh && !m.userData.ink) { list.push(m); m.geometry.computeBoundingBox(); box.union(m.geometry.boundingBox); } }); const span = box.getSize(new THREE.Vector3()), units = (o.tall || 1.75) / Math.max(1e-6, span.x * 0.8, span.y, span.z);
  for (const m of list) {
    const d = { ...(o.asm ? { CHUNKY: 1 } : {}) }, calm = o.calm?.test(m.name), conv = q => { if (made.has(q)) return made.get(q); const em = q.emissiveMap && (q.emissive.r + q.emissive.g + q.emissive.b) > 0.05 && q.emissiveMap !== q.map ? q.emissiveMap : null, see = q.transparent && !q.alphaTest;
      const k = new THREE.ShaderMaterial({ name: q.name, defines: d, vertexShader: VS, fragmentShader: FS, vertexColors: !!q.vertexColors, side: q.side, uniforms: { ...U, ...S, uMap: { value: asIs(q.map) }, uHasMap: { value: q.map ? 1 : 0 }, uCol: { value: raw(q.color || new THREE.Color(1, 1, 1)) }, uEm: { value: asIs(em) }, uEmK: { value: em ? 1 : 0 }, uCut: { value: q.alphaTest || (see && q.map ? 0.4 : 0) }, uGloss: { value: q.metalness > 0.5 && !q.metalnessMap ? 0.6 : 0 }, uOS: { value: units }, ...(calm ? { uRim: { value: 0 } } : {}) } });
      k._map = q.map; k._em = em; made.set(q, k); return k; };                                     // (kept under its old name, so whoever throws a character away finds the picture)
    m.material = Array.isArray(m.material) ? m.material.map(conv) : conv(m.material); m.onBeforeRender = (r, s, c) => { S.uPersp.value = c.projectionMatrix.elements[5]; };
    smooth(m.geometry); const twin = (mat, name, order) => { const t = m.isSkinnedMesh ? new THREE.SkinnedMesh(m.geometry, mat) : new THREE.Mesh(m.geometry, mat); if (m.isSkinnedMesh) t.bind(m.skeleton, m.bindMatrix); if (m.morphTargetInfluences) { t.morphTargetInfluences = m.morphTargetInfluences; t.morphTargetDictionary = m.morphTargetDictionary; } t.name = name; t.userData.ink = true; t.frustumCulled = false; t.renderOrder = order; t.layers.set(1); m.add(t); return t; };
    if (m.geometry.attributes.aSm && S.uInk.value) twin(new THREE.ShaderMaterial({ defines: { ...d, HULL: 1 }, vertexShader: HV, fragmentShader: HF, side: THREE.BackSide, uniforms: { ...U, ...S } }), 'ink', 2);
    if (o.shadow) twin(new THREE.ShaderMaterial({ defines: d, vertexShader: SV, fragmentShader: SF, side: THREE.DoubleSide, transparent: true, depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, uniforms: { ...U, ...S } }), 'shadow', 1);
  }
  return S;
}
// a stage of his own, outside the station: no lamps, full light (everything on the page shares U, so each picture says so before it is drawn)
export function alone(w, h, px) { lamps([], 0); U.uDim.value = 0; U.uClip.value = -99; U.uPx.value.set(w, h, px); }
export function lamps(list, x) {                 // the six nearest to x burn
  const l = list.length > 6 ? [...list].sort((a, b) => Math.abs(a.at[0] - x) - Math.abs(b.at[0] - x)).slice(0, 6) : list;
  for (let i = 0; i < 6; i++) { const q = l[i], k = q ? q.k ?? 1 : 0; q ? U.uLP.value[i].set(q.at[0], q.at[1], q.at[2], Math.max(0.001, q.r * (k > 0.02 ? 1 : 0))) : U.uLP.value[i].set(0, -99, 0, 0.001); if (q) U.uLC.value[i].set(q.c[0] * k, q.c[1] * k, q.c[2] * k); }
}
