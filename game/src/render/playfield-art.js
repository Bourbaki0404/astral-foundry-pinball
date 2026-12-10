/**
 * render/playfield-art.js — Widebody 2.5D cabinet perspective projection and
 * illustrated honey-maple boardwalk playfield artwork pre-rendered to offscreen canvas.
 */

export const STAGE_WIDTH = 1280;
export const STAGE_HEIGHT = 800;

/** Project logical playfield (x in 0..560, y in 0..780, z >= 0) onto 1280x800 widebody cabinet. */
export function projectCabinetPoint(x, y, z = 0) {
  const v = Math.max(-0.06, Math.min(1.06, y / 780));
  const scale = 0.94 + 0.42 * v;
  const sx = 640 + (x - 280) * scale;
  const sy = 16 + Math.pow(Math.max(0, v), 1.06) * 736 - z * (0.82 + 0.24 * v);
  return { x: sx, y: sy, s: scale };
}

export function paintHoneyMapleClearcoat(ctx) {
  const tl = projectCabinetPoint(12, 6, 0);
  const tr = projectCabinetPoint(548, 6, 0);
  const br = projectCabinetPoint(548, 778, 0);
  const bl = projectCabinetPoint(12, 778, 0);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.clip();

  // Warm clearcoated honey-maple base gradient
  const c = projectCabinetPoint(260, 340, 0);
  const wood = ctx.createRadialGradient(c.x, c.y, 40, c.x, c.y + 80, 560);
  wood.addColorStop(0, '#fae3b4');
  wood.addColorStop(0.45, '#e8be76');
  wood.addColorStop(0.82, '#cc954c');
  wood.addColorStop(1, '#a66d2e');
  ctx.fillStyle = wood;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // Subtle plank bands + fine woodgrain fibers projected in perspective
  for (let i = 0; i < 48; i++) {
    const lx = 16 + i * 11.2;
    const p0 = projectCabinetPoint(lx, 8, 0);
    const p1 = projectCabinetPoint(lx, 776, 0);
    ctx.strokeStyle = i % 5 === 0 ? 'rgba(122, 68, 20, 0.085)' : 'rgba(110, 62, 18, 0.045)';
    ctx.lineWidth = i % 5 === 0 ? 2.2 : 1.1;
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function paintBoardwalkCoastlineArt(ctx) {
  const tl = projectCabinetPoint(12, 6, 0);
  const tr = projectCabinetPoint(548, 6, 0);
  const br = projectCabinetPoint(548, 778, 0);
  const bl = projectCabinetPoint(12, 778, 0);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(tl.x, tl.y);
  ctx.lineTo(tr.x, tr.y);
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.closePath();
  ctx.clip();

  // 1. Golden-hour sunset sunburst rays radiating from the Lighthouse
  const sun = projectCabinetPoint(258, 348, 0);
  ctx.save();
  ctx.translate(sun.x, sun.y);
  for (let i = 0; i < 18; i++) {
    if (i % 2 !== 0) continue;
    const a0 = (i / 18) * Math.PI * 2;
    const a1 = ((i + 0.82) / 18) * Math.PI * 2;
    ctx.fillStyle = 'rgba(224, 68, 42, 0.13)';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 360, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // 2. Vintage Boardwalk Ferris Wheel & Wooden Pier Silhouette (vivid sunlit coral-gold-teal ink)
  const fw = projectCabinetPoint(150, 418, 0);
  ctx.save();
  ctx.translate(fw.x, fw.y);
  ctx.scale(fw.s, fw.s * 0.9);
  // Warm sunset aura behind Ferris wheel
  const fwAura = ctx.createRadialGradient(0, 0, 8, 0, 0, 62);
  fwAura.addColorStop(0, 'rgba(255, 198, 72, 0.32)');
  fwAura.addColorStop(1, 'rgba(255, 198, 72, 0)');
  ctx.fillStyle = fwAura;
  ctx.beginPath();
  ctx.arc(0, 0, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(18, 122, 146, 0.42)';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.arc(0, 0, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(224, 68, 42, 0.36)';
  ctx.lineWidth = 2.0;
  ctx.beginPath();
  ctx.arc(0, 0, 36, 0, Math.PI * 2);
  ctx.stroke();
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    ctx.strokeStyle = 'rgba(168, 86, 26, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 50, Math.sin(a) * 50);
    ctx.stroke();
    // Painted vintage gondola cabins around wheel rim
    ctx.fillStyle = s % 2 === 0 ? 'rgba(224, 62, 45, 0.55)' : 'rgba(18, 152, 178, 0.55)';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 50, Math.sin(a) * 50, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(110, 54, 18, 0.42)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-26, 54);
  ctx.lineTo(0, 0);
  ctx.lineTo(26, 54);
  ctx.stroke();
  ctx.restore();

  // Warm incandescent GI edge bulbs along wood playfield rails
  const giBulbs = [
    { x: 38, y: 290 }, { x: 38, y: 450 }, { x: 478, y: 290 }, { x: 478, y: 450 },
    { x: 146, y: 690 }, { x: 368, y: 690 },
  ];
  for (const gb of giBulbs) {
    const p = projectCabinetPoint(gb.x, gb.y, 0);
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26 * p.s);
    g.addColorStop(0, 'rgba(255, 244, 195, 0.55)');
    g.addColorStop(1, 'rgba(255, 200, 90, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26 * p.s, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Stylized Pacific Ocean Bay Medallion (Lower-Center Playfield)
  const med = projectCabinetPoint(258, 504, 0);
  ctx.save();
  ctx.translate(med.x, med.y);
  ctx.scale(med.s, med.s * 0.9);

  // Brass & cream art-deco medallion frame
  ctx.beginPath();
  ctx.arc(0, 0, 96, 0, Math.PI * 2);
  ctx.fillStyle = '#fff5dc';
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#241610';
  ctx.stroke();

  // Layered Pacific turquoise water fill
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  const sea = ctx.createLinearGradient(0, -86, 0, 86);
  sea.addColorStop(0, '#1ec4dc');
  sea.addColorStop(0.55, '#0e7f98');
  sea.addColorStop(1, '#084c5e');
  ctx.fillStyle = sea;
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#e03e2d';
  ctx.stroke();

  // Seafoam wave curls
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.36)';
  ctx.lineWidth = 2.2;
  for (let wy = 16; wy <= 50; wy += 16) {
    ctx.beginPath();
    ctx.moveTo(-64, wy);
    ctx.quadraticCurveTo(-32, wy - 7, 0, wy);
    ctx.quadraticCurveTo(32, wy + 7, 64, wy);
    ctx.stroke();
  }

  // Crisp vintage silkscreened lettering cleanly inside the rim
  ctx.fillStyle = '#fff6dc';
  ctx.font = '900 16px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PACIFIC GRAND', 0, 40);
  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 10px "Courier New", monospace';
  ctx.fillText('BOARDWALK · 1978', 0, 54);
  ctx.restore();

  // 4. Art-deco brass pin-striping lanes pointing toward ramps & lighthouse
  ctx.strokeStyle = 'rgba(138, 62, 18, 0.25)';
  ctx.lineWidth = 2.2;
  const stripes = [
    [{ x: 158, y: 646 }, { x: 118, y: 292 }],
    [{ x: 356, y: 646 }, { x: 396, y: 292 }],
  ];
  for (const st of stripes) {
    const a = projectCabinetPoint(st[0].x, st[0].y, 0);
    const b = projectCabinetPoint(st[1].x, st[1].y, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  // 5. Recessed Dark Walnut Shooter Lane Floor
  const sl1 = projectCabinetPoint(500, 165, 0);
  const sl2 = projectCabinetPoint(538, 165, 0);
  const sl3 = projectCabinetPoint(538, 750, 0);
  const sl4 = projectCabinetPoint(500, 750, 0);
  ctx.fillStyle = '#3f2213';
  ctx.beginPath();
  ctx.moveTo(sl1.x, sl1.y);
  ctx.lineTo(sl2.x, sl2.y);
  ctx.lineTo(sl3.x, sl3.y);
  ctx.lineTo(sl4.x, sl4.y);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

export function paintPlayfieldInsertBezelLayer(ctx) {
  // Subtle metallic screw heads & painted shot ribbon labels
  const rivets = [
    { x: 42, y: 492 }, { x: 472, y: 492 },
    { x: 154, y: 696 }, { x: 360, y: 696 },
  ];
  for (const rv of rivets) {
    const p = projectCabinetPoint(rv.x, rv.y, 0);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.2 * p.s, 0, Math.PI * 2);
    ctx.fillStyle = '#b4bdc4';
    ctx.fill();
    ctx.strokeStyle = '#3d2416';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

export function buildPlayfieldArtworkCanvas() {
  const off = document.createElement('canvas');
  off.width = STAGE_WIDTH;
  off.height = STAGE_HEIGHT;
  const ctx = off.getContext('2d');
  paintHoneyMapleClearcoat(ctx);
  paintBoardwalkCoastlineArt(ctx);
  paintPlayfieldInsertBezelLayer(ctx);
  return off;
}
