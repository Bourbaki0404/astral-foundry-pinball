/**
 * renderer.js — High-DPI HTML5 Canvas 2D renderer for ASTRAL FOUNDRY.
 * Draws illustrated celestial-clockwork playfield art, dynamic GI/insert LEDs,
 * elevated translucent ramps with ball-under/ball-over layering, specular steel
 * pinballs with comet trails, shockwave rings, sparks, and floating score popups.
 */

const STARS = Array.from({ length: 58 }, (_, i) => ({
  x: ((i * 97 + 41) % 460) + 32,
  y: ((i * 151 + 29) % 690) + 40,
  r: (i % 3) * 0.65 + 0.65,
  phase: i * 0.7,
}));

export class PinballRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.logicalWidth = 540;
    this.logicalHeight = 780;
    this.resize();
  }

  resize() {
    this.canvas.width = Math.round(this.logicalWidth * this.dpr);
    this.canvas.height = Math.round(this.logicalHeight * this.dpr);
  }

  render(state) {
    const ctx = this.ctx;
    const { table, missions, balls, particles, shockwaves, popups, time, nudgeOffset, phase } = state;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    ctx.translate(nudgeOffset.x, nudgeOffset.y);

    // 1. Playfield base & celestial artwork
    this.drawPlayfieldArt(ctx, table, missions, time);

    // 2. Recessed inserts (rollovers, ramp arrows, multiplier diamonds, ball save)
    this.drawInserts(ctx, table, missions, time);

    // 3. Static walls, rails, shooter divider, apron
    this.drawWallsAndApron(ctx, table, time);

    // 4. Mechanical targets & playfield hardware (under ramps)
    this.drawKickback(ctx, table.kickback, time);
    this.drawLockSaucer(ctx, table.lockSaucer, missions, time);
    this.drawDropTargets(ctx, table.dropTargets);
    this.drawSpinner(ctx, table.spinner);
    this.drawSlingshots(ctx, table.slingshots);
    this.drawBumpers(ctx, table.bumpers, time);
    this.drawPosts(ctx, table.posts);
    this.drawPlunger(ctx, table.plunger, missions, balls, time);
    this.drawFlippers(ctx, table.flippers);

    // 5. Lower-playfield balls (under elevated ramps)
    for (const ball of balls) {
      if (!ball.elevated) this.drawBall(ctx, ball, missions.multiballActive);
    }

    // 6. Elevated translucent scoring ramps (drawn over lower balls)
    this.drawRamps(ctx, table.ramps, time);

    // 7. Elevated balls riding ON TOP of the translucent ramps
    for (const ball of balls) {
      if (ball.elevated) this.drawBall(ctx, ball, missions.multiballActive);
    }

    // 8. Shockwaves, impact sparks, and floating score popups
    this.drawShockwaves(ctx, shockwaves);
    this.drawParticles(ctx, particles);
    this.drawPopups(ctx, popups);

    // 9. Active mode banner on playfield (e.g., MULTIBALL FRENZY / TILT)
    if (missions.multiballActive && phase === 'playing') {
      this.drawModeRibbon(ctx, 'ASTRAL MULTIBALL — 2X JACKPOT!', '#ff4fd8', '#ffd670', time);
    } else if (missions.tilted && phase === 'playing') {
      this.drawModeRibbon(ctx, 'TILT! FLIPPERS LOCKED', '#ff3b3b', '#ffffff', time);
    }

    // 10. Polished Title / Pause / Game Over overlay (playfield stays visible behind)
    if (phase === 'title' || phase === 'gameover' || phase === 'paused') {
      this.drawOverlay(ctx, phase, missions, time);
    }

    ctx.restore();
  }

  drawPlayfieldArt(ctx, table, missions, time) {
    // Deep cosmic indigo playfield background
    const bg = ctx.createRadialGradient(250, 350, 30, 250, 380, 460);
    bg.addColorStop(0, missions.multiballActive ? '#261448' : '#182452');
    bg.addColorStop(0.52, '#0d1430');
    bg.addColorStop(1, '#060916');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    // Subtle shooter lane recessed channel
    ctx.fillStyle = 'rgba(4, 7, 16, 0.72)';
    ctx.fillRect(482, 168, 36, 582);

    // Twinkling background starfield
    for (const st of STARS) {
      const alpha = 0.28 + 0.35 * Math.sin(time * 2.1 + st.phase);
      ctx.fillStyle = `rgba(215, 232, 255, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center Celestial Astrolabe & Clockwork Foundry Mandala
    ctx.save();
    ctx.translate(250, 446);

    // Outer ambient glow
    const halo = ctx.createRadialGradient(0, 0, 18, 0, 0, 148);
    halo.addColorStop(0, missions.multiballActive ? 'rgba(255, 79, 216, 0.28)' : 'rgba(56, 232, 255, 0.18)');
    halo.addColorStop(0.55, 'rgba(244, 210, 124, 0.08)');
    halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 148, 0, Math.PI * 2);
    ctx.fill();

    // Slowly rotating brass astrolabe rings
    ctx.strokeStyle = 'rgba(212, 163, 78, 0.34)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(56, 232, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 92, 0, Math.PI * 2);
    ctx.stroke();

    // Degree tick marks on astrolabe
    ctx.save();
    ctx.rotate(time * 0.12);
    ctx.strokeStyle = 'rgba(244, 210, 124, 0.32)';
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r0 = i % 3 === 0 ? 104 : 111;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * 118, Math.sin(a) * 118);
      ctx.stroke();
    }
    ctx.restore();

    // Inner eight-pointed star compass
    ctx.save();
    ctx.rotate(-time * 0.08);
    ctx.strokeStyle = 'rgba(244, 210, 124, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 86, Math.sin(a) * 86);
    }
    ctx.stroke();
    ctx.restore();

    // Playfield painted title crest
    ctx.fillStyle = 'rgba(244, 210, 124, 0.24)';
    ctx.font = '900 18px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ASTRAL FOUNDRY', 0, 56);
    ctx.restore();

    // Molten gold foundry conduit traces leading to ramps & bumpers
    ctx.strokeStyle = 'rgba(255, 168, 52, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(154, 650);
    ctx.lineTo(118, 290);
    ctx.moveTo(346, 650);
    ctx.lineTo(382, 290);
    ctx.stroke();
  }

  drawInserts(ctx, table, missions, time) {
    const pulse = 0.65 + 0.35 * Math.sin(time * 6);

    // 1. Top A-S-T Rollover star inserts
    for (const ro of table.rollovers) {
      ctx.save();
      ctx.translate(ro.x, ro.y);
      ctx.beginPath();
      ctx.arc(0, 0, ro.radius, 0, Math.PI * 2);
      ctx.fillStyle = ro.lit ? '#ffd670' : '#121b38';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = ro.lit ? '#ffffff' : '#586c9e';
      ctx.stroke();

      if (ro.lit) {
        ctx.shadowColor = '#ffaa2c';
        ctx.shadowBlur = 14;
      }
      ctx.fillStyle = ro.lit ? '#1c0f02' : '#8ea2d6';
      ctx.font = '900 14px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ro.letter, 0, 1);
      ctx.restore();
    }

    // 2. Glowing directional chevrons pointing into Left & Right Ramps
    this.drawRampArrow(ctx, 126, 314, -0.25, '#ffaa2c', 'SOLAR', pulse);
    this.drawRampArrow(ctx, 374, 314, 0.25, '#38e8ff', 'NEBULA', pulse);

    // 3. Center Multiplier & Lock Diamond Inserts
    const multSteps = [2, 3, 5, 8];
    multSteps.forEach((m, i) => {
      const x = 196 + i * 36;
      const y = 414;
      const lit = missions.multiplier >= m;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = lit ? '#ffaa2c' : '#101833';
      ctx.strokeStyle = lit ? '#fff2c2' : '#4a5a85';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-10, -10, 20, 20);
      ctx.strokeRect(-10, -10, 20, 20);
      ctx.rotate(-Math.PI / 4);
      ctx.fillStyle = lit ? '#1a0c02' : '#7385b5';
      ctx.font = '900 10px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}X`, 0, 0.5);
      ctx.restore();
    });

    // 4. Multiball Lock Pips
    for (let i = 0; i < 3; i++) {
      const x = 218 + i * 32;
      const y = 456;
      const lit = missions.locksCollected > i || missions.multiballActive;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = lit ? '#ff4fd8' : '#111830';
      ctx.fill();
      ctx.strokeStyle = lit ? '#ffd6f7' : '#535f8c';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = lit ? '#ffffff' : '#6f7ea8';
      ctx.font = '900 9px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`L${i + 1}`, x, y + 0.5);
      ctx.restore();
    }

    // 5. Ball Save / Astral Shield Insert above Center Drain
    const saveLit = missions.ballSaveTimer > 0;
    const blink = saveLit && (missions.ballSaveTimer > 3 || Math.floor(time * 10) % 2 === 0);
    ctx.save();
    ctx.translate(250, 616);
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(24, 0);
    ctx.lineTo(0, 16);
    ctx.lineTo(-24, 0);
    ctx.closePath();
    ctx.fillStyle = blink ? '#38e8ff' : '#111a36';
    ctx.fill();
    ctx.strokeStyle = blink ? '#ffffff' : '#4a608f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = blink ? '#051524' : '#6c80ad';
    ctx.font = '900 8px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SAVE', 0, 0.5);
    ctx.restore();
  }

  drawRampArrow(ctx, x, y, rot, color, label, pulse) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.5 + 0.45 * pulse;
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
    ctx.globalAlpha = 0.9;
    ctx.font = '900 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e8f1ff';
    ctx.fillText(label, 0, 28);
    ctx.restore();
  }

  drawWallsAndApron(ctx, table, time) {
    // Bottom metallic cabinet apron flanking the center drain
    ctx.save();
    const apronGrad = ctx.createLinearGradient(0, 660, 0, 780);
    apronGrad.addColorStop(0, '#1e2542');
    apronGrad.addColorStop(1, '#0b0f21');

    // Left apron wing
    ctx.fillStyle = apronGrad;
    ctx.beginPath();
    ctx.moveTo(24, 635);
    ctx.lineTo(162, 724);
    ctx.lineTo(162, 780);
    ctx.lineTo(0, 780);
    ctx.lineTo(0, 635);
    ctx.closePath();
    ctx.fill();

    // Right apron wing
    ctx.beginPath();
    ctx.moveTo(476, 635);
    ctx.lineTo(338, 724);
    ctx.lineTo(338, 780);
    ctx.lineTo(482, 780);
    ctx.lineTo(482, 635);
    ctx.closePath();
    ctx.fill();

    // Dark center drain trough
    ctx.fillStyle = '#03050c';
    ctx.fillRect(162, 724, 176, 56);
    ctx.strokeStyle = 'rgba(255, 79, 216, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(168, 766);
    ctx.lineTo(332, 766);
    ctx.stroke();

    // Drain label
    ctx.fillStyle = 'rgba(180, 195, 235, 0.38)';
    ctx.font = '800 10px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('— DRAIN —', 250, 756);
    ctx.restore();

    // Draw all collision wall rails with metallic brass-and-cyan trim
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const w of table.walls) {
      // Outer metallic rail
      ctx.strokeStyle = w.kind === 'inlane' ? '#38e8ff' : '#c99746';
      ctx.lineWidth = w.kind === 'arch' || w.kind === 'wall' ? 5 : 4;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();

      // Specular highlight
      ctx.strokeStyle = w.kind === 'inlane' ? '#c2fbff' : '#fae09e';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    }

    // One-way gate wire at top of shooter lane
    const g = table.oneWayGate;
    ctx.strokeStyle = `rgba(56, 232, 255, ${0.5 + 0.3 * Math.sin(time * 5)})`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(g.x1, g.y1);
    ctx.lineTo(g.x2, g.y2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  drawBumpers(ctx, bumpers, time) {
    for (const b of bumpers) {
      const scale = 1 + b.flash * 0.14;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.scale(scale, scale);

      // Ambient neon underglow
      const glow = ctx.createRadialGradient(0, 0, b.radius * 0.4, 0, 0, b.radius * 1.65);
      glow.addColorStop(0, b.flash > 0.1 ? '#ffffff' : b.color);
      glow.addColorStop(0.55, b.color + '66');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Outer rubber ring
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#141a33';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = b.flash > 0.1 ? '#ffffff' : b.color;
      ctx.stroke();

      // Inner enameled dome cap
      const cap = ctx.createRadialGradient(-6, -7, 2, 0, 0, b.radius - 4);
      cap.addColorStop(0, '#ffffff');
      cap.addColorStop(0.32, b.glow);
      cap.addColorStop(0.78, b.color);
      cap.addColorStop(1, '#261436');
      ctx.beginPath();
      ctx.arc(0, 0, b.radius - 5, 0, Math.PI * 2);
      ctx.fillStyle = cap;
      ctx.fill();

      // Brass inner ring
      ctx.strokeStyle = '#f4d27c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, b.radius - 10, 0, Math.PI * 2);
      ctx.stroke();

      // Center label
      ctx.fillStyle = '#0c0b1a';
      ctx.font = '900 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(b.label, 0, 0.5);
      ctx.restore();
    }
  }

  drawSlingshots(ctx, slingshots) {
    for (const s of slingshots) {
      const isLeft = s.id === 'sling-left';
      const cornerX = isLeft ? 98 : 402;
      const cornerY = 590;

      ctx.save();
      // Triangular housing body
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(cornerX, cornerY);
      ctx.lineTo(s.x2, s.y2);
      ctx.closePath();
      ctx.fillStyle = s.flash > 0.1 ? '#452866' : '#182246';
      ctx.fill();
      ctx.strokeStyle = '#b9893d';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Active glowing kicker band
      ctx.strokeStyle = s.flash > 0.1 ? '#ffffff' : '#ff4fd8';
      ctx.lineWidth = s.flash > 0.1 ? 6 : 4;
      ctx.shadowColor = '#ff4fd8';
      ctx.shadowBlur = s.flash > 0.1 ? 18 : 8;
      ctx.beginPath();
      ctx.moveTo(s.x1, s.y1);
      ctx.lineTo(s.x2, s.y2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawDropTargets(ctx, targets) {
    for (const t of targets) {
      ctx.save();
      const midX = (t.x1 + t.x2) * 0.5;
      const midY = (t.y1 + t.y2) * 0.5;
      const h = Math.abs(t.y2 - t.y1);
      if (t.down) {
        // Recessed empty slot
        ctx.fillStyle = '#090e20';
        ctx.strokeStyle = '#38466e';
        ctx.lineWidth = 1.2;
        ctx.fillRect(midX - 4, midY - h * 0.5, 8, h);
        ctx.strokeRect(midX - 4, midY - h * 0.5, 8, h);
      } else {
        // Standing glowing crystal drop target
        const color = t.bank === 'left' ? '#ff9c2a' : '#38e8ff';
        ctx.shadowColor = color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = t.flash > 0.1 ? '#ffffff' : color;
        ctx.fillRect(midX - 5, midY - h * 0.5, 10, h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(midX - 5, midY - h * 0.5, 10, h);
      }
      ctx.restore();
    }
  }

  drawSpinner(ctx, spinner) {
    ctx.save();
    ctx.translate(spinner.x, spinner.y);
    const scaleY = Math.max(0.18, Math.abs(Math.cos(spinner.angle)));
    ctx.strokeStyle = '#d4a34e';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-spinner.width * 0.55, 0);
    ctx.lineTo(spinner.width * 0.55, 0);
    ctx.stroke();

    ctx.fillStyle = '#38e8ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.fillRect(-spinner.width * 0.42, -5 * scaleY, spinner.width * 0.84, 10 * scaleY);
    ctx.strokeRect(-spinner.width * 0.42, -5 * scaleY, spinner.width * 0.84, 10 * scaleY);
    ctx.restore();
  }

  drawLockSaucer(ctx, saucer, missions, time) {
    ctx.save();
    ctx.translate(saucer.x, saucer.y);

    // Outer arcane vortex glow
    const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, saucer.radius * 1.9);
    glow.addColorStop(0, '#ff4fd8');
    glow.addColorStop(0.55, 'rgba(255, 79, 216, 0.35)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Recessed saucer cup
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#090617';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = saucer.flash > 0.1 ? '#ffffff' : '#ff4fd8';
    ctx.stroke();

    // Rotating dashed inner ring
    ctx.rotate(time * 2.2);
    ctx.strokeStyle = '#ffd670';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, saucer.radius - 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Label below saucer
    ctx.fillStyle = '#ffb8f0';
    ctx.font = '900 9px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`LOCK ${missions.locksCollected}/3`, saucer.x, saucer.y + 28);
  }

  drawKickback(ctx, kb, time) {
    ctx.save();
    ctx.translate(kb.x, kb.y);
    if (kb.armed) {
      const alpha = 0.65 + 0.35 * Math.sin(time * 7);
      ctx.strokeStyle = `rgba(56, 232, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.shadowColor = '#38e8ff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.stroke();
      ctx.fillStyle = '#b4f8ff';
      ctx.font = '800 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('KICK', 0, -8);
    } else {
      ctx.strokeStyle = '#2c3a5e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-12, 0);
      ctx.lineTo(12, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawPosts(ctx, posts) {
    for (const p of posts) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = '#f4d27c';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#5c3c12';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(p.x - 1.5, p.y - 1.5, p.radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }
  }

  drawPlunger(ctx, plunger, missions, balls, time) {
    const topY = plunger.restY + plunger.pull;
    const baseY = 746;

    ctx.save();
    // Skill-shot power LEDs along shooter divider when ball is in shooter lane
    const ballWaiting = balls.some((b) => b.inShooterLane);
    if (ballWaiting) {
      const powerRatio = plunger.pull / plunger.maxPull;
      for (let i = 0; i < 8; i++) {
        const y = 660 - i * 24;
        const lit = powerRatio > i / 8 || (powerRatio === 0 && Math.floor(time * 5 + i) % 4 === 0);
        ctx.fillStyle = lit ? (i >= 6 ? '#ff4fd8' : i >= 3 ? '#ffaa2c' : '#38e8ff') : '#1c2648';
        ctx.fillRect(486, y, 5, 14);
      }
    }

    // Coiled brass spring zig-zag
    ctx.strokeStyle = '#d8a64e';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    const coils = 8;
    const span = Math.max(10, baseY - topY - 12);
    for (let i = 0; i <= coils; i++) {
      const t = i / coils;
      const y = topY + 12 + span * t;
      const x = plunger.x + (i % 2 === 0 ? -9 : 9);
      if (i === 0) ctx.moveTo(plunger.x, topY + 10);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(plunger.x, baseY);
    ctx.stroke();

    // Central steel plunger rod
    ctx.strokeStyle = '#9aa8c7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(plunger.x, topY + 8);
    ctx.lineTo(plunger.x, baseY);
    ctx.stroke();

    // Rubberized brass plunger tip
    const tipGrad = ctx.createLinearGradient(plunger.x - 13, topY, plunger.x + 13, topY);
    tipGrad.addColorStop(0, '#8d5d1f');
    tipGrad.addColorStop(0.5, '#ffe39a');
    tipGrad.addColorStop(1, '#7a4d17');
    ctx.fillStyle = tipGrad;
    ctx.fillRect(plunger.x - 13, topY, 26, 12);
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(plunger.x - 13, topY, 26, 12);
    ctx.restore();
  }

  drawFlippers(ctx, flippers) {
    for (const f of flippers) {
      const tipX = f.pivotX + Math.cos(f.angle) * f.length;
      const tipY = f.pivotY + Math.sin(f.angle) * f.length;
      const nx = -Math.sin(f.angle);
      const ny = Math.cos(f.angle);

      ctx.save();
      // Drop shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
      ctx.beginPath();
      ctx.arc(f.pivotX + 3, f.pivotY + 5, f.baseRadius, 0, Math.PI * 2);
      ctx.arc(tipX + 3, tipY + 5, f.tipRadius, 0, Math.PI * 2);
      ctx.fill();

      // Tapered flipper silhouette
      const grad = ctx.createLinearGradient(f.pivotX, f.pivotY, tipX, tipY);
      grad.addColorStop(0, '#f4d27c');
      grad.addColorStop(0.55, '#e8eefc');
      grad.addColorStop(1, '#38e8ff');

      ctx.beginPath();
      ctx.moveTo(f.pivotX + nx * f.baseRadius, f.pivotY + ny * f.baseRadius);
      ctx.lineTo(tipX + nx * f.tipRadius, tipY + ny * f.tipRadius);
      ctx.arc(tipX, tipY, f.tipRadius, f.angle + Math.PI * 0.5, f.angle - Math.PI * 0.5, true);
      ctx.lineTo(f.pivotX - nx * f.baseRadius, f.pivotY - ny * f.baseRadius);
      ctx.arc(f.pivotX, f.pivotY, f.baseRadius, f.angle - Math.PI * 0.5, f.angle + Math.PI * 0.5, true);
      ctx.closePath();

      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = '#1b2645';
      ctx.stroke();

      // Center brass pivot bolt
      ctx.beginPath();
      ctx.arc(f.pivotX, f.pivotY, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#b9893d';
      ctx.fill();
      ctx.strokeStyle = '#fff2c4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawRamps(ctx, ramps, time) {
    for (const ramp of ramps) {
      const pts = ramp.path;
      const traceRamp = (ox = 0, oy = 0) => {
        ctx.beginPath();
        ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
        for (let i = 1; i < pts.length - 1; i++) {
          const mx = (pts[i].x + pts[i + 1].x) * 0.5 + ox;
          const my = (pts[i].y + pts[i + 1].y) * 0.5 + oy;
          ctx.quadraticCurveTo(pts[i].x + ox, pts[i].y + oy, mx, my);
        }
        const last = pts[pts.length - 1];
        ctx.lineTo(last.x + ox, last.y + oy);
      };

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Soft drop shadow cast onto playfield below
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.42)';
      ctx.lineWidth = ramp.width + 6;
      traceRamp(5, 9);
      ctx.stroke();

      // Outer glowing neon rail casing (retains rich color even when flashing)
      ctx.shadowColor = ramp.color;
      ctx.shadowBlur = 10 + ramp.flash * 14;
      ctx.strokeStyle = ramp.color;
      ctx.globalAlpha = 0.52 + ramp.flash * 0.3;
      ctx.lineWidth = ramp.width + 2;
      traceRamp();
      ctx.stroke();

      // Translucent tinted glass inner deck (lets playfield art show through!)
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 0.28 + ramp.flash * 0.14;
      ctx.strokeStyle = '#0c1633';
      ctx.lineWidth = ramp.width - 5;
      traceRamp();
      ctx.stroke();

      // Crisp specular chrome highlight along ramp track
      ctx.globalAlpha = 0.32 + ramp.flash * 0.25;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = ramp.width - 14;
      traceRamp();
      ctx.stroke();

      // Animated luminous center guide chevrons/dashes
      ctx.globalAlpha = 0.92;
      ctx.strokeStyle = ramp.flash > 0.2 ? '#fff4d4' : ramp.color;
      ctx.lineWidth = 2.6;
      ctx.setLineDash([9, 11]);
      ctx.lineDashOffset = -time * 58;
      traceRamp();
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
  }

  drawBall(ctx, ball, multiballActive) {
    ctx.save();

    // Luminous comet motion trail
    const trailColor = ball.elevated ? '56, 232, 255' : multiballActive ? '255, 110, 224' : '255, 200, 96';
    for (let i = ball.trail.length - 1; i >= 1; i--) {
      const pt = ball.trail[i];
      const t = 1 - i / ball.trail.length;
      ctx.fillStyle = `rgba(${trailColor}, ${(t * 0.42).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, ball.radius * (0.35 + 0.55 * t), 0, Math.PI * 2);
      ctx.fill();
    }

    // Contact shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
    ctx.beginPath();
    ctx.arc(ball.x + (ball.elevated ? 6 : 2.5), ball.y + (ball.elevated ? 9 : 3.5), ball.radius, 0, Math.PI * 2);
    ctx.fill();

    // Specular metallic steel sphere
    const r = ball.elevated ? ball.radius * 1.08 : ball.radius;
    const grad = ctx.createRadialGradient(ball.x - r * 0.35, ball.y - r * 0.35, r * 0.1, ball.x, ball.y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.28, '#e2f2ff');
    grad.addColorStop(0.65, '#899cb8');
    grad.addColorStop(1, '#26314a');

    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = ball.elevated ? '#38e8ff' : '#d8e6ff';
    ctx.stroke();
    ctx.restore();
  }

  drawShockwaves(ctx, shockwaves) {
    for (const sw of shockwaves) {
      ctx.save();
      ctx.strokeStyle = sw.color;
      ctx.globalAlpha = Math.max(0, sw.alpha);
      ctx.lineWidth = 3.5 * sw.alpha;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawPopups(ctx, popups) {
    for (const pop of popups) {
      ctx.save();
      const alpha = Math.min(1, pop.life / 0.35);
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(6, 9, 22, 0.92)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  drawModeRibbon(ctx, text, borderColor, textColor, time) {
    ctx.save();
    const pulse = 0.85 + 0.15 * Math.sin(time * 9);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = 'rgba(14, 9, 32, 0.88)';
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(62, 24, 376, 34, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.font = '900 15px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 250, 42);
    ctx.restore();
  }

  drawOverlay(ctx, phase, missions, time) {
    ctx.save();
    // Translucent dark veil so the full illuminated table stays clearly visible behind
    ctx.fillStyle = 'rgba(6, 9, 22, 0.62)';
    ctx.fillRect(0, 0, this.logicalWidth, this.logicalHeight);

    const cardX = 56;
    const cardY = 204;
    const cardW = 428;
    const cardH = 340;

    // Brass-framed glass modal card
    const cardGrad = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
    cardGrad.addColorStop(0, 'rgba(20, 28, 62, 0.94)');
    cardGrad.addColorStop(1, 'rgba(9, 13, 30, 0.96)');
    ctx.fillStyle = cardGrad;
    ctx.strokeStyle = '#f4d27c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';

    if (phase === 'title') {
      ctx.fillStyle = '#f4d27c';
      ctx.font = '900 34px "Trebuchet MS", sans-serif';
      ctx.fillText('ASTRAL FOUNDRY', 270, cardY + 64);

      ctx.fillStyle = '#38e8ff';
      ctx.font = '800 13px "Courier New", monospace';
      ctx.fillText('CELESTIAL CLOCKWORK PINBALL', 270, cardY + 90);

      ctx.fillStyle = '#d8e3ff';
      ctx.font = '600 14px "Trebuchet MS", sans-serif';
      ctx.fillText('Chain Solar & Nebula Ramps for Combos', 270, cardY + 136);
      ctx.fillText('Lock 3 Balls in Eclipse Core for 3-Ball Multiball', 270, cardY + 162);
      ctx.fillText('Complete A-S-T Rollovers to Boost Multiplier (8X)', 270, cardY + 188);

      const glow = 0.78 + 0.22 * Math.sin(time * 5);
      ctx.globalAlpha = glow;
      ctx.fillStyle = '#ff9c2a';
      ctx.beginPath();
      ctx.roundRect(142, cardY + 234, 256, 52, 10);
      ctx.fill();
      ctx.strokeStyle = '#fff2c4';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.fillStyle = '#140902';
      ctx.font = '900 18px "Trebuchet MS", sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK', 270, cardY + 266);
    } else if (phase === 'paused') {
      ctx.fillStyle = '#38e8ff';
      ctx.font = '900 32px "Trebuchet MS", sans-serif';
      ctx.fillText('PAUSED', 270, cardY + 115);
      ctx.fillStyle = '#d8e3ff';
      ctx.font = '700 16px "Trebuchet MS", sans-serif';
      ctx.fillText('Press P or Enter to Resume Play', 270, cardY + 175);
    } else if (phase === 'gameover') {
      ctx.fillStyle = '#ff9c2a';
      ctx.font = '900 32px "Trebuchet MS", sans-serif';
      ctx.fillText('GAME OVER', 270, cardY + 56);

      ctx.fillStyle = '#8fa3d4';
      ctx.font = '800 12px "Courier New", monospace';
      ctx.fillText('FINAL SCORE', 270, cardY + 86);

      ctx.fillStyle = '#ffd670';
      ctx.font = '900 40px "Courier New", monospace';
      ctx.fillText(missions.score.toLocaleString(), 270, cardY + 130);

      // Top 3 Hall of Astronomers right inside summary card
      ctx.fillStyle = '#38e8ff';
      ctx.font = '800 12px "Courier New", monospace';
      ctx.fillText('— HALL OF ASTRONOMERS —', 270, cardY + 164);

      const top3 = missions.highScores.slice(0, 3);
      top3.forEach((entry, idx) => {
        const y = cardY + 190 + idx * 24;
        ctx.fillStyle = entry.isCurrent ? '#ffd670' : '#dce6ff';
        ctx.font = entry.isCurrent ? '900 14px "Courier New", monospace' : '700 14px "Courier New", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${idx + 1}. ${entry.name}`, cardX + 64, y);
        ctx.textAlign = 'right';
        ctx.fillText(entry.score.toLocaleString(), cardX + cardW - 64, y);
      });

      ctx.textAlign = 'center';
      ctx.fillStyle = '#38e8ff';
      ctx.beginPath();
      ctx.roundRect(142, cardY + 266, 256, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#051524';
      ctx.font = '900 17px "Trebuchet MS", sans-serif';
      ctx.fillText('PLAY AGAIN (ENTER)', 270, cardY + 296);
    }
    ctx.restore();
  }
}
