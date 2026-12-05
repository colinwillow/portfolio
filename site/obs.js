// THE OBS OVERLAY (/obs): Colin standing on the desk in the foreground of a live video.
//
// OBS loads this page as a Browser Source and lays it over the camera: the canvas is transparent,
// there is no UI at all, and an invisible floor under his feet catches only his shadow, so he reads
// as standing on the desk. Everything you need to line him up with the camera is a URL param (the
// list is PARAMS below, and the page logs the current values as a copyable query string).
//
// He is the same Colin as the site: same model, idle, blend-shape lip sync, brain and voice -- the
// brain and the ElevenLabs key stay on the worker exactly as before; this page holds no secret.
// When YOU talk he looks up at the camera. That needs a level from your mic, from either
//   a) getUserMedia, where this browser allows it, or
//   b) OBS itself, over obs-websocket (ws://127.0.0.1:4455), reading the InputVolumeMeters of the
//      input named in &mic=. The password comes in &obspw= on the URL typed into OBS, and is never
//      stored or logged.
// With neither, he simply idles. &talk=1 turns on the conversation (off by default).
import * as THREE from '../vendor/three.module.min.js';
import { loadCharacter, skinnedBounds, pickClip, play } from './rig.js?v=e9487a7b';
import { mouth, speakBuffer, hush, VISEME, JAW } from './speech.js?v=86e3fd1c';
import { createBrain, voice, paintMouth, canon } from './colin.js?v=dad596f7';
import { OBS, SUB } from './obsws.js?v=9a081a36';

// ---- params -------------------------------------------------------------------------------------
const Q = new URLSearchParams(location.search);
const num = (k, d) => { const v = parseFloat(Q.get(k)); return Number.isFinite(v) ? v : d; };
const vec = (k, d) => { const v = String(Q.get(k) ?? '').split(',').map(Number); return v.length === 3 && v.every(Number.isFinite) ? v : d; };
const PARAMS = {
  fov: num('fov', 30),                       // camera vertical field of view, degrees
  cam: vec('cam', [0, 1.2, 5.5]),            // camera position x,y,z (metres; he is ~1.8 m tall)
  look: vec('look', [0, 1.25, 0]),           // the point the camera looks at
  x: num('x', NaN), y: num('y', 0), z: num('z', 0),   // where he stands (y is the desk / floor height).
                                             // x unset = halfway to the right edge, worked out from the frame's shape
  scale: num('scale', 1),                    // 1 = 1.8 m tall
  yaw: num('yaw', -20),                      // degrees; 0 faces the camera, + turns him toward screen right
  light: vec('light', [-3, 4, 2.5]),         // direction the light comes FROM (default: screen-left, above, in front)
  lightint: num('lightint', 2.6),            // key light intensity
  lightcolor: (Q.get('lightcolor') || 'ffd2a0').replace('#', ''),   // warm
  ambient: num('ambient', 1.1),              // soft fill from all round
  shadow: num('shadow', 0.35),               // shadow opacity on the desk, 0..1
  shadowmap: num('shadowmap', 1024),         // shadow texture size (512 is lighter, 2048 sharper)
  fps: Math.min(60, Math.max(15, num('fps', 30))),
  dpr: num('dpr', 1),                        // render resolution multiplier (1 = the source's own size)
  listen: Q.get('listen') || 'auto',         // auto | mic | obs | off
  mic: Q.get('mic') || '',                   // OBS input name to read the level of, e.g. Microphone Yeti
  obshost: Q.get('obshost') || '127.0.0.1:4455',
  obspw: Q.get('obspw') || '',               // obs-websocket password (never logged)
  thresh: num('thresh', -40),                // dB: louder than this counts as you talking
  talk: Q.get('talk') === '1',               // conversation with him through the mic
  talkrate: num('talkrate', 1.08),           // how fast he talks (same pitch)
  you: (() => { const v = String(Q.get('you') ?? '').split(',').map(Number); return v.length === 2 && v.every(Number.isFinite) ? v : [-0.7, 0.55]; })(),
                                             // where YOU are on screen, x,y from -1..1 (left/bottom to right/top): he looks there while you talk
  turn: num('turn', 0.45),                   // how much of that turn his body does as well (0 = head only)
  remote: Q.get('remote') !== '0',          // take actions + face tracking from /obs/control (via OBS)
  debug: Q.get('debug') === '1',             // a small readout: is the mic level arriving, and how loud
};
const P = PARAMS;
const qs = () => '?' + Object.entries(P).filter(([k]) => k !== 'obspw')
  .map(([k, v]) => k + '=' + (Array.isArray(v) ? v.map(n => +(+n).toFixed(3)).join(',') : encodeURIComponent(v))).join('&')
  + (P.obspw ? '&obspw=•••' : '');
