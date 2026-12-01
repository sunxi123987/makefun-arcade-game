// LANTERNFALL — shots.js
// Deterministic screenshot scenes. `?shot=start|play|late|end&seed=N`
// builds one fixed moment of the real game — the same world, the same
// renderer, the same code the player plays — then paints exactly one
// frame and stops, so the screenshot is reproducible. No gameplay code
// is special-cased here: these are ordinary world states, assembled
// with the world's own helpers through a small public hook.

import { ARENA, ENEMIES } from './config.js';
import { startGame } from './world.js';

function placeEnemy(world, kind, x, y, hp) {
  const def = ENEMIES[kind];
  world.enemies.push({
    kind, x, y, vx: 0, vy: 0,
    radius: def.radius, hp: hp ?? def.hp, maxHp: hp ?? def.hp,
    speed: def.speed, score: def.score, color: def.color, glow: def.glow,
    wobble: world.rng() * Math.PI * 2, wobbleSpeed: 2, hitFlash: 0,
  });
}

function placeBolt(world, x, y, angle, speed) {
  world.bolts.push({
    x, y,
    vx: Math.cos(angle) * (speed || 620), vy: Math.sin(angle) * (speed || 620),
    radius: 5, life: 1.1,
  });
}

function placeBurst(world, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = 60 + world.rng() * 180;
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: 0.4 + world.rng() * 0.3, maxLife: 0.7,
      size: 2 + world.rng() * 3, color,
    });
  }
}

// Build the requested scene into `world` and return true when the caller
// should paint one frame and stop (a screenshot), false for live play.
export function applyShot(world, name) {
  if (!name) return false;
  const p = world.player;
  if (name === 'start') {
    world.state = 'title';
    world.time = 3.2;
    // Wisps drift at the sides so the title text stays clear.
    const sideSpots = [90, 170, 250, 700, 790, 870, 130, 830];
    for (let i = 0; i < sideSpots.length; i++) {
      placeEnemy(world, i % 2 === 0 ? 'wisp' : 'darter',
        sideSpots[i], 300 + world.rng() * 200);
    }
    return true;
  }
  if (name === 'play' || name === 'late') {
    startGame(world);
    world.state = 'playing';
    world.time = name === 'play' ? 24.5 : 61.0;
    world.wave = name === 'play' ? 3 : 7;
    world.score = name === 'play' ? 1250 : 8420;
    world.embers = name === 'play' ? 14 : 47;
    world.lives = name === 'play' ? 3 : 2;
    world.combo = name === 'play' ? 12 : 31;
    world.comboTimer = 3.1;
    world.bestCombo = world.combo;
    world.kills = name === 'play' ? 38 : 122;
    p.x = 400; p.y = 330;
    p.aim = -0.5;
    p.trail = [];
    for (let i = 0; i < 10; i++) {
      p.trail.unshift({ x: p.x - i * 5, y: p.y + i * 2, life: 0.2 - i * 0.012 });
    }
    const spots = [
      ['wisp', 620, 180], ['wisp', 700, 260], ['darter', 760, 140],
      ['darter', 560, 420], ['wisp', 250, 150], ['splitter', 680, 380],
      ['wisp', 180, 420], ['darter', 830, 320], ['mote', 520, 120],
      ['wisp', 320, 500],
    ];
    for (const [kind, x, y] of spots) placeEnemy(world, kind, x, y);
    if (name === 'late') {
      placeEnemy(world, 'brute', 730, 250, 9);
      placeEnemy(world, 'splitter', 200, 220);
      placeEnemy(world, 'darter', 880, 470);
      world.powerup = { kind: 'spread', t: 8 };
      world.pickups.push({ kind: 'shard', x: 300, y: 180, vx: 0, vy: 0, life: 8 });
      world.pickups.push({ kind: 'ember', x: 480, y: 480, vx: 0, vy: 0, life: 8 });
      placeBurst(world, 700, 260, '#a78bfa', 14);
      placeBurst(world, 620, 180, '#f472b6', 10);
    } else {
      world.pickups.push({ kind: 'ember', x: 470, y: 250, vx: 0, vy: 0, life: 8 });
      world.pickups.push({ kind: 'ember', x: 540, y: 430, vx: 0, vy: 0, life: 8 });
      placeBurst(world, 620, 180, '#a78bfa', 8);
    }
    placeBolt(world, 430, 315, -0.5, 620);
    placeBolt(world, 470, 300, -0.42, 620);
    placeBolt(world, 510, 285, -0.34, 620);
    world.popups.push({ x: 640, y: 150, text: '+150', color: '#fbbf24', life: 0.7, maxLife: 0.9 });
    world.banner = null;
    return true;
  }
  if (name === 'end') {
    startGame(world);
    world.state = 'gameover';
    world.time = 96.0;
    world.score = 12750;
    world.wave = 9;
    world.kills = 214;
    world.embers = 63;
    world.bestCombo = 39;
    world.lives = 0;
    p.x = ARENA.width / 2; p.y = ARENA.height / 2;
    placeBurst(world, p.x, p.y, '#fbbf24', 26);
    placeBurst(world, p.x - 60, p.y + 40, '#fb7185', 12);
    for (let i = 0; i < 5; i++) {
      placeEnemy(world, 'wisp', 150 + i * 160, 480 + (i % 2) * 30);
    }
    return true;
  }
  return false;
}
