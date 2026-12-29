// Everything the site says lives here. The pages render from it, and (later)
// mini-Colin reads it too, so the two can never disagree about what is on the site.
//
// To add something: add an entry to the right list. `slug` becomes its URL
// (colinwillow.com/<section>/<slug>), so do not rename a slug once it has been
// linked from a video description.

// Your Gumroad profile, e.g. 'https://colinwillow.gumroad.com'. Empty = the
// buy/download buttons stay hidden rather than pointing nowhere.
export const GUMROAD = '';
/* SUPPORT. Everything here is free; this is the "if it helped you, buy me a coffee"
   link. Paste your page's address in `url` (Buy Me a Coffee, Ko-fi, GitHub Sponsors --
   any of them works) and the support card goes live on every page. Empty = the card
   says it is coming rather than linking nowhere. */
/* SOCIALS, for the support card and the footer. Paste a link and its button appears;
   empty ones stay hidden, so nothing ever links nowhere. */
export const SOCIALS = [
  { key: 'youtube',   label: 'Subscribe on YouTube', short: 'YouTube',   url: '' },
  { key: 'instagram', label: 'Follow on Instagram',  short: 'Instagram', url: '' },
  { key: 'tiktok',    label: 'Follow on TikTok',     short: 'TikTok',    url: '' },
  { key: 'github',    label: 'Star it on GitHub',    short: 'GitHub',    url: 'https://github.com/colinwillow' },
];
export const SUPPORT = { url: '', label: 'Buy me a coffee', note: 'Everything on this site is free: the games, the code, the models, the tutorials. If any of it was useful, here is how to help, free or otherwise. Anything helps.' };

export const GH = 'https://colinwillow.github.io/';

export const SITE = {
  name: 'Colin Willow',
  role: '3D Artist & Game Developer',
  tagline: 'Games, characters, tools and strange little worlds.',
  github: 'https://github.com/colinwillow',
};

// The globe's labels. `lat`/`lon` are where each sits on the sphere (degrees),
// `tier` sets how big it is: 1 = the main three, 2 = supporting, 3 = the rest.
export const SECTIONS = [
  { key: 'play',      label: 'Games',      tier: 1, lat:  18, lon:  -20, blurb: 'Games and web apps you can open right now.' },
  { key: 'motion',    label: 'Motion',    tier: 2, lat:   8, lon: -120, blurb: 'CGI loops, logo reveals, character tests.' },
  { key: 'workbench', label: 'Illustrations', tier: 3, lat: -55, lon:  -30, blurb: 'Illustration, logos, and everything made by hand.' },
  { key: 'characters', label: 'Characters', tier: 1, lat: -22, lon:   40, blurb: 'Rigged, animated characters built for web and mobile games.' },
  { key: 'assets',    label: 'Assets',    tier: 2, lat: -12, lon:   75, blurb: 'Buildings, props, texture packs and whole levels, optimised for three.js.' },
  { key: 'scripts',   label: 'Scripts',   tier: 1, lat:  38, lon:  100, blurb: 'Cinema 4D and pipeline scripts from the tutorials.' },
  { key: 'web',       label: 'Web',       tier: 2, lat: -40, lon:  150, blurb: 'Sites built for brands and friends.' },
  { key: 'studios',   label: 'Studios',   tier: 2, lat:  52, lon:  -70, blurb: 'SeaWillow, Majia and Unknown.' },
  { key: 'writing',   label: 'Thoughts',   tier: 2, lat:  30, lon:  165, blurb: 'Essays about art and making.' },
  { key: 'audio',     label: 'Audio',     tier: 2, lat: -30, lon:  -95, blurb: 'Game soundtracks, and free sound effects to download.' },
  { key: 'tutorials', label: 'Tutorials', tier: 1, lat:  45, lon:  130, blurb: 'How the games and characters are made, step by step. Free, with the files.' },
  { key: 'about',     label: 'Colin',     tier: 3, lat:  -8, lon: -170, blurb: 'Who made this.' },
];

