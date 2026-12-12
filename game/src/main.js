// Ember Vault boot: game loop, HUD, overlays, level flow and the
// window.EMBER_VAULT handle used by scripted play-tests.
import { LEVELS, formatTime, starsFor } from './config.js';
import { createWorld, stepPlayer, splashBarrel, restartLevel, showHint, exploredPercent, exitUnlocked, advanceClock } from './world.js';
import { lavaPhase, lavaRemaining } from './lava.js';
import { drawMaze } from './render.js';
import { drawMinimap } from './minimap.js';
import { bindInput } from './input.js';
import { playSound, setMuted, isMuted } from './audio.js';
import { stageShot } from './shots.js';
import { findPath } from './world.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
let levelIndex = 0;
let seedBase = 20261212;
let world = createWorld(levelIndex, seedBase + levelIndex * 101);
let view = { cell: 32, ox: 0, oy: 0, playerPos: null, from: null, slideStart: 0 };
let slide = null;
let lastTick = performance.now();
let lavaWasHot = false;
let shotStaged = false;

const canvas = document.getElementById('maze-canvas');
const ctx = canvas.getContext('2d');
const mini = document.getElementById('minimap');
const $ = (id) => document.getElementById(id);

function computeView() {
  const size = world.size;
  const cell = Math.max(16, Math.floor(Math.min((canvas.width - 16) / size, (canvas.height - 16) / size)));
  view.cell = cell;
  view.ox = Math.floor((canvas.width - cell * size) / 2);
  view.oy = Math.floor((canvas.height - cell * size) / 2);
}

function slidePos(now) {
  if (!slide) return world.player;
  const t = Math.min(1, (now - slide.start) / 110);
  const e = 1 - Math.pow(1 - t, 2);
  const pos = { x: slide.from.x + (slide.to.x - slide.from.x) * e, y: slide.from.y + (slide.to.y - slide.from.y) * e };
  if (t >= 1) slide = null;
  return pos;
}

function doStep(dx, dy) {
  if (world.won) return { moved: false };
  const from = { ...world.player };
  const res = stepPlayer(world, dx, dy);
  if (res.sound) playSound(res.sound);
  if (res.moved && (world.player.x !== from.x || world.player.y !== from.y)) {
    slide = { from, to: { ...world.player }, start: performance.now() };
  }
  if (world.flash > 0) setTimeout(() => { world.flash = 0; }, 350);
  world.bump = res.moved ? null : world.bump;
  if (!res.moved) setTimeout(() => { world.bump = null; }, 220);
  updateHud();
  if (world.won) showWin();
  return res;
}

function doSplash() {
  const res = splashBarrel(world);
  if (res.sound) playSound(res.sound);
  if (res.splashed) setTimeout(() => { world.flash = 0; }, 350);
  updateHud();
  return res;
}

function updateHud() {
  $('hud-level').textContent = `L${world.levelIndex + 1}/6 · ${world.level.name}`;
  $('hud-time').textContent = formatTime(world.elapsed);
  $('hud-moves').textContent = String(world.moves);
  $('hud-shards').textContent = `${world.collected}/${world.shards.length} ◆`;
  $('hud-hearts').textContent = '♥'.repeat(Math.max(0, world.hearts)) + '♡'.repeat(Math.max(0, world.level.hearts - world.hearts));
  $('hud-map').textContent = exploredPercent(world) + '%';
  $('hud-cooled').textContent = String(world.cooledCount);
  const phase = lavaPhase(world);
  const lavaEl = $('hud-lava');
  lavaEl.textContent = `LAVA ${phase.phase} ${Math.ceil(lavaRemaining(world))}s`;
  lavaEl.className = phase.hot ? 'lava hot' : 'lava cool';
  $('lava-bar-fill').style.width = ((phase.cycleT / world.level.cycle) * 100).toFixed(1) + '%';
  $('lava-bar-fill').className = phase.hot ? 'hot' : 'cool';
  $('msg').textContent = world.message;
  $('exit-state').textContent = exitUnlocked(world) ? 'VAULT UNLOCKED — go to EXIT' : `VAULT LOCKED — ${world.shards.length - world.collected} shard(s) left`;
  $('exit-state').className = exitUnlocked(world) ? 'open' : 'locked';
  $('btn-hint').textContent = 'Hint (H)';
  $('btn-sound').textContent = isMuted() ? 'Sound: off (M)' : 'Sound: on (M)';
}

function showWin() {
  const stars = starsFor(world);
  $('win-stats').textContent = `${formatTime(world.elapsed)} · ${world.moves} moves · ${world.collected}/${world.shards.length} shards · map ${exploredPercent(world)}% · ${world.scorches} scorch(es)`;
  $('win-stars').textContent = '★'.repeat(stars) + '☆'.repeat(4 - stars);
  $('overlay').style.display = 'flex';
  $('overlay-title').textContent = levelIndex >= 5 ? 'THE CORE IS YOURS' : 'VAULT OPENED';
  $('overlay-sub').textContent = levelIndex >= 5
    ? 'You cleared every chamber of the Ember Vault.'
    : 'The vault door swings open. The next chamber burns hotter.';
  $('btn-next').textContent = levelIndex >= 5 ? 'Play again' : 'Next level';
}

