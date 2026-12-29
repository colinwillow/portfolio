import { SITE, SECTIONS, PLAY, ASSETS, SCRIPTS, TUTORIALS, SUPPORT, SOCIALS, WEB, STUDIOS, MOTION, WORKBENCH, WRITING, GUMROAD, SONGS, SFX, ABOUT, PRINTS } from './content.js?v=093e3b42';
import { snd } from './sound.js?v=4ed15931';
import { onAccent, nextPreset, randomAccent, initTheme, setTheme, sectionColours } from './palette.js?v=f4fae9eb';

const BASE = window.BASE || '/';
// Which build this is (the content hash npm run bump stamped on app.js) -- in the footer, so a phone can say.
// the build badge: the script's hash AND the stylesheet's, so a change to either shows as a new number
const BUILD = (() => { const js = new URL(import.meta.url).searchParams.get('v') || 'dev';
  const css = new URL(document.querySelector('link[href*="style.css"]')?.href || location.href).searchParams.get('v') || '';
  return css ? js.slice(0, 4) + css.slice(0, 4) : js; })();
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const view = $('#view');
{ const t = $('#tagline'); if (t) t.textContent = SITE.tagline; }
$('#hero').innerHTML = `<p class="role">${esc(SITE.role)}</p>`;

// ---- routing ------------------------------------------------------------
// Every section and item has a real URL, so a tutorial can link straight to
// a script and a shared link lands where it was shared from.
const route = () => location.pathname.slice(BASE.length).replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);

/* Moving between pages is PHYSICAL, one motion, no fades between phases. The
   sections are laid out in a row (their order on the deck), so going to one
   further along pans the camera that way, and Colin on the bar walks with it --
   the world slides under his feet, which is what reads as the camera following
   him. Going INTO an item is a push forward in depth, coming back out is a
   pull back. The bar, the header and Colin are not part of the move: they are
   the cockpit the world moves past. Uses the View Transitions API where there
   is one (iOS 18+, Chrome); elsewhere the page simply rises in as before. */
const placeOf = r => [r[0] ? SECTIONS.findIndex(s => s.key === r[0]) : -1, r.length > 1 ? 1 : 0];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
function travel(update) {
  const a = placeOf(route());
  const swap = () => { update(); };
  if (!document.startViewTransition || calm.matches) return swap();
  // measure where we are going only after the URL has changed
  let dir = 'right';
  const vt = document.startViewTransition(() => {
    swap();
    const b = placeOf(route());
    dir = a[0] === b[0] ? (b[1] > a[1] ? 'in' : 'out') : (b[0] > a[0] ? 'right' : 'left');
    document.documentElement.dataset.vt = dir;          // before the pseudo-elements are built
    if (dir === 'left' || dir === 'right') colin?.stroll?.(dir === 'right' ? 1 : -1, 700);
  });
  vt.finished.finally(() => { delete document.documentElement.dataset.vt; });
}
function go(path, push = true) {
  travel(() => {
    if (push) history.pushState(null, '', BASE + path);
    render();
    if (!route().length) scrollTo(0, 0);
  });
}
document.addEventListener('click', e => {
  const song = e.target.closest('[data-song]');
  if (song) { music.play(+song.dataset.song); return; }
  if (e.defaultPrevented) return;                     // something on the page handled it in place (a picked character)
  const a = e.target.closest('a[data-link]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
  const u = new URL(a.href);
  if (u.origin !== location.origin) return;
  e.preventDefault();
  go(u.pathname.slice(BASE.length).replace(/^\/+/, ''));
});
addEventListener('popstate', () => travel(render));

// ---- pieces ---------------------------------------------------------------
const link = (href, inner, cls = '') => `<a href="${esc(href)}" data-link class="${cls}">${inner}</a>`;
const ext = (href, inner, cls = '') => `<a href="${esc(href)}" target="_blank" rel="noopener" class="${cls}">${inner}</a>`;
const thumb = it => it.thumb
  ? `<img class="thumb" src="site/thumbs/${esc(it.thumb)}.png" alt="" loading="lazy" width="64" height="64">`
  : `<div class="mono" aria-hidden="true">${esc(it.title[0])}</div>`;
// Covers are 16:10 WebP in site/shots/. A logo-only entry shows its logo on a
// quiet panel; an entry with neither falls back to its initial.
const cover = it => it.shot
  ? `<img class="cover" src="site/shots/${esc(it.shot)}.webp" alt="" loading="lazy" width="1200" height="750">`
  : it.logo ? `<div class="cover logo"><img src="${esc(it.logo)}" alt="" loading="lazy"></div>`
  : `<div class="cover blank" aria-hidden="true">${esc(it.title[0])}</div>`;
/* A game's face is its APP ICON: they are phone games, and a wide screenshot
   of a vertical game shows mostly nothing. Rounded like it would be on a home
   screen. No icon yet: the screenshot, cropped square to match. */
const appIcon = it => it.icon
  ? `<img class="cover app" src="site/icons/${esc(it.icon)}.webp" alt="" loading="lazy" width="512" height="512">`
  : it.shot ? `<img class="cover app crop" src="site/shots/${esc(it.shot)}.webp" alt="" loading="lazy" width="512" height="512">`
  : `<div class="cover app blank" aria-hidden="true">${esc(it.title[0])}</div>`;
const STATUS = { live: 'Live', dev: 'In development', soon: 'Coming soon' };
const sectionOf = k => SECTIONS.find(s => s.key === k);
const crumbs = (...parts) => `<nav class="crumbs">${[link('./', 'Home'), ...parts].join(' / ')}</nav>`;
// the section's NAME lives up in the stage now (secTitle); down here, just where you are and what it is
const head = (s, extra = '') => `${crumbs(esc(s.label))}<p class="lede">${esc(s.blurb)}${extra}</p>`;
// The support card: on every page, quiet, and honest when the link is not set yet.
const support = (big = false) => {
  const free = SOCIALS.filter(x => x.url).map(x => ext(x.url, esc(big ? x.label : x.short), 'btn ghost sm'));
  const coffee = SUPPORT.url ? ext(SUPPORT.url, '☕ ' + esc(SUPPORT.label), 'btn accent') : '';
  return `<aside class="support${big ? ' big' : ''}"><div><b>Found this useful?</b><p>${esc(SUPPORT.note)}</p></div>
  <div class="ways"><span class="lbl">Free</span>${free.join('')}<button class="btn ghost sm share" type="button">Share it</button></div>
  ${coffee ? `<div class="ways"><span class="lbl">Tip</span>${coffee}</div>` : ''}</aside>`;
};
// "Share it": the phone's own share sheet, or the link copied where there is none
document.addEventListener('click', async e => {
  const b = e.target.closest('.support .share'); if (!b) return;
  const data = { title: document.title, url: location.href };
  try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(location.href); b.textContent = 'Link copied'; setTimeout(() => (b.textContent = 'Share it'), 1600); } } catch {}
});
const foot = (sup = true) => `${sup ? support() : ''}<footer class="foot"><span>© ${new Date().getFullYear()} ${esc(SITE.name)}</span>
  <span>${ext(SITE.github, 'GitHub')} · <a href="classic.html">Previous portfolio</a> · build ${esc(BUILD)}</span></footer>`;

// ---- coming into view -----------------------------------------------------------
// Everything on a page arrives as it scrolls into view: a short rise and fade, staggered
// along each row, so a shelf of cards deals itself out rather than being there already.
// Sideways rails reveal as they are swiped. The classes come off once it has landed, so a
// card's own hover and picked states are never fighting the reveal for its transform.
const REVEAL = '.shelf-head, .rail > *, .grid > *, .gallery > *, .wall > *, .char-game, .wrap > h2, .wrap > .lede, .wrap > .row, .wrap > h3, .viewer, .support, .essay, .crumbs';
const revealIO = 'IntersectionObserver' in window && new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  const el = e.target; revealIO.unobserve(el); el.classList.add('in');
  const done = () => { el.classList.remove('rv', 'in'); el.removeEventListener('transitionend', end); };
  const end = ev => { if (ev.target === el && ev.propertyName === 'transform') done(); };
  el.addEventListener('transitionend', end); setTimeout(done, 1800);
}), { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
function reveal(root) {
  if (!revealIO || calm.matches) return;
  const seen = new Map();
  root.querySelectorAll(REVEAL).forEach(el => {
    if (el.closest('#about-hero')) return;
    const k = seen.get(el.parentElement) || 0; seen.set(el.parentElement, k + 1);
    el.style.setProperty('--rv', Math.min(k, 6) * 70 + 'ms');
    el.classList.add('rv'); revealIO.observe(el);
  });
}

// ---- picking a character -------------------------------------------------------
// ONE picker, wherever the faces are (the home shelf or the Characters page): tap a
// face, or someone in the line-up, and the line slides to them and their 3D viewer and
// details open right there under the faces. Nothing navigates; it is all one page.
const specs = it => `<dl class="specs">
  <dt>Tris</dt><dd>${it.tris.toLocaleString()}</dd>
  <dt>Joints</dt><dd>${esc(it.joints)}</dd><dt>Clips</dt><dd>${esc(it.clips)}</dd>
  <dt>File</dt><dd>${it.mb} MB</dd></dl>`;
const buy = it => it.gumroad
  ? ext(it.gumroad, (it.price ? esc(it.price) + ' · ' : '') + 'Get it on Gumroad ↗', 'btn accent')
  : `<span class="btn accent" aria-disabled="true">Coming to Gumroad</span>`;
const charDetail = it => it ? `<div id="char-viewer" class="viewer"></div>
    <div><h3>${esc(it.title)}</h3><p class="from">From ${esc(it.from)}</p>${specs(it)}
    <p class="notes">${it.notes.map(esc).join(' · ')}</p>
    <div class="row">${buy(it)}</div></div>`
  : `<p class="soon">Pick someone: tap them in the line-up, or a face above.</p>`;
/* THE FACES UNDER THE TRAIN. Touch one and the train goes to them: they step out onto the deck of
   their car, and the page scrolls up to where that is happening. */
function charPicker(root, { home = false } = {}) {
  const faces = root.querySelectorAll('[data-char]'), mark = slug => faces.forEach(b => b.classList.toggle('on', b.dataset.char === slug));
  CHARPICK.show = mark;
  if (!home && CHARPICK.want) { const w = CHARPICK.want; setTimeout(() => { LINEUP?.focus(w); mark(w); }, 50); }   // arriving from a game page with someone picked
  faces.forEach(b => b.addEventListener('click', e => {
    e.preventDefault(); const slug = b.dataset.char; CHARPICK.want = slug;
    if (home) { latch('characters', false, true); toShelf(root.querySelector('#shelf-characters')); } else scrollTo({ top: 0, behavior: 'smooth' });
    LINEUP?.focus(slug); mark(slug);
  }));
  return { destroy(keep) { CHARPICK.show = null; if (keep) return; CHARPICK.want = null; LINEUP?.focus(null); } };
}

// one face: the same on the home shelf and the Characters page
/* the portraits are re-rendered in place, so their URL carries a version or a phone keeps the old one: raise SHOTV when they change */
const SHOTV = 8;
const charFace = it => link('characters', `<img src="site/shots/char-${esc(it.slug)}.webp?v=${SHOTV}" alt="${esc(it.title)}" loading="lazy">
  <div class="tile-meta"><b>${esc(it.title)}</b><span>${it.clips} clips · ${(it.tris / 1000).toFixed(1)}k tris</span></div>`, 'figure').replace('<a ', `<a data-char="${esc(it.slug)}" `);
// the faces, a row per game
const ABOARD = ASSETS.filter(a => !a.retired);   // (the retired ones keep their own pages)
const charGroups = face => [...new Set(ABOARD.map(a => a.from))].map(g =>
  `<div class="char-group"><h4 class="char-game">${esc(g)}</h4><div class="rail figures">${ABOARD.filter(a => a.from === g).map(face).join('')}</div></div>`).join('');

// ---- pages ----------------------------------------------------------------
/* A GAME'S PAGE, under its car. Swipe the train and this follows: the way in, the trailer playing
   quietly (tap it for the whole thing with its sound), what it is, and who is aboard. */
const tagImg = key => `<img class="tag" src="site/tags/${key}.webp?v=1" alt="">`;
function sheet(car, only) {
  const its = CARS_OF[car].map(gameOf).filter(Boolean), cast = ABOARD.filter(a => its.some(it => a.from === it.title || a.also?.includes(it.title) || (it.slug === 'korajin' && /^Korajin/.test(a.from))));
  if (only) its.sort((a, b) => (b.slug === only) - (a.slug === only));
  const one = it => { const reel = reelOf(it), t = it.trailer && 'site/video/trailer-' + it.trailer;
    return `<section class="g-sheet"><div class="g-main">
      <div class="g-head">${it.icon ? `<img class="app" src="site/icons/${esc(it.icon)}.webp" alt="">` : ''}<div><h2>${esc(it.title)}</h2><span>${STATUS[it.status]}</span></div></div>
      <p>${esc(it.blurb)}</p>
      <div class="g-go">${ext(it.url, 'Play it', 'plate hot')}${t ? `<button class="plate" data-trailer="${esc(it.trailer)}">▶ Trailer</button>` : ''}</div>
      <div class="g-qr"><img src="site/qr/${esc(it.slug)}.svg" alt="QR code: open ${esc(it.title)} on your phone" width="84" height="84"><span>Made for a phone. Point your camera here and play it with two thumbs.</span></div></div>
      ${reel.length || gameArt(it) ? `<figure class="screen"${t ? ` data-trailer="${esc(it.trailer)}"` : ''}>${reel.length ? `<video data-src="site/video/${esc(reel[0])}.mp4" poster="site/video/${esc(reel[0])}.jpg" muted loop playsinline preload="none"></video>` : `<img src="site/shots/${esc(gameArt(it))}.webp" alt="${esc(it.title)}">`}${t ? '<b>▶ Trailer, with sound</b>' : ''}</figure>` : ''}</section>`; };
  const pics = its.flatMap(it => (it.gallery || []).filter(g => g !== gameArt(it) || reelOf(it).length).map(g => `<img src="site/shots/${esc(g)}.webp" alt="${esc(it.title)}" loading="lazy">`));
  const rest = PLAY.filter(x => !carOf(x.slug));
  return `<div class="wrap g-page">${its.map(one).join('')}
    ${cast.length ? `<h3 class="sub">Aboard</h3><div class="shelf-figures char-page game-cast"><div class="rail figures">${cast.map(charFace).join('')}</div></div>` : ''}
    ${pics.length ? `<div class="gallery">${pics.join('')}</div>` : ''}
    <h3 class="sub">More to play</h3><div class="rail">${rest.map(it => link('play/' + it.slug, `${appIcon(it)}<div class="tile-meta"><b>${esc(it.title)}</b><span>${esc(it.kind)} · ${STATUS[it.status]}</span></div>`, 'tile game')).join('')}</div>
    <p class="soon">${link('characters', 'Everybody, on one page, and the 3D-print statues')}</p>${foot()}</div>`;
}
/** the train has come to another car: its page, without a reload or a jump */
function sheetFor(key) {
  if (!carHere() || route()[0] !== 'play' || !CARS_OF[key]) return; const at = view.dataset.car || carHere(); if (at === key && view.querySelector('.g-page')) { view.dataset.car = key; return; }
  view.dataset.car = key; history.replaceState(null, '', BASE + 'play/' + CARS_OF[key][0]); const it = gameOf(CARS_OF[key][0]); document.title = `${it.title} — ${SITE.name}`;
  mounted?.destroy(true); view.innerHTML = sheet(key); mounted = charPicker(view); wireVideos(); view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
}
// somebody on the train is talking: the music stops for them, and mini-Colin stops listening
{ let was = false; document.addEventListener('cw-talk', e => { if (e.detail) { was = music.playing; if (was) music.el.pause(); if (colin?.awake) colin.sleep?.(); } else if (was) { was = false; music.play(); } }); }
/** the whole trailer over everything, with its sound: upright on an upright screen */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-trailer]'); if (!b) return; e.preventDefault(); const src = () => 'site/video/trailer-' + b.dataset.trailer + (innerHeight > innerWidth && !PLAY.find(g => g.trailer === b.dataset.trailer)?.wide ? '-tall' : ''); let at = src();
  const el = document.createElement('div'); el.className = 'cinema'; el.innerHTML = `<video src="${at}.mp4" poster="${at}.jpg" controls autoplay playsinline></video><button aria-label="Close">×</button>`; const v = el.querySelector('video');
  // turn the phone and it carries on from the same moment in the other shape (both cuts run to the same clock)
  const turn = () => { const n = src(); if (n === at) return; at = n; const t = v.currentTime, on = !v.paused; v.poster = ''; v.src = n + '.mp4'; v.addEventListener('loadedmetadata', () => { v.currentTime = Math.min(t, (v.duration || t) - 0.1); if (on) v.play().catch(() => {}); }, { once: true }); };
  const was = music.playing, bed = music.bed && music.going; if (was || bed) music.el.pause(); snd.hush(true); const shut = () => { snd.hush(was); if (bed) air(); el.remove(); removeEventListener('keydown', key); removeEventListener('resize', turn); if (was) music.play(); }, key = k => k.key === 'Escape' && shut(); addEventListener('keydown', key); addEventListener('resize', turn);
  el.onclick = k => { if (k.target.tagName !== 'VIDEO') shut(); }; document.body.appendChild(el); v.play().catch(() => {});
}, true);
const KEYART = { play: 2.913, assets: 3.038, motion: 2.923, web: 2.625, scripts: 2.971, studios: 2.962, writing: 3.24,
  audio: 2.673, workbench: 3.225, about: 2.647, characters: 3.373, tutorials: 2.951 };
