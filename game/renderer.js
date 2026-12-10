/**
 * renderer.js — True 2.5D Tactile Mechanical Arcade Renderer for PACIFIC GRAND '78.
 * Renders a sunlit lacquered honey-maple woodgrain playfield with silk-screened
 * coastal boardwalk art, walnut-and-chrome 3D cabinet walls, central 3D rotating
 * Lighthouse Beacon with sweeping spotlight beam, enamel mushroom pop bumpers,
 * twin stainless-steel wireform ramps with real cast shadows, white-rubber slingshots,
 * 3 rubberized flippers, mirror-chrome pinballs, and diagonal arcade glass sheen.
 */

const CANVAS_W = 640;
const CANVAS_H = 780;

// Procedural honey-maple woodgrain planks/fibers (deterministic)
const WOOD_GRAINS = Array.from({ length: 34 }, (_, i) => ({
  x: 20 + i * 15.2 + ((i * 7) % 5),
  alpha: 0.045 + (i % 4) * 0.018,
  width: 1.2 + (i % 3) * 0.9,
}));

export class PinballRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.logicalWidth = CANVAS_W;
    this.logicalHeight = CANVAS_H;
    this.resize();
  }

  resize() {
    this.canvas.width = Math.round(this.logicalWidth * this.dpr);
    this.canvas.height = Math.round(this.logicalHeight * this.dpr);
  }

  /** Project logical playfield (x, y, z) into 2.5D cabinet screen coordinates. */
  project(x, y, z = 0) {
    const v = Math.max(-0.08, Math.min(1.06, y / 780));
    const scale = 0.80 + 0.30 * v;
    const sx = 320 + (x - 270) * scale;
    const sy = 22 + Math.pow(Math.max(0, v), 1.06) * 712 - z * (0.76 + 0.24 * v);
    return { x: sx, y: sy, s: scale };
  }

  render(state) {
    const ctx = this.ctx;
    const { table, missions, balls, particles, shockwaves, popups, time, nudgeOffset, phase } = state;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.translate(nudgeOffset.x, nudgeOffset.y);

    // 1. Varnished Walnut 3D Cabinet Side Walls
    this.drawCabinetFrame(ctx, missions, time);

    // 2. Lacquered Honey-Maple Woodgrain Playfield & Silk-Screened Boardwalk Art
    this.drawPlayfieldDeck(ctx, table, missions, time);

    // 3. Playfield Translucent Plastic Inserts (S-U-N, ramp arrows, 2X-8X, Shoot Again)
    this.drawInserts(ctx, table, missions, time);

    // 4. Static 3D Steel Rails, Shooter Lane & Brushed-Steel Apron
    this.drawWallsAndApron(ctx, table, time);

    // 5. Lower-playfield mechanical toys & hardware
    this.drawKickback(ctx, table.kickback, time);
    this.drawLockSaucer(ctx, table.lockSaucer, missions, time);
    this.drawDropTargets(ctx, table.dropTargets);
    this.drawSpinner(ctx, table.spinner);
    this.drawSlingshots(ctx, table.slingshots);
    this.drawPosts(ctx, table.posts);
    this.drawBumpers3D(ctx, table.bumpers);
    this.drawLighthouseToy3D(ctx, table.reactorBoss, missions, time);
    this.drawPlunger(ctx, table.plunger, balls, time);
    this.drawFlippers3D(ctx, table.flippers);

    // 6. Lower-playfield mirror-chrome steel balls
    for (const ball of balls) {
      if (!ball.elevated) this.drawBall3D(ctx, ball, missions.multiballActive);
    }

    // 7. Twin Elevated Stainless-Steel Wireform Ramps (with cast shadows & stanchions)
    this.drawRamps3D(ctx, table.ramps, time);

    // 8. Elevated mirror-chrome steel balls riding ON TOP of the wireform ramps
    for (const ball of balls) {
      if (ball.elevated) this.drawBall3D(ctx, ball, missions.multiballActive);
    }

    // 9. Shockwaves, impact sparks, and crisp floating score popups
    this.drawShockwaves(ctx, shockwaves);
    this.drawParticles(ctx, particles);
    this.drawPopups(ctx, popups);

    // 10. Mirror-chrome front lockdown bar & subtle diagonal glass reflection sheen
    this.drawLockdownBarAndGlass(ctx);

    // 11. Active mode banner on upper glass
    if (missions.multiballActive && phase === 'playing') {
      this.drawModeRibbon(ctx, 'HARBOR FRENZY — 3-BALL MULTIBALL 2X!', '#1298b2', '#fff6d6', time);
    } else if (missions.tilted && phase === 'playing') {
      this.drawModeRibbon(ctx, 'TILT! PLUMB BOB TRIPPED', '#e03e2d', '#ffffff', time);
    }

    // 12. Unobtrusive attract pill on load, or crisp Pause / Game Over overlay
    if (phase === 'title') {
      this.drawAttractBanner(ctx, time);
    } else if (phase === 'gameover' || phase === 'paused') {
      this.drawOverlay(ctx, phase, missions);
    }

    ctx.restore();
  }

  drawCabinetFrame(ctx, missions, time) {
    // Rich dark walnut cavity behind top arch
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#23130c');
    bg.addColorStop(1, '#3b2014');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 3D Angled Left Walnut Cabinet Wall
    const tl0 = this.project(10, 0, 0);
    const bl0 = this.project(10, 780, 0);
    const tl1 = this.project(-8, 0, 42);
    const bl1 = this.project(-8, 780, 42);

    const leftWall = ctx.createLinearGradient(tl1.x, 0, tl0.x + 24, 0);
    leftWall.addColorStop(0, '#784428');
    leftWall.addColorStop(0.42, '#4a2615');
    leftWall.addColorStop(1, '#26120a');
    ctx.fillStyle = leftWall;
    ctx.beginPath();
    ctx.moveTo(tl1.x, tl1.y);
    ctx.lineTo(tl0.x, tl0.y);
    ctx.lineTo(bl0.x, bl0.y);
    ctx.lineTo(bl1.x, bl1.y);
    ctx.closePath();
    ctx.fill();

    // 3D Angled Right Walnut Cabinet Wall
    const tr0 = this.project(530, 0, 0);
    const br0 = this.project(530, 780, 0);
    const tr1 = this.project(548, 0, 42);
    const br1 = this.project(548, 780, 42);

    const rightWall = ctx.createLinearGradient(tr0.x - 24, 0, tr1.x, 0);
    rightWall.addColorStop(0, '#26120a');
    rightWall.addColorStop(0.58, '#4a2615');
    rightWall.addColorStop(1, '#784428');
    ctx.fillStyle = rightWall;
    ctx.beginPath();
    ctx.moveTo(tr0.x, tr0.y);
    ctx.lineTo(tr1.x, tr1.y);
    ctx.lineTo(br1.x, br1.y);
    ctx.lineTo(br0.x, br0.y);
    ctx.closePath();
    ctx.fill();

    // Warm incandescent brass GI rail strips along inner cabinet walls
    const glow = 0.78 + 0.22 * Math.sin(time * 4.5);
    ctx.save();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = missions.multiballActive
      ? `rgba(36, 208, 230, ${glow.toFixed(2)})`
      : `rgba(255, 214, 128, ${glow.toFixed(2)})`;
    const lsTop = this.project(6, 52, 18);
    const lsBot = this.project(6, 736, 18);
    ctx.beginPath();
    ctx.moveTo(lsTop.x, lsTop.y);
    ctx.lineTo(lsBot.x, lsBot.y);
    ctx.stroke();

    const rsTop = this.project(534, 52, 18);
    const rsBot = this.project(534, 736, 18);
    ctx.beginPath();
    ctx.moveTo(rsTop.x, rsTop.y);
    ctx.lineTo(rsBot.x, rsBot.y);
    ctx.stroke();
    ctx.restore();
  }

  drawPlayfieldDeck(ctx, table, missions, time) {
    const tl = this.project(14, 6, 0);
    const tr = this.project(526, 6, 0);
    const br = this.project(526, 778, 0);
    const bl = this.project(14, 778, 0);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(tl.x, tl.y);
    ctx.lineTo(tr.x, tr.y);
    ctx.lineTo(br.x, br.y);
    ctx.lineTo(bl.x, bl.y);
    ctx.closePath();
    ctx.clip();

    // 1. Sunlit Lacquered Honey-Maple Wood Playfield Base!
    const centerPt = this.project(250, 340, 0);
    const woodGrad = ctx.createRadialGradient(centerPt.x, centerPt.y, 40, centerPt.x, centerPt.y + 60, 460);
    woodGrad.addColorStop(0, '#f7dfb0');
    woodGrad.addColorStop(0.48, '#e5bc78');
    woodGrad.addColorStop(0.84, '#cc9852');
    woodGrad.addColorStop(1, '#a87236');
    ctx.fillStyle = woodGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 2. Fine Procedural Maple Woodgrain Fibers (projected in perspective)
    for (const g of WOOD_GRAINS) {
      const p0 = this.project(g.x, 10, 0);
      const p1 = this.project(g.x, 775, 0);
      ctx.strokeStyle = `rgba(110, 62, 18, ${g.alpha.toFixed(3)})`;
      ctx.lineWidth = g.width;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }

    // 3. Vintage Silk-Screened Sunburst Rays behind the Upper Bumpers & Lighthouse!
    const sunPt = this.project(250, 348, 0);
    ctx.save();
    ctx.translate(sunPt.x, sunPt.y);
    for (let i = 0; i < 16; i++) {
      if (i % 2 !== 0) continue;
      const a0 = (i / 16) * Math.PI * 2;
      const a1 = ((i + 0.85) / 16) * Math.PI * 2;
      ctx.fillStyle = 'rgba(224, 68, 42, 0.14)';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 290, a0, a1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 4. Silk-Screened Turquoise Pacific Bay Ocean Medallion (Lower-Center Playfield)
    const med = this.project(250, 504, 0);
    ctx.save();
    ctx.translate(med.x, med.y);
    ctx.scale(med.s, med.s * 0.92);

    // Cream outer vintage badge ring
    ctx.beginPath();
    ctx.arc(0, 0, 96, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5dc';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = '#241610';
    ctx.stroke();

    // Turquoise ocean bay fill
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    const seaGrad = ctx.createLinearGradient(0, -86, 0, 86);
    seaGrad.addColorStop(0, '#1ab8cf');
    seaGrad.addColorStop(0.55, '#0f7d94');
    seaGrad.addColorStop(1, '#094e61');
    ctx.fillStyle = seaGrad;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#e03e2d';
    ctx.stroke();

    // Vintage stylized wave lines
    ctx.strokeStyle = 'rgba(255, 245, 220, 0.34)';
    ctx.lineWidth = 2.2;
    for (let wy = 18; wy <= 56; wy += 16) {
      ctx.beginPath();
      ctx.moveTo(-64, wy);
      ctx.quadraticCurveTo(-32, wy - 7, 0, wy);
      ctx.quadraticCurveTo(32, wy + 7, 64, wy);
      ctx.stroke();
    }

    // Bold vintage silk-screened title
    ctx.fillStyle = '#fff6dc';
    ctx.font = '900 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PACIFIC GRAND', 0, 42);
    ctx.fillStyle = '#ffd35c';
    ctx.font = '900 10px "Courier New", monospace';
    ctx.fillText('BOARDWALK · 1978', 0, 56);
    ctx.restore();

    // 5. Rotating Golden Lighthouse Spotlight Beam sweeping across the maple woodgrain!
    if (table.reactorBoss) {
      const lp = this.project(table.reactorBoss.x, table.reactorBoss.y, 6);
      const a = table.reactorBoss.shieldAngle;
      ctx.save();
      ctx.translate(lp.x, lp.y);
      ctx.rotate(a);
      const beamGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 230);
      beamGrad.addColorStop(0, missions.multiballActive ? 'rgba(36, 220, 245, 0.42)' : 'rgba(255, 236, 150, 0.36)');
      beamGrad.addColorStop(1, 'rgba(255, 236, 150, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 230, -0.26, 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 230, Math.PI - 0.26, Math.PI + 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 6. Recessed Dark Walnut Shooter Lane Channel
    const sl1 = this.project(482, 165, 0);
    const sl2 = this.project(518, 165, 0);
    const sl3 = this.project(518, 750, 0);
    const sl4 = this.project(482, 750, 0);
    ctx.fillStyle = '#472a18';
    ctx.beginPath();
    ctx.moveTo(sl1.x, sl1.y);
    ctx.lineTo(sl2.x, sl2.y);
    ctx.lineTo(sl3.x, sl3.y);
    ctx.lineTo(sl4.x, sl4.y);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  drawInserts(ctx, table, missions, time) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);

    // 1. Top S-U-N Translucent Plastic Rollover Inserts
    for (const ro of table.rollovers) {
      const p = this.project(ro.x, ro.y, 0);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.beginPath();
      ctx.arc(0, 0, ro.radius, 0, Math.PI * 2);
      ctx.fillStyle = ro.lit ? '#ffe26a' : '#854e28';
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#241610';
      ctx.stroke();

      if (ro.lit) {
        ctx.shadowColor = '#ffb820';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = ro.lit ? '#241004' : '#f2d8b4';
      ctx.font = '900 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ro.letter, 0, 1);
      ctx.restore();
    }

    // 2. Classic Silk-Screened Directional Ramp Arrows
    this.drawRampArrow(ctx, 126, 314, -0.22, '#e03e2d', 'LOOP', pulse);
    this.drawRampArrow(ctx, 374, 314, 0.22, '#1298b2', 'PIER', pulse);

    // 3. Multiplier Diamond Inserts (2X, 3X, 5X, 8X) inside Ocean Medallion
    const multSteps = [2, 3, 5, 8];
    multSteps.forEach((m, i) => {
      const p = this.project(196 + i * 36, 466, 0);
      const lit = missions.multiplier >= m;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = lit ? '#ffd354' : '#0b4d5e';
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 2;
      ctx.fillRect(-10.5, -10.5, 21, 21);
      ctx.strokeRect(-10.5, -10.5, 21, 21);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = lit ? '#241004' : '#9ed9e3';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}X`, 0, 0.5);
      ctx.restore();
    });

    // 4. Multiball Lock Circles (L1, L2, L3)
    for (let i = 0; i < 3; i++) {
      const p = this.project(218 + i * 32, 508, 0);
      const lit = missions.locksCollected > i || missions.multiballActive;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ff5838' : '#0a4a59';
      ctx.fill();
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = lit ? '#fff8e8' : '#9ed9e3';
      ctx.font = '900 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`L${i + 1}`, 0, 0.5);
      ctx.restore();
    }

    // 5. Classic "SHOOT AGAIN / SAVE" Illuminated Diamond above Center Drain
    const saveLit = missions.ballSaveTimer > 0;
    const blink = saveLit && (missions.ballSaveTimer > 3 || Math.floor(time * 10) % 2 === 0);
    const sp = this.project(250, 618, 0);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.scale(sp.s, sp.s * 0.92);
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(27, 0);
    ctx.lineTo(0, 17);
    ctx.lineTo(-27, 0);
    ctx.closePath();
    ctx.fillStyle = blink ? '#ff462e' : '#7a3e28';
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    ctx.fillStyle = blink ? '#fffaf0' : '#dec0a4';
    ctx.font = '900 8.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAVE', 0, 0.5);
    ctx.restore();
  }

  drawRampArrow(ctx, x, y, rot, color, label, pulse) {
    const p = this.project(x, y, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.92);
    ctx.rotate(rot);
    ctx.fillStyle = color;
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
    ctx.globalAlpha = 1;
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#241610';
    ctx.fillText(label, 0, 29);
    ctx.restore();
  }

  drawWallsAndApron(ctx, table, time) {
    const drawPoly = (pts) => {
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const p = this.project(pt[0], pt[1], pt[2] || 0);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
    };

    // Classic Vintage Coral-Red & Brushed-Chrome Lower Apron flanking the drain!
    ctx.save();
    const apronGrad = ctx.createLinearGradient(0, 620, 0, 760);
    apronGrad.addColorStop(0, '#c83424');
    apronGrad.addColorStop(0.55, '#8c1f14');
    apronGrad.addColorStop(1, '#52110b');
    ctx.fillStyle = apronGrad;

    drawPoly([[24, 635, 7], [162, 724, 7], [162, 778, 7], [10, 778, 7], [10, 635, 7]]);
    ctx.fill();
    ctx.strokeStyle = '#f5d284';
    ctx.lineWidth = 2;
    ctx.stroke();

    drawPoly([[476, 635, 7], [338, 724, 7], [338, 778, 7], [482, 778, 7], [482, 635, 7]]);
    ctx.fill();
    ctx.stroke();

    // Recessed dark steel drain trough
    ctx.fillStyle = '#1c100c';
    drawPoly([[162, 724, 0], [338, 724, 0], [338, 778, 0], [162, 778, 0]]);
    ctx.fill();

    const dp = this.project(250, 750, 0);
    ctx.fillStyle = 'rgba(255, 226, 168, 0.72)';
    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼  DRAIN  ▼', dp.x, dp.y);
    ctx.restore();

    // 3D-Extruded Brushed-Steel Guide Rails & Wood Arch
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const w of table.walls) {
      const a0 = this.project(w.x1, w.y1, 0);
      const b0 = this.project(w.x2, w.y2, 0);
      const h = w.kind === 'arch' || w.kind === 'wall' ? 14 : 9;
      const a1 = this.project(w.x1, w.y1, h);
      const b1 = this.project(w.x2, w.y2, h);

      // Vertical steel wall side
      ctx.fillStyle = w.kind === 'inlane' ? '#586773' : '#5e3c24';
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.closePath();
      ctx.fill();

      // Chrome top bevel edge
      ctx.strokeStyle = w.kind === 'inlane' ? '#e8eff5' : '#cfd6dc';
      ctx.lineWidth = w.kind === 'arch' || w.kind === 'wall' ? 4.4 : 3.4;
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();
    }

    // One-way stainless wire gate
    const g = table.oneWayGate;
    const ga = this.project(g.x1, g.y1, 10);
    const gb = this.project(g.x2, g.y2, 10);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.68 + 0.3 * Math.sin(time * 5)).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(ga.x, ga.y);
    ctx.lineTo(gb.x, gb.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /** Draw the Central 3D Mechanical Toy: RED-AND-WHITE STRIPED GRAND LIGHTHOUSE BEACON! */
  drawLighthouseToy3D(ctx, boss, missions, time) {
    if (!boss) return;
    const base = this.project(boss.x, boss.y, 0);
    const top = this.project(boss.x, boss.y, 26);
    const rBase = boss.radius * base.s;
    const rTop = boss.radius * top.s;
    const pulse = 0.84 + 0.16 * Math.sin(time * (boss.meltdownActive ? 14 : 6));

    ctx.save();
    // Realistic soft cast shadow on maple playfield
    ctx.fillStyle = 'rgba(40, 20, 8, 0.36)';
    ctx.beginPath();
    ctx.ellipse(base.x + 8, base.y + 10, rBase * 1.15, rBase * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // 3D Extruded Red-and-Cream Striped Lighthouse Base Cylinder
    const cylGrad = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
    cylGrad.addColorStop(0, '#9c2014');
    cylGrad.addColorStop(0.32, '#f5ece0');
    cylGrad.addColorStop(0.68, '#d93826');
    cylGrad.addColorStop(1, '#5e140c');
    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.arc(base.x, base.y, rBase, 0, Math.PI);
    ctx.lineTo(top.x - rTop, top.y);
    ctx.arc(top.x, top.y, rTop, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Elevated Lighthouse Gallery Deck at z=26
    ctx.translate(top.x, top.y);
    ctx.beginPath();
    ctx.arc(0, 0, rTop, 0, Math.PI * 2);
    ctx.fillStyle = '#fff5e0';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = boss.flash > 0.1 ? '#ffe26a' : '#d93826';
    ctx.stroke();

    // Rotating Brass Fresnel Lantern Ring
    ctx.save();
    ctx.rotate(boss.shieldAngle);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#241610' : '#d93826';
      ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.arc(0, 0, rTop - 5, a, a + 0.62);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing Golden / Turquoise Beacon Dome
    const domeR = rTop * 0.56 * (1 + boss.flash * 0.15);
    const domeGrad = ctx.createRadialGradient(-domeR * 0.3, -domeR * 0.3, 2, 0, 0, domeR);
    domeGrad.addColorStop(0, '#ffffff');
    domeGrad.addColorStop(0.4, boss.meltdownActive ? '#8cf8ff' : '#ffe678');
    domeGrad.addColorStop(0.8, boss.meltdownActive ? '#1298b2' : '#f29818');
    domeGrad.addColorStop(1, '#7a3406');
    ctx.beginPath();
    ctx.arc(0, 0, domeR, 0, Math.PI * 2);
    ctx.fillStyle = domeGrad;
    ctx.globalAlpha = pulse;
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // 5-Hit Beacon Lock Segments around outer gallery
    const hp = missions.bossHp;
    const maxHp = missions.bossMaxHp;
    for (let i = 0; i < maxHp; i++) {
      const a0 = -Math.PI * 0.85 + (i / maxHp) * Math.PI * 1.7;
      const a1 = a0 + (Math.PI * 1.7) / maxHp - 0.12;
      ctx.strokeStyle = i < hp ? '#e03e2d' : 'rgba(60, 35, 20, 0.25)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rTop + 5, a0, a1);
      ctx.stroke();
    }

    ctx.fillStyle = '#241004';
    ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(boss.meltdownActive ? 'FRENZY' : 'BEACON', 0, 0.5);
    ctx.restore();
  }

  /** Draw 3D Vintage Enamel & Chrome Mushroom Pop Bumpers with crisp cast shadows! */
  drawBumpers3D(ctx, bumpers) {
    for (const b of bumpers) {
      const base = this.project(b.x, b.y, 0);
      const top = this.project(b.x, b.y, b.height + b.flash * 5);
      const scale = 1 + b.flash * 0.14;
      const rBase = b.radius * base.s * scale;
      const rTop = b.radius * top.s * scale;

      ctx.save();
      // Crisp cast shadow on the honey-maple wood
      ctx.fillStyle = 'rgba(42, 22, 8, 0.34)';
      ctx.beginPath();
      ctx.ellipse(base.x + 6, base.y + 8, rBase * 1.12, rBase * 0.92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm incandescent skirt glow on flash
      if (b.flash > 0.05) {
        const glow = ctx.createRadialGradient(base.x, base.y, rBase * 0.3, base.x, base.y, rBase * 1.9);
        glow.addColorStop(0, '#fff5b8');
        glow.addColorStop(0.55, b.color + '88');
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(base.x, base.y, rBase * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3D Chrome Metal Skirt Cylinder
      const bodyGrad = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
      bodyGrad.addColorStop(0, '#5a626a');
      bodyGrad.addColorStop(0.35, '#f2f6fa');
      bodyGrad.addColorStop(0.7, '#909aa3');
      bodyGrad.addColorStop(1, '#363c42');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(base.x, base.y, rBase, 0, Math.PI);
      ctx.lineTo(top.x - rTop, top.y);
      ctx.arc(top.x, top.y, rTop, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      // Elevated Cream-and-Enamel Vintage Mushroom Cap
      ctx.beginPath();
      ctx.arc(top.x, top.y, rTop, 0, Math.PI * 2);
      ctx.fillStyle = '#fff7e6';
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#241610';
      ctx.stroke();

      const cap = ctx.createRadialGradient(top.x - rTop * 0.3, top.y - rTop * 0.3, 2, top.x, top.y, rTop - 4);
      cap.addColorStop(0, '#ffffff');
      cap.addColorStop(0.32, b.flash > 0.1 ? '#fff7c4' : b.glow);
      cap.addColorStop(0.75, b.color);
      cap.addColorStop(1, '#3d140c');
      ctx.beginPath();
      ctx.arc(top.x, top.y, rTop - 4, 0, Math.PI * 2);
      ctx.fillStyle = cap;
      ctx.fill();

      ctx.fillStyle = '#1c0c06';
      ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, top.x, top.y + 0.5);
      ctx.restore();
    }
  }

  /** Draw Classic Vintage Red-and-Cream Striped Slingshots with Taut White Rubber Bands! */
  drawSlingshots(ctx, slingshots) {
    for (const s of slingshots) {
      const isLeft = s.id === 'sling-left';
      const cx = isLeft ? 98 : 402;
      const cy = 590;

      const p1 = this.project(s.x1, s.y1, 10);
      const pc = this.project(cx, cy, 10);
      const p2 = this.project(s.x2, s.y2, 10);
      const p1b = this.project(s.x1, s.y1, 0);
      const pcb = this.project(cx, cy, 0);
      const p2b = this.project(s.x2, s.y2, 0);

      ctx.save();
      // Cast shadow on wood
      ctx.fillStyle = 'rgba(40, 20, 8, 0.35)';
      ctx.beginPath();
      ctx.moveTo(p1b.x + 4, p1b.y + 5);
      ctx.lineTo(pcb.x + 4, pcb.y + 5);
      ctx.lineTo(p2b.x + 4, p2b.y + 5);
      ctx.closePath();
      ctx.fill();

      // Vintage cream-and-coral plastic slingshot housing
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(pc.x, pc.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = s.flash > 0.1 ? '#ffe680' : '#fff5df';
      ctx.fill();
      ctx.strokeStyle = '#e03e2d';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Taut classic white rubber kicker band
      ctx.strokeStyle = s.flash > 0.1 ? '#ff4a2e' : '#ffffff';
      ctx.lineWidth = s.flash > 0.1 ? 6.5 : 4.8;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawDropTargets(ctx, targets) {
    for (const t of targets) {
      const midX = (t.x1 + t.x2) * 0.5;
      const midY = (t.y1 + t.y2) * 0.5;
      const base = this.project(midX, midY, 0);
      const top = this.project(midX, midY, t.down ? 1 : 13);
      const halfH = Math.abs(t.y2 - t.y1) * 0.5 * base.s;

      ctx.save();
      if (t.down) {
        ctx.fillStyle = '#3b2416';
        ctx.strokeStyle = '#241610';
        ctx.lineWidth = 1.2;
        ctx.fillRect(base.x - 4, base.y - halfH, 8, halfH * 2);
        ctx.strokeRect(base.x - 4, base.y - halfH, 8, halfH * 2);
      } else {
        const color = t.bank === 'left' ? '#e03e2d' : '#1298b2';
        ctx.fillStyle = t.flash > 0.1 ? '#ffe680' : color;
        ctx.fillRect(top.x - 5.5, top.y - halfH, 11, halfH * 2);
        ctx.strokeStyle = '#fff8eb';
        ctx.lineWidth = 1.8;
        ctx.strokeRect(top.x - 5.5, top.y - halfH, 11, halfH * 2);
      }
      ctx.restore();
    }
  }

  drawSpinner(ctx, spinner) {
    const p = this.project(spinner.x, spinner.y, 12);
    const scaleY = Math.max(0.22, Math.abs(Math.cos(spinner.angle)));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = '#f2f6fa';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(-spinner.width * 0.55, 0);
    ctx.lineTo(spinner.width * 0.55, 0);
    ctx.stroke();

    ctx.fillStyle = '#f5b335';
    ctx.strokeStyle = '#241610';
    ctx.lineWidth = 1.6;
    ctx.fillRect(-spinner.width * 0.42, -5.5 * scaleY, spinner.width * 0.84, 11 * scaleY);
    ctx.strokeRect(-spinner.width * 0.42, -5.5 * scaleY, spinner.width * 0.84, 11 * scaleY);
    ctx.restore();
  }

  drawLockSaucer(ctx, saucer, missions, time) {
    const p = this.project(saucer.x, saucer.y, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.92);

    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#241610';
    ctx.fill();
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = saucer.flash > 0.1 ? '#ffe680' : '#1298b2';
    ctx.stroke();

    ctx.rotate(time * 2.2);
    ctx.strokeStyle = '#ffd354';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const lbl = this.project(saucer.x, saucer.y + 27, 0);
    ctx.fillStyle = '#241610';
    ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LOCK ${missions.locksCollected}/3`, lbl.x, lbl.y);
  }

  drawKickback(ctx, kb, time) {
    const p = this.project(kb.x, kb.y, 4);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (kb.armed) {
      const alpha = 0.72 + 0.28 * Math.sin(time * 7);
      ctx.strokeStyle = `rgba(18, 152, 178, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      ctx.fillStyle = '#094e61';
      ctx.font = '900 8.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KICK', 0, -9);
    } else {
      ctx.strokeStyle = '#75563c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPosts(ctx, posts) {
    for (const post of posts) {
      const p0 = this.project(post.x, post.y, 0);
      const p1 = this.project(post.x, post.y, 12);
      const r = post.radius * p1.s;
      ctx.save();
      ctx.fillStyle = '#757e87';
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
  }

  drawPlunger(ctx, plunger, balls, time) {
    const topY = plunger.restY + plunger.pull;
    const baseY = 746;

    ctx.save();
    const ballWaiting = balls.some((b) => b.inShooterLane);
    if (ballWaiting) {
      const powerRatio = plunger.pull / plunger.maxPull;
      for (let i = 0; i < 8; i++) {
        const py = 656 - i * 24;
        const p = this.project(488, py, 2);
        const lit = powerRatio > i / 8 || (powerRatio === 0 && Math.floor(time * 5 + i) % 4 === 0);
        ctx.fillStyle = lit ? (i >= 6 ? '#e03e2d' : i >= 3 ? '#f5a623' : '#24c6dc') : '#301b10';
        ctx.fillRect(p.x - 2, p.y - 6, 5.5, 13);
      }
    }

    // Coiled steel compression spring
    ctx.strokeStyle = '#f0f4f8';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    const coils = 8;
    const span = Math.max(10, baseY - topY - 12);
    for (let i = 0; i <= coils; i++) {
      const t = i / coils;
      const y = topY + 12 + span * t;
      const x = plunger.x + (i % 2 === 0 ? -9 : 9);
      const pt = this.project(i === 0 ? plunger.x : x, i === 0 ? topY + 10 : y, 4);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    const endPt = this.project(plunger.x, baseY, 4);
    ctx.lineTo(endPt.x, endPt.y);
    ctx.stroke();

    // Plunger steel rod
    const rodA = this.project(plunger.x, topY + 8, 6);
    const rodB = this.project(plunger.x, baseY, 6);
    ctx.strokeStyle = '#b8c2cc';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rodA.x, rodA.y);
    ctx.lineTo(rodB.x, rodB.y);
    ctx.stroke();

    // Rubberized red-and-chrome plunger tip
    const tipPt = this.project(plunger.x, topY + 5, 8);
    const w = 26 * tipPt.s;
    ctx.fillStyle = '#e03e2d';
    ctx.fillRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
    ctx.strokeStyle = '#fff5e0';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
    ctx.restore();
  }

  /** Draw Classic Cream-and-Red Rubberized 3D Flippers (Dual Main + 3rd Upper-Right!). */
  drawFlippers3D(ctx, flippers) {
    for (const f of flippers) {
      const tipX = f.pivotX + Math.cos(f.angle) * f.length;
      const tipY = f.pivotY + Math.sin(f.angle) * f.length;

      const p0Base = this.project(f.pivotX, f.pivotY, 0);
      const p0Tip = this.project(tipX, tipY, 0);
      const p1Base = this.project(f.pivotX, f.pivotY, 10);
      const p1Tip = this.project(tipX, tipY, 10);

      const angleScreen = Math.atan2(p1Tip.y - p1Base.y, p1Tip.x - p1Base.x);
      const nx = -Math.sin(angleScreen);
      const ny = Math.cos(angleScreen);
      const rBase = f.baseRadius * p1Base.s;
      const rTip = f.tipRadius * p1Tip.s;

      const traceCapsule = (bPt, tPt, expand = 0) => {
        ctx.beginPath();
        ctx.moveTo(bPt.x + nx * (rBase + expand), bPt.y + ny * (rBase + expand));
        ctx.lineTo(tPt.x + nx * (rTip + expand), tPt.y + ny * (rTip + expand));
        ctx.arc(tPt.x, tPt.y, rTip + expand, angleScreen + Math.PI * 0.5, angleScreen - Math.PI * 0.5, true);
        ctx.lineTo(bPt.x - nx * (rBase + expand), bPt.y - ny * (rBase + expand));
        ctx.arc(bPt.x, bPt.y, rBase + expand, angleScreen - Math.PI * 0.5, angleScreen + Math.PI * 0.5, true);
        ctx.closePath();
      };

      ctx.save();
      // Cast shadow on honey-maple wood
      ctx.fillStyle = 'rgba(40, 20, 8, 0.36)';
      traceCapsule({ x: p0Base.x + 3, y: p0Base.y + 5 }, { x: p0Tip.x + 3, y: p0Tip.y + 5 }, 1);
      ctx.fill();

      // Classic red rubber sleeve rim
      ctx.fillStyle = f.id === 'upper-right' ? '#1298b2' : '#d93222';
      traceCapsule(p1Base, p1Tip, 1.5);
      ctx.fill();
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Ivory/cream molded plastic flipper top
      ctx.fillStyle = '#fff6e0';
      traceCapsule(p1Base, p1Tip, -2.5);
      ctx.fill();

      // Chrome pivot screw
      ctx.beginPath();
      ctx.arc(p1Base.x, p1Base.y, rBase * 0.45, 0, Math.PI * 2);
      ctx.fillStyle = '#d4dce3';
      ctx.fill();
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Draw Twin 3D Stainless-Steel Wireform Ramps with crisp cast shadows onto the maple wood! */
  drawRamps3D(ctx, ramps, time) {
    for (const ramp of ramps) {
      const groundPts = ramp.path.map((pt) => this.project(pt.x, pt.y, 0));
      const elevPts = ramp.path.map((pt) => this.project(pt.x, pt.y, pt.z));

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

      // 1. Crisp soft shadow cast onto honey-maple playfield below!
      ctx.strokeStyle = 'rgba(42, 22, 8, 0.32)';
      ctx.lineWidth = ramp.width + 2;
      traceSmooth(groundPts);
      ctx.stroke();

      // 2. Vertical bolted steel support stanchions (z=0 -> z(t))
      ctx.strokeStyle = '#7c8791';
      ctx.lineWidth = 3.6;
      for (const idx of [2, 4, 6, 7]) {
        const g = groundPts[idx];
        const e = elevPts[idx];
        if (!g || !e) continue;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
      }

      // 3. Clear tinted acrylic track bed (shows maple woodgrain underneath!)
      ctx.globalAlpha = 0.24 + ramp.flash * 0.2;
      ctx.strokeStyle = ramp.color;
      ctx.lineWidth = ramp.width - 2;
      traceSmooth(elevPts);
      ctx.stroke();

      // 4. Twin Mirror-Chrome Stainless Steel Wireform Side Rails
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
        ctx.strokeStyle = '#241610';
        ctx.lineWidth = 5.2;
        traceSmooth(railPts);
        ctx.stroke();

        ctx.strokeStyle = '#f2f7fc';
        ctx.lineWidth = 3;
        traceSmooth(railPts);
        ctx.stroke();
      }

      // 5. Animated golden/white directional chase lights inside the ramp
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = ramp.flash > 0.2 ? '#ffffff' : '#ffe680';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 12]);
      ctx.lineDashOffset = -time * 62;
      traceSmooth(elevPts);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  /** Draw Mirror-Chrome Steel Pinball with sky/wood reflections and real ground shadow! */
  drawBall3D(ctx, ball, multiballActive) {
    const pGround = this.project(ball.x, ball.y, 0);
    const pBall = this.project(ball.x, ball.y, (ball.z || 0) + 6);
    const r = ball.radius * pBall.s;

    ctx.save();
    // Subtle luminous speed streak
    const trailRGB = ball.elevated ? '36, 208, 230' : multiballActive ? '245, 166, 35' : '255, 255, 255';
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const tPt = ball.trail[i];
      const sp = this.project(tPt.x, tPt.y, (tPt.z || 0) + 6);
      const frac = 1 - i / ball.trail.length;
      ctx.fillStyle = `rgba(${trailRGB}, ${(frac * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r * (0.35 + 0.56 * frac), 0, Math.PI * 2);
      ctx.fill();
    }

    // Real ground drop shadow at z=0
    ctx.fillStyle = 'rgba(42, 20, 8, 0.44)';
    ctx.beginPath();
    ctx.ellipse(pGround.x + 4, pGround.y + 5, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // Mirror-chrome steel sphere with crisp bright studio highlight + warm wood bounce
    const grad = ctx.createRadialGradient(pBall.x - r * 0.36, pBall.y - r * 0.36, r * 0.08, pBall.x, pBall.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.26, '#edf5fc');
    grad.addColorStop(0.58, '#8c99a8');
    grad.addColorStop(0.84, '#4e4742');
    grad.addColorStop(1, '#241b16');

    ctx.beginPath();
    ctx.arc(pBall.x, pBall.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#241610';
    ctx.stroke();
    ctx.restore();
  }

  drawShockwaves(ctx, shockwaves) {
    for (const sw of shockwaves) {
      const p = this.project(sw.x, sw.y, 12);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 4 * sw.alpha;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, sw.radius * p.s, sw.radius * p.s * 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const pt of particles) {
      const p = this.project(pt.x, pt.y, 14);
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, pt.size * p.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPopups(ctx, popups) {
    for (const pop of popups) {
      const p = this.project(pop.x, pop.y, 28);
      ctx.save();
      const alpha = Math.min(1, pop.life / 0.35);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#241610';
      ctx.strokeText(pop.text, p.x, p.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, p.x, p.y);
      ctx.restore();
    }
  }

  drawLockdownBarAndGlass(ctx) {
    ctx.save();
    // Subtle sunlit diagonal arcade glass glare streak
    const glare = ctx.createLinearGradient(70, 0, 560, 490);
    glare.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.41, 'rgba(255, 255, 255, 0.085)');
    glare.addColorStop(0.48, 'rgba(255, 255, 255, 0.02)');
    glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H - 22);

    // Mirror-chrome front lockdown bar with rivets
    const barGrad = ctx.createLinearGradient(0, CANVAS_H - 22, 0, CANVAS_H);
    barGrad.addColorStop(0, '#ffffff');
    barGrad.addColorStop(0.32, '#c8d0d8');
    barGrad.addColorStop(0.72, '#7d8690');
    barGrad.addColorStop(1, '#474e56');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, CANVAS_H - 22, CANVAS_W, 22);
    ctx.fillStyle = '#241610';
    ctx.fillRect(0, CANVAS_H - 23, CANVAS_W, 2);
    ctx.restore();
  }

  drawModeRibbon(ctx, text, borderColor, textColor, time) {
    ctx.save();
    const pulse = 0.9 + 0.1 * Math.sin(time * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(36, 22, 16, 0.92)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(102, 14, 436, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '900 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 320, 32);
    ctx.restore();
  }

  /** Sleek non-blocking attract-mode launch pill (keeps entire playfield visible!). */
  drawAttractBanner(ctx, time) {
    const pulse = 0.85 + 0.15 * Math.sin(time * 5);
    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(36, 22, 16, 0.92)';
    ctx.strokeStyle = '#ffd35c';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(148, 560, 344, 44, 22);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff6dc';
    ctx.font = '900 15px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PRESS SPACE OR CLICK TO LAUNCH', 320, 582);
    ctx.restore();
  }

  drawOverlay(ctx, phase, missions) {
    ctx.save();
    ctx.fillStyle = 'rgba(36, 20, 12, 0.56)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cardX = 104;
    const cardY = 200;
    const cardW = 432;
    const cardH = 346;

    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, '#fffaf0');
    cardGrad.addColorStop(1, '#f0dfc0');
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = '#e03e2d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    const cx = CANVAS_W * 0.5;

    if (phase === 'paused') {
      ctx.fillStyle = '#0f7d94';
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', cx, cardY + 120);
      ctx.fillStyle = '#3d2217';
      ctx.font = '800 16px "Trebuchet MS", sans-serif';
      ctx.fillText('Press P or Enter to Resume Play', cx, cardY + 178);
    } else if (phase === 'gameover') {
      ctx.fillStyle = '#e03e2d';
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.fillText('GAME OVER', cx, cardY + 56);

      ctx.fillStyle = '#7a4b2a';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.fillText('FINAL BOARDWALK SCORE', cx, cardY + 86);

      ctx.fillStyle = '#241610';
      ctx.font = '900 42px "Courier New", monospace';
      ctx.fillText(missions.score.toLocaleString(), cx, cardY + 132);

      ctx.fillStyle = '#0f7d94';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.fillText('— BOARDWALK CHAMPIONS —', cx, cardY + 166);

      const top3 = missions.highScores.slice(0, 3);
      top3.forEach((entry, idx) => {
        const y = cardY + 194 + idx * 24;
        ctx.fillStyle = entry.isCurrent ? '#e03e2d' : '#3b2014';
        ctx.font = entry.isCurrent ? '900 15px "Courier New", monospace' : '800 14px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${entry.name}`, cardX + 64, y);
        ctx.textAlign = 'right';
        ctx.fillText(entry.score.toLocaleString(), cardX + cardW - 64, y);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#1298b2';
      ctx.beginPath();
      ctx.roundRect(cx - 128, cardY + 268, 256, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#241610';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.fillText('PLAY AGAIN (ENTER)', cx, cardY + 298);
    }
    ctx.restore();
  }
}
