/**
 * renderer.js — True 2.5D Perspective HTML5 Canvas Renderer for MAGMA REACTOR.
 * Projects logical 540x780 playfield coordinates + elevation (z) into a dramatic
 * arcade pinball cabinet perspective with 3D sidewalls, sculpted 3D pop bumpers,
 * central animated 3D Magma Reactor Boss, twin 3D chrome-wireform elevated ramps
 * with real cast shadows & support posts, 3 flippers, and arcade glass sheen.
 */

const CANVAS_W = 640;
const CANVAS_H = 780;

const EMBERS = Array.from({ length: 42 }, (_, i) => ({
  x: ((i * 89 + 37) % 456) + 36,
  y: ((i * 137 + 23) % 680) + 46,
  r: (i % 3) * 0.7 + 0.8,
  phase: i * 0.9,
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

    // 1. Cabinet backdrop & 3D angled cabinet side walls
    this.drawCabinetFrame(ctx, missions, time);

    // 2. Volcanic forge playfield deck artwork (projected into 2.5D trapezoid)
    this.drawPlayfieldDeck(ctx, table, missions, time);

    // 3. Playfield LED inserts (M-A-G rollovers, ramp arrows, multiplier diamonds, ball save)
    this.drawInserts(ctx, table, missions, time);

    // 4. Static 3D walls, rails, shooter lane, and apron
    this.drawWallsAndApron(ctx, table, time);

    // 5. Lower-playfield hardware & 3D sculpted toys
    this.drawKickback(ctx, table.kickback, time);
    this.drawLockSaucer(ctx, table.lockSaucer, missions, time);
    this.drawDropTargets(ctx, table.dropTargets);
    this.drawSpinner(ctx, table.spinner);
    this.drawSlingshots(ctx, table.slingshots);
    this.drawPosts(ctx, table.posts);
    this.drawBumpers3D(ctx, table.bumpers);
    this.drawReactorBoss3D(ctx, table.reactorBoss, missions, time);
    this.drawPlunger(ctx, table.plunger, balls, time);
    this.drawFlippers3D(ctx, table.flippers);

    // 6. Lower-playfield chrome balls (under elevated wireform ramps)
    for (const ball of balls) {
      if (!ball.elevated) this.drawBall3D(ctx, ball, missions.multiballActive);
    }

    // 7. Twin 3D Elevated Chrome-Wireform & Translucent Neon Ramps (with cast shadows & posts)
    this.drawRamps3D(ctx, table.ramps, time);

    // 8. Elevated chrome balls riding ON TOP of the 3D ramps
    for (const ball of balls) {
      if (ball.elevated) this.drawBall3D(ctx, ball, missions.multiballActive);
    }

    // 9. Shockwaves, impact sparks, and high-contrast floating score popups
    this.drawShockwaves(ctx, shockwaves);
    this.drawParticles(ctx, particles);
    this.drawPopups(ctx, popups);

    // 10. Front chrome lockdown bar & subtle diagonal arcade glass glare reflection
    this.drawLockdownBarAndGlass(ctx, time);

    // 11. Active mode ribbon on upper glass (MELTDOWN MULTIBALL / TILT)
    if (missions.multiballActive && phase === 'playing') {
      this.drawModeRibbon(ctx, 'CORE MELTDOWN — 3-BALL MULTIBALL 2X!', '#1cf0ff', '#ffe27a', time);
    } else if (missions.tilted && phase === 'playing') {
      this.drawModeRibbon(ctx, 'TILT! FLIPPERS LOCKED', '#ff3b3b', '#ffffff', time);
    }

    // 12. Crisp Title / Pause / Game Over modal overlay
    if (phase === 'title' || phase === 'gameover' || phase === 'paused') {
      this.drawOverlay(ctx, phase, missions, time);
    }

    ctx.restore();
  }

  drawCabinetFrame(ctx, missions, time) {
    // Deep volcanic obsidian outer cabinet cavity
    const bg = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
    bg.addColorStop(0, '#0a0709');
    bg.addColorStop(1, '#140c0f');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // 3D Inner Left Cabinet Wall (z=0 -> z=42)
    const tl0 = this.project(10, 0, 0);
    const bl0 = this.project(10, 780, 0);
    const tl1 = this.project(-8, 0, 40);
    const bl1 = this.project(-8, 780, 40);

    const leftWallGrad = ctx.createLinearGradient(tl1.x, 0, tl0.x + 25, 0);
    leftWallGrad.addColorStop(0, '#463e45');
    leftWallGrad.addColorStop(0.4, '#241c20');
    leftWallGrad.addColorStop(1, '#140c0e');
    ctx.fillStyle = leftWallGrad;
    ctx.beginPath();
    ctx.moveTo(tl1.x, tl1.y);
    ctx.lineTo(tl0.x, tl0.y);
    ctx.lineTo(bl0.x, bl0.y);
    ctx.lineTo(bl1.x, bl1.y);
    ctx.closePath();
    ctx.fill();

    // 3D Inner Right Cabinet Wall
    const tr0 = this.project(530, 0, 0);
    const br0 = this.project(530, 780, 0);
    const tr1 = this.project(548, 0, 40);
    const br1 = this.project(548, 780, 40);

    const rightWallGrad = ctx.createLinearGradient(tr0.x - 25, 0, tr1.x, 0);
    rightWallGrad.addColorStop(0, '#140c0e');
    rightWallGrad.addColorStop(0.6, '#241c20');
    rightWallGrad.addColorStop(1, '#463e45');
    ctx.fillStyle = rightWallGrad;
    ctx.beginPath();
    ctx.moveTo(tr0.x, tr0.y);
    ctx.lineTo(tr1.x, tr1.y);
    ctx.lineTo(br1.x, br1.y);
    ctx.lineTo(br0.x, br0.y);
    ctx.closePath();
    ctx.fill();

    // Embedded neon GI side strips along cabinet inner walls
    const stripGlow = 0.72 + 0.28 * Math.sin(time * 5);
    ctx.save();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = missions.multiballActive
      ? `rgba(28, 240, 255, ${stripGlow.toFixed(2)})`
      : `rgba(255, 110, 26, ${stripGlow.toFixed(2)})`;
    ctx.shadowColor = missions.multiballActive ? '#1cf0ff' : '#ff551a';
    ctx.shadowBlur = 14;

    const lsTop = this.project(6, 55, 18);
    const lsBot = this.project(6, 735, 18);
    ctx.beginPath();
    ctx.moveTo(lsTop.x, lsTop.y);
    ctx.lineTo(lsBot.x, lsBot.y);
    ctx.stroke();

    const rsTop = this.project(534, 55, 18);
    const rsBot = this.project(534, 735, 18);
    ctx.beginPath();
    ctx.moveTo(rsTop.x, rsTop.y);
    ctx.lineTo(rsBot.x, rsBot.y);
    ctx.stroke();
    ctx.restore();
  }

  drawPlayfieldDeck(ctx, table, missions, time) {
    // Clip to the 2.5D playfield trapezoid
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

    // Rich volcanic obsidian-mahogany deck with blazing magma core glow!
    const corePt = this.project(250, 355, 0);
    const deckGrad = ctx.createRadialGradient(corePt.x, corePt.y, 24, corePt.x, corePt.y + 40, 440);
    if (missions.multiballActive) {
      deckGrad.addColorStop(0, '#5c1d18');
      deckGrad.addColorStop(0.32, '#2d1428');
      deckGrad.addColorStop(0.68, '#111b2b');
      deckGrad.addColorStop(1, '#09070b');
    } else {
      deckGrad.addColorStop(0, '#5a2010');
      deckGrad.addColorStop(0.34, '#2a1212');
      deckGrad.addColorStop(0.7, '#160d14');
      deckGrad.addColorStop(1, '#0a070b');
    }
    ctx.fillStyle = deckGrad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle industrial steel floor grid lines (projected in perspective!)
    ctx.strokeStyle = 'rgba(255, 160, 80, 0.07)';
    ctx.lineWidth = 1;
    for (let y = 80; y <= 720; y += 64) {
      const a = this.project(24, y, 0);
      const b = this.project(476, y, 0);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Glowing molten magma rivers radiating from the central Reactor Core
    const lavaPulse = 0.32 + 0.14 * Math.sin(time * 3.5);
    ctx.strokeStyle = `rgba(255, 92, 22, ${lavaPulse.toFixed(2)})`;
    ctx.lineWidth = 6;
    const rivers = [
      [{ x: 250, y: 348 }, { x: 186, y: 222 }, { x: 120, y: 120 }],
      [{ x: 250, y: 348 }, { x: 314, y: 222 }, { x: 380, y: 120 }],
      [{ x: 250, y: 348 }, { x: 148, y: 470 }, { x: 154, y: 650 }],
      [{ x: 250, y: 348 }, { x: 352, y: 470 }, { x: 346, y: 650 }],
    ];
    for (const r of rivers) {
      ctx.beginPath();
      r.forEach((pt, idx) => {
        const p = this.project(pt.x, pt.y, 0);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Cryo-coolant cyan deck inlays flanking outer lanes
    ctx.strokeStyle = 'rgba(28, 240, 255, 0.18)';
    ctx.lineWidth = 3;
    const conduits = [
      [{ x: 56, y: 270 }, { x: 86, y: 330 }, { x: 64, y: 516 }],
      [{ x: 444, y: 270 }, { x: 416, y: 330 }, { x: 436, y: 516 }],
    ];
    for (const c of conduits) {
      ctx.beginPath();
      c.forEach((pt, idx) => {
        const p = this.project(pt.x, pt.y, 0);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }

    // Center Industrial Turbine Emblem Ring under the lower playfield
    const em = this.project(250, 502, 0);
    ctx.save();
    ctx.translate(em.x, em.y);
    ctx.scale(em.s, em.s * 0.92);
    ctx.strokeStyle = 'rgba(255, 180, 72, 0.34)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(28, 240, 255, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, 68, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 200, 108, 0.34)';
    ctx.font = '900 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('MAGMA REACTOR', 0, 44);
    ctx.restore();

    // Recessed shooter lane floor
    const sl1 = this.project(482, 165, 0);
    const sl2 = this.project(518, 165, 0);
    const sl3 = this.project(518, 750, 0);
    const sl4 = this.project(482, 750, 0);
    ctx.fillStyle = 'rgba(6, 4, 6, 0.78)';
    ctx.beginPath();
    ctx.moveTo(sl1.x, sl1.y);
    ctx.lineTo(sl2.x, sl2.y);
    ctx.lineTo(sl3.x, sl3.y);
    ctx.lineTo(sl4.x, sl4.y);
    ctx.closePath();
    ctx.fill();

    // Floating forge embers
    for (const e of EMBERS) {
      const p = this.project(e.x, e.y, 0);
      const a = 0.25 + 0.38 * Math.sin(time * 2.6 + e.phase);
      ctx.fillStyle = `rgba(255, 192, 92, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, e.r * p.s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  drawInserts(ctx, table, missions, time) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);

    // 1. Top M-A-G Rollover LEDs
    for (const ro of table.rollovers) {
      const p = this.project(ro.x, ro.y, 0);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.beginPath();
      ctx.arc(0, 0, ro.radius, 0, Math.PI * 2);
      ctx.fillStyle = ro.lit ? '#ffe27a' : '#24161a';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = ro.lit ? '#ffffff' : '#855852';
      ctx.stroke();

      if (ro.lit) {
        ctx.shadowColor = '#ff6e1c';
        ctx.shadowBlur = 16;
      }
      ctx.fillStyle = ro.lit ? '#240802' : '#d8b4a8';
      ctx.font = '900 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ro.letter, 0, 1);
      ctx.restore();
    }

    // 2. Glowing Directional Ramp Arrows
    this.drawRampArrow(ctx, 126, 314, -0.22, '#ff6e1c', 'LAVA', pulse);
    this.drawRampArrow(ctx, 374, 314, 0.22, '#1cf0ff', 'CRYO', pulse);

    // 3. Multiplier Diamond Inserts (2X, 3X, 5X, 8X)
    const multSteps = [2, 3, 5, 8];
    multSteps.forEach((m, i) => {
      const p = this.project(196 + i * 36, 466, 0);
      const lit = missions.multiplier >= m;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = lit ? '#ff8b1c' : '#1e1216';
      ctx.strokeStyle = lit ? '#fff4c4' : '#734f4a';
      ctx.lineWidth = 1.8;
      ctx.fillRect(-10.5, -10.5, 21, 21);
      ctx.strokeRect(-10.5, -10.5, 21, 21);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = lit ? '#1c0602' : '#9c7c76';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}X`, 0, 0.5);
      ctx.restore();
    });

    // 4. Multiball Lock Pips (L1, L2, L3)
    for (let i = 0; i < 3; i++) {
      const p = this.project(218 + i * 32, 508, 0);
      const lit = missions.locksCollected > i || missions.multiballActive;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(p.s, p.s * 0.92);
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#1cf0ff' : '#1c1218';
      ctx.fill();
      ctx.strokeStyle = lit ? '#ffffff' : '#63535c';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = lit ? '#041c24' : '#8c7d86';
      ctx.font = '900 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`L${i + 1}`, 0, 0.5);
      ctx.restore();
    }

    // 5. Ball Save Diamond Insert above Center Drain
    const saveLit = missions.ballSaveTimer > 0;
    const blink = saveLit && (missions.ballSaveTimer > 3 || Math.floor(time * 10) % 2 === 0);
    const sp = this.project(250, 618, 0);
    ctx.save();
    ctx.translate(sp.x, sp.y);
    ctx.scale(sp.s, sp.s * 0.92);
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(26, 0);
    ctx.lineTo(0, 17);
    ctx.lineTo(-26, 0);
    ctx.closePath();
    ctx.fillStyle = blink ? '#1cf0ff' : '#1c1317';
    ctx.fill();
    ctx.strokeStyle = blink ? '#ffffff' : '#6e5256';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = blink ? '#041c24' : '#967c7c';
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
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    ctx.globalAlpha = 0.58 + 0.42 * pulse;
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
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 0.95;
    ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff5ea';
    ctx.fillText(label, 0, 29);
    ctx.restore();
  }

  drawWallsAndApron(ctx, table, time) {
    // Bottom brushed-steel apron wings flanking the center drain
    const drawPoly = (pts) => {
      ctx.beginPath();
      pts.forEach((pt, idx) => {
        const p = this.project(pt[0], pt[1], pt[2] || 0);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.closePath();
    };

    ctx.save();
    const apronGrad = ctx.createLinearGradient(0, 620, 0, 760);
    apronGrad.addColorStop(0, '#3d3338');
    apronGrad.addColorStop(0.5, '#21191d');
    apronGrad.addColorStop(1, '#120d10');
    ctx.fillStyle = apronGrad;

    drawPoly([[24, 635, 6], [162, 724, 6], [162, 778, 6], [10, 778, 6], [10, 635, 6]]);
    ctx.fill();
    ctx.strokeStyle = '#ff9c36';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    drawPoly([[476, 635, 6], [338, 724, 6], [338, 778, 6], [482, 778, 6], [482, 635, 6]]);
    ctx.fill();
    ctx.stroke();

    // Dark recessed center drain trough
    ctx.fillStyle = '#050304';
    drawPoly([[162, 724, 0], [338, 724, 0], [338, 778, 0], [162, 778, 0]]);
    ctx.fill();

    const dp = this.project(250, 750, 0);
    ctx.fillStyle = 'rgba(255, 160, 110, 0.5)';
    ctx.font = '900 11px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼  DRAIN  ▼', dp.x, dp.y);
    ctx.restore();

    // 3D-extruded wall rails (base shadow + vertical steel wall + bright top rim)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const w of table.walls) {
      const a0 = this.project(w.x1, w.y1, 0);
      const b0 = this.project(w.x2, w.y2, 0);
      const h = w.kind === 'arch' || w.kind === 'wall' ? 14 : 9;
      const a1 = this.project(w.x1, w.y1, h);
      const b1 = this.project(w.x2, w.y2, h);

      // Vertical extruded side face
      ctx.fillStyle = w.kind === 'inlane' ? '#0e4c5e' : '#3d2a24';
      ctx.beginPath();
      ctx.moveTo(a0.x, a0.y);
      ctx.lineTo(b0.x, b0.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.lineTo(a1.x, a1.y);
      ctx.closePath();
      ctx.fill();

      // Glowing top bevel edge
      ctx.strokeStyle = w.kind === 'inlane' ? '#1cf0ff' : '#d9a452';
      ctx.lineWidth = w.kind === 'arch' || w.kind === 'wall' ? 4.2 : 3.2;
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();

      ctx.strokeStyle = w.kind === 'inlane' ? '#d4fcff' : '#fff0c4';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(b1.x, b1.y);
      ctx.stroke();
    }

    // One-way gate wire
    const g = table.oneWayGate;
    const ga = this.project(g.x1, g.y1, 10);
    const gb = this.project(g.x2, g.y2, 10);
    ctx.strokeStyle = `rgba(28, 240, 255, ${(0.55 + 0.35 * Math.sin(time * 5)).toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(ga.x, ga.y);
    ctx.lineTo(gb.x, gb.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  /** Draw the Central 3D Mechanical Boss: MAGMA CORE REACTOR! */
  drawReactorBoss3D(ctx, boss, missions, time) {
    if (!boss) return;
    const base = this.project(boss.x, boss.y, 0);
    const top = this.project(boss.x, boss.y, 24);
    const rBase = boss.radius * base.s;
    const rTop = boss.radius * top.s;
    const pulse = 0.8 + 0.2 * Math.sin(time * (boss.meltdownActive ? 14 : 6));

    ctx.save();
    // Blazing volcanic underglow pit at z=0
    const pit = ctx.createRadialGradient(base.x, base.y, rBase * 0.4, base.x, base.y, rBase * 1.95);
    pit.addColorStop(0, boss.meltdownActive ? 'rgba(28, 240, 255, 0.72)' : 'rgba(255, 85, 20, 0.72)');
    pit.addColorStop(0.55, 'rgba(255, 110, 26, 0.25)');
    pit.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = pit;
    ctx.beginPath();
    ctx.arc(base.x, base.y, rBase * 1.95, 0, Math.PI * 2);
    ctx.fill();

    // 3D Extruded Armored Steel Cylinder Base (z=0 -> z=24)
    const cylGrad = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
    cylGrad.addColorStop(0, '#2a2024');
    cylGrad.addColorStop(0.35, '#7c7076');
    cylGrad.addColorStop(0.65, '#42363c');
    cylGrad.addColorStop(1, '#1a1216');
    ctx.fillStyle = cylGrad;
    ctx.beginPath();
    ctx.arc(base.x, base.y, rBase, 0, Math.PI);
    ctx.lineTo(top.x - rTop, top.y);
    ctx.arc(top.x, top.y, rTop, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();

    // Base molten ring at z=0
    ctx.strokeStyle = boss.flash > 0.1 ? '#ffffff' : '#ff551a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, rBase, rBase * 0.9, 0, 0, Math.PI);
    ctx.stroke();

    // Top armored turbine cap at z=24
    ctx.translate(top.x, top.y);
    ctx.beginPath();
    ctx.arc(0, 0, rTop, 0, Math.PI * 2);
    ctx.fillStyle = '#241a1f';
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = boss.flash > 0.1 ? '#ffffff' : boss.meltdownActive ? '#1cf0ff' : '#ffae2b';
    ctx.stroke();

    // Rotating armored shield segments with 6 plasma vents
    ctx.save();
    ctx.rotate(boss.shieldAngle);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#e4dfe4' : '#ff6e1c';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(0, 0, rTop - 5, a, a + 0.65);
      ctx.stroke();
    }
    ctx.restore();

    // Glowing molten plasma core dome at center
    const coreR = rTop * 0.56 * (1 + boss.flash * 0.15);
    const coreGrad = ctx.createRadialGradient(-coreR * 0.3, -coreR * 0.3, 2, 0, 0, coreR);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.38, boss.meltdownActive ? '#8cf8ff' : '#ffe27a');
    coreGrad.addColorStop(0.76, boss.meltdownActive ? '#1cf0ff' : '#ff551a');
    coreGrad.addColorStop(1, '#5e0f04');
    ctx.beginPath();
    ctx.arc(0, 0, coreR, 0, Math.PI * 2);
    ctx.fillStyle = coreGrad;
    ctx.globalAlpha = pulse;
    ctx.fill();
    ctx.globalAlpha = 1;

    // Live HP arc pips around the top of the boss
    const hp = missions.bossHp;
    const maxHp = missions.bossMaxHp;
    for (let i = 0; i < maxHp; i++) {
      const a0 = -Math.PI * 0.85 + (i / maxHp) * Math.PI * 1.7;
      const a1 = a0 + (Math.PI * 1.7) / maxHp - 0.12;
      ctx.strokeStyle = i < hp ? '#ffe27a' : 'rgba(90, 65, 65, 0.45)';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, rTop + 5, a0, a1);
      ctx.stroke();
    }

    // Center bold boss tag
    ctx.fillStyle = '#1b0702';
    ctx.font = '900 10px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(boss.meltdownActive ? 'MELT!' : 'CORE', 0, 0.5);
    ctx.restore();
  }

  /** Draw 3D-Extruded Pop Bumpers with skirt, metallic body, and glossy domed caps. */
  drawBumpers3D(ctx, bumpers) {
    for (const b of bumpers) {
      const base = this.project(b.x, b.y, 0);
      const top = this.project(b.x, b.y, b.height + b.flash * 5);
      const scale = 1 + b.flash * 0.14;
      const rBase = b.radius * base.s * scale;
      const rTop = b.radius * top.s * scale;

      ctx.save();
      // Ambient neon underglow at z=0
      const glow = ctx.createRadialGradient(base.x, base.y, rBase * 0.3, base.x, base.y, rBase * 1.85);
      glow.addColorStop(0, b.flash > 0.1 ? '#ffffff' : b.color);
      glow.addColorStop(0.55, b.color + '55');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(base.x, base.y, rBase * 1.85, 0, Math.PI * 2);
      ctx.fill();

      // 3D cylinder wall from base to elevated cap
      const bodyGrad = ctx.createLinearGradient(base.x - rBase, base.y, base.x + rBase, base.y);
      bodyGrad.addColorStop(0, '#2a1c20');
      bodyGrad.addColorStop(0.4, '#c2b9be');
      bodyGrad.addColorStop(0.75, '#4f444a');
      bodyGrad.addColorStop(1, '#1a1115');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.arc(base.x, base.y, rBase, 0, Math.PI);
      ctx.lineTo(top.x - rTop, top.y);
      ctx.arc(top.x, top.y, rTop, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      // Elevated rubberized chrome rim
      ctx.beginPath();
      ctx.arc(top.x, top.y, rTop, 0, Math.PI * 2);
      ctx.fillStyle = '#1b1318';
      ctx.fill();
      ctx.lineWidth = 3.8;
      ctx.strokeStyle = b.flash > 0.1 ? '#ffffff' : b.color;
      ctx.stroke();

      // Glossy domed cap
      const cap = ctx.createRadialGradient(top.x - rTop * 0.32, top.y - rTop * 0.32, 2, top.x, top.y, rTop - 4);
      cap.addColorStop(0, '#ffffff');
      cap.addColorStop(0.32, b.glow);
      cap.addColorStop(0.78, b.color);
      cap.addColorStop(1, '#260c14');
      ctx.beginPath();
      ctx.arc(top.x, top.y, rTop - 4, 0, Math.PI * 2);
      ctx.fillStyle = cap;
      ctx.fill();

      ctx.fillStyle = '#14080a';
      ctx.font = '900 9px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, top.x, top.y + 0.5);
      ctx.restore();
    }
  }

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
      // 3D base skirt shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
      ctx.beginPath();
      ctx.moveTo(p1b.x, p1b.y);
      ctx.lineTo(pcb.x, pcb.y);
      ctx.lineTo(p2b.x, p2b.y);
      ctx.closePath();
      ctx.fill();

      // Raised metallic triangular cap
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(pc.x, pc.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();
      ctx.fillStyle = s.flash > 0.1 ? '#6e2814' : '#2e1d22';
      ctx.fill();
      ctx.strokeStyle = '#ffae2b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Active glowing kicker band
      ctx.strokeStyle = s.flash > 0.1 ? '#ffffff' : '#ff551a';
      ctx.lineWidth = s.flash > 0.1 ? 6 : 4;
      ctx.shadowColor = '#ff551a';
      ctx.shadowBlur = s.flash > 0.1 ? 18 : 10;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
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
        ctx.fillStyle = '#0c080a';
        ctx.strokeStyle = '#573c3c';
        ctx.lineWidth = 1.2;
        ctx.fillRect(base.x - 4, base.y - halfH, 8, halfH * 2);
        ctx.strokeRect(base.x - 4, base.y - halfH, 8, halfH * 2);
      } else {
        const color = t.bank === 'left' ? '#ffae2b' : '#1cf0ff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.fillStyle = t.flash > 0.1 ? '#ffffff' : color;
        ctx.fillRect(top.x - 5.5, top.y - halfH, 11, halfH * 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(top.x - 5.5, top.y - halfH, 11, halfH * 2);
      }
      ctx.restore();
    }
  }

  drawSpinner(ctx, spinner) {
    const p = this.project(spinner.x, spinner.y, 12);
    const scaleY = Math.max(0.2, Math.abs(Math.cos(spinner.angle)));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s);
    ctx.strokeStyle = '#e4dfe4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-spinner.width * 0.55, 0);
    ctx.lineTo(spinner.width * 0.55, 0);
    ctx.stroke();

    ctx.fillStyle = '#1cf0ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.fillRect(-spinner.width * 0.42, -5.5 * scaleY, spinner.width * 0.84, 11 * scaleY);
    ctx.strokeRect(-spinner.width * 0.42, -5.5 * scaleY, spinner.width * 0.84, 11 * scaleY);
    ctx.restore();
  }

  drawLockSaucer(ctx, saucer, missions, time) {
    const p = this.project(saucer.x, saucer.y, 0);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.s, p.s * 0.92);

    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, saucer.radius * 2.0);
    glow.addColorStop(0, '#1cf0ff');
    glow.addColorStop(0.55, 'rgba(28, 240, 255, 0.34)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius * 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#08121a';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = saucer.flash > 0.1 ? '#ffffff' : '#1cf0ff';
    ctx.stroke();

    ctx.rotate(time * 2.4);
    ctx.strokeStyle = '#ffe27a';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    const lbl = this.project(saucer.x, saucer.y + 27, 0);
    ctx.fillStyle = '#a8f8ff';
    ctx.font = '900 9.5px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LOCK ${missions.locksCollected}/3`, lbl.x, lbl.y);
  }

  drawKickback(ctx, kb, time) {
    const p = this.project(kb.x, kb.y, 4);
    ctx.save();
    ctx.translate(p.x, p.y);
    if (kb.armed) {
      const alpha = 0.68 + 0.32 * Math.sin(time * 7);
      ctx.strokeStyle = `rgba(28, 240, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 4.2;
      ctx.shadowColor = '#1cf0ff';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(-15, 0);
      ctx.lineTo(15, 0);
      ctx.stroke();
      ctx.fillStyle = '#c8fbff';
      ctx.font = '900 8.5px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KICK', 0, -9);
    } else {
      ctx.strokeStyle = '#47363a';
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
      ctx.fillStyle = '#5e4b45';
      ctx.fillRect(p1.x - r * 0.7, p1.y, r * 1.4, p0.y - p1.y);
      ctx.beginPath();
      ctx.arc(p1.x, p1.y, r, 0, Math.PI * 2);
      ctx.fillStyle = '#ffe27a';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#593310';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p1.x - 1.5, p1.y - 1.5, r * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlunger(ctx, plunger, balls, time) {
    const topY = plunger.restY + plunger.pull;
    const baseY = 746;

    ctx.save();
    // Skill-shot power LEDs along shooter lane
    const ballWaiting = balls.some((b) => b.inShooterLane);
    if (ballWaiting) {
      const powerRatio = plunger.pull / plunger.maxPull;
      for (let i = 0; i < 8; i++) {
        const py = 656 - i * 24;
        const p = this.project(488, py, 2);
        const lit = powerRatio > i / 8 || (powerRatio === 0 && Math.floor(time * 5 + i) % 4 === 0);
        ctx.fillStyle = lit ? (i >= 6 ? '#ff3814' : i >= 3 ? '#ffae2b' : '#1cf0ff') : '#291c20';
        ctx.fillRect(p.x - 2, p.y - 6, 5.5, 13);
      }
    }

    // Coiled brass/chrome spring
    ctx.strokeStyle = '#ffae2b';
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

    // Steel plunger rod
    const rodA = this.project(plunger.x, topY + 8, 6);
    const rodB = this.project(plunger.x, baseY, 6);
    ctx.strokeStyle = '#d4ced4';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rodA.x, rodA.y);
    ctx.lineTo(rodB.x, rodB.y);
    ctx.stroke();

    // Chrome-and-gold plunger tip
    const tipPt = this.project(plunger.x, topY + 5, 8);
    const w = 26 * tipPt.s;
    const tipGrad = ctx.createLinearGradient(tipPt.x - w * 0.5, tipPt.y, tipPt.x + w * 0.5, tipPt.y);
    tipGrad.addColorStop(0, '#8f4712');
    tipGrad.addColorStop(0.5, '#fff0b8');
    tipGrad.addColorStop(1, '#7a330d');
    ctx.fillStyle = tipGrad;
    ctx.fillRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tipPt.x - w * 0.5, tipPt.y - 6, w, 12);
    ctx.restore();
  }

  /** Draw 3D-Extruded Flippers (Dual Main + 3rd Upper-Right Flipper!). */
  drawFlippers3D(ctx, flippers) {
    for (const f of flippers) {
      const tipX = f.pivotX + Math.cos(f.angle) * f.length;
      const tipY = f.pivotY + Math.sin(f.angle) * f.length;

      const p0Base = this.project(f.pivotX, f.pivotY, 0);
      const p0Tip = this.project(tipX, tipY, 0);
      const p1Base = this.project(f.pivotX, f.pivotY, 9);
      const p1Tip = this.project(tipX, tipY, 9);

      const angleScreen = Math.atan2(p1Tip.y - p1Base.y, p1Tip.x - p1Base.x);
      const nx = -Math.sin(angleScreen);
      const ny = Math.cos(angleScreen);
      const rBase = f.baseRadius * p1Base.s;
      const rTip = f.tipRadius * p1Tip.s;

      const traceCapsule = (bPt, tPt) => {
        ctx.beginPath();
        ctx.moveTo(bPt.x + nx * rBase, bPt.y + ny * rBase);
        ctx.lineTo(tPt.x + nx * rTip, tPt.y + ny * rTip);
        ctx.arc(tPt.x, tPt.y, rTip, angleScreen + Math.PI * 0.5, angleScreen - Math.PI * 0.5, true);
        ctx.lineTo(bPt.x - nx * rBase, bPt.y - ny * rBase);
        ctx.arc(bPt.x, bPt.y, rBase, angleScreen - Math.PI * 0.5, angleScreen + Math.PI * 0.5, true);
        ctx.closePath();
      };

      ctx.save();
      // 3D base body & contact shadow
      ctx.fillStyle = '#381310';
      traceCapsule(p0Base, p0Tip);
      ctx.fill();

      // Top glossy chrome-and-lava flipper face
      const grad = ctx.createLinearGradient(p1Base.x, p1Base.y, p1Tip.x, p1Tip.y);
      grad.addColorStop(0, '#ffe27a');
      grad.addColorStop(0.45, '#ffffff');
      grad.addColorStop(1, f.id === 'upper-right' ? '#1cf0ff' : '#ff551a');
      traceCapsule(p1Base, p1Tip);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#241012';
      ctx.stroke();

      // Brass/chrome pivot cap
      ctx.beginPath();
      ctx.arc(p1Base.x, p1Base.y, rBase * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = '#ffae2b';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  /** Draw Twin 3D Elevated Chrome-Wireform & Translucent Neon Ramps with cast shadows & support posts! */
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

      // 1. Cast shadow directly on the playfield deck at z=0!
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.46)';
      ctx.lineWidth = ramp.width + 4;
      traceSmooth(groundPts);
      ctx.stroke();

      // 2. Vertical chrome support posts connecting z=0 to z(t)
      ctx.strokeStyle = '#a8a0a6';
      ctx.lineWidth = 3.2;
      for (const idx of [2, 4, 6, 7]) {
        const g = groundPts[idx];
        const e = elevPts[idx];
        if (!g || !e) continue;
        ctx.beginPath();
        ctx.moveTo(g.x, g.y);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
      }

      // 3. Outer glowing neon rail aura at elevation z(t)
      ctx.shadowColor = ramp.color;
      ctx.shadowBlur = 12 + ramp.flash * 14;
      ctx.strokeStyle = ramp.color;
      ctx.globalAlpha = 0.48 + ramp.flash * 0.34;
      ctx.lineWidth = ramp.width + 2;
      traceSmooth(elevPts);
      ctx.stroke();

      // 4. Smoked translucent glass deck
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.34 + ramp.flash * 0.14;
      ctx.strokeStyle = '#181016';
      ctx.lineWidth = ramp.width - 6;
      traceSmooth(elevPts);
      ctx.stroke();

      // 5. Twin Gleaming Chrome Wireform Side Rails (offset normals along elevated spline)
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
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = ramp.railColor;
        ctx.lineWidth = 2.6;
        traceSmooth(railPts);
        ctx.stroke();
      }

      // 6. Animated directional energy chevrons along the ramp centerline
      ctx.globalAlpha = 0.95;
      ctx.strokeStyle = ramp.flash > 0.2 ? '#ffffff' : ramp.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 11]);
      ctx.lineDashOffset = -time * 64;
      traceSmooth(elevPts);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  /** Draw Specular Steel Pinball projected at (x, y, z) with real separated ground shadow at z=0! */
  drawBall3D(ctx, ball, multiballActive) {
    const pGround = this.project(ball.x, ball.y, 0);
    const pBall = this.project(ball.x, ball.y, (ball.z || 0) + 6);
    const r = ball.radius * pBall.s;

    ctx.save();
    // Luminous comet trail
    const trailRGB = ball.elevated ? '28, 240, 255' : multiballActive ? '255, 190, 64' : '255, 115, 36';
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const tPt = ball.trail[i];
      const sp = this.project(tPt.x, tPt.y, (tPt.z || 0) + 6);
      const frac = 1 - i / ball.trail.length;
      ctx.fillStyle = `rgba(${trailRGB}, ${(frac * 0.48).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, r * (0.35 + 0.58 * frac), 0, Math.PI * 2);
      ctx.fill();
    }

    // Ground shadow at z=0 (separates visibly when ball climbs a 3D ramp!)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
    ctx.beginPath();
    ctx.ellipse(pGround.x + 3, pGround.y + 4, r * 0.96, r * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    // High-contrast specular chrome sphere
    const grad = ctx.createRadialGradient(pBall.x - r * 0.36, pBall.y - r * 0.36, r * 0.1, pBall.x, pBall.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, '#f0f7ff');
    grad.addColorStop(0.62, '#9ca8ba');
    grad.addColorStop(0.88, '#4a3d45');
    grad.addColorStop(1, '#1a1216');

    ctx.beginPath();
    ctx.arc(pBall.x, pBall.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = ball.elevated ? '#1cf0ff' : '#fff3db';
    ctx.stroke();
    ctx.restore();
  }

  drawShockwaves(ctx, shockwaves) {
    for (const sw of shockwaves) {
      const p = this.project(sw.x, sw.y, 12);
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 3.8 * sw.alpha;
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
      ctx.strokeStyle = 'rgba(10, 5, 6, 0.95)';
      ctx.strokeText(pop.text, p.x, p.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, p.x, p.y);
      ctx.restore();
    }
  }

  /** Front chrome lockdown bar & subtle diagonal arcade glass reflection sheen. */
  drawLockdownBarAndGlass(ctx) {
    ctx.save();
    // Subtle diagonal glass reflection streak across top-left to mid-right
    const glare = ctx.createLinearGradient(80, 0, 540, 480);
    glare.addColorStop(0, 'rgba(255, 255, 255, 0)');
    glare.addColorStop(0.42, 'rgba(255, 255, 255, 0.045)');
    glare.addColorStop(0.49, 'rgba(255, 255, 255, 0.015)');
    glare.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glare;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H - 22);

    // Brushed chrome lockdown bar across bottom of cabinet
    const barGrad = ctx.createLinearGradient(0, CANVAS_H - 22, 0, CANVAS_H);
    barGrad.addColorStop(0, '#e8e2e6');
    barGrad.addColorStop(0.35, '#8f868c');
    barGrad.addColorStop(0.75, '#423a40');
    barGrad.addColorStop(1, '#221c20');
    ctx.fillStyle = barGrad;
    ctx.fillRect(0, CANVAS_H - 22, CANVAS_W, 22);
    ctx.fillStyle = '#fff5d6';
    ctx.fillRect(0, CANVAS_H - 22, CANVAS_W, 2);
    ctx.restore();
  }

  drawModeRibbon(ctx, text, borderColor, textColor, time) {
    ctx.save();
    const pulse = 0.88 + 0.12 * Math.sin(time * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(20, 8, 10, 0.92)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.roundRect(108, 14, 424, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '900 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 320, 32);
    ctx.restore();
  }

  drawOverlay(ctx, phase, missions, time) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 5, 7, 0.58)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    const cardX = 104;
    const cardY = 200;
    const cardW = 432;
    const cardH = 346;

    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, 'rgba(42, 18, 18, 0.95)');
    cardGrad.addColorStop(1, 'rgba(16, 10, 14, 0.97)');
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = '#ffae2b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    const cx = CANVAS_W * 0.5;

    if (phase === 'title') {
      ctx.fillStyle = '#ffe27a';
      ctx.font = '900 36px "Trebuchet MS", sans-serif';
      ctx.fillText('MAGMA REACTOR', cx, cardY + 64);

      ctx.fillStyle = '#1cf0ff';
      ctx.font = '900 13px "Courier New", monospace';
      ctx.fillText('2.5D VOLCANIC FORGE PINBALL', cx, cardY + 90);

      ctx.fillStyle = '#f5e4dc';
      ctx.font = '700 14px "Trebuchet MS", sans-serif';
      ctx.fillText('Smash the 3D Reactor Boss to Trigger Meltdown Multiball', cx, cardY + 136);
      ctx.fillText('Use the 3rd Upper Flipper for Cross-Table Ramp Chains', cx, cardY + 162);
      ctx.fillText('Complete M-A-G Rollovers to Boost Multiplier (8X)', cx, cardY + 188);

      const glow = 0.8 + 0.2 * Math.sin(time * 5);
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#ff6e1c';
      ctx.beginPath();
      ctx.roundRect(cx - 132, cardY + 236, 264, 52, 10);
      ctx.fill();
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#1a0602';
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK', cx, cardY + 268);
    } else if (phase === 'paused') {
      ctx.fillStyle = '#1cf0ff';
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', cx, cardY + 120);
      ctx.fillStyle = '#f5e4dc';
      ctx.font = '700 16px "Trebuchet MS", sans-serif';
      ctx.fillText('Press P or Enter to Resume Play', cx, cardY + 178);
    } else if (phase === 'gameover') {
      ctx.fillStyle = '#ff6e1c';
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.fillText('GAME OVER', cx, cardY + 56);

      ctx.fillStyle = '#c4a8a0';
      ctx.font = '800 12px "Courier New", monospace';
      ctx.fillText('FINAL SCORE', cx, cardY + 86);

      ctx.fillStyle = '#ffe27a';
      ctx.font = '900 42px "Courier New", monospace';
      ctx.fillText(missions.score.toLocaleString(), cx, cardY + 132);

      ctx.fillStyle = '#1cf0ff';
      ctx.font = '900 12px "Courier New", monospace';
      ctx.fillText('— HIGH SCORES —', cx, cardY + 166);

      const top3 = missions.highScores.slice(0, 3);
      top3.forEach((entry, idx) => {
        const y = cardY + 194 + idx * 24;
        ctx.fillStyle = entry.isCurrent ? '#ffe27a' : '#f0ded6';
        ctx.font = entry.isCurrent ? '900 14.5px "Courier New", monospace' : '700 14px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${entry.name}`, cardX + 64, y);
        ctx.textAlign = 'right';
        ctx.fillText(entry.score.toLocaleString(), cardX + cardW - 64, y);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#1cf0ff';
      ctx.beginPath();
      ctx.roundRect(cx - 128, cardY + 268, 256, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#041a22';
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.fillText('PLAY AGAIN (ENTER)', cx, cardY + 298);
    }
    ctx.restore();
  }
}
