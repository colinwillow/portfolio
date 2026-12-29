// THE TRAIN'S CARS: one per game. Each entry says who rides in it and where, what the
// car is painted like outside, how its inside is built, and what goes past the windows.
//
// Nothing here is a model file. Interiors are boxes, tubes and cones pushed into two
// batches per car (lit paint, and light), so a whole room is two draw calls and no
// download. The landscape is one pool of blocks shared by every car: `LAND` gives each
// game an arrangement of the SAME blocks, and the train folds one into the next.
import * as THREE from '../vendor/three.module.min.js';

export const IN = { depth: 1.95, high: 4.1, bench: 0.5 };   // half the inside depth, ceiling, seat height (metres)

// ---- the kit ---------------------------------------------------------------
const v3 = (x, y, z) => new THREE.Vector3(x, y, z), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), C = new THREE.Color();
class Batch {
  constructor() { this.p = []; this.n = []; this.c = []; }
  tri(a, b, c, m, col, lo, hi) {
    const A = a.clone().applyMatrix4(m), B = b.clone().applyMatrix4(m), D = c.clone().applyMatrix4(m), N = B.clone().sub(A).cross(D.clone().sub(A)).normalize();
    for (const [w, l] of [[A, a], [B, b], [D, c]]) {
      const k = hi > lo ? 0.74 + 0.26 * (l.y - lo) / (hi - lo) : 1;    // darker toward its foot: contact shade, for free
      this.p.push(w.x, w.y, w.z); this.n.push(N.x, N.y, N.z); this.c.push(col.r * k, col.g * k, col.b * k);
    }
  }
  // a convex solid from its faces (each a ring of points round the origin): wound outward whichever way it was listed
  solid(faces, m, col) {
    let lo = 1e9, hi = -1e9; for (const f of faces) for (const q of f) { lo = Math.min(lo, q.y); hi = Math.max(hi, q.y); }
    for (const f of faces) {
      const mid = f.reduce((s, q) => s.add(q), v3(0, 0, 0)).divideScalar(f.length);
      const n = f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0])), ring = n.dot(mid) < 0 ? [...f].reverse() : f;
      for (let i = 1; i < ring.length - 1; i++) this.tri(ring[0], ring[i], ring[i + 1], m, col, lo, hi);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    return g;
  }
}
const chamfer = (w, h, d, b) => {              // a box with its edges taken off, which is what catches the light
  b = Math.min(b, w * 0.4, h * 0.4, d * 0.4); const S = [-1, 1], X = w / 2, Y = h / 2, Z = d / 2, F = [];
  const px = (x, y, z) => v3(x * X, y * (Y - b), z * (Z - b)), py = (x, y, z) => v3(x * (X - b), y * Y, z * (Z - b)), pz = (x, y, z) => v3(x * (X - b), y * (Y - b), z * Z);
  for (const s of S) {
    F.push([px(s, -1, -1), px(s, 1, -1), px(s, 1, 1), px(s, -1, 1)], [py(-1, s, -1), py(1, s, -1), py(1, s, 1), py(-1, s, 1)], [pz(-1, -1, s), pz(1, -1, s), pz(1, 1, s), pz(-1, 1, s)]);
    for (const t of S) { F.push([px(s, t, -1), px(s, t, 1), py(s, t, 1), py(s, t, -1)], [px(s, -1, t), px(s, 1, t), pz(s, 1, t), pz(s, -1, t)], [py(-1, s, t), py(1, s, t), pz(1, s, t), pz(-1, s, t)]);
      for (const u of S) F.push([px(s, t, u), py(s, t, u), pz(s, t, u)]); }
  }
  return F;
};
const tube = (r0, r1, h, seg) => {             // r0 at the foot, r1 at the top
  const F = [], at = (r, y, i) => v3(Math.cos(i / seg * 6.2832) * r, y, Math.sin(i / seg * 6.2832) * r), lo = [], hi = [];
  for (let i = 0; i < seg; i++) { const a = at(r0, -h / 2, i), b = at(r0, -h / 2, i + 1), c = at(r1, h / 2, i + 1), d = at(r1, h / 2, i);
    F.push(r1 < 1e-4 ? [a, b, c] : r0 < 1e-4 ? [a, c, d] : [a, b, c, d]); lo.push(a); hi.push(d); }
  if (r0 > 1e-4) F.push(lo); if (r1 > 1e-4) F.push(hi); return F;
};
const ico = r => { const g = new THREE.IcosahedronGeometry(r, 1).attributes.position, F = []; for (let i = 0; i < g.count; i += 3) F.push([0, 1, 2].map(k => v3().fromBufferAttribute(g, i + k))); return F; };
/** every shape stands on `y` (its foot) at x, z; `o` = { rx, ry, rz, lit, b, seg } */
export class Kit {
  constructor() { this.s = new Batch(); this.g = new Batch(); this.halos = []; this.fires = []; }
  put(F, x, y, z, h, col, o = {}) { EU.set(o.rx || 0, o.ry || 0, o.rz || 0); M.compose(v3(x, y + h / 2, z), Q.setFromEuler(EU), v3(1, 1, 1)); C.set(col); if (o.lit) C.multiplyScalar(o.lit); (o.lit ? this.g : this.s).solid(F, M, C.clone()); return this; }
  box(x, y, z, w, h, d, col, o = {}) { return this.put(chamfer(w, h, d, o.b ?? 0.03), x, y, z, h, col, o); }
  cyl(x, y, z, r, h, col, o = {}) { return this.put(tube(r, o.r1 ?? r, h, o.seg || 12), x, y, z, h, col, o); }
  cone(x, y, z, r, h, col, o = {}) { return this.put(tube(r, 0, h, o.seg || 8), x, y, z, h, col, o); }
  ball(x, y, z, r, col, o = {}) { return this.put(ico(r), x, y, z, r * 2, col, o); }
  glow(x, y, z, r, col, k = 1) { this.halos.push([x, y, z, r, col, k]); return this; }
  lamp(x, y, z, r, col, lit = 1.5) { return this.ball(x, y, z, r, col, { lit }).glow(x, y + r, z, r * 9, col, 0.5); }
  line(a, b, r, col, o = {}) {                 // a rod from a to b
    const A = v3(...a), B = v3(...b), d = B.clone().sub(A), h = d.length(); M.compose(A.add(B).multiplyScalar(0.5), Q.setFromUnitVectors(v3(0, 1, 0), d.normalize()), v3(1, 1, 1)); C.set(col); if (o.lit) C.multiplyScalar(o.lit);
    (o.lit ? this.g : this.s).solid(tube(r, r, h, 6), M, C.clone()); return this;
  }
  string(x0, x1, y, z, sag, n, cols, lit = 1.6) {   // a string of lights
    let last = null; for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, yy = y - sag * 4 * t * (1 - t); if (last) this.line(last, [x, yy, z], 0.012, '#1c1a24'); last = [x, yy, z];
      if (i && i < n) { const c = cols[i % cols.length]; this.ball(x, yy - 0.13, z, 0.055, c, { lit }); if (i % 2) this.glow(x, yy - 0.08, z, 0.5, c, 0.45); } }
    return this;
  }
}

