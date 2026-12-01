// LANTERNFALL — main.js
// Wires everything together: canvas, input, audio, world, renderer and
// the frame loop. States: title → playing ⇄ waveclear → gameover, plus
// pause. `?shot=` paints one deterministic frame for screenshots and
// stops; `?seed=` seeds the run (default 20261201).

import { ARENA } from './config.js';
import { createWorld, startGame, updateWorld } from './world.js';
import { createRenderer } from './render.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '20261201') >>> 0;
const shotName = params.get('shot');

const canvas = document.getElementById('game');
canvas.width = ARENA.width;
canvas.height = ARENA.height;

const world = createWorld(seed);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

let paused = false;
let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (input.pressed('KeyM')) audio.toggleMute();
  if (input.pressed('KeyP') && world.state === 'playing') paused = !paused;

  if (world.state === 'title') {
    if (input.pressed('Enter') || input.pressed('Space') || input.mouse.down) {
      audio.unlock();
      startGame(world);
      audio.wave();
    }
  } else if (world.state === 'gameover') {
    if (input.pressed('KeyR') || input.pressed('Enter')) {
      audio.unlock();
      startGame(world);
      audio.wave();
    }
  }

  if (!paused) updateWorld(world, input, dt, audio);
  renderer.render(world, paused);
  input.endFrame();
  requestAnimationFrame(frame);
}

const isShot = applyShot(world, shotName);
if (isShot) {
  // One fixed frame, no loop: the screenshot is reproducible.
  renderer.render(world, false);
  document.title = `LANTERNFALL — shot ${shotName}`;
  window.__shotReady = true;
} else {
  document.title = 'LANTERNFALL — keep the last lantern lit';
  requestAnimationFrame(frame);
}
