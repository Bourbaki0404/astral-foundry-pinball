/**
 * src/main.js — Application entry point, fixed-timestep loop, input bindings,
 * and scene orchestration for PACIFIC GRAND '78 Widebody Boardwalk Pinball.
 */

import { buildBoardwalkGeometry } from './table/layout.js';
import { createPinball, stepSubsteppedPhysics, applyCabinetNudgeAndTiltBob } from './physics/solver.js';
import {
  BoardwalkRulesEngine,
  evaluatePlungerSkillShot,
  advanceSunRollovers,
  advancePierDropTargets,
  triggerHarborStormMultiball,
  triggerGrandLighthouseWizard,
  saveChampionScore,
} from './rules/modes.js';
import { PinballSolenoidSynth } from './audio/synth.js';
import { STAGE_WIDTH, STAGE_HEIGHT, buildPlayfieldArtworkCanvas } from './render/playfield-art.js';
import {
  drawWidebodyPerspectiveCabinet,
  drawPlayfieldRailsAndApron,
  drawMechanicalBumpersAndTargets,
  drawLighthouseTowerSculpture,
  drawElevatedWireformRamps,
  drawSculptedFlippers,
  drawChromePinballs,
  drawCoiledSpringPlunger,
} from './render/hardware.js';
import {
  renderDynamicGeneralIllumination,
  renderLighthouseSearchlight,
  renderInsertGlowAndFlashers,
  renderPlayfieldGlassGlare,
} from './render/lighting.js';
import {
  renderAmberDotMatrixDisplay,
  renderCabinetRailHud,
  renderSmokedGlassBonusSummary,
} from './render/dmd.js';

export class PinballCabinetApp {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(STAGE_WIDTH * this.dpr);
    this.canvas.height = Math.round(STAGE_HEIGHT * this.dpr);

    this.playfieldArt = buildPlayfieldArtworkCanvas();
    this.audio = new PinballSolenoidSynth();
    this.rules = new BoardwalkRulesEngine();
    this.table = buildBoardwalkGeometry();

    this.state = {
      phase: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
      table: this.table,
      rules: this.rules,
      balls: [],
      particles: [],
      shockwaves: [],
      popups: [],
      time: 0,
      nudgeOffset: { x: 0, y: 0 },
      nudgeCooldown: 0,
      tilted: false,
    };

