# Fjordlight — A Day on the Line

An original fishing game for the desktop browser. Plain static files in `game/`, no network requests, no libraries.

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/yunnaysy/fjordlight-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/yunnaysy/fjordlight-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

Built for the [make.fun](https://make.fun) bounty *Make the best fishing game*.

**Play it live:** https://yunnaysy.github.io/fjordlight-fishing/game/

## How to play
- **Aim** with the mouse: the reticle picks the distance and the depth in the underwater cutaway.
- **Hold** the mouse or Space to charge the cast, **release** in the green band for a perfect cast.
- **Wait** through the nibbles (click to twitch the lure, W/S to change depth, R to reel in), then **strike** on the bite.
- **Fight**: hold to reel, ease off before the tension gauge burns red, and steer against a run with A / D.
- Sell the catch, buy tackle (**T**), fill the journal (**J**), and check the day's ledger (**L**).

## Build the hand-in
```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout
- `game/src/` — one job per module: sky, water, fishes, angler, fishing loop, HUD, panels, audio, tackle, species.
- `tools/` — headless screenshot and play-test scripts.

MIT licensed.
