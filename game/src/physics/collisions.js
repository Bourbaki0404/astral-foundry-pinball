/**
 * physics/collisions.js — Discrete & swept collision resolvers for segments,
 * rotating tapered flippers, pop bumper solenoids, slingshot kickers, drop targets,
 * orbit spinner, and multiball sphere pairs.
 */

export function closestPointOnSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return { x: x1, y: y1, t: 0 };
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return { x: x1 + t * dx, y: y1 + t * dy, t };
}

export function resolveSweptSegmentHit(ball, x1, y1, x2, y2, restitution, extraRadius = 0) {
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

export function resolveFlipperAngularImpulse(ball, flipper) {
  const tipX = flipper.pivotX + Math.cos(flipper.angle) * flipper.length;
  const tipY = flipper.pivotY + Math.sin(flipper.angle) * flipper.length;

  const cp = closestPointOnSegment(ball.x, ball.y, flipper.pivotX, flipper.pivotY, tipX, tipY);
  const capsuleR = flipper.baseRadius + (flipper.tipRadius - flipper.baseRadius) * cp.t;
  const dx = ball.x - cp.x;
  const dy = ball.y - cp.y;
  const distSq = dx * dx + dy * dy;
  const minDist = ball.radius + capsuleR;

  if (distSq >= minDist * minDist || distSq < 1e-9) return 0;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x += nx * (minDist - dist);
  ball.y += ny * (minDist - dist);

  const rx = cp.x - flipper.pivotX;
  const ry = cp.y - flipper.pivotY;
  const surfVx = -flipper.angularVelocity * ry;
  const surfVy = flipper.angularVelocity * rx;

  const relVn = (ball.vx - surfVx) * nx + (ball.vy - surfVy) * ny;
  if (relVn < 0) {
    const restitution = Math.abs(flipper.angularVelocity) > 2 ? 0.62 : 0.3;
    const impulse = -(1 + restitution) * relVn;
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;

    if (Math.abs(flipper.angularVelocity) > 4) {
      const leverage = 0.45 + 0.55 * cp.t;
      ball.vx += surfVx * 0.28 * leverage;
      ball.vy += surfVy * 0.34 * leverage;
    }
    return -relVn;
  }
  return 0;
}

export function resolvePopBumperSolenoid(ball, bumper) {
  const dx = ball.x - bumper.x;
  const dy = ball.y - bumper.y;
  const minDist = ball.radius + bumper.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-9) return false;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  ball.x = bumper.x + nx * minDist;
  ball.y = bumper.y + ny * minDist;

  const kick = bumper.impulse + Math.random() * 45;
  ball.vx = nx * kick;
  ball.vy = ny * kick;
  bumper.flash = 1.0;
  return true;
}

export function resolveSlingshotKicker(ball, sling) {
  const impact = resolveSweptSegmentHit(ball, sling.x1, sling.y1, sling.x2, sling.y2, 0.75, 2);
  if (impact > 90) {
    ball.vx += sling.normalX * sling.impulse;
    ball.vy += sling.normalY * sling.impulse;
    sling.flash = 1.0;
    return true;
  }
  return false;
}

export function resolveDropTargetBank(ball, dropTargets, onHit) {
  for (const target of dropTargets) {
    if (target.down) continue;
    const impact = resolveSweptSegmentHit(ball, target.x1, target.y1, target.x2, target.y2, 0.65, 3);
    if (impact > 40) {
      target.down = true;
      target.flash = 1.0;
      onHit?.(ball, target);
    }
  }
}

export function resolveOrbitSpinner(ball, spinner) {
  if (Math.abs(ball.x - spinner.x) < spinner.width * 0.55 && Math.abs(ball.y - spinner.y) < 10 && Math.abs(ball.vy) > 120) {
    spinner.spinRate = Math.min(48, spinner.spinRate + Math.abs(ball.vy) * 0.045);
    return true;
  }
  return false;
}

export function resolveBallPairCollision(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const minDist = a.radius + b.radius;
  const distSq = dx * dx + dy * dy;
  if (distSq >= minDist * minDist || distSq < 1e-9) return;

  const dist = Math.sqrt(distSq);
  const nx = dx / dist;
  const ny = dy / dist;
  const overlap = (minDist - dist) * 0.5;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;

  const vn = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
  if (vn < 0) {
    const imp = -0.92 * vn;
    a.vx -= imp * nx;
    a.vy -= imp * ny;
    b.vx += imp * nx;
    b.vy += imp * ny;
  }
}
