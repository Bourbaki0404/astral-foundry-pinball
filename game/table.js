/**
 * table.js — Complete playfield geometry and layout for ASTRAL FOUNDRY.
 * Coordinate system: 540 x 780 logical units.
 * Main playfield spans x: [24 .. 476], plunger lane spans x: [484 .. 518].
 */

export const TABLE_WIDTH = 540;
export const TABLE_HEIGHT = 780;
export const BALL_RADIUS = 11;

/** Generate points along a circular arc from startAngle to endAngle (radians). */
function arcPoints(cx, cy, radius, startAngle, endAngle, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return pts;
}

/** Convert a polyline of {x, y} points into collision segments. */
function polylineToSegments(pts, restitution = 0.55, kind = 'wall') {
  const segs = [];
  for (let i = 0; i < pts.length - 1; i++) {
    segs.push({
      x1: pts[i].x,
      y1: pts[i].y,
      x2: pts[i + 1].x,
      y2: pts[i + 1].y,
      restitution,
      kind,
    });
  }
  return segs;
}

export function createTableLayout() {
  // 1. Outer cabinet arch and perimeter walls
  // Top arch sweeps from right plunger lane outer wall (x=518, y=220) over the top to left wall (x=24, y=220)
  const topArch = arcPoints(271, 210, 247, 0, -Math.PI, 28);
  // Adjust endpoints to align cleanly with x=518 and x=24
  topArch[0] = { x: 518, y: 210 };
  topArch[topArch.length - 1] = { x: 24, y: 210 };

  const leftOuterWall = [
    { x: 24, y: 210 },
    { x: 24, y: 635 },
    { x: 162, y: 724 },
    { x: 162, y: 778 },
  ];

  const rightOuterPlungerWall = [
    { x: 518, y: 210 },
    { x: 518, y: 748 },
    { x: 482, y: 748 },
  ];

  // Divider between main playfield (x<=476) and shooter lane (x>=484)
  // Opens at y=166 so launched ball enters the top arch smoothly
  const shooterDivider = [
    { x: 482, y: 748 },
    { x: 482, y: 215 },
    { x: 472, y: 184 },
    { x: 458, y: 162 },
  ];

  // Right playfield apron leading down to center drain
  const rightPlayfieldWall = [
    { x: 476, y: 220 },
    { x: 476, y: 635 },
    { x: 338, y: 724 },
    { x: 338, y: 778 },
  ];

  // Inner upper arch guide on left to funnel balls from shooter orbit into A-S-T lanes
  const upperLeftDeflector = [
    { x: 58, y: 170 },
    { x: 82, y: 118 },
    { x: 132, y: 80 },
  ];

  // Top rollover lane dividers (creating 3 lanes: A, S, T at y=108..154)
  const rolloverDividers = [
    [{ x: 212, y: 98 }, { x: 212, y: 150 }],
    [{ x: 274, y: 98 }, { x: 274, y: 150 }],
  ];

  // Left and right inlane/outlane divider rails leading directly onto flippers
  const leftInlaneRail = [
    { x: 64, y: 516 },
    { x: 64, y: 604 },
    { x: 154, y: 658 },
  ];

  const rightInlaneRail = [
    { x: 436, y: 516 },
    { x: 436, y: 604 },
    { x: 346, y: 658 },
  ];

  // Upper mid-playfield guide walls (flanking drop targets & orbit entrances)
  const leftOrbitGuide = [
    { x: 56, y: 268 },
    { x: 86, y: 318 },
    { x: 86, y: 392 },
  ];

  const rightOrbitGuide = [
    { x: 444, y: 268 },
    { x: 416, y: 318 },
    { x: 416, y: 392 },
  ];

  // Slingshot passive backs (the active hypotenuse faces the center of the table)
  const leftSlingshotBack = [
    { x: 98, y: 520 },
    { x: 98, y: 590 },
    { x: 156, y: 622 },
  ];

  const rightSlingshotBack = [
    { x: 402, y: 520 },
    { x: 402, y: 590 },
    { x: 344, y: 622 },
  ];

  const walls = [
    ...polylineToSegments(topArch, 0.58, 'arch'),
    ...polylineToSegments(leftOuterWall, 0.5, 'wall'),
    ...polylineToSegments(rightOuterPlungerWall, 0.45, 'plunger-wall'),
    ...polylineToSegments(shooterDivider, 0.52, 'divider'),
    ...polylineToSegments(rightPlayfieldWall, 0.5, 'wall'),
    ...polylineToSegments(upperLeftDeflector, 0.62, 'guide'),
    ...rolloverDividers.flatMap((d) => polylineToSegments(d, 0.65, 'lane-divider')),
    ...polylineToSegments(leftInlaneRail, 0.48, 'inlane'),
    ...polylineToSegments(rightInlaneRail, 0.48, 'inlane'),
    ...polylineToSegments(leftOrbitGuide, 0.58, 'guide'),
    ...polylineToSegments(rightOrbitGuide, 0.58, 'guide'),
    ...polylineToSegments(leftSlingshotBack, 0.55, 'slingshot-body'),
    ...polylineToSegments(rightSlingshotBack, 0.55, 'slingshot-body'),
  ];

  // One-way gate at top of shooter lane: lets ball exit plunger upward/left, blocks re-entry
  const oneWayGate = {
    x1: 458,
    y1: 162,
    x2: 506,
    y2: 146,
    allowNormalX: -0.35,
    allowNormalY: -0.94,
  };

  // Dual chrome-and-gold flippers
  const flippers = [
    {
      id: 'left',
      side: -1,
      pivotX: 154,
      pivotY: 664,
      length: 78,
      baseRadius: 11,
      tipRadius: 7,
      restAngle: 0.48,
      activeAngle: -0.52,
      angle: 0.48,
      prevAngle: 0.48,
      angularVelocity: 0,
      pressed: false,
    },
    {
      id: 'right',
      side: 1,
      pivotX: 346,
      pivotY: 664,
      length: 78,
      baseRadius: 11,
      tipRadius: 7,
      restAngle: Math.PI - 0.48,
      activeAngle: Math.PI + 0.52,
      angle: Math.PI - 0.48,
      prevAngle: Math.PI - 0.48,
      angularVelocity: 0,
      pressed: false,
    },
  ];

  // 3 Celestial Pop Bumpers in triangular cluster
  const bumpers = [
    {
      id: 'bumper-sol',
      label: 'SOL',
      x: 202,
      y: 234,
      radius: 26,
      impulse: 560,
      points: 750,
      color: '#ff9c2a',
      glow: '#ffd670',
      flash: 0,
    },
    {
      id: 'bumper-nova',
      label: 'NOVA',
      x: 298,
      y: 234,
      radius: 26,
      impulse: 560,
      points: 750,
      color: '#38e8ff',
      glow: '#b4f8ff',
      flash: 0,
    },
    {
      id: 'bumper-pulse',
      label: 'FLUX',
      x: 250,
      y: 306,
      radius: 27,
      impulse: 600,
      points: 1000,
      color: '#ff4fd8',
      glow: '#ffb6ef',
      flash: 0,
    },
  ];

  // 2 Active Slingshot Kicker edges
  const slingshots = [
    {
      id: 'sling-left',
      x1: 98,
      y1: 520,
      x2: 156,
      y2: 622,
      normalX: 0.87,
      normalY: -0.49,
      impulse: 520,
      points: 400,
      flash: 0,
    },
    {
      id: 'sling-right',
      x1: 402,
      y1: 520,
      x2: 344,
      y2: 622,
      normalX: -0.87,
      normalY: -0.49,
      impulse: 520,
      points: 400,
      flash: 0,
    },
  ];

  // 2 Elevated Translucent Scoring Ramps with smooth spline paths & return to inlanes
  const ramps = [
    {
      id: 'ramp-solar',
      name: 'SOLAR FLARE RAMP',
      color: '#ffaa2c',
      glowColor: 'rgba(255, 176, 52, 0.55)',
      entry: { x: 118, y: 274, radius: 22, minVy: -110 },
      points: 3500,
      width: 28,
      flash: 0,
      path: [
        { x: 118, y: 274 },
        { x: 102, y: 204 },
        { x: 106, y: 138 },
        { x: 128, y: 92 },
        { x: 96, y: 82 },
        { x: 64, y: 118 },
        { x: 46, y: 204 },
        { x: 46, y: 416 },
        { x: 82, y: 538 },
      ],
      exitVel: { x: 20, y: 230 },
    },
    {
      id: 'ramp-nebula',
      name: 'NEBULA FORGE RAMP',
      color: '#38e8ff',
      glowColor: 'rgba(56, 232, 255, 0.55)',
      entry: { x: 382, y: 274, radius: 22, minVy: -110 },
      points: 3500,
      width: 28,
      flash: 0,
      path: [
        { x: 382, y: 274 },
        { x: 398, y: 204 },
        { x: 394, y: 138 },
        { x: 372, y: 92 },
        { x: 404, y: 82 },
        { x: 436, y: 118 },
        { x: 454, y: 204 },
        { x: 454, y: 416 },
        { x: 418, y: 538 },
      ],
      exitVel: { x: -20, y: 230 },
    },
  ];

  // 6 Recessed Crystal Drop Targets (3 on left bank, 3 on right bank)
  const dropTargets = [
    { id: 'dt-l1', bank: 'left', x1: 90, y1: 330, x2: 90, y2: 352, normalX: 1, normalY: 0, down: false, flash: 0, points: 1200 },
    { id: 'dt-l2', bank: 'left', x1: 90, y1: 358, x2: 90, y2: 380, normalX: 1, normalY: 0, down: false, flash: 0, points: 1200 },
    { id: 'dt-l3', bank: 'left', x1: 90, y1: 386, x2: 90, y2: 408, normalX: 1, normalY: 0, down: false, flash: 0, points: 1200 },
    { id: 'dt-r1', bank: 'right', x1: 412, y1: 330, x2: 412, y2: 352, normalX: -1, normalY: 0, down: false, flash: 0, points: 1200 },
    { id: 'dt-r2', bank: 'right', x1: 412, y1: 358, x2: 412, y2: 380, normalX: -1, normalY: 0, down: false, flash: 0, points: 1200 },
    { id: 'dt-r3', bank: 'right', x1: 412, y1: 386, x2: 412, y2: 408, normalX: -1, normalY: 0, down: false, flash: 0, points: 1200 },
  ];

  // Top A-S-T Rollover Lanes
  const rollovers = [
    { id: 'roll-a', letter: 'A', x: 182, y: 124, radius: 15, lit: false, cooldown: 0 },
    { id: 'roll-s', letter: 'S', x: 243, y: 124, radius: 15, lit: false, cooldown: 0 },
    { id: 'roll-t', letter: 'T', x: 304, y: 124, radius: 15, lit: false, cooldown: 0 },
  ];

  // Left Orbit Spinner
  const spinner = {
    x: 72,
    y: 230,
    width: 34,
    angle: 0,
    spinRate: 0,
    accumulatedSpins: 0,
    pointsPerSpin: 250,
  };

  // Eclipse Core Multiball Lock Saucer (upper-center-left target pocket)
  const lockSaucer = {
    x: 152,
    y: 182,
    radius: 17,
    holdTimer: 0,
    heldBall: null,
    ejectVx: 140,
    ejectVy: 340,
    flash: 0,
  };

  // Left Outlane Kickback Laser Saver
  const kickback = {
    x: 44,
    y: 626,
    radius: 16,
    armed: true,
    flash: 0,
  };

  // Skill shot target zone in upper arch / top rollovers
  const skillShot = {
    x: 243,
    y: 124,
    active: false,
    timer: 0,
  };

  // Plunger mechanism in shooter lane
  const plunger = {
    x: 500,
    restY: 688,
    maxPull: 56,
    pull: 0,
    pulling: false,
    springVel: 0,
  };

  // Decorative brass posts (small rubberized pins)
  const posts = [
    { x: 64, y: 516, radius: 6 },
    { x: 436, y: 516, radius: 6 },
    { x: 212, y: 98, radius: 5 },
    { x: 274, y: 98, radius: 5 },
    { x: 212, y: 150, radius: 5 },
    { x: 274, y: 150, radius: 5 },
    { x: 98, y: 520, radius: 6 },
    { x: 402, y: 520, radius: 6 },
    { x: 156, y: 622, radius: 6 },
    { x: 344, y: 622, radius: 6 },
  ];

  return {
    width: TABLE_WIDTH,
    height: TABLE_HEIGHT,
    ballRadius: BALL_RADIUS,
    walls,
    topArch,
    oneWayGate,
    flippers,
    bumpers,
    slingshots,
    ramps,
    dropTargets,
    rollovers,
    spinner,
    lockSaucer,
    kickback,
    skillShot,
    plunger,
    posts,
    drainY: 774,
    spawnPos: { x: 500, y: 664 },
  };
}
