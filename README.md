# Emberfall — Survive the Ashen Wilds

[![bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Berthold-tech/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Berthold-tech/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete, original 2D survival game that plays offline in a desktop browser
from static files. Built for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).

## The game

You are the last survivor of Emberfall, a valley gone to ash and wolves.
Gather by day, build before dark, and live through five nights.

- **Gather** — chop pines for wood, mine rocks for stone, pick berries, pull fiber.
- **Craft** — campfire, torch, wooden spear, bandages, roast berries, cook meat.
- **Survive** — health and hunger drain; eat to live. Wolves hunt at night,
  driven off by firelight and a sharp spear.
- **Day and night** — a 100-second cycle: daylight for gathering, dusk as a
  warning, night under lantern light. Survive to the dawn of Day 6 to win.

## Controls

| Keys | Action |
| --- | --- |
| WASD / Arrows | Move |
| E (hold) | Gather / chop / mine |
| Space | Attack with the equipped weapon |
| C | Crafting menu (click a row or press its number) |
| 1 / 2 / 3 | Equip axe / spear / torch |
| 4 | Use bandage (+30 health) |
| 5 / 6 / 7 | Eat berries / roast berries / cooked meat |
| F | Feed the campfire with wood |
| P | Pause · M — mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no libraries — plain canvas and WebAudio
synth sound effects. The game is deterministic per seed
(`?seed=1`, and `?shot=start|day|night|craft` stages a scene for screenshots).

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `/output/dossier.json` with the vendored make.fun
library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Files

- `game/` — the playable game (`index.html` + `src/`: one file per system)
- `screenshots/` — 4 real renders of the game (day, night, crafting, title)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `main.ts` — the hand-in program · `serve.ts` — local static server
- `shots.json` — how each screenshot was staged