// ORDER MATTERS: most developed first (Colin's ranking). status: 'live' | 'dev' (playable but in development) | 'soon'
export const PLAY = [
  { video: ['korajin-temple', 'korajin-campfire'], slug: 'korajin', icon: 'korajin', shot: 'korajin', gallery: ['korajin-key', 'korajin-campfire'], title: 'Korajin: Spiritkeeper', kind: 'Game', status: 'dev', thumb: 'korajin',
    url: GH + 'korajin/', tags: ['three.js', 'action', 'puzzles'],
    blurb: 'A samurai action game across floating sky temples. Every enemy has its own tactic, and every puzzle runs on a machine you can see: updrafts, water wheels, counterweights.' },
  { slug: 'cyanide', icon: 'cyanide', shot: 'cyanide', title: 'Cyanide', kind: 'Game', status: 'dev', thumb: 'cyanide',
    url: GH + 'jax/', tags: ['three.js', 'twin-stick', 'metroidvania'],
    blurb: 'Cyberpunk twin-stick rocket action: rockets, a pickaxe that mines the world, flip double jumps and dodge rolls, across little worlds with their own gravity.' },
  { video: 'goal-hogs', trailer: 'goal-hogs', slug: 'goal-hogs', icon: 'goal-hogs', shot: 'goal-hogs', gallery: ['goal-hogs-key'], title: 'Goal Hogs', kind: 'Game', status: 'dev', thumb: 'goal-hogs',
    url: GH + 'soccer/', tags: ['three.js', 'soccer', 'online'],
    blurb: 'Loud, rough street soccer for two thumbs, up to four a side, online or against bots. Bicycle kicks, wall runs, stadiums that crumble, and goals that throw everybody across the pitch.' },
  { video: 'robits', slug: 'robits', icon: 'robits', shot: 'robits', title: 'Robits Neon Blast', kind: 'Game', status: 'dev', thumb: 'robits',
    url: GH + 'robits/', tags: ['three.js', 'twin-stick'],
    blurb: 'Neon robot arena shooter with wall-crawling and crazy gravity. The first Majia title.' },
  { video: 'weirdport', slug: 'weirdport', icon: 'zap-n-clancy', aliases: ['melee', 'zap-n-clancy'], shot: 'zap-n-clancy-key', gallery: ['zap-n-clancy-key'],
    title: "Zap 'n Clancy", kind: 'Game', status: 'dev', thumb: 'weirdport',
    url: GH + 'weirdport/', tags: ['three.js', 'twin-stick', 'open city'],
    blurb: 'Zap and his alien dog Clancy loose in Weirdport, a toon Portland: blaster, hammer, a DNA gun that turns you into whoever you shoot, skateboarding and buildings that come apart.' },
  { video: 'plutopia', slug: 'plutopia', icon: 'plutopia', shot: 'plutopia', gallery: [], title: 'Plutopia', kind: 'Game', status: 'dev', thumb: 'plutopia',
    url: GH + 'plutopia/', tags: ['three.js', 'mobile'],
    blurb: 'A tiny painted planet with a toon alien, a flyable ship with articulated jets and landing gear, and a claw.' },
  { slug: 'shredworld', icon: 'shredworld', shot: 'shredworld', gallery: ['shredworld-key'], title: 'Shredworld', kind: 'Game', status: 'dev', thumb: 'shredworld',
    url: GH + 'city/', tags: ['three.js', 'mobile', 'open world'],
    blurb: 'Skate an open low-poly city. Board tricks, grinds, ladders, a jetpack, a blaster, the police, and a ship you can fly off a rooftop.' },
  { video: 'silent-night-shift', trailer: 'silent-night-shift', slug: 'silent-night-shift', icon: 'santa-slays', shot: 'santa-slays', gallery: ['santa-slays-key', 'santa-slays-town'], aliases: ['santa-slays'], title: 'Silent Night Shift', kind: 'Game', status: 'dev', thumb: 'santa-slays',
    url: GH + 'santa_sleighs/', tags: ['three.js', 'flying'],
    blurb: 'Santa hates Christmas, and nobody is better at it. A washed-up, milk-drinking Santa on the night shift: sleigh, minigun, buff reindeer, and a neighbourhood that does not survive him.' },
  { slug: 'rollergirl', icon: 'rollergirl-2', shot: 'rollergirl', title: 'Rollergirl', kind: 'Game', status: 'dev',
    url: GH + 'rollergirl/', tags: ['three.js', 'skate park'],
    blurb: 'Rollerblading in a procedural park: half pipes, a bowl, kickers and real transition physics.' },
  { slug: 'peggy', icon: 'peggy', shot: 'peggy', title: 'Peggy', kind: 'Game', status: 'dev', thumb: 'peggy',
    url: GH + 'peggy/', tags: ['three.js', 'adventure'],
    blurb: 'A cyclops-octopus pirate with a hook for a hand and a peg for a leg — and a game built around both.' },
  { slug: 'portland', icon: 'portland', shot: 'portland', title: 'Portland', kind: 'Game', status: 'dev',
    url: GH + 'portland/', tags: ['three.js', 'open data'],
    blurb: 'A walkable Portland built from open map data — streets, bridges, crowds, traffic and boats on the Willamette.' },
  { slug: 'colin', shot: 'colin', title: 'Talk to Colin', kind: 'App', status: 'dev',
    url: GH + 'colin/', tags: ['voice', 'AI'],
    blurb: 'A rigged mini-me in a baked kitchen. Push to talk and he answers in my voice, lip-synced.' },
  { slug: 'glorb', icon: 'glorb', shot: 'glorb', title: 'Glorb', kind: 'App', status: 'live', thumb: 'glorb',
    url: GH + 'glorp/', tags: ['audio', 'voice'],
    blurb: 'An audio-reactive particle orb you can talk to.' },
];

// Off the site until they are further along. Move one back into PLAY to show it again.
export const PARKED = [
  { slug: 'sky', shot: 'sky', title: 'Sky', kind: 'Game', status: 'dev',
    url: GH + 'sky/', tags: ['three.js', 'planets'],
    blurb: 'Procedural planets you can walk on and fly between, with a scattered-light sky.' },
  { slug: 'eye', icon: 'eye', title: 'Eye', kind: 'App', status: 'live', thumb: 'eye',
    url: GH + 'eye/', tags: ['camera', 'experiment'],
    blurb: 'Eye tracking off a phone\'s front camera. Calibrate, then paint with your eyes.' },
];

// Characters. Every number was read off the GLB itself (the viewer re-measures
// it live in the browser). `glb` is the preview file in models/assets/; `price`
// stays '' until decided; `gumroad` is the product link once it exists.
/* Characters (the section is CHARACTERS; the export keeps its old name). `h` is how tall
   each one stands in the line-up, in metres, so Clancy is a dog and the warrior looms. */
// 3D-PRINT STATUES. The preview is the print's own STL, welded and draco-compressed to a GLB
// (3 MB of STL -> ~120 KB). `char` names an ASSETS slug when the statue has a game version:
// that character's page then shows the print beside the rig.
export const PRINTS = [
  { slug: 'captain-spoodle', title: 'Captain Spoodle', glb: 'models/prints/captain_spoodle.glb',
    mm: [97, 100, 60], tris: 61784, char: null, blurb: 'Octopus pirate captain. Resin statue, about 10 cm tall.' },
];

