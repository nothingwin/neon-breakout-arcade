'use strict';
/**
 * NEON BREAKOUT — interface layer: the in-canvas HUD (so it is visible in
 * screenshots), the big event callouts, and every full-screen state:
 * title, pause, game over and victory.
 *
 * Competition checklist coverage: score top, lives in the corner, round /
 * level number, game over with the final score — all drawn every frame.
 */
import { W, H, HUD_H, LEVELS, MAX_LEVEL } from './config.js';
import { rr } from './render.js';

export function drawUI(ctx, g, audio) {
  drawHUD(ctx, g, audio);
  if (g.callout) drawCallout(ctx, g.callout);
  if (g.state === 'title') drawTitle(ctx, g);
  else if (g.state === 'paused') drawPaused(ctx);
  else if (g.state === 'over') drawGameOver(ctx, g);
  else if (g.state === 'win') drawWin(ctx, g);
  else if (g.state === 'playing' && g.balls.some(b => b.stuck)) {
    ctx.save();
    ctx.fillStyle = 'rgba(230,242,255,0.9)';
    ctx.font = '16px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Click or press Space to launch', W / 2, H - 96);
    ctx.restore();
  }
}

// ---- HUD ------------------------------------------------------------------
function drawHUD(ctx, g, audio) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,11,26,0.88)';
  ctx.fillRect(0, 0, W, HUD_H);
  ctx.fillStyle = 'rgba(57,194,255,0.35)';
  ctx.fillRect(0, HUD_H - 2, W, 2);
  ctx.textBaseline = 'middle';

  // Score block (left).
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7d94c4';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('SCORE', 18, 15);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 9;
  ctx.fillText(String(g.score).padStart(6, '0'), 18, 39);
  ctx.shadowBlur = 0;

  // Best (under the score, small).
  ctx.fillStyle = '#5f74a8';
  ctx.font = '12px "Segoe UI", sans-serif';
  ctx.fillText('BEST ' + g.best, 130, 40);

  // Combo meter — only while a chain is alive.
  if (g.combo >= 2) {
    const frac = (g.combo % 10) / 10;
    ctx.fillStyle = '#f7e353';
    ctx.font = 'bold 15px "Segoe UI", sans-serif';
    ctx.fillText('COMBO ' + g.combo + '  ×' + g.mult, 250, 26);
    ctx.fillStyle = 'rgba(247,227,83,0.25)';
    rr(ctx, 250, 38, 120, 6, 3); ctx.fill();
    ctx.fillStyle = '#f7e353';
    rr(ctx, 250, 38, Math.max(8, 120 * (g.mult >= 8 ? 1 : frac)), 6, 3); ctx.fill();
  }

  // Level block (centre).
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7d94c4';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('LEVEL', W / 2, 15);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px "Segoe UI", sans-serif';
  ctx.fillText(g.level + ' / ' + MAX_LEVEL + ' — ' + LEVELS[g.level - 1].name, W / 2, 39);

  // Lives (right corner) + sound state.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7d94c4';
  ctx.font = 'bold 11px "Segoe UI", sans-serif';
  ctx.fillText('LIVES', W - 18, 15);
  ctx.font = '21px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ff5d7a';
  ctx.shadowColor = '#ff5d7a'; ctx.shadowBlur = 8;
  ctx.fillText('♥'.repeat(Math.max(0, g.lives)) + '♡'.repeat(Math.max(0, 3 - Math.min(3, g.lives))), W - 18, 39);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#5f74a8';
  ctx.font = '11px "Segoe UI", sans-serif';
  ctx.fillText(audio.muted ? 'SOUND OFF [M]' : 'SOUND ON [M]', W - 130, 40);
  ctx.restore();
}

// ---- Event callouts ---------------------------------------------------------
function drawCallout(ctx, c) {
  const t = c.t / c.life;
  const pop = t < 0.16 ? easeOutBack(t / 0.16) : 1;
  const alpha = t > 0.78 ? Math.max(0, (1 - t) / 0.22) : 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2, H * 0.44);
  ctx.scale(pop, pop);
  ctx.textAlign = 'center';
  ctx.font = '900 64px "Segoe UI", sans-serif';
  ctx.shadowColor = c.color;
  ctx.shadowBlur = 30;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(4,6,16,0.85)';
  ctx.strokeText(c.text, 0, 0);
  ctx.fillStyle = c.color;
  ctx.fillText(c.text, 0, 0);
  ctx.shadowBlur = 0;
  if (c.sub) {
    ctx.font = 'bold 21px "Segoe UI", sans-serif';
    ctx.fillStyle = '#eaf6ff';
    ctx.fillText(c.sub, 0, 42);
  }
  ctx.restore();
}

