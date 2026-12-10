/**
 * render/dmd.js — Integrated Brushed-Brass & Amber Dot-Matrix Display (DMD),
 * compact dark-walnut Cabinet Rail HUD, and translucent Smoked-Glass Bonus Tally.
 */

import { STAGE_WIDTH, STAGE_HEIGHT } from './playfield-art.js';
import { computeEndOfBallBonus } from '../rules/modes.js';

export function renderAmberDotMatrixDisplay(ctx, rules) {
  const x = 978;
  const y = 18;
  const w = 286;
  const h = 196;

  ctx.save();
  // Brushed brass & walnut DMD housing bezel
  const bezel = ctx.createLinearGradient(x, y, x + w, y + h);
  bezel.addColorStop(0, '#c89b50');
  bezel.addColorStop(0.5, '#6b4722');
  bezel.addColorStop(1, '#e6be72');
  ctx.fillStyle = bezel;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = '#24140a';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Recessed dark amber LED dot-matrix screen
  ctx.fillStyle = '#120803';
  ctx.beginPath();
  ctx.roundRect(x + 8, y + 8, w - 16, h - 16, 8);
  ctx.fill();
  ctx.strokeStyle = '#5e3210';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top mode & ball row
  ctx.font = '900 12px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillStyle = rules.lightingMode === 'storm' ? '#42e8ff' : '#ffd35c';
  ctx.fillText(rules.modeTag, x + 20, y + 30);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffae2b';
  ctx.fillText(`BALL ${rules.ballNumber} / ${rules.maxBalls}`, x + w - 20, y + 30);

  // Giant glowing amber DMD score
  ctx.shadowColor = '#ff8c1a';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffe27a';
  ctx.font = '900 42px "Courier New", monospace';
  ctx.textAlign = 'right';
  ctx.fillText(Math.floor(rules.score).toLocaleString(), x + w - 20, y + 80);
  ctx.shadowBlur = 0;

  // Event headline ticker bar
  ctx.fillStyle = 'rgba(255, 138, 28, 0.2)';
  ctx.strokeStyle = 'rgba(255, 174, 43, 0.55)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x + 18, y + 94, w - 36, 26, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#fff5d6';
  ctx.font = '900 11px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(rules.dmdHeadline.slice(0, 34), x + w * 0.5, y + 111);

  // 3 bottom stat cells (MULT | COMBO | TILT)
  const cells = [
    { label: 'MULT', val: `${rules.multiplier}X` },
    { label: 'COMBO', val: `${rules.comboCount}` },
    { label: 'TILT', val: `${rules.tiltWarnings}/3` },
  ];
  const cellW = (w - 48) / 3;
  cells.forEach((c, idx) => {
    const cx = x + 18 + idx * (cellW + 6);
    const cy = y + 130;
    ctx.fillStyle = 'rgba(255, 148, 36, 0.14)';
    ctx.strokeStyle = 'rgba(255, 174, 43, 0.38)';
    ctx.beginPath();
    ctx.roundRect(cx, cy, cellW, 46, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#e09648';
    ctx.font = '900 9.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(c.label, cx + cellW * 0.5, cy + 14);

    ctx.fillStyle = '#ffe27a';
    ctx.font = '900 18px "Courier New", monospace';
    ctx.fillText(c.val, cx + cellW * 0.5, cy + 36);
  });

  // Compact High Score plaque tucked cleanly below DMD
  const hy = y + h + 14;
  ctx.fillStyle = 'rgba(26, 14, 9, 0.88)';
  ctx.strokeStyle = 'rgba(208, 162, 84, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, hy, w, 152, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BOARDWALK CHAMPIONS', x + 14, hy + 22);

  rules.highScores.slice(0, 4).forEach((entry, idx) => {
    const ry = hy + 46 + idx * 26;
    ctx.fillStyle = entry.isCurrent ? '#ffe27a' : '#e8d4b8';
    ctx.font = entry.isCurrent ? '900 13px "Courier New", monospace' : '700 12.5px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${idx + 1}. ${entry.name}`, x + 14, ry);
    ctx.textAlign = 'right';
    ctx.fillText(entry.score.toLocaleString(), x + w - 14, ry);
  });

  // Compact Boardwalk Shot Values plaque below High Scores (eliminates blank margin)
  const sy = hy + 164;
  ctx.fillStyle = 'rgba(26, 14, 9, 0.88)';
  ctx.strokeStyle = 'rgba(208, 162, 84, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, sy, w, 134, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SHOT VALUES & MODES', x + 14, sy + 22);

  const shotGuide = [
    ['WIREFORM RAMPS', '4,500 × COMBO'],
    ['LIGHTHOUSE BEACON', '5 HITS → STORM'],
    ['S-U-N ROLLOVERS', 'UP TO 8X MULT'],
    ['HARBOR STORM', '3-BALL 2X JP'],
  ];
  shotGuide.forEach(([k, v], idx) => {
    const gy = sy + 45 + idx * 23;
    ctx.fillStyle = '#dfd0ba';
    ctx.font = '700 10.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(k, x + 14, gy);
    ctx.fillStyle = '#42e8ff';
    ctx.font = '900 10.5px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(v, x + w - 14, gy);
  });

  ctx.restore();
}

