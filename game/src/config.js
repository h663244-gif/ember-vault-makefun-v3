// Ember Vault: level tuning, palette and scoring. Original volcanic theme.
export const LEVELS = [
  { name: 'Cinder Gate', size: 9, shards: 2, barrels: 2, lava: 0.10, cycle: 14, hot: 5, hearts: 3, par: 30 },
  { name: 'Ash Gallery', size: 11, shards: 3, barrels: 2, lava: 0.14, cycle: 13, hot: 5, hearts: 3, par: 40 },
  { name: 'Magma Halls', size: 13, shards: 3, barrels: 3, lava: 0.18, cycle: 12, hot: 5, hearts: 3, par: 55 },
  { name: 'Obsidian Deep', size: 15, shards: 4, barrels: 3, lava: 0.22, cycle: 11, hot: 5, hearts: 3, par: 70 },
  { name: 'Firefall Vault', size: 17, shards: 4, barrels: 3, lava: 0.26, cycle: 10, hot: 4, hearts: 3, par: 85 },
  { name: 'Core Chamber', size: 19, shards: 5, barrels: 4, lava: 0.30, cycle: 10, hot: 4, hearts: 3, par: 100 },
];

export const PALETTE = {
  bg: '#160b08',
  panel: '#241209',
  panelEdge: '#6b2d12',
  wall: '#170c05',
  wallTop: '#a05a22',
  floor: '#5e3822',
  floorAlt: '#6b4128',
  lavaHot: '#ff3d00',
  lavaHotCore: '#ffd23d',
  lavaCool: '#7a1e05',
  cooled: '#3d6b7a',
  cooledEdge: '#7fd4e8',
  shard: '#ffb300',
  shardCore: '#fff3c4',
  barrel: '#2f7fb8',
  barrelHoop: '#c9e8ff',
  player: '#ffe9a8',
  playerEdge: '#ff7a00',
  exitLocked: '#8a8f98',
  exitOpen: '#ffd700',
  text: '#ffe8cf',
  muted: '#d8a878',
  danger: '#ff5a3c',
  good: '#7ddb6a',
};

export function starsFor(world) {
  let stars = 1;
  if (world.moves <= world.level.par) stars += 1;
  if (world.hearts === world.level.hearts && world.scorches === 0) stars += 1;
  if (world.elapsed <= world.level.par * 2) stars += 1;
  return Math.min(4, stars);
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
}
