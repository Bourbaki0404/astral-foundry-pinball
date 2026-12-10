/**
 * physics/solver.js — 8-substep continuous rigid-body pinball physics solver,
 * playfield slope gravity, plunger spring release, and cabinet nudge/tilt-bob.
 */

import {
  resolveSweptSegmentHit,
  resolveFlipperAngularImpulse,
  resolvePopBumperSolenoid,
  resolveSlingshotKicker,
  resolveDropTargetBank,
  resolveOrbitSpinner,
  resolveBallPairCollision,
} from './collisions.js';
import { evaluateRampGateEntry, stepElevatedRampMotion } from './ramps.js';

const SLOPE_GRAVITY = 885;
const MAX_BALL_SPEED = 1320;
const ROLLING_DRAG = 0.9994;
const SUBSTEPS = 8;

export function createPinball(x, y, vx = 0, vy = 0) {
  return {
    x,
    y,
    z: 0,
    vx,
    vy,
    radius: 11,
    elevated: false,
    rampId: null,
    rampProgress: 0,
    inShooterLane: x > 496,
    locked: false,
    trail: [],
  };
}

export function applyPlayfieldSlopeGravity(ball, subDt) {
  ball.vy += SLOPE_GRAVITY * subDt;
  ball.vx *= ROLLING_DRAG;
  ball.vy *= ROLLING_DRAG;
}

export function integrateBallKinematics(ball, subDt) {
  const speedSq = ball.vx * ball.vx + ball.vy * ball.vy;
  if (speedSq > MAX_BALL_SPEED * MAX_BALL_SPEED) {
    const inv = MAX_BALL_SPEED / Math.sqrt(speedSq);
    ball.vx *= inv;
    ball.vy *= inv;
  }
  ball.x += ball.vx * subDt;
  ball.y += ball.vy * subDt;
}

export function applyCabinetNudgeAndTiltBob(state, dx, dy) {
  for (const ball of state.balls) {
    if (!ball.elevated && !ball.locked && !ball.inShooterLane) {
      ball.vx += dx;
      ball.vy += dy;
    }
  }
}

function stepFlipperSolenoids(flippers, subDt, tilted) {
  const upRate = 24.5;
  const downRate = 15.0;
  for (const f of flippers) {
    f.prevAngle = f.angle;
    const target = f.pressed && !tilted ? f.activeAngle : f.restAngle;
    const diff = target - f.angle;
    const maxStep = (f.pressed && !tilted ? upRate : downRate) * subDt;
    f.angle = Math.abs(diff) <= maxStep ? target : f.angle + Math.sign(diff) * maxStep;
    f.angularVelocity = subDt > 0 ? (f.angle - f.prevAngle) / subDt : 0;
    if (Math.abs(f.angularVelocity) > 6) {
      f.snapTrail = 1.0;
    } else {
      f.snapTrail = Math.max(0, f.snapTrail - subDt * 6.5);
    }
  }
}