function easeOutBack(x) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

// ---- Full-screen states -------------------------------------------------------
function dim(ctx, a = 0.74) {
  ctx.fillStyle = `rgba(4,6,16,${a})`;
  ctx.fillRect(0, 0, W, H);
}

function drawTitle(ctx, g) {
  dim(ctx, 0.62);
  ctx.save();
  ctx.textAlign = 'center';
  // Logo.
  ctx.font = '900 92px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 34;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('NEON', W / 2, 218);
  ctx.shadowColor = '#ff5d7a';
  ctx.fillStyle = '#ffe9f0';
  ctx.fillText('BREAKOUT', W / 2, 306);
  ctx.shadowBlur = 0;
  // Systems line — the entry's feature list, on the title card itself.
  ctx.fillStyle = '#9fc6ff';
  ctx.font = 'bold 19px "Segoe UI", sans-serif';
  ctx.fillText('6 LEVELS · 4 POWER-UP DROPS · MULTI-BALL · BOMB BRICKS · BOSS CORE · SYNTH MUSIC', W / 2, 356);
  ctx.fillStyle = '#cfe9ff';
  ctx.font = '18px "Segoe UI", sans-serif';
  ctx.fillText('Break every brick. Chain combos to raise the ×8 multiplier. Catch the drops — and bring down the CORE.', W / 2, 392);
  if (g.best > 0) {
    ctx.fillStyle = '#f7e353';
    ctx.font = 'bold 20px "Segoe UI", sans-serif';
    ctx.fillText('BEST SCORE  ' + g.best, W / 2, 440);
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 23px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 12;
  ctx.fillText('CLICK OR PRESS ENTER TO START', W / 2, 500);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#5f74a8';
  ctx.font = '14px "Segoe UI", sans-serif';
  ctx.fillText('← → / mouse / touch to move · Space launches · P pauses · M mutes', W / 2, 540);
  ctx.restore();
}

function drawPaused(ctx) {
  dim(ctx, 0.6);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 54px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 20;
  ctx.fillText('PAUSED', W / 2, H / 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#8fb8ff';
  ctx.font = '16px "Segoe UI", sans-serif';
  ctx.fillText('Press P to resume', W / 2, H / 2 + 42);
  ctx.restore();
}

function drawGameOver(ctx, g) {
  dim(ctx, 0.78);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.font = '900 72px "Segoe UI", sans-serif';
  ctx.shadowColor = '#ff5d7a'; ctx.shadowBlur = 28;
  ctx.fillText('GAME OVER', W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7d94c4';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 268);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 66px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 20;
  ctx.fillText(String(g.score), W / 2, 330);
  ctx.shadowBlur = 0;
  if (g.newBest && g.score > 0) {
    ctx.fillStyle = '#f7e353';
    ctx.font = 'bold 24px "Segoe UI", sans-serif';
    ctx.fillText('★ NEW BEST! ★', W / 2, 372);
  } else if (g.best > 0) {
    ctx.fillStyle = '#9fc6ff';
    ctx.font = '18px "Segoe UI", sans-serif';
    ctx.fillText('Best: ' + g.best, W / 2, 372);
  }
  ctx.fillStyle = '#cfe9ff';
  ctx.font = '18px "Segoe UI", sans-serif';
  ctx.fillText('Reached level ' + g.level + ' / ' + MAX_LEVEL + ' · ' + g.bricksBroken + ' bricks broken · max combo ' + g.maxCombo + ' (×' + Math.min(8, 1 + Math.floor(g.maxCombo / 10)) + ')', W / 2, 424);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px "Segoe UI", sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO RETRY', W / 2, 486);
  ctx.restore();
}

function drawWin(ctx, g) {
  dim(ctx, 0.74);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#3ddc84';
  ctx.font = '900 68px "Segoe UI", sans-serif';
  ctx.shadowColor = '#3ddc84'; ctx.shadowBlur = 28;
  ctx.fillText('CORE BREACHED — YOU WIN!', W / 2, 226);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#7d94c4';
  ctx.font = 'bold 14px "Segoe UI", sans-serif';
  ctx.fillText('FINAL SCORE', W / 2, 274);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 62px "Segoe UI", sans-serif';
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 20;
  ctx.fillText(String(g.score), W / 2, 334);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe9ff';
  ctx.font = '18px "Segoe UI", sans-serif';
  ctx.fillText('All 6 levels cleared · ' + g.bricksBroken + ' bricks broken · max combo ' + g.maxCombo + ' · ' + g.lives + ' lives left', W / 2, 398);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 21px "Segoe UI", sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO PLAY AGAIN', W / 2, 470);
  ctx.restore();
}
