[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/imnotripper/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/imnotripper/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — Escape Thanksgiving Dinner

A make.fun bounty entry: https://make.fun/bounty/turkey-run-game-01

You are a turkey on Thanksgiving morning, and the farmer is coming for you.
Run, jump, duck and hide your way from the farmyard to the kitchen door —
and out the other side — before the farmer catches you or the oven does.

## How to play

- **Jump:** `Space`, `↑`, or click / tap the JUMP button (press twice in the
  air for a double jump)
- **Duck / hide:** hold `↓` or the DUCK button (duck behind a hay bale and the
  farmer loses you for a moment)
- **Restart:** `R` or the on-screen button after you are caught or escape

Dodge fences, leap the oven, duck the farmer's thrown carving knives, and
grab corn for bonus points. Getting hit costs a life and lets the farmer
close in — lose all three lives, or let him reach you, and you are dinner.
Make it 1200 m and you escape.

## Run it

No build step, no network. Serve `game/` with any static server and open
`game/index.html` in desktop Chrome, for example:

```sh
node serve.ts
# open http://localhost:8080
```

## What is in here

- `game/` — the game itself: plain HTML, CSS-free canvas rendering and
  vanilla JavaScript modules, one file per job (`main.js` loop and rules,
  `turkey.js` player, `farmer.js` the chasing farmer, `hazards.js` oven,
  knives, fences, hay and corn, `audio.js` synthesised sounds, `render.js`
  drawing and screens, `input.js` keyboard and mouse, `rng.js` the seeded
  random used by the deterministic screenshot scenes).
- `screenshots/` — four real renders of the game (title, a run in play, caught,
  escaped).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with the vendored make.fun
  library (`vendor/makefun-game.ts`).
