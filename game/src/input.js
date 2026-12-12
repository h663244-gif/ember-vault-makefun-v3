// Keyboard and mouse: arrows/WASD step, Space splashes a barrel, click a
// reachable cell to walk the shortest route there.
import { findPath } from './world.js';

export function bindInput(getWorld, hooks, canvas, viewOf) {
  let walkQueue = [];
  const dirs = {
    ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
    ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  };
  function doStep(dx, dy) {
    walkQueue = [];
    const res = hooks.step(dx, dy);
    return res;
  }
  window.addEventListener('keydown', (ev) => {
    if (ev.code === 'Space') { ev.preventDefault(); hooks.splash(); return; }
    if (ev.code === 'KeyR') { hooks.restart(); return; }
    if (ev.code === 'KeyN') { hooks.nextSeed(); return; }
    if (ev.code === 'KeyH') { hooks.hint(); return; }
    if (ev.code === 'KeyP') { hooks.pause(); return; }
    if (ev.code === 'KeyM') { hooks.mute(); return; }
    const d = dirs[ev.code];
    if (!d) return;
    ev.preventDefault();
    doStep(d[0], d[1]);
  });
  canvas.addEventListener('click', (ev) => {
    const world = getWorld();
    const rect = canvas.getBoundingClientRect();
    const view = viewOf();
    const x = Math.floor((ev.clientX - rect.left - view.ox) / view.cell);
    const y = Math.floor((ev.clientY - rect.top - view.oy) / view.cell);
    if (x < 0 || y < 0 || x >= world.size || y >= world.size) return;
    const path = findPath(world, world.player, { x, y }, false);
    if (!path.length) {
      hooks.message('No safe route there right now — wait for the lava to fall, or cool a channel.');
      return;
    }
    walkQueue = path.map((c) => ({ cell: c }));
    const stepCells = () => {
      if (!walkQueue.length) return;
      const live = getWorld();
      const target = walkQueue[0].cell;
      const dx = Math.sign(target.x - live.player.x);
      const dy = Math.sign(target.y - live.player.y);
      const res = hooks.step(dx, dy);
      if (res && res.moved) { walkQueue.shift(); if (walkQueue.length) setTimeout(stepCells, 90); }
      else walkQueue = [];
    };
    stepCells();
  });
  return { clearWalk: () => { walkQueue = []; } };
}