const CARCOL = { korajin: '#ff9d3c', cyanide: '#28e8ff', 'goal-hogs': '#ff2470', 'silent-night-shift': '#ff4a36', 'zap-n-clancy': '#b6ff3a', strays: '#ff7ad0' };
const PAGES = {
  // THE AISLE. Nothing on the home page is hidden behind a click: every section
  // is a shelf, laid out so you can walk past it and see what's on it. The
  // section pages still exist (deep links, "see all") but you never NEED them.
  home() {
    after = () => { mounted = charPicker(view, { home: true }); };
    const shelf = (key, body, { more = '', cls = '' } = {}) => {
      const s = sectionOf(key), n = String(SECTIONS.indexOf(s) + 1).padStart(2, '0');
      return `<section class="shelf ${cls}" id="shelf-${key}">
        <header class="shelf-head">${link(key, KEYART[key] ? `<i>${n}</i><h3 class="lett" aria-label="${esc(s.label)}" style="--art:url(${new URL(`site/keys/${key}.webp`, document.baseURI).href});--ar:${KEYART[key]}"></h3>` : `<i>${n}</i><h3>${esc(s.label)}</h3>`)}<p>${esc(s.blurb)}</p>
          ${link(key, (more || 'See all') + ' →', 'shelf-more')}</header>${body}</section>`;
    };
    const rail = inner => `<div class="rail" tabindex="0">${inner}</div>`;
    const games = PLAY.map(it => link('play/' + it.slug, `${appIcon(it)}
      <div class="tile-meta"><b>${esc(it.title)}</b><span>${esc(it.kind)} · ${STATUS[it.status]}</span></div>`, 'tile game'));
    const clips = MOTION.slice(0, 9).map(m => `<figure><video data-src="${esc(m.src)}" poster="${esc(m.poster)}" muted loop playsinline preload="none"></video><figcaption>${esc(m.title)}</figcaption></figure>`);
    const essays = WRITING.map(w => link('writing/' + w.slug, `<span class="kicker">${w.reading ? '▶ ' + esc(w.voice || 'Listen') : 'Read'}</span>
      <b>${esc(w.title)}</b><q>${esc(w.excerpt || '')}</q>`, 'essay-card'));
    const sites = [...WEB, ...STUDIOS.filter(s => s.slug !== 'unknown')];
    return `<div class="aisle" id="index">
      ${shelf('play', `<div class="cars">${Object.keys(CARS_OF).filter(k => k !== 'machines' && k !== 'garage').map(k => link('play/' + CARS_OF[k][0], tagImg(k), 'carside').replace('<a ', `<a style="--b:${CARCOL[k]}" aria-label="${esc(CARS_OF[k].map(g => gameOf(g).title).join(', '))}" `)).join('')}</div>${rail(PLAY.filter(x => !carOf(x.slug)).map(it => games[PLAY.indexOf(it)]).join(''))}`, { more: 'All aboard' })}
      ${shelf('motion', `<div class="wall">${clips.join('')}</div>`, { more: `All ${MOTION.length} clips` })}
      ${shelf('writing', `<div class="rail">${essays.join('')}</div>`)}
      ${shelf('web', rail(sites.map(it => (it.url ? ext : (h, i, c) => `<div class="${c}">${i}</div>`)(it.url, `${cover(it)}
        <div class="tile-meta"><b>${esc(it.title)}</b><span>${esc(it.role || it.blurb)}</span></div>`, 'tile')).join('')), { more: 'Sites and studios' })}
      ${shelf('audio', rail(SONGS.slice(0, 8).map((t, i) => `<button class="tile song" data-song="${i}"><div class="song-art"><span>▶</span></div>
        <div class="tile-meta"><b>${esc(t.title)}</b><span>${esc(t.from)}</span></div></button>`).join('')), { more: 'Songs and free SFX' })}
      ${shelf('scripts', rail(SCRIPTS.map(it => link('scripts/' + it.slug, `<div class="glyph">&lt;/&gt;</div>
        <div class="tile-meta"><b>${esc(it.title)}</b><span>${esc(it.app)} · ${STATUS[it.status]}</span></div>`, 'tile script')).join('')))}
      ${shelf('workbench', `<div class="rail strip">${WORKBENCH.illustration.map(m => `<img src="${esc(m.src)}" alt="${esc(m.title)}" loading="lazy">`).join('')}</div>
        <div class="marquee" aria-hidden="true"><div>${[...WORKBENCH.logos, ...WORKBENCH.logos].map(m => `<img src="${esc(m.src)}" alt="" loading="lazy">`).join('')}</div></div>`)}
      <section class="shelf about-shelf">${link('about', '<h3>Who made this</h3>')}
        <p>I make games, rigged characters, tools, motion and brands — most of it running in a browser on a phone. Tap the little me in the corner and ask.</p></section>
      <div class="wrap">${foot()}</div></div>`;
  },

  play(slug) {
    const s = sectionOf('play');
    if (slug) {
      const it = PLAY.find(x => x.slug === slug || x.aliases?.includes(slug));
      if (!it) return missing();
      if (carOf(slug)) { after = () => { mounted = charPicker(view); }; return sheet(carOf(slug), it.slug); }
      // its icon beside its name; its wide art is not on the page any more -- it is the header behind
      // Colin (gameArt / backdrop), standing in for gameplay footage until there is some
      const wide = gameArt(it);
      return `<div class="wrap">${crumbs(link('play', 'Games'), esc(it.title))}
        <div class="game-head">${it.icon ? `<img class="app" src="site/icons/${esc(it.icon)}.webp" alt="${esc(it.title)} icon">` : ''}
          <div><h2 class="title">${esc(it.title)}</h2><p class="lede">${esc(it.blurb)}</p></div></div>
        <div class="row">${ext(it.url, 'Open ' + esc(it.title) + ' ↗', 'btn accent')}
          <span class="pill ${it.status === 'live' ? 'hot' : ''}">${STATUS[it.status]}</span>
          ${it.tags.map(t => `<span class="pill">${esc(t)}</span>`).join('')}</div>
        ${it.trailer ? (() => { const t = 'site/video/trailer-' + it.trailer + (innerHeight > innerWidth && !it.wide ? '-tall' : '');   // the whole trailer, with its sound: upright on an upright screen
          return `<video class="trailer${t.endsWith('-tall') ? ' tall' : ''}" controls playsinline preload="none" poster="${t}.jpg" src="${t}.mp4" aria-label="${esc(it.title)} trailer"></video>`; })() : ''}
        ${it.url ? `<div class="play-phone">   <!-- on a laptop: watch the footage above, then scan this and play it on a phone, the way it is meant to be played -->
          <img class="qr" src="site/qr/${esc(it.slug)}.svg" alt="QR code: open ${esc(it.title)} on your phone" width="132" height="132">
          <div><b>Made for a phone</b><span>Point your phone's camera here and play it with two thumbs, the way it's meant to be played.</span>
            <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.url.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></div></div>` : ''}
        ${(() => {   // its app icon first, then whatever current art it has (never the throwaways)
          const pics = (it.gallery || (it.shot ? [it.shot] : [])).filter(g => g !== wide).map(g => `<img src="site/shots/${esc(g)}.webp" alt="${esc(it.title)}" loading="lazy">`);
          return pics.length ? `<div class="gallery">${pics.join('')}</div>` : ''; })()}
        ${(() => {   // the game's own cast, the same faces as everywhere else -- tap one to meet them on the Characters stage
          const cast = ASSETS.filter(a => a.from === it.title || a.also?.includes(it.title));
          return cast.length ? `<h3 class="sub">Characters</h3><div class="shelf-figures char-page game-cast"><div class="rail figures">${cast.map(charFace).join('')}</div></div>` : ''; })()}
        <p class="soon">App Store and Google Play badges go here when it ships.</p>${foot()}</div>`;
    }
    after = () => { mounted = charPicker(view); };
    return sheet('korajin');
  },

  characters(slug) {
    const s = sectionOf('characters');
    if (slug) {
      const pr = PRINTS.find(x => x.slug === slug);
      if (pr) {
        const ch = pr.char && ASSETS.find(x => x.slug === pr.char);
        after = () => import('./viewer.js?v=c966229b').then(m => { mounted = m.mountViewer($('#viewer'), { url: pr.glb, print: pr }); });
        return `<div class="wrap">${crumbs(link('characters', 'Characters'), esc(pr.title))}
          <h2 class="title">${esc(pr.title)}</h2>
          <p class="lede">3D-print statue. ${esc(pr.blurb)}${ch ? ` The game version is ${link('characters/' + ch.slug, esc(ch.title))}.` : ''}</p>
          <div id="viewer" class="viewer"></div>
          <p class="soon">This is the print file itself, the same mesh that goes to the printer, previewed in your browser.</p>${foot()}</div>`;
      }
      const it = ASSETS.find(x => x.slug === slug);
      if (!it) return missing();
      const pr2 = PRINTS.find(x => x.char === it.slug);
      after = () => import('./viewer.js?v=c966229b').then(m => {
        const a = m.mountViewer($('#viewer'), { url: it.glb, prefer: it.prefer, anim: it.anim, borrow: it.borrow, arms: it.arms, stand: it.stand, retarget: it.retarget });
        const b = pr2 && m.mountViewer($('#viewer-print'), { url: pr2.glb, print: pr2 });
        mounted = { destroy() { a.destroy(); b?.destroy(); } };
      });
      return `<div class="wrap">${crumbs(link('characters', 'Characters'), esc(it.title))}
        <h2 class="title">${esc(it.title)}</h2>
        <p class="lede">From ${esc(it.from)}. ${it.notes.map(esc).join(' · ')}.</p>
        <div id="viewer" class="viewer"></div>
        <div class="row">${buy(it)}</div>
        <p class="soon">Rigged to a Mixamo-style skeleton, faces +Z, draco-compressed geometry with WebP textures —
          drops straight into three.js with GLTFLoader + DRACOLoader.</p>
        ${pr2 ? `<h3 class="sub">The 3D-print statue</h3><p class="lede">${esc(pr2.blurb)}</p><div id="viewer-print" class="viewer"></div>` : ''}${foot()}</div>`;
    }
    after = () => { mounted = charPicker(view); };
    return `<div class="wrap">${head(s, ' Every car on the train is one of my games, and these are the people who live in it. Tap someone and they step out; tap them again; spin them round.')}
      <div class="shelf-figures char-page">${charGroups(charFace)}</div>
      <h3 class="sub">3D-print statues</h3><div class="grid">${PRINTS.map(p => link('characters/' + p.slug,
        `<img class="cover" src="site/shots/print-${esc(p.slug)}.webp" alt="" loading="lazy" width="1200" height="750"><h4>${esc(p.title)}</h4><p>${esc(p.blurb)}</p>`, 'card media')).join('')}</div>
      ${GUMROAD ? `<div class="row">${ext(GUMROAD, 'Whole store on Gumroad ↗', 'btn ghost')}</div>` : ''}${foot()}</div>`;
  },

  tutorials(slug) {
    const s = sectionOf('tutorials');
    const vid = t => !t.video ? '' : /youtu/.test(t.video)
      ? `<div class="vidwrap"><iframe src="${esc(t.video.replace('watch?v=', 'embed/').replace('youtu.be/', 'www.youtube.com/embed/'))}" allowfullscreen loading="lazy" title="${esc(t.title)}"></iframe></div>`
      : `<video src="${esc(t.video)}" controls playsinline preload="metadata"></video>`;
    if (slug) {
      const t = TUTORIALS.find(x => x.slug === slug);
      if (!t) return missing();
      return `<div class="wrap narrow">${crumbs(link('tutorials', 'Tutorials'), esc(t.title))}
        <h2 class="title">${esc(t.title)}</h2><p class="lede">${esc(t.blurb)}</p>
        ${vid(t) || '<p class="soon">The video is on its way.</p>'}
        ${(t.files || []).length ? `<h3 class="sub">Free files</h3><div class="row">${t.files.map(f => ext(f.href, '↓ ' + esc(f.label), 'btn ghost')).join('')}</div>` : ''}
        ${support(true)}${foot(false)}</div>`;
    }
    return `<div class="wrap">${head(s, ' Every tutorial comes with its files: the models, the code, the scene. Take them apart.')}
      <div class="grid">${TUTORIALS.map(t => link('tutorials/' + t.slug, `<div class="mono">▶</div><h4>${esc(t.title)}</h4><p>${esc(t.blurb)}</p>
        <div class="meta"><span class="pill">${esc(t.game)}</span>${t.status === 'soon' ? '<span class="pill">Coming soon</span>' : '<span class="pill hot">Free</span>'}</div>`, 'card')).join('')}</div>
      ${support(true)}${foot(false)}</div>`;
  },

  // Assets: everything that is not a character. Nothing is up yet; characters that
  // used to live here have moved, and an old link to one goes straight to it.
  assets(slug) {
    if (slug && ASSETS.some(x => x.slug === slug)) { queueMicrotask(() => { history.replaceState(null, '', BASE + 'characters/' + slug); render(); }); return ''; }
    const s = sectionOf('assets');
    return `<div class="wrap">${head(s)}
      <div class="grid">${[['Buildings', 'Modular, low-draw-call buildings and kits.'], ['Props', 'Street furniture, vehicles, set dressing.'],
        ['Texture packs', 'Tileable, KTX2-ready, sized for phones.'], ['Levels', 'Whole scenes from the games, ready to walk around.']]
        .map(([t, b]) => `<div class="card"><div class="mono">${t[0]}</div><h4>${t}</h4><p>${b}</p><div class="meta"><span class="pill">Coming soon</span></div></div>`).join('')}</div>
      <p class="soon">Everything optimised for three.js on a phone: draco geometry, compressed textures, few draw calls.</p>${foot()}</div>`;
  },

  scripts(slug) {
    const s = sectionOf('scripts');
    if (slug) {
      const it = SCRIPTS.find(x => x.slug === slug);
      if (!it) return missing();
      return `<div class="wrap">${crumbs(link('scripts', 'Scripts'), esc(it.title))}
        <h2 class="title">${esc(it.title)}</h2><p class="lede">${esc(it.blurb)}</p>
        <div class="row">${it.file ? `<a class="btn accent" href="${esc(it.file)}" download>Download</a>` : `<span class="btn accent" aria-disabled="true">Download coming soon</span>`}
          <span class="pill">${esc(it.app)}</span></div>
        ${it.video ? `<p>${ext(it.video, 'Watch the tutorial ↗')}</p>` : ''}${foot()}</div>`;
    }
    return `<div class="wrap">${head(s)}<div class="grid">${SCRIPTS.map(it => link('scripts/' + it.slug,
      `<h4>${esc(it.title)}</h4><p>${esc(it.blurb)}</p><div class="meta"><span class="pill">${esc(it.app)}</span><span class="pill">${STATUS[it.status]}</span></div>`, 'card')).join('')}</div>${foot()}</div>`;
  },

  writing(slug) {
    const s = sectionOf('writing');
    if (slug) {
      const it = WRITING.find(x => x.slug === slug || x.aliases?.includes(slug));
      if (!it) return missing();
      after = () => import('./reader.js?v=09b14f2b').then(async m => { mounted = await m.mountReader($('#essay'), it); });
      return `<div class="wrap narrow">${crumbs(link('writing', 'Thoughts'), esc(it.title))}
        <h2 class="title">${esc(it.title)}</h2>${it.note ? `<p class="lede">${esc(it.note)}</p>` : ''}
        <div id="essay"><p class="soon">Loading…</p></div>${foot()}</div>`;
    }
    return `<div class="wrap">${head(s)}<ul class="index">${WRITING.map((it, i) =>
      `<li>${link('writing/' + it.slug, `<i>${String(i + 1).padStart(2, '0')}</i><b>${esc(it.title)}</b><span>${it.reading ? '▶ ' + esc(it.voice || 'Listen') : 'Read'}</span>`)}</li>`).join('')}</ul>
      <p class="soon">More essays on the way.</p>${foot()}</div>`;
  },

  web() {
    const s = sectionOf('web');
    return `<div class="wrap">${head(s)}<div class="grid">${WEB.map(it => {
      const inner = `${cover(it)}<h4>${esc(it.title)}</h4><p>${esc(it.blurb)}</p><div class="meta"><span class="pill">${esc(it.role)}</span></div>`;
      return it.url ? ext(it.url, inner, 'card media') : `<div class="card media">${inner}</div>`;
    }).join('')}</div>${foot()}</div>`;
  },

  studios() {
    const s = sectionOf('studios');
    return `<div class="wrap">${head(s)}<div class="grid">${STUDIOS.map(it => ext(it.url,
      `${cover(it)}<div class="card-head">${thumb(it)}<h4>${esc(it.title)}</h4></div><p>${esc(it.blurb)}</p>`, 'card media')).join('')}</div>${foot()}</div>`;
  },

  motion() {
    const s = sectionOf('motion');
    return `<div class="wrap">${head(s)}<div class="wall">${MOTION.map(m =>
      `<figure><video data-src="${esc(m.src)}" poster="${esc(m.poster)}" muted loop playsinline preload="none"></video><figcaption>${esc(m.title)}</figcaption></figure>`).join('')}</div>${foot()}</div>`;
  },

  workbench() {
    const s = sectionOf('workbench');
    const imgs = list => `<div class="wall light">${list.map(m => `<figure><img src="${esc(m.src)}" alt="${esc(m.title)}" loading="lazy"><figcaption>${esc(m.title)}</figcaption></figure>`).join('')}</div>`;
    return `<div class="wrap">${head(s)}
      <h3 class="sub">Illustration</h3>${imgs(WORKBENCH.illustration)}
      <h3 class="sub">Logos</h3>${imgs(WORKBENCH.logos)}
      <h3 class="sub">On the way</h3><ul class="soon">${WORKBENCH.soon.map(x => `<li>${esc(x)}</li>`).join('')}</ul>${foot()}</div>`;
  },

  // About: him, big, talking -- with the web of what he does orbiting his head.
  about() {
    after = () => mountAbout();
    return `<div class="wrap about">
      <div id="about-hero">
        <div class="about-floor" aria-hidden="true"><i class="plane"></i><i class="pool"></i><i class="shadow"></i></div>
        <div class="about-slot"></div>
        <button class="about-talk bubble">Talk to me</button></div>
      <h2 class="title">Hi, I'm Colin.</h2>
      <p class="lede">${esc(ABOUT.lede)}</p><p class="about-more">${esc(ABOUT.more)}</p>
      <h3 class="sub">Thoughts</h3>
      <p class="soon">Essays on art, making and whatever else — read them, or let me read them to you.</p>
      <div class="thoughts">${WRITING.map(w => `<div class="thought"><b>${esc(w.title)}</b><q>${esc(w.excerpt || '')}</q>
        <div class="row">${w.reading ? `<button class="btn accent listen" data-slug="${esc(w.slug)}">▶ Listen</button>` : ''}
        ${link('writing/' + w.slug, 'Read', 'btn ghost')}</div></div>`).join('')}</div>
      ${foot()}</div>`;
  },

  audio() {
    const s = sectionOf('audio');
    after = () => mountAudio();
    return `<div class="wrap">${head(s)}
      <div class="player-big"><button class="pb-play" aria-label="Play">▶</button>
        <div class="pb-body"><div class="pb-now"><b>Pick a track</b><span></span></div><canvas class="pb-bars"></canvas>
          <div class="pbar"><i></i></div></div></div>
      <ol class="tracks">${SONGS.map((t, i) => `<li><button data-i="${i}"><i>${String(i + 1).padStart(2, '0')}</i><b>${esc(t.title)}</b><span>${esc(t.from)}</span></button></li>`).join('')}</ol>
      <h3 class="sub">Sound effects</h3>
      <p class="lede">Made or sourced for my games. ${esc(SFX.license)} Tap to hear, arrow to download.</p>
      <div class="row"><a class="btn" href="${esc(SFX.zip)}" download>Download all (.zip, 3.3 MB)</a></div>
      <div class="sfx-filters row"></div><div class="sfx-grid"></div>${foot()}</div>`;
  },
};
const missing = () => `<div class="wrap">${crumbs('Not found')}<h2 class="title">Nothing here</h2>
  <p class="lede">That link points at something that has moved or does not exist yet.</p><div class="row">${link('./', 'Back to the globe', 'btn')}</div></div>`;