// the shell every car shares: floor, back wall with windows, ribs, ceiling lights, frame and buffers
export function shell(k, L, t) {
  const D = IN.depth, H = IN.high, n = Math.max(3, Math.round(L / 2.6)), w = L / n;
  k.box(L / 2, -0.22, 0, L + 0.1, 0.22, D * 2 + 0.24, t.frame, { b: 0.05 });
  const pl = Math.round(D * 2 / 0.39); for (let i = 0; i < pl; i++) k.box(L / 2, 0, -D + (i + 0.5) * D * 2 / pl, L - 0.06, 0.035, D * 2 / pl - 0.02, i % 2 ? t.floor : t.floor2, { b: 0.01 });
  k.box(L / 2, 0, -D - 0.06, L, 1.15, 0.14, t.wall).box(L / 2, 1.13, -D + 0.03, L, 0.09, 0.12, t.trim);
  k.box(L / 2, 3.0, -D - 0.06, L, H - 3.0, 0.14, t.wall).box(L / 2, 2.95, -D + 0.02, L, 0.08, 0.1, t.trim);
  for (let i = 0; i <= n; i++) {
    const x = Math.min(L - 0.12, Math.max(0.12, i * w));
    k.box(x, 0, -D + 0.01, 0.26, H, 0.24, t.rib, { b: 0.05 }).box(x, H - 0.24, 0, 0.2, 0.24, D * 2, t.rib, { b: 0.05 });
    if (i < n) { k.box(x + w / 2, H - 0.12, -0.5, w * 0.55, 0.06, 0.12, t.light, { lit: 1.5 }).glow(x + w / 2, H - 0.25, -0.5, 2.3, t.light, 0.28); }
  }
  k.box(L / 2, H, 0, L + 0.1, 0.16, D * 2 + 0.3, t.frame, { b: 0.05 }).box(L / 2, H + 0.16, 0, L - 0.5, 0.18, D * 1.3, t.rib, { b: 0.08 });
  for (let i = 0; i < n; i++) k.box((i + 0.5) * w, H + 0.34, 0, 0.7, 0.16, 0.8, t.frame, { b: 0.05 });
  for (const x of [0.02, L - 0.02]) { k.box(x, 0, -D * 0.72, 0.16, H, D * 0.62, t.wall).box(x, 0, D * 0.9, 0.16, H, 0.3, t.wall).box(x, 2.7, 0.12, 0.16, H - 2.7, D * 1.4, t.wall); }
  // underneath: the beam, truss, and a coupling at each end
  k.box(L / 2, -0.62, D * 0.72, L - 1.2, 0.3, 0.16, t.frame).box(L / 2, -0.62, -D * 0.72, L - 1.2, 0.3, 0.16, t.frame);
  for (let x = 3.4; x < L - 3.4; x += 1.1) k.box(x, -0.95, D * 0.7, 0.8, 0.34, 0.5, (x * 7 | 0) % 2 ? t.rib : t.frame, { b: 0.05 });
  for (const x of [-0.5, L + 0.5]) k.box(x, -0.5, 0, 1.0, 0.16, 0.2, '#25222e').cyl(x, -0.56, 0, 0.16, 0.28, '#3a3644');
  k.box(L / 2, -0.2, D + 0.13, L - 0.1, 0.07, 0.05, t.light, { lit: 1.3 });
}
const bench = (k, x, z, w, a, b) => k.box(x, 0, z, w - 0.2, IN.bench - 0.12, 0.42, b).box(x, IN.bench - 0.12, z, w, 0.12, 0.56, a, { b: 0.05 }).box(x, IN.bench + 0.06, z - 0.27, w, 0.62, 0.1, a, { b: 0.05 });
const crate = (k, x, y, z, s, a, b, ry = 0) => k.box(x, y, z, s, s, s, a, { ry, b: 0.05 }).box(x, y + s * 0.42, z, s * 1.03, s * 0.14, s * 1.03, b, { ry });
const barrel = (k, x, z, r, h, a, b) => k.cyl(x, 0, z, r, h * 0.5, a, { r1: r * 1.14 }).cyl(x, h * 0.5, z, r * 1.14, h * 0.5, a, { r1: r }).cyl(x, h * 0.2, z, r * 1.12, 0.05, b).cyl(x, h * 0.74, z, r * 1.12, 0.05, b);

