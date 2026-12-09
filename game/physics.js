/**
 * physics.js — Sub-stepped continuous 2D rigid-body pinball physics engine.
 * Handles gravity, swept circle-segment & circle-circle collisions, angular-velocity
 * flipper impulses, elevated ramp spline traversal, plunger spring, and table nudge.
 */

const GRAVITY = 880;
const MAX_SPEED = 1320;
const AIR_DAMPING = 0.9994;
const SUBSTEPS = 8;

export function createBall(x, y, vx = 0, vy = 0) {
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
    inShooterLane: x > 478,
    locked: false,
    trail: [],
  };
}

/** Sample a 3D polyline at normalized parameter t in [0, 1]. */
function samplePath(pts, t) {
  const segCount = pts.length - 1;
  const scaled = Math.max(0, Math.min(1, t)) * segCount;
  const idx = Math.min(segCount - 1, Math.floor(scaled));
  const localT = scaled - idx;
  const a = pts[idx];
  const b = pts[idx + 1];
  return {
    x: a.x + (b.x - a.x) * localT,
    y: a.y + (b.y - a.y) * localT,
    z: (a.z || 0) + ((b.z || 0) - (a.z || 0)) * localT,
  };
}

/** Closest point on segment (x1,y1)-(x2,y2) to point (px,py). */
function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { x: x1, y: y1, t: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

/** Resolve circle-vs-segment collision; returns impact speed if collided. */
function collideCircleSegment(ball, x1, y1, x2, y2, restitution, extraRadius = 0) {
  const cp = closestPointOnSegment(ball.x, ball.y, x1, y1, x2, y2);
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  const minDist = ball.radius + extraRadius;

  if (distSq >= minDist * minDist || distSq < 1e-9) return 0;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  ball.x += nx * overlap;
  ball.y += ny * overlap;

  const vn = ball.vx * nx + ball.vy * ny;
  if (vn < 0) {
    const impulse = -(1 + restitution) * vn;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;
    return -vn;
  }
  return 0;
}

/** Update flipper angles smoothly with high-snap solenoid velocity. */
function updateFlippers(table, dt, tilted) {
  const upSpeed = 24.0;
  const downSpeed = 15.0;

  for (const f of table.flippers) {
    f.prevAngle = f.angle;
    const target = f.pressed && !tilted ? f.activeAngle : f.restAngle;
    const diff = target - f.angle;
    const speed = f.pressed && !tilted ? upSpeed : downSpeed;
    const maxStep = speed * dt;

    if (Math.abs(diff) <= maxStep) {
      f.angle = target;
    } else {
      f.angle += Math.sign(diff) * maxStep;
    }
    f.angularVelocity = dt > 0 ? (f.angle - f.prevAngle) / dt : 0;
  }
}

/** Resolve collision between a ball and a tapered rotating flipper capsule. */
function collideBallFlipper(ball, flipper) {
  const tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.length;

  const cp = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tipX, tipY);
  const capsuleRadius = flipper.baseRadius + (flipper.tipRadius - flipper.baseRadius) * cp.t;
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  const minDist = ball.radius + capsuleRadius;

  if (distSq >= minDist * minDist || distSq < 1e-9) return 0;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = minDist - dist;

  ball.x += nx * overlap;
  ball.y += ny * overlap;

  // Surface velocity of flipper at contact point due to rotation
  const rx = cp.x - flipper.pivotX;
  const ry = cp.y - flipper.pivotY;
  const surfVx = -flipper.angularVelocity * ry;
  const surfVy = flipper.angularVelocity * rx;

  const relVx = ball.vx - surfVx;
  const relVy = ball.vy - surfVy;
  const relVn = relVx * nx + relVy * ny;

  if (relVn < 0) {
    const restitution = Math.abs(flipper.angularVelocity) > 2 ? 0.62 : 0.32;
    const impulse = -(1 + restitution) * relVn;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;

    // Extra crisp solenoid kick when flipper is actively swinging upward
    if (Math.abs(flipper.angularVelocity) > 4) {
      const leverage = 0.45 + 0.55 * cp.t;
      ball.vx += surfVx * 0.28 * leverage;
      ball.vy += surfVy * 0.34 * leverage;
    }
    return -relVn;
  }
  return 0;
}

