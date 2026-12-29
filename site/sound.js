// THE SOUND OF THE PLACE. One engine: short sounds, the station's own air, and each game's song.
// Nothing plays before the first touch (browsers insist), and the note in the corner turns all of it off.
//   snd.play('tap', volume, rate, pan)   snd.theme('korajin' | null)   snd.travel(seconds)   snd.duck(true)
const at = f => new URL('./audio/' + f + '.mp3?v=1', import.meta.url).href;
const SET = { tick: 2, tap: 2, latch: 2, clack: 3, servo: 3, step: 4, thump: 4, whoosh: 4, drop: 5, door: 1, brake: 1, chime: 1, mic: 3, squeal: 1, hum: 1, switch: 1, air: 1, tube: 1 };
const SONG = { korajin: 'korajin', cyanide: 'cyanide', garage: 'cyanide', machines: 'cyanide', 'goal-hogs': 'goal-hogs', 'silent-night-shift': 'silent-night-shift', 'zap-n-clancy': 'zap-n-clancy', strays: 'strays' };
export const LEVEL = { all: .9, fx: .8, air: .5, song: .42 };
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
let ac = null, out, fx, far, bed, songs, decks = [], deck = 0, now = null, want = null, ducked = false, away = false, live = false;
let on = (() => { try { return localStorage.getItem('cw.sound') !== '0'; } catch { return true; } })();
const B = {}, last = {}, subs = new Set();

