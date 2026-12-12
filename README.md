# LANTERN DEEP

[![Bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Rank](https://make.fun/badge/best-maze-game-20261212-1200/atomicbyte2-ai/lantern-deep-maze-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)
[![Reward](https://make.fun/badge/best-maze-game-20261212-1200/atomicbyte2-ai/lantern-deep-maze-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200)

A flooded-catacomb maze game. You are the lantern-keeper diving twelve named
vaults, 365 metres to the bottom. Oil is light, light is the map: your
lantern burns oil as you walk, so the light radius — and the parchment chart
it inks — shrinks with every wrong turn. Reach each vault's chartreuse exit
sluice before the flood timer runs out.

## How to play

- **WASD / arrow keys** move; **click a tile** to auto-walk along the chart.
- **1** flare (lights 11 tiles, fills the chart, draws wardens),
  **2** chalk mark (marks a junction on the chart),
  **3** pump charge (drains a flooded shortcut).
  Rune keys open rune gates automatically when you step into them.
- **M** big chart, **Esc** pause, **R** retry vault, **B** vault board.
- Oil flasks refill the lantern; relics and the chart fragment (exit bearing)
  hide in side passages. Dead ends cost oil and time and count as wrong
  turns. Drowned wardens pathfind toward your light — a catch costs 15% oil
  and throws you back to the last junction.

## Features

- 12 named vaults on a difficulty ladder, each adding one named rule: braid
  loops, rising water, one-way currents, rune gates, wardens, collapsing
  bridges, flooded shortcuts, darkness.
- Fog-of-war chart that fills as you go: visited trail, found dead ends,
  chalk marks, spotted keys/flasks/relics, seen exit.
- Timed and counted runs: run timer vs par, flood countdown, oil %, keys,
  relics, steps, wrong turns, near misses, grades S–D, results table.
- 4 route-changing tools, 6 named traps, 76 relics, 20 wardens.
- Deterministic vaults via `?seed=N`; screenshot states via `?shot=cover|route|board|results`.

Serve `game/` with any static server (for example `node dev/serve.mjs`) and
open it in a desktop browser. No network, no build step, no libraries.
