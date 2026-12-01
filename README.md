# LANTERNFALL

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sunxi123987/makefun-arcade-game/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

**LANTERNFALL** — keep the last lantern lit. An original arcade game built for the [make.fun best arcade game bounty](https://make.fun/c/best-arcade-game-20261201-2000).

You are the keeper of the last lantern in a dark void. Shadow wisps, darters, splitters and gloom brutes drift in from the edges in escalating waves, and only your light bolts hold them back. Chain kills to raise your combo multiplier, grab embers for score, star shards for power-ups (spread shot, rapid fire, aegis shield), and hearts to relight a lost flame.

## Play

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then open http://localhost:8080
```

No network requests, no build step — every file the game loads lives under `game/`.

| Control | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Hold click | Fire light bolts |
| SHIFT | Dash |
| P | Pause |
| M | Mute |
| Enter / R | Start / restart |

Score sits at the top, lives (lantern flames) in the top-left corner, the wave number and ember count in the top-right, and game over shows the final score.

## Layout

- `game/` — the playable game (static files): `index.html` plus `src/` modules (`config`, `random`, `audio`, `input`, `world`, `render`, `shots`, `main`).
- `screenshots/` — 4 real renders of the game in a browser (title, wave 3, wave 7, game over).
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored `vendor/makefun-game.ts`.
- `serve.ts` — a tiny static server for local play-testing.
- `shots.json` — the four screenshot scenes (`?shot=start|play|late|end&seed=20261201`).

Verify the hand-in locally:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Two runs write byte-identical output.

## License

MIT — see [LICENSE](LICENSE).
