// THE TRAIN: the Characters stage. One long train that never stops; every game is a car,
// and its characters live in it. Pick a game and the camera runs along the train to its car,
// the car's side unfolds (each panel folds in half, swings up over the roof, and the lower
// row drops to make a deck), and the lamps of that car come up. Tap someone and they step out onto the deck; tap
// them again and they react; drag to spin them.
//
// THE LOOK is Silent Night Shift's ink (ink.js): two torn tones, drawn lines, lamps as pools, in a
// station under the ground with water on the platform (train-look.js). A car's only colour is its
// accent, and the characters carry the rest.
//
// It keeps the old line-up's interface (createLineup's api) so the page drives it the same way.
//
// For a phone:
//   * only the car you are at and its neighbour are loaded; three at most stay in memory;
//   * people in closed cars are neither animated nor drawn, nor are bays out of the picture;
//   * no post-processing, no shadow maps: the light is in the bake, and the resolution drops
//     by itself if frames run long.
import * as THREE from '../vendor/three.module.min.js';
import { loadCharacter, skinnedBounds, pickClip, play, prefetchGLB } from './rig.js?v=ae1a2db0';
import { CARS, IN } from './train-cars.js?v=b9ed791e';
import { snd } from './sound.js?v=398c62fc';
import { generator } from './train-gen.js?v=ffe79a6d';
import { visitor } from './train-visit.js?v=6cda63c7';
import { TALKERS, converse, jaw } from './talk.js?v=f72e69d4';
import { paint, lamps, U, COMMON } from './ink.js?v=66f95e0c';
import { fleet, mesh, station, cones, mirror, material, panelMaterial, rawC } from './train-look.js?v=ecf32aef';

export const TRAIN = { fov: 32, gap: 1.5, speed: 10, tex: 512, par: 3, keep: 3, high: [7.0, 6.1], look: 1.28, panel: 1.3, glass: 0.5 };
const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = t => t * t * (3 - 2 * t), back = t => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;
const abs = u => new URL('../' + u, import.meta.url).href;

function shrink(model) {                      // textures down to what the camera can see, before they reach the GPU
  const done = new Set();
  model.traverse(o => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) {
    const t = m[k]; if (!t || done.has(t) || !t.image) continue; done.add(t);
    const im = t.image, w = im.width || 0, h = im.height || 0, q = TRAIN.tex / Math.max(w, h); if (q >= 1) continue;
    const c = document.createElement('canvas'); c.width = Math.round(w * q); c.height = Math.round(h * q); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close?.(); t.image = c; t.needsUpdate = true;
  } });
}
/* THE MACHINES TAKE THEMSELVES APART. A robot is one mesh with no skeleton, so its triangles are
   grouped into chunks (by a coarse grid) and each chunk gets a centre and a random number: `uAsm`
   from 0 to 1 flies every chunk in from around it and turns it home. */
function chunky(model, size) {
  const u = { value: 0 };
  model.traverse(o => {
    if (!o.isMesh) return; if (o.geometry.index) o.geometry = o.geometry.toNonIndexed(); const g = o.geometry, P = g.attributes.position, n = P.count, cell = size / 5.5, ids = new Map(), of = new Int32Array(n / 3), sum = [];
    for (let i = 0; i < n; i += 3) { const c = [0, 0, 0]; for (let j = 0; j < 3; j++) { c[0] += P.getX(i + j) / 3; c[1] += P.getY(i + j) / 3; c[2] += P.getZ(i + j) / 3; }
      const key = c.map(v => Math.round(v / cell)).join(); if (!ids.has(key)) { ids.set(key, ids.size); sum.push([0, 0, 0, 0]); } const k = ids.get(key); of[i / 3] = k; for (let a = 0; a < 3; a++) sum[k][a] += c[a]; sum[k][3]++; }
    const C = new Float32Array(n * 3), R = new Float32Array(n * 3), rand = sum.map(() => [Math.random(), Math.random(), Math.random()]);
    for (let i = 0; i < n; i++) { const k = of[i / 3 | 0]; for (let a = 0; a < 3; a++) { C[i * 3 + a] = sum[k][a] / sum[k][3]; R[i * 3 + a] = rand[k][a]; } }
    g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R, 3));
  });
  return u;
}

// ---- the outside of a car: graphite, a few drawn lines, and its name, across every folding panel --------
const TAGS = new Map(), tagOf = key => { if (!TAGS.has(key)) TAGS.set(key, new Promise(k => { const i = new Image(); i.onload = () => k(i); i.onerror = () => k(null); i.src = abs(`site/tags/${key}.webp?v=1`); })); return TAGS.get(key); };   // the game's own title, repainted (tools/train/tags.py)
function livery(car) {
  const c = document.createElement('canvas'), W = c.width = 2048, H = c.height = Math.round(2048 * IN.high / car.L), g = c.getContext('2d'), x = new THREE.CanvasTexture(c); x.colorSpace = THREE.NoColorSpace; x.anisotropy = 4;
  g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 1.5; for (const [at, s] of [[W * 0.93, 1], [W * 0.07, -1]]) for (let i = 0; i < 22; i++) { const q = H * (0.12 + i * 0.075); g.save(); g.translate(at, H * 0.5); g.rotate(i * 0.075 * s); g.strokeRect(-q / 2, -q / 2, q, q); g.restore(); }   // the site's turning squares
  g.fillStyle = car.acc; g.fillRect(0, H * 0.885, W, H * 0.009); g.font = `500 ${H * 0.045}px "JetBrains Mono", ui-monospace, monospace`; g.textAlign = 'center'; g.fillStyle = 'rgba(238,236,232,.5)'; for (const f of [0.17, 0.83]) g.fillText(`CAR ${String(CARS.indexOf(car) + 1).padStart(2, '0')}`, W * f, H * 0.955);
  tagOf(car.key).then(i => { if (!i) return; const h = Math.min(H * 0.92, W * 0.62 * i.height / i.width), w = h * i.width / i.height; g.drawImage(i, (W - w) / 2, H * 0.44 - h / 2, w, h); x.needsUpdate = true; });
  return x;
}

/* A MACHINE ARRIVES AS HUNDREDS OF LOOSE PARTS: poured together, one piece per paint, so it is drawn in one go */
function pour(model) {
  model.updateMatrixWorld(true); const loose = [], v = V();                       // (a part that hangs on a bone is set where the bone holds it, or it would be left out)
  model.traverse(o => { if (o.isSkinnedMesh) loose.push(o); });
  if (loose.length) for (const o of loose) { const g = o.geometry.clone(), P = g.attributes.position, a = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { o.getVertexPosition(i, v); v.toArray(a, i * 3); } g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('normal'); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); g.computeVertexNormals(); const m = new THREE.Mesh(g, o.material); m.matrixAutoUpdate = false; m.matrix.copy(o.matrix); o.parent.add(m); o.removeFromParent(); }
  model.updateMatrixWorld(true); const inv = model.matrixWorld.clone().invert(), by = new Map();
  model.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); });
  if ([...by.values()].every(l => l.length < 2)) return;
  const made = [...by].map(([mat, l]) => { const G = l.map(o => { const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld)); if (!g.attributes.normal) g.computeVertexNormals(); return g; }), total = G.reduce((t, g) => t + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const [n, z] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(total * z); let at = 0; for (const g of G) { const q = g.attributes[n], c = g.attributes.position.count; if (q) for (let i = 0; i < c; i++) for (let k = 0; k < z; k++) a[at + i * z + k] = q.getComponent(i, k); at += c * z; } out.setAttribute(n, new THREE.BufferAttribute(a, z)); }
    l.forEach(o => o.geometry.dispose()); return new THREE.Mesh(out, mat); });
  model.clear(); made.forEach(m => model.add(m));
}

