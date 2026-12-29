// THE TRAIN'S CARS: one per game. Who rides in it and where, its two accent lights, and where
// its centrepiece stands. The carriage and the centrepieces are modelled and baked in Blender
// (tools/train), all in one neutral; the accent is the only colour a car owns -- the rest of
// the colour in the picture is the characters.
export const IN = { depth: 1.95, high: 4.1, bench: 0.5, bay: 2.6 };   // half the inside depth, ceiling, seat height, one bay of the carriage (metres)

// ---- who rides where. x along the car, z toward us; `sit` = on something, `do` = what they get up to
const row = (slugs, x0, step, z, o = {}) => slugs.map((s, i) => ({ slug: s, x: x0 + i * step, z: z + (i % 2 ? (o.stagger || 0) : 0), yaw: (o.yaw ?? 0) + ((i * 37) % 10 - 4.5) * 0.05, ...(o.each || {}) }));
export const CARS = [
  { game: 'Korajin: Spiritkeeper', key: 'korajin', stop: 9.3, name: 'Korajin', L: 20.8, acc: '#ff9d3c', acc2: '#46e0c0', piece: { x: 9.35, z: -1.32 },
    cast: [
      { slug: 'barkeep', x: 1.9, z: -1.25, yaw: 0.15 }, { slug: 'orc', only: ['idle_01', 'walk_fwd'], x: 3.5, z: 0.55, yaw: -0.45 }, { slug: 'korajin-snail', x: 5.0, z: 1.15, yaw: 0.6 },
      { slug: 'osari-bowman', x: 5.3, z: -0.95, yaw: 0.15 }, { slug: 'toad-wanderer', only: ['idle_01', 'walk_fwd'], x: 6.7, z: 0.45, yaw: 0.35 }, { slug: 'forest-spirit', x: 7.8, z: 1.15, yaw: 0.1, idle: 'sit' },
      { slug: 'grumbo', x: 9.0, z: 0.5, yaw: 0.05 }, { slug: 'elder-spirit', x: 7.7, z: -0.55, yaw: 0.15, idle: 'meditate' }, { slug: 'korajin-heroine', x: 10.4, z: 0.35, yaw: -0.15 }, { slug: 'pet-friend', x: 9.75, z: 1.35, yaw: 0 },
      { slug: 'sword-saint', only: ['idle_01', 'walk_fwd'], x: 11.75, z: -0.55, yaw: -0.1 }, { slug: 'holy-creature', x: 12.2, z: 1.15, yaw: -0.3 }, { slug: 'korajin-king', x: 13.75, z: -0.5, yaw: -0.1 },
      { slug: 'jackal', x: 15.4, z: -0.35, yaw: -0.2 }, { slug: 'stone-guardian', x: 17.0, z: -0.75, yaw: -0.15 }, { slug: 'korajin-ride', x: 17.6, z: 0.95, yaw: -0.8 }, { slug: 'korajin-mammoth', x: 19.7, z: -0.2, yaw: -0.7 } ], },
  { game: 'Cyanide', key: 'cyanide', stop: 9.4, name: 'Cyanide', L: 18.2, acc: '#28e8ff', acc2: '#ff2e93', piece: { x: 9.4, z: -1.3 },
    cast: [
      { slug: 'rodeo', x: 1.5, z: -1.28, yaw: 0.15, sit: 1 }, { slug: 'fuse', x: 2.9, z: 0.55, yaw: 0.3 }, { slug: 'kuro', x: 3.7, z: -1.28, yaw: 0.1, sit: 1 }, { slug: 'peaches', x: 4.5, z: 0.8, yaw: 0.2 },
      { slug: 'kilo', x: 5.9, z: -0.45, yaw: 0.1 }, { slug: 'roach', x: 6.6, z: 1.0, yaw: 0.35 }, { slug: 'honey', x: 7.7, z: 0.3, yaw: 0.1 }, { slug: 'grim', x: 7.0, z: -0.95, yaw: 0 },
      { slug: 'cyanide', x: 9.4, z: 0.55, yaw: 0 }, { slug: 'seven', x: 12.0, z: -0.6, yaw: -0.1 }, { slug: 'bunny', x: 11.1, z: 0.6, yaw: -0.15 }, { slug: 'r0-h4', x: 12.3, z: 0.95, yaw: -0.3 },
      { slug: 'cyanide-mammoth', x: 13.3, z: -0.55, yaw: -0.1 }, { slug: 'havoc', x: 14.3, z: 0.6, yaw: -0.25 }, { slug: 'relic', x: 15.3, z: -1.28, yaw: -0.1, sit: 1 }, { slug: 'stretch', x: 15.8, z: 0.8, yaw: -0.35 }, { slug: 'bug', x: 17.1, z: -1.28, yaw: -0.2, sit: 1 } ], },
  { game: 'Cyanide', key: 'garage', stop: 11.7, name: 'The Garage', L: 23.4, acc: '#b6e2ff', acc2: '#ff2e93', piece: { x: 11.7, z: -0.95 }, of: 'cyanide',
    cast: [
      { slug: 'chopper', x: 1.8, z: 0.5, yaw: 0.95 }, { slug: 'egg', x: 4.9, z: 0.1, yaw: 0.75 }, { slug: 'gun-buggy', x: 8.7, z: 0.35, yaw: 0.8 },
      { slug: 'rodeo-truck', x: 13.6, z: 0.35, yaw: -0.8 }, { slug: 'hovercraft', x: 17.8, z: 0.2, yaw: -0.8 }, { slug: 'ring-bike', x: 21.4, z: 0.5, yaw: -0.95 } ], },
  { game: 'Cyanide', key: 'machines', stop: 13, name: 'The Machines', L: 26, acc: '#ffb01f', acc2: '#ff2e93', piece: { x: 13, z: -0.55 }, of: 'cyanide',
    cast: [
      { slug: 'hexer', x: 1.5, z: 0.5, y: 0.7, yaw: 0.35, hover: 0.8 }, { slug: 'spider-walker', x: 3.3, z: -0.3, yaw: 0.35 }, { slug: 'battle-drone', x: 4.9, z: 0.8, y: 1.6, yaw: 0.2, hover: 1 }, 
      { slug: 'scout-bot', x: 7.9, z: 0.8, y: 0.8, yaw: 0.25 }, { slug: 'mine-dog', x: 9.2, z: 0.55, yaw: 0.3 }, { slug: 'gunner', x: 10.6, z: 0.75, yaw: 0.2 }, { slug: 'big-lug', x: 13, z: -0.35, yaw: 0 },
      { slug: 'helper', x: 15.0, z: 0.95, yaw: -0.1 }, { slug: 'shielder', x: 16.4, z: 0.6, yaw: -0.2 }, { slug: 'robot-01', x: 18.2, z: -0.6, yaw: -0.15 }, { slug: 'hornet', x: 19.6, z: 0.8, y: 1.7, yaw: -0.25, hover: 1.6 }, { slug: 'octo', x: 21.0, z: 0.75, y: 1.3, yaw: -0.25, hover: 1.2 },
      { slug: 'pinky', x: 23.6, z: 0.9, y: 1.5, yaw: -0.3, hover: 1.4 }, { slug: 'squid', x: 24.8, z: -0.2, y: 1.2, yaw: -0.4, hover: 0.8 } ], },
  { game: 'Goal Hogs', key: 'goal-hogs', stop: 8.2, name: 'Goal Hogs', L: 20.8, acc: '#ff2470', acc2: '#17e0d0', piece: { x: 11.6, z: -0.55 },
    cast: [
      ...row(['cap-bunny', 'moss-stone', 'cloud-hair', 'skull-brute', 'lantern-spider', 'halo-golem', 'dome-shroom', 'bone-mane'], 1.7, 2.2, -0.95, { stagger: 0.15 }),
      ...row(['quill-goblin', 'feather-mask', 'horn-mask', 'rabbit-striker', 'tassel-horn', 'leaf-golem', 'smoke-beast', 'flame-hat'], 2.75, 2.05, 0.75, { stagger: 0.35 }) ], },
  { game: 'Silent Night Shift', key: 'silent-night-shift', stop: 9.7, name: 'Silent Night Shift', L: 23.4, acc: '#ff4a36', acc2: '#ffc46b', piece: { x: 9.75, z: -1.32 },
    cast: [
      { slug: 'sn-barkeep', x: 1.5, z: -1.0, yaw: 0.2 }, { slug: 'tree', x: 3.4, z: -0.85, yaw: 0.3 }, { slug: 'gun-lady', x: 4.6, z: 0.75, yaw: 0.25 }, { slug: 'mabel', x: 5.6, z: -0.55, yaw: 0.15 }, { slug: 'eddie', x: 6.7, z: 0.6, yaw: 0.25 }, { slug: 'gloria', x: 8.2, z: 0.55, yaw: 0.12, only: ['stand', 'walk', 'shuffle', 'twist', 'swing', 'yawn', 'bored'], rate: 0.62 }, { slug: 'walter', x: 7.7, z: -0.85, yaw: 0.1 }, { slug: 'sn-santa', x: 9.7, z: 0.5, yaw: 0 }, { slug: 'murray', x: 10.75, z: 1.05, yaw: -0.15 }, { slug: 'sn-karen', x: 11.6, z: 0.2, yaw: -0.2 }, { slug: 'sn-pat', x: 12.6, z: 0.75, yaw: -0.3 }, { slug: 'sn-neighbor', x: 12.2, z: -1.0, yaw: -0.05 }, { slug: 'sn-skip', x: 13.9, z: -0.1, yaw: -0.2 }, { slug: 'gnome', x: 14.7, z: 1.1, yaw: -0.3 }, { slug: 'nutcracker', x: 15.9, z: -0.5, yaw: -0.2 }, { slug: 'present', x: 17.0, z: 1.0, yaw: -0.35 }, { slug: 'puffer', x: 18.0, z: -0.75, yaw: -0.2 }, { slug: 'stocking', x: 19.1, z: 1.05, yaw: -0.4 }, { slug: 'reindeer', x: 20.2, z: 0.2, yaw: -0.7 }, { slug: 'sn-snowman', x: 22.2, z: -0.6, yaw: -0.35 } ],
 },
  { game: "Zap 'n Clancy", key: 'zap-n-clancy', stop: 6.9, name: "Zap 'n Clancy", L: 15.6, acc: '#b6ff3a', acc2: '#b04dff', piece: { x: 6.6, z: -0.72 },
    cast: [
      { slug: 'hick', x: 1.2, z: 0.5, yaw: 0.35 }, { slug: 'biker', x: 2.8, z: -0.75, yaw: 0.2 }, { slug: 'roller-alien', x: 4.0, z: 0.8, yaw: 0.2 }, { slug: 'hobo', x: 5.2, z: -0.6, yaw: 0.15 }, { slug: 'zap', x: 6.4, z: 0.5, yaw: 0.05 }, { slug: 'clancy', x: 7.4, z: 1.0, yaw: -0.05 },
      { slug: 'purple-alien', x: 8.5, z: 0.3, yaw: -0.1 }, { slug: 'alien-warrior', x: 10.3, z: -0.55, yaw: -0.15 }, { slug: 'construction-worker', x: 11.8, z: 0.6, yaw: -0.25 }, { slug: 'officer', x: 13.4, z: -0.1, yaw: -0.35 } ], },
  { game: 'Plutopia', key: 'strays', stop: 4.4, name: 'Strays', L: 10.4, acc: '#ff7ad0', acc2: '#5ce0ff', piece: { x: 4.5, z: -0.95, s: 0.84 }, also: ['Shredworld', 'Rollergirl'], sub: 'Plutopia, Shredworld, Rollergirl',
    cast: [ { slug: 'poacher', x: 1.4, z: -0.4, yaw: 0.3 }, { slug: 'zorp', x: 3.4, z: 0.6, yaw: 0.1 }, { slug: 'poacher-2', x: 6.0, z: -0.6, yaw: 0.1 }, { slug: 'moussa', x: 7.2, z: 0.5, yaw: -0.1 }, { slug: 'rollergirl', x: 8.4, z: 0.6, yaw: -0.3 } ], },
];