// ---- render ---------------------------------------------------------------
/* THE ELEVATOR BETWEEN PAGES: going into or out of About the strip has most of a screen to travel,
   and a cut there is a jump. It starts where it was and glides to its new place; Glorb and Colin
   ride it, since both are placed off where the strip is. */
const RLIFT = { y: 0, id: 0 };
function glide(from, dur = 900) {
  const deck = $('#deck'); if (!deck) return;
  const to = deck.getBoundingClientRect().top - RLIFT.y, y0 = from - to; if (Math.abs(y0) < 30) return;
  const id = ++RLIFT.id, t0 = performance.now(), set = y => { RLIFT.y = y; document.documentElement.style.setProperty('--rlift', y.toFixed(1) + 'px'); };
  set(y0);
  (function step(now) {
    if (id !== RLIFT.id) return;
    const u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    set(y0 * (1 - e));
    if (u < 1) requestAnimationFrame(step); else document.documentElement.style.removeProperty('--rlift');
  })(t0);
}
let globe = null, mounted = null, after = null, colin = null;
const colinWait = [];
const withColin = f => (colin ? f(colin) : colinWait.push(f));
// The stage behind everything: the particle swarm, or the old globe with ?globe.
const USE_SWARM = !new URLSearchParams(location.search).has('globe');
if (USE_SWARM) document.body.classList.add('swarm');
const GLORB_ON = !new URLSearchParams(location.search).has('noglorb');
function render() {
  mounted?.destroy(); mounted = null; after = null;
  const [sec, slug] = route();
  const page = sec ? PAGES[sec] : PAGES.home; view.dataset.car = carHere() || '';
  document.body.classList.toggle('at-home', !sec);
  document.body.dataset.sec = sec || 'home';
  const wasStage = document.body.classList.contains('stage-page'), d0 = $('#deck')?.getBoundingClientRect().top - RLIFT.y;
  document.body.classList.toggle('stage-page', sec === 'about' && !slug); document.body.classList.toggle('train-page', !!carHere());   // a full-screen stage above the strip
  if (wasStage !== document.body.classList.contains('stage-page') && d0 > 0 && d0 < innerHeight) requestAnimationFrame(() => glide(d0));
  view.innerHTML = page ? page(slug) : missing();
  reveal(view);
  view.classList.remove('enter');
  if (!document.startViewTransition || calm.matches) { void view.offsetWidth; view.classList.add('enter'); }
  const s = sectionOf(sec);
  document.title = s ? `${slug ? (slug + ' · ') : ''}${s.label} — ${SITE.name}` : `${SITE.name} — ${SITE.role}`;
  if (sec) scrollTo(0, 0);
  globe?.setMode(sec && s ? 'section' : 'home', s ? sec : null); aisleKey = null;
  globe?.pause?.(!sec && GLORB_ON);   // at home Glorb is the stage
  if (WEAVE) backdrop(sec || pressed || 'home');   // (WEAVE exists only after boot, when the deck is defined)
  requestAnimationFrame(() => secTitle(sec));   // (next frame: KEYART is declared further down)
  if (!sec || (sec === 'play' && !slug)) warmAll();   // the header clips, ahead of their pages
  pushColors();
  wireVideos();
  after?.();
  if (typeof deckSync === 'function') deckSync();
  // home: Colin stands big in the middle of the hero, presenting; anywhere else he goes back to the strip
  // (About borrows him itself, once its page is built)
  heroSync();
}
// ONE COLIN. On home he stands in the hero presenting; whenever the line-up is up (the
// Characters page, or its key down on home) he is the man in its empty middle seat, and
// moves when the line moves. Anywhere else he goes back to the strip; About borrows him itself.
function heroSync() {
  const sec = route()[0], line = document.body.classList.contains('colin-in-line');
  // every page but About: he is the big Colin on the stage (the strip's wandering little one is retired)
  if (sec !== 'about' || line) withColin(c => { c.adopt(HOMESTAGE); c.present(false); });
}

