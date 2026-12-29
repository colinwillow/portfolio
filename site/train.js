// THE TRAIN: the Characters stage. One long train that never stops; every game is a car,
// and its characters live in it. Pick a game and the camera runs along the train to its car,
// the car's side unfolds (each panel folds in half, swings up over the roof, and the lower
// row drops to make a deck), the landscape outside comes apart and re-forms as that game's
// world, and the frame round the picture is rebuilt in its style. Tap someone and they step
// out onto the deck; tap them again and they react; drag to spin them.
//
// It keeps the old line-up's interface (createLineup's api) so the page drives it the same way.
//
// For a phone:
//   * only the car you are at and its neighbour are loaded; three at most stay in memory;
//   * people in closed cars are neither animated nor drawn;
//   * no post-processing, no shadow maps: light is baked into the paint, glows are one
//     draw call of points per car, and the resolution drops by itself if frames run long.
import * as THREE from '../vendor/three.module.min.js';
import { loadCharacter, skinnedBounds, pickClip, play, prefetchGLB } from './rig.js?v=b9df0f9e';
import { CARS, IN, LOOP, POOL, Kit, shell, land } from './train-cars.js?v=abbd1ad0';

export const TRAIN = { fov: 32, gap: 1.5, speed: 10, tex: 512, par: 3, keep: 3, high: [6.9, 5.7], look: 1.62, panel: 1.3 };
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
  const u = { value: 0 }, s = { value: size };
  model.traverse(o => {
    if (!o.isMesh) return; if (o.geometry.index) o.geometry = o.geometry.toNonIndexed(); const g = o.geometry, P = g.attributes.position, n = P.count, cell = size / 5.5, ids = new Map(), of = new Int32Array(n / 3), sum = [];
    for (let i = 0; i < n; i += 3) { const c = [0, 0, 0]; for (let j = 0; j < 3; j++) { c[0] += P.getX(i + j) / 3; c[1] += P.getY(i + j) / 3; c[2] += P.getZ(i + j) / 3; }
      const key = c.map(v => Math.round(v / cell)).join(); if (!ids.has(key)) { ids.set(key, ids.size); sum.push([0, 0, 0, 0]); } const k = ids.get(key); of[i / 3] = k; for (let a = 0; a < 3; a++) sum[k][a] += c[a]; sum[k][3]++; }
    const C = new Float32Array(n * 3), R = new Float32Array(n * 3), rand = sum.map(() => [Math.random(), Math.random(), Math.random()]);
    for (let i = 0; i < n; i++) { const k = of[i / 3 | 0]; for (let a = 0; a < 3; a++) { C[i * 3 + a] = sum[k][a] / sum[k][3]; R[i * 3 + a] = rand[k][a]; } }
    g.setAttribute('aC', new THREE.BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.BufferAttribute(R, 3));
    for (const m of [].concat(o.material)) { m.onBeforeCompile = sh => { sh.uniforms.uAsm = u; sh.uniforms.uSize = s;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aC, aR; uniform float uAsm, uSize;
mat3 turn(vec3 a, float t){ float s = sin(t), c = cos(t), k = 1. - c; a = normalize(a); return mat3(k*a.x*a.x+c, k*a.x*a.y+a.z*s, k*a.x*a.z-a.y*s, k*a.x*a.y-a.z*s, k*a.y*a.y+c, k*a.y*a.z+a.x*s, k*a.x*a.z+a.y*s, k*a.y*a.z-a.x*s, k*a.z*a.z+c); }`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
float q = 1. - smoothstep(aR.x * .55, aR.x * .55 + .45, uAsm);
if (q > 0.) { vec3 o = aC * 1.1 + (aR - .5) * uSize * 2.4; transformed = turn(aR - .45, q * (4. + aR.y * 6.)) * (transformed - aC) * (1. - q * .55) + aC + o * q * q; }`); };
      m.customProgramCacheKey = () => 'chunky'; }
  });
  return u;
}

const HALO = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uPx: { value: 500 }, uK: { value: 1 } },
  vertexShader: 'attribute float aS; attribute vec3 color; uniform float uPx; varying vec3 vC; void main(){ vC = color; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(aS * uPx / -p.z, 420.); }',
  fragmentShader: 'uniform float uK; varying vec3 vC; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(vC * a * a * uK, 1.); }' });

