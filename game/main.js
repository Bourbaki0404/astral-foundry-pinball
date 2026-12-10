/**
 * main.js — Game loop, input handling, HUD sync, and orchestration for ASTRAL FOUNDRY.
 */

import { createTableLayout } from './table.js';
import { createBall, stepPhysics, applyNudgeImpulse } from './physics.js';
import {
  createMissionState,
  awardPoints,
  advanceMultiplier,
  shiftRolloverLanes,
  setBanner,
  updateMissionTimers,
  saveHighScore,
} from './missions.js';
import { PinballAudio } from './audio.js';
import { PinballRenderer } from './renderer.js';

const canvas = document.getElementById('pinball-canvas');
const renderer = new PinballRenderer(canvas);
const audio = new PinballAudio();

// HUD element bindings
const ui = {
  dmdMode: document.getElementById('dmd-mode'),
  dmdBall: document.getElementById('dmd-ball'),
  dmdScore: document.getElementById('dmd-score'),
  dmdBanner: document.getElementById('dmd-banner'),
  dmdMult: document.getElementById('dmd-mult'),
  dmdCombo: document.getElementById('dmd-combo'),
  dmdTilt: document.getElementById('dmd-tilt'),
  bossPhaseTag: document.getElementById('boss-phase-tag'),
  bossHpFill: document.getElementById('boss-hp-fill'),
  bossHpText: document.getElementById('boss-hp-text'),
  highscoreList: document.getElementById('highscore-list'),
  missionRollover: document.getElementById('mission-rollover'),
  missionRolloverProg: document.getElementById('mission-rollover-prog'),
  missionTargets: document.getElementById('mission-targets'),
  missionTargetsProg: document.getElementById('mission-targets-prog'),
  missionRamps: document.getElementById('mission-ramps'),
  missionRampsProg: document.getElementById('mission-ramps-prog'),
  missionLock: document.getElementById('mission-lock'),
  missionLockProg: document.getElementById('mission-lock-prog'),
  multPips: Array.from(document.querySelectorAll('.mult-pip')),
  btnLeft: document.getElementById('btn-left-flip'),
  btnRight: document.getElementById('btn-right-flip'),
  btnLaunch: document.getElementById('btn-launch'),
  btnNudge: document.getElementById('btn-nudge'),
  btnSound: document.getElementById('btn-sound'),
  btnNewGame: document.getElementById('btn-new-game'),
};

const state = {
  phase: 'title', // 'title' | 'playing' | 'paused' | 'gameover'
  table: createTableLayout(),
  missions: createMissionState(),
  balls: [],
  particles: [],
  shockwaves: [],
  popups: [],
  time: 0,
  nudgeOffset: { x: 0, y: 0 },
  nudgeCooldown: 0,
  tilted: false,
};

function addPopup(x, y, text, color = '#ffd670') {
  state.popups.push({
    x: Math.max(85, Math.min(435, x)),
    y: Math.max(70, Math.min(700, y)),
    text,
    color,
    life: 1.15,
  });
}

function addShockwave(x, y, color, maxRadius = 62) {
  state.shockwaves.push({
    x,
    y,
    radius: 14,
    maxRadius,
    color,
    alpha: 0.95,
  });
}

function spawnSparks(x, y, color, count = 12) {
  for (let i = 0; i < count; i++) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.45;
    const sp = 85 + Math.random() * 220;
    state.particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      size: 2 + Math.random() * 2.5,
      color,
      life: 0.35 + Math.random() * 0.25,
      maxLife: 0.6,
    });
  }
}

function spawnBallInShooter() {
  const { x, y } = state.table.spawnPos;
  state.balls.push(createBall(x, y, 0, 0));
  state.missions.skillShotReady = true;
  state.missions.tilted = false;
  state.tilted = false;
  state.missions.tiltWarnings = 0;
}

function startNewGame() {
  state.table = createTableLayout();
  state.missions = createMissionState();
  state.balls = [];
  state.particles = [];
  state.shockwaves = [];
  state.popups = [];
  state.phase = 'playing';
  spawnBallInShooter();
  syncHud();
}