// ---- who rides where. x along the car, z toward us; `sit` = on something, `do` = what they get up to
const row = (slugs, x0, step, z, o = {}) => slugs.map((s, i) => ({ slug: s, x: x0 + i * step, z: z + (i % 2 ? (o.stagger || 0) : 0), yaw: (o.yaw ?? 0) + ((i * 37) % 10 - 4.5) * 0.05, ...(o.each || {}) }));
export const CARS = [
  { game: 'Korajin: Spiritkeeper', key: 'korajin', stop: 9.3, name: 'Korajin', L: 21.5, land: 'sky',
    paint: { bg: '#8c2f1f', bg2: '#5b1b1a', ink: '#f3c766', dark: '#2a0f12' },
    t: { frame: '#3a2420', wall: '#6a3a28', rib: '#8f3324', trim: '#d9a441', floor: '#7a5236', floor2: '#6b462e', light: '#ffc46b' },
    key1: '#ffd9a0', rim: '#46e0c0', spot: ['#ff9a3c', '#3fe0b0'],
    cast: [
      { slug: 'barkeep', x: 1.9, z: -1.25, yaw: 0.15 }, { slug: 'orc', x: 3.5, z: 0.55, yaw: -0.45 }, { slug: 'korajin-snail', x: 5.0, z: 1.15, yaw: 0.6 },
      { slug: 'osari-bowman', x: 5.3, z: -0.95, yaw: 0.15 }, { slug: 'toad-wanderer', x: 6.7, z: 0.45, yaw: 0.35 }, { slug: 'forest-spirit', x: 7.8, z: 1.15, yaw: 0.1, idle: 'sit' },
      { slug: 'grumbo', x: 9.0, z: 0.5, yaw: 0.05 }, { slug: 'elder-spirit', x: 8.1, z: -1.05, yaw: 0.15, idle: 'meditate' }, { slug: 'korajin-heroine', x: 10.4, z: 0.35, yaw: -0.15 }, { slug: 'pet-friend', x: 9.75, z: 1.35, yaw: 0 },
      { slug: 'sword-saint', x: 11.75, z: -0.55, yaw: -0.1 }, { slug: 'holy-creature', x: 12.2, z: 1.15, yaw: -0.3 }, { slug: 'korajin-king', x: 13.75, z: -0.5, y: 0.36, yaw: 0 },
      { slug: 'jackal', x: 15.4, z: -0.35, yaw: -0.2 }, { slug: 'stone-guardian', x: 17.0, z: -0.75, yaw: -0.15 }, { slug: 'korajin-ride', x: 17.6, z: 0.95, yaw: -0.8 }, { slug: 'korajin-mammoth', x: 19.7, z: -0.2, yaw: -0.7 } ],
    build(k, L) {
      const wood = '#7a4a2c', dark = '#4a2a1c', gold = '#d9a441', red = '#b43a26', jade = '#3fe0b0';
      // the pub: a bar, shelves of bottles, barrels
      k.box(1.95, 0, -0.55, 2.9, 1.0, 0.5, wood, { b: 0.05 }).box(1.95, 1.0, -0.52, 3.1, 0.1, 0.66, dark).box(1.95, 0.46, -0.28, 2.7, 0.08, 0.06, gold);
      for (const y of [1.55, 2.15]) { k.box(2.0, y, -1.82, 2.5, 0.06, 0.24, dark); for (let i = 0; i < 9; i++) k.cyl(0.95 + i * 0.26, y + 0.06, -1.82, 0.055, 0.2 + (i * 5 % 3) * 0.05, ['#3d8a6a', '#c9702e', '#8a3550', '#d9b45a'][i % 4], { seg: 7, r1: 0.03 }); }
      k.cyl(1.0, 1.1, -0.5, 0.08, 0.16, gold, { seg: 8 }).cyl(2.9, 1.1, -0.45, 0.08, 0.16, gold, { seg: 8 });
      barrel(k, 4.1, -1.45, 0.3, 0.85, wood, gold); barrel(k, 4.8, -1.55, 0.26, 0.7, wood, gold);
      // the shrine gate in the middle, with a rope of paper charms
      for (const x of [7.4, 11.0]) k.cyl(x, 0, -1.35, 0.15, 3.1, red, { r1: 0.12 }).cyl(x, 0, -1.35, 0.22, 0.24, '#2a2230');
      k.box(9.2, 3.0, -1.35, 4.5, 0.2, 0.32, red).box(9.2, 3.2, -1.35, 4.9, 0.12, 0.42, '#2a2230').box(9.2, 2.5, -1.35, 3.9, 0.14, 0.16, red);
      for (let i = 0; i < 7; i++) k.box(7.95 + i * 0.42, 2.1 - (3 - Math.abs(3 - i)) * 0.05, -1.32, 0.13, 0.3, 0.015, '#f3e6c8', { rz: (i % 2 ? 1 : -1) * 0.08 });
      k.cyl(9.2, 1.15, -1.7, 0.7, 0.07, jade, { lit: 0.9, rx: Math.PI / 2, seg: 24 }).glow(9.2, 1.2, -1.55, 3.0, jade, 0.5);
      // the campfire
      for (let i = 0; i < 9; i++) k.ball(7.8 + Math.cos(i / 9 * 6.28) * 0.36 - 0.05, 0, 0.3 + Math.sin(i / 9 * 6.28) * 0.3 - 0.35, 0.09, '#6a6470');
      k.line([7.5, 0.05, -0.2], [8.0, 0.14, 0.1], 0.05, dark).line([7.5, 0.05, 0.1], [8.0, 0.14, -0.2], 0.05, dark); k.fires.push([7.75, 0.06, -0.05, 0.55]);
      // the throne
      k.box(13.75, 0, -0.75, 2.0, 0.18, 1.9, dark).box(13.75, 0.18, -0.85, 1.6, 0.18, 1.5, gold).box(13.75, 0.36, -1.5, 1.1, 2.4, 0.16, red, { b: 0.06 }).cone(13.75, 2.7, -1.5, 0.5, 0.6, gold, { seg: 4 });
      k.lamp(13.0, 2.6, -1.45, 0.09, '#ffb24d').lamp(14.5, 2.6, -1.45, 0.09, '#ffb24d');
      // hay and rocks at the animals' end
      for (const [x, z, s] of [[16.1, 1.35, 0.3], [18.7, 1.4, 0.36], [20.9, 1.2, 0.42], [21.0, -1.4, 0.5]]) k.ball(x, -s * 0.5, z, s, '#7b8a4c').ball(x + s, -s * 0.4, z + 0.05, s * 0.6, '#92a257');
      for (const [x, y] of [[4.6, 3.0], [6.2, 2.75], [12.3, 2.85], [16.2, 3.0], [18.4, 3.2]]) { k.line([x, 4.0, 0.9], [x, y + 0.3, 0.9], 0.012, '#201a20').ball(x, y, 0.9, 0.17, '#ff8b3d', { lit: 1.25 }).cyl(x, y - 0.02, 0.9, 0.09, 0.05, '#2a2230').cyl(x, y + 0.32, 0.9, 0.09, 0.05, '#2a2230').glow(x, y + 0.15, 0.9, 1.5, '#ff9a3c', 0.55); }
      for (const x of [5.9, 12.0, 15.9]) k.box(x, 1.2, -1.76, 0.5, 1.75, 0.03, red).box(x, 1.95, -1.74, 0.3, 0.3, 0.02, gold, { rz: 0.785 });
    } },
  { game: 'Cyanide', key: 'cyanide', stop: 9.4, name: 'Cyanide', L: 19, land: 'neon',
    paint: { bg: '#170b26', bg2: '#32104a', ink: '#28f0ff', dark: '#08040f' },
    t: { frame: '#1a1428', wall: '#2a1c44', rib: '#3c2560', trim: '#ff2e93', floor: '#241a38', floor2: '#1e1530', light: '#3af2ff' },
    key1: '#ffe2f4', rim: '#ff2e93', spot: ['#28e8ff', '#ff2e93'],
    cast: [
      { slug: 'rodeo', x: 1.5, z: -1.32, yaw: 0.15, sit: 1 }, { slug: 'fuse', x: 2.9, z: 0.55, yaw: 0.3 }, { slug: 'kuro', x: 3.7, z: -1.32, yaw: 0.1, sit: 1 }, { slug: 'peaches', x: 4.5, z: 0.8, yaw: 0.2 },
      { slug: 'kilo', x: 5.9, z: -0.45, yaw: 0.1 }, { slug: 'roach', x: 6.6, z: 1.0, yaw: 0.35 }, { slug: 'honey', x: 7.7, z: 0.3, yaw: 0.1 }, { slug: 'grim', x: 8.2, z: -1.1, yaw: 0 },
      { slug: 'cyanide', x: 9.4, z: 0.55, yaw: 0, y: 0.2 }, { slug: 'seven', x: 10.6, z: -1.1, yaw: -0.1 }, { slug: 'bunny', x: 11.1, z: 0.6, yaw: -0.15 }, { slug: 'r0-h4', x: 12.3, z: 0.95, yaw: -0.3 },
      { slug: 'cyanide-mammoth', x: 13.0, z: -0.6, yaw: -0.1 }, { slug: 'havoc', x: 14.3, z: 0.6, yaw: -0.25 }, { slug: 'relic', x: 15.3, z: -1.32, yaw: -0.1, sit: 1 }, { slug: 'stretch', x: 15.8, z: 0.8, yaw: -0.35 }, { slug: 'bug', x: 17.3, z: -1.32, yaw: -0.2, sit: 1 } ],
    build(k, L) {
      const cy = '#28e8ff', pk = '#ff2e93', dk = '#1a1428';
      for (const [x, w] of [[2.6, 3.6], [16.3, 3.6]]) { bench(k, x, -1.45, w, '#4a2f78', dk); k.box(x, 0.2, -1.2, w - 0.3, 0.05, 0.04, cy, { lit: 1.6 }).glow(x, 0.2, -1.1, 2.2, cy, 0.3); }
      // the select-screen ring she stands on
      k.cyl(9.4, 0.02, 0.55, 0.95, 0.1, dk, { seg: 6 }).cyl(9.4, 0.1, 0.55, 0.82, 0.08, '#3c2560', { seg: 6 }).cyl(9.4, 0.06, 0.55, 0.99, 0.03, cy, { seg: 6, lit: 1.7 }).glow(9.4, 0.15, 0.55, 3.2, cy, 0.5);
      for (const [r, y, c] of [[1.25, 3.55, pk], [0.95, 3.35, cy]]) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + 0.52, b = (i + 1) / 6 * 6.2832 + 0.52; k.line([9.4 + Math.cos(a) * r, y, 0.35 + Math.sin(a) * r * 0.8], [9.4 + Math.cos(b) * r, y, 0.35 + Math.sin(b) * r * 0.8], 0.03, c, { lit: 1.8 }); }
      k.glow(9.4, 3.4, 0.35, 3.6, pk, 0.4);
      // the back wall: hex cells and screens between the windows
      for (let i = 0; i < 26; i++) { const x = 5.2 + (i % 13) * 0.68, y = 0.12 + (i / 13 | 0) * 0.5; k.cyl(x + (i / 13 | 0) * 0.34, y, -1.84, 0.27, 0.1, i % 5 === 2 ? pk : i % 7 === 3 ? cy : '#38245c', { rx: Math.PI / 2, seg: 6, lit: i % 5 === 2 || i % 7 === 3 ? 1.1 : 0 }); }
      for (const [x, c] of [[6.9, pk], [11.9, cy], [4.7, cy], [14.2, pk]]) { k.box(x, 3.1, -1.7, 1.25, 0.62, 0.1, '#0e0918').box(x, 3.15, -1.64, 1.13, 0.52, 0.02, c, { lit: 0.7 }); for (let i = 0; i < 6; i++) k.box(x - 0.45 + i * 0.18, 3.2, -1.62, 0.09, 0.08 + ((i * 7 + x * 3) % 5) * 0.07, 0.02, '#ffffff', { lit: 1.1 }); k.glow(x, 3.4, -1.5, 1.8, c, 0.35); }
      // straps, poles, crates
      for (let x = 1.1; x < L; x += 1.4) if (Math.abs(x - 9.4) > 1.5) k.line([x, 4.0, 1.3], [x, 3.45, 1.3], 0.02, '#584080').box(x, 3.3, 1.3, 0.2, 0.18, 0.05, pk, { lit: 0.9 });
      for (const x of [5.2, 13.7]) k.line([x, 0, 1.5], [x, 4.0, 1.5], 0.035, '#7d6aa6').box(x, 1.4, 1.5, 0.1, 0.28, 0.1, cy, { lit: 1.3 });
      crate(k, 0.75, 0, 1.0, 0.72, '#3c2560', pk, 0.2); crate(k, 0.7, 0.72, 0.95, 0.5, '#2a3e60', cy, -0.3); crate(k, 18.2, 0, 1.05, 0.8, '#3c2560', cy, -0.25);
      for (const z of [-0.2, 1.75]) k.box(L / 2, 0.03, z, L - 0.4, 0.012, 0.04, z > 0 ? pk : cy, { lit: 1.5 });
    } },
  { game: 'Cyanide', key: 'machines', stop: 10, name: 'The Machines', L: 20, land: 'neon', of: 'cyanide',
    paint: { bg: '#ffb01f', bg2: '#ff2e93', ink: '#1c0f2e', dark: '#fff1cc' },
    t: { frame: '#221a30', wall: '#3a3048', rib: '#5a4a68', trim: '#ffb01f', floor: '#3a3444', floor2: '#322c3c', light: '#ffd27a' },
    key1: '#fff0dc', rim: '#ff2e93', spot: ['#ffb01f', '#ff2e93'],
    cast: [
      { slug: 'helper-bot', x: 1.6, z: 0.8, y: 0.9, yaw: 0.3, hover: 1 }, { slug: 'spider-walker', x: 3.3, z: -0.3, yaw: 0.35 }, { slug: 'battle-drone', x: 4.9, z: 0.8, y: 1.6, yaw: 0.2, hover: 1 }, { slug: 'pink-mech', x: 6.7, z: -0.7, yaw: 0.2 },
      { slug: 'hornet', x: 8.4, z: 0.8, y: 1.7, yaw: 0.3, hover: 1.6 }, { slug: 'robot-01', x: 10.0, z: -0.6, yaw: 0 }, { slug: 'octo', x: 11.9, z: 0.75, y: 1.3, yaw: -0.15, hover: 1.2 }, { slug: 'moss-mech', x: 13.6, z: -0.7, yaw: -0.15 },
      { slug: 'pinky', x: 15.1, z: 0.9, y: 1.5, yaw: -0.25, hover: 1.4 }, { slug: 'squid', x: 16.7, z: -0.2, y: 1.2, yaw: -0.3, hover: 0.8 }, { slug: 'hexer', x: 18.5, z: 0.4, y: 0.7, yaw: -0.4, hover: 0.8 } ],
    build(k, L) {
      const y = '#ffb01f', d = '#1c1626', st = '#8a7f98';
      for (const x of [3.3, 6.7, 10.0, 13.6, 16.7]) {                         // a bay each: a plinth, and arms folded over it
        k.cyl(x, 0.02, -0.55, 1.15, 0.1, d, { seg: 8 }).cyl(x, 0.08, -0.55, 1.18, 0.03, y, { seg: 8, lit: 1.2 }).glow(x, 0.2, -0.55, 3.0, y, 0.25);
        for (const s of [-1, 1]) k.line([x + s * 1.35, 4.0, -1.3], [x + s * 1.5, 3.1, -1.2], 0.09, st).line([x + s * 1.5, 3.1, -1.2], [x + s * 1.18, 2.35, -0.9], 0.07, y).box(x + s * 1.12, 2.15, -0.88, 0.16, 0.28, 0.16, d).ball(x + s * 1.5, 3.0, -1.2, 0.12, d).ball(x + s * 1.1, 2.12, -0.86, 0.05, '#5cf4ff', { lit: 2 });
      }
      for (let i = 0; i < L / 0.5 - 1; i++) k.box(0.45 + i * 0.5, 0.03, 1.72, 0.28, 0.012, 0.2, i % 2 ? y : d, { ry: 0.6 });   // hazard strip
      for (let i = 0; i < 9; i++) { const x = 1.0 + i * 2.2; k.box(x, 0.1, -1.82, 1.5, 0.92, 0.1, '#51445e'); for (let j = 0; j < 5; j++) k.box(x - 0.55 + j * 0.27, 0.3, -1.76, 0.16, 0.42, 0.04, '#2c2438'); k.box(x + 0.6, 0.8, -1.76, 0.1, 0.06, 0.03, i % 3 ? '#5cf4ff' : '#ff4d6a', { lit: 1.8 }); }
      for (let x = 0.8; x < L; x += 0.9) k.line([x, 3.86, 0.7], [x + 0.9, 3.78 + (x * 3 % 1) * 0.12, 0.7], 0.05, x % 2 > 1 ? '#c2366a' : '#5a4a68');
      crate(k, 0.8, 0, -1.2, 0.8, '#6a4a2a', y, 0.15); crate(k, 19.2, 0, -1.1, 0.9, '#51445e', '#ff2e93', -0.2); barrel(k, 1.0, 1.35, 0.26, 0.75, '#c2366a', '#ffd27a'); barrel(k, 8.5, -1.3, 0.28, 0.8, '#c2366a', '#ffd27a');
    } },
  { game: 'Goal Hogs', key: 'goal-hogs', stop: 8.2, name: 'Goal Hogs', L: 20, land: 'stadium', logo: 'site/train/goal-hogs.webp',
    paint: { bg: '#ff2470', bg2: '#5a1f8a', ink: '#fff1d6', dark: '#26103f' },
    t: { frame: '#26103f', wall: '#4a2374', rib: '#ff2470', trim: '#17c7bd', floor: '#2f8a4c', floor2: '#287a42', light: '#fff1c4' },
    key1: '#fff2d8', rim: '#17e0d0', spot: ['#ffb01f', '#ff2470'],
    cast: [
      ...row(['cap-bunny', 'moss-stone', 'cloud-hair', 'skull-brute', 'lantern-spider', 'halo-golem', 'dome-shroom', 'bone-mane'], 1.7, 2.2, -0.95, { stagger: 0.15 }),
      ...row(['quill-goblin', 'feather-mask', 'horn-mask', 'rabbit-striker', 'tassel-horn', 'leaf-golem', 'smoke-beast', 'flame-hat'], 2.75, 2.05, 0.75, { stagger: 0.35 }) ],
    build(k, L) {
      const pk = '#ff2470', te = '#17c7bd', cr = '#fff1d6', or = '#ffb01f', pu = '#26103f';
      for (let i = 0; i < 12; i++) { const x = 0.9 + i * 0.95; if (x > 11.4) break; const c = i % 3 === 0 ? pk : i % 3 === 1 ? te : '#7a3fc0';        // lockers
        k.box(x, 0.04, -1.72, 0.86, 1.08, 0.34, c, { b: 0.05 }); for (let j = 0; j < 3; j++) k.box(x, 0.78 + j * 0.08, -1.54, 0.42, 0.03, 0.02, pu); k.box(x + 0.3, 0.5, -1.54, 0.06, 0.12, 0.03, cr); }
      for (const [z, w] of [[1.8, 0.05], [-1.35, 0.05]]) k.box(L / 2, 0.036, z, L - 0.6, 0.008, w, cr);
      for (let i = 0; i < 28; i++) { const a = i / 28 * 6.2832; k.box(10 + Math.cos(a) * 1.5, 0.036, 0.1 + Math.sin(a) * 1.25, 0.3, 0.008, 0.05, cr, { ry: -a + Math.PI / 2 }); }
      // the goal, with a net
      const gx = 15.6, gw = 3.9, gz = -1.05, gh = 2.75; for (const s of [-1, 1]) k.box(gx + s * gw / 2, 0, gz, 0.16, gh, 0.16, cr, { b: 0.05 }); k.box(gx, gh, gz, gw + 0.16, 0.16, 0.16, cr, { b: 0.05 });
      for (let i = 1; i < 13; i++) k.line([gx - gw / 2 + i * gw / 13, 0, -1.72], [gx - gw / 2 + i * gw / 13, gh, gz], 0.01, '#d9c8f0'); for (let j = 1; j < 8; j++) k.line([gx - gw / 2, j * gh / 8, -1.72 + j * 0.08], [gx + gw / 2, j * gh / 8, -1.72 + j * 0.08], 0.01, '#d9c8f0');
      // the square spiral, big, in light
      const S = [[0, 0], [1.3, 0], [1.3, 1.3], [0.26, 1.3], [0.26, 0.52], [0.8, 0.52], [0.8, 0.88]], ox = 5.6, oy = 1.42; for (let i = 0; i < S.length - 1; i++) k.line([ox + S[i][0], oy + S[i][1], -1.62], [ox + S[i + 1][0], oy + S[i + 1][1], -1.62], 0.05, pk, { lit: 1.8 }); k.glow(ox + 0.65, oy + 0.65, -1.5, 2.8, pk, 0.55);
      for (const [x, z, r] of [[1.2, 1.35, 0.17], [6.4, 1.5, 0.17], [12.4, 1.5, 0.17], [14.6, -0.4, 0.17]]) { k.ball(x, 0.03, z, r, cr); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + x; k.ball(x + Math.cos(a) * r * 0.72, 0.03 + r * 0.62 + (i % 2) * r * 0.5, z + Math.sin(a) * r * 0.72, r * 0.34, i % 2 ? pu : pk); } }
      const bz = 1.55; for (let i = 0; i < 24; i++) { const x = 0.6 + i * 0.82, t2 = i % 8 / 8, y = 3.85 - 1.2 * t2 * (1 - t2); k.cone(x, y - 0.34, bz, 0.17, 0.34, [pk, te, or, cr][i % 4], { seg: 3, rx: Math.PI }); }   // bunting
      for (const x of [3.2, 10, 17.4]) k.cyl(x, 3.72, 0.4, 0.26, 0.2, pu, { r1: 0.16 }).cyl(x, 3.68, 0.4, 0.22, 0.05, '#fff1c4', { lit: 2 }).glow(x, 3.6, 0.4, 2.6, '#ffe6a0', 0.5);
      k.box(12.4, 0, -1.5, 0.7, 0.9, 0.6, pu, { b: 0.05 }).cyl(12.4, 0.9, -1.5, 0.1, 0.14, or).cyl(12.4, 1.04, -1.5, 0.05, 0.16, or).cyl(12.4, 1.2, -1.5, 0.1, 0.34, or, { r1: 0.24 }).line([12.12, 1.46, -1.5], [12.2, 1.24, -1.5], 0.03, or).line([12.68, 1.46, -1.5], [12.6, 1.24, -1.5], 0.03, or).glow(12.4, 1.4, -1.4, 1.2, or, 0.45);
    } },
  { game: 'Silent Night Shift', key: 'silent-night-shift', stop: 9.7, name: 'Silent Night Shift', L: 22.5, land: 'snow',
    paint: { bg: '#1f5a50', bg2: '#123a38', ink: '#f2d27a', dark: '#0c2424' },
    t: { frame: '#1c2c2c', wall: '#2f6258', rib: '#a5322a', trim: '#d9a83c', floor: '#d8cdb0', floor2: '#8e3a30', light: '#ffe9b8' },
    key1: '#fff0d4', rim: '#6ff0dc', spot: ['#ffb24d', '#ff5a3c'],
    cast: [
      { slug: 'waitress', x: 1.9, z: -1.3, yaw: 0.15 }, { slug: 'mailman', x: 1.35, z: 0.5, yaw: 0.35, do: ['samba'] }, { slug: 'old-man', x: 3.6, z: -0.35, yaw: 0.3, sit: 1 }, { slug: 'pat', x: 4.5, z: 0.95, yaw: 0.25, do: ['silly'] }, { slug: 'karen', x: 5.6, z: -0.35, yaw: 0.25, do: ['drunk'] },
      { slug: 'neighbor', x: 6.9, z: 0.85, yaw: 0.1, do: ['drunk'] }, { slug: 'elf-red', x: 8.3, z: 0.4, yaw: 0.15 }, { slug: 'santa', x: 9.75, z: 0.35, yaw: 0 }, { slug: 'elf-brown', x: 11.15, z: 0.45, yaw: -0.15 },
      { slug: 'workshop-elf', x: 12.2, z: 1.15, yaw: -0.2 }, { slug: 'santa-3', x: 12.9, z: -1.05, yaw: -0.1, do: ['hiphop'] }, { slug: 'skip', x: 14.0, z: 0.5, yaw: -0.2, do: ['cheer'] }, { slug: 'santa-2', x: 15.3, z: -0.95, yaw: -0.15, sit: 1 }, { slug: 'snowman', x: 21.0, z: 0.65, yaw: -0.5 } ],
    sleigh: { glb: 'models/assets/santa_sleigh.glb', x: 18.4, z: -0.35, len: 4.2, yaw: Math.PI / 2 },
    build(k, L) {
      const red = '#a5322a', gr = '#2c5b3a', must = '#d9a83c', wood = '#6b4630', cream = '#efe3c4', bulbs = ['#ff4d3c', '#ffd24d', '#4dffb0', '#4db8ff'];
      // checker floor
      for (let i = 0; i < L / 0.55 - 1; i++) for (let j = 0; j < 7; j++) if ((i + j) % 2) k.box(0.4 + i * 0.55, 0.036, -1.65 + j * 0.55, 0.54, 0.006, 0.54, '#5f2a26', { b: 0.001 });
      // the counter: stools, milk bottles, cookies
      k.box(2.0, 0, -0.75, 2.7, 0.95, 0.5, red, { b: 0.05 }).box(2.0, 0.95, -0.74, 2.9, 0.09, 0.64, cream).box(2.0, 0.3, -0.48, 2.6, 0.06, 0.04, must).box(2.0, 0.55, -0.48, 2.6, 0.06, 0.04, must);
      for (const x of [0.95, 1.12, 2.75]) k.cyl(x, 1.04, -0.7, 0.06, 0.17, '#fbf8ee', { seg: 8 }).cyl(x, 1.21, -0.7, 0.035, 0.08, '#fbf8ee', { seg: 8 }).cyl(x, 1.29, -0.7, 0.042, 0.025, red, { seg: 8 });
      k.cyl(2.4, 1.04, -0.66, 0.15, 0.03, '#cfd6d8').cyl(2.36, 1.07, -0.66, 0.07, 0.03, '#b97a3c', { seg: 8 }).cyl(2.46, 1.07, -0.64, 0.07, 0.03, '#b97a3c', { seg: 8 });
      for (const x of [0.75, 2.55, 3.15]) k.cyl(x, 0, -0.05, 0.05, 0.56, '#9aa3a5').cyl(x, 0.56, -0.05, 0.2, 0.09, red).cyl(x, 0, -0.05, 0.18, 0.04, '#9aa3a5');
      // his armchair by the fire
      k.box(3.6, 0.04, -0.62, 1.05, 0.38, 0.8, '#7a5a2c', { b: 0.08 }).box(3.6, 0.36, -0.98, 1.05, 0.95, 0.24, '#8a6632', { b: 0.09 }).box(3.12, 0.36, -0.6, 0.2, 0.34, 0.8, '#8a6632', { b: 0.08 }).box(4.08, 0.36, -0.6, 0.2, 0.34, 0.8, '#8a6632', { b: 0.08 });
      // fireplace and stockings
      for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) if (!(j > 1 && j < 7 && i < 3)) k.box(5.35 + j * 0.28 + (i % 2) * 0.05, i * 0.24, -1.66, 0.26, 0.22, 0.42, (i * j) % 3 ? '#8a4436' : '#74382e');
      k.box(6.5, 1.2, -1.6, 2.8, 0.12, 0.6, wood).box(6.5, 1.32, -1.75, 1.5, 2.7, 0.3, '#7c3d31').box(6.5, 0, -1.8, 1.6, 0.9, 0.06, '#140b0b'); k.fires.push([6.5, 0.05, -1.5, 0.6]);
      for (const [x, c] of [[5.5, red], [6.1, gr], [6.9, must], [7.5, red]]) k.box(x, 0.78, -1.3, 0.14, 0.34, 0.07, c).box(x + 0.06, 0.74, -1.3, 0.22, 0.12, 0.08, c).box(x, 1.08, -1.3, 0.17, 0.08, 0.09, cream);
      // the tree and what is under it
      k.cyl(8.6, 0, -1.2, 0.1, 0.4, wood); for (let i = 0; i < 5; i++) k.cone(8.6, 0.3 + i * 0.55, -1.2, 0.86 - i * 0.15, 0.85, i % 2 ? '#2c5b3a' : '#347047', { seg: 9, ry: i * 0.3 });
      for (let i = 0; i < 26; i++) { const t2 = i / 26, r = 0.82 * (1 - t2) + 0.04, a = i * 2.4; k.ball(8.6 + Math.cos(a) * r, 0.5 + t2 * 2.5, -1.2 + Math.sin(a) * r, 0.05, bulbs[i % 4], { lit: 1.8 }); if (i % 4 === 0) k.glow(8.6 + Math.cos(a) * r, 0.55 + t2 * 2.5, -1.2 + Math.sin(a) * r, 0.7, bulbs[i % 4], 0.5); }
      k.ball(8.6, 3.2, -1.2, 0.12, '#ffe08a', { lit: 2 }).glow(8.6, 3.32, -1.2, 1.8, '#ffe08a', 0.7);
      for (const [x, z, s, a, b, ry] of [[7.75, -0.7, 0.36, red, must, 0.3], [9.4, -0.75, 0.44, gr, red, -0.2], [9.75, -1.35, 0.6, must, red, 0.1], [9.0, -0.45, 0.26, '#4a7f9c', cream, 0.5]]) k.box(x, 0.04, z, s, s * 0.8, s, a, { ry }).box(x, 0.04, z, s * 0.18, s * 0.83, s * 1.02, b, { ry }).box(x, 0.04, z, s * 1.02, s * 0.83, s * 0.18, b, { ry }).ball(x, 0.04 + s * 0.8, z, s * 0.13, b);
      // the workshop wall: a clockwork of cogs, and shelves of toys
      const cog = (x, y, r, c) => { k.cyl(x, y - 0.05, -1.72, r, 0.1, c, { rx: Math.PI / 2, seg: 18 }).cyl(x, y - 0.07, -1.7, r * 0.3, 0.14, '#1c2c2c', { rx: Math.PI / 2 }); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; k.box(x + Math.cos(a) * r, y + Math.sin(a) * r - r * 0.09, -1.72, r * 0.2, r * 0.18, 0.1, c, { rz: a }); } };
      cog(11.3, 2.0, 0.55, must); cog(12.25, 2.55, 0.38, '#b06a34'); cog(12.3, 1.62, 0.3, '#8f9a92'); bench(k, 15.3, -1.12, 1.7, red, wood);
      for (const y of [1.3, 2.0]) { k.box(14.6, y, -1.78, 2.6, 0.06, 0.26, wood); for (let i = 0; i < 7; i++) { const x = 13.6 + i * 0.36, c = bulbs[(i + y * 2 | 0) % 4]; i % 3 === 0 ? k.ball(x, y + 0.06, -1.75, 0.11, c) : i % 3 === 1 ? k.box(x, y + 0.06, -1.75, 0.18, 0.2, 0.16, c) : k.cone(x, y + 0.06, -1.75, 0.11, 0.28, c); } }
      for (const [x0, x1] of [[0.3, 4.8], [4.8, 9.6], [9.6, 14.6], [14.6, 18.6], [18.6, L - 0.3]]) k.string(x0, x1, 3.95, 1.6, 0.55, 12, bulbs);
      for (const [x, s] of [[16.4, 0.5], [18.6, 0.4], [20.0, 0.55], [22.0, 0.6]]) k.ball(x, -s * 0.8, 1.2, s, '#eef6fb').ball(x + s, -s * 0.85, 1.4, s * 0.8, '#eef6fb');
    } },
  { game: "Zap 'n Clancy", key: 'zap-n-clancy', stop: 6.9, name: "Zap 'n Clancy", L: 15, land: 'weird',
    paint: { bg: '#ff8a1f', bg2: '#5b2b9e', ink: '#e8ff5a', dark: '#24123f' },
    t: { frame: '#33254a', wall: '#6d8f5a', rib: '#4b6b46', trim: '#ff8a1f', floor: '#8a6a4a', floor2: '#7a5c40', light: '#e8ff9a' },
    key1: '#fff4d2', rim: '#9dff3a', spot: ['#b6ff3a', '#b04dff'],
    cast: [
      { slug: 'hick', x: 1.2, z: 0.5, yaw: 0.35 }, { slug: 'biker', x: 2.8, z: -0.75, yaw: 0.2 }, { slug: 'roller-alien', x: 4.0, z: 0.8, yaw: 0.2 }, { slug: 'hobo', x: 5.2, z: -0.6, yaw: 0.15 }, { slug: 'zap', x: 6.4, z: 0.5, yaw: 0.05 }, { slug: 'clancy', x: 7.4, z: 1.0, yaw: -0.05 },
      { slug: 'purple-alien', x: 8.5, z: 0.3, yaw: -0.1 }, { slug: 'alien-warrior', x: 10.3, z: -0.55, yaw: -0.15 }, { slug: 'construction-worker', x: 11.8, z: 0.6, yaw: -0.25 }, { slug: 'officer', x: 13.4, z: -0.1, yaw: -0.35 } ],
    build(k, L) {
      const gr = '#b6ff3a', pu = '#8a4dd9', or = '#ff8a1f', d = '#2a2038';
      for (let x = 0.4; x < L; x += 0.3) k.box(x, 0.04, -1.84, 0.12, 1.06, 0.08, x % 0.6 > 0.3 ? '#7ba066' : '#5f8250', { b: 0.02 });          // corrugated wall
      k.box(2.3, 0.04, -1.42, 2.4, 0.42, 0.72, '#7a3f8f', { b: 0.09 }).box(2.3, 0.42, -1.72, 2.4, 0.62, 0.22, '#8a4aa0', { b: 0.09 }).box(1.05, 0.3, -1.4, 0.26, 0.42, 0.74, '#8a4aa0', { b: 0.09 }).box(3.55, 0.3, -1.4, 0.26, 0.42, 0.74, '#8a4aa0', { b: 0.09 });
      k.box(4.5, 0.04, -1.45, 0.75, 1.75, 0.66, '#d9e4d2', { b: 0.08 }).box(4.5, 1.2, -1.1, 0.7, 0.04, 0.03, d).box(4.76, 1.35, -1.08, 0.05, 0.28, 0.05, d);   // the fridge
      const neon = [[[0, 0], [0, 0.7], [0.45, 0.7]], [[0, 0.36], [0.36, 0.36]], [[0, 0], [0.45, 0]], [[0.62, 0], [0.85, 0.7], [1.08, 0]], [[0.7, 0.26], [1.0, 0.26]], [[1.42, 0], [1.42, 0.7]], [[1.17, 0.7], [1.67, 0.7]]];
      for (const s of neon) for (let i = 0; i < s.length - 1; i++) k.line([6.0 + s[i][0] * 1.3, 1.7 + s[i][1] * 1.3, -1.6], [6.0 + s[i + 1][0] * 1.3, 1.7 + s[i + 1][1] * 1.3, -1.6], 0.035, or, { lit: 2 }); k.box(7.1, 1.5, -1.72, 2.7, 1.3, 0.08, d).glow(7.1, 2.1, -1.4, 3.0, or, 0.5);
      barrel(k, 9.3, -1.35, 0.32, 0.9, '#8f4a2c', '#5a3020'); k.fires.push([9.3, 0.85, -1.35, 0.5]);
      // the tank with something in it
      k.cyl(12.4, 0.04, -1.35, 0.55, 0.3, d).cyl(12.4, 2.5, -1.35, 0.55, 0.3, d).cyl(12.4, 0.34, -1.35, 0.42, 2.16, gr, { lit: 0.55, seg: 16 }).ball(12.4, 1.2, -0.98, 0.16, '#e8ffd0', { lit: 1.2 }).glow(12.4, 1.4, -0.9, 2.8, gr, 0.6);
      for (const [x, z] of [[0.7, 1.35], [10.9, 1.45], [14.3, 1.2]]) k.box(x, 0.03, z, 0.36, 0.04, 0.36, or).cone(x, 0.06, z, 0.14, 0.42, or, { seg: 10 }).cyl(x, 0.2, z, 0.1, 0.06, '#fff', { r1: 0.085 });
      for (let i = 0; i < 3; i++) k.cyl(14.2, 0.03 + i * 0.2, -1.2, 0.42, 0.2, '#26222c', { seg: 14 }).cyl(14.2, 0.04 + i * 0.2, -1.2, 0.2, 0.2, '#4a4452');
      for (const [x, z, r] of [[5.2, 1.5, 0.1], [8.2, -1.5, 0.14], [11.2, -1.6, 0.18]]) k.cyl(x, 0.03, z, r * 0.4, r * 3, '#e8dcc0').ball(x, r * 2, z, r * 1.4, pu, { lit: 0.8 }).glow(x, r * 3, z, r * 8, pu, 0.5);
      k.string(0.4, 5, 3.9, 1.55, 0.6, 10, ['#b6ff3a', '#ff8a1f', '#c77dff']).string(5, 10, 3.9, 1.55, 0.6, 10, ['#b6ff3a', '#ff8a1f', '#c77dff']).string(10, L - 0.4, 3.9, 1.55, 0.6, 10, ['#b6ff3a', '#ff8a1f', '#c77dff']);
    } },
  { game: 'Plutopia', key: 'strays', stop: 4.4, name: 'Strays', L: 10.5, land: 'planet', also: ['Shredworld', 'Rollergirl'], sub: 'Plutopia, Shredworld, Rollergirl',
    paint: { bg: '#1f7f9c', bg2: '#e0508a', ink: '#ffe9b8', dark: '#0f2740' },
    t: { frame: '#1c3048', wall: '#2f7f94', rib: '#e0708a', trim: '#ffd27a', floor: '#c9a98a', floor2: '#bd9c7c', light: '#ffe0f0' },
    key1: '#fff0e4', rim: '#ff7ad0', spot: ['#5ce0ff', '#ff7ad0'],
    cast: [ { slug: 'poacher', x: 1.4, z: -0.4, yaw: 0.3 }, { slug: 'zorp', x: 3.2, z: 0.6, yaw: 0.1 }, { slug: 'poacher-2', x: 4.8, z: -0.7, yaw: 0.1 }, { slug: 'moussa', x: 6.4, z: 0.5, yaw: -0.1 }, { slug: 'rollergirl', x: 8.4, z: 0.6, yaw: -0.3 } ],
    build(k, L) {
      const te = '#5ce0ff', pk = '#ff7ad0', cr = '#ffe9b8';
      const n = 10; for (let i = 0; i < n; i++) { const a = i / n * 1.35, r = 2.0; k.box(8.2 + Math.sin(a) * r * 0.95, r * (1 - Math.cos(a)) * 0.95, -0.9, 0.32, 0.08, 1.7, i % 2 ? '#d98a5a' : '#c97a4c', { rz: a, b: 0.02 }); }   // the quarter pipe
      k.line([10.02, 1.5, -1.7], [10.02, 1.5, -0.1], 0.05, '#dfe6ea');
      for (const [x, z, h, c] of [[0.7, -1.4, 1.5, pk], [2.4, -1.5, 1.0, te], [3.4, -1.45, 1.9, pk], [6.0, -1.5, 1.3, te]]) k.cyl(x, 0.03, z, 0.1, h, cr, { r1: 0.07 }).cone(x, h - 0.1, z, 0.55, 0.55, c, { seg: 12, lit: 0.55 }).cyl(x, h - 0.12, z, 0.5, 0.05, cr, { seg: 12 }).glow(x, h, z, 2.0, c, 0.45);
      for (const [x, z, s] of [[1.9, 1.4, 0.3], [5.4, 1.4, 0.24], [9.8, 1.3, 0.32]]) for (let i = 0; i < 4; i++) k.cone(x + Math.cos(i * 1.7) * s * 0.5, 0, z + Math.sin(i * 1.7) * s * 0.5, s * 0.3, s * (1.4 + i * 0.4), i % 2 ? te : pk, { seg: 5, lit: 0.8, rz: Math.cos(i * 1.7) * -0.3 });
      for (const [x, y, r, c] of [[1.6, 3.1, 0.24, '#ffb06a'], [4.2, 2.85, 0.34, pk], [6.9, 3.15, 0.2, te], [8.6, 3.0, 0.26, '#b28cff']]) { k.line([x, 4.0, 0.5], [x, y + r * 2, 0.5], 0.01, '#1c3048').ball(x, y, 0.5, r, c).glow(x, y + r, 0.5, r * 5, c, 0.35); if (r > 0.3) k.cyl(x, y + r - 0.02, 0.5, r * 1.7, 0.03, cr, { rz: 0.35, seg: 24 }); }
    } },
];