export const ASSETS = [
  { slug: 'grumbo', h: 1.55, title: 'Grumbo', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_grumbo.glb', mb: 0.6,
    tris: 12438, joints: 137, clips: 123, prefer: ['idle_01'],
    notes: ['The hero: a samurai goblin', '123 clips in game: katana, ledges, climbing, swimming', 'Hand-painted skin'] },
  { slug: 'korajin-heroine', h: 1.7, title: 'Heroine', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_heroine.glb?v=2', anim: 'models/assets/donors/korajin_heroine_anims.glb', borrow: ['idle_relaxed', 'idle_01', 'walk_fwd', 'run_fwd', 'katana_idle', 'meditate'], mb: 0.4,
    tris: 10104, joints: 76, clips: 203, prefer: ['idle_relaxed', 'idle_01'],
    notes: ['The second hero, in an outfit to match his', '203 clips in game: bow, katana, cover, meditation'] },
  { slug: 'barkeep', h: 1.75, title: 'Barkeep', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_barkeep.glb', mb: 1.5,
    tris: 10902, joints: 112, clips: 7, prefer: ['idle'],
    notes: ['Runs the pub', 'Greets, talks, nods and tends the bar'] },
  { slug: 'toad-wanderer', h: 1.5, title: 'Toad Wanderer', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_toad_wanderer.glb', mb: 0.7,
    tris: 16285, joints: 56, clips: 121, prefer: ['idle_01'],
    notes: ['A wandering toad sage', 'Wears the full hero clip set'] },
  { slug: 'korajin-king', h: 1.75, title: 'The King', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_king.glb', mb: 0.6,
    tris: 8529, joints: 114, clips: 10, prefer: ['idle'],
    notes: ['Waves and bows', 'Staff and robes'] },
  { slug: 'pet-friend', h: 0.7, title: 'Pet Friend', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_petfriend.glb', mb: 0.6,
    tris: 10390, joints: 70, clips: 8, prefer: ['idle'],
    notes: ['A little companion that follows you', 'Cheers when you win'] },
  { slug: 'holy-creature', h: 1.0, title: 'Holy Creature', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_holy_creature.glb', mb: 0.7,
    tris: 9473, joints: 67, clips: 7, prefer: ['idle'],
    notes: ['A temple spirit', 'Sits and meditates'] },
  { slug: 'korajin-mammoth', h: 3.0, title: 'Mammoth', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_mammoth.glb', mb: 0.6,
    tris: 13224, joints: 51, clips: 75, prefer: ['Idle_1'],
    notes: ['75 clips in game: walks, runs, eats, swims, sleeps'] },
  { slug: 'korajin-snail', h: 0.8, title: 'Snail', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_snail.glb', mb: 0.3,
    tris: 6113, joints: 89, clips: 4, prefer: ['Idle'],
    notes: ['One of the island animals'] },
  { slug: 'korajin-ride', h: 1.8, title: 'The Ride', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_ride.glb', mb: 0.5,
    tris: 10389, joints: 94, clips: 6, prefer: ['Idle', 'Walk'],
    notes: ['A creature you can ride'] },
  { slug: 'sword-saint', h: 1.75, title: 'Sword Saint', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_samurai.glb', mb: 0.6,
    tris: 10821, joints: 38, clips: 123, prefer: ['katana_idle', 'idle_01'],
    notes: ['Sparring partner, then the exam', 'Answers everything you throw at him'] },
  { slug: 'jackal', h: 2.1, title: 'Jackal Guardian', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_jackal.glb', mb: 0.6,
    tris: 13300, joints: 38, clips: 121, prefer: ['idle_01'],
    notes: ['Temple mini-boss carved out of stone', 'Bait his pounce into a wall three times'] },
  { slug: 'stone-guardian', h: 2.5, title: 'Stone Guardian', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_guardian.glb', mb: 1.0,
    tris: 15804, joints: 22, clips: 15, prefer: ['idle'],
    notes: ['Two layers: break the stone, then cut the spirit inside', 'The first fight of the game'] },
  { slug: 'osari-bowman', h: 1.8, title: 'Osari Bowman', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_bowman.glb', mb: 0.7,
    tris: 11210, joints: 56, clips: 121, prefer: ['idle_01'],
    notes: ['Kites and shoots', 'Parry the arrow and it flies home'] },
  { slug: 'orc', h: 2.0, title: 'Orc', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_orc.glb', mb: 0.6,
    tris: 10268, joints: 44, clips: 123, prefer: ['idle_01'],
    notes: ['Wears the full hero clip set'] },
  { slug: 'forest-spirit', h: 0.8, title: 'Forest Spirit', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_spirit_1.glb', mb: 0.6,
    tris: 1223, joints: 62, clips: 34, prefer: ['idle'],
    notes: ['Sits, meditates, forages and cartwheels'] },
  { slug: 'elder-spirit', h: 1.1, title: 'Elder Spirit', from: 'Korajin: Spiritkeeper', glb: 'models/assets/korajin_spirit_2.glb', mb: 0.5,
    tris: 3406, joints: 54, clips: 34, prefer: ['idle'],
    notes: ['An older spirit with a beard to prove it'] },
  { slug: 'cyanide', h: 1.75, title: 'Cyanide', from: 'Cyanide', glb: 'models/assets/cyanide_cyanide.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: 9, mb: 0.4,
    tris: 12563, joints: 79, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['The hero, first on the start screen', 'Wears the shared clip set: guns, katana, kicks'] },
  { slug: 'honey', h: 1.75, title: 'Honey', from: 'Cyanide', glb: 'models/assets/cyanide_honey.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.4,
    tris: 10656, joints: 58, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['59 clips: guns, katana, kicks, rolls'] },
  { slug: 'fuse', h: 1.8, title: 'Fuse', from: 'Cyanide', glb: 'models/assets/cyanide_fuse.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 6407, joints: 66, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Robot-head brawler'] },
  { slug: 'roach', h: 1.75, title: 'Roach', from: 'Cyanide', glb: 'models/assets/cyanide_roach.glb?v=3', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 8426, joints: 65, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'seven', h: 1.75, title: 'Seven', from: 'Cyanide', glb: 'models/assets/cyanide_seven.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 12134, joints: 67, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'grim', h: 1.8, title: 'Grim', from: 'Cyanide', glb: 'models/assets/cyanide_grim.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.2,
    tris: 7529, joints: 61, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'peaches', h: 1.7, title: 'Peaches', from: 'Cyanide', glb: 'models/assets/cyanide_peaches.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: 15, mb: 0.4,
    tris: 16374, joints: 95, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'relic', h: 1.8, title: 'Relic', from: 'Cyanide', glb: 'models/assets/cyanide_relic.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: -8, mb: 0.4,
    tris: 13751, joints: 114, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'r0-h4', h: 1.7, title: 'R0-H4', from: 'Cyanide', glb: 'models/assets/cyanide_r0h4.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: 2, mb: 0.3,
    tris: 8054, joints: 54, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['A robot'] },
  { slug: 'stretch', h: 1.9, title: 'Stretch', from: 'Cyanide', glb: 'models/assets/cyanide_stretch.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 7491, joints: 54, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'bunny', h: 1.75, title: 'Bunny', from: 'Cyanide', glb: 'models/assets/cyanide_bunny.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.2,
    tris: 10644, joints: 65, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Robotic arms and legs, a bunny headset'] },
  { slug: 'rodeo', h: 1.8, title: 'Rodeo', from: 'Cyanide', glb: 'models/assets/cyanide_rodeo.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 11386, joints: 64, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'havoc', h: 1.8, title: 'Havoc', from: 'Cyanide', glb: 'models/assets/cyanide_havoc.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 7858, joints: 66, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'bug', h: 1.7, title: 'Bug', from: 'Cyanide', glb: 'models/assets/cyanide_bug.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 7512, joints: 80, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Playable from the start screen'] },
  { slug: 'cyanide-mammoth', h: 2.0, title: 'Mammoth', from: 'Cyanide', glb: 'models/assets/cyanide_mammoth.glb?v=2', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 10109, joints: 54, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['The big one'] },
  { slug: 'kilo', h: 2.0, title: 'Kilo', from: 'Cyanide', glb: 'models/assets/cyanide_kilo.glb', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'jog', 'flying_kick'], retarget: true, mb: 0.3,
    tris: 8064, joints: 54, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Heavy plating, no shirt'] },
  { slug: 'kuro', h: 1.7, title: 'Kuro', from: 'Cyanide', glb: 'models/assets/cyanide_kuro_game.glb', anim: 'models/assets/donors/cyber_anims.glb?v=2', borrow: ['calm', 'idle', 'idle2', 'walk', 'run_f', 'jog', 'flying_kick'], retarget: true, mb: 0.2,
    tris: 6205, joints: 119, clips: 59, prefer: ['idle2', 'idle'],
    notes: ['Long hair on its own bone chains'] },
  { slug: 'hexer', h: 1.6, title: 'Hexer', from: 'Cyanide', glb: 'models/assets/cyanide_enemy_01.glb', mb: 0.2,
    tris: 3858, joints: 0, clips: 0, prefer: [],
    notes: ['A paper-and-stone spirit that floats in', 'Comes apart into pieces'] },
  { slug: 'squid', h: 1.5, title: 'Squid', from: 'Cyanide', glb: 'models/assets/cyanide_enemy_squid_01.glb', mb: 0.2,
    tris: 4759, joints: 0, clips: 0, prefer: [],
    notes: ['One eye, a lot of cables'] },
  { slug: 'hornet', h: 1.3, title: 'Hornet', from: 'Cyanide', glb: 'models/assets/cyanide_enemy_wasp_rig.glb', mb: 0.3,
    tris: 4510, joints: 3, clips: 0, prefer: [],
    notes: ['Flies in swarms'] },
  { slug: 'pinky', h: 1.0, title: 'Flyer', from: 'Cyanide', glb: 'models/assets/cyanide_flyer_01.glb', mb: 0.1,
    tris: 1368, joints: 0, clips: 0, prefer: [],
    notes: ['Angry and airborne'] },
  { slug: 'octo', h: 1.4, title: 'Octo', from: 'Cyanide', glb: 'models/assets/cyanide_octo_robo.glb', mb: 0.1,
    tris: 2155, joints: 0, clips: 0, prefer: [],
    notes: ['Eight arms, one eye'] },
  { slug: 'spider-walker', h: 1.6, title: 'Spider Walker', from: 'Cyanide', glb: 'models/assets/cyanide_spider_walker.glb', mb: 0.2,
    tris: 1852, joints: 0, clips: 0, prefer: [],
    notes: ['Climbs whatever you are hiding behind'] },
  { slug: 'pink-mech', h: 2.6, title: 'Pink Mech', from: 'Cyanide', glb: 'models/assets/cyanide_mech_biped_pink_01.glb', mb: 0.1,
    tris: 2248, joints: 0, clips: 0, prefer: [],
    notes: ['Two drills for hands'] },
  { slug: 'moss-mech', h: 2.7, title: 'Moss Mech', from: 'Cyanide', glb: 'models/assets/cyanide_mech_02_w.glb', mb: 0.4,
    tris: 6652, joints: 0, clips: 0, prefer: [],
    notes: ['Old, mossy and still running'] },
  { slug: 'robot-01', h: 2.7, title: 'Robot 01', from: 'Cyanide', glb: 'models/assets/cyanide_robot_01.glb', mb: 0.4,
    tris: 8890, joints: 0, clips: 0, prefer: [],
    notes: ['The big industrial one'] },
  { slug: 'battle-drone', h: 1.1, title: 'Battle Drone', from: 'Cyanide', glb: 'models/assets/cyanide_battle_drone_01.glb', mb: 0.1,
    tris: 1054, joints: 0, clips: 0, prefer: [],
    notes: ['Hovers beside you and shoots'] },
  { slug: 'helper-bot', h: 1.0, title: 'Helper Bot', from: 'Cyanide', glb: 'models/assets/cyanide_helper_robot_01.glb', mb: 0.1,
    tris: 3354, joints: 21, clips: 0, prefer: [],
    notes: ['Happy to be here'] },
  { slug: 'rabbit-striker', h: 1.87, title: 'Rabbit Striker', from: 'Goal Hogs', glb: 'models/assets/gh_rabbit_striker.glb', mb: 0.4,
    tris: 4896, joints: 35, clips: 124, prefer: ['idle'],
    notes: ['High kicks after a goal', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'feather-mask', h: 1.86, title: 'Feather Mask', from: 'Goal Hogs', glb: 'models/assets/gh_feather_mask.glb', mb: 0.4,
    tris: 4934, joints: 37, clips: 124, prefer: ['idle'],
    notes: ['Dances the samba', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'cap-bunny', h: 1.8, title: 'Cap Bunny', from: 'Goal Hogs', glb: 'models/assets/gh_cap_bunny.glb', mb: 0.4,
    tris: 3232, joints: 32, clips: 124, prefer: ['idle'],
    notes: ['Small, quick and never still', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'cloud-hair', h: 1.8, title: 'Cloud Hair', from: 'Goal Hogs', glb: 'models/assets/gh_cloud_hair.glb', mb: 0.4,
    tris: 5622, joints: 35, clips: 124, prefer: ['idle'],
    notes: ['Real weather up there', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'horn-mask', h: 1.83, title: 'Horn Mask', from: 'Goal Hogs', glb: 'models/assets/gh_horn_mask.glb', mb: 0.4,
    tris: 4642, joints: 36, clips: 124, prefer: ['idle'],
    notes: ['Head banger', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'moss-stone', h: 1.94, title: 'Moss Stone', from: 'Goal Hogs', glb: 'models/assets/gh_moss_stone.glb', mb: 0.4,
    tris: 4244, joints: 31, clips: 124, prefer: ['idle'],
    notes: ['The keeper with moss on', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'leaf-golem', h: 1.94, title: 'Leaf Golem', from: 'Goal Hogs', glb: 'models/assets/gh_leaf_golem.glb', mb: 0.4,
    tris: 4074, joints: 39, clips: 124, prefer: ['idle'],
    notes: ['Roots for feet', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'tassel-horn', h: 1.85, title: 'Tassel Horn', from: 'Goal Hogs', glb: 'models/assets/gh_tassel_horn.glb', mb: 0.4,
    tris: 4830, joints: 47, clips: 124, prefer: ['idle'],
    notes: ['All tassels, all hips', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'bone-mane', h: 1.98, title: 'Bone Mane', from: 'Goal Hogs', glb: 'models/assets/gh_bone_mane.glb', mb: 0.4,
    tris: 5176, joints: 43, clips: 124, prefer: ['idle'],
    notes: ['Roars when he scores', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'skull-brute', h: 2.08, title: 'Skull Brute', from: 'Goal Hogs', glb: 'models/assets/gh_skull_brute.glb', mb: 0.4,
    tris: 5814, joints: 49, clips: 124, prefer: ['idle'],
    notes: ['Hits hardest, dances Thriller', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'halo-golem', h: 2.4, title: 'Halo Golem', from: 'Goal Hogs', glb: 'models/assets/gh_halo_golem.glb', mb: 0.4,
    tris: 3598, joints: 33, clips: 124, prefer: ['idle'],
    notes: ['His halo is not attached', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'smoke-beast', h: 2.0, title: 'Smoke Beast', from: 'Goal Hogs', glb: 'models/assets/gh_smoke_beast.glb', mb: 0.3,
    tris: 3822, joints: 40, clips: 124, prefer: ['idle'],
    notes: ['Mostly smoke', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'lantern-spider', h: 1.89, title: 'Lantern Spider', from: 'Goal Hogs', glb: 'models/assets/gh_lantern_spider.glb', mb: 0.4,
    tris: 5384, joints: 40, clips: 124, prefer: ['idle'],
    notes: ['Four arms, two lanterns', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'dome-shroom', h: 2.2, title: 'Dome Shroom', from: 'Goal Hogs', glb: 'models/assets/gh_dome_shroom.glb', mb: 0.4,
    tris: 4746, joints: 33, clips: 124, prefer: ['idle'],
    notes: ['Does the chicken dance', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'quill-goblin', h: 1.94, title: 'Quill Goblin', from: 'Goal Hogs', glb: 'models/assets/gh_quill_goblin.glb', mb: 0.4,
    tris: 5122, joints: 48, clips: 124, prefer: ['idle'],
    notes: ['Rude celebrations', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'flame-hat', h: 1.85, title: 'Flame Hat', from: 'Goal Hogs', glb: 'models/assets/gh_flame_hat.glb', mb: 0.4,
    tris: 5136, joints: 47, clips: 124, prefer: ['idle'],
    notes: ['The hat is on fire', 'Kicks, saves, tricks and a dance of its own'] },
  { slug: 'sn-santa', h: 1.78, title: "Santa", from: 'Silent Night Shift', glb: 'models/assets/sn_santa.glb', mb: 1.3,
    tris: 7540, joints: 56, clips: 7, prefer: ["calm"], notes: ["Hates Christmas, and nobody is better at it", "Milk, cigar, night shift"] },
  { slug: 'gloria', h: 1.72, title: "Gloria", from: 'Silent Night Shift', glb: 'models/assets/sn_gloria.glb', mb: 1.0,
    tris: 5622, joints: 58, clips: 12, prefer: ["shuffle", "stand"], notes: ["Sings at The North Pole, in slippers", "Her numbers are real choreography, on the beat"] },
  { slug: 'murray', h: 1.12, title: "Murray", from: 'Silent Night Shift', glb: 'models/assets/sn_murray.glb', mb: 2.0,
    tris: 9412, joints: 55, clips: 9, prefer: ["dwarf"], notes: ["Laid off when the factory went automatic", "Bad back, one tooth, a note in his pocket"] },
  { slug: 'eddie', h: 1.86, title: "Eddie", from: 'Silent Night Shift', glb: 'models/assets/sn_mailman.glb', mb: 0.6,
    tris: 5431, joints: 61, clips: 7, prefer: ["idle"], notes: ["The mailman. Believes every word Santa says", "His bag swings on its own bone"] },
  { slug: 'walter', h: 1.74, title: "Walter", from: 'Silent Night Shift', glb: 'models/assets/sn_walter.glb', mb: 1.3,
    tris: 6674, joints: 53, clips: 7, prefer: ["cross"], notes: ["The old man next door. \"That's cedar.\"", "Always waving a fist at somebody"] },
  { slug: 'sn-karen', h: 1.8, title: "Karen", from: 'Silent Night Shift', glb: 'models/assets/sn_karen.glb', mb: 1.0,
    tris: 6402, joints: 55, clips: 12, prefer: ["k_t0"], notes: ["Has a list", "Curlers in, coat on"] },
  { slug: 'sn-pat', h: 1.51, title: "Pat", from: 'Silent Night Shift', glb: 'models/assets/sn_pat.glb', mb: 0.2,
    tris: 5339, joints: 54, clips: 1, prefer: ["idle"], notes: ["Karen's friend. Agrees with Karen"] },
  { slug: 'sn-skip', h: 1.95, title: "Skip Merriweather", from: 'Silent Night Shift', glb: 'models/assets/sn_skip.glb', mb: 0.3,
    tris: 5399, joints: 66, clips: 6, prefer: ["idle"], notes: ["Neighbourhood decorating champion", "That smile"] },
  { slug: 'mabel', h: 1.76, title: "Mabel", from: 'Silent Night Shift', glb: 'models/assets/sn_waitress.glb', mb: 0.4,
    tris: 5144, joints: 59, clips: 8, prefer: ["stand"], notes: ["Runs the diner. Cannot be fooled"] },
  { slug: 'sn-neighbor', h: 1.8, title: "The Neighbour", from: 'Silent Night Shift', glb: 'models/assets/sn_neighbour.glb', mb: 0.6,
    tris: 5634, joints: 59, clips: 8, prefer: ["idle"], notes: ["Saw something in the yard. Would rather not have"] },
  { slug: 'sn-barkeep', h: 1.92, title: "The Barkeep", from: 'Silent Night Shift', glb: 'models/assets/sn_barkeep.glb', mb: 0.5,
    tris: 5455, joints: 54, clips: 1, prefer: ["idle"], notes: ["Thirty years behind the bar at The North Pole", "Wipes one glass. Says nothing"] },
  { slug: 'gun-lady', h: 1.45, title: "The Gun Lady", from: 'Silent Night Shift', glb: 'models/assets/sn_gunlady.glb', mb: 0.5,
    tris: 7459, joints: 52, clips: 1, prefer: ["idle"], notes: ["Silent Night Guns & Tackle", "Knits. Points a needle at the back door"] },
  { slug: 'reindeer', h: 1.55, title: "Reindeer", from: 'Silent Night Shift', glb: 'models/assets/sn_deer.glb', mb: 0.2,
    tris: 5671, joints: 24, clips: 6, prefer: ["Idle"], notes: ["Been doing this a long time"] },
  { slug: 'sn-snowman', h: 3.6, title: "The Snowman", from: 'Silent Night Shift', glb: 'models/assets/sn_snowman.glb', mb: 0.8,
    tris: 11362, joints: 115, clips: 3, prefer: ["idle"], notes: ["Built in code, 115 moving pieces", "Was fine until the lights went out"] },
  { slug: 'nutcracker', h: 2.6, title: "Nutcracker", from: 'Silent Night Shift', glb: 'models/assets/sn_nutcracker.glb', mb: 0.2,
    tris: 5443, joints: 43, clips: 3, prefer: ["idle"], notes: ["Built in code", "Mind the jaw"] },
  { slug: 'present', h: 0.95, title: "The Present", from: 'Silent Night Shift', glb: 'models/assets/sn_present.glb', mb: 0.5,
    tris: 6482, joints: 63, clips: 3, prefer: ["idle"], notes: ["A gift with legs. It bites", "Built in code"] },
  { slug: 'gnome', h: 1.15, title: "Garden Gnome", from: 'Silent Night Shift', glb: 'models/assets/sn_gnome.glb', mb: 0.2,
    tris: 6053, joints: 34, clips: 3, prefer: ["idle"], notes: ["Moves when you look away", "Built in code"] },
  { slug: 'stocking', h: 1.05, title: "Crawling Stocking", from: 'Silent Night Shift', glb: 'models/assets/sn_stocking.glb', mb: 0.2,
    tris: 2777, joints: 31, clips: 3, prefer: ["idle"], notes: ["Came down off the mantel by itself", "Built in code"] },
  { slug: 'tree', h: 2.9, title: "The Tree", from: 'Silent Night Shift', glb: 'models/assets/sn_tree.glb', mb: 0.6,
    tris: 7248, joints: 84, clips: 3, prefer: ["idle"], notes: ["Lit, decorated and coming this way", "Built in code"] },
  { slug: 'puffer', h: 2.3, title: "Inflatable Santa", from: 'Silent Night Shift', glb: 'models/assets/sn_puffer.glb', mb: 0.6,
    tris: 4302, joints: 78, clips: 3, prefer: ["idle"], notes: ["Lawn decoration. Will not deflate quietly", "Built in code"] },
  { slug: 'zap', h: 1.75, title: 'Zap', from: "Zap 'n Clancy", glb: 'models/assets/zap.glb', mb: 4.1,
    tris: 11059, joints: 62, clips: 61, prefer: ['idle_01'],
    notes: ['61 clips: parkour, ledges, melee, rifle, skateboard', 'Weapon mounts on both hands', 'Draco + WebP, one material'] },
  { slug: 'alien-warrior', h: 2.05, title: 'Alien Warrior', from: "Zap 'n Clancy", glb: 'models/assets/alien_warrior.glb', mb: 4.0,
    tris: 11071, joints: 59, clips: 52, prefer: ['standing_idle'],
    notes: ['Full melee combat set, blocks and hit reactions', 'Weapon mount for the mace', 'Draco + WebP'] },
  { slug: 'purple-alien', h: 1.75, title: 'Purple Alien', from: "Zap 'n Clancy", glb: 'models/assets/alien_female_purple.glb', mb: 1.4,
    tris: 10966, joints: 193, clips: 3, prefer: ['idle_01'],
    notes: ['Hair and tail chains, ready for secondary motion', 'Single 2K texture'] },
  { slug: 'hick', h: 1.8, title: 'Skinny Hick', from: "Zap 'n Clancy", glb: 'models/assets/hick_skinny.glb', mb: 2.1,
    tris: 10785, joints: 66, clips: 23, prefer: ['drunk_idle'],
    notes: ['Sober and drunk locomotion sets', 'Cigarette-tip joint for smoke'] },
  { slug: 'hobo', h: 1.75, title: 'Hobo', from: "Zap 'n Clancy", glb: 'models/assets/hobo_01.glb', mb: 2.5,
    tris: 10318, joints: 65, clips: 29, prefer: ['drunk_idle'],
    notes: ['Hit reactions, knock-down and get-up', 'In-air pose for launches'] },
  { slug: 'clancy', h: 0.85, title: 'Clancy', from: "Zap 'n Clancy", glb: 'models/assets/clancy.glb', mb: 1.5,
    tris: 11035, joints: 27, clips: 36, prefer: ['clancy_idle_01'],
    notes: ['Zap\'s alien dog sidekick', 'Attack, fall, roll and hard-landing clips'] },
  { slug: 'construction-worker', h: 1.82, title: 'Construction Worker', from: "Zap 'n Clancy", glb: 'models/assets/contruction_worker.glb', mb: 1.7,
    tris: 10894, joints: 68, clips: 16, prefer: ['idle'],
    notes: ['Tool swings, vehicle enter/exit, knock-downs', 'Weapon mount for tools'] },
  { slug: 'roller-alien', h: 1.6, title: 'Roller Alien', from: "Zap 'n Clancy", glb: 'models/assets/alien_rollerskate_blue.glb', mb: 1.2,
    tris: 10000, joints: 65, clips: 12, prefer: ['idle'],
    notes: ['Walk, run, strafe and turn set'] },
  // the rest of Zap 'n Clancy's street. Rigged but most unanimated in the file: they borrow
  // the idle, walk and run of a rig with the same build (`anim`): the fat Biker's for the big ones, the Hick's for the slim so they stand like people instead of in a T-pose
  { slug: 'officer', h: 1.82, title: 'Officer', from: "Zap 'n Clancy", also: ['Shredworld'], glb: 'models/assets/police_officer_toon.glb', mb: 1.2,
    tris: 6875, joints: 59, clips: 15, prefer: ['idle_01'],
    notes: ['Also the police in Shredworld', 'Draw, shoot, hit reactions, knock-down and get-up', 'Pistol on a weapon joint'] },
  { slug: 'biker', h: 1.8, title: 'Biker', from: "Zap 'n Clancy", glb: 'models/assets/fat_biker_02.glb', mb: 1.4,
    tris: 10562, joints: 65, clips: 15, prefer: ['idle'],
    notes: ['Driving, hit reactions, fall and get-up', 'Fans himself when idle'] },
  { slug: 'biker-2', retired: true, h: 1.8, title: 'Biker II', from: "Zap 'n Clancy", glb: 'models/assets/fat_biker_01.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.3,
    tris: 10316, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'activist', retired: true, h: 1.75, title: 'Activist', from: "Zap 'n Clancy", glb: 'models/assets/fat_activist_01.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.2,
    tris: 10578, joints: 65, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'hippie', retired: true, h: 1.75, title: 'Hippie', from: "Zap 'n Clancy", glb: 'models/assets/fat_hippie.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.3,
    tris: 10220, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'hipster', retired: true, h: 1.75, title: 'Hipster', from: "Zap 'n Clancy", glb: 'models/assets/fat_hipster.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.2,
    tris: 10113, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'secret-service', retired: true, h: 1.85, title: 'Secret Service', from: "Zap 'n Clancy", glb: 'models/assets/fat_secret_service.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.1,
    tris: 5298, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'trump', retired: true, h: 1.85, title: 'Trump', from: "Zap 'n Clancy", glb: 'models/assets/fat_trump.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.1,
    tris: 4402, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'firefighter', retired: true, h: 1.82, title: 'Firefighter', from: "Zap 'n Clancy", glb: 'models/assets/firefighter.glb', anim: 'models/assets/fat_biker_02.glb', mb: 0.3,
    tris: 10897, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'blonde', retired: true, h: 1.7, title: 'Blonde', from: "Zap 'n Clancy", glb: 'models/assets/beautiful_blonde.glb', anim: 'models/assets/hick_skinny.glb', mb: 0.2,
    tris: 11095, joints: 66, clips: 59, prefer: ['idle'], notes: ['Rigged, ready for the shared clip set'] },
  { slug: 'brunette', retired: true, h: 1.7, title: 'Brunette', from: "Zap 'n Clancy", glb: 'models/assets/beautiful_asian.glb', anim: 'models/assets/hick_skinny.glb', mb: 0.3,
    tris: 10320, joints: 66, clips: 1, prefer: ['idle'], notes: ['A walk of her own; the rest of the set shared'] },
  // Jack: a friend, modelled. His file is rig and mesh only -- every move is Colin's, borrowed through a
  // stripped copy of Colin (bones + clips, no mesh: models/assets/donors, from Zap 'n Clancy's `npm run donor`)
  { slug: 'jack', retired: true, h: 1.78, title: 'Jack', from: "Zap 'n Clancy", glb: 'models/assets/jack.glb', anim: 'models/assets/donors/colin_anims.glb', mb: 0.3,
    borrow: ['idle_neutral', 'walk_fwd_neutral', 'run_fwd', 'walk_fwd_swagger', 'waving', 'idle_sad_kick', 'dance_moonwalk', 'dance_hiphop_01', 'dance_wiggle_feet', 'jump_going_up', 'landing_roll'],
    arms: { out: 9, fwd: 6, bend: 0.4 },   // Colin's shoulders are wider: his clips hang Jack's arms into his sides
    tris: 12468, joints: 66, clips: 59, prefer: ['idle_neutral'], notes: ['Modelled on a friend', 'Wears Colin\'s animations, retargeted at load', 'Draco + WebP'] },
  // Plutopia
  { slug: 'zorp', h: 1.45, title: 'Zorp', from: 'Plutopia', also: ['Shredworld'], glb: 'models/assets/alien_orange.glb', mb: 2.3,
    tris: 14416, joints: 68, clips: 29, prefer: ['idle'],
    notes: ['Plutopia\'s hero, and a playable skater in Shredworld', 'Rifle, melee, swim, throw and roll sets', 'Weapon joints on the hands'] },
  { slug: 'poacher', h: 1.6, title: 'Alien Poacher', from: 'Plutopia', glb: 'models/assets/alien_poacher_01.glb', mb: 1.2,
    tris: 4494, joints: 50, clips: 14, prefer: ['idle_01'],
    notes: ['Hit reactions, in-air leans, laying and getting up', 'An injured hobble'] },
  { slug: 'poacher-2', h: 1.7, title: 'Alien Poacher II', from: 'Plutopia', glb: 'models/assets/alien_poacher_02.glb', mb: 1.6,
    tris: 5205, joints: 54, clips: 14, prefer: ['idle_01'],
    notes: ['The same clip set as his partner, a different build'] },
  // Shredworld
  { slug: 'moussa', h: 1.75, title: 'Moussa', from: 'Shredworld', glb: 'models/assets/moussa_toon.glb', mb: 6.6,
    tris: 18314, joints: 68, clips: 46, prefer: ['idle_neutral'],
    notes: ['Skate, rifle, dances, flips and falls', 'Shares Colin\'s bind pose exactly'] },
  { slug: 'rollergirl', h: 1.7, title: 'Rollergirl', from: 'Rollergirl', glb: 'models/assets/roller_girl.glb', mb: 1.4,
    tris: 9857, joints: 66, clips: 5, prefer: ['coasting', 'idle'],
    notes: ['Skating and jump clips', 'Draco + WebP'] },
].map(a => ({ gumroad: '', price: '', ...a }));

// Essays. `reading` is optional -- without one the page is just the text.
// See writing/README.md for how a reading is made.
export const WRITING = [
  { slug: 'the-bicycle-not-the-shortcut', aliases: ['art-has-two-lives'], title: 'The Bicycle, Not the Shortcut: On AI and Art', text: 'writing/the-bicycle-not-the-shortcut.md',
    excerpt: 'Most criticism of AI in art misses one thing: art has two lives.' },
  { slug: 'art-is-understanding', title: 'Art Is Understanding', text: 'writing/art-is-understanding.md',
    excerpt: 'Art is understanding itself, made visible, set down somewhere outside the body so it can be picked up again.' },
];

// Scripts. Slugs exist before the files do so tutorial links can go out early.
/* Tutorials: each one breaks down a piece of a game, with the files free to download.
   { slug, title, game, blurb, video (YouTube/mp4 url), files: [{ label, href }], status: 'live' | 'soon' } */
export const TUTORIALS = [
  { slug: 'rigged-character-to-threejs', title: 'From a rigged character to a phone game', game: "Zap 'n Clancy", status: 'soon',
    blurb: 'Mixamo rig, draco + WebP, one material, and the clip set that makes a character feel good under two thumbs.' },
  { slug: 'particle-orb', title: 'Building Glorb', game: 'Glorb', status: 'soon',
    blurb: 'A sound-reactive particle orb in plain canvas: rings, shapes, and the physics that makes it breathe.' },
  { slug: 'breakable-buildings', title: 'Buildings that come apart', game: "Zap 'n Clancy", status: 'soon',
    blurb: 'Chunked walls, oriented-box colliders and debris, batched so a whole street is a handful of draw calls.' },
];

export const SCRIPTS = [
  { slug: 'arp-to-mixamo', title: 'Auto-Rig Pro → Mixamo', app: 'Cinema 4D', status: 'soon',
    blurb: 'Converts an Auto-Rig Pro rig to Mixamo naming so Mixamo clips and web retargeting just work.', file: '', video: '' },
  { slug: 'fbx-to-takes', title: 'FBX files → Takes', app: 'Cinema 4D', status: 'soon',
    blurb: 'Imports a folder of FBX animations into one document, one clip per take, ready to export.', file: '', video: '' },
];

export const WEB = [
  { slug: 'thatswassupps', shot: 'web-thatswassupps', logo: 'logos/thatswassupps_logo_512px.jpg.jpg', title: 'Thatswassupps', url: 'https://thatswassupps.com', role: 'Site and brand work',
    blurb: 'A friend\'s company I ended up helping build.' },
  { slug: 'unknown', shot: 'unknown-key', title: 'Unknown — SS25', url: GH + 'unknown/', role: 'Storefront',
    blurb: 'Product drops for my clothing label.' },
  { slug: 'faith', shot: 'web-faith', title: 'Faith Udall', url: 'https://faithudall.com', role: 'Personal site',
    blurb: 'A personal site for Faith.' },
];

export const STUDIOS = [
  { slug: 'seawillow', shot: 'studio-seawillow', thumb: 'seawillow', title: 'SeaWillow', url: GH + 'seawillow/', blurb: 'Holding company and design studio.' },
  { slug: 'majia', shot: 'studio-majia', title: 'Majia', url: GH + 'majia/', thumb: 'majia', blurb: 'Game studio. Makers of Robits.' },
  { slug: 'unknown', shot: 'unknown-key', title: 'Unknown', url: GH + 'unknown/', blurb: 'Clothing label.' },
];

const MOTION_FILES = [
  '1_motion_man_chair', '2_motion_alien_dj', '3_motion_brain_vat', '4_motion_nike_shoe', '5_motion_pepsi_snow',
  '6_motion_nike_logo', '7_motion_crush_goo', '8_motion_cwd_logo', '9_motion_color_orb', '10_motion_swirl_soda',
  '11_motion_looping_balls', '12_motion_donut_spin', '13_motion_alien_waving', '14_motion_cow', '15_motion_alien_drinking',
  '16_motion_delorean_rs', '17_motion_robot_world', '18_motion_sylk', '19_motion_splash_ball', '20_motion_monster_forest',
  '20_motion_xbox',
];
const pretty = f => f.replace(/^\d+_(motion|illl?ustration)_/, '').replace(/_/g, ' ');
// motion/web/ holds 720px, silent, fast-start copies (54 MB -> 8 MB); the
// originals stay in motion/ because classic.html links them.
export const MOTION = MOTION_FILES.map(f => ({ src: 'motion/web/' + f + '.mp4', poster: 'motion/posters/' + f + '.webp', title: pretty(f) }));

const ILLUS = ['1_illlustration_faith.JPG', '2_illlustration_megan.jpg', '3_illustration_colin_graffiti.jpg',
  '4_illustration_buck.jpg', '6_illustration_bobcat.jpg', '9_illustration_owl.jpg', '10_illustration_faith_dress.jpg',
  '11_illustration_brooke.jpg', '12_illustration_sari.jpg', '14_illustration_faith_robe.jpg',
  '15_illustration_colin_headphones.jpg', '16_illustration_winky.jpg', '17_illustration_zoe.JPG'];
const LOGOS = ['logo_colin_willow_512px.jpg.jpg', 'logo_colin_willow_design_512px.jpg.jpg', 'logo_majia__512px.jpg.JPG',
  'logo_unknown_512px.jpg.JPG', 'thatswassupps_logo_512px.jpg.jpg', 'logo_entheos_512px_02.jpg.JPG',
  'logo_higherlevel_01_512px.jpg.jpg', 'logo_higherlevel_02_512px.jpg.JPG', 'logo_higherlevel_03_512px.jpg.JPG',
  'logo_osiris_01_512px.jpg.jpg', 'logo_osiris_black_512px.jpg.jpg', 'logo_unauthorized_512px.jpg.JPG',
  'logo_vvolt_512px.jpg.png', 'logo_guy_512px.jpg.png'];

export const WORKBENCH = {
  illustration: ILLUS.map(f => ({ src: 'illustrations/' + f, title: pretty(f.replace(/\.\w+$/, '')) })),
  logos: LOGOS.map(f => ({ src: 'logos/' + f, title: f.replace(/^logo_|_512px.*$/g, '').replace(/_/g, ' ') })),
  // Crafts with nothing uploaded yet. Shown as a quiet list, not empty tiles.
  soon: ['Ceramics', 'Laser cutting', '3D-printed figures (STL downloads)', 'Photography', 'Branding'],
};

// Songs stream from the games' own repos, so there is one copy of each file.
export const SONGS = [
  { title: 'Robits Theme', from: 'Robits', src: GH + 'robits/audio/robits_theme_song.mp3.mp3' },
  { title: 'Overdrive', from: 'Robits', src: GH + 'robits/audio/robits_song_overdrive.mp3.mp3' },
  { title: 'Robits III', from: 'Robits', src: GH + 'robits/audio/robits_song_03.mp3' },
  { title: 'Plutopia I', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_01.mp3' },
  { title: 'Plutopia II', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_02.mp3' },
  { title: 'Plutopia III', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_03.mp3' },
  { title: 'Plutopia IV', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_04.mp3' },
  { title: 'Plutopia at Night', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_nighttime_01.mp3' },
  { title: 'Plutopia at Night II', from: 'Plutopia', src: GH + 'plutopia/audio/plutopia_song_nighttime_02.mp3' },
  { title: 'Shredworld I', from: 'Shredworld', src: GH + 'city/audio/songs/shredworld_song_01.mp3' },
  { title: 'Shredworld II', from: 'Shredworld', src: GH + 'city/audio/songs/shredworld_song_02.mp3' },
  { title: 'Yoga Pants', from: 'Portfolio', src: 'audio/Yoga_Pants.mp3' },
];

// Sound effects: audio/sfx/index.json lists them (built from the games' audio).
export const SFX = { index: 'audio/sfx/index.json', zip: 'audio/sfx/colin-willow-sfx.zip',
  license: 'Free to use in anything, commercial included. No credit needed (appreciated though).' };

// About. The web of things around his head; each goes somewhere real.
export const ABOUT = {
  lede: "I design and build games, rigged 3D characters, tools, motion and brands, and most of it ends up running in a browser on somebody's phone.",
  more: "I run a couple of studios: SeaWillow, a holding company and design studio, and Majia, a game studio. There's also Unknown, a clothing label. Away from the screen it's ceramics, laser cutting and 3D-printed figures.",
  web: [
    ['Games', 'play'], ['3D characters', 'assets'], ['Motion', 'motion'], ['Illustration', 'workbench'],
    ['Branding', 'workbench'], ['Web', 'web'], ['Tools', 'scripts'], ['Sound', 'audio'], ['Essays', 'writing'],
    ['Ceramics', 'workbench'], ['Laser cutting', 'workbench'], ['3D printing', 'workbench'], ['Studios', 'studios'],
  ],
};
