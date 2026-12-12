// Fog-of-war minimap: only explored cells are drawn; the rest stays dark.
// The vault exit appears once its neighbourhood has been explored.
import { PALETTE } from './config.js';
import { exitUnlocked } from './world.js';

export function drawMinimap(canvas, world) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  ctx.fillStyle = '#0d0603';
  ctx.fillRect(0, 0, W, H);
  const cell = Math.min(W / world.size, H / world.size);
  const ox = (W - cell * world.size) / 2, oy = (H - cell * world.size) / 2;
  for (let y = 0; y < world.size; y += 1) {
    for (let x = 0; x < world.size; x += 1) {
      if (!world.explored.has(x + ',' + y)) continue;
      const px = ox + x * cell, py = oy + y * cell;
      if (world.grid[y][x] === 1) ctx.fillStyle = '#4a2c1a';
      else if (world.lava.get(x + ',' + y) && !world.lava.get(x + ',' + y).cooled) ctx.fillStyle = '#c22e05';
      else if (world.lava.get(x + ',' + y)) ctx.fillStyle = PALETTE.cooled;
      else ctx.fillStyle = '#6b4423';
      ctx.fillRect(px, py, Math.ceil(cell), Math.ceil(cell));
    }
  }
  for (const s of world.shards) {
    if (s.taken || !world.explored.has(s.x + ',' + s.y)) continue;
    ctx.fillStyle = PALETTE.shard;
    ctx.fillRect(ox + s.x * cell, oy + s.y * cell, Math.ceil(cell), Math.ceil(cell));
  }
  const nearExit = [...world.explored].some((k) => {
    const [x, y] = k.split(',').map(Number);
    return Math.abs(x - world.exit.x) + Math.abs(y - world.exit.y) <= 1;
  });
  if (nearExit) {
    ctx.fillStyle = exitUnlocked(world) ? PALETTE.exitOpen : '#c8ccd4';
    ctx.fillRect(ox + world.exit.x * cell, oy + world.exit.y * cell, Math.ceil(cell), Math.ceil(cell));
  }
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath();
  ctx.arc(ox + (world.player.x + 0.5) * cell, oy + (world.player.y + 0.5) * cell, Math.max(3, cell * 0.5), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1a0d05'; ctx.lineWidth = 1; ctx.stroke();
}
