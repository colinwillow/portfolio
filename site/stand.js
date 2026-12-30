// A PERSON STANDING THERE. Most of the borrowed bodies share one fighter's "ready" stance: legs apart,
// elbows out, claws. This throws that away and stands each of them up from the pose they were modelled in:
// weight on one leg, arms hanging from the shoulder, hands half closed and turned in, breathing, looking
// about. Baked to ordinary clips (stand, wave, bow), so everything downstream crossfades them like any other.
import * as THREE from '../vendor/three.module.min.js';
const Q = () => new THREE.Quaternion(), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D = Math.PI / 180, bn = n => /^mixamorig/.test(n) ? n.replace(/^mixamorig[_:]?/, '').replace(/(?<=[a-z]\d?)_\d+$/, '') : n, sin = Math.sin, smooth = u => (u = Math.min(1, Math.max(0, u))) * u * (3 - 2 * u);

/** o: { out, fwd, bend: the arms · legs, knee: the stance · curl: the fingers · twist: palms in · side: which leg carries him (1 = his left) } degrees */
export function relax(model, clips, o = {}) {
  const { out = 16, fwd = 4, bend = 16, legs = 4, knee = 9, curl = 16, twist = 0, side = 1, lean = 0, add = 0 } = o;
  let sk = null; model.traverse(m => { if (m.isSkinnedMesh && (!sk || m.skeleton.bones.length > sk.skeleton.bones.length)) sk = m; }); model.updateMatrixWorld(true);
  const all = [], B = {}; sk.skeleton.bones.forEach((b, i) => { const p = V(), q = Q(), s = V(); sk.skeleton.boneInverses[i].clone().invert().decompose(p, q, s); const e = { b, p, q: q.normalize(), n: bn(b.name) }; all.push(e); B[e.n] ||= e; }); for (let b = B.Hips.b.parent; b; b = b.parent) { const i = all.findIndex(e => e.b === b); if (i >= 0) all.splice(i, 1); }   // (what the hips hang from stays as it is)
  const by = new Map(all.map(e => [e.b, e]));
  /* A FLAT RECORDING (Santa, Murray...) hangs every bone off one root, hat and cigar included. The body is put
     back together by name, and whatever is not a body part rides on the nearest bone as it did in the clip. */
  const OVER = n => n === 'Hips' ? null : n === 'Spine' || /UpLeg$/.test(n) ? 'Hips' : n === 'Spine1' ? 'Spine' : n === 'Spine2' ? 'Spine1' : n === 'Neck' || /Shoulder$/.test(n) ? 'Spine2' : n === 'Head' ? 'Neck' : n.replace(/(Left|Right)(\w+)$/, (m, a, b) => a + ({ Leg: 'UpLeg', Foot: 'Leg', ToeBase: 'Foot', Arm: 'Shoulder', ForeArm: 'Arm', Hand: 'ForeArm' }[b] || (/1$/.test(b) ? 'Hand' : b.replace(/\d$/, d => d - 1))));
  const flat = B.Spine && B.Spine.b.parent === B.Hips.b.parent, props = [];
  if (flat) {
    const keep = all.map(e => [e.b, e.b.position.clone(), e.b.quaternion.clone(), e.b.scale.clone()]), c = clips[0], mx = new THREE.AnimationMixer(model); if (c) { mx.clipAction(c).play(); mx.setTime(.05); } model.updateMatrixWorld(true); const core = ['Head', 'Hips', 'Spine', 'Spine1', 'Spine2'].map(n => B[n]).filter(Boolean), a = V(), z = V();
    for (let i = all.length; i--;) { const e = all[i]; if (/^mixamorig/.test(e.b.name) || !/^\w/.test(e.n) || e.b.parent !== B.Hips.b.parent) continue; e.b.getWorldPosition(a); const on = /hat|cigar|glass|goggle/i.test(e.n) ? B.Head : core.map(x => [x.b.getWorldPosition(z).distanceTo(a), x]).sort((p, q) => p[0] - q[0])[0][1], m = on.b.matrixWorld.clone().invert().multiply(e.b.matrixWorld), q = Q(), t = V(); m.decompose(t, q, z); t.multiplyScalar(on.b.getWorldScale(z).x); props.push({ b: e.b, on, q, t }); all.splice(i, 1); by.delete(e.b); }
    mx.stopAllAction(); mx.uncacheRoot(model); for (const [b, p, q, k] of keep) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(k); } model.updateMatrixWorld(true);
  }
  for (const e of all) e.up = by.get(e.b.parent) || (flat && B[OVER(e.n)] !== e && B[OVER(e.n)]) || null; for (const e of all) if (e.up) (e.up.kids ||= []).push(e);
  const depth = e => { let d = 0; while (e = e.up) d++; return d; }; all.sort((a, b) => depth(a) - depth(b));
  const up = (B.Neck || B.Head).p.clone().sub(B.Hips.p).normalize(), left = B.LeftArm.p.clone().sub(B.RightArm.p); left.addScaledVector(up, -left.dot(up)).normalize(); const f = V().crossVectors(left, up).normalize();
  // he may have been skinned lying down: this stands his bind pose up, facing +Z
  const R0 = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(left, up, f)).invert(), turn = (ax, deg) => Q().setFromAxisAngle(ax, deg * D), aim = (from, to) => Q().setFromUnitVectors(from.clone().normalize(), to.clone().normalize());
  const dir = (s, o, w) => up.clone().negate().addScaledVector(left, s * Math.tan(o * D)).addScaledVector(f, Math.tan(w * D)).normalize(), seg = (a, b) => B[b].p.clone().sub(B[a].p).normalize();
  // which bones go with which: every bone takes the turn of its nearest named ancestor
  const NAMED = /^(Hips|Spine\d?|Neck|Head|(Left|Right)(Shoulder|Arm|ForeArm|Hand|UpLeg|Leg|Foot))$/, rootP = B.Hips.b.parent, rootW = rootP.matrixWorld.clone().invert(), fingers = all.filter(e => /^(Left|Right)Hand(?!Thumb)\w+\d$/.test(e.n) && !/4$|_end/i.test(e.n) && e.kids), thumbs = all.filter(e => /HandThumb[123]$/.test(e.n));

  function pose(t, act, u) {       // everybody's turn away from how he was modelled, in his own frame
    const R = {}, br = sin(t * 1.57), sw = sin(t * .785), look = act ? 0 : 9 * smooth(.5 + 1.4 * sin(t * .785 + .6)) - 4.5, bow = act === 'bow' ? u : 0, wv = act === 'wave' ? u : 0;
    const roll = (2.0 + .8 * sw) * side, H = R.Hips = turn(f, roll).multiply(turn(up, -3 * side + sw)), S = R.Spine = turn(f, roll * .3).multiply(turn(left, lean * .4 + bow * 14)); R.Spine1 = turn(f, -roll * .5).multiply(turn(left, lean * .8 + bow * 26 + br * .5)); R.Spine2 = turn(f, -roll).multiply(turn(up, 2 * side - sw * .6)).multiply(turn(left, lean + bow * 36 - br * 1.1));
    R.Neck = turn(f, -roll * .4 + wv * 3).multiply(turn(up, look * .4)).multiply(turn(left, bow * 44 + 2)); R.Head = turn(f, -roll * .2 + wv * 5).multiply(turn(up, look)).multiply(turn(left, bow * 50 + 1 + br * .6));
    for (const N of ['Left', 'Right']) {
      const s = N === 'Left' ? 1 : -1, C = R.Spine2, lag = sin(t * 1.57 - .7) * .9, w = N === 'Right' ? wv : 0, free = side !== s;
      const g = free ? 1 : 0, hipT = dir(s, legs + g * 5, g * knee * .9), shinT = dir(s, legs + g * 3, -g * knee * .75), foot = turn(up, s * (5 + g * 13));
      const U = R[N + 'UpLeg'] = turn(up, s * g * 9).multiply(aim(seg(N + 'UpLeg', N + 'Leg'), hipT)); const kd = seg(N + 'Leg', N + 'Foot').applyQuaternion(U); R[N + 'Leg'] = aim(kd, shinT).multiply(U); R[N + 'Foot'] = foot;
      const hang = dir(s, out + (free ? 2 : 0) + lag * .5, fwd + sw * 1.2 + (free ? 2 : -1)), raise = V().addScaledVector(left, s * .80).addScaledVector(up, .05).addScaledVector(f, .42).normalize(), a = hang.lerp(raise, w).normalize();
      const K = R[N + 'Arm'] = turn(a, s * twist).multiply(aim(seg(N + 'Arm', N + 'ForeArm'), a)); R[N + 'Shoulder'] = turn(f, s * (br * .8 + w * 7));
      const low = dir(s, out * .15 - 2, fwd + bend + (free ? 3 : 0) + lag), high = V().addScaledVector(left, s * (.22 + .34 * sin(t * 9))).addScaledVector(up, 1).addScaledVector(f, .22).normalize(), fa = low.lerp(high, w).normalize(), F = R[N + 'ForeArm'] = aim(seg(N + 'ForeArm', N + 'Hand').applyQuaternion(K), fa).multiply(K);
      if (w) F.premultiply(turn(fa, s * 95 * w)); R[N + 'Hand'] = w ? F.clone() : turn(f, s * -4).multiply(F); for (const k of ['Shoulder', 'Arm', 'ForeArm', 'Hand']) { const y = act === 'bow' ? .25 : 1; R[N + k].premultiply(Q().slerp(C, y)); }
      // fingers: closed toward the palm, more at each knuckle
      const arm = seg(N + 'Arm', N + 'Hand'), palm = up.clone().negate(); palm.addScaledVector(arm, -palm.dot(arm)).normalize();
      for (const e of fingers) if (e.n.startsWith(N)) { const k = +/(\d)$/.exec(e.n)[1], c = e.kids[0], d = c ? c.p.clone().sub(e.p).normalize() : arm, ax = V().crossVectors(d, palm); if (ax.lengthSq() > .05) R[e.n] = R[N + 'Hand'].clone().multiply(turn(ax.normalize(), curl * k * (1 - .8 * w) * (.75 + .15 * k))); }
      for (const e of thumbs) if (e.n.startsWith(N)) R[e.n] = R[N + 'Hand'].clone().multiply(turn(arm, s * -curl * .5 * (1 - w)));
    }
    return R;
  }
  function solve(R) {              // world turns -> local turns, and the hips dropped so the carrying foot is on the ground
    const W = new Map(), P = new Map(), L = new Map(), T = new Map(), of = e => { let x = e; while (x) { if (R[x.n] && (x === e || !/Hand\w/.test(x.n) || /Hand/.test(e.n))) return R[x.n]; x = x.up; } return Q(); };
    for (const e of all) { const r = of(e); T.set(e, r); W.set(e, R0.clone().multiply(r).multiply(e.q)); const p = e.up; L.set(e, (p && !flat ? W.get(p).clone().invert() : e.b.parent.getWorldQuaternion(Q()).invert()).multiply(W.get(e))); P.set(e, p ? P.get(p).clone().add(e.p.clone().sub(p.p).applyQuaternion(T.get(p)).applyQuaternion(R0)) : e.p.clone().applyQuaternion(R0)); }
    const at = n => P.get(B[n]), was = n => B[n].p.clone().applyQuaternion(R0), dy = Math.max(was('LeftFoot').y - at('LeftFoot').y, was('RightFoot').y - at('RightFoot').y), mx = (at('LeftFoot').x + at('RightFoot').x) / 2, h = P.get(B.Hips);
    const G = flat ? new Map(all.map(e => { const v = P.get(e); return [e.b, [L.get(e), V(v.x - mx, v.y + dy, v.z).applyMatrix4(rootW)]]; })) : null; if (flat) for (const k of props) { const v = P.get(k.on), w = W.get(k.on); G.set(k.b, [rootP.getWorldQuaternion(Q()).invert().multiply(w).multiply(k.q), k.t.clone().applyQuaternion(w).add(v).add(V(-mx, dy, 0)).applyMatrix4(rootW)]); }
    return { L, G, hip: V(h.x - mx, h.y + dy, h.z).applyMatrix4(rootW) };
  }
  const bake = (name, len, fps, act, env) => { if (flat) { const n = Math.round(len * fps) + 1, t = new Float32Array(n), K = [...all, ...props].map(e => [e.b, new Float32Array(n * 4), new Float32Array(n * 3)]); for (let i = 0; i < n; i++) { t[i] = i / fps; const s = solve(pose(t[i], act, act ? env(t[i] / len) : 0)); for (const [b, q, p] of K) { const [x, y] = s.G.get(b); x.toArray(q, i * 4); y.toArray(p, i * 3); } } return new THREE.AnimationClip(name, len, K.flatMap(([b, q, p]) => [new THREE.QuaternionKeyframeTrack(b.name + '.quaternion', t, q), new THREE.VectorKeyframeTrack(b.name + '.position', t, p)])); }
    const n = Math.round(len * fps) + 1, t = new Float32Array(n), q = new Map(all.map(e => [e, new Float32Array(n * 4)])), hp = new Float32Array(n * 3); for (let i = 0; i < n; i++) { t[i] = i / fps; const s = solve(pose(t[i], act, act ? env(t[i] / len) : 0)); for (const e of all) s.L.get(e).toArray(q.get(e), i * 4); s.hip.toArray(hp, i * 3); } return new THREE.AnimationClip(name, len, [...all.map(e => new THREE.QuaternionKeyframeTrack(e.b.name + '.quaternion', t, q.get(e))), new THREE.VectorKeyframeTrack(B.Hips.b.name + '.position', t, hp)]); };
  /* ONE FLOOR. The stand is built on the ground he was modelled on; his own clips may carry him on another
     (half a body higher, for the Night Shift people). The baked ones are moved onto the floor of his clips. */
  const ground = made => { const ref = clips.find(c => /idle|calm|stand/i.test(c.name)) || clips.find(c => /^walk/i.test(c.name)) || clips[0]; if (!ref) return made; const keep = [...all, ...props].map(e => [e.b, e.b.position.clone(), e.b.quaternion.clone(), e.b.scale.clone()]), feet = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map(n => B[n]?.b).filter(Boolean), w = V();
    const low = c => { const mx = new THREE.AnimationMixer(model); mx.clipAction(c).play(); let y = 1e9; for (let i = 0; i < 6; i++) { mx.setTime(c.duration * (i + .5) / 6); model.updateMatrixWorld(true); for (const f of feet) y = Math.min(y, f.getWorldPosition(w).y); } mx.stopAllAction(); mx.uncacheRoot(model); for (const [b, p, q, k] of keep) { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(k); } model.updateMatrixWorld(true); return y; };
    const dy = low(ref) - low(made[0]); if (Math.abs(dy) < 1e-4) return made; const d = V(0, dy, 0).applyMatrix4(rootW).sub(V().applyMatrix4(rootW)); for (const c of made) for (const t of c.tracks) if (/\.position$/.test(t.name)) for (let i = 0; i < t.values.length; i += 3) { t.values[i] += d.x; t.values[i + 1] += d.y; t.values[i + 2] += d.z; } return made; };
  const hold = (a, b) => u => smooth(u / a) * smooth((1 - u) / b), made = ground([bake('stand', 8, 8), bake('wave', 2.6, 20, 'wave', hold(.2, .22)), bake('bow', 2.8, 14, 'bow', hold(.3, .35))]); if (add) return [made[0], ...clips.filter(c => c.name !== 'stand'), ...(clips.some(c => /^(wave|waving|greet)$/.test(c.name)) ? [] : [made[1]])];   // (somebody with moves of their own keeps them)
  // his walk keeps its legs and back; the arms hang and swing against the legs
  const walk = clips.find(c => /^walk/i.test(c.name)); if (walk) {
    const k = walk.clone(), ARM = /(Shoulder|Arm|Hand)/, keep = all.map(e => [e.b, e.b.position.clone(), e.b.quaternion.clone()]), mx = new THREE.AnimationMixer(model), n = 17, t = new Float32Array(n), arms = all.filter(e => ARM.test(e.n)), q = new Map(arms.map(e => [e, new Float32Array(n * 4)])), a = V(), b = V(); mx.clipAction(walk).play(); const swing = [];
    for (let i = 0; i < n; i++) { t[i] = walk.duration * i / (n - 1); mx.setTime(Math.min(t[i], walk.duration - 1e-3)); model.updateMatrixWorld(true); swing.push(['Left', 'Right'].map(N => { B[N + 'UpLeg'].b.getWorldPosition(a); B[N + 'Leg'].b.getWorldPosition(b); b.sub(a).normalize(); return b.z; })); } mx.stopAllAction(); mx.uncacheRoot(model); for (const [x, p, r] of keep) { x.position.copy(p); x.quaternion.copy(r); }
    for (let i = 0; i < n; i++) { const R = pose(0); for (const [j, N] of ['Left', 'Right'].entries()) { const g = turn(left, swing[i][j] * 38); for (const m in R) if (m.startsWith(N) && ARM.test(m) && !/Shoulder/.test(m)) R[m].premultiply(g); } const s = solve(R); for (const e of arms) s.L.get(e).toArray(q.get(e), i * 4); }
    const names = new Set(arms.map(e => e.b.name)); k.tracks = [...k.tracks.filter(x => !names.has(x.name.split('.')[0])), ...arms.map(e => new THREE.QuaternionKeyframeTrack(e.b.name + '.quaternion', t, q.get(e)))]; made.push(k);
  }
  return made;
}