function triggerMultiball() {
  state.missions.multiballActive = true;
  state.missions.modeTag = 'MULTIBALL FRENZY';
  state.missions.ballSaveTimer = 14.0;
  setBanner(state.missions, 'ASTRAL MULTIBALL! 3 BALLS LIVE!', 4.2);
  audio.playMultiballFanfare();
  addShockwave(250, 340, '#ff4fd8', 150);
  addPopup(250, 320, 'MULTIBALL FRENZY!', '#ff4fd8');

  // Spawn extra balls up to 3 active balls
  const spawns = [
    { x: 152, y: 182, vx: 190, vy: 280 },
    { x: 350, y: 182, vx: -190, vy: 280 },
  ];
  let idx = 0;
  while (state.balls.length < 3 && idx < spawns.length) {
    const s = spawns[idx++];
    state.balls.push(createBall(s.x, s.y, s.vx, s.vy));
  }
}

const physicsCallbacks = {
  onLaunch(power) {
    audio.playLaunch(power);
    state.missions.ballSaveTimer = 10.0;
    setBanner(state.missions, 'BALL LAUNCHED — HIT A-S-T SKILL SHOT!', 2.5);
  },

  onFlipperHit(ball, flipper, impact) {
    if (impact > 260) {
      spawnSparks(ball.x, ball.y, '#38e8ff', 6);
    }
  },

  onBumperHit(ball, bumper) {
    const idx = state.table.bumpers.indexOf(bumper);
    audio.playBumper(idx);
    awardPoints(state.missions, bumper.points, '', bumper.x, bumper.y - 24, addPopup, bumper.glow);
    addShockwave(bumper.x, bumper.y, bumper.color, 64);
    spawnSparks(bumper.x, bumper.y, bumper.glow, 14);
  },

  onBossHit(ball, boss) {
    if (!boss.meltdownActive) {
      state.missions.bossHp = Math.max(0, state.missions.bossHp - 1);
      boss.hp = state.missions.bossHp;
      audio.playBossHit(state.missions.bossHp === 0);
      addShockwave(boss.x, boss.y, '#ff551a', 82);
      spawnSparks(boss.x, boss.y, '#ffe27a', 18);
      if (state.missions.bossHp === 0) {
        boss.meltdownActive = true;
        state.missions.bossDefeats += 1;
        awardPoints(state.missions, 25000, 'CORE MELTDOWN!', boss.x, boss.y - 36, addPopup, '#1cf0ff');
        triggerMultiball();
      } else {
        awardPoints(state.missions, boss.points, `CORE HIT (${state.missions.bossHp} LEFT)`, boss.x, boss.y - 34, addPopup, '#ffe27a');
        setBanner(state.missions, `REACTOR SHIELD HIT — ${state.missions.bossHp} HITS TO MELTDOWN!`, 2.6);
      }
    } else {
      audio.playBossHit(true);
      awardPoints(state.missions, 10000, 'MELTDOWN JACKPOT!', boss.x, boss.y - 36, addPopup, '#1cf0ff');
      addShockwave(boss.x, boss.y, '#1cf0ff', 92);
      spawnSparks(boss.x, boss.y, '#1cf0ff', 18);
    }
  },

  onSlingshotHit(ball, sling) {
    audio.playSlingshot();
    const mx = (sling.x1 + sling.x2) * 0.5;
    const my = (sling.y1 + sling.y2) * 0.5;
    awardPoints(state.missions, sling.points, '', mx, my - 12, addPopup, '#ff9ce6');
    spawnSparks(ball.x, ball.y, '#ff4fd8', 10);
  },

  onDropTargetHit(ball, target) {
    audio.playDropTarget();
    const mx = (target.x1 + target.x2) * 0.5;
    const my = (target.y1 + target.y2) * 0.5;
    awardPoints(state.missions, target.points, 'CRYSTAL', mx, my - 14, addPopup, '#38e8ff');
    spawnSparks(mx, my, '#38e8ff', 12);

    const bankTargets = state.table.dropTargets.filter((t) => t.bank === target.bank);
    if (bankTargets.every((t) => t.down)) {
      awardPoints(state.missions, 8000, 'BANK SWEEP!', 250, 360, addPopup, '#ffd670');
      setBanner(state.missions, `${target.bank.toUpperCase()} BANK CLEARED! KICKBACK ARMED!`, 3.0);
      state.table.kickback.armed = true;
      addShockwave(250, 360, '#ffd670', 100);
      // Reset bank after short visual pause
      setTimeout(() => {
        bankTargets.forEach((t) => {
          t.down = false;
        });
      }, 1200);
    }
  },

  onRampEnter(ball, ramp) {
    state.missions.comboCount += 1;
    state.missions.comboTimer = 7.5;
    state.missions.rampChain += 1;
    audio.playRamp(state.missions.comboCount);
    const bonus = ramp.points + (state.missions.comboCount - 1) * 1500;
    const label = state.missions.comboCount > 1 ? `RAMP x${state.missions.comboCount}!` : 'RAMP!';
    awardPoints(state.missions, bonus, label, ramp.entry.x, ramp.entry.y - 26, addPopup, ramp.color);
    addShockwave(ramp.entry.x, ramp.entry.y, ramp.color, 72);
    setBanner(state.missions, `${ramp.name} — COMBO x${state.missions.comboCount}!`, 2.8);

    if (state.missions.multiballActive) {
      awardPoints(state.missions, 15000, 'JACKPOT!', 250, 260, addPopup, '#ff4fd8');
      setBanner(state.missions, 'SUPER RAMP JACKPOT +15,000!', 3.0);
    }
  },

  onRolloverHit(ball, ro) {
    if (state.missions.skillShotReady) {
      state.missions.skillShotReady = false;
      awardPoints(state.missions, 10000, 'SKILL SHOT!', ro.x, ro.y + 24, addPopup, '#ffd670');
      setBanner(state.missions, 'SKILL SHOT! +10,000 BONUS!', 3.0);
      addShockwave(ro.x, ro.y, '#ffd670', 74);
    }
    ro.lit = true;
    audio.playDropTarget();
    awardPoints(state.missions, 600, ro.letter, ro.x, ro.y - 16, addPopup, '#ffd670');

    if (state.table.rollovers.every((r) => r.lit)) {
      const upgraded = advanceMultiplier(state.missions);
      awardPoints(state.missions, 5000, `${state.missions.multiplier}X MULT!`, 243, 154, addPopup, '#ffd670');
      setBanner(
        state.missions,
        upgraded ? `BONUS MULTIPLIER UP TO ${state.missions.multiplier}X!` : 'MAX 8X MULTIPLIER BONUS!',
        3.0,
      );
      state.table.rollovers.forEach((r) => {
        r.lit = false;
      });
    }
  },

  onSpinnerTick(spinner) {
    audio.playSpinnerTick();
    state.missions.score += spinner.pointsPerSpin * state.missions.multiplier;
    if (Math.random() < 0.35) {
      spawnSparks(spinner.x, spinner.y, '#38e8ff', 4);
    }
  },

  onSaucerCapture(ball, saucer) {
    audio.playRamp(2);
    addShockwave(saucer.x, saucer.y, '#ff4fd8', 70);
    if (!state.missions.multiballActive) {
      state.missions.locksCollected = Math.min(3, state.missions.locksCollected + 1);
      awardPoints(
        state.missions,
        4000,
        `LOCK ${state.missions.locksCollected}/3`,
        saucer.x + 28,
        saucer.y - 18,
        addPopup,
        '#ff4fd8',
      );
      if (state.missions.locksCollected >= 3) {
        triggerMultiball();
      } else {
        setBanner(state.missions, `ECLIPSE LOCK ${state.missions.locksCollected}/3 ENGAGED!`, 2.8);
      }
    } else {
      awardPoints(state.missions, 12000, 'CORE JACKPOT!', saucer.x + 30, saucer.y - 18, addPopup, '#ffd670');
      setBanner(state.missions, 'ECLIPSE CORE JACKPOT!', 2.6);
    }
  },

  onSaucerEject() {
    audio.playSlingshot();
  },

  onKickbackSave(ball, kb) {
    audio.playLaunch(0.95);
    addShockwave(kb.x, kb.y, '#38e8ff', 68);
    addPopup(kb.x + 48, kb.y - 24, 'KICKBACK SAVE!', '#38e8ff');
    setBanner(state.missions, 'LASER KICKBACK SAVED THE BALL!', 2.6);
  },

  onBallDrain() {
    if (state.balls.length > 0) {
      if (state.balls.length === 1 && state.missions.multiballActive) {
        state.missions.multiballActive = false;
        state.missions.locksCollected = 0;
        state.missions.modeTag = 'STANDARD PLAY';
        setBanner(state.missions, 'MULTIBALL COMPLETE — KEEP SCORING!', 2.5);
      }
      return;
    }

    if (state.missions.ballSaveTimer > 0) {
      audio.playLaunch(0.8);
      addPopup(250, 610, 'ASTRAL BALL SAVE!', '#38e8ff');
      setBanner(state.missions, 'BALL SAVED — RE-LAUNCHING!', 2.4);
      state.missions.ballSaveTimer = 0;
      spawnBallInShooter();
      return;
    }

    audio.playDrain();
    if (state.missions.ballNumber < state.missions.maxBalls) {
      state.missions.ballNumber += 1;
      state.missions.multiplierIndex = 0;
      state.missions.multiplier = 1;
      state.missions.comboCount = 0;
      state.table.kickback.armed = true;
      setBanner(state.missions, `BALL ${state.missions.ballNumber} READY — PULL PLUNGER`, 3.2);
      spawnBallInShooter();
    } else {
      state.phase = 'gameover';
      state.missions.modeTag = 'GAME OVER';
      state.missions.highScores = saveHighScore(state.missions.score, 'YOU');
      setBanner(state.missions, 'FINAL SCORE RECORDED!', 5.0);
    }
  },
};

