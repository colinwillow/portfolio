// Loading a character, shared by the asset viewer and mini-Colin.
//
// Every GLB here is draco + WebP and exported from Cinema 4D, so three things
// are handled once in this file rather than at every call site:
//   * the draco decoder (a missing one is a load failure, not a warning);
//   * exporter residue -- `CINEMA_4D_Main`, Blender's `.001` duplicates and the
//     one-frame `*_rigged_mixamo` take -- is dropped from the clip list;
//   * bounds come from the SKINNED vertices, never Box3.setFromObject, which
//     applies the 0.01 armature scale to vertices the bones already placed and
//     reports a character a hundredth of his size.

import * as THREE from '../vendor/three.module.min.js';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { DRACOLoader } from '../vendor/DRACOLoader.js';

let loader;
function gltf() {
  if (!loader) {
    const draco = new DRACOLoader();
    draco.setDecoderPath(new URL('../vendor/draco/', import.meta.url).href);
    loader = new GLTFLoader();
    loader.setDRACOLoader(draco);
  }
  return loader;
}

const RESIDUE = /CINEMA_4D_Main|\.\d{3}$|_rigged_mixamo$|^handyman_animations$/;

// A character exported RIGGED BUT UNANIMATED borrows a few clips from another file on the same
// Mixamo skeleton naming. Rotation tracks only: a position track bakes the donor's bone
// lengths and stretches the wearer (the Hips' travel goes with it, which an idle does not need).
const donors = new Map();
const BORROW = /^(idle|idle_01|walk_fwd|run_fwd|walking|running)$/i;
// THE HIPS ARE THE ONE BONE THAT IS CORRECTED: one export puts its 90-degree Z-up turn on a
// `root` above the hips, another bakes it into the hips themselves, and the borrowed hip
// rotation then tips the wearer onto his back. q' = wearerRest * donorRest^-1 * q, on that
// bone only -- doing it down the limbs compounds (Shredworld's c69 lesson).
/* PRELOADING. A GLB's bytes can be fetched ahead of time (`prefetchGLB`), long before anything
   shows it -- the Characters line-up warms its cast while you are still on another page. One
   promise per URL, so a load that comes along while the prefetch is still in flight WAITS for it
   rather than downloading the same file a second time beside it. */
const BYTES = new Map();
export function prefetchGLB(url) {
  url = new URL(url, document.baseURI).href;
  if (!BYTES.has(url)) BYTES.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(r.status + ' ' + url); return r.arrayBuffer(); })
    .catch(e => { BYTES.delete(url); throw e; }));
  return BYTES.get(url);
}
// load through the prefetch when there is one (`keep`: leave the bytes for the next borrower)
function loadGLTF(url, onProgress, keep = false) {
  const abs = new URL(url, document.baseURI).href, pre = BYTES.get(abs);
  if (pre) {
    if (!keep) BYTES.delete(abs);
    return pre.then(buf => new Promise((res, rej) => gltf().parse(keep ? buf.slice(0) : buf, abs.slice(0, abs.lastIndexOf('/') + 1), res, rej)),
      () => loadGLTF(url, onProgress, keep));
  }
  return new Promise((res, rej) => gltf().load(url, res, e => { if (e.total) onProgress?.(e.loaded / e.total); }, rej));
}
/* A RETARGET THROUGH THE REST POSES -- Cyanide's own (jax repo, src/07_player.js retargetClips),
   copied as is so a borrowed clip looks here the way it does in the game. Her crew wears her clips:
   each limb bone's rest is first turned onto the donor's (an A-pose wearer on a T-pose donor would
   otherwise sink its hands into its hips and fold its fingers), then the rest delta is carried
   over; the spine chain can be turned back by `lean` degrees for a mesh modelled leaning. */
