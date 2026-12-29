// THE MICROPHONE. When you talk to somebody an old show microphone comes down out of the ceiling on its cord
// and they take it. While they speak it is at their mouth; when it is your turn they hold it out to you; while
// they think it rests on their chest. The arm is worked out over whatever clip is playing (shoulder, elbow,
// wrist, a hand closed round the grip), so it fits anybody with a right arm; anybody without one has it hang
// in front of them and turn by itself.
//   const m = microphone(scene, { top });  m.take(model, body, tall, { hang })  m.undo()  m.step(dt, state, eye)  m.drop()
import * as THREE from '../vendor/three.module.min.js';
import { paint } from './ink.js?v=66f95e0c';
import { snd } from './sound.js?v=4ed15931';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), soft = u => (u = clamp(u, 0, 1)) * u * (3 - 2 * u), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), UP = V(0, 1, 0), D = Math.PI / 180;
const plain = n => n.replace(/^mixamorig[_:]?/, '').replace(/_\d+$/, '');

function model3d() {                            // a metre tall in its own units: head 0..1 above the grip's middle
  const g = new THREE.Group(), put = (geo, c) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, side: THREE.DoubleSide })); g.add(m); return m; }, lathe = (p, n = 28) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
  put(lathe([[0, -.52], [.055, -.52], [.07, -.49], [.085, -.40], [.105, .10], [.12, .13], [.12, .19], [.085, .22], [.07, .26]]), '#23282b');                // the grip
  put(lathe([[.121, .135], [.135, .145], [.135, .175], [.121, .185]]), '#c9b27a');
  // the head: a rounded chrome capsule, flat front to back, with its ribs and three bands
  const R = .235, H = .30, Z = .62, cap = []; for (let i = 0; i <= 18; i++) { const a = -Math.PI / 2 + i / 18 * Math.PI, y = Math.sin(a); cap.push([Math.cos(a) * R * .93 + .001, .56 + (y < 0 ? -1 : 1) * H * .45 + y * R * .8]); } put(lathe(cap, 36).scale(1, 1, Z), '#5b6468');
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, L = []; for (let k = 0; k <= 12; k++) { const b = -1.25 + k / 12 * 2.5, y = Math.sin(b); L.push(V(Math.cos(a) * Math.cos(b) * R, .56 + (y < 0 ? -1 : 1) * Math.min(1, Math.abs(y) * 4) * H * .45 + y * R * .8, Math.sin(a) * Math.cos(b) * R * Z)); } put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(L), 18, .0165, 5), '#e6ebe9'); }
  for (const [y, k] of [[.44, 1.0], [.56, 1.06], [.68, 1.0]]) put(new THREE.TorusGeometry(R * k, y === .56 ? .032 : .02, 8, 40).rotateX(Math.PI / 2).scale(1, 1, Z * 1.04).translate(0, y, 0), '#eef2f0');
  put(new THREE.BoxGeometry(.10, .30, .04).translate(0, .56, R * Z + .012), '#d9dfdd'); put(new THREE.SphereGeometry(.026, 12, 8).translate(0, .74, R * Z * .9), '#ff5a3c');
  put(new THREE.TorusGeometry(.05, .014, 8, 20).translate(0, .955, 0), '#c9d0ce'); return g;
}

