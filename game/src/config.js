// LANTERNFALL — config.js
// Every tunable number of the game lives here: arena size, player feel,
// enemy kinds, wave escalation, scoring and pickups. Nothing else in the
// game hard-codes a number that belongs to game design.

export const ARENA = { width: 960, height: 600 };

export const PALETTE = {
  skyTop: '#0b1030',
  skyBottom: '#1b0f3a',
  nebulaA: 'rgba(124, 58, 237, 0.16)',
  nebulaB: 'rgba(14, 165, 233, 0.14)',
  nebulaC: 'rgba(244, 114, 182, 0.10)',
  star: '#e0e7ff',
  grid: 'rgba(148, 163, 184, 0.07)',
  lantern: '#fbbf24',
  lanternCore: '#fff7cc',
  bolt: '#fde68a',
  boltGlow: '#f59e0b',
  text: '#f8fafc',
  dimText: '#94a3b8',
  danger: '#fb7185',
  heal: '#34d399',
  ember: '#fbbf24',
  shard: '#67e8f9',
};

export const PLAYER = {
  radius: 16,
  speed: 300,          // px per second
  fireInterval: 0.16,  // seconds between bolts
  boltSpeed: 620,
  boltRadius: 5,
  maxLives: 5,
  startLives: 3,
  dashCooldown: 1.6,   // seconds
  dashSpeed: 820,
  dashTime: 0.14,
  invulnerableTime: 1.6, // seconds after a hit
};

export const ENEMIES = {
  wisp:    { radius: 15, speed: 62,  hp: 1, score: 50,  color: '#a78bfa', glow: '#7c3aed' },
  darter:  { radius: 12, speed: 150, hp: 1, score: 80,  color: '#f472b6', glow: '#db2777' },
  splitter:{ radius: 24, speed: 46,  hp: 3, score: 150, color: '#38bdf8', glow: '#0284c7' },
  mote:    { radius: 9,  speed: 120, hp: 1, score: 40,  color: '#7dd3fc', glow: '#0369a1' },
  brute:   { radius: 42, speed: 34,  hp: 14, score: 600, color: '#fb7185', glow: '#be123c' },
};

// Wave n spawns this many enemies, picked from the kinds unlocked so far.
// Spawn interval shrinks and speed grows as waves climb.
export function wavePlan(wave) {
  const count = 6 + wave * 3;
  const interval = Math.max(0.35, 1.15 - wave * 0.07);
  const speedScale = 1 + (wave - 1) * 0.06;
  const hpBonus = wave >= 6 ? 1 : 0;
  const kinds = ['wisp'];
  if (wave >= 2) kinds.push('darter');
  if (wave >= 3) kinds.push('splitter');
  if (wave >= 5) kinds.push('brute');
  return { count, interval, speedScale, hpBonus, kinds };
}

export const SCORING = {
  emberValue: 25,
  waveClearBonus: 200,
  comboStep: 5,        // kills per multiplier step
  comboMax: 8,
  comboWindow: 4.0,    // seconds to keep the combo alive between kills
};

export const PICKUPS = {
  emberChance: 0.45,   // chance an enemy drops an ember
  shardChance: 0.10,   // chance an enemy drops a star shard
  heartChance: 0.03,   // chance an enemy drops a heart
  magnetRadius: 130,
  lifetime: 9.0,
};

export const POWERUPS = {
  spread: { label: 'SPREAD SHOT', duration: 12 },
  rapid:  { label: 'RAPID FIRE',  duration: 10 },
  shield: { label: 'AEGIS SHIELD', duration: 14 },
};
