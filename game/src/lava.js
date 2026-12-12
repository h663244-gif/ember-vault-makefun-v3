// Lava channels: a share of floor cells are lava. They run on a visible
// cycle: COOL (walkable dark crust) then HOT (glowing, impassable).
// Water cools a lava cell permanently into walkable basalt.
import { makeRng, shuffle } from './rng.js';

export function lavaPhase(world) {
  const t = world.elapsed % world.level.cycle;
  const hot = t >= world.level.cycle - world.level.hot;
  return { hot, phase: hot ? 'RISING' : 'FALLING', inPhase: hot ? t - (world.level.cycle - world.level.hot) : t, phaseLen: hot ? world.level.hot : world.level.cycle - world.level.hot, cycleT: t };
}

export function lavaRemaining(world) {
  const p = lavaPhase(world);
  return Math.max(0, p.phaseLen - p.inPhase);
}

export function isLavaHot(world, x, y) {
  const cell = world.lava.get(x + ',' + y);
  if (!cell || cell.cooled) return false;
  return lavaPhase(world).hot;
}

export function isLavaCell(world, x, y) {
  const cell = world.lava.get(x + ',' + y);
  return Boolean(cell && !cell.cooled);
}

export function chooseLavaCells(grid, size, fraction, seed, keepClear) {
  const rng = makeRng(seed + 77);
  const candidates = [];
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      if (grid[y][x] !== 0) continue;
      if (keepClear.has(x + ',' + y)) continue;
      candidates.push({ x, y });
    }
  }
  const shuffled = shuffle(candidates, rng);
  const count = Math.max(3, Math.floor(candidates.length * fraction));
  // Prefer cells that form short channels: take a shuffled spread, then
  // grow a few neighbours so lava reads as channels, not confetti.
  const picked = new Map();
  for (const c of shuffled) {
    if (picked.size >= count) break;
    picked.set(c.x + ',' + c.y, { x: c.x, y: c.y, cooled: false });
    if (picked.size < count) {
      const nb = { x: c.x + 1, y: c.y };
      if (grid[nb.y] && grid[nb.y][nb.x] === 0 && !keepClear.has(nb.x + ',' + nb.y)) picked.set(nb.x + ',' + nb.y, { x: nb.x, y: nb.y, cooled: false });
    }
  }
  return picked;
}

export function coolLavaNear(world, cx, cy, radius) {
  let cooled = 0;
  for (const [key, cell] of world.lava) {
    if (cell.cooled) continue;
    if (Math.abs(cell.x - cx) + Math.abs(cell.y - cy) <= radius) { cell.cooled = true; cooled += 1; }
  }
  if (cooled) world.cooledCount += cooled;
  return cooled;
}