export function microphone(scene, { top = 4.4 } = {}) {
  const M = new THREE.Group(), body = model3d(); paint(body, { tall: 1.1, unit: 1, ink: .02, lift: 0 }); M.add(body); M.visible = false; scene.add(M);
  // the cord: a soft tube, moved by hand every frame
  const SEG = 26, SID = 5, cp = new Float32Array((SEG + 1) * SID * 3), ci = []; for (let i = 0; i < SEG; i++) for (let j = 0; j < SID; j++) { const a = i * SID + j, b = i * SID + (j + 1) % SID; ci.push(a, a + SID, b, b, a + SID, b + SID); }
  const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3)); cg.setIndex(ci); const cord = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ color: '#0c0e0f', side: THREE.DoubleSide, fog: false })); cord.frustumCulled = false; cord.visible = false; scene.add(cord);
  const pos = V(), vel = V(), q = Q(), qt = Q(), S = { on: false, w: 0, t: 0, size: .3, phase: '', said: '' }; let A = null, saved = [];
  const wq = (b, o) => b.getWorldQuaternion(o), wp = (b, o) => b.getWorldPosition(o);

  function measure(model, holder, tall, hang) {
    const B = {}, bind = {}; let sk = null; model.traverse(o => { if (o.isSkinnedMesh && (!sk || o.skeleton.bones.length > sk.skeleton.bones.length)) sk = o; }); if (!sk) return { model, holder, tall, hang: true };
    sk.skeleton.bones.forEach((b, i) => { const n = plain(b.name); if (B[n]) return; B[n] = b; const p = V(), r = Q(), s = V(); sk.skeleton.boneInverses[i].clone().invert().decompose(p, r, s); bind[n] = { p, q: r.normalize() }; });
    const a = { model, holder, tall, B, hang: hang || !['RightArm', 'RightForeArm', 'RightHand', 'Head', 'LeftArm', 'Hips'].every(n => B[n]) }; holder.updateWorldMatrix(true, true);
    // where the mouth is: the front of the face a little above the jaw, carried by the head bone from here on
    const inv = holder.matrixWorld.clone().invert(), h = B.Head ? wp(B.Head, V()) : holder.localToWorld(V(0, tall * .8, 0)), hl = h.clone().applyMatrix4(inv), v = V(), pts = []; let hi = hl.y;
    model.traverse(o => { if (!o.isSkinnedMesh || o.visible === false || /hat|phones/i.test(o.name)) return; const n = o.geometry.attributes.position.count, st = Math.max(1, n / 2600 | 0); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, v); o.localToWorld(v).applyMatrix4(inv); if (v.y > hl.y - tall * .03 && Math.abs(v.x - hl.x) < tall * .16 && Math.abs(v.z - hl.z) < tall * .35) { pts.push([v.y, v.z]); hi = Math.max(hi, v.y); } } });
    const my = hl.y + (hi - hl.y) * .16, zs = pts.filter(p => Math.abs(p[0] - my) < tall * .05).map(p => p[1]).sort((x, y) => x - y), mz = zs.length ? zs[Math.floor((zs.length - 1) * (hang ? 1 : .93))] : hl.z + tall * .08, m = V(hl.x, my, mz).applyMatrix4(holder.matrixWorld);
    a.mouth = B.Head ? m.sub(h).applyQuaternion(wq(B.Head, Q()).invert()) : m; a.chest = (B.Spine2 ? wp(B.Spine2, V()).applyMatrix4(inv).y : tall * .62); { let z = 0; model.traverse(o => { if (!o.isSkinnedMesh) return; const n = o.geometry.attributes.position.count, st = Math.max(1, n / 2600 | 0); for (let i = 0; i < n; i += st) { o.getVertexPosition(i, v); o.localToWorld(v).applyMatrix4(inv); if (v.y < a.chest + tall * .04 && v.y > a.chest - tall * .16 && v.x < tall * .05 && v.x > -tall * .16 && v.z < tall * .5) z = Math.max(z, v.z); } }); a.front = z; }
    if (a.hang) return a;
    a.flat = B.RightHand.parent === B.RightForeArm.parent; a.fingers = Object.keys(B).filter(n => /^RightHand\w+\d$/.test(n)).sort(); const P = n => bind[n].p, dirOf = (x, y) => P(y).clone().sub(P(x));
    const up = P('Head').clone().sub(P('Hips')).normalize(), sc = wp(B.RightArm, V()).distanceTo(wp(B.LeftArm, V())) / Math.max(1e-6, P('RightArm').distanceTo(P('LeftArm'))); a.sc = 1; a.L1 = wp(B.RightArm, V()).distanceTo(wp(B.RightForeArm, V())); a.L2 = wp(B.RightForeArm, V()).distanceTo(wp(B.RightHand, V()));
    const mid = B.RightHandMiddle1 ? 'RightHandMiddle1' : B.RightHandIndex1 ? 'RightHandIndex1' : null, f = (mid ? dirOf('RightHand', mid) : dirOf('RightForeArm', 'RightHand')).normalize(), p = up.clone().negate(); p.addScaledVector(f, -p.dot(f)).normalize();
    a.palm = mid ? dirOf('RightHand', mid).length() * a.L2 / dirOf('RightForeArm', 'RightHand').length() : a.L2 * .4; a.f = f; a.p = p; a.T = V().crossVectors(f, p); a.bind = bind; a.bq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a.T, f, p)).invert();
    a.curl = a.fingers.map(n => { const k = +/\d$/.exec(n)[0], th = /Thumb/.test(n), nx = bind[n.replace(/\d$/, k + 1)], d = nx ? nx.p.clone().sub(P(n)).normalize() : f, ax = V().crossVectors(d, p); return { n, over: k > 1 ? n.replace(/\d$/, k - 1) : 'RightHand', r: ax.lengthSq() > .04 ? Q().setFromAxisAngle(ax.normalize(), (th ? 16 * k : 34 + 30 * (k - 1) + (k > 2 ? 22 : 0)) * D) : Q() }; });
    { const z = wp(B.RightArm, V()).applyMatrix4(inv).z; a.stout = clamp(((a.front - z) / (a.L1 + a.L2) - .42) / .3, 0, 1); }   // a belly his arm cannot get round: he holds it out beside it
    a.k = a.L2 / dirOf('RightForeArm', 'RightHand').length(); return a;
  }

  // ---- the arm ----
  const sh = V(), el = V(), wr = V(), a1 = V(), a2 = V(), ax = V(), pole = V(), q1 = Q(), q2 = Q(), q3 = Q(), q4 = Q(), m4 = new THREE.Matrix4(), t1 = V(), t2 = V();
  const set = (b, w, p) => { saved.push([b, b.position.clone(), b.quaternion.clone()]); b.parent.getWorldQuaternion(q4).invert(); b.quaternion.copy(q4.multiply(w)); if (p) b.position.copy(b.parent.worldToLocal(t1.copy(p))); b.updateWorldMatrix(false, true); };
  function reach(grip, axis, f, w) {            // hand closed round `grip`, thumb along `axis`, fingers going `f`; gives back where the grip really got to
    const { B, L1, L2 } = A; f.addScaledVector(axis, -f.dot(axis)).normalize(); const palm = t2.crossVectors(axis, f).clone(), hand = q3.setFromRotationMatrix(m4.makeBasis(axis, f, palm)).multiply(A.bq).clone(), off = f.clone().multiplyScalar(A.palm * .78).addScaledVector(palm, S.size * .10 + A.palm * .16);
    wp(B.RightArm, sh); wr.copy(grip).sub(off); a1.subVectors(wr, sh); let d = clamp(a1.length(), Math.abs(L1 - L2) + .01, (L1 + L2) * .985); a1.normalize(); wr.copy(sh).addScaledVector(a1, d);
    const holder = wq(A.holder, q4), F = V(0, 0, 1).applyQuaternion(holder); pole.set(-1, 0, 0).applyQuaternion(holder).multiplyScalar(.55).addScaledVector(UP, -1).addScaledVector(F, -.25); pole.addScaledVector(a1, -pole.dot(a1)).normalize();
    const c = (L1 * L1 + d * d - L2 * L2) / (2 * L1 * d); el.copy(sh).addScaledVector(a1, L1 * c).addScaledVector(pole, L1 * Math.sqrt(Math.max(0, 1 - c * c)));
    const cur = n => wq(B[n], Q()), U0 = cur('RightArm'), F0 = cur('RightForeArm'), H0 = cur('RightHand'), d1 = wp(B.RightForeArm, V()).sub(sh).normalize(), d2 = wp(B.RightHand, V()).sub(wp(B.RightForeArm, V())).normalize();
    const rU = Q().setFromUnitVectors(d1, a2.subVectors(el, sh).normalize()), U = rU.clone().multiply(U0), fd = d2.applyQuaternion(rU), fa = V().subVectors(wr, el).normalize(), rF = Q().setFromUnitVectors(fd, fa).multiply(rU), Fo = rF.clone().multiply(F0);
    // the wrist does not take the whole turn: half of it goes down the forearm
    const follow = rF.clone().multiply(H0), rest = Fo.clone(), Hn = A.bind ? hand.clone().multiply(A.bind.RightHand.q) : hand, tw = Hn.clone().multiply(rest.clone().multiply(A.bind.RightForeArm.q.clone().invert()).multiply(A.bind.RightHand.q).invert()); let ang = 2 * Math.atan2(tw.x * fa.x + tw.y * fa.y + tw.z * fa.z, tw.w); ang = Math.atan2(Math.sin(ang), Math.cos(ang)); Fo.premultiply(q1.setFromAxisAngle(fa, ang * .6));
    const Uw = U0.clone().slerp(U, w), Fw = F0.clone().slerp(Fo, w), Hw = H0.clone().slerp(Hn, w), up1 = V().copy(d1).applyQuaternion(U0.clone().invert()).applyQuaternion(Uw), e2 = V().copy(sh).addScaledVector(up1, L1), f0 = wp(B.RightHand, V()).sub(wp(B.RightForeArm, V())).normalize().applyQuaternion(F0.clone().invert()).applyQuaternion(Fw), w2 = e2.clone().addScaledVector(f0, L2);
    const fing = A.curl.map(c => [c, cur(c.n)]); set(B.RightArm, Uw); set(B.RightForeArm, Fw, A.flat && e2); set(B.RightHand, Hw, A.flat && w2);
    const W = { RightHand: hand }, P0 = { RightHand: w2 }; for (const [c, now] of fing) { const R = W[c.n] = W[c.over].clone().multiply(c.over === 'RightHand' || true ? c.r : c.r), over = A.bind[c.over], me = A.bind[c.n], at = P0[c.n] = P0[c.over].clone().addScaledVector(me.p.clone().sub(over.p).applyQuaternion(W[c.over]), A.k); set(B[c.n], now.slerp(R.clone().multiply(me.q), w), A.flat && at); }
    return w2.clone().add(off);
  }

  const api = {
    get on() { return S.on || S.w > 0 || M.visible; }, get held() { return S.w > .9; }, _: S, M,
    take(model, holder, tall, o = {}) { if (S.on && A?.model === model) return; api.undo(); A = { model, holder, tall, o }; S.on = true; S.t = 0; S.w = 0; S.phase = 'wait'; S.size = clamp(tall / 1.75, .5, 1.25) * .27; S.top = o.top ?? top; },
    /** put the clip's own pose back, before the mixer runs */
    undo() { for (let i = saved.length; i--;) { const [b, p, r] = saved[i]; b.position.copy(p); b.quaternion.copy(r); } saved.length = 0; },
    drop() { if (!S.on) return; if (S.phase === 'wait') { api.end(); return; } S.on = false; S.phase = 'up'; S.t = 0; S.w0 = S.w; snd.play('mic', .22, 1.1, 0, 0, .4); snd.play('whoosh', .12, 1.2, 0, .1, .4); },
    /** state: asking | speaking | listening | thinking | waiting; eye: the lens; level: how loud you are */
    step(dt, state, eye, level = 0) {
      if (!A) return; S.t += dt; M.scale.setScalar(S.size); const hold = A.holder, h = wq(hold, Q()), F = V(0, 0, 1).applyQuaternion(h), Rt = V(-1, 0, 0).applyQuaternion(h), base = wp(hold, V());
      if (S.phase === 'wait') { if (S.t < .15) return; const o = A.o; { // measured standing, whatever trick they are in the middle of
        const keep = [], m = A.model, mx = o.clip && new THREE.AnimationMixer(m); if (mx) { m.traverse(b => { if (b.isBone) keep.push([b, b.position.clone(), b.quaternion.clone()]); }); mx.clipAction(o.clip).play(); mx.setTime(.05); }
        Object.assign(A, measure(m, hold, A.tall, o.hang)); if (mx) { mx.stopAllAction(); mx.uncacheRoot(m); for (const [b, p, r] of keep) { b.position.copy(p); b.quaternion.copy(r); } m.updateMatrixWorld(true); } } S.phase = 'down'; S.t = 0; pos.copy(base).addScaledVector(F, A.front + S.size * .9).addScaledVector(Rt, S.size * .7); pos.y = S.top + S.size; vel.set((Math.random() - .5) * 1.2, -2.2, .4); q.identity(); snd.play('whoosh', .20, .8, 0, 0, .5); snd.play('servo', .10, .7, 0, .05, .5); }
      const mouth = A.B?.Head ? V().copy(A.mouth).applyQuaternion(wq(A.B.Head, Q())).add(wp(A.B.Head, V())) : (A.mouth || base).clone(), you = state === 'listening' || state === 'asking' || state === 'waiting', say = state === 'speaking', z = S.size;
      // where it wants to be: the grip's middle, which way its head points, which way the fingers go round it
      const G = V(), up = V(), f = V(); const E = eye.clone().sub(mouth).normalize();
      if (S.phase === 'up') { const u = S.t; if (u < .25) { S.w = S.w0 * (1 - u / .25); vel.set(0, 0, 0); } else { S.w = 0; vel.y += 16 * dt; pos.y += vel.y * dt; q.slerp(qt.identity(), 1 - Math.exp(-6 * dt)); if (pos.y > S.top + z * 1.5) { M.visible = cord.visible = false; A = null; return; } } }
      if (S.phase !== 'up') {
        if (A.hang) { G.copy(mouth).addScaledVector(F, z * (you ? .8 : .5)).addScaledVector(E, you ? z * 2.6 : 0).addScaledVector(UP, -z * .62 - (say ? 0 : z * .25)).addScaledVector(Rt, z * (say ? .30 : you ? 1.1 : .7)); up.copy(UP).multiplyScalar(1).addScaledVector(you ? E : F, you ? .75 : -.35).normalize(); }
        else if (you) { wp(A.B.RightArm, sh); { const out = V().copy(E).multiplyScalar(.86).addScaledVector(Rt, .16 + A.stout * .75).addScaledVector(UP, -.10 + A.stout * .22).normalize(); G.copy(sh).addScaledVector(out, (A.L1 + A.L2) * 1.02); } S.dbg = [sh.toArray(), G.toArray(), E.toArray(), A.L1, A.L2]; up.copy(UP).addScaledVector(E, 1.05 + .10 * Math.sin(S.t * 1.7)).normalize(); f.copy(Rt).multiplyScalar(-.75).addScaledVector(F, .5).addScaledVector(UP, .2); }
        else if (say) { G.copy(mouth).addScaledVector(F, z * .42).addScaledVector(Rt, z * .34).addScaledVector(UP, -z * .66 + Math.sin(S.t * 5.1) * z * .02); up.copy(UP).addScaledVector(F, -.30).addScaledVector(Rt, -.42).normalize(); f.copy(Rt).multiplyScalar(-1).addScaledVector(F, .35); }
        else { G.copy(base).addScaledVector(F, A.front + z * .5).addScaledVector(Rt, z * .5 + A.stout * A.tall * .16); G.y = base.y + A.chest - z * .55; up.copy(UP).addScaledVector(F, .12).addScaledVector(Rt, -.30).normalize(); f.copy(Rt).multiplyScalar(-1).addScaledVector(F, .35); }
      }
      if (S.phase === 'down') {                 // it falls on its cord, bounces, swings, and is caught
        const T = V().copy(base).addScaledVector(F, A.front + z * .9).addScaledVector(Rt, z * .7); T.y = base.y + (A.hang ? mouth.y - base.y - z * .4 : A.chest + z * .15); vel.addScaledVector(T.clone().sub(pos), 52 * dt).multiplyScalar(Math.exp(-8.5 * dt)); pos.addScaledVector(vel, dt); if (pos.y < T.y - z * .5) { pos.y = T.y - z * .5; vel.y = Math.abs(vel.y) * .3; } q.setFromEuler(new THREE.Euler(vel.z * .10 + Math.sin(S.t * 6) * .10, 0, -vel.x * .16 + Math.sin(S.t * 5) * .12));
        if (S.t > (A.hang ? 1.0 : .62)) { S.phase = 'held'; S.t2 = 0; S.g = 0; S.from = pos.clone(); snd.play('mic', .34, 1, 0, 0, .4); snd.play('squeal', .10, 1, 0, .22, .6); }
      }
      if (S.phase === 'held') {
        const mode = you ? 'you' : say ? 'say' : 'rest'; if (mode !== S.said) { if (S.said) { if (mode === 'you') { snd.play('mic', .30, 1.05, 0, .16, .3); } else if (S.said === 'you') snd.play('mic', .20, .92, 0, .05, .3); } S.said = mode; }
        S.g = Math.min(1, (S.g || 0) + dt / .30); (S.G ||= G.clone()); if (S.g < 1 && !S.settled) { S.G.copy(G); S.U = up.clone(); S.f = f.clone(); }
        const k = 1 - Math.exp(-(say ? 13 : 9) * dt); S.settled = S.g >= 1; S.G.lerp(G, k); (S.U ||= up.clone()).lerp(up, k).normalize(); (S.f ||= f.clone()).lerp(f, k);
        const nod = 1 + level * .05; if (A.hang) { S.w = 0; pos.lerp(S.G, 1 - Math.exp(-7 * dt)); } else { S.w = soft(S.g); const got = reach(S.G.clone(), S.U, S.f.clone(), S.w); if (S.g < 1) pos.lerpVectors(S.from, got, soft(S.g)); else pos.copy(got); }
        // the head of it faces back at whoever is talking
        const fwd = V().copy(you ? E : F).multiplyScalar(you ? 1 : -1); fwd.addScaledVector(S.U, -fwd.dot(S.U)).normalize(); const X = V().crossVectors(S.U, fwd); qt.setFromRotationMatrix(m4.makeBasis(X, S.U, fwd)); q.slerp(qt, S.g < 1 ? soft(S.g) * .5 : k * 1.2 > 1 ? 1 : k * 1.2); M.scale.setScalar(z * nod);
      }
      M.visible = cord.visible = true; M.position.copy(pos); M.quaternion.copy(q); M.updateMatrixWorld(true);
      // the cord, from its eye up into the ceiling: slack when it is held, taut when it falls
      const b = M.localToWorld(V(0, .99, 0)), n = V(0, 1, 0).applyQuaternion(q), c = V(base.x + Rt.x * z * 2.3 + F.x * z, S.top + .4, base.z + Rt.z * z * 2.3 + F.z * ((A.front || 0) + z)), slack = S.phase === 'held' ? .55 : .12, m1 = b.clone().addScaledVector(n, z * (.5 + slack)), m2 = V(c.x, (b.y + c.y) / 2 + .1, c.z), p = V(), r = z * .020; for (let i = 0; i <= SEG; i++) { const t = i / SEG, u = 1 - t; p.set(0, 0, 0).addScaledVector(b, u * u * u).addScaledVector(m1, 3 * u * u * t).addScaledVector(m2, 3 * u * t * t).addScaledVector(c, t * t * t); (S.line ||= [])[i] = (S.line[i] || V()).copy(p); for (let j = 0; j < SID; j++) { const a = j / SID * 6.2832, o = (i * SID + j) * 3; cp[o] = p.x + Math.cos(a) * r; cp[o + 1] = p.y; cp[o + 2] = p.z + Math.sin(a) * r; } } cg.attributes.position.needsUpdate = true; 
    },
    end() { api.undo(); S.on = false; S.w = 0; M.visible = cord.visible = false; A = null; S.said = ''; S.G = S.U = S.f = null; S.settled = false; },
    dispose() { api.end(); M.removeFromParent(); cord.removeFromParent(); },
  };
  const take = api.take; api.take = (...a) => { S.G = S.U = S.f = null; S.settled = false; S.said = ''; take(...a); };
  return api;
}