const say = (...a) => console.log('%c[obs]', 'color:#a855f7;font-weight:bold', ...a);

// ---- scene ------------------------------------------------------------------------------------------
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'default' });
renderer.setClearColor(0x000000, 0);
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, Math.max(0.5, P.dpr)));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(P.fov, 16 / 9, 0.05, 100);
const key = new THREE.DirectionalLight(new THREE.Color('#' + P.lightcolor), P.lightint);
key.castShadow = true;
key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
scene.add(key, key.target);
const fill = new THREE.HemisphereLight(0xffffff, 0x80766c, P.ambient); scene.add(fill);
// the desk: an invisible plane that shows nothing but his shadow
const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: P.shadow }));
floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
const root = new THREE.Group(); scene.add(root);

function apply() {
  camera.fov = P.fov; camera.position.set(...P.cam); camera.lookAt(...P.look); camera.updateProjectionMatrix();
  root.position.set(P.x, P.y, P.z); root.rotation.y = P.yaw * Math.PI / 180; root.scale.setScalar(P.scale * (root.userData.k || 1));
  floor.position.set(P.x, P.y, P.z); floor.material.opacity = P.shadow;
  key.intensity = P.lightint; key.color.set('#' + P.lightcolor); fill.intensity = P.ambient;
  const d = new THREE.Vector3(...P.light).normalize();
  key.target.position.set(P.x, P.y + 0.9 * P.scale, P.z); key.position.copy(key.target.position).addScaledVector(d, 8);
  const s = 1.6 * P.scale, sc = key.shadow.camera;
  sc.left = -s; sc.right = s; sc.top = s * 1.4; sc.bottom = -s; sc.near = 0.5; sc.far = 20; sc.updateProjectionMatrix();
  if (key.shadow.mapSize.x !== P.shadowmap) { key.shadow.mapSize.set(P.shadowmap, P.shadowmap); key.shadow.map?.dispose(); key.shadow.map = null; }
}
function size() {
  const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  // NO &x= given: put him halfway between the middle and the right edge of whatever frame this is,
  // so a 16:9 OBS canvas and a phone held upright both have him in shot (x=1.3 was off a phone's edge)
  if (!Q.has('x')) { const d = Math.hypot(P.cam[0] - P.look[0], P.cam[1] - P.look[1], P.cam[2] - P.look[2]);
    P.x = +(0.5 * d * Math.tan(P.fov * Math.PI / 360) * camera.aspect).toFixed(3); apply(); }
}
addEventListener('resize', size); size(); apply();
say('settings (copy and edit):', location.origin + location.pathname + qs());

