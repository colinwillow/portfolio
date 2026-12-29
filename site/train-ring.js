// WHAT HANGS BEHIND HIM, AS PART OF THE PLACE. The site's particles and its turning squares used to be a picture
// laid over the station. Here they are in it: the particles are points in the room, coming down the back,
// round the bend and forward over the wet ground, where they bounce; the squares are light, thrown on the
// upright and folded onto the floor where the two meet, so the floor half runs toward you.
import * as THREE from '../vendor/three.module.min.js';
import { U, COMMON } from './ink.js?v=66f95e0c';

const MAX = 3200, BEND = 0.55, hash = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
export function backdrop(scene, home, Z) {      // Z = where the ground begins, behind him
  // ---- the squares: one picture, on two planes ----
  const c = document.createElement('canvas'), g = c.getContext('2d', { alpha: false }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const S = { uTex: { value: t }, uK: { value: 0 }, uVP: { value: new THREE.Matrix4() }, uZ: { value: Z } }, light = flat => { const m = new THREE.Mesh(flat ? new THREE.PlaneGeometry(26, 9).rotateX(-Math.PI / 2).translate(home.x, 0.004, Z + 4.5) : new THREE.PlaneGeometry(26, 9).translate(home.x, 4.5, Z), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !flat, blending: THREE.AdditiveBlending, uniforms: { ...U, ...S }, vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: COMMON + `uniform sampler2D uTex; uniform float uK, uZ; uniform mat4 uVP; varying vec3 vP; void main(){ if (vP.y < uClip) discard; ${flat ? 'float z = vP.z - uZ; vec3 q = vec3(vP.x, -z, uZ);' : 'vec3 q = vP;'} vec4 h = uVP * vec4(q, 1.); vec2 uv = h.xy / h.w * .5 + .5; if (uv.x < 0. || uv.x > 1. || uv.y < 0. || uv.y > 1.) discard;
      vec3 c = max(texture2D(uTex, uv).rgb - .07, 0.); float l = dot(c, vec3(.35, .45, .2)), n = texture2D(uNo, ${flat ? 'vP.xz' : 'vP.xy'} * .3).g; c = mix(vec3(l) * vec3(1.05, 1.03, .94), c, .30) * (.6 + .6 * smoothstep(.34, .60, n)); ${flat ? 'c *= .85 * (1. - smoothstep(1.2, 4.2, z));' : ''} gl_FragColor = vec4(min(c, vec3(.6)) * uK * .62, 1.); }` })); m.frustumCulled = false; m.renderOrder = 4; m.layers.set(1); scene.add(m); return m; };
  const sheets = [light(false), light(true)];
  // ---- the particles ----
  const P = new Float32Array(MAX * 3), A = new Float32Array(MAX * 2), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(A, 2)); geo.setDrawRange(0, 0);
  /* MANY BALLS, ONE BODY (the way Night Shift draws its smoke): no line round any of them and nothing see-through.
     Each is a real ball -- it cuts into its neighbours by depth -- and the light falls across the whole heap: a
     ball's own roundness is half of its shading, the other half is which way the heap itself is turned there. */
  const F = new Float32Array(MAX * 3), uH = { value: 800 }; geo.setAttribute('aN', new THREE.BufferAttribute(F, 3)); const pts = new THREE.Points(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: true, uniforms: { ...U, uK: S.uK, uH }, vertexShader: 'attribute vec2 aS; attribute vec3 aN; uniform float uH; varying float vB, vR, vS; varying vec3 vN, vW, vV; varying vec2 vZ; void main(){ vB = aS.y; vN = aN; vR = aS.x; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vV = position * 3.1; vec4 q = viewMatrix * w; vZ = vec2(projectionMatrix[2][2], projectionMatrix[3][2]); vS = q.z; gl_Position = projectionMatrix * q; gl_PointSize = max(1.2, aS.x * 2. * abs(projectionMatrix[1][1]) * uH * .5 / gl_Position.w); }',
    fragmentShader: COMMON + `uniform float uK; varying float vB, vR, vS; varying vec3 vN, vW, vV; varying vec2 vZ; void main(){ if (vW.y < uClip) discard; vec2 q = (gl_PointCoord - .5) * vec2(2., -2.); float d = dot(q, q); if (d > 1.) discard; float h = sqrt(1. - d), z = vS + h * vR; gl_FragDepth = clamp(.5 * (vZ.x * z + vZ.y) / -z + .5, 0., 1.);
      vec3 N = vec3(q, h), L = normalize(vec3(-.46, .80, .42)); vec2 u = (vW.xy + q * vR) * .62; float n = texture2D(uNo, u).g * .6 + texture2D(uNo, u * 2.6 + .3).g * .4 - .5, m = min(1., vN.z); vec3 B = normalize(vec3(vN.xy * 1.25, .55)); float own = dot(N, L), all = dot(normalize(N * .42 + B), L), l = mix(own, all, m * .58) + n * .10;
      vec3 a = mix(vec3(.62, .64, .60), vec3(.97, .94, .85), vB), c = a * vec3(.36, .42, .43); c = mix(c, a * vec3(.66, .71, .70), smoothstep(-.12, .26, l)); c = mix(c, a * .93, smoothstep(.30, .62, l)); c = mix(c, vec3(1.03, 1.0, .92), smoothstep(.80, .98, l) * .7); c *= 1. - .26 * m * smoothstep(.05, .60, -B.y); gl_FragColor = vec4(paper(c), uK); }` })); pts.onBeforeRender = r => { const q = r.getRenderTarget(); uH.value = q ? q.height : r.domElement.height; }; pts.frustumCulled = false; pts.renderOrder = 7; scene.add(pts);
  // a ring runs out in the wet where one has landed; and each has its small dark-to-light contact under it
  const N = 28, rings = new THREE.InstancedMesh(new THREE.RingGeometry(.86, 1, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { uK: S.uK }, vertexShader: 'attribute float iA; varying float vA; void main(){ vA = iA; gl_Position = projectionMatrix * viewMatrix * instanceMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uK; varying float vA; void main(){ gl_FragColor = vec4(.93, .91, .82, vA * uK); }' }), N), ra = new Float32Array(N), rl = Array.from({ length: N }, () => ({ t: 9, x: 0, z: 0, s: 1 })), M = new THREE.Matrix4(); rings.geometry.setAttribute('iA', new THREE.InstancedBufferAttribute(ra, 1)); rings.frustumCulled = false; rings.renderOrder = 5; rings.layers.set(1); scene.add(rings); let rn = 0;
  const GX = 40, GN = 100, net = new Float32Array(GX * GN), tmp = new Float32Array(GX * GN);
  const phase = new Float32Array(MAX), seen = { x: new Float32Array(MAX), y: new Float32Array(MAX), r: new Float32Array(MAX), li: null, lut: null }, lum = new Map(), vp = new THREE.Matrix4();
  const bright = q => { let v = lum.get(q); if (v == null) { const m = /(\d+)\D+(\d+)\D+(\d+)/.exec(q), h = /^#(..)(..)(..)/.exec(q); const k = m ? [+m[1], +m[2], +m[3]] : h ? [1, 2, 3].map(i => parseInt(h[i], 16)) : [200, 200, 200]; lum.set(q, v = Math.min(1, (k[0] * .35 + k[1] * .45 + k[2] * .2) / 190)); if (lum.size > 4000) lum.clear(); } return v; };
  return {
    seen, k: S.uK,
    /** dots: the engine's last frame in page pixels of a w x h picture; canvases: what else hangs there */
    step(dt, camera, w, h, D, canvases, show) {
      const vis = show > .02; for (const m of [...sheets, pts, rings]) m.visible = vis; S.uK.value = show; vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); S.uVP.value.copy(vp); const m = vp.elements;
      if (vis) { const k = Math.min(1.25, 900 / w), cw = Math.round(w * k), ch = Math.round(h * k); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; t.dispose(); } g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, cw, ch); g.globalCompositeOperation = 'lighten'; for (const s of canvases) { const q = s.width / (s.clientWidth || w); g.drawImage(s, 0, 0, w * q, h * q, 0, 0, cw, ch); } t.needsUpdate = true; }
      if (!D) { geo.setDrawRange(0, 0); return; }
      const n = Math.min(D.n, MAX), { x: X, y: Y, r: R, li, lut } = D.drawn, a0 = m[5], b0 = m[9] * Z + m[13], a1 = m[7], b1 = m[11] * Z + m[15], sx = m[0], flat = BEND * Math.PI / 2; seen.li = li; seen.lut = lut;
      for (let i = 0; i < n; i++) {
        const ny = 1 - 2 * Y[i] / h, up = (ny * b1 - b0) / (a0 - ny * a1), wz = a1 * up + b1, px = home.x + ((2 * X[i] / w - 1) * wz) / sx, rad = R[i] * 2 / h * wz / a0; let y = up, z = Z, j = i * 3, r = rad;   // where it hangs on the upright, in metres
        if (up < BEND) { const s = BEND - up; if (s < flat) { const a = s / BEND; y = BEND - BEND * Math.sin(a); z = Z + BEND - BEND * Math.cos(a); phase[i] = 0; } else {
          z = Z + BEND + (s - flat) * 1.9; const T = .42 + .5 * hash(i * 3 + 1), o = phase[i], u = phase[i] = o + dt / T; y = 0; const f = u - Math.floor(u); y = 4 * f * (1 - f) * (.05 + .30 * T * T);            // on the ground: it hops
          if (Math.floor(u) !== Math.floor(o) && R[i] > 0 && (i * 7 + Math.floor(u)) % 9 === 0) { const q = rl[rn = (rn + 1) % N]; if (q.t > .35) { q.t = 0; q.x = px; q.z = z; q.s = .07 + .10 * T; } } } y = Math.max(y, 0) + r * .9; }
        P[j] = px; P[j + 1] = y; P[j + 2] = z; A[i * 2] = r; A[i * 2 + 1] = R[i] > 0 ? bright(lut[li[i]] || '') : 0;
        const ww = m[3] * px + m[7] * y + m[11] * z + m[15]; seen.x[i] = ((m[0] * px + m[4] * y + m[8] * z + m[12]) / ww + 1) / 2 * w; seen.y[i] = (1 - (m[1] * px + m[5] * y + m[9] * z + m[13]) / ww) / 2 * h; seen.r[i] = R[i] > 0 ? r * a0 / ww * h / 2 : 0;
      }
      // which way the heap faces at each ball: how much stuff there is round about, on a coarse net, smoothed; downhill is out
      { const C = w / GX, H2 = Math.ceil(h / C) + 1, GY = Math.min(GN, H2); net.fill(0); for (let i = 0; i < n; i++) { if (seen.r[i] <= 0) continue; const a = seen.x[i] / C | 0, b = seen.y[i] / C | 0; if (a > 0 && b > 0 && a < GX - 1 && b < GY - 1) net[b * GX + a] += seen.r[i] * seen.r[i] * 3.2 / (C * C); } for (let p = 0; p < 2; p++) { for (let b = 1; b < GY - 1; b++) for (let a = 1; a < GX - 1; a++) { const q = b * GX + a; tmp[q] = (net[q] * 4 + (net[q - 1] + net[q + 1] + net[q - GX] + net[q + GX]) * 2 + net[q - GX - 1] + net[q - GX + 1] + net[q + GX - 1] + net[q + GX + 1]) / 16; } net.set(tmp); }
        const ez = 1 - Math.exp(-7 * dt); for (let i = 0; i < n; i++) { const a = Math.max(1, Math.min(GX - 2, seen.x[i] / C | 0)), b = Math.max(1, Math.min(GY - 2, seen.y[i] / C | 0)), q = b * GX + a, dx = net[q - 1] - net[q + 1], dy = net[q + GX] - net[q - GX], l = Math.hypot(dx, dy) + .10, j = i * 3; F[j] += (dx / l - F[j]) * ez; F[j + 1] += (dy / l - F[j + 1]) * ez; F[j + 2] += (Math.min(1, net[q] * 1.5) - F[j + 2]) * ez; } geo.attributes.aN.needsUpdate = true; }
      geo.setDrawRange(0, n); geo.attributes.position.needsUpdate = geo.attributes.aS.needsUpdate = true;
      rl.forEach((q, i) => { q.t += dt; const u = q.t / .75; ra[i] = u < 1 ? .42 * (1 - u) : 0; rings.setMatrixAt(i, M.makeScale(q.s * (.3 + u * 1.5), 1, q.s * (.3 + u * 1.5)).setPosition(q.x, .006, q.z)); }); rings.instanceMatrix.needsUpdate = rings.geometry.attributes.iA.needsUpdate = true;
    },
    dispose() { t.dispose(); },
  };
}
