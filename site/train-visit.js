// MINI-COLIN, ABOARD. When you ride to a game he comes along: drops through the hatch, rolls out of it,
// stands at the edge of the deck dressed for the place, and walks over to whoever you pick.
import * as THREE from '../vendor/three.module.min.js';
import { loadCharacter, skinnedBounds, play } from './rig.js?v=6627fce3';
import { paint } from './ink.js?v=66f95e0c';
import { paintMouth, canon } from './colin.js?v=6964c6a3';
import { snd } from './sound.js?v=4ed15931';
import { IN } from './train-cars.js?v=5fd77054';

const abs = u => new URL('../' + u, import.meta.url).href, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/* WHAT HE WEARS. Sizes are in head radii, so they fit whatever head he has: y = 0 is the middle of the
   skull (of the head itself: his headphones come off for a hat), z is forward. Everything is drawn by the same ink as the people, so it sits in the picture. */
const lathe = (p, n = 40) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const tube = (pts, r, n = 40, s = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, s);
const M = (c, extra) => new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide, ...extra });
const put = (g, geo, c, f) => { const m = new THREE.Mesh(geo, M(c)); f?.(m); g.add(m); return m; };
const WEAR = {
  korajin(G) { const g = new THREE.Group(); g.position.y = -.25; G.add(g);                                // a woven travelling hat, its bands, and the cord under the chin
    const h = t => 1.62 - 1.12 * t ** 0.86, ring = [[.03, 1.66]]; for (let i = 1; i <= 16; i++) { const t = i / 16, r = 2.12 * t; ring.push([r - .02, h(t) + .035], [r, h(t)]); } ring.push([2.06, .42], [1.0, 1.0], [.2, 1.42]);
    put(g, lathe(ring, 48), '#b98f4e'); for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, L = []; for (let k = 1; k <= 8; k++) { const t = k / 8; L.push([Math.cos(a) * 2.1 * t, h(t) + .05, Math.sin(a) * 2.1 * t]); } put(g, tube(L, .018, 14, 5), '#7a5526'); }
    put(g, new THREE.TorusGeometry(2.08, .05, 8, 64).rotateX(Math.PI / 2).translate(0, .5, 0), '#5a3a1c'); put(g, lathe([[0, 1.86], [.09, 1.82], [.13, 1.7], [.1, 1.58]], 16), '#8c2f25');
    for (const s of [-1, 1]) put(g, tube([[s * 1.08, .90, .1], [s * 1.10, .0, .16], [s * .86, -1.2, .5], [0, -1.87, .72]], .045, 20), '#8c2f25');
  },
  cyanide(G) { const g = new THREE.Group(); g.position.set(0, -.76, .02); g.scale.set(.9, .95, .95); G.add(g);                                // a wraparound visor with its light, and two ear units
    const A = 1.12, band = (y0, y1, r, z) => { const s = new THREE.Shape(); s.absarc(0, 0, r, -A, A, false); s.absarc(0, 0, r - z, A, -A, true); return new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: true, bevelSize: .03, bevelThickness: .03, bevelSegments: 2, curveSegments: 28 }).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).rotateY(Math.PI).translate(0, y0, 0); };
    put(g, band(-.16, .30, 1.22, .1), '#1b2126'); put(g, band(-.02, .16, 1.26, .06), '#4ff0ff'); put(g, band(.33, .37, 1.24, .05), '#ff2e93');
    for (const s of [-1, 1]) { put(g, lathe([[0, .16], [.22, .16], [.3, .1], [.3, -.1], [0, -.1]], 24).rotateZ(-s * Math.PI / 2).translate(s * 1.08, .08, -.1), '#2a3238'); put(g, new THREE.TorusGeometry(.19, .03, 8, 24).rotateY(Math.PI / 2).translate(s * 1.26, .08, -.1), '#4ff0ff'); put(g, tube([[s * 1.12, .3, -.12], [s * 1.16, .9, -.2], [s * 1.1, 1.35, -.34]], .035, 12), '#2a3238'); }
  },
  garage(G) { const g = new THREE.Group(); g.position.y = -.44; G.add(g);                                 // welding goggles, pushed up
    for (const s of [-1, 1]) { put(g, lathe([[.2, .02], [.36, .04], [.42, .0], [.42, -.22], [.3, -.3]], 28).rotateX(Math.PI / 2).rotateX(-.5).translate(s * .43, .86, 1.0), '#3a3f42'); put(g, new THREE.CircleGeometry(.33, 28).rotateX(-.5).translate(s * .43, .87, 1.0), '#ffb347'); }
    put(g, tube([[-.16, .9, 1.04], [.16, .9, 1.04]], .07, 6), '#22282b'); const L = []; for (let i = 0; i <= 28; i++) { const a = .62 + i / 28 * (Math.PI * 2 - 1.24); L.push([Math.sin(a) * 1.12, .80 - Math.cos(a) * -.02 - (1 - Math.cos(a)) * .16, Math.cos(a) * 1.14]); } put(g, tube(L, .085, 50, 6), '#6b4a2f');
  },
  'silent-night-shift'(G) { const g = new THREE.Group(); g.position.set(0, -.40, -.06); g.rotation.x = -.10; g.scale.set(.93, .95, .95); G.add(g);                   // the hat: it has been slept in
    put(g, tube([[0, .92, 0], [.02, 1.2, -.02], [.1, 1.5, -.12], [.42, 1.74, -.3], [.86, 1.62, -.44], [1.12, 1.26, -.48]], 1, 60, 24), '#a8241f', m => { const P = m.geometry.attributes.position, n = 25; for (let i = 0; i < P.count; i++) { const k = Math.floor(i / n) / 60, r = (1.06 - k * .92) * (1 + .05 * Math.sin(k * 26)), c = V(); (m.userData.c ||= new THREE.CatmullRomCurve3([[0, .92, 0], [.02, 1.2, -.02], [.1, 1.5, -.12], [.42, 1.74, -.3], [.86, 1.62, -.44], [1.12, 1.26, -.48]].map(p => V(...p)))).getPointAt(Math.min(1, k), c); const q = V().fromBufferAttribute(P, i).sub(c).multiplyScalar(r).add(c); P.setXYZ(i, q.x, q.y, q.z); } m.geometry.computeVertexNormals(); });
    const f = new THREE.TorusGeometry(1.06, .2, 14, 60).rotateX(Math.PI / 2), P = f.attributes.position; for (let i = 0; i < P.count; i++) { const a = Math.atan2(P.getZ(i), P.getX(i)), k = 1 + .03 * Math.sin(a * 11) + .02 * Math.sin(a * 23 + P.getY(i) * 9); P.setXYZ(i, P.getX(i) * k, P.getY(i) * 1.15, P.getZ(i) * k); } f.computeVertexNormals(); put(g, f.translate(0, .84, 0), '#e6dfcf'); put(g, new THREE.IcosahedronGeometry(.27, 3).translate(1.18, 1.1, -.5), '#e6dfcf');
  },
  'zap-n-clancy'(G) { const g = new THREE.Group(); g.position.y = -.08; g.scale.set(.88, .98, 1); G.add(g);                         // antennae on a band
    const L = []; for (let i = 0; i <= 24; i++) { const a = -1.62 + i / 24 * 3.24; L.push([Math.sin(a) * 1.13, Math.cos(a) * 1.16 + .04, -.05]); } put(g, tube(L, .06, 40, 8), '#2b3230');
    for (const s of [-1, 1]) { const C = []; for (let i = 0; i <= 60; i++) { const t = i / 60; C.push([s * (.5 + t * .42) + Math.cos(t * 42) * .07, 1.08 + t * .95, -.05 + Math.sin(t * 42) * .07]); } put(g, tube(C, .022, 160, 5), '#8d9691'); put(g, new THREE.SphereGeometry(.2, 24, 18).translate(s * .94, 2.16, -.05), '#b6ff3a'); }
  },
};
WEAR.machines = WEAR.garage;
// a football with real seams, for the pitch
function football() {
  const g = new THREE.Group(), geo = new THREE.IcosahedronGeometry(1, 5), P = geo.attributes.position, n = P.count, col = new Float32Array(n * 3), t = (1 + Math.sqrt(5)) / 2, five = []; for (const a of [-1, 1]) for (const b of [-t, t]) five.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
  const p = V(); for (let i = 0; i < n; i += 3) { p.set(0, 0, 0); for (let j = 0; j < 3; j++) p.add(V().fromBufferAttribute(P, i + j)); p.normalize(); const near = Math.max(...five.map(f => f.dot(p))), c = near > .935 ? [.08, .09, .1] : near > .915 ? [.35, .36, .36] : [.93, .91, .86]; for (let j = 0; j < 3; j++) col.set(c, (i + j) * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true }))); return g;
}