function hideOverlay() { $('overlay').style.display = 'none'; }

function loadLevel(idx, seed) {
  levelIndex = idx;
  world = createWorld(idx, seed);
  slide = null; lavaWasHot = lavaPhase(world).hot;
  computeView(); hideOverlay(); updateHud();
}

function frame(now) {
  const dt = Math.min(0.1, (now - lastTick) / 1000);
  lastTick = now;
  if (!world.paused && !world.won && world.started && !shotStaged) {
    const res = advanceClock(world, dt);
    if (res.sound) playSound(res.sound);
    if (res.restarted) { restartLevel(world); slide = null; computeView(); }
    const hot = lavaPhase(world).hot;
    if (hot && !lavaWasHot) playSound('lava');
    lavaWasHot = hot;
  }
  if (shotStaged) {
    // Staged scenes are frozen tableaux: do not advance the clock.
  } else if (world.flash > 0) {
    world.flash = Math.max(0, world.flash - dt * 6);
  }
  view.playerPos = slidePos(now);
  computeView();
  drawMaze(ctx, world, view, now);
  drawMinimap(mini, world);
  updateHud();
  requestAnimationFrame(frame);
}

const hooks = {
  step: doStep,
  splash: doSplash,
  restart: () => { restartLevel(world); slide = null; computeView(); updateHud(); },
  nextSeed: () => { seedBase += 17; loadLevel(levelIndex, seedBase + levelIndex * 101); },
  hint: () => { const p = showHint(world); playSound('shard'); updateHud(); return p; },
  pause: () => { world.paused = !world.paused; $('btn-pause').textContent = world.paused ? 'Resume (P)' : 'Pause (P)'; updateHud(); },
  mute: () => { setMuted(!isMuted()); updateHud(); },
  message: (m) => { world.message = m; updateHud(); },
};
bindInput(() => world, hooks, canvas, () => view);

// Buttons.
$('btn-start').addEventListener('click', () => { $('start-screen').style.display = 'none'; world.started = true; });
$('btn-start2').addEventListener('click', () => { $('start-screen').style.display = 'none'; world.started = true; });
$('btn-new').addEventListener('click', hooks.nextSeed);
$('btn-hint').addEventListener('click', hooks.hint);
$('btn-restart').addEventListener('click', hooks.restart);
$('btn-pause').addEventListener('click', hooks.pause);
$('btn-sound').addEventListener('click', hooks.mute);
$('btn-splash').addEventListener('click', doSplash);
$('btn-next').addEventListener('click', () => { hideOverlay(); if (levelIndex >= 5) loadLevel(0, seedBase + 31); else loadLevel(levelIndex + 1, seedBase + (levelIndex + 1) * 101); });
$('btn-replay').addEventListener('click', () => { hideOverlay(); loadLevel(levelIndex, world.seed); });
$('btn-level-prev').addEventListener('click', () => loadLevel((levelIndex + 5) % 6, seedBase + ((levelIndex + 5) % 6) * 101));
$('btn-level-next').addEventListener('click', () => loadLevel((levelIndex + 1) % 6, seedBase + ((levelIndex + 1) % 6) * 101));
$('btn-how').addEventListener('click', () => { $('howto').style.display = $('howto').style.display === 'none' ? 'block' : 'none'; });

// Level select.
document.querySelectorAll('#level-bar button[data-level]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const idx = Number(btn.dataset.level);
    loadLevel(idx, seedBase + idx * 101);
  });
});

// Deterministic screenshot scenes: stage, then freeze the clock and clear animation state.
if (shotName) {
  const info = stageShot(world, shotName);
  if (shotName === 'map') { /* stageShot swapped the world in place */ }
  world.started = true;
  world.flash = 0;
  levelIndex = world.levelIndex;
  slide = null; world.bump = null; world.hintPath = [];
  shotStaged = true;
  $('start-screen').style.display = 'none';
  if (shotName === 'win' && world.won) showWin();
  void info;
  // Rebind: stageShot may have replaced world object fields; keep hooks using live world variable via closure is stale,
  // so refresh the exposed handle below; input hooks close over `world` variable, not the object, so they stay live.
}

computeView();
updateHud();
requestAnimationFrame(frame);

window.EMBER_VAULT = {
  getWorld: () => world,
  findPath: (from, to) => findPath(world, from, to, false),
  stepPlayer: (w, dx, dy) => stepPlayer(w, dx, dy),
  advanceClock: (w, s) => advanceClock(w, s),
  splashBarrel: (w) => splashBarrel(w),
  exploredPercent: (w) => exploredPercent(w),
  createWorld,
  levels: LEVELS,
};
