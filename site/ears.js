// HEARING, WITHOUT THE BEEP. The browser's own speech recogniser chimes on an iPhone every time it opens and
// closes, and no page can stop it. So this listens with the plain microphone, notices when a sentence has
// ended, and sends that one sentence to be written down (glorp/worker, POST /hear). While anybody is
// answering, the microphone is switched off, not merely ignored. Nothing is kept.
import { BRAIN } from './colin.js?v=1965eb20';
let stream = null, node = null, src = null, mute = null, job = null;
export const ears = {
  /** can this browser do it, and has it worked so far */
  ok: !!navigator.mediaDevices?.getUserMedia,
  get open() { return !!stream; },
  /** ask for the microphone. Call it inside a tap. Throws if the answer was no. */
  async start(ctx) {
    if (stream?.getAudioTracks()[0]?.readyState === 'live') return; ears.stop(true);
    try { if (navigator.audioSession) navigator.audioSession.type = 'play-and-record'; } catch {}
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    if (ctx.state !== 'running') await ctx.resume(); src = ctx.createMediaStreamSource(stream); node = ctx.createScriptProcessor(2048, 1, 1); mute = ctx.createGain(); mute.gain.value = 0;
    src.connect(node); node.connect(mute); mute.connect(ctx.destination); node.onaudioprocess = e => job?.(e.inputBuffer.getChannelData(0), ctx.sampleRate); live(false);
  },
  /** one sentence. `on`: { level(0..1), done() when they stop talking }. Resolves to what was said, or null if called off. */
  hear(on = {}) {
    job = null; live(true); return new Promise((ok, no) => {
      let floor = .006, said = 0, still = 0, run = 0, began = 0, keep = [], len = 0, t = 0; const me = job = (d, sr) => {
        const dt = d.length / sr; t += dt; let e = 0; for (let i = 0; i < d.length; i++) e += d[i] * d[i]; e = Math.sqrt(e / d.length); on.level?.(Math.min(1, e * 9)); if (t < .22) return;      // (the click of it opening)
        const loud = e > Math.max(.011, floor * 2.6); if (!loud) floor += (e - floor) * (e < floor ? .3 : .03);
        const k = sr / 16000, n = Math.floor(d.length / k), o = new Int16Array(n); for (let i = 0; i < n; i++) { const a = i * k | 0, b = Math.max(a + 1, (i + 1) * k | 0); let v = 0; for (let j = a; j < b; j++) v += d[j]; o[i] = Math.max(-1, Math.min(1, v / (b - a))) * 32767; } keep.push(o); len += n;
        run = loud ? run + 1 : 0; if (loud) { still = 0; said += dt; } else still += dt; if (!began) { if (run >= 2) began = t; else { while (len > 8000 && keep.length > 1) len -= keep.shift().length; said = 0; } return; }      // half a second of run-up is kept
        if (still < .85 && t - began < 19) return; if (said < .22) { began = said = still = 0; return; }
        job = null; live(false); on.done?.(); const w = new DataView(new ArrayBuffer(44 + len * 2)), S = (p, s) => [...s].forEach((c, i) => w.setUint8(p + i, c.charCodeAt(0))); S(0, 'RIFF'); w.setUint32(4, 36 + len * 2, true); S(8, 'WAVEfmt '); w.setUint32(16, 16, true); w.setUint16(20, 1, true); w.setUint16(22, 1, true); w.setUint32(24, 16000, true); w.setUint32(28, 32000, true); w.setUint16(32, 2, true); w.setUint16(34, 16, true); S(36, 'data'); w.setUint32(40, len * 2, true); let p = 44; for (const c of keep) for (const v of c) { w.setInt16(p, v, true); p += 2; }
        fetch(BRAIN + '/hear', { method: 'POST', headers: { 'content-type': 'audio/wav' }, body: w.buffer }).then(async r => { if (!r.ok) throw Error('hear ' + r.status); const j = await r.json(); ok(me.off ? null : (j.text || '').replace(/\([^)]*\)|\[[^\]]*\]/g, '').trim()); }).catch(e => { ears.ok = false; no(e); });
      }; ears.cancel = () => { me.off = true; if (job === me) { job = null; live(false); } ok(null); };
    });
  },
  cancel() {},
  /** put the microphone away (`quiet`: without touching the phone's audio mode) */
  stop(quiet) { ears.cancel(); job = null; try { src?.disconnect(); node?.disconnect(); mute?.disconnect(); } catch {} if (node) node.onaudioprocess = null; stream?.getTracks().forEach(t => t.stop()); stream = node = src = mute = null; if (!quiet) try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch {} },
};
const live = v => stream?.getAudioTracks().forEach(t => t.enabled = v);