function setFlipper(side, pressed) {
  const matched = state.table.flippers.filter((f) => (f.control || f.id) === side);
  if (matched.length === 0) return;
  const wasPressed = matched[0].pressed;
  if (pressed && !wasPressed) {
    if (!state.tilted && state.phase === 'playing') {
      audio.playFlipper(true);
      shiftRolloverLanes(state.table.rollovers, side === 'left' ? -1 : 1);
    }
  }
  for (const f of matched) {
    f.pressed = pressed;
  }
  const btn = side === 'left' ? ui.btnLeft : ui.btnRight;
  btn.classList.toggle('pressed', pressed);
}

function triggerNudge() {
  if (state.phase !== 'playing' || state.nudgeCooldown > 0 || state.tilted) return;
  state.nudgeCooldown = 0.55;
  state.missions.tiltWarnings += 1;
  const dx = (Math.random() - 0.5) * 210;
  const dy = -135;
  applyNudgeImpulse(state, dx, dy);
  state.nudgeOffset.x = Math.sign(dx || 1) * 6;
  state.nudgeOffset.y = -5;
  audio.playSlingshot();

  if (state.missions.tiltWarnings >= 3) {
    state.tilted = true;
    state.missions.tilted = true;
    setBanner(state.missions, 'TILT! FLIPPERS LOCKED!', 3.5);
  } else {
    setBanner(state.missions, `NUDGE WARNING (${state.missions.tiltWarnings}/3)`, 1.8);
  }
}

