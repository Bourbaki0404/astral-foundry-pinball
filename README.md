# ASTRAL FOUNDRY — Celestial Clockwork Pinball

[![make.fun competition](https://img.shields.io/badge/make.fun-best--pinball--game--20261208--1600-f4d27c?style=flat-square)](https://make.fun/bounty/best-pinball-game-20261208-1600)
[![Offline HTML5 Canvas](https://img.shields.io/badge/HTML5_Canvas-100%25_Offline-38e8ff?style=flat-square)](game/index.html)
[![License: MIT](https://img.shields.io/badge/License-MIT-ff9c2a?style=flat-square)](LICENSE)

**ASTRAL FOUNDRY** is an original, 100% offline HTML5 Canvas arcade pinball game built for make.fun's `best-pinball-game-20261208-1600` competition.

## Features
- **Sub-stepped 2D Rigid-Body Pinball Physics (`game/physics.js`)**: 8-substep swept circle-segment & rotating tapered-flipper angular-velocity impulse physics, ball-to-ball multiball collisions, elevated spline ramp traversal, coiled spring plunger, and table nudge with tilt protection.
- **Full Original Playfield (`game/table.js`)**: Dual chrome-and-gold flippers, 3 celestial pop bumpers (`SOL`, `NOVA`, `FLUX`), 2 active slingshots, 2 elevated translucent glass/neon ramps (`Solar Flare` & `Nebula Forge`), 6 crystal drop targets in 2 banks, top `A-S-T` flipper-shiftable rollover lanes, left-orbit spinner, Eclipse Core multiball lock saucer, left-outlane laser kickback, and center drain with Ball Save.
- **Deep Pinball Ruleset (`game/missions.js`)**: `1X–8X` bonus multiplier ladder, escalating ramp combo chains, bank sweep kickback re-arming, 3-ball **Astral Multiball Frenzy** with 2x Jackpots, Skill Shot bonus, and `localStorage` Hall of Astronomers leaderboard.
- **Procedural WebAudio Synth (`game/audio.js`)**: Offline mechanical solenoid flipper clicks, resonant bumper chimes, slingshot snaps, harmonic ramp sweeps, spinner ticks, and multiball fanfare.
- **High-DPI Celestial Cabinet Renderer (`game/renderer.js`)**: Vector astrolabe & clockwork playfield art, dynamic insert LEDs, ball-under/ball-over elevated ramp depth layering, specular steel pinballs with comet trails, shockwave rings, sparks, floating score popups, and retro amber DMD scoreboard.

## Controls
- **Left Flipper**: `←`, `Z`, `Left Shift`, or on-screen `◄ LEFT`
- **Right Flipper**: `→`, `/`, `Right Shift`, or on-screen `RIGHT ►`
- **Plunger Launch**: Hold & release `Space` or `HOLD TO LAUNCH`
- **Nudge Table**: `↑` or `X` (3 warnings trigger `TILT`)
- **Pause / Mute**: `P` / `M`

## Running Locally
Serve `game/` with any static HTTP server (zero build step, zero external requests) or run:
```bash
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
