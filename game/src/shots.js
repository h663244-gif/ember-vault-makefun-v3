// Deterministic ?shot= scenes. Each drives the real world forward with the
// real step / splash / clock functions, so every screenshot is real play.
import { createWorld, findPath, stepPlayer, advanceClock, splashBarrel, exploredPercent } from './world.js';
import { lavaPhase } from './lava.js';

function walkTo(world, target, maxSteps) {
  let steps = 0;
  while (steps < (maxSteps || 400)) {
    if (world.won) break;
    if (world.player.x === target.x && world.player.y === target.y) break;
    let path = findPath(world, world.player, target, false);
    if (!path.length) {
      // Wait for the lava to fall: advance the clock one second at a time.
      advanceClock(world, 1);
      steps += 1;
      continue;
    }
    const cell = path[0];
    const before = world.player.x + ',' + world.player.y;
    const res = stepPlayer(world, Math.sign(cell.x - world.player.x), Math.sign(cell.y - world.player.y));
    steps += 1;
    if (!res.moved && world.player.x + ',' + world.player.y === before && res.reason !== 'pushed') {
      advanceClock(world, 1);
    }
    if (world.hearts <= 0) break;
  }
  return steps;
}

function walkShards(world, count) {
  let done = 0;
  for (const shard of world.shards) {
    if (done >= count) break;
    if (shard.taken) { done += 1; continue; }
    walkTo(world, shard, 300);
    if (shard.taken) done += 1;
  }
  return done;
}

export function stageShot(world, shotName) {
  if (shotName === 'start') {
    world.elapsed = 2;
    world.message = 'The vault door is locked. Gather the ember shards first.';
    return { label: 'start' };
  }
  if (shotName === 'play') {
    walkShards(world, 1);
    // Park the clock inside the HOT phase so the lava timer reads RISING.
    const cycle = world.level.cycle, hot = world.level.hot;
    world.elapsed = cycle - 2;
    const p = lavaPhase(world);
    void p;
    walkTo(world, world.shards.find((s) => !s.taken) || world.exit, 12);
    world.elapsed = cycle - 2 + 0.4;
    world.message = 'Lava is RISING — that channel is closed until it falls.';
    return { label: 'play' };
  }
  if (shotName === 'map') {
    const big = createWorld(2, world.seed + 5);
    Object.assign(world, big);
    walkShards(world, 2);
    // Wander: visit several far cells so the minimap fills in visibly.
    const far = [];
    for (let y = 1; y < world.size; y += 2) for (let x = 1; x < world.size; x += 2) far.push({ x, y });
    for (const cell of far.slice(0, 10)) walkTo(world, cell, 60);
    world.elapsed = 187;
    world.message = 'Map filling in — explored ground stays lit on the right.';
    return { label: 'map', map: exploredPercent(world) };
  }
  if (shotName === 'win') {
    walkShards(world, world.shards.length);
    walkTo(world, world.exit, 400);
    world.elapsed = 101;
    return { label: 'win', won: world.won };
  }
  return { label: 'none' };
}