/** Step the entire pinball simulation forward by dt seconds. */
export function stepPhysics(state, dt, callbacks) {
  const { table, balls } = state;
  const subDt = dt / SUBSTEPS;

  // Plunger compression & spring release
  const plunger = table.plunger;
  if (plunger.pulling) {
    plunger.pull = Math.min(plunger.maxPull, plunger.pull + 78 * dt);
  } else if (plunger.pull > 0) {
    const launchPower = plunger.pull / plunger.maxPull;
    plunger.pull = 0;
    // Launch any ball resting in the shooter lane near the plunger tip
    for (const ball of balls) {
      if (ball.inShooterLane && ball.y > 600 && !ball.elevated) {
        const speed = 780 + launchPower * 540;
        ball.vy = -speed;
        ball.vx = (Math.random() - 0.5) * 14;
        callbacks.onLaunch?.(launchPower);
      }
    }
  }

  // Decay visual flashes, boss shield rotation & cooldowns
  for (const b of table.bumpers) b.flash = Math.max(0, b.flash - dt * 4.5);
  for (const s of table.slingshots) s.flash = Math.max(0, s.flash - dt * 5.0);
  for (const r of table.ramps) r.flash = Math.max(0, r.flash - dt * 2.2);
  for (const d of table.dropTargets) d.flash = Math.max(0, d.flash - dt * 4.0);
  for (const ro of table.rollovers) ro.cooldown = Math.max(0, ro.cooldown - dt);
  table.lockSaucer.flash = Math.max(0, table.lockSaucer.flash - dt * 3.0);
  table.kickback.flash = Math.max(0, table.kickback.flash - dt * 3.0);
  if (table.reactorBoss) {
    table.reactorBoss.flash = Math.max(0, table.reactorBoss.flash - dt * 4.0);
    table.reactorBoss.shieldAngle += dt * (table.reactorBoss.meltdownActive ? 3.8 : 1.4);
  }

  // Spinner inertia
  if (table.spinner.spinRate > 0.1) {
    const prevRot = Math.floor(table.spinner.angle / Math.PI);
    table.spinner.angle += table.spinner.spinRate * dt;
    const newRot = Math.floor(table.spinner.angle / Math.PI);
    if (newRot > prevRot) {
      callbacks.onSpinnerTick?.(table.spinner);
    }
    table.spinner.spinRate *= Math.pow(0.28, dt);
  } else {
    table.spinner.spinRate = 0;
  }

  // Eclipse Core Lock Saucer hold & eject timer
  if (table.lockSaucer.heldBall) {
    table.lockSaucer.holdTimer -= dt;
    const hb = table.lockSaucer.heldBall;
    hb.x = table.lockSaucer.x;
    hb.y = table.lockSaucer.y;
    hb.vx = 0;
    hb.vy = 0;
    if (table.lockSaucer.holdTimer <= 0) {
      hb.locked = false;
      hb.vx = table.lockSaucer.ejectVx + (Math.random() - 0.5) * 30;
      hb.vy = table.lockSaucer.ejectVy;
      table.lockSaucer.heldBall = null;
      callbacks.onSaucerEject?.(hb);
    }
  }

  // Sub-stepped physics loop
  for (let step = 0; step < SUBSTEPS; step++) {
    updateFlippers(table, subDt, state.tilted);

    for (const ball of balls) {
      if (ball.locked) continue;

      // Handle elevated ramp traversal
      if (ball.elevated && ball.rampId) {
        const ramp = table.ramps.find((r) => r.id === ball.rampId);
        if (ramp) {
          ball.rampProgress += subDt * 0.92;
          if (ball.rampProgress >= 1) {
            const endPt = ramp.path[ramp.path.length - 1];
            ball.x = endPt.x;
            ball.y = endPt.y;
            ball.z = 0;
            ball.vx = ramp.exitVel.x;
            ball.vy = ramp.exitVel.y;
            ball.elevated = false;
            ball.rampId = null;
            ball.rampProgress = 0;
          } else {
            const p = samplePath(ramp.path, ball.rampProgress);
            ball.vx = (p.x - ball.x) / subDt;
            ball.vy = (p.y - ball.y) / subDt;
            ball.x = p.x;
            ball.y = p.y;
            ball.z = p.z;
          }
        }
        continue;
      }

      // Integrate velocity and position
      ball.vy += GRAVITY * subDt;
      ball.vx *= AIR_DAMPING;
      ball.vy *= AIR_DAMPING;

      // Clamp maximum velocity to prevent numerical blow-up
      const speedSq = ball.vx * ball.vx + ball.vy * ball.vy;
      if (speedSq > MAX_SPEED * MAX_SPEED) {
        const inv = MAX_SPEED / Math.sqrt(speedSq);
        ball.vx *= inv;
        ball.vy *= inv;
      }

      ball.x += ball.vx * subDt;
      ball.y += ball.vy * subDt;

      // Update shooter lane flag
      if (ball.inShooterLane && ball.x < 462) {
        ball.inShooterLane = false;
      }

      // Keep ball resting on plunger tip inside shooter lane
      if (ball.inShooterLane) {
        const plungerTop = plunger.restY + plunger.pull - ball.radius;
        if (ball.y > plungerTop) {
          ball.y = plungerTop;
          if (ball.vy > 0) ball.vy = 0;
        }
      }

      // 1. Static walls & rails
      for (const w of table.walls) {
        collideCircleSegment(ball, w.x1, w.y1, w.x2, w.y2, w.restitution, 1.5);
      }

      // 2. One-way gate at top of shooter lane (blocks ball re-entering from playfield)
      if (!ball.inShooterLane) {
        const g = table.oneWayGate;
        collideCircleSegment(ball, g.x1, g.y1, g.x2, g.y2, 0.55, 2);
      }

      // 3. Posts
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

      // 4. Dual Flippers
      for (const flipper of table.flippers) {
        const impact = collideBallFlipper(ball, flipper);
        if (impact > 180) {
          callbacks.onFlipperHit?.(ball, flipper, impact);
        }
      }

      // 5. Celestial Pop Bumpers
      for (const bumper of table.bumpers) {
        const dx = ball.x - bumper.x;
        const dy = ball.y - bumper.y;
        const minDist = ball.radius + bumper.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-9) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = bumper.x + nx * minDist;
          ball.y = bumper.y + ny * minDist;
          const kick = bumper.impulse + Math.random() * 45;
          ball.vx = nx * kick;
          ball.vy = ny * kick;
          bumper.flash = 1.0;
          callbacks.onBumperHit?.(ball, bumper);
        }
      }

      // 5b. Central 3D Mechanical Reactor Boss
      const boss = table.reactorBoss;
      if (boss) {
        const dx = ball.x - boss.x;
        const dy = ball.y - boss.y;
        const minDist = ball.radius + boss.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-9) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          ball.x = boss.x + nx * minDist;
          ball.y = boss.y + ny * minDist;
          const kick = boss.impulse + Math.random() * 55;
          ball.vx = nx * kick;
          ball.vy = ny * kick;
          boss.flash = 1.0;
          callbacks.onBossHit?.(ball, boss);
        }
      }

      // 6. Active Slingshots
      for (const sling of table.slingshots) {
        const impact = collideCircleSegment(ball, sling.x1, sling.y1, sling.x2, sling.y2, 0.75, 2);
        if (impact > 90) {
          ball.vx += sling.normalX * sling.impulse;
          ball.vy += sling.normalY * sling.impulse;
          sling.flash = 1.0;
          callbacks.onSlingshotHit?.(ball, sling);
        }
      }

      // 7. Crystal Drop Targets
      for (const target of table.dropTargets) {
        if (target.down) continue;
        const impact = collideCircleSegment(ball, target.x1, target.y1, target.x2, target.y2, 0.65, 3);
        if (impact > 40) {
          target.down = true;
          target.flash = 1.0;
          callbacks.onDropTargetHit?.(ball, target);
        }
      }

      // 8. Elevated Ramps entry triggers
      for (const ramp of table.ramps) {
        const dx = ball.x - ramp.entry.x;
        const dy = ball.y - ramp.entry.y;
        if (dx * dx + dy * dy < ramp.entry.radius * ramp.entry.radius && ball.vy < ramp.entry.minVy) {
          ball.elevated = true;
          ball.rampId = ramp.id;
          ball.rampProgress = 0.03;
          ramp.flash = 1.0;
          callbacks.onRampEnter?.(ball, ramp);
          break;
        }
      }

      // 9. Top A-S-T Rollover lanes
      for (const ro of table.rollovers) {
        if (ro.cooldown > 0) continue;
        const dx = ball.x - ro.x;
        const dy = ball.y - ro.y;
        if (dx * dx + dy * dy < (ro.radius + ball.radius * 0.5) ** 2) {
          ro.cooldown = 0.45;
          callbacks.onRolloverHit?.(ball, ro);
        }
      }

      // 10. Left Orbit Spinner
      const sp = table.spinner;
      if (Math.abs(ball.x - sp.x) < sp.width * 0.55 && Math.abs(ball.y - sp.y) < 10 && Math.abs(ball.vy) > 120) {
        sp.spinRate = Math.min(46, sp.spinRate + Math.abs(ball.vy) * 0.045);
      }

      // 11. Eclipse Core Lock Saucer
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

      // 12. Left Outlane Kickback Laser Saver
      const kb = table.kickback;
      if (kb.armed) {
        const dx = ball.x - kb.x;
        const dy = ball.y - kb.y;
        if (dx * dx + dy * dy < (kb.radius + ball.radius) ** 2 && ball.vy > 0) {
          ball.vy = -880;
          ball.vx = 90;
          kb.armed = false;
          kb.flash = 1.0;
          callbacks.onKickbackSave?.(ball, kb);
        }
      }
    }

    // 13. Ball-to-Ball elastic collisions (for Multiball)
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i];
      if (a.elevated || a.locked) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j];
        if (b.elevated || b.locked) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;
        if (distSq < minDist * minDist && distSq > 1e-9) {
          const dist = Math.sqrt(distSq);
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = (minDist - dist) * 0.5;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const imp = -0.92 * vn;
            a.vx -= imp * nx;
            a.vy -= imp * ny;
            b.vx += imp * nx;
            b.vy += imp * ny;
          }
        }
      }
    }
  }

  // Record ball motion trails & check drain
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

/** Apply a directional table nudge impulse to all active non-elevated balls. */
export function applyNudgeImpulse(state, dx, dy) {
  for (const ball of state.balls) {
    if (!ball.elevated && !ball.locked && !ball.inShooterLane) {
      ball.vx += dx;
      ball.vy += dy;
    }
  }
}
