// TALKING TO THE CAST. Somebody on the deck, their own voice and their own mind: the same Worker as
// mini-Colin, asked as a different person (glorp/worker/cast/<slug>.md says who each of them is and
// which voice they have -- never here). They say hello first, then listen; the text box is always there.
import { createBrain, voice } from './colin.js?v=0c33b95e';
import { ears } from './ears.js?v=4abc859d';
import { speakBuffer, hush, mouth, JAW } from './speech.js?v=86e3fd1c';

export const TALKERS = new Set(["barkeep", "bug", "clancy", "cyanide", "eddie", "gloria", "grim", "grumbo", "havoc", "honey", "korajin-heroine", "kuro", "mabel", "murray", "peaches", "r0-h4", "relic", "roach", "rodeo", "sn-barkeep", "sn-karen", "sn-santa", "sn-skip", "walter", "zap", "colin"]);

const SENT = /[^.!?\n]+[.!?]+["')\]]*\s+|[^.!?\n]+\n+/g, SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const session = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch {} };
const minds = new Map();                       // what was said stays said for the visit
let ctx = null, heardOnce = false;

/** how far open the mouth is right now, 0..1 */
export const jaw = () => mouth.talking ? (JAW[mouth.shape] || 0) * 2 : 0;

/** `on`: { say(text, you), state(name), move(clip) }. Call it from inside a tap: that is what lets it make a sound. */
export function converse(slug, moves, on) {
  if (!minds.has(slug)) minds.set(slug, createBrain('', slug, () => ({ moves })));
  const mind = minds.get(slug); let live = true, turn = 0, rec = null, gap = 0, by = SR || ears.ok ? 'voice' : 'text', state = '';
  const set = (s, why) => { if (live && s !== state) on.state(state = s, why); };
  if (!ears.ok) session('playback'); ctx ||= new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
  const blip = ctx.createBufferSource(); blip.buffer = ctx.createBuffer(1, 1, 22050); blip.connect(ctx.destination); blip.start();

  function deaf() { ears.cancel(); clearTimeout(gap); if (rec) { const r = rec; rec = null; r.onend = r.onresult = r.onerror = null; try { r.abort(); } catch {} } }
  function listen() {
    if (!live || rec) return;
    if (ears.ok && ears.open && by === 'voice') {        // the quiet way: no chime (ears.js)
      set('listening'); const my = ++turn; ears.hear({ level: v => on.level?.(v), done: () => { if (my === turn && live) set('thinking'); } }).then(h => { if (h === null || my !== turn || !live) return; if (h.length < 2) { listen(); return; } on.say(h, true); ask(h); }).catch(e => { console.warn(e); if (my === turn && live) { by = SR ? 'voice' : 'text'; if (SR) ears.stop(true); listen(); } }); return;
    }
    if (!SR || by !== 'voice') { set('waiting', true); return; } set('listening'); let heard = '';
    rec = new SR(); rec.lang = 'en-US'; rec.interimResults = rec.continuous = true;
    rec.onresult = e => { heard = [...e.results].map(r => r[0].transcript).join(' ').trim(); if (!heard) return; on.say(heard, true); clearTimeout(gap); gap = setTimeout(() => ask(heard), 800); };
    rec.onerror = e => { if (/not-allowed|service/.test(e.error)) { by = 'text'; deaf(); set('waiting', true); } };
    rec.onend = () => { rec = null; if (live && state === 'listening') setTimeout(listen, 250); };
    try { rec.start(); } catch { rec = null; by = 'text'; set('waiting'); }
  }
  async function ask(text, quiet) {
    text = text.trim(); if (!text || !live) return; const my = ++turn; deaf(); hush(); set('thinking'); if (!quiet) on.say(text, true);
    // sentence by sentence: fetched side by side, spoken in order, so they start on the first one
    const q = []; let spoken = 0, said = '', mute = false, over = false, play = null;
    const add = s => { s = s.trim(); if (!/[a-z0-9]/i.test(s)) return; q.push(voice(s, said.slice(-300), undefined, slug)); said += ' ' + s; };
    const go = () => { play ||= (async () => { let at = 0; while (my === turn && live) { if (at >= q.length) { if (over) return; await new Promise(r => setTimeout(r, 40)); continue; } const one = q[at++]; const v = await one.catch(e => (console.warn('voice', e), null)); if (my !== turn || !live) return; if (!v) { mute = true; continue; } const b = await ctx.decodeAudioData(v.bytes.slice(0)); if (my !== turn || !live) return; set('speaking'); await speakBuffer(ctx, b, v.marks, v.text, { who: slug }).done; } })(); };
    try {
      const { reply, show } = await mind.ask(text, 'train', t => { if (my !== turn || !live) return; on.say(t); const m = t.slice(spoken).match(SENT); if (m) for (const s of m) { add(s); spoken += s.length; go(); } });
      if (my !== turn || !live) return; const rest = reply.slice(spoken); add(rest); over = true; go(); on.say(reply); if (show?.clip) on.move(show.clip); await play; if (mute && my === turn) await new Promise(r => setTimeout(r, 1200));
    } catch (e) { over = true; console.warn('talk', e); if (my === turn && live) on.say(/colinwillow\.(com|github\.io)$/.test(location.hostname) ? 'I lost my train of thought. Try me again in a minute.' : 'I can only talk on colinwillow.com.'); }
    if (my === turn && live) listen();
  }
const hello = () => ask(mind.log.length ? '(They came back over to you.)' : '(Somebody just walked up and tapped you on the shoulder. Say hello, in your own way, in one short line.)', true);
  // the first tap of the visit asks for the microphone there and then, and they say hello once it is settled
  if (ears.ok) { if (!heardOnce) set('asking'); ears.start(ctx).then(() => { heardOnce = true; if (live) hello(); else ears.stop(); }).catch(e => { if (/NotAllowed|Security/.test(e?.name)) by = 'text'; else ears.ok = false; if (live) hello(); }); }
  else if (!SR || heardOnce) hello(); else { set('asking'); let settled = false; const go = ok => { if (settled) return; settled = true; heardOnce = ok; if (!ok) by = 'text'; const q = r; q.onstart = q.onerror = null; const on = () => { q.onend = null; if (live) hello(); }; q.onend = on; try { q.abort(); } catch {} setTimeout(() => q.onend && on(), 400); }, r = new SR(); r.onstart = () => go(true); r.onerror = e => go(!/not-allowed|service/.test(e.error)); r.onend = () => go(true); try { r.start(); } catch { go(false); } }
  return { send(t) { by = 'text'; ask(t); }, mic() { by = 'voice'; if (state === 'listening') { deaf(); by = 'text'; set('waiting'); } else if (state !== 'asking') { ++turn; hush(); listen(); } }, stop() { live = false; ++turn; deaf(); hush(); ears.stop(); session('auto'); }, get state() { return state; }, mic_ok: !!SR || ears.ok };
}