function retargetClips(srcScene, anims, tgtScene, cache) {
  const restW = sc => { sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(), m = new Map(); sc.traverse(o => { if (o.isBone || /^root$|mixamorig/.test(o.name)) m.set(o.name, { o, w: qi.clone().multiply(o.getWorldQuaternion(new THREE.Quaternion())) }); }); return m; };
  const map = cache && cache.map || new Map(), id = new THREE.Quaternion(); if (cache && !cache.map) cache.map = map;
  if (!map.size) { const S = restW(srcScene), T = restW(tgtScene);
    // (build 647, PEACHES: her rig rests in an A-POSE, arms ~45 deg down, where CYANIDE's rests in a T): a rest-delta alone carries that offset into every clip
    // (her hands sank into her hips). Each LIMB bone's rest is first turned onto the source's -- C: the turn taking the target bone's rest direction (bone ->
    // child) onto the source's, in model space; a bone with no shared child (hand, foot, fingers) takes its parent's C; spine / neck / head / hips keep theirs.
    // The target then reads as resting in the source's pose: Wt = Ws * Rs^-1 * (C * Rt). Identical rests (ROBOTHEAD) give C = identity.
    const C = new Map(), LIMB = /(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot|ToeBase|Toe_End|Thumb\d|Index\d|Middle\d|Ring\d|Pinky\d)$/;
    const wp = (M, o) => o.getWorldPosition(new THREE.Vector3()), walk = o => { const n = o.name, t = T.get(n), sb = S.get(n);
      if (t && sb && LIMB.test(n)) { const kid = o.children.find(c => (c.isBone || /mixamorig/.test(c.name)) && S.has(c.name)); let c = null;
        if (kid) { const dt = wp(T, kid).sub(wp(T, o)), ds = wp(S, S.get(kid.name).o).sub(wp(S, sb.o)); if (dt.lengthSq() > 1e-12 && ds.lengthSq() > 1e-12) c = new THREE.Quaternion().setFromUnitVectors(dt.normalize(), ds.normalize()); }
        C.set(n, c || (o.parent && C.get(o.parent.name)) || id.clone()); }
      for (const ch of o.children) walk(ch); };
    walk(tgtScene);
    // (build 735) a rig whose MESH leans (CYANIDE ULTRA: her modelled torso pitches 8.5 deg forward over her pelvis -- CYANIDE's leans back 7.5, PEACHES' 6.4, measured --
    // so the same bone pose read 'leaning, weight on her front leg'): cache.lean (deg, def.leanFix) turns her spine / neck / head chain BACK as a rest correction, in every clip
    if (cache && cache.lean) { const lq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -cache.lean * Math.PI / 180); for (const [n] of T) if (/(Spine|Spine1|Spine2|Neck|Head)$/.test(n)) C.set(n, lq.clone()); }
    const vr = (n, w) => C.has(n) ? C.get(n).clone().multiply(w) : w.clone(); // the target's rest, as if posed like the source's
    for (const [n, t] of T) { const s = S.get(n); if (!s || /^weapon_/.test(n)) continue; // (CYANIDE ROBE) weapon joints are never driven by a borrowed clip or stance: weaponJoints seats them (the aim reads the barrel off them)
    const tp = T.get(t.o.parent && t.o.parent.name), sp = S.get(s.o.parent && s.o.parent.name);
    // (build 662, ROACH: his hips hang straight off the Armature, no 'root' node -- the axis turn sits on the hips instead): a parent that is no bone still
    // has a frame -- its model-space rotation -- so A is never left as the identity for a hips whose parents differ
    const pw = (M, sc, o) => { const e = o.parent && M.get(o.parent.name); if (e) return e.w; sc.updateMatrixWorld(true); const qi = sc.getWorldQuaternion(new THREE.Quaternion()).invert(); return o.parent ? qi.multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())) : new THREE.Quaternion(); };
    const A = tp ? vr(t.o.parent.name, tp.w).invert().multiply(pw(S, srcScene, s.o)) : pw(T, tgtScene, t.o).invert().multiply(pw(S, srcScene, s.o)), B = s.w.clone().invert().multiply(vr(n, t.w));
    map.set(n, { A, B, k: n.endsWith('Hips') ? t.o.position.length() / Math.max(1e-6, s.o.position.length()) : 0 }); } }
  const q = new THREE.Quaternion();
  return anims.map(c => { const tracks = [];
    for (const tr of c.tracks) { const i = tr.name.lastIndexOf('.'), bn = tr.name.slice(0, i), prop = tr.name.slice(i + 1), M = map.get(bn); if (!M) continue;
      if (prop === 'quaternion') { const v = new Float32Array(tr.values.length);
        for (let j = 0; j < v.length; j += 4) { q.fromArray(tr.values, j); q.premultiply(M.A).multiply(M.B).normalize().toArray(v, j); }
        tracks.push(new THREE.QuaternionKeyframeTrack(tr.name, tr.times.slice(), v)); }
      else if (prop === 'position' && M.k) { const v = new Float32Array(tr.values.length), p = new THREE.Vector3(); // the hips' path: into the target parent's frame (A), scaled to its legs
        for (let j = 0; j < v.length; j += 3) p.fromArray(tr.values, j).applyQuaternion(M.A).multiplyScalar(M.k).toArray(v, j); tracks.push(new THREE.VectorKeyframeTrack(tr.name, tr.times.slice(), v)); } }
    return new THREE.AnimationClip(c.name, c.duration, tracks); });
}