// Loops only load and play while they are on screen -- 21 autoplaying videos
// at once is what makes a portfolio page crawl on a phone.
let io;
function wireVideos() {
  io?.disconnect();
  io = new IntersectionObserver(es => es.forEach(e => {
    const v = e.target;
    if (e.isIntersecting) { if (!v.src) v.src = v.dataset.src; v.play().catch(() => {}); } else v.pause();
  }), { rootMargin: '200px' });
  view.querySelectorAll('video[data-src]').forEach(v => io.observe(v));
}

// Mini-Colin ducks out of the way while you scroll down through content, and
// comes back the moment you scroll up.
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY;
  document.body.classList.toggle('scrolled', y > 40);
  if (Math.abs(y - lastY) > 12) { document.body.classList.toggle('reading', y > lastY && y > 200); lastY = y; }
  aisleSync();
}, { passive: true });

// Walking the aisle: whichever shelf is across the middle of the screen is what
// the swarm becomes. Back up at the hero it is the orb again.
let aisleKey = null;
function aisleSync() {
  if (!USE_SWARM || !globe || route().length || GLORB_ON) return;
  let key = 'home';
  if (scrollY > innerHeight * 0.45) {
    const mid = innerHeight * 0.5;
    for (const el of document.querySelectorAll('.shelf[id^="shelf-"]')) {
      const r = el.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= mid) { key = el.id.slice(6); break; }
    }
    if (key === 'home') key = aisleKey && aisleKey !== 'home' ? aisleKey : 'play';
  }
  if (key === aisleKey) return;
  aisleKey = key;
  globe.setMode(key === 'home' ? 'home' : 'aisle', key === 'home' ? null : key);
}

// ---- tools: theme, accent, sound -------------------------------------------
initTheme();
$('#theme').onclick = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
{
  const b = $('#accent'); let t = 0, held = false;
  b.addEventListener('pointerdown', () => { held = false; t = setTimeout(() => { held = true; randomAccent(); }, 450); });
  b.addEventListener('pointerup', () => { clearTimeout(t); if (!held) nextPreset(); });
  b.addEventListener('pointerleave', () => clearTimeout(t));
  b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); nextPreset(); } });
}

const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
// on a section page the band takes that section's colour (the same one Glorb wears for it), never plain ink
const pushColors = () => {
  const i = SECTIONS.findIndex(s => s.key === route()[0]);
  globe?.setColors({ ink: i >= 0 && USE_SWARM ? sectionColours(i).rim : css(USE_SWARM ? '--ink' : '--globe-ink'), accent: css('--accent'), deep: css('--accent-deep') });
};
onAccent(() => pushColors());

// ---- the hero: the real Glorb ---------------------------------------------
// He lives in his own repo and is embedded whole (glorp/?embed): his own
// palette, his own rest (a quiet room through his real mic analysis) and his
// own flee. Nothing on the page is wired to gestures on him -- the swipe-to-
// navigate version was messy and fired by accident. He is the hero; the row of
// sections under him is the navigation. When the ♪ player is on he dances to it.
/* Glorb's own engine runs IN this page (tools/port-glorb.mjs copies it across
   whole), on one canvas that is the whole screen for the intro and the top of
   the home page after it. One field, every state: nothing is swapped. */
const GLORB = { api: null, ready: false, send: () => {} };
let WEAVE = null;   // the woven band pattern behind him, one per section (weave.js)
/* EACH SECTION'S BACKDROP behind Glorb. Most are the weave; a section can have its
   own instead -- Scripts is code raining past (coderain.js), loaded the first time
   it is needed. One place decides, so the backdrops can never both be showing. */
let RAIN = null, rainLoading = null;
/* THE SITE IS ONE PLACE: an underground platform (train.js). Colin stands on it on every page; the
   Games are the train that is waiting further along, one car a game. CARS_OF: which games ride in which car. */
const CARS_OF = { korajin: ['korajin'], cyanide: ['cyanide'], garage: ['cyanide'], machines: ['cyanide'], 'goal-hogs': ['goal-hogs'], 'silent-night-shift': ['silent-night-shift'], 'zap-n-clancy': ['weirdport'], strays: ['shredworld', 'plutopia', 'rollergirl'] };
const gameOf = slug => PLAY.find(x => x.slug === slug || x.aliases?.includes(slug));
const carOf = slug => { const g = gameOf(slug)?.slug; return Object.keys(CARS_OF).find(k => CARS_OF[k].includes(g)) || null; };
/** the car this address is about, or null when it is not a page of the train */
const carHere = () => { const r = route(); return r[0] === 'play' ? (r[1] ? carOf(r[1]) : 'korajin') : r[0] === 'characters' ? (r[1] ? null : 'korajin') : null; };
const OWN_BACKDROP = { scripts: 'rain' };
let LINEUP = null, lineupLoading = null;
const DARK = { on: false, lit: false };   // the way in: the platform with its lamps off, until Enter
window.cw = { get colin() { return colin; }, get GLORB() { return GLORB; }, get secTitle() { return secTitle; }, get LINEUP() { return LINEUP; }, get WEAVE() { return WEAVE; }, get RAIN() { return RAIN; } };   // console handles
const CHARPICK = { show: null, want: null };
// ONE GAME'S CAST AT A TIME on the stage: picking someone from another game sends this lot
// running off and brings theirs on (Colin keeps his seat in the middle)
const CAST = { game: ASSETS[0].from };
document.addEventListener('click', e => { const f = e.target.closest('.game-cast [data-char]'); if (f) { CHARPICK.want = f.dataset.char; castFor(f.dataset.char); } }, true);
function castFor(slug) { const g = ASSETS.find(a => a.slug === slug)?.from; if (g) CAST.game = g; }
/* A GAME'S OWN SCREEN. On a game's page the header is that game: its wide art (gameplay
   footage, when there is some) fills the stage behind Colin, and he turns round to look at it. */
function gameArt(it) { return (it?.gallery || [])[0] || it?.shot || null; }
function gameShown() {
  const r = route(); if (r[0] !== 'play' || !r[1]) return null;
  if (carOf(r[1])) return null;   // (a game with a car of its own has the train up there)
  const it = gameOf(r[1]); return it && (it.video || gameArt(it)) ? it : null;
}
let gameBg = null;
/* WARM IT FIRST. Safari will not start a muted autoplay until it believes it can play the clip
   through, which on a phone's connection means most of the file -- so a header video fetched only
   when its page opens sits on its poster for seconds. The clip is fetched quietly ahead of time
   (on the homepage and the Games list, and the instant a game's card is touched), so by the time
   the page opens it is already in the cache. Whichever copy this browser will actually choose. */
/* A game's header reel is a list of short clips (a single name is a reel of one), played in order
   and looped. Each clip is downloaded by the PAGE into memory and handed to the video as a blob URL:
   iPhone's player does not reuse what fetch() cached -- it streams with its own range requests and
   holds a muted autoplay until it thinks it can play through -- so a clip it has to stream sits on
   its poster for seconds, while one already in memory starts on the next frame. One promise per
   clip, so the warm-up and the player share a single download. */
const reelOf = it => !it?.video ? [] : Array.isArray(it.video) ? it.video : [it.video];
function warmClip(name) {   // (declarations, not consts: render() calls these before this line has run)
  const W = warmClip; W.p ||= new Map();
  /* THE SHARPEST COPY THIS BROWSER PLAYS: AV1, else HEVC (every iPhone has it, and it holds the fine
     neon lines at half H.264's size), else the small H.264 that plays anywhere */
  if (W.ext === undefined) { try { const v = document.createElement('video');
    W.ext = v.canPlayType('video/mp4; codecs="av01.0.05M.08"') ? '.av1' : v.canPlayType('video/mp4; codecs="hvc1.1.6.L93.B0"') ? '.hevc' : ''; } catch { W.ext = ''; } }
  if (!W.p.has(name)) {
    const url = `site/video/${name}${W.ext}.mp4`;
    W.p.set(name, fetch(url).then(r => { if (!r.ok) throw r.status; return r.blob(); })
      .then(b => URL.createObjectURL(b)).catch(() => { W.p.delete(name); return url; }));
  }
  return W.p.get(name);
}
// ahead of a game's page: its first two clips (the rest come while those play)
function warmVideo(it) { reelOf(it).slice(0, 2).forEach(warmClip); }
/* THE LINE-UP, WARMED AHEAD. Its cast is ~20 GLBs, and fetched only when the Characters page
   opened they arrived one by one for seconds. So: the code and the four who stand next to Colin
   are fetched quietly once a page has settled, and the whole cast the moment anyone shows
   intent -- a finger on the Characters key, or the characters shelf scrolling into view. */