function syncHud() {
  const m = state.missions;
  ui.dmdMode.textContent = m.modeTag;
  ui.dmdBall.textContent = `BALL ${m.ballNumber} / ${m.maxBalls}`;
  ui.dmdScore.textContent = Math.floor(m.score).toLocaleString().padStart(7, '0');
  ui.dmdBanner.textContent = m.bannerText;
  ui.dmdMult.textContent = `${m.multiplier}X`;
  ui.dmdCombo.textContent = `${m.comboCount}`;
  if (ui.dmdTilt) ui.dmdTilt.textContent = `${m.tiltWarnings}/3`;

  if (ui.bossHpFill && ui.bossHpText && ui.bossPhaseTag) {
    const pct = Math.max(0, Math.min(100, (m.bossHp / m.bossMaxHp) * 100));
    ui.bossHpFill.style.width = `${m.multiballActive ? 100 : pct}%`;
    ui.bossHpText.textContent = m.multiballActive ? 'HARBOR FRENZY!' : `${m.bossHp} / ${m.bossMaxHp} HITS`;
    ui.bossPhaseTag.textContent = m.multiballActive ? 'FRENZY' : m.bossHp <= 2 ? 'LIT!' : 'ARMED';
    ui.bossPhaseTag.classList.toggle('meltdown', m.multiballActive);
  }

  const litRoll = state.table.rollovers.filter((r) => r.lit).length;
  ui.missionRolloverProg.textContent = `${litRoll}/3`;
  ui.missionRollover.classList.toggle('lit', litRoll > 0);
  ui.missionRollover.classList.toggle('complete', m.multiplier > 1);

  const downTargets = state.table.dropTargets.filter((t) => t.down).length;
  ui.missionTargetsProg.textContent = `${downTargets}/6`;
  ui.missionTargets.classList.toggle('lit', downTargets > 0);

  ui.missionRampsProg.textContent = `${Math.min(m.rampChain, 3)}/3`;
  ui.missionRamps.classList.toggle('lit', m.rampChain > 0);
  ui.missionRamps.classList.toggle('complete', m.rampChain >= 3);

  ui.missionLockProg.textContent = `${m.locksCollected}/3`;
  ui.missionLock.classList.toggle('lit', m.locksCollected > 0);
  ui.missionLock.classList.toggle('complete', m.multiballActive);

  ui.multPips.forEach((pip) => {
    const val = Number(pip.dataset.mult);
    pip.classList.toggle('active', val <= m.multiplier);
  });

  ui.highscoreList.innerHTML = m.highScores
    .map(
      (entry, i) =>
        `<li class="highscore-row${entry.isCurrent ? ' highlight' : ''}"><span>${i + 1}. ${entry.name}</span><span>${entry.score.toLocaleString()}</span></li>`,
    )
    .join('');
}