export function renderCabinetRailHud(ctx, table, rules, time) {
  const x = 16;
  const y = 18;
  const w = 236;

  ctx.save();
  // 1. Illuminated Vintage Marquee Crest (Upper-Left Wing)
  const mq = ctx.createLinearGradient(x, y, x, y + 122);
  mq.addColorStop(0, '#128ca3');
  mq.addColorStop(0.6, '#0a5366');
  mq.addColorStop(1, '#182b3a');
  ctx.fillStyle = mq;
  ctx.beginPath();
  ctx.roundRect(x, y, w, 122, 14);
  ctx.fill();
  ctx.strokeStyle = '#f2cc72';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Illustrated Sunset Lighthouse & Ocean Crest inside Backglass Badge
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + 26, 16, 0, Math.PI * 2);
  ctx.clip();
  const cSky = ctx.createLinearGradient(0, y + 10, 0, y + 42);
  cSky.addColorStop(0, '#ffae2b');
  cSky.addColorStop(0.55, '#e0482b');
  cSky.addColorStop(0.55, '#128ca3');
  cSky.addColorStop(1, '#08485a');
  ctx.fillStyle = cSky;
  ctx.fillRect(x + w * 0.5 - 16, y + 10, 32, 32);
  ctx.fillStyle = '#fff5c8';
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + 24, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(x + w * 0.5, y + 26, 16, 0, Math.PI * 2);
  ctx.strokeStyle = '#fff5dc';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#fff6dc';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('PACIFIC', x + w * 0.5, y + 66);
  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 22px "Trebuchet MS", sans-serif';
  ctx.fillText("GRAND '78", x + w * 0.5, y + 90);
  ctx.fillStyle = '#d4f6fa';
  ctx.font = '800 9.5px "Courier New", monospace';
  ctx.fillText('WIDEBODY MECHANICAL PINBALL', x + w * 0.5, y + 110);

  // 2. Compact Dark-Walnut & Brass Live Mission Rail
  const my = y + 136;
  ctx.fillStyle = 'rgba(26, 14, 9, 0.88)';
  ctx.strokeStyle = 'rgba(208, 162, 84, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, my, w, 246, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIGHTHOUSE BEACON', x + 14, my + 24);

  // Beacon charge bar
  const pct = rules.multiballActive ? 1 : rules.lighthouseHp / rules.lighthouseMaxHp;
  ctx.fillStyle = '#140a06';
  ctx.fillRect(x + 14, my + 32, w - 28, 11);
  ctx.fillStyle = rules.multiballActive ? '#24d4ec' : '#e85d2a';
  ctx.fillRect(x + 14, my + 32, (w - 28) * pct, 11);
  ctx.strokeStyle = '#c89b50';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 14, my + 32, w - 28, 11);

  const litSun = table.rollovers.filter((r) => r.lit).length;
  const downDrops = table.dropTargets.filter((t) => t.down).length;
  const rows = [
    { label: 'S-U-N LANES', val: `${litSun}/3`, lit: litSun > 0 },
    { label: 'DROP TARGETS', val: `${downDrops}/6`, lit: downDrops > 0 },
    { label: 'RAMP COMBO', val: `${rules.rampsCompleted}`, lit: rules.rampsCompleted > 0 },
    { label: 'ORBIT SPINNER', val: `x${rules.spinnersHit}`, lit: rules.spinnersHit > 0 },
    { label: 'HARBOR LOCK', val: `${rules.locksCollected}/3`, lit: rules.locksCollected > 0 },
    { label: 'KICKBACK', val: table.kickback.armed ? 'LIT' : 'OFF', lit: table.kickback.armed },
  ];

  rows.forEach((r, idx) => {
    const ry = my + 68 + idx * 28;
    ctx.beginPath();
    ctx.arc(x + 20, ry - 4, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = r.lit ? '#24d4ec' : '#4a3022';
    ctx.fill();

    ctx.fillStyle = '#efe0c8';
    ctx.font = '800 11.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(r.label, x + 32, ry);

    ctx.fillStyle = r.lit ? '#ffd35c' : '#8a6d56';
    ctx.font = '900 12px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(r.val, x + w - 14, ry);
  });

  // Compact Multiplier Ladder + Mechanical Tilt-Bob Gauge (fills left margin gracefully)
  const ty = my + 258;
  ctx.fillStyle = 'rgba(26, 14, 9, 0.88)';
  ctx.strokeStyle = 'rgba(208, 162, 84, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, ty, w, 122, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffd35c';
  ctx.font = '900 11px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('BONUS MULTIPLIER', x + 14, ty + 22);

  const multVals = [1, 2, 3, 5, 8];
  const pipW = (w - 44) / 5;
  multVals.forEach((mv, idx) => {
    const px = x + 14 + idx * (pipW + 4);
    const active = mv <= rules.multiplier;
    ctx.fillStyle = active ? '#e85d2a' : '#170c08';
    ctx.strokeStyle = active ? '#ffe27a' : '#5e3f2a';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(px, ty + 32, pipW, 24, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = active ? '#fff8e8' : '#7a5c46';
    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${mv}X`, px + pipW * 0.5, ty + 48);
  });

  // Mechanical Plumb-Bob Tilt Indicator
  ctx.fillStyle = '#d4b898';
  ctx.font = '800 10px "Courier New", monospace';
  ctx.textAlign = 'left';
  ctx.fillText(`TILT BOB: ${rules.tilted ? 'TRIPPED!' : `${rules.tiltWarnings} / 3`}`, x + 14, ty + 82);
  ctx.fillStyle = '#9e846c';
  ctx.font = '700 9.5px "Trebuchet MS", sans-serif';
  ctx.fillText('3rd Upper Flipper = Right Key', x + 14, ty + 104);

  // Top-center Storm/Multiball or Skill-Shot Ribbon when active
  if (rules.multiballActive || rules.modeTag === 'SKILL SHOT') {
    const isStorm = rules.multiballActive;
    const pulse = 0.88 + 0.12 * Math.sin(time * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = isStorm ? 'rgba(8, 22, 36, 0.92)' : 'rgba(32, 16, 8, 0.92)';
    ctx.strokeStyle = isStorm ? '#38e8ff' : '#ffd35c';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(410, 12, 460, 34, 8);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffe680';
    ctx.font = '900 14.5px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText(
      isStorm ? 'HARBOR STORM · 3-BALL MULTIBALL 2X!' : 'SKILL SHOT READY · AIM S-U-N +20,000!',
      640,
      34,
    );
  }

  ctx.restore();
}

export function renderSmokedGlassBonusSummary(ctx, phase, rules, time) {
  ctx.save();
  if (phase === 'title') {
    const pulse = 0.86 + 0.14 * Math.sin(time * 5);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(24, 12, 7, 0.92)';
    ctx.strokeStyle = '#ffd35c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(455, 584, 370, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6dc';
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', 640, 606);
    ctx.restore();
    return;
  }

  if (phase === 'paused') {
    ctx.fillStyle = 'rgba(16, 9, 5, 0.78)';
    ctx.strokeStyle = '#ffd35c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(470, 320, 340, 110, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffe27a';
    ctx.font = '900 30px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', 640, 366);
    ctx.fillStyle = '#f2e0c4';
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P or Enter to Resume', 640, 402);
    ctx.restore();
    return;
  }

  // Compact translucent Smoked-Glass Bonus Tally & Champions card (keeps 70%+ of playfield visible!)
  const cardW = 420;
  const cardH = 296;
  const cardX = (STAGE_WIDTH - cardW) * 0.5;
  const cardY = 394;

  ctx.fillStyle = 'rgba(20, 11, 7, 0.86)';
  ctx.strokeStyle = '#e6be72';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cardX, cardY, cardW, cardH, 16);
  ctx.fill();
  ctx.stroke();

  const bonus = computeEndOfBallBonus(rules);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff7248';
  ctx.font = '900 24px "Trebuchet MS", sans-serif';
  ctx.fillText('GAME OVER · BONUS TALLY', 640, cardY + 38);

  ctx.fillStyle = '#ffe27a';
  ctx.font = '900 40px "Courier New", monospace';
  ctx.fillText(Math.floor(rules.score).toLocaleString(), 640, cardY + 84);

  ctx.fillStyle = '#8cf8ff';
  ctx.font = '900 12.5px "Courier New", monospace';
  ctx.fillText(
    `RAMPS ${rules.rampsCompleted} × SPINNERS ${rules.spinnersHit} × ${bonus.multiplier}X = +${bonus.total.toLocaleString()}`,
    640,
    cardY + 114,
  );

  // Top 3 Champions
  rules.highScores.slice(0, 3).forEach((entry, idx) => {
    const ry = cardY + 148 + idx * 24;
    ctx.fillStyle = entry.isCurrent ? '#ffe27a' : '#e8d8c2';
    ctx.font = entry.isCurrent ? '900 14px "Courier New", monospace' : '700 13.5px "Courier New", monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${idx + 1}. ${entry.name}${entry.isCurrent ? '  ★ NEW #1' : ''}`, cardX + 46, ry);
    ctx.textAlign = 'right';
    ctx.fillText(entry.score.toLocaleString(), cardX + cardW - 46, ry);
  });

  // Play Again button pill
  ctx.textAlign = 'center';
  ctx.fillStyle = '#189fb8';
  ctx.beginPath();
  ctx.roundRect(640 - 118, cardY + 230, 236, 44, 10);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 15px "Trebuchet MS", sans-serif';
  ctx.fillText('PLAY AGAIN (ENTER)', 640, cardY + 258);
  ctx.restore();
}