export function visitor(scene, jaw) {
  const G = new THREE.Group(), H = new THREE.Group(); G.visible = false; scene.add(G); scene.add(H); let ch = null, head = null, C = {}, now = null, R = .16, lift = 0, tall = 1.72, ball = null, phones = null, face = [], blink = 3;
  const X = { mode: 'away', y: 0, vy: 0, x: 0, yaw: 0, t: 0, key: '', wait: .5, talk: false }, wear = new Map(), rest = new THREE.Quaternion(), q = new THREE.Quaternion(), p = V(), e0 = new THREE.Euler();
  const set = (n, o) => { if (!C[n] || (now === n && !o?.once)) return; now = n; play(ch.mixer, C[n], { fade: .22, ...o }); };
  let asked = false; function load() {
    if (asked) return; asked = true; loadCharacter(abs('models/assets/colin_visit.glb?v=1')).then(c => {
      ch = c; for (const k of c.clips) C[{ idle_neutral: 'idle', walk_fwd_neutral: 'walk', jump_coming_down: 'down', jump_going_up: 'up', landing_roll: 'roll', waving: 'wave', dance_bopping: 'dance', idle_sad_kick: 'kick' }[k.name] || k.name] = k;
      c.model.traverse(o => { if (o.isBone && /head$/i.test(o.name) && !head) head = o; if (o.isMesh && /teeth/i.test(o.name) && !o.material.map) paintMouth(o); if (o.isMesh && o.morphTargetDictionary) face.push([o.morphTargetInfluences, new Map(Object.entries(o.morphTargetDictionary).map(([n, i]) => [canon(n), i]))]); });
      play(c.mixer, C.idle, { fade: 0 }); c.mixer.update(.01); c.model.updateMatrixWorld(true); const b = skinnedBounds(c.model), k = tall / (b.max.y - b.min.y); X.unit = c.model.scale.x; c.model.scale.multiplyScalar(k); c.model.position.multiplyScalar(k); c.model.position.y -= b.min.y * k; c.model.updateMatrixWorld(true);
      head.getWorldQuaternion(rest).invert(); head.getWorldPosition(p);
      // the skull: everything that hangs mostly on the head bone, above the jaw
      let x0 = 9, x1 = -9, y1 = -9, z0 = 9, z1 = -9; const v = V(); c.model.traverse(o => { if (!o.isSkinnedMesh || /phones/i.test(o.name) || !/^head/i.test(o.name)) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += 5) { o.getVertexPosition(i, v); o.localToWorld(v); if (v.y < p.y + (tall - p.y) * .35) continue; x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y1 = Math.max(y1, v.y); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); } });
      if (x1 > x0) R = (x1 - x0) / 2; else y1 = tall; lift = y1 - R * 1.02 - p.y; X.back = x1 > x0 ? (z0 + z1) / 2 - p.z : 0; X.side = x1 > x0 ? (x0 + x1) / 2 - p.x : 0; X.deep = x1 > x0 ? clamp((z1 - z0) / (x1 - x0), 1, 1.22) : 1; c.model.traverse(o => { if (/headphones/i.test(o.name)) phones = o; }); paint(c.model, { tall, shadow: true, back: -1.86, ink: .0095 }); G.add(c.model); set('idle');
    }).catch(e => console.warn('visit', e));
  }
  /* KEEPING IT UP. Two real touches (left foot, right foot) from Goal Hogs' own clip pack, turned onto him
     offline; the ball flies from one foot's contact to the other's, so it leaves and lands where the boot is. */
  const TOUCH = [{ k: 'kick', at: .33, p: [.174, .314, .468] }, { k: 'kick_l', at: .30, p: [-.148, .276, .366] }], BEAT = .80, BR = .115; let learnt = false;
  function learn() { if (learnt || !ch) return; learnt = true; fetch(abs('models/assets/donors/juggle.json?v=1')).then(r => r.json()).then(l => { for (const j of l) C[j.name] = THREE.AnimationClip.parse(j); }).catch(e => { learnt = false; console.warn('juggle', e); }); }
  const boot = (i, o) => { const s = ch.model.scale.x / X.unit, q = TOUCH[i].p; return o.set(q[0] * s, q[1] * s + BR, q[2] * s + .02).applyAxisAngle(e1, G.rotation.y).add(G.position); }, e1 = V(0, 1, 0), pa = V(), pb = V();
  function dress(key) {
    if (X.key === key || !ch) return; X.key = key; X.jug = null; if (key === 'goal-hogs') learn(); for (const g of wear.values()) g.visible = false; const w = WEAR[key]; if (w) { let g = wear.get(key); if (!g) { g = new THREE.Group(); w(g); paint(g, { tall: 3, unit: 1, ink: .05, lift: 0 }); wear.set(key, g); H.add(g); } g.visible = true; } if (phones) phones.visible = !w; phones?.traverse(o => { o.visible = !w; });
    if (key === 'goal-hogs' && !ball) { ball = football(); paint(ball, { tall: 2, ink: .06 }); ball.scale.setScalar(.125); scene.add(ball); } if (ball) ball.visible = false;
  }
  const api = {
    G, get x() { return X.x; }, get ready() { return X.mode === 'here'; }, get tall() { return tall; }, get idle() { return C.idle; }, get model() { return ch?.model; }, get z() { return G.position.z; },
    wave() { if (X.mode === 'here') { X.act = C.wave.duration * .95; set('wave', { once: true }); } },
    move(n) { const k = /danc/.test(n) ? 'dance' : /wav|hello/.test(n) ? 'wave' : 'kick'; if (C[k]) { X.act = Math.min(5, C[k].duration * (k === 'dance' ? 3 : 1)); set(k, { once: k !== 'dance' }); } },
    /** want: { key, x, look } while there is somewhere to be, null to leave */
    step(dt, want) {
      if (want) load(); if (!ch) return;
      if (!want || (X.at !== want.key && X.mode !== 'away')) { if (X.mode === 'here' || X.mode === 'land') { X.mode = 'leave'; X.vy = 6.4; set('up'); snd.play('whoosh', .16, 1.1, 0, 0, .4); } }
      if (X.mode === 'away') { if (!want || (X.wait -= dt) > 0) { G.visible = H.visible = false; if (ball) ball.visible = false; return; } X.at = want.key; dress(want.key); X.x = want.x; X.y = 4.3; X.vy = -1; X.yaw = 0; X.mode = 'fall'; set('down'); snd.play('door', .14, 1.3, 0, 0, .6); snd.play('whoosh', .14, .8, 0, .1, .4); }
      G.visible = H.visible = true;
      if (X.mode === 'fall') { X.vy -= 13 * dt; X.y += X.vy * dt; if (X.y <= 0) { X.y = 0; X.mode = 'land'; X.t = C.roll ? C.roll.duration * .9 : .1; X.sq = -.9; set('roll', { once: true }); snd.play('thump', .34, .85, 0, 0, .5); snd.play('thump', .14, 1.2, 0, .28, .4); } }
      else if (X.mode === 'land') { if ((X.t -= dt) <= 0) { X.mode = 'here'; X.act = 0; set('idle'); api.wave(); } }
      else if (X.mode === 'leave') { X.vy -= 3 * dt; X.y += X.vy * dt; if (X.y > 4.6) { X.mode = 'away'; X.wait = .75; X.at = null; } }
      else {
        const d = want.x - X.x, far = Math.abs(d) > (now === 'walk' ? .04 : .45); if (X.act > 0) X.act -= dt;
        if (far) { X.act = 0; const v = clamp(Math.abs(d) * 1.6, 1.15, 3.2); X.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); if ((X.foot = (X.foot || 0) + v * dt) > .62) { X.foot = 0; snd.step(0, .20); } set('walk'); ch.mixer.timeScale = v / 1.25; X.yaw = damp(X.yaw, Math.sign(d) * Math.PI / 2, 10, dt); }
        else { ch.mixer.timeScale = 1; if (!(X.act > 0) && !X.jug) set('idle'); X.yaw = damp(X.yaw, X.talk ? 0 : want.look || 0, 6, dt); }
      }
      if (X.mode !== 'here') ch.mixer.timeScale = 1; ch.mixer.update(dt); X.sq = damp(X.sq || 0, 0, 7, dt); const z = IN.depth + .95; G.position.set(X.x, .035 + Math.max(0, X.y), z); G.rotation.y = X.yaw; G.scale.set(1 - X.sq * .12, 1 + X.sq * .16, 1 - X.sq * .12);
      const j = X.talk ? jaw() : 0; if ((blink -= dt) < -.13) blink = 2 + Math.random() * 3.5; for (const [I, m] of face) { const J = m.get('jawopen'); if (J != null) I[J] = damp(I[J], j * .75, 26, dt); for (const n of ['eyeblinkl', 'eyeblinkr']) if (m.has(n)) I[m.get(n)] = blink < 0 ? 1 : 0; }
      G.updateMatrixWorld(true); head.getWorldQuaternion(q).multiply(rest); H.quaternion.copy(q); head.getWorldPosition(p); H.position.set(X.side || 0, lift, X.back || 0).applyQuaternion(q).add(p); H.scale.set(R, R, R * (X.deep || 1));
      if (ball) { ball.visible = X.key === 'goal-hogs' && X.mode === 'here'; const still = ball.visible && C.kick && !X.talk && !(X.act > 0) && now !== 'walk';
        if (still) {
          const J = X.jug ||= { t: -.55, i: 0, up: false }; J.t += dt; const n = TOUCH[J.i]; if (!J.go && J.t >= BEAT - n.at) { J.go = true; now = null; set(n.k, { once: true, fade: .09 }); }
          if (J.t >= BEAT) { J.t -= BEAT; J.i ^= 1; J.go = false; J.up = true; snd.play('thump', .08, 1.6 + Math.random() * .2, 0, 0, .3); }
          boot(J.i, pb); if (!J.up) { const u = clamp((J.t + .55) / (BEAT + .55), 0, 1); ball.position.set(pb.x, pb.y + 1.7 * (1 - u * u), pb.z); } else { boot(J.i ^ 1, pa); const u = J.t / BEAT; ball.position.lerpVectors(pa, pb, u); ball.position.y += 4.9 * BEAT * BEAT * u * (1 - u); } ball.rotation.x -= dt * 4.5;
        } else { if (X.jug) { X.jug = null; if (!(X.act > 0) && now !== 'walk') set('idle'); } if (ball.visible) { pa.set(X.x + .34, .035 + BR, z + .22); ball.position.x = damp(ball.position.x, pa.x, 6, dt); ball.position.z = damp(ball.position.z, pa.z, 6, dt); ball.position.y = Math.max(pa.y, ball.position.y - 3.4 * dt); } } }
    },
    talk(v) { X.talk = v; },
  };
  return api;
}