// Keyboard controls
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
      setFlipper('left', true);
      break;
    case 'ArrowRight':
    case 'Slash':
    case 'ShiftRight':
      e.preventDefault();
      setFlipper('right', true);
      break;
    case 'Space':
      e.preventDefault();
      if (state.phase === 'title' || state.phase === 'gameover') {
        startNewGame();
      } else if (state.phase === 'playing') {
        state.table.plunger.pulling = true;
      }
      break;
    case 'Enter':
      e.preventDefault();
      if (state.phase === 'title' || state.phase === 'gameover') startNewGame();
      else if (state.phase === 'paused') state.phase = 'playing';
      break;
    case 'ArrowUp':
    case 'KeyX':
      e.preventDefault();
      triggerNudge();
      break;
    case 'KeyP':
      if (state.phase === 'playing') state.phase = 'paused';
      else if (state.phase === 'paused') state.phase = 'playing';
      break;
    case 'KeyM': {
      const on = audio.toggle();
      ui.btnSound.textContent = on ? 'SFX: ON' : 'SFX: OFF';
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
      setFlipper('left', false);
      break;
    case 'ArrowRight':
    case 'Slash':
    case 'ShiftRight':
      setFlipper('right', false);
      break;
    case 'Space':
      state.table.plunger.pulling = false;
      break;
    default:
      break;
  }
});

// Mouse / Touch arcade deck controls
function bindHoldButton(el, onDown, onUp) {
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onDown();
  });
  const release = () => onUp();
  el.addEventListener('pointerup', release);
  el.addEventListener('pointerleave', release);
  el.addEventListener('pointercancel', release);
}

bindHoldButton(ui.btnLeft, () => setFlipper('left', true), () => setFlipper('left', false));
bindHoldButton(ui.btnRight, () => setFlipper('right', true), () => setFlipper('right', false));
bindHoldButton(
  ui.btnLaunch,
  () => {
    if (state.phase === 'title' || state.phase === 'gameover') startNewGame();
    else state.table.plunger.pulling = true;
  },
  () => {
    state.table.plunger.pulling = false;
  },
);
ui.btnNudge.addEventListener('click', triggerNudge);
ui.btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  ui.btnSound.textContent = on ? 'SFX: ON' : 'SFX: OFF';
});
ui.btnNewGame.addEventListener('click', startNewGame);

canvas.addEventListener('pointerdown', () => {
  if (state.phase === 'title' || state.phase === 'gameover') {
    startNewGame();
  }
});

// Main fixed-step animation loop
let lastTs = performance.now();
function tick(now) {
  const dt = Math.min(0.033, (now - lastTs) / 1000);
  lastTs = now;
  state.time += dt;

  // Decay nudge camera shake
  state.nudgeOffset.x *= Math.pow(0.001, dt);
  state.nudgeOffset.y *= Math.pow(0.001, dt);
  state.nudgeCooldown = Math.max(0, state.nudgeCooldown - dt);

  if (state.phase === 'playing') {
    stepPhysics(state, dt, physicsCallbacks);
    updateMissionTimers(state.missions, dt);
  }

  // Update visual effects
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
    if (p.life <= 0) state.particles.splice(i, 1);
  }
  for (let i = state.shockwaves.length - 1; i >= 0; i--) {
    const sw = state.shockwaves[i];
    sw.radius += (sw.maxRadius - sw.radius) * Math.min(1, dt * 10);
    sw.alpha -= dt * 2.4;
    if (sw.alpha <= 0) state.shockwaves.splice(i, 1);
  }
  for (let i = state.popups.length - 1; i >= 0; i--) {
    const pop = state.popups[i];
    pop.y -= 34 * dt;
    pop.life -= dt;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }

  renderer.render(state);
  syncHud();
  requestAnimationFrame(tick);
}

// Deterministic scene helper API for automated play-testing & capture
window.__ASTRAL_PINBALL__ = {
  state,
  startNewGame,
  triggerMultiball,
  setFlipper,
  addPopup,
  addShockwave,
  spawnSparks,
  createBall,
  syncHud,
  renderOnce: () => {
    renderer.render(state);
    syncHud();
  },
};

// Initialize with live background table under title overlay
spawnBallInShooter();
syncHud();
requestAnimationFrame(tick);