async function borrowClips(model, url, pick = null, rtgt = false) {
  if (!donors.has(url)) donors.set(url, loadGLTF(url, null, true));
  const g = await donors.get(url), names = new Set(); model.traverse(o => names.add(o.name));
  if (rtgt) { const src = g.scene.clone(true), tgt = model.getObjectByName('face') || model; return retargetClips(src, g.animations.filter(c => pick ? pick.includes(c.name) : BORROW.test(c.name)), tgt, { lean: typeof rtgt === 'number' ? rtgt : 0 }).filter(c => c.tracks.length); }
  const hips = n => { let h = null; n.traverse(o => { if (!h && /Hips$/.test(o.name)) h = o; }); return h; };
  const hw = hips(model), hd = hips(g.scene);
  const fix = hw && hd ? hw.quaternion.clone().multiply(hd.quaternion.clone().invert()) : null;
  const q = new THREE.Quaternion();
  return g.animations.filter(c => pick ? pick.includes(c.name) : BORROW.test(c.name)).map(c => {
    const k = c.clone(); k.tracks = k.tracks.filter(t => t.name.endsWith('.quaternion') && names.has(t.name.split('.')[0]));
    for (const t of k.tracks) if (fix && /Hips$/.test(t.name.split('.')[0]) && fix.angleTo(new THREE.Quaternion()) > 0.05) {
      const v = t.values = Float32Array.from(t.values);
      for (let i = 0; i < v.length; i += 4) { q.fromArray(v, i).premultiply(fix); q.toArray(v, i); }
    }
    return k;
  }).filter(c => c.tracks.length);
}

// THE 3-SECOND EXPORTS. Several files were exported with Cinema 4D's default 72-frame range,
// so every take longer than 3 s is cut mid-motion and snaps back to its first frame on every
// loop. Until they are re-exported, a cut clip's last `CLOSE` seconds are blended back onto
// its first pose, so the snap becomes a short settle. The value arrays are CLONED first: a
// glTF track's arrays are shared between tracks, and editing one in place edits them all.
const CLOSE = 0.6, CUT = 3.0417;
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
function closeLoop(clip) {
  if (Math.abs(clip.duration - CUT) > 0.02) return clip;
  for (const t of clip.tracks) {
    const n = t.getValueSize(), T = t.times, v = t.values = Float32Array.from(t.values), end = T[T.length - 1];
    if (T.length < 3) continue;
    for (let i = 0; i < T.length; i++) {
      const u = (T[i] - (end - CLOSE)) / CLOSE; if (u <= 0) continue;
      const w = u >= 1 ? 1 : u * u * (3 - 2 * u);
      if (n === 4 && t.name.endsWith('.quaternion')) { qa.fromArray(v, i * 4); qb.fromArray(v, 0); qa.slerp(qb, w); qa.toArray(v, i * 4); }
      else for (let k = 0; k < n; k++) v[i * n + k] += (v[k] - v[i * n + k]) * w;
    }
  }
  return clip;
}

/** Load a character. `onProgress(0..1)` when the server sends a length. `anim`: a file to borrow clips from. */
/* ARMS OUT, for a body wearing another body's clips. Jack wears Colin's, and Colin's shoulders sit
   further out than Jack's -- so the same arm rotations hang Jack's arms straight down and a little
   behind him, into his own sides. `out` swings both upper arms away from the body (degrees, about
   the body's own forward axis), `fwd` brings them forward (about its left-right axis), and the
   forearms take back `bend` of the outward swing so the hands still come in toward the hips.
   Everything is measured off the posed shoulders each frame -- no axis is assumed for the rig. */
