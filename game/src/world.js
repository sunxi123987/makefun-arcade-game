// LANTERNFALL — world.js
// The whole simulation: the lantern keeper, the shadow horde, bolts,
// pickups, particles, waves and scoring. No drawing here — render.js
// reads this state and paints it. Every number that matters comes from
// config.js; every random choice comes from the seeded rng.

import { ARENA, PLAYER, ENEMIES, SCORING, PICKUPS, POWERUPS, wavePlan } from './config.js';
import { makeRng, range, pick, chance } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    rng,
    time: 0,
    state: 'title', // title | playing | waveclear | gameover
    score: 0,
    embers: 0,
    lives: PLAYER.startLives,
    wave: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    kills: 0,
    shake: 0,
    flash: 0,
    banner: null,      // { text, sub, t }
    waveTimer: 0,
    spawnTimer: 0,
    spawnLeft: 0,
    spawnInterval: 1,
    speedScale: 1,
    hpBonus: 0,
    spawnKinds: ['wisp'],
    player: freshPlayer(),
    bolts: [],
    enemies: [],
    pickups: [],
    particles: [],
    popups: [],
    powerup: null,     // { kind, t }
    stats: { shotsFired: 0 },
  };
  return world;
}

function freshPlayer() {
  return {
    x: ARENA.width / 2, y: ARENA.height / 2 + 60,
    vx: 0, vy: 0, aim: -Math.PI / 2,
    fireTimer: 0, invuln: 0,
    dashTimer: 0, dashCooldown: 0, dashX: 0, dashY: 0,
    trail: [],
  };
}

export function startGame(world) {
  world.state = 'playing';
  world.score = 0;
  world.embers = 0;
  world.lives = PLAYER.startLives;
  world.wave = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.bestCombo = 0;
  world.kills = 0;
  world.bolts = [];
  world.enemies = [];
  world.pickups = [];
  world.particles = [];
  world.popups = [];
  world.powerup = null;
  world.player = freshPlayer();
  world.stats = { shotsFired: 0 };
  startWave(world, 1);
}

export function startWave(world, n) {
  const plan = wavePlan(n);
  world.wave = n;
  world.spawnLeft = plan.count;
  world.spawnInterval = plan.interval;
  world.speedScale = plan.speedScale;
  world.hpBonus = plan.hpBonus;
  world.spawnKinds = plan.kinds;
  world.spawnTimer = 0.6;
  world.waveTimer = 0;
  world.banner = { text: `WAVE ${n}`, sub: n === 1 ? 'the dark stirs — hold the light' : pick(world.rng, [
    'they come thicker now', 'hold the line, keeper', 'the gloom deepens', 'no rest for the lantern',
  ]), t: 0 };
}

function spawnEnemy(world, kind) {
  const def = ENEMIES[kind];
  const edge = Math.floor(world.rng() * 4);
  const m = 30;
  let x, y;
  if (edge === 0) { x = range(world.rng, m, ARENA.width - m); y = -m; }
  else if (edge === 1) { x = range(world.rng, m, ARENA.width - m); y = ARENA.height + m; }
  else if (edge === 2) { x = -m; y = range(world.rng, m, ARENA.height - m); }
  else { x = ARENA.width + m; y = range(world.rng, m, ARENA.height - m); }
  const speed = def.speed * world.speedScale * range(world.rng, 0.9, 1.15);
  world.enemies.push({
    kind, x, y, vx: 0, vy: 0,
    radius: def.radius, hp: def.hp + world.hpBonus, maxHp: def.hp + world.hpBonus,
    speed, score: def.score, color: def.color, glow: def.glow,
    wobble: range(world.rng, 0, Math.PI * 2),
    wobbleSpeed: range(world.rng, 1.5, 3.5),
    hitFlash: 0,
  });
}

function burst(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: range(world.rng, 0.3, 0.7), maxLife: 0.7,
      size: range(world.rng, 2, 5), color,
    });
  }
}

function popup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
}

