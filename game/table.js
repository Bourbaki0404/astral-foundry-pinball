/**
 * table.js — Complete playfield geometry & 3D toy layout for MAGMA REACTOR.
 * Logical physics space: 540 x 780, projected into true 2.5D arcade perspective
 * by renderer.js (with real z-height for 3D bumpers, wireform ramps, and boss).
 */

export const TABLE_WIDTH = 540;
export const TABLE_HEIGHT = 780;
export const BALL_RADIUS = 11;

function arcPoints(cx, cy, radius, startAngle, endAngle, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return pts;
}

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
  const topArch = arcPoints(271, 210, 247, 0, -Math.PI, 28);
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

  const shooterDivider = [
    { x: 482, y: 748 },
    { x: 482, y: 215 },
    { x: 472, y: 184 },
    { x: 458, y: 162 },
  ];

  const rightPlayfieldWall = [
    { x: 476, y: 220 },
    { x: 476, y: 635 },
    { x: 338, y: 724 },
    { x: 338, y: 778 },
  ];

  const upperLeftDeflector = [
    { x: 58, y: 170 },
    { x: 82, y: 118 },
    { x: 132, y: 80 },
  ];

  const rolloverDividers = [
    [{ x: 212, y: 92 }, { x: 212, y: 144 }],
    [{ x: 274, y: 92 }, { x: 274, y: 144 }],
  ];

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

  const oneWayGate = {
    x1: 458,
    y1: 162,
    x2: 506,
    y2: 146,
    allowNormalX: -0.35,
    allowNormalY: -0.94,
  };

  // Dual Main Flippers + 3rd Upper-Right Cross-Shot Flipper!
  const flippers = [
    {
      id: 'left',
      control: 'left',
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
      control: 'right',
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
    {
      id: 'upper-right',
      control: 'right',
      pivotX: 430,
      pivotY: 438,
      length: 56,
      baseRadius: 9,
      tipRadius: 6,
      restAngle: Math.PI - 0.54,
      activeAngle: Math.PI + 0.44,
      angle: Math.PI - 0.54,
      prevAngle: Math.PI - 0.54,
      angularVelocity: 0,
      pressed: false,
    },
  ];

  // Central 3D Mechanical Boss Toy: MAGMA CORE REACTOR
  const reactorBoss = {
    x: 250,
    y: 348,
    radius: 36,
    hp: 5,
    maxHp: 5,
    shieldAngle: 0,
    flash: 0,
    impulse: 520,
    points: 2000,
    meltdownActive: false,
  };

  // 3 Sculpted 3D-Extruded Pop Bumpers above the Reactor
  const bumpers = [
    {
      id: 'bumper-ignite',
      label: 'IGNITE',
      x: 186,
      y: 222,
      radius: 25,
      height: 22,
      impulse: 570,
      points: 800,
      color: '#ff551a',
      glow: '#ffe27a',
      flash: 0,
    },
    {
      id: 'bumper-surge',
      label: 'SURGE',
      x: 314,
      y: 222,
      radius: 25,
      height: 22,
      impulse: 570,
      points: 800,
      color: '#1cf0ff',
      glow: '#c8fbff',
      flash: 0,
    },
    {
      id: 'bumper-blast',
      label: 'BLAST',
      x: 250,
      y: 266,
      radius: 24,
      height: 24,
      impulse: 600,
      points: 1000,
      color: '#ffae2b',
      glow: '#fff3b8',
      flash: 0,
    },
  ];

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
      points: 450,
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
      points: 450,
      flash: 0,
    },
  ];

  // Twin Elevated 3D Chrome-Wireform & Translucent Neon Ramps (with z-elevation!)
  const ramps = [
    {
      id: 'ramp-lava',
      name: 'LAVA LOOP RAMP',
      color: '#ff6e1c',
      railColor: '#ffe27a',
      entry: { x: 118, y: 274, radius: 23, minVy: -110 },
      points: 4000,
      width: 28,
      flash: 0,
      path: [
        { x: 118, y: 274, z: 4 },
        { x: 102, y: 204, z: 24 },
        { x: 104, y: 136, z: 36 },
        { x: 128, y: 88, z: 42 },
        { x: 94, y: 78, z: 44 },
        { x: 60, y: 118, z: 38 },
        { x: 46, y: 206, z: 30 },
        { x: 46, y: 416, z: 18 },
        { x: 82, y: 538, z: 2 },
      ],
      exitVel: { x: 20, y: 235 },
    },
    {
      id: 'ramp-cryo',
      name: 'CRYO TURBINE RAMP',
      color: '#1cf0ff',
      railColor: '#c8fbff',
      entry: { x: 382, y: 274, radius: 23, minVy: -110 },
      points: 4000,
      width: 28,
      flash: 0,
      path: [
        { x: 382, y: 274, z: 4 },
        { x: 398, y: 204, z: 24 },
        { x: 396, y: 136, z: 36 },
        { x: 372, y: 88, z: 42 },
        { x: 406, y: 78, z: 44 },
        { x: 440, y: 118, z: 38 },
        { x: 454, y: 206, z: 30 },
        { x: 454, y: 416, z: 18 },
        { x: 418, y: 538, z: 2 },
      ],
      exitVel: { x: -20, y: 235 },
    },
  ];

  // 6 Recessed 3D Thermal Drop Targets
  const dropTargets = [
    { id: 'dt-l1', bank: 'left', x1: 90, y1: 330, x2: 90, y2: 352, normalX: 1, normalY: 0, down: false, flash: 0, points: 1250 },
    { id: 'dt-l2', bank: 'left', x1: 90, y1: 358, x2: 90, y2: 380, normalX: 1, normalY: 0, down: false, flash: 0, points: 1250 },
    { id: 'dt-l3', bank: 'left', x1: 90, y1: 386, x2: 90, y2: 408, normalX: 1, normalY: 0, down: false, flash: 0, points: 1250 },
    { id: 'dt-r1', bank: 'right', x1: 412, y1: 330, x2: 412, y2: 352, normalX: -1, normalY: 0, down: false, flash: 0, points: 1250 },
    { id: 'dt-r2', bank: 'right', x1: 412, y1: 358, x2: 412, y2: 380, normalX: -1, normalY: 0, down: false, flash: 0, points: 1250 },
    { id: 'dt-r3', bank: 'right', x1: 412, y1: 386, x2: 412, y2: 408, normalX: -1, normalY: 0, down: false, flash: 0, points: 1250 },
  ];

  // Top M-A-G Rollover Lanes
  const rollovers = [
    { id: 'roll-m', letter: 'M', x: 182, y: 118, radius: 15, lit: false, cooldown: 0 },
    { id: 'roll-a', letter: 'A', x: 243, y: 118, radius: 15, lit: false, cooldown: 0 },
    { id: 'roll-g', letter: 'G', x: 304, y: 118, radius: 15, lit: false, cooldown: 0 },
  ];

  const spinner = {
    x: 72,
    y: 230,
    width: 34,
    angle: 0,
    spinRate: 0,
    accumulatedSpins: 0,
    pointsPerSpin: 300,
  };

  const lockSaucer = {
    x: 146,
    y: 174,
    radius: 17,
    holdTimer: 0,
    heldBall: null,
    ejectVx: 145,
    ejectVy: 340,
    flash: 0,
  };

  const kickback = {
    x: 44,
    y: 626,
    radius: 16,
    armed: true,
    flash: 0,
  };

  const plunger = {
    x: 500,
    restY: 688,
    maxPull: 56,
    pull: 0,
    pulling: false,
    springVel: 0,
  };

  const posts = [
    { x: 64, y: 516, radius: 6 },
    { x: 436, y: 516, radius: 6 },
    { x: 212, y: 92, radius: 5 },
    { x: 274, y: 92, radius: 5 },
    { x: 212, y: 144, radius: 5 },
    { x: 274, y: 144, radius: 5 },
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
    reactorBoss,
    bumpers,
    slingshots,
    ramps,
    dropTargets,
    rollovers,
    spinner,
    lockSaucer,
    kickback,
    plunger,
    posts,
    drainY: 774,
    spawnPos: { x: 500, y: 664 },
  };
}