export function armsOut(model, { out = 0, fwd = 0, bend = 0.5 } = {}) {
  const find = re => { let b = null; model.traverse(o => { if (!b && re.test(o.name)) b = o; }); return b; };
  const L = find(/LeftArm$/), R = find(/RightArm$/), LF = find(/LeftForeArm$/), RF = find(/RightForeArm$/);
  const bones = [L, R, LF, RF].filter(Boolean), saved = bones.map(b => b.quaternion.clone());
  const pl = new THREE.Vector3(), pr = new THREE.Vector3(), left = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), f = new THREE.Vector3();
  const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), P = new THREE.Quaternion(), rot = new THREE.Quaternion();
  const turn = (b, axis, deg, axis2, deg2) => {   // world rotation applied to a bone, written back in its parent's frame
    b.parent.getWorldQuaternion(P);
    rot.setFromAxisAngle(axis, deg * Math.PI / 180); if (axis2) rot.multiply(qb.setFromAxisAngle(axis2, deg2 * Math.PI / 180));
    b.quaternion.premultiply(qa.copy(P).invert().multiply(rot).multiply(P));   // local' = P^-1 R P local
  };
  return {
    apply() {
      if (!L || !R) return;
      bones.forEach((b, i) => saved[i].copy(b.quaternion));
      model.updateMatrixWorld(true);
      L.getWorldPosition(pl); R.getWorldPosition(pr); left.subVectors(pl, pr).normalize();
      f.crossVectors(left, up).normalize();                  // the way he faces: left x up
      turn(L, f, out, left, -fwd); turn(R, f, -out, left, -fwd);
      model.updateMatrixWorld(true);
      if (LF) turn(LF, f, -out * bend); if (RF) turn(RF, f, out * bend);
    },
    undo() { bones.forEach((b, i) => b.quaternion.copy(saved[i])); },
  };
}

/* ARMS OF HIS OWN. Some bodies are so far from the one a clip was made on that its arm turns fold the hands
   through the chest. For those the clip keeps the legs and the back, and the arms are hung from the
   chest as he is built: from the pose he was skinned in, the shortest way down to his sides. Degrees. */
export function armsRest(model, { out = 22, fwd = 8, bend = 24 } = {}) {
  let sk = null; model.traverse(o => { if (o.isSkinnedMesh && (!sk || o.skeleton.bones.length > sk.skeleton.bones.length)) sk = o; }); const B = {}, bn = n => n.replace(/^mixamorig[_:]?/, '');
  sk.skeleton.bones.forEach((b, i) => { const m = sk.skeleton.boneInverses[i].clone().invert(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); m.decompose(p, q, s); B[bn(b.name)] = { b, p, q }; });
  const up = B.Neck ? B.Neck.p.clone().sub(B.Hips.p).normalize() : B.Head.p.clone().sub(B.Hips.p).normalize(), left = B.LeftArm.p.clone().sub(B.RightArm.p).normalize(), f = new THREE.Vector3().crossVectors(left, up).normalize(), r = Math.PI / 180, job = [], chest = B.Spine2;
  for (const S of ['Left', 'Right']) {
    const s = S === 'Left' ? 1 : -1, dir = (o, w) => up.clone().multiplyScalar(-1).addScaledVector(left, s * Math.tan(o * r)).addScaledVector(f, Math.tan(w * r)).normalize(), A = B[S + 'Arm'], F = B[S + 'ForeArm'], H = B[S + 'Hand'];
    const Ru = new THREE.Quaternion().setFromUnitVectors(F.p.clone().sub(A.p).normalize(), dir(out, fwd)), fd = H.p.clone().sub(F.p).normalize().applyQuaternion(Ru), Rf = new THREE.Quaternion().setFromUnitVectors(fd, dir(out * .35, fwd + bend)).multiply(Ru);
    const I = new THREE.Quaternion(), all = [[S + 'Shoulder', I], [S + 'Arm', Ru], [S + 'ForeArm', Rf]]; for (const n in B) if (n.startsWith(S + 'Hand')) all.push([n, Rf]);
    const done = new Map(); for (const [n, R] of all) if (B[n]) done.set(B[n].b, R.clone().multiply(B[n].q)); for (const [b, w] of done) { const P = done.get(b.parent); job.push([b, P ? P.clone().invert().multiply(w) : chest.q.clone().invert().multiply(w)]); }
  }
  return () => { for (const [b, q] of job) b.quaternion.copy(q); };
}