function dropPickup(world, x, y) {
  const r = world.rng();
  if (r < PICKUPS.heartChance) world.pickups.push({ kind: 'heart', x, y, vx: 0, vy: 0, life: PICKUPS.lifetime });
  else if (r < PICKUPS.heartChance + PICKUPS.shardChance) world.pickups.push({ kind: 'shard', x, y, vx: 0, vy: 0, life: PICKUPS.lifetime });
  else if (r < PICKUPS.heartChance + PICKUPS.shardChance + PICKUPS.emberChance) world.pickups.push({ kind: 'ember', x, y, vx: 0, vy: 0, life: PICKUPS.lifetime });
}

function addScore(world, base, x, y) {
  const mult = 1 + Math.floor(world.combo / SCORING.comboStep);
  const capped = Math.min(mult, SCORING.comboMax);
  const gained = base * capped;
  world.score += gained;
  popup(world, x, y, `+${gained}`, capped > 1 ? '#fbbf24' : '#e2e8f0');
}

function registerKill(world, enemy) {
  world.kills += 1;
  world.combo += 1;
  world.comboTimer = SCORING.comboWindow;
  if (world.combo > world.bestCombo) world.bestCombo = world.combo;
  addScore(world, enemy.score, enemy.x, enemy.y);
  burst(world, enemy.x, enemy.y, enemy.color, enemy.kind === 'brute' ? 26 : 12, 220);
  if (enemy.kind === 'splitter') {
    for (let i = 0; i < 3; i++) {
      const def = ENEMIES.mote;
      const a = (i / 3) * Math.PI * 2 + world.rng();
      world.enemies.push({
        kind: 'mote', x: enemy.x + Math.cos(a) * 20, y: enemy.y + Math.sin(a) * 20,
        vx: Math.cos(a) * 140, vy: Math.sin(a) * 140,
        radius: def.radius, hp: 1, maxHp: 1,
        speed: def.speed * world.speedScale, score: def.score,
        color: def.color, glow: def.glow,
        wobble: world.rng() * Math.PI * 2, wobbleSpeed: 3, hitFlash: 0,
      });
    }
  }
  if (enemy.kind === 'brute') {
    world.pickups.push({ kind: 'heart', x: enemy.x, y: enemy.y, vx: 0, vy: 0, life: PICKUPS.lifetime });
    world.shake = Math.max(world.shake, 10);
  }
  dropPickup(world, enemy.x, enemy.y);
}

function fireBolt(world, audio) {
  const p = world.player;
  const spread = world.powerup && world.powerup.kind === 'spread';
  const angles = spread ? [-0.22, 0, 0.22] : [0];
  for (const off of angles) {
    const a = p.aim + off;
    world.bolts.push({
      x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22,
      vx: Math.cos(a) * PLAYER.boltSpeed, vy: Math.sin(a) * PLAYER.boltSpeed,
      radius: PLAYER.boltRadius, life: 1.1,
    });
  }
  world.stats.shotsFired += 1;
  if (audio) audio.shoot();
}

function hurtPlayer(world, audio) {
  const p = world.player;
  if (p.invuln > 0) return;
  if (world.powerup && world.powerup.kind === 'shield') {
    world.powerup = null;
    p.invuln = 1.2;
    burst(world, p.x, p.y, '#67e8f9', 18, 260);
    popup(world, p.x, p.y - 30, 'SHIELD HELD', '#67e8f9');
    if (audio) audio.hit();
    return;
  }
  world.lives -= 1;
  world.combo = 0;
  world.comboTimer = 0;
  world.flash = 0.5;
  world.shake = 12;
  p.invuln = PLAYER.invulnerableTime;
  burst(world, p.x, p.y, '#fb7185', 22, 300);
  if (audio) audio.hurt();
  if (world.lives <= 0) {
    world.state = 'gameover';
    burst(world, p.x, p.y, '#fbbf24', 40, 340);
    if (audio) audio.gameOver();
  }
}

