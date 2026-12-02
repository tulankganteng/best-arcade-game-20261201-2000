# Lumen Drift

An original arcade game for the make.fun bounty
**best-arcade-game-20261201-2000** ("Make the best arcade game").

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/tulankganteng/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/tulankganteng/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

## The game

You are the keeper of the last lantern skiff, drifting through a dark star-sea.
Gather the glowing wisps to keep the light alive — each wisp feeds your lantern
and raises your combo — while the void mines drift toward you, hungry for the
light. Survive wave after wave; every wave you clear pays a 100-point bonus,
and the mines get faster and more numerous.

- **Wisp** — 10 points, golden **ember** — 50 points. Each gather in a row
  raises the combo multiplier, up to x5. Taking a hit resets it.
- **Void mine** — costs one of your 3 lantern flames. A short dash (Shift)
  makes you briefly untouchable.
- **Wave** — every 18 seconds the wave number rises and a 100-point bonus lands.

The score sits across the top, your remaining flames in the top-left corner,
the wave number in the top-right, and game over shows your final score next
to your best.

## How to play

| Input | Action |
| --- | --- |
| Mouse | Steer the skiff (it glides toward the pointer) |
| Arrow keys / WASD | Steer |
| Shift | Dash (brief speed burst + invulnerability, recharges) |
| Space / click | Start, restart |
| P / Esc | Pause |

## Run it

No build step, no network, no dependencies. Any static server works:

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in a desktop browser. Sounds are synthesised
live with the Web Audio API; there are no audio files.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, standard library only).
- `game/` — the playable game as static files: `index.html` plus ES modules
  under `game/src/` (`config`, `random`, `world`, `render`, `input`, `sound`,
  `shots`, `main`).
- `screenshots/` — four real renders of the game's own code, staged through
  `?shot=start|play|wave|end` (see `shots.json`).
- `vendor/makefun-game.ts` — the make.fun dossier library, copied from the
  bounty kit unchanged.
- `serve.ts` — a tiny local static server for development.

## Originality

Lumen Drift is an original idea with original art (all drawn in code on a
canvas), original synthesised sounds, and original names. It copies no
commercial game.