const CASTWARM = { n: 0 };
function warmCast(n = Infinity) {
  if (CASTWARM.n >= n) return; const from = CASTWARM.n; CASTWARM.n = n;
  import('./train.js?v=663f8c91').catch(() => {});
  import('./rig.js?v=6627fce3').then(({ prefetchGLB }) => {
    for (const c of ABOARD.filter(a => a.from === CAST.game).slice(from, n)) { prefetchGLB(c.glb).catch(() => {}); if (c.anim) prefetchGLB(c.anim).catch(() => {}); }
  }).catch(() => {});
}
document.addEventListener('pointerover', e => { if (e.target.closest?.('a[data-key="characters"], a[href="characters"]')) warmCast(); }, { passive: true });
document.addEventListener('pointerdown', e => { if (e.target.closest?.('a[data-key="characters"], a[href="characters"], .shelf-figures')) warmCast(); }, { passive: true });
addEventListener('scroll', function near() {
  const r = document.querySelector('.shelf-figures')?.getBoundingClientRect();
  if (r && r.top < innerHeight * 1.6) { warmCast(); removeEventListener('scroll', near); }
}, { passive: true });
setTimeout(() => { const f = () => warmCast(4); window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : f(); }, 5000);
function warmAll() { const f = () => PLAY.forEach(warmVideo); window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(f, 1500); }
document.addEventListener('pointerdown', e => {
  const a = e.target.closest?.('a[href^="play/"]'); if (!a) return;
  const slug = a.getAttribute('href').split('/')[1]; warmVideo(PLAY.find(x => x.slug === slug || x.aliases?.includes(slug)));
}, true);
function gameBackdrop() {
  const it = gameShown(), host = $('#glorb');
  if (it && host) {
    /* Footage when the game has some (a silent loop, AV1 where the browser can play it and
       H.264 where it cannot, its first frame as the poster), its wide art when it does not. Either
       fills the 3:2 stage; a blurred, dimmed copy sits behind in case anything ever does not. */
    if (!gameBg) {
      gameBg = document.createElement('div'); gameBg.className = 'game-bg';
      gameBg.innerHTML = '<i class="fill"></i>'; host.appendChild(gameBg);
    }
    const key = it.video ? 'v:' + reelOf(it).join(',') : 'i:' + gameArt(it);
    if (gameBg.dataset.key !== key) {
      gameBg.dataset.key = key; gameBg.classList.remove('on');
      gameBg.querySelectorAll('video, img').forEach(e => e.remove());
      const still = it.video ? `site/video/${reelOf(it)[0]}.jpg` : `site/shots/${gameArt(it)}.webp`;
      const show = () => { gameBg.querySelector('.fill').style.backgroundImage = `url("${still}")`; gameBg.classList.add('on'); };
      if (it.video) {
        /* THE REEL: two players stacked. One plays while the next clip loads paused on its first
           frame underneath; when the clip ends, the other starts and THEN they swap -- a hard cut,
           with the outgoing clip held on its last frame until the incoming one is really moving,
           so there is never a gap or a black frame. Then the hidden one loads the clip after. */
        const reel = reelOf(it), mk = () => {
          const v = document.createElement('video');
          Object.assign(v, { muted: true, playsInline: true, preload: 'auto', loop: reel.length === 1 });
          v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); gameBg.appendChild(v); return v;
        };
        const A = mk(), B = mk(); A.poster = still; B.classList.add('off');
        const live = () => gameBg.dataset.key === key;
        const load = (v, n) => warmClip(reel[n % reel.length]).then(src => { if (live() && src) { v.src = src; v.load(); } });
        let i = 0, cur = A, next = B;
        load(A, 0).then(() => live() && A.play().catch(() => {}));
        if (reel.length > 1) {
          load(B, 1);
          const cut = () => {
            if (!live()) return;
            next.currentTime = 0;
            next.play().then(() => {
              next.classList.remove('off'); cur.classList.add('off');
              [cur, next] = [next, cur]; i++;
              load(next, i + 1);
            }).catch(() => {});
          };
          A.addEventListener('ended', cut); B.addEventListener('ended', cut);
        }
        show();
      } else {
        const im = new Image(); im.alt = ''; im.onload = show; im.src = still; gameBg.appendChild(im);
      }
    } else gameBg.classList.add('on');
    gameBg.querySelector('video:not(.off)')?.play?.().catch(() => {});
  } else { gameBg?.classList.remove('on'); gameBg?.querySelectorAll('video').forEach(v => v.pause()); }
  withColin(c => c.lookBack?.(!!it));
  return !!it;
}
function backdrop(key) {
  key = key || 'home';
  if (gameBackdrop()) { document.body.classList.remove('station', 'station-stage'); WEAVE?.visible(false); LINEUP?.visible(false); RAIN?.visible(false); return; }
  const own = OWN_BACKDROP[key], ride = carHere(), stage = document.body.classList.contains('stage-page');
  WEAVE?.set(key);
  WEAVE?.visible(!own && !ride);
  if (!LINEUP && !lineupLoading && GLORB.ready)
    lineupLoading = import('./train.js?v=663f8c91').then(m => {
      LINEUP = m.createTrain($('#glorb'), ABOARD, { colin: null, onCar: def => { sheetFor(def.key); air(); }, onPick: (slug, more) => {
        if (more) { const el = document.createElement('a'); el.href = 'characters/' + slug; el.dataset.link = ''; document.body.appendChild(el); el.click(); el.remove(); return; }
        CHARPICK.want = slug; CHARPICK.show?.(slug); } });
      LINEUP.dots = () => GLORB.api; if (DARK.on) { LINEUP.lights(false); setTimeout(() => { if (!DARK.lit) LINEUP.gen(true); }, 900); LINEUP.deep(Math.max(0, Math.ceil(innerHeight - innerHeight * .7 + 4))); } backdrop(current()); if (DARK.lit) LINEUP.lights(true); if (DARK.on) setTimeout(() => document.getElementById('intro')?.classList.add('seen'), 350); setTimeout(() => LINEUP.warm(), 2500); });
  if (LINEUP) {
    const here = !own;
    if (ride) { const from = LINEUP.home; if (!LINEUP._S.on && !from) LINEUP.toKey(ride, true); else if (from || (route()[1] && !CARS_OF[LINEUP.key]?.includes(gameOf(route()[1])?.slug))) LINEUP.toKey(ride); }
    else LINEUP.atHome(true);
    LINEUP.visible(here); document.body.classList.toggle('station', here && !ride && !stage); document.body.classList.toggle('station-stage', here && stage); air();
    if (ride && CHARPICK.want) LINEUP.focus(CHARPICK.want);
  }
  if (own === 'rain' && !RAIN && !rainLoading && GLORB.ready)
    rainLoading = import('./coderain.js?v=6dd99a53').then(m => { RAIN = m.createCodeRain($('#glorb'), () => GLORB.api); backdrop(current()); });
  RAIN?.visible(own === 'rain');
}
const current = () => route()[0] || (route().length ? latched : pressed) || 'home';   // only called after boot
const GLORB_DOT = 0.65;
const glorbTheme = () => document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
if (GLORB_ON) document.body.classList.add('has-glorb');
const glorbReady = GLORB_ON ? import('./glorb/engine.js?v=985a6077').then(m => {
  const api = m.createGlorb({ host: $('#glorb'), theme: glorbTheme(), bg: css('--bg') });
  // his dots at 65% of his own app's size: here he is a smaller thing on a busier page
  api.cfg.dot *= GLORB_DOT;
  Object.assign(GLORB, { api, ready: true, send: msg => api.post(msg) });
  queueMicrotask(() => glorbPalette());   // his colours for whichever page he wakes up on
  // THE BACKDROP IS A SWITCH: the sound-reactive mandala (default) or the woven bands. `?bg=weave`
  // (remembered) brings the weave back, `?bg=mandala` the mandala.
  const bgQ = new URLSearchParams(location.search).get('bg');
  try { if (bgQ) localStorage.setItem('cw.bg', bgQ); } catch {}
  const BG = bgQ || (() => { try { return localStorage.getItem('cw.bg'); } catch { return null; } })() || 'mandala';
  (BG === 'weave' ? import('./weave.js?v=1b0b18ce').then(w => w.createWeave($('#glorb'), () => GLORB.api))
    : import('./mandala.js?v=0beba606').then(m => { const md = m.createMandala($('#glorb'), () => GLORB.api); vizHook(md, m.clock); return md; })).then(w => {
    WEAVE = w;   // Glorb's particles carve it, whichever it is
    WEAVE.theme(glorbTheme() === 'dark');
    onAccent(a => WEAVE.accent(a));          // its yarns are dyed in the site's accent
    backdrop(current());
  }).catch(err => console.warn('backdrop', err));
  new MutationObserver(() => { api.post({ glorb: 'theme', theme: glorbTheme(), bg: css('--bg') }); WEAVE?.theme(glorbTheme() === 'dark'); glorbPalette(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return api;
}).catch(err => { console.warn('glorb unavailable', err); return null; }) : Promise.resolve(null);

/* THE HEAD OF THE HOME PAGE: Glorb and the strip under him, as one unit.
   - Pressing a key keeps them where they are and scrolls the shelves BENEATH
     them to that section, while Glorb forms that section's shape in its colour.
   - Scrolling yourself slides the unit up and away with the page (the strip's
     top edge is a floor in Glorb's physics, so the strip shoves him up and off
     as it goes), and scrolling back brings it back down.
   `anchor` is the scroll position the unit is sitting at: a key sets it, and
   scrolling above it lowers it, so it always reappears on the way back up. */
const HEAD = { anchor: 0, auto: 0, target: 0, sk: 1 };
/* The home hero's Colin: a box over the stage, sized every frame so his feet are on the
   floor (the middle of the strip's top face) and his head is on Glorb's centre. His
   canvas frames him with his soles 9.7% up from its bottom and his head about 84.6% up,
   so the box is (floor - head) / 0.749 tall and hangs that far below his feet. */
let SEAT = null;
const HOMESTAGE = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'home-stage' }));
/* The page's CSS sizes everything in svh (the screen WITH the browser bar showing)
   and innerHeight is the screen as it is right now -- on a phone those differ by
   the height of the URL bar, and mixing them put the strip below where the CSS
   left room for it (it slid over the first shelf) and clipped Glorb short of the
   strip. So the head measures svh itself, off a probe the CSS sizes. */
const svhProbe = document.body.appendChild(Object.assign(document.createElement('div'),
  { style: 'position:fixed;left:0;top:0;width:0;height:100svh;visibility:hidden;pointer-events:none' }));
const svh = () => svhProbe.offsetHeight || innerHeight;
/* Where the orb's centre sits in the stage, as a fraction of its height -- and his head sits on
   it, with his feet on the ground, so this one number is also how big he is: higher centre, taller
   Colin. 0.5 was the middle; 0.4 makes him about a fifth bigger. */
