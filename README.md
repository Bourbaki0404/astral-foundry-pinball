# PACIFIC GRAND '78 — Golden-Hour Boardwalk Mechanical Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**PACIFIC GRAND '78** is an original, 100% offline **2.5D sunlit mechanical boardwalk arcade pinball game** built for make.fun's `best-pinball-game-20261208-1600` competition.

## Features
- **Sunlit Lacquered Maple Woodgrain & Walnut-Chrome 2.5D Cabinet (`game/renderer.js`)**: Projects logical playfield coordinates and 3D height (`z`) into a realistic arcade pinball perspective with procedural honey-maple woodgrain, vintage silk-screened boardwalk art, walnut 3D side walls, brushed chrome lockdown bar, diagonal glass glare sheen, and crisp cast shadows on the maple deck.
- **3D Mechanical Lighthouse Toy & 3-Flipper Layout (`game/table.js`)**: Red-and-white striped **Grand Lighthouse Beacon** with a rotating golden spotlight beam and 5-hit charge ring triggering **Harbor Frenzy 3-Ball Multiball**, **3rd upper-right mini-flipper** for cross-table ramp combos, twin **stainless-steel wireform ramps** (`Boardwalk Loop` & `Pier Express`) on bolted steel stanchions, vintage enamel mushroom pop bumpers (`SURF`, `WAVE`, `GOLD`), white-rubber striped slingshots, 6 pier drop targets, top `S-U-N` rollovers, left-orbit spinner, and laser kickback.
- **Sub-stepped Continuous 2D Rigid-Body Physics (`game/physics.js`)**: 8-substep swept circle-segment & rotating tapered-flipper angular-velocity impulse physics, ball-to-ball multiball collisions, 3D ramp elevation splines, coiled steel plunger, and table nudge with tilt-bob protection.
- **Deep Boardwalk Ruleset & Procedural WebAudio (`game/missions.js`, `game/audio.js`)**: `1X–8X` bonus multiplier ladder, Harbor Frenzy 3-Ball Multiball with 2x Jackpots, Skill Shot, Ball Save, `localStorage` Boardwalk Champions leaderboard, and 100% offline procedural WebAudio foley & arcade synth.
