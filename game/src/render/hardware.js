/**
 * render/hardware.js — Sculpted 3D arcade cabinet walls, chrome rails,
 * mushroom pop bumpers, Lighthouse tower sculpture, twin tubular stainless
 * wireform ramps with cross-ties & cast shadows, 3 flippers, plunger, and chrome balls.
 */

import { STAGE_WIDTH, STAGE_HEIGHT, projectCabinetPoint } from './playfield-art.js';

export function drawWidebodyPerspectiveCabinet(ctx, rules, time) {
  const isStorm = rules.lightingMode === 'storm';

  // 1. Atmospheric Golden-Sunset or Coastal-Storm Arcade Room Backdrop
  const bg = ctx.createRadialGradient(640, 260, 120, 640, 400, 760);
  if (isStorm) {
    bg.addColorStop(0, '#10263a');
    bg.addColorStop(0.55, '#091522');
    bg.addColorStop(1, '#040910');
  } else {
    bg.addColorStop(0, '#6e3a1c');
    bg.addColorStop(0.52, '#341a0e');
    bg.addColorStop(1, '#140905');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);

  // Subtle warm arcade bokeh lights in outer periphery
  const bokeh = [
    { x: 110, y: 240, r: 58, c: isStorm ? 'rgba(36,210,235,0.08)' : 'rgba(255,186,72,0.09)' },
    { x: 1175, y: 290, r: 66, c: isStorm ? 'rgba(36,210,235,0.08)' : 'rgba(255,140,56,0.09)' },
    { x: 95, y: 520, r: 44, c: isStorm ? 'rgba(224,62,45,0.06)' : 'rgba(255,214,120,0.07)' },
    { x: 1185, y: 510, r: 48, c: isStorm ? 'rgba(255,190,64,0.07)' : 'rgba(28,184,207,0.07)' },
  ];
  for (const b of bokeh) {
    ctx.fillStyle = b.c;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Widebody Mahogany/Walnut Outer Cabinet Shell + 3D Inner Sidewalls
  const tl0 = projectCabinetPoint(12, 4, 0);
  const bl0 = projectCabinetPoint(12, 780, 0);
  const tl1 = projectCabinetPoint(-16, 4, 46);
  const bl1 = projectCabinetPoint(-16, 780, 46);
  const tr0 = projectCabinetPoint(548, 4, 0);
  const br0 = projectCabinetPoint(548, 780, 0);
  const tr1 = projectCabinetPoint(576, 4, 46);
  const br1 = projectCabinetPoint(576, 780, 46);

  // Outer drop shadow of the arcade cabinet
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
  ctx.beginPath();
  ctx.moveTo(tl1.x - 18, tl1.y);
  ctx.lineTo(tr1.x + 18, tr1.y);
  ctx.lineTo(br1.x + 22, STAGE_HEIGHT);
  ctx.lineTo(bl1.x - 22, STAGE_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Top dark walnut backbox header strip
  ctx.fillStyle = isStorm ? '#111a26' : '#29140b';
  ctx.beginPath();
  ctx.moveTo(tl1.x, 0);
  ctx.lineTo(tr1.x, 0);
  ctx.lineTo(tr0.x, tr0.y + 30);
  ctx.lineTo(tl0.x, tl0.y + 30);
  ctx.closePath();
  ctx.fill();

  // Left 3D Walnut Inner Wall
  const lw = ctx.createLinearGradient(tl1.x, 0, tl0.x + 26, 0);
  lw.addColorStop(0, isStorm ? '#293a4d' : '#854c2c');
  lw.addColorStop(0.38, isStorm ? '#172330' : '#4f2815');
  lw.addColorStop(1, '#1c0e08');
  ctx.fillStyle = lw;
  ctx.beginPath();
  ctx.moveTo(tl1.x, tl1.y);
  ctx.lineTo(tl0.x, tl0.y);
  ctx.lineTo(bl0.x, bl0.y);
  ctx.lineTo(bl1.x, bl1.y);
  ctx.closePath();
  ctx.fill();

  // Right 3D Walnut Inner Wall
  const rw = ctx.createLinearGradient(tr0.x - 26, 0, tr1.x, 0);
  rw.addColorStop(0, '#1c0e08');
  rw.addColorStop(0.62, isStorm ? '#172330' : '#4f2815');
  rw.addColorStop(1, isStorm ? '#293a4d' : '#854c2c');
  ctx.fillStyle = rw;
  ctx.beginPath();
  ctx.moveTo(tr0.x, tr0.y);
  ctx.lineTo(tr1.x, tr1.y);
  ctx.lineTo(br1.x, br1.y);
  ctx.lineTo(br0.x, br0.y);
  ctx.closePath();
  ctx.fill();

  // Brushed Chrome Side Armor Trim Rails along outer cabinet bevels
  const railGrad = ctx.createLinearGradient(0, 0, 0, STAGE_HEIGHT);
  railGrad.addColorStop(0, '#e8eef2');
  railGrad.addColorStop(0.5, '#9aa5ae');
  railGrad.addColorStop(1, '#f4f8fa');
  ctx.strokeStyle = railGrad;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(tl1.x, tl1.y);
  ctx.lineTo(bl1.x, bl1.y);
  ctx.moveTo(tr1.x, tr1.y);
  ctx.lineTo(br1.x, br1.y);
  ctx.stroke();

  // Warm GI / Storm Cyan inner cove lighting strips
  const pulse = 0.78 + 0.22 * Math.sin(time * 5);
  ctx.strokeStyle = isStorm
    ? `rgba(38, 224, 248, ${pulse.toFixed(2)})`
    : `rgba(255, 214, 130, ${pulse.toFixed(2)})`;
  ctx.lineWidth = 3.2;
  const lsA = projectCabinetPoint(4, 48, 20);
  const lsB = projectCabinetPoint(4, 742, 20);
  const rsA = projectCabinetPoint(556, 48, 20);
  const rsB = projectCabinetPoint(556, 742, 20);
  ctx.beginPath();
  ctx.moveTo(lsA.x, lsA.y);
  ctx.lineTo(lsB.x, lsB.y);
  ctx.moveTo(rsA.x, rsA.y);
  ctx.lineTo(rsB.x, rsB.y);
  ctx.stroke();
  ctx.restore();
}

export function drawPlayfieldRailsAndApron(ctx, table, time) {
  const drawPoly = (pts) => {
    ctx.beginPath();
    pts.forEach((pt, idx) => {
      const p = projectCabinetPoint(pt[0], pt[1], pt[2] || 0);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
  };

  // Vintage Coral-Red & Brass Lower Apron flanking the drain
  ctx.save();
  const ap = ctx.createLinearGradient(0, 620, 0, 770);
  ap.addColorStop(0, '#cc3626');
  ap.addColorStop(0.55, '#8f1e14');
  ap.addColorStop(1, '#52100a');
  ctx.fillStyle = ap;

  drawPoly([[24, 635, 7], [164, 724, 7], [164, 778, 7], [12, 778, 7], [12, 635, 7]]);
  ctx.fill();
  ctx.strokeStyle = '#f5d488';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  drawPoly([[494, 635, 7], [350, 724, 7], [350, 778, 7], [500, 778, 7], [500, 635, 7]]);
  ctx.fill();
  ctx.stroke();

  // Dark steel drain channel
  ctx.fillStyle = '#180d09';
  drawPoly([[164, 724, 0], [350, 724, 0], [350, 778, 0], [164, 778, 0]]);
  ctx.fill();

  const dp = projectCabinetPoint(257, 748, 0);
  ctx.fillStyle = 'rgba(255, 226, 170, 0.72)';
  ctx.font = '900 12px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('▼   DRAIN   ▼', dp.x, dp.y);
  ctx.restore();

  // 3D-Extruded Stainless Guide Rails & Wood Arch
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const w of table.walls) {
    const a0 = projectCabinetPoint(w.x1, w.y1, 0);
    const b0 = projectCabinetPoint(w.x2, w.y2, 0);
    const h = w.kind === 'arch' || w.kind === 'wall' ? 14 : 9;
    const a1 = projectCabinetPoint(w.x1, w.y1, h);
    const b1 = projectCabinetPoint(w.x2, w.y2, h);

    ctx.fillStyle = w.kind === 'inlane' ? '#586773' : '#5e3b22';
    ctx.beginPath();
    ctx.moveTo(a0.x, a0.y);
    ctx.lineTo(b0.x, b0.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.lineTo(a1.x, a1.y);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = w.kind === 'inlane' ? '#edf4f9' : '#d2dae0';
    ctx.lineWidth = w.kind === 'arch' || w.kind === 'wall' ? 4.6 : 3.5;
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(a1.x, a1.y);
    ctx.lineTo(b1.x, b1.y);
    ctx.stroke();
  }

  // One-way stainless wire gate
  const g = table.oneWayGate;
  const ga = projectCabinetPoint(g.x1, g.y1, 10);
  const gb = projectCabinetPoint(g.x2, g.y2, 10);
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.7 + 0.28 * Math.sin(time * 5)).toFixed(2)})`;
  ctx.lineWidth = 2.8;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.moveTo(ga.x, ga.y);
  ctx.lineTo(gb.x, gb.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

export function drawMechanicalBumpersAndTargets(ctx, table, rules, time) {
  // 1. Left Outlane Kickback
  const kb = table.kickback;
  const kbp = projectCabinetPoint(kb.x, kb.y, 4);
  ctx.save();
  ctx.translate(kbp.x, kbp.y);
  if (kb.armed) {
    const a = 0.72 + 0.28 * Math.sin(time * 7);
    ctx.strokeStyle = `rgba(24, 212, 236, ${a.toFixed(2)})`;
    ctx.lineWidth = 4.8;
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(16, 0);
    ctx.stroke();
    ctx.fillStyle = rules.lightingMode === 'storm' ? '#8cf8ff' : '#084e60';
    ctx.font = '900 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('KICKBACK', 0, -10);
  }
  ctx.restore();

  // 2. Eclipse/Harbor Lock Saucer
  const ls = table.lockSaucer;
  const lsp = projectCabinetPoint(ls.x, ls.y, 0);
  ctx.save();
  ctx.translate(lsp.x, lsp.y);
  ctx.scale(lsp.s, lsp.s * 0.9);
  ctx.beginPath();
  ctx.arc(0, 0, ls.radius, 0, Math.PI * 2);
  ctx.fillStyle = '#1b110d';
  ctx.fill();
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = ls.flash > 0.1 ? '#ffe680' : '#18b8cf';
  ctx.stroke();
  ctx.rotate(time * 2.2);
  ctx.strokeStyle = '#ffd35c';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.arc(0, 0, ls.radius - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const lsLbl = projectCabinetPoint(ls.x, ls.y + 27, 0);
  ctx.fillStyle = rules.lightingMode === 'storm' ? '#c8fbff' : '#241610';
  ctx.font = '900 10px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`LOCK ${rules.locksCollected}/3`, lsLbl.x, lsLbl.y);

  // 3. Recessed 3D Pier Drop Target Banks
  for (const t of table.dropTargets) {
    const mx = (t.x1 + t.x2) * 0.5;
    const my = (t.y1 + t.y2) * 0.5;
    const base = projectCabinetPoint(mx, my, 0);
    const top = projectCabinetPoint(mx, my, t.down ? 1 : 14);
    const halfH = Math.abs(t.y2 - t.y1) * 0.5 * base.s;
    ctx.save();
    if (t.down) {
      ctx.fillStyle = '#261710';
      ctx.strokeStyle = '#120a07';
      ctx.lineWidth = 1.2;
      ctx.fillRect(base.x - 4.5, base.y - halfH, 9, halfH * 2);
      ctx.strokeRect(base.x - 4.5, base.y - halfH, 9, halfH * 2);
    } else {
      const color = t.bank === 'left' ? '#e03e2d' : '#1298b2';
      ctx.fillStyle = '#1f120c';
      ctx.fillRect(base.x - 4.5, base.y - halfH, 9, halfH * 2);
      ctx.fillStyle = t.flash > 0.1 ? '#ffe680' : color;
      ctx.fillRect(top.x - 6, top.y - halfH, 12, halfH * 2);
      ctx.strokeStyle = '#fff8eb';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(top.x - 6, top.y - halfH, 12, halfH * 2);
    }
    ctx.restore();
  }

  // 4. Spinning Chrome Orbit Spinner
  const sp = table.spinner;
  const spp = projectCabinetPoint(sp.x, sp.y, 12);
  const scaleY = Math.max(0.2, Math.abs(Math.cos(sp.angle)));
  ctx.save();
  ctx.translate(spp.x, spp.y);
  ctx.scale(spp.s, spp.s);
  ctx.strokeStyle = '#f2f6fa';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(-sp.width * 0.55, 0);
  ctx.lineTo(sp.width * 0.55, 0);
  ctx.stroke();
  ctx.fillStyle = '#f5b335';
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 1.6;
  ctx.fillRect(-sp.width * 0.42, -5.5 * scaleY, sp.width * 0.84, 11 * scaleY);
  ctx.strokeRect(-sp.width * 0.42, -5.5 * scaleY, sp.width * 0.84, 11 * scaleY);
  ctx.restore();

  // 5. Rubber-Banded Striped Slingshots with Metal Posts
  for (const s of table.slingshots) {
    const p1 = projectCabinetPoint(s.x1, s.y1, 10);
    const pc = projectCabinetPoint(s.cornerX, s.cornerY, 10);
    const p2 = projectCabinetPoint(s.x2, s.y2, 10);
    const p1b = projectCabinetPoint(s.x1, s.y1, 0);
    const pcb = projectCabinetPoint(s.cornerX, s.cornerY, 0);
    const p2b = projectCabinetPoint(s.x2, s.y2, 0);

    ctx.save();
    ctx.fillStyle = 'rgba(36, 18, 8, 0.38)';
    ctx.beginPath();
    ctx.moveTo(p1b.x + 5, p1b.y + 6);
    ctx.lineTo(pcb.x + 5, pcb.y + 6);
    ctx.lineTo(p2b.x + 5, p2b.y + 6);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(pc.x, pc.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.closePath();
    ctx.fillStyle = s.flash > 0.1 ? '#ffe680' : '#fff5df';
    ctx.fill();
    ctx.strokeStyle = '#e03e2d';
    ctx.lineWidth = 3.2;
    ctx.stroke();

    ctx.strokeStyle = s.flash > 0.1 ? '#ff4a2e' : '#ffffff';
    ctx.lineWidth = s.flash > 0.1 ? 6.5 : 5;
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.stroke();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }

  // 6. Chrome Hex Posts
  for (const post of table.posts) {
    const p0 = projectCabinetPoint(post.x, post.y, 0);
    const p1 = projectCabinetPoint(post.x, post.y, 12);
    const r = post.radius * p1.s;
    ctx.save();
    ctx.fillStyle = '#747f8a';
    ctx.fillRect(p1.x - r * 0.7, p1.y, r * 1.4, p0.y - p1.y);
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2);
    ctx.fillStyle = '#f2f6fa';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#241610';
    ctx.stroke();
    ctx.restore();
  }

  // 7. Sculpted Chrome-Skirted Ribbed Glowing Pop Bumpers
  for (const b of table.bumpers) {
    const base = projectCabinetPoint(b.x, b.y, 0);
    const top = projectCabinetPoint(b.x, b.y, b.height + b.flash * 5);
    const sc = 1 + b.flash * 0.14;
    const rBase = b.radius * base.s * sc;
    const rTop = b.radius * top.s * sc;

    ctx.save();
    // Cast shadow onto maple playfield
    ctx.fillStyle = 'rgba(34, 16, 6, 0.38)';
    ctx.beginPath();
    ctx.ellipse(base.x + 7, base.y + 9, rBase * 1.14, rBase * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // Incandescent under-skirt flash ring
    if (b.flash > 0.05 || rules.lightingMode === 'storm') {
      const glowR = rBase * (b.flash > 0.05 ? 2.0 : 1.55);
      const gl = ctx.createRadialGradient(base.x, base.y, rBase * 0.3, base.x, base.y, glowR);
      gl.addColorStop(0, b.flash > 0.05 ? '#fff7c4' : b.color);
      gl.addColorStop(0.55, b.color + '77');
      gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl;
      ctx.beginPath();
      ctx.arc(base.x, base.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3D Chrome Metal Skirt Cylinder
    const body = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
    body.addColorStop(0, '#4f575f');
    body.addColorStop(0.35, '#f6f9fc');
    body.addColorStop(0.7, '#8d98a3');
    body.addColorStop(1, '#2f353b');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(base.x, base.y, rBase, 0, Math.PI);
    ctx.lineTo(top.x - rTop, top.y);
    ctx.arc(top.x, top.y, rTop, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Ribbed Translucent Glowing Dome Cap
    ctx.beginPath();
    ctx.arc(top.x, top.y, rTop, 0, Math.PI * 2);
    ctx.fillStyle = '#fff8e8';
    ctx.fill();
    ctx.lineWidth = 3.6;
    ctx.strokeStyle = '#241610';
    ctx.stroke();

    const cap = ctx.createRadialGradient(top.x - rTop * 0.3, top.y - rTop * 0.3, 2, top.x, top.y, rTop - 4);
    cap.addColorStop(0, '#ffffff');
    cap.addColorStop(0.32, b.flash > 0.1 ? '#fff8cc' : b.glow);
    cap.addColorStop(0.78, b.color);
    cap.addColorStop(1, '#3b120a');
    ctx.beginPath();
    ctx.arc(top.x, top.y, rTop - 4, 0, Math.PI * 2);
    ctx.fillStyle = cap;
    ctx.fill();

    // Subtle radial plastic ribs
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(top.x + Math.cos(a) * (rTop * 0.45), top.y + Math.sin(a) * (rTop * 0.45));
      ctx.lineTo(top.x + Math.cos(a) * (rTop - 5), top.y + Math.sin(a) * (rTop - 5));
      ctx.stroke();
    }

    ctx.fillStyle = '#1c0c06';
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.label, top.x, top.y + 0.5);
    ctx.restore();
  }
}

export function drawLighthouseTowerSculpture(ctx, lh, rules, time) {
  const base = projectCabinetPoint(lh.x, lh.y, 0);
  const mid = projectCabinetPoint(lh.x, lh.y, 18);
  const top = projectCabinetPoint(lh.x, lh.y, 34);
  const rBase = lh.radius * base.s;
  const rMid = lh.radius * 0.86 * mid.s;
  const rTop = lh.radius * 0.68 * top.s;
  const pulse = 0.86 + 0.14 * Math.sin(time * (lh.stormActive ? 14 : 6));

  ctx.save();
  // Ground cast shadow
  ctx.fillStyle = 'rgba(28, 12, 4, 0.42)';
  ctx.beginPath();
  ctx.ellipse(base.x + 10, base.y + 12, rBase * 1.18, rBase * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower tapered red-and-cream striped lighthouse tower body
  const towerGrad = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
  towerGrad.addColorStop(0, '#961e12');
  towerGrad.addColorStop(0.32, '#fff5e6');
  towerGrad.addColorStop(0.68, '#d93826');
  towerGrad.addColorStop(1, '#54120a');
  ctx.fillStyle = towerGrad;
  ctx.beginPath();
  ctx.arc(base.x, base.y, rBase, 0, Math.PI);
  ctx.lineTo(mid.x - rMid, mid.y);
  ctx.arc(mid.x, mid.y, rMid, Math.PI, 0, true);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Brass Catwalk Gallery Deck at z=18
  ctx.beginPath();
  ctx.arc(mid.x, mid.y, rMid + 4, 0, Math.PI * 2);
  ctx.fillStyle = '#d4a24e';
  ctx.fill();
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  // Glass Lantern Room & Glowing Fresnel Core at z=34
  const lanternGrad = ctx.createRadialGradient(top.x - 4, top.y - 4, 2, top.x, top.y, rTop);
  lanternGrad.addColorStop(0, '#ffffff');
  lanternGrad.addColorStop(0.42, lh.stormActive ? '#8cf8ff' : '#ffe878');
  lanternGrad.addColorStop(0.85, lh.stormActive ? '#1298b2' : '#f29818');
  lanternGrad.addColorStop(1, '#7a3406');
  ctx.beginPath();
  ctx.arc(top.x, top.y, rTop, 0, Math.PI * 2);
  ctx.fillStyle = lanternGrad;
  ctx.globalAlpha = pulse;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 3;
  ctx.strokeStyle = lh.flash > 0.1 ? '#ffffff' : '#d93826';
  ctx.stroke();

  // 5-segment Lighthouse Charge Ring around gallery
  for (let i = 0; i < rules.lighthouseMaxHp; i++) {
    const a0 = -Math.PI * 0.85 + (i / rules.lighthouseMaxHp) * Math.PI * 1.7;
    const a1 = a0 + (Math.PI * 1.7) / rules.lighthouseMaxHp - 0.12;
    ctx.strokeStyle = i < rules.lighthouseHp ? '#ffe680' : 'rgba(60, 35, 20, 0.35)';
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(mid.x, mid.y, rMid + 8, a0, a1);
    ctx.stroke();
  }

  ctx.fillStyle = '#241004';
  ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(lh.stormActive ? 'STORM!' : 'BEACON', top.x, top.y + 0.5);
  ctx.restore();
}

export function drawElevatedWireformRamps(ctx, ramps, time) {
  for (const ramp of ramps) {
    const groundPts = ramp.path.map((pt) => projectCabinetPoint(pt.x, pt.y, 0));
    const elevPts = ramp.path.map((pt) => projectCabinetPoint(pt.x, pt.y, pt.z));

    const traceSmooth = (pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i].x + pts[i + 1].x) * 0.5;
        const my = (pts[i].y + pts[i + 1].y) * 0.5;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
    };

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // 1. Detached soft drop shadow cast onto honey-maple playfield below
    ctx.strokeStyle = 'rgba(28, 14, 5, 0.34)';
    ctx.lineWidth = ramp.width + 4;
    traceSmooth(groundPts);
    ctx.stroke();

    // 2. Bolted chrome vertical stanchions (z=0 -> z(t))
    ctx.strokeStyle = '#9aa6b0';
    ctx.lineWidth = 4;
    for (const idx of [2, 4, 6, 7]) {
      const g = groundPts[idx];
      const e = elevPts[idx];
      if (!g || !e) continue;
      ctx.beginPath();
      ctx.moveTo(g.x, g.y);
      ctx.lineTo(e.x, e.y);
      ctx.stroke();
    }

    // 3. Translucent tinted polycarbonate track bed
    ctx.globalAlpha = 0.24 + ramp.flash * 0.24;
    ctx.strokeStyle = ramp.color;
    ctx.lineWidth = ramp.width - 2;
    traceSmooth(elevPts);
    ctx.stroke();

    // 4. Welded metallic cross-ties along the wireform ramp
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#cfd8e0';
    ctx.lineWidth = 2.4;
    for (let i = 1; i < elevPts.length - 1; i++) {
      const prev = elevPts[i - 1];
      const next = elevPts[i + 1];
      const dx = next.x - prev.x;
      const dy = next.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * (ramp.width * 0.48);
      const ny = (dx / len) * (ramp.width * 0.48);
      ctx.beginPath();
      ctx.moveTo(elevPts[i].x - nx, elevPts[i].y - ny);
      ctx.lineTo(elevPts[i].x + nx, elevPts[i].y + ny);
      ctx.stroke();
    }

    // 5. Twin Mirror-Chrome Tubular Stainless Wireform Rails
    for (const side of [-1, 1]) {
      const railPts = elevPts.map((pt, i) => {
        const prev = elevPts[Math.max(0, i - 1)];
        const next = elevPts[Math.min(elevPts.length - 1, i + 1)];
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = (-dy / len) * (ramp.width * 0.48) * side;
        const ny = (dx / len) * (ramp.width * 0.48) * side;
        return { x: pt.x + nx, y: pt.y + ny };
      });
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#1e1410';
      ctx.lineWidth = 5.4;
      traceSmooth(railPts);
      ctx.stroke();
      ctx.strokeStyle = '#f4f8fc';
      ctx.lineWidth = 3.2;
      traceSmooth(railPts);
      ctx.stroke();
    }

    // 6. Subtle luminous energy guide pulse when ramp is active/lit
    ctx.globalAlpha = 0.65 + ramp.flash * 0.35;
    ctx.strokeStyle = ramp.flash > 0.2 ? '#ffffff' : '#ffe896';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 15]);
    ctx.lineDashOffset = -time * 66;
    traceSmooth(elevPts);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }
}

export function drawSculptedFlippers(ctx, flippers) {
  for (const f of flippers) {
    const tipX = f.pivotX + Math.cos(f.angle) * f.length;
    const tipY = f.pivotY + Math.sin(f.angle) * f.length;

    const p0B = projectCabinetPoint(f.pivotX, f.pivotY, 0);
    const p0T = projectCabinetPoint(tipX, tipY, 0);
    const p1B = projectCabinetPoint(f.pivotX, f.pivotY, 11);
    const p1T = projectCabinetPoint(tipX, tipY, 11);

    const aScreen = Math.atan2(p1T.y - p1B.y, p1T.x - p1B.x);
    const nx = -Math.sin(aScreen);
    const ny = Math.cos(aScreen);
    const rB = f.baseRadius * p1B.s;
    const rT = f.tipRadius * p1T.s;

    const traceCap = (bPt, tPt, exp = 0) => {
      ctx.beginPath();
      ctx.moveTo(bPt.x + nx * (rB + exp), bPt.y + ny * (rB + exp));
      ctx.lineTo(tPt.x + nx * (rT + exp), tPt.y + ny * (rT + exp));
      ctx.arc(tPt.x, tPt.y, rT + exp, aScreen + Math.PI * 0.5, aScreen - Math.PI * 0.5, true);
      ctx.lineTo(bPt.x - nx * (rB + exp), bPt.y - ny * (rB + exp));
      ctx.arc(bPt.x, bPt.y, rB + exp, aScreen - Math.PI * 0.5, aScreen + Math.PI * 0.5, true);
      ctx.closePath();
    };

    ctx.save();
    // Crisp snap motion-blur fan when flipper swings upward!
    if (f.snapTrail > 0.15) {
      const restTipX = f.pivotX + Math.cos(f.restAngle) * f.length;
      const restTipY = f.pivotY + Math.sin(f.restAngle) * f.length;
      const rTip = projectCabinetPoint(restTipX, restTipY, 10);
      ctx.fillStyle = `rgba(255, 240, 190, ${(f.snapTrail * 0.28).toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(p1B.x, p1B.y);
      ctx.lineTo(rTip.x, rTip.y);
      ctx.lineTo(p1T.x, p1T.y);
      ctx.closePath();
      ctx.fill();
    }

    // Cast shadow
    ctx.fillStyle = 'rgba(34, 16, 6, 0.42)';
    traceCap({ x: p0B.x + 4, y: p0B.y + 6 }, { x: p0T.x + 4, y: p0T.y + 6 }, 1);
    ctx.fill();

    // Sculpted rubber sleeve rim
    ctx.fillStyle = f.id === 'upper-right' ? '#1298b2' : '#d93222';
    traceCap(p1B, p1T, 1.8);
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Ivory molded flipper top
    ctx.fillStyle = '#fff6e0';
    traceCap(p1B, p1T, -2.5);
    ctx.fill();

    // Chrome pivot screw
    ctx.beginPath();
    ctx.arc(p1B.x, p1B.y, rB * 0.44, 0, Math.PI * 2);
    ctx.fillStyle = '#d8e0e8';
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
}

export function drawChromePinballs(ctx, balls, elevatedOnly, rules) {
  for (const ball of balls) {
    if (Boolean(ball.elevated) !== elevatedOnly) continue;
    const pGround = projectCabinetPoint(ball.x, ball.y, 0);
    const pBall = projectCabinetPoint(ball.x, ball.y, (ball.z || 0) + 6);
    const r = ball.radius * pBall.s * (ball.elevated ? 1.07 : 1.0);

    ctx.save();
    const trailRGB = ball.elevated ? '56, 232, 255' : rules.lightingMode === 'storm' ? '255, 200, 86' : '255, 245, 210';
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const tPt = ball.trail[i];
      const sp = projectCabinetPoint(tPt.x, tPt.y, (tPt.z || 0) + 6);
      const frac = 1 - i / ball.trail.length;
      ctx.fillStyle = `rgba(${trailRGB}, ${(frac * 0.48).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r * (0.34 + 0.56 * frac), 0, Math.PI * 2);
      ctx.fill();
    }

    // Detached dark contact shadow at z=0
    ctx.fillStyle = 'rgba(28, 12, 4, 0.48)';
    ctx.beginPath();
    ctx.ellipse(pGround.x + 5, pGround.y + 6, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ray-traced-look mirror chrome steel sphere
    const grad = ctx.createRadialGradient(pBall.x - r * 0.36, pBall.y - r * 0.36, r * 0.08, pBall.x, pBall.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.24, '#f0f7ff');
    grad.addColorStop(0.56, '#909fae');
    grad.addColorStop(0.84, '#4e4640');
    grad.addColorStop(1, '#201812');

    ctx.beginPath();
    ctx.arc(pBall.x, pBall.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ball.elevated ? '#38e8ff' : '#241610';
    ctx.stroke();
    ctx.restore();
  }
}

export function drawCoiledSpringPlunger(ctx, plunger, balls, time) {
  const topY = plunger.restY + plunger.pull;
  const baseY = 748;

  ctx.save();
  // Calibrated Skill-Shot Tension Scale beside shooter lane
  const waiting = balls.some((b) => b.inShooterLane);
  if (waiting) {
    const ratio = plunger.pull / plunger.maxPull;
    for (let i = 0; i < 8; i++) {
      const py = 654 - i * 24;
      const p = projectCabinetPoint(506, py, 2);
      const lit = ratio > i / 8 || (ratio === 0 && Math.floor(time * 5 + i) % 4 === 0);
      ctx.fillStyle = lit ? (i >= 6 ? '#e03e2d' : i >= 3 ? '#f5a623' : '#24c6dc') : '#29150b';
      ctx.fillRect(p.x - 2, p.y - 6, 6, 13);
    }
  }

  // Coiled chrome compression spring
  ctx.strokeStyle = '#f2f6fa';
  ctx.lineWidth = 3;
  ctx.beginPath();
  const coils = 8;
  const span = Math.max(10, baseY - topY - 12);
  for (let i = 0; i <= coils; i++) {
    const t = i / coils;
    const y = topY + 12 + span * t;
    const x = plunger.x + (i % 2 === 0 ? -9 : 9);
    const pt = projectCabinetPoint(i === 0 ? plunger.x : x, i === 0 ? topY + 10 : y, 4);
    if (i === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  }
  const endPt = projectCabinetPoint(plunger.x, baseY, 4);
  ctx.lineTo(endPt.x, endPt.y);
  ctx.stroke();

  const rodA = projectCabinetPoint(plunger.x, topY + 8, 6);
  const rodB = projectCabinetPoint(plunger.x, baseY, 6);
  ctx.strokeStyle = '#b4c0ca';
  ctx.lineWidth = 4.2;
  ctx.beginPath();
  ctx.moveTo(rodA.x, rodA.y);
  ctx.lineTo(rodB.x, rodB.y);
  ctx.stroke();

  const tipPt = projectCabinetPoint(plunger.x, topY + 5, 8);
  const w = 26 * tipPt.s;
  ctx.fillStyle = '#e03e2d';
  ctx.fillRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
  ctx.strokeStyle = '#fff5e0';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
  ctx.restore();
}
