// LANTERNFALL — render.js
// Every pixel of the game is painted here from the world state: the night
// sky, the lantern keeper, the shadow horde, the HUD (score on top, lives
// in a corner, wave and embers opposite, combo under the score) and the
// title / wave-clear / game-over screens. Nothing here changes the world.

import { ARENA, PALETTE, PLAYER, POWERUPS } from './config.js';

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = [];
  {
    let s = 1234567;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 130; i++) {
      stars.push({ x: rnd() * ARENA.width, y: rnd() * ARENA.height, r: 0.5 + rnd() * 1.6, tw: rnd() * Math.PI * 2 });
    }
  }

  function drawBackground(world) {
    const g = ctx.createLinearGradient(0, 0, 0, ARENA.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);

    // Slow nebula blobs.
    blob(200 + Math.sin(world.time * 0.07) * 30, 150, 260, PALETTE.nebulaA);
    blob(760 + Math.cos(world.time * 0.05) * 30, 420, 300, PALETTE.nebulaB);
    blob(520, 90, 200, PALETTE.nebulaC);

    // Twinkling stars.
    for (const st of stars) {
      const a = 0.35 + 0.45 * Math.abs(Math.sin(world.time * 1.4 + st.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Faint grid, for depth.
    ctx.strokeStyle = PALETTE.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 60; x < ARENA.width; x += 60) { ctx.moveTo(x, 0); ctx.lineTo(x, ARENA.height); }
    for (let y = 60; y < ARENA.height; y += 60) { ctx.moveTo(0, y); ctx.lineTo(ARENA.width, y); }
    ctx.stroke();

    // Arena border glow.
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.25)';
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, ARENA.width - 8, ARENA.height - 8);
  }

  function blob(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  function drawFlame(x, y, r, lit, t) {
    ctx.save();
    ctx.translate(x, y);
    if (lit) {
      ctx.shadowColor = PALETTE.lantern;
      ctx.shadowBlur = 14;
    }
    ctx.fillStyle = lit ? PALETTE.lantern : 'rgba(100, 116, 139, 0.5)';
    ctx.beginPath();
    const wob = lit ? Math.sin(t * 9 + x) * 0.12 : 0;
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * (0.9 + wob), -r * 0.2, r * 0.55, r * 0.8, 0, r * 0.9);
    ctx.bezierCurveTo(-r * 0.55, r * 0.8, -r * (0.9 + wob), -r * 0.2, 0, -r);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(world) {
    const p = world.player;
    if (world.state === 'gameover' || world.state === 'title') return;
    // Trail.
    for (const t of p.trail) {
      ctx.globalAlpha = (t.life / 0.25) * 0.25;
      ctx.fillStyle = PALETTE.lantern;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    const blink = p.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
    if (blink) return;

    // Shield ring.
    if (world.powerup && world.powerup.kind === 'shield') {
      ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 30 + Math.sin(world.time * 5) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Lantern glow.
    ctx.save();
    ctx.shadowColor = PALETTE.lantern;
    ctx.shadowBlur = 26;
    ctx.fillStyle = '#92400e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Brass rim.
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
    ctx.stroke();
    // Flame core.
    drawFlame(p.x, p.y - 2, 9, true, world.time);
    // Aim tick.
    ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(p.aim) * 20, p.y + Math.sin(p.aim) * 20);
    ctx.lineTo(p.x + Math.cos(p.aim) * 27, p.y + Math.sin(p.aim) * 27);
    ctx.stroke();
    // Dash cooldown pip.
    if (p.dashCooldown > 0) {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.7)';
      ctx.font = '11px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('dash…', p.x, p.y + 32);
    }
  }

  function drawEnemy(world, e) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.glow;
    ctx.shadowBlur = 16;
    const flash = e.hitFlash > 0;
    ctx.fillStyle = flash ? '#ffffff' : e.color;
    if (e.kind === 'wisp') {
      // Round wisp with two eyes.
      ctx.beginPath();
      ctx.arc(0, 0, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-5, -3, 2.6, 0, Math.PI * 2);
      ctx.arc(5, -3, 2.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'darter') {
      // Sharp diamond.
      ctx.rotate(Math.atan2(Math.sin(e.wobble), 1) * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 4);
      ctx.lineTo(e.radius, 0);
      ctx.lineTo(0, e.radius + 4);
      ctx.lineTo(-e.radius, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.kind === 'splitter' || e.kind === 'mote') {
      // Hex shard.
      ctx.rotate(e.wobble * 0.3);
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * e.radius, py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    } else if (e.kind === 'brute') {
      // Big gloom brute: spiked ring + angry eyes.
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + e.wobble * 0.2;
        const r = i % 2 === 0 ? e.radius + 8 : e.radius - 2;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(-13, -6, 4, 0, Math.PI * 2);
      ctx.arc(13, -6, 4, 0, Math.PI * 2);
      ctx.fill();
      // HP bar.
      ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
      ctx.fillRect(-28, -e.radius - 16, 56, 6);
      ctx.fillStyle = PALETTE.danger;
      ctx.fillRect(-28, -e.radius - 16, 56 * (e.hp / e.maxHp), 6);
    }
    ctx.restore();
  }

  function drawBolt(b) {
    ctx.save();
    ctx.shadowColor = PALETTE.boltGlow;
    ctx.shadowBlur = 12;
    ctx.fillStyle = PALETTE.bolt;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fffbeb';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPickup(world, pk) {
    const bob = Math.sin(world.time * 4 + pk.x) * 3;
    const blink = pk.life < 2 && Math.floor(world.time * 8) % 2 === 0;
    if (blink) return;
    ctx.save();
    ctx.translate(pk.x, pk.y + bob);
    if (pk.kind === 'ember') {
      ctx.shadowColor = PALETTE.ember;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.ember;
      ctx.beginPath();
      ctx.moveTo(0, -9); ctx.lineTo(7, 0); ctx.lineTo(0, 9); ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
    } else if (pk.kind === 'heart') {
      ctx.shadowColor = PALETTE.heal;
      ctx.shadowBlur = 12;
      ctx.fillStyle = PALETTE.heal;
      ctx.beginPath();
      ctx.moveTo(0, 8);
      ctx.bezierCurveTo(-11, -1, -8, -9, 0, -4);
      ctx.bezierCurveTo(8, -9, 11, -1, 0, 8);
      ctx.fill();
    } else {
      // Star shard.
      ctx.shadowColor = PALETTE.shard;
      ctx.shadowBlur = 14;
      ctx.fillStyle = PALETTE.shard;
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? 11 : 4.5;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHud(world) {
    ctx.textBaseline = 'alphabetic';
    // Score, top centre.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
    ctx.shadowBlur = 12;
    ctx.fillText(String(world.score).padStart(6, '0'), ARENA.width / 2, 40);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('S C O R E', ARENA.width / 2, 58);

    // Combo under the score.
    if (world.combo >= SCORING_COMBO_SHOW) {
      const mult = 1 + Math.floor(world.combo / 5);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '700 17px system-ui, sans-serif';
      ctx.fillText(`COMBO x${Math.min(mult, 8)}  ·  ${world.combo} HITS`, ARENA.width / 2, 82);
      // Combo timer bar.
      ctx.fillStyle = 'rgba(251, 191, 36, 0.3)';
      ctx.fillRect(ARENA.width / 2 - 50, 90, 100, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ARENA.width / 2 - 50, 90, 100 * Math.max(0, world.comboTimer / 4), 4);
    }

    // Lives, top left corner.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillText('L I V E S', 18, 24);
    for (let i = 0; i < PLAYER.maxLives; i++) {
      drawFlame(30 + i * 26, 44, 9, i < world.lives, world.time);
    }

    // Wave + embers, top right corner.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '700 24px system-ui, sans-serif';
    ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, ARENA.width - 18, 36);
    ctx.fillStyle = PALETTE.ember;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText(`◆ ${world.embers} embers`, ARENA.width - 18, 60);

    // Active power-up, bottom left.
    if (world.powerup) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#67e8f9';
      ctx.font = '700 14px system-ui, sans-serif';
      ctx.fillText(`${POWERUPS[world.powerup.kind].label}  ${Math.ceil(world.powerup.t)}s`, 18, ARENA.height - 16);
    }
    // Controls hint, bottom right.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('WASD move · mouse aim · hold click fire · SHIFT dash · P pause', ARENA.width - 18, ARENA.height - 16);
  }

  const SCORING_COMBO_SHOW = 5;

  function drawBanner(world) {
    const b = world.banner;
    if (!b) return;
    const a = b.t < 0.25 ? b.t / 0.25 : b.t > 2.0 ? Math.max(0, (2.4 - b.t) / 0.4) : 1;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 44px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.8)';
    ctx.shadowBlur = 22;
    ctx.fillText(b.text, ARENA.width / 2, ARENA.height / 2 - 60);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 17px system-ui, sans-serif';
    ctx.fillText(b.sub, ARENA.width / 2, ARENA.height / 2 - 28);
    ctx.restore();
  }

  function drawTitle(world) {
    ctx.fillStyle = 'rgba(5, 8, 25, 0.55)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.9)';
    ctx.shadowBlur = 30;
    ctx.fillText('LANTERNFALL', ARENA.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText('Keep the last lantern lit. The dark is coming for it.', ARENA.width / 2, 228);
    // Big lantern emblem.
    drawFlame(ARENA.width / 2, 300, 34, true, world.time);
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(ARENA.width / 2, 300, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '15px system-ui, sans-serif';
    ctx.fillText('WASD / arrows — move      mouse — aim      hold click — fire      SHIFT — dash', ARENA.width / 2, 392);
    ctx.fillText('Chain kills to raise your combo. Grab embers, shards and hearts.', ARENA.width / 2, 416);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO BEGIN', ARENA.width / 2, 470);
    ctx.globalAlpha = 1;
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('an original arcade game · no files leave this page · sound on for the full glow', ARENA.width / 2, 540);
  }

  function drawGameOver(world) {
    ctx.fillStyle = 'rgba(5, 8, 25, 0.72)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = '800 52px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(251, 113, 133, 0.8)';
    ctx.shadowBlur = 24;
    ctx.fillText('THE LIGHT GOES OUT', ARENA.width / 2, 160);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.dimText;
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', ARENA.width / 2, 218);
    ctx.fillStyle = '#fbbf24';
    ctx.font = '800 64px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(251, 191, 36, 0.7)';
    ctx.shadowBlur = 20;
    ctx.fillText(String(world.score), ARENA.width / 2, 288);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.text;
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`reached WAVE ${world.wave}  ·  ${world.kills} shadows banished  ·  best combo x${Math.min(1 + Math.floor(world.bestCombo / 5), 8)}`, ARENA.width / 2, 336);
    ctx.fillText(`${world.embers} embers gathered`, ARENA.width / 2, 366);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#fde68a';
    ctx.font = '700 21px system-ui, sans-serif';
    ctx.fillText('PRESS R TO LIGHT THE LANTERN AGAIN', ARENA.width / 2, 440);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(5, 8, 25, 0.6)';
    ctx.fillRect(0, 0, ARENA.width, ARENA.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = '800 40px system-ui, sans-serif';
    ctx.fillText('PAUSED', ARENA.width / 2, ARENA.height / 2);
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.dimText;
    ctx.fillText('press P to resume', ARENA.width / 2, ARENA.height / 2 + 32);
  }

  return {
    render(world, paused) {
      ctx.save();
      if (world.shake > 0) {
        ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
      }
      drawBackground(world);
      for (const pk of world.pickups) drawPickup(world, pk);
      for (const e of world.enemies) drawEnemy(world, e);
      for (const b of world.bolts) drawBolt(b);
      // Particles.
      for (const pt of world.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      drawPlayer(world);
      // Score popups.
      ctx.textAlign = 'center';
      for (const pp of world.popups) {
        ctx.globalAlpha = Math.max(0, pp.life / pp.maxLife);
        ctx.fillStyle = pp.color;
        ctx.font = '700 15px system-ui, sans-serif';
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;
      if (world.state !== 'title') drawHud(world);
      drawBanner(world);
      if (world.state === 'title') drawTitle(world);
      if (world.state === 'gameover') drawGameOver(world);
      if (paused) drawPaused();
      ctx.restore();
      // Hurt flash vignette.
      if (world.flash > 0) {
        ctx.fillStyle = `rgba(251, 113, 133, ${world.flash * 0.35})`;
        ctx.fillRect(0, 0, ARENA.width, ARENA.height);
      }
    },
  };
}