// ---- what goes past the windows. Every land is an arrangement of the same three pools (boxes, cones,
// lights); x is where on the loop the cluster stands, everything else is relative to its foot.
export const LOOP = 130, POOL = { box: 330, cone: 170, lit: 170 };
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const LANDS = {
  sky: { top: '#16264f', mid: '#d9735a', low: '#ffd08a', ground: '#3a4a5c', fog: '#c98a78', star: 0.5, disc: ['#fff0c0', 0.62, 0.2, 0.07], dust: ['#ffc06a', 0.35, 0.5],
    make(A, r) {
      for (let i = 0; i < 15; i++) { const x = i * LOOP / 15 + r() * 4, z = -9 - r() * 26, s = 1.3 + r() * 2.6, y = -3 + r() * 6 + -z * 0.06;      // islands in the air, a pagoda on some
        A.cone(x, y - s * 1.7, z, s, s * 1.8, '#6a5560', { rx: Math.PI, ry: r() }); A.box(x, y, z, s * 1.7, 0.35, s * 1.5, '#6f9a58', { ry: r() });
        if (i % 3 === 0) { for (let j = 0; j < 3; j++) { A.box(x, y + 0.3 + j * 1.1, z, 1.3 - j * 0.25, 0.8, 1.2 - j * 0.25, '#e8d2a4'); A.cone(x, y + 1.0 + j * 1.1, z, 1.5 - j * 0.28, 0.6, '#a5382c', { ry: 0.785 }); A.lit(x, y + 0.5 + j * 1.1, z + 0.64 - j * 0.12, 0.3, 0.36, 0.05, '#ffb24d'); } }
        else if (i % 3 === 1) { for (const d of [-0.7, 0.7]) A.box(x + d, y + 0.3, z, 0.2, 2.2, 0.2, '#b43a26'); A.box(x, y + 2.3, z, 2.3, 0.22, 0.3, '#b43a26'); A.box(x, y + 1.85, z, 1.6, 0.14, 0.2, '#b43a26'); }
        else for (let j = 0; j < 4; j++) A.cone(x + (r() - 0.5) * s, y + 0.3, z + (r() - 0.5) * s, 0.4 + r() * 0.3, 1.5 + r() * 1.4, j % 2 ? '#3f7a58' : '#4f8f5c'); }
      for (let i = 0; i < 22; i++) A.cone(i * LOOP / 22 + r() * 3, -7, -44 - r() * 10, 6 + r() * 5, 9 + r() * 10, i % 2 ? '#7a6a86' : '#8a7490');
      for (let i = 0; i < 34; i++) { const x = (i >> 2) * LOOP / 9 + r() * 4; A.box(x, 1 + (i % 5) * 1.2, -16 - (i % 7) * 4, 2.5 + r() * 3.5, 0.5 + r() * 0.5, 1.5, '#ffe6cc'); }
      for (let i = 0; i < 40; i++) A.lit(r() * LOOP, 1 + r() * 7, -8 - r() * 14, 0.12, 0.16, 0.12, '#ffb24d'); } },
  neon: { top: '#0b0420', mid: '#4a1070', low: '#ff2e93', ground: '#140a26', fog: '#5a1a78', star: 0.7, disc: ['#ff5ab0', 0.3, 0.16, 0.12], dust: ['#28e8ff', 0.3, 0.2],
    make(A, r) {
      const c = ['#241440', '#2e1a52', '#1c1034', '#3a1c5c'];
      for (let i = 0; i < 78; i++) { const x = r() * LOOP, z = -9 - (i / 78) ** 1.3 * 40, w = 1.6 + r() * 2.8, h = 5 + r() * 9 + -z * 0.2; A.box(x, -4, z, w, h, w * 0.9, c[i % 4]); if (i % 2) A.box(x + 0.1, h - 4.05, z, w * 0.6, 0.6 + r() * 2.2, w * 0.5, c[(i + 1) % 4]); if (i % 5 === 0) A.cone(x, h - 3.5, z, 0.12, 3, '#ff2e93');
        const n = i % 3; const l = ['#28e8ff', '#ff2e93', '#ffb01f', '#a05cff'][i % 4]; if (n === 0) A.lit(x, h * 0.3 - 4 + r() * h * 0.4, z + w * 0.46, w * 0.8, 0.14, 0.06, l); else if (n === 1) A.lit(x + w * 0.42, -1, z + w * 0.46, 0.12, h * 0.6, 0.06, l); else A.lit(x - w * 0.2, h * 0.5 - 4, z + w * 0.47, 0.5, 0.9, 0.06, l); }
      for (let i = 0; i < 40; i++) A.cone(i * LOOP / 40 + r() * 2, -5, -55, 3 + r() * 3, 9 + r() * 10, '#2a1148');
      for (let i = 0; i < 60; i++) A.lit(r() * LOOP, 2 + r() * 9, -12 - r() * 26, 0.5 + r() * 0.5, 0.06, 0.06, i % 2 ? '#28e8ff' : '#ff2e93'); } },          // traffic in the air
  stadium: { top: '#2a0f5c', mid: '#8a2fae', low: '#ff9a4d', ground: '#1f5c3a', fog: '#8a3a9c', star: 0.4, disc: ['#fff1c4', 0.66, 0.26, 0.09], dust: ['#ff2470', 0.6, 0.8],
    make(A, r) {
      const c = ['#ff2470', '#17c7bd', '#fff1d6', '#ffb01f', '#7a3fc0'];
      for (let s = 0; s < 5; s++) for (let j = 0; j < 7; j++) for (let i = 0; i < 7; i++) A.box(s * 26 + i * 2.6 - 7, -4 + j * 1.05, -13 - j * 1.7, 2.3, 1.1 + ((i * 7 + j * 3 + s) % 4) * 0.16, 1.5, (i + j) % 3 ? '#3a1a66' : c[(i + j * 2 + s) % 5]);
      for (let s = 0; s < 5; s++) { const x = s * 26 + 9; A.box(x, -4, -14, 0.5, 13, 0.5, '#26103f'); A.box(x, 8.6, -13.8, 3.6, 2.2, 0.4, '#26103f'); for (let i = 0; i < 8; i++) A.lit(x - 1.25 + (i % 4) * 0.83, 8.95 + (i >> 2) * 0.95, -13.5, 0.55, 0.55, 0.1, '#fff1c4'); A.cone(x + 3, -4, -11, 0.5, 3.4, c[s], { ry: s }); }
      for (let i = 0; i < 60; i++) A.cone(r() * LOOP, -4 + r() * 1.5, -11 - r() * 14, 0.4 + r() * 0.5, 1.4 + r() * 1.6, i % 2 ? '#2f8a5c' : '#17a08a');
      for (let i = 0; i < 40; i++) A.box(i * LOOP / 40 + r(), -5, -46 - r() * 8, 3 + r() * 2, 5 + r() * 9, 3, i % 3 ? '#4a1f7a' : '#5c2890');
      for (let i = 0; i < 100; i++) A.lit(r() * LOOP, -3 + r() * 6.5, -13 - r() * 11, 0.13, 0.13, 0.13, c[i % 5]); } },
  snow: { top: '#071a33', mid: '#1e5a6e', low: '#9fd6c8', ground: '#d6e8f0', fog: '#5c94a0', star: 1, disc: ['#f4fbff', 0.3, 0.32, 0.05], dust: ['#ffffff', 1, -1],
    make(A, r) {
      const w = ['#8a3a30', '#c98a3c', '#3f6f66', '#d8cba8', '#5a7a94'];
      for (let i = 0; i < 24; i++) { const x = i * LOOP / 24 + r() * 1.5, z = -8 - r() * 13, s = 2.2 + r() * 1.2, h = 1.9 + r() * 0.8; A.box(x, -2.2, z, s, h, s * 0.9, w[i % 5]); A.cone(x, h - 2.25, z, s * 0.95, 1.5, '#f2f8fc', { ry: 0.785 }); A.box(x + s * 0.28, h - 1.9, z, 0.32, 1.3, 0.32, '#74382e');
        for (const d of [-0.28, 0.28]) A.lit(x + d * s, -1.4, z + s * 0.46, 0.42, 0.55, 0.05, '#ffcf6a'); for (let j = 0; j < 3; j++) A.lit(x - s * 0.42 + j * s * 0.42, h - 2.3, z + s * 0.56, 0.1, 0.1, 0.1, ['#ff4d3c', '#4dffb0', '#ffd24d'][(i + j) % 3]); }
      for (let i = 0; i < 46; i++) { const x = r() * LOOP, z = -7 - r() * 24, s = 0.7 + r() * 0.8; A.cone(x, -2.2, z, s, s * 2, '#2f6a58'); A.cone(x, -2.2 + s * 1.1, z, s * 0.72, s * 1.7, '#eaf4f8'); }
      for (let i = 0; i < 26; i++) A.cone(i * LOOP / 26 + r() * 3, -5, -46 - r() * 8, 6 + r() * 5, 7 + r() * 9, i % 3 ? '#a9c9d6' : '#dcecf2');
      for (let i = 0; i < 90; i++) A.box(r() * LOOP, -2.6, -5.5 - r() * 26, 2 + r() * 4, 0.6 + r() * 0.5, 2 + r() * 2, '#e2eff5', { ry: r() }); } },
  weird: { top: '#2a1260', mid: '#7a4db0', low: '#e8e05a', ground: '#7a6a3c', fog: '#a08a9c', star: 0.5, disc: ['#d8ff6a', 0.7, 0.24, 0.1], dust: ['#b6ff3a', 0.4, 0.4],
    make(A, r) {
      const w = ['#d97a3c', '#6a9a5c', '#8a5cb0', '#c9b06a', '#4a8a8f'];
      for (let i = 0; i < 26; i++) { const x = i * LOOP / 26 + r() * 2, z = -9 - r() * 15, h = 2.5 + r() * 5, t = (r() - 0.5) * 0.22, s = 1.8 + r() * 1.4; A.box(x, -3, z, s, h, s, w[i % 5], { rz: t }); A.box(x - t * h * 0.5, h - 3.1, z, s * 1.2, 0.3, s * 1.2, '#33254a', { rz: t }); if (i % 3 === 0) A.cone(x - t * h * 0.5, h - 2.8, z, s * 0.7, 1.4, '#5b2b9e'); for (let j = 0; j < 2; j++) A.lit(x + (j - 0.5) * s * 0.45, -2 + h * 0.45, z + s * 0.52, 0.4, 0.55, 0.05, i % 2 ? '#b6ff3a' : '#ffb24d'); }
      for (let i = 0; i < 8; i++) { const x = i * LOOP / 8 + 5; for (const [a, b] of [[-0.6, -0.4], [0.6, -0.4], [0, 0.6]]) A.box(x + a, -3, -12 + b, 0.14, 4.4, 0.14, '#5a4030'); A.box(x, 1.3, -12, 1.7, 1.5, 1.7, '#8f5a3c'); A.cone(x, 2.8, -12, 1.2, 0.9, '#5b2b9e'); }                                          // water towers
      for (let i = 0; i < 6; i++) { const x = i * LOOP / 6 + 10, y = 6 + (i % 3) * 1.4; A.cone(x, y, -17, 2.2, 0.8, '#8a86a0'); A.cone(x, y - 0.7, -17, 2.2, 0.7, '#6a6684', { rx: Math.PI }); for (let j = 0; j < 5; j++) A.lit(x - 1.4 + j * 0.7, y - 0.05, -15.2 - Math.abs(j - 2) * 0.3, 0.2, 0.14, 0.14, '#b6ff3a'); }                // visitors
      for (let i = 0; i < 40; i++) { const x = r() * LOOP, z = -6 - r() * 16; A.box(x, -3, z, 0.28, 1 + r(), 0.28, '#5a8a4a'); if (i % 2) A.box(x + 0.35, -2.4, z, 0.5, 0.2, 0.2, '#5a8a4a'); }
      for (let i = 0; i < 24; i++) A.box(i * LOOP / 24 + r() * 3, -5, -42 - r() * 10, 5 + r() * 6, 4 + r() * 6, 5, i % 2 ? '#8a5a6a' : '#9a6a70');
      for (let i = 0; i < 50; i++) A.cone(r() * LOOP, -3, -7 - r() * 20, 0.5 + r() * 0.7, 0.6 + r() * 1.3, i % 2 ? '#a08a4c' : '#8a5cb0'); } },
  planet: { top: '#0f1440', mid: '#4a3a9c', low: '#ff9ad0', ground: '#c98a7a', fog: '#8a6ab8', star: 1, disc: ['#ffd6a0', 0.68, 0.3, 0.16], dust: ['#ff9ad0', 0.5, 0.35],
    make(A, r) {
      const c = ['#ff7ad0', '#5ce0ff', '#ffb06a', '#b28cff'];
      for (let i = 0; i < 40; i++) { const x = r() * LOOP, z = -8 - r() * 24, h = 1.5 + r() * 4.5; A.box(x, -3, z, 0.26 + h * 0.05, h, 0.26 + h * 0.05, '#ffe9c8'); A.cone(x, h - 3.4, z, 0.8 + h * 0.3, 0.7 + h * 0.2, c[i % 4]); A.lit(x, h - 3.5, z, 0.5 + h * 0.2, 0.08, 0.5 + h * 0.2, c[(i + 1) % 4]); }
      for (let i = 0; i < 60; i++) A.cone(r() * LOOP, -3.2, -7 - r() * 26, 0.25 + r() * 0.5, 1 + r() * 2.8, c[i % 4], { rz: (r() - 0.5) * 0.7 });
      for (let i = 0; i < 26; i++) A.cone(i * LOOP / 26 + r() * 3, -6, -46 - r() * 8, 6 + r() * 5, 6 + r() * 11, i % 2 ? '#8a5aa8' : '#a86aa0');
      for (let i = 0; i < 80; i++) A.box(r() * LOOP, -3.6, -6 - r() * 26, 1.5 + r() * 3, 0.8 + r() * 0.8, 1.5 + r() * 3, i % 2 ? '#d99a80' : '#c98a7a', { ry: r() * 3 });
      for (let i = 0; i < 20; i++) A.box(r() * LOOP, 3 + r() * 7, -20 - r() * 20, 0.6 + r(), 0.5 + r() * 0.8, 0.6 + r(), '#8a7ab8', { ry: r() * 3, rz: r() * 3 });
      for (let i = 0; i < 80; i++) A.lit(r() * LOOP, -2 + r() * 10, -9 - r() * 24, 0.1, 0.1, 0.1, c[i % 4]); } },
};
export function land(key) {
  const L = LANDS[key]; if (L.out) return L;
  const out = { box: [], cone: [], lit: [] }, add = kind => (x, y, z, w, h, d, col, o = {}) => { if (out[kind].length < POOL[kind]) out[kind].push({ x: ((x % LOOP) + LOOP) % LOOP, y: y + h / 2, z, w, h, d, col: new THREE.Color(col), rx: o.rx || 0, ry: o.ry || 0, rz: o.rz || 0 }); };
  const A = { box: add('box'), lit: add('lit'), cone: (x, y, z, r, h, col, o) => add('cone')(x, y, z, r, h, r, col, o) };
  L.make(A, rnd(key.length * 7919 + 17));
  for (const kind in out) while (out[kind].length < POOL[kind]) { const i = out[kind].length; out[kind].push({ x: (i * 37.7) % LOOP, y: -9, z: -12 - i % 20, w: 0.01, h: 0.01, d: 0.01, col: new THREE.Color(L.ground), rx: 0, ry: 0, rz: 0 }); }   // the spare ones wait under the ground
  L.out = out; return L;
}