/** `borrow`: the exact clip names to take from `anim` (default: just an idle, a walk and a run) */
export async function loadCharacter(url, onProgress, { anim = null, borrow = null, arms = null, rest = null, retarget = false, extra = null } = {}) {
  const g = await loadGLTF(url, onProgress);
  const model = g.scene;
  let tris = 0, joints = 0;
  { const hid = []; model.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && /collider|hitbox/i.test(o.name)) hid.push(o); }); hid.forEach(o => o.removeFromParent()); }   // a game's invisible hit shapes, left in the file: not part of the body
  model.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;            // skinned bounds lie; a culled hero is a vanished hero
    const geo = o.geometry;
    tris += (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
    if (o.isSkinnedMesh) joints = Math.max(joints, o.skeleton.bones.length);
    for (const m of [].concat(o.material)) {
      // C4D writes BLEND whenever a texture has an alpha channel at all, and a
      // transparent skin sorts against itself: the far side draws over the near.
      if (m.transparent && m.alphaTest === 0) { m.transparent = false; m.depthWrite = true; }
    }
  });
  let clips = g.animations.filter(c => !RESIDUE.test(c.name) && c.tracks.length);
  if (anim && !clips.some(c => /idle/i.test(c.name))) clips = [...await borrowClips(model, anim, borrow, retarget).catch(e => { console.warn('borrow', e); return []; }), ...clips];
  // a few more from a second file (sitting down, a dance), always turned onto this rig through the rest poses
  if (extra) clips = [...clips, ...await borrowClips(model, extra.url, extra.pick, true).catch(e => { console.warn('extra', e); return []; })];
  clips = clips.map(closeLoop);
  const mixer = new THREE.AnimationMixer(model);
  if (arms) {   // a pose correction laid over every clip: taken off before the mixer runs, put back after
    const fix = armsOut(model, arms), up = mixer.update.bind(mixer);
    mixer.update = dt => { fix.undo(); up(dt); fix.apply(); return mixer; };
  }
  if (rest) { const fix = armsRest(model, rest), up = mixer.update.bind(mixer); mixer.update = dt => { up(dt); fix(); return mixer; }; }
  return { model, clips, mixer, tris: Math.round(tris), joints };
}

/** World-space box of what is actually drawn, after the current pose. */
export function skinnedBounds(model) {
  model.updateMatrixWorld(true);
  const box = new THREE.Box3(), v = new THREE.Vector3();
  model.traverse(o => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    const step = Math.max(1, Math.floor(pos.count / 3000));   // a sample is plenty for framing
    for (let i = 0; i < pos.count; i += step) {
      v.fromBufferAttribute(pos, i);
      if (o.isSkinnedMesh) o.applyBoneTransform(i, v);
      v.applyMatrix4(o.matrixWorld);
      box.expandByPoint(v);
    }
  });
  return box;
}

/** Pick a clip by preference, loosely: first name that contains any of `want`. */
export function pickClip(clips, ...want) {
  for (const w of want) {
    const c = clips.find(c => c.name.toLowerCase() === w) || clips.find(c => c.name.toLowerCase().includes(w));
    if (c) return c;
  }
  return clips[0];
}

/** Cross-fade to a clip. `once` plays it through and returns to `back`. */
export function play(mixer, clip, { fade = 0.3, once = false, back = null } = {}) {
  if (!clip) return null;
  const a = mixer.clipAction(clip);
  /* A CROSSFADE THAT KEEPS THE WEIGHTS SUMMING TO ONE. three's fadeIn always starts at 0 and its
     fadeOut always starts at 1, wherever the clip actually is -- so changing clip while a fade is
     still running (up, then down a fifth of a second later, as a throw does) jumped a half-faded
     clip back to full (a total near 2: the pose overdriven) or a returning one back to nothing (a
     total under 1: the rest of the weight goes to the BIND pose, the T-pose flash). Each clip fades
     from the weight it HAS: the others down to 0, this one up to 1, over the same time -- so if
     they summed to 1 before, they sum to 1 all the way. A clip still fading out when it is asked
     for again carries on from where it is rather than restarting. */
  const w0 = a.enabled && a.isScheduled() ? a.getEffectiveWeight() : 0;   // (a never-played action reports weight 1 before it has run)
  if (w0 < 0.001 || once) a.reset();
  a.enabled = true; a.setEffectiveWeight(1); a._scheduleFading(fade, w0, 1); a.play();
  a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
  a.clampWhenFinished = once;
  // Ask the WEIGHT, never isRunning(): a finished LoopOnce clip is paused, so it
  // is "not running" while still holding its last frame at full weight.
  for (const other of mixer._actions) {
    if (other === a) continue;
    const w = other.isScheduled() ? other.getEffectiveWeight() : 0; if (w > 0) { other.stopFading(); other._scheduleFading(fade, w, 0); }
  }
  if (once && back) {
    const done = e => { if (e.action !== a) return; mixer.removeEventListener('finished', done); play(mixer, back, { fade }); };
    mixer.addEventListener('finished', done);
  }
  return a;
}
