// THE GATE IN THE GROUND, before anybody has come. One flat ring let into the platform, a second turning
// inside it, and between them a round of light that pushes up: a field, drawn as thin hoops climbing and
// going out, that the particles ride and the name hangs in. On Enter ten blades close over the light and
// the ring goes down into the floor (Cyanide's machines shut the same way).
import * as THREE from '../vendor/three.module.min.js';
import { U, COMMON } from './ink.js?v=66f95e0c';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), span = (f, a, b) => ease(clamp((f - a) / (b - a)));

// ---- shapes, in metres, the ground at y = 0 ----
const lathe = (p, n = 64) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const flat = (s, h, b = .006) => new THREE.ExtrudeGeometry(s, { depth: Math.max(.002, h - 2 * b), bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 10 }).translate(0, 0, b).rotateX(-PI / 2);
const box = (w, h, d, b = .01) => { const s = new THREE.Shape([[-w / 2 + b, -d / 2 + b], [w / 2 - b, -d / 2 + b], [w / 2 - b, d / 2 - b], [-w / 2 + b, d / 2 - b]].map(q => new THREE.Vector2(...q))); return flat(s, h, b); };
/** a piece of a flat ring, bevelled */
function arc(r0, r1, h, a0, a1, b = .006) { const s = new THREE.Shape(); s.absarc(0, 0, r1 - b, a0, a1, false); s.absarc(0, 0, r0 + b, a1, a0, true); const n = Math.max(4, Math.ceil((a1 - a0) / TAU * 72)); return new THREE.ExtrudeGeometry(s, { depth: Math.max(.002, h - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: n }).translate(0, 0, b).rotateX(-PI / 2); }
function gear(r, t, d, h, hole) { const s = new THREE.Shape(), p = TAU / t; for (let i = 0; i < t; i++) for (const [k, q] of [[0, r - d], [.22, r - d], [.34, r], [.62, r], [.76, r - d]]) { const a = (i + k) * p, x = Math.cos(a) * q, y = Math.sin(a) * q; i || k ? s.lineTo(x, y) : s.moveTo(x, y); } s.closePath(); const o = new THREE.Path(); o.absarc(0, 0, hole, 0, TAU, true); s.holes.push(o); return flat(s, h, .005); }
const rod = (r, h, n = 14) => new THREE.CylinderGeometry(r, r, h, n).translate(0, h / 2, 0), hose = (pts, r) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 30, r, 8);
function join(list) { const gs = list.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of gs) n += g.attributes.position.count; const P = new Float32Array(n * 3), N = new Float32Array(n * 3); let o = 0; for (const g of gs) { P.set(g.attributes.position.array, o); N.set(g.attributes.normal.array, o); o += g.attributes.position.array.length; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g; }
const round = (n, f, a0 = 0) => Array.from({ length: n }, (_, i) => f(i / n * TAU + a0, i));

