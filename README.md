[![make.fun contest](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![make.fun rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/icandoitone/makefun-best-spot-the-difference-game-20261216-0400-01/rank.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)
[![make.fun reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/icandoitone/makefun-best-spot-the-difference-game-20261216-0400-01/reward.svg)](https://make.fun/c/best-spot-the-difference-game-20261216-0400)

# The Clockwork Conservatory

A spot-the-difference hunt through three brass-and-glass rooms. Two near-identical
pictures hang side by side; somewhere between them a cat has wandered off its cushion,
a lantern has gone out, Saturn has lost its ring. Find every quiet change before the
clock runs out.

![The Orchid Gallery mid-hunt: three differences ringed, four still hiding](screenshots/1-cover.jpg)

## The rooms

1. **The Dawn Glasshouse** — morning light, warm brass, 5 differences, 90 seconds.
2. **The Orchid Gallery** — violet dusk, fireflies and a sleeping cat, 7 differences, 110 seconds.
3. **The Midnight Orrery** — a turning brass sky, 9 differences, 130 seconds.

## How to play

- Click either picture where the two differ. A correct find rings the spot on both
  pictures with a golden marker and a tick.
- Finds in a row build a **combo**: each one is worth more than the last.
- A wrong click costs **5 seconds** and 50 points, and breaks the combo.
- Stuck? A **hint** (3 per room, −150 points) draws a glimmering brass ring around
  one of the remaining differences.
- Clearing a room banks a time bonus and earns up to three stars. Clear all three
  rooms for a final score and a conservatory rank, from Wandering Visitor to
  Master of the Conservatory.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Click a picture to mark a difference |
| Arrow keys / WASD | Move the keyboard crosshair |
| Space / Enter | Mark at the crosshair |
| Tab | Swap the crosshair to the other picture |
| H | Use a hint |
| P / Esc | Pause |
| R | Restart the room |
| M | Sound on/off |

## Running it

The game is plain static files with no build step and no network requests. Serve the
`game/` folder with any static server, or use the bundled one (Node 22):

```sh
node serve.ts        # then open http://localhost:8080
```

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to `/output`
(or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with the vendored library in
`vendor/makefun-game.ts`.

## Tech notes

- Every picture is painted procedurally on a `<canvas>` from shapes — gears, glass
  arches, orchids, koi, an orrery — so there are no image assets to load. Each room
  is drawn twice, with a handful of details flipped between the two panels; those
  flips are the differences.
- Sound is synthesised with WebAudio oscillators: glassy chimes that rise with your
  combo, a wooden knock for misses, a ticking clock under time pressure, and a small
  fanfare at the end. No audio files.
- Source is split by job: `game/src/scenes.js` (rooms and difference spots),
  `game/src/paint.js` (the procedural painting), `game/src/audio.js` (synthesised
  sound) and `game/src/main.js` (state, input, HUD, screens and effects).
- Screenshot scenes are staged with `?shot=cover|title|hint|win` (see `shots.json`),
  which sets up a real mid-game state for the camera.
