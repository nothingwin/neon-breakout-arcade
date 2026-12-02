'use strict';
/**
 * NEON BREAKOUT — world renderer. Draws everything inside the playfield:
 * backdrop, bricks (damaged / bomb / boss CORE), power-up capsules, paddle,
 * balls with motion trails, particles and score floaters.
 * HUD, callouts and full-screen overlays live in ui.js.
 */
import { W, H, PADDLE_H, PADDLE_Y } from './config.js';

export function drawWorld(ctx, g) {
  ctx.save();
  if (g.shake) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
  drawBackdrop(ctx, g);
  for (const br of g.bricks) if (br.hp > 0) drawBrick(ctx, g, br);
  for (const d of g.drops) drawDrop(ctx, d);
  drawPaddle(ctx, g);
  for (const b of g.balls) drawBall(ctx, b);
  drawParticles(ctx, g);
  drawFloaters(ctx, g);
  if (g.flash) { ctx.fillStyle = `rgba(255,60,90,${g.flash / 28})`; ctx.fillRect(-20, -20, W + 40, H + 40); }
  ctx.restore();
}

function drawBackdrop(ctx, g) {
  const grad = ctx.createRadialGradient(W / 2, 0, 60, W / 2, 0, H * 1.15);
  grad.addColorStop(0, '#101736');
  grad.addColorStop(0.7, '#070812');
  grad.addColorStop(1, '#05060d');
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, W + 40, H + 40);
  // Perspective grid floor dots, denser toward the paddle.
  ctx.fillStyle = 'rgba(120,160,255,0.10)';
  for (let x = 24; x < W; x += 48) for (let y = 80; y < H; y += 48) ctx.fillRect(x, y, 2, 2);
  // Side rails.
  ctx.fillStyle = 'rgba(57,194,255,0.20)';
  ctx.fillRect(0, 56, 2, H - 56);
  ctx.fillRect(W - 2, 56, 2, H - 56);
  if (g.state === 'title') {
    // Drifting sparks behind the title card.
    ctx.fillStyle = 'rgba(180,220,255,0.5)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 173 + ((g.time * 14) % 60)) % W;
      const y = 90 + ((i * 97 + g.time * 22) % (H - 160));
      ctx.globalAlpha = 0.12 + (i % 5) * 0.05;
      ctx.fillRect(x, y, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
  }
}

function drawBrick(ctx, g, br) {
  const dmg = 1 - br.hp / br.max; // 0 = pristine
  ctx.save();
  if (br.type === 'core') {
    // Boss CORE: pulsing magenta vault block with a bright heart.
    const pulse = 0.75 + 0.25 * Math.sin(g.time * 4);
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 26 * pulse;
    ctx.fillStyle = '#3d0a1e';
    rr(ctx, br.x, br.y, br.w, br.h, 10); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ff2e63'; ctx.lineWidth = 3;
    rr(ctx, br.x + 2, br.y + 2, br.w - 4, br.h - 4, 8); ctx.stroke();
    const hw = (br.w - 60) * (br.hp / br.max);
    ctx.fillStyle = 'rgba(255,46,99,0.25)';
    rr(ctx, br.x + 30, br.y + br.h - 16, br.w - 60, 7, 3); ctx.fill();
    ctx.fillStyle = '#ff2e63';
    rr(ctx, br.x + 30, br.y + br.h - 16, hw, 7, 3); ctx.fill();
    ctx.fillStyle = '#ffd7e4';
    ctx.font = 'bold 21px "Segoe UI", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('◈ CORE ' + br.hp + ' ◈', br.x + br.w / 2, br.y + br.h / 2 - 4);
    ctx.restore();
    return;
  }
  ctx.globalAlpha = br.max > 1 ? 1 - dmg * 0.45 : 1;
  ctx.fillStyle = br.color;
  ctx.shadowColor = br.color;
  ctx.shadowBlur = 7;
  rr(ctx, br.x, br.y, br.w, br.h, 5); ctx.fill();
  ctx.shadowBlur = 0;
  // Top sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  rr(ctx, br.x + 3, br.y + 3, br.w - 6, 6, 3); ctx.fill();
  if (br.type === 'bomb') {
    // Bomb bricks carry a sparking core dot — readable at screenshot size.
    ctx.fillStyle = '#10131f';
    ctx.beginPath(); ctx.arc(br.x + br.w / 2, br.y + br.h / 2 + 2, 6.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath(); ctx.arc(br.x + br.w / 2, br.y + br.h / 2 + 2, 3.2, 0, 7); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(br.x + br.w / 2, br.y + br.h / 2 - 4);
    ctx.quadraticCurveTo(br.x + br.w / 2 + 5, br.y + 2, br.x + br.w / 2 + 9, br.y + 4);
    ctx.stroke();
  } else if (dmg > 0) {
    // Crack lines on damaged bricks.
    ctx.strokeStyle = 'rgba(5,6,13,0.55)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    ctx.moveTo(cx - br.w * 0.3, br.y + 3);
    ctx.lineTo(cx - br.w * 0.08, cy);
    ctx.lineTo(cx + br.w * 0.18, br.y + br.h - 3);
    if (dmg > 0.5) {
      ctx.moveTo(cx + br.w * 0.32, br.y + 4);
      ctx.lineTo(cx + br.w * 0.1, cy + 2);
      ctx.lineTo(cx + br.w * 0.3, br.y + br.h - 4);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function drawDrop(ctx, d) {
  ctx.save();
  ctx.fillStyle = d.color;
  ctx.shadowColor = d.color; ctx.shadowBlur = 13;
  ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.arc(d.x, d.y, d.r, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.fillStyle = '#070812';
  ctx.font = 'bold 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(d.label, d.x, d.y + 0.5);
  ctx.restore();
}

function drawPaddle(ctx, g) {
  const p = g.paddle, pw = p.curW;
  const grad = ctx.createLinearGradient(p.x - pw / 2, 0, p.x + pw / 2, 0);
  grad.addColorStop(0, '#39c2ff'); grad.addColorStop(0.5, '#dff4ff'); grad.addColorStop(1, '#39c2ff');
  ctx.save();
  ctx.fillStyle = grad;
  ctx.shadowColor = '#39c2ff'; ctx.shadowBlur = 16;
  rr(ctx, p.x - pw / 2, PADDLE_Y, pw, PADDLE_H, 7); ctx.fill();
  ctx.shadowBlur = 0;
  // End caps.
  ctx.fillStyle = '#ff5d7a';
  rr(ctx, p.x - pw / 2, PADDLE_Y, 9, PADDLE_H, 4); ctx.fill();
  rr(ctx, p.x + pw / 2 - 9, PADDLE_Y, 9, PADDLE_H, 4); ctx.fill();
  ctx.restore();
}

function drawBall(ctx, b) {
  // Motion trail — the streak that makes action screenshots read as action.
  for (let i = 0; i < b.trail.length; i++) {
    const t = b.trail[i], k = (i + 1) / b.trail.length;
    ctx.globalAlpha = k * 0.30;
    ctx.fillStyle = '#9fdcff';
    ctx.beginPath(); ctx.arc(t.x, t.y, b.r * (0.35 + 0.55 * k), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = '#bfe9ff'; ctx.shadowBlur = 15;
  ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.min(1, p.life / 22);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.r / 2, p.y - p.r / 2, p.r, p.r);
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, g) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 19px "Segoe UI", sans-serif';
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.min(1, f.life / 24);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

/** roundRect with a fallback for older canvas implementations. */
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
