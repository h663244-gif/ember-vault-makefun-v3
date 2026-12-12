// Ember Vault rules: movement, lava scorch, ember shards, water barrels,
// the locked vault exit, hints, hearts and fog-of-war exploration.
import { LEVELS } from './config.js';
import { generateMaze, floorCells } from './maze.js';
import { chooseLavaCells, isLavaHot, isLavaCell, coolLavaNear, lavaPhase } from './lava.js';
import { makeRng, shuffle } from './rng.js';

export function createWorld(levelIndex, seed) {
  const level = LEVELS[levelIndex];
  const { grid, size } = generateMaze(level.size, seed);
  const start = { x: 1, y: 1 };
  const exit = { x: size - 2, y: size - 2 };
  const keepClear = new Set([start.x + ',' + start.y, exit.x + ',' + exit.y]);
  // Place shards and barrels far from the start, spread by distance.
  const rng = makeRng(seed + 913);
  const floors = floorCells(grid, size)
    .filter((c) => !keepClear.has(c.x + ',' + c.y))
    .map((c) => ({ ...c, d: Math.abs(c.x - start.x) + Math.abs(c.y - start.y) }))
    .sort((a, b) => b.d - a.d);
  const far = shuffle(floors.slice(0, Math.max(level.shards + level.barrels + 4, Math.floor(floors.length * 0.5))), rng);
  const shards = far.slice(0, level.shards).map((c) => ({ x: c.x, y: c.y, taken: false }));
  // Barrels block their cell until pushed, so only accept a barrel if the
  // maze stays connected (start -> every shard -> exit) with it in place.
  const barrels = [];
  const connectedWith = (placed) => {
    const blocked = new Set(placed.map((b) => b.x + ',' + b.y));
    const seen = new Set([start.x + ',' + start.y]);
    const queue = [{ ...start }];
    while (queue.length) {
      const cur = queue.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx, ny = cur.y + dy, k = nx + ',' + ny;
        if (seen.has(k) || blocked.has(k)) continue;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size || grid[ny][nx] !== 0) continue;
        seen.add(k); queue.push({ x: nx, y: ny });
      }
    }
    return shards.every((s) => seen.has(s.x + ',' + s.y)) && seen.has(exit.x + ',' + exit.y);
  };
  for (const c of far.slice(level.shards)) {
    if (barrels.length >= level.barrels) break;
    const candidate = { x: c.x, y: c.y, used: false };
    if (connectedWith([...barrels, candidate])) barrels.push(candidate);
  }
  for (const s of shards) keepClear.add(s.x + ',' + s.y);
  for (const b of barrels) keepClear.add(b.x + ',' + b.y);
  const lava = chooseLavaCells(grid, size, level.lava, seed, keepClear);
  const world = {
    levelIndex, level, seed, grid, size, start, exit,
    player: { ...start }, lastSafe: { ...start },
    shards, barrels, lava,
    explored: new Set([start.x + ',' + start.y]),
    moves: 0, elapsed: 0, started: false, won: false, paused: false,
    hearts: level.hearts, scorches: 0, cooledCount: 0, splashes: 0,
    collected: 0, message: 'Collect every ember shard to unlock the vault.',
    deadEnd: false, hintPath: [], hintUntil: 0, flash: 0, bump: null,
  };
  revealAround(world);
  return world;
}

export function revealAround(world) {
  const { x, y } = world.player;
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) {
    const nx = x + dx, ny = y + dy;
    if (nx >= 0 && ny >= 0 && nx < world.size && ny < world.size) world.explored.add(nx + ',' + ny);
  }
}

export function exploredPercent(world) {
  return Math.round((world.explored.size / (world.size * world.size)) * 100);
}

export function exitUnlocked(world) { return world.collected >= world.shards.length; }

export function barrelAt(world, x, y) {
  return world.barrels.find((b) => !b.used && b.x === x && b.y === y) || null;
}

export function walkable(world, x, y, ignoreLava) {
  if (x < 0 || y < 0 || x >= world.size || y >= world.size) return false;
  if (world.grid[y][x] !== 0) return false;
  if (!ignoreLava && isLavaHot(world, x, y)) return false;
  return true;
}

// BFS shortest route that respects walls, barrels and the current lava phase.
export function findPath(world, from, to, ignoreLava) {
  if (from.x === to.x && from.y === to.y) return [];
  const key = (c) => c.x + ',' + c.y;
  const prev = new Map([[key(from), null]]);
  const queue = [{ ...from }];
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx, ny = cur.y + dy;
      const k = nx + ',' + ny;
      if (prev.has(k)) continue;
      if (!walkable(world, nx, ny, ignoreLava)) continue;
      if (barrelAt(world, nx, ny)) continue;
      prev.set(k, cur);
      if (nx === to.x && ny === to.y) {
        const path = []; let node = { x: nx, y: ny };
        while (node && !(node.x === from.x && node.y === from.y)) { path.unshift(node); node = prev.get(key(node)); }
        return path;
      }
      queue.push({ x: nx, y: ny });
    }
  }
  return [];
}

export function isDeadEnd(world, x, y) {
  let open = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    if (walkable(world, x + dx, y + dy, true)) open += 1;
  }
  return open <= 1;
}

