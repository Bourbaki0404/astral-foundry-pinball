/**
 * physics/ramps.js — Elevated stainless-steel wireform ramp gate entry,
 * 3D spline traversal (x, y, z), and return-feed release into inlanes.
 */

export function sampleRampSpline3D(pts, t) {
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

export function evaluateRampGateEntry(ball, ramps, onRampEnter) {
  for (const ramp of ramps) {
    const dx = ball.x - ramp.entry.x;
    const dy = ball.y - ramp.entry.y;
    if (dx * dx + dy * dy < ramp.entry.radius * ramp.entry.radius && ball.vy < ramp.entry.minVy) {
      ball.elevated = true;
      ball.rampId = ramp.id;
      ball.rampProgress = 0.03;
      ramp.flash = 1.0;
      onRampEnter?.(ball, ramp);
      return true;
    }
  }
  return false;
}

export function releaseRampReturnFeed(ball, ramp) {
  const endPt = ramp.path[ramp.path.length - 1];
  ball.x = endPt.x;
  ball.y = endPt.y;
  ball.z = 0;
  ball.vx = ramp.exitVel.x;
  ball.vy = ramp.exitVel.y;
  ball.elevated = false;
  ball.rampId = null;
  ball.rampProgress = 0;
}

export function stepElevatedRampMotion(ball, ramps, subDt) {
  const ramp = ramps.find((r) => r.id === ball.rampId);
  if (!ramp) {
    ball.elevated = false;
    ball.rampId = null;
    return;
  }
  ball.rampProgress += subDt * 0.92;
  if (ball.rampProgress >= 1) {
    releaseRampReturnFeed(ball, ramp);
  } else {
    const p = sampleRampSpline3D(ramp.path, ball.rampProgress);
    ball.vx = (p.x - ball.x) / subDt;
    ball.vy = (p.y - ball.y) / subDt;
    ball.x = p.x;
    ball.y = p.y;
    ball.z = p.z;
  }
}