    this.callbacks = this.buildPhysicsCallbacks();
    this.spawnBallInShooter();
  }

  addPopup(x, y, text, color = '#ffe680') {
    this.state.popups.push({
      x: Math.max(90, Math.min(440, x)),
      y: Math.max(76, Math.min(680, y)),
      text,
      color,
      life: 1.05,
    });
    if (this.state.popups.length > 3) this.state.popups.shift();
  }

  addShockwave(x, y, color, maxRadius = 66) {
    this.state.shockwaves.push({ x, y, radius: 14, maxRadius, color, alpha: 0.95 });
  }

  spawnSparks(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
      const sp = 85 + Math.random() * 210;
      this.state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        size: 2 + Math.random() * 2.4,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  spawnBallInShooter() {
    const { x, y } = this.state.table.spawnPos;
    this.state.balls.push(createPinball(x, y, 0, 0));
    this.state.rules.skillShotReady = true;
    this.state.rules.tilted = false;
    this.state.tilted = false;
    this.state.rules.tiltWarnings = 0;
  }

  startNewGame() {
    this.table = buildBoardwalkGeometry();
    this.rules = new BoardwalkRulesEngine();
    this.state.table = this.table;
    this.state.rules = this.rules;
    this.state.balls = [];
    this.state.particles = [];
    this.state.shockwaves = [];
    this.state.popups = [];
    this.state.phase = 'playing';
    this.spawnBallInShooter();
  }

  launchMultiballBalls() {
    const spawns = [
      { x: 148, y: 174, vx: 195, vy: 280 },
      { x: 365, y: 174, vx: -195, vy: 280 },
    ];
    let idx = 0;
    while (this.state.balls.length < 3 && idx < spawns.length) {
      const s = spawns[idx++];
      this.state.balls.push(createPinball(s.x, s.y, s.vx, s.vy));
    }
  }

  setFlipper(side, pressed) {
    const matched = this.state.table.flippers.filter((f) => f.control === side);
    if (matched.length === 0) return;
    if (pressed && !matched[0].pressed && !this.state.tilted && this.state.phase === 'playing') {
      this.audio.playFlipperClack(true);
      advanceSunRollovers(this.state.rules, this.state.table.rollovers, side === 'left' ? -1 : 1);
    }
    for (const f of matched) f.pressed = pressed;
  }

  triggerNudge() {
    if (this.state.phase !== 'playing' || this.state.nudgeCooldown > 0 || this.state.tilted) return;
    this.state.nudgeCooldown = 0.55;
    this.state.rules.tiltWarnings += 1;
    const dx = (Math.random() - 0.5) * 210;
    applyCabinetNudgeAndTiltBob(this.state, dx, -135);
    this.state.nudgeOffset.x = Math.sign(dx || 1) * 6;
    this.state.nudgeOffset.y = -5;
    this.audio.playSlingshotSnap();
    if (this.state.rules.tiltWarnings >= 3) {
      this.state.tilted = true;
      this.state.rules.tilted = true;
      this.state.rules.setHeadline('TILT! PLUMB BOB TRIPPED!', 3.5);
    } else {
      this.state.rules.setHeadline(`NUDGE WARNING (${this.state.rules.tiltWarnings}/3)`, 1.8);
    }
  }

  buildPhysicsCallbacks() {
    return {
      onLaunch: (power) => {
        this.audio.playPlungerLaunch(power);
        this.state.rules.ballSaveTimer = 10.0;
        this.state.rules.setHeadline('BALL IN PLAY · AIM FOR S-U-N!', 2.4);
      },
      onFlipperHit: (ball, _f, impact) => {
        if (impact > 260) this.spawnSparks(ball.x, ball.y, '#ffe680', 6);
      },
      onBumperHit: (_ball, bumper) => {
        const idx = this.state.table.bumpers.indexOf(bumper);
        this.audio.playBumperSolenoid(idx);
        const pts = this.state.rules.award(bumper.points);
        this.addPopup(bumper.x, bumper.y - 26, `+${pts.toLocaleString()}`, bumper.glow);
        this.addShockwave(bumper.x, bumper.y, bumper.color, 64);
        this.spawnSparks(bumper.x, bumper.y, bumper.glow, 14);
      },
      onLighthouseHit: (_ball, lh) => {
        if (!lh.stormActive) {
          this.state.rules.lighthouseHp = Math.max(0, this.state.rules.lighthouseHp - 1);
          lh.hp = this.state.rules.lighthouseHp;
          this.audio.playBumperSolenoid(2);
          this.addShockwave(lh.x, lh.y, '#e03e2d', 84);
          this.spawnSparks(lh.x, lh.y, '#ffe680', 18);
          if (this.state.rules.lighthouseHp === 0) {
            const pts = this.state.rules.award(25000);
            this.addPopup(lh.x, lh.y - 40, `+${pts.toLocaleString()} STORM!`, '#42e8ff');
            triggerHarborStormMultiball(this.state.rules, this.state.table);
            this.audio.playLighthouseBellFanfare();
            this.launchMultiballBalls();
          } else {
            const pts = this.state.rules.award(lh.points);
            this.addPopup(lh.x, lh.y - 36, `+${pts.toLocaleString()}`, '#ffe680');
            this.state.rules.setHeadline(`BEACON HIT! ${this.state.rules.lighthouseHp} TO STORM!`, 2.4);
          }
        } else {
          this.audio.playLighthouseBellFanfare();
          const pts = this.state.rules.award(12000);
          this.addPopup(lh.x, lh.y - 40, `+${pts.toLocaleString()} JACKPOT!`, '#42e8ff');
          this.addShockwave(lh.x, lh.y, '#24d4ec', 92);
          this.spawnSparks(lh.x, lh.y, '#42e8ff', 18);
        }
      },
      onSlingshotHit: (ball, sling) => {
        this.audio.playSlingshotSnap();
        this.state.rules.award(sling.points);
        this.spawnSparks(ball.x, ball.y, '#ffe680', 9);
      },
      onDropTargetHit: (_ball, target) => {
        this.audio.playDropTargetDrop();
        this.state.rules.award(target.points);
        const mx = (target.x1 + target.x2) * 0.5;
        const my = (target.y1 + target.y2) * 0.5;
        this.spawnSparks(mx, my, '#42e8ff', 10);
        const res = advancePierDropTargets(this.state.rules, this.state.table.dropTargets, target.bank);
        if (res.cleared) {
          this.state.table.kickback.armed = true;
          this.addPopup(258, 390, `+${res.points.toLocaleString()} PIER!`, '#ffe680');
          setTimeout(() => res.bankSet.forEach((t) => (t.down = false)), 1200);
        }
      },
      onRampEnter: (_ball, ramp) => {
        this.state.rules.comboCount += 1;
        this.state.rules.comboTimer = 7.5;
        this.state.rules.rampsCompleted += 1;
        this.audio.playWireformWhoosh(this.state.rules.comboCount);
        const pts = this.state.rules.award(ramp.points + (this.state.rules.comboCount - 1) * 1500);
        this.addPopup(ramp.entry.x, ramp.entry.y - 28, `+${pts.toLocaleString()}`, '#ffe680');
        this.addShockwave(ramp.entry.x, ramp.entry.y, ramp.color, 72);
        this.state.rules.setHeadline(`${ramp.name} · COMBO x${this.state.rules.comboCount}!`, 2.6);
        if (this.state.rules.rampsCompleted >= 6 && !this.state.rules.wizardActive) {
          triggerGrandLighthouseWizard(this.state.rules, this.state.table);
          this.audio.playLighthouseBellFanfare();
        }
      },
      onRolloverHit: (_ball, ro) => {
        const sk = evaluatePlungerSkillShot(this.state.rules, ro);
        if (sk > 0) this.addPopup(ro.x, ro.y + 24, `SKILL +${sk.toLocaleString()}!`, '#ffe680');
        ro.lit = true;
        this.audio.playDropTargetDrop();
        this.state.rules.award(600);
        if (advanceSunRollovers(this.state.rules, this.state.table.rollovers, 0)) {
          this.state.rules.award(5000);
          this.state.rules.setHeadline(`BONUS MULTIPLIER UP TO ${this.state.rules.multiplier}X!`, 2.8);
        }
      },
      onSpinnerTick: (spinner) => {
        this.audio.playSpinnerWhir();
        this.state.rules.spinnersHit += 1;
        this.state.rules.award(spinner.pointsPerSpin);
      },
      onSaucerCapture: (_ball, saucer) => {
        this.audio.playWireformWhoosh(2);
        this.addShockwave(saucer.x, saucer.y, '#24d4ec', 70);
        if (!this.state.rules.multiballActive) {
          this.state.rules.locksCollected = Math.min(3, this.state.rules.locksCollected + 1);
          this.state.rules.award(4000);
          if (this.state.rules.locksCollected >= 3) {
            triggerHarborStormMultiball(this.state.rules, this.state.table);
            this.audio.playLighthouseBellFanfare();
            this.launchMultiballBalls();
          } else {
            this.state.rules.setHeadline(`HARBOR LOCK ${this.state.rules.locksCollected}/3 ENGAGED!`, 2.6);
          }
        }
      },
      onSaucerEject: () => this.audio.playSlingshotSnap(),
      onKickbackSave: (_ball, kb) => {
        this.audio.playPlungerLaunch(0.95);
        this.addShockwave(kb.x, kb.y, '#24d4ec', 68);
        this.state.rules.setHeadline('KICKBACK SAVED THE BALL!', 2.4);
      },
      onBallDrain: () => {
        if (this.state.balls.length > 0) {
          if (this.state.balls.length === 1 && this.state.rules.multiballActive) {
            this.state.rules.multiballActive = false;
            this.state.rules.lightingMode = 'golden';
            this.state.rules.modeTag = 'GOLDEN HOUR';
            this.state.table.lighthouse.stormActive = false;
            this.state.rules.locksCollected = 0;
            this.state.rules.lighthouseHp = this.state.rules.lighthouseMaxHp;
          }
          return;
        }
        if (this.state.rules.ballSaveTimer > 0) {
          this.audio.playPlungerLaunch(0.8);
          this.state.rules.ballSaveTimer = 0;
          this.state.rules.setHeadline('SHOOT AGAIN · BALL SAVED!', 2.4);
          this.spawnBallInShooter();
          return;
        }
        this.audio.playDrainTone();
        if (this.state.rules.ballNumber < this.state.rules.maxBalls) {
          this.state.rules.ballNumber += 1;
          this.state.rules.multiplierIndex = 0;
          this.state.rules.multiplier = 1;
          this.state.rules.comboCount = 0;
          this.state.table.kickback.armed = true;
          this.state.rules.setHeadline(`BALL ${this.state.rules.ballNumber} READY · LAUNCH!`, 3.0);
          this.spawnBallInShooter();
        } else {
          this.state.phase = 'gameover';
          this.state.rules.modeTag = 'GAME OVER';
          this.state.rules.highScores = saveChampionScore(this.state.rules.score, 'YOU');
          this.state.rules.setHeadline('FINAL BOARDWALK SCORE!', 5.0);
        }
      },
    };
  }

  step(dt) {
    this.state.time += dt;
    this.state.nudgeOffset.x *= Math.pow(0.001, dt);
    this.state.nudgeOffset.y *= Math.pow(0.001, dt);
    this.state.nudgeCooldown = Math.max(0, this.state.nudgeCooldown - dt);

    if (this.state.phase === 'playing') {
      stepSubsteppedPhysics(this.state, dt, this.callbacks);
      this.state.rules.tickTimers(dt);
    } else if (this.state.phase === 'title') {
      this.state.table.lighthouse.beamAngle += dt * 0.9;
    }

    for (let i = this.state.particles.length - 1; i >= 0; i--) {
      const p = this.state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) this.state.particles.splice(i, 1);
    }
    for (let i = this.state.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.state.shockwaves[i];
      sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 10);
      sw.alpha -= dt * 2.4;
      if (sw.alpha <= 0) this.state.shockwaves.splice(i, 1);
    }
    for (let i = this.state.popups.length - 1; i >= 0; i--) {
      const pop = this.state.popups[i];
      pop.y -= 32 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.state.popups.splice(i, 1);
    }
  }

  render() {
    const ctx = this.ctx;
    const { table, rules, balls, particles, shockwaves, popups, time, nudgeOffset, phase } = this.state;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.translate(nudgeOffset.x, nudgeOffset.y);

    drawWidebodyPerspectiveCabinet(ctx, rules, time);
    ctx.drawImage(this.playfieldArt, 0, 0);
    renderDynamicGeneralIllumination(ctx, rules);
    renderLighthouseSearchlight(ctx, table.lighthouse, rules);
    drawPlayfieldRailsAndApron(ctx, table, time);
    drawMechanicalBumpersAndTargets(ctx, table, rules, time);
    drawLighthouseTowerSculpture(ctx, table.lighthouse, rules, time);
    drawCoiledSpringPlunger(ctx, table.plunger, balls, time);
    drawSculptedFlippers(ctx, table.flippers);
    drawChromePinballs(ctx, balls, false, rules);
    drawElevatedWireformRamps(ctx, table.ramps, time);
    drawChromePinballs(ctx, balls, true, rules);
    renderInsertGlowAndFlashers(ctx, table, rules, shockwaves, particles, popups, time);
    renderPlayfieldGlassGlare(ctx);
    renderCabinetRailHud(ctx, table, rules, time);
    renderAmberDotMatrixDisplay(ctx, rules);

    if (phase === 'title' || phase === 'paused' || phase === 'gameover') {
      renderSmokedGlassBonusSummary(ctx, phase, rules, time);
    }
    ctx.restore();
  }
}

