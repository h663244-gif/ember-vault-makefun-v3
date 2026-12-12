[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/ember-vault-makefun-v3/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/h663244-gif/ember-vault-makefun-v3/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Ember Vault

Descend into a volcanic vault through 6 seeded chambers. Lava channels
rise and fall on a visible timer, ember shards unlock the vault EXIT, and
water barrels cool lava channels for good — if you can push one there or
splash it in time.

## How to play

- The maze is fully visible on the main canvas. The square marked EXIT
  (LOCK while locked) is the way out.
- The live map in the right-hand panel starts dark and fills in only where
  you have walked (fog of war). The exit appears on the map once its
  neighbourhood has been explored.
- Your run is timed and counted from your first step: time, moves, shards,
  hearts, cooled lava tiles and map percentage are always visible in the
  top bar, with the lava timer beside them.
- Lava is COOL (dark crust, walkable) then HOT (glowing, impassable) on the
  cycle shown in the top bar. If lava rises under you, you are scorched
  back to safe rock and lose a heart. Lose all hearts and the level
  restarts.
- Collect every ember shard to unlock the vault exit. A locked exit can be
  stepped on but will not open until all shards are held.
- Push a water barrel into a lava tile to cool it permanently, or stand
  beside a barrel and press Space to splash it and cool lava within two
  steps. Cooled tiles stay safe basalt for the rest of the level.
- A wrong turn costs time: the lava timer never stops, dead ends are
  announced, and the Hint button shows an ember trail for a few seconds.
- Levels get harder for a reason: bigger mazes, more shards, more lava,
  and faster lava cycles on the later chambers.

## Controls

- Arrow keys or WASD: move one cell (smooth slide).
- Click any reachable square: the keeper walks the shortest safe route there.
- Space: splash the water barrel beside you. H: hint. R: restart the level.
  N: new maze (new seed). P: pause. M: sound on/off.
- Buttons: Splash, Hint, Restart, New maze, Pause, Sound, and level select 1–6.

## Features

- 6 levels, seeded Kruskal mazes with braided loops; barrels are only
  placed where the maze stays connected with them in place.
- Rising/falling lava channels on a visible per-level timer, with scorch
  knockback to the last safe rock.
- Ember shards that gate the vault exit, pushable/splashable water barrels
  that permanently cool lava, hearts, and a 1–4 star finish.
- Fog-of-war minimap, HUD timer / move / shard / heart / map counters,
  lava timer bar, click-to-walk pathfinding, dead-end feedback, pause.
- WebAudio oscillator sounds only — no audio files, no network requests.
- Deterministic screenshot scenes via `?shot=start|play|map|win`.

## How to run

Serve `game/` with any static server and open `index.html` in desktop
Chrome, for example:

```
python3 -m http.server 8080 --directory game
```

Then open http://localhost:8080/ in the browser. No build step.

## How the screenshots were taken

Each screenshot is a real render of this game's own code in headless
Chrome at 1280×720, driven over the Chrome DevTools Protocol by a capture
script that loads `game/index.html?shot=...` for each scene, waits for the
game to draw, and saves the viewport as a JPEG. The scenes stage a fresh
seeded world and play the real rules forward (scripted moves through the
same step function real play uses, with the lava clock driven by the same
advance function), so each frame is what real play looks like. No
screenshot was edited or composited.

## How to run main.ts locally

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` there with the kit's `buildDossier` library.

## Structure

- `game/index.html` — page, layout, HUD, lava timer bar, panels and buttons.
- `game/src/config.js` — levels, palette, stars and time formatting.
- `game/src/rng.js` — seeded random numbers.
- `game/src/maze.js` — maze generation (Kruskal + braid).
- `game/src/lava.js` — lava cycle phases, lava channels, permanent cooling.
- `game/src/world.js` — rules: movement, shards, barrels, exit, hints, scorch.
- `game/src/input.js` — keyboard, click-to-walk and buttons.
- `game/src/render.js` — main maze canvas drawing.
- `game/src/minimap.js` — fog-of-war minimap drawing.
- `game/src/audio.js` — WebAudio oscillator sounds.
- `game/src/shots.js` — deterministic `?shot=` scenes.
- `game/src/main.js` — boot, game loop, HUD, overlays and level flow.
- `main.ts` — hand-in program: copies the game and screenshots, writes the dossier.
- `vendor/makefun-game.ts` — the kit's dossier library, copied unchanged.
