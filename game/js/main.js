'use strict';
/**
 * NEON BREAKOUT — bootstrap: canvas, input, the frame loop, and the staged
 * screenshot mode (`?shot=1..4`, see scenes.js) used to render the entry's
 * four submission stills deterministically.
 */
import { Game } from './engine.js';
import { Synth } from './audio.js';
import { drawWorld } from './render.js';
import { drawUI } from './ui.js';
import { stageScene } from './scenes.js';
import { W, H } from './config.js';

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const audio = new Synth();
const game = new Game(audio);

const shot = parseInt(new URLSearchParams(location.search).get('shot') || '0', 10);

if (shot >= 1 && shot <= 4) {
  // ---- Screenshot mode: one staged frame, drawn identically forever. ----
  document.body.classList.add('shot');
  stageScene(game, shot);
  const frame = () => {
    drawWorld(ctx, game);
    drawUI(ctx, game, audio);
    requestAnimationFrame(frame);
  };
  frame();
} else {
  // ---- Live game ----------------------------------------------------------
  const toGameX = clientX => {
    const r = cv.getBoundingClientRect();
    return (clientX - r.left) * (W / r.width);
  };
  cv.addEventListener('mousemove', e => { game.pointerX = toGameX(e.clientX); });
  cv.addEventListener('mousedown', () => { audio.unlock(); game.launch(); });
  cv.addEventListener('touchstart', () => { audio.unlock(); game.launch(); }, { passive: true });
  cv.addEventListener('touchmove', e => {
    game.pointerX = toGameX(e.touches[0].clientX);
    e.preventDefault();
  }, { passive: false });

  addEventListener('keydown', e => {
    game.keys[e.key] = true;
    if (e.key === ' ') { e.preventDefault(); audio.unlock(); game.launch(); }
    if (e.key === 'Enter') { audio.unlock(); game.launch(); }
    if (e.key.toLowerCase() === 'p') game.togglePause();
    if (e.key.toLowerCase() === 'm') audio.toggleMute();
  });
  addEventListener('keyup', e => { game.keys[e.key] = false; });

  /** Particles/floaters keep living behind the game-over and win cards. */
  function fxOnly(dt) {
    const f = Math.min(dt * 60, 3);
    for (const p of game.particles) { p.x += p.dx * f; p.y += p.dy * f; p.dy += 0.05 * f; p.life -= f; }
    game.particles = game.particles.filter(p => p.life > 0);
    for (const fl of game.floaters) { fl.y -= 0.7 * f; fl.life -= f; }
    game.floaters = game.floaters.filter(fl => fl.life > 0);
  }

  let last = performance.now();
  const loop = ts => {
    const dt = Math.min(0.05, (ts - last) / 1000);
    last = ts;
    if (game.state === 'playing') game.step(dt);
    else {
      if (game.state !== 'paused') { game.time += dt; fxOnly(dt); }
    }
    drawWorld(ctx, game);
    drawUI(ctx, game, audio);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