export function createTrain(host, assets, { onPick = () => {}, onCar = () => {}, colin = null } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'lineup train off'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.className = 'train-ui off'; document.body.appendChild(ui);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, stencil: true });
  let dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(TRAIN.fov, 1, 0.12, 140); scene.add(camera);
  camera.layers.enable(1);                      // (1 = what the wet floor does not show: ink, shadows, the floor itself)
  const bySlug = new Map(assets.map(a => [a.slug, a]));
  const lensM = new THREE.Matrix4(), S = { gen: null, dark: null, home: null, on: false, paused: false, dead: false, ground: 0, below: 14, restH: 0, exitUntil: 0, car: -1, sel: null, x: 0, wantX: 0, fling: 0, drag: null, roll: 0, t: 0, fly: null, cam: null, k: 1, spin: 0 };

  // ---- the cars ----
  const cars = []; let at = 0;
  for (const def of CARS) {
    const cast = def.cast.filter(c => bySlug.has(c.slug)); if (!cast.length) continue;
    const car = { def, i: cars.length, x0: at, L: def.L, g: new THREE.Group(), body: new THREE.Group(), open: 0, from: 0.5, want: 0, built: false, load: 0, seen: 0, near: 0, halos: null, fires: null };
    car.g.position.x = at; car.g.add(car.body); scene.add(car.g);
    car.cast = cast.map(c => ({ c: bySlug.get(c.slug), p: c, car, x: c.x, z: c.z, y: c.y || 0, yaw: c.yaw || 0, h: new THREE.Group(), out: 0, wantOut: 0, spin: 0, turn: 0, sq: 0, sv: 0, pop: 0, ready: false, act: 3 + Math.random() * 9, busy: 0, asm: null }));
    cars.push(car); at += def.L + TRAIN.gap;
  }
  const trainEnd = at - TRAIN.gap;
  /* HOME: the empty platform before the train. Colin (a canvas of his own, over this one) stands on it under
     a lamp; the ring he has behind him is thrown on the tunnel wall; both lie in the wet floor. */
  const HOME = { x: -14.5, z: 4.6, pitch: 0.165 }, ring = (() => { const c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uTex: { value: t }, uK: { value: 0 } }, vertexShader: 'varying vec2 vV; varying vec3 vP; void main(){ vV = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: COMMON + `uniform sampler2D uTex; uniform float uK; varying vec2 vV; varying vec3 vP; void main(){ if (vP.y < uClip) discard; vec3 c = max(texture2D(uTex, vV).rgb - .075, 0.) * 1.1; float l = dot(c, vec3(.35, .45, .2)), n = texture2D(uNo, vP.xy * .21).g; vec3 q = mix(vec3(l) * vec3(1.06, 1.03, .92), c, .20);
        q *= .55 + .75 * smoothstep(.34, .60, n); q *= 1. - .55 * smoothstep(.55, 1., abs(vV.x - .5) * 2.); q = min(q * 1.25, vec3(.66)); gl_FragColor = vec4(q * uK * .74, 1.); }` })); m.frustumCulled = false; m.renderOrder = 5; camera.add(m); return { c, g, t, m }; })();
  const me = (() => { const c = document.createElement('canvas'), g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, uniforms: { uTex: { value: t } }, vertexShader: 'varying vec2 vV; void main(){ vV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D uTex; varying vec2 vV; void main(){ vec4 c = texture2D(uTex, vV); if (c.a < .3) discard; gl_FragColor = vec4(c.rgb / c.a * .9, 1.); }' })); m.layers.set(2); m.visible = false; m.frustumCulled = false; scene.add(m); return { c, g, t, m, n: 0 }; })();
  const carAt = x => { let b = 0; cars.forEach((c, i) => { if (x > c.x0 - TRAIN.gap / 2) b = i; }); return b; };

  // ---- the lamps: dark first, then one bright place in every car, a warm one or two beside it, and a post between the cars ----
  const LAMPS = [], posts = [], TUBE = [0.98, 1.02, 0.90], AMBER = [1.10, 0.78, 0.44], WHITE = [1.10, 1.03, 0.86];
  for (const c of cars) { const q = c.def.piece, n = Math.round(c.L / IN.bay), k = rawC(c.def.acc), i0 = clamp(Math.round((c.def.stop ?? q.x) / IN.bay - 0.5), 0, n - 1);
    for (let i = 0; i < n; i++) { const d = Math.abs(i - i0), x = c.x0 + (i + 0.5) * IN.bay; if (d % 2) continue; LAMPS.push({ at: [x, 3.30, 0.75], r: d ? 3.25 : 3.95, c: d ? (d % 4 ? AMBER : TUBE) : WHITE, k: 1, hang: 1, air: d ? 0.8 : 1.15, sick: d === 4 }); }
    LAMPS.push({ at: [c.x0 + q.x + 1.3, 1.9, q.z + 0.5], r: 1.9, c: [k.x * 1.15 + 0.05, k.y * 1.15 + 0.05, k.z * 1.15 + 0.05], k: 1, acc: 1 }); posts.push(c.x0 - TRAIN.gap / 2); }
  LAMPS.push({ at: [HOME.x, 3.55, 3.3], r: 4.3, c: WHITE, k: 1, hang: 1, air: 1.2, on: .55 }, { at: [HOME.x - 5.2, 3.3, 1.2], r: 3.0, c: AMBER, k: 1, hang: 1, air: .8, sick: 1, on: 0 }, { at: [HOME.x + 5.4, 3.3, 1.2], r: 3.0, c: AMBER, k: 1, hang: 1, air: .8, on: 1.15 });
  posts.push(trainEnd + TRAIN.gap / 2); for (const x of posts) LAMPS.push({ at: [x, 2.72, 4.2], r: 2.9, c: AMBER, k: 1 });
  const hung = LAMPS.filter(l => l.hang), air = cones(scene, hung);

  // ---- the train itself: bays, doorways, bogies and wheels, each a fleet along the whole length ----
  const fleets = [], at4 = (x, y = 0, z = 0) => new THREE.Matrix4().makeTranslation(x, y, z);
  { const bays = [], ends = [], starts = [], bog = [], whl = [], seats = [];
    for (const c of cars) { const acc = c.def.acc, n = Math.round(c.L / IN.bay); for (let i = 0; i < n; i++) bays.push({ x: c.x0 + (i + 0.5) * IN.bay, w: 1.5, m: at4(c.x0 + i * IN.bay), acc });
      starts.push({ x: c.x0, w: 1, m: at4(c.x0), acc }); ends.push({ x: c.x0 + c.L, w: 1, m: at4(c.x0 + c.L), acc });
      for (const b of [2.0, c.L - 2.0]) { bog.push({ x: c.x0 + b, w: 2, m: at4(c.x0 + b), acc }); for (const e of [-0.95, 0.95]) for (const z of [1.42, -1.42]) whl.push({ x: c.x0 + b + e, w: 1, m: at4(c.x0 + b + e, -0.78, z), acc }); }
      const sit = def => def.sit && !def.y; for (const p of c.def.cast) if (sit(p)) seats.push({ x: c.x0 + p.x, w: 1, m: at4(c.x0 + p.x, 0, -1.03), acc }); }
    const add = (n, l, o) => fleet(scene, n, l, o).then(f => { if (!S.dead) fleets.push(f); return f; }).catch(e => console.warn('train', n, e));
    add('module', bays); add('portal', ends); add('portal', starts, { mirror: true }); add('bogie', bog, { low: true }); add('bench', seats); add('wheel', whl, { low: true });
    add('pendant', LAMPS.filter(l => l.hang).map(l => ({ x: l.at[0], w: 1, m: at4(l.at[0], l.at[1] + 0.70, l.at[2]), acc: '#ffffff' }))); add('pillar', posts.map(x => ({ x, w: 1, m: at4(x, 0, 4.7), acc: '#ffffff' })));
    for (const [x, sx] of [[0, 1], [trainEnd, -1]]) mesh('nose', '#eeece8').then(m => { m.position.x = x; m.scale.x = sx; scene.add(m); }).catch(() => {}); }

  const panelGeo = (() => { const r = 0.028, h = 0.5 - r, s = new THREE.Shape([[-0.5 + r, -h], [h, -h], [h, h], [-h, h]].map(p => new THREE.Vector2(...p))), g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelThickness: 0.25, bevelSize: r, bevelSegments: 2, steps: 1 }).translate(0, 0, -0.25), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv; for (let i = 0; i < P.count; i++) N.getZ(i) > 0.4 ? U.setXY(i, P.getX(i) + 0.5, P.getY(i) + 0.5) : U.setXY(i, -9, 0); return g; })();
  function build(car) {                        // the folding side and the centrepiece; built the first time you come near
    if (car.built) return; car.built = true; const q = car.def.piece;
    mesh(car.def.key, car.def.acc).then(m => { m.position.set(q.x, 0.005, q.z); m.scale.setScalar(q.s || 1); car.body.add(m); car.piece = m; }).catch(e => console.warn('train', car.def.key, e));
    if (car.def.key === 'silent-night-shift') for (const [n, x, y, d] of [['gear-a', -0.42, 2.42, 1], ['gear-b', 0.72, 1.80, -1.5], ['gear-c', 0.70, 2.585, 3]]) mesh(n, car.def.acc2).then(m => { m.position.set(q.x + x, y, q.z - 0.12 + (n === 'gear-c' ? 0.03 : 0)); m.userData.w = d; (car.gears ||= []).push(m); car.body.add(m); }).catch(() => {});
    const n = car.cols = Math.round(car.L / TRAIN.panel), w = car.L / n, rows = [1.36, 1.28, IN.high - 2.64], uv = [];
    const mat = panelMaterial(livery(car.def), car.def.acc);
    const g = panelGeo.clone(), pm = car.panels = new THREE.InstancedMesh(g, mat, n * 3); pm.frustumCulled = false;
    const y0 = [IN.high - rows[0], rows[2], 0]; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) uv.push(i / n, y0[r] / IN.high, 1 / n, rows[r] / IN.high);
    g.setAttribute('aUv', new THREE.InstancedBufferAttribute(new Float32Array(uv), 4)); car.pw = w; car.rows = rows; car.body.add(pm); fold(car, 0);
    if (car.def.sleigh) { const q = car.def.sleigh; loadCharacter(abs(q.glb)).then(({ model }) => { shrink(model); paint(model, { tall: q.len * 0.6, shadow: true, back: -1.86 }); const b = skinnedBounds(model), z = b.getSize(V()), k2 = q.len / Math.max(z.x, z.z); model.position.sub(b.getCenter(V())).setY(-b.min.y); const h = new THREE.Group(); h.add(model); h.scale.setScalar(k2); h.position.set(q.x, 0.04, q.z); h.rotation.y = q.yaw; car.body.add(h); }).catch(() => {}); }
  }
  /* THE FOLD. For each column: the middle panel folds up against the top one, the pair swings out and up
     past vertical to lie back over the roof, and the bottom panel drops outward to become the deck. */
  const mX = V(1, 0, 0), mY = V(), mZ = V(), mP = V(), mM = new THREE.Matrix4(), mS = V();
  function fold(car, o) {
    const zw = IN.depth + 0.36, n = car.cols, [ha, hb, hc] = car.rows, put = (i, y, z, a, h, up, th) => {   // hinge at y,z; `a` = angle from hanging straight down (0) or standing (up)
      const s = Math.sin(a), c = Math.cos(a), dy = up ? c : -c, dz = s; mY.set(0, up ? dy : -dy, up ? dz : -dz); mZ.crossVectors(mX, mY); mP.set(0, y + dy * h / 2, z + dz * h / 2);
      mM.makeBasis(mX, mY, mZ).scale(mS.set(car.pw - 0.025, h - 0.02, th)); return [mM, mP, y + dy * h, z + dz * h]; };
    for (let i = 0; i < n; i++) {
      const lag = Math.abs(i / (n - 1) - car.from) * 0.42, p = clamp((o * 1.42 - lag), 0, 1), x = (i + 0.5) * car.pw;
      const f = ease(clamp(p / 0.5, 0, 1)), sw = p < 0.18 ? 0 : back(clamp((p - 0.18) / 0.82, 0, 1)), dn = p < 0.05 ? 0 : back(clamp((p - 0.05) / 0.6, 0, 1));
      const a = sw * 3.72, A = put(i, IN.high, zw, a, ha, false, 0.07); A[0].setPosition(x, A[1].y, A[1].z); car.panels.setMatrixAt(i, A[0]);
      const ey = A[2], ez = A[3], off = 0.09 * f, B = put(i, ey - Math.sin(a) * off, ez + Math.cos(a) * off, a + f * 3.08, hb, false, 0.07); B[0].setPosition(x, B[1].y, B[1].z); car.panels.setMatrixAt(n + i, B[0]);
      const K = put(i, 0.0, zw, dn * 1.6, hc, true, 0.09); K[0].setPosition(x, K[1].y - dn * 0.04, K[1].z); car.panels.setMatrixAt(n * 2 + i, K[0]);
    }
    car.panels.instanceMatrix.needsUpdate = true;
  }

  // ---- the station round it ----
  const view = station(scene, -30, trainEnd + 30), glass = mirror(renderer, scene);
  const lq = new THREE.Quaternion(), le = new THREE.Euler(), lp = V(), ls = V(), lm = new THREE.Matrix4();
  // what is in the air: a few motes
  const dust = (() => { const n = 150, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 34; p[i * 3 + 1] = Math.random() * 12; p[i * 3 + 2] = -14 + Math.random() * 11.6; s[i] = 0.015 + Math.random() * 0.025; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 500 }, uX: { value: 0 }, uY: { value: 0 }, uCam: { value: 0 }, uC: { value: new THREE.Color('#c9c7c2') }, uA: { value: 0.4 } },
      vertexShader: 'attribute float aS; uniform float uPx, uX, uY, uCam; void main(){ vec3 p = position; p.x = mod(p.x + uX - uCam + sin(uY + p.y * 3.) * .4, 34.) - 17. + uCam; p.y = mod(p.y - uY, 12.) - 2.; if (p.z > -2.2 && p.z < 2.4 && p.y < 4.3) p.y = -40.; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = aS * uPx / -q.z; }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uC, uA * smoothstep(1., .5, d)); }' })); m.frustumCulled = false; m.fall = 0; scene.add(m); return m; })();

  // ---- the people ----
  const LOCO = /walk|run|jog|sprint|strafe|idle|calm|^sit$|s_sit|stance|coast|crouch|cover|ledge|hang|swim|climb|driv|rifle|cinema|fall|land|lay|death|die|hit_|damage|getup|get_up|turn|enter|exit|air|pistol|draw/i;
  const PARTY = /^(fist|no$|point|note|belly|laugh|greet|strut|give|swing|yawn|k_arg|k_point|k_ang|k_what|flip_open|attack$|t_wave|t_happy|wave|waving|happy|d_\w+|hiphop|samba|silly|cheer|proud|meditate|cartwheel|kickflip|talk|nod|greet|bow|roar|flex|e_look|eat|look|transform|moods|stomp|boom)/i;
  async function ride(s) {                     // bring one aboard
    const a = s.c, sit = s.p.sit;
    try {
      const extra = sit || s.p.do ? [...new Set([sit && 'sit', ...(s.p.do || [])])].filter(Boolean) : null, own = a.anim?.includes('extras');
      const ch = await loadCharacter(abs(a.glb), null, { anim: a.anim && abs(a.anim), borrow: a.borrow, arms: a.arms, retarget: a.retarget, extra: extra && !own ? { url: abs('models/assets/donors/extras.glb'), pick: extra } : null });
      if (S.dead || !s.car.load) return; shrink(ch.model); s.ch = ch; const still = !ch.clips.length;
      const find = n => ch.clips.find(c => c.name === n);
      s.idle = still ? null : pickClip(ch.clips, ...(s.p.idle ? [s.p.idle] : []), ...(a.prefer || []), 'idle'); s.stand = still ? null : pickClip(ch.clips, ...(a.prefer || []), 'idle');
      if (sit && find('sit')) s.idle = find('sit');
      s.walk = ch.clips.find(c => /^(walk|walk_fwd|walking|jog|e_walk|walk_fwd_neutral|standing_walk_forward)$/i.test(c.name)) || null;
      s.party = ch.clips.filter(c => PARTY.test(c.name) || s.p.do?.includes(c.name)); s.tricks = ch.clips.filter(c => !LOCO.test(c.name) && c.duration > 0.4 && c.duration < 9);
      if (s.stand) { play(ch.mixer, s.stand, { fade: 0 }); ch.mixer.update(0.01); ch.mixer.update(0.4); }
      const b = skinnedBounds(ch.model), tall = b.max.y - b.min.y || 1, big = Math.max(tall, (b.max.x - b.min.x) * 0.72), k = (a.h || 1.75) / (still ? big : tall); s.k = k; s.tall = tall * k;
      ch.model.scale.multiplyScalar(k); ch.model.position.multiplyScalar(k); ch.model.position.x -= (b.min.x + b.max.x) / 2 * k; ch.model.position.y -= b.min.y * k; ch.model.position.z -= (b.min.z + b.max.z) / 2 * k; s.floorY = ch.model.position.y;
      s.seat = 0; if (s.idle && s.idle !== s.stand) { play(ch.mixer, s.idle, { fade: 0 }); ch.mixer.update(0.01); ch.mixer.update(0.3); const q = skinnedBounds(ch.model); if (sit) { let hip = null; ch.model.traverse(o => { if (!hip && /Hips$/.test(o.name)) hip = o; }); const hy = hip ? hip.getWorldPosition(V()).y : 0.6; s.seat = Math.max(-q.min.y, IN.bench + 0.1 * s.tall / 1.75 - hy); } else s.seat = -q.min.y; }
      if (still) { pour(ch.model); s.asm = chunky(ch.model, tall); }
      s.ink = paint(ch.model, { tall: s.tall, shadow: true, back: -1.86, asm: s.asm && { u: s.asm, size: tall }, ink: 0.0075 + 0.0018 * Math.min(3, s.tall) });
      if (still) { ch.model.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); }
      ch.model.traverse(o => { if (o.isBone && !s.headB && /head$/i.test(o.name)) s.headB = o; });
      if (s.idle) { const act = ch.mixer.existingAction(s.idle) || play(ch.mixer, s.idle, { fade: 0 }); act.time = Math.random() * s.idle.duration; s.now = s.idle; }
      s.h.add(ch.model); const sh = s.sh = new THREE.Mesh(BLOB, BLOBM); sh.layers.set(1); sh.scale.setScalar(clamp((b.max.x - b.min.x) * k * 0.55, 0.25, 1.2)); s.car.body.add(sh); s.car.body.add(s.h); s.h.visible = false; s.pop = 0; s.ready = true;
    } catch (e) { console.warn('train', a.slug, e); }
  }
  const BLOB = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), BLOBM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(0,0,0,.72)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }); })();
  async function board(car) {
    build(car); if (car.load) return; car.load = 1; const mid = S.sel ? car.cast.find(s => s.c.slug === S.sel)?.x ?? car.L / 2 : clamp(S.wantX - car.x0, 0, car.L), q = [...car.cast].sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid)); let i = 0;
    await Promise.all(Array.from({ length: TRAIN.par }, async () => { while (i < q.length && car.load) await ride(q[i++]); })); if (car.load) car.load = 2;
    for (const c of cars) { if (S.dead) return; if (!c.built) { build(c); c.g.visible = false; await new Promise(r => setTimeout(r, 250)); } }   // the rest of the train, a car at a time, so a ride down it is past painted cars
    const next = cars[car.i + 1]; if (next && car.i === S.car) { build(next); for (const s of next.cast.slice(0, 6)) prefetchGLB(abs(s.c.glb)).catch(() => {}); }
  }
  function leave(car) { if (!car.load) return; car.load = 0; for (const s of car.cast) { if (!s.ch) continue; s.ch.mixer.stopAllAction(); s.h.removeFromParent(); s.sh?.removeFromParent(); s.ch.model.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); } o.skeleton?.dispose?.(); } }); s.h.clear(); s.ch = null; s.ready = false; s.pop = 0; s.out = s.wantOut = 0; } }

  const find = slug => { for (const c of cars) for (const s of c.cast) if (s.c.slug === slug) return s; return null; };
  /* HOW LOW HE SITS: a borrowed clip turns the joints and never moves the hips, so somebody who sits
     down in one stays hanging at standing height. Such a clip is measured once and put on the ground. */
  function sink(s, c) {
    if (c.sink != null) return c.sink; c.sink = 0; if (c === s.idle || c === s.stand || c.tracks.some(t => /Hips\.position$/.test(t.name))) return 0;
    const m = s.ch.model, h = s.h, keep = []; m.traverse(o => { if (o.isBone) keep.push([o, o.position.clone(), o.quaternion.clone()]); }); const mx = new THREE.AnimationMixer(m), pr = h.parent, sc = h.scale.clone(), ps = h.position.clone(), ro = h.rotation.clone(); h.scale.setScalar(1); h.position.set(0, 0, 0); h.rotation.set(0, 0, 0); h.removeFromParent();
    mx.clipAction(c).play(); let lo = 9; for (const f of [0.35, 0.6]) { mx.setTime(c.duration * f); lo = Math.min(lo, skinnedBounds(m).min.y); } mx.stopAllAction(); mx.uncacheRoot(m); for (const [o, p, q] of keep) { o.position.copy(p); o.quaternion.copy(q); } h.scale.copy(sc); h.position.copy(ps); h.rotation.copy(ro); pr?.add(h); return c.sink = lo > 0.06 ? -lo : 0;
  }
  const panOf = s => clamp((s.car.x0 + s.h.position.x - camera.position.x) / 4, -.7, .7);
  const setClip = (s, c, o) => { if (!s.ch || !c || (s.now === c && !o?.once)) return; s.now = c; s.low = sink(s, c); play(s.ch.mixer, c, { fade: 0.28, ...o }); };
  function react(s, big) {                     // a poke: they squash and spring, and do one of their moves
    s.sv += big ? 5 : 3.4; if (s.asm) { s.asmGo = 0; for (let i = 0; i < 5; i++) snd.play(i & 1 ? 'clack' : 'servo', .2, .8 + i * .1, panOf(s), i * .22, .4); snd.play('latch', .3, .85, panOf(s), 1.45, .5); return; } const set = big && s.tricks.length ? s.tricks : s.party.length ? s.party : s.tricks; if (!set.length || s.busy > 0) return;
    const tr = set.findIndex(c => c.name === 'transform'); s.pick = ((s.pick ?? (tr >= 0 ? tr - 1 : Math.random() * set.length | 0)) + 1) % set.length; const c = set[s.pick]; if (S.sel === s.c.slug || big) { if (c.name === 'transform' || /\/cy_/.test(s.c.glb)) { for (let i = 0; i < 4; i++) snd.play('servo', .20, .7 + i * .12, panOf(s), i * .24, .4); snd.play('latch', .30, .8, panOf(s), Math.min(c.duration * .7, 1.3), .5); } else snd.play('whoosh', .16, .9, panOf(s), .1, .3); } setClip(s, c, { once: true }); s.busy = Math.min(c.duration, 6);
  }
  function person(s, dt, live) {
    if (!s.ready) return; const vis = live; s.h.visible = s.sh.visible = vis; if (!vis) return;
    s.pop = Math.min(1, s.pop + dt / 0.55); const p = back(s.pop);
    if (s.asm) { s.asmGo = Math.min(1, (s.asmGo ?? 0) + dt / 1.7); s.asm.value = s.asmGo; }
    // stepping out onto the deck, and back
    const o0 = s.out; s.out = clamp(s.out + Math.sign(s.wantOut - s.out) * dt / 0.7, 0, 1); if (Math.abs(s.out - s.wantOut) < dt) s.out = s.wantOut; const moving = s.out !== o0, e = ease(s.out), tz = IN.depth + 0.75;
    if (moving && !s.wasMoving) { s.busy = 0; if (s.walk && !s.p.sit) setClip(s, s.walk); else setClip(s, s.stand); } if (!moving && s.wasMoving) setClip(s, s.wantOut ? s.stand : s.idle); s.wasMoving = moving; if (moving && s.walk && !s.p.sit && s.c.clips !== 0) { s.foot = (s.foot || 0) + dt; if (s.foot > .30) { s.foot = 0; if (/robot|machine|cy_/.test(s.c.glb)) snd.play('servo', .06, .6, panOf(s), 0, .4); snd.step(panOf(s), .16); } }
    if (!moving && s.out === 1 && s.greet) { s.greet = false; react(s, false); }
    if (s.busy > 0 && (s.busy -= dt) <= 0.25) { s.busy = 0; setClip(s, s.out > 0.5 ? s.stand : s.idle); }
    if (!s.out && !s.busy && !moving && (s.act -= dt) < 0) { s.act = 7 + Math.random() * 14; if (s.party.length && !s.p.sit && !S.sel) react(s, false), s.sv = 0; }
    s.sv += (-s.sq * 190 - s.sv * 9) * dt; s.sq += s.sv * dt; s.turn += s.spin * dt; s.spin *= Math.exp(-2.2 * dt); if (!S.drag?.who) { const home = Math.round(s.turn / 6.2832) * 6.2832; if (Math.abs(s.spin) < 2.5) s.turn = damp(s.turn, home, 2.4, dt); }
    const hov = s.p.hover ? Math.sin(S.t * 1.7 + s.x) * 0.13 * s.p.hover + 0.02 : s.asm ? Math.abs(Math.sin(S.t * 1.3 + s.x)) * 0.012 : 0, hop = s.walk && !s.p.sit ? 0 : Math.sin(e * Math.PI) * 0.45;
    const y0 = (s.p.y || 0) * (s.p.hover ? 1 : 1 - e) + mix(s.seat, 0, s.idle === s.stand ? 1 : e), dir = s.wantOut ? 0 : Math.PI, face = moving && s.walk && !s.p.sit ? dir : mix(s.p.yaw || 0, 0, e);
    s.yaw = damp(s.yaw, face, 9, dt); s.lowNow = damp(s.lowNow || 0, s.low || 0, 7, dt); s.h.position.set(s.x, y0 + hov + hop + 0.035 + s.lowNow, mix(s.z, tz, e)); s.h.rotation.set(s.p.hover ? Math.sin(S.t * 1.1 + s.x) * 0.08 : 0, s.yaw + s.turn, s.p.hover ? Math.sin(S.t * 0.9 + s.x * 2) * 0.07 : 0);
    const q = clamp(s.sq * 0.5, -0.3, 0.3); s.h.scale.set(p * (1 - q * 0.5), p * (1 + q), p * (1 - q * 0.5)); s.sh.position.set(s.x, 0.05 + (s.p.y && !s.p.hover ? s.p.y * (1 - e) : 0), s.h.position.z);
    if (s.headB && s.headQ) s.headB.quaternion.copy(s.headQ); s.ch.mixer.update(dt); s.jaw = damp(s.jaw || 0, S.talk === s.c.slug ? jaw() : 0, 22, dt);
    if (s.jaw > 0.004) { s.h.scale.y *= 1 + s.jaw * 0.045; s.h.scale.x *= 1 - s.jaw * 0.02; if (s.headB) { (s.headQ ||= new THREE.Quaternion()).copy(s.headB.quaternion); s.headB.quaternion.multiply(nodQ.setFromAxisAngle(nodX, -s.jaw * 0.14 + Math.sin(S.t * 2.3) * 0.05 * s.jaw)); } } else s.headQ = null;
  }
  const nodQ = new THREE.Quaternion(), nodX = new THREE.Vector3(1, 0, 0);

  const guest = visitor(scene, jaw);
  /* where mini-Colin wants to be: at the edge of the deck, or beside whoever is out on it */
  function guestAt() {
    const c = cars[S.car]; if (!S.on || S.home || S.fly || !c || c.open < 0.6) return null; const s = S.sel && find(S.sel), tallView = camera.aspect < 1, w = TRAIN.high[tallView ? 0 : 1] * camera.aspect;
    if (S.talk === 'colin') return { key: c.def.key, x: S.x, look: 0 };
    if (s) { const d = Math.max(0.95, (s.tall || 1.7) * 0.3 + 0.62), side = s.x + d > c.L - 0.4 ? -1 : 1; return { key: c.def.key, x: c.x0 + s.x + side * d, look: -side * 0.85 }; }
    return { key: c.def.key, x: clamp(S.x - w * (tallView ? 0.3 : 0.36), c.x0 + 0.5, c.x0 + c.L - 0.5), look: 0.35 };
  }

  // ---- the camera ----
  const size = () => ({ w: cv.clientWidth || 1, h: cv.clientHeight || 1 });
  const dist = high => high / (2 * Math.tan(TRAIN.fov * Math.PI / 360));
  function goal() {                            // where the lens wants to be
    const tallView = camera.aspect < 1, s = S.sel && find(S.sel);
    if (S.home) {                              // his feet and his size on the page decide where the lens is
      const q = S.home, tn = Math.tan(TRAIN.fov * Math.PI / 360), h = S.hpx || 400, p = HOME.pitch, a = Math.atan(clamp(1 - 2 * q.f / h, -1.4, 0) * tn), depth = h / (q.px / 1.85) / (2 * tn), d = depth / (Math.cos(p) + Math.tan(p - a) * Math.sin(p)), y = d * Math.tan(p - a);
      return { x: HOME.x, y, z: HOME.z + d, lx: HOME.x, ly: y - Math.tan(p) * 6, lz: HOME.z + d - 6 };
    }
    if (S.talk === 'colin') { const D = dist(3.0); return { x: guest.x, y: 1.35, z: IN.depth + 0.95 + D, lx: guest.x, ly: 0.62, lz: IN.depth + 0.95 }; }
    if (s) { const h = s.tall || s.c.h || 1.75, hv = tallView ? 0.62 : 0.8, high = Math.max(h / hv * 1.12, 1.5) + (tallView ? 0.2 : 0), D = Math.max(dist(high), dist(h * 1.05 / camera.aspect * 0.8)), y = (s.p.hover ? s.p.y || 0 : 0) + h * 0.5, x = s.car.x0 + s.x; return { x, y: y + h * 0.12, z: IN.depth + 0.75 + D, lx: x, ly: y - high * (tallView ? 0.11 : 0.04), lz: IN.depth + 0.75 }; }
    const high = TRAIN.high[tallView ? 0 : 1], D = dist(high); return { x: S.x, y: 2.35, z: D + 1.1, lx: S.x, ly: TRAIN.look - (tallView ? 0.05 : 0), lz: 0 };
  }
  function cameraStep(dt) {
    const g = goal(), c = S.cam || (S.cam = { ...g });
    if (S.fly) {                               // running along the outside of the train to another car
      const f = S.fly; f.t = Math.min(1, f.t + dt / f.d); const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2, a = Math.sin(e * Math.PI); S.x = mix(f.a, f.b, e); S.wantX = S.x;
      c.x = S.x - a * f.s * 1.6; c.lx = S.x + a * f.s * 3.2; const w = ease(Math.min(1, f.t * 1.15)); c.y = mix(f.y ?? g.y, g.y, w) + a * (g.y < 2 ? 1 : 1.5) * (f.y != null ? .5 : 1); c.ly = mix(f.ly ?? g.ly, g.ly, w) + a * 0.35; c.z = mix(f.z, g.z, e) + a * Math.min(7, f.far * 0.16); c.lz = mix(f.lz ?? g.lz, g.lz, w); if (f.t >= 1) { S.fly = null; if (S.home) for (const n in g) c[n] = g[n]; }
    } else if (S.home) { const k = S.homeSet ? 9 : 1e3; S.homeSet = 1; for (const n in g) c[n] = damp(c[n], g[n], k, dt); }
    else for (const n in g) c[n] = damp(c[n], g[n], S.sel ? 5 : 6.5, dt);
    const sway = S.home && !S.fly ? 0 : Math.sin(S.t * 0.35) * (S.sel ? 0.05 : 0.22), still = S.home && !S.fly ? 0 : 1; camera.position.set(c.x + sway, c.y + Math.sin(S.t * 7.3) * 0.004 * still, c.z); camera.lookAt(c.lx, c.ly, c.lz); camera.rotation.z += Math.sin(S.t * 0.9) * 0.0022 * still;
  }
  function go(i, x, now) {                     // to a car (and a place in it)
    const was = S.home; S.home = null; ui.classList.remove('home'); cv.classList.remove('home'); if (was) document.body.classList.toggle('train-on', S.on); i = clamp(i, 0, cars.length - 1); const c = cars[i], half = Math.min(c.L / 2, (TRAIN.high[camera.aspect < 1 ? 0 : 1] * camera.aspect) / 2 - 0.5), tx = x ?? (c.x0 + (camera.aspect < 1 ? (c.def.stop ?? c.L * 0.45) : c.L / 2)), to = clamp(tx, c.x0 + half, c.x0 + c.L - half);
    const far = Math.abs(to - S.x); if (now || !S.cam) { S.x = S.wantX = to; S.fly = null; S.cam = null; } else if (far > 5) S.fly = { a: S.x, b: to, t: 0, d: clamp(0.9 + far * 0.022, 1.1, 2.3), s: Math.sign(to - S.x), far, z: S.cam.z, ...(was ? { y: S.cam.y, ly: S.cam.ly, lz: S.cam.lz } : {}) }; else S.wantX = to; S.fling = 0; if (S.fly) snd.travel(S.fly.d); enter(i);
  }
  function enter(i) {
    if (S.car === i) return; const old = S.car; S.car = i; const c = cars[i]; c.from = old < 0 ? 0.5 : old < i ? 0 : 1; c.seen = S.t; c.rang = 0; board(c);  tabs(); onCar(c.def); label();
    const kept = cars.filter(k => k.load && k !== c).sort((a, b) => Math.abs(b.i - i) - Math.abs(a.i - i)); while (kept.length >= TRAIN.keep) leave(kept.shift());
  }

  // ---- the glass: tabs, the car's name, and a card for whoever is out on the deck ----
  ui.innerHTML = `<div class="tr-name"></div><div class="tr-card"><button class="tr-x" aria-label="Back to the car">×</button><b></b><span></span><div class="tr-row"><button class="tr-prev" aria-label="Previous">‹</button><button class="tr-talk">Talk</button><button class="tr-do">Show off</button><button class="tr-more">Look closer</button><button class="tr-next" aria-label="Next">›</button></div><form class="tr-ask"><button type="button" class="tr-mic" aria-label="Speak"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/></svg></button><input type="text" placeholder="Say something" aria-label="Say something" autocomplete="off" enterkeyhint="send"><button class="tr-send" aria-label="Send">↑</button></form></div><div class="tr-tabs" role="tablist">${cars.map((c, i) => `<button role="tab" data-i="${i}" style="--b:${c.def.acc}"><i></i>${c.def.name}</button>`).join('')}</div>`;
  const $ = q => ui.querySelector(q), card = $('.tr-card'), nameEl = $('.tr-name');
  function tabs() { ui.querySelectorAll('[data-i]').forEach(b => { const on = +b.dataset.i === S.car; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) { const t = $('.tr-tabs'); t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } }); }
  function label() { const c = cars[S.car]; if (!c) return; const d = c.def, said = S.car; nameEl.classList.remove('in'); tagOf(d.key).then(i => { if (S.car !== said) return; nameEl.style.setProperty('--b', d.acc); nameEl.innerHTML = `${i ? `<img src="${i.src}" alt="${esc(d.name)}" width="${i.width}" height="${i.height}">` : `<b>${esc(d.name)}</b>`}${d.sub ? `<span>${esc(d.sub)}</span>` : ''}`; void nameEl.offsetWidth; nameEl.classList.add('in'); }); }
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  /* TALKING. The card becomes the conversation: what they say, a microphone, a line to type in. */
  const line = card.querySelector('span'), askBox = card.querySelector('.tr-ask'), field = askBox.querySelector('input');
  function callUp(slug) {
    hangup(); const s = slug === 'colin' ? null : find(slug), clips = s?.ch?.clips || [], moves = slug === 'colin' ? ['wave', 'dance', 'kick'] : [...new Set([...(s?.party || []), ...(s?.tricks || [])].map(c => c.name))].slice(0, 40); S.talk = slug; guest.talk(slug === 'colin'); showCard(); line.textContent = '…'; document.dispatchEvent(new CustomEvent('cw-talk', { detail: true }));
    S.call = converse(slug, moves, {
      say(t, you) { line.textContent = you ? '“' + t + '”' : t; line.classList.toggle('you', !!you); line.scrollTop = 1e5; }, state(n) { card.dataset.talk = n; field.placeholder = n === 'listening' ? 'Listening… or type' : n === 'thinking' ? 'Thinking…' : 'Say something'; },
      move(n) { if (slug === 'colin') return guest.move(n); const c = clips.find(k => k.name.toLowerCase().replace(/[^a-z0-9 _-]/g, '') === n); if (s && c) { s.busy = 0; setClip(s, c, { once: true }); s.busy = Math.min(c.duration, 9); } } });
  }
  function hangup() { if (!S.talk) return; S.call?.stop(); S.call = null; S.talk = null; guest.talk(false); delete card.dataset.talk; line.classList.remove('you'); field.blur(); field.value = ''; showCard(); document.dispatchEvent(new CustomEvent('cw-talk', { detail: false })); }
  askBox.addEventListener('submit', e => { e.preventDefault(); const t = field.value.trim(); if (t && S.call) { S.call.send(t); field.value = ''; } });
  function showCard() { const s = S.sel && find(S.sel), me = S.talk === 'colin'; ui.classList.toggle('one', !!s || me); card.classList.toggle('on', !!s || me); card.classList.toggle('talking', !!S.talk); card.classList.toggle('can', !!s && TALKERS.has(s.c.slug)); if (me) { card.querySelector('b').textContent = 'Colin'; return; } if (!s) return; card.querySelector('b').textContent = s.c.title; if (!S.talk) line.textContent = s.c.notes?.[0] || s.c.from; $('.tr-do').textContent = s.asm || !s.c.clips ? 'Take it apart' : /\/cy_/.test(s.c.glb) ? 'Transform' : 'Show off'; }
  function select(slug, quiet) {
    if (S.talk && S.talk !== slug) hangup(); const s = slug && find(slug), prev = S.sel && find(S.sel); if (prev && prev !== s) { prev.wantOut = 0; prev.busy = 0; } S.sel = s ? slug : null; S.fling = 0;
    if (s) { if (!quiet) snd.play('thump', .14, 1.2, panOf(s), 0, .4); s.wantOut = 1; s.greet = true; s.act = 9; if (s.car.i !== S.car) go(s.car.i, s.car.x0 + s.x); else { S.wantX = S.x = s.car.x0 + s.x; S.fly = null; } } showCard(); if (!quiet) onPick(s ? slug : null);
  }
  const step = d => { const s = find(S.sel); if (!s) return; const l = [...s.car.cast].sort((a, b) => a.x - b.x), i = l.indexOf(s) + d; if (l[i]) select(l[i].c.slug); else { const c = cars[s.car.i + d]; if (c) { const m = [...c.cast].sort((a, b) => a.x - b.x); select(m[d > 0 ? 0 : m.length - 1].c.slug); } } };
  ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { if (S.sel) select(null); go(+b.dataset.i); } else if (b.className === 'tr-x') { if (S.talk) hangup(); else select(null); } else if (b.className === 'tr-talk') callUp(S.sel); else if (b.className === 'tr-mic') S.call?.mic(); else if (b.className === 'tr-prev') step(-1); else if (b.className === 'tr-next') step(1); else if (b.className === 'tr-do') { const s = find(S.sel); if (s) { s.busy = 0; react(s, true); } } else if (b.className === 'tr-more') onPick(S.sel, true); });

  // ---- hands on it ----
  const v = V(), hit = (x, y) => { const r = cv.getBoundingClientRect(); let best = null, bd = 1e9; const c = cars[S.car]; if (!c) return null; for (const s of c.cast) { if (!s.ready) continue; const h = s.tall * 0.5; v.set(c.x0 + s.h.position.x, s.h.position.y + h, s.h.position.z).project(camera); const sx = (v.x + 1) / 2 * r.width + r.left, sy = (1 - v.y) / 2 * r.height + r.top; v.set(c.x0 + s.h.position.x, s.h.position.y + h * 2, s.h.position.z).project(camera); const hp = Math.abs((1 - v.y) / 2 * r.height + r.top - sy) || 40, dx = Math.abs(sx - x) / (hp * 0.6 + 12), dy = Math.abs(sy - y) / (hp + 12); if (dx < 1 && dy < 1 && dx + dy - s.h.position.z * 0.12 < bd) { bd = dx + dy - s.h.position.z * 0.12; best = s; } } return best; };
  function hitGuest(x, y, s) { if (!guest.ready) return false; const r = cv.getBoundingClientRect(), at = h => { v.set(guest.x, h, guest.z).project(camera); return [(v.x + 1) / 2 * r.width + r.left, (1 - v.y) / 2 * r.height + r.top]; }, [gx, a] = at(guest.tall), [, b] = at(0); if (y < a - 10 || y > b + 10 || Math.abs(x - gx) > (b - a) * 0.24 + 6) return false; if (!s) return true; v.set(cars[S.car].x0 + s.h.position.x, 1, s.h.position.z).project(camera); return Math.abs(x - gx) <= Math.abs(x - ((v.x + 1) / 2 * r.width + r.left)); }
  cv.addEventListener('pointerdown', e => { const who = S.sel && hit(e.clientX, e.clientY)?.c.slug === S.sel ? find(S.sel) : null; S.fling = 0; S.drag = { x: e.clientX, y: e.clientY, x0: S.x, lx: e.clientX, t: performance.now(), v: 0, moved: 0, who }; });
  const move = e => { const d = S.drag; if (!d) return; const now = performance.now(), dt = Math.max(1, now - d.t) / 1000, dx = e.clientX - d.lx, { w } = size(), m = TRAIN.high[camera.aspect < 1 ? 0 : 1] * camera.aspect / w; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y)); d.lx = e.clientX; d.t = now;
    if (d.who) { d.who.turn += dx * 0.011; d.who.spin = d.who.spin * 0.5 + dx * 0.011 / dt * 0.5; return; }
    if (d.moved < 6 || S.fly || S.talk === 'colin') return; if (S.sel) { if (d.moved > 26) select(null); else return; } d.v = d.v * 0.6 - dx * m / dt * 0.4; S.x = S.wantX = clamp(S.x - dx * m * 1.05, -4, trainEnd + 0.5); };
  const up = e => { const d = S.drag; S.drag = null; if (!d) return; if (e.type === 'pointercancel') { S.fling = 0; return; }
    if (d.moved < 8) { const s = hit(e.clientX, e.clientY); if (hitGuest(e.clientX, e.clientY, s)) { if (S.talk === 'colin') guest.wave(); else { if (S.sel) select(null); callUp('colin'); } return; } if (S.talk === 'colin') { hangup(); return; } if (s && s.c.slug === S.sel) react(s, true); else if (s) select(s.c.slug); else if (S.sel) select(null); return; }
    if (d.who) { if (performance.now() - d.t > 90) d.who.spin = 0; d.who.spin = clamp(d.who.spin, -26, 26); if (Math.abs(d.who.spin) > 9) d.who.sv += 2.5; return; } S.fling = performance.now() - d.t > 90 ? 0 : clamp(d.v, -26, 26); };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const keys = e => { if (!S.on || S.paused || /input|textarea/i.test(e.target.tagName)) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { if (S.sel) step(d); else go(S.car + d); } else if (e.key === 'Escape') { if (S.talk) hangup(); else if (S.sel) select(null); } }; addEventListener('keydown', keys);

  function resize() {
    if (!S.restH || scrollY < 2) S.restH = S.ground; const w = innerWidth, room = Math.max(80, Math.round(S.restH || host.clientHeight * 0.55)), h = room + S.below + (S.deep || 0); S.hpx = h; S.top = 0;
    if (cv.style.height !== h + 'px') cv.style.height = ui.style.height = h + 'px'; ui.classList.toggle('low', h < 430); const y = Math.round((S.ground || room) - room); S.offY = y; cv.style.transform = ui.style.transform = `translateY(${y}px)`;
    if (cv.width === Math.round(w * dpr) && cv.height === Math.round(h * dpr)) return; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const px = h * dpr / (2 * Math.tan(TRAIN.fov * Math.PI / 360)); dust.material.uniforms.uPx.value = px;
  }

  // ---- every frame ----
  const cl = new THREE.Clock(), slow = { n: 0, t: 0 };
  function tick(dt) {
    S.t += dt;
    if (!S.drag && !S.fly && !S.sel && !S.home) { if (S.fling) { S.wantX += S.fling * dt; S.x = S.wantX = clamp(S.wantX, -4, trainEnd + 0.5); S.fling *= Math.exp(-2.4 * dt); if (Math.abs(S.fling) < 0.1) S.fling = 0; } S.x = damp(S.x, S.wantX, 7, dt); }
    if (!S.fly && !S.sel && !S.home) { const i = carAt(S.x); if (i !== S.car && S.car >= 0) enter(i); }
    cameraStep(dt); { const b = Math.floor(camera.position.x / IN.bay), sp = Math.abs(camera.position.x - (S.px ?? camera.position.x)) / dt; S.px = camera.position.x; if (S.on && b !== S.bay && S.bay !== undefined && sp < 400) snd.play('clack', clamp(sp / 90, .05, .2), .85, 0, 0, .5, 2600); S.bay = b; } U.uT.value = S.t; view.step(S.t, camera.position.x);
    const half = TRAIN.high[0] * Math.max(camera.aspect, 0.6) * (S.fly ? 1.6 : 0.75) + 2;
    for (const c of cars) {
      const inView = c.x0 < camera.position.x + half + 4 && c.x0 + c.L > camera.position.x - half - 4; if (inView && !c.built) build(c); c.g.visible = inView && c.built; const here = c.i === S.car && S.on;
      c.want = here && (c.cast.filter(s => s.ready).length >= Math.min(3, c.cast.length) || S.t - c.seen > 3.5) && (!S.fly || S.fly.t > 0.62) ? 1 : 0; const o0 = c.open; if (c.want && !c.rang) { c.rang = 1; snd.play('door', .22, .85, 0, 0, .5); snd.play('servo', .10, .7, 0, .15, .5); snd.play('latch', .16, .8, 0, 1.35, .6); } c.open = clamp(c.open + (c.want ? dt / 1.5 : -dt / 0.8), 0, 1); if (c.open !== o0 && c.built) fold(c, c.open);
      if (!c.g.visible) continue; for (const s of c.cast) person(s, dt, c.open > 0.02 && Math.abs(c.x0 + s.x - camera.position.x) < half + 1.5);
      if (c.gears) for (const m of c.gears) m.rotation.z = S.t * 0.35 * m.userData.w + (m.userData.w < 0 ? Math.PI / 24 : 0);
    }
    ring.m.material.uniforms.uK.value = damp(ring.m.material.uniforms.uK.value, S.home && !S.fly && !(S.dark && !S.dark.ring) ? 1 : 0, S.home ? 3 : 9, dt); ring.m.visible = ring.m.material.uniforms.uK.value > 0.02; if (ring.m.visible) { const D = 9, H = 2 * D * Math.tan(TRAIN.fov * Math.PI / 360); ring.m.position.set(0, 0, -D); ring.m.scale.set(H * camera.aspect, H, 1); if (S.home && !S.fly) throwRing(); } me.m.visible = !!S.home && !S.fly && me.n > 0 && !S.dark;
    const cx = camera.position.x; let h = 0; for (const l of LAMPS) { if (l.gen) continue; const open = l.hang || l.acc ? cars.find(c => l.at[0] > c.x0 && l.at[0] < c.x0 + c.L)?.open ?? 1 : 1; l.k = (0.0 + open) * (l.sick && Math.sin(S.t * 1.7) > 0.4 && Math.sin(S.t * 31 + Math.sin(S.t * 13) * 3) > 0.2 ? 0.25 : 1); if (S.dark && l.on != null) l.k *= struck(l); if (l.hang) air.set(h++, l.k * l.air); } lamps(LAMPS.filter(l => l.k > 0.02), cx);
    U.uDim.value = 1; if (S.dark) { const t = S.dark.go < 0 ? 0 : S.t - S.dark.go; U.uDim.value = 1 + 1.25 * (1 - ease(clamp((t - .5) / 1.6, 0, 1))); if (t > 3.2) S.dark = null; } const d = cars[S.car]?.def; if (d) view.u.uAcc.value.lerp(rawC(d.acc), 0.1);
    if (S.gen) { S.gen.step(dt); if (S.gen.gone) { LAMPS.splice(LAMPS.indexOf(S.gen.lamp), 1); S.gen.dispose(); S.gen = null; } }
    guest.step(dt, guestAt()); if (S.talk === 'colin' && (S.fly || S.home || !S.on)) hangup();
    for (const f of fleets) f.step(camera.position.x, half + 1);
    dust.material.uniforms.uX.value = 0; dust.material.uniforms.uY.value -= dt * 0.12; dust.material.uniforms.uCam.value = cx;
  }
  /* THE LIGHTS GO ON. Before Enter only the sick lamp at the far end works; then each one is struck: a flash,
     a stutter, and it holds. The clunk is on the frame of the first flash. */
  function struck(l) { const t = S.dark.go < 0 ? -1 : S.t - S.dark.go - l.on; if (t < 0) return l.sick ? .42 : 0; if (S.dark.said !== l.on && !(S.dark.said > l.on)) { S.dark.said = l.on; snd.play('clack', .5, .62, (l.at[0] - HOME.x) / 7, 0, .7); snd.play('switch', .3, .8, 0, 0, .5); } return t < .07 ? 1.25 : t < .17 ? .12 : t < .24 ? .9 : t < .36 ? .25 : 1; }
  // what is behind him on the page (his ring, the squares), copied small, as light on the wall
  const rip = []; function throwRing() {
    const W = innerWidth, H = S.hpx, k = Math.min(1.5, 1000 / W), w = Math.round(W * k), h = Math.round(H * k); if (ring.c.width !== w || ring.c.height !== h) { ring.c.width = w; ring.c.height = h; ring.t.dispose(); }
    const g = ring.g; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighten'; let any = 0;
    for (const s of host.querySelectorAll('canvas.glorb-c, canvas.weave')) if (s.width > 1 && !s.classList.contains('off')) { const q = s.width / (s.clientWidth || W); g.drawImage(s, 0, 0, W * q, H * q, 0, 0, w, h); any = 1; }
    // the ground answers: each dot's own light lying under it in the wet, and a ring where one has just landed
    const D = api.dots?.(), fl = api.floorPx(); if (D?.floorOf && fl) { const { x: X, y: Y, r: R } = D.drawn, n = Math.min(D.n, X.length), reach = H * .20; for (const [lo, hi, al] of [[0, .22, .20], [.22, .55, .11], [.55, 1, .05]]) { g.fillStyle = `rgba(226,224,208,${al})`; g.beginPath(); for (let i = 0; i < n; i++) { if (!(R[i] > 0)) continue; const f = D.floorOf(i), d = (f - Y[i]) / reach; if (d < lo || d >= hi) continue; const y = (f + (f - Y[i]) * .55) * k, r = R[i] * k; g.moveTo(X[i] * k + r * .55, y); g.ellipse(X[i] * k, y, r * .55, r * 1.5, 0, 0, 6.2832); } g.fill(); }
      g.lineWidth = 1.6 * k; for (let i = rip.length - 1; i >= 0; i--) { const q = rip[i], a = (S.t - q.t) / .6; if (a >= 1) { rip.splice(i, 1); continue; } g.strokeStyle = `rgba(240,236,216,${(.7 * (1 - a)).toFixed(3)})`; g.beginPath(); g.ellipse(q.x * k, q.y * k, (4 + q.s * 26 * a) * k, (4 + q.s * 26 * a) * k * .24, 0, 0, 6.2832); g.stroke(); } }
    if (any) ring.t.needsUpdate = true;
  }
  let odd = 0, beat = 0;
  function draw() {                            // the wet floor's picture first (small, every second frame), then the station
    const w = cv.width, h = cv.height; U.uPx.value.set(w, h, dpr); if (odd++ % 2 === 0 || S.fly) glass.render(camera, w / dpr * TRAIN.glass, h / dpr * TRAIN.glass); renderer.render(scene, camera);
  }
  function loop() {
    if (S.dead) return; requestAnimationFrame(loop); if ((!S.on && performance.now() > S.exitUntil) || S.paused || document.hidden) { cl.getDelta(); return; }
    if (S.home && !S.fly && (beat ^= 1) && S.homeSet) return;                    // (nothing moves fast on the empty platform: every second frame)
    const raw = cl.getDelta(), dt = Math.min(0.05, raw); resize(); tick(dt); draw();
    if (S.on && raw < 0.25) { slow.n++; slow.t += raw; if (slow.n >= 50) { const f = slow.t / slow.n; if (f > (S.home ? 0.045 : 0.024)) { if (dpr > 1.25) dpr = Math.max(1.25, dpr - 0.25); else if (TRAIN.glass > 0.25) TRAIN.glass = 0.25; else dpr = Math.max(1, dpr - 0.25); } slow.n = slow.t = 0; } }
  }
  requestAnimationFrame(loop);

  const api = {
    canvas: cv,
    visible(on) { on = !!on; if (on === S.on) return; S.on = on; cv.classList.toggle('off', !on); ui.classList.toggle('off', !on); document.body.classList.toggle('train-on', on && !S.home); if (on) { resize(); if (S.car < 0 && !S.home) { go(api.firstCar || 0, undefined, true); } } else { hangup(); if (S.sel) select(null, true); S.exitUntil = performance.now() + 700; colin?.place?.(null); } },
    focus(slug) { if (slug === S.sel) return; if (!slug) { if (S.sel) select(null, true); return; } if (find(slug)) select(slug, true); },
    /** the platform he stands on. `far`: ride there from wherever the lens is */
    atHome(on) { if (!!S.home === !!on) return; if (!on) { S.home = null; return; } if (S.sel) select(null, true); S.home = { f: (S.hpx || 400) * 0.9, px: 300, x: innerWidth / 2 }; S.homeSet = 0; ui.classList.add('home'); cv.classList.add('home'); document.body.classList.remove('train-on'); const from = S.x, c = S.cam; S.car = -1; tabs();
      if (S.on && c) { S.fly = { a: from, b: HOME.x, t: 0, d: 1.5, s: -1, far: Math.abs(from - HOME.x), z: c.z, y: c.y, ly: c.ly, lz: c.lz }; setTimeout(() => S.home && cars.forEach(leave), 1700); } else { S.cam = null; S.fly = null; } S.x = S.wantX = c && S.on ? from : HOME.x; },
    /** where his soles are on the page (y), how tall he is there, and his x */
    colinAt(x, f, px) { if (!S.home) return; const q = S.home; q.x = x; q.f = f - (S.offY || 0); q.px = px; const m = 1.85 / px; me.m.position.set(HOME.x + (x - innerWidth / 2) * m, 0, HOME.z); },
    mirrorColin(src) { if (!S.home || S.fly || !src.width || (me.n++ & 1)) return; const h = 360, w = Math.round(h * src.width / src.height); if (me.c.width !== w) { me.c.width = w; me.c.height = h; me.t.dispose(); } me.g.clearRect(0, 0, w, h); me.g.drawImage(src, 0, 0, w, h); me.t.needsUpdate = true; const H = 1.85 * 1.24; me.m.scale.set(H * w / h, H, 1); me.m.position.y = H / 2 - H * 0.0968 + 0.03; },
    /** where the platform's ground is on the page, back edge to just before his feet; null when he is not on it */
    floorPx() { if (!S.on || !S.home || S.fly || S.gen) return null; const H = S.hpx || 400, y = z => (1 - v.set(HOME.x, 0, z).project(camera).y) / 2 * H; return { a: y(2.7), b: y(HOME.z + .9) }; }, ripple(x, y, s) { if (rip.length < 36 && S.t - (rip.last || 0) > .02) { rip.last = S.t; rip.push({ x, y, t: S.t, s: Math.min(1.6, s / 5) }); } }, dots: null,
    /** the generator on the platform: true = it unfolds out of the floor, false = it folds away for good */
    gen(v) { if (v && !S.gen) { S.gen = generator(scene, new THREE.Vector3(HOME.x, 0, HOME.z)); LAMPS.push(S.gen.lamp); } if (!S.gen) return; S.gen.open(v); if (v) return;
      snd.play('servo', .3, .6, 0, 0, .5); snd.play('servo', .22, .8, 0, .22, .5); for (let i = 0; i < 3; i++) snd.play('clack', .32, .7 + i * .08, (i - 1) * .3, .34 + i * .13, .6); snd.play('latch', .4, .7, 0, .95, .7); snd.play('door', .22, .7, 0, .55, .6); }, get genUp() { return S.gen?.up || 0; }, nameAt(y, w) { S.gen?.nameAt(y, w); },
    /** the lens on the platform, for things drawn over it on the page: world metres to page pixels */
    lens() { const r = cv.getBoundingClientRect(); lensM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); return { m: lensM.elements, x: r.left, y: r.top, w: r.width, h: r.height, ox: HOME.x, oz: HOME.z, core: S.gen?.core, front: 2.62 }; },
    /** false: the platform before anybody has come (one sick lamp); true: strike the lamps, one after another */
    lights(v) { if (v === false) S.dark = { go: -1, said: -1, ring: 0 }; else if (S.dark && S.dark.go < 0) S.dark.go = S.t; }, deep(px) { S.deep = px; }, ringOn() { if (S.dark) S.dark.ring = 1; },
    warm() { build(cars[0]); cars[0].g.visible = false; },
    toKey(k, now) { const i = cars.findIndex(c => c.def.key === k); if (i >= 0 && (i !== S.car || S.home)) go(i, undefined, now); },
    get key() { return cars[S.car]?.def.key; }, get home() { return !!S.home; },
    toGame(g) { const i = cars.findIndex(c => c.def.game === g || c.def.also?.includes(g)); if (i >= 0 && !S.sel) { if (S.car < 0) api.firstCar = i; else go(i); } },
    ground(y, below) { S.ground = y; if (below != null) S.below = Math.round(below); }, colinPx() {}, fog() {},
    pause(p) { p = !!p; if (p === S.paused) return; S.paused = p; cv.style.visibility = ui.style.visibility = p ? 'hidden' : ''; },
    destroy() { S.dead = true; S.on = false; document.body.classList.remove('train-on'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', keys); cars.forEach(leave); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove(); ui.remove(); },
    go, select, react, cars, find, talk: callUp, hangup, guest, _S: S, _camera: camera, _renderer: renderer, _scene: scene, _tick: tick, _draw: draw,
  };
  return api;
}