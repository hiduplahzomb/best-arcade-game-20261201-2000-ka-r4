// The renderer: everything the player sees, painted on one 2D canvas at 1280x720 and
// scaled to the window. Neon waters at night — cyan water, orange docks, magenta danger —
// with thick readable sprites, a sweeping lighthouse beam, and the HUD on top. Screens:
// title, play, paused, game over.

import { FIELD, FONT, FONT_BODY, PALETTE, WAVES } from './config.js';
import { KIND_BLUE, KIND_GOLDEN } from './cargo.js';
import { drawHud, multiplierFor } from './hud.js';
import { KIND_SPLASH, KIND_TEXT, KIND_WAKE } from './particles.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

function formatScore(score) {
  return String(score).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let beamAngle = 0;

  function resize() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    canvas.style.width = `${Math.round(FIELD.width * scale)}px`;
    canvas.style.height = `${Math.round(FIELD.height * scale)}px`;
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  function drawWater(time) {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, PALETTE.water);
    g.addColorStop(1, PALETTE.waterDeep);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Slow water swell: faint moving lines.
    ctx.strokeStyle = 'rgba(25,227,255,0.10)';
    ctx.lineWidth = 2;
    for (let row = 0; row < 9; row += 1) {
      const y = 130 + row * 64 + Math.sin(time * 0.6 + row * 1.7) * 6;
      ctx.beginPath();
      for (let x = 0; x <= FIELD.width; x += 32) {
        const yy = y + Math.sin(x * 0.02 + time * 1.1 + row) * 4;
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // Speed lines: short horizontal streaks rushing downward, so the water
    // reads as moving even in a still frame. Positions come from a fixed hash,
    // so the staged shots are the same every take.
    const hash = (n) => {
      const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    for (let i = 0; i < 18; i += 1) {
      const x = hash(i) * FIELD.width;
      const len = 50 + hash(i + 100) * 110;
      const speed = 150 + hash(i + 200) * 220;
      const y = (hash(i + 300) * FIELD.height + time * speed) % FIELD.height;
      ctx.strokeStyle = `rgba(126,240,255,${0.05 + hash(i + 400) * 0.09})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len, y);
      ctx.stroke();
    }
    // Foreground bubbles: bigger, brighter and faster than the background
    // swell — the parallax layer that sells depth.
    for (let i = 0; i < 10; i += 1) {
      const speed = 90 + hash(i + 600) * 130;
      const y = (hash(i + 700) * FIELD.height + time * speed) % FIELD.height;
      const x = hash(i + 500) * FIELD.width + Math.sin(time * 0.8 + i * 2.1) * 12;
      const r = 3 + hash(i + 800) * 5;
      ctx.strokeStyle = 'rgba(191,239,255,0.30)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(191,239,255,0.35)';
      ctx.beginPath();
      ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawDocks(time) {
    // Top quay: orange planks with bollards and stacked crates, behind the HUD.
    ctx.fillStyle = PALETTE.pier;
    ctx.fillRect(0, 0, FIELD.width, 64);
    ctx.fillStyle = PALETTE.dock;
    ctx.fillRect(0, 60, FIELD.width, 6);
    ctx.strokeStyle = PALETTE.pierLine;
    ctx.lineWidth = 2;
    for (let x = 20; x < FIELD.width; x += 46) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 60);
      ctx.stroke();
    }
    for (let x = 60; x < FIELD.width; x += 160) {
      ctx.fillStyle = PALETTE.dockDark;
      ctx.beginPath();
      ctx.arc(x, 58, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.dock;
      ctx.beginPath();
      ctx.arc(x, 56, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    // Decorative stacked crates on the quay, between the lives and the score.
    ctx.fillStyle = '#8a5a22';
    ctx.fillRect(240, 18, 34, 34);
    ctx.fillRect(278, 18, 34, 34);
    ctx.fillRect(259, -12, 34, 30);
    ctx.strokeStyle = '#5d3c14';
    ctx.lineWidth = 2;
    ctx.strokeRect(240, 18, 34, 34);
    ctx.strokeRect(278, 18, 34, 34);
    // The lighthouse at top-left of the quay: striped tower and a sweeping beam.
    const lx = 190;
    const ly = 8;
    ctx.fillStyle = '#f4f7fa';
    ctx.fillRect(lx - 12, ly, 24, 52);
    ctx.fillStyle = PALETTE.danger;
    ctx.fillRect(lx - 12, ly + 14, 24, 10);
    ctx.fillRect(lx - 12, ly + 36, 24, 10);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(lx, ly + 2, 9, 0, Math.PI * 2);
    ctx.fill();
    beamAngle += 0.008;
    const beamLen = 520;
    const bx = lx + Math.cos(beamAngle) * beamLen;
    const by = ly + 20 + Math.abs(Math.sin(beamAngle)) * 260;
    const beam = ctx.createLinearGradient(lx, ly + 20, bx, by);
    beam.addColorStop(0, 'rgba(255,194,51,0.20)');
    beam.addColorStop(1, 'rgba(255,194,51,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(lx, ly + 20);
    ctx.lineTo(bx - 26, by - 18);
    ctx.lineTo(bx + 26, by + 18);
    ctx.closePath();
    ctx.fill();
    // Buoys bobbing in the water.
    for (const [bx2, phase] of [[180, 0], [640, 2.1], [1060, 4.2]]) {
      const bob = Math.sin(time * 1.4 + phase) * 4;
      ctx.fillStyle = PALETTE.dock;
      ctx.beginPath();
      ctx.arc(bx2, 660 + bob, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.gold;
      ctx.fillRect(bx2 - 2, 648 + bob, 4, 8);
    }
  }

  function drawCrate(crate, time) {
    ctx.save();
    ctx.translate(crate.x + crate.size / 2, crate.y + crate.size / 2);
    ctx.rotate(crate.angle);
    const s = crate.size;
    // Three crate kinds, each with its own colour, stripe and mark, so the eye
    // can tell the value at a glance: plain brown 50, sapphire blue 100, gold 250.
    const golden = crate.kind === KIND_GOLDEN;
    const blue = crate.kind === KIND_BLUE;
    const body = golden ? '#7a5200' : blue ? '#0b5fa8' : '#8a5a22';
    const edge = golden ? PALETTE.gold : blue ? '#bfefff' : '#5d3c14';
    const stripe = golden ? PALETTE.gold : blue ? '#4da6ff' : PALETTE.cyan;
    ctx.fillStyle = body;
    ctx.fillRect(-s / 2, -s / 2, s, s);
    ctx.strokeStyle = edge;
    ctx.lineWidth = 3;
    ctx.strokeRect(-s / 2, -s / 2, s, s);
    ctx.beginPath();
    ctx.moveTo(-s / 2, -s / 2);
    ctx.lineTo(s / 2, s / 2);
    ctx.moveTo(s / 2, -s / 2);
    ctx.lineTo(-s / 2, s / 2);
    ctx.stroke();
    // Glow stripe so a crate reads at a glance, even small.
    ctx.fillStyle = stripe;
    ctx.fillRect(-s / 2, -5, s, 10);
    if (golden) {
      ctx.fillStyle = '#fff6d8';
      ctx.font = `900 ${Math.round(s * 0.42)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('★', 0, 1);
    } else if (blue) {
      ctx.fillStyle = '#d6ecff';
      ctx.font = `900 ${Math.round(s * 0.42)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('◆', 0, 1);
    }
    ctx.restore();
  }

  function drawMine(mine, time) {
    const blink = Math.sin(mine.blink * 6) > 0;
    ctx.save();
    ctx.translate(mine.x, mine.y);
    if (mine.variant === 0) {
      // Pink five-point star, slowly turning: the first mine look.
      ctx.rotate(time * 0.5);
      const r = mine.radius + 6;
      ctx.fillStyle = '#ff2e88';
      ctx.beginPath();
      for (let i = 0; i < 10; i += 1) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const rr = i % 2 === 0 ? r : r * 0.45;
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#ff7ab8';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = blink ? '#ff5b5b' : '#7a1020';
      ctx.beginPath();
      ctx.arc(0, 0, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    // Green spiked ball: the second mine look, same radius and same danger.
    ctx.fillStyle = '#0d2b12';
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius, 0, Math.PI * 2);
    ctx.fill();
    // Spikes.
    ctx.strokeStyle = '#39d353';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + time * 0.4;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * mine.radius * 0.8, Math.sin(a) * mine.radius * 0.8);
      ctx.lineTo(Math.cos(a) * (mine.radius + 9), Math.sin(a) * (mine.radius + 9));
      ctx.stroke();
    }
    ctx.strokeStyle = '#7cfc9a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, mine.radius - 3, 0, Math.PI * 2);
    ctx.stroke();
    // Blinking warning light.
    ctx.fillStyle = blink ? '#d8ffb0' : '#1d5c1d';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoss(boss, time) {
    if (!boss.active) return;
    const phase = boss.phase;
    // Tentacles first, so the body sits on top of them.
    const count = [3, 4, 6][phase - 1];
    for (let i = 0; i < count; i += 1) {
      const tent = boss.tentacles[i];
      ctx.strokeStyle = '#5c1030';
      ctx.lineWidth = phase === 3 ? 30 : 20;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y + 20);
      const midX = boss.x + Math.cos(tent.angle) * tent.length * 0.5;
      const midY = boss.y + Math.sin(tent.angle) * tent.length * 0.4 + 60;
      ctx.quadraticCurveTo(midX, midY, tent.tipX, tent.tipY);
      ctx.stroke();
      ctx.strokeStyle = PALETTE.magentaSoft;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(boss.x, boss.y + 20);
      ctx.quadraticCurveTo(midX, midY, tent.tipX, tent.tipY);
      ctx.stroke();
      // The tip: a glowing sucker ring, the part that hurts.
      ctx.fillStyle = PALETTE.magenta;
      ctx.beginPath();
      ctx.arc(tent.tipX, tent.tipY, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(tent.tipX, tent.tipY, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    // The body: a kraken head welded to a dock crane, eyes lit.
    ctx.save();
    ctx.translate(boss.x, boss.y);
    const r = boss.radius;
    const body = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    body.addColorStop(0, '#7a1f4d');
    body.addColorStop(1, '#2b0718');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 5;
    ctx.stroke();
    // Crane hook on top, angled off-centre so it never crosses the score: it reads as
    // dock machinery, not a monster alone.
    ctx.strokeStyle = PALETTE.dock;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.7);
    ctx.lineTo(-r * 0.5 - 26, -r - 42);
    ctx.stroke();
    ctx.fillStyle = PALETTE.dock;
    ctx.beginPath();
    ctx.arc(-r * 0.5 - 30, -r - 52, 12, 0, Math.PI * 2);
    ctx.fill();
    // Eyes.
    const eyeY = -r * 0.18;
    const eyeDX = r * 0.42;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(side * eyeDX, eyeY, r * 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.arc(side * eyeDX, eyeY, r * 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    // Mouth: a jagged grin.
    ctx.fillStyle = '#12040c';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.42, r * 0.5, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.18, r * 0.28);
      ctx.lineTo(i * r * 0.18 + r * 0.08, r * 0.42);
      ctx.lineTo(i * r * 0.18 + r * 0.16, r * 0.28);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    // Phase label under the body, so the fight reads as a fight.
    ctx.textAlign = 'center';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillStyle = PALETTE.magentaSoft;
    ctx.fillText(`OLD MAW — PHASE ${phase}/3`, boss.x, boss.y + boss.radius + 34);
  }

  // The kraken sweep warning: a thin neon-red band across the whole water,
  // 54px tall (7.5% of the field, so 85%+ of the play area stays clear), with
  // a plain-language order in the middle of it. While it warns the band
  // pulses; once the sweep goes live it turns brighter and stays solid — the
  // player reads "get out of the red" without any tutorial.
  function drawDangerZone(state, time) {
    const boss = state.boss;
    if (!boss.active || (boss.warnT <= 0 && boss.sweepT <= 0)) return;
    const live = boss.sweepT > 0;
    const y = live ? boss.sweepY : boss.warnY;
    const h = 54;
    const pulse = live ? 0.85 : 0.5 + 0.18 * Math.sin(time * 10);
    ctx.save();
    ctx.fillStyle = `rgba(255,30,40,${pulse})`;
    ctx.fillRect(0, y - h / 2, FIELD.width, h);
    ctx.fillStyle = live ? '#ff8f8f' : '#ff6b6b';
    ctx.fillRect(0, y - h / 2, FIELD.width, 5);
    ctx.fillRect(0, y + h / 2 - 5, FIELD.width, 5);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 24px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(2,8,16,0.9)';
    const label = live ? 'KRAKEN SWEEP!' : '⚠  KRAKEN SWEEP — MOVE!  ⚠';
    // The order sits on the side away from the skiff, so the boat never covers
    // its own warning.
    const lx = state.player.x > FIELD.width / 2 ? 330 : FIELD.width - 330;
    ctx.strokeText(label, lx, y + 1);
    ctx.fillStyle = '#fff';
    ctx.fillText(label, lx, y + 1);
    ctx.restore();
  }

  function drawBoat(boat, time) {
    ctx.save();
    ctx.translate(boat.x, boat.y);
    // The hull art is authored at 64px wide and scaled by the boat's real
    // width, so the glow, the wake trail, the cabin and the name all grow
    // with the skiff instead of staying small inside a big hitbox.
    const s = boat.width / 64;
    ctx.scale(s, s);
    // Engine trail: fading cyan wake streaks behind the hull, so the boat reads as
    // moving even in a still frame (the staged shots never step the world).
    const trailLen = 46;
    const backX = -Math.sign(boat.vx || 1) * 1;
    for (let i = 0; i < 4; i += 1) {
      const t = i / 4;
      const tx = -34 - t * trailLen * 0.9 + (boat.vx > 0 ? -8 : 8) * t;
      const ty = 12 + Math.sin(time * 6 + i * 1.9) * 3;
      ctx.fillStyle = `rgba(25,227,255,${0.5 * (1 - t)})`;
      ctx.beginPath();
      ctx.ellipse(tx, ty, 12 * (1 - t * 0.6), 3.5 * (1 - t * 0.5), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Glow halo: the boat is the brightest thing on the water, readable even as a
    // thumbnail — a soft cyan radial wash under the hull, wider than the boat.
    const halo = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
    halo.addColorStop(0, 'rgba(25,227,255,0.42)');
    halo.addColorStop(0.55, 'rgba(25,227,255,0.16)');
    halo.addColorStop(1, 'rgba(25,227,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, 86, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(boat.tilt);
    if (boat.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
    // Hull: bright cyan-white, not the old flat orange — the skiff pops against the
    // dark water in every shot.
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.lineTo(30, -8);
    ctx.lineTo(22, 16);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.boat;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(26, 2);
    ctx.lineTo(21, 14);
    ctx.lineTo(-21, 14);
    ctx.closePath();
    ctx.fill();
    // Cabin and mast light, with a glow dot on the mast.
    ctx.fillStyle = PALETTE.boatWhite;
    ctx.fillRect(-12, -22, 24, 16);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(-8, -19, 16, 8);
    const mastGlow = ctx.createRadialGradient(0, -26, 1, 0, -26, 14);
    mastGlow.addColorStop(0, 'rgba(255,194,51,0.9)');
    mastGlow.addColorStop(1, 'rgba(255,194,51,0)');
    ctx.fillStyle = mastGlow;
    ctx.beginPath();
    ctx.arc(0, -26, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(0, -26, 4, 0, Math.PI * 2);
    ctx.fill();
    // The name on the stern.
    ctx.fillStyle = '#fff';
    ctx.font = `700 10px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('GULL-7', 0, 12);
    ctx.restore();
  }

  // Magnet lines: every crate inside the catch radius gets a dashed cyan tether to
  // the boat, so "salvage" reads as the boat pulling cargo in. Drawn live in the real
  // game too, not just in the staged shots. A faint dashed ring marks the radius.
  function drawMagnetLines(state) {
    const boat = state.player;
    const RADIUS = 230;
    ctx.save();
    ctx.setLineDash([4, 10]);
    ctx.strokeStyle = 'rgba(126,240,255,0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(boat.x, boat.y, RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2.5;
    for (const crate of state.crates) {
      if (!crate.active) continue;
      const cx = crate.x + crate.size / 2;
      const cy = crate.y + crate.size / 2;
      const dx = cx - boat.x;
      const dy = cy - boat.y;
      if (dx * dx + dy * dy > RADIUS * RADIUS) continue;
      ctx.strokeStyle = crate.kind === KIND_GOLDEN ? 'rgba(255,194,51,0.95)' : crate.kind === KIND_BLUE ? 'rgba(77,166,255,0.95)' : 'rgba(25,227,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(boat.x, boat.y);
      ctx.stroke();
      // A bright pull-dot at the crate end of the line, so the tether reads at a glance.
      ctx.fillStyle = crate.kind === KIND_GOLDEN ? PALETTE.gold : crate.kind === KIND_BLUE ? '#4da6ff' : '#bfefff';
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      if (!p.active) continue;
      const alpha = 1 - p.life / p.maxLife;
      if (p.kind === KIND_TEXT) {
        // Floating score numbers: a dark outline under the bright fill, so the
        // number reads against water, crates, the hull — anything behind it.
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${p.size}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(2,8,16,0.9)';
        ctx.strokeText(p.text, p.x, p.y);
        ctx.fillStyle = p.color;
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      } else if (p.kind === KIND_WAKE) {
        ctx.save();
        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (p.kind === KIND_SPLASH ? 0.7 : 1), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // OLD MAW looming behind the title: a huge dark silhouette rising from the
  // bottom of the screen, tentacles swaying, eyes blinking — big enough to
  // fill the empty lower half, dim enough that the title text stays on top.
  function drawTitleBoss(time) {
    const cx = FIELD.width / 2;
    const cy = 715;
    const r = 210;
    ctx.save();
    // Tentacles first, curling up from the body along both edges.
    const tips = [
      { x: 170, y: 545 }, { x: 95, y: 645 }, { x: 1110, y: 545 }, { x: 1185, y: 645 },
    ];
    for (let i = 0; i < tips.length; i += 1) {
      const tip = tips[i];
      const swayX = Math.cos(time * 0.6 + i * 1.3) * 10;
      const swayY = Math.sin(time * 0.6 + i * 1.3) * 12;
      const baseX = cx + (i < 2 ? -r * 0.82 : r * 0.82);
      const baseY = cy - 40;
      const ctrlX = baseX + (i < 2 ? -90 : 90);
      ctx.strokeStyle = 'rgba(92,16,48,0.85)';
      ctx.lineWidth = 26;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(ctrlX, baseY - 60, tip.x + swayX, tip.y + swayY);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,122,184,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.quadraticCurveTo(ctrlX, baseY - 60, tip.x + swayX, tip.y + swayY);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,46,136,0.75)';
      ctx.beginPath();
      ctx.arc(tip.x + swayX, tip.y + swayY, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // The body: a dark dome rising from below the screen.
    const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.2, cx, cy, r);
    body.addColorStop(0, 'rgba(122,31,77,0.92)');
    body.addColorStop(1, 'rgba(43,7,24,0.92)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,46,136,0.4)';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Eyes: glowing red, blinking shut for a beat every few seconds.
    const blink = (time % 3.5) < 0.18 ? 0.15 : 1;
    const eyeY = cy - r * 0.18;
    for (const side of [-1, 1]) {
      const ex = cx + side * r * 0.42;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, r * 0.2, r * 0.2 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,59,48,0.95)';
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, r * 0.1, r * 0.1 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTitle(state, best, time) {
    ctx.fillStyle = 'rgba(2,8,16,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    drawTitleBoss(time);
    // GULL-7 rides in front of the kraken, big and lit — the little boat
    // against the thing waiting below.
    drawBoat(state.player, time);
    ctx.textAlign = 'center';
    ctx.font = `900 96px ${FONT}`;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillText('KRAKEN SALVAGE', FIELD.width / 2 + 4, 244);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillText('KRAKEN SALVAGE', FIELD.width / 2, 240);
    ctx.font = `900 34px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText('OLD MAW WAITS BELOW', FIELD.width / 2, 292);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('Catch the falling cargo. Dodge the mines. Graze one for a near-miss bonus.', FIELD.width / 2, 352);
    ctx.fillText('Chain crates to raise your combo to x8. Survive 12 waves — OLD MAW waits at the end.', FIELD.width / 2, 384);
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('ARROWS / WASD or hold the mouse to steer  •  SPACE to start  •  P to pause  •  M to mute', FIELD.width / 2, 440);
    const blink = Math.sin(performance.now() / 300) > 0;
    if (blink) {
      ctx.font = `900 30px ${FONT}`;
      ctx.fillStyle = '#fff';
      ctx.fillText('PRESS SPACE OR CLICK TO PLAY', FIELD.width / 2, 510);
    }
    if (best > 0) {
      ctx.font = `700 20px ${FONT_BODY}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText(`BEST  ${formatScore(best)}`, FIELD.width / 2, 556);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(2,8,16,0.7)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.font = `900 64px ${FONT}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText('PAUSED', FIELD.width / 2, 360);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('Press P or Space to keep salvaging', FIELD.width / 2, 404);
  }

  // GULL-7 broken in two where she went down: the bow half heeled over to
  // port, the stern half — cabin and name still on her — to starboard, flames
  // licking from the break and smoke rising. OLD MAW hangs faint behind it
  // all, the thing that got her.
  //
  // The wreck is painted at a FIXED display centre (640, 385), not at the
  // recorded wreck point: the text band above the score — GAME OVER (y 200),
  // the subtitle (y 238) and FINAL SCORE (y 310) — must stay clear of hull,
  // flames, shards and smoke. Centred at y 385 the hull (top ~343, bottom
  // ~415) sits behind the big score number (glyphs ~331–400), which is drawn
  // after it in bold white and stays readable over the wreck, while the
  // hull's lower band and the GULL-7 name on the stern show below the
  // number, so she still reads as a wrecked ship and not just debris.
  function drawWreck(state) {
    const wx = 640;
    const wy = 385;
    // OLD MAW, faint behind the wreck — big, dark, watching. Kept dim on
    // purpose: its pale eyes used to wash out the subtitle, so the disc is
    // fainter and the eyes smaller and dimmer than before.
    ctx.save();
    ctx.translate(640, 300);
    const r = 210;
    ctx.globalAlpha = 0.2;
    const maw = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.2, 0, 0, r);
    maw.addColorStop(0, '#7a1f4d');
    maw.addColorStop(1, '#2b0718');
    ctx.fillStyle = maw;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.magenta;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(side * r * 0.42, -r * 0.18, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.danger;
      ctx.beginPath();
      ctx.arc(side * r * 0.42, -r * 0.18, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // One small flame: an orange outer tongue with a yellow heart.
    function flame(x, y, s) {
      ctx.fillStyle = '#ff7a1a';
      ctx.beginPath();
      ctx.moveTo(x - 7 * s, y);
      ctx.quadraticCurveTo(x - 9 * s, y - 16 * s, x, y - 24 * s);
      ctx.quadraticCurveTo(x + 9 * s, y - 16 * s, x + 7 * s, y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffc233';
      ctx.beginPath();
      ctx.moveTo(x - 4 * s, y);
      ctx.quadraticCurveTo(x - 5 * s, y - 9 * s, x, y - 14 * s);
      ctx.quadraticCurveTo(x + 5 * s, y - 9 * s, x + 4 * s, y);
      ctx.closePath();
      ctx.fill();
    }

    // The two halves, drawn in the boat's own coordinates at her real size
    // (the same hull art as the living skiff, so she is recognisable).
    ctx.save();
    ctx.translate(wx, wy);
    ctx.scale(1.9, 1.9);
    // Bow half, heeled to port — barely parted from her stern, so she still
    // reads as one boat broken in the middle, not two random planks.
    ctx.save();
    ctx.translate(-8, -3);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.lineTo(2, -8);
    ctx.lineTo(2, 16);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.boat;
    ctx.beginPath();
    ctx.moveTo(-26, 2);
    ctx.lineTo(2, 2);
    ctx.lineTo(2, 14);
    ctx.lineTo(-21, 14);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Stern half, heeled to starboard, cabin and name still aboard.
    ctx.save();
    ctx.translate(10, 3);
    ctx.rotate(0.15);
    ctx.fillStyle = '#eafcff';
    ctx.beginPath();
    ctx.moveTo(-2, -8);
    ctx.lineTo(30, -8);
    ctx.lineTo(22, 16);
    ctx.lineTo(-2, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.boat;
    ctx.beginPath();
    ctx.moveTo(-2, 2);
    ctx.lineTo(26, 2);
    ctx.lineTo(21, 14);
    ctx.lineTo(-2, 14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.boatWhite;
    ctx.fillRect(-12, -22, 24, 16);
    ctx.fillStyle = PALETTE.cyan;
    ctx.fillRect(-8, -19, 16, 8);
    ctx.fillStyle = '#fff';
    ctx.font = `700 10px ${FONT_BODY}`;
    ctx.textAlign = 'center';
    ctx.fillText('GULL-7', 0, 12);
    ctx.restore();
    // Flames licking from the break between the halves.
    flame(-4, 6, 1.1);
    flame(6, 10, 0.85);
    flame(0, -2, 0.7);
    ctx.restore();

    // A few small hull shards still floating around the wreck. The upper two
    // sit just under the hull top (y ~369/373), the lower two just below the
    // score number (y ~413/417) — all clear of the subtitle, FINAL SCORE
    // and BEST COMBO lines.
    for (const s of [
      { dx: -110, dy: -16, w: 34, h: 10, a: 0.5, c: '#ff8c1a' },
      { dx: 105, dy: -12, w: 30, h: 10, a: -0.7, c: '#eafcff' },
      { dx: 120, dy: 28, w: 28, h: 9, a: 0.9, c: '#19e3ff' },
      { dx: -100, dy: 32, w: 26, h: 9, a: -0.3, c: '#ff8c1a' },
    ]) {
      ctx.save();
      ctx.translate(wx + s.dx, wy + s.dy);
      ctx.rotate(s.a);
      ctx.fillStyle = s.c;
      ctx.fillRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.strokeStyle = 'rgba(2,8,16,0.6)';
      ctx.lineWidth = 2;
      ctx.strokeRect(-s.w / 2, -s.h / 2, s.w, s.h);
      ctx.restore();
    }
    // Smoke rising from the wreck — kept to the sides and below the hull, and
    // fainter than before, so no puff drifts up behind the subtitle or the
    // FINAL SCORE line, or down onto the BEST COMBO line.
    for (const [dx, dy, r2] of [[-135, -12, 24], [135, -8, 26], [-140, 25, 14], [140, 28, 14]]) {
      ctx.fillStyle = 'rgba(150,150,160,0.22)';
      ctx.beginPath();
      ctx.arc(wx + dx, wy + dy, r2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawOver(state, best) {
    const won = state.survived;
    // A dark red wash for a loss, so the screen feels like a defeat, not a menu;
    // the wreck and the explosion debris are painted OVER it, not under it.
    ctx.fillStyle = won ? 'rgba(10,16,6,0.72)' : 'rgba(46,4,10,0.62)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    if (!won) {
      const wash = ctx.createRadialGradient(640, 320, 60, 640, 320, 720);
      wash.addColorStop(0, 'rgba(255,30,40,0.20)');
      wash.addColorStop(1, 'rgba(120,0,10,0.30)');
      ctx.fillStyle = wash;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawParticles(state);
      drawWreck(state);
    }
    ctx.textAlign = 'center';
    ctx.font = `900 72px ${FONT}`;
    ctx.fillStyle = won ? PALETTE.gold : PALETTE.magenta;
    ctx.fillText(won ? 'SALVAGE COMPLETE!' : 'GAME OVER', FIELD.width / 2, 200);
    ctx.font = `700 22px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(won ? 'The 99 seconds are up \u2014 the cargo is safe.' : 'GULL-7 went down with the cargo.', FIELD.width / 2, 238);
    // Final score, the biggest number on this screen.
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('FINAL SCORE', FIELD.width / 2, 310);
    ctx.font = `900 96px ${FONT}`;
    ctx.fillStyle = '#fff';
    ctx.fillText(formatScore(state.score), FIELD.width / 2, 400);
    ctx.font = `900 28px ${FONT}`;
    ctx.fillStyle = PALETTE.gold;
    ctx.fillText(`BEST COMBO x${state.bestMultiplier}   \u2022   CHAIN ${state.bestChain}   \u2022   WAVE ${Math.min(state.wave, WAVES)}/${WAVES}`, FIELD.width / 2, 452);
    ctx.font = `700 20px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(`Crates caught ${state.caught}   \u2022   Near misses ${state.nearMisses}`, FIELD.width / 2, 490);
    if (state.score >= best && state.score > 0) {
      ctx.font = `900 26px ${FONT}`;
      ctx.fillStyle = PALETTE.gold;
      ctx.fillText('\u2605 NEW BEST \u2605', FIELD.width / 2, 528);
    } else if (best > 0) {
      ctx.font = `700 20px ${FONT_BODY}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(`BEST  ${formatScore(best)}`, FIELD.width / 2, 528);
    }
    // A big solid restart button, 520px wide \u2014 over a third of the screen \u2014 so
    // the way back in is impossible to miss. Clicking anywhere still restarts
    // (the input layer), the button is the visible promise of it.
    const bw = 520;
    const bh = 72;
    const bx = (FIELD.width - bw) / 2;
    const by = 566;
    ctx.fillStyle = '#ffc233';
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.fill();
    } else {
      ctx.fillRect(bx, by, bw, bh);
    }
    ctx.strokeStyle = '#7a5200';
    ctx.lineWidth = 3;
    if (typeof ctx.roundRect === 'function') {
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 12);
      ctx.stroke();
    } else {
      ctx.strokeRect(bx, by, bw, bh);
    }
    ctx.font = `900 38px ${FONT}`;
    ctx.fillStyle = '#1c1000';
    ctx.fillText('PLAY AGAIN', FIELD.width / 2, by + 49);
    ctx.font = `700 18px ${FONT_BODY}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('or press R / click anywhere', FIELD.width / 2, by + bh + 30);
  }

  function draw(state, screen, best, time) {
    ctx.save();
    if (state.shake > 0) {
      const s = state.shake * 14;
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    drawWater(time);
    drawDocks(time);
    for (const crate of state.crates) if (crate.active) drawCrate(crate, time);
    for (const mine of state.mines) if (mine.active) drawMine(mine, time);
    drawBoss(state.boss, time);
    drawDangerZone(state, time);
    drawMagnetLines(state);
    // On the game-over screen the skiff is gone — it went down — and the
    // explosion debris is painted by drawOver instead, over the dark overlay.
    // On the title screen it is painted by drawTitle, on top of OLD MAW
    // looming behind it.
    if (screen !== SCREEN_OVER && screen !== SCREEN_TITLE) drawBoat(state.player, time);
    if (screen !== SCREEN_OVER) drawParticles(state);
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,46,136,${state.flash * 0.5})`;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    ctx.restore();
    // HUD LAST, always above every entity: the world (water, docks, crates, mines,
    // boss, boat, particles, flash) is fully painted before this point, so no
    // tentacle, crate or particle can ever cover the score, lives, wave, timer,
    // combo or banner — the HUD's own dark backplates are painted with it.
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, state);
    if (screen === SCREEN_TITLE) drawTitle(state, best, time);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
    // Multiplier badge in play, bottom-left: the risk meter at a glance.
    if (screen === SCREEN_PLAY) {
      const mult = multiplierFor(state.chain);
      ctx.textAlign = 'left';
      ctx.font = `900 32px ${FONT}`;
      ctx.fillStyle = mult >= 5 ? PALETTE.gold : PALETTE.cyanSoft;
      ctx.fillText(`CHAIN ${state.chain}`, 24, FIELD.height - 24);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `700 16px ${FONT_BODY}`;
      ctx.fillText(`x${mult} multiplier`, 216, FIELD.height - 24);
    }
  }

  return { draw, resize };
}