export function updateWorld(world, input, dt, audio) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt * 1.4);
  if (world.banner) {
    world.banner.t += dt;
    if (world.banner.t > 2.4) world.banner = null;
  }
  for (const pt of world.particles) {
    pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= (1 - dt * 2); pt.vy *= (1 - dt * 2);
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pp of world.popups) { pp.y -= 34 * dt; pp.life -= dt; }
  world.popups = world.popups.filter((pp) => pp.life > 0);

  if (world.state === 'title') {
    // Idle drift behind the title: a few wisps wander so the screen lives.
    if (world.enemies.length < 7 && world.rng() < dt * 2) {
      spawnEnemy(world, 'wisp');
      const e = world.enemies[world.enemies.length - 1];
      e.x = range(world.rng, 60, ARENA.width - 60);
      e.y = range(world.rng, 60, ARENA.height - 60);
    }
    driftEnemies(world, dt);
    return;
  }
  if (world.state === 'gameover') {
    driftEnemies(world, dt);
    return;
  }
  if (world.state === 'waveclear') {
    world.waveTimer += dt;
    updatePickups(world, dt, audio);
    if (world.waveTimer > 2.2) {
      world.state = 'playing';
      startWave(world, world.wave + 1);
      if (audio) audio.wave();
    }
    return;
  }

  // ---- playing ----
  const p = world.player;
  world.waveTimer += dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  if (world.powerup) {
    world.powerup.t -= dt;
    if (world.powerup.t <= 0) world.powerup = null;
  }

  // Spawning
  if (world.spawnLeft > 0) {
    world.spawnTimer -= dt;
    if (world.spawnTimer <= 0) {
      world.spawnTimer = world.spawnInterval;
      world.spawnLeft -= 1;
      const kind = world.wave >= 5 && world.spawnLeft === 0 && world.wave % 5 === 0
        ? 'brute'
        : pick(world.rng, world.spawnKinds.filter((k) => k !== 'brute'));
      spawnEnemy(world, kind);
      if (world.wave % 5 === 0 && world.spawnLeft === Math.floor(wavePlan(world.wave).count / 2)) {
        spawnEnemy(world, 'brute');
      }
    }
  } else if (world.enemies.length === 0) {
    world.state = 'waveclear';
    world.waveTimer = 0;
    const bonus = SCORING.waveClearBonus * world.wave;
    world.score += bonus;
    world.banner = { text: `WAVE ${world.wave} CLEARED`, sub: `bonus +${bonus}  ·  next wave incoming`, t: 0 };
    if (audio) audio.wave();
  }

  // Player movement + dash
  const ax = input.axis();
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  if (input.dashPressed() && p.dashCooldown <= 0 && (ax.x !== 0 || ax.y !== 0)) {
    p.dashTimer = PLAYER.dashTime;
    p.dashCooldown = PLAYER.dashCooldown;
    p.dashX = ax.x; p.dashY = ax.y;
    burst(world, p.x, p.y, '#fbbf24', 8, 160);
  }
  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.x += p.dashX * PLAYER.dashSpeed * dt;
    p.y += p.dashY * PLAYER.dashSpeed * dt;
  } else {
    p.x += ax.x * PLAYER.speed * dt;
    p.y += ax.y * PLAYER.speed * dt;
  }
  p.x = Math.max(20, Math.min(ARENA.width - 20, p.x));
  p.y = Math.max(20, Math.min(ARENA.height - 20, p.y));
  p.aim = Math.atan2(input.mouse.y - p.y, input.mouse.x - p.x);
  p.invuln = Math.max(0, p.invuln - dt);
  p.trail.unshift({ x: p.x, y: p.y, life: 0.25 });
  if (p.trail.length > 14) p.trail.pop();
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);

  // Firing
  p.fireTimer -= dt;
  const interval = world.powerup && world.powerup.kind === 'rapid' ? PLAYER.fireInterval * 0.55 : PLAYER.fireInterval;
  if (input.firing() && p.fireTimer <= 0) {
    p.fireTimer = interval;
    fireBolt(world, audio);
  }

  // Bolts
  for (const b of world.bolts) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
  }
  world.bolts = world.bolts.filter((b) => b.life > 0 && b.x > -20 && b.x < ARENA.width + 20 && b.y > -20 && b.y < ARENA.height + 20);

  // Enemies chase / wobble
  for (const e of world.enemies) {
    e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
    e.wobble += e.wobbleSpeed * dt;
    const dx = p.x - e.x, dy = p.y - e.y;
    const d = Math.hypot(dx, dy) || 1;
    let mx = dx / d, my = dy / d;
    if (e.kind === 'darter') {
      const perp = Math.sin(e.wobble * 2.2) * 0.9;
      const px = -my * perp, py = mx * perp;
      mx += px; my += py;
      const l = Math.hypot(mx, my) || 1;
      mx /= l; my /= l;
    }
    if (e.kind === 'mote' && (e.vx !== 0 || e.vy !== 0)) {
      e.x += e.vx * dt; e.y += e.vy * dt;
      e.vx *= (1 - dt * 1.5); e.vy *= (1 - dt * 1.5);
    } else {
      e.x += mx * e.speed * dt;
      e.y += my * e.speed * dt;
    }
  }

  // Bolt hits
  for (const b of world.bolts) {
    for (const e of world.enemies) {
      const dx = b.x - e.x, dy = b.y - e.y;
      const rr = b.radius + e.radius;
      if (dx * dx + dy * dy < rr * rr) {
        b.life = 0;
        e.hp -= 1;
        e.hitFlash = 1;
        burst(world, b.x, b.y, '#fde68a', 4, 140);
        if (e.hp <= 0) {
          e.dead = true;
          registerKill(world, e);
          if (audio) audio.kill();
        } else if (audio) audio.hit();
        break;
      }
    }
  }
  world.bolts = world.bolts.filter((b) => b.life > 0);
  world.enemies = world.enemies.filter((e) => !e.dead);

  // Enemy touches player
  for (const e of world.enemies) {
    const dx = p.x - e.x, dy = p.y - e.y;
    const rr = PLAYER.radius + e.radius - 4;
    if (dx * dx + dy * dy < rr * rr) {
      e.dead = true;
      registerKill(world, e);
      hurtPlayer(world, audio);
    }
  }
  world.enemies = world.enemies.filter((e) => !e.dead);

  updatePickups(world, dt, audio);
}

