// runs in the game's page. REC(root, meshes, clips, stepper): geometry + every bone, frame by frame, as the game moves it
window.REC = async (T, root, list, clips, fps = 20) => {
  const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
  const bones = [], id = new Map(), inv = [], parts = [], texs = [], tid = new Map(), M = new T.Matrix4(), N3 = new T.Matrix3(), v = new T.Vector3(), rid = root.matrixWorld.clone().invert();
  const tex = async t => { if (!t) return -1; if (tid.has(t)) return tid.get(t); const im = t.image, c = document.createElement('canvas'); c.width = Math.min(1024, im.width); c.height = Math.round(c.width * im.height / im.width); const g = c.getContext('2d'); if (t.userData?.flip) { } g.drawImage(im, 0, 0, c.width, c.height); tid.set(t, texs.length); texs.push(c.toDataURL('image/webp', .88)); return texs.length - 1; };
  for (const m of list) {
    const g = m.geometry, P = g.attributes.position, NN = g.attributes.normal, UV = g.attributes.uv, C = g.attributes.color, n = P.count, J = new Uint16Array(n * 4), W = new Float32Array(n * 4), p = new Float32Array(n * 3), nn = new Float32Array(n * 3); let map;
    const own = (key, bone, bi) => { if (!id.has(key)) { id.set(key, bones.length); bones.push(bone); inv.push(bi); } return id.get(key); };
    if (m.isSkinnedMesh) map = m.skeleton.bones.map((b, i) => own(b.uuid + m.skeleton.boneInverses[i].elements.map(x => x.toFixed(4)).join(), b, m.skeleton.boneInverses[i].clone()));
    else map = [own(m.uuid, m, new T.Matrix4())];
    const bind = m.isSkinnedMesh ? m.bindMatrix : new T.Matrix4(); N3.getNormalMatrix(bind);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(P, i).applyMatrix4(bind).toArray(p, i * 3); NN && v.fromBufferAttribute(NN, i).applyMatrix3(N3).normalize().toArray(nn, i * 3); if (m.isSkinnedMesh) { let s = 0; for (let k = 0; k < 4; k++) { J[i * 4 + k] = map[g.attributes.skinIndex.getComponent(i, k)] ?? 0; s += W[i * 4 + k] = g.attributes.skinWeight.getComponent(i, k); } for (let k = 0; k < 4; k++) W[i * 4 + k] /= s || 1; } else { J[i * 4] = map[0]; W[i * 4] = 1; } }
    let ix = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i); const dr = g.drawRange; if (dr.count !== Infinity || dr.start) ix = ix.slice(dr.start, Math.min(ix.length, dr.start + dr.count));
    const uv = UV && new Float32Array(n * 2), col = C && new Uint8Array(n * 3); for (let i = 0; i < n; i++) { if (uv) { uv[i * 2] = UV.getX(i); uv[i * 2 + 1] = UV.getY(i); } if (col) for (let k = 0; k < 3; k++) col[i * 3 + k] = Math.max(0, Math.min(255, C.getComponent(i, k) * 255)); }
    const u = m.material.uniforms || {}; parts.push({ n, p: b64(p), nn: b64(nn), J: b64(J), W: b64(W), ix: b64(ix), uv: uv && b64(uv), col: col && b64(col), t0: await tex(u.uMap?.value || m.material.map), t1: await tex(u.uFm?.value) });
  }
  const frame = () => { root.updateMatrixWorld(true); const o = new Float32Array(bones.length * 16); M.copy(root.matrixWorld).invert(); const q = new T.Matrix4(); bones.forEach((b, i) => { b.updateWorldMatrix(true, false); q.multiplyMatrices(M, b.matrixWorld).toArray(o, i * 16); }); return o; };
  const out = {}; for (const [name, sec, start, step, loop] of clips) { await start?.(); const F = []; for (let t = 0; t <= sec + 1e-6; t += 1 / fps) { F.push(frame()); const k = 3; for (let i = 0; i < k; i++) step(1 / fps / k); } const all = new Float32Array(F.length * bones.length * 16); F.forEach((f, i) => all.set(f, i * bones.length * 16)); out[name] = { n: F.length, loop: !!loop, m: b64(all) }; }
  return JSON.stringify({ fps, bones: bones.map((b, i) => (b.name || 'part') + '_' + i), inv: b64(Float32Array.from(inv.flatMap(m => m.elements))), parts, texs, clips: out });
};