// ---- him ----------------------------------------------------------------------------------------------
let ch = null, head = null, idle = null; const face = [];
const headBase = new THREE.Quaternion(), glance = new THREE.Quaternion(), eul = new THREE.Euler();
loadCharacter(new URL('../models/colin.glb', import.meta.url).href).then(c => {
  ch = c;
  const loose = []; let skinned = 0;
  c.model.traverse(o => { if (o.isSkinnedMesh) skinned++; else if (o.isMesh) loose.push(o); });
  if (skinned) loose.forEach(o => o.removeFromParent());   // exporter donor heads
  c.model.traverse(o => {
    if (o.isBone && /head$/i.test(o.name) && !head) { head = o; headBase.copy(o.quaternion); }
    if (!o.isMesh) return;
    o.castShadow = true;
    if (/teeth/i.test(o.name) && !o.material.map) paintMouth(o);
    if (o.morphTargetDictionary) face.push({ infl: o.morphTargetInfluences,
      index: new Map(Object.entries(o.morphTargetDictionary).map(([n, i]) => [canon(n), i])) });
  });
  idle = pickClip(c.clips, 'idle_neutral', 'neutral_idle');
  play(c.mixer, idle, { fade: 0 }); c.mixer.update(0.01);
  c.mixer.addEventListener('finished', e => { if (e.action === cur) back(); });   // a one-off action ends -> idle
  const box = skinnedBounds(c.model), h = box.max.y - box.min.y || 1;
  c.model.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  root.userData.k = 1.8 / h; root.add(c.model); apply();
  say('Colin loaded', `(${h.toFixed(3)} model units tall, drawn at ${(1.8 * P.scale).toFixed(2)} m)`);
}).catch(e => console.error('[obs] could not load Colin', e));

// ---- where he looks -----------------------------------------------------------------------------------
// idle: a look somewhere every few seconds (now and then at you); while you talk, or he does, at the camera
const lookNow = new THREE.Vector2(), lookWant = new THREE.Vector2(); let lookT = 1;
const hv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
// yaw/pitch from his head to a world point, in his own frame
function anglesTo(pt, out) {
  if (!head) return out.set(0, 0);
  head.getWorldPosition(hv); hv.subVectors(pt, hv).applyAxisAngle(up, -P.yaw * Math.PI / 180);   // from his BASE facing, so the body turn below cannot feed back
  return out.set(Math.atan2(hv.x, hv.z), Math.atan2(hv.y, Math.hypot(hv.x, hv.z)));
}
const clampLook = v => v.set(THREE.MathUtils.clamp(v.x, -0.75, 0.75), THREE.MathUtils.clamp(v.y, -0.35, 0.45));
function atCamera() { return clampLook(anglesTo(camera.position, lookWant)); }
// YOU: a point on screen (&you=), placed at his own depth, so "look at the person on the left" is a
// direction in the picture rather than something to measure in metres
const youPt = new THREE.Vector3();
function atYou() {
  if (!head) return lookWant.set(0, 0);
  head.getWorldPosition(youPt).project(camera);
  const tracked = performance.now() - faceAt < 1500;
  youPt.set(tracked ? faceNow.x : P.you[0], tracked ? faceNow.y : P.you[1], youPt.z).unproject(camera);
  return clampLook(anglesTo(youPt, lookWant));
}
let body = 0;   // extra yaw his whole body turns toward you while you talk