function driftEnemies(world, dt) {
  const cx = ARENA.width / 2, cy = ARENA.height / 2;
  for (const e of world.enemies) {
    e.wobble += e.wobbleSpeed * dt;
    e.x += Math.cos(e.wobble) * 14 * dt;
    e.y += Math.sin(e.wobble * 1.3) * 14 * dt;
    const dx = cx - e.x, dy = cy - e.y;
    e.x += dx * 0.02 * dt; e.y += dy * 0.02 * dt;
  }
}

function updatePickups(world, dt, audio) {
  const p = world.player;
  for (const pk of world.pickups) {
    pk.life -= dt;
    const dx = p.x - pk.x, dy = p.y - pk.y;
    const d = Math.hypot(dx, dy) || 1;
    if (world.state === 'playing' && d < PICKUPS.magnetRadius) {
      pk.x += (dx / d) * 260 * dt;
      pk.y += (dy / d) * 260 * dt;
    }
    if (world.state === 'playing' && d < PLAYER.radius + 16) {
      pk.taken = true;
      if (pk.kind === 'ember') {
        world.embers += 1;
        world.score += SCORING.emberValue;
        popup(world, pk.x, pk.y, `+${SCORING.emberValue}`, '#fbbf24');
        if (audio) audio.ember();
      } else if (pk.kind === 'heart') {
        world.lives = Math.min(PLAYER.maxLives, world.lives + 1);
        popup(world, pk.x, pk.y, '+1 LIFE', '#34d399');
        if (audio) audio.powerup();
      } else if (pk.kind === 'shard') {
        const kinds = Object.keys(POWERUPS);
        const kind = kinds[Math.floor(world.rng() * kinds.length)];
        world.powerup = { kind, t: POWERUPS[kind].duration };
        popup(world, pk.x, pk.y, POWERUPS[kind].label, '#67e8f9');
        if (audio) audio.powerup();
      }
    }
  }
  world.pickups = world.pickups.filter((pk) => !pk.taken && pk.life > 0);
}