// ---- the outside of a car: his paint job, across every folding panel --------
function livery(car, logo) {
  const c = document.createElement('canvas'), W = c.width = 2048, H = c.height = Math.round(2048 * IN.high / car.L), g = c.getContext('2d'), p = car.paint;
  g.fillStyle = p.bg; g.fillRect(0, 0, W, H);
  g.fillStyle = p.bg2; g.beginPath(); g.moveTo(0, H * 0.62); g.bezierCurveTo(W * 0.3, H * 0.3, W * 0.6, H * 1.05, W, H * 0.45); g.lineTo(W, H); g.lineTo(0, H); g.fill();
  g.strokeStyle = p.ink; g.lineWidth = H * 0.022; g.beginPath(); g.moveTo(0, H * 0.66); g.bezierCurveTo(W * 0.3, H * 0.34, W * 0.6, H * 1.09, W, H * 0.49); g.stroke();
  g.fillStyle = p.dark; g.fillRect(0, H * 0.93, W, H * 0.07); g.fillStyle = p.ink; for (let x = 0; x < W; x += H * 0.16) g.fillRect(x, H * 0.945, H * 0.08, H * 0.02);
  for (let i = 0; i < 26; i++) { const x = (i * 397) % W, y = (i * 211) % H, s = H * (0.03 + (i % 4) * 0.02); g.globalAlpha = 0.16; g.fillStyle = i % 2 ? p.ink : p.dark; g.save(); g.translate(x, y); g.rotate(i); g.fillRect(-s, -s, s * 2, s * 2); g.restore(); } g.globalAlpha = 1;
  if (logo) { const h = H * 0.92, w = h * logo.width / logo.height; for (const f of [0.17, 0.5, 0.83]) g.drawImage(logo, W * f - w / 2, H * 0.02, w, h); }
  else { const t = car.name.toUpperCase(); let s = H * 0.62; g.font = `900 ${s}px "Arial Black", Impact, system-ui, sans-serif`; const w0 = g.measureText(t).width; if (w0 > W * 0.86) { s *= W * 0.86 / w0; g.font = `900 ${s}px "Arial Black", Impact, system-ui, sans-serif`; }
    g.save(); g.translate(W / 2, H * 0.5); g.transform(1, 0, -0.16, 1, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = p.dark; g.lineWidth = s * 0.2; g.strokeText(t, s * 0.03, s * 0.06); g.fillStyle = p.ink; g.fillText(t, 0, 0); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---- the frame round the picture. Three pieces (left, right, top) in front of the lens, one set per game.
// They are built in a unit where the picture is 1 tall; x = 0 is the edge itself, + is into the picture.
const FRAMES = {
  korajin(k, side) { const red = '#b43a26', d = '#2a2230', go = '#d9a441';
    if (side) { k.cyl(0.012, -0.6, 0, 0.026, 1.2, red, { seg: 10 }).cyl(0.012, 0.3, 0, 0.032, 0.03, go).cyl(0.012, -0.5, 0, 0.036, 0.12, d); for (let i = 0; i < 5; i++) k.box(0.05, 0.16 - i * 0.052, 0.012, 0.022, 0.044, 0.003, '#f3e6c8', { rz: i % 2 ? 0.14 : -0.14, b: 0.001 }); k.line([0.05, 0.36, 0.012], [0.05, 0.2, 0.012], 0.002, go); }
    else { k.box(0, -0.032, 0, 3.2, 0.03, 0.04, red, { b: 0.004 }).box(0, -0.004, 0, 3.4, 0.03, 0.055, d, { b: 0.006 }).box(0, -0.072, 0, 3.2, 0.012, 0.02, red, { b: 0.002 }); } },
  cyanide(k, side) { const m = '#4a3568', d = '#1a1428', cy = '#28e8ff', pk = '#ff2e93';
    if (side) { for (let i = 0; i < 9; i++) k.box(0.004, -0.56 + i * 0.125, 0, 0.05 + (i % 3) * 0.012, 0.115, 0.05, i % 2 ? m : d, { b: 0.008 }); k.line([0.036, -0.5, 0.03], [0.036, 0.1, 0.03], 0.0035, cy, { lit: 1.8 }).line([0.02, -0.6, 0.035], [0.02, 0.6, 0.035], 0.008, '#7d6aa6');
      k.ball(0.03, 0.2, 0.03, 0.024, pk).line([0.03, 0.224, 0.03], [0.1, 0.31, 0.04], 0.011, '#8a7f98').ball(0.1, 0.298, 0.04, 0.016, d).line([0.1, 0.314, 0.04], [0.085, 0.22, 0.06], 0.008, m).box(0.085, 0.19, 0.06, 0.022, 0.03, 0.022, pk, { b: 0.004 }).line([0.078, 0.19, 0.06], [0.07, 0.165, 0.065], 0.003, cy, { lit: 1.6 }).line([0.092, 0.19, 0.06], [0.1, 0.165, 0.065], 0.003, cy, { lit: 1.6 }); }
    else { for (let i = 0; i < 22; i++) k.box(-1.6 + i * 0.152, -0.03 - (i % 3) * 0.006, 0, 0.14, 0.06, 0.05, i % 2 ? m : d, { b: 0.007 }); k.line([-1.7, -0.04, 0.03], [1.7, -0.04, 0.03], 0.003, pk, { lit: 1.8 }); for (let i = 0; i < 7; i++) k.line([-1.3 + i * 0.42, -0.02, 0.035], [-1.1 + i * 0.42, -0.02, 0.035], 0.008, '#7d6aa6'); } },
  machines(k, side) { const y = '#ffb01f', d = '#1c1626', st = '#8a7f98';
    if (side) { k.box(0.0, -0.6, 0, 0.05, 1.2, 0.04, d, { b: 0.004 }); for (let i = 0; i < 14; i++) k.box(0.012, -0.56 + i * 0.085, 0.022, 0.05, 0.034, 0.004, y, { rz: 0.6, b: 0.001 }); for (const v of [-0.34, 0.02]) { k.cyl(0.03, v, 0.03, 0.05, 0.016, st, { rx: Math.PI / 2, seg: 16 }).cyl(0.03, v, 0.036, 0.016, 0.02, d, { rx: Math.PI / 2 }); for (let i = 0; i < 10; i++) { const a = i * 0.628; k.box(0.03 + Math.cos(a) * 0.053, v + 0.003 + Math.sin(a) * 0.053, 0.03, 0.014, 0.012, 0.014, st, { rz: a, b: 0.002 }); } } }
    else { k.box(0, -0.03, 0, 3.4, 0.06, 0.04, d, { b: 0.004 }); for (let i = 0; i < 40; i++) k.box(-1.6 + i * 0.085, -0.03, 0.022, 0.034, 0.05, 0.004, y, { rz: 0.6, b: 0.001 }); } },
  'goal-hogs'(k, side) { const cr = '#fff1d6', pk = '#ff2470', te = '#17c7bd';
    if (side) { k.cyl(0.014, -0.6, 0, 0.021, 1.2, cr, { seg: 12 }); for (let i = 0; i < 3; i++) k.cyl(0.014, -0.4 + i * 0.3, 0, 0.0225, 0.05, i % 2 ? te : pk, { seg: 12 }); for (let i = 0; i < 9; i++) k.line([0.014, 0.5 - i * 0.12, -0.01], [0.075 - i * 0.005, 0.56 - i * 0.12, -0.05], 0.0016, '#efe0ff'); }        // a goal post and its net: the picture IS the goal
    else { k.cyl(0, -1.712, 0, 0.021, 3.4, cr, { rz: Math.PI / 2, seg: 12 }); for (let i = 0; i < 44; i++) k.line([-1.6 + i * 0.075, -0.01, -0.01], [-1.565 + i * 0.075, -0.075, -0.05], 0.0014, '#efe0ff').line([-1.53 + i * 0.075, -0.01, -0.01], [-1.565 + i * 0.075, -0.075, -0.05], 0.0014, '#efe0ff'); } },
  'silent-night-shift'(k, side) { const red = '#a5322a', cr = '#f4ead0', go = '#d9a83c', gr = '#2c5b3a', b = ['#ff4d3c', '#ffd24d', '#4dffb0'];
    if (side) { for (let i = 0; i < 20; i++) k.box(0.01, -0.6 + i * 0.06, 0, 0.04, 0.06, 0.04, i % 2 ? red : cr, { b: 0.006 }); for (let i = 0; i < 10; i++) k.ball(0.034, -0.52 + i * 0.105, 0.022, 0.008, b[i % 3], { lit: 1.8 }); }
    else { for (let i = 0; i < 60; i++) k.cone(-1.6 + i * 0.055, -0.05 - (i % 3) * 0.006, 0, 0.034, 0.055, i % 2 ? gr : '#347047', { rx: Math.PI * 0.8 + (i % 5) * 0.1, seg: 6 }); for (let i = 0; i < 30; i++) { k.ball(-1.58 + i * 0.11, -0.062 - (i % 2) * 0.01, 0.03, 0.009, b[i % 3], { lit: 1.8 }); if (i % 5 === 2) k.ball(-1.55 + i * 0.11, -0.085, 0.02, 0.018, i % 2 ? red : go); } for (let i = 0; i < 34; i++) k.ball(-1.6 + i * 0.098, 0.0, 0.01, 0.03 + (i % 3) * 0.006, '#eef6fb'); } },
  'zap-n-clancy'(k, side) { const w = '#8f5a3c', gr = '#b6ff3a', or = '#ff8a1f', pu = '#5b2b9e';
    if (side) { for (let i = 0; i < 6; i++) k.box(0.004 + (i % 2) * 0.008, -0.6 + i * 0.19, 0, 0.05, 0.2, 0.03, i % 2 ? w : '#7a4a30', { rz: (i % 3 - 1) * 0.05, b: 0.005 }); k.box(0.045, 0.1, 0.03, 0.09, 0.05, 0.008, or, { rz: 0.2, b: 0.004 }).box(0.05, 0.02, 0.03, 0.08, 0.045, 0.008, pu, { rz: -0.15, b: 0.004 }); for (let i = 0; i < 4; i++) k.ball(0.03 + (i % 2) * 0.02, -0.5 + i * 0.05, 0.03, 0.012 + i % 2 * 0.006, gr, { lit: 1 }); }
    else { for (let i = 0; i < 14; i++) k.box(-1.6 + i * 0.25, -0.03, 0, 0.26, 0.05, 0.03, i % 2 ? w : '#7a4a30', { rz: (i % 3 - 1) * 0.025, b: 0.005 }); for (let i = 0; i < 26; i++) k.cone(-1.58 + i * 0.128, -0.08 - (i % 4) * 0.012, 0.01, 0.014, 0.07 + (i % 3) * 0.02, gr, { rx: Math.PI, lit: 0.9 }); } },
  strays(k, side) { const c = ['#ff7ad0', '#5ce0ff', '#ffd27a', '#b28cff'];
    if (side) for (let i = 0; i < 18; i++) k.cone(0.0 + (i % 3) * 0.012, -0.6 + i * 0.066, (i % 2) * 0.02, 0.016 + (i % 4) * 0.004, 0.1 + (i % 3) * 0.03, c[i % 4], { rz: -0.5 - (i % 4) * 0.25, seg: 5, lit: i % 3 ? 0 : 0.9 });
    else for (let i = 0; i < 50; i++) k.cone(-1.6 + i * 0.066, -0.05 - (i % 3) * 0.012, (i % 2) * 0.02, 0.018, 0.09 + (i % 4) * 0.018, c[i % 4], { rx: Math.PI, rz: (i % 5 - 2) * 0.12, seg: 5, lit: i % 4 ? 0 : 0.9 }); },
};

export function createTrain(host, assets, { onPick = () => {}, onCar = () => {}, colin = null } = {}) {
  const cv = document.createElement('canvas'); cv.className = 'lineup train off'; document.body.appendChild(cv);
  const ui = document.createElement('div'); ui.className = 'train-ui off'; document.body.appendChild(ui);
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  let dpr = Math.min(devicePixelRatio || 1, 2); renderer.setPixelRatio(dpr); renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(TRAIN.fov, 1, 0.12, 140); scene.add(camera);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x6a5878, 2.5), key = new THREE.DirectionalLight(0xffffff, 2.0), rim = new THREE.DirectionalLight(0xffffff, 2.2); scene.add(hemi, key, key.target, rim, rim.target);
  const spots = [0, 1].map(() => { const p = new THREE.PointLight(0xffffff, 8, 9, 1.8); scene.add(p); return p; });
  scene.fog = new THREE.Fog(0x8a6ab8, 26, 82);
  const paint = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }), glow = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  const halo = HALO();
  const bySlug = new Map(assets.map(a => [a.slug, a]));
  const S = { on: false, paused: false, dead: false, ground: 0, below: 14, restH: 0, exitUntil: 0, car: -1, sel: null, x: 0, wantX: 0, fling: 0, drag: null, roll: 0, t: 0, fly: null, cam: null, k: 1, spin: 0 };

  // ---- the cars ----
  const cars = []; let at = 0;
  const batch = (k, g) => { if (k.s.p.length) { const m = new THREE.Mesh(k.s.geometry(), paint); m.matrixAutoUpdate = false; g.add(m); } if (k.g.p.length) { const m = new THREE.Mesh(k.g.geometry(), glow); m.matrixAutoUpdate = false; g.add(m); } };
  const points = (list, g, mat = halo) => { if (!list.length) return null; const q = new THREE.BufferGeometry(), c = new THREE.Color(), col = [];
    for (const h of list) { c.set(h[4]).multiplyScalar(h[5]); col.push(c.r, c.g, c.b); }
    q.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(h => h.slice(0, 3)), 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); q.setAttribute('aS', new THREE.Float32BufferAttribute(list.map(h => h[3]), 1));
    const p = new THREE.Points(q, mat); p.renderOrder = 5; g.add(p); return p; };
  for (const def of CARS) {
    const cast = def.cast.filter(c => bySlug.has(c.slug)); if (!cast.length) continue;
    const car = { def, i: cars.length, x0: at, L: def.L, g: new THREE.Group(), body: new THREE.Group(), open: 0, from: 0.5, want: 0, built: false, load: 0, seen: 0, near: 0, halos: null, fires: null };
    car.g.position.x = at; car.g.add(car.body); scene.add(car.g);
    car.cast = cast.map(c => ({ c: bySlug.get(c.slug), p: c, car, x: c.x, z: c.z, y: c.y || 0, yaw: c.yaw || 0, h: new THREE.Group(), out: 0, wantOut: 0, spin: 0, turn: 0, sq: 0, sv: 0, pop: 0, ready: false, act: 3 + Math.random() * 9, busy: 0, asm: null }));
    cars.push(car); at += def.L + TRAIN.gap;
  }
  const trainEnd = at - TRAIN.gap;
  const carAt = x => { let b = 0; cars.forEach((c, i) => { if (x > c.x0 - TRAIN.gap / 2) b = i; }); return b; };

  const panelGeo = new THREE.BoxGeometry(1, 1, 1);
  function build(car) {                        // inside, outside and folding side; built the first time you come near
    if (car.built) return; car.built = true;
    const k = new Kit(), t = car.def.t; shell(k, car.L, t); car.def.build(k, car.L); batch(k, car.body); car.halos = points(k.halos, car.body);
    car.fires = k.fires.map(f => { const g = new THREE.Group(); g.position.set(f[0], f[1], f[2]); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(FLAME, i % 2 ? FL1 : FL2); m.userData.i = i; g.add(m); } g.scale.setScalar(f[3]); car.body.add(g); points([[f[0], f[1] + 0.3, f[2], 3.4, '#ff8a3c', 0.55]], car.body); return g; });
    const n = car.cols = Math.round(car.L / TRAIN.panel), w = car.L / n, rows = [1.36, 1.28, IN.high - 2.64], uv = [];
    const mat = new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.05, color: 0xffffff });
    mat.map = livery(car.def, null); mat.emissive = new THREE.Color(0xffffff); mat.emissiveMap = mat.map; mat.emissiveIntensity = 0.28;
    if (car.def.logo) { const im = new Image(); im.onload = () => { mat.map.dispose(); mat.map = mat.emissiveMap = livery(car.def, im); mat.needsUpdate = true; }; im.src = abs(car.def.logo); }
    mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aUv;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = uv * aUv.zw + aUv.xy; vEmissiveMapUv = vMapUv;'); };
    mat.customProgramCacheKey = () => 'panel';
    const g = panelGeo.clone(), mesh = car.panels = new THREE.InstancedMesh(g, mat, n * 3); mesh.frustumCulled = false;
    const y0 = [IN.high - rows[0], rows[2], 0]; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) uv.push(i / n, y0[r] / IN.high, 1 / n, rows[r] / IN.high);
    g.setAttribute('aUv', new THREE.InstancedBufferAttribute(new Float32Array(uv), 4)); car.pw = w; car.rows = rows; car.body.add(mesh); fold(car, 0);
    if (car.def.sleigh) { const q = car.def.sleigh; loadCharacter(abs(q.glb)).then(({ model }) => { shrink(model); const b = skinnedBounds(model), z = b.getSize(V()), k2 = q.len / Math.max(z.x, z.z); model.position.sub(b.getCenter(V())).setY(-b.min.y); const h = new THREE.Group(); h.add(model); h.scale.setScalar(k2); h.position.set(q.x, 0.04, q.z); h.rotation.y = q.yaw; car.body.add(h); }).catch(() => {}); }
  }
  const FLAME = new THREE.ConeGeometry(0.16, 0.7, 6).translate(0, 0.35, 0), FL1 = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff7a1f').multiplyScalar(1.4), toneMapped: false }), FL2 = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd24d').multiplyScalar(1.5), toneMapped: false });
  /* THE FOLD. For each column: the middle panel folds up against the top one, the pair swings out and up
     past vertical to lie back over the roof, and the bottom panel drops outward to become the deck. */
  const mX = V(1, 0, 0), mY = V(), mZ = V(), mP = V(), mM = new THREE.Matrix4(), mS = V();
  function fold(car, o) {
    const zw = IN.depth + 0.17, n = car.cols, [ha, hb, hc] = car.rows, put = (i, y, z, a, h, up, th) => {   // hinge at y,z; `a` = angle from hanging straight down (0) or standing (up)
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

  // ---- the engine at the front and the lamp at the back; wheels under everything ----
  { const k = new Kit(), g = new THREE.Group(), p = '#8a2cf2', d = '#1c1428', gr = '#22b14c', st = '#8a8398'; g.position.x = -8.7; scene.add(g);
    k.box(4.1, -0.3, 0, 7.8, 0.4, 3.4, d, { b: 0.08 }).cyl(3.0, -0.1, 0, 1.45, 4.6, p, { rz: Math.PI / 2, seg: 20 }).cyl(0.62, 2.14, 0, 1.5, 0.24, gr, { rz: Math.PI / 2, seg: 20 }).cyl(0.42, 2.06, 0, 1.1, 0.3, d, { rz: Math.PI / 2, seg: 20 }).cyl(0.2, 2.0, 0, 0.42, 0.3, '#fff6d0', { rz: Math.PI / 2, lit: 2, seg: 16 }).glow(0, 2.15, 0, 6, '#fff0c0', 0.9);
    for (const x of [1.8, 3.2, 4.6]) k.cyl(x, 2.14, 0, 1.5, 0.12, st, { rz: Math.PI / 2, seg: 20 }); k.cyl(1.8, 3.4, 0, 0.3, 1.0, d, { r1: 0.45 }).cyl(3.4, 3.5, 0, 0.4, 0.4, gr);
    k.box(6.7, 0, 0, 2.6, 3.9, 3.3, p, { b: 0.12 }).box(6.7, 3.9, 0, 3.0, 0.2, 3.7, d, { b: 0.08 }).box(6.7, 2.1, 1.62, 1.5, 1.1, 0.1, '#ffd98a', { lit: 1.1 }).glow(6.7, 2.6, 1.8, 2.6, '#ffd98a', 0.4).box(6.7, 0.5, 1.66, 2.0, 0.3, 0.06, gr); k.cone(-0.35, -0.8, 0, 1.6, 1.2, st, { rz: Math.PI / 2, seg: 4, rx: 0.785 });
    batch(k, g); points(k.halos, g); }
  { const k = new Kit(), g = new THREE.Group(); g.position.x = trainEnd; scene.add(g); k.box(0.9, -0.3, 0, 1.8, 0.24, 3.6, '#26103f').ball(1.7, 0.5, 1.3, 0.14, '#ff3b4a', { lit: 2 }).glow(1.7, 0.64, 1.3, 2.4, '#ff3b4a', 0.8).line([1.7, 0, 1.3], [1.7, 0.5, 1.3], 0.03, '#8a8398'); for (const z of [-1.7, 1.7]) k.line([0.1, 0.9, z], [1.75, 0.9, z], 0.04, '#d9a441').line([1.75, 0, z], [1.75, 0.9, z], 0.04, '#d9a441'); batch(k, g); points(k.halos, g); }
  const wheelK = new Kit(); wheelK.cyl(0, -0.08, 0, 0.42, 0.16, '#3a3446', { rx: Math.PI / 2, seg: 18 }).cyl(0, -0.11, 0, 0.12, 0.22, '#8a8398', { rx: Math.PI / 2, seg: 8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.2832; wheelK.box(Math.cos(a) * 0.22, Math.sin(a) * 0.22 - 0.035, 0.07, 0.26, 0.07, 0.05, '#6a6478', { rz: a }); }
  const wheelX = []; for (const c of [{ x0: -8.7, L: 7.8 }, ...cars]) for (const e of [1.1, 2.3, c.L - 2.3, c.L - 1.1]) wheelX.push(c.x0 + e);
  const wheels = new THREE.InstancedMesh(wheelK.s.geometry(), paint, wheelX.length * 2); wheels.frustumCulled = false; scene.add(wheels);
  const sleeperK = new Kit(); sleeperK.box(0, 0, 0, 0.3, 0.12, 4.0, '#4a3c3c', { b: 0.03 }); const sleepers = new THREE.InstancedMesh(sleeperK.s.geometry(), paint, 90); sleepers.frustumCulled = false; scene.add(sleepers);
  const railK = new Kit(); for (const z of [-1.4, 1.4]) railK.box(0, 0, z, 120, 0.12, 0.09, '#a8a0b4', { b: 0.02 }); const rails = new THREE.Group(); batch(railK, rails); scene.add(rails);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 130).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x334455, roughness: 1 })); ground.position.set(0, -1.62, -46); scene.add(ground);
  const skid = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 0.12), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.35 }), 60); skid.frustumCulled = false; scene.add(skid);   // streaks on the ground: the speed

  // ---- the sky ----
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, dC: { value: new THREE.Color() }, d: { value: new THREE.Vector4() }, star: { value: 0 }, t: { value: 0 }, asp: { value: 1 } },
    vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy * 2., .9999, 1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 a, b, c, dC; uniform vec4 d; uniform float star, t, asp; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main(){ float y = v.y; vec3 s = mix(c, b, smoothstep(.28, .62, y)); s = mix(s, a, smoothstep(.5, 1., y)); vec2 q = vec2((v.x - d.x) * asp, y - (1. - d.y)); float r = length(q); s = mix(s, dC, smoothstep(d.z, d.z - .004, r)); s += dC * .28 * exp(-max(0., r - d.z) * 7.);
vec2 g = vec2(v.x * asp, y) * 46., i = floor(g); float n = h(i); vec2 f = fract(g) - .5 - (vec2(h(i + 3.), h(i + 7.)) - .5) * .7; s += star * smoothstep(.55, .95, y) * step(.86, n) * smoothstep(.09, .0, length(f)) * (.6 + .4 * sin(t * 2. + n * 60.)); gl_FragColor = vec4(s, 1.);
#include <colorspace_fragment>
}` })); sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);

  // ---- the landscape: one pool of blocks, folded from one world into the next ----
  const unitCone = new THREE.ConeGeometry(1, 1, 5), litMat = new THREE.MeshBasicMaterial({ toneMapped: false }), landMat = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true });
  const W = { from: null, to: null, m: 1, pools: {}, col: {} };
  for (const [kind, geo, mat] of [['box', panelGeo, landMat], ['cone', unitCone, landMat], ['lit', panelGeo, litMat]]) { const im = new THREE.InstancedMesh(geo, mat, POOL[kind]); im.frustumCulled = false; im.setColorAt(0, new THREE.Color()); scene.add(im); W.pools[kind] = im; }
  const lq = new THREE.Quaternion(), le = new THREE.Euler(), lp = V(), ls = V(), lm = new THREE.Matrix4(), lc = new THREE.Color();
  const near = (a, b) => { let d = b - a; if (d > LOOP / 2) d -= LOOP; if (d < -LOOP / 2) d += LOOP; return d; };
  function world(keyName, now) { const L = land(keyName); if (W.to === L) return; W.from = W.to && !now ? W.to : L; W.to = L; W.m = W.from === L ? 1 : 0; W.dirty = true; }
  function landStep(dt) {
    const moving = W.m < 1 || W.dirty; W.m = Math.min(1, W.m + dt / 1.9);
    for (const kind in W.pools) { const im = W.pools[kind], A = W.from.out[kind], B = W.to.out[kind];
      for (let i = 0; i < B.length; i++) { const a = A[i], b = B[i], lag = (i * 0.618 % 1) * 0.5, m = W.m >= 1 ? 1 : ease(clamp((W.m * 1.5 - lag), 0, 1));
        let x = (a.x + near(a.x, b.x) * m + S.roll - S.x) % LOOP; if (x < -LOOP / 2) x += LOOP; if (x > LOOP / 2) x -= LOOP; const lift = m < 1 && m > 0 ? Math.sin(m * Math.PI) : 0;
        lp.set(x + S.x, mix(a.y, b.y, m) + lift * (3 + i % 5), mix(a.z, b.z, m)); le.set(mix(a.rx, b.rx, m) + lift * 2, mix(a.ry, b.ry, m) + lift * 3, mix(a.rz, b.rz, m)); const q = 1 - lift * 0.55;
        im.setMatrixAt(i, lm.compose(lp, lq.setFromEuler(le), ls.set(mix(a.w, b.w, m) * q, mix(a.h, b.h, m) * q, mix(a.d, b.d, m) * q)));
        if (moving) { lc.copy(a.col).lerp(b.col, m); if (kind === 'lit') lc.multiplyScalar(1.5); im.setColorAt(i, lc); } }
      im.instanceMatrix.needsUpdate = true; if (moving) im.instanceColor.needsUpdate = true; }
    if (moving) { const e = ease(W.m), f = W.from, t = W.to, u = sky.material.uniforms, L = (o, p, q) => { o.set(p).lerp(lc.set(q), e); return o; }; L(u.a.value, f.top, t.top); L(u.b.value, f.mid, t.mid); L(u.c.value, f.low, t.low); L(u.dC.value, f.disc[0], t.disc[0]); u.d.value.set(mix(f.disc[1], t.disc[1], e), mix(f.disc[2], t.disc[2], e), mix(f.disc[3], t.disc[3], e), 0); u.star.value = mix(f.star, t.star, e);
      L(scene.fog.color, f.fog, t.fog); L(ground.material.color, f.ground, t.ground); L(hemi.groundColor, f.ground, t.ground); L(dust.material.uniforms.uC.value, f.dust[0], t.dust[0]); dust.material.uniforms.uA.value = mix(f.dust[1], t.dust[1], e); dust.fall = mix(f.dust[2], t.dust[2], e); W.dirty = false; }
  }
  // what is in the air: embers, confetti, snow
  const dust = (() => { const n = 260, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * 34; p[i * 3 + 1] = Math.random() * 12; p[i * 3 + 2] = -14 + Math.random() * 11.6; s[i] = 0.03 + Math.random() * 0.05; } g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.BufferAttribute(s, 1));
    const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uPx: { value: 500 }, uX: { value: 0 }, uY: { value: 0 }, uCam: { value: 0 }, uC: { value: new THREE.Color() }, uA: { value: 0.5 } },
      vertexShader: 'attribute float aS; uniform float uPx, uX, uY, uCam; void main(){ vec3 p = position; p.x = mod(p.x + uX - uCam + sin(uY + p.y * 3.) * .4, 34.) - 17. + uCam; p.y = mod(p.y - uY, 12.) - 2.; if (p.z > -2.2 && p.z < 2.4 && p.y < 4.3) p.y = -40.; vec4 q = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * q; gl_PointSize = aS * uPx / -q.z; }',
      fragmentShader: 'uniform vec3 uC; uniform float uA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(uC, uA * smoothstep(1., .5, d)); }' })); m.frustumCulled = false; m.fall = 0; scene.add(m); return m; })();

  // the whale, when you are up in Korajin's sky
  const whale = new THREE.Group(); whale.visible = false; scene.add(whale); let whaleLoad = null;

  // ---- the frame round the picture ----
  const frames = new Map(), frameOf = keyName => { if (!frames.has(keyName)) { const g = ['l', 'r', 't'].map(s => { const k = new Kit(), q = new THREE.Group(); FRAMES[keyName](k, s !== 't'); batch(k, q); if (s === 'r') q.rotation.y = Math.PI; const w = new THREE.Group(); w.add(q); camera.add(w); w.visible = false; return w; }); frames.set(keyName, { g, k: 0 }); } return frames.get(keyName); };
  let frameKey = null;
  function frameStep(dt) {
    const d = 1.6, h = 2 * d * Math.tan(TRAIN.fov * Math.PI / 360), w = h * camera.aspect, up = clamp(h * (S.top / (S.hpx || 1)), 0, h);
    for (const [n, f] of frames) { const on = n === frameKey && S.on; f.k = clamp(f.k + (on ? dt / 1.1 : -dt / 0.6), on ? -0.25 : 0, 1); const e = on ? back(clamp(f.k, 0, 1)) : ease(clamp(f.k, 0, 1)), away = 1 - e;
      f.g.forEach((o, i) => { o.visible = f.k > 0.001; if (!o.visible) return; o.scale.setScalar(h); if (i < 2) { const s = i ? 1 : -1; o.position.set(s * (w / 2 + away * h * 0.16), -away * h * 0.25, -d); o.rotation.set(away * 1.2, s * away * -1.4, 0); } else { o.position.set(0, h / 2 + away * h * 0.14, -d); o.rotation.set(away * 1.6, 0, 0); } }); }
  }

  // ---- the people ----
  const LOCO = /walk|run|jog|sprint|strafe|idle|calm|^sit$|s_sit|stance|coast|crouch|cover|ledge|hang|swim|climb|driv|rifle|cinema|fall|land|lay|death|die|hit_|damage|getup|get_up|turn|enter|exit|air|pistol|draw/i;
  const PARTY = /^(t_wave|t_happy|wave|waving|happy|d_\w+|hiphop|samba|silly|cheer|proud|meditate|cartwheel|kickflip|talk|nod|greet|bow|roar|flex|e_look|eat|look)/i;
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
      if (still) { s.asm = chunky(ch.model, tall); ch.model.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); }
      if (s.idle) { const act = ch.mixer.existingAction(s.idle) || play(ch.mixer, s.idle, { fade: 0 }); act.time = Math.random() * s.idle.duration; s.now = s.idle; }
      s.h.add(ch.model); const sh = s.sh = new THREE.Mesh(BLOB, BLOBM); sh.scale.setScalar(clamp((b.max.x - b.min.x) * k * 0.55, 0.25, 1.2)); s.car.body.add(sh); s.car.body.add(s.h); s.h.visible = false; s.pop = 0; s.ready = true;
    } catch (e) { console.warn('train', a.slug, e); }
  }
  const BLOB = new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), BLOBM = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(10,4,20,.62)'); q.addColorStop(1, 'rgba(10,4,20,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }); })();
  async function board(car) {
    build(car); if (car.load) return; car.load = 1; const mid = S.sel ? car.cast.find(s => s.c.slug === S.sel)?.x ?? car.L / 2 : clamp(S.wantX - car.x0, 0, car.L), q = [...car.cast].sort((a, b) => Math.abs(a.x - mid) - Math.abs(b.x - mid)); let i = 0;
    await Promise.all(Array.from({ length: TRAIN.par }, async () => { while (i < q.length && car.load) await ride(q[i++]); })); if (car.load) car.load = 2;
    for (const c of cars) { if (S.dead) return; if (!c.built) { build(c); c.g.visible = false; await new Promise(r => setTimeout(r, 250)); } }   // the rest of the train, a car at a time, so a ride down it is past painted cars
    const next = cars[car.i + 1]; if (next && car.i === S.car) { build(next); for (const s of next.cast.slice(0, 6)) prefetchGLB(abs(s.c.glb)).catch(() => {}); }
  }
  function leave(car) { if (!car.load) return; car.load = 0; for (const s of car.cast) { if (!s.ch) continue; s.ch.mixer.stopAllAction(); s.h.removeFromParent(); s.sh?.removeFromParent(); s.ch.model.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { for (const k in m) if (m[k]?.isTexture) m[k].dispose(); m.dispose(); } o.skeleton?.dispose?.(); } }); s.h.clear(); s.ch = null; s.ready = false; s.pop = 0; s.out = s.wantOut = 0; } }

  const find = slug => { for (const c of cars) for (const s of c.cast) if (s.c.slug === slug) return s; return null; };
  const setClip = (s, c, o) => { if (!s.ch || !c || (s.now === c && !o?.once)) return; s.now = c; play(s.ch.mixer, c, { fade: 0.28, ...o }); };
  function react(s, big) {                     // a poke: they squash and spring, and do one of their moves
    s.sv += big ? 5 : 3.4; if (s.asm) { s.asmGo = 0; return; } const set = big && s.tricks.length ? s.tricks : s.party.length ? s.party : s.tricks; if (!set.length || s.busy > 0) return;
    s.pick = ((s.pick ?? Math.random() * set.length | 0) + 1) % set.length; const c = set[s.pick]; setClip(s, c, { once: true }); s.busy = Math.min(c.duration, 6);
  }
  function person(s, dt, live) {
    if (!s.ready) return; const vis = live; s.h.visible = s.sh.visible = vis; if (!vis) return;
    s.pop = Math.min(1, s.pop + dt / 0.55); const p = back(s.pop);
    if (s.asm) { s.asmGo = Math.min(1, (s.asmGo ?? 0) + dt / 1.7); s.asm.value = s.asmGo; }
    // stepping out onto the deck, and back
    const o0 = s.out; s.out = clamp(s.out + Math.sign(s.wantOut - s.out) * dt / 0.7, 0, 1); if (Math.abs(s.out - s.wantOut) < dt) s.out = s.wantOut; const moving = s.out !== o0, e = ease(s.out), tz = IN.depth + 0.75;
    if (moving && !s.wasMoving) { s.busy = 0; if (s.walk && !s.p.sit) setClip(s, s.walk); else setClip(s, s.stand); } if (!moving && s.wasMoving) setClip(s, s.wantOut ? s.stand : s.idle); s.wasMoving = moving;
    if (!moving && s.out === 1 && s.greet) { s.greet = false; react(s, false); }
    if (s.busy > 0 && (s.busy -= dt) <= 0.25) { s.busy = 0; setClip(s, s.out > 0.5 ? s.stand : s.idle); }
    if (!s.out && !s.busy && !moving && (s.act -= dt) < 0) { s.act = 7 + Math.random() * 14; if (s.party.length && !s.p.sit && !S.sel) react(s, false), s.sv = 0; }
    s.sv += (-s.sq * 190 - s.sv * 9) * dt; s.sq += s.sv * dt; s.turn += s.spin * dt; s.spin *= Math.exp(-2.2 * dt); if (!S.drag?.who) { const home = Math.round(s.turn / 6.2832) * 6.2832; if (Math.abs(s.spin) < 2.5) s.turn = damp(s.turn, home, 2.4, dt); }
    const hov = s.p.hover ? Math.sin(S.t * 1.7 + s.x) * 0.13 * s.p.hover + 0.02 : s.asm ? Math.abs(Math.sin(S.t * 1.3 + s.x)) * 0.012 : 0, hop = s.walk && !s.p.sit ? 0 : Math.sin(e * Math.PI) * 0.45;
    const y0 = (s.p.y || 0) * (s.p.hover ? 1 : 1 - e) + mix(s.seat, 0, s.idle === s.stand ? 1 : e), dir = s.wantOut ? 0 : Math.PI, face = moving && s.walk && !s.p.sit ? dir : mix(s.p.yaw || 0, 0, e);
    s.yaw = damp(s.yaw, face, 9, dt); s.h.position.set(s.x, y0 + hov + hop + 0.035, mix(s.z, tz, e)); s.h.rotation.set(s.p.hover ? Math.sin(S.t * 1.1 + s.x) * 0.08 : 0, s.yaw + s.turn, s.p.hover ? Math.sin(S.t * 0.9 + s.x * 2) * 0.07 : 0);
    const q = clamp(s.sq * 0.5, -0.3, 0.3); s.h.scale.set(p * (1 - q * 0.5), p * (1 + q), p * (1 - q * 0.5)); s.sh.position.set(s.x, 0.05 + (s.p.y && !s.p.hover ? s.p.y * (1 - e) : 0), s.h.position.z);
    s.ch.mixer.update(dt);
  }

  // ---- the camera ----
  const size = () => ({ w: cv.clientWidth || 1, h: cv.clientHeight || 1 });
  const dist = high => high / (2 * Math.tan(TRAIN.fov * Math.PI / 360));
  function goal() {                            // where the lens wants to be
    const tallView = camera.aspect < 1, s = S.sel && find(S.sel);
    if (s) { const h = s.tall || s.c.h || 1.75, hv = tallView ? 0.62 : 0.8, high = Math.max(h / hv * 1.12, 1.5) + (tallView ? 0.2 : 0), D = Math.max(dist(high), dist(h * 1.05 / camera.aspect * 0.8)), y = (s.p.hover ? s.p.y || 0 : 0) + h * 0.5, x = s.car.x0 + s.x; return { x, y: y + h * 0.12, z: IN.depth + 0.75 + D, lx: x, ly: y - high * (tallView ? 0.11 : 0.04), lz: IN.depth + 0.75 }; }
    const high = TRAIN.high[tallView ? 0 : 1], D = dist(high); return { x: S.x, y: 2.35, z: D + 1.1, lx: S.x, ly: TRAIN.look - (tallView ? 0.05 : 0), lz: 0 };
  }
  function cameraStep(dt) {
    const g = goal(), c = S.cam || (S.cam = { ...g });
    if (S.fly) {                               // running along the outside of the train to another car
      const f = S.fly; f.t = Math.min(1, f.t + dt / f.d); const e = f.t < 0.5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2, a = Math.sin(e * Math.PI); S.x = mix(f.a, f.b, e); S.wantX = S.x;
      c.x = S.x - a * f.s * 1.6; c.lx = S.x + a * f.s * 3.2; c.y = 2.35 + a * 1.5; c.ly = TRAIN.look + a * 0.35; c.z = mix(f.z, g.z, e) + a * Math.min(7, f.far * 0.16); c.lz = 0; if (f.t >= 1) S.fly = null;
    } else for (const n in g) c[n] = damp(c[n], g[n], S.sel ? 5 : 6.5, dt);
    const sway = Math.sin(S.t * 0.35) * (S.sel ? 0.05 : 0.22); camera.position.set(c.x + sway, c.y + Math.sin(S.t * 7.3) * 0.004, c.z); camera.lookAt(c.lx, c.ly, c.lz); camera.rotation.z += Math.sin(S.t * 0.9) * 0.0022;
  }
  function go(i, x, now) {                     // to a car (and a place in it)
    i = clamp(i, 0, cars.length - 1); const c = cars[i], half = Math.min(c.L / 2, (TRAIN.high[camera.aspect < 1 ? 0 : 1] * camera.aspect) / 2 - 0.5), tx = x ?? (c.x0 + (camera.aspect < 1 ? (c.def.stop ?? c.L * 0.45) : c.L / 2)), to = clamp(tx, c.x0 + half, c.x0 + c.L - half);
    const far = Math.abs(to - S.x); if (now || !S.cam) { S.x = S.wantX = to; S.fly = null; S.cam = null; } else if (far > 5) S.fly = { a: S.x, b: to, t: 0, d: clamp(0.9 + far * 0.022, 1.1, 2.3), s: Math.sign(to - S.x), far, z: S.cam.z }; else S.wantX = to; S.fling = 0; enter(i);
  }
  function enter(i) {
    if (S.car === i) return; const old = S.car; S.car = i; const c = cars[i]; c.from = old < 0 ? 0.5 : old < i ? 0 : 1; c.seen = S.t; board(c); world(c.def.land, old < 0); frameOf(c.def.key); frameKey = c.def.key; tabs(); onCar(c.def); label();
    const kept = cars.filter(k => k.load && k !== c).sort((a, b) => Math.abs(b.i - i) - Math.abs(a.i - i)); while (kept.length >= TRAIN.keep) leave(kept.shift());
    if (c.def.key === 'korajin' && !whaleLoad) whaleLoad = loadCharacter(abs('models/assets/korajin_whale.glb')).then(({ model }) => { shrink(model); const b = skinnedBounds(model), z = b.getSize(V()); model.position.sub(b.getCenter(V())); whale.add(model); whale.scale.setScalar(9 / Math.max(z.x, z.z)); }).catch(() => {});
  }

  // ---- the glass: tabs, the car's name, and a card for whoever is out on the deck ----
  ui.innerHTML = `<div class="tr-name"></div><div class="tr-card"><button class="tr-x" aria-label="Back to the car">×</button><b></b><span></span><div class="tr-row"><button class="tr-prev" aria-label="Previous">‹</button><button class="tr-do">Show off</button><button class="tr-more">Look closer</button><button class="tr-next" aria-label="Next">›</button></div></div><div class="tr-tabs" role="tablist">${cars.map((c, i) => `<button role="tab" data-i="${i}" style="--a:${c.def.paint.bg};--b:${c.def.paint.ink === '#1c0f2e' ? '#ffb01f' : c.def.paint.ink}"><i></i>${c.def.name}</button>`).join('')}</div>`;
  const $ = q => ui.querySelector(q), card = $('.tr-card'), nameEl = $('.tr-name');
  function tabs() { ui.querySelectorAll('[data-i]').forEach(b => { const on = +b.dataset.i === S.car; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on) { const t = $('.tr-tabs'); t.scrollTo({ left: b.offsetLeft - t.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); } }); }
  function label() { const c = cars[S.car]; if (!c) return; nameEl.classList.remove('in'); void nameEl.offsetWidth; nameEl.style.setProperty('--b', c.def.paint.ink === '#1c0f2e' ? '#ffb01f' : c.def.paint.ink); nameEl.innerHTML = `<b>${c.def.name}</b><span>${c.def.sub ? c.def.sub : c.cast.length + ' aboard'}</span>`; nameEl.classList.add('in'); }
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[m]));
  function showCard() { const s = S.sel && find(S.sel); ui.classList.toggle('one', !!s); card.classList.toggle('on', !!s); if (!s) return; card.querySelector('b').textContent = s.c.title; card.querySelector('span').innerHTML = esc(s.c.notes?.[0] || s.c.from); $('.tr-do').textContent = s.asm || !s.c.clips ? 'Take it apart' : 'Show off'; }
  function select(slug, quiet) {
    const s = slug && find(slug), prev = S.sel && find(S.sel); if (prev && prev !== s) { prev.wantOut = 0; prev.busy = 0; } S.sel = s ? slug : null; S.fling = 0;
    if (s) { s.wantOut = 1; s.greet = true; s.act = 9; if (s.car.i !== S.car) go(s.car.i, s.car.x0 + s.x); else { S.wantX = S.x = s.car.x0 + s.x; S.fly = null; } } showCard(); if (!quiet) onPick(s ? slug : null);
  }
  const step = d => { const s = find(S.sel); if (!s) return; const l = [...s.car.cast].sort((a, b) => a.x - b.x), i = l.indexOf(s) + d; if (l[i]) select(l[i].c.slug); else { const c = cars[s.car.i + d]; if (c) { const m = [...c.cast].sort((a, b) => a.x - b.x); select(m[d > 0 ? 0 : m.length - 1].c.slug); } } };
  ui.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.i) { if (S.sel) select(null); go(+b.dataset.i); } else if (b.className === 'tr-x') select(null); else if (b.className === 'tr-prev') step(-1); else if (b.className === 'tr-next') step(1); else if (b.className === 'tr-do') { const s = find(S.sel); if (s) { s.busy = 0; react(s, true); } } else if (b.className === 'tr-more') onPick(S.sel, true); });

  // ---- hands on it ----
  const v = V(), hit = (x, y) => { const r = cv.getBoundingClientRect(); let best = null, bd = 1e9; const c = cars[S.car]; if (!c) return null; for (const s of c.cast) { if (!s.ready) continue; const h = s.tall * 0.5; v.set(c.x0 + s.h.position.x, s.h.position.y + h, s.h.position.z).project(camera); const sx = (v.x + 1) / 2 * r.width + r.left, sy = (1 - v.y) / 2 * r.height + r.top; v.set(c.x0 + s.h.position.x, s.h.position.y + h * 2, s.h.position.z).project(camera); const hp = Math.abs((1 - v.y) / 2 * r.height + r.top - sy) || 40, dx = Math.abs(sx - x) / (hp * 0.6 + 12), dy = Math.abs(sy - y) / (hp + 12); if (dx < 1 && dy < 1 && dx + dy - s.h.position.z * 0.12 < bd) { bd = dx + dy - s.h.position.z * 0.12; best = s; } } return best; };
  cv.addEventListener('pointerdown', e => { const who = S.sel && hit(e.clientX, e.clientY)?.c.slug === S.sel ? find(S.sel) : null; S.fling = 0; S.drag = { x: e.clientX, y: e.clientY, x0: S.x, lx: e.clientX, t: performance.now(), v: 0, moved: 0, who }; });
  const move = e => { const d = S.drag; if (!d) return; const now = performance.now(), dt = Math.max(1, now - d.t) / 1000, dx = e.clientX - d.lx, { w } = size(), m = TRAIN.high[camera.aspect < 1 ? 0 : 1] * camera.aspect / w; d.moved = Math.max(d.moved, Math.hypot(e.clientX - d.x, e.clientY - d.y)); d.lx = e.clientX; d.t = now;
    if (d.who) { d.who.turn += dx * 0.011; d.who.spin = d.who.spin * 0.5 + dx * 0.011 / dt * 0.5; return; }
    if (d.moved < 6 || S.fly) return; if (S.sel) { if (d.moved > 26) select(null); else return; } d.v = d.v * 0.6 - dx * m / dt * 0.4; S.x = S.wantX = clamp(S.x - dx * m * 1.05, -4, trainEnd + 0.5); };
  const up = e => { const d = S.drag; S.drag = null; if (!d) return; if (e.type === 'pointercancel') { S.fling = 0; return; }
    if (d.moved < 8) { const s = hit(e.clientX, e.clientY); if (s && s.c.slug === S.sel) react(s, true); else if (s) select(s.c.slug); else if (S.sel) select(null); return; }
    if (d.who) { if (performance.now() - d.t > 90) d.who.spin = 0; d.who.spin = clamp(d.who.spin, -26, 26); if (Math.abs(d.who.spin) > 9) d.who.sv += 2.5; return; } S.fling = performance.now() - d.t > 90 ? 0 : clamp(d.v, -26, 26); };
  addEventListener('pointermove', move, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  const keys = e => { if (!S.on || S.paused || /input|textarea/i.test(e.target.tagName)) return; const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { if (S.sel) step(d); else go(S.car + d); } else if (e.key === 'Escape' && S.sel) select(null); }; addEventListener('keydown', keys);

  function resize() {
    if (!S.restH || scrollY < 2) S.restH = S.ground; const w = innerWidth, room = Math.max(80, Math.round(S.restH || host.clientHeight * 0.55)), h = room + S.below; S.hpx = h; S.top = 0;
    if (cv.style.height !== h + 'px') cv.style.height = ui.style.height = h + 'px'; ui.classList.toggle('low', h < 430); const y = Math.round((S.ground || room) - room); cv.style.transform = ui.style.transform = `translateY(${y}px)`;
    if (cv.width === Math.round(w * dpr) && cv.height === Math.round(h * dpr)) return; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    const px = h * dpr / (2 * Math.tan(TRAIN.fov * Math.PI / 360)); halo.uniforms.uPx.value = dust.material.uniforms.uPx.value = px; sky.material.uniforms.asp.value = w / h;
  }

  // ---- every frame ----
  const cl = new THREE.Clock(), slow = { n: 0, t: 0 }, ca = new THREE.Color();
  function tick(dt) {
    S.t += dt; S.k = damp(S.k, S.fly ? 1.9 : 1, 2, dt); S.roll = (S.roll + TRAIN.speed * S.k * dt) % (LOOP * 1000);
    if (!S.drag && !S.fly && !S.sel) { if (S.fling) { S.wantX += S.fling * dt; S.x = S.wantX = clamp(S.wantX, -4, trainEnd + 0.5); S.fling *= Math.exp(-2.4 * dt); if (Math.abs(S.fling) < 0.1) S.fling = 0; } S.x = damp(S.x, S.wantX, 7, dt); }
    if (!S.fly && !S.sel) { const i = carAt(S.x); if (i !== S.car && S.car >= 0) enter(i); }
    cameraStep(dt); landStep(dt); frameStep(dt);
    const half = TRAIN.high[0] * Math.max(camera.aspect, 0.6) * (S.fly ? 1.6 : 0.75) + 2;
    for (const c of cars) {
      const inView = c.x0 < camera.position.x + half + 4 && c.x0 + c.L > camera.position.x - half - 4; if (inView && !c.built) build(c); c.g.visible = inView && c.built; const here = c.i === S.car && S.on;
      c.want = here && (c.cast.filter(s => s.ready).length >= Math.min(3, c.cast.length) || S.t - c.seen > 3.5) && (!S.fly || S.fly.t > 0.62) ? 1 : 0; const o0 = c.open; c.open = clamp(c.open + (c.want ? dt / 1.5 : -dt / 0.8), 0, 1); if (c.open !== o0 && c.built) fold(c, c.open);
      if (!c.g.visible) continue; c.body.position.y = Math.sin(S.t * 2.1 + c.i * 1.7) * 0.012 + Math.max(0, Math.sin(S.t * 5.2 + c.i)) * 0.006; for (const s of c.cast) person(s, dt, c.open > 0.02 && Math.abs(c.x0 + s.x - camera.position.x) < half + 1.5);
      for (const f of c.fires || []) f.children.forEach(m => { const i = m.userData.i, q = (S.t * (1.4 + i * 0.13) + i * 0.37) % 1; m.position.set(Math.cos(i * 2.1 + S.t) * 0.16 * (1 - q), q * 0.35, Math.sin(i * 2.6 - S.t) * 0.13 * (1 - q)); m.scale.set(1.1 - q, 0.5 + (1 - q) * 0.9, 1.1 - q); });
    }
    const d = cars[S.car]?.def; if (d) { const e = 1 - Math.exp(-3 * dt); key.color.lerp(ca.set(d.key1), e); rim.color.lerp(ca.set(d.rim), e); spots.forEach((p, i) => { p.color.lerp(ca.set(d.spot[i]), e); p.position.set(S.x + (i ? 2.6 : -2.6), 3.1, i ? 1.7 : -0.6); }); }
    const cx = camera.position.x; key.position.set(cx + 3, 7, 9); key.target.position.set(cx, 1, 0); rim.position.set(cx - 5, 5, -7); rim.target.position.set(cx, 1, 0); ground.position.x = rails.position.x = cx; rails.position.y = -1.36;
    const sp = 1.15, sh = S.roll % sp; for (let i = 0; i < 90; i++) sleepers.setMatrixAt(i, lm.makeTranslation(Math.round(cx / sp) * sp + (i - 45) * sp + sh, -1.5, 0)); sleepers.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 60; i++) { let x = (i * 7.31 + S.roll - cx) % 60; if (x < -30) x += 60; if (x > 30) x -= 60; skid.setMatrixAt(i, lm.compose(lp.set(cx + x, -1.58, 2.6 + (i * 0.73) % 4), lq.identity(), ls.set(0.8 + (i % 5) * 0.5, 1, 0.5 + (i % 3) * 0.6))); } skid.instanceMatrix.needsUpdate = true;
    le.set(0, 0, -S.roll / 0.42 * -1); lq.setFromEuler(le); wheelX.forEach((x, i) => { for (const z of [0, 1]) wheels.setMatrixAt(i * 2 + z, lm.compose(lp.set(x, -0.82, z ? 1.42 : -1.42), lq, ls.set(1, 1, 1))); }); wheels.instanceMatrix.needsUpdate = true;
    dust.material.uniforms.uX.value = S.roll * 0.55 % 34; dust.material.uniforms.uY.value += dt * (0.9 - dust.fall * 0.5) * (dust.fall < 0 ? 1 : -0.5); dust.material.uniforms.uCam.value = cx; sky.material.uniforms.t.value = S.t;
    whale.visible = W.to === land('sky') && whale.children.length > 0 && W.m > 0.5; if (whale.visible) { const q = (S.t * 0.045) % 1; whale.position.set(cx + 26 - q * 52, 6.4 + Math.sin(S.t * 0.5) * 0.5, -19); whale.rotation.set(Math.sin(S.t * 0.5) * 0.06, -Math.PI / 2 + 0.35, Math.sin(S.t * 0.7) * 0.05); }
  }
  function loop() {
    if (S.dead) return; requestAnimationFrame(loop); if ((!S.on && performance.now() > S.exitUntil) || S.paused || document.hidden) { cl.getDelta(); return; }
    const raw = cl.getDelta(), dt = Math.min(0.05, raw); resize(); tick(dt); renderer.render(scene, camera);
    if (S.on && raw < 0.25) { slow.n++; slow.t += raw; if (slow.n >= 50) { const f = slow.t / slow.n; if (f > 0.024 && dpr > 1) dpr = Math.max(1, dpr - 0.25); slow.n = slow.t = 0; } }
  }
  requestAnimationFrame(loop);

  const api = {
    canvas: cv,
    visible(on) { on = !!on; if (on === S.on) return; S.on = on; cv.classList.toggle('off', !on); ui.classList.toggle('off', !on); document.body.classList.toggle('train-on', on); if (on) { resize(); if (S.car < 0) { go(api.firstCar || 0, undefined, true); } } else { if (S.sel) select(null, true); S.exitUntil = performance.now() + 700; colin?.place?.(null); } },
    focus(slug) { if (slug === S.sel) return; if (!slug) { if (S.sel) select(null, true); return; } if (find(slug)) select(slug, true); },
    toGame(g) { const i = cars.findIndex(c => c.def.game === g || c.def.also?.includes(g)); if (i >= 0 && !S.sel) { if (S.car < 0) api.firstCar = i; else go(i); } },
    ground(y, below) { S.ground = y; if (below != null) S.below = Math.round(below); }, colinPx() {}, fog() {},
    pause(p) { p = !!p; if (p === S.paused) return; S.paused = p; cv.style.visibility = ui.style.visibility = p ? 'hidden' : ''; },
    destroy() { S.dead = true; S.on = false; document.body.classList.remove('train-on'); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', keys); cars.forEach(leave); renderer.dispose(); renderer.forceContextLoss?.(); cv.remove(); ui.remove(); },
    go, select, react, cars, find, _S: S, _camera: camera, _renderer: renderer, _scene: scene, _tick: tick,
  };
  return api;
}
