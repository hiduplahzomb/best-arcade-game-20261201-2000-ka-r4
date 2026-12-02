// The screenshot scenes behind ?shot=cover|play|title|over. Each one stages a real game
// state through the world's own objects — crates, mines, the boss, the HUD — and the renderer
// paints it, so the frame is what the game really looks like. The same seed always gives the
// same frame. Names: cover is the climax (wave 12, OLD MAW phase 3, combo x8, 7 seconds
// left), play is mid-game on wave 7, title is the title screen, over is the game-over screen.

import { FIELD, ROUND_SECONDS, WAVES } from './config.js';
import { KIND_BLUE, KIND_GOLDEN } from './cargo.js';
import { KIND_SPARK, KIND_SPLASH, KIND_TEXT, KIND_WAKE } from './particles.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

// A tiny deterministic random source for staged debris, so the game-over frame
// is the same on every take. The staged shots never step the world, so a fixed
// seed here is all the determinism they need.
function seededRandom(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function placeCrate(world, x, y, kind) {
  const crate = world.state.crates.find((c) => !c.active);
  if (!crate) return;
  crate.active = true;
  crate.kind = kind ?? 0;
  crate.size = crate.kind === KIND_GOLDEN ? 40 : crate.kind === KIND_BLUE ? 36 : 34;
  crate.x = x;
  crate.y = y;
  crate.vx = 0;
  crate.vy = 180;
  crate.spin = 0;
  crate.angle = 0.2;
}

function placeMine(world, x, y, variant) {
  const mine = world.state.mines.find((m) => !m.active);
  if (!mine) return;
  mine.active = true;
  mine.variant = variant ?? 0;
  mine.x = x;
  mine.y = y;
  mine.vy = 170;
  mine.wobblePhase = 0;
  mine.wobbleSpeed = 2;
  mine.nearMissed = false;
  mine.blink = 0.5;
}

// Stage one particle at a fixed spot, mid-life so it paints at ~75% strength.
// Only used by the cover scene; the shot never steps the world, so the frame is
// deterministic — the same seed always gives the same frame. `text` is only for
// KIND_TEXT particles (floating score numbers).
function placeParticle(world, kind, x, y, size, color, text) {
  const p = world.state.particles.find((q) => !q.active);
  if (!p) return;
  p.active = true;
  p.kind = kind;
  p.x = x;
  p.y = y;
  p.vx = 0;
  p.vy = 0;
  p.life = 0.25;
  p.maxLife = 1;
  p.size = size;
  p.color = color;
  p.gravity = 0;
  p.text = text ?? '';
}

function setScore(world, score, chain, lives, wave, timeLeft) {
  world.state.score = score;
  world.state.chain = chain;
  world.state.bestChain = chain;
  world.state.bestMultiplier = 8;
  world.state.lives = lives;
  world.state.wave = wave;
  world.state.elapsed = ROUND_SECONDS - timeLeft;
  world.state.timeLeft = timeLeft;
  world.state.caught = Math.floor(chain * 0.8);
  world.state.nearMisses = 6;
}

/**
 * Stage the named scene and return the screen to draw over it and the best score to show.
 * Names: cover, play, title, over; anything else is title.
 */
export function stageShot(name, world) {
  world.reset();
  const p = world.state.player;

  if (name === 'cover') {
    // The climax: wave 12, OLD MAW in phase 3 filling most of the frame, combo x8,
    // 7 seconds left, FINAL WAVE banner, 2 of 3 lives.
    setScore(world, 24850, 32, 2, WAVES, 7);
    world.state.banner = 'FINAL WAVE — OLD MAW';
    world.state.bannerT = 99;
    const boss = world.state.boss;
    boss.active = true;
    boss.phase = 3;
    boss.t = 7;
    boss.x = FIELD.width / 2;
    boss.y = 260;
    boss.radius = 132;
    for (let i = 0; i < 6; i += 1) {
      const tent = boss.tentacles[i];
      const spread = (Math.PI * 2) / 6;
      tent.angle = spread * i + 0.3;
      tent.length = 330;
      tent.sweep = i;
      tent.speed = 1;
      tent.tipX = boss.x + Math.cos(tent.angle) * tent.length;
      tent.tipY = boss.y + Math.sin(tent.angle) * tent.length * 0.8 + 40;
    }
    p.x = 640;
    p.y = 560;
    p.vx = 120;
    // The kraken sweep warning, live in the cover: the solid red band sits right
    // across the boat's height, so the cover shows the new danger zone too.
    boss.warnT = 1.3;
    boss.warnY = 560;
    boss.sweepT = 0;
    boss.sweepY = 0;
    // A rain of cargo around the boat, mines closing in from both sides — three
    // crate colours and both mine looks, spread across the field.
    placeCrate(world, 420, 300, KIND_BLUE);
    placeCrate(world, 560, 220, 0);
    placeCrate(world, 700, 180, KIND_GOLDEN);
    placeCrate(world, 820, 300, KIND_BLUE);
    placeCrate(world, 300, 430, 0);
    placeCrate(world, 940, 430, KIND_BLUE);
    placeCrate(world, 640, 120, 0);
    placeMine(world, 480, 420, 0);
    placeMine(world, 800, 420, 1);
    placeMine(world, 380, 180, 1);
    placeMine(world, 900, 180, 0);
    placeMine(world, 640, 330, 1);
    // Lower-half density, cover scene only (the real game's difficulty is
    // untouched): more cargo and mines raining through the bottom half, so the
    // water under the boss and around the boat reads as busy as the fight above.
    // Nothing overlaps the boat at (640, 560) or the CHAIN badge, bottom-left.
    placeCrate(world, 180, 520, 0);
    placeCrate(world, 340, 600, KIND_BLUE);
    placeCrate(world, 460, 500, 0);
    placeCrate(world, 520, 620, KIND_BLUE);
    placeCrate(world, 760, 600, KIND_GOLDEN);
    placeCrate(world, 880, 500, 0);
    placeCrate(world, 980, 580, KIND_BLUE);
    placeCrate(world, 1100, 640, 0);
    placeCrate(world, 240, 640, KIND_GOLDEN);
    placeCrate(world, 1040, 470, KIND_BLUE);
    placeMine(world, 300, 560, 1);
    placeMine(world, 560, 640, 0);
    placeMine(world, 760, 540, 1);
    placeMine(world, 980, 640, 0);
    placeMine(world, 1140, 580, 1);
    // Splashes bursting and wake rings trailing around the boat at (640, 560),
    // plus a few splashes where the low crates are about to hit the water.
    for (const [x, y, size, color] of [
      [560, 600, 6, '#19e3ff'], [575, 612, 4, '#bfefff'], [548, 618, 5, '#ffffff'],
      [720, 605, 6, '#19e3ff'], [735, 618, 4, '#bfefff'], [708, 622, 5, '#ffffff'],
      [480, 585, 5, '#19e3ff'], [800, 590, 5, '#19e3ff'], [640, 625, 6, '#bfefff'],
      [340, 640, 5, '#19e3ff'], [980, 620, 5, '#bfefff'], [1100, 680, 4, '#19e3ff'],
    ]) placeParticle(world, KIND_SPLASH, x, y, size, color);
    for (const [x, y, size] of [
      [580, 585, 9], [700, 590, 11], [540, 600, 7], [740, 595, 8],
      [620, 612, 10], [660, 615, 7], [500, 610, 6], [780, 608, 6],
    ]) placeParticle(world, KIND_WAKE, x, y, size, '#bfefff');
    // The boss takes a hit as the cover lands: a fireball bursting off its
    // flank — 28 orange, yellow and red sparks — plus a second burst where a
    // tentacle meets the body, and a shake, so the climax reads as a fight.
    const fireRng = seededRandom(11);
    const fireColors = ['#ff7a1a', '#ffc233', '#ff3b30', '#ff5b5b', '#ff9d00'];
    for (let i = 0; i < 28; i += 1) {
      const angle = fireRng() * Math.PI * 2;
      const dist = fireRng() * 90;
      placeParticle(world, KIND_SPARK, 510 + Math.cos(angle) * dist, 260 + Math.sin(angle) * dist * 0.8, 5 + fireRng() * 8, fireColors[i % fireColors.length]);
    }
    for (let i = 0; i < 10; i += 1) {
      const angle = fireRng() * Math.PI * 2;
      const dist = fireRng() * 60;
      placeParticle(world, KIND_SPARK, 900 + Math.cos(angle) * dist, 320 + Math.sin(angle) * dist * 0.8, 4 + fireRng() * 6, fireColors[(i + 2) % fireColors.length]);
    }
    world.state.shake = 0.3;
    return { screen: SCREEN_PLAY, best: 24850 };
  }

  if (name === 'play') {
    // Mid-game on wave 7, staged at the densest moment: a wave spawn with the chain
    // already at 32 (COMBO x8), the screen full of cargo — 16 crates + 8 mines +
    // splash/wake particles, 34 active objects, no empty stretch over 30% of the
    // screen. Five crates sit inside the 230px catch radius, so the magnet tethers
    // (render.js) visibly pull them toward GULL-7.
    setScore(world, 12480, 32, 3, 7, 41);
    world.state.banner = 'WAVE 7 — SPIRAL';
    world.state.bannerT = 99;
    p.x = 640;
    p.y = 560;
    p.vx = 120;
    // Crates inside the magnet radius first (centres within 230px of the boat).
    // Three colours on show here: plain brown, sapphire blue, gold.
    placeCrate(world, 520, 470, KIND_BLUE);
    placeCrate(world, 700, 460, 0);
    placeCrate(world, 620, 400, KIND_BLUE);
    placeCrate(world, 760, 600, KIND_GOLDEN);
    placeCrate(world, 470, 600, 0);
    // The rest of the rain, spread across the whole field so no quadrant is empty.
    placeCrate(world, 180, 140, KIND_BLUE);
    placeCrate(world, 330, 240, 0);
    placeCrate(world, 900, 150, KIND_GOLDEN);
    placeCrate(world, 1060, 260, KIND_BLUE);
    placeCrate(world, 120, 380, 0);
    placeCrate(world, 260, 520, KIND_BLUE);
    placeCrate(world, 880, 380, 0);
    placeCrate(world, 1040, 470, KIND_BLUE);
    placeCrate(world, 1140, 620, 0);
    placeCrate(world, 380, 300, KIND_GOLDEN);
    placeCrate(world, 980, 560, KIND_BLUE);
    placeMine(world, 260, 300, 0);
    placeMine(world, 840, 240, 1);
    placeMine(world, 1100, 380, 0);
    placeMine(world, 430, 420, 1);
    placeMine(world, 160, 600, 0);
    placeMine(world, 1020, 180, 1);
    placeMine(world, 640, 180, 0);
    placeMine(world, 1160, 480, 1);
    // Splashes and wake rings around the boat and where crates are about to land.
    for (const [x, y, size, color] of [
      [560, 600, 6, '#19e3ff'], [575, 612, 4, '#bfefff'], [548, 618, 5, '#ffffff'],
      [720, 605, 6, '#19e3ff'], [735, 618, 4, '#bfefff'], [708, 622, 5, '#ffffff'],
      [480, 585, 5, '#19e3ff'], [800, 590, 5, '#19e3ff'],
    ]) placeParticle(world, KIND_SPLASH, x, y, size, color);
    for (const [x, y, size] of [
      [580, 585, 9], [700, 590, 11], [540, 600, 7], [740, 595, 8],
    ]) placeParticle(world, KIND_WAKE, x, y, size, '#bfefff');
    // Floating score numbers where crates were just caught, up and clear of the
    // hull: the +100 / +400 feedback, mid-rise so it paints at full strength.
    placeParticle(world, KIND_TEXT, 560, 430, 26, '#ffc233', 'CRATE +400');
    placeParticle(world, KIND_TEXT, 700, 415, 24, '#ffffff', '+100');
    placeParticle(world, KIND_TEXT, 800, 545, 26, '#ffc233', 'GOLD +2000');
    return { screen: SCREEN_PLAY, best: 12480 };
  }

  if (name === 'over') {
    // Game over after the full run: final score big, best combo x8, wave 12 reached.
    // The skiff is gone — the frame is the wreck: a big debris burst around the
    // wreck point (640, 385), hull shards and smoke over a dark red wash, with a
    // few crates and mines still drifting at the edges so the sea is not empty.
    setScore(world, 24850, 32, 0, WAVES, 0);
    world.state.over = true;
    world.state.survived = false;
    world.state.wreckX = 640;
    world.state.wreckY = 385;
    p.x = 640;
    p.y = 560;
    const rng = seededRandom(7);
    const debrisColors = ['#ff8c1a', '#ffc233', '#ffffff', '#19e3ff', '#ff2e88', '#ff5b5b'];
    for (let i = 0; i < 64; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = 20 + rng() * 280;
      const x = 640 + Math.cos(angle) * dist;
      const y = 385 + Math.sin(angle) * dist * 0.75;
      placeParticle(world, KIND_SPLASH, x, y, 3 + rng() * 6, debrisColors[i % debrisColors.length]);
    }
    for (let i = 0; i < 10; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = 60 + rng() * 200;
      placeParticle(world, KIND_WAKE, 640 + Math.cos(angle) * dist, 385 + Math.sin(angle) * dist * 0.7, 6 + rng() * 8, '#bfefff');
    }
    // Small flames licking from the break in the hull.
    const flameColors = ['#ff7a1a', '#ffc233', '#ff3b30'];
    for (let i = 0; i < 12; i += 1) {
      const angle = rng() * Math.PI * 2;
      const dist = rng() * 42;
      placeParticle(world, KIND_SPARK, 640 + Math.cos(angle) * dist, 385 + Math.sin(angle) * dist * 0.6, 4 + rng() * 5, flameColors[i % flameColors.length]);
    }
    placeCrate(world, 150, 600, 0);
    placeCrate(world, 1120, 620, KIND_BLUE);
    placeCrate(world, 200, 180, KIND_GOLDEN);
    placeCrate(world, 1080, 200, 0);
    placeCrate(world, 1150, 500, KIND_BLUE);
    placeMine(world, 120, 300, 1);
    placeMine(world, 1160, 420, 0);
    placeMine(world, 90, 480, 0);
    return { screen: SCREEN_OVER, best: 19800 };
  }

  // Title: living waters behind the title — 5 seconds of falling cargo, then a
  // deliberately asymmetric scatter staged on top, so the crates never sit in a
  // symmetric row: varied heights, a golden crate off-centre, mines in the gaps.
  for (let i = 0; i < 5 * 60; i += 1) world.step(1 / 60, { x: 0, y: 0, byMouse: false }, true);
  placeCrate(world, 150, 120, KIND_BLUE);
  placeCrate(world, 420, 260, 0);
  placeCrate(world, 700, 90, KIND_BLUE);
  placeCrate(world, 980, 320, 0);
  placeCrate(world, 1150, 200, KIND_BLUE);
  placeCrate(world, 560, 420, 0);
  placeCrate(world, 860, 140, KIND_GOLDEN);
  placeMine(world, 300, 180, 1);
  placeMine(world, 1050, 420, 0);
  return { screen: SCREEN_TITLE, best: 19800 };
}
