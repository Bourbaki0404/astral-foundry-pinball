# PACIFIC GRAND '78 — Widebody Boardwalk Mechanical Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**PACIFIC GRAND '78** is an original, 100% offline **Widebody Boardwalk Mechanical Pinball** game featuring dynamic Golden-Hour / Harbor-Storm lighting, twin elevated stainless-steel wireform ramps, a 3D mechanical Lighthouse tower with a sweeping searchlight beam, and 3-ball Harbor Storm Multiball.

## Modular Source Architecture (`game/src/`)
- `src/main.js` — `PinballCabinetApp`, fixed-timestep loop, keyboard & mouse cabinet controls
- `src/table/layout.js` — Widebody geometry, 3-flipper assemblies (dual main + 3rd upper-right flipper), elevated wireform ramp splines, Lighthouse tower & drop-target banks
- `src/physics/solver.js` — 8-substep continuous rigid-body solver, slope gravity, coiled spring plunger, cabinet nudge & tilt-bob
- `src/physics/collisions.js` — Swept segment hits, rotating tapered-flipper angular impulse, pop bumper solenoids, slingshot kickers, drop targets & orbit spinner
- `src/physics/ramps.js` — Elevated ramp gate entry, 3D spline motion (`x, y, z`), and return-feed release
- `src/rules/modes.js` — `BoardwalkRulesEngine`, Skill Shot, flipper-shifted `S-U-N` rollovers (`1X–8X`), Harbor Storm 3-Ball Multiball, Grand Lighthouse Wizard Mode, end-of-ball bonus tally & `localStorage` champions
- `src/render/playfield-art.js` — Widebody 2.5D perspective projection & offscreen honey-maple boardwalk artwork
- `src/render/hardware.js` — Walnut-and-chrome cabinet, ribbed pop bumpers, 3D Lighthouse sculpture, tubular stainless wireform ramps with cross-ties & cast shadows, 3 sculpted flippers, and mirror-chrome pinballs
- `src/render/lighting.js` — Dynamic Golden-Hour / Midnight-Storm GI, volumetric Lighthouse searchlight cone, translucent acrylic inserts, shockwaves & glass glare
- `src/render/dmd.js` — Integrated Amber Dot-Matrix Display (DMD), dark-walnut mission rail HUD & smoked-glass bonus summary
- `src/audio/synth.js` — 100% offline procedural WebAudio solenoid & arcade foley synthesizer
