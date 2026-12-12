// Kruskal maze generation: walls between odd cells are removed by joining
// disjoint sets, so the result is a perfect maze with a different feel
// from backtracker or Prim mazes. Extra loop openings are then braided in.
import { makeRng, shuffle } from './rng.js';

export function cellKey(x, y) { return x + ',' + y; }

export function generateMaze(size, seed) {
  const rng = makeRng(seed);
  // 1 = wall, 0 = floor. Odd coordinates are rooms.
  const grid = [];
  for (let y = 0; y < size; y += 1) grid.push(new Array(size).fill(1));
  const parent = new Map();
  const find = (k) => {
    let root = k;
    while (parent.get(root) !== root) root = parent.get(root);
    let cur = k;
    while (parent.get(cur) !== root) { const nxt = parent.get(cur); parent.set(cur, root); cur = nxt; }
    return root;
  };
  const union = (a, b) => { parent.set(find(a), find(b)); };
  const rooms = [];
  for (let y = 1; y < size; y += 2) {
    for (let x = 1; x < size; x += 2) {
      grid[y][x] = 0;
      parent.set(cellKey(x, y), cellKey(x, y));
      rooms.push({ x, y });
    }
  }
  const edges = [];
  for (const r of rooms) {
    if (r.x + 2 < size) edges.push({ a: r, b: { x: r.x + 2, y: r.y }, wall: { x: r.x + 1, y: r.y } });
    if (r.y + 2 < size) edges.push({ a: r, b: { x: r.x, y: r.y + 2 }, wall: { x: r.x, y: r.y + 1 } });
  }
  for (const e of shuffle(edges, rng)) {
    if (find(cellKey(e.a.x, e.a.y)) !== find(cellKey(e.b.x, e.b.y))) {
      union(cellKey(e.a.x, e.a.y), cellKey(e.b.x, e.b.y));
      grid[e.wall.y][e.wall.x] = 0;
    }
  }
  // Braid: open some dead-end walls so wrong turns can loop back.
  const deadEnds = [];
  for (let y = 1; y < size - 1; y += 1) {
    for (let x = 1; x < size - 1; x += 1) {
      if (grid[y][x] !== 0) continue;
      const open = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => grid[y + dy][x + dx] === 0).length;
      if (open === 1) deadEnds.push({ x, y });
    }
  }
  for (const d of shuffle(deadEnds, rng).slice(0, Math.floor(deadEnds.length * 0.35))) {
    const walls = [[1, 0], [-1, 0], [0, 1], [0, -1]]
      .map(([dx, dy]) => ({ x: d.x + dx, y: d.y + dy }))
      .filter((w) => w.x > 0 && w.y > 0 && w.x < size - 1 && w.y < size - 1 && grid[w.y][w.x] === 1);
    if (walls.length) { const w = walls[Math.floor(rng() * walls.length)]; grid[w.y][w.x] = 0; }
  }
  return { grid, size, rng };
}

export function floorCells(grid, size) {
  const cells = [];
  for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) if (grid[y][x] === 0) cells.push({ x, y });
  return cells;
}