// ---- your voice level: getUserMedia, else OBS's own meter --------------------------------------------
let ctx = null;
const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
const wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); };
addEventListener('pointerdown', wake); addEventListener('keydown', wake);
let level = -100, levelAt = 0, levelFrom = 'none', heardAt = -1e9, status = 'starting';
let analyser = null; const buf = new Float32Array(1024);
async function micLevel() {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('no getUserMedia here');
  const stream = await Promise.race([
    navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: false } }),
    new Promise((_, rej) => setTimeout(() => rej(new Error('no answer to the mic request')), 4000)),
  ]);
  const src = audio().createMediaStreamSource(stream); analyser = audio().createAnalyser(); analyser.fftSize = 1024; src.connect(analyser);
  wake(); levelFrom = 'mic'; say('listening via getUserMedia:', stream.getAudioTracks()[0]?.label || 'mic');
}
function readMic() {
  if (!analyser) return;
  analyser.getFloatTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  level = 10 * Math.log10(s / buf.length + 1e-12); levelAt = performance.now();
}
// OBS over obs-websocket: your mic's level (&mic=) AND the remote (/obs/control): actions and your
// tracked face arrive as CustomEvents { colin: {...} }. Connects whenever OBS is the way in.
async function connectOBS() {
  let named = false, delay = 2000;
  const go = async () => {
    const obs = new OBS();
    obs.on('InputVolumeMeters', ({ inputs }) => {
      if (!P.mic) return;
      const it = inputs.find(i => i.inputName === P.mic);
      if (!it) { const seen = inputs.map(i => i.inputName).join(', ');
        status = `connected, but no input named "${P.mic}" -- OBS has: ${seen || '(none)'}`;
        if (!named) { named = true; say(status); } return; }
      const peak = Math.max(0, ...(it.inputLevelsMul || []).map(c => c[1] ?? c[0] ?? 0));   // [magnitude, peak, input peak] per channel
      level = peak > 0 ? 20 * Math.log10(peak) : -100; levelAt = performance.now(); levelFrom = 'obs';
    });
    obs.on('CustomEvent', d => { if (d && d.colin) remote(d.colin); });
    obs.on('ConnectionClosed', e => { status = `websocket closed (${e?.code || ''} ${e?.message || ''}) -- retrying`;
      setTimeout(() => go().catch(() => {}), delay); delay = Math.min(30000, delay * 2); });   // OBS restarted: try again
    status = `connecting to ws://${P.obshost} ...`;
    try { await obs.connect('ws://' + P.obshost, P.obspw || undefined, SUB.All | (P.mic ? SUB.InputVolumeMeters : 0)); }
    catch (e) { status = `websocket failed: ${e?.message || e}`; say(status);
      setTimeout(() => go().catch(() => {}), delay); delay = Math.min(30000, delay * 2); throw e; }
    delay = 2000; status = P.mic ? `connected to OBS, waiting for "${P.mic}" levels` : 'connected to OBS (no &mic=, so remote only)';
    say(`obs-websocket connected (${P.obshost})` + (P.mic ? `, input "${P.mic}"` : ''));
  };
  await go();
}
(async () => {
  let mic = false;
  if (P.listen === 'mic' || P.listen === 'auto') try { status = 'asking for the mic ...'; await micLevel(); status = 'mic (getUserMedia)'; mic = true; } catch (e) { status = 'mic: ' + (e.message || e); say('mic not available:', e.message || e); }
  // the remote needs OBS too, so connect unless told not to
  if (P.listen === 'obs' || (P.remote && P.listen !== 'mic') || (P.listen === 'auto' && !mic)) connectOBS().catch(() => {});
  else if (!mic) say('no voice level: he will just idle');
})();

// ---- actions: keys 1-9 here (OBS "Interact"), or the remote page --------------------------------------
// wave / tired / kick / flip play once and go back to the idle; dance loops (each press = the next one)
// until stop or another action. look = eyes on you for a few seconds; watch = eyes on you until toggled.
const DANCES = ['dance_hiphop_01', 'dance_bopping', 'dance_hiphop_02', 'dance_wiggle_feet', 'dance_moonwalk', 'dance_hiphop_03'];
let cur = null, danceI = -1, holdYou = 0, watch = false;
const clip = n => ch?.clips.find(c => c.name === n);
function back() { if (cur) { cur = null; play(ch.mixer, idle, { fade: 0.4 }); } }
function act(what) {
  if (!ch) return;
  const now = performance.now();
  if (what === 'look') { holdYou = now + 4000; return say('look'); }
  if (what === 'watch') { watch = !watch; return say('watch', watch ? 'on' : 'off'); }
  if (what === 'stop') return back();
  if (what === 'dance') {
    danceI = (danceI + 1) % DANCES.length; const c = clip(DANCES[danceI]); if (!c) return;
    cur = play(ch.mixer, c, { fade: 0.4 }); cur.userData = { loop: true }; return say('dance', c.name);
  }
  const once = { wave: ['waving'], tired: ['idle_exhausted'], kick: ['idle_sad_kick'], flip: ['back_flip', 'front_flip'] }[what];
  if (!once) return;
  const c = clip(once[Math.floor(Math.random() * once.length)]); if (!c) return;
  cur = play(ch.mixer, c, { fade: 0.25, once: true });
  if (what === 'wave') holdYou = now + c.duration * 1000;
  say(what, c.name);
}
const KEYS = { 1: 'wave', 2: 'look', 3: 'dance', 4: 'tired', 5: 'kick', 6: 'flip', 7: 'watch', 0: 'stop', ' ': 'stop' };
addEventListener('keydown', e => { const a = KEYS[e.key]; if (a) { e.preventDefault(); act(a); } });
// your face, from the remote's camera: x,y on screen, -1..1 (left/bottom to right/top)
const faceNow = new THREE.Vector2(), faceWant = new THREE.Vector2(); let faceAt = -1e9;
function remote(m) {
  if (m.act) act(m.act);
  if (Array.isArray(m.face) && m.face.every(Number.isFinite)) { if (performance.now() - faceAt > 1500) faceNow.set(...m.face); faceWant.set(...m.face); faceAt = performance.now(); }
}
window.addEventListener('message', e => { if (e.data?.colin) remote(e.data.colin); });

