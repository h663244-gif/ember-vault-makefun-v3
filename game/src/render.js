// Main maze canvas: obsidian walls, basalt floors, glowing lava channels,
// ember shards, water barrels and the vault exit.
import { PALETTE } from './config.js';
import { isLavaCell, isLavaHot, lavaPhase } from './lava.js';
import { exitUnlocked, barrelAt } from './world.js';

export function drawMaze(ctx, world, view, now) {
  const { cell, ox, oy } = view;
  const phase = lavaPhase(world);
  const pulse = 0.5 + 0.5 * Math.sin(now / 260);
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  for (let y = 0; y < world.size; y += 1) {
    for (let x = 0; x < world.size; x += 1) {
      const px = ox + x * cell, py = oy + y * cell;
      if (world.grid[y][x] === 1) {
        ctx.fillStyle = PALETTE.wall;
        ctx.fillRect(px, py, cell, cell);
        ctx.fillStyle = PALETTE.wallTop;
        ctx.fillRect(px, py, cell, Math.max(2, cell * 0.14));
        ctx.fillStyle = 'rgba(255,120,40,0.10)';
        ctx.fillRect(px, py + cell - 2, cell, 2);
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? PALETTE.floor : PALETTE.floorAlt;
        ctx.fillRect(px, py, cell, cell);
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
      }
      const lavaCell = world.lava.get(x + ',' + y);
      if (lavaCell) {
        if (lavaCell.cooled) {
          ctx.fillStyle = PALETTE.cooled;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.strokeStyle = PALETTE.cooledEdge;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 3.5, py + 3.5, cell - 7, cell - 7);
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.font = `bold ${Math.max(9, cell * 0.4)}px sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('❄', px + cell / 2, py + cell / 2 + 1);
        } else if (phase.hot) {
          const glow = 0.75 + 0.25 * pulse;
          ctx.fillStyle = PALETTE.lavaHot;
          ctx.globalAlpha = glow;
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
          ctx.globalAlpha = 1;
          ctx.fillStyle = PALETTE.lavaHotCore;
          const r = Math.max(3, cell * (0.22 + 0.1 * pulse));
          ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, r, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = PALETTE.lavaCool;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.fillStyle = '#ff8a3d';
          ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, Math.max(2, cell * 0.12), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,210,61,0.8)';
          ctx.fillRect(px + cell * 0.3, py + cell * 0.62, cell * 0.4, 2);
        }
      }
      // Hint trail dots.
      if (world.hintPath.some((c) => c.x === x && c.y === y) && world.elapsed < world.hintUntil) {
        ctx.fillStyle = 'rgba(255,215,0,0.9)';
        ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, Math.max(3, cell * 0.14), 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Shards.
  for (const s of world.shards) {
    if (s.taken) continue;
    const px = ox + s.x * cell, py = oy + s.y * cell;
    const bob = Math.sin(now / 300 + s.x) * cell * 0.06;
    ctx.save();
    ctx.translate(px + cell / 2, py + cell / 2 + bob);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = PALETTE.shard;
    const r = cell * 0.30;
    ctx.fillRect(-r, -r, r * 2, r * 2);
    ctx.fillStyle = PALETTE.shardCore;
    const r2 = cell * 0.15;
    ctx.fillRect(-r2, -r2, r2 * 2, r2 * 2);
    ctx.restore();
  }
  // Barrels.
  for (const b of world.barrels) {
    if (b.used) continue;
    const px = ox + b.x * cell, py = oy + b.y * cell;
    ctx.fillStyle = PALETTE.barrel;
    ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.barrelHoop;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px + cell / 2, py + cell / 2, cell * 0.36, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#eaf7ff';
    ctx.font = `bold ${Math.max(9, cell * 0.42)}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('~', px + cell / 2, py + cell / 2);
  }
  // Vault exit.
  const ex = ox + world.exit.x * cell, ey = oy + world.exit.y * cell;
  const open = exitUnlocked(world);
  ctx.fillStyle = open ? PALETTE.exitOpen : PALETTE.exitLocked;
  ctx.globalAlpha = open ? 0.85 + 0.15 * pulse : 0.9;
  ctx.fillRect(ex + 1, ey + 1, cell - 2, cell - 2);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1a0d05';
  ctx.font = `bold ${Math.max(8, cell * 0.26)}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(open ? 'EXIT' : 'LOCK', ex + cell / 2, ey + cell / 2 - cell * 0.12);
  ctx.font = `bold ${Math.max(8, cell * 0.3)}px sans-serif`;
  ctx.fillText(open ? '✦' : '🔒', ex + cell / 2, ey + cell / 2 + cell * 0.22);
  // Player: ember keeper with a glow.
  const p = view.playerPos || world.player;
  const cx = ox + (p.x + 0.5) * cell, cy = oy + (p.y + 0.5) * cell;
  const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cell * 0.9);
  grad.addColorStop(0, 'rgba(255,180,60,0.55)');
  grad.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.player;
  ctx.beginPath(); ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.playerEdge;
  ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = '#3a1503';
  ctx.beginPath(); ctx.arc(cx - cell * 0.11, cy - cell * 0.06, cell * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(cx + cell * 0.11, cy - cell * 0.06, cell * 0.06, 0, Math.PI * 2); ctx.fill();
  // Bump flash on a blocked cell.
  if (world.bump) {
    ctx.strokeStyle = 'rgba(255,90,60,0.9)';
    ctx.lineWidth = 3;
    ctx.strokeRect(ox + world.bump.x * cell + 2, oy + world.bump.y * cell + 2, cell - 4, cell - 4);
  }
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,220,120,${0.06 * world.flash})`;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  }
  void isLavaHot; void isLavaCell;
}
