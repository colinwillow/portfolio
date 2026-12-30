// THE GATE IN THE GROUND, before anybody has come. One flat ring let into the platform, a second turning
// inside it, and between them a round of light that pushes up: a field, drawn as thin hoops climbing and
// going out, that the particles ride and the name hangs in. On Enter ten blades close over the light and
// the ring goes down into the floor (Cyanide's machines shut the same way).
import * as THREE from '../vendor/three.module.min.js';
import { U, COMMON } from './ink.js?v=66f95e0c';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), span = (f, a, b) => ease(clamp((f - a) / (b - a)));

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
const HOT = { value: 0 }, K = { uOn: { value: 0 }, uFade: { value: 1 } };
const VS = `varying vec3 vN, vP, vL; void main(){ mat4 m = modelMatrix;
#ifdef USE_INSTANCING
 m = m * instanceMatrix;
#endif
 vL = position; vec4 w = m * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(m) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const LOOK = COMMON + `uniform float uOn, uFade; uniform vec3 uCore; varying vec3 vN, vP, vL;
vec3 core(vec3 c, vec3 a, vec3 N, float j){ vec3 r = uCore - vP; float d = length(r) + (j - .5) * .16, f = st(.02, dot(N, normalize(r)) + (j - .5) * .12); return c + a * vec3(1.0, .86, .64) * f * (st(d, 1.0) * .42 + st(d, .56) * .62) * uOn; }
`;
const mat = kind => new THREE.ShaderMaterial({ transparent: kind === 0, depthWrite: true, side: THREE.DoubleSide, uniforms: { ...U, ...K, uCore: { value: new THREE.Vector3() }, uHot: HOT }, vertexShader: VS, fragmentShader: LOOK + [
  `void main(){ if (vP.y < max(uClip, .0)) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float j = texture2D(uNo, vL.xz * 2.1 + vL.y).g, f = 1. - max(dot(N, V), 0.); vec3 a = vec3(.56, .63, .65), c = a * vec3(.20, .25, .28);
    c = mix(c, a * .52, st(.30, dot(N, normalize(vec3(-.4, .8, .45))) + (j - .5) * .3)); c = pools(c, a, vP, N, j, .1); c = core(c, a * 1.3, N, j); float edge = st(.60, f + (j - .5) * .10); c = mix(c, vec3(.86, .90, .90), edge * .55);
    float gl = st(.90, dot(normalize(reflect(-V, N)), normalize(vec3(-.3, .85, .4)))); c = mix(c, vec3(1.), gl * .55); gl_FragColor = vec4(paper(c), (.46 + .34 * edge + .3 * gl) * uFade); }`,
  `void main(){ if (vP.y < max(uClip, .0)) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float j = texture2D(uNo, vL.xz * 2.6 + vL.y * 1.7).g; vec3 a = mix(vec3(.40, .44, .455), vec3(.31, .345, .36), st(.55, j)); vec3 c = a * vec3(.27, .34, .37);
    c = mix(c, a * vec3(.62, .68, .70), st(.22, dot(N, normalize(vec3(-.4, .8, .45))) + (j - .5) * .3)); c = pools(c, a * 1.2, vP, N, j, .1); c = core(c, a * 1.5, N, j); c = mix(c, vec3(.60, .66, .66), st(.86, 1. - max(dot(N, V), 0.)) * .5); gl_FragColor = vec4(paper(c), 1.); }`,
  `void main(){ if (vP.y < max(uClip, .0)) discard; float p = .78 + .22 * sin(uT * 7. + vL.x * 9. + vL.z * 7.); gl_FragColor = vec4(mix(vec3(.16, .13, .10), vec3(1., .86, .60) * p, uOn), 1.); }`,
  `uniform float uHot; void main(){ if (vP.y < max(uClip, .0)) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N, V) < 0.) N = -N; float j = texture2D(uNo, vL.xz * 1.7 + vL.y * 3.1).g; vec3 a = mix(vec3(.350, .362, .352), vec3(.262, .275, .272), st(.55, j)); vec3 c = a * vec3(.24, .29, .31);
    c = mix(c, a * vec3(.55, .60, .60), st(.35, dot(N, normalize(vec3(-.4, .8, .45))) + (j - .5) * .3) * .6); c = pools(c, a, vP, N, j, .1); c = core(c, a * 1.6, N, j); c += vec3(1., .62, .28) * uHot * st(.0, -N.y + (j - .5) * .4) * .5; gl_FragColor = vec4(paper(c), 1.); }`][kind] });

export function generator(scene, at) {
  const G = new THREE.Group(); G.position.copy(at); scene.add(G); const glass = mat(0), metal = mat(1), light = mat(2), stone = mat(3), mats = [glass, metal, light, stone], line = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .3, depthWrite: false });
  const add = (parent, m, list, lines) => { const g = join(list), o = new THREE.Mesh(g, m); o.renderOrder = m === glass ? 8 : 0; o.frustumCulled = false; parent.add(o); if (lines) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, 28), line); e.renderOrder = 9; e.frustumCulled = false; e.layers.set(1); o.add(e); } return o; };
  const node = (p, y = 0) => { const g = new THREE.Group(); g.position.y = y; p.add(g); return g; };

  /* THE FLOOR BREAKS FIRST. Light runs out along cracks, the round piece of platform over the gate jumps in
     fourteen pieces, they tumble outward and lie leaning where they fell, and only then does anything come up
     through the hole. Going away it all runs backwards: the ring sinks, the pieces come home, the cracks close. */
  const rn = i => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); }, rOut = a => 1.07 + .04 * Math.sin(5 * a) + .025 * Math.sin(11 * a + 2), rMid = a => .47 + .05 * Math.sin(3 * a + 1) + .03 * Math.sin(7 * a), cuts = [], SLAB = .065;
  const slabs = [[5, .4, () => 0, rMid], [9, .1, rMid, rOut]].flatMap(([n, a0, inner, outer], ring) => { const A = Array.from({ length: n + 1 }, (_, i) => a0 + (i % n + .34 * (rn(i % n + ring * 20) - .5)) * TAU / n + (i === n ? TAU : 0)); return Array.from({ length: n }, (_, i) => {
    const o = [], q = [], m = 7; for (let k = 0; k <= m; k++) { const a = A[i] + (A[i + 1] - A[i]) * k / m; o.push([Math.cos(a) * outer(a), Math.sin(a) * outer(a)]); if (ring) q.unshift([Math.cos(a) * inner(a), Math.sin(a) * inner(a)]); } if (!ring) q.push([0, 0]); const poly = [...o, ...q]; cuts.push(poly);
    let x = 0, y = 0; for (const p of poly) { x += p[0] / poly.length; y += p[1] / poly.length; } const g = new THREE.Mesh(flat(new THREE.Shape(poly.map(p => new THREE.Vector2(p[0] - x, p[1] - y))), SLAB, .004), stone); g.frustumCulled = false; G.add(g); const k = i + ring * 20, a = Math.atan2(-y, x), far = ring ? 1.36 + .26 * rn(k + 5) : 1.72 + .30 * rn(k + 5);
    return { g, x, z: -y, a: a + (ring ? 0 : .5 * (rn(k) - .5)), far, d: ring ? .20 + .07 * rn(k + 9) : .15 + .04 * rn(k + 9), lean: ((ring ? .16 : .24) + .42 * rn(k + 2)) * (Math.sin(a) > .15 ? .38 : 1), yaw: (rn(k + 3) - .5) * 1.8, up: .10 + .17 * rn(k + 4), ax: V3(-Math.sin(a), 0, Math.cos(a)) }; }); });
  const crackT = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), R = 1.85, X = x => (x / R * .5 + .5) * 512, Y = y => (.5 - y / R * .5) * 512; g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#fff'; g.lineJoin = 'bevel'; for (const p of cuts) { g.lineWidth = 2.6; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.closePath(); g.stroke(); }
    const run = (x, y, a, n, w, s) => { for (let i = 0; i < n; i++) { const b = a + (rn(s + i * 3) - .5) * 1.1, l = .07 + .08 * rn(s + i * 5), u = x + Math.cos(b) * l, v = y + Math.sin(b) * l; g.lineWidth = Math.max(.7, w * (1 - i / n)); g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(u), Y(v)); g.stroke(); x = u; y = v; if (n > 3 && rn(s + i * 7) > .62) run(x, y, a + (rn(s + i) > .5 ? .9 : -.9), 3, w * .6, s + i * 11 + 1); } }; for (let i = 0; i < 15; i++) { const a = i / 15 * TAU + rn(i) * .3; run(Math.cos(a) * rOut(a), Math.sin(a) * rOut(a), a, 5 + (rn(i + 40) * 4 | 0), 2.6, i * 31); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; return t; })(), CR = { uCr: { value: crackT }, uReach: { value: 0 }, uGlow: { value: 0 } };
  const decal = (geo, y, o, fs) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, ...K, ...CR, uA: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vL; void main(){ vU = uv; vL = position; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.); }', fragmentShader: COMMON + 'uniform sampler2D uCr; uniform float uReach, uGlow, uA, uOn; varying vec2 vU; varying vec3 vL; void main(){ ' + fs + ' }' })); m.position.y = y; m.renderOrder = o; m.frustumCulled = false; m.layers.set(1); G.add(m); return m; };
  const pit = decal(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 96 }, (_, i) => { const a = i / 96 * TAU; return new THREE.Vector2(Math.cos(a) * (rOut(a) - .012), Math.sin(a) * (rOut(a) - .012)); }))).rotateX(-PI / 2), .001, 1, 'float r = length(vL.xz), n = texture2D(uNo, vL.xz * .9).g; vec3 c = mix(vec3(.018, .021, .024), vec3(.16, .09, .035), st(.62, n * .5 + (1. - r) * .55) * uGlow); gl_FragColor = vec4(c, uA);');
  const cracks = decal(new THREE.CircleGeometry(1.85, 48).rotateX(-PI / 2), .003, 2, 'float r = length(vL.xz), n = texture2D(uNo, vL.xz * .6).g, l = smoothstep(.18, .62, texture2D(uCr, vU).r) * step(r + (n - .5) * .5, uReach) * max(uA, step(1.03, r)); vec3 c = mix(vec3(.012, .014, .016), mix(vec3(1., .55, .2), vec3(1.3, 1.1, .8), l), clamp(uGlow * (1.25 - r * .5), 0., 1.)); gl_FragColor = vec4(c, l);');
  // grit: thrown up with the pieces, gone where it lands
  const GN = 34, grit = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), stone, GN), gm = new THREE.Matrix4(), gq = new THREE.Quaternion(), gv = V3(), gs = V3(); grit.frustumCulled = false; G.add(grit);

  // the ring that stays put
  const base = node(G); add(base, metal, [lathe([[.76, .0], [.76, .035], [.80, .05], [1.0, .05], [1.05, .012], [1.05, 0]], 96), ...round(12, a => rod(.011, .062, 6).translate(Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0))]);
  add(base, glass, round(6, a => arc(.88, .985, .055, a + .05, a + TAU / 6 - .05).translate(0, .046, 0)), true); add(base, light, round(6, a => arc(.832, .842, .008, a + .10, a + TAU / 6 - .10, .002).translate(0, .050, 0)));
  // the one that turns
  const run = node(G); add(run, metal, [lathe([[.645, .0], [.645, .05], [.67, .062], [.735, .062], [.755, .04], [.755, 0]], 96), ...round(3, a => box(.10, .05, .085, .01).translate(0, .045, .70).rotateY(a))]); add(run, light, round(3, a => arc(.655, .664, .008, a + .5, a + 1.6, .002).translate(0, .060, 0)));
  // the blades that shut it
  const leaf = (() => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(-.34, 0, .34, 0, 1.75, false); s.lineTo(-.70, .02); s.closePath(); return flat(s, .012, .003); })(), blades = round(10, (a, i) => { const h = node(G, .028 + i * .0012); h.rotation.y = a; const b = node(h); b.position.x = .655; add(b, metal, [leaf.clone()]); return b; });
  /* THE SHAFT. A round of glass that shows what is under it: the eye's own ray is followed down into a round well
     and the wall it meets is drawn there (ribs, lamps, a turning collar, three hoops of light climbing), so it goes
     DOWN and it slides as you move, for the price of one circle. */
  const glowV = 'varying vec2 vU; varying vec3 vP, vN, vL; void main(){ vU = uv; vL = position; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(normal.x, 0., normal.z) + 1e-5); gl_Position = projectionMatrix * viewMatrix * w; }', glow = (geo, fs, y, o, add = true) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { ...U, ...K }, vertexShader: glowV, fragmentShader: COMMON + 'uniform float uOn, uFade; varying vec2 vU; varying vec3 vP, vN, vL; void main(){ if (vP.y < uClip) discard; ' + fs + ' }' })); m.position.y = y; m.renderOrder = o; m.frustumCulled = false; G.add(m); return m; };
  const well = glow(new THREE.CircleGeometry(.655, 72).rotateX(-PI / 2), `vec3 d = normalize(vP - cameraPosition); vec2 p = vL.xz, q = d.xz; float R = .64, a = dot(q, q), b = dot(p, q), t = (-b + sqrt(max(0., b * b - a * (dot(p, p) - R * R)))) / max(a, 1e-4), y = t * -d.y, deep = 1.5; vec3 c;
    if (y > deep) { vec2 f = p + q * (deep / -d.y); float r = length(f), n = texture2D(uNo, f * .8 + uT * .06).g; c = mix(vec3(.42, .24, .10), vec3(1., .80, .48), st(.42, n + (.5 - r))); c = mix(c, vec3(1.15, 1.05, .82), st(.60, n + (.34 - r))); }
    else { vec2 h = p + q * t; float an = atan(h.y, h.x) / 6.2832 + .5, n = texture2D(uNo, vec2(an * 5., y * 1.3)).g, k = y / deep; float col = step(.34, y) * step(y, .62) > 0. ? an * 18. + uT * .35 : an * 12.; vec2 e = abs(fract(vec2(col, y * 4.2)) - .5); float seam = max(st(.44, e.x), st(.43, e.y));
      vec3 m = mix(vec3(.13, .155, .165), vec3(.22, .255, .265), st(.5, n)); m = mix(m, vec3(.05, .06, .065), seam); c = m * (.55 + .5 * k) + vec3(1., .66, .32) * st(.52, n * .55 + k * .55) * (.10 + .55 * k * k) * uOn;
      float lamp = step(abs(y - .17), .022) * step(abs(fract(an * 12.) - .5), .17); c = mix(c, vec3(1., .84, .56), lamp * uOn); for (int i = 0; i < 3; i++) { float u = fract(uT * .55 + float(i) / 3.), at = deep * (1. - u); c += vec3(1., .78, .46) * st(-.02 - .02 * u, -abs(y - at)) * .75 * uOn * smoothstep(0., .2, u); } }
    c = mix(c, vec3(.03), .5 * st(.965, length(p) / .655)); gl_FragColor = vec4(paper(c), 1.);`, .024, 1, false);
  /* WHAT STANDS ON IT. Nothing with an outline: a field you know by what it carries. Three open bells one inside
     another, widening the way the dots go, each drawn only as fine upright threads with light running up them,
     and (on the middle one) broken hoops with teeth that climb, turn against each other, and come apart. All of
     it dies away toward its own edges, so no side of a cylinder is ever seen. */
  const bell = (r0, r1, h, bow) => { const p = []; for (let i = 0; i <= 14; i++) { const t = i / 14; p.push([r0 + (r1 - r0) * Math.pow(t, bow) - .10 * Math.sin(t * PI), t * h]); } return lathe(p, 96); }, soft_ = 'float an = vU.x, y = vU.y, face = abs(dot(normalize(vN), normalize((cameraPosition - vP) * vec3(1., 0., 1.)))), side = smoothstep(.10, .62, face), die = pow(1. - y, .95) * smoothstep(0., .03, y), k = 0.; vec3 col = mix(vec3(1., .82, .54), vec3(.86, .93, .92), smoothstep(.05, .7, y));';
  const threads = (n, sp, w, a) => `{ float g = an * ${n}. + ${sp.toFixed(3)} * uT + y * ${(sp * 9).toFixed(2)}, id = floor(g), r1 = hsh(vec2(id, ${n}.)), r2 = hsh(vec2(id, 7.)), x = abs(fract(g) - .5), top = .25 + .75 * r2; float run = fract(y * (1.1 + r1) - uT * (.35 + .5 * r1) + r2 * 9.); float ln = st(-${w.toFixed(3)}, -x) * step(.38, r1) * (1. - smoothstep(top * .6, top, y)); k += ln * (.10 + .9 * smoothstep(.72, 1., run)) * ${a.toFixed(2)}; }`;
  const field = new THREE.Group(); G.add(field); const cones = [
    glow(bell(.40, .60, 1.05, 1.6), soft_ + threads(26, .10, .045, .55) + 'gl_FragColor = vec4(col * min(k * 1.9, 1.3) * side * die * uOn, 1.);', .03, 10),
    glow(bell(.62, 1.02, .95, 1.9), soft_ + `for (int i = 0; i < 4; i++) { float fi = float(i), u = fract(uT * .17 + fi / 4.), at = u * .95, d = y - at, dir = mod(fi, 2.) * 2. - 1., g = an + dir * uT * (.05 + .02 * fi), n = texture2D(uNo, vec2(g * 3., fi * .37)).g; float cut = step(.18, fract(g * (3. + fi))) * step(u * .75, n + .18), tick = step(.5, fract(g * 72.)); float line = st(-.0075, -abs(d)) + st(-.013, -abs(d - .030)) * tick * .55 + st(-.004, -abs(d + .022)) * .5; k += line * cut * (1. - u) * (1. - u) * .95; }` + threads(44, -.06, .03, .40) + 'gl_FragColor = vec4(col * min(k * 1.9, 1.3) * side * die * uOn, 1.);', .05, 10),
    glow(bell(.80, 1.30, .62, 2.2), soft_ + 'float n = texture2D(uNo, vec2(an * 4. + uT * .03, y * .7 - uT * .16)).g; k = st(.60, n + (1. - y) * .10) * .13 * (1. - y);' + threads(60, .04, .025, .22) + 'gl_FragColor = vec4(col * min(k * 1.9, 1.3) * side * die * uOn, 1.);', .055, 10)]; for (const c of cones) { field.add(c); c.layers.set(1); }

  const S = { up: 0, want: 0, t: 0, spin: 0, hush: 0, q: 0, rush: 1, tb: 0 };
  const api = { G, core: new THREE.Vector3(at.x, at.y + .06, at.z), at, lamp: { at: [at.x, .55, at.z + .1], r: 2.3, c: [.92, .80, .60], k: 0, gen: 1 },
    get up() { return S.up; }, get gone() { return !S.want && S.up <= 0; }, open(v) { S.want = v ? 1 : 0; }, nameAt() {},
    /** somebody is coming up through it: what stands on it dies down and the shaft stays open (and if it was still opening, it hurries) */
    lift() { S.want = 1; S.hush = 1; S.rush = 2.4; },
    step(dt) {
      S.t += dt; S.up = clamp(S.up + (S.want ? dt / 3.0 * S.rush : -dt / 2.1)); const u = S.up; G.visible = u > 0; if (!G.visible) { api.lamp.k = 0; return; } S.q += (S.hush - S.q) * (1 - Math.exp(-5 * dt)); if (u > .15) S.tb += dt * (S.want ? 1 : 0); 
      const rise = span(u, .38, .66), iris = span(u, .60, .88), live = span(u, .74, 1), flick = .93 + .07 * Math.sin(S.t * 23) * Math.sin(S.t * 7.7); K.uOn.value = Math.max(live, .7 * iris) * flick; line.opacity = .3 * rise; S.spin += ((S.want ? .35 + .65 * live : 1.6 * u) - S.spin) * (1 - Math.exp(-4 * dt));
      const crack = span(u, 0, .15), burst = crack * (1 - span(u, .30, .62)); CR.uReach.value = .15 + 1.95 * crack; CR.uGlow.value = clamp(burst * 1.15 + .14 * live); pit.material.uniforms.uA.value = 1; HOT.value = burst; pit.visible = u > .13; cracks.position.y = u < .16 ? .0095 : .003; cracks.material.uniforms.uA.value = u < .19 ? 1 : 0;
      for (const s of slabs) { const p = span(u, s.d, s.d + .30), e = Math.sin(p * PI), r0 = Math.hypot(s.x, s.z), r = r0 + (s.far - r0) * p, c = Math.cos(s.a) * p + (1 - p) * (s.x / (r0 || 1)), q = Math.sin(s.a) * p + (1 - p) * (s.z / (r0 || 1)), n = Math.hypot(c, q) || 1, jolt = Math.sin(S.t * 61 + s.a * 9) * .006 * span(u, .06, .14) * (1 - p); s.g.visible = u > .13; s.g.position.set(c / n * r, .007 - SLAB + jolt + e * s.up + p * (SLAB * .7 + .10 * Math.sin(s.lean)), q / n * r); s.g.quaternion.setFromAxisAngle(s.ax, -(s.lean * p + e * .42)); gq.setFromAxisAngle(gv.set(0, 1, 0), s.yaw * p); s.g.quaternion.premultiply(gq); }
      { const t = S.tb; grit.visible = t > 0 && t < 1.5; if (grit.visible) for (let i = 0; i < GN; i++) { const a = rn(i + 60) * TAU, v = .5 + 1.3 * rn(i + 70), y = (1.6 + 2.2 * rn(i + 80)) * t - 4.9 * t * t, r = .35 + .5 * rn(i + 90) + v * t; gm.compose(gv.set(Math.cos(a) * r, Math.max(.01, y), Math.sin(a) * r), gq.setFromAxisAngle(gs.set(rn(i), 1, rn(i + 1)).normalize(), t * 9), gs.setScalar((.012 + .026 * rn(i + 5)) * clamp((1.5 - t) * 3))); grit.setMatrixAt(i, gm); } grit.instanceMatrix.needsUpdate = true; }
      base.position.y = (1 - rise) * -.16; run.position.y = (1 - span(u, .46, .74)) * -.18; base.visible = run.visible = rise > 0; run.rotation.y -= dt * .7 * S.spin; blades.forEach((b, i) => { b.rotation.y = .10 + 1.80 * iris; b.visible = rise > 0; b.parent.position.y = .028 + i * .0012 - (1 - rise) * .16; });
      const stand = live * (1 - S.q); well.visible = iris > .02; well.scale.setScalar(.2 + .8 * iris); field.visible = stand > .01; field.scale.set(1, Math.max(.01, stand), 1); for (const m of mats) m.uniforms.uCore.value.set(at.x, .16, at.z); api.lamp.k = Math.max(live, burst * .8) * flick;
    },
    dispose() { G.removeFromParent(); G.traverse(o => o.geometry?.dispose()); for (const m of [...mats, line, well.material, ...cones.map(c => c.material), pit.material, cracks.material]) m.dispose(); crackT.dispose(); grit.dispose(); },
  };
  return api;
}