// ---- conversation (&talk=1) ----------------------------------------------------------------------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const brain = createBrain([]);
let busy = false, rec = null, heard = '', gap = 0;
async function speakAll(text) {
  const parts = (text.match(/[^.!?\n]+[.!?]+["')\]]*\s*|[^.!?\n]+$/g) || [text]).map(s => s.trim()).filter(Boolean).slice(0, 4);
  const jobs = parts.map((s, i) => voice(s, parts.slice(0, i).join(' ')).catch(() => null));   // fetched in parallel, played in order
  for (const j of jobs) {
    const v = await j; if (!v) continue;
    const b = await audio().decodeAudioData(v.bytes.slice(0)); wake();
    await speakBuffer(audio(), b, v.marks, v.text, { rate: P.talkrate }).done;
  }
}
async function ask(text) {
  if (busy || !text.trim()) return; busy = true; stopRec(); say('you:', text);
  try {
    const { reply } = await brain.ask(text, 'a live stream: you are a small 3D Colin standing on the desk in front of the camera. Keep it to one or two short sentences.');
    say('Colin:', reply); if (reply) await speakAll(reply);
  } catch (e) { say('brain/voice failed:', e.message || e); }
  busy = false; startRec();
}
function startRec() {
  if (!P.talk || !SR || rec || busy) return;
  heard = ''; rec = new SR(); rec.lang = 'en-US'; rec.interimResults = true; rec.continuous = true;
  rec.onresult = ev => { heard = [...ev.results].map(r => r[0].transcript).join(' ').trim(); heardAt = performance.now();
    clearTimeout(gap); gap = setTimeout(() => ask(heard), 750); };
  rec.onerror = e => say('speech recognition:', e.error);
  rec.onend = () => { rec = null; if (!busy) setTimeout(startRec, 400); };
  try { rec.start(); } catch { rec = null; }
}
function stopRec() { clearTimeout(gap); if (rec) { const r = rec; rec = null; r.onend = null; try { r.abort(); } catch {} } }
if (P.talk) {
  if (!SR) say('talk=1, but this browser has no speech recognition: conversation off');
  else { audio(); wake(); startRec(); say('conversation on'); }
}

// for the OBS "Interact" window or a dev console: obs.say('hello'), obs.ask('...'), obs.set({ x: 1.1 })
window.obs = { P, say: t => speakAll(t), ask, set(o) { Object.assign(P, o); apply(); size(); say('settings:', location.origin + location.pathname + qs()); } };

// ---- &debug=1: a readout in the corner (the only thing this page ever draws besides him) ----------
let dbg = null, dbgAt = 0;
function debugDraw(now, listening) {
  if (now - dbgAt < 200) return; dbgAt = now;
  if (!dbg) { dbg = document.createElement('pre'); Object.assign(dbg.style, { position: 'fixed', left: '12px', top: '12px', margin: 0, padding: '8px 10px',
    font: '14px/1.4 ui-monospace,monospace', color: '#fff', background: 'rgba(0,0,0,.6)', borderRadius: '6px', zIndex: 2, pointerEvents: 'none' }); document.body.appendChild(dbg); }
  const fresh = levelAt && now - levelAt < 1000;
  const bar = fresh ? '#'.repeat(Math.max(0, Math.min(30, Math.round((level + 70) / 2)))) : '';
  dbg.textContent = `listen: ${P.listen}  source: ${levelFrom}\n${status}\n`
    + `level: ${fresh ? level.toFixed(1) + ' dB' : '(nothing arriving)'}  thresh ${P.thresh}\n${bar}\n`
    + `you talking: ${listening ? 'YES' : 'no'}   face: ${now - faceAt < 1500 ? faceNow.x.toFixed(2) + ',' + faceNow.y.toFixed(2) : 'none'}   ${watch ? 'WATCHING' : ''}`;
}

// ---- frame loop, capped -------------------------------------------------------------------------------
const clock = new THREE.Clock(); let last = 0, blink = 0, blinkT = 2;
function frame(now) {
  requestAnimationFrame(frame);
  if (document.hidden || now - last < 1000 / P.fps - 1) return;
  last = now; const dt = Math.min(0.1, clock.getDelta());
  readMic();
  const talking = mouth.talking;
  const you = !talking && levelAt && now - levelAt < 1000 && level > P.thresh;
  if (you) heardAt = now;
  const listening = now - heardAt < 900;            // a short hang, so a pause between words is not a look away
  if (!ch) { renderer.render(scene, camera); return; }
  if (head) head.quaternion.copy(headBase);           // last frame's glance off before the mixer runs
  ch.mixer.update(dt);
  // look: at the camera while either of you talks (a touch higher while he listens), else wandering
  // while you talk he turns to YOU (head, and some of his body); while he talks, to the camera
  faceNow.lerp(faceWant, 1 - Math.exp(-8 * dt));
  const eyesOnYou = listening || watch || now < holdYou;
  if (eyesOnYou) { atYou(); lookT = 1.5; } else if (talking) { atCamera(); lookT = 1.5; }
  else if ((lookT -= dt) <= 0) {
    lookT = 2.5 + Math.random() * 3.5;
    const r = Math.random(); if (r < 0.25) atCamera(); else if (r < 0.45) atYou(); else lookWant.set((Math.random() * 2 - 1) * 0.5, -0.12 + Math.random() * 0.25);
  }
  // the body takes `turn` of the head's yaw toward you, and the head keeps the rest (no double turn)
  const bodyWant = eyesOnYou && !cur?.userData?.loop ? lookWant.x * P.turn : 0;
  body += (bodyWant - body) * (1 - Math.exp(-3 * dt));
  root.rotation.y = P.yaw * Math.PI / 180 + body;
  lookNow.lerp(lookWant, 1 - Math.exp(-(eyesOnYou || talking ? 6 : 2.5) * dt));
  if (P.debug) debugDraw(now, listening);
  // the head does what the body has not
  if (head) { headBase.copy(head.quaternion); glance.setFromEuler(eul.set(-lookNow.y, lookNow.x - body, 0)); head.quaternion.multiply(glance); }
  // face: his own head shape always on, blinks, and the visemes while he speaks
  blinkT -= dt; if (blinkT < 0) { blink = 1; blinkT = 2 + Math.random() * 4; }
  blink = Math.max(0, blink - dt * 7);
  const want = { colinhead: 1, eyeblinkl: blink > 0.5 ? 1 : blink * 2, eyeblinkr: blink > 0.5 ? 1 : blink * 2 };
  const sh = talking ? mouth.shape : 'rest';
  for (const [n, v] of Object.entries(VISEME[sh] || {})) want[canon(n)] = v;
  want.jawopen = JAW[sh] || 0;
  for (const f of face) for (const [k, i] of f.index)
    f.infl[i] = k === 'colinhead' ? 1 : f.infl[i] + ((want[k] ?? 0) - f.infl[i]) * (1 - Math.exp(-28 * dt));
  renderer.render(scene, camera);
}
requestAnimationFrame(frame);
addEventListener('beforeunload', () => hush());
