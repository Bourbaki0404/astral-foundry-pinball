/**
 * render/lighting.js — Dynamic Day/Storm General Illumination (GI),
 * volumetric Lighthouse searchlight cone, translucent playfield acrylic inserts,
 * shockwave rings, impact sparks, collision-free popups, and arcade glass glare.
 */

import { STAGE_WIDTH, STAGE_HEIGHT, projectCabinetPoint } from './playfield-art.js';

export function renderDynamicGeneralIllumination(ctx, rules) {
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

  if (rules.lightingMode === 'storm') {
    // Dramatic Midnight Harbor Storm twilight wash so lights & searchlight pop!
    const night = ctx.createRadialGradient(640, 340, 60, 640, 420, 560);
    night.addColorStop(0, 'rgba(8, 32, 54, 0.58)');
    night.addColorStop(0.55, 'rgba(6, 20, 38, 0.72)');
    night.addColorStop(1, 'rgba(3, 10, 22, 0.84)');
    ctx.fillStyle = night;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  } else {
    // Subtle golden-hour sunlit warm vignette
    const sun = ctx.createRadialGradient(640, 240, 80, 640, 420, 540);
    sun.addColorStop(0, 'rgba(255, 240, 185, 0.1)');
    sun.addColorStop(0.75, 'rgba(0, 0, 0, 0)');
    sun.addColorStop(1, 'rgba(38, 16, 4, 0.22)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, STAGE_WIDTH, STAGE_HEIGHT);
  }
  ctx.restore();
}

export function renderLighthouseSearchlight(ctx, lh, rules) {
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

  const lp = projectCabinetPoint(lh.x, lh.y, 18);
  const isStorm = rules.lightingMode === 'storm';
  ctx.translate(lp.x, lp.y);
  ctx.rotate(lh.beamAngle);

  const beam = ctx.createRadialGradient(0, 0, 18, 0, 0, isStorm ? 360 : 250);
  beam.addColorStop(0, isStorm ? 'rgba(255, 232, 130, 0.68)' : 'rgba(255, 238, 160, 0.34)');
  beam.addColorStop(0.45, isStorm ? 'rgba(56, 228, 255, 0.26)' : 'rgba(255, 215, 110, 0.14)');
  beam.addColorStop(1, 'rgba(255, 230, 140, 0)');
  ctx.fillStyle = beam;

  for (const offset of [0, Math.PI]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, isStorm ? 360 : 250, offset - 0.28, offset + 0.28);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

export function renderInsertGlowAndFlashers(ctx, table, rules, shockwaves, particles, popups, time) {
  const pulse = 0.68 + 0.32 * Math.sin(time * 6);
  const isStorm = rules.lightingMode === 'storm';

  // 1. Top S-U-N Translucent Acrylic Inserts
  for (const ro of table.rollovers) {
    const p = projectCabinetPoint(ro.x, ro.y, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.9);
    if (ro.lit) {
      ctx.shadowColor = '#ffb820';
      ctx.shadowBlur = isStorm ? 22 : 14;
    }
    ctx.beginPath();
    ctx.arc(0, 0, ro.radius, 0, Math.PI * 2);
    ctx.fillStyle = ro.lit ? '#ffe678' : isStorm ? '#1b2b3d' : '#7a4824';
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#241610';
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = ro.lit ? '#241004' : '#f2d8b4';
    ctx.font = '900 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ro.letter, 0, 1);
    ctx.restore();
  }

  // 2. Lit Directional Shot Arrows (LOOP & PIER)
  const arrows = [
    { x: 126, y: 314, rot: -0.22, color: '#ff5c38', label: 'LOOP' },
    { x: 390, y: 314, rot: 0.22, color: '#24d4ec', label: 'PIER' },
  ];
  for (const ar of arrows) {
    const p = projectCabinetPoint(ar.x, ar.y, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.9);
    ctx.rotate(ar.rot);
    ctx.shadowColor = ar.color;
    ctx.shadowBlur = isStorm ? 18 : 8;
    ctx.fillStyle = ar.color;
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.72 + 0.28 * pulse;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(13, 4);
    ctx.lineTo(5, 4);
    ctx.lineTo(5, 16);
    ctx.lineTo(-5, 16);
    ctx.lineTo(-5, 4);
    ctx.lineTo(-13, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = isStorm ? '#fff6dc' : '#241610';
    ctx.fillText(ar.label, 0, 29);
    ctx.restore();
  }

  // 3. Multiplier Diamonds (2X, 3X, 5X, 8X)
  const mults = [2, 3, 5, 8];
  mults.forEach((m, i) => {
    const p = projectCabinetPoint(204 + i * 36, 466, 0);
    const lit = rules.multiplier >= m;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.9);
    if (lit) {
      ctx.shadowColor = '#ffd354';
      ctx.shadowBlur = isStorm ? 18 : 10;
    }
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = lit ? '#ffd65c' : '#0a4859';
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2;
    ctx.fillRect(-10.5, -10.5, 21, 21);
    ctx.strokeRect(-10.5, -10.5, 21, 21);
    ctx.rotate(-Math.PI / 4);
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#241004' : '#9ed9e3';
    ctx.font = '900 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${m}X`, 0, 0.5);
    ctx.restore();
  });

  // 4. Multiball Lock Inserts (L1, L2, L3)
  for (let i = 0; i < 3; i++) {
    const p = projectCabinetPoint(226 + i * 32, 508, 0);
    const lit = rules.locksCollected > i || rules.multiballActive;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.9);
    if (lit) {
      ctx.shadowColor = '#ff5838';
      ctx.shadowBlur = isStorm ? 18 : 10;
    }
    ctx.beginPath();
    ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
    ctx.fillStyle = lit ? '#ff5838' : '#0a4a59';
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#fff8e8' : '#9ed9e3';
    ctx.font = '900 9px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`L${i + 1}`, 0, 0.5);
    ctx.restore();
  }

  // 5. Shoot Again / Ball Save Diamond above Center Drain
  const saveLit = rules.ballSaveTimer > 0;
  const blink = saveLit && (rules.ballSaveTimer > 3 || Math.floor(time * 10) % 2 === 0);
  const sp = projectCabinetPoint(257, 618, 0);
  ctx.save();
  ctx.translate(sp.x, sp.y);
  ctx.scale(sp.s, sp.s * 0.9);
  if (blink) {
    ctx.shadowColor = '#ff462e';
    ctx.shadowBlur = 18;
  }
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(28, 0);
  ctx.lineTo(0, 17);
  ctx.lineTo(-28, 0);
  ctx.closePath();
  ctx.fillStyle = blink ? '#ff462e' : '#6e3622';
  ctx.fill();
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = blink ? '#fffaf0' : '#dec0a4';
  ctx.font = '900 9px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('SAVE', 0, 0.5);
  ctx.restore();

  // 6. Impact Shockwaves & Sparks
  for (const sw of shockwaves) {
    const p = projectCabinetPoint(sw.x, sw.y, 14);
    ctx.save();
    ctx.strokeStyle = sw.color;
    ctx.globalAlpha = Math.max(0, sw.alpha);
    ctx.lineWidth = 4 * sw.alpha;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, sw.radius * p.s, sw.radius * p.s * 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  for (const pt of particles) {
    const p = projectCabinetPoint(pt.x, pt.y, 16);
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size * p.s, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 7. Collision-free staggered impact popups (max 2 visible, zero overlap!)
  const shown = popups.slice(-2);
  shown.forEach((pop, idx) => {
    const p = projectCabinetPoint(pop.x, pop.y, 32);
    const yOffset = idx === 1 ? -26 : 0;
    ctx.save();
    const alpha = Math.min(1, pop.life / 0.35);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.font = '900 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4.8;
    ctx.strokeStyle = '#1f100a';
    ctx.strokeText(pop.text, p.x, p.y + yOffset);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, p.x, p.y + yOffset);
    ctx.restore();
  });
}

export function renderPlayfieldGlassGlare(ctx) {
  ctx.save();
  // Subtle diagonal arcade glass reflection sheen
  const glare = ctx.createLinearGradient(280, 0, 980, 560);
  glare.addColorStop(0, 'rgba(255, 255, 255, 0)');
  glare.addColorStop(0.41, 'rgba(255, 255, 255, 0.065)');
  glare.addColorStop(0.47, 'rgba(255, 255, 255, 0.015)');
  glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glare;
  ctx.fillRect(220, 0, 840, STAGE_HEIGHT - 24);

  // Mirror-chrome widebody front lockdown bar with hex bolts
  const bl = projectCabinetPoint(-16, 780, 46);
  const br = projectCabinetPoint(576, 780, 46);
  const barX = bl.x - 4;
  const barW = br.x - bl.x + 8;
  const barY = STAGE_HEIGHT - 26;

  const chrome = ctx.createLinearGradient(0, barY, 0, STAGE_HEIGHT);
  chrome.addColorStop(0, '#ffffff');
  chrome.addColorStop(0.32, '#cad2da');
  chrome.addColorStop(0.74, '#7a848e');
  chrome.addColorStop(1, '#3d444c');
  ctx.fillStyle = chrome;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, 26, [6, 6, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#241610';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Lockdown bar rivets
  for (const rx of [barX + 24, barX + barW - 24]) {
    ctx.beginPath();
    ctx.arc(rx, barY + 13, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#5c646c';
    ctx.fill();
    ctx.strokeStyle = '#eef4f8';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  ctx.restore();
}