function build() {                             // the tunnel: a long dull echo everything can be sent into
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const lim = ac.createDynamicsCompressor(); lim.threshold.value = -10; lim.ratio.value = 6; lim.release.value = .2; lim.connect(ac.destination);
  out = ac.createGain(); out.gain.value = on ? LEVEL.all : 0; out.connect(lim);
  fx = ac.createGain(); fx.gain.value = LEVEL.fx; fx.connect(out);
  const n = ac.sampleRate * 2.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const t = i / n; y += (Math.random() * 2 - 1 - y) * (.5 - .42 * t); d[i] = y * (1 - t) ** 2.6; } }
  const rev = ac.createConvolver(), wet = ac.createGain(); rev.buffer = ir; wet.gain.value = .55; far = ac.createGain(); far.connect(rev); rev.connect(wet); wet.connect(out);
  bed = ac.createGain(); bed.gain.value = 0; bed.connect(out); songs = ac.createGain(); songs.gain.value = LEVEL.song; songs.connect(out);
  for (let i = 0; i < 2; i++) { const el = new Audio(); el.loop = true; el.preload = 'none'; el.playsInline = true; const g = ac.createGain(); g.gain.value = 0; ac.createMediaElementSource(el).connect(g); g.connect(songs); decks.push({ el, g, key: null }); }
}
const get = f => fetch(at(f)).then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no)));
/* one level for all of them: a click and a thump recorded years apart arrive equally loud */
const lift = b => { const d = b.getChannelData(0); let p = .01; for (let i = 0; i < d.length; i += 3) p = Math.max(p, Math.abs(d[i])); return Math.min(6, .7 / p); };
function load() {
  const quick = [], slow = []; for (const k in SET) for (let i = 1; i <= SET[k]; i++) (/tick|tap|latch|clack|switch|step/.test(k) ? quick : slow).push([k, i]);
  const run = l => Promise.all(l.map(([k, i]) => get(k + '_' + i).then(b => { b.k = lift(b); (B[k] ||= []).push(b); }).catch(e => console.warn('sound', e.message))));
  run(quick).then(() => run(slow)).then(air);
}
function hold(k, vol, rate, cut) { const b = B[k]?.[0]; if (!b) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; s.playbackRate.value = rate; g.gain.value = vol * b.k; let n = s; if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; n = s.connect(f); } n.connect(g); s.start(0, Math.random() * b.duration * .8); return { s, g }; }
let ride = null;
function air() {                               // room, tubes, water, and a train that is not this one
  hold('air', .16, .62, 420)?.g.connect(bed); hold('hum', .05, .5, 260)?.g.connect(bed); hold('tube', .012, 1, 3200)?.g.connect(bed);
  ride = hold('hum', 1, .8, 900); if (ride) { ride.v = ac.createGain(); ride.v.gain.value = 0; ride.g.gain.value = .3 * B.hum[0].k; ride.g.connect(ride.v); ride.v.connect(fx); ride.v.connect(far); }
  bed.gain.setTargetAtTime(LEVEL.air, ac.currentTime, 1.2);
  const drip = () => { if (!quiet()) { const p = rnd(-.8, .8), r = rnd(.8, 1.25); play('drop', rnd(.03, .09), r, p, 0, 1); if (Math.random() < .35) play('drop', .03, r * 1.1, p, rnd(.18, .5), 1); } setTimeout(drip, rnd(1800, 7000)); };
  const other = () => { if (!quiet() && live) { const d = rnd(6, 9), t = ac.currentTime, a = Math.random() < .5 ? -.8 : .8, h = hold('hum', .0001, .42, 190); if (h) { h.g.connect(bed); h.g.connect(far); h.g.gain.setTargetAtTime(.22, t, d * .25); h.g.gain.setTargetAtTime(.0001, t + d * .6, d * .14); h.s.stop(t + d * 1.5); } for (let i = 0; i < 9; i++) { const u = d * .3 + i * .42, k = 1 - Math.abs(i - 4) / 5.5; play('clack', .07 * k, .55, a * (1 - i / 4), u, 1, 700); play('clack', .05 * k, .52, a * (1 - i / 4), u + .13, 1, 700); } } setTimeout(other, rnd(38, 75) * 1000); };
  setTimeout(drip, 1500); setTimeout(other, 16000);
}
const quiet = () => !ac || !on || ducked || away || document.hidden || ac.state !== 'running';
/** vol, rate, pan -1..1, delay s, echo only / with echo, low-pass Hz */
function play(k, vol = .5, rate = 1, pan = 0, delay = 0, echo = 0, cut = 0) {
  const l = B[k]; if (!l || (quiet() && !(ducked && /^(mic|squeal)$/.test(k) && on && !away && ac?.state === 'running')) || (!delay && ac.currentTime - (last[k] || -9) < .04)) return; if (!delay) last[k] = ac.currentTime;
  const b = pick(l), s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; s.playbackRate.value = rate * rnd(.96, 1.05); g.gain.value = vol * b.k; let n = s;
  if (cut) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; n = n.connect(f); } n = n.connect(g); if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); n = n.connect(p); }
  if (echo < 1) n.connect(fx); if (echo) n.connect(far); s.start(ac.currentTime + delay);
}
const ramp = (g, v, t = .5) => { g.gain.cancelScheduledValues(ac.currentTime); g.gain.setTargetAtTime(v, ac.currentTime, t); };
function mix() {
  if (!ac) return; const key = on && !away && want ? SONG[want] : null; ramp(songs, ducked ? LEVEL.song * .12 : LEVEL.song, .25); if (bed && ride) ramp(bed, away ? 0 : ducked ? LEVEL.air * .35 : LEVEL.air, .4);
  if (key === now) { const d = decks[deck]; if (key && d.el.paused) d.el.play().catch(() => {}); return; }
  const old = decks[deck]; now = key; ramp(old.g, 0, .45); setTimeout(() => { if (old !== decks[deck] || !now) old.el.pause(); }, 2200); if (!key) return;
  deck ^= 1; const d = decks[deck]; if (d.key !== key) { d.key = key; d.el.src = at('theme-' + key); } d.el.play().catch(() => {}); ramp(d.g, 1, .9);
}
const wake = () => { if (!on) return; if (!ac) { try { build(); } catch (e) { console.warn('sound', e); return; } load(); for (const d of decks) { d.el.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA='; d.el.play().then(() => { if (!d.key) d.el.pause(); }).catch(() => {}); } snd.onready?.(); } if (ac.state !== 'running') ac.resume().then(mix).catch(() => {}); };
for (const e of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(e, wake, { capture: true, passive: true });
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) { decks.forEach(d => d.el.pause()); ac.suspend(); } else if (on) ac.resume().then(mix); });

export const snd = {
  get _() { return { now, want, B, decks, ducked, away }; },
  play, get on() { return on; }, get ac() { if (!ac) wake(); return ac; }, get out() { return out; }, onready: null,
  toggle(v = !on) { on = v; try { localStorage.setItem('cw.sound', on ? '1' : '0'); } catch {} if (on) wake(); if (ac) { ramp(out, on ? LEVEL.all : 0, .12); mix(); } subs.forEach(f => f(on)); },
  watch(f) { subs.add(f); f(on); },
  /** whose song is playing under the car; null for the platform */
  theme(k) { want = k; mix(); },
  /** somebody is talking, or a trailer is running */
  duck(v) { ducked = !!v; mix(); },
  /** somewhere this place is not heard (a chosen song on the Audio page, a trailer) */
  hush(v) { away = !!v; mix(); },
  live(v) { live = !!v; },
  /** the lens rides down the platform for `d` seconds */
  travel(d) { if (!ride || quiet()) return; const t = ac.currentTime, g = ride.v.gain, r = ride.s.playbackRate; g.cancelScheduledValues(t); g.setTargetAtTime(.5, t, d * .18); g.setTargetAtTime(0, t + d * .72, .16); r.cancelScheduledValues(t); r.setValueAtTime(.7, t); r.linearRampToValueAtTime(1.35, t + d * .5); r.linearRampToValueAtTime(.7, t + d); play('whoosh', .12, .6, 0, 0, .5, 1600); play('brake', .10, 1, 0, Math.max(0, d - .75), .5, 2600); },
  step(pan = 0, vol = .2, wet = .5) { play('step', vol, rnd(.92, 1.08), pan, 0, wet); },
};

/* Every press has a sound, and which one says what was pressed. */
document.addEventListener('click', e => {
  const b = e.target.closest?.('button, a, .screen[data-trailer], summary, [role=button]'); if (!b || b.disabled || b.closest('.pad-dl')) return; const c = b.classList;
  if (b.id === 'sound') return; if (c.contains('intro-enter')) return;
  if (b.id === 'games-sign' || c.contains('hot') || b.closest('.carside')) { play('latch', .34, 1.05, 0, 0, .5); return; }
  if (c.contains('key')) { play('tap', .4, .9); play('tick', .14, 1.3, 0, .03); return; }
  if (b.closest('.tr-tabs')) { play('tap', .4, .8); return; }
  if (c.contains('tr-x') || /close|back/i.test(b.getAttribute('aria-label') || '')) { play('tick', .3, .8); return; }
  play('tap', .34, 1.12);
}, { capture: true });
/* A strip that is dragged ticks past its stops, like a wheel. */
document.addEventListener('scroll', e => { const t = e.target; if (!t.matches?.('#deck, .tr-tabs, .row, .rail')) return; const n = Math.round(t.scrollLeft / 64); if (t._n !== undefined && n !== t._n) play('tick', .10, 1.35); t._n = n; }, { capture: true, passive: true });
if (matchMedia('(hover: hover)').matches) { let was = null; document.addEventListener('pointerover', e => { const b = e.target.closest?.('button, a.key, a.carside, a.plate, #games-sign'); if (b && b !== was) play('tick', .05, 1.5); was = b; }, { passive: true }); }