export function stepSubsteppedPhysics(state, dt, callbacks) {
  const { table, balls } = state;
  const subDt = dt / SUBSTEPS;

  // Plunger compression & spring release
  const plunger = table.plunger;
  if (plunger.pulling) {
    plunger.pull = Math.min(plunger.maxPull, plunger.pull + 78 * dt);
  } else if (plunger.pull > 0) {
    const power = plunger.pull / plunger.maxPull;
    plunger.pull = 0;
    for (const ball of balls) {
      if (ball.inShooterLane && ball.y > 600 && !ball.elevated) {
        ball.vy = -(790 + power * 540);
        ball.vx = (Math.random() - 0.5) * 14;
        callbacks.onLaunch?.(power);
      }
    }
  }

  // Decay hardware flashes & animate Lighthouse beacon
  for (const b of table.bumpers) b.flash = Math.max(0, b.flash - dt * 4.5);
  for (const s of table.slingshots) s.flash = Math.max(0, s.flash - dt * 5.0);
  for (const r of table.ramps) r.flash = Math.max(0, r.flash - dt * 2.2);
  for (const d of table.dropTargets) d.flash = Math.max(0, d.flash - dt * 4.0);
  for (const ro of table.rollovers) ro.cooldown = Math.max(0, ro.cooldown - dt);
  table.lockSaucer.flash = Math.max(0, table.lockSaucer.flash - dt * 3.0);
  table.kickback.flash = Math.max(0, table.kickback.flash - dt * 3.0);
  table.lighthouse.flash = Math.max(0, table.lighthouse.flash - dt * 4.0);
  table.lighthouse.beamAngle += dt * (table.lighthouse.stormActive ? 2.6 : 1.05);

  // Orbit spinner angular momentum
  if (table.spinner.spinRate > 0.1) {
    const prevHalf = Math.floor(table.spinner.angle / Math.PI);
    table.spinner.angle += table.spinner.spinRate * dt;
    if (Math.floor(table.spinner.angle / Math.PI) > prevHalf) {
      table.spinner.totalSpins += 1;
      callbacks.onSpinnerTick?.(table.spinner);
    }
    table.spinner.spinRate *= Math.pow(0.28, dt);
  } else {
    table.spinner.spinRate = 0;
  }

  // Lock saucer capture hold & eject
  if (table.lockSaucer.heldBall) {
    table.lockSaucer.holdTimer -= dt;
    const hb = table.lockSaucer.heldBall;
    hb.x = table.lockSaucer.x;
    hb.y = table.lockSaucer.y;
    hb.vx = 0;
    hb.vy = 0;
    if (table.lockSaucer.holdTimer <= 0) {
      hb.locked = false;
      hb.vx = table.lockSaucer.ejectVx + (Math.random() - 0.5) * 28;
      hb.vy = table.lockSaucer.ejectVy;
      table.lockSaucer.heldBall = null;
      callbacks.onSaucerEject?.(hb);
    }
  }

  for (let step = 0; step < SUBSTEPS; step++) {
    stepFlipperSolenoids(table.flippers, subDt, state.tilted);

    for (const ball of balls) {
      if (ball.locked) continue;
      if (ball.elevated && ball.rampId) {
        stepElevatedRampMotion(ball, table.ramps, subDt);
        continue;
      }

      applyPlayfieldSlopeGravity(ball, subDt);
      integrateBallKinematics(ball, subDt);

      if (ball.inShooterLane && ball.x < 480) {
        ball.inShooterLane = false;
      }
      if (ball.inShooterLane) {
        const plungerTop = plunger.restY + plunger.pull - ball.radius;
        if (ball.y > plungerTop) {
          ball.y = plungerTop;
          if (ball.vy > 0) ball.vy = 0;
        }
      }

      for (const w of table.walls) {
        resolveSweptSegmentHit(ball, w.x1, w.y1, w.x2, w.y2, w.restitution, 1.5);
      }
      if (!ball.inShooterLane) {
        const g = table.oneWayGate;
        resolveSweptSegmentHit(ball, g.x1, g.y1, g.x2, g.y2, 0.55, 2);
      }

      for (const post of table.posts) {
        const dx = ball.x - post.x;
        const dy = ball.y - post.y;
        const minDist = ball.radius + post.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-9) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x += nx * (minDist - dist);
          ball.y += ny * (minDist - dist);
          const vn = ball.vx * nx + ball.vy * ny;
          if (vn < 0) {
            ball.vx -= 1.65 * vn * nx;
            ball.vy -= 1.65 * vn * ny;
          }
        }
      }

      for (const flipper of table.flippers) {
        const impact = resolveFlipperAngularImpulse(ball, flipper);
        if (impact > 180) callbacks.onFlipperHit?.(ball, flipper, impact);
      }

      for (const bumper of table.bumpers) {
        if (resolvePopBumperSolenoid(ball, bumper)) {
          callbacks.onBumperHit?.(ball, bumper);
        }
      }

      if (resolvePopBumperSolenoid(ball, table.lighthouse)) {
        callbacks.onLighthouseHit?.(ball, table.lighthouse);
      }

      for (const sling of table.slingshots) {
        if (resolveSlingshotKicker(ball, sling)) {
          callbacks.onSlingshotHit?.(ball, sling);
        }
      }

      resolveDropTargetBank(ball, table.dropTargets, callbacks.onDropTargetHit);
      evaluateRampGateEntry(ball, table.ramps, callbacks.onRampEnter);

      for (const ro of table.rollovers) {
        if (ro.cooldown > 0) continue;
        const dx = ball.x - ro.x;
        const dy = ball.y - ro.y;
        if (dx * dx + dy * dy < (ro.radius + ball.radius * 0.5) ** 2) {
          ro.cooldown = 0.45;
          callbacks.onRolloverHit?.(ball, ro);
        }
      }

      resolveOrbitSpinner(ball, table.spinner);

      const ls = table.lockSaucer;
      if (!ls.heldBall && step === 0) {
        const dx = ball.x - ls.x;
        const dy = ball.y - ls.y;
        if (dx * dx + dy * dy < ls.radius * ls.radius && Math.hypot(ball.vx, ball.vy) < 620) {
          ball.locked = true;
          ls.heldBall = ball;
          ls.holdTimer = 0.65;
          ls.flash = 1.0;
          callbacks.onSaucerCapture?.(ball, ls);
        }
      }

      const kb = table.kickback;
      if (kb.armed) {
        const dx = ball.x - kb.x;
        const dy = ball.y - kb.y;
        if (dx * dx + dy * dy < (kb.radius + ball.radius) ** 2 && ball.vy > 0) {
          ball.vy = -890;
          ball.vx = 92;
          kb.armed = false;
          kb.flash = 1.0;
          callbacks.onKickbackSave?.(ball, kb);
        }
      }
    }

    for (let i = 0; i < balls.length; i++) {
      if (balls[i].elevated || balls[i].locked) continue;
      for (let j = i + 1; j < balls.length; j++) {
        if (balls[j].elevated || balls[j].locked) continue;
        resolveBallPairCollision(balls[i], balls[j]);
      }
    }
  }

  for (let i = balls.length - 1; i >= 0; i--) {
    const ball = balls[i];
    ball.trail.unshift({ x: ball.x, y: ball.y, z: ball.z || 0, elevated: ball.elevated });
    if (ball.trail.length > 14) ball.trail.pop();
    if (ball.y > table.drainY && !ball.inShooterLane) {
      balls.splice(i, 1);
      callbacks.onBallDrain?.(ball);
    }
  }
}