// ---- the drawing: glass (clear, white-edged), metal (dark, three tones), light ----
const K = { uOn: { value: 0 }, uFade: { value: 1 } };
const VS = 'varying vec3 vN, vP, vL; void main(){ vL = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }';
const LOOK = COMMON + `uniform float uOn, uFade; uniform vec3 uCore; varying vec3 vN, vP, vL;
vec3 core(vec3 c, vec3 a, vec3 N, float j){ vec3 r = uCore - vP; float d = length(r) + (j - .5) * .16, f = st(.02, dot(N, normalize(r)) + (j - .5) * .12); return c + a * vec3(1.0, .86, .64) * f * (st(d, 1.0) * .42 + st(d, .56) * .62) * uOn; }
`;
const mat = kind => new THREE.ShaderMaterial({ transparent: kind === 0, depthWrite: true, side: THREE.DoubleSide, uniforms: { ...U, ...K, uCore: { value: new THREE.Vector3() } }, vertexShader: VS, fragmentShader: LOOK + [
  `void main(){ if (vP.y < max(uClip, .0)) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float j = texture2D(uNo, vL.xz * 2.1 + vL.y).g, f = 1. - max(dot(N, V), 0.); vec3 a = vec3(.56, .63, .65), c = a * vec3(.20, .25, .28);
    c = mix(c, a * .52, st(.30, dot(N, normalize(vec3(-.4, .8, .45))) + (j - .5) * .3)); c = pools(c, a, vP, N, j, .1); c = core(c, a * 1.3, N, j); float edge = st(.60, f + (j - .5) * .10); c = mix(c, vec3(.86, .90, .90), edge * .55);
    float gl = st(.90, dot(normalize(reflect(-V, N)), normalize(vec3(-.3, .85, .4)))); c = mix(c, vec3(1.), gl * .55); gl_FragColor = vec4(paper(c), (.46 + .34 * edge + .3 * gl) * uFade); }`,
  `void main(){ if (vP.y < max(uClip, .0)) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float j = texture2D(uNo, vL.xz * 2.6 + vL.y * 1.7).g; vec3 a = mix(vec3(.40, .44, .455), vec3(.31, .345, .36), st(.55, j)); vec3 c = a * vec3(.27, .34, .37);
    c = mix(c, a * vec3(.62, .68, .70), st(.22, dot(N, normalize(vec3(-.4, .8, .45))) + (j - .5) * .3)); c = pools(c, a * 1.2, vP, N, j, .1); c = core(c, a * 1.5, N, j); c = mix(c, vec3(.60, .66, .66), st(.86, 1. - max(dot(N, V), 0.)) * .5); gl_FragColor = vec4(paper(c), 1.); }`,
  `void main(){ if (vP.y < max(uClip, .0)) discard; float p = .78 + .22 * sin(uT * 7. + vL.x * 9. + vL.z * 7.); gl_FragColor = vec4(mix(vec3(.16, .13, .10), vec3(1., .86, .60) * p, uOn), 1.); }`][kind] });

