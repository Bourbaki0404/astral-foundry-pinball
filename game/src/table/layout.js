/**
 * table/layout.js — Widebody playfield geometry, 3-flipper assemblies,
 * elevated wireform ramp splines, and mechanical toys for PACIFIC GRAND '78.
 */

export const TABLE_METRICS = {
  width: 560,
  height: 780,
  ballRadius: 11,
  drainY: 774,
  spawnX: 520,
  spawnY: 664,
};

function sampleArc(cx, cy, radius, startAngle, endAngle, steps) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = startAngle + (endAngle - startAngle) * t;
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
  return pts;
}

function toSegments(pts, restitution = 0.56, kind = 'wall') {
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

export function buildFlipperAssemblies() {
  return [
    {
      id: 'left',
      control: 'left',
      pivotX: 158,
      pivotY: 664,
      length: 80,
      baseRadius: 11.5,
      tipRadius: 7,
      restAngle: 0.48,
      activeAngle: -0.52,
      angle: 0.48,
      prevAngle: 0.48,
      angularVelocity: 0,
      pressed: false,
      snapTrail: 0,
    },
    {
      id: 'right',
      control: 'right',
      pivotX: 356,
      pivotY: 664,
      length: 80,
      baseRadius: 11.5,
      tipRadius: 7,
      restAngle: Math.PI - 0.48,
      activeAngle: Math.PI + 0.52,
      angle: Math.PI - 0.48,
      prevAngle: Math.PI - 0.48,
      angularVelocity: 0,
      pressed: false,
      snapTrail: 0,
    },
    {
      id: 'upper-right',
      control: 'right',
      pivotX: 446,
      pivotY: 434,
      length: 58,
      baseRadius: 9.5,
      tipRadius: 6,
      restAngle: Math.PI - 0.54,
      activeAngle: Math.PI + 0.44,
      angle: Math.PI - 0.54,
      prevAngle: Math.PI - 0.54,
      angularVelocity: 0,
      pressed: false,
      snapTrail: 0,
    },
  ];
}

export function buildWireformRampSplines() {
  return [
    {
      id: 'ramp-boardwalk',
      name: 'BOARDWALK LOOP',
      color: '#e0482b',
      tint: 'rgba(224, 72, 43, 0.24)',
      entry: { x: 118, y: 274, radius: 24, minVy: -105 },
      points: 4500,
      width: 28,
      flash: 0,
      path: [
        { x: 118, y: 274, z: 4 },
        { x: 102, y: 202, z: 24 },
        { x: 104, y: 134, z: 38 },
        { x: 128, y: 86, z: 44 },
        { x: 94, y: 76, z: 46 },
        { x: 58, y: 118, z: 40 },
        { x: 46, y: 206, z: 32 },
        { x: 46, y: 416, z: 18 },
        { x: 82, y: 538, z: 2 },
      ],
      exitVel: { x: 22, y: 240 },
    },
    {
      id: 'ramp-pier',
      name: 'PIER EXPRESS',
      color: '#1298b2',
      tint: 'rgba(18, 152, 178, 0.24)',
      entry: { x: 396, y: 274, radius: 24, minVy: -105 },
      points: 4500,
      width: 28,
      flash: 0,
      path: [
        { x: 396, y: 274, z: 4 },
        { x: 412, y: 202, z: 24 },
        { x: 410, y: 134, z: 38 },
        { x: 386, y: 86, z: 44 },
        { x: 420, y: 76, z: 46 },
        { x: 456, y: 118, z: 40 },
        { x: 470, y: 206, z: 32 },
        { x: 470, y: 416, z: 18 },
        { x: 434, y: 538, z: 2 },
      ],
      exitVel: { x: -22, y: 240 },
    },
  ];
}

export function buildBoardwalkGeometry() {
  const topArch = sampleArc(281, 214, 257, 0, -Math.PI, 30);
  topArch[0] = { x: 538, y: 214 };
  topArch[topArch.length - 1] = { x: 24, y: 214 };

  const leftOuterWall = [
    { x: 24, y: 214 },
    { x: 24, y: 635 },
    { x: 164, y: 724 },
    { x: 164, y: 778 },
  ];

  const rightPlungerOuter = [
    { x: 538, y: 214 },
    { x: 538, y: 748 },
    { x: 500, y: 748 },
  ];

  const shooterDivider = [
    { x: 500, y: 748 },
    { x: 500, y: 216 },
    { x: 490, y: 184 },
    { x: 474, y: 160 },
  ];

  const rightPlayfieldWall = [
    { x: 494, y: 222 },
    { x: 494, y: 635 },
    { x: 350, y: 724 },
    { x: 350, y: 778 },
  ];

  const upperLeftDeflector = [
    { x: 58, y: 170 },
    { x: 84, y: 118 },
    { x: 136, y: 80 },
  ];

  const rolloverDividers = [
    [{ x: 222, y: 92 }, { x: 222, y: 146 }],
    [{ x: 286, y: 92 }, { x: 286, y: 146 }],
  ];

  const leftInlaneRail = [
    { x: 64, y: 516 },
    { x: 64, y: 604 },
    { x: 158, y: 658 },
  ];

  const rightInlaneRail = [
    { x: 452, y: 516 },
    { x: 452, y: 604 },
    { x: 356, y: 658 },
  ];

  const leftOrbitGuide = [
    { x: 56, y: 268 },
    { x: 86, y: 318 },
    { x: 86, y: 392 },
  ];

  const rightOrbitGuide = [
    { x: 460, y: 268 },
    { x: 430, y: 318 },
    { x: 430, y: 392 },
  ];

  const leftSlingshotBack = [
    { x: 98, y: 520 },
    { x: 98, y: 590 },
    { x: 158, y: 622 },
  ];

  const rightSlingshotBack = [
    { x: 418, y: 520 },
    { x: 418, y: 590 },
    { x: 356, y: 622 },
  ];

  const walls = [
    ...toSegments(topArch, 0.58, 'arch'),
    ...toSegments(leftOuterWall, 0.5, 'wall'),
    ...toSegments(rightPlungerOuter, 0.45, 'plunger-wall'),
    ...toSegments(shooterDivider, 0.52, 'divider'),
    ...toSegments(rightPlayfieldWall, 0.5, 'wall'),
    ...toSegments(upperLeftDeflector, 0.62, 'guide'),
    ...rolloverDividers.flatMap((d) => toSegments(d, 0.65, 'lane-divider')),
    ...toSegments(leftInlaneRail, 0.48, 'inlane'),
    ...toSegments(rightInlaneRail, 0.48, 'inlane'),
    ...toSegments(leftOrbitGuide, 0.58, 'guide'),
    ...toSegments(rightOrbitGuide, 0.58, 'guide'),
    ...toSegments(leftSlingshotBack, 0.55, 'slingshot-body'),
    ...toSegments(rightSlingshotBack, 0.55, 'slingshot-body'),
  ];

  return {
    width: TABLE_METRICS.width,
    height: TABLE_METRICS.height,
    ballRadius: TABLE_METRICS.ballRadius,
    drainY: TABLE_METRICS.drainY,
    spawnPos: { x: TABLE_METRICS.spawnX, y: TABLE_METRICS.spawnY },
    walls,
    oneWayGate: { x1: 474, y1: 160, x2: 526, y2: 144 },
    flippers: buildFlipperAssemblies(),
    ramps: buildWireformRampSplines(),
    lighthouse: {
      x: 258,
      y: 348,
      radius: 34,
      hp: 5,
      maxHp: 5,
      beamAngle: 0.42,
      flash: 0,
      impulse: 525,
      points: 2000,
      stormActive: false,
    },
    bumpers: [
      { id: 'surf', label: 'SURF', x: 190, y: 218, radius: 26, height: 24, impulse: 575, points: 800, color: '#e03e2d', glow: '#ffd68a', flash: 0 },
      { id: 'wave', label: 'WAVE', x: 326, y: 218, radius: 26, height: 24, impulse: 575, points: 800, color: '#1298b2', glow: '#b4f8ff', flash: 0 },
      { id: 'gold', label: 'GOLD', x: 258, y: 264, radius: 25, height: 26, impulse: 605, points: 1000, color: '#f2a21b', glow: '#fff4bd', flash: 0 },
    ],
    slingshots: [
      { id: 'sling-left', x1: 98, y1: 520, x2: 158, y2: 622, cornerX: 98, cornerY: 590, normalX: 0.87, normalY: -0.49, impulse: 525, points: 450, flash: 0 },
      { id: 'sling-right', x1: 418, y1: 520, x2: 356, y2: 622, cornerX: 418, cornerY: 590, normalX: -0.87, normalY: -0.49, impulse: 525, points: 450, flash: 0 },
    ],
    dropTargets: [
      { id: 'dt-l1', bank: 'left', x1: 90, y1: 330, x2: 90, y2: 352, down: false, flash: 0, points: 1250 },
      { id: 'dt-l2', bank: 'left', x1: 90, y1: 358, x2: 90, y2: 380, down: false, flash: 0, points: 1250 },
      { id: 'dt-l3', bank: 'left', x1: 90, y1: 386, x2: 90, y2: 408, down: false, flash: 0, points: 1250 },
      { id: 'dt-r1', bank: 'right', x1: 426, y1: 330, x2: 426, y2: 352, down: false, flash: 0, points: 1250 },
      { id: 'dt-r2', bank: 'right', x1: 426, y1: 358, x2: 426, y2: 380, down: false, flash: 0, points: 1250 },
      { id: 'dt-r3', bank: 'right', x1: 426, y1: 386, x2: 426, y2: 408, down: false, flash: 0, points: 1250 },
    ],
    rollovers: [
      { id: 'roll-s', letter: 'S', x: 190, y: 118, radius: 15, lit: false, cooldown: 0 },
      { id: 'roll-u', letter: 'U', x: 254, y: 118, radius: 15, lit: false, cooldown: 0 },
      { id: 'roll-n', letter: 'N', x: 318, y: 118, radius: 15, lit: false, cooldown: 0 },
    ],
    spinner: { x: 72, y: 230, width: 34, angle: 0, spinRate: 0, totalSpins: 0, pointsPerSpin: 300 },
    lockSaucer: { x: 148, y: 174, radius: 17, holdTimer: 0, heldBall: null, ejectVx: 148, ejectVy: 345, flash: 0 },
    kickback: { x: 44, y: 626, radius: 16, armed: true, flash: 0 },
    plunger: { x: 520, restY: 688, maxPull: 56, pull: 0, pulling: false },
    posts: [
      { x: 64, y: 516, radius: 6 },
      { x: 452, y: 516, radius: 6 },
      { x: 222, y: 92, radius: 5 },
      { x: 286, y: 92, radius: 5 },
      { x: 222, y: 146, radius: 5 },
      { x: 286, y: 146, radius: 5 },
      { x: 98, y: 520, radius: 6 },
      { x: 418, y: 520, radius: 6 },
      { x: 158, y: 622, radius: 6 },
      { x: 356, y: 622, radius: 6 },
    ],
  };
}