const HEAD_AT = 0.36;
const headRest = () => innerWidth > svh() ? Math.min(innerWidth * 2 / 3, svh() * 0.76) : svh() * 0.70;   // as --band in the CSS: tall on a phone, a 3:2 band on a wide screen
const deckH = () => $('#deck')?.offsetHeight || 58;
function headOffset() {
  if (HEAD.auto) return 0;
  return Math.max(0, Math.min(headRest() + deckH() + 40, scrollY - HEAD.anchor));
}
addEventListener('scroll', () => {
  if (route().length) return;
  if (HEAD.auto) {                                         // a key's scroll: done when it arrives
    if (Math.abs(scrollY - HEAD.target) < 2 || performance.now() > HEAD.auto) HEAD.auto = 0;
    return;
  }
  if (scrollY < HEAD.anchor) HEAD.anchor = Math.max(0, scrollY);
}, { passive: true });
(function headFrame() {
  requestAnimationFrame(headFrame);
  // a key pressed before Glorb was ready asked for the line-up and got nothing: ask again until it comes
  const home = !route().length, deckEl = $('#deck');
  document.body.classList.toggle('home-head', home && GLORB_ON);
  if (!deckEl) return;
  let top;
  if (home) { top = headRest() - headOffset(); deckEl.style.top = top + 'px'; }
  else { deckEl.style.top = ''; top = deckEl.getBoundingClientRect().top; }
  deckEl.style.setProperty('--stage', Math.max(0, top) + 'px');   // how tall the box above the strip is
  if (gameBg) gameBg.style.height = Math.max(0, top) + 'px';   // a game's screen fills exactly the space above the strip
  const g = $('#glorb'); if (g) g.style.clipPath = `inset(0 0 ${Math.max(0, g.clientHeight - top)}px 0)`;
  const api = GLORB.api; if (!api) return;
  // he rests in the middle of whatever space is above the strip when the page is at the top
  // on a stage page he is the backdrop: bigger, and centred behind Colin's chest and head
  const stage = document.body.classList.contains('stage-page');
  HEAD.sk += ((stage ? 2.8 : 1) - HEAD.sk) * 0.08; api.setScale(HEAD.sk);
  const R = api.centre.scale * 0.34, room = home ? headRest() : stage ? top * 1.05 : top;   // (stage: centred on his face and shoulders)
  api.setFloor(LINEUP?.home && LINEUP._S.on ? 1e9 : top - 1);   // (on the platform the ground is the station's own: train-ring.js)
  // as the strip rises it catches him low, so his underside visibly flattens on it before he goes
  api.setCentreY(Math.min(room * HEAD_AT, top - R * 0.5));
  {
    // sized off the page AT REST, so scrolling only moves him: resizing his canvas every frame
    // as the hero shrank cleared it (the flashing) and shrank him with it
    const lg = parseFloat(css('--ledge')) || 26, station = document.body.classList.contains('station'), rest = home ? headRest() : Math.max(120, deckEl.offsetTop || headRest()), floor = rest - (station ? (home ? Math.min(132, rest * 0.225) : Math.min(46, rest * 0.12)) : lg * 0.5);
    const H = Math.round(Math.max(80, (floor - rest * HEAD_AT) / 0.749)), y = Math.round(floor + 0.0968 * H - H);
    if (HOMESTAGE._h !== H || HOMESTAGE._y !== y) { HOMESTAGE._y = y; HOMESTAGE._h = H; HOMESTAGE.style.height = H + 'px'; HOMESTAGE.style.top = y + 'px'; }
    // where he stands: the hero spot (riding the scroll), or the line-up's seat for him, eased
    // between the two so stepping into the line is a move and not a cut
    const foot0 = y + H * 0.9032, px0 = H / 1.24, hx = innerWidth / 2;
    // on home, once you press a key he WALKS over and stands above it -- and follows it if the
    // row of keys is scrolled sideways; nothing pressed (or back at the top), centre stage
    let gx = hx;
    const on = home ? pressed : sectionOf(route()[0]) ? route()[0] : null;   // the key that is down
    // except Characters: there his seat is the middle of the line-up, so walking to the key first
    // only to be pulled back to the centre reads as a teleport -- he just waits where he is
    if (!SEAT && on && on !== 'characters' && on !== 'play') {
      const kb = deck.querySelector(`.key[data-key="${on}"]`)?.getBoundingClientRect();
      if (kb?.width) gx = Math.max(48, Math.min(innerWidth - 48, kb.left + kb.width / 2));
    }
    const want = SEAT ? { x: SEAT.cx, f: SEAT.foot, k: SEAT.px / px0, lit: SEAT.lit } : { x: gx, f: foot0 + (top - rest), k: 1, lit: 1 };
    const P = HOMESTAGE._p ||= { ...want };
    const now = performance.now(), dt = Math.min(0.05, (now - (HOMESTAGE._t || now)) / 1000); HOMESTAGE._t = now;
    const e = SEAT && HOMESTAGE._seat ? 1 : 0.14;   // in the line he IS the seat; between modes, eased
    for (const n of ['f', 'k', 'lit']) P[n] += (want[n] - P[n]) * e;
    /* HE HAS WEIGHT. On the homepage his feet are not glued to the stage: every frame he falls
       freely, and if that would put him below the stage he stands on it, moving with it. So a
       stage that drops away faster than gravity (a hard scroll down) leaves him in the air for a
       moment, and one that carries him up and stops (a flick up) throws him -- he flies on and
       comes down onto it. Gravity is a cartoon's (2.5x, scaled to his size) and the throw is
       capped, so a big fling is a good hop and never a trip off the screen. */
    if (home && !SEAT) {
      /* In the STAGE's frame: h is how high he is above it, w how fast he is going up. The stage
         speeding up or slowing down shoves him the other way (inertia), exaggerated by K so an
         ordinary phone fling -- which coasts and slows gently, never stopping dead -- is enough
         to throw him; gravity brings him back. A phone's momentum scroll slows at about 2x its
         speed per second, so at K 2.5 a quick fling lifts him and a slow drag never does. */
      const A = HOMESTAGE._air ||= { gy: want.f, gv: 0, ga: 0, h: 0, w: 0, air: 0 };
      const G = 1.4 * 9.8 * (px0 / 1.85), K = 3.4;   // a moon-ish gravity, and the inertia scaled with it so the same fling still throws him
      A.cool = Math.max(0, (A.cool || 0) - dt);
      if (dt > 0 && dt < 0.1) {
        const gv = -(want.f - A.gy) / dt;                       // the stage's speed UP the screen, px/s
        const ga = (gv - A.gv) / dt; A.gv = gv; A.gy = want.f;
        A.ga += (ga - A.ga) * (1 - Math.exp(-dt / 0.05));        // smoothed: a scroll's frames are lumpy
        const lift = (A.air < 0.6 && !A.cool ? -K * A.ga : 0) - G;   // (no lift for a beat after a landing: the stage is often still slowing, and it bounced him back into the air pose)           // net upward push on him, in the stage's frame (a throw, then he falls -- the coast cannot hold him up)
        if (A.h > 0 || lift > 0) {
          A.w = Math.min(G * 0.45, A.w + lift * dt); A.h += A.w * dt; if (A.h > px0 * 0.8) { A.h = px0 * 0.8; A.w = Math.min(0, A.w); } A.air += dt;
          if (A.h <= 0) {
            if (A.air > 0.3 || -A.w > G * 0.18) colin?.heroAir?.('roll'); else colin?.heroAir?.(null);   // a real landing: he rolls out of it
            A.h = 0; A.w = 0; A.air = 0; A.cool = 0.8;
          } else if (A.h > 14 && A.air > 0.08) colin?.heroAir?.(A.w > 0 ? 'up' : 'down');
        }
      } else { A.gy = want.f; A.gv = 0; A.ga = 0; A.h = 0; A.w = 0; A.air = 0; }
      P.f = want.f - A.h;
    } else if (HOMESTAGE._air) { HOMESTAGE._air = null; colin?.heroAir?.(null); }
    let walk = SEAT?.dir || 0;
    const hold = colin?.turning;   // he turns on the spot first (his stepping turn), then sets off
    if (hold) { if (!SEAT) { const d = want.x - P.x; walk = Math.abs(d) > 2 ? Math.sign(d) : 0; } }
    else if (SEAT) P.x += (want.x - P.x) * e;
    else {   // a walk, at a walking pace for a man his size on screen -- not a slide
      const d = want.x - P.x, v = 1.5 * (px0 * P.k / 1.85);
      if (Math.abs(d) > 2) { walk = Math.sign(d); P.x += walk * Math.min(Math.abs(d), v * dt); } else P.x = want.x;
    }
    HOMESTAGE._seat = !!SEAT && Math.abs(P.k - want.k) < 0.01 && Math.abs(P.x - want.x) < 1;
    HOMESTAGE.style.transform = `translate(${(P.x - hx).toFixed(1)}px,${(P.f - foot0).toFixed(1)}px) scale(${P.k.toFixed(4)})`;
    if (stage) { const c = document.querySelector('#mini.hero .mini-body canvas')?.getBoundingClientRect(); if (c?.height) LINEUP?.colinAt?.(c.left + c.width / 2, c.bottom - c.height * 0.0968 - deckEl.getBoundingClientRect().top + deckEl.offsetTop, c.height / 1.24); }
    else LINEUP?.colinAt?.(P.x, want.f - top + rest, px0);   // (the lens on the platform is set by where he stands)
    HOMESTAGE.style.filter = P.lit < 0.995 ? `brightness(${P.lit.toFixed(3)})` : '';
    colin?.heroWalk?.(walk);
    HOMESTAGE.style.visibility = top < 0 ? 'hidden' : '';   // the strip has gone off the top, and the stage with it
  }
  api.pause(top < -R * 1.5 || document.body.classList.contains('train-on'));
  WEAVE?.pause(top < 0); RAIN?.pause(top < 0);
  // they stand in the middle of the strip's top face, not on its front edge
  { const lg = parseFloat(css('--ledge')) || 26; LINEUP?.ground(top - lg * 0.5, lg * 0.5); } LINEUP?.pause(top < 0);
  // the main band runs behind Glorb's resting centre (not his live one, so a squash does not drag the cloth)
  WEAVE?.anchor(room * HEAD_AT);
})();

/* A NEW GLORB FOR EVERY PRESS. The particles are thrown out from his middle,
   and while they fly his own settings -- the same ones his tune panel moves --
   ease to a new variation: the ring's shape (a soft blend of his circle toward
   one of his polygons or his star), how wide the cloud is, how big his core,
   where the dark gap falls, and a turn of the colour wheel. His own physics
   brings them home, so he bounces back into the new look rather than snapping.
   Kept subtle on purpose: still him, a different mood. */
const GVAR = { from: null, to: null, t: 1, last: -1 };
const LOOKS = [
  { shape: 0, bloom: 0.34, split: 0.44, coreR: 0.34, radius: 0.26, hue: 0 },     // himself
  { shape: 0.3, bloom: 0.42, split: 0.40, coreR: 0.30, radius: 0.27, hue: 40 },
  { shape: 4.15, bloom: 0.28, split: 0.47, coreR: 0.38, radius: 0.25, hue: -45 },
  { shape: 5.3, bloom: 0.36, split: 0.42, coreR: 0.28, radius: 0.26, hue: 110 },
  { shape: 6.25, bloom: 0.30, split: 0.46, coreR: 0.36, radius: 0.265, hue: -110 },
  { shape: 0.15, bloom: 0.46, split: 0.38, coreR: 0.40, radius: 0.24, hue: 170 },
  { shape: 3.8, bloom: 0.32, split: 0.45, coreR: 0.32, radius: 0.27, hue: 75 },
];
const hueHex = (hex, deg) => {       // rotate a hex colour round the wheel, keeping its lightness
  let [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0; const sat = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = ((h * 60 + deg) % 360 + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * sat, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2;
  [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return '#' + [r, g, b].map(v => Math.round((v + m) * 255).toString(16).padStart(2, '0')).join('');
};
function glorbShift() {
  const api = GLORB.api; if (!api) return;
  // a burst: every particle thrown outward from his middle, a little differently
  const { px, py, vx, vy } = api.field, { x: cx, y: cy } = api.centre;
  for (let i = 0; i < api.n; i++) {
    const dx = px[i] - cx, dy = py[i] - cy, d = Math.hypot(dx, dy) || 1, k = 3 + Math.random() * 5;
    vx[i] += dx / d * k + (Math.random() - 0.5) * 2; vy[i] += dy / d * k + (Math.random() - 0.5) * 2;
  }
  let pick; do { pick = (Math.random() * LOOKS.length) | 0; } while (pick === GVAR.last && LOOKS.length > 1);
  GVAR.last = pick;
  const c = api.cfg;
  GVAR.from = { shape: c.shape, bloom: c.bloom, split: c.split, coreR: c.coreR, radius: c.radius, hue: GVAR.to ? GVAR.to.hue : 0 };
  GVAR.to = LOOKS[pick]; GVAR.t = 0;
}
(function glorbVary() {
  requestAnimationFrame(glorbVary);
  const api = GLORB.api; if (!api || GVAR.t >= 1) return;
  GVAR.t = Math.min(1, GVAR.t + 1 / 90);
  const e = 1 - Math.pow(1 - GVAR.t, 3), f = GVAR.from, t = GVAR.to, c = api.cfg;
  for (const k of ['shape', 'bloom', 'split', 'coreR', 'radius']) c[k] = f[k] + (t[k] - f[k]) * e;
  const hue = f.hue + (t.hue - f.hue) * e;
  glorbPalette(hue);
})();
/* His colours. On the dark page they are the neon he was drawn in; on cream that much saturation
   shouts, so light mode gets a softer violet and a sage -- still clearly his two colours, quieter. */
function glorbPalette(hue = GVAR.to ? GVAR.to.hue : 0) {
  const api = GLORB.api; if (!api) return;
  const light = glorbTheme() === 'light';
  // the light of this place: old white paint, and the lamps. A press leans them a little, never into neon
  const lean = hue * 0.12; api.post({ glorb: 'palette', rim: hueHex('#9c9684', lean), core: hueHex('#f0a24a', lean) });
}

// ---- the deck ---------------------------------------------------------------
// The site's navigation is a row of push keys on a bar at the foot of the page,
// like the transport keys on an old cassette deck: press one and it goes down
// and STAYS down (latched) while the one that was down pops back up. On the
// home page the key for whichever shelf you are looking at latches by itself as
// you scroll. Colin lives on top of this bar.
const deck = $('.deck-keys');
// The key names are Colin's lettering, used as a STENCIL: the word is a white-on-clear
// image, applied as a mask, so the key paints it -- quiet by default, lit in the accent
// when it is the section you are on, right in either theme. `ar` is each word's width
// over its height as cut from his strip, so every word keeps the same letter size.
/* THE SECTION'S NAME, IN THE ORB: its own key lettering in the logo's violet-to-green, set in the
   middle of Glorb a little above Colin's head -- and it is SOLID to him: the lettering is drawn into
   a soft mask (1 inside the letters, fading to 0 just outside) that the engine pushes his particles
   out of, so the orb flows round the word the way the intro's dots flowed round Colin. Home has
   none (the stage is Colin's); the About page has its own stage. */
function secTitle(sec) {
  const host = $('#glorb'); if (!host) return;
  let el = secTitle.el; if (!el) { el = secTitle.el = document.createElement('div'); el.className = 'sec-title'; host.appendChild(el); }
  // a detail page (one game, one character...) has its own title down the page, so the orb stays
  // clear there; About is the reverse -- its front page is Colin's, its sub-pages get a title
  const sub = route()[1], s = sec && sectionOf(sec) && (sec === 'about' ? sub : !sub) ? sectionOf(sec) : null;
  if (!s) { el.classList.remove('on'); el.dataset.k = ''; secTitle.mask = null; GLORB.api?.setMask?.(null); return; }
  if (el.dataset.k === s.key) { el.classList.add('on'); return; }
  el.dataset.k = s.key; el.classList.remove('on'); el.setAttribute('aria-label', s.label);
  const src = KEYART[s.key] ? new URL(`site/keys/${s.key}.webp`, document.baseURI).href : null;
  el.style.setProperty('--ar', KEYART[s.key] || 3);
  el.innerHTML = src ? `<i style="--art:url(${src})"></i>` : `<b>${esc(s.label)}</b>`;
  secTitle.mask = null; secTitle.img = null;
  if (src) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => { if (el.dataset.k === s.key) { secTitle.img = im; secTitle.mw = 0; } }; im.src = src; }
  void el.offsetWidth; el.classList.add('on');
}
// every frame: sit the lettering on the orb, and keep his collider under it
(function secTitleFrame() {
  requestAnimationFrame(secTitleFrame);
  const el = secTitle.el, api = GLORB.api; if (!el || !api || !el.dataset.k) return;
  const c = api.centre, sc = c.scale || 300, w = Math.round(Math.min(innerWidth * 0.7, sc * 0.46)), h = Math.round(w / (+el.style.getPropertyValue('--ar') || 3));
  const x = Math.round(c.x - w / 2), y = Math.round(c.y - sc * 0.125 - h / 2);
  Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  const im = secTitle.img; if (!im || !api.setMask) return;
  // the mask, rebuilt only when the lettering changes size: a quarter-resolution copy of the letters
  // with a margin, blurred twice so it has a slope to push along
  // TWO FIELDS: `d` is the wall -- the letters grown by a border of BORDER cells, so the field
  // banks a little way off the ink rather than against it -- and `f` is a much wider halo past
  // that wall, where the engine only nudges and jitters, so what settles round the word shimmers.
  const Q = 3, pad = 14, BORDER = 2;
  if (secTitle.mw !== w) {
    secTitle.mw = w;
    const mw = Math.ceil(w / Q) + pad * 2, mh = Math.ceil(h / Q) + pad * 2, N = mw * mh;
    const cv = document.createElement('canvas'); cv.width = mw; cv.height = mh;
    const g = cv.getContext('2d'); g.drawImage(im, pad, pad, mw - pad * 2, mh - pad * 2);
    let px; try { px = g.getImageData(0, 0, mw, mh).data; } catch { return; }
    const b = new Float32Array(N);
    for (let k = 0; k < N; k++) b[k] = px[k * 4 + 3] / 255 > 0.3 ? 1 : 0;
    const d = new Float32Array(N), t = new Float32Array(N);
    for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
      let m = 0;
      for (let q = -BORDER; q <= BORDER && !m; q++) for (let k = -BORDER; k <= BORDER; k++) {
        if (k * k + q * q > BORDER * BORDER + 1) continue;
        const ii = i + k, jj = j + q; if (ii >= 0 && ii < mw && jj >= 0 && jj < mh && b[jj * mw + ii]) { m = 1; break; }
      }
      d[j * mw + i] = m;
    }
    const blur = (a, o, r) => {
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { let s2 = 0, n = 0; for (let k = -r; k <= r; k++) { const ii = i + k; if (ii >= 0 && ii < mw) { s2 += a[j * mw + ii]; n++; } } o[j * mw + i] = s2 / n; }
      for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) { let s2 = 0, n = 0; for (let k = -r; k <= r; k++) { const jj = j + k; if (jj >= 0 && jj < mh) { s2 += o[jj * mw + i]; n++; } } a[j * mw + i] = s2 / n; }
    };
    const f = Float32Array.from(d);
    blur(d, t, 2); blur(d, t, 2);
    for (let k = 0; k < N; k++) d[k] = Math.min(1, d[k] * 1.8);
    blur(f, t, 5); blur(f, t, 5); blur(f, t, 4);
    for (let k = 0; k < N; k++) f[k] = Math.min(1, f[k] * 2.4);
    secTitle.mask = { d, f, w: mw, h: mh, s: Q, pad };
  }
  const M = secTitle.mask; if (M) api.setMask({ d: M.d, f: M.f, w: M.w, h: M.h, s: M.s, x: x - M.pad * M.s, y: y - M.pad * M.s });
})();
deck.innerHTML = SECTIONS.filter(s => s.key !== 'characters').map(s => KEYART[s.key]
  ? `<a class="key art" href="${s.key}" data-key="${s.key}" aria-label="${esc(s.label)}"><span class="gw"><i class="glyph" style="--art:url(${new URL(`site/keys/${s.key}.webp`, document.baseURI).href});--ar:${KEYART[s.key]}"></i></span></a>`
  : `<a class="key" href="${s.key}" data-key="${s.key}"><b>${esc(s.label)}</b></a>`).join('');
