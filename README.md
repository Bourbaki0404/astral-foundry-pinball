# MAGMA REACTOR — 2.5D Volcanic Forge Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Bourbaki0404/astral-foundry-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**MAGMA REACTOR** is an original, 100% offline **2.5D HTML5 Canvas volcanic-forge arcade pinball game** built for make.fun's `best-pinball-game-20261208-1600` competition.

## Features
- **True 2.5D Perspective Renderer (`game/renderer.js`)**: Projects logical playfield coordinates and 3D elevation (`z`) into an angled arcade pinball cabinet with 3D metallic sidewalls, chrome lockdown bar, diagonal glass reflection sheen, sculpted 3D-extruded pop bumpers, and separated ball drop shadows when climbing elevated ramps.
- **Central 3D Mechanical Boss & 3-Flipper Layout (`game/table.js`)**: Smash the rotating armored **Magma Core Reactor Boss** (5-hit shield -> **Core Meltdown 3-Ball Multiball**), chain shots with the **3rd upper-right cross-shot flipper**, ride **twin 3D chrome-wireform & neon-glass ramps** (`Lava Loop` & `Cryo Turbine`) with cast shadows and support posts, sweep 6 thermal drop targets, spin the left-orbit spinner, and light `M-A-G` top rollovers.
- **Sub-stepped Continuous 2D Rigid-Body Physics (`game/physics.js`)**: 8-substep swept circle-segment & rotating tapered-flipper angular-velocity impulse physics, ball-to-ball multiball collisions, 3D ramp spline elevation, coiled spring plunger, and table nudge with tilt protection.
- **Deep Pinball Ruleset & Procedural WebAudio (`game/missions.js`, `game/audio.js`)**: `1X–8X` bonus multiplier ladder, Core Meltdown 3-ball multiball with 2x Jackpots, Skill Shot, Ball Save, laser kickback, `localStorage` high scores, and 100% offline procedural WebAudio SFX.

## Controls
- **Left Flipper**: `←`, `Z`, `Left Shift`, or `◄ LEFT`
- **Right + 3rd Upper Flipper**: `→`, `/`, `Right Shift`, or `RIGHT ►`
- **Plunger Launch**: Hold & release `Space` or `HOLD TO LAUNCH`
- **Table Nudge**: `↑` or `X` (3 warnings trigger `TILT`)
- **Pause / Audio**: `P` / `M`