export function stepPlayer(world, dx, dy) {
  if (world.won || world.paused) return { moved: false, reason: 'stopped' };
  const nx = world.player.x + dx, ny = world.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= world.size || ny >= world.size || world.grid[ny][nx] !== 0) {
    world.bump = { x: nx, y: ny }; return { moved: false, reason: 'wall' };
  }
  const barrel = barrelAt(world, nx, ny);
  if (barrel) {
    const bx = nx + dx, by = ny + dy;
    if (bx < 0 || by < 0 || bx >= world.size || by >= world.size || world.grid[by][bx] !== 0 || barrelAt(world, bx, by)) {
      world.bump = { x: nx, y: ny }; return { moved: false, reason: 'barrel-blocked' };
    }
    // Pushing a barrel onto lava cools that tile for good and uses the barrel.
    if (isLavaCell(world, bx, by)) {
      barrel.used = true;
      const cell = world.lava.get(bx + ',' + by);
      if (cell) cell.cooled = true;
      world.cooledCount += 1; world.splashes += 1;
      world.message = 'The barrel burst on the lava — that channel is cooled for good.';
      world.flash = 2;
      return { moved: false, reason: 'barrel-cooled', cooled: true, sound: 'splash' };
    }
    barrel.x = bx; barrel.y = by;
    world.moves += 1; world.started = true;
    world.message = 'You shove the water barrel along the corridor.';
    return { moved: false, reason: 'pushed', sound: 'push' };
  }
  if (isLavaHot(world, nx, ny)) {
    world.bump = { x: nx, y: ny };
    world.message = 'Lava is RISING — that channel is closed until it falls.';
    return { moved: false, reason: 'lava-hot', sound: 'blocked' };
  }
  if (!isLavaCell(world, nx, ny)) world.lastSafe = { ...world.player };
  world.player = { x: nx, y: ny };
  world.moves += 1; world.started = true; world.hintPath = [];
  revealAround(world);
  const shard = world.shards.find((s) => !s.taken && s.x === nx && s.y === ny);
  if (shard) {
    shard.taken = true; world.collected += 1; world.flash = 2;
    world.message = world.collected >= world.shards.length
      ? 'Last shard! The vault door is unlocked — run for the EXIT.'
      : `Ember shard ${world.collected} of ${world.shards.length} — keep going.`;
    if (world.collected >= world.shards.length) return { moved: true, reason: 'shard', sound: 'unlock' };
    return { moved: true, reason: 'shard', sound: 'shard' };
  }
  if (nx === world.exit.x && ny === world.exit.y) {
    if (!exitUnlocked(world)) {
      world.message = `The vault is locked — ${world.shards.length - world.collected} ember shard(s) still missing.`;
      return { moved: true, reason: 'locked', sound: 'locked' };
    }
    world.won = true;
    world.message = 'The vault opens. You escaped the Ember Vault.';
    return { moved: true, reason: 'won', sound: 'win' };
  }
  world.deadEnd = isDeadEnd(world, nx, ny);
  if (world.deadEnd) world.message = 'Dead end — the lava timer is still running.';
  return { moved: true, reason: 'moved', sound: 'step' };
}

export function splashBarrel(world) {
  if (world.won || world.paused) return { splashed: false };
  const near = world.barrels.find((b) => !b.used && Math.abs(b.x - world.player.x) + Math.abs(b.y - world.player.y) === 1);
  if (!near) { world.message = 'No water barrel beside you. Stand next to one and press Space.'; return { splashed: false }; }
  near.used = true; world.splashes += 1;
  const cooled = coolLavaNear(world, near.x, near.y, 2);
  world.flash = 2;
  world.message = cooled > 0
    ? `Splash! ${cooled} lava tile(s) cooled into safe basalt.`
    : 'Splash! No lava in reach — the water hisses away on bare rock.';
  return { splashed: true, cooled, sound: 'splash' };
}

// Advance the lava clock; if lava rises under the player, scorch them back.
export function advanceClock(world, seconds) {
  const wasHot = lavaPhase(world).hot;
  world.elapsed += seconds;
  const nowHot = lavaPhase(world).hot;
  if (!wasHot && nowHot && isLavaCell(world, world.player.x, world.player.y)) {
    world.scorches += 1; world.hearts -= 1; world.flash = 3;
    world.player = { ...world.lastSafe };
    revealAround(world);
    if (world.hearts <= 0) {
      world.message = 'Scorched out! The level restarts — the shards stay where they fell.';
      return { scorched: true, restarted: true, sound: 'scorch' };
    }
    world.message = 'The lava rose under you! Scorched — back to safe rock.';
    return { scorched: true, restarted: false, sound: 'scorch' };
  }
  return { scorched: false };
}

export function restartLevel(world) {
  const fresh = createWorld(world.levelIndex, world.seed);
  Object.assign(world, fresh);
  world.message = 'Level restarted. The lava clock is running again.';
}

export function showHint(world) {
  const target = world.shards.find((s) => !s.taken) || (exitUnlocked(world) ? world.exit : null);
  if (!target) return [];
  let path = findPath(world, world.player, target, false);
  if (!path.length) path = findPath(world, world.player, target, true);
  world.hintPath = path;
  world.hintUntil = world.elapsed + 6;
  world.message = path.length ? 'Ember trail: follow the glowing dots. A wrong turn still costs time.' : 'No safe route right now — wait for the lava to fall.';
  return path;
}