let latched = null;
let pressed = null;   // at home the backdrop follows a key you PRESS, never the scroll -- a nudge
                      // of the page swapping the pattern behind the hero read as a glitch
function latch(key, show = true, press = false) {
  if (press) pressed = key; else if (!key && scrollY < 40 && performance.now() > deckHold) pressed = null;   // really back at the top: the hero's own
  if (key === latched && !press) return;
  latched = key;
  if (!route().length) backdrop(pressed || 'home');
  if (!route().length) secTitle(pressed);   // at home a key scrolls to its shelf rather than opening a page, so the title follows the PRESS
  deck.querySelectorAll('.key').forEach(k => k.classList.toggle('in', k.dataset.key === key));
  const k = key && deck.querySelector(`.key[data-key="${key}"]`);
  if (k && show) { const r = k.getBoundingClientRect(), d = deck.getBoundingClientRect();
    if (r.left < d.left + 20 || r.right > d.right - 20) deck.scrollBy({ left: r.left - d.left - d.width / 2 + r.width / 2, behavior: 'smooth' }); }
}
deck.addEventListener('pointerdown', e => { const k = e.target.closest('.key'); if (k) k.classList.add('down'); });
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => deck.addEventListener(ev, () => deck.querySelectorAll('.key.down').forEach(k => k.classList.remove('down'))));
deck.addEventListener('click', e => {
  const a = e.target.closest('.key'); if (!a) return;
  e.preventDefault();
  const key = a.dataset.key, shelf = document.getElementById('shelf-' + key);
  latch(key, false, true);
  glorbShift();
  WEAVE?.kick(0, 0, 0.6);
  if (!route().length && shelf && key !== 'play') toShelf(shelf);
  else go(key);
});
// the head stays put; the shelves slide up beneath it to this one
function toShelf(shelf) {
  const target = Math.max(0, shelf.getBoundingClientRect().top + scrollY - headRest() - deckH() - 8);
  HEAD.anchor = target; HEAD.target = target; HEAD.auto = performance.now() + 1600;
  deckHold = performance.now() + 1600;
  scrollTo({ top: target, behavior: 'smooth' });
}
let deckHold = 0;
function deckSync() {
  const [sec] = route();
  if (sec) return latch(sec === 'characters' ? 'play' : sectionOf(sec) ? sec : null);
  if (performance.now() < deckHold) return;
  let key = null;
  if (scrollY > 40) {
    // whatever shelf is just under the strip, wherever the strip is right now
    const mid = Math.max(60, (parseFloat($('#deck')?.style.top) || 0) + deckH() + 60);
    for (const el of document.querySelectorAll('.shelf[id^="shelf-"]')) {
      const r = el.getBoundingClientRect(); if (r.top <= mid && r.bottom >= mid) { key = el.id.slice(6); break; }
    }
  }
  latch(key);
}
addEventListener('scroll', deckSync, { passive: true });

// ONE music player for the whole site: the ♪ key, the Audio page and the
// stage all share it, so whatever is playing is what the swarm dances to.
const music = {
  el: null, an: null, buf: null, ctx: null, i: SONGS.length - 1, subs: new Set(),
  init() {
    if (this.el) return;
    this.el = new Audio(); this.el.crossOrigin = 'anonymous'; this.el.preload = 'none';
    this.ctx = snd.ac || new (window.AudioContext || window.webkitAudioContext)();
    const src = this.ctx.createMediaElementSource(this.el);
    this.an = this.ctx.createAnalyser(); this.an.fftSize = 256; this.buf = new Uint8Array(this.an.frequencyBinCount);
    src.connect(this.an);
    // chosen by hand it is the song; under the platform it is the same song heard through the tunnel
    this.lp = this.ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.vol = this.ctx.createGain(); this.an.connect(this.lp); this.lp.connect(this.vol); this.vol.connect(snd.out || this.ctx.destination); this.tone();
    // Glorb reads the song through his own analysis, which is built for a 2048 FFT
    this.an2 = this.ctx.createAnalyser(); this.an2.fftSize = 2048; this.an2.smoothingTimeConstant = 0.5; src.connect(this.an2);
    this.f2 = new Uint8Array(1024); this.t2 = new Float32Array(2048);
    // the mandala's ear: Robits' own analyser settings, so live and baked read the same
    this.an3 = this.ctx.createAnalyser(); this.an3.fftSize = 256; this.an3.smoothingTimeConstant = 0.55; src.connect(this.an3);
    this.f3 = new Uint8Array(128);
    this.el.onended = () => this.play(this.i + 1);
    ['play', 'pause', 'timeupdate'].forEach(ev => this.el.addEventListener(ev, () => this.emit()));
  },
  tone() { if (!this.vol) return; const t = this.ctx.currentTime, quiet = this.bed; this.vol.gain.setTargetAtTime(quiet ? (this.low ? 0.03 : 0.17) : 1, t, 0.4); this.lp.frequency.setTargetAtTime(quiet ? 900 : 20000, t, 0.5); },
  async play(i = this.i, bed = false) {
    this.init(); this.bed = bed; this.tone(); if (!bed) { snd.toggle(true); snd.hush(true); } this.i = (i + SONGS.length) % SONGS.length;
    const src = new URL(SONGS[this.i].src, document.baseURI).href;
    // the mandala has been dancing to Yoga Pants silently since the page opened: start the real
    // song where the picture already is, so pressing the key turns the sound up on a dance in progress
    if (this.el.src !== src) {
      this.el.src = src;
      // (a seek before the file has loaded is silently dropped, so it waits for the metadata, and the
      // picture keeps its own time until then rather than being dragged back to 0)
      if (/Yoga_Pants/.test(src) && vizClock) { this.seeking = true;
        this.el.addEventListener('loadedmetadata', () => { this.el.currentTime = vizClock.t; this.seeking = false; }, { once: true }); }
    }
    await this.ctx.resume(); this.el.play().catch(() => {}); this.emit();
  },
  toggle() { if (!this.playing) this.play(); else { this.el.pause(); snd.hush(false); air(); } },
  get playing() { return !!this.el && !this.el.paused && !this.bed; },
  get going() { return !!this.el && !this.el.paused; },
  emit() { colin?.groove?.(this.playing); this.subs.forEach(f => f()); },
};
$('#sound').onclick = () => { snd.toggle(); snd.play('switch', .5); };
(window.cw ||= {}).snd = snd;
snd.watch(v => { $('#sound').setAttribute('aria-pressed', String(v)); $('#sound').textContent = v ? '♪' : '♪̸'; if (!v) music.el?.pause(); else if (snd.started) air(); });
/* WHAT IS PLAYING WHERE. On the platform the site's own song, far off down the tunnel; in a car that game's
   song; a track somebody picked themselves beats both until they stop it. */
function air() {
  if (!snd.started || !snd.on || music.playing) return;
  const car = LINEUP?._S.on && !LINEUP.home ? LINEUP.key : null; snd.theme(car || null); snd.live(true);
  if (car) { if (music.bed && music.going) { music.vol.gain.setTargetAtTime(0, music.ctx.currentTime, .35); clearTimeout(music.out); music.out = setTimeout(() => { if (music.bed && LINEUP?._S.on && !LINEUP.home) music.el.pause(); }, 1600); } }
  else { clearTimeout(music.out); if (!music.going) music.play(SONGS.length - 1, true); else { music.bed = true; music.tone(); } }
}
const begin = () => { if (snd.started) return; if (document.body.classList.contains('intro-dark') && !document.body.classList.contains('lit')) return; snd.started = true; setTimeout(air, 60); };
for (const ev of ['pointerup', 'keydown']) addEventListener(ev, begin, { passive: true });
document.addEventListener('visibilitychange', () => { if (!snd.started) return; if (document.hidden) { if (music.bed) music.el?.pause(); } else air(); });
withColin(c => c.watch?.(on => { snd.duck(on); music.low = on; music.tone(); }));   // talking to him at home, too
document.addEventListener('cw-talk', e => { snd.duck(e.detail); music.low = e.detail; music.tone(); });
let vizClock = null;
/* IS THE SONG ACTUALLY GOING? Trust what is heard, not the flag: a phone can leave `paused`
   false while the playhead has stopped (paused from the lock screen, an interruption...), and
   anything listening then reads silence. A playhead that has not moved for 0.4 s is stopped.
   The mandala and Glorb both ask this, so both fall back to their own dance together. */
function audible() {
  if (!music.going || music.seeking) return false;
  const now = performance.now(), ct = music.el.currentTime;
  if (ct !== audible.ct) { audible.ct = ct; audible.at = now; }
  return now - audible.at < 400;
}
function vizHook(md, clock) {
  vizClock = clock;
  md.drive(() => {
    if (!audible() || !music.an3) return null;
    if (/Yoga_Pants/.test(music.el.src)) clock.set(music.el.currentTime);   // stop it and the bake carries on from here
    music.an3.getByteFrequencyData(music.f3);
    let sum = 0; for (let i = 6; i < 30; i++) sum += music.f3[i];
    return sum > 24 ? sum : null;
  });
}
const sound = { get el() { return music.el; }, get an() { return music.an; }, get buf() { return music.buf; } };
let lvl = 0;
(function meter() {
  requestAnimationFrame(meter);
  // the real song to Glorb while he is on screen; he falls back to his ghost one when it stops
  // (on every page, not only home: the Audio page's whole point is that he is the visualiser)
  if (GLORB.ready && audible() && music.an2 && scrollY < innerHeight) {
    music.an2.getByteFrequencyData(music.f2); music.an2.getFloatTimeDomainData(music.t2);
    GLORB.send({ glorb: 'audio', f: music.f2, t: music.t2 });
  }
  if (!globe) return;
  let v = 0;
  if (sound.el && !sound.el.paused) {
    sound.an.getByteFrequencyData(sound.buf);
    for (let i = 0; i < 24; i++) v += sound.buf[i];
    v = Math.max(0, v / (24 * 255) - 0.25) * 1.6;
  }
  lvl += (v - lvl) * 0.25;
  globe.setLevel(lvl);
})();