export function generator(scene, at) {
  const G = new THREE.Group(); G.position.copy(at); scene.add(G); const glass = mat(0), metal = mat(1), light = mat(2), mats = [glass, metal, light], line = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false });
  const add = (parent, m, list, lines) => { const g = join(list), o = new THREE.Mesh(g, m); o.renderOrder = m === glass ? 8 : 0; o.frustumCulled = false; parent.add(o); if (lines) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), line); e.renderOrder = 9; e.frustumCulled = false; e.layers.set(1); o.add(e); } return o; };
  const node = (p, y = 0) => { const g = new THREE.Group(); g.position.y = y; p.add(g); return g; };

  // the ring that stays put
  const base = node(G); add(base, metal, [lathe([[.76, .0], [.76, .035], [.80, .05], [1.0, .05], [1.05, .012], [1.05, 0]], 96), ...round(12, a => rod(.011, .062, 6).translate(Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0))]);
  add(base, glass, round(6, a => arc(.88, .985, .055, a + .05, a + TAU / 6 - .05).translate(0, .046, 0)), true); add(base, light, round(6, a => arc(.832, .842, .008, a + .10, a + TAU / 6 - .10, .002).translate(0, .050, 0)));
  // the one that turns
  const run = node(G); add(run, metal, [lathe([[.645, .0], [.645, .05], [.67, .062], [.735, .062], [.755, .04], [.755, 0]], 96), ...round(3, a => box(.10, .05, .085, .01).translate(0, .045, .70).rotateY(a))]); add(run, light, round(3, a => arc(.655, .664, .008, a + .5, a + 1.6, .002).translate(0, .060, 0)));
  // the blades that shut it
  const leaf = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(-.34, 0, .34, 0, 1.75, false); s.lineTo(-.70, .02); s.closePath(); return flat(s, .012, .003); })(), blades = round(10, (a, i) => { const h = node(G, .028 + i * .0012); h.rotation.y = a; const b = node(h); b.position.x = .655; add(b, metal, [leaf.clone()]); return b; });
  // the light, and the field standing on it
  const glowV = 'varying vec2 vU; varying vec3 vP, vN; void main(){ vU = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(normal.x, 0., normal.z) + 1e-5); gl_Position = projectionMatrix * viewMatrix * w; }', glow = (geo, fs, y, o) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ...K }, vertexShader: glowV, fragmentShader: COMMON + 'uniform float uOn; varying vec2 vU; varying vec3 vP, vN; void main(){ if (vP.y < uClip) discard; ' + fs + ' }' })); m.position.y = y; m.renderOrder = o; m.frustumCulled = false; G.add(m); return m; };
  const well = glow(new THREE.CircleGeometry(.655, 64).rotateX(-PI / 2), 'vec2 q = (vU - .5) * 2.; float r = length(q), a = atan(q.y, q.x), n = texture2D(uNo, vec2(a * .32 + r * .35 - uT * .05, r * .45 - uT * .09)).g; float k = st(.44, n + (1. - r) * .32) * .55 + st(.60, n + (1. - r) * .30) * .6 + st(.93, r) * .6; gl_FragColor = vec4(vec3(1., .85, .60) * k * .62 * uOn, 1.);', .022, 3);
  const field = glow(new THREE.CylinderGeometry(.86, .64, 1, 72, 1, true).translate(0, .5, 0), 'float y = vU.y, e = 1. - abs(dot(normalize(vN), normalize((cameraPosition - vP) * vec3(1., 0., 1.)))), n = texture2D(uNo, vec2(vP.x * .7 + uT * .04, vP.y * .9 - uT * .22)).g; float v = fract(y * 3. - uT * .32), hoop = smoothstep(fwidth(y) * 5. + .02, 0., abs(v - .5)); float k = hoop * .55 * pow(1. - y, 1.1) + (st(.52, n + e * .25) * .10 + .05 * e) * pow(1. - y, 1.6); gl_FragColor = vec4(mix(vec3(1., .86, .62), vec3(.86, .92, .90), y) * k * uOn, 1.);', .05, 10); field.layers.set(1);

  const S = { up: 0, want: 0, t: 0, spin: 0 };
  const api = { G, core: new THREE.Vector3(at.x, at.y + .06, at.z), at, lamp: { at: [at.x, .55, at.z + .1], r: 2.3, c: [.92, .80, .60], k: 0, gen: 1 },
    get up() { return S.up; }, get gone() { return !S.want && S.up <= 0; }, open(v) { S.want = v ? 1 : 0; }, nameAt() {},
    step(dt) {
      S.t += dt; S.up = clamp(S.up + (S.want ? dt / 1.6 : -dt / .95)); const u = S.up; G.visible = u > 0; if (!G.visible) { api.lamp.k = 0; return; }
      const rise = span(u, 0, .38), iris = span(u, .40, .85), live = span(u, .55, 1), flick = .93 + .07 * Math.sin(S.t * 23) * Math.sin(S.t * 7.7); K.uOn.value = live * flick; line.opacity = .3 * clamp(u * 3); S.spin += ((S.want ? .35 + .65 * live : 1.6 * u) - S.spin) * (1 - Math.exp(-4 * dt));
      base.position.y = (1 - rise) * -.14; run.position.y = (1 - span(u, .12, .48)) * -.16; run.rotation.y -= dt * .7 * S.spin; blades.forEach((b, i) => { b.rotation.y = .10 + 1.32 * iris; b.parent.position.y = .028 + i * .0012 - (1 - rise) * .16; });
      well.scale.setScalar(.25 + .75 * iris); field.scale.set(1, Math.max(.01, 1.25 * live), 1); for (const m of mats) m.uniforms.uCore.value.set(at.x, .16, at.z); api.lamp.k = live * flick;
    },
    dispose() { G.removeFromParent(); G.traverse(o => o.geometry?.dispose()); for (const m of [...mats, line, well.material, field.material]) m.dispose(); },
  };
  return api;
}
