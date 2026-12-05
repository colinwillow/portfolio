// The remote for /obs: buttons + keys send actions, and (optionally) your face's position on screen,
// to the overlay as obs-websocket CustomEvents. Nothing is stored; the password comes from &obspw=.
import { OBS } from './obsws.js?v=9a081a36';

const Q = new URLSearchParams(location.search);
const host = Q.get('obshost') || '127.0.0.1:4455', pw = Q.get('obspw') || '';
const $ = id => document.getElementById(id);
const st = $('st');
let obs = null, delay = 1500;
async function connect() {
  obs = new OBS();
  obs.on('ConnectionClosed', () => { st.textContent = 'OBS closed -- retrying'; st.className = ''; setTimeout(connect, delay); });
  try { await obs.connect('ws://' + host, pw, 0); st.textContent = 'connected to OBS'; st.className = 'ok'; delay = 1500; }
  catch (e) { st.textContent = e.message; st.className = ''; delay = Math.min(20000, delay * 2); setTimeout(connect, delay); }
}
connect();
const send = colin => obs?.send({ colin });

// ---- actions -----------------------------------------------------------------------------------------
const ACTS = [['1', 'wave', 'Wave'], ['2', 'look', 'Look at me'], ['3', 'dance', 'Dance'], ['4', 'tired', 'Yawn / tired'],
  ['5', 'kick', 'Sulky kick'], ['6', 'flip', 'Flip'], ['7', 'watch', 'Keep watching'], ['0', 'stop', 'Stop']];
let watching = false;
for (const [k, a, label] of ACTS) {
  const b = document.createElement('button'); b.innerHTML = `<kbd>${k}</kbd>${label}`; b.dataset.a = a;
  b.onclick = () => fire(a); $('acts').appendChild(b);
}
function fire(a) {
  send({ act: a });
  if (a === 'watch') { watching = !watching; document.querySelector('[data-a=watch]').classList.toggle('on', watching); }
}
addEventListener('keydown', e => {
  if (e.target.tagName === 'SELECT') return;
  const hit = ACTS.find(([k]) => k === e.key); if (hit) { e.preventDefault(); fire(hit[1]); }
  if (e.key === 'f' || e.key === 'F') toggleFace();
});

// ---- face tracking -------------------------------------------------------------------------------------
// MediaPipe's face detector on the chosen camera; the midpoint of the eyes, as -1..1 screen coords.
const vid = $('vid'), dot = $('dot'), sel = $('camSel'), mir = $('mir');
mir.checked = Q.get('mirror') === '1';
let det = null, stream = null, on = false, lastT = -1, tick = null;
async function listCams() {
  const all = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
  const was = sel.value || localStorage.getItem('colin.cam') || '';
  sel.innerHTML = all.map(d => `<option value="${d.deviceId}">${d.label || 'camera ' + d.deviceId.slice(0, 6)}</option>`).join('');
  const vc = all.find(d => /virtual/i.test(d.label));
  sel.value = all.some(d => d.deviceId === was) ? was : (vc?.deviceId || all[0]?.deviceId || '');
}
async function startCam() {
  stream?.getTracks().forEach(t => t.stop());
  stream = await navigator.mediaDevices.getUserMedia({ video: { deviceId: sel.value ? { exact: sel.value } : undefined, width: 640, height: 360 } });
  vid.srcObject = stream; await vid.play(); await listCams();
}
sel.onchange = () => { try { localStorage.setItem('colin.cam', sel.value); } catch {} if (on) startCam().catch(e => st.textContent = 'camera: ' + e.message); };
async function toggleFace() {
  on = !on; $('faceB').classList.toggle('on', on);
  if (!on) { stream?.getTracks().forEach(t => t.stop()); stream = null; dot.style.display = 'none'; stopTick(tick); return; }
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera access in this browser (open this page in Chrome)');
    await startCam();
    if (!det) {
      const V = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14';
      const { FilesetResolver, FaceDetector } = await import(V + '/vision_bundle.mjs');
      det = await FaceDetector.createFromOptions(await FilesetResolver.forVisionTasks(V + '/wasm'), {
        baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite', delegate: 'GPU' },
        runningMode: 'VIDEO', minDetectionConfidence: 0.5 });
    }
    // ticks come from a worker: a hidden or covered Chrome window throttles its own timers to once a second
    const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 80)'], { type: 'text/javascript' })));
    tick = { w }; w.onmessage = track;
  } catch (e) { st.textContent = 'face: ' + (e.message || e); st.className = ''; on = false; $('faceB').classList.remove('on'); }
}
function stopTick(t) { t?.w?.terminate(); }
function track() {
  if (!on || !det || vid.readyState < 2 || vid.currentTime === lastT) return;
  lastT = vid.currentTime;
  const r = det.detectForVideo(vid, performance.now()).detections?.[0];
  if (!r) { dot.style.display = 'none'; return; }
  const k = r.keypoints || [];
  let x, y;
  if (k.length >= 2) { x = (k[0].x + k[1].x) / 2; y = (k[0].y + k[1].y) / 2; }   // the eyes
  else { const b = r.boundingBox; x = (b.originX + b.width / 2) / vid.videoWidth; y = (b.originY + b.height * 0.4) / vid.videoHeight; }
  if (mir.checked) x = 1 - x;
  // the preview: the dot over the (letterboxed) video
  const vw = vid.clientWidth, vh = vid.clientHeight, s = Math.min(vw / vid.videoWidth, vh / vid.videoHeight);
  const ox = (vw - vid.videoWidth * s) / 2, oy = (vh - vid.videoHeight * s) / 2;
  dot.style.display = 'block'; dot.style.left = (ox + (mir.checked ? 1 - x : x) * vid.videoWidth * s) + 'px'; dot.style.top = (oy + y * vid.videoHeight * s) + 'px';
  send({ face: [+(x * 2 - 1).toFixed(3), +(1 - y * 2).toFixed(3)] });
}
$('faceB').onclick = toggleFace;
if (navigator.mediaDevices?.enumerateDevices) listCams().catch(() => {});