// ---- About: adopt mini-Colin, orbit the web round his head -------------------
function mountAbout() {
  const hero = $('#about-hero'), slot = hero.querySelector('.about-slot');
  let dead = false;
  withColin(c => { if (!dead) c.adopt(slot); });
  // the button IS the conversation's on/off: Talk to me, and while he is talking, Stop
  const talk = hero.querySelector('.about-talk'); let unwatch = null;
  talk.onclick = () => withColin(c => { if (c.awake) c.sleep(); else c.wake(); });
  withColin(c => { if (!dead) unwatch = c.watch(on => { talk.textContent = on ? 'Stop' : 'Talk to me'; talk.classList.toggle('on', on); }); });
  /* the bubble rides beside his head: up and to his left (our right), its tail at his mouth,
     kept on screen. It waits until there is a head to sit by. */
  (function bubble() {
    if (dead || !talk.isConnected) return; requestAnimationFrame(bubble);
    const h = colin?.headScreen?.(); if (!h) return;
    const hr = hero.getBoundingClientRect(), bw = talk.offsetWidth, bh = talk.offsetHeight, s = h.h * 0.06;
    let x = h.x - hr.left + s * 0.9, y = h.y - hr.top - s * 1.6 - bh;
    x = Math.max(8, Math.min(hr.width - bw - 8, x)); y = Math.max(8, y);
    talk.style.left = x.toFixed(1) + 'px'; talk.style.top = y.toFixed(1) + 'px'; talk.style.visibility = 'visible';
  })();
  document.querySelectorAll('.listen').forEach(b => b.onclick = async () => {
    const w = WRITING.find(x => x.slug === b.dataset.slug);
    const { speakParts, hush } = await import('./speech.js?v=86e3fd1c');
    if (b.dataset.on) { hush(); b.textContent = '▶ Listen'; delete b.dataset.on; return; }
    const j = await fetch(w.reading).then(r => r.json()), base = new URL(w.reading, document.baseURI);
    b.dataset.on = 1; b.textContent = '❚❚ Stop';
    speakParts(j.parts.map(p => ({ ...p, src: new URL(p.audio, base).href })), { who: 'colin',
      onEnd: () => { b.textContent = '▶ Listen'; delete b.dataset.on; } });
  });
  mounted = { destroy() { dead = true; unwatch?.(); colin?.release(); } };
}

// ---- Audio: the shared player, bars, and the sound-effects pads ----------------
function mountAudio() {
  const view$ = s => view.querySelector(s);
  const btn = view$('.pb-play'), now = view$('.pb-now'), bar = view$('.pbar i'), cv = view$('.pb-bars'), g = cv.getContext('2d');
  const sync = () => {
    const t = SONGS[music.i];
    now.innerHTML = music.el ? `<b>${esc(t.title)}</b><span>${esc(t.from)}</span>` : '<b>Pick a track</b><span></span>';
    btn.textContent = music.playing ? '❚❚' : '▶';
    view.querySelectorAll('.tracks button').forEach(b => b.classList.toggle('on', +b.dataset.i === music.i && !!music.el));
    if (music.el?.duration) bar.style.width = (100 * music.el.currentTime / music.el.duration).toFixed(2) + '%';
  };
  music.subs.add(sync); sync();
  btn.onclick = () => music.toggle();
  view.querySelectorAll('.tracks button').forEach(b => b.onclick = () => (+b.dataset.i === music.i && music.playing ? music.el.pause() : music.play(+b.dataset.i)));
  let dead = false;
  (function draw() {
    if (dead || !cv.isConnected) return;
    requestAnimationFrame(draw);
    const w = cv.clientWidth * devicePixelRatio, h = cv.clientHeight * devicePixelRatio;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    g.clearRect(0, 0, w, h);
    const n = 48, acc = css('--accent');
    g.fillStyle = acc;
    for (let i = 0; i < n; i++) {
      let v = 0.04;
      if (music.playing) { music.an.getByteFrequencyData(music.buf); v = Math.max(0.04, music.buf[Math.floor(i * 1.6)] / 255); }
      const bw = w / n * 0.62, x = i * w / n, bh = v * h;
      g.fillRect(x, h - bh, bw, bh);
    }
  })();
  // pads
  fetch(SFX.index).then(r => r.json()).then(list => {
    const cats = ['All', ...new Set(list.map(x => x.cat))];
    const nice = s => s.replace(/gound/g, 'ground').replace(/\bamo\b/g, 'ammo').replace(/ sound$/i, '').replace(/^RPG/, 'RPG');
    let cur = 'All';
    const filters = view$('.sfx-filters'), grid = view$('.sfx-grid');
    const paint = () => {
      filters.innerHTML = cats.map(c => `<button class="pill ${c === cur ? 'hot' : ''}" data-c="${esc(c)}">${esc(c)}</button>`).join('');
      grid.innerHTML = list.filter(x => cur === 'All' || x.cat === cur).map(x => `<div class="pad"><button class="pad-play" data-f="${esc(x.file)}">
        <b>${esc(nice(x.name))}</b><span>${esc(x.cat)}</span></button>
        <a class="pad-dl" href="audio/sfx/${esc(x.file)}" download aria-label="Download ${esc(x.name)}">↓</a></div>`).join('');
    };
    paint();
    filters.onclick = e => { const b = e.target.closest('button'); if (b) { cur = b.dataset.c; paint(); } };
    grid.onclick = e => {
      const b = e.target.closest('.pad-play'); if (!b) return;
      const a = new Audio('audio/sfx/' + b.dataset.f); a.play().catch(() => {});
      b.parentElement.classList.remove('hit'); void b.offsetWidth; b.parentElement.classList.add('hit');
    };
  });
  mounted = { destroy() { dead = true; music.subs.delete(sync); } };
}

// ---- boot -----------------------------------------------------------------
render();
const q = new URLSearchParams(location.search);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let seen = false; try { seen = !!sessionStorage.getItem('cw.intro'); } catch {}
const wantIntro = !route().length && !q.has('nointro') && (q.has('intro') || (!seen && !reduced));

// The globe loads after the page is already usable, and a failure leaves the page working.
const globeReady = GLORB_ON ? Promise.resolve() : (USE_SWARM ? import('./stage-swarm.js?v=a1ea0ebe').then(m => m.createStage) : import('./globe.js?v=8a9c02ed').then(m => m.createGlobe)).then(make => {
  globe = make({ canvas: $('#globe'), labelLayer: $('#labels'), sections: SECTIONS });
  pushColors();
  const [sec] = route();
  globe.setMode(sec && sectionOf(sec) ? 'section' : 'home', sec || null);
  globe.pause?.(!sec && GLORB_ON);
}).catch(err => { console.warn('globe unavailable', err); document.body.classList.add('no-globe'); });

/* He waves once as the intro hands him to the homepage: walking toward you, at the moment his
   intro self crossfades into this one; walking across, as the intro lets go. (Not when he LOADS --
   that is while the intro still covers the page, and the wave was over before anyone saw it.) */
addEventListener('cw:handoff', () => { if (!route().length) withColin(c => c.wave?.()); });
/* THE ELEVATOR. Walking toward you, he comes out through the name in the MIDDLE of the screen,
   so for the intro the whole stage -- Glorb, the backdrop, his spot and everything below it -- is
   lowered (--lift) until his head lands on the name. When the page's own Colin has taken over
   (and waved), the stage rises to its place: a performer carried up on the platform. */
const LIFT = { y: 0 };
const setLift = y => { LIFT.y = y; document.documentElement.style.setProperty('--lift', y.toFixed(1) + 'px'); };
function rise(delay = 350, dur = 1700) {
  if (!LIFT.y || LIFT.rising) return; LIFT.rising = true;
  const y0 = LIFT.y, t0 = performance.now() + delay;
  (function step(now) {
    const u = Math.max(0, Math.min(1, (now - t0) / dur)), e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
    setLift(y0 * (1 - e));
    if (u < 1) requestAnimationFrame(step); else { setLift(0); document.documentElement.style.removeProperty('--lift'); }
  })(performance.now());
}
if (wantIntro) {
  DARK.on = true; document.body.classList.add('intro-dark'); LINEUP?.lights(false);
  const lit = () => { if (DARK.lit) return; DARK.lit = true; document.body.classList.add('lit'); LINEUP?.lights(true); snd.play('latch', .5, .8, 0, 0, .6); setTimeout(begin, 1500); };
  addEventListener('cw:walk', lit);
  addEventListener('cw:gather', () => { lit(); setTimeout(() => LINEUP?.ringOn(), 1500); });
  const t = setInterval(() => { if (document.getElementById('intro') || !DARK.lit) return; clearInterval(t); DARK.on = false; document.body.classList.remove('intro-dark'); setTimeout(() => LINEUP?.deep(0), 900); }, 100);
}
if (wantIntro && !/[?&]walk=side/.test(location.search)) {
  // his WHOLE BODY centred on the screen (head on Glorb's centre, feet on the strip): the middle of the two
  { const rest = headRest(), feet = rest - (parseFloat(css('--ledge')) || 26) * 0.5, top = rest * HEAD_AT - rest * 0.05;
    setLift(Math.max(0, innerHeight * 0.5 - (top + feet) / 2)); }
  addEventListener('cw:handoff', () => rise());
  addEventListener('scroll', () => { if (!document.getElementById('intro')) rise(0, 500); }, { passive: true });   // never strand him low
}
const intro = wantIntro
  ? import('./intro.js?v=9c3592ca').then(m => m.playIntro({ place: () => LINEUP, build: BUILD, role: SITE.role, bg: css('--bg'), glorb: () => { const a = GLORB.api; return a && { n: a.n, field: a.field, core: a.core, centre: a.centre, get drawn() { return LINEUP?.seen || a.drawn; } }; }, dotK: GLORB_DOT }))
      .catch(err => console.warn('intro', err))
      .finally(() => { const t = setInterval(() => { if (!document.getElementById('intro')) { clearInterval(t); setTimeout(() => rise(), 2500); } }, 400); })   // (if the handoff never comes, rise anyway, once the intro has gone)
  : Promise.resolve();

// Mini-Colin: 8 MB of him, so he arrives once everything else has settled.
const KNOWN = [
  `The person is looking at Colin Willow's portfolio website, not the kitchen. It has these sections: ${SECTIONS.map(s => `${s.label} (${s.blurb})`).join('; ')}.`,
  `Games: ${PLAY.filter(p => p.kind === 'Game').map(p => p.title).join(', ')}. Apps: ${PLAY.filter(p => p.kind !== 'Game').map(p => p.title).join(', ')}.`,
  `Characters for sale or download (coming to Gumroad): ${ASSETS.map(a => `${a.title} (${a.clips} animations, ${a.tris} triangles)`).join(', ')}. All are rigged, animated, draco-compressed and made for three.js games on phones.`,
  `Scripts: ${SCRIPTS.map(s => s.title).join(', ')}. Essays: ${WRITING.map(w => w.title).join(', ')}. Studios: SeaWillow (holding company and design studio), Majia (game studio), Unknown (clothing label).`,
  `When they ask to go somewhere on the site the page moves there by itself: answer in ONE short casual sentence and never describe, list or tour what is on the page. Never narrate the site unprompted. Every reply is at most two short sentences, spoken like conversation, with no lists.`,
].join(' ').slice(0, 2900);
const ITEMS = [
  ...PLAY.map(p => ({ title: p.title, path: 'play/' + p.slug })),
  ...ASSETS.map(a => ({ title: a.title, path: 'characters/' + a.slug })),
  ...SCRIPTS.map(s => ({ title: s.title, path: 'scripts/' + s.slug })),
  ...WRITING.map(w => ({ title: w.title, path: 'writing/' + w.slug })),
];
if (!q.has('nocolin')) intro.then(() => new Promise(r => setTimeout(r, 900))).then(() =>
  import('./colin.js?v=d0188d01').then(m => { colin = m.createMiniColin({ go, known: KNOWN, items: ITEMS, pageOf: () => '/' + route().join('/') }); colinWait.forEach(f => f(colin)); }))
  .catch(err => console.warn('mini colin unavailable', err));

// how fast it is running, in the corner: the average over the last half second
{ const f = Object.assign(document.createElement('div'), { id: 'fps' }); f.setAttribute('aria-hidden', 'true'); document.body.appendChild(f); let n = 0, t0 = performance.now(); const tick = t => { n++; if (t - t0 > 500) { f.textContent = Math.round(n * 1000 / (t - t0)); n = 0; t0 = t; } requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
