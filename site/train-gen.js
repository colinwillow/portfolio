// THE GENERATOR. It stands on the platform before anybody has come: a collar let into the floor, a gear
// and a turbine turning in it, three rings hung one inside the other round a burning core, and four
// jointed arms that hold up the name. On Enter the rings spin down, drop flat and stack on the collar, the
// arms fold over them and the whole of it goes down into the ground (Cyanide's hive opens the same way).
// Smoked glass with a drawn edge, over dark metal: you see the works, and the station through them.
import * as THREE from '../vendor/three.module.min.js';
import { U, COMMON } from './ink.js?v=66f95e0c';

const PI = Math.PI, TAU = PI * 2, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), span = (f, a, b) => ease(clamp((f - a) / (b - a)));
const back = t => { const q = 1.4, u = t - 1; return 1 + (q + 1) * u * u * u + q * u * u; };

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
  const G = new THREE.Group(); G.position.copy(at); scene.add(G); const glass = mat(0), metal = mat(1), light = mat(2), mats = [glass, metal, light], line = new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: .34, depthWrite: false });
  const add = (parent, m, list, lines) => { const g = join(list), o = new THREE.Mesh(g, m); o.renderOrder = m === glass ? 8 : 0; o.frustumCulled = false; parent.add(o); if (lines) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(g, lines === true ? 28 : lines), line); e.renderOrder = 9; e.frustumCulled = false; e.layers.set(1); o.add(e); } return o; };
  const node = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; };

  // the collar in the floor, its bolts, the dark well, and what feeds it
  const base = node(G);
  add(base, metal, [lathe([[.60, .0], [.60, .05], [.985, .05], [1.02, .02], [1.02, 0]], 80), lathe([[0, .012], [.62, .012]], 48), ...round(24, a => rod(.013, .078, 6).translate(Math.cos(a) * .955, 0, Math.sin(a) * .955))]);
  add(base, glass, round(8, a => arc(.885, .995, .085, a + .045, a + TAU / 8 - .045).translate(0, .035, 0)), true);
  add(base, light, round(8, a => arc(.862, .872, .012, a + .08, a + TAU / 8 - .08, .002).translate(0, .052, 0)));
  add(base, metal, round(4, a => { const c = Math.cos(a), s = Math.sin(a), t = [-s, c]; return hose([[c * .97, .06, s * .97], [c * 1.10 + t[0] * .05, .12, s * 1.10 + t[1] * .05], [c * 1.22 + t[0] * .2, .035, s * 1.22 + t[1] * .2], [c * 1.20 + t[0] * .42, .03, s * 1.20 + t[1] * .42], [c * .98 + t[0] * .5, .05, s * .98 + t[1] * .5]], .024); }, PI / 4));
  // the great gear, and the broken ring running the other way over it
  const cog = node(G, 0, .118, 0); add(cog, metal, [gear(.845, 44, .04, .05, .70)]); add(cog, light, round(11, a => arc(.735, .765, .008, a, a + .16, .002).translate(0, .05, 0)));
  const run = node(G, 0, .20, 0); add(run, glass, round(5, (a, i) => arc(.54, .685, .06 + (i & 1) * .03, a, a + TAU / 5 - .22)), true); add(run, metal, round(5, (a, i) => arc(.60, .63, .125, a + .12, a + TAU / 5 - .34)));
  // the turbine
  const fan = node(G, 0, .10, 0); add(fan, metal, [lathe([[0, .10], [.10, .10], [.17, .06], [.19, .0]], 40), lathe([[.50, .035], [.525, .035], [.525, .0], [.50, 0], [.50, .035]], 64), ...round(16, a => { const g = box(.36, .012, .105, .004).translate(.335, 0, 0); g.rotateX(.62); g.translate(0, .045, 0); return g.rotateY(a); })]);
  // the drum the core stands on: it telescopes
  const drum = node(G, 0, .12, 0), neck = node(drum, 0, .16, 0), cup = node(neck, 0, .17, 0);
  add(drum, glass, [lathe([[.235, 0], [.235, .13], [.21, .155], [.17, .16]], 40)], true); add(drum, metal, [lathe([[.19, 0], [.19, .15]], 32), ...round(10, a => box(.03, .12, .02, .004).translate(0, .01, .243).rotateY(a))]);
  add(neck, metal, [lathe([[.12, -.12], [.12, .16]], 32), ...[0, 1, 2, 3, 4].map(i => new THREE.TorusGeometry(.128, .011, 8, 40).rotateX(PI / 2).translate(0, .015 + i * .033, 0))]); add(neck, light, [0, 1, 2, 3].map(i => new THREE.TorusGeometry(.124, .007, 6, 40).rotateX(PI / 2).translate(0, .031 + i * .033, 0)));
  add(cup, glass, [lathe([[.09, -.02], [.17, .03], [.205, .10], [.195, .105], [.16, .05], [.09, .01]], 40)], true); const heart = node(cup, 0, .17, 0); add(heart, light, [new THREE.IcosahedronGeometry(.082, 1)]); add(heart, metal, round(3, a => arc(.118, .134, .012, a, a + 1.5, .003)), false);
  // three rings, one inside the other, each on the axis of the one around it
  const C = new THREE.Vector3(0, .72, 0), rings = [.54, .43, .325].map((r, i) => { const hang = node(G, C.x, C.y, C.z), spin = node(hang), w = .072 - i * .010;
    add(spin, glass, round(3 + i, a => { const g = arc(r - .030, r, w, a, a + TAU / (3 + i) - .07 / r * .5, .005); return g.translate(0, -w / 2, 0); }), true); add(spin, light, [new THREE.TorusGeometry(r - .036, .0045, 6, 90).rotateX(PI / 2)]);
    add(spin, metal, round(3 + i, a => box(.05, w + .02, .052, .006).translate(0, -w / 2 - .01, r - .012).rotateY(-a - PI / 2 - .02)));
    return { r, hang, spin, v: [1.15, -1.75, 2.5][i], tilt: [[.42, 0, .30], [-.75, 0, .55], [1.1, 0, -.4]][i], a: i * 2, y: .36 - i * .05 }; });
  // the arms: a hinge on the collar, two struts, a claw, and the lamp in it that carries the name
  const arms = [[-.62, .62], [.62, .62], [-.40, -.90], [.40, -.90]].map(([x, z], i) => { const a = Math.atan2(x, z), turn = node(G, Math.sin(a) * .80, .09, Math.cos(a) * .80); turn.rotation.y = a; const lo = node(turn), hi = node(lo, 0, .54, 0), claw = node(hi, 0, .50, 0);
    add(turn, metal, [box(.17, .06, .15).translate(0, -.03, 0), new THREE.CylinderGeometry(.045, .045, .15, 18).rotateZ(PI / 2).translate(0, .045, 0)]);
    add(lo, glass, [-1, 1].map(s => box(.024, .50, .085, .006).translate(s * .042, .03, 0)), true); add(lo, metal, [rod(.018, .30).translate(0, .06, .0), rod(.011, .52).translate(0, .02, 0), new THREE.CylinderGeometry(.040, .040, .115, 18).rotateZ(PI / 2).translate(0, .54, 0)]); add(lo, light, [box(.012, .22, .008, .002).translate(.056, .16, .0), box(.012, .22, .008, .002).translate(-.056, .16, 0)]);
    add(hi, glass, [box(.05, .42, .06, .008).translate(0, .03, 0)], true); add(hi, metal, [rod(.012, .48).translate(0, .02, .044), new THREE.CylinderGeometry(.030, .030, .085, 16).rotateZ(PI / 2).translate(0, .50, 0)]);
    add(claw, metal, [rod(.024, .05), ...round(3, b => { const g = box(.016, .10, .026, .003); g.rotateX(-.30); return g.translate(0, .035, .036).rotateY(b); })]); add(claw, light, [new THREE.SphereGeometry(.020, 16, 10).translate(0, .072, 0)]);
    return { lo, hi, claw, i, front: z > 0 }; });
  // the light it throws up: a fan from the core, a thread from each claw to the name
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.62, .06, 1, 40, 1, true).translate(0, .5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...U, ...K }, vertexShader: 'varying float vY; varying vec3 vP, vN; void main(){ vY = position.y; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * vec3(normal.x, 0., normal.z)); gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: COMMON + 'uniform float uOn; varying float vY; varying vec3 vP, vN; void main(){ if (vP.y < uClip) discard; float n = texture2D(uNo, vec2(vP.x * .8 + uT * .03, vP.y * .5 - uT * .16)).g, f = abs(dot(vN, normalize((cameraPosition - vP) * vec3(1., 0., 1.)))); float k = st(.30, f + (n - .5) * .5) * .5 + st(.62, f + (n - .5) * .5) * .5; gl_FragColor = vec4(vec3(1., .86, .62) * k * pow(1. - vY, 1.4) * .16 * uOn, 1.); }' })); beam.renderOrder = 10; beam.frustumCulled = false; beam.layers.set(1); G.add(beam);
  const threads = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 2 * 3), 3)), new THREE.LineBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); threads.renderOrder = 10; threads.frustumCulled = false; threads.layers.set(1); G.add(threads);

  const S = { up: 0, want: 0, t: 0, spin: 0, name: { y: 1.62, w: .66 } }, q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  const api = { G, core: new THREE.Vector3(at.x, at.y + C.y, at.z), at, lamp: { at: [at.x, .75, at.z + .25], r: 2.5, c: [.92, .80, .60], k: 0, gen: 1 },
    get up() { return S.up; }, get gone() { return !S.want && S.up <= 0; }, open(v) { S.want = v ? 1 : 0; }, nameAt(y, w) { S.name.y = y; S.name.w = w; },
    step(dt) {
      S.t += dt; S.up = clamp(S.up + (S.want ? dt / 2.1 : -dt / 1.05)); const u = S.up, rise = span(u, 0, .30), arm = span(u, .22, .72), lift = span(u, .40, .85), live = span(u, .62, 1); G.visible = u > 0; if (!G.visible) { api.lamp.k = 0; return; }
      const flick = .92 + .08 * Math.sin(S.t * 23) * Math.sin(S.t * 7.7); K.uOn.value = live * flick; line.opacity = .36 * clamp(u * 4); S.spin = S.spin + ((.25 + .75 * live) * (S.want ? 1 : clamp(u * 1.6 - .4)) - S.spin) * (1 - Math.exp(-3 * dt));
      const sink = (1 - rise) * -.62; base.position.y = (1 - span(u, 0, .16)) * -.16; cog.position.y = .118 + sink * .8; run.position.y = .20 + sink * .9; fan.position.y = .16 + sink; drum.position.y = .18 + sink; neck.position.y = .02 + .15 * lift; cup.position.y = .02 + .17 * lift + .012 * Math.sin(S.t * 2.1) * live; heart.scale.setScalar(.35 + .65 * back(Math.max(.001, live))); heart.rotation.set(S.t * .7, S.t * 1.1, 0);
      cog.rotation.y += dt * .55 * S.spin; run.rotation.y -= dt * .85 * S.spin; fan.rotation.y += dt * 5.5 * S.spin;
      for (const R of rings) { const f = span(u, .34, .80); R.a += R.v * dt * S.spin; e.set(R.tilt[0] + R.a * .35, 0, R.tilt[2] + Math.sin(S.t * .6 + R.r * 9) * .15); q1.setFromEuler(e); q0.identity(); R.hang.quaternion.slerpQuaternions(q0, q1, f); R.spin.rotation.y = R.a; R.hang.position.y = (R.y + sink * 1.0) * (1 - f) + (C.y + .02 * Math.sin(S.t * 1.3)) * f; }
      for (const A of arms) { const d = clamp(arm * 1.18 - A.i * .06), k = back(Math.max(.001, d)), sway = .02 * Math.sin(S.t * 1.1 + A.i * 1.7) * live; A.lo.parent.position.y = .09 + sink * .5; A.lo.rotation.x = -1.50 * (1 - k) + (.40 + sway) * k; A.hi.rotation.x = 2.86 * (1 - k) + (-.62 - sway * 1.5) * k; A.claw.rotation.x = .30 * k; }
      G.updateMatrixWorld(true); api.core.setFromMatrixPosition(heart.matrixWorld); for (const m of mats) m.uniforms.uCore.value.copy(api.core); beam.position.y = api.core.y - at.y; beam.scale.set(1, Math.max(.01, 1.25 * live), 1); api.lamp.k = live * flick;
      const P = threads.geometry.attributes.position; for (const A of arms) { v.set(0, .075, 0).applyMatrix4(A.claw.matrixWorld).sub(at); P.setXYZ(A.i * 2, v.x, v.y, v.z); const s = Math.sign(v.x), n = S.name; P.setXYZ(A.i * 2 + 1, s * n.w * (A.front ? 1 : .72), n.y - (A.front ? .10 : -.02), 0); } P.needsUpdate = true; threads.material.opacity = .5 * live * flick;
    },
    dispose() { G.removeFromParent(); G.traverse(o => { o.geometry?.dispose(); }); mats.forEach(m => m.dispose()); line.dispose(); beam.material.dispose(); threads.material.dispose(); },
  };
  return api;
}