export function bindKeyboardAndMouseControls(app) {
  const btnLeft = document.getElementById('btn-left-flip');
  const btnRight = document.getElementById('btn-right-flip');
  const btnLaunch = document.getElementById('btn-launch');
  const btnNudge = document.getElementById('btn-nudge');
  const btnSound = document.getElementById('btn-sound');
  const btnNew = document.getElementById('btn-new-game');

  window.addEventListener('keydown', (e) => {
    if (e.repeat && (e.code === 'Space' || e.code === 'Enter')) {
      e.preventDefault();
      return;
    }
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyZ':
      case 'ShiftLeft':
        e.preventDefault();
        app.setFlipper('left', true);
        btnLeft.classList.add('pressed');
        break;
      case 'ArrowRight':
      case 'Slash':
      case 'ShiftRight':
        e.preventDefault();
        app.setFlipper('right', true);
        btnRight.classList.add('pressed');
        break;
      case 'Space':
        e.preventDefault();
        if (app.state.phase === 'title' || app.state.phase === 'gameover') app.startNewGame();
        else if (app.state.phase === 'playing') app.state.table.plunger.pulling = true;
        break;
      case 'Enter':
        e.preventDefault();
        if (app.state.phase === 'title' || app.state.phase === 'gameover') app.startNewGame();
        else if (app.state.phase === 'paused') app.state.phase = 'playing';
        break;
      case 'ArrowUp':
      case 'KeyX':
        e.preventDefault();
        app.triggerNudge();
        break;
      case 'KeyP':
        if (app.state.phase === 'playing') app.state.phase = 'paused';
        else if (app.state.phase === 'paused') app.state.phase = 'playing';
        break;
      case 'KeyM': {
        const on = app.audio.toggle();
        btnSound.textContent = on ? 'SFX: ON [M]' : 'SFX: OFF [M]';
        break;
      }
      default:
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    switch (e.code) {
      case 'ArrowLeft':
      case 'KeyZ':
      case 'ShiftLeft':
        app.setFlipper('left', false);
        btnLeft.classList.remove('pressed');
        break;
      case 'ArrowRight':
      case 'Slash':
      case 'ShiftRight':
        app.setFlipper('right', false);
        btnRight.classList.remove('pressed');
        break;
      case 'Space':
        app.state.table.plunger.pulling = false;
        break;
      default:
        break;
    }
  });

  const bindHold = (el, onDown, onUp) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      onDown();
    });
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointerleave', onUp);
    el.addEventListener('pointercancel', onUp);
  };

  bindHold(btnLeft, () => app.setFlipper('left', true), () => app.setFlipper('left', false));
  bindHold(btnRight, () => app.setFlipper('right', true), () => app.setFlipper('right', false));
  bindHold(
    btnLaunch,
    () => {
      if (app.state.phase === 'title' || app.state.phase === 'gameover') app.startNewGame();
      else app.state.table.plunger.pulling = true;
    },
    () => {
      app.state.table.plunger.pulling = false;
    },
  );
  btnNudge.addEventListener('click', () => app.triggerNudge());
  btnSound.addEventListener('click', () => {
    const on = app.audio.toggle();
    btnSound.textContent = on ? 'SFX: ON [M]' : 'SFX: OFF [M]';
  });
  btnNew.addEventListener('click', () => app.startNewGame());
  app.canvas.addEventListener('pointerdown', () => {
    if (app.state.phase === 'title' || app.state.phase === 'gameover') app.startNewGame();
  });
}

export function startFixedTimestepLoop(app) {
  let lastTs = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - lastTs) / 1000);
    lastTs = now;
    app.step(dt);
    app.render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const canvasEl = document.getElementById('pinball-canvas');
const app = new PinballCabinetApp(canvasEl);
bindKeyboardAndMouseControls(app);
startFixedTimestepLoop(app);

window.__PACIFIC_PINBALL__ = {
  app,
  createPinball,
};
